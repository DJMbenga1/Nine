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
