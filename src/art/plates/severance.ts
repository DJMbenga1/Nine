import { INK } from '../palette';
import { jit, type Pt, type Rand } from '../rough';
import { EVEN, SWELL, TAPER, circlePts, curve, dots, inPoly, lines, n2, noise2, pen, poly, poly1, pt, rowsBetween, smooth, solid, spline, stipple, toneLines, toneRows } from '../ink';
import { sub } from '../motifs';
import { IMG, IMG_B, IMG_R, type PlateDef } from './frame';

/**
 * The Snapped Threads. A natural-history close-up: a garden spider's web, hung with dew, spun in a gap
 * of a hawthorn hedge above the coping of a garden wall, with the low sun behind it. The web is square,
 * three squares and their four spokes, a mill board, and the dew stands on its points like stones. One
 * strand in eight is snapped and curled back, and the beads on them have run down to the ends and
 * stopped. The spider has borrowed a needle and is mending one. The practitioner's hand is coming away
 * in a hurry with a thread stuck to the finger. The sun throws the web down on the coping, and in the
 * shadow every thread is whole.
 */

const PAPER = INK.bone;
const LAC = INK.lacquer;
const RAD = Math.PI / 180;

/* ───────────── small geometry ───────────── */

const lerp = (a: Pt, b: Pt, t: number): Pt => pt(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t);
const plus = (a: Pt, b: Pt): Pt => pt(a.x + b.x, a.y + b.y);
const dist = (a: Pt, b: Pt) => Math.hypot(b.x - a.x, b.y - a.y);
const disc = (cx: number, cy: number, rr: number) => `M${n2(cx - rr)} ${n2(cy)}a${n2(rr)} ${n2(rr)} 0 1 0 ${n2(2 * rr)} 0a${n2(rr)} ${n2(rr)} 0 1 0 ${n2(-2 * rr)} 0Z`;
const oval = (cx: number, cy: number, rx: number, ry: number) => `M${n2(cx - rx)} ${n2(cy)}a${n2(rx)} ${n2(ry)} 0 1 0 ${n2(2 * rx)} 0a${n2(rx)} ${n2(ry)} 0 1 0 ${n2(-2 * rx)} 0Z`;
const lengthOf = (pts: readonly Pt[]) => pts.reduce((s, p, i) => (i ? s + dist(pts[i - 1], p) : 0), 0);
function at(pts: readonly Pt[], s: number): Pt {
  let left = s;
  for (let i = 1; i < pts.length; i++) {
    const l = dist(pts[i - 1], pts[i]);
    if (left <= l) return lerp(pts[i - 1], pts[i], l ? left / l : 0);
    left -= l;
  }
  return pts[pts.length - 1];
}
function bbox(pts: readonly Pt[], pad = 1): [number, number, number, number] {
  const xs = pts.map((p) => p.x);
  const ys = pts.map((p) => p.y);
  const x0 = Math.min(...xs);
  const y0 = Math.min(...ys);
  return [x0 - pad, y0 - pad, Math.max(...xs) - x0 + pad * 2, Math.max(...ys) - y0 + pad * 2];
}

/* ───────────── the coping, and the sun behind the hedge ───────────── */

/** The coping's back edge, where the hedge stands, and its worn front edge. */
const BACK = 150;
const FRONT = 196;
/**
 * The sun is low behind the hedge and a little to the left, so everything in the hedge throws its
 * shadow forward onto the coping: the higher a thing hangs, the nearer to us its shadow falls.
 */
const onStone = (p: Pt): Pt => {
  const h = BACK - p.y;
  return pt(p.x + h * 0.3, BACK + h * 0.4);
};
/** The place in the hedge whose shadow falls here on the coping. */
const fromStone = (x: number, y: number): Pt => {
  const h = (y - BACK) / 0.4;
  return pt(x - h * 0.3, BACK - h);
};

/* ───────────── the web: a mill board, turned a little in the hedge ───────────── */

const C = pt(82, 93);
const HALF = 38;
const TURN = -3 * RAD;
const W = (x: number, y: number): Pt => pt(C.x + x * Math.cos(TURN) - y * Math.sin(TURN), C.y + x * Math.sin(TURN) + y * Math.cos(TURN));
const SQ: [number, number][] = [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]];
const PTS: Pt[] = [];
for (let ring = 0; ring < 3; ring++) for (const [a, b] of SQ) PTS.push(W(a * HALF * (1 - ring / 3), b * HALF * (1 - ring / 3)));
const SEGS: [number, number][] = [];
for (let ring = 0; ring < 3; ring++) for (let i = 0; i < 8; i++) SEGS.push([ring * 8 + i, ring * 8 + ((i + 1) % 8)]);
for (const i of [1, 3, 5, 7]) SEGS.push([i, 8 + i], [8 + i, 16 + i]);

/** The four strands of thirty-two that are cut. */
const CUT_RIGHT = 2; // the outer right side, its upper half, which went when the finger pulled
const CUT_MILL = 5; // the outer foot, its left half, under three drops that still make a mill
const CUT_MIDDLE = 12; // the middle square's foot, its right half
const MENDING = 16; // the inner top, its left half, where the spider is at work
const CUT = new Set([CUT_RIGHT, CUT_MILL, CUT_MIDDLE, MENDING]);
/** The large drops, standing on the points like stones. Three of them make a mill along the cut foot. */
const STONES = new Set([0, 4, 5, 6, 9, 11, 14, 18, 20]);

/* ───────────── the hand, coming away ───────────── */

const TIP = pt(141, 111);
const HAND_A = 36 * RAD;
const HAND_K = 1.1;
const H = (x: number, y: number): Pt => pt(TIP.x + HAND_K * (x * Math.cos(HAND_A) - y * Math.sin(HAND_A)), TIP.y + HAND_K * (x * Math.sin(HAND_A) + y * Math.cos(HAND_A)));
const toHand = (x: number, y: number): Pt => {
  const dx = (x - TIP.x) / HAND_K;
  const dy = (y - TIP.y) / HAND_K;
  return pt(dx * Math.cos(HAND_A) + dy * Math.sin(HAND_A), -dx * Math.sin(HAND_A) + dy * Math.cos(HAND_A));
};
const HS = (pts: readonly [number, number][]) => pts.map(([x, y]) => H(x, y));
/** The hand is nearer to us than the web, so its shadow falls nearer still: off the front of the stone. */
const handOnStone = (p: Pt): Pt => plus(onStone(p), pt(5, 30));

