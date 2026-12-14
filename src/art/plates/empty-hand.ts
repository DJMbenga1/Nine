import { INK } from '../palette';
import { jit, type Pt, type Rand } from '../rough';
import { SWELL, TAPER, curve, inPoly, lines, n2, noise2, pen, poly, pt, resample, ribbon, smooth, solid, spline, toneLines } from '../ink';
import { sub } from '../motifs';
import { IMG, IMG_B, IMG_R, type PlateDef } from './frame';

/**
 * The Empty Hand. An anatomical plate, Fig. 1: a left hand, palm up, drawn the way the surgical atlases
 * drew one, with three stones lying in it (A, B, C). A fourth (D) hangs in the air just past the
 * fingertips, and a dotted line shows where it ought to go. The ring finger is folded down and will not
 * straighten. Fig. 2, in the corner: the same hand trying to close round four, and stopping short.
 * The key runs to E. E's line ends at a place in the palm where there is nothing at all, though
 * whatever it is has left its shadow there, like the others.
 */

const PAPER = INK.bone;
const LAC = INK.lacquer;
const RAD = Math.PI / 180;
const ITALIC = 'font-family="IM Fell English, serif" font-style="italic"';

/* ───────────── the hand's own frame ─────────────
 * Palm centre at the origin, fingers toward -y, thumb toward -x: a left hand, palm up, seen from above. */
const O = pt(80, 117);
const TILT = -4;
const K = 1.16;
const CA = Math.cos(TILT * RAD);
const SA = Math.sin(TILT * RAD);
const X = (x: number, y: number): Pt => pt(O.x + (x * CA - y * SA) * K, O.y + (x * SA + y * CA) * K);
const XP = (p: Pt): Pt => X(p.x, p.y);
const XS = (ps: readonly Pt[]): Pt[] => ps.map(XP);
const toLocal = (x: number, y: number): Pt => {
  const dx = (x - O.x) / K;
  const dy = (y - O.y) / K;
  return pt(dx * CA + dy * SA, -dx * SA + dy * CA);
};
/** A direction in the hand's frame, turned onto the plate. */
const XD = (x: number, y: number): Pt => pt(x * CA - y * SA, x * SA + y * CA);

/* Light from the upper left, and from above. */
const LIGHT = { x: -0.62, y: -0.62, z: 0.48 };
const SHADOW = pt(0.7071, 0.7071);
const shadeOf = (nx: number, ny: number, nz: number) => (nx * LIGHT.x + ny * LIGHT.y + nz * LIGHT.z) / (Math.hypot(nx, ny, nz) || 1);

/* ───────────── a burin that follows the form ─────────────
 * Like toneLines, but along any curves: each line swells where its tone is dark and lifts where it is
 * bare, and the lines are printed one path to a depth of cut. */
type Sample = { p: Pt; v: number };
const CUTS = [0.12, 0.16, 0.21, 0.27, 0.34, 0.42, 0.51, 0.61, 0.72, 0.85, 1.0] as const;
const cutOf = (w: number) => {
  let c = 0;
  while (c < CUTS.length - 1 && (CUTS[c] + CUTS[c + 1]) / 2 < w) c++;
  return c;
};
const f1 = (n: number) => (Math.round(n * 10) / 10).toString();
function trace(run: readonly Pt[]): string {
  const chosen: Pt[] = [run[0]];
  for (let i = 1; i < run.length - 1; i++) {
    const a = chosen[chosen.length - 1];
    const b = run[i + 1];
    const p = run[i];
    const vx = b.x - a.x;
    const vy = b.y - a.y;
    if (Math.abs((p.x - a.x) * vy - (p.y - a.y) * vx) / (Math.hypot(vx, vy) || 1) > 0.09) chosen.push(p);
  }
  chosen.push(run[run.length - 1]);
  return chosen.map((p, i) => `${i ? 'L' : 'M'}${f1(p.x)} ${f1(p.y)}`).join('');
}
function engrave(strokes: readonly Sample[][], max: number, floor = 0.06): string {
  const paths = CUTS.map(() => '');
  for (const s of strokes) {
    let run: Pt[] = [];
    let cls = -1;
    const flush = () => {
      if (cls >= 0 && run.length > 1) paths[cls] += trace(run);
      run = [];
    };
    for (const { p, v } of s) {
      const w = max * Math.min(1, v);
      if (v < floor || w < 0.08) {
        flush();
        cls = -1;
        continue;
      }
      const c = cutOf(Math.max(CUTS[0], w));
      if (c !== cls) {
        const last = run[run.length - 1];
        flush();
        if (last) run.push(last);
        cls = c;
      }
      run.push(p);
    }
    flush();
  }
  const body = paths.map((d, c) => (d ? `<path d="${d}" stroke-width="${CUTS[c]}"/>` : '')).join('');
  return body ? `<g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">${body}</g>` : '';
}
const lengthOf = (pts: readonly Pt[]) => {
  let l = 0;
  for (let i = 1; i < pts.length; i++) l += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
  return l;
};
/** A curve read every `step` units, with its tone at each place. */
function sampled(pts: readonly Pt[], step: number, tone: (p: Pt) => number): Sample[] {
  const n = Math.max(2, Math.ceil(lengthOf(pts) / step));
  return resample(pts, n + 1).map((p) => ({ p, v: tone(p) }));
}
/** Curves blended between two guides, as `between` makes them, stored as points. */
function family(A: readonly Pt[], B: readonly Pt[], count: number, r: Rand, wob = 0.14, n = 26): Pt[][] {
  const a = resample(spline(A, 6), n);
  const b = resample(spline(B, 6), n);
  const out: Pt[][] = [];
  for (let k = 1; k < count; k++) {
    const u = (k + jit(r) * 0.12) / count;
    const ph = r() * 6.28;
    const fq = 0.4 + r() * 0.3;
    out.push(a.map((p, i) => {
      const w = Math.sin(ph + i * fq) * wob;
      return pt(p.x + (b[i].x - p.x) * u + w, p.y + (b[i].y - p.y) * u + w * 0.6);
    }));
  }
  return out;
}

/* ───────────── the pen along an edge ─────────────
 * Heavy where the edge faces away from the light, thin where it faces it, and now and then lost
 * altogether on the lit side, as an engraver leaves a lit edge to the paper. */
