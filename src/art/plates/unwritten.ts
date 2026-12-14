import { INK } from '../palette';
import { jit, type Pt, type Rand } from '../rough';
import { EVEN, curve, inPoly, lines, n2, noise2, pen, poly, pt, rowsBetween, smooth, solid, spline, toneLines, toneRows } from '../ink';
import { sub } from '../motifs';
import { IMG, IMG_B, IMG_R, type PlateDef } from './frame';

/**
 * The Unwritten. A garret workshop, the bench under the window, its blind half up. The engraver is
 * bent over a large copper plate on its sandbag, a loupe in his eye, pushing the burin; bright curls
 * of copper come up off the point and lie about the bench and the floor, and the plate is as smooth
 * as the day it was polished. The design he is cutting is pinned on the wall, his mark at every point
 * of the board. The proofs pegged up to dry are clean paper inside their plate-marks, three states of
 * them. The copper reflects the window, the roofs and the spire upside down, every bar, the lath of
 * the blind, and the burin as far as its handle. It does not reflect the engraver, whose face is a
 * hand's breadth above it, or the hand on the burin.
 */

const PAPER = INK.bone;
const LAC = INK.lacquer;
const UMBER = INK.umber;

// The workshop in meters: X across, Y up, z away from the eye, which is EYE high.
const VX = 88;
const VY = 34;
const F = 150;
const EYE = 1.85;
const WALL = 1.78;
const GLASS = 1.95;
const WIN = { X0: -0.42, X1: 0.46, sill: 1.08, blind: 1.52 };
const BT = 0.88; // the bench top
const FRONT = 0.98; // the bench's front edge
const BENCH_R = 0.6; // its right-hand end
const PL = { X: 0.08, z: 1.38, w: 0.47, d: 0.35, rot: -14, Y: 0.955 };

type V3 = { X: number; Y: number; z: number };
const v3 = (X: number, Y: number, z: number): V3 => ({ X, Y, z });
const P = (X: number, Y: number, z: number): Pt => pt(VX + (F * X) / z, VY - (F * (Y - EYE)) / z);
/** A point in the room as the copper shows it: mirrored in the plane of the plate. */
const M = (X: number, Y: number, z: number): Pt => P(X, 2 * PL.Y - Y, z);
/** Where a point of the picture meets the back wall. */
const onWall = (x: number, y: number) => ({ X: ((x - VX) * WALL) / F, Y: EYE - ((y - VY) * WALL) / F });
/** Where a point of the picture meets a level plane at height Y. */
const onLevel = (x: number, y: number, Y: number) => {
  const z = (F * (EYE - Y)) / Math.max(0.01, y - VY);
  return { X: ((x - VX) * z) / F, z };
};
const rad = (d: number) => (d * Math.PI) / 180;
const lerp = (a: Pt, b: Pt, t: number) => pt(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t);

/** The plate's corners in the room, (u, v) across and along it from its middle. */
function plateXZ(u: number, v: number): [number, number] {
  const a = rad(PL.rot);
  return [PL.X + u * Math.cos(a) - v * Math.sin(a), PL.z + u * Math.sin(a) + v * Math.cos(a)];
}
const PLATE_XZ = ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([u, v]) => plateXZ((u * PL.w) / 2, (v * PL.d) / 2));
/** Near-left, near-right, far-right, far-left, on the picture. */
const PLATE = PLATE_XZ.map(([X, z]) => P(X, PL.Y, z));

// The bench top on the picture, and the floor under it.
const B_BACK = P(0, BT, WALL).y;
const B_FRONT = P(0, BT, FRONT).y;
const B_END_BACK = P(BENCH_R, BT, WALL);
const B_END_FRONT = P(BENCH_R, BT, FRONT);
const EDGE = P(0, BT - 0.045, FRONT).y;
const FLOOR_WALL = P(0, 0, WALL).y;

// The window: two casements either side of a mullion, a bar down the middle of each, a row of panes
// showing under the blind.
const GL = P(WIN.X0, WIN.sill, GLASS);
const GR = P(WIN.X1, WIN.sill, GLASS);
const OL = P(WIN.X0, WIN.sill, WALL);
const OR = P(WIN.X1, WIN.sill, WALL);
const BLIND_Y = P(0, WIN.blind, GLASS).y;
const STILES: [number, number][] = [[WIN.X0, WIN.X0 + 0.035], [-0.03, 0.06], [WIN.X1 - 0.035, WIN.X1]];
const VBARS = [-0.225, 0.26];
const HBAR = 1.3;
const RAIL = WIN.sill + 0.04;
const RING = { X: -0.31, Y: 1.4 };
/** A point of the window as it hangs upside down in the copper: the glass plane mirrors about a level line. */
const flipY = (y: number) => 2 * P(0, PL.Y, GLASS).y - y;
// The roofs over the way and the spire, as seen through the glass.
const ROOFS: [number, number][] = [
  [54, 85.6], [58.6, 84.8], [61, 82.2], [61, 78.6], [62.8, 78.6], [62.8, 81.4], [66.6, 84.4], [70.4, 84], [72.8, 82], [74.6, 82], [75.6, 74.4], [76.5, 66.4],
  [77.4, 74.4], [78.4, 82], [82.6, 82.6], [86.8, 78.4], [91, 82.6], [95.6, 82.2], [99.8, 79.2], [104, 82.4], [107.6, 82], [107.6, 79.4], [109.2, 79.4],
  [109.2, 82.2], [113.4, 82.8], [117, 82.4], [120, 79.4], [123, 82.2], [125, 82.6],
];

// The proofs pegged up to dry, and the design pinned up beside the window.
const PRINTS = [0.57, 0.83, 1.09].map((X0) => ({ X0, X1: X0 + 0.21, Y0: 1.63, Y1: 1.91 }));
const DESIGN = { X0: -0.84, X1: -0.59, Y0: 1.37, Y1: 1.67 };
// An oil lamp at the back of the bench, and the glass globe of water that gathers its light by night.
const LAMP = { X: -0.62, z: 1.66 };
const GLOBE = { X: -0.4, Y: 1.04, z: 1.55, R: 0.06 };

// The engraver, in the room.
const HEAD = { X: 0.27, Y: 1.12, z: 1.43 };
const HR = 9.2;
const TILT = -42;
// The burin: its point in the copper, its handle in his palm, a little raised.
const TIP = { X: 0.07, Y: PL.Y, z: 1.43 };
const HEEL = { X: 0.2, Y: 1.0, z: 1.39 };

export const plate: PlateDef | null = {
  accent: 'copper',
  draftNote: 'Fourth state. Same as the first.',
  note: { x: IMG.x + 3, y: IMG_B + 14, rotate: -1.1 },
  draw(r: Rand, accent: string) {
    let out = '';
    out += wall(sub(r));
    out += windowView(sub(r));
    out += designSheet(sub(r));
    out += proofs(sub(r));
    const who = engraver(sub(r));
    out += who.behind;
    out += bench(sub(r), accent);
    out += lampAndGlobe(sub(r));
    out += tools(sub(r), accent);
    out += sandbag(sub(r));
    out += copperPlate(sub(r), accent);
    out += who.front;
    out += burin(sub(r), accent);
    return out;
  },
};

/* ───────────── the wall and the window ───────────── */

const inRect = (X: number, Y: number, q: { X0: number; X1: number; Y0: number; Y1: number }, pad = 0) => X > q.X0 - pad && X < q.X1 + pad && Y > q.Y0 - pad && Y < q.Y1 + pad;

/** The back wall: upright lines; the wall round a bright window goes dark, as it does, and dark low down. */
function wall(r: Rand): string {
  const benchShape = inPoly([pt(IMG.x - 3, B_BACK - 0.6), B_END_BACK, B_END_FRONT, pt(B_END_FRONT.x + 1, EDGE + 1), pt(IMG.x - 3, EDGE + 1)]);
  const tone = (x: number, y: number) => {
    if (y > B_BACK - 1.5 && benchShape(x, y)) return 0;
    const { X, Y } = onWall(x, y);
    if (X > WIN.X0 - 0.02 && X < WIN.X1 + 0.02 && Y > WIN.sill - 0.05) return 0;
    if (inRect(X, Y, DESIGN, 0.012) || PRINTS.some((q) => inRect(X, Y, q, 0.01))) return 0;
    const fromWin = Math.abs(X - (WIN.X0 + WIN.X1) / 2) - (WIN.X1 - WIN.X0) / 2;
    return 0.27 + 0.16 * smooth(1.5, 2.02, Y) + 0.12 * smooth(0.1, 0.95, fromWin) - 0.08 * (1 - smooth(0, 0.12, fromWin)) * smooth(WIN.sill - 0.2, WIN.sill + 0.3, Y) + 0.16 * (1 - smooth(0.2, 0.8, Y));
  };
  return toneLines([IMG.x - 1, IMG.y - 1, IMG.w + 2, FLOOR_WALL - IMG.y + 1.5], 90, 1.3, tone, { r, wave: 0.12 });
}

