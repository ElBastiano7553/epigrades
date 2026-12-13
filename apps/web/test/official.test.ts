/**
 * Storage side of the academic reform (design V2 §4, §7, Q2–Q4): migration v2 → v3,
 * simulations isolation, link decisions, transactional replacement, backups v3.
 * Everything runs on SYNTHETIC copies (fake-indexeddb); grades are invented.
 */
import Dexie from "dexie";
import { afterEach, describe, expect, it, vi } from "vitest";
import { parseAurigaCsv, planImport, REFERENTIAL_S01_PC, S01_2627 } from "@epigrades/engine";
import { EpiGradesDB } from "@/storage/db";
import { applyImport, exportBackup, restoreBackup, saveManual } from "@/storage/repository";
import {
  cancelLinkDecision,
  clearSimulations,
  confirmLink,
  deleteSimulation,
  RAW_VALUES_KEY,
  referentialMetaKey,
  rejectLink,
  saveSimulation,
  syncReferentials,
} from "@/storage/official";
import { semesterOfficialView } from "@/features/official";
import { isShortTitle, officialEvalLabel } from "@/features/officialLabels";
import { en, fr } from "@/i18n/messages";
import { makeAuriga, syntheticExport, syntheticRows } from "../../../packages/engine/test/auriga-fixture";

const P = "2627_I_INF_FISE_S01_";
const file = { name: "export.csv", sha256: "x" };
const dbs: Dexie[] = [];
afterEach(async () => {
  vi.restoreAllMocks();
  for (const d of dbs.splice(0)) await d.delete();
});
const fresh = () => {
  const db = new EpiGradesDB(`off-${crypto.randomUUID()}`);
  dbs.push(db);
  return db;
};
const existing = async (db: EpiGradesDB) => (await db.assessments.toArray()).map((a) => ({ id: a.id, grade: a.grade, coefficient: a.coefficient, provenance: a.provenance }));
const importText = async (db: EpiGradesDB, text: string, confirm: string[] = []) =>
  applyImport(db, planImport(parseAurigaCsv(text), S01_2627, "PC", await existing(db)), {}, file, confirm);
const withRow = (code: string, grade: string, coef: string) =>
  syntheticRows.map((r) => (r[0] === P + code ? [r[0], r[1], grade, coef] : r)) as typeof syntheticRows;
const snapshot = async (db: EpiGradesDB) => ({
  assessments: await db.assessments.orderBy("id").toArray(),
  gradeEvents: await db.gradeEvents.orderBy("seq").toArray(),
  imports: await db.imports.toArray(),
  goals: await db.goals.toArray(),
  scenarios: await db.scenarios.toArray(),
  meta: await db.meta.orderBy("key").toArray(),
});

// ------------------------------------------------------------------ migration