function edge(path: readonly Pt[], thin: number, thick: number, r: Rand, opts: { inside?: (x: number, y: number) => boolean; side?: 1 | -1; lose?: number; taper?: number } = {}): string {
  const n = path.length;
  if (n < 2) return '';
  const widths: number[] = [];
  const ph = r() * 6.28;
  const k = 0.3 + r() * 0.25;
  const ph2 = r() * 6.28;
  let acc = 0;
  for (let i = 0; i < n; i++) {
    const a = path[Math.max(0, i - 1)];
    const b = path[Math.min(n - 1, i + 1)];
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    let nx = (b.y - a.y) / len;
    let ny = -(b.x - a.x) / len;
    if (opts.inside) {
      if (opts.inside(path[i].x + nx * 0.7, path[i].y + ny * 0.7)) { nx = -nx; ny = -ny; }
    } else if (opts.side) { nx *= opts.side; ny *= opts.side; }
    if (i) acc += Math.hypot(path[i].x - path[i - 1].x, path[i].y - path[i - 1].y);
    const facing = nx * SHADOW.x + ny * SHADOW.y;
    const press = 1 + Math.sin(ph + acc * k) * 0.16 + Math.sin(ph2 + acc * 0.9) * 0.07;
    let w = (thin + (thick - thin) * smooth(-0.5, 0.85, facing)) * press;
    if (opts.lose && facing < -0.55 && Math.sin(ph2 + acc * 0.21) > 1 - opts.lose * 2) w = 0;
    widths.push(w);
  }
  // Split into runs where the pen is down, each lifted at its ends.
  let out = '';
  const taper = opts.taper ?? 2.2;
  let i = 0;
  while (i < n) {
    while (i < n && widths[i] <= 0) i++;
    const s = i;
    while (i < n && widths[i] > 0) i++;
    if (i - s < 2) continue;
    const run = path.slice(s, i);
    const ws = widths.slice(s, i);
    let d = 0;
    const along = run.map((p, j) => (d += j ? Math.hypot(p.x - run[j - 1].x, p.y - run[j - 1].y) : 0));
    const total = along[along.length - 1] || 1;
    out += ribbon(run, ws.map((w, j) => w * Math.max(0.18, Math.min(1, along[j] / taper, (total - along[j]) / taper))));
  }
  return out;
}

/* ───────────── the digits ───────────── */

interface Digit { b: Pt; a: number; w0: number; w1: number; len: number; creases: number[]; pads: number[] }
const THUMB: Digit = { b: pt(-24.4, 3.6), a: -44, w0: 12.8, w1: 10.4, len: 34, creases: [0.48], pads: [0.22, 0.76] };
const INDEX: Digit = { b: pt(-14.8, -22.6), a: -6, w0: 10.6, w1: 8.3, len: 36, creases: [0.42, 0.72], pads: [0.2, 0.58, 0.87] };
const MIDDLE: Digit = { b: pt(-4.1, -25.6), a: -1, w0: 11, w1: 8.7, len: 40, creases: [0.42, 0.72], pads: [0.2, 0.58, 0.87] };
const LITTLE: Digit = { b: pt(15.9, -18.8), a: 9, w0: 9, w1: 7, len: 29.5, creases: [0.42, 0.72], pads: [0.2, 0.58, 0.87] };
const FINGERS = [INDEX, MIDDLE, LITTLE];

const frameOf = (f: Digit) => ({ u: pt(Math.sin(f.a * RAD), -Math.cos(f.a * RAD)), v: pt(Math.cos(f.a * RAD), Math.sin(f.a * RAD)) });
function widthAt(f: Digit, t: number): number {
  let k = 1;
  for (const c of f.creases) k -= 0.045 * Math.exp(-(((t - c) / 0.04) ** 2));
  for (const p of f.pads) k += 0.03 * Math.exp(-(((t - p) / 0.08) ** 2));
  return (f.w0 + (f.w1 - f.w0) * t) * k;
}
const capOf = (f: Digit) => f.w1 * 0.74;
const tcOf = (f: Digit) => 1 - capOf(f) / f.len;
/** A point on the digit, in the hand's frame: `t` along it, `s` across (-1 its left edge, 1 its right). */
function dpt(f: Digit, t: number, s: number): Pt {
  const { u, v } = frameOf(f);
  const along = t * f.len;
  const w = (widthAt(f, Math.min(t, tcOf(f))) / 2) * s;
  return pt(f.b.x + u.x * along + v.x * w, f.b.y + u.y * along + v.y * w);
}
/** One side of a digit from `t0` to its tip, the tip rounded (the left side runs up, the right side down). */
function side(f: Digit, s: -1 | 1, t0: number): Pt[] {
  const { u, v } = frameOf(f);
  const tc = tcOf(f);
  const out: Pt[] = [];
  const n = Math.max(4, Math.round(((tc - t0) * f.len) / 2.4));
  for (let i = 0; i <= n; i++) out.push(dpt(f, t0 + ((tc - t0) * i) / n, s));
  const half = widthAt(f, tc) / 2;
  for (let i = 1; i <= 7; i++) {
    const ph = ((i / 7) * Math.PI) / 2;
    const along = tc * f.len + Math.sin(ph) * capOf(f);
    const w = half * Math.cos(ph) ** 0.9 * s;
    out.push(pt(f.b.x + u.x * along + v.x * w, f.b.y + u.y * along + v.y * w));
  }
  return s < 0 ? out : out.reverse();
}
const digitShape = (f: Digit, t0 = 0): Pt[] => [...side(f, -1, t0), ...side(f, 1, t0).slice(1)];

