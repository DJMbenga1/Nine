import { INK } from '../palette';
import { jit, type Pt, type Rand } from '../rough';
import { circlePts, inPoly, n1, noise2, poly1, pt, rowsBetween, smooth, spline, toneLines, toneRows } from '../ink';
import { posed, sub } from '../motifs';
import { IMG, IMG_B, IMG_R, type PlateDef } from './frame';

/**
 * The Unchanging. A formal garden seen from the terrace, on the afternoon it was asked to stay as it
 * was. The parterre is clipped in the figure of the board, and its stones sit on their points; the
 * fountain's water stands in arcs of stone, the tool marks still on it; the gardener waters an urn
 * with a stream he will never finish pouring; a cat has been in the air beside the sundial since the
 * moment it jumped, and the sundial's shadow is cut into its face. Only the practitioner moves, and
 * is levering at a stone that will not come up. The clouds have turned too, and somebody has had to
 * put columns under them.
 */

const PAPER = INK.bone;
const LAC = INK.lacquer;
const D2R = Math.PI / 180;

// The view: an eye EYE meters above the gravel, looking level; F is its focal length in plate units.
const HOR = 92;
const VX = 98;
const F = 110;
const EYE = 4;
const P = (X: number, Y: number, Z: number): Pt => pt(VX + (F * X) / Z, HOR + (F * (EYE - Y)) / Z);
/** Where the ray through (x, y) meets the level plane at height h. */
const onPlane = (x: number, y: number, h = 0) => {
  const Z = (F * (EYE - h)) / Math.max(0.05, y - HOR);
  return { X: ((x - VX) * Z) / F, Z };
};

// The sun is low over the viewer's left shoulder: shadows run right and a little away.
const SUN = { x: 0.921, z: 0.39 };
const REACH = 1.35;
const TO_SUN = (() => {
  const l = Math.hypot(SUN.x, 1 / REACH, SUN.z);
  return { x: -SUN.x / l, y: 1 / REACH / l, z: -SUN.z / l };
})();

// The parterre: the board in clipped box, eight meters square, its middle BZ meters off. The court
// in the middle is left wide, for the fountain.
const BZ = 9.5;
const RINGS = [4, 2.85, 1.75] as const;
const HW = 0.32;
const HH = 0.3;
const A = HW / 2;
const EDGE = RINGS[0] + A;

function inHedge(u: number, v: number): boolean {
  const au = Math.abs(u);
  const av = Math.abs(v);
  const m = Math.max(au, av);
  if (m > EDGE) return false;
  for (const ring of RINGS) if (Math.abs(m - ring) <= A) return true;
  return m >= RINGS[2] && m <= RINGS[0] && Math.min(au, av) <= A;
}

const GROUND = 0;
const TOP = 1;
const FRONT = 2;
const LIT = 3;
const DARK = 4;
type Hit = { k: number; X: number; Z: number };

/** What the eye meets through (x, y) below the horizon: the gravel, or a hedge's top or one of its faces. */
function cast(x: number, y: number): Hit {
  const g = onPlane(x, y, 0);
  const t = onPlane(x, y, HH);
  const away = (q: { X: number; Z: number }) => Math.max(Math.abs(q.X), Math.abs(q.Z - BZ)) > EDGE + 1.2;
  if (away(g) && away(t)) return { k: GROUND, X: g.X, Z: g.Z };
  if (inHedge(t.X, t.Z - BZ)) return { k: TOP, X: t.X, Z: t.Z };
  const n = Math.min(24, Math.max(2, Math.ceil((g.Z - t.Z) / 0.06)));
  let ax = t.X;
  let az = t.Z;
  for (let i = 1; i <= n; i++) {
    let bx = t.X + ((g.X - t.X) * i) / n;
    let bz = t.Z + ((g.Z - t.Z) * i) / n;
    if (!inHedge(bx, bz - BZ)) {
      ax = bx;
      az = bz;
      continue;
    }
    for (let k = 0; k < 4; k++) {
      const mx = (ax + bx) / 2;
      const mz = (az + bz) / 2;
      if (inHedge(mx, mz - BZ)) {
        bx = mx;
        bz = mz;
      } else {
        ax = mx;
        az = mz;
      }
    }
    if (inHedge(bx, az - BZ)) return { k: bx > ax ? LIT : DARK, X: bx, Z: bz };
    return { k: FRONT, X: bx, Z: bz };
  }
  return { k: GROUND, X: g.X, Z: g.Z };
}

// The stones on the board's points (u, v), resting on the hedge tops: a mill across the near middle
// line, scored once, and four more about the board.
const BALL_R = 0.3;
const BALLS: [number, number][] = [[-2.85, -2.85], [0, -2.85], [2.85, -2.85], [-4, 0], [2.85, 0], [4, 4], [-4, 4]];
const SPHERES = BALLS.map(([u, v]) => ({ X: u, Y: HH + BALL_R, Z: BZ + v }));

// The practitioner, alive, in the near left bed.
const PRAC = { X: -1.45, Z: 6.1 };

// The fountain: a wide basin, a turned pedestal with a small bowl, eight arcs and a jet.
const RB = 1.42;
const YB = 0.45;
const YW = 0.38;

/** Upright things that throw shadows on the parterre: [X, Z, radius, from height, to height]. */
const CASTERS: [number, number, number, number, number][] = [
  [0, BZ, 0.2, YW, 1.06],
  [0, BZ, 0.48, 1.04, 1.16],
  [PRAC.X, PRAC.Z, 0.17, 0, 1.7],
];

/** Is the point at height Y in shadow: of a hedge, a stone, the fountain or the practitioner? */
function shadowAt(X: number, Y: number, Z: number): boolean {
  if (Y < HH - 0.02) {
    const d = (HH - Y) * REACH;
    for (let k = 1; k <= 4; k++) {
      const s = (d * k) / 4;
      if (inHedge(X - SUN.x * s, Z - SUN.z * s - BZ)) return true;
    }
  }
  for (const [cx, cz, rc, y0, y1] of CASTERS) {
    const ox = X - cx;
    const oz = Z - cz;
    const b = ox * SUN.x + oz * SUN.z;
    const disc = b * b - (ox * ox + oz * oz - rc * rc);
    if (disc < 0) continue;
    const sq = Math.sqrt(disc);
    const t1 = b + sq;
    if (t1 < 0) continue;
    const t0 = Math.max(0, b - sq);
    if (Y + t1 / REACH >= y0 && Y + t0 / REACH <= y1) return true;
  }
  for (const s of SPHERES) {
    const ox = X - s.X;
    const oy = Y - s.Y;
    const oz = Z - s.Z;
    const b = ox * TO_SUN.x + oy * TO_SUN.y + oz * TO_SUN.z;
    const disc = b * b - (ox * ox + oy * oy + oz * oz - BALL_R * BALL_R);
    if (disc >= 0 && -b + Math.sqrt(disc) > 0.01) return true;
  }
  return false;
}

/* ───────────── local pens, cut at one decimal ───────────── */

const P1 = (p: Pt) => `${n1(p.x)} ${n1(p.y)}`;
const W2 = (w: number) => String(Math.round(w * 100) / 100);
const path1 = (pts: readonly Pt[], close = false) => poly1(pts) + (close ? 'Z' : '');
/** A smooth curve through the points, as cubic pieces at one decimal. */
function curve1(pts: readonly Pt[]): string {
  if (pts.length < 2) return '';
  if (pts.length === 2) return `M${P1(pts[0])}L${P1(pts[1])}`;
  let d = `M${P1(pts[0])}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    d += `C${n1(p1.x + (p2.x - p0.x) / 6)} ${n1(p1.y + (p2.y - p0.y) / 6)} ${n1(p2.x - (p3.x - p1.x) / 6)} ${n1(p2.y - (p3.y - p1.y) / 6)} ${P1(p2)}`;
  }
  return d;
}
/** A stroked path. Unfilled, with round caps and joins: the whole picture is drawn inside a group that
 * sets them, so each path need only say its color and width. */
const stroke = (d: string, w: number, color: string = LAC, more = '') => (d ? `<path d="${d}" stroke="${color}" stroke-width="${W2(w)}"${more}/>` : '');
const fillP = (d: string, color: string = LAC, more = '') => (d ? `<path d="${d}" fill="${color}"${more}/>` : '');

/** A filled band whose width runs along it by `w(t)`: a tapering pen-line, as one closed outline. */
function band(path: readonly Pt[], w: (t: number) => number): string {
  const n = path.length;
  if (n < 2) return '';
  const lens = [0];
  for (let i = 1; i < n; i++) lens.push(lens[i - 1] + Math.hypot(path[i].x - path[i - 1].x, path[i].y - path[i - 1].y));
  const total = lens[n - 1] || 1;
  const L: Pt[] = [];
  const R: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const a = path[Math.max(0, i - 1)];
    const b = path[Math.min(n - 1, i + 1)];
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const h = w(lens[i] / total) / 2;
    L.push(pt(path[i].x - ((b.y - a.y) / len) * h, path[i].y + ((b.x - a.x) / len) * h));
    R.push(pt(path[i].x + ((b.y - a.y) / len) * h, path[i].y - ((b.x - a.x) / len) * h));
  }
  return path1(thinPts([...L, ...R.reverse()], 0.07), true);
}

/** Scattered touches of the pen, at one decimal: grit, dust. */
function grit(cx: number, cy: number, rx: number, ry: number, count: number, r: Rand, falloff = 1.4): string {
  let d = '';
  for (let i = 0; i < count; i++) {
    const a = r() * Math.PI * 2;
    const m = r() ** falloff;
    d += `M${n1(cx + Math.cos(a) * rx * m)} ${n1(cy + Math.sin(a) * ry * m)}h.01`;
  }
  return d;
}

const CUTS = [0.14, 0.2, 0.27, 0.35, 0.45, 0.56, 0.7, 0.86, 1.05];
/** Curved lines whose width follows `tone(x, y, which)`, printed like toneLines: one path per depth. */
function toneCurves(curves: readonly Pt[][], tone: (x: number, y: number, k: number) => number, max: number, min = 0.13): string {
  const paths = CUTS.map(() => '');
  curves.forEach((c, k) => {
    let cls = -1;
    let run: Pt[] = [];
    const flush = () => {
      if (cls >= 0 && run.length > 1) paths[cls] += poly1(run);
      run = [];
    };
    for (const p of c) {
      const v = Math.max(0, Math.min(1, tone(p.x, p.y, k)));
      const w = v * max;
      if (v < 0.05 || w < min * 0.6) {
        flush();
        cls = -1;
        continue;
      }
      let c2 = 0;
      while (c2 < CUTS.length - 1 && (CUTS[c2] + CUTS[c2 + 1]) / 2 < Math.max(min, w)) c2++;
      if (c2 !== cls) {
        const last = run[run.length - 1];
        flush();
        if (last) run.push(last);
        cls = c2;
      }
      run.push(p);
    }
    flush();
  });
  const body = paths.map((d, k) => (d ? `<path d="${d}" stroke-width="${CUTS[k]}"/>` : '')).join('');
  return body ? `<g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">${body}</g>` : '';
}