function roofAt(x: number): number {
  for (let i = 0; i < ROOFS.length - 1; i++) {
    const [ax, ay] = ROOFS[i];
    const [bx, by] = ROOFS[i + 1];
    if (x >= ax && x <= bx) return ay + ((by - ay) * (x - ax)) / Math.max(0.01, bx - ax);
  }
  return 84;
}

/** The window: the blind half up; under it, roofs and a spire and the sky, through small panes. */
function windowView(r: Rand): string {
  let out = '';
  const top = IMG.y - 1;
  const viewTone = (x: number, y: number) => {
    if (y > roofAt(x)) return 0.14 + 0.1 * smooth(GL.y - 10, GL.y, y) + (x > 75.7 && x < 77.3 && y < 82 ? 0.3 : 0);
    return 0.09 * (1 - smooth(BLIND_Y + 1, BLIND_Y + 9, y));
  };
  out += toneRows(rowsBetween(BLIND_Y + 1, GL.y - 0.4, 1.35, 1.05, sub(r)), GL.x, GR.x, viewTone, { r: sub(r), step: 0.8, min: 0.12 });
  out += lines(poly(ROOFS.filter(([x]) => x >= GL.x && x <= GR.x).map(([x, y]) => pt(x, y))), 0.35);
  out += lines(curve([pt(62, 78.4), pt(61.4, 75), pt(63.2, 71.4), pt(67.4, 68.6), pt(71, 68)]), 0.3, LAC, ' opacity="0.65"');
  // The blind: linen, the light coming through it; long creases where it was rolled.
  const blindTone = (x: number, y: number) => {
    const crease = Math.min(...[64, 79, 99, 108, 118].map((c) => Math.abs(x - c - (y - top) * 0.02)));
    return 0.17 + 0.12 * (1 - smooth(0.4, 2.2, crease)) + 0.06 * smooth(BLIND_Y - 8, BLIND_Y, y);
  };
  out += toneRows(rowsBetween(top + 0.6, BLIND_Y - 0.8, 1.3, 1.3, sub(r)), GL.x, GR.x, blindTone, { r: sub(r), step: 0.9, min: 0.12 });
  out += solid(pen([pt(GL.x, BLIND_Y), pt(GR.x, BLIND_Y)], 1.5, { profile: EVEN, straight: true, r }));
  const ringTop = P(RING.X, WIN.blind, GLASS);
  const ring = P(RING.X, RING.Y, GLASS);
  out += lines(`M${n2(ringTop.x)} ${n2(ringTop.y + 0.6)}V${n2(ring.y - 1.3)}`, 0.35);
  out += `<circle cx="${n2(ring.x)}" cy="${n2(ring.y)}" r="1.3" fill="none" stroke="${LAC}" stroke-width="0.55"/>`;
  // The glazing: bars, stiles and the mullion, the lower rail.
  let bars = '';
  for (const X of VBARS) { const a = P(X, WIN.sill, GLASS); bars += `M${n2(a.x)} ${n2(a.y)}V${n2(BLIND_Y)}`; }
  const hb = P(0, HBAR, GLASS).y;
  bars += `M${n2(GL.x)} ${n2(hb)}H${n2(GR.x)}`;
  out += lines(bars, 0.6);
  for (const [a, b] of STILES) {
    const xa = P(a, 1.5, GLASS).x;
    const xb = P(b, 1.5, GLASS).x;
    out += solid(poly([pt(xa, BLIND_Y), pt(xb, BLIND_Y), pt(xb, GL.y), pt(xa, GL.y)], true));
    out += lines(`M${n2((xa + xb) / 2)} ${top}V${n2(BLIND_Y - 1)}`, xb - xa, LAC, ' opacity="0.16"');
  }
  out += solid(poly([pt(GL.x, P(0, RAIL, GLASS).y), pt(GR.x, P(0, RAIL, GLASS).y), pt(GR.x, GL.y), pt(GL.x, GL.y)], true));
  // The reveal: the wall's thickness, the jambs converging on the eye, the sill on top.
  const revL = [OL, GL, pt(GL.x, top), pt(OL.x, top)];
  const revR = [OR, GR, pt(GR.x, top), pt(OR.x, top)];
  out += toneLines([OL.x - 1, top, GL.x - OL.x + 2, OL.y - top], 90, 0.8, (x, y) => (inPoly(revL)(x, y) ? 0.3 : 0), { r: sub(r) });
  out += toneLines([GR.x - 1, top, OR.x - GR.x + 2, OR.y - top], 90, 0.75, (x, y) => (inPoly(revR)(x, y) ? 0.55 : 0), { r: sub(r) });
  const sill = [OL, OR, GR, GL];
  out += toneRows(rowsBetween(GL.y + 0.5, OL.y - 0.2, 1.0, 1.0, sub(r)), OL.x, OR.x, (x, y) => (inPoly(sill)(x, y) ? 0.16 : 0), { r: sub(r), step: 0.9 });
  out += solid(pen([pt(OL.x - 1.6, OL.y), pt(OR.x + 1.6, OR.y)], 1.3, { profile: EVEN, straight: true, r }));
  out += toneRows([OL.y + 1.4, OL.y + 2.4, OL.y + 3.3], OL.x - 1.6, OR.x + 1.6, () => 0.75, { r: sub(r), step: 1 });
  out += solid(pen([pt(OL.x, top), OL], 0.9, { profile: EVEN, straight: true, r }) + pen([pt(OR.x, top), OR], 1.2, { profile: EVEN, straight: true, r }));
  return out;
}

function rectOnWall(q: { X0: number; X1: number; Y0: number; Y1: number }): Pt[] {
  return [P(q.X0, q.Y1, WALL), P(q.X1, q.Y1, WALL), P(q.X1, q.Y0, WALL), P(q.X0, q.Y0, WALL)];
}

/** The design: a sheet pinned to the wall, the board drawn on it, his mark at each of its points. */
function designSheet(r: Rand): string {
  let out = '';
  const [a, b, c, d] = rectOnWall(DESIGN);
  const sheet = [a, b, pt(c.x + 0.4, c.y - 0.6), pt((c.x + d.x) / 2, c.y + 0.8), d];
  out += solid(poly([pt(b.x, b.y + 0.6), pt(b.x + 1.2, b.y + 1.6), pt(c.x + 1.8, c.y + 0.8), pt((c.x + d.x) / 2 + 1.2, c.y + 2.4), pt((c.x + d.x) / 2, c.y + 0.8), pt(c.x + 0.4, c.y - 0.6)], true), LAC, ' opacity="0.5"');
  out += `<path d="${poly(sheet, true)}" fill="${PAPER}"/>`;
  out += solid(pen([...sheet, sheet[0]], 0.5, { profile: EVEN, straight: true, min: 0.8, r }));
  const cx = (a.x + b.x) / 2;
  const cy = (a.y + d.y) / 2 - 0.6;
  const half = (b.x - a.x) * 0.36;
  let board = '';
  for (let k = 0; k < 3; k++) {
    const s = half * (1 - k / 3);
    board += poly([pt(cx - s, cy - s), pt(cx + s, cy - s), pt(cx + s, cy + s), pt(cx - s, cy + s)], true);
  }
  board += `M${n2(cx)} ${n2(cy - half)}V${n2(cy - half / 3)}M${n2(cx)} ${n2(cy + half / 3)}V${n2(cy + half)}M${n2(cx - half)} ${n2(cy)}H${n2(cx - half / 3)}M${n2(cx + half / 3)} ${n2(cy)}H${n2(cx + half)}`;
  out += lines(board, 0.35);
  let marks = '';
  for (let k = 0; k < 3; k++) {
    const s = half * (1 - k / 3);
    for (const [ux, uy] of [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]]) {
      const x = cx + ux * s + jit(r) * 0.15;
      const y = cy + uy * s + jit(r) * 0.15;
      marks += `M${n2(x - 0.7)} ${n2(y - 0.7)}L${n2(x + 0.7)} ${n2(y + 0.7)}M${n2(x + 0.7)} ${n2(y - 0.7)}L${n2(x - 0.7)} ${n2(y + 0.7)}`;
    }
  }
  out += lines(marks, 0.42);
  out += `<circle cx="${n2(a.x + 1.2)}" cy="${n2(a.y + 1.2)}" r="0.65" fill="${LAC}"/><circle cx="${n2(b.x - 1.2)}" cy="${n2(b.y + 1.2)}" r="0.65" fill="${LAC}"/>`;
  return out;
}