describe("IndexedDB migration v2 → v3 (synthetic representative copy)", () => {
  it("keeps every table strictly identical and only adds two empty tables", async () => {
    const name = `mig3-${crypto.randomUUID()}`;
    const old = new Dexie(name);
    old.version(1).stores({ assessments: "id, curriculum, subjectId, updatedAt", gradeEvents: "++seq, assessmentId, at, importId", imports: "id, at", goals: "id, scope, targetId", scenarios: "id", meta: "key" });
    old.version(2).stores({ assessments: "id, curriculum, subjectId, semester, updatedAt" });
    const t = "2026-12-01T10:00:00.000Z";
    const a = (id: string, extra: object) => ({ id, curriculum: "2627-S01-PC@2026-11-27.1", subjectId: "S01.CN.DP", label: id, examType: "EXA", coefficient: 20, status: "graded", grade: 12, provenance: "auriga_csv", createdAt: t, updatedAt: t, semester: "S01", mapping: "auto", ...extra });
    await old.table("assessments").bulkAdd([
      a(`${P}CN_PC_DP_EXA_1`, {}),
      a(`${P}PI_MDT_EXF`, { subjectId: "S01.PI.MDT", provenance: "correction", grade: 19, coefficient: 100 }),
      a(`${P}CN_PA_SEM_EXA_1`, { subjectId: "S01.CN.SEM", status: "awaiting_grade", grade: null, coefficient: 40 }),
      a("manual:0001", { provenance: "manual", grade: 14, mapping: "user" }),
      { ...a("manual:0002", { provenance: "manual" }), curriculum: null, subjectId: "Maths", semester: null, mapping: null },
    ]);
    await old.table("gradeEvents").bulkAdd([
      { assessmentId: `${P}CN_PC_DP_EXA_1`, kind: "created", before: null, after: { grade: 12, coefficient: 20, status: "graded" }, provenance: "auriga_csv", importId: "i1", at: t },
      { assessmentId: `${P}PI_MDT_EXF`, kind: "grade_changed", before: { grade: 14, coefficient: 100, status: "graded" }, after: { grade: 19, coefficient: 100, status: "graded" }, provenance: "correction", importId: null, at: t },
    ]);
    await old.table("imports").add({ id: "i1", source: "auriga_csv", fileName: "export.csv", sha256: "x", at: t, counts: { rows: 3 } });
    await old.table("goals").add({ id: "subject:S01.CN.DP", scope: "subject", targetId: "S01.CN.DP", target: 12, createdAt: t, achievedAt: null });
    await old.table("scenarios").add({ id: "s1", name: "Plan", grades: { [`${P}CN_PC_DP_EXA_2`]: 15 }, createdAt: t });
    await old.table("meta").bulkAdd([
      { key: "track:S01", value: "PA" },
      { key: "labels:custom", value: { [`${P}CN_PC_DP_EXA_1`]: "Mon contrôle" } },
      { key: "goal:default", value: 12 },
    ]);
    const tables = ["assessments", "gradeEvents", "imports", "goals", "scenarios", "meta"] as const;
    const before: Record<string, unknown[]> = {};
    for (const tb of tables) before[tb] = await old.table(tb).toArray();
    old.close();

    const db = new EpiGradesDB(name);
    dbs.push(db);
    await db.open();
    expect(db.verno).toBe(3);
    for (const tb of tables) expect(await db.table(tb).toArray()).toEqual(before[tb]);
    expect(await db.simulations.count()).toBe(0);
    expect(await db.linkDecisions.count()).toBe(0);

    // First load (Q2): records the referential version, writes nothing else.
    expect(await syncReferentials(db)).toEqual({ ok: true, changed: true, deletedSimulations: 0 });
    expect(await syncReferentials(db)).toEqual({ ok: true, changed: false, deletedSimulations: 0 }); // idempotent
    for (const tb of tables.filter((x) => x !== "meta")) expect(await db.table(tb).toArray()).toEqual(before[tb]);
    expect((await db.meta.toArray()).filter((m) => !m.key.startsWith("referential:"))).toEqual(before.meta);
    expect((await db.meta.get(referentialMetaKey("S01")))?.value).toBe(REFERENTIAL_S01_PC.version);
    // The old PA track stays in meta, unused (D11); the PA row is out of scope.
    const data = { assessments: await db.assessments.toArray(), decisions: [], simulations: {}, raw: {} };
    const view = semesterOfficialView(data, "S01")!;
    expect(view.outOfScope.map((x) => x.id)).toEqual([`${P}CN_PA_SEM_EXA_1`]);
  });
});

// ------------------------------------------------------------------ simulations

