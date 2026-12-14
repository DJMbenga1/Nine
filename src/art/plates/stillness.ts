import { INK } from '../palette';
import { type Pt, type Rand } from '../rough';
import { SWELL, TAPER, arcPts, circlePts, curve, inEllipse, inPoly, lines, n2, noise2, pen, poly, poly1, pt, rowsBetween, smooth, solid, spline, toneLines, toneRows } from '../ink';
import { candle, sub } from '../motifs';
import { IMG, IMG_B, type PlateDef } from './frame';

/**
 * The Still Air. A long study, seen from its door, in the moment after the air in it stopped. The
 * regulator's pendulum stands out at the end of its swing and stays there. The curtain is bellied in
 * from the open window though nothing is blowing; a sparrow that came in with the draught hangs where
 * it was; the candle's flame and its thread of smoke stand dead upright. The practitioner is half a
 * step along the far side of the board inlaid in the floor, carrying a stone from the point it stood
 * on to the next, where it would make a row; the back foot has not come down. A cup the curtain swept
 * off the tea table has not reached the floor, nor has its tea. Its shadow has.
 */

const PAPER = INK.bone;
const LAC = INK.lacquer;

// The room, in metres: X across, Y up, z away from the eye, which stands EYE high in the doorway.
const VX = 98;
const VY = 100;
const F = 140;
const EYE = 1.6;
const WL = -2.0;
const WR = 2.1;
const CEIL = 3.4;
const BACK = 12;
const DADO = 0.95;
const P = (X: number, Y: number, z: number): Pt => pt(VX + (F * X) / z, VY - (F * (Y - EYE)) / z);
/** A point on the floor at depth z, X across. */
const FL = (X: number, z: number) => P(X, 0, z);

// Three windows down the left wall, the nearest open.
const WINDOWS: [number, number][] = [[3.45, 4.75], [6.3, 7.35], [9.1, 10.0]];
const SILL = 0.75;
const HEAD = 3.0;
// Cross beams over the room.
const BEAMS = [4.4, 6.5, 8.6, 10.7];
const BEAM_H = 0.22;
const BEAM_D = 0.26;
// A doorway in the far wall.
const DOOR = { x0: 0.5, x1: 1.32, top: 2.3 };

type Surf = 'left' | 'right' | 'floor' | 'ceil' | 'back' | 'beam' | 'soffit';
/** What the eye meets through a point of the picture: which surface, and where on it. */
function meet(x: number, y: number): { s: Surf; X: number; Y: number; z: number } {
  const dx = (x - VX) / F;
  const dy = -(y - VY) / F;
  let s: Surf = 'back';
  let z = BACK;
  if (dx < 0 && WL / dx < z) { z = WL / dx; s = 'left'; }
  if (dx > 0 && WR / dx < z) { z = WR / dx; s = 'right'; }
  if (dy < 0 && -EYE / dy < z) { z = -EYE / dy; s = 'floor'; }
  if (dy > 0) {
    if ((CEIL - EYE) / dy < z) { z = (CEIL - EYE) / dy; s = 'ceil'; }
    for (const zb of BEAMS) {
      if (zb >= z) break;
      if (EYE + dy * zb >= CEIL - BEAM_H) { z = zb; s = 'beam'; break; }
      const zu = (CEIL - BEAM_H - EYE) / dy;
      if (zu >= zb && zu <= zb + BEAM_D && zu < z) { z = zu; s = 'soffit'; break; }
    }
  }
  return { s, z, X: dx * z, Y: EYE + dy * z };
}

/* ───────────── the board inlaid in the floor ───────────── */

const BOARD = { X: 0.2, z: 4.25, half: 1.0 };
const RING_DIRS: [number, number][] = [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]];
/** The point `k` (0 near-left, then round to the right as seen from above) of ring `ring` (0 outermost), in floor metres. */
const boardPt = (ring: number, k: number): [number, number] => {
  const s = BOARD.half * (1 - ring / 3);
  return [BOARD.X + RING_DIRS[k][0] * s, BOARD.z + RING_DIRS[k][1] * s];
};
// Where the stones stand. The two on the near left wait for the third, which is on its way along the
// far side from the point it stood on.
const STONES: [number, number, 'b' | 'w'][] = [[0, 0, 'b'], [0, 7, 'b'], [1, 3, 'w'], [2, 3, 'b'], [1, 4, 'w'], [2, 0, 'w'], [0, 4, 'b']];
const FROM: [number, number] = [0, 5];
const STONE_R = 0.13;
const STONE_H = 0.06;

/* ───────────── the things in the room ───────────── */

const WALKER = { X: -0.3, z: 5.25, h: 1.75 };
const TABLE = { X: -1.3, z: 2.55, top: 0.72, rad: 0.27 };
const CUP = { X: -0.8, Y: 0.46, z: 2.08 };
const BIRD = pt(111, 61);
// The regulator: its front face, left edge, width, and depth back into the room.
const CK = { x0: 0.7, w: 0.7, z: 2.35, d: 0.32 };
const C = (X: number, Y: number) => P(CK.x0 + X, Y, CK.z);
const Cs = (X: number, Y: number, dz: number) => P(CK.x0 + X, Y, CK.z + dz);
// Its pendulum, stopped at the far end of its swing.
const SWING = -9.5;
const ROD = 1.3;
const PIVOT = { X: 0.35, Y: 2.0 };
const BOB_R = 0.064;
const bobAt = { X: PIVOT.X + ROD * Math.sin((SWING * Math.PI) / 180), Y: PIVOT.Y - ROD * Math.cos((SWING * Math.PI) / 180) };

/** The folds of the curtain across its width: three waves, so they do not come round like a fan's. */
const foldAt = (u: number) => 0.5 * Math.sin(u * Math.PI * 7.2 + 0.3) + 0.32 * Math.sin(u * Math.PI * 12.4 + 1.9) + 0.18 * Math.sin(u * Math.PI * 19.0 + 0.7);
type V3 = [number, number, number];
/** The curtain as cloth, in the room: u across it from the wall to its free edge, v down it from the rod to the hem. */
function curtain3(u: number, v: number): V3 {
  const belly = Math.sin(Math.PI * v * 0.78) ** 1.2;
  const fold = foldAt(u);
  return [
    WL + 0.03 + 0.95 * belly * (0.28 + 0.72 * u) + 0.24 * v * v * u + 0.055 * fold * (0.25 + v),
    3.12 - v * (3.12 - 1.18) + 0.035 * fold * v * v,
    3.2 + 0.74 * u + 0.32 * v * u + 0.04 * fold * v,
  ];
}
const curtainAt = (u: number, v: number): Pt => {
  const [X, Y, z] = curtain3(u, v);
  return P(X, Y, z);
};
/** How dark the cloth is at (u, v): its folds turned from the light, and the side against the wall. */
function curtainTone(u: number, v: number): number {
  const e = 0.004;
  const a = curtain3(u, v);
  const du = curtain3(Math.min(1, u + e), v).map((q, i) => q - a[i]);
  const dv = curtain3(u, Math.min(1, v + e)).map((q, i) => q - a[i]);
  let n: V3 = [du[1] * dv[2] - du[2] * dv[1], du[2] * dv[0] - du[0] * dv[2], du[0] * dv[1] - du[1] * dv[0]];
  const len = Math.hypot(...n) || 1;
  n = [n[0] / len, n[1] / len, n[2] / len];
  if (n[0] < 0) n = [-n[0], -n[1], -n[2]];
  const lit = Math.max(0, n[0] * 0.42 + n[1] * 0.5 - n[2] * 0.76);
  return 0.07 + 0.5 * (1 - lit) ** 1.5 + 0.18 * (1 - smooth(0, 0.28, u)) + 0.08 * (1 - smooth(0, 0.2, v));
}
const CURTAIN_U = 32;
const CURTAIN_V = 24;
function curtainOutline(): Pt[] {
  const out: Pt[] = [];
  for (let j = 0; j <= CURTAIN_V; j++) out.push(curtainAt(0, j / CURTAIN_V));
  for (let i = 1; i <= CURTAIN_U; i++) out.push(curtainAt(i / CURTAIN_U, 1));
  for (let j = CURTAIN_V - 1; j >= 0; j--) out.push(curtainAt(1, j / CURTAIN_V));
  for (let i = CURTAIN_U - 1; i > 0; i--) out.push(curtainAt(i / CURTAIN_U, 0));
  return out;
}

/** The regulator's outline as the eye sees it, front and near side, for keeping what is behind it bare. */
function clockOutline(): Pt[] {
  return [Cs(-0.02, 0, CK.d), Cs(-0.03, 2.33, CK.d), C(-0.03, 2.33), C(0.73, 2.33), C(0.73, 0), C(-0.02, 0)];
}

/* ───────────── the engraver's helpers for this plate ───────────── */

const CUTS = [0.14, 0.19, 0.25, 0.32, 0.4, 0.5, 0.62, 0.76, 0.92, 1.1];

/** Ruled strokes, gathered by weight so that each weight prints as one path. */
class Rules {
  private by = new Map<number, string>();
  add(pts: readonly Pt[], w: number): this {
    const k = Math.round(w * 20) / 20;
    this.by.set(k, (this.by.get(k) ?? '') + poly1(pts));
    return this;
  }
  print(): string {
    let s = '';
    for (const [w, d] of this.by) s += lines(d, w);
    return s;
  }
}

