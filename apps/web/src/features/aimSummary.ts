import type { UEAim } from "@epigrades/engine";

/**
 * What the UE card footer says about the UE goal (10/20), shown once per UE.
 * Pure presentation of `ueAim`: no computation here, the value is `aim.required`.
 *
 * - `aim`: weighted average needed on the remaining assessments of the UE
 *   (or the grade needed on the single remaining assessment, when it is the only one).
 * - `secured` / `impossible` / `unavailable`: one short line.
 * - `none` (nothing remaining in the UE): no footer.
 */
export type AimSummary =
  | { kind: "aim"; required: number; detail: { scope: "single" } | { scope: "count"; n: number } | { scope: "unknown" } }
  | { kind: "secured" | "impossible" | "unavailable"; target: number };

export function aimSummary(aim: UEAim): AimSummary | null {
  switch (aim.kind) {
    case "aim": {
      if (aim.required === null) return { kind: "unavailable", target: aim.target };
      const detail = !aim.remainingCountExact
        ? ({ scope: "unknown" } as const)
        : aim.remainingCount === 1
          ? ({ scope: "single" } as const)
          : ({ scope: "count", n: aim.remainingCount } as const);
      return { kind: "aim", required: aim.required, detail };
    }
    case "secured":
    case "impossible":
    case "unavailable":
      return { kind: aim.kind, target: aim.target };
    default:
      return null;
  }
}
