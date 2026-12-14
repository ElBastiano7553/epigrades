/**
 * Official ECUE referential: evaluations, Auriga links and the strict
 * calculations validated by the owner on 2026-12-13 (design V2, decisions
 * D1–D14, B1–B6, Q1–Q4). See docs/refonte-academique/CONCEPTION_TECHNIQUE.md.
 *
 * Pure: no storage, no DOM. Grades are out of 20, weights are percentages.
 *
 * Key rules:
 * - an unknown weight is never 0 %; nothing is renormalised silently;
 * - a simulation never counts in a provisional average nor in a guarantee;
 * - guarantees ("10/20 déjà assuré" / "plus atteignable") exist only per ECUE;
 * - a proposed, contradictory or unknown Auriga link never enters a calculation.
 */
import { parseCode } from "./codes";
import type { AssessmentStatus } from "./types";

// ------------------------------------------------------------------ model

export type Reliability =
  /** Official sheet, weights sum to 100 %, no contradiction. */
  | "documented"
  /** The sheet is the reference but Auriga disagrees (MECA, D3). */
  | "contradictory"
  /** Evaluations known, weights unknown (IAG, D2). */
  | "incomplete"
  /** Sheet shown for information, nothing is attached (CDSF, D4). */
  | "information_only";

export type OfficialSource = { document: string; page: number } | { declaredBy: "owner"; at: string };

export interface OfficialEvaluation {
  /** Stable key: ECUE id + rank in the sheet, e.g. "S01.CN.DP#2". */
  key: string;
  rank: number;
  /** Short code ("EXA", "DMA"…), null when unknown (IAG). */
  code: string | null;
  /** Official label, French text of the sheet. */
  label: string;
  /** Official description, verbatim. */
  description: string;
  /** Weight in %, 0 for a retake, null when unknown. */
  weightPct: number | null;
  /** "Examen de rattrapage" (0 %, D7). */
  retake: boolean;
  source: OfficialSource;
}

export interface OfficialEcue {
  /** Existing engine id, e.g. "S01.CN.DP". */
  subjectId: string;
  /** Official code, e.g. "2627_I_INF_FISE_S01_CN_PC_DP"; null when unknown. */
  officialCode: string | null;
  officialTitle: string | null;
  document: string | null;
  /** "Note seuil" (D8): displayed only, its effect is undocumented. */
  threshold: { value: number; meaning: "undocumented" } | null;
  reliability: Reliability;
  evaluations: OfficialEvaluation[];
}

export interface Referential {
  id: string;
  version: string;
  semester: string;
  track: "PC";
  ecues: OfficialEcue[];
  /** Matches declared by the project owner for rows the sheets leave ambiguous. */
  declaredLinks?: readonly DeclaredLink[];
  /** Owner's deduction rule for leftover Auriga rows (linkAurigaRows). Off: proposals to confirm. */
  deduceLeftovers?: boolean;
}

/** An Auriga row matched by the project owner (students confirm nothing, 2026-12-13). */
export interface DeclaredLink {
  /** Full Auriga code. */
  aurigaCode: string;
  officialKey: string;
  declaredBy: "owner";
  at: string;
  /** Auriga weight differing from the sheet: the sheet weight is used (D3), the gap stays visible. */
  weightConflict?: { aurigaPct: number };
  note: string;
}

export const TARGET = 10;
const EPS = 1e-9;

export function findOfficialEvaluation(ref: Referential, key: string): { ecue: OfficialEcue; evaluation: OfficialEvaluation } | null {
  for (const ecue of ref.ecues) {
    const evaluation = ecue.evaluations.find((e) => e.key === key);
    if (evaluation) return { ecue, evaluation };
  }
  return null;
}

/** What a student decision is bound to: if the evaluation changes, the decision no longer applies. */
export function evaluationFingerprint(e: OfficialEvaluation): string {
  return [e.key, e.code ?? "", e.weightPct ?? "", e.label, e.description].join("|");
}

// ------------------------------------------------------------------ Auriga links

