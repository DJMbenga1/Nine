import { expect, it } from 'vitest';
import {
  allStones, createRun, discardStone, editMeasure, grantEngraving, leaveShop, moveStone,
  placeStone, previewDiscard, previewPlace, reverseStones, setTarget,
} from '../src/game/game';
import { discardSlip } from '../src/discardview';
import { reckon } from '../src/reckoning';
import { asOrdinary, stone } from './helpers';

function opening() {
  const state = asOrdinary(createRun(17, { keepsakes: false, challenges: false }));
  state.auspices = [];
  state.hand = state.hand.map(s => stone({ id: s.id }));
  return setTarget(state, 99999);
}

it('grows Amber once per clock action, including placement, a quiet move and a free discard', () => {
  const state = opening();
  state.relics = ['the-wastebasket'];
  state.hand[0].type = 'amber';
  const id = state.hand[0].id;
  const placed = placeStone(state, 0, 0);
  expect(placed.score).toEqual(previewPlace(state, 0, 0));
  expect(placed.state.board[0]?.baseValue).toBe(12);
  expect(state.hand[0].baseValue).toBe(10);
  const moved = moveStone(placed.state, 0, 1);
  expect(moved.state.board[1]?.baseValue).toBe(14);
  expect(discardSlip(moved.state, 0)?.lines).toContainEqual({ text: 'Amber · 1 stone gains 2 base value', tone: 'growth' });
  const discarded = discardStone(moved.state, 0);
  expect(discarded).toEqual(previewDiscard(moved.state, 0));
  expect(discarded.state.actions).toBe(moved.state.actions);
  expect(discarded.state.board[1]?.baseValue).toBe(16);
  expect(reckon(discarded)).toContainEqual(expect.objectContaining({
    kind: 'growth', stones: [expect.objectContaining({ stoneId: id, before: 14, after: 16 })],
  }));
  const next = leaveShop(setTarget(discarded.state, 0));
  expect(allStones(next).find(s => s.id === id)?.baseValue).toBe(16);
});

it('keeps Amber inactive on free swaps, dormant points and silenced inscriptions', () => {
  const state = grantEngraving(opening(), 1, 'reversal');
  state.board[1] = stone({ id: 'a', type: 'amber' });
  state.board[20] = stone({ id: 'b', color: 'blue' });
  const swap = reverseStones(state, 1, 20);
  expect(swap.state.board[20]?.baseValue).toBe(10);
  const dormant = editMeasure(state, m => ({ ...m, dormant: [1] }));
  expect(placeStone(dormant, 0, 2).state.board[1]?.baseValue).toBe(10);
  const erased = editMeasure(state, m => ({ ...m, omens: ['erasure'] }));
  expect(discardStone(erased, 0).state.board[1]?.baseValue).toBe(10);
  const safe = grantEngraving(erased, 1, 'sanctuary');
  expect(discardStone(safe, 0).state.board[1]?.baseValue).toBe(12);
});

it('an Ember still scores three times and leaves before Amber grows', () => {
  const state = opening();
  state.board[0] = stone({ id: 'a' });
  state.board[1] = stone({ id: 'b' });
  state.hand[0].intrinsic = 'ember';
  state.hand[0].type = 'amber';
  const placed = placeStone(state, 0, 2);
  expect(placed.score?.points).toBe(50);
  expect(placed.score?.aftermath.amber).toEqual([]);
  expect(placed.state.board[2]).toBeNull();
  expect(placed.state.ashes[0]?.baseValue).toBe(10);
});

it('grows Amber once on a double and rewards each line independently for both growth relics', () => {
  const state = opening();
  state.relics = ['master-mason', 'crimson-harvest'];
  for (const pos of [0, 2, 9, 17]) state.board[pos] = stone({ id: 'p' + pos });
  state.hand[0].type = 'amber';
  const result = placeStone(state, 0, 1);
  expect(result.score).toEqual(previewPlace(state, 0, 1));
  expect(result.state.board[1]?.baseValue).toBe(10 + 5 + 3 + 3 + 2);
  expect(result.state.board[9]?.baseValue).toBe(10 + 5 + 3);
  expect(result.state.board[17]?.baseValue).toBe(13);
  expect(result.state.memory.harvested).toEqual([0, 12]);
  const broken = moveStone(result.state, 2, 3);
  const restored = moveStone(broken.state, 3, 2);
  expect(restored.state.board[1]?.baseValue).toBe(23 + 2 + 2 + 5);
  expect(restored.state.board[2]?.baseValue).toBe(13);
  const next = leaveShop(setTarget(restored.state, 0));
  expect(next.memory.harvested).toBeUndefined();
});

it('allows a first red harvest on a previously scored line and triples a third-color double without retriggers', () => {
  const state = opening();
  state.relics = ['the-chromatic-testament', 'crimson-harvest'];
  state.memory.testament = ['green', 'blue'];
  state.scoredLines = [0];
  for (const pos of [0, 2, 9, 17]) state.board[pos] = stone({ id: 'p' + pos });
  const live = editMeasure(state, m => ({ ...m, omens: ['extinguished'] }));
  const result = placeStone(live, 0, 1);
  expect(result.score?.mills.map(m => m.factor)).toEqual([3, 3]);
  expect(result.score?.mills.map(m => m.parts.length)).toEqual([3, 2]);
  expect(result.state.board[1]?.baseValue).toBe(16);
});
