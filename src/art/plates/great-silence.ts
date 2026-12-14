import { INK } from '../palette';
import { jit, type Pt, type Rand } from '../rough';
import { circlePts, curve, dots, inPoly, lines, n1, n2, pen, poly1, pt, resample, rowsBetween, smooth, solid, spline, toneLines, toneRows } from '../ink';
import { cypress, posed, sub } from '../motifs';
import { IMG, IMG_B, IMG_R, type PlateDef } from './frame';

/**
 * The Great Silence. A bell tower drawn as an architect draws one, cut down the middle: the masonry
 * in section, the floors on their joists, a stair, a ladder, a parlour at the foot. In the parlour a
 * practitioner in a wing chair has been talking all evening, and what he said has come out of his
 * mouth as a blank scroll. It lies across his two sleeping guests, winds up the ladder, climbs the
 * stair and goes up through the floors into the belfry, where the great bell hangs with its sound
 * drawn inside it in rings that stop exactly at its lip. The end of the scroll is wound round the
 * clapper and tied in a bow.
 */

const PAPER = INK.bone;
const LAC = INK.lacquer;

const CX = 85; // the tower's axis
const IN_L = 32; // inner faces of the walls
const IN_R = 138;
const GROUND = 204;
const LEAD = 40.6; // the lead flat of the roof
const ROOF_B = 46; // under its joists
const BELFRY_F = 103;
const BELFRY_B = 108;
const MID_F = 141;
const MID_B = 146;
const ROOM_F = 203;
const HORIZON = 184;
const DADO = 181;

const mirror = (p: Pt) => pt(2 * CX - p.x, p.y);
/** The left wall cut through: parapet (through a merlon), belfry, ringing stage, parlour, footing. */
const LEFT_WALL: Pt[] = [pt(26, 27.6), pt(32, 27.6), pt(32, 210), pt(35, 210), pt(35, 224), pt(18, 224), pt(18, 210), pt(22, 210), pt(22, 147.6), pt(24, 145), pt(24, 106), pt(26, 103.4), pt(26, 44), pt(24.8, 43.4), pt(24.8, 41.4), pt(26, 40.8)];
/** The right wall, cut through an embrasure, so it stands lower. */
const RIGHT_WALL: Pt[] = LEFT_WALL.map((p, i) => mirror(i < 2 ? pt(p.x, 34.4) : p));
const inLeftWall = inPoly(LEFT_WALL);
const inRightWall = inPoly(RIGHT_WALL);
/** The far parapet's merlons, seen beyond the cut. */
const MERLONS: [number, number][] = [[31, 40], [47.5, 56.5], [64, 73], [80.5, 89.5], [97, 106], [113.5, 122.5], [130, 139]];
const parapetTop = (x: number) => (MERLONS.some(([a, b]) => x >= a && x <= b) ? 27.6 : 34.4);

/** The stair from the ringing stage up into the belfry: nine risers, climbing to the left. */
const STAIR = { x0: 120, y0: MID_F, x1: 54, y1: BELFRY_F, n: 9 };
const RISE = (STAIR.y0 - STAIR.y1) / STAIR.n;
const TREAD = (STAIR.x0 - STAIR.x1) / STAIR.n;
const nosing = (x: number) => STAIR.y1 + (x - STAIR.x1) * ((STAIR.y0 - STAIR.y1) / (STAIR.x0 - STAIR.x1));
/** The well in the belfry floor that the stair comes up through; the hatch in the parlour ceiling. */
const WELL: [number, number] = [52, 96];
const HATCH: [number, number] = [119, 136];
const LADDER: [number, number] = [125, 132.6];

/** The bell, in section. Profiles run from the crown (t 0) to the lip (t 1), as a share of the mouth's half-width. */
const BELL = { x: CX, top: 55, lip: 92, r: 23 };
const BH = BELL.lip - BELL.top;
const OUTER: [number, number][] = [[0, 0.44], [0.015, 0.52], [0.05, 0.58], [0.13, 0.6], [0.33, 0.61], [0.52, 0.645], [0.68, 0.71], [0.8, 0.8], [0.9, 0.9], [0.965, 0.98], [1, 1]];
const INNER: [number, number][] = [[0.075, 0.4], [0.1, 0.49], [0.16, 0.545], [0.33, 0.565], [0.52, 0.595], [0.68, 0.65], [0.8, 0.72], [0.9, 0.79], [0.96, 0.85], [1, 0.9]];
const bellSide = (prof: [number, number][], side: 1 | -1) => spline(prof.map(([t, f]) => pt(BELL.x + side * f * BELL.r, BELL.top + t * BH)), 4);
const BALL = pt(BELL.x, BELL.top + 0.79 * BH);
const BEAM_T = 47;
const BEAM_B = 51.2;

const LAMP = pt(53.2, 154); // the flame of the lantern over his chair
const MOON = pt(170, 47);

/** A straight rule, stroked: the architect's line. */
const rule = (pts: readonly Pt[], w: number, color: string = LAC) => lines(poly1(pts), w, color);