export type LinkKind =
  /** Same ECUE, same short code, same weight, unique pair: automatic. */
  | "confirmed"
  /** Several strictly identical evaluations: rank taken from the Auriga suffix (OAC, D5): automatic. */
  | "twin_order"
  /** Matched by the project owner: automatic, counts. */
  | "declared"
  /**
   * Deduced from the sheet (owner's rule, 2026-12-13): an Auriga row without an exact match
   * takes a free evaluation of its ECUE, by weight then by code, in sheet order. Counts.
   */
  | "deduced"
  /** Plausible but ambiguous: needs a confirmation (no S1 PC row since the owner's matches). */
  | "proposed"
  /** Short code found with another weight (MECA): never attached. */
  | "contradiction"
  /** PA code (D11): never attached. */
  | "out_of_scope"
  /** ECUE shown for information only (CDSF): never attached. */
  | "information_only"
  /** Nothing matches. */
  | "unknown";

export interface AurigaLink {
  kind: LinkKind;
  /** ECUE recognised from the official code (also for proposed/contradiction). */
  subjectId: string | null;
  /** Target evaluation for confirmed / twin_order / proposed. */
  officialKey: string | null;
  /**
   * Evaluations the student may confirm this row for: the proposed one and, for OBM,
   * its strictly equivalent twins (same code, same weight). Empty when no choice applies.
   */
  candidates: string[];
  /**
   * Official evaluation this row stands for in the list, even when it never counts
   * (proposed, MECA contradiction: rank of the Auriga suffix among the same code).
   * Display only: one row per evaluation, never a calculation.
   */
  placement: string | null;
  /** Auriga weight differing from the sheet (deduced by code): the sheet weight is used (D3). */
  weightConflict?: { aurigaPct: number } | null;
}

const sameWeight = (a: number | null, b: number | null) => a !== null && b !== null && Math.abs(a - b) < EPS;

/** Links one Auriga row (full code + coefficient) to an official evaluation. Pure. */
export function linkAuriga(code: string, coefficient: number | null, ref: Referential): AurigaLink {
  const parsed = parseCode(code);
  if (parsed.track === "PA") return { kind: "out_of_scope", subjectId: null, officialKey: null, candidates: [], placement: null };
  const ecue = ref.ecues.find((e) => e.officialCode !== null && code.startsWith(`${e.officialCode}_`));
  if (!ecue) return { kind: "unknown", subjectId: null, officialKey: null, candidates: [], placement: null };
  const declared = ref.declaredLinks?.find((d) => d.aurigaCode === code);
  const target = declared ? ecue.evaluations.find((e) => e.key === declared.officialKey) : undefined;
  // Applies only to the row as it was examined: same coefficient as the sheet, or the declared Auriga one.
  if (declared && target && (sameWeight(coefficient, target.weightPct) || sameWeight(coefficient, declared.weightConflict?.aurigaPct ?? null))) {
    return { kind: "declared", subjectId: ecue.subjectId, officialKey: declared.officialKey, candidates: [], placement: declared.officialKey };
  }
  const none = (kind: LinkKind, placement: string | null = null): AurigaLink => ({ kind, subjectId: ecue.subjectId, officialKey: null, candidates: [], placement });
  if (ecue.reliability === "information_only") return none("information_only");
  if (ecue.reliability === "incomplete") return none("unknown");

  const rest = code.slice(ecue.officialCode!.length + 1).split("_");
  const short = rest[0] ?? "";
  const n = rest[1] !== undefined && /^\d+$/.test(rest[1]) ? Number(rest[1]) : null;
  if (rest.length > 2 || (rest[1] !== undefined && n === null)) return none("unknown");

  const byCode = ecue.evaluations.filter((e) => e.code === short);
  const byCodeAndWeight = byCode.filter((e) => sameWeight(e.weightPct, coefficient));
  const to = (kind: LinkKind, e: OfficialEvaluation, candidates: string[] = []): AurigaLink =>
    ({ kind, subjectId: ecue.subjectId, officialKey: e.key, candidates, placement: e.key });

  if (byCodeAndWeight.length === 1) return to("confirmed", byCodeAndWeight[0]!);
  if (byCodeAndWeight.length > 1) {
    if (n === null || n < 1 || n > byCodeAndWeight.length) return none("unknown");
    const first = byCodeAndWeight[0]!;
    const twins = byCodeAndWeight.every((e) => e.label === first.label && e.description === first.description && e.weightPct === first.weightPct);
    return twins ? to("twin_order", byCodeAndWeight[n - 1]!) : to("proposed", byCodeAndWeight[n - 1]!, byCodeAndWeight.map((e) => e.key));
  }
  // No evaluation with this code and this weight.
  const byWeight = ecue.evaluations.filter((e) => sameWeight(e.weightPct, coefficient));
  if (byWeight.length === 1 && byCode.length > 0) return to("proposed", byWeight[0]!, [byWeight[0]!.key]); // NUM (D6)
  if (byCode.length > 0) {
    // MECA (D3): never attached; shown on the evaluation of the same code at the Auriga rank.
    const at = n !== null && n >= 1 && n <= byCode.length ? byCode[n - 1]! : byCode.length === 1 ? byCode[0]! : null;
    return none("contradiction", at?.key ?? null);
  }
  return none("unknown");
}

