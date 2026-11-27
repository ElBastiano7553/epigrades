import type { AssessmentStatus } from "@epigrades/engine";
import type { EpiGradesDB } from "./db";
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
  return db.transaction("rw", db.assessments, db.gradeEvents, async () => {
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
    return next;
  });
}

export async function deleteAssessment(db: EpiGradesDB, id: string): Promise<void> {
  await db.transaction("rw", db.assessments, db.gradeEvents, async () => {
    const existing = await db.assessments.get(id);
    if (!existing) return;
    await db.assessments.delete(id);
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
  const [assessments, gradeEvents, imports, goals, scenarios, meta] = await Promise.all([
    db.assessments.toArray(),
    db.gradeEvents.toArray(),
    db.imports.toArray(),
    db.goals.toArray(),
    db.scenarios.toArray(),
    db.meta.toArray(),
  ]);
  return { format: BACKUP_FORMAT, schemaVersion: BACKUP_SCHEMA_VERSION, exportedAt: now(), assessments, gradeEvents, imports, goals, scenarios, meta };
}

export type RestoreResult = { ok: true; counts: Record<string, number> } | { ok: false; error: string };

/**
 * Restores a backup, replacing all local data atomically. The input is
 * untrusted (a file chosen by the user): it is fully validated first and
 * nothing is written if validation fails.
 */
export async function restoreBackup(db: EpiGradesDB, input: unknown): Promise<RestoreResult> {
  const parsed = backupSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "invalid backup" };
  const b = parsed.data;
  await db.transaction("rw", [db.assessments, db.gradeEvents, db.imports, db.goals, db.scenarios, db.meta], async () => {
    await Promise.all([db.assessments.clear(), db.gradeEvents.clear(), db.imports.clear(), db.goals.clear(), db.scenarios.clear(), db.meta.clear()]);
    await db.assessments.bulkAdd(b.assessments);
    await db.gradeEvents.bulkAdd(b.gradeEvents);
    await db.imports.bulkAdd(b.imports);
    await db.goals.bulkAdd(b.goals);
    await db.scenarios.bulkAdd(b.scenarios);
    await db.meta.bulkAdd(b.meta);
  });
  return { ok: true, counts: { assessments: b.assessments.length, gradeEvents: b.gradeEvents.length, goals: b.goals.length, scenarios: b.scenarios.length } };
}

/** Deletes every local EpiGrades datum (the database itself). */
export async function wipeAll(db: EpiGradesDB): Promise<void> {
  db.close();
  await db.delete();
}
