import { describe, expect, it } from 'vitest';
import { boardOf, completeMillIds, emptyBoard } from '../src/game/board';
import { chooseLiving, createRun, leaveShop, moveStone, placeStone, setTarget } from '../src/game/game';
import { suppressionOf } from '../src/game/omens';
import { actionFormationName, evaluateTransition, type ScoreQuery } from '../src/game/scoring';
import type { ActionResult, Color, GameState, OmenId, RelicId, Stone } from '../src/game/types';
import { emptyStats, tally } from '../scripts/balance/simulate';
import { asOrdinary, stone } from './helpers';

/** Score a board laid by point, every line on it new, under the Omens given. */
function score(entries: Record<number, Color | Stone>, patch: Partial<ScoreQuery> = {}, omens: OmenId[] = []) {
  const board = emptyBoard();
  for (const [pos, entry] of Object.entries(entries)) {
    board[Number(pos)] = typeof entry === 'string' ? stone({ id: `s${pos}`, color: entry }) : entry;
  }
  return evaluateTransition({
    board,
    previousCompleted: [],
    scoredLines: [],
    relics: [],
    millUpgrade: 0,
    firstMillScored: true,
    action: 'place',
    movedStoneId: null,
    ...patch,
    challenge: { suppression: suppressionOf(omens, null) },
  });
}

/** A plain Attempt on the classic board: no keepsake, no Omens, ordinary stones, a target out of reach. */
function run(...relics: RelicId[]): GameState {
  const state = asOrdinary(createRun(101, { keepsakes: false, challenges: false }));
  return { ...state, instrumentId: null as unknown as GameState['instrumentId'], relics, relicsAcquired: relics, auspices: [], target: 99999, targetExact: '99999', actions: 20 };
}

/** Lay stones on the board by point, and color the hand in order. */
function lay(state: GameState, board: Record<number, Stone>, hand: Partial<Stone>[] = []): GameState {
  const next = { ...state, board: state.board.slice(), hand: state.hand.slice() };
  for (const [pos, entry] of Object.entries(board)) next.board[Number(pos)] = entry;
  hand.forEach((patch, index) => { next.hand[index] = { ...next.hand[index], ...patch }; });
  return { ...next, completedMills: completeMillIds(next.board, next.engravings, boardOf(next.boardId)) };
}

