import { INK } from '../palette';
import { jit, type Pt, type Rand } from '../rough';
import { EVEN, SWELL, TAPER, curve, dots, inPoly, lines, n2, pen, poly, poly1, pt, resample, rowsBetween, smooth, solid, spline, toneLines, toneRows } from '../ink';
import { field, hill, house, posed, sub } from '../motifs';
import { IMG, IMG_B, IMG_R, type PlateDef } from './frame';

/**
 * The Closed Eye. Where the sun should be there is an eye, and it is shut: a heavy lid, a crease, and
 * lashes hanging from it the way an old engraver draws the rays of the sun. Someone has sewn it shut
 * with five neat cross-stitches and tied off the thread. It weeps anyway; the tears gather on the
 * lashes and fall as shooting stars, and where they land the fields spark. On the hill an astronomer
 * has the telescope pointed at it still, and has put the brass device to bed under a cloth, the way
 * one covers a bird. The astronomer's own eyes are shut as well. Nothing casts a shadow.
 */

const PAPER = INK.bone;
const HORIZON = 158;
/** The eye's middle, and its corners: the inner one (with the tear duct) on the left. */
const E = pt(80, 68);
const IC = pt(E.x - 37, E.y + 1.5);
const OC = pt(E.x + 37, E.y - 2.5);

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const mix = (p: Pt, q: Pt, t: number) => pt(lerp(p.x, q.x, t), lerp(p.y, q.y, t));
const rad = (deg: number) => (deg * Math.PI) / 180;
const dirOf = (deg: number) => pt(Math.cos(rad(deg)), Math.sin(rad(deg)));
const unit = (a: Pt, b: Pt) => {
  const l = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  return pt((b.x - a.x) / l, (b.y - a.y) / l);
};

/** The line where the lids meet, inner corner (t 0) to outer (t 1): it sags, as a shut eye's does. */
const seamAt = (t: number) => pt(lerp(IC.x, OC.x, t), lerp(IC.y, OC.y, t) + 9.5 * Math.max(0, Math.sin(Math.PI * t)) ** 0.8);
/** The crease of the upper lid, arched high over the seam: the lid between them is heavy. */
const creaseAt = (t: number) => {
  const s = Math.max(0, Math.sin(Math.PI * t));
  return pt(lerp(IC.x + 1.2, OC.x - 1, t), lerp(IC.y - 2.2, OC.y - 2, t) - 11 * s ** 0.7 - 1.6 * s ** 3);
};
/** A point on the lid: u 0 on the seam, 1 on the crease, above 1 up the brow. */
const lidAt = (t: number, u: number) => mix(seamAt(t), creaseAt(t), u);

/** Where the stitches go: each takes the place of a short lash. */
const STITCHED = [3, 7, 11, 15, 19];
interface Lash { root: Pt; mid: Pt; tip: Pt; w: number; t: number; out: Pt }
/** The lashes: long and short in turn, fanning from the seam like the rays of an engraved sun. */
const LASHES: Lash[] = [];
for (let i = 0; i < 23; i++) {
  const t = 0.045 + 0.91 * (i / 22);
  const long = i % 2 === 0;
  const wob = Math.sin(i * 12.9898 + 4.1) * 0.5;
  const deg = 166 - 152 * t + wob * 4;
  const len = (long ? 20 : 10) * (0.78 + 0.36 * t) * (1 + wob * 0.12);
  const root = seamAt(t);
  const curl = (t - 0.5) * -22;
  const d0 = dirOf(deg);
  const d1 = dirOf(deg + curl);
  const mid = pt(root.x + d0.x * len * 0.5, root.y + d0.y * len * 0.5);
  LASHES.push({ root, mid, tip: pt(mid.x + d1.x * len * 0.5, mid.y + d1.y * len * 0.5), w: long ? 1.6 : 1.1, t, out: d1 });
}

/** A quadratic fall, sampled: a drop leaving its lash, bowed by the way the lash pointed. */
function fall(a: Pt, c: Pt, b: Pt, n = 24): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const u = 1 - t;
    out.push(pt(u * u * a.x + 2 * u * t * c.x + t * t * b.x, u * u * a.y + 2 * u * t * c.y + t * t * b.y));
  }
  return out;
}

/** A falling tear: the part of its fall that still shows (its streak), its head and its heading. */
interface Streak { pts: Pt[]; head: Pt; dir: Pt; width: number; box: [number, number, number, number] }
function streak(pts: Pt[], width: number): Streak {
  const head = pts[pts.length - 1];
  const xs = pts.map((p) => p.x);
  const ys = pts.map((p) => p.y);
  return { pts, head, dir: unit(pts[pts.length - 3], head), width, box: [Math.min(...xs) - 6, Math.min(...ys) - 6, Math.max(...xs) + 6, Math.max(...ys) + 6] };
}
/** Tears in the air: each left the tip of a long lash; only the latter part of each fall still shows. */
const AIR: Streak[] = ([
  [2, 15, pt(21, 126), 0.42],
  [12, 14, pt(93, 136), 0.38],
  [20, 22, pt(164, 118), 0.4],
] as [number, number, Pt, number][]).map(([i, k, head, from]) => {
  const l = LASHES[i];
  const path = fall(l.tip, pt(l.tip.x + l.out.x * k, l.tip.y + l.out.y * k), head);
  return streak(resample(path.slice(Math.floor(from * path.length)), 16), 2.6);
});
/** Tears come down: a spark where each landed, and the last of its streak above it. */
const LANDED: { at: Pt; from: Pt }[] = [
  { at: pt(44, 186.6), from: pt(53, 171) },
  { at: pt(63.5, 192.2), from: pt(71.5, 176.4) },
  { at: pt(87, 199.6), from: pt(93, 183) },
];
const DOWN: Streak[] = LANDED.map((l) => {
  const end = mix(l.from, l.at, 0.86);
  return streak(resample([l.from, pt((l.from.x + end.x) / 2 + 0.9, (l.from.y + end.y) / 2), end], 8), 1.2);
});

