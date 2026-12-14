import { INK } from '../palette';
import { jit, type Pt, type Rand } from '../rough';
import { EVEN, SWELL, TAPER, arcPts, blob, curve, dots, fill, inEllipse, inPoly, lines, n1, n2, outline, pen, poly, pt, rowsBetween, smooth, solid, spline, stipple, toneLines, toneRows } from '../ink';
import { smoke, sub } from '../motifs';
import { IMG, IMG_B, IMG_R, type PlateDef } from './frame';

/**
 * The Alchemist's Folly. A laboratory late in a long night: jars, a retort, an alembic, a crocodile on
 * two cords from the beam, and in the middle of it a puffer in a leather apron working the great
 * bellows at the furnace with everything they have. The crucible glows. In it, heaped up and plainly
 * visible, are the pebbles that went in. The money for all this has rolled away across the floor and
 * nobody has gone after it. On the shelf a toad and a little balance agree that a pebble weighs ten,
 * no more and no less. The bellows have a face painted on them, and it is puffing its cheeks as hard
 * as the puffer.
 */

const PAPER = INK.bone;
const LAC = INK.lacquer;
const WALL_FOOT = 166;
const VP = pt(100, 104);
/** The furnace: a round brick athanor, its top at `top`, its foot at `base`. */
const F = { cx: 139.5, rx: 21.5, ry: 6.2, top: 146, base: 199 } as const;
const MOUTH = pt(139.5, 129.4);
const CASE = { x0: 16, x1: 60, top: 38, s1: 72, s2: 106 } as const;

// The bellows, along their axis from the back of the boards to the nozzle's tip in the furnace's flank.
const BA = pt(89.4, 157.2);
const BB = pt(118.8, 171.4);
const BL = Math.hypot(BB.x - BA.x, BB.y - BA.y);
const BU = pt((BB.x - BA.x) / BL, (BB.y - BA.y) / BL);
const BN = pt(BU.y, -BU.x);
const B_ANGLE = (Math.atan2(BU.y, BU.x) * 180) / Math.PI;
/** A point on the bellows: `s` along the axis (0 the back of the boards, 1 the nozzle's tip), `w` across. */
const at = (s: number, w: number) => pt(BA.x + BU.x * s * BL + BN.x * w, BA.y + BU.y * s * BL + BN.y * w);
/** The far board, seen past the near one from a little above. */
const FAR = pt(0.6, -4.2);
const NEAR_GRIP = at(-0.25, 0);
const FAR_GRIP = pt(at(-0.27, 0).x + FAR.x, at(-0.27, 0).y + FAR.y);

const FURNACE: Pt[] = [...arcPts(F.cx, F.top, F.rx, F.ry, 180, 360, 12), ...arcPts(F.cx, F.base, F.rx, F.ry, 0, 180, 12)];

type Box = [number, number, number, number];

function boxOf(pts: readonly Pt[], pad = 0.6): Box {
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (const p of pts) {
    x0 = Math.min(x0, p.x);
    y0 = Math.min(y0, p.y);
    x1 = Math.max(x1, p.x);
    y1 = Math.max(y1, p.y);
  }
  return [x0 - pad, y0 - pad, x1 - x0 + pad * 2, y1 - y0 + pad * 2];
}

/** Toned lines laid inside a closed shape (given by its points, smoothed). */
function shade(pts: readonly Pt[], angle: number, gap: number, tone: (x: number, y: number) => number, r: Rand, opts: { max?: number; wave?: number; step?: number } = {}): string {
  const inside = inPoly(spline([...pts, pts[0]], 3));
  return toneLines(boxOf(pts), angle, gap, (x, y) => (inside(x, y) ? tone(x, y) : 0), { r, ...opts });
}

/** A closed outline a little out of round, as a hand draws a pebble or a lump of coal: control points. */
function lumpy(cx: number, cy: number, rx: number, ry: number, r: Rand, n = 7, wob = 0.13): Pt[] {
  const out: Pt[] = [];
  const ph = r() * Math.PI * 2;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + ph;
    const k = 1 + jit(r) * wob;
    out.push(pt(cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k));
  }
  return out;
}

/** A smooth closed shape filled with paper, outlined or not. */
const pale = (pts: readonly Pt[], stroke = 0, more = '') =>
  `<path d="${blob1(pts)}" fill="${PAPER}"${stroke ? ` stroke="${LAC}" stroke-width="${stroke}" stroke-linejoin="round"` : ''}${more}/>`;
/** The same with straight sides. */
const paleStraight = (pts: readonly Pt[], stroke = 0) =>
  `<path d="${poly(pts, true)}" fill="${PAPER}"${stroke ? ` stroke="${LAC}" stroke-width="${stroke}" stroke-linejoin="round"` : ''}/>`;
/** A closed outline cut with the pen: sparse points, swelling a little. */
const rim = (pts: readonly Pt[], w: number, r: Rand, min = 0.6) => solid(pen([...pts, pts[0]], w, { profile: EVEN, min, steps: 3, r }));

/** An elliptical arc as one command (degrees clockwise from east). */
function arc(cx: number, cy: number, rx: number, ry: number, a0: number, a1: number): string {
  const at2 = (a: number) => pt(cx + Math.cos((a * Math.PI) / 180) * rx, cy + Math.sin((a * Math.PI) / 180) * ry);
  const p0 = at2(a0);
  const p1 = at2(a1);
  return `M${n2(p0.x)} ${n2(p0.y)}A${n2(rx)} ${n2(ry)} 0 ${Math.abs(a1 - a0) > 180 ? 1 : 0} ${a1 > a0 ? 1 : 0} ${n2(p1.x)} ${n2(p1.y)}`;
}

/** The y of a polyline running left to right, at x. */
function yOn(pts: readonly Pt[], x: number): number {
  if (x <= pts[0].x) return pts[0].y;
  for (let i = 1; i < pts.length; i++) {
    if (x <= pts[i].x) {
      const a = pts[i - 1];
      const b = pts[i];
      return a.y + ((b.y - a.y) * (x - a.x)) / (b.x - a.x || 1);
    }
  }
  return pts[pts.length - 1].y;
}

/** A smooth closed outline at one decimal: for small things, where a tenth is past what the eye finds. */
function blob1(pts: readonly Pt[]): string {
  const n = pts.length;
  let d = `M${n1(pts[0].x)} ${n1(pts[0].y)}`;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const p3 = pts[(i + 2) % n];
    d += `C${n1(p1.x + (p2.x - p0.x) / 6)} ${n1(p1.y + (p2.y - p0.y) / 6)} ${n1(p2.x - (p3.x - p1.x) / 6)} ${n1(p2.y - (p3.y - p1.y) / 6)} ${n1(p2.x)} ${n1(p2.y)}`;
  }
  return `${d}Z`;
}

/** A rule cut with the pen: a straight stroke of even weight, lifted a little at its ends. */
const rule = (a: Pt, b: Pt, w: number, r: Rand) => pen([a, b], w, { profile: EVEN, min: 0.5, steps: 3, r });

type PebbleKind = 'plain' | 'dark' | 'speckled' | 'banded';
interface Pebble { x: number; y: number; rx: number; ry: number; n: number; wob: number; kind: PebbleKind }

/**
 * A heap of pebbles, back to front: each a paper shape cut round with the pen, shaded on its lower side
 * by plain hatching (the dark ones crossed), the hatching of each kept off the stones in front of it.
 */
function pebbles(list: readonly Pebble[], r: Rand, angle = 35): string {
  const shapes = list.map((p) => lumpy(p.x, p.y, p.rx, p.ry, r, p.n, p.wob));
  const insides = shapes.map((s) => inPoly(spline([...s, s[0]], 2)));
  let out = '';
  let hatch = '';
  let cross = '';
  let marks = '';
  let bands = '';
  list.forEach((p, i) => {
    out += `<path d="${blob1(shapes[i])}" fill="${PAPER}" stroke="${LAC}" stroke-width="0.6" stroke-linejoin="round"/>`;
    const clear = (x: number, y: number) => !insides.some((inside, j) => j > i && inside(x, y));
    const box: Box = [p.x - p.rx * 1.3, p.y - p.ry * 1.3, p.rx * 2.6, p.ry * 2.6];
    const lower = p.y - p.ry * (p.kind === 'dark' ? 0.9 : 0.15);
    hatch += fill(insides[i], box, angle + jit(r) * 12, p.kind === 'dark' ? 0.55 : 0.62, { r, jag: 0.15, keep: (x, y) => y > lower + (x - p.x) * -0.25 && clear(x, y) });
    if (p.kind === 'dark') cross += fill(insides[i], box, angle + 70, 0.75, { r, jag: 0.15, keep: (x, y) => y > p.y - p.ry * 0.2 && clear(x, y) });
    if (p.kind === 'speckled') marks += stipple(p.x, p.y - p.ry * 0.2, p.rx * 0.6, p.ry * 0.45, 6, r, 0.5);
    if (p.kind === 'banded') bands += curve([pt(p.x - p.rx * 0.85, p.y - p.ry * 0.35), pt(p.x, p.y + p.ry * 0.05), pt(p.x + p.rx * 0.85, p.y + p.ry * 0.3)]);
  });
  return out + lines(hatch, 0.3) + lines(cross, 0.26) + dots(marks, 0.42) + lines(bands, 0.6, PAPER);
}

/* ───────────── the shelves ───────────── */