describe("simulations", () => {
  it("live in their own table: create, modify, delete, clear — never in assessments or gradeEvents", async () => {
    const db = fresh();
    await importText(db, syntheticExport);
    const before = await snapshot(db);
    await saveSimulation(db, "S01.CN.DP#2", 14);
    await saveSimulation(db, "S01.CN.DP#2", 15.5); // modify
    await saveSimulation(db, "S01.PR.LM#2", 9);
    expect(await db.simulations.get("S01.CN.DP#2")).toMatchObject({ grade: 15.5, referentialVersion: REFERENTIAL_S01_PC.version });
    expect(await snapshot(db)).toEqual(before);
    await deleteSimulation(db, "S01.CN.DP#2");
    expect(await db.simulations.count()).toBe(1);
    expect(await clearSimulations(db)).toBe(1);
    expect(await db.simulations.count()).toBe(0);
    expect(await snapshot(db)).toEqual(before);
  });

  it("are refused on a real result, a retake, unknown weights, MECA, CDSF or out of range", async () => {
    const db = fresh();
    await importText(db, syntheticExport);
    await expect(saveSimulation(db, "S01.CN.DP#1", 10)).rejects.toThrow(RangeError); // real 15
    await expect(saveSimulation(db, "S01.PR.PET#4", 10)).rejects.toThrow(RangeError); // retake 0 %
    await expect(saveSimulation(db, "S01.AG.IAG#1", 10)).rejects.toThrow(RangeError);
    await expect(saveSimulation(db, "S01.CN.MECA#2", 10)).rejects.toThrow(RangeError);
    await expect(saveSimulation(db, "S01.CDSF.PIL#1", 10)).rejects.toThrow(RangeError);
    await expect(saveSimulation(db, "S01.CN.DP#2", 21)).rejects.toThrow(RangeError);
    await expect(saveSimulation(db, "S01.XX#1", 10)).rejects.toThrow(RangeError);
    expect(await db.simulations.count()).toBe(0);
  });

  it("an automatic, reliable real grade deletes the simulation in the import transaction", async () => {
    const db = fresh();
    await importText(db, syntheticExport); // DP_EXA_2 without grade
    await saveSimulation(db, "S01.CN.DP#2", 14);
    await saveSimulation(db, "S01.PR.LM#1", 12); // untouched by this import
    const s = await importText(db, makeAuriga(withRow("CN_PC_DP_EXA_2", "11", "60")));
    expect(s.simulationsReplaced).toBe(1);
    expect(await db.simulations.get("S01.CN.DP#2")).toBeUndefined();
    expect(await db.simulations.get("S01.PR.LM#1")).toBeDefined();
    expect((await db.assessments.get(`${P}CN_PC_DP_EXA_2`))?.grade).toBe(11);
  });

  it("a pending row (no grade yet) keeps the simulation", async () => {
    const db = fresh();
    await saveSimulation(db, "S01.CN.DP#2", 14);
    const s = await importText(db, syntheticExport); // row exists, grade empty
    expect(s.simulationsReplaced).toBe(0);
    expect(await db.simulations.get("S01.CN.DP#2")).toBeDefined();
  });

  it("is atomic: if the import fails, neither the grade nor the deletion is written", async () => {
    const db = fresh();
    await importText(db, syntheticExport);
    await saveSimulation(db, "S01.CN.DP#2", 14);
    const before = await snapshot(db);
    vi.spyOn(db.imports, "add").mockImplementation(() => { throw new Error("boom"); });
    await expect(importText(db, makeAuriga(withRow("CN_PC_DP_EXA_2", "11", "60")))).rejects.toThrow("boom");
    vi.restoreAllMocks();
    expect(await snapshot(db)).toEqual(before);
    expect(await db.simulations.get("S01.CN.DP#2")).toMatchObject({ grade: 14 });
  });

  it("a manual correction with a grade on an attached evaluation deletes its simulation", async () => {
    const db = fresh();
    await importText(db, syntheticExport);
    await saveSimulation(db, "S01.CN.DP#2", 14);
    await saveManual(db, { id: `${P}CN_PC_DP_EXA_2`, curriculum: null, semester: "S01", subjectId: "S01.CN.DP", label: "x", coefficient: 60, status: "graded", grade: 9 });
    expect(await db.simulations.count()).toBe(0);
  });
});

// ------------------------------------------------------------------ decisions