/* The folded ring finger: its back toward us, the knuckle up among the others, the nail down in the palm. */
const FOLD = { top: pt(6.6, -22.6), a: 4, len: 23, w: [9.9, 9.7, 9.1, 8.5, 7.9] };
const FU = pt(Math.sin(FOLD.a * RAD), Math.cos(FOLD.a * RAD));
const FV = pt(Math.cos(FOLD.a * RAD), -Math.sin(FOLD.a * RAD));
function foldPt(t: number, s: number): Pt {
  const i = Math.min(FOLD.w.length - 2, Math.floor(t * (FOLD.w.length - 1)));
  const k = t * (FOLD.w.length - 1) - i;
  const w = (FOLD.w[i] + (FOLD.w[i + 1] - FOLD.w[i]) * k) / 2;
  return pt(FOLD.top.x + FU.x * t * FOLD.len + FV.x * s * w, FOLD.top.y + FU.y * t * FOLD.len + FV.y * s * w);
}
/** The knuckle's crown, left to right; then down the right side, round the tip, and up the left. */
function foldShape(): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i <= 8; i++) {
    const ph = Math.PI + (i / 8) * Math.PI;
    out.push(pt(FOLD.top.x + (Math.cos(ph) * FOLD.w[0]) / 2, FOLD.top.y + 2.4 + Math.sin(ph) * 3.6));
  }
  for (let i = 1; i <= 8; i++) out.push(foldPt(0.12 + (i / 8) * 0.8, 1));
  const tip = foldPt(0.92, 0);
  for (let i = 1; i < 8; i++) {
    const ph = (i / 8) * Math.PI;
    out.push(pt(tip.x + (Math.cos(ph) * FOLD.w[4]) / 2, tip.y + Math.sin(ph) * 3.8));
  }
  for (let i = 8; i >= 1; i--) out.push(foldPt(0.12 + (i / 8) * 0.8, -1));
  return out;
}

/* ───────────── the hand's outline ───────────── */
const WRIST_L = pt(-15.4, 31);
const WRIST_R = pt(16.8, 31);
const CUFF_Y = 43;

function handOutline(): Pt[] {
  const thumbOut = side(THUMB, -1, 0);
  const thumbIn = side(THUMB, 1, 0.13);
  const crown = foldShape().slice(0, 9);
  const pts: Pt[] = [
    pt(-14.6, CUFF_Y + 2), pt(-15, 37), WRIST_L, pt(-18.6, 25.6), pt(-22.9, 19.6), pt(-26.8, 13.6),
    ...thumbOut, ...thumbIn.slice(1),
    pt(-22.5, -9.2), pt(-21.6, -15.2),
  ];
  const along = (f: Digit) => [...side(f, -1, 0.07), ...side(f, 1, 0.07).slice(1)];
  const web = (a: Pt, b: Pt) => pt((a.x + b.x) / 2, (a.y + b.y) / 2 + 1.1);
  const iL = along(INDEX);
  const mL = along(MIDDLE);
  const lL = along(LITTLE);
  pts.push(...iL, web(iL[iL.length - 1], mL[0]), ...mL);
  pts.push(pt(crown[0].x - 0.3, crown[0].y - 1.8), ...crown.slice(1, -1), pt(crown[crown.length - 1].x + 0.1, crown[crown.length - 1].y - 0.6));
  pts.push(...lL);
  pts.push(pt(21.6, -12), pt(22.7, -2), pt(22.5, 8), pt(21.1, 17), pt(18.8, 25), WRIST_R, pt(16.6, 37), pt(16.2, CUFF_Y + 2));
  return pts;
}

/* ───────────── the places in the palm ───────────── */
const STONE_R = 5.5;
const SPOTS = { A: pt(-12.4, 6.2), B: pt(1.6, 9.8), C: pt(16, 4.2), E: pt(-4.2, -6.8) };
/** The fourth stone: in the air, past the fingertips, over the gap between the first two fingers. */
const D_AT = pt(-11.6, -73);

