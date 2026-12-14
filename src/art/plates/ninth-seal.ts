import { INK } from '../palette';
import { jit, type Pt, type Rand } from '../rough';
import { EVEN, SWELL, TAPER, curve, inPoly, lines, n1, n2, pen, poly, pt, rowsBetween, smooth, solid, spline, toneLines, toneRows } from '../ink';
import { sub } from '../motifs';
import { IMG, IMG_B, IMG_R, type PlateDef } from './frame';

/**
 * The Ninth Seal. The heavens as the old cosmographers drew them: the earth at the center, the seven
 * spheres of the planets nested round it like the skins of an onion, the fixed stars beyond them,
 * the ninth sphere graduated at its rim like an instrument, and past everything clouds, and a light
 * that the spheres shut out.
 *
 * A plain ladder stands on the earth and leans up through all of it. At every sphere a seal was
 * pressed across the ladder where the ring closes, and every one of those seals has been broken, half
 * left on either rail; on each sphere's rim hangs what was paid to break it: a hat on the Moon's, a
 * muffler on Mercury's, gloves on Venus's, a coat on its hanger on the Sun's, a waistcoat on Mars's,
 * boots on Jupiter's and the trousers on Saturn's. The soul has got as far as the Eighth in its
 * nightshirt and is pushing at the seal there, which is whole. So is the Ninth's, above it, which
 * bears the figure of the board.
 */

const C = pt(100, 212);
const RAD = Math.PI / 180;
const PAPER = INK.bone;
const LAC = INK.lacquer;
/** The inner edge of each planet's sphere, the Moon's to Saturn's, and last the firmament. */
const R = [19, 31, 44, 59, 76, 95, 116, 138] as const;
const R8 = 160;
const R9 = 179;
/** Where the ninth sphere's graduated rim begins. */
const RIM = R9 - 3.6;
const EARTH = 15;

// The ladder: its foot on the earth, leaning a little to the right, measured along its length.
const LEAN = 10 * RAD;
const U = pt(Math.sin(LEAN), -Math.cos(LEAN));
const N = pt(Math.cos(LEAN), Math.sin(LEAN));
const F0 = pt(95.5, 198.2);
const along = (s: number, a = 0): Pt => pt(F0.x + U.x * s + N.x * a, F0.y + U.y * s + N.y * a);
const HW = (s: number) => 5 - 0.0055 * s;
/** How far up the ladder it meets the sphere of radius `rr`. */
const sAt = (rr: number, a = 0) => {
  const q = pt(F0.x + N.x * a - C.x, F0.y + N.y * a - C.y);
  const b = U.x * q.x + U.y * q.y;
  return -b + Math.sqrt(b * b - (q.x * q.x + q.y * q.y) + rr * rr);
};
const S_TOP = 190;
const S8 = sAt(R[7] + 0.6);
const S9 = sAt(R8 + 0.4);
const SEAL8 = { c: along(S8), r: 6.4 };
const SEAL9 = { c: along(S9), r: 7.8 };
const SOUL_H = 28;
const S_FEET = S8 - SEAL8.r - 2.6 - SOUL_H;

const at = (rad: number, deg: number): Pt => pt(C.x + Math.cos(deg * RAD) * rad, C.y + Math.sin(deg * RAD) * rad);
const angleOf = (p: Pt) => ((Math.atan2(p.y - C.y, p.x - C.x) / RAD) + 360) % 360;
const fromC = (x: number, y: number) => Math.hypot(x - C.x, y - C.y);

type Sign = 'moon' | 'mercury' | 'venus' | 'sun' | 'mars' | 'jupiter' | 'saturn';
/** Each planet on its own sphere, on the side away from its garment. */
const PLANETS: { sign: Sign; r: number; deg: number; s: number; halo: number }[] = [
  { sign: 'moon', r: 25, deg: 340, s: 3.4, halo: 1.6 },
  { sign: 'mercury', r: 37.6, deg: 214, s: 3.1, halo: 2.1 },
  { sign: 'venus', r: 51.6, deg: 318, s: 3.3, halo: 2.1 },
  { sign: 'sun', r: 67.4, deg: 221, s: 3.9, halo: 4.7 },
  { sign: 'mars', r: 85.6, deg: 315, s: 3.5, halo: 2.1 },
  { sign: 'jupiter', r: 105.6, deg: 228, s: 3.7, halo: 2.1 },
  { sign: 'saturn', r: 127, deg: 306, s: 3.9, halo: 2.1 },
];

type Garment = 'hat' | 'scarf' | 'gloves' | 'coat' | 'waistcoat' | 'boots' | 'trousers';
/** What was given back, sphere by sphere: each hung from the outer rim of its sphere, beside the ladder. */
const GARMENTS: { kind: Garment; ring: number; dx: number; k: number; swing: number }[] = [
  { kind: 'hat', ring: R[1], dx: -13.5, k: 1.3, swing: 4 },
  { kind: 'scarf', ring: R[2], dx: 14, k: 1.35, swing: -3 },
  { kind: 'gloves', ring: R[3], dx: -15.5, k: 1.35, swing: 2 },
  { kind: 'coat', ring: R[4], dx: 19.5, k: 1.3, swing: -2 },
  { kind: 'waistcoat', ring: R[5], dx: -18, k: 1.25, swing: 3 },
  { kind: 'boots', ring: R[6], dx: 18.5, k: 1.3, swing: -4 },
  { kind: 'trousers', ring: R[7], dx: -18.5, k: 1.12, swing: 2 },
];

/** The fixed stars: angle, distance from the earth, size. */
const STARS: [number, number, number][] = [
  [241, 146, 1.6], [250, 155.5, 1.1], [257, 143.5, 1.8], [263, 156.5, 0.9], [287, 145, 1.4], [292, 155, 1.7], [298, 147.5, 1.0],
  [302, 156, 1.3], [246.5, 151, 0.8], [270, 151.5, 1.1], [294.5, 141.5, 0.8], [238.5, 156.5, 1.2], [305, 144, 0.9], [254, 149.5, 0.7],
  [236, 145.5, 0.8], [243.5, 142.5, 0.9], [248, 157, 1.3], [259.5, 152.5, 1.2], [266, 145, 0.8], [283.5, 157, 0.9], [290, 150.5, 0.7],
  [300.5, 142, 1.1], [296.5, 157.5, 0.8], [253.5, 141, 1.0],
];

/** The banks of cloud past the ninth sphere: the line of their edge toward the heavens, and the way in to the corner. */
const BANKS: { edge: Pt[]; into: Pt }[] = [
  { edge: [pt(9, 66), pt(19, 55), pt(29, 46.5), pt(40, 39.5), pt(52, 33), pt(64, 27.5), pt(76, 22.5), pt(88, 15)], into: pt(-0.62, -0.785) },
  { edge: [pt(112, 15), pt(123, 22.5), pt(134, 26.5), pt(146, 31), pt(158, 37), pt(170, 44.5), pt(180, 53.5), pt(191, 66)], into: pt(0.62, -0.785) },
];

/* ───────────── small geometry ───────────── */

/** A circular arc as SVG arc commands: short on the page however long the arc. Degrees clockwise from east. */
function arcD(cx: number, cy: number, rr: number, a0: number, a1: number, chunk = 60, fmt = n2): string {
  const n = Math.max(1, Math.ceil(Math.abs(a1 - a0) / chunk));
  const P = (a: number) => pt(cx + Math.cos(a * RAD) * rr, cy + Math.sin(a * RAD) * rr);
  const p0 = P(a0);
  let d = `M${fmt(p0.x)} ${fmt(p0.y)}`;
  for (let i = 1; i <= n; i++) {
    const p = P(a0 + ((a1 - a0) * i) / n);
    d += `A${fmt(rr)} ${fmt(rr)} 0 0 ${a1 > a0 ? 1 : 0} ${fmt(p.x)} ${fmt(p.y)}`;
  }
  return d;
}

