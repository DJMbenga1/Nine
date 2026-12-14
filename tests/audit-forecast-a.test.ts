import { describe, expect, it } from 'vitest';
import { boardOf, completeMillIds } from '../src/game/board';
import { vanishingSeals } from '../src/game/challenge';
import {
  createRun,
  editMeasure,
  forceChallenge,
  measureOf,
  moveStone,
  placeStone,
  playGeometry,
  previewMove,
  previewPlace,
  previewVanishing,
  pullTargets,
} from '../src/game/game';
import { toBig } from '../src/game/points';
import { paysPoints, reckon, recordsReckoning, totalOf } from '../src/reckoning';
import { relicTray } from '../src/relictray';
import type { Color, GameState, RelicId, Stone } from '../src/game/types';
import { asOrdinary, stone } from './helpers';

/** A plain Attempt on the classic board: no keepsake, no Omens, ordinary stones, a target out of reach. */
function run(...relics: RelicId[]): GameState {
  const state = asOrdinary(createRun(101, { keepsakes: false, challenges: false }));
  return { ...state, instrumentId: null as unknown as GameState['instrumentId'], relics, relicsAcquired: relics, auspices: [], target: 99999, targetExact: '99999', actions: 20 };
}

/** Lay stones on the board by point, and the hand by color. Every stone keeps its own identity. */
function lay(state: GameState, board: Record<number, Color | Stone>, hand: Color[] = []): GameState {
  const next = { ...state, board: state.board.slice(), hand: state.hand.slice() };
  for (const [pos, entry] of Object.entries(board)) next.board[Number(pos)] = typeof entry === 'string' ? stone({ id: `b${pos}`, color: entry }) : entry;
  hand.forEach((color, index) => { next.hand[index] = { ...next.hand[index], color }; });
  return { ...next, completedMills: completeMillIds(next.board, next.engravings, boardOf(next.boardId)) };
}

/** The reds at 0 and 1 and a red placed at 2: mill 0·1·2 scored directly, for 30. */
function brokenCircleMill(...relics: RelicId[]): GameState {
  return placeStone(lay(run(...relics), { 0: 'red', 1: 'red' }, ['red']), 0, 2).state;
}

describe('K225: a slide paid only by The Broken Circle is the last scoring action', () => {
  it('is kept for the reckoning sheet, and its one beat is The Broken Circle', () => {
    const placed = placeStone(lay(run('the-broken-circle'), { 0: 'red', 1: 'red' }, ['red']), 0, 2);
    expect(recordsReckoning(placed, reckon(placed))).toBe(true);
    const slide = moveStone(placed.state, 2, 3);
    expect(slide.score?.mills).toEqual([]);
    const beats = reckon(slide);
    expect(beats).toEqual([expect.objectContaining({ kind: 'bonus', label: 'The Broken Circle', points: 15n })]);
    expect(totalOf(beats)).toBe(toBig(slide.score?.exact));
    expect(recordsReckoning(slide, beats)).toBe(true);
  });

  it('leaves the sheet as it was for a slide that scores nothing', () => {
    // The Broken Circle pays once for each mill in a Measure: the second break is quiet.
    const once = moveStone(brokenCircleMill('the-broken-circle'), 2, 3).state;
    const again = moveStone(moveStone(once, 3, 2).state, 2, 3);
    expect(again.score?.points ?? 0).toBe(0);
    expect(recordsReckoning(again, reckon(again))).toBe(false);
    const plain = moveStone(brokenCircleMill(), 2, 3);
    expect(recordsReckoning(plain, reckon(plain))).toBe(false);
  });
});

describe('K226: a step paid only by The Broken Circle is marked as scoring before it is made', () => {
  it('marks the slide that breaks the mill, and only with The Broken Circle', () => {
    const slide = previewMove(brokenCircleMill('the-broken-circle'), 2, 3);
    expect(slide?.mills).toEqual([]);
    expect(slide?.exact).toBe('15');
    expect(paysPoints(slide)).toBe(true);
    expect(paysPoints(previewMove(brokenCircleMill(), 2, 3))).toBe(false);
    // A placement that forms a mill is marked as before; one that forms nothing is not.
    const state = lay(run(), { 0: 'red', 1: 'red' }, ['red']);
    expect(paysPoints(previewPlace(state, 0, 2))).toBe(true);
    expect(paysPoints(previewPlace(state, 0, 5))).toBe(false);
  });

  it("gives a Magnetic pull paid by The Broken Circle its '+N' in the tray", () => {
    const pullAfterSlide = (...relics: RelicId[]) => {
      const magnet = stone({ id: 'mg', color: 'blue', type: 'magnetic' });
      // The mill 0·1·2 scores 30; the Magnetic stone slides 7 to 6 and offers to pull the red at 0 into 7.
      const state = placeStone(lay(run(...relics), { 0: 'red', 1: 'red', 7: magnet }, ['red']), 0, 2).state;
      const slid = moveStone(state, 7, 6);
      expect(slid.score?.points ?? 0).toBe(0);
      expect(pullTargets(slid.state)).toEqual([0]);
      return relicTray(slid.state, null, null)?.choices.find((choice) => choice.relic === 'magnetic' && choice.arg === '0');
    };
    expect(pullAfterSlide('the-broken-circle')?.note).toBe('+15');
    expect(pullAfterSlide()?.note).toBeUndefined();
  });
});

