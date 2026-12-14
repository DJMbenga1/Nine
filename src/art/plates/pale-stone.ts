import { INK } from '../palette';
import { jit, type Pt, type Rand } from '../rough';
import { SWELL, TAPER, curve, dots, inPoly, lines, n1, n2, noise2, pen, poly, poly1, pt, resample, smooth, solid, spline, stipple } from '../ink';
import { sub } from '../motifs';
import { IMG, IMG_B, IMG_R, type PlateDef } from './frame';

/**
 * The Pale Stone. Another student's specimen drawer, pulled out a little crooked and seen from
 * above: twelve compartments, one stone of each nature bedded in cotton, each with its label written
 * small. One stone has gone pale. Nothing is left of it but its outline; it throws no shadow, and its
 * label is blank. In the dark at the back, where the drawer goes into the cabinet, somebody is
 * looking at the others.
 */

const PAPER = INK.bone;
/** The front edge of the cabinet's top: the drawer comes out from under it. */
const EDGE = 35.5;
/** The drawer sits askew, pulled farther out on the right; it is drawn square and turned. */
const TILT = 1.4;
const PIVOT = pt(100, 125);
const D = { x0: 21, x1: 179, y0: 48, y1: 202 };
const WALL = 4.4;
const BACK = 4;
const FRONT = 9;
const PART = 1.8;
const IN = { x0: D.x0 + WALL, x1: D.x1 - WALL, y0: D.y0 + BACK, y1: D.y1 - FRONT };
const CW = (IN.x1 - IN.x0 - PART * 2) / 3;
const CH = (IN.y1 - IN.y0 - PART * 3) / 4;
const KNOB = { neck: 2.4, head: 5.4, w: 13 };

const rad = (d: number) => (d * Math.PI) / 180;
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const SIN = Math.sin(rad(TILT));
const COS = Math.cos(rad(TILT));
/** From the drawer's own square coordinates to the plate's. */
const toWorld = (p: Pt): Pt => pt(PIVOT.x + (p.x - PIVOT.x) * COS - (p.y - PIVOT.y) * SIN, PIVOT.y + (p.x - PIVOT.x) * SIN + (p.y - PIVOT.y) * COS);
/** Where the back of the drawer is, in the plate, at a given x. */
const backY = (x: number) => PIVOT.y + ((x - PIVOT.x) * SIN) / COS + (D.y0 - PIVOT.y) / COS;

type Kind = 'stone' | 'gold' | 'pearl' | 'ember' | 'trickster' | 'mirror' | 'eternal' | 'void' | 'moonstone' | 'crown' | 'phantom' | 'eclipse';

interface Spec {
  kind: Kind;
  /** Centre, from the middle of its compartment. */
  at: [number, number];
  /** Radii. */
  size: [number, number];
  rot: number;
  /** How far the outline wanders from an ellipse. */
  lump: number;
  /** Corners: 2 is an ellipse, more is squarer. */
  sq?: number;
  /** The label's centre from the middle of the compartment, and its turn. */
  label: [number, number, number];
}

/** One of each nature, in the order of the catalogue: common, uncommon, rare, legendary. */
const SPECS: Spec[] = [
  { kind: 'stone', at: [-5, -2.6], size: [13.4, 9.6], rot: -14, lump: 0.09, label: [11.8, 11.2, -3] },
  { kind: 'gold', at: [-4.5, -2.4], size: [12.6, 9.4], rot: 8, lump: 0.2, label: [12, 11.2, 2] },
  { kind: 'pearl', at: [5, -2.6], size: [9.6, 9.1], rot: 0, lump: 0.02, label: [-11.4, 11.2, -2] },
  { kind: 'ember', at: [-3.5, -2.6], size: [13, 10], rot: 20, lump: 0.15, label: [12, 11.4, 3] },
  { kind: 'trickster', at: [-4, -2.6], size: [15, 10.2], rot: -6, lump: 0.06, sq: 2.6, label: [11.4, 11.4, -1] },
  { kind: 'mirror', at: [3.5, -2.8], size: [14, 9.6], rot: 15, lump: 0.05, label: [-11.4, 11.4, 2] },
  { kind: 'eternal', at: [-4, -2.6], size: [14, 10.6], rot: -20, lump: 0.03, label: [12, 11.4, -2] },
  { kind: 'void', at: [-3.4, -2.4], size: [14.6, 10], rot: 10, lump: 0.06, label: [11.8, 11.4, 1.5] },
  { kind: 'moonstone', at: [4, -2.6], size: [12.4, 9.2], rot: 0, lump: 0.0, label: [-11.6, 11.4, -1.5] },
  { kind: 'crown', at: [-5, -2.4], size: [12.8, 11.2], rot: -8, lump: 0.05, label: [12, 11.4, 2] },
  { kind: 'phantom', at: [-3.4, -3], size: [17, 6.8], rot: -18, lump: 0, label: [12, 11.8, -2] },
  { kind: 'eclipse', at: [3.4, -2.8], size: [11.2, 10.8], rot: 0, lump: 0.03, label: [-11.6, 11.4, 2] },
];
/** The one that has gone pale. Any nature might; this time it is the Eternal, which is a joke at nobody's expense. */
const PALE: Kind = 'eternal';

/** Native gold, across the stone (u, v, radius): a body, and the knobs grown onto it. */
const GOLD: readonly (readonly [number, number, number])[] = [
  [0, 0.06, 0.64],
  [-0.52, -0.22, 0.42],
  [-0.72, 0.28, 0.28],
  [-0.12, -0.6, 0.32],
  [0.36, -0.46, 0.3],
  [0.66, 0.02, 0.36],
  [0.46, 0.5, 0.34],
  [-0.3, 0.6, 0.3],
  [0.14, 0.66, 0.22],
];

/** Light from the upper left and above, for modelling round things. */
const LIGHT = (() => {
  const v = [-0.52, -0.6, 0.6];
  const l = Math.hypot(v[0], v[1], v[2]);
  return [v[0] / l, v[1] / l, v[2] / l] as const;
})();

/* ───────────── the burin ───────────── */

/** The depths I cut at. Few of them, so a line seldom changes depth and the plate stays light. */
const CUTS = [0.14, 0.2, 0.28, 0.38, 0.5, 0.65, 0.84] as const;

/** A number of tenths, written as briefly as SVG allows: no leading zero. */
function tenths(k: number): string {
  const t = (k / 10).toString();
  return t.startsWith('0.') ? t.slice(1) : t.startsWith('-0.') ? `-${t.slice(2)}` : t;
}

/** Numbers run together the way path data allows: a minus sign is its own separator. */
function joined(nums: readonly string[]): string {
  let d = '';
  for (let i = 0; i < nums.length; i++) d += i && !nums[i].startsWith('-') ? ` ${nums[i]}` : nums[i];
  return d;
}

/**
 * A line through points at a tenth of a unit, each step written from the last. The steps are taken
 * between rounded points, so nothing drifts however long the line.
 */
function rel(pts: readonly Pt[]): string {
  let px = Math.round(pts[0].x * 10);
  let py = Math.round(pts[0].y * 10);
  const nums: string[] = [];
  for (let i = 1; i < pts.length; i++) {
    const x = Math.round(pts[i].x * 10);
    const y = Math.round(pts[i].y * 10);
    if (x === px && y === py) continue;
    nums.push(tenths(x - px), tenths(y - py));
    px = x;
    py = y;
  }
  return nums.length ? `M${tenths(Math.round(pts[0].x * 10))} ${tenths(Math.round(pts[0].y * 10))}l${joined(nums)}` : '';
}

/** One straight cut, as short as it can be written: level and upright ones need only one number at the end. */
function seg(a: Pt, b: Pt): string {
  const ax = Math.round(a.x * 10);
  const ay = Math.round(a.y * 10);
  const bx = Math.round(b.x * 10);
  const by = Math.round(b.y * 10);
  const m = `M${tenths(ax)} ${tenths(ay)}`;
  if (ay === by) return ax === bx ? '' : `${m}h${tenths(bx - ax)}`;
  if (ax === bx) return `${m}v${tenths(by - ay)}`;
  return `${m}l${joined([tenths(bx - ax), tenths(by - ay)])}`;
}

/**
 * Lines laid along curves of my own (straight hatching, rings round a stone, grain round a knot),
 * each swelling and thinning with a tone, printed as one path per depth of cut. A straight line keeps
 * only the ends of each run.
 */
