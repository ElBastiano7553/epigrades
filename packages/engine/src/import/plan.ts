/**
 * Turns a parsed Auriga CSV into an import plan for one semester and one track.
 * Pure: nothing is stored. The UI shows the plan, lets the student correct the
 * associations, then applies it.
 */
import { matchSubject, parseCode } from "../codes";
import { buildCurriculum, findSemesterSource, type SemesterSource } from "../curricula/index";
import { curriculumRef } from "../curricula/source";
import type { AssessmentStatus, Track } from "../types";
import type { AurigaCsv } from "./auriga-csv";
import { diffImport, type ProvenanceKind, type ReimportDiff } from "./reimport";

export type MatchKind =
  /** The code matches an ECUE of the chosen track through an observed pattern. */
  | "matched"
  /** The code matches an ECUE that belongs ONLY to the other track. */
  | "other_track"
  /** No known pattern: the student must choose. */
  | "unknown"
  /** The code belongs to another semester / promotion than the plan. */
  | "other_semester";

export interface PlannedRow {
  /** Full Auriga code, stable id. */
  id: string;
  line: number;
  examType: string;
  grade: number | null;
  coefficient: number | null;
  status: AssessmentStatus;
  /** Suggested ECUE id in the chosen curriculum, or null. */
  suggestedSubjectId: string | null;
  match: MatchKind;
  /** Raw grade text when it could not be read as a number (kept for display). */
  rawGrade: string | null;
}

export interface SemesterDetection {
  promotion: string | null;
  semester: string | null;
  /** Number of rows per detected semester, to spot mixed exports. */
  semesters: Record<string, number>;
  /** Counts of codes carrying an explicit PC / PA token. */
  trackTokens: Record<Track, number>;
}

export function detectSemester(csv: AurigaCsv): SemesterDetection {
  const semesters: Record<string, number> = {};
  const promotions: Record<string, number> = {};
  const trackTokens: Record<Track, number> = { PC: 0, PA: 0 };
  for (const r of csv.rows) {
    const c = parseCode(r.code);
    if (c.semester) semesters[c.semester] = (semesters[c.semester] ?? 0) + 1;
    if (c.year) promotions[c.year] = (promotions[c.year] ?? 0) + 1;
    if (c.track) trackTokens[c.track]++;
  }
  const top = (o: Record<string, number>) => Object.entries(o).sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
  return { promotion: top(promotions), semester: top(semesters), semesters, trackTokens };
}

export interface ExistingGrade {
  id: string;
  grade: number | null;
  coefficient: number | null;
  provenance: ProvenanceKind;
}

export interface ImportPlan {
  curriculumRef: string;
  semester: string;
  track: Track;
  rows: PlannedRow[];
  diff: ReimportDiff;
  counts: Record<MatchKind, number>;
}

export function planImport(
  csv: AurigaCsv,
  source: SemesterSource,
  track: Track,
  existing: readonly ExistingGrade[] = [],
): ImportPlan {
  const own = buildCurriculum(source, track).ues.flatMap((u) => u.subjects);
  const other = buildCurriculum(source, track === "PC" ? "PA" : "PC").ues.flatMap((u) => u.subjects);
  const ownIds = new Set(own.map((s) => s.id));

  const seen = new Set<string>();
  const rows: PlannedRow[] = [];
  for (const r of csv.rows) {
    if (seen.has(r.code)) continue; // duplicates are reported by the parser and the diff
    seen.add(r.code);
    const code = parseCode(r.code);
    let match: MatchKind;
    let suggested: string | null = null;
    if ((code.semester && code.semester !== source.semester) || (code.year && code.year !== source.promotion)) {
      match = "other_semester";
    } else {
      suggested = matchSubject(code, own);
      if (suggested) match = "matched";
      else {
        const o = matchSubject(code, other);
        match = o && !ownIds.has(o) ? "other_track" : "unknown";
      }
    }
    // Empty grade = not available (never zero). A non-numeric grade is kept raw and treated as not available.
    const status: AssessmentStatus = r.grade !== null && r.grade >= 0 && r.grade <= 20 ? "graded" : "awaiting_grade";
    rows.push({
      id: r.code,
      line: r.line,
      examType: r.examType,
      grade: status === "graded" ? r.grade : null,
      coefficient: r.coefficient !== null && r.coefficient >= 0 ? r.coefficient : null,
      status,
      suggestedSubjectId: suggested,
      match,
      rawGrade: r.gradeKind === "token" || (r.grade !== null && status !== "graded") ? r.gradeRaw.trim() : null,
    });
  }

  const diff = diffImport(existing, [
    ...rows.map((r) => ({ id: r.id, grade: r.grade, coefficient: r.coefficient })),
    // Keep in-file duplicates visible in the diff.
    ...csv.rows.filter((r, i, all) => all.findIndex((x) => x.code === r.code) !== i).map((r) => ({ id: r.code, grade: r.grade, coefficient: r.coefficient })),
  ]);

  const counts: Record<MatchKind, number> = { matched: 0, other_track: 0, unknown: 0, other_semester: 0 };
  for (const r of rows) counts[r.match]++;
  return { curriculumRef: curriculumRef(source, track), semester: source.semester, track, rows, diff, counts };
}

/** Convenience: picks the maquette from the codes themselves. */
export function planImportAuto(csv: AurigaCsv, track: Track, existing: readonly ExistingGrade[] = []) {
  const det = detectSemester(csv);
  const source = findSemesterSource(det.promotion ?? undefined, det.semester ?? undefined);
  return { detection: det, plan: source ? planImport(csv, source, track, existing) : null };
}
