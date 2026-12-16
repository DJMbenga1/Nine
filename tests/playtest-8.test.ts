import { describe, expect, it } from 'vitest';
import { createRun, leaveShop, restockShop, setTarget } from '../src/game/game';
import { restockCost, rollBays, rollBonus } from '../src/game/workshop';

describe('Playtest 8 Workshop', () => {
  it('counts visits only once and remembers an offer even if it was rolled away', () => {
    const start = createRun(3, { keepsakes: false });
    const ready = { ...start, mastery: { ...start.mastery, simple: 3 }, breakthroughMisses: 1, money: 50 };
    const entered = setTarget(ready, 0);
    const draw = (state: typeof entered, wantOffer: boolean) => {
      for (let i = 1; i <= 500; i++) {
        const rng = { state: Math.imul(2654435761, i) >>> 0 };
        const rolled = restockShop({ ...state, rng });
        expect(rolled.ok).toBe(true);
        if (rolled.state.shop!.mastery.some(o => o.type === 'breakthrough') === wantOffer) return rolled.state;
      }
      throw new Error('No matching shelf');
    };
    const first = Array.from({length: 50}, (_, i) => rollBays(ready, { state: i }, null).shop)
      .find(shop => shop.visit?.missedBreakthrough)!;
    expect(first).toBeDefined();
    const missed = draw({ ...entered, shop: first }, false);
    expect(missed.breakthroughMisses).toBe(1);
    expect(leaveShop(missed).breakthroughMisses).toBe(2);
    expect(leaveShop({ ...missed, breakthroughMisses: 3 }).breakthroughMisses).toBe(3);
    const offered = draw(missed, true);
    expect(leaveShop(offered).breakthroughMisses).toBe(0);
    expect(leaveShop(draw(offered, false)).breakthroughMisses).toBe(0);
    expect(leaveShop(setTarget(start, 0)).breakthroughMisses).toBe(0);
  });

  it('applies the Fractured discount only once and respects a free first restock', () => {
    const state = setTarget(createRun(1, { board: 'fractured', keepsakes: false }), 0);
    const next = restockShop(state).state;
    expect(state.money - next.money).toBe(1);
    expect(next.money - restockShop(next).state.money).toBe(4);
    expect(restockCost(state.shop, ['shopkeepers-favor'], 'fractured')).toBe(0);
  });

  it('starts Ascetic with extra cash and excludes Crossroads and The Spindle even from bonus relics', () => {
    const state = createRun(1, { board: 'ascetic', keepsakes: false });
    expect(state.money).toBe(6);
    const shop = setTarget(state, 0).shop!;
    const all = [...shop.relics, ...rollBonus(state, state.rng, 180, shop).bonus];
    expect(all).toHaveLength(178);
    expect(all.some(o => o.id === 'spindle')).toBe(false);
    expect(all.some(o => o.id === 'crossroads')).toBe(false);
  });
});
