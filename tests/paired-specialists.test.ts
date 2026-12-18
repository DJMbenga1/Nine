import { describe, expect, it } from 'vitest';
import { boardOf, BOARD_IDS, millsSharePosition, oppositeMill } from '../src/game/board';
import { createRun, forceChallenge, setTarget } from '../src/game/game';
import type { GameState, Stone } from '../src/game/types';
import { pairedOpening, pairPatterns, pairedRoles } from '../scripts/balance/solver/paired';
import { apply, fixed, replay, replayMiss, usedDouble } from '../scripts/balance/solver/replay';
import { solve } from '../scripts/balance/solver/search';
import { stone } from './helpers';

function table(n: number, extras: Partial<GameState> = {}) {
  const run = createRun(1, { board: 'classic', challenges: false, keepsakes: false });
  const pool = Array.from({ length: n }, (_, i) => stone({ id: 'r' + i, intrinsic: 'stone' }));
  return setTarget({ ...run, auspices: [], hand: pool.slice(0, 4), bag: pool.slice(4), ...extras }, 100000);
}

const deterministic = () => 0;

describe('planning a pair of standing mills', () => {
  it.each(BOARD_IDS)('uses the real opposites and connector gaps on %s', (board) => {
    const geo = boardOf(board);
    for (const role of pairedRoles) {
      const plans = pairPatterns(geo, role);
      expect(plans.length).toBeGreaterThan(0);
      for (const { a, b, span } of plans) {
        expect(millsSharePosition(a, b, geo)).toBe(false);
        if (role === 'reflection') {
          expect(oppositeMill(geo, a)).toBe(b);
          continue;
        }
        const { left, right, last, line } = span!;
        expect(geo.mills[a]).toContain(left);
        expect(geo.mills[b]).toContain(right);
        expect([...geo.mills[a], ...geo.mills[b]]).not.toContain(last);
        expect(new Set(geo.mills[line])).toEqual(new Set([left, right, last]));
      }
    }
  });

  it('uses five stones and an active Looking Glass for a Reflection', () => {
    const s = table(5);
    expect(pairedOpening(s, 'reflection', deterministic, 0)).toBeUndefined();
    s.engravings[0] = ['looking-glass'];
    const path = pairedOpening(s, 'reflection', deterministic, 0)!;
    expect(path.steps).toHaveLength(5);
    expect(path.state.roundFormationCounts).toMatchObject({ reflection: 1, double: 0 });
    expect(path.state.board[0]).toBeNull();
  });

  it('respects The Unison even if two reflected lines are available', () => {
    const s = table(6);
    const challenge = forceChallenge(s, { omens: ['unison'] }).challenge;
    expect(pairedOpening(s, 'reflection', deterministic, 0)?.state.reflectionAwarded).toBe(true);
    expect(pairedOpening({ ...s, challenge }, 'reflection', deterministic, 0)).toBeUndefined();
  });

  it('waits for separate supports and closes the gap last, with no Double Mill', () => {
    const s = table(7, { relics: ['the-abutments', 'the-keystone'] });
    const path = pairedOpening(s, 'bridge', deterministic, 0)!;
    let before = s;
    for (const step of path.steps) {
      const result = apply(before, step);
      expect(result.ok).toBe(true);
      expect(usedDouble(before, result)).toBe(false);
      if (result.state.roundFormationCounts.bridge) {
        expect(before.completedMills).toHaveLength(2);
        expect(before.memory.used).toContain('the-abutments');
        expect(result.score?.mills[0].joins).toEqual(before.completedMills);
        expect(result.score?.mills[0].multipliers.some((m) => m.relic === 'the-keystone')).toBe(true);
      }
      before = result.state;
    }
    expect(before.roundFormationCounts).toMatchObject({ bridge: 1, reflection: 1, double: 0 });
  });

  it('seeks offset supports when Reflection alone would end the Measure', () => {
    const opening = pairedOpening(setTarget(table(7), 125), 'bridge', deterministic, 0)!;
    expect(opening.state.phase).toBe('shop');
    expect(opening.state.roundFormationCounts).toMatchObject({ bridge: 1, reflection: 0, double: 0 });
  });

  it('uses a wild at a junction to span two different colors', () => {
    const s = table(7);
    const paint = (x: Stone, i: number): Stone => ({ ...x, color: i === 2 ? 'prismatic' : 'blue' });
    s.bag = s.bag.map(paint);
    const opening = pairedOpening(s, 'bridge', deterministic, 0)!;
    expect(opening.state.roundFormationCounts).toMatchObject({ simple: 2, bridge: 1, reflection: 0 });
    expect(opening.steps.filter((step) => step.move[0] === 'place')).toHaveLength(7);
  });

  it('can close a Bridge with free Chalk after six placements', () => {
    const path = pairedOpening(table(6, { relics: ['chalk'] }), 'bridge', deterministic, 0)!;
    expect(path.steps.at(-1)?.move[0]).toBe('chalk');
    expect(path.state.roundFormationCounts).toMatchObject({ bridge: 1, double: 0 });
  });

  it.each(pairedRoles)('retains a verifiable miss separately from a victory for %s', (role) => {
    const miss = solve(1, 1, fixed, role);
    if (miss.status !== 'unresolved' || !miss.nearMiss) throw new Error('Expected a diagnostic route');
    const { nearMiss, furthest, closest } = miss;
    expect(replayMiss(nearMiss, furthest, closest).totalDoubles).toBe(0);
    expect(() => replayMiss(nearMiss, furthest, closest + 1)).toThrow('Invalid unresolved route');
    expect(() => replay(nearMiss, undefined, true)).toThrow('No Ninth victory');
  });
});
