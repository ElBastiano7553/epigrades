import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { EpiGradesDB } from "@/storage/db";
import { deleteAssessment, exportBackup, restoreBackup, saveManual, wipeAll } from "@/storage/repository";

let db: EpiGradesDB;
beforeEach(() => {
  db = new EpiGradesDB(`test-${crypto.randomUUID()}`);
});
afterEach(async () => {
  if (db.isOpen()) await db.delete();
});

const base = { curriculum: null, subjectId: "A", label: "Partiel", coefficient: 2, status: "graded" as const, grade: 14 };

describe("manual entry", () => {
  it("creates an assessment and journals it", async () => {
    const a = await saveManual(db, base);
    expect(a.provenance).toBe("manual");
    const events = await db.gradeEvents.toArray();
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({ kind: "created", after: { grade: 14 } });
  });

  it("journals grade changes, not no-op saves", async () => {
    const a = await saveManual(db, base);
    await saveManual(db, { ...base, id: a.id });
    await saveManual(db, { ...base, id: a.id, grade: 16 });
    const kinds = (await db.gradeEvents.toArray()).map((e) => e.kind);
    expect(kinds).toEqual(["created", "grade_changed"]);
  });

  it("marks edits of imported grades as corrections", async () => {
    await db.assessments.put({ ...base, id: "2627_X_S01_A_EXA", examType: "", provenance: "auriga_csv", createdAt: "t", updatedAt: "t", semester: null, mapping: null });
    const a = await saveManual(db, { ...base, id: "2627_X_S01_A_EXA", grade: 15 });
    expect(a.provenance).toBe("correction");
  });

  it("rejects invalid grades and never writes them", async () => {
    await expect(saveManual(db, { ...base, grade: 21 })).rejects.toThrow(RangeError);
    await expect(saveManual(db, { ...base, grade: null })).rejects.toThrow(RangeError);
    expect(await db.assessments.count()).toBe(0);
  });

  it("drops the grade of a non-graded assessment", async () => {
    const a = await saveManual(db, { ...base, status: "upcoming" });
    expect(a.grade).toBeNull();
  });

  it("journals deletions", async () => {
    const a = await saveManual(db, base);
    await deleteAssessment(db, a.id);
    expect(await db.assessments.count()).toBe(0);
    expect((await db.gradeEvents.toArray()).at(-1)?.kind).toBe("deleted");
  });
});

describe("backup", () => {
  it("round-trips through JSON", async () => {
    await saveManual(db, base);
    await db.goals.put({ id: "g", scope: "semester", targetId: "S01", target: 12, createdAt: "t", achievedAt: null });
    const json = JSON.parse(JSON.stringify(await exportBackup(db)));

    const other = new EpiGradesDB(`test-${crypto.randomUUID()}`);
    const r = await restoreBackup(other, json);
    expect(r.ok).toBe(true);
    expect(await other.assessments.toArray()).toEqual(await db.assessments.toArray());
    expect(await other.goals.count()).toBe(1);
    await other.delete();
  });

  it("refuses invalid backups without touching existing data", async () => {
    await saveManual(db, base);
    const bad = { ...(await exportBackup(db)), assessments: [{ id: "x", grade: 99 }] };
    const r = await restoreBackup(db, bad);
    expect(r.ok).toBe(false);
    expect(await db.assessments.count()).toBe(1);
    expect((await restoreBackup(db, { format: "other" })).ok).toBe(false);
    expect((await restoreBackup(db, null)).ok).toBe(false);
  });
});

describe("wipe", () => {
  it("deletes the whole database", async () => {
    await saveManual(db, base);
    const name = db.name;
    await wipeAll(db);
    const fresh = new EpiGradesDB(name);
    expect(await fresh.assessments.count()).toBe(0);
    await fresh.delete();
  });
});