/**
 * Links a whole export at once: exact matches first (linkAuriga), then the owner's deduction
 * rule (2026-12-13) for the rows left over in each ECUE. "Always follow the sheet, then deduce":
 *  1. a leftover row takes a free evaluation with the same weight, same code first, in sheet order
 *     (NUM: an "EXA" at 10 % is the 10 % homework; OBM: EXA_1, EXA_2 -> the two 20 % evaluations);
 *  2. otherwise the evaluation with the same code at the Auriga rank, if free (or the only free
 *     one with that code when the row has no rank), counted with the SHEET weight (MECA, D3),
 *     the Auriga weight kept for display;
 *  3. otherwise the row stays unknown. Retakes (0 %) are only ever matched exactly.
 * Rows are taken in Auriga order (suffix number, then code). Students confirm nothing.
 */
export function linkAurigaRows(rows: readonly { id: string; coefficient: number | null }[], ref: Referential): Map<string, AurigaLink> {
  const out = new Map<string, AurigaLink>();
  for (const r of rows) out.set(r.id, linkAuriga(r.id, r.coefficient, ref));
  if (!ref.deduceLeftovers) return out;
  const EXACT: LinkKind[] = ["confirmed", "twin_order", "declared"];
  const LEFT: LinkKind[] = ["proposed", "contradiction", "unknown"];
  for (const ecue of ref.ecues) {
    if (ecue.reliability !== "documented" && ecue.reliability !== "contradictory") continue;
    const mine = rows.filter((r) => out.get(r.id)!.subjectId === ecue.subjectId);
    const taken = new Set(mine.map((r) => out.get(r.id)!).filter((l) => EXACT.includes(l.kind)).map((l) => l.officialKey));
    const free = ecue.evaluations.filter((e) => !taken.has(e.key) && e.weightPct !== null && e.weightPct > 0 && !e.retake);
    const left = mine
      .filter((r) => LEFT.includes(out.get(r.id)!.kind))
      .map((r) => {
        const rest = r.id.slice(ecue.officialCode!.length + 1).split("_");
        return { r, code: rest[0] ?? "", n: rest[1] !== undefined && /^\d+$/.test(rest[1]) ? Number(rest[1]) : null };
      })
      .sort((x, y) => (x.n ?? 0) - (y.n ?? 0) || x.r.id.localeCompare(y.r.id));
    const use = (x: (typeof left)[number], e: OfficialEvaluation, conflict: boolean) => {
      free.splice(free.indexOf(e), 1);
      out.set(x.r.id, { kind: "deduced", subjectId: ecue.subjectId, officialKey: e.key, candidates: [], placement: e.key,
        weightConflict: conflict && x.r.coefficient !== null ? { aurigaPct: x.r.coefficient } : null });
    };
    const rest: typeof left = [];
    for (const x of left) {
      const w = free.filter((e) => sameWeight(e.weightPct, x.r.coefficient));
      const e = w.find((v) => v.code === x.code) ?? w[0];
      if (e) use(x, e, false); else rest.push(x);
    }
    for (const x of rest) {
      const same = ecue.evaluations.filter((e) => e.code === x.code);
      const atRank = x.n !== null ? same[x.n - 1] : undefined;
      const sameFree = free.filter((v) => v.code === x.code);
      // At its Auriga rank among the evaluations of that code; without a rank, only if unambiguous.
      const e = x.n !== null ? (atRank && free.includes(atRank) ? atRank : undefined) : sameFree.length === 1 ? sameFree[0] : undefined;
      if (e) use(x, e, true);
    }
  }
  return out;
}

