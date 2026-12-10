import { CLASSIC, uncoveredLinks } from '../game/board';
import type { BoardGeometry } from '../game/board';
import { INK } from './palette';
import { hash, jit, rand, roughCircle, roughLine, roughPoly, type Pt } from './rough';

/**
 * The dial. An ivory face, its lines cut by hand with a burin: each groove
 * is a dark line with a thin bright edge where the lamp catches the far
 * wall of the cut. At the centre, a medallion of nine rays, one for each
 * round of the table, gilded as they are kept.
 */

export function millLines(seed = 1, geometry: BoardGeometry = CLASSIC): string {
  const mills = geometry.mills.map((mill, id) => {
    const r = rand(seed * 101 + id * 7919);
    const a = geometry.points[mill[0]];
    const b = geometry.points[mill[2]];
    const groove = roughLine(a.x, a.y, b.x, b.y, r, 0.28);
    const edge = roughLine(a.x + 0.22, a.y + 0.24, b.x + 0.22, b.y + 0.24, r, 0.22);
    return `<g id="mill-${id}" class="mill"><path class="edge" d="${edge}"/><path class="groove" d="${groove}"/><path class="lamp" d="${groove}"/></g>`;
  }).join('');
  const links = uncoveredLinks(geometry).map(([from, to], id) => {
    const r = rand(seed * 17 + id * 997);
    const a = geometry.points[from];
    const b = geometry.points[to];
    return `<path class="link" d="${roughLine(a.x, a.y, b.x, b.y, r, 0.16)}"/>`;
  }).join('');
  const severed = geometry.severed.map(([from, to], id) => {
    const r = rand(seed * 29 + id * 1301);
    const a = geometry.points[from];
    const b = geometry.points[to];
    const mx = (a.x + b.x) / 2;
    const my = (a.y + b.y) / 2;
    const cut = roughLine(mx - 1.1, my - 1.1, mx + 1.1, my + 1.1, r, 0.05, 1)
      + roughLine(mx + 1.1, my - 1.1, mx - 1.1, my + 1.1, r, 0.05, 1);
    return `<g class="severed"><path class="groove" d="${roughLine(a.x, a.y, b.x, b.y, r, 0.12)}"/><path class="mark" d="${cut}"/></g>`;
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
  const pts: Pt[] = [
    { x: 50 + ca * r0, y: 50 + sa * r0 },
    { x: 50 + ca * mid + px * width, y: 50 + sa * mid + py * width },
    { x: 50 + ca * (mid + 0.9) + px * width * 0.45, y: 50 + sa * (mid + 0.9) + py * width * 0.45 },
    { x: 50 + ca * r1, y: 50 + sa * r1 },
    { x: 50 + ca * (mid + 0.9) - px * width * 0.45, y: 50 + sa * (mid + 0.9) - py * width * 0.45 },
    { x: 50 + ca * mid - px * width, y: 50 + sa * mid - py * width },
  ];
  return roughPoly(pts, seedRand, 0.08);
}

/** The static engraving behind everything: border, sunburst, the nine-ray heart. */
export function faceArt(seed = 3): string {
  const r = rand(seed);
  let burst = '';
  for (let i = 0; i < 96; i++) {
    const a = (i / 96) * Math.PI * 2 + jit(r) * 0.004;
    const inner = 9.5 + r() * 0.8;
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
  const rays = Array.from({ length: 9 }, (_, i) => `<path class="ray" data-ray="${i}" d="${ray(i, 3.4, 8.2, 1.15, r)}"/>`).join('');
  const halo = roughCircle(50, 50, 9.2, r, 0.12, 40);
  const heart = roughCircle(50, 50, 2.5, r, 0.1, 14);
  const notches = Array.from({ length: 36 }, (_, i) => {
    const a = (i / 36) * Math.PI * 2;
    const l = i % 4 === 0 ? 1.2 : 0.6;
    return roughLine(50 + Math.cos(a) * 9.2, 50 + Math.sin(a) * 9.2, 50 + Math.cos(a) * (9.2 + l), 50 + Math.sin(a) * (9.2 + l), r, 0.03, 1);
  }).join('');
  return `
    <path class="burst" d="${burst}"/>
    <path class="rule" d="${rule(2.1)}"/>
    <path class="rule thin" d="${rule(3.2)}"/>
    <path class="rule thin" d="${steps}"/>
    <g class="heart">
      <path class="halo" d="${halo}"/>
      <path class="halo-notch" d="${notches}"/>
      <g class="rays">${rays}</g>
      <path class="gem" d="${heart}"/>
      <path class="gem-glint" d="M48.9 49 Q49.4 48.3 50.2 48.2"/>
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
export function miniFace(seed = 3, geometry: BoardGeometry = CLASSIC): string {
  return `<svg class="mini-face" viewBox="0 0 100 100" aria-hidden="true">${faceArt(seed)}${millLines(seed, geometry)}</svg>`;
}

export const FACE_INK = INK;
