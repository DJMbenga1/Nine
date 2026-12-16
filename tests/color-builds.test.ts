import { describe, expect, it } from 'vitest';
import { RELIC_DEFS, relicPrice } from '../src/game/defs';
import {
  allStones, buyRelic, createRun, editMeasure, grantEngraving, leaveShop, moveStone, moveTargets,
  placeStone, previewMove, previewPlace, restartRound, restockShop, setTarget,
} from '../src/game/game';
import type { Color, GameState, RelicId } from '../src/game/types';
import { relicMarks } from '../src/discardview';
import { reckon } from '../src/reckoning';
import { relicTray } from '../src/relictray';
import { asOrdinary, stone } from './helpers';

function line(color: Color, relics: RelicId[], positions = [0, 2]): GameState {
  const s = setTarget(asOrdinary(createRun(81, { challenges: false, keepsakes: false })), 999999);
  s.auspices = [];
  s.relics = relics;
  s.hand = s.hand.map(({ id }) => stone({ id, color }));
  for (const pos of positions) s.board[pos] = stone({ id: 'p' + pos, color });
  return s;
}
const double = [0, 2, 9, 17];

it('supports every color at the same rarities', () => {
  const families: RelicId[][] = [
    ['crimson-harvest', 'scarlet-seal', 'bloodline', 'the-red-king'],
    ['blue-moon', 'indigo-seal', 'the-undertow', 'the-blue-hour'],
    ['emerald-ledger', 'jade-seal', 'the-golden-bough', 'the-merchant-king'],
  ];
  for (const ids of families) {
    expect(ids.map(id => RELIC_DEFS[id].rarity)).toEqual(['common', 'common', 'uncommon', 'legendary']);
  }
  expect(relicPrice('blue-moon')).toBe(5);
});

describe('red', () => {
  it('grows only red stones left in hand, once per direct mill, before drawing', () => {
    const s = line('red', ['bloodline'], double);
    s.hand[2].color = 'blue';
    s.bag[0].color = 'red';
    const result = placeStone(s, 0, 1);
    expect(result.score).toEqual(previewPlace(s, 0, 1));
    expect(result.state.hand.map(x => x.baseValue).slice(0, 3)).toEqual([10, 20, 10]);
    expect(result.state.board[1]?.baseValue).toBe(10);
    const growth = reckon(result).find(beat => beat.kind === 'growth');
    expect(growth?.stones[0]).toMatchObject({ stoneId: s.hand[1].id, slot: 1, before: 10, after: 20 });
    const next = leaveShop(setTarget(result.state, 0));
    expect(allStones(next).find(x => x.id === s.hand[1].id)?.baseValue).toBe(20);
  });

  it('crowns only the first red mill, even if two score together', () => {
    const s = line('red', ['the-red-king'], double);
    s.board[0]!.baseValue = 80;
    const first = placeStone(s, 0, 1).state;
    expect([0, 1, 2, 9, 17].map(p => first.board[p]?.baseValue)).toEqual([80, 80, 80, 10, 10]);
    expect(relicMarks(first)['the-red-king']?.state).toBe('spent');
    const again = placeStone({ ...s, memory: first.memory }, 0, 1);
    expect(again.state.board[1]?.baseValue).toBe(10);
  });

  it('crowns all three stones before the Forge collects the new values', () => {
    const s = grantEngraving(line('red', ['the-red-king']), 1, 'forge');
    s.board[0]!.baseValue = 40;
    const result = placeStone(s, 0, 1);
    expect(result.score).toEqual(previewPlace(s, 0, 1));
    expect(result.score?.points).toBe(60);
    expect(result.state.board.slice(0, 3).map(x => x?.baseValue)).toEqual([1, 118, 1]);
  });

  it('adds only discarded red base values per Pyre, before mill multipliers', () => {
    const s = grantEngraving(line('red', ['opening-move']), 1, 'pyre');
    s.discard = [stone({ id: 'a', baseValue: 42 }), stone({ id: 'b', color: 'green' }), stone({ id: 'c' })];
    const preview = previewPlace(s, 0, 1)!;
    expect(preview.mills[0].flats).toContainEqual({ label: 'The Pyre', amount: 52 });
    expect(preview.points - previewPlace({ ...s, discard: [] }, 0, 1)!.points).toBe(156);
    const muted = editMeasure(s, m => ({ ...m, omens: ['unwritten'] }));
    expect(previewPlace(muted, 0, 1)!.mills[0].hits).toEqual([]);
  });
});