// ------------------------------------------------------------------ decisions & resolution

export interface LinkDecision {
  /** Auriga code, or "manual:<uuid>" for a grade typed by the student. */
  assessmentId: string;
  officialKey: string;
  decision: "confirmed" | "rejected";
  /** evaluationFingerprint at decision time. */
  fingerprint: string;
  referentialVersion: string;
  at: string;
}

/** A real (non simulated) assessment as stored. */
export interface RealAssessment {
  id: string;
  subjectId: string | null;
  coefficient: number | null;
  status: AssessmentStatus;
  grade: number | null;
  /** Non-numeric Auriga value ("VA", "ABI"…), kept raw, never 0 (D9). */
  rawValue?: string | null;
}

export type ResolvedKind = LinkKind | "manual" | "duplicate";

export interface ResolvedLink {
  assessmentId: string;
  kind: ResolvedKind;
  subjectId: string | null;
  /** Proposed / effective target. */
  officialKey: string | null;
  /** True only when the assessment counts for `officialKey`. */
  effective: boolean;
  /** The student's decision when it applies to the current proposal. */
  decision: "confirmed" | "rejected" | null;
  /** See AurigaLink.candidates. */
  candidates: string[];
  /** See AurigaLink.placement (the confirmed evaluation once confirmed). */
  placement: string | null;
  /** Auriga weight differing from the sheet: the sheet weight is used (D3), the gap is shown. */
  weightConflict?: { aurigaPct: number } | null;
}

const isManualId = (id: string) => id.startsWith("manual:");

function validDecision(d: LinkDecision | undefined, keys: readonly string[], ref: Referential): LinkDecision | null {
  if (!d || !keys.includes(d.officialKey)) return null;
  const found = findOfficialEvaluation(ref, d.officialKey);
  if (!found || evaluationFingerprint(found.evaluation) !== d.fingerprint) return null;
  return d;
}

/**
 * Resolves every assessment against the referential and the student's decisions.
 * - confirmed / twin_order: effective;
 * - proposed: effective only after a confirmation bound to the same evaluation (fingerprint);
 * - manual entries: effective only when the student attached them to an evaluation;
 * - two effective assessments on one evaluation: neither counts ("duplicate").
 * A decision never moves to another evaluation: if the proposal changed, it is ignored.
 */
export function resolveLinks(
  assessments: readonly RealAssessment[],
  decisions: readonly LinkDecision[],
  ref: Referential,
): Map<string, ResolvedLink> {
  const byId = new Map(decisions.map((d) => [d.assessmentId, d]));
  const out = new Map<string, ResolvedLink>();
  const auriga = linkAurigaRows(assessments.filter((a) => !isManualId(a.id)), ref);
  for (const a of assessments) {
    if (isManualId(a.id)) {
      const d = byId.get(a.id);
      const ok = d && d.decision === "confirmed" ? validDecision(d, [d.officialKey], ref) : null;
      const found = ok ? findOfficialEvaluation(ref, ok.officialKey) : null;
      out.set(a.id, found
        ? { assessmentId: a.id, kind: "manual", subjectId: found.ecue.subjectId, officialKey: ok!.officialKey, effective: true, decision: "confirmed", candidates: [], placement: ok!.officialKey }
        : { assessmentId: a.id, kind: "manual", subjectId: a.subjectId, officialKey: null, effective: false, decision: null, candidates: [], placement: null });
      continue;
    }
    const l = auriga.get(a.id)!;
    // A confirmation may name the proposed evaluation or one of its strict twins (same code
    // and weight): the student knows which exam it was. Never any other evaluation.
    const d = l.kind === "proposed" ? validDecision(byId.get(a.id), l.candidates, ref) : null;
    const effective = l.kind === "confirmed" || l.kind === "twin_order" || l.kind === "declared" || l.kind === "deduced" || (l.kind === "proposed" && d?.decision === "confirmed");
    const key = d?.decision === "confirmed" ? d.officialKey : l.officialKey;
    out.set(a.id, { assessmentId: a.id, kind: l.kind, subjectId: l.subjectId, officialKey: key, effective, decision: d?.decision ?? null, candidates: l.candidates, placement: d?.decision === "confirmed" ? d.officialKey : l.placement, weightConflict: l.weightConflict ?? null });
  }
  const perKey = new Map<string, string[]>();
  for (const r of out.values()) if (r.effective && r.officialKey) perKey.set(r.officialKey, [...(perKey.get(r.officialKey) ?? []), r.assessmentId]);
  for (const ids of perKey.values()) {
    if (ids.length < 2) continue;
    for (const id of ids) out.set(id, { ...out.get(id)!, kind: "duplicate", effective: false });
  }
  return out;
}

