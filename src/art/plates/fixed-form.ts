import { INK } from '../palette';
import { jit, type Pt, type Rand } from '../rough';
import { SWELL, TAPER, dots, inPoly, lines, noise2, pen, pt, smooth, solid, spline, toneLines } from '../ink';
import { field, posed, sub, tuft } from '../motifs';
import { IMG, IMG_B, IMG_R, type PlateDef } from './frame';

/**
 * The Fixed Stars. A leaf from a celestial atlas: the northern sky ruled into meridians and
 * parallels, the Great Bear and the Dragon's tail drawn over their stars in a fine line, the stars
 * cut by magnitude and gilded. Every star has been nailed where it stands, the Crown's jewels
 * among them, and a few of the nails have bent. A tall
 * ladder leans against the sky itself, and throws its shadow on it; at its top the practitioner,
 * with a mouthful of nails, is driving in one more. Low among the Herdsman's stars, pinned through
 * the tail, a small bird has stopped objecting.
 */

const LAC = INK.lacquer;
const PAPER = INK.bone;
const D2R = Math.PI / 180;
/** A number at one decimal, as short as it will go. */
const n1 = (v: number) => (Math.round(v * 10) / 10).toString().replace(/^(-?)0\./, '$1.');
/** A pair of numbers, with only as much space between them as the reader needs. */
const pr = (x: number, y: number) => {
  const b = n1(y);
  return n1(x) + (b[0] === '-' ? '' : ' ') + b;
};
/** Numbers run together the same way. */
const run1 = (vs: readonly number[]) => vs.map(n1).reduce((d, v) => d + (d && v[0] !== '-' ? ' ' : '') + v, '');
const dir = (deg: number) => pt(Math.cos(deg * D2R), Math.sin(deg * D2R));
const at1 = (v: number) => Math.round(v * 10) / 10;
/** Straight segments at one decimal, each from the last: enough for anything as small as a star. */
function poly1(pts: readonly Pt[], closed = true): string {
  let px = at1(pts[0].x);
  let py = at1(pts[0].y);
  const steps: number[] = [];
  for (let i = 1; i < pts.length; i++) {
    const qx = at1(pts[i].x);
    const qy = at1(pts[i].y);
    steps.push(qx - px, qy - py);
    px = qx;
    py = qy;
  }
  return `M${pr(at1(pts[0].x), at1(pts[0].y))}` + (steps.length ? `l${run1(steps)}` : '') + (closed ? 'z' : '');
}
/** A smooth curve through the points, at one decimal; closed, it comes back round to the first. */
function curve1(pts: readonly Pt[], closed = false): string {
  const n = pts.length;
  const at = (i: number) => (closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))]);
  let cx = at1(pts[0].x);
  let cy = at1(pts[0].y);
  const vs: number[] = [];
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const p0 = at(i - 1);
    const p1 = at(i);
    const p2 = at(i + 1);
    const p3 = at(i + 2);
    const ex = at1(p2.x);
    const ey = at1(p2.y);
    vs.push(p1.x + (p2.x - p0.x) / 6 - cx, p1.y + (p2.y - p0.y) / 6 - cy, p2.x - (p3.x - p1.x) / 6 - cx, p2.y - (p3.y - p1.y) / 6 - cy, ex - cx, ey - cy);
    cx = ex;
    cy = ey;
  }
  return `M${pr(at1(pts[0].x), at1(pts[0].y))}c${run1(vs)}` + (closed ? 'z' : '');
}
/** A small ellipse as a path. */
const ring = (c: Pt, rx: number, ry = rx) => `M${pr(c.x - rx, c.y)}a${pr(rx, ry)} 0 1 0 ${n1(rx * 2)} 0a${pr(rx, ry)} 0 1 0${n1(-rx * 2)} 0z`;

/* ───────────── the chart ───────────── */

// A stereographic projection of the northern sky, centered under the Great Bear and set a little off true.
const RA0 = 160;
const DEC0 = 36;
const SCALE = 104;
const TILT = -8;
const CENTRE = pt(152, 106);
const sinD0 = Math.sin(DEC0 * D2R);
const cosD0 = Math.cos(DEC0 * D2R);
const cosT = Math.cos(TILT * D2R);
const sinT = Math.sin(TILT * D2R);

/** Where a place in the sky (right ascension and declination, degrees) falls on the chart; east is to the left, as the sky is seen. */
function sky(ra: number, dec: number): Pt {
  const l = (ra - RA0) * D2R;
  const p = dec * D2R;
  const k = (2 * SCALE) / (1 + sinD0 * Math.sin(p) + cosD0 * Math.cos(p) * Math.cos(l));
  const x = -k * Math.cos(p) * Math.sin(l);
  const y = -k * (cosD0 * Math.sin(p) - sinD0 * Math.cos(p) * Math.cos(l));
  return pt(CENTRE.x + x * cosT - y * sinT, CENTRE.y + x * sinT + y * cosT);
}

/** A circle's arc through three points, as the compass draws it: every line of a stereographic chart is one. */
function arc3(a: Pt, m: Pt, b: Pt): string {
  const d = 2 * (a.x * (m.y - b.y) + m.x * (b.y - a.y) + b.x * (a.y - m.y));
  if (Math.abs(d) < 1e-6) return `M${n1(a.x)} ${n1(a.y)}L${n1(b.x)} ${n1(b.y)}`;
  const s2 = (p: Pt) => p.x * p.x + p.y * p.y;
  const ux = (s2(a) * (m.y - b.y) + s2(m) * (b.y - a.y) + s2(b) * (a.y - m.y)) / d;
  const uy = (s2(a) * (b.x - m.x) + s2(m) * (a.x - b.x) + s2(b) * (m.x - a.x)) / d;
  const rad = Math.hypot(a.x - ux, a.y - uy);
  const sweep = (m.x - a.x) * (b.y - a.y) - (m.y - a.y) * (b.x - a.x) > 0 ? 1 : 0;
  const ta = Math.atan2(a.y - uy, a.x - ux);
  const tb = Math.atan2(b.y - uy, b.x - ux);
  const tau = Math.PI * 2;
  const ext = sweep ? (((tb - ta) % tau) + tau) % tau : (((ta - tb) % tau) + tau) % tau;
  return `M${n1(a.x)} ${n1(a.y)}A${n1(rad)} ${n1(rad)} 0 ${ext > Math.PI ? 1 : 0} ${sweep} ${n1(b.x)} ${n1(b.y)}`;
}

