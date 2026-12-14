import { INK } from '../palette';
import { jit, type Pt, type Rand } from '../rough';
import { EVEN, arcPts, circlePts, curve, dots, fill, inEllipse, inPoly, lines, n1, n2, noise2, pen, poly, pt, rowsBetween, smooth, solid, spline, stipple, toneLines, toneRows } from '../ink';
import { star, sub } from '../motifs';
import { IMG, IMG_B, IMG_R, type PlateDef } from './frame';

/**
 * The Long Shadow. A lapidary's bench under the window at sunset, on the afternoon of a double
 * eclipse: two dark discs have come over the sun together, and only a thin rim of it is left. On a
 * strip of velvet lie four stones in a row, from the best brilliant in the house down to a rose cut no
 * bigger than a seed, and every one of them throws exactly the same shadow, the same length and the
 * same shape: the shadow of a plain stone. The folding glass stands in front of the brilliant, and
 * through it the brilliant is a pebble.
 */

const PAPER = INK.bone;
const D2R = Math.PI / 180;

// ── The room.
const WIN = { x0: 18, x1: 98 }; // the opening in the wall; its head is above the plate
const SILL = 104;
const FRAME = { x0: 18, x1: 93, bottom: 101 }; // the casement, set back; the jamb shows on its right
const GLASS = { x0: 20.6, x1: 90.6, bottom: 98.8 };
const MULLION = 55.6;
const TRANSOM = 40;
const HORIZON = 90.5;
const BENCH = 106; // where the bench meets the wall
const EDGE = 198; // the bench's front edge
const VEL = { back: 129, front: 186 };

// ── The eclipse: two discs over one sun.
const SUN = pt(37.5, 81.2);
const DISK_R = 6.3;
const D1 = pt(SUN.x - 2.9, SUN.y + 1.1);
const D2 = pt(SUN.x + 3.0, SUN.y - 1.0);

// ── The stones, by the point where each touches the velvet.
const BRIL = { x: 75, y: 147, r: 17 };
const CAB = pt(113, 146.4);
const CRYS = pt(142, 146.2);
const ROSE = pt(165, 145.6);
const FEET = [pt(BRIL.x, BRIL.y), CAB, CRYS, ROSE];

// ── The one shadow they all cast, toward the viewer and a little right.
const SH = { ux: 0.36, uy: 0.933, len: 35, w: 10.5 };

// ── The folding glass, standing on the notes in front of the brilliant.
const LENS = pt(56, 140.5);
const LENS_R = 13;
const LENS_IN = 11.3;
/** The brilliant, as the glass shows it: a pebble, enlarged. */
const PEB = pt(LENS.x + 1.3, LENS.y - 0.6);

// ── A curtain of the same velvet, drawn back beside the window and tied at its waist.
const CUR_L = spline([pt(98.8, IMG.y - 2), pt(99.4, 48), pt(100.4, 71), pt(99.4, 88), pt(98.7, SILL - 0.8)], 6);
const CUR_R = spline([pt(129.5, IMG.y - 2), pt(126.5, 42), pt(113.8, 70.5), pt(118.8, 86), pt(125.4, SILL - 0.8)], 6);
const CUR_TIE = 70.8;
/** Where a guide made of points running down the page is, at a height. */
function xAt(pts: readonly Pt[], y: number): number {
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1];
    const b = pts[i];
    if ((y >= a.y && y <= b.y) || (y <= a.y && y >= b.y)) return a.x + ((b.x - a.x) * (y - a.y)) / (b.y - a.y || 1);
  }
  return y < pts[0].y ? pts[0].x : pts[pts.length - 1].x;
}
const inCurtain = (x: number, y: number) => y > IMG.y - 2 && y < SILL - 0.8 && x > xAt(CUR_L, y) - 0.3 && x < xAt(CUR_R, y) + 0.3;

/** The shadow, about its stone's foot: a long rounded lozenge, a little narrower at the far end. */
function shadowOutline(): Pt[] {
  const { ux, uy, len, w } = SH;
  const nx = uy;
  const ny = -ux;
  const back = -2.4;
  const half = (s: number) => {
    const e = Math.max(0, 1 - Math.abs(2 * s - 1) ** 2.2);
    return (w / 2) * e ** (1 / 2.2) * (1 - 0.22 * s);
  };
  const right: Pt[] = [];
  const left: Pt[] = [];
  for (let i = 0; i <= 20; i++) {
    const s = i / 20;
    const a = back + (len - back) * s;
    right.push(pt(ux * a + nx * half(s), uy * a + ny * half(s)));
    left.push(pt(ux * a - nx * half(s), uy * a - ny * half(s)));
  }
  return [...right, ...left.reverse()];
}
const SHADOW = shadowOutline();

/* ───────────── small geometry ───────────── */

interface V3 { x: number; y: number; z: number }
const v3 = (x: number, y: number, z: number): V3 => ({ x, y, z });
const minus = (a: V3, b: V3) => v3(a.x - b.x, a.y - b.y, a.z - b.z);
const cross = (a: V3, b: V3) => v3(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x);
const dot3 = (a: V3, b: V3) => a.x * b.x + a.y * b.y + a.z * b.z;
const unit = (a: V3) => {
  const l = Math.hypot(a.x, a.y, a.z) || 1;
  return v3(a.x / l, a.y / l, a.z / l);
};

interface Mesh { faces: V3[][]; kinds: string[] }
interface Facet { pts: Pt[]; lit: number; kind: string; i: number }
interface Pose { spin: number; lean: number; elev: number; scale: number; foot: Pt; footAt: V3 }

/** The window, as the stones see it: behind them, to the left and above. */
const LIGHT = unit(v3(-0.55, 0.6, 0.58));

/** Turn a solid, set it down with `footAt` on `foot`, look at it from a little above; keep the faces that face us. */
function project(mesh: Mesh, pose: Pose): { facets: Facet[]; scr: (p: V3) => Pt } {
  const cs = Math.cos(pose.spin * D2R);
  const ss = Math.sin(pose.spin * D2R);
  const cl = Math.cos(pose.lean * D2R);
  const sl = Math.sin(pose.lean * D2R);
  const ce = Math.cos(pose.elev * D2R);
  const se = Math.sin(pose.elev * D2R);
  const turn = (p: V3): V3 => {
    const x1 = p.x * cs - p.y * ss;
    const y1 = p.x * ss + p.y * cs;
    return v3(x1 * cl + p.z * sl, y1, -x1 * sl + p.z * cl);
  };
  const up = (p: V3) => p.z * ce + p.y * se;
  const f = turn(pose.footAt);
  const scr = (p: V3): Pt => {
    const q = turn(p);
    return pt(pose.foot.x + (q.x - f.x) * pose.scale, pose.foot.y - (up(q) - up(f)) * pose.scale);
  };
  const facets: Facet[] = [];
  mesh.faces.forEach((face, i) => {
    let n = cross(minus(face[1], face[0]), minus(face[2], face[0]));
    const c = face.reduce((acc, p) => v3(acc.x + p.x / face.length, acc.y + p.y / face.length, acc.z + p.z / face.length), v3(0, 0, 0));
    if (dot3(n, c) < 0) n = v3(-n.x, -n.y, -n.z);
    const nt = turn(unit(n));
    if (nt.z * se - nt.y * ce <= 0.015) return;
    facets.push({ pts: face.map(scr), lit: dot3(nt, LIGHT), kind: mesh.kinds[i], i });
  });
  return { facets, scr };
}

