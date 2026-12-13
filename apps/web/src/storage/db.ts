import Dexie, { type EntityTable } from "dexie";
import type { GradeEvent, Goal, ImportRecord, StoredAssessment, StoredLinkDecision, StoredScenario, StoredSimulation } from "./schema";

export class EpiGradesDB extends Dexie {
  assessments!: EntityTable<StoredAssessment, "id">;
  gradeEvents!: EntityTable<GradeEvent, "seq">;
  imports!: EntityTable<ImportRecord, "id">;
  goals!: EntityTable<Goal, "id">;
  scenarios!: EntityTable<StoredScenario, "id">;
  meta!: EntityTable<{ key: string; value: unknown }, "key">;
  simulations!: EntityTable<StoredSimulation, "officialKey">;
  linkDecisions!: EntityTable<StoredLinkDecision, "assessmentId">;

  constructor(name = "epigrades") {
    super(name);
    // Schema v1. Any change = a new version() with an upgrade function; never edit this one.
    this.version(1).stores({
      assessments: "id, curriculum, subjectId, updatedAt",
      gradeEvents: "++seq, assessmentId, at, importId",
      imports: "id, at",
      goals: "id, scope, targetId",
      scenarios: "id",
      meta: "key",
    });
    // v2 (2026-11-27): semester + mapping on assessments. Existing rows keep all
    // their data; the new fields are null (legacy free-text subjects).
    this.version(2)
      .stores({ assessments: "id, curriculum, subjectId, semester, updatedAt" })
      .upgrade((tx) =>
        tx
          .table("assessments")
          .toCollection()
          .modify((a: Record<string, unknown>) => {
            if (a.semester === undefined) a.semester = null;
            if (a.mapping === undefined) a.mapping = null;
          }),
      );
    // v3 (2026-12-13, academic reform): two NEW tables only. No existing row is
    // read, rewritten or deleted, so there is no upgrade function on purpose.
    this.version(3).stores({ simulations: "officialKey", linkDecisions: "assessmentId" });
  }
}