/* ───────────── the ground and the ladder ───────────── */

const CREST_AT = [pt(IMG.x - 3, 206.5), pt(36, 202.4), pt(70, 199.4), pt(104, 198.8), pt(136, 200), pt(166, 203), pt(IMG_R + 3, 206.2)];
const CREST = spline(CREST_AT, 8);
function crest(x: number): number {
  for (let i = 1; i < CREST.length; i++) {
    const a = CREST[i - 1];
    const b = CREST[i];
    if (x <= b.x) return a.y + ((b.y - a.y) * (x - a.x)) / (b.x - a.x || 1);
  }
  return CREST[CREST.length - 1].y;
}

/** The ladder: its near rail from foot to top; the far rail stands `W` to the right. */
const FOOT = pt(122, 207);
const TOP = pt(48, 78);
const W = 13;
const RAIL = 1.5;
const railX = (y: number) => FOOT.x + ((TOP.x - FOOT.x) * (FOOT.y - y)) / (FOOT.y - TOP.y);
const RUNGS: number[] = [];
for (let y = TOP.y + 4.5; y < FOOT.y - 4; y += 8) RUNGS.push(y);
/** The rung the practitioner stands on. */
const STAND = RUNGS[4];
/** Light from the upper left: how far a thing's shadow falls on the sky for each unit it stands out from it. */
const THROW = pt(0.62, 0.46);
/** How far the ladder stands out from the sky at a height: nothing at its top, most at its foot. */
const depth = (y: number) => 26 * smooth(TOP.y, FOOT.y, y) ** 0.9;

/* ───────────── the stars ───────────── */

type Nail = 'home' | 'proud' | 'bent';
interface Star { ra: number; dec: number; mag: number; nail: Nail; a?: number }

// Right ascension, declination (J2000) and magnitude, as the catalogues give them; the nails are the practitioner's.
const STARS: Star[] = [
  // The Plough, which is the Bear's back and tail.
  { ra: 165.93, dec: 61.75, mag: 1.79, nail: 'proud' }, // Dubhe
  { ra: 165.46, dec: 56.38, mag: 2.37, nail: 'home' }, // Merak
  { ra: 178.46, dec: 53.69, mag: 2.44, nail: 'proud' }, // Phecda
  { ra: 183.86, dec: 57.03, mag: 3.31, nail: 'home' }, // Megrez
  { ra: 193.51, dec: 55.96, mag: 1.77, nail: 'bent', a: 30 }, // Alioth
  { ra: 200.98, dec: 54.93, mag: 2.27, nail: 'proud' }, // Mizar
  { ra: 201.31, dec: 54.99, mag: 4.01, nail: 'home' }, // Alcor
  { ra: 206.89, dec: 49.31, mag: 1.86, nail: 'proud' }, // Alkaid
  // The rest of the Bear.
  { ra: 127.57, dec: 60.72, mag: 3.36, nail: 'home' },
  { ra: 143.21, dec: 51.68, mag: 3.17, nail: 'proud' },
  { ra: 134.8, dec: 48.04, mag: 3.14, nail: 'home' },
  { ra: 135.91, dec: 47.16, mag: 3.6, nail: 'home' },
  { ra: 154.27, dec: 42.91, mag: 3.45, nail: 'home' },
  { ra: 155.58, dec: 41.5, mag: 3.06, nail: 'bent', a: 200 },
  { ra: 169.62, dec: 33.09, mag: 3.49, nail: 'home' },
  { ra: 169.55, dec: 31.53, mag: 3.79, nail: 'home' },
  { ra: 167.42, dec: 44.5, mag: 3.01, nail: 'proud' },
  { ra: 176.51, dec: 47.78, mag: 3.71, nail: 'home' },
  { ra: 147.75, dec: 59.04, mag: 3.8, nail: 'home' },
  { ra: 142.88, dec: 63.06, mag: 3.65, nail: 'home' },
  // The Herdsman, Arcturus first.
  { ra: 213.92, dec: 19.18, mag: -0.05, nail: 'bent', a: 75 },
  { ra: 208.67, dec: 18.4, mag: 2.68, nail: 'proud' },
  { ra: 221.25, dec: 27.07, mag: 2.35, nail: 'proud' },
  { ra: 217.96, dec: 30.37, mag: 3.58, nail: 'home' },
  // The Hunting Dogs, Berenice's Hair, the Virgin's shoulder.
  { ra: 194.0, dec: 38.32, mag: 2.9, nail: 'proud' },
  { ra: 186.73, dec: 28.27, mag: 4.36, nail: 'home' },
  { ra: 197.5, dec: 17.53, mag: 4.3, nail: 'home' },
  { ra: 197.97, dec: 27.88, mag: 4.26, nail: 'home' },
  { ra: 195.54, dec: 10.96, mag: 2.85, nail: 'home' },
  // The Lion and the little Lion.
  { ra: 152.09, dec: 11.97, mag: 1.36, nail: 'proud' },
  { ra: 177.26, dec: 14.57, mag: 2.13, nail: 'bent', a: 160 },
  { ra: 154.99, dec: 19.84, mag: 2.08, nail: 'proud' },
  { ra: 168.53, dec: 20.52, mag: 2.56, nail: 'home' },
  { ra: 168.56, dec: 15.43, mag: 3.33, nail: 'home' },
  { ra: 146.46, dec: 23.77, mag: 2.98, nail: 'home' },
  { ra: 154.17, dec: 23.42, mag: 3.44, nail: 'home' },
  { ra: 151.83, dec: 16.76, mag: 3.48, nail: 'home' },
  { ra: 163.33, dec: 34.21, mag: 3.8, nail: 'home' },
  { ra: 171.0, dec: 10.53, mag: 4.0, nail: 'home' },
  { ra: 170.28, dec: 6.03, mag: 4.05, nail: 'home' },
  { ra: 158.2, dec: 9.31, mag: 3.85, nail: 'proud' },
  { ra: 151.98, dec: 9.99, mag: 4.37, nail: 'home' },
  { ra: 174.24, dec: -0.82, mag: 4.3, nail: 'home' },
  { ra: 151.98, dec: -0.37, mag: 4.49, nail: 'home' },
  { ra: 152.65, dec: -12.35, mag: 3.61, nail: 'home' },
  // The Northern Crown, every jewel of it.
  { ra: 233.67, dec: 26.71, mag: 2.23, nail: 'proud' },
  { ra: 231.96, dec: 29.11, mag: 3.68, nail: 'home' },
  { ra: 233.23, dec: 31.36, mag: 4.14, nail: 'bent', a: 330 },
  { ra: 235.69, dec: 26.3, mag: 3.84, nail: 'home' },
  { ra: 237.4, dec: 26.07, mag: 4.63, nail: 'home' },
  { ra: 239.4, dec: 26.88, mag: 4.15, nail: 'home' },
  { ra: 240.0, dec: 29.85, mag: 4.9, nail: 'home' },
  // The Virgin, low down, and the Herdsman's knee.
  { ra: 220.29, dec: 13.73, mag: 3.78, nail: 'home' },
  { ra: 210.41, dec: 1.54, mag: 4.26, nail: 'home' },
  { ra: 203.67, dec: -0.6, mag: 3.37, nail: 'proud' },
  { ra: 193.9, dec: 3.4, mag: 3.38, nail: 'home' },
  { ra: 190.42, dec: -1.45, mag: 2.74, nail: 'bent', a: 250 },
  // The Dragon's tail, from Giausar to Eltanin's side of the sky, and the Little Bear's guards at the top.
  { ra: 172.85, dec: 69.33, mag: 3.84, nail: 'home' },
  { ra: 188.37, dec: 69.79, mag: 3.87, nail: 'home' },
  { ra: 211.1, dec: 64.38, mag: 3.65, nail: 'proud' },
  { ra: 231.23, dec: 58.97, mag: 3.29, nail: 'home' },
  { ra: 240.47, dec: 58.57, mag: 4.0, nail: 'home' },
  { ra: 245.99, dec: 61.51, mag: 2.74, nail: 'home' },
  { ra: 222.68, dec: 74.16, mag: 2.08, nail: 'proud' },
  { ra: 230.18, dec: 71.83, mag: 3.0, nail: 'home' },
];