interface JarDef { x: number; w: number; h: number; kind: 'tall' | 'round' | 'squat' | 'bottle'; fill: number; label?: 'sun' | 'plain' }
const JARS: JarDef[] = [
  { x: 23.6, w: 7.6, h: 18, kind: 'tall', fill: 0.66, label: 'plain' },
  { x: 34.6, w: 10.4, h: 15, kind: 'round', fill: 0, label: 'sun' },
  { x: 45.2, w: 8, h: 9.4, kind: 'squat', fill: 0.86, label: 'plain' },
  { x: 53.6, w: 5.6, h: 21, kind: 'bottle', fill: 0.42 },
];

function jarShape(j: JarDef, y: number): Pt[] {
  const { x, w, h } = j;
  switch (j.kind) {
    case 'tall':
      return [pt(x - w / 2, y), pt(x - w / 2 - 0.2, y - h * 0.8), pt(x - w * 0.36, y - h * 0.88), pt(x + w * 0.36, y - h * 0.88), pt(x + w / 2 + 0.2, y - h * 0.8), pt(x + w / 2, y)];
    case 'round':
      return [pt(x - w * 0.28, y), pt(x - w * 0.5, y - h * 0.26), pt(x - w * 0.44, y - h * 0.55), pt(x - w * 0.16, y - h * 0.7), pt(x - w * 0.15, y - h * 0.84), pt(x + w * 0.15, y - h * 0.84), pt(x + w * 0.16, y - h * 0.7), pt(x + w * 0.44, y - h * 0.55), pt(x + w * 0.5, y - h * 0.26), pt(x + w * 0.28, y)];
    case 'squat':
      return [pt(x - w / 2, y), pt(x - w * 0.52, y - h * 0.62), pt(x - w * 0.38, y - h * 0.8), pt(x + w * 0.38, y - h * 0.8), pt(x + w * 0.52, y - h * 0.62), pt(x + w / 2, y)];
    default:
      return [pt(x - w / 2, y), pt(x - w / 2, y - h * 0.4), pt(x - w * 0.16, y - h * 0.55), pt(x - w * 0.13, y - h * 0.93), pt(x + w * 0.13, y - h * 0.93), pt(x + w * 0.16, y - h * 0.55), pt(x + w / 2, y - h * 0.4), pt(x + w / 2, y)];
  }
}

/** A jar on the shelf, lit from the furnace on the right: glass, what is in it, its stopper and label. */
function jar(j: JarDef, y: number, r: Rand): string {
  const shape = jarShape(j, y);
  const body = spline([...shape, shape[0]], j.kind === 'round' ? 3 : 2);
  const inside = inPoly(body);
  const top = Math.min(...shape.map((p) => p.y));
  const level = y - (y - top) * j.fill;
  let out = paleStraight(body);
  out += toneLines(boxOf(body), 90, 0.68, (px, py) => {
    if (!inside(px, py)) return 0;
    const t = (px - (j.x - j.w / 2)) / j.w;
    const glass = 0.06 + 0.52 * (1 - smooth(0, 0.42, t));
    const stuff = py > level ? 0.62 + 0.25 * (1 - t) : 0;
    const lit = Math.abs(t - 0.74) < 0.08 && py < y - 1.2 ? 0 : 1;
    return Math.max(glass, stuff) * lit;
  }, { r, step: 0.7 });
  if (j.fill > 0) out += lines(arc(j.x, level, j.w * 0.42, 0.6, 0, 180), 0.3);
  const lip = y - j.h * (j.kind === 'tall' ? 0.88 : j.kind === 'squat' ? 0.8 : j.kind === 'round' ? 0.84 : 0.93);
  if (j.kind === 'tall' || j.kind === 'squat') {
    const lw = j.w * 0.46;
    out += solid(blob([pt(j.x - lw, lip + 0.3), pt(j.x - lw + 0.6, lip - 1.6), pt(j.x, lip - 2.3), pt(j.x + lw - 0.6, lip - 1.6), pt(j.x + lw, lip + 0.3)]));
    out += `<circle cx="${n2(j.x)}" cy="${n2(lip - 2.9)}" r="0.85" fill="${LAC}"/>`;
  } else {
    const cw = j.w * (j.kind === 'round' ? 0.17 : 0.15);
    out += solid(poly([pt(j.x - cw, lip + 0.4), pt(j.x - cw - 0.2, lip - 2.4), pt(j.x + cw + 0.2, lip - 2.4), pt(j.x + cw, lip + 0.4)], true));
  }
  if (j.label) {
    const lw = j.w * 0.34;
    const ly = j.kind === 'round' ? y - j.h * 0.3 : y - j.h * 0.42;
    out += paleStraight([pt(j.x - lw, ly - 2), pt(j.x + lw, ly - 2.2), pt(j.x + lw, ly + 1.8), pt(j.x - lw, ly + 2)], 0.3);
    if (j.label === 'sun') {
      // Gold's own sign, on the one jar with nothing in it.
      out += `<circle cx="${n2(j.x)}" cy="${n2(ly - 0.1)}" r="1.3" fill="none" stroke="${LAC}" stroke-width="0.34"/><circle cx="${n2(j.x)}" cy="${n2(ly - 0.1)}" r="0.32" fill="${LAC}"/>`;
    } else {
      out += lines(`M${n2(j.x - lw + 0.8)} ${n2(ly - 0.4)}q${n2(lw * 0.5)} -0.6 ${n2(lw * 0.9)} 0t${n2(lw * 0.5)} 0.2M${n2(j.x - lw + 0.8)} ${n2(ly + 0.8)}h${n2(lw)}`, 0.22);
    }
  }
  out += `<path d="${poly(body, true)}" fill="none" stroke="${LAC}" stroke-width="0.55" stroke-linejoin="round"/>`;
  const shadowSide = shape.filter((p) => p.x < j.x);
  out += solid(pen(shadowSide, 0.9, { profile: SWELL, min: 0.3, steps: 2, r }));
  return out;
}

/** The little assay balance on the lower shelf: a pebble in one pan, the weight of ten in the other, level. */
function balance(x: number, y: number, r: Rand): string {
  let out = '';
  const beamY = y - 19;
  const arm = 10;
  const panY = y - 9.2;
  let threads = '';
  for (const s of [-1, 1]) {
    const hx = x + s * arm;
    threads += `M${n2(hx)} ${n2(beamY + 0.4)}L${n2(hx - 3.7)} ${n2(panY)}M${n2(hx)} ${n2(beamY + 0.4)}L${n2(hx + 3.7)} ${n2(panY)}`;
  }
  out += lines(threads, 0.22);
  // In the left pan, a pebble; in the right, a weight stamped X.
  const peb = lumpy(x - arm, panY - 1.5, 2.3, 1.5, r, 7, 0.1);
  out += pale(peb) + shade(peb, 35, 0.5, (px, py) => 0.22 + 0.5 * smooth(panY - 2.8, panY, py), r) + `<path d="${blob(peb)}" fill="none" stroke="${LAC}" stroke-width="0.5"/>`;
  const wx = x + arm;
  const wt = [pt(wx - 2.6, panY - 0.4), pt(wx - 2.4, panY - 5.4), pt(wx + 2.4, panY - 5.4), pt(wx + 2.6, panY - 0.4)];
  out += paleStraight(wt) + toneLines(boxOf(wt), 90, 0.5, (px, py) => (inPoly(wt)(px, py) ? 0.12 + 0.6 * smooth(wx + 0.6, wx + 2.6, px) : 0), { r });
  out += `<path d="${poly(wt, true)}" fill="none" stroke="${LAC}" stroke-width="0.5"/>`;
  out += `<circle cx="${n2(wx)}" cy="${n2(panY - 6.2)}" r="0.9" fill="${LAC}"/>`;
  out += `<text x="${n2(wx - 0.2)}" y="${n2(panY - 1.3)}" text-anchor="middle" font-family="IM Fell English, serif" font-size="4" fill="${LAC}">X</text>`;
  for (const s of [-1, 1]) {
    const px = x + s * arm;
    out += solid(pen(arcPts(px, panY, 3.9, 1.6, 0, 180, 6), 0.75, { profile: EVEN, min: 0.5, r }));
    out += lines(arc(px, panY, 3.9, 0.6, 180, 360), 0.25);
  }
  // The pillar, the beam level as a rule, the needle upright.
  out += solid(pen([pt(x, y - 2.4), pt(x, beamY)], 1.2, { profile: EVEN, straight: true, r }));
  out += solid(pen([pt(x - arm - 0.4, beamY), pt(x + arm + 0.4, beamY)], 0.9, { profile: (t) => 0.55 + 0.45 * Math.sin(Math.PI * t), min: 0.5, straight: true, r }));
  out += solid(pen([pt(x, beamY), pt(x, beamY - 4.6)], 0.6, { profile: TAPER, min: 0.3, straight: true, r }));
  out += lines(arc(x, beamY, 5, 5, 240, 300), 0.3);
  out += `<circle cx="${n2(x)}" cy="${n2(beamY)}" r="0.95" fill="${LAC}"/>`;
  out += solid(poly([pt(x - 4.6, y), pt(x - 4.6, y - 1.2), pt(x - 2.8, y - 1.4), pt(x - 2.4, y - 2.6), pt(x + 2.4, y - 2.6), pt(x + 2.8, y - 1.4), pt(x + 4.6, y - 1.2), pt(x + 4.6, y)], true));
  return out;
}