export const plate: PlateDef | null = {
  accent: 'oxblood',
  draftNote: 'E. ~~Empty.~~ Occupied.',
  note: { x: IMG.x + 3, y: IMG_B + 14, rotate: -1.4 },
  draw(r: Rand, accent: string) {
    let out = '';
    const R = () => sub(r);
    const sr = STONE_R * K;
    const D = XP(D_AT);

    // D's colour first, under the ink: a thin wash, a little out of register.
    out += `<circle cx="${n2(D.x - 0.5)}" cy="${n2(D.y + 0.4)}" r="${n2(sr + 0.5)}" fill="${accent}" opacity="0.55"/>`;

    // ── The hand's shape, on the plate.
    const outline = spline(XS(handOutline()), 3);
    const inHand = inPoly(outline);
    const fold = XS(foldShape());
    const inFold = inPoly(fold);
    const shapes = FINGERS.map((f) => inPoly(XS(digitShape(f, 0.02))));
    const inThumb = inPoly(XS(digitShape(THUMB, 0.1)));
    const inDigit = (x: number, y: number) => inThumb(x, y) || shapes.some((s) => s(x, y));

    // The life line divides the ball of the thumb from the hollow of the palm.
    const LIFE = [pt(-22, -8.4), pt(-17.4, -4.6), pt(-14.4, 1.4), pt(-12.8, 8.4), pt(-11.2, 15.4), pt(-8.4, 22.2), pt(-4.4, 28.6)];
    const thenarRim = [WRIST_L, pt(-18.6, 25.6), pt(-22.9, 19.6), pt(-26.8, 13.6), pt(-29, 8), pt(-25.4, -1.4), pt(-22.5, -9.2)];
    const inThenar = inPoly(XS([...LIFE, ...[...thenarRim].reverse()]));

    // Stones, the empty place, and the shadows they lay on the palm (plate coordinates).
    const stones = [XP(SPOTS.A), XP(SPOTS.B), XP(SPOTS.C)];
    const ghost = XP(SPOTS.E);
    const castBy = (c: Pt, x: number, y: number, depth: number) => {
      // A low light lays each shadow long, away from it.
      const dx = x - (c.x + SHADOW.x * 4.4);
      const dy = y - (c.y + SHADOW.y * 4.6);
      const d = Math.hypot((dx * SHADOW.x + dy * SHADOW.y) / 1.32, (dy * SHADOW.x - dx * SHADOW.y) / 0.97);
      return depth * (1 - smooth(sr * 0.76, sr * 1.0, d));
    };
    const foldShadow = inPoly(fold.map((p) => pt(p.x + SHADOW.x * 3.4, p.y + SHADOW.y * 3.8)));
    const onStone = (x: number, y: number) => stones.some((c) => Math.hypot(x - c.x, y - c.y) < sr + 0.3);
    const cast = (x: number, y: number) => {
      if (onStone(x, y) || inFold(x, y)) return 0;
      let v = 0;
      for (const c of stones) v = Math.max(v, castBy(c, x, y, 0.82));
      v = Math.max(v, castBy(ghost, x, y, 0.78));
      if (foldShadow(x, y)) v = Math.max(v, 0.72);
      return v;
    };

    // ── The palm: soft mounds about a hollow, lit from the upper left.
    const BUMPS = [
      { x: -14.5, y: 13, sx: 8.5, sy: 13, a: 6.5, rot: -38 },
      { x: 16.8, y: 7, sx: 6, sy: 15, a: 4.6, rot: 4 },
      { x: -14.5, y: -16, sx: 5, sy: 4.4, a: 2.2, rot: 0 },
      { x: -4.2, y: -19, sx: 5, sy: 4.4, a: 2.2, rot: 0 },
      { x: 15.5, y: -13, sx: 4.5, sy: 4.5, a: 2, rot: 0 },
      { x: 1.5, y: 2, sx: 10, sy: 11, a: -3, rot: 0 },
    ];
    const palmShade = (x: number, y: number) => {
      const q = toLocal(x, y);
      let gx = 0;
      let gy = 0;
      for (const b of BUMPS) {
        const c = Math.cos(b.rot * RAD);
        const s = Math.sin(b.rot * RAD);
        const dx = q.x - b.x;
        const dy = q.y - b.y;
        const px = dx * c + dy * s;
        const py = -dx * s + dy * c;
        const g = b.a * Math.exp(-((px * px) / (2 * b.sx * b.sx) + (py * py) / (2 * b.sy * b.sy)));
        const gpx = (-g * px) / (b.sx * b.sx);
        const gpy = (-g * py) / (b.sy * b.sy);
        gx += gpx * c - gpy * s;
        gy += gpx * s + gpy * c;
      }
      const d = XD(gx, gy);
      return shadeOf(-d.x, -d.y, 1);
    };
    const skin = (x: number, y: number) => 0.74 * (1 - smooth(0.1, 0.47, palmShade(x, y)));
    const palmTone = (p: Pt) => {
      if (!inHand(p.x, p.y) || inThenar(p.x, p.y) || inDigit(p.x, p.y) || inFold(p.x, p.y) || toLocal(p.x, p.y).y > 30.4) return 0;
      return Math.max(skin(p.x, p.y), cast(p.x, p.y) * 0.6);
    };
    out += engrave(family(XS([pt(-31, -12), pt(-14, -27), pt(4, -29), pt(29, -12)]), XS([pt(-27, 28), pt(0, 40), pt(29, 28)]), 37, R(), 0.16).map((c) => sampled(c, 0.7, palmTone)), 0.56);

    // The ball of the thumb: lines that follow the life line round it.
    const thenarTone = (p: Pt) => (inHand(p.x, p.y) && inThenar(p.x, p.y) && !inThumb(p.x, p.y) ? Math.max(skin(p.x, p.y), cast(p.x, p.y) * 0.6) : 0);
    out += engrave(family(XS(LIFE), XS([pt(-25.6, -6), pt(-29.4, 3), pt(-27.8, 13), pt(-23, 21.4), pt(-17.4, 29.6)]), 12, R(), 0.1).map((c) => sampled(c, 0.7, thenarTone)), 0.56);

    // Cast shadows: a second set of lines across the first, closer, as an engraver darkens a shadow.
    const pb = outline.reduce((b, p) => [Math.min(b[0], p.x), Math.min(b[1], p.y), Math.max(b[2], p.x), Math.max(b[3], p.y)], [999, 999, -999, -999]);
    out += toneLines([pb[0], pb[1] + 30, pb[2] - pb[0], pb[3] - pb[1] - 30], 28, 0.78, (x, y) => (inHand(x, y) && !inDigit(x, y) && toLocal(x, y).y < 30 ? cast(x, y) : 0), { r: R(), max: 0.5, wave: 0.08 });

    // ── The digits: lines along each one, gathering on its shadow side; a dark band just past each crease.
    const digitTone = (f: Digit, t: number, s: number) => {
      const { u, v } = frameOf(f);
      const pu = XD(u.x, u.y);
      const pv = XD(v.x, v.y);
      const tc = tcOf(f);
      const q = t > tc ? Math.min(0.95, ((t - tc) * f.len) / capOf(f)) : 0;
      const nz = Math.sqrt(Math.max(0.04, 1 - s * s * (1 - q * q) - q * q));
      const shade = shadeOf(pv.x * s * (1 - q * q) + pu.x * q, pv.y * s * (1 - q * q) + pu.y * q, nz);
      let tone = 0.74 * (1 - smooth(-0.08, 0.7, shade));
      for (const c of [0.015, ...f.creases]) tone += 0.3 * Math.exp(-(((t - c - 0.026) / 0.02) ** 2)) * smooth(-0.6, 0.4, s);
      return tone;
    };
    const digitLines = (f: Digit, count: number, t0: number, rr: Rand) => {
      const strokes: Sample[][] = [];
      const tc = tcOf(f);
      for (let k = 0; k < count; k++) {
        const s = -0.94 + (1.88 * (k + 0.5)) / count + jit(rr) * 0.02;
        const tEnd = tc + (capOf(f) / f.len) * Math.sqrt(Math.max(0, 1 - s * s)) * 0.94;
        const n = Math.ceil(((tEnd - t0) * f.len) / 0.7);
        const pts: Sample[] = [];
        for (let i = 0; i <= n; i++) {
          const t = t0 + ((tEnd - t0) * i) / n;
          pts.push({ p: XP(dpt(f, t, s)), v: digitTone(f, t, s) });
        }
        strokes.push(pts);
      }
      return strokes;
    };
    let digitHatch: Sample[][] = [];
    for (const f of FINGERS) digitHatch = digitHatch.concat(digitLines(f, Math.round(f.w0 / 0.92), 0.0, R()));
    digitHatch = digitHatch.concat(digitLines(THUMB, 14, 0.06, R()));
    out += engrave(digitHatch, 0.56);

    // ── Creases: the three great lines of the palm, the wrist's bracelets, each joint's fold.
    let creases = '';
    const crease = (pts: readonly Pt[], w: number, profile = SWELL) => { creases += pen(XS(pts), w, { profile, min: 0.08, r: R() }); };
    crease(LIFE, 0.74);
    crease([pt(-21.2, -8), pt(-11.5, -5.6), pt(-2.5, -2.6), pt(6, 0.6), pt(13.4, 4.4)], 0.6);
    crease([pt(22.4, -7.4), pt(15.2, -10.6), pt(7.4, -12.6), pt(-0.6, -15.2), pt(-6.4, -18.4), pt(-9.4, -21.6)], 0.64);
    crease([pt(-13.6, 29.6), pt(0.5, 31), pt(15.6, 29.6)], 0.42);
    crease([pt(-12.4, 32.8), pt(0.5, 33.8), pt(14.6, 32.8)], 0.32);
    for (const f of FINGERS) {
      const [p, d] = f.creases;
      for (const [c, w, a, b] of [[0.014, 0.5, -0.8, 0.82], [0.036, 0.32, -0.5, 0.7], [p, 0.46, -0.78, 0.8], [p + 0.024, 0.3, -0.45, 0.62], [d, 0.4, -0.72, 0.74]] as const) {
        crease([dpt(f, c, a), dpt(f, c - 0.008, (a + b) / 2), dpt(f, c, b)], w);
      }
    }
    crease([dpt(THUMB, 0.48, -0.8), dpt(THUMB, 0.47, 0), dpt(THUMB, 0.48, 0.82)], 0.5);
    crease([dpt(THUMB, 0.505, -0.6), dpt(THUMB, 0.5, 0), dpt(THUMB, 0.505, 0.66)], 0.32);
    // Small creases a palmist would want named.
    crease([pt(17.6, 10), pt(16.8, 15), pt(17.4, 19.4)], 0.28, TAPER);
    out += solid(creases);

    // ── The hand's outline, heavy on the side away from the light.
    out += solid(edge(outline, 0.46, 1.5, R(), { inside: inHand, lose: 0.18 }));
    // The ridges of each fingertip, as the new science of them would have them drawn: a few whorls.
    let whorls = '';
    for (const f of [...FINGERS, THUMB]) {
      const c = dpt(f, f === THUMB ? 0.8 : 0.86, -0.06);
      const { u, v } = frameOf(f);
      for (let i = 0; i < 4; i++) {
        const rx = 1.1 + i * 0.85;
        const ry = 1.5 + i * 1.05;
        const pts: Pt[] = [];
        for (let j = 0; j <= 9; j++) {
          const a = ((200 + i * 14 + (j / 9) * (250 - i * 26)) * Math.PI) / 180;
          pts.push(pt(c.x + v.x * Math.cos(a) * rx + u.x * Math.sin(a) * ry, c.y + v.y * Math.cos(a) * rx + u.y * Math.sin(a) * ry));
        }
        whorls += curve(XS(pts));
      }
    }
    out += lines(whorls, 0.17, LAC, ' opacity="0.8"');
    // The thumb lies half on its side, so the edge of its nail shows along its outer border.
    const tn = XS([dpt(THUMB, 0.7, -1.02), dpt(THUMB, 0.69, -0.72), dpt(THUMB, 0.8, -0.62), dpt(THUMB, 0.9, -0.5), dpt(THUMB, 0.965, -0.24), dpt(THUMB, 0.93, -0.66), dpt(THUMB, 0.84, -0.94)]);
    out += solid(poly(spline([...tn, tn[0]], 3), true), PAPER);
    out += solid(pen(tn.slice(0, 5), 0.42, { profile: SWELL, min: 0.25, r: R() }));
    out += lines(curve(XS([dpt(THUMB, 0.76, -0.86), dpt(THUMB, 0.86, -0.78)])) + curve(XS([dpt(THUMB, 0.75, -0.95), dpt(THUMB, 0.88, -0.86)])), 0.22);

    // ── The folded finger, lying over the palm with its back to us.
    out += solid(poly(fold, true), PAPER);
    const fv = XD(FV.x, FV.y);
    const foldLines: Sample[][] = [];
    for (let k = 0; k < 11; k++) {
      const s = -0.92 + (1.84 * (k + 0.5)) / 11;
      const pts: Sample[] = [];
      for (let i = 0; i <= 34; i++) {
        const t = 0.06 + (0.9 * i) / 34;
        const p = XP(foldPt(t, s));
        const nz = Math.sqrt(Math.max(0.04, 1 - s * s));
        let v = 0.78 * (1 - smooth(-0.1, 0.7, shadeOf(fv.x * s, fv.y * s, nz)));
        // The crown of the knuckle turns up toward us and catches the light; the tip dips into shadow.
        v *= 0.5 + 0.5 * smooth(0.06, 0.3, t);
        v += 0.22 * smooth(0.82, 0.97, t) * smooth(-0.5, 0.6, s);
        pts.push({ p, v: inFold(p.x, p.y) ? v : 0 });
      }
      foldLines.push(pts);
    }
    out += engrave(foldLines, 0.52);
    // Wrinkles over the knuckle and the last joint; the nail, its crescent, its free edge.
    let wr = '';
    for (const [t, w, span] of [[0.11, 0.4, 0.5], [0.165, 0.34, 0.6], [0.22, 0.26, 0.44], [0.5, 0.32, 0.48], [0.545, 0.26, 0.36]] as const) {
      wr += pen(XS([foldPt(t + 0.022, -span), foldPt(t - 0.016, 0), foldPt(t + 0.022, span)]), w, { profile: SWELL, min: 0.1, r: R() });
    }
    out += solid(wr);
    const nail = XS([foldPt(0.69, -0.6), foldPt(0.655, 0), foldPt(0.69, 0.6), foldPt(0.86, 0.64), foldPt(0.95, 0.42), foldPt(0.975, 0), foldPt(0.95, -0.42), foldPt(0.86, -0.64)]);
    out += solid(edge(spline([...nail, nail[0]], 3), 0.32, 0.7, R(), { inside: inPoly(nail) }));
    out += lines(curve(XS([foldPt(0.73, -0.42), foldPt(0.705, 0), foldPt(0.73, 0.42)])), 0.26);
    out += engrave([0.18, 0.36, 0.5].map((s) => sampled(XS([foldPt(0.75, s), foldPt(0.93, s * 0.9)]), 0.6, () => 0.2 + s)), 0.5);
    out += solid(edge(fold, 0.42, 1.4, R(), { inside: inFold }));

    // ── The forearm, the cuff and the sleeve.
    const armTone = (p: Pt) => {
      const q = toLocal(p.x, p.y);
      if (q.y < 31.6 || q.y > CUFF_Y + 0.5) return 0;
      return 0.06 + 0.6 * smooth(0.45, 1, (q.x + 15) / 31.5) + 0.22 * smooth(CUFF_Y - 5, CUFF_Y, q.y);
    };
    out += engrave(family(XS([pt(-15, 31), pt(-14.6, CUFF_Y + 2)]), XS([pt(16.8, 31), pt(16.2, CUFF_Y + 2)]), 26, R(), 0.08).map((c) => sampled(c, 0.7, armTone)), 0.48);
    // The sleeve, behind the cuff: the practitioner's coat, its lines laid round the arm as rings,
    // darker on the side away from the light, broken where it folds; the figure is cut from the rest
    // of the arm the way the atlases cut one, the lines shortening away into the paper.
    const sleeveRim = [pt(-21, CUFF_Y + 9.4), pt(-10, CUFF_Y + 7.6), pt(2, CUFF_Y + 7.2), pt(14, CUFF_Y + 7.8), pt(23.2, CUFF_Y + 9.2)];
    const sleeve = XS([...spline(sleeveRim, 4), pt(25.4, CUFF_Y + 24), pt(27.6, CUFF_Y + 44), pt(29, CUFF_Y + 62), pt(-27, CUFF_Y + 62), pt(-25.6, CUFF_Y + 44), pt(-23.6, CUFF_Y + 24)]);
    const inSleeve = inPoly(sleeve);
    const ragged = noise2(Math.floor(r() * 1e6), 3.4);
    const sleeveTone = (x: number, y: number) => {
      if (!inSleeve(x, y)) return 0;
      const q = toLocal(x, y);
      let v = 0.3 + 0.62 * smooth(-17, 21, q.x);
      // Two folds where the coat gathers at the wrist: a lit ridge with its trough beside it.
      for (const [fx, lean] of [[-7.5, -0.12], [9.5, 0.1]] as const) {
        const ridge = fx + (q.y - CUFF_Y - 9) * lean;
        v += 0.3 * Math.exp(-(((q.x - ridge - 2.6) / 1.8) ** 2)) - 0.32 * Math.exp(-(((q.x - ridge) / 2.2) ** 2));
      }
      const fade = CUFF_Y + 15 + 7 * ragged(q.x, q.y * 0.3) + (q.x + 20) * 0.32;
      return v * (1 - smooth(fade, fade + 11, q.y));
    };
    const rings: Sample[][] = [];
    for (let yy = CUFF_Y + 8.6; yy < CUFF_Y + 48; yy += 0.92 + r() * 0.12) {
      rings.push(sampled(spline(XS([pt(-28, yy), pt(0, yy + 0.9), pt(30, yy - 0.2)]), 4), 0.6, (p) => sleeveTone(p.x, p.y)));
    }
    out += engrave(rings, 0.72);
    const sb = sleeve.reduce((m, p) => [Math.min(m[0], p.x), Math.min(m[1], p.y), Math.max(m[2], p.x), Math.max(m[3], p.y)], [999, 999, -999, -999]);
    out += toneLines([sb[0], sb[1], sb[2] - sb[0], Math.min(IMG_B + 1, sb[3]) - sb[1]], 62, 1.0, (x, y) => Math.max(0, sleeveTone(x, y) - 0.52) * 1.7 * (1 - smooth(CUFF_Y + 11, CUFF_Y + 22, toLocal(x, y).y)), { r: R(), max: 0.46, wave: 0.1 });
    // The hem heavy; the sides run down and lift off before the lines do; the folds' creases.
    out += solid(edge(XS(spline(sleeveRim, 4)), 0.7, 1.5, R(), { side: 1 }));
    out += solid(pen(XS([pt(23.2, CUFF_Y + 9.2), pt(25.2, CUFF_Y + 21), pt(26.4, CUFF_Y + 33)]), 1.8, { profile: (t) => (1 - t) ** 1.3, min: 0.02, r: R() }));
    out += solid(pen(XS([pt(-21, CUFF_Y + 9.4), pt(-22.8, CUFF_Y + 17), pt(-23.8, CUFF_Y + 23)]), 0.9, { profile: (t) => (1 - t) ** 1.3, min: 0.02, r: R() }));
    out += solid(pen(XS([pt(-7.6, CUFF_Y + 8.4), pt(-8.4, CUFF_Y + 14), pt(-9.8, CUFF_Y + 21)]), 0.6, { profile: TAPER, min: 0.03, r: R() }) + pen(XS([pt(9.6, CUFF_Y + 8.2), pt(10.4, CUFF_Y + 15), pt(12, CUFF_Y + 24)]), 0.7, { profile: TAPER, min: 0.03, r: R() }));
    // The cuff: starched, a band round the wrist, its link on the thumb side.
    const cuffPts = XS([pt(-17.6, CUFF_Y + 0.6), pt(-8, CUFF_Y - 0.6), pt(2, CUFF_Y - 1.1), pt(12, CUFF_Y - 0.6), pt(19.2, CUFF_Y + 0.4), pt(19.8, CUFF_Y + 8.6), pt(10, CUFF_Y + 8.2), pt(0, CUFF_Y + 8), pt(-10, CUFF_Y + 8.4), pt(-18.2, CUFF_Y + 9.2)]);
    const cuff = spline([...cuffPts, cuffPts[0]], 3);
    out += solid(poly(cuff, true), PAPER);
    const inCuff = inPoly(cuff);
    out += engrave(family(XS([pt(-17.6, CUFF_Y + 0.6), pt(-18.2, CUFF_Y + 9.2)]), XS([pt(19.2, CUFF_Y + 0.4), pt(19.8, CUFF_Y + 8.6)]), 24, R(), 0.04).map((c) => sampled(c, 0.7, (p) => (inCuff(p.x, p.y) ? 0.1 + 0.62 * smooth(5, 19.5, toLocal(p.x, p.y).x) : 0))), 0.46);
    out += solid(edge(cuff, 0.5, 1.2, R(), { inside: inCuff }));
    const link = XP(pt(-15.6, CUFF_Y + 4.4));
    out += `<ellipse cx="${n2(link.x)}" cy="${n2(link.y)}" rx="1.6" ry="2.2" fill="${LAC}"/><ellipse cx="${n2(link.x - 0.4)}" cy="${n2(link.y - 0.6)}" rx="0.45" ry="0.65" fill="${PAPER}"/>`;

    // ── The stones in the palm, A, B and C.
    for (const c of stones) out += stone(c, sr, R(), '');
    // ── D, which will not go in.
    out += stone(D, sr, R(), accent);

    // The way it ought to go: dotted, down between the first two fingers to the empty place.
    const way = [pt(D.x + 0.6, D.y + sr + 2.2), ...XS([pt(-11.7, -58), pt(-10.7, -42), pt(-9.4, -28), pt(-7, -18.4)]), pt(ghost.x - 0.9, ghost.y - sr - 1.4)];
    out += lines(curve(way), 0.6, LAC, ' stroke-dasharray="0.05 1.6"');
    const end = way[way.length - 1];
    out += lines(`M${n2(end.x - 1.9)} ${n2(end.y - 2)}L${n2(end.x)} ${n2(end.y)}L${n2(end.x + 1.5)} ${n2(end.y - 2.4)}`, 0.45);

    // ── The key: letters on fine lines, as the atlases cut them. E's line ends where nothing is.
    const key = (letter: string, at: Pt, to: Pt, gap = 0.9) => {
      const dx = to.x - at.x;
      const dy = to.y + 2 - at.y;
      const len = Math.hypot(dx, dy) || 1;
      const a = pt(at.x + (dx / len) * 3.8, at.y - 2 + (dy / len) * 3.8);
      const b = pt(to.x - (dx / len) * gap, to.y - (dy / len) * gap);
      return lines(`M${n2(a.x)} ${n2(a.y)}L${n2(b.x)} ${n2(b.y)}`, 0.24) + `<circle cx="${n2(b.x)}" cy="${n2(b.y)}" r="0.45" fill="${LAC}"/>`
        + `<text x="${n2(at.x)}" y="${n2(at.y)}" text-anchor="middle" ${ITALIC} font-size="6.4" fill="${LAC}">${letter}</text>`;
    };
    out += key('A', pt(25, 150), stones[0]);
    out += key('B', pt(140, 156), stones[1]);
    out += key('C', pt(142, 118), stones[2]);
    out += key('D', pt(D.x + 30, D.y - 4), D, sr + 0.8);
    out += key('E', pt(30, 80), ghost, 0);
    const under = X(0, CUFF_Y + 41);
    out += `<text x="${n2(under.x + 4)}" y="${n2(Math.min(IMG_B - 6, under.y))}" text-anchor="middle" ${ITALIC} font-size="6.2" fill="${LAC}">Fig. 1.</text>`;

    // ── Fig. 2: the same hand from its little-finger side, trying to close round four.
    out += figTwo(pt(IMG_R - 26, IMG_B - 30), R());
    // A tenth of a unit is finer than the burin: cut every outline to one decimal place.
    return out.replace(/ d="([^"]*)"/g, (_, d: string) => ` d="${d.replace(/(\.\d)\d+/g, '$1')}"`);
  },
};

