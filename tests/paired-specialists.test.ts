import { describe, expect, it } from 'vitest';
import { boardOf, BOARD_IDS, millsSharePosition, oppositeMill } from '../src/game/board';
import { createRun, forceChallenge, setTarget } from '../src/game/game';
import type { GameState, Stone } from '../src/game/types';
import { otherFormation, pairedOpening, pairPatterns, pairedRoles } from '../scripts/balance/solver/paired';
import { Path } from '../scripts/balance/solver/play';
import { apply, fixed, replay, replayMiss, usedDouble, usedFormation } from '../scripts/balance/solver/replay';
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

  it('plans opposite mills in different colors with The Dichroscope and honors the Reflection ban', () => {
    const s = table(6);
    for (const entry of [s.hand[3], ...s.bag]) entry.color = 'blue';
    expect(pairedOpening(s, 'reflection', deterministic, 0)).toBeUndefined();
    s.relics = ['the-dichroscope'];
    const path = pairedOpening(s, 'reflection', deterministic, 0)!;
    expect(path.state.roundFormationCounts).toMatchObject({ reflection: 1, double: 0 });

    const bridge = table(7, { relics: ['the-dichroscope'] });
    bridge.bag = bridge.bag.map((x, i) => ({ ...x, color: i === 2 ? 'prismatic' : 'blue' }));
    const isolated = pairedOpening(bridge, 'bridge', deterministic, 0, 'reflection')!;
    expect(isolated.state.roundFormationCounts).toMatchObject({ bridge: 1, reflection: 0, double: 0 });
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
    const miss = solve(role === 'bridge' ? 3 : 2, 1, fixed, role);
    if (miss.status !== 'unresolved' || !miss.nearMiss) throw new Error('Expected a diagnostic route');
    const { nearMiss, furthest, closest } = miss;
    expect(replayMiss(nearMiss, furthest, closest).totalDoubles).toBe(0);
    expect(() => replayMiss(nearMiss, furthest, closest + 1)).toThrow('Invalid unresolved route');
    expect(() => replay(nearMiss, undefined, true)).toThrow('No Ninth victory');
  });
});

describe('isolating Bridge and Reflection', () => {
  it('finds offset supports when a mirrored opening would score Reflection', () => {
    const s = table(7);
    const paired = pairedOpening(s, 'bridge', deterministic, 0)!;
    const isolated = pairedOpening(s, 'bridge', deterministic, 0, 'reflection')!;
    expect(paired.state.roundFormationCounts).toMatchObject({ reflection: 1, bridge: 1 });
    expect(isolated.state.roundFormationCounts).toMatchObject({ reflection: 0, bridge: 1, double: 0 });
    expect(() => isolated.append(paired)).toThrow('Unchecked path');
  });

  it.each(pairedRoles)('rejects the move that scores %s even if its counters reset', (banned) => {
    const s = table(7);
    const plan = pairedOpening(s, 'bridge', deterministic, 0)!;
    const path = new Path(s, true, banned);
    for (const step of plan.steps) {
      const before = path.state;
      const result = apply(before, step);
      if (result.state.formationCounts[banned]) {
        expect(usedFormation(before, { ...result, state: before }, banned)).toBe(true);
        expect(path.take(step.move)).toBe(false);
        expect(path.state).toBe(before);
        return;
      }
      expect(path.take(step.move)).toBe(true);
    }
    throw new Error('The control should have scored both formations');
  });

  it.each(pairedRoles)('replays an isolated %s win and rejects an incorrect ban', (role) => {
    const banned = otherFormation(role);
    const result = solve(role === 'bridge' ? 6 : 145, 1, fixed, role, true);
    if (result.status !== 'win') throw new Error('Expected a win');
    expect(result.route.banned).toBe(banned);
    const report = replay(result.route, (before, step, after) => {
      if (after.phase !== 'victory') return;
      expect(after.formationCounts[role]).toBeGreaterThanOrEqual(6);
      expect(after.formationCounts[banned]).toBe(0);
      expect(after.totalDoubles).toBe(0);
    });
    expect(report).toEqual(result.report);
    expect(() => replay({ ...result.route, banned: role })).toThrow('Banned ' + role);
  });

  it.each(pairedRoles)('checks the banned formation in unresolved %s routes too', (role) => {
    const result = solve(2, 1, fixed, role, true);
    if (result.status !== 'unresolved' || !result.nearMiss) throw new Error('Expected an unresolved route');
    const { nearMiss, furthest, closest } = result;
    expect(nearMiss.banned).toBe(otherFormation(role));
    const end = replayMiss(nearMiss, furthest, closest);
    expect(end.formationCounts[otherFormation(role)]).toBe(0);
    expect(() => replayMiss({ ...nearMiss, banned: role }, furthest, closest)).toThrow('Banned ' + role);
  });

  it('only applies isolation to the two supported specialists', () => {
    expect(() => solve(1, 1, fixed, 'general', true)).toThrow('Isolation requires');
  });
});
