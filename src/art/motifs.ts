import { INK } from './palette';
import { jit, rand, type Pt, type Rand } from './rough';
import {
  ARRIVE, CUT, EVEN, SWELL, TAPER, arcPts, between, curve, dots, fill, inEllipse, inPoly, lines, n2, noise2, pen, poly, pt, rowsBetween,
  rungs, shell, solid, spline, stipple, toneRows,
} from './ink';

/**
 * The engraver's stock of things: skies, hills, trees, birds, buildings, candles, glass, books and
 * small people. Each draws one particular thing, seeded, in ink; a plate arranges them and adds
 * whatever only it needs. Light comes from the upper left unless a plate says otherwise, so shadow
 * falls to the lower right.
 *
 * Every function returns markup (paths in ink). They take a Rand so that two plates drawing the same
 * thing draw it differently, and the same plate draws it the same way every time.
 */

const LAC = INK.lacquer;

/* ───────────── sky and weather ───────────── */

export interface SkyOptions {
  /** Gap between lines at the top and at the bottom of the box: engraved skies pale toward the horizon. */
  gap?: [number, number];
  width?: number;
  /** Leave the sky bare wherever this says so: a cloud, a sun, a moon. */
  clear?: (x: number, y: number) => boolean;
  color?: string;
  /** Darken toward a point: lines there are drawn twice, slightly apart. */
  dark?: (x: number, y: number) => number;
}

/**
 * An engraved sky: level lines across the box, close at the top and opening toward the horizon,
 * each line broken where something must stay bare. The breaks are what make clouds.
 */
export function sky(x0: number, y0: number, x1: number, y1: number, r: Rand, opts: SkyOptions = {}): string {
  const [g0, g1] = opts.gap ?? [1.3, 3.4];
  const width = opts.width ?? 0.34;
  let d = '';
  let dd = '';
  let y = y0 + g0 * 0.5;
  while (y < y1) {
    const t = (y - y0) / (y1 - y0);
    const gap = g0 + (g1 - g0) * t ** 1.3;
    const ph = r() * 6.28;
    let run: Pt[] = [];
    let runDark: Pt[] = [];
    const flush = () => {
      if (run.length > 1) d += curve(thinRun(run));
      run = [];
    };
    const flushDark = () => {
      if (runDark.length > 1) dd += curve(thinRun(runDark));
      runDark = [];
    };
    for (let x = x0 - 1; x <= x1 + 1; x += 1.6) {
      const yy = y + Math.sin(ph + x * 0.045) * 0.35 + jit(r) * 0.06;
      if (opts.clear && opts.clear(x, yy)) { flush(); flushDark(); continue; }
      run.push({ x, y: yy });
      if (opts.dark && opts.dark(x, yy) > r() * 0.999) runDark.push({ x, y: yy + gap * 0.45 });
      else flushDark();
    }
    flush();
    flushDark();
    y += gap * (0.92 + r() * 0.16);
  }
  return lines(d, width, opts.color ?? LAC) + lines(dd, width * 0.9, opts.color ?? LAC);
}

function thinRun(pts: Pt[]): Pt[] {
  if (pts.length <= 4) return pts;
  const out = pts.filter((_, i) => i % 3 === 0);
  out.push(pts[pts.length - 1]);
  return out;
}

/** A cloud's bare shape, for `sky`'s `clear`: a heap of lumps along a base line. */
export function cloudShape(x: number, y: number, w: number, h: number, r: Rand): (px: number, py: number) => boolean {
  const lumps: [number, number, number, number][] = [];
  const count = 3 + Math.floor(r() * 3);
  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count;
    const rw = (w / count) * (0.75 + r() * 0.6);
    const rh = h * (0.45 + Math.sin(Math.PI * t) * 0.55) * (0.8 + r() * 0.3);
    lumps.push([x + w * t, y - rh * 0.4, rw, rh]);
  }
  return (px, py) => py <= y + h * 0.08 && lumps.some(([cx, cy, rx, ry]) => ((px - cx) / rx) ** 2 + ((py - cy) / ry) ** 2 < 1);
}

/** The underside of a cloud: a few heavier strokes along its base, as engravers shade one. */
export function cloudBelly(x: number, y: number, w: number, r: Rand, width = 0.4): string {
  let d = '';
  for (let k = 0; k < 3; k++) {
    const yy = y - k * 1.1;
    const a = x + w * (0.12 + r() * 0.1) + k * 2;
    const b = x + w * (0.88 - r() * 0.1) - k * 2.5;
    d += curve([pt(a, yy), pt((a + b) / 2, yy + 0.5 + jit(r) * 0.3), pt(b, yy - 0.2)]);
  }
  return lines(d, width);
}

/** A star as an engraver cuts one: a few tapered rays, the long ones up and down. */
export function star(x: number, y: number, size: number, r: Rand, rays = 4, color: string = LAC): string {
  let d = '';
  for (let i = 0; i < rays; i++) {
    const a = (i / rays) * Math.PI * 2 + (r() - 0.5) * 0.2 - Math.PI / 2;
    const len = size * (i % 2 === 0 ? 1 : 0.55) * (0.85 + r() * 0.3);
    d += pen([pt(x, y), pt(x + Math.cos(a) * len, y + Math.sin(a) * len)], size * 0.32, { profile: TAPER, min: 0.02, straight: true, r });
  }
  return solid(d, color);
}

/** A moon: `phase` 0 is new, 0.5 full, 1 new again; waxing lit on the right. */
export function moon(cx: number, cy: number, radius: number, phase: number, r: Rand, opts: { width?: number; hatch?: boolean } = {}): string {
  const w = opts.width ?? 0.6;
  const lit = Math.cos(phase * Math.PI * 2); // 1 new, -1 full
  const side = phase < 0.5 ? 1 : -1; // lit limb on the right while waxing
  const limb = arcPts(cx, cy, radius, radius, side > 0 ? -90 : 90, side > 0 ? 90 : 270, 18);
  const term = arcPts(cx, cy, Math.abs(lit) * radius, radius, side > 0 ? 90 : 270, side > 0 ? -90 : 90, 18).map((p) => ({ x: lit > 0 ? p.x : 2 * cx - p.x, y: p.y }));
  const litShape = [...limb, ...term.slice(1)];
  let out = '';
  if (opts.hatch !== false) {
    const darkSide = (x: number, y: number) => inEllipse(cx, cy, radius, radius)(x, y) && !inPoly(litShape)(x, y);
    out += lines(fill(darkSide, [cx - radius, cy - radius, radius * 2, radius * 2], 0, Math.max(0.55, radius / 9), { r, jag: 0.1 }), 0.3);
  }
  out += solid(pen(limb, w * 1.4, { profile: SWELL, r }), LAC);
  out += lines(curve(term), w * 0.5);
  return out;
}

/* ───────────── land ───────────── */

/**
 * A hill or a range: the ridge cut heavy, its face shaded with lines that follow the ridge down,
 * closer on the side away from the light. `ridge` runs left to right; `foot` is the level of its base.
 */
