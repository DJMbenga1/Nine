import { INK, STONE_INK } from '../palette';
import { jit, type Pt, type Rand } from '../rough';
import { EVEN, TAPER, dots, fill, inPoly, lines, n1, n2, noise2, pen, poly, poly1, pt, resample, ribbon, rowsBetween, smooth, solid, spline, stipple, toneLines, toneRows } from '../ink';
import { bird, posed, sub } from '../motifs';
import { IMG, IMG_B, IMG_R, type PlateDef } from './frame';

/**
 * The Unison. A valley drawn from a height, as a demonstration. Three springs rise in three places,
 * each at the foot of a marker stone painted with its colour: one in a wood, one among rocks, one in
 * a meadow. Their streams come down by three different ways into a cistern, which is the board built
 * in stone and sunk in three steps, and the water leaves it by the fourth side in a single stream,
 * gray, to a mill. Every other water in the valley wanders. That one runs as if it had been ruled.
 * A practitioner on a knoll, with a music stand, is conducting the springs, and getting one note.
 */

const PAPER = INK.bone;
const HORIZON = 50;
/** Toward the light, on the ground: from the far left. */
const LIGHT = { x: -0.62, y: -0.78 };

/* ───────────── the lie of the land ───────────── */

/** Hills as bumps on the ground plane: [x, depth, half-width, half-depth, height]. */
const BUMPS: readonly (readonly [number, number, number, number, number])[] = [
  [24, 98, 30, 18, 15], // the wooded hill
  [63, 78, 15, 11, 15], // the crag
  [42, 69, 22, 9, 6], // its shoulder
  [172, 98, 30, 15, 13], // the meadow hill
  [118, 66, 42, 8, 4], // a long low rise behind
  [40, 209, 30, 8, 5], // the knoll in front
  [34, 53, 22, 3, 5], [88, 52, 24, 3, 3.5], [140, 53, 26, 3, 5.5], [184, 52, 14, 3, 3], // the far range
];
const ROUGH = noise2(17, 2.6);
/** The ground's height at a point of the map: the bumps, and broken rock on the crag. */
function lift(x: number, yb: number): number {
  let h = 0;
  for (const [cx, cy, rx, ry, hh] of BUMPS) {
    const dx = (x - cx) / rx;
    const dy = (yb - cy) / ry;
    const d = dx * dx + dy * dy;
    if (d < 9) h += hh * Math.exp(-d);
  }
  const rocky = Math.exp(-(((x - 63) / 13) ** 2 + ((yb - 81) / 10) ** 2));
  return h + rocky * (ROUGH(x, yb) - 0.5) * 2.4;
}
/** A point of the map, as it stands on the plate. */
const lifted = (x: number, yb: number) => pt(x, yb - lift(x, yb));

/* ───────────── the cistern: the board, sunk in three steps ───────────── */

const CIS = pt(69, 121);
const CS = 21;
const PHI = (-23 * Math.PI) / 180;
const CO = Math.cos(PHI);
const SI = Math.sin(PHI);
const FORE = 0.45;
const RISE = 0.9;
/** A point of the cistern's own plan (u across, v toward the viewer, z up), on the plate. */
const C = (u: number, v: number, z = 0) => pt(CIS.x + u * CO - v * SI, CIS.y + (u * SI + v * CO) * FORE - z * RISE);
const RINGS = [CS, (CS * 2) / 3, CS / 3] as const;
const STEP = 2.6;
const LEVEL = [0, -STEP, -2 * STEP, -2.6 * STEP] as const;
const KERB = 2.4;
const WC = 3.2; // the width of a channel
const square = (s: number, z: number) => [C(-s, -s, z), C(s, -s, z), C(s, s, z), C(-s, s, z)];

/* ───────────── the ruled stream and the mill ───────────── */

/** Along the stream (a, from the cistern's mouth) and across it (b, toward its far bank). */
const M = (a: number, b: number, z = 0) => C(b, CS + KERB + a, z);
const DW = 3.1; // half its width
const RUN = 232;
const A0 = 96;
const A1 = 142;
const B0 = 6;
const B1 = 38;
const WALL = 22;
const ROOF = 15;
const WHEEL = { a: 113, b: 0.4, z: 10.5, r: 14 };
/** Where along the stream the boulder was. */
const SPLIT = 52;

/* ───────────── the three streams that wander ───────────── */

/** The point of the map that stands at `p` on the plate: `lifted` undone, near enough. */
function unlift(p: Pt): Pt {
  let y = p.y;
  for (let i = 0; i < 6; i++) y = p.y + lift(p.x, y);
  return pt(p.x, y);
}
/** On the axis of the channel through side (u, v) of the kerb: `k` out from its mouth (inside if negative). */
const mouth = (u: number, v: number, k: number) => unlift(C(u * (CS + KERB + k), v * (CS + KERB + k)));

const WOOD_RUN = [pt(23, 87), pt(26.5, 93), pt(21, 99.5), pt(27.5, 106), pt(35, 111), pt(39.5, 119), mouth(-1, 0, 3.4), mouth(-1, 0, -2.5)];
const ROCK_RUN = [pt(63, 86), pt(66.5, 91), pt(60.5, 95.5), pt(65.5, 100.5), pt(59.5, 105.5), mouth(0, -1, 3.2), mouth(0, -1, -2.5)];
const MEADOW_RUN = [pt(170, 96), pt(163, 101), pt(155, 97.5), pt(147, 102), pt(141.5, 108.5), pt(131, 105.5), pt(122, 111), pt(111, 108.5), pt(101, 114), mouth(1, 0, 3.4), mouth(1, 0, -2.5)];

interface Brook { mid: Pt[]; left: Pt[]; right: Pt[]; inside: (x: number, y: number) => boolean; wide: (x: number, y: number) => boolean }

/** A wandering stream from its spring to the kerb, widening as it goes and narrowing to `wEnd` to fit its channel. */
function brook(run: Pt[], w0: number, w1: number, wEnd: number, seed: number): Brook {
  const m = resample(spline(run, 6), 34);
  const wob = noise2(seed, 5);
  const left: Pt[] = [];
  const right: Pt[] = [];
  const mid: Pt[] = [];
  const l2: Pt[] = [];
  const r2: Pt[] = [];
  const step = Math.hypot(m[1].x - m[0].x, m[1].y - m[0].y);
  m.forEach((p, i) => {
    const a = m[Math.max(0, i - 1)];
    const b = m[Math.min(m.length - 1, i + 1)];
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const nx = -(b.y - a.y) / len;
    const ny = (b.x - a.x) / len;
    const t = i / (m.length - 1);
    const pinch = 1 - smooth(2.5, 9, (m.length - 1 - i) * step);
    const w = ((w0 + (w1 - w0) * t) * (0.75 + 0.5 * wob(p.x, p.y)) * (1 - pinch) + wEnd * pinch) / 2;
    left.push(lifted(p.x + nx * w, p.y + ny * w));
    right.push(lifted(p.x - nx * w, p.y - ny * w));
    l2.push(lifted(p.x + nx * (w + 1.1), p.y + ny * (w + 1.1)));
    r2.push(lifted(p.x - nx * (w + 1.1), p.y - ny * (w + 1.1)));
    mid.push(lifted(p.x, p.y));
  });
  return { mid, left, right, inside: inPoly([...left, ...[...right].reverse()]), wide: inPoly([...l2, ...[...r2].reverse()]) };
}

