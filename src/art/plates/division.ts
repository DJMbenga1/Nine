import { INK } from '../palette';
import { jit, type Pt, type Rand } from '../rough';
import { EVEN, TAPER, circlePts, curve, inPoly, lines, n1, n2, noise2, pen, poly, pt, rowsBetween, smooth, solid, spline, toneLines, toneRows } from '../ink';
import { posed, rock, sub, tuft, type FigureSpec } from '../motifs';
import { IMG, IMG_B, IMG_R, type PlateDef } from './frame';

/**
 * The Narrow Door. Evening on a wide plain, and every road on it runs to one wall, and the wall has
 * one door in it, a slit no wider than a hand, lit from inside. The queue has been forming all day.
 * The one at the front has turned sideways and is going through anyway: pressed as flat as a page,
 * gone as pale as one, it raises its hat to the one it arrived with. The bundles that would not
 * fold are heaped by the step. Others have sat down on theirs, by a wider door that was bricked up
 * long ago. The light falls along one road only.
 */

const PAPER = INK.bone;
/** Eye level: hidden behind the wall, at the door. */
const EYE = 93;
/** The foot of the wall, and its coping. */
const FOOT = 141;
const TOP = 46;
/** The door, at the vanishing point: everything in the plate runs to it. */
const VX = 116;
const DW = 1.2;
const DTOP = 97;
/** A person's height at the foot of the wall, and the wall's distance from the eye, in person-heights. */
const HD = 17;
const ZW = 16;
/** The bricked-up door: its middle, its width and its height. */
const BLIND = { x: 161, w: 12, h: 27 };

/** A point on the ground `x` across from the door and `z` in front of the wall, in person-heights. */
const G = (x: number, z: number): Pt => {
  const s = ZW / (ZW - z);
  return pt(VX + x * HD * s, EYE + (FOOT - EYE) * s);
};
/** How tall a person standing at screen height `y` is drawn. */
const hAt = (y: number) => (HD * (y - EYE)) / (FOOT - EYE);
/** Back from the screen to the ground: across and in front of the wall, in person-heights. */
const ground = (x: number, y: number) => {
  const s = (y - EYE) / (FOOT - EYE);
  return { X: (x - VX) / (HD * s), z: ZW - ZW / s };
};
const hashOf = (k: number) => ((Math.sin(k * 12.9898) * 43758.5453) % 1 + 1) % 1;

type Road = { pts: [number, number][]; w: number };
/** The roads, on the ground, from the door outward: points across and in front, and a half-width. */
const ROADS: Road[] = [
  // The one the light falls on, straight out from the door.
  { pts: [[0, 0], [0, 6], [0.05, 13]], w: 0.22 },
  // The queue's road, from the lower left.
  { pts: [[-0.2, 0], [-0.95, 0.5], [-1.75, 1.45], [-2.4, 2.9], [-2.75, 4.6], [-2.95, 6.6], [-3.1, 9.2], [-3.3, 12]], w: 0.25 },
  // Along the wall from the far left.
  { pts: [[-0.4, 0.05], [-2.4, 0.55], [-5.2, 1.05], [-8.5, 1.5]], w: 0.17 },
  // From the right.
  { pts: [[0.25, 0.05], [1.1, 0.9], [2.3, 2.3], [3.6, 3.7], [5.2, 5.0]], w: 0.2 },
  // A track from the lower right, past the one who stopped looking.
  { pts: [[0.15, 0.05], [0.7, 2.0], [1.5, 4.6], [2.2, 7.4], [2.6, 10.5]], w: 0.14 },
];

/** A road's two edges, sampled on the ground and carried to the screen. */
function roadEdges(road: Road): [Pt[], Pt[]] {
  const world = spline(road.pts.map(([x, z]) => pt(x, z)), 5);
  const left: Pt[] = [];
  const right: Pt[] = [];
  for (let i = 0; i < world.length; i++) {
    const a = world[Math.max(0, i - 1)];
    const b = world[Math.min(world.length - 1, i + 1)];
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const nx = -(b.y - a.y) / len;
    const nz = (b.x - a.x) / len;
    const p = world[i];
    // Roads come in wide and narrow to a path at the step.
    const w = road.w * (0.5 + 0.5 * smooth(0, 2.2, p.y));
    if (p.y > ZW - 4.5) break;
    left.push(G(p.x + nx * w, p.y + nz * w));
    right.push(G(p.x - nx * w, p.y - nz * w));
  }
  return [left, right];
}

/* ───────────── a light page ───────────── */