/** Outlines are cut in a few widths: heavier on the side away from the light. */
const OW = [0.3, 0.45, 0.65, 0.9, 1.2];
const newInk = () => OW.map(() => '');
function inkLine(acc: string[], pts: readonly Pt[], w: number, opts: { open?: boolean; hidden?: (x: number, y: number) => boolean } = {}) {
  const n = pts.length;
  let cx = 0;
  let cy = 0;
  for (const p of pts) {
    cx += p.x;
    cy += p.y;
  }
  cx /= n;
  cy /= n;
  const segs = opts.open ? n - 1 : n;
  let cur = -1;
  let last: Pt | null = null;
  for (let j = 0; j < segs; j++) {
    const a = pts[j];
    const b = pts[(j + 1) % n];
    const mx = (a.x + b.x) / 2;
    const my = (a.y + b.y) / 2;
    if (opts.hidden && opts.hidden(mx, my)) {
      cur = -1;
      last = null;
      continue;
    }
    const ox = mx - cx;
    const oy = my - cy;
    const facing = ((-ox - oy) * 0.7071) / (Math.hypot(ox, oy) || 1);
    const ww = w * (0.62 + 0.5 * (1 - facing) * 0.5);
    let k = 0;
    while (k < OW.length - 1 && (OW[k] + OW[k + 1]) / 2 < ww) k++;
    if (k !== cur || last !== a) {
      acc[k] += `M${P1(a)}`;
      cur = k;
    }
    acc[k] += `L${P1(b)}`;
    last = b;
  }
}
const emitInk = (acc: string[], color: string = LAC) => acc.map((d, k) => stroke(d, OW[k], color)).join('');

/** inPoly, with a quick look at the bounding box first. */
function inShape(pts: readonly Pt[]): (x: number, y: number) => boolean {
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (const q of pts) {
    if (q.x < x0) x0 = q.x;
    if (q.x > x1) x1 = q.x;
    if (q.y < y0) y0 = q.y;
    if (q.y > y1) y1 = q.y;
  }
  const f = inPoly(pts);
  return (x, y) => x >= x0 && x <= x1 && y >= y0 && y <= y1 && f(x, y);
}

/** Where a closed outline crosses the level y: its leftmost and rightmost points there. */
function span(pts: readonly Pt[], y: number): [number, number] | null {
  let lo = Infinity;
  let hi = -Infinity;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const a = pts[i];
    const b = pts[j];
    if ((a.y > y) !== (b.y > y)) {
      const x = a.x + ((y - a.y) * (b.x - a.x)) / (b.y - a.y);
      if (x < lo) lo = x;
      if (x > hi) hi = x;
    }
  }
  return lo < hi ? [lo, hi] : null;
}

/** Stone lit from the upper left, shaded as a rounded thing: bare on the left, darkening to the right. */
const cyl = (pts: readonly Pt[], base: number, k: number, a = 0.32, b = 1.05) => (x: number, y: number) => {
  const s = span(pts, y);
  if (!s) return base;
  return base + k * smooth(a, b, (x - s[0]) / (s[1] - s[0]));
};

/** A band of the given widths along a spine, as a closed outline: an arm, a leg, a handle. */
function limb(spine: readonly Pt[], w0: number, w1: number, steps = 4): Pt[] {
  const path = spline(spine, steps);
  const left: Pt[] = [];
  const right: Pt[] = [];
  path.forEach((p, i) => {
    const a = path[Math.max(0, i - 1)];
    const b = path[Math.min(path.length - 1, i + 1)];
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const nx = -(b.y - a.y) / len;
    const ny = (b.x - a.x) / len;
    const w = (w0 + ((w1 - w0) * i) / (path.length - 1)) / 2;
    left.push(pt(p.x + nx * w, p.y + ny * w));
    right.push(pt(p.x - nx * w, p.y - ny * w));
  });
  return [...left, ...right.reverse()];
}

const closed = (pts: readonly Pt[], steps = 3) => spline([...pts, pts[0], pts[1]], steps).slice(0, -steps);
const oval = (cx: number, cy: number, rx: number, ry: number, rot = 0, n = 14): Pt[] => {
  const c = Math.cos(rot * D2R);
  const s = Math.sin(rot * D2R);
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    const ox = Math.cos(a) * rx;
    const oy = Math.sin(a) * ry;
    return pt(cx + ox * c - oy * s, cy + ox * s + oy * c);
  });
};
const area = (pts: readonly Pt[]) => pts.reduce((s, p, i) => s + p.x * pts[(i + 1) % pts.length].y - pts[(i + 1) % pts.length].x * p.y, 0);
const orient = (pts: readonly Pt[]) => (area(pts) < 0 ? [...pts].reverse() : [...pts]);

interface Part { pts: Pt[]; tone: (x: number, y: number) => number; w: number }

