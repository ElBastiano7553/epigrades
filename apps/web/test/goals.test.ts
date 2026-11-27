import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { EpiGradesDB } from "@/storage/db";
import {
  deleteScenario, exportBackup, getDefaultGoal, restoreBackup, saveManual, saveScenario, setDefaultGoal, setGoal,
} from "@/storage/repository";

let db: EpiGradesDB;
beforeEach(() => {
  db = new EpiGradesDB(`test-${crypto.randomUUID()}`);
});
afterEach(async () => {
  if (db.isOpen()) await db.delete();
});

describe("goals", () => {
  it("defaults to 10 and stores a free value", async () => {
    expect(await getDefaultGoal(db)).toBe(10);
    await setDefaultGoal(db, 13.5);
    expect(await getDefaultGoal(db)).toBe(13.5);
  });
  it("rejects goals outside [0, 20]", async () => {
    await expect(setDefaultGoal(db, 21)).rejects.toThrow(RangeError);
    await expect(setGoal(db, "ue", "S01.CN", -1)).rejects.toThrow(RangeError);
  });
  it("sets, updates and removes a per-item goal, keeping createdAt", async () => {
    await setGoal(db, "subject", "S01.CN.DP", 14);
    const first = await db.goals.get("subject:S01.CN.DP");
    await setGoal(db, "subject", "S01.CN.DP", 16);
    const second = await db.goals.get("subject:S01.CN.DP");
    expect(second).toMatchObject({ scope: "subject", targetId: "S01.CN.DP", target: 16, createdAt: first!.createdAt });
    await setGoal(db, "subject", "S01.CN.DP", null);
    expect(await db.goals.count()).toBe(0);
  });
});

describe("scenarios never touch real data", () => {
  it("saves a scenario apart from assessments and journal", async () => {
    const a = await saveManual(db, { curriculum: null, subjectId: "A", label: "x", coefficient: 1, status: "awaiting_grade", grade: null });
    const events = await db.gradeEvents.count();
    const id = await saveScenario(db, { name: "Optimiste", grades: { [a.id]: 15, "ecue:S01.CN.APIS": 12, bad: 30 } });
    expect(await db.scenarios.get(id)).toMatchObject({ name: "Optimiste", grades: { [a.id]: 15, "ecue:S01.CN.APIS": 12 } });
    expect(await db.assessments.get(a.id)).toMatchObject({ status: "awaiting_grade", grade: null });
    expect(await db.gradeEvents.count()).toBe(events);
    await deleteScenario(db, id);
    expect(await db.scenarios.count()).toBe(0);
    expect(await db.assessments.count()).toBe(1);
  });
  it("goals and scenarios survive a backup round trip", async () => {
    await setDefaultGoal(db, 12);
    await setGoal(db, "ue", "S01.CN", 14);
    await saveScenario(db, { name: "s", grades: { x: 11 } });
    const backup = await exportBackup(db);
    const other = new EpiGradesDB(`test-${crypto.randomUUID()}`);
    expect((await restoreBackup(other, JSON.parse(JSON.stringify(backup)))).ok).toBe(true);
    expect(await getDefaultGoal(other)).toBe(12);
    expect(await other.goals.get("ue:S01.CN")).toMatchObject({ target: 14 });
    expect(await other.scenarios.count()).toBe(1);
    await other.delete();
  });
});
