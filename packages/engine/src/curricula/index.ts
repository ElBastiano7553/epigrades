import type { Curriculum, Track } from "../types";
import { S01_2627 } from "./2627-S01";
import { S02_2627 } from "./2627-S02";
import { buildCurriculum, curriculumRef, type SemesterSource } from "./source";

export * from "./source";
export { S01_2627, S02_2627 };

/** Every known maquette transcription. Add new semesters here. */
export const SEMESTER_SOURCES: readonly SemesterSource[] = [S01_2627, S02_2627];
export const TRACKS: readonly Track[] = ["PC", "PA"];

export function findSemesterSource(promotion: string | undefined, semester: string | undefined): SemesterSource | null {
  return SEMESTER_SOURCES.find((s) => s.semester === semester && (promotion === undefined || s.promotion === promotion)) ?? null;
}

const cache = new Map<string, Curriculum>();

/** Resolves a stored reference "<id>@<version>" to the built curriculum, or null if unknown. */
export function getCurriculumByRef(ref: string): Curriculum | null {
  if (cache.has(ref)) return cache.get(ref)!;
  for (const src of SEMESTER_SOURCES) {
    for (const t of TRACKS) {
      if (curriculumRef(src, t) === ref) {
        const c = buildCurriculum(src, t);
        cache.set(ref, c);
        return c;
      }
    }
  }
  return null;
}