/** The point the finger took with it: dragged a little way toward the hand. */
const DRAGGED = 3;
const DRAG_TO = (() => {
  const p = PTS[DRAGGED];
  const d = dist(p, TIP);
  return pt(p.x + ((TIP.x - p.x) / d) * 6.6, p.y + ((TIP.y - p.y) / d) * 6.6);
})();
const WEB = PTS.map((p, i) => (i === DRAGGED ? DRAG_TO : p));

/** The mend, on the inner square's top: its two ends, the way across it, and the needle at it. */
const M0 = WEB[SEGS[MENDING][0]];
const M1 = WEB[SEGS[MENDING][1]];
const MN = pt(-(M1.y - M0.y) / dist(M0, M1), (M1.x - M0.x) / dist(M0, M1));
const NEEDLE_TIP = plus(lerp(M0, M1, 0.62), pt(MN.x * 1.2, MN.y * 1.2));
const EYE = pt(NEEDLE_TIP.x + Math.cos(101 * RAD) * 18, NEEDLE_TIP.y + Math.sin(101 * RAD) * 18);

/* ───────────── the hedge ───────────── */

const BRANCH: Pt[] = [pt(2, 58), pt(18, 49), pt(36, 41), pt(56, 34), pt(78, 28), pt(100, 22), pt(122, 16), pt(148, 9)];
const BRANCH_PATH = spline(BRANCH, 5);
function branchY(x: number): number {
  const p = BRANCH_PATH;
  if (x <= p[0].x) return p[0].y;
  for (let i = 1; i < p.length; i++) if (x <= p[i].x) return p[i - 1].y + ((p[i].y - p[i - 1].y) * (x - p[i - 1].x)) / (p[i].x - p[i - 1].x || 1);
  return p[p.length - 1].y;
}
const ragged = noise2(57, 7);
/** The hedge: a dark corner over the branch's root, and the left side down to the coping. */
const inHedge = (x: number, y: number) => {
  const rag = (ragged(x, y) - 0.5) * 10;
  if (y < branchY(x) - 1.5 + rag && y < 66 - x * 0.95 + rag) return true;
  return y < BACK + 2 && x < 27 + rag * 0.8 + 4 * Math.sin(y * 0.09);
};
/** Shoots off the branch: one climbing out of the picture, one hanging into the gap. */
const SHOOTS: Pt[][] = [[pt(64, 32), pt(69, 25), pt(76, 18), pt(80, 12)], [pt(108, 20), pt(113, 26), pt(115.5, 33)]];

/** A hawthorn leaf: a wedge at the stalk, two rounded lobes a side cut nearly to the rib, and an end lobe. */
function leafShape(base: Pt, angle: number, len: number, r: Rand): { outline: Pt[]; rib: Pt[]; veins: Pt[][] } {
  const c = Math.cos(angle * RAD);
  const s = Math.sin(angle * RAD);
  const L = (u: number, v: number) => pt(base.x + (u * c - v * s) * len, base.y + (u * s + v * c) * len);
  const side: [number, number][] = [[0.1, 0.05], [0.22, 0.15], [0.32, 0.27], [0.4, 0.31], [0.44, 0.25], [0.41, 0.13], [0.52, 0.19], [0.61, 0.29], [0.68, 0.28], [0.69, 0.2], [0.66, 0.11], [0.76, 0.15], [0.85, 0.17], [0.92, 0.1]];
  const k1 = 0.88 + r() * 0.22;
  const k2 = 0.84 + r() * 0.24;
  const right = side.map(([u, v]) => L(u, v * k1));
  const left = side.map(([u, v]) => L(u, -v * k2)).reverse();
  const outline = spline([L(0.02, 0), ...right, L(1, 0), ...left, L(0.02, 0)], 2);
  const rib = [L(-0.16, 0), L(0.5, jit(r) * 0.02), L(0.96, 0)];
  const veins = [[0.16, 0.38, 0.27], [0.4, 0.62, 0.26], [0.64, 0.83, 0.15]].flatMap(([u0, u1, v]) => [[L(u0, 0), L(u1, v * k1)], [L(u0, 0), L(u1, -v * k2)]]);
  return { outline, rib, veins };
}
/**
 * Leaves: [stalk, angle, length, how]. 'lit' leaves catch the sun in the dark of the hedge; 'dark'
 * ones stand against the bright gap in silhouette.
 */
type LeafHow = 'lit' | 'dark';
const LEAVES: [Pt, number, number, LeafHow][] = [
  // in the dark corner, catching the sun
  [pt(19, 42), 238, 12.5, 'lit'], [pt(31, 31), 292, 11, 'lit'], [pt(17, 29), 200, 10, 'lit'],
  // down the left side
  [pt(22, 72), 196, 12, 'lit'], [pt(20, 118), 186, 12, 'lit'], [pt(23, 96), 152, 11, 'lit'],
  // on the branch and its shoots, against the light
  [pt(47, 37), 282, 11, 'dark'], [pt(57, 34), 104, 11.5, 'dark'], [pt(76, 18), 300, 10, 'dark'], [pt(71, 23), 214, 9, 'dark'],
  [pt(90, 25), 66, 10, 'dark'], [pt(99, 22), 262, 9.5, 'dark'], [pt(115.5, 33), 92, 9.5, 'dark'], [pt(112, 25), 20, 8.5, 'dark'],
  [pt(132, 13), 300, 8.5, 'dark'],
  // at the edge of the gap on the left
  [pt(26, 84), 14, 11.5, 'dark'], [pt(25, 131), -18, 12, 'dark'], [pt(27, 108), 34, 10, 'dark'],
];

/* ───────────── strands, cut ends and dew ───────────── */

/** A strand between two points: a quadratic, sagging a little under its dew. */
interface Strand { a: Pt; c: Pt; b: Pt }
const strand = (a: Pt, b: Pt, k = 0.025): Strand => ({ a, b, c: pt((a.x + b.x) / 2, (a.y + b.y) / 2 + 2 * Math.abs(b.x - a.x) * k) });
const xy = (p: Pt) => `${n2(p.x)} ${n2(p.y)}`;
const qd = ({ a, c, b }: Strand) => `M${xy(a)}Q${xy(c)} ${xy(b)}`;

/** Part of a circle, clockwise from `a0` to `a1` degrees. */
function arc(c: Pt, rr: number, a0: number, a1: number): string {
  const p = (a: number) => pt(c.x + Math.cos(a * RAD) * rr, c.y + Math.sin(a * RAD) * rr);
  return `M${xy(p(a0))}A${n2(rr)} ${n2(rr)} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${xy(p(a1))}`;
}
/**
 * The side of a drop turned from the sun, as an engraver cuts it: a crescent `d` thick at its middle
 * and coming to nothing at its horns, the space between the drop's own circle and the same circle
 * moved `d` toward the light.
 */