/** A toad, facing us and turned a little toward the puffer: lids half down, mouth down at the corners. */
function toad(x: number, y: number, s: number, r: Rand): string {
  const P = (u: number, v: number) => pt(x + u * s, y + v * s);
  const body = [P(-1, 0), P(-1.1, -0.4), P(-0.86, -0.74), P(-0.42, -0.84), P(0.02, -0.78), P(0.46, -0.86), P(0.9, -0.72), P(1.1, -0.38), P(1, 0)];
  const shape = spline([...body, body[0]], 3);
  const inside = inPoly(shape);
  let out = '';
  out += solid(blob([P(-1.6, 0.04), P(-1.1, -0.1), P(0.4, -0.06), P(0.6, 0.05)]), LAC, ' opacity="0.5"');
  out += pale(body);
  // Warty, darker on the side away from the fire; the throat pale.
  const throat = inEllipse(x + s * 0.06, y - s * 0.24, s * 0.6, s * 0.22);
  out += toneLines(boxOf(shape), 68, 0.66, (px, py) => (!inside(px, py) ? 0 : throat(px, py) ? 0.06 : 0.42 + 0.3 * (1 - smooth(x - s, x + s, px))), { r, step: 0.5 });
  out += dots(stipple(x - s * 0.1, y - s * 0.58, s * 0.85, s * 0.2, 16, r, 0.8), 0.6, PAPER);
  // Front feet, splayed on the board.
  out += solid(pen([P(-0.44, -0.28), P(-0.52, -0.06), P(-0.64, 0)], s * 0.19, { profile: (t) => 1 - t * 0.5, min: 0.5, r }) + pen([P(0.48, -0.28), P(0.58, -0.06), P(0.72, 0)], s * 0.19, { profile: (t) => 1 - t * 0.5, min: 0.5, r }));
  let toes = '';
  for (const [fx, d] of [[-0.64, -1], [0.72, 1]] as const) for (let k = -1; k <= 1; k++) toes += `M${n2(x + fx * s)} ${n2(y - 0.1)}l${n2(d * 0.5 + k * 0.7)} ${n2(0.4 - Math.abs(k) * 0.15)}`;
  out += lines(toes, 0.4);
  // The mouth: long, flat, and down at both corners.
  out += solid(pen([P(-0.86, -0.22), P(-0.66, -0.36), P(0, -0.4), P(0.66, -0.37), P(0.9, -0.22)], 0.75, { profile: SWELL, min: 0.45, r }));
  // The eyes, domes on the crown: lids lowered over the upper half, looking down and to the right.
  for (const [ex, ey] of [[-0.46, -0.82], [0.48, -0.86]] as const) {
    const c = P(ex, ey);
    const er = s * 0.26;
    out += `<circle cx="${n2(c.x)}" cy="${n2(c.y)}" r="${n2(er)}" fill="${PAPER}" stroke="${LAC}" stroke-width="0.5"/>`;
    out += solid(`M${n2(c.x - er * 0.97)} ${n2(c.y + er * 0.26)}A${n2(er)} ${n2(er)} 0 0 1 ${n2(c.x + er * 0.98)} ${n2(c.y + er * 0.18)}Z`);
    out += solid(pen([pt(c.x + er * 0.12, c.y + er * 0.6), pt(c.x + er * 0.8, c.y + er * 0.5)], 0.75, { profile: EVEN, straight: true, r }));
  }
  out += `<path d="${poly(shape, true)}" fill="none" stroke="${LAC}" stroke-width="0.6"/>`;
  return out;
}

/** A retort lying on the top of the case, its neck run out to the right. */
function retort(x: number, y: number, s: number, r: Rand): string {
  const bulb = lumpy(x, y - s, s, s * 0.96, r, 8, 0.02);
  const neck = [pt(x + s * 0.5, y - s * 1.78), pt(x + s * 1.6, y - s * 1.9), pt(x + s * 3.2, y - s * 1.4), pt(x + s * 5.2, y - s * 0.6)];
  let out = '';
  out += `<path d="${pen(neck, s * 0.62, { profile: (t) => 1 - t * 0.62, min: 0.35, steps: 3, r })}" fill="${PAPER}" stroke="${LAC}" stroke-width="0.55"/>`;
  out += pale(bulb);
  out += shade(bulb, 90, 0.62, (px, py) => 0.1 + 0.55 * (1 - smooth(x - s, x + s * 0.3, px)) + 0.2 * smooth(y - s, y, py), r, { step: 0.6 });
  out += lines(arc(x + s * 0.2, y - s * 1.1, s * 0.5, s * 0.6, 290, 350), 0.45, PAPER);
  out += outline(bulb, 0.85, 30, 0.05, r);
  return out;
}

/* ───────────── the bench ───────────── */

/** The alembic on the bench: a gourd, its head like an onion with a long beak, and a receiver. */
function alembic(x: number, y: number, r: Rand): string {
  let out = '';
  // The gourd: round below, drawn up into a neck.
  const gourd = [pt(x - 3.6, y), pt(x - 6.4, y - 3.4), pt(x - 6, y - 8), pt(x - 3.2, y - 11.4), pt(x - 2.1, y - 14.6), pt(x + 2.1, y - 14.6), pt(x + 3.2, y - 11.4), pt(x + 6, y - 8), pt(x + 6.4, y - 3.4), pt(x + 3.6, y)];
  // The head: an onion on the neck, its beak running down and away into the receiver.
  const hy = y - 14.2;
  const head = [pt(x - 2.6, hy), pt(x - 4.6, hy - 2.6), pt(x - 3.4, hy - 5.8), pt(x, hy - 7.6), pt(x + 3.4, hy - 5.8), pt(x + 4.6, hy - 2.6), pt(x + 2.6, hy)];
  const rx = x + 14;
  const rcy = y - 3.8;
  const beak = [pt(x + 3.6, hy - 3.2), pt(x + 8.6, hy - 1.2), pt(rx - 0.4, rcy - 5.6)];
  const receiver = [...arcPts(rx, rcy, 4, 3.8, -62, 242, 8), pt(rx - 1.2, rcy - 6.6), pt(rx + 1.2, rcy - 6.6)];
  out += pale(receiver) + shade(receiver, 90, 0.62, (px, py) => (py > rcy + 0.6 ? 0.62 : 0.08 + 0.45 * smooth(rx - 1, rx + 4, px)), r, { step: 0.6 });
  out += `<path d="${blob(receiver)}" fill="none" stroke="${LAC}" stroke-width="0.6"/>`;
  out += `<path d="${pen(beak, 1.9, { profile: (t) => 1 - t * 0.5, min: 0.5, r })}" fill="${PAPER}" stroke="${LAC}" stroke-width="0.5"/>`;
  out += pale(gourd) + pale(head);
  const lit = (px: number) => smooth(x - 3, x + 6.4, px);
  out += shade(gourd, 90, 0.62, (px, py) => (py > y - 5 ? 0.62 + 0.2 * lit(px) : 0.06 + 0.52 * lit(px)), r, { step: 0.6 });
  out += shade(head, 90, 0.62, (px) => 0.06 + 0.52 * lit(px), r, { step: 0.6 });
  out += lines(arc(x, y - 5, 6.1, 0.8, 0, 180), 0.3);
  out += lines(curve([pt(x - 4.2, y - 4), pt(x - 4.6, y - 7.4), pt(x - 2.6, y - 10.4)]), 0.55, PAPER);
  out += `<path d="${blob(gourd)}" fill="none" stroke="${LAC}" stroke-width="0.7"/><path d="${blob(head)}" fill="none" stroke="${LAC}" stroke-width="0.7"/>`;
  out += solid(pen([pt(x - 3, hy + 0.2), pt(x + 3, hy + 0.2)], 1, { profile: EVEN, straight: true, r }));
  return out;
}

/* ───────────── the crocodile ───────────── */

const CROC_TOP = [pt(60, 29.2), pt(63, 33.2), pt(70, 36.2), pt(80, 38), pt(92, 37.6), pt(103, 35.8), pt(114, 34), pt(126, 33), pt(137, 33.4), pt(146, 35), pt(152, 37.2), pt(156.6, 37), pt(159.6, 35.2), pt(162.6, 35), pt(165, 37.2), pt(171, 39.2), pt(178.2, 41.6)];
const CROC_BOT = [pt(178.6, 43.6), pt(171, 44.8), pt(163, 46), pt(156, 47.8), pt(148, 50.6), pt(136, 52.4), pt(122, 52.6), pt(110, 50.8), pt(101, 47.4), pt(92, 43.6), pt(81, 41.6), pt(71, 39.4), pt(64, 35.4)];