// A channel through the left or right kerb shows foreshortened, narrower than one through the far side.
const WOOD = brook(WOOD_RUN, 1.7, 3.1, 1.75, 3);
const ROCKS = brook(ROCK_RUN, 1.4, 2.6, 2.6, 5);
const MEADOW = brook(MEADOW_RUN, 1.6, 3.3, 1.75, 7);
const BROOKS = [WOOD, ROCKS, MEADOW];

/** Trees of the wood, on the map: x, depth, height, and 1 for a cypress. */
const TREES: readonly (readonly [number, number, number, number?])[] = [
  [16, 83, 9], [9, 87, 10], [31, 87, 9.5], [14.5, 92.5, 10], [36.5, 93, 10], [3, 94, 11], [40.5, 92, 13, 1], [17.6, 98.5, 14, 1],
  [8.5, 99, 11.5], [42, 99, 10], [31, 99.5, 9.5], [15, 104.5, 12], [36.5, 104, 9.5], [46.5, 106, 9.5], [4, 106.5, 12.5],
  [42.5, 110.5, 9], [21, 112, 11.5], [11, 113.5, 13], [50.5, 113, 9], [28, 117.5, 12], [2, 119, 13], [48.5, 119.5, 9], [19, 121.5, 12.5], [36, 122.5, 11],
];
/** Boulders on the crag, beside the falls: x, depth, size. */
const BOULDERS: readonly (readonly [number, number, number])[] = [
  [58, 80, 4.2], [70, 84, 3.8], [57, 89, 3.4], [69.5, 93, 4.4], [56, 98.5, 3.8], [69, 103, 3.0], [54.5, 106, 3.4], [67, 108.5, 2.6], [75, 96, 2.6], [51, 94, 2.4], [62.5, 76, 3.2],
];
/** The springs, each at the foot of its stone, and the stone's colour. */
const SPRINGS = [
  { at: WOOD_RUN[0], ink: STONE_INK.red },
  { at: ROCK_RUN[0], ink: STONE_INK.blue },
  { at: MEADOW_RUN[0], ink: STONE_INK.green },
] as const;

/* ───────────── small tools ───────────── */

const CUTS = [0.12, 0.17, 0.23, 0.3, 0.38, 0.47, 0.57, 0.68, 0.8, 0.94, 1.1, 1.3] as const;

/** Runs of toned line sorted by depth of cut, one path a depth (as `toneRows` prints them). */
class Graver {
  private paths: string[];
  private cls = -1;
  private run: Pt[] = [];
  constructor(private readonly min = 0.12, private readonly floor = 0.05, private readonly tol = 0.16, private readonly cuts: readonly number[] = CUTS) {
    this.paths = cuts.map(() => '');
  }
  to(x: number, y: number, w: number, v: number): void {
    if (v < this.floor || w < this.min * 0.6) { this.lift(); return; }
    const ww = Math.max(this.min, w);
    const cuts = this.cuts;
    let c = 0;
    while (c < cuts.length - 1 && (cuts[c] + cuts[c + 1]) / 2 < ww) c++;
    if (c !== this.cls) {
      const last = this.run[this.run.length - 1];
      this.flush();
      if (last) this.run.push(last);
      this.cls = c;
    }
    this.run.push(pt(x, y));
  }
  lift(): void { this.flush(); this.cls = -1; }
  private flush(): void {
    if (this.cls >= 0 && this.run.length > 1) this.paths[this.cls] += poly1(simplify(this.run, this.tol));
    this.run = [];
  }
  print(): string {
    this.lift();
    const body = this.paths.map((d, c) => (d ? `<path d="${d}" stroke-width="${this.cuts[c]}"/>` : '')).join('');
    return body ? `<g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">${body}</g>` : '';
  }
}

/** Drop points lying within `tol` of the line between their neighbours. */
function simplify(pts: Pt[], tol: number): Pt[] {
  if (pts.length <= 2) return pts;
  const out: Pt[] = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) {
    const a = out[out.length - 1];
    const b = pts[i + 1];
    const p = pts[i];
    const vx = b.x - a.x;
    const vy = b.y - a.y;
    const len = Math.hypot(vx, vy) || 1;
    if (Math.abs((p.x - a.x) * vy - (p.y - a.y) * vx) / len > tol) out.push(p);
  }
  out.push(pts[pts.length - 1]);
  return out;
}

/** The convex hull of some points, for the outline of a solid thing. */
function hull(points: Pt[]): Pt[] {
  const p = [...points].sort((a, b) => a.x - b.x || a.y - b.y);
  const cross = (o: Pt, a: Pt, b: Pt) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
  const lower: Pt[] = [];
  for (const q of p) { while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], q) <= 0) lower.pop(); lower.push(q); }
  const upper: Pt[] = [];
  for (const q of [...p].reverse()) { while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], q) <= 0) upper.pop(); upper.push(q); }
  return [...lower.slice(0, -1), ...upper.slice(0, -1)];
}

const boxOf = (pts: Pt[], pad = 1): [number, number, number, number] => {
  const xs = pts.map((p) => p.x);
  const ys = pts.map((p) => p.y);
  const x0 = Math.min(...xs) - pad;
  const y0 = Math.min(...ys) - pad;
  return [x0, y0, Math.max(...xs) + pad - x0, Math.max(...ys) + pad - y0];
};

/** Tone a closed shape with parallel lines: `v` may be a number or vary over the shape. */
function shade(shape: Pt[], angle: number, gap: number, v: number | ((x: number, y: number) => number), r: Rand, wave = 0.1): string {
  const inside = inPoly(shape);
  return toneLines(boxOf(shape), angle, gap, (x, y) => (inside(x, y) ? (typeof v === 'number' ? v : v(x, y)) : 0), { r, wave });
}

/** A closed outline cut heavy on the side turned from the light (lower right) and fine toward it. */
function cut(shape: Pt[], width: number, r: Rand): string {
  let cx = 0;
  let cy = 0;
  for (const p of shape) { cx += p.x; cy += p.y; }
  cx /= shape.length;
  cy /= shape.length;
  const ring = [...shape, shape[0]];
  const ws = ring.map((p) => {
    const ox = p.x - cx;
    const oy = p.y - cy;
    const len = Math.hypot(ox, oy) || 1;
    const away = -(ox * LIGHT.x + oy * LIGHT.y) / len;
    return width * (0.35 + 0.65 * smooth(-0.5, 0.8, away)) * (0.9 + r() * 0.2);
  });
  return ribbon(ring, ws);
}

/** The part of a polygon on the far side of a line: where nx·x + ny·y ≥ c. */
function clipHalf(pts: Pt[], nx: number, ny: number, c: number): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    const da = nx * a.x + ny * a.y - c;
    const db = nx * b.x + ny * b.y - c;
    if (da >= 0) out.push(a);
    if ((da >= 0) !== (db >= 0)) {
      const t = da / (da - db);
      out.push(pt(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t));
    }
  }
  return out;
}

/** A tuft of grass as plain strokes, to be gathered into one path: a few blades fanning from a root. */
function grass(x: number, y: number, size: number, r: Rand): string {
  let d = '';
  const blades = 3 + Math.floor(r() * 3);
  for (let i = 0; i < blades; i++) {
    const a = ((-90 + (i - (blades - 1) / 2) * (20 + r() * 12)) * Math.PI) / 180;
    const len = size * (0.55 + r() * 0.5);
    const tx = Math.cos(a) * len;
    const ty = Math.sin(a) * len;
    d += `M${n2(x + jit(r) * 0.3)} ${n2(y)}q${n2(tx * 0.35)} ${n2(ty * 0.6)} ${n2(tx)} ${n2(ty)}`;
  }
  return d;
}