/** The stretches of a ring about the earth that fall inside the picture. */
function ringRuns(rr: number, margin = 1.5): [number, number][] {
  const runs: [number, number][] = [];
  let start = -1;
  let prev = 0;
  for (let a = 90; a <= 450; a += 0.5) {
    const p = at(rr, a);
    const inside = p.x > IMG.x - margin && p.x < IMG_R + margin && p.y > IMG.y - margin && p.y < IMG_B + margin;
    if (inside) {
      if (start < 0) start = a;
      prev = a;
    } else if (start >= 0) {
      runs.push([start, prev]);
      start = -1;
    }
  }
  if (start >= 0) runs.push([start, prev]);
  return runs;
}

/** A ring about the earth, drawn only where the picture shows it, with a gap where the ladder goes through. */
function ring(rr: number, open = false): string {
  let gap: [number, number] | null = null;
  if (open) {
    const a = angleOf(along(sAt(rr, -HW(0) - 0.6), -HW(0) - 0.6)) + 360;
    const b = angleOf(along(sAt(rr, HW(0) + 0.6), HW(0) + 0.6)) + 360;
    gap = [Math.min(a, b), Math.max(a, b)];
  }
  let d = '';
  for (const [a0, a1] of ringRuns(rr)) {
    if (gap && a0 < gap[1] && a1 > gap[0]) {
      if (gap[0] > a0) d += arcD(C.x, C.y, rr, a0, gap[0], 60, n1);
      if (gap[1] < a1) d += arcD(C.x, C.y, rr, gap[1], a1, 60, n1);
    } else d += arcD(C.x, C.y, rr, a0, a1, 60, n1);
  }
  return d;
}

/** The accent mixed into the paper, for a wash that has to lie flat over another. */
function mix(hex: string, k: number): string {
  const a = parseInt(hex.slice(1), 16);
  const g = parseInt(PAPER.slice(1), 16);
  return `#${[16, 8, 0].map((s) => Math.round(((g >> s) & 255) + (((a >> s) & 255) - ((g >> s) & 255)) * k).toString(16).padStart(2, '0')).join('')}`;
}

/** A band of the given width along a center line, cut in a V at its end if asked: a ribbon. */
function band(path: readonly Pt[], w: number, vcut = false): Pt[] {
  const left: Pt[] = [];
  const right: Pt[] = [];
  for (let i = 0; i < path.length; i++) {
    const a = path[Math.max(0, i - 1)];
    const b = path[Math.min(path.length - 1, i + 1)];
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const nx = (-(b.y - a.y) / len) * (w / 2);
    const ny = ((b.x - a.x) / len) * (w / 2);
    left.push(pt(path[i].x + nx, path[i].y + ny));
    right.push(pt(path[i].x - nx, path[i].y - ny));
  }
  const end = path[path.length - 1];
  const prev = path[path.length - 2];
  const len = Math.hypot(end.x - prev.x, end.y - prev.y) || 1;
  const notch = vcut ? [pt(end.x - ((end.x - prev.x) / len) * w * 0.75, end.y - ((end.y - prev.y) / len) * w * 0.75)] : [];
  return [...left, ...notch, ...right.reverse()];
}

/* ───────────── the spheres, toned ───────────── */

const CUTS = [0.12, 0.17, 0.23, 0.3, 0.38, 0.47, 0.57, 0.68, 0.8, 0.94] as const;
const cutOf = (w: number) => {
  let c = 0;
  while (c < CUTS.length - 1 && (CUTS[c] + CUTS[c + 1]) / 2 < w) c++;
  return c;
};

/**
 * Lines round the earth, each swelling with `tone` as an engraver's line does, cut as circular arcs
 * so that a heaven's worth of them stays light on the page.
 */
function toneArcs(radii: readonly number[], tone: (x: number, y: number) => number, r: Rand, wob = 0.16): string {
  const paths: string[] = CUTS.map(() => '');
  for (let i = 0; i < radii.length; i++) {
    const rr = radii[i];
    const gap = Math.abs((radii[i + 1] ?? radii[i - 1] ?? rr + 1.5) - rr);
    const max = gap * 0.8;
    const step = Math.min(4, 1.3 / rr / RAD);
    const ph = r() * 6.28;
    const k = 3 + r() * 4;
    let cls = -1;
    let run: { a: number; rad: number }[] = [];
    const flush = () => {
      if (cls >= 0 && run.length > 1) paths[cls] += runD(run);
      run = [];
    };
    for (let a = 92; a <= 448; a += step) {
      const rad = rr + Math.sin(ph + a * RAD * k) * wob;
      const p = at(rad, a);
      if (p.x < IMG.x - 1.5 || p.x > IMG_R + 1.5 || p.y < IMG.y - 1.5 || p.y > IMG_B + 1.5) { flush(); cls = -1; continue; }
      const v = Math.max(0, Math.min(1, tone(p.x, p.y)));
      const w = max * v;
      if (v < 0.05 || w < 0.1) { flush(); cls = -1; continue; }
      const c = cutOf(w);
      if (c !== cls) {
        const last = run[run.length - 1];
        flush();
        if (last) run.push(last);
        cls = c;
      }
      run.push({ a, rad });
    }
    flush();
  }
  const body = paths.map((d, c) => (d ? `<path d="${d}" stroke-width="${CUTS[c]}"/>` : '')).join('');
  return `<g fill="none" stroke="currentColor" stroke-linecap="round">${body}</g>`;
}

function runD(run: { a: number; rad: number }[]): string {
  const p0 = at(run[0].rad, run[0].a);
  let d = `M${n1(p0.x)} ${n1(p0.y)}`;
  let last = run[0];
  for (let i = 1; i < run.length; i++) {
    const q = run[i];
    if (q.a - last.a >= 24 || i === run.length - 1) {
      const p = at(q.rad, q.a);
      const rad = (q.rad + last.rad) / 2;
      d += `A${n1(rad)} ${n1(rad)} 0 0 1 ${n1(p.x)} ${n1(p.y)}`;
      last = q;
    }
  }
  return d;
}

/** 1 in the open, falling to 0 round anything that must stand on bare paper. */
function reserve(x: number, y: number): number {
  let k = 1;
  // The ladder's rails.
  const s = (x - F0.x) * U.x + (y - F0.y) * U.y;
  const a = (x - F0.x) * N.x + (y - F0.y) * N.y;
  const hw = HW(s);
  k = Math.min(k, smooth(0.95, 1.8, Math.min(Math.abs(a + hw), Math.abs(a - hw))));
  for (const p of PLANETS) {
    const c = at(p.r, p.deg);
    const d = Math.hypot(x - c.x, y - c.y);
    if (d < p.s + p.halo + 1) k = Math.min(k, smooth(p.s + p.halo - 0.6, p.s + p.halo + 0.6, d));
  }
  for (const sl of [SEAL8, SEAL9]) {
    const d = Math.hypot(x - sl.c.x, y - sl.c.y);
    if (d < sl.r + 3) k = Math.min(k, smooth(sl.r + 1.1, sl.r + 2.2, d));
  }
  for (const [deg, rr, sz] of STARS) {
    const c = at(rr, deg);
    const d = Math.hypot(x - c.x, y - c.y);
    if (d < sz + 2) k = Math.min(k, smooth(sz * 0.8 + 0.4, sz * 0.8 + 1.1, d));
  }
  return k;
}

/** Each planetary sphere bare within and shadowed under its outer rim; the eighth and ninth nearly shut. */
function sphereTone(x: number, y: number): number {
  const d = fromC(x, y);
  if (d < R[0] || d > RIM) return 0;
  let v: number;
  if (d < R[7]) {
    let k = 0;
    while (k < 6 && d >= R[k + 1]) k++;
    const t = (d - R[k]) / (R[k + 1] - R[k]);
    v = (0.24 + k * 0.03) * smooth(0.3, 1, t) ** 1.3;
  } else if (d < R8) v = 0.42 + 0.1 * smooth(R[7], R8, d);
  else v = 0.62;
  let near = 99;
  for (const b of [...R, R8, RIM]) near = Math.min(near, Math.abs(d - b));
  v *= smooth(0.4, 1.0, near);
  v *= 0.8 + 0.4 * ((x - IMG.x) / IMG.w);
  return v * reserve(x, y);
}

/* ───────────── the heavens' furniture ───────────── */

