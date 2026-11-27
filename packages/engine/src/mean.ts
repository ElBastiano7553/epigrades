export interface WeightedItem {
  value: number;
  weight: number;
}

/**
 * Weighted mean: sum(value × weight) / sum(weight).
 * Returns null when the total weight is zero (nothing to average).
 * No rounding is performed: round only at display time.
 */
export function weightedMean(items: readonly WeightedItem[]): number | null {
  let points = 0;
  let weight = 0;
  for (const it of items) {
    if (!Number.isFinite(it.value) || !Number.isFinite(it.weight) || it.weight < 0) {
      throw new RangeError(`Invalid weighted item: ${JSON.stringify(it)}`);
    }
    points += it.value * it.weight;
    weight += it.weight;
  }
  return weight > 0 ? points / weight : null;
}

/** Tolerance used when comparing computed values with targets. */
export const EPSILON = 1e-9;