class Burin {
  private paths: string[] = CUTS.map(() => '');
  cut(curves: readonly Pt[][], tone: (x: number, y: number) => number, max: number, straight = false, floor = 0.05): this {
    for (const c of curves) {
      let run: Pt[] = [];
      let cls = -1;
      const flush = () => {
        if (cls >= 0 && run.length > 1) this.paths[cls] += straight ? seg(run[0], run[run.length - 1]) : rel(run);
        run = [];
      };
      for (const p of c) {
        const v = clamp01(tone(p.x, p.y));
        const w = max * v;
        if (v < floor || w < 0.09) { flush(); cls = -1; continue; }
        let k = 0;
        while (k < CUTS.length - 1 && (CUTS[k] + CUTS[k + 1]) / 2 < w) k++;
        if (k !== cls) {
          const last = run[run.length - 1];
          flush();
          if (last) run.push(last);
          cls = k;
        }
        run.push(p);
      }
      flush();
    }
    return this;
  }
  print(color: string = INK.lacquer): string {
    const body = this.paths.map((d, k) => (d ? `<path d="${d}" stroke-width="${CUTS[k]}"/>` : '')).join('');
    return body ? `<g fill="none" stroke="${color}" stroke-linecap="round" stroke-linejoin="round">${body}</g>` : '';
  }
}

/** Straight strokes across a box at an angle, each a hair off parallel, sampled every `step`. */
function strokes(box: readonly [number, number, number, number], angle: number, gap: number, r: Rand, step = 1.0, jitter = 0.7): Pt[][] {
  const [x, y, w, h] = box;
  const cx = x + w / 2;
  const cy = y + h / 2;
  const reach = Math.hypot(w, h) / 2 + gap;
  const out: Pt[][] = [];
  for (let o = -reach; o <= reach; o += gap * (0.93 + r() * 0.14)) {
    const a = rad(angle + jit(r) * jitter);
    const dx = Math.cos(a);
    const dy = Math.sin(a);
    const line: Pt[] = [];
    for (let t = -reach; t <= reach; t += step) {
      const qx = cx - dy * o + dx * t;
      const qy = cy + dx * o + dy * t;
      if (qx >= x - 0.3 && qx <= x + w + 0.3 && qy >= y - 0.3 && qy <= y + h + 0.3) line.push(pt(qx, qy));
    }
    if (line.length > 1) out.push(line);
  }
  return out;
}

/** Rings about a point, the shape of the stone: contour lines for something round. */
function rings(o: Pt, rx: number, ry: number, rot: number, gap: number, reach: number, step = 2.2): Pt[][] {
  const out: Pt[][] = [];
  const cr = Math.cos(rad(rot));
  const sr = Math.sin(rad(rot));
  const k = ry / rx;
  for (let s = gap * 0.8; s < reach; s += gap) {
    const n = Math.max(10, Math.ceil((2 * Math.PI * s) / step));
    const ring: Pt[] = [];
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI * 2;
      const lx = Math.cos(a) * s;
      const ly = Math.sin(a) * s * k;
      ring.push(pt(o.x + lx * cr - ly * sr, o.y + lx * sr + ly * cr));
    }
    out.push(ring);
  }
  return out;
}

/**
 * Wood: long lines along the board, wandering round its figure, swelling where the late wood is dark.
 * `vertical` runs the grain up and down the plate.
 */
function grain(b: Burin, x0: number, y0: number, x1: number, y1: number, gap: number, r: Rand, opts: { vertical?: boolean; base?: number; amp?: number; max?: number; shade?: (x: number, y: number) => number } = {}): void {
  const vertical = opts.vertical ?? false;
  const wander = noise2(Math.floor(r() * 1e6), 22);
  const figure = noise2(Math.floor(r() * 1e6), 9);
  const [a0, a1, b0, b1] = vertical ? [y0, y1, x0, x1] : [x0, x1, y0, y1];
  const flow = (a: number, bb: number) => (wander(a, bb) - 0.5) * gap * 3.4 + Math.sin(a * 0.035 + bb * 0.21) * gap * 0.6;
  const curves: Pt[][] = [];
  for (let bb = b0 - gap * 2; bb <= b1 + gap * 2; bb += gap * (0.88 + r() * 0.24)) {
    const line: Pt[] = [];
    for (let a = a0 - 1; a <= a1 + 4; a += 4) {
      const across = bb + flow(a, bb);
      line.push(vertical ? pt(across, a) : pt(a, across));
    }
    curves.push(line);
  }
  const base = opts.base ?? 0.3;
  const amp = opts.amp ?? 0.3;
  b.cut(curves, (x, y) => {
    const [a, bb] = vertical ? [y, x] : [x, y];
    if (bb < b0 || bb > b1 || a < a0 || a > a1) return 0;
    const late = 0.5 + 0.5 * Math.sin((bb - flow(a, bb) * 0.55) * 0.62 + figure(a, bb) * 3.2);
    const v = base + amp * (late ** 4 - 0.25);
    return opts.shade ? v * opts.shade(x, y) : v;
  }, opts.max ?? gap * 0.72);
}

/** A closed Catmull-Rom loop through the points, sampled. */
function loop(pts: readonly Pt[], steps = 4): Pt[] {
  const n = pts.length;
  const out: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const p3 = pts[(i + 2) % n];
    for (let s = 0; s < steps; s++) {
      const t = s / steps;
      const t2 = t * t;
      const t3 = t2 * t;
      out.push(pt(
        0.5 * (2 * p1.x + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
        0.5 * (2 * p1.y + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3),
      ));
    }
  }
  return out;
}

/** A closed outline at one decimal. */
const ring1 = (pts: readonly Pt[]) => `${poly1(pts)}Z`;

/** An outline as a band, cut heavier on the side away from the light. Fill it even-odd. */
function rim(pts: readonly Pt[], width: number, count = 32): string {
  const ring = resample([...pts, pts[0]], count + 1).slice(0, count);
  let cx = 0;
  let cy = 0;
  for (const p of ring) { cx += p.x; cy += p.y; }
  cx /= count;
  cy /= count;
  const outer: Pt[] = [];
  const inner: Pt[] = [];
  for (let k = 0; k < count; k++) {
    const a = ring[(k - 1 + count) % count];
    const b = ring[(k + 1) % count];
    const p = ring[k];
    let nx = b.y - a.y;
    let ny = a.x - b.x;
    const l = Math.hypot(nx, ny) || 1;
    nx /= l;
    ny /= l;
    if (nx * (p.x - cx) + ny * (p.y - cy) < 0) { nx = -nx; ny = -ny; }
    const facing = -(nx + ny) * Math.SQRT1_2;
    const w = width * (0.4 + (0.6 * (1 - facing)) / 2) * 0.5;
    outer.push(pt(p.x + nx * w, p.y + ny * w));
    inner.push(pt(p.x - nx * w, p.y - ny * w));
  }
  return `${rel(outer)}Z${rel(inner.reverse())}Z`;
}

/* ───────────── the specimens ───────────── */

interface Stone {
  spec: Spec;
  c: Pt;
  pts: Pt[];
  inside: (x: number, y: number) => boolean;
  /** A point's place across the stone: (0, 0) its middle, 1 its rim. */
  uv: (x: number, y: number) => [number, number];
  at: (u: number, v: number) => Pt;
  box: [number, number, number, number];
}

/** The middle of a compartment. */
const cellMid = (i: number) => pt(IN.x0 + (i % 3) * (CW + PART) + CW / 2, IN.y0 + Math.floor(i / 3) * (CH + PART) + CH / 2);

