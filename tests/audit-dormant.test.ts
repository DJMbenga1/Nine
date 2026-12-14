import { describe, expect, it } from 'vitest';
import { boardOf, completeMillIds } from '../src/game/board';
import {
  createRun, editMeasure, grantEngraving, placeStone, previewPlace, reflectionsOn, standingLineColors, unlockAffliction,
} from '../src/game/game';
import type { ActionResult, EngravingId, GameState, MeasureChallenge, RelicId, Stone } from '../src/game/types';
import { asOrdinary, stone } from './helpers';

/**
 * An engraving on a point under Dormancy is inactive for the Measure, as one is under The Unwritten:
 * nothing that reads engravings may count it. Classic board: line 0 is [0, 1, 2], and point 2 is
 * opposite point 6.
 */

/** A plain Attempt on the classic board: no keepsake, no Omens, ordinary stones, a target out of reach. */
function run(...relics: RelicId[]): GameState {
  const state = asOrdinary(createRun(101, { keepsakes: false, challenges: false }));
  return { ...state, relics, relicsAcquired: relics, auspices: [], target: 99999, targetExact: '99999', actions: 20 };
}

/** Lay these stones on the board by point, and red stones in the hand. */
function lay(state: GameState, board: Record<number, Stone>): GameState {
  const next = { ...state, board: state.board.slice(), hand: state.hand.map((entry) => ({ ...entry, color: 'red' as const, baseValue: 10 })) };
  for (const [pos, entry] of Object.entries(board)) next.board[Number(pos)] = entry;
  return { ...next, completedMills: completeMillIds(next.board, next.engravings, boardOf(next.boardId)) };
}

function engrave(state: GameState, marks: Record<number, EngravingId[]>): GameState {
  let next = state;
  for (const [pos, ids] of Object.entries(marks)) for (const id of ids) next = grantEngraving(next, Number(pos), id);
  return next;
}

function measure(state: GameState, patch: Partial<MeasureChallenge>): GameState {
  return editMeasure(state, (current) => ({ ...current, ...patch }));
}

/** Place the first stone in hand, and check the preview agreed with what was played. */
function play(state: GameState, pos: number): ActionResult {
  const preview = previewPlace(state, 0, pos);
  const result = placeStone(state, 0, pos);
  expect(result.ok).toBe(true);
  expect(result.score).toEqual(preview);
  return result;
}

const lineZero = () => ({ 0: stone({ id: 'r0' }), 1: stone({ id: 'r1' }) });
const flat = (result: ActionResult, relic: RelicId) => result.score?.mills[0]?.flats.find((entry) => entry.relic === relic)?.amount ?? 0;
const factor = (result: ActionResult, relic: RelicId) => result.score?.mills[0]?.multipliers.find((entry) => entry.relic === relic)?.factor ?? 1;

describe('The Chisel and an engraving under Dormancy', () => {
  const chisel = () => engrave(lay(run('the-chisel'), lineZero()), { 1: ['foundation'] });

  it('pays for an engraving on an awake point', () => {
    expect(flat(play(chisel(), 2), 'the-chisel')).toBe(40);
  });

  it('pays nothing for the same engraving on a dormant point', () => {
    const result = play(measure(chisel(), { dormant: [1] }), 2);
    expect(result.score?.mills.map((mill) => mill.millId)).toEqual([0]);
    expect(flat(result, 'the-chisel')).toBe(0);
  });

  it('still pays for the awake engravings of a line with a dormant point', () => {
    const state = measure(engrave(chisel(), { 0: ['foundation'] }), { dormant: [1] });
    expect(flat(play(state, 2), 'the-chisel')).toBe(40);
  });
});

describe('The Architect and an engraving under Dormancy', () => {
  it('doubles a line with two engraved points while both are awake', () => {
    const state = engrave(lay(run('architect'), lineZero()), { 0: ['foundation'], 1: ['foundation'] });
    expect(factor(play(state, 2), 'architect')).toBe(2);
  });

  it('does not count a dormant engraved point', () => {
    const state = measure(engrave(lay(run('architect'), lineZero()), { 0: ['foundation'], 1: ['foundation'] }), { dormant: [1] });
    const result = play(state, 2);
    expect(result.score?.mills.map((mill) => mill.millId)).toEqual([0]);
    expect(result.score?.mills[0].multipliers.some((entry) => entry.relic === 'architect')).toBe(false);
  });

  it('scores ×2, not ×4, with all three points engraved and one of them dormant', () => {
    const marks = { 0: ['foundation'], 1: ['foundation'], 2: ['foundation'] } as Record<number, EngravingId[]>;
    expect(factor(play(engrave(lay(run('architect'), lineZero()), marks), 2), 'architect')).toBe(4);
    expect(factor(play(measure(engrave(lay(run('architect'), lineZero()), marks), { dormant: [1] }), 2), 'architect')).toBe(2);
  });
});

