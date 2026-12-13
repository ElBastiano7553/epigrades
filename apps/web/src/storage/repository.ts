import { evaluationFingerprint, findOfficialEvaluation, getReferential, linkAurigaRows, type AssessmentStatus, type ImportPlan } from "@epigrades/engine";
import type { EpiGradesDB } from "./db";
import { RAW_VALUES_KEY, readRawValues, reconcileInTransaction, reconcileTables } from "./official";
import {
  BACKUP_FORMAT,
  BACKUP_SCHEMA_VERSION,
  backupSchema,
  type Backup,
  type GradeEvent,
  type StoredAssessment,
} from "./schema";

const now = () => new Date().toISOString();

export interface ManualEntry {
  id?: string;
  curriculum: string | null;
  /** Semester code when attached to a maquette ECUE, else null (free-text subject). */
  semester?: string | null;
  subjectId: string | null;
  label: string;
  examType?: string;
  coefficient: number | null;
  status: AssessmentStatus;
  grade: number | null;
}

const snap = (a: Pick<StoredAssessment, "grade" | "coefficient" | "status">) => ({
  grade: a.grade,
  coefficient: a.coefficient,
  status: a.status,
});

function validateEntry(e: ManualEntry) {
  if (e.grade !== null && (!Number.isFinite(e.grade) || e.grade < 0 || e.grade > 20)) {
    throw new RangeError("Grade must be between 0 and 20");
  }
  if (e.coefficient !== null && (!Number.isFinite(e.coefficient) || e.coefficient < 0)) {
    throw new RangeError("Coefficient must be a positive number");
  }
  if (e.status === "graded" && e.grade === null) throw new RangeError("A graded assessment needs a grade");
}

/**
 * Creates or edits an assessment by hand. Editing an imported assessment marks it
 * as a "correction" so later imports never overwrite it silently.
 */
export async function saveManual(db: EpiGradesDB, entry: ManualEntry): Promise<StoredAssessment> {
  validateEntry(entry);
  return db.transaction("rw", [db.gradeEvents, ...reconcileTables(db)], async () => {
    const t = now();
    const existing = entry.id ? await db.assessments.get(entry.id) : undefined;
    const id = entry.id ?? `manual:${crypto.randomUUID()}`;
    const provenance = existing && existing.provenance !== "manual" ? "correction" : "manual";
    const next: StoredAssessment = {
      id,
      curriculum: entry.curriculum,
      subjectId: entry.subjectId,
      label: entry.label,
      examType: entry.examType ?? "",
      coefficient: entry.coefficient,
      status: entry.status,
      grade: entry.status === "graded" ? entry.grade : null,
      provenance,
      createdAt: existing?.createdAt ?? t,
      updatedAt: t,
      semester: entry.semester ?? null,
      mapping: !entry.semester ? null : existing && existing.subjectId === entry.subjectId ? existing.mapping : "user",
    };
    await db.assessments.put(next);
    const before = existing ? snap(existing) : null;
    const after = snap(next);
    const kind: GradeEvent["kind"] = !existing
      ? "created"
      : before!.grade !== after.grade
        ? before!.grade === null
          ? "grade_set"
          : "grade_changed"
        : before!.coefficient !== after.coefficient
          ? "coefficient_changed"
          : "status_changed";
    if (!existing || JSON.stringify(before) !== JSON.stringify(after)) {
      await db.gradeEvents.add({ assessmentId: id, kind, before, after, provenance, importId: null, at: t });
    }
    // A corrected numeric grade replaces a non-numeric Auriga value (VA…).
    if (next.status === "graded") await setRawValue(db, id, null);
    // A real grade on an attached evaluation removes its simulation (same transaction).
    await reconcileInTransaction(db);
    return next;
  });
}

export async function deleteAssessment(db: EpiGradesDB, id: string): Promise<void> {
  await db.transaction("rw", [db.gradeEvents, ...reconcileTables(db)], async () => {
    const existing = await db.assessments.get(id);
    if (!existing) return;
    await db.assessments.delete(id);
    await db.linkDecisions.delete(id);
    await setRawValue(db, id, null);
    await db.gradeEvents.add({
      assessmentId: id,
      kind: "deleted",
      before: snap(existing),
      after: null,
      provenance: "manual",
      importId: null,
      at: now(),
    });
  });
}