/** The crocodile every laboratory hangs from its beam: stuffed, stitched along the belly, grinning. */
function crocodile(r: Rand): string {
  const top = spline(CROC_TOP, 3);
  const bot = spline([...CROC_BOT].reverse(), 3);
  let out = '';
  // The cords from the beam, looped round it.
  out += lines(`M101 26.4C101.4 29.6 100.6 32 101 35.6M140 26.4C140.4 29.6 139.4 31.4 139.6 34.6`, 0.55);
  out += solid(pen([pt(99.8, 26.6), pt(102.2, 26.6)], 1.7, { profile: EVEN, straight: true, r }) + pen([pt(138.8, 26.6), pt(141.2, 26.6)], 1.7, { profile: EVEN, straight: true, r }));
  // Legs: the far pair behind, the near pair in front, splayed and dangling.
  const leg = (from: Pt, knee: Pt, foot: Pt, w: number) => {
    let d = pen([from, knee, foot], w, { profile: (t) => 1 - t * 0.45, min: 0.5, steps: 3, r });
    for (let k = -1; k <= 1; k++) d += pen([foot, pt(foot.x + k * 1.4 + 0.4, foot.y + 1.7 - Math.abs(k) * 0.3)], 0.65, { profile: TAPER, min: 0.2, straight: true, r });
    return d;
  };
  out += solid(leg(pt(141, 50), pt(139.4, 53.2), pt(137, 55.2), 2.4) + leg(pt(103, 47.4), pt(101.2, 50.6), pt(98.6, 52.8), 2.4));
  out += solid(poly([...top, ...[...bot].reverse()], true));
  // The belly, lit from below by the fire: pale, ringed with plates, sewn shut.
  const belly: Pt[] = [];
  const flank: Pt[] = [];
  for (let x = 92; x <= 168; x += 4) {
    const y = yOn(bot, x);
    const h = 0.8 + 3.2 * Math.sin(((x - 92) / 76) * Math.PI) ** 0.7;
    belly.push(pt(x, y - 0.5));
    flank.push(pt(x, y - 0.5 - h));
  }
  out += `<path d="${poly([...spline(belly, 2), ...spline(flank, 2).reverse()], true)}" fill="${PAPER}"/>`;
  let plates = '';
  for (let x = 94; x < 167; x += 1.8) {
    const y = yOn(bot, x) - 0.6;
    const h = 0.6 + 3.2 * Math.sin(((x - 92) / 76) * Math.PI) ** 0.7;
    plates += `M${n2(x)} ${n2(y)}l0.3 ${n2(-h)}`;
  }
  out += lines(plates, 0.3);
  let stitches = '';
  for (let x = 108; x < 152; x += 2.6) {
    const y = yOn(bot, x) - 2.2;
    stitches += `M${n2(x - 0.7)} ${n2(y - 0.6)}l1.4 1.2M${n2(x + 0.7)} ${n2(y - 0.6)}l-1.4 1.2`;
  }
  out += lines(stitches, 0.32);
  // Scales on the dark back: a net of paper hairlines, two rows along and ticks across.
  let net = '';
  for (const k of [0.22, 0.44]) {
    const row: Pt[] = [];
    for (let x = 66; x <= 160; x += 8) row.push(pt(x, yOn(top, x) + (yOn(bot, x) - yOn(top, x)) * k));
    net += curve(row);
  }
  for (let x = 70; x < 156; x += 3.2) {
    const y0 = yOn(top, x) + 1.2;
    net += `M${n2(x)} ${n2(y0)}l-0.2 ${n2((yOn(bot, x) - yOn(top, x)) * 0.42)}`;
  }
  out += lines(net, 0.26, PAPER, ' opacity="0.55"');
  // Scutes along the ridge, doubled down the tail.
  let scutes = '';
  for (let x = 66; x < 152; x += 3.1) {
    const y = yOn(top, x);
    const h = x < 98 ? 1.9 : 1.3;
    scutes += `M${n2(x - 1.1)} ${n2(y + 0.5)}L${n2(x - 0.2)} ${n2(y - h)}L${n2(x + 0.8)} ${n2(y + 0.5)}Z`;
  }
  out += solid(scutes);
  // The grin: a long jaw with its teeth, an eye, a nostril.
  out += lines(curve([pt(178, 42.6), pt(168, 42.8), pt(160, 42.6), pt(156.2, 41)]), 0.5, PAPER);
  let teeth = '';
  for (let x = 158.6; x < 176; x += 1.75) teeth += `M${n2(x)} 43l0.45 1.5l0.45 -1.5Z`;
  for (let x = 159.4; x < 175; x += 2) teeth += `M${n2(x)} 42.4l0.45 -1.4l0.45 1.4Z`;
  out += `<path d="${teeth}" fill="${PAPER}"/>`;
  out += `<circle cx="160.6" cy="37.2" r="1.3" fill="${PAPER}"/><path d="M160.6 36.2v2" stroke="${LAC}" stroke-width="0.6"/>`;
  out += `<circle cx="176.4" cy="41.2" r="0.5" fill="${PAPER}"/>`;
  out += `<path d="${leg(pt(148, 50.4), pt(150.4, 53.6), pt(152.6, 56.2), 2.7) + leg(pt(110, 51), pt(108.4, 54.2), pt(105.8, 56.8), 2.7)}" fill="${LAC}" stroke="${PAPER}" stroke-width="0.35" paint-order="stroke"/>`;
  return out;
}

/* ───────────── the puffer ───────────── */

interface Limbs { back: string; front: string }

function puffer(r: Rand): Limbs {
  let back = '';
  // The far arm, mostly hidden: only its fist shows, on the far handle.
  back += solid(pen([pt(68.6, 139), pt(66.6, 151.4), pt(70.2, 152.4)], 6, { profile: (t) => 1 - t * 0.2, min: 0.7, r }));
  back += `<path d="${pen([pt(69.6, 152.6), pt(75.6, 151.8), FAR_GRIP], 4.6, { profile: (t) => 1 - t * 0.15, min: 0.8, r })}" fill="${PAPER}" stroke="${LAC}" stroke-width="0.55"/>`;
  back += `<ellipse cx="${n2(FAR_GRIP.x + 0.4)}" cy="${n2(FAR_GRIP.y)}" rx="2.6" ry="2.3" fill="${PAPER}" stroke="${LAC}" stroke-width="0.55"/>`;

  // Legs: the back one straight and driving, its heel up off the floor; the front one bent.
  let legs = '';
  legs += pen([pt(55, 168), pt(44.6, 186), pt(34.4, 202.2)], 8.6, { profile: (t) => 1 - t * 0.52, min: 0.5, r });
  legs += pen([pt(30.2, 202.2), pt(35.6, 204.6), pt(41.6, 207.6)], 3.8, { profile: (t) => 1 - t * 0.55, min: 0.35, r });
  legs += pen([pt(62, 172), pt(73.2, 186.4), pt(71.6, 204.2)], 8.8, { profile: (t) => 1 - t * 0.52, min: 0.5, r });
  legs += pen([pt(68.4, 205.6), pt(75, 206.6), pt(82, 207.8)], 3.8, { profile: (t) => 1 - t * 0.55, min: 0.35, r });
  back += solid(legs);
  back += lines(curve([pt(42.4, 191), pt(38.6, 197.2), pt(36, 201.2)]) + curve([pt(75.4, 191.4), pt(74.8, 197.8), pt(73.8, 203.4)]), 0.45, PAPER, ' opacity="0.8"');

  // The body: a barrel in a dark jerkin, leaning hard into the work.
  const torso = [pt(72, 133.4), pt(64.4, 137.4), pt(56.8, 146.6), pt(52, 157.6), pt(50.6, 167.6), pt(53.4, 175.4), pt(61.8, 178.2), pt(71.4, 175.6), pt(80.2, 167.2), pt(83.6, 157.8), pt(82.4, 147.4), pt(79.6, 140.4), pt(77, 135.6)];
  back += solid(blob(torso));

  // The leather apron, hanging plumb from the belly as the body leans out over it, the front knee
  // pushing at it.
  const apron = [pt(78.4, 138.8), pt(82.6, 143.2), pt(85, 152.4), pt(85.6, 162.4), pt(86.2, 174.4), pt(86.8, 186), pt(86.4, 195.6), pt(78, 197), pt(67.6, 196.2), pt(64.8, 186), pt(63.2, 175.4), pt(63.4, 165.4), pt(66.6, 153.2), pt(72.4, 143.2)];
  back += pale(apron);
  back += shade(apron, 93, 0.86, (x, y) => {
    const knee = Math.hypot((x - 76) * 0.8, y - 186) < 4.6 ? -0.2 : 0;
    const crease = Math.abs(y - 167.4 - (x - 70) * 0.05) < 1.3 ? 0.16 : 0;
    return 0.5 + 0.34 * (1 - smooth(64, 86, x)) + crease + knee;
  }, r, { step: 0.9 });
  back += lines(curve([pt(64, 169), pt(74, 167.6), pt(85.4, 169.4)]) + curve([pt(70.4, 195.6), pt(72.8, 191), pt(76.4, 188.6)]), 0.34);
  back += `<path d="${blob(apron)}" fill="none" stroke="${LAC}" stroke-width="0.85" stroke-linejoin="round"/>`;
  back += lines(curve([pt(84.2, 151), pt(84.8, 162), pt(85.4, 175), pt(86, 191)]) + curve([pt(78.8, 183.4), pt(80.4, 182.6), pt(82, 183.2)]), 0.55, PAPER, ' opacity="0.9"');
  // Its strings, tied in a bow at the small of the back; the strap round the neck.
  back += lines(`M63.4 165.8L51.2 164.6`, 0.55, PAPER, ' opacity="0.8"');
  back += solid(pen([pt(51, 164.4), pt(47.2, 161.4), pt(46.2, 164.8), pt(51, 164.8)], 0.85, { profile: EVEN, min: 0.7, r }) + pen([pt(51, 165), pt(47, 168), pt(47.8, 165)], 0.85, { profile: EVEN, min: 0.7, r }) + pen([pt(50.4, 165.2), pt(48.6, 172)], 0.75, { profile: TAPER, min: 0.3, r }) + pen([pt(50.8, 165.2), pt(51.2, 173)], 0.75, { profile: TAPER, min: 0.3, r }));
  back += lines(`M78.4 139L73.2 134.4`, 0.6, PAPER, ' opacity="0.8"');

  // The head: bald, the cheeks blown out like a bladder, the eyes screwed shut, the brow knotted,
  // sweat flying off it.
  const face = [pt(75.2, 128.6), pt(76.6, 123.4), pt(80.6, 121.2), pt(84.8, 122.4), pt(86.4, 124.8), pt(86.6, 125.8), pt(89.4, 127.4), pt(87.2, 128.4), pt(88.6, 129.4), pt(90, 130.5), pt(88.7, 131.7), pt(87.2, 134.2), pt(83.4, 136.4), pt(80, 137.2), pt(76.2, 134)];
  back += `<path d="${poly(spline([...face, face[0]], 3), true)}" fill="${PAPER}" stroke="${LAC}" stroke-width="0.62" stroke-linejoin="round"/>`;
  back += lines(arc(84.3, 130.8, 3.1, 3, 70, 330), 0.5);
  back += lines(arc(84.3, 130.8, 2.2, 2.1, 100, 160), 0.3);
  back += lines(curve([pt(83, 125.6), pt(84.3, 126.2), pt(85.6, 125.7)]) + `M82.7 125.1l-0.8 -0.6M82.7 126.1l-0.8 0.5`, 0.45);
  back += solid(pen([pt(82.4, 123.8), pt(84.2, 123.9), pt(86, 124.9)], 0.9, { profile: SWELL, min: 0.35, r }));
  back += lines(curve([pt(79.8, 127.4), pt(78.6, 129.2), pt(79.8, 131.2)]), 0.45);
  back += `<circle cx="89.2" cy="130.5" r="0.5" fill="${LAC}"/>`;
  back += solid(blob([pt(80.2, 125.4), pt(77.8, 124.6), pt(75.6, 127), pt(75.2, 130.6), pt(76.6, 134), pt(78.2, 133.4), pt(77.2, 130.4), pt(77.6, 127.4), pt(79.6, 126.6)]));
  back += lines(curve([pt(77.8, 123.6), pt(80, 122.4), pt(83, 122.2)]) + curve([pt(78.6, 124.2), pt(81, 123.2), pt(83.4, 123.2)]), 0.3);
  for (const [sx, sy, a] of [[88.6, 119.6, -40], [91.4, 122.6, -10], [86.4, 117.8, -70]] as const) {
    back += `<path d="M0 -1.3Q0.9 0 0 0.9Q-0.9 0 0 -1.3Z" transform="translate(${sx} ${sy}) rotate(${a})" fill="${PAPER}" stroke="${LAC}" stroke-width="0.35"/>`;
  }

  // The near arm, last: a dark sleeve rolled to the elbow, a bare forearm, a fist on the handle.
  let front = '';
  front += `<path d="${pen([pt(72.6, 140.2), pt(71.2, 148.6), pt(71.4, 155)], 6.6, { profile: (t) => 1 - t * 0.2, min: 0.75, r })}" fill="${LAC}" stroke="${PAPER}" stroke-width="0.4" paint-order="stroke"/>`;
  front += `<path d="${pen([pt(71.4, 155.8), pt(76.8, 156.2), NEAR_GRIP], 5.2, { profile: (t) => 1 - t * 0.18, min: 0.8, r })}" fill="${PAPER}" stroke="${LAC}" stroke-width="0.6"/>`;
  front += lines(`M74 154.8l0.5 -0.6M76.2 155l0.5 -0.6M78.2 155.2l0.4 -0.6`, 0.25);
  front += solid(pen([pt(69.2, 152.2), pt(73.6, 157.2)], 2.4, { profile: EVEN, straight: true, r }));
  front += `<ellipse cx="${n2(NEAR_GRIP.x + 0.8)}" cy="${n2(NEAR_GRIP.y + 0.2)}" rx="2.9" ry="2.5" fill="${PAPER}" stroke="${LAC}" stroke-width="0.6"/>`;
  front += lines(`M${n2(NEAR_GRIP.x + 1.6)} ${n2(NEAR_GRIP.y - 1.6)}q0.9 1.4 0.2 3.2`, 0.35);
  return { back, front };
}

