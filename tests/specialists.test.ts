import { describe, expect, it } from 'vitest';
import { Path } from '../scripts/balance/solver/play';
import { apply, replay, start, usedDouble } from '../scripts/balance/solver/replay';
import { fixed, roles, solve } from '../scripts/balance/solver/search';
import type { Role } from '../scripts/balance/solver/specialists';

describe('matched specialists', () => {
  const fixtures: Record<Role, number> = {
    general: 7,
    restoration: 2,
    linked: 2,
    exchange: 11,
    small: 1,
    relics: 7,
    monochrome: 3,
    fallback: 12,
    reflection: 10,
    bridge: 9,
    spectrum: 8,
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
    // Seed 1's first Measure. The fourth placement closes two lines.
    const path = new Path(start({ seed: 1, ...fixed }), true);
    for (const [hand, point] of [
      [1, 7],
      [1, 23],
      [2, 31],
    ])
      expect(path.take(['place', hand, point])).toBe(true);
    const before = path.state;
    const close = { move: ['place', 3, 15] as ['place', number, number] };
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
    // This deal in the expanded Workshop misses on the first search and wins on the second.
    const seed = 15;
    expect(solve(seed, 1, fixed, 'exchange')).toMatchObject({ status: 'unresolved', attempts: 1 });
    const second = solve(seed, 2, fixed, 'exchange');
    expect(second).toMatchObject({ status: 'win', attempts: 2 });
    expect(solve(seed, 8, fixed, 'exchange')).toEqual(second);
  });
});