export async function exportBackup(db: EpiGradesDB): Promise<Backup> {
  const [assessments, gradeEvents, imports, goals, scenarios, meta, simulations, linkDecisions] = await Promise.all([
    db.assessments.toArray(),
    db.gradeEvents.toArray(),
    db.imports.toArray(),
    db.goals.toArray(),
    db.scenarios.toArray(),
    db.meta.toArray(),
    db.simulations.toArray(),
    db.linkDecisions.toArray(),
  ]);
  return {
    format: BACKUP_FORMAT, schemaVersion: BACKUP_SCHEMA_VERSION, exportedAt: now(), assessments, gradeEvents, imports, goals, scenarios, meta,
    // Tagged: a simulation can never be read back as a real grade.
    simulations: simulations.map((s) => ({ ...s, kind: "simulation" as const })),
    linkDecisions,
    referentialVersion: getReferential("S01")?.version ?? null,
  };
}

export type RestoreResult = { ok: true; counts: Record<string, number> } | { ok: false; error: string };

/**
 * Restores a backup, replacing all local data atomically. The input is
 * untrusted (a file chosen by the user): it is fully validated first and
 * nothing is written if validation fails.
 */
export async function restoreBackup(db: EpiGradesDB, input: unknown): Promise<RestoreResult> {
  // v1 backups (no semester/mapping) are upgraded by the schema defaults.
  const parsed = backupSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "invalid backup" };
  const b = parsed.data;
  let removedSimulations = 0;
  await db.transaction("rw", [db.gradeEvents, db.imports, db.goals, db.scenarios, ...reconcileTables(db)], async () => {
    await Promise.all([
      db.assessments.clear(), db.gradeEvents.clear(), db.imports.clear(), db.goals.clear(), db.scenarios.clear(), db.meta.clear(),
      db.simulations.clear(), db.linkDecisions.clear(),
    ]);
    await db.assessments.bulkAdd(b.assessments);
    await db.gradeEvents.bulkAdd(b.gradeEvents);
    await db.imports.bulkAdd(b.imports);
    await db.goals.bulkAdd(b.goals);
    await db.scenarios.bulkAdd(b.scenarios);
    await db.meta.bulkAdd(b.meta);
    // Simulations go back to their own table only (the `kind` tag is dropped).
    await db.simulations.bulkAdd(b.simulations.map((x) => ({ officialKey: x.officialKey, grade: x.grade, createdAt: x.createdAt, updatedAt: x.updatedAt, referentialVersion: x.referentialVersion })));
    await db.linkDecisions.bulkAdd(b.linkDecisions);
    // A simulation already replaced by a real result in the backup is removed now.
    removedSimulations = (await reconcileInTransaction(db)).length;
  });
  return {
    ok: true,
    counts: {
      assessments: b.assessments.length, gradeEvents: b.gradeEvents.length, goals: b.goals.length, scenarios: b.scenarios.length,
      simulations: b.simulations.length - removedSimulations, linkDecisions: b.linkDecisions.length,
    },
  };
}

/** Deletes every local EpiGrades datum (the database itself). */
export async function wipeAll(db: EpiGradesDB): Promise<void> {
  db.close();
  await db.delete();
}

// ---------------------------------------------------------------- track

export type TrackChoice = "PC" | "PA";
const trackKey = (semester: string) => `track:${semester}`;

export async function getTrack(db: EpiGradesDB, semester: string): Promise<TrackChoice | null> {
  const v = (await db.meta.get(trackKey(semester)))?.value;
  return v === "PC" || v === "PA" ? v : null;
}

export async function setTrack(db: EpiGradesDB, semester: string, track: TrackChoice): Promise<void> {
  await db.meta.put({ key: trackKey(semester), value: track });
}

// ---------------------------------------------------------------- Auriga import


export interface RowChoice {
  /** ECUE id chosen by the student (or kept from the suggestion), null = not attached. */
  subjectId: string | null;
  /** For changed grades and conflicts: apply the imported value? */
  take: boolean;
}

export interface FileInfo {
  name: string;
  sha256: string;
}

export interface ImportSummary {
  importId: string;
  /** Simulations deleted because their real grade arrived with a reliable link (B5). */
  simulationsReplaced: number;
  /** Proposals confirmed by the student while importing. */
  linksConfirmed: number;
  created: number;
  updated: number;
  remapped: number;
  keptManual: number;
  unchanged: number;
}

/**
 * Applies a plan validated by the student, in one transaction.
 * - never deletes anything (assessments missing from the new export are kept);
 * - never overwrites a manual/corrected grade unless the student ticked it;
 * - journals every grade change with the import id.
 */
