import Dexie from "dexie";
import { afterEach, describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { EpiGradesDB } from "@/storage/db";
import { exportBackup, restoreBackup } from "@/storage/repository";

const v1Backup = JSON.parse(readFileSync(new URL("./fixtures/backup-v1.json", import.meta.url), "utf8"));
const cleanup: Dexie[] = [];
afterEach(async () => {
  for (const d of cleanup.splice(0)) await d.delete();
});

describe("IndexedDB migration v1 → v2", () => {
  it("keeps every v1 assessment and event, adding null semester/mapping", async () => {
    const name = `mig-${crypto.randomUUID()}`;
    // Exactly the v1 schema shipped in the first version.
    const old = new Dexie(name);
    old.version(1).stores({
      assessments: "id, curriculum, subjectId, updatedAt",
      gradeEvents: "++seq, assessmentId, at, importId",
      imports: "id, at",
      goals: "id, scope, targetId",
      scenarios: "id",
      meta: "key",
    });
    await old.table("assessments").bulkAdd(v1Backup.assessments);
    await old.table("gradeEvents").bulkAdd(v1Backup.gradeEvents);
    old.close();

    const db = new EpiGradesDB(name);
    cleanup.push(db);
    const rows = await db.assessments.orderBy("id").toArray();
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({ subjectId: "Maths", grade: 12.5, semester: null, mapping: null, provenance: "manual" });
    expect(await db.gradeEvents.count()).toBe(2);
    expect(db.verno).toBe(3); // adapted 2026-12-13: schema v3 adds two empty tables
  });
});

describe("restoring an old (v1) JSON backup", () => {
  it("is accepted and upgraded", async () => {
    const db = new EpiGradesDB(`mig-${crypto.randomUUID()}`);
    cleanup.push(db);
    const r = await restoreBackup(db, v1Backup);
    expect(r).toMatchObject({ ok: true, counts: { assessments: 2, gradeEvents: 2 } });
    const a = await db.assessments.get("manual:7d3f0c1e-0000-4000-8000-000000000002");
    expect(a).toMatchObject({ grade: 15, coefficient: 2, semester: null, mapping: null });
    const out = await exportBackup(db);
    expect(out.schemaVersion).toBe(3); // adapted 2026-12-13: backup format v3
  });
  it("rejects unknown future versions", async () => {
    const db = new EpiGradesDB(`mig-${crypto.randomUUID()}`);
    cleanup.push(db);
    // Adapted 2026-12-13: v3 is now known; the first unknown version is 4.
    expect((await restoreBackup(db, { ...v1Backup, schemaVersion: 4 })).ok).toBe(false);
  });
});