describe("link decisions (OBM, NUM: Q3, Q4)", () => {
  it("a proposed grade keeps the simulation until confirmed; confirmation deletes it; cancelling never re-creates it", async () => {
    const db = fresh();
    await saveSimulation(db, "S01.CN.OBM#1", 16);
    const s = await importText(db, syntheticExport); // OBM_EXA_1 = 7, only proposed
    expect(s.simulationsReplaced).toBe(0);
    expect(await db.simulations.get("S01.CN.OBM#1")).toBeDefined();
    const events = await db.gradeEvents.count();

    await rejectLink(db, `${P}CN_PC_OBM_EXA_1`, "S01.CN.OBM#1");
    expect(await db.simulations.get("S01.CN.OBM#1")).toBeDefined(); // rejected: kept

    const deleted = await confirmLink(db, `${P}CN_PC_OBM_EXA_1`, "S01.CN.OBM#1");
    expect(deleted).toEqual(["S01.CN.OBM#1"]);
    expect(await db.simulations.count()).toBe(0);

    await cancelLinkDecision(db, `${P}CN_PC_OBM_EXA_1`);
    expect(await db.simulations.count()).toBe(0); // never restored (Q3)
    expect((await db.assessments.get(`${P}CN_PC_OBM_EXA_1`))?.grade).toBe(7); // no real grade deleted
    expect(await db.gradeEvents.count()).toBe(events); // decisions never journal grades
  });

  it("proposals are confirmed only when ticked at import; re-import never overwrites a decision", async () => {
    const db = fresh();
    const s = await importText(db, syntheticExport, [`${P}CN_PC_OBM_EXA_2`, `${P}CN_PC_DP_EXA_1`, `${P}CN_PC_MECA_EXA_2`]);
    expect(s.linksConfirmed).toBe(1); // only the real proposal (OBM_EXA_2); confirmed and contradictory rows are ignored
    expect((await db.linkDecisions.toArray()).map((d) => [d.assessmentId, d.officialKey, d.decision])).toEqual([[`${P}CN_PC_OBM_EXA_2`, "S01.CN.OBM#2", "confirmed"]]);
    await rejectLink(db, `${P}CN_PC_OBM_EXA_1`, "S01.CN.OBM#1");
    const again = await importText(db, syntheticExport);
    expect(again).toMatchObject({ created: 0, updated: 0, linksConfirmed: 0 });
    expect(await db.assessments.count()).toBe(22); // no duplicate
    expect((await db.linkDecisions.get(`${P}CN_PC_OBM_EXA_1`))?.decision).toBe("rejected");
  });

  it("the view counts a proposed grade only after confirmation; MECA's contradictory grade never", async () => {
    const db = fresh();
    await importText(db, syntheticExport);
    const load = async () => semesterOfficialView({ assessments: await db.assessments.toArray(), decisions: await db.linkDecisions.toArray(), simulations: {}, raw: {} }, "S01")!;
    const obm = (v: Awaited<ReturnType<typeof load>>) => v.ues.flatMap((u) => u.ecues).find((e) => e.subject.id === "S01.CN.OBM")!.comp!;
    expect(obm(await load()).average.value).toBeNull(); // EXA_1 7 and EXA_2 10 proposed, EXA_3 pending
    await confirmLink(db, `${P}CN_PC_OBM_EXA_1`, "S01.CN.OBM#1");
    expect(obm(await load()).average.value).toBe(7);
    const meca = (await load()).ues.flatMap((u) => u.ecues).find((e) => e.subject.id === "S01.CN.MECA")!.comp!;
    expect(meca.average.value).toBeNull();
    expect(meca.notCounted).toEqual([`${P}CN_PC_MECA_EXA_2`]);
    expect(meca.blocked).toBe("contradictory");
    // No UE-level guarantee exists in the view (B1): only an indicative average.
    for (const u of (await load()).ues) expect(Object.keys(u.average).sort()).toEqual(["complete", "value"]);
  });

  it("a manual grade counts only once the student attaches it", async () => {
    const db = fresh();
    const m = await saveManual(db, { curriculum: null, semester: "S01", subjectId: "S01.PR.LM", label: "DM", coefficient: 20, status: "graded", grade: 13 });
    await saveSimulation(db, "S01.PR.LM#1", 8);
    const lm = async () => semesterOfficialView({ assessments: await db.assessments.toArray(), decisions: await db.linkDecisions.toArray(), simulations: {}, raw: {} }, "S01")!
      .ues.flatMap((u) => u.ecues).find((e) => e.subject.id === "S01.PR.LM")!.comp!;
    expect((await lm()).average.value).toBeNull();
    await confirmLink(db, m.id, "S01.PR.LM#1");
    expect((await lm()).average.value).toBe(13);
    expect(await db.simulations.count()).toBe(0);
  });
});

