import { type CodexArt, CX, INK, PIGMENT } from './frame';
import type { Pt, Rand } from '../rough';
import { EVEN, TAPER, arcPts, curve, fill, lines, n2, pen, poly, pt, solid, wash } from '../ink';

/**
 * The record of an Attempt that completed the Ninth, its left-hand picture: nine fires. The board
 * is seen from its front edge with a little clay lamp lit on each of the outer square's eight
 * points, and in the middle, in a bowl on three legs, the old fire that has burned low for
 * twenty-five centuries, standing up straight. The eight small flames all lean in toward it. Gold is
 * laid where the light is.
 */

const P = CX.print;

/** The board is turned a little on the table, so that no lamp stands hidden behind the old fire. */
const TURN = (24 * Math.PI) / 180;
/** How far into the picture a point of the board lies, -1 at the front: x across the board and z into it, each -1 to 1. */
const depth = (x: number, z: number) => x * Math.sin(TURN) + z * Math.cos(TURN);
/** Where a point of the board falls on the page. */
function at(x: number, z: number): Pt {
  const across = x * Math.cos(TURN) - z * Math.sin(TURN);
  const d = 1 + 0.2 * depth(x, z);
  return pt(80 + (across * 42) / d, 80 - (depth(x, z) * 15) / d);
}
/** How large a thing standing at a depth is drawn. */
const scale = (zd: number) => 1 / (1 + 0.2 * zd);

const FIRE = pt(80, 47);

/** Rays of the old fire, ruled out from it across the upper half of the picture, long and short by turns. */
function glory(r: Rand): string {
  let d = '';
  const count = 30;
  for (let i = 0; i <= count; i++) {
    const a = ((188 + (164 * i) / count) * Math.PI) / 180;
    const r0 = 21 + (i % 2) * 4;
    const r1 = (i % 2 ? 40 : 56) + r() * 5;
    d += `M${n2(FIRE.x + Math.cos(a) * r0)} ${n2(FIRE.y + Math.sin(a) * r0)}L${n2(FIRE.x + Math.cos(a) * r1)} ${n2(FIRE.y + Math.sin(a) * r1)}`;
  }
  return `<circle cx="${FIRE.x}" cy="${FIRE.y - 2}" r="17" fill="${PIGMENT.gilt}" opacity="0.32"/>` + lines(d, 0.32, INK.brass);
}

function board(r: Rand): string {
  let out = '';
  const m = 1.1;
  const corners = [at(-m, -m), at(m, -m), at(m, m), at(-m, m)];
  // The slab: its top a pale wood with the grain across it, and the two faces toward us in shadow.
  out += wash(poly(corners, true), PIGMENT.ochre, 0.22, r, 0.5);
  const front = corners.reduce((best, c, i) => (c.y > corners[best].y ? i : best), 0);
  const thick = 4.4;
  let faces = '';
  for (const side of [-1, 1]) {
    const a = corners[front];
    const b = corners[(front + side + 4) % 4];
    const face = [a, b, pt(b.x, b.y + thick), pt(a.x, a.y + thick)];
    const inside = (x: number, y: number) => {
      const lo = Math.min(a.x, b.x);
      const hi = Math.max(a.x, b.x);
      if (x < lo || x > hi) return false;
      const top = a.y + ((b.y - a.y) * (x - a.x)) / (b.x - a.x || 1);
      return y > top && y < top + thick;
    };
    out += lines(fill(inside, [Math.min(a.x, b.x), Math.min(a.y, b.y), Math.abs(b.x - a.x), Math.abs(b.y - a.y) + thick], side < 0 ? 0 : 90, side < 0 ? 1.2 : 1.5, { r }), 0.5, P);
    faces += poly([face[1], face[2], face[3], face[0]]);
  }
  out += lines(faces, 0.7, P);
  let grain = '';
  for (let k = 1; k < 7; k++) {
    const z = -m + (2 * m * k) / 7;
    const a = at(-m, z);
    const b = at(m, z);
    const t0 = 0.08 + (k % 3) * 0.12;
    const t1 = t0 + 0.32 + (k % 2) * 0.2;
    grain += `M${n2(a.x + (b.x - a.x) * t0)} ${n2(a.y + (b.y - a.y) * t0)}L${n2(a.x + (b.x - a.x) * t1)} ${n2(a.y + (b.y - a.y) * t1)}`;
  }
  out += lines(grain, 0.26, P, ' opacity="0.7"');
  out += lines(poly(corners, true), 0.8, P);
  // The figure: three squares and the four lines that join them, and the points pricked in.
  let fig = '';
  for (const s of [1, 2 / 3, 1 / 3]) fig += poly([at(-s, -s), at(s, -s), at(s, s), at(-s, s)], true);
  for (const [x, z] of [[0, -1], [0, 1], [-1, 0], [1, 0]] as const) fig += `M${n2(at(x, z).x)} ${n2(at(x, z).y)}L${n2(at(x / 3, z / 3).x)} ${n2(at(x / 3, z / 3).y)}`;
  out += lines(fig, 0.55, P);
  let dots = '';
  for (const s of [2 / 3, 1 / 3]) for (const [x, z] of [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]] as const) {
    const p = at(x * s, z * s);
    dots += `M${n2(p.x)} ${n2(p.y)}h0.01`;
  }
  out += lines(dots, 1.5, P);
  return out;
}

