import { INK } from '../palette';
import { jit, type Pt, type Rand } from '../rough';
import { EVEN, lines, n2, pen, poly, pt, rowsBetween, smooth, solid, spline, toneRows } from '../ink';
import { millBoard, posed, sub } from '../motifs';
import { HAND_INK, IMG, IMG_B, IMG_R, type PlateDef } from './frame';

/**
 * The Unlit Points. A small walled town at night, seen from high above and drawn the way the old
 * bird's-eye maps drew towns, house by house. Its streets are laid out as the board: three square
 * streets one inside another, joined at their middles, with a lamp in a little square at each of the
 * twenty-four crossings. Twenty-one are lit. At the other three the lamp is black and the night
 * stands in the square like something solid, and the light of the squares on either side stops at
 * its edge. The lamplighter has come to one of them. His pole stops short of the lamp; the lantern
 * in his other hand is burning, and he holds it out over the dark, and it lights nothing.
 */

const PAPER = INK.bone;

// ── The view. Ground coordinates (a, b) are the board's own, in paces from the middle of the town;
// the town is turned a little on the paper and seen steeply from the south, with a touch of perspective.
const TURN = (20 * Math.PI) / 180;
const CT = Math.cos(TURN);
const ST = Math.sin(TURN);
const K = 0.82;
const E = 0.906; // depth, foreshortened
const HV = 0.423; // heights, foreshortened
const PERS = 0.0018;
const CX = 101;
const CY = 132;
const HOR = 55;

const P3 = (a: number, b: number, h = 0): Pt => {
  const x = a * CT - b * ST;
  const z = a * ST + b * CT;
  const w = 1 - PERS * z;
  return pt(CX + (K * x) / w, CY + (K * (E * z - HV * h)) / w);
};
/** How near the viewer a ground point is. */
const nearness = (a: number, b: number) => a * ST + b * CT;

// ── The town: the board's lines are its streets.
const BOARD = millBoard(0, 0, 60);
const DARK = [14, 19, 8];
const LIGHTER = 14; // the dark crossing the lamplighter has come to
const LIT = BOARD.points.filter((_, i) => !DARK.includes(i));
const DARKS = DARK.map((i) => BOARD.points[i]);
const SW = 3.4; // half a street's width
const PL = 7.6; // half the little square at each crossing
const DEP = 5.9; // a house's depth from its street
const LH = 23; // a lamp post, as tall as a map draws one
const PIT = 7.4; // the reach of the night at a dark crossing
const WALL_IN = 65;
const WALL_OUT = 68.5;
const MOAT = 75.5;

/** Lamplight on the ground, from every lit lamp near enough. */
const lightAt = (a: number, b: number) => {
  let s = 0;
  for (const p of LIT) {
    const d2 = (a - p.x) ** 2 + (b - p.y) ** 2;
    if (d2 < 500) s += Math.exp(-d2 / 62);
  }
  return s;
};
/** The night at the three crossings, deepest at each and as wide as its little square. */
const darkAt = (a: number, b: number) => {
  let v = 0;
  for (const p of DARKS) v = Math.max(v, 1 - smooth(6.6, 12.5, Math.hypot(a - p.x, b - p.y)));
  return v;
};
const nearCrossing = (a: number, b: number) => BOARD.points.some((p) => Math.abs(a - p.x) < PL && Math.abs(b - p.y) < PL);

/** What the ground is at a point of the town: which way its street runs, or a square, or a yard. */
function where(a: number, b: number): 'a' | 'b' | 'place' | 'plaza' | 'yard' {
  if (nearCrossing(a, b)) return 'place';
  const m = Math.max(Math.abs(a), Math.abs(b));
  if (m < 20 - SW) return 'plaza';
  const ring = m > 60 - SW || Math.abs(m - 40) < SW || Math.abs(m - 20) < SW;
  if (ring) return Math.abs(b) >= Math.abs(a) ? 'a' : 'b';
  if (Math.abs(a) < SW) return 'b';
  if (Math.abs(b) < SW) return 'a';
  return 'yard';
}

interface Block { a0: number; a1: number; b0: number; b1: number; wall: number; roof: number; ridgeA: boolean }
interface House extends Block { chimney: number }

const toAB = (s: number, u: number, v: number): [number, number] => (s === 0 ? [u, v] : s === 1 ? [v, -u] : s === 2 ? [-u, -v] : [-v, u]);
const toUV = (s: number, a: number, b: number): [number, number] => (s === 0 ? [a, b] : s === 1 ? [-b, a] : s === 2 ? [-a, -b] : [b, -a]);

/** The church, on the far side of the market place, and its tower. */
const CHURCH = { a0: 9.6, a1: 31.5, b0: -35.8, b1: -26 };
const TOWER = { a0: 3.9, a1: 9.6, b0: -33.6, b1: -28 };

/** Every house in the town, terrace by terrace along its streets, and the dark yards behind them. */
function town(r: Rand): { houses: House[]; yards: Block[] } {
  const houses: House[] = [];
  const yards: Block[] = [];
  const row = (s: number, u0: number, u1: number, v0: number, v1: number, yard: number) => {
    const cuts: [number, number][] = [[-SW, SW]];
    for (const p of BOARD.points) {
      const [pu, pv] = toUV(s, p.x, p.y);
      if (pv + PL > v0 && pv - PL < v1) cuts.push([pu - PL, pu + PL]);
    }
    let free: [number, number][] = [[u0, u1]];
    for (const [c0, c1] of cuts) {
      free = free.flatMap(([f0, f1]) => {
        const res: [number, number][] = [];
        if (c0 > f0) res.push([f0, Math.min(f1, c0)]);
        if (c1 < f1) res.push([Math.max(f0, c1), f1]);
        return res.filter(([x, y]) => y - x > 2.6);
      });
    }
    for (const [f0, f1] of free) {
      if (yard) {
        const [pa, pb] = toAB(s, f0, v0 - yard);
        const [qa, qb] = toAB(s, f1, v0);
        yards.push({ a0: Math.min(pa, qa), a1: Math.max(pa, qa), b0: Math.min(pb, qb), b1: Math.max(pb, qb), wall: 0, roof: 0, ridgeA: true });
      }
      let u = f0;
      while (f1 - u > 2.6) {
        let w = 4.6 + r() * 4.8;
        if (f1 - u - w < 3.4) w = f1 - u;
        const [pa, pb] = toAB(s, u, v0);
        const [qa, qb] = toAB(s, u + w, v1);
        const cross = r() < 0.2;
        const h: House = {
          a0: Math.min(pa, qa), a1: Math.max(pa, qa), b0: Math.min(pb, qb), b1: Math.max(pb, qb),
          wall: 3.4 + r() * 1.8 + (r() < 0.12 ? 1.8 : 0), roof: 2.6 + r() * 1.5,
          // Most ridges run along the street; now and then a gable faces it.
          ridgeA: (s % 2 === 0) !== cross, chimney: r() < 0.5 ? 0.2 + r() * 0.6 : -1,
        };
        const inChurch = h.a1 > TOWER.a0 - 0.5 && h.a0 < CHURCH.a1 + 0.5 && h.b1 > CHURCH.b0 - 1.5 && h.b0 < CHURCH.b1 + 2;
        if (!inChurch) houses.push(h);
        u += w;
      }
    }
  };
  for (const [lo, hi] of [[60 - SW - 2 * DEP - 1.4, 60 - SW], [40 - SW - 2 * DEP - 1.4, 40 - SW]]) {
    for (let s = 0; s < 4; s++) {
      const owns = s % 2 === 0; // the near and far sides own the corners
      row(s, owns ? -hi : -(hi - DEP), owns ? hi : hi - DEP, hi - DEP, hi, 1.6);
      row(s, owns ? -(lo + DEP) : -lo, owns ? lo + DEP : lo, lo, lo + DEP, 0);
    }
  }
  return { houses, yards };
}