/* ───────────── the bellows ───────────── */

/** The great bellows: two boards, a pleated hide between them, a brass nozzle, and a face painted on. */
function bellows(r: Rand): { far: string; near: string } {
  const board = [at(-0.035, 4), at(0.02, 8.6), at(0.12, 12), at(0.25, 12.6), at(0.38, 11), at(0.5, 7.8), at(0.6, 4.8), at(0.68, 3.3), at(0.68, -3.3), at(0.6, -4.8), at(0.5, -7.8), at(0.38, -11), at(0.25, -12.6), at(0.12, -12), at(0.02, -8.6), at(-0.035, -4), at(-0.05, 0)];
  const shift = (p: Pt) => pt(p.x + FAR.x, p.y + FAR.y);
  const handle = (dx: number, dy: number) => [at(-0.04, 2.4), at(-0.2, 1.9), at(-0.34, 2.4), at(-0.385, 0), at(-0.34, -2.4), at(-0.2, -1.9), at(-0.04, -2.4)].map((p) => pt(p.x + dx, p.y + dy));
  let far = '';
  const fh = handle(FAR.x, FAR.y);
  far += pale(fh) + shade(fh, B_ANGLE, 0.62, () => 0.6, r) + `<path d="${blob(fh)}" fill="none" stroke="${LAC}" stroke-width="0.6"/>`;
  let near = '';
  // The hide between the boards: dark, pleated, seen along the top edge.
  const upper = spline(board.slice(1, 8), 2);
  const hide = [...upper, ...upper.slice().reverse().map(shift)];
  near += solid(poly(hide, true));
  // Its folds, in and out from one board to the other.
  near += lines(poly(upper.map((p, i) => (i % 2 ? shift(p) : p))), 0.4, PAPER, ' opacity="0.8"');
  near += solid(pen(board.slice(1, 8).map(shift), 0.6, { profile: EVEN, min: 0.6, steps: 3, r }));
  // The near board: wood, its grain along it, darker toward the lower edge; a painted roundel on it.
  const C = at(0.25, -0.4);
  const Fc = (a: number, b: number) => pt(C.x + BU.x * a + BN.x * b, C.y + BU.y * a + BN.y * b);
  const roundel = inEllipse(C.x, C.y, 9.4, 9.4);
  near += pale(board);
  const inBoard = inPoly(spline([...board, board[0]], 3));
  near += toneLines(boxOf(board), B_ANGLE, 0.92, (x, y) => {
    if (!inBoard(x, y) || roundel(x, y)) return 0;
    const w = (x - BA.x) * BN.x + (y - BA.y) * BN.y;
    return 0.34 + 0.34 * (1 - smooth(-12, 9, w));
  }, { r, step: 0.85 });
  near += `<circle cx="${n2(C.x)}" cy="${n2(C.y)}" r="9" fill="none" stroke="${LAC}" stroke-width="0.7"/>`;
  // The painted face: a wind's head in profile, looking down the nozzle, its cheek blown out round,
  // its lips pursed, its hair streaming back. It is doing what the puffer is doing.
  const Q = (a: number, b: number) => Fc(a - 1.1, b - 0.2);
  const head = [Q(-5.4, 0.6), Q(-4.6, 4.4), Q(-1.6, 6.4), Q(2, 6.4), Q(4.4, 4.6), Q(5.3, 2.8), Q(7.4, 1.3), Q(5.8, 0.4), Q(7, -0.6), Q(8, -1.5), Q(6.9, -2.4), Q(5.8, -3.9), Q(3, -5.8), Q(-0.6, -6), Q(-3.6, -4.4)];
  let hair = '';
  for (let i = 0; i < 6; i++) {
    const b0 = 5.6 - i * 2;
    const from = Q(-3.6 + Math.abs(b0) * -0.1, b0);
    const mid = Q(-6.4, b0 + 0.8);
    const to = Q(-8.6 - (i % 2) * 0.8, b0 - 0.6);
    hair += pen([from, mid, to], 1.1, { profile: TAPER, min: 0.1, r });
  }
  near += solid(hair);
  near += pale(head, 0.55);
  const cheek = Q(2.6, -1.8);
  near += lines(arc(cheek.x, cheek.y, 3.5, 3.5, 70 + B_ANGLE, 330 + B_ANGLE) + arc(cheek.x, cheek.y, 2.5, 2.5, 95 + B_ANGLE, 160 + B_ANGLE), 0.5);
  near += lines(curve([Q(1.8, 2.7), Q(2.9, 2.2), Q(4, 2.6)]) + curve([Q(-0.4, 1.8), Q(-1.8, 0.5), Q(-0.6, -0.8)]), 0.45);
  near += solid(pen([Q(1.2, 3.7), Q(2.8, 4), Q(4.6, 3.2)], 0.9, { profile: SWELL, min: 0.35, r }));
  const lips = Q(8.1, -1.5);
  near += `<circle cx="${n2(lips.x)}" cy="${n2(lips.y)}" r="0.85" fill="${PAPER}" stroke="${LAC}" stroke-width="0.6"/>`;
  // Its breath, down the nozzle, out of the picture it is painted in.
  let breath = '';
  for (const k of [-1, 0, 1]) breath += curve([Q(9.4, -1.5 + k * 0.5), Q(11.8, -1.4 + k * 1), Q(14.2, -1.8 + k * 1.3)]);
  near += lines(breath, 0.3);
  // The nozzle: brass, ringed, into the furnace.
  const nozzle = [at(0.66, 3.3), at(1, 1.15), at(1, -1.15), at(0.66, -3.3)];
  near += paleStraight(nozzle) + toneLines(boxOf(nozzle), B_ANGLE, 0.56, (x, y) => {
    if (!inPoly(nozzle)(x, y)) return 0;
    const w = (x - BA.x) * BN.x + (y - BA.y) * BN.y;
    return 0.2 + 0.6 * (1 - smooth(-2.6, 2.4, w));
  }, { r, step: 0.5 });
  near += `<path d="${poly(nozzle, true)}" fill="none" stroke="${LAC}" stroke-width="0.6"/>`;
  near += solid(pen([at(0.7, 3.8), at(0.7, -3.8)], 1.2, { profile: EVEN, straight: true, r }) + pen([at(0.86, 2.5), at(0.86, -2.5)], 0.75, { profile: EVEN, straight: true, r }));
  near += solid(pen([...board, board[0]], 0.8, { profile: EVEN, min: 0.75, steps: 3, r }));
  // The near handle, with the hole every bellows has.
  const nh = handle(0, 0);
  near += pale(nh) + shade(nh, B_ANGLE, 0.62, () => 0.38, r) + `<path d="${blob(nh)}" fill="none" stroke="${LAC}" stroke-width="0.65"/>`;
  const hole = at(-0.31, 0);
  near += `<ellipse cx="${n2(hole.x)}" cy="${n2(hole.y)}" rx="1.1" ry="0.8" fill="${LAC}"/>`;
  return { far, near };
}

