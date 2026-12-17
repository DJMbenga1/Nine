import type { BoardId } from './types';

/**
 * A board is data: points, movement, and scoring lines are separate.
 * A connection may exist without being a mill, and a point may sit on any number of mills.
 */
export interface Point {
  id: number;
  /** Concentric square, starting at 0 for the outside. The Nexus center is -1. */
  ring: number;
  slot: number;
  x: number;
  y: number;
}

export interface BoardGeometry {
  id: BoardId;
  name: string;
  /** One sentence, shown when the board is chosen. */
  blurb: string;
  points: readonly Point[];
  /** Undirected movement. Order is low id, then high id. */
  connections: readonly (readonly [number, number])[];
  /** Former movement that is drawn as a break and is not legal. */
  severed: readonly (readonly [number, number])[];
  /** Three positions. The first and last are the ends of the engraved stroke. */
  mills: readonly (readonly [number, number, number])[];
  millNames: readonly string[];
  /** Each entry is the four side-mill ids of one square, outside in. */
  rings: readonly (readonly [number, number, number, number])[];
  neighbors: readonly number[][];
  millsAt: readonly number[][];
  /**
   * Present only on a board read with The Crooked Rule: lines with an id below this are the board's
   * own straight lines; the rest are crooked, each the two connections meeting at its middle point.
   */
  straight?: number;
}

export const BOARD_IDS = ['classic', 'weaver', 'nexus', 'labyrinth', 'ascetic', 'fractured'] as const;

/** Every defined board is available. Unlock rules can later return false for some ids. */
export function isBoardAvailable(id: BoardId): boolean {
  return (BOARD_IDS as readonly string[]).includes(id);
}

const SIDE = ['north', 'east', 'south', 'west'] as const;

function square(ring: number, inset: number, id0: number): Point[] {
  const near = inset;
  const far = 100 - inset;
  const mid = 50;
  const coords: readonly (readonly [number, number])[] = [
    [near, near], [mid, near], [far, near], [far, mid],
    [far, far], [mid, far], [near, far], [near, mid],
  ];
  return coords.map(([x, y], slot) => ({ id: id0 + slot, ring, slot, x, y }));
}

function ringEdges(id0: number): [number, number][] {
  return Array.from({ length: 8 }, (_, slot) => [id0 + slot, id0 + ((slot + 1) % 8)]);
}

function sideMills(id0: number): [number, number, number][] {
  return [
    [id0, id0 + 1, id0 + 2],
    [id0 + 2, id0 + 3, id0 + 4],
    [id0 + 4, id0 + 5, id0 + 6],
    [id0 + 6, id0 + 7, id0],
  ];
}

function radialLinks(outer: number, inner: number): [number, number][] {
  return [1, 3, 5, 7].map((slot) => [outer + slot, inner + slot]);
}

function edgeKey(a: number, b: number): string {
  return a < b ? `${a}:${b}` : `${b}:${a}`;
}

function compile(board: Omit<BoardGeometry, 'neighbors' | 'millsAt'>): BoardGeometry {
  // Low id first on every board, ring-closing edges and the Nexus spokes included.
  const connections = board.connections.map(([a, b]): readonly [number, number] => (a < b ? [a, b] : [b, a]));
  const neighbors = board.points.map(() => [] as number[]);
  for (const [a, b] of connections) {
    neighbors[a].push(b);
    neighbors[b].push(a);
  }
  for (const list of neighbors) list.sort((left, right) => left - right);
  const millsAt = board.points.map(() => [] as number[]);
  board.mills.forEach((mill, index) => {
    for (const pos of mill) millsAt[pos].push(index);
  });
  return { ...board, connections, neighbors, millsAt };
}