function crescent(c: Pt, rr: number, d: number): string {
  const L = -Math.SQRT1_2; // toward the sun, up and to the left, on both axes
  const m = pt(c.x + (L * d) / 2, c.y + (L * d) / 2);
  const h = Math.sqrt(rr * rr - (d * d) / 4);
  const p1 = pt(m.x - L * h, m.y + L * h);
  const p2 = pt(m.x + L * h, m.y - L * h);
  const R = `${n2(rr)} ${n2(rr)}`;
  return `M${xy(p1)}A${R} 0 1 1 ${xy(p2)}A${R} 0 0 0 ${xy(p1)}Z`;
}

/**
 * A cut end: it sets off toward where it was going, sinks under its dew, and curls back on itself at
 * the end, as cut thread does.
 */
function snapped(from: Pt, toward: Pt, len: number, curl: number, droop: number, r: Rand): Pt[] {
  let a = Math.atan2(toward.y - from.y, toward.x - from.x);
  const n = 18;
  const ds = len / n;
  const out = [from];
  let p = from;
  for (let i = 1; i <= n; i++) {
    const t = i / n;
    let da = Math.PI / 2 - a;
    while (da > Math.PI) da -= Math.PI * 2;
    while (da < -Math.PI) da += Math.PI * 2;
    a += (da * droop * t) / n;
    a += ((curl * 3.3 * t ** 2.6) / n) * (1 + jit(r) * 0.1);
    p = pt(p.x + Math.cos(a) * ds, p.y + Math.sin(a) * ds);
    out.push(p);
  }
  return out;
}
/** Every third point of a cut end: enough for the pen to follow it through. */
const sparse = (pts: readonly Pt[]) => pts.filter((_, i) => i % 3 === 0);

/** On a cut end the dew has run down to the curl and stopped there, and will go no farther. */
function beadsRunDown(pts: readonly Pt[], r: Rand): { c: Pt; rr: number }[] {
  const total = lengthOf(pts);
  return [0.32, 0.6, 0.76, 0.9].map((m, k) => ({ c: at(pts, total * (m + jit(r) * 0.02)), rr: k === 3 ? 0.95 + r() * 0.15 : 0.32 + k * 0.1 + r() * 0.05 }));
}
/**
 * The dew on a whole strand, strung along it by the pen itself: a bead, then a gap, unevenly, and
 * never a bead on the point where a drop will sit.
 */
const DEW = '0 3.6 0 2.5 0 3.1 0 2.3 0 3.4 0 2.7 0 3.8 0 2.4 0 2.9';
const MOOR_DEW = '0 5.2 0 3.9 0 6.4 0 4.6';

/** A tapering limb or stem: its two edges and its middle. */
function tube(center: readonly Pt[], w0: number, w1: number): { a: Pt[]; b: Pt[]; path: Pt[] } {
  const path = spline(center, 5);
  const n = path.length;
  const a: Pt[] = [];
  const b: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const p = path[Math.max(0, i - 1)];
    const q = path[Math.min(n - 1, i + 1)];
    const len = Math.hypot(q.x - p.x, q.y - p.y) || 1;
    const nx = -(q.y - p.y) / len;
    const ny = (q.x - p.x) / len;
    const w = (w0 + (w1 - w0) * (i / (n - 1))) / 2;
    a.push(pt(path[i].x + nx * w, path[i].y + ny * w));
    b.push(pt(path[i].x - nx * w, path[i].y - ny * w));
  }
  return { a, b, path };
}

/* ───────────── the plate ───────────── */