export async function applyImport(
  db: EpiGradesDB,
  plan: ImportPlan,
  choices: Record<string, RowChoice>,
  file: FileInfo,
  /** Rows whose proposed link (OBM, NUM) the student explicitly ticked. Unticked by default. */
  confirmLinks: readonly string[] = [],
): Promise<ImportSummary> {
  const importId = crypto.randomUUID();
  const kinds = new Map(plan.diff.changes.map((c) => [c.id, c.kind]));
  const summary: ImportSummary = { importId, simulationsReplaced: 0, linksConfirmed: 0, created: 0, updated: 0, remapped: 0, keptManual: 0, unchanged: 0 };
  const ref = getReferential(plan.semester);

  await db.transaction("rw", [db.gradeEvents, db.imports, ...reconcileTables(db)], async () => {
    const t = now();
    const raw = readRawValues((await db.meta.get(RAW_VALUES_KEY))?.value);
    for (const row of plan.rows) {
      const choice = choices[row.id] ?? { subjectId: row.suggestedSubjectId, take: true };
      const mapping: StoredAssessment["mapping"] =
        choice.subjectId === null ? null : choice.subjectId === row.suggestedSubjectId ? "auto" : "user";
      const existing = await db.assessments.get(row.id);
      const incoming = { grade: row.grade, coefficient: row.coefficient, status: row.status };
      const label = row.id.split("_").slice(5).join("_") || row.id;

      // Non-numeric Auriga values (VA, ABI…) are kept raw, never as a grade (D9).
      if (!existing || existing.provenance === "auriga_csv" || choice.take) {
        if (row.rawGrade !== null && row.status !== "graded") raw[row.id] = row.rawGrade.slice(0, 20);
        else delete raw[row.id];
      }

      if (!existing) {
        await db.assessments.add({
          id: row.id, curriculum: plan.curriculumRef, semester: plan.semester, subjectId: choice.subjectId, mapping,
          label, examType: row.examType, ...incoming, provenance: "auriga_csv", createdAt: t, updatedAt: t,
        });
        await db.gradeEvents.add({ assessmentId: row.id, kind: "created", before: null, after: incoming, provenance: "auriga_csv", importId, at: t });
        summary.created++;
        continue;
      }

      const kind = kinds.get(row.id);
      const mappingChanged = existing.subjectId !== choice.subjectId || existing.curriculum !== plan.curriculumRef;
      const base = { curriculum: plan.curriculumRef, semester: plan.semester, subjectId: choice.subjectId, mapping, examType: row.examType || existing.examType };

      const valueChange = kind === "grade_published" || kind === "grade_changed" || kind === "coefficient_changed" || kind === "conflict_manual";
      if (valueChange && choice.take) {
        await db.assessments.put({ ...existing, ...base, ...incoming, provenance: "auriga_csv", updatedAt: t });
        const ev = kind === "grade_published" ? "grade_set" : kind === "coefficient_changed" ? "coefficient_changed" : "grade_changed";
        await db.gradeEvents.add({ assessmentId: row.id, kind: ev, before: snap(existing), after: incoming, provenance: "auriga_csv", importId, at: t });
        summary.updated++;
      } else {
        if (kind === "conflict_manual") summary.keptManual++;
        else summary.unchanged++;
        if (mappingChanged) {
          await db.assessments.put({ ...existing, ...base, updatedAt: t });
          summary.remapped++;
        }
      }
    }
    await db.meta.put({ key: RAW_VALUES_KEY, value: raw });
    // Explicit confirmations of proposed links (never automatic).
    if (ref) {
      const rowLinks = linkAurigaRows(plan.rows, ref); // deduced rows are never "proposed"
      for (const id of confirmLinks) {
        const row = plan.rows.find((r) => r.id === id);
        if (!row) continue;
        const l = rowLinks.get(row.id)!;
        const found = l.kind === "proposed" && l.officialKey ? findOfficialEvaluation(ref, l.officialKey) : null;
        if (!found) continue;
        await db.linkDecisions.put({
          assessmentId: row.id, officialKey: found.evaluation.key, decision: "confirmed",
          fingerprint: evaluationFingerprint(found.evaluation), referentialVersion: ref.version, at: t,
        });
        summary.linksConfirmed++;
      }
    }
    // Same transaction: simulations replaced by a reliably attached real grade are deleted.
    summary.simulationsReplaced = (await reconcileInTransaction(db)).length;
    await db.imports.add({
      id: importId, source: "auriga_csv", fileName: file.name.slice(0, 300), sha256: file.sha256, at: t,
      counts: { ...plan.diff.counts, rows: plan.rows.length },
    });
    // The track is no longer written (D11: PC only; an old PA value in `meta` is kept, unused).
  });
  return summary;
}