/** Drops the points of an outline that lie within `tol` of the line through their neighbors. */
function thinPts(pts: readonly Pt[], tol = 0.09): Pt[] {
  if (pts.length <= 4) return [...pts];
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

/**
 * Stone carved in several pieces, back to front: the pieces filled with paper, the whole hatched once
 * by whichever piece is in front, and each outline cut only where nothing nearer covers it.
 */
function statue(given: Part[], wash: string, r: Rand, angle = 84, gap = 0.66): string {
  const parts = given.map((p) => ({ ...p, pts: thinPts(p.pts) }));
  const ins = parts.map((p) => inShape(p.pts));
  const fills = parts.map((p) => path1(orient(thinPts(p.pts, 0.3)), true)).join('');
  const tone = (x: number, y: number) => {
    for (let i = parts.length - 1; i >= 0; i--) if (ins[i](x, y)) return parts[i].tone(x, y);
    return 0;
  };
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (const p of parts) {
    for (const q of p.pts) {
      x0 = Math.min(x0, q.x);
      y0 = Math.min(y0, q.y);
      x1 = Math.max(x1, q.x);
      y1 = Math.max(y1, q.y);
    }
  }
  const hatching = toneLines([x0 - 1, y0 - 1, x1 - x0 + 2, y1 - y0 + 2], angle, gap, tone, { r, wave: gap * 0.1, floor: 0.1 });
  const acc = newInk();
  parts.forEach((p, i) => inkLine(acc, p.pts, p.w, { hidden: (x, y) => ins.some((f, j) => j > i && f(x, y)) }));
  return fillP(fills, PAPER) + wash + hatching + emitInk(acc);
}

/** A patch of lichen: ragged overlapping spots of the accent, and a few specks about them. */
function lichen(spots: readonly (readonly [number, number, number])[], r: Rand): string {
  let d = '';
  const blob = (cx: number, cy: number, rr: number) => {
    const pts: Pt[] = [];
    for (let j = 0; j < 6; j++) {
      const b = (j / 6) * Math.PI * 2;
      const q = rr * (0.6 + r() * 0.55);
      pts.push(pt(cx + Math.cos(b) * q, cy + Math.sin(b) * q * 0.8));
    }
    d += path1(pts, true);
  };
  for (const [x, y, s] of spots) {
    const n = 2 + Math.floor(r() * 2) + (s > 2.5 ? 1 : 0);
    for (let i = 0; i < n; i++) {
      const a = r() * Math.PI * 2;
      const m = r() * s * 0.6;
      blob(x + Math.cos(a) * m, y + Math.sin(a) * m * 0.7, s * (0.42 + r() * 0.36));
    }
    for (let i = 0; i < 2; i++) {
      const a = r() * Math.PI * 2;
      const m = s * (1 + r() * 0.5);
      blob(x + Math.cos(a) * m, y + Math.sin(a) * m * 0.7, 0.2 + r() * 0.25);
    }
  }
  return d;
}

/** Streams of stone: water that set as it poured. Pale and tapering, inked round, shaded along the
 * underside, with a few tool marks across. */
function streams(spines: readonly Pt[][], w0: number, w1: number, r: Rand): string {
  let body = '';
  let shade = '';
  let tk = '';
  for (const s of spines) {
    const path = spline(s, 2);
    const n = path.length;
    body += band(path, (t) => w0 + (w1 - w0) * t);
    const offs = path.map((p, i) => {
      const a = path[Math.max(0, i - 1)];
      const b = path[Math.min(n - 1, i + 1)];
      const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      let nx = -(b.y - a.y) / len;
      let ny = (b.x - a.x) / len;
      if (nx + ny < 0) {
        nx = -nx;
        ny = -ny;
      }
      return { p, nx, ny, w: w0 + ((w1 - w0) * i) / (n - 1) };
    });
    shade += poly1(offs.filter((_, i) => i % 2 === 0 || i === n - 1).map(({ p, nx, ny, w }) => pt(p.x + nx * w * 0.2, p.y + ny * w * 0.2)));
    for (let i = 2; i < n - 1; i += 2) {
      const { p, nx, ny, w } = offs[i];
      const k = jit(r) * 0.2;
      tk += `M${n1(p.x + nx * w * 0.4)} ${n1(p.y + ny * w * 0.4)}l${n1(-nx * w * 0.62 + k)} ${n1(-ny * w * 0.62)}`;
    }
  }
  return fillP(body, PAPER, ` stroke="${LAC}" stroke-width="0.34" stroke-linejoin="round"`) + stroke(shade, 0.2) + stroke(tk, 0.18);
}

/** Splashes, caught: for each, a low ring and a few short jets thrown up from it, each ending in a drop
 * that set. All of them printed as three paths. */
function crowns(list: readonly (readonly [Pt, number])[], r: Rand): string {
  let ring = '';
  let d = '';
  let drops = '';
  for (const [c, s] of list) {
    for (let i = 0; i < 4; i++) {
      const a = (-142 + i * 35 + jit(r) * 8) * D2R;
      const len = s * (0.75 + r() * 0.45);
      const p0 = pt(c.x + Math.cos(a) * s * 0.4, c.y + Math.sin(a) * s * 0.1);
      const p1 = pt(c.x + Math.cos(a) * len * 0.85, c.y + Math.sin(a) * len);
      d += `M${P1(p0)}Q${n1(p0.x + (p1.x - p0.x) * 0.2)} ${n1(p1.y + (p0.y - p1.y) * 0.4)} ${P1(p1)}`;
      drops += `M${P1(p1)}h.01`;
    }
    const rx = s * 0.55;
    ring += `M${n1(c.x - rx)} ${n1(c.y)}a${n1(rx)} ${n1(s * 0.2)} 0 1 0 ${n1(2 * rx)} 0`;
  }
  return stroke(ring, 0.32) + stroke(d, 0.3) + stroke(drops, 0.62);
}

/* ───────────── the clouds, carved ───────────── */

interface Lump { x: number; y: number; r: number; z: number }
interface Cloud { base: number; lumps: Lump[] }

const CLOUD_A: Cloud = {
  base: 54,
  lumps: [
    { x: 120.5, y: 50, r: 5.8, z: 0 },
    { x: 131, y: 44, r: 9.5, z: 2 },
    { x: 146, y: 37.5, r: 12, z: 3 },
    { x: 157, y: 28.5, r: 7.5, z: 0.5 },
    { x: 140, y: 27.5, r: 5.5, z: 0.2 },
    { x: 165, y: 42.5, r: 9.5, z: 2 },
    { x: 176.5, y: 49.5, r: 6, z: 0.5 },
  ],
};
const CLOUD_B: Cloud = {
  base: 64,
  lumps: [
    { x: 28.5, y: 60.5, r: 4.2, z: 0 },
    { x: 37, y: 56, r: 6.8, z: 1.5 },
    { x: 47.5, y: 53.5, r: 8, z: 2 },
    { x: 56, y: 50, r: 4.6, z: 0.2 },
    { x: 58, y: 58, r: 5.5, z: 1 },
    { x: 65, y: 61, r: 3.5, z: 0 },
  ],
};
const COL_A = { x: 148, w: 3.2 };
const COL_B = { x: 49, w: 2.4 };

const cloudIn = (c: Cloud, m = 0) => (x: number, y: number) => y <= c.base + m && c.lumps.some((l) => (x - l.x) ** 2 + (y - l.y) ** 2 <= (l.r + m) ** 2);

function cloudOutline(c: Cloud): Pt[] {
  const xs = c.lumps.flatMap((l) => [l.x - l.r, l.x + l.r]);
  const ox = (Math.min(...xs) + Math.max(...xs)) / 2;
  const out: Pt[] = [];
  for (let a = 180; a <= 360; a += 4) {
    const dx = Math.cos(a * D2R);
    const dy = Math.sin(a * D2R);
    let best = 0;
    for (const l of c.lumps) {
      const cx = l.x - ox;
      const cy = l.y - c.base;
      const b = dx * cx + dy * cy;
      const disc = b * b - (cx * cx + cy * cy) + l.r * l.r;
      if (disc >= 0) best = Math.max(best, b + Math.sqrt(disc));
    }
    out.push(pt(ox + dx * best, c.base + dy * best));
  }
  return out;
}

const LIGHT3 = (() => {
  const v = [-0.55, -0.62, 0.56];
  const l = Math.hypot(v[0], v[1], v[2]);
  return v.map((k) => k / l);
})();

interface CloudOpts { soffit?: boolean; marks?: number; w?: number; step?: number; max?: number }

function stoneCloud(c: Cloud, r: Rand, wash: string, o: CloudOpts = {}): string {
  const { soffit: under = true, marks: nMarks = 26, w: ow = 1.2, step = 1, max = 0.72 } = o;
  const edge = cloudOutline(c);
  const front = (x: number, y: number) => {
    let best = -1;
    let bz = -Infinity;
    c.lumps.forEach((l, i) => {
      const d2 = (x - l.x) ** 2 + (y - l.y) ** 2;
      if (d2 <= l.r * l.r) {
        const z = Math.sqrt(l.r * l.r - d2) + l.z;
        if (z > bz) {
          bz = z;
          best = i;
        }
      }
    });
    return best;
  };
  const tone = (x: number, y: number) => {
    if (y > c.base) return 0;
    const i = front(x, y);
    if (i < 0) return 0;
    const l = c.lumps[i];
    const nx = (x - l.x) / l.r;
    const ny = (y - l.y) / l.r;
    const nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
    const lam = nx * LIGHT3[0] + ny * LIGHT3[1] + nz * LIGHT3[2];
    return Math.max(0, 0.72 * (1 - lam) ** 1.25 - 0.08) + 0.3 * smooth(c.base - 6, c.base, y);
  };
  // Each lump hatched in rings about its highlight, as a carver's drawing shades a boss.
  const curves: Pt[][] = [];
  const owner: number[] = [];
  c.lumps.forEach((l, i) => {
    const hx = l.x - l.r * 0.32;
    const hy = l.y - l.r * 0.36;
    for (let rr = l.r * 0.34; rr < l.r * 1.45; rr += step) {
      curves.push(circlePts(hx, hy, rr, -60, 200, Math.max(8, Math.round(rr * 1.35))));
      owner.push(i);
    }
  });
  let out = wash;
  out += toneCurves(curves, (x, y, k) => (front(x, y) === owner[k] ? tone(x, y) : 0), max);
  const left = edge[0].x;
  const right = edge[edge.length - 1].x;
  const wide = right - left;
  if (under) {
    // The flat underside, seen from below: a narrow soffit, shaded.
    const soffit = [pt(left + 0.8, c.base), pt(right - 0.8, c.base), pt(right - 2.6, c.base + 1.5), pt(left + 2.6, c.base + 1.5)];
    out += fillP(path1(soffit, true), PAPER);
    const inSoffit = inPoly(soffit);
    out += toneLines([left, c.base - 0.2, wide, 2], 0, 0.5, (x, y) => (inSoffit(x, y) ? 0.56 : 0), { r, wave: 0 });
  }
  // Claw-chisel marks, here and there, following the forms.
  let marks = '';
  const inside = cloudIn(c, -Math.min(1.5, wide * 0.08));
  const tall = Math.max(...c.lumps.map((l) => c.base - l.y + l.r));
  const sz = Math.min(1.6, wide * 0.12);
  for (let i = 0; i < nMarks; i++) {
    const x = left + wide * (0.1 + r() * 0.8);
    const y = c.base - tall * (0.08 + r() * 0.85);
    if (!inside(x, y)) continue;
    const l = c.lumps[front(x, y)];
    const a = Math.atan2(y - l.y, x - l.x) + Math.PI / 2;
    const tx = Math.cos(a);
    const ty = Math.sin(a);
    for (let k = 0; k < 4; k++) marks += `M${n1(x - ty * k * sz * 0.26)} ${n1(y + tx * k * sz * 0.26)}l${n1(tx * sz)} ${n1(ty * sz)}`;
  }
  out += stroke(marks, 0.2, LAC, ' opacity="0.85"');
  const acc = newInk();
  inkLine(acc, under ? [...edge, pt(right - 2.6, c.base + 1.5), pt(left + 2.6, c.base + 1.5)] : edge, ow, { open: !under });
  return out + emitInk(acc);
}

/** Half the width of a column at height y, capital or shaft. */
const colHalf = (col: { w: number }, top: number, y: number) => (y < top + col.w * 1.1 ? col.w * 1.3 : col.w * 0.6);

function column(cx: number, top: number, bottom: number, w: number, r: Rand): string {
  const abacus = [pt(cx - w * 1.3, top), pt(cx + w * 1.3, top), pt(cx + w * 1.3, top + w * 0.5), pt(cx - w * 1.3, top + w * 0.5)];
  const echinus = closed([pt(cx - w * 1.1, top + w * 0.5), pt(cx + w * 1.1, top + w * 0.5), pt(cx + w * 0.8, top + w * 0.95), pt(cx + w * 0.56, top + w * 1.1), pt(cx - w * 0.56, top + w * 1.1), pt(cx - w * 0.8, top + w * 0.95)], 2);
  const s0 = top + w * 1.1;
  const shaftL: Pt[] = [];
  const shaftR: Pt[] = [];
  for (let i = 0; i <= 8; i++) {
    const t = i / 8;
    const y = s0 + (bottom - s0) * t;
    const hw = w * (0.45 + 0.07 * t + 0.035 * Math.sin(Math.PI * t * 0.9));
    shaftL.push(pt(cx - hw, y));
    shaftR.push(pt(cx + hw, y));
  }
  const shaft = [...shaftL, ...shaftR.reverse()];
  const parts: Part[] = [
    { pts: shaft, tone: cyl(shaft, 0.05, 0.8, 0.28, 1.0), w: 0.42 },
    { pts: echinus, tone: (x, y) => 0.18 + 0.5 * smooth(cx - w * 0.3, cx + w * 1.1, x) + 0.22 * smooth(top + w * 0.6, top + w * 1.1, y), w: 0.45 },
    { pts: abacus, tone: (x) => 0.06 + 0.5 * smooth(cx, cx + w * 1.4, x), w: 0.45 },
  ];
  return statue(parts, '', r, 90, 0.5) + stroke(`M${n1(cx - w * 0.52)} ${n1(s0 + w * 0.55)}h${n1(w * 1.04)}`, 0.3);
}

/* ───────────── the drawing ───────────── */

export const plate: PlateDef | null = {
  accent: 'verdigris',
  note: { x: IMG_R - 2, y: IMG_B + 14, anchor: 'end', rotate: 1.2 },
  draftNote: '~~Change~~ Set fair, indefinitely.',
  draw(r: Rand, accent: string) {
    let out = '';
    const washOf = (d: string, op = 0.5) => (d ? `<path d="${d}" fill="${accent}" opacity="${op}"/>` : '');

    // The arcade that closes the garden, a clipped screen with its arches, far off.
    const AZ = 24;
    const arcTop = P(0, 4.3, AZ).y;
    const arcCorn = P(0, 3.95, AZ).y;
    const arcBot = P(0, 0, AZ).y;
    const springY = P(0, 2.0, AZ).y;
    const archR = (F * 0.95) / AZ;
    const bay = (F * 2.8) / AZ;
    const archXs: number[] = [];
    for (let k = -7; k <= 7; k++) archXs.push(VX + k * bay);
    const inArch = (x: number, y: number) => y <= arcBot && archXs.some((ax) => Math.abs(x - ax) <= archR && (y >= springY || (x - ax) ** 2 + (y - springY) ** 2 <= archR * archR));

    // ── The sky: level lines, closer at the top, opening toward the arcade; the stone clouds and their
    // columns stand bare in it, each with a thread of paper round it.
    const inA = cloudIn(CLOUD_A, 1.3);
    const inB = cloudIn(CLOUD_B, 1.1);
    const skyTone = (x: number, y: number) => {
      if (inA(x, y) || inB(x, y)) return 0;
      if (y > CLOUD_A.base && Math.abs(x - COL_A.x) < colHalf(COL_A, CLOUD_A.base + 1.5, y) + 1.1) return 0;
      if (y > CLOUD_B.base && Math.abs(x - COL_B.x) < colHalf(COL_B, CLOUD_B.base + 1.5, y) + 1.1) return 0;
      return 0.1 + 0.24 * (1 - smooth(IMG.y, arcTop, y)) + 0.05 * Math.sin(x * 0.05 + y * 0.11);
    };
    out += toneRows(rowsBetween(IMG.y + 0.8, arcTop + 0.6, 1.4, 2.1, sub(r)), IMG.x - 1, IMG_R + 1, skyTone, { r: sub(r), step: 0.9 });

    // The columns first, then the clouds that sit on them.
    out += column(COL_A.x, CLOUD_A.base + 1.5, arcTop + 3, COL_A.w, sub(r));
    out += column(COL_B.x, CLOUD_B.base + 1.5, arcTop + 3, COL_B.w, sub(r));
    // Lichen has taken on the clouds' upper sides, where the weather falls on them, as on any old stone.
    const lichenOn = (c: Cloud, every: number, rr: Rand) => {
      const edge = cloudOutline(c);
      const spots: [number, number, number][] = [];
      for (let i = 3; i < edge.length - 3; i += every) {
        if (rr() < 0.3) continue;
        const e = edge[i];
        const l = c.lumps.reduce((best, k) => (Math.hypot(e.x - k.x, e.y - k.y) - k.r < Math.hypot(e.x - best.x, e.y - best.y) - best.r ? k : best));
        const k = Math.min(1, (2.2 + rr() * 1.2) / Math.hypot(e.x - l.x, e.y - l.y));
        spots.push([e.x + (l.x - e.x) * k, e.y + (l.y - e.y) * k, 1.6 + rr() * 1.6]);
      }
      return washOf(lichen(spots, rr), 0.5);
    };
    out += stoneCloud(CLOUD_A, sub(r), lichenOn(CLOUD_A, 4, sub(r)), { marks: 17, step: 1.15 });
    out += stoneCloud(CLOUD_B, sub(r), lichenOn(CLOUD_B, 6, sub(r)), { marks: 11, step: 1.15 });
    // A crack through the big cloud, mended with nothing.
    out += stroke(path1([pt(146.4, 25.6), pt(147.5, 28.8), pt(146.3, 31.4), pt(148.1, 35), pt(147.3, 37.8)]), 0.32);

    // ── The arcade: its face pale, the arches dark with the shade under them, a stone ball on every
    // other pier.
    out += `<rect x="${IMG.x - 1}" y="${n1(arcTop)}" width="${IMG.w + 2}" height="${n1(arcBot - arcTop)}" fill="${PAPER}"/>`;
    out += toneLines([IMG.x - 1, springY - archR - 0.5, IMG.w + 2, arcBot - springY + archR + 0.5], 90, 0.9, (x, y) => (inArch(x, y) ? 0.6 : 0), { r: sub(r), wave: 0 });
    out += toneRows([arcTop + 0.55, arcTop + 1.15, arcCorn + 0.45], IMG.x - 1, IMG_R + 1, (x, y) => (y > arcCorn ? 0.62 : 0.42), { r: sub(r), wave: 0, max: 0.4, step: 4 });
    let archInk = '';
    for (const ax of archXs) archInk += `M${n1(ax - archR)} ${n1(arcBot)}V${n1(springY)}A${n1(archR)} ${n1(archR)} 0 0 1 ${n1(ax + archR)} ${n1(springY)}V${n1(arcBot)}`;
    out += stroke(archInk, 0.36);
    out += stroke(`M${IMG.x - 1} ${n1(arcTop)}H${IMG_R + 1}`, 0.85) + stroke(`M${IMG.x - 1} ${n1(arcCorn)}H${IMG_R + 1}`, 0.35) + stroke(`M${IMG.x - 1} ${n1(arcBot)}H${IMG_R + 1}`, 0.4);
    let finials = '';
    let finialInk = '';
    for (let k = -7; k <= 7; k += 2) {
      const cx = VX + (k + 0.5) * bay;
      const br = (F * 0.3) / AZ;
      finials += `M${n1(cx - br * 0.6)} ${n1(arcTop)}v${n1(-br * 0.9)}h${n1(br * 1.2)}v${n1(br * 0.9)}Z`;
      finials += `M${n1(cx - br)} ${n1(arcTop - br * 1.9)}a${n1(br)} ${n1(br)} 0 1 0 ${n1(br * 2)} 0a${n1(br)} ${n1(br)} 0 1 0 ${n1(-br * 2)} 0Z`;
      finialInk += `M${n1(cx + br * 0.3)} ${n1(arcTop - br * 2.7)}a${n1(br * 0.9)} ${n1(br * 0.9)} 0 0 1 ${n1(-br * 0.5)} ${n1(br * 1.6)}`;
    }
    out += fillP(finials, PAPER, ` stroke="${LAC}" stroke-width="0.4"`) + stroke(finialInk, 0.45);

    // ── The foreground, drawn flat at the depth where each thing stands; its shadow is cast for it.
    const walkShadows: ((x: number, y: number) => boolean)[] = [];
    const castFlat = (pts: readonly Pt[], Zf: number) =>
      pts.map((p) => {
        const X = ((p.x - VX) * Zf) / F;
        const Y = Math.max(0, EYE - ((p.y - HOR) * Zf) / F);
        return P(X + Y * REACH * SUN.x, 0, Zf + Y * REACH * SUN.z);
      });
    const throwShadow = (pts: readonly Pt[], footY: number) => walkShadows.push(inShape(castFlat(pts, (F * EYE) / (footY - HOR))));

    // The gardener, in units of his height, facing left; G is where his feet stand.
    const G = { x: 163, y: 214, h: 55 };
    const g = (lx: number, ly: number) => pt(G.x - lx * G.h, G.y + ly * G.h);
    const gp = (pts: readonly [number, number][]) => closed(pts.map(([a, b]) => g(a, b)), 2);
    const gl = (pts: readonly [number, number][], w0: number, w1: number) => limb(pts.map(([a, b]) => g(a, b)), w0 * G.h, w1 * G.h, 3);
    const torso = gp([[0.011, -0.842], [-0.042, -0.82], [-0.07, -0.76], [-0.08, -0.68], [-0.08, -0.6], [-0.094, -0.52], [-0.02, -0.5], [0.07, -0.505], [0.1, -0.56], [0.116, -0.64], [0.132, -0.72], [0.122, -0.795], [0.086, -0.832]]);
    const head = gp([[0.004, -0.905], [0.011, -0.94], [0.05, -0.96], [0.092, -0.952], [0.11, -0.932], [0.114, -0.916], [0.136, -0.9], [0.118, -0.888], [0.121, -0.877], [0.114, -0.867], [0.11, -0.855], [0.084, -0.848], [0.076, -0.828], [0.022, -0.828], [0.004, -0.86], [0.0, -0.886]]);
    const crownPts = gp([[-0.009, -0.946], [-0.005, -0.99], [0.02, -1.017], [0.077, -1.022], [0.112, -1.0], [0.125, -0.948]]);
    const brim = gp([[-0.1, -0.926], [-0.045, -0.947], [0.025, -0.957], [0.105, -0.957], [0.178, -0.947], [0.236, -0.922], [0.232, -0.911], [0.178, -0.929], [0.105, -0.937], [0.025, -0.937], [-0.045, -0.929], [-0.098, -0.915]]);
    const farArm = gl([[0.004, -0.8], [0.15, -0.76], [0.3, -0.714]], 0.062, 0.046);
    const nearArm = gl([[0.048, -0.795], [0.036, -0.668], [0.14, -0.66]], 0.066, 0.048);
    const farLeg = gl([[-0.035, -0.52], [-0.062, -0.29], [-0.092, -0.06]], 0.094, 0.068);
    const nearLeg = gl([[0.035, -0.52], [0.09, -0.29], [0.118, -0.06]], 0.097, 0.07);
    const farBoot = gp([[-0.135, -0.072], [-0.06, -0.075], [-0.046, -0.036], [-0.012, -0.018], [-0.008, 0], [-0.14, 0]]);
    const nearBoot = gp([[0.08, -0.075], [0.152, -0.072], [0.166, -0.036], [0.2, -0.018], [0.206, 0], [0.076, 0]]);
    const apron = gp([[0.066, -0.775], [0.124, -0.78], [0.124, -0.64], [0.126, -0.5], [0.14, -0.36], [0.152, -0.28], [0.066, -0.264], [-0.05, -0.274], [-0.056, -0.4], [-0.044, -0.52], [0.0, -0.6], [0.056, -0.64]]);
    // The can, tilted to pour: its body, a long spout and two handles.
    const tilt = 30 * D2R;
    const cc = [0.262, -0.6];
    const cp = (a: number, n: number): [number, number] => [cc[0] + Math.cos(tilt) * a + Math.sin(tilt) * n, cc[1] + Math.sin(tilt) * a - Math.cos(tilt) * n];
    const canBody = gp([cp(-0.088, 0.056), cp(-0.02, 0.072), cp(0.06, 0.062), cp(0.09, 0.03), cp(0.092, -0.04), cp(0.077, -0.064), cp(-0.077, -0.064), cp(-0.092, -0.04), cp(-0.094, 0.03)]);
    const sRoot = cp(0.07, -0.045);
    const sDir = [Math.cos(tilt) * Math.cos(40 * D2R) + Math.sin(tilt) * Math.sin(40 * D2R), Math.sin(tilt) * Math.cos(40 * D2R) - Math.cos(tilt) * Math.sin(40 * D2R)];
    const sTip: [number, number] = [sRoot[0] + sDir[0] * 0.25, sRoot[1] + sDir[1] * 0.25];
    const spout = gl([sRoot, [(sRoot[0] + sTip[0]) / 2, (sRoot[1] + sTip[1]) / 2], sTip], 0.028, 0.016);
    const topHandle = gl([cp(-0.064, 0.058), cp(-0.04, 0.112), cp(0.0, 0.124), cp(0.04, 0.102), cp(0.052, 0.06)], 0.015, 0.015);
    const backHandle = gl([cp(-0.09, 0.04), cp(-0.13, 0.03), cp(-0.134, -0.01), cp(-0.092, -0.042)], 0.015, 0.015);
    const fh = g(0.302, -0.712);
    const nh = g(0.15, -0.658);
    const farHand = closed(oval(fh.x, fh.y, 0.028 * G.h, 0.02 * G.h, -15, 8), 2);
    const nearHand = closed(oval(nh.x, nh.y, 0.028 * G.h, 0.021 * G.h, 10, 8), 2);
    const brimY = g(0, -0.935).y;
    const gParts: Part[] = [
      { pts: farArm, tone: cyl(farArm, 0.2, 0.62), w: 0.6 },
      { pts: farHand, tone: cyl(farHand, 0.16, 0.5), w: 0.45 },
      { pts: farLeg, tone: cyl(farLeg, 0.26, 0.6), w: 0.7 },
      { pts: farBoot, tone: cyl(farBoot, 0.34, 0.5), w: 0.7 },
      { pts: torso, tone: cyl(torso, 0.14, 0.7), w: 0.85 },
      { pts: nearLeg, tone: cyl(nearLeg, 0.1, 0.7), w: 0.8 },
      { pts: nearBoot, tone: cyl(nearBoot, 0.26, 0.55), w: 0.75 },
      { pts: apron, tone: (x, y) => cyl(apron, 0.02, 0.6, 0.42)(x, y) + 0.24 * Math.max(0, Math.sin((x - G.x) * 1.05 + 0.6)) * smooth(g(0, -0.56).y, g(0, -0.32).y, y), w: 0.75 },
      { pts: head, tone: (x, y) => cyl(head, 0.02, 0.58, 0.38)(x, y) + 0.34 * (1 - smooth(brimY + 1.2, brimY + 2.8, y)), w: 0.6 },
      { pts: crownPts, tone: cyl(crownPts, 0.04, 0.62), w: 0.6 },
      { pts: brim, tone: (x, y) => 0.04 + 0.4 * smooth(brimY - 0.4, brimY + 0.7, y) + 0.22 * smooth(G.x - 2, G.x + 10, x), w: 0.6 },
      { pts: backHandle, tone: () => 0.34, w: 0.4 },
      { pts: spout, tone: cyl(spout, 0.14, 0.55), w: 0.5 },
      { pts: canBody, tone: cyl(canBody, 0.08, 0.68), w: 0.7 },
      { pts: topHandle, tone: () => 0.28, w: 0.4 },
      { pts: nearArm, tone: cyl(nearArm, 0.05, 0.62), w: 0.7 },
      { pts: nearHand, tone: cyl(nearHand, 0.05, 0.5), w: 0.45 },
    ];
    for (const p of [torso, head, crownPts, brim, farLeg, nearLeg, farBoot, nearBoot, apron, canBody, farArm, spout]) throwShadow(p, G.y);

    // The urn he is watering, on its plinth on the walk.
    const U = { x: G.x - 0.8 * G.h, y: G.y };
    const plinth = [pt(U.x - 4.8, U.y), pt(U.x - 4.8, U.y - 5.2), pt(U.x + 4.8, U.y - 5.2), pt(U.x + 4.8, U.y)];
    const urnBody = closed([pt(U.x - 2.2, U.y - 5.2), pt(U.x - 1.6, U.y - 7.6), pt(U.x - 4.6, U.y - 10.4), pt(U.x - 5.3, U.y - 13.6), pt(U.x - 5.5, U.y - 16.3), pt(U.x + 5.5, U.y - 16.3), pt(U.x + 5.3, U.y - 13.6), pt(U.x + 4.6, U.y - 10.4), pt(U.x + 1.6, U.y - 7.6), pt(U.x + 2.2, U.y - 5.2)], 3);
    const urnLip = [pt(U.x - 6.2, U.y - 16.2), pt(U.x - 6.2, U.y - 18), pt(U.x + 6.2, U.y - 18), pt(U.x + 6.2, U.y - 16.2)];
    const leafL = closed([pt(U.x - 5.4, U.y - 18.2), pt(U.x - 7.6, U.y - 17.4), pt(U.x - 8.8, U.y - 14.6), pt(U.x - 6.8, U.y - 16), pt(U.x - 4.6, U.y - 17.6)], 2);
    const leafR = closed([pt(U.x + 4.4, U.y - 18.2), pt(U.x + 7.4, U.y - 18), pt(U.x + 9.2, U.y - 15.4), pt(U.x + 7, U.y - 16.4), pt(U.x + 4.2, U.y - 17.4)], 2);
    const urnParts: Part[] = [
      { pts: plinth, tone: cyl(plinth, 0.12, 0.6), w: 0.6 },
      { pts: urnBody, tone: cyl(urnBody, 0.06, 0.66), w: 0.65 },
      { pts: urnLip, tone: cyl(urnLip, 0.1, 0.55), w: 0.55 },
      { pts: leafL, tone: () => 0.2, w: 0.4 },
      { pts: leafR, tone: () => 0.45, w: 0.4 },
    ];
    const blooms: [number, number, number][] = [[-3.6, -19.8, 1.9], [0.2, -21.4, 2.2], [3.8, -19.9, 1.8], [-1.4, -18.7, 1.5], [2.0, -18.5, 1.5]];
    const bloomParts: Part[] = blooms.map(([bx, by, s], i) => {
      const pts = closed(oval(U.x + bx, U.y + by, s, s * 0.82, 0, 10), 2);
      return { pts, tone: (x: number) => 0.04 + (i % 2 ? 0.3 : 0.2) * smooth(U.x + bx - s * 0.2, U.x + bx + s, x), w: 0.42 };
    });
    for (const p of [plinth, urnBody, urnLip, ...bloomParts.map((b) => b.pts)]) throwShadow(p, U.y);

    // The sundial on its baluster, a bird on its rim, and the cat that jumped for the bird.
    const S = { x: 36, y: 211 };
    const sPlinth = [pt(S.x - 7, S.y), pt(S.x - 7, S.y - 4.2), pt(S.x + 7, S.y - 4.2), pt(S.x + 7, S.y)];
    const prof: [number, number][] = [[0, 4.4], [1.6, 3.6], [5.6, 4.8], [9.2, 4.2], [13, 2.5], [16.4, 2.0], [18.6, 2.8], [20.2, 3.8], [21.4, 4.2]];
    const shaftPts = closed([...prof.map(([h, w]) => pt(S.x - w, S.y - 4.2 - h)), ...prof.slice().reverse().map(([h, w]) => pt(S.x + w, S.y - 4.2 - h))], 2);
    const dialY = S.y - 26.6;
    const dial = closed(oval(S.x, dialY, 9.2, 3.5, 0, 14), 2);
    const dialEdge = [pt(S.x - 9.2, dialY), pt(S.x + 9.2, dialY), pt(S.x + 9.1, dialY + 1.5), pt(S.x - 9.1, dialY + 1.5)];
    const gnomon = [pt(S.x + 0.6, dialY), pt(S.x - 6.4, dialY - 0.2), pt(S.x - 5.8, dialY - 6.8)];
    const sundialParts: Part[] = [
      { pts: sPlinth, tone: cyl(sPlinth, 0.14, 0.6), w: 0.65 },
      { pts: shaftPts, tone: cyl(shaftPts, 0.06, 0.7), w: 0.65 },
      { pts: dialEdge, tone: cyl(dialEdge, 0.3, 0.5), w: 0.55 },
      { pts: dial, tone: () => 0, w: 0.6 },
      { pts: gnomon, tone: cyl(gnomon, 0.1, 0.5), w: 0.5 },
    ];
    // The bird, small and stone, on the rim, looking the other way.
    const B0 = pt(S.x + 5.6, dialY - 0.8);
    const bird = closed([pt(B0.x + 4.2, B0.y - 1.0), pt(B0.x + 1.6, B0.y - 2.5), pt(B0.x - 0.8, B0.y - 3.0), pt(B0.x - 1.9, B0.y - 4.6), pt(B0.x - 3.1, B0.y - 4.9), pt(B0.x - 4.2, B0.y - 4.4), pt(B0.x - 3.3, B0.y - 3.9), pt(B0.x - 2.9, B0.y - 2.6), pt(B0.x - 1.8, B0.y - 0.6), pt(B0.x, B0.y + 0.1), pt(B0.x + 2.6, B0.y - 0.3)], 3);
    // The cat, launched from the gravel at the bird: rump cr, head along cu, belly along cv. Only the
    // toes of one hind foot still touch the ground.
    const lean = 41 * D2R;
    const cu = pt(-Math.cos(lean), -Math.sin(lean));
    const cv = pt(cu.y, -cu.x);
    const CL = 14.5;
    const cfoot = pt(S.x + 24, S.y + 1.6);
    const cr = pt(cfoot.x - CL * (-0.46 * cu.x + 0.35 * cv.x), cfoot.y - CL * (-0.46 * cu.y + 0.35 * cv.y));
    const ct = (a: number, b: number) => pt(cr.x + CL * (a * cu.x + b * cv.x), cr.y + CL * (a * cu.y + b * cv.y));
    const catBody = closed([
      ct(-0.02, -0.12), ct(0.3, -0.165), ct(0.62, -0.165), ct(0.82, -0.115), ct(0.92, -0.165), ct(0.95, -0.25), ct(0.975, -0.34),
      ct(1.02, -0.235), ct(1.065, -0.325), ct(1.1, -0.195), ct(1.16, -0.16), ct(1.245, -0.085), ct(1.19, -0.03), ct(1.06, 0.0),
      ct(1.2, -0.005), ct(1.45, 0.015), ct(1.46, 0.075), ct(1.22, 0.095), ct(0.97, 0.12),
      ct(0.7, 0.135), ct(0.42, 0.13), ct(0.2, 0.135), ct(0.05, 0.2), ct(-0.2, 0.29), ct(-0.44, 0.355), ct(-0.49, 0.32), ct(-0.27, 0.225), ct(-0.1, 0.1), ct(-0.06, 0.0),
    ], 2);
    const catTail = limb([ct(-0.03, -0.06), ct(-0.3, -0.15), ct(-0.58, -0.15), ct(-0.8, -0.28)], 0.12 * CL, 0.07 * CL, 3);
    const catFarLegs = limb([ct(1.0, 0.1), ct(1.2, 0.12), ct(1.4, 0.13)], 0.085 * CL, 0.06 * CL, 3);
    const catFarHind = limb([ct(0.14, 0.13), ct(-0.12, 0.29), ct(-0.4, 0.43)], 0.11 * CL, 0.06 * CL, 3);
    const catParts: Part[] = [
      { pts: catTail, tone: cyl(catTail, 0.18, 0.5), w: 0.5 },
      { pts: catFarLegs, tone: () => 0.52, w: 0.45 },
      { pts: catFarHind, tone: () => 0.5, w: 0.45 },
      { pts: catBody, tone: (x, y) => 0.04 + 0.3 * smooth(0.9, -0.3, ((x - cr.x) * cu.x + (y - cr.y) * cu.y) / CL) + 0.34 * smooth(0, 0.13, ((x - cr.x) * cv.x + (y - cr.y) * cv.y) / CL), w: 0.65 },
    ];
    for (const p of [sPlinth, shaftPts, dial, gnomon]) throwShadow(p, S.y);
    for (const p of [catBody, catTail]) throwShadow(p, cfoot.y);

    // ── The gravel, the beds and the lawns, and every shadow that falls on them.
    const mottle = noise2(29, 2.2);
    const surface = (X: number, Z: number) => {
      const m = Math.max(Math.abs(X), Math.abs(Z - BZ));
      const n = Math.round(mottle(X, Z) * 2) / 2;
      if (m <= EDGE) return 0.2 + 0.2 * n;
      if (m <= EDGE + 0.9 || Z < BZ - EDGE) return 0.06 + 0.05 * n;
      return 0.32 + 0.06 * smooth(12, 20, Z);
    };
    const onWalk = (x: number, y: number) => walkShadows.some((f) => f(x, y));
    const groundTone = (x: number, y: number) => {
      if (y > 176 && onWalk(x, y)) return 0;
      const h = cast(x, y);
      if (h.k !== GROUND) return 0;
      if (shadowAt(h.X, 0, h.Z)) return 0.64;
      return surface(h.X, h.Z);
    };
    out += toneRows(rowsBetween(arcBot + 0.5, IMG_B + 1, 1.1, 2.1, sub(r), 1.0), IMG.x - 1, IMG_R + 1, groundTone, { r: sub(r), step: 0.8 });
    // The shadows on the walk, cut along their length.
    out += toneLines([IMG.x - 1, 174, IMG.w + 2, IMG_B - 173], -24, 0.6, (x, y) => (onWalk(x, y) ? 0.8 : 0), { r: sub(r), wave: 0.04 });

    // ── The hedges, now stone: tops bare, faces toward the eye toned, the far faces on the left dark.
    const faceTone = (x: number, y: number) => {
      const h = cast(x, y);
      if (h.k === GROUND) return 0;
      const Y = EYE - ((y - HOR) * h.Z) / F;
      const sh = shadowAt(h.X, h.k === TOP ? HH : Math.max(0, Y), h.Z);
      if (h.k === TOP) return sh ? 0.58 : 0;
      if (h.k === DARK) return 0.86;
      if (h.k === LIT) return sh ? 0.62 : 0.1;
      return sh ? 0.72 : 0.46;
    };
    const boardTop = P(0, HH, BZ + EDGE).y - 0.5;
    const boardBot = P(0, 0, BZ - EDGE).y + 0.6;
    out += toneRows(rowsBetween(boardTop, boardBot, 0.6, 0.85, sub(r)), IMG.x - 1, IMG_R + 1, faceTone, { r: sub(r), step: 0.7, wave: 0.04 });
    // Their edges: the outline of the whole knot at the hedges' height, and the foot of every face we see.
    const polys: [number, number][][] = [[[-EDGE, -EDGE], [EDGE, -EDGE], [EDGE, EDGE], [-EDGE, EDGE]]];
    for (const [ro, ri] of [[RINGS[0], RINGS[1]], [RINGS[1], RINGS[2]]]) {
      for (const su of [-1, 1]) for (const sv of [-1, 1]) polys.push([[A, ri + A], [ri + A, ri + A], [ri + A, A], [ro - A, A], [ro - A, ro - A], [A, ro - A]].map(([u, v]) => [u * su, v * sv] as [number, number]));
    }
    const cIn = RINGS[2] - A;
    polys.push([[-cIn, -cIn], [cIn, -cIn], [cIn, cIn], [-cIn, cIn]]);
    const edgeW = [0.3, 0.42, 0.56];
    const edgeD = ['', '', ''];
    const cls = (Z: number) => (Z < 7 ? 2 : Z < 10.5 ? 1 : 0);
    const seg = (a: Pt, b: Pt, c: number) => {
      edgeD[c] += `M${P1(a)}L${P1(b)}`;
    };
    const seen = (u: number, v: number, nu: number, nv: number) => {
      const q = P(u + nu * 0.05, 0, BZ + v + nv * 0.05);
      return cast(q.x, q.y).k === GROUND;
    };
    for (const pts of polys) {
      for (let i = 0; i < pts.length; i++) {
        const [u0, v0] = pts[i];
        const [u1, v1] = pts[(i + 1) % pts.length];
        const mu = (u0 + u1) / 2;
        const mv = (v0 + v1) / 2;
        const len = Math.hypot(u1 - u0, v1 - v0);
        let nu = (v1 - v0) / len;
        let nv = -(u1 - u0) / len;
        if (inHedge(mu + nu * 0.05, mv + nv * 0.05)) {
          nu = -nu;
          nv = -nv;
        }
        const zc = cls(BZ + mv);
        seg(P(u0, HH, BZ + v0), P(u1, HH, BZ + v1), zc);
        // Is the face hanging from this edge turned toward the eye?
        if (nu * (0 - mu) + nv * (-BZ - mv) <= 0) continue;
        const steps = Math.max(2, Math.ceil(len / 0.15));
        let from: [number, number] | null = null;
        for (let k = 0; k <= steps; k++) {
          const u = u0 + ((u1 - u0) * k) / steps;
          const v = v0 + ((v1 - v0) * k) / steps;
          const vis = seen(u, v, nu, nv);
          if (vis && !from) from = [u, v];
          if ((!vis || k === steps) && from) {
            seg(P(from[0], 0, BZ + from[1]), P(u, 0, BZ + v), Math.max(0, zc - 1));
            from = null;
          }
        }
        for (const [u, v] of [[u0, v0], [u1, v1]]) if (seen(u, v, nu, nv)) seg(P(u, 0, BZ + v), P(u, HH, BZ + v), 0);
      }
    }
    out += edgeD.map((d, k) => stroke(d, edgeW[k])).join('');
    // A few cracks in the nearer hedges, where they turned.
    let cracks = '';
    for (const [u, v, s] of [[-1.2, -4 - A, 1], [2.1, -4 - A, -1], [-0.9, -2.85 - A, 1], [3.2, -4 - A, 1]] as const) {
      const a = P(u, HH, BZ + v);
      const b = P(u, 0.02, BZ + v);
      cracks += path1([a, pt(a.x + s * 0.6, a.y + (b.y - a.y) * 0.35), pt(a.x - s * 0.2, a.y + (b.y - a.y) * 0.6), pt(a.x + s * 0.5, b.y)]);
    }
    out += stroke(cracks, 0.28);
    // The mill along the near middle line has scored, and the line is cut into the stone, end to end.
    const g0 = P(-RINGS[1], HH, BZ - RINGS[1]);
    const g1 = P(RINGS[1], HH, BZ - RINGS[1]);
    out += stroke(`M${P1(g0)}L${P1(g1)}`, 0.5) + stroke(`M${n1(g0.x + 1)} ${n1(g0.y - 0.42)}L${n1(g1.x - 1)} ${n1(g1.y - 0.42)}`, 0.22);

    // Birds that had settled on the clipped box, and were set with it.
    const perch = (u: number, v: number, s2: number, face: 1 | -1): Part => {
      const b = P(u, HH, BZ + v);
      const k = (F * s2) / (BZ + v);
      const q = (a: number, c: number) => pt(b.x + face * a * k, b.y + c * k);
      const pts = [q(0.5, -0.12), q(0.19, -0.3), q(-0.1, -0.36), q(-0.23, -0.55), q(-0.37, -0.58), q(-0.5, -0.52), q(-0.39, -0.46), q(-0.35, -0.31), q(-0.21, -0.07), q(0, 0.01), q(0.31, -0.04)];
      return { pts, tone: cyl(pts, 0.04, 0.6), w: 0.42 };
    };
    for (const pb of [perch(0.85, -4, 0.26, 1), perch(1.32, -4, 0.24, -1), perch(2.85, -1.05, 0.24, 1)]) out += statue([pb], '', sub(r), 84, 0.55);

    // ── The stones on their points.
    const ballMark = (b: { X: number; Y: number; Z: number }, k: number) => {
      const c = P(b.X, b.Y, b.Z);
      const rad = (F * BALL_R) / b.Z;
      let m = `<circle cx="${n1(c.x)}" cy="${n1(c.y)}" r="${n1(rad)}" fill="${PAPER}" stroke="${LAC}" stroke-width="${W2(Math.max(0.3, rad * 0.08))}"/>`;
      if (k === 0) m += washOf(lichen([[c.x - rad * 0.35, c.y - rad * 0.45, rad * 0.3]], sub(r)));
      const hx = c.x - rad * 0.38;
      const hy = c.y - rad * 0.42;
      const rings: Pt[][] = [];
      for (let rr = rad * 0.5; rr < rad * 1.5; rr += Math.max(0.62, rad * 0.16)) rings.push(circlePts(hx, hy, rr, -30, 135, Math.max(6, Math.round(rr * 1.5))));
      const ballTone = (x: number, y: number) => {
        const nx = (x - c.x) / rad;
        const ny = (y - c.y) / rad;
        const d = nx * nx + ny * ny;
        if (d > 0.92) return 0;
        const nz = Math.sqrt(1 - d);
        return Math.max(0, 0.8 * (1 - (nx * LIGHT3[0] + ny * LIGHT3[1] + nz * LIGHT3[2])) - 0.1);
      };
      m += toneCurves(rings, ballTone, Math.min(0.62, rad * 0.14));
      const a0 = -35 * D2R;
      const a1 = 140 * D2R;
      m += stroke(`M${n1(c.x + Math.cos(a0) * rad)} ${n1(c.y + Math.sin(a0) * rad)}A${n1(rad)} ${n1(rad)} 0 0 1 ${n1(c.x + Math.cos(a1) * rad)} ${n1(c.y + Math.sin(a1) * rad)}`, Math.max(0.45, rad * 0.17));
      return m;
    };
    const order = SPHERES.map((s, i) => ({ s, i })).sort((a, b) => b.s.Z - a.s.Z);
    for (const { s, i } of order) if (s.Z > BZ) out += ballMark(s, i);

    // ── The fountain, in the court at the middle of the board.
    const fp = (rad: number, Y: number, deg: number) => P(rad * Math.cos(deg * D2R), Y, BZ + rad * Math.sin(deg * D2R));
    const ringPts = (rad: number, Y: number, a0 = 0, a1 = 360, n = 36) => Array.from({ length: n + 1 }, (_, i) => fp(rad, Y, a0 + ((a1 - a0) * i) / n));
    const rimOut = ringPts(RB, YB);
    const rimIn = ringPts(RB - 0.12, YB, 0, 360, 30);
    const wall = [...ringPts(RB, YB, 180, 360, 20), ...ringPts(RB, 0, 360, 180, 20)];
    const farWall = [...ringPts(RB - 0.12, YB, 0, 180, 16), ...ringPts(RB - 0.12, YW, 180, 0, 16)];
    out += fillP(path1(orient(rimOut), true) + path1(orient(wall), true), PAPER);
    const water = inPoly(ringPts(RB - 0.12, YW, 0, 360, 30));
    const inRimIn = inPoly(rimIn);
    const inFar = inPoly(farWall);
    const inWall = inPoly(wall);
    const wl = fp(RB, YB, 180).x;
    const wr = fp(RB, YB, 0).x;
    const basinTone = (x: number, y: number) => {
      if (inWall(x, y)) return 0.12 + 0.62 * smooth(wl + 2, wr + 0.5, x);
      if (!inRimIn(x, y)) return 0;
      if (inFar(x, y)) return 0.55;
      if (water(x, y)) {
        const q = onPlane(x, y, YW);
        return shadowAt(q.X, YW, q.Z) ? 0.62 : 0.1 + 0.22 * smooth(wl, wr, x);
      }
      return 0;
    };
    const fb = fp(RB, 0, 270).y + 0.5;
    out += toneRows(rowsBetween(fp(RB, YB, 90).y - 0.5, fb, 0.62, 0.66, sub(r)), wl - 1, wr + 1, basinTone, { r: sub(r), step: 0.6, wave: 0.03 });
    // A sheaf of jets thrown up out of the bowl, arching over and falling into the basin, the far ones
    // first; each lands in a splash of stone, with its rings cut in the water round it.
    const jets = [60, 120, 0, 180, 240, 300];
    const LIP = 1.16;
    const side = (phi: number) => Math.abs(Math.sin(phi * D2R)) < 0.1;
    const reach = (phi: number) => (side(phi) ? 1.18 : 1.06);
    const jetSpine = (phi: number) => Array.from({ length: 8 }, (_, i) => {
      const t = i / 7;
      const b = side(phi) ? 3.3 : 4.1;
      return fp(0.06 + (reach(phi) - 0.06) * t, LIP + b * t - (b + LIP - YW) * t * t, phi);
    });
    const landing = (phi: number) => fp(reach(phi), YW, phi);
    let ripples = '';
    for (const phi of jets) {
      const c = landing(phi);
      const Zc = BZ + reach(phi) * Math.sin(phi * D2R);
      for (const rr of [0.1, 0.18]) {
        const rx = (F * rr) / Zc;
        const ry = (rx * (EYE - YW)) / Zc;
        ripples += `M${n1(c.x - rx)} ${n1(c.y)}a${n1(rx)} ${n1(ry)} 0 1 0 ${n1(2 * rx)} 0a${n1(rx)} ${n1(ry)} 0 1 0 ${n1(-2 * rx)} 0`;
      }
    }
    out += stroke(ripples, 0.22);
    const acc = newInk();
    inkLine(acc, rimOut.slice(0, -1), 0.72);
    out += stroke(path1(rimIn, true), 0.38) + emitInk(acc);
    out += stroke(curve1(ringPts(RB, 0, 180, 360, 12)), 0.55) + stroke(`M${P1(fp(RB, YB, 180))}L${P1(fp(RB, 0, 180))}`, 0.45) + stroke(`M${P1(fp(RB, YB, 0))}L${P1(fp(RB, 0, 0))}`, 0.75);
    const SW0 = (F * 0.08) / BZ;
    const SW1 = (F * 0.05) / BZ;
    const backJets = jets.filter((a) => Math.sin(a * D2R) > 0.01);
    const nearJets = jets.filter((a) => Math.sin(a * D2R) <= 0.01);
    out += streams(backJets.map(jetSpine), SW0, SW1, sub(r));
    out += crowns(backJets.map((phi) => [landing(phi), 1.3] as const), sub(r));
    // The pedestal, turned like a baluster, and the shallow bowl it bears, its overflow hanging from
    // the lip in stone tongues.
    const prof2: [number, number][] = [[YW, 0.27], [0.47, 0.22], [0.56, 0.15], [0.72, 0.12], [0.84, 0.16], [0.92, 0.19], [0.98, 0.13], [1.02, 0.1], [1.06, 0.15]];
    const ped = closed([...prof2.map(([Y, w]) => P(w, Y, BZ)), ...prof2.slice().reverse().map(([Y, w]) => P(-w, Y, BZ))], 2);
    const bowlUnder = closed([P(-0.14, 1.03, BZ - 0.12), P(-0.32, 1.08, BZ - 0.22), P(-0.44, 1.13, BZ - 0.2), P(-0.48, LIP, BZ), P(0.48, LIP, BZ), P(0.44, 1.13, BZ - 0.2), P(0.32, 1.08, BZ - 0.22), P(0.14, 1.03, BZ - 0.12)], 2);
    const bowlTop = ringPts(0.48, LIP, 0, 360, 20).slice(0, -1);
    const lipPts: Pt[] = [];
    const tipPts: Pt[] = [];
    for (let i = 0; i <= 36; i++) {
      const phi = 180 + i * 5;
      const k = (0.5 + 0.5 * Math.cos((i * Math.PI) / 2)) ** 2;
      lipPts.push(fp(0.48, LIP, phi));
      tipPts.push(fp(0.47, LIP - 0.03 - 0.12 * k * (0.65 + 0.35 * r()), phi));
    }
    const fringe = [...lipPts, ...tipPts.reverse()];
    out += statue([
      { pts: ped, tone: cyl(ped, 0.08, 0.72), w: 0.55 },
      { pts: bowlUnder, tone: cyl(bowlUnder, 0.36, 0.5), w: 0.6 },
      { pts: bowlTop, tone: (x) => 0.04 + 0.26 * smooth(VX - 2, VX + 6, x), w: 0.55 },
      { pts: fringe, tone: cyl(fringe, 0.06, 0.5, 0.4), w: 0.45 },
    ], '', sub(r), 90, 0.5);
    // Where the jet boiled up out of the bowl, the boil has set like the clouds.
    const bc = P(0, LIP, BZ);
    const boil: Cloud = {
      base: bc.y + 0.2,
      lumps: [
        { x: VX, y: bc.y - 1.1, r: 1.7, z: 1 },
        { x: VX - 2, y: bc.y - 0.6, r: 1.2, z: 0 },
        { x: VX + 2.1, y: bc.y - 0.7, r: 1.3, z: 0.3 },
      ],
    };
    // The middle jet, highest, stopped at the top of its rise.
    const top = P(0, 2.32, BZ);
    out += streams([[P(0, 1.2, BZ), P(0, 1.75, BZ), top]], SW0 * 1.25, SW0 * 0.95, sub(r));
    out += `<path d="M${n1(top.x - 0.95)} ${n1(top.y + 0.2)}a.95 .8 0 1 1 1.9 0Z" fill="${PAPER}" stroke="${LAC}" stroke-width="0.34"/>`;
    out += streams(nearJets.map(jetSpine), SW0, SW1, sub(r));
    // Spray, stopped where it was flung.
    let spray = '';
    for (const phi of [0, 60, 120, 180, 240, 300]) {
      for (const t of [0.5, 0.7]) {
        const q = jetSpine(phi)[Math.round(t * 7)];
        const dx = (phi === 0 || phi > 270 ? 1 : phi === 180 || (phi > 90 && phi < 270) ? -1 : 0) * (1.2 + r() * 0.8);
        const rr = 0.32 + r() * 0.16;
        spray += `M${n1(q.x + dx - rr)} ${n1(q.y + r() * 1.4 - 0.4)}a${n1(rr)} ${n1(rr)} 0 1 0 ${n1(2 * rr)} 0a${n1(rr)} ${n1(rr)} 0 1 0 ${n1(-2 * rr)} 0`;
      }
    }
    out += fillP(spray, PAPER, ` stroke="${LAC}" stroke-width="0.28"`);
    out += crowns(nearJets.map((phi) => [landing(phi), 1.4] as const), sub(r));
    out += fillP(path1(cloudOutline(boil), true), PAPER) + stoneCloud(boil, sub(r), '', { soffit: false, marks: 4, w: 0.55, step: 0.62, max: 0.42 });
    // The court's near hedge stands in front of the basin: it is cut again over it.
    {
      const v0 = -RINGS[2] - A;
      const v1 = -RINGS[2] + A;
      const u0 = -RINGS[2] - A;
      const u1 = RINGS[2] + A;
      const topFace = [P(u0, HH, BZ + v0), P(u1, HH, BZ + v0), P(u1, HH, BZ + v1), P(u0, HH, BZ + v1)];
      const frontFace = [P(u0, 0, BZ + v0), P(u1, 0, BZ + v0), P(u1, HH, BZ + v0), P(u0, HH, BZ + v0)];
      out += fillP(path1(topFace, true) + path1(frontFace, true), PAPER);
      const inF = inPoly(frontFace);
      out += toneRows(rowsBetween(topFace[0].y, frontFace[0].y, 0.5, 0.5), topFace[0].x - 1, topFace[1].x + 1, (x, y) => (inF(x, y) ? 0.46 : 0), { r: sub(r), step: 0.7, wave: 0.04 });
      out += stroke(path1([...topFace, topFace[0]]) + path1([frontFace[0], frontFace[1]]) + path1([frontFace[3], frontFace[0]]) + path1([frontFace[1], frontFace[2]]), 0.45);
    }
    // The nearer stones.
    for (const { s, i } of order) if (s.Z <= BZ) out += ballMark(s, i);

    // ── The practitioner, the one thing here still moving, levering at a stone that will not come up.
    const pf = P(PRAC.X, 0, PRAC.Z);
    const ph = (F * 1.8) / PRAC.Z;
    const who = posed({ x: pf.x, y: pf.y, h: ph, face: -1, lean: 22, stance: 'stride', hat: 'top', light: -1, near: [pt(0.1, 0.1), pt(0.18, 0.2)], far: [pt(0.07, 0.11), pt(0.16, 0.215)] }, sub(r));
    const target = P(BALLS[0][0], HH + 0.04, BZ + BALLS[0][1]);
    const hand = who.near;
    out += fillP(band([pt(target.x + 2.6, target.y + 1.4), pt(target.x + 4.2, target.y + 1.3), pt(target.x + 3.6, target.y + 0.1)], () => 1.1));
    out += fillP(band([pt(target.x + 1.4, target.y + 0.2), pt(hand.x + (hand.x - target.x) * 0.12, hand.y + (hand.y - target.y) * 0.12)], (t) => 0.95 * (1 - t * 0.2)));
    out += who.markup;

    // ── The walk: a scatter of gravel, thicker about the feet of things.
    let gr = grit(100, 207, 82, 12, 90, sub(r), 0.9);
    gr += grit(G.x - 2, G.y + 1, 12, 3, 22, sub(r), 1.4);
    gr += grit(S.x + 6, S.y + 1, 16, 3, 22, sub(r), 1.4);
    out += stroke(gr, 0.34, LAC, ' opacity="0.8"');

    // ── The sundial and the cat. The dial's shadow is not the sun's: it is cut into the face.
    out += statue(catParts.slice(0, 3), '', sub(r));
    out += statue(sundialParts, '', sub(r));
    // The shadow is a V-groove: its far side dark, its near side a thin lit face of bare stone.
    out += fillP(path1([pt(S.x + 0.4, dialY + 0.15), pt(S.x + 7.6, dialY + 1.7), pt(S.x + 5, dialY + 2.75)], true));
    out += stroke(path1([pt(S.x + 1.3, dialY + 0.55), pt(S.x + 6.6, dialY + 2.05)]), 0.35, PAPER);
    let hours = '';
    for (let i = 0; i <= 12; i++) {
      const a = (180 - i * 15) * D2R;
      const q0 = pt(S.x + Math.cos(a) * 7.6, dialY + Math.sin(a) * 2.85);
      const q1 = pt(S.x + Math.cos(a) * 8.5, dialY + Math.sin(a) * 3.25);
      hours += `M${P1(q0)}L${P1(q1)}`;
    }
    out += stroke(hours, 0.3);
    out += statue([{ pts: bird, tone: cyl(bird, 0.04, 0.58), w: 0.5 }], '', sub(r));
    out += `<circle cx="${n1(B0.x - 2.6)}" cy="${n1(B0.y - 4.1)}" r="0.3" fill="${LAC}"/>`;
    out += statue(catParts.slice(3), '', sub(r));
    const eye = ct(1.13, -0.13);
    out += `<circle cx="${n1(eye.x)}" cy="${n1(eye.y)}" r="0.35" fill="${LAC}"/>`;

    // ── The urn and the gardener, and the stream between them that will not finish falling.
    out += statue([...urnParts, ...bloomParts], '', sub(r));
    // Each bloom a carved rose: a curl wound in to its heart.
    let hearts = '';
    for (const [bx, by, s] of blooms) {
      hearts += curve1(Array.from({ length: 7 }, (_, i) => {
        const th = 0.4 + (i / 6) * Math.PI * 1.7;
        const rho = s * (0.68 - (0.5 * i) / 6);
        return pt(U.x + bx + Math.cos(th) * rho, U.y + by + Math.sin(th) * rho * 0.85);
      }));
    }
    out += stroke(hearts, 0.3);
    const gl0 = (lx: number, ly: number, s: number): [number, number, number] => [g(lx, ly).x, g(lx, ly).y, s];
    const lichG = washOf(lichen([gl0(0.05, -1.0, 1.8), gl0(0.03, -0.8, 1.6), gl0(0.27, -0.69, 1.3)], sub(r)));
    out += statue(gParts, lichG, sub(r), 84, 0.78);
    const stream = [g(sTip[0], sTip[1]), g(sTip[0] + 0.07, sTip[1] - 0.006), g(sTip[0] + 0.14, sTip[1] + 0.028), g(0.735, -0.47), g(0.795, -0.375)];
    out += streams([stream], 0.026 * G.h, 0.017 * G.h, sub(r));
    // One drop that left the stream, and stayed.
    const dq = g(0.69, -0.555);
    out += `<path d="M${n1(dq.x)} ${n1(dq.y - 0.9)}q.75 .95 .55 1.35a.6 .6 0 0 1 -1.1 0q-.2 -.4 .55 -1.35Z" fill="${PAPER}" stroke="${LAC}" stroke-width="0.3"/>`;
    out += crowns([[g(0.8, -0.37), 2.1]], sub(r));
    return `<g fill="none" stroke-linecap="round" stroke-linejoin="round">${out}</g>`;
  },
};
