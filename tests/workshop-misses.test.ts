import { describe, expect, it } from 'vitest';
import { RELIC_DEFS } from '../src/game/defs';
import { allStones, createRun, discardStone, leaveShop, restockShop, setTarget } from '../src/game/game';
import type { GameState } from '../src/game/types';
import { inventoryReport, recordOffers, rollBays, workshopCommitments, WORKSHOP_CONFIG } from '../src/game/workshop';
import { asOrdinary } from './helpers';

function redBuild(seed = 49) {
  const s = asOrdinary(createRun(seed, { keepsakes: false, challenges: false }));
  allStones(s).forEach((stone, i) => { stone.color = i < 8 ? 'red' : 'blue'; });
  return s;
}

function visit(s: GameState, red = 2) {
  return setTarget({ ...s, money: 100, memory: { ...s.memory, colorsScored: { red } } }, 0);
}

describe('Workshop offers after consecutive misses', () => {
  it('counts whole visits, stops on an unbought reroll hit and stays reset on a later paid roll', () => {
    let s = redBuild(30); // Two misses and a third-visit reroll hit with the 204-relic pool.
    for (const prior of [0, 1]) {
      const opening = visit(s);
      const free = restockShop(opening).state;
      const paid = restockShop(free).state;
      for (const display of [opening, free, paid]) expect(display.workshopMisses?.red).toBe(prior);
      s = leaveShop(paid);
      expect(s.workshopMisses?.red).toBe(prior + 1);
    }
    const third = visit(s);
    expect(third.workshopMisses?.red).toBe(2);
    const hit = restockShop(third).state;
    expect([...hit.shop!.relics, ...hit.shop!.engravings].some(x =>
      ['scarlet-seal', 'bloodline', 'crimson-harvest', 'the-red-king', 'pyre'].includes(x.id))).toBe(true);
    expect(hit.workshopMisses?.red).toBeUndefined();
    expect(leaveShop(restockShop(hit).state).workshopMisses?.red).toBeUndefined();
    expect(third.workshopMisses?.red).toBe(2);
  });

  it('resets on an opening offer, caps continued misses and drops a strategy that stopped scoring', () => {
    expect(visit(redBuild(2)).workshopMisses?.red).toBeUndefined();
    const prior = { ...redBuild(3), workshopMisses: { red: 2 } };
    expect(leaveShop(visit(prior)).workshopMisses?.red).toBe(2);
    expect(visit(prior, 1).workshopMisses?.red).toBeUndefined();
    expect(createRun(3).workshopMisses).toBeUndefined();
  });

  it('counts bonus relics and engravings independently and only credits the scoring color of a wax', () => {
    const s = { ...visit(redBuild()), workshopMisses: { red: 2, green: 2, blue: 1 } };
    const shop = { ...s.shop!, relics: [], bonus: [{ id: 'scarlet-seal' as const, sold: false }],
      engravings: [{ id: 'orchard' as const, sold: false }] };
    expect(recordOffers(s, shop)).toEqual({ blue: 1 });
    expect(s.workshopMisses).toEqual({ red: 2, green: 2, blue: 1 });
  });

  it('needs matching play and equipment, including a specific developed formation', () => {
    const s = redBuild();
    const played = { move: 1, inscribed: 1, wild: 1, discard: 1 };
    expect(workshopCommitments(s, played)).toEqual({});
    s.relics = ['the-collectors-eye', 'the-pelican', 'chalk', 'courier', 'twin-crown'];
    expect(workshopCommitments(s)).toEqual({});
    s.roundFormationCounts.double = 1;
    expect(workshopCommitments(s, played)).toEqual({ move: 0, inscribed: 0, wild: 0, discard: 0, double: 0 });
  });

  it('reads an actual discard before its evidence is banked, ignoring purchase history alone', () => {
    const s = redBuild();
    s.relics = ['the-pelican'];
    s.affinity = { banked: { discard: 10 }, pending: {} };
    expect(visit(s).workshopMisses?.discard).toBeUndefined();
    const played = discardStone(s, 0);
    expect(played.discard?.relics).toContain('the-pelican');
    expect(visit(played.state).workshopMisses?.discard).toBe(0);
  });

  it('raises a matching weight once, within the cap, and leaves the other pools alone', () => {
    const shop = visit(redBuild(3));
    const pools = (n: number) => inventoryReport({ ...shop, workshopMisses: { red: n, wild: n, discard: n } }).pools;
    const base = pools(0);
    expect(pools(1)).toEqual(base);
    const lifted = pools(2);
    for (const kind of ['stock', 'stone', 'mastery', 'service'] as const) expect(lifted[kind]).toEqual(base[kind]);
    for (const id of ['the-limners-brush', 'crimson-harvest']) {
      const weight = base.relic.find(x => x.id === id)!.multiplier;
      const changed = lifted.relic.find(x => x.id === id)!.multiplier;
      expect(changed).toBeCloseTo(Math.min(WORKSHOP_CONFIG.cap, weight * 1.5), 1);
    }
    expect(lifted.relic.find(x => x.id === 'blue-moon')).toEqual(base.relic.find(x => x.id === 'blue-moon'));
  });

  it('increases actual matches without changing rarity, stock, bays or random draw count', () => {
    const state = { ...visit(redBuild(81)), round: 4 };
    const counts = [0, 0];
    for (let seed = 1; seed <= 400; seed++) {
      const rng = { state: Math.imul(seed, 2654435761) >>> 0 };
      const draws = [1, 2].map((n, i) => {
        const s = { ...state, workshopMisses: { red: n } };
        const { shop, rng: next } = rollBays(s, rng, null);
        if (recordOffers(s, shop)?.red == null) counts[i]++;
        return { next, bays: shop.bays, stock: shop.stock, tiers: shop.relics.map(x => RELIC_DEFS[x.id].rarity) };
      });
      expect(draws[0]).toEqual(draws[1]);
    }
    expect(counts[1]).toBeGreaterThan(counts[0]);
    expect(counts[1]).toBeLessThan(400);
  });
});