/** Path data at one decimal: past what the eye can find at this size, and a third of the page. */
const tight = (markup: string) => markup.replace(/ d="([^"]*)"/g, (_, d: string) => ` d="${d.replace(/(h)?(-?\d*\.\d+)/g, (m, h: string | undefined) => (h ? m : n1(Number(m))))}"`);

/* ───────────── the mill, as solid geometry ───────────── */

const MILL_PTS = [
  M(A0, B0, 0), M(A1, B0, 0), M(A1, B1, 0), M(A0, B1, 0),
  M(A0 - 1.5, B0 - 1.6, WALL), M(A1 + 1.5, B0 - 1.6, WALL), M(A1 + 1.5, B1 + 1.6, WALL), M(A0 - 1.5, B1 + 1.6, WALL),
  M(A0 - 1.5, (B0 + B1) / 2, WALL + ROOF), M(A1 + 1.5, (B0 + B1) / 2, WALL + ROOF),
];
const MILL_HULL = hull(MILL_PTS);
const inMill = inPoly(MILL_HULL);
/** Where the mill's shadow lies on the ground: away from the light, long. */
const fall = (p: Pt, z: number) => pt(p.x + 0.8 * z, p.y + 0.42 * z + z * RISE);
const MILL_SHADOW = hull([
  M(A0, B0, 0), M(A1, B0, 0), M(A1, B1, 0), M(A0, B1, 0),
  fall(M(A1 + 1.5, B0 - 1.6, WALL), WALL), fall(M(A1 + 1.5, B1 + 1.6, WALL), WALL), fall(M(A0 - 1.5, B1 + 1.6, WALL), WALL),
  fall(M(A1 + 1.5, (B0 + B1) / 2, WALL + ROOF), WALL + ROOF), fall(M(A0 - 1.5, (B0 + B1) / 2, WALL + ROOF), WALL + ROOF),
]);
const inMillShadow = inPoly(MILL_SHADOW);

const inD = inPoly([M(-1, -DW - 1.2), M(RUN, -DW - 1.2), M(RUN, DW + 1.2), M(-1, DW + 1.2)]);
const CIS_OUT = square(CS + KERB + 1.2, 0);
const inCistern = inPoly(CIS_OUT);
/** The wood's floor: dark between the trees. */
const WOOD_FLOOR = [lifted(-2, 85), lifted(10, 82.5), lifted(20, 82), lifted(30, 85), lifted(38, 90), lifted(44, 98), lifted(48.5, 108), lifted(49.5, 118), lifted(42, 123.5), lifted(26, 124.5), lifted(8, 123.5), lifted(-2, 122.5)];
const inWood = inPoly(WOOD_FLOOR);

/** The knoll the practitioner stands on, and where on it. */
const WHO = lifted(36, 207);