/** One decimal, and no leading zero: hatching and small shapes, where a tenth is past seeing. */
const c1 = (v: number) => (Math.round(v * 10) / 10).toString().replace(/^(-?)0\./, '$1.');
/** A shape in relative steps at one decimal: the cheapest way to print a small polygon. */
function shape(pts: Pt[], close = true): string {
  let x = Math.round(pts[0].x * 10) / 10;
  let y = Math.round(pts[0].y * 10) / 10;
  let d = `M${c1(x)} ${c1(y)}l`;
  for (let i = 1; i < pts.length; i++) {
    const nx = Math.round(pts[i].x * 10) / 10;
    const ny = Math.round(pts[i].y * 10) / 10;
    d += `${c1(nx - x)} ${c1(ny - y)} `;
    x = nx;
    y = ny;
  }
  return d.trimEnd() + (close ? 'z' : '');
}

const HATCH_W = [0.2, 0.26, 0.33, 0.41];

/** Collected ink, by kind, so a town of houses prints as a handful of paths. */
class Press {
  fill = '';
  dark = '';
  hatch = ['', '', '', ''];
  /**
   * Strokes ruled across a face from one edge to the other, closer and heavier as it darkens. They
   * stop a hair short of both edges, so a ridge or an eave is left as a thread of paper.
   */
  rule(a0: Pt, a1: Pt, b0: Pt, b1: Pt, tone: number, r: Rand, gapK = 1, trim = true) {
    if (tone < 0.08) return;
    const len = Math.max(Math.hypot(a1.x - a0.x, a1.y - a0.y), Math.hypot(b1.x - b0.x, b1.y - b0.y));
    const gap = (1.85 - 1.0 * tone) * gapK;
    const count = Math.max(1, Math.round(len / gap));
    const cls = tone < 0.3 ? 0 : tone < 0.5 ? 1 : tone < 0.72 ? 2 : 3;
    let d = '';
    for (let k = 0; k < count; k++) {
      const t = (k + 0.5 + jit(r) * 0.12) / count;
      const s = trim ? 0.1 + r() * 0.06 : 0.01;
      const e = trim ? 0.93 - r() * 0.05 : 0.99;
      const p = pt(a0.x + (a1.x - a0.x) * t, a0.y + (a1.y - a0.y) * t);
      const q = pt(b0.x + (b1.x - b0.x) * t, b0.y + (b1.y - b0.y) * t);
      d += `M${c1(p.x + (q.x - p.x) * s)} ${c1(p.y + (q.y - p.y) * s)}l${c1((q.x - p.x) * (e - s))} ${c1((q.y - p.y) * (e - s))}`;
    }
    this.hatch[cls] += d;
  }
  print(): string {
    let out = `<path d="${this.fill}" fill="${PAPER}"/>` + solid(this.dark);
    this.hatch.forEach((d, i) => { out += lines(d, HATCH_W[i]); });
    return out;
  }
}

/** Straight lines on the ground at one decimal, in a few widths, swelling with the tone and lifted where it is bare. */
class Graver {
  private paths: string[];
  private cls = -1;
  private from: Pt | null = null;
  private last: Pt | null = null;
  constructor(private cuts: number[]) {
    this.paths = cuts.map(() => '');
  }
  to(p: Pt, w: number) {
    if (w < this.cuts[0] * 0.75) { this.lift(); return; }
    let c = 0;
    while (c < this.cuts.length - 1 && (this.cuts[c] + this.cuts[c + 1]) / 2 < w) c++;
    if (c !== this.cls) {
      const join = this.last;
      this.flush();
      this.from = join ?? p;
      this.cls = c;
    }
    this.last = p;
  }
  lift() { this.flush(); this.cls = -1; this.from = null; this.last = null; }
  private flush() {
    const a = this.from;
    const b = this.last;
    if (this.cls >= 0 && a && b && (a.x !== b.x || a.y !== b.y)) this.paths[this.cls] += `M${c1(a.x)} ${c1(a.y)}l${c1(b.x - a.x)} ${c1(b.y - a.y)}`;
  }
  print(): string {
    this.lift();
    const body = this.paths.map((d, c) => (d ? `<path d="${d}" stroke-width="${this.cuts[c]}"/>` : '')).join('');
    return `<g fill="none" stroke="${INK.lacquer}" stroke-linecap="round">${body}</g>`;
  }
}

/** The convex outline of a set of points: a box with a roof on it is convex. */
function hull(points: Pt[]): Pt[] {
  const p = [...points].sort((u, v) => u.x - v.x || u.y - v.y);
  const cross = (o: Pt, a: Pt, b: Pt) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
  const half = (list: Pt[]) => {
    const out: Pt[] = [];
    for (const q of list) {
      while (out.length >= 2 && cross(out[out.length - 2], out[out.length - 1], q) <= 0) out.pop();
      out.push(q);
    }
    return out;
  };
  const lower = half(p);
  const upper = half([...p].reverse());
  return [...lower.slice(0, -1), ...upper.slice(0, -1)];
}

