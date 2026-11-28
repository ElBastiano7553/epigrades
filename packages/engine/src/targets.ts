/**
 * « Mes notes à viser » — goals per ECUE and per UE.
 *
 * Everything here is derived from solveRequired (exact, affine). The engine
 * never assumes evaluations that are not in the data: an ECUE with no pending
 * assessment is reported as such, not as "secured". The only optional
 * assumption (virtual pending assessment for an ECUE with no known assessment)
 * must be asked for explicitly and is reported in `assumptions`.
 */
import { computeSubject, computeUE } from "./aggregate";
import { EPSILON } from "./mean";
import { RULES, type RuleId } from "./curricula/rules";
import { requiredForSubject, requiredForUE, type Feasibility } from "./required";
import type { Assessment, Curriculum, CurriculumSubject, CurriculumUE } from "./types";

export type TargetStatus =
  /** Target met even with 0 on every remaining assessment. */
  | "secured"
  /** Currently at or above the target; some grade is still needed to stay there. */
  | "keep"
  /** Currently below the target (or nothing graded yet) but reachable. */
  | "needs"
  /** Even 20 everywhere does not reach the target. */
  | "impossible"
  /** No remaining assessment in the data and the current average meets the target. */
  | "met_no_pending"
  /** No remaining assessment in the data and the current average is below the target. */
  | "missed_no_pending"
  /** Nothing graded and nothing pending: no data at all. */
  | "no_data";

export type TargetAssumption =
  /** An ECUE with no known assessment was treated as one pending assessment. */
  "EMPTY_ECUE_AS_PENDING";

export interface TargetAnalysis {
  target: number;
  status: TargetStatus;
  feasibility: Feasibility;
  /** Current real average (null = nothing graded). */
  current: number | null;
  /**
   * Uniform average grade needed on the remaining assessments considered.
   * 0 when secured; null when impossible / no pending / no data. Not rounded.
   */
  required: number | null;
  minAchievable: number | null;
  maxAchievable: number | null;
  /** current − target (null when no current average). */
  margin: number | null;
  /** Rules this result depends on, and whether all of them are confirmed. */
  rules: RuleId[];
  reliable: boolean;
  assumptions: TargetAssumption[];
}

export interface SubjectTarget extends TargetAnalysis {
  kind: "subject";
  id: string;
  pendingCount: number;
  pendingWeight: number;
}

export interface UETarget extends TargetAnalysis {
  kind: "ue";
  id: string;
  /** ECUE ids of this UE with no assessment at all in the data. */
  emptySubjects: string[];
  /** Number of ECUEs that still have pending assessments (including virtual ones). */
  pendingSubjects: number;
}

function classify(current: number | null, r: ReturnType<typeof requiredForSubject>): TargetStatus {
  if (r.feasibility === "undetermined") return "no_data";
  if (!r.hasRemaining) {
    if (current === null) return "no_data";
    return current >= r.target - EPSILON ? "met_no_pending" : "missed_no_pending";
  }
  if (r.feasibility === "already_reached") return "secured";
  if (r.feasibility === "impossible") return "impossible";
  return current !== null && current >= r.target - EPSILON ? "keep" : "needs";
}

const reliable = (rules: RuleId[]) => rules.every((r) => RULES[r].status === "confirmed");

function analysis(current: number | null, r: ReturnType<typeof requiredForSubject>, rules: RuleId[], assumptions: TargetAssumption[]): TargetAnalysis {
  const status = classify(current, r);
  return {
    target: r.target,
    status,
    feasibility: r.feasibility,
    current,
    required: status === "secured" ? 0 : status === "keep" || status === "needs" ? r.required : null,
    minAchievable: r.minAchievable,
    maxAchievable: r.maxAchievable,
    margin: current === null ? null : current - r.target,
    rules,
    reliable: reliable(rules) && assumptions.length === 0,
    assumptions,
  };
}