/** The part of the segment a-b that falls inside the picture, or null. */
function clipSeg(a: Pt, b: Pt): Pt[] | null {
  const x0 = IMG.x - 1;
  const x1 = IMG.x + IMG.w + 1;
  const y0 = IMG.y - 1;
  const y1 = IMG_B + 1;
  let t0 = 0;
  let t1 = 1;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  for (const [p, q] of [[-dx, a.x - x0], [dx, x1 - a.x], [-dy, a.y - y0], [dy, y1 - a.y]] as const) {
    if (p === 0) { if (q < 0) return null; continue; }
    const t = q / p;
    if (p < 0) t0 = Math.max(t0, t);
    else t1 = Math.min(t1, t);
    if (t0 > t1) return null;
  }
  return [pt(a.x + dx * t0, a.y + dy * t0), pt(a.x + dx * t1, a.y + dy * t1)];
}

/** Points along straight segments, every `step` units. */
function dens(pts: readonly Pt[], step: number): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / step));
    for (let k = 0; k < n; k++) out.push(pt(a.x + ((b.x - a.x) * k) / n, a.y + ((b.y - a.y) * k) / n));
  }
  if (pts.length) out.push(pts[pts.length - 1]);
  return out;
}

/** Drop points that lie on the line between their neighbours. */
function thinRun(pts: Pt[]): Pt[] {
  if (pts.length <= 2) return pts;
  const out: Pt[] = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) {
    const a = out[out.length - 1];
    const b = pts[i + 1];
    const p = pts[i];
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    if (Math.abs((p.x - a.x) * (b.y - a.y) - (p.y - a.y) * (b.x - a.x)) / len > 0.1) out.push(p);
  }
  out.push(pts[pts.length - 1]);
  return out;
}

/**
 * Lines along any courses, each swelling and lifting with its own widths the way a burin's cut does,
 * printed as one path per depth of cut: here, the folds of a curtain.
 */
function cut(paths: readonly Pt[][], widths: readonly number[][]): string {
  const out = CUTS.map(() => '');
  paths.forEach((pts, i) => {
    let cls = -1;
    let run: Pt[] = [];
    const flush = () => {
      let len = 0;
      for (let k = 1; k < run.length; k++) len += Math.hypot(run[k].x - run[k - 1].x, run[k].y - run[k - 1].y);
      // A scrap shorter than the burin's own width is not a line, only a nick: leave it out.
      if (cls >= 0 && run.length > 1 && len > 1.4) out[cls] += poly1(thinRun(run));
      run = [];
    };
    pts.forEach((p, j) => {
      const w = widths[i][j];
      if (w < 0.11) { flush(); cls = -1; return; }
      let c = 0;
      while (c < CUTS.length - 1 && (CUTS[c] + CUTS[c + 1]) / 2 < w) c++;
      if (c !== cls) {
        const last = run[run.length - 1];
        flush();
        if (last) run.push(last);
        cls = c;
      }
      run.push(p);
    });
    flush();
  });
  const body = out.map((d, c) => (d ? `<path d="${d}" stroke-width="${CUTS[c]}"/>` : '')).join('');
  return body ? `<g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">${body}</g>` : '';
}

/** A soft shadow on the floor: an ellipse in floor metres, darkest at its middle. */
const shade = (X: number, z: number, cx: number, cz: number, rx: number, rz: number, k: number) => {
  const d = Math.hypot((X - cx) / rx, (z - cz) / rz);
  return d >= 1 ? 0 : k * (1 - smooth(0.4, 1, d));
};

/** An ellipse lying on the floor, in screen units: its middle, and its half-width and half-depth. */
function floorEllipse(X: number, z: number, rad: number): { c: Pt; rx: number; ry: number } {
  const c = FL(X, z);
  const rx = (F * rad) / z;
  return { c, rx, ry: (rx * EYE) / z };
}

/* ───────────── the people and things ───────────── */

/**
 * The practitioner, walking to the left with a stone on a salver: the front foot just down, the back
 * foot lifted and not come down. Adapted from the stock figure, whose feet cannot leave the floor.
 */
function walker(x: number, y: number, h: number, r: Rand): { markup: string; toe: Pt } {
  const u = h;
  const f = -1;
  const lw = Math.max(0.18, u * 0.009);
  const hipY = -0.47;
  const th = (5 * Math.PI) / 180; // a little bowed: it has been a long step
  const L = (px: number, py: number, bend = true): Pt => {
    let qx = px;
    let qy = py;
    if (bend && py < hipY) {
      const oy = py - hipY;
      qx = px * Math.cos(th) - oy * Math.sin(th);
      qy = hipY + px * Math.sin(th) + oy * Math.cos(th);
    }
    return pt(x + qx * u * f, y + qy * u);
  };
  const hem = -0.17;
  const legW = u * 0.038;
  const leg = (pts: Pt[]) => pen(pts, legW, { profile: (t) => 1 - t * 0.35, min: 0.6, r });
  const shoe = (a: Pt, b: Pt) => pen([a, b], u * 0.034, { profile: (t) => 1 - t * 0.7, min: 0.3, straight: true, r });
  let legs = '';
  // The front leg has just come down, heel first.
  legs += leg([L(0.03, hem + 0.03, false), L(0.09, -0.13, false), L(0.14, -0.016, false)]);
  legs += shoe(L(0.135, -0.014, false), L(0.215, -0.024, false));
  // The back leg has left the floor and stayed off it: knee bent, the shin swung up behind, the toe
  // pointing down at nothing.
  const heel = L(-0.2, -0.17, false);
  const toe = L(-0.15, -0.105, false);
  legs += leg([L(-0.035, hem + 0.02, false), L(-0.07, -0.2, false), heel]);
  legs += shoe(heel, toe);

  // The coat, its back skirt swung out behind with the stride.
  const coat: Pt[] = [
    L(-0.03, -0.855), L(-0.07, -0.8), L(-0.085, -0.66), L(-0.075, -0.48),
    L(-0.17, hem + 0.004, false), L(-0.06, hem + 0.026, false), L(0.05, hem + 0.016, false),
    L(0.135, hem - 0.006, false), L(0.074, -0.49), L(0.078, -0.67), L(0.055, -0.79), L(0.034, -0.85),
  ];
  const outline = spline([...coat, coat[0]], 4);
  let body = `<path d="${poly(outline, true)}" fill="${LAC}"/>`;
  const lit = coat.filter((p) => p.x < x);
  if (lit.length > 2) body += lines(curve(lit.map((p) => pt(p.x + u * 0.012, p.y))), lw * 0.9, PAPER, ' opacity="0.85"');
  body += lines(curve([L(0.0, -0.45), L(-0.03, -0.3, false), L(-0.05, hem + 0.03, false)]) + curve([L(0.045, -0.42), L(0.07, hem + 0.04, false)]), lw * 0.7, PAPER, ' opacity="0.7"');
  for (let i = 0; i < 3; i++) {
    const b = L(0.06, -0.72 + i * 0.07);
    body += `<circle cx="${n2(b.x)}" cy="${n2(b.y)}" r="${n2(u * 0.007)}" fill="${PAPER}" opacity="0.8"/>`;
  }

  // Arms: the far one carries the salver at the shoulder, the near one is folded behind the back.
  const arm = (from: Pt, rel: Pt[], near: boolean): [string, Pt] => {
    const pts = [from, ...rel.map((p) => pt(from.x + p.x * u * f, from.y + p.y * u))];
    const hand = pts[pts.length - 1];
    const prev = pts[pts.length - 2];
    const dx = hand.x - prev.x;
    const dy = hand.y - prev.y;
    const len = Math.hypot(dx, dy) || 1;
    const cuff = pt(hand.x - (dx / len) * u * 0.02, hand.y - (dy / len) * u * 0.02);
    const sleeve = pen([...pts.slice(0, -1), cuff], u * 0.05, { profile: (t) => 1 - t * 0.3, min: 0.65, r });
    const ang = (Math.atan2(dy, dx) * 180) / Math.PI;
    const hx = hand.x + (dx / len) * u * 0.006;
    const hy = hand.y + (dy / len) * u * 0.006;
    const handMark = `<ellipse cx="${n2(hx)}" cy="${n2(hy)}" rx="${n2(u * 0.024)}" ry="${n2(u * 0.016)}" transform="rotate(${n2(ang)} ${n2(hx)} ${n2(hy)})" fill="${PAPER}" stroke="${LAC}" stroke-width="${n2(lw)}"/>`;
    const sleeveMark = `<path d="${sleeve}" fill="${LAC}"${near ? ` stroke="${PAPER}" stroke-width="${n2(Math.max(0.22, u * 0.011))}" paint-order="stroke"` : ''}/>`;
    return [sleeveMark + handMark, hand];
  };
  const [farMark, farHand] = arm(L(-0.045, -0.78), [pt(0.075, 0.15), pt(0.2, 0.1)], false);
  const [nearMark] = arm(L(0.04, -0.775), [pt(-0.11, 0.14), pt(-0.065, 0.26)], true);

  // The head: a pale egg in profile, bowed a little, under a tall hat; the eye shut.
  const head = L(0.018, -0.905);
  const hr = u * 0.052;
  const tilt = 8 * f;
  const H = (px: number, py: number) => {
    const a = (tilt * Math.PI) / 180;
    const ox = px * hr * f;
    const oy = py * hr;
    return pt(head.x + ox * Math.cos(a) - oy * Math.sin(a), head.y + ox * Math.sin(a) + oy * Math.cos(a));
  };
  const facePts = [H(-0.85, -0.1), H(-0.7, -0.85), H(0.1, -1.08), H(0.78, -0.55), H(0.9, -0.05), H(1.45, 0.3), H(0.92, 0.42), H(0.78, 0.82), H(0.1, 1.12), H(-0.6, 0.85)];
  let headMark = `<path d="${poly(spline([...facePts, facePts[0]], 3), true)}" fill="${PAPER}" stroke="${LAC}" stroke-width="${n2(lw * 1.15)}" stroke-linejoin="round"/>`;
  headMark += lines(curve([H(0.28, -0.12), H(0.5, -0.04), H(0.7, -0.12)]), Math.max(0.25, hr * 0.12));
  headMark += lines(curve([H(-0.2, -0.25), H(-0.38, 0.0), H(-0.2, 0.25)]), lw * 0.8);
  headMark += solid(poly([H(-0.95, -0.55), H(-0.82, -2.35), H(0.88, -2.42), H(0.92, -0.62)], true) + poly(spline([H(-1.55, -0.45), H(0.0, -0.75), H(1.65, -0.62), H(1.6, -0.36), H(0.0, -0.46), H(-1.5, -0.22)], 3), true));

  // The salver, level, and on it the stone.
  const sv = pt(farHand.x - u * 0.02, farHand.y - u * 0.028);
  const srx = u * 0.11;
  const sry = u * 0.024;
  let salver = `<ellipse cx="${n2(sv.x)}" cy="${n2(sv.y)}" rx="${n2(srx)}" ry="${n2(sry)}" fill="${PAPER}"/>`;
  salver += lines(poly1(arcPts(sv.x, sv.y, srx, sry, 0, 180, 12)), 0.65) + lines(poly1(arcPts(sv.x, sv.y, srx, sry, 180, 360, 12)), 0.35);
  const sr = u * 0.07;
  const st = arcPts(sv.x + 0.3, sv.y - sr * 0.4, sr, sr * 0.5, 180, 360, 14);
  salver += solid(poly([...st, ...arcPts(sv.x + 0.3, sv.y - sr * 0.4, sr, sr * 0.42, 0, 180, 10)], true));
  salver += lines(curve(arcPts(sv.x + 0.3 - sr * 0.1, sv.y - sr * 0.55, sr * 0.55, sr * 0.28, 200, 268, 5)), 0.32, PAPER);

  return { markup: `<g class="figure">${farMark}${solid(legs)}${body}${nearMark}${headMark}${salver}</g>`, toe };
}

