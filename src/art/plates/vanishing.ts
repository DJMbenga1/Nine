import { INK } from '../palette';
import { jit, type Pt, type Rand } from '../rough';
import { EVEN, SWELL, circlePts, curve, dots, lines, n1, n2, noise2, pen, poly, poly1, pt, resample, rowsBetween, smooth, solid, spline, stipple, toneRows } from '../ink';
import { posed, sub } from '../motifs';
import { IMG, IMG_B, IMG_R, type PlateDef } from './frame';

/**
 * The Vanishing. A sea chart, engraved the old way, of an island that is the board: three square
 * dikes one inside another, joined by causeways at their middles, with a tower or a gatehouse at each
 * of the twenty-four points and the roads along the dikes for its lines. The sea is taking it. A whole
 * corner has gone, and single towers here and there; the chart marks each lost point with a dark dot
 * in a dotted ring, as charts mark a rock, and keeps the drowned coast in dots, as charts keep a coast
 * nobody has seen lately. A traveller in a tall hat hurries along the western causeway toward the
 * middle dike. The gatehouse they have just come through is going under behind them, and their
 * footprints go back across the water to it. In the corner the compass rose is coming apart too: its
 * southern points have broken off and are falling down the chart into the sea, where the first of
 * them is already half under.
 */

const PAPER = INK.bone;
const LAC = INK.lacquer;
const RAD = Math.PI / 180;

// ── The island on the page: its middle, its turn from north, its size.
const C = pt(117, 95);
const TURN = 8;
const CT = Math.cos(TURN * RAD);
const ST = Math.sin(TURN * RAD);
const HALF = 54; // the outer dike's half-width
const RW = 5.0; // a dike's breadth
const CW = 3.6; // a causeway's breadth

const SIDE = [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]] as const;
const ringHalf = (k: number) => HALF * (1 - k / 3);
/** Board coordinates (u east, v south, from the island's middle) to the page. */
const toPage = (u: number, v: number): Pt => pt(C.x + u * CT - v * ST, C.y + u * ST + v * CT);
/** The surveyor's hand: the dikes were never quite straight. Board coordinates to where the land is drawn. */
const wu = (v: number) => 1.15 * Math.sin(0.061 * v + 0.9) + 0.5 * Math.sin(0.17 * v + 2.3);
const wv = (u: number) => 1.05 * Math.sin(0.057 * u + 2.1) + 0.45 * Math.sin(0.15 * u + 0.7);
const place = (u: number, v: number): Pt => toPage(u - wu(v), v - wv(u));
const toUV = (x: number, y: number): [number, number] => {
  const dx = x - C.x;
  const dy = y - C.y;
  return [dx * CT + dy * ST, -dx * ST + dy * CT];
};

/** The points the sea has taken, as ring:index (ring 0 the outer dike; index from the north-west corner, clockwise). */
const GONE = new Set(['0:1', '0:2', '1:2', '0:7', '1:6', '2:5', '2:0', '0:4']);
const SINKING = '0:7'; // the gatehouse the traveller has just come through

interface BoardPoint { k: number; i: number; u: number; v: number; corner: boolean; gone: boolean }
const POINTS: BoardPoint[] = [];
for (let k = 0; k < 3; k++) {
  for (let i = 0; i < 8; i++) {
    const s = ringHalf(k);
    POINTS.push({ k, i, u: SIDE[i][0] * s, v: SIDE[i][1] * s, corner: i % 2 === 0, gone: GONE.has(`${k}:${i}`) });
  }
}

/** Where the sea has come in, in board coordinates: capsules [ax, ay, bx, by, radius]. */
const BITES: [number, number, number, number, number][] = [
  [-7.5, -54, 54, -54, 7.4], [54, -54, 54, -20, 7.4], [36, -36, 36, -36, 8.2], [0, -54, 0, -44, 2.9], // the north-east, broken open
  [-54, 0, -54, 0, 6.3], // behind the traveller
  [-36, 36, -36, 36, 7.2], [0, 18, 0, 18, 5.8], [-18, -18, -18, -18, 5.8], [54, 54, 54, 54, 9],
];
/** Pieces of dike still standing in the water, broken off along their length: [ax, ay, bx, by, radius]. */
const CHUNKS: [number, number, number, number, number][] = [
  [-12.8, -54.2, -10.6, -53.8, 1.3], [24, -54.4, 26.6, -53.9, 1.05], [54.3, -31.2, 54.1, -28.6, 0.95], [48.4, 54.3, 49.6, 54.1, 0.85],
];

/* ───────────── the compass rose ───────────── */

const RC = pt(48, 181);
const RR = 21;
/** The rose's points that have come away, and where each has got to on its way down. */
const FALLEN: Record<number, { dx: number; dy: number; spin: number; sink?: number }> = {
  10: { dx: -1.6, dy: 3.2, spin: 11 },
  9: { dx: -3.5, dy: 12, spin: -48 },
  7: { dx: 7.5, dy: 9.5, spin: 76 },
  8: { dx: 3.5, dy: 19.5, spin: 30, sink: 214.5 },
};

/** Pieces of the rose's ring, falling with the points: [from, to] degrees of the ring, then dx, dy, spin. */
const FRAGS: [number, number, number, number, number][] = [
  [68, 90, 14.4, 10.5, 40], [128, 146, -4.3, 14.8, -30],
];

/** Soundings in the open water: x, y on the page, and the depth. */
const SOUNDINGS: [number, number, string][] = [
  [27, 37, '14'], [44, 30, '11'], [21, 62, '17'], [37, 74, '9'], [24, 101, '13'], [42, 122, '8'], [22, 135, '16'],
  [70, 160, '7'], [96, 166, '10'], [125, 177, '15'], [160, 172, '12'], [181, 128, '9'], [86, 185, '19'], [80, 25, '6'],
];

function sdBox(px: number, py: number, hx: number, hy: number): number {
  const dx = Math.abs(px) - hx;
  const dy = Math.abs(py) - hy;
  const ox = dx > 0 ? dx : 0;
  const oy = dy > 0 ? dy : 0;
  return Math.sqrt(ox * ox + oy * oy) + Math.min(Math.max(dx, dy), 0);
}