/** Drop points that a line would not miss: Ramer-Douglas-Peucker, to `tol` units. */
function rdp(pts: Pt[], tol: number): Pt[] {
  if (pts.length < 3) return pts;
  const stay = new Array<boolean>(pts.length).fill(false);
  stay[0] = stay[pts.length - 1] = true;
  const stack: [number, number][] = [[0, pts.length - 1]];
  while (stack.length) {
    const [i0, i1] = stack.pop()!;
    const a = pts[i0];
    const b = pts[i1];
    const vx = b.x - a.x;
    const vy = b.y - a.y;
    const len = Math.hypot(vx, vy);
    let worst = -1;
    let at = -1;
    for (let i = i0 + 1; i < i1; i++) {
      // An outline that comes back to where it began has no chord: measure from the start instead.
      const d = len > 1e-6 ? Math.abs((pts[i].x - a.x) * vy - (pts[i].y - a.y) * vx) / len : Math.hypot(pts[i].x - a.x, pts[i].y - a.y);
      if (d > worst) { worst = d; at = i; }
    }
    if (worst > tol) { stay[at] = true; stack.push([i0, at], [at, i1]); }
  }
  return pts.filter((_, i) => stay[i]);
}

/**
 * The stock figures are drawn with more points than a figure this small can show. Thin every
 * straight-segment outline to what the eye can find, at one decimal; curves and dots are left alone.
 */
function slim(markup: string, tol = 0.12): string {
  return markup.replace(/ d="([^"]*)"/g, (whole, d: string) => {
    if (/[^MLZ\d\s.,-]/.test(d)) return whole;
    const out = d.split(/(?=M)/).map((sp) => {
      const closed = /Z\s*$/.test(sp);
      const nums = sp.replace(/[MLZ]/g, ' ').trim().split(/[\s,]+/).map(Number);
      const pts: Pt[] = [];
      for (let i = 0; i + 1 < nums.length; i += 2) pts.push(pt(nums[i], nums[i + 1]));
      return rdp(pts, tol).map((p, i) => `${i ? 'L' : 'M'}${n1(p.x)} ${n1(p.y)}`).join('') + (closed ? 'Z' : '');
    }).join('');
    return ` d="${out}"`;
  });
}

/** A number string at a tenth of a unit, set apart from its neighbors in path data. */
const tenth = (v: string) =>
  v.replace(/-?\d*\.\d{2,}/g, (n: string, at: number, all: string) => {
    let s = n1(+n);
    if (n[0] === '-' && s[0] !== '-' && /[\d.]/.test(all[at - 1] ?? '')) s = ` ${s}`;
    if (all[at + n.length] === '.' && !s.includes('.')) s += '.0';
    return s;
  });

/**
 * The whole plate at a tenth of a unit, finer than it prints, with the commonest ink and the round
 * pen given once for everything instead of on every stroke.
 */
function settle(svg: string): string {
  const body = svg
    .replace(/ (d|cx|cy|rx|ry|r)="([^"]*)"/g, (_, k: string, v: string) => ` ${k}="${tenth(v)}"`)
    .replace(/ transform="rotate\(([^)]*)\)"/g, (_, v: string) => ` transform="rotate(${tenth(v)})"`)
    .replace(new RegExp(` fill="${INK.lacquer}"`, 'g'), '')
    .replace(/ stroke-line(cap|join)="round"/g, '');
  return `<g fill="${INK.lacquer}" stroke-linecap="round" stroke-linejoin="round">${body}</g>`;
}

/* ───────────── things and people ───────────── */

/**
 * Bundles: cloth tied at the neck, three ways, drawn once ten units high with the shadow to the right
 * and set down wherever one is needed. Strokes follow the round of the sack on its shadow side.
 */
function bundleDefs(r: Rand): string {
  let defs = '';
  for (let v = 0; v < 3; v++) {
    const lean = [0, 0.1, -0.08][v];
    const squat = [1, 0.86, 1.1][v];
    const P = (u: number, w: number) => pt((u + lean * w) * 10, -w * squat * 10);
    const shape = [P(-0.5, 0), P(-0.58, 0.36), P(-0.45, 0.74), P(-0.15, 0.92 - v * 0.03), P(0.18, 0.9), P(0.46, 0.7 + v * 0.04), P(0.58, 0.34), P(0.48, 0)];
    const outline = spline([...shape, shape[0]], 3);
    let d = '';
    for (let k = 0; k < 4; k++) {
      const t = 0.1 + (k / 4) * 0.32;
      d += curve([P(0.5 - t * 0.9, 0.06 + t * 0.2), P(0.56 - t, 0.36), P(0.44 - t * 0.85, 0.7 - t * 0.3)]);
    }
    d += curve([P(-0.07 + v * 0.04, 0.88), P(-0.2, 0.5), P(-0.25 + v * 0.06, 0.12)]);
    const knot = poly([P(-0.1, 0.87), P(-0.3 + v * 0.05, 1.15), P(-0.02, 1.02), P(0.15 + v * 0.03, 1.19), P(0.08, 0.86)], true);
    defs += `<g id="§dvB${v}">${solid(poly(outline, true), PAPER)}${lines(d, 0.45)}${solid(pen([...outline], 0.9, { profile: EVEN, min: 0.55, r }) + knot)}</g>`;
  }
  return defs;
}
/** A bundle set down at (cx, by), `w` wide and `h` tall, its shadow side `away` (1 right, -1 left). */
const bundle = (cx: number, by: number, w: number, h: number, away = 1, v = 0) =>
  `<use href="#§dvB${v % 3}" transform="translate(${n1(cx)} ${n1(by)}) scale(${(w * away / 10).toFixed(3)} ${(h / 10).toFixed(3)})"/>`;