function planet(p: (typeof PLANETS)[number], r: Rand): string {
  const c = at(p.r, p.deg);
  const s = p.s;
  let out = '';
  if (p.sign === 'sun') {
    let rays = '';
    for (let i = 0; i < 16; i++) {
      const a = ((i / 16) * 360 + 7) * RAD;
      const long = i % 2 === 0;
      const r0 = s + 0.5;
      const r1 = s + (long ? 3.4 : 2.2);
      rays += pen([pt(c.x + Math.cos(a) * r0, c.y + Math.sin(a) * r0), pt(c.x + Math.cos(a) * r1, c.y + Math.sin(a) * r1)], long ? 0.85 : 0.6, { profile: TAPER, min: 0.05, straight: true, r });
    }
    out += solid(rays);
    out += `<circle cx="${n2(c.x)}" cy="${n2(c.y)}" r="${s}" fill="${PAPER}"/>`;
    const inside = (x: number, y: number) => Math.hypot(x - c.x, y - c.y) < s - 0.3;
    out += toneLines([c.x - s, c.y - s, s * 2, s * 2], 30, 0.62, (x, y) => (inside(x, y) ? 0.5 * smooth(0, s, (x - c.x) * 0.7 + (y - c.y) * 0.7) : 0), { r: sub(r) });
    out += lines(arcD(c.x, c.y, s, 0, 360, 90), 0.6);
    // A sleepy face: lids down, a long nose, a small mouth.
    out += lines(`M${n2(c.x - 1.8)} ${n2(c.y - 0.75)}q0.55 0.45 1.1 0M${n2(c.x + 0.6)} ${n2(c.y - 0.75)}q0.55 0.45 1.1 0M${n2(c.x + 0.05)} ${n2(c.y - 0.55)}l0.35 1.3l-0.55 0.15M${n2(c.x - 0.85)} ${n2(c.y + 1.6)}q0.85 0.45 1.7 0`, 0.32);
    return out;
  }
  if (p.sign === 'moon') {
    const tipB = pt(c.x + 0.5 * s, c.y + 0.87 * s);
    const tipT = pt(c.x + 0.5 * s, c.y - 0.87 * s);
    const outer: Pt[] = [];
    for (let a = 300; a >= 60; a -= 20) outer.push(pt(c.x + Math.cos(a * RAD) * s, c.y + Math.sin(a * RAD) * s));
    const face = [tipB, pt(c.x + 0.12 * s, c.y + 0.5 * s), pt(c.x + 0.02 * s, c.y + 0.3 * s), pt(c.x + 0.16 * s, c.y + 0.18 * s), pt(c.x + 0.05 * s, c.y + 0.1 * s), pt(c.x + 0.42 * s, c.y - 0.02 * s), pt(c.x + 0.08 * s, c.y - 0.2 * s), pt(c.x + 0.14 * s, c.y - 0.5 * s), tipT];
    const shape = [...outer, ...face.slice(1, -1)];
    out += `<path d="${poly(shape, true)}" fill="${PAPER}" stroke="${PAPER}" stroke-width="1.6" stroke-linejoin="round"/>`;
    const inside = inPoly(shape);
    out += toneLines([c.x - s, c.y - s, s * 2, s * 2], 90, 0.6, (x, y) => (inside(x, y) ? 0.42 * (1 - smooth(c.x - s, c.x + 0.2 * s, x)) + 0.06 : 0), { r: sub(r) });
    out += solid(pen(outer, 0.75, { profile: SWELL, min: 0.3, r }));
    out += lines(curve(face), 0.38);
    out += `<circle cx="${n2(c.x - 0.1 * s)}" cy="${n2(c.y - 0.24 * s)}" r="0.28" fill="${LAC}"/>`;
    return out;
  }
  // The others: a roundel with the planet's sign in it.
  out += `<circle cx="${n2(c.x)}" cy="${n2(c.y)}" r="${n2(s + 0.5)}" fill="${PAPER}" stroke="${LAC}" stroke-width="0.55"/>`;
  out += lines(arcD(c.x, c.y, s + 1.25, 0, 360, 90), 0.22);
  out += lines(glyphD(p.sign, c, s * 0.62), 0.48);
  return out;
}

function glyphD(sign: Sign, c: Pt, g: number): string {
  const P = (x: number, y: number) => `${n2(c.x + x * g)} ${n2(c.y + y * g)}`;
  const circ = (x: number, y: number, rr: number) => `M${P(x + rr, y)}A${n2(rr * g)} ${n2(rr * g)} 0 1 1 ${P(x - rr, y)}A${n2(rr * g)} ${n2(rr * g)} 0 1 1 ${P(x + rr, y)}`;
  switch (sign) {
    case 'mercury':
      return `M${P(-0.44, -1.02)}Q${P(0, -0.42)} ${P(0.44, -1.02)}${circ(0, -0.3, 0.36)}M${P(0, 0.06)}L${P(0, 1.0)}M${P(-0.34, 0.58)}L${P(0.34, 0.58)}`;
    case 'venus':
      return `${circ(0, -0.36, 0.46)}M${P(0, 0.1)}L${P(0, 1.02)}M${P(-0.36, 0.62)}L${P(0.36, 0.62)}`;
    case 'mars':
      return `${circ(-0.2, 0.24, 0.46)}M${P(0.13, -0.09)}L${P(0.72, -0.68)}M${P(0.26, -0.72)}L${P(0.76, -0.72)}L${P(0.76, -0.22)}`;
    case 'jupiter':
      return `M${P(-0.64, -0.6)}C${P(-0.52, -1.02)} ${P(0.1, -0.96)} ${P(-0.1, -0.44)}C${P(-0.22, -0.14)} ${P(-0.5, 0.12)} ${P(-0.64, 0.32)}L${P(0.68, 0.32)}M${P(0.34, -0.8)}L${P(0.34, 1.0)}`;
    default:
      return `M${P(-0.3, -1.0)}L${P(-0.3, 0.52)}M${P(-0.64, -0.66)}L${P(0.08, -0.66)}M${P(-0.3, -0.06)}C${P(-0.04, -0.44)} ${P(0.52, -0.32)} ${P(0.38, 0.12)}C${P(0.28, 0.42)} ${P(0.1, 0.6)} ${P(0.36, 0.86)}L${P(0.58, 0.92)}`;
  }
}

/** A star as a point of light in the dark: a little four-rayed cut, long up and down. */
function starD(c: Pt, s: number): string {
  const b = s * 0.62;
  const w = s * 0.2;
  return `M${n2(c.x)} ${n2(c.y - s)}L${n2(c.x + w)} ${n2(c.y - w)}L${n2(c.x + b)} ${n2(c.y)}L${n2(c.x + w)} ${n2(c.y + w)}L${n2(c.x)} ${n2(c.y + s)}L${n2(c.x - w)} ${n2(c.y + w)}L${n2(c.x - b)} ${n2(c.y)}L${n2(c.x - w)} ${n2(c.y - w)}Z`;
}

/** Points along a polyline at the given distance. */
function pointAlong(line: readonly Pt[], lens: readonly number[], at: number): Pt {
  let i = 1;
  while (i < lens.length - 1 && lens[i] < at) i++;
  const t = Math.max(0, Math.min(1, (at - lens[i - 1]) / (lens[i] - lens[i - 1] || 1)));
  return pt(line[i - 1].x + (line[i].x - line[i - 1].x) * t, line[i - 1].y + (line[i].y - line[i - 1].y) * t);
}

/**
 * A bank of cloud in a corner of the plate, the way the old cosmographers drew one: round billows run
 * together under one outline, each billow edged only underneath, where it rolls over the one below,
 * and shaded in strokes that follow its curve on the side away from the light.
 */