function makeStone(spec: Spec, i: number, r: Rand): Stone {
  const m = cellMid(i);
  const cx = m.x + spec.at[0];
  const cy = m.y + spec.at[1];
  const [rx, ry] = spec.size;
  const cr = Math.cos(rad(spec.rot));
  const sr = Math.sin(rad(spec.rot));
  const at = (u: number, v: number) => pt(cx + u * rx * cr - v * ry * sr, cy + u * rx * sr + v * ry * cr);
  const uv = (x: number, y: number): [number, number] => {
    const dx = x - cx;
    const dy = y - cy;
    return [(dx * cr + dy * sr) / rx, (-dx * sr + dy * cr) / ry];
  };
  let pts: Pt[];
  if (spec.kind === 'phantom') {
    // A quartz crystal lying on one face: a broken end, a long prism, a point.
    pts = [at(-0.96, -1), at(0.36, -1), at(1, 0), at(0.36, 1), at(-0.98, 1), at(-0.9, 0.55), at(-1.04, 0.18), at(-0.92, -0.2), at(-1.03, -0.62)];
  } else if (spec.kind === 'gold') {
    // A nugget's edge is the edge of its knobs, nicked where two of them meet.
    const raw: [number, number][] = [];
    const N = 48;
    for (let k = 0; k < N; k++) {
      const a = (k / N) * Math.PI * 2;
      const dx = Math.cos(a);
      const dy = Math.sin(a);
      let t = 0;
      for (const [lu, lv, lr] of GOLD) {
        const b = dx * lu + dy * lv;
        const disc = lr * lr - (lu * lu + lv * lv) + b * b;
        if (disc >= 0) t = Math.max(t, b + Math.sqrt(disc));
      }
      raw.push([dx * t, dy * t]);
    }
    pts = raw.map((p, k) => {
      const a = raw[(k + N - 1) % N];
      const c = raw[(k + 1) % N];
      return at((a[0] + p[0] * 4 + c[0]) / 6, (a[1] + p[1] * 4 + c[1]) / 6);
    });
  } else {
    const ctrl: Pt[] = [];
    const n = spec.kind === 'ember' ? 9 : 12;
    const p1 = r() * 6.28;
    const p2 = r() * 6.28;
    const sq = spec.sq ?? 2;
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2;
      const c = Math.cos(a);
      const s = Math.sin(a);
      const shape = 1 / (Math.abs(c) ** sq + Math.abs(s) ** sq) ** (1 / sq);
      const lump = 1 + spec.lump * (Math.sin(a * 2 + p1) * 0.55 + Math.sin(a * 3 + p2) * 0.35 + jit(r) * 0.35);
      ctrl.push(at(c * shape * lump, s * shape * lump));
    }
    pts = loop(ctrl, spec.kind === 'ember' ? 2 : 3);
  }
  const xs = pts.map((p) => p.x);
  const ys = pts.map((p) => p.y);
  const box: [number, number, number, number] = [Math.min(...xs) - 1, Math.min(...ys) - 1, Math.max(...xs) - Math.min(...xs) + 2, Math.max(...ys) - Math.min(...ys) + 2];
  return { spec, c: pt(cx, cy), pts, inside: inPoly(pts), uv, at, box };
}

/** How much light falls on a pebble's dome at (u, v). Pebbles are flatter than balls. */
function dome(u: number, v: number, flat = 0.85): number {
  const d2 = Math.min(0.96, u * u + v * v);
  const nz = Math.sqrt(1 - d2);
  const nx = u * flat;
  const ny = v * flat;
  return Math.max(0, (nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2]) / Math.hypot(nx, ny, nz));
}

/** A pebble's tone: its own darkness, the dome turning from the light, the shine and the light thrown back. */
function bodyTone(s: Stone, body: number, gloss: number, lift?: (u: number, v: number) => number) {
  return (x: number, y: number) => {
    if (!s.inside(x, y)) return 0;
    const [u, v] = s.uv(x, y);
    const lam = dome(u, v);
    const rho = Math.hypot(u, v);
    let t = body * 0.4 + (1 - lam) ** 1.3 * (0.42 + body * 0.5);
    t -= 0.2 * smooth(0.8, 1.0, rho) * clamp01(((u + v) / Math.max(0.2, rho)) * 0.8);
    const hd = Math.hypot(u + 0.4, (v + 0.45) * 1.3);
    t *= smooth(gloss * 0.45, gloss * 1.35, hd);
    if (lift) t *= lift(u, v);
    return t;
  };
}

/** Distance from a point to a polyline. */
function distTo(path: readonly Pt[], x: number, y: number): number {
  let best = Infinity;
  for (let i = 0; i < path.length - 1; i++) {
    const a = path[i];
    const b = path[i + 1];
    const vx = b.x - a.x;
    const vy = b.y - a.y;
    const t = Math.max(0, Math.min(1, ((x - a.x) * vx + (y - a.y) * vy) / (vx * vx + vy * vy || 1)));
    best = Math.min(best, Math.hypot(x - (a.x + vx * t), y - (a.y + vy * t)));
  }
  return best;
}

/**
 * One stone: its hatching goes to the burin, and anything laid over the hatching (a seam of light,
 * a hole, a disc) is returned to be drawn after it.
 */