/** The classic board under The Vanishing alone, with no Affliction and no other mark. */
function vanishing(board: Record<number, Color | Stone>, hand: Color[]): GameState {
  const omen = forceChallenge(run(), { omens: ['vanishing'], severity: null });
  const clean = editMeasure(omen, (m) => ({ ...m, sealed: [], seals: [], fracture: [], cracked: [], unstable: [], vanished: [] }));
  return lay({ ...clean, actions: 20, target: 99999, targetExact: '99999' }, board, hand);
}

/**
 * Every point but 2 filled, reds at 0 and 1 and the rest in a pattern that closes no line: placing a
 * red at 2 forms 0·1·2 alone. Corners alternate blue and green around each ring, and the midpoints of
 * the three rings are red, blue and green, so no side and no spoke is of one color.
 */
function fullBoard(): Record<number, Color> {
  const board: Record<number, Color> = {};
  const mids: Color[] = ['red', 'blue', 'green'];
  for (let ring = 0; ring < 3; ring++) {
    for (let i = 0; i < 8; i++) {
      const pos = ring * 8 + i;
      board[pos] = i % 2 === 1 ? mids[ring] : (i / 2) % 2 === 0 ? 'blue' : 'green';
    }
  }
  board[0] = 'red';
  delete board[2];
  return board;
}

/** The count the forecast gives for placing the first stone in hand at `pos`, and what the placement then seals. */
function forecastAndPlay(state: GameState, pos: number): { count: number; mills: number; vanished: number[] } {
  const score = previewPlace(state, 0, pos);
  if (!score) throw new Error(`No placement at ${pos}.`);
  const count = previewVanishing(state, { kind: 'place', hand: 0, to: pos }, score);
  const played = placeStone(state, 0, pos);
  expect(played.ok).toBe(true);
  return { count, mills: score.mills.length, vanished: played.vanished ?? [] };
}

describe('K229: the forecast under The Vanishing counts only the points that can be sealed', () => {
  it('promises nothing when the mill fills the last empty point', () => {
    const state = vanishing(fullBoard(), ['red']);
    expect(completeMillIds(state.board, state.engravings, boardOf(state.boardId))).toEqual([]);
    const { count, mills, vanished } = forecastAndPlay(state, 2);
    expect(mills).toBe(1);
    expect(count).toBe(0);
    expect(vanished).toEqual([]);
  });

  it('promises one point when a double mill leaves one empty point', () => {
    // 3 and 4 red too: placing at 2 closes 0·1·2 and 2·3·4. Point 16 is the only one left empty.
    const board: Record<number, Color> = { ...fullBoard(), 3: 'red', 4: 'red' };
    delete board[16];
    const { count, mills, vanished } = forecastAndPlay(vanishing(board, ['red']), 2);
    expect(mills).toBe(2);
    expect(count).toBe(1);
    expect(vanished).toEqual([16]);
  });

  it('counts the point an Ember leaves when it burns out', () => {
    const board: Record<number, Color | Stone> = { ...fullBoard(), 1: stone({ id: 'ember', color: 'red', intrinsic: 'ember' }) };
    const state = vanishing(board, ['red']);
    const score = previewPlace(state, 0, 2);
    expect(score?.removed).toContain('ember');
    const { count, vanished } = forecastAndPlay(state, 2);
    expect(count).toBe(1);
    expect(vanished).toEqual([1]);
  });

  it('counts the point a ghost leaves when it fades with the action', () => {
    const ghost: Stone = { id: 'ghost-x-16', color: 'blue', type: 'ordinary', baseValue: 10, spectral: true, ghostActions: 1 };
    const { count, vanished } = forecastAndPlay(vanishing({ ...fullBoard(), 16: ghost }, ['red']), 2);
    expect(count).toBe(1);
    expect(vanished).toEqual([16]);
  });

  it('promises one point a mill while there is room, as before', () => {
    const single = forecastAndPlay(vanishing({ 0: 'red', 1: 'red' }, ['red']), 2);
    expect(single.count).toBe(1);
    expect(single.vanished).toHaveLength(1);
    const double = forecastAndPlay(vanishing({ 0: 'red', 1: 'red', 3: 'red', 4: 'red' }, ['red']), 2);
    expect(double.mills).toBe(2);
    expect(double.count).toBe(2);
    expect(double.vanished).toHaveLength(2);
  });

  it('agrees with the slide it forecasts, and draws nothing', () => {
    // A slide leaves its own point empty: 3 to 2 closes 0·1·2 on a board with no other room.
    const board: Record<number, Color> = { ...fullBoard(), 3: 'red' };
    const state = vanishing(board, []);
    const before = JSON.stringify(state);
    const score = previewMove(state, 3, 2);
    expect(score?.mills).toHaveLength(1);
    const count = previewVanishing(state, { kind: 'move', from: 3, to: 2 }, score!);
    expect(JSON.stringify(state)).toBe(before);
    expect(count).toBe(1);
    expect(moveStone(state, 3, 2).vanished).toEqual([3]);
    // The engine's own count, read on the board the slide leaves, is the same.
    const slid = state.board.slice();
    [slid[2], slid[3]] = [slid[3], null];
    expect(vanishingSeals(measureOf(state), playGeometry(state), slid, score!)).toBe(1);
    // With no Vanishing there is nothing to count.
    expect(previewVanishing(lay(run(), board), { kind: 'move', from: 3, to: 2 }, previewMove(lay(run(), board), 3, 2)!)).toBe(0);
  });
});
