import { describe, expect, it } from 'vitest';
import { createRun, moveStone, moveTargets, placeStone, placementTargets, previewMove, previewPlace } from '../src/game/game';
import { toBig } from '../src/game/points';
import type { ActionResult, GameState } from '../src/game/types';
import {
  STAGED, classify, crossingOf, joltOf, millTiming, notesOf, paceOf, quicken, ratio, readAction, readOf, remember, rollOf, shownTier, surgeTier,
  tempoScale, verdictOf, type ActionShape, type Level,
} from '../src/intensity';

const quiet: ActionShape = { points: 0n, mills: 0, formations: [], board: [], factor: 1, depth: 0, relics: 0, boons: 0, kept: false };
const simple = (points: bigint, extra: Partial<ActionShape> = {}): ActionShape => ({ ...quiet, points, mills: 1, formations: ['simple'], ...extra });
const fresh = (target: bigint) => ({ target, recent: [] as number[] });

describe('the intensity hierarchy', () => {
  it('saves the longest pause for the final line of a spectacular score', () => {
    const ordinary = millTiming(2, true);
    const large = millTiming(5, true);
    const peak = millTiming(6, true);
    expect(ordinary.stone).toBeLessThan(large.stone);
    expect(ordinary.finish).toBeLessThan(large.finish);
    expect(large.finish).toBeLessThan(peak.finish);
    expect(millTiming(6, false).finish).toBeLessThan(large.finish);
    expect(millTiming(6, false).finish).toBeGreaterThan(peak.factor);
  });

  it('uses part of the existing final hold for one heavy landing', () => {
    for (const level of [1, 2, 3, 4, 5, 6] as const) {
      expect(millTiming(level, false).windup).toBe(0);
      const { windup, finish } = millTiming(level, true);
      if (level < 5) expect(windup).toBe(0);
      else {
        expect(windup).toBeGreaterThan(0);
        expect(finish - windup).toBeGreaterThanOrEqual(750);
      }
    }
    expect(millTiming(6, true).windup).toBeGreaterThan(millTiming(5, true).windup);
  });

  it('reads an action that scored nothing as the quietest, unless something was kept', () => {
    expect(classify(quiet, fresh(1000n)).level).toBe(1);
    expect(classify({ ...quiet, kept: true }, fresh(1000n)).level).toBe(3);
  });

  it('never ranks a larger share of the target lower, all else equal', () => {
    let last: Level = 1;
    for (const points of [1n, 50n, 120n, 260n, 520n, 1000n, 1600n, 2600n, 9000n]) {
      const level = classify(simple(points), fresh(1000n)).level;
      expect(level).toBeGreaterThanOrEqual(last);
      last = level;
    }
    expect(classify(simple(40n), fresh(1000n)).level).toBe(2);
    expect(classify(simple(3000n), fresh(1000n)).level).toBe(6);
  });

  it('keeps the highest level for actions that are truly extraordinary', () => {
    // A whole target in one action is exceptional, but not the very top without more.
    expect(classify(simple(1100n), fresh(1000n)).level).toBe(5);
    expect(classify(simple(2600n), fresh(1000n)).level).toBe(6);
    // A crafted action, several lines with heavy multipliers, reaches the top a little sooner.
    const crafted = { ...simple(1600n), mills: 3, formations: ['double', 'double', 'double'] as ActionShape['formations'], factor: 12, depth: 2, relics: 4 };
    expect(classify(crafted, fresh(1000n)).level).toBe(6);
  });

  it('lifts a difficult formation or a deep multiplier above an ordinary mill of the same size', () => {
    const plain = classify(simple(80n), fresh(1000n)).level;
    expect(classify(simple(80n, { formations: ['bridge'] }), fresh(1000n)).level).toBeGreaterThan(plain);
    expect(classify(simple(80n, { factor: 4 }), fresh(1000n)).level).toBeGreaterThan(plain);
  });

  it('grows used to a practitioner\'s usual size of action, so a habitual great action is not always the greatest', () => {
    const shape = simple(3000n);
    expect(classify(shape, fresh(1000n)).level).toBe(6);
    expect(classify(shape, { target: 1000n, recent: [3, 3.2, 2.9, 3.1] }).level).toBe(5);
    // One step at most: a habitual whole-target action is still notable.
    expect(classify(simple(1100n), { target: 1000n, recent: [1.1, 1, 1.2, 1.1] }).level).toBe(4);
    // Too little history to judge by: nothing is damped.
    expect(classify(shape, { target: 1000n, recent: [3, 3] }).level).toBe(6);
  });

  it('reads, and never writes, the history it is given', () => {
    const recent = [0.2, 0.4, 0.3];
    const copy = recent.slice();
    classify(simple(900n), { target: 1000n, recent });
    expect(recent).toEqual(copy);
    const next = remember(recent, 0.5, 3);
    expect(next).toEqual([0.4, 0.3, 0.5]);
    expect(recent).toEqual(copy);
  });

  it('measures shares exactly with figures far beyond a float', () => {
    const target = 10n ** 40n;
    expect(ratio(target * 3n, target)).toBeCloseTo(3, 6);
    expect(ratio(target / 4n, target)).toBeCloseTo(0.25, 6);
    expect(ratio(5n, 0n)).toBeGreaterThan(0);
    expect(crossingOf(1_050n, 1_000n)).toBe('narrow');
    expect(crossingOf(1_300n, 1_000n)).toBe('clear');
    expect(crossingOf(2_000n, 1_000n)).toBe('overwhelming');
  });

  it('answers an ordinary mill without shaking the board, whatever the build\'s strain', () => {
    for (const tier of [0, 1, 2, 3, 4] as const) {
      expect(joltOf(1, tier)).toBe(0);
      expect(joltOf(2, tier)).toBe(0);
      expect(joltOf(6, tier)).toBeGreaterThan(joltOf(4, tier));
      expect(notesOf(2, tier)).toBeLessThanOrEqual(1);
    }
    expect(surgeTier(2)).toBe(0);
    expect(surgeTier(6)).toBe(4);
    // A surge lifts the apparatus for a moment; it never lowers the build's own tier.
    expect(shownTier(4, 2)).toBe(4);
    expect(shownTier(1, 6)).toBe(4);
  });

  it('plays an ordinary action briskly and gives a great one room, and quickens a long run', () => {
    expect(paceOf(2)).toBeLessThan(paceOf(6));
    expect(rollOf(2)).toBeLessThan(rollOf(6));
    for (let step = 1; step < 40; step++) expect(quicken(step)).toBeLessThanOrEqual(quicken(step - 1));
    expect(quicken(100)).toBeGreaterThanOrEqual(0.35);
    // A staged action's later beats keep a higher floor, so they still come one at a time.
    expect(quicken(100, 0.6)).toBe(0.6);
    expect(quicken(0, 0.6)).toBe(1);
  });

  it('keeps Brisk quick for an ordinary action and gives a great one most of its room', () => {
    // Ordinary and meaningful actions keep Brisk's two fifths, exactly as before.
    for (const level of [1, 2, 3] as Level[]) expect(tempoScale('brisk', level)).toBe(0.4);
    let last = 0;
    for (const level of [1, 2, 3, 4, 5, 6] as Level[]) {
      const scale = tempoScale('brisk', level);
      expect(scale).toBeGreaterThanOrEqual(last);
      expect(scale).toBeLessThan(1);
      expect(tempoScale('measured', level)).toBe(1);
      expect(tempoScale('immediate', level)).toBe(0);
      last = scale;
    }
  });

  it('stages a great action, line by line, and holds each total long enough to be read', () => {
    expect(STAGED).toBe(4);
    for (const level of [1, 2, 3] as Level[]) expect(readOf(level)).toBe(0);
    expect(readOf(4)).toBeGreaterThan(0);
    expect(readOf(4)).toBeLessThan(readOf(5));
    expect(readOf(5)).toBeLessThan(readOf(6));
    // At Brisk a great line's total stands for over half a second.
    expect(readOf(6) * tempoScale('brisk', 6)).toBeGreaterThan(500);
  });

  it('holds on the action that ends a Measure before its record covers the board, longer for a greater one', () => {
    for (const tempo of ['measured', 'brisk', 'immediate'] as const) {
      // Long enough to see, at every tempo: the old hold was 620 ms before tempo, 372 ms at Brisk.
      for (const level of [1, 2, 3, 4, 5, 6] as Level[]) expect(verdictOf(tempo, level)).toBeGreaterThanOrEqual(700);
      for (const level of [2, 3, 4, 5] as Level[]) expect(verdictOf(tempo, (level + 1) as Level)).toBeGreaterThanOrEqual(verdictOf(tempo, level));
    }
    expect(verdictOf('brisk', 2)).toBeGreaterThanOrEqual(1000);
    expect(verdictOf('brisk', 6)).toBeGreaterThan(verdictOf('brisk', 2));
    expect(verdictOf('measured', 6)).toBeGreaterThan(verdictOf('brisk', 6));
    expect(verdictOf('immediate', 6)).toBeLessThan(verdictOf('brisk', 2));
  });
});

