import { BOARDS, boardOf, uncoveredLinks } from './boards';
import type { BoardGeometry, Point } from './boards';
import { hasEnhancement } from './defs';
import type { BoardId, Color, EngravingId, Stone } from './types';

export type { BoardGeometry, Point };
export { BOARDS, BOARD_IDS, boardOf, isBoardAvailable, uncoveredLinks } from './boards';

/** The Classic board. Existing callers that read these constants still see the original geometry. */
export const CLASSIC = BOARDS.classic;
export const POSITIONS: readonly Point[] = CLASSIC.points;
export const CONNECTIONS = CLASSIC.connections;
export const MILLS = CLASSIC.mills;
export const MILL_NAMES = CLASSIC.millNames;
export const RING_MILLS = CLASSIC.rings;
export const NEIGHBORS = CLASSIC.neighbors;
export const MILLS_AT = CLASSIC.millsAt;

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

/**
 * A mill scores when every anchor stone shares one color.
 * Prisms are wild. A line of only prisms is not a mill.
 * A wild cannot bridge two different colors.
 */
function isWild(stone: Stone, positional: boolean): boolean {
  return positional || stone.color === 'prismatic' || hasEnhancement(stone, 'prism');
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
  geometry: BoardGeometry = CLASSIC,
  wildIds: readonly string[] = [],
): number[] {
  const ids: number[] = [];
  for (let i = 0; i < geometry.mills.length; i++) {
    const mill = geometry.mills[i];
    const wilds = mill.map((pos) => {
      const stone = board[pos];
      const engraved = engravings?.[pos]?.includes('prismatic') ?? false;
      return engraved || (!!stone && wildIds.includes(stone.id));
    });
    if (winningColor([board[mill[0]], board[mill[1]], board[mill[2]]], wilds)) ids.push(i);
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