export function hill(ridge: readonly Pt[], foot: number, r: Rand, opts: { lines?: number; shade?: number; width?: number; fill?: string } = {}): string {
  const base = ridge.map((p) => pt(p.x, foot));
  const count = opts.lines ?? Math.max(4, Math.round((foot - Math.min(...ridge.map((p) => p.y))) / 1.6));
  const shade = opts.shade ?? 1.6;
  let out = '';
  if (opts.fill) out += solid(poly([...spline(ridge, 5), pt(ridge[ridge.length - 1].x, foot), pt(ridge[0].x, foot)], true), opts.fill);
  out += lines(between(ridge, base, count, { r, bias: 1 / shade, wobble: 0.18 }), 0.32);
  out += solid(pen(ridge, opts.width ?? 1.2, { profile: EVEN, min: 0.3, r }), LAC);
  return out;
}

/** Ground: a few long level strokes and short ones under things, darker near the viewer. */
export function ground(x0: number, x1: number, y: number, depth: number, r: Rand, opts: { rows?: number; width?: number; clear?: (x: number, y: number) => boolean } = {}): string {
  let d = '';
  const rows = opts.rows ?? Math.max(4, Math.round(depth / 2.2));
  for (let i = 0; i < rows; i++) {
    const t = i / (rows - 1 || 1);
    const yy = y + depth * t ** 0.9;
    let x = x0 + r() * 6;
    while (x < x1) {
      const len = 6 + r() * 22 * (1 - t * 0.4);
      const e = Math.min(x1, x + len);
      if (!opts.clear || (!opts.clear(x, yy) && !opts.clear(e, yy))) d += curve([pt(x, yy + jit(r) * 0.3), pt((x + e) / 2, yy + jit(r) * 0.4), pt(e, yy + jit(r) * 0.3)]);
      x = e + 1.5 + r() * 5 * (1 - t);
    }
  }
  return lines(d, opts.width ?? 0.36);
}

/** Tufts of grass: a few tapering blades from one root. */
export function tuft(x: number, y: number, size: number, r: Rand): string {
  let d = '';
  const blades = 3 + Math.floor(r() * 3);
  for (let i = 0; i < blades; i++) {
    const a = -90 + (i - (blades - 1) / 2) * (18 + r() * 10);
    const len = size * (0.6 + r() * 0.5);
    const rad = (a * Math.PI) / 180;
    const tip = pt(x + Math.cos(rad) * len, y + Math.sin(rad) * len);
    d += pen([pt(x + jit(r) * 0.4, y), pt((x + tip.x) / 2 + jit(r) * 0.3, (y + tip.y) / 2), tip], size * 0.12, { profile: TAPER, min: 0.05, r });
  }
  return solid(d);
}

/** A pebble or boulder: a lumpy outline, a shaded underside and a cast shadow to the lower right. */
export function rock(cx: number, cy: number, rx: number, ry: number, r: Rand): string {
  const pts: Pt[] = [];
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const k = 0.82 + r() * 0.3;
    pts.push(pt(cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k * (Math.sin(a) > 0 ? 0.7 : 1)));
  }
  const inside = inPoly(spline([...pts, pts[0]], 4));
  const shade = fill((x, y) => inside(x, y) && y > cy - ry * 0.1 + (x - cx) * -0.3, [cx - rx, cy - ry, rx * 2, ry * 2], 30, Math.max(0.6, ry / 5), { r, jag: 0.1 });
  const shadow = fill(inEllipse(cx + rx * 0.5, cy + ry * 0.55, rx * 0.95, ry * 0.28), [cx - rx * 0.5, cy, rx * 2, ry], 0, 0.7, { r, keep: (x, y) => !inside(x, y) });
  return lines(shade + shadow, 0.32) + solid(pen([...pts, pts[0], pts[1]], Math.max(0.5, rx / 7), { profile: EVEN, min: 0.35, r }));
}

/* ───────────── trees ───────────── */

/** A bare tree: a trunk forking into seeded branches, each thinner, the twigs hair-thin. */
export function bareTree(x: number, y: number, h: number, r: Rand, opts: { lean?: number; spread?: number; depth?: number } = {}): string {
  let d = '';
  const spread = opts.spread ?? 34;
  const depthMax = opts.depth ?? 5;
  const branch = (bx: number, by: number, angle: number, len: number, width: number, depth: number) => {
    const rad = (angle * Math.PI) / 180;
    const mid = pt(bx + Math.cos(rad) * len * 0.5 + jit(r) * len * 0.08, by + Math.sin(rad) * len * 0.5);
    const end = pt(bx + Math.cos(rad) * len, by + Math.sin(rad) * len);
    d += depth >= 3 ? pen([pt(bx, by), end], width, { profile: (t) => 1 - t * 0.55, min: 0.4, r, straight: true }) : pen([pt(bx, by), mid, end], width, { profile: (t) => 1 - t * 0.55, min: 0.4, r, steps: 3 });
    if (depth >= depthMax || len < h * 0.05) return;
    const forks = depth < 2 ? 2 : 2 + (r() < 0.35 ? 1 : 0);
    for (let i = 0; i < forks; i++) {
      const off = (i - (forks - 1) / 2) * (spread / (forks - 0.5)) + jit(r) * 10;
      branch(end.x, end.y, angle + off, len * (0.62 + r() * 0.16), width * 0.62, depth + 1);
    }
  };
  branch(x, y, -90 + (opts.lean ?? 0), h * 0.36, h * 0.055, 0);
  return solid(d);
}

/** A cypress: a tall flame of dark foliage, lit along its left edge. */
export function cypress(x: number, y: number, h: number, r: Rand, w = h * 0.16): string {
  const left: Pt[] = [];
  const right: Pt[] = [];
  const steps = 9;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const half = w * 0.5 * Math.sin(Math.PI * (0.08 + t * 0.92)) ** 0.7 * (t < 0.2 ? t / 0.2 : 1) * (0.88 + r() * 0.24);
    const yy = y - h * (1 - t) - 0.0;
    left.push(pt(x - half, yy));
    right.push(pt(x + half, yy));
  }
  const shape = [...left, ...right.reverse()];
  const inside = inPoly(shape);
  // The shadow side is solid; the lit side is hatched, and a few tufts of reserved paper break it.
  const solidSide = fill((px, py) => inside(px, py) && px > x - w * 0.12 + Math.sin(py * 0.9) * w * 0.1, [x - w, y - h, w * 2, h], 75, 0.45, { r, jag: 0.05 });
  const litSide = fill((px, py) => inside(px, py), [x - w, y - h, w * 2, h], 70, 1.0, { r });
  return lines(litSide, 0.32) + lines(solidSide, 0.55) + solid(pen([pt(x, y), pt(x, y + 1.5)], w * 0.18, { profile: EVEN }));
}

