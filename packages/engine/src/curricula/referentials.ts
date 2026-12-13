/**
 * Official evaluation referentials available per semester. Only S1 PC exists
 * (D1): S2 has no ECUE sheet yet, so it has no referential.
 *
 * The served referential = the sheets (generated, identical to the documented JSON)
 * + the owner's matches and deduction rule (2026-12-13). Its version changes with them, so the
 * first load after an update reconciles the simulations (Q2).
 */
import type { Referential } from "../official";
import { REFERENTIAL_S01_PC } from "./2627-S01-PC-evaluations";
import { DECLARED_LINKS_S01_PC } from "./2627-S01-PC-declared-links";

export const DECLARED_LINKS_VERSION = "owner.2";

export const REFERENTIAL_S01_PC_SERVED: Referential = {
  ...REFERENTIAL_S01_PC,
  version: `${REFERENTIAL_S01_PC.version}+${DECLARED_LINKS_VERSION}`,
  declaredLinks: DECLARED_LINKS_S01_PC,
  deduceLeftovers: true,
};

export const REFERENTIALS: readonly Referential[] = [REFERENTIAL_S01_PC_SERVED];

export function getReferential(semester: string): Referential | null {
  return REFERENTIALS.find((r) => r.semester === semester) ?? null;
}
