import { describe, expect, it } from 'vitest';
import { AUSPICE_DEFS, ENGRAVING_DEFS, FORMATION_DEFS, RELIC_DEFS, SERVICE_DEFS, STONE_DEFS, relicPrice } from '../src/game/defs';
import { BOARDS } from '../src/game/boards';
import { AFFLICTION_DEFS, SEAL_DEFS } from '../src/game/challenge';
import { INSTRUMENT_DEFS } from '../src/game/instruments';
import { INTRINSIC_DEFS } from '../src/game/intrinsic';
import { OMEN_DEFS } from '../src/game/omens';
import {
  allStones, chalkTargets, createRun, discardPockets, discardStone, drawChalk, editMeasure, grantEngraving,
  handSize, leaveShop, moveStone, moveTargets, placeStone, pocketOffer, pointNeedle, previewPlace, setTarget,
} from '../src/game/game';
import type { GameState, RelicId } from '../src/game/types';
import { reckon, totalOf } from '../src/reckoning';
import { discardSlip, relicMarks } from '../src/discardview';
import { relicTray, thirtyMarks } from '../src/relictray';
import { asOrdinary, stone } from './helpers';

function run(...relics: RelicId[]): GameState {
  const s = asOrdinary(createRun(81, { challenges: false, keepsakes: false }));
  return { ...s, relics, relicsAcquired: relics, auspices: [], actions: 20, target: 999999, targetExact: '999999',
    hand: s.hand.map(({ id }, i) => stone({ id, color: (['red','blue','green','red'] as const)[i] })) };
}

it('keeps the four Commons and five Uncommons at their existing prices', () => {
  for (const id of ['the-wax-seal','chalk','crossroads','three-pockets'] as const) {
    expect(RELIC_DEFS[id].rarity).toBe('common');
    expect(relicPrice(id)).toBe(5);
  }
  for (const id of ['springboard','needle','understudy','the-collectors-eye','sundial'] as const) {
    expect(RELIC_DEFS[id].rarity).toBe('uncommon');
    expect(relicPrice(id)).toBe(7);
  }
});

it('keeps catalog names distinct even when articles are omitted', () => {
  const seen = new Set<string>();
  for (const catalog of [RELIC_DEFS, ENGRAVING_DEFS, STONE_DEFS, INSTRUMENT_DEFS, INTRINSIC_DEFS,
    SERVICE_DEFS, AUSPICE_DEFS, FORMATION_DEFS, OMEN_DEFS, AFFLICTION_DEFS, SEAL_DEFS, BOARDS]) {
    for (const { name } of Object.values(catalog)) {
      const key = name.toLowerCase().replace(/^(a|an|the) /, '');
      expect(seen.has(key), name).toBe(false);
      seen.add(key);
    }
  }
});

it('deals two extra opening stones even with Satchel, then draws only at normal capacity', () => {
  let s = leaveShop(setTarget(run('the-wax-seal', 'satchel'), 0));
  const capacity = handSize(s);
  expect(s.hand.length).toBe(capacity + 2);
  const before = s.bag.length;
  for (const pos of [0, 4]) s = placeStone(s, 0, pos).state;
  expect(s.hand.length).toBe(capacity);
  expect(s.bag.length).toBe(before);
  expect(placeStone(s, 0, 8).state.bag.length).toBe(before - 1);
});

it('Compass Needle selects one actual stone and preserves the order of the others', () => {
  const s = run('needle');
  const chosen = s.bag.at(-1)!;
  const tray = relicTray(s, { kind: 'needle', page: 0 }, null)!;
  expect(tray.keys.some(c => c.arg === 'next')).toBe(true);
  expect(pointNeedle(s, s.hand[0].id).ok).toBe(false);
  const next = pointNeedle(s, chosen.id).state;
  expect(next.actions).toBe(s.actions);
  expect(next.bag.slice(1)).toEqual(s.bag.slice(0, -1));
  expect(pointNeedle(next, s.bag[0].id).ok).toBe(false);
  expect(discardStone(next, 1).state.hand[1]).toEqual(chosen);
});