// ---------------------------------------------------------------- goals (« Mes notes à viser »)

export const GOAL_PRESETS = [10, 12, 14, 16] as const;
const DEFAULT_GOAL_KEY = "goal:default";
const isGoal = (n: unknown): n is number => typeof n === "number" && Number.isFinite(n) && n >= 0 && n <= 20;

/** Default goal for every ECUE and UE; 10 when nothing is stored. */
export async function getDefaultGoal(db: EpiGradesDB): Promise<number> {
  const v = (await db.meta.get(DEFAULT_GOAL_KEY))?.value;
  return isGoal(v) ? v : 10;
}

export async function setDefaultGoal(db: EpiGradesDB, target: number): Promise<void> {
  if (!isGoal(target)) throw new RangeError("Goal must be within [0, 20]");
  await db.meta.put({ key: DEFAULT_GOAL_KEY, value: target });
}

export const goalId = (scope: "subject" | "ue", targetId: string) => `${scope}:${targetId}`;

/** Sets a goal for one ECUE or UE; null removes it (back to the default goal). */
export async function setGoal(db: EpiGradesDB, scope: "subject" | "ue", targetId: string, target: number | null): Promise<void> {
  const id = goalId(scope, targetId);
  if (target === null) {
    await db.goals.delete(id);
    return;
  }
  if (!isGoal(target)) throw new RangeError("Goal must be within [0, 20]");
  const prev = await db.goals.get(id);
  await db.goals.put({ id, scope, targetId, target, createdAt: prev?.createdAt ?? new Date().toISOString(), achievedAt: null });
}

// ---------------------------------------------------------------- scenarios (simulator)

/** Scenarios live in their own table: real assessments are never touched. */
export async function saveScenario(db: EpiGradesDB, s: { id?: string; name: string; grades: Record<string, number> }): Promise<string> {
  const id = s.id ?? crypto.randomUUID();
  const grades: Record<string, number> = {};
  for (const [k, v] of Object.entries(s.grades)) if (isGoal(v)) grades[k] = v;
  const prev = await db.scenarios.get(id);
  await db.scenarios.put({ id, name: s.name.slice(0, 100), grades, createdAt: prev?.createdAt ?? new Date().toISOString() });
  return id;
}

export async function deleteScenario(db: EpiGradesDB, id: string): Promise<void> {
  await db.scenarios.delete(id);
}

// ---------------------------------------------------------------- custom labels

/**
 * Labels typed by the student for an assessment, keyed by its Auriga code.
 * Stored in `meta` (one entry): they never touch the assessment itself, so
 * the Auriga code, the grade, the coefficient and the provenance stay as
 * they are, and a re-import (which never writes this key) keeps them.
 */
export const CUSTOM_LABELS_KEY = "labels:custom";
export const CUSTOM_LABEL_MAX = 80;

const cleanLabel = (s: string) => s.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, CUSTOM_LABEL_MAX);

/** Reads custom labels, ignoring anything malformed (the value may come from a restored backup). */
export function readCustomLabels(value: unknown): Record<string, string> {
  const out: Record<string, string> = {};
  if (!value || typeof value !== "object" || Array.isArray(value)) return out;
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (typeof v !== "string" || k.length === 0 || k.length > 200) continue;
    const c = cleanLabel(v);
    if (c) out[k] = c;
  }
  return out;
}

export async function getCustomLabels(db: EpiGradesDB): Promise<Record<string, string>> {
  return readCustomLabels((await db.meta.get(CUSTOM_LABELS_KEY))?.value);
}

/** Sets (or, with null / empty text, removes) the custom label of one assessment. */
export async function setCustomLabel(db: EpiGradesDB, assessmentId: string, label: string | null): Promise<void> {
  await db.transaction("rw", db.meta, async () => {
    const all = await getCustomLabels(db);
    const c = label === null ? "" : cleanLabel(label);
    if (c) all[assessmentId] = c;
    else delete all[assessmentId];
    await db.meta.put({ key: CUSTOM_LABELS_KEY, value: all });
  });
}

// ---------------------------------------------------------------- raw values

/** Sets or clears the non-numeric Auriga value of one assessment. Call inside a transaction holding `meta`. */
async function setRawValue(db: EpiGradesDB, id: string, value: string | null): Promise<void> {
  const raw = readRawValues((await db.meta.get(RAW_VALUES_KEY))?.value);
  if (value === null && !(id in raw)) return;
  if (value === null) delete raw[id];
  else raw[id] = value;
  await db.meta.put({ key: RAW_VALUES_KEY, value: raw });
}
