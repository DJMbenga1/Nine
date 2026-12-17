import { describe, expect, it } from 'vitest';
import { createRun } from '../src/game/game';
import { inventoryReport, rollBays } from '../src/game/workshop';

describe('Workshop rarity by Measure', () => {
  it.each([
    [1, [50, 30, 15, 5], [45, 35, 17, 3]],
    [5, [42.5, 30, 20, 7.5], [37.5, 35, 22, 5.5]],
    [9, [35, 30, 25, 10], [30, 35, 27, 8]],
    [20, [35, 30, 25, 10], [30, 35, 27, 8]],
  ] as const)('reports the relic and stone weights after Measure %i', (round, relics, stones) => {
    const report = inventoryReport({ ...createRun(1), round });
    expect(report.relicOdds.map(x => x.weight)).toEqual(relics);
    expect(report.stockOdds.map(x => x.weight)).toEqual(stones);
  });

  it('actually rolls more rare and legendary stones as Measures advance, at the same prices', () => {
    const base = createRun(5);
    // The stock bay draws its rarity first. Sample the same stream across visits.
    const counts = (round: number) => {
      const tiers = { common: 0, uncommon: 0, rare: 0, legendary: 0 };
      const prices = { common: 3, uncommon: 5, rare: 8, legendary: 12 };
      for (let i = 1; i <= 1000; i++) {
        const { shop } = rollBays({ ...base, round }, { state: Math.imul(i, 2654435761) >>> 0 }, null);
        const { stone, price } = shop.stock[0];
        const rarity = stone.rarity!;
        tiers[rarity]++;
        expect(price).toBe(prices[rarity]);
      }
      return tiers;
    };
    const first = counts(1);
    const fifth = counts(5);
    const ninth = counts(9);
    for (const tier of ['rare', 'legendary'] as const) {
      expect(fifth[tier]).toBeGreaterThan(first[tier]);
      expect(ninth[tier]).toBeGreaterThan(fifth[tier]);
    }
  });
});