export const plate: PlateDef | null = {
  accent: 'ash',
  note: { x: IMG_R - 3, y: IMG_B + 14, anchor: 'end', rotate: 1.2 },
  draftNote: 'They agree now. On gray.',
  over(_r: Rand, accent: string) {
    // The stream goes on past the edge of the picture, as a ruled line goes on, and gives out.
    const y0 = IMG_B;
    const at = (b: number, y: number) => {
      const p = M(0, b);
      const q = M(1, b);
      const t = (y - p.y) / (q.y - p.y);
      return pt(p.x + (q.x - p.x) * t, p.y + (q.y - p.y) * t);
    };
    // The ruling pen runs dry: each bank breaks into shorter strokes, each fainter than the last, and
    // the wash goes on in three flat strokes, each stopping sooner than the one before.
    let wash = '';
    for (const reach of [8.5, 5.6, 2.9]) wash += `<path d="${poly([at(-DW - 0.3, y0 + 0.45), at(-DW - 0.3, y0 + reach), at(DW + 0.2, y0 + reach), at(DW + 0.2, y0 + 0.45)], true)}" fill="${accent}" opacity="0.17"/>`;
    let banks = '';
    for (const [a, b, o] of [[0.5, 3.4, 0.9], [4, 5.9, 0.6], [6.5, 7.6, 0.36], [8.1, 8.5, 0.2]] as const) {
      const d = [-DW, DW].map((side) => {
        const p = at(side, y0 + a);
        const q = at(side, y0 + b);
        return `M${n2(p.x)} ${n2(p.y)}L${n2(q.x)} ${n2(q.y)}`;
      }).join('');
      banks += `<path d="${d}" stroke="${INK.lacquer}" stroke-width="0.55" fill="none" opacity="${o}"/>`;
    }
    return wash + banks;
  },
  draw(r: Rand, accent: string) {
    let out = '';

    // ── The colour first, under the ink: the ruled stream, gray.
    out += `<path d="${poly([M(-0.8, -DW - 0.3), M(RUN, -DW - 0.3), M(RUN, DW + 0.2), M(-0.8, DW + 0.2)], true)}" fill="${accent}" opacity="0.55"/>`;

    // ── The land, in level lines lifted over the hills, the near ground hiding what is behind it, so
    // the valley reads as a section through itself: shaded on the slopes turned from the light, paler
    // with distance, nearly bare on the flat.
    const mottle = noise2(29, 15);
    const groundTone = (x: number, sy: number, yb: number) => {
      if (BROOKS.some((b) => b.wide(x, sy)) || inD(x, sy) || inCistern(x, sy) || inMill(x, sy)) return 0;
      const gx = (lift(x + 1, yb) - lift(x - 1, yb)) / 2;
      const gy = (lift(x, yb + 1) - lift(x, yb - 1)) / 2;
      const turned = gx * LIGHT.x + gy * LIGHT.y;
      const near = smooth(HORIZON - 2, HORIZON + 50, yb);
      if (inMillShadow(x, sy) || inWood(x, sy)) return 0;
      let v = 0.035 + 0.075 * near + 0.17 * smooth(194, IMG_B, yb) + Math.max(0, turned) * (0.25 + 0.65 * near) - Math.max(0, -turned) * 0.15;
      const m = mottle(x, yb);
      v *= 0.32 + 1.35 * m * m;
      return v;
    };
    const xs: number[] = [];
    for (let x = IMG.x - 1; x <= IMG_R + 1; x += 1) xs.push(x);
    const top = xs.map(() => Infinity);
    const prev = xs.map(() => IMG_B + 6);
    const rows = rowsBetween(HORIZON, IMG_B + 3, 1.1, 3.0, sub(r), 1.15);
    const land = new Graver(0.14, 0.06, 0.24, [0.15, 0.24, 0.36, 0.52, 0.72, 0.95]);
    for (let k = rows.length - 1; k >= 0; k--) {
      const yb = rows[k];
      const ph = r() * 6.28;
      const kk = 0.04 + r() * 0.04;
      const gap = (rows[k + 1] ?? yb + 2.9) - yb;
      for (let i = 0; i < xs.length; i++) {
        const x = xs[i];
        const sy = yb - lift(x, yb) + Math.sin(ph + x * kk) * gap * 0.09;
        const screenGap = Math.max(gap * 0.8, Math.min(3.2, prev[i] - sy));
        prev[i] = sy;
        if (sy > top[i] - 0.3) { land.lift(); continue; }
        top[i] = sy;
        const v = Math.max(0, Math.min(1, groundTone(x, sy, yb)));
        land.to(x, sy, Math.min(0.95, screenGap * 0.7) * v, v);
      }
      land.lift();
    }
    const skyline = (x: number) => top[Math.max(0, Math.min(xs.length - 1, Math.round(x - xs[0])))];

    // ── The sky, a narrow band of level lines, paling to bare paper above the far hills.
    const skyTone = (x: number, y: number) => (y > skyline(x) - 0.9 ? 0 : 0.1 + 0.52 * (1 - smooth(IMG.y, HORIZON - 2, y)));
    out += toneRows(rowsBetween(IMG.y + 0.8, HORIZON + 2, 1.2, 2.0, sub(r)), IMG.x - 1, IMG_R + 1, skyTone, { r: sub(r), step: 0.9, min: 0.13 });
    out += land.print();
    // The floor of the wood, dark between the trunks, the stream kept clear through it.
    const woodBox = boxOf(WOOD_FLOOR, 0);
    out += toneLines(woodBox, 74, 0.62, (x, y) => (inWood(x, y) && !WOOD.wide(x, y) ? 0.62 + 0.25 * smooth(woodBox[1] + 10, woodBox[1] + woodBox[3], y) : 0), { r: sub(r), wave: 0.1 });
    // The mill's shadow on the grass, in close level lines.
    out += toneRows(rowsBetween(Math.min(...MILL_SHADOW.map((p) => p.y)), IMG_B + 1, 0.85, 1.05), IMG.x, IMG_R + 1, (x, y) => (inMillShadow(x, y) && !inMill(x, y) && !inD(x, y) ? 0.58 - 0.18 * smooth(150, IMG_R, x) : 0), { r: sub(r), step: 0.8, wave: 0.05 });
    for (const [bx, by, s, a, f] of [[112, 27, 2.0, -6, 0.6], [119, 24, 1.6, 4, 0.3], [126, 28, 1.8, -2, 0.7]] as const) out += bird(bx, by, s, sub(r), a, f);

    // ── The three streams, each its own way down.
    for (const b of BROOKS) out += water(b, sub(r));

    // ── The crag's boulders, back to front.
    for (const [x, yb, s] of [...BOULDERS].sort((a, b) => a[1] - b[1])) out += boulder(lifted(x, yb), s, sub(r));

    // ── The wood, back to front, each crown papered and shaded from the lower right.
    for (const [x, yb, h, kind] of [...TREES].sort((a, b) => a[1] - b[1])) out += kind ? cypress(lifted(x, yb), h, sub(r)) : tree(lifted(x, yb), h, sub(r));

    // ── The springs: a painted stone at each, and the water rising at its foot.
    for (const s of SPRINGS) out += spring(lifted(s.at.x, s.at.y - 1.4), s.ink, sub(r));
    // Lettered, as a demonstration is.
    SPRINGS.forEach((s, i) => {
      const p = lifted(s.at.x, s.at.y - 1.4);
      const [dx, dy] = [[-1.5, -8.6], [3.4, -5.6], [-6.2, -4.6]][i];
      out += `<text x="${n2(p.x + dx)}" y="${n2(p.y + dy)}" font-family="IM Fell English, serif" font-style="italic" font-size="4.6" fill="${INK.lacquer}">${'ABC'[i]}</text>`;
    });

    // ── The cistern.
    out += cistern(sub(r), accent);

    // ── The ruled stream: two straight banks, straight water, nothing bends it.
    out += ruled(sub(r));

    // ── The mill on its far bank, its wheel in the stream.
    out += mill(sub(r));

    // ── The meadow: tufts, and a few sheep who have no opinion.
    let blades = '';
    for (const [x, yb, s] of [[160, 109, 2.0], [132, 119, 2.2], [176, 113, 2.6], [100, 138, 2.6], [90, 158, 3.0], [118, 128, 2.2]] as const) {
      const p = lifted(x, yb);
      blades += grass(p.x, p.y, s, r);
    }
    for (const [x, y, s] of [[20, 214, 5], [70, 216, 4.4], [118, 217, 4.6], [180, 214, 5.4], [26, 197, 3.2], [96, 206, 3.6]] as const) blades += grass(x, y, s, r);
    for (const [a, side, s] of [[24, -1, 2.3], [52, 1, 2.6], [80, -1, 2.9], [156, -1, 3.4], [196, 1, 4.0], [210, -1, 4.4]] as const) {
      const p = M(a, side * (DW + 1.5));
      blades += grass(p.x, p.y, s, r);
    }
    out += lines(blades, 0.42);
    // Three pollard willows along the meadow stream, which is allowed to wander.
    for (const [x, yb, h] of [[152, 93, 7], [127, 102, 6.5], [106, 106.5, 6]] as const) out += tree(lifted(x, yb), h, sub(r), true);
    for (const [x, yb, f] of [[146, 114, -1], [153, 119, 1], [137, 98, 1]] as const) out += sheep(lifted(x, yb), f);

    // ── The practitioner on the knoll, conducting, a stand before them with the score on it.
    out += conductor(sub(r));

    // ── The near grass.
    out += dots(stipple(54, 210, 10, 2.2, 18, sub(r), 1.1), 0.3);
    return tight(out);
  },
};

/* ───────────── the pieces ───────────── */

/** A wandering stream: its banks, heavier on the side the light comes from, and a few glints. */
function water(b: Brook, r: Rand): string {
  const bank = (pts: Pt[], sign: 1 | -1) => {
    const ws = pts.map((p, i) => {
      const a = pts[Math.max(0, i - 1)];
      const c = pts[Math.min(pts.length - 1, i + 1)];
      const len = Math.hypot(c.x - a.x, c.y - a.y) || 1;
      const toward = ((-(c.y - a.y) / len) * LIGHT.x + ((c.x - a.x) / len) * LIGHT.y) * sign;
      return 0.24 + 0.42 * smooth(-0.3, 0.8, toward);
    });
    return ribbon(pts, ws);
  };
  let out = solid(bank(b.left, 1) + bank(b.right, -1));
  let glint = '';
  for (let i = 2; i < b.mid.length - 4; i += 2) {
    const p = b.mid[i];
    if (r() < 0.25) continue;
    const room = Math.hypot(b.left[i].x - b.right[i].x, b.left[i].y - b.right[i].y);
    const w = Math.min(0.8 + r() * 1.1, room * 0.55);
    glint += `M${n2(p.x - w / 2)} ${n2(p.y + jit(r) * 0.3)}h${n2(w)}`;
  }
  return out + lines(glint, 0.25);
}