function cloudBank(bank: (typeof BANKS)[number], r: Rand): string {
  const { edge, into } = bank;
  const lens = [0];
  for (let i = 1; i < edge.length; i++) lens.push(lens[i - 1] + Math.hypot(edge[i].x - edge[i - 1].x, edge[i].y - edge[i - 1].y));
  const total = lens[lens.length - 1];
  const away = Math.atan2(-into.y, -into.x) / RAD;
  const lobes: { c: Pt; rho: number; row: number }[] = [];
  for (const row of [3, 2, 1, 0]) {
    for (let at = row % 2 ? 2 + r() * 3 : r() * 3; at < total + 3;) {
      const t = Math.min(1, Math.max(0, at / total));
      const rho = (row ? 5.4 + row * 1.1 : 3.9) + (row ? 3.6 : 3.0) * Math.sin(Math.PI * t) * (0.5 + r() * 0.9);
      const e = pointAlong(edge, lens, Math.min(at, total));
      const depth = rho * 0.94 + row * 6.6 + jit(r) * (row ? 2.4 : 1.1);
      const c = pt(e.x + into.x * depth, e.y + into.y * depth);
      at += rho * (row ? 1.15 : 1.3) * (0.85 + r() * 0.3);
      if (c.x + rho < IMG.x || c.x - rho > IMG_R || c.y + rho < IMG.y) continue;
      lobes.push({ c, rho, row });
    }
  }
  const disc = (l: (typeof lobes)[number]) => `<circle cx="${n2(l.c.x)}" cy="${n2(l.c.y)}" r="${n2(l.rho)}"`;
  // One outline round them all: every billow stroked, then every billow filled over the inner half of it.
  let out = `<g fill="${PAPER}" stroke="${LAC}" stroke-width="1.1">${lobes.map((l) => `${disc(l)}/>`).join('')}</g>`;
  out += `<g fill="${PAPER}" stroke="${LAC}" stroke-width="0.26">`;
  for (const l of lobes) {
    const span = l.row ? 76 + r() * 26 : 104;
    let d = arcD(l.c.x, l.c.y, l.rho, away - span + jit(r) * 10, away + span + jit(r) * 10, 120);
    const turn = 44 + jit(r) * 12;
    for (let j = 1; j <= (l.row ? 3 : 4); j++) {
      const rr = l.rho - 0.68 * j;
      if (rr < 1.2) break;
      const half = 80 - 16 * j;
      d += arcD(l.c.x, l.c.y, rr, turn - half, turn + half, 179);
    }
    out += `${disc(l)} stroke="none"/><path d="${d}" fill="none"/>`;
  }
  return out + '</g>';
}

/* ───────────── what was given back ───────────── */

/** Where a garment hangs: the point on the ring `dx` to one side of the ladder. */
function hangAt(ring: number, dx: number): Pt {
  let y = C.y - ring;
  let x = 0;
  for (let i = 0; i < 4; i++) {
    x = F0.x + (F0.y - y) * Math.tan(LEAN) + dx;
    y = C.y - Math.sqrt(ring * ring - (x - C.x) ** 2);
  }
  return pt(x, y);
}