describe('Sundial and inactive engravings', () => {
  // Line 0 is formed in the Measure's first scoring action; the engraving is far from it, on point 12.
  const sundial = (...points: number[]) => engrave(lay(run('sundial'), lineZero()), Object.fromEntries(points.map((pos) => [pos, ['empowered']])));

  it('counts an engraved point that is open and awake', () => {
    expect(flat(play(sundial(12), 2), 'sundial')).toBe(12);
  });

  const inactive: [string, Partial<MeasureChallenge>][] = [
    ['sealed', { sealed: [12] }],
    ['vanished', { vanished: [12] }],
    ['behind an unopened Seal', { seals: [{ pos: 12, kind: 'royal', open: false }] }],
    ['under Dormancy', { dormant: [12] }],
  ];
  it.each(inactive)('does not count an engraved point %s', (_, patch) => {
    const result = play(measure(sundial(12), patch), 2);
    expect(result.score?.mills.map((mill) => mill.millId)).toEqual([0]);
    expect(flat(result, 'sundial')).toBe(0);
  });

  it('counts the open engraved points beside a sealed one', () => {
    expect(flat(play(measure(sundial(12, 13), { sealed: [12] }), 2), 'sundial')).toBe(12);
    expect(flat(play(measure(sundial(12, 13), { dormant: [13] }), 2), 'sundial')).toBe(12);
  });

  it('counts the same beside The Empty Seat, which reads the closed points too', () => {
    const state = measure(engrave(lay(run('sundial', 'the-empty-seat'), lineZero()), { 12: ['empowered'], 13: ['empowered'] }), { sealed: [12] });
    expect(flat(play(state, 2), 'sundial')).toBe(12);
  });
});

describe('A Looking Glass under Dormancy', () => {
  // The glass is on point 2 and its source stone on point 6. Red stands on 0, and red is placed on 1.
  const glass = () => engrave(lay(run(), { 0: stone({ id: 'r0' }), 6: stone({ id: 'src' }) }), { 2: ['looking-glass'] });

  it('reflects on an awake point, and the line through it scores', () => {
    const state = glass();
    expect(reflectionsOn(state, state.board).map((entry) => entry.pos)).toEqual([2]);
    const result = play(state, 1);
    expect(result.score?.mills.map((mill) => mill.millId)).toEqual([0]);
    expect(result.score?.points).toBe(30);
  });

  it('shows nothing on a dormant point, and no line forms through it', () => {
    const state = measure(glass(), { dormant: [2] });
    expect(reflectionsOn(state, state.board)).toEqual([]);
    const result = play(state, 1);
    expect(result.score?.mills).toEqual([]);
    expect(result.score?.points).toBe(0);
    expect(result.state.completedMills).not.toContain(0);
  });

  it('still shows a source stone that sleeps', () => {
    const state = measure(glass(), { dormant: [6] });
    expect(reflectionsOn(state, state.board).map((entry) => entry.pos)).toEqual([2]);
    expect(play(state, 1).score?.mills.map((mill) => mill.millId)).toEqual([0]);
  });

  it('records the line through it as standing once The Black Key lifts the Dormancy', () => {
    const formed = play(measure(glass(), { dormant: [2] }), 1);
    const keyed = { ...formed.state, relics: ['the-black-key' as RelicId], relicsAcquired: ['the-black-key' as RelicId] };
    const woken = unlockAffliction(keyed, { affliction: 'dormant', pos: 2 });
    expect(woken.ok).toBe(true);
    expect(reflectionsOn(woken.state, woken.state.board).map((entry) => entry.pos)).toEqual([2]);
    expect(woken.state.completedMills).toEqual(standingLineColors(woken.state).map((line) => line.millId));
    expect(woken.state.completedMills).toContain(0);
  });
});

describe('A Sanctuary under Dormancy', () => {
  // Sanctuary on point 1; a red Eclipse placed on 0 forms line 0 and takes in the stones on 1 and 2.
  function eclipse(patch: Partial<MeasureChallenge> = {}): GameState {
    const base = engrave(lay(run(), {
      1: stone({ id: 'sheltered', baseValue: 20 }),
      2: stone({ id: 'plain', baseValue: 20 }),
    }), { 1: ['sanctuary'] });
    const hand = base.hand.slice();
    hand[0] = { ...hand[0], id: 'ecl', color: 'red', intrinsic: 'eclipse', baseValue: 10 };
    return measure({ ...base, hand }, patch);
  }

  it('spares its stone on an awake point', () => {
    const result = play(eclipse(), 0);
    expect(result.score?.spared).toEqual(['sheltered']);
    expect(result.score?.removed).toEqual(['plain']);
    expect(result.state.board[1]?.id).toBe('sheltered');
  });

  it('spares nothing on a dormant point: the Eclipse takes the stone in', () => {
    const result = play(eclipse({ dormant: [1] }), 0);
    expect(result.score?.spared ?? []).toEqual([]);
    expect(result.score?.removed).toContain('sheltered');
    expect(result.state.board[1]).toBeNull();
    expect(result.state.ashes.map((entry) => entry.id)).toContain('sheltered');
  });

  it('spares nothing beside an Unstable stone that shatters, when its point is dormant', () => {
    const base = engrave(lay(run(), {
      0: stone({ id: 'r0' }),
      1: stone({ id: 'wild', type: 'unstable' }),
      9: stone({ id: 'sheltered', color: 'blue' }),
    }), { 9: ['sanctuary'] });
    const awake = play(base, 2);
    expect(awake.score?.spared).toEqual(['sheltered']);
    expect(awake.state.board[9]?.id).toBe('sheltered');
    const asleep = play(measure(base, { dormant: [9] }), 2);
    expect(asleep.score?.spared ?? []).toEqual([]);
    expect(asleep.score?.shattered).toContain('sheltered');
    expect(asleep.state.board[9]).toBeNull();
  });
});
