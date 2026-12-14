import { INK } from '../palette';
import { jit, type Pt, type Rand } from '../rough';
import { EVEN, arcPts, blob, curve, lines, n2, noise2, pen, poly, pt, resample, rowsBetween, smooth, solid, spline, toneRows } from '../ink';
import { sub } from '../motifs';
import { IMG, IMG_R, IMG_B, type PlateDef } from './frame';

/**
 * The Guttering Fire. A nine-light girandole in turned brass on a dark table, seen from low down,
 * the way a child sees a sideboard. Eight of its candles have just gone out and are smoking; the
 * ninth, burned almost to the socket, is the only light in the room. Every smoke leans toward it,
 * the ones above bending down against all sense, as if they meant to catch it again. They will not:
 * the flame stands perfectly straight, so there is no draft, and the moths go round it.
 */

const PAPER = INK.bone;
const SX = 74; // the candelabrum's axis
const EYE = 166; // eye level: a little above the table top
const DIST = 360; // how far the eye stands off, for the tilt of every ring
const tilt = (y: number) => (y - EYE) / DIST;
const TABLE_BACK = 186;
const TABLE_FRONT = 195;
const EDGE = 200;

/** The one flame, a little in front of the candelabrum's plane. */
const FLAME = pt(112, 99);
const FZ = 12;

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

/* ───────────── light ───────────── */

function light(px: number, py: number, pz: number, nx: number, ny: number, nz: number, reach = 44) {
  const lx0 = FLAME.x - px;
  const ly0 = FLAME.y - py;
  const lz0 = FZ - pz;
  const d = Math.hypot(lx0, ly0, lz0) || 1;
  const lx = lx0 / d;
  const ly = ly0 / d;
  const lz = lz0 / d;
  const diff = Math.max(0, nx * lx + ny * ly + nz * lz);
  const hx = lx;
  const hy = ly;
  const hz = lz + 1;
  const hl = Math.hypot(hx, hy, hz) || 1;
  const spec = Math.max(0, (nx * hx + ny * hy + nz * hz) / hl);
  const fall = 1 / (1 + (d / reach) ** 2);
  return { diff, spec, fall, d };
}

/** Polished brass in a dark room: dark nearly everywhere, the flame's own reflection a hard glint. */
function brassTone(px: number, py: number, pz: number, nx: number, ny: number, nz: number): number {
  const { diff, spec, fall } = light(px, py, pz, nx, ny, nz, 62);
  const f = 0.3 + 0.7 * fall;
  const glint = spec ** 22;
  const sheen = spec ** 5 * f;
  return clamp01(0.95 - 0.42 * diff * f - 0.45 * sheen - 1.4 * glint);
}

/**
 * Brass as an engraver cuts it rather than as light falls on it: every turned piece has its streak,
 * where it gives back the flame, a dark core beside it and a little light at the far edge. `spec`
 * here is measured with the flame taken as nearly level with the point, so that an upright piece
 * has its streak too; each piece then scales it to its own brightest, so each has one.
 */
function brassLight(px: number, py: number, pz: number, nx: number, ny: number, nz: number) {
  const lx0 = FLAME.x - px;
  const ly0 = FLAME.y - py;
  const lz0 = FZ - pz;
  const d = Math.hypot(lx0, ly0, lz0) || 1;
  const diff = Math.max(0, (nx * lx0 + ny * ly0 + nz * lz0) / d);
  const ly1 = ly0 * 0.3;
  const d1 = Math.hypot(lx0, ly1, lz0) || 1;
  const hx = lx0 / d1;
  const hy = ly1 / d1;
  const hz = lz0 / d1 + 1;
  const spec = Math.max(0, (nx * hx + ny * hy + nz * hz) / (Math.hypot(hx, hy, hz) || 1));
  const f = 0.3 + 0.7 / (1 + (d / 62) ** 2);
  return { diff, spec, f };
}

function brassMix(diff: number, s: number, f: number, edge: number): number {
  const streak = s ** 40;
  const sheen = s ** 6;
  // edge: 1 at the limb away from the flame, where the room gives back a little light.
  return clamp01(0.98 - 0.28 * diff * f - 0.5 * sheen * f - 1.15 * streak * (0.3 + 0.7 * f) - 0.22 * edge);
}

/** Wax: matte and a little translucent, white by the flame and going gray away from it. */
function waxTone(px: number, py: number, pz: number, nx: number, ny: number, nz: number): number {
  const { diff, fall } = light(px, py, pz, nx, ny, nz);
  return clamp01(0.88 - 0.95 * diff * (0.25 + 0.75 * fall) - 0.35 * fall);
}

/* ───────────── tools of this plate ───────────── */

/** A grid over the picture, two cells to the unit: where things stand, and where smoke is. */
class Grid {
  static readonly RES = 2;
  readonly cols = Math.ceil(IMG.w * Grid.RES) + 2;
  readonly rows = Math.ceil(IMG.h * Grid.RES) + 2;
  readonly v = new Float32Array(this.cols * this.rows);
  get(x: number, y: number): number {
    const i = Math.floor((x - IMG.x) * Grid.RES);
    const j = Math.floor((y - IMG.y) * Grid.RES);
    if (i < 0 || j < 0 || i >= this.cols || j >= this.rows) return 0;
    return this.v[j * this.cols + i];
  }
  /** Within `r` of anything marked. */
  near(x: number, y: number, r: number): boolean {
    return this.get(x, y) > 0.5 || this.get(x - r, y) > 0.5 || this.get(x + r, y) > 0.5 || this.get(x, y - r) > 0.5 || this.get(x, y + r) > 0.5;
  }
  poly(pts: readonly Pt[], v = 1) {
    let y0 = Infinity;
    let y1 = -Infinity;
    for (const p of pts) { y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); }
    const j0 = Math.max(0, Math.floor((y0 - IMG.y) * Grid.RES));
    const j1 = Math.min(this.rows - 1, Math.ceil((y1 - IMG.y) * Grid.RES));
    for (let j = j0; j <= j1; j++) {
      const yc = IMG.y + (j + 0.5) / Grid.RES;
      const xs: number[] = [];
      for (let a = 0, b = pts.length - 1; a < pts.length; b = a++) {
        const p = pts[a];
        const q = pts[b];
        if ((p.y > yc) !== (q.y > yc)) xs.push(p.x + ((yc - p.y) * (q.x - p.x)) / (q.y - p.y));
      }
      xs.sort((m, n) => m - n);
      for (let k = 0; k + 1 < xs.length; k += 2) {
        const i0 = Math.max(0, Math.ceil((xs[k] - IMG.x) * Grid.RES - 0.5));
        const i1 = Math.min(this.cols - 1, Math.floor((xs[k + 1] - IMG.x) * Grid.RES - 0.5));
        for (let i = i0; i <= i1; i++) {
          const at = j * this.cols + i;
          if (this.v[at] < v) this.v[at] = v;
        }
      }
    }
  }
  /** A soft round stamp, strongest in the middle. */
  disc(cx: number, cy: number, radius: number, v = 1) {
    const i0 = Math.max(0, Math.floor((cx - radius - IMG.x) * Grid.RES));
    const i1 = Math.min(this.cols - 1, Math.ceil((cx + radius - IMG.x) * Grid.RES));
    const j0 = Math.max(0, Math.floor((cy - radius - IMG.y) * Grid.RES));
    const j1 = Math.min(this.rows - 1, Math.ceil((cy + radius - IMG.y) * Grid.RES));
    for (let j = j0; j <= j1; j++) {
      for (let i = i0; i <= i1; i++) {
        const x = IMG.x + (i + 0.5) / Grid.RES;
        const y = IMG.y + (j + 0.5) / Grid.RES;
        const d = Math.hypot(x - cx, y - cy) / radius;
        if (d >= 1) continue;
        const s = v * (1 - d * d);
        const at = j * this.cols + i;
        if (this.v[at] < s) this.v[at] = s;
      }
    }
  }
}