export const plate: PlateDef | null = {
  accent: 'lapis',
  draftNote: 'The shadow has not been told.',
  note: { x: IMG.x + 2, y: IMG_B + 14, rotate: -1.1 },
  draw(r: Rand, accent: string) {
    let out = '';
    const branch = tube(BRANCH, 8.5, 2.8);
    const leaves = LEAVES.map(([b, a, l]) => leafShape(b, a, l, sub(r)));
    const haze = noise2(77, 34);
    const grain = noise2(19, 5);

    // ── Through the gap: the far side of the garden in the morning haze, brightest where the sun is
    // low behind the hedge.
    const bgTone = (x: number, y: number) => {
      if (inHedge(x, y)) return 0;
      const glow = Math.exp(-(((x - 56) / 56) ** 2 + ((y - 40) / 44) ** 2));
      return 0.28 + 0.15 * smooth(60, BACK, y) + 0.06 * smooth(100, 186, x) - 0.28 * glow + 0.12 * (haze(x, y) - 0.5);
    };
    out += toneRows(rowsBetween(IMG.y - 0.5, BACK - 0.6, 1.2, 1.2, sub(r)), IMG.x - 1, IMG_R + 1, bgTone, { r: sub(r), step: 1.0, wave: 0.18 });

    // ── The hedge: deep shade, cut close, and its twigs.
    out += toneLines([IMG.x - 1, IMG.y - 1, 60, BACK - IMG.y + 3], 118, 0.95, (x, y) => (inHedge(x, y) ? 0.72 + 0.22 * grain(x, y) : 0), { r: sub(r), wave: 0.12, step: 0.8 });
    out += toneLines([IMG.x - 1, IMG.y - 1, 60, BACK - IMG.y + 3], 62, 1.5, (x, y) => (inHedge(x, y) && x < 22 ? 0.5 : 0), { r: sub(r), wave: 0.1 });
    let twigs = '';
    for (const t of [[pt(30, 44), pt(26, 33), pt(24, 22), pt(20, 12)], [pt(8, 40), pt(20, 34), pt(34, 26), pt(44, 18)], [pt(10, 70), pt(18, 90), pt(16, 112), pt(21, 140)]]) {
      twigs += pen(t, 1.6, { profile: (u) => 1 - u * 0.6, min: 0.3, r: sub(r) });
    }
    for (const t of SHOOTS) twigs += pen(t, 2.0, { profile: (u) => 1 - u * 0.65, min: 0.3, r: sub(r) });
    out += solid(twigs);

    // The leaves.
    for (const [k, lf] of leaves.entries()) {
      const [lb, ang, , how] = LEAVES[k];
      const edge = poly1(lf.outline) + 'Z';
      let veins = curve(lf.rib);
      for (const v of lf.veins) veins += poly(v);
      if (how === 'dark') {
        out += solid(edge, LAC, ` stroke="${PAPER}" stroke-width="0.5" paint-order="stroke"`);
        out += lines(veins, 0.24, PAPER, ' opacity="0.5"');
        continue;
      }
      const inside = inPoly(lf.outline);
      out += solid(edge, PAPER);
      const ca = Math.cos(ang * RAD);
      const sa = Math.sin(ang * RAD);
      out += toneLines(bbox(lf.outline, 0), ang + 62, 0.7, (x, y) => {
        if (!inside(x, y)) return 0;
        const v = -(x - lb.x) * sa + (y - lb.y) * ca; // across the leaf
        const far = v * (ca * 0.71 - sa * 0.71) < 0; // the half turned from the sun
        return far ? 0.52 : 0.06;
      }, { r: sub(r), wave: 0 });
      out += lines(veins, 0.28) + lines(edge, 0.5);
    }

    // The branch, against the light: dark bark, a rim of sun along its top, paper nicks and thorns.
    const shape = [...branch.a, ...[...branch.b].reverse()];
    out += solid(poly(shape, true));
    const rim = branch.b.slice(6).map((p, i) => lerp(p, branch.a[i + 6], 0.13));
    out += solid(pen(rim, 0.8, { profile: SWELL, min: 0.25, r: sub(r), steps: 1 }), PAPER, ' opacity="0.95"');
    let flecks = '';
    for (let i = 4; i < branch.path.length - 2; i += 1) {
      if (r() < 0.45) continue;
      const p = lerp(branch.b[i], branch.a[i], 0.2 + r() * 0.16);
      const q = branch.path[i + 1];
      const dx = q.x - branch.path[i].x;
      const dy = q.y - branch.path[i].y;
      const l = Math.hypot(dx, dy) || 1;
      const len = 0.6 + r() * 1.6;
      flecks += `M${n2(p.x)} ${n2(p.y)}l${n2((dx / l) * len)} ${n2((dy / l) * len + 0.2)}`;
    }
    out += lines(flecks, 0.26, PAPER, ' opacity="0.7"');
    for (const u of [0.28, 0.6]) {
      const k = Math.round(u * (branch.path.length - 1));
      const c = lerp(branch.b[k], branch.a[k], 0.42);
      out += lines(curve(circlePts(c.x, c.y, 1.3, 160, 340, 6)), 0.3, PAPER, ' opacity="0.6"');
    }
    let thorns = '';
    for (const [u, side, len, lean] of [[0.22, 1, 6, 50], [0.47, 1, 5.4, 46], [0.64, 1, 4.6, 54], [0.82, 1, 4, 52], [0.34, -1, 4.6, 58], [0.56, -1, 5, 62], [0.76, -1, 4, 60]] as const) {
      const i = Math.round(u * (branch.path.length - 1));
      const base = side > 0 ? branch.a[i] : branch.b[i];
      const q = branch.path[Math.min(branch.path.length - 1, i + 1)];
      const ang = Math.atan2(q.y - branch.path[i].y, q.x - branch.path[i].x) + side * lean * RAD;
      thorns += pen([base, pt(base.x + Math.cos(ang) * len, base.y + Math.sin(ang) * len)], 1.7, { profile: TAPER, min: 0.02, straight: true, r: sub(r) });
    }
    out += solid(thorns);
    // A drop on the point of a thorn, which has nowhere to go.
    {
      const i = Math.round(0.47 * (branch.path.length - 1));
      const q = branch.path[i + 1];
      const ang = Math.atan2(q.y - branch.path[i].y, q.x - branch.path[i].x) + 46 * RAD;
      const tip = pt(branch.a[i].x + Math.cos(ang) * 5.4, branch.a[i].y + Math.sin(ang) * 5.4 + 1.3);
      out += solid(disc(tip.x, tip.y, 1.35), PAPER) + `<path d="${disc(tip.x + 0.1, tip.y + 0.1, 1.05)}" fill="${accent}" opacity="0.6"/>` + lines(disc(tip.x, tip.y, 1.05), 0.3) + solid(disc(tip.x - 0.35, tip.y - 0.35, 0.3), PAPER);
    }

    // ── The coping: a long stone, sunlit, and the shadows the sun has thrown forward onto it.
    const stoneTone = (x: number, y: number) => {
      const src = fromStone(x, y);
      let v = 0.09 + 0.1 * haze(x * 2.2, y * 4) + 0.18 * (1 - smooth(BACK, BACK + 8, y));
      if (inHedge(src.x, src.y)) v = Math.max(v, 0.52);
      return v;
    };
    out += toneRows(rowsBetween(BACK + 0.5, FRONT - 0.8, 0.95, 1.7, sub(r)), IMG.x - 1, IMG_R + 1, stoneTone, { r: sub(r), step: 1.1, wave: 0.1 });
    // Its joints, and lichen.
    out += lines(`M28 ${BACK}L23 ${FRONT}M163 ${BACK}L169.5 ${FRONT}`, 0.5);
    out += dots(stipple(44, BACK + 40, 6, 2, 26, sub(r), 1.2) + stipple(178, BACK + 31, 5, 2, 18, sub(r), 1.2) + stipple(152, BACK + 42, 4, 1.4, 12, sub(r), 1.2) + stipple(36, BACK + 12, 3, 1, 10, sub(r), 1.2), 0.45);
    // The web's shadow: every thread of it, whole. Only the top of the stone takes it.
    out += `<clipPath id="§cope"><rect x="${IMG.x - 1}" y="${BACK}" width="${IMG.w + 2}" height="${FRONT - BACK - 0.6}"/></clipPath><g clip-path="url(#§cope)">`;
    let shade = '';
    for (const [i, j] of SEGS) shade += qd(strand(onStone(WEB[i]), onStone(WEB[j]), 0.01));
    const moorings: [Pt, Pt][] = [
      [WEB[0], pt(34, 40.5)], [WEB[1], pt(80, 28.5)], [WEB[2], pt(126, 15)], [WEB[7], pt(26, 92)],
      [WEB[6], pt(36, BACK)], [WEB[5], pt(86, BACK)], [WEB[4], pt(132, BACK)],
    ];
    for (const [a, b] of moorings) shade += `M${xy(onStone(a))}L${xy(onStone(b))}`;
    shade += `M${xy(onStone(DRAG_TO))}L${xy(handOnStone(TIP))}`;
    out += lines(shade, 1.3, LAC, ' opacity="0.08"') + lines(shade, 0.5, LAC, ' opacity="0.62"');
    // The drops throw round shadows, each with a bright point in it where the drop gathers the sun.
    let dropShade = '';
    let dropLight = '';
    WEB.forEach((p, i) => {
      const q = onStone(p);
      const big = STONES.has(i);
      dropShade += oval(q.x, q.y, big ? 2.6 : 1.05, big ? 1.2 : 0.5);
      if (big) dropLight += oval(q.x + 0.3, q.y + 0.1, 0.8, 0.36);
    });
    // And the spider's, mending a thread whose shadow was never broken, and her needle's.
    let spiderShade = `M${xy(onStone(EYE))}L${xy(onStone(NEEDLE_TIP))}`;
    for (const l of SPIDER.legs) spiderShade += poly(l.map(onStone));
    for (const b of SPIDER.body) dropShade += poly(b.map(onStone), true);
    out += lines(spiderShade, 0.6, LAC, ' opacity="0.55"') + solid(dropShade, LAC, ' opacity="0.5"') + solid(dropLight, PAPER);
    out += '</g>';

    // The front of the coping, in its own shade, its worn edge catching the light; the drip under it;
    // and the wall below, brick in deep shade.
    const FACE = FRONT + 8;
    out += toneLines([IMG.x - 1, FRONT + 1.4, IMG.w + 2, FACE - FRONT - 1.4], 90, 1.1, (x) => 0.5 + 0.36 * grain(x * 1.7, 3) + 0.1 * smooth(160, 186, x), { r: sub(r), wave: 0 });
    const brick = (x: number, y: number) => {
      if (y < FACE + 2.2) return 0.95;
      const row = Math.floor((y - FACE - 2.2) / 5.4);
      const fy = y - FACE - 2.2 - row * 5.4;
      const fx = (x + (row % 2) * 11 + 4) % 22;
      if (fy < 1.0 || fx < 1.2) return 0.25;
      const which = Math.floor((x + (row % 2) * 11 + 4) / 22) * 7 + row * 13;
      return 0.74 + 0.16 * (((which * 37) % 11) / 10);
    };
    out += toneRows(rowsBetween(FACE, IMG_B + 1, 0.95, 0.95), IMG.x - 1, IMG_R + 1, brick, { r: sub(r), step: 0.6, wave: 0 });
    out += lines(`M23 ${FRONT + 1.4}V${FACE}M169.5 ${FRONT + 1.4}V${FACE}`, 0.5);
    out += solid(pen([pt(IMG.x - 2, FRONT + 0.2), pt(60, FRONT - 0.3), pt(120, FRONT + 0.2), pt(IMG_R + 2, FRONT - 0.2)], 1.2, { profile: EVEN, min: 0.6, r: sub(r) }));
    out += solid(pen([pt(IMG.x - 2, FACE), pt(80, FACE + 0.3), pt(IMG_R + 2, FACE)], 1.0, { profile: EVEN, min: 0.6, r: sub(r) }));

    // ── The web: its strands, the cut ends, the moorings, and the one the finger is pulling.
    const threads: Strand[] = [];
    const ends: Pt[][] = [];
    for (const [k, [i, j]] of SEGS.entries()) {
      const a = WEB[i];
      const b = WEB[j];
      if (!CUT.has(k)) { threads.push(strand(a, b, i === DRAGGED || j === DRAGGED ? 0.006 : 0.025)); continue; }
      if (k === MENDING) continue;
      const l = dist(a, b);
      if (k === CUT_RIGHT) ends.push(snapped(a, b, l * 0.3, -1.5, 1.5, sub(r)), snapped(b, a, l * 0.22, 1.7, 0.15, sub(r)));
      else if (k === CUT_MILL) ends.push(snapped(a, b, l * 0.3, 1.5, 1.0, sub(r)), snapped(b, a, l * 0.26, -1.5, 1.0, sub(r)));
      else ends.push(snapped(a, b, l * 0.32, -1.4, 1.0, sub(r)), snapped(b, a, l * 0.26, 1.4, 1.0, sub(r)));
    }
    // The mend: two ends drawn straight again, overlapping, and whipped together with cotton.
    const [m0, m1, mn] = [M0, M1, MN];
    threads.push(strand(m0, lerp(m0, m1, 0.6), 0), strand(plus(lerp(m0, m1, 0.38), pt(mn.x * 0.55, mn.y * 0.55)), plus(m1, pt(mn.x * 0.15, mn.y * 0.15)), 0));
    let silk = qd(strand(DRAG_TO, TIP, 0));
    for (const t of threads) silk += qd(t);
    let moor = '';
    for (const [a, b] of moorings) moor += qd(strand(a, b, 0.01));
    let endPath = '';
    for (const e of ends) endPath += curve(sparse(e));

    // First the paper the web is reserved from, a thread of bare paper under every strand; then the
    // silk, and the dew strung along it.
    out += lines(silk + endPath + moor, 1.45, PAPER);
    out += lines(silk, 0.42) + lines(moor, 0.34);
    let endInk = '';
    for (const e of ends) endInk += pen(sparse(e), 0.8, { profile: (t) => 1 - t * 0.4, min: 0.35, r: sub(r), steps: 2 });
    out += solid(endInk);
    const strung = (d: string, dew: string, w: number) =>
      lines(d, w, LAC, ` stroke-dasharray="${dew}" stroke-dashoffset="0.01"`) + lines(d, w - 0.44, PAPER, ` stroke-dasharray="${dew}" stroke-dashoffset="0.01"`);
    out += strung(silk, DEW, 1.08) + strung(moor, MOOR_DEW, 0.86);

    // The whipping on the mend: cotton wound round the two ends where they overlap, a little spindle.
    {
      const mid = (t: number, k: number) => {
        const w = 1.05 * Math.sin(Math.PI * Math.min(1, Math.max(0, (t - 0.38) / 0.26))) ** 0.7 + 0.25;
        return plus(lerp(m0, m1, t), pt(mn.x * (0.25 + w * k), mn.y * (0.25 + w * k)));
      };
      const ts = [0.38, 0.42, 0.46, 0.5, 0.54, 0.58, 0.62, 0.64];
      const spindle = [...ts.map((t) => mid(t, -1)), ...[...ts].reverse().map((t) => mid(t, 1))];
      out += solid(poly(spline([...spindle, spindle[0]], 2), true), PAPER, ` stroke="${LAC}" stroke-width="0.32" stroke-linejoin="round"`);
      let turns = '';
      for (let k = 0; k < 6; k++) {
        const t = 0.405 + k * 0.038;
        turns += curve([mid(t, -1), mid(t + 0.02, 0), mid(t + 0.035, 1)]);
      }
      out += lines(turns, 0.3);
    }

    // On the cut ends the dew has run down and stopped. On every point a drop, the large ones like
    // stones; one shaken off the dragged point, falling; and three flung off by the jerk of the hand.
    const runs: { c: Pt; rr: number }[] = [];
    const smalls: { c: Pt; rr: number }[] = [];
    for (const e of ends) {
      const run = beadsRunDown(e, r);
      runs.push(...run.slice(0, -1));
      smalls.push(run[run.length - 1]);
    }
    for (const c of [pt(TIP.x - 6.5, TIP.y - 9.5), pt(TIP.x - 2.6, TIP.y - 12.6), pt(TIP.x + 2.4, TIP.y - 11.2)]) smalls.push({ c, rr: 0.8 });
    const drops = WEB.map((p, i) => ({ c: p, rr: STONES.has(i) ? 2.7 + r() * 0.4 : 1.05 + r() * 0.3, big: STONES.has(i) }));
    const falling = [pt(DRAG_TO.x + 1.2, DRAG_TO.y + 9), pt(DRAG_TO.x + 1.9, DRAG_TO.y + 17)];

    const touch = (ps: readonly Pt[]) => ps.map((p) => `M${xy(p)}h0.01`).join('');
    out += dots(touch(runs.map((b) => b.c)), 1.7, PAPER) + dots(touch([...smalls.map((b) => b.c), ...falling]), 3.1, PAPER);
    out += dots(touch(drops.filter((d) => !d.big).map((d) => d.c)), 3.9, PAPER) + dots(touch(drops.filter((d) => d.big).map((d) => d.c)), 7.4, PAPER);
    // The colour, laid by hand on the drops only.
    let wash = '';
    for (const d of drops) wash += disc(d.c.x + 0.2, d.c.y + 0.15, d.rr * (d.big ? 1.04 : 0.95));
    for (const b of smalls) wash += disc(b.c.x + 0.1, b.c.y + 0.1, b.rr * 0.95);
    for (const f of falling) wash += disc(f.x, f.y, 0.8);
    out += `<path d="${wash}" fill="${accent}" opacity="0.62"/>`;
    // Each drop: a ring, heavier away from the sun; the dark hedge caught in its top; a glint; and the
    // light gathered low inside it.
    let ringBig = '';
    let ring = '';
    let shadow = '';
    let top = '';
    const glints: Pt[] = [];
    const sparks: Pt[] = [];
    let low = '';
    for (const b of runs) ring += disc(b.c.x, b.c.y, b.rr);
    for (const d of [...drops, ...smalls.map((b) => ({ ...b, big: false }))]) {
      const { c, rr, big } = d;
      if (big) {
        ringBig += disc(c.x, c.y, rr);
        shadow += crescent(c, rr, 0.5);
        top += arc(pt(c.x, c.y + rr * 0.1), rr * 0.74, 198, 342) + arc(pt(c.x, c.y + rr * 0.22), rr * 0.52, 212, 328);
        glints.push(pt(c.x - rr * 0.36, c.y - rr * 0.38));
        low += arc(c, rr * 0.64, 25, 115);
      } else {
        ring += disc(c.x, c.y, rr);
        shadow += crescent(c, rr, Math.min(0.3, rr * 0.26));
        sparks.push(pt(c.x - rr * 0.3, c.y - rr * 0.3));
      }
    }
    out += lines(ringBig, 0.34) + lines(ring, 0.22) + solid(shadow) + lines(top, 0.36) + dots(touch(glints), 1.45, PAPER) + dots(touch(sparks), 0.62, PAPER) + lines(low, 0.45, PAPER, ' opacity="0.9"');
    for (const [k, f] of falling.entries()) {
      out += `<ellipse cx="${n2(f.x)}" cy="${n2(f.y)}" rx="${k ? 0.7 : 0.85}" ry="${k ? 0.95 : 1.1}" fill="none" stroke="${LAC}" stroke-width="0.26"/>`;
    }
    // The arc the flung drops left by, a hair of a line.
    out += lines(curve([pt(TIP.x - 3, TIP.y - 4), pt(TIP.x - 6.2, TIP.y - 8), pt(TIP.x - 4.4, TIP.y - 12.4), pt(TIP.x + 0.2, TIP.y - 13.6), pt(TIP.x + 4.8, TIP.y - 11.2)]), 0.2, LAC, ' opacity="0.5" stroke-dasharray="0.7 1.3"');

    // ── The spider, mending, with a needle she did not make.
    const eye = EYE;
    // The cotton: from the last turn of the whipping, slack, and through the eye; its end hangs.
    const lastTurn = plus(lerp(m0, m1, 0.58), pt(mn.x * 1.5, mn.y * 1.5));
    out += lines(curve([lastTurn, pt(lastTurn.x - 3.2, lastTurn.y + 4), pt(eye.x - 3.6, eye.y - 5), pt(eye.x - 1.2, eye.y - 0.6), pt(eye.x + 0.3, eye.y + 0.4)]), 0.48);
    out += lines(curve([pt(eye.x + 0.2, eye.y + 0.3), pt(eye.x + 1.8, eye.y + 2.6), pt(eye.x + 1.2, eye.y + 5.2), pt(eye.x + 2.2, eye.y + 7.4)]), 0.45);
    out += spider(SPIDER, sub(r));
    out += needle(EYE, NEEDLE_TIP);

    // ── The hand, coming away, with the web on its finger.
    out += hand(sub(r));
    out += lines(curve([pt(TIP.x - 1.0, TIP.y - 0.7), pt(TIP.x + 0.7, TIP.y - 1.5), pt(TIP.x + 1.3, TIP.y + 0.3), pt(TIP.x - 0.1, TIP.y + 1.0), pt(TIP.x - 0.5, TIP.y - 0.6)]), 0.3);
    return out;
  },
};