function garment(kind: Garment, r: Rand, k: number): string {
  const S = (pts: Pt[]) => pts.map((q) => pt(q.x * k, q.y * k));
  const sd = (d: string) => d.replace(/-?\d*\.?\d+/g, (m) => n2(Number(m) * k));
  const box = (x: number, y: number, w: number, h: number): [number, number, number, number] => [x * k, y * k, w * k, h * k];
  const halo = (pts: readonly Pt[], fill: string, w = 1.1) => `<path d="${poly(pts, true)}" fill="${fill}" stroke="${PAPER}" stroke-width="${w}" stroke-linejoin="round" paint-order="stroke"/>`;
  const hook = (to: number) => lines(sd(`M-0.55 0.9C-0.65 -0.95 0.85 -0.95 0.75 0.35L0.05 ${to}`), 0.4);
  let out = '';
  switch (kind) {
    case 'hat': {
      out += hook(2.6);
      const crown = S([pt(-2.25, 2.1), pt(2.15, 2.0), pt(1.8, 6.6), pt(-1.85, 6.7)]);
      const brim = spline(S([pt(-3.7, 6.2), pt(-2.3, 6.85), pt(0, 7.05), pt(2.3, 6.8), pt(3.7, 6.1), pt(3.3, 7.25), pt(0, 7.95), pt(-3.3, 7.35)]), 3);
      let g = halo(crown, LAC) + halo(brim, LAC);
      g += `<path d="${poly(crown, true)}" fill="${LAC}"/>`;
      g += lines(sd(`M-1.45 2.55L-1.25 6.1M-1.85 5.75L1.8 5.68M-2.1 2.15Q0 2.75 2.0 2.05`), 0.34, PAPER, ' opacity="0.85"');
      g += lines(sd(`M-3.1 6.75Q0 7.6 3.1 6.6`), 0.3, PAPER, ' opacity="0.7"');
      out += `<g transform="rotate(9 0 ${n2(2.6 * k)})">${g}</g>`;
      break;
    }
    case 'scarf': {
      const left = S([pt(-1.75, 0.5), pt(-0.15, 0.55), pt(-0.25, 5), pt(-0.5, 10.4), pt(-2.35, 10.6), pt(-2.15, 5.1)]);
      const right = S([pt(0.15, 0.55), pt(1.75, 0.5), pt(1.95, 4), pt(2.35, 7.7), pt(0.55, 7.95), pt(0.25, 4.1)]);
      const fold = spline(S([pt(-1.8, 0.7), pt(-1.25, -0.75), pt(0, -1.2), pt(1.25, -0.75), pt(1.8, 0.7)]), 3);
      out += halo([...fold, pt(1.8 * k, 0.7 * k), pt(-1.8 * k, 0.7 * k)], PAPER) + halo(left, PAPER) + halo(right, PAPER);
      // Stripes across each end near the fringe.
      const across = (q: Pt[], y0: number, y1: number) => {
        const xl = (y: number) => q[5].x + ((q[4].x - q[5].x) * (y - q[5].y)) / (q[4].y - q[5].y);
        const xr = (y: number) => q[2].x + ((q[3].x - q[2].x) * (y - q[2].y)) / (q[3].y - q[2].y);
        const a = y0 * k;
        const b = y1 * k;
        return `M${n2(xl(a))} ${n2(a)}L${n2(xr(a))} ${n2(a)}L${n2(xr(b))} ${n2(b)}L${n2(xl(b))} ${n2(b)}Z`;
      };
      out += solid(across(left, 7.4, 8.3) + across(left, 8.9, 9.5) + across(right, 5.0, 5.8) + across(right, 6.4, 6.9));
      out += lines(poly(left, true) + poly(right, true) + curve(fold), 0.42);
      out += lines(sd(`M-1.2 1.2L-1.35 7.2M1.05 1.2L1.35 5`), 0.22);
      let fringe = '';
      for (let i = 0; i < 5; i++) fringe += `M${n2((-2.2 + i * 0.42) * k)} ${n2(10.6 * k)}l${n2(jit(r) * 0.2)} 1.2`;
      for (let i = 0; i < 4; i++) fringe += `M${n2((0.75 + i * 0.45) * k)} ${n2((7.9 - i * 0.06) * k)}l${n2(jit(r) * 0.2)} 1.1`;
      out += lines(fringe, 0.26);
      break;
    }
    case 'gloves': {
      const glove: Pt[] = [
        pt(-1.25, 0), pt(1.25, 0), pt(1.2, 1.6), pt(1.35, 1.8), pt(1.35, 3.0), pt(2.0, 3.6), pt(2.35, 4.6), pt(1.9, 4.85), pt(1.3, 4.15),
        pt(1.32, 5.1), pt(1.24, 6.95), pt(0.78, 7.2), pt(0.56, 5.5), pt(0.46, 7.5), pt(-0.08, 7.58), pt(-0.2, 5.5), pt(-0.3, 7.3), pt(-0.8, 7.25),
        pt(-0.88, 5.45), pt(-0.98, 6.6), pt(-1.38, 6.45), pt(-1.35, 4.6), pt(-1.35, 1.8), pt(-1.2, 1.6),
      ];
      for (const [gx, gy, rot, flip] of [[-1.8, 0.7, 7, 1], [1.8, 1.6, -12, -1]] as const) {
        const pts = S(glove.map((q) => pt(q.x * flip, q.y)));
        const inside = inPoly(pts);
        let g = halo(pts, PAPER, 1.0);
        g += toneLines(box(-2.6, 0, 5.2, 8), 90, 0.55, (x, y) => (inside(x, y) ? 0.08 + 0.4 * smooth(-0.5, 1.4, (x / k) * flip) * smooth(1.6, 3, y / k) : 0), { r: sub(r) });
        g += lines(poly(pts, true), 0.38);
        g += lines(sd(`M-1.2 1.6L1.2 1.6M${-0.4 * flip} 2.4L${-0.55 * flip} 5.2M${0.15 * flip} 2.4L${0.12 * flip} 5.3M${0.7 * flip} 2.4L${0.85 * flip} 5.1`), 0.22);
        // The cuff turned over the rim.
        g += `<path d="${sd(`M${-1.3 * flip} 0.05Q0 -1.5 ${1.3 * flip} 0.05Z`)}" fill="${PAPER}" stroke="${LAC}" stroke-width="0.34"/>`;
        out += `<g transform="translate(${n2(gx * k)} ${n2(gy * k)}) rotate(${rot})">${g}</g>`;
      }
      break;
    }
    case 'coat': {
      out += hook(2.7);
      out += solid(pen(S([pt(-5.6, 4.0), pt(0, 2.55), pt(5.6, 4.0)]), 1.05, { profile: EVEN, min: 0.6, r }));
      const coat = S([
        pt(-1.5, 2.6), pt(-4.6, 3.45), pt(-5.85, 4.4), pt(-6.5, 8.0), pt(-6.6, 12.4), pt(-5.0, 12.6), pt(-4.75, 8.5), pt(-4.5, 11.0), pt(-4.8, 15.4),
        pt(-2.4, 15.75), pt(-0.45, 11.5), pt(0.45, 11.5), pt(2.4, 15.75), pt(4.8, 15.4), pt(4.5, 11.0), pt(4.75, 8.5), pt(5.0, 12.6), pt(6.6, 12.4),
        pt(6.5, 8.0), pt(5.85, 4.4), pt(4.6, 3.45), pt(1.5, 2.6), pt(0.55, 4.6), pt(0, 7.3), pt(-0.55, 4.6),
      ]);
      out += halo(coat, LAC, 1.2);
      // In paper: the lapels, the front edge, the seams, the cuffs, a pocket, and the lit edge.
      out += lines(sd('M-1.5 2.6L-2.5 5.3L-0.25 7.6M1.5 2.6L2.5 5.3L0.25 7.6M0 7.4L0 11.4M-4.7 8.5L-4.75 4.6M4.7 8.5L4.75 4.6M-6.55 11.0L-5.0 11.15M6.55 11.0L5.0 11.15M-3.6 9.7L-2.0 9.75M-6.1 5.0Q-6.45 8 -6.35 11.6'), 0.34, PAPER, ' opacity="0.85"');
      out += `<g fill="${PAPER}" opacity="0.9">${[8.3, 9.5, 10.7].map((y) => `<circle cx="${n2(-0.7 * k)}" cy="${n2(y * k)}" r="0.34"/>`).join('')}</g>`;
      out += lines(sd(`M-3.8 13.6L-3.4 15.4M3.6 13.2L3.9 15.3`), 0.26, PAPER, ' opacity="0.6"');
      break;
    }
    case 'waistcoat': {
      out += hook(2.7);
      out += solid(pen(S([pt(-4.3, 3.7), pt(0, 2.55), pt(4.3, 3.7)]), 0.95, { profile: EVEN, min: 0.6, r }));
      const vest = S([
        pt(-1.2, 2.65), pt(-3.3, 3.3), pt(-2.9, 5.4), pt(-3.7, 6.0), pt(-3.8, 10.6), pt(-2.1, 11.5), pt(-0.3, 12.6), pt(-0.15, 10.9),
        pt(0.15, 10.9), pt(0.3, 12.6), pt(2.1, 11.5), pt(3.8, 10.6), pt(3.7, 6.0), pt(2.9, 5.4), pt(3.3, 3.3), pt(1.2, 2.65), pt(0.3, 4.8), pt(0, 7.4), pt(-0.3, 4.8),
      ]);
      const inside = inPoly(vest);
      out += halo(vest, PAPER, 1.1);
      out += toneLines(box(-4, 2.5, 8, 10.5), 50, 0.7, (x, y) => (inside(x, y) ? 0.36 + 0.3 * smooth(-1, 3.8, x / k) : 0), { r: sub(r) });
      out += toneLines(box(-4, 2.5, 8, 10.5), 130, 1.2, (x, y) => (inside(x, y) ? 0.22 : 0), { r: sub(r) });
      out += lines(poly(vest, true), 0.5);
      out += lines(sd(`M0 7.4L0 10.9M-3.2 8.6L-1.9 8.65M1.9 8.65L3.2 8.6`), 0.42);
      out += `<g fill="${PAPER}" stroke="${LAC}" stroke-width="0.2">${[7.9, 8.9, 9.9].map((y) => `<circle cx="${n2(-0.45 * k)}" cy="${n2(y * k)}" r="0.36"/>`).join('')}</g>`;
      // The watch chain, out of its pocket; the watch has gone with it.
      out += lines(sd(`M-0.45 8.9Q-1.4 9.9 -2.5 8.75M-2.55 8.75Q-3.3 11.2 -2.9 13.4`), 0.28, LAC, ' stroke-dasharray="0.4 0.32"');
      out += `<circle cx="${n2(-2.9 * k)}" cy="${n2(14.2 * k)}" r="${n2(0.85 * k)}" fill="${PAPER}" stroke="${LAC}" stroke-width="0.42"/>`;
      out += lines(sd(`M-2.9 14.2l0 -0.55M-2.9 14.2l0.4 0.15`), 0.22);
      break;
    }
    case 'boots': {
      out += lines(sd(`M-0.5 0.7C-0.6 -0.9 0.7 -0.9 0.55 0.6M0 0.6L-2.4 4.5M0 0.6L2.3 6.1`), 0.32);
      const boot: Pt[] = [pt(-1.0, 0), pt(1.0, 0), pt(1.12, 4.5), pt(1.2, 5.7), pt(-0.6, 5.75), pt(-3.2, 5.7), pt(-3.7, 5.2), pt(-3.3, 4.45), pt(-1.25, 3.7)];
      for (const [bx, by, rot, flip] of [[-2.3, 4.3, 6, 1], [2.3, 5.9, -9, -1]] as const) {
        const pts = S(boot.map((q) => pt(q.x * flip, q.y)));
        let g = halo(pts, LAC, 1.0);
        g += lines(sd(`M${-0.95 * flip} 0.45Q0 0.95 ${0.95 * flip} 0.45M${-3.35 * flip} 5.05Q${-1.8 * flip} 5.25 ${1.1 * flip} 5.05M${-0.75 * flip} 0.7L${-0.8 * flip} 3.6M${-3.2 * flip} 4.7Q${-2.6 * flip} 4.1 ${-1.6 * flip} 3.95`), 0.3, PAPER, ' opacity="0.85"');
        g += `<g fill="${PAPER}">${[0, 1, 2, 3].map((i) => `<circle cx="${n2(-0.35 * flip * k)}" cy="${n2((0.9 + i * 0.75) * k)}" r="0.2"/>`).join('')}</g>`;
        out += `<g transform="translate(${n2(bx * k)} ${n2(by * k)}) rotate(${rot})">${g}</g>`;
      }
      break;
    }
    case 'trousers': {
      out += solid(pen(S([pt(-2.2, 4.3), pt(-1.5, 1.6), pt(-1.1, 0.3), pt(-0.75, -0.75), pt(-0.35, 0.3)]), 0.7, { profile: EVEN, min: 0.7, r }) + pen(S([pt(2.2, 4.3), pt(1.5, 1.6), pt(1.1, 0.3), pt(0.75, -0.75), pt(0.35, 0.3)]), 0.7, { profile: EVEN, min: 0.7, r }));
      const legs = S([pt(-3.3, 4.0), pt(3.3, 4.0), pt(3.55, 11.5), pt(3.45, 20.2), pt(0.75, 20.4), pt(0.3, 10.4), pt(-0.3, 10.4), pt(-0.75, 20.4), pt(-3.45, 20.2), pt(-3.55, 11.5)]);
      const inside = inPoly(legs);
      out += halo(legs, PAPER, 1.1);
      // Pinstripes, swelling on the side of each leg away from the light.
      out += toneLines(box(-3.8, 4, 7.6, 16.6), 90, 0.75, (x, y) => {
        if (!inside(x, y) || y < 5.2 * k) return 0;
        const xx = x / k;
        const leg = xx < 0 ? (xx + 3.5) / 3 : (xx - 0.5) / 3;
        return 0.16 + 0.4 * smooth(0.35, 1, leg);
      }, { r: sub(r), wave: 0.05 });
      out += lines(poly(legs, true), 0.5);
      out += lines(sd(`M-3.35 5.1L3.35 5.1M0 5.1L0.05 9.4M-3.45 19.3L-0.8 19.4M0.8 19.4L3.4 19.3`), 0.3);
      out += lines(sd(`M-2.0 5.6L-2.15 19.2M2.1 5.6L2.2 19.2`), 0.32, PAPER, ' opacity="0.8"');
      out += `<g fill="${LAC}"><circle cx="${n2(-2.2 * k)}" cy="${n2(4.5 * k)}" r="0.34"/><circle cx="${n2(2.2 * k)}" cy="${n2(4.5 * k)}" r="0.34"/></g>`;
      break;
    }
  }
  return out;
}