describe('blue', () => {
  it('banks one free slide per line, even on the last action, without charging the clock or paying twice', () => {
    const s = line('blue', ['the-undertow'], double);
    s.actions = 1;
    const first = placeStone(s, 0, 1);
    expect(first.state.phase).toBe('playing');
    expect(first.state.actions).toBe(0);
    expect(first.state.memory.freeSlides).toBe(2);
    expect(relicTray(first.state, null, null)?.prompt).toContain('2 free slides');
    expect(placeStone(first.state, 0, 6).ok).toBe(false);
    const move = moveStone(first.state, 2, 3);
    expect(move.score).toEqual(previewMove(first.state, 2, 3));
    expect(move.state.memory.freeSlides).toBe(1);
    expect(move.state.memory.actionNumber).toBe(first.state.memory.actionNumber);
    const back = moveStone(move.state, 3, 2);
    expect(back.score?.mills).toHaveLength(1);
    expect(back.state.memory.freeSlides).toBe(0);
    expect(back.state.phase).toBe('defeat');
  });

  it('restores opening actions only once and stacks with Blue Moon', () => {
    const s = line('blue', ['the-blue-hour', 'blue-moon'], double);
    s.actions = 1;
    s.memory.colorsScored = { blue: 1 };
    const first = placeStone(s, 0, 1).state;
    expect(first.actions).toBe(s.openingActions + 1);
    const second = placeStone({ ...s, actions: 4, memory: first.memory }, 0, 1);
    expect(second.state.actions).toBe(3);
    const mixed = line('blue', ['the-blue-hour'], double);
    mixed.hand[0].color = 'prismatic';
    mixed.board[9]!.color = mixed.board[17]!.color = 'red';
    expect(placeStone(mixed, 0, 1).state.actions).toBe(mixed.actions - 1);
  });

  it('swaps at range only from a blue Whirlpool and charges an action even with a free slide', () => {
    const s = grantEngraving(line('blue', ['the-undertow'], [1, 18]), 1, 'whirlpool');
    s.board[18]!.color = 'red';
    s.memory.freeSlides = 1;
    const swap = moveStone(s, 1, 18);
    expect(swap.ok).toBe(true);
    expect(swap.state.board[1]?.id).toBe('p18');
    expect(swap.state.actions).toBe(s.actions - 1);
    expect(swap.state.memory.freeSlides).toBe(1);
    expect(moveTargets(swap.state, 1)).not.toContain(18);
    expect(moveTargets(s, 18)).not.toContain(1);
    expect(moveStone({ ...s, actions: 0 }, 1, 18).ok).toBe(false);
    expect(moveStone(editMeasure(s, m => ({ ...m, dormant: [1] })), 1, 18).ok).toBe(false);
    expect(moveStone(editMeasure(s, m => ({ ...m, bound: [18] })), 1, 18).ok).toBe(false);
  });

  it('still spends a one-use crossing on a free slide', () => {
    const s = line('blue', ['the-undertow', 'ferryman']);
    const first = placeStone(s, 0, 1).state;
    const free = moveStone(first, 1, 18).state;
    expect(free.actions).toBe(first.actions);
    expect(free.memory.crossingSpent).toBe(true);
    expect(moveTargets(free, 18)).not.toContain(1);
  });

  it('lets a player who chose to continue use the last free slide after reaching the target', () => {
    const s = line('blue', ['the-undertow']);
    const first = placeStone(setTarget({ ...s, actions: 1, holdRound: true }, 10), 0, 1).state;
    expect(first.phase).toBe('playing');
    expect(moveStone(first, 2, 3).state.phase).toBe('shop');
  });

  it('respects the Closed Eye after granting a slide', () => {
    const s = editMeasure(line('blue', ['the-undertow']), m => ({ ...m, omens: ['closed-eye'] }));
    const first = placeStone(s, 0, 1).state;
    expect(first.memory.relicsSpent).toContain('the-undertow');
    expect(moveStone(first, 2, 3).state.actions).toBe(first.actions);
  });
});

describe('green', () => {
  it('pays the Orchard once per point, counts each green line for the other, and ignores ghosts', () => {
    const s = grantEngraving(line('green', ['the-golden-bough', 'emerald-ledger'], double), 1, 'orchard');
    s.board[6] = stone({ id: 'ghost', color: 'green', spectral: true });
    const first = placeStone(s, 0, 1);
    expect(first.score).toEqual(previewPlace(s, 0, 1));
    expect(first.state.money - s.money).toBe(5 + 2 + 2);
    const away = moveStone(first.state, 2, 3).state;
    const back = moveStone(away, 3, 2);
    expect(back.state.money - away.money).toBe(2);
    expect(leaveShop(setTarget(back.state, 0)).memory.orchards).toBeUndefined();
  });

  it('counts purchases including the King itself, excludes restocks, and resets on the next visit', () => {
    const s = setTarget({ ...line('green', []), money: 100 }, 0);
    s.shop!.relics = [{ id: 'the-merchant-king', sold: false }];
    const paid = buyRelic(s, 0).state;
    const rerolled = restockShop(restockShop(paid).state).state;
    const next = leaveShop(rerolled);
    expect(next.memory.lastSpent).toBe(relicPrice('the-merchant-king'));
    expect(restartRound(next).memory.lastSpent).toBe(next.memory.lastSpent);
    expect(leaveShop(setTarget(next, 0)).memory.lastSpent).toBe(0);
  });

  it('multiplies green mills for every whole $5, without affecting the other colors', () => {
    for (const color of ['red', 'green', 'blue'] as const) {
      const s = line(color, ['the-merchant-king']);
      const plain = previewPlace(s, 0, 1)!.points;
      s.memory.lastSpent = 19;
      expect(previewPlace(s, 0, 1)!.points).toBe(plain * (color === 'green' ? 4 : 1));
    }
  });
});