function engraveStone(s: Stone, b: Burin, r: Rand, n: number): string {
  const { kind } = s.spec;
  if (kind === PALE) return '';
  let over = '';
  const id = `ps${n}`;
  const clip = `<clipPath id="§${id}"><path d="${ring1(s.pts)}"/></clipPath>`;
  const inClip = (markup: string) => `${clip}<g clip-path="url(#§${id})">${markup}</g>`;
  const [rx, ry] = s.spec.size;
  const rot = s.spec.rot;
  /** Hatching across the stone, and a second set across it where it is darkest. */
  const model = (tone: (x: number, y: number) => number, angle: number, gap: number, cross = 0) => {
    b.cut(strokes(s.box, angle, gap, sub(r)), tone, gap * 0.82, true);
    if (cross) b.cut(strokes(s.box, angle + cross, gap * 1.12, sub(r)), (x, y) => Math.max(0, tone(x, y) - 0.52) * 1.6, gap * 0.9, true);
  };
  switch (kind) {
    case 'stone': {
      // A plain grey pebble, speckled, and nothing more to say about it.
      model(bodyTone(s, 0.3, 0.46), 62 + rot, 0.78, 70);
      const sp = stipple(s.c.x, s.c.y, rx * 0.92, ry * 0.92, 60, sub(r), 0.7);
      const kept = sp.split('M').filter((m) => {
        if (!m) return false;
        const [x, y] = m.split(/[ h]/).map(Number);
        return s.inside(x, y);
      }).map((m) => `M${m}`).join('');
      over += dots(kept, 0.5);
      break;
    }
    case 'gold': {
      // Native gold: a nugget of knobs, each a little dome with its shine left bare and a hard dark
      // close beside the shine, as metal has; dark nicks where the knobs meet.
      const heights = (u: number, v: number) => GOLD.map(([lu, lv, lr]) => {
        const d2 = (u - lu) ** 2 + (v - lv) ** 2;
        return d2 < lr * lr ? Math.sqrt(lr * lr - d2) : -1;
      });
      const hl = Math.hypot(LIGHT[0], LIGHT[1], LIGHT[2] + 1);
      const H = [LIGHT[0] / hl, LIGHT[1] / hl, (LIGHT[2] + 1) / hl];
      // Where on a knob the shine falls: the point whose (flattened) normal is H.
      const k0 = H[0] / H[2] / 0.86;
      const k1 = H[1] / H[2] / 0.86;
      const hz = 1 / Math.sqrt(1 + k0 * k0 + k1 * k1);
      const hu = k0 * hz;
      const hv = k1 * hz;
      // Each point belongs to the highest knob over it, and takes its light from that knob's dome.
      model((x, y) => {
        if (!s.inside(x, y)) return 0;
        const [u, v] = s.uv(x, y);
        const hs = heights(u, v);
        let i = 0;
        for (let j = 1; j < hs.length; j++) if (hs[j] > hs[i]) i = j;
        if (hs[i] < 0) return 0.5;
        const [lu, lv, lr] = GOLD[i];
        const du = (u - lu) / lr;
        const dv = (v - lv) / lr;
        const rho = Math.min(0.98, Math.hypot(du, dv));
        const nx = du * 0.86;
        const ny = dv * 0.86;
        const nz = Math.sqrt(1 - rho * rho);
        const nl = Math.hypot(nx, ny, nz);
        const lam = (nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2]) / nl;
        const sp = (nx * H[0] + ny * H[1] + nz * H[2]) / nl;
        let t = 0.16 + 0.78 * (1 - lam) ** 1.25;
        // The dark of the shine's reflection, below and right of it.
        const beyond = du - hu + (dv - hv);
        t = Math.max(t, 0.92 * smooth(0.84, 0.9, sp) * (1 - smooth(0.93, 0.955, sp)) * smooth(-0.1, 0.15, beyond));
        t *= smooth(0.975, 0.95, sp);
        // Light thrown back into the lower right of each knob from the next.
        t *= 1 - 0.5 * smooth(0.74, 0.96, rho) * clamp01((du + dv) * 0.9);
        return t;
      }, 36 + rot, 0.66, 64);
      // Where two knobs meet: the line along which they are equally high, while they are the highest.
      let nicks = '';
      for (let i = 0; i < GOLD.length; i++) {
        for (let j = i + 1; j < GOLD.length; j++) {
          const [ui, vi, ri] = GOLD[i];
          const [uj, vj, rj] = GOLD[j];
          const nu = ui - uj;
          const nv = vi - vj;
          const nn = Math.hypot(nu, nv);
          const c = (rj * rj - ri * ri + ui * ui + vi * vi - uj * uj - vj * vj) / 2 / nn;
          const ou = (nu / nn) * c;
          const ov = (nv / nn) * c;
          let run: Pt[] = [];
          const flush = () => {
            if (run.length > 1) nicks += pen([run[0], run[run.length - 1]], 0.42, { profile: SWELL, min: 0.15, straight: true, r: sub(r) });
            run = [];
          };
          for (let t = -1.4; t <= 1.4; t += 0.02) {
            const u = ou - (nv / nn) * t;
            const v = ov + (nu / nn) * t;
            const hs = heights(u, v);
            const ok = hs[i] > 0.04 && hs[j] > 0.04 && hs.every((h, k) => k === i || k === j || h < Math.min(hs[i], hs[j]));
            if (ok) run.push(s.at(u, v));
            else flush();
          }
          flush();
        }
      }
      over += inClip(solid(nicks));
      break;
    }
    case 'pearl': {
      // The Pearl, laid down a layer at a time: rings about its shine, faint lines of its growth.
      b.cut(rings(s.at(-0.38, -0.42), rx, ry, rot, 0.62, rx * 2.2), bodyTone(s, 0.16, 0.56), 0.5);
      let growth = '';
      for (const k of [0.78, 0.52]) growth += curve(rings(s.at(0.14 * (1 - k), 0.16 * (1 - k)), rx * k, ry * k, rot, rx * k, rx * k * 1.01, 3)[0] ?? []);
      over += inClip(lines(growth, 0.18, INK.lacquer, ' opacity="0.6"'));
      break;
    }
    case 'ember': {
      // A coal that has not finished: dark, cross-hatched, and split by a seam of light.
      const cracks: Pt[][] = [
        [s.at(-0.95, -0.12), s.at(-0.55, -0.02), s.at(-0.3, 0.24), s.at(0.08, 0.14), s.at(0.36, 0.42), s.at(0.85, 0.46)],
        [s.at(0.08, 0.14), s.at(0.24, -0.28), s.at(0.5, -0.5)],
        [s.at(-0.3, 0.24), s.at(-0.36, 0.56)],
      ];
      const glow = (x: number, y: number) => {
        let d = Infinity;
        for (const c of cracks) d = Math.min(d, distTo(c, x, y));
        return smooth(0.2, 1.0, d);
      };
      const tone = bodyTone(s, 0.84, 0.16);
      model((x, y) => tone(x, y) * (0.25 + 0.75 * glow(x, y)), 78 + rot, 0.78, -64);
      let lit = '';
      for (const c of cracks) lit += pen(c, 0.66, { profile: SWELL, min: 0.3, straight: true, r: sub(r) });
      over += inClip(solid(lit, PAPER));
      break;
    }
    case 'trickster': {
      // Harlequin opal: its fire broken up into lozenges, dark, light and between by turns like the
      // fool's coat, crowding together toward the rim as the dome turns away.
      const LP = 0.36;
      const LQ = 0.84;
      // The dome draws the pattern in toward the rim: (U, V) on the flat pattern sits at (U, V) / k on the stone.
      const swell = (u: number, v: number) => 1 + 0.36 * (u * u + v * v);
      const onFlat = (U: number, V: number) => {
        let k = 1;
        for (let it = 0; it < 4; it++) k -= (k * k * k - k * k - 0.36 * (U * U + V * V)) / (3 * k * k - 2 * k);
        return s.at(U / k, V / k);
      };
      const cell = (x: number, y: number) => {
        const [u, v] = s.uv(x, y);
        const k = swell(u, v);
        const a = Math.floor((u * k) / LP + (v * k) / LQ + 0.35);
        const c = Math.floor((u * k) / LP - (v * k) / LQ + 0.6);
        return (a + c) & 1 ? 2 : ((a - c) & 3) === 0 ? 1 : 0;
      };
      const body = bodyTone(s, 0.16, 0.44);
      model((x, y) => (s.inside(x, y) && cell(x, y) === 2 ? 0.46 + body(x, y) * 0.9 : 0), 58 + rot, 0.62, 66);
      b.cut(strokes(s.box, -34 + rot, 0.78, sub(r)), (x, y) => {
        if (!s.inside(x, y)) return 0;
        const t = cell(x, y);
        return t === 1 ? 0.4 + body(x, y) * 0.6 : t === 0 ? body(x, y) * 0.7 : 0;
      }, 0.5, true);
      let lattice = '';
      for (let j = -6; j <= 6; j++) {
        for (const sign of [1, -1]) {
          let line: Pt[] = [];
          const flush = () => {
            if (line.length > 1) lattice += rel(line);
            line = [];
          };
          for (let t = -3.2; t <= 3.2; t += 0.5) {
            // a = j - 0.35 (or c = j - 0.6) along the line, the other coordinate t.
            const a = sign > 0 ? j - 0.35 : t;
            const c = sign > 0 ? t : j - 0.6;
            const q = onFlat(((a + c) * LP) / 2, ((a - c) * LQ) / 2);
            const [u, v] = s.uv(q.x, q.y);
            if (Math.hypot(u, v) < 1.25) line.push(q);
            else flush();
          }
          flush();
        }
      }
      over += inClip(lines(lattice, 0.2));
      break;
    }
    case 'mirror': {
      // Obsidian, polished black, with the window in it.
      model((x, y) => {
        if (!s.inside(x, y)) return 0;
        const [u, v] = s.uv(x, y);
        const a = (u + 0.36) / 0.25;
        const c = (v + 0.34) / 0.2;
        if (Math.abs(a) < 1 && Math.abs(c) < 1) return 0;
        return 0.88 - 0.34 * smooth(0.74, 0.97, Math.hypot(u, v)) * clamp01((u + v) * 0.9 + 0.2);
      }, rot * 0.25, 0.62);
      const w0 = s.at(-0.36, -0.34);
      const cr = Math.cos(rad(rot));
      const sr = Math.sin(rad(rot));
      const W = (a: number, c: number) => pt(w0.x + a * rx * 0.25 * cr - c * ry * 0.2 * sr, w0.y + a * rx * 0.25 * sr + c * ry * 0.2 * cr);
      over += lines(poly([W(0.05, -1.05), W(-0.05, 1.05)]) + poly([W(-1.05, 0.08), W(1.05, -0.05)]), 0.5);
      // The shine coming back round, small, low on the far side.
      const w1 = s.at(0.5, 0.52);
      over += `<circle cx="${n2(w1.x)}" cy="${n2(w1.y)}" r="0.6" fill="${PAPER}"/>`;
      break;
    }
    case 'void': {
      // A hag stone: grey, flat, worn right through.
      const hole = s.at(0.12, 0.04);
      const hrx = rx * 0.28;
      const hry = ry * 0.3;
      model(bodyTone(s, 0.34, 0.4, (u, v) => 1 + 0.3 * (1 - smooth(0.28, 0.6, Math.hypot(u - 0.12, (v - 0.04) / 1.1)))), 40 + rot, 0.8, 68);
      const holeD = `M${n2(hole.x - hrx)} ${n2(hole.y)}a${n2(hrx)} ${n2(hry)} ${rot} 1 0 ${n2(hrx * 2)} 0a${n2(hrx)} ${n2(hry)} ${rot} 1 0 ${n2(-hrx * 2)} 0Z`;
      const deep = `<ellipse cx="${n2(hole.x - 0.9)}" cy="${n2(hole.y - 0.9)}" rx="${n2(hrx)}" ry="${n2(hry)}" transform="rotate(${rot} ${n2(hole.x - 0.9)} ${n2(hole.y - 0.9)})" fill="${INK.lacquer}"/>`;
      over += `<clipPath id="§${id}h"><path d="${holeD}"/></clipPath><path d="${holeD}" fill="${PAPER}"/><g clip-path="url(#§${id}h)">${deep}</g>`;
      over += lines(holeD, 0.45);
      break;
    }
    case 'moonstone': {
      // Moonstone: a smooth dome of something dark and glassy, cut in arcs that bow over it, with its
      // light floating inside, a cloud well in from the rim, and on top a small hard shine of its own.
      const wob = noise2(n * 13 + 5, 2.4);
      const o = s.at(0.9, 2.9);
      const dist = Math.hypot(s.c.x - o.x, s.c.y - o.y);
      const reach = Math.max(rx, ry) * 1.1;
      const toward = Math.atan2(s.c.y - o.y, s.c.x - o.x);
      const arcs: Pt[][] = [];
      for (let q = dist - reach; q <= dist + reach; q += 0.54) {
        const arc: Pt[] = [];
        for (let a = toward - 0.75; a <= toward + 0.75; a += 2.1 / q) arc.push(pt(o.x + Math.cos(a) * q, o.y + Math.sin(a) * q));
        arcs.push(arc);
      }
      b.cut(arcs, (x, y) => {
        if (!s.inside(x, y)) return 0;
        const [u, v] = s.uv(x, y);
        const rho = Math.hypot(u, v);
        if (Math.hypot((u + 0.46) / 0.17, (v + 0.52) / 0.1) < 1) return 0;
        let t = 0.48 + 0.4 * (1 - dome(u, v, 0.9));
        const cloud = Math.hypot((u + 0.06) / 0.56, (v + 0.02) / 0.4) * (0.74 + 0.5 * wob(x, y));
        t *= 0.04 + 0.96 * smooth(0.3, 1.05, cloud);
        // Light come through the stone and out at its rim, low on the right.
        t *= 1 - 0.5 * smooth(0.8, 0.98, rho) * clamp01((u + v) / Math.max(0.2, rho));
        return t;
      }, 0.48);
      break;
    }
    case 'crown': {
      // A geode, broken open: a rind, a band of agate, and a ring of crystals round a dark heart.
      b.cut(strokes(s.box, 125 + rot, 0.8, sub(r)), (x, y) => {
        if (!s.inside(x, y)) return 0;
        const [u, v] = s.uv(x, y);
        const p = Math.hypot(u, v);
        if (p > 0.82) return 0.44 + 0.32 * clamp01(u + v);
        if (p > 0.68) return 0.12;
        return 0;
      }, 0.66, true);
      let thin = '';
      for (const k of [0.8, 0.74, 0.69]) thin += curve(rings(s.c, rx * k, ry * k, rot, rx * k, rx * k * 1.01, 3)[0] ?? []);
      over += lines(thin, 0.24);
      let facets = '';
      let edges = '';
      for (let k = 0; k < 10; k++) {
        const a = (k / 10) * 360 + jit(r) * 8;
        const w = 0.2 + r() * 0.06;
        const l = s.at(Math.cos(rad(a - 17)) * 0.67, Math.sin(rad(a - 17)) * 0.67);
        const rr = s.at(Math.cos(rad(a + 17)) * 0.67, Math.sin(rad(a + 17)) * 0.67);
        const tip = s.at(Math.cos(rad(a)) * (0.32 + w * 0.2), Math.sin(rad(a)) * (0.32 + w * 0.2));
        const mid = s.at(Math.cos(rad(a)) * 0.67, Math.sin(rad(a)) * 0.67);
        // In a bowl lit from the upper left, the far wall is lit and the near wall in shadow.
        facets += poly(Math.cos(rad(a - 225)) > -0.2 ? [l, tip, mid] : [mid, tip, rr], true);
        edges += poly([l, tip, rr]) + poly([mid, tip]);
      }
      over += solid(facets, INK.lacquer, ' opacity="0.55"') + lines(edges, 0.32);
      over += solid(poly(loop([s.at(-0.3, -0.05), s.at(-0.05, -0.3), s.at(0.28, -0.1), s.at(0.24, 0.22), s.at(-0.08, 0.3)], 4), true));
      break;
    }
    case 'phantom': {
      // Phantom quartz: a crystal with the ghost of a smaller crystal inside it, from an earlier growth.
      const tone = (x: number, y: number) => {
        if (!s.inside(x, y)) return 0;
        const [u, v] = s.uv(x, y);
        if (u > 0.36) {
          const w = v / Math.max(0.05, 1 - (u - 0.36) / 0.64);
          return w < -0.33 ? 0.2 : w > 0.33 ? 0.95 : 0.55;
        }
        return v < -0.5 ? 0.08 : v > 0.5 ? 0.86 : 0.36;
      };
      model(tone, rot, 0.58, 58);
      let ridges = poly([s.at(-0.95, -0.5), s.at(0.36, -0.5), s.at(1, 0)]) + poly([s.at(-0.97, 0.5), s.at(0.36, 0.5), s.at(1, 0)]);
      ridges += poly([s.at(0.36, -1), s.at(0.36, -0.5)]) + poly([s.at(0.36, 0.5), s.at(0.36, 1)]);
      over += lines(ridges, 0.42);
      const ghost = [s.at(-0.6, -0.62), s.at(0.08, -0.62), s.at(0.55, 0), s.at(0.08, 0.62), s.at(-0.6, 0.62)];
      const ghostD = poly([...ghost, ghost[0]]) + poly([s.at(-0.6, -0.31), s.at(0.08, -0.31), s.at(0.55, 0)]) + poly([s.at(-0.6, 0.31), s.at(0.08, 0.31), s.at(0.55, 0)]);
      over += inClip(lines(ghostD, 0.36, PAPER, ' stroke-dasharray="1.1 0.6"') + lines(ghostD, 0.18, INK.lacquer, ' stroke-dasharray="0.5 1.2" opacity="0.8"'));
      break;
    }
    case 'eclipse': {
      // A black stone with a blacker disc in it, and round the disc a crown of light streaming out.
      const disc = s.at(0.02, 0);
      const R = rx * 0.33;
      const halo = (x: number, y: number) => smooth(R * 1.05, R * 2.2, Math.hypot(x - disc.x, y - disc.y));
      const body = bodyTone(s, 0.74, 0.22);
      model((x, y) => body(x, y) * (0.06 + 0.94 * halo(x, y)), 50 + rot, 0.62, 72);
      let lit = '';
      for (let k = 0; k < 18; k++) {
        const a = (k / 18) * Math.PI * 2 + jit(r) * 0.16;
        const l = R * (1.55 + r() * 0.7 + (k % 5 === 1 ? 0.9 : 0));
        lit += pen([pt(disc.x + Math.cos(a) * R * 1.05, disc.y + Math.sin(a) * R * 1.05), pt(disc.x + Math.cos(a) * l, disc.y + Math.sin(a) * l)], 0.55, { profile: TAPER, min: 0.1, straight: true, r: sub(r) });
      }
      over += inClip(solid(lit, PAPER, ' opacity="0.9"'));
      over += `<circle cx="${n2(disc.x)}" cy="${n2(disc.y)}" r="${n2(R)}" fill="${INK.lacquer}" stroke="${PAPER}" stroke-width="0.3"/>`;
      break;
    }
    default:
      break;
  }
  return over;
}