/** The depths of cut for lines that follow a form; each run of line is printed at one of them. */
const CUTS = [0.13, 0.18, 0.24, 0.31, 0.39, 0.48, 0.58, 0.7, 0.84, 1.0] as const;

/** Collects lines whose width follows the tone, and prints them as one path per depth of cut. */
class Graver {
  private d: string[] = CUTS.map(() => '');
  private c = -1;
  private run: Pt[] = [];
  to(x: number, y: number, w: number) {
    if (w < 0.1) { this.lift(); return; }
    let c = 0;
    while (c < CUTS.length - 1 && (CUTS[c] + CUTS[c + 1]) / 2 < w) c++;
    if (c !== this.c) {
      const last = this.run[this.run.length - 1];
      this.flush();
      if (last) this.run.push(last);
      this.c = c;
    }
    this.run.push(pt(x, y));
  }
  lift() { this.flush(); this.c = -1; }
  private flush() {
    if (this.c >= 0 && this.run.length > 1) this.d[this.c] += rel1(straighten(this.run));
    this.run = [];
  }
  print(): string {
    this.lift();
    const body = this.d.map((d, c) => (d ? `<path d="${d}" stroke-width="${CUTS[c]}"/>` : '')).join('');
    return body ? `<g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">${body}</g>` : '';
  }
}

/**
 * A layer of like things that never overlap one another (all the candles, all the dishes): their
 * paper, their lines and their touches of solid ink are each printed once for the lot.
 */
class Layer {
  readonly g = new Graver();
  private fills = new Map<string, string>();
  private strokes = new Map<string, string>();
  private shapes = new Map<string, string>();
  private solids = '';
  /** A shape in paper, with a margin of paper `w` wide round it. */
  fill(d: string, w: number) { const k = w.toFixed(2); this.fills.set(k, (this.fills.get(k) ?? '') + d); }
  /** A line of width `w`. */
  line(d: string, w: number, color = 'currentColor') { if (!d) return; const k = `${color}|${w.toFixed(2)}`; this.strokes.set(k, (this.strokes.get(k) ?? '') + d); }
  /** A shape in paper edged with a line of width `w`, over everything else in the layer. */
  shape(d: string, w: number) { if (!d) return; const k = w.toFixed(2); this.shapes.set(k, (this.shapes.get(k) ?? '') + d); }
  solid(d: string) { this.solids += d; }
  print(): string {
    let out = '';
    for (const [w, d] of this.fills) out += halo(d, Number(w));
    out += this.g.print();
    for (const [k, d] of this.strokes) { const [color, w] = k.split('|'); out += lines(d, Number(w), color); }
    if (this.solids) out += solid(this.solids, 'currentColor');
    for (const [w, d] of this.shapes) out += `<path d="${d}" fill="${PAPER}" stroke="currentColor" stroke-width="${Number(w)}"/>`;
    return out;
  }
}

/**
 * A ruled tint, as the engravers' ruling machine cut one: dead straight lines, level (`h`) or upright
 * (`v`), each swelling and thinning with `tone`, printed as one path per depth of cut in the
 * shortest notation the page allows.
 */
function ruled(at: readonly number[], axis: 'h' | 'v', from: number, to: number, tone: (x: number, y: number) => number, max: number, r: Rand, step = 0.6, hidden?: (x: number, y: number) => boolean): string {
  const d: string[] = CUTS.map(() => '');
  const cur: { line: number; pos: number }[] = CUTS.map(() => ({ line: -1, pos: 0 }));
  const r1 = (v: number) => Math.round(v * 10) / 10;
  const fmt = (v: number) => r1(v).toString();
  at.forEach((c, li) => {
    let cls = -1;
    let start = 0;
    // Each line cut a hair heavier or lighter than its neighbours, as a hand-turned machine cuts them.
    const lean = (r() - 0.5) * 0.07;
    const close = (end: number) => {
      if (cls < 0) return;
      const a = r1(start);
      const b = r1(end);
      if (b - a >= 0.25) {
        const k = cur[cls];
        const move = k.line === li ? `${axis === 'h' ? 'm' : 'm0 '}${fmt(a - k.pos)}${axis === 'h' ? ' 0' : ''}` : axis === 'h' ? `M${fmt(a)} ${fmt(c)}` : `M${fmt(c)} ${fmt(a)}`;
        d[cls] += `${move}${axis}${fmt(b - a)}`;
        k.line = li;
        k.pos = b;
      }
      cls = -1;
    };
    for (let s = from; s <= to + 0.01; s += step) {
      // Behind something, the line runs on as it was: no one will see it change.
      if (hidden && (axis === 'h' ? hidden(s, c) : hidden(c, s))) continue;
      const v0 = axis === 'h' ? tone(s, c) : tone(c, s);
      const v = v0 > 0 ? clamp01(v0 + lean) : 0;
      const w = max * v;
      if (w < 0.1) { close(s); continue; }
      let k = 0;
      while (k < CUTS.length - 1 && (CUTS[k] + CUTS[k + 1]) / 2 < w) k++;
      if (k !== cls) { close(s); cls = k; start = s; }
    }
    close(to);
  });
  const body = d.map((p, k) => (p ? `<path d="${p}" stroke-width="${CUTS[k]}"/>` : '')).join('');
  return body ? `<g fill="none" stroke="currentColor" stroke-linecap="round">${body}</g>` : '';
}

/** A number of tenths, written as briefly as SVG allows: 4 is ".4", -15 is "-1.5". */
function tenths(n: number): string {
  if (n === 0) return '0';
  const a = Math.abs(n);
  return (n < 0 ? '-' : '') + (a < 10 ? '.' + a : a % 10 === 0 ? String(a / 10) : (a / 10).toFixed(1));
}

/** A polyline to a tenth of a unit, each step after the first written relative to the last. */
function rel1(pts: readonly Pt[]): string {
  if (!pts.length) return '';
  let X = Math.round(pts[0].x * 10);
  let Y = Math.round(pts[0].y * 10);
  let d = `M${tenths(X)} ${tenths(Y)}`;
  let first = true;
  for (let i = 1; i < pts.length; i++) {
    const x = Math.round(pts[i].x * 10);
    const y = Math.round(pts[i].y * 10);
    if (x === X && y === Y) continue;
    const a = tenths(x - X);
    const b = tenths(y - Y);
    d += (first ? 'l' : a[0] === '-' ? '' : ' ') + a + (b[0] === '-' ? '' : ' ') + b;
    first = false;
    X = x;
    Y = y;
  }
  return first ? '' : d;
}

function straighten(pts: Pt[]): Pt[] {
  if (pts.length <= 2) return pts;
  const out: Pt[] = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) {
    const a = out[out.length - 1];
    const b = pts[i + 1];
    const p = pts[i];
    const vx = b.x - a.x;
    const vy = b.y - a.y;
    const len = Math.hypot(vx, vy) || 1;
    if (Math.abs((p.x - a.x) * vy - (p.y - a.y) * vx) / len > 0.14) out.push(p);
  }
  out.push(pts[pts.length - 1]);
  return out;
}