/* ───────────── the furnace ───────────── */

function furnace(r: Rand): string {
  let out = '';
  const inTop = inEllipse(F.cx, F.top, F.rx, F.ry);
  const inside = inPoly(FURNACE);
  out += `<path d="${poly(FURNACE, true)}" fill="${PAPER}"/>`;
  // The drum, shaded round: dark at both flanks and down toward the floor, lit where the fire spills
  // over the rim.
  out += toneLines(boxOf(FURNACE), 90, 1.2, (x, y) => {
    if (!inside(x, y) || inTop(x, y)) return 0;
    const c = Math.max(-1, Math.min(1, (x - F.cx) / F.rx));
    let v = 0.2 + 0.44 * smooth(0.3, 1, Math.abs(c)) + (c > 0 ? 0.12 * smooth(0, 0.6, c) : 0);
    v += 0.24 * smooth(F.top + 14, F.base + 4, y) - 0.2 * (1 - smooth(F.top + 4, F.top + 17, y));
    return v;
  }, { r, step: 1, wave: 0.08 });
  // Brick by brick: courses round the drum, joints staggered, here and there a burnt brick.
  const BRICK = 21;
  const ys: number[] = [];
  for (let y = F.top + 5.4; y < F.base - 4; y += 3.3) ys.push(y);
  let courses = '';
  let joints = '';
  let burnt = '';
  ys.forEach((y, i) => {
    courses += arc(F.cx, y + jit(r) * 0.15, F.rx, F.ry, 2, 178);
    const next = ys[i + 1] ?? F.base - 4;
    for (let k = 0; k < 9; k++) {
      const a = 12 + (k + (i % 2) * 0.5) * BRICK;
      if (a > 172) continue;
      const rad = (a * Math.PI) / 180;
      const x = F.cx + Math.cos(rad) * F.rx;
      const dy = Math.sin(rad) * F.ry;
      joints += `M${n2(x)} ${n2(y + dy + 0.35)}V${n2(next + dy - 0.35)}`;
      if (r() < 0.13 && a + BRICK < 172) {
        for (let q = 0.2; q < 0.9; q += 0.2) {
          const ab = ((a + BRICK * q) * Math.PI) / 180;
          const bx = F.cx + Math.cos(ab) * F.rx;
          const by = Math.sin(ab) * F.ry;
          burnt += `M${n2(bx)} ${n2(y + by + 0.6)}V${n2(next + by - 0.6)}`;
        }
      }
    }
  });
  out += lines(courses, 0.36) + lines(joints, 0.3) + lines(burnt, 0.45);
  // A plinth at the foot and a corbelled course at the top, each a little proud of the drum.
  for (const [y, h, grow, tone] of [[F.base - 4, 4.2, 1.4, 0.7], [F.top + 0.2, 4.6, 1.1, 0.42]] as const) {
    const band = [...arcPts(F.cx, y, F.rx + grow, F.ry + 0.3, 180, 0, 10), ...arcPts(F.cx, y + h, F.rx + grow, F.ry + 0.3, 0, 180, 10)];
    out += `<path d="${poly(band, true)}" fill="${PAPER}"/>`;
    out += toneLines(boxOf(band), 90, 1, (x, yy) => {
      if (!inPoly(band)(x, yy)) return 0;
      const c = Math.abs((x - F.cx) / (F.rx + grow));
      return tone + 0.3 * smooth(0.4, 1, c);
    }, { r, step: 1 });
    out += lines(arc(F.cx, y + h, F.rx + grow, F.ry + 0.3, 0, 180), 0.8);
    let bj = '';
    for (let a = 20; a < 170; a += 26) bj += `M${n2(F.cx + Math.cos((a * Math.PI) / 180) * (F.rx + grow))} ${n2(y + Math.sin((a * Math.PI) / 180) * (F.ry + 0.3) + 0.4)}v${n2(h - 0.8)}`;
    out += lines(bj, 0.3);
    out += solid(pen([pt(F.cx - F.rx - grow, y), pt(F.cx - F.rx - grow, y + h)], 0.8, { profile: EVEN, straight: true, r }) + pen([pt(F.cx + F.rx + grow, y), pt(F.cx + F.rx + grow, y + h)], 1.3, { profile: EVEN, straight: true, r }));
  }
  // The fire door: an iron plate with a slot, the fire showing through it.
  const dx = F.cx + 1.5;
  const dy0 = F.base - 25;
  const door = [pt(dx - 7.6, dy0 + 17.6), pt(dx - 7.6, dy0 + 4), ...arcPts(dx, dy0 + 4, 7.6, 4.6, 180, 360, 8), pt(dx + 7.6, dy0 + 17.6)];
  out += `<path d="${poly(door, true)}" fill="${LAC}" stroke="${LAC}" stroke-width="2.2" stroke-linejoin="round"/>`;
  out += paleStraight([pt(dx - 4.8, dy0 + 7.8), pt(dx + 4.8, dy0 + 7.6), pt(dx + 4.8, dy0 + 9.4), pt(dx - 4.8, dy0 + 9.6)]);
  out += lines(`M${n2(dx - 2.4)} ${n2(dy0 + 7.6)}v1.9M${n2(dx)} ${n2(dy0 + 7.5)}v1.9M${n2(dx + 2.4)} ${n2(dy0 + 7.5)}v1.9`, 0.55);
  out += `<circle cx="${n2(dx)}" cy="${n2(dy0 + 13.6)}" r="1.4" fill="none" stroke="${PAPER}" stroke-width="0.45"/>`;
  out += dots(`M${n2(dx - 6)} ${n2(dy0 + 5)}h0.01M${n2(dx + 6)} ${n2(dy0 + 5)}h0.01M${n2(dx - 6)} ${n2(dy0 + 16.2)}h0.01M${n2(dx + 6)} ${n2(dy0 + 16.2)}h0.01`, 0.6, PAPER);
  // Soot above the door, where the fire has licked out of it.
  out += toneLines([dx - 6, dy0 - 9, 12, 9], 90, 1.1, (x, y) => Math.max(0, 0.36 - Math.hypot((x - dx) * 0.7, y - dy0 + 1) * 0.05), { r, step: 0.8 });
  // The flanks cut heavy, the shadow side heavier.
  out += solid(rule(pt(F.cx - F.rx, F.top + 4), pt(F.cx - F.rx, F.base - 4), 0.9, r) + rule(pt(F.cx + F.rx, F.top + 4), pt(F.cx + F.rx, F.base - 4), 1.6, r));
  out += solid(pen(arcPts(F.cx, F.base + 0.2, F.rx + 1.4, F.ry + 0.3, 0, 180, 9), 1.4, { profile: EVEN, min: 0.5, steps: 3, r }));
  // The top: a sooted rim of brick round a bed of coals, the crucible standing in them.
  const inner = { rx: F.rx - 4.2, ry: F.ry - 1.5 };
  const ring = (x: number, y: number) => inEllipse(F.cx, F.top, F.rx + 1.1, F.ry + 0.3)(x, y) && !inEllipse(F.cx, F.top + 0.3, inner.rx, inner.ry)(x, y);
  out += toneLines([F.cx - F.rx - 1.2, F.top - F.ry - 0.4, F.rx * 2 + 2.4, F.ry * 2 + 0.8], 0, 0.62, (x, y) => (ring(x, y) ? 0.36 + 0.42 * (1 - smooth(F.top - F.ry, F.top + F.ry, y)) : 0), { r, step: 0.7 });
  out += lines(arc(F.cx, F.top + 0.3, inner.rx, inner.ry, 0, 180) + arc(F.cx, F.top + 0.3, inner.rx, inner.ry, 180, 360), 0.65);
  // Coals: black lumps packed tight in the glow, the fire showing only in the cracks between them.
  let coals = '';
  for (let gy = -2; gy <= 2; gy++) {
    for (let gx = -7; gx <= 7; gx++) {
      const cx = F.cx + gx * 2.3 + (gy % 2) * 1.15 + jit(r) * 0.4;
      const cy = F.top + 0.3 + gy * 1.2 + jit(r) * 0.2;
      if (((cx - F.cx) / (inner.rx - 0.8)) ** 2 + ((cy - F.top - 0.3) / (inner.ry - 0.4)) ** 2 > 1) continue;
      if (Math.abs(cx - F.cx) < 7.6 && cy < F.top + 2.6) continue;
      const w = 1.2 + r() * 0.3;
      const h = 0.62 + r() * 0.14;
      coals += `M${n1(cx - w)} ${n1(cy + jit(r) * 0.2)}l${n1(w * 0.5)} ${n1(-h)}l${n1(w * (0.9 + jit(r) * 0.2))} ${n1(-0.1 + jit(r) * 0.15)}l${n1(w * 0.6)} ${n1(h * 0.9)}l${n1(-w * 0.7)} ${n1(h * 0.9)}z`;
    }
  }
  out += solid(coals);
  out += `<path d="${arc(F.cx, F.top, F.rx + 1.1, F.ry + 0.3, 0, 180)}${arc(F.cx, F.top, F.rx + 1.1, F.ry + 0.3, 180, 360)}" fill="none" stroke="${LAC}" stroke-width="0.9"/>`;
  // Where the nozzle goes in: a socket in the flank.
  out += `<ellipse cx="${n2(F.cx - F.rx + 1)}" cy="${n2(BB.y)}" rx="1.8" ry="3.5" fill="${LAC}"/>`;
  return out;
}