/** A stone as it lies: a round body, its rim, its face shaded toward the lower right, a glint. */
function stone(c: Pt, rad: number, r: Rand, wash: string): string {
  let out = '';
  if (!wash) out += `<circle cx="${n2(c.x)}" cy="${n2(c.y)}" r="${n2(rad + 0.4)}" fill="${PAPER}"/>`;
  const inside = (x: number, y: number) => Math.hypot(x - c.x, y - c.y) < rad - 0.3;
  const o = pt(c.x - rad * 0.55, c.y - rad * 0.6);
  const arcs: Sample[][] = [];
  const count = Math.max(4, Math.round(rad * 1.9));
  for (let k = 0; k < count; k++) {
    const rr = rad * (0.5 + (1.25 * (k + 0.5)) / count);
    arcs.push(sampled(circle(o.x, o.y, rr, -20, 110, 24), 0.5, (p) => {
      if (!inside(p.x, p.y)) return 0;
      const dx = (p.x - c.x) / rad;
      const dy = (p.y - c.y) / rad;
      const nz = Math.sqrt(Math.max(0.02, 1 - dx * dx - dy * dy)) * 0.8;
      return (wash ? 0.6 : 0.95) * (1 - smooth(-0.2, 0.8, shadeOf(dx, dy, nz))) + (wash ? 0.02 : 0.16);
    }));
  }
  out += engrave(arcs, Math.min(0.55, rad * 0.1));
  out += lines(curve(circle(c.x, c.y, rad - Math.max(0.8, rad * 0.24), 192, 252, 6)), Math.max(0.3, rad * 0.11), PAPER);
  out += solid(edge(circle(c.x, c.y, rad, 0, 360, 30), Math.max(0.3, rad * 0.08), Math.max(0.7, rad * 0.21), r, { inside: (x, y) => Math.hypot(x - c.x, y - c.y) < rad }));
  return out;
}
function circle(cx: number, cy: number, rad: number, a0: number, a1: number, n: number): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i <= n; i++) {
    const a = (a0 + ((a1 - a0) * i) / n) * RAD;
    out.push(pt(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad));
  }
  return out;
}