/** Every legal placement and slide, previewed, the way the table's forecast reads them. */
function previewAll(state: GameState): number {
  let seen = 0;
  for (let index = 0; index < state.hand.length; index++) {
    for (const pos of placementTargets(state, index)) {
      const score = previewPlace(state, index, pos);
      if (score) readAction(score, { target: toBig(state.targetExact || state.target), recent: [0.4, 0.2, 0.9] });
      seen += 1;
    }
  }
  for (let from = 0; from < state.board.length; from++) {
    if (!state.board[from]) continue;
    for (const to of moveTargets(state, from)) {
      const score = previewMove(state, from, to);
      if (score) readAction(score, { target: toBig(state.targetExact || state.target), recent: [] });
      seen += 1;
    }
  }
  return seen;
}

function bestPlacement(state: GameState): ActionResult | null {
  let best: { index: number; pos: number; points: number } | null = null;
  for (let index = 0; index < state.hand.length; index++) {
    for (const pos of placementTargets(state, index)) {
      const points = previewPlace(state, index, pos)?.points ?? 0;
      if (!best || points > best.points) best = { index, pos, points };
    }
  }
  if (best) return placeStone(state, best.index, best.pos);
  for (let from = 0; from < state.board.length; from++) {
    if (!state.board[from]) continue;
    const to = moveTargets(state, from)[0];
    if (to != null) return moveStone(state, from, to);
  }
  return null;
}