/** A clay lamp standing at a point of the board, its flame leaning in toward the old fire. */
function lamp(x: number, z: number, r: Rand): string {
  const base = at(x, z);
  const s = scale(depth(x, z)) * 0.98;
  let out = '';
  const bx = base.x;
  const by = base.y;
  // Its body, the nozzle toward the middle of the board, the handle away from it.
  // Nozzles point in toward the middle, unless that would put a flame against the old fire's bowl.
  const inward = base.x < 80 ? 1 : -1;
  const toward = Math.abs(base.x + inward * 7.4 * s - 80) < 13 ? -inward : inward;
  const body = [pt(bx - 4.6 * s, by - 1.4 * s), pt(bx - 3 * s, by - 3.9 * s), pt(bx + 2.8 * s, by - 3.9 * s), pt(bx + 4.6 * s, by - 1.6 * s), pt(bx + 2.4 * s, by), pt(bx - 2.6 * s, by)];
  const flip = (p: Pt) => pt(bx + (p.x - bx) * toward, p.y);
  const nozzle = [pt(bx + 3.4 * s, by - 3.6 * s), pt(bx + 7.2 * s, by - 3.9 * s), pt(bx + 7.6 * s, by - 2.6 * s), pt(bx + 3.8 * s, by - 1.4 * s)].map(flip);
  const shape = poly(body.map(flip), true) + poly(nozzle, true);
  out += `<path d="${shape}" fill="${PIGMENT.copper}" fill-opacity="0.6" stroke="${P}" stroke-width="0.5"/>`;
  out += lines(`M${n2(bx - 2.6 * s * toward)} ${n2(by - 0.4)}Q${n2(bx - 4 * s * toward)} ${n2(by - 1.4 * s)} ${n2(bx - 3 * s * toward)} ${n2(by - 3.4 * s)}`, 0.5, P);
  out += lines(`M${n2(bx - 1.2 * s)} ${n2(by - 3.9 * s)}h${n2(2.4 * s)}`, 0.7, P);
  out += lines(curve(arcPts(bx - 5.2 * s * toward, by - 2.4 * s, 1.4 * s, 1.2 * s, 0, 360, 6)), 0.55, P);
  // The flame, from the nozzle's lip, leaning toward the middle.
  const wick = flip(pt(bx + 7.3 * s, by - 4.1 * s));
  const lean = Math.max(-1.1, Math.min(1.1, (FIRE.x - wick.x) * 0.03));
  const h = 7.2 * s;
  const tip = pt(wick.x + lean * s * 1.6, wick.y - h);
  const flame = [pt(wick.x - 0.6 * s, wick.y), pt(wick.x - 1.9 * s, wick.y - h * 0.18), pt(wick.x - 1.6 * s + lean * 0.4, wick.y - h * 0.5), tip, pt(wick.x + 1.6 * s + lean * 0.4, wick.y - h * 0.5), pt(wick.x + 1.9 * s, wick.y - h * 0.18), pt(wick.x + 0.6 * s, wick.y)];
  out += `<g class="cx-flame"><path d="${curve(flame)}Z" fill="${PIGMENT.gilt}" fill-opacity="0.92" stroke="${P}" stroke-width="0.4"/>${solid(curve([pt(wick.x - 0.6 * s, wick.y - 0.5), pt(wick.x + lean * 0.3, wick.y - h * 0.46), pt(wick.x + 0.6 * s, wick.y - 0.5)]) + 'Z', PIGMENT.vermilion, ' opacity="0.85"')}</g>`;
  return out;
}