/** Proofs pegged on a string: blank paper, a plate-mark, the faint tone a wiped plate leaves, a state. */
function proofs(r: Rand): string {
  let out = '';
  const nail = P(PRINTS[0].X0 - 0.06, 1.95, WALL);
  const pegs = PRINTS.map((q) => P((q.X0 + q.X1) / 2, q.Y1 + 0.02, WALL));
  const stringPts = [nail, ...pegs, pt(IMG_R + 2, nail.y + 2)];
  let string = '';
  for (let i = 0; i < stringPts.length - 1; i++) {
    const a = stringPts[i];
    const b = stringPts[i + 1];
    string += curve([a, pt((a.x + b.x) / 2, Math.max(a.y, b.y) + 1), b]);
  }
  out += lines(string, 0.35);
  out += `<circle cx="${n2(nail.x)}" cy="${n2(nail.y)}" r="0.8" fill="${LAC}"/>`;
  PRINTS.forEach((q, i) => {
    const [a, b, c, d] = rectOnWall(q);
    const sag = 0.5 + r() * 0.7;
    const sheet = [a, pt((a.x + b.x) / 2, a.y + 0.6), b, pt(c.x + 0.3, c.y + sag * 0.4), pt((c.x + d.x) / 2, c.y + sag), d];
    out += solid(poly([pt(b.x, b.y + 0.4), pt(b.x + 1.3, b.y + 1.6), pt(c.x + 1.5, c.y + 1.8), pt((c.x + d.x) / 2 + 1.2, c.y + sag + 1.4), pt((c.x + d.x) / 2, c.y + sag), pt(c.x + 0.3, c.y + sag * 0.4)], true), LAC, ' opacity="0.42"');
    out += `<path d="${poly(sheet, true)}" fill="${PAPER}"/>`;
    out += solid(pen([...sheet, sheet[0]], 0.45, { profile: EVEN, straight: true, min: 0.8, r }));
    // The plate-mark: a bevel pressed into the paper, its lower and right edges in shadow.
    const m = 2.2;
    const tl = pt(a.x + m, a.y + m + 0.6);
    const br = pt(c.x - m, c.y - m - 2.4);
    out += lines(poly([pt(tl.x, br.y), tl, pt(br.x, tl.y)]), 0.22, LAC, ' opacity="0.8"');
    out += lines(poly([pt(br.x, tl.y), br, pt(tl.x, br.y)]), 0.42);
    // The plate tone: the ghost of ink a wiped plate always leaves, and nothing else.
    out += toneLines([tl.x + 0.5, tl.y + 0.5, br.x - tl.x - 1, br.y - tl.y - 1], 90, 0.9, () => 0.06, { r: sub(r), min: 0.1, floor: 0.02 });
    out += `<text x="${n2((tl.x + br.x) / 2)}" y="${n2(c.y - 0.9)}" text-anchor="middle" font-family="IM Fell English, serif" font-style="italic" font-size="2.4" fill="#5a3d26" opacity="0.85">${['I', 'II', 'III'][i]} st.</text>`;
    const pg = pegs[i];
    out += solid(poly([pt(pg.x - 1, pg.y - 1.6), pt(pg.x + 1, pg.y - 1.6), pt(pg.x + 0.7, pg.y + 3.2), pt(pg.x - 0.7, pg.y + 3.2)], true));
    out += lines(`M${n2(pg.x)} ${n2(pg.y - 1.2)}V${n2(pg.y + 2.8)}`, 0.25, PAPER);
  });
  return out;
}

/* ───────────── the bench ───────────── */

/** The light off the window onto the bench: falling off from the plate, and shadowed under the sill. */
function benchLight(X: number, z: number): number {
  const pool = Math.hypot(X / 0.75, (z - 1.32) / 0.4);
  return Math.max(0, Math.min(1, 1 - 0.75 * smooth(0.5, 1.5, pool) - 0.6 * smooth(1.55, 1.7, z)));
}

/** Where the window throws the shadow of a point onto the bench. */
const LIGHT = v3(0.02, 1.66, GLASS);
function shadowOf(X: number, Y: number, z: number): Pt {
  const t = (LIGHT.Y - BT) / (LIGHT.Y - Y);
  return P(LIGHT.X + (X - LIGHT.X) * t, BT, LIGHT.z + (z - LIGHT.z) * t);
}

/** The bench: the top in the grain, planked, with the plate's shadow on it; its thick front; the floor under it. */
function bench(r: Rand, accent: string): string {
  let out = '';
  const topQuad = [pt(IMG.x - 2, B_BACK), B_END_BACK, B_END_FRONT, pt(IMG.x - 2, B_FRONT)];
  const inTop = inPoly(topQuad);
  // The top is solid: it hides what is behind and under it, his coat included.
  out += `<path d="${poly([...topQuad.slice(0, 3), pt(B_END_FRONT.x, EDGE), pt(IMG.x - 2, EDGE)], true)}" fill="${PAPER}"/>`;
  const grain = noise2(31, 7);
  const plateShadow = inPoly(PLATE_XZ.map(([X, z]) => shadowOf(X, PL.Y, z)));
  const sandC = P(PL.X + 0.02, BT, PL.z);
  const armShadow = inPoly([P(0.4, BT, 1.2), P(0.5, BT, 1.22), P(0.3, BT, 1.27), P(0.22, BT, 1.25)]);
  const tone = (x: number, y: number) => {
    if (!inTop(x, y)) return 0;
    const { X, z } = onLevel(x, y, BT);
    const lit = benchLight(X, z);
    let v = 0.4 - 0.27 * lit + 0.2 * (grain(x * 0.2, y * 1.5) - 0.5);
    if (plateShadow(x, y)) v = Math.max(v, 0.62);
    if (Math.hypot((x - sandC.x - 4) / 26, (y - sandC.y - 6) / 6.5) < 1) v = Math.max(v, 0.56);
    if (armShadow(x, y)) v = Math.max(v, 0.5);
    return v;
  };
  out += toneRows(rowsBetween(B_BACK + 0.5, B_FRONT - 0.2, 1.0, 1.75, sub(r)), IMG.x - 1, B_END_FRONT.x + 1, tone, { r: sub(r), step: 1.0, min: 0.12, wave: 0.4 });
  // The planks: a dark seam between each, the near plank's arris catching the window.
  let seams = '';
  let arris = '';
  for (const z of [1.18, 1.42, 1.62]) {
    const a = P(0, BT, z);
    const xEnd = P(BENCH_R, BT, z).x;
    seams += `M${IMG.x - 1} ${n2(a.y)}H${n2(xEnd)}`;
    arris += `M${IMG.x - 1} ${n2(a.y + 0.6)}H${n2(xEnd - 0.4)}`;
  }
  out += lines(seams, 0.45) + lines(arris, 0.3, PAPER, ' opacity="0.75"');
  // The front of the top: its thickness in half-shadow, the arris lit, the underside dark.
  out += toneRows(rowsBetween(B_FRONT + 1.2, EDGE - 0.4, 1.0, 1.0), IMG.x - 1, B_END_FRONT.x - 0.5, (x) => 0.44 + 0.12 * smooth(40, 175, x), { r: sub(r), step: 1.5 });
  out += solid(pen([pt(IMG.x - 1, B_FRONT), B_END_FRONT], 1.0, { profile: EVEN, straight: true, r }));
  out += lines(`M${IMG.x - 1} ${n2(B_FRONT + 0.8)}H${n2(B_END_FRONT.x - 0.6)}`, 0.4, PAPER, ' opacity="0.9"');
  out += solid(pen([pt(IMG.x - 1, EDGE), pt(B_END_FRONT.x, EDGE)], 1.2, { profile: EVEN, straight: true, r }));
  out += solid(pen([B_END_FRONT, pt(B_END_FRONT.x, EDGE)], 1.0, { profile: EVEN, straight: true, r }));

  // The floor under it: in the bench's shadow, lighter past its end; the boards running back to the wall.
  const floorTone = (x: number, y: number) => {
    if (y < FLOOR_WALL + 0.4 || y < EDGE + 0.6) return 0;
    const { X } = onLevel(x, y, 0);
    return 0.7 - 0.07 * smooth(FLOOR_WALL, IMG_B, y) - 0.3 * smooth(0.52, 0.82, X);
  };
  out += toneRows(rowsBetween(EDGE + 1, IMG_B + 1, 0.95, 1.45, sub(r)), IMG.x - 1, IMG_R + 1, floorTone, { r: sub(r), step: 1.2 });
  let boards = '';
  for (let X = -0.96; X <= 1.3; X += 0.15) {
    const a = P(X, 0, WALL);
    const b = P(X, 0, 1.47);
    boards += `M${n2(a.x)} ${n2(Math.max(a.y, EDGE + 0.8))}L${n2(b.x)} ${n2(b.y)}`;
  }
  out += lines(boards, 0.32, PAPER, ' opacity="0.42"');
  out += lines(`M${n2(P(BENCH_R, 0, WALL).x)} ${n2(FLOOR_WALL)}H${IMG_R + 1}`, 0.5);
  // Curls that fell, and were swept no further than under the bench.
  for (const [X, z, side, k] of [[-0.62, 1.66, 1, 0.9], [-0.28, 1.58, -1, 1], [0.12, 1.52, 1, 0.95], [-0.05, 1.7, -1, 0.8]] as const) {
    out += curlOn(X, 0, z, side, k, sub(r), accent, ' opacity="0.8"');
  }
  // The legs: the near one at the end, square, its side toward the window catching a little light; a stub of the far one.
  const leg = (X0: number, X1: number, z0: number, z1: number) => {
    const y0 = EDGE + 0.5;
    const foot = (X: number, z: number) => pt(P(X, 0, z).x, Math.min(IMG_B + 2, P(X, 0, z).y));
    const side = [pt(P(X0, 0, z1).x, y0), pt(P(X0, 0, z0).x, y0), foot(X0, z0), foot(X0, z1)];
    const face = [pt(P(X0, 0, z0).x, y0), pt(P(X1, 0, z0).x, y0), foot(X1, z0), foot(X0, z0)];
    return solid(poly(side, true), UMBER) + solid(poly(face, true)) + lines(poly([pt(side[1].x + 0.3, y0 + 0.5), pt(side[2].x + 0.3, side[2].y)]), 0.35, PAPER, ' opacity="0.45"');
  };
  out += leg(0.44, 0.48, 1.0, 1.04);
  out += leg(0.44, 0.48, 1.72, 1.76);
  return out;
}

