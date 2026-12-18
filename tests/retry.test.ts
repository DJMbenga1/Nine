import { describe, expect, it } from 'vitest';
import { fixed, replay, retry } from '../scripts/balance/solver/search';

describe('shared search without Double Mills', () => {
  it('stops at the first verified win and replays from the original seed', () => {
    const seed = 259506947;
    expect(retry(seed, 1)).toMatchObject({ status: 'unresolved', attempts: 1 });
    const win = retry(seed, 8);
    if (win.status !== 'win') throw new Error('Expected a winning continuation');
    expect(win.attempts).toBe(2);
    expect(retry(seed, 2)).toEqual(win);
    expect(win.route).toMatchObject({ seed, ...fixed });
    const report = replay(win.route, undefined, true);
    expect(report).toEqual(win.report);
    expect(report.targets).toEqual([125, 300, 650, 1250, 2200, 3800, 6500, 9500, 12500]);
    expect(report.measures.map((m) => m.doubles)).toEqual(Array(9).fill(0));
  });

  it('varies search decisions across passes while keeping the game seed and setup fixed', () => {
    const seed = 4115789411;
    expect(retry(seed, 2, 0).status).toBe('unresolved');
    expect(retry(seed, 2, 1).status).toBe('unresolved');
    const win = retry(seed, 2, 2);
    if (win.status !== 'win') throw new Error('Expected a tactical win');
    expect(win.route).toMatchObject({ seed, ...fixed });
    expect(replay(win.route, undefined, true)).toEqual(win.report);
    expect(() => retry(seed, 0)).toThrow('budget');
    expect(() => retry(seed, 1, -1)).toThrow('pass index');
  });

  it('keeps late-pass purchases and tactical openings under the same ban', () => {
    const win = retry(259506947, 1, 5);
    if (win.status !== 'win') throw new Error('Expected a sixth-pass win');
    expect(replay(win.route, undefined, true)).toEqual(win.report);
    expect(win.report.measures.every((m) => m.doubles === 0)).toBe(true);
  });
});
