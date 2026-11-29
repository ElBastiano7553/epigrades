import type { SourceRef } from "../types";

/**
 * Retake ("rattrapages") weeks read from the national 2026-2027 planning,
 * row "SUP" (first year), page 1. The week labels on the PDF are slanted, so
 * the columns were aligned on two fixed anchors: "Rentrée 03/09" sits in the
 * week of Monday 2026-08-31, and the two "Vacances" columns fall on the weeks
 * of 2026-12-21 and 2026-12-28. Column index 21 ("Rattrapages S1") is then the
 * week of 2027-01-25 and index 42 ("Rattrapages S2") the week of 2027-06-21
 * (checked on the rendered page and with the PDF text coordinates).
 *
 * Calendar information only: the rules of the retake session are unknown and
 * are never used in a computation.
 */
export interface RetakeWeek {
  promotion: string;
  semester: string;
  /** Monday of the retake week, ISO date. */
  weekOf: string;
  source: SourceRef;
}

const PLANNING: SourceRef = { document: "202604-PLANNING_NAT-2627.pdf", page: 1, note: "Row SUP" };

export const RETAKE_WEEKS: readonly RetakeWeek[] = [
  { promotion: "2627", semester: "S01", weekOf: "2027-01-25", source: PLANNING },
  { promotion: "2627", semester: "S02", weekOf: "2027-06-21", source: PLANNING },
];

/** Retake week of a semester, or null when unknown or already over at `today` (ISO date). */
export function upcomingRetakeWeek(semester: string, today: string, promotion = "2627"): RetakeWeek | null {
  const w = RETAKE_WEEKS.find((r) => r.semester === semester && r.promotion === promotion);
  if (!w) return null;
  const end = new Date(`${w.weekOf}T00:00:00Z`);
  end.setUTCDate(end.getUTCDate() + 6);
  return today <= end.toISOString().slice(0, 10) ? w : null;
}