/** Fewer points along an outline, keeping its corners. */
function simplify(pts: readonly Pt[], tol = 0.07): Pt[] {
  if (pts.length < 3) return [...pts];
  const keep = new Uint8Array(pts.length);
  keep[0] = 1;
  keep[pts.length - 1] = 1;
  const stack: [number, number][] = [[0, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop()!;
    const A = pts[a];
    const B = pts[b];
    const vx = B.x - A.x;
    const vy = B.y - A.y;
    const L = Math.hypot(vx, vy) || 1e-9;
    let best = -1;
    let bd = tol;
    for (let i = a + 1; i < b; i++) {
      const d = Math.abs((pts[i].x - A.x) * vy - (pts[i].y - A.y) * vx) / L;
      if (d > bd) { bd = d; best = i; }
    }
    if (best > 0) { keep[best] = 1; stack.push([a, best], [best, b]); }
  }
  return pts.filter((_, i) => keep[i]);
}

const mirror = (p: Pt) => pt(2 * SX - p.x, p.y);

/** A shape filled with paper and edged with a little more of it: the white an engraver leaves round a thing. */
const halo = (d: string, w = 1.3) => `<path d="${d}" fill="${PAPER}" stroke="${PAPER}" stroke-width="${w}" stroke-linejoin="round"/>`;

/** Half an ellipse from its left end to its right, over the top (`up`) or under, as one arc command. */
function halfEll(cx: number, cy: number, rx: number, ry: number, up: boolean): string {
  return `M${n2(cx - rx)} ${n2(cy)}A${n2(rx)} ${n2(Math.max(0.05, ry))} 0 0 ${up ? 1 : 0} ${n2(cx + rx)} ${n2(cy)}`;
}

/** The visible half of a level ring at height y, seen from the eye, as one arc command. */
function ringArc(cx: number, y: number, rx: number): string {
  const t = tilt(y);
  return halfEll(cx, y, rx, Math.abs(rx * t), t < 0);
}

/* ───────────── turned brass ───────────── */

type Prof = readonly (readonly [number, number])[]; // [y, half-width], top to bottom

interface Turned { fill: string; ink: string; outline: Pt[] }

/**
 * A piece of turned brass about an upright axis, element by element: lines run down each element
 * along its form, swelling where it is dark and lifting where it catches the flame; a ring is cut
 * at every joint, and the outline is heavier on the side away from the light.
 */
function turned(cx: number, elements: readonly Prof[], g: Graver, r: Rand, opts: { lines?: number; edge?: [number, number]; cross?: boolean; halo?: number } = {}): Turned {
  const samples = elements.map((el) => spline(el.map(([y, w]) => pt(w, y)), 3).map((p) => ({ y: p.y, w: Math.max(0.15, p.x) })));
  const left: Pt[] = [];
  const right: Pt[] = [];
  for (const s of samples) for (const p of s) { left.push(pt(cx - p.w, p.y)); right.push(pt(cx + p.w, p.y)); }
  const density = opts.lines ?? 0.5;
  const away = cx < FLAME.x ? -1 : 1;
  for (const s of samples) {
    const maxW = Math.max(...s.map((p) => p.w));
    const n = Math.max(3, Math.min(16, Math.round(maxW / density)));
    const dth = (164 / n) * (Math.PI / 180);
    // A point on the piece at angle th round it, i along it: where it is, and how it takes the light.
    const at = (th: number, i: number) => {
      const p = s[i];
      const a = s[Math.max(0, i - 1)];
      const b = s[Math.min(s.length - 1, i + 1)];
      const slope = (b.w - a.w) / (b.y - a.y || 1e-6);
      const N = Math.hypot(1, slope);
      const sn = Math.sin(th);
      const cs = Math.cos(th);
      const x = cx + p.w * sn;
      const z = p.w * cs;
      const y = p.y + z * tilt(p.y);
      return { x, y, cs, w: p.w, edge: smooth(0.55, 0.95, sn * away), ...brassLight(x, y, z, sn / N, -slope / N, cs / N) };
    };
    const grid: ReturnType<typeof at>[][] = [];
    let smax = 1e-6;
    for (let k = 0; k < n; k++) {
      const th = (-82 + (164 * (k + 0.5)) / n) * (Math.PI / 180);
      const row = s.map((_, i) => at(th, i));
      for (const q of row) smax = Math.max(smax, q.spec);
      grid.push(row);
    }
    for (const row of grid) {
      for (const q of row) g.to(q.x, q.y, brassMix(q.diff, q.spec / smax, q.f, q.edge) * Math.min(0.88, q.w * dth * q.cs * 0.84));
      g.lift();
    }
    // Across the big pieces, where they are darkest, a second set of lines round the form.
    if (maxW < 5 || opts.cross === false) continue;
    let last = -Infinity;
    for (let i = 0; i < s.length; i++) {
      if (s[i].y - last < 1.2) continue;
      last = s[i].y;
      for (let deg = -88; deg <= 88; deg += 8) {
        const q = at((deg * Math.PI) / 180, i);
        g.to(q.x, q.y, clamp01((brassMix(q.diff, q.spec / smax, q.f, q.edge) - 0.7) * 3.2) * 0.42);
      }
      g.lift();
    }
  }
  const rings: Record<string, string> = {};
  for (let e = 1; e < samples.length; e++) {
    const a = samples[e - 1][samples[e - 1].length - 1];
    const b = samples[e][0];
    const w = Math.max(a.w, b.w);
    const wr = (0.42 + Math.min(0.25, w * 0.02)).toFixed(2);
    rings[wr] = (rings[wr] ?? '') + ringArc(cx, (a.y + b.y) / 2, w);
  }
  const [wl, wrr] = opts.edge ?? [0.95, 0.5];
  const ink = Object.entries(rings).map(([w, d]) => lines(d, Number(w))).join('') + lines(rel1(simplify(left, 0.12)), wl) + lines(rel1(simplify(right, 0.12)), wrr);
  const outline = [...left, ...right.reverse()];
  return { fill: halo(rel1(simplify(outline, 0.1)) + 'Z', opts.halo ?? 1.4), ink, outline };
}

/** A brass arm: a tube along a curve, shaded across, cut heavier on the side away from the flame. */
function tube(path: readonly Pt[], r0: number, r1: number, lay: Layer): Pt[] {
  const g = lay.g;
  const sp = spline(path, 8);
  let len = 0;
  for (let i = 1; i < sp.length; i++) len += Math.hypot(sp[i].x - sp[i - 1].x, sp[i].y - sp[i - 1].y);
  const c = resample(sp, Math.max(10, Math.round(len / 0.9)));
  const n = c.length;
  const nx: number[] = [];
  const ny: number[] = [];
  const rad: number[] = [];
  for (let i = 0; i < n; i++) {
    const a = c[Math.max(0, i - 1)];
    const b = c[Math.min(n - 1, i + 1)];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const l = Math.hypot(dx, dy) || 1;
    nx.push(-dy / l);
    ny.push(dx / l);
    rad.push(r0 + (r1 - r0) * (i / (n - 1)));
  }
  const vs = [-0.7, -0.24, 0.22, 0.66];
  const mid0 = Math.floor(n / 2);
  const awaySign = (FLAME.x - c[mid0].x) * nx[mid0] + (FLAME.y - c[mid0].y) * ny[mid0] > 0 ? -1 : 1;
  const rows = vs.map((v) => {
    const nz = Math.sqrt(1 - v * v);
    return c.map((p, i) => {
      const x = p.x + nx[i] * v * rad[i];
      const y = p.y + ny[i] * v * rad[i];
      return { x, y, nz, rr: rad[i], edge: smooth(0.4, 0.75, v * awaySign), ...brassLight(x, y, nz * rad[i], nx[i] * v, ny[i] * v, nz) };
    });
  });
  let smax = 1e-6;
  for (const row of rows) for (const q of row) smax = Math.max(smax, q.spec);
  for (const row of rows) {
    for (const q of row) g.to(q.x, q.y, brassMix(q.diff, q.spec / smax, q.f, q.edge) * Math.min(0.62, q.rr * 0.4 * q.nz + 0.1));
    g.lift();
  }
  const L: Pt[] = [];
  const R: Pt[] = [];
  for (let i = 0; i < n; i++) {
    L.push(pt(c[i].x + nx[i] * rad[i], c[i].y + ny[i] * rad[i]));
    R.push(pt(c[i].x - nx[i] * rad[i], c[i].y - ny[i] * rad[i]));
  }
  // Which edge looks away from the flame takes the weight.
  const mid = Math.floor(n / 2);
  const toFlame = (FLAME.x - c[mid].x) * nx[mid] + (FLAME.y - c[mid].y) * ny[mid];
  const [wL, wR] = toFlame > 0 ? [0.42, 0.85] : [0.85, 0.42];
  lay.line(rel1(simplify(L, 0.1)), wL);
  lay.line(rel1(simplify(R, 0.1)), wR);
  const outline = [...L, ...R.reverse()];
  lay.fill(rel1(simplify(outline, 0.12)) + 'Z', 1.2);
  return outline;
}

/** A spent match, lying where it was dropped: pale wood, the end charred and curled. */
function match(a: Pt, b: Pt, r: Rand): string {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const l = Math.hypot(dx, dy) || 1;
  const nx = (-dy / l) * 0.42;
  const ny = (dx / l) * 0.42;
  const mid = pt(a.x + dx * 0.62, a.y + dy * 0.62);
  let out = '';
  // Its shadow, thrown away from the flame along the table top.
  out += solid(pen([pt(a.x + 0.6, a.y + 0.7), pt(b.x + 0.9, b.y + 0.7)], 0.55, { profile: EVEN, straight: true, r }), 'currentColor', ' opacity="0.8"');
  out += `<path d="${poly([pt(a.x + nx, a.y + ny), pt(mid.x + nx, mid.y + ny), pt(mid.x - nx, mid.y - ny), pt(a.x - nx, a.y - ny)], true)}" fill="${PAPER}" stroke="currentColor" stroke-width="0.26"/>`;
  out += lines(`M${n2(a.x + dx * 0.15)} ${n2(a.y + dy * 0.15 + 0.12)}L${n2(mid.x - dx * 0.05)} ${n2(mid.y + 0.12)}`, 0.16);
  // The burnt part, thinner and bent, and the head, a black knot.
  out += solid(pen([mid, pt(mid.x + dx * 0.22, mid.y + dy * 0.22 - 0.15), pt(b.x, b.y - 0.35)], 0.72, { profile: (u) => 1 - u * 0.3, min: 0.5, r }));
  out += solid(blob([pt(b.x - 0.4, b.y - 1), pt(b.x + 0.9, b.y - 0.9), pt(b.x + 1.1, b.y + 0.1), pt(b.x - 0.1, b.y + 0.4)]));
  return out;
}

/* ───────────── the candelabrum's parts ───────────── */

interface Light { x: number; cup: number; h: number; rw?: number; lit?: boolean; drips: number }

const LIGHTS: Light[] = [
  { x: SX, cup: 74, h: 20, drips: 2 },
  { x: SX - 12, cup: 84, h: 17, drips: 2 },
  { x: SX + 12, cup: 84, h: 18.5, drips: 3 },
  { x: SX - 25, cup: 90, h: 16, drips: 1 },
  { x: SX + 25, cup: 90, h: 18, drips: 2 },
  { x: SX - 38, cup: 116, h: 17.5, drips: 2 },
  { x: SX + 38, cup: 116, h: 8, lit: true, drips: 3 },
  { x: SX - 50, cup: 124, h: 19, drips: 3 },
  { x: SX + 50, cup: 124, h: 16.5, drips: 1 },
];

/** The column, from the top socket's dish down to the foot: each run of points one turned element. */
const COLUMN: Prof[] = [
  [[79.6, 2.6], [81, 2.2], [82.5, 2.8]],
  [[82.5, 2.4], [85, 3.6], [88, 4.2], [91, 3.2], [93, 1.9]],
  [[93, 1.9], [97, 1.75], [100, 1.9]],
  [[100, 2.2], [101.2, 3.1], [102.4, 2.4]],
  [[102.4, 2.0], [105, 2.5], [107.6, 3.6]],
  [[107.6, 4.6], [108.6, 5.3], [111.5, 5.5], [114.4, 5.1], [115.4, 4.2]],
  [[115.4, 3.2], [116.6, 3.7], [117.6, 2.6]],
  [[117.6, 2.4], [119, 2.6], [121, 4.4], [123.5, 5.4], [126, 4.6], [128, 2.8], [129.4, 2.4]],
  [[129.4, 3.0], [130.6, 3.9], [131.6, 3.4]],
  [[131.6, 5.4], [132.6, 6.5], [136, 6.9], [139.4, 6.5], [140.4, 5.4]],
  [[140.4, 4.4], [141.6, 4.7], [143, 3.2], [145, 2.9]],
  [[145, 3.4], [146.5, 4.9], [148, 3.8]],
  [[148, 3.4], [151, 4.0], [155, 5.6], [159.5, 8.2], [163, 7.6], [165.5, 5.2], [167, 3.6]],
  [[167, 3.2], [168.6, 3.0]],
  [[168.6, 4.0], [170, 5.7], [171.6, 4.6]],
  [[171.6, 4.2], [174, 4.8], [176, 6.4]],
  [[176, 6.4], [179, 9.6], [182, 14.4], [184.6, 18.2], [185.6, 19.4]],
  [[185.6, 20.4], [186.6, 20.9], [187.6, 20.6]],
  [[187.6, 21.4], [189.5, 21.7], [191, 21.5]],
];

/** The socket a candle stands in, and the dish under it seen from below, its wax hanging off the rim. */
function cup(L: Light, mask: Grid, r: Rand, S: Layer, D: Layer) {
  const R = L.x === SX ? 7 : 6.2;
  const top = L.cup + 4.5; // the dish's upper face
  const th = 1.2;
  // The socket: a small cup, waisted, its rim rolled; lines on the side away from the flame.
  const sockPts = [pt(L.x - 2.9, L.cup), pt(L.x - 2.2, L.cup + 2), pt(L.x - 2.6, top + 0.4), pt(L.x + 2.6, top + 0.4), pt(L.x + 2.2, L.cup + 2), pt(L.x + 2.9, L.cup)];
  mask.poly(sockPts);
  const sAway = L.x < FLAME.x ? -1 : 1;
  let sockLines = '';
  for (const k of [0.45, 0.72]) sockLines += `M${n2(L.x + sAway * 2.75 * k + sAway * 0.1)} ${n2(L.cup + 0.6)}L${n2(L.x + sAway * 2.1 * k)} ${n2(L.cup + 2)}L${n2(L.x + sAway * 2.5 * k)} ${n2(top)}`;
  S.fill(rel1(sockPts) + 'Z', 1.1);
  S.line(sockLines, 0.32);
  S.line(rel1(sockPts.slice(0, 3)), sAway < 0 ? 0.7 : 0.4);
  S.line(rel1(sockPts.slice(3).reverse()), sAway > 0 ? 0.7 : 0.4);
  S.line(halfEll(L.x, L.cup, 2.9, 2.9 * -tilt(L.cup), true) + halfEll(L.x, L.cup + 0.7, 2.75, 2.75 * -tilt(L.cup), true), 0.36);
  // The dish: its rim, a thin band arching over, and its underside, a lens below.
  const t = -tilt(top);
  const ry = Math.max(0.7, R * t);
  const upper = arcPts(L.x, top, R, ry, 180, 360, 18); // front of the upper face
  const lower = arcPts(L.x, top + th, R, ry, 180, 360, 18); // front of the lower face
  const back = arcPts(L.x, top + th, R, ry, 0, 180, 18); // back of the lower face, seen from beneath
  const shape = [...upper, ...back.slice(1)];
  mask.poly(shape);
  const dg = D.g;
  const shapeD = `M${n2(L.x - R)} ${n2(top)}A${n2(R)} ${n2(ry)} 0 0 1 ${n2(L.x + R)} ${n2(top)}v${th}A${n2(R)} ${n2(ry)} 0 0 1 ${n2(L.x - R)} ${n2(top + th)}Z`;
  // The underside, shaded in rings that follow it; lit when the flame is below the dish.
  for (let k = 1; k <= 3; k++) {
    const rr = R * (0.3 + k * 0.22);
    for (let a = 0; a <= 180; a += 10) {
      const rad = (a * Math.PI) / 180;
      const x = L.x + Math.cos(rad) * rr;
      const y = top + th + Math.sin(rad) * ry * (rr / R);
      const tone = brassTone(x, y, 0, Math.cos(rad) * 0.35, 0.9, -0.2);
      dg.to(x, y, tone * 0.44);
    }
    dg.lift();
  }
  // The rim band: short strokes across it, dark where it turns from the flame.
  for (let a = 188; a <= 352; a += 13) {
    const rad = (a * Math.PI) / 180;
    const x = L.x + Math.cos(rad) * R;
    const tone = brassTone(x, top, 0, Math.cos(rad), 0, -Math.sin(rad));
    if (tone > 0.3) {
      dg.to(x, top + Math.sin(rad) * ry + 0.15, tone * 0.5);
      dg.to(x, top + th + Math.sin(rad) * ry - 0.1, tone * 0.5);
      dg.lift();
    }
  }
  const awayL = L.x < FLAME.x;
  D.line(halfEll(L.x, top, R, ry, true) + halfEll(L.x, top + th, R, ry, true) + `M${n2(L.x - R)} ${n2(top)}v${th}M${n2(L.x + R)} ${n2(top)}v${th}`, 0.48);
  D.line(halfEll(L.x, top + th, R, ry, false), awayL ? 0.72 : 0.58);
  // Wax that ran over the rim and hangs from it; off the guttered one, a long run.
  let drip = '';
  const hangs: [number, number][] = L.lit ? [[312, 7.5], [262, 3.2], [338, 2.4]] : [];
  if (!L.lit) for (let i = 0, m = Math.floor(r() * 2.2); i < m; i++) hangs.push([205 + r() * 130, 1 + r() * 2.2]);
  for (const [deg, len] of hangs) {
    const rad = (deg * Math.PI) / 180;
    const x = L.x + Math.cos(rad) * R * 0.94;
    const y0 = top + th + Math.sin(rad) * ry;
    const w = L.lit && len > 5 ? 0.75 : 0.42 + r() * 0.24;
    drip += `M${n2(x - w)} ${n2(y0 - 0.3)}C${n2(x - w * 0.9)} ${n2(y0 + len * 0.55)} ${n2(x - w * 0.55)} ${n2(y0 + len - w)} ${n2(x - w * 0.62)} ${n2(y0 + len)}A${n2(w * 0.62)} ${n2(w * 0.62)} 0 0 0 ${n2(x + w * 0.62)} ${n2(y0 + len)}C${n2(x + w * 0.55)} ${n2(y0 + len - w)} ${n2(x + w * 0.85)} ${n2(y0 + len * 0.5)} ${n2(x + w)} ${n2(y0 - 0.3)}Z`;
  }
  D.fill(shapeD, 1.1);
  D.shape(drip, 0.3);
}

interface Candle { wick: Pt; outline: Pt[] }

/**
 * A wax candle standing in its socket: lines down its length on the side away from the flame, its
 * drips left bare, each with a bead at its end. The lit one has burned down and guttered: its rim
 * has given way on one side and the wax has run out through the gap.
 */
function candle(L: Light, r: Rand, lay: Layer): Candle {
  const g = lay.g;
  const rw = L.rw ?? 2.1;
  const top = L.cup - L.h;
  const bottom = L.cup + 1.2;
  const t = -tilt(top);
  const away = L.x < FLAME.x ? -1 : 1;
  // Drips: runs of wax from the rim, on the near face, left bare.
  const drips: { th: number; len: number; w: number }[] = [];
  for (let i = 0; i < L.drips; i++) {
    let th = (-62 + r() * 124) * (Math.PI / 180);
    if (drips.some((d) => Math.abs(d.th - th) < 0.5)) th = -th * 0.6;
    drips.push({ th, len: 2.2 + r() * Math.min(8, L.h * 0.5), w: 0.36 + r() * 0.2 });
  }
  if (L.lit) drips.push({ th: 0.62, len: L.h + 0.6, w: 0.62 }, { th: -0.15, len: L.h * 0.55, w: 0.42 });
  const dripW = (d: { len: number; w: number }, y: number) => {
    const u = (y - top) / d.len;
    return u < 0.78 ? d.w * (1 - u * 0.4) : d.w * 0.9;
  };
  const inDrip = (th: number, y: number) => drips.some((d) => y < top + d.len + d.w * 0.9 && Math.abs(Math.sin(th) - Math.sin(d.th)) * rw < dripW(d, y) + 0.2);
  // The guttered rim: lower on the side where it gave way.
  const rimDrop = (th: number) => (L.lit ? 2.2 * smooth(0.1, 0.75, th) : 0);
  const n = 5;
  for (let k = 0; k < n; k++) {
    const th = (-78 + (156 * (k + 0.5)) / n) * (Math.PI / 180);
    const sn = Math.sin(th);
    const cs = Math.cos(th);
    const x = L.x + rw * sn;
    const y0 = top - rw * cs * t + rimDrop(th);
    for (let y = y0 + 0.25; y <= bottom; y += 0.8) {
      if (inDrip(th, y)) { g.lift(); continue; }
      const tone = waxTone(x, y, rw * cs, sn, 0, cs);
      g.to(x, y, tone * Math.min(0.6, rw * cs * 0.36 + 0.06));
    }
    g.lift();
  }
  const rim: Pt[] = [];
  for (let a = 180; a <= 360; a += 15) {
    const th = ((a - 270) * Math.PI) / 180;
    rim.push(pt(L.x + rw * Math.cos((a * Math.PI) / 180), top + rw * t * Math.sin((a * Math.PI) / 180) + rimDrop(th)));
  }
  const outlinePts: Pt[] = [pt(L.x - rw, bottom), ...rim, pt(L.x + rw, bottom)];
  lay.line(`M${n2(L.x - rw)} ${n2(rim[0].y)}V${n2(bottom)}`, away < 0 ? 0.8 : 0.42);
  lay.line(`M${n2(L.x + rw)} ${n2(rim[rim.length - 1].y)}V${n2(bottom)}`, away > 0 ? 0.8 : 0.42);
  const rimD = L.lit ? curve(rim.filter((_, i) => i % 2 === 0 || i === rim.length - 1)) : halfEll(L.x, top, rw, rw * t, true);
  // Each drip: a hair down its shadowed side and round its bead, and a touch of shadow beside it.
  let dripInk = '';
  let dripShade = '';
  for (const d of drips) {
    const x = L.x + rw * Math.sin(d.th);
    const y0 = top - rw * Math.cos(d.th) * t + rimDrop(d.th) + 0.2;
    const y1 = top + d.len;
    const wEnd = d.w * 0.9;
    const side = away;
    const ym = (y0 + y1) / 2;
    dripInk += `M${n2(x + side * dripW(d, y0))} ${n2(y0)}L${n2(x + side * dripW(d, ym))} ${n2(ym)}L${n2(x + side * wEnd)} ${n2(y1)}A${n2(wEnd)} ${n2(wEnd)} 0 0 ${side > 0 ? 1 : 0} ${n2(x - side * wEnd * 0.7)} ${n2(y1 + wEnd * 0.7)}`;
    dripShade += `M${n2(x + side * (dripW(d, y0) + 0.35))} ${n2(y0 + 0.6)}L${n2(x + side * (wEnd + 0.4))} ${n2(y1 + 0.3)}`;
  }
  const wickBase = pt(L.x, top - rw * t);
  const wick = L.lit ? pt(L.x + 0.7, top - 3.4) : pt(L.x + jit(r) * 0.6, top - 2.4);
  const wickInk = pen([wickBase, pt((wickBase.x + wick.x) / 2 - 0.35, (wickBase.y + wick.y) / 2), wick], 0.66, { profile: (u) => 1 - u * 0.35, min: 0.4, steps: 2, r });
  lay.fill(rel1(outlinePts.filter((_, i) => i % 2 === 0 || i === outlinePts.length - 1)) + 'Z', 1.2);
  lay.solid(wickInk);
  lay.line(dripShade, 0.36);
  lay.line(rimD, 0.42);
  lay.line(dripInk, 0.26);
  return { wick, outline: outlinePts };
}

/* ───────────── smoke and moths ───────────── */

/**
 * A strand of smoke along hand-placed points: a hair at the wick, widening as it goes, a ribbon
 * that turns over on itself so that it narrows and widens, and thins away at its end. It is paler
 * than the dark it crosses; three fine lines run along inside it, closing up where it turns edge-on
 * and crossing over there, as the lines on a twisted ribbon do.
 */
function wisp(ctrl: readonly Pt[], width: number, r: Rand, field: Grid): { body: string; hair: string } {
  const sp = spline(ctrl, 8);
  let len = 0;
  for (let i = 1; i < sp.length; i++) len += Math.hypot(sp[i].x - sp[i - 1].x, sp[i].y - sp[i - 1].y);
  const raw = resample(sp, Math.max(16, Math.round(len / 0.5)));
  const n = raw.length;
  const ph = r() * 6.28;
  const ph2 = r() * 6.28;
  const k1 = 0.42 + r() * 0.2;
  const amp = 0.25 + r() * 0.25;
  const turns = 0.1 + r() * 0.04; // how fast it turns over, per unit of length
  // It wanders off its line a little more the farther it gets from the wick.
  const c: Pt[] = [];
  const tx: number[] = [];
  const ty: number[] = [];
  for (let i = 0; i < n; i++) {
    const a = raw[Math.max(0, i - 1)];
    const b = raw[Math.min(n - 1, i + 1)];
    const l = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const u = i / (n - 1);
    const off = Math.sin(ph + u * len * k1) * amp * smooth(0.05, 0.6, u);
    c.push(pt(raw[i].x - ((b.y - a.y) / l) * off, raw[i].y + ((b.x - a.x) / l) * off));
  }
  for (let i = 0; i < n; i++) {
    const a = c[Math.max(0, i - 1)];
    const b = c[Math.min(n - 1, i + 1)];
    const l = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    tx.push((b.x - a.x) / l);
    ty.push((b.y - a.y) / l);
  }
  // The ribbon's width, and how far it has turned: seen flat it is full, edge-on a thread.
  const full: number[] = [];
  const turn: number[] = [];
  const hw: number[] = [];
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1);
    const env = (0.1 + 0.9 * smooth(0, 0.3, u)) * (1 - smooth(0.55, 1, u) * 0.92);
    const cs = Math.cos(ph2 + u * len * turns);
    full.push(width * env);
    turn.push(cs);
    hw.push(width * env * (0.3 + 0.7 * Math.abs(cs)));
  }
  const at = (i: number, v: number) => pt(c[i].x - ty[i] * v, c[i].y + tx[i] * v);
  const L: Pt[] = [];
  const R: Pt[] = [];
  for (let i = 0; i < n; i++) {
    L.push(at(i, hw[i]));
    R.push(at(i, -hw[i]));
    field.disc(c[i].x, c[i].y, hw[i] + 1.1, 0.95 * (1 - (i / (n - 1)) * 0.45));
  }
  // The body in three lengths, each fainter than the last, so that it goes to nothing.
  let body = '';
  const cuts = [0, Math.round(n * 0.45), Math.round(n * 0.75), n - 1];
  const ops = [0.78, 0.62, 0.42];
  for (let k = 0; k < 3; k++) {
    const i0 = cuts[k];
    const i1 = Math.min(n - 1, cuts[k + 1] + 1);
    const seg = [...L.slice(i0, i1 + 1), ...R.slice(i0, i1 + 1).reverse()];
    body += solid(rel1(simplify(seg, 0.06)) + 'Z', PAPER, ` opacity="${ops[k]}"`);
  }
  // The lines along it: each at a fixed place across the ribbon, so they close up and cross where it turns.
  let hair = '';
  [-0.62, 0.04, 0.6].forEach((v, li) => {
    let run: Pt[] = [];
    const flush = () => { if (run.length > 2) hair += rel1(simplify(run, 0.05)); run = []; };
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1);
      const on = Math.sin(ph * (li + 2) + u * (9 + li * 4)) > -0.5 && u < 0.9 && u > 0.03;
      if (on) run.push(at(i, v * full[i] * (0.12 + 0.88 * turn[i])));
      else flush();
    }
    flush();
  });
  return { body, hair };
}