/** One tree of the wood: a scalloped crown, papered, shaded toward the lower right, on a short trunk. */
function tree(base: Pt, h: number, r: Rand, pollard = false): string {
  const rad = h * (pollard ? 0.42 : 0.45);
  const cx = base.x + jit(r) * 0.4;
  const cy = base.y - h + rad;
  const lumps = 6 + Math.floor(r() * 3);
  const ph = r() * 6.28;
  const crown: Pt[] = [];
  for (let i = 0; i < 13; i++) {
    const a = (i / 13) * Math.PI * 2;
    const k = 0.84 + 0.16 * Math.abs(Math.sin((a * lumps) / 2 + ph)) ** 0.5 + jit(r) * 0.03;
    crown.push(pt(cx + Math.cos(a) * rad * k, cy + Math.sin(a) * rad * k * 0.92));
  }
  const smoothCrown = spline([...crown, crown[0], crown[1]], 2).slice(0, -2);
  const trunk = `M${n2(base.x)} ${n2(base.y)}L${n2(base.x + jit(r) * 0.3)} ${n2(cy + rad * 0.5)}`;
  let out = lines(trunk, Math.max(0.7, h * (pollard ? 0.16 : 0.08)));
  out += `<path d="${poly(smoothCrown, true)}" fill="${PAPER}" stroke="${INK.lacquer}" stroke-width="${n2(Math.max(0.35, h * 0.04))}"/>`;
  // The side away from the light in solid shadow, and a band of hatching where it turns.
  const k = -LIGHT.x * cx - LIGHT.y * cy;
  out += solid(poly(clipHalf(smoothCrown, -LIGHT.x, -LIGHT.y, k + rad * 0.46), true));
  const inside = inPoly(smoothCrown);
  const band = (lo: number, hi: number) => (x: number, y: number) => { const t = (-LIGHT.x * x - LIGHT.y * y - k) / rad; return t > lo && t < hi; };
  out += lines(fill(inside, boxOf(smoothCrown, 0), 58, 0.75, { r, keep: band(-0.55, 0.5) }), 0.28) + lines(fill(inside, boxOf(smoothCrown, 0), 58, 0.75, { r, keep: band(0.05, 0.5) }), 0.5);
  return out;
}

/** A cypress: a dark flame, its lit edge on the left. */
function cypress(base: Pt, h: number, r: Rand): string {
  const w = h * 0.2;
  const left: Pt[] = [];
  const right: Pt[] = [];
  for (let i = 0; i <= 8; i++) {
    const t = i / 8;
    const half = w * 0.5 * Math.sin(Math.PI * (0.06 + t * 0.94)) ** 0.75 * (t < 0.15 ? t / 0.15 : 1) * (0.9 + r() * 0.2);
    const y = base.y - h * (1 - t);
    left.push(pt(base.x - half, y));
    right.push(pt(base.x + half, y));
  }
  const shape = [...left, ...right.reverse()];
  let out = `<path d="${poly(shape, true)}" fill="${PAPER}" stroke="${INK.lacquer}" stroke-width="0.4"/>`;
  out += solid(poly(clipHalf(shape, 1, 0.08, base.x - w * 0.12 + 0.08 * (base.y - h * 0.5)), true));
  out += lines(fill(inPoly(shape), boxOf(shape, 0), 70, 0.7, { r, keep: (x) => x < base.x - w * 0.05 && x > base.x - w * 0.32 }), 0.3);
  return out;
}

/** A boulder: a lit top, a shadowed flank to the lower right cut solid, and its shadow on the ground. */
function boulder(at: Pt, s: number, r: Rand): string {
  const pts: Pt[] = [];
  const n = 6 + Math.floor(r() * 2);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + jit(r) * 0.25;
    const k = 0.75 + r() * 0.35;
    pts.push(pt(at.x + Math.cos(a) * s * k, at.y - s * 0.35 + Math.sin(a) * s * 0.62 * k * (Math.sin(a) > 0 ? 0.6 : 1)));
  }
  let out = toneRows(rowsBetween(at.y - 0.2, at.y + s * 0.45, 0.65, 0.65), at.x - s * 0.2, at.x + s * 1.8, (x, y) => {
    const dx = (x - at.x - s * 0.7) / (s * 1.05);
    const dy = (y - at.y - s * 0.12) / (s * 0.35);
    return dx * dx + dy * dy < 1 ? 0.75 : 0;
  }, { r, step: 0.5, wave: 0.03 });
  out += solid(poly(pts, true), PAPER);
  // The flank turned from the light, cut solid; the lit top keeps one or two hairlines.
  const cx = at.x + s * 0.05;
  const cy = at.y - s * 0.42;
  out += solid(poly(clipHalf(pts, -LIGHT.x, -LIGHT.y, -LIGHT.x * cx - LIGHT.y * cy - s * 0.12), true));
  out += lines(`M${n2(at.x - s * 0.55)} ${n2(at.y - s * 0.5)}l${n2(s * 0.45)} ${n2(-s * 0.2)}`, 0.22);
  out += solid(cut(pts, Math.max(0.5, s * 0.16), r));
  return out;
}

/** A spring: the painted stone that marks it, and the water welling at its foot. */
function spring(at: Pt, color: string, r: Rand): string {
  const w = 2.4;
  const h = 3.4;
  const x = at.x;
  const y = at.y;
  // The pool the water rises in, and a short squared post beside it with the stone set on top.
  let out = `<ellipse cx="${n2(x + 0.6)}" cy="${n2(y + 1)}" rx="2.5" ry="1" fill="${PAPER}" stroke="${INK.lacquer}" stroke-width="0.4"/>`;
  out += lines(`M${n2(x - 0.4)} ${n2(y + 1.1)}h1.4`, 0.25);
  const post = [pt(x - w / 2, y), pt(x - w / 2, y - h), pt(x + w / 2, y - h), pt(x + w / 2, y)];
  out += solid(poly(post, true), PAPER);
  out += solid(poly([pt(x + w * 0.1, y), pt(x + w * 0.1, y - h), pt(x + w / 2, y - h), pt(x + w / 2, y)], true));
  out += lines(poly([...post, post[0]]) + `M${n2(x - w / 2 - 0.3)} ${n2(y - h)}h${n2(w + 0.6)}`, 0.4);
  out += `<circle cx="${n2(x)}" cy="${n2(y - h - 1.25)}" r="1.45" fill="${color}" stroke="${INK.lacquer}" stroke-width="0.4"/>`;
  out += `<circle cx="${n2(x - 0.5)}" cy="${n2(y - h - 1.75)}" r="0.35" fill="${PAPER}" opacity="0.8"/>`;
  void r;
  return out;
}