/* ───────────── labels ───────────── */

/** A tiny sign on a label, for the nature written beside it. */
function glyph(kind: Kind, x: number, y: number, s: number): { thin: string; ink: string } {
  const P = (u: number, v: number) => `${n1(x + u * s)} ${n1(y + v * s)}`;
  const circ = (u: number, v: number, rr: number) => `M${P(u - rr, v)}a${n2(rr * s)} ${n2(rr * s)} 0 1 0 ${n2(rr * 2 * s)} 0a${n2(rr * s)} ${n2(rr * s)} 0 1 0 ${n2(-rr * 2 * s)} 0Z`;
  switch (kind) {
    case 'stone': return { thin: '', ink: circ(-0.32, 0, 0.09) + circ(0, 0, 0.09) + circ(0.32, 0, 0.09) };
    case 'gold': return { thin: `M${P(-0.42, 0.25)}L${P(0.42, 0.25)}L${P(0.28, -0.2)}L${P(-0.28, -0.2)}Z`, ink: '' };
    case 'pearl': return { thin: circ(0, 0, 0.4) + circ(0.06, 0.06, 0.22), ink: '' };
    case 'ember': return { thin: `M${P(0, -0.45)}C${P(0.35, -0.1)} ${P(0.3, 0.4)} ${P(0, 0.42)}C${P(-0.3, 0.4)} ${P(-0.35, -0.1)} ${P(0, -0.45)}Z`, ink: '' };
    case 'trickster': return { thin: `M${P(-0.4, -0.15)}L${P(0.35, -0.15)}M${P(0.2, -0.3)}L${P(0.38, -0.15)}L${P(0.2, 0)}M${P(0.4, 0.18)}L${P(-0.35, 0.18)}M${P(-0.2, 0.03)}L${P(-0.38, 0.18)}L${P(-0.2, 0.33)}`, ink: '' };
    case 'mirror': return { thin: `M${P(0, -0.45)}L${P(0, 0.45)}M${P(0.1, -0.3)}L${P(0.42, 0)}L${P(0.1, 0.3)}Z`, ink: `M${P(-0.1, -0.3)}L${P(-0.42, 0)}L${P(-0.1, 0.3)}Z` };
    case 'crown': return { thin: `M${P(-0.42, 0.3)}L${P(-0.42, -0.25)}L${P(-0.2, 0.05)}L${P(0, -0.35)}L${P(0.2, 0.05)}L${P(0.42, -0.25)}L${P(0.42, 0.3)}Z`, ink: '' };
    case 'void': return { thin: '', ink: circ(0, 0, 0.36) };
    case 'moonstone': return { thin: `M${P(0.05, -0.42)}A${n2(0.42 * s)} ${n2(0.42 * s)} 0 1 0 ${P(0.05, 0.42)}A${n2(0.3 * s)} ${n2(0.3 * s)} 0 1 1 ${P(0.05, -0.42)}Z`, ink: circ(0.4, -0.18, 0.06) + circ(0.4, 0.18, 0.06) };
    case 'phantom': return { thin: `M${P(-0.3, 0.42)}L${P(-0.3, -0.1)}C${P(-0.3, -0.5)} ${P(0.3, -0.5)} ${P(0.3, -0.1)}L${P(0.3, 0.42)}L${P(0.15, 0.3)}L${P(0, 0.42)}L${P(-0.15, 0.3)}Z`, ink: '' };
    case 'eclipse': return { thin: circ(0, 0, 0.36), ink: circ(0, 0, 0.26) };
    default: return { thin: '', ink: '' };
  }
}

