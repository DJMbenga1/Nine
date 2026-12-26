import { describe, expect, it } from 'vitest';
import { RELIC_DEFS, relicPrice } from '../src/game/defs';
import {
  allStones, buyRelic, createRun, editMeasure, grantEngraving, leaveShop, moveStone, moveTargets,
  declineWhirlpool, discardStone, pullStone, previewPull, placeStone, previewMove, previewPlace, restartRound, restockShop, setTarget,
} from '../src/game/game';
import type { Color, GameState, RelicId } from '../src/game/types';
import { discardSlip, relicMarks } from '../src/discardview';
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

describe('The Mint', () => {
  it('pays once for a single-color Double Mill and resets after the Workshop', () => {
    const s = line('red', ['the-mint'], double);
    const preview = previewPlace(s, 0, 1);
    expect(s.memory.mint).toEqual([]);
    const first = placeStone(s, 0, 1);
    expect(first.score).toEqual(preview);
    expect(first.score?.mills).toHaveLength(2);
    expect(first.state.money).toBe(s.money + 2);
    expect(first.state.memory.mint).toEqual(['red']);
    const next = leaveShop(setTarget(first.state, 0));
    expect(next.memory.mint).toEqual([]);
    for (const pos of [0, 2]) next.board[pos] = stone({ id: 'next' + pos });
    next.hand[0] = stone({ id: next.hand[0].id });
    expect(placeStone(next, 0, 1).state.money).toBe(next.money + 2);
  });

  it('spends its Closed Eye activation on the first color', () => {
    const s = editMeasure(line('red', ['the-mint']), m => ({ ...m, omens: ['closed-eye'] }));
    for (const pos of [8, 10]) s.board[pos] = stone({ id: 'blue' + pos, color: 'blue' });
    s.hand[1].color = 'blue';
    const first = placeStone(s, 0, 1).state;
    expect(first.money).toBe(s.money + 2);
    expect(first.memory.relicsSpent).toContain('the-mint');
    const second = placeStone(first, first.hand.findIndex(s => s.color === 'blue'), 9);
    expect(second.score?.mills[0].color).toBe('blue');
    expect(second.state.money).toBe(first.money);
    expect(second.state.memory.mint).toEqual(['red']);
  });
});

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