/** The old fire: a bronze bowl on three legs in the middle of the board, and its flame, tall and straight. */
function oldFire(r: Rand): string {
  let out = '';
  const c = at(0, 0);
  const bowlY = c.y - 13;
  // The legs, splayed, the far one fainter.
  out += lines(`M${n2(c.x)} ${n2(bowlY + 2)}L${n2(c.x + 0.4)} ${n2(c.y - 2.6)}`, 0.6, P, ' opacity="0.7"');
  out += solid(pen([pt(c.x - 6, bowlY + 2), pt(c.x - 9.4, c.y + 0.6)], 1.1, { profile: EVEN, r }) + pen([pt(c.x + 6, bowlY + 2), pt(c.x + 9.4, c.y + 0.6)], 1.3, { profile: EVEN, r }), P);
  // The bowl, deep and round, with its rim and the coals heaped in it.
  const bowl = [...arcPts(c.x, bowlY - 2.4, 10.6, 2.6, 180, 360, 8), ...arcPts(c.x, bowlY - 2.4, 10.6, 7.4, 0, 180, 10)];
  out += wash(poly(bowl, true), PIGMENT.copper, 0.6, r, 0.3);
  out += lines(fill((x, y) => ((x - c.x) / 10.4) ** 2 + ((y - bowlY + 2.4) / 7.2) ** 2 < 1 && y > bowlY - 1.6, [c.x - 11, bowlY - 2, 22, 8], 80, 0.8, { r, keep: (x) => x > c.x + 1.5 }), 0.32, P);
  out += solid(pen(arcPts(c.x, bowlY - 2.4, 10.6, 7.4, 0, 180, 8), 1.2, { profile: EVEN, min: 0.55, r }), P);
  out += lines(curve(arcPts(c.x, bowlY - 2.4, 10.6, 2.6, 0, 360, 12)), 0.7, P);
  out += lines(`M${n2(c.x - 9.6)} ${n2(bowlY + 0.6)}Q${n2(c.x)} ${n2(bowlY + 3.4)} ${n2(c.x + 9.6)} ${n2(bowlY + 0.6)}`, 0.4, P);
  // The flame: tongues standing up out of the coals, the middle one tallest, straight up.
  const base = bowlY - 3.2;
  const outer = [pt(c.x - 8.6, base), pt(c.x - 9.4, base - 9), pt(c.x - 6.4, base - 16), pt(c.x - 4.4, base - 24), pt(c.x - 1.8, base - 31), pt(c.x, FIRE.y - 20), pt(c.x + 1.9, base - 31), pt(c.x + 4.6, base - 23), pt(c.x + 6.8, base - 15), pt(c.x + 9.4, base - 8.6), pt(c.x + 8.6, base)];
  const inner = [pt(c.x - 4.6, base), pt(c.x - 4.8, base - 8), pt(c.x - 2.2, base - 15), pt(c.x, base - 22), pt(c.x + 2.2, base - 15), pt(c.x + 4.8, base - 8), pt(c.x + 4.6, base)];
  const tongues = curve([pt(c.x - 9.4, base - 9), pt(c.x - 11, base - 15), pt(c.x - 9.8, base - 20)]) + curve([pt(c.x + 9.4, base - 8.6), pt(c.x + 11.4, base - 13), pt(c.x + 10.4, base - 18.6)]);
  out += `<g class="cx-flame cx-flame-old">`;
  out += solid(curve(outer) + 'Z', PIGMENT.gilt, ' opacity="0.95"');
  out += solid(curve(inner) + 'Z', PIGMENT.vermilion, ' opacity="0.8"');
  out += solid(curve([pt(c.x - 1.6, base), pt(c.x, base - 9), pt(c.x + 1.6, base)]) + 'Z', INK.bone, ' opacity="0.9"');
  out += solid(pen(outer, 0.7, { profile: (t) => 0.4 + 0.6 * Math.sin(Math.PI * t), r }), P);
  out += lines(tongues, 0.45, P);
  out += lines(curve(inner), 0.35, INK.oxblood);
  out += `</g>`;
  // The coals, heaped at the rim.
  let coals = '';
  for (let i = 0; i < 7; i++) coals += curve(arcPts(c.x - 8 + i * 2.7, base + 0.6, 1.5, 1, 180, 360, 4));
  out += lines(coals, 0.5, P);
  // A thread of its smoke, rising high above the rays.
  out += solid(pen([pt(c.x, FIRE.y - 21), pt(c.x - 1.2, FIRE.y - 27), pt(c.x + 0.6, FIRE.y - 33), pt(c.x - 0.4, FIRE.y - 38), pt(c.x + 1.4, FIRE.y - 44)], 0.7, { profile: TAPER, min: 0.1, r }), P, ' opacity="0.55"');
  return out;
}

export const art: CodexArt = {
  kind: 'emblem',
  manner: 'spirit',
  label: 'nine fires lit on the board, the old one in the middle standing straight',
  draw: (r) => {
    let out = glory(r) + board(r);
    // Back to front, so the near lamps stand before the far ones and the old fire stands among them.
    const points = ([[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]] as const).slice().sort((a, b) => depth(b[0], b[1]) - depth(a[0], a[1]));
    let fire = false;
    for (const [x, z] of points) {
      if (!fire && depth(x, z) < 0) { out += oldFire(r); fire = true; }
      out += lamp(x, z, r);
    }
    return out;
  },
};