/* ───────────── the spider and her needle ───────────── */

interface SpiderShape { c: Pt; heading: number; d: Pt; n: Pt; ceph: Pt; abd: Pt; legs: Pt[][]; palps: Pt[][]; body: Pt[][] }
const S = 1.22;

/** Where her parts are: the same for her and for her shadow. */
function spiderShape(c: Pt, heading: number, grip: [Pt, Pt]): SpiderShape {
  const d = pt(Math.cos(heading), Math.sin(heading));
  const n = pt(-d.y, d.x);
  const ceph = pt(c.x + d.x * 2.4 * S, c.y + d.y * 2.4 * S);
  const abd = pt(c.x - d.x * 3.4 * S, c.y - d.y * 3.4 * S);
  const go = (p: Pt, a: number, len: number) => pt(p.x + Math.cos(a) * len, p.y + Math.sin(a) * len);
  const legs: Pt[][] = [];
  // [angle off the heading, femur, the rest, how far the rest turns]: the first two pairs reach
  // forward, the third is short, the fourth reaches back.
  const pairs: [number, number, number, number][] = [[40, 6.0, 8.0, -26], [80, 5.8, 7.6, -16], [116, 4.4, 5.4, 18], [154, 6.0, 7.8, 26]];
  for (const side of [-1, 1]) {
    pairs.forEach(([off, f1, f2, bend], k) => {
      const base = pt(ceph.x + (n.x * side * 1.2 + d.x * (0.8 - k * 0.55)) * S, ceph.y + (n.y * side * 1.2 + d.y * (0.8 - k * 0.55)) * S);
      let knee = go(base, heading + side * off * RAD, f1 * S);
      let foot = go(knee, heading + side * (off + bend) * RAD, f2 * S);
      if (k === 0) {
        // The first pair has the needle, one leg crossed over the other.
        foot = grip[side < 0 ? 0 : 1];
        knee = plus(lerp(base, foot, 0.42), pt((n.x * side * 2.0 + d.x * 1.4) * S, (n.y * side * 2.0 + d.y * 1.4) * S));
      }
      legs.push([base, knee, plus(lerp(knee, foot, 0.5), pt(n.x * side * 0.6 * S, n.y * side * 0.6 * S)), foot]);
    });
  }
  // Palps, short, forward.
  const palps = [-1, 1].map((side) => {
    const base = pt(ceph.x + (d.x * 1.8 + n.x * side * 0.7) * S, ceph.y + (d.y * 1.8 + n.y * side * 0.7) * S);
    return [base, go(base, heading + side * 0.5, 2.2 * S)];
  });
  const ell = (p: Pt, rx: number, ry: number) => {
    const pts: Pt[] = [];
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2;
      pts.push(pt(p.x + d.x * Math.cos(a) * rx + n.x * Math.sin(a) * ry, p.y + d.y * Math.cos(a) * rx + n.y * Math.sin(a) * ry));
    }
    return pts;
  };
  return { c, heading, d, n, ceph, abd, legs, palps, body: [ell(abd, 4.4 * S, 3.6 * S), ell(ceph, 2.5 * S, 2.0 * S)] };
}
const SPIDER = spiderShape(pt(80.6, 94.4), 250 * RAD, [lerp(NEEDLE_TIP, EYE, 0.3), lerp(NEEDLE_TIP, EYE, 0.52)]);

