import { INK } from './palette';
import { jit, rand, type Pt, type Rand } from './rough';

/**
 * The engraver's hand. `rough.ts` gives every line a wobble; this gives a line a weight that it
 * earns. A pen stroke swells under pressure and thins as it lifts, so a silhouette is cut heavy and a
 * fold is drawn light; hatching follows the form it shades instead of crossing everything at one
 * angle; a mass of shadow may simply be filled solid, the way a printer would leave the ink standing.
 *
 * The weights, in the units of a 200-wide plate (a 64-wide stone or a 100-wide board scales them):
 *   SILHOUETTE 1.8-2.8   the outside of a thing, where it meets the air
 *   CONTOUR    0.9-1.3   the structure inside it: a seam, a rim, a fold
 *   ENGRAVE    0.35-0.5  hatching that describes the form
 *   HAIR       0.18-0.28 what only a close look finds
 *
 * Everything is seeded. The same call draws the same line every time, so nothing flickers.
 */

export const W = { silhouette: 2.2, contour: 1.1, engrave: 0.42, hair: 0.24 } as const;

/** Two decimals: enough for the eye, short enough for the page. */
export const n2 = (n: number) => (Math.round(n * 100) / 100).toString();

export const pt = (x: number, y: number): Pt => ({ x, y });

/** A straight line from a to b, as a path. */
export const seg = (a: Pt, b: Pt) => `M${n2(a.x)} ${n2(a.y)}L${n2(b.x)} ${n2(b.y)}`;

/** A point in a four-sided face: u along its first edge, v from that edge toward the far one. */
export function quad(q: readonly Pt[], u: number, v: number): Pt {
  const a = pt(q[0].x + (q[1].x - q[0].x) * u, q[0].y + (q[1].y - q[0].y) * u);
  const b = pt(q[3].x + (q[2].x - q[3].x) * u, q[3].y + (q[2].y - q[3].y) * u);
  return pt(a.x + (b.x - a.x) * v, a.y + (b.y - a.y) * v);
}

/* ───────────── curves ───────────── */