function sdSeg(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
  const vx = bx - ax;
  const vy = by - ay;
  const l2 = vx * vx + vy * vy;
  const t = l2 > 1e-9 ? Math.max(0, Math.min(1, ((px - ax) * vx + (py - ay) * vy) / l2)) : 0;
  const ex = px - ax - vx * t;
  const ey = py - ay - vy * t;
  return Math.sqrt(ex * ex + ey * ey);
}

/* ───────────── contours ───────────── */

interface Grid { v: Float32Array; nx: number; ny: number; x0: number; y0: number; h: number; first: Int32Array; second: Int32Array }

/** Marching squares: where the sampled field crosses `level`, as chains of points (closed chains repeat their first point). */
function march(g: Grid, level: number): Pt[][] {
  const { v, nx, ny, x0, y0, h } = g;
  const segs: number[] = [];
  for (let j = 0; j < ny - 1; j++) {
    for (let i = 0; i < nx - 1; i++) {
      const k = j * nx + i;
      const idx = (v[k] > level ? 8 : 0) | (v[k + 1] > level ? 4 : 0) | (v[k + nx + 1] > level ? 2 : 0) | (v[k + nx] > level ? 1 : 0);
      if (idx === 0 || idx === 15) continue;
      const T = 2 * k;
      const L = 2 * k + 1;
      const B = 2 * (k + nx);
      const R = 2 * (k + 1) + 1;
      switch (idx) {
        case 1: case 14: segs.push(L, B); break;
        case 2: case 13: segs.push(B, R); break;
        case 3: case 12: segs.push(L, R); break;
        case 4: case 11: segs.push(T, R); break;
        case 6: case 9: segs.push(T, B); break;
        case 7: case 8: segs.push(T, L); break;
        default: {
          const mid = (v[k] + v[k + 1] + v[k + nx + 1] + v[k + nx]) / 4 > level;
          if ((idx === 5) === mid) segs.push(T, L, B, R);
          else segs.push(T, R, L, B);
        }
      }
    }
  }
  const n = segs.length / 2;
  const { first, second } = g; // scratch, all -1 between calls
  for (let s = 0; s < 2 * n; s++) {
    const e = segs[s];
    if (first[e] < 0) first[e] = s >> 1;
    else second[e] = s >> 1;
  }
  const across = (e: number, s: number) => {
    const t = first[e] === s ? second[e] : first[e];
    return t < 0 ? undefined : t;
  };
  const edgePt = (id: number): Pt => {
    const k = id >> 1;
    const i = k % nx;
    const j = (k - i) / nx;
    if ((id & 1) === 0) {
      const t = (level - v[k]) / (v[k + 1] - v[k]);
      return pt(x0 + (i + t) * h, y0 + j * h);
    }
    const t = (level - v[k]) / (v[k + nx] - v[k]);
    return pt(x0 + i * h, y0 + (j + t) * h);
  };
  const used = new Uint8Array(n);
  const walk = (s0: number, e0: number): number[] => {
    const ids: number[] = [];
    for (let s = s0, e = e0; ;) {
      const t = across(e, s);
      if (t === undefined || used[t]) break;
      used[t] = 1;
      e = segs[2 * t] === e ? segs[2 * t + 1] : segs[2 * t];
      ids.push(e);
      s = t;
    }
    return ids;
  };
  const chains: Pt[][] = [];
  for (let s0 = 0; s0 < n; s0++) {
    if (used[s0]) continue;
    used[s0] = 1;
    const fwd = [segs[2 * s0], segs[2 * s0 + 1], ...walk(s0, segs[2 * s0 + 1])];
    const back = walk(s0, segs[2 * s0]).reverse();
    chains.push([...back, ...fwd].map(edgePt));
  }
  for (const e of segs) { first[e] = -1; second[e] = -1; }
  return chains;
}

/** Fewer points on a line where it runs nearly straight (Douglas-Peucker). */
function simplify(pts: readonly Pt[], tol: number): Pt[] {
  const n = pts.length;
  if (n < 4) return [...pts];
  const keep = new Uint8Array(n);
  keep[0] = 1;
  keep[n - 1] = 1;
  const stack = [0, n - 1];
  while (stack.length) {
    const b = stack.pop()!;
    const a = stack.pop()!;
    const A = pts[a];
    const vx = pts[b].x - A.x;
    const vy = pts[b].y - A.y;
    const l2 = vx * vx + vy * vy;
    let best = -1;
    let bd = tol;
    for (let i = a + 1; i < b; i++) {
      const p = pts[i];
      const t = l2 > 1e-9 ? Math.max(0, Math.min(1, ((p.x - A.x) * vx + (p.y - A.y) * vy) / l2)) : 0;
      const d = Math.hypot(p.x - A.x - vx * t, p.y - A.y - vy * t);
      if (d > bd) { bd = d; best = i; }
    }
    if (best > 0) { keep[best] = 1; stack.push(a, best, best, b); }
  }
  return pts.filter((_, i) => keep[i]);
}

/** The runs of a chain where `keep` holds. */
function runs(chain: readonly Pt[], keep: (p: Pt) => boolean): Pt[][] {
  const out: Pt[][] = [];
  let cur: Pt[] = [];
  for (const p of chain) {
    if (keep(p)) cur.push(p);
    else { if (cur.length > 1) out.push(cur); cur = []; }
  }
  if (cur.length > 1) out.push(cur);
  return out;
}

const lengthOf = (pts: readonly Pt[]) => {
  let s = 0;
  for (let i = 1; i < pts.length; i++) s += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
  return s;
};

/** A filled band along a chain, its width set point by point; a closed chain gives a ring (fill it even-odd). */
function band(chain: readonly Pt[], width: (p: Pt, nx: number, ny: number) => number): string {
  const closed = chain.length > 3 && Math.hypot(chain[0].x - chain[chain.length - 1].x, chain[0].y - chain[chain.length - 1].y) < 0.01;
  const pts = closed ? chain.slice(0, -1) : chain;
  const n = pts.length;
  if (n < 2) return '';
  const left: Pt[] = [];
  const right: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const a = pts[closed ? (i - 1 + n) % n : Math.max(0, i - 1)];
    const b = pts[closed ? (i + 1) % n : Math.min(n - 1, i + 1)];
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const nx = -(b.y - a.y) / len;
    const ny = (b.x - a.x) / len;
    const w = width(pts[i], nx, ny) / 2;
    left.push(pt(pts[i].x + nx * w, pts[i].y + ny * w));
    right.push(pt(pts[i].x - nx * w, pts[i].y - ny * w));
  }
  if (closed) return `${poly1(left)}Z${poly1(right.reverse())}Z`;
  return `${poly1(left)}L${poly1(right.reverse()).slice(1)}Z`;
}

