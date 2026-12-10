import { hasEnhancement } from './defs';
import type { Color, EngravingId, Stone } from './types';

/**
 * Traditional Nine Men's Morris geometry.
 * Three concentric squares, eight points each.
 * Slot order around a ring: NW, N, NE, E, SE, S, SW, W.
 * Coordinates are percentages of the board face.
 */
export interface Point {
  id: number;
  ring: 0 | 1 | 2;
  slot: number;
  x: number;
  y: number;
}

export const POSITIONS: readonly Point[] = [
  { id: 0, ring: 0, slot: 0, x: 8, y: 8 },
  { id: 1, ring: 0, slot: 1, x: 50, y: 8 },
  { id: 2, ring: 0, slot: 2, x: 92, y: 8 },
  { id: 3, ring: 0, slot: 3, x: 92, y: 50 },
  { id: 4, ring: 0, slot: 4, x: 92, y: 92 },
  { id: 5, ring: 0, slot: 5, x: 50, y: 92 },
  { id: 6, ring: 0, slot: 6, x: 8, y: 92 },
  { id: 7, ring: 0, slot: 7, x: 8, y: 50 },
  { id: 8, ring: 1, slot: 0, x: 22, y: 22 },
  { id: 9, ring: 1, slot: 1, x: 50, y: 22 },
  { id: 10, ring: 1, slot: 2, x: 78, y: 22 },
  { id: 11, ring: 1, slot: 3, x: 78, y: 50 },
  { id: 12, ring: 1, slot: 4, x: 78, y: 78 },
  { id: 13, ring: 1, slot: 5, x: 50, y: 78 },
  { id: 14, ring: 1, slot: 6, x: 22, y: 78 },
  { id: 15, ring: 1, slot: 7, x: 22, y: 50 },
  { id: 16, ring: 2, slot: 0, x: 36, y: 36 },
  { id: 17, ring: 2, slot: 1, x: 50, y: 36 },
  { id: 18, ring: 2, slot: 2, x: 64, y: 36 },
  { id: 19, ring: 2, slot: 3, x: 64, y: 50 },
  { id: 20, ring: 2, slot: 4, x: 64, y: 64 },
  { id: 21, ring: 2, slot: 5, x: 50, y: 64 },
  { id: 22, ring: 2, slot: 6, x: 36, y: 64 },
  { id: 23, ring: 2, slot: 7, x: 36, y: 50 },
];

/** Undirected edges. Movement is legal only along these, never diagonally. */
export const CONNECTIONS: readonly (readonly [number, number])[] = [
  [0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 0],
  [8, 9], [9, 10], [10, 11], [11, 12], [12, 13], [13, 14], [14, 15], [15, 8],
  [16, 17], [17, 18], [18, 19], [19, 20], [20, 21], [21, 22], [22, 23], [23, 16],
  [1, 9], [9, 17],
  [3, 11], [11, 19],
  [5, 13], [13, 21],
  [7, 15], [15, 23],
];

/**
 * The 16 legal mills. Each is three connected, collinear points.
 * First and last entries are the endpoints, so a straight stroke covers the line.
 */
export const MILLS: readonly (readonly [number, number, number])[] = [
  [0, 1, 2],
  [2, 3, 4],
  [4, 5, 6],
  [6, 7, 0],
  [8, 9, 10],
  [10, 11, 12],
  [12, 13, 14],
  [14, 15, 8],
  [16, 17, 18],
  [18, 19, 20],
  [20, 21, 22],
  [22, 23, 16],
  [1, 9, 17],
  [3, 11, 19],
  [5, 13, 21],
  [7, 15, 23],
];

/** Four sides of each concentric square: outer, middle, then inner. */
export const RING_MILLS: readonly (readonly [number, number, number, number])[] = [
  [0, 1, 2, 3],
  [4, 5, 6, 7],
  [8, 9, 10, 11],
];

export function millsSharePosition(a: number, b: number): boolean {
  const left = MILLS[a];
  const right = MILLS[b];
  if (!left || !right) return false;
  return left.some((pos) => right.includes(pos));
}

export const MILL_NAMES: readonly string[] = [
  'Outer north',
  'Outer east',
  'Outer south',
  'Outer west',
  'Middle north',
  'Middle east',
  'Middle south',
  'Middle west',
  'Inner north',
  'Inner east',
  'Inner south',
  'Inner west',
  'North file',
  'East file',
  'South file',
  'West file',
];

export const NEIGHBORS: readonly number[][] = POSITIONS.map((_, id) => {
  const list: number[] = [];
  for (const [a, b] of CONNECTIONS) {
    if (a === id) list.push(b);
    else if (b === id) list.push(a);
  }
  list.sort((a, b) => a - b);
  return list;
});

export const MILLS_AT: readonly number[][] = POSITIONS.map((_, id) => {
  const list: number[] = [];
  MILLS.forEach((mill, index) => {
    if (mill.includes(id)) list.push(index);
  });
  return list;
});

export function emptyBoard(): (Stone | null)[] {
  return Array.from({ length: POSITIONS.length }, () => null);
}

export function emptyEngravings(): EngravingId[][] {
  return Array.from({ length: POSITIONS.length }, () => []);
}

export function areAdjacent(a: number, b: number): boolean {
  return NEIGHBORS[a]?.includes(b) ?? false;
}

/**
 * A mill scores when every anchor stone shares one color.
 * Prisms are wild. A line of only prisms is not a mill.
 * A wild cannot bridge two different colors.
 */
function isWild(stone: Stone, positional: boolean): boolean {
  return positional || hasEnhancement(stone, 'prism');
}

export function winningColor(
  stones: readonly (Stone | null)[],
  wildAt: readonly boolean[] = [],
): Color | null {
  if (stones.length !== 3 || stones.some((stone) => stone == null)) return null;
  const present = stones as Stone[];
  const anchors = present.filter((stone, index) => !isWild(stone, wildAt[index] === true));
  if (anchors.length === 0) return null;
  const color = anchors[0].color;
  for (const stone of anchors) {
    if (stone.color !== color) return null;
  }
  return color;
}

export function completeMillIds(
  board: readonly (Stone | null)[],
  engravings?: readonly (readonly EngravingId[])[],
): number[] {
  const ids: number[] = [];
  for (let i = 0; i < MILLS.length; i++) {
    const mill = MILLS[i];
    const wilds = mill.map((pos) => engravings?.[pos]?.includes('prismatic') ?? false);
    if (winningColor([board[mill[0]], board[mill[1]], board[mill[2]]], wilds)) ids.push(i);
  }
  return ids;
}

export function millCenter(millId: number): { x: number; y: number } {
  const mill = MILLS[millId];
  const a = POSITIONS[mill[0]];
  const b = POSITIONS[mill[1]];
  const c = POSITIONS[mill[2]];
  return { x: (a.x + b.x + c.x) / 3, y: (a.y + b.y + c.y) / 3 };
}