/** Distance from a point to a sampled path, and how far along it (0 to 1) the nearest point lies. */
function nearest(path: readonly Pt[], x: number, y: number): { d: number; s: number } {
  let best = Infinity;
  let at = 0;
  for (let i = 0; i < path.length - 1; i++) {
    const a = path[i];
    const b = path[i + 1];
    const vx = b.x - a.x;
    const vy = b.y - a.y;
    const t = Math.max(0, Math.min(1, ((x - a.x) * vx + (y - a.y) * vy) / (vx * vx + vy * vy || 1)));
    const d = Math.hypot(x - a.x - vx * t, y - a.y - vy * t);
    if (d < best) { best = d; at = (i + t) / (path.length - 1); }
  }
  return { d: best, s: at };
}
/** How bare the plate is left along the streaks: 1 in a streak's middle, widening toward its head. */
function streakLight(x: number, y: number): number {
  let v = 0;
  for (const s of [...AIR, ...DOWN]) {
    if (x < s.box[0] || x > s.box[2] || y < s.box[1] || y > s.box[3]) continue;
    const { d, s: at } = nearest(s.pts, x, y);
    const w = s.width * at ** 1.3 + 0.3;
    v = Math.max(v, 1 - smooth(w * 0.55, w + 0.6, d));
    v = Math.max(v, 1 - smooth(2.4, 4.4, Math.hypot(x - s.head.x, y - s.head.y)));
  }
  return v;
}

/** The glory over the eye: bare rays through the sky, long and short in turn, over the upper half. */
const RAYS = Array.from({ length: 19 }, (_, k) => ({
  deg: 180 + k * 10 + Math.sin(k * 7.3) * 1.6,
  len: (k % 2 === 0 ? 42 : 24) * (1 + Math.sin(k * 3.1) * 0.12),
  w: k % 2 === 0 ? 3.1 : 2.1,
}));
/** The bare clearing round the eye, as an ellipse distance: 1 at its edge. */
const CLR = { rx: 51, up: 27, down: 35 };
const clearing = (x: number, y: number) => Math.hypot((x - E.x) / CLR.rx, (y - E.y - 2) / (y < E.y + 2 ? CLR.up : CLR.down));