/** Keep the part of a polygon above the level y (a thing going under the water line). */
function above(poly0: readonly Pt[], y: number): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i < poly0.length; i++) {
    const a = poly0[i];
    const b = poly0[(i + 1) % poly0.length];
    const ina = a.y <= y;
    const inb = b.y <= y;
    if (ina) out.push(a);
    if (ina !== inb) {
      const t = (y - a.y) / (b.y - a.y);
      out.push(pt(a.x + (b.x - a.x) * t, y));
    }
  }
  return out;
}

/* ───────────── buildings, as a chart draws them ───────────── */

/**
 * A little building standing up out of the plan, the way old charts draw a town: a corner tower
 * (kind 0), a gatehouse (1) or a taller keep (2), lit from the upper left, with a short shadow.
 */
function building(x: number, y: number, kind: number, s: number, r: Rand, flag: boolean): string {
  let out = '';
  const gate = kind === 1;
  const w = (gate ? 5.0 : kind === 2 ? 3.9 : 3.5) * s;
  const h = (gate ? 3.9 : kind === 2 ? 5.6 : 4.5) * s;
  const roof = gate ? 0 : (kind === 2 ? 3.9 : 3.2) * s;
  const l = x - w / 2;
  const rt = x + w / 2;
  const top = y - h;
  // The shadow on the ground, down and to the right.
  const sx = 2.6 * s;
  const sy = 1.1 * s;
  let sh = '';
  for (let k = 0; k < 4; k++) {
    const t = (k + 0.5) / 4;
    sh += `M${n1(l + 0.6 + sx * t)} ${n1(y + sy * t)}L${n1(rt + sx * t + 0.4)} ${n1(y + sy * t)}`;
  }
  out += lines(sh, 0.3);
  // The paper the building stands on, over whatever the chart had there.
  const sil: Pt[] = gate
    ? [pt(l - 0.2, y + 0.2), pt(l - 0.2, top - 1.1 * s), pt(rt + 0.2, top - 1.1 * s), pt(rt + 0.2, y + 0.2)]
    : [pt(l - 0.2, y + 0.2), pt(l - 0.2, top), pt(l - 0.6 * s, top + 0.1), pt(x, top - roof - 0.4), pt(rt + 0.6 * s, top + 0.1), pt(rt + 0.2, top), pt(rt + 0.2, y + 0.2)];
  out += solid(poly(sil, true), PAPER);
  let hair = '';
  // The wall in shadow: upright strokes on the right.
  for (const f of gate ? [0.62, 0.76, 0.9] : [0.6, 0.75, 0.9]) hair += `M${n1(l + w * f)} ${n1(top + 0.4)}V${n1(y - 0.2)}`;
  if (!gate) {
    // Courses round the tower.
    hair += curve([pt(l + 0.2, top + h * 0.38), pt(x, top + h * 0.38 + 0.45 * s), pt(rt - 0.2, top + h * 0.38)]);
    // The roof, shaded down its right side.
    for (const f of [0.35, 0.6, 0.82]) hair += `M${n1(x + 0.15)} ${n1(top - roof + 0.6)}L${n1(x + (w / 2 + 0.5 * s) * f)} ${n1(top)}`;
  }
  out += lines(hair, 0.24);
  // The door or gate, dark.
  const dw = (gate ? 1.5 : 0.95) * s;
  const dh = (gate ? 2.2 : 1.4) * s;
  const dx = gate ? x : x - w * 0.12;
  out += solid(`M${n2(dx - dw / 2)} ${n2(y)}V${n2(y - dh + dw / 2)}A${n2(dw / 2)} ${n2(dw / 2)} 0 0 1 ${n2(dx + dw / 2)} ${n2(y - dh + dw / 2)}V${n2(y)}Z`);
  if (gate) {
    // Battlements, and a window over the gate.
    let m = '';
    for (let i = 0; i < 4; i++) {
      const mx = l + (w * (i * 2 + 0.5)) / 7.5;
      m += poly([pt(mx, top), pt(mx, top - 1.1 * s), pt(mx + w / 7.5, top - 1.1 * s), pt(mx + w / 7.5, top)], true);
    }
    out += solid(m);
    out += solid(poly([pt(x - 0.3 * s, top + 0.7 * s), pt(x + 0.3 * s, top + 0.7 * s), pt(x + 0.3 * s, top + 1.3 * s), pt(x - 0.3 * s, top + 1.3 * s)], true));
  }
  // The outline, heavier on the shadowed side.
  out += solid(pen([pt(l, y), pt(l, top)], 0.42, { profile: EVEN, straight: true, min: 0.6, r }) + pen([pt(rt, y), pt(rt, top)], 0.72, { profile: EVEN, straight: true, min: 0.6, r }));
  if (gate) out += solid(pen([pt(l, top), pt(rt, top)], 0.5, { profile: EVEN, straight: true, min: 0.6, r }));
  else out += solid(pen([pt(l - 0.6 * s, top + 0.1), pt(x, top - roof), pt(rt + 0.6 * s, top + 0.1)], 0.58, { profile: EVEN, straight: true, min: 0.5, r }) + pen([pt(l - 0.5 * s, top + 0.1), pt(rt + 0.5 * s, top + 0.1)], 0.4, { profile: EVEN, straight: true, min: 0.6, r }));
  out += solid(pen([pt(l - 0.7, y + 0.1), pt(rt + 0.9, y + 0.1)], 0.45, { profile: EVEN, straight: true, min: 0.5, r }));
  if (flag) {
    const fx = gate ? rt - 0.8 : x;
    const fy = gate ? top - 1.1 * s : top - roof;
    out += lines(`M${n2(fx)} ${n2(fy)}V${n2(fy - 2.6 * s)}`, 0.28);
    out += solid(poly([pt(fx, fy - 2.6 * s), pt(fx + 2.1 * s, fy - 2.15 * s + jit(r) * 0.2), pt(fx, fy - 1.75 * s)], true));
  }
  return out;
}

/* ───────────── the plate ───────────── */