/**
 * A moth as a naturalist's plate shows one, from above with its wings out: long forewings coming to
 * a point, the smaller hindwings half under them, a stout furred body that runs on past them, and
 * feathered horns. `spread` below 1 tips the wings up, foreshortening them. A dark moth has the
 * flame behind it: dark forewings with their pale cross-lines, the hindwings paler. A pale moth is
 * out in the dark of the room, and catches what light reaches it.
 */
function moth(x: number, y: number, s: number, ang: number, spread: number, pale: boolean, r: Rand): string {
  const rad = (ang * Math.PI) / 180;
  const c = Math.cos(rad);
  const sn = Math.sin(rad);
  const tr = (px: number, py: number) => pt(x + (px * c - py * sn) * s, y + (px * sn + py * c) * s);
  const flap = 0.92 + r() * 0.16;
  const fore = (side: 1 | -1) => {
    const f = side * spread;
    const tip = tr(1.06 * f, -0.5 * flap);
    return [tr(0.06 * side, -0.24), tr(0.36 * f, -0.4), tr(0.74 * f, -0.49 * flap), tip, tip, tr(0.97 * f, -0.36), tr(0.84 * f, -0.16), tr(0.6 * f, -0.02), tr(0.32 * f, 0.04), tr(0.07 * side, 0.02)];
  };
  const hind = (side: 1 | -1) => {
    const f = side * spread;
    return [tr(0.06 * side, -0.04), tr(0.34 * f, -0.02), tr(0.55 * f, 0.08), tr(0.56 * f, 0.24), tr(0.38 * f, 0.36), tr(0.12 * side, 0.3)];
  };
  const shape = (p: Pt[]) => rel1(spline([...p, p[0]], 2)) + 'Z';
  const hindD = shape(hind(-1)) + shape(hind(1));
  const foreD = shape(fore(-1)) + shape(fore(1));
  // Veins in the hindwings, from the root outward; cross-lines on the forewings.
  let veins = '';
  let bands = '';
  for (const side of [-1, 1] as const) {
    const f = side * spread;
    for (const [ex, ey] of [[0.5, 0.06], [0.52, 0.2], [0.36, 0.32]] as const) veins += `M${n2(tr(0.1 * side, 0.02).x)} ${n2(tr(0.1 * side, 0.02).y)}L${n2(tr(ex * f, ey).x)} ${n2(tr(ex * f, ey).y)}`;
    bands += curve([tr(0.62 * f, -0.46), tr(0.68 * f, -0.26), tr(0.58 * f, -0.03)]) + curve([tr(0.3 * f, -0.36), tr(0.34 * f, -0.18), tr(0.28 * f, 0.02)]);
  }
  let out = `<path d="${hindD}" fill="${PAPER}" stroke="currentColor" stroke-width="${n2(s * 0.06)}" stroke-linejoin="round"/>` + lines(veins, s * 0.035, 'currentColor');
  if (pale) {
    out += `<path d="${foreD}" fill="${PAPER}" stroke="currentColor" stroke-width="${n2(s * 0.075)}" stroke-linejoin="round"/>` + lines(bands, s * 0.06, 'currentColor');
    for (const side of [-1, 1] as const) out += `<circle cx="${n2(tr(0.5 * side * spread, -0.3).x)}" cy="${n2(tr(0.5 * side * spread, -0.3).y)}" r="${n2(s * 0.05)}" fill="currentColor"/>`;
  } else {
    out += `<path d="${foreD}" fill="currentColor" stroke="${PAPER}" stroke-width="${n2(s * 0.1)}" paint-order="stroke" stroke-linejoin="round"/>` + lines(bands, s * 0.045, PAPER);
  }
  // A furred body, the thorax heavier, running on past the hindwings; the feathered horns.
  out += solid(pen([tr(0, -0.34), tr(0, -0.12), tr(0, 0.24), tr(0, 0.62)], s * 0.22, { profile: (u) => (u < 0.3 ? 0.85 + u * 0.5 : 1.0 - (u - 0.3) * 1.2), min: 0.2, r }), 'currentColor', ` stroke="${PAPER}" stroke-width="${n2(s * 0.05)}" paint-order="stroke"`);
  let horns = curve([tr(-0.04, -0.34), tr(-0.16, -0.52), tr(-0.36, -0.64)]) + curve([tr(0.04, -0.34), tr(0.16, -0.52), tr(0.36, -0.64)]);
  for (const side of [-1, 1] as const) {
    for (let k = 1; k <= 4; k++) {
      const u = k / 5;
      const bx = side * (0.04 + 0.3 * u);
      const by = -0.34 - 0.3 * u;
      horns += `M${n2(tr(bx, by).x)} ${n2(tr(bx, by).y)}L${n2(tr(bx + side * 0.05, by + 0.06).x)} ${n2(tr(bx + side * 0.05, by + 0.06).y)}`;
    }
  }
  out += lines(horns, s * 0.04, pale ? 'currentColor' : 'currentColor');
  return out;
}

