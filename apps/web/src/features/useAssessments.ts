"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { getDB } from "@/storage/client";

/** Live list of stored assessments; undefined while loading. */
export function useAssessments() {
  return useLiveQuery(() => getDB().assessments.orderBy("updatedAt").reverse().toArray(), []);
}
