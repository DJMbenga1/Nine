import type { Rng } from './types';

/** Mulberry32 step. The stored state is the generator word after each draw. */
export function nextRng(rng: Rng): { rng: Rng; value: number } {
  let a = rng.state >>> 0;
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  const value = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  return { rng: { state: a >>> 0 }, value };
}

export function nextInt(rng: Rng, max: number): { rng: Rng; value: number } {
  const drawn = nextRng(rng);
  return { rng: drawn.rng, value: Math.floor(drawn.value * max) };
}

export function shuffle<T>(rng: Rng, items: readonly T[]): { rng: Rng; items: T[] } {
  const arr = items.slice();
  let state = rng;
  for (let i = arr.length - 1; i > 0; i--) {
    const drawn = nextInt(state, i + 1);
    state = drawn.rng;
    const j = drawn.value;
    const swap = arr[i];
    arr[i] = arr[j];
    arr[j] = swap;
  }
  return { rng: state, items: arr };
}

/** A stream of its own for one purpose, from the seed, a salt and a Measure. */
export function streamOf(seed: number, salt: number, round = 0): Rng {
  let h = (seed ^ Math.imul(salt, 0x9e3779b1)) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b) >>> 0;
  h = (h + Math.imul(round + 1, 0xc2b2ae35)) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 0x27d4eb2f) >>> 0;
  return { state: (h ^ (h >>> 16)) >>> 0 };
}

/** The stream at the end of a path of numbers: which purpose, which Measure, which time. `rng` is left where it is. */
export function branch(rng: Rng, ...path: number[]): Rng {
  return path.reduce((at, step) => streamOf(at.state, step), rng);
}

/**
 * Draw one row by weight, among those `open`. Every row is always in the draw, and one that is shut is passed
 * over for another, so a thing one run cannot be offered never changes what another is. `open` is the weight
 * a row has now, no more than its `weight`, and all of it when left out. `rng` advances once, however long the search.
 */
export function drawOpen<T extends { weight: number; open?: number }>(rng: Rng, rows: readonly T[]): { rng: Rng; item: T } {
  if (!rows.some((row) => (row.open ?? row.weight) > 0)) throw new Error('Nothing open to draw');
  const total = rows.reduce((sum, row) => sum + row.weight, 0);
  const first = nextRng(rng);
  let value = first.value;
  let search = branch(first.rng, 1);
  for (;;) {
    let cursor = 0;
    const item = rows.find((row) => value * total < (cursor += row.weight)) ?? rows[rows.length - 1];
    const accept = nextRng(search);
    if (accept.value * item.weight < (item.open ?? item.weight)) return { rng: first.rng, item };
    const again = nextRng(accept.rng);
    value = again.value;
    search = again.rng;
  }
}

/**
 * Stones in the order a stream deals them. Each has its own place in the order, by its id, so another stone
 * more or less, or the order they were gathered in, leaves the rest as they were.
 */
export function deal<T extends { id: string }>(rng: Rng, stones: readonly T[]): T[] {
  const place = (id: string) => {
    let hash = 0x811c9dc5;
    for (const char of id) hash = Math.imul(hash ^ char.charCodeAt(0), 0x01000193);
    return nextRng(branch(rng, hash)).value;
  };
  return stones.map((stone) => ({ stone, at: place(stone.id) }))
    .sort((a, b) => a.at - b.at || (a.stone.id < b.stone.id ? -1 : 1))
    .map(({ stone }) => stone);
}
