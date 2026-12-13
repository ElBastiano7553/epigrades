import { z } from "zod";

/** Assessment as stored locally. The id is the full Auriga code (or a generated id for manual entries). */
export const provenanceSchema = z.enum(["auriga_csv", "auriga_pdf", "ocr", "manual", "correction", "json_backup"]);
export const statusSchema = z.enum(["graded", "awaiting_grade", "upcoming", "absent", "cancelled", "excluded"]);

const grade = z.number().min(0).max(20).nullable();
const coefficient = z.number().min(0).nullable();

export const storedAssessmentSchema = z.object({
  id: z.string().min(1).max(200),
  /** Curriculum reference "<curriculumId>@<version>", null until the student picks a track. */
  curriculum: z.string().max(200).nullable(),
  subjectId: z.string().max(200).nullable(),
  label: z.string().max(300),
  examType: z.string().max(200),
  coefficient,
  status: statusSchema,
  grade,
  provenance: provenanceSchema,
  createdAt: z.string(),
  updatedAt: z.string(),
  // Added in schema v2 (absent from v1 data, defaulted to null):
  /** Semester code ("S01"), null for legacy free-text entries. */
  semester: z.string().max(20).nullable().default(null),
  /** How subjectId was set: from a recognised code, by the student, or not at all. */
  mapping: z.enum(["auto", "user"]).nullable().default(null),
});
export type StoredAssessment = z.infer<typeof storedAssessmentSchema>;

/** Append-only journal: the only basis for history. Nothing is ever back-dated. */
export const gradeEventSchema = z.object({
  seq: z.number().int().optional(),
  assessmentId: z.string(),
  kind: z.enum(["created", "grade_set", "grade_changed", "coefficient_changed", "status_changed", "deleted"]),
  before: z.object({ grade, coefficient, status: statusSchema }).nullable(),
  after: z.object({ grade, coefficient, status: statusSchema }).nullable(),
  provenance: provenanceSchema,
  importId: z.string().nullable(),
  at: z.string(),
});
export type GradeEvent = z.infer<typeof gradeEventSchema>;

export const importRecordSchema = z.object({
  id: z.string(),
  source: provenanceSchema,
  fileName: z.string().max(300),
  /** SHA-256 of the file, never its content. */
  sha256: z.string().max(128),
  at: z.string(),
  counts: z.record(z.string(), z.number()),
});
export type ImportRecord = z.infer<typeof importRecordSchema>;

export const goalSchema = z.object({
  id: z.string(),
  scope: z.enum(["subject", "ue", "semester"]),
  targetId: z.string(),
  target: z.number().min(0).max(20),
  createdAt: z.string(),
  achievedAt: z.string().nullable(),
});
export type Goal = z.infer<typeof goalSchema>;

export const scenarioSchema = z.object({
  id: z.string(),
  name: z.string().max(100),
  grades: z.record(z.string(), z.number().min(0).max(20)),
  createdAt: z.string(),
});
export type StoredScenario = z.infer<typeof scenarioSchema>;

export const metaSchema = z.object({ key: z.string(), value: z.unknown() });

/**
 * Simulated grade on an OFFICIAL evaluation (design V2 §4). Lives in its own
 * table: never in `assessments`, never in `gradeEvents`. Deleted as soon as a
 * real result is effectively attached to the same evaluation (B5).
 */
export const simulationSchema = z.object({
  officialKey: z.string().min(1).max(100),
  grade: z.number().min(0).max(20),
  createdAt: z.string(),
  updatedAt: z.string(),
  referentialVersion: z.string().max(50),
});
export type StoredSimulation = z.infer<typeof simulationSchema>;

/** Student decision on an Auriga proposal (OBM, NUM) or on attaching a manual grade. */
export const linkDecisionSchema = z.object({
  assessmentId: z.string().min(1).max(200),
  officialKey: z.string().min(1).max(100),
  decision: z.enum(["confirmed", "rejected"]),
  fingerprint: z.string().max(2000),
  referentialVersion: z.string().max(50),
  at: z.string(),
});
export type StoredLinkDecision = z.infer<typeof linkDecisionSchema>;

export const BACKUP_FORMAT = "epigrades-backup";
/**
 * v1: 2026-11-27 first version. v2: assessments gain `semester` and `mapping`.
 * v3 (2026-12-13): `simulations`, `linkDecisions` and `referentialVersion`.
 * Older backups are accepted and upgraded on restore (missing arrays = empty).
 */
export const BACKUP_SCHEMA_VERSION = 3;

export const backupSchema = z.object({
  format: z.literal(BACKUP_FORMAT),
  schemaVersion: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  exportedAt: z.string(),
  assessments: z.array(storedAssessmentSchema).max(5000),
  gradeEvents: z.array(gradeEventSchema).max(50000),
  imports: z.array(importRecordSchema).max(1000),
  goals: z.array(goalSchema).max(1000),
  scenarios: z.array(scenarioSchema).max(200),
  meta: z.array(metaSchema).max(100),
  // v3. Each simulation is tagged so it can never be mistaken for a real grade.
  simulations: z.array(simulationSchema.extend({ kind: z.literal("simulation") })).max(500).default([]),
  linkDecisions: z.array(linkDecisionSchema).max(5000).default([]),
  referentialVersion: z.string().max(50).nullable().default(null),
});
export type Backup = z.infer<typeof backupSchema>;
export type BackupInput = z.input<typeof backupSchema>;

export const importRowChoiceSchema = z.object({ subjectId: z.string().nullable(), take: z.boolean() });
