import { afterEach, describe, expect, it, vi } from 'vitest';
import { bestMark, keepNinth, loadDegrees, saveDegrees } from '../src/degrees';
import { openingTarget, sealSize } from '../src/game/degrees';
import { boardOf } from '../src/game/boards';
import { clearReward, targetExactForRound } from '../src/game/defs';
import { challengeFor, continueEndless, createRun, debugLayout, forceChallenge, leaveShop, placeStone, restartRound, restockShop, setTarget } from '../src/game/game';
import { loadAttempt, saveAttempt } from '../src/attempt';
import { createPlaylog } from '../src/playlog';

function at(round: number, degree: number) {
  let state = createRun(37, { degree, keepsakes: false, challenges: false });
  while (state.round < round) state = leaveShop(setTarget(state, 0));
  return state;
}

function memory() {
  const values = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
  });
}
afterEach(() => vi.unstubAllGlobals());

describe('the Degrees', () => {
  it('advances globally, keeps ordinary wins and never downgrades a pair', () => {
    memory();
    const book = loadDegrees(false);
    expect(book.unlocked).toBe(0);
    expect(keepNinth(book, 'classic', 'balance', 2)).toBe(false);
    expect(keepNinth(book, 'classic', 'balance', 0)).toBe(true);
    expect(keepNinth(book, 'classic', 'balance', 0)).toBe(false);
    for (let n = 1; n <= 9; n++) expect(keepNinth(book, 'nexus', 'prism', n)).toBe(n < 9);
    keepNinth(book, 'nexus', 'prism', 3);
    expect(saveDegrees(book)).toBe(true);
    const saved = loadDegrees(false);
    expect(saved.unlocked).toBe(9);
    expect(bestMark(saved, 'classic', 'balance')).toBe(0);
    expect(bestMark(saved, 'classic', 'prism')).toBe(-1);
    expect(bestMark(saved, 'nexus')).toBe(9);
    expect(bestMark(saved, undefined, 'prism')).toBe(9);
  });

  it('respects earlier victories without inventing pair records', () => {
    memory();
    expect(loadDegrees(true)).toEqual({ unlocked: 1, marks: {} });
    expect(createRun(1, { degree: 12 }).degree).toBe(0);
  });

  it('stacks economy, Auspices and action changes at the correct thresholds', () => {
    expect(createRun(1, { degree: 1, board: 'ascetic' }).money).toBe(5);
    expect(at(1, 0).money).toBe(4);
    expect(at(1, 9).money).toBe(3);
    expect(clearReward(4, 6)).toBe(9);
    expect(clearReward(4, 7)).toBe(8);
    expect(at(5, 4).auspices).toHaveLength(3);
    expect(at(5, 5).auspices).toHaveLength(2);
    expect(at(7, 7).actions).toBe(13);
    expect(at(7, 8).actions).toBe(12);
    expect(at(7, 9).auspices).toHaveLength(2);
    expect(at(9, 9).auspices).toHaveLength(3);
    for (const board of ['classic', 'fractured'] as const) {
      const shop = setTarget(createRun(15, { degree: 4, board }), 0);
      const free = restockShop(shop).state;
      expect(free.money).toBe(shop.money);
      expect(restockShop(free).state.money).toBe(shop.money - (board === 'classic' ? 3 : 2));
    }
  });

  it('only changes the scheduled Affliction rolls in IV and V at II', () => {
    const before = createRun(1, { degree: 1 });
    const after = { ...before, degree: 2 };
    for (const r of [2, 7, 8]) expect(challengeFor(after, r)).toEqual(challengeFor(before, r));
    for (const r of [4, 5]) {
      const triples = (degree: number) => Array.from({ length: 100 }, (_, seed) =>
        challengeFor({ ...before, degree, seed }, r)).filter(m => m.afflictions.length === 3).length;
      expect(triples(2)).toBeGreaterThan(triples(1));
    }
  });

  it('rounds each Seal from its base, with no effect Beyond', () => {
    for (const [r, values] of [
      [3, [1300, 1083, 867, 650]],
      [6, [7600, 6650, 5700, 4750, 3800]],
      [9, [25000, 22500, 20000, 17500, 15000, 12500]],
    ] as const) {
      expect(at(r, r - 1).target).toBe(values.at(-1));
      expect(at(r, r).target).toBe(values[0]);
      expect(values.map((_, i) => Number(openingTarget(r, 9, i)))).toEqual(values);
    }
    const hollow = forceChallenge(at(9, 9), { omens: ['hollow'] });
    expect(hollow.challenge.measure.omens).toContain('hollow');
    expect(hollow.target).toBe(25000);
    expect(sealSize(12, 9)).toBe(0);
    const won = setTarget(at(9, 9), 0);
    expect(won.phase).toBe('victory');
    expect(leaveShop(continueEndless(won)).targetExact).toBe(targetExactForRound(10));
  });

  it('counts two fresh lines, resumes exactly, and restores the Seal on restart', () => {
    memory();
    const ready = debugLayout(at(9, 9), 'double');
    const pos = ready.board.findIndex((stone, i) => !stone && boardOf('classic').millsAt[i].filter(id =>
      boardOf('classic').mills[id].every(p => p === i || ready.board[p])).length >= 2);
    const game = placeStone(ready, 0, pos).state;
    expect(game.targetExact).toBe('20000');
    expect(saveAttempt({ game, playlog: createPlaylog(), chain: 0, chainHeld: false, bestChain: 0, actionCount: 1, purchases: 0 })).toBe(true);
    const resumed = loadAttempt()!.game;
    expect(resumed.degree).toBe(9);
    expect(resumed.target).toBe(20000);
    expect(restartRound(resumed).target).toBe(25000);
  });

  it('can win on the action lowering the target and never credits a repeated line', () => {
    const ready = debugLayout(at(9, 9), 'simple');
    const atPoint = boardOf('classic').mills[0][2];
    const win = placeStone({ ...ready, score: 22499, scoreExact: '22499' }, 0, atPoint).state;
    expect(win.phase).toBe('victory');
    expect(win.lastMeasure?.target).toBe('22500');
    const repeat = placeStone({ ...ready, scoredLines: [0], target: 22500, targetExact: '22500' }, 0, atPoint);
    expect(repeat.ok).toBe(true);
    expect(repeat.state.target).toBe(22500);
  });
});