// ------------------------------------------------------------------ referential update (Q2)

describe("referential update on first load (Q2)", () => {
  it("deletes only replaced simulations, once, without touching grades, history or decisions", async () => {
    const db = fresh();
    await importText(db, syntheticExport);
    await db.meta.put({ key: referentialMetaKey("S01"), value: "2026-12-01.0" }); // older version
    // A simulation left on an evaluation that has an effective real grade (written directly).
    await db.simulations.bulkPut([
      { officialKey: "S01.CN.DP#1", grade: 3, createdAt: "t", updatedAt: "t", referentialVersion: "2026-12-01.0" },
      { officialKey: "S01.CN.OBM#1", grade: 3, createdAt: "t", updatedAt: "t", referentialVersion: "2026-12-01.0" }, // proposed: kept
      { officialKey: "S01.PR.LM#1", grade: 3, createdAt: "t", updatedAt: "t", referentialVersion: "2026-12-01.0" },
    ]);
    await db.linkDecisions.put({ assessmentId: `${P}CN_PC_OBM_EXA_2`, officialKey: "S01.CN.OBM#2", decision: "rejected", fingerprint: "stale", referentialVersion: "2026-12-01.0", at: "t" });
    const before = await snapshot(db);
    const decisions = await db.linkDecisions.toArray();
    expect(await syncReferentials(db)).toEqual({ ok: true, changed: true, deletedSimulations: 1 });
    expect((await db.simulations.toArray()).map((s) => s.officialKey).sort()).toEqual(["S01.CN.OBM#1", "S01.PR.LM#1"]);
    expect(await syncReferentials(db)).toEqual({ ok: true, changed: false, deletedSimulations: 0 });
    const after = await snapshot(db);
    expect({ ...after, meta: [] }).toEqual({ ...before, meta: [] });
    expect(await db.linkDecisions.toArray()).toEqual(decisions); // never rewritten nor moved
  });

  it("stops cleanly and reports a failure, writing nothing", async () => {
    const db = fresh();
    await db.open();
    vi.spyOn(db.meta, "put").mockImplementation(() => { throw new Error("disk"); });
    const r = await syncReferentials(db);
    expect(r.ok).toBe(false);
    vi.restoreAllMocks();
    expect(await db.meta.get(referentialMetaKey("S01"))).toBeUndefined();
  });
});

// ------------------------------------------------------------------ backups v3