// ------------------------------------------------------------------ evaluation states

export type EvaluationState =
  /** Real numeric grade, effective link. */
  | "R"
  /** Simulated grade (no real result). */
  | "S"
  /** Unknown: neither real nor simulated. */
  | "U"
  /** Excluded: retake at 0 % (D7), unknown weight, or non-numeric result (D9). */
  | "X";

export type ExcludedReason = "retake" | "unknown_weight" | "non_numeric";

export interface EvaluationView {
  evaluation: OfficialEvaluation;
  state: EvaluationState;
  /** Real grade (R). */
  grade: number | null;
  /** Simulated grade (S). */
  simulated: number | null;
  /** Assessment counting for this evaluation (effective link), if any. */
  assessmentId: string | null;
  /** Non-numeric value or status shown instead of a grade (X / non_numeric). */
  rawValue: string | null;
  excluded: ExcludedReason | null;
  /**
   * Auriga row that stands for this evaluation but does NOT count (proposal waiting for
   * the student, or MECA contradiction). Shown on this row instead of a second row.
   */
  pending: { assessmentId: string; kind: "proposed" | "contradiction"; grade: number | null; rawValue: string | null } | null;
}

/** Why the strict calculations (required grade, guarantee) are not available for an ECUE. */
export type Blocked = "contradictory" | "incomplete" | "information_only" | "non_numeric";

export interface EcueComputation {
  subjectId: string;
  reliability: Reliability;
  /** null when the required grade and the guarantees can be computed. */
  blocked: Blocked | null;
  evaluations: EvaluationView[];
  /**
   * Provisional average on effective real grades only, Σ p·n / Σ p (D14).
   * null = unavailable (IAG, CDSF) or nothing graded yet; see `average.reason`.
   */
  average: { value: number | null; final: boolean; reason: "unknown_weights" | "information_only" | null };
  /** Assessments of this ECUE shown but not counted (proposed, contradictory, rejected…). */
  notCounted: string[];
  /** Part of `notCounted` that stands for no official evaluation (rejected, unknown, collision): own row. */
  unplaced: string[];
  /** Real-only bounds of the ECUE average (B2), when not blocked. */
  bounds: { min: number; max: number } | null;
  /** Guarantee on real grades only (Q1). Never for a blocked ECUE. */
  status: "secured" | "unreachable" | null;
  /** Average including the student's simulations: only when every evaluation is R or S. */
  withSimulations: number | null;
  /**
   * Average with the simulations counted like real grades (owner, 2026-12-13): Σ p·n over R and S
   * / Σ p. Only when at least one simulation counts; always shown tagged "simulated". Never used
   * for a guarantee nor for the dashboard colour, which stay on real grades only.
   */
  simulatedAverage: number | null;
  /** Evaluations still to come: state U and no Auriga row standing for them. */
  remaining: number;
  /**
   * Note seuil of the ECUE (owner, 2026-12-14, option A): compared with the ECUE final average.
   * Below it, the subject is not validated and the retake is mandatory. Real grades only, like
   * the 10/20 guarantee; null when the sheet gives no threshold (or 0) or the ECUE is blocked.
   * "below": every evaluation graded and average < threshold; "unreachable": not every grade is
   * known but even 20/20 everywhere left stays below; "secured": the real grades already reach it
   * whatever comes next; "open" otherwise. `simulatedBelow`: with the student's simulations the
   * average would be complete and below the threshold (hypothesis only, never a status).
   */
  threshold: { value: number; status: "secured" | "open" | "below" | "unreachable"; simulatedBelow: boolean } | null;
}