/** A round brilliant of the old proportions, girdle radius 1, table up, standing on its culet. */
function brilliantMesh(): Mesh {
  const t = 0.55;
  const c = 0.31;
  const pv = 0.86;
  const g = 0.035;
  const rs = 0.775;
  const rl = 0.77;
  const zTop = g + c;
  const zc = (rr: number) => g + (c * (1 - rr)) / (1 - t);
  const zp = (rr: number) => -g - pv * (1 - rr);
  const P = (deg: number, rr: number, z: number) => v3(rr * Math.cos(deg * D2R), rr * Math.sin(deg * D2R), z);
  const faces: V3[][] = [];
  const kinds: string[] = [];
  const add = (k: string, ...pts: V3[]) => { faces.push(pts); kinds.push(k); };
  add('table', ...Array.from({ length: 8 }, (_, k) => P(k * 45, t, zTop)));
  const culet = v3(0, 0, -g - pv);
  for (let k = 0; k < 8; k++) {
    const a = k * 45;
    const m = a + 22.5;
    const b = a + 45;
    const starPt = P(m, rs, zc(rs));
    add('star', P(a, t, zTop), P(b, t, zTop), starPt);
    add('bezel', P(a, t, zTop), P(a - 22.5, rs, zc(rs)), P(a, 1, g), P(a + 22.5, rs, zc(rs)));
    add('upper', starPt, P(a, 1, g), P(m, 1, g));
    add('upper', starPt, P(m, 1, g), P(b, 1, g));
    add('girdle', P(a, 1, g), P(m, 1, g), P(m, 1, -g), P(a, 1, -g));
    add('girdle', P(m, 1, g), P(b, 1, g), P(b, 1, -g), P(m, 1, -g));
    const low = P(m, rl, zp(rl));
    add('lower', P(a, 1, -g), P(m, 1, -g), low);
    add('lower', P(m, 1, -g), P(b, 1, -g), low);
    add('main', P(a, 1, -g), P(a + 22.5, rl, zp(rl)), culet, P(a - 22.5, rl, zp(rl)));
  }
  return { faces, kinds };
}

/** A six-sided crystal lying on a face, axis along x: its butt broken off, a point at the far end. */
function crystalMesh(r: Rand): Mesh {
  const ring = (x: number, jag: number) => Array.from({ length: 6 }, (_, k) => {
    const a = k * 60 * D2R;
    return v3(x + jit(r) * jag, Math.cos(a), Math.sin(a));
  });
  const butt = ring(-2.1, 0.34);
  const head = ring(1.5, 0.05);
  const tip = v3(2.75, 0.04, 0.06);
  const faces: V3[][] = [];
  const kinds: string[] = [];
  for (let k = 0; k < 6; k++) {
    const j = (k + 1) % 6;
    faces.push([butt[k], butt[j], head[j], head[k]]);
    kinds.push('prism');
    faces.push([head[k], head[j], tip]);
    kinds.push('point');
  }
  faces.push([...butt].reverse());
  kinds.push('butt');
  return { faces, kinds };
}

/** Convex hull, for a stone's outline. */
function hull(points: readonly Pt[]): Pt[] {
  const p = [...points].sort((a, b) => a.x - b.x || a.y - b.y);
  const side = (o: Pt, a: Pt, b: Pt) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
  const lower: Pt[] = [];
  for (const q of p) {
    while (lower.length >= 2 && side(lower[lower.length - 2], lower[lower.length - 1], q) <= 0) lower.pop();
    lower.push(q);
  }
  const upper: Pt[] = [];
  for (let i = p.length - 1; i >= 0; i--) {
    const q = p[i];
    while (upper.length >= 2 && side(upper[upper.length - 2], upper[upper.length - 1], q) <= 0) upper.pop();
    upper.push(q);
  }
  return [...lower.slice(0, -1), ...upper.slice(0, -1)];
}

const boxOf = (pts: readonly Pt[], pad = 0.6): [number, number, number, number] => {
  const xs = pts.map((p) => p.x);
  const ys = pts.map((p) => p.y);
  const x = Math.min(...xs) - pad;
  const y = Math.min(...ys) - pad;
  return [x, y, Math.max(...xs) - x + pad, Math.max(...ys) - y + pad];
};

/**
 * A burin that can follow a curve: a line along `path` that swells with the tone under it and lifts
 * where the tone fails, at most `max` wide. Coordinates to one decimal, which is all a lens needs.
 */
function toneAlong(path: readonly Pt[], tone: (x: number, y: number) => number, max: number, min = 0.12): string {
  let d = '';
  let run: Pt[] = [];
  let ws: number[] = [];
  const flush = () => {
    if (run.length > 1) {
      const left: string[] = [];
      const right: string[] = [];
      for (let i = 0; i < run.length; i++) {
        const a = run[Math.max(0, i - 1)];
        const b = run[Math.min(run.length - 1, i + 1)];
        const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
        const w = ws[i] / 2;
        const ox = (-(b.y - a.y) / len) * w;
        const oy = ((b.x - a.x) / len) * w;
        left.push(`${n1(run[i].x + ox)} ${n1(run[i].y + oy)}`);
        right.push(`${n1(run[i].x - ox)} ${n1(run[i].y - oy)}`);
      }
      d += `M${left.join('L')}L${right.reverse().join('L')}Z`;
    }
    run = [];
    ws = [];
  };
  for (const p of path) {
    const w = max * Math.max(0, Math.min(1, tone(p.x, p.y)));
    if (w >= min) {
      run.push(p);
      ws.push(w);
    } else flush();
  }
  flush();
  return d;
}

const circle = (cx: number, cy: number, rad: number) => `M${n2(cx - rad)} ${n2(cy)}a${n2(rad)} ${n2(rad)} 0 1 0 ${n2(rad * 2)} 0a${n2(rad)} ${n2(rad)} 0 1 0 ${n2(-rad * 2)} 0Z`;

/**
 * Lines on a level surface running away from the eye, every one toward the same far point, each
 * swelling with `tone` as an engraver's line does: a cloth lying flat, its nap running back. `tone`
 * is given the point and the line's place along the near edge, so a fold can follow its line.
 */