/** Every label in the drawer, in its owner's small hand: a sign, a name, a locality. A pale stone's is blank. */
function labels(stones: readonly Stone[], r: Rand): string {
  let shadow = '';
  let card = '';
  let thin = '';
  let ink = '';
  let hand = '';
  stones.forEach((s, i) => {
    const m = cellMid(i);
    const cx = m.x + s.spec.label[0];
    const cy = m.y + s.spec.label[1];
    const cr = Math.cos(rad(s.spec.label[2]));
    const sr = Math.sin(rad(s.spec.label[2]));
    const w = 12.6;
    const h = 5.2;
    const L = (u: number, v: number) => pt(cx + u * cr - v * sr, cy + u * sr + v * cr);
    shadow += rel([L(-w / 2 + 0.7, h / 2 + 0.45), L(w / 2 + 0.45, h / 2 + 0.45), L(w / 2 + 0.45, -h / 2 + 0.7)]);
    card += `${rel([L(-w / 2, -h / 2), L(w / 2, -h / 2), L(w / 2, h / 2), L(-w / 2, h / 2)])}Z`;
    if (s.spec.kind === PALE) return;
    const g = L(-w / 2 + 2.2, 0);
    const sign = glyph(s.spec.kind, g.x, g.y, 2.9);
    thin += sign.thin;
    ink += sign.ink;
    const script = (u0: number, u1: number, v: number) => {
      const pts: Pt[] = [];
      for (let u = u0; u <= u1; u += 0.75) pts.push(L(u, v + Math.sin(u * 4.2 + r() * 2) * 0.3 + jit(r) * 0.1));
      return rel(pts);
    };
    hand += script(-w / 2 + 4.4, w / 2 - 1.2 - r() * 2.2, -0.9) + script(-w / 2 + 4.4, w / 2 - 3.2 - r() * 2.2, 1.1);
  });
  return lines(shadow, 0.55, INK.lacquer, ' opacity="0.7"') + `<path d="${card}" fill="${PAPER}" stroke="${INK.lacquer}" stroke-width="0.26"/>` + lines(thin, 0.22) + solid(ink) + lines(hand, 0.2);
}

/** The cotton a stone is bedded in: a pad, soft at its edges, pushed up against the lit walls. */
function pad(i: number, r: Rand): Pt[] {
  const x0 = IN.x0 + (i % 3) * (CW + PART);
  const y0 = IN.y0 + Math.floor(i / 3) * (CH + PART);
  const l = x0 + 1.6;
  const t = y0 + 1.9;
  const rt = x0 + CW - 0.15;
  const bt = y0 + CH - 0.15;
  const cx = (l + rt) / 2;
  const cy = (t + bt) / 2;
  const hw = (rt - l) / 2;
  const hh = (bt - t) / 2;
  const pts: Pt[] = [];
  const n = 34;
  const ph = r() * 6.28;
  const ph2 = r() * 6.28;
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2;
    const c = Math.cos(a);
    const s = Math.sin(a);
    const base = 1 / (Math.abs(c) ** 7 + Math.abs(s) ** 7) ** (1 / 7);
    // Lumps on the shadowed sides only; on the lit sides the cotton is pressed flat against the wood.
    const free = clamp01(-(c + s) * 1.2 + 0.3);
    const bump = (0.38 * Math.sin(k * 1.45 + ph) + 0.2 * Math.sin(k * 3.3 + ph2) - 0.15) * free;
    pts.push(pt(cx + c * base * hw + c * bump, cy + s * base * hh + s * bump));
  }
  return pts;
}

/* ───────────── the loupe ───────────── */

/** A loupe, left lying on the cabinet: brass rim, a turned handle, the grain swimming up large in its glass. */
function loupe(c: Pt, radius: number, r: Rand): string {
  let out = '';
  const ha = rad(-7);
  const hx = Math.cos(ha);
  const hy = Math.sin(ha);
  const h0 = pt(c.x + hx * (radius + 0.8), c.y + hy * (radius + 0.8));
  const h1 = pt(c.x + hx * (radius + 17), c.y + hy * (radius + 17));
  // Its shadow on the wood, down and to the right.
  out += `<circle cx="${n2(c.x + 1.6)}" cy="${n2(c.y + 1.8)}" r="${n2(radius + 1.2)}" fill="${INK.lacquer}" opacity="0.28"/>`;
  out += lines(poly([pt(h0.x + 1.4, h0.y + 1.8), pt(h1.x + 1.4, h1.y + 1.8)]), 2.4, INK.lacquer, ' opacity="0.28"');
  // The handle: turned bone, with a collar where it meets the rim.
  const side = (k: number) => [pt(h0.x - hy * k, h0.y + hx * k), pt(h1.x - hy * k * 0.9, h1.y + hx * k * 0.9)];
  out += `<path d="${poly([...side(1.25), ...side(-1.25).reverse()], true)}" fill="${PAPER}" stroke="${INK.lacquer}" stroke-width="0.5"/>`;
  out += lines(poly(side(0.5)) + poly(side(0.8)), 0.3) + lines(poly(side(1.0)), 0.45);
  const collar = pt(h0.x + hx * 2.4, h0.y + hy * 2.4);
  out += lines(poly([pt(collar.x - hy * 1.7, collar.y + hx * 1.7), pt(collar.x + hy * 1.7, collar.y - hx * 1.7)]), 1.3);
  // The glass, with the board under it twice the size.
  const lens = new Burin();
  grain(lens, c.x - radius - 1, c.y - radius - 1, c.x + radius + 1, c.y + radius + 1, 2.4, sub(r), { base: 0.32, amp: 0.42, max: 1.6 });
  out += `<clipPath id="§pslens"><circle cx="${n2(c.x)}" cy="${n2(c.y)}" r="${n2(radius)}"/></clipPath>`;
  out += `<circle cx="${n2(c.x)}" cy="${n2(c.y)}" r="${n2(radius)}" fill="${PAPER}"/>`;
  out += `<g clip-path="url(#§pslens)">${lens.print()}`;
  // Its shine: a crescent kept bare up on the left.
  out += `<path d="M${n2(c.x - radius * 0.78)} ${n2(c.y - radius * 0.05)}A${n2(radius * 0.8)} ${n2(radius * 0.8)} 0 0 1 ${n2(c.x - radius * 0.05)} ${n2(c.y - radius * 0.78)}A${n2(radius * 0.95)} ${n2(radius * 0.95)} 0 0 0 ${n2(c.x - radius * 0.78)} ${n2(c.y - radius * 0.05)}Z" fill="${PAPER}"/></g>`;
  // The brass rim: two rings, hatched between, darker toward the lower right.
  let ticks = '';
  for (let k = 0; k < 36; k++) {
    const a = (k / 36) * Math.PI * 2;
    if (Math.cos(a - rad(45)) < -0.3) continue;
    ticks += `M${n1(c.x + Math.cos(a) * radius)} ${n1(c.y + Math.sin(a) * radius)}L${n1(c.x + Math.cos(a) * (radius + 1.3))} ${n1(c.y + Math.sin(a) * (radius + 1.3))}`;
  }
  out += lines(ticks, 0.26);
  out += `<circle cx="${n2(c.x)}" cy="${n2(c.y)}" r="${n2(radius)}" fill="none" stroke="${INK.lacquer}" stroke-width="0.45"/>`;
  out += `<circle cx="${n2(c.x)}" cy="${n2(c.y)}" r="${n2(radius + 1.3)}" fill="none" stroke="${INK.lacquer}" stroke-width="0.4"/>`;
  out += lines(`M${n1(c.x + Math.cos(rad(-30)) * (radius + 1.5))} ${n1(c.y + Math.sin(rad(-30)) * (radius + 1.5))}A${n2(radius + 1.5)} ${n2(radius + 1.5)} 0 0 1 ${n1(c.x + Math.cos(rad(140)) * (radius + 1.5))} ${n1(c.y + Math.sin(rad(140)) * (radius + 1.5))}`, 0.7);
  return out;
}

