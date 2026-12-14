import { describe, expect, it } from 'vitest';
import { boardOf, completeMillIds } from '../src/game/board';
import {
  altarTargets,
  createRun,
  editMeasure,
  hasLegalAction,
  placeStone,
  previewAltar,
  previewPlace,
  relicReady,
  sacrificeStone,
} from '../src/game/game';
import type { ActionScore, Color, GameState, OmenId, RelicId } from '../src/game/types';
import { relicTray } from '../src/relictray';
import { asOrdinary, stone } from './helpers';

/** A plain Attempt on the classic board: no keepsake, no Omens, ordinary stones, a target out of reach. */
function run(...relics: RelicId[]): GameState {
  const state = asOrdinary(createRun(101, { keepsakes: false, challenges: false }));
  // No instrument, so each figure is the relic's own.
  return { ...state, instrumentId: null as unknown as GameState['instrumentId'], relics, relicsAcquired: relics, auspices: [], target: 99999, targetExact: '99999', actions: 20 };
}

/** These stones on the board by point, this hand and this bag, all by color; nothing in the pile. */
function table(state: GameState, board: Record<number, Color>, hand: Color[], bag: Color[]): GameState {
  const next: GameState = {
    ...state,
    board: state.board.map(() => null),
    hand: hand.map((color, index) => stone({ id: `h${index}`, color })),
    bag: bag.map((color, index) => stone({ id: `g${index}`, color })),
    discard: [],
  };
  for (const [pos, color] of Object.entries(board)) next.board[Number(pos)] = stone({ id: `b${pos}`, color });
  return { ...next, completedMills: completeMillIds(next.board, next.engravings, boardOf(next.boardId)) };
}

function under(state: GameState, omen: OmenId): GameState {
  return editMeasure(state, (measure) => ({ ...measure, kind: 'omen', omens: [omen] }));
}

const unplayed = (score: ActionScore | undefined) => (score?.mills ?? []).flatMap((mill) => mill.flats.filter((flat) => flat.relic === 'the-unplayed'));

describe('The Sacrificial Altar reads the hand before its draw', () => {
  it('The Unplayed does not count the stone drawn to replace the one given up', () => {
    const points: number[] = [];
    for (const top of ['red', 'blue'] as const) {
      // No red is left in hand once the red is given up; the bag's top stone is drawn after.
      const state = table(run('the-sacrificial-altar', 'the-unplayed'), { 0: 'red', 1: 'red', 2: 'red' }, ['red', 'blue', 'blue', 'blue'], [top, 'green']);
      const preview = previewAltar(state, 0, 0);
      const result = sacrificeStone(state, 0, 0);
      expect(result.ok).toBe(true);
      expect(result.score).toEqual(preview);
      expect(unplayed(result.score)).toEqual([]);
      // The hand still draws as usual.
      expect(result.state.hand.map((entry) => entry.id)).toEqual(['g0', 'h1', 'h2', 'h3']);
      points.push(preview?.points ?? -1);
    }
    // The forecast does not tell the color of the bag's next stone.
    expect(points[0]).toBe(points[1]);
  });

  it('The Unplayed counts a stone of the line\'s color still in hand, as a placement does', () => {
    const state = table(run('the-sacrificial-altar', 'the-unplayed'), { 0: 'red', 1: 'red', 2: 'red' }, ['red', 'red', 'blue', 'blue'], ['red', 'green']);
    const preview = previewAltar(state, 0, 0);
    const result = sacrificeStone(state, 0, 0);
    expect(result.score).toEqual(preview);
    expect(unplayed(result.score).map((flat) => flat.amount)).toEqual([30]);
    // The same hand placed: the stone left behind counts, the one drawn does not.
    const placed = table(run('the-unplayed'), { 0: 'red', 1: 'red' }, ['red', 'red', 'blue', 'blue'], ['red', 'green']);
    expect(unplayed(previewPlace(placed, 0, 2) ?? undefined).map((flat) => flat.amount)).toEqual([30]);
  });
});

