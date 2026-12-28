import { BOARDS, boardOf, inversionOf, uncoveredLinks } from './boards';
import type { BoardGeometry, Point } from './boards';
import { wildAtPoint, winningColor } from './color';
import type { BoardId, EngravingId, MillColor, Stone } from './types';

export type { BoardGeometry, Point };
export { BOARDS, BOARD_IDS, HIDDEN_BOARD_IDS, RING_DIRECTION, boardOf, carryGrooves, inversionOf, placeOf, pointAt, turnedRings, isBoardAvailable, isCrooked, uncoveredLinks, withCrooked } from './boards';

/** The Classic board. Existing callers that read these constants still see the original geometry. */
export const CLASSIC = BOARDS.classic;
export const POSITIONS: readonly Point[] = CLASSIC.points;
export const CONNECTIONS = CLASSIC.connections;
export const MILLS = CLASSIC.mills;
export const MILL_NAMES = CLASSIC.millNames;
export const RING_MILLS = CLASSIC.rings;
export const NEIGHBORS = CLASSIC.neighbors;
export const MILLS_AT = CLASSIC.millsAt;

const OPPOSITES = new Map<BoardId, number[]>();

/** Each point's opposite, half a circle about the board's center. The Nexus center is its own. */
export function oppositeOf(boardId: BoardId): number[] {
  let map = OPPOSITES.get(boardId);
  if (!map) {
    map = inversionOf(boardOf(boardId));
    OPPOSITES.set(boardId, map);
  }
  return map;
}

// A glass needs a different point to reflect, even when copied or moved by a relic.
export function canHostEngraving(boardId: BoardId, pos: number, id: EngravingId): boolean {
  return id !== 'looking-glass' || oppositeOf(boardId)[pos] !== pos;
}

const oppositeLines = new WeakMap<BoardGeometry, number[]>();

/** A half turn must map every point to a different mill. Nexus has two self-opposite lines. */
export function oppositeMill(geometry: BoardGeometry, mill: number): number | undefined {
  let lookup = oppositeLines.get(geometry);
  if (!lookup) {
    const opposite = inversionOf(geometry);
    lookup = geometry.mills.map((line, i) => {
      const [a, b, c] = line.map(pos => opposite[pos]);
      return geometry.millsAt[a].find(j => j !== i && geometry.mills[j].includes(b) && geometry.mills[j].includes(c)) ?? -1;
    });
    oppositeLines.set(geometry, lookup);
  }
  return lookup[mill] >= 0 ? lookup[mill] : undefined;
}

/** Hide suspended stones from game rules without removing them from the stored board. */
export function activeBoard(board: readonly (Stone | null)[], closed?: readonly number[]): readonly (Stone | null)[] {
  if (!closed?.some(pos => board[pos])) return board;
  const active = board.slice();
  for (const pos of closed) active[pos] = null;
  return active;
}

/** Only a third completed mill of the same color sharing a stone blocks a side of a Reflection. */
export function reflectionBlocked(
  geometry: BoardGeometry, board: readonly (Stone | null)[], colors: ReadonlyMap<number, MillColor | null>,
  a: number, b: number,
): boolean {
  function linked(mill: number): boolean {
    const color = colors.get(mill);
    return !!color && geometry.mills[mill].some(pos => board[pos] && geometry.millsAt[pos].some(other =>
      other !== a && other !== b && colors.get(other) === color));
  }
  return linked(a) || linked(b);
}

export function millsSharePosition(a: number, b: number, geometry: BoardGeometry = CLASSIC): boolean {
  const left = geometry.mills[a];
  const right = geometry.mills[b];
  if (!left || !right) return false;
  return left.some((pos) => right.includes(pos));
}

export function emptyBoard(geometry: BoardGeometry = CLASSIC): (Stone | null)[] {
  return Array.from({ length: geometry.points.length }, () => null);
}

export function emptyEngravings(geometry: BoardGeometry = CLASSIC): EngravingId[][] {
  return Array.from({ length: geometry.points.length }, () => []);
}

export function areAdjacent(a: number, b: number, geometry: BoardGeometry = CLASSIC): boolean {
  return geometry.neighbors[a]?.includes(b) ?? false;
}

// Color and wildness live in color.ts; these names stay here for the callers that already read them.
export { isOrdinaryColor, isWildStone, wildAtPoint, winningColor } from './color';

export function completeMillIds(
  board: readonly (Stone | null)[],
  engravings?: readonly (readonly EngravingId[])[],
  geometry: BoardGeometry = CLASSIC,
  wildIds: readonly string[] = [],
  trinity = false,
  inscriptions = true,
  dormant: readonly number[] = [],
): number[] {
  const ids: number[] = [];
  for (let i = 0; i < geometry.mills.length; i++) {
    const mill = geometry.mills[i];
    const wilds = mill.map((pos) => wildAtPoint(board[pos], engravings?.[pos], wildIds, inscriptions, dormant.includes(pos)));
    // Wildness already accounts for each point separately.
    if (winningColor([board[mill[0]], board[mill[1]], board[mill[2]]], wilds, trinity, false)) ids.push(i);
  }
  return ids;
}

export function millCenter(millId: number, geometry: BoardGeometry = CLASSIC): { x: number; y: number } {
  const mill = geometry.mills[millId];
  const a = geometry.points[mill[0]];
  const b = geometry.points[mill[1]];
  const c = geometry.points[mill[2]];
  return { x: (a.x + b.x + c.x) / 3, y: (a.y + b.y + c.y) / 3 };
}

export function geometryFor(id: BoardId): BoardGeometry {
  return boardOf(id);
}