/* ───────────── the things on the bench ───────────── */

/** The oil lamp, unlit, and the engraver's globe of water on its stand before it. */
function lampAndGlobe(r: Rand): string {
  let out = '';
  // The lamp: a turned foot and stem, the round font, the burner, and the glass chimney.
  {
    const k = F / LAMP.z;
    const ax = (h: number) => P(LAMP.X, BT + h, LAMP.z);
    const prof: [number, number][] = [[0, 0.046], [0.012, 0.046], [0.02, 0.03], [0.032, 0.013], [0.1, 0.011], [0.112, 0.024], [0.13, 0.04], [0.15, 0.044], [0.17, 0.035], [0.184, 0.019], [0.196, 0.017], [0.2, 0.022], [0.214, 0.022]];
    const right = prof.map(([h, w]) => pt(ax(h).x + w * k, ax(h).y));
    const left = prof.map(([h, w]) => pt(ax(h).x - w * k, ax(h).y));
    const foot = ax(0);
    const fr = 0.046 * k;
    const under: Pt[] = [];
    for (let a = 10; a <= 170; a += 20) under.push(pt(foot.x + Math.cos(rad(a)) * fr, foot.y + Math.sin(rad(a)) * fr * 0.42));
    // Up the right side, across the burner, down the left and round the front of the foot.
    const silhouette = [...right, ...left.slice().reverse(), ...under.slice().reverse()];
    out += solid(poly(silhouette, true), UMBER);
    out += solid(pen(left, 0.5, { profile: EVEN, min: 0.8, r, steps: 2 }));
    out += lines(curve([right[6], pt(right[7].x - 0.9, right[7].y), right[8]].map((p) => pt(p.x - 1.1, p.y))), 0.55, PAPER, ' opacity="0.8"');
    out += lines(curve([pt(right[0].x - 1.4, right[0].y - 0.4), pt(right[1].x - 1.3, right[1].y)]), 0.45, PAPER, ' opacity="0.7"');
    out += lines(`M${n2(right[3].x - 0.5)} ${n2(right[3].y)}L${n2(right[4].x - 0.5)} ${n2(right[4].y)}`, 0.35, PAPER, ' opacity="0.7"');
    // The chimney: glass, the wall seen through it a little paler; a bright stroke down one side.
    const ch: [number, number][] = [[0.214, 0.02], [0.232, 0.028], [0.258, 0.03], [0.282, 0.021], [0.3, 0.014], [0.4, 0.014]];
    const cr = ch.map(([h, w]) => pt(ax(h).x + w * k, ax(h).y));
    const cl = ch.map(([h, w]) => pt(ax(h).x - w * k, ax(h).y));
    out += `<path d="${poly(spline([...cr, ...cl.slice().reverse()], 2), true)}" fill="${PAPER}" opacity="0.55"/>`;
    out += lines(curve(cr) + curve(cl), 0.35);
    const lip = ax(0.4);
    out += `<ellipse cx="${n2(lip.x)}" cy="${n2(lip.y)}" rx="${n2(0.014 * k)}" ry="0.5" fill="none" stroke="${LAC}" stroke-width="0.35"/>`;
    out += lines(curve(cr.slice(1, 5).map((p) => pt(p.x - 0.8, p.y))), 0.45, PAPER);
    // A bottle of oil beside it, against the wall.
    const btl = P(-0.82, BT, 1.73);
    const bottle = [pt(btl.x - 2, btl.y), pt(btl.x - 2.1, btl.y - 4.8), pt(btl.x - 0.8, btl.y - 6.1), pt(btl.x - 0.7, btl.y - 7.8), pt(btl.x + 0.7, btl.y - 7.8), pt(btl.x + 0.8, btl.y - 6.1), pt(btl.x + 2.1, btl.y - 4.8), pt(btl.x + 2, btl.y)];
    out += solid(poly(spline(bottle, 2), true));
    out += lines(`M${n2(btl.x + 1.2)} ${n2(btl.y - 0.8)}L${n2(btl.x + 1.3)} ${n2(btl.y - 4.4)}`, 0.4, PAPER, ' opacity="0.7"');
    out += `<rect x="${n2(btl.x - 0.8)}" y="${n2(btl.y - 9.3)}" width="1.6" height="1.6" fill="${UMBER}" stroke="${LAC}" stroke-width="0.3"/>`;
  }
  // The globe: a glass ball full of water on a turned stand, a cork in its neck. It shows the window
  // small and upside down, as a lens does.
  {
    const k = F / GLOBE.z;
    const c = P(GLOBE.X, GLOBE.Y, GLOBE.z);
    const R = GLOBE.R * k;
    const foot = P(GLOBE.X, BT, GLOBE.z);
    const fr = 0.034 * k;
    out += `<ellipse cx="${n2(foot.x)}" cy="${n2(foot.y - 0.5)}" rx="${n2(fr)}" ry="${n2(fr * 0.42)}" fill="${UMBER}" stroke="${LAC}" stroke-width="0.45"/>`;
    const cup = c.y + R * 0.86;
    out += solid(poly([pt(foot.x - 1.0, foot.y - 1), pt(foot.x - 0.7, cup), pt(foot.x + 0.7, cup), pt(foot.x + 1.0, foot.y - 1)], true), UMBER, ` stroke="${LAC}" stroke-width="0.4"`);
    out += `<ellipse cx="${n2(c.x)}" cy="${n2(cup)}" rx="${n2(R * 0.5)}" ry="${n2(R * 0.2)}" fill="${UMBER}" stroke="${LAC}" stroke-width="0.4"/>`;
    out += `<circle cx="${n2(c.x)}" cy="${n2(c.y)}" r="${n2(R)}" fill="${PAPER}" stroke="${LAC}" stroke-width="0.5"/>`;
    // Round its rim the glass turns the dark of the wall in on itself.
    const inG = (x: number, y: number) => Math.hypot(x - c.x, y - c.y) / R;
    out += toneLines([c.x - R, c.y - R, 2 * R, 2 * R], 90, 0.7, (x, y) => { const q = inG(x, y); return q > 0.97 ? 0 : 0.55 * smooth(0.55, 0.95, q) + (y > c.y + R * 0.15 && x < c.x - R * 0.05 ? 0 : 0.1); }, { r: sub(r), min: 0.1 });
    // The window in the water, small, upside down and the wrong way about.
    const w0 = pt(c.x - R * 0.62, c.y + R * 0.12);
    const ww = R * 0.62;
    const wh = R * 0.46;
    out += `<path d="${poly([w0, pt(w0.x + ww, w0.y), pt(w0.x + ww, w0.y + wh), pt(w0.x, w0.y + wh)], true)}" fill="${PAPER}"/>`;
    out += lines(`M${n2(w0.x)} ${n2(w0.y + wh * 0.55)}H${n2(w0.x + ww)}M${n2(w0.x + ww * 0.42)} ${n2(w0.y)}V${n2(w0.y + wh)}`, 0.3);
    out += lines(poly([w0, pt(w0.x + ww, w0.y), pt(w0.x + ww, w0.y + wh), pt(w0.x, w0.y + wh)], true), 0.3);
    out += solid(poly([pt(w0.x, w0.y), pt(w0.x + ww, w0.y), pt(w0.x + ww, w0.y + wh * 0.22), pt(w0.x, w0.y + wh * 0.22)], true), LAC, ' opacity="0.7"');
    // The neck and its cork; the bright edge of the glass.
    out += solid(poly([pt(c.x - 1.1, c.y - R + 0.3), pt(c.x - 1.1, c.y - R - 1.6), pt(c.x + 1.1, c.y - R - 1.6), pt(c.x + 1.1, c.y - R + 0.3)], true), PAPER, ` stroke="${LAC}" stroke-width="0.4"`);
    out += solid(poly([pt(c.x - 0.9, c.y - R - 1.5), pt(c.x - 0.8, c.y - R - 3.1), pt(c.x + 0.8, c.y - R - 3.1), pt(c.x + 0.9, c.y - R - 1.5)], true), UMBER, ` stroke="${LAC}" stroke-width="0.35"`);
    out += lines(curve([pt(c.x + R * 0.38, c.y - R * 0.74), pt(c.x + R * 0.68, c.y - R * 0.46), pt(c.x + R * 0.8, c.y - R * 0.1)]), 0.6, PAPER);
  }
  return out;
}