/* ───────────── the plate ───────────── */

export const plate: PlateDef | null = {
  accent: 'verdigris',
  note: { x: IMG.x + 2, y: IMG_B + 14.5, rotate: -1.2 },
  draftNote: 'Not mine. I only looked.',
  draw(r: Rand, accent: string) {
    let out = '';
    const knobFoot = D.y1 + KNOB.neck + KNOB.head;
    const corners = [pt(D.x0, D.y0), pt(D.x1, D.y0), pt(D.x1, D.y1), pt(100 + KNOB.w / 2, D.y1), pt(100 + KNOB.w / 2, knobFoot), pt(100 - KNOB.w / 2, knobFoot), pt(100 - KNOB.w / 2, D.y1), pt(D.x0, D.y1)].map(toWorld);
    const onDrawer = inPoly(corners);
    const BL = toWorld(pt(D.x0, D.y0));
    const BR = toWorld(pt(D.x1, D.y0));
    const world = new Burin();

    // ── The floor, a long way down and all of it in the cabinet's shadow: boards running across.
    world.cut(strokes([IMG.x - 1, EDGE, IMG.w + 2, IMG_B - EDGE + 1], 0, 1.3, sub(r), 1.6, 0), (x, y) => {
      if (y < EDGE || onDrawer(x, y)) return 0;
      const seam = Math.abs((((y - EDGE + 3) % 8.2) + 8.2) % 8.2 - 4.1) > 3.6;
      return seam ? 0.98 : 0.66;
    }, 1.05, true);

    // ── The top of the cabinet: one broad board, the grain running across, its front edge rounded.
    grain(world, IMG.x - 1, IMG.y - 1, IMG_R + 1, EDGE - 2.8, 1.42, sub(r), { base: 0.26, amp: 0.36 });
    world.cut(strokes([IMG.x - 1, EDGE - 2.9, IMG.w + 2, 2.9], 0, 0.72, sub(r), 3, 0), (x, y) => 0.15 + 0.6 * smooth(EDGE - 2.8, EDGE, y), 0.6, true);
    out += world.print();
    out += lines(`M${IMG.x - 1} ${n2(EDGE - 2.9)}H${IMG_R + 1}`, 0.3);
    out += loupe(pt(36, 27.4), 5.4, sub(r));

    // ── The gap at the back of the drawer, where it goes in under the top: dark all the way in.
    out += solid(poly([pt(BL.x - 0.4, EDGE), pt(BR.x + 0.4, EDGE), pt(BR.x, BR.y + 3), pt(BL.x, BL.y + 3)], true));
    out += lines(`M${IMG.x - 1} ${n2(EDGE)}H${IMG_R + 1}`, 1.25);
    out += lines(`M${n2(BL.x + 1)} ${n2(EDGE + 0.9)}H${n2(BR.x - 1)}`, 0.26, PAPER, ' opacity="0.6"');

    // ── The eye, in the dark, looking down at what is not its own. Envy is green.
    const EX = 145;
    const E = pt(EX, (EDGE + backY(EX)) / 2 + 0.3);
    const K = 1.3;
    const P = (x: number, y: number) => pt(E.x + x * K, E.y + y * K);
    const upper = spline([P(-8.4, 0.9), P(-5, -2.1), P(-0.6, -3.0), P(4.2, -2.5), P(8.4, -0.2)], 5);
    const lower = spline([P(8.4, -0.2), P(5, 1.9), P(0, 2.8), P(-4.8, 2.4), P(-8.4, 0.9)], 5);
    const almond = ring1([...upper, ...lower.slice(1)]);
    out += `<clipPath id="§pseye"><path d="${almond}"/></clipPath><path d="${almond}" fill="${PAPER}"/>`;
    const iris = P(-2.9, 1.0);
    const IR = 3.2 * K;
    let stri = '';
    for (let k = 0; k < 30; k++) {
      const a = (k / 30) * Math.PI * 2 + jit(r) * 0.1;
      const l = (2.6 + r() * 0.5) * K;
      stri += `M${n1(iris.x + Math.cos(a) * 1.45 * K)} ${n1(iris.y + Math.sin(a) * 1.45 * K)}L${n1(iris.x + Math.cos(a) * l)} ${n1(iris.y + Math.sin(a) * l)}`;
    }
    const lid = new Burin().cut(strokes([E.x - 9 * K, E.y - 3.5 * K, 18 * K, 7 * K], 0, 0.62, sub(r), 0.8, 0), (x, y) => {
      const lx = (x - E.x) / (8.4 * K);
      const lidY = E.y + (-3.0 * (1 - lx * lx) + 0.4) * K;
      return 0.75 * (1 - smooth(lidY, lidY + 1.6 * K, y)) + 0.7 * smooth(0.55, 1.0, Math.abs(lx));
    }, 0.5);
    out += `<g clip-path="url(#§pseye)"><circle cx="${n2(iris.x)}" cy="${n2(iris.y)}" r="${n2(IR)}" fill="${accent}" opacity="0.62"/>${lines(stri, 0.18)}`;
    out += `<circle cx="${n2(iris.x)}" cy="${n2(iris.y)}" r="${n2(IR)}" fill="none" stroke="${INK.lacquer}" stroke-width="0.6"/><circle cx="${n2(iris.x)}" cy="${n2(iris.y)}" r="${n2(1.3 * K)}" fill="${INK.lacquer}"/>${lid.print()}</g>`;
    out += `<circle cx="${n2(iris.x - 0.6 * K)}" cy="${n2(iris.y - 0.6 * K)}" r="${n2(0.5 * K)}" fill="${PAPER}"/>`;
    // A face that is otherwise not there: the fold of the lid, a line under the eye, nothing else.
    out += lines(curve(upper.map((p) => pt(p.x, p.y - 1.3 * K)).slice(3, -3)), 0.36, PAPER, ' opacity="0.8"');
    out += lines(curve(upper.map((p) => pt(p.x + 0.8 * K, p.y - 2.5 * K)).slice(7, -5)), 0.22, PAPER, ' opacity="0.45"');
    out += lines(curve(lower.map((p) => pt(p.x, p.y + 0.9 * K)).slice(4, -5)), 0.24, PAPER, ' opacity="0.5"');
    out += lines(`M${n2(E.x + 9.1 * K)} ${n2(E.y - 0.4 * K)}l2 -0.9M${n2(E.x + 9.2 * K)} ${n2(E.y + 0.3 * K)}l1.9 0.5`, 0.2, PAPER, ' opacity="0.4"');

    // ── The drawer, drawn square and then set down askew.
    let dr = '';
    const ink = new Burin();
    const cotton = new Burin();
    const carve = new Burin();
    const kx = 100;
    const knob = spline([pt(kx - 1.7, D.y1 - 0.5), pt(kx - 1.7, D.y1 + KNOB.neck), pt(kx - KNOB.w / 2, D.y1 + KNOB.neck + 0.8), pt(kx - KNOB.w / 2 + 0.6, knobFoot), pt(kx + KNOB.w / 2 - 0.6, knobFoot), pt(kx + KNOB.w / 2, D.y1 + KNOB.neck + 0.8), pt(kx + 1.7, D.y1 + KNOB.neck), pt(kx + 1.7, D.y1 - 0.5)], 3);
    dr += `<path d="${ring1([pt(D.x0, D.y0), pt(D.x1, D.y0), pt(D.x1, D.y1), pt(D.x0, D.y1)])}${ring1(knob)}" fill="${PAPER}"/>`;

    // Its sides, back and front, their grain running along them. The back is in the top's shadow.
    grain(ink, D.x0, D.y0, IN.x0, IN.y1, 1.55, sub(r), { vertical: true, base: 0.22, amp: 0.3 });
    grain(ink, IN.x1, D.y0, D.x1, IN.y1, 1.55, sub(r), { vertical: true, base: 0.26, amp: 0.3 });
    ink.cut(strokes([IN.x0, D.y0, IN.x1 - IN.x0, BACK], 0, 0.7, sub(r), 3, 0), (x, y) => 0.5 + 0.35 * (1 - smooth(D.y0, IN.y0, y)) * (0.7 + 0.3 * smooth(IN.x0, IN.x1, x)), 0.6, true);
    grain(ink, D.x0, IN.y1, D.x1, D.y1, 1.5, sub(r), { base: 0.24, amp: 0.3, shade: (x, y) => 1 + 1.2 * smooth(D.y1 - 2.6, D.y1, y) });

    // The knob, turned, sticking out over the drop.
    const inKnob = inPoly(knob);
    ink.cut(strokes([kx - KNOB.w / 2 - 1, D.y1, KNOB.w + 2, KNOB.neck + KNOB.head + 1], 90, 0.55, sub(r), 0.8, 0), (x, y) => (inKnob(x, y) && y > D.y1 + 0.3 ? 0.12 + 0.85 * smooth(kx - 3.5, kx + 6, x) * (1 - 0.6 * (1 - smooth(kx - 6.5, kx - 3, x))) : 0), 0.46, true);

    // The cotton: a pad in each compartment, pushed against the lit walls, with a dark slot along
    // the shadowed ones; bare, but where the partitions and the stones throw their shadows on it.
    const stones = SPECS.map((spec, i) => makeStone(spec, i, sub(r)));
    const pads = SPECS.map((_, i) => pad(i, sub(r)));
    const onPad = pads.map((p) => inPoly(p));
    const inStone = (i: number, x: number, y: number) => stones[i].spec.kind !== PALE && stones[i].inside(x, y);
    for (let i = 0; i < 12; i++) {
      const x0 = IN.x0 + (i % 3) * (CW + PART);
      const y0 = IN.y0 + Math.floor(i / 3) * (CH + PART);
      const rr = sub(r);
      // The shadows of the partitions, laid along them: level lines under the far wall, upright ones
      // beside the left; close and heavy down in the slot where the cotton stops short, thinning out
      // as they climb onto it.
      const along: Pt[][] = [];
      for (let k = 0; k < 9; k++) {
        const y = y0 + 0.45 + k * 0.78 + jit(rr) * 0.08;
        along.push(resample([pt(x0, y), pt(x0 + CW, y)], 40));
      }
      const up: Pt[][] = [];
      for (let k = 0; k < 8; k++) {
        const x = x0 + 0.45 + k * 0.78 + jit(rr) * 0.08;
        up.push(resample([pt(x, y0), pt(x, y0 + CH)], 30));
      }
      const reach = 4.8 + rr() * 1.2;
      cotton.cut(along, (x, y) => {
        if (inStone(i, x, y)) return 0;
        const ly = y - y0;
        if (!onPad[i](x, y)) return ly < CH * 0.5 ? 0.96 : 0;
        return 0.6 * (1 - smooth(1.4, reach + 1.4, ly));
      }, 0.7, true);
      cotton.cut(up, (x, y) => {
        if (inStone(i, x, y)) return 0;
        const lx = x - x0;
        if (!onPad[i](x, y)) return lx < CW * 0.5 ? 0.92 : 0;
        return 0.5 * (1 - smooth(1.2, reach, lx));
      }, 0.7, true);
      // The stone's own shadow, thrown down and to the right on the cotton.
      const st = stones[i];
      if (st.spec.kind !== PALE) {
        const [bx, by, bw, bh] = st.box;
        cotton.cut(strokes([bx + 1, by + 1.5, bw + 3.5, bh + 3.5], 32, 0.88, rr, 1.0), (x, y) => {
          if (!onPad[i](x, y) || st.inside(x, y)) return 0;
          const [u, w] = st.uv(x - 2.5, y - 2.9);
          return 0.7 * (1 - smooth(0.6, 1.06, Math.hypot(u, w)));
        }, 0.62, true);
      }
    }

    // The stones: all their hatching cut at once, then what lies over it, then their outlines.
    let over = '';
    stones.forEach((st, i) => { over += engraveStone(st, carve, sub(r), i); });
    dr += ink.print() + cotton.print() + carve.print() + over;
    let rims = rim(knob, 0.8, 24);
    stones.forEach((st) => { if (st.spec.kind !== PALE) rims += rim(st.pts, 1.05, st.spec.kind === 'gold' ? 48 : 32); });
    dr += `<path d="${rims}" fill="${INK.lacquer}" fill-rule="evenodd"/>`;
    // Gone pale: an outline a hair wide, broken here and there, and nothing inside it at all.
    const pale = stones.find((st) => st.spec.kind === PALE);
    if (pale) {
      const k = pale.pts.length;
      dr += lines(poly1(pale.pts.slice(0, Math.floor(k * 0.31))) + poly1(pale.pts.slice(Math.floor(k * 0.34), Math.floor(k * 0.78))) + poly1([...pale.pts.slice(Math.floor(k * 0.8)), pale.pts[0]]), 0.2, INK.lacquer, ' opacity="0.8"');
    }

    dr += labels(stones, sub(r));

    // The partitions: thin strips of wood, their lit edges drawn fine and their shadowed edges firm.
    let fine = '';
    let firm = '';
    for (let row = 1; row < 4; row++) {
      const y = IN.y0 + row * (CH + PART) - PART;
      fine += `M${n1(IN.x0)} ${n1(y)}H${n1(IN.x1)}`;
      firm += `M${n1(IN.x0)} ${n1(y + PART)}H${n1(IN.x1)}`;
    }
    for (let col = 1; col < 3; col++) {
      const x = IN.x0 + col * (CW + PART) - PART;
      fine += `M${n1(x)} ${n1(IN.y0)}V${n1(IN.y1)}`;
      firm += `M${n1(x + PART)} ${n1(IN.y0)}V${n1(IN.y1)}`;
    }
    dr += lines(fine, 0.3) + lines(firm, 0.62);
    dr += lines(`M${n1(IN.x0)} ${n1(IN.y0)}H${n1(IN.x1)}V${n1(IN.y1)}H${n1(IN.x0)}Z`, 0.62);
    dr += lines(`M${D.x0} ${n1(D.y1 - 2.6)}H${D.x1}`, 0.3);
    // The drawer's outline, cut heavy where it stands over the drop.
    dr += lines(`M${D.x0} ${D.y1}V${D.y0}H${D.x1}`, 0.9) + lines(`M${D.x1} ${D.y0}V${D.y1}H${D.x0}`, 1.5);
    out += `<g transform="rotate(${TILT} ${PIVOT.x} ${PIVOT.y})">${dr}</g>`;
    return out;
  },
};
