import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { loadAttempt, saveAttempt, type Attempt } from '../src/attempt';
import { createRun, endRound, leaveShop, placeStone } from '../src/game/game';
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

  it('resumes with the same board, hand and next draw', () => {
    expect(loadAttempt()).toBeNull();
    const run = attempt();
    expect(run.game.board[0]).toBeTruthy();
    expect(saveAttempt(run)).toBe(true);
    const saved = loadAttempt()!;
    expect(saved).toEqual(run);
    expect(placeStone(saved.game, 0, 1)).toEqual(placeStone(run.game, 0, 1));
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
    for (const value of ['{', '{"version":1}', JSON.stringify({ version: 2, attempt: attempt() })]) {
      storage.set(key, value);
      expect(loadAttempt()).toBeNull();
    }
    vi.stubGlobal('localStorage', undefined);
    expect(loadAttempt()).toBeNull();
    expect(saveAttempt(attempt())).toBe(false);
  });
});