/** A round-headed tree: a scalloped crown shaded from the lower right, and a short trunk. */
export function roundTree(x: number, y: number, h: number, r: Rand): string {
  const cr = h * 0.3;
  const cx = x;
  const cy = y - h + cr;
  const pts: Pt[] = [];
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const k = 0.88 + r() * 0.18 + (i % 2) * 0.06;
    pts.push(pt(cx + Math.cos(a) * cr * k, cy + Math.sin(a) * cr * k * 0.92));
  }
  const crown = spline([...pts, pts[0]], 3);
  const inside = inPoly(crown);
  const shade = shell(cx, cy, cr, 225, 8, { r });
  const clip = `<clipPath id="§rt${Math.round(x)}${Math.round(y)}"><path d="${poly(crown, true)}"/></clipPath>`;
  const trunk = pen([pt(x, y), pt(x + jit(r) * 0.5, cy + cr * 0.6)], h * 0.06, { profile: EVEN, min: 0.7, r });
  const leaves = fill((px, py) => inside(px, py) && (px - cx) + (py - cy) > cr * 0.25, [cx - cr, cy - cr, cr * 2, cr * 2], 40, 0.55, { r });
  return solid(trunk) + clip + `<g clip-path="url(#§rt${Math.round(x)}${Math.round(y)})">${lines(shade, 0.34)}</g>` + lines(leaves, 0.3) + solid(pen([...crown], 0.7, { profile: EVEN, min: 0.4, r }));
}

/* ───────────── birds ───────────── */

/**
 * A bird in flight seen from below: a small spindle of a body and two wings that thicken toward it.
 * `angle` turns it (0 flies level; 180 is upside down, which is how a bird falls upward), `flap` 0 to 1
 * raises the wings. A thread of paper around it keeps it apart from a lined sky.
 */
export function bird(x: number, y: number, size: number, r: Rand, angle = 0, flap = 0.5): string {
  const rad = (angle * Math.PI) / 180;
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  const tr = (px: number, py: number) => pt(x + (px * c - py * s) * size, y + (px * s + py * c) * size);
  const lift = -(0.12 + flap * 0.5);
  const droop = 0.18 - flap * 0.2;
  const wingL = [tr(-1.05, lift * 0.35 + droop), tr(-0.75, lift * 0.95), tr(-0.35, lift * 0.7), tr(-0.06, 0.02)];
  const wingR = [tr(0.06, 0.02), tr(0.35, lift * 0.75), tr(0.78, lift * 0.9), tr(1.1, lift * 0.3 + droop)];
  const w = size * 0.26;
  let d = pen(wingL, w, { profile: (t) => 0.12 + t * 0.88, min: 0.1, r }) + pen(wingR, w, { profile: (t) => 1 - t * 0.88, min: 0.1, r });
  // Body, head forward (up the page when flying level and seen from below) and a forked tail.
  d += pen([tr(0, -0.22), tr(0, 0.05), tr(0, 0.32)], size * 0.22, { profile: SWELL, min: 0.3, r });
  d += pen([tr(0, 0.28), tr(-0.1, 0.5)], size * 0.09, { profile: TAPER, min: 0.2, straight: true, r }) + pen([tr(0, 0.28), tr(0.1, 0.5)], size * 0.09, { profile: TAPER, min: 0.2, straight: true, r });
  return `<path d="${d}" fill="${INK.lacquer}" stroke="${INK.bone}" stroke-width="${n2(size * 0.16)}" paint-order="stroke" stroke-linejoin="round"/>`;
}

/* ───────────── buildings ───────────── */

export interface HouseOptions {
  roof?: number;
  chimney?: boolean;
  lit?: number[];
  windows?: number;
  door?: boolean;
  shade?: 'right' | 'left' | 'none';
  smoke?: boolean;
}

/**
 * A house seen face on: walls with a shaded side, a pitched roof hatched down its slope, windows
 * dark unless lit (the lit ones stay bare paper for a wash), a chimney and its smoke.
 */
export function house(x: number, y: number, w: number, h: number, r: Rand, opts: HouseOptions = {}): string {
  const roofH = opts.roof ?? w * 0.45;
  const eave = 1 + w * 0.04;
  const wall = [pt(x, y), pt(x, y - h), pt(x + w, y - h), pt(x + w, y)];
  const roof = [pt(x - eave, y - h), pt(x + w / 2 + jit(r) * 0.6, y - h - roofH), pt(x + w + eave, y - h)];
  let thin = '';
  let mid = '';
  let ink = '';
  // Roof hatching runs down the slope on the shaded side, level on the lit.
  thin += between([roof[1], roof[2]], [pt(roof[1].x, y - h), pt(roof[2].x, y - h)], Math.max(3, Math.round(roofH / 1.1)), { r, wobble: 0.12 });
  thin += rungs([roof[1], roof[0]], [roof[1], pt(roof[0].x, y - h)], Math.max(3, Math.round(w / 3)), 0, { r, from: 0.15, to: 1 });
  if (opts.shade !== 'none') {
    const inside = inPoly(wall);
    thin += fill(inside, [x, y - h, w, h], 90, 1.05, { r, jag: 0.15, keep: (px) => (opts.shade === 'left' ? px < x + w * 0.35 : px > x + w * 0.62) });
  }
  const count = opts.windows ?? Math.max(1, Math.round(w / 9));
  const ww = Math.min(w / (count * 2.2), h * 0.22);
  const wh = ww * 1.45;
  for (let i = 0; i < count; i++) {
    const cx = x + (w * (i + 0.5)) / count;
    const wy = y - h * 0.62;
    const win = [pt(cx - ww / 2, wy), pt(cx + ww / 2, wy), pt(cx + ww / 2, wy + wh), pt(cx - ww / 2, wy + wh)];
    if (opts.lit?.includes(i)) {
      mid += poly(win, true) + `M${n2(cx)} ${n2(wy)}V${n2(wy + wh)}`;
    } else ink += poly(win, true);
  }
  if (opts.door) {
    const dw = Math.min(w * 0.18, 6);
    const dx = x + w * (count % 2 ? 0.25 : 0.5) - dw / 2;
    ink += poly([pt(dx, y), pt(dx, y - dw * 1.8), pt(dx + dw, y - dw * 1.8), pt(dx + dw, y)], true);
  }
  let out = lines(thin, 0.3) + lines(mid, 0.4) + solid(ink);
  if (opts.chimney) {
    const cx = x + w * 0.7;
    const top = y - h - roofH * 0.55 - 4;
    out += solid(poly([pt(cx, y - h - roofH * 0.25), pt(cx, top), pt(cx + 3, top), pt(cx + 3, y - h - roofH * 0.42)], true));
    if (opts.smoke) out += smoke(cx + 1.5, top - 1, 14, r);
  }
  out += solid(pen([...wall, wall[0]], 0.7, { profile: EVEN, min: 0.5, straight: true, r }));
  out += solid(pen(roof, 1.0, { profile: EVEN, min: 0.4, straight: true, r }));
  return out;
}