/** The tools: gravers, the scraper, the dividers, and curls of copper everywhere. */
function tools(r: Rand, accent: string): string {
  let out = '';
  const bx = (X: number, z: number, up = 0) => P(X, BT + up, z);
  // The dividers, open, lying across the near corner.
  const hinge = bx(-0.44, 1.07, 0.008);
  out += solid(pen([hinge, bx(-0.6, 1.0)], 1.0, { profile: (t) => 1 - t * 0.85, min: 0.1, straight: true, r }) + pen([hinge, bx(-0.27, 0.99)], 1.0, { profile: (t) => 1 - t * 0.85, min: 0.1, straight: true, r }));
  out += `<circle cx="${n2(hinge.x)}" cy="${n2(hinge.y)}" r="1.4" fill="${PAPER}" stroke="${LAC}" stroke-width="0.6"/>`;
  // Gravers, lying: the mushroom handle of dark wood with its flat underneath, a bright ferrule, the long square blade.
  const graver = (hX: number, hz: number, pX: number, pz: number) => {
    const a = bx(hX, hz, 0.014);
    const b = bx(pX, pz, 0.004);
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    const ux = (b.x - a.x) / len;
    const uy = (b.y - a.y) / len;
    const T = (s: number, t: number) => pt(a.x + ux * s - uy * t, a.y + uy * s + ux * t);
    const knob = [T(0, 0.1), T(0.4, -1.3), T(1.6, -1.95), T(3.2, -1.6), T(4.5, -0.75), T(4.9, -0.45), T(4.9, 0.45), T(4.4, 0.75), T(3.0, 1.15), T(1.4, 1.25), T(0.3, 0.95)];
    let s = `<path d="${poly(spline([...knob, knob[0]], 2), true)}" fill="${UMBER}" stroke="${LAC}" stroke-width="0.45" stroke-linejoin="round"/>`;
    s += lines(curve([T(1.0, -1.3), T(2.2, -1.45), T(3.6, -1.0)]), 0.45, PAPER, ' opacity="0.7"');
    s += `<path d="${poly([T(4.9, -0.55), T(5.9, -0.48), T(5.9, 0.48), T(4.9, 0.55)], true)}" fill="${PAPER}" stroke="${LAC}" stroke-width="0.35"/>`;
    s += solid(pen([T(5.9, 0), lerp(T(5.9, 0), b, 0.86)], 0.85, { profile: EVEN, min: 0.8, straight: true, r }));
    s += solid(poly([lerp(T(5.9, -0.42), b, 0.85), b, lerp(T(5.9, 0.42), b, 0.85)], true));
    s += lines(poly([T(6.6, -0.12), lerp(T(5.9, 0), b, 0.8)]), 0.2, PAPER, ' opacity="0.75"');
    return s;
  };
  out += graver(-0.38, 1.21, -0.25, 1.26);
  out += graver(-0.16, 1.05, -0.03, 1.09);
  // The scraper, three-edged, its blade bright.
  const sc0 = bx(0.26, 1.04, 0.012);
  const sc1 = bx(0.44, 1.1, 0.006);
  const mid = lerp(sc0, sc1, 0.42);
  out += solid(pen([sc0, mid], 1.7, { profile: (t) => 0.75 + Math.sin(t * Math.PI) * 0.3, min: 0.6, straight: true, r }), UMBER, ` stroke="${LAC}" stroke-width="0.35"`);
  out += `<path d="${poly([pt(mid.x, mid.y - 0.9), sc1, pt(mid.x, mid.y + 0.9)], true)}" fill="${PAPER}" stroke="${LAC}" stroke-width="0.45" stroke-linejoin="round"/>`;
  out += lines(`M${n2(mid.x + 0.4)} ${n2(mid.y)}L${n2(sc1.x - 1)} ${n2(sc1.y)}`, 0.25);
  // Curls of copper, brushed off the plate: bright, and every one of them cut from it.
  const curls: [number, number, number, number][] = [
    [-0.23, 1.37, 1, 1], [-0.3, 1.31, -1, 0.95], [-0.25, 1.21, 1, 1.05], [-0.34, 1.4, -1, 0.85], [0.0, 1.13, 1, 1.05],
    [0.13, 1.08, -1, 1.1], [0.02, 1.03, 1, 1], [0.35, 1.16, -1, 0.95], [-0.47, 1.14, 1, 1], [-0.24, 1.56, -1, 0.85],
  ];
  for (const [X, z, side, k] of curls) out += curlOn(X, BT, z, side, k, sub(r), accent);
  return out;
}

/* ───────────── curls of copper ───────────── */

/** A helix of ribbon round an axis from `c`: `len` long, its loops from `r0` to `r1` round, `turns` of them. */
function coil(c: V3, axis: V3, len: number, r0: number, r1: number, turns: number, ph: number, n: number): V3[] {
  const l = Math.hypot(axis.X, axis.Y, axis.z);
  const a = v3(axis.X / l, axis.Y / l, axis.z / l);
  // Two directions square to the axis: one level, one across it.
  const ul = Math.hypot(a.z, a.X) || 1;
  const u = v3(a.z / ul, 0, -a.X / ul);
  const w = v3(a.Y * u.z - a.z * u.Y, a.z * u.X - a.X * u.z, a.X * u.Y - a.Y * u.X);
  const out: V3[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const th = ph + t * turns * Math.PI * 2;
    const R = r0 + (r1 - r0) * t;
    const s = t * len;
    const cs = Math.cos(th) * R;
    const sn = Math.sin(th) * R;
    out.push(v3(c.X + a.X * s + u.X * cs + w.X * sn, c.Y + a.Y * s + u.Y * cs + w.Y * sn, c.z + a.z * s + u.z * cs + w.z * sn));
  }
  return out;
}

