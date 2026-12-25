import { describe, expect, it } from 'vitest';
import { BOARDS, boardOf, uncoveredLinks } from '../src/game/board';
import { createRun, moveStone, placeStone } from '../src/game/game';
import type { BoardId } from '../src/game/types';
import { arrange } from './helpers';

const ids = Object.keys(BOARDS) as BoardId[];

function connected(id: BoardId): boolean {
  const board = boardOf(id);
  const seen = new Set<number>([0]);
  const queue = [0];
  while (queue.length) {
    const current = queue.pop()!;
    for (const next of board.neighbors[current]) {
      if (seen.has(next)) continue;
      seen.add(next);
      queue.push(next);
    }
  }
  return seen.size === board.points.length;
}

function collinear(id: BoardId, mill: readonly [number, number, number]): boolean {
  const board = boardOf(id);
  const [a, b, c] = mill.map((point) => board.points[point]);
  const level = (i: number, j: number) => Math.abs(i - j) < 1e-9;
  const sameX = level(a.x, b.x) && level(b.x, c.x);
  const sameY = level(a.y, b.y) && level(b.y, c.y);
  // The Firmament's side mills are quarter arcs: three points running along one circle.
  const arc = id === 'firmament' && a.ring === b.ring && b.ring === c.ring
    && Math.abs(Math.hypot(a.x - b.x, a.y - b.y) - Math.hypot(b.x - c.x, b.y - c.y)) < 1e-6;
  const diagonal = a.x - b.x === a.y - b.y && b.x - c.x === b.y - c.y
    || a.x - b.x === b.y - a.y && b.x - c.x === c.y - b.y;
  return sameX || sameY || arc || (id === 'weaver' && diagonal);
}

describe('board catalog', () => {
  it('keeps the Classic counts and the two-mill rule', () => {
    const board = boardOf('classic');
    expect(board.points).toHaveLength(24);
    expect(board.mills).toHaveLength(16);
    expect(board.connections).toHaveLength(32);
    expect(board.rings).toHaveLength(3);
    expect(board.severed).toHaveLength(0);
    for (const point of board.points) expect(board.millsAt[point.id]).toHaveLength(2);
    expect(uncoveredLinks(board)).toHaveLength(0);
  });

  it('gives every board a connected movement graph and three-point lines', () => {
    const expected: Record<BoardId, { points: number; mills: number; rings: number }> = {
      classic: { points: 24, mills: 16, rings: 3 },
      weaver: { points: 24, mills: 20, rings: 3 },
      nexus: { points: 25, mills: 18, rings: 3 },
      labyrinth: { points: 32, mills: 24, rings: 4 },
      ascetic: { points: 16, mills: 8, rings: 2 },
      fractured: { points: 24, mills: 14, rings: 3 },
      firmament: { points: 24, mills: 16, rings: 3 },
    };
    for (const id of ids) {
      const board = boardOf(id);
      expect(board.points, id).toHaveLength(expected[id].points);
      expect(board.mills, id).toHaveLength(expected[id].mills);
      expect(board.rings, id).toHaveLength(expected[id].rings);
      expect(connected(id), id).toBe(true);
      expect(new Set(board.points.map((point) => point.id)).size).toBe(board.points.length);
      for (const mill of board.mills) {
        expect(collinear(id, mill), `${id} ${mill.join(',')}`).toBe(true);
        expect(board.neighbors[mill[0]].includes(mill[1]) || board.neighbors[mill[1]].includes(mill[2])).toBe(true);
      }
    }
  });

  it('adds only the four corner diagonals on the Weaver', () => {
    const board = boardOf('weaver');
    expect(board.neighbors[0]).toEqual([1, 7, 8]);
    expect(board.neighbors[8]).toContain(0);
    expect(board.neighbors[8]).toContain(16);
    expect(board.neighbors[0]).not.toContain(16);
    expect(board.mills.some((mill) => mill[0] === 0 && mill[1] === 8 && mill[2] === 16)).toBe(true);
    expect(board.mills.filter((mill) => {
      const points = mill.map((id) => board.points[id]);
      return points[0].x !== points[1].x && points[0].y !== points[1].y;
    })).toHaveLength(4);
  });

  it('puts a center on the Nexus and lets inner midpoints sit on three lines', () => {
    const board = boardOf('nexus');
    expect(board.points[24]).toMatchObject({ x: 50, y: 50 });
    expect(board.neighbors[24]).toEqual([17, 19, 21, 23]);
    expect(board.millsAt[17]).toHaveLength(3);
    expect(board.millsAt[24]).toEqual([16, 17]);
    expect(board.mills[16]).toEqual([23, 24, 19]);
    expect(board.mills[17]).toEqual([17, 24, 21]);
  });

  it('scores both consecutive triples of a Labyrinth file and not the whole file', () => {
    const board = boardOf('labyrinth');
    const north = board.mills.filter((mill) => mill.every((id) => board.points[id].x === 50 && board.points[id].y < 50));
    expect(north).toEqual([[1, 9, 17], [9, 17, 25]]);
    expect(board.mills.some((mill) => mill.includes(1) && mill.includes(25))).toBe(false);
  });

  it('lets the Ascetic move along two-point spokes that do not score', () => {
    const board = boardOf('ascetic');
    expect(board.neighbors[1]).toContain(9);
    expect(board.mills.some((mill) => mill.includes(1) && mill.includes(9))).toBe(false);
    expect(uncoveredLinks(board)).toHaveLength(4);
  });

  it('breaks two radial links on the Fractured board and drops those mills', () => {
    const board = boardOf('fractured');
    expect(board.neighbors[1]).not.toContain(9);
    expect(board.neighbors[13]).not.toContain(21);
    expect(board.neighbors[9]).toContain(17);
    expect(board.neighbors[5]).toContain(13);
    expect(board.neighbors[3]).toContain(11);
    expect(board.mills.some((mill) => mill[0] === 1 && mill[2] === 17)).toBe(false);
    expect(board.mills.some((mill) => mill[0] === 5 && mill[2] === 21)).toBe(false);
    expect(board.mills.some((mill) => mill[0] === 3 && mill[2] === 19)).toBe(true);
    expect(board.severed).toEqual([[1, 9], [13, 21]]);
  });

  it('plays a placement on every geometry without leaving the board', () => {
    for (const id of ids) {
      const run = arrange(createRun(3, { board: id }), { hand: ['s01'], actions: 4 });
      const placed = placeStone(run, 0, 0);
      expect(placed.ok, id).toBe(true);
      expect(placed.state.board[0]?.id).toBe('s01');
      expect(placed.state.board).toHaveLength(boardOf(id).points.length);
      const neighbor = boardOf(id).neighbors[0][0];
      const moved = moveStone(placed.state, 0, neighbor);
      expect(moved.ok, id).toBe(true);
    }
  });

  it('still refuses a Classic diagonal step', () => {
    const run = arrange(createRun(4), { board: { 0: 's01' }, actions: 4 });
    expect(moveStone(run, 0, 8).ok).toBe(false);
    expect(moveStone(run, 0, 1).ok).toBe(true);
  });
});