/** A round tower: a cylinder shaded with curved courses, a conical roof or a crenellated top. */
export function tower(x: number, y: number, w: number, h: number, r: Rand, opts: { cap?: 'cone' | 'crenel' | 'dome'; slit?: boolean; lit?: boolean } = {}): string {
  const left = [pt(x, y), pt(x, y - h)];
  const right = [pt(x + w, y), pt(x + w, y - h)];
  let out = '';
  out += lines(between(left, right, Math.round(w / 1.1), { r, bias: 0.55, span: (u) => [0, u > 0.55 ? 1 : 0] }), 0.32);
  // Courses of stone, bowed as they go round.
  out += lines(rungs([pt(x, y - h * 0.05), pt(x, y - h)], [pt(x + w, y - h * 0.05), pt(x + w, y - h)], Math.round(h / 4.5), w * 0.06, { r }), 0.28);
  if (opts.slit !== false) {
    const sy = y - h * 0.6;
    out += opts.lit
      ? lines(poly([pt(x + w * 0.42, sy), pt(x + w * 0.42, sy + 5), pt(x + w * 0.52, sy + 5), pt(x + w * 0.52, sy)], true), 0.4)
      : solid(poly([pt(x + w * 0.42, sy), pt(x + w * 0.42, sy + 5), pt(x + w * 0.52, sy + 5), pt(x + w * 0.52, sy)], true));
  }
  const cap = opts.cap ?? 'cone';
  if (cap === 'cone') {
    const tip = pt(x + w / 2 + jit(r), y - h - w * 1.1);
    const coneL = pt(x - 1.2, y - h);
    const coneR = pt(x + w + 1.2, y - h);
    out += lines(between([tip, coneL], [tip, coneR], Math.round(w / 1.2), { r, bias: 0.6, span: (u) => [0.1, u > 0.45 ? 1 : 0.2] }), 0.3);
    out += solid(pen([coneL, tip, coneR], 0.9, { profile: EVEN, min: 0.4, straight: true, r }));
  } else if (cap === 'crenel') {
    let d = '';
    const merlons = Math.max(3, Math.round(w / 3.5));
    for (let i = 0; i < merlons; i += 2) {
      const mx = x + (w * i) / merlons;
      d += poly([pt(mx, y - h), pt(mx, y - h - 2.5), pt(mx + w / merlons, y - h - 2.5), pt(mx + w / merlons, y - h)], true);
    }
    out += solid(d);
  } else {
    const dome = arcPts(x + w / 2, y - h, w / 2 + 0.6, w * 0.45, 180, 360, 12);
    out += solid(pen(dome, 0.8, { profile: EVEN, min: 0.4, r }));
  }
  out += solid(pen(left, 0.8, { profile: EVEN, min: 0.4, straight: true, r }) + pen(right, 1.3, { profile: EVEN, min: 0.4, straight: true, r }));
  return out;
}

/** Smoke: a rising, thinning, wandering strand. */
export function smoke(x: number, y: number, h: number, r: Rand, drift = 1): string {
  const pts: Pt[] = [];
  const ph = r() * 6.28;
  for (let i = 0; i <= 6; i++) {
    const t = i / 6;
    pts.push(pt(x + Math.sin(ph + t * 5) * (1 + t * 3) + t * h * 0.35 * drift, y - h * t));
  }
  return solid(pen(pts, 1.1, { profile: TAPER, min: 0.04, r }));
}

/* ───────────── things on a table ───────────── */

/** A candle and its flame; `burnt` 0 is new, 1 burned down to the socket. The flame is bare paper for an accent wash. */
export function candle(x: number, y: number, h: number, w: number, r: Rand, opts: { burnt?: number; flame?: boolean; lean?: number; drips?: number; smoke?: boolean } = {}): { ink: string; flame: string } {
  const top = y - h * (1 - (opts.burnt ?? 0) * 0.92);
  const left = [pt(x - w / 2, y), pt(x - w / 2 + jit(r) * 0.3, top + 0.5)];
  const right = [pt(x + w / 2, y), pt(x + w / 2 + jit(r) * 0.3, top)];
  let ink = '';
  ink += lines(between(left, right, Math.max(3, Math.round(w / 0.9)), { r, bias: 0.45, span: (u) => [0, u > 0.5 ? 1 : u > 0.3 ? 0.4 : 0] }), 0.3);
  ink += solid(pen(left, 0.55, { profile: EVEN, straight: true, r }) + pen(right, 0.9, { profile: EVEN, straight: true, r }));
  // The top: a pool of soft wax, a rim and drips that ran down.
  ink += lines(curve(arcPts(x, top, w / 2, w * 0.18, 0, 180, 8)), 0.5);
  let drip = '';
  for (let i = 0; i < (opts.drips ?? 2); i++) {
    const dx = x - w / 2 + w * (0.2 + r() * 0.6);
    const len = 1.5 + r() * Math.min(6, (y - top) * 0.5);
    drip += pen([pt(dx, top), pt(dx + jit(r) * 0.2, top + len)], w * 0.16, { profile: (t) => 0.6 + t * 0.4, min: 0.5, r });
  }
  ink += solid(drip, LAC, ' opacity="0.85"');
  const wick = pt(x + (opts.lean ?? 0) * 0.5, top - 1.6);
  ink += solid(pen([pt(x, top + 0.2), pt(x + (opts.lean ?? 0) * 0.3, top - 0.8), wick], 0.55, { profile: TAPER, min: 0.3, r }));
  let flame = '';
  if (opts.flame !== false) {
    const fh = w * 1.5;
    const tip = pt(wick.x + (opts.lean ?? 0) * 2, wick.y - fh);
    const body = [pt(wick.x - w * 0.22, wick.y + 0.2), pt(wick.x - w * 0.28, wick.y - fh * 0.35), tip, pt(wick.x + w * 0.28, wick.y - fh * 0.35), pt(wick.x + w * 0.22, wick.y + 0.2)];
    flame = poly(spline(body, 4), true);
    ink += lines(curve(spline(body, 4)), 0.42);
  } else if (opts.smoke) {
    ink += smoke(wick.x, wick.y, h * 0.9 + 10, r, 0.4);
  }
  return { ink, flame };
}

