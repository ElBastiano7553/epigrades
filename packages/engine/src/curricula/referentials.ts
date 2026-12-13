/**
 * Official evaluation referentials available per semester. Only S1 PC exists
 * (D1): S2 has no ECUE sheet yet, so it has no referential.
 */
import type { Referential } from "../official";
import { REFERENTIAL_S01_PC } from "./2627-S01-PC-evaluations";

export const REFERENTIALS: readonly Referential[] = [REFERENTIAL_S01_PC];

export function getReferential(semester: string): Referential | null {
  return REFERENTIALS.find((r) => r.semester === semester) ?? null;
}
