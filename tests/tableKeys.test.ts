import { describe, expect, it } from 'vitest';
import { BOARDS } from '../src/game/board';
import { directionalIndex, directions, tableCommand } from '../src/tableKeys';

describe('table navigation', () => {
  it('keeps the first mill on the top edge and follows the middle groove inward', () => {
    const { points } = BOARDS.classic;
    expect(directionalIndex(points, 0, 'right')).toBe(1);
    expect(directionalIndex(points, 1, 'right')).toBe(2);
    expect(directionalIndex(points, 2, 'left')).toBe(1);
    expect(directionalIndex(points, 1, 'down')).toBe(9);
    expect(directionalIndex(points, 9, 'down')).toBe(17);
    expect(directionalIndex(points, 9, 'up')).toBe(1);
    expect(directionalIndex(points, 0, 'up')).toBeNull();
  });

  for (const [name, { points }] of Object.entries(BOARDS)) {
    it('can reach every point from any starting point on ' + name, () => {
      for (const start of points.keys()) {
        const seen = new Set([start]);
        for (const point of seen) {
          for (const direction of directions) {
            const next = directionalIndex(points, point, direction);
            if (next != null) seen.add(next);
          }
        }
        expect(seen.size).toBe(points.length);
      }
    });
  }

  it('maps keys to table actions and leaves other keys to the browser', () => {
    expect(tableCommand('1')).toEqual({ slot: 0 });
    expect(tableCommand('9')).toEqual({ slot: 8 });
    expect(tableCommand('ArrowUp')).toBe('up');
    expect(tableCommand('Enter')).toBe('confirm');
    expect(tableCommand(' ')).toBe('confirm');
    expect(tableCommand('Escape')).toBe('back');
    expect(tableCommand('h')).toBe('hand');
    expect(tableCommand('D')).toBe('discard');
    expect(tableCommand('Tab')).toBeNull();
    expect(tableCommand('0')).toBeNull();
  });
});
