import { roman } from '../art/notebook';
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
  depth?: boolean;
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
  /** The Firmament only: how far each ring has turned clockwise, in eighths. Ids travel with the ring. */
  turns?: readonly number[];
}

export const BOARD_IDS: readonly BoardId[] = ['classic', 'weaver', 'nexus', 'labyrinth', 'ascetic', 'fractured'];

/** Boards kept out of the cabinet, the Codex and the record of Degrees until they are found. */
export const HIDDEN_BOARD_IDS: readonly BoardId[] = ['firmament'];

/** Every ordinary board is available. A hidden one is only when it has been found. */
export function isBoardAvailable(id: BoardId, found = false): boolean {
  return BOARD_IDS.includes(id) || (found && HIDDEN_BOARD_IDS.includes(id));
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

export function compile(board: Omit<BoardGeometry, 'neighbors' | 'millsAt'>): BoardGeometry {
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
  'Three squares, one inside another, joined at the middle of each side. 24 points, 16 lines.',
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
  blurb: 'The Classic with its corners joined as well, which adds four diagonal lines. 24 points, 20 lines.',
  connections: weaverLinks,
  mills: weaverMills,
  millNames: weaverNames,
  severed: [],
});

const nexusPoints: Point[] = [...classic.points, { id: 24, ring: -1, slot: 0, x: 50, y: 50 }];
const nexus = compile({
  id: 'nexus',
  name: 'The Nexus',
  blurb: 'The Classic with a point at the center and two more lines through it. 25 points, 18 lines.',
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
  'Four squares instead of three. 32 points, 24 lines.',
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
  blurb: 'Two grooves are missing. Save $1 on the first restock fee each visit.',
  points: classic.points,
  connections: classic.connections.filter(([a, b]) => !fracturedDrop.has(edgeKey(a, b))),
  severed: [[1, 9], [13, 21]],
  mills: fracturedKept.map(({ mill }) => mill),
  millNames: fracturedKept.map(({ name }) => name),
  rings: classic.rings,
});

/* ───────────── The Firmament ───────────── */

const FIRMAMENT_RADII = [43, 30, 17] as const;

/** The place on the table a point of The Firmament now stands at: its slot, carried round by its ring. */
export function placeOf(point: number, turns: readonly number[] = []): number {
  return (point % 8 + (turns[Math.floor(point / 8)] ?? 0)) % 8;
}

/** The point of a ring now standing at a place. */
export function pointAt(ring: number, place: number, turns: readonly number[] = []): number {
  return ring * 8 + (place - (turns[ring] ?? 0) + 8) % 8;
}

/** What stood on `point` at rest stands on this point after the rings turn: for marks fixed to the table. */
function settledAt(point: number, turns: readonly number[]): number {
  return pointAt(Math.floor(point / 8), point % 8, turns);
}

const turnedBoards = new Map<string, BoardGeometry>();

/**
 * The Firmament with its rings turned. A point is a socket in a ring, so its id, its engraving and its
 * stone go round with it, and so do the four arcs cut into each ring. The four meridians are fixed to
 * the table: each keeps its id and reads whichever sockets now lie under it.
 */
function firmament(turns: readonly number[] = [0, 0, 0]): BoardGeometry {
  const key = turns.join();
  const known = turnedBoards.get(key);
  if (known) return known;
  const places = [1, 3, 5, 7];
  const points = FIRMAMENT_RADII.flatMap((radius, ring) => Array.from({ length: 8 }, (_, slot): Point => {
    const id = ring * 8 + slot;
    const angle = (placeOf(id, turns) - 3) * Math.PI / 4;
    return { id, ring, slot, x: 50 + radius * Math.cos(angle), y: 50 + radius * Math.sin(angle) };
  }));
  const board: BoardGeometry = {
    ...compile({
      id: 'firmament',
      name: 'The Firmament',
      blurb: 'Placing a red stone turns the outer ring, blue the middle, green the inner. Mills score once the ring has settled.',
      points,
      connections: [
        ...[0, 8, 16].flatMap(ringEdges),
        ...places.flatMap((place) => [0, 1].map((ring) => [pointAt(ring, place, turns), pointAt(ring + 1, place, turns)] as const)),
      ],
      severed: [],
      mills: [
        ...[0, 8, 16].flatMap(sideMills),
        ...places.map((place) => [0, 1, 2].map((ring) => pointAt(ring, place, turns)) as [number, number, number]),
      ],
      millNames: [
        ...['Outer', 'Middle', 'Inner'].flatMap((ring) => ['first', 'second', 'third', 'fourth'].map((arc) => `${ring} ring, ${arc} arc`)),
        'North meridian', 'East meridian', 'South meridian', 'West meridian',
      ],
      rings: [[0, 1, 2, 3], [4, 5, 6, 7], [8, 9, 10, 11]],
    }),
    turns: [...turns],
  };
  turnedBoards.set(key, board);
  return board;
}

/** Which way each ring turns: the middle one runs against its neighbors. */
export const RING_DIRECTION = [1, -1, 1] as const;

export function turnedRings(turns: readonly number[] | undefined, ring: number): number[] {
  const next = [...(turns ?? [0, 0, 0])];
  next[ring] = (next[ring] + RING_DIRECTION[ring] + 8) % 8;
  return next;
}

/**
 * A groove between two rings is fixed to the table, so an Affliction on it stays while the sockets
 * pass: the same groove, named by the points now at its ends. One within a ring goes round with it.
 */
export function carryGrooves(edges: readonly [number, number][], before: readonly number[], after: readonly number[]): [number, number][] {
  return edges.map(([a, b]) => {
    if (Math.floor(a / 8) === Math.floor(b / 8)) return [a, b];
    const move = (point: number) => pointAt(Math.floor(point / 8), placeOf(point, before), after);
    return [move(a), move(b)];
  });
}

export const BOARDS: Record<BoardId, BoardGeometry> = {
  classic,
  weaver,
  nexus,
  labyrinth,
  ascetic,
  fractured,
  firmament: firmament(),
};

/** A board at rest, or The Firmament as its rings now stand. */
export function boardOf(id: BoardId, turns?: readonly number[]): BoardGeometry {
  return id === 'firmament' && turns ? firmament(turns) : BOARDS[id];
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
  if (base.turns?.some(Boolean)) {
    // The same crooked lines as at rest, in the same order, so each keeps its id as the rings turn.
    const rest = withCrooked(BOARDS[base.id]);
    const mills = rest.mills.slice(base.mills.length).map((line) => (
      line.every((point) => Math.floor(point / 8) === Math.floor(line[0] / 8))
        ? line
        : line.map((point) => settledAt(point, base.turns!)) as [number, number, number]
    ));
    const result: BoardGeometry = {
      ...compile({ ...base, mills: [...base.mills, ...mills], millNames: rest.millNames }),
      straight: base.mills.length,
    };
    crookedCache.set(base, result);
    return result;
  }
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
    millNames: [...base.millNames, ...mills.map(([, corner]) => `Crooked line at point ${roman(corner + 1)}`)],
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
    if (twin < 0 && geometry.depth) return point.id;
    if (twin < 0) throw new Error(`Point ${point.id} has no opposite on ${geometry.id}.`);
    return twin;
  });
}