/* ───────────── the plate ───────────── */

export const plate: PlateDef | null = {
  accent: 'vermilion',
  // Anchored at its start: the strike through a correction is placed by estimate from the start of the line.
  note: { x: IMG.x + 3, y: IMG_B + 14, rotate: 0.9 },
  draftNote: '~~A draft.~~ The air was still. I checked, once.',
  draw(r: Rand, accent: string) {
    const mask = new Grid();
    const smokeField = new Grid();
    const lit = LIGHTS.find((l) => l.lit)!;

    // ── The candelabrum, built first so the wall knows where it stands.
    const colG = new Graver();
    const col = turned(SX, COLUMN, colG, sub(r), { lines: 0.54 });
    mask.poly(col.outline);
    let brass = col.fill + colG.print() + col.ink;
    // Each light: the candle, its socket, its dish; none of the nine touches another.
    const candles = new Layer();
    const sockets = new Layer();
    const dishes = new Layer();
    for (const L of LIGHTS) {
      mask.poly(candle(L, sub(r), candles).outline);
      cup(L, mask, sub(r), sockets, dishes);
    }
    brass += candles.print() + sockets.print() + dishes.print();
    // The arms, rising into the dishes from below: two to the upper boss, two to the lower.
    const armsR: [Pt[], number, number][] = [
      [[pt(SX + 6.5, 138.4), pt(SX + 20, 148.2), pt(SX + 37, 148.8), pt(SX + 46.6, 141.6), pt(SX + 50.1, 134), pt(SX + 50, 129.7)], 2.25, 1.45],
      [[pt(SX + 6.5, 134.6), pt(SX + 16, 140.4), pt(SX + 28, 139.6), pt(SX + 35.6, 133), pt(SX + 38.1, 126), pt(SX + 38, 121.7)], 2.1, 1.4],
      [[pt(SX + 5.2, 113.4), pt(SX + 12, 117), pt(SX + 20, 115), pt(SX + 24, 108.4), pt(SX + 25.2, 101.4), pt(SX + 25, 95.7)], 1.8, 1.25],
      [[pt(SX + 5, 110.4), pt(SX + 9, 108.4), pt(SX + 11.6, 103), pt(SX + 12.1, 96), pt(SX + 12, 89.7)], 1.6, 1.2],
    ];
    // The lower arm of each pair passes behind the upper where they leave the column: two layers.
    const armsBack = new Layer();
    const armsFront = new Layer();
    armsR.forEach(([path, r0, r1], k) => {
      for (const p of [path, path.map(mirror)]) mask.poly(tube(p, r0, r1, k % 2 === 0 ? armsBack : armsFront));
    });
    brass += armsBack.print() + armsFront.print();

    // ── Smoke from the eight that went out, every strand leaning toward the one that did not. Those
    // above it bend down to it, against all sense; those beside it lean in and are stopped by the
    // next candle along; none of them reaches.
    const strands: [Pt[], number][] = [
      [[pt(74.4, 51.8), pt(74.6, 46.6), pt(76.6, 42), pt(81.6, 38.6), pt(89, 36.6), pt(97, 37.6), pt(104.6, 41.6), pt(110.6, 48.2), pt(114.6, 56.4), pt(116.4, 65), pt(116.4, 73.4), pt(115.6, 81)], 1.89],
      [[pt(86, 63.2), pt(86.2, 58.4), pt(87.8, 54.2), pt(91.6, 51.2), pt(97, 50.4), pt(102.6, 52.4), pt(107, 57), pt(109.6, 63.6), pt(110.6, 71), pt(110.8, 78.6), pt(110.6, 83.6)], 1.69],
      [[pt(99, 69.8), pt(99.2, 66.8), pt(100.6, 64.2), pt(103, 63.4), pt(105.2, 64.8), pt(106.4, 67.8), pt(106.8, 71.6)], 1.23],
      [[pt(124, 105.2), pt(124.3, 101.4), pt(123.8, 98), pt(122, 95.2), pt(119.6, 93.6), pt(117.8, 93.4)], 1.3],
      [[pt(62, 64.8), pt(61.8, 61), pt(62.8, 57.6), pt(65.4, 55.4), pt(68.6, 54.6), pt(70.8, 55.2)], 1.23],
      [[pt(49, 71.8), pt(48.8, 68), pt(49.8, 64.6), pt(52.4, 62.6), pt(55.6, 62.2), pt(58.4, 63)], 1.23],
      [[pt(36, 96.2), pt(35.8, 92.4), pt(36.8, 89.2), pt(39.2, 87), pt(42.2, 86.4), pt(45.2, 86.9)], 1.23],
      [[pt(24, 102.8), pt(23.7, 97.6), pt(24.2, 92.4), pt(25.8, 87.8), pt(28.6, 84.2), pt(32, 82), pt(35.4, 81.2)], 1.3],
    ];
    let smokeBody = '';
    let smokeHair = '';
    for (const [ctrl, w] of strands) {
      const s = wisp(ctrl, w, sub(r), smokeField);
      smokeBody += s.body;
      smokeHair += s.hair;
    }

    // ── Now the picture, back to front. First the color, under everything: the flame and its glow.
    const fb = pt(lit.x + 0.5, lit.cup - lit.h - 2.2);
    const fh = 16;
    const fw = 3.1;
    const flameCtlL = [pt(fb.x - fw * 0.6, fb.y + 0.9), pt(fb.x - fw, fb.y - fh * 0.18), pt(fb.x - fw * 0.82, fb.y - fh * 0.46), pt(fb.x - fw * 0.38, fb.y - fh * 0.76), pt(fb.x + 0.3, fb.y - fh)];
    const flameCtlR = [pt(fb.x + 0.3, fb.y - fh), pt(fb.x + fw * 0.42, fb.y - fh * 0.74), pt(fb.x + fw * 0.86, fb.y - fh * 0.45), pt(fb.x + fw, fb.y - fh * 0.17), pt(fb.x + fw * 0.6, fb.y + 0.9)];
    const flameL = spline(flameCtlL, 5);
    const flameR = spline(flameCtlR, 5);
    const flameB = arcPts(fb.x, fb.y + 0.9, fw * 0.6, 1.3, 0, 180, 8);
    const flameShape = [...flameL, ...flameR.slice(1), ...flameB.slice(1)];
    mask.poly(flameShape);
    const flameMask = new Grid();
    flameMask.poly(flameShape);
    let out = '';
    // The glow: the wash floated round the flame in rings, each smaller and laid over the last, as a
    // colorist builds a light up from the paper; their edges wander a little, as a brush's do.
    const ring = (k: number, phase: number) => blob(Array.from({ length: 16 }, (_, i) => {
      const a = (i / 16) * Math.PI * 2;
      const w = 1 + 0.045 * Math.sin(a * 3 + phase) + 0.03 * Math.sin(a * 5 + phase * 2.3);
      return pt(FLAME.x + Math.cos(a) * 42 * k * w, FLAME.y - 1 + Math.sin(a) * 47 * k * w);
    }));
    for (const [k, alpha, phase] of [[1, 0.05, 0.4], [0.72, 0.06, 2.1], [0.47, 0.08, 4.4], [0.26, 0.12, 1.3]] as const) {
      out += `<path d="${ring(k, phase)}" fill="${accent}" opacity="${alpha}"/>`;
    }
    // The flame washed with the color, all but its heart, which is too bright for it.
    const heart = [pt(fb.x + 0.1, fb.y - 2.6), pt(fb.x - 1.25, fb.y - 4.8), pt(fb.x - 1.2, fb.y - 7.6), pt(fb.x + 0.3, fb.y - 10.6), pt(fb.x + 1.35, fb.y - 7.4), pt(fb.x + 1.2, fb.y - 4.6)];
    out += `<path d="${rel1(flameShape)}Z${blob(heart)}" fill="${accent}" fill-rule="evenodd" opacity="0.66" transform="translate(0.3 -0.4)"/>`;

    // The wall: level ruled lines, bare round the flame and going down into the dark away from it.
    // They run on behind the candelabrum, and thin out round each strand of smoke.
    const wallTone = (x: number, y: number) => {
      if (y > TABLE_BACK + 0.3 || flameMask.near(x, y, 0.8)) return 0;
      const d = Math.hypot(x - FLAME.x, (y - FLAME.y) * 0.9);
      const t = 0.04 + 0.84 * smooth(5, 80, d) ** 0.75;
      return clamp01(t) * (1 - 0.95 * smokeField.get(x, y));
    };
    out += ruled(rowsBetween(IMG.y + 0.4, TABLE_BACK - 0.2, 1.24, 1.32, sub(r)), 'h', IMG.x - 1, IMG_R + 1, wallTone, 1.08, sub(r), 0.6, (x, y) => mask.get(x, y) > 0.5 && mask.get(x - 0.8, y) > 0.5 && mask.get(x + 0.8, y) > 0.5);

    // ── The table: a dark polished top seen almost edge-on, its rounded front edge catching the flame.
    const grain = noise2(Math.floor(r() * 1e6), 6);
    const topTone = (x: number, y: number) => {
      if (mask.near(x, y, 0.5)) return 0;
      const under = Math.exp(-(((x - FLAME.x) / 40) ** 2));
      let t = 0.72 - 0.46 * under + (grain(x * 0.35, y * 3) - 0.5) * 0.16;
      // The candelabrum's shadow, thrown left along the top away from the flame.
      if (x < SX && y < 192.5) t += 0.28 * smooth(SX - 72, SX - 30, x) * (1 - smooth(SX - 8, SX, x));
      return clamp01(t);
    };
    out += toneRows(rowsBetween(TABLE_BACK + 1.2, TABLE_FRONT - 0.4, 0.62, 0.95, sub(r)), IMG.x - 1, IMG_R + 1, topTone, { r: sub(r), step: 0.8, wave: 0.05 });
    // Where the wall comes down to the table: a dark seam, and the far edge of the top in light.
    out += lines(`M${IMG.x - 1} ${TABLE_BACK}H${IMG_R + 1}`, 0.7, 'currentColor');
    // The rounded edge: a bright line under the flame, going dark toward either side.
    const edgeTone = (x: number, y: number) => {
      const under = Math.exp(-(((x - FLAME.x) / 38) ** 2));
      const u = (y - TABLE_FRONT) / (EDGE - TABLE_FRONT);
      const hl = Math.exp(-(((u - 0.32) / 0.16) ** 2)) * under;
      return clamp01(0.5 + 0.45 * u - 0.75 * hl);
    };
    out += toneRows(rowsBetween(TABLE_FRONT + 0.3, EDGE, 0.55, 0.6, sub(r)), IMG.x - 1, IMG_R + 1, edgeTone, { r: sub(r), step: 0.7, wave: 0.04 });
    out += lines(`M${IMG.x - 1} ${TABLE_FRONT}H${IMG_R + 1}`, 0.9, 'currentColor') + lines(`M${IMG.x - 1} ${EDGE + 0.2}H${IMG_R + 1}`, 1.2, 'currentColor');
    // The apron below: dark, its grain running along it, darkest under the edge.
    const apronTone = (x: number, y: number) => clamp01(0.72 + 0.14 * (1 - smooth(EDGE, EDGE + 6, y)) + (grain(x * 0.2, y * 1.5) - 0.5) * 0.2 - 0.12 * Math.exp(-(((x - FLAME.x) / 50) ** 2)));
    out += toneRows(rowsBetween(EDGE + 1, IMG_B + 1, 0.95, 1.2, sub(r)), IMG.x - 1, IMG_R + 1, apronTone, { r: sub(r), step: 0.9, wave: 0.12 });
    out += lines(`M${IMG.x - 1} ${EDGE + 4.2}H${IMG_R + 1}`, 0.35, PAPER, ' opacity="0.5"');

    // ── The candelabrum itself.
    out += brass;
    // A match on the table, spent.
    out += match(pt(139.5, 191.6), pt(150.6, 190.1), sub(r));

    // ── The flame: bare paper with its color under it, a hair round it and the wick standing in it.
    out += lines(curve(flameCtlL), 0.34, 'currentColor') + lines(curve(flameCtlR), 0.26, 'currentColor');
    const core = [pt(fb.x - 0.9, fb.y + 0.6), pt(fb.x - 1.1, fb.y - 2.2), pt(fb.x + 0.3, fb.y - 4.6), pt(fb.x + 1.2, fb.y - 2), pt(fb.x + 0.9, fb.y + 0.6)];
    out += lines(curve(core), 0.22);

    // ── Smoke over everything it passes in front of.
    out += smokeBody + lines(smokeHair, 0.2);

    // ── The moths.
    out += moth(131, 82, 4.9, -20, 1, false, sub(r));
    out += moth(144, 105, 4.1, 35, 0.55, false, sub(r));
    out += moth(122, 70, 3.7, 160, 0.8, false, sub(r));
    out += moth(157, 64, 4.4, -60, 0.9, true, sub(r));

    return out;
  },
};