/** A sparrow in the side view, wings up, tail spread: as it was when the air stopped carrying it. */
function sparrow(x: number, y: number, s: number): string {
  const T = (px: number, py: number) => pt(x + px * s, y + py * s);
  const body = [T(-0.5, -0.03), T(-0.2, -0.15), T(0.16, -0.18), T(0.33, -0.25), T(0.49, -0.19), T(0.57, -0.1), T(0.51, 0.03), T(0.28, 0.18), T(-0.08, 0.22), T(-0.42, 0.12)];
  const bodyD = poly(spline([...body, body[0]], 3), true);
  const beakD = poly([T(0.54, -0.13), T(0.76, -0.07), T(0.53, -0.02)], true);
  const tailD = poly([T(-0.44, -0.06), T(-1.0, -0.17), T(-0.95, -0.04), T(-1.06, 0.04), T(-1.0, 0.15), T(-0.4, 0.12)], true);
  // Both wings up at the top of their stroke: the far one just showing behind, the near one fanned,
  // narrow at the shoulder and spread at the fingers.
  const fan = (root: [number, number][], tips: [number, number][], back: [number, number][], dx = 0, dy = 0) => {
    const pts: Pt[] = root.map(([a, b]) => T(a + dx, b + dy));
    const notches: Pt[] = [];
    tips.forEach((tp, i) => {
      pts.push(T(tp[0] + dx, tp[1] + dy));
      if (i < tips.length - 1) {
        const nx = (tp[0] + tips[i + 1][0]) / 2 + 0.035;
        const ny = (tp[1] + tips[i + 1][1]) / 2 + 0.1;
        const nt = T(nx + dx, ny + dy);
        pts.push(nt);
        notches.push(nt);
      }
    });
    back.forEach(([a, b]) => pts.push(T(a + dx, b + dy)));
    return { d: poly(pts, true), notches };
  };
  const tips: [number, number][] = [[0.02, -1.14], [-0.13, -1.2], [-0.28, -1.17], [-0.42, -1.09], [-0.54, -0.98], [-0.63, -0.85]];
  const far = fan([[-0.05, -0.1], [-0.08, -0.55]], tips.slice(2), [[-0.5, -0.5], [-0.36, -0.06]], -0.2, 0.05);
  const near = fan([[0.13, -0.11], [0.07, -0.6]], tips, [[-0.44, -0.56], [-0.31, -0.28], [-0.2, -0.05]]);
  // A margin of paper round the whole bird, so it stands off whatever is behind it.
  let out = `<path d="${bodyD}${beakD}${tailD}${far.d}${near.d}" fill="${PAPER}" stroke="${PAPER}" stroke-width="${n2(s * 0.2)}" stroke-linejoin="round"/>`;
  out += `<path d="${far.d}${tailD}${beakD}${bodyD}" fill="${LAC}"/>`;
  // The pale breast and cheek of a house sparrow, and the eye.
  const breast = [T(0.5, 0.0), T(0.36, -0.05), T(0.12, 0.03), T(-0.2, 0.09), T(-0.38, 0.12), T(-0.08, 0.2), T(0.26, 0.16)];
  out += `<path d="${poly(spline([...breast, breast[0]], 3), true)}" fill="${PAPER}"/>`;
  out += lines(curve([T(0.32, 0.05), T(0.0, 0.13)]) + curve([T(0.14, 0.11), T(-0.18, 0.16)]), Math.max(0.16, s * 0.025));
  out += `<ellipse cx="${n2(x + s * 0.37)}" cy="${n2(y - s * 0.08)}" rx="${n2(s * 0.085)}" ry="${n2(s * 0.065)}" fill="${PAPER}"/>`;
  out += `<circle cx="${n2(x + s * 0.4)}" cy="${n2(y - s * 0.11)}" r="${n2(s * 0.036)}" fill="${LAC}"/>`;
  // The near wing over all, its feathers parted by fine white cuts, a pale bar across the coverts.
  out += `<path d="${near.d}" fill="${LAC}" stroke="${PAPER}" stroke-width="${n2(s * 0.07)}" paint-order="stroke" stroke-linejoin="round"/>`;
  let cuts = '';
  near.notches.forEach((nt, i) => {
    cuts += poly([T(-0.1 - i * 0.06, -0.66 + i * 0.035), nt]);
  });
  cuts += curve([T(0.05, -0.42), T(-0.12, -0.47), T(-0.34, -0.44)]);
  out += lines(cuts, Math.max(0.16, s * 0.03), PAPER);
  return out;
}

/** A teacup tipped over in the air, `rot` degrees past upright. Returns its ink and its mouth. */
function fallingCup(cx: number, cy: number, s: number, rot: number, r: Rand): { ink: string; mouth: Pt } {
  const a = (rot * Math.PI) / 180;
  const ca = Math.cos(a);
  const sa = Math.sin(a);
  const T = (px: number, py: number) => pt(cx + (px * ca - (py - 0.3) * sa) * s, cy + (px * sa + (py - 0.3) * ca) * s);
  const local = (x: number, y: number) => {
    const dx = (x - cx) / s;
    const dy = (y - cy) / s;
    return [dx * ca + dy * sa, -dx * sa + dy * ca + 0.3] as const;
  };
  const RY = 0.22;
  const body = [T(-0.5, 0), T(-0.49, 0.12), T(-0.42, 0.32), T(-0.3, 0.5), T(-0.18, 0.58), T(-0.18, 0.64), T(0.18, 0.64), T(0.18, 0.58), T(0.3, 0.5), T(0.42, 0.32), T(0.49, 0.12), T(0.5, 0)];
  const rim = arcPts(0, 0, 0.5, RY, 0, 360, 22).map((p) => T(p.x, p.y));
  const shape = [...spline(body, 3), ...arcPts(0, 0, 0.5, RY, 0, -180, 11).map((p) => T(p.x, p.y)).slice(1)];
  let ink = `<path d="${poly1(shape)}Z" fill="${PAPER}" stroke="${PAPER}" stroke-width="1.1" stroke-linejoin="round"/>`;
  // The porcelain: pale, darker away from the light; inside, empty, the shadow of the near lip on it.
  const inRim = inPoly(rim);
  const inside = inPoly(shape);
  ink += toneLines([cx - s, cy - s, s * 2, s * 2], rot, 0.5, (px, py) => {
    const [lx, ly] = local(px, py);
    if (inRim(px, py)) return 0.12 + 0.5 * smooth(-0.02, 0.2, ly) * smooth(-0.45, 0.2, lx);
    if (!inside(px, py)) return 0;
    return 0.1 + 0.6 * smooth(-0.1, 0.48, lx) + 0.1 * smooth(0.45, 0.64, ly);
  }, { r, max: 0.38 });
  ink += lines(poly1(spline(body, 3)), 0.62);
  ink += lines(poly1(rim), 0.48);
  ink += lines(poly1(arcPts(0, 0.58, 0.18, 0.06, 0, 180, 6).map((p) => T(p.x, p.y))), 0.35);
  ink += lines(curve([T(-0.48, 0.07), T(-0.75, 0.02), T(-0.81, 0.22), T(-0.42, 0.36)]), 0.62);
  ink += lines(poly1(arcPts(0, 0.09, 0.49, RY, 12, 168, 10).map((p) => T(p.x, p.y))), 0.26);
  return { ink, mouth: T(0, -0.03) };
}