/** The Dragon's tail, winding down from the top of the plate through its stars to Giausar, above the Bear. */
const DRAGON: [number, number, number][] = [
  // right ascension, declination, half the body's width there
  [252, 66.4, 2.5], [245.99, 61.51, 2.3], [240.47, 58.57, 2.1], [231.23, 58.97, 1.9], [221, 62.6, 1.65], [211.1, 64.38, 1.4], [199, 68, 1.12],
  [188.37, 69.79, 0.88], [180, 70.2, 0.64], [172.85, 69.33, 0.42], [167.6, 67.6, 0.18],
];

interface Placed { p: Pt; r: number; nail: Nail; a: number; rot: number; points: number }

const starR = (mag: number) => 1.3 + (4.6 - mag) * 0.74;
/** Every nail went in square to the sky, and the sky is seen a little from below: they all lean the same way. */
const SHANK = dir(118);

/* ───────────── the Bear ───────────── */

/** The Great Bear's outline, drawn round its stars as the atlases draw it: walking west, head up, with its long tail. */
const BEAR: Pt[] = [
  // the root of the tail, along its top to the tip, and back underneath
  pt(120.6, 62.4), pt(113.6, 62.2), pt(106.6, 61.8), pt(100, 63.4), pt(95, 66.8), pt(91.2, 71), pt(89.2, 74.8), pt(90.6, 77.6), pt(93.8, 76.6), pt(98, 71.6), pt(104.4, 69.4), pt(112, 70), pt(118.4, 71.6),
  // the back of the haunch, the hock, the heel and the foot
  pt(119.2, 77), pt(120.2, 83.4), pt(123, 90.6), pt(126.4, 98.4), pt(129.6, 104.6), pt(131.4, 110.4), pt(132, 115.2), pt(133.4, 117.8), pt(140.6, 118.2), pt(143.8, 116.6), pt(142.2, 113.8),
  // the shin and the knee, the belly
  pt(139.8, 110), pt(139.2, 104), pt(139, 97.6), pt(141, 92), pt(145, 89.4), pt(150.4, 88.4),
  // the far foreleg, standing
  pt(152.2, 92), pt(153.4, 96.4), pt(153.2, 99.6), pt(154.8, 101.6), pt(158.6, 101.9), pt(161.8, 101.2), pt(162, 99.6), pt(159.6, 98.6), pt(158.6, 95.2), pt(159.4, 90.6), pt(161.4, 85.4),
  // the near foreleg, reaching forward
  pt(164.8, 81.6), pt(170.2, 80.6), pt(175.6, 80.6), pt(180.8, 80.8), pt(184, 78.6), pt(183.6, 76.2), pt(180.4, 73.8), pt(176, 73.4), pt(171, 71.6),
  // the chest, the throat, the jaw, the muzzle and the nose
  pt(166.4, 68.6), pt(165.4, 63.2), pt(167.8, 58.4), pt(172, 55.8), pt(176.6, 54.4), pt(179.4, 52.6), pt(179.4, 50.8), pt(176.4, 49.2), pt(172.6, 48.4),
  // the brow, the near ear and the far one, the nape, the hump and the back
  pt(169.4, 47.2), pt(166.6, 45.4), pt(164.8, 44.2), pt(164, 41.2), pt(161.6, 40.6), pt(160.4, 43.2), pt(158.6, 42), pt(156.6, 43.4), pt(155.6, 46.4),
  pt(152.6, 49.2), pt(148, 51), pt(142.6, 52.6), pt(136.6, 54.6), pt(130.6, 56.8), pt(125.4, 59.4),
];

