import { HIS_RELICS } from '../src/game/relics';
import { describe, expect, it } from 'vitest';
import { RELIC_IDS } from '../src/game/defs';
import { createRun, restockShop, setTarget } from '../src/game/game';
import { restockCost, rollBonus } from '../src/game/workshop';

describe('Playtest 8 Workshop', () => {
  it('charges the discounted step once without consuming a Favor bought later', () => {
    const start = setTarget(createRun(1, { board: 'fractured', keepsakes: false }), 0);
    const free = restockShop(start).state;
    const discounted = restockShop(free).state;
    expect(discounted.money).toBe(start.money - 1);
    expect(discounted.shop!.visit!.favorUses).toBeUndefined();
    expect(restockCost(discounted.shop, [], 'fractured')).toBe(4);
    const extra = restockShop({ ...discounted, relics: ['shopkeepers-favor'] }).state;
    expect(extra.money).toBe(discounted.money);
    expect(extra.shop!.visit!.favorUses).toBe(1);
    const paid = restockShop(JSON.parse(JSON.stringify(extra))).state;
    expect(paid.money).toBe(extra.money - 4);
    expect(restockShop(paid).state.money).toBe(paid.money - 6);
  });

  it('stacks Favor copies before the Fractured discount, including at Degree IV', () => {
    for (const degree of [0, 4]) {
      let state = setTarget(createRun(1, { board: 'fractured', degree, keepsakes: false }), 0);
      state = { ...state, money: 20, relics: ['shopkeepers-favor', 'shopkeepers-favor'] };
      for (const price of degree ? [0, 0, 0, 2, 5, 7] : [0, 0, 0, 1, 4, 6]) {
        expect(restockCost(state.shop, state.relics, state.boardId, degree)).toBe(price);
        const rolled = restockShop(state);
        expect(rolled.ok).toBe(true);
        expect(rolled.state.money).toBe(state.money - price);
        state = rolled.state;
      }
      expect(state.shop!.visit!.favorUses).toBe(2);
    }
  });

  it('starts Ascetic with extra cash and offers The Twin Roads but excludes The Spindle even from bonus relics', () => {
    const state = createRun(1, { board: 'ascetic', keepsakes: false });
    expect(state.money).toBe(6);
    const shop = setTarget(state, 0).shop!;
    const all = [...shop.relics, ...rollBonus(state, state.rng, RELIC_IDS.length, shop).bonus];
    // Neither the Spindle nor an empty Cabinet can be used here, and the Shopkeeper's three come with his lamp.
    expect(all.some(o => o.id === 'philosophers-cabinet')).toBe(false);
    expect(all).toHaveLength(RELIC_IDS.length - 2 - HIS_RELICS.length);
    expect(all.some(o => o.id === 'spindle')).toBe(false);
    expect(all.some(o => o.id === 'crossroads')).toBe(true);
  });
});