/** The crucible: glowing, and full of stones that have not changed in the least. */
function crucible(r: Rand): string {
  let out = '';
  const w1 = 10.6;
  const w0 = 6.6;
  const base = F.top + 1.2;
  const body = [pt(MOUTH.x - w1, MOUTH.y), pt(MOUTH.x - w1 + 1.6, MOUTH.y + 8), pt(MOUTH.x - w0, base), pt(MOUTH.x + w0, base), pt(MOUTH.x + w1 - 1.6, MOUTH.y + 8), pt(MOUTH.x + w1, MOUTH.y)];
  out += shade(body, 90, 0.95, (x) => 0.08 + 0.34 * smooth(MOUTH.x + 2, MOUTH.x + w1, x), r, { step: 0.8 });
  out += solid(pen(body, 1, { profile: EVEN, min: 0.6, r }));
  out += lines(arc(MOUTH.x, MOUTH.y, w1, 2.7, 180, 360), 0.5);
  // The pebbles, heaped above the rim, every one as it came out of the ground: round, flat, chipped,
  // speckled, banded, one nearly black. The colorist went round them.
  const heap: [number, number, number, number, number, number, PebbleKind][] = [
    [-0.4, -7, 2.6, 1.9, 6, 0.2, 'plain'],
    [-4.8, -3.9, 3.2, 1.9, 7, 0.12, 'speckled'],
    [2.0, -4.2, 3.4, 2.3, 5, 0.22, 'dark'],
    [6.6, -2.4, 2.2, 1.6, 6, 0.15, 'plain'],
    [-7.6, -0.4, 2.8, 1.6, 6, 0.18, 'plain'],
    [-1.8, -0.4, 3.6, 2.1, 8, 0.08, 'banded'],
    [4.6, 0.2, 2.8, 1.9, 5, 0.2, 'speckled'],
    [8.5, 0.6, 2, 1.4, 6, 0.12, 'dark'],
  ];
  out += pebbles(heap.map(([dx, dy, rx, ry, n, wob, kind]) => ({ x: MOUTH.x + dx, y: MOUTH.y + dy, rx, ry, n, wob, kind })), r);
  // The front lip, over the lowest stones.
  out += solid(pen(arcPts(MOUTH.x, MOUTH.y, w1, 2.7, 6, 174, 8), 1.15, { profile: EVEN, min: 0.5, steps: 3, r }));
  return out;
}

/* ───────────── the floor ───────────── */

function coin(x: number, y: number, k: number, r: Rand): string {
  const rx = 2.6 * k;
  const ry = 1.05 * k;
  let out = `<ellipse cx="${n2(x - 0.6)}" cy="${n2(y + 0.45)}" rx="${n2(rx)}" ry="${n2(ry)}" fill="${LAC}" opacity="0.6"/>`;
  out += `<ellipse cx="${n2(x)}" cy="${n2(y)}" rx="${n2(rx)}" ry="${n2(ry)}" fill="${PAPER}" stroke="${LAC}" stroke-width="0.48"/>`;
  out += lines(arc(x, y, rx * 0.66, ry * 0.6, 200 + jit(r) * 10, 340), 0.24);
  return out;
}

/** The purse, where the puffer's heel left it: a leather bag, its tie slipped, its mouth gaping. */
function purse(r: Rand): string {
  const bag = [pt(20.8, 201.6), pt(18.6, 203.4), pt(16.6, 206.8), pt(16.4, 210.6), pt(18.4, 213.2), pt(22.8, 214), pt(27, 213.2), pt(29, 210.4), pt(28.4, 206.4), pt(26.4, 203.2), pt(24.8, 201.6)];
  // Its ruffle flopped open above the tie, the money showing in the mouth.
  const M = pt(22.8, 199.8);
  const ruffle: Pt[] = [];
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const k = i % 2 ? 1.1 : 0.92;
    ruffle.push(pt(M.x + Math.cos(a) * 4.3 * k, M.y + Math.sin(a) * 1.9 * k));
  }
  let out = '';
  out += pale(bag) + shade(bag, 75, 0.62, (x, y) => 0.2 + 0.42 * (1 - smooth(17, 27.4, x)) + 0.2 * smooth(206, 214, y), r);
  // Its creases, all drawn up to the neck.
  out += lines(curve([pt(21.4, 202.4), pt(19.2, 206), pt(19.2, 211.8)]) + curve([pt(23, 202.6), pt(22.4, 207), pt(23.2, 212.6)]) + curve([pt(24.4, 202.4), pt(26.4, 205.6), pt(26.6, 210.8)]), 0.36);
  out += `<path d="${blob1(bag)}" fill="none" stroke="${LAC}" stroke-width="0.8"/>`;
  out += `<path d="${blob1(ruffle)}" fill="${PAPER}" stroke="${LAC}" stroke-width="0.6"/>`;
  out += lines(`M19.8 200.8l0.5 0.9M22.2 201.4l0.2 0.6M25.4 201l-0.4 0.8`, 0.3);
  out += `<ellipse cx="${M.x + 0.2}" cy="${M.y - 0.1}" rx="2.7" ry="0.95" fill="${LAC}"/>`;
  out += lines(`M21.4 199.8a1.5 0.5 0 0 1 3 0`, 0.5, PAPER);
  // The tie, slipped, one end hanging.
  out += lines(`M20.4 201.5q2.5 1.1 4.9 -0.1`, 0.8);
  out += solid(pen([pt(25.2, 201.5), pt(27.4, 203.2), pt(28, 205.8)], 0.6, { profile: TAPER, min: 0.25, r }));
  return out;
}

/**
 * Every coordinate cut to a tenth of a unit, a tenth being past anything the burin shows at any size the
 * plate is printed. The dots (`h0.01`) are left as they are.
 */
const tenth = (svg: string) => svg.replace(/ d="[^"]*"/g, (m) => m.replace(/-?\d*\.\d\d+/g, (s) => (Math.abs(+s) < 0.1 ? s : n1(+s))));

