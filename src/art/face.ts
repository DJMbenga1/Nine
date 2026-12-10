import { CLASSIC, uncoveredLinks, type BoardGeometry } from '../game/board';
import { INK } from './palette';
import { hash, jit, rand, roughCircle, roughLine, roughPoly, type Pt } from './rough';

/**
 * The dial. An ivory face, its lines cut by hand with a burin: each groove
 * is a dark line with a thin bright edge where the lamp catches the far
 * wall of the cut. At the centre, a medallion of nine rays, one for each
 * round of the table, gilded as they are kept.
 *
 * Every board is the same craft on different geometry. A path you may
 * slide along but that never scores is scratched, not cut. A path that was
 * severed keeps its groove, broken in the middle with a crack across it.
 */

function groove(id: number, x1: number, y1: number, x2: number, y2: number, seed: number): string {
  const r = rand(seed * 101 + id * 7919);
  const cut = roughLine(x1, y1, x2, y2, r, 0.28);
  const edge = roughLine(x1 + 0.22, y1 + 0.24, x2 + 0.22, y2 + 0.24, r, 0.22);
  return `<path class="edge" d="${edge}"/><path class="groove" d="${cut}"/><path class="lamp" d="${cut}"/>`;
}

/** The cut lines of a board. `named` gives each mill the id the live dial looks it up by. */
export function millLines(geometry: BoardGeometry = CLASSIC, seed = 1, named = true): string {
  const mills = geometry.mills.map((mill, id) => {
    const a = geometry.points[mill[0]];
    const b = geometry.points[mill[2]];
    return `<g ${named ? `id="mill-${id}" ` : ''}class="mill">${groove(id, a.x, a.y, b.x, b.y, seed)}</g>`;
  }).join('');
  const links = uncoveredLinks(geometry).map(([from, to], i) => {
    const r = rand(seed * 37 + i * 613);
    const a = geometry.points[from];
    const b = geometry.points[to];
    return `<path class="link" d="${roughLine(a.x, a.y, b.x, b.y, r, 0.22)}"/>`;
  }).join('');
  const severed = geometry.severed.map(([from, to], i) => {
    const r = rand(seed * 53 + i * 211);
    const a = geometry.points[from];
    const b = geometry.points[to];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    const ux = dx / len;
    const uy = dy / len;
    const gap = Math.min(3.2, len * 0.18);
    const mx = (a.x + b.x) / 2;
    const my = (a.y + b.y) / 2;
    const left = roughLine(a.x, a.y, mx - ux * gap, my - uy * gap, r, 0.25);
    const right = roughLine(mx + ux * gap, my + uy * gap, b.x, b.y, r, 0.25);
    const nx = -uy;
    const ny = ux;
    const crack = roughPoly([
      { x: mx - ux * gap * 0.9 + nx * 2.4, y: my - uy * gap * 0.9 + ny * 2.4 },
      { x: mx + nx * 0.6 - ux * 0.4, y: my + ny * 0.6 - uy * 0.4 },
      { x: mx - nx * 0.4 + ux * 0.6, y: my - ny * 0.4 + uy * 0.6 },
      { x: mx + ux * gap * 0.9 - nx * 2.4, y: my + uy * gap * 0.9 - ny * 2.4 },
    ], r, 0.15, false);
    return `<g class="severed"><path class="groove" d="${left}${right}"/><path class="crack" d="${crack}"/></g>`;
  }).join('');
  return `${links}${severed}${mills}`;
}

function ray(i: number, r0: number, r1: number, width: number, seedRand: () => number): string {
  const a = ((-90 + i * 40) * Math.PI) / 180;
  const ca = Math.cos(a);
  const sa = Math.sin(a);
  const px = -sa;
  const py = ca;
  const mid = r0 + (r1 - r0) * 0.55;
  const step = (r1 - r0) * 0.19;
  const pts: Pt[] = [
    { x: 50 + ca * r0, y: 50 + sa * r0 },
    { x: 50 + ca * mid + px * width, y: 50 + sa * mid + py * width },
    { x: 50 + ca * (mid + step) + px * width * 0.45, y: 50 + sa * (mid + step) + py * width * 0.45 },
    { x: 50 + ca * r1, y: 50 + sa * r1 },
    { x: 50 + ca * (mid + step) - px * width * 0.45, y: 50 + sa * (mid + step) - py * width * 0.45 },
    { x: 50 + ca * mid - px * width, y: 50 + sa * mid - py * width },
  ];
  return roughPoly(pts, seedRand, 0.08);
}

/** How much room the board leaves at its centre, and whether a point sits there. */
function heartRoom(geometry: BoardGeometry): { radius: number; occupied: boolean } {
  let nearest = 99;
  let occupied = false;
  for (const p of geometry.points) {
    const d = Math.hypot(p.x - 50, p.y - 50);
    if (d < 1) occupied = true;
    else nearest = Math.min(nearest, d);
  }
  // Clear of the nearest seat's rim, with room for the notches: a crowded centre (the Labyrinth) gets a small heart.
  return { radius: Math.min(9.2, nearest * 0.62, nearest - 3.6), occupied };
}