/** A curl drawn: a ribbon of copper twisting as it turns, its edges in ink. */
function curlInk(pts: Pt[], width: number, r: Rand, accent: string, more = ''): string {
  const d = pen(pts, width, { profile: (t) => 0.4 + 0.6 * Math.abs(Math.sin(t * 9.4 + 0.6)), min: 0.4, r, steps: 2 });
  return `<path d="${d}" fill="${accent}" stroke="${LAC}" stroke-width="0.2" stroke-linejoin="round"${more}/>`;
}

/**
 * A curl lying at (X, z) on a level at height Y. Its axis lies level, turned so the eye sees its loops
 * half open, whichever way it lies: `side` says which of the two ways that can be.
 */
function curlOn(X: number, Y: number, z: number, side: number, k: number, r: Rand, accent: string, more = ''): string {
  // A shaving winds tighter toward its heart, so it is drawn as a cone of turns seen nearly down its
  // axis: a spiral, which reads as a curl at any size, where a coil seen side-on reads as a letter.
  const R = 0.0155 * k;
  const len = 0.018 * k;
  const vl = Math.hypot(X, Y - EYE, z);
  const vXZ = Math.hypot(X, z) / vl;
  const psi = Math.atan2(z, X);
  const phi = psi + side * Math.acos(Math.min(0.98, (0.8 + 0.08 * r()) / vXZ));
  const ax = v3(Math.cos(phi), 0, Math.sin(phi));
  const turns = 1.7 + r() * 0.5;
  const pts = coil(v3(X - (ax.X * len) / 2, Y + R, z - (ax.z * len) / 2), ax, len, R * 0.35, R, turns, r() * 6.28, Math.round(turns * 14)).map((p) => P(p.X, p.Y, p.z));
  return curlInk(pts, (F * 0.0048 * k) / z, r, accent, more);
}

/** The curl the burin raises, in the room: a spring coming up off the point and curling back over the blade. */
function curl3(): V3[] {
  const axis = v3(0.35, 0.6, 1.2);
  const raw = coil(v3(0, 0, 0), axis, 0.068, 0.009, 0.017, 2.4, -Math.PI / 2, 27);
  // Start it at the point itself.
  const o = raw[0];
  return raw.map((p) => v3(TIP.X + p.X - o.X, PL.Y + 0.001 + p.Y - o.Y, TIP.z + p.z - o.z));
}

/* ───────────── the sandbag and the plate ───────────── */

/** The sandbag: a round leather cushion, stitched round its middle, the plate's weight on it. */
function sandbag(r: Rand): string {
  let out = '';
  const c = { X: PL.X + 0.02, z: PL.z - 0.01 };
  const R = 0.17;
  const ring = (Y: number, k: number) => {
    const pts: Pt[] = [];
    for (let a = 0; a <= 180; a += 12) pts.push(P(c.X + Math.cos(rad(a)) * R * k, Y, c.z - Math.sin(rad(a)) * R * k));
    return pts;
  };
  const girth = ring(BT + 0.032, 1);
  const foot = ring(BT + 0.002, 0.9);
  const outline = [...girth, ...foot.slice().reverse()];
  out += `<path d="${poly(outline, true)}" fill="${UMBER}"/>`;
  const shape = inPoly(outline);
  const gy = Math.max(...girth.map((p) => p.y));
  out += toneRows(rowsBetween(gy - 7, gy + 5, 0.7, 0.7, sub(r)), girth[girth.length - 1].x - 1, girth[0].x + 1, (x, y) => (shape(x, y) ? 0.5 + 0.35 * smooth(gy - 5, gy + 3, y) + 0.1 * smooth(80, 110, x) : 0), { r: sub(r), step: 0.7 });
  out += lines(curve(girth), 0.35, PAPER, ' stroke-dasharray="0.7 0.9" opacity="0.8"');
  out += solid(pen(foot, 0.6, { profile: EVEN, min: 0.6, r }));
  return out;
}

/**
 * The copper: polished, so it shows the room. The window in it upside down, the roofs hanging from
 * the rail and the spire pointing down, the bars where the bars are, the lath of the blind; the burin
 * and the curl. Nothing else: not the face over it, not the hand.
 */
function copperPlate(r: Rand, accent: string): string {
  let out = '';
  const [NL, NR, FR, FL] = PLATE;
  const d = poly(PLATE, true);
  const top = Math.min(...PLATE.map((p) => p.y)) - 1;
  const bot = Math.max(...PLATE.map((p) => p.y)) + 1;
  const left = Math.min(...PLATE.map((p) => p.x)) - 1;
  const right = Math.max(...PLATE.map((p) => p.x)) + 1;
  const lathR = flipY(BLIND_Y);
  const railR = flipY(P(0, RAIL, GLASS).y);
  const jambR = P(WIN.X1, 1.2, GLASS).x;
  let inner = '';
  // The ground: pale copper where the sky is, deeper where the reflections are dark.
  inner += `<path d="${d}" fill="${PAPER}"/><path d="${d}" fill="${accent}" opacity="0.28"/>`;
  const deep = (pts: Pt[], o: number) => `<path d="${poly(pts, true)}" fill="${accent}" opacity="${o}"/>`;
  inner += deep([pt(left, lathR), pt(right, lathR), pt(right, bot), pt(left, bot)], 0.36);
  inner += deep([pt(jambR, top), pt(right, top), pt(right, bot), pt(jambR, bot)], 0.4);
  const roofR = ROOFS.map(([x, y]) => pt(x, flipY(y)));
  inner += deep([pt(left, top), ...roofR, pt(right, top)], 0.2);
  // The reflections, engraved: the roofs in level rows, the blind likewise.
  const roofTone = (x: number, y: number) => {
    if (x > jambR) return 0;
    const ry = flipY(y);
    return ry > roofAt(x) ? 0.22 + (x > 75.7 && x < 77.3 ? 0.28 : 0) : 0;
  };
  inner += toneRows(rowsBetween(top, flipY(66), 1.2, 1.2, sub(r)), left, jambR, roofTone, { r: sub(r), step: 0.8, min: 0.12 });
  inner += lines(poly(roofR), 0.3, UMBER);
  const blindTone = (x: number, y: number) => (x < jambR && y > lathR + 1 ? 0.3 + 0.1 * smooth(lathR, bot, y) : 0);
  inner += toneRows(rowsBetween(lathR + 1.4, bot, 1.1, 1.25, sub(r)), left, jambR, blindTone, { r: sub(r), step: 0.8 });
  // The bars, in the copper.
  let bars = '';
  for (const X of VBARS) { const a = P(X, 1.2, GLASS).x; bars += `M${n2(a)} ${n2(railR)}V${n2(lathR)}`; }
  bars += `M${n2(left)} ${n2(flipY(P(0, HBAR, GLASS).y))}H${n2(jambR)}`;
  inner += lines(bars, 0.55, UMBER, ' opacity="0.9"');
  for (const [a, b] of STILES) {
    const xa = P(a, 1.5, GLASS).x;
    const xb = P(b, 1.5, GLASS).x;
    inner += solid(poly([pt(xa, top), pt(xb, top), pt(xb, lathR), pt(xa, lathR)], true), UMBER, ' opacity="0.88"');
  }
  inner += solid(poly([pt(left, top), pt(jambR, top), pt(jambR, railR), pt(left, railR)], true), UMBER, ' opacity="0.88"');
  inner += solid(pen([pt(left, lathR), pt(jambR, lathR)], 1.4, { profile: EVEN, straight: true, r }), UMBER, ' opacity="0.88"');
  // The curl, hanging down from the point in the copper as it rises from it in the room.
  inner += curlInk(curl3().map((p) => M(p.X, p.Y, p.z)), 1.25, r, accent, ' opacity="0.8"');
  // The burin in the copper: point to point with itself, its handle below in the air, held by nothing.
  const tip = P(TIP.X, TIP.Y, TIP.z);
  const heelR = M(HEEL.X, HEEL.Y, HEEL.z);
  inner += solid(pen([lerp(heelR, tip, 0.02), tip], 1.15, { profile: (t) => 1 - t * 0.75, min: 0.15, straight: true, r }), LAC, ' opacity="0.9"');
  inner += knobMark(heelR, tip);
  // A sheen across the polish.
  inner += `<path d="${poly([lerp(FL, FR, 0.5), lerp(FL, FR, 0.72), lerp(NL, NR, 0.98), lerp(NL, NR, 0.74)], true)}" fill="${PAPER}" opacity="0.2"/>`;
  inner += `<path d="${poly([lerp(FL, FR, 0.06), lerp(FL, FR, 0.13), lerp(NL, NR, 0.3), lerp(NL, NR, 0.22)], true)}" fill="${PAPER}" opacity="0.1"/>`;
  out += `<clipPath id="§uwplate"><path d="${d}"/></clipPath><g clip-path="url(#§uwplate)">${inner}</g>`;
  // The edges: bevelled, catching the window along the far side; the thickness along the near.
  out += solid(pen([NL, NR], 1.1, { profile: EVEN, straight: true, min: 0.7, r }) + pen([NR, FR], 0.85, { profile: EVEN, straight: true, min: 0.7, r }));
  out += solid(pen([FR, FL, NL], 0.5, { profile: EVEN, straight: true, min: 0.7, r }));
  out += lines(poly([pt(FL.x + 1.2, FL.y + 0.9), pt(FR.x - 1.2, FR.y + 0.9)]), 0.4, PAPER, ' opacity="0.9"');
  out += lines(poly([pt(NL.x + 0.6, NL.y + 1.3), pt(NR.x - 0.2, NR.y + 1.4)]), 0.55);
  return out;
}