/** The cistern: three square steps down to a square pool, a channel at the middle of every side. */
function cistern(r: Rand, accent: string): string {
  let out = solid(poly(square(CS + KERB, 0), true), PAPER);
  const [s0, s1, s2] = RINGS;
  const [, z1, z2, zw] = LEVEL;
  const halfW = WC / 2;
  /** The plan of a point on the plate at height z: [u, v]. */
  const plan = (x: number, y: number, z: number) => {
    const U = x - CIS.x;
    const V = (y - CIS.y + z * RISE) / FORE;
    return [U * CO + V * SI, -U * SI + V * CO] as const;
  };
  const seg = (a: Pt, b: Pt) => `M${n2(a.x)} ${n2(a.y)}L${n2(b.x)} ${n2(b.y)}`;

  // The pool, deepest: the gray gathers here first. Level lines, darkest under the far and left walls.
  const pool = square(s2, zw);
  out += solid(poly(pool, true), PAPER);
  out += `<path d="${poly(square(s2, zw), true)}" fill="${accent}" opacity="0.38"/>`;
  out += shade(pool, 0, 0.6, (x, y) => {
    const [u, v] = plan(x, y, zw);
    return Math.min(u, v) < -s2 + 2.2 ? 0.75 : 0.32;
  }, r, 0.05);

  // A riser: the far face in shadow, the right face lit; white water where a channel falls over it.
  const riser = (s: number, zt: number, zb: number) => {
    let o = '';
    for (const far of [true, false]) {
      const q = far ? [C(-s, -s, zt), C(s, -s, zt), C(s, -s, zb), C(-s, -s, zb)] : [C(s, -s, zt), C(s, s, zt), C(s, s, zb), C(s, -s, zb)];
      o += solid(poly(q, true), PAPER);
      o += shade(q, 90, 0.5, (x, y) => {
        const [u, v] = plan(x, y, (zt + zb) / 2);
        if (far ? Math.abs(u) < halfW : Math.abs(v) < halfW) return 0;
        return far ? 0.85 : 0.2;
      }, r, 0.02);
      // The fall: three hairlines down the face, and its foot.
      let d = '';
      for (const k of [-0.5, 0, 0.5]) d += far ? seg(C(k * halfW, -s, zt), C(k * halfW * 1.05, -s, zb)) : seg(C(s, k * halfW, zt), C(s, k * halfW * 1.05, zb));
      o += lines(d, 0.2);
    }
    return o;
  };

  // A tread: pale stone, a narrow shadow along its far edge, the channels' walls and the water in them.
  const tread = (a: number, b: number, z: number) => {
    const outer = inPoly(square(a, z));
    const inner = inPoly(square(b, z));
    let o = `<path d="${poly(square(a, z), true)}${poly(square(b, z), true)}" fill="${PAPER}" fill-rule="evenodd"/>`;
    o += toneLines(boxOf(square(a, z)), 0, 0.6, (x, y) => {
      if (!outer(x, y) || inner(x, y)) return 0;
      const [u, v] = plan(x, y, z);
      if (Math.abs(u) < halfW || Math.abs(v) < halfW) return 0;
      return v < -a + STEP * 0.75 || u < -a + STEP * 0.5 ? 0.6 : 0;
    }, { r, wave: 0.02 });
    let walls = '';
    let run = '';
    for (const [ou, ov] of [[0, -1], [1, 0], [0, 1], [-1, 0]] as const) {
      for (const f of [-1, 1]) {
        const off = f * halfW;
        walls += ou ? seg(C(ou * a, off, z), C(ou * b, off, z)) : seg(C(off, ov * a, z), C(off, ov * b, z));
      }
      for (const f of [-0.35, 0.35]) {
        const off = f * halfW;
        run += ou ? seg(C(ou * (a - 0.5), off, z), C(ou * (b + 0.5), off, z)) : seg(C(off, ov * (a - 0.5), z), C(off, ov * (b + 0.5), z));
      }
    }
    o += lines(walls, 0.45) + lines(run, 0.22);
    o += lines(poly(square(b, z), true), 0.6);
    return o;
  };
  const grey = (a: number, b: number, z: number) => `<path d="${poly([C(-halfW, b, z), C(halfW, b, z), C(halfW, a, z), C(-halfW, a, z)], true)}" fill="${accent}" opacity="0.45"/>`;
  out += riser(s2, z2, zw);
  out += tread(s1, s2, z2) + grey(s1, s2, z2);
  out += riser(s1, z1, z2);
  out += tread(s0, s1, z1) + grey(s0, s1, z1);
  out += riser(s0, 0, z1);

  // The kerb round the top, in blocks, cut through to the ground where the four channels pass.
  const zk = 0.9;
  const sk = s0 + KERB;
  out += `<path d="${poly(square(sk, zk), true)}${poly(square(s0, zk), true)}" fill="${PAPER}" fill-rule="evenodd"/>`;
  // Its two faces toward the viewer, the near in shadow, the left lit, each broken by its channel.
  for (const [t0, t1] of [[-sk, -halfW], [halfW, sk]] as const) {
    const nearFace = [C(t0, sk, zk), C(t1, sk, zk), C(t1, sk, 0), C(t0, sk, 0)];
    const leftFace = [C(-sk, t0, zk), C(-sk, t1, zk), C(-sk, t1, 0), C(-sk, t0, 0)];
    out += solid(poly(nearFace, true), PAPER) + solid(poly(leftFace, true), PAPER);
    out += shade(nearFace, 90, 0.45, 0.8, r, 0.02) + shade(leftFace, 90, 0.55, 0.25, r, 0.02);
  }
  let joints = '';
  for (let i = -3; i <= 3; i++) {
    if (i === 0) continue;
    const t = (i / 3.6) * s0;
    joints += seg(C(t, -s0, zk), C(t * 1.12, -sk, zk)) + seg(C(t, s0, zk), C(t * 1.12, sk, zk)) + seg(C(-s0, t, zk), C(-sk, t * 1.12, zk)) + seg(C(s0, t, zk), C(sk, t * 1.12, zk));
  }
  out += lines(joints, 0.3);
  // The four cuts: the channel's floor at ground level, water lines along it, and the one cut end of
  // a block that faces the viewer (lit across the far and near sides, in shadow across the others).
  let walls = '';
  let flow = '';
  let feet = '';
  for (const [u, v] of [[0, -1], [1, 0], [0, 1], [-1, 0]] as const) {
    const at = (t: number, s: number, z: number) => (u ? C(u * s, t, z) : C(t, v * s, z));
    const shown = u ? -halfW : halfW;
    const floor = [at(-halfW, s0, 0), at(-halfW, sk, 0), at(halfW, sk, 0), at(halfW, s0, 0)];
    out += solid(poly(floor, true), PAPER);
    if (v === 1) out += `<path d="${poly(floor, true)}" fill="${accent}" opacity="0.5"/>`;
    const end = [at(shown, s0, zk), at(shown, sk, zk), at(shown, sk, 0), at(shown, s0, 0)];
    out += u ? solid(poly(end, true), INK.lacquer) : solid(poly(end, true), PAPER);
    for (const t of [-halfW, halfW]) walls += seg(at(t, s0, zk), at(t, sk, zk));
    walls += seg(at(shown, sk, zk), at(shown, sk, 0));
    if (v === 1 || u === -1) walls += seg(at(-shown, sk, zk), at(-shown, sk, 0));
    feet += seg(at(shown, s0, 0), at(shown, sk, 0));
    if (v !== 1) for (const f of [-0.35, 0.35]) flow += seg(at(f * halfW, s0 + 0.3, 0), at(f * halfW, sk + 0.2, 0));
  }
  out += lines(walls, 0.45) + lines(feet, 0.3) + lines(flow, 0.22);
  // Its edges, open across each channel: the outer top heavy, its foot on the two faces toward us, the inner edge.
  const open = (s: number, z: number) => {
    const P = (u: number, v: number) => C(u, v, z);
    return poly([P(halfW, -s), P(s, -s), P(s, -halfW)]) + poly([P(s, halfW), P(s, s), P(halfW, s)]) + poly([P(-halfW, s), P(-s, s), P(-s, halfW)]) + poly([P(-s, -halfW), P(-s, -s), P(-halfW, -s)]);
  };
  out += lines(open(sk, zk), 0.95);
  out += lines(poly([C(sk, sk, 0), C(halfW, sk, 0)]) + poly([C(-halfW, sk, 0), C(-sk, sk, 0), C(-sk, halfW, 0)]) + poly([C(-sk, -halfW, 0), C(-sk, -sk, 0)]), 0.75);
  out += lines(open(s0, zk), 0.6);
  return out;
}

/** The ruled stream: straight banks, straight water, from the cistern's mouth off the foot of the plate. */
function ruled(r: Rand): string {
  let out = '';
  const seg = (a: Pt, b: Pt) => `M${n2(a.x)} ${n2(a.y)}L${n2(b.x)} ${n2(b.y)}`;
  // The water: lines along it, each dead straight, evenly spaced, as a map draws water.
  let d = '';
  for (const f of [-0.5, 0, 0.5]) d += seg(M(0.6, f * DW), M(RUN, f * DW));
  out += lines(d, 0.24);
  // Its banks, ruled, the same weight from end to end.
  out += lines(seg(M(0, -DW), M(RUN, -DW)), 0.62) + lines(seg(M(0, DW), M(RUN, DW)), 0.46);
  // A boulder that lay in its way, cut through as clean as a loaf; the stream did not go round.
  out += splitStone(r);
  void r;
  return out;
}