/** A line of tone along a curve: each point carries its own tone, and the line's width follows it. */
interface TP { x: number; y: number; v: number }
const CUTS = [0.14, 0.2, 0.27, 0.35, 0.44, 0.54, 0.66, 0.8, 0.96, 1.15] as const;
function toneCurves(curves: readonly TP[][], maxW: number, floor = 0.06): string {
  const paths = CUTS.map(() => '');
  const cutOf = (w: number) => {
    let c = 0;
    while (c < CUTS.length - 1 && (CUTS[c] + CUTS[c + 1]) / 2 < w) c++;
    return c;
  };
  for (const c of curves) {
    let cls = -1;
    let run: Pt[] = [];
    const flush = () => {
      if (cls >= 0 && run.length > 1) paths[cls] += poly1(run);
      run = [];
    };
    for (const p of c) {
      const v = Math.max(0, Math.min(1, p.v));
      if (v < floor || maxW * v < CUTS[0] * 0.6) { flush(); cls = -1; continue; }
      const k = cutOf(maxW * v);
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
  const body = paths.map((d, i) => (d ? `<path d="${d}" stroke-width="${CUTS[i]}"/>` : '')).join('');
  return body ? `<g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">${body}</g>` : '';
}

/** A spark where a tear came down: a burst of short rays, long and short, flattened on the ground. */
function spark(x: number, y: number, s: number, r: Rand): string {
  let long = '';
  let short = '';
  for (let i = 0; i < 8; i++) {
    const a = rad(i * 45 + jit(r) * 8 - 90);
    const len = s * (i % 2 === 0 ? 1 : 0.5) * (0.85 + r() * 0.3);
    const ray = `M${n2(x + Math.cos(a) * 0.5)} ${n2(y + Math.sin(a) * 0.4)}l${n2(Math.cos(a) * len)} ${n2(Math.sin(a) * len * 0.75)}`;
    if (i % 2 === 0) long += ray;
    else short += ray;
  }
  return lines(long, s * 0.16) + lines(short, s * 0.11) + `<circle cx="${n2(x)}" cy="${n2(y)}" r="${n2(s * 0.17)}" fill="${INK.lacquer}"/>`;
}

/** A tree far off: a dark rounded crown on a short trunk, a sliver of paper down its lit side. */
function clump(x: number, y: number, h: number, w: number, r: Rand): string {
  const cy = y - h * 0.62;
  const ring: Pt[] = [];
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * Math.PI * 2;
    const k = (i % 2 ? 0.8 : 1.05) * (0.9 + r() * 0.2);
    ring.push(pt(x + Math.cos(a) * w * k, cy + Math.sin(a) * h * 0.38 * k));
  }
  const crown = spline([...ring, ring[0]], 2);
  const lit = ring.filter((p) => p.x < x - w * 0.2 && p.y < cy + h * 0.1).sort((a, b) => a.y - b.y).map((p) => pt(p.x + 0.55, p.y + 0.2));
  return solid(poly1(crown) + 'Z' + poly([pt(x - 0.35, y), pt(x - 0.3, cy + h * 0.2), pt(x + 0.35, cy + h * 0.2), pt(x + 0.4, y)], true)) + (lit.length > 1 ? lines(curve(lit), 0.28, INK.bone) : '');
}

/** Grass: a few tapering blades from one root, for one solid path. */
function blades(x: number, y: number, size: number, r: Rand): string {
  let d = '';
  const count = 3 + Math.floor(r() * 3);
  for (let i = 0; i < count; i++) {
    const a = rad(-90 + (i - (count - 1) / 2) * (17 + r() * 10));
    const len = size * (0.6 + r() * 0.5);
    d += pen([pt(x + jit(r) * 0.4, y), pt(x + Math.cos(a) * len, y + Math.sin(a) * len)], size * 0.12, { profile: TAPER, min: 0.05, straight: true, r });
  }
  return d;
}

/** A teardrop: round end leading, point trailing back along the way it came. */
function teardrop(head: Pt, dir: Pt, size: number): Pt[] {
  const a = Math.atan2(dir.y, dir.x);
  const pts: Pt[] = [];
  for (let k = -90; k <= 90; k += 30) pts.push(pt(head.x + Math.cos(a + rad(k)) * size, head.y + Math.sin(a + rad(k)) * size));
  const tail = pt(head.x - dir.x * size * 2.7, head.y - dir.y * size * 2.7);
  return spline([...pts, tail, pts[0]], 3);
}

/** A hedgerow across the fields: short runs of bushes with gaps between, each bush a rounded hump. */
function hedge(x0: number, x1: number, y: number, h: number, slope: number, r: Rand): string {
  let d = '';
  let x = x0;
  const at = (xx: number) => y + (xx - x0) * slope + Math.sin(xx * 0.09) * 0.5;
  while (x < x1) {
    const end = Math.min(x1, x + 6 + r() * 15);
    const top: Pt[] = [pt(x, at(x) - h * 0.3)];
    // Humps: a bush, then a dip, then a bush, now and then a taller one.
    for (let xx = x + 0.8; xx < end - 0.6; xx += 1.5 + r() * 1.6) {
      const tall = r() < 0.15 ? 1.7 : 1;
      top.push(pt(xx, at(xx) - h * (0.75 + r() * 0.35) * tall), pt(xx + 0.7 + r() * 0.5, at(xx) - h * (0.45 + r() * 0.2)));
    }
    top.push(pt(end, at(end) - h * 0.3));
    d += poly1([...spline(top, 2), pt(end, at(end) + 0.45), pt(x, at(x) + 0.45)]) + 'Z';
    x = end + 1.5 + r() * 6;
  }
  return solid(d);
}

export const plate: PlateDef | null = {
  accent: 'lapis',
  note: { x: IMG.x + 3, y: IMG_B + 14, rotate: -1.0 },
  draftNote: '~~Overcast.~~ Sewn shut, very neatly.',
  draw(r: Rand, accent: string) {
    let out = '';

    // ── Color first, under the ink: lapis laid round the eye in level strokes, the lid itself left
    // pale (the brush went a little over it here and there); and the tears.
    const wash = (rx: number, up: number, down: number, cy: number) => {
      const left: Pt[] = [];
      const right: Pt[] = [];
      for (let y = cy - up; y <= cy + down; y += 2.8) {
        const dy = (y - cy) / (y < cy ? up : down);
        if (Math.abs(dy) >= 0.985) continue;
        const hw = rx * Math.sqrt(1 - dy * dy);
        // Each level stroke of the brush stops a little short or runs a little long.
        left.push(pt(E.x - hw * (0.88 + r() * 0.18), y + jit(r) * 0.5));
        right.push(pt(E.x + hw * (0.88 + r() * 0.18), y + jit(r) * 0.5));
      }
      return poly1(spline([...right, ...left.reverse(), right[0]], 2)) + 'Z';
    };
    out += `<path d="${wash(55, 35, 38, E.y + 3)}" fill="${accent}" opacity="0.24"/>`;
    out += `<path d="${wash(46, 27, 33, E.y + 3)}" fill="${accent}" opacity="0.22"/>`;
    const dome = (t: number) => 1.07 + 0.2 * Math.max(0, Math.sin(Math.PI * (t * 0.9 + 0.05))) ** 0.9;
    const lidShape = [...Array.from({ length: 17 }, (_, i) => seamAt(i / 16)), ...Array.from({ length: 17 }, (_, i) => lidAt(1 - i / 16, dome(1 - i / 16)))];
    out += `<path d="${poly1(spline([...lidShape, lidShape[0]], 2))}Z" fill="${PAPER}" transform="translate(0.6 -0.5)"/>`;
    for (const s of AIR) out += solid(poly(teardrop(s.head, s.dir, 2.2), true), accent, ' opacity="0.8"');
    for (const l of LANDED) out += `<ellipse cx="${n2(l.at.x)}" cy="${n2(l.at.y)}" rx="3.2" ry="1.4" fill="${accent}" opacity="0.5"/>`;

    // ── The sky: level lines, darker toward the top of the plate, paler at the horizon; bare round
    // the eye, bare in rays over it, bare along the falling tears and over a low cloud.
    const cloudLumps: [number, number, number, number][] = [[128, 143.5, 11, 6], [142, 139.5, 12, 9.5], [157, 141, 12, 8], [172, 143.5, 12, 6.5], [188, 145, 10, 5]];
    const cloudBase = 148;
    const inCloud = (x: number, y: number) => y <= cloudBase && cloudLumps.some(([cx, cy, rx, ry]) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 1);
    const glory = (x: number, y: number) => {
      const dx = x - E.x;
      const dy = y - E.y;
      const dist = Math.hypot(dx, dy);
      const deg = ((Math.atan2(dy, dx) * 180) / Math.PI + 360) % 360;
      let v = 0;
      for (const ray of RAYS) {
        const da = rad(((deg - ray.deg + 540) % 360) - 180);
        if (Math.abs(da) > 0.5) continue;
        const along = dist * Math.cos(da);
        const across = Math.abs(dist * Math.sin(da));
        const r0 = (1 / Math.hypot(Math.cos(rad(ray.deg)) / CLR.rx, Math.sin(rad(ray.deg)) / CLR.up)) * 0.9;
        if (along < r0 || along > r0 + ray.len) continue;
        const hw = ray.w * (1 - (along - r0) / ray.len) ** 0.8 + 0.15;
        v = Math.max(v, 1 - smooth(hw * 0.5, hw, across));
      }
      return v;
    };
    const skyTone = (x: number, y: number) => {
      let v = 0.3 + 0.15 * (1 - smooth(IMG.y, IMG.y + 70, y)) - 0.12 * smooth(HORIZON - 50, HORIZON, y);
      // Deeper toward the upper corners, away from the eye, so that its glory stands out of the dark.
      v += 0.14 * smooth(55, 115, Math.hypot(x - E.x, (y - E.y) * 1.3)) * (1 - smooth(70, 130, y));
      v *= smooth(0.95, 1.3, clearing(x, y));
      if (v <= 0 || inCloud(x, y)) return 0;
      v *= 1 - glory(x, y);
      v *= 1 - streakLight(x, y);
      return v;
    };
    out += toneRows(rowsBetween(IMG.y + 0.8, HORIZON - 1, 1.3, 2.15, sub(r)), IMG.x - 1, IMG_R + 1, skyTone, { r: sub(r), step: 0.7, min: 0.14 });
    // The cloud: its top edge lightly drawn, its belly shaded in level strokes.
    let cloudEdge = '';
    for (const [cx, cy, rx, ry] of cloudLumps) {
      let run: Pt[] = [];
      for (let a = 180; a <= 360; a += 12) {
        const p = pt(cx + Math.cos(rad(a)) * rx, cy + Math.sin(rad(a)) * ry);
        const hidden = p.y > cloudBase || cloudLumps.some(([ox, oy, orx, ory]) => (ox !== cx || oy !== cy) && ((p.x - ox) / orx) ** 2 + ((p.y - oy) / ory) ** 2 < 0.92);
        if (hidden) { if (run.length > 1) cloudEdge += poly1(spline(run, 2)); run = []; } else run.push(p);
      }
      if (run.length > 1) cloudEdge += poly1(spline(run, 2));
    }
    out += lines(cloudEdge, 0.32);
    out += toneRows(rowsBetween(cloudBase - 7, cloudBase - 0.2, 0.95, 0.75), 116, IMG_R + 1, (x, y) => (inCloud(x, y) ? 0.6 * smooth(cloudBase - 7.5, cloudBase - 1, y) : 0), { r: sub(r), step: 0.7 });

    // ── The eye. The lid first: lines across its swell, parallel to the seam, swelling where the lid
    // turns away from the light and where the brow's fold overhangs it, lifted where the light lies.
    const C = pt(E.x + 4, E.y + 8);
    const L = { x: -0.45, y: -0.55, z: 0.7 };
    const lidTone = (t: number, u: number) => {
      const p = lidAt(t, u);
      const nx = (p.x - C.x) / 42;
      const ny = (p.y - C.y) / 28;
      const nz = Math.sqrt(Math.max(0.04, 1 - nx * nx - ny * ny));
      const lam = Math.max(0, (nx * L.x + ny * L.y + nz * L.z) / Math.hypot(nx, ny, nz));
      // The light's own fall-off over the ball under the lid; a dark band where the lid turns under
      // to meet the lashes; the shadow of the brow's fold along the crease; both corners sunk.
      const corner = 1 - smooth(0.02, 0.2, t) + smooth(0.84, 1.0, t);
      return 1.05 * (1 - lam) - 0.08 + 0.5 * smooth(0.82, 1.0, u) + 0.5 * (1 - smooth(0.02, 0.34, u)) + 0.22 * corner;
    };
    const lid: TP[][] = [];
    for (let k = 0; k < 15; k++) {
      const u = 0.03 + 0.94 * (k / 14) ** 1.25;
      const row: TP[] = [];
      // Each course stops short of the corners, the upper ones shortest, so none run to a point.
      const t0 = 0.04 + 0.13 * u;
      const t1 = 0.955 - 0.13 * u;
      for (let i = 0; i <= 28; i++) {
        const t = t0 + (t1 - t0) * (i / 28);
        const p = lidAt(t, u);
        const fade = smooth(0, 0.12, i / 28) * smooth(0, 0.12, 1 - i / 28);
        row.push({ x: p.x, y: p.y, v: lidTone(t, u) * (0.35 + 0.65 * fade) });
      }
      lid.push(row);
    }
    // Short strokes across them where the lid is deepest in shadow, curving up from the seam.
    for (let t = 0.52; t <= 0.96; t += 0.024) {
      const row: TP[] = [];
      for (let i = 0; i <= 6; i++) {
        const u = 0.02 + 0.46 * (i / 6);
        const p = lidAt(t, u);
        row.push({ x: p.x, y: p.y, v: (lidTone(t, u) - 0.55) * 1.7 });
      }
      lid.push(row);
    }
    // The brow above the crease: a few faint courses, on the side away from the light.
    for (const u of [1.11, 1.24, 1.4]) {
      const row: TP[] = [];
      for (let i = 0; i <= 18; i++) {
        const t = 0.3 + 0.68 * (i / 18);
        const p = lidAt(t, u);
        row.push({ x: p.x, y: p.y, v: (0.4 - (u - 1) * 0.55) * Math.sin(Math.PI * (i / 18)) ** 0.7 * smooth(0.3, 0.75, t) });
      }
      lid.push(row);
    }
    out += toneCurves(lid, 0.9);
    // The lower lid: one soft line under the seam.
    out += solid(pen(Array.from({ length: 11 }, (_, i) => { const t = 0.1 + 0.8 * (i / 10); const s = seamAt(t); return pt(s.x, s.y + 4.4 * Math.sin(Math.PI * t) ** 1.1 + 0.5); }), 0.55, { profile: SWELL, min: 0.1, r }));
    // The crease: from a little way in from the inner corner, out past the outer one and fading.
    const crease = [...Array.from({ length: 11 }, (_, i) => creaseAt(0.13 + 0.85 * (i / 10))), pt(OC.x + 1.8, OC.y - 3.6), pt(OC.x + 5.2, OC.y - 5.4)];
    out += solid(pen(crease, 1.15, { profile: (t) => Math.sin(Math.PI * Math.min(1, t * 1.15)) ** 0.5, min: 0.08, r }));
    // The seam, cut heaviest, thinning into the corners.
    out += solid(pen(Array.from({ length: 15 }, (_, i) => seamAt(i / 14)), 2.4, { profile: SWELL, min: 0.22, r }));
    // The inner corner: the little rounded hook of the duct, where the tears come from.
    out += solid(pen([pt(IC.x + 3.4, IC.y + 0.4), pt(IC.x + 0.9, IC.y + 1.8), pt(IC.x - 0.6, IC.y + 0.5), pt(IC.x + 0.4, IC.y - 1.2), pt(IC.x + 2.6, IC.y - 1.4)], 0.75, { profile: SWELL, min: 0.3, r }));

    // The lashes, cut as an engraver cuts the rays of the sun: pressed at the root, lifted at the tip.
    let lashes = '';
    LASHES.forEach((l, i) => {
      if (STITCHED.includes(i)) return;
      lashes += pen([pt(l.root.x, l.root.y - 0.6), l.mid, l.tip], l.w, { profile: (t) => (1 - t) ** 0.7, min: 0.05, steps: 3, r });
    });
    out += solid(lashes);

    // The stitches: five neat crosses over the seam where five lashes were taken out, the thread
    // drawn snug and the skin puckered at each hole; at the outer end a knot, the tail trimmed.
    let thread = '';
    let holes = '';
    let puckers = '';
    let lastHole = pt(0, 0);
    for (const i of STITCHED) {
      const t = LASHES[i].t;
      const p = seamAt(t);
      const T = unit(p, seamAt(t + 0.01));
      const N = pt(-T.y, T.x);
      const a = 2.7;
      const b = 5.0;
      const ends = [
        pt(p.x - T.x * a - N.x * b, p.y - T.y * a - N.y * b), pt(p.x + T.x * a + N.x * b, p.y + T.y * a + N.y * b),
        pt(p.x + T.x * a - N.x * b, p.y + T.y * a - N.y * b), pt(p.x - T.x * a + N.x * b, p.y - T.y * a + N.y * b),
      ];
      const mid = pt(p.x + N.x * 0.3, p.y + N.y * 0.3);
      thread += pen([ends[0], mid, ends[1]], 0.95, { profile: EVEN, min: 0.55, r }) + pen([ends[2], mid, ends[3]], 0.95, { profile: EVEN, min: 0.55, r });
      for (const e of ends) {
        holes += `M${n2(e.x)} ${n2(e.y)}h0.01`;
        const v = unit(e, p);
        puckers += `M${n2(e.x - v.y * 1.0)} ${n2(e.y + v.x * 1.0)}l${n2(v.x * 1.4)} ${n2(v.y * 1.4)}M${n2(e.x + v.y * 1.0)} ${n2(e.y - v.x * 1.0)}l${n2(v.x * 1.4)} ${n2(v.y * 1.4)}`;
      }
      lastHole = ends[1];
    }
    out += lines(puckers, 0.24);
    out += `<path d="${thread}" fill="${INK.lacquer}" stroke="${PAPER}" stroke-width="1.0" paint-order="stroke" stroke-linejoin="round"/>`;
    out += dots(holes, 1.0);
    const k = lastHole;
    out += `<circle cx="${n2(k.x + 0.3)}" cy="${n2(k.y + 0.3)}" r="1.0" fill="${INK.lacquer}" stroke="${PAPER}" stroke-width="0.5"/>`;
    out += `<path d="${pen([pt(k.x + 0.6, k.y + 0.7), pt(k.x + 2.2, k.y + 3.6), pt(k.x + 1.6, k.y + 6.6)], 0.62, { profile: EVEN, min: 0.5, r }) + pen([pt(k.x + 0.7, k.y + 0.6), pt(k.x + 3.6, k.y + 2.6), pt(k.x + 4.4, k.y + 5.6)], 0.58, { profile: EVEN, min: 0.5, r })}" fill="${INK.lacquer}" stroke="${PAPER}" stroke-width="0.5" paint-order="stroke"/>`;

    // ── The tears. Each streak a bare stroke through the sky with two hairlines closing on its head,
    // like a falling star's; the head a drop. Then the drops still on the lashes.
    let hair = '';
    let core = '';
    for (const s of AIR) {
      const n = s.pts.length;
      const side = (sign: number) => s.pts.map((p, i) => {
        const at = i / (n - 1);
        const q = s.pts[Math.min(n - 1, i + 1)];
        const o = s.pts[Math.max(0, i - 1)];
        const dv = unit(o, q);
        const w = (s.width * 0.42 * at ** 1.3) * sign;
        return pt(p.x - dv.y * w, p.y + dv.x * w);
      });
      hair += curve(side(1).slice(2, -1).filter((_, i) => i % 2 === 0)) + curve(side(-1).slice(2, -1).filter((_, i) => i % 2 === 0));
      core += pen(resample([...s.pts].reverse(), 9), 0.75, { profile: (t) => (1 - t) ** 1.4, min: 0.03, straight: true, r });
    }
    out += lines(hair, 0.24) + solid(core);
    for (const s of AIR) {
      out += lines(poly(teardrop(s.head, s.dir, 2.2), true), 0.5);
      out += `<circle cx="${n2(s.head.x - s.dir.y * 0.8 - s.dir.x * 0.3)}" cy="${n2(s.head.y + s.dir.x * 0.8 - s.dir.y * 0.3)}" r="0.55" fill="${PAPER}"/>`;
      let rays = '';
      for (const a of [-60, 0, 60]) {
        const d = dirOf((Math.atan2(s.dir.y, s.dir.x) * 180) / Math.PI + a);
        rays += pen([pt(s.head.x + d.x * 2.8, s.head.y + d.y * 2.8), pt(s.head.x + d.x * (a ? 4.4 : 5.4), s.head.y + d.y * (a ? 4.4 : 5.4))], 0.5, { profile: TAPER, min: 0.05, straight: true, r });
      }
      out += solid(rays);
    }
    // A drop still gathering on a long lash at either side, and one welling in the inner corner.
    for (const i of [6, 18]) {
      const tip = LASHES[i].tip;
      const drop = teardrop(pt(tip.x + 0.2, tip.y + 2.3), pt(0.1, 0.995), 1.75);
      out += solid(poly(drop, true), accent, ' opacity="0.8"') + lines(poly(drop, true), 0.45);
    }
    const well = teardrop(pt(IC.x + 1.4, IC.y + 4.4), pt(-0.12, 0.99), 1.55);
    out += solid(poly(well, true), accent, ' opacity="0.8"') + lines(poly(well, true), 0.45);

    // ── The country. A far range, pale; hedged fields below it, a farm whose smoke goes straight up,
    // and the sparks where the tears came down.
    out += hill([pt(IMG.x - 2, HORIZON - 2), pt(32, HORIZON - 6), pt(54, HORIZON - 3.5), pt(76, HORIZON - 7.5), pt(100, HORIZON - 3), pt(126, HORIZON - 6), pt(150, HORIZON - 2.5), pt(170, HORIZON - 5), pt(IMG_R + 2, HORIZON - 3)], HORIZON + 1, sub(r), { lines: 3, width: 0.55 });
    const brow = spline([pt(50, IMG_B + 4), pt(64, 217.4), pt(79, 211.2), pt(95, 205.9), pt(109, 201.6), pt(125, 198.9), pt(140, 195.9), pt(158, 195), pt(174, 193.3), pt(IMG_R + 3, 193)], 3);
    const browY = (x: number) => {
      if (x < brow[0].x) return Infinity;
      for (let i = 0; i < brow.length - 1; i++) if (x <= brow[i + 1].x) return lerp(brow[i].y, brow[i + 1].y, (x - brow[i].x) / (brow[i + 1].x - brow[i].x || 1));
      return brow[brow.length - 1].y;
    };
    const groundTone = (x: number, y: number) => {
      if (y > browY(x) - 0.5) return 0;
      let v = 0.18 + 0.3 * smooth(HORIZON + 2, IMG_B, y);
      for (const l of LANDED) {
        const d = Math.hypot(x - l.at.x, (y - l.at.y) * 2.3);
        if (d < 11) v *= smooth(2.5, 11, d);
      }
      return v * (1 - streakLight(x, y));
    };
    out += field(IMG.x - 1, IMG_R + 1, HORIZON + 0.5, IMG_B + 1, sub(r), groundTone, { g0: 1.0, g1: 2.55, mottle: 0.3 });
    out += hedge(IMG.x - 1, 131, 164.6, 1.5, 0.004, sub(r)) + hedge(IMG.x - 1, 96, 172.5, 1.9, 0.012, sub(r));
    out += clump(52, 164.2, 8.5, 3.4, sub(r)) + clump(84.5, 173.4, 11, 4.4, sub(r)) + clump(121, 164.6, 7, 3, sub(r)) + clump(91, 173.6, 7.5, 3.2, sub(r));
    out += house(22, 171.2, 12, 6.5, sub(r), { chimney: true, smoke: false, windows: 1, door: true, lit: [0] });
    out += solid(pen([pt(30.7, 160.4), pt(31.3, 156.5), pt(30.4, 152.4), pt(31.2, 148.4), pt(30.6, 144.2)], 0.75, { profile: (t) => (1 - t) ** 0.6, min: 0.08, r }));
    for (const s of DOWN) out += solid(pen(resample([...s.pts].reverse(), 4), 0.6, { profile: (t) => (1 - t) ** 1.2, min: 0.04, straight: true, r }));
    LANDED.forEach((l, i) => { out += spark(l.at.x, l.at.y - 0.3, 3.3 + i * 0.5, sub(r)); });

    // ── The hill, nearer and darker, mown short on top where the instruments stand.
    const hillTone = (x: number, y: number) => {
      const top = browY(x);
      if (y < top) return 0;
      return 0.34 + 0.26 * smooth(top, IMG_B, y);
    };
    out += field(50, IMG_R + 1, 190, IMG_B + 1, sub(r), hillTone, { g0: 0.9, g1: 1.7, mottle: 0.34 });
    out += solid(pen(brow.filter((_, i) => i % 2 === 0), 0.9, { profile: EVEN, min: 0.4, r }));
    let grass = '';
    for (const [gx, gy, s] of [[66, 219, 4.4], [100, 217.6, 4.6], [114, 201.6, 2.8], [182, 217.5, 5], [160, 219.4, 3.4]] as const) grass += blades(gx, gy, s, sub(r));
    out += solid(grass);

    // Small pools of shade under each thing standing there; there is no sun to throw them farther.
    const pool = (x: number, y: number, rx: number) => toneRows(rowsBetween(y - 1.1, y + 1.3, 0.62, 0.62), x - rx - 1, x + rx + 1, (px, py) => {
      const d = Math.hypot((px - x) / rx, (py - y) / 1.4);
      return d < 1 ? 0.85 - d * 0.5 : 0;
    }, { r: sub(r), step: 0.8, wave: 0.03 });
    out += pool(171, 212.7, 10) + pool(154.5, 212.9, 7) + pool(109.5, 212.1, 2.6) + pool(142.5, 212.8, 2.6) + pool(129, 206.4, 2.2);

    // ── The pedestal, and on it the device under its cloth, put to bed.
    const PX = 171;
    const block = (pts: Pt[], dark: number) => {
      const inside = inPoly(pts);
      const xs = pts.map((p) => p.x);
      const ys = pts.map((p) => p.y);
      const x0 = Math.min(...xs);
      const x1 = Math.max(...xs);
      let s = `<path d="${poly(pts, true)}" fill="${PAPER}"/>`;
      s += toneLines([x0 - 1, Math.min(...ys) - 1, x1 - x0 + 2, Math.max(...ys) - Math.min(...ys) + 2], 90, 0.7, (x, y) => (inside(x, y) ? dark * (0.22 + 0.78 * smooth(x0 + (x1 - x0) * 0.3, x1, x)) : 0), { r: sub(r) });
      s += solid(pen([...pts, pts[0]], 0.6, { profile: EVEN, min: 0.7, straight: true, r }));
      return s;
    };
    out += block([pt(PX - 8, 212.7), pt(PX - 8, 208.7), pt(PX + 8, 208.7), pt(PX + 8, 212.7)], 0.8);
    out += block([pt(PX - 5.4, 208.7), pt(PX - 4.6, 190.7), pt(PX + 4.6, 190.7), pt(PX + 5.4, 208.7)], 0.85);
    out += block([pt(PX - 8.6, 190.7), pt(PX - 8.6, 186.7), pt(PX + 8.6, 186.7), pt(PX + 8.6, 190.7)], 0.75);
    out += toneLines([PX - 5, 190.8, 10, 2.4], 0, 0.6, (x, y) => (y < 192.6 && x > PX - 4.6 && x < PX + 4.6 ? 0.75 : 0), { r: sub(r) });
    // The brass foot of the device, showing under the hem.
    out += `<path d="${poly([pt(PX - 7.4, 186.7), pt(PX - 7, 184.6), pt(PX + 7.4, 184.6), pt(PX + 7.8, 186.7)], true)}" fill="${PAPER}"/>`;
    out += lines(`M${PX - 7} 185.6H${PX + 7.6}`, 0.3) + solid(pen([pt(PX - 7.4, 186.6), pt(PX + 7.8, 186.6)], 0.7, { profile: EVEN, straight: true, r }));
    // The cloth: over something round, falling in folds to its hem, a brass ring through the top.
    const cloth = [
      pt(PX - 1, 165.4), pt(PX - 5.4, 167), pt(PX - 7.6, 170.8), pt(PX - 8.4, 177), pt(PX - 9.8, 183.8),
      pt(PX - 6.6, 185), pt(PX - 4, 184), pt(PX - 1, 185.3), pt(PX + 2.2, 184.2), pt(PX + 5, 185.4), pt(PX + 7.6, 184.1), pt(PX + 10.2, 185),
      pt(PX + 8.8, 177), pt(PX + 7.8, 170.8), pt(PX + 5.8, 167.2), pt(PX + 1.2, 165.4),
    ];
    const clothLine = spline([...cloth, cloth[0]], 3);
    const inCloth = inPoly(clothLine);
    const folds = [-5.2, -1.4, 2.6, 6.4];
    const clothTone = (x: number, y: number) => {
      if (!inCloth(x, y)) return 0;
      const tt = smooth(167, 184.5, y);
      const fold = Math.min(...folds.map((f) => Math.abs(x - PX - f * (0.4 + 0.6 * tt))));
      return 0.06 + 0.6 * (1 - smooth(0.3, 1.9, fold)) * smooth(168, 175, y) + 0.32 * smooth(PX - 3, PX + 9, x) + 0.25 * (1 - smooth(165, 169, y)) * smooth(PX, PX + 6, x);
    };
    out += `<path d="${poly(clothLine, true)}" fill="${PAPER}"/>`;
    out += toneLines([PX - 11, 164, 23, 22], 88, 0.72, clothTone, { r: sub(r), wave: 0.2 });
    out += solid(pen(clothLine.filter((_, i) => i % 2 === 0), 0.75, { profile: EVEN, min: 0.6, straight: true, r }));
    out += `<circle cx="${PX}" cy="163.3" r="1.7" fill="none" stroke="${INK.lacquer}" stroke-width="0.7"/>`;
    out += lines(`M${PX} 165V165.6`, 0.9);

    // ── The telescope on its tripod, aimed where it was aimed.
    const M = pt(126, 154);
    const U = unit(M, E);
    const Nn = pt(-U.y, U.x); // across the tube, toward its shaded side
    const along = (k: number, a = 0) => pt(M.x + U.x * k + Nn.x * a, M.y + U.y * k + Nn.y * a);
    const deg = (Math.atan2(U.y, U.x) * 180) / Math.PI;
    // The tripod first, behind the tube.
    const head = pt(126, 160);
    out += solid(pen([pt(head.x + 0.6, head.y), pt(129, 206.4)], 0.9, { profile: EVEN, min: 0.7, straight: true, r }), INK.lacquer, ' opacity="0.85"');
    out += solid(pen([pt(head.x - 1.2, head.y + 0.4), pt(109.5, 212.1)], 1.5, { profile: EVEN, min: 0.7, straight: true, r }) + pen([pt(head.x + 1.4, head.y + 0.4), pt(142.5, 212.8)], 1.5, { profile: EVEN, min: 0.7, straight: true, r }));
    out += lines(`M${n2(lerp(head.x, 109.5, 0.62))} ${n2(lerp(head.y, 212, 0.62))}L${n2(lerp(head.x, 129, 0.66))} ${n2(lerp(head.y, 206, 0.66))}L${n2(lerp(head.x, 142.5, 0.62))} ${n2(lerp(head.y, 212.6, 0.62))}`, 0.4);
    out += solid(poly([pt(head.x - 3.6, head.y - 0.6), pt(head.x + 3.6, head.y - 0.6), pt(head.x + 3.2, head.y + 1.2), pt(head.x - 3.2, head.y + 1.2)], true));
    // The fork that carries the tube.
    out += solid(pen([pt(head.x, head.y - 0.6), along(0, 0)], 1.6, { profile: EVEN, min: 0.8, straight: true, r }));
    // The tube: a long cylinder, lit along its upper side, shaded under; a dew-cap at the far end.
    const tube = [along(-13, 2.1), along(30, 2.5), along(30, -2.5), along(-13, -2.1)];
    const inTube = inPoly(tube);
    const across = (x: number, y: number) => (x - M.x) * Nn.x + (y - M.y) * Nn.y;
    out += `<path d="${poly(tube, true)}" fill="${PAPER}"/>`;
    out += toneLines([Math.min(...tube.map((p) => p.x)) - 2, Math.min(...tube.map((p) => p.y)) - 2, 30, 48], deg, 0.62, (x, y) => {
      if (!inTube(x, y)) return 0;
      const a = across(x, y);
      if (Math.abs(a + 1.1) < 0.45) return 0;
      return 0.14 + 0.78 * smooth(-0.8, 2.4, a);
    }, { r: sub(r) });
    out += solid(pen([...tube, tube[0]], 0.6, { profile: EVEN, min: 0.75, straight: true, r }));
    const cap = [along(29, 3.1), along(36.5, 3.1), along(36.5, -3.1), along(29, -3.1)];
    const inCap = inPoly(cap);
    out += `<path d="${poly(cap, true)}" fill="${PAPER}"/>`;
    out += toneLines([Math.min(...cap.map((p) => p.x)) - 1, Math.min(...cap.map((p) => p.y)) - 1, 14, 14], deg, 0.55, (x, y) => (inCap(x, y) ? 0.3 + 0.65 * smooth(-1.2, 3, across(x, y)) : 0), { r: sub(r) });
    out += solid(pen([...cap, cap[0]], 0.75, { profile: EVEN, min: 0.75, straight: true, r }));
    out += solid(pen([along(36.6, 3.3), along(36.6, -3.3)], 1.1, { profile: EVEN, straight: true, r }));
    let bands = '';
    for (const kk of [-11, 7, 19]) bands += pen([along(kk, 2.5), along(kk, -2.5)], 0.9, { profile: EVEN, straight: true, r });
    out += solid(bands);
    // The finder, riding on top, and the focuser and eyepiece at the near end.
    out += solid(pen([along(1, -2.2), along(1, -4.6)], 0.6, { profile: EVEN, straight: true, r }) + pen([along(13, -2.4), along(13, -4.6)], 0.6, { profile: EVEN, straight: true, r }));
    out += solid(pen([along(-1, -4.9), along(16, -4.9)], 1.5, { profile: EVEN, min: 0.8, straight: true, r }));
    out += solid(poly([along(-13, 1.25), along(-18, 1.15), along(-18, -1.15), along(-13, -1.25)], true));
    out += solid(poly([along(-18, 1.7), along(-20.6, 1.7), along(-20.6, -1.7), along(-18, -1.7)], true));
    out += solid(pen([along(-15.4, 1.3), along(-15.4, 3.8)], 0.7, { profile: EVEN, straight: true, r }));

    // ── The astronomer: one hand on the telescope, the other resting on the covered device, leaning
    // in, the face lifted to the eye. Their own eyes are shut.
    const f = -1;
    const lean = -10; // (in posed, a lean away from zero this way brings the body forward and the face up)
    const who = posed({ x: 154.5, y: 212.9, h: 72, face: f, lean, hat: 'top', light: -1, near: [pt(0.09, 0.125), pt(0.235, 0.15)], far: [pt(-0.08, 0.12), pt(-0.19, 0.225)] }, sub(r));
    out += who.markup;
    const hr = 72 * 0.052;
    const tilt = rad(lean * 0.5 * f);
    const H = (px: number, py: number) => {
      const ox = px * hr * f;
      const oy = py * hr;
      return pt(who.head.x + ox * Math.cos(tilt) - oy * Math.sin(tilt), who.head.y + ox * Math.sin(tilt) + oy * Math.cos(tilt));
    };
    const eye = H(0.48, -0.12);
    out += `<circle cx="${n2(eye.x)}" cy="${n2(eye.y)}" r="${n2(hr * 0.17)}" fill="${PAPER}"/>`;
    out += lines(curve([H(0.25, -0.16), H(0.48, -0.02), H(0.73, -0.14)]), 0.38);
    const lash = (a: Pt, b: Pt) => `M${n2(a.x)} ${n2(a.y)}L${n2(b.x)} ${n2(b.y)}`;
    out += lines(lash(H(0.38, -0.06), H(0.33, 0.11)) + lash(H(0.5, -0.03), H(0.5, 0.14)) + lash(H(0.62, -0.06), H(0.66, 0.11)), 0.2);

    return out;
  },
};
