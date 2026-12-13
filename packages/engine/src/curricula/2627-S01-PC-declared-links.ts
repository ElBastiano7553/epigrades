/**
 * Auriga rows matched BY THE PROJECT OWNER, for the rare case the deduction rule
 * (linkAurigaRows) would get wrong. Empty: since 2026-12-13 the owner's rule "follow the
 * sheet, then deduce" places every S1 PC row (OBM, NUM, MECA included) on its own.
 * An entry here wins over the deduction, only for the coefficient it was examined with.
 */
import type { DeclaredLink } from "../official";

export const DECLARED_LINKS_S01_PC: readonly DeclaredLink[] = [];
