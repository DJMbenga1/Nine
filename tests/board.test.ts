import { describe, expect, it } from 'vitest';
import {
  CONNECTIONS,
  MILLS,
  MILLS_AT,
  NEIGHBORS,
  POSITIONS,
  areAdjacent,
  completeMillIds,
  emptyBoard,
  winningColor,
} from '../src/game/board';
import { stone } from './helpers';

describe('morris board', () => {
  it('has 24 points, 16 mills, and the classic connections', () => {
    expect(POSITIONS).toHaveLength(24);
    expect(new Set(POSITIONS.map((point) => point.id)).size).toBe(24);
    expect(MILLS).toHaveLength(16);
    expect(CONNECTIONS).toHaveLength(32);
  });

  it('puts every point on exactly two mills', () => {
    for (let id = 0; id < 24; id++) {
      expect(MILLS_AT[id]).toHaveLength(2);
    }
    const order = (ids: number[]) => ids.slice().sort((a, b) => a - b);
    expect(order(MILLS_AT[0])).toEqual([0, 3]);
    expect(order(MILLS_AT[1])).toEqual([0, 12]);
    expect(order(MILLS_AT[9])).toEqual([4, 12]);
  });

  it('connects corners to two neighbors and midpoints outward along the cross', () => {
    expect(NEIGHBORS[0]).toEqual([1, 7]);
    expect(NEIGHBORS[1]).toEqual([0, 2, 9]);
    expect(NEIGHBORS[9]).toEqual([1, 8, 10, 17]);
    expect(NEIGHBORS[17]).toEqual([9, 16, 18]);
    expect(areAdjacent(0, 8)).toBe(false);
    expect(areAdjacent(0, 2)).toBe(false);
  });

  it('uses only axis-aligned links and mills', () => {
    for (const [a, b] of CONNECTIONS) {
      const from = POSITIONS[a];
      const to = POSITIONS[b];
      const sameAxis = from.x === to.x || from.y === to.y;
      expect(sameAxis).toBe(true);
      expect(areAdjacent(a, b)).toBe(true);
      expect(areAdjacent(b, a)).toBe(true);
    }
    for (const mill of MILLS) {
      const [a, b, c] = mill.map((id) => POSITIONS[id]);
      const sameX = a.x === b.x && b.x === c.x;
      const sameY = a.y === b.y && b.y === c.y;
      expect(sameX || sameY).toBe(true);
      expect(sameX && sameY).toBe(false);
      expect(areAdjacent(mill[0], mill[1])).toBe(true);
      expect(areAdjacent(mill[1], mill[2]) || areAdjacent(mill[0], mill[2])).toBe(true);
    }
  });

  it('accepts a wild beside one color and rejects mixed or empty-wild lines', () => {
    const red = stone({ id: 'r', color: 'red' });
    const blue = stone({ id: 'b', color: 'blue' });
    const green = stone({ id: 'g', color: 'green' });
    const wild = stone({ id: 'w', color: 'green', type: 'prism' });
    expect(winningColor([red, red, red])).toBe('red');
    expect(winningColor([blue, blue, blue])).toBe('blue');
    expect(winningColor([red, red, wild])).toBe('red');
    expect(winningColor([wild, wild, green])).toBe('green');
    expect(winningColor([red, blue, green])).toBeNull();
    expect(winningColor([red, red, blue])).toBeNull();
    expect(winningColor([red, blue, wild])).toBeNull();
    expect(winningColor([wild, wild, wild])).toBeNull();
    expect(winningColor([red, red, null])).toBeNull();
  });

  it('finds both mills when a wild joins two colors at a corner', () => {
    const board = emptyBoard();
    board[0] = stone({ id: 'w', color: 'red', type: 'prism' });
    board[1] = stone({ id: 'r1', color: 'red' });
    board[2] = stone({ id: 'r2', color: 'red' });
    board[6] = stone({ id: 'b1', color: 'blue' });
    board[7] = stone({ id: 'b2', color: 'blue' });
    expect(completeMillIds(board)).toEqual([0, 3]);
  });
});