export interface EcueInputs {
  assessments: readonly RealAssessment[];
  links: ReadonlyMap<string, ResolvedLink>;
  /** officialKey → simulated grade. */
  simulations: Readonly<Record<string, number>>;
}

const NON_GRADED_RESULT: Partial<Record<AssessmentStatus, string>> = { absent: "absent", cancelled: "cancelled", excluded: "excluded" };

export function computeEcue(ecue: OfficialEcue, input: EcueInputs): EcueComputation {
  const byKey = new Map<string, RealAssessment>();
  const notCounted: string[] = [];
  const waiting: { a: RealAssessment; l: ResolvedLink }[] = [];
  for (const a of input.assessments) {
    const l = input.links.get(a.id);
    if (!l || l.subjectId !== ecue.subjectId) continue;
    if (l.effective && l.officialKey) byKey.set(l.officialKey, a);
    else if (l.kind !== "out_of_scope") {
      notCounted.push(a.id);
      waiting.push({ a, l });
    }
  }
  // One row per official evaluation: a waiting proposal or a contradictory row is shown on
  // the evaluation it stands for, unless that evaluation already holds a result or another row.
  const pendingByKey = new Map<string, EvaluationView["pending"]>();
  const unplaced: string[] = [];
  for (const { a, l } of waiting) {
    const kind = l.kind === "proposed" && l.decision === null ? "proposed" : l.kind === "contradiction" ? "contradiction" : null;
    const key = kind ? l.placement : null;
    if (kind && key && !byKey.has(key) && !pendingByKey.has(key) && ecue.evaluations.some((e) => e.key === key)) {
      const raw = a.rawValue ?? (a.status !== "graded" ? NON_GRADED_RESULT[a.status] ?? null : null);
      pendingByKey.set(key, { assessmentId: a.id, kind, grade: a.status === "graded" ? a.grade : null, rawValue: raw });
    } else unplaced.push(a.id);
  }

  let nonNumeric = false;
  const evaluations: EvaluationView[] = ecue.evaluations.map((ev) => {
    const a = byKey.get(ev.key) ?? null;
    const base = { evaluation: ev, grade: null, simulated: null, assessmentId: a?.id ?? null, rawValue: null, excluded: null, pending: pendingByKey.get(ev.key) ?? null };
    const raw = a ? (a.rawValue ?? (a.status !== "graded" ? NON_GRADED_RESULT[a.status] ?? null : null)) : null;
    if (raw !== null) {
      nonNumeric = nonNumeric || (ev.weightPct ?? 1) > 0;
      return { ...base, state: "X", rawValue: raw, excluded: "non_numeric" };
    }
    if (ev.weightPct === null) {
      const g = a && a.status === "graded" && a.grade !== null ? a.grade : null;
      return { ...base, state: g === null ? "X" : "R", grade: g, excluded: "unknown_weight" };
    }
    if (ev.weightPct === 0) {
      const g = a && a.status === "graded" && a.grade !== null ? a.grade : null;
      return { ...base, state: "X", grade: g, excluded: "retake" };
    }
    if (a && a.status === "graded" && a.grade !== null) return { ...base, state: "R", grade: a.grade };
    const sim = input.simulations[ev.key];
    if (sim !== undefined && Number.isFinite(sim)) return { ...base, state: "S", simulated: sim };
    return { ...base, state: "U" };
  });

  const blocked: Blocked | null =
    ecue.reliability === "information_only" ? "information_only"
      : ecue.reliability === "incomplete" ? "incomplete"
        : ecue.reliability === "contradictory" ? "contradictory"
          : nonNumeric ? "non_numeric"
            : !weightsComplete(ecue) ? "incomplete"
              : null;

  // Provisional average: real effective grades with a known positive weight.
  let average: EcueComputation["average"];
  let simulatedAverage: number | null = null;
  if (ecue.reliability === "incomplete") average = { value: null, final: false, reason: "unknown_weights" };
  else if (ecue.reliability === "information_only") average = { value: null, final: false, reason: "information_only" };
  else {
    let num = 0;
    let den = 0;
    let sNum = 0;
    let sDen = 0;
    let sims = 0;
    for (const v of evaluations) {
      if ((v.state !== "R" && v.state !== "S") || v.evaluation.weightPct === null || v.evaluation.weightPct <= 0) continue;
      const g = v.state === "R" ? v.grade! : v.simulated!;
      sNum += v.evaluation.weightPct * g;
      sDen += v.evaluation.weightPct;
      if (v.state === "S") { sims++; continue; }
      num += v.evaluation.weightPct * g;
      den += v.evaluation.weightPct;
    }
    if (sims > 0 && sDen > 0) simulatedAverage = sNum / sDen;
    const final = blocked === null && evaluations.every((v) => v.state === "R" || v.excluded === "retake");
    average = { value: den > 0 ? num / den : null, final, reason: null };
  }

  let bounds: EcueComputation["bounds"] = null;
  let status: EcueComputation["status"] = null;
  let withSimulations: number | null = null;
  if (blocked === null) {
    let acquired = 0;
    let open = 0;
    let all = 0;
    let complete = true;
    for (const v of evaluations) {
      const w = (v.evaluation.weightPct ?? 0) / 100;
      if (v.state === "R") acquired += w * v.grade!;
      else if (v.state === "U" || v.state === "S") open += w;
      if (v.state === "R") all += w * v.grade!;
      else if (v.state === "S") all += w * v.simulated!;
      else if (v.state === "U") complete = false;
    }
    bounds = { min: acquired, max: acquired + 20 * open };
    if (bounds.min >= TARGET - EPS) status = "secured";
    else if (bounds.max < TARGET - EPS) status = "unreachable";
    if (complete && evaluations.some((v) => v.state === "S")) withSimulations = all;
  }

  let threshold: EcueComputation["threshold"] = null;
  const th = ecue.threshold?.value ?? null;
  if (bounds && th !== null && th > 0) {
    const allGraded = evaluations.every((v) => v.state === "R" || v.excluded === "retake");
    const tStatus = bounds.min >= th - EPS ? "secured" : bounds.max < th - EPS ? (allGraded ? "below" : "unreachable") : "open";
    threshold = { value: th, status: tStatus, simulatedBelow: withSimulations !== null && withSimulations < th - EPS };
  }

  return {
    subjectId: ecue.subjectId,
    reliability: ecue.reliability,
    blocked,
    evaluations,
    average,
    notCounted,
    unplaced,
    bounds,
    status,
    withSimulations,
    simulatedAverage,
    // "To come": still without any Auriga row (a waiting proposal already has its grade).
    remaining: evaluations.filter((v) => v.state === "U" && v.pending === null).length,
    threshold,
  };
}

