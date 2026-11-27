"use client";

import { EpiGradesDB } from "./db";

let instance: EpiGradesDB | null = null;

/** Browser-only singleton. */
export function getDB(): EpiGradesDB {
  if (!instance) instance = new EpiGradesDB();
  return instance;
}

/** Forget the singleton after a wipe so a fresh database is created next time. */
export function resetDB() {
  instance = null;
}

/** IndexedDB can be missing or blocked (some private modes, disabled site data). */
export async function isStorageAvailable(): Promise<boolean> {
  try {
    if (typeof indexedDB === "undefined") return false;
    await getDB().open();
    return true;
  } catch {
    return false;
  }
}
