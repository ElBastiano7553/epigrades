/**
 * Domain model for the EpiGrades engine.
 *
 * The engine is pure TypeScript: no React, no DOM, no storage, no network.
 * Everything here is serialisable so it can be stored in IndexedDB and
 * exported to JSON unchanged.
 */

/** How much we trust an academic rule or value. */
export type RuleStatus =
  /** Confirmed by an official EPITA source (regulation, staff answer). */
  | "confirmed"
  /** Read from a curriculum PDF (maquette), with page reference. */
  | "extracted"
  /** Chosen by us to fill a gap. Must always be shown to the student. */
  | "assumption"
  /** Known to be uncertain, waiting for validation. */
  | "needs_validation";

export interface SourceRef {
  /** File name of the source document, e.g. "Epure_Maquette_S01_2026.pdf". */
  document: string;
  page?: number;
  note?: string;
}

/** A value together with its provenance. */
export interface Sourced<T> {
  value: T;
  status: RuleStatus;
  source?: SourceRef;
}

export type Track = "PC" | "PA";

/** A subject (matière) as defined by a curriculum. */
export interface CurriculumSubject {
  id: string;
  name: string;
  /**
   * Auriga code prefixes (after the generic prefix, see codes.ts) that belong
   * to this subject, e.g. ["CN_PC_DP"]. Matching is by token prefix.
   */
  codePatterns: string[];
  /** Coefficient of the subject inside its UE. `null` when unknown. */
  coefficient: Sourced<number | null>;
  /** Status of the code patterns: observed in a real export, or none known yet. */
  codeStatus?: "observed" | "unknown";
  domain?: string | null;
  subdomain?: string | null;
  /**
   * Value of the "Note seuil" column. Its meaning is NOT documented in the
   * maquettes: it is shown to the student but never used in any computation.
   */
  threshold?: Sourced<number | null>;
  /** "common" when the row has no colour, otherwise the track colour. */
  scope?: "common" | Track;
}

/** A teaching unit (UE) as defined by a curriculum. */
export interface CurriculumUE {
  id: string;
  code: string;
  name: string;
  /** ECTS credits. Never used as a weight unless a policy says so explicitly. */
  ects?: Sourced<number | null>;
  /** "RESSOURCE" or "SAÉ" as printed in the maquette. */
  type?: string;
  scope?: "common" | Track;
  /** Official weight of the UE in the semester average. `null` when unknown. */
  weight: Sourced<number | null>;
  subjects: CurriculumSubject[];
}

/** A versioned curriculum (maquette) for one semester and one track. */
export interface Curriculum {
  id: string;
  schemaVersion: 1;
  /** Curriculum revision, so old student data keeps pointing at the right rules. */
  version: string;
  promotion: string;
  semester: string;
  track: Track;
  name: string;
  ues: CurriculumUE[];
  sources: SourceRef[];
}

export type AssessmentStatus =
  /** Taken and graded. */
  | "graded"
  /** Taken, grade not published yet. */
  | "awaiting_grade"
  /** Not taken yet. */
  | "upcoming"
  /** Student was absent. Never treated as 0 unless an official rule says so. */
  | "absent"
  /** Cancelled by the school. */
  | "cancelled"
  /** Excluded from the computation by an official rule. */
  | "excluded";

/** Minimal assessment shape the engine computes on. */
export interface Assessment {
  /** Stable identifier: the full Auriga code when there is one. */
  id: string;
  /** Curriculum subject this assessment belongs to, or null if unmapped. */
  subjectId: string | null;
  /** Coefficient of the assessment inside its subject. `null` when unknown. */
  coefficient: number | null;
  status: AssessmentStatus;
  /** Grade out of 20. Only meaningful when status is "graded". */
  grade: number | null;
}

export type IssueCode =
  | "UNKNOWN_COEFFICIENT"
  | "NEGATIVE_COEFFICIENT"
  | "GRADE_OUT_OF_RANGE"
  | "GRADED_WITHOUT_GRADE"
  | "ABSENCE_RULE_UNKNOWN"
  | "UNMAPPED_ASSESSMENT"
  | "MISSING_SUBJECT_COEFFICIENT"
  | "MISSING_UE_WEIGHT"
  | "UNCONFIRMED_RULE"
  | "ASSUMED_WEIGHTING";

export interface Issue {
  code: IssueCode;
  severity: "info" | "warning" | "error";
  /** Id of the assessment, subject or UE concerned. */
  ref: string;
}

export const GRADE_MIN = 0;
export const GRADE_MAX = 20;