function spider(sp: SpiderShape, r: Rand): string {
  const { heading, d, n, ceph, abd } = sp;
  const go = (p: Pt, a: number, len: number) => pt(p.x + Math.cos(a) * len, p.y + Math.sin(a) * len);
  let legs = '';
  for (const l of sp.legs) legs += pen(l, 1.05 * S, { profile: (t) => 1 - t * 0.66, min: 0.28, r, steps: 3 });
  for (const l of sp.palps) legs += pen(l, 0.8 * S, { profile: TAPER, min: 0.3, straight: true, r });
  const bodyPath = sp.body.map((b) => poly(b, true)).join('');
  let out = `<path d="${legs}${bodyPath}" fill="${LAC}" stroke="${PAPER}" stroke-width="0.6" paint-order="stroke" stroke-linejoin="round"/>`;
  // The cross on her back, in pale spots, the sun along her shoulder, and a glint on her head.
  let marks = '';
  for (const [u, v, sz] of [[2.4, 0, 0.42], [1.3, 0, 0.55], [0.1, 0, 0.5], [-1.1, 0, 0.42], [-2.2, 0, 0.32], [1.2, 1.35, 0.4], [1.2, -1.35, 0.4], [-2.6, 1.2, 0.28], [-2.6, -1.2, 0.28], [-0.4, 2.3, 0.26], [-0.4, -2.3, 0.26]] as const) {
    marks += disc(abd.x + (d.x * u + n.x * v) * S, abd.y + (d.y * u + n.y * v) * S, sz * S);
  }
  out += solid(marks, PAPER, ' opacity="0.92"');
  out += lines(curve([go(abd, heading + 2.3, 3.2 * S), go(abd, heading + 1.9, 3.5 * S), go(abd, heading + 1.45, 3.6 * S)]), 0.45, PAPER, ' opacity="0.8"');
  out += solid(disc(ceph.x + (d.x * 0.6 - n.x * 0.6) * S, ceph.y + (d.y * 0.6 - n.y * 0.6) * S, 0.42 * S), PAPER, ' opacity="0.85"');
  return out;
}

