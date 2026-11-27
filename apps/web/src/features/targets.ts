"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { semesterTargets, watchList, type SemesterTargets, type Track, type WatchItem } from "@epigrades/engine";
import { getDB } from "@/storage/client";
import { getDefaultGoal } from "@/storage/repository";
import type { StoredAssessment } from "@/storage/schema";
import { curriculumFor, toEngine } from "./curriculum";

export interface GoalState {
  default: number;
  perSubject: Record<string, number>;
  perUE: Record<string, number>;
}

/** Default goal plus per-item goals; undefined while loading. */
export function useGoals(): GoalState | undefined {
  return useLiveQuery(async () => {
    const db = getDB();
    const goals = await db.goals.toArray();
    const perSubject: Record<string, number> = {};
    const perUE: Record<string, number> = {};
    for (const g of goals) {
      if (g.scope === "subject") perSubject[g.targetId] = g.target;
      else if (g.scope === "ue") perUE[g.targetId] = g.target;
    }
    return { default: await getDefaultGoal(db), perSubject, perUE };
  }, []);
}

export interface TargetsView {
  targets: SemesterTargets;
  watch: WatchItem[];
}

export function targetsView(
  all: readonly StoredAssessment[],
  semester: string,
  track: Track,
  goals: GoalState,
  emptySubjectsAsPending = false,
): (TargetsView & { curriculum: NonNullable<ReturnType<typeof curriculumFor>>["curriculum"] }) | null {
  const c = curriculumFor(semester, track);
  if (!c) return null;
  const mine = all.filter((a) => a.semester === semester).map(toEngine);
  const targets = semesterTargets(c.curriculum, mine, goals, { emptySubjectsAsPending });
  return { curriculum: c.curriculum, targets, watch: watchList(targets) };
}