/** A small brass candlestick: a dish, a stem and a socket. Returns its ink and the y of the socket's lip. */
function brassStick(x: number, y: number, h: number, w: number): { ink: string; lip: number } {
  const lip = y - h;
  const stemL = [pt(x - w * 0.08, y - 1.5), pt(x - w * 0.12, y - h * 0.5), pt(x - w * 0.07, lip + 2)];
  const stemR = [pt(x + w * 0.08, y - 1.5), pt(x + w * 0.12, y - h * 0.5), pt(x + w * 0.07, lip + 2)];
  const dish = arcPts(x, y - 1, w * 0.62, w * 0.16, 0, 360, 16);
  let ink = `<path d="${poly1(dish)}Z" fill="${PAPER}"/>`;
  ink += lines(poly1(arcPts(x, y - 1, w * 0.62, w * 0.16, 0, 180, 10)), 0.85) + lines(poly1(arcPts(x, y - 1, w * 0.62, w * 0.16, 180, 360, 10)), 0.45);
  ink += lines(poly1(arcPts(x + w * 0.1, y - 0.8, w * 0.42, w * 0.09, 20, 120, 5)) + poly1([pt(x + w * 0.03, y - 1.9), pt(x + w * 0.05, lip + 2.4)]), 0.3);
  ink += lines(poly1(spline(stemL, 2)), 0.45) + lines(poly1(spline(stemR, 2)), 0.75);
  ink += lines(poly1(arcPts(x, lip + 1, w * 0.2, w * 0.07, 0, 180, 6)) + poly1([pt(x - w * 0.2, lip + 1), pt(x - w * 0.16, lip + 3.2), pt(x + w * 0.16, lip + 3.2), pt(x + w * 0.2, lip + 1)]), 0.6);
  return { ink, lip };
}

/** The tripod tea table: a dished top on a turned stem, three snake feet. */
function teaTable(r: Rand): string {
  const c = P(TABLE.X, TABLE.top, TABLE.z);
  const foot = P(TABLE.X, 0, TABLE.z);
  const rx = (F * TABLE.rad) / TABLE.z;
  const ry = rx * ((EYE - TABLE.top) / TABLE.z) * 1.05;
  let out = '';
  const knee = pt(foot.x, foot.y - 8);
  let legs = '';
  for (const [dx, dy] of [[-9.5, 1.6], [9, 2.4], [1.5, -1.6]] as const) {
    legs += pen([knee, pt(knee.x + dx * 0.4, knee.y + 3.8 + dy * 0.2), pt(knee.x + dx * 0.85, foot.y + dy * 0.6 - 0.6), pt(knee.x + dx * 1.05, foot.y + dy * 0.6)], 1.9, { profile: (t) => 1 - t * 0.62, min: 0.35, r });
  }
  out += solid(legs);
  // The stem: a vase and two rings, shaded on the side away from the window.
  const prof = [[0, 1.1], [0.12, 1.7], [0.3, 2.5], [0.48, 1.6], [0.62, 1.0], [0.72, 2.0], [0.8, 1.1], [1, 1.5]] as const;
  const stemTop = c.y + ry + 1.2;
  const yAt = (t: number) => stemTop + (knee.y - stemTop) * t;
  const left = prof.map(([t, w]) => pt(c.x - w, yAt(t)));
  const right = prof.map(([t, w]) => pt(c.x + w, yAt(t)));
  const stem = [...spline(left, 3), ...spline(right, 3).reverse()];
  out += `<path d="${poly(stem, true)}" fill="${PAPER}"/>`;
  const inStem = inPoly(stem);
  out += toneLines([c.x - 3, stemTop, 6, knee.y - stemTop], 90, 0.55, (px, py) => (inStem(px, py) ? 0.25 + 0.6 * smooth(c.x - 1, c.x + 2, px) : 0), { r: sub(r), max: 0.42 });
  out += lines(poly1(spline(left, 3)), 0.42) + lines(poly1(spline(right, 3)), 0.7);
  // The top: dished, lit, its edge in shadow underneath.
  out += `<path d="${poly([...arcPts(c.x, c.y, rx, ry, 180, 360, 18), ...arcPts(c.x, c.y + 1.3, rx, ry, 0, 180, 18)], true)}" fill="${PAPER}"/>`;
  out += toneLines([c.x - rx, c.y - 1, rx * 2, ry + 3], 0, 0.5, (px, py) => (inEllipse(c.x, c.y + 1.3, rx, ry)(px, py) && !inEllipse(c.x, c.y, rx, ry)(px, py) ? 0.75 : 0), { r: sub(r), max: 0.4 });
  out += lines(poly1(arcPts(c.x, c.y, rx, ry, 0, 360, 36)), 0.65);
  out += lines(curve(arcPts(c.x, c.y + 0.25, rx * 0.86, ry * 0.8, 190, 350, 12)), 0.3);
  out += lines(poly1(arcPts(c.x, c.y + 1.3, rx, ry, 0, 180, 18)), 0.75);
  return out;
}

/** A stone standing on the floor: a low lens, black or white, its shadow already laid in the floor. */
function floorStone(X: number, z: number, kind: 'b' | 'w', r: Rand): string {
  const { c, rx, ry } = floorEllipse(X, z, STONE_R);
  const hgt = (F * STONE_H) / z;
  const topC = pt(c.x, c.y - hgt);
  const shape = [...arcPts(c.x, c.y, rx, ry, 0, 180, 12), ...arcPts(topC.x, topC.y, rx, ry, 180, 360, 12)];
  if (kind === 'b') {
    let out = solid(`${poly1(shape)}Z`);
    out += lines(poly1(arcPts(topC.x - rx * 0.05, topC.y + ry * 0.1, rx * 0.6, ry * 0.5, 195, 280, 5)), Math.round(Math.max(0.3, rx * 0.12) * 100) / 100, PAPER, ' opacity="0.9"');
    return out;
  }
  let out = `<path d="${poly1(shape)}Z" fill="${PAPER}"/>`;
  out += lines(poly1(arcPts(c.x, c.y - hgt * 0.45, rx * 0.97, ry, 15, 165, 9)) + poly1(arcPts(c.x, c.y - hgt * 0.2, rx * 0.98, ry, 25, 150, 7)), 0.28);
  out += lines(poly1(arcPts(c.x, c.y, rx, ry, 0, 180, 12)) + poly1([pt(c.x + rx, c.y), pt(c.x + rx, topC.y)]), 0.52) + lines(poly1(arcPts(topC.x, topC.y, rx, ry, 0, 360, 22)) + poly1([pt(c.x - rx, c.y), pt(c.x - rx, topC.y)]), 0.42);
    return out;
}

/* ───────────── the plate ───────────── */

