/**
 * Simulations, link decisions and the referential update (design V2 §4, Q2–Q4).
 *
 * Invariants:
 * - a simulation is written only to `simulations`; it never touches
 *   `assessments` nor `gradeEvents`;
 * - a simulation is deleted in the SAME transaction as the write that attaches a
 *   real result to its evaluation (import, confirmation, manual attach, restore,
 *   referential update), and never re-created afterwards (Q3);
 * - a decision is bound to one evaluation (fingerprint) and is never moved.
 */
import {
  evaluationFingerprint,
  findOfficialEvaluation,
  REFERENTIALS,
  replacedSimulationKeys,
  resolveLinks,
  type RealAssessment,
  type Referential,
} from "@epigrades/engine";
import type { EpiGradesDB } from "./db";
import type { StoredAssessment, StoredLinkDecision } from "./schema";

const now = () => new Date().toISOString();

/** Non-numeric Auriga values ("VA", "ABI"…), keyed by Auriga code (D9). Never stored as a grade. */
export const RAW_VALUES_KEY = "auriga:rawValues";
export const referentialMetaKey = (semester: string) => `referential:${semester}`;

export function readRawValues(value: unknown): Record<string, string> {
  const out: Record<string, string> = {};
  if (!value || typeof value !== "object" || Array.isArray(value)) return out;
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) if (typeof v === "string" && v.trim() && k.length <= 200) out[k] = v.trim().slice(0, 20);
  return out;
}

export const toReal = (a: StoredAssessment, raw: Readonly<Record<string, string>>): RealAssessment => ({
  id: a.id,
  subjectId: a.subjectId,
  coefficient: a.coefficient,
  status: a.status,
  grade: a.grade,
  rawValue: raw[a.id] ?? null,
});

/** Tables every transaction that may attach a real result must hold. */
export const reconcileTables = (db: EpiGradesDB) => [db.assessments, db.linkDecisions, db.simulations, db.meta];

/**
 * Deletes the simulations whose evaluation now holds an effective real result.
 * MUST run inside a rw transaction holding `reconcileTables(db)`. Returns the deleted keys.
 */
export async function reconcileInTransaction(db: EpiGradesDB): Promise<string[]> {
  const [assessments, decisions, sims, rawMeta] = await Promise.all([
    db.assessments.toArray(),
    db.linkDecisions.toArray(),
    db.simulations.toArray(),
    db.meta.get(RAW_VALUES_KEY),
  ]);
  if (sims.length === 0) return [];
  const raw = readRawValues(rawMeta?.value);
  const deleted: string[] = [];
  for (const ref of REFERENTIALS) {
    const real = assessments.filter((a) => a.semester === ref.semester).map((a) => toReal(a, raw));
    const replaced = replacedSimulationKeys(resolveLinks(real, decisions, ref), real);
    for (const s of sims) if (replaced.has(s.officialKey)) deleted.push(s.officialKey);
  }
  if (deleted.length) await db.simulations.bulkDelete(deleted);
  return deleted;
}

function referentialOf(key: string): { ref: Referential; found: NonNullable<ReturnType<typeof findOfficialEvaluation>> } | null {
  for (const ref of REFERENTIALS) {
    const found = findOfficialEvaluation(ref, key);
    if (found) return { ref, found };
  }
  return null;
}

// ------------------------------------------------------------------ simulations

/**
 * Saves (or replaces) the simulated grade of one official evaluation. Refused when the
 * evaluation does not exist, has a real result, is excluded, or the ECUE is not reliable.
 */