/** A tube along a skeleton, its width given at even steps along it, the far end rounded: a finger. */
function tube(skel: readonly Pt[], w: readonly number[]): Pt[] {
  const path = spline(skel, 5);
  const n = path.length;
  const L: Pt[] = [];
  const Rt: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const a = path[Math.max(0, i - 1)];
    const b = path[Math.min(n - 1, i + 1)];
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const nx = -(b.y - a.y) / len;
    const ny = (b.x - a.x) / len;
    const f = (i / (n - 1)) * (w.length - 1);
    const j = Math.min(w.length - 2, Math.floor(f));
    const half = (w[j] + (w[j + 1] - w[j]) * (f - j)) / 2;
    L.push(pt(path[i].x + nx * half, path[i].y + ny * half));
    Rt.push(pt(path[i].x - nx * half, path[i].y - ny * half));
  }
  const end = path[n - 1];
  const prev = path[n - 2];
  const ang = Math.atan2(end.y - prev.y, end.x - prev.x);
  const half = w[w.length - 1] / 2;
  const cap: Pt[] = [];
  for (let i = 1; i < 8; i++) {
    const a = ang + Math.PI / 2 - (i / 8) * Math.PI;
    cap.push(pt(end.x + Math.cos(a) * half * (i === 4 ? 1.08 : 1), end.y + Math.sin(a) * half * (i === 4 ? 1.08 : 1)));
  }
  return [...L, ...cap, ...Rt.reverse()];
}

