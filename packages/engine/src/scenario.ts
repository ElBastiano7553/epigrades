import type { Assessment } from "./types.js";

/**
 * A fictional scenario: hypothetical grades layered on top of the real data.
 * Scenarios never mutate real assessments; they produce a new array.
 */
export interface Scenario {
  id: string;
  name: string;
  /** assessment id → hypothetical grade out of 20 */
  grades: Record<string, number>;
}

export interface ScenarioAssessment extends Assessment {
  /** True when the grade comes from the scenario, not from real data. */
  simulated: boolean;
}

/**
 * Applies a scenario. By default only assessments without a real grade can be
 * simulated; `overrideReal` also lets the scenario replace real grades
 * ("what if I had got 8 instead of 14?").
 */
export function applyScenario(
  assessments: readonly Assessment[],
  scenario: Scenario,
  opts: { overrideReal?: boolean } = {},
): ScenarioAssessment[] {
  return assessments.map((a) => {
    const g = scenario.grades[a.id];
    const canSimulate =
      g !== undefined &&
      a.status !== "cancelled" &&
      a.status !== "excluded" &&
      (a.status !== "graded" || opts.overrideReal === true);
    if (!canSimulate) return { ...a, simulated: false };
    return { ...a, status: "graded", grade: g, simulated: true };
  });
}