describe('The Censer', () => {
  it('stores each discard at its original value plus 60 and pays only the first direct mill before multipliers', () => {
    const s = line('red', ['the-censer', 'opening-move'], double);
    s.hand[1].color = 'blue';
    s.hand[1].baseValue = 17;
    s.hand[2].baseValue = 41;
    const a = discardStone(s, 1).state;
    const b = discardStone(a, 2).state;
    expect(relicMarks(b)['the-censer']?.figure).toBe('+178');
    const before = placeStone({ ...b, relics: ['opening-move'] }, 0, 1);
    const first = placeStone(b, 0, 1);
    expect(first.score).toEqual(previewPlace(b, 0, 1));
    expect(first.score!.mills[1].total).toBe(before.score!.mills[1].total);
    expect(first.score!.mills[0].flats).toContainEqual({ label: 'The Censer', amount: 178, relic: 'the-censer' });
    expect(first.score!.points - before.score!.points).toBe(178 * first.score!.mills[0].factor);
    expect(first.state.memory.censer).toBe(0);
    const away = moveStone(first.state, 2, 3).state;
    expect(moveStone(away, 3, 2).score?.relics).not.toContain('the-censer');
    expect(leaveShop(setTarget(b, 0)).memory.censer).toBeUndefined();
  });

  it('adds 60 per new discard and applies each copy once to the bank shown in the forecast', () => {
    const s = line('red', ['the-censer', 'the-censer']);
    s.memory.censer = 17;
    expect(discardSlip(s, 1)?.lines.find(l => l.relic === 'the-censer')?.text).toContain('+34 → +174');
    const banked = discardStone(s, 1).state;
    expect(banked.memory.censer).toBe(87);
    expect(relicMarks(banked)['the-censer']?.figure).toBe('+174');
    expect(placeStone(banked, 0, 1).score?.points).toBe(30 + 174);
  });

  it('shows the bank in forecasts and spends a Closed Eye activation only on payout', () => {
    const s = editMeasure(line('red', ['the-censer']), m => ({ ...m, omens: ['closed-eye'] }));
    const a = discardStone(s, 1).state;
    expect(discardSlip(a, 2)?.lines.find(l => l.relic === 'the-censer')?.text).toContain('+70 → +140');
    const b = discardStone(a, 2).state;
    expect(b.memory.censer).toBe(140);
    expect(b.memory.relicsSpent ?? []).not.toContain('the-censer');
    const c = placeStone(b, 0, 1);
    expect(c.score?.points).toBe(170);
    expect(c.state.memory.relicsSpent).toContain('the-censer');
    expect(discardStone(c.state, 0).state.memory.censer).toBe(0);
  });

  it('survives a Phoenix reshuffle, a non-scoring move and a preview', () => {
    const s = line('red', ['the-censer', 'the-phoenix']);
    s.bag = s.bag.slice(0, 1);
    s.hand[2].baseValue = 47;
    const a = discardStone(s, 2).state;
    expect(a.discard).toEqual([]);
    const b = placeStone(a, 1, 20).state;
    expect(previewPlace(b, 0, 1)?.relics).toContain('the-censer');
    expect(b.memory.censer).toBe(107);
    expect(placeStone(b, 0, 1).score?.points).toBe(137);
  });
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

  it('lets Bloodline grow a held Prismatic and The Pyre accept it without recoloring it', () => {
    const s = grantEngraving(line('red', ['bloodline']), 1, 'pyre');
    s.hand[1].color = 'prismatic';
    const result = placeStone(s, 0, 1);
    const held = result.state.hand.find(stone => stone.id === s.hand[1].id);
    expect(held).toMatchObject({ color: 'prismatic', baseValue: s.hand[1].baseValue + 5 });
    expect(result.pyre).toBeDefined();
    const offer = result.pyre!;
    expect(offer.sacrifice(offer.lines[0].millId, s.hand[1].id).ok).toBe(true);
  });

  it('offers only unplayed red stones, scores before drawing, and returns the offering next Measure', () => {
    const s = grantEngraving(line('red', ['yardstick', 'bloodline', 'the-censer']), 1, 'pyre');
    s.hand[1].baseValue = 60;
    s.hand[2].color = 'green';
    s.bag[0].baseValue = 100;
    const ids = (state: GameState) => allStones(state).map(x => x.id).sort();
    const initial = ids(s);
    const plain = placeStone(s, 0, 1);
    expect(plain.score).toEqual(previewPlace(s, 0, 1));
    expect(plain.score?.points).toBe(330);
    const offer = plain.pyre!;
    const mill = offer.lines[0].millId;
    for (const invalid of [s.hand[0], s.hand[2], s.bag[0]]) expect(offer.sacrifice(mill, invalid.id).ok).toBe(false);
    expect(offer.sacrifice(999, s.hand[1].id).ok).toBe(false);
    const paid = offer.sacrifice(mill, s.hand[1].id);
    expect(paid.score?.points).toBe(450); // Yardstick drops from 80 to 20 before ×9.
    expect(paid.pyre).toBeUndefined();
    expect(paid.state.ashes).toEqual([s.hand[1]]);
    expect(paid.state.hand).toHaveLength(s.hand.length);
    expect(paid.state.discard).toEqual([]);
    expect(paid.state.memory.censer).toBeUndefined();
    expect(paid.state.actions).toBe(s.actions - 1);
    expect(plain.state.ashes).toEqual([]);
    expect(ids(paid.state)).toEqual(initial);
    const next = leaveShop(setTarget(paid.state, 0));
    expect(next.ashes).toEqual([]);
    expect(ids(next)).toEqual(initial);
    expect(placeStone(editMeasure(s, m => ({ ...m, omens: ['unwritten'] })), 0, 1).pyre).toBeUndefined();
    expect(placeStone({ ...s, hand: s.hand.slice(0, 1) }, 0, 1).pyre).toBeUndefined();
  });

  it('refills a Pyre offering before the single Circlet draw, even when comparing several choices', () => {
    const s = grantEngraving(line('red', ['the-circlet'], [0, 1, 2, 4, 5]), 6, 'pyre');
    s.completedMills = [0];
    s.bag = (['green', 'blue', 'red', 'red'] as const).map((color, i) => stone({ id: 'bag' + i, color }));
    const plain = placeStone(s, 0, 6);
    expect(plain.circlet?.drawn).toBe(true);
    const offer = plain.pyre!;
    const choose = (slot: number) => offer.sacrifice(offer.lines[0].millId, s.hand[slot].id);
    for (const slot of [1, 2, 1]) {
      const paid = choose(slot);
      const hand = s.hand.slice();
      hand[0] = s.bag[0];
      hand[slot] = s.bag[1];
      expect(paid.state.hand).toEqual([...hand, s.bag[2]]);
      expect(paid.state.bag).toEqual([s.bag[3]]);
      expect(paid.state.ashes).toEqual([s.hand[slot]]);
      expect(paid.circlet).toEqual({ color: 'red', drawn: true });
    }
    expect(plain.state.bag).toEqual([s.bag[1], s.bag[3]]);
  });

  it('counts active Pyres across a line for one offering and ignores dormant cuts', () => {
    const s = line('red', []);
    s.engravings[0] = ['pyre'];
    s.engravings[1] = ['pyre', 'pyre'];
    for (const [dormant, factor] of [[[], 27], [[0], 9], [[1], 3]] as [number[], number][]) {
      const game = editMeasure(s, measure => ({ ...measure, dormant }));
      const plain = placeStone(game, 0, 1);
      const offer = plain.pyre!;
      const paid = offer.sacrifice(offer.lines[0].millId, s.hand[1].id);
      expect(offer.lines[0].factor).toBe(String(factor));
      expect(paid.score?.points).toBe(plain.score!.points * factor);
      expect(paid.state.ashes).toHaveLength(1);
      expect(paid.pyre).toBeUndefined();
    }
  });

  it('takes a separate Pyre offering for each line of a Double, even on the last action', () => {
    const s = grantEngraving(line('red', [], double), 1, 'pyre');
    s.actions = 1;
    s.target = 1200;
    s.targetExact = '1200';
    const first = placeStone(s, 0, 1);
    expect(first.state.phase).toBe('defeat');
    const [a, b] = first.pyre!.lines;
    const second = first.pyre!.sacrifice(b.millId, s.hand[1].id);
    expect(second.pyre!.lines).toEqual([a]);
    expect(second.pyre!.sacrifice(a.millId, s.hand[1].id).ok).toBe(false);
    expect(second.score?.mills.map(m => m.multipliers.find(x => x.label === 'The Pyre')?.factor)).toEqual([3, 9]);
    const third = second.pyre!.sacrifice(a.millId, s.hand[2].id);
    expect(third.score!.points).toBe(first.score!.points * 3);
    expect(third.state.phase).toBe('shop');
    expect(third.pyre).toBeUndefined();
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

  it('pulls from any distance after scoring without a swap, Trickster triggers or recursive pulls', () => {
    const s = grantEngraving(line('blue', ['understudy', 'sleight-of-hand'], [0, 1, 2, 3, 4, 18]), 1, 'whirlpool');
    // Slide 1 to 9, scoring at 9. Pull 18 to 1 to complete the red line.
    s.board[0]!.color = s.board[2]!.color = s.board[18]!.color = 'red';
    s.board[8] = stone({ id: 'p8', color: 'blue' });
    s.board[10] = stone({ id: 'p10', color: 'blue' });
    expect(moveTargets(s, 1)).not.toContain(18);
    expect(moveStone(s, 1, 18).ok).toBe(false);
    const slide = moveStone(s, 1, 9);
    expect(slide.score?.mills).toHaveLength(1);
    expect(slide.state.actions).toBe(s.actions - 1);
    const next = slide.state;
    expect(next.memory.magnet?.from).toContain(18);
    expect(pullStone(next, 9).ok).toBe(false);
    expect(relicTray(next, null, null)?.prompt).toContain('Whirlpool');
    const pull = pullStone(next, 18);
    expect(pull.score).toEqual(previewPull(next, 18));
    expect(pull.score?.mills[0].factor).toBe(3);
    expect(slide.score?.mills[0].factor).toBe(1);
    expect(pull.score?.mills[0].flats.some(f => f.relic === 'sleight-of-hand')).toBe(false);
    expect(pull.state.actions).toBe(next.actions);
    expect(pull.state.memory.understudies).toBeFalsy();
    expect(pull.state.memory.magnet).toBeNull();
    expect(pull.state.board[1]?.id).toBe('p18');
    expect(pull.state.board[18]).toBeNull();
  });

  it('does not replace genuine Trickster swaps or grant swaps when the nature is silenced', () => {
    const s = grantEngraving(line('blue', ['understudy', 'sleight-of-hand'], [0, 1, 2, 9]), 1, 'whirlpool');
    s.board[1]!.intrinsic = 'trickster';
    s.board[0]!.color = s.board[2]!.color = s.board[9]!.color = 'red';
    const swap = moveStone(s, 1, 9);
    expect(swap.score).toEqual(previewMove(s, 1, 9));
    expect(swap.score!.points).toBe(90);
    expect(swap.state.actions).toBe(s.actions - 1);
    expect(swap.state.memory.magnet).toBeFalsy();
    expect(moveStone(editMeasure(s, m => ({ ...m, omens: ['pale-stone'], pale: 'trickster' })), 1, 9).ok).toBe(false);
  });

  it('lets a last-action pull save the Measure', () => {
    const s = grantEngraving(line('red', [], [0, 1, 2, 18]), 1, 'whirlpool');
    s.actions = 1;
    s.board[1]!.color = 'blue';
    const moved = moveStone(setTarget(s, 30), 1, 9).state;
    expect(moved.actions).toBe(0);
    expect(moved.phase).toBe('playing');
    expect(pullStone(moved, 18).state.phase).toBe('shop');
  });

  it('respects bindings, suppression and color, and offers a last free pull on an Undertow slide', () => {
    const s = grantEngraving(line('blue', ['the-undertow'], [1, 18]), 1, 'whirlpool');
    s.actions = 0;
    s.memory.freeSlides = 1;
    const slide = (state: GameState) => moveStone(state, 1, 2).state;
    const moved = slide(s);
    expect(moved.phase).toBe('playing');
    expect(moved.memory.freeSlides).toBe(0);
    expect(declineWhirlpool(moved).phase).toBe('defeat');
    expect(pullStone(moved, 18).state.phase).toBe('defeat');
    expect(slide(editMeasure(s, m => ({ ...m, bound: [18] }))).phase).toBe('defeat');
    expect(slide(editMeasure(s, m => ({ ...m, dormant: [1] }))).phase).toBe('defeat');
    expect(slide(editMeasure(s, m => ({ ...m, omens: ['unwritten'] }))).phase).toBe('defeat');
    s.board[1]!.color = 'red';
    expect(slide(s).phase).toBe('defeat');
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
  it('pays a flat $3 regardless of previous green lines and grows all three stones', () => {
    const s = grantEngraving(line('green', [], [0, 2, 4, 6, 8, 9]), 1, 'orchard');
    s.board[6]!.color = s.board[4]!.color = s.hand[1].color = 'red';
    const red = placeStone(s, 1, 5);
    expect(red.score?.mills[0].color).toBe('red');
    const a = red.state;
    expect(red.score?.orchardGains).toBeUndefined();
    const b = placeStone(a, 0, 10).state;
    const c = placeStone(b, 2, 1);
    expect(c.state.money - b.money).toBe(3);
    expect(c.state.board.slice(0, 3).map(x => x?.baseValue)).toEqual([25, 25, 25]);
  });

  it('tracks Orchard cash by point, keeps stacked growth and resets after the Workshop', () => {
    const s = line('green', []);
    s.engravings[0] = ['orchard', 'orchard'];
    s.engravings[1] = ['orchard'];
    const preview = previewPlace(s, 0, 1);
    expect(s.memory.orchardPaid).toBeUndefined();
    const first = placeStone(s, 0, 1);
    expect(first.score).toEqual(preview);
    expect(first.state.money - s.money).toBe(6);
    expect(first.state.board[0]?.baseValue).toBe(55);
    expect(first.state.memory.orchardPaid).toEqual([0, 1]);
    expect(leaveShop(setTarget(first.state, 0)).memory.orchardPaid).toBeUndefined();
  });

  it('pays once at a shared Orchard but grows on both arms and restorations', () => {
    const s = grantEngraving(line('green', ['the-golden-bough', 'emerald-ledger'], double), 1, 'orchard');
    s.board[6] = stone({ id: 'ghost', color: 'green', spectral: true });
    const first = placeStone(s, 0, 1);
    expect(first.score).toEqual(previewPlace(s, 0, 1));
    expect(first.state.money - s.money).toBe(3 + 2 + 2);
    expect(first.state.board[1]?.baseValue).toBe(40);
    const away = moveStone(first.state, 2, 3).state;
    const back = moveStone(away, 3, 2);
    expect(back.state.money - away.money).toBe(2);
    expect(back.state.board[1]?.baseValue).toBe(55);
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
