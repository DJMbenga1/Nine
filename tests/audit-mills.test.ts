import { describe, expect, it } from 'vitest';
import { boardOf, emptyBoard, emptyEngravings } from '../src/game/board';
import {
  allStones,
  altarTargets,
  copySources,
  closedNow,
  createRun,
  discardStone,
  editMeasure,
  engraveCopy,
  grantEngraving,
  measureOf,
  moveStone,
  placeStone,
  previewPlace,
  reflectionsOn,
  standingLineColors,
} from '../src/game/game';
import { evaluateTransition } from '../src/game/scoring';
import type { ActionResult, Color, GameState, MeasureChallenge, RelicId, Stone } from '../src/game/types';
import { stone } from './helpers';

/**
 * A plain Attempt on the classic board with no Omens: every stone a plain, uninscribed 10, laid out
 * in the colors given. The bag is all green.
 */
function lay(opts: { board: Record<number, Color>; hand: Color[]; relics?: RelicId[] }): GameState {
  const run = createRun(7, { challenges: false, keepsakes: false });
  const plain = allStones(run).map((entry): Stone => ({
    ...entry, intrinsic: 'stone', rarity: 'common', type: 'ordinary', enhancements: undefined, baseValue: 10,
  }));
  let next = 0;
  const take = (color: Color): Stone => ({ ...plain[next++], color });
  const board = emptyBoard(boardOf('classic'));
  for (const [pos, color] of Object.entries(opts.board)) board[Number(pos)] = take(color);
  const hand = opts.hand.map(take);
  const bag = plain.slice(next).map((entry) => ({ ...entry, color: 'green' as Color }));
  const relics = opts.relics ?? [];
  const state: GameState = {
    ...run, board, hand, bag, discard: [], ashes: [], actions: 20, target: 100000, targetExact: '100000',
    relics, relicsAcquired: relics, auspices: [], completedMills: [],
  };
  return { ...state, completedMills: standingLineColors(state).map((line) => line.millId) };
}

function measure(state: GameState, patch: Partial<MeasureChallenge>): GameState {
  return editMeasure(state, (current) => ({ ...current, ...patch }));
}

function handOf(state: GameState, color: Color): number {
  const index = state.hand.findIndex((entry) => entry.color === color);
  expect(index).toBeGreaterThanOrEqual(0);
  return index;
}

function place(state: GameState, color: Color, pos: number): ActionResult {
  const result = placeStone(state, handOf(state, color), pos);
  expect(result.ok).toBe(true);
  return result;
}

/** The lines recorded as standing are exactly the lines the scorer reads as standing. */
function expectRecorded(state: GameState) {
  const standing = standingLineColors(state).map((line) => line.millId).sort((a, b) => a - b);
  expect([...state.completedMills].sort((a, b) => a - b)).toEqual(standing);
}

const millIds = (score: { mills: { millId: number }[] } | null | undefined) => score?.mills.map((mill) => mill.millId) ?? [];