export const plate: PlateDef | null = {
  accent: 'lapis',
  draftNote: '~~Not to scale.~~ Not for long.',
  note: { x: IMG_R - 3, y: IMG_B + 14, anchor: 'end', rotate: 1.3 },
  draw(r: Rand, accent: string) {
    let out = '';
    const nA = noise2(Math.floor(r() * 1e6), 6.5);
    const nB = noise2(Math.floor(r() * 1e6), 2.3);
    const nC = noise2(Math.floor(r() * 1e6), 3.4);
    const nD = noise2(Math.floor(r() * 1e6), 7);
    const nE = noise2(Math.floor(r() * 1e6), 11);

    // ── The land, as a field: below zero is land, above it sea, and the number is roughly the distance
    // to the coast. `base` is the island as it was built; `now` is what the sea has left of it.
    const s0 = HALF;
    const s2 = HALF / 3;
    const cMid = (s0 + s2) / 2;
    const cHalf = (s0 - s2) / 2;
    const land = (u0: number, v0: number): [number, number] => {
      const u = u0 + wu(v0);
      const v = v0 + wv(u0);
      const m = Math.max(Math.abs(u), Math.abs(v));
      if (m > HALF + 15) {
        const d = m - HALF - RW / 2;
        return [d, d];
      }
      let d = 1e9;
      for (let k = 0; k < 3; k++) {
        const s = ringHalf(k);
        d = Math.min(d, Math.abs(sdBox(u, v, s, s)) - RW / 2);
      }
      d = Math.min(d, sdBox(u + cMid, v, cHalf, CW / 2), sdBox(u - cMid, v, cHalf, CW / 2), sdBox(u, v + cMid, CW / 2, cHalf), sdBox(u, v - cMid, CW / 2, cHalf));
      if (d < 5) {
        for (const p of POINTS) {
          if (Math.abs(u - p.u) > 5.5 || Math.abs(v - p.v) > 5.5) continue;
          const pd = p.corner ? sdBox(u - p.u, v - p.v, 2.8, 2.8) - 0.6 : Math.sqrt((u - p.u) ** 2 + (v - p.v) ** 2) - 3.7;
          if (pd < d) d = pd;
        }
      }
      if (d > 7.5) return [d, d];
      const base = d + (nA(u, v) - 0.5) * 1.0 + (nB(u, v) - 0.5) * 0.5;
      let bite = 1e9;
      for (const [ax, ay, bx, by, rr] of BITES) bite = Math.min(bite, sdSeg(u, v, ax, ay, bx, by) - rr);
      if (bite > 4.5) return [base, base];
      bite += (nC(u, v) - 0.5) * 2.8 + (nB(u * 1.7 + 30, v * 1.7) - 0.5) * 1.0;
      let now = Math.max(base, -bite);
      const grain = (nB(u * 2.1 - 17, v * 2.1) - 0.5) * 0.7;
      for (const [ax, ay, bx, by, rr] of CHUNKS) {
        const dd = sdSeg(u, v, ax, ay, bx, by) - rr + grain;
        if (dd < now) now = dd;
      }
      return [base, now];
    };
    const H = 0.92;
    const X0 = IMG.x - 3;
    const Y0 = IMG.y - 3;
    const NX = Math.ceil((IMG.w + 6) / H) + 1;
    const NY = Math.ceil((IMG.h + 6) / H) + 1;
    const NOW = new Float32Array(NX * NY);
    const BASE = new Float32Array(NX * NY);
    const WASH = new Float32Array(NX * NY);
    for (let j = 0; j < NY; j++) {
      for (let i = 0; i < NX; i++) {
        const k = j * NX + i;
        if (i === 0 || j === 0 || i === NX - 1 || j === NY - 1) { NOW[k] = 99; BASE[k] = 99; WASH[k] = 99; continue; }
        const x = X0 + i * H;
        const y = Y0 + j * H;
        const [u, v] = toUV(x, y);
        const [b, e] = land(u, v);
        BASE[k] = b;
        NOW[k] = e;
        // The colourist's brush ran wider in some places than others; inside the dikes it filled every channel.
        const out0 = Math.max(Math.abs(u), Math.abs(v)) - HALF;
        WASH[k] = out0 < 0 ? Math.min(e, 5) : e > 2 && e < 16 ? e - (nE(x, y) - 0.5) * 7 - (nD(x * 1.6, y * 1.6) - 0.5) * 1.6 : e;
      }
    }
    const DROWNED = new Float32Array(NX * NY);
    for (let k = 0; k < DROWNED.length; k++) DROWNED[k] = Math.max(BASE[k], -NOW[k]);
    const first = new Int32Array(2 * NX * NY).fill(-1);
    const second = new Int32Array(2 * NX * NY).fill(-1);
    const grid = (v: Float32Array): Grid => ({ v, nx: NX, ny: NY, x0: X0, y0: Y0, h: H, first, second });
    const at = (v: Float32Array, x: number, y: number) => {
      const fx = (x - X0) / H;
      const fy = (y - Y0) / H;
      const i = Math.max(0, Math.min(NX - 2, Math.floor(fx)));
      const j = Math.max(0, Math.min(NY - 2, Math.floor(fy)));
      const tx = fx - i;
      const ty = fy - j;
      const k = j * NX + i;
      return (v[k] * (1 - tx) + v[k + 1] * tx) * (1 - ty) + (v[k + NX] * (1 - tx) + v[k + NX + 1] * tx) * ty;
    };
    /** Which way is out to sea, at a point near the coast. */
    const seaward = (p: Pt): Pt => {
      const gx = at(NOW, p.x + 0.5, p.y) - at(NOW, p.x - 0.5, p.y);
      const gy = at(NOW, p.x, p.y + 0.5) - at(NOW, p.x, p.y - 0.5);
      const len = Math.hypot(gx, gy) || 1;
      return pt(gx / len, gy / len);
    };
    /** How far out a page point lies from the outer dike, in board units (negative inside it). */
    const outside = (x: number, y: number) => {
      const [u, v] = toUV(x, y);
      return Math.max(Math.abs(u), Math.abs(v)) - HALF;
    };

    const coast = march(grid(NOW), 0);
    const LEVELS = [0.85, 1.85, 3.1];
    const water = LEVELS.map((L) => march(grid(NOW), L));
    const washEdge = march(grid(WASH), 6.2);
    const drowned = march(grid(DROWNED), 0);
    const oldCoast = march(grid(BASE), 0);

    // ── Places the sea's lines keep clear of: the traveller, the sinking gatehouse, the rose and its pieces.
    const FOOT = place(-40.9, 0);
    const SINK = place(-54, 0);
    const chunkAt = CHUNKS.map(([ax, ay, bx, by]) => place((ax + bx) / 2, (ay + by) / 2));
    const nearChunk = (p: Pt) => chunkAt.some((c) => Math.hypot(p.x - c.x, p.y - c.y) < 3.2);
    const nearFigure = (x: number, y: number) => ((x - FOOT.x - 0.4) / 5.6) ** 2 + ((y - FOOT.y + 8.6) / 10.4) ** 2 < 1;
    const nearSink = (x: number, y: number) => ((x - SINK.x) / 6.2) ** 2 + ((y - SINK.y + 3.4) / 6.0) ** 2 < 1;
    const clear = (p: Pt) => !nearFigure(p.x, p.y) && !nearSink(p.x, p.y);

    // ── The colour: a band of lapis laid along every coast, as a colourist laid it, wider here and
    // narrower there, and laid again where the land used to be.
    const loops = (chains: Pt[][], tol: number) => chains.filter((c) => c.length > 3).map((c) => `${poly1(simplify(c, tol))}Z`).join('');
    out += `<path d="${loops(washEdge, 0.5)}${loops(coast, 0.5)}" fill="${accent}" fill-rule="evenodd" opacity="0.15"/>`;
    out += `<path d="${loops(drowned, 0.35)}" fill="${accent}" opacity="0.5"/>`;

    // ── The rose, worked out first so the sea can make room for it.
    const dir = (a: number) => pt(Math.cos(a * RAD), Math.sin(a * RAD));
    const kite = (i: number): Pt[] => {
      const a = -90 + i * 22.5 + TURN;
      const L = i % 4 === 0 ? RR : i % 4 === 2 ? RR * 0.7 : RR * 0.47;
      const w = i % 4 === 0 ? 3.1 : i % 4 === 2 ? 2.5 : 1.7;
      const t = dir(a);
      const n = dir(a + 90);
      return [pt(RC.x, RC.y), pt(RC.x + n.x * w, RC.y + n.y * w), pt(RC.x + t.x * L, RC.y + t.y * L), pt(RC.x - n.x * w, RC.y - n.y * w)];
    };
    const moved = (pts: Pt[], f: { dx: number; dy: number; spin: number }): Pt[] => {
      const cx = (pts[1].x + pts[2].x + pts[3].x) / 3;
      const cy = (pts[1].y + pts[2].y + pts[3].y) / 3;
      const c = Math.cos(f.spin * RAD);
      const s = Math.sin(f.spin * RAD);
      return pts.map((p) => pt(cx + (p.x - cx) * c - (p.y - cy) * s + f.dx, cy + (p.x - cx) * s + (p.y - cy) * c + f.dy));
    };
    const fallen = Object.entries(FALLEN).map(([key, f]) => ({ i: Number(key), f, k: moved(kite(Number(key)), f) }));
    const roseKeep: [number, number, number][] = [
      [RC.x, RC.y, RR + 3],
      ...fallen.map(({ k }) => [(k[0].x + k[2].x) / 2, (k[0].y + k[2].y) / 2, Math.hypot(k[2].x - k[0].x, k[2].y - k[0].y) / 2 + 2.2] as [number, number, number]),
      ...FRAGS.map(([b0, b1, dx, dy]) => {
        const m = ((b0 + b1) / 2 + TURN) * RAD;
        return [RC.x + Math.cos(m) * RR * 0.595 + dx, RC.y + Math.sin(m) * RR * 0.595 + dy, 4.6] as [number, number, number];
      }),
    ];
    const nearRose = (x: number, y: number) => roseKeep.some(([cx, cy, rr]) => Math.hypot(x - cx, y - cy) < rr);

    // ── The open sea: rows of small waves, the old way, crowding toward the land and thinning out to
    // nothing in the quiet water at the foot of the chart.
    let waves = '';
    let small = '';
    let wy = IMG.y + 2.4;
    let row = 0;
    while (wy < IMG_B - 1.5) {
      let wx = IMG.x + 1.2 + (row % 2) * 2.9 + r() * 2;
      while (wx < IMG_R - 2) {
        const e = at(NOW, wx, wy);
        const near = smooth(36, 10, e) * (0.35 + 0.8 * nD(wx, wy));
        const quiet = smooth(150, 200, wy) * smooth(78, 132, wx);
        if (e > 8.8 && outside(wx, wy) > 0 && !nearRose(wx, wy) && !SOUNDINGS.some(([sx, sy]) => Math.abs(wx - sx) < 4.4 && Math.abs(wy - sy + 1) < 2.6) && r() < (near * 0.7 + 0.05) * (1 - quiet)) {
          // A crest, cut as a crescent: swelling in the middle, fine at both ends.
          const s = 0.85 + r() * 0.6;
          const hh = s * (0.42 + r() * 0.16);
          waves += `M${n1(wx - s)} ${n1(wy)}q${n1(s)} ${n1(-hh * 2)} ${n1(s * 2)} 0q${n1(-s)} ${n1(-hh * 1.25)} ${n1(-s * 2)} 0Z`;
        } else if (at(DROWNED, wx, wy) < -0.9 && r() < 0.85) {
          small += `M${n1(wx - 0.7)} ${n1(wy)}q0.7 -0.9 1.4 0q-0.7 -0.4 -1.4 0Z`;
        }
        wx += 4.4 + r() * 2.8;
      }
      wy += 3.0 + r() * 0.5;
      row++;
    }
    out += solid(waves + small);

    // ── The water within the dikes, ruled level as an engraver rules a moat, and darker where each dike
    // throws its shadow on it; outside, the same shadow along the island's lee.
    const LX = -0.62;
    const LY = -0.78;
    const ruled = (x: number, y: number) => {
      if (at(NOW, x, y) < 0.6 || nearFigure(x, y) || nearSink(x, y)) return 0;
      const lee = at(NOW, x + LX * 1.9, y + LY * 1.9) < -0.2 ? 0.85 : at(NOW, x + LX * 3.4, y + LY * 3.4) < -0.2 ? 0.55 : 0;
      const inner = outside(x, y) < -RW / 2 - 0.6 ? 0.26 + 0.05 * Math.sin(y * 0.37) : 0;
      return Math.max(inner, lee);
    };
    out += toneRows(rowsBetween(IMG.y + 1, IMG_B - 1, 1.12, 1.12, sub(r)), IMG.x + 1, IMG_R - 1, ruled, { r: sub(r), step: 0.8, max: 0.6, wave: 0.06 });

    // ── The water-lining: lines along every coast, close in and opening outward, as charts draw the sea;
    // outside the island the farther ones run on and break up.
    LEVELS.forEach((L, li) => {
      let d = '';
      for (const chain of water[li]) {
        if (lengthOf(chain) < 2.5) continue;
        const keep = (p: Pt) => clear(p) && !nearChunk(p) && outside(p.x, p.y) > -RW / 2 - 1.2 && (li < 2 || nD(p.x * 1.9 + 13, p.y * 1.9) > 0.22);
        for (const run of runs(chain, keep)) if (run.length > 2) d += poly1(simplify(run, 0.22));
      }
      out += lines(d, [0.34, 0.28, 0.22][li]);
    });

    // ── The drowned coast, kept in dots, and each lost point marked as charts mark a rock.
    let ghost = '';
    for (const chain of oldCoast) {
      for (const run of runs(chain, (p) => at(NOW, p.x, p.y) > 0.45 && clear(p))) ghost += poly1(simplify(run, 0.2));
    }
    out += lines(ghost, 0.42, LAC, ' stroke-dasharray="0.05 1.1"');
    let rings = '';
    let darks = '';
    for (const p of POINTS) {
      if (!p.gone || `${p.k}:${p.i}` === SINKING) continue;
      const q = place(p.u, p.v);
      darks += `M${n2(q.x + 1.25)} ${n2(q.y)}a1.25 1.25 0 1 1 -2.5 0a1.25 1.25 0 1 1 2.5 0`;
      rings += `M${n2(q.x + 3.4)} ${n2(q.y)}a3.4 3.4 0 1 1 -6.8 0a3.4 3.4 0 1 1 6.8 0`;
    }
    out += lines(rings, 0.42, LAC, ' stroke-dasharray="0.05 0.95"') + solid(darks);

    // ── The land. Sand along the shore inside, in dots.
    let sand = '';
    for (let tries = 0, got = 0; tries < 4000 && got < 120; tries++) {
      const u = (r() - 0.5) * (HALF * 2 + 8);
      const v = (r() - 0.5) * (HALF * 2 + 8);
      const q = toPage(u, v);
      const e = at(NOW, q.x, q.y);
      if (e > -1.3 && e < -0.35 && clear(q)) { sand += `M${n1(q.x)} ${n1(q.y)}h0.01`; got++; }
    }
    out += dots(sand, 0.34);

    // The roads along the dikes and over the causeways: the board's lines, double, as a map draws a road.
    let road = '';
    const segs: [BoardPoint, BoardPoint][] = [];
    for (let k = 0; k < 3; k++) for (let i = 0; i < 8; i++) segs.push([POINTS[k * 8 + i], POINTS[k * 8 + ((i + 1) % 8)]]);
    for (const i of [1, 3, 5, 7]) segs.push([POINTS[i], POINTS[8 + i]], [POINTS[8 + i], POINTS[16 + i]]);
    for (const [a, b] of segs) {
      const len = Math.hypot(b.u - a.u, b.v - a.v);
      const du = (b.u - a.u) / len;
      const dv = (b.v - a.v) / len;
      for (const side of [-0.5, 0.5]) {
        let pts: Pt[] = [];
        const flush = () => { if (pts.length > 1) road += poly1(simplify(pts, 0.15)); pts = []; };
        for (let t = 0; t <= len + 0.01; t += 0.9) {
          const q = place(a.u + du * t - dv * side, a.v + dv * t + du * side);
          if (at(NOW, q.x, q.y) < -0.95 && clear(q)) pts.push(q);
          else flush();
        }
        flush();
      }
    }
    out += lines(road, 0.22);

    // Where the land has broken off, cliffs: short strokes down the broken face.
    let cliffs = '';
    for (const chain of coast) {
      const len = lengthOf(chain);
      if (len < 1) continue;
      for (const p of resample(chain, Math.max(3, Math.round(len / 0.5)))) {
        const broken = smooth(0.4, 1.5, -at(BASE, p.x, p.y));
        if (broken < 0.2 || !clear(p)) continue;
        const o = seaward(p);
        const crowd = Math.hypot(p.x - FOOT.x, p.y - FOOT.y) < 9 ? 0.45 : 1;
        const l = (0.9 + 1.7 * broken) * (0.7 + r() * 0.55) * crowd;
        cliffs += `M${n1(p.x - o.x * 0.2)} ${n1(p.y - o.y * 0.2)}l${n1(-o.x * l)} ${n1(-o.y * l)}`;
      }
    }
    out += lines(cliffs, 0.34);

    // The coast itself, cut heavy where it turns from the light and where it has broken.
    const LIGHT = pt(-0.62, -0.78);
    let shore = '';
    for (const chain of coast) {
      const len = lengthOf(chain);
      if (len < 1.2) continue;
      const pts = simplify(chain, 0.2);
      if (pts.length < 3) continue;
      const small = len < 14 ? 0.6 : 1;
      shore += band(pts, (p) => {
        const o = seaward(p);
        const away = -(o.x * LIGHT.x + o.y * LIGHT.y);
        const broken = smooth(0.4, 1.5, -at(BASE, p.x, p.y));
        return small * (0.4 + 0.8 * smooth(-0.3, 0.85, away) + 0.35 * broken);
      });
    }
    out += `<path d="${shore}" fill="${LAC}" fill-rule="evenodd"/>`;

    // The causeway at the traveller's heels, cracking.
    let cracks = '';
    for (const cu of [-45.6]) {
      const zig = [pt(cu, -1.8), pt(cu + 0.35, -0.9), pt(cu - 0.2, 0.1), pt(cu + 0.3, 1.0), pt(cu - 0.1, 1.8)].map((q) => place(q.x, q.y));
      cracks += poly(zig);
    }
    out += lines(cracks, 0.26);

    // ── The towers and gatehouses at the points that are left, drawn from the back of the chart forward.
    const standing = POINTS.filter((p) => !p.gone).map((p) => ({ p, q: place(p.u, p.v) })).sort((a, b) => a.q.y - b.q.y);
    for (const { p, q } of standing) {
      const kind = p.corner ? (p.k === 2 ? 2 : 0) : 1;
      const s = p.k === 0 ? 1.0 : p.k === 1 ? 1.06 : 1.12;
      out += building(q.x, q.y, kind, s, sub(r), p.k === 2 || (p.k === 1 && p.i === 0));
    }

    // ── The gatehouse behind the traveller, going under, leaning back as it goes.
    {
      const wl = SINK.y - 0.3;
      let g = `<clipPath id="§vsink"><rect x="${n2(SINK.x - 10)}" y="${n2(SINK.y - 18)}" width="20" height="${n2(wl - SINK.y + 18)}"/></clipPath>`;
      g += `<g clip-path="url(#§vsink)"><g transform="rotate(-16 ${n2(SINK.x)} ${n2(SINK.y + 2)}) translate(0 2.2)">${building(SINK.x, SINK.y, 1, 1.5, sub(r), false)}</g></g>`;
      out += g;
      let rip = '';
      for (const [rx, ry, a0, a1] of [[4.6, 1.0, 196, 344], [4.6, 1.0, 14, 166], [6.4, 1.5, 196, 292], [6.4, 1.6, 36, 132], [7.9, 2.0, 214, 256]] as const) {
        rip += curve(circlePts(0, 0, 1, a0, a1, 8).map((c) => pt(SINK.x - 0.6 + c.x * rx, wl + 0.35 + c.y * ry)));
      }
      out += lines(rip, 0.3);
    }

    // ── The footprints, from the drowned gate across the water to the traveller's heels.
    let prints = '';
    let ripple = '';
    let wetCount = 0;
    for (let n = 0, u = -43.3; u > -51; n++, u -= 1.5) {
      const q = place(u, n % 2 ? 0.6 : -0.6);
      const wet = at(NOW, q.x, q.y) > -0.2;
      const mark = `M${n2(q.x - 0.58)} ${n2(q.y - 0.07)}a0.58 0.34 8 1 0 1.16 0.15a0.58 0.34 8 1 0 -1.16 -0.15`;
      // On the water each print is fainter than the one before it, and the last is only a ring.
      const fade = wet ? 0.62 - wetCount++ * 0.2 : 1;
      if (fade > 0.12) prints += solid(mark, LAC, fade < 1 ? ` opacity="${n2(fade)}"` : '');
      if (wet && fade < 0.45) ripple += `M${n2(q.x + 1.0)} ${n2(q.y)}a1.0 0.45 0 1 1 -2.0 0a1.0 0.45 0 1 1 2.0 0`;
    }
    out += prints + lines(ripple, 0.2, LAC, ' opacity="0.6"');

    // ── The traveller, hurrying toward the middle dike, not looking back.
    {
      let sh = '';
      for (let k = 0; k < 3; k++) sh += `M${n1(FOOT.x + 0.4)} ${n1(FOOT.y + 0.35 + k * 0.45)}L${n1(FOOT.x + 5.6 - k * 0.7)} ${n1(FOOT.y + 0.9 + k * 0.45)}`;
      out += lines(sh, 0.32);
      const who = posed({ x: FOOT.x, y: FOOT.y, h: 18, face: 1, stance: 'stride', lean: 12, hat: 'top', scarf: true, light: -1, near: [pt(0.1, 0.13), pt(0.19, 0.12)], far: [pt(-0.08, 0.14), pt(-0.15, 0.24)] }, sub(r));
      // A cane, swung back on the stride.
      out += solid(pen([pt(who.far.x + 0.3, who.far.y - 0.9), pt(who.far.x - 2.6, FOOT.y - 0.2)], 0.42, { profile: EVEN, straight: true, min: 0.7, r }));
      out += who.markup;
    }

    // ── The compass rose, and what is coming away from it.
    {
      const drawKite = (k: Pt[]): string => {
        const [o, a, t, b] = k;
        return solid(poly(k, true), PAPER) + solid(poly([o, t, b], true)) + solid(pen([o, a, t, b, o], 0.45, { profile: EVEN, straight: true, min: 0.8, r }));
      };
      // A paper ground under the rose's middle.
      out += `<circle cx="${RC.x}" cy="${RC.y}" r="${n2(RR * 0.66)}" fill="${PAPER}"/>`;
      let rose = '';
      const a0 = 47 + TURN;
      const a1 = 158 + TURN;
      for (const order of [1, 2, 0]) {
        for (let i = 0; i < 16; i++) {
          if (FALLEN[i]) continue;
          const kind = i % 4 === 0 ? 0 : i % 4 === 2 ? 2 : 1;
          if (kind === order) rose += drawKite(kite(i));
        }
        if (order === 1) {
          // The ring between the small points and the large, broken where the points came away.
          rose += lines(curve(circlePts(RC.x, RC.y, RR * 0.56, a1, a0 + 360, 44)) + curve(circlePts(RC.x, RC.y, RR * 0.63, a1, a0 + 360, 44)), 0.36);
          let ticks = '';
          for (let k = 0; k < 64; k++) {
            const a = k * 5.625 + TURN;
            if (a > a0 && a < a1) continue;
            const d = dir(a);
            ticks += `M${n2(RC.x + d.x * RR * 0.56)} ${n2(RC.y + d.y * RR * 0.56)}L${n2(RC.x + d.x * RR * 0.63)} ${n2(RC.y + d.y * RR * 0.63)}`;
          }
          rose += lines(ticks, 0.22);
        }
      }
      // The north point's lily.
      const nt = kite(0)[2];
      const up = dir(-90 + TURN);
      const across = dir(TURN);
      const F = (a: number, b: number) => pt(nt.x + up.x * a + across.x * b, nt.y + up.y * a + across.y * b);
      rose += solid(poly(spline([F(-0.4, 0), F(1.6, -1.1), F(3.9, -0.6), F(5.6, 0), F(3.9, 0.6), F(1.6, 1.1), F(-0.4, 0)], 3), true));
      rose += solid(pen([F(1.0, -0.5), F(2.2, -1.9), F(3.7, -2.6), F(4.2, -1.9)], 0.85, { profile: SWELL, min: 0.2, r }) + pen([F(1.0, 0.5), F(2.2, 1.9), F(3.7, 2.6), F(4.2, 1.9)], 0.85, { profile: SWELL, min: 0.2, r }));
      rose += solid(pen([F(0.8, -1.5), F(0.8, 1.5)], 0.6, { profile: EVEN, straight: true, r }));
      // The middle: a boss.
      rose += `<circle cx="${RC.x}" cy="${RC.y}" r="2.1" fill="${PAPER}" stroke="${LAC}" stroke-width="0.5"/><circle cx="${RC.x}" cy="${RC.y}" r="0.7" fill="${LAC}"/>`;
      // The sockets the points came out of: torn stubs.
      let stubs = '';
      for (const { i } of fallen) {
        const k = kite(i);
        const m1 = pt(k[0].x + (k[2].x - k[0].x) * 0.15, k[0].y + (k[2].y - k[0].y) * 0.15);
        stubs += poly([k[1], pt(m1.x + jit(r) * 0.3, m1.y + jit(r) * 0.3), k[3]]);
      }
      rose += lines(stubs, 0.32);
      out += rose;
      // The fallen points, on their way down. The lowest is already going under.
      let falling = '';
      for (const { f, k } of fallen) {
        if (f.sink !== undefined) {
          const sink = f.sink;
          const shown = above(k, sink);
          const black = above([k[0], k[2], k[3]], sink);
          if (shown.length > 2) falling += solid(poly(shown, true), PAPER) + (black.length > 2 ? solid(poly(black, true)) : '') + solid(pen([...shown, shown[0]], 0.45, { profile: EVEN, straight: true, min: 0.8, r }));
          const xs = shown.filter((p) => Math.abs(p.y - sink) < 0.01).map((p) => p.x);
          const x0 = xs.length ? Math.min(...xs) : k[2].x - 1;
          const x1 = xs.length ? Math.max(...xs) : k[2].x + 1;
          let w = `M${n1(x0 - 4.2)} ${n1(sink)}q0.9 -0.7 1.8 0t1.8 0`;
          w += `M${n1(x1 + 0.4)} ${n1(sink)}q0.9 -0.7 1.8 0t1.8 0`;
          w += curve(circlePts(0, 0, 1, 15, 165, 8).map((c) => pt((x0 + x1) / 2 + c.x * ((x1 - x0) / 2 + 2.8), sink + 0.6 + c.y * 1.4)));
          w += curve(circlePts(0, 0, 1, 25, 155, 8).map((c) => pt((x0 + x1) / 2 + c.x * ((x1 - x0) / 2 + 5.2), sink + 0.9 + c.y * 2.2)));
          falling += lines(w, 0.3);
        } else {
          falling += drawKite(k);
        }
      }
      // Pieces of the ring coming down with them, and crumbs.
      let bits = '';
      let bitTicks = '';
      for (const [b0, b1, dx, dy, spin] of FRAGS) {
        const m = ((b0 + b1) / 2 + TURN) * RAD;
        const cx = RC.x + Math.cos(m) * RR * 0.595;
        const cy = RC.y + Math.sin(m) * RR * 0.595;
        const c = Math.cos(spin * RAD);
        const s = Math.sin(spin * RAD);
        const T = (p: Pt) => pt(cx + (p.x - cx) * c - (p.y - cy) * s + dx, cy + (p.x - cx) * s + (p.y - cy) * c + dy);
        const inner = circlePts(RC.x, RC.y, RR * 0.56, b0 + TURN, b1 + TURN, 6).map(T);
        const outer = circlePts(RC.x, RC.y, RR * 0.63, b0 + TURN, b1 + TURN, 6).map(T);
        falling += solid(poly([...inner, ...[...outer].reverse()], true), PAPER);
        bits += curve(inner) + curve(outer) + poly([inner[0], outer[0]]) + poly([inner[6], outer[6]]);
        for (let a = Math.ceil((b0 + TURN) / 5.625) * 5.625; a < b1 + TURN; a += 5.625) {
          const d = dir(a);
          bitTicks += poly([T(pt(RC.x + d.x * RR * 0.56, RC.y + d.y * RR * 0.56)), T(pt(RC.x + d.x * RR * 0.63, RC.y + d.y * RR * 0.63))]);
        }
      }
      falling += lines(bits, 0.36) + lines(bitTicks, 0.22);
      falling += dots(stipple(RC.x + 2, RC.y + 19, 9, 6, 16, sub(r), 0.9), 0.42);
      out += falling;
    }
    // ── Soundings, in fathoms, where the lead went down: deeper as the chart goes out to sea.
    let depths = '';
    for (const [x, y, d] of SOUNDINGS) depths += `<text x="${x}" y="${y}">${d}</text>`;
    out += `<g font-family="IM Fell English, serif" font-style="italic" font-size="2.9" fill="${LAC}" text-anchor="middle">${depths}</g>`;

    // ── The chart's own border, graduated, inside the plate's.
    const NL = 1.9;
    let gr = '';
    const xs0 = IMG.x + NL;
    const xs1 = IMG_R - NL;
    const ys0 = IMG.y + NL;
    const ys1 = IMG_B - NL;
    for (let x = xs0, n = 0; x < xs1 - 0.1; x += 5.8, n++) {
      const x2 = Math.min(xs1, x + 5.8);
      if (n % 2 === 0) gr += `M${n2(x)} ${n2(IMG.y + 0.95)}H${n2(x2)}M${n2(x)} ${n2(IMG_B - 0.95)}H${n2(x2)}`;
    }
    for (let y = ys0, n = 0; y < ys1 - 0.1; y += 5.8, n++) {
      const y2 = Math.min(ys1, y + 5.8);
      if (n % 2 === 0) gr += `M${n2(IMG.x + 0.95)} ${n2(y)}V${n2(y2)}M${n2(IMG_R - 0.95)} ${n2(y)}V${n2(y2)}`;
    }
    out += `<rect x="${IMG.x}" y="${IMG.y}" width="${IMG.w}" height="${NL}" fill="${PAPER}"/><rect x="${IMG.x}" y="${IMG_B - NL}" width="${IMG.w}" height="${NL}" fill="${PAPER}"/>`;
    out += `<rect x="${IMG.x}" y="${IMG.y}" width="${NL}" height="${IMG.h}" fill="${PAPER}"/><rect x="${IMG_R - NL}" y="${IMG.y}" width="${NL}" height="${IMG.h}" fill="${PAPER}"/>`;
    out += lines(gr, 1.0, LAC, ' stroke-linecap="butt"');
    out += lines(`M${n2(xs0)} ${n2(ys0)}H${n2(xs1)}V${n2(ys1)}H${n2(xs0)}Z`, 0.4);
    return out;
  },
};