describe("backups v3", () => {
  it("round-trips simulations (tagged) and decisions, kept apart from real grades", async () => {
    const db = fresh();
    await importText(db, syntheticExport);
    await saveSimulation(db, "S01.CN.DP#2", 14);
    await confirmLink(db, `${P}CN_PC_OBM_EXA_1`, "S01.CN.OBM#1");
    const b = await exportBackup(db);
    expect(b.schemaVersion).toBe(3);
    expect(b.referentialVersion).toBe(REFERENTIAL_S01_PC.version);
    expect(b.simulations).toEqual([expect.objectContaining({ kind: "simulation", officialKey: "S01.CN.DP#2", grade: 14 })]);
    expect(b.assessments.some((a) => a.id.includes("#"))).toBe(false);
    const db2 = fresh();
    const r = await restoreBackup(db2, JSON.parse(JSON.stringify(b)));
    expect(r).toMatchObject({ ok: true, counts: { assessments: 22, simulations: 1, linkDecisions: 1 } });
    expect(await snapshot(db2)).toEqual(await snapshot(db));
    expect(await db2.simulations.toArray()).toEqual(await db.simulations.toArray());
    expect(await db2.linkDecisions.toArray()).toEqual(await db.linkDecisions.toArray());
  });

  it("restoring never turns a simulation into a grade and drops one already replaced", async () => {
    const db = fresh();
    await importText(db, syntheticExport);
    const b = await exportBackup(db);
    const tampered = {
      ...b,
      simulations: [
        { kind: "simulation", officialKey: "S01.CN.DP#1", grade: 2, createdAt: "t", updatedAt: "t", referentialVersion: "x" }, // real 15 exists
        { kind: "simulation", officialKey: "S01.PR.LM#2", grade: 11, createdAt: "t", updatedAt: "t", referentialVersion: "x" },
      ],
    };
    const db2 = fresh();
    const r = await restoreBackup(db2, tampered);
    expect(r).toMatchObject({ ok: true, counts: { simulations: 1 } });
    expect((await db2.simulations.toArray()).map((s) => s.officialKey)).toEqual(["S01.PR.LM#2"]);
    expect((await db2.assessments.get(`${P}CN_PC_DP_EXA_1`))?.grade).toBe(15);
    // A simulation without its tag is rejected as a whole (nothing written).
    const db3 = fresh();
    expect((await restoreBackup(db3, { ...b, simulations: [{ officialKey: "S01.PR.LM#2", grade: 11, createdAt: "t", updatedAt: "t", referentialVersion: "x" }] })).ok).toBe(false);
    expect(await db3.assessments.count()).toBe(0);
  });

  it("accepts a v2 backup without the new arrays", async () => {
    const db = fresh();
    await importText(db, syntheticExport);
    const { simulations: _s, linkDecisions: _l, referentialVersion: _r, ...rest } = await exportBackup(db);
    void _s; void _l; void _r;
    const db2 = fresh();
    expect(await restoreBackup(db2, { ...rest, schemaVersion: 2 })).toMatchObject({ ok: true, counts: { assessments: 22, simulations: 0, linkDecisions: 0 } });
  });
});

// ------------------------------------------------------------------ non-numeric values & labels

describe("non-numeric values and labels", () => {
  it("keeps VA raw (never 0), with no required grade on the ECUE", async () => {
    const db = fresh();
    await importText(db, makeAuriga(withRow("CN_PC_DP_EXA_2", "VA", "60")));
    const row = await db.assessments.get(`${P}CN_PC_DP_EXA_2`);
    expect(row).toMatchObject({ grade: null, status: "awaiting_grade" });
    const raw = (await db.meta.get(RAW_VALUES_KEY))?.value as Record<string, string>;
    expect(raw[`${P}CN_PC_DP_EXA_2`]).toBe("VA");
    const dp = semesterOfficialView({ assessments: await db.assessments.toArray(), decisions: [], simulations: {}, raw }, "S01")!
      .ues.flatMap((u) => u.ecues).find((e) => e.subject.id === "S01.CN.DP")!.comp!;
    expect(dp.blocked).toBe("non_numeric");
    expect(dp.average.value).toBeCloseTo((20 * 15 + 20 * 12) / 40, 12); // 13.5: VA is not a 0
    // A later numeric grade replaces the raw value.
    await importText(db, makeAuriga(withRow("CN_PC_DP_EXA_2", "11", "60")));
    expect(((await db.meta.get(RAW_VALUES_KEY))?.value as Record<string, string>)[`${P}CN_PC_DP_EXA_2`]).toBeUndefined();
  });

  it("custom label first, then the official text; generic kind translated in English (D10)", () => {
    const ev = REFERENTIAL_S01_PC.ecues.find((e) => e.subjectId === "S01.CN.DP")!.evaluations[0]!;
    const tFr = (k: keyof typeof fr) => fr[k];
    const tEn = (k: keyof typeof en) => en[k];
    expect(officialEvalLabel(ev, "fr", tFr, "Mon contrôle")).toEqual({ main: "Mon contrôle", kind: "Examen", custom: true });
    expect(officialEvalLabel(ev, "fr", tFr)).toEqual({ main: "Contrôle de cours (30 min)", kind: "Examen", custom: false });
    expect(officialEvalLabel(ev, "en", tEn)).toEqual({ main: "Contrôle de cours (30 min)", kind: "Exam", custom: false });
  });
});

