import { describe, expect, it } from 'vitest';
import { createRun, debugLayout, leaveShop, previewPlace, reserveWare, restockShop, setTarget } from '../src/game/game';
import { inventoryReport } from '../src/game/workshop';
import { rollStockStone } from '../src/game/intrinsic';
import { STARTING_POOL } from '../src/game/unlocks';
import { effectiveQuery, type ScoreQuery } from '../src/game/scoring';
import type { RelicId } from '../src/game/types';

describe('limited cabinets and reservations', () => {
  it('deals from the remaining tier when a whole rarity is absent', () => {
    const pool = { ...STARTING_POOL, relics: ['trinity' as const], natures: ['ruby' as const] };
    for (let seed = 1; seed <= 12; seed++) {
      const run = createRun(seed, { pool });
      expect(run.startingRelic).toBe('trinity');
      expect([...run.hand, ...run.bag].every(stone => stone.intrinsic === 'ruby')).toBe(true);
      const stock = rollStockStone(run.rng, 's', 3, pool.natures);
      const normal = rollStockStone(run.rng, 's', 3);
      expect(stock).toMatchObject({ price: 5, rng: normal.rng,
        stone: { intrinsic: 'ruby', rarity: 'uncommon', color: normal.stone.color } });
    }
  });

  it('can open an Attempt without any eligible keepsake', () => {
    const game = createRun(13, { pool: { ...STARTING_POOL, relics: [], natures: [] } });
    expect(game.relics).toEqual([]);
    expect(game.hand.every(stone => stone.intrinsic === 'stone')).toBe(true);
    expect(setTarget(game, 0).shop?.relics).toEqual([]);
  });

  it('excludes a reserved relic from the restock report on both sides of the visit', () => {
    const run = setTarget(createRun(3, { reservation: true }), 0);
    const id = run.shop!.relics[0].id;
    const held = reserveWare(run, 'relic', 0).state;
    const next = setTarget(leaveShop(held), 0);
    expect(next.shop?.laid?.kind).toBe('relic');
    for (const state of [held, restockShop(held).state, next, restockShop(next).state]) {
      expect(inventoryReport(state).pools.relic.map(row => row.id)).not.toContain(id);
    }
  });
});

describe('scoring a large rack', () => {
  it('sees a same-length rack edit between forecasts and keeps duplicates', () => {
    const game = debugLayout(createRun(1, { challenges: false, keepsakes: false }), 'simple');
    const rack: RelicId[] = Array(20).fill('whetstone');
    const preview = () => previewPlace({ ...game, relics: rack }, 0, 2)!.exact;
    const plain = preview();
    rack[1] = 'opening-move';
    const once = preview();
    rack[2] = 'opening-move';
    const twice = preview();
    expect(BigInt(once)).toBeGreaterThan(BigInt(plain));
    expect(BigInt(twice)).toBeGreaterThan(BigInt(once));
    rack[1] = rack[2] = 'whetstone';
    expect(preview()).toBe(plain);
  });

  it('silences counted copies along with the rack under The Hollow', () => {
    const query = { board: [], relics: ['trinity'], relicCounts: new Map([['trinity', 1]]),
      challenge: { suppression: { relics: true } } } as unknown as ScoreQuery;
    expect(effectiveQuery(query).relicCounts).toBeUndefined();
    expect(query.relicCounts?.get('trinity')).toBe(1);
  });
});