describe('an occupied point under Instability', () => {
  it('suspends standing lines, copies and growth, then restores them without scoring', () => {
    let state = grantEngraving(lay({
      board: { 0: 'red', 1: 'red', 2: 'red' }, hand: ['red', 'green'],
      relics: ['the-doppelganger', 'the-sacrificial-altar', 'the-empty-seat'],
    }), 5, 'looking-glass');
    state.board[1]!.type = 'amber';
    state.board[1]!.enhancements = ['hematite'];
    state = measure(state, { unstable: [1], steps: 2 });
    expect(reflectionsOn(state, state.board)).toHaveLength(1);
    state = discardStone(state, 1).state;
    const held = state.board[1]!;
    const tenure = state.memory.tenure[1];
    expect(held.baseValue).toBe(12);
    for (let step = 3; step < 6; step++) {
      expect(measureOf(state)?.steps).toBe(step);
      expect(state.completedMills).toEqual([]);
      expectRecorded(state);
      expect(altarTargets(state, 0)).toEqual([]);
      expect(copySources(state)).not.toContain(1);
      expect(reflectionsOn(state, state.board)).toEqual([]);
      state = discardStone(state, 1).state;
    }
    expect(state.board[1]).toEqual(held);
    expect(state.memory.tenure[1]).toBe(tenure);
    expect(state.completedMills).toEqual([0]);
    expectRecorded(state);
    expect(altarTargets(state, 0)).toEqual([0]);
    expect(reflectionsOn(state, state.board)).toHaveLength(1);
    const next = place(state, 'green', 20);
    expect(next.score?.points).toBe(0);
    expect(next.state.board[1]!.baseValue).toBe(14);
  });

  it('excludes the closed stone from neighbor, board and collection bonuses', () => {
    const state = lay({
      board: { 0: 'red', 1: 'red', 9: 'blue' }, hand: ['red'],
      relics: ['mortar', 'counterweight', 'the-taken-men'],
    });
    state.board[9]!.baseValue = 100;
    const closed = measure(state, { unstable: [9], steps: 3 });
    const open = measure(closed, { steps: 6 });
    expect(previewPlace(closed, 0, 2)?.points).toBe(30 + 40);
    expect(previewPlace(open, 0, 2)?.points).toBe(30 + 60 + 180 + 200);
    expect(allStones(closed)).toEqual(allStones(open));
  });

  it('cannot finish a line through a closed stone, even with The Empty Seat', () => {
    let state = measure(lay({
      board: { 0: 'red', 1: 'red' }, hand: ['red', 'green'], relics: ['the-empty-seat'],
    }), { unstable: [1], steps: 3 });
    const preview = previewPlace(state, 0, 2);
    const played = place(state, 'red', 2);
    expect(played.score).toEqual(preview);
    expect(played.score?.points).toBe(0);
    expect(played.state.completedMills).toEqual([]);
    state = discardStone(discardStone(played.state, 0).state, 0).state;
    expect(state.completedMills).toEqual([0]);
    expect(state.scoredLines).toEqual([]);
  });
});