function fanLines(vp: Pt, x0: number, x1: number, yFar: number, yNear: number, gap: number, tone: (x: number, y: number, xn: number) => number, r: Rand, share = 0.74): string {
  const CUT = [0.16, 0.25, 0.36, 0.5, 0.66];
  const paths = CUT.map(() => '');
  const span = (yNear - vp.y) / (yNear - yFar);
  const left = vp.x + (x0 - vp.x) * span;
  const right = vp.x + (x1 - vp.x) * span;
  for (let xn = Math.min(x0, left) - gap; xn <= Math.max(x1, right) + gap; xn += gap * (0.9 + r() * 0.2)) {
    const hand = 0.9 + r() * 0.2;
    let cls = -1;
    let a: Pt | null = null;
    let b: Pt | null = null;
    const flush = () => {
      if (cls >= 0 && a && b) paths[cls] += `M${n1(a.x)} ${n1(a.y)}L${n1(b.x)} ${n1(b.y)}`;
      a = null;
      b = null;
    };
    for (let y = yNear; y >= yFar; y -= 0.8) {
      const s = (yNear - y) / (yNear - vp.y);
      const x = xn + (vp.x - xn) * s;
      const v = x < x0 - 1 || x > x1 + 1 ? 0 : Math.min(1, tone(x, y, xn) * hand);
      const w = gap * (1 - s) * share * v;
      if (v < 0.05 || w < 0.12) { flush(); cls = -1; continue; }
      let c = 0;
      while (c < CUT.length - 1 && (CUT[c] + CUT[c + 1]) / 2 < w) c++;
      if (c !== cls) {
        const last: Pt | null = b;
        flush();
        a = last ?? pt(x, y);
        cls = c;
      }
      if (!a) a = pt(x, y);
      b = pt(x, y);
    }
    flush();
  }
  const body = paths.map((d, c) => (d ? `<path d="${d}" stroke-width="${CUT[c]}"/>` : '')).join('');
  return body ? `<g fill="none" stroke="currentColor" stroke-linecap="round">${body}</g>` : '';
}

/** A straight bar, for frames and edges: four corners, filled. */
const bar = (x0: number, y0: number, x1: number, y1: number) => poly([pt(x0, y0), pt(x1, y0), pt(x1, y1), pt(x0, y1)], true);

/** Hatch each facet by its own tone, the lines laid along the facet. */
function facetInk(facets: Facet[], toneOf: (f: Facet) => number, angleOf: (f: Facet) => number, r: Rand): { hatch: string; dark: string; edges: string } {
  let hatch = '';
  let dark = '';
  let edges = '';
  for (const f of facets) {
    const tone = Math.max(0, Math.min(0.95, toneOf(f)));
    const box = boxOf(f.pts);
    const within = inPoly(f.pts);
    const a = angleOf(f);
    if (tone > 0.08) hatch += fill(within, box, a, 0.6 + 1.6 * (1 - tone) ** 1.3, { r, jag: 0.1, wobble: 0 });
    if (tone > 0.72) dark += fill(within, box, a + 64, 0.7 + 2.6 * (1 - tone), { r, jag: 0.1 });
    edges += poly(f.pts, true);
  }
  return { hatch, dark, edges };
}

