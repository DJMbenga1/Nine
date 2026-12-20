import { describe, expect, it } from 'vitest';
import { fixed, solve, setups } from '../scripts/balance/solver/search';
import { replay, start, type Route } from '../scripts/balance/solver/replay';
import { BOARD_IDS } from '../src/game/board';
import { INSTRUMENT_IDS } from '../src/game/instruments';

describe('seed solver', () => {
  it('keeps a search miss unresolved and can win the same seed with more planning', () => {
    const short = solve(10, 1, fixed);
    expect(short).toMatchObject({ status: 'unresolved', attempts: 1 });
    const longer = solve(10, 16, fixed);
    if (longer.status !== 'win') throw new Error('Expected a route on seed 10');
    expect(longer.firstStop).toBe(short.firstStop);
    expect(longer.route).toMatchObject({ seed: 10, ...fixed });
    expect(solve(10, longer.attempts, fixed)).toEqual(longer);
    expect(longer.report.targets).toEqual([125, 300, 650, 1250, 2200, 3800, 6500, 9500, 12500]);
    const route: Route = JSON.parse(JSON.stringify(longer.route));
    const phases: number[] = [];
    const result = replay(route, (before, _step, after) => {
      if (before.phase === 'playing' && after.phase !== before.phase) phases.push(before.round);
    });
    expect(phases).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(result).toEqual(longer.report);
    for (const m of result.measures) {
      expect(BigInt(m.score)).toBeGreaterThanOrEqual(BigInt(result.targets[m.round - 1]));
    }
  });

  it('verifies the reduced targets of all three Seals on Degree IX', () => {
    const win = solve(6, 32, { ...fixed, degree: 9 });
    if (win.status !== 'win') throw new Error('Expected a Degree IX route');
    expect(win.route.degree).toBe(9);
    const seals = replay(win.route).measures.filter(m => m.round % 3 === 0);
    expect(seals.map(m => m.target)).toEqual(['867', '5700', '20000']);
    expect(() => replay({ ...win.route, degree: 10 })).toThrow('Invalid preparation');
  });

  it('rejects illegal, malformed, truncated and extended routes', () => {
    const win = solve(1, 16);
    if (win.status !== 'win') throw new Error('Expected a route');
    const { route } = win;
    expect(() => replay({ ...route, steps: [{ move: ['leave'] }] })).toThrow('Illegal decision');
    expect(() => replay({ ...route, steps: [{ move: ['place', 0, -1] }] })).toThrow('Invalid decision');
    expect(() => replay({ ...route, steps: route.steps.slice(0, -1) })).toThrow('No Ninth victory');
    expect(() => replay({ ...route, steps: [...route.steps, { move: ['end'] }] })).toThrow('Decision after the end');
    expect(() => replay({ ...route, steps: [{ ...route.steps[0], invest: ['s01'] }] })).toThrow('Invalid Malachite');
  });

  it('supports every preparation, all 32-bit seeds and the ordinary challenge rules', () => {
    expect(new Set(setups.map((x) => x.board + '/' + x.instrument)).size).toBe(
      BOARD_IDS.length * INSTRUMENT_IDS.length,
    );
    for (const setup of setups) {
      const s = start({ seed: 0xffffffff, ...setup });
      expect(s).toMatchObject({
        seed: 0xffffffff,
        degree: 0,
        boardId: setup.board,
        instrumentId: setup.instrument,
        challenge: { enabled: true },
      });
    }
    expect(start({ seed: 0, ...fixed }).seed).toBe(0);
    expect(() => start({ seed: 2 ** 32, ...fixed })).toThrow('Invalid preparation');
    expect(() => solve(1, 0)).toThrow('budget');
  });
});