/* ───────────── the seals ───────────── */

function waxBlob(c: Pt, rad: number, r: Rand, drips: number[]): Pt[] {
  const ph = r() * 6.28;
  const pts: Pt[] = [];
  for (let a = 0; a < 360; a += 15) {
    let k = 1 + Math.sin(ph + a * RAD * 3) * 0.045 + jit(r) * 0.025;
    for (const d of drips) {
      const off = Math.abs(((a - d + 540) % 360) - 180);
      k += 0.17 * Math.exp(-((off / 11) ** 2));
    }
    pts.push(pt(c.x + Math.cos(a * RAD) * rad * k, c.y + Math.sin(a * RAD) * rad * k));
  }
  return pts;
}

/**
 * A seal that has been broken: it was pressed across the ladder where the ring is shut, and the wax has
 * cracked in two. A half is left on each rail, sagging outward.
 */
function brokenSeal(k: number, r: Rand): { wax: string; ink: string } {
  let wax = '';
  let ink = '';
  for (const side of [-1, 1]) {
    const s = sAt(R[k], side * (HW(0) + 0.5));
    const base = along(s, side * (HW(s) + 0.45));
    const out = pt(N.x * side, N.y * side);
    const down = pt(-U.x, -U.y);
    const sag = (4 + r() * 24) * RAD;
    const rad = 2.7 + r() * 0.5;
    const W = (x: number, y: number): Pt => {
      const xx = x * Math.cos(sag) - y * Math.sin(sag);
      const yy = x * Math.sin(sag) + y * Math.cos(sag);
      return pt(base.x + out.x * xx + down.x * yy, base.y + out.y * xx + down.y * yy);
    };
    // Local angles turn the same way as the page on the right rail and the other way on the left.
    const sweep = side > 0 ? 1 : 0;
    const A = (rr: number, deg: number) => W(Math.cos(deg * RAD) * rr + 0.15, Math.sin(deg * RAD) * rr);
    const P = (q: Pt) => `${n2(q.x)} ${n2(q.y)}`;
    const top = A(rad, -90);
    const bot = A(rad, 90);
    wax += `M${P(top)}A${n2(rad)} ${n2(rad)} 0 0 ${sweep} ${P(A(rad * 1.04, 2))}A${n2(rad)} ${n2(rad)} 0 0 ${sweep} ${P(bot)}`;
    for (const [x, y] of [[0.5, 0.66], [-0.2, 0.34], [0.42, 0.02], [-0.25, -0.3], [0.38, -0.64]]) wax += `L${P(W(x + jit(r) * 0.14, (y + jit(r) * 0.06) * rad))}`;
    wax += 'Z';
    // The raised rim of the impression, broken off with it, and the shadow on the side from the light.
    const rr = rad * 0.62;
    ink += `M${P(A(rr, -72))}A${n2(rr)} ${n2(rr)} 0 0 ${sweep} ${P(A(rr, 72))}`;
    const mid = A(rad * 0.25, 0);
    const shaded: number[] = [];
    for (let deg = -84; deg <= 84; deg += 6) {
      const q = A(rad * 0.84, deg);
      if ((q.x - mid.x) * 0.7 + (q.y - mid.y) * 0.7 > rad * 0.18) shaded.push(deg);
    }
    if (shaded.length > 1) {
      const d0 = shaded[0];
      const d1 = shaded[shaded.length - 1];
      ink += `M${P(A(rad * 0.84, d0))}A${n2(rad * 0.84)} ${n2(rad * 0.84)} 0 0 ${sweep} ${P(A(rad * 0.84, d1))}`;
    }
    // A crumb of wax fallen from the break.
    if ((k + (side > 0 ? 1 : 0)) % 3 === 0) {
      const q = W(-0.6 - r() * 0.8, rad + 1.6 + r() * 1.6);
      wax += `M${n2(q.x)} ${n2(q.y)}l0.62 -0.5l0.42 0.66Z`;
    }
  }
  return { wax, ink };
}

/** A seal whole and across the way: the ribbon tied rail to rail, the wax on it, two tails below. */
function wholeSeal(sl: { c: Pt; r: number }, s: number, kind: 'eight' | 'board', r: Rand, accent: string): string {
  const hw = HW(s);
  let ink = '';
  const across = [along(s - 1.2, -hw - 3.3), along(s - 0.1, -hw), along(s - 0.6, 0), along(s, hw), along(s - 1.5, hw + 3.2)];
  const rib = band(spline(across, 4), 2.0);
  // Under the Ninth the tails hang from the knot below the wax; under the Eighth, where the soul has
  // its hands, they hang outside the rails from the ends of the ribbon.
  const tails = kind === 'board'
    ? [
        band(spline([along(s - sl.r * 0.4, -1.2), along(s - sl.r - 2.4, -2.6), along(s - sl.r - 5.2, -3.6)], 3), 1.9, true),
        band(spline([along(s - sl.r * 0.4, 1.2), along(s - sl.r - 2.1, 2.9), along(s - sl.r - 4.6, 4.1)], 3), 1.9, true),
      ]
    : [
        band(spline([along(s - 1.3, -hw - 2.6), along(s - 4.4, -hw - 3.3), along(s - 7.6, -hw - 2.9)], 3), 1.8, true),
        band(spline([along(s - 1.6, hw + 2.5), along(s - 4.2, hw + 3.1), along(s - 6.9, hw + 3.0)], 3), 1.8, true),
      ];
  const ribD = poly(rib, true) + tails.map((t) => poly(t, true)).join('');
  ink += `<path d="${ribD}" fill="${mix(accent, 0.42)}" stroke="${PAPER}" stroke-width="0.8" paint-order="stroke"/>`;
  ink += lines(ribD, 0.32);
  for (const side of [-1, 1]) {
    const q = along(s - 0.2, side * hw);
    ink += `<ellipse cx="${n2(q.x)}" cy="${n2(q.y)}" rx="1.2" ry="1.45" fill="${mix(accent, 0.55)}" stroke="${LAC}" stroke-width="0.34"/>`;
  }
  // The wax, with its drips.
  const blob = waxBlob(sl.c, sl.r, r, [52, 140, 205]);
  const shape = spline([...blob, blob[0]], 2);
  const inside = inPoly(shape);
  ink += `<path d="${poly(shape, true)}" fill="${mix(accent, 0.72)}" stroke="${PAPER}" stroke-width="1" paint-order="stroke"/>`;
  ink += toneLines([sl.c.x - sl.r - 2, sl.c.y - sl.r - 2, sl.r * 2 + 4, sl.r * 2 + 4], 35, 0.62, (x, y) => {
    if (!inside(x, y)) return 0;
    const d = Math.hypot(x - sl.c.x, y - sl.c.y) / sl.r;
    const away = (x - sl.c.x + (y - sl.c.y)) / sl.r;
    return 0.55 * smooth(-0.2, 0.9, away) * smooth(0.55, 0.85, d) + 0.22 * smooth(0.3, 1, away) * (1 - smooth(0.55, 0.7, d));
  }, { r: sub(r) });
  ink += lines(poly(shape, true), 0.62);
  // The pressed face: a raised rim, and the device inside it.
  ink += lines(arcD(sl.c.x, sl.c.y, sl.r * 0.7, 0, 360, 90), 0.5) + lines(arcD(sl.c.x, sl.c.y, sl.r * 0.62, 150, 330, 60), 0.24, PAPER, ' opacity="0.8"');
  let dev = '';
  if (kind === 'eight') {
    const pts: Pt[] = [];
    for (let i = 0; i < 16; i++) {
      const a = (i * 22.5 - 90) * RAD;
      const rr = (i % 2 ? 0.24 : 0.5) * sl.r;
      pts.push(pt(sl.c.x + Math.cos(a) * rr, sl.c.y + Math.sin(a) * rr));
    }
    dev = poly(pts, true);
  } else {
    for (const q of [0.47, 0.31, 0.15]) {
      const h = q * sl.r;
      dev += `M${n2(sl.c.x - h)} ${n2(sl.c.y - h)}H${n2(sl.c.x + h)}V${n2(sl.c.y + h)}H${n2(sl.c.x - h)}Z`;
    }
    const a = 0.47 * sl.r;
    const b = 0.15 * sl.r;
    dev += `M${n2(sl.c.x)} ${n2(sl.c.y - a)}V${n2(sl.c.y - b)}M${n2(sl.c.x)} ${n2(sl.c.y + b)}V${n2(sl.c.y + a)}M${n2(sl.c.x - a)} ${n2(sl.c.y)}H${n2(sl.c.x - b)}M${n2(sl.c.x + b)} ${n2(sl.c.y)}H${n2(sl.c.x + a)}`;
  }
  ink += lines(dev, 0.36);
  ink += lines(arcD(sl.c.x, sl.c.y, sl.r * 0.86, 195, 250, 60), 0.42, PAPER, ' opacity="0.85"');
  return ink;
}