/** A candlestick: a dish, a stem and a socket, in brass. Returns the y of the socket's lip. */
export function candlestick(x: number, y: number, h: number, r: Rand, w = h * 0.5): { ink: string; lip: number } {
  const dish = arcPts(x, y - 1, w * 0.62, w * 0.16, 0, 180, 12);
  const lip = y - h;
  const stemL = [pt(x - w * 0.08, y - 1.5), pt(x - w * 0.12, y - h * 0.5), pt(x - w * 0.07, lip + 2)];
  const stemR = [pt(x + w * 0.08, y - 1.5), pt(x + w * 0.12, y - h * 0.5), pt(x + w * 0.07, lip + 2)];
  let ink = '';
  ink += lines(between(stemL, stemR, 5, { r, bias: 0.5, span: (u) => [0, u > 0.5 ? 1 : 0] }), 0.3);
  ink += lines(fill(inEllipse(x, y - 1, w * 0.62, w * 0.16), [x - w, y - 4, w * 2, 6], 0, 0.55, { r, keep: (px, py) => py > y - 1 && px > x - w * 0.2 }), 0.3);
  ink += solid(pen(dish, 0.9, { profile: EVEN, r }) + pen(arcPts(x, y - 1, w * 0.62, w * 0.16, 180, 360, 12), 0.5, { profile: EVEN, r }));
  ink += solid(pen(stemL, 0.5, { profile: EVEN, r }) + pen(stemR, 0.8, { profile: EVEN, r }));
  // The socket: a short cup with a rim.
  ink += solid(pen(arcPts(x, lip + 1, w * 0.2, w * 0.07, 0, 180, 8), 0.7, { profile: EVEN, r }) + pen([pt(x - w * 0.2, lip + 1), pt(x - w * 0.16, lip + 3.2), pt(x + w * 0.16, lip + 3.2), pt(x + w * 0.2, lip + 1)], 0.6, { profile: EVEN, straight: true, r }));
  return { ink, lip };
}

/** An hourglass: two bulbs in a frame, sand in each as given (0 to 1). */
export function hourglass(x: number, y: number, h: number, r: Rand, upper = 0.2, lower = 0.8): string {
  const w = h * 0.5;
  const bulbH = h * 0.42;
  const top = y - h + h * 0.08;
  const neck = y - h / 2;
  const bulb = (y0: number, dir: 1 | -1): Pt[] => [
    pt(x - w * 0.42, y0), pt(x - w * 0.44, y0 + dir * bulbH * 0.4), pt(x - w * 0.08, y0 + dir * bulbH * 0.92), pt(x, neck),
  ];
  const up = bulb(top, 1);
  const down = bulb(y - h * 0.08, -1);
  const mirror = (pts: Pt[]) => pts.map((p) => pt(2 * x - p.x, p.y)).reverse();
  const upShape = [...up, ...mirror(up)];
  const downShape = [...down, ...mirror(down)];
  let out = '';
  // Sand: the upper heap sits in its lower bulb as a sinking cone, the lower one rises as a mound.
  const insideUp = inPoly(spline([...upShape, upShape[0]], 4));
  const insideDown = inPoly(spline([...downShape, downShape[0]], 4));
  const upLevel = neck - bulbH * upper * 0.95;
  const downLevel = y - h * 0.08 - bulbH * lower * 0.9;
  const sand = fill((px, py) => (insideUp(px, py) && py > upLevel + Math.abs(px - x) * -0.15) || (insideDown(px, py) && py > downLevel + Math.abs(px - x) * 0.35), [x - w, y - h, w * 2, h], 35, 0.55, { r, jag: 0.1 });
  out += lines(sand, 0.3);
  // The thread of falling sand, while there is sand to fall.
  if (upper > 0.02) out += lines(`M${n2(x)} ${n2(neck)}V${n2(downLevel)}`, 0.3);
  out += solid(pen(spline([...upShape], 4), 0.65, { profile: EVEN, r }) + pen(spline([...downShape], 4), 0.65, { profile: EVEN, r }));
  // The frame: two discs and three turned posts.
  const plate = (yy: number) => poly([pt(x - w * 0.62, yy - 1.2), pt(x + w * 0.62, yy - 1.2), pt(x + w * 0.62, yy + 1.2), pt(x - w * 0.62, yy + 1.2)], true);
  out += solid(plate(y - h) + plate(y));
  for (const px of [x - w * 0.55, x + w * 0.55]) out += solid(pen([pt(px, y - h + 1), pt(px + jit(r) * 0.2, neck), pt(px, y - 1)], 0.9, { profile: (t) => 0.7 + Math.abs(Math.sin(t * Math.PI * 3)) * 0.3, r }));
  return out;
}

/** A closed book lying flat, its spine to the viewer, or standing. */
export function book(x: number, y: number, w: number, h: number, r: Rand, opts: { standing?: boolean; bands?: number; lean?: number } = {}): string {
  if (opts.standing) {
    const lean = opts.lean ?? 0;
    const pts = [pt(x, y), pt(x + lean, y - h), pt(x + w + lean, y - h), pt(x + w, y)];
    const inside = inPoly(pts);
    let d = fill(inside, [x - 2, y - h, w + Math.abs(lean) + 4, h], 90 + lean * 2, 0.8, { r, keep: (px) => px > x + w * 0.55 + lean * 0.5 });
    let bands = '';
    for (let i = 0; i < (opts.bands ?? 2); i++) {
      const by = y - h * (0.22 + i * 0.5 / Math.max(1, (opts.bands ?? 2) - 1) * 1.1);
      bands += `M${n2(x + lean * ((y - by) / h))} ${n2(by)}L${n2(x + w + lean * ((y - by) / h))} ${n2(by)}`;
    }
    d += '';
    return lines(d, 0.3) + lines(bands, 0.6) + solid(pen([...pts, pts[0]], 0.7, { profile: EVEN, straight: true, min: 0.6, r }));
  }
  // Lying: a slab with a rounded spine at the front and the page edges at the side.
  const front = [pt(x, y), pt(x + w, y), pt(x + w, y - h), pt(x, y - h)];
  const depth = h * 1.2;
  const topFace = [pt(x, y - h), pt(x + depth * 0.5, y - h - depth * 0.45), pt(x + w + depth * 0.5, y - h - depth * 0.45), pt(x + w, y - h)];
  const side = [pt(x + w, y), pt(x + w + depth * 0.5, y - depth * 0.45), pt(x + w + depth * 0.5, y - h - depth * 0.45), pt(x + w, y - h)];
  let thin = '';
  for (let i = 1; i < 5; i++) thin += `M${n2(x + w + depth * 0.5 * (i / 5))} ${n2(y - depth * 0.45 * (i / 5) - 0.2)}L${n2(x + w + depth * 0.5 * (i / 5))} ${n2(y - h - depth * 0.45 * (i / 5) + 0.2)}`;
  thin += fill(inPoly(front), [x, y - h, w, h], 0, 0.75, { r, jag: 0.1 });
  return lines(thin, 0.28) + solid(pen([...topFace, topFace[0]], 0.55, { profile: EVEN, straight: true, min: 0.7, r }) + pen([...front, front[0]], 0.8, { profile: EVEN, straight: true, min: 0.7, r }) + pen(side, 0.5, { profile: EVEN, straight: true, min: 0.7, r }));
}

/* ───────────── water ───────────── */

/** Water: rows of short curved strokes, smaller and closer toward the horizon. */
export function waves(x0: number, x1: number, y0: number, y1: number, r: Rand, opts: { size?: number; clear?: (x: number, y: number) => boolean; width?: number } = {}): string {
  let d = '';
  const size = opts.size ?? 4;
  let y = y0;
  let row = 0;
  while (y < y1) {
    const t = (y - y0) / Math.max(1, y1 - y0);
    const s = size * (0.35 + t * 0.9);
    let x = x0 + (row % 2) * s * 0.7 + r() * s;
    while (x < x1) {
      if (!opts.clear || !opts.clear(x, y)) d += `M${n2(x)} ${n2(y)}q${n2(s * 0.5)} ${n2(-s * 0.32)} ${n2(s)} 0`;
      x += s * (1.5 + r() * 1.2);
    }
    y += s * 0.42 + 0.35;
    row++;
  }
  return lines(d, opts.width ?? 0.34);
}

