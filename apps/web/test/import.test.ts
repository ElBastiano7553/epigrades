import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { parseAurigaCsv, planImport, S01_2627 } from "@epigrades/engine";
import { EpiGradesDB } from "@/storage/db";
import { applyImport, getTrack, saveManual } from "@/storage/repository";
import { makeAuriga, syntheticExport, syntheticRows } from "../../../packages/engine/test/auriga-fixture";

let db: EpiGradesDB;
beforeEach(() => {
  db = new EpiGradesDB(`imp-${crypto.randomUUID()}`);
});
afterEach(async () => {
  await db.delete();
});

const P = "2627_I_INF_FISE_S01_";
const file = { name: "export.csv", sha256: "x" };
const existing = async () => (await db.assessments.toArray()).map((a) => ({ id: a.id, grade: a.grade, coefficient: a.coefficient, provenance: a.provenance }));
const plan = async (text: string, track: "PC" | "PA" = "PC") => planImport(parseAurigaCsv(text), S01_2627, track, await existing());

describe("Auriga import", () => {
  // Adapted 2026-12-13 (D11): the import no longer writes the track; only PC is offered.
  it("stores every row with its association and journal, without writing a track", async () => {
    const p = await plan(syntheticExport);
    const s = await applyImport(db, p, {}, file);
    expect(s.created).toBe(22);
    const dp = await db.assessments.get(`${P}CN_PC_DP_EXA_1`);
    expect(dp).toMatchObject({ subjectId: "S01.CN.DP", semester: "S01", mapping: "auto", provenance: "auriga_csv", grade: 15, coefficient: 20, label: "CN_PC_DP_EXA_1" });
    const pending = await db.assessments.get(`${P}CN_PC_DP_EXA_2`);
    expect(pending).toMatchObject({ status: "awaiting_grade", grade: null });
    const sem = await db.assessments.get(`${P}CN_PA_SEM_EXA_1`);
    expect(sem?.subjectId).toBeNull(); // other track: stored but not attached
    expect(await getTrack(db, "S01")).toBeNull();
    expect(await db.gradeEvents.count()).toBe(22);
    expect(await db.imports.count()).toBe(1);
  });

  it("re-importing the same file changes nothing and creates no duplicate", async () => {
    await applyImport(db, await plan(syntheticExport), {}, file);
    const s = await applyImport(db, await plan(syntheticExport), {}, file);
    expect(s).toMatchObject({ created: 0, updated: 0, unchanged: 22 });
    expect(await db.assessments.count()).toBe(22);
    expect(await db.gradeEvents.count()).toBe(22);
  });

  it("applies published and changed grades, keeps manual grades and missing rows", async () => {
    await applyImport(db, await plan(syntheticExport), {}, file);
    // The student corrected a grade by hand.
    await saveManual(db, { id: `${P}PI_MDT_EXF`, curriculum: null, subjectId: "S01.PI.MDT", label: "x", coefficient: 100, status: "graded", grade: 19 });
    const next = syntheticRows
      .filter((r) => !r[0].endsWith("PR_NUM_EXA_2")) // disappears from the new export
      .map((r) => (r[0].endsWith("DP_EXA_2") ? [r[0], r[1], "14", r[3]] : r[0].endsWith("CAML_EXF") ? [r[0], r[1], "6", r[3]] : r[0].endsWith("MDT_EXF") ? [r[0], r[1], "18.5", r[3]] : r)) as typeof syntheticRows;
    const p = await plan(makeAuriga(next));
    expect(p.diff.counts).toMatchObject({ grade_published: 1, grade_changed: 1, conflict_manual: 1, missing_from_new: 1 });
    // With every change accepted (take = true), the three changes are applied.
    expect((await applyImport(db, p, {}, file)).updated).toBe(3);
    // Same scenario with the UI default for conflicts: the manual grade is NOT taken.
    const db2 = new EpiGradesDB(`imp-${crypto.randomUUID()}`);
    await applyImport(db2, planImport(parseAurigaCsv(syntheticExport), S01_2627, "PC"), {}, file);
    await saveManual(db2, { id: `${P}PI_MDT_EXF`, curriculum: null, subjectId: "S01.PI.MDT", label: "x", coefficient: 100, status: "graded", grade: 19 });
    const ex2 = (await db2.assessments.toArray()).map((a) => ({ id: a.id, grade: a.grade, coefficient: a.coefficient, provenance: a.provenance }));
    const p2 = planImport(parseAurigaCsv(makeAuriga(next)), S01_2627, "PC", ex2);
    const s2 = await applyImport(db2, p2, { [`${P}PI_MDT_EXF`]: { subjectId: "S01.PI.MDT", take: false } }, file);
    expect(s2.keptManual).toBe(1);
    expect((await db2.assessments.get(`${P}PI_MDT_EXF`))?.grade).toBe(19);
    expect((await db2.assessments.get(`${P}PI_MDT_EXF`))?.provenance).toBe("correction");
    expect((await db2.assessments.get(`${P}CN_PC_DP_EXA_2`))).toMatchObject({ grade: 14, status: "graded" });
    expect((await db2.assessments.get(`${P}PR_CAML_EXF`))?.grade).toBe(6);
    expect(await db2.assessments.get(`${P}PR_NUM_EXA_2`)).toBeDefined(); // never deleted
    const kinds = (await db2.gradeEvents.where("assessmentId").equals(`${P}PR_CAML_EXF`).toArray()).map((e) => e.kind);
    expect(kinds).toEqual(["created", "grade_changed"]);
    await db2.delete();
  });

  it("records the student's association choice", async () => {
    const p = await plan(syntheticExport);
    await applyImport(db, p, { [`${P}CN_PA_SEM_EXA_1`]: { subjectId: "S01.CN.TAA", take: true } }, file);
    expect(await db.assessments.get(`${P}CN_PA_SEM_EXA_1`)).toMatchObject({ subjectId: "S01.CN.TAA", mapping: "user" });
  });

  // Adapted 2026-12-13 (D11): the UI no longer offers PA; an engine plan built for PA
  // still re-attaches rows without touching grades, and an old PA value stays in meta.
  it("re-planning with another track re-attaches rows without touching grades", async () => {
    await db.meta.put({ key: "track:S01", value: "PA" });
    await applyImport(db, await plan(syntheticExport, "PC"), {}, file);
    const s = await applyImport(db, await plan(syntheticExport, "PA"), {}, file);
    expect(s.updated).toBe(0);
    expect(s.remapped).toBeGreaterThan(0);
    expect(await db.assessments.get(`${P}CN_PA_SEM_EXA_1`)).toMatchObject({ subjectId: "S01.CN.SEM" });
    expect(await db.assessments.get(`${P}CN_PC_DP_EXA_1`)).toMatchObject({ subjectId: null, grade: 15 });

    expect(await getTrack(db, "S01")).toBe("PA"); // kept, never overwritten (D11)
  });
});