/* ───────────── the earth ───────────── */

function earth(r: Rand): string {
  // A terrestrial globe, its axis tilted as a globe-maker tilts it.
  const T = -23.5;
  const ct = Math.cos(T * RAD);
  const st = Math.sin(T * RAD);
  const G = (x: number, y: number) => pt(C.x + x * ct - y * st, C.y + x * st + y * ct);
  let out = `<circle cx="${C.x}" cy="${C.y}" r="${EARTH}" fill="${PAPER}" stroke="${PAPER}" stroke-width="1.4"/>`;
  const landA = [G(-10.5, -6.5), G(-6, -10.6), G(-0.5, -11.2), G(2.4, -8.4), G(0.4, -4.6), G(-1.8, -1.2), G(-0.6, 3.2), G(-3.6, 7.4), G(-6.8, 4.6), G(-8.4, 0.6), G(-11.6, -2.2)];
  const landB = [G(5.2, -2.6), G(9.6, -6.2), G(12.8, -2.4), G(12.2, 3.6), G(8.8, 8.2), G(5.6, 6.4), G(6.4, 2.2)];
  const inA = inPoly(landA);
  const inB = inPoly(landB);
  out += toneRows(rowsBetween(197.4, 222, 0.95, 0.95), 84, 116, (x, y) => {
    if (fromC(x, y) > EARTH - 0.55) return 0;
    const shadow = smooth(-7, 13, (x - C.x) * 0.75 + (y - C.y) * 0.66);
    return inA(x, y) || inB(x, y) ? 0.5 * shadow * shadow : 0.24 + 0.46 * shadow;
  }, { r: sub(r), step: 0.7 });
  out += lines(curve([...landA, landA[0]]) + curve([...landB, landB[0]]), 0.4);
  // The grid of the globe: meridians and parallels, fine.
  const merid = [7.5, 13].map((rx) => `<ellipse rx="${rx}" ry="${EARTH}"/>`).join('');
  let par = `M0 ${-EARTH}V${EARTH}`;
  for (const lat of [-60, -30, 0, 30, 60]) {
    const y = EARTH * Math.sin(lat * RAD);
    const half = EARTH * Math.cos(lat * RAD);
    par += `M${n2(-half)} ${n2(y)}Q0 ${n2(y + half * 0.2)} ${n2(half)} ${n2(y)}`;
  }
  out += `<g transform="translate(${C.x} ${C.y}) rotate(${T})" fill="none" stroke="${LAC}" stroke-width="0.24">${merid}<path d="${par}"/></g>`;
  out += lines(arcD(C.x, C.y, EARTH, 0, 360, 90), 0.9) + lines(arcD(C.x, C.y, EARTH - 0.4, 0, 135, 60), 0.6);
  return out;
}

/* ───────────── the soul ───────────── */

/** The soul, from behind, at the top of the ladder: drawn upright about its feet and leaned with the ladder. */
function soul(r: Rand): string {
  const u = SOUL_H;
  const top = -0.79 * u;
  const handY = -(S8 - S_FEET) + SEAL8.r * 0.93;
  let out = '';
  const thin = (pts: Pt[], w: number) => lines(curve(pts), w + 0.64) + lines(curve(pts), w, PAPER);
  // Bare legs, and the heels on the rung.
  out += thin([pt(-1.45, -0.9), pt(-1.3, -4.4), pt(-1.35, -8.3)], 0.68) + thin([pt(1.45, -0.9), pt(1.32, -4.4), pt(1.3, -8.3)], 0.68);
  out += `<g fill="${PAPER}" stroke="${LAC}" stroke-width="0.34"><ellipse cx="-1.5" cy="-0.55" rx="1" ry="0.64"/><ellipse cx="1.5" cy="-0.55" rx="1" ry="0.64"/></g>`;
  // The nightshirt, from behind, hitched up at the shoulders by the arms.
  const shirt: Pt[] = [
    pt(-1.4, top - 0.5), pt(-3.2, top + 0.1), pt(-3.4, top + 3.2), pt(-3.75, top + 8.6), pt(-4.55, -7.6), pt(-2.2, -7.15), pt(0.2, -7.5),
    pt(2.4, -7.15), pt(4.65, -7.8), pt(3.8, top + 8.4), pt(3.45, top + 3.0), pt(3.2, top + 0.05), pt(1.4, top - 0.5),
  ];
  const sh = spline([...shirt, shirt[0]], 3);
  const inside = inPoly(sh);
  out += `<path d="${poly(sh, true)}" fill="${PAPER}" stroke="${PAPER}" stroke-width="1.3" stroke-linejoin="round" paint-order="stroke"/>`;
  out += toneLines([-5, top - 1, 10, -top - 5.5], 95, 0.6, (x, y) => (inside(x, y) ? 0.55 * smooth(-0.5, 4.7, x) * smooth(top + 0.5, top + 4, y) : 0), { r: sub(r) });
  out += lines(`M-1.7 ${n2(top + 2.6)}Q-2.3 ${n2(top + 9)} -2.5 -7.35M0.3 ${n2(top + 3.2)}Q0.5 ${n2(top + 10)} 0.6 -7.45M-2.7 ${n2(top + 1.7)}Q0 ${n2(top + 2.8)} 2.8 ${n2(top + 1.5)}`, 0.24);
  out += lines(poly(sh, true), 0.5);
  // Both arms up, the sleeves fallen back to the elbows, the palms flat against the wax.
  for (const side of [-1, 1]) {
    const shoulder = pt(side * 2.75, top + 0.7);
    const elbow = pt(side * 4.6, top - 3.4);
    const hand = pt(side * 2.0, handY + 0.75);
    out += thin([pt(elbow.x - side * 0.2, elbow.y + 0.6), pt(side * 3.9, (elbow.y + hand.y) / 2), pt(hand.x + side * 0.45, hand.y + 0.8)], 0.72);
    const sleeve = band(spline([shoulder, pt(side * 4.1, top - 1.2), pt(side * 4.75, top - 3.0)], 3), 2.1);
    out += `<path d="${poly(sleeve, true)}" fill="${PAPER}" stroke="${LAC}" stroke-width="0.36" stroke-linejoin="round"/>`;
    out += `<ellipse cx="${n2(hand.x)}" cy="${n2(hand.y)}" rx="1.1" ry="0.68" transform="rotate(${side * 16} ${n2(hand.x)} ${n2(hand.y)})" fill="${PAPER}" stroke="${LAC}" stroke-width="0.32"/>`;
  }
  // The head, bowed to push: bald, with a fringe round the back and two ears.
  const hc = pt(0.05, top - 2.4);
  out += `<g fill="${PAPER}" stroke="${LAC}" stroke-width="0.32"><ellipse cx="${n2(hc.x - 1.95)}" cy="${n2(hc.y + 0.4)}" rx="0.55" ry="0.76"/><ellipse cx="${n2(hc.x + 1.95)}" cy="${n2(hc.y + 0.4)}" rx="0.55" ry="0.76"/></g>`;
  out += `<ellipse cx="${n2(hc.x)}" cy="${n2(hc.y)}" rx="1.95" ry="2.15" fill="${PAPER}" stroke="${LAC}" stroke-width="0.46"/>`;
  out += solid(pen([pt(hc.x - 1.85, hc.y + 0.5), pt(hc.x - 0.8, hc.y + 1.75), pt(hc.x + 0.8, hc.y + 1.75), pt(hc.x + 1.85, hc.y + 0.5)], 0.95, { profile: SWELL, min: 0.45, r }));
  out += lines(`M${n2(hc.x - 0.35)} ${n2(hc.y - 1.95)}q0.6 -1.0 1.35 -0.45`, 0.24);
  const base = along(S_FEET);
  return `<g transform="translate(${n2(base.x)} ${n2(base.y)}) rotate(${n2(LEAN / RAD)})">${out}</g>`;
}