/**
 * The stone in the ruled stream's way: a low dome, sawn through along both banks. The near half shows
 * only its back; the far half shows the face where it was cut, flat and pale, standing on the bank.
 */
function splitStone(r: Rand): string {
  const a0 = SPLIT;
  const b0 = 0.6;
  const ra = 7.5;
  const rb = 8.6;
  const hz = 5.6;
  const zAt = (a: number, b: number) => hz * Math.sqrt(Math.max(0, 1 - ((a - a0) / ra) ** 2 - ((b - b0) / rb) ** 2));
  const seg = (p: Pt, q: Pt) => `M${n2(p.x)} ${n2(p.y)}L${n2(q.x)} ${n2(q.y)}`;
  let out = '';
  for (const far of [false, true]) {
    const keep = (b: number) => (far ? b >= DW : b <= -DW);
    const cutB = far ? DW : -DW;
    const pts: Pt[] = [];
    for (let k = 0; k < 28; k++) {
      const t = (k / 28) * Math.PI * 2;
      for (const [f, zf] of [[1, 0], [0.8, 0.6], [0.45, 0.9]] as const) {
        const a = a0 + Math.cos(t) * ra * f;
        const b = b0 + Math.sin(t) * rb * f;
        if (keep(b)) pts.push(M(a, b, hz * zf * (0.92 + 0.08 * Math.sin(t * 3))));
      }
    }
    const span = ra * Math.sqrt(Math.max(0, 1 - ((cutB - b0) / rb) ** 2));
    const face: Pt[] = [];
    const top: Pt[] = [];
    for (let k = 0; k <= 8; k++) {
      const a = a0 - span + (2 * span * k) / 8;
      face.push(M(a, cutB, 0));
      top.push(M(a, cutB, zAt(a, cutB)));
    }
    const shape = hull([...pts, ...face, ...top]);
    out += solid(poly(shape, true), PAPER);
    // The dome turned from the light, cut solid, with a band of hatching where it turns.
    const c = M(a0 + 1.2, b0 + 1.4, hz * 0.5);
    const k0 = -LIGHT.x * c.x - LIGHT.y * c.y;
    out += solid(poly(clipHalf(shape, -LIGHT.x, -LIGHT.y, k0 + 1.4), true));
    out += lines(fill(inPoly(shape), boxOf(shape, 0), 70, 0.6, { r, keep: (x, y) => { const v = -LIGHT.x * x - LIGHT.y * y - k0; return v > -2.2 && v < 1.4; } }), 0.28);
    if (far) {
      // The sawn face: pale, flat, with the saw's fine level marks across it.
      const cutFace = [...face, ...[...top].reverse()];
      out += solid(poly(cutFace, true), PAPER);
      let marks = '';
      for (const f of [0.3, 0.55, 0.78]) marks += seg(M(a0 - span * (1 - f * 0.5), cutB, hz * f * 0.62), M(a0 + span * (1 - f * 0.5), cutB, hz * f * 0.62));
      out += lines(marks, 0.2) + lines(poly(cutFace, true), 0.45);
    }
    out += solid(cut(shape, 0.75, r));
  }
  return out;
}

/** The mill: a long stone house on the far bank, its gable to the viewer, the wheel on its flank. */
function mill(r: Rand): string {
  let out = '';
  const bm = (B0 + B1) / 2;
  const seg = (a: Pt, b: Pt) => `M${n2(a.x)} ${n2(a.y)}L${n2(b.x)} ${n2(b.y)}`;
  out += solid(poly(MILL_HULL, true), PAPER);
  const o0 = M(0, 0);
  const o1 = M(1, 0);
  const along = (Math.atan2(o1.y - o0.y, o1.x - o0.x) * 180) / Math.PI;
  // The flank, toward the stream: lit, in coursed stone; the wheel's shadow on it.
  const flank = [M(A0, B0, 0), M(A1, B0, 0), M(A1, B0, WALL), M(A0, B0, WALL)];
  out += shade(flank, along, 1.3, 0.16, r, 0.04);
  let joints = '';
  for (let z = 3.5; z < WALL; z += 3.5) {
    for (let a = A0 + ((z * 7) % 6); a < A1 - 2; a += 6) {
      if (Math.abs(a - WHEEL.a) < WHEEL.r + 3 && z < WHEEL.z + WHEEL.r + 2) continue;
      joints += seg(M(a, B0, z), M(a, B0, z + 3.5));
    }
  }
  out += lines(joints, 0.22);
  // The wheel's shadow on the wall, thrown down and toward the viewer: a dark ring, solid.
  const ws: Pt[] = [];
  const wsIn: Pt[] = [];
  for (let a = 0; a <= 360; a += 20) {
    const rad = (a * Math.PI) / 180;
    ws.push(M(WHEEL.a + 3.5 + Math.cos(rad) * (WHEEL.r + 2.2), B0, WHEEL.z - 2 + Math.sin(rad) * (WHEEL.r + 2.2)));
    wsIn.push(M(WHEEL.a + 3.5 + Math.cos(rad) * (WHEEL.r - 2.4), B0, WHEEL.z - 2 + Math.sin(rad) * (WHEEL.r - 2.4)));
  }
  out += `<clipPath id="§unFlank"><path d="${poly(flank, true)}"/></clipPath>`;
  out += `<path d="${poly(ws, true)}${poly(wsIn, true)}" fill="${INK.lacquer}" fill-rule="evenodd" opacity="0.4" clip-path="url(#§unFlank)"/>`;
  // The gable end, to the viewer: in shadow, upright lines.
  const gable = [M(A1, B0, 0), M(A1, B1, 0), M(A1, B1, WALL), M(A1 + 1.5, bm, WALL + ROOF), M(A1, B0, WALL)];
  out += shade(gable, 90, 0.68, 0.74, r, 0.03);
  // A door in it, open and dark inside; a loft door above, with its beam and hook.
  const door = [M(A1, bm - 4, 0), M(A1, bm + 4, 0), M(A1, bm + 4, 11), M(A1, bm - 4, 11)];
  out += solid(poly(door, true));
  out += lines(seg(door[0], door[3]) + seg(door[3], door[2]) + seg(door[2], door[1]), 0.5, PAPER);
  const loft = [M(A1, bm - 2.6, WALL + 1.5), M(A1, bm + 2.6, WALL + 1.5), M(A1, bm + 2.6, WALL + 6.5), M(A1, bm - 2.6, WALL + 6.5)];
  out += solid(poly(loft, true));
  out += lines(seg(M(A1, bm, WALL + 9.5), M(A1 + 5, bm, WALL + 9.5)), 0.8);
  out += lines(seg(M(A1 + 4.6, bm, WALL + 9.3), M(A1 + 4.6, bm, WALL + 6)), 0.3);
  // Windows on the flank.
  for (const a of [A0 + 6, A1 - 7]) out += solid(poly([M(a - 2.2, B0, 12), M(a + 2.2, B0, 12), M(a + 2.2, B0, 17), M(a - 2.2, B0, 17)], true));
  // The roof: the near slope over the flank, the far slope a sliver beyond the ridge; tiles in rows.
  const nearRoof = [M(A0 - 1.5, B0 - 1.6, WALL), M(A1 + 1.5, B0 - 1.6, WALL), M(A1 + 1.5, bm, WALL + ROOF), M(A0 - 1.5, bm, WALL + ROOF)];
  const farRoof = [M(A0 - 1.5, bm, WALL + ROOF), M(A1 + 1.5, bm, WALL + ROOF), M(A1 + 1.5, B1 + 1.6, WALL), M(A0 - 1.5, B1 + 1.6, WALL)];
  out += solid(poly(nearRoof, true), PAPER) + solid(poly(farRoof, true), PAPER);
  out += shade(nearRoof, along, 0.95, 0.2, r, 0.03);
  out += shade(farRoof, along, 0.7, 0.42, r, 0.03);
  let tiles = '';
  for (let i = 1; i < 12; i++) {
    const a = A0 - 1.5 + ((A1 - A0 + 3) * i) / 12;
    tiles += seg(M(a, B0 - 1.6, WALL), M(a, bm, WALL + ROOF));
  }
  out += lines(tiles, 0.3);
  out += lines(seg(M(A0 - 1.5, bm, WALL + ROOF), M(A1 + 1.5, bm, WALL + ROOF)), 1.2);
  out += lines(poly([nearRoof[0], nearRoof[1], nearRoof[2]]) + seg(farRoof[1], farRoof[2]), 0.8);
  out += lines(poly([M(A1, B0, 0), M(A1, B1, 0), M(A1, B1, WALL)]) + poly([M(A0, B0, 0), M(A1, B0, 0), M(A1, B0, WALL)]), 0.95);

  // The wheel, in the stream: rims, spokes and paddles; its foot under the water.
  const W = WHEEL;
  const at = (rad: number, deg: number, b = W.b) => M(W.a + Math.cos((deg * Math.PI) / 180) * rad, b, W.z + Math.sin((deg * Math.PI) / 180) * rad);
  const above = (deg: number) => W.z + Math.sin((deg * Math.PI) / 180) * W.r > -1;
  const rim: Pt[] = [];
  const rimIn: Pt[] = [];
  for (let a = -40; a <= 220; a += 13) { rim.push(at(W.r, a)); rimIn.push(at(W.r - 2.2, a)); }
  out += lines(seg(M(W.a, W.b, W.z), M(W.a, B0, W.z)), 1.3);
  let spokes = '';
  for (let k = 0; k < 8; k++) {
    const deg = k * 45 + 10;
    if (above(deg)) spokes += seg(at(1.2, deg), at(W.r - 2.2, deg));
  }
  let paddles = '';
  for (let k = 0; k < 18; k++) {
    const deg = k * 20 + 5;
    if (above(deg)) paddles += seg(at(W.r - 2.2, deg), at(W.r + 2.4, deg));
  }
  out += lines(spokes, 0.7) + lines(paddles, 1.0, INK.lacquer, ' stroke-linecap="butt"');
  out += solid(pen(rim, 1.25, { profile: EVEN, min: 0.8, r })) + solid(pen(rimIn, 0.75, { profile: EVEN, min: 0.8, r }));
  out += `<circle cx="${n2(at(0, 0).x)}" cy="${n2(at(0, 0).y)}" r="1.4" fill="${INK.lacquer}"/>`;
  // White water where it meets the stream.
  let foam = '';
  for (const [k, b] of [[-1.6, -1.6], [-0.6, 1.2], [0.5, -0.8], [1.5, 1.4], [2.4, -1.9], [-2.4, 0.2]] as const) {
    const p = M(W.a + k * 3.2, b, -0.8);
    foam += `M${n2(p.x - 0.9)} ${n2(p.y)}q0.9 -0.8 1.8 0`;
  }
  out += lines(foam, 0.32, PAPER) + lines(foam.replace(/q0\.9 -0\.8 1\.8 0/g, 'q0.9 0.5 1.8 0'), 0.22);
  return out;
}