/* ───────────── people ───────────── */

export interface FigureSpec {
  /** Feet, and height. */
  x: number;
  y: number;
  h: number;
  /** 1 faces right, -1 left. */
  face?: 1 | -1;
  /** Lean of the body from the hips, degrees, positive forward. */
  lean?: number;
  /** The near and far arm: elbow and hand, as points from the shoulder in units of height, x toward the face, y down. */
  near?: Pt[];
  far?: Pt[];
  stance?: 'stand' | 'walk' | 'kneel' | 'sit' | 'tiptoe' | 'stride';
  hat?: 'top' | 'brim' | 'cap' | 'hood' | 'bare' | 'wild' | 'bald';
  coat?: 'long' | 'robe' | 'short';
  /** A long scarf streaming behind. */
  scarf?: boolean;
  /** Drawn as outline on paper instead of a solid silhouette. */
  pale?: boolean;
  /** The side the light comes from, for the lit edge of the coat: -1 left, 1 right. */
  light?: -1 | 1;
  /** A beard, for a figure old enough. */
  beard?: boolean;
}

/** Where a figure's hands and head ended up, for props held or worn. */
export interface Posed {
  markup: string;
  head: Pt;
  near: Pt;
  far: Pt;
  shoulder: Pt;
}

/**
 * A small person in a long coat, drawn the way staffage stands about an engraved landscape: a dark
 * silhouette with a pale face and pale hands, thin legs, narrow sloping shoulders, a hat. A reserved
 * line of paper runs down the lit edge of the coat and around any arm that crosses it, so the shape
 * reads as cloth on a body rather than a cut-out. Arms are given as elbow and hand, so a figure can
 * shield its eyes, point, reach, carry or hammer.
 */
export function figure(spec: FigureSpec, r: Rand): string {
  return posed(spec, r).markup;
}