/** A contact shadow under someone's feet: a few short level strokes. */
function footShadow(x: number, y: number, w: number, r: Rand): string {
  let d = '';
  for (let k = 0; k < 3; k++) {
    const yy = y + 0.2 + k * 0.5;
    const half = w * (1 - k * 0.3) * (0.9 + r() * 0.2);
    d += `M${n1(x - half)} ${n1(yy)}L${n1(x + half)} ${n1(yy)}`;
  }
  return lines(d, Math.max(0.3, w * 0.1));
}

/** The stock figure, thinned; on anyone small its buttons are finer than the plate prints. */
const figure = (markup: string, h: number) => {
  const m = slim(markup);
  return h < 22 ? m.replace(/<circle [^>]*opacity="0\.8"\/>/g, '') : m;
};

let bundleCount = 0;
/** A figure in profile from the stock, with a bundle on a stick over the shoulder, or a sack on the back. */
function walker(spec: FigureSpec, r: Rand, carry: 'bindle' | 'sack' | 'none' = 'none'): string {
  const f = spec.face ?? 1;
  const h = spec.h;
  const s: FigureSpec = carry === 'bindle' ? { ...spec, near: [pt(0.07, 0.12), pt(0.07, 0.0)] } : spec;
  const who = posed(s, r);
  const ink = figure(who.markup, h);
  if (carry === 'bindle') {
    const hand = who.near;
    const end = pt(hand.x - f * h * 0.28, hand.y - h * 0.15);
    const stick = pen([pt(hand.x + f * h * 0.04, hand.y + h * 0.02), end], Math.max(0.3, h * 0.02), { profile: EVEN, min: 0.7, straight: true, r });
    return ink + solid(slim(stick)) + bundle(end.x - f * h * 0.01, end.y + h * 0.16, h * 0.17, h * 0.19, -f, bundleCount++);
  }
  if (carry === 'sack') {
    const back = pt(who.shoulder.x - f * h * 0.1, who.shoulder.y + h * 0.18);
    return bundle(back.x, back.y, h * 0.19, h * 0.25, f, bundleCount++) + ink;
  }
  return ink;
}

/** Someone who has given up for today: sat on their bundle, facing the door. */
function sitter(x: number, y: number, h: number, face: 1 | -1, r: Rand, o: Partial<FigureSpec> = {}): string {
  return bundle(x - face * h * 0.04, y, h * 0.29, h * 0.31, -face, bundleCount++) + figure(posed({ x, y, h, face, stance: 'sit', light: face === 1 ? 1 : -1, ...o }, r).markup, h);
}