/** A sheep, very small, as seen from a hill: a pale fleece, a dark face, four strokes of leg. */
function sheep(p: Pt, face: 1 | -1): string {
  const legs = `M${n2(p.x - 1.1)} ${n2(p.y - 0.6)}v0.8M${n2(p.x - 0.5)} ${n2(p.y - 0.4)}v0.8M${n2(p.x + 0.6)} ${n2(p.y - 0.4)}v0.8M${n2(p.x + 1.1)} ${n2(p.y - 0.6)}v0.8`;
  const body = `<ellipse cx="${n2(p.x)}" cy="${n2(p.y - 1.4)}" rx="1.9" ry="1.1" fill="${PAPER}" stroke="${INK.lacquer}" stroke-width="0.35"/>`;
  const head = `<ellipse cx="${n2(p.x + face * 2.1)}" cy="${n2(p.y - 1.8)}" rx="0.7" ry="0.5" fill="${INK.lacquer}"/>`;
  return lines(legs, 0.35) + body + head + lines(`M${n2(p.x - face * 0.4)} ${n2(p.y)}h${n2(face * 3)}`, 0.25);
}

/** The practitioner on the knoll, a baton up, conducting the springs; the stand, with its score. */
function conductor(r: Rand): string {
  let out = '';
  const x = WHO.x;
  const y = WHO.y;
  const h = 34;
  // Shadows, long, toward the lower right: the figure's and the stand's.
  out += toneRows(rowsBetween(y - 1, y + 3, 0.7, 0.7), x - 2, x + 30, (px, py) => {
    const t = (px - x) / 24;
    const half = 1.4 * (1 - t * 0.6);
    const mid = y + 0.9 + t * 1.6;
    return t > 0 && t < 1 && Math.abs(py - mid) < half ? 0.8 - t * 0.45 : 0;
  }, { r, step: 0.5, wave: 0.03 });
  // The music stand, before them: a pole on three feet and a tilted desk with the score on it.
  const sx = x + 13;
  const sy = y + 1.4;
  out += lines(`M${n2(sx + 0.4)} ${n2(sy + 0.4)}l9 2.4`, 0.5, INK.lacquer, ' opacity="0.6"');
  out += solid(pen([pt(sx, sy), pt(sx + 0.2, sy - 16)], 0.6, { profile: EVEN, min: 0.8, straight: true, r }));
  out += solid(pen([pt(sx - 2.6, sy + 0.6), pt(sx, sy - 2.6), pt(sx + 2.8, sy + 0.4)], 0.55, { profile: EVEN, min: 0.8, straight: true, r }));
  const desk = [pt(sx - 3.8, sy - 14.6), pt(sx + 3.6, sy - 16.4), pt(sx + 4.1, sy - 20.8), pt(sx - 3.3, sy - 19)];
  out += solid(poly(desk, true), PAPER) + solid(pen([...desk, desk[0]], 0.55, { profile: EVEN, min: 0.8, straight: true, r }));
  let staves = '';
  for (let i = 0; i < 4; i++) {
    const t = 0.2 + i * 0.2;
    staves += `M${n2(desk[0].x + 0.7 + (desk[3].x - desk[0].x) * t)} ${n2(desk[0].y + (desk[3].y - desk[0].y) * t)}l6.2 -1.6`;
  }
  out += lines(staves, 0.22);
  const who = posed({ x, y, h, face: 1, lean: 6, hat: 'top', light: -1, near: [pt(0.14, -0.06), pt(0.21, -0.21)], far: [pt(-0.02, -0.11), pt(-0.09, -0.23)], coat: 'long' }, r);
  out += who.markup;
  // The baton, raised for the downbeat.
  out += solid(pen([who.near, pt(who.near.x + 5, who.near.y - 4.6)], 0.55, { profile: TAPER, min: 0.3, straight: true, r }));
  return out;
}