function concentric(
  id: BoardId,
  name: string,
  blurb: string,
  insets: readonly number[],
  ringNames: readonly string[],
): Omit<BoardGeometry, 'neighbors' | 'millsAt' | 'severed'> & { severed: readonly (readonly [number, number])[] } {
  const points = insets.flatMap((inset, ring) => square(ring, inset, ring * 8));
  const connections = insets.flatMap((_, ring) => ringEdges(ring * 8));
  for (let ring = 0; ring < insets.length - 1; ring++) {
    connections.push(...radialLinks(ring * 8, (ring + 1) * 8));
  }
  const mills = insets.flatMap((_, ring) => sideMills(ring * 8));
  const millNames = insets.flatMap((_, ring) => SIDE.map((side) => `${ringNames[ring]} ${side}`));
  const rings = insets.map((_, ring) => [ring * 4, ring * 4 + 1, ring * 4 + 2, ring * 4 + 3] as [number, number, number, number]);
  return { id, name, blurb, points, connections, severed: [] as (readonly [number, number])[], mills, millNames, rings };
}

function withRadialMills(
  board: ReturnType<typeof concentric>,
): ReturnType<typeof concentric> {
  const rings = board.points.reduce((max, point) => Math.max(max, point.ring), 0) + 1;
  const mills = [...board.mills];
  const millNames = [...board.millNames];
  const file = ['North file', 'East file', 'South file', 'West file'];
  const slots = [1, 3, 5, 7];
  for (let slotIndex = 0; slotIndex < slots.length; slotIndex++) {
    const slot = slots[slotIndex];
    const column = Array.from({ length: rings }, (_, ring) => ring * 8 + slot);
    for (let start = 0; start <= column.length - 3; start++) {
      mills.push([column[start], column[start + 1], column[start + 2]]);
      millNames.push(column.length === 3 ? file[slotIndex] : `${file[slotIndex]}, ${start === 0 ? 'outer' : 'inner'}`);
    }
  }
  return { ...board, mills, millNames };
}

const classicBase = concentric(
  'classic',
  'The Classic',
  'The timeless arrangement. Simple in appearance, inexhaustible in possibility.',
  [8, 22, 36],
  ['Outer', 'Middle', 'Inner'],
);
const classic = compile(withRadialMills(classicBase));

const weaverMills = [...classic.mills];
const weaverNames = [...classic.millNames];
const cornerSlots = [0, 2, 4, 6];
const cornerNames = ['Northwest diagonal', 'Northeast diagonal', 'Southeast diagonal', 'Southwest diagonal'];
const weaverLinks = [...classic.connections];
cornerSlots.forEach((slot, index) => {
  const column = [slot, 8 + slot, 16 + slot];
  weaverLinks.push([column[0], column[1]], [column[1], column[2]]);
  weaverMills.push([column[0], column[1], column[2]]);
  weaverNames.push(cornerNames[index]);
});
const weaver = compile({
  ...classic,
  id: 'weaver',
  name: 'The Weaver',
  blurb: 'Every thread leads somewhere.',
  connections: weaverLinks,
  mills: weaverMills,
  millNames: weaverNames,
  severed: [],
});

const nexusPoints: Point[] = [...classic.points, { id: 24, ring: -1, slot: 0, x: 50, y: 50 }];
const nexus = compile({
  id: 'nexus',
  name: 'The Nexus',
  blurb: 'All things converge.',
  points: nexusPoints,
  connections: [...classic.connections, [24, 17], [24, 19], [24, 21], [24, 23]],
  severed: [],
  mills: [...classic.mills, [23, 24, 19], [17, 24, 21]],
  millNames: [...classic.millNames, 'Inner horizontal', 'Inner vertical'],
  rings: classic.rings,
});

const labyrinthBase = concentric(
  'labyrinth',
  'The Labyrinth',
  'There is always another layer.',
  [7, 19, 31, 43],
  ['Outer', 'Second', 'Third', 'Inner'],
);
const labyrinth = compile({ ...withRadialMills(labyrinthBase), severed: [] });

const asceticBase = concentric(
  'ascetic',
  'The Ascetic',
  'Begin with $2 extra.',
  [14, 36],
  ['Outer', 'Inner'],
);
const ascetic = compile({ ...asceticBase, severed: [] });

const fracturedDrop = new Set([edgeKey(1, 9), edgeKey(13, 21)]);
const droppedFiles = new Set([edgeKey(1, 17), edgeKey(5, 21)]);
const fracturedKept = classic.mills.map((mill, index) => ({ mill, name: classic.millNames[index] }))
  .filter(({ mill }) => !droppedFiles.has(edgeKey(mill[0], mill[2])));