/** Catmull-Rom through open points, sampled: every segment gives `steps` points, the ends included. */
export function spline(pts: readonly Pt[], steps = 6): Pt[] {
  if (pts.length < 3) {
    if (pts.length < 2) return [...pts];
    const [a, b] = pts;
    const out: Pt[] = [];
    for (let i = 0; i <= steps; i++) out.push({ x: a.x + ((b.x - a.x) * i) / steps, y: a.y + ((b.y - a.y) * i) / steps });
    return out;
  }
  const out: Pt[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    for (let s = 0; s < steps; s++) {
      const t = s / steps;
      const t2 = t * t;
      const t3 = t2 * t;
      out.push({
        x: 0.5 * (2 * p1.x + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
        y: 0.5 * (2 * p1.y + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3),
      });
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}

/** A smooth open curve through the points, as cubic Béziers: for a line that is drawn, not filled. */
export function curve(pts: readonly Pt[]): string {
  if (pts.length < 2) return '';
  if (pts.length === 2) return `M${n2(pts[0].x)} ${n2(pts[0].y)}L${n2(pts[1].x)} ${n2(pts[1].y)}`;
  let d = `M${n2(pts[0].x)} ${n2(pts[0].y)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    d += `C${n2(p1.x + (p2.x - p0.x) / 6)} ${n2(p1.y + (p2.y - p0.y) / 6)} ${n2(p2.x - (p3.x - p1.x) / 6)} ${n2(p2.y - (p3.y - p1.y) / 6)} ${n2(p2.x)} ${n2(p2.y)}`;
  }
  return d;
}

/** A smooth closed outline through the points. */
export function blob(pts: readonly Pt[]): string {
  const n = pts.length;
  let d = `M${n2(pts[0].x)} ${n2(pts[0].y)}`;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const p3 = pts[(i + 2) % n];
    d += `C${n2(p1.x + (p2.x - p0.x) / 6)} ${n2(p1.y + (p2.y - p0.y) / 6)} ${n2(p2.x - (p3.x - p1.x) / 6)} ${n2(p2.y - (p3.y - p1.y) / 6)} ${n2(p2.x)} ${n2(p2.y)}`;
  }
  return `${d}Z`;
}

/** Straight segments through the points, open. */
export function poly(pts: readonly Pt[], closed = false): string {
  return pts.map((p, i) => `${i ? 'L' : 'M'}${n2(p.x)} ${n2(p.y)}`).join('') + (closed ? 'Z' : '');
}

/** One decimal: for hatching, where a tenth of a unit is past what any eye can find. */
export const n1 = (n: number) => (Math.round(n * 10) / 10).toString();

/** Straight segments at one decimal, for hatching. */
export function poly1(pts: readonly Pt[]): string {
  let d = '';
  let last = '';
  for (let i = 0; i < pts.length; i++) {
    const s = `${n1(pts[i].x)} ${n1(pts[i].y)}`;
    if (s === last) continue;
    d += `${i ? 'L' : 'M'}${s}`;
    last = s;
  }
  return d;
}

/** Points along an ellipse arc, degrees clockwise from east. */
export function arcPts(cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, count = 0): Pt[] {
  const steps = count || Math.max(6, Math.round(Math.abs(a1 - a0) / 8));
  const out: Pt[] = [];
  for (let i = 0; i <= steps; i++) {
    const a = ((a0 + ((a1 - a0) * i) / steps) * Math.PI) / 180;
    out.push({ x: cx + Math.cos(a) * rx, y: cy + Math.sin(a) * ry });
  }
  return out;
}

/** Points along a circle's arc, degrees clockwise from east: `arcPts` for a round thing. */
export const circlePts = (cx: number, cy: number, radius: number, a0 = 0, a1 = 360, count = 0): Pt[] => arcPts(cx, cy, radius, radius, a0, a1, count);

/** Resample a polyline to `count` points evenly spaced along its length. */
export function resample(pts: readonly Pt[], count: number): Pt[] {
  if (pts.length < 2 || count < 2) return [...pts];
  const lengths = [0];
  for (let i = 1; i < pts.length; i++) lengths.push(lengths[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
  const total = lengths[lengths.length - 1] || 1;
  const out: Pt[] = [];
  let j = 1;
  for (let k = 0; k < count; k++) {
    const at = (total * k) / (count - 1);
    while (j < lengths.length - 1 && lengths[j] < at) j++;
    const seg = lengths[j] - lengths[j - 1] || 1;
    const t = Math.min(1, Math.max(0, (at - lengths[j - 1]) / seg));
    out.push({ x: pts[j - 1].x + (pts[j].x - pts[j - 1].x) * t, y: pts[j - 1].y + (pts[j].y - pts[j - 1].y) * t });
  }
  return out;
}

/** Nudge every point a little, the way a hand never quite follows its own drawing. */
export function tremble(pts: readonly Pt[], r: Rand, amp = 0.4): Pt[] {
  const p1 = r() * Math.PI * 2;
  const p2 = r() * Math.PI * 2;
  return pts.map((p, i) => {
    const t = i / Math.max(1, pts.length - 1);
    return { x: p.x + Math.sin(p1 + t * 9) * amp * 0.7 + jit(r) * amp * 0.3, y: p.y + Math.sin(p2 + t * 7) * amp * 0.7 + jit(r) * amp * 0.3 };
  });
}

/* ───────────── the pen ───────────── */

/** How a stroke's width runs along it, 0 at its start to 1 at its end. */
export type Profile = (t: number) => number;

/** Pressed in the middle, lifted at both ends: the commonest stroke. */
export const SWELL: Profile = (t) => Math.sin(Math.PI * t) ** 0.6;
/** Pressed at the start and lifted away: a hatch line, a hair, a flame's tip. */
export const TAPER: Profile = (t) => (1 - t) ** 0.8;
/** Lifted at the start and pressed at the end: a stroke that arrives. */
export const ARRIVE: Profile = (t) => t ** 0.8;
/** Even, with only the very ends lifted: a rule, a silhouette. */
export const EVEN: Profile = (t) => Math.min(1, Math.sin(Math.PI * t) * 3.2);
/** A burin's cut: deep at once, a long even run, a sharp lift. */
export const CUT: Profile = (t) => Math.min(1, t * 9, (1 - t) * 4);

export interface PenOptions {
  profile?: Profile;
  /** Width at its thinnest, as a share of the full width. */
  min?: number;
  /** Seeded pressure that wanders along the stroke, as a share of the width. */
  pressure?: number;
  r?: Rand;
  /** Samples per segment of the spline through the points. */
  steps?: number;
  /** Draw straight between the points instead of through a curve. */
  straight?: boolean;
}

/**
 * A pen stroke: the points drawn through as a curve, its width following the profile, filled. This
 * is what makes a line drawn instead of plotted: give silhouettes and contours to the pen and leave
 * plain strokes to the hatching.
 */
export function pen(pts: readonly Pt[], width: number, opts: PenOptions = {}): string {
  const profile = opts.profile ?? SWELL;
  const min = opts.min ?? 0.12;
  const pressure = opts.pressure ?? 0.18;
  const r = opts.r ?? rand(Math.round(pts[0].x * 31 + pts[0].y * 17 + width * 101));
  const path = opts.straight ? densify(pts, 2.5) : spline(pts, opts.steps ?? 4);
  if (path.length < 2) return '';
  const n = path.length;
  const lengths = [0];
  for (let i = 1; i < n; i++) lengths.push(lengths[i - 1] + Math.hypot(path[i].x - path[i - 1].x, path[i].y - path[i - 1].y));
  const total = lengths[n - 1] || 1;
  const k1 = 1.2 + r() * 1.6;
  const ph = r() * Math.PI * 2;
  const left: Pt[] = [];
  const right: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const a = path[Math.max(0, i - 1)];
    const b = path[Math.min(n - 1, i + 1)];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    const t = lengths[i] / total;
    const press = 1 + Math.sin(ph + t * Math.PI * 2 * k1) * pressure;
    const w = (width * (min + (1 - min) * profile(t)) * press) / 2;
    left.push({ x: path[i].x + nx * w, y: path[i].y + ny * w });
    right.push({ x: path[i].x - nx * w, y: path[i].y - ny * w });
  }
  return `${poly(left)}L${right.reverse().map((p) => `${n2(p.x)} ${n2(p.y)}`).join('L')}Z`;
}

/** Points along straight segments, every `step` units, so a straight stroke can still swell. */
function densify(pts: readonly Pt[], step: number): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    const count = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / step));
    for (let k = 0; k < count; k++) out.push({ x: a.x + ((b.x - a.x) * k) / count, y: a.y + ((b.y - a.y) * k) / count });
  }
  out.push(pts[pts.length - 1]);
  return out;
}

/**
 * An outline drawn the way an engraver draws one: heavy along the side away from the light, thin
 * or broken along the side toward it. `light` is the direction the light comes from, in degrees
 * clockwise from east (the candle is up and to the left: about 225). `lost` leaves that much of the
 * lit side out altogether, as a share of the whole outline.
 */
export function outline(pts: readonly Pt[], width: number, light = 225, lost = 0, r?: Rand): string {
  const closed = [...pts, pts[0]];
  const path = spline(closed, 6);
  const n = path.length;
  const la = (light * Math.PI) / 180;
  const lx = Math.cos(la);
  const ly = Math.sin(la);
  let cx = 0;
  let cy = 0;
  for (const p of pts) { cx += p.x; cy += p.y; }
  cx /= pts.length;
  cy /= pts.length;
  // Facing: 1 where the outline faces the light, -1 away from it.
  const facing = path.map((p) => {
    const ox = p.x - cx;
    const oy = p.y - cy;
    const len = Math.hypot(ox, oy) || 1;
    return (ox * lx + oy * ly) / len;
  });
  const rr = r ?? rand(Math.round(cx * 13 + cy * 7));
  const runs: Pt[][] = [];
  let run: Pt[] = [];
  const widths: number[][] = [];
  let ws: number[] = [];
  path.forEach((p, i) => {
    const lit = facing[i] > 1 - lost * 2;
    if (lit && lost > 0) {
      if (run.length > 1) { runs.push(run); widths.push(ws); }
      run = [];
      ws = [];
      return;
    }
    run.push(p);
    ws.push(width * (0.55 + 0.45 * (1 - facing[i]) / 2) * (0.9 + rr() * 0.2));
  });
  if (run.length > 1) { runs.push(run); widths.push(ws); }
  return runs.map((points, k) => ribbon(points, widths[k])).join('');
}

/** A filled band along the points, each point with its own width: the pen with a hand-set profile. */
export function ribbon(path: readonly Pt[], widths: readonly number[]): string {
  const n = path.length;
  if (n < 2) return '';
  const left: Pt[] = [];
  const right: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const a = path[Math.max(0, i - 1)];
    const b = path[Math.min(n - 1, i + 1)];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    const w = widths[i] / 2;
    left.push({ x: path[i].x - (dy / len) * w, y: path[i].y + (dx / len) * w });
    right.push({ x: path[i].x + (dy / len) * w, y: path[i].y - (dx / len) * w });
  }
  return `${poly(left)}L${right.reverse().map((p) => `${n2(p.x)} ${n2(p.y)}`).join('L')}Z`;
}

/* ───────────── hatching that follows the form ───────────── */

export interface HatchOptions {
  r?: Rand;
  /** Bunch the lines toward B (above 1) or toward A (below 1): the shadow side gets them closer. */
  bias?: number;
  /** Draw each line only over this stretch of the guides, 0 to 1. A function lets each line choose. */
  span?: [number, number] | ((u: number, k: number) => [number, number]);
  /** Hand wobble, in units. */
  wobble?: number;
  /** Drop the first and last line, which would sit on the guides themselves. */
  inside?: boolean;
}

/**
 * Lines that run between two guide curves, each a blend of the two: the shading of a cylinder (its
 * two edges as guides), a fold of cloth (the fold and its hem), a hill (its ridge and its foot). Draw
 * the result with one stroke width as a single path.
 */
export function between(A: readonly Pt[], B: readonly Pt[], count: number, opts: HatchOptions = {}): string {
  const samples = Math.max(A.length, B.length, 8);
  const a = resample(A, samples);
  const b = resample(B, samples);
  const r = opts.r ?? rand(count * 97 + samples);
  const bias = opts.bias ?? 1;
  const wob = opts.wobble ?? 0.25;
  let d = '';
  const first = opts.inside === false ? 0 : 1;
  const last = opts.inside === false ? count - 1 : count;
  for (let k = first; k <= last; k++) {
    if (opts.inside !== false && (k === 0 || k === count)) continue;
    const u = (k / count) ** bias;
    const [t0, t1] = typeof opts.span === 'function' ? opts.span(u, k) : opts.span ?? [0, 1];
    if (t1 - t0 < 0.02) continue;
    const i0 = Math.floor(t0 * (samples - 1));
    const i1 = Math.ceil(t1 * (samples - 1));
    const pts: Pt[] = [];
    const ph = r() * 6.28;
    for (let i = i0; i <= i1; i++) {
      const w = Math.sin(ph + i * 0.7) * wob;
      pts.push({ x: a[i].x + (b[i].x - a[i].x) * u + w, y: a[i].y + (b[i].y - a[i].y) * u + w * 0.6 });
    }
    d += curve(thin(pts));
  }
  return d;
}

/** Keep at most every other point of a long run, so a curve stays short on the page. */
function thin(pts: Pt[]): Pt[] {
  if (pts.length <= 6) return pts;
  const out = pts.filter((_, i) => i % 2 === 0);
  if (out[out.length - 1] !== pts[pts.length - 1]) out.push(pts[pts.length - 1]);
  return out;
}

/**
 * Cross-contours: short strokes from guide A to guide B at intervals, each bowed so it reads as
 * running round the form (a column's rings, the turns of a rope, the ribs of a bell).
 */
export function rungs(A: readonly Pt[], B: readonly Pt[], count: number, bow = 0, opts: { r?: Rand; from?: number; to?: number; wobble?: number } = {}): string {
  const samples = Math.max(count + 1, 8);
  const a = resample(A, samples);
  const b = resample(B, samples);
  const r = opts.r ?? rand(count * 31 + samples);
  const from = opts.from ?? 0;
  const to = opts.to ?? 1;
  let d = '';
  for (let k = 0; k <= count; k++) {
    const t = count ? k / count : 0;
    const i = Math.round(t * (samples - 1));
    const p = a[i];
    const q = b[i];
    const sx = p.x + (q.x - p.x) * from;
    const sy = p.y + (q.y - p.y) * from;
    const ex = p.x + (q.x - p.x) * to;
    const ey = p.y + (q.y - p.y) * to;
    const mx = (sx + ex) / 2 + jit(r) * (opts.wobble ?? 0.2);
    const my = (sy + ey) / 2 + bow;
    d += `M${n2(sx)} ${n2(sy)}Q${n2(mx)} ${n2(my + bow)} ${n2(ex)} ${n2(ey)}`;
  }
  return d;
}

/**
 * Parallel strokes across a region at an angle, each one trimmed to lie inside the shape given by
 * `inside`. Unlike a clip, the strokes begin and end on the form, so their ends can taper: use this
 * where a clip would leave a hard cut edge that looks printed by a machine.
 */
export function fill(inside: (x: number, y: number) => boolean, box: [number, number, number, number], angle: number, gap: number, opts: { r?: Rand; wobble?: number; jag?: number; keep?: (x: number, y: number) => boolean } = {}): string {
  const [x, y, w, h] = box;
  const r = opts.r ?? rand(Math.round(x * 7 + y * 13 + angle));
  const rad = (angle * Math.PI) / 180;
  const dx = Math.cos(rad);
  const dy = Math.sin(rad);
  const cx = x + w / 2;
  const cy = y + h / 2;
  const reach = Math.hypot(w, h) / 2;
  const step = Math.max(0.6, gap / 3);
  let d = '';
  for (let o = -reach; o <= reach; o += gap * (0.85 + r() * 0.3)) {
    const px = cx - dy * o;
    const py = cy + dx * o;
    let run: Pt[] = [];
    const flush = () => {
      if (run.length >= 2) {
        const jag = opts.jag ?? 0.35;
        const a = run[0];
        const b = run[run.length - 1];
        // The stroke stops a little short or runs a little long: a hand, not a stencil.
        const s0 = jit(r) * jag * gap;
        const s1 = jit(r) * jag * gap;
        d += `M${n2(a.x - dx * s0)} ${n2(a.y - dy * s0)}L${n2(b.x + dx * s1)} ${n2(b.y + dy * s1)}`;
      }
      run = [];
    };
    for (let t = -reach; t <= reach; t += step) {
      const qx = px + dx * t;
      const qy = py + dy * t;
      if (inside(qx, qy) && (!opts.keep || opts.keep(qx, qy))) run.push({ x: qx, y: qy });
      else flush();
    }
    flush();
  }
  return d;
}

/**
 * The depths a burin cuts, in units: a line is one of these widths, never something between, so a
 * whole field of toned lines prints as a handful of paths.
 */
const CUTS = [0.12, 0.17, 0.23, 0.3, 0.38, 0.47, 0.57, 0.68, 0.8, 0.94, 1.1, 1.3] as const;
const cutOf = (w: number) => {
  let c = 0;
  while (c < CUTS.length - 1 && (CUTS[c] + CUTS[c + 1]) / 2 < w) c++;
  return c;
};

export interface ToneOptions {
  r?: Rand;
  /** Widest a line may swell, in units. Lines at full tone nearly close up the gap between them. */
  max?: number;
  /** Thinnest a line may be before it is lifted, in units. */
  min?: number;
  /** A gentle swell along each line, in units, so the lines are cut by hand. */
  wave?: number;
  /** How finely the tone is read along a line. */
  step?: number;
  /** Lines start at this offset across the box, as a share of the gap, so two fields can interleave. */
  phase?: number;
  /** Below this tone the line is lifted altogether. */
  floor?: number;
}

/** Collects runs of toned line by depth of cut, and prints them as one path per depth. */
class Burin {
  private paths: string[] = CUTS.map(() => '');
  private cls = -1;
  private run: Pt[] = [];
  constructor(private readonly min: number, private readonly floor: number) {}
  /** The line reaches (x, y), where it should be `w` wide; `v` is the tone there. */
  to(x: number, y: number, w: number, v: number) {
    if (v < this.floor || w < this.min * 0.6) { this.lift(); return; }
    const c = cutOf(Math.max(this.min, w));
    if (c !== this.cls) {
      const last = this.run[this.run.length - 1];
      this.flush();
      if (last) this.run.push(last);
      this.cls = c;
    }
    this.run.push({ x, y });
  }
  lift() { this.flush(); this.cls = -1; }
  private flush() {
    if (this.cls >= 0 && this.run.length > 1) this.paths[this.cls] += poly1(thinStraight(this.run));
    this.run = [];
  }
  print(): string {
    this.lift();
    const body = this.paths.map((d, c) => (d ? `<path d="${d}" stroke-width="${CUTS[c]}"/>` : '')).join('');
    return body ? `<g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">${body}</g>` : '';
  }
}

/**
 * Tone by line, the way an engraver makes it: parallel lines across a box whose width follows
 * `tone(x, y)` (0 is bare paper, 1 the darkest the plate can print). A line swells where the picture
 * is dark, thins where it pales and stops where it is bare, so one set of lines can model a sky going
 * dark around a sun, or a wall in shadow, with no edge drawn at all. Drawn in currentColor.
 */
export function toneLines(box: readonly [number, number, number, number], angle: number, gap: number, tone: (x: number, y: number) => number, opts: ToneOptions = {}): string {
  const [x, y, w, h] = box;
  const r = opts.r ?? rand(Math.round(x * 7 + y * 13 + angle * 3 + gap * 100));
  const max = opts.max ?? gap * 0.78;
  const wave = opts.wave ?? gap * 0.2;
  const step = opts.step ?? Math.max(0.5, gap * 0.6);
  const burin = new Burin(opts.min ?? 0.12, opts.floor ?? 0.04);
  const rad = (angle * Math.PI) / 180;
  const dx = Math.cos(rad);
  const dy = Math.sin(rad);
  const cx = x + w / 2;
  const cy = y + h / 2;
  const reach = Math.hypot(w, h) / 2 + gap;
  const within = (qx: number, qy: number) => qx >= x - 0.5 && qx <= x + w + 0.5 && qy >= y - 0.5 && qy <= y + h + 0.5;
  for (let o = -reach + (opts.phase ?? 0) * gap; o <= reach; o += gap * (0.94 + r() * 0.12)) {
    const ph = r() * 6.28;
    const k = 0.04 + r() * 0.05;
    for (let t = -reach; t <= reach; t += step) {
      const sway = Math.sin(ph + t * k) * wave;
      const qx = cx - dy * (o + sway) + dx * t;
      const qy = cy + dx * (o + sway) + dy * t;
      if (!within(qx, qy)) { burin.lift(); continue; }
      const v = Math.max(0, Math.min(1, tone(qx, qy)));
      burin.to(qx, qy, max * v, v);
    }
    burin.lift();
  }
  return burin.print();
}

/**
 * Level lines at the given heights, from x0 to x1, each swelling with `tone` like `toneLines`: an
 * engraved sky whose lines open toward the horizon, or ground whose furrows close up into the distance.
 * A line's widest is a share of the gap to its neighbour.
 */
export function toneRows(ys: readonly number[], x0: number, x1: number, tone: (x: number, y: number) => number, opts: ToneOptions = {}): string {
  const r = opts.r ?? rand(Math.round(x0 * 7 + ys.length * 13 + x1));
  const step = opts.step ?? 0.9;
  const burin = new Burin(opts.min ?? 0.12, opts.floor ?? 0.04);
  for (let i = 0; i < ys.length; i++) {
    const y = ys[i];
    const gap = Math.abs((ys[i + 1] ?? ys[i - 1] ?? y + 2) - y);
    const max = opts.max ?? gap * 0.78;
    const wave = opts.wave ?? gap * 0.16;
    const ph = r() * 6.28;
    const k = 0.04 + r() * 0.05;
    for (let x = x0; x <= x1 + 0.01; x += step) {
      const yy = y + Math.sin(ph + x * k) * wave;
      const v = Math.max(0, Math.min(1, tone(x, yy)));
      burin.to(x, yy, max * v, v);
    }
    burin.lift();
  }
  return burin.print();
}

/** Heights from `y0` to `y1` whose spacing runs from `g0` to `g1`: rows for `toneRows`. */
export function rowsBetween(y0: number, y1: number, g0: number, g1: number, r?: Rand, ease = 1.3): number[] {
  const out: number[] = [];
  let y = y0;
  while (y <= y1) {
    out.push(y);
    const t = (y - y0) / Math.max(0.001, y1 - y0);
    y += (g0 + (g1 - g0) * t ** ease) * (r ? 0.92 + r() * 0.16 : 1);
  }
  return out;
}

/** Smooth seeded noise in the plane, about 0 to 1, varying over `scale` units. */
export function noise2(seed: number, scale: number): (x: number, y: number) => number {
  const cell = (i: number, j: number) => {
    let h = (Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(seed, 2246822519)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
  return (x, y) => {
    const fx = x / scale;
    const fy = y / scale;
    const i = Math.floor(fx);
    const j = Math.floor(fy);
    const u = fx - i;
    const v = fy - j;
    const su = u * u * (3 - 2 * u);
    const sv = v * v * (3 - 2 * v);
    const a = cell(i, j) + (cell(i + 1, j) - cell(i, j)) * su;
    const b = cell(i, j + 1) + (cell(i + 1, j + 1) - cell(i, j + 1)) * su;
    return a + (b - a) * sv;
  };
}

/** Drop points that lie almost on the line between their neighbours: a straight run needs only its ends. */
function thinStraight(pts: Pt[]): Pt[] {
  if (pts.length <= 2) return pts;
  const out: Pt[] = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) {
    const a = out[out.length - 1];
    const b = pts[i + 1];
    const p = pts[i];
    const vx = b.x - a.x;
    const vy = b.y - a.y;
    const len = Math.hypot(vx, vy) || 1;
    const off = Math.abs((p.x - a.x) * vy - (p.y - a.y) * vx) / len;
    if (off > 0.12) out.push(p);
  }
  out.push(pts[pts.length - 1]);
  return out;
}

/** A soft step from 0 at `a` to 1 at `b`. */
export function smooth(a: number, b: number, v: number): number {
  const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

/** Inside an ellipse: for `fill`. */
export const inEllipse = (cx: number, cy: number, rx: number, ry: number) => (x: number, y: number) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;

/** Inside a polygon (even-odd): for `fill`. */
export function inPoly(pts: readonly Pt[]): (x: number, y: number) => boolean {
  return (x, y) => {
    let hit = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const a = pts[i];
      const b = pts[j];
      if ((a.y > y) !== (b.y > y) && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y || 1e-9) + a.x) hit = !hit;
    }
    return hit;
  };
}

/**
 * Shading on a round thing: arcs about a point offset from its middle away from the light, so they
 * crowd on the shadow side and leave the lit shoulder bare. Clip the result to the shape.
 */
export function shell(cx: number, cy: number, radius: number, light = 225, count = 7, opts: { r?: Rand; from?: number; sweep?: number } = {}): string {
  const r = opts.r ?? rand(Math.round(cx * 3 + cy * 5 + radius));
  const la = (light * Math.PI) / 180;
  // The centre of the arcs sits on the lit side, so the arcs bunch on the far side.
  const ox = cx + Math.cos(la) * radius * 0.55;
  const oy = cy + Math.sin(la) * radius * 0.55;
  const away = light + 180;
  const sweep = opts.sweep ?? 150;
  let d = '';
  for (let k = 0; k < count; k++) {
    const t = (opts.from ?? 0.55) + ((1 - (opts.from ?? 0.55)) * (k + 0.5)) / count;
    const rad = radius * 1.55 * t;
    const half = sweep / 2 * (0.75 + r() * 0.3);
    d += curve(arcPts(ox, oy, rad, rad, away - half, away + half, 10));
  }
  return d;
}

/** A field of dots, thinning out from the middle: dust, a soft shadow, the grain of stone. */
export function stipple(cx: number, cy: number, rx: number, ry: number, count: number, r: Rand, falloff = 1.4): string {
  let d = '';
  for (let i = 0; i < count; i++) {
    const a = r() * Math.PI * 2;
    const m = r() ** falloff;
    d += `M${n2(cx + Math.cos(a) * rx * m)} ${n2(cy + Math.sin(a) * ry * m)}h0.01`;
  }
  return d;
}

/* ───────────── colour laid by hand ───────────── */

/**
 * A wash of colour laid on after the print, by hand: thin, a little outside the lines on one side
 * and short of them on the other, as every hand-coloured plate is. The colour sits under the ink.
 */
export function wash(d: string, color: string, opacity = 0.45, r?: Rand, slip = 0.9): string {
  const rr = r ?? rand(d.length);
  const dx = jit(rr) * slip;
  const dy = jit(rr) * slip;
  return `<path d="${d}" fill="${color}" opacity="${opacity}" transform="translate(${n2(dx)} ${n2(dy)})" style="mix-blend-mode:multiply"/>`;
}

/* ───────────── markup ───────────── */

/** Strokes in one ink and one weight, as a single path. */
export const lines = (d: string, width: number, color: string = INK.lacquer, more = '') =>
  d ? `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"${more}/>` : '';

/** Filled shapes in one ink, as a single path. */
export const solid = (d: string, color: string = INK.lacquer, more = '') => (d ? `<path d="${d}" fill="${color}"${more}/>` : '');

/** Dots from `stipple`, drawn as round pen-touches. */
export const dots = (d: string, size: number, color: string = INK.lacquer, more = '') =>
  d ? `<path d="${d}" fill="none" stroke="${color}" stroke-width="${size}" stroke-linecap="round"${more}/>` : '';

/**
 * Ids for clips and masks in drawings that are cached: the drawing is built once with `§` standing
 * for its prefix, and each copy put on the page is given a prefix of its own, so two copies never
 * share a clip.
 */
let copies = 0;
let prefix = 'k';
export function unique(markup: string): string {
  copies = (copies + 1) % 1e9;
  return markup.replace(/§/g, `${prefix}${copies.toString(36)}`);
}

/**
 * Names the ids given out from here on with a prefix of their own: drawings made apart from the page
 * (src/art/drawer.ts) never share an id with one the page made itself.
 */
export function nameApart(own: string): void {
  prefix = own;
}

/** A clip path named with the `§` prefix, for drawings passed through `unique`. */
export const clipDef = (name: string, d: string) => `<clipPath id="§${name}"><path d="${d}"/></clipPath>`;
export const clipUse = (name: string) => `clip-path="url(#§${name})"`;