function weightsComplete(ecue: OfficialEcue): boolean {
  if (ecue.evaluations.some((e) => e.weightPct === null)) return false;
  const total = ecue.evaluations.reduce((s, e) => s + (e.weightPct ?? 0), 0);
  return Math.abs(total - 100) < 1e-6;
}

// ------------------------------------------------------------------ required grade (D13)

/** How to read a required grade: never capped silently. */
export type RequiredReading = { kind: "needed"; value: number } | { kind: "reached"; value: number } | { kind: "impossible"; value: number };

export function readRequired(x: number): RequiredReading {
  if (x > 20 + EPS) return { kind: "impossible", value: x };
  if (x <= EPS) return { kind: "reached", value: x };
  return { kind: "needed", value: x };
}

export type OfficialRequired =
  | { kind: "unavailable"; reason: Blocked | "not_unknown" | "zero_weight" }
  /** Only this evaluation is still unknown (simulations, if any, are part of the hypothesis). */
  | { kind: "single"; required: RequiredReading; simulated: string[] }
  /** Other unknown evaluations remain: uniform hypothesis + range. */
  | {
      kind: "range";
      /** Same grade on this one and on every other unknown evaluation. */
      uniform: RequiredReading;
      /** Every other unknown evaluation at 20 (lowest value needed here). */
      othersAt20: RequiredReading;
      /** Every other unknown evaluation at 0 (highest value needed here). */
      othersAt0: RequiredReading;
      otherUnknown: string[];
      simulated: string[];
    };

/**
 * Grade needed on evaluation `key` (state U, weight > 0) for the ECUE average to reach `target`,
 * with real grades + simulations as they are (design V2 §3.4). No rounding here.
 */
