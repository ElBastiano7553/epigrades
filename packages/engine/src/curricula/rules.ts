import type { RuleStatus } from "../types";

/**
 * Registry of the computation rules the engine relies on, with their status.
 * Mirrors docs/registre-regles.md. A computation is "reliable" only when every
 * rule it uses is "confirmed".
 */
export const RULES = {
  /** ECUE average = Σ(grade × CSV coefficient) / Σ(CSV coefficient) over graded assessments. */
  ECUE_WEIGHTED_BY_ASSESSMENT_COEF: { status: "assumption", note: "Standard weighted mean; Auriga coefficients look like percentages summing to 100 per ECUE." },
  /** UE average = Σ(ECUE average × maquette coefficient) / Σ(coefficient). */
  UE_WEIGHTED_BY_ECUE_COEF: { status: "assumption", note: "Coefficients are extracted from the maquette; the formula itself is not stated in the documents." },
  /** Weight of each UE in the semester average. */
  SEMESTER_UE_WEIGHTING: { status: "confirmed", note: "Confirmed by Romain (2026-11-28): UEs are not combined into a semester average; each UE stands on its own." },
  /** The semester is passed when every UE is at 10/20 or more. */
  SEMESTER_PASSED_IF_ALL_UES_AT_10: { status: "confirmed", note: "Confirmed by Romain (2026-11-28)." },
  /** Meaning of the "Note seuil" column. */
  THRESHOLD_MEANING: { status: "needs_validation", note: "Not documented. Displayed, never used in a computation." },
  /** Empty grade in the Auriga CSV. */
  EMPTY_GRADE_IS_PENDING: { status: "confirmed", note: "Confirmed by Romain (2026-11-27): an empty grade is not available, never zero." },
} as const satisfies Record<string, { status: RuleStatus; note: string }>;

export type RuleId = keyof typeof RULES;

export const isReliable = (rules: readonly RuleId[]) => rules.every((r) => RULES[r].status === "confirmed");