/** Lamplight on a face of a house: from each lit lamp in front of it, falling off with distance. */
function faceLight(ca: number, cb: number, na: number, nb: number): number {
  let s = 0;
  for (const p of LIT) {
    const da = p.x - ca;
    const db = p.y - cb;
    const d2 = da * da + db * db;
    if (d2 > 420) continue;
    const facing = (da * na + db * nb) / (Math.sqrt(d2) || 1);
    if (facing <= 0) continue;
    s += facing * Math.exp(-d2 / 90);
  }
  return s;
}

interface Look { wallTone?: number; roofTone?: number; light?: number; courses?: boolean }

/**
 * A house, or anything built like one: a box with a gabled roof, or a flat top. Its faces toward the
 * viewer are the ones looking +a and +b. Roofs take what light there is from the sky and are ruled
 * down the slope; walls stand in the dark of the streets and print solid unless a lamp is near.
 * Long walls are ruled in courses along their length instead.
 */
function building(pr: Press, h: Block, r: Rand, opts: Look = {}) {
  const { a0, a1, b0, b1, wall, roof } = h;
  const top = wall + roof;
  const am = (a0 + a1) / 2;
  const bm = (b0 + b1) / 2;
  const lightK = opts.light ?? 1;
  const g = [P3(a0, b0), P3(a1, b0), P3(a1, b1), P3(a0, b1)];
  const t = [P3(a0, b0, wall), P3(a1, b0, wall), P3(a1, b1, wall), P3(a0, b1, wall)];
  const ridge = roof <= 0 ? [] : h.ridgeA ? [P3(a0, bm, top), P3(a1, bm, top)] : [P3(am, b0, top), P3(am, b1, top)];
  pr.fill += shape(hull([...g, ...t, ...ridge]));
  const dim = darkAt(am, bm);
  const wallTone = opts.wallTone ?? 0.88;
  const lf = faceLight(am, b1, 0, 1) * lightK;
  const le = faceLight(a1, bm, 1, 0) * lightK;
  const frontTone = Math.max(dim, wallTone * (1 - 0.8 * smooth(0.05, 0.6, lf)));
  const endTone = Math.max(dim, Math.min(1, wallTone * 1.06) * (1 - 0.8 * smooth(0.05, 0.6, le)));
  const gableF = roof > 0 && !h.ridgeA;
  const gableE = roof > 0 && h.ridgeA;
  const face = (pts: Pt[], tone: number, foot: [Pt, Pt], head: [Pt, Pt]) => {
    if (tone > 0.62) pr.dark += shape(pts);
    else if (opts.courses) pr.rule(foot[0], head[0], foot[1], head[1], tone, r, 1, false);
    else pr.rule(head[0], head[1], foot[0], foot[1], tone, r, 0.7);
  };
  face(gableF ? [g[3], g[2], t[2], ridge[1], t[3]] : [g[3], g[2], t[2], t[3]], frontTone, [g[3], g[2]], [t[3], t[2]]);
  face(gableE ? [g[1], g[2], t[2], ridge[1], t[1]] : [g[1], g[2], t[2], t[1]], endTone, [g[1], g[2]], [t[1], t[2]]);
  const roofTone = opts.roofTone ?? 0.42;
  if (roof > 0) {
    // Ruled from the ridge to each eave; the slope away from the sky's faint light is the darker.
    const slopes: [Pt, Pt, number, number, number][] = h.ridgeA
      ? [[t[0], t[1], 0, -1, 0.8], [t[3], t[2], 0, 1, 1.25]]
      : [[t[0], t[3], -1, 0, 0.8], [t[1], t[2], 1, 0, 1.25]];
    for (const [e0, e1, na, nb, k] of slopes) {
      const ca = h.ridgeA ? am : am + na * (a1 - a0) * 0.25;
      const cb = h.ridgeA ? bm + nb * (b1 - b0) * 0.25 : bm;
      const lit = faceLight(ca, cb, na, nb) * lightK;
      const tone = Math.max(dim, roofTone * k * (1 - 0.75 * smooth(0.05, 0.6, lit)));
      pr.rule(ridge[0], ridge[1], e0, e1, Math.min(0.95, tone), r);
    }
  } else {
    const tone = Math.max(dim, roofTone);
    if (a1 - a0 > b1 - b0) pr.rule(t[0], t[3], t[1], t[2], tone, r, 1, !opts.courses);
    else pr.rule(t[0], t[1], t[3], t[2], tone, r, 1, !opts.courses);
  }
}

/** A circle on the ground, as the plate sees it: an ellipse, by its two axes. */
function groundEllipse(a: number, b: number, radius: number): string {
  const c = P3(a, b);
  const u = P3(a + radius, b);
  const v = P3(a, b + radius);
  const ux = u.x - c.x;
  const uy = u.y - c.y;
  const vx = v.x - c.x;
  const vy = v.y - c.y;
  // The axes of the ellipse that two conjugate radii describe.
  const ang = 0.5 * Math.atan2(2 * (ux * vx + uy * vy), ux * ux + uy * uy - vx * vx - vy * vy);
  const ax = pt(ux * Math.cos(ang) + vx * Math.sin(ang), uy * Math.cos(ang) + vy * Math.sin(ang));
  const bx = pt(-ux * Math.sin(ang) + vx * Math.cos(ang), -uy * Math.sin(ang) + vy * Math.cos(ang));
  const rx = Math.hypot(ax.x, ax.y);
  const ry = Math.hypot(bx.x, bx.y);
  const rot = (Math.atan2(ax.y, ax.x) * 180) / Math.PI;
  return `M${c1(c.x - ax.x)} ${c1(c.y - ax.y)}A${c1(rx)} ${c1(ry)} ${c1(rot)} 1 0 ${c1(c.x + ax.x)} ${c1(c.y + ax.y)}A${c1(rx)} ${c1(ry)} ${c1(rot)} 1 0 ${c1(c.x - ax.x)} ${c1(c.y - ax.y)}Z`;
}

const disc = (x: number, y: number, rr: number) => `M${c1(x - rr)} ${c1(y)}a${c1(rr)} ${c1(rr)} 0 1 0 ${c1(rr * 2)} 0a${c1(rr)} ${c1(rr)} 0 1 0 ${c1(-rr * 2)} 0`;
/** A ground square of the given half-size about the middle of the town, as a closed shape. */
const ring = (m: number, reverse = false) => {
  const c = [P3(-m, -m), P3(m, -m), P3(m, m), P3(-m, m)];
  return shape(reverse ? c.reverse() : c);
};