const fractured = compile({
  id: 'fractured',
  name: 'The Fractured',
  blurb: 'Broken paths. Save $1 on the first restock fee each visit.',
  points: classic.points,
  connections: classic.connections.filter(([a, b]) => !fracturedDrop.has(edgeKey(a, b))),
  severed: [[1, 9], [13, 21]],
  mills: fracturedKept.map(({ mill }) => mill),
  millNames: fracturedKept.map(({ name }) => name),
  rings: classic.rings,
});

export const BOARDS: Record<BoardId, BoardGeometry> = {
  classic,
  weaver,
  nexus,
  labyrinth,
  ascetic,
  fractured,
};

export function boardOf(id: BoardId): BoardGeometry {
  return BOARDS[id];
}

/** Movement edges that are not already the stroke of a scoring line. */
export function uncoveredLinks(board: BoardGeometry): readonly (readonly [number, number])[] {
  const covered = new Set<string>();
  for (const mill of board.mills) {
    covered.add(edgeKey(mill[0], mill[1]));
    covered.add(edgeKey(mill[1], mill[2]));
  }
  return board.connections.filter(([a, b]) => !covered.has(edgeKey(a, b)));
}

const crookedCache = new WeakMap<BoardGeometry, BoardGeometry>();

/**
 * The board as The Crooked Rule reads it: every straight line, then every crooked one. A crooked line
 * is two connections that meet at a point at an angle, written [end, corner, end] with the lower end
 * first, so a line is never found twice in reverse. Ids follow the straight lines and never change for
 * a board, so a line keeps its id from one Measure to the next. The rings are the board's own: a crooked
 * line never completes a Perfect Ring.
 */
export function withCrooked(base: BoardGeometry): BoardGeometry {
  if (base.straight != null) return base;
  const cached = crookedCache.get(base);
  if (cached) return cached;
  const straight = new Set(base.mills.map(([a, b, c]) => `${Math.min(a, c)}:${b}:${Math.max(a, c)}`));
  const mills: [number, number, number][] = [];
  base.points.forEach((corner) => {
    const around = base.neighbors[corner.id] ?? [];
    for (let i = 0; i < around.length; i++) {
      for (let j = i + 1; j < around.length; j++) {
        const a = base.points[around[i]];
        const c = base.points[around[j]];
        const cross = (a.x - corner.x) * (c.y - corner.y) - (a.y - corner.y) * (c.x - corner.x);
        if (Math.abs(cross) < 1e-9) continue;
        const key = `${Math.min(a.id, c.id)}:${corner.id}:${Math.max(a.id, c.id)}`;
        if (straight.has(key)) continue;
        mills.push([Math.min(a.id, c.id), corner.id, Math.max(a.id, c.id)]);
      }
    }
  });
  mills.sort((left, right) => left[1] - right[1] || left[0] - right[0] || left[2] - right[2]);
  const extended = compile({
    ...base,
    mills: [...base.mills, ...mills],
    millNames: [...base.millNames, ...mills.map(([, corner]) => `Crooked line at point ${corner + 1}`)],
  });
  const result: BoardGeometry = { ...extended, straight: base.mills.length };
  crookedCache.set(base, result);
  return result;
}

/** A crooked line, on a board read with The Crooked Rule. */
export function isCrooked(geometry: BoardGeometry, millId: number): boolean {
  return geometry.straight != null && millId >= geometry.straight;
}

/** The point opposite each point, half a circle about the centre: The Smaragdine Tablet. */
export function inversionOf(geometry: BoardGeometry): number[] {
  return geometry.points.map((point) => {
    const twin = geometry.points.findIndex((other) => Math.abs(other.x - (100 - point.x)) < 1e-9 && Math.abs(other.y - (100 - point.y)) < 1e-9);
    if (twin < 0) throw new Error(`Point ${point.id} has no opposite on ${geometry.id}.`);
    return twin;
  });
}