function needle(eye: Pt, tip: Pt): string {
  const dx = tip.x - eye.x;
  const dy = tip.y - eye.y;
  const l = Math.hypot(dx, dy);
  const u = pt(dx / l, dy / l);
  const n = pt(-u.y, u.x);
  const w = 0.56;
  const prof = (t: number) => (t < 0.1 ? 0.8 + t * 2 : t > 0.68 ? 1 - (t - 0.68) / 0.32 : 1);
  const side = (k: number) => [0, 0.05, 0.1, 0.4, 0.68, 0.85, 1].map((t) => pt(eye.x + dx * t + n.x * k * w * prof(t), eye.y + dy * t + n.y * k * w * prof(t)));
  const shape = [...side(1), ...side(-1).reverse()];
  let out = solid(poly(spline([...shape, shape[0]], 3), true), LAC, ` stroke="${PAPER}" stroke-width="0.5" paint-order="stroke"`);
  // The eye, a slot of light; the steel's glint along its back.
  const e0 = pt(eye.x + u.x * 0.6, eye.y + u.y * 0.6);
  const e1 = pt(eye.x + u.x * 2.2, eye.y + u.y * 2.2);
  out += lines(`M${n2(e0.x)} ${n2(e0.y)}L${n2(e1.x)} ${n2(e1.y)}`, 0.26, PAPER);
  out += lines(`M${n2(eye.x + u.x * 3.2 - n.x * 0.16)} ${n2(eye.y + u.y * 3.2 - n.y * 0.16)}L${n2(eye.x + u.x * 11.5 - n.x * 0.1)} ${n2(eye.y + u.y * 11.5 - n.y * 0.1)}`, 0.16, PAPER);
  return out;
}

