import { firstLesson, lessonHint } from '../src/lesson';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { loadAttempt, saveAttempt, type Attempt } from '../src/attempt';
import { createRun, debugLayout, endRound, leaveShop, placeStone } from '../src/game/game';
import { reckon, totalOf } from '../src/reckoning';
import { createPlaylog } from '../src/playlog';

function attempt(): Attempt {
  const game = placeStone(createRun(42), 0, 0).state;
  return { game, playlog: createPlaylog(), chain: 1, chainHeld: true, bestChain: 2, actionCount: 1, purchases: 0 };
}

describe('saved Attempt', () => {
  const storage = new Map<string, string>();
  beforeEach(() => {
    storage.clear();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => storage.set(key, value),
      removeItem: (key: string) => storage.delete(key),
    });
  });
  afterEach(() => { vi.unstubAllGlobals(); });

  it('keeps desktop progress separate without changing browser saves', () => {
    const run = attempt();
    saveAttempt(run);
    const browserKey = [...storage.keys()][0];
    const desktop = new Map<string, string>();
    vi.stubGlobal('window', { ninefoldStorage: {
      getItem: (key: string) => desktop.get(key) ?? null,
      setItem: (key: string, value: string) => desktop.set(key, value),
      removeItem: (key: string) => desktop.delete(key),
    } });
    expect(loadAttempt()).toBeNull();
    expect(saveAttempt(run)).toBe(true);
    expect(desktop.get('ninefold-attempt-standard')).toBe(storage.get(browserKey));
    expect(loadAttempt()).toEqual(run);
    saveAttempt(null);
    expect(desktop.size).toBe(0);
    expect(storage.has(browserKey)).toBe(true);
  });

  it('resumes a lesson from the actual board without resetting the hand', () => {
    const game = placeStone(firstLesson(), 0, 0).state;
    expect(saveAttempt({ ...attempt(), game })).toBe(true);
    const resumed = loadAttempt()!.game;
    expect(resumed.hand).toEqual(game.hand);
    expect(lessonHint(resumed)?.points).toEqual([1, 2]);
  });

  it('resumes with the same board, hand and next draw', () => {
    expect(loadAttempt()).toBeNull();
    const run = attempt();
    expect(run.game.board[0]).toBeTruthy();
    expect(saveAttempt(run)).toBe(true);
    const saved = loadAttempt()!;
    expect(saved).toEqual(run);
    expect(placeStone(saved.game, 0, 1)).toEqual(placeStone(run.game, 0, 1));
  });

  it('carries old formation progress over without confusing the new relic with Reflection', () => {
    const run = attempt();
    run.game.mastery.reflection = 5;
    run.game.progress!.practice.reflection = 2;
    run.game.progress!.breakthroughs.reflection = 2;
    run.game.reflectionAwarded = true;
    saveAttempt(run);
    const [key, raw] = [...storage.entries()][0];
    const old = JSON.parse(raw.replaceAll('reflection', 'equilibrium'));
    old.version = 1;
    storage.set(key, JSON.stringify(old));
    const migrated = loadAttempt()!;
    expect(migrated).toEqual(run);
    migrated.game.relics = ['equilibrium'];
    migrated.game.memory.equilibriumActive = true;
    saveAttempt(migrated);
    expect(loadAttempt()).toEqual(migrated);
  });

  it('restores the standard target in a saved Hollow Ninth without restarting it', () => {
    const run = attempt();
    const game = run.game;
    game.round = game.challenge.measure.round = 9;
    game.challenge.measure.omens = ['hollow'];
    game.target = 2050;
    game.targetExact = '2050';
    expect(saveAttempt(run)).toBe(true);
    expect(loadAttempt()?.game).toEqual({ ...game, target: 5000, targetExact: '5000' });
  });

  it('preserves exact scoring beats across a save and reload', () => {
    const run = attempt();
    const game = debugLayout(createRun(42, { challenges: false }), 'simple');
    const result = placeStone(game, 0, 2);
    const record = {
      beats: reckon(result), board: result.snapshot!.board, before: '0', after: result.state.scoreExact,
      total: result.score!.exact, round: 1, action: 1, motion: result.motion!, mastery: result.state.mastery,
    };
    expect(totalOf(record.beats)).toBeGreaterThan(0n);
    expect(saveAttempt({ ...run, game: result.state, bestActions: [record] })).toBe(true);
    const restored = loadAttempt()!.bestActions![0];
    expect(restored).toEqual(record);
    expect(totalOf(restored.beats)).toBe(BigInt(record.total));
  });

  it('keeps Workshop offers and the next Measure', () => {
    const run = attempt();
    const game = endRound({ ...run.game, score: run.game.target, scoreExact: run.game.targetExact });
    expect(game.phase).toBe('shop');
    saveAttempt({ ...run, game });
    const saved = loadAttempt()!;
    expect(saved.game.shop).toEqual(game.shop);
    expect(leaveShop(saved.game)).toEqual(leaveShop(game));
  });

  it('rejects damaged game data before Continue and leaves the original save intact', () => {
    const run = attempt();
    saveAttempt(run);
    const [key, raw] = [...storage.entries()][0];
    for (const change of [
      { relics: ['missing-relic'] }, { scoreExact: 1 }, { hand: [null] },
      { hand: [{ ...run.game.hand[0], enhancements: ['unknown'] }] },
      { bag: [...run.game.bag, run.game.hand[0]] },
      { engravings: run.game.engravings.map((marks, i) => i ? marks : ['unknown']) },
      { phase: 'shop', shop: { stock: [] } },
    ]) {
      const data = JSON.parse(raw);
      Object.assign(data.attempt.game, change);
      const corrupted = JSON.stringify(data);
      storage.set(key, corrupted);
      expect(loadAttempt()).toBeNull();
      expect(storage.get(key)).toBe(corrupted);
    }
  });

  it('recovers the run and intact records when an optional score receipt is damaged', () => {
    const run = attempt();
    const result = placeStone(debugLayout(createRun(42, { challenges: false }), 'simple'), 0, 2);
    const record = {
      beats: reckon(result), board: result.snapshot!.board, before: '0', after: result.state.scoreExact,
      total: result.score!.exact, round: 1, action: 1, motion: result.motion!, mastery: result.state.mastery,
    };
    saveAttempt({ ...run, bestActions: [record, record] });
    const [key, raw] = [...storage.entries()][0];
    const data = JSON.parse(raw);
    const mill = data.attempt.bestActions[0].beats.find((b: { kind: string }) => b.kind === 'mill');
    for (const points of [{ $points: 'oops' }, 20, { $points: '999' }]) {
      mill.points = points;
      storage.set(key, JSON.stringify(data));
      expect(loadAttempt()).toEqual({ ...run, bestActions: [record] });
    }
  });

  it('clears abandoned and finished runs', () => {
    const run = attempt();
    for (const phase of ['victory', 'defeat', null] as const) {
      saveAttempt(run);
      saveAttempt(phase ? { ...run, game: { ...run.game, phase } } : null);
      expect(storage.size).toBe(0);
    }
  });

  it('ignores damaged or incompatible saves and handles blocked storage', () => {
    saveAttempt(attempt());
    const [key] = storage.keys();
    for (const value of ['{', '{"version":1}', JSON.stringify({ version: 3, attempt: attempt() })]) {
      storage.set(key, value);
      expect(loadAttempt()).toBeNull();
    }
    vi.stubGlobal('localStorage', undefined);
    expect(loadAttempt()).toBeNull();
    expect(saveAttempt(attempt())).toBe(false);
  });
});