export const plate: PlateDef | null = {
  accent: 'gilt',
  note: { x: IMG.x + 2, y: IMG_B + 14, rotate: -1 },
  draw(r: Rand, accent: string) {
    let out = '';

    // ── The glow, laid first, under the ink: washes of gilt about the crucible, each a shape of its own.
    out += `<path d="${blob(lumpy(MOUTH.x, MOUTH.y + 3, 30, 24, r, 11, 0.05))}" fill="${accent}" opacity="0.15"/>`;
    out += `<path d="${blob(lumpy(MOUTH.x, MOUTH.y + 3, 19.5, 14.5, r, 9, 0.05))}" fill="${accent}" opacity="0.2"/>`;
    out += `<ellipse cx="${F.cx}" cy="${F.top + 0.4}" rx="${F.rx - 4.2}" ry="${F.ry - 1.3}" fill="${accent}" opacity="0.42"/>`;
    out += `<path d="${blob([pt(MOUTH.x - 11, MOUTH.y - 0.6), pt(MOUTH.x - 8.8, MOUTH.y + 8.4), pt(MOUTH.x - 6.8, F.top + 1.6), pt(MOUTH.x + 6.8, F.top + 1.6), pt(MOUTH.x + 9, MOUTH.y + 8.2), pt(MOUTH.x + 11.2, MOUTH.y - 0.8)])}" fill="${accent}" opacity="0.62"/>`;

    // ── The wall: upright lines, bare about the fire and darkening away from it into the night.
    const inFurn = inPoly(FURNACE);
    const shelfY = CASE.s1;
    const jarShadow = (x: number, y: number) => JARS.some((j) => y < shelfY && y > shelfY - j.h * 0.9 && x < j.x - j.w / 2 && x > j.x - j.w / 2 - 3.6);
    const behindCroc = inPoly([...CROC_TOP.slice(2, 15).map((p) => pt(p.x, p.y + 2.5)), ...CROC_BOT.slice(1, 11).map((p) => pt(p.x, p.y - 2.5))]);
    const behindPuffer = inPoly([pt(76, 124), pt(84, 124), pt(83, 150), pt(84, 196), pt(64, 196), pt(58, 176), pt(53, 168), pt(55, 148), pt(63, 138)]);
    const wallTone = (x: number, y: number) => {
      if (y > WALL_FOOT + 0.4 || inFurn(x, y) || behindCroc(x, y) || behindPuffer(x, y)) return 0;
      const d = Math.hypot((x - MOUTH.x) * 0.9, (y - MOUTH.y) * 0.85);
      if (x > CASE.x0 && x < CASE.x1 && y > CASE.top && y < CASE.s2) {
        let v = 0.52 + 0.14 * (1 - smooth(CASE.x0, CASE.x1, x));
        v += 0.2 * (1 - smooth(CASE.top + 1, CASE.top + 8, y)) + 0.2 * (1 - smooth(CASE.s1 + 2, CASE.s1 + 8, y));
        if (jarShadow(x, y)) v += 0.22;
        return v;
      }
      let v = 0.2 + 0.46 * smooth(14, 105, d) + 0.12 * (1 - smooth(IMG.y + 8, IMG.y + 34, y));
      if (x > 178 && y > 112 && y < 143) v += 0.16; // the alembic's shadow
      if (x > 152 && y > 148) v = Math.max(v, 0.64); // under the bench
      return v * smooth(9, 25, d);
    };
    out += toneLines([IMG.x - 1, IMG.y - 1, IMG.w + 2, WALL_FOOT - IMG.y + 2], 90, 1.62, wallTone, { r: sub(r), wave: 0.12, step: 1 });

    // ── The beam, and the crocodile on its cords.
    out += toneRows(rowsBetween(IMG.y - 0.6, 26, 0.95, 0.95), IMG.x - 1, IMG_R + 1, (x) => 0.6 + 0.2 * (1 - smooth(IMG.x, 100, x)), { r: sub(r), step: 1.4 });
    out += solid(rule(pt(IMG.x - 1, 26.6), pt(IMG_R + 1, 26.6), 1.3, r));
    out += crocodile(sub(r));

    // ── The case of shelves on the left wall.
    let caseInk = '';
    caseInk += rule(pt(CASE.x0, CASE.top), pt(CASE.x0, CASE.s2 + 2), 2.4, r);
    caseInk += rule(pt(CASE.x1, CASE.top), pt(CASE.x1, CASE.s2 + 2), 2.4, r);
    out += solid(caseInk);
    out += lines(`M${CASE.x1 - 0.4} ${CASE.top + 1}V${CASE.s2}`, 0.4, PAPER, ' opacity="0.7"');
    for (const [y, t] of [[CASE.top, 3.2], [CASE.s1, 2.4], [CASE.s2, 2.6]] as const) {
      const plank = [pt(CASE.x0 - 1.6, y - t / 2), pt(CASE.x1 + 1.6, y - t / 2), pt(CASE.x1 + 1.6, y + t / 2), pt(CASE.x0 - 1.6, y + t / 2)];
      out += paleStraight(plank) + toneLines(boxOf(plank, 0), 0, 0.62, () => 0.46, { r: sub(r), step: 1.5 });
      out += `<path d="${poly(plank, true)}" fill="none" stroke="${LAC}" stroke-width="0.6"/>`;
    }
    out += solid(poly([pt(20, CASE.s2 + 1.3), pt(23.6, CASE.s2 + 1.3), pt(20, CASE.s2 + 8)], true) + poly([pt(56, CASE.s2 + 1.3), pt(52.4, CASE.s2 + 1.3), pt(56, CASE.s2 + 8)], true));
    out += retort(25.6, CASE.top - 1.6, 4.4, sub(r));
    for (const j of JARS) out += jar(j, CASE.s1 - 1.2, sub(r));
    out += balance(28.6, CASE.s2 - 1.3, sub(r));
    out += toad(50.6, CASE.s2 - 1.3, 7.6, sub(r));

    // ── The bench on the right, and the alembic on it.
    const benchY = 145.6;
    out += paleStraight([pt(150, benchY - 2.6), pt(IMG_R + 2, benchY - 2.6), pt(IMG_R + 2, benchY), pt(150, benchY)]) + lines(`M151 ${benchY - 1.3}H${IMG_R + 2}`, 0.25);
    const benchFront = [pt(150, benchY), pt(IMG_R + 2, benchY), pt(IMG_R + 2, benchY + 3.4), pt(150, benchY + 3.4)];
    out += paleStraight(benchFront) + toneLines(boxOf(benchFront, 0), 0, 0.7, () => 0.62, { r: sub(r), step: 1.5 });
    out += solid(rule(pt(150, benchY - 2.6), pt(IMG_R + 2, benchY - 2.6), 0.6, r) + rule(pt(150, benchY + 3.4), pt(IMG_R + 2, benchY + 3.4), 0.9, r));
    out += solid(rule(pt(181, benchY + 3.4), pt(181, 177), 2.4, r) + rule(pt(167, benchY + 3.4), pt(167, 172), 2.2, r));
    out += alembic(167.6, benchY - 1.6, sub(r));

    // ── The floor: flags in perspective, dark at the near edge, lit in front of the fire door, and the
    // puffer's shadow thrown long to the left by the light from its slot.
    const shadow = inPoly([pt(82, 208.6), pt(67, 205.4), pt(42, 203.6), pt(IMG.x - 2, 201.4), pt(IMG.x - 2, 214), pt(40, 210.8), pt(68, 210.2)]);
    const floorTone = (x: number, y: number) => {
      if (inFurn(x, y)) return 0;
      let v = 0.16 + 0.26 * smooth(WALL_FOOT + 6, IMG_B, y);
      const pool = Math.hypot((x - F.cx) * 0.6, (y - (F.base + 10)) * 1.5);
      v -= 0.14 * (1 - smooth(8, 42, pool));
      if (shadow(x, y)) v = Math.max(v, 0.72 * (0.5 + 0.5 * smooth(IMG.x, 70, x)));
      if (x > 152 && y < 179) v = Math.max(v, 0.55);
      return v;
    };
    out += toneRows(rowsBetween(WALL_FOOT + 0.8, IMG_B + 1, 1.05, 2.3, sub(r)), IMG.x - 1, IMG_R + 1, floorTone, { r: sub(r), step: 1.1 });
    const levels = [WALL_FOOT, 170.6, 176, 183, 191.6, 202.4, 215.6, IMG_B + 8];
    let flags = '';
    for (let i = 0; i < levels.length - 1; i++) {
      const y0 = levels[i];
      const y1 = levels[i + 1];
      if (i > 0) flags += curve([pt(IMG.x - 1, y0 + jit(r) * 0.3), pt(70, y0 + jit(r) * 0.4), pt(130, y0 + jit(r) * 0.4), pt(IMG_R + 1, y0 + jit(r) * 0.3)]);
      for (let X = -2.6 + (i % 2) * 0.17; X < 2.6; X += 0.34) {
        const xa = VP.x + X * (y0 - VP.y);
        const xb = VP.x + X * (y1 - VP.y);
        if (Math.max(xa, xb) < IMG.x - 2 || Math.min(xa, xb) > IMG_R + 2) continue;
        if (xa > F.cx - F.rx - 2 && xa < F.cx + F.rx + 2 && y0 < F.base + 4) continue;
        flags += `M${n2(xa + jit(r) * 0.3)} ${n2(y0)}L${n2(xb + jit(r) * 0.3)} ${n2(y1)}`;
      }
    }
    out += lines(flags, 0.42);
    out += solid(rule(pt(IMG.x - 1, WALL_FOOT), pt(IMG_R + 1, WALL_FOOT), 1.1, r));
    out += lines(`M${IMG.x - 1} ${WALL_FOOT - 4}H${IMG_R + 1}`, 0.35);

    // ── The furnace, the crucible, and its stones.
    out += furnace(sub(r));
    out += crucible(sub(r));
    out += smoke(MOUTH.x + 0.6, MOUTH.y - 9.4, 30, sub(r), 0.18);

    // ── The puffer and the bellows.
    const who = puffer(sub(r));
    const blow = bellows(sub(r));
    out += blow.far + who.back;
    out += blow.near;
    out += who.front;

    // ── The purse, open behind the puffer's heel, and the money gone off across the floor. One coin is
    // still rolling.
    out += purse(sub(r));
    const fallen: [number, number][] = [[31.8, 212.6], [37.4, 213.6], [41.4, 212.2], [46.2, 215.6], [54.4, 211.6], [62, 217], [94.6, 213.6], [105.6, 210], [119, 216.4]];
    for (const [x, y] of fallen) out += coin(x, y, 0.85 + (y - 205) * 0.02, sub(r));
    let track = '';
    for (let i = 0; i < 12; i++) {
      const t = i / 11;
      track += `M${n2(124 + t * 36)} ${n2(216.4 - t * 2.6 - Math.sin(t * Math.PI * 1.5) * 0.7)}h0.01`;
    }
    out += dots(track, 0.45);
    out += `<ellipse cx="163.6" cy="211.2" rx="1.1" ry="2.7" transform="rotate(8 163.6 211.2)" fill="${PAPER}" stroke="${LAC}" stroke-width="0.55"/>`;
    out += lines(`M166.2 210q1.2 1.2 0 2.6M167.6 209.2q1.6 1.8 0 4`, 0.25);
    return tenth(out);
  },
};
