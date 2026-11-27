/**
 * Simulator: hypothetical grades layered on top of real data, never mutating it.
 *
 * Scenario keys are assessment ids, or `ecue:<subjectId>` for an ECUE that has
 * no assessment in the data (one virtual assessment, coefficient 1, carrying
 * the whole ECUE average).
 */
import { computeSemester, computeSubject, type SemesterResult } from "./aggregate";
import { applyScenario, type Scenario, type ScenarioAssessment } from "./scenario";
import { GRADE_MAX, GRADE_MIN, type Assessment, type Curriculum } from "./types";

export const ecueScenarioKey = (subjectId: string) => `ecue:${subjectId}`;

export interface SimulationOptions {
  /** Also let the scenario replace real grades. Off by default. */
  overrideReal?: boolean;
}

export interface Simulation {
  scenarioId: string;
  assessments: ScenarioAssessment[];
  result: SemesterResult;
  /** Scenario keys actually applied. */
  applied: string[];
  /** Scenario keys ignored: unknown id, real grade without overrideReal, out of range, ECUE that has data. */
  ignored: string[];
}

const inRange = (g: number) => Number.isFinite(g) && g >= GRADE_MIN && g <= GRADE_MAX;

export function simulate(
  curriculum: Curriculum,
  assessments: readonly Assessment[],
  scenario: Scenario,
  opts: SimulationOptions = {},
): Simulation {
  const subjectIds = new Set(curriculum.ues.flatMap((u) => u.subjects.map((s) => s.id)));
  const byId = new Map(assessments.map((a) => [a.id, a]));
  const grades: Record<string, number> = {};
  const virtual: ScenarioAssessment[] = [];
  const applied: string[] = [];
  const ignored: string[] = [];

  for (const [key, g] of Object.entries(scenario.grades)) {
    if (!inRange(g)) { ignored.push(key); continue; }
    if (key.startsWith("ecue:")) {
      const sid = key.slice(5);
      if (!subjectIds.has(sid) || assessments.some((a) => a.subjectId === sid)) { ignored.push(key); continue; }
      virtual.push({ id: key, subjectId: sid, coefficient: 1, status: "graded", grade: g, simulated: true });
      applied.push(key);
      continue;
    }
    const a = byId.get(key);
    const ok = a !== undefined && a.status !== "cancelled" && a.status !== "excluded" && (a.status !== "graded" || opts.overrideReal === true);
    if (!ok) { ignored.push(key); continue; }
    grades[key] = g;
    applied.push(key);
  }

  const simulated = [...applyScenario(assessments, { ...scenario, grades }, opts), ...virtual];
  return { scenarioId: scenario.id, assessments: simulated, result: computeSemester(curriculum, simulated), applied, ignored };
}

export interface ComparisonRow {
  kind: "ue" | "subject";
  id: string;
  real: number | null;
  /** One value per scenario, in the order given. */
  simulated: (number | null)[];
  /** True when at least one scenario changes this value. */
  changed: boolean;
}

/** Real vs scenarios, per UE and per ECUE (UE rows followed by their ECUEs). */
export function compareScenarios(
  curriculum: Curriculum,
  assessments: readonly Assessment[],
  scenarios: readonly Scenario[],
  opts: SimulationOptions = {},
): { rows: ComparisonRow[]; simulations: Simulation[] } {
  const real = computeSemester(curriculum, assessments);
  const sims = scenarios.map((s) => simulate(curriculum, assessments, s, opts));
  const same = (a: number | null, b: number | null) => (a === null || b === null ? a === b : Math.abs(a - b) < 1e-12);
  const rows: ComparisonRow[] = [];
  curriculum.ues.forEach((ue, i) => {
    const sim = sims.map((s) => s.result.ues[i]!.value);
    const r = real.ues[i]!.value;
    rows.push({ kind: "ue", id: ue.id, real: r, simulated: sim, changed: sim.some((v) => !same(v, r)) });
    ue.subjects.forEach((s, j) => {
      const rv = real.ues[i]!.subjects[j]!.value;
      const sv = sims.map((x) => x.result.ues[i]!.subjects[j]!.value);
      rows.push({ kind: "subject", id: s.id, real: rv, simulated: sv, changed: sv.some((v) => !same(v, rv)) });
    });
  });
  return { rows, simulations: sims };
}

/** Value of one ECUE under a scenario (convenience for live previews). */
export function simulateSubject(curriculum: Curriculum, assessments: readonly Assessment[], scenario: Scenario, subjectId: string, opts: SimulationOptions = {}) {
  const subject = curriculum.ues.flatMap((u) => u.subjects).find((s) => s.id === subjectId);
  if (!subject) return null;
  return computeSubject(subject, simulate(curriculum, assessments, scenario, opts).assessments).value;
}