export async function saveSimulation(db: EpiGradesDB, officialKey: string, grade: number): Promise<void> {
  if (!Number.isFinite(grade) || grade < 0 || grade > 20) throw new RangeError("Simulated grade must be within [0, 20]");
  const target = referentialOf(officialKey);
  if (!target) throw new RangeError("Unknown evaluation");
  const { ref, found } = target;
  // MECA ("contradictory": Auriga 40 % vs sheet 45 %) can be simulated since 2026-12-14 (owner):
  // the sheet weights are all known and prevail (D3). It still gets no required grade nor guarantee.
  const simulable = found.ecue.reliability === "documented" || found.ecue.reliability === "contradictory";
  if (!simulable || found.evaluation.weightPct === null || found.evaluation.weightPct <= 0) {
    throw new RangeError("This evaluation cannot be simulated");
  }
  await db.transaction("rw", reconcileTables(db), async () => {
    const [assessments, decisions, rawMeta] = await Promise.all([db.assessments.toArray(), db.linkDecisions.toArray(), db.meta.get(RAW_VALUES_KEY)]);
    const raw = readRawValues(rawMeta?.value);
    const real = assessments.filter((a) => a.semester === ref.semester).map((a) => toReal(a, raw));
    if (replacedSimulationKeys(resolveLinks(real, decisions, ref), real).has(officialKey)) throw new RangeError("A real result already exists");
    const prev = await db.simulations.get(officialKey);
    const t = now();
    await db.simulations.put({ officialKey, grade, createdAt: prev?.createdAt ?? t, updatedAt: t, referentialVersion: ref.version });
  });
}

/** Deletes one simulation; nothing else changes. */
export async function deleteSimulation(db: EpiGradesDB, officialKey: string): Promise<void> {
  await db.simulations.delete(officialKey);
}

/** « Effacer mes simulations »: empties `simulations` only. */
export async function clearSimulations(db: EpiGradesDB): Promise<number> {
  return db.transaction("rw", db.simulations, async () => {
    const n = await db.simulations.count();
    await db.simulations.clear();
    return n;
  });
}

// ------------------------------------------------------------------ decisions

async function writeDecision(db: EpiGradesDB, assessmentId: string, officialKey: string, decision: StoredLinkDecision["decision"]): Promise<string[]> {
  const target = referentialOf(officialKey);
  if (!target) throw new RangeError("Unknown evaluation");
  return db.transaction("rw", reconcileTables(db), async () => {
    if (!(await db.assessments.get(assessmentId))) throw new RangeError("Unknown assessment");
    await db.linkDecisions.put({
      assessmentId,
      officialKey,
      decision,
      fingerprint: evaluationFingerprint(target.found.evaluation),
      referentialVersion: target.ref.version,
      at: now(),
    });
    // Same transaction: an effective real result removes the simulation (B5).
    return reconcileInTransaction(db);
  });
}

/** The student confirms an Auriga proposal (OBM, NUM: Q4) or attaches a manual grade. */
export const confirmLink = (db: EpiGradesDB, assessmentId: string, officialKey: string) => writeDecision(db, assessmentId, officialKey, "confirmed");

/** The student says the proposal is wrong: the grade stays visible, not attached; simulations are kept. */
export const rejectLink = (db: EpiGradesDB, assessmentId: string, officialKey: string) => writeDecision(db, assessmentId, officialKey, "rejected");

/** Cancels a decision (Q3): no grade is deleted and no old simulation is re-created. */
export async function cancelLinkDecision(db: EpiGradesDB, assessmentId: string): Promise<void> {
  await db.linkDecisions.delete(assessmentId);
}

// ------------------------------------------------------------------ referential update (Q2)

export type SyncResult = { ok: true; changed: boolean; deletedSimulations: number } | { ok: false; error: string };

/**
 * First load after a new referential version: one atomic, idempotent transaction that
 * deletes the simulations now replaced by an effective real result and records the version.
 * It never writes a grade, an event or a decision: links are recomputed on display, and a
 * decision whose evaluation changed is simply ignored (never moved to another evaluation).
 */
export async function syncReferentials(db: EpiGradesDB): Promise<SyncResult> {
  try {
    return await db.transaction("rw", reconcileTables(db), async () => {
      const stale: Referential[] = [];
      for (const ref of REFERENTIALS) if ((await db.meta.get(referentialMetaKey(ref.semester)))?.value !== ref.version) stale.push(ref);
      if (stale.length === 0) return { ok: true as const, changed: false, deletedSimulations: 0 };
      const deleted = await reconcileInTransaction(db);
      for (const ref of stale) await db.meta.put({ key: referentialMetaKey(ref.semester), value: ref.version });
      return { ok: true as const, changed: true, deletedSimulations: deleted.length };
    });
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  }
}
