/**
 * Semester validation (rule confirmed by Romain, 2026-11-28): UEs are never
 * combined into a semester average; the semester is passed when EVERY UE is
 * at 10/20 or more.
 *
 * Each UE is classified from real data only:
 * - secured: 10 is reached whatever the remaining grades (or nothing remains and it is ≥ 10);
 * - lost: 10 cannot be reached even with 20 on everything remaining (or nothing remains and it is < 10);
 * - above / below: provisional, current average vs 10 with work still remaining;
 * - unknown: no grade yet, or a coefficient is missing.
 * The remaining work includes ECUEs with no assessment yet (see ueAim).
 * « Note seuil » is never used.
 */
import { ueAim } from "./targets";
import type { Assessment, Curriculum } from "./types";

export const UE_PASS_MARK = 10;

export type UEValidation = "secured" | "lost" | "above" | "below" | "unknown";

export type SemesterValidationStatus =
  /** Every UE is secured at 10 or more. */
  | "passed"
  /** At least one UE can no longer reach 10 with the remaining assessments. */
  | "not_reachable"
  /** Otherwise: depends on grades still to come. */
  | "provisional";

export interface SemesterValidation {
  status: SemesterValidationStatus;
  ues: { ueId: string; state: UEValidation; current: number | null }[];
  /** UEs currently at 10 or more (secured or provisional). */
  atOrAbove: number;
  total: number;
}

export function semesterValidation(curriculum: Curriculum, assessments: readonly Assessment[]): SemesterValidation {
  const ues = curriculum.ues.map((ue) => {
    const a = ueAim(ue, assessments, UE_PASS_MARK);
    let state: UEValidation;
    if (a.kind === "secured") state = "secured";
    else if (a.kind === "impossible") state = "lost";
    else if (a.kind === "none") state = a.current === null ? "unknown" : a.current >= UE_PASS_MARK ? "secured" : "lost";
    else if (a.current === null) state = "unknown";
    else state = a.current >= UE_PASS_MARK ? "above" : "below";
    return { ueId: ue.id, state, current: a.current };
  });
  const status: SemesterValidationStatus = ues.some((u) => u.state === "lost")
    ? "not_reachable"
    : ues.length > 0 && ues.every((u) => u.state === "secured")
      ? "passed"
      : "provisional";
  return { status, ues, atOrAbove: ues.filter((u) => u.current !== null && u.current >= UE_PASS_MARK).length, total: ues.length };
}