export function posed(spec: FigureSpec, r: Rand): Posed {
  const u = spec.h;
  const f = spec.face ?? 1;
  const light = spec.light ?? -1;
  const stance = spec.stance ?? 'stand';
  const sit = stance === 'sit';
  const kneel = stance === 'kneel';
  const coatKind = spec.coat ?? 'long';
  const paper = INK.bone;
  const lineW = Math.max(0.18, u * 0.009);
  const hipLocal = pt(0, sit ? -0.3 : kneel ? -0.3 : -0.47);
  const lean = ((spec.lean ?? 0) * Math.PI) / 180;
  // Local frame: facing right, feet at the origin, height 1, y down. Points above the hip lean with the body.
  const L = (px: number, py: number, bend = true): Pt => {
    let qx = px;
    let qy = py;
    if (bend && py < hipLocal.y) {
      const ox = px - hipLocal.x;
      const oy = py - hipLocal.y;
      qx = hipLocal.x + ox * Math.cos(lean) - oy * Math.sin(-lean);
      qy = hipLocal.y + ox * Math.sin(-lean) + oy * Math.cos(lean);
    }
    return pt(spec.x + qx * u * f, spec.y + qy * u);
  };
  const hipDrop = sit || kneel ? 0.17 : 0;
  const shoulderF = L(0.055, -0.79 + hipDrop);
  const shoulderB = L(-0.07, -0.8 + hipDrop);
  const neck = L(0, -0.84 + hipDrop);
  const head = L(0.018, -0.905 + hipDrop);
  const hr = u * 0.052;
  let back = '';
  let body = '';
  let front = '';

  // Legs: dark trousers and pointed shoes.
  let legs = '';
  const legW = u * 0.036;
  const leg = (pts: Pt[]) => { legs += pen(pts, legW, { profile: (t) => 1 - t * 0.35, min: 0.6, r }); };
  const shoe = (heel: Pt, dir: number, tilt = 0) => {
    legs += pen([heel, pt(heel.x + dir * u * 0.07, heel.y + tilt * u)], u * 0.032, { profile: (t) => 1 - t * 0.7, min: 0.3, straight: true, r });
  };
  const hemY = sit ? hipLocal.y + 0.02 : coatKind === 'short' ? -0.33 : coatKind === 'robe' ? -0.015 : -0.135;
  if (stance === 'walk' || stance === 'stride') {
    const s = stance === 'stride' ? 1.35 : 1;
    leg([L(0.02, hemY + 0.02), L(0.07 * s, -0.12), L(0.12 * s, -0.008)]);
    leg([L(-0.02, hemY + 0.02), L(-0.05 * s, -0.13), L(-0.1 * s, -0.02)]);
    shoe(L(0.115 * s, -0.012), f);
    shoe(L(-0.11 * s, -0.022), f, 0.012);
  } else if (kneel) {
    leg([L(0.03, -0.28, false), L(0.17, -0.27, false), L(0.17, -0.01, false)]);
    leg([L(-0.02, -0.28, false), L(-0.02, -0.02, false), L(-0.17, -0.012, false)]);
    shoe(L(0.165, -0.012, false), f);
  } else if (sit) {
    leg([L(0.02, -0.3, false), L(0.2, -0.3, false), L(0.21, -0.012, false)]);
    leg([L(-0.01, -0.29, false), L(0.17, -0.29, false), L(0.16, -0.012, false)]);
    shoe(L(0.205, -0.012, false), f);
    shoe(L(0.155, -0.012, false), f);
  } else if (stance === 'tiptoe') {
    leg([L(0.02, hemY + 0.02), L(0.025, -0.13), L(0.035, -0.035)]);
    leg([L(-0.02, hemY + 0.02), L(-0.025, -0.13), L(-0.03, -0.035)]);
    shoe(L(0.03, -0.035), f, 0.03);
    shoe(L(-0.035, -0.035), f, 0.03);
  } else {
    leg([L(0.025, hemY + 0.02), L(0.03, -0.12), L(0.032, -0.012)]);
    leg([L(-0.025, hemY + 0.02), L(-0.03, -0.12), L(-0.034, -0.012)]);
    shoe(L(0.03, -0.012), f);
    shoe(L(-0.04, -0.012), f * 0.85);
  }
  if (coatKind !== 'robe' || sit || kneel) back += solid(legs);

  // The coat, from the back of the collar round to the front: sloping shoulders, a little taken in
  // at the waist, flared to the hem, with a vent behind.
  const flare = stance === 'walk' || stance === 'stride' ? 0.03 : 0;
  const robe = coatKind === 'robe' ? 0.03 : 0;
  const coat: Pt[] = sit
    ? [L(-0.03, -0.69), shoulderB, L(-0.09, -0.6), L(-0.095, -0.42), L(-0.12, -0.3, false), L(-0.05, -0.27, false), L(0.12, -0.275, false), L(0.2, -0.3, false), L(0.17, -0.34, false), L(0.07, -0.42), L(0.08, -0.55), shoulderF, L(0.03, -0.68)]
    : [
        L(-0.03, -0.855 + hipDrop), shoulderB, L(-0.085, -0.66 + hipDrop), L(-0.075, -0.48 + hipDrop),
        L(-0.12 - robe - flare, hemY + 0.005, false), L(-0.04, hemY + 0.022, false), L(0.05, hemY + 0.016, false),
        L(0.11 + robe + flare * 1.5, hemY - 0.004, false), L(0.072, -0.49 + hipDrop), L(0.078, -0.67 + hipDrop), shoulderF, L(0.034, -0.85 + hipDrop),
      ];
  const coatOutline = spline([...coat, coat[0]], 4);
  body += spec.pale ? lines(poly(coatOutline, true), lineW * 1.3) : `<path d="${poly(coatOutline, true)}" fill="${INK.lacquer}"/>`;
  if (!spec.pale && u > 12) {
    // The lit edge: a thread of paper just inside the outline on the side the light comes from.
    const lit = coat.filter((p) => (p.x - spec.x) * light > 0);
    if (lit.length > 2) body += lines(curve(lit.map((p) => pt(p.x - light * u * 0.012, p.y))), lineW * 0.9, paper, ' opacity="0.85"');
    // Folds: two strokes of paper falling from the waist to the hem, and the vent.
    body += lines(curve([L(0.0, -0.45 + hipDrop), L(-0.02, -0.3, false), L(-0.035, hemY + 0.03, false)]) + curve([L(0.045, -0.42 + hipDrop), L(0.06, hemY + 0.04, false)]), lineW * 0.7, paper, ' opacity="0.7"');
    // Buttons down the front.
    for (let i = 0; i < 3; i++) {
      const b = L(0.06, -0.72 + hipDrop + i * 0.07);
      body += `<circle cx="${n2(b.x)}" cy="${n2(b.y)}" r="${n2(u * 0.007)}" fill="${paper}" opacity="0.8"/>`;
    }
  } else if (spec.pale) {
    body += lines(between([L(-0.07, -0.75 + hipDrop), L(-0.12, hemY, false)], [L(0.06, -0.75 + hipDrop), L(0.11, hemY, false)], 7, { r, span: (uu) => [0.1, uu > 0.55 ? 1 : 0.3] }), lineW * 0.7);
  }
  if (spec.scarf) {
    body += solid(pen([L(0.03, -0.84 + hipDrop), L(-0.06, -0.83 + hipDrop), L(-0.16, -0.8 + hipDrop), L(-0.26, -0.83 + hipDrop)], u * 0.035, { profile: (t) => 1 - t * 0.6, min: 0.3, r }));
  }

  // Arms: a sleeve from the shoulder through the elbow to a cuff, and a pale hand along the forearm.
  const arm = (from: Pt, rel: Pt[] | undefined, fallback: Pt[], near: boolean): [string, Pt] => {
    const pts = [from, ...(rel ?? fallback).map((p) => pt(from.x + p.x * u * f, from.y + p.y * u))];
    const hand = pts[pts.length - 1];
    const prev = pts[pts.length - 2];
    const dx = hand.x - prev.x;
    const dy = hand.y - prev.y;
    const len = Math.hypot(dx, dy) || 1;
    // The sleeve stops short of the hand; the hand is an oval along the forearm.
    const cuff = pt(hand.x - (dx / len) * u * 0.02, hand.y - (dy / len) * u * 0.02);
    const sleevePts = [...pts.slice(0, -1), cuff];
    const sleeve = pen(sleevePts, u * 0.05, { profile: (t) => 1 - t * 0.3, min: 0.65, r });
    const ang = (Math.atan2(dy, dx) * 180) / Math.PI;
    const hx = hand.x + (dx / len) * u * 0.006;
    const hy = hand.y + (dy / len) * u * 0.006;
    const handMark = `<ellipse cx="${n2(hx)}" cy="${n2(hy)}" rx="${n2(u * 0.024)}" ry="${n2(u * 0.016)}" transform="rotate(${n2(ang)} ${n2(hx)} ${n2(hy)})" fill="${paper}" stroke="${INK.lacquer}" stroke-width="${n2(lineW)}"/>`;
    const sleeveMark = spec.pale
      ? lines(sleeve, lineW)
      : `<path d="${sleeve}" fill="${INK.lacquer}"${near ? ` stroke="${paper}" stroke-width="${n2(Math.max(0.22, u * 0.011))}" paint-order="stroke"` : ''}/>`;
    return [sleeveMark + handMark, hand];
  };
  const [farMark, farHand] = arm(L(-0.045, -0.78 + hipDrop), spec.far, [pt(-0.02, 0.17), pt(0.0, 0.3)], false);
  const [nearMark, nearHand] = arm(L(0.04, -0.775 + hipDrop), spec.near, [pt(0.03, 0.17), pt(0.04, 0.3)], true);
  back = farMark + back;
  front += nearMark;

  // The head: a pale egg in profile with a sharp nose, an eye, an ear, and hair or a hat.
  const tilt = (spec.lean ?? 0) * 0.5 * f;
  const hx = head.x;
  const hy = head.y;
  const H = (px: number, py: number) => {
    const a = (tilt * Math.PI) / 180;
    const ox = px * hr * f;
    const oy = py * hr;
    return pt(hx + ox * Math.cos(a) - oy * Math.sin(a), hy + ox * Math.sin(a) + oy * Math.cos(a));
  };
  const facePts = [H(-0.85, -0.1), H(-0.7, -0.85), H(0.1, -1.08), H(0.78, -0.55), H(0.9, -0.05), H(1.45, 0.3), H(0.92, 0.42), H(0.78, 0.82), H(0.1, 1.12), H(-0.6, 0.85)];
  const faceShape = poly(spline([...facePts, facePts[0]], 3), true);
  let headMark = `<path d="${faceShape}" fill="${paper}" stroke="${INK.lacquer}" stroke-width="${n2(lineW * 1.15)}" stroke-linejoin="round"/>`;
  if (u > 9) {
    const eye = H(0.48, -0.12);
    headMark += `<circle cx="${n2(eye.x)}" cy="${n2(eye.y)}" r="${n2(Math.max(0.18, hr * 0.12))}" fill="${INK.lacquer}"/>`;
    headMark += lines(curve([H(-0.2, -0.25), H(-0.38, 0.0), H(-0.2, 0.25)]), lineW * 0.8);
  }
  if (spec.beard) headMark += solid(poly(spline([H(0.7, 0.55), H(0.5, 1.6), H(0.0, 1.9), H(-0.2, 1.0), H(0.1, 1.05), H(0.6, 0.75)], 3), true));
  let hat = '';
  switch (spec.hat ?? 'top') {
    case 'top':
      hat = poly([H(-0.95, -0.55), H(-0.82, -2.35), H(0.88, -2.42), H(0.92, -0.62)], true) + poly(spline([H(-1.55, -0.45), H(0.0, -0.75), H(1.65, -0.62), H(1.6, -0.36), H(0.0, -0.46), H(-1.5, -0.22)], 3), true);
      break;
    case 'brim':
      hat = poly(spline([H(-2.1, -0.3), H(0, -0.62), H(2.2, -0.42), H(2.0, -0.18), H(0, -0.3), H(-2.0, -0.08)], 3), true) + poly(spline([H(-0.9, -0.4), H(-0.75, -1.4), H(0.1, -1.6), H(0.8, -1.35), H(0.95, -0.5)], 3), true);
      break;
    case 'cap':
      hat = poly(spline([H(-1.0, -0.15), H(-0.85, -0.95), H(0.1, -1.25), H(0.95, -0.7), H(0.7, -0.45), H(-0.3, -0.5)], 3), true);
      break;
    case 'hood':
      hat = poly(spline([H(0.95, 0.9), H(1.2, -0.6), H(0.3, -1.6), H(-1.1, -1.25), H(-1.6, 0.2), H(-1.3, 1.5), H(-0.3, 1.25), H(-0.3, 0.3), H(0.1, -0.7), H(0.7, -0.7), H(0.62, 0.7)], 3), true);
      break;
    case 'wild': {
      let tufts = '';
      for (let i = 0; i < 9; i++) {
        const a = (-215 + i * 26 + jit(r) * 10) * (Math.PI / 180);
        const from = H(Math.cos(a) * 0.6, Math.sin(a) * 0.6);
        const to = H(Math.cos(a) * (1.7 + r() * 0.5), Math.sin(a) * (1.6 + r() * 0.5));
        tufts += pen([from, to], hr * 0.55, { profile: TAPER, min: 0.05, r });
      }
      hat = tufts;
      break;
    }
    case 'bald':
      hat = poly(spline([H(-0.88, 0.3), H(-0.98, -0.2), H(-0.7, -0.15), H(-0.6, 0.35)], 3), true);
      break;
    default:
      hat = poly(spline([H(-0.9, 0.5), H(-1.0, -0.5), H(-0.4, -1.12), H(0.5, -1.05), H(0.85, -0.6), H(0.3, -0.7), H(-0.3, -0.35), H(-0.45, 0.4)], 3), true);
  }
  headMark += solid(hat);
  // A pale figure's coat leaves its outline only; its legs are still drawn.
  const markup = `<g class="figure">${back}${body}${front}${headMark}</g>`;
  return { markup, head, near: nearHand, far: farHand, shoulder: neck };
}