describe('a Looking Glass on a closed point', () => {
  // Classic board: point 1 is opposite 5, and line 0 is [0, 1, 2].
  const glass = () => grantEngraving(lay({ board: { 0: 'red', 5: 'red' }, hand: ['red'] }), 1, 'looking-glass');

  it('reflects on an open point, and the line through it scores', () => {
    const state = glass();
    expect(reflectionsOn(state, state.board).map((entry) => entry.pos)).toEqual([1]);
    const placed = place(state, 'red', 2);
    expect(millIds(placed.score)).toEqual([0]);
    expect(placed.score?.points).toBe(30);
  });

  const closures: [string, Partial<MeasureChallenge>][] = [
    ['sealed', { sealed: [1] }],
    ['vanished', { vanished: [1] }],
    ['behind an unopened Seal', { seals: [{ pos: 1, kind: 'royal', open: false }] }],
    ['unstable while the clock has it closed', { unstable: [1], steps: 3 }],
  ];
  it.each(closures)('shows nothing and forms no line while %s', (_, patch) => {
    const state = measure(glass(), patch);
    expect(closedNow(state).has(1)).toBe(true);
    expect(reflectionsOn(state, state.board)).toEqual([]);
    const preview = previewPlace(state, 0, 2);
    expect(millIds(preview)).toEqual([]);
    expect(preview?.points ?? 0).toBe(0);
    const placed = place(state, 'red', 2);
    expect(millIds(placed.score)).toEqual([]);
    expect(placed.score?.points).toBe(0);
    expect(placed.state.completedMills).not.toContain(0);
  });

  it('fades once the Fracture under it cracks, and no later line forms through it', () => {
    let state = grantEngraving(lay({ board: { 0: 'red', 5: 'red', 9: 'red' }, hand: ['red', 'red'] }), 1, 'looking-glass');
    state = measure(state, { fracture: [1] });
    // The reflection scores on the open Fracture point, which cracks: it is empty, so it seals.
    const first = place(state, 'red', 2);
    expect(millIds(first.score)).toEqual([0]);
    expect(measureOf(first.state)?.cracked).toEqual([1]);
    expect(closedNow(first.state).has(1)).toBe(true);
    expect(reflectionsOn(first.state, first.state.board)).toEqual([]);
    expect(first.state.completedMills).not.toContain(0);
    expectRecorded(first.state);
    // Line 12 is [1, 9, 17]: it would stand only through the sealed glass.
    const second = place(first.state, 'red', 17);
    expect(millIds(second.score)).toEqual([]);
    expect(second.score?.points).toBe(0);
  });

  it('goes dark and lights again with the instability clock, and a line it lights again stands without scoring', () => {
    let state = grantEngraving(lay({ board: { 0: 'red', 5: 'red' }, hand: ['red', 'blue', 'green', 'blue'] }), 1, 'looking-glass');
    // The clock at 2: open for this action, closed from 3 to 5, open again at 6.
    state = measure(state, { unstable: [1], steps: 2 });
    const formed = place(state, 'red', 2);
    expect(millIds(formed.score)).toEqual([0]);
    state = formed.state;
    expect(reflectionsOn(state, state.board)).toEqual([]);
    expect(state.completedMills).not.toContain(0);
    expectRecorded(state);
    // Three quiet actions away from line 0 turn the clock to 6.
    for (const [color, pos] of [['blue', 9], ['green', 17], ['blue', 12]] as [Color, number][]) {
      const quiet = place(state, color, pos);
      expect(millIds(quiet.score)).toEqual([]);
      state = quiet.state;
      expectRecorded(state);
    }
    expect(measureOf(state)?.steps).toBe(6);
    expect(reflectionsOn(state, state.board).map((entry) => entry.pos)).toEqual([1]);
    expect(state.completedMills).toContain(0);
    // An action that does not touch line 0 does not score it.
    const elsewhere = place(state, 'green', 20);
    expect(millIds(elsewhere.score)).toEqual([]);
    expect(elsewhere.score?.points).toBe(0);
  });
});

describe('The Empty Seat under Instability', () => {
  // Line 0 is [0, 1, 2]; its seat, point 1, is unstable. The clock at 2: open for the next action,
  // closed from 3 to 5, open again at 6.
  const seat = () => measure(
    lay({ board: { 0: 'red' }, hand: ['red', 'blue', 'green', 'blue'], relics: ['the-empty-seat'] }),
    { unstable: [1], steps: 2 },
  );

  function formSeat(): GameState {
    const formed = place(seat(), 'red', 2);
    expect(millIds(formed.score)).toEqual([0]);
    expect(formed.score!.points).toBeGreaterThan(0);
    expect(closedNow(formed.state).has(1)).toBe(true);
    expectRecorded(formed.state);
    return formed.state;
  }

  it('records the seat line as standing when the clock opens its seat, so the next placement does not score it', () => {
    let state = formSeat();
    for (const [color, pos] of [['blue', 9], ['green', 17], ['blue', 12]] as [Color, number][]) {
      const quiet = place(state, color, pos);
      expect(millIds(quiet.score)).toEqual([]);
      state = quiet.state;
      expectRecorded(state);
    }
    expect(measureOf(state)?.steps).toBe(6);
    expect(state.completedMills).toContain(0);
    const elsewhere = place(state, 'green', 20);
    expect(millIds(elsewhere.score)).toEqual([]);
    expect(elsewhere.score?.points).toBe(0);
    expectRecorded(elsewhere.state);
  });

  it('records it too when a discard turns the clock', () => {
    let state = formSeat();
    for (const [color, pos] of [['blue', 9], ['green', 17]] as [Color, number][]) {
      state = place(state, color, pos).state;
      expectRecorded(state);
    }
    const discarded = discardStone(state, handOf(state, 'blue'));
    expect(discarded.ok).toBe(true);
    state = discarded.state;
    expect(measureOf(state)?.steps).toBe(6);
    expect(state.completedMills).toContain(0);
    expectRecorded(state);
    const elsewhere = place(state, 'green', 20);
    expect(millIds(elsewhere.score)).toEqual([]);
    expect(elsewhere.score?.points).toBe(0);
  });
});