/** The burin's handle as the copper shows it from beneath: the turned knob, its flat, the ferrule. */
function knobMark(heel: Pt, tip: Pt): string {
  const dx = heel.x - tip.x;
  const dy = heel.y - tip.y;
  const l = Math.hypot(dx, dy);
  const ux = dx / l;
  const uy = dy / l;
  const T = (s: number, t: number) => pt(heel.x + ux * s - uy * t, heel.y + uy * s + ux * t);
  const knob = [T(0, -1.9), T(2.2, -3.1), T(5, -2.9), T(6.4, 0), T(5, 2.9), T(2.2, 3.1), T(0, 1.9)];
  let out = `<path d="${poly(spline([...knob, knob[0]], 3), true)}" fill="${UMBER}" stroke="${LAC}" stroke-width="0.45" opacity="0.92"/>`;
  out += `<path d="${poly([T(-1.2, -1.3), T(0.3, -1.5), T(0.3, 1.5), T(-1.2, 1.3)], true)}" fill="${PAPER}" stroke="${LAC}" stroke-width="0.35" opacity="0.85"/>`;
  out += lines(curve([T(1.8, -2.4), T(4.2, -2.3), T(5.5, -0.7)]), 0.4, PAPER, ' opacity="0.65"');
  return out;
}

/* ───────────── the engraver ───────────── */

/** The head's frame: (px, py) in head radii, px toward the face; the head bent down toward the work. */
const HEAD_P = P(HEAD.X, HEAD.Y, HEAD.z);
function H(px: number, py: number): Pt {
  const t = rad(TILT);
  const sx = -px * HR;
  const sy = py * HR;
  return pt(HEAD_P.x + sx * Math.cos(t) - sy * Math.sin(t), HEAD_P.y + sx * Math.sin(t) + sy * Math.cos(t));
}