/** A seeded value for a cell of a grid: the same stone always gets the same shade. */
function cell(i: number, j: number, seed: number): number {
  let h = (Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(seed, 2246822519)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Coursed stone seen face on: how near (x, y) is to a joint, the shade of its block and its middle. */
function stone(x: number, y: number, y0: number, ch: number, bw: number, seed: number) {
  const row = Math.floor((y - y0) / ch);
  const fy = y - y0 - row * ch;
  const off = (row & 1) * bw * 0.5 + cell(row, 7, seed) * bw * 0.35;
  const col = Math.floor((x - off) / bw);
  const fx = x - off - col * bw;
  return { joint: Math.min(fy, ch - fy, fx, bw - fx), v: cell(row, col, seed), cx: off + (col + 0.5) * bw };
}

/** A line with the points it does not need taken out, none moving more than `tol` (Douglas and Peucker). */
function simplify(pts: readonly Pt[], tol: number): Pt[] {
  if (pts.length < 3) return [...pts];
  const keep = new Uint8Array(pts.length);
  keep[0] = 1;
  keep[pts.length - 1] = 1;
  const stack: [number, number][] = [[0, pts.length - 1]];
  while (stack.length) {
    const [i0, i1] = stack.pop()!;
    const a = pts[i0];
    const vx = pts[i1].x - a.x;
    const vy = pts[i1].y - a.y;
    const l2 = vx * vx + vy * vy;
    let dmax = 0;
    let imax = -1;
    for (let i = i0 + 1; i < i1; i++) {
      const t = l2 > 1e-9 ? Math.max(0, Math.min(1, ((pts[i].x - a.x) * vx + (pts[i].y - a.y) * vy) / l2)) : 0;
      const d = Math.hypot(pts[i].x - a.x - vx * t, pts[i].y - a.y - vy * t);
      if (d > dmax) { dmax = d; imax = i; }
    }
    if (imax > 0 && dmax > tol) {
      keep[imax] = 1;
      stack.push([i0, imax], [imax, i1]);
    }
  }
  return pts.filter((_, i) => keep[i]);
}

/** The accent laid over the paper at strength `k`, as the one colour it makes: a wash that needs no paper under it. */
function washOf(accent: string, k: number): string {
  const a = /^#([0-9a-f]{6})$/i.exec(accent);
  const p = /^#([0-9a-f]{6})$/i.exec(PAPER);
  if (!a || !p) return accent;
  const A = parseInt(a[1], 16);
  const B = parseInt(p[1], 16);
  let hex = '#';
  for (const s of [16, 8, 0]) hex += Math.round(((B >> s) & 255) + (((A >> s) & 255) - ((B >> s) & 255)) * k).toString(16).padStart(2, '0');
  return hex;
}

/* ───────────── the scroll ───────────── */

interface Ribbon {
  path: Pt[];
  width: number;
  /** Where it turns over, as places along its path: 2 is its third point, 2.5 halfway on to the fourth. */
  flips: number[];
  /** How long a turn takes, in units. */
  turn?: number;
  back?: boolean;
  /** It grows from nothing over this length at its start. */
  grow?: number;
  /** From this share of its length on, it narrows to this share of its width at the end. */
  taper?: [number, number];
}

/** The two washes of the scroll: its face, and its back, a little deeper. */
interface Wash {
  front: string;
  back: string;
}

/**
 * A banderole: a long ribbon of paper drawn the old way, its face washed and bare, its back hatched
 * along its length where it shows. `keep` draws only part of it (by place and direction), so a ribbon
 * can pass behind one thing and in front of another; `asBack` shows that part's back.
 */
function ribbon(rb: Ribbon, wash: Wash, keep: (p: Pt, d: Pt) => boolean = () => true, asBack = false): string {
  const STEPS = 10;
  const dense = spline(rb.path, STEPS);
  const cum = [0];
  for (let i = 1; i < dense.length; i++) cum.push(cum[i - 1] + Math.hypot(dense[i].x - dense[i - 1].x, dense[i].y - dense[i - 1].y));
  const total = cum[cum.length - 1];
  const at = (k: number) => {
    const f = Math.min(dense.length - 1, Math.max(0, k * STEPS));
    const i = Math.floor(f);
    return cum[i] + (cum[Math.min(cum.length - 1, i + 1)] - cum[i]) * (f - i);
  };
  const flips = rb.flips.map(at);
  const n = Math.max(8, Math.round(total / 0.6));
  const P = resample(dense, n);
  const turn = rb.turn ?? 5;
  const half: number[] = [];
  const full: number[] = [];
  const N: Pt[] = [];
  const D: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const a = P[Math.max(0, i - 1)];
    const b = P[Math.min(n - 1, i + 1)];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    D.push(pt(dx / len, dy / len));
    N.push(pt(-dy / len, dx / len));
    const s = (total * i) / (n - 1);
    let phase = rb.back ? Math.PI : 0;
    for (const f of flips) phase += Math.PI * smooth(f - turn / 2, f + turn / 2, s);
    // A slow lean of the paper toward and away from the eye, so it never reads as a tube.
    const lean = 0.83 + 0.17 * Math.cos(s / 10 + rb.width);
    const grow = rb.grow ? 0.1 + 0.9 * smooth(0, rb.grow, s) : 1;
    const narrow = rb.taper ? 1 - (1 - rb.taper[1]) * Math.max(0, (s / total - rb.taper[0]) / (1 - rb.taper[0])) : 1;
    full.push((rb.width / 2) * grow * lean * narrow);
    half.push((rb.width / 2) * grow * lean * narrow * Math.cos(phase));
  }
  // Runs of one face, split where it turns over (at the exact crossing) and where it is not kept.
  type Run = { p: Pt[]; n: Pt[]; h: number[]; f: number[] };
  const runs: Run[] = [];
  let cur: Run | null = null;
  for (let i = 0; i < n; i++) {
    if (!keep(P[i], D[i])) { if (cur) runs.push(cur); cur = null; continue; }
    if (cur && i > 0 && half[i - 1] !== 0 && Math.sign(half[i]) !== Math.sign(half[i - 1])) {
      const t = half[i - 1] / (half[i - 1] - half[i]);
      const zp = pt(P[i - 1].x + (P[i].x - P[i - 1].x) * t, P[i - 1].y + (P[i].y - P[i - 1].y) * t);
      cur.p.push(zp); cur.n.push(N[i]); cur.h.push(0); cur.f.push(full[i]);
      runs.push(cur);
      cur = { p: [zp], n: [N[i]], h: [0], f: [full[i]] };
    }
    if (!cur) cur = { p: [], n: [], h: [], f: [] };
    cur.p.push(P[i]); cur.n.push(N[i]); cur.h.push(half[i]); cur.f.push(full[i]);
  }
  if (cur) runs.push(cur);
  // Each run is one shape, washed and outlined, in the order the scroll goes; its back's hatching,
  // along its length, comes after.
  const TOL = 0.07;
  let body = '';
  let shade = '';
  let ruled = '';
  let edgeLo = '';
  const along = (A: Pt[], B: Pt[], u: number, ok: (i: number) => boolean) => {
    let d = '';
    let run: Pt[] = [];
    const flush = () => { if (run.length > 1) d += poly1(simplify(run, TOL)); run = []; };
    for (let i = 0; i < A.length; i++) {
      if (!ok(i)) { flush(); continue; }
      run.push(pt(B[i].x + (A[i].x - B[i].x) * u, B[i].y + (A[i].y - B[i].y) * u));
    }
    flush();
    return d;
  };
  for (const run of runs) {
    if (run.p.length < 2) continue;
    const A = run.p.map((p, i) => pt(p.x + run.n[i].x * run.h[i], p.y + run.n[i].y * run.h[i]));
    const B = run.p.map((p, i) => pt(p.x - run.n[i].x * run.h[i], p.y - run.n[i].y * run.h[i]));
    const isBack = asBack || run.h.reduce((a, b) => a + b, 0) < 0;
    body += `<path d="${poly1(simplify(A, TOL))}${poly1(simplify([...B].reverse(), TOL)).replace(/^M/, 'L')}Z"${isBack ? ` fill="${wash.back}"` : ''}/>`;
    // The lower edge is cut a little heavier; the back's hatching runs along it.
    const aLow = A.reduce((s, p) => s + p.y, 0) > B.reduce((s, p) => s + p.y, 0);
    const lo = aLow ? A : B;
    const hi = aLow ? B : A;
    const k = (i: number) => Math.abs(run.h[i]) / (run.f[i] || 1);
    if (isBack) for (const u of [0.25, 0.5, 0.75]) shade += along(hi, lo, u, (i) => asBack || k(i) > 0.3);
    // Its face is ruled for writing, two lines, and nothing is written on them.
    else for (const u of [0.3, 0.7]) ruled += along(hi, lo, u, (i) => k(i) > 0.42);
    edgeLo += poly1(simplify(lo, TOL));
  }
  return `<g fill="${wash.front}" stroke="${LAC}" stroke-width="0.42" stroke-linejoin="round">${body}</g>` + lines(shade, 0.26) + lines(ruled, 0.2) + lines(edgeLo, 0.62);
}

/* ───────────── furniture and small things ───────────── */

/** The wing chair's back and wing, in outline. */
function chairBack(x: number, seat: number): Pt[] {
  const back: Pt[] = [pt(x + 2, seat + 3), pt(x - 0.5, seat - 10), pt(x - 1.2, seat - 26), pt(x + 1, seat - 32.5), pt(x + 5, seat - 33.6), pt(x + 9.6, seat - 31), pt(x + 12, seat - 25), pt(x + 11.2, seat - 20.4), pt(x + 8.4, seat - 18.2), pt(x + 7, seat - 10), pt(x + 7, seat)];
  return spline([...back, back[0]], 3);
}

/** A wing chair seen from the side, facing right, its back at `x`. Upholstery hatched and buttoned. */
function wingChair(x: number, seat: number, r: Rand): string {
  const outline = chairBack(x, seat);
  const inside = inPoly(outline);
  let out = `<path d="${poly1(outline)}Z" fill="${PAPER}"/>`;
  out += toneLines([x - 3, seat - 35, 17, 40], 90, 0.9, (px, py) => (inside(px, py) ? 0.4 + 0.3 * smooth(seat - 30, seat, py) + 0.15 * smooth(x + 3, x + 11, px) : 0), { r: sub(r) });
  let tufts = '';
  for (let j = 0; j < 5; j++) for (let i = 0; i < 2; i++) {
    const bx = x + 1.4 + i * 3.4 + (j % 2) * 1.7;
    const by = seat - 28 + j * 5;
    if (inside(bx, by) && inside(bx + 1, by) && inside(bx - 1, by)) tufts += `M${n1(bx)} ${n1(by)}h0.01`;
  }
  out += dots(tufts, 0.95, PAPER);
  out += lines(`${poly1(outline)}Z`, 0.8);
  const skirt = [pt(x + 1, seat - 0.8), pt(x + 22.6, seat - 0.8), pt(x + 23.8, seat + 1.4), pt(x + 23.2, seat + 9.6), pt(x + 1.2, seat + 9.6)];
  const inSkirt = inPoly(skirt);
  out += `<path d="${poly1(skirt)}Z" fill="${PAPER}"/>`;
  out += toneLines([x, seat - 1, 25, 11], 90, 0.85, (px, py) => (inSkirt(px, py) ? 0.34 + 0.44 * smooth(seat + 2, seat + 9.6, py) : 0), { r: sub(r) });
  out += lines(`M${n1(x + 1.2)} ${n1(seat + 2.2)}H${n1(x + 23.6)}${poly1([...skirt, skirt[0]])}`, 0.6);
  const foot = (fx: number) => poly1(spline([pt(fx - 1.2, seat + 9.4), pt(fx - 1.8, seat + 12), pt(fx, seat + 14.6), pt(fx + 1.8, seat + 12), pt(fx + 1.2, seat + 9.4)], 2)) + 'Z';
  out += solid(foot(x + 3.6) + foot(x + 20.6));
  return out;
}

/** A balloon-back chair seen from the side, facing left: its back on the right. */
function sideChair(x: number, seat: number, r: Rand): string {
  let d = '';
  d += pen([pt(x + 7, seat - 0.4), pt(x + 8.6, seat - 10), pt(x + 10.2, seat - 19.4)], 1.5, { profile: (t) => 0.8 + t * 0.3, min: 0.7, r, steps: 3 });
  d += poly1(spline([pt(x + 10.2, seat - 23), pt(x + 11.6, seat - 21), pt(x + 11, seat - 18), pt(x + 9.4, seat - 18.6), pt(x + 9.2, seat - 21.6)], 2)) + 'Z';
  return solid(d) + rule([pt(x - 11.2, seat), pt(x + 8.2, seat)], 1.5) + rule([pt(x - 10.2, seat + 0.6), pt(x - 11, ROOM_F)], 1.05) + rule([pt(x + 7, seat + 0.6), pt(x + 8.4, ROOM_F)], 1.05) + rule([pt(x - 10.4, seat + 8.6), pt(x + 7.6, seat + 8.6)], 0.55);
}

/** A posed figure's head, in the same frame `posed` draws it in: for closing an eye or opening a mouth. */
function headFrame(head: Pt, h: number, face: 1 | -1, lean: number) {
  const hr = h * 0.052;
  const a = (lean * 0.5 * face * Math.PI) / 180;
  return (px: number, py: number) => {
    const ox = px * hr * face;
    const oy = py * hr;
    return pt(head.x + ox * Math.cos(a) - oy * Math.sin(a), head.y + ox * Math.sin(a) + oy * Math.cos(a));
  };
}

/** Close a posed figure's eye: paper over the dot, and a lid drawn down. */
function shut(head: Pt, h: number, face: 1 | -1, lean: number): string {
  const H = headFrame(head, h, face, lean);
  const eye = H(0.48, -0.12);
  const lid = curve([H(0.16, -0.2), H(0.46, 0.02), H(0.8, -0.16)]);
  return `<circle cx="${n2(eye.x)}" cy="${n2(eye.y)}" r="${n2(h * 0.052 * 0.12 + 0.25)}" fill="${PAPER}"/>${lines(lid, Math.max(0.24, h * 0.0085))}`;
}

/** A nightcap, for a guest who knew what the evening would be: over the crown, the point flopped down behind, a tassel. */
function nightcap(head: Pt, h: number, face: 1 | -1, lean: number, r: Rand): string {
  const H = headFrame(head, h, face, lean);
  const cap = [H(0.86, -0.42), H(0.62, -1.28), H(-0.25, -1.66), H(-1.4, -1.5), H(-2.3, -0.9), H(-2.85, 0.3), H(-2.95, 1.9), H(-2.55, 2.7), H(-2.3, 1.2), H(-1.9, 0.1), H(-1.0, -0.12), H(-0.2, -0.55)];
  const outline = spline([...cap, cap[0]], 3);
  const inCap = inPoly(outline);
  const xs = outline.map((p) => p.x);
  const ys = outline.map((p) => p.y);
  let out = `<path d="${poly1(outline)}Z" fill="${PAPER}"/>`;
  out += toneLines([Math.min(...xs) - 1, Math.min(...ys) - 1, Math.max(...xs) - Math.min(...xs) + 2, Math.max(...ys) - Math.min(...ys) + 2], 20, 0.62, (x, y) => (inCap(x, y) ? 0.12 + 0.5 * smooth(head.y - h * 0.05, head.y + h * 0.05, y) : 0), { r: sub(r) });
  out += lines(curve([H(0.84, -0.62), H(0.1, -0.86), H(-0.95, -0.42)]), 0.3);
  out += lines(`${poly1(outline)}Z`, 0.5);
  const tip = H(-2.7, 2.75);
  out += `<circle cx="${n2(tip.x)}" cy="${n2(tip.y + 0.4)}" r="${n2(h * 0.018)}" fill="${LAC}"/>`;
  return out;
}

/** A tuft of grass: a few blades, each a thin curved wedge. */
function tuft(x: number, y: number, size: number, r: Rand): string {
  let d = '';
  const n = 3 + Math.floor(r() * 3);
  for (let i = 0; i < n; i++) {
    const a = ((-90 + (i - (n - 1) / 2) * (18 + r() * 10)) * Math.PI) / 180;
    const len = size * (0.6 + r() * 0.5);
    const tx = x + Math.cos(a) * len;
    const ty = y + Math.sin(a) * len;
    const w = size * 0.07;
    const bx = x + jit(r) * 0.4;
    const mx = (bx + tx) / 2 + jit(r) * 0.3;
    const my = (y + ty) / 2;
    d += `M${n1(bx - w)} ${n1(y)}Q${n1(mx - w * 0.5)} ${n1(my)} ${n1(tx)} ${n1(ty)}Q${n1(mx + w * 0.5)} ${n1(my)} ${n1(bx + w)} ${n1(y)}Z`;
  }
  return d;
}

/** A bat asleep, hung by its feet from a beam: wings folded round it like a shut umbrella. */
function bat(x: number, y: number, s: number): string {
  const body = [pt(x, y + 0.5 * s), pt(x + 1.0 * s, y + 1.3 * s), pt(x + 1.2 * s, y + 3 * s), pt(x + 0.55 * s, y + 4.5 * s), pt(x, y + 4.9 * s), pt(x - 0.55 * s, y + 4.5 * s), pt(x - 1.2 * s, y + 3 * s), pt(x - 1.0 * s, y + 1.3 * s)];
  let d = poly1(spline([...body, body[0]], 2)) + 'Z';
  d += poly1([pt(x - 0.5 * s, y + 4.6 * s), pt(x - 0.7 * s, y + 5.6 * s), pt(x - 0.1 * s, y + 4.8 * s)]) + 'Z' + poly1([pt(x + 0.5 * s, y + 4.6 * s), pt(x + 0.7 * s, y + 5.6 * s), pt(x + 0.1 * s, y + 4.8 * s)]) + 'Z';
  const feet = `M${n1(x - 0.35 * s)} ${n1(y + 0.6 * s)}L${n1(x - 0.45 * s)} ${n1(y)}M${n1(x + 0.35 * s)} ${n1(y + 0.6 * s)}L${n1(x + 0.4 * s)} ${n1(y)}`;
  const fold = curve([pt(x - 0.3 * s, y + 1.4 * s), pt(x + 0.15 * s, y + 2.8 * s), pt(x - 0.1 * s, y + 4.1 * s)]) + curve([pt(x + 0.5 * s, y + 1.6 * s), pt(x + 0.75 * s, y + 3 * s)]);
  return `<path d="${d}" fill="${LAC}" stroke="${PAPER}" stroke-width="0.4" paint-order="stroke"/>` + lines(feet, 0.32) + lines(fold, 0.2, PAPER, ' opacity="0.85"');
}

/** A stack of one book, many times: the same binding, the same bands. */
function books(x: number, y: number, w: number, count: number, r: Rand): string {
  let ink = '';
  let bands = '';
  let yy = y;
  for (let i = 0; i < count; i++) {
    const h = 2;
    const bx = x + jit(r) * 0.35;
    // A spine, face on: dark calf, a band at head and tail, a label between.
    ink += `M${n1(bx)} ${n1(yy)}H${n1(bx + w)}V${n1(yy - h)}H${n1(bx)}Z`;
    bands += `M${n1(bx + 1)} ${n1(yy - 0.4)}V${n1(yy - h + 0.4)}M${n1(bx + w - 1)} ${n1(yy - 0.4)}V${n1(yy - h + 0.4)}M${n1(bx + w * 0.4)} ${n1(yy - h / 2)}H${n1(bx + w * 0.6)}`;
    yy -= h + 0.3;
  }
  return solid(ink) + lines(bands, 0.34, PAPER);
}

/* ───────────── the plate ───────────── */

export const plate: PlateDef | null = {
  accent: 'oxblood',
  draftNote: 'It was mostly about my own work.',
  note: { x: IMG.x + 2, y: IMG_B + 14, rotate: -0.8 },
  over() {
    // A pencil arrow from the margin note up to what was said, added afterward.
    const a = pt(IMG.x + 92, IMG_B + 10);
    const b = pt(102.6, 188.6);
    const head = `M${n2(b.x - 2.5)} ${n2(b.y + 2.1)}L${n2(b.x)} ${n2(b.y)}L${n2(b.x + 1.4)} ${n2(b.y + 2.9)}`;
    return `<g opacity="0.8">${lines(curve([a, pt(113, 221), pt(110.4, 202), b]) + head, 0.5, '#5a3d26')}</g>`;
  },
  draw(r: Rand, accent: string) {
    let out = '';
    const oL = bellSide(OUTER, -1);
    const oR = bellSide(OUTER, 1);
    const iL = bellSide(INNER, -1);
    const iR = bellSide(INNER, 1);
    const bellOutline = [...[...oL].reverse(), ...oR];
    const interior = [...iR, ...[...iL].reverse()];

    // ── Outside: an evening sky, pale to the horizon, and the moon; behind the tower only where
    // the tower is not.
    const inTowerSky = (x: number, y: number) => inLeftWall(x, y) || inRightWall(x, y) || (x > IN_L && x < IN_R && y > parapetTop(x) - 1.2);
    const skyTone = (x: number, y: number) => {
      if (inTowerSky(x, y)) return 0;
      const dm = Math.hypot(x - MOON.x, y - MOON.y);
      return (0.07 + 0.3 * (1 - smooth(IMG.y, 150, y)) ** 1.3) * smooth(6, 8.6, dm);
    };
    out += toneRows(rowsBetween(IMG.y + 0.6, HORIZON - 1, 1.35, 2.2, sub(r)), IMG.x - 1, IMG_R + 1, skyTone, { r: sub(r), step: 1.0, min: 0.13 });
    // The moon's limb cut as one swelling stroke, and its terminator.
    const limb: Pt[] = [];
    for (const side of [1, -1]) for (let i = 0; i <= 10; i++) {
      const t = side > 0 ? i / 10 : 1 - i / 10;
      const a = ((100 + 185 * t) * Math.PI) / 180;
      const rr = 4.2 + side * (0.75 * Math.sin(Math.PI * t) + 0.03);
      limb.push(pt(MOON.x + Math.cos(a) * rr, MOON.y + Math.sin(a) * rr));
    }
    out += solid(`${poly1(limb)}Z`);
    out += lines(curve([pt(MOON.x - 0.4, MOON.y - 4), pt(MOON.x + 1.7, MOON.y), pt(MOON.x - 0.4, MOON.y + 4)]), 0.3);
    let halos = '';
    let stars = '';
    const sr = sub(r);
    for (const [sx, sy, s] of [[159, 29, 1.2], [181, 72, 0.9], [156, 95, 0.8], [177, 121, 1.0], [18, 66, 0.8]] as const) {
      halos += `<circle cx="${sx}" cy="${sy}" r="${s + 0.8}"/>`;
      stars += `${poly1([0, 1, 2, 3, 4, 5, 6, 7].map((k) => {
        const a = ((k * 45 - 90 + jit(sr) * 6) * Math.PI) / 180;
        const len = k % 2 ? s * 0.17 : s * (k % 4 ? 0.6 : 1.05) * (0.9 + sr() * 0.2);
        return pt(sx + Math.cos(a) * len, sy + Math.sin(a) * len);
      }))}Z`;
    }
    out += `<g fill="${PAPER}">${halos}</g>` + solid(stars);

    // The far country on either side: a low line of hills, fields, a pair of yews.
    out += toneRows(rowsBetween(HORIZON - 4, GROUND - 0.5, 1.1, 2.0, sub(r)), IMG.x - 1, IMG_R + 1, (x, y) => {
      if (inTowerSky(x, y)) return 0;
      const top = x > 140 ? HORIZON - 1 - 3.5 * Math.sin(((x - 146) / 32) * Math.PI) ** 2 : HORIZON - 2.6;
      return y < top ? 0 : 0.14 + 0.24 * smooth(HORIZON, GROUND, y);
    }, { r: sub(r), step: 1.2, min: 0.13 });
    out += lines(curve([pt(146, HORIZON - 1), pt(156, HORIZON - 4.5), pt(168, HORIZON - 2.6), pt(178, HORIZON - 5), pt(IMG_R + 2, HORIZON - 3)]) + curve([pt(IMG.x - 2, HORIZON - 2.4), pt(18, HORIZON - 4), pt(24, HORIZON - 2.8)]), 0.55);
    out += cypress(166, GROUND - 0.5, 50, sub(r), 8.6) + cypress(178.5, GROUND - 0.5, 33, sub(r), 6.2);
    let grass = '';
    const gr = sub(r);
    for (const [gx, s] of [[152, 3.4], [159.5, 2.6], [173, 3], [184, 2.8], [17, 2.6]] as const) grass += tuft(gx, GROUND - 0.2, s, gr);
    out += solid(grass);

    // ── The earth, cut through: hatched the other way from the masonry, with stones in it.
    const underFloor = (x: number, y: number) => x > IN_L && x < IN_R && y < ROOM_F + 4.4;
    out += toneLines([IMG.x - 1, GROUND, IMG.w + 2, IMG_B - GROUND + 1], 135, 1.25, (x, y) => (inLeftWall(x, y) || inRightWall(x, y) || underFloor(x, y) ? 0 : 0.4), { r: sub(r), wave: 0 });
    let pebbles = '';
    const pr = sub(r);
    for (let i = 0; i < 20; i++) {
      const px = IMG.x + 2 + pr() * (IMG.w - 4);
      const py = GROUND + 3.5 + pr() * 12;
      const rx = 0.55 + pr() * 1.1;
      if (inLeftWall(px, py) || inRightWall(px, py) || underFloor(px, py + rx)) continue;
      pebbles += poly1(circlePts(px, py, rx, jit(pr) * 40, 360, 6).map((p) => pt(p.x + jit(pr) * 0.3, py + (p.y - py) * 0.75))) + 'Z';
    }
    out += `<path d="${pebbles}" fill="${PAPER}" stroke="${LAC}" stroke-width="0.32"/>`;
    out += rule([pt(IMG.x - 1, GROUND), pt(IMG_R + 1, GROUND)], 0.85);

    // ── The back walls of the three stages, beyond the cut: coursed stone above, shaded along its
    // courses as an engraver shades a wall in elevation, the joints left in paper; plaster and
    // panelling in the parlour, where the lamp is. The belfry is palest behind the bell.
    // Each stone is shaded as one, so its lines run whole from joint to joint. Nothing is cut where
    // the bell, the frame, the lancets, the stair or the books will cover it.
    const bellGlow = (x: number, y: number) => Math.hypot((x - BELL.x) / (BELL.r + 13), (y - (BELL.top + BELL.lip) / 2) / (BH / 2 + 11));
    const inBellShape = inPoly(bellOutline);
    const coveredUp = (x: number, y: number) =>
      y < BEAM_B + 0.2 || inBellShape(x, y) || (y < BELL.top + 0.4 && Math.abs(x - BELL.x) < 13.4) ||
      (y > 69.8 && y < 93 && (Math.abs(x - 48.5) < 4.6 || Math.abs(x - 121.5) < 4.6)) ||
      (x > 36.5 && x < 39.3) || (x > 130.7 && x < 133.5);
    const belfryWall = (x: number, y: number) => {
      if (coveredUp(x, y)) return 0;
      const st = stone(x, y, ROOF_B + 0.6, 5.4, 15, 3);
      if (st.joint < 0.55) return 0;
      const glow = smooth(0.6, 1.2, bellGlow(st.cx, y));
      return (0.08 + 0.3 * glow + 0.16 * (1 - smooth(ROOF_B, ROOF_B + 14, y)) + 0.12 * smooth(86, BELFRY_F, y)) * (0.75 + 0.5 * st.v);
    };
    out += toneRows(rowsBetween(ROOF_B + 0.5, BELFRY_F - 0.3, 1.32, 1.32), IN_L, IN_R, belfryWall, { r: sub(r), step: 1.1, wave: 0 });
    const saw: Pt[] = [pt(STAIR.x0 + 0.5, STAIR.y0)];
    for (let i = 0; i < STAIR.n; i++) {
      const x = STAIR.x0 - i * TREAD;
      const y = STAIR.y0 - (i + 1) * RISE;
      saw.push(pt(x, STAIR.y0 - i * RISE), pt(x, y), pt(x - TREAD, y));
    }
    const soffit = (x: number) => nosing(x) + 7.6;
    const sideFace = [...saw, pt(STAIR.x1, soffit(STAIR.x1)), pt(STAIR.x0 + 4.4, STAIR.y0)];
    const inSide = inPoly(sideFace);
    const coveredMid = (x: number, y: number) =>
      inSide(x, y) || (y > 122.8 && x > 36.2 && x < 42.6) || (y > 127.4 && x > 45 && x < 51.4) || (y > 132 && x > 53.8 && x < 60.2);
    const midWall = (x: number, y: number) => {
      if (coveredMid(x, y)) return 0;
      const st = stone(x, y, BELFRY_B + 0.6, 5.4, 15, 5);
      if (st.joint < 0.55) return 0;
      const under = y > nosing(st.cx) + 6 ? 0.22 : 0; // under the stair it is darker
      return (0.3 + under + 0.12 * (1 - smooth(BELFRY_B, BELFRY_B + 10, y))) * (0.75 + 0.5 * st.v);
    };
    out += toneRows(rowsBetween(BELFRY_B + 0.5, MID_F - 0.3, 1.32, 1.32), IN_L, IN_R, midWall, { r: sub(r), step: 1.1, wave: 0 });
    const inChairBack = inPoly(chairBack(33.4, 187.2));
    const plaster = (x: number, y: number) => {
      if (y > DADO || inChairBack(x, y) || (x > 60.2 && x < 74.2 && y > 147.8 && y < 161.8)) return 0;
      const d = Math.hypot(x - LAMP.x, (y - LAMP.y) * 1.15);
      return (0.08 + 0.42 * smooth(8, 104, d) + 0.12 * (1 - smooth(MID_B, MID_B + 9, y))) * smooth(6, 12, d);
    };
    out += toneLines([IN_L, MID_B, IN_R - IN_L, DADO - MID_B], 90, 1.4, plaster, { r: sub(r), wave: 0.08, step: 1.1 });
    // The panelling: oak, ruled level; each panel sunk, cut heavier along its top and its lamp side.
    out += toneRows(rowsBetween(DADO + 2.2, ROOM_F - 0.5, 1.2, 1.2), IN_L, IN_R, () => 0.3, { r: sub(r), step: 4, wave: 0 });
    let panelLines = `M${IN_L} ${DADO + 1.6}H${IN_R}M${IN_L} ${ROOM_F - 3}H${IN_R}`;
    let panelShade = '';
    for (let k = 0; k < 8; k++) {
      const px = IN_L + k * 13.25;
      panelLines += `M${n1(px + 2.2)} ${n1(DADO + 3.4)}H${n1(px + 11)}V${n1(ROOM_F - 5)}H${n1(px + 2.2)}Z`;
      panelShade += `M${n1(px + 2.5)} ${n1(ROOM_F - 5.3)}V${n1(DADO + 3.7)}H${n1(px + 10.7)}`;
    }
    out += lines(panelLines, 0.32) + lines(panelShade, 0.75);
    out += rule([pt(IN_L, DADO), pt(IN_R, DADO)], 1.0);

    // ── The far parapet above the roof, and the roof and floors in section: boards on top, the
    // joists cut through beneath them.
    out += toneRows(rowsBetween(28.4, LEAD - 0.4, 1.15, 1.15), IN_L, IN_R, (x, y) => {
      if (y < parapetTop(x) + 0.6) return 0;
      const st = stone(x, y, 27.6, 3.4, 9, 9);
      return st.joint < 0.45 ? 0 : 0.26 + 0.12 * st.v;
    }, { r: sub(r), step: 1.1, wave: 0.04 });
    let parapet = '';
    for (const [a, b] of MERLONS) parapet += `M${n1(Math.max(IN_L, a - 0.6))} 27.6H${n1(Math.min(IN_R, b + 0.6))}M${n1(Math.max(IN_L, a))} 27.6V34.4M${n1(Math.min(IN_R, b))} 27.6V34.4`;
    parapet += `M${IN_L} 34.4H${IN_R}`;
    out += lines(parapet, 0.55);
    const floor = (top: number, under: number, gap: [number, number] | null, every = 9.4, jw = 2.8) => {
      const open = (x: number) => !!gap && x > gap[0] && x < gap[1];
      let o = toneRows(rowsBetween(top + 1.5, under - 0.2, 0.8, 0.8), IN_L, IN_R, (x) => (open(x) ? 0 : 0.42), { r: sub(r), step: 1.6, wave: 0 });
      let joists = '';
      for (let x = IN_L + 4; x < IN_R - 3; x += every) {
        if (open(x - 0.5) || open(x + jw + 0.5)) continue;
        joists += `M${n1(x)} ${n1(top + 1.25)}h${jw}V${n1(under)}h${-jw}Z`;
      }
      if (gap) for (const gx of [gap[0] - 3, gap[1]]) joists += `M${n1(gx)} ${n1(top + 1.25)}h3V${n1(under)}h-3Z`;
      o += solid(joists);
      const spans: [number, number][] = gap ? [[IN_L, gap[0]], [gap[1], IN_R]] : [[IN_L, IN_R]];
      o += lines(spans.map(([a, b]) => `M${n1(a)} ${n1(top + 0.6)}H${n1(b)}`).join(''), 1.25);
      o += lines(spans.map(([a, b]) => `M${n1(a)} ${under}H${n1(b)}`).join(''), 0.3);
      return o;
    };
    out += floor(LEAD, ROOF_B, null, 6.2, 1.8);
    out += lines(curve([pt(IN_L, LEAD - 0.2), pt(CX, LEAD - 1.1), pt(IN_R, LEAD - 0.2)]), 0.5);
    out += floor(BELFRY_F, BELFRY_B, WELL);
    out += floor(MID_F, MID_B, HATCH);
    // The parlour is flagged, on the earth: slabs in section, their joints left open.
    const joints: number[] = [];
    for (let x = IN_L + 3.5; x < IN_R; x += 8.5 + cell(joints.length, 3, 11) * 7) joints.push(x);
    const fy0 = ROOM_F + 1.2;
    const fy1 = ROOM_F + 4.4;
    let flags = '';
    for (let x = IN_L - 3.4; x < IN_R; x += 1.36) flags += `M${n1(x)} ${n1(fy0)}l3.2 3.2`;
    out += `<clipPath id="§gs-flags"><path d="M${IN_L} ${n1(fy0)}H${IN_R}V${n1(fy1)}H${IN_L}Z"/></clipPath><g clip-path="url(#§gs-flags)">${lines(flags, 0.5)}</g>`;
    out += lines(joints.map((j) => `M${n1(j)} ${n1(fy0)}V${n1(fy1)}`).join(''), 0.7, PAPER);
    out += rule([pt(IN_L, ROOM_F + 0.6), pt(IN_R, ROOM_F + 0.6)], 1.25) + rule([pt(IN_L, fy1), pt(IN_R, fy1)], 0.5);

    // ── The walls themselves, cut: close hatching, the courses of stone left in paper.
    // The section's hatching is ruled, as an architect rules it, and trimmed to the walls.
    let hatch = '';
    const hr = sub(r);
    for (let c = 26 - 20; c < IMG_B + 1; c += 1.36 * (0.95 + hr() * 0.1)) hatch += `M17 ${n1(c)}l19 19`;
    for (let c = 33 - 20; c < IMG_B + 1; c += 1.36 * (0.95 + hr() * 0.1)) hatch += `M134 ${n1(c)}l19 19`;
    let courses = '';
    for (let y = 27.6 + 5.2; y < IMG_B; y += 5.2) courses += `M16 ${n1(y)}H38M132 ${n1(y)}H154`;
    out += `<clipPath id="§gs-walls"><path d="${poly1(LEFT_WALL)}Z${poly1(RIGHT_WALL)}Z"/></clipPath><g clip-path="url(#§gs-walls)">${lines(hatch, 0.56)}${lines(courses, 0.6, PAPER)}</g>`;
    out += lines(`${poly1(LEFT_WALL)}Z${poly1(RIGHT_WALL)}Z`, 0.95);
    out += solid(`M25.2 26.4H32.8V27.8H25.2ZM137.2 33.2H144.8V34.6H137.2Z`);

    // ── The belfry. Louvred lancets in the far wall.
    const lancet = (x0: number, x1: number, top: number, sill: number) => {
      const mid = (x0 + x1) / 2;
      const spring = top + (x1 - x0) * 0.55;
      const arch = [pt(x0, sill), pt(x0, spring), ...spline([pt(x0, spring), pt(x0 + (x1 - x0) * 0.16, top + (spring - top) * 0.3), pt(mid, top)], 3).slice(1), ...spline([pt(mid, top), pt(x1 - (x1 - x0) * 0.16, top + (spring - top) * 0.3), pt(x1, spring)], 3).slice(1), pt(x1, sill)];
      let o = `<path d="${poly1(arch)}Z" fill="${PAPER}"/>`;
      const inArch = inPoly(arch);
      o += toneRows(rowsBetween(top + 1, spring + 1, 1.1, 1.1), x0, x1, (x, y) => (inArch(x, y) ? 0.2 : 0), { r: sub(r), step: 0.8 });
      let slats = '';
      for (let y = spring + 1.6; y < sill - 1; y += 2.7) slats += `M${n1(x0)} ${n1(y)}L${n1(x1)} ${n1(y - 0.5)}V${n1(y + 1.1)}L${n1(x0)} ${n1(y + 1.6)}Z`;
      o += solid(slats);
      o += lines(`${poly1(arch)}`, 0.8);
      return o;
    };
    out += lancet(43.5, 53.5, 64, 93) + lancet(116.5, 126.5, 64, 93);

    // The bell frame: a great beam across, posts by the walls, knee braces.
    out += `<path d="M${IN_L} ${BEAM_T}H${IN_R}V${BEAM_B}H${IN_L}Z" fill="${PAPER}"/>`;
    out += toneRows(rowsBetween(BEAM_T + 0.6, BEAM_B - 0.3, 0.75, 0.75), IN_L, IN_R, (_x, y) => 0.36 + 0.42 * smooth(BEAM_T, BEAM_B, y), { r: sub(r), step: 1.4 });
    let frame = `M${IN_L} ${BEAM_T}H${IN_R}`;
    let heavy = `M${IN_L} ${BEAM_B}H${IN_R}`;
    for (const px of [36.2, 130.4]) {
      out += `<path d="M${px} ${BEAM_B}h3.4V${BELFRY_F}h-3.4Z" fill="${PAPER}"/>` + toneLines([px - 0.5, BEAM_B, 4.4, BELFRY_F - BEAM_B], 90, 0.8, (x) => (x > px && x < px + 3.4 ? 0.35 + 0.5 * smooth(px, px + 3.4, x) : 0), { r: sub(r), wave: 0 });
      frame += `M${px} ${BEAM_B}h3.4V${BELFRY_F}h-3.4Z`;
      const dir = px < CX ? 1 : -1;
      const foot = pt(px + (dir > 0 ? 3.4 : 0), BEAM_B + 10);
      heavy += `M${n1(foot.x)} ${n1(foot.y)}L${n1(foot.x + dir * 9)} ${BEAM_B}`;
    }
    out += lines(frame, 0.75) + lines(heavy, 1.0) + lines(heavy.replace(`M${IN_L} ${BEAM_B}H${IN_R}`, ''), 2.0);
    // The headstock under the beam, strapped to it and to the bell's crown.
    const stock = [pt(BELL.x - 14.5, BEAM_B), pt(BELL.x + 14.5, BEAM_B), pt(BELL.x + 13, BELL.top - 0.3), pt(BELL.x - 13, BELL.top - 0.3)];
    const inStock = inPoly(stock);
    out += `<path d="${poly1(stock)}Z" fill="${PAPER}"/>`;
    out += toneRows(rowsBetween(BEAM_B + 0.5, BELL.top - 0.6, 0.7, 0.7), BELL.x - 15, BELL.x + 15, (x, y) => (inStock(x, y) ? 0.5 + 0.3 * smooth(BEAM_B, BELL.top, y) : 0), { r: sub(r), step: 1 });
    out += lines(`${poly1(stock)}Z`, 0.8);
    out += lines(`M${BELL.x - 9} ${BEAM_T - 0.6}L${n1(BELL.x - 8.7)} ${BELL.top + 1.6}M${BELL.x + 9} ${BEAM_T - 0.6}L${n1(BELL.x + 8.7)} ${BELL.top + 1.6}`, 1.2);

    // Bats, asleep under the beam: nothing has disturbed them for some time.
    out += bat(50.5, BEAM_B + 0.2, 1.2) + bat(55.2, BEAM_B + 0.2, 1.05) + bat(115.4, BEAM_B + 0.2, 1.15);

    // ── The bell, cut through. Paper behind it, and a hair of paper round it to part it from the wall.
    out += `<path d="${poly1(bellOutline)}Z" fill="${PAPER}" stroke="${PAPER}" stroke-width="2"/>`;
    const inInterior = inPoly(interior);
    out += toneRows(rowsBetween(BELL.top + 2.6, BELL.lip - 0.4, 0.95, 1.3), BELL.x - BELL.r, BELL.x + BELL.r, (x, y) => {
      if (!inInterior(x, y)) return 0;
      const t = (y - BELL.top) / BH;
      return 0.5 * (1 - smooth(0.08, 0.42, t)) + 0.16 * smooth(0.55, 1, Math.abs(x - BELL.x) / (BELL.r * 0.85)) * (1 - smooth(0.55, 0.95, t));
    }, { r: sub(r), step: 0.9 });
    // Its sound, drawn as a diagram: rings about the clapper, every one of them stopping at the lip.
    let rings = '';
    for (let k = 1; k <= 9; k++) rings += `<circle cx="${BALL.x}" cy="${n2(BALL.y)}" r="${n2(k * 3.1)}" stroke-width="${k % 2 ? 0.5 : 0.28}"/>`;
    out += `<clipPath id="§gs-bell"><path d="${poly1(interior)}Z"/></clipPath><g clip-path="url(#§gs-bell)" fill="none" stroke="${LAC}">${rings}</g>`;
    // The bronze, solid where it is cut.
    out += solid(`${poly1([...[...oL].reverse(), ...oR, ...[...iR].reverse(), ...iL])}Z`);
    out += lines(poly1(bellOutline), 0.7);
    // The canons on the crown, cut through, a loop with its eye.
    out += `<path d="${poly1(spline([pt(BELL.x - 6.4, BELL.top + 0.4), pt(BELL.x - 5.6, BELL.top - 2.4), pt(BELL.x, BELL.top - 3.8), pt(BELL.x + 5.6, BELL.top - 2.4), pt(BELL.x + 6.4, BELL.top + 0.4)], 3))}ZM${BELL.x - 1.4} ${BELL.top}V${BELL.top - 1.2}A1.4 1.4 0 0 1 ${BELL.x + 1.4} ${BELL.top - 1.2}V${BELL.top}Z" fill="${LAC}" fill-rule="evenodd"/>`;
    // The lip's plane, ruled faintly across the mouth, as far as anything goes.
    out += lines(`M${n1(BELL.x - 0.9 * BELL.r)} ${BELL.lip}H${n1(BELL.x + 0.9 * BELL.r)}`, 0.28, LAC, ' stroke-dasharray="0.5 1.1" opacity="0.8"');
    // The clapper: its shaft, its ball and the flight below, hanging plumb.
    const staple = BELL.top + 0.075 * BH;
    out += lines(`M${BELL.x} ${n1(staple + 0.6)}V${n1(BALL.y - 2.4)}`, 1.05);
    out += `<circle cx="${BELL.x}" cy="${n1(staple + 1.5)}" r="1.15" fill="none" stroke="${LAC}" stroke-width="0.55"/>`;
    out += solid(pen([pt(BELL.x, BALL.y + 2.6), pt(BELL.x, BELL.lip + 2.6)], 1.7, { profile: (t) => 1 - t * 0.35, min: 0.6, straight: true, r }));
    out += `<circle cx="${BELL.x}" cy="${n2(BELL.lip + 2.9)}" r="1.15" fill="${LAC}"/>`;

    // ── The ringing stage: the stair, his books under it, the hatch from the parlour.
    // The books: one book, eighteen times.
    out += books(35.6, MID_F - 0.3, 7.4, 8, sub(r)) + books(44.4, MID_F - 0.3, 7.4, 6, sub(r)) + books(53.2, MID_F - 0.3, 7.4, 4, sub(r));
    // The stair, seen from its open side: treads and risers over a stringer.
    out += `<path d="${poly1(sideFace)}Z" fill="${PAPER}"/>`;
    out += toneLines([STAIR.x1 - 1, STAIR.y1 - 1, STAIR.x0 - STAIR.x1 + 7, STAIR.y0 - STAIR.y1 + 2], -29.9, 0.95, (x, y) => (inSide(x, y) ? 0.36 + 0.3 * smooth(nosing(x), soffit(x), y) : 0), { r: sub(r), wave: 0 });
    out += rule(saw, 0.85) + rule([pt(STAIR.x0 + 4.4, STAIR.y0), pt(STAIR.x1, soffit(STAIR.x1))], 0.9) + rule([pt(STAIR.x0 + 2.2, STAIR.y0 - 1.6), pt(STAIR.x1, soffit(STAIR.x1) - 3.5)], 0.4);
    // The handrail, from its newel up to where it meets the belfry floor and ends in a scroll; a
    // baluster to each tread.
    const railAt = (x: number) => nosing(x) - 9.4;
    const railEnd = 70;
    const newel = STAIR.x0 - 1.6;
    out += rule([pt(newel, railAt(newel)), pt(railEnd, railAt(railEnd))], 1.1) + rule([pt(newel, STAIR.y0), pt(newel, railAt(newel) - 1.6)], 2.0);
    out += solid(`M${n1(newel - 1.6)} ${n1(railAt(newel) - 1.6)}h3.2l-0.4 -1.4h-2.4Z`);
    out += lines(curve([pt(railEnd, railAt(railEnd)), pt(railEnd - 2.2, railAt(railEnd) - 0.6), pt(railEnd - 2.8, railAt(railEnd) + 1.2), pt(railEnd - 1.4, railAt(railEnd) + 1.6)]), 0.8);
    let balusters = '';
    for (let i = 0; i < STAIR.n; i++) {
      const x = STAIR.x0 - (i + 0.5) * TREAD;
      const y = STAIR.y0 - (i + 1) * RISE;
      if (x < railEnd + 1 || x > STAIR.x0 - 3) continue;
      balusters += `M${n1(x)} ${n1(y)}V${n1(railAt(x))}`;
    }
    out += lines(balusters, 0.45);
    // The hatch's lid, thrown back against the wall.
    out += rule([pt(HATCH[1] + 0.2, MID_F), pt(HATCH[1] + 1.4, MID_F - 15)], 1.6);

    // ── The parlour. A lantern on a chain over his chair: the one light in the tower.
    const L = LAMP.x;
    out += lines(`M${L} ${MID_B}V148.6`, 0.45) + `<circle cx="${L}" cy="149.1" r="0.55" fill="none" stroke="${LAC}" stroke-width="0.35"/>`;
    out += `<path d="M${L - 2} 151.2H${L + 2}V156.8H${L - 2}Z" fill="${PAPER}" stroke="${LAC}" stroke-width="0.55"/>`;
    out += solid(`M${n1(L - 0.6)} 149.6H${n1(L + 0.6)}L${n1(L + 2.5)} 151.3H${n1(L - 2.5)}ZM${n1(L - 2.4)} 156.7H${n1(L + 2.4)}L${n1(L + 1.4)} 157.8H${n1(L - 1.4)}Z${poly1(spline([pt(L, 155.4), pt(L - 0.55, 154.5), pt(L, 152.6), pt(L + 0.55, 154.5), pt(L, 155.4)], 2))}Z`);
    out += `<circle cx="${L}" cy="158.3" r="0.45" fill="${LAC}"/>`;

    // His diagram on the wall, framed: the board, with its stones in their places.
    const fr = { x: 61, y: 148.6, s: 12.4 };
    const bc = pt(fr.x + fr.s / 2, fr.y + fr.s / 2);
    out += `<path d="M${fr.x} ${fr.y}h${fr.s}v${fr.s}h${-fr.s}Z" fill="${PAPER}"/>`;
    let board = '';
    for (const s of [4.2, 2.8, 1.4]) board += `M${n1(bc.x - s)} ${n1(bc.y - s)}h${n1(2 * s)}v${n1(2 * s)}h${n1(-2 * s)}Z`;
    board += `M${bc.x} ${bc.y - 4.2}V${bc.y - 1.4}M${bc.x} ${bc.y + 1.4}V${bc.y + 4.2}M${bc.x - 4.2} ${bc.y}H${bc.x - 1.4}M${bc.x + 1.4} ${bc.y}H${bc.x + 4.2}`;
    out += lines(board, 0.26);
    for (const [sx, sy] of [[-4.2, -4.2], [0, -4.2], [4.2, -4.2], [2.8, 0], [-1.4, 1.4]] as const) out += `<circle cx="${n2(bc.x + sx)}" cy="${n2(bc.y + sy)}" r="0.7" fill="${LAC}"/>`;
    out += `<path d="M${fr.x - 1} ${fr.y - 1}h${fr.s + 2}v${fr.s + 2}h${-fr.s - 2}ZM${fr.x} ${fr.y}h${fr.s}v${fr.s}h${-fr.s}Z" fill="${LAC}" fill-rule="evenodd"/>`;

    // ── The company. The chairs first, then the people in them.
    out += wingChair(33.4, 187.2, sub(r));
    out += sideChair(90, 187.4, sub(r)) + sideChair(110.4, 187.4, sub(r));
    const host = { x: 45.6, y: ROOM_F, h: 54, face: 1 as const, lean: 6 };
    const speaker = posed({ ...host, stance: 'sit', hat: 'bald', light: 1, near: [pt(0.11, 0.11), pt(0.15, -0.03)], far: [pt(0.02, 0.17), pt(0.13, 0.2)] }, sub(r));
    out += speaker.markup;
    // A finger raised, as if there were one more thing.
    out += solid(pen([pt(speaker.near.x + 0.2, speaker.near.y - 0.6), pt(speaker.near.x + 0.5, speaker.near.y - 3.2)], 0.7, { profile: (t) => 1 - t * 0.4, min: 0.5, straight: true, r }), PAPER, ` stroke="${LAC}" stroke-width="0.3"`);
    // On his knee, his own book: the same binding as the eighteen upstairs.
    const bk = pt(speaker.far.x - 4.2, 184.6);
    out += `<path d="M${n1(bk.x)} ${n1(bk.y)}l9.4 -0.9l0.3 2.1l-9.4 0.9Z" fill="${LAC}" stroke="${PAPER}" stroke-width="0.35" paint-order="stroke"/>`;
    out += lines(`M${n1(bk.x + 1.3)} ${n1(bk.y + 0.1)}l0.2 1.9M${n1(bk.x + 7.8)} ${n1(bk.y - 0.6)}l0.2 1.9`, 0.3, PAPER);
    const g1 = { x: 90, y: ROOM_F, h: 52, face: -1 as const, lean: -19 };
    const guest1 = posed({ ...g1, stance: 'sit', hat: 'bare', light: -1, near: [pt(0.07, 0.15), pt(0.16, 0.16)], far: [pt(-0.03, 0.17), pt(-0.04, 0.33)] }, sub(r));
    out += guest1.markup + shut(guest1.head, g1.h, g1.face, g1.lean);
    const gape = headFrame(guest1.head, g1.h, g1.face, g1.lean)(0.84, 0.64);
    out += `<ellipse cx="${n2(gape.x)}" cy="${n2(gape.y)}" rx="0.55" ry="0.42" fill="${LAC}"/>`;
    const g2 = { x: 110.4, y: ROOM_F, h: 52, face: -1 as const, lean: 20 };
    const guest2 = posed({ ...g2, stance: 'sit', hat: 'bald', beard: true, light: -1, near: [pt(0.1, 0.12), pt(0.2, 0.19)], far: [pt(0.07, 0.15), pt(0.17, 0.22)] }, sub(r));
    out += guest2.markup + shut(guest2.head, g2.h, g2.face, g2.lean) + nightcap(guest2.head, g2.h, g2.face, g2.lean, sub(r));

    // ── What he said. It leaves his mouth, lies across both guests' knees, runs to the ladder and
    // winds up it, climbs the stair and goes up through the floors into the bell.
    const mouth = headFrame(speaker.head, host.h, host.face, host.lean)(0.98, 0.58);
    const wash: Wash = { front: washOf(accent, 0.5), back: washOf(accent, 0.64) };
    const said: Ribbon = {
      path: [mouth, pt(mouth.x + 3.4, mouth.y - 1.4), pt(mouth.x + 8.6, mouth.y - 1.6), pt(66, mouth.y + 1.4), pt(73, 171), pt(80, 179.4), pt(88, 183.2), pt(96, 184.6), pt(104, 183.4), pt(110.6, 185.2), pt(114.6, 190.6), pt(116.6, 197.2), pt(119.6, 199.6), pt(122.4, 199.6),
        pt(125, 197.8), pt(131, 193.4), pt(136, 188.6), pt(131.5, 184.6), pt(122, 179.4), pt(127, 175), pt(136, 169.6), pt(131.6, 165.4), pt(122, 160.2), pt(125.6, 154.4), pt(127.6, 147.4), pt(126.4, 141), pt(121.6, 137),
        pt(113, nosing(113) - 6.2), pt(103, nosing(103) - 4), pt(93, nosing(93) - 4.4), pt(83, nosing(83) - 6.4), pt(74, nosing(74) - 5.4), pt(66, nosing(66) - 3.8), pt(61.2, 101.6), pt(62.6, 97.4), pt(67.4, 94.8), pt(73.6, 93.2), pt(78.6, 90.8), pt(82, 88)],
      width: 5.2,
      flips: [10.2, 12.2, 27.4, 30.8],
      grow: 9,
      taper: [0.55, 0.62],
    };
    // Up the ladder it goes behind the rails where it runs to the left (showing its back), in front
    // where it runs to the right.
    const behind = (p: Pt, d: Pt) => p.y > MID_B + 2 && p.y < 196 && d.x < -0.25;
    out += ribbon(said, wash, behind, true);
    let rungs = '';
    for (let y = ROOM_F - 5; y > MID_B; y -= 5.2) rungs += `M${LADDER[0]} ${n1(y)}H${LADDER[1]}`;
    out += lines(`M${LADDER[0]} ${ROOM_F}V${MID_F - 3.4}M${LADDER[1]} ${ROOM_F}V${MID_F - 3.4}`, 1.0) + lines(rungs, 0.7);
    out += ribbon(said, wash, (p, d) => !behind(p, d));

    // Its end, wound round the clapper's ball and tied in a bow.
    const tied = washOf(accent, 0.62);
    const wrapPts = spline([pt(BALL.x - 4.8, BALL.y + 0.6), pt(BALL.x - 4.2, BALL.y - 4.2), pt(BALL.x, BALL.y - 5.6), pt(BALL.x + 4.2, BALL.y - 4), pt(BALL.x + 4.9, BALL.y + 0.8), pt(BALL.x + 3.2, BALL.y + 4.9), pt(BALL.x, BALL.y + 5.8), pt(BALL.x - 3.4, BALL.y + 4.7), pt(BALL.x - 4.8, BALL.y + 0.6)], 3);
    const wrap = `${poly1(wrapPts)}Z`;
    out += solid(wrap, tied);
    let turns = '';
    for (const k of [-3, 0, 3]) turns += curve([pt(BALL.x - 4.6, BALL.y + k + 1.8), pt(BALL.x, BALL.y + k - 0.6), pt(BALL.x + 4.6, BALL.y + k - 2.4)]);
    out += `<clipPath id="§gs-wrap"><path d="${wrap}"/></clipPath><g clip-path="url(#§gs-wrap)">${lines(turns, 0.5)}</g>`;
    out += lines(wrap, 0.65);
    const knot = pt(BALL.x + 4, BALL.y - 1.4);
    const loopA = [knot, pt(knot.x + 3.4, knot.y - 5), pt(knot.x + 7.4, knot.y - 4.2), pt(knot.x + 6, knot.y - 1), knot];
    const loopB = [knot, pt(knot.x + 5.6, knot.y + 0.2), pt(knot.x + 8, knot.y + 3.4), pt(knot.x + 4.8, knot.y + 4.2), knot];
    const tailA = [pt(knot.x - 0.4, knot.y + 0.6), pt(knot.x + 0.6, knot.y + 5.6), pt(knot.x + 0.2, knot.y + 10.6), pt(knot.x + 1.6, knot.y + 9.6), pt(knot.x + 2.6, knot.y + 11), pt(knot.x + 2.8, knot.y + 5.4), pt(knot.x + 1, knot.y + 0.4)];
    const tailB = [pt(knot.x + 0.8, knot.y + 0.6), pt(knot.x + 4, knot.y + 5.2), pt(knot.x + 5.8, knot.y + 9.4), pt(knot.x + 6.7, knot.y + 7.8), pt(knot.x + 8, knot.y + 8.2), pt(knot.x + 5.8, knot.y + 3.8), pt(knot.x + 1.6, knot.y + 0.2)];
    const bowFill = `${poly1(tailA)}Z${poly1(tailB)}Z${poly1(spline(loopA, 3))}Z${poly1(spline(loopB, 3))}Z`;
    out += `<path d="${bowFill}" fill="${tied}" stroke="${LAC}" stroke-width="0.55" stroke-linejoin="round"/>`;
    out += lines(curve([pt(knot.x + 1.6, knot.y - 1.4), pt(knot.x + 4, knot.y - 3), pt(knot.x + 5.2, knot.y - 2.4)]) + curve([pt(knot.x + 1.8, knot.y + 0.7), pt(knot.x + 4.2, knot.y + 1.8), pt(knot.x + 5.4, knot.y + 2.7)]) + `M${n1(knot.x + 1.4)} ${n1(knot.y + 3)}L${n1(knot.x + 1.7)} ${n1(knot.y + 8.6)}M${n1(knot.x + 3.2)} ${n1(knot.y + 3.6)}L${n1(knot.x + 5)} ${n1(knot.y + 7.4)}`, 0.28);
    out += `<ellipse cx="${n2(knot.x + 0.5)}" cy="${n2(knot.y)}" rx="1.5" ry="1.3" fill="${accent}" stroke="${LAC}" stroke-width="0.6"/>`;
    return out;
  },
};
