/**
 * Deterministic seeded PRNG (Mulberry32) for reproducible simulation & tests.
 */
export function nextRandom(state: number): { value: number; nextState: number } {
  let t = (state + 0x6d2b79f5) | 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  const value = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  return { value, nextState: (state + 0x6d2b79f5) | 0 };
}

export function nextInt(state: number, minInclusive: number, maxInclusive: number): { value: number; nextState: number } {
  const { value, nextState } = nextRandom(state);
  const span = maxInclusive - minInclusive + 1;
  return { value: minInclusive + Math.floor(value * span), nextState };
}

export function pickWeighted<T extends string>(
  state: number,
  weights: Partial<Record<T, number>>,
  fallback: T
): { value: T; nextState: number } {
  const entries = Object.entries(weights) as [T, number][];
  const total = entries.reduce((sum, [, w]) => sum + (w > 0 ? w : 0), 0);
  if (total <= 0) {
    return { value: fallback, nextState: state };
  }
  const { value, nextState } = nextRandom(state);
  let cursor = value * total;
  for (const [key, w] of entries) {
    if (w <= 0) continue;
    cursor -= w;
    if (cursor <= 0) {
      return { value: key, nextState };
    }
  }
  return { value: entries[entries.length - 1][0], nextState };
}