/** The static engraving behind everything: border, sunburst, the nine-ray heart. */
export function faceArt(geometry: BoardGeometry = CLASSIC, seed = 3): string {
  const r = rand(seed);
  const room = heartRoom(geometry);
  // With a point at the centre, the medallion becomes a collar around that point.
  const halo = room.occupied ? Math.min(11.5, room.radius) : room.radius;
  const scale = halo / 9.2;
  let burst = '';
  for (let i = 0; i < 96; i++) {
    const a = (i / 96) * Math.PI * 2 + jit(r) * 0.004;
    const inner = halo + 0.3 + r() * 0.8;
    const outer = 70;
    burst += roughLine(50 + Math.cos(a) * inner, 50 + Math.sin(a) * inner, 50 + Math.cos(a) * outer, 50 + Math.sin(a) * outer, r, 0.12, 6);
  }
  const rule = (inset: number) => roughPoly([
    { x: inset, y: inset }, { x: 100 - inset, y: inset }, { x: 100 - inset, y: 100 - inset }, { x: inset, y: 100 - inset },
  ], r, 0.18);
  let steps = '';
  for (const [cx, cy, sx, sy] of [[3.2, 3.2, 1, 1], [96.8, 3.2, -1, 1], [96.8, 96.8, -1, -1], [3.2, 96.8, 1, -1]]) {
    steps += roughLine(cx + sx * 1.6, cy + sy * 0.0, cx + sx * 1.6, cy + sy * 1.6, r, 0.05, 2);
    steps += roughLine(cx, cy + sy * 1.6, cx + sx * 1.6, cy + sy * 1.6, r, 0.05, 2);
  }
  const r0 = room.occupied ? halo * 0.56 : 3.4 * scale;
  const r1 = room.occupied ? halo * 0.93 : 8.2 * scale;
  const rays = Array.from({ length: 9 }, (_, i) => `<path class="ray" data-ray="${i}" d="${ray(i, r0, r1, 1.15 * Math.max(0.55, scale), r)}"/>`).join('');
  const ring = roughCircle(50, 50, halo, r, 0.12, 40);
  const notches = Array.from({ length: 36 }, (_, i) => {
    const a = (i / 36) * Math.PI * 2;
    const l = (i % 4 === 0 ? 1.2 : 0.6) * Math.max(0.6, scale);
    return roughLine(50 + Math.cos(a) * halo, 50 + Math.sin(a) * halo, 50 + Math.cos(a) * (halo + l), 50 + Math.sin(a) * (halo + l), r, 0.03, 1);
  }).join('');
  const gem = room.occupied ? '' : `<path class="gem" d="${roughCircle(50, 50, 2.5 * Math.max(0.6, scale), r, 0.1, 14)}"/>
      <path class="gem-glint" d="M${50 - 1.1 * scale} ${49 - 0.1 * scale} Q${50 - 0.6 * scale} ${48.3} ${50 + 0.2 * scale} ${48.2}"/>`;
  return `
    <path class="burst" d="${burst}"/>
    <path class="rule" d="${rule(2.1)}"/>
    <path class="rule thin" d="${rule(3.2)}"/>
    <path class="rule thin" d="${steps}"/>
    <g class="heart${room.occupied ? ' collar' : ''}">
      <path class="halo" d="${ring}"/>
      <path class="halo-notch" d="${notches}"/>
      <g class="rays">${rays}</g>
      ${gem}
    </g>`;
}

/** A countersunk socket: brass grommet, dark hole, the lamp on the far wall. */
export function seatArt(pos: number): string {
  const r = rand(hash(`seat${pos}`));
  const rim = roughCircle(10, 10, 8.6, r, 0.35, 18);
  const hole = roughCircle(10, 10, 6.1, r, 0.3, 16);
  const wall = `M${(10 + 5.6 * Math.cos(0.35)).toFixed(2)} ${(10 + 5.6 * Math.sin(0.35)).toFixed(2)} A5.6 5.6 0 0 1 ${(10 + 5.6 * Math.cos(2.0)).toFixed(2)} ${(10 + 5.6 * Math.sin(2.0)).toFixed(2)}`;
  return `<svg class="seat-art" viewBox="0 0 20 20" aria-hidden="true">
    <path class="seat-rim" d="${rim}"/>
    <path class="seat-hole" d="${hole}"/>
    <path class="seat-wall" d="${wall}"/>
    <path class="seat-glint" d="M4.4 7.2 Q5.6 4.6 8.4 3.6"/>
  </svg>`;
}

/** The miniature face used when choosing a point to engrave. */
export function miniFace(geometry: BoardGeometry = CLASSIC, seed = 3): string {
  return `<svg class="mini-face" viewBox="0 0 100 100" aria-hidden="true">${faceArt(geometry, seed)}${millLines(geometry, seed, false)}</svg>`;
}

/**
 * A board drawn small, as a brass plate in the cabinet: the grooves and the
 * points, nothing else. Points are dots so the geometry reads at a glance.
 */
export function boardPlate(geometry: BoardGeometry, seed = 5): string {
  const r = rand(hash(`plate${geometry.id}`) + seed);
  const lines = millLines(geometry, seed, false);
  const dots = geometry.points.map((p) => `<path class="dot" d="${roughCircle(p.x, p.y, p.ring < 0 ? 3.4 : 2.6, r, 0.2, 10)}"/>`).join('');
  return `<svg class="board-plate" viewBox="-4 -4 108 108" aria-hidden="true">
    <path class="plate-rule" d="${roughPoly([{ x: 1, y: 1 }, { x: 99, y: 1 }, { x: 99, y: 99 }, { x: 1, y: 99 }], r, 0.3)}"/>
    ${lines}
    ${dots}
  </svg>`;
}

export const FACE_INK = INK;