describe('Chalk', () => {
  it('waits across actions, forms a wild mill and vanishes without entering the collection', () => {
    const s = run('chalk', 'spirit-lantern');
    const ids = allStones(s).map(stone => stone.id).sort();
    const marked = drawChalk(s, 1).state;
    expect(marked.actions).toBe(s.actions);
    expect(drawChalk(marked, 4).ok).toBe(false);
    expect(moveTargets(marked, 1)).toEqual([]);
    const first = placeStone(marked, 0, 0).state;
    expect(first.board[1]?.chalk).toBe(true);
    const result = placeStone(first, 3, 2);
    expect(result.score).toEqual(previewPlace(first, 3, 2));
    expect(result.score?.mills[0].color).toBe('red');
    expect(result.score?.relics).not.toContain('spirit-lantern');
    expect(result.state.board[1]).toBeNull();
    expect(result.state.completedMills).toEqual([]);
    expect(allStones(result.state).map(stone => stone.id).sort()).toEqual(ids);
  });

  it('respects closed points and can complete both arms of a Double before it vanishes', () => {
    const s = editMeasure(run('chalk','crossroads'), m => ({ ...m, sealed: [3] }));
    for (const pos of [0,2,9,17]) s.board[pos] = stone({ id: 'point' + pos, color: pos > 2 ? 'blue' : 'red' });
    expect(chalkTargets(s)).not.toContain(3);
    expect(drawChalk(s, 0).ok).toBe(false);
    const result = drawChalk(s, 1);
    expect(result.score?.mills.map(m => m.parts.length)).toEqual([4, 3]);
    expect(result.state.board[1]).toBeNull();
    expect(totalOf(reckon(result))).toBe(BigInt(result.score!.exact!));
  });
});

it('stacks additional inscriptions with Echo without recursively triggering them', () => {
  const s = grantEngraving(run('the-collectors-eye'), 1, 'echo');
  s.board[0] = stone({ id: 'a' });
  s.board[2] = stone({ id: 'b' });
  s.hand[0] = { ...s.hand[0], type: 'golden', enhancements: ['golden','ruby','onyx'] };
  const hits = (g: GameState) => previewPlace(g, 0, 1)!.mills[0].parts.filter(p => p.position === 1);
  expect(hits(s)).toHaveLength(5); // Four inscriptions, including both Gilded cuts, and Echo.
  expect(hits(editMeasure(s, m => ({ ...m, omens: ['extinguished'] })))).toHaveLength(1);
  expect(hits(editMeasure(s, m => ({ ...m, omens: ['erasure'] })))).toHaveLength(2);
});

it('allows a second jump normally but only one under The Closed Eye', () => {
  const s = run('springboard');
  s.board[0] = stone({ id: 'a' });
  s.board[1] = stone({ id: 'b' });
  const closed = editMeasure(s, m => ({ ...m, omens: ['closed-eye'] }));
  expect(moveTargets(moveStone(s, 0, 2).state, 2)).toContain(0);
  expect(moveTargets(moveStone(closed, 0, 2).state, 2)).not.toContain(0);
});

it('teaches swaps without replacing a stone’s nature and forgets them next Measure', () => {
  const s = run('understudy');
  s.board[0] = stone({ id: 'a', intrinsic: 'trickster' });
  s.board[1] = stone({ id: 'b', intrinsic: 'gold' });
  s.board[7] = stone({ id: 'c' });
  const first = moveStone(s, 0, 1).state;
  const second = moveStone(first, 0, 7).state;
  expect(second.board[7]?.intrinsic).toBe('gold');
  expect(second.memory.understudies).toEqual(['b','c']);
  expect(leaveShop(setTarget(second, 0)).memory.understudies).toBeUndefined();
});

it('offers the Prismatic slot in Three Pockets and previews a complete set', () => {
  const state = run('three-pockets');
  state.hand[2].color = 'prismatic';
  const tray = (slots: number[]) => relicTray(state, { kind: 'pockets', slots, picks: [] }, null);
  expect(tray([0, 1])?.choices.find(c => c.arg === 'slot:2')?.label).toContain('prismatic');
  expect(tray([0, 1, 2])?.choices.find(c => c.arg === 'confirm')?.note).toBe('-1 action');
  expect(discardPockets(state, [0, 1, 2]).ok).toBe(true);
});