const SUBJECT_RULES: RuleId[] = ["ECUE_WEIGHTED_BY_ASSESSMENT_COEF"];
const UE_RULES: RuleId[] = ["ECUE_WEIGHTED_BY_ASSESSMENT_COEF", "UE_WEIGHTED_BY_ECUE_COEF"];

export function subjectTarget(subject: CurriculumSubject, assessments: readonly Assessment[], target: number): SubjectTarget {
  const now = computeSubject(subject, assessments);
  const r = requiredForSubject(subject, assessments, target);
  return {
    kind: "subject",
    id: subject.id,
    pendingCount: now.pendingCount,
    pendingWeight: now.pendingWeight,
    ...analysis(now.value, r, SUBJECT_RULES, []),
  };
}

/** Id given to the virtual pending assessment of an ECUE with no known assessment. */
export const virtualAssessmentId = (subjectId: string) => `virtual:${subjectId}`;

export interface UETargetOptions {
  /**
   * ASSUMPTION, off by default: treat each ECUE with no assessment in the data
   * as one pending assessment, so that it takes part in the required grade.
   */
  emptySubjectsAsPending?: boolean;
}

export function ueTarget(ue: CurriculumUE, assessments: readonly Assessment[], target: number, opts: UETargetOptions = {}): UETarget {
  const emptySubjects = ue.subjects.filter((s) => !assessments.some((a) => a.subjectId === s.id)).map((s) => s.id);
  const assumptions: TargetAssumption[] = [];
  let pool: readonly Assessment[] = assessments;
  if (opts.emptySubjectsAsPending && emptySubjects.length > 0) {
    assumptions.push("EMPTY_ECUE_AS_PENDING");
    pool = [
      ...assessments,
      ...emptySubjects.map((id): Assessment => ({ id: virtualAssessmentId(id), subjectId: id, coefficient: 1, status: "upcoming", grade: null })),
    ];
  }
  const now = computeUE(ue, assessments);
  const withPool = computeUE(ue, pool);
  const r = requiredForUE(ue, pool, target);
  return {
    kind: "ue",
    id: ue.id,
    emptySubjects,
    pendingSubjects: withPool.subjects.filter((s) => s.pendingCount > 0).length,
    ...analysis(now.value, r, UE_RULES, assumptions),
  };
}

export interface SemesterTargets {
  target: number;
  subjects: SubjectTarget[];
  ues: UETarget[];
}

/** Goal for an ECUE / a UE, with a fallback default goal. Keys are subject or UE ids. */
export interface TargetSettings {
  default: number;
  perSubject?: Record<string, number>;
  perUE?: Record<string, number>;
}

export function semesterTargets(
  curriculum: Curriculum,
  assessments: readonly Assessment[],
  settings: TargetSettings,
  opts: UETargetOptions = {},
): SemesterTargets {
  const subjects: SubjectTarget[] = [];
  const ues: UETarget[] = [];
  for (const ue of curriculum.ues) {
    for (const s of ue.subjects) subjects.push(subjectTarget(s, assessments, settings.perSubject?.[s.id] ?? settings.default));
    ues.push(ueTarget(ue, assessments, settings.perUE?.[ue.id] ?? settings.default, opts));
  }
  return { target: settings.default, subjects, ues };
}

/** Statuses that ask something from the student, most urgent first. */
const URGENCY: Partial<Record<TargetStatus, number>> = { impossible: 0, needs: 1, keep: 2, missed_no_pending: 3 };

export type WatchItem = SubjectTarget | UETarget;

/**
 * Items that still need grades (or are lost), most urgent first:
 * impossible, then "needs" by required grade (highest first), then "keep"
 * by required grade, then targets missed with no pending assessment.
 */
export function watchList(t: SemesterTargets): WatchItem[] {
  const items: WatchItem[] = [...t.ues, ...t.subjects].filter((i) => URGENCY[i.status] !== undefined);
  return items.sort((a, b) => {
    const u = URGENCY[a.status]! - URGENCY[b.status]!;
    if (u !== 0) return u;
    const ra = a.required ?? -1;
    const rb = b.required ?? -1;
    if (ra !== rb) return rb - ra;
    return a.kind === b.kind ? 0 : a.kind === "ue" ? -1 : 1;
  });
}