describe('scoring audit fixes', () => {
  it('The Corner Stall pays for a side of a ring, not for a crooked line bent round its corner', () => {
    const relics: RelicId[] = ['the-crooked-rule', 'corner-shop'];
    // 1, 2 and 3 bend round corner 2: all on the outer ring, along no side of it.
    const bent = score({ 1: 'red', 2: 'red', 3: 'red' }, { relics });
    expect(bent.mills).toHaveLength(1);
    expect(bent.mills[0].crooked).toBe(true);
    expect(bent.money.some((gain) => gain.relic === 'corner-shop')).toBe(false);
    expect(bent.relics).not.toContain('corner-shop');
    // A straight side still pays for both its corners, with or without The Crooked Rule.
    expect(score({ 0: 'red', 1: 'red', 2: 'red' }, { relics }).money).toContainEqual(expect.objectContaining({ source: 'The Corner Stall', amount: 2 }));
    expect(score({ 0: 'red', 1: 'red', 2: 'red' }, { relics: ['corner-shop'] }).money).toContainEqual(expect.objectContaining({ source: 'The Corner Stall', amount: 2 }));
  });

  it('Yardstick sums remaining bases independently of mastery', () => {
    const line = { 0: 'red', 1: 'red', 2: 'red' } as const;
    const hand = [stone({ id: 'a', baseValue: 56 }), stone({ id: 'b', baseValue: 22 })];
    for (const omen of ['false-geometry', 'great-forgetting'] as const) {
      const mill = score(line, { relics: ['yardstick'], hand }, [omen]).mills[0];
      expect(mill.flats.find(flat => flat.relic === 'yardstick')?.amount).toBe(78);
    }
    expect(score(line, { relics: ['yardstick'], hand: [] }).mills[0].total).toBe(30);
    const rich = [stone({ id: 'a', baseValue: Number.MAX_SAFE_INTEGER }), stone({ id: 'b', baseValue: 10 })];
    const stacked = score(line, { relics: ['yardstick', 'yardstick'], hand: rich });
    expect(stacked.exact).toBe(String(30n + 2n * (BigInt(Number.MAX_SAFE_INTEGER) + 10n)));
  });

  it('Crown of Rings acts only when it changes a Perfect Ring\'s award', () => {
    const ring = { 0: 'red', 1: 'red', 2: 'red', 3: 'red', 4: 'red', 5: 'red', 6: 'red', 7: 'red' } as const;
    const crowned = score(ring, { relics: ['crown-of-rings'], previousCompleted: [1, 2, 3], reflectionAwarded: true });
    expect(crowned.achievements).toEqual([{ id: 'perfect-ring', ring: 0, points: 2000 }]);
    expect(crowned.relics).toContain('crown-of-rings');
    const forgotten = score(ring, { relics: ['crown-of-rings'], previousCompleted: [1, 2, 3], reflectionAwarded: true }, ['great-forgetting']);
    expect(forgotten.achievements).toEqual([{ id: 'perfect-ring', ring: 0, points: 0 }]);
    expect(forgotten.relics).not.toContain('crown-of-rings');
  });

  it('names a Double Mill beside a crooked mill as the scorer labels its bonus', () => {
    // Red on 0 completes 0-1-2 and 6-7-0 together, and the crooked 1-0-7 beside them.
    const result = score({ 0: 'red', 1: 'red', 2: 'red', 6: 'red', 7: 'red' }, { relics: ['the-crooked-rule'] });
    expect(result.mills).toHaveLength(3);
    for (const mill of result.mills) {
      const name = actionFormationName(result.mills, mill.formation);
      if (mill.crooked) {
        expect(name).toBe('Simple Mill');
      } else {
        expect(name).toBe('Double Mill');
        expect(mill.flats).toContainEqual(expect.objectContaining({ label: name, amount: 55 }));
      }
    }
    // Three straight mills together are still a Triple Mill.
    const triple = score({ 0: 'red', 1: 'red', 2: 'red', 3: 'red', 4: 'red', 8: 'blue', 9: 'blue', 10: 'blue' });
    expect(triple.mills).toHaveLength(3);
    for (const mill of triple.mills) {
      expect(actionFormationName(triple.mills, mill.formation)).toBe('Triple Mill');
      expect(mill.flats.some((flat) => flat.label === 'Triple Mill')).toBe(true);
    }
  });

  it('the balance lab counts a Double Mill\'s bonus beside a crooked mill', () => {
    const result = score({ 0: 'red', 1: 'red', 2: 'red', 6: 'red', 7: 'red' }, { relics: ['the-crooked-rule'] });
    const stats = emptyStats();
    tally(stats, {}, { motion: { kind: 'place' }, score: result } as unknown as ActionResult);
    expect(stats.formations.double).toMatchObject({ count: 2, bonus: 110 });
    expect(stats.formations.simple).toMatchObject({ count: 1, bonus: 0 });
  });

  it('counts both returning sides in the points of one Perfect Ring in the balance lab', () => {
    const result = score({ 0: 'red', 1: 'red', 2: 'red', 3: 'red', 4: 'red', 5: 'red', 6: 'red', 7: 'red' },
      { previousCompleted: [1, 2], scoredLines: [0, 1, 2, 3] });
    const stats = emptyStats();
    tally(stats, {}, { score: result } as ActionResult);
    expect(stats.formations).toEqual({ 'perfect-ring': { count: 1, bonus: 1000, points: 1060, breakthrough: 0 } });
  });

  it('a slide that scores only The Broken Circle\'s points is counted as the largest action', () => {
    let state = setTarget(lay(run('the-living-board', 'the-broken-circle'), { 0: stone({ id: 'b0' }), 1: stone({ id: 'b1' }) }, [{ color: 'red' }]), 10);
    state = placeStone(state, 0, 2).state; // 30, and the Measure is complete.
    expect(state.phase).toBe('shop');
    expect(state.living?.options[0]).toMatchObject({ millId: 0, last: '30' });
    // The kept mill stands from the start of Measure II, carrying its last score.
    state = setTarget(leaveShop(chooseLiving(state, 0)), 12);
    expect(state.roundBestExact).toBe('0');
    const broken = moveStone(state, 2, 3);
    expect(broken.score?.mills).toHaveLength(0);
    expect(broken.score?.points).toBe(15);
    expect(broken.state.lastMeasure?.score).toBe('15');
    expect(broken.state.lastMeasure?.best).toBe('15');
    // The Attempt's largest action was the 30, and stays so.
    expect(broken.state.highestExact).toBe('30');
    // Below the Attempt's best it is not; above it, it is.
    const unmet = setTarget(state, 99999);
    expect(moveStone(unmet, 2, 3).state.roundBestExact).toBe('15');
    const low = { ...unmet, highestAction: 5, highestExact: '5' };
    const raised = moveStone(low, 2, 3).state;
    expect(raised.highestAction).toBe(15);
    expect(raised.highestExact).toBe('15');
    // A slide that breaks nothing leaves the records as they were.
    const quiet = moveStone(raised, 3, 4);
    expect(quiet.score?.points ?? 0).toBe(0);
    expect(quiet.state.roundBestExact).toBe('15');
    expect(quiet.state.highestExact).toBe('15');
  });

  it('The Living Board offers the strongest standing mill first without The Broken Circle', () => {
    const blue = (id: string) => stone({ id, color: 'blue', baseValue: 100 });
    let state = lay(run('the-living-board'), { 0: stone({ id: 'b0' }), 1: stone({ id: 'b1' }), 4: blue('b4'), 5: blue('b5') }, [{ color: 'red' }, { color: 'blue', baseValue: 100 }]);
    const blueId = state.hand[1].id;
    state = placeStone(state, 0, 2).state; // The red mill, 30.
    const strong = placeStone(setTarget(state, 200), state.hand.findIndex((entry) => entry.id === blueId), 6);
    const total = strong.score?.mills[0].total;
    expect(total).toBeGreaterThan(30);
    state = strong.state;
    expect(state.phase).toBe('shop');
    expect(state.living?.options.map((option) => option.millId)).toEqual([2, 0]);
    expect(state.living?.options[0].last).toBe(String(total));
    expect(state.living?.chosen).toBe(0);
    const next = leaveShop(state);
    expect([4, 5, 6].map((pos) => next.board[pos]?.color)).toEqual(['blue', 'blue', 'blue']);
    expect(next.board[0]).toBeNull();
  });
});