it('Three Pockets resolves each choice, including last-action refunds, before ending the Measure', () => {
  const s = run('three-pockets','the-curator','the-kaleidoscope','the-censer','the-inkwell','the-pelican');
  s.actions = 1;
  expect(discardPockets({ ...s, bag: s.bag.slice(0,2) }, [0,1,2]).ok).toBe(false);
  expect(pocketOffer(s,[1])).toEqual(s.bag.slice(2,4));
  const result = discardPockets(s, [0,1,2], [1,0,1]);
  expect(result.state.actions).toBe(5);
  expect(result.state.phase).toBe('playing');
  expect(result.state.memory.censer).toBe(30 + 3 * 60);
  expect(result.state.memory.actionNumber).toBe(1);
  expect(result.state.hand.slice(0,3).map(stone => stone.id)).toEqual([1,2,5].map(i => s.bag[i].id));
  expect(result.state.hand.at(-1)?.baseValue).toBe(20);
  expect(reckon(result).filter(b => b.kind === 'growth')).toHaveLength(4);
  expect(allStones(result.state)).toHaveLength(allStones(s).length);
});

it('counts the Watch refund once in a Three Pockets forecast, including stacked copies', () => {
  const state = run('three-pockets', 'unwound-watch', 'unwound-watch');
  state.memory.quietActions = 2;
  const slots = [0, 1, 2];
  const tray = relicTray(state, { kind: 'pockets', slots, picks: [] }, null);
  const result = discardPockets(state, slots);
  expect(result.state.actions - state.actions).toBe(1);
  expect(tray?.choices.find(c => c.arg === 'confirm')?.note).toBe('+1 action');
});

it('keeps the discard forecast open when Undertow has a legal slide after the last paid action', () => {
  const state = run('the-undertow');
  state.actions = 1;
  state.board[0] = stone({ id: 'on-board' });
  state.memory.freeSlides = 1;
  expect(discardStone(state, 0).state.phase).toBe('playing');
  expect(discardSlip(state, 0)?.lines.some(line => line.text.includes('Measure ends'))).toBe(false);
});

it('reports the full stack on relic counters and line history', () => {
  const state = run('the-ninth-bell', 'the-ninth-bell', 'blue-moon', 'blue-moon',
    'the-palimpsest', 'the-palimpsest', 'the-chromatic-testament', 'the-chromatic-testament');
  state.memory.testament = ['red', 'blue'];
  state.lineColors = [['red', 'green'], ['red', 'green', 'blue']];
  const rack = relicMarks(state);
  expect(rack['the-ninth-bell']?.note).toContain('×16');
  expect(rack['blue-moon']?.note).toContain('2 actions');
  const tray = thirtyMarks(state);
  expect(tray['the-chromatic-testament']?.note).toContain('×9');
  expect(tray['the-palimpsest']?.figure).toBe('×16');
  expect(tray['the-palimpsest']?.note).toContain('×4');
});

it('Sundial previews an exact payout after three actions and spends Closed Eye only on payout', () => {
  const s = editMeasure(run('sundial'), m => ({ ...m, omens: ['closed-eye'] }));
  s.board[0] = stone({ id:'a' });
  s.board[2] = stone({ id:'b' });
  const first = placeStone(s, 0, 1);
  let next = discardStone(discardStone(first.state, 0).state, 0).state;
  expect(thirtyMarks(next).sundial?.figure).toBe('1');
  const tick = placeStone(next, 1, 5);
  expect(tick.score).toEqual(previewPlace(next, 1, 5));
  expect(tick.score!.exact).toBe(first.score!.mills[0].exact);
  expect(tick.state.memory.relicsSpent).toContain('sundial');
  next = discardStone(discardStone(tick.state, 0).state, 0).state;
  expect(discardStone(next, 0).score?.points).toBe(0);
});
