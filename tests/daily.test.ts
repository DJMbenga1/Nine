import { expect, it, vi } from 'vitest';
import { challenge, result, utcDay } from '../src/daily';
import { AttemptSlot, loadAttempt } from '../src/attempt';
import { createRun } from '../src/game/game';
import { createPlaylog, observe } from '../src/playlog';

it('rotates on UTC midnight independently of local timezone', () => {
  const date = (time: string) => challenge(utcDay(new Date(time)));
  expect(date('2026-12-28T16:00:00-08:00')).toEqual(date('2026-12-29T23:59:59Z'));
  expect(date('2026-12-29T23:59:59Z').seed).not.toBe(date('2026-12-30T00:00:00Z').seed);
});

it('isolates the daily save, resumes the same deal and leaves the regular save intact', () => {
  const data = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => data.set(k, v),
    removeItem: (k: string) => data.delete(k),
  });
  try {
    const setup = challenge('2026-12-29');
    const make = (seed: number) => {
      const game = createRun(seed, setup);
      const playlog = createPlaylog();
      observe(playlog, game);
      return { game, playlog, chain: 0, chainHeld: false, actionCount: 0, bestChain: 0, purchases: 0 };
    };
    const daily = new AttemptSlot('ninefold-daily-test');
    expect(new AttemptSlot().save(make(123))).toBe(true);
    expect(daily.open()).toBeNull();
    expect(daily.save(make(setup.seed))).toBe(true);
    expect(new AttemptSlot('ninefold-daily-test').open()?.game.hand).toEqual(make(setup.seed).game.hand);
    expect(daily.abandon()).toBe(true);
    expect(loadAttempt()?.game.seed).toBe(123);
  } finally { vi.unstubAllGlobals(); }
});

it('counts a lost Measure for points only, preserving exact integers', () => {
  const day = '2026-12-29';
  const score = { ...challenge(day), victory: false, scores: ['9007199254740992', '1'] };
  expect(result(score, day)).toEqual({ kept: 1, total: '9007199254740993' });
  expect(() => result({ ...score, victory: true }, day)).toThrow();
  expect(() => result(score, '2026-12-30')).toThrow();
});
