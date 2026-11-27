import { weightedMean, type WeightedItem } from "./mean.js";
import {
  GRADE_MAX,
  GRADE_MIN,
  type Assessment,
  type Curriculum,
  type CurriculumSubject,
  type CurriculumUE,
  type Issue,
  type RuleStatus,
} from "./types.js";

/**
 * Optional hypothetical grade for an assessment that has no real grade yet
 * (status "awaiting_grade" or "upcoming"). Used by the inverse calculator and
 * by scenarios. Returning undefined leaves the assessment out.
 */
export type Fill = (a: Assessment) => number | undefined;

export interface ComputeOptions {
  fill?: Fill;
}

export interface SubjectResult {
  subjectId: string;
  /** Current (or simulated, when fill is given) average. null = nothing graded. */
  value: number | null;
  /** Sum of coefficients that contributed to `value`. */
  usedWeight: number;
  /** Sum of coefficients still pending (awaiting grade or upcoming, not filled). */
  pendingWeight: number;
  /** Number of assessments that contributed. */
  usedCount: number;
  pendingCount: number;
  issues: Issue[];
}

export interface UEResult {
  ueId: string;
  value: number | null;
  subjects: SubjectResult[];
  /** Sum of subject coefficients that contributed to `value`. */
  usedWeight: number;
  /** True only when every subject is fully graded and every coefficient is known. */
  complete: boolean;
  issues: Issue[];
}

/**
 * How UEs are weighted in the semester average.
 * - official: use `ue.weight` from the curriculum; unknown weights are excluded.
 * - ects / equal: explicit assumptions, always reported as ASSUMED_WEIGHTING.
 */
export type UEWeightPolicy = "official" | "ects" | "equal";

export interface SemesterOptions extends ComputeOptions {
  ueWeightPolicy?: UEWeightPolicy;
}

export interface SemesterResult {
  curriculumId: string;
  value: number | null;
  ues: UEResult[];
  complete: boolean;
  /** Assessments whose subjectId is not part of this curriculum. */
  unmapped: string[];
  issues: Issue[];
}

const isPending = (a: Assessment) => a.status === "awaiting_grade" || a.status === "upcoming";

const isWeakRule = (s: RuleStatus) => s === "assumption" || s === "needs_validation";

export function computeSubject(
  subject: CurriculumSubject,
  assessments: readonly Assessment[],
  opts: ComputeOptions = {},
): SubjectResult {
  const issues: Issue[] = [];
  const items: WeightedItem[] = [];
  let pendingWeight = 0;
  let pendingCount = 0;

  for (const a of assessments) {
    if (a.subjectId !== subject.id) continue;

    if (a.coefficient === null) {
      issues.push({ code: "UNKNOWN_COEFFICIENT", severity: "warning", ref: a.id });
      continue;
    }
    if (!Number.isFinite(a.coefficient) || a.coefficient < 0) {
      issues.push({ code: "NEGATIVE_COEFFICIENT", severity: "error", ref: a.id });
      continue;
    }

    let grade: number | null = null;
    if (a.status === "graded") {
      if (a.grade === null) {
        issues.push({ code: "GRADED_WITHOUT_GRADE", severity: "error", ref: a.id });
        continue;
      }
      grade = a.grade;
    } else if (isPending(a)) {
      const filled = opts.fill?.(a);
      if (filled === undefined) {
        pendingWeight += a.coefficient;
        pendingCount += 1;
        continue;
      }
      grade = filled;
    } else if (a.status === "absent") {
      // An absence is never a zero by default: the official rule is unknown.
      issues.push({ code: "ABSENCE_RULE_UNKNOWN", severity: "warning", ref: a.id });
      continue;
    } else {
      // cancelled / excluded: not part of the computation.
      continue;
    }

    if (!Number.isFinite(grade) || grade < GRADE_MIN || grade > GRADE_MAX) {
      issues.push({ code: "GRADE_OUT_OF_RANGE", severity: "error", ref: a.id });
      continue;
    }
    items.push({ value: grade, weight: a.coefficient });
  }

  return {
    subjectId: subject.id,
    value: weightedMean(items),
    usedWeight: items.reduce((s, i) => s + i.weight, 0),
    pendingWeight,
    usedCount: items.length,
    pendingCount,
    issues,
  };
}

export function computeUE(
  ue: CurriculumUE,
  assessments: readonly Assessment[],
  opts: ComputeOptions = {},
): UEResult {
  const issues: Issue[] = [];
  const subjects = ue.subjects.map((s) => computeSubject(s, assessments, opts));
  const items: WeightedItem[] = [];
  let complete = true;

  ue.subjects.forEach((s, i) => {
    const r = subjects[i]!;
    issues.push(...r.issues);
    if (r.issues.length > 0 || r.pendingCount > 0 || r.value === null) complete = false;

    const coef = s.coefficient.value;
    if (coef === null) {
      issues.push({ code: "MISSING_SUBJECT_COEFFICIENT", severity: "warning", ref: s.id });
      complete = false;
      return;
    }
    if (isWeakRule(s.coefficient.status)) {
      issues.push({ code: "UNCONFIRMED_RULE", severity: "info", ref: s.id });
    }
    if (r.value !== null) items.push({ value: r.value, weight: coef });
  });

  return {
    ueId: ue.id,
    value: weightedMean(items),
    subjects,
    usedWeight: items.reduce((s, i) => s + i.weight, 0),
    complete,
    issues,
  };
}

function ueWeight(ue: CurriculumUE, policy: UEWeightPolicy): number | null {
  switch (policy) {
    case "official":
      return ue.weight.value;
    case "ects":
      return ue.ects?.value ?? null;
    case "equal":
      return 1;
  }
}

export function computeSemester(
  curriculum: Curriculum,
  assessments: readonly Assessment[],
  opts: SemesterOptions = {},
): SemesterResult {
  const policy = opts.ueWeightPolicy ?? "official";
  const issues: Issue[] = [];
  if (policy !== "official") {
    issues.push({ code: "ASSUMED_WEIGHTING", severity: "warning", ref: curriculum.id });
  }

  const known = new Set(curriculum.ues.flatMap((u) => u.subjects.map((s) => s.id)));
  const unmapped = assessments
    .filter((a) => a.subjectId === null || !known.has(a.subjectId))
    .map((a) => a.id);
  for (const id of unmapped) issues.push({ code: "UNMAPPED_ASSESSMENT", severity: "warning", ref: id });

  const ues = curriculum.ues.map((u) => computeUE(u, assessments, opts));
  const items: WeightedItem[] = [];
  let complete = unmapped.length === 0 && policy === "official";

  curriculum.ues.forEach((u, i) => {
    const r = ues[i]!;
    issues.push(...r.issues);
    if (!r.complete) complete = false;
    const w = ueWeight(u, policy);
    if (w === null) {
      issues.push({ code: "MISSING_UE_WEIGHT", severity: "warning", ref: u.id });
      complete = false;
      return;
    }
    if (policy === "official" && isWeakRule(u.weight.status)) {
      issues.push({ code: "UNCONFIRMED_RULE", severity: "info", ref: u.id });
    }
    if (r.value !== null) items.push({ value: r.value, weight: w });
  });

  return { curriculumId: curriculum.id, value: weightedMean(items), ues, complete, unmapped, issues };
}