/** The engraver: a tall stool, coat-tails and legs behind the bench's end; above it his back, arm and head. */
function engraver(r: Rand): { behind: string; front: string } {
  let behind = '';
  let front = '';
  const hip = P(0.86, 0.66, 1.47);
  const waistFront = P(0.52, BT, 1.4);
  const waistBack = P(0.79, BT, 1.47);
  // The stool: a round seat and splayed legs with a rung.
  const seat = P(0.87, 0.62, 1.47);
  let stool = '';
  stool += pen([pt(seat.x - 7, seat.y + 1), pt(seat.x - 11, IMG_B + 2)], 1.7, { profile: EVEN, straight: true, r });
  stool += pen([pt(seat.x + 6, seat.y + 1), pt(seat.x + 10, IMG_B + 2)], 1.9, { profile: EVEN, straight: true, r });
  stool += pen([pt(seat.x - 10, seat.y + 40), pt(seat.x + 9.5, seat.y + 40)], 1.3, { profile: EVEN, straight: true, r });
  behind += solid(stool);
  behind += lines(`M${n2(seat.x + 6.6)} ${n2(seat.y + 3)}L${n2(seat.x + 10.4)} ${IMG_B + 1}`, 0.35, PAPER, ' opacity="0.6"');
  // The lower coat: from the waist over the stool's seat, the tails hanging behind.
  const lower: Pt[] = [waistFront, waistBack, pt(hip.x + 1, hip.y - 8), pt(hip.x + 5, hip.y + 4), pt(hip.x + 6, hip.y + 22), pt(hip.x + 3, hip.y + 33), pt(hip.x - 5, hip.y + 31), pt(hip.x - 10, hip.y + 14), pt(hip.x - 26, hip.y + 6), pt(waistFront.x - 4, waistFront.y + 14)];
  behind += solid(poly(spline([...lower, lower[0]], 3), true));
  behind += lines(curve([pt(hip.x + 3.6, hip.y + 2), pt(hip.x + 4.2, hip.y + 16), pt(hip.x + 2.4, hip.y + 30)]), 0.4, PAPER, ' opacity="0.55"');

  // The upper body: the back bowed over the bench in a long dark coat.
  const nape = H(-0.78, 0.74);
  const hump = P(0.58, 1.1, 1.46);
  const back1 = P(0.73, 0.98, 1.47);
  const back2 = P(0.81, 0.84, 1.47);
  const chest = P(0.44, 0.97, 1.38);
  const throat = H(0.25, 1.12);
  const upper: Pt[] = [waistFront, chest, lerp(chest, throat, 0.6), throat, H(-0.2, 1.28), nape, H(-1.25, 0.3), lerp(H(-1.25, 0.3), hump, 0.5), hump, back1, back2, waistBack];
  front += solid(poly(spline([...upper, upper[0]], 3), true));
  // The lit edge along the top of the back, from the window; white lines in the cloth below it.
  front += lines(curve([lerp(H(-1.25, 0.3), hump, 0.4), pt(hump.x - 2, hump.y - 0.6), pt(hump.x + 6, hump.y + 1.6), pt(back1.x + 1.2, back1.y - 0.4)]), 0.55, PAPER, ' opacity="0.75"');
  let folds = '';
  for (let i = 0; i < 4; i++) {
    const k = 0.25 + i * 0.13;
    folds += curve([lerp(nape, hump, 0.5 + i * 0.1), lerp(hump, back1, 0.3 + i * 0.12), lerp(back1, waistBack, 0.2 + k)].map((p) => pt(p.x - 2 - i * 1.6, p.y + 2.5 + i * 2.2)));
  }
  front += lines(folds, 0.32, PAPER, ' opacity="0.45"');
  // The collar: white, high, the black stock tied under it.
  const collar = [H(0.05, 0.95), H(0.42, 1.15), H(0.12, 1.42), H(-0.55, 1.2), H(-0.82, 0.82), H(-0.6, 0.66)];
  front += `<path d="${poly(spline([...collar, collar[0]], 3), true)}" fill="${PAPER}" stroke="${LAC}" stroke-width="0.4"/>`;
  front += solid(poly(spline([H(0.2, 1.2), H(0.44, 1.32), H(0.26, 1.58), H(-0.12, 1.46)], 3), true));
  // The head: pale, long in the nose, bent to the work; a skullcap, white hair, a loupe in the eye.
  const face = [H(-0.98, 0.0), H(-0.92, -0.6), H(-0.38, -1.04), H(0.25, -1.02), H(0.7, -0.72), H(0.88, -0.36), H(0.86, -0.16), H(1.62, 0.34), H(1.0, 0.44), H(0.98, 0.56), H(0.9, 0.64), H(0.93, 0.84), H(0.52, 1.0), H(0.15, 0.98), H(-0.55, 0.72)];
  front += `<path d="${poly(spline([...face, face[0]], 3), true)}" fill="${PAPER}" stroke="${LAC}" stroke-width="0.6" stroke-linejoin="round"/>`;
  // The near cheek is turned from the window: a patch of fine hatching on it, the jaw's edge darker.
  const cheek = [H(0.52, 0.12), H(0.7, 0.3), H(0.66, 0.6), H(0.42, 0.84), H(0.08, 0.86), H(-0.08, 0.6), H(0.06, 0.3), H(0.28, 0.12)];
  const inCheek = inPoly(cheek);
  const cx = cheek.map((p) => p.x);
  const cy = cheek.map((p) => p.y);
  front += toneLines([Math.min(...cx), Math.min(...cy), Math.max(...cx) - Math.min(...cx), Math.max(...cy) - Math.min(...cy)], TILT + 70, 0.7, (x, y) => (inCheek(x, y) ? 0.26 : 0), { r: sub(r), min: 0.12, wave: 0.05 });
  front += lines(curve([H(0.86, 0.66), H(0.72, 0.62)]) + curve([H(0.62, 0.92), H(0.2, 0.97)]), 0.4);
  const cap = [H(-0.95, -0.4), H(-0.66, -0.95), H(-0.05, -1.17), H(0.46, -0.99), H(0.44, -0.8), H(-0.12, -0.84), H(-0.62, -0.58)];
  front += solid(poly(spline([...cap, cap[0]], 3), true));
  front += lines(curve([H(-0.6, -0.86), H(-0.1, -1.05), H(0.3, -0.93)]), 0.3, PAPER, ' opacity="0.7"');
  let hair = '';
  for (let i = 0; i < 7; i++) {
    const a = H(-0.92 + i * 0.05, -0.36 + i * 0.13);
    const b = H(-1.14 + i * 0.04, -0.12 + i * 0.15);
    hair += `M${n2(a.x)} ${n2(a.y)}L${n2(b.x)} ${n2(b.y)}`;
  }
  front += lines(hair, 0.3);
  const ear = [H(-0.2, -0.3), H(-0.42, -0.3), H(-0.56, -0.08), H(-0.5, 0.22), H(-0.34, 0.4), H(-0.18, 0.34), H(-0.22, 0.1)];
  front += `<path d="${poly(spline([...ear, ear[0]], 3), true)}" fill="${PAPER}" stroke="${LAC}" stroke-width="0.5" stroke-linejoin="round"/>`;
  front += lines(curve([H(-0.27, -0.17), H(-0.42, -0.06), H(-0.4, 0.16), H(-0.3, 0.26)]), 0.35);
  // The brow, heavy over the eye; the loupe screwed into the eye under it, a short black barrel
  // looking down at the copper, the ring of its lens catching the window.
  front += solid(pen([H(0.4, -0.42), H(0.62, -0.46), H(0.84, -0.36)], 1.1, { profile: (t) => 0.5 + 0.5 * Math.sin(t * Math.PI), min: 0.4, r }));
  const e0 = H(0.56, -0.2);
  const e1 = H(1.0, -0.1);
  const ll = Math.hypot(e1.x - e0.x, e1.y - e0.y);
  const lu = pt((e1.x - e0.x) / ll, (e1.y - e0.y) / ll);
  const ln = pt(-lu.y, lu.x);
  const side = (p: Pt, w: number) => [pt(p.x + ln.x * w, p.y + ln.y * w), pt(p.x - ln.x * w, p.y - ln.y * w)];
  const [a0, b0] = side(e0, 1.15);
  const [a1, b1] = side(e1, 1.5);
  front += solid(poly([a0, a1, b1, b0], true));
  const ang = (Math.atan2(lu.y, lu.x) * 180) / Math.PI;
  front += `<ellipse cx="${n2(e1.x)}" cy="${n2(e1.y)}" rx="0.55" ry="1.5" transform="rotate(${n2(ang)} ${n2(e1.x)} ${n2(e1.y)})" fill="${UMBER}" stroke="${PAPER}" stroke-width="0.4"/>`;
  front += lines(poly(side(lerp(e0, e1, 0.45), 1.3)), 0.25, PAPER, ' opacity="0.6"');
  // The near arm: shoulder down to the elbow on the bench, the forearm out to the hand on the burin.
  const nearSh = P(0.45, 1.02, 1.39);
  const nearEl = P(0.43, 0.93, 1.3);
  const wrist = P(0.27, 0.995, 1.37);
  front += `<path d="${pen([nearSh, nearEl, wrist], 0.08 * F / 1.33, { profile: (t) => 1 - t * 0.38, min: 0.6, r })}" fill="${LAC}"/>`;
  front += lines(curve([lerp(nearEl, wrist, 0.15), lerp(nearEl, wrist, 0.9)].map((p) => pt(p.x + 0.3, p.y - 3.4))), 0.45, PAPER, ' opacity="0.8"');
  front += lines(curve([lerp(nearSh, nearEl, 0.1), lerp(nearSh, nearEl, 0.75)].map((p) => pt(p.x - 4, p.y))), 0.4, PAPER, ' opacity="0.6"');
  front += solid(pen([pt(wrist.x + 1.4, wrist.y - 3.4), pt(wrist.x + 0.6, wrist.y + 3)], 1.3, { profile: EVEN, straight: true, r }), PAPER, ' opacity="0.92"');
  front += grip(P(HEEL.X, HEEL.Y, HEEL.z), P(TIP.X, TIP.Y, TIP.z));
  return { behind, front };
}

/** His hand on the burin: the palm over the handle, the knuckles up, the forefinger along the blade. */
function grip(heel: Pt, tip: Pt): string {
  const dx = tip.x - heel.x;
  const dy = tip.y - heel.y;
  const l = Math.hypot(dx, dy);
  const ux = dx / l;
  const uy = dy / l;
  // s runs toward the point; t across, positive below the blade.
  const T = (s: number, t: number) => pt(heel.x + ux * s - uy * t, heel.y + uy * s + ux * t);
  const back = [T(-7.4, -2.9), T(-4.2, -3.9), T(-0.6, -3.7), T(1.8, -2.7), T(3.6, -1.5), T(6.8, -0.9), T(8.4, -0.5), T(8.6, 0.2), T(6.6, 0.6), T(3.4, 0.9), T(2.6, 2.4), T(0.2, 3.4), T(-3.4, 3.4), T(-7.2, 2.3)];
  let out = `<path d="${poly(spline([...back, back[0]], 3), true)}" fill="${PAPER}" stroke="${LAC}" stroke-width="0.5" stroke-linejoin="round"/>`;
  // Knuckles, the line of the forefinger, the fingers curled under the handle.
  out += lines(curve([T(-1.4, -3.5), T(0.2, -2.2), T(2.0, -1.4)]) + curve([T(3.0, -0.6), T(6.4, -0.2)]) + curve([T(-2.6, 0.9), T(0.0, 1.8), T(2.2, 1.4)]) + curve([T(-5.2, 1.6), T(-2.6, 2.7), T(0.4, 2.9)]), 0.3);
  out += lines(curve([T(-6.8, -1.2), T(-4.2, -2.4), T(-1.4, -2.6)]), 0.26);
  return out;
}

/** The burin: its point in the copper, its blade lifted to the hand; the curl it raises. */
function burin(r: Rand, accent: string): string {
  let out = '';
  const tip = P(TIP.X, TIP.Y, TIP.z);
  const heel = P(HEEL.X, HEEL.Y, HEEL.z);
  const from = lerp(heel, tip, 0.5);
  out += solid(pen([from, tip], 1.15, { profile: (t) => 1 - t * 0.75, min: 0.15, straight: true, r }));
  out += lines(`M${n2(lerp(heel, tip, 0.55).x)} ${n2(lerp(heel, tip, 0.55).y - 0.3)}L${n2(lerp(heel, tip, 0.88).x)} ${n2(lerp(heel, tip, 0.88).y - 0.2)}`, 0.22, PAPER, ' opacity="0.8"');
  out += curlInk(curl3().map((p) => P(p.X, p.Y, p.z)), 1.35, r, accent);
  return out;
}
