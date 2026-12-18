import { describe, expect, it } from 'vitest';
import { allStones, createRun, restockShop } from '../src/game/game';
import type { GameState } from '../src/game/types';
import { openInventory, rollBays } from '../src/game/workshop';
import { asOrdinary } from './helpers';

function displays(state: GameState) {
  const opening = openInventory(state);
  const free = restockShop({ ...state, ...opening, phase: 'shop' });
  const paid = restockShop(free.state);
  if (!free.ok || !paid.ok) throw Error('Both restocks should be available');
  return [opening, free.state, paid.state].map(({ rng, shop }) => ({ rng, shop }));
}

describe('the same Workshop draw on every display', () => {
  it('ignores colors, natures, scoring history and old saved hints on opening, bonus, free and paid draws', () => {
    const base = asOrdinary(createRun(52, { keepsakes: false }));
    const plain: GameState = {
      ...base, round: 6, money: 50, relics: ['the-collector'],
      challenge: { ...base.challenge, extraRelics: 1 },
      mastery: { ...base.mastery, double: 4, restoration: 4 },
    };
    // Match current stacks and both available breakthroughs while varying acquisition history.
    const focused = {
      ...structuredClone(plain),
      relicsAcquired: ['crossroads', 'the-collector'] as GameState['relicsAcquired'],
      formationCounts: { ...plain.formationCounts, double: 80 },
      affinity: { banked: { double: 80, red: 50, shared: 30 }, pending: { double: 10 } },
      memory: { ...base.memory, workshopHints: ['reflection'], colorsScored: { red: 8 } },
      workshopMisses: { double: 2, red: 2 }, breakthroughMisses: 3,
    };
    allStones(focused).forEach(stone => { stone.color = 'red'; stone.intrinsic = 'ruby'; });
    const breakthroughs = new Set<string>();
    for (let seed = 1; seed <= 128; seed++) {
      const rng = { state: Math.imul(seed, 2654435761) >>> 0 };
      const actual = displays({ ...focused, rng });
      expect(actual).toEqual(displays({ ...plain, rng }));
      for (const { shop } of actual) {
        for (const offer of shop!.mastery) if (offer.type === 'breakthrough') breakthroughs.add(offer.id);
      }
    }
    expect(breakthroughs).toEqual(new Set(['double', 'restoration']));
  });

  it('uses the same odds for the first display and every restock given the same random numbers', () => {
    const base = createRun(7, { keepsakes: false });
    base.relics = ['opening-move', 'opening-move'];
    base.hand[0].type = 'crown';
    base.engravings[0] = ['royal', 'royal'];
    const state = { ...base, round: 7, mastery: { ...base.mastery, double: 5 },
      affinity: { banked: { double: 100 }, pending: {} } };
    // A distinct previous case with no purchases, bonus reservations or identical-case redraws.
    const previous = { ...openInventory(state).shop, bays: [] };
    for (let seed = 1; seed <= 100; seed++) {
      const rng = { state: seed * 7919 };
      const first = rollBays(state, rng, null);
      for (const restocks of [0, 1, 4]) {
        const next = rollBays(state, rng, { ...previous, visit: { ...previous.visit!, restocks } });
        expect(next.rng).toEqual(first.rng);
        expect({ ...next.shop, visit: first.shop.visit }).toEqual(first.shop);
      }
    }
  });
});
