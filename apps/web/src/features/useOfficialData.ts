"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { getDB } from "@/storage/client";
import { RAW_VALUES_KEY, readRawValues } from "@/storage/official";
import { CUSTOM_LABELS_KEY, readCustomLabels } from "@/storage/repository";
import type { OfficialData } from "./official";

export interface OfficialDataWithLabels extends OfficialData {
  custom: Record<string, string>;
}

/** Live snapshot of everything the official view needs; undefined while loading. */
export function useOfficialData(): OfficialDataWithLabels | undefined {
  return useLiveQuery(async () => {
    const db = getDB();
    const [assessments, decisions, sims, raw, custom] = await Promise.all([
      db.assessments.orderBy("updatedAt").reverse().toArray(),
      db.linkDecisions.toArray(),
      db.simulations.toArray(),
      db.meta.get(RAW_VALUES_KEY),
      db.meta.get(CUSTOM_LABELS_KEY),
    ]);
    return {
      assessments,
      decisions,
      simulations: Object.fromEntries(sims.map((s) => [s.officialKey, s.grade])),
      raw: readRawValues(raw?.value),
      custom: readCustomLabels(custom?.value),
    };
  }, []);
}