export const plate: PlateDef | null = {
  accent: 'gilt',
  note: { x: IMG.x + 3, y: IMG_B + 14, rotate: -1.1 },
  draftNote: 'They no longer twinkle.',
  draw(r: Rand, accent: string) {
    let out = '';

    // Every star where the chart puts it, each cut by its magnitude and turned a little as it was nailed.
    const placed: Placed[] = STARS.map((s) => {
      const points = s.mag < 2.6 ? 8 : s.mag < 3.5 ? 6 : 5;
      return { p: sky(s.ra, s.dec), r: starR(s.mag), nail: s.nail, a: s.a ?? 0, rot: -90 + TILT + jit(r) * 9, points };
    }).filter((s) => s.p.x > IMG.x - 6 && s.p.x < IMG_R + 6 && s.p.y > IMG.y - 6 && s.p.y < crest(s.p.x) - 3);

    // The practitioner on the ladder, posed first so the star in hand can be placed by the hand.
    const fx = railX(STAND) + W * 0.5;
    const who = posed({ x: fx, y: STAND, h: 46, face: -1, lean: -16, hat: 'top', light: -1, near: [pt(-0.08, -0.1), pt(-0.02, -0.215)], far: [pt(0.13, -0.09), pt(0.245, -0.2)] }, sub(r));
    // Its nail stands out from the sky as the others do, and the fingers pinch the nail's head.
    const NEW_NAIL = 1.6 + 5.6 * 0.36;
    const newStar: Placed = { p: pt(who.far.x - SHANK.x * NEW_NAIL, who.far.y - SHANK.y * NEW_NAIL), r: 4.6, nail: 'home', a: 0, rot: -90 + 19, points: 6 };

    const bearIn = inPoly(BEAR);
    // The Dragon's tail: its spine through its stars, and its two flanks either side.
    const spine = spline(DRAGON.map(([ra, dec]) => sky(ra, dec)), 5);
    const half = spline(DRAGON.map(([, , w]) => pt(w, 0)), 5).map((q) => q.x);
    const flankA: Pt[] = [];
    const flankB: Pt[] = [];
    spine.forEach((p, i) => {
      const a = spine[Math.max(0, i - 1)];
      const b = spine[Math.min(spine.length - 1, i + 1)];
      const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      const nx = -(b.y - a.y) / len;
      const ny = (b.x - a.x) / len;
      flankA.push(pt(p.x + nx * half[i], p.y + ny * half[i]));
      flankB.push(pt(p.x - nx * half[i], p.y - ny * half[i]));
    });
    const tail = spine[spine.length - 1];
    const tailV = pt(tail.x - spine[spine.length - 2].x, tail.y - spine[spine.length - 2].y);
    const tailL = Math.hypot(tailV.x, tailV.y) || 1;
    const point = pt(tail.x + (tailV.x / tailL) * 1.6, tail.y + (tailV.y / tailL) * 1.6);
    const dragon = [...flankA, point, ...flankB.slice().reverse()];
    const dragonIn = inPoly(dragon);
    const dragonFoot = Math.max(...dragon.map((q) => q.y)) + 0.5;
    const sparse = (a: Pt[]) => a.filter((_, i) => i % 2 === 0 || i === a.length - 1);
    const dragonLine = [...sparse(flankA), point, ...sparse(flankB).reverse()];

    // The ladder's shadow on the sky: each rail and rung, thrown down and to the right by how far it stands out.
    const thrown = (p: Pt) => pt(p.x + THROW.x * depth(p.y), p.y + THROW.y * depth(p.y));
    const shadowShapes: ((x: number, y: number) => boolean)[] = [];
    for (const x0 of [0, W]) {
      const a = thrown(pt(railX(TOP.y) + x0, TOP.y));
      const b = thrown(pt(railX(FOOT.y) + x0, FOOT.y));
      shadowShapes.push(inPoly([a, b, pt(b.x + RAIL + 0.6, b.y), pt(a.x + RAIL, a.y)]));
    }
    for (const y of RUNGS) {
      const a = thrown(pt(railX(y) + 0.8, y));
      const b = thrown(pt(railX(y) + W + 0.6, y));
      shadowShapes.push(inPoly([pt(a.x, a.y - 0.7), pt(b.x, b.y - 0.7), pt(b.x, b.y + 1.1), pt(a.x, a.y + 1.1)]));
    }

    // ── The sky, engraved the way the old atlases engraved theirs: level lines (level to the chart,
    // which is not level). It is lit from the upper left like any wall; the Bear is lighter than the
    // sky round it, and the ladder's shadow lies across it.
    const mottle = noise2(17, 30);
    const skyTone = (x: number, y: number) => {
      const cy = crest(x);
      if (y > cy - 0.4) return 0;
      const lit = smooth(-40, 300, (x - IMG.x) * 0.55 + (y - IMG.y) * 0.85);
      let v = 0.13 + 0.34 * lit + (mottle(x, y) - 0.5) * 0.08 - 0.06 * smooth(cy - 30, cy, y);
      if ((y > 39 && y < 119 && bearIn(x, y)) || (y < dragonFoot && dragonIn(x, y))) v = Math.max(0.066, v * 0.32);
      for (const s of shadowShapes) if (s(x, y)) { v = Math.max(v + 0.26, 0.5); break; }
      return v;
    };
    out += toneLines([IMG.x - 2, IMG.y - 2, IMG.w + 4, IMG.h - 12], TILT, 1.32, skyTone, { r: sub(r), step: 0.9, wave: 0.08 });

    // ── The ruling: parallels every ten degrees, meridians every hour (every other one near the pole),
    // each a compass arc, the sky's lines stopping just short of it.
    let grat = '';
    for (let dec = -20; dec <= 80; dec += 10) grat += arc3(sky(RA0 + 115, dec), sky(RA0, dec), sky(RA0 - 115, dec));
    for (let ra = 75; ra <= 285; ra += 15) grat += arc3(sky(ra, -30), sky(ra, 20), sky(ra, ra % 30 === 0 ? 84 : 60));
    out += lines(grat, 1.25, PAPER, ' fill="none"') + lines(grat, 0.3, LAC, ' fill="none"');
    // The chart's numbers: hours of right ascension along the top, degrees of declination down the left.
    const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII'];
    const clear = (x: number, y: number) => placed.every((s) => Math.hypot(s.p.x - x, s.p.y - y) > s.r + 3.2);
    let labels = '';
    const label = (s: string, x: number, y: number, rot: number) =>
      `<text x="${n1(x)}" y="${n1(y)}" transform="rotate(${n1(rot)} ${n1(x)} ${n1(y)})" text-anchor="middle">${s}</text>`;
    for (let ra = 120; ra <= 240; ra += 30) {
      // Walk down the meridian to just inside the top of the plate, and write the hour beside it.
      let dec = 89;
      while (dec > 30 && sky(ra, dec).y < IMG.y + 4.6) dec -= 0.25;
      const p = sky(ra, dec);
      const q = sky(ra, dec - 1);
      const rot = Math.atan2(q.y - p.y, q.x - p.x) / D2R - 90;
      const side = clear(p.x + 2.6, p.y) ? 2.6 : -2.6;
      if (p.x > IMG.x + 5 && p.x < IMG_R - 5) labels += label(ROMAN[ra / 15], p.x + side, p.y + 0.4, rot);
    }
    for (let dec = 20; dec <= 70; dec += 10) {
      let ra = 300;
      while (ra > 120 && sky(ra, dec).x < IMG.x + 3.4) ra -= 0.25;
      const p = sky(ra, dec);
      const q = sky(ra - 1, dec);
      const rot = Math.atan2(q.y - p.y, q.x - p.x) / D2R;
      if (p.y > IMG.y + 6 && p.y < 190 && Math.abs(p.y - 150) > 9) labels += label(`${dec}`, p.x + 1.4, p.y - 1.1, rot);
    }
    out += `<g font-family="IM Fell English, serif" font-style="italic" font-size="3.5" fill="${LAC}" stroke="${PAPER}" stroke-width="1.1" paint-order="stroke">${labels}</g>`;

    // ── The Great Bear, in a fine line over its stars: its fur laid back along the body and down the
    // legs, thickest where the form turns from the light, and a heavier line on its shadowed side.
    const edgeInfo = (x: number, y: number): [number, number] => {
      let best = 99;
      let away = 0;
      for (let i = 0; i < BEAR.length; i++) {
        const a = BEAR[i];
        const b = BEAR[(i + 1) % BEAR.length];
        const vx = b.x - a.x;
        const vy = b.y - a.y;
        const len2 = vx * vx + vy * vy || 1;
        const t = Math.max(0, Math.min(1, ((x - a.x) * vx + (y - a.y) * vy) / len2));
        const d = Math.hypot(x - (a.x + vx * t), y - (a.y + vy * t));
        if (d < best) {
          best = d;
          const len = Math.sqrt(len2);
          // The outline runs clockwise on the page, so (vy, -vx) points out of the figure.
          away = Math.max(0, (vy / len) * 0.5 + (-vx / len) * 0.87);
        }
      }
      return [best, away];
    };
    let fur = '';
    for (let gy = 39; gy < 121; gy += 1.4) {
      for (let gx = 86; gx < 186; gx += 1.5) {
        const x = gx + jit(r) * 0.6;
        const y = gy + jit(r) * 0.6;
        if (!bearIn(x, y)) continue;
        const [d, away] = edgeInfo(x, y);
        const p = 0.04 + 0.8 * (1 - smooth(0.4, 4.2, d)) * away + 0.1 * smooth(64, 96, y);
        if (r() > p) continue;
        // Back along the body and the tail; down the legs.
        const leg = smooth(84, 93, y) * (x > 118 ? 1 : 0);
        const a = (190 + jit(r) * 12) * (1 - leg) + (96 + jit(r) * 10) * leg;
        const v = dir(a);
        const l = 0.9 + r() * 0.7;
        fur += `M${n1(x)} ${n1(y)}l${n1(v.x * l)} ${n1(v.y * l)}`;
      }
    }
    out += lines(fur, 0.26);
    const bearLine = spline([...BEAR, BEAR[0]], 3);
    let heavy = '';
    let run: Pt[] = [];
    for (let i = 0; i < bearLine.length; i++) {
      const a = bearLine[Math.max(0, i - 1)];
      const b = bearLine[Math.min(bearLine.length - 1, i + 1)];
      const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      const facing = ((b.y - a.y) / len) * 0.5 + (-(b.x - a.x) / len) * 0.87;
      if (facing > 0.15) run.push(bearLine[i]);
      else { if (run.length > 1) heavy += poly1(run, false); run = []; }
    }
    if (run.length > 1) heavy += poly1(run, false);
    out += lines(curve1(BEAR, true), 0.42) + lines(heavy, 0.85);
    // Its features, the shoulder and the haunch, its claws, and a ragged fringe of fur under the belly
    // and the throat and along the back.
    let bearFine = '';
    bearFine += curve1([pt(163.6, 43.6), pt(162.6, 42), pt(161.4, 43.4)]);
    bearFine += curve1([pt(179.2, 52.4), pt(176.6, 52.9), pt(173.8, 52.6)]);
    bearFine += curve1([pt(171.6, 48.8), pt(170.2, 47.9), pt(168.6, 48.4)]);
    bearFine += curve1([pt(119.6, 70.6), pt(125, 75.6), pt(129.4, 84), pt(134.2, 93)]);
    bearFine += curve1([pt(150.4, 55.6), pt(155.6, 63), pt(159.6, 72), pt(161.4, 80.6)]);
    bearFine += curve1([pt(152.2, 89.8), pt(156, 86.6), pt(161.4, 85.6)]);
    for (const [cx, cy, a] of [[141.6, 118, 50], [143.4, 117.2, 25], [160.4, 101.8, 50], [162, 100.6, 25], [184.2, 77, 15], [183.4, 79.6, 40]] as const) {
      const v = dir(a);
      bearFine += `M${n1(cx)} ${n1(cy)}q${n1(v.x * 0.9 - v.y * 0.3)} ${n1(v.y * 0.9 + v.x * 0.3)} ${n1(v.x * 1.5)} ${n1(v.y * 1.5)}`;
    }
    const fringe = (a: Pt, b: Pt, count: number, o: Pt) => {
      let d = '';
      for (let i = 0; i < count; i++) {
        const t = (i + 0.5) / count;
        const l = 1 + r() * 0.8;
        d += `M${n1(a.x + (b.x - a.x) * t)} ${n1(a.y + (b.y - a.y) * t)}l${n1(o.x * l + jit(r) * 0.3)} ${n1(o.y * l)}`;
      }
      return d;
    };
    bearFine += fringe(pt(142.6, 90.4), pt(150.6, 88.6), 5, pt(-0.55, 1.1));
    bearFine += fringe(pt(165.6, 60.4), pt(170.4, 56.8), 4, pt(-0.6, 0.8));
    bearFine += fringe(pt(125.4, 59.4), pt(150, 51.2), 12, pt(0.2, -1));
    out += lines(bearFine, 0.3);
    out += solid(ring(pt(170.8, 50.1), 0.62) + poly1(spline([pt(178.2, 50.3), pt(179.8, 50.6), pt(179.9, 52.2), pt(178.6, 52.3)], 3)));

    // ── The Dragon's tail, winding down between the Bears to its point: the same fine line, a crest of
    // little spines along its back, which is the lit side, and its belly scales ruled across the side
    // turned from the light, under a heavier line.
    let under = '';
    let scutes = '';
    let crestD = '';
    let lower: Pt[] = [];
    let walked = 0;
    let spined = 0;
    for (let i = 0; i < spine.length; i++) {
      const a = spine[Math.max(0, i - 1)];
      const b = spine[Math.min(spine.length - 1, i + 1)];
      const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      const facing = (-(b.y - a.y) / len) * 0.5 + ((b.x - a.x) / len) * 0.87;
      const dark = facing > 0 ? flankA : flankB;
      const lit = facing > 0 ? flankB : flankA;
      if (Math.abs(facing) > 0.15) lower.push(dark[i]);
      else { if (lower.length > 1) under += poly1(lower, false); lower = []; }
      if (i === 0) continue;
      const stepL = Math.hypot(spine[i].x - spine[i - 1].x, spine[i].y - spine[i - 1].y);
      walked += stepL;
      spined += stepL;
      if (walked >= 1.25 && i < spine.length - 1) {
        walked = 0;
        const reach = 0.36 + 0.14 * (i % 2);
        scutes += `M${n1(dark[i].x)} ${n1(dark[i].y)}L${n1(dark[i].x + (lit[i].x - dark[i].x) * reach)} ${n1(dark[i].y + (lit[i].y - dark[i].y) * reach)}`;
      }
      if (spined >= 2 && half[i] > 0.55 && i < spine.length - 2) {
        spined = 0;
        // A spine: out from the back and swept toward the point of the tail.
        const ox = (lit[i].x - spine[i].x) / half[i];
        const oy = (lit[i].y - spine[i].y) / half[i];
        const h = 0.45 + 0.36 * half[i];
        const back = lit[i - 1];
        const fore = lit[Math.min(lit.length - 1, i + 1)];
        crestD += poly1([back, pt(fore.x + ox * h + (b.x - a.x) / len * 0.5, fore.y + oy * h + (b.y - a.y) / len * 0.5), fore]);
      }
    }
    if (lower.length > 1) under += poly1(lower, false);
    out += `<path d="${crestD}" fill="${PAPER}" stroke="${LAC}" stroke-width="0.34" stroke-linejoin="round"/>`;
    out += lines(curve1(dragonLine), 0.42) + lines(under, 0.8) + lines(scutes, 0.26);

    // ── The stars: a disc of bare paper, the gilt, then the cut star; the nails come after.
    let paperD = '';
    let giltD = '';
    let facets = '';
    let rims = '';
    const shapeOf = (s: Placed, scale = 1): Pt[] => {
      const pts: Pt[] = [];
      const inner = s.points === 8 ? 0.4 : s.points === 6 ? 0.46 : 0.42;
      for (let i = 0; i < s.points * 2; i++) {
        const a = (s.rot + (i * 180) / s.points) * D2R;
        const rr = s.r * scale * (i % 2 ? inner : s.points === 8 && i % 4 === 2 ? 0.72 : 1);
        pts.push(pt(s.p.x + Math.cos(a) * rr, s.p.y + Math.sin(a) * rr));
      }
      return pts;
    };
    const cutStar = (s: Placed) => {
      const pts = shapeOf(s);
      paperD += ring(s.p, s.r * 1.08);
      const slip = pt(jit(r) * 0.35, jit(r) * 0.35);
      giltD += poly1(shapeOf(s, 1.08).map((q) => pt(q.x + slip.x, q.y + slip.y)));
      rims += poly1(pts);
      // Each ray is two facets; the one turned from the light is cut dark, leaving the middle clear for the nail.
      const n = pts.length;
      for (let i = 0; i < n; i += 2) {
        const tip = pts[i];
        const ra = Math.atan2(tip.y - s.p.y, tip.x - s.p.x) / D2R;
        const side = Math.cos((ra + 90 - 225) * D2R) > 0 ? -1 : 1;
        const valley = pts[(i + side + n) % n];
        const hub = 0.32;
        facets += poly1([pt(s.p.x + (tip.x - s.p.x) * hub, s.p.y + (tip.y - s.p.y) * hub), tip, valley, pt(s.p.x + (valley.x - s.p.x) * hub * 1.5, s.p.y + (valley.y - s.p.y) * hub * 1.5)]);
      }
    };
    const printStars = () => {
      const ink = solid(paperD, PAPER) + `<path d="${giltD}" fill="${accent}" opacity="0.62"/>` + solid(facets) + lines(rims, 0.32);
      paperD = giltD = facets = rims = '';
      return ink;
    };
    for (const s of placed) cutStar(s);
    out += printStars();

    // The nails, all square to the sky. Most are driven home; some stand proud; a few are bent over.
    const nails = (list: Placed[]) => {
      let heads = '';
      let shanks = '';
      let shadows = '';
      let shine = '';
      for (const s of list) {
        const hr = 0.5 + s.r * 0.11;
        const c = s.p;
        if (s.nail === 'home' || s.nail === 'proud') {
          const len = s.nail === 'home' ? 0.75 : 1.6 + s.r * 0.36;
          const tip = pt(c.x + SHANK.x * len, c.y + SHANK.y * len);
          shanks += `M${n1(c.x)} ${n1(c.y)}L${n1(tip.x)} ${n1(tip.y)}`;
          heads += ring(tip, hr, hr * 0.8);
          shine += `M${n1(tip.x - hr * 0.4)} ${n1(tip.y - hr * 0.3)}h0.01`;
          const throwLen = Math.max(2.2, len * 2.4);
          shadows += `M${n1(c.x + 0.3)} ${n1(c.y + 0.2)}l${n1(THROW.x * throwLen)} ${n1(THROW.y * throwLen)}`;
        } else {
          // Bent: out a little, then folded over sideways, the head standing on its edge.
          const knee = pt(c.x + SHANK.x * 1.1, c.y + SHANK.y * 1.1);
          const v = dir(s.a);
          const len = 1.8 + s.r * 0.42;
          const end = pt(knee.x + v.x * len, knee.y + v.y * len);
          shanks += `M${n1(c.x)} ${n1(c.y)}L${n1(knee.x)} ${n1(knee.y)}L${n1(end.x)} ${n1(end.y)}`;
          heads += poly1([pt(end.x - v.y * hr * 1.15 - v.x * 0.35, end.y + v.x * hr * 1.15 - v.y * 0.35), pt(end.x + v.y * hr * 1.15 - v.x * 0.35, end.y - v.x * hr * 1.15 - v.y * 0.35), pt(end.x + v.y * hr * 1.15 + v.x * 0.45, end.y - v.x * hr * 1.15 + v.y * 0.45), pt(end.x - v.y * hr * 1.15 + v.x * 0.45, end.y + v.x * hr * 1.15 + v.y * 0.45)]);
          shadows += `M${n1(c.x + 0.3)} ${n1(c.y + 0.2)}L${n1(knee.x + THROW.x * 2.6)} ${n1(knee.y + THROW.y * 2.6)}L${n1(end.x + THROW.x * 2.6)} ${n1(end.y + THROW.y * 2.6)}`;
        }
      }
      return lines(shadows, 0.5, LAC, ' opacity="0.42"') + lines(shanks, 1.3, PAPER) + lines(shanks, 0.62) +
        `<path d="${heads}" fill="${LAC}" stroke="${PAPER}" stroke-width="0.32" paint-order="stroke"/>` + dots(shine, 0.34, PAPER);
    };
    out += nails(placed);

    // ── The hill the ladder stands on: paper over the chart, then furrows darkening toward us.
    out += solid(poly1([...CREST, pt(IMG_R + 3, IMG_B + 3), pt(IMG.x - 3, IMG_B + 3)]), PAPER);
    const groundTone = (x: number, y: number) => (y < crest(x) + 0.8 ? 0 : 0.42 + 0.3 * smooth(crest(x) + 2, IMG_B, y));
    out += field(IMG.x - 2, IMG_R + 2, 197, IMG_B + 2, sub(r), groundTone, { g0: 0.95, g1: 1.8, mottle: 0.3 });
    out += lines(curve1(CREST_AT), 1.1);
    for (const [gx, s] of [[22, 4], [41, 3.2], [58, 4.4], [84, 3.4], [96, 2.8], [158, 3.6], [176, 4.2]] as const) out += tuft(gx, crest(gx) + 0.6, s, sub(r));

    // ── The ladder: two long rails of plain wood with the rungs let into them, shaded away from the
    // light, the rails' tops resting on the sky.
    let ladderPaper = '';
    let ladderThin = '';
    let ladderThick = '';
    for (const x0 of [0, W]) {
      const a = pt(railX(FOOT.y) + x0, FOOT.y);
      const b = pt(railX(TOP.y) + x0, TOP.y);
      ladderPaper += poly1([a, b, pt(b.x + RAIL, b.y + 0.5), pt(a.x + RAIL, a.y)]);
      ladderThin += `M${n1(a.x)} ${n1(a.y)}L${n1(b.x)} ${n1(b.y)}L${n1(b.x + RAIL)} ${n1(b.y + 0.5)}M${n1(a.x + RAIL * 0.62)} ${n1(a.y)}L${n1(b.x + RAIL * 0.62)} ${n1(b.y + 0.6)}`;
      ladderThick += `M${n1(a.x + RAIL)} ${n1(a.y)}L${n1(b.x + RAIL)} ${n1(b.y + 0.5)}`;
      // Where the rail meets the sky, a nick of shadow under it; at its foot, a shadow on the grass.
      ladderThick += `M${n1(b.x + RAIL + 0.1)} ${n1(b.y + 0.7)}l1 0.8M${n1(a.x - 0.2)} ${n1(a.y + 0.4)}l3.6 0.5`;
    }
    let rungThin = '';
    let rungThick = '';
    for (const y of RUNGS) {
      const x0 = railX(y) + RAIL - 0.2;
      const x1 = railX(y) + W + 0.2;
      ladderPaper += poly1([pt(x0, y - 0.65), pt(x1, y - 0.65), pt(x1, y + 0.75), pt(x0, y + 0.75)]);
      rungThick += `M${n1(x0)} ${n1(y + 0.5)}H${n1(x1)}`;
      rungThin += `M${n1(x0)} ${n1(y - 0.6)}H${n1(x1)}`;
    }
    out += solid(ladderPaper, PAPER) + lines(ladderThin + rungThin, 0.36) + lines(ladderThick, 0.8) + lines(rungThick, 0.6);

    // ── The keg of nails at the ladder's foot, and a few spilled on the grass.
    const kx = 146;
    const ky = crest(kx) + 4.4;
    const keg = spline([pt(kx - 4, ky), pt(kx - 4.7, ky - 3.8), pt(kx - 4, ky - 7.6), pt(kx + 4, ky - 7.6), pt(kx + 4.7, ky - 3.8), pt(kx + 4, ky), pt(kx - 4, ky)], 3);
    const kegIn = inPoly(keg);
    out += solid(poly1(keg), PAPER);
    out += toneLines([kx - 5, ky - 8, 10, 9], 90, 0.7, (x, y) => (kegIn(x, y) ? 0.2 + 0.6 * smooth(kx - 1, kx + 4.4, x) : 0), { r: sub(r) });
    out += lines(poly1(keg), 0.6) + lines(`M${kx - 4.5} ${n1(ky - 2.1)}H${kx + 4.5}M${kx - 4.4} ${n1(ky - 5.6)}H${kx + 4.4}`, 0.85);
    out += lines(`M${kx - 4} ${n1(ky - 7.6)}Q${kx} ${n1(ky - 6.4)} ${kx + 4} ${n1(ky - 7.6)}`, 0.4);
    let kegNails = '';
    for (let i = 0; i < 10; i++) {
      const nx = kx - 3.3 + i * 0.75 + jit(r) * 0.2;
      const top = ky - 8.6 - r() * 1.8;
      const lean = jit(r) * 0.9;
      kegNails += `M${n1(nx)} ${n1(ky - 7.2)}L${n1(nx + lean)} ${n1(top)}M${n1(nx + lean - 0.45)} ${n1(top)}h0.9`;
    }
    for (const [sx, sy, a] of [[155, 205.4, 10], [158.6, 206.6, -30], [137, 206.2, 160]] as const) {
      const v = dir(a);
      kegNails += `M${sx} ${sy}l${n1(v.x * 2.4)} ${n1(v.y * 2.4)}M${n1(sx - v.y * 0.5)} ${n1(sy + v.x * 0.5)}l${n1(v.y)} ${n1(-v.x)}`;
    }
    out += lines(kegNails, 0.34);

    // ── The practitioner, near the top of the ladder, a mouthful of nails, driving in one more star.
    out += who.markup;
    // The new star, pressed to the sky, with its gilt; the nail under the fingers, its point on the middle.
    cutStar(newStar);
    out += printStars();
    out += nails([{ ...newStar, nail: 'proud', r: 5.6 }]);
    out += `<ellipse cx="${n1(who.far.x)}" cy="${n1(who.far.y)}" rx="1.15" ry="0.78" transform="rotate(-50 ${n1(who.far.x)} ${n1(who.far.y)})" fill="${PAPER}" stroke="${LAC}" stroke-width="0.42"/>`;
    // The hammer, raised.
    const hand = who.near;
    const hd = pt(hand.x + 4.6, hand.y - 4.4);
    out += lines(`M${n1(hand.x - 0.8)} ${n1(hand.y + 0.8)}L${n1(hd.x)} ${n1(hd.y)}`, 0.85);
    out += solid(poly1([pt(hd.x - 2.2, hd.y - 1.6), pt(hd.x + 1.4, hd.y + 2.1), pt(hd.x + 2.5, hd.y + 1.1), pt(hd.x - 1.1, hd.y - 2.7)]));
    out += solid(pen([pt(hd.x + 1.9, hd.y + 1.6), pt(hd.x + 3.6, hd.y + 1.9), pt(hd.x + 4.6, hd.y + 1.2)], 0.7, { profile: TAPER, min: 0.3, r: sub(r) }));
    // The mouthful: three nails pinched in the lips, points in, heads out.
    const mouth = pt(who.head.x - 2.1, who.head.y + 1.1);
    let mouthful = '';
    for (const [dy, deg, len] of [[-0.9, 158, 4.3], [0.05, 176, 4.8], [0.95, 195, 4.1]] as const) {
      const v = dir(deg);
      const b0 = pt(mouth.x + 0.5, mouth.y + dy);
      const e = pt(b0.x + v.x * len, b0.y + v.y * len);
      mouthful += `M${pr(b0.x, b0.y)}L${pr(e.x, e.y)}`;
      mouthful += `M${pr(e.x - v.y * 0.62, e.y + v.x * 0.62)}L${pr(e.x + v.y * 0.62, e.y - v.x * 0.62)}`;
    }
    out += lines(mouthful, 0.95, PAPER) + lines(mouthful, 0.4);

    // ── The bird, pinned through the tail among the Herdsman's stars, legs hanging, past objecting.
    const B = pt(33, 150);
    const body = [pt(B.x - 4.4, B.y - 1.4), pt(B.x - 1.6, B.y - 4), pt(B.x + 2.6, B.y - 3.8), pt(B.x + 5.2, B.y - 1.2), pt(B.x + 5, B.y + 2.4), pt(B.x + 2, B.y + 4.6), pt(B.x - 2, B.y + 4.6), pt(B.x - 4.8, B.y + 3.4), pt(B.x - 8.4, B.y + 8.4), pt(B.x - 9.8, B.y + 8.2), pt(B.x - 10.6, B.y + 6.4), pt(B.x - 5.8, B.y + 1.2)];
    const bodyS = spline([...body, body[0]], 3);
    const birdIn = inPoly(bodyS);
    // Its shadow on the sky, down and to the right.
    out += solid(poly1(bodyS.map((q) => pt(q.x + 1.6, q.y + 1.2))), LAC, ' opacity="0.22"');
    out += solid(poly1(bodyS), PAPER);
    out += toneLines([B.x - 11, B.y - 5, 18, 14], 64, 0.62, (x, y) => (birdIn(x, y) ? 0.25 + 0.6 * smooth(B.y - 1, B.y + 4.5, y + (x - B.x) * 0.3) : 0), { r: sub(r), step: 0.5 });
    // The wing, folded, its feathers' tips ruled pale; the tail's feathers too.
    const wing = [pt(B.x - 1.6, B.y - 1.6), pt(B.x + 2.6, B.y - 1.8), pt(B.x + 3.8, B.y + 1.2), pt(B.x + 0.8, B.y + 3), pt(B.x - 4.6, B.y + 3.4), pt(B.x - 3.4, B.y + 0.6)];
    out += solid(poly1(spline([...wing, wing[0]], 3)));
    out += lines(`M${n1(B.x - 3.4)} ${n1(B.y + 2.6)}L${n1(B.x + 1)} ${n1(B.y + 1.4)}M${n1(B.x - 2.6)} ${n1(B.y + 1.4)}L${n1(B.x + 1.6)} ${n1(B.y - 0.1)}M${n1(B.x - 5.6)} ${n1(B.y + 2.8)}L${n1(B.x - 9.4)} ${n1(B.y + 7.6)}M${n1(B.x - 5.4)} ${n1(B.y + 1.9)}L${n1(B.x - 10)} ${n1(B.y + 6.6)}`, 0.3, PAPER);
    out += lines(curve1(body, true), 0.62);
    // The head: round, sunk into its shoulders, the beak turned down, the lid half shut.
    const hc = pt(B.x + 4.6, B.y - 3.6);
    out += `<circle cx="${n1(hc.x)}" cy="${n1(hc.y)}" r="2.5" fill="${PAPER}" stroke="${LAC}" stroke-width="0.55"/>`;
    out += solid(pen([pt(hc.x - 2.2, hc.y - 1.2), pt(hc.x - 0.4, hc.y - 2.5), pt(hc.x + 1.8, hc.y - 1.8)], 1.1, { profile: SWELL, min: 0.3, r: sub(r) }));
    out += solid(poly1([pt(hc.x + 2.2, hc.y - 0.3), pt(hc.x + 4.6, hc.y + 1.1), pt(hc.x + 2.1, hc.y + 1)]));
    out += solid(ring(pt(hc.x + 0.9, hc.y - 0.2), 0.48));
    out += lines(`M${n1(hc.x + 0.1)} ${n1(hc.y - 0.6)}Q${n1(hc.x + 0.9)} ${n1(hc.y - 0.85)} ${n1(hc.x + 1.7)} ${n1(hc.y - 0.5)}`, 0.45);
    // Its legs, hanging.
    out += lines(`M${n1(B.x + 0.6)} ${n1(B.y + 4.4)}l0.3 2.6l-0.7 0.8M${n1(B.x + 0.9)} ${n1(B.y + 7)}l0.6 0.5M${n1(B.x + 2.4)} ${n1(B.y + 4.2)}l0.2 2.8l-0.6 0.8M${n1(B.x + 2.6)} ${n1(B.y + 7)}l0.6 0.6`, 0.32);
    // The nail, through the tail.
    out += nails([{ p: pt(B.x - 8.8, B.y + 6.9), r: 3.4, nail: 'proud', a: 0, rot: 0, points: 5 }]);

    return out;
  },
};