/* ───────────── the plate ───────────── */

export const plate: PlateDef | null = {
  accent: 'oxblood',
  note: { x: IMG.x + 3, y: IMG_B + 14, rotate: -1.2 },
  draftNote: '~~Nothing to declare.~~ The nightshirt.',
  draw(r: Rand, accent: string) {
    let out = '';

    // The spheres: lines round the earth, each sphere bare within and shadowed under its outer rim,
    // and beyond Saturn the fixed stars and the ninth sphere, nearly shut.
    const radii: number[] = [];
    for (let rr = R[0] + 0.8; rr < RIM - 0.4;) {
      radii.push(rr);
      const g = rr < R[7] ? 1.45 : rr < R8 ? 1.3 : 1.2;
      rr += g * (0.92 + r() * 0.16);
    }
    out += toneArcs(radii, sphereTone, sub(r));

    // The fixed stars, points of light in the eighth sphere.
    out += solid(STARS.map(([deg, rr, s]) => starD(at(rr, deg), s)).join(''));

    // The rules between the spheres: each a firm line with a hair beside it, the firmament heavier;
    // the ninth sphere is ruled off at its rim and graduated like an instrument.
    let rules = '';
    let hairs = '';
    for (let k = 0; k < 7; k++) {
      rules += ring(R[k], true);
      if (k > 0) hairs += ring(R[k] + 0.85, true);
    }
    out += lines(rules, 0.62) + lines(hairs, 0.22);
    out += lines(ring(R[7]), 1.2) + lines(ring(R[7] + 1.1), 0.3) + lines(ring(R8), 0.9) + lines(ring(R8 + 0.9), 0.24);
    out += lines(ring(RIM), 0.42) + lines(ring(R9), 1.3);
    let ticks = '';
    for (let a = 238; a <= 302; a += 2) {
      const long = a % 10 === 0;
      const p = at(R9 - 0.4, a);
      const q = at(R9 - (long ? 3.4 : 1.7), a);
      ticks += `M${n1(p.x)} ${n1(p.y)}L${n1(q.x)} ${n1(q.y)}`;
    }
    out += lines(ticks, 0.3);

    // Past the ninth sphere: the light, in rays that stop at its rim, and the clouds.
    let rays = '';
    let i = 0;
    for (let a = 232; a <= 308; a += 2.1, i++) {
      const long = i % 2 === 0;
      const p0 = at(R9 + (long ? 1.4 : 4.2), a);
      const w = long ? 0.75 : 0.4;
      const p1 = at(226, a - w / 226 / RAD);
      const p2 = at(226, a + w / 226 / RAD);
      rays += `M${n1(p0.x)} ${n1(p0.y)}L${n1(p1.x)} ${n1(p1.y)}L${n1(p2.x)} ${n1(p2.y)}Z`;
    }
    out += solid(rays);
    for (const bank of BANKS) out += cloudBank(bank, sub(r));

    // The planets, each on its sphere.
    for (const p of PLANETS) out += planet(p, sub(r));

    out += earth(sub(r));

    // What was given back, hung on the rims.
    for (const g of GARMENTS) {
      const p = hangAt(g.ring, g.dx);
      out += `<g transform="translate(${n2(p.x)} ${n2(p.y)}) rotate(${g.swing})">${garment(g.kind, sub(r), g.k)}</g>`;
    }

    // The ladder: a plain one, standing on the earth and leaning up through everything.
    const rail = (side: number) => {
      const s0 = sAt(EARTH - 0.2, side * HW(0));
      const a0 = along(s0, side * HW(s0));
      const a1 = along(S_TOP, side * HW(S_TOP));
      const w0 = 0.68;
      const w1 = 0.55;
      return poly([pt(a0.x - N.x * w0, a0.y - N.y * w0), pt(a1.x - N.x * w1, a1.y - N.y * w1), pt(a1.x + N.x * w1, a1.y + N.y * w1), pt(a0.x + N.x * w0, a0.y + N.y * w0)], true);
    };
    const rails = rail(-1) + rail(1);
    const rungS: number[] = [];
    for (let s = S_FEET; s > 1.5; s -= 3.55) rungS.push(s);
    for (let s = S_FEET + 3.4; s < S_TOP; s += 3.3) rungS.push(s);
    let rungD = '';
    let stubs = '';
    for (const s of rungS) {
      const hw = HW(s) - 0.45;
      const a = along(s + jit(r) * 0.12, -hw);
      const b = along(s + jit(r) * 0.12, hw);
      if (s > 36 && s < 39.6) {
        // A rung gone: two stubs where it was.
        stubs += `M${n2(a.x)} ${n2(a.y)}L${n2(a.x + N.x * 1.5 + 0.2)} ${n2(a.y + N.y * 1.5 + 0.3)}M${n2(b.x)} ${n2(b.y)}L${n2(b.x - N.x * 1.2)} ${n2(b.y - N.y * 1.2 - 0.3)}`;
        continue;
      }
      rungD += `M${n2(a.x)} ${n2(a.y)}L${n2(b.x)} ${n2(b.y)}`;
    }
    out += solid(rails, PAPER, ` stroke="${PAPER}" stroke-width="1.6"`) + lines(rungD, 1.9, PAPER);
    out += lines(rungD + stubs, 0.74);
    out += solid(rails);
    // A rung mended with string.
    const m = along(S_FEET - 3.55 * 6, -0.4);
    out += lines(`M${n2(m.x - 1)} ${n2(m.y - 0.8)}l0.5 1.6M${n2(m.x - 0.4)} ${n2(m.y - 0.8)}l0.5 1.6M${n2(m.x + 0.2)} ${n2(m.y - 0.8)}l0.5 1.6M${n2(m.x + 0.8)} ${n2(m.y - 0.8)}l0.5 1.6`, 0.26);

    // The seven seals that were broken, one at each sphere, half on either rail.
    let wax = '';
    let sealInk = '';
    for (let k = 0; k < 7; k++) {
      const b = brokenSeal(k, sub(r));
      wax += b.wax;
      sealInk += b.ink;
    }
    out += `<path d="${wax}" fill="${mix(accent, 0.72)}" stroke="${LAC}" stroke-width="0.4" stroke-linejoin="round"/>` + lines(sealInk, 0.24);

    // The Eighth and the Ninth, whole.
    out += wholeSeal(SEAL9, S9, 'board', sub(r), accent);
    out += wholeSeal(SEAL8, S8, 'eight', sub(r), accent);

    // The soul, in what it has left.
    out += soul(sub(r));
    return out;
  },
};