describe('The Sacrificial Altar under an Omen that lets a line score only once', () => {
  for (const omen of ['broken-serpent', 'unchanging'] as OmenId[]) {
    it(`${omen}: does not offer, or spend itself on, a line that has scored this Measure`, () => {
      const base = under(table(run('the-sacrificial-altar'), { 0: 'red', 1: 'red' }, ['red', 'red', 'blue', 'blue'], ['green', 'green']), omen);
      const placed = placeStone(base, 0, 2);
      expect(placed.score?.mills.map((mill) => mill.millId)).toEqual([0]);
      const state = placed.state;
      expect(state.scoredLines).toEqual([0]);
      const red = state.hand.findIndex((entry) => entry.color === 'red');
      expect(altarTargets(state, red)).toEqual([]);
      expect(previewAltar(state, red, 0)).toBeNull();
      const refused = sacrificeStone(state, red, 0);
      expect(refused).toMatchObject({ ok: false, reason: 'bad-target' });
      expect(refused.state.hand).toEqual(state.hand);
      expect(refused.state.discard).toEqual([]);
      expect(relicReady(refused.state, 'the-sacrificial-altar')).toBe(true);
      // The tray's key stays shut, and says why.
      const key = relicTray(state, null, red)?.keys.find((entry) => entry.relic === 'the-sacrificial-altar');
      expect(key?.disabled).toBe(true);
      expect(key?.title).toBe('Select a stone in hand that matches a standing mill that has not scored this Measure.');
    });

    it(`${omen}: still offers a standing line that has not scored, and scores it`, () => {
      // The reds at 0, 1, 2 stood before the Measure's first action; the reds at 8, 9 wait for a third.
      const base = under(table(run('the-sacrificial-altar'), { 0: 'red', 1: 'red', 2: 'red', 8: 'red', 9: 'red' }, ['red', 'red', 'blue', 'blue'], ['green', 'green']), omen);
      const placed = placeStone(base, 0, 10);
      expect(placed.state.scoredLines).toEqual([4]);
      const red = placed.state.hand.findIndex((entry) => entry.color === 'red');
      expect(altarTargets(placed.state, red)).toEqual([0]);
      const preview = previewAltar(placed.state, red, 0);
      const given = sacrificeStone(placed.state, red, 0);
      expect(given.ok).toBe(true);
      expect(given.score).toEqual(preview);
      expect(given.score?.mills.map((mill) => mill.millId)).toEqual([0]);
      expect(given.score?.points).toBe(30);
    });
  }

  it('without the Omen, the line that scored is offered again', () => {
    const base = table(run('the-sacrificial-altar'), { 0: 'red', 1: 'red' }, ['red', 'red', 'blue', 'blue'], ['green', 'green']);
    const placed = placeStone(base, 0, 2);
    const red = placed.state.hand.findIndex((entry) => entry.color === 'red');
    expect(altarTargets(placed.state, red)).toEqual([0]);
    const given = sacrificeStone(placed.state, red, 0);
    expect(given.score?.mills.map((mill) => mill.millId)).toEqual([0]);
    expect(given.score?.points).toBeGreaterThan(0);
  });

  it('does not keep a quiet board open with a line that cannot score again', () => {
    // Every point filled but 2, the reds at 0 and 1 waiting for a third, two reds in hand, nothing in the bag.
    const colors: Record<number, Color> = {
      0: 'red', 1: 'red', 3: 'blue', 4: 'red', 5: 'blue', 6: 'green', 7: 'blue',
      8: 'green', 9: 'blue', 10: 'green', 11: 'green', 12: 'blue', 13: 'green', 14: 'blue', 15: 'green',
      16: 'blue', 17: 'green', 18: 'blue', 19: 'blue', 20: 'green', 21: 'blue', 22: 'green', 23: 'blue',
    };
    const state = { ...under(table(run('the-sacrificial-altar'), colors, ['red', 'red'], []), 'broken-serpent'), actions: 5 };
    const result = placeStone(state, 0, 2);
    expect(result.ok).toBe(true);
    expect(altarTargets(result.state, 0)).toEqual([]);
    expect(hasLegalAction(result.state)).toBe(false);
    expect(result.state.phase).toBe('defeat');
  });
});