export type TargetCounts = Record<TargetStatus, number>;

export function countStatuses(items: readonly TargetAnalysis[]): TargetCounts {
  const c: TargetCounts = { secured: 0, keep: 0, needs: 0, impossible: 0, met_no_pending: 0, missed_no_pending: 0, no_data: 0 };
  for (const i of items) c[i.status]++;
  return c;
}

// ---------------------------------------------------------------- dashboard hint

export type UEAimKind =
  /** A grade between 0 and 20 on the remaining assessments reaches the target. */
  | "aim"
  /** Target met even with 0 on everything remaining. */
  | "secured"
  /** Even 20 on everything remaining does not reach the target. */
  | "impossible"
  /** A coefficient needed by the computation is unknown: nothing is invented. */
  | "unavailable"
  /** Nothing remains in this UE: no hint to show. */
  | "none";

export interface UEAim {
  kind: UEAimKind;
  target: number;
  /** Uniform average needed on every remaining assessment (kind "aim" only). Not rounded. */
  required: number | null;
  /** Remaining assessments known in the data + ECUEs with no assessment at all. */
  remainingCount: number;
  /** False when an ECUE with no known assessment is part of the remaining work (its number of evaluations is unknown). */
  remainingCountExact: boolean;
  /** Current real UE average (null = nothing graded). */
  current: number | null;
  /** ECUE ids that still have remaining work (pending assessment or no assessment at all): where the hint is shown. */
  remainingSubjects: string[];
}

const isPendingStatus = (s: Assessment["status"]) => s === "awaiting_grade" || s === "upcoming";

/**
 * « Quelle note viser pour avoir au moins `target` dans cette UE ? »
 *
 * Same grade x on every remaining assessment of the UE (pending assessments
 * with a known coefficient). An ECUE with no assessment at all in the data is
 * part of the remaining work: with the same grade x on all its future
 * evaluations its average is x whatever their coefficients, so it is counted
 * exactly, through one virtual pending assessment.
 * Empty grades are never zero; « Note seuil » is never used.
 */
export function ueAim(ue: CurriculumUE, assessments: readonly Assessment[], target = 10): UEAim {
  const ids = new Set(ue.subjects.map((s) => s.id));
  const own = assessments.filter((a) => a.subjectId !== null && ids.has(a.subjectId));
  const pending = own.filter((a) => isPendingStatus(a.status));
  const emptySubjects = ue.subjects.filter((s) => !own.some((a) => a.subjectId === s.id));
  const remainingCount = pending.length + emptySubjects.length;
  const current = computeUE(ue, assessments).value;
  const remainingSubjects = ue.subjects
    .filter((s) => emptySubjects.includes(s) || pending.some((a) => a.subjectId === s.id))
    .map((s) => s.id);
  const base = { target, required: null, remainingCount, remainingCountExact: emptySubjects.length === 0, current, remainingSubjects };

  if (remainingCount === 0) return { ...base, kind: "none" };
  const unknownCoef =
    ue.subjects.some((s) => s.coefficient.value === null) ||
    pending.some((a) => a.coefficient === null || !Number.isFinite(a.coefficient) || a.coefficient < 0);
  if (unknownCoef) return { ...base, kind: "unavailable" };

  const t = ueTarget(ue, assessments, target, { emptySubjectsAsPending: true });
  switch (t.status) {
    case "secured":
      return { ...base, kind: "secured" };
    case "impossible":
      return { ...base, kind: "impossible" };
    case "keep":
    case "needs":
      return { ...base, kind: "aim", required: t.required };
    default:
      // A remaining coefficient of 0 everywhere, or nothing computable: say so, invent nothing.
      return { ...base, kind: "unavailable" };
  }
}