export function requiredFor(c: EcueComputation, key: string, target = TARGET): OfficialRequired {
  if (c.blocked) return { kind: "unavailable", reason: c.blocked };
  const me = c.evaluations.find((v) => v.evaluation.key === key);
  if (!me || me.state !== "U") return { kind: "unavailable", reason: "not_unknown" };
  const wj = (me.evaluation.weightPct ?? 0) / 100;
  if (wj <= 0) return { kind: "unavailable", reason: "zero_weight" };
  let base = 0;
  let wu = 0;
  const otherUnknown: string[] = [];
  const simulated: string[] = [];
  for (const v of c.evaluations) {
    const w = (v.evaluation.weightPct ?? 0) / 100;
    if (v.state === "R") base += w * v.grade!;
    else if (v.state === "S") {
      base += w * v.simulated!;
      simulated.push(v.evaluation.key);
    } else if (v.state === "U" && v.evaluation.key !== key && w > 0) {
      wu += w;
      otherUnknown.push(v.evaluation.key);
    }
  }
  if (wu === 0) return { kind: "single", required: readRequired((target - base) / wj), simulated };
  return {
    kind: "range",
    uniform: readRequired((target - base) / (wj + wu)),
    othersAt20: readRequired((target - base - 20 * wu) / wj),
    othersAt0: readRequired((target - base) / wj),
    otherUnknown,
    simulated,
  };
}

/** Indicative UE average (B1): maquette coefficients over ECUEs that have an average. Never a guarantee. */
export function indicativeUEAverage(items: readonly { coefficient: number | null; average: number | null }[]): { value: number | null; complete: boolean } {
  let num = 0;
  let den = 0;
  let complete = true;
  for (const i of items) {
    if (i.coefficient === null || i.coefficient <= 0 || i.average === null) {
      complete = false;
      continue;
    }
    num += i.coefficient * i.average;
    den += i.coefficient;
  }
  return { value: den > 0 ? num / den : null, complete };
}

/** Keys of evaluations that now hold a real result: their simulation must be deleted (B5). */
export function replacedSimulationKeys(links: ReadonlyMap<string, ResolvedLink>, assessments: readonly RealAssessment[]): Set<string> {
  const out = new Set<string>();
  for (const a of assessments) {
    const l = links.get(a.id);
    if (!l?.effective || !l.officialKey) continue;
    const hasResult = (a.status === "graded" && a.grade !== null) || (a.rawValue ?? null) !== null || NON_GRADED_RESULT[a.status] !== undefined;
    if (hasResult) out.add(l.officialKey);
  }
  return out;
}

/**
 * Colour of an ECUE grade on the dashboard (2026-12-13), from real grades only:
 * "secured" (green) when 10/20 is already guaranteed, "unreachable" (red) when even 20/20
 * everywhere left cannot reach it, "neutral" otherwise — and always "neutral" when the
 * ECUE cannot be computed reliably (MECA, IAG, CDSF, VA/NV, no sheet). Never uses simulations.
 */
export function ecueTone(c: EcueComputation | null): "secured" | "unreachable" | "neutral" {
  if (!c || c.blocked !== null || c.status === null) return "neutral";
  return c.status;
}

/**
 * Evaluations listed in "My grades" (owner, 2026-12-13): a retake (weight 0 %) is listed only
 * once a real row stands for it (Auriga or manual). Display only: calculations are unchanged
 * and a retake never counts (D7).
 */
export function listedEvaluations(c: EcueComputation): EvaluationView[] {
  // Display order (owner, 2026-12-13): increasing weight, which follows the order the
  // evaluations take place in the year; sheet order for equal weights; retakes (0 %) and
  // unknown weights last. Display only: calculations never depend on this order.
  const rank = (v: EvaluationView) => (v.evaluation.retake || v.evaluation.weightPct === null ? Infinity : v.evaluation.weightPct);
  return c.evaluations
    .filter((v) => !v.evaluation.retake || v.assessmentId !== null || v.pending !== null)
    .map((v, i) => ({ v, i }))
    .sort((x, y) => rank(x.v) - rank(y.v) || x.i - y.i)
    .map((x) => x.v);
}
