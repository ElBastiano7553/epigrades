import { computeSemester, computeSubject, computeUE, type Fill, type UEWeightPolicy } from "./aggregate.js";
import { EPSILON } from "./mean.js";
import {
  GRADE_MAX,
  GRADE_MIN,
  type Assessment,
  type Curriculum,
  type CurriculumSubject,
  type CurriculumUE,
} from "./types.js";

export type Feasibility =
  /** Target is met whatever the remaining grades are (even 0). */
  | "already_reached"
  /** A grade between 0 and 20 on the remaining assessments reaches the target. */
  | "reachable"
  /** Even 20 on every remaining assessment does not reach the target. */
  | "impossible"
  /** Nothing to compute on: no grade and no remaining coefficient. */
  | "undetermined";

export interface RequiredResult {
  target: number;
  feasibility: Feasibility;
  /**
   * Uniform grade needed on every remaining assessment considered.
   * 0 when already reached, null when impossible or undetermined.
   * Never rounded: round at display time (and round UP when displaying a requirement).
   */
  required: number | null;
  /** Raw (unclamped) solution of the linear equation; may be < 0 or > 20. */
  rawRequired: number | null;
  /** Average obtained with 0 on all remaining assessments. */
  minAchievable: number | null;
  /** Average obtained with 20 on all remaining assessments. */
  maxAchievable: number | null;
  /** False when no remaining coefficient can move the average. */
  hasRemaining: boolean;
}

/**
 * Solves f(x) = target where f(x) is the average obtained when every remaining
 * assessment considered gets the grade x. With weighted means f is affine in x,
 * so the solution is exact:
 *   x = (target − f(0)) / slope,  slope = (f(20) − f(0)) / 20
 * which, for a single subject, is the classic
 *   (target × total coefficient − points obtained) / remaining coefficient.
 */
export function solveRequired(target: number, f: (x: number) => number | null): RequiredResult {
  if (!Number.isFinite(target) || target < GRADE_MIN || target > GRADE_MAX) {
    throw new RangeError(`Target must be within [${GRADE_MIN}, ${GRADE_MAX}], got ${target}`);
  }
  const lo = f(GRADE_MIN);
  const hi = f(GRADE_MAX);
  if (lo === null || hi === null) {
    return { target, feasibility: "undetermined", required: null, rawRequired: null, minAchievable: lo, maxAchievable: hi, hasRemaining: false };
  }
  const mid = f((GRADE_MIN + GRADE_MAX) / 2);
  if (mid === null || Math.abs(mid - (lo + hi) / 2) > 1e-7) {
    throw new Error("solveRequired: average is not affine in the remaining grade");
  }

  const slope = (hi - lo) / (GRADE_MAX - GRADE_MIN);
  const base = { target, minAchievable: lo, maxAchievable: hi };

  if (Math.abs(slope) < EPSILON) {
    const reached = lo >= target - EPSILON;
    return { ...base, feasibility: reached ? "already_reached" : "impossible", required: reached ? 0 : null, rawRequired: null, hasRemaining: false };
  }

  const raw = GRADE_MIN + (target - lo) / slope;
  if (raw <= GRADE_MIN + EPSILON) {
    return { ...base, feasibility: "already_reached", required: GRADE_MIN, rawRequired: raw, hasRemaining: true };
  }
  if (raw > GRADE_MAX + EPSILON) {
    return { ...base, feasibility: "impossible", required: null, rawRequired: raw, hasRemaining: true };
  }
  return { ...base, feasibility: "reachable", required: Math.min(raw, GRADE_MAX), rawRequired: raw, hasRemaining: true };
}

export interface RequiredOptions {
  /** Restrict the unknown to these assessment ids (e.g. "next exam only"). Others stay out. */
  only?: readonly string[];
  ueWeightPolicy?: UEWeightPolicy;
}

const pendingFill = (x: number, only?: readonly string[]): Fill => {
  const set = only ? new Set(only) : null;
  return (a) => (set === null || set.has(a.id) ? x : undefined);
};

export function requiredForSubject(subject: CurriculumSubject, assessments: readonly Assessment[], target: number, opts: RequiredOptions = {}) {
  return solveRequired(target, (x) => computeSubject(subject, assessments, { fill: pendingFill(x, opts.only) }).value);
}

export function requiredForUE(ue: CurriculumUE, assessments: readonly Assessment[], target: number, opts: RequiredOptions = {}) {
  return solveRequired(target, (x) => computeUE(ue, assessments, { fill: pendingFill(x, opts.only) }).value);
}

export function requiredForSemester(curriculum: Curriculum, assessments: readonly Assessment[], target: number, opts: RequiredOptions = {}) {
  return solveRequired(target, (x) =>
    computeSemester(curriculum, assessments, {
      fill: pendingFill(x, opts.only),
      ...(opts.ueWeightPolicy ? { ueWeightPolicy: opts.ueWeightPolicy } : {}),
    }).value,
  );
}