/* ───────────── the hand ─────────────
 * Drawn in its own frame, the fingertip at the origin and the wrist toward +x, the knuckles of the
 * folded fingers toward +y: a printer's fist, ☜, as the old catalogues set one in the margin. */

const SILHOUETTE: [number, number][] = [
  [0.7, -2.3], [4, -3.0], [10, -3.2], [16, -3.3], [22, -3.7], [27, -4.6], [33, -5.1], [39, -4.8], [44.5, -4.5],
  [44.5, 13.8], [40, 14.4], [35, 16.8], [30.5, 19.0], [26.5, 19.4], [23.5, 18.0], [21.8, 15.6], [19.5, 15.2],
  [17.4, 13.0], [16.4, 10.6], [14.6, 9.6], [12.8, 7.6], [12.4, 5.4], [13.2, 3.6], [9, 3.0], [4, 2.9], [0.8, 2.2], [-0.3, 0.2],
];

function hand(r: Rand): string {
  let out = '';
  // The sleeve, a black coat, and the cuff of a clean shirt.
  const sleeve = HS([[54.6, -8.4], [64, -9.4], [86, -10.5], [86, 24], [64, 20], [54.6, 18.2]]);
  out += solid(poly(sleeve, true));
  out += lines(curve(HS([[58, -2], [66, 0], [80, 2]])) + curve(HS([[60, 10], [70, 12.5], [82, 13]])), 0.35, PAPER, ' opacity="0.5"');
  const cuff = HS([[44, -6.6], [50, -7.0], [55.4, -7.4], [55.4, 17.2], [50, 16.6], [44, 15.8]]);
  const inCuff = inPoly(cuff);
  out += solid(poly(cuff, true), PAPER);
  out += toneLines(bbox(cuff), HAND_A / RAD, 0.7, (x, y) => {
    if (!inCuff(x, y)) return 0;
    const q = toHand(x, y);
    return 0.08 + 0.5 * smooth(6, 16.5, q.y);
  }, { r: sub(r), wave: 0 });
  out += lines(curve(HS([[46.5, -5.6], [46.8, 5], [46.2, 15]])), 0.3);
  out += lines(poly(cuff, true), 0.62);
  const link = H(50.5, 4.5);
  out += `<rect x="${n2(link.x - 1.2)}" y="${n2(link.y - 1.2)}" width="2.4" height="2.4" transform="rotate(${n2(HAND_A / RAD)} ${n2(link.x)} ${n2(link.y)})" fill="${LAC}"/>`;
  out += solid(disc(link.x, link.y, 0.45), PAPER);

  // The hand: pale, shaded along its underside, the folded fingers in the shade of the thumb.
  const shape = spline(HS([...SILHOUETTE, SILHOUETTE[0]]), 3);
  const inHand = inPoly(shape);
  out += solid(poly(shape, true), PAPER);
  const handTone = (x: number, y: number) => {
    if (!inHand(x, y)) return 0;
    const q = toHand(x, y);
    if (q.x < 26 && q.y < 3.3) return 0.06 + 0.55 * smooth(0, 3.2, q.y); // the finger
    const thumbTop = 3.4 + (q.x - 13) * 0.02;
    const thumbBot = 7.6 + (q.x - 13) * 0.18;
    if (q.y >= thumbTop && q.y < thumbBot && q.x < 36) return 0.05 + 0.5 * smooth(thumbTop + 1, thumbBot, q.y); // the thumb
    if (q.x < 31 && q.y >= thumbBot) return 0.42 + 0.25 * smooth(thumbBot, thumbBot + 6, q.y); // the folded fingers
    return 0.04 + 0.4 * smooth(4, 17, q.y) + 0.12 * smooth(38, 44, q.x); // the back of the hand
  };
  out += toneLines(bbox(shape), HAND_A / RAD, 0.62, handTone, { r: sub(r), wave: 0.04 });
  // Inner contours: the finger's underside against the thumb, the thumb, the folded fingers.
  let inner = '';
  inner += pen(HS([[13.2, 3.5], [19, 3.2], [25, 3.1], [29, 2.6]]), 0.55, { profile: SWELL, min: 0.3, r: sub(r), steps: 2 });
  inner += pen(HS([[12.8, 7.6], [18, 8.4], [25, 9.6], [31, 10.8], [37, 11.2]]), 0.6, { profile: TAPER, min: 0.25, r: sub(r), steps: 2 });
  inner += pen(HS([[14.6, 9.6], [17.6, 11.5], [21.5, 12.2], [24.5, 12.0]]), 0.45, { profile: SWELL, min: 0.3, r: sub(r), steps: 2 });
  inner += pen(HS([[17.4, 13.0], [20, 13.9], [24.5, 14.6], [27.5, 14.4]]), 0.42, { profile: SWELL, min: 0.3, r: sub(r), steps: 2 });
  inner += pen(HS([[21.8, 15.6], [25, 16.6], [28.5, 17.2]]), 0.4, { profile: SWELL, min: 0.3, r: sub(r), steps: 2 });
  // The nails.
  inner += pen(HS([[1.2, -2.0], [2.6, -2.8], [5.6, -2.9]]), 0.4, { profile: SWELL, min: 0.3, r: sub(r), steps: 2 }) + pen(HS([[5.6, -2.9], [5.8, -1.9], [2.2, -1.5]]), 0.3, { profile: SWELL, min: 0.3, r: sub(r), steps: 2 });
  inner += pen(HS([[13.4, 4.2], [15.4, 3.9], [16, 5.5], [13.9, 6.0]]), 0.3, { profile: SWELL, min: 0.4, r: sub(r), steps: 2 });
  out += solid(inner);
  // Creases at the joints, and the tendons on the back.
  let creases = '';
  for (const x of [8.4, 15.8]) creases += curve(HS([[x, -3.0], [x + 0.5, -2.2], [x + 0.3, -1.4]])) + curve(HS([[x + 0.9, -3.0], [x + 1.3, -2.3]]));
  creases += curve(HS([[28, -1.8], [34, -1.4], [40, -0.8]])) + curve(HS([[29, 1.6], [35, 2.6], [41, 3.6]]));
  out += lines(creases, 0.26);
  // The outline: heavier underneath, where the hand turns from the sun.
  out += lines(curve(HS(SILHOUETTE.slice(0, 10))), 0.55) + solid(pen(HS(SILHOUETTE.slice(9)), 1.05, { profile: (t) => Math.min(1, t * 6, (1 - t) * 3), min: 0.5, r: sub(r), steps: 2 }));
  return out;
}