/**
 * Fig. 2: the hand seen from its little-finger side, palm up, wrist to the left. Four stones in the
 * cup of it; the fingers curl over from the right and stop short of the thumb, and a dotted line
 * finishes the closing they cannot make.
 */
function figTwo(at: Pt, r: Rand): string {
  const k = 0.95;
  const P = (x: number, y: number) => pt(at.x + x * k, at.y + y * k);
  const PS = (ps: readonly (readonly [number, number])[]) => ps.map(([x, y]) => P(x, y));
  const loc = (p: Pt) => pt((p.x - at.x) / k, (p.y - at.y) / k);
  let out = '';
  /** Paper under it, lines along it toward its shadow side, and its outline. */
  const part = (shape: Pt[], tone: (q: Pt) => number, angle: number, outline: [number, number]) => {
    const inside = inPoly(shape);
    const b = shape.reduce((m, p) => [Math.min(m[0], p.x), Math.min(m[1], p.y), Math.max(m[2], p.x), Math.max(m[3], p.y)], [999, 999, -999, -999]);
    return solid(poly(shape, true), PAPER)
      + toneLines([b[0], b[1], b[2] - b[0], b[3] - b[1]], angle, 0.72, (x, y) => (inside(x, y) ? tone(loc(pt(x, y))) : 0), { r: sub(r), max: 0.5, wave: 0.06 })
      + solid(edge(shape, outline[0], outline[1], sub(r), { inside }));
  };
  // The thumb, on the far side, rising behind the stones; its nail on top.
  const thumb = tube(PS([[-17.6, -1], [-15.2, -6.4], [-11.8, -10.4], [-8.4, -12.4]]), [6.4, 5.6, 5, 4.4]);
  out += part(thumb, (q) => 0.12 + 0.5 * smooth(-0.5, 1, (q.x + q.y + 16) / 6), 35, [0.3, 0.85]);
  out += solid(pen(PS([[-12.6, -12.4], [-10.2, -14], [-7.8, -14.6]]), 0.7, { profile: SWELL, min: 0.2, r }));
  // The little finger nearest; the ring and middle fingers behind it, each a little higher and longer.
  const littleSk = [[11, 1.6], [13.6, -3.8], [15, -8.6], [14.2, -11.8], [11.2, -13.8], [8.2, -14.4], [5.4, -13.2], [3.4, -10.6]] as const;
  const littleW = [5.8, 5.5, 5.2, 5, 4.8, 4.6, 4.3, 3.9];
  for (const [ox, oy, grow] of [[1.7, -2, 0.45], [0.85, -1, 0.22]] as const) {
    const sk = littleSk.map(([x, y], i) => [x + ox * (0.4 + i * 0.1), y + oy * (0.5 + i * 0.09)] as const);
    const back = tube(PS(sk), littleW.map((w) => w + grow));
    out += part(back, (q) => 0.14 + 0.5 * smooth(10, 18, q.x), 70, [0.22, 0.62]);
  }
  // The heap: three in the hollow, one on top that the fingers cannot get over.
  const heap: [number, number][] = [[-9.6, -1.2], [-2.8, -1], [3.8, -1.6], [0.4, -7.2]];
  for (const [x, y] of heap) out += stone(P(x, y), 3.3 * k, sub(r), '');
  // The heel and the edge of the palm in front, the back of the hand beneath, the knuckle at the right.
  const palm = spline(PS([[-25.4, -6.2], [-19.6, -4.4], [-13.6, -1.2], [-6, 1], [2, 1.4], [8.6, 0.6], [11.6, 0.8], [15.2, 2.2], [15.4, 5], [13, 7.4], [8, 8.8], [-2, 9.4], [-14, 9], [-25.4, 8]]), 3);
  out += part(palm, (q) => 0.06 + 0.62 * smooth(3.5, 9, q.y) + 0.3 * smooth(9, 15, q.x) * smooth(0, 6, q.y), 2, [0.35, 1.15]);
  out += lines(curve(PS([[-19.8, -3.6], [-19.6, 0.4], [-20.4, 4.4]])), 0.3);
  // The little finger, nearest, curling over: its knuckles, its creases, its nail.
  const little = tube(PS(littleSk), littleW);
  out += part(little, (q) => 0.1 + 0.6 * smooth(9, 16, q.x) * smooth(-14, -2, q.y) + 0.35 * smooth(-12, -15, q.y), 75, [0.28, 0.9]);
  out += lines(curve(PS([[15.6, -9.8], [14.2, -8.6], [13.8, -7]])) + curve(PS([[10.4, -16.4], [10, -14.6]])) + curve(PS([[12.4, -7.6], [11.4, -9.4]])) + curve(PS([[8.2, -12.2], [7.6, -11]])), 0.3);
  out += solid(pen(PS([[6.6, -15.6], [4.6, -14.6], [3, -12.4]]), 0.75, { profile: SWELL, min: 0.2, r }));
  // The sleeve and the cuff.
  const cuff = PS([[-30.8, -8], [-25.2, -7.4], [-25.2, 8.6], [-30.8, 9.2]]);
  const sl = PS([[-44, -9.8], [-30.6, -8.8], [-30.6, 10], [-44, 11]]);
  const inSl = inPoly(sl);
  const slRows: Sample[][] = [];
  for (let x = -31.2; x > -43; x -= 0.82) {
    slRows.push(sampled(PS([[x, -10], [x - 0.6, 0.4], [x, 11]]), 0.5, (p) => {
      const q = loc(p);
      const dark = smooth(-8, 10, q.y);
      return inSl(p.x, p.y) ? (0.3 + 0.62 * dark) * (1 - smooth(33 + 3 * dark, 40 + 3 * dark, -q.x)) : 0;
    }));
  }
  out += engrave(slRows, 0.6);
  out += solid(pen(PS([[-30.6, -8.8], [-34, -9.1], [-37, -9.4]]), 0.7, { profile: (t) => (1 - t) ** 1.2, min: 0.02, r }) + pen(PS([[-30.6, 10], [-35, 10.4], [-40, 10.8]]), 1.1, { profile: (t) => (1 - t) ** 1.2, min: 0.02, r }));
  out += solid(poly(cuff, true), PAPER);
  out += solid(edge([...cuff, cuff[0]], 0.32, 0.85, r, { inside: inPoly(cuff) }));
  // The closing the fingers were meant to make, over the top stone and down to the thumb.
  out += lines(curve(PS([[2.2, -11.6], [1.2, -14.2], [-2.2, -15.6], [-5.4, -15.4], [-7.6, -14]])), 0.42, LAC, ' stroke-dasharray="0.05 1.15"');
  out += `<text x="${n2(at.x - 8)}" y="${n2(at.y + 20)}" text-anchor="middle" ${ITALIC} font-size="5.8" fill="${LAC}">Fig. 2.</text>`;
  return out;
}
