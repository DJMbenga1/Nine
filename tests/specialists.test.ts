import { describe, expect, it } from 'vitest';
import { Path } from '../scripts/balance/solver/play';
import { apply, replay, start, usedDouble } from '../scripts/balance/solver/replay';
import { fixed, roles, solve } from '../scripts/balance/solver/search';
import type { Role } from '../scripts/balance/solver/specialists';

describe('matched specialists', () => {
  const fixtures: Record<Role, number> = {
    general: 49,
    restoration: 1,
    linked: 65,
    exchange: 1,
    small: 2,
    relics: 6,
    monochrome: 145,
    fallback: 27,
    reflection: 137,
    bridge: 1,
    spectrum: 5,
  };

  it.each(roles)('replays a legal win with no doubles for %s', (role) => {
    const seed = fixtures[role];
    const win = solve(seed, 1, fixed, role);
    if (win.status !== 'win') throw new Error('Expected a win');
    expect(win.route).toMatchObject({ seed, ...fixed });
    const report = replay(
      JSON.parse(JSON.stringify(win.route)),
      (before, step, after) => {
        if (after.phase !== 'victory') return;
        expect(after.totalDoubles).toBe(0);
        if (role === 'reflection' || role === 'bridge' || role === 'spectrum')
          expect(after.formationCounts[role]).toBeGreaterThanOrEqual(6);
        if (role === 'restoration' || role === 'linked' || role === 'exchange') {
          expect(after.formationCounts[role]).toBeGreaterThan(0);
        }
      },
      true,
    );
    expect(report).toEqual(win.report);
    expect(report.measures).toHaveLength(9);
    expect(report.measures.every((m) => m.doubles === 0)).toBe(true);
  });

  it('blocks a double before committing it and independently rejects the same replay', () => {
    // From the archived first Measure on seed 1. The fourth placement closes two lines.
    const path = new Path(start({ seed: 1, ...fixed }), true);
    for (const [hand, point] of [
      [1, 7],
      [0, 23],
      [0, 31],
    ])
      expect(path.take(['place', hand, point])).toBe(true);
    const before = path.state;
    const close = { move: ['place', 1, 15] as ['place', number, number] };
    const result = apply(before, close);
    expect(result.ok).toBe(true);
    expect(result.score?.double).toBe(true);
    expect(usedDouble(before, { ...result, state: before })).toBe(true);
    expect(path.take(close.move)).toBe(false);
    expect(path.state).toBe(before);
    expect(path.steps).toHaveLength(3);
    expect(() => replay({ seed: 1, ...fixed, steps: [...path.steps, close] }, undefined, true)).toThrow(
      'Double Mill',
    );
  });

  it('keeps a missed route unresolved and extends the same search', () => {
    expect(solve(19, 1, fixed, 'exchange')).toMatchObject({ status: 'unresolved', attempts: 1 });
    const second = solve(19, 2, fixed, 'exchange');
    expect(second).toMatchObject({ status: 'win', attempts: 2 });
    expect(solve(19, 8, fixed, 'exchange')).toEqual(second);
  });
});
