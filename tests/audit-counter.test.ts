import { describe, expect, it } from 'vitest';
import { rolled } from '../src/intensity';
import { liveFigure } from '../src/view';

describe('the score counter as it rolls', () => {
  it('never shows less than the figure it set out from, even for a frame stamped before the roll began', () => {
    // A roll started from a timer: the next animation frame can carry a timestamp a little earlier.
    expect(rolled(0n, 50n, -0.05)).toBe(0n);
    expect(rolled(990n, 1170n, -0.2)).toBe(990n);
    expect(rolled(1069n, 1170n, -1)).toBe(1069n);
  });

  it('rises without ever turning back, and ends on the exact figure', () => {
    const goal = 60_000_000_000_000_015n;
    let last = 200n;
    for (let step = -3; step <= 23; step++) {
      const value = rolled(200n, goal, step / 20);
      expect(value).toBeGreaterThanOrEqual(last);
      expect(value).toBeLessThanOrEqual(goal);
      last = value;
    }
    expect(rolled(200n, goal, 1)).toBe(goal);
    expect(rolled(200n, goal, 7)).toBe(goal);
  });
});

describe('the figure the score shows', () => {
  const exact = { shownScore: '200', scoreExact: '260' };

  it('is the counter\'s own while an action plays out', () => {
    expect(liveFigure({ ...exact, animating: true, counting: false })).toBe('200');
  });

  it('stays the counter\'s own while it takes in the last points after control has returned', () => {
    // A paint as control returns (or a hover just after) must not show the final figure under a counter
    // that is still rolling up to it: the figure would jump up, drop back and roll again.
    expect(liveFigure({ ...exact, animating: false, counting: true })).toBe('200');
  });

  it('is the exact score once the counter rests', () => {
    expect(liveFigure({ ...exact, animating: false, counting: false })).toBe('260');
    expect(liveFigure({ shownScore: '0', scoreExact: '', animating: false, counting: false })).toBe('0');
  });
});
