import {
  buildCurriculum,
  computeSemester,
  curriculumRef,
  SEMESTER_SOURCES,
  type Assessment,
  type Curriculum,
  type SemesterResult,
  type SemesterSource,
  type Track,
  type UEAim,
  ueAim,
  semesterValidation,
  type SemesterValidation,
} from "@epigrades/engine";
import type { StoredAssessment } from "@/storage/schema";

/** ECUE id → label, across every known maquette (ids are semester-scoped, e.g. "S01.CN.DP"). */
const names = new Map<string, string>();
for (const src of SEMESTER_SOURCES)
  for (const u of src.ues) for (const e of u.ecues) names.set(`${src.semester}.${e.id}`, e.label);

export function subjectLabel(subjectId: string | null): string {
  if (subjectId === null) return "";
  return names.get(subjectId) ?? subjectId;
}

export const semesters = SEMESTER_SOURCES.map((s) => s.semester);

export function sourceFor(semester: string): SemesterSource | null {
  return SEMESTER_SOURCES.find((s) => s.semester === semester) ?? null;
}

export function curriculumFor(semester: string, track: Track): { curriculum: Curriculum; ref: string } | null {
  const src = sourceFor(semester);
  return src ? { curriculum: buildCurriculum(src, track), ref: curriculumRef(src, track) } : null;
}

export const toEngine = (a: StoredAssessment): Assessment => ({
  id: a.id,
  subjectId: a.subjectId,
  coefficient: a.coefficient,
  status: a.status,
  grade: a.grade,
});

export interface SemesterView {
  curriculum: Curriculum;
  official: SemesterResult;
  /** Semester passed when every UE is at 10 or more (rule confirmed 2026-11-28). */
  validation: SemesterValidation;
  /** Per UE (same order as curriculum.ues): grade to aim for to keep 10/20 in the UE. */
  aims: UEAim[];
  /** Assessments of this semester not attached to an ECUE of this track. */
  unattached: StoredAssessment[];
  count: number;
}

export function semesterView(all: readonly StoredAssessment[], semester: string, track: Track): SemesterView | null {
  const c = curriculumFor(semester, track);
  if (!c) return null;
  const mine = all.filter((a) => a.semester === semester);
  const ids = new Set(c.curriculum.ues.flatMap((u) => u.subjects.map((s) => s.id)));
  const engine = mine.map(toEngine);
  return {
    curriculum: c.curriculum,
    official: computeSemester(c.curriculum, engine),
    validation: semesterValidation(c.curriculum, engine),
    aims: c.curriculum.ues.map((u) => ueAim(u, engine, 10)),
    unattached: mine.filter((a) => a.subjectId === null || !ids.has(a.subjectId)),
    count: mine.length,
  };
}
