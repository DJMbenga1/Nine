import { describe, expect, it } from 'vitest';
import { BALANCE } from '../src/game/defs';
import { allStones, buyService, createRun, leaveShop, restartRound, setTarget } from '../src/game/game';
import type { GameState, OrdinaryColor } from '../src/game/types';

const COLORS: OrdinaryColor[] = ['red', 'blue', 'green'];

function counts(state: GameState): Record<OrdinaryColor, number> {
  const tally: Record<OrdinaryColor, number> = { red: 0, blue: 0, green: 0 };
  for (const stone of allStones(state)) {
    if (stone.color !== 'prismatic') tally[stone.color] += 1;
  }
  return tally;
}

function shape(state: GameState): string {
  return Object.values(counts(state)).sort((a, b) => b - a).join('/');
}

describe('starting collections', () => {
  it('deals 12 ordinary stones, at least two of each color, from the weighted table', () => {
    const seen = new Map<string, number>();
    const largest: Record<OrdinaryColor, number> = { red: 0, blue: 0, green: 0 };
    const smallest: Record<OrdinaryColor, number> = { red: 0, blue: 0, green: 0 };
    // A color counts as largest (or smallest) only when no other color ties it: 6/3/3 has no single smallest.
    let topped = 0;
    let bottomed = 0;
    const sample = 10000;
    for (let seed = 0; seed < sample; seed += 1) {
      const run = createRun(seed, { keepsakes: false });
      const stones = allStones(run);
      expect(stones).toHaveLength(12);
      expect(stones.every((stone) => stone.type === 'ordinary' && stone.baseValue === 10)).toBe(true);
      expect(new Set(stones.map((stone) => stone.id)).size).toBe(12);
      const tally = counts(run);
      for (const color of COLORS) expect(tally[color]).toBeGreaterThanOrEqual(2);
      const key = shape(run);
      seen.set(key, (seen.get(key) ?? 0) + 1);
      const ranked = COLORS.map((color) => ({ color, n: tally[color] })).sort((a, b) => b.n - a.n);
      if (ranked[0].n > ranked[1].n) {
        topped += 1;
        largest[ranked[0].color] += 1;
      }
      if (ranked[2].n < ranked[1].n) {
        bottomed += 1;
        smallest[ranked[2].color] += 1;
      }
      const again = createRun(seed, { keepsakes: false });
      expect(again.hand.map((stone) => stone.id)).toEqual(run.hand.map((stone) => stone.id));
      expect(counts(again)).toEqual(tally);
    }
    const allowed = new Set(BALANCE.startingBags.map((row) => [...row.counts].sort((a, b) => b - a).join('/')));
    for (const key of seen.keys()) expect(allowed.has(key)).toBe(true);
    const expectShare = (key: string, weight: number) => {
      const share = (seen.get(key) ?? 0) / sample;
      expect(share).toBeGreaterThan(weight / 100 - 0.025);
      expect(share).toBeLessThan(weight / 100 + 0.025);
    };
    for (const row of BALANCE.startingBags) {
      expectShare([...row.counts].sort((a, b) => b - a).join('/'), row.weight);
    }
    for (const color of COLORS) {
      expect(largest[color] / topped).toBeGreaterThan(0.28);
      expect(largest[color] / topped).toBeLessThan(0.4);
      expect(smallest[color] / bottomed).toBeGreaterThan(0.28);
      expect(smallest[color] / bottomed).toBeLessThan(0.4);
    }
    // Twenty thousand Attempts opened: about 2-4 s, and past vitest's 5 s default on a slow CI runner.
  }, 30_000);

  it('keeps the collection between rounds and replaces it when a new run starts', () => {
    const run = createRun(21);
    const tally = counts(run);
    const shop = setTarget(run, 0);
    const next = leaveShop(shop);
    expect(counts(next)).toEqual(tally);
    expect(next.hand.map((stone) => stone.id).join()).not.toBe(run.hand.map((stone) => stone.id).join());
    const restarted = restartRound(next);
    expect(counts(restarted)).toEqual(tally);

    const dyed = buyService({
      ...shop,
      money: 10,
      shop: { ...shop.shop!, services: [{ id: 'dye', sold: false }] },
    }, 0, allStones(shop).find((stone) => stone.color === 'red')!.id, 'blue');
    const carried = leaveShop(dyed.state);
    expect(counts(carried)).toEqual({ ...tally, red: tally.red - 1, blue: tally.blue + 1 });
    expect(counts(createRun(21))).toEqual(tally);
    expect(shape(createRun(22))).not.toBe('');
  });
});
