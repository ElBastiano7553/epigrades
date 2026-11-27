import Dexie, { type EntityTable } from "dexie";
import type { GradeEvent, Goal, ImportRecord, StoredAssessment, StoredScenario } from "./schema";

export class EpiGradesDB extends Dexie {
  assessments!: EntityTable<StoredAssessment, "id">;
  gradeEvents!: EntityTable<GradeEvent, "seq">;
  imports!: EntityTable<ImportRecord, "id">;
  goals!: EntityTable<Goal, "id">;
  scenarios!: EntityTable<StoredScenario, "id">;
  meta!: EntityTable<{ key: string; value: unknown }, "key">;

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
  }
}