describe('forecasts are pure', () => {
  it('leave the state untouched and draw nothing from the seed, so play is identical with or without them', () => {
    for (const seed of [3, 41, 977, 0xbeef]) {
      let looked = createRun(seed, { board: 'classic', instrument: 'astrolabe' });
      let blind = createRun(seed, { board: 'classic', instrument: 'astrolabe' });
      for (let turn = 0; turn < 14 && looked.phase === 'playing'; turn++) {
        const before = JSON.stringify(looked);
        expect(previewAll(looked)).toBeGreaterThan(0);
        // Previewing every move changed nothing, the seed's position included.
        expect(JSON.stringify(looked)).toBe(before);
        const a = bestPlacement(looked);
        const b = bestPlacement(blind);
        if (!a || !b) break;
        expect(JSON.stringify(a.state)).toBe(JSON.stringify(b.state));
        expect(a.score?.exact).toBe(b.score?.exact);
        looked = a.state;
        blind = b.state;
      }
    }
  });

  it('reads the same level for the same action, however often it is read', () => {
    const state = createRun(7, { board: 'classic', instrument: 'astrolabe' });
    const score = previewPlace(state, 0, placementTargets(state, 0)[0]);
    const context = { target: toBig(state.targetExact || state.target), recent: [0.3, 0.5, 0.2, 0.8] };
    const first = readAction(score, context);
    for (let i = 0; i < 5; i++) expect(readAction(score, context)).toEqual(first);
  });
});