// ── The country: fields in strips and squares about the town, each furrowed its own way, hedged
// between. The rows of fields beside the town carry on the lines of its walls.
const fieldHash = (id: number, salt: number) => {
  const v = Math.sin(id * 12.9898 + salt * 78.233) * 43758.5453;
  return v - Math.floor(v);
};
const ROWS = [-420, -246, -178, -134, -103, -MOAT, -37, 1, 38, MOAT, 103, 139, 184, 240, 420];
const COLS: number[][] = ROWS.slice(0, -1).map((b0, i) => {
  const inTown = b0 >= -MOAT && ROWS[i + 1] <= MOAT;
  const off = -20 + 40 * fieldHash(i * 37, 3);
  const pos: number[] = [];
  const neg: number[] = [];
  let k = 1;
  for (let c = inTown ? MOAT : off; c < 460; c += 24 + 34 * fieldHash(i * 37 + k++, 3)) pos.push(c);
  for (let c = inTown ? -MOAT : off; c > -460; c -= 24 + 34 * fieldHash(i * 37 + k++, 3)) if (inTown || c !== off) neg.push(c);
  return [...neg.reverse(), ...pos];
});
const fieldOf = (a: number, b: number): number => {
  let i = 0;
  while (i < ROWS.length - 2 && b >= ROWS[i + 1]) i++;
  let j = 0;
  for (const c of COLS[i]) if (a >= c) j++;
  return i * 100 + j;
};
/** The way a field is furrowed, in degrees on the ground, and how dark it lies under the night. */
const furrow = (id: number) => {
  const h = fieldHash(id, 1);
  return h < 0.46 ? 0 : h < 0.92 ? 90 : h < 0.96 ? 45 : 135;
};
const fieldDark = (id: number) => 0.52 + 0.32 * fieldHash(id, 2);
const FIELD_CUTS = [0.42, 0.52, 0.62, 0.72, 0.82, 0.92];

/** The road from the gate, out across the fields toward the viewer. */
const ROAD: Pt[] = [pt(0, 71), pt(-3, 90), pt(-14, 108), pt(-34, 127), pt(-62, 149), pt(-100, 174), pt(-150, 200)];
const roadDist = (a: number, b: number) => {
  let best = 99;
  for (let i = 0; i < ROAD.length - 1; i++) {
    const p = ROAD[i];
    const q = ROAD[i + 1];
    const vx = q.x - p.x;
    const vy = q.y - p.y;
    const tt = Math.max(0, Math.min(1, ((a - p.x) * vx + (b - p.y) * vy) / (vx * vx + vy * vy)));
    best = Math.min(best, Math.hypot(a - (p.x + vx * tt), b - (p.y + vy * tt)));
  }
  return best;
};
/** A point on the road, `t` of the way along it, and the way across it. */
const roadAt = (t: number) => {
  const f = t * (ROAD.length - 1);
  const i = Math.min(ROAD.length - 2, Math.floor(f));
  const p = ROAD[i];
  const q = ROAD[i + 1];
  const len = Math.hypot(q.x - p.x, q.y - p.y);
  const u = f - i;
  return { a: p.x + (q.x - p.x) * u, b: p.y + (q.y - p.y) * u, na: -(q.y - p.y) / len, nb: (q.x - p.x) / len };
};

/** A round tower at a corner of the walls, with a pointed roof: a drum ruled dark on its far side. */
function towerAt(ta: number, tb: number): string {
  const c = P3(ta * 66.75, tb * 66.75);
  const rad = 4.8 * K;
  const hgt = 10 * HV * K;
  const body = [pt(c.x - rad, c.y), pt(c.x - rad, c.y - hgt), pt(c.x + rad, c.y - hgt), pt(c.x + rad, c.y)];
  let out = `<path d="${shape(body)}" fill="${PAPER}"/>`;
  let tl = '';
  for (let k = 0; k < 9; k++) {
    const x = c.x - rad + (2 * rad * (k + 0.5)) / 9;
    if (x < c.x - rad * 0.55) continue;
    tl += `M${c1(x)} ${c1(c.y - hgt + 0.3)}V${c1(c.y + Math.sqrt(Math.max(0, 1 - ((x - c.x) / rad) ** 2)) * rad * E * 0.55)}`;
  }
  out += lines(tl, 0.36) + solid(`M${c1(c.x + rad * 0.35)} ${c1(c.y - hgt)}H${c1(c.x + rad)}V${c1(c.y)}Q${c1(c.x + rad * 0.7)} ${c1(c.y + rad * 0.5)} ${c1(c.x + rad * 0.35)} ${c1(c.y + rad * 0.55)}Z`);
  const cone = [pt(c.x - rad - 0.6, c.y - hgt), pt(c.x, c.y - hgt - 6.5), pt(c.x + rad + 0.6, c.y - hgt)];
  out += `<path d="${shape(cone)}" fill="${PAPER}" stroke="${INK.lacquer}" stroke-width="0.5"/>` + solid(shape([cone[1], cone[2], pt(c.x - 0.6, c.y - hgt)]));
  out += lines(`M${c1(body[0].x)} ${c1(body[0].y)}V${c1(body[1].y)}M${c1(body[0].x)} ${c1(body[0].y)}Q${c1(c.x)} ${c1(c.y + rad * E * 1.1)} ${c1(body[3].x)} ${c1(body[3].y)}`, 0.45);
  return out;
}