/* ───────────── shadow ───────────── */

/** A cast shadow on the ground: close level lines in a squashed ellipse, heaviest under the thing. */
export function castShadow(x: number, y: number, len: number, depth: number, r: Rand, dir = 1, gap = 0.7): string {
  const cx = x + (len / 2) * dir;
  const rx = Math.abs(len) / 2;
  const ry = depth / 2;
  const tone = (px: number, py: number) => {
    const d = ((px - cx) / rx) ** 2 + ((py - y) / ry) ** 2;
    if (d > 1) return 0;
    const near = 1 - Math.min(1, Math.abs(px - x) / Math.abs(len || 1));
    return 0.45 + near * 0.45 - d * 0.25;
  };
  return toneRows(rowsBetween(y - ry, y + ry, gap, gap, r), cx - rx - 1, cx + rx + 1, tone, { r, step: 0.6 });
}

/**
 * The long shadow of a low light, from the foot of a thing toward `to`, laid as level lines on the
 * ground: dark at the foot, thinning toward its end.
 */
export function longShadow(foot: Pt, to: Pt, width: number, r: Rand, gap = 0.75): string {
  const dx = to.x - foot.x;
  const dy = to.y - foot.y;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const shape = [pt(foot.x + (nx * width) / 2, foot.y + (ny * width) / 2), pt(to.x + nx * width * 0.2, to.y + ny * width * 0.2), pt(to.x - nx * width * 0.2, to.y - ny * width * 0.2), pt(foot.x - (nx * width) / 2, foot.y - (ny * width) / 2)];
  const inside = inPoly(shape);
  const ys = shape.map((p) => p.y);
  const xs = shape.map((p) => p.x);
  const tone = (px: number, py: number) => {
    if (!inside(px, py)) return 0;
    const t = ((px - foot.x) * dx + (py - foot.y) * dy) / (len * len);
    return 0.85 - t * 0.45;
  };
  return toneRows(rowsBetween(Math.min(...ys) - 0.5, Math.max(...ys) + 0.5, gap, gap, r), Math.min(...xs) - 1, Math.max(...xs) + 1, tone, { r, step: 0.5, wave: 0.05 });
}

/**
 * Ground seen from a little above: level furrows that close up toward the horizon and open toward
 * the viewer, toned by `tone` and by a slow seeded mottle so it does not print like ruled paper.
 */
export function field(x0: number, x1: number, y0: number, y1: number, r: Rand, tone: (x: number, y: number) => number, opts: { g0?: number; g1?: number; mottle?: number } = {}): string {
  const mottle = noise2(Math.floor(r() * 1e6), 9);
  const fine = noise2(Math.floor(r() * 1e6), 3.2);
  const amount = opts.mottle ?? 0.55;
  const t = (x: number, y: number) => {
    const base = tone(x, y);
    if (base <= 0) return 0;
    const m = mottle(x, y) * 0.7 + fine(x, y) * 0.3;
    return base * (1 - amount + amount * 1.6 * m);
  };
  return toneRows(rowsBetween(y0, y1, opts.g0 ?? 0.9, opts.g1 ?? 2.6, r, 1.1), x0, x1, t, { r, step: 1.1, floor: 0.08 });
}

/* ───────────── the board itself ───────────── */

/** The 24 points of a mill board about a centre, and its lines, for plates that draw the figure. */
export function millBoard(cx: number, cy: number, half: number, skew = 0): { points: Pt[]; lines: [number, number][] } {
  const points: Pt[] = [];
  for (let ring = 0; ring < 3; ring++) {
    const s = half * (1 - ring / 3);
    const corners = [pt(-s, -s), pt(0, -s), pt(s, -s), pt(s, 0), pt(s, s), pt(0, s), pt(-s, s), pt(-s, 0)];
    for (const c of corners) points.push(pt(cx + c.x + c.y * skew, cy + c.y));
  }
  const segs: [number, number][] = [];
  for (let ring = 0; ring < 3; ring++) for (let i = 0; i < 8; i++) segs.push([ring * 8 + i, ring * 8 + ((i + 1) % 8)]);
  for (const i of [1, 3, 5, 7]) segs.push([i, 8 + i], [8 + i, 16 + i]);
  return { points, lines: segs };
}

/** A plain seeded generator for a motif nested inside another's call. */
export const sub = (r: Rand) => rand(Math.floor(r() * 1e9));

/** Re-exported for plates. */
export { CUT, EVEN, SWELL, TAPER, ARRIVE };