export const plate: PlateDef | null = {
  accent: 'gilt',
  note: { x: IMG.x + 2, y: IMG_B + 14, rotate: -1.1 },
  draftNote: 'Half a step since Tuesday.',
  draw(r: Rand, accent: string) {
    let out = '';
    const clockShape = clockOutline();
    const inClock = inPoly(clockShape);
    const curtain = curtainOutline();
    const inCurtain = inPoly(curtain);
    const box = (pts: readonly Pt[]) => [Math.min(...pts.map((p) => p.x)), Math.max(...pts.map((p) => p.x)), Math.min(...pts.map((p) => p.y)), Math.max(...pts.map((p) => p.y))] as const;
    const [ckx0, ckx1, cky0, cky1] = box(clockShape);
    const [cux0, cux1, cuy0, cuy1] = box(curtain);
    const hidden = (x: number, y: number) =>
      (x >= ckx0 && x <= ckx1 && y >= cky0 && y <= cky1 && inClock(x, y)) || (x >= cux0 && x <= cux1 && y >= cuy0 && y <= cuy1 && inCurtain(x, y));
    const grain = noise2(Math.floor(r() * 1e6), 7);
    const back0 = P(WL, CEIL, BACK);
    const back1 = P(WR, 0, BACK);

    // ── The walls: upright lines; the window wall in its own shade, the wall facing the windows
    // nearly bare, the far wall between them.
    const inWindow = (Y: number, z: number) => WINDOWS.some(([z0, z1]) => z > z0 - 0.02 && z < z1 + 0.02 && Y > SILL - 0.02 && Y < HEAD + 0.02);
    const wallTone = (x: number, y: number) => {
      if (hidden(x, y)) return 0;
      const m = meet(x, y);
      if (m.s === 'left') {
        if (inWindow(m.Y, m.z)) return 0;
        let v = 0.2 + 0.12 * smooth(5, 12, m.z);
        if (m.Y < DADO) v += 0.1;
        if (m.Y < 0.17) v = 0.62;
        if (m.Y > CEIL - 0.17) v = 0.45;
        return v * (0.85 + 0.3 * grain(x, y));
      }
      if (m.s === 'right') return m.Y < 0.17 ? 0.5 : (m.Y < DADO ? 0.17 : 0.07) + 0.06 * smooth(7, 12, m.z);
      if (m.s === 'back') {
        if (m.X > DOOR.x0 - 0.02 && m.X < DOOR.x1 + 0.02 && m.Y < DOOR.top + 0.02) return 0;
        return m.Y < 0.17 ? 0.55 : m.Y < DADO ? 0.3 : 0.2;
      }
      return 0;
    };
    out += toneLines([IMG.x - 1, IMG.y - 1, IMG.w + 2, back1.y - IMG.y + 30], 90, 1.35, wallTone, { r: sub(r), wave: 0.05 });

    // ── The doorway in the far wall: dark, its door standing open into the next room with a little
    // light on its face, and a strip of that room's floor.
    const dA = P(DOOR.x0, DOOR.top, BACK);
    const dB = P(DOOR.x1, 0, BACK);
    out += `<path d="${poly([dA, pt(dB.x, dA.y), dB, pt(dA.x, dB.y)], true)}" fill="${LAC}"/>`;
    const swingA = (68 * Math.PI) / 180;
    const leafW = DOOR.x1 - DOOR.x0;
    const leafX = DOOR.x1 - leafW * Math.cos(swingA);
    const leafZ = BACK + leafW * Math.sin(swingA);
    const leaf = [P(DOOR.x1, DOOR.top, BACK), P(leafX, DOOR.top, leafZ), P(leafX, 0, leafZ), P(DOOR.x1, 0, BACK)];
    out += `<path d="${poly(leaf, true)}" fill="${PAPER}"/>`;
    const inLeaf = inPoly(leaf);
    out += toneLines([leaf[1].x - 1, leaf[0].y - 1, leaf[0].x - leaf[1].x + 2, leaf[3].y - leaf[0].y + 2], 90, 0.7, (x, y) => (inLeaf(x, y) ? 0.3 + 0.35 * smooth(leaf[1].x, leaf[0].x, x) : 0), { r: sub(r) });
    out += lines(poly1([leaf[1], leaf[2]]), 0.42);
    const sill0 = P(DOOR.x0, 0, BACK + 0.9);
    out += lines(poly([pt(dA.x + 0.4, sill0.y), pt(leaf[2].x - 0.3, sill0.y)]) + poly([pt(dA.x + 0.4, sill0.y + 0.6), pt(leaf[2].x - 0.3, sill0.y + 0.6)]), 0.3, PAPER, ' opacity="0.7"');

    // ── The ceiling and its beams, in level lines closing up toward the far wall.
    const ceilTone = (x: number, y: number) => {
      if (hidden(x, y)) return 0;
      const m = meet(x, y);
      if (m.s === 'ceil') return 0.12 + 0.14 * smooth(4, 12, m.z) + 0.05 * smooth(0, -1.8, m.X);
      if (m.s === 'beam') return 0.12 + 0.1 * smooth(4, 12, m.z);
      if (m.s === 'soffit') return 0.62;
      return 0;
    };
    out += toneRows(rowsBetween(IMG.y - 1, back0.y, 1.9, 0.85, sub(r)), IMG.x - 1, IMG.x + IMG.w + 1, ceilTone, { r: sub(r), step: 0.7 });

    // ── The floor: level lines opening toward the eye, pale where the windows lay their light, the
    // board's square a little paler for its polish, and under everything standing (or not standing)
    // on it, its shadow.
    const wf = FL(WALKER.X, WALKER.z);
    const wh = (F * WALKER.h) / WALKER.z;
    const fx = (x: number, z: number) => ((x - VX) / F) * z;
    const toeX = fx(wf.x + 0.16 * wh, WALKER.z);
    const shadowAt = (X: number, z: number) => {
      let v = 0;
      v = Math.max(v, shade(X, z, CK.x0 + 0.5, CK.z + 0.22, 0.62, 0.34, 0.8));
      v = Math.max(v, shade(X, z, WALKER.X - 0.06, WALKER.z + 0.03, 0.26, 0.1, 0.72));
      v = Math.max(v, shade(X, z, TABLE.X + 0.12, TABLE.z + 0.04, 0.36, 0.15, 0.6));
      for (const [ring, k] of STONES) {
        const [sx, sz] = boardPt(ring, k);
        v = Math.max(v, shade(X, z, sx + 0.16, sz + 0.03, 0.22, 0.1, 0.6));
      }
      return v;
    };
    const onBoard = (X: number, z: number) => Math.abs(X - BOARD.X) < BOARD.half + 0.12 && Math.abs(z - BOARD.z) < BOARD.half + 0.12;
    const floorTone = (x: number, y: number) => {
      if (hidden(x, y)) return 0;
      const m = meet(x, y);
      if (m.s !== 'floor') return 0;
      let v = 0.2 + 0.1 * smooth(6, 12, m.z) - 0.03 * (1 - smooth(1.8, 2.6, m.z));
      let light = 0;
      for (const [z0, z1] of WINDOWS) {
        const zz = m.z + (m.X - WL) * 0.18;
        const a = smooth(z0 - 0.5, z0 + 0.25, zz) * (1 - smooth(z1 - 0.1, z1 + 0.55, zz));
        light = Math.max(light, a * (1 - smooth(WL + 0.6, WL + 2.9, m.X)));
      }
      v *= 1 - 0.82 * light;
      if (onBoard(m.X, m.z)) v *= 0.7;
      v *= 0.8 + 0.4 * grain(x * 1.3, y * 2.2);
      return Math.max(v, shadowAt(m.X, m.z));
    };
    out += toneRows(rowsBetween(back1.y + 0.4, IMG_B + 1, 0.74, 2.3, sub(r)), IMG.x - 1, IMG.x + IMG.w + 1, floorTone, { r: sub(r), step: 0.8, wave: 0.07 });

    // ── The joinery: the room's edges running to the eye, the rails, the beams' edges.
    const NEAR = 1.6;
    const joins = new Rules();
    const rule = (a: Pt, b: Pt, w: number) => {
      const seg = clipSeg(a, b);
      if (seg) joins.add(seg, w);
    };
    for (const X of [WL, WR]) {
      for (const Y of [CEIL - 0.17, DADO, 0.17]) rule(P(X, Y, NEAR), P(X, Y, BACK), 0.4);
      rule(P(X, CEIL, NEAR), P(X, CEIL, BACK), 0.7);
      rule(P(X, 0, NEAR), P(X, 0, BACK), 0.9);
    }
    for (const Y of [DADO, CEIL - 0.17, 0.17]) rule(P(WL, Y, BACK), P(WR, Y, BACK), 0.4);
    joins.add([P(WL, 0, BACK), P(WL, CEIL, BACK), P(WR, CEIL, BACK), P(WR, 0, BACK), P(WL, 0, BACK)], 0.55);
    joins.add([P(DOOR.x0 - 0.08, 0, BACK), P(DOOR.x0 - 0.08, DOOR.top + 0.08, BACK), P(DOOR.x1 + 0.08, DOOR.top + 0.08, BACK), P(DOOR.x1 + 0.08, 0, BACK)], 0.6);
    for (const zb of BEAMS) {
      rule(P(WL, CEIL - BEAM_H, zb), P(WR, CEIL - BEAM_H, zb), 0.75);
      rule(P(WL, CEIL - BEAM_H, zb + BEAM_D), P(WR, CEIL - BEAM_H, zb + BEAM_D), 0.4);
    }
    out += joins.print();

    // ── The windows: the far two shut and leaded, the near one open on a pale afternoon.
    let lead = '';
    const frames = new Rules();
    WINDOWS.forEach(([z0, z1], wi) => {
      const open = wi === 0;
      const glassX = WL - 0.13;
      const opening = [P(WL, HEAD, z0), P(WL, HEAD, z1), P(WL, SILL, z1), P(WL, SILL, z0)];
      const inOpening = inPoly(opening);
      const glassEdge = P(glassX, SILL, z1).x;
      // The sky and the far country through it, light; the reveal, the thickness of the wall, in half-tone.
      const viewTone = (x: number, y: number) => {
        if (!inOpening(x, y) || hidden(x, y)) return 0;
        if (x > glassEdge) return 0.22;
        if (y < VY - 0.6) return 0.05 + 0.04 * smooth(VY - 40, VY, y);
        if (y < VY + 1.8) return 0.5;
        return 0.12;
      };
      const bb = [opening[0].x - 1, opening[0].y - 1, opening[1].x - opening[0].x + 2, opening[3].y - opening[0].y + 2] as const;
      out += toneRows(rowsBetween(bb[1], bb[1] + bb[3], 1.4, 1.4), bb[0], bb[0] + bb[2], viewTone, { r: sub(r), step: 0.6 });
      // The leading: panes in the plane of the glass, clipped to what the opening shows.
      const zs: number[] = [];
      for (let z = z0; z <= z1 + 0.01; z += (z1 - z0) / (open ? 4 : 3)) zs.push(z);
      const ys: number[] = [];
      for (let Y = open ? 2.3 : SILL; Y <= HEAD + 0.01; Y += open ? 0.35 : 0.45) ys.push(Y);
      const seg = (a: Pt, b: Pt) => {
        const pts = dens([a, b], 0.8).filter((p) => inOpening(p.x, p.y) && p.x <= glassEdge + 0.2 && !hidden(p.x, p.y));
        if (pts.length > 1) lead += poly([pts[0], pts[pts.length - 1]]);
      };
      for (const z of zs) seg(P(glassX, open ? 2.3 : SILL, z), P(glassX, HEAD, z));
      for (const Y of ys) seg(P(glassX, Y, z0), P(glassX, Y, z1));
      frames.add([...opening, opening[0]], 0.8);
      frames.add([P(glassX, HEAD, z1), P(glassX, SILL, z1)], 0.6);
      frames.add([P(WL + 0.07, SILL - 0.02, z0 - 0.06), P(WL + 0.07, SILL - 0.02, z1 + 0.06)], 1.3);
      if (open) frames.add([P(glassX, 2.3, z0), P(glassX, 2.3, z1)], 0.9);
    });
    out += lines(lead, 0.22);
    out += frames.print();

    // ── The board inlaid in the floor: three squares and their four joins, cut in a darker wood.
    let inlay = '';
    const strip = (a: [number, number], b: [number, number]) => {
      const pts = dens([FL(a[0], a[1]), FL(b[0], b[1])], 0.7);
      let run: Pt[] = [];
      const flush = () => {
        if (run.length > 1) inlay += poly([run[0], run[run.length - 1]]);
        run = [];
      };
      for (const p of pts) {
        if (hidden(p.x, p.y)) flush();
        else run.push(p);
      }
      flush();
    };
    for (let ring = 0; ring < 3; ring++) for (let k = 0; k < 8; k++) strip(boardPt(ring, k), boardPt(ring, (k + 1) % 8));
    for (const k of [1, 3, 5, 7]) strip(boardPt(0, k), boardPt(2, k));
    out += lines(inlay, 0.62);
    // A stud at each point that stands empty.
    let studs = '';
    for (let ring = 0; ring < 3; ring++) {
      for (let k = 0; k < 8; k++) {
        if (STONES.some(([sr, sk]) => sr === ring && sk === k)) continue;
        const [bx, bz] = boardPt(ring, k);
        const e = floorEllipse(bx, bz, 0.05);
        if (hidden(e.c.x, e.c.y)) continue;
        studs += `<ellipse cx="${n2(e.c.x)}" cy="${n2(e.c.y)}" rx="${n2(e.rx)}" ry="${n2(Math.max(0.5, e.ry))}"/>`;
      }
    }
    out += `<g fill="${LAC}">${studs}</g>`;
    // Where the moved stone stood: a clean ring in the dust.
    const was = floorEllipse(boardPt(FROM[0], FROM[1])[0], boardPt(FROM[0], FROM[1])[1], STONE_R * 1.08);
    out += `<ellipse cx="${n2(was.c.x)}" cy="${n2(was.c.y)}" rx="${n2(was.rx)}" ry="${n2(was.ry)}" fill="${PAPER}" stroke="${LAC}" stroke-width="0.3" stroke-dasharray="0.6 0.5"/>`;

    // ── The stones, standing where they stood, farthest first.
    const order = [...STONES].sort((a, b) => boardPt(b[0], b[1])[1] - boardPt(a[0], a[1])[1]);
    for (const [ring, k, kind] of order) {
      const [sx, sz] = boardPt(ring, k);
      const base = FL(sx, sz);
      if (hidden(base.x, base.y)) continue;
      out += floorStone(sx, sz, kind, sub(r));
    }

    // ── The sparrow, where the air left it.
    out += sparrow(BIRD.x, BIRD.y, 7.6);

    // ── The practitioner, half a step along the board, the back foot in the air; under it, its own shadow.
    const who = walker(wf.x, wf.y, wh, sub(r));
    const toeShadow = floorEllipse(toeX + 0.04, WALKER.z + 0.01, 0.1);
    out += `<ellipse cx="${n2(toeShadow.c.x)}" cy="${n2(toeShadow.c.y)}" rx="${n2(toeShadow.rx)}" ry="${n2(Math.max(0.6, toeShadow.ry))}" fill="${LAC}" opacity="0.72"/>`;
    out += who.markup;

    // ── The curtain, bellied in from the open window and stopped there.
    out += `<path d="${poly1(curtain)}Z" fill="${PAPER}"/>`;
    // Its lines run down the folds; each is cut as deep as the cloth there is dark and the lines lie
    // apart. Up at the rod, where they all crowd together, every other one ends, then every other of
    // those, so the cloth does not clot.
    const NF = 64;
    const NV = 64;
    const rank = (i: number) => {
      if (i === 0) return 6;
      let k = 0;
      while (k < 6 && i % (2 << k) === 0) k++;
      return k;
    };
    const grid: Pt[][] = [];
    for (let i = 0; i <= NF; i++) {
      const col: Pt[] = [];
      for (let j = 0; j <= NV; j++) col.push(curtainAt(i / NF, j / NV));
      grid.push(col);
    }
    const rowNeed: number[] = [];
    for (let j = 0; j <= NV; j++) {
      let len = 0;
      for (let i = 0; i < NF; i++) len += Math.hypot(grid[i + 1][j].x - grid[i][j].x, grid[i + 1][j].y - grid[i][j].y);
      rowNeed.push(Math.max(0, Math.log2(1.0 / (len / NF))));
    }
    const foldW: number[][] = [];
    for (let i = 0; i <= NF; i++) {
      const lv = rank(i);
      const ws: number[] = [];
      for (let j = 0; j <= NV; j++) {
        const p = grid[i][j];
        const q = grid[i < NF ? i + 1 : i - 1][j];
        const gap = Math.hypot(q.x - p.x, q.y - p.y);
        const need = rowNeed[j];
        const keep = Math.max(0, Math.min(1, lv - need + 1));
        ws.push(keep * Math.min(0.55, curtainTone(i / NF, j / NV) * gap * 2 ** need * 0.82));
      }
      foldW.push(ws);
    }
    out += cut(grid, foldW);
    // Across the deepest folds a second set of lines, round the cloth.
    const NA = 30;
    const across: Pt[][] = [];
    const acrossW: number[][] = [];
    for (let j = 1; j < NA; j++) {
      const v = j / NA;
      const path: Pt[] = [];
      const ws: number[] = [];
      for (let i = 0; i <= 60; i++) {
        const u = i / 60;
        const p = curtainAt(u, v);
        const q = curtainAt(u, v + 1 / NA);
        path.push(p);
        ws.push(Math.min(0.5, Math.max(0, curtainTone(u, v) - 0.4) * Math.hypot(q.x - p.x, q.y - p.y) * 0.45));
      }
      across.push(path);
      acrossW.push(ws);
    }
    out += cut(across, acrossW);
    const free: Pt[] = [];
    for (let j = 0; j <= CURTAIN_V; j++) free.push(curtainAt(1, j / CURTAIN_V));
    const hemPts: Pt[] = [];
    for (let i = 0; i <= CURTAIN_U; i++) hemPts.push(curtainAt(i / CURTAIN_U, 1));
    out += solid(pen(free, 1.1, { profile: SWELL, min: 0.35, steps: 2, r })) + lines(poly1(hemPts), 0.75);
    const turn: Pt[] = [];
    for (let i = 0; i <= CURTAIN_U; i++) turn.push(curtainAt(i / CURTAIN_U, 0.965));
    out += lines(poly1(turn), 0.35);
    // Gathered at the rings: short deep folds hanging from between them.
    let gathers = '';
    let sags = '';
    for (let k = 0; k < 6; k++) {
      const u = (k + 0.5) / 6;
      const path: Pt[] = [];
      for (let j = 0; j <= 8; j++) path.push(curtainAt(u, 0.012 + j * 0.022));
      gathers += poly1(path.slice(0, 4));
      sags += poly1(path.slice(3));
      const a0 = curtainAt(k / 6, 0);
      const a1 = curtainAt((k + 1) / 6, 0);
      const sag = curtainAt(u, 0.035);
      sags += poly1([a0, sag, a1]);
    }
    out += lines(gathers, 0.55) + lines(sags, 0.3);
    // The rod it hangs from, and its rings.
    out += lines(poly1([P(WL + 0.08, 3.17, 3.0), P(WL + 0.08, 3.17, 5.0)]), 1.25);
    let rings = '';
    for (let i = 0; i <= 6; i++) {
      const p = curtainAt(i / 6, 0);
      rings += `${poly1(circlePts(p.x, p.y - 1.1, 0.9, 0, 360, 8))}Z`;
    }
    out += lines(rings, 0.35);

    // ── The tea table, its candle, its saucer; and the cup, which has left it.
    out += teaTable(sub(r));
    const tc = P(TABLE.X, TABLE.top, TABLE.z);
    out += `<ellipse cx="${n2(tc.x - 4.5)}" cy="${n2(tc.y + 0.5)}" rx="3.8" ry="1.1" fill="${PAPER}" stroke="${LAC}" stroke-width="0.55"/>`;
    out += lines(curve(arcPts(tc.x - 4.5, tc.y + 0.4, 1.7, 0.45, 0, 360, 10)), 0.3);
    // The candlestick. Its flame stands straight up, and so does its smoke.
    const sx0 = tc.x + 5.5;
    const stick = brassStick(sx0, tc.y + 0.8, 6.5, 5);
    out += stick.ink;
    const cdl = candle(sx0, stick.lip + 1, 5.5, 2.2, sub(r), { drips: 2 });
    out += `<path d="${cdl.flame}" fill="${PAPER}"/>` + cdl.ink;
    const flameTip = stick.lip + 1 - 5.5 - 1.6 - 2.2 * 1.5;
    // The smoke: a thread straight up from the tip, thinning, and gone in two breaths.
    const smokeLine = [pt(sx0, flameTip - 0.9), pt(sx0, flameTip - 10.5)];
    out += lines(poly(smokeLine), 1.3, PAPER);
    out += solid(pen(smokeLine, 0.5, { profile: (t) => (1 - t) ** 0.5, min: 0.12, straight: true, r }));
    out += lines(poly([pt(sx0, flameTip - 11.6), pt(sx0, flameTip - 12.6)]) + poly([pt(sx0, flameTip - 13.6), pt(sx0, flameTip - 14.1)]), 0.16);

    // The cup, tipped over in the air between the table and the floor; its tea flung out of it in one
    // stopped arc and a few drops; the spoon after it; and on the floor, square under them, their
    // shadows, crisp, as if they had already landed.
    const cupC = P(CUP.X, CUP.Y, CUP.z);
    const cup = fallingCup(cupC.x, cupC.y, 9.5, 32, sub(r));
    const m = cup.mouth;
    const arcAt = (t: number) => pt(m.x + 12.6 * t, m.y - 21.8 * t + 26.4 * t * t);
    const tea: Pt[] = [];
    for (let i = 0; i <= 14; i++) tea.push(arcAt(i / 14));
    // Drops off the end of it: [how far along, size, how far off the line].
    const dropsAt = [[1.08, 0.62, 0.5], [1.17, 0.46, -0.7], [1.27, 0.5, 0.35], [1.36, 0.3, -0.25]] as const;
    const dropAt = (t: number, off: number) => {
      const a = arcAt(t);
      const b = arcAt(t + 0.01);
      const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      return pt(a.x - ((b.y - a.y) / len) * off, a.y + ((b.x - a.x) / len) * off);
    };
    const sp0 = pt(cupC.x - 13.5, cupC.y - 10);
    // On the floor, square under the cup and the spoon, their shadows: cut close and level, darker
    // and sharper than any other shadow in the room, and with the handle's notch, so that they are
    // the cup's and nobody else's.
    const cupSh = floorEllipse(CUP.X, CUP.z, 0.075);
    const inCupSh = inEllipse(cupSh.c.x, cupSh.c.y, cupSh.rx, cupSh.ry);
    const inHandleSh = inEllipse(cupSh.c.x - cupSh.rx * 1.02, cupSh.c.y, cupSh.rx * 0.28, cupSh.ry * 0.42);
    const spShC = pt(sp0.x + 3.6, FL(CUP.X, CUP.z + 0.08).y);
    const inSpSh = inEllipse(spShC.x, spShC.y, 2.2, 0.4);
    const shTop = Math.min(cupSh.c.y - cupSh.ry, spShC.y - 0.4) - 0.3;
    const shBot = Math.max(cupSh.c.y + cupSh.ry, spShC.y + 0.4) + 0.3;
    out += toneRows(rowsBetween(shTop, shBot, 0.42, 0.42), spShC.x - 3, cupSh.c.x + cupSh.rx + 1, (x, y) => (inCupSh(x, y) || inHandleSh(x, y) || inSpSh(x, y) ? 1 : 0), { r: sub(r), step: 0.3, wave: 0 });
    const tEnd = arcAt(1);
    // The tea: a dark sheet out of the whole mouth, narrowing as it goes over, the light lying along
    // its back as on glass; the drop it was about to let go of still on its tip.
    const half = (t: number) => 3.9 * (1 - t) ** 1.35 + 0.3;
    const side = (k: number) => tea.map((c, i) => {
      const a = tea[Math.max(0, i - 1)];
      const b = tea[Math.min(tea.length - 1, i + 1)];
      const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      const w = half(i / (tea.length - 1)) * k;
      return pt(c.x + ((b.y - a.y) / len) * w, c.y - ((b.x - a.x) / len) * w);
    });
    const sheet = [...side(1), ...side(-1).reverse()];
    out += `<path d="${poly1(sheet)}Z" fill="${LAC}" stroke="${PAPER}" stroke-width="1.1" stroke-linejoin="round" paint-order="stroke"/>`;
    const gloss = (k: number, t0: number, t1: number) => side(k).filter((_, i) => i >= t0 * 14 && i <= t1 * 14);
    out += lines(poly1(gloss(0.62, 0.05, 0.62)), 0.42, PAPER) + lines(poly1(gloss(0.12, 0.12, 0.5)), 0.22, PAPER) + lines(poly1(gloss(-0.4, 0.2, 0.42)), 0.18, PAPER);
    out += `<ellipse cx="${n2(tEnd.x + 0.15)}" cy="${n2(tEnd.y + 0.25)}" rx="0.62" ry="0.8" fill="${LAC}"/>`;
    // A little spray off the top of the arc, stopped with it.
    let spray = '';
    for (const [t, ox, oy, sz] of [[0.3, -0.8, -2.9, 0.32], [0.45, 0.5, -3.3, 0.24], [0.62, 1.7, -2.5, 0.3], [0.2, -2.0, -1.9, 0.22], [0.75, 2.6, -1.2, 0.2]] as const) {
      const d = arcAt(t);
      spray += `<circle cx="${n2(d.x + ox)}" cy="${n2(d.y + oy)}" r="${n2(sz)}"/>`;
    }
    out += `<g fill="${LAC}">${spray}</g>`;
    let drops = '';
    for (const [t, sz, off] of dropsAt) {
      const d = dropAt(t, off);
      drops += `<ellipse cx="${n2(d.x)}" cy="${n2(d.y)}" rx="${n2(sz * 0.82)}" ry="${n2(sz)}"/>`;
    }
    out += `<g fill="${LAC}" stroke="${PAPER}" stroke-width="0.5" paint-order="stroke">${drops}</g>`;
    out += cup.ink;
    // The spoon, above and behind, turning over on its own.
    const spBowl = pt(sp0.x + 5.4, sp0.y + 2.2);
    out += `<path d="${pen([sp0, pt(sp0.x + 2.4, sp0.y + 0.6), pt(sp0.x + 4.4, sp0.y + 1.6)], 0.62, { profile: (t) => 0.55 + 0.45 * t, min: 0.6, r })}" fill="${LAC}" stroke="${PAPER}" stroke-width="0.55" paint-order="stroke"/>`;
    out += `<ellipse cx="${n2(spBowl.x)}" cy="${n2(spBowl.y)}" rx="1.6" ry="0.95" transform="rotate(24 ${n2(spBowl.x)} ${n2(spBowl.y)})" fill="${LAC}" stroke="${PAPER}" stroke-width="0.5" paint-order="stroke"/>`;
    out += lines(curve(arcPts(spBowl.x - 0.2, spBowl.y - 0.15, 0.9, 0.45, 200, 290, 4)), 0.25, PAPER);

    // ── The regulator, nearest of all, its pendulum out at the end of its swing.
    out += `<path d="${poly(clockShape, true)}" fill="${PAPER}"/>`;
    const bob = C(bobAt.X, bobAt.Y);
    const bobR = (F * BOB_R) / CK.z;
    out += `<circle cx="${n2(bob.x)}" cy="${n2(bob.y)}" r="${n2(bobR + 1.1)}" fill="${accent}" opacity="0.62"/>`;
    out += regulator(r, bob, bobR);
    return out;
  },
};