export const plate: PlateDef | null = {
  accent: 'gilt',
  draftNote: 'Three would not light. I counted the others.',
  note: { x: IMG.x + 2, y: IMG_B + 14, rotate: -0.8 },
  draw(r: Rand, accent: string) {
    let out = '';
    const { houses, yards } = town(sub(r));
    const occ = new Uint8Array(150 * 150);
    for (const h of [...houses, { ...CHURCH }, { ...TOWER }]) for (let a = Math.ceil(h.a0); a <= Math.floor(h.a1); a++) for (let b = Math.ceil(h.b0); b <= Math.floor(h.b1); b++) occ[(a + 75) * 150 + (b + 75)] = 1;
    const occupied = (a: number, b: number) => {
      const i = Math.round(a) + 75;
      const j = Math.round(b) + 75;
      return i >= 0 && j >= 0 && i < 150 && j < 150 && occ[i * 150 + j] === 1;
    };
    const ridgeY = (x: number) => (x < 118 ? HOR - 1.5 - 3 * Math.sin((x - 10) / 34) + Math.sin(x / 7) * 0.4 : HOR - 2 - 7 * Math.sin(((x - 112) / 80) * Math.PI) ** 1.5 + Math.sin(x / 6) * 0.4);
    const onPlate = (p: Pt) => p.x > IMG.x - 2 && p.x < IMG_R + 2 && p.y < IMG_B + 2 && p.y > ridgeY(p.x) + 1.5;

    // ── The colour, first, under everything: the pools of lamplight in the little squares.
    let pools = '';
    for (const p of LIT) pools += groundEllipse(p.x, p.y, 6.4);
    out += `<path d="${pools}" fill="${accent}" opacity="0.42"/>`;

    // ── The sky: night in level lines, paling toward the hills, which stand dark against it. A few stars.
    const STARS: [number, number, number][] = [[27, 30, 1.5], [49, 39, 0.8], [74, 27, 1.1], [101, 35, 0.7], [128, 26, 1.3], [156, 37, 0.9], [176, 28, 1.1], [38, 48, 0.6], [142, 46, 0.6], [88, 45, 0.6], [115, 43, 0.9], [63, 44, 0.6]];
    const skyTone = (x: number, y: number) => {
      if (y > ridgeY(x)) return 0.86;
      for (const [sx, sy, s] of STARS) if (Math.hypot(x - sx, y - sy) < s + 0.9) return 0;
      return 0.74 - 0.36 * smooth(IMG.y, HOR + 2, y);
    };
    out += toneRows(rowsBetween(IMG.y + 0.7, HOR + 3.5, 1.1, 1.5, sub(r)), IMG.x - 1, IMG_R + 1, skyTone, { r: sub(r), step: 0.9 });
    let stars = '';
    for (const [sx, sy, s] of STARS) {
      const k = s * 1.5;
      stars += `M${c1(sx)} ${c1(sy - k)}v${c1(2 * k)}M${c1(sx - k * 0.75)} ${c1(sy)}h${c1(1.5 * k)}M${c1(sx - k * 0.4)} ${c1(sy - k * 0.4)}l${c1(k * 0.8)} ${c1(k * 0.8)}M${c1(sx + k * 0.4)} ${c1(sy - k * 0.4)}l${c1(-k * 0.8)} ${c1(k * 0.8)}`;
    }
    out += lines(stars, 0.22) + solid(STARS.map(([sx, sy, s]) => disc(sx, sy, s * 0.32)).join(''));
    // The skyline of the hills, and on the highest a windmill, its sails stopped.
    const ridgeLine: Pt[] = [];
    for (let x = IMG.x - 1; x <= IMG_R + 1; x += 4) ridgeLine.push(pt(x, ridgeY(x)));
    out += solid(pen(ridgeLine, 0.7, { profile: EVEN, min: 0.5, r }));
    const mill = pt(151, ridgeY(151) + 0.5);
    out += solid(shape([pt(mill.x - 1.7, mill.y - 2.4), pt(mill.x - 1.5, mill.y - 7), pt(mill.x, mill.y - 8.2), pt(mill.x + 1.5, mill.y - 7), pt(mill.x + 1.7, mill.y - 2.4)]) + shape([pt(mill.x - 1.9, mill.y + 0.6), pt(mill.x - 0.25, mill.y - 2.6), pt(mill.x + 0.25, mill.y - 2.6), pt(mill.x + 1.9, mill.y + 0.6)]));
    let sails = '';
    for (const ang of [36, 126, 216, 306]) {
      const rad = (ang * Math.PI) / 180;
      const hub = pt(mill.x + 0.3, mill.y - 5.4);
      const tipS = pt(hub.x + Math.cos(rad) * 6.4, hub.y + Math.sin(rad) * 6.4);
      const side = pt(Math.cos(rad + Math.PI / 2) * 0.9, Math.sin(rad + Math.PI / 2) * 0.9);
      sails += shape([pt(hub.x + (tipS.x - hub.x) * 0.25, hub.y + (tipS.y - hub.y) * 0.25), tipS, pt(tipS.x + side.x, tipS.y + side.y), pt(hub.x + (tipS.x - hub.x) * 0.25 + side.x, hub.y + (tipS.y - hub.y) * 0.25 + side.y)]);
    }
    out += solid(sails);

    // ── The country round about, dark under the night: a patchwork of fields, each furrowed its own
    // way, with the pale road running out of the gate through them, and the black moat about the walls.
    const fg = new Graver(FIELD_CUTS);
    const fr = sub(r);
    for (const dir of [0, 45, 90, 135]) {
      const rad = (dir * Math.PI) / 180;
      const ux = Math.cos(rad);
      const uy = Math.sin(rad);
      for (let o = -230; o <= 230; o += 1.6 * (0.9 + fr() * 0.2)) {
        for (let s = -230; s <= 230; s += 2) {
          const a = -uy * o + ux * s;
          const b = ux * o + uy * s;
          const p = P3(a, b);
          if (Math.max(Math.abs(a), Math.abs(b)) < MOAT + 1.2 || !onPlate(p) || roadDist(a, b) < 2.8) { fg.lift(); continue; }
          const id = fieldOf(a, b);
          fg.to(p, furrow(id) === dir ? fieldDark(id) : 0);
        }
        fg.lift();
      }
    }
    out += fg.print();
    // The hedges between the fields, a tree standing in them here and there, and the road's verges.
    let hedge = '';
    const trees: [number, number, number][] = [];
    const hedgePath = (pts: Pt[]) => {
      let run: Pt[] = [];
      const flush = () => {
        if (run.length > 1) hedge += shape(run, false);
        run = [];
      };
      for (const q of pts) {
        const p = P3(q.x, q.y);
        if (onPlate(p) && roadDist(q.x, q.y) > 2.6) {
          run.push(pt(p.x + jit(fr) * 0.15, p.y + jit(fr) * 0.15));
          if (fr() < 0.09 && p.y > HOR + 14 && roadDist(q.x, q.y) > 7) trees.push([q.x, q.y, 2.4 + fr() * 1.1]);
        } else flush();
      }
      flush();
    };
    const outside = (a: number, b: number) => Math.max(Math.abs(a), Math.abs(b)) > MOAT + 0.8;
    for (let i = 1; i < ROWS.length - 1; i++) {
      if (Math.abs(ROWS[i]) === MOAT) continue;
      let pts: Pt[] = [];
      for (let a = -460; a <= 460; a += 6) {
        if (outside(a, ROWS[i])) pts.push(pt(a, ROWS[i]));
        else { hedgePath(pts); pts = []; }
      }
      hedgePath(pts);
    }
    COLS.forEach((cols, i) => {
      for (const c of cols) {
        if (!outside(c, ROWS[i] + 1) && !outside(c, ROWS[i + 1] - 1)) continue;
        const pts: Pt[] = [];
        for (let b = Math.max(ROWS[i], -460); b <= Math.min(ROWS[i + 1], 460) + 0.01; b += 6) pts.push(pt(c, Math.min(b, ROWS[i + 1])));
        hedgePath(pts.filter((q) => outside(q.x, q.y)));
      }
    });
    out += lines(hedge, 0.75);
    // The moat, black, and the bridge over it to the gate.
    out += `<path d="${ring(MOAT)}${ring(WALL_OUT - 0.3, true)}" fill="${INK.lacquer}"/>`;
    const bridge = [P3(-3.2, WALL_OUT - 0.5), P3(3.2, WALL_OUT - 0.5), P3(3.4, MOAT + 1.2), P3(-3.4, MOAT + 1.2)];
    out += `<path d="${shape(bridge)}" fill="${PAPER}"/>` + lines(shape([bridge[0], bridge[3]], false) + shape([bridge[1], bridge[2]], false), 0.6);
    let verge = '';
    for (const side of [-2.8, 2.8]) {
      const pts: Pt[] = [];
      for (let t = 0.02; t <= 1; t += 0.02) {
        const q = roadAt(t);
        pts.push(P3(q.a + q.na * side, q.b + q.nb * side));
      }
      verge += shape(pts.filter(onPlate), false);
    }
    out += lines(verge, 0.35);

    // Trees along the road and about the fields: dark round crowns, rimmed with what light there is.
    for (let t = 0.07; t < 1; t += 0.085) {
      const q = roadAt(t);
      const side = Math.round(t / 0.085) % 2 ? 1 : -1;
      trees.push([q.a + q.na * side * 6.2, q.b + q.nb * side * 6.2, 2.6 + fr() * 1.2]);
    }
    let crowns = '';
    let trunks = '';
    let flecks = '';
    for (const [ta, tb, s] of trees) {
      const c = P3(ta, tb);
      if (!onPlate(c) || Math.max(Math.abs(ta), Math.abs(tb)) < MOAT + s) continue;
      const rr = s * Math.hypot(P3(ta + 1, tb).x - c.x, P3(ta + 1, tb).y - c.y) * 0.9;
      const cy = c.y - rr * 1.15;
      trunks += `M${c1(c.x)} ${c1(c.y)}V${c1(cy)}`;
      const edge: Pt[] = [];
      for (let k = 0; k < 9; k++) {
        const ang = (k / 9) * Math.PI * 2;
        const rad = rr * (0.86 + 0.16 * Math.sin(k * 2.7 + ta));
        edge.push(pt(c.x + Math.cos(ang) * rad, cy + Math.sin(ang) * rad * 0.94));
      }
      crowns += shape(spline([...edge, edge[0], edge[1]], 2).slice(2, -2));
      for (let k = 0; k < 3; k++) {
        const ang = Math.PI * (1.08 + k * 0.17);
        const p = pt(c.x + Math.cos(ang) * rr * 0.62, cy + Math.sin(ang) * rr * 0.6);
        flecks += `M${c1(p.x)} ${c1(p.y)}l${c1(Math.cos(ang + 1.7) * rr * 0.35)} ${c1(Math.sin(ang + 1.7) * rr * 0.35)}`;
      }
    }
    out += lines(trunks, 1.3, PAPER) + lines(trunks, 0.55);
    out += `<path d="${crowns}" fill="${INK.lacquer}" stroke="${PAPER}" stroke-width="0.45" paint-order="stroke"/>` + lines(flecks, 0.28, PAPER);
    // Three farms out in the fields, each a house and a barn inside a fence, all dark.
    const farms: Block[][] = [
      [{ a0: 55, a1: 63, b0: -98, b1: -93.5, wall: 3, roof: 2.8, ridgeA: true }, { a0: 64, a1: 69, b0: -101, b1: -91, wall: 3.4, roof: 3.2, ridgeA: false }],
      [{ a0: -104, a1: -97, b0: -24, b1: -19.5, wall: 3, roof: 2.8, ridgeA: true }, { a0: -96, a1: -91, b0: -28, b1: -18, wall: 3.4, roof: 3.2, ridgeA: false }],
      [{ a0: 89, a1: 97, b0: 58, b1: 62.5, wall: 3, roof: 2.8, ridgeA: true }, { a0: 98, a1: 103, b0: 54, b1: 64, wall: 3.4, roof: 3.2, ridgeA: false }],
    ];
    const fp = new Press();
    let yardsOut = '';
    for (const farm of farms) {
      const a0 = Math.min(...farm.map((f) => f.a0)) - 2.6;
      const a1 = Math.max(...farm.map((f) => f.a1)) + 2.6;
      const b0 = Math.min(...farm.map((f) => f.b0)) - 2.6;
      const b1 = Math.max(...farm.map((f) => f.b1)) + 4.5;
      yardsOut += shape([P3(a0, b0), P3(a1, b0), P3(a1, b1), P3(a0, b1)]);
      for (const f of farm) building(fp, f, sub(r), { wallTone: 0.9, roofTone: 0.5 });
    }
    out += lines(yardsOut, 0.45, PAPER) + fp.print();

    // ── The town's ground, ruled the way its streets run: each street in lines along its length,
    // the squares and the market place across. Lamplight leaves the squares bare; between the lamps
    // the streets lie dark between the houses; at three crossings they are as dark as the plate prints.
    const gv = new Graver([0.15, 0.3, 0.45, 0.6]);
    const streetTone = (a: number, b: number, fam: 'a' | 'b') => {
      if (Math.max(Math.abs(a), Math.abs(b)) >= WALL_IN || occupied(a, b)) return 0;
      const kind = where(a, b);
      const mine = fam === 'a' ? kind === 'a' || kind === 'place' || kind === 'plaza' : kind === 'b';
      if (!mine) return 0;
      const D = darkAt(a, b);
      const base = kind === 'plaza' ? 0.5 : 0.74;
      return Math.max(D, base * (1 - smooth(0.1, 0.92, lightAt(a, b) * (1 - D))));
    };
    const gr = sub(r);
    for (const fam of ['a', 'b'] as const) {
      for (let c = -WALL_IN + 0.7; c < WALL_IN; c += 1.5 * (0.9 + gr() * 0.2)) {
        for (let s = -WALL_IN; s <= WALL_IN; s += 1.2) {
          const [a, b] = fam === 'a' ? [s, c] : [c, s];
          gv.to(P3(a, b), 0.8 * streetTone(a, b, fam));
        }
        gv.lift();
      }
    }
    out += gv.print();
    // The yards behind the houses, where no light goes.
    out += solid(yards.map((y) => shape([P3(y.a0, y.b0), P3(y.a1, y.b0), P3(y.a1, y.b1), P3(y.a0, y.b1)])).join(''));

    // ── The walls: the far ones first, then the town inside them.
    const pr = new Press();
    const wallLook: Look = { wallTone: 0.58, roofTone: 0.5, light: 0.5, courses: true };
    building(pr, { a0: -WALL_OUT, a1: WALL_OUT, b0: -WALL_OUT, b1: -WALL_IN, wall: 5, roof: 0, ridgeA: true }, sub(r), wallLook);
    building(pr, { a0: -WALL_OUT, a1: -WALL_IN, b0: -WALL_IN, b1: WALL_IN, wall: 5, roof: 0, ridgeA: true }, sub(r), wallLook);
    for (const h of [...houses].sort((u, v) => nearness((u.a0 + u.a1) / 2, (u.b0 + u.b1) / 2) - nearness((v.a0 + v.a1) / 2, (v.b0 + v.b1) / 2))) building(pr, h, sub(r));
    out += pr.print();
    let chim = '';
    for (const h of houses) {
      if (h.chimney < 0) continue;
      const ca = h.ridgeA ? h.a0 + (h.a1 - h.a0) * h.chimney : (h.a0 + h.a1) / 2;
      const cb = h.ridgeA ? (h.b0 + h.b1) / 2 : h.b0 + (h.b1 - h.b0) * h.chimney;
      const base = P3(ca, cb, h.wall + h.roof - 0.4);
      chim += `M${c1(base.x - 0.38)} ${c1(base.y)}v-1.3h.76v1.3z`;
    }
    out += solid(chim) + towerAt(-1, -1) + towerAt(1, -1);

    // The church, on the far side of the market place: its tower and spire stand over the roofs.
    const ch = new Press();
    building(ch, { ...CHURCH, wall: 6.5, roof: 5.5, ridgeA: true }, sub(r), { wallTone: 0.92, roofTone: 0.45 });
    building(ch, { ...TOWER, wall: 19, roof: 0, ridgeA: true }, sub(r), { wallTone: 0.6, roofTone: 0.4 });
    const spireBase = [P3(TOWER.a0, TOWER.b0, 19), P3(TOWER.a1, TOWER.b0, 19), P3(TOWER.a1, TOWER.b1, 19), P3(TOWER.a0, TOWER.b1, 19)];
    const apex = P3((TOWER.a0 + TOWER.a1) / 2, (TOWER.b0 + TOWER.b1) / 2, 35);
    ch.fill += shape(hull([...spireBase, apex]));
    ch.dark += shape([spireBase[1], spireBase[2], apex]);
    ch.rule(apex, spireBase[3], apex, spireBase[2], 0.5, sub(r), 0.8, false);
    out += ch.print();
    out += lines(poly([spireBase[0], apex]), 0.3) + lines(`M${c1(apex.x)} ${c1(apex.y)}v-1.8M${c1(apex.x - 0.8)} ${c1(apex.y - 1.2)}h1.6`, 0.3);

    // ── The lamps. A lit lantern takes a disc of paper and a touch of colour, so it shines over the
    // roofs behind it.
    const lantern = (p: Pt) => P3(p.x, p.y, LH);
    const cageOf = (c: Pt) => [pt(c.x - 0.6, c.y + 0.6), pt(c.x - 0.95, c.y - 1.7), pt(c.x + 0.95, c.y - 1.7), pt(c.x + 0.6, c.y + 0.6)];
    const capOf = (c: Pt) => [pt(c.x - 1.35, c.y - 1.6), pt(c.x, c.y - 2.8), pt(c.x + 1.35, c.y - 1.6)];
    let glow = '';
    let glowWash = '';
    for (const p of LIT) {
      const c = lantern(p);
      glow += disc(c.x, c.y - 0.6, 2.5);
      glowWash += disc(c.x, c.y - 0.6, 3);
    }
    out += `<path d="${glow}" fill="${PAPER}"/><path d="${glowWash}" fill="${accent}" opacity="0.62"/>`;
    let posts = '';
    let caps = '';
    let cages = '';
    let rays = '';
    let flames = '';
    for (const p of LIT) {
      const base = P3(p.x, p.y);
      const c = lantern(p);
      posts += `M${c1(base.x)} ${c1(base.y)}V${c1(c.y + 0.6)}`;
      caps += `M${c1(base.x - 0.8)} ${c1(base.y + 0.25)}h1.6v-.6h-1.6z` + shape(capOf(c));
      cages += shape(cageOf(c));
      flames += `M${c1(c.x)} ${c1(c.y - 1.45)}q.5 .75 0 1.4q-.5 -.65 0 -1.4z`;
      for (let k = 0; k < 8; k++) {
        const ang = (k / 8) * Math.PI * 2 + 0.2;
        const r0 = 2.2;
        const r1 = k % 2 ? 3.1 : 3.9;
        rays += `M${c1(c.x + Math.cos(ang) * r0)} ${c1(c.y - 0.6 + Math.sin(ang) * r0)}l${c1(Math.cos(ang) * (r1 - r0))} ${c1(Math.sin(ang) * (r1 - r0))}`;
      }
    }
    out += solid(flames, accent) + lines(posts, 0.48) + solid(caps) + lines(cages, 0.3) + lines(rays, 0.26);

    // ── The near walls, the corner towers and the gate.
    const nr = new Press();
    building(nr, { a0: -WALL_OUT, a1: WALL_OUT, b0: WALL_IN, b1: WALL_OUT, wall: 5, roof: 0, ridgeA: true }, sub(r), wallLook);
    building(nr, { a0: WALL_IN, a1: WALL_OUT, b0: -WALL_IN, b1: WALL_IN, wall: 5, roof: 0, ridgeA: true }, sub(r), wallLook);
    out += nr.print();
    const gate = new Press();
    building(gate, { a0: -5.5, a1: 5.5, b0: 63.5, b1: 70.5, wall: 10, roof: 4, ridgeA: true }, sub(r), { wallTone: 0.62, roofTone: 0.5 });
    out += gate.print();
    const crenel = poly([P3(-WALL_OUT, WALL_OUT, 5), P3(-5.5, WALL_OUT, 5)]) + poly([P3(5.5, WALL_OUT, 5), P3(WALL_OUT, WALL_OUT, 5), P3(WALL_OUT, -WALL_OUT, 5)]);
    out += lines(crenel, 0.8, INK.lacquer, ' stroke-dasharray="0.8 1" stroke-linecap="butt"');
    const gA = P3(-2.1, 70.5);
    const gB = P3(2.1, 70.5);
    out += `<path d="${shape([gA, gB, pt(gB.x, gB.y - 2.4), pt((gA.x + gB.x) / 2, gA.y - 3.4), pt(gA.x, gA.y - 2.4)])}" fill="${INK.lacquer}" stroke="${PAPER}" stroke-width="0.3"/>`;
    out += towerAt(-1, 1) + towerAt(1, 1);

    // ── The three dark crossings. The night stands in the square, solid, and the lamplight of the
    // squares on either side stops at its edge. The lamp stands in it, its glass black; its foot shows, just.
    let pits = '';
    let ghosts = '';
    let dead = '';
    let deadPosts = '';
    for (const p of DARKS) {
      const edge: Pt[] = [];
      for (let k = 0; k < 14; k++) {
        const ang = (k / 14) * Math.PI * 2;
        const rr = PIT * (0.93 + 0.1 * Math.sin(ang * 3 + p.x) + 0.05 * Math.sin(ang * 7 + p.y));
        edge.push(P3(p.x + Math.cos(ang) * rr, p.y + Math.sin(ang) * rr));
      }
      pits += shape(spline([...edge, edge[0], edge[1]], 2).slice(2, -2));
      const base = P3(p.x, p.y);
      const top = P3(p.x, p.y - PIT * (0.93 + 0.1 * Math.sin(-Math.PI * 1.5 + p.x) + 0.05 * Math.sin(-Math.PI * 3.5 + p.y)));
      const c = lantern(p);
      ghosts += `M${c1(base.x)} ${c1(base.y)}V${c1(top.y + 0.4)}M${c1(base.x - 0.8)} ${c1(base.y + 0.25)}h1.6`;
      deadPosts += `M${c1(base.x)} ${c1(top.y + 0.2)}V${c1(c.y + 0.6)}`;
      dead += shape(cageOf(c)) + shape(capOf(c));
    }
    out += solid(pits) + lines(ghosts, 0.22, PAPER, ' opacity="0.6"');
    out += lines(deadPosts, 1.2, PAPER) + lines(deadPosts, 0.48);
    out += `<path d="${dead}" fill="${INK.lacquer}" stroke="${PAPER}" stroke-width="0.4" paint-order="stroke" stroke-linejoin="round"/>`;

    // ── The lamplighter, come to the dark one, at the edge of it. His pole stops short of the lamp.
    // The lantern he holds out over the dark is lit, and lights nothing.
    const dark = BOARD.points[LIGHTER];
    const foot = P3(dark.x + 8.5, dark.y + 0.8);
    const who = posed({ x: foot.x, y: foot.y, h: 8, face: -1, lean: 5, hat: 'top', light: 1, near: [pt(0.1, -0.02), pt(0.13, -0.2)], far: [pt(0.18, 0.1), pt(0.4, 0.17)] }, sub(r));
    out += `<g stroke="${PAPER}" stroke-width="0.8" stroke-linejoin="round">${who.markup.split(INK.lacquer).join(PAPER)}</g>` + who.markup;
    const l = lantern(dark);
    const toHand = Math.hypot(who.near.x - l.x, who.near.y - l.y);
    const tip = pt(l.x + ((who.near.x - l.x) * 3.6) / toHand, l.y + ((who.near.y - l.y) * 3.6) / toHand);
    const butt = pt(who.near.x + (who.near.x - tip.x) * 0.8, who.near.y + (who.near.y - tip.y) * 0.8);
    const hook = `M${c1(tip.x)} ${c1(tip.y)}l-.45 -.35l-.1 -.65l.28 -.05l.06 .5l.4 .3z`;
    out += `<path d="${pen([butt, tip], 0.42, { profile: EVEN, straight: true, min: 0.8, r })}${hook}" fill="${INK.lacquer}" stroke="${PAPER}" stroke-width="0.35" paint-order="stroke"/>`;
    // The hand lantern, hanging from his other hand over the black: lit, and nothing round it lit.
    const hl = pt(who.far.x - 0.05, who.far.y + 0.75);
    const glass = [pt(hl.x - 0.55, hl.y), pt(hl.x + 0.55, hl.y), pt(hl.x + 0.45, hl.y + 1.35), pt(hl.x - 0.45, hl.y + 1.35)];
    out += lines(`M${c1(who.far.x)} ${c1(who.far.y)}L${c1(hl.x)} ${c1(hl.y - 0.4)}`, 0.2, PAPER);
    out += `<path d="${shape(glass)}" fill="${PAPER}"/><path d="${disc(hl.x, hl.y + 0.7, 0.4)}" fill="${accent}"/>`;
    out += lines(shape(glass) + `M${c1(hl.x - 0.7)} ${c1(hl.y)}h1.4M${c1(hl.x - 0.3)} ${c1(hl.y - 0.4)}h.6`, 0.16);
    return out;
  },
  over() {
    // Twenty-one, counted in pencil after the note.
    let d = '';
    let x = 143;
    const y = 229.2;
    for (let g = 0; g < 5; g++) {
      const n = g < 4 ? 5 : 1;
      for (let k = 0; k < Math.min(n, 4); k++) d += `M${n2(x + k * 1.55)} ${n2(y + (k % 2) * 0.2)}l${n2(0.25 + k * 0.05)} 5`;
      if (n === 5) d += `M${n2(x - 0.9)} ${n2(y + 4.1)}L${n2(x + 5.6)} ${n2(y + 1.1)}`;
      x += n === 5 ? 8.6 : 2;
    }
    return `<g opacity="0.85">${lines(d, 0.5, HAND_INK)}</g>`;
  },
};