describe('The Self-Cutting Burin copying Prismatic', () => {
  it('records a crossing line the copy lets stand, which scores only when it is next formed', () => {
    // The Prismatic at 0 makes the green there wild, so red at 2 completes line 0 [0, 1, 2] in red.
    let state = lay({ board: { 0: 'green', 1: 'red', 9: 'blue', 17: 'blue' }, hand: ['red', 'green', 'green'], relics: ['the-self-cutting-burin'] });
    state = grantEngraving(state, 0, 'prismatic');
    const formed = place(state, 'red', 2);
    expect(millIds(formed.score)).toEqual([0]);
    expect(formed.state.memory.burin?.to).toContain(1);
    // Copied to 1, the red there turns wild: line 12 [1, 9, 17] stands in blue.
    const copied = engraveCopy(formed.state, 0, 1, 'prismatic');
    expect(copied.ok).toBe(true);
    state = copied.state;
    expect(standingLineColors(state).map((line) => line.millId)).toContain(12);
    expect(state.completedMills).toEqual(expect.arrayContaining([0, 12]));
    expectRecorded(state);
    // A placement that does not touch line 12 does not score it.
    const elsewhere = place(state, 'green', 20);
    expect(millIds(previewPlace(state, handOf(state, 'green'), 20))).toEqual([]);
    expect(millIds(elsewhere.score)).toEqual([]);
    expect(elsewhere.score?.points).toBe(0);
    // Broken and formed again, it scores.
    const broken = moveStone(elsewhere.state, 17, 16);
    expect(broken.ok).toBe(true);
    expect(broken.state.completedMills).not.toContain(12);
    const again = moveStone(broken.state, 16, 17);
    expect(again.ok).toBe(true);
    expect(millIds(again.score)).toContain(12);
  });
});

describe('Spirit Lantern', () => {
  it('pays nothing for a Looking Glass reflection, which is no ghost', () => {
    const glass = (relics: RelicId[]) => grantEngraving(lay({ board: { 0: 'red', 5: 'red' }, hand: ['red'], relics }), 1, 'looking-glass');
    const plain = place(glass([]), 'red', 2);
    const lit = place(glass(['spirit-lantern']), 'red', 2);
    expect(millIds(lit.score)).toEqual([0]);
    expect(lit.score?.mills[0].flats.map((flat) => flat.label)).not.toContain('Spirit Lantern');
    expect(lit.score?.points).toBe(plain.score?.points);
    expect(lit.score?.points).toBe(30);
  });

  it('still pays +80 for a Phantom\'s ghost', () => {
    const read = (ghost: Partial<Stone>) => {
      const board = emptyBoard();
      board[0] = stone({ id: 'a' });
      board[1] = stone({ id: 'ghost', spectral: true, ...ghost });
      board[2] = stone({ id: 'b' });
      return evaluateTransition({
        board, previousCompleted: [], scoredLines: [], relics: ['spirit-lantern'], millUpgrade: 0,
        firstMillScored: false, action: 'place', movedStoneId: null, placedStoneId: 'b', engravings: emptyEngravings(),
      });
    };
    expect(read({}).mills[0].flats).toContainEqual(expect.objectContaining({ label: 'Spirit Lantern', amount: 80 }));
    expect(read({ reflection: true }).mills[0].flats.map((flat) => flat.label)).not.toContain('Spirit Lantern');
  });
});