export const plate: PlateDef | null = {
  accent: 'gilt',
  draftNote: '~~Of the first water.~~ Of the garden path.',
  note: { x: IMG.x + 2, y: IMG_B + 14, rotate: -1.1 },
  draw(r: Rand, accent: string) {
    let out = '';
    const shadows = FEET.map((f) => SHADOW.map((p) => pt(p.x + f.x, p.y + f.y)));
    const inShadow = shadows.map((s) => inPoly(s));
    const shadowed = (x: number, y: number) => inShadow.some((f) => f(x, y));

    /* ── The corona's color first, under the ink: two thin washes about the two discs as one. */
    const both = (pad: number) => circle(D1.x, D1.y, DISK_R + pad) + circle(D2.x, D2.y, DISK_R + pad);
    out += `<path d="${both(3.5)}" fill="${accent}" opacity="0.24"/>`;
    out += `<path d="${both(1.8)}" fill="${accent}" opacity="0.58"/>`;

    /* ── The sky in the window: dusk at the top, the last light low down, bare about the corona. */
    const nearDisk = (x: number, y: number) => Math.min(Math.hypot(x - D1.x, y - D1.y), Math.hypot(x - D2.x, y - D2.y)) - DISK_R;
    const VENUS = pt(76, 55);
    const skyTone = (x: number, y: number) => {
      if (x < GLASS.x0 || x > GLASS.x1 || y > HORIZON + 2) return 0;
      const d = nearDisk(x, y);
      if (d < 4.8) return 0;
      if (Math.hypot(x - VENUS.x, y - VENUS.y) < 2.6) return 0;
      const base = 0.12 + 0.46 * (1 - smooth(IMG.y + 4, HORIZON - 3, y));
      const ring = 0.16 * (1 - smooth(5, 15, d));
      return (base + ring) * smooth(4.8, 8.5, d);
    };
    out += toneRows(rowsBetween(IMG.y + 0.6, HORIZON + 1.5, 1.15, 1.85, sub(r)), GLASS.x0, GLASS.x1, skyTone, { r: sub(r), step: 0.7, min: 0.13 });
    out += star(VENUS.x, VENUS.y, 1.5, sub(r), 4);

    /* ── The corona's threads, then the two discs, the nearer one parted from the other by a hair of light. */
    let threads = '';
    for (const [c, o] of [[D1, D2], [D2, D1]] as const) {
      for (let i = 0; i < 46; i++) {
        const a = (i / 46) * 360 + jit(r) * 3;
        const ux = Math.cos(a * D2R);
        const uy = Math.sin(a * D2R);
        const ex = c.x + ux * DISK_R;
        const ey = c.y + uy * DISK_R;
        if (Math.hypot(ex - o.x, ey - o.y) < DISK_R + 0.6) continue;
        const len = 1.2 + r() * 2.6 + 1.6 * Math.max(0, Math.cos((a - 200) * D2R));
        threads += `M${n2(ex + ux * 0.5)} ${n2(ey + uy * 0.5)}L${n2(ex + ux * (0.5 + len))} ${n2(ey + uy * (0.5 + len))}`;
      }
    }
    out += lines(threads, 0.2, INK.lacquer, ' opacity="0.7"');
    out += solid(circle(D1.x, D1.y, DISK_R));
    out += `<path d="${circle(D2.x, D2.y, DISK_R)}" fill="${INK.lacquer}" stroke="${PAPER}" stroke-width="0.5" paint-order="stroke"/>`;
    // The light coming back: one bead of the sun at the edge of the nearer disc, set like a stone in a ring.
    const bead = pt(D2.x + Math.cos(-38 * D2R) * (DISK_R + 0.3), D2.y + Math.sin(-38 * D2R) * (DISK_R + 0.3));
    out += `<circle cx="${n2(bead.x)}" cy="${n2(bead.y)}" r="1.3" fill="${PAPER}"/>`;
    out += star(bead.x, bead.y, 2.6, sub(r), 4);

    /* ── The country beyond, already dark: low hills, a village and its spire. */
    const H = HORIZON;
    const land = [
      pt(GLASS.x0 - 1, H + 1.6), pt(26, H + 0.4), pt(33, H + 1.3), pt(41, H - 0.1), pt(49, H + 1), pt(57, H + 0.5),
      pt(61, H - 0.6), pt(61, H - 2), pt(63.6, H - 3.4), pt(66.2, H - 2), pt(66.4, H - 1.6), pt(67.2, H - 1.6), pt(67.4, H - 8), pt(67.9, H - 1.6),
      pt(69.4, H - 1.6), pt(69.4, H - 2.8), pt(72.6, H - 2.8), pt(73, H - 0.6), pt(79, H + 0.6), pt(85, H - 0.7), pt(GLASS.x1 + 1, H + 0.3),
      pt(GLASS.x1 + 1, GLASS.bottom + 1), pt(GLASS.x0 - 1, GLASS.bottom + 1),
    ];
    out += solid(poly(land, true));

    /* ── The casement: its frame, a mullion and a transom, in silhouette against the light. */
    out += solid(
      bar(MULLION - 1.2, IMG.y - 1, MULLION + 1.2, GLASS.bottom) + bar(GLASS.x0, TRANSOM - 1.1, GLASS.x1, TRANSOM + 1.1) +
      bar(FRAME.x0, IMG.y - 1, FRAME.x0 + 2.6, FRAME.bottom) + bar(FRAME.x1 - 2.6, IMG.y - 1, FRAME.x1, FRAME.bottom) + bar(FRAME.x0, FRAME.bottom - 2.6, FRAME.x1, FRAME.bottom),
    );
    out += lines(`M${GLASS.x0 + 0.8} ${IMG.y}V${GLASS.bottom - 0.6}H${GLASS.x1 - 0.8}V${IMG.y}M${MULLION - 2} ${IMG.y}V${GLASS.bottom - 0.6}M${MULLION + 2} ${IMG.y}V${GLASS.bottom - 0.6}`, 0.3);

    /* ── The wall: upright lines, dim with the eclipse, a little lighter beside the window. */
    const wallTone = (x: number, y: number) => {
      if (y > SILL - 0.4) return 0;
      if ((x > WIN.x0 - 0.4 && x < WIN.x1 + 0.4) || inCurtain(x, y)) return 0;
      let v = 0.36 + 0.16 * (1 - smooth(IMG.y, IMG.y + 34, y)) + 0.14 * smooth(112, IMG_R, x) + 0.12 * smooth(130, IMG_R, x) * (1 - smooth(IMG.y, 64, y));
      v -= 0.13 * (1 - smooth(0, 30, x - WIN.x1)) * smooth(26, 80, y);
      return v;
    };
    out += toneLines([IMG.x - 1, IMG.y - 1, IMG.w + 2, SILL - IMG.y + 1], 90, 1.4, wallTone, { r: sub(r), wave: 0.16 });
    // The jamb: the wall's thickness, catching the low sun.
    out += toneLines([FRAME.x1, IMG.y - 1, WIN.x1 - FRAME.x1, FRAME.bottom - IMG.y + 1], 90, 0.9, (x) => 0.16 + 0.2 * smooth(FRAME.x1, WIN.x1, x), { r: sub(r) });
    out += solid(pen([pt(WIN.x1, IMG.y - 1), pt(WIN.x1, SILL)], 0.9, { profile: EVEN, straight: true, r }));
    out += lines(`M${FRAME.x1} ${FRAME.bottom}L${WIN.x1} ${FRAME.bottom + 0.4}`, 0.4);
    // The sill: its top bare, its nose heavy.
    out += solid(bar(WIN.x0 - 3, SILL - 0.9, WIN.x1 + 3, SILL + 0.9));
    out += lines(`M${WIN.x0 - 3} ${SILL + 1.6}H${WIN.x1 + 3}`, 0.35);

    /* ── The curtain: lines falling down its folds, gathered close at the tie and spreading below it, the
     * crests lit from the window and the hollows nearly black; the edge toward the glass catches the most. */
    {
      const CUTS = [0.14, 0.2, 0.28, 0.38, 0.5, 0.64];
      const paths = CUTS.map(() => '');
      const CRESTS: [number, number][] = [[0.04, 0.8], [0.2, 0.56], [0.39, 0.48], [0.57, 0.44], [0.76, 0.38], [0.93, 0.26]];
      const count = 34;
      const cr = sub(r);
      for (let k = 0; k <= count; k++) {
        const u = (k + jit(cr) * 0.25) / count;
        let cls = -1;
        let run: Pt[] = [];
        const flush = () => {
          if (cls >= 0 && run.length > 1) paths[cls] += run.map((p, i) => `${i ? 'L' : 'M'}${n1(p.x)} ${n1(p.y)}`).join('');
          run = [];
        };
        for (let y = IMG.y - 1.5; y <= SILL - 0.6; y += 2.6) {
          const l = xAt(CUR_L, y);
          const w = xAt(CUR_R, y) - l;
          const sway = Math.sin(u * 9 + y * 0.06) * 0.25 * (1 - Math.exp(-(((y - CUR_TIE) / 6) ** 2)));
          const x = l + w * u + sway;
          let v = 0.96;
          for (const [c, lift] of CRESTS) v -= lift * Math.exp(-(((u - c) / 0.05) ** 2));
          v += 0.1 * Math.exp(-(((y - CUR_TIE) / 7) ** 2));
          const width = (w / count) * 0.92 * Math.max(0, Math.min(1, v));
          let c = 0;
          while (c < CUTS.length - 1 && (CUTS[c] + CUTS[c + 1]) / 2 < width) c++;
          if (width < 0.1) { flush(); cls = -1; continue; }
          if (c !== cls) {
            const last = run[run.length - 1];
            flush();
            if (last) run.push(last);
            cls = c;
          }
          run.push(pt(x, y));
        }
        flush();
      }
      out += `<g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">${paths.map((d, c) => (d ? `<path d="${d}" stroke-width="${CUTS[c]}"/>` : '')).join('')}</g>`;
      out += solid(pen(CUR_R.filter((_, i) => i % 2 === 0), 0.8, { profile: EVEN, min: 0.6, r, steps: 2 }));
      out += lines(curve(CUR_L.filter((_, i) => i % 3 === 0)), 0.45);
      // Its hem, resting on the sill.
      out += solid(pen([pt(98.6, SILL - 1), pt(105, SILL - 0.4), pt(112, SILL - 1.2), pt(119, SILL - 0.5), pt(125.6, SILL - 1)], 1.0, { profile: EVEN, min: 0.7, r, steps: 2 }));
      // The tie: a cord round its waist and a tassel hanging from it.
      const tl = xAt(CUR_L, CUR_TIE) - 0.8;
      const tr = xAt(CUR_R, CUR_TIE) + 0.8;
      out += `<path d="${pen([pt(tl, CUR_TIE - 0.6), pt((tl + tr) / 2, CUR_TIE + 0.8), pt(tr, CUR_TIE - 0.2)], 2.2, { profile: EVEN, min: 0.8, r, steps: 3 })}" fill="${INK.lacquer}" stroke="${PAPER}" stroke-width="0.4" paint-order="stroke"/>`;
      out += lines(curve([pt(tr - 0.6, CUR_TIE + 0.4), pt(tr + 1.6, CUR_TIE + 4), pt(tr + 1.2, CUR_TIE + 8)]), 0.55);
      const tas = pt(tr + 1.2, CUR_TIE + 8);
      out += `<path d="${poly(spline([pt(tas.x - 0.8, tas.y), pt(tas.x - 1.7, tas.y + 2.6), pt(tas.x - 1.9, tas.y + 5.4), pt(tas.x + 1.9, tas.y + 5.4), pt(tas.x + 1.7, tas.y + 2.6), pt(tas.x + 0.8, tas.y)], 3), true)}" fill="${INK.lacquer}" stroke="${PAPER}" stroke-width="0.35" paint-order="stroke"/>`;
      out += lines(`M${n2(tas.x - 1.2)} ${n2(tas.y + 2.4)}V${n2(tas.y + 5)}M${n2(tas.x)} ${n2(tas.y + 2.2)}V${n2(tas.y + 5.2)}M${n2(tas.x + 1.2)} ${n2(tas.y + 2.4)}V${n2(tas.y + 5)}`, 0.22, PAPER, ' opacity="0.8"');
    }

    /* ── The bench: a broad top of planks, the grain level and drawn closer toward the wall. */
    const grain = noise2(Math.floor(r() * 1e6), 5);
    const velBack = (x: number) => VEL.back + Math.sin(x * 0.05 + 1.3) * 0.6;
    const velFront = (x: number) => VEL.front + Math.sin(x * 0.07 + 0.4) * 1.1 + Math.sin(x * 0.19) * 0.35;
    const inVelvet = (x: number, y: number) => y > velBack(x) && y < velFront(x);
    const benchTone = (x: number, y: number) => {
      if (y < BENCH || y > EDGE || inVelvet(x, y)) return 0;
      let v = 0.2 + 0.14 * smooth(BENCH, EDGE, y) + 0.12 * smooth(110, IMG_R, x);
      v += 0.2 * (grain(x * 0.25, y * 1.6) - 0.5);
      // Behind the velvet the bench lies in the shadow of the sill: the low sun comes in over it.
      if (y < VEL.back) v = 0.56 + 0.2 * (1 - smooth(BENCH, BENCH + 8, y)) + 0.12 * (grain(x * 0.25, y * 1.6) - 0.5);
      // The velvet's hem throws a little shadow forward on the wood.
      const below = y - velFront(x);
      if (below > 0 && below < 4) v += 0.5 * (1 - smooth(0, 4, below));
      return v;
    };
    out += toneRows(rowsBetween(BENCH + 0.6, EDGE - 0.3, 0.95, 1.9, sub(r)), IMG.x - 1, IMG_R + 1, benchTone, { r: sub(r), step: 0.8, wave: 0.12 });
    out += lines(`M${IMG.x - 1} ${BENCH}H${IMG_R + 1}M${IMG.x - 1} 116.5H${IMG_R + 1}M${IMG.x - 1} 192.4H${IMG_R + 1}`, 0.4);

    /* ── The velvet: a strip of it laid along the bench, its nap running back from the eye, a slow ridge
     * or two with the sheen on its crest, the hem rolled under at the front. */
    const VP = pt(102, -40);
    const velvetTone = (x: number, y: number) => {
      if (!inVelvet(x, y) || shadowed(x, y)) return 0;
      let v = 0.38 + 0.12 * smooth(VEL.front - 18, VEL.front - 4, y) + 0.08 * smooth(120, IMG_R, x) - 0.14 * (1 - smooth(VEL.back, VEL.back + 14, y));
      const toFront = velFront(x) - y;
      if (toFront < 4.2) v = toFront < 1.5 ? 0 : v * 0.5;
      return v;
    };
    out += fanLines(VP, IMG.x - 1, IMG_R + 1, VEL.back - 1.5, VEL.front + 1.5, 1.05, velvetTone, sub(r));
    // The hem: a soft roll, lit along its crest, dark beneath where it turns under.
    const hem = Array.from({ length: 16 }, (_, i) => { const x = IMG.x - 1 + (i / 15) * (IMG.w + 2); return pt(x, velFront(x)); });
    out += solid(pen(hem, 1.1, { profile: EVEN, min: 0.7, r, steps: 2 }));
    out += lines(curve(hem.map((p) => pt(p.x, p.y - 2.9))), 0.35, INK.lacquer, ' opacity="0.8"');
    out += lines(curve(Array.from({ length: 16 }, (_, i) => { const x = IMG.x - 1 + (i / 15) * (IMG.w + 2); return pt(x, velBack(x)); })), 0.45);

    /* ── The shadows: one shadow, cut once, printed under every stone alike. */
    const sr = sub(r);
    const box = boxOf(SHADOW, 0.5);
    const inS = inPoly(SHADOW);
    const along = (x: number, y: number) => (x * SH.ux + y * SH.uy) / SH.len;
    const shAngle = (Math.atan2(SH.uy, SH.ux) * 180) / Math.PI;
    const one = toneLines(box, shAngle, 0.56, (x, y) => (inS(x, y) ? 1 - 0.26 * Math.max(0, along(x, y)) : 0), { r: sr, step: 0.5, wave: 0.03, max: 0.5 }) +
      toneRows(rowsBetween(box[1], box[1] + box[3], 1.05, 1.05, sr), box[0], box[0] + box[2], (x, y) => (inS(x, y) ? 0.78 - 0.36 * Math.max(0, along(x, y)) : 0), { r: sr, step: 0.5, wave: 0.04, max: 0.55 });
    for (const f of FEET) out += `<g transform="translate(${n2(f.x)} ${n2(f.y)})">${one}</g>`;

    /* ── The brilliant: the best stone in the house, of the old cut. It is not shining. */
    const bril = project(brilliantMesh(), { spin: 8, lean: 6, elev: 12, scale: BRIL.r, foot: pt(BRIL.x, BRIL.y), footAt: v3(0, 0, -0.895) });
    const culet = bril.scr(v3(0, 0, -0.895));
    const brilHull = hull(bril.facets.flatMap((f) => f.pts));
    out += solid(poly(brilHull, true), PAPER);
    const bInk = facetInk(bril.facets, (f) => {
      if (f.kind === 'table') return 0.1;
      const pav = f.kind === 'main' || f.kind === 'lower' ? 0.16 : 0;
      const vary = (((f.i * 7) % 5) - 2) * 0.08;
      return 0.42 - 0.46 * f.lit + pav + vary + (f.kind === 'girdle' ? 0.12 : 0);
    }, (f) => {
      if (f.kind === 'main' || f.kind === 'lower') {
        const c = f.pts.reduce((a, p) => pt(a.x + p.x / f.pts.length, a.y + p.y / f.pts.length), pt(0, 0));
        return (Math.atan2(culet.y - c.y, culet.x - c.x) * 180) / Math.PI;
      }
      if (f.kind === 'table') return -4;
      let best = 0;
      let ang = 0;
      f.pts.forEach((p, k) => {
        const q = f.pts[(k + 1) % f.pts.length];
        const l = Math.hypot(q.x - p.x, q.y - p.y);
        if (l > best) { best = l; ang = (Math.atan2(q.y - p.y, q.x - p.x) * 180) / Math.PI; }
      });
      return ang;
    }, sub(r));
    out += lines(bInk.hatch, 0.28) + lines(bInk.dark, 0.24) + lines(bInk.edges, 0.22);
    out += solid(pen([...brilHull, brilHull[0], brilHull[1]], 0.85, { profile: EVEN, min: 0.7, straight: true, r }));

    /* ── The cabochon: a dark polished dome. Its level lines close up all over it, open where the light
     * that went in at the back comes out at the front, and give way to the window, small and bright. */
    {
      const rx = 8.4;
      const ry = 3.3;
      const h = 7.4;
      const top = Array.from({ length: 13 }, (_, i) => pt(CAB.x + rx * Math.cos((i / 12) * Math.PI), CAB.y - h * Math.sin((i / 12) * Math.PI)));
      const front = Array.from({ length: 9 }, (_, i) => pt(CAB.x - rx * Math.cos((i / 8) * Math.PI), CAB.y + ry * Math.sin((i / 8) * Math.PI)));
      out += solid(poly([...top, ...front], true), PAPER);
      const glint = pt(CAB.x - 3, CAB.y - 4.9);
      const glow = pt(CAB.x + 2.2, CAB.y + 1.2);
      const cabTone = (x: number, y: number) => {
        const gl = Math.hypot((x - glow.x) / 5.8, (y - glow.y) / 3);
        const hi = Math.hypot((x - glint.x) / 2.3, (y - glint.y) / 1.6);
        return 0.92 - 0.62 * (1 - smooth(0.15, 1, gl)) - 0.9 * (1 - smooth(0.85, 1.2, hi));
      };
      let cab = '';
      let last = Infinity;
      for (let fz = 0.02; fz < 0.985; fz += 0.004) {
        const k = Math.sqrt(1 - fz * fz);
        const yc = CAB.y - h * fz;
        // Level lines, one wherever the front of the dome has risen another 0.62.
        if (last - (yc + ry * k) < 0.62) continue;
        last = yc + ry * k;
        const pts = Array.from({ length: 17 }, (_, j) => pt(CAB.x + rx * k * Math.cos((j / 16) * Math.PI), yc + ry * k * Math.sin((j / 16) * Math.PI)));
        cab += toneAlong(pts, cabTone, 0.54, 0.1);
      }
      out += solid(cab);
      // The window, caught in the polish, bowed with the dome.
      const g = glint;
      out += solid(`M${n1(g.x - 1.3)} ${n1(g.y - 0.7)}Q${n1(g.x)} ${n1(g.y - 1.3)} ${n1(g.x + 1.2)} ${n1(g.y - 0.9)}L${n1(g.x + 1.1)} ${n1(g.y + 0.6)}Q${n1(g.x)} ${n1(g.y + 1)} ${n1(g.x - 1.2)} ${n1(g.y + 0.8)}Z`, PAPER);
      out += solid(pen(top, 0.8, { profile: (t) => 0.55 + 0.45 * (1 - t), min: 0.5, r, steps: 3 }) + pen(front, 0.55, { profile: EVEN, min: 0.6, r, steps: 3 }));
    }

    /* ── The crystal: rough, as it came out of the ground, its faces striated across. */
    {
      const cr = sub(r);
      const mesh = crystalMesh(cr);
      const crys = project(mesh, { spin: 24, lean: -4, elev: 14, scale: 3.9, foot: CRYS, footAt: v3(0, 0, -0.866) });
      const h2 = hull(crys.facets.flatMap((f) => f.pts));
      out += solid(poly(h2, true), PAPER);
      const cInk = facetInk(crys.facets, (f) => (f.kind === 'butt' ? 0.5 : 0.42 - 0.5 * f.lit + (f.kind === 'point' ? 0.06 : 0)), (f) => {
        const [a, b] = [f.pts[0], f.pts[f.kind === 'prism' ? 3 : 1]];
        return (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
      }, cr);
      let striae = '';
      for (const f of crys.facets) {
        if (f.kind !== 'prism') continue;
        for (const fr of [0.18, 0.31, 0.47, 0.6, 0.79]) {
          if (cr() < 0.35) continue;
          const [a, b, c, d] = f.pts;
          striae += `M${n2(a.x + (d.x - a.x) * fr)} ${n2(a.y + (d.y - a.y) * fr)}L${n2(b.x + (c.x - b.x) * fr)} ${n2(b.y + (c.y - b.y) * fr)}`;
        }
      }
      out += lines(cInk.hatch, 0.28) + lines(cInk.dark, 0.24) + lines(cInk.edges + striae, 0.22);
      const butt = crys.facets.find((f) => f.kind === 'butt');
      if (butt) out += dots(stipple((butt.pts[0].x + butt.pts[3].x) / 2, (butt.pts[0].y + butt.pts[3].y) / 2, 1.6, 1.8, 14, cr, 1), 0.4);
      out += solid(pen([...h2, h2[0], h2[1]], 0.75, { profile: EVEN, min: 0.7, straight: true, r }));
    }

    /* ── The rose cut: a seed of a stone, a little dome of facets with a flat back. */
    {
      const w = 2.9;
      const h = 2.7;
      const apex = pt(ROSE.x + 0.1, ROSE.y - h);
      const side = [pt(ROSE.x - w, ROSE.y), pt(ROSE.x - w * 0.82, ROSE.y - h * 0.55), apex, pt(ROSE.x + w * 0.82, ROSE.y - h * 0.55), pt(ROSE.x + w, ROSE.y)];
      const base = arcPts(ROSE.x, ROSE.y, w, 0.6, 0, 180, 8).reverse();
      out += solid(poly([...side, ...base.slice(1)], true), PAPER);
      out += lines(fill(inPoly([apex, pt(ROSE.x + w * 0.82, ROSE.y - h * 0.55), pt(ROSE.x + w, ROSE.y), pt(ROSE.x + w * 0.4, ROSE.y + 0.6)]), [ROSE.x - 1, ROSE.y - h - 1, w * 2 + 2, h + 2], 70, 0.5, { r, jag: 0.05 }), 0.22);
      out += lines(`M${n2(apex.x)} ${n2(apex.y)}L${n2(ROSE.x - w * 0.3)} ${n2(ROSE.y + 0.58)}M${n2(apex.x)} ${n2(apex.y)}L${n2(ROSE.x + w * 0.4)} ${n2(ROSE.y + 0.52)}` + curve([side[1], pt(ROSE.x, ROSE.y - h * 0.3), side[3]]), 0.2);
      out += solid(pen([...side, ...base.slice(1), side[0]], 0.5, { profile: EVEN, min: 0.7, r }));
    }

    /* ── The notes: a stone paper opened out flat, still creased in three, and written on. */
    const NOTE = [pt(8, 155.5), pt(67, 151), pt(69.5, 177), pt(10, 183)];
    const slope = (NOTE[1].y - NOTE[0].y) / (NOTE[1].x - NOTE[0].x);
    out += solid(poly(NOTE, true), PAPER);
    out += solid(pen([NOTE[1], NOTE[2], NOTE[3]], 0.6, { profile: EVEN, straight: true, min: 0.7, r }));
    out += lines(`M${n2(NOTE[0].x)} ${n2(NOTE[0].y)}L${n2(NOTE[1].x)} ${n2(NOTE[1].y)}`, 0.4);
    out += lines(`M${n2(28)} ${n2(153.8)}L${n2(29.6)} ${n2(181.2)}M${n2(48)} ${n2(152.3)}L${n2(49.6)} ${n2(179.4)}`, 0.24, INK.lacquer, ' opacity="0.55"');
    let hand = '';
    const hr = sub(r);
    const rowY = (row: number, x: number) => 162.8 + row * 3.55 + (x - 15) * slope;
    // Where each row stops: the last three leave room for a figure at the end.
    const ends = [44, 43, 55 + hr() * 3, 50, 54 + hr() * 3];
    ends.forEach((end, row) => {
      let x = 15 + hr() * 1.5;
      while (x < end - 1.5) {
        const len = Math.min(2.5 + hr() * 6, end - x);
        let d = '';
        for (let k = 0; k * 0.85 <= len; k++) {
          const xx = x + k * 0.85;
          d += `${k ? 'L' : 'M'}${n1(xx)} ${n1(rowY(row, xx) + (k % 2 ? -0.5 : 0.35) * (0.7 + hr() * 0.5))}`;
        }
        hand += d;
        x += len + 1.3 + hr() * 1.2;
      }
    });
    out += lines(hand, 0.22);
    // Three of the rows end in the same figure, and one was first given another and corrected.
    const rot = n2((Math.atan(slope) * 180) / Math.PI);
    const figure = (x: number, row: number, text: string) => {
      const tx = n2(x);
      const ty = n2(rowY(row, x) + 0.95);
      return `<text x="${tx}" y="${ty}" transform="rotate(${rot} ${tx} ${ty})" font-family="Caveat, cursive" font-size="4.2" fill="${INK.lacquer}">${text}</text>`;
    };
    out += figure(62.5, 2, '×1') + figure(62.5, 3, '×1') + figure(62.5, 4, '×1') + figure(53.4, 3, '×3');
    out += lines(`M52.9 ${n2(rowY(3, 52.9) - 0.25)}L57.6 ${n2(rowY(3, 57.6) - 0.45)}`, 0.32);

    /* ── The glass: a folding loupe standing open on the paper, in front of the brilliant. What it
     * stands before is put out of sight, and what it shows is put in its place. */
    out += `<circle cx="${LENS.x}" cy="${LENS.y}" r="${LENS_R}" fill="${PAPER}"/>`;
    const lensIn = inEllipse(LENS.x, LENS.y, LENS_IN, LENS_IN);
    // The pebble, as the glass shows it: lumpy, flattened where it rests, round-shouldered and dull.
    const PR = { x: 10.4, y: 7.9 };
    const pebRim: Pt[] = [];
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      const k = 1 + Math.sin(a * 3 + 0.6) * 0.05 + Math.sin(a * 5 + 2.1) * 0.035 + Math.sin(a * 2 + 4) * 0.04;
      const sy = Math.sin(a) > 0 ? 0.88 : 1;
      pebRim.push(pt(PEB.x + Math.cos(a) * PR.x * k, PEB.y + Math.sin(a) * PR.y * k * sy));
    }
    const pebShape = spline([...pebRim, pebRim[0]], 4);
    const inPeb = inPoly(pebShape);
    let lens = '';
    // The velvet behind it, enlarged: its nap coarse, darker in front where the pebble shades it.
    lens += toneLines([LENS.x - LENS_IN, LENS.y - LENS_IN, LENS_IN * 2, LENS_IN * 2], 88, 1.7, (x, y) => {
      if (!lensIn(x, y) || inPeb(x, y)) return 0;
      const edge = Math.hypot((x - PEB.x) / PR.x, (y - PEB.y) / PR.y) - 1;
      // The one shadow, enlarged with the rest: from the pebble's foot toward the viewer.
      const fx = x - PEB.x;
      const fy = y - (PEB.y + PR.y * 0.45);
      const along = fx * SH.ux + fy * SH.uy;
      const across = Math.abs(fx * SH.uy - fy * SH.ux);
      const shadow = along > -PR.y && across < PR.x * 0.86 ? 1 : 0;
      return Math.max(0.42 + 0.3 * (1 - smooth(0, 0.22, edge)), 0.97 * shadow);
    }, { r: sub(r), wave: 0.3, step: 0.7, max: 1.1 });
    // Its shading, modeled as a dull round thing lit from behind the left shoulder: lines that curve
    // about the lit place, nothing on the shoulder itself, swelling toward the front and the right,
    // with a little light coming back off the cloth at the very rim.
    const LP = unit(v3(-0.5, -0.8, 0.36));
    const pebTone = (x: number, y: number) => {
      const u = (x - PEB.x) / PR.x;
      const v = (y - PEB.y) / PR.y;
      const q = u * u + v * v * (v > 0 ? 1.25 : 1);
      if (q > 1.2) return 0;
      const nz = Math.sqrt(Math.max(0, 1 - q)) * 0.9;
      const lam = (u * LP.x + v * LP.y + nz * LP.z) / (Math.hypot(u, v, nz) || 1);
      return 0.5 - 0.66 * lam - 0.2 * smooth(0.8, 1.05, q) * smooth(0, 0.4, -lam);
    };
    const lit = pt(PEB.x - PR.x * 0.78, PEB.y - PR.y * 0.92);
    const onPeb = (x: number, y: number) => lensIn(x, y) && inPeb(x, y);
    let shade = '';
    for (let rad = PR.x * 0.42; rad < PR.x * 2.3; rad += 0.86) {
      // Each cut a little out of true, as a stone is.
      const run = circlePts(lit.x, lit.y, rad, -40, 130, Math.round(rad * 1.6)).map((p) => {
        const a = Math.atan2(p.y - lit.y, p.x - lit.x);
        const k = 1 + (0.32 * Math.sin(a * 5 + 1) + 0.16 * Math.sin(a * 9 + rad * 0.2)) / rad;
        return pt(lit.x + (p.x - lit.x) * k, lit.y + (p.y - lit.y) * k);
      });
      shade += toneAlong(run, (x, y) => (onPeb(x, y) ? pebTone(x, y) : 0), 0.62, 0.1);
    }
    lens += solid(shade);
    // The deepest of it crossed once more.
    lens += toneLines([PEB.x - PR.x, PEB.y - PR.y, PR.x * 2, PR.y * 2], -62, 0.95, (x, y) => (onPeb(x, y) ? (pebTone(x, y) - 0.66) * 2.4 : 0), { r: sub(r), max: 0.5, step: 0.8 });
    const pr = sub(r);
    let specks = '';
    let flecks = '';
    for (let i = 0; i < 160; i++) {
      const x = LENS.x - LENS_IN + pr() * LENS_IN * 2;
      const y = LENS.y - LENS_IN + pr() * LENS_IN * 2;
      if (!lensIn(x, y) || !inPeb(x, y)) continue;
      // Fewer specks on the lit shoulder, where the eye reads them as light.
      if (pr() > 0.25 + 0.75 * smooth(2, 13, Math.hypot(x - lit.x, y - lit.y))) continue;
      if (pr() < 0.78) specks += `M${n2(x)} ${n2(y)}h0.01`;
      else flecks += `M${n2(x)} ${n2(y)}h0.01`;
    }
    lens += dots(specks, 0.45) + dots(flecks, 0.95);
    // A pit or two, and a hairline crack.
    lens += solid(poly(spline([pt(PEB.x + 2, PEB.y + 2.2), pt(PEB.x + 3.6, PEB.y + 1.6), pt(PEB.x + 4.2, PEB.y + 2.8), pt(PEB.x + 2.6, PEB.y + 3.2)], 3), true));
    lens += solid(poly(spline([pt(PEB.x - 5.4, PEB.y + 5.2), pt(PEB.x - 4.2, PEB.y + 4.8), pt(PEB.x - 4, PEB.y + 5.8)], 3), true));
    lens += lines(curve([pt(PEB.x - 1, PEB.y - 3), pt(PEB.x + 1.6, PEB.y - 1.2), pt(PEB.x + 2.4, PEB.y + 0.6)]), 0.3);
    lens += solid(pen([...pebRim, pebRim[0], pebRim[1]], 1.0, { profile: (t) => 0.6 + 0.4 * Math.sin(Math.PI * t), min: 0.6, r, steps: 3 }));
    out += `<clipPath id="§eclipse-lens"><circle cx="${LENS.x}" cy="${LENS.y}" r="${LENS_IN}"/></clipPath><g clip-path="url(#§eclipse-lens)">${lens}</g>`;
    // The glass itself: the window, caught across it.
    out += lines(curve(circlePts(LENS.x, LENS.y, LENS_IN - 2.2, 196, 248, 6)), 1.2, PAPER, ' opacity="0.95"');
    out += lines(curve(circlePts(LENS.x, LENS.y, LENS_IN - 4.2, 204, 232, 4)), 0.55, PAPER, ' opacity="0.9"');
    // Its brass ring, darker on the side away from the window.
    const ringTone = (x: number, y: number) => {
      const d = Math.hypot(x - LENS.x, y - LENS.y);
      if (d < LENS_IN || d > LENS_R) return 0;
      const a = Math.atan2(y - LENS.y, x - LENS.x);
      return 0.25 + 0.45 * (0.5 + 0.5 * Math.cos(a - 45 * D2R));
    };
    out += toneLines([LENS.x - LENS_R, LENS.y - LENS_R, LENS_R * 2, LENS_R * 2], 35, 0.62, ringTone, { r: sub(r) });
    out += `<circle cx="${LENS.x}" cy="${LENS.y}" r="${LENS_R - 0.2}" fill="none" stroke="${INK.lacquer}" stroke-width="1"/><circle cx="${LENS.x}" cy="${LENS.y}" r="${LENS_IN}" fill="none" stroke="${INK.lacquer}" stroke-width="0.5"/>`;
    // The hinge, and the horn case the glass folds into, lying open on the paper.
    const caseC = pt(LENS.x - 0.4, LENS.y + LENS_R + 6.8);
    out += `<ellipse cx="${n2(caseC.x)}" cy="${n2(caseC.y + 1.2)}" rx="9.6" ry="3.7" fill="${INK.lacquer}"/>`;
    out += `<ellipse cx="${n2(caseC.x)}" cy="${n2(caseC.y)}" rx="9.6" ry="3.7" fill="${PAPER}"/>`;
    out += toneLines([caseC.x - 10, caseC.y - 4, 20, 8], 8, 0.7, (x, y) => (inEllipse(caseC.x, caseC.y, 9.4, 3.5)(x, y) ? 0.62 + 0.25 * smooth(caseC.x - 6, caseC.x + 9, x) : 0), { r: sub(r) });
    out += `<ellipse cx="${n2(caseC.x)}" cy="${n2(caseC.y)}" rx="9.6" ry="3.7" fill="none" stroke="${INK.lacquer}" stroke-width="0.6"/>`;
    out += lines(curve(arcPts(caseC.x, caseC.y, 8, 2.6, 196, 300, 8)), 0.5, PAPER, ' opacity="0.9"');
    out += solid(pen([pt(LENS.x - 2.8, LENS.y + LENS_R + 0.8), pt(LENS.x + 2.8, LENS.y + LENS_R + 0.8)], 2.2, { profile: EVEN, straight: true, min: 0.9, r }));
    out += `<circle cx="${n2(LENS.x)}" cy="${n2(LENS.y + LENS_R + 0.8)}" r="0.55" fill="${PAPER}"/>`;

    /* ── The front of the bench: its edge, the dark under it, and a drawer with a brass knob. */
    out += solid(bar(IMG.x - 1, EDGE - 0.75, IMG_R + 1, EDGE + 0.75));
    out += toneRows(rowsBetween(EDGE + 1, EDGE + 4.2, 0.8, 0.8, sub(r)), IMG.x - 1, IMG_R + 1, () => 0.5, { r: sub(r), step: 1 });
    out += lines(`M${IMG.x - 1} ${EDGE + 4.6}H${IMG_R + 1}`, 0.7);
    const DRAWER = { x0: 24, x1: 100, y0: EDGE + 8 };
    const inDrawer = (x: number, y: number) => x > DRAWER.x0 - 0.8 && x < DRAWER.x1 + 0.8 && y > DRAWER.y0 - 0.8;
    out += toneRows(rowsBetween(EDGE + 5.4, IMG_B + 1, 0.85, 0.85, sub(r)), IMG.x - 1, IMG_R + 1, (x, y) => (inDrawer(x, y) ? 0 : 0.8 - 0.06 * smooth(100, IMG_R, x)), { r: sub(r), step: 1 });
    out += toneRows(rowsBetween(DRAWER.y0 + 1.4, IMG_B + 1, 1.1, 1.1, sub(r)), DRAWER.x0 + 0.5, DRAWER.x1 - 0.5, (x) => 0.42 + 0.16 * smooth(DRAWER.x0, DRAWER.x1, x), { r: sub(r), step: 1 });
    out += lines(`M${DRAWER.x0} ${IMG_B + 1}V${DRAWER.y0}H${DRAWER.x1}V${IMG_B + 1}`, 0.8) + lines(`M${DRAWER.x0 + 0.7} ${DRAWER.y0 + 0.8}H${DRAWER.x1 - 0.7}`, 0.5, PAPER);
    const knob = pt((DRAWER.x0 + DRAWER.x1) / 2, DRAWER.y0 + 6.2);
    out += `<circle cx="${n2(knob.x)}" cy="${n2(knob.y)}" r="1.9" fill="${INK.lacquer}" stroke="${PAPER}" stroke-width="0.45"/><circle cx="${n2(knob.x - 0.6)}" cy="${n2(knob.y - 0.6)}" r="0.55" fill="${PAPER}"/>`;

    /* ── Tweezers, put down, and a little of the dust a wheel leaves. */
    const tw = sub(r);
    out += lines(`M96 193.4L127 189.2M96.4 194.3L127.4 189.8`, 0.35, INK.lacquer, ' opacity="0.45"');
    out += solid(pen([pt(94.5, 191.6), pt(111, 189.7), pt(126.4, 187.6)], 1.0, { profile: (t) => 1 - t * 0.85, min: 0.15, r: tw }) + pen([pt(94.5, 192.4), pt(111, 191.1), pt(126.6, 188.2)], 1.0, { profile: (t) => 1 - t * 0.85, min: 0.15, r: tw }));
    out += dots(stipple(150, 193, 13, 2.2, 24, tw, 1.2), 0.32);

    return out;
  },
};