export const plate: PlateDef | null = {
  accent: 'gilt',
  note: { x: IMG.x + 3, y: IMG_B + 14, rotate: -1.1 },
  draftNote: 'Two arrived together. One went in.',
  draw(r: Rand, accent: string) {
    bundleCount = 0;
    let out = `<defs>${bundleDefs(sub(r))}</defs>`;

    // ── The light first, under the ink: the slit, a breath of it on the wall, and what falls out
    // of it along the road, laid in strokes from the step and thinning as it goes.
    const beamW = (z: number) => DW / HD / 2 + z * 0.038;
    const wedge = (z1: number) => poly([G(-beamW(0), 0), G(beamW(0), 0), G(beamW(z1), z1), G(-beamW(z1), z1)], true);
    out += `<path d="${wedge(10.5)}" fill="${accent}" opacity="0.14"/><path d="${wedge(6)}" fill="${accent}" opacity="0.18"/><path d="${wedge(2.6)}" fill="${accent}" opacity="0.22"/>`;
    let streaks = '';
    for (let i = 0; i < 18; i++) {
      const u = (i / 17) * 2 - 1;
      const reach = 2 + r() * 6.5 * (1 - Math.abs(u) * 0.6);
      streaks += pen([G(u * beamW(0) * 0.7, 0.05), G(u * beamW(reach) * 0.92, reach)], 1.3 + r() * 1.5, { profile: TAPER, min: 0.04, straight: true, r });
    }
    out += slim(`<path d="${streaks}" fill="${accent}" opacity="0.38"/>`, 0.1);
    out += `<ellipse cx="${VX}" cy="${(DTOP + FOOT) / 2 + 2}" rx="8.5" ry="${(FOOT - DTOP) / 2 + 8}" fill="${accent}" opacity="0.2"/>`;
    out += `<path d="${poly([pt(VX - DW / 2 - 0.5, FOOT + 0.5), ...circlePts(VX, DTOP + DW / 2, DW / 2 + 0.5, 180, 360, 8), pt(VX + DW / 2 + 0.5, FOOT + 0.5)], true)}" fill="${accent}" opacity="0.9"/>`;

    // ── The sky: quiet, level, darkening upward as the evening comes on; two long thin clouds.
    const cloud = (x: number, y: number) => Math.max(0, 1 - ((x - 62) / 46) ** 2 - ((y - 30.5) / 1.3) ** 2) + Math.max(0, 1 - ((x - 152) / 30) ** 2 - ((y - 37.5) / 1.0) ** 2);
    const skyTone = (x: number, y: number) => (0.03 + 0.42 * (1 - smooth(IMG.y, TOP - 2, y)) ** 1.6) * (1 - smooth(0.05, 0.6, cloud(x, y)));
    out += toneRows(rowsBetween(IMG.y + 0.7, TOP - 1, 1.3, 2.3, sub(r)), IMG.x - 1, IMG_R + 1, skyTone, { r: sub(r), step: 0.9, min: 0.12 });
    out += lines(curve([pt(26, 31.9), pt(60, 32.4), pt(104, 31.7)]) + curve([pt(130, 38.6), pt(152, 39), pt(174, 38.4)]), 0.22, INK.lacquer, ' opacity="0.8"');

    // ── The wall: ashlar in courses, tall and short by turns, hatched along the courses. About the
    // door each block is cut a shade apart from its neighbors, its top arris catching the sky and
    // its bed dark; toward the far ends the masonry softens into plain stone. The wall darkens away
    // from the door, toward its foot and its ends, and round the door it is lifted, as if the light
    // came a little way through the stone.
    const jr = sub(r);
    const beds: number[] = [FOOT];
    while (beds[beds.length - 1] > TOP + 6) beds.push(beds[beds.length - 1] - (beds.length % 2 ? 7.4 + jr() * 1.6 : 4.8 + jr() * 1.2));
    const joints: number[][] = beds.map(() => {
      const js: number[] = [];
      let x = IMG.x - 2 - jr() * 24;
      while (x < IMG_R + 30) { js.push(x); x += 15 + jr() * 17; }
      return js;
    });
    const stain = noise2(77, 26);
    const glow = (x: number, y: number) => smooth(0.2, 1.7, ((x - VX) / 12.5) ** 2 + ((y - (DTOP + FOOT) / 2 - 3) / 36) ** 2);
    const wallAt = (x: number, y: number) => {
      let c = 0;
      while (c < beds.length - 1 && beds[c + 1] > y) c++;
      const js = joints[c];
      let b = 0;
      while (b < js.length - 1 && js[b + 1] < x) b++;
      return { c, b, below: beds[c] - y, above: y - (beds[c + 1] ?? TOP + 3), jl: x - js[b] };
    };
    const cut = (x: number, y: number) => (1 - smooth(22, 78, Math.abs(x - VX))) * (0.6 + 0.4 * smooth(TOP + 8, TOP + 45, y));
    const wallTone = (x: number, y: number) => {
      if (y > FOOT - 0.2 || y < TOP + 4.6) return 0;
      if (Math.abs(x - VX) < DW / 2 + 2.2 && y > DTOP - 1) return 0;
      let v = 0.27 + 0.2 * smooth(TOP + 10, FOOT, y) ** 1.4 + 0.2 * smooth(14, 92, Math.abs(x - VX)) + 0.06 * (1 - smooth(6, 30, Math.min(x - IMG.x, IMG_R - x)));
      v += Math.max(0, stain(x, y) - 0.5) * 0.24 * smooth(TOP + 40, FOOT, y);
      const k = cut(x, y);
      const m = wallAt(x, y);
      if (k > 0.12) {
        const id = m.c * 31 + m.b;
        if (m.above < 0.2 + 0.3 * k) return 0;
        if (m.jl < 0.34 * k && hashOf(id + 0.5) > 0.18) return 0;
        v += (hashOf(id) - 0.5) * 0.15 * k;
        if (m.below < 1.1) v += 0.2 * k;
        if (m.jl < 1.0) v += 0.1 * k;
      } else if (m.below < 0.9) {
        // Out here only the courses show, faintly.
        v += 0.08;
      }
      v *= 0.2 + 0.8 * glow(x, y);
      return v;
    };
    out += toneLines([IMG.x - 1, TOP + 4, IMG.w + 2, FOOT - TOP - 4], 0, 1.0, wallTone, { r: sub(r), wave: 0.06, step: 0.8 });

    // The wider door, bricked up long ago; it is still there.
    {
      const { x: bx, w: bw, h: bh } = BLIND;
      const spring = FOOT - bh + bw / 2;
      const arch = [pt(bx - bw / 2, FOOT), pt(bx - bw / 2, spring), ...circlePts(bx, spring, bw / 2, 180, 360, 10), pt(bx + bw / 2, FOOT)];
      let brick = '';
      let rows = 0;
      for (let yy = FOOT - 1.8; yy > FOOT - bh + 0.8; yy -= 1.8, rows++) {
        const half = yy > spring ? bw / 2 : Math.sqrt(Math.max(0, (bw / 2) ** 2 - (spring - yy) ** 2));
        if (half < 1) continue;
        for (let xx = bx - half + 0.6 + (rows % 2) * 1.4; xx < bx + half - 0.8; xx += 2.8) if (jr() < 0.7) brick += `M${n1(xx)} ${n1(yy)}v-1.5`;
      }
      out += `<path d="${poly(arch, true)}" fill="${PAPER}" opacity="0.35"/>` + lines(brick, 0.32, PAPER);
      out += solid(slim(pen(arch, 0.6, { profile: EVEN, min: 0.5, r })));
      let vous = '';
      for (let a = 186; a <= 354; a += 21) {
        const rad = (a * Math.PI) / 180;
        vous += `M${n1(bx + (Math.cos(rad) * bw) / 2)} ${n1(spring + (Math.sin(rad) * bw) / 2)}L${n1(bx + Math.cos(rad) * (bw / 2 + 2.8))} ${n1(spring + Math.sin(rad) * (bw / 2 + 2.8))}`;
      }
      out += lines(vous + curve(circlePts(bx, spring, bw / 2 + 2.8, 184, 356, 10)), 0.3);
    }

    // The coping: a course of capstones with a lip, its top worn uneven; weather has run down from
    // it in places; a bush has rooted in it.
    const capTop: Pt[] = [];
    for (let x = IMG.x - 2; x <= IMG_R + 2; x += 8) capTop.push(pt(x, TOP + (x > 72 && x < 82 ? 1.0 : 0) + jit(r) * 0.18));
    let cap = `M${IMG.x - 1} ${TOP + 1.3}H${IMG_R + 1}M${IMG.x - 1} ${TOP + 2.2}H${IMG_R + 1}`;
    for (let x = IMG.x + 3 + jr() * 6; x < IMG_R; x += 12 + jr() * 7) cap += `M${n1(x)} ${TOP + 0.4}v2.5`;
    out += lines(cap, 0.32);
    out += solid(slim(pen(capTop, 1.2, { profile: EVEN, min: 0.8, r, straight: true })));
    out += solid(slim(pen([pt(IMG.x - 2, TOP + 3.1), pt(IMG_R + 2, TOP + 3.2)], 1.2, { profile: EVEN, min: 0.85, straight: true, r })));
    let drips = '';
    for (const [cx, n, len] of [[24, 5, 12], [62, 4, 8], [90, 6, 15], [148, 4, 10], [174, 6, 13]] as const) {
      for (let i = 0; i < n; i++) {
        const x0 = cx + jit(jr) * 4.5;
        const l = len * (0.35 + jr() * 0.65);
        drips += `M${n1(x0)} ${TOP + 4.4}Q${n1(x0 + jit(jr) * 0.5)} ${n1(TOP + 4.4 + l * 0.5)} ${n1(x0 + jit(jr) * 0.6)} ${n1(TOP + 4.4 + l)}`;
      }
    }
    out += lines(drips, 0.22, INK.lacquer, ' opacity="0.55"');
    let bush = '';
    for (let i = 0; i < 9; i++) {
      const rad = ((-160 + i * 17 + jit(r) * 6) * Math.PI) / 180;
      const len = 3 + r() * 3.2;
      bush += pen([pt(42 + jit(r) * 0.6, TOP), pt(42 + Math.cos(rad) * len * 0.5, TOP + Math.sin(rad) * len * 0.6), pt(42 + Math.cos(rad) * len, TOP + Math.sin(rad) * len * 0.9)], 0.55, { profile: TAPER, min: 0.15, r, steps: 2 });
    }
    out += solid(slim(bush)) + slim(tuft(132, TOP, 2.4, sub(r)));

    // ── The door: a slit with a round head, cut sharp in dressed jambs; a relieving arch over it.
    const jamb = (x: number, y: number) => {
      const d = Math.abs(x - VX);
      if (d < DW / 2 + 0.25 || d > DW / 2 + 2.1 || y > FOOT - 0.4 || y < DTOP - 1.2 - (d - DW / 2) * 0.8) return 0;
      return 0.4 + 0.22 * smooth(DW / 2 + 0.4, DW / 2 + 2, d) * (x > VX ? 1 : 0.55);
    };
    out += toneLines([VX - DW / 2 - 3, DTOP - 4, DW + 6, FOOT - DTOP + 4], 90, 0.62, jamb, { r: sub(r), wave: 0.04 });
    out += lines(`M${n2(VX - DW / 2 - 2.1)} ${FOOT - 0.4}V${n2(DTOP - 0.6)}M${n2(VX + DW / 2 + 2.1)} ${FOOT - 0.4}V${n2(DTOP - 0.6)}`, 0.32);
    out += solid(slim(pen([pt(VX - DW / 2, FOOT), pt(VX - DW / 2, DTOP + DW / 2), ...circlePts(VX, DTOP + DW / 2, DW / 2, 180, 360, 6), pt(VX + DW / 2, FOOT)], 0.5, { profile: EVEN, min: 0.8, r })));
    let arch = '';
    for (let a = 204; a <= 336; a += 22) {
      const rad = (a * Math.PI) / 180;
      arch += `M${n1(VX + Math.cos(rad) * 3.4)} ${n1(DTOP + 3.4 + Math.sin(rad) * 3.4)}L${n1(VX + Math.cos(rad) * 6)} ${n1(DTOP + 3.4 + Math.sin(rad) * 6)}`;
    }
    out += lines(arch + curve(circlePts(VX, DTOP + 3.4, 6, 198, 342, 8)), 0.26, INK.lacquer, ' opacity="0.8"');
    out += solid(slim(pen([pt(VX - 5, FOOT - 0.1), pt(VX + 5, FOOT - 0.1)], 1.0, { profile: EVEN, min: 0.7, straight: true, r })));

    // ── The plain: a patchwork of fields whose furrows close up toward the wall, the roads worn
    // pale across it, and the door's light along the one road it falls on. Darker toward the near
    // edge, where the evening has already arrived.
    const roads = ROADS.map(roadEdges);
    const inRoad = roads.map(([a, b]) => inPoly([...a, ...b.slice().reverse()]));
    const mottle = noise2(9, 7);
    const fieldOf = (X: number, z: number) => {
      const row = Math.floor((z + 0.3) / 1.4);
      const col = Math.floor((X + row * 1.37 + 40) / (1.9 + (row % 3) * 0.5));
      return hashOf(row * 91.7 + col * 47.3);
    };
    const fieldTone = (x: number, y: number) => {
      if (y < FOOT + 0.4) return 0;
      const { X, z } = ground(x, y);
      const k = fieldOf(X, z);
      let v = k < 0.28 ? 0.1 : k < 0.58 ? 0.19 : k < 0.84 ? 0.27 : 0.35;
      v *= 0.8 + 0.5 * smooth(FOOT + 15, IMG_B, y) + 0.25 * smooth(30, 80, Math.abs(x - VX));
      v *= 0.86 + 0.28 * mottle(x, y);
      // In the light the ground is almost bare, and barer toward the middle of it.
      const across = Math.abs(X) / beamW(Math.max(0, z));
      if (across < 1.15) v *= 0.12 + 0.88 * smooth(0.55, 1.15, across);
      for (const hit of inRoad) if (hit(x, y)) { v *= 0.35; break; }
      // The trodden ground before the door, pale; the wall's foot in its own shadow.
      const apron = (X / 2.4) ** 2 + (z / 0.8) ** 2;
      if (apron < 1) v *= 0.25 + 0.75 * smooth(0.35, 1, apron);
      else if (z < 0.22) v = Math.max(v, 0.36);
      return v;
    };
    out += toneRows(rowsBetween(FOOT + 0.6, IMG_B + 1, 0.72, 2.5, sub(r), 0.85), IMG.x - 1, IMG_R + 1, fieldTone, { r: sub(r), step: 1.0, min: 0.13, floor: 0.06 });
    out += solid(slim(pen([pt(IMG.x - 2, FOOT), pt(IMG_R + 2, FOOT)], 0.85, { profile: EVEN, min: 0.8, straight: true, r })));
    // The roads' edges, broken where the verge has crept over; two ruts in each.
    let edges = '';
    let ruts = '';
    const er = sub(r);
    roads.forEach(([a, b], i) => {
      for (const side of [a, b]) {
        let run: Pt[] = [];
        const flush = () => { if (run.length > 1) edges += curve(rdp(run, 0.15)); run = []; };
        for (const p of side) {
          const { X } = ground(p.x, p.y);
          if (p.y < FOOT + 1.4 || (i === 0 && Math.abs(X) < 0.6) || er() < 0.1) { flush(); continue; }
          run.push(p);
        }
        flush();
      }
      if (i > 0) {
        const mid = (t: number) => rdp(a.map((p, k) => pt(p.x + ((b[k]?.x ?? p.x) - p.x) * t, p.y + ((b[k]?.y ?? p.y) - p.y) * t)).filter((p) => p.y > FOOT + 3), 0.15);
        ruts += curve(mid(0.36)) + curve(mid(0.64));
      }
    });
    out += lines(edges, 0.3) + lines(ruts, 0.2, INK.lacquer, ' opacity="0.7"');

    // ── The people, drawn from the wall outward so the nearer stand in front.
    const figs: { y: number; ink: () => string }[] = [];
    const add = (y: number, ink: () => string) => figs.push({ y, ink });

    // The one going through. Turned sideways and pressed as flat as a page, it has gone as pale as
    // one; its back is already folded into the slit, its front still out here, and it raises its
    // hat to the queue.
    add(FOOT - 0.3, () => {
      const h = HD * 1.02;
      const edge = VX - DW / 2;
      const fx = edge + h * 0.02;
      const spec: FigureSpec = { x: fx, y: FOOT - 0.3, h, face: -1, lean: -3, hat: 'bare', light: 1, near: [pt(0.13, -0.05), pt(0.07, -0.19)], far: [pt(0.02, 0.15), pt(0.05, 0.28)] };
      const who = posed(spec, sub(r));
      const blank = slim(who.markup).replace(new RegExp(`fill="${INK.lacquer}"`, 'g'), `fill="${PAPER}"`).replace(new RegExp(`stroke="${PAPER}"`, 'g'), `stroke="${INK.lacquer}"`);
      // The hat, lifted, still ink.
      const hx = who.near.x - h * 0.01;
      const hy = who.near.y - h * 0.035;
      const hat = solid(poly([pt(hx - h * 0.034, hy), pt(hx - h * 0.03, hy - h * 0.1), pt(hx + h * 0.036, hy - h * 0.104), pt(hx + h * 0.04, hy)], true) + poly([pt(hx - h * 0.068, hy + h * 0.006), pt(hx + h * 0.072, hy - h * 0.002), pt(hx + h * 0.07, hy + h * 0.016), pt(hx - h * 0.066, hy + h * 0.02)], true));
      const back = fx + h * 0.135 - edge;
      const k = (DW * 0.95) / back;
      const tall = FOOT - h * 1.25;
      const defs = `<defs><g id="§dvP" stroke="${INK.lacquer}" stroke-width="0.42" stroke-linejoin="round">${blank}</g>`
        + `<clipPath id="§dvL"><rect x="${n2(edge - 14)}" y="${n2(tall)}" width="14" height="${n2(h * 1.35)}"/></clipPath>`
        + `<clipPath id="§dvR"><rect x="${n2(edge)}" y="${n2(tall)}" width="${n2(DW + 0.6)}" height="${n2(h * 1.35)}"/></clipPath></defs>`;
      // Where it folds into the slit, a crease, and the folded part in shadow.
      const crease = lines(`M${n2(edge)} ${n2(FOOT - h * 0.9)}L${n2(edge)} ${n2(FOOT - h * 0.13)}`, 0.3);
      const shade = `<rect x="${n2(edge)}" y="${n2(tall)}" width="${n2(DW)}" height="${n2(h * 1.3)}" fill="${INK.lacquer}" opacity="0.35"/>`;
      return defs + `<g clip-path="url(#§dvL)"><use href="#§dvP"/></g><g clip-path="url(#§dvR)"><g transform="matrix(${n2(k)} 0 0 1 ${n2(edge * (1 - k))} 0)"><use href="#§dvP"/></g>${shade}</g>` + crease + hat;
    });
    // The bundles that would not fold, heaped beside the step: the newest on top.
    add(FOOT + 0.2, () => {
      let heap = '';
      [[127.5, FOOT + 0.7, 4.2], [123.6, FOOT + 0.5, 4.6], [131, FOOT + 0.4, 3.8], [119.6, FOOT + 0.9, 4.4], [125.8, FOOT - 2.9, 4.0], [129.4, FOOT - 2.6, 3.5], [122, FOOT - 2.4, 3.6], [127.2, FOOT - 5.8, 3.4]].forEach(([bx, by, bw], i) => {
        heap += bundle(bx, by, bw, bw * (0.9 + hashOf(i) * 0.15), i % 3 === 1 ? -1 : 1, i);
      });
      return heap;
    });

    // The queue, along the road from the left, each turned toward the door; the first of them wears
    // the same hat as the one who has just gone in. The last few are still arriving.
    const queue: [number, number, Partial<FigureSpec>, 'bindle' | 'sack' | 'none'][] = [
      [-0.72, 0.3, { hat: 'top', near: [pt(0.1, 0.1), pt(0.12, 0.22)] }, 'none'],
      [-1.05, 0.68, { hat: 'hood', coat: 'robe', lean: -2 }, 'sack'],
      [-1.38, 1.12, { hat: 'top', lean: 5 }, 'bindle'],
      [-1.7, 1.6, { hat: 'cap', coat: 'short', far: [pt(-0.05, 0.12), pt(0.04, 0.2)] }, 'none'],
      [-2.0, 2.2, { hat: 'top', lean: -4 }, 'sack'],
      [-2.28, 2.9, { hat: 'brim', beard: true, lean: 2 }, 'bindle'],
      [-2.5, 3.7, { hat: 'hood', coat: 'robe', lean: 7 }, 'none'],
    ];
    for (const [qx, qz, o, carry] of queue) {
      const p = G(qx, qz);
      const h = hAt(p.y);
      add(p.y, () => footShadow(p.x, p.y, h * 0.13, sub(r)) + walker({ x: p.x, y: p.y, h, face: 1, stance: 'stand', light: 1, ...o }, sub(r), carry));
    }
    for (const [qx, qz, carry, hat] of [[-2.82, 5.6, 'bindle', 'brim'], [-2.95, 7.3, 'sack', 'top']] as const) {
      const p = G(qx, qz);
      const h = hAt(p.y);
      add(p.y, () => footShadow(p.x, p.y, h * 0.12, sub(r)) + walker({ x: p.x, y: p.y, h, face: 1, stance: 'walk', lean: 5, hat }, sub(r), carry));
    }
    // Along the wall from the left, three more, walking together.
    for (const [qx, qz, carry, hat] of [[-4.45, 1.0, 'bindle', 'top'], [-5.05, 1.08, 'none', 'brim'], [-5.65, 1.16, 'sack', 'top']] as const) {
      const p = G(qx, qz);
      add(p.y, () => walker({ x: p.x, y: p.y, h: hAt(p.y), face: 1, stance: 'walk', lean: 4, hat }, sub(r), carry));
    }
    // Those who have sat down, by the wall on the far side of the light, before the door that was
    // bricked up.
    const sat: [number, number, Partial<FigureSpec>][] = [
      [1.95, 0.22, { hat: 'top', lean: -4, near: [pt(0.13, 0.07), pt(0.21, -0.03)] }],
      [2.75, 0.42, { hat: 'brim', lean: 16, near: [pt(0.12, 0.12), pt(0.19, 0.2)], far: [pt(0.1, 0.14), pt(0.2, 0.2)] }],
      [3.55, 0.26, { hat: 'hood', coat: 'robe', lean: -10 }],
    ];
    for (const [qx, qz, o] of sat) {
      const p = G(qx, qz);
      add(p.y, () => sitter(p.x, p.y, hAt(p.y), -1, sub(r), o));
    }
    // And nearer, one who sat down a long time ago and has stopped looking.
    add(208, () => footShadow(166, 208, 7, sub(r)) + sitter(166, 208, hAt(208) * 0.92, -1, sub(r), { hat: 'top', lean: 20, near: [pt(0.16, 0.13), pt(0.14, 0.03)], far: [pt(0.12, 0.17), pt(0.2, 0.25)] }));

    figs.sort((a, b) => a.y - b.y);
    for (const f of figs) out += f.ink();

    // ── The foreground: grass at the verges, a stone or two.
    for (const [gx, gy, s] of [[22, 215, 5.5], [86, 218, 5], [140, 216, 4.4], [182, 213, 5.5], [33, 196, 4]] as const) out += slim(tuft(gx, gy, s, sub(r)));
    out += slim(rock(80, 204, 4.4, 2.5, sub(r)) + rock(150, 196, 3, 1.7, sub(r)));
    return settle(out);
  },
  pencil() {
    // Added afterward, in pencil: from the note up the road to the one going through.
    const a = pt(103, IMG_B + 9.4);
    const tip = pt(112.2, 134);
    const via = pt(104.5, 158);
    const back = Math.atan2(via.y - tip.y, via.x - tip.x);
    const wing = (s: number) => pt(tip.x + Math.cos(back + s * 0.45) * 2.6, tip.y + Math.sin(back + s * 0.45) * 2.6);
    return `<g opacity="0.8">${lines(curve([a, pt(99.5, 196), via, tip]) + poly([wing(1), tip, wing(-1)]), 0.5, '#5a3d26')}</g>`;
  },
};