/** The regulator, drawn over its paper: case, hood, dial, and through the glass the stopped pendulum. */
function regulator(r: Rand, bob: Pt, bobR: number): string {
  let out = '';
  const BLOCKS: [number, number, number, number][] = [
    [-0.02, 0.72, 0, 0.07],
    [0, 0.7, 0.07, 0.38],
    [-0.015, 0.715, 0.38, 0.44],
    [0.045, 0.655, 0.44, 1.68],
    [-0.01, 0.71, 1.68, 1.74],
    [0, 0.7, 1.74, 2.26],
    [-0.03, 0.73, 2.26, 2.33],
  ];
  const MOULD = [0, 2, 4, 6];
  const GLASS = { x0: 0.08, x1: 0.62, y0: 0.5, y1: 1.62 };
  const g0 = C(GLASS.x0, GLASS.y1);
  const g1 = C(GLASS.x1, GLASS.y0);
  const inGlass = (x: number, y: number) => x > g0.x && x < g1.x && y > g0.y && y < g1.y;
  const pivot = C(PIVOT.X, PIVOT.Y);
  const dialR = (F * 0.19) / CK.z;
  const tanS = Math.tan((SWING * Math.PI) / 180);
  const rodTop = pt(pivot.x + (g0.y - pivot.y) * tanS, g0.y);
  const tipY = C(0, 0.6).y;
  const tip = pt(pivot.x + (tipY - pivot.y) * tanS, tipY);
  const segDist = (x: number, y: number, a: Pt, b: Pt) => {
    const vx = b.x - a.x;
    const vy = b.y - a.y;
    const t = Math.max(0, Math.min(1, ((x - a.x) * vx + (y - a.y) * vy) / (vx * vx + vy * vy)));
    return Math.hypot(x - (a.x + vx * t), y - (a.y + vy * t));
  };
  // Two weights on their lines, to the right, hanging as weights do: straight down.
  const WEIGHTS: [number, number, number][] = [[0.47, 0.98, 1.24], [0.56, 1.2, 1.46]];
  const wx = (X: number) => C(X, 0).x;
  const near = (x: number, y: number) => {
    if (segDist(x, y, rodTop, tip) < 1.0) return true;
    if (Math.hypot(x - bob.x, y - bob.y) < bobR + 1.1) return true;
    for (const [X, y0, y1] of WEIGHTS) {
      const cx = wx(X);
      if (Math.abs(x - cx) < 2.6 && y > C(0, y1).y - 1.8 && y < C(0, y0).y + 1) return true;
      if (Math.abs(x - cx) < 0.7 && y < C(0, y1).y) return true;
    }
    return false;
  };
  // The case's front in the shade the windows leave it; the side toward them, light; inside the
  // glass, the dark of the case with the window's reflection laid across it.
  const fronts = BLOCKS.map(([x0, x1, y0, y1]) => [C(x0, y1), C(x1, y0)] as const);
  const sides = BLOCKS.map(([x0, , y0, y1]) => inPoly([C(x0, y0), C(x0, y1), Cs(x0, y1, CK.d), Cs(x0, y0, CK.d)]));
  const dialC = pivot;
  const inDial = inEllipse(dialC.x, dialC.y, dialR + 0.6, dialR + 0.6);
  const panel = [C(0.09, 0.34), C(0.61, 0.12)];
  const caseTone = (x: number, y: number) => {
    if (inGlass(x, y)) {
      if (near(x, y)) return 0;
      const band = (x - g0.x) * 0.55 + (y - g0.y) * 0.3;
      if (band > 7 && band < 10.5) return 0.28;
      if (band > 12.5 && band < 13.7) return 0.4;
      return 0.86;
    }
    if (inDial(x, y)) return 0;
    for (let i = 0; i < BLOCKS.length; i++) {
      const [a, b] = fronts[i];
      if (x >= a.x && x <= b.x && y >= a.y && y <= b.y) {
        let v = 0.26 + 0.16 * smooth(a.x, b.x, x) + (MOULD.includes(i) ? 0.28 : 0);
        if (i === 1 && x > panel[0].x && x < panel[1].x && y > panel[0].y && y < panel[1].y) v -= 0.1;
        return v;
      }
    }
    for (let i = 0; i < BLOCKS.length; i++) if (sides[i](x, y)) return 0.08 + (MOULD.includes(i) ? 0.3 : 0);
    return 0;
  };
  const top = C(0, 2.34).y;
  const left = Cs(-0.03, 0, CK.d).x;
  out += toneLines([left - 1, top - 1, C(0.75, 0).x - left + 2, C(0, 0).y - top + 2], 90, 1.0, caseTone, { r: sub(r), wave: 0 });
  // Mouldings and edges: the outline of every block, heavier on the shadowed right and underneath.
  const edges = new Rules();
  let fine = '';
  BLOCKS.forEach(([x0, x1, y0, y1]) => {
    edges.add([C(x0, y1), C(x1, y1), C(x1, y0)], 0.8);
    edges.add([C(x1, y0), C(x0, y0)], 1.05);
    fine += poly([C(x0, y0), C(x0, y1)]) + poly([Cs(x0, y1, CK.d), C(x0, y1)]) + poly([Cs(x0, y0, CK.d), C(x0, y0)]) + poly([Cs(x0, y0, CK.d), Cs(x0, y1, CK.d)]);
  });
  // The plinth's sunk panel; the door's frame round the glass, its keyhole.
  fine += poly([panel[0], pt(panel[1].x, panel[0].y), panel[1], pt(panel[0].x, panel[1].y), panel[0]]);
  edges.add([pt(panel[1].x, panel[0].y), panel[1], pt(panel[0].x, panel[1].y)], 0.65);
  edges.add([C(GLASS.x0, GLASS.y0), C(GLASS.x0, GLASS.y1), C(GLASS.x1, GLASS.y1), C(GLASS.x1, GLASS.y0), C(GLASS.x0, GLASS.y0)], 0.9);
  const key = C(0.638, 1.1);
  edges.add([pt(key.x, key.y - 0.9), pt(key.x, key.y + 0.9)], 0.6);
  // The hood: its pillars, the arch over it and three finials.
  for (const X of [0.025, 0.675]) {
    fine += poly([C(X - 0.018, 1.74), C(X - 0.018, 2.26)]) + poly([C(X + 0.018, 1.74), C(X + 0.018, 2.26)]);
    edges.add([C(X - 0.03, 1.79), C(X + 0.03, 1.79)], 0.6).add([C(X - 0.03, 2.21), C(X + 0.03, 2.21)], 0.6);
  }
  const archBase = C(0.35, 2.33);
  const arch = arcPts(archBase.x, archBase.y, C(0.64, 0).x - C(0.35, 0).x, (F * 0.13) / CK.z, 180, 360, 18);
  out += `<path d="${poly(arch, true)}" fill="${PAPER}"/>`;
  const inArch = inPoly(arch);
  out += toneLines([arch[0].x, arch[9].y - 1, arch[18].x - arch[0].x, archBase.y - arch[9].y + 1], 90, 0.95, (x, y) => (inArch(x, y) ? 0.36 + 0.2 * smooth(arch[0].x, arch[18].x, x) : 0), { r: sub(r) });
  edges.add(arch, 1.0);
  for (const [X, Y] of [[0.02, 2.33], [0.35, 2.46], [0.68, 2.33]] as const) {
    const b = C(X, Y + 0.055);
    const br = (F * 0.032) / CK.z;
    out += `<circle cx="${n2(b.x)}" cy="${n2(b.y)}" r="${n2(br)}" fill="${PAPER}" stroke="${LAC}" stroke-width="0.6"/>`;
    out += lines(curve(arcPts(b.x, b.y, br * 0.6, br * 0.6, 10, 100, 5)), 0.35);
    edges.add([C(X - 0.03, Y), C(X + 0.03, Y)], 0.9);
  }
  // The dial: a ring of hours, the hands at thirteen minutes to five.
  out += `<circle cx="${n2(dialC.x)}" cy="${n2(dialC.y)}" r="${n2(dialR)}" fill="${PAPER}"/>`;
  edges.add(circlePts(dialC.x, dialC.y, dialR, 0, 360, 36), 0.9);
  fine += curve(circlePts(dialC.x, dialC.y, dialR * 0.74, 0, 360, 30));
  let ticks = '';
  for (let hr = 0; hr < 12; hr++) {
    const a = ((hr * 30 - 90) * Math.PI) / 180;
    edges.add([pt(dialC.x + Math.cos(a) * dialR * 0.94, dialC.y + Math.sin(a) * dialR * 0.94), pt(dialC.x + Math.cos(a) * dialR * 0.77, dialC.y + Math.sin(a) * dialR * 0.77)], hr % 3 === 0 ? 1.1 : 0.7);
  }
  const hand = (deg: number, len: number, w: number) => {
    const a = ((deg - 90) * Math.PI) / 180;
    return pen([pt(dialC.x - Math.cos(a) * 1.4, dialC.y - Math.sin(a) * 1.4), pt(dialC.x + Math.cos(a) * len, dialC.y + Math.sin(a) * len)], w, { profile: (t) => 1 - t * 0.75, min: 0.25, straight: true, r });
  };
  ticks += hand((4 + 47 / 60) * 30, dialR * 0.55, 1.3) + hand(47 * 6, dialR * 0.86, 0.9);
  out += solid(ticks);
  out += `<circle cx="${n2(dialC.x)}" cy="${n2(dialC.y)}" r="0.8" fill="${LAC}"/>`;
  let spandrels = '';
  for (const [X, Y] of [[0.1, 1.81], [0.6, 1.81], [0.1, 2.19], [0.6, 2.19]] as const) {
    const s = C(X, Y);
    spandrels += `<circle cx="${n2(s.x)}" cy="${n2(s.y)}" r="0.9"/>`;
  }
  out += `<g fill="${LAC}">${spandrels}</g>`;

  // Through the glass: the weights on their lines, straight down; the rod, out at its angle; the bob.
  for (const [X, y0, y1] of WEIGHTS) {
    const cx = wx(X);
    const top1 = C(0, y1).y;
    const bot = C(0, y0).y;
    fine += `M${n2(cx)} ${n2(g0.y)}V${n2(top1 - 1.6)}`;
    out += `<circle cx="${n2(cx)}" cy="${n2(top1 - 1.2)}" r="0.8" fill="${PAPER}" stroke="${LAC}" stroke-width="0.4"/>`;
    out += toneLines([cx - 2.2, top1, 4.4, bot - top1], 90, 0.6, (x) => 0.2 + 0.6 * smooth(cx - 1, cx + 2, x), { r: sub(r), max: 0.42 });
    edges.add([pt(cx - 2.1, top1), pt(cx - 2.1, bot)], 0.45).add([pt(cx + 2.1, top1), pt(cx + 2.1, bot)], 0.7);
    edges.add(arcPts(cx, top1, 2.1, 0.6, 0, 360, 14), 0.4).add(arcPts(cx, bot, 2.1, 0.6, 0, 180, 8), 0.6);
  }
  // The beat scale at the foot of the glass; the pointer is past the end of it.
  const rr = tipY - pivot.y + 1.2;
  fine += curve(arcPts(pivot.x, pivot.y, rr, rr, 84.5, 95.5, 8));
  let scale = '';
  for (let i = -2; i <= 2; i++) {
    const a = ((90 + i * 2.5) * Math.PI) / 180;
    const len = i === 0 ? 2.2 : 1.2;
    scale += `M${n2(pivot.x + Math.cos(a) * rr)} ${n2(pivot.y + Math.sin(a) * rr)}L${n2(pivot.x + Math.cos(a) * (rr - len))} ${n2(pivot.y + Math.sin(a) * (rr - len))}`;
  }
  out += `<path d="${poly([pt(pivot.x - 6, tipY + 0.2), pt(pivot.x + 6, tipY + 0.2), pt(pivot.x + 6, tipY + 3), pt(pivot.x - 6, tipY + 3)], true)}" fill="${PAPER}" opacity="0.9"/>`;
  out += lines(scale, 0.32);
  out += lines(poly1([rodTop, bob]), 0.55) + solid(pen([bob, tip], 0.5, { profile: TAPER, straight: true, min: 0.3, r }));
  // The bob: a brass lens, lit on its upper left, a nut under it.
  out += lines(poly1(circlePts(bob.x, bob.y, bobR, 0, 360, 28)), 0.85);
  out += lines(curve(circlePts(bob.x, bob.y, bobR * 0.62, 20, 150, 8)) + curve(circlePts(bob.x, bob.y, bobR * 0.36, 30, 130, 6)), 0.35);
  out += lines(curve(circlePts(bob.x - bobR * 0.2, bob.y - bobR * 0.2, bobR * 0.55, 200, 250, 4)), 0.5, PAPER);
  out += solid(poly([pt(bob.x - 0.9, bob.y + bobR + 0.2), pt(bob.x + 0.9, bob.y + bobR + 0.2), pt(bob.x + 0.8, bob.y + bobR + 1.6), pt(bob.x - 0.8, bob.y + bobR + 1.6)], true));
  out += lines(fine, 0.35);
  out += edges.print();
  out += lines(poly1([C(-0.03, 0), C(0.73, 0)]), 1.35);
  return out;
}