// ------------------------------------------------------------------ no duplicate rows (2026-12-13)

describe("one row per evaluation in the view (synthetic export)", () => {
  it("each Auriga row appears once, OBM and MECA have only their sheet rows, grades untouched", async () => {
    const db = fresh();
    await importText(db, syntheticExport);
    const before = await snapshot(db);
    const view = semesterOfficialView({ assessments: await db.assessments.toArray(), decisions: [], simulations: {}, raw: {} }, "S01")!;
    const seen: string[] = [];
    for (const e of view.ues.flatMap((u) => u.ecues)) {
      if (!e.comp) continue;
      for (const v of e.comp.evaluations) {
        if (v.assessmentId) seen.push(v.assessmentId);
        if (v.pending) seen.push(v.pending.assessmentId);
      }
      seen.push(...e.comp.unplaced);
    }
    expect(new Set(seen).size).toBe(seen.length); // never twice
    const ecueOf = (id: string) => view.ues.flatMap((u) => u.ecues).find((e) => e.subject.id === id)!.comp!;
    const obm = ecueOf("S01.CN.OBM");
    expect(obm.evaluations.length + obm.unplaced.length).toBe(3);
    expect(obm.evaluations.map((v) => v.pending?.assessmentId ?? v.assessmentId)).toEqual([`${P}CN_PC_OBM_EXA_1`, `${P}CN_PC_OBM_EXA_2`, `${P}CN_PC_OBM_EXA_3`]); // EXA_3: automatic, no grade yet
    const meca = ecueOf("S01.CN.MECA");
    expect(meca.evaluations.length + meca.unplaced.length).toBe(3);
    expect(meca.evaluations[2]!.pending).toMatchObject({ assessmentId: `${P}CN_PC_MECA_EXA_2`, kind: "contradiction" });
    expect(await snapshot(db)).toEqual(before); // display only: nothing written
  });
});

// ------------------------------------------------------------------ short labels (2026-12-13)

describe("row labels are short official titles, never a description", () => {
  const tFr = (k: keyof typeof fr) => fr[k];
  const ev = (key: string) => REFERENTIAL_S01_PC.ecues.flatMap((e) => e.evaluations).find((v) => v.key === key)!;
  it("PET and C: the long 'Exercices' paragraph and the machine-room exam sentence stay in the details", () => {
    for (const k of ["S01.PR.PET#2", "S01.PR.CB#2"]) {
      expect(officialEvalLabel(ev(k), "fr", tFr)).toEqual({ main: "Exercices", kind: "", custom: false });
      expect(ev(k).description.length).toBeGreaterThan(300); // kept, untouched
    }
    for (const k of ["S01.PR.PET#3", "S01.PR.CB#3"]) expect(officialEvalLabel(ev(k), "fr", tFr).main).toBe("Examen final");
    // "TP en condition d'exam" is a short official title: FAF 20 % in PET, EXA 20 % in C.
    expect(officialEvalLabel(ev("S01.PR.PET#1"), "fr", tFr)).toEqual({ main: "TP en condition d'exam", kind: "Face à face d'évaluation", custom: false });
    expect(officialEvalLabel(ev("S01.PR.CB#4"), "fr", tFr)).toEqual({ main: "TP en condition d'exam", kind: "Examen", custom: false });
  });
  it("no row of any ECUE uses a description longer than a short title", () => {
    for (const v of REFERENTIAL_S01_PC.ecues.flatMap((e) => e.evaluations)) {
      const l = officialEvalLabel(v, "fr", tFr);
      expect(l.main.length).toBeLessThanOrEqual(40);
      expect(l.main === v.label || isShortTitle(v.description)).toBe(true);
    }
    expect(isShortTitle("Contrôle de cours (30 min)")).toBe(true);
    expect(isShortTitle("Examen en salle machine d'évaluation de l'ensemble des AAVs de l'ECUE")).toBe(false);
  });
});
