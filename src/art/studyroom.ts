import { portraitExtras } from './portrait';
import { secrets } from '../secrets';
import { figurePicture } from './secretArt';
import type { Color } from '../game/types';
import { blob, circlePts, curve, dots, fill, inEllipse, inPoly, lines, n2, noise2, poly, pt, rowsBetween, smooth, solid, toneRows } from './ink';
import { INK, STONE_INK } from './palette';
import { jit, nextId, polygon, rand, roughLine, roughPoly, type Pt, type Rand } from './rough';

/**
 * The study behind the main menu, in the new look (src/look.ts): the same room, lived in.
 *
 * The wall is papered in faded stripes with a damask of small moths, smoked dark by years of candles
 * except where a picture used to hang; pinned to it are a calendar of nights with most of them crossed
 * off, a page torn from a book, a perpetual-motion wheel that does not work, and a silhouette of the
 * Shopkeeper in an oval frame. The shelves are crowded the way a practitioner's shelves are: books of
 * every age, one padlocked and one chewed, a stuffed robin in spectacles, a seahorse in spirit, a single
 * stone kept under a bell jar as if it were a saint's bone. The window looks over chimney pots at a low
 * moon with an observatory dome against it, a weathervane hand pointing the wrong way, and the one lit
 * window across the street; a cracked pane is mended with a strip of notebook paper. On the desk, every
 * year of use: cup rings, a burn, a tally of nights cut into the walnut.
 *
 * The candle is the light. Everything is drawn in the nine inks, its shade by line and its cast shadows
 * printed away from the flame; the far corners fall into dark, and the desk, near the flame, is crisp.
 * study.ts draws the old look and keeps every exported shape the page and the toys rely on.
 */

export const W = 1600;
export const H = 900;
/** The desk's back edge. */
export const TABLE = 560;
/** The chair rail: paper above it, walnut panels below. */
export const RAIL = 392;
/** The candle's flame, where the light comes from (study.ts's CANDLE_AT). */
export const FLAME: Pt = { x: 1320, y: 584 };
const K = INK.lacquer;

/* ───────────── light ───────────── */

/** How much of the candle's light reaches a place: about 1 beside the flame, 0 in the far corners. */
export function lightAt(x: number, y: number): number {
  const d = Math.hypot((x - FLAME.x) / 1.1, (y - FLAME.y) / 0.8);
  return Math.max(0, Math.min(1, 1 - d / 1150));
}

/** An offset `k` long, pointing away from the flame: where a printed shadow falls. */
export function away(x: number, y: number, k: number): Pt {
  const dx = x - FLAME.x;
  const dy = y - FLAME.y;
  const len = Math.hypot(dx, dy) || 1;
  return { x: (dx / len) * k, y: (dy / len) * k };
}

/** A printed shadow: the shape again, moved away from the flame, laid flat in lacquer. */
export function printed(d: string, at: Pt, k: number, opacity = 0.42): string {
  const o = away(at.x, at.y, k);
  return `<path d="${d}" transform="translate(${n2(o.x)} ${n2(o.y)})" fill="${K}" opacity="${opacity}"/>`;
}

/**
 * The fall of the candle's light across the room, laid over everything as a printer would: steps of
 * lacquer, thin, one over another, each step's edge an ellipse round the flame drawn by hand, so the
 * far corners go down into the dark in a few plain tones and the desk by the flame keeps its color.
 * Nothing here takes a click: the toys underneath still do.
 */
export function roomLight(r: Rand): string {
  // The steps are centered a little below the flame, so the wall goes down into the dark sooner than
  // the desk does: the room behind is quieter than what lies on the desk.
  const steps: Array<[number, number, number]> = [[560, 330, 0.07], [800, 470, 0.08], [1040, 610, 0.1], [1300, 760, 0.11], [1560, 900, 0.12]];
  const veils = steps.map(([rx, ry, a]) => {
    const edge = roughPoly(circlePts(0, 0, 1, 0, 360, 44).map((p) => pt(FLAME.x + 10 + p.x * rx, FLAME.y + 90 + p.y * ry)), r, rx * 0.012);
    return `<path d="M-20 -20H${W + 20}V${H + 20}H-20Z${edge}" fill-rule="evenodd" fill="${K}" opacity="${a}" pointer-events="none"/>`;
  }).join('');
  // In the corners farthest from the flame the dark is cut in line as well: hatching that runs out
  // of the corner and stops short, crossed where it is deepest, over the soot at the top of the wall,
  // the far panels and the desk's near corner.
  const corners: Array<[number, number, number, [number, number, number, number]]> = [
    [0, 0, 560, [0, 0, 600, 62]], [0, RAIL + 60, 240, [0, RAIL + 4, 240, TABLE - RAIL - 8]], [W, 0, 220, [1380, 0, 220, 88]],
  ];
  let cuts = '';
  let cross = '';
  for (const [cx, cy, reach, area] of corners) {
    const [bx, by, bw, bh] = area;
    const within = (x: number, y: number) => x >= bx && x <= bx + bw && y >= by && y <= by + bh;
    const depth = (x: number, y: number) => 1 - Math.hypot(x - cx, (y - cy) * 1.3) / reach;
    cuts += fill((x, y) => within(x, y) && depth(x, y) > 0.12, area, 62, 3.6, { r, jag: 0.4 });
    cross += fill((x, y) => within(x, y) && depth(x, y) > 0.5, area, -28, 4.2, { r, jag: 0.4 });
  }
  return `${veils}<g pointer-events="none">${lines(cuts, 0.7, K, ' opacity="0.5"')}${lines(cross, 0.6, K, ' opacity="0.4"')}</g>`;
}

/* ───────────── small helpers ───────────── */

/** Points as a flat list of pairs. */
export const P = (...xy: number[]): Pt[] => {
  const out: Pt[] = [];
  for (let i = 0; i < xy.length; i += 2) out.push(pt(xy[i], xy[i + 1]));
  return out;
};

/** The points moved by (dx, dy) and scaled about the origin by s. */
export const place = (pts: readonly Pt[], dx: number, dy: number, s = 1): Pt[] => pts.map((p) => pt(dx + p.x * s, dy + p.y * s));

/** The points turned by `deg` about (cx, cy). */
export function turn(pts: readonly Pt[], cx: number, cy: number, deg: number): Pt[] {
  const a = (deg * Math.PI) / 180;
  const c = Math.cos(a);
  const s = Math.sin(a);
  return pts.map((p) => pt(cx + (p.x - cx) * c - (p.y - cy) * s, cy + (p.x - cx) * s + (p.y - cy) * c));
}

/** The bounding box of points, padded: for `fill`. */
export function box(pts: readonly Pt[], pad = 2): [number, number, number, number] {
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

/** A shape in an ink, cut round in lacquer. */
export const shape = (d: string, color: string, width = 1.6, more = '') => `<path d="${d}" fill="${color}" stroke="${K}" stroke-width="${width}" stroke-linejoin="round"${more}/>`;

/** Hatching inside a polygon at an angle, each line ending on the form: the engraver's shade. */
export function shadeIn(pts: readonly Pt[], angle: number, gap: number, r: Rand, keep?: (x: number, y: number) => boolean, jag = 0.35): string {
  return fill(inPoly(pts), box(pts), angle, gap, { r, keep, jag });
}

/** A straight quad from four corners, without wobble: for flat things in perspective. */
export const quad = (a: Pt, b: Pt, c: Pt, d: Pt) => poly([a, b, c, d], true);

/** Bilinear map of a unit square onto four corners (top-left, top-right, bottom-right, bottom-left). */
export function sheet(tl: Pt, tr: Pt, br: Pt, bl: Pt): (u: number, v: number) => Pt {
  return (u, v) => {
    const top = pt(tl.x + (tr.x - tl.x) * u, tl.y + (tr.y - tl.y) * u);
    const bot = pt(bl.x + (br.x - bl.x) * u, bl.y + (br.y - bl.y) * u);
    return pt(top.x + (bot.x - top.x) * v, top.y + (bot.y - top.y) * v);
  };
}

/* ───────────── stones ───────────── */

export type GemShape = 'round' | 'square' | 'hex' | 'tri';

/** Each color of stone has its own cut, so a stone is never known by its color alone. */
export const GEM_OF: Record<Color, GemShape> = { red: 'round', blue: 'square', green: 'hex', prismatic: 'tri' };

/** A stone's outline at a size, centered: round, chamfered square, hexagon, rounded triangle. */
export function gemPath(shape: GemShape, x: number, y: number, size: number): string {
  if (shape === 'round') return `M${n2(x - size)} ${n2(y)}a${n2(size)} ${n2(size)} 0 1 0 ${n2(size * 2)} 0a${n2(size)} ${n2(size)} 0 1 0 ${n2(-size * 2)} 0Z`;
  if (shape === 'hex') return poly(polygon(x, y, size * 1.05, 6, -90), true);
  if (shape === 'tri') return poly(polygon(x, y + size * 0.15, size * 1.2, 3, -90), true);
  const s = size * 0.9;
  const c = size * 0.38;
  return poly(P(x - s + c, y - s, x + s - c, y - s, x + s, y - s + c, x + s, y + s - c, x + s - c, y + s, x - s + c, y + s, x - s, y + s - c, x - s, y - s + c), true);
}

/**
 * A small stone seen flat-on (in a jar, under glass, spilt from the bag): its color, cut round in
 * lacquer, a crescent of shade on the side away from the flame and a fleck of light on the side toward it.
 */
export function gem(color: Color, x: number, y: number, size: number, light = 0.6): string {
  const shapeOf = GEM_OF[color];
  const body = gemPath(shapeOf, x, y, size);
  const lit = away(x, y, -size * 0.38);
  return `<path d="${body}" fill="${STONE_INK[color]}" data-tint="${color}" stroke="${K}" stroke-width="${n2(Math.max(0.7, size * 0.22))}" stroke-linejoin="round"/>
    <path d="${gemPath(shapeOf, x - lit.x * 0.5, y - lit.y * 0.5 + size * 0.1, size * 0.74)}" fill="${K}" opacity="0.32"/>
    <path d="${gemPath(shapeOf, x + lit.x * 0.2, y + lit.y * 0.2 - size * 0.08, size * 0.6)}" fill="${STONE_INK[color]}" data-tint="${color}"/>
    <circle cx="${n2(x + lit.x)}" cy="${n2(y + lit.y - size * 0.18)}" r="${n2(size * 0.24)}" fill="${INK.bone}" opacity="${n2(0.45 + light * 0.45)}"/>`;
}

/* ───────────── the wall ───────────── */

/** One moth of the paper's damask, wings spread, about 17 wide: the wallpaper's whole repeat. */
function mothMotif(): string {
  const fore = P(0.6, -2.4, 3.4, -4.4, 8.4, -5.6, 8.2, -3.4, 6.6, -1.2, 1, 0.6);
  const hind = P(0.8, 0.6, 4.4, 0.8, 6.2, 2.6, 4.8, 5, 2.2, 4.6, 0.6, 2.6);
  const mirror = (pts: Pt[]) => pts.map((p) => pt(-p.x, p.y));
  const wings = blob(fore) + blob(mirror(fore)) + blob(hind) + blob(mirror(hind));
  const veins = 'M1.2 -1.6L7.4 -4.4M1.6 -0.4L6 -1.6M-1.2 -1.6L-7.4 -4.4M-1.6 -0.4L-6 -1.6M1.2 1.4L4.6 3.6M-1.2 1.4L-4.6 3.6';
  const feelers = 'M0.3 -3.6Q1.2 -6.4 2.8 -7.2M-0.3 -3.6Q-1.2 -6.4 -2.8 -7.2';
  return `<path d="${wings}" fill="${INK.vellum}"/><path d="${veins}${feelers}" fill="none" stroke="${INK.vellum}" stroke-width="0.5" stroke-linecap="round"/>
    <path d="M0 -3.4L0 4.4" stroke="${INK.vellum}" stroke-width="1.6" stroke-linecap="round"/>`;
}

/** A tack or a pin's round head, with the fleck of light on it. */
function tack(x: number, y: number, color: string = INK.brass, size = 2.4): string {
  return `<circle cx="${n2(x + 0.8)}" cy="${n2(y + 1.2)}" r="${n2(size)}" fill="${K}" opacity="0.5"/><circle cx="${n2(x)}" cy="${n2(y)}" r="${n2(size)}" fill="${color}" stroke="${K}" stroke-width="0.7"/><circle cx="${n2(x + size * 0.35)}" cy="${n2(y - size * 0.35)}" r="${n2(size * 0.35)}" fill="${INK.bone}" opacity="0.7"/>`;
}

/**
 * A sheet of paper pinned up: cut straight, a little off true, its edges browned. With `curl`, the
 * corner at that index lifts off the wall and shows its underside.
 */
function paper(pts: Pt[], color: string, r: Rand, shadow = 6, curl = -1): string {
  const c = pts.reduce((a, p) => pt(a.x + p.x / pts.length, a.y + p.y / pts.length), pt(0, 0));
  let outline = pts;
  let flap = '';
  if (curl >= 0) {
    // The corner folds back on itself: cut it off the sheet and draw the turned-over triangle.
    const n = pts.length;
    const corner = pts[curl];
    const prev = pts[(curl - 1 + n) % n];
    const next = pts[(curl + 1) % n];
    const k = 0.2;
    const a = pt(corner.x + (prev.x - corner.x) * k, corner.y + (prev.y - corner.y) * k);
    const b = pt(corner.x + (next.x - corner.x) * k * 1.2, corner.y + (next.y - corner.y) * k * 1.2);
    outline = [...pts.slice(0, curl), a, b, ...pts.slice(curl + 1)];
    // The flap: the corner reflected across the fold line a-b.
    const fx = b.x - a.x;
    const fy = b.y - a.y;
    const len2 = fx * fx + fy * fy || 1;
    const t = ((corner.x - a.x) * fx + (corner.y - a.y) * fy) / len2;
    const foot = pt(a.x + fx * t, a.y + fy * t);
    const tip = pt(foot.x * 2 - corner.x, foot.y * 2 - corner.y);
    const f = [a, b, pt(foot.x + (tip.x - foot.x) * 0.8, foot.y + (tip.y - foot.y) * 0.8)];
    flap = `${shape(poly(f, true), color, 0.9)}${lines(shadeIn(f, 30, 1.5, r), 0.4, INK.umber, ' opacity="0.8"')}`;
  }
  const d = roughPoly(outline, r, 0.5);
  // Paper browns from its edges in.
  const inner = outline.map((p) => pt(p.x + (c.x - p.x) * 0.05, p.y + (c.y - p.y) * 0.05));
  return `${printed(d, c, shadow, 0.42)}${shape(d, color, 1)}<path d="${poly(inner, true)}" fill="none" stroke="${INK.umber}" stroke-width="2.6" opacity="0.14"/>${flap}`;
}

/** Writing that cannot be read: ruled lines of hand, each a different length, wandering a little. */
export function writing(x0: number, y0: number, width: number, count: number, gap: number, r: Rand, indent = 0): string {
  let d = '';
  for (let i = 0; i < count; i++) {
    const y = y0 + i * gap;
    const a = x0 + (i === 0 ? indent : 0) + r() * 1.5;
    const b = x0 + width * (i === count - 1 ? 0.35 + r() * 0.3 : 0.82 + r() * 0.18);
    // A line of hand is a run of small words: break it now and then.
    let x = a;
    while (x < b) {
      const word = 4 + r() * 11;
      const e = Math.min(b, x + word);
      d += `M${n2(x)} ${n2(y + jit(r) * 0.4)}Q${n2((x + e) / 2)} ${n2(y + jit(r) * 0.9)} ${n2(e)} ${n2(y + jit(r) * 0.4)}`;
      x = e + 1.6 + r() * 1.6;
    }
  }
  return d;
}

/** The calendar of nights: four weeks of seven, most of them crossed off in more than one ink, one ringed. */
function calendar(r: Rand): string {
  const x0 = 1066;
  const y0 = 100;
  const w = 68;
  const h = 92;
  const sheetPts = turn(P(x0, y0, x0 + w, y0 + 1, x0 + w + 1, y0 + h, x0 + 1, y0 + h + 1), x0 + w / 2, y0, 2.2);
  const at = sheet(sheetPts[0], sheetPts[1], sheetPts[2], sheetPts[3]);
  let grid = '';
  let crosses = '';
  let later = '';
  const cols = 7;
  const rows = 4;
  const gx0 = 0.09;
  const gy0 = 0.3;
  const cw = (1 - gx0 * 2) / cols;
  const ch = 0.14;
  for (let row = 0; row <= rows; row++) grid += poly([at(gx0, gy0 + row * ch), at(1 - gx0, gy0 + row * ch)]);
  for (let col = 0; col <= cols; col++) grid += poly([at(gx0 + col * cw, gy0), at(gx0 + col * cw, gy0 + rows * ch)]);
  const crossed = 19;
  for (let k = 0; k < crossed; k++) {
    const col = k % cols;
    const row = Math.floor(k / cols);
    const u = gx0 + col * cw;
    const v = gy0 + row * ch;
    const a = at(u + cw * (0.18 + r() * 0.1), v + ch * (0.2 + r() * 0.1));
    const b = at(u + cw * (0.78 + r() * 0.1), v + ch * (0.74 + r() * 0.1));
    const c = at(u + cw * (0.8 + r() * 0.08), v + ch * (0.22 + r() * 0.08));
    const d = at(u + cw * (0.2 + r() * 0.08), v + ch * (0.8 + r() * 0.08));
    // The first fortnight in one hand, crossed both ways; the nights since, struck once, in a hurry.
    const mark = `M${n2(a.x)} ${n2(a.y)}L${n2(b.x)} ${n2(b.y)}` + (k < 12 ? `M${n2(c.x)} ${n2(c.y)}L${n2(d.x)} ${n2(d.y)}` : '');
    if (k < 12) crosses += mark;
    else later += mark;
  }
  const ring = at(gx0 + (crossed % cols) * cw + cw * 0.5, gy0 + Math.floor(crossed / cols) * ch + ch * 0.5);
  const head = writing(at(0.14, 0.11).x, at(0.14, 0.11).y, w * 0.7, 2, 6.2, r);
  return `<g class="calendar">${paper(sheetPts, INK.vellum, r, 6, 2)}
    ${lines(head, 0.7, INK.umber, ' opacity="0.8"')}
    ${lines(grid, 0.45, INK.umber, ' opacity="0.7"')}
    ${lines(crosses, 0.6, K, ' opacity="0.8"')}${lines(later, 0.75, INK.lapis)}
    ${lines(`M${n2(ring.x - 3.6)} ${n2(ring.y + 0.4)}a3.8 4.6 0 1 0 7.6 -0.4a3.6 4.4 0 1 0 -8.4 -1`, 0.75, INK.oxblood)}
    ${tack(at(0.5, 0.05).x, at(0.5, 0.05).y)}</g>`;
}

/**
 * A nail with nothing on it, and below it the oblong where a picture hung: the paper there kept its
 * color while the rest of the wall went brown with smoke, so its moths are still plain to see.
 */
function missingPicture(r: Rand, moth: string): string {
  if (secrets().has('figure')) return `<g transform="translate(1106 272) rotate(-1.6)">${lines('M-18 -36L0 -46L18 -36', 0.8, INK.vellum)}${figurePicture(true)}</g>`;
  const c = pt(1106, 278);
  const rect = turn(P(c.x - 29, c.y - 37, c.x + 29, c.y - 37, c.x + 29, c.y + 37, c.x - 29, c.y + 37), c.x, c.y, -1.6);
  const d = roughPoly(rect, r, 0.5);
  const nail = pt(1105, 228);
  const clip = nextId('pale');
  let fresh = '';
  for (let k = 15; k <= 17; k++) {
    for (let j = 2; j <= 5; j++) fresh += `<use href="#${moth}" x="${k * 68 + 34}" y="${j * 68 + (k % 2 ? 34 : 0) + 28}"/>`;
  }
  const bands = [15, 16, 17].map((k) => `M${k * 68 + 12} 200H${k * 68 + 56}V360H${k * 68 + 12}Z`).join('');
  const rules = [15, 16, 17].map((k) => `M${k * 68 + 2.5} 200V360M${k * 68 - 2.5} 200V360`).join('');
  return `<g class="missing-picture">
    <clipPath id="${clip}"><path d="${d}"/></clipPath>
    <g clip-path="url(#${clip})">
      <path d="${d}" fill="${INK.vellum}" opacity="0.07"/>
      <path d="${bands}" fill="${INK.vellum}" opacity="0.06"/>
      <path d="${rules}" stroke="${INK.vellum}" stroke-width="0.7" opacity="0.24"/>
      <g opacity="0.26">${fresh}</g>
    </g>
    <path d="${d}" fill="none" stroke="${K}" stroke-width="2.4" opacity="0.28"/>
    ${lines(curve([pt(rect[0].x + 5, rect[0].y + 3), pt(nail.x, nail.y + 3), pt(rect[1].x - 5, rect[1].y + 3)]), 0.6, INK.vellum, ' opacity="0.16"')}
    <path d="M${n2(nail.x - 1.6)} ${n2(nail.y + 1.6)}l5.5 4.4" stroke="${K}" stroke-width="1.8" opacity="0.45" stroke-linecap="round"/>
    <circle cx="${nail.x}" cy="${nail.y}" r="2.4" fill="${K}"/><circle cx="${nail.x + 0.7}" cy="${nail.y - 0.8}" r="0.8" fill="${INK.bone}" opacity="0.6"/></g>`;
}

/** Where the paper has come away above the rail: the plaster, cracked, and a strip of paper hanging loose over it. */
function tornPlaster(r: Rand): string {
  const hole = P(1472, 350, 1488, 338, 1500, 342, 1514, 330, 1530, 334, 1544, 326, 1556, 346, 1550, 368, 1560, 388, 1476, 390, 1468, 372);
  const d = poly(hole, true);
  const cracks = curve(P(1490, 388, 1496, 372, 1494, 362, 1502, 352)) + curve(P(1496, 372, 1508, 366, 1516, 370)) + curve(P(1534, 340, 1530, 356, 1538, 372));
  // The torn edge along the top: the paper's own white where it tore, and its shadow on the plaster.
  const edge = hole.slice(0, 8);
  const flap = P(1514, 330, 1530, 334, 1544, 326, 1546, 334, 1540, 352, 1532, 366, 1526, 362, 1524, 346);
  return `<g class="torn-plaster">
    <path d="${d}" fill="${INK.vellum}" opacity="0.22"/>
    ${lines(shadeIn(hole, 75, 2.4, r, (x, y) => y < 360 || x > 1540), 0.4, INK.umber, ' opacity="0.6"')}
    ${lines(cracks, 0.5, K, ' opacity="0.6"')}
    ${lines(poly(edge.map((p) => pt(p.x + 1.4, p.y + 2))), 2, K, ' opacity="0.45"')}
    ${lines(poly(edge), 0.8, INK.bone, ' opacity="0.4"')}
    ${printed(poly(flap, true), pt(1530, 346), 4, 0.5)}
    ${shape(poly(flap, true), INK.umber, 0.9)}
    <path d="${poly(flap, true)}" fill="${INK.vellum}" opacity="0.12"/>
    ${lines(shadeIn(flap, 20, 1.6, r), 0.4, K, ' opacity="0.5"')}</g>`;
}

/** The Shopkeeper's silhouette, cut in black paper for an oval frame: the hat that keeps going, the ears, the nose. */
function silhouette(r: Rand): string {
  const cx = 474;
  const cy = 76;
  const outer = circlePts(cx, cy, 1, 0, 360, 28).map((p) => pt(cx + (p.x - cx) * 22, cy + (p.y - cy) * 28));
  const inner = outer.map((p) => pt(cx + (p.x - cx) * 0.8, cy + (p.y - cy) * 0.84));
  const head = place(P(
    -12, 22, -11, 14, -6, 10, -5.5, 6, -8.6, 3.6, -10, -1, -9.4, -4.4, -15, -9.6, -8.2, -7.4, -7.2, -8.6, -11.4, -9, -10.2, -10.8,
    -5.2, -11.2, -4.6, -15.4, -3.4, -15.6, -2.6, -19.4, -1.4, -19.6, -0.8, -23.4, 5.4, -23.8, 5.2, -19.8, 6.2, -19.6, 6.8, -15.8, 7.8, -15.6, 8.6, -11.6,
    13.2, -11.6, 12.4, -9.4, 7.4, -8.8, 7, -5.6, 8.4, -2.6, 14.6, 2.2, 12.6, 3.6, 8.6, 3, 8.8, 5, 9.6, 6.2, 7.4, 8.4, 4.2, 9.2, 3.4, 11.4, 8.4, 13.6, 13, 22,
  ), cx, cy + 1, 0.92);
  const cord = `M${cx} 36L${n2(cx - 11)} ${n2(cy - 26)}M${cx} 36L${n2(cx + 11)} ${n2(cy - 26)}`;
  const frame = `${curve([...outer, outer[0]])}Z${curve([...inner, inner[0]])}Z`;
  return `<g class="silhouette" data-toy="portrait">
    ${lines(cord, 0.7, INK.vellum, ' opacity="0.5"')}
    ${printed(`${curve([...outer, outer[0]])}Z`, pt(cx, cy), 6, 0.45)}
    <path d="${curve([...inner, inner[0]])}Z" fill="${INK.vellum}"/>
    ${solid(poly(head, true), K)}
    <path d="${frame}" fill="${INK.brass}" fill-rule="evenodd" stroke="${K}" stroke-width="1.1"/>
    ${lines(shadeIn(outer, -60, 1.8, r, (x, y) => (x - cx) * 0.6 + (y - cy) > 4), 0.45, K, ' opacity="0.7"')}
    ${lines(curve(circlePts(cx, cy, 1, 200, 260, 6).map((p) => pt(cx + (p.x - cx) * 20, cy + (p.y - cy) * 26))), 0.8, INK.gilt, ' opacity="0.5"')}
    <circle cx="${cx}" cy="35" r="1.8" fill="${K}"/>${portraitExtras([[cx + 5, cy - 3]], 1.5, { x: cx, y: cy + 33, s: 1.2 })}</g>`;
}

/** A page torn out of a book and pinned up crooked by one corner: notes on a moth, with a drawing of it. */
function tornPage(r: Rand): string {
  const x0 = 434;
  const y0 = 124;
  // The torn edge, ragged in small straight bites.
  const edge: Pt[] = [];
  for (let i = 0; i <= 14; i++) edge.push(pt(x0 + jit(r) * 1.6 + (i % 2 ? 1.8 : -0.4) + Math.sin(i * 0.9) * 1.4, y0 + 82 - i * (82 / 14)));
  const pts = turn([pt(x0 + 66, y0), pt(x0 + 67, y0 + 82), ...edge], x0 + 62, y0 + 4, -5);
  const at = sheet(pts[pts.length - 1], pts[0], pts[1], pts[2]);
  const m = at(0.52, 0.25);
  const fig = place(P(0.6, -2.4, 3.4, -4.4, 8.4, -5.6, 8.2, -3.4, 6.6, -1.2, 1, 0.6), m.x, m.y, 1.5);
  const figL = fig.map((p) => pt(2 * m.x - p.x, p.y));
  const hind = place(P(0.8, 0.6, 4.4, 0.8, 6.2, 2.6, 4.8, 5, 2.2, 4.6, 0.6, 2.6), m.x, m.y, 1.5);
  const hindL = hind.map((p) => pt(2 * m.x - p.x, p.y));
  const leaders = `M${n2(m.x + 11)} ${n2(m.y - 6)}L${n2(m.x + 20)} ${n2(m.y - 11)}M${n2(m.x - 9)} ${n2(m.y + 5)}L${n2(m.x - 19)} ${n2(m.y + 10)}`;
  const text = writing(at(0.14, 0.5).x, at(0.14, 0.5).y, 50, 5, 6.2, r, 6);
  return `<g class="torn-page">${paper(pts, INK.vellum, r, 6, 1)}
    ${lines(blob(fig) + blob(figL) + blob(hind) + blob(hindL), 0.55, INK.umber)}
    ${lines(`M${n2(m.x)} ${n2(m.y - 5)}L${n2(m.x)} ${n2(m.y + 6)}`, 1.4, INK.umber)}
    ${lines(leaders, 0.4, INK.umber, ' opacity="0.8"')}
    ${lines(text, 0.6, INK.umber, ' opacity="0.75"')}
    ${tack(pts[0].x - 5, pts[0].y + 5, INK.oxblood, 1.9)}</g>`;
}

/** A perpetual-motion wheel, carefully drawn and pinned up, with the weight that spoils it ringed. */
function wheelDiagram(r: Rand): string {
  const x0 = 1464;
  const y0 = 94;
  const pts = turn(P(x0, y0, x0 + 96, y0 + 2, x0 + 95, y0 + 116, x0 + 2, y0 + 114), x0 + 48, y0 + 57, 2.6);
  const at = sheet(pts[0], pts[1], pts[2], pts[3]);
  const c = at(0.48, 0.4);
  const rad = 26;
  let spokes = '';
  let arms = '';
  let weights = '';
  for (let i = 0; i < 8; i++) {
    const a = ((i * 45 - 90) * Math.PI) / 180;
    const rim = pt(c.x + Math.cos(a) * rad, c.y + Math.sin(a) * rad);
    spokes += `M${n2(c.x)} ${n2(c.y)}L${n2(rim.x)} ${n2(rim.y)}`;
    // On the right the arms swing out, on the left they fold in: the overbalance that never balances.
    const out = Math.cos(a) > 0.1 || (i === 0);
    const b = out ? a + 0.25 : a + 2.2;
    const len = out ? 12 : 10;
    const tip = pt(rim.x + Math.cos(b) * len, rim.y + Math.sin(b) * len);
    arms += `M${n2(rim.x)} ${n2(rim.y)}L${n2(tip.x)} ${n2(tip.y)}`;
    weights += `M${n2(tip.x - 2.4)} ${n2(tip.y)}a2.4 2.4 0 1 0 4.8 0a2.4 2.4 0 1 0 -4.8 0Z`;
  }
  const arrow = curve(circlePts(c.x, c.y, rad + 18, -70, 10, 8));
  const tip = circlePts(c.x, c.y, rad + 18, 10, 10, 1)[0];
  const text = writing(at(0.1, 0.8).x, at(0.1, 0.8).y, 74, 3, 6, r, 8);
  return `<g class="wheel-diagram">${paper(pts, INK.vellum, r, 6, 3)}
    ${lines(curve(circlePts(c.x, c.y, rad, 0, 360, 24)), 0.9, INK.umber)}
    ${lines(spokes + arms, 0.5, INK.umber)}
    ${solid(weights, INK.umber)}
    ${lines(`${arrow}M${n2(tip.x - 4)} ${n2(tip.y - 3)}L${n2(tip.x)} ${n2(tip.y)}L${n2(tip.x + 1)} ${n2(tip.y - 5)}`, 0.6, INK.umber, ' stroke-dasharray="2 1.6"')}
    ${lines(curve(circlePts(c.x - 22, c.y + 8, 7, 0, 360, 12)), 0.7, INK.oxblood)}
    ${lines(text, 0.6, INK.umber, ' opacity="0.75"')}
    ${tack(at(0.07, 0.05).x, at(0.07, 0.05).y)}${tack(at(0.93, 0.05).x, at(0.93, 0.05).y)}</g>`;
}

/** The panels below the rail: walnut, each raised field catching the flame on the bevels that face it. */
function wainscot(r: Rand): string {
  const top = RAIL + 34;
  const bottom = TABLE + 30;
  let frames = '';
  let fields = '';
  let litBevels = '';
  let darkBevels = '';
  let grain = '';
  for (let x = 18; x < W; x += 216) {
    const o = P(x, top, x + 190, top, x + 190, bottom, x, bottom);
    const i = P(x + 16, top + 14, x + 174, top + 14, x + 174, bottom, x + 16, bottom);
    frames += roughPoly(o, r, 0.6);
    fields += roughPoly(i, r, 0.5);
    const cx = x + 95;
    const light = lightAt(cx, (top + bottom) / 2);
    const bevel = (a: Pt, b: Pt, c: Pt, d: Pt) => poly([a, b, c, d], true);
    // The flame is below and to one side: the lower bevel and the one facing it are lit, the top one dark.
    const facing = cx < FLAME.x ? bevel(o[1], o[2], i[2], i[1]) : bevel(o[3], o[0], i[0], i[3]);
    const backing = cx < FLAME.x ? bevel(o[3], o[0], i[0], i[3]) : bevel(o[1], o[2], i[2], i[1]);
    if (light > 0.25) litBevels += facing;
    darkBevels += bevel(o[0], o[1], i[1], i[0]) + backing;
    for (let k = 0; k < 5; k++) {
      const gx = x + 30 + k * 30 + jit(r) * 6;
      grain += poly([pt(gx, top + 18), pt(gx + jit(r) * 3, top + 60), pt(gx + jit(r) * 4, bottom - 20), pt(gx + jit(r) * 2, bottom)]);
    }
  }
  return `<rect y="${RAIL}" width="${W}" height="${TABLE - RAIL + 10}" fill="${INK.umber}" opacity="0.62"/>
    ${lines(grain, 0.5, K, ' opacity="0.4"')}
    <path d="${darkBevels}" fill="${K}" opacity="0.4"/>
    <path d="${litBevels}" fill="${INK.gilt}" opacity="0.1"/>
    <path d="${frames}" fill="none" stroke="${K}" stroke-width="2"/>
    <path d="${fields}" fill="none" stroke="${K}" stroke-width="1.3" opacity="0.8"/>`;
}

/**
 * The wall: paper in faded stripes, each broad stripe printed with small moths, smoked toward the
 * ceiling, bleached about the window, damp in the far corner and torn once to the plaster; the rail and
 * the walnut panels below; and what is pinned and hung on it.
 */
export function roomWall(r: Rand): string {
  const moth = nextId('moth');
  const P0 = 68;
  let bands = '';
  let rules = '';
  let seams = '';
  let moths = '';
  for (let k = 0; k * P0 < W + P0; k++) {
    const x = k * P0;
    bands += `M${x + 12} 0H${x + 56}V${RAIL}H${x + 12}Z`;
    rules += `M${x + 2.5} 0V${RAIL}M${x - 2.5} 0V${RAIL}`;
    if (k % 3 === 1) seams += roughLine(x + 9, 0, x + 9, RAIL, r, 0.4, 8);
    for (let j = 0; ; j++) {
      const y = j * P0 + (k % 2 ? P0 / 2 : 0) + 28;
      if (y > RAIL - 10) break;
      // Nothing is printed where the glass is, or where the paper has been torn away.
      if (x + 34 > 1150 && x + 34 < 1452 && y > 40 && y < 372) continue;
      moths += `<use href="#${moth}" x="${x + 34}" y="${y}"/>`;
    }
  }
  // Water came in at the far corner once: its tide marks, one inside another.
  let tide = '';
  for (let k = 0; k < 3; k++) {
    const pts: Pt[] = [];
    for (let i = 0; i <= 12; i++) {
      const a = (i / 12) * Math.PI;
      const rr = (60 - k * 15) * (0.8 + r() * 0.35);
      pts.push(pt(1600 - Math.sin(a) * rr * 1.1 + (k * 4), Math.cos(a) * rr * 0.5 + 6 + Math.sin(a) * rr * 0.95));
    }
    tide += curve(pts);
  }
  const rail = roughPoly(P(0, RAIL, W, RAIL - 3, W, RAIL + 18, 0, RAIL + 20), r, 0.8);
  return `<g class="study-wall">
    <defs><g id="${moth}">${mothMotif()}</g></defs>
    <rect width="${W}" height="${H}" fill="${K}"/>
    <rect width="${W}" height="${RAIL}" fill="${INK.umber}" opacity="0.44"/>
    <path d="${bands}" fill="${INK.vellum}" opacity="0.04"/>
    <path d="${rules}" stroke="${INK.vellum}" stroke-width="0.7" opacity="0.13"/>
    <g opacity="0.13">${moths}</g>
    <path d="${seams}" stroke="${K}" stroke-width="1.4" opacity="0.4" fill="none"/>
    <rect width="${W}" height="70" fill="${K}" opacity="0.18"/>
    <rect width="${W}" height="32" fill="${K}" opacity="0.18"/>
    <path d="M1130 20H1480V392H1130Z" fill="${INK.vellum}" opacity="0.03"/>
    <path d="${tide}" fill="none" stroke="${INK.umber}" stroke-width="2.4" opacity="0.6"/>
    ${tornPlaster(r)}
    ${missingPicture(r, moth)}
    ${calendar(r)}
    ${silhouette(r)}
    ${tornPage(r)}
    ${wheelDiagram(r)}
    ${wainscot(r)}
    <path d="${rail}" transform="translate(0 7)" fill="${K}" opacity="0.5"/>
    <path d="${rail}" fill="${INK.umber}" stroke="${K}" stroke-width="2"/>
    ${lines(roughLine(0, RAIL + 15, W, RAIL + 12, r, 0.6, 24), 1.6, INK.gilt, ' opacity="0.22"')}
    ${lines(roughLine(0, RAIL + 4, W, RAIL + 1, r, 0.6, 24), 1.4, K, ' opacity="0.6"')}
  </g>`;
}

/* ───────────── the shelves ───────────── */

/** The lower shelf's top, where the books stand (study-toys.ts lifts dust from 296 less a book's height). */
const SHELF = 296;
/** The upper shelf's top. */
const UPPER = 147;

type Binding = 'calf' | 'morocco' | 'cloth' | 'vellum' | 'pamphlet' | 'locked';

interface BookSpec {
  w: number;
  h: number;
  tone: string;
  kind: Binding;
  lean?: number;
  /** Raised bands across the spine, at these heights (0 foot to 1 head). */
  bands?: number[];
  chewed?: boolean;
}

/**
 * The eight books that answer a press (study-toys.ts gives each its trick by its place: rise, rock,
 * dust, lever, rise, rock, stand, dust). Each is its own age: old calf with raised bands, morocco
 * chewed at the head, a limp vellum stuffed with slips, a grimoire strapped and padlocked, blue cloth
 * with a feather in it, a pamphlet keeping a leaf, faded green cloth that leans, and a tall red one
 * trailing its ribbon.
 */
const BOOKS: readonly BookSpec[] = [
  { w: 22, h: 104, tone: INK.umber, kind: 'calf', bands: [0.18, 0.32, 0.46, 0.6, 0.74] },
  { w: 30, h: 118, tone: INK.oxblood, kind: 'morocco', bands: [0.24, 0.5, 0.76], chewed: true },
  { w: 14, h: 86, tone: INK.vellum, kind: 'vellum' },
  { w: 36, h: 128, tone: INK.umber, kind: 'locked', bands: [0.14, 0.86] },
  { w: 20, h: 100, tone: INK.lapis, kind: 'cloth' },
  { w: 10, h: 68, tone: INK.bone, kind: 'pamphlet' },
  { w: 24, h: 112, tone: INK.verdigris, kind: 'cloth', lean: 22 },
  { w: 28, h: 126, tone: INK.oxblood, kind: 'morocco', bands: [0.3, 0.44, 0.58, 0.72] },
];

/** One book standing, its spine to the room, and what it has been through. */
function standingBook(i: number, x: number, b: BookSpec, r: Rand): string {
  const { w, h, tone, kind } = b;
  const lean = b.lean ?? 0;
  const base = SHELF;
  /** A place on the spine: `u` across it from the left, `t` up it from the foot. */
  const at = (u: number, t: number) => pt(x + w * u + lean * t, base - h * t);
  const pale = tone === INK.vellum || tone === INK.bone;
  const head = [at(1, 1), at(0.5, 1.012), at(0, 1)];
  let outline: Pt[] = [at(0, 0), at(1, 0), ...head, at(0, 0)];
  let bite = '';
  if (b.chewed) {
    // Something has had the head of this one: a ragged half-moon out of its corner, the pages showing.
    const notch = [at(1, 0.84), at(0.9, 0.85), at(0.84, 0.89), at(0.76, 0.9), at(0.7, 0.95), at(0.6, 0.96), at(0.54, 1.008)];
    outline = [at(0, 0), at(1, 0), ...notch, at(0, 1), at(0, 0)];
    // Under the leather, the boards and the edges of the leaves, gnawed too.
    const pages = [at(1, 0.8), at(1.02, 0.97), at(0.5, 1.012), at(0.58, 0.99), at(0.66, 0.975), at(0.72, 0.94), at(0.8, 0.93), at(0.88, 0.89), at(0.96, 0.87)];
    bite = shape(poly(pages, true), INK.bone, 0.8) + lines(poly([at(0.99, 0.86), at(0.62, 0.995)]) + poly([at(0.99, 0.9), at(0.7, 0.995)]) + poly([at(0.99, 0.94), at(0.8, 0.995)]), 0.35, INK.umber, ' opacity="0.8"')
      + lines(poly(notch), 0.6, K);
  }
  const d = poly(outline.slice(0, -1), true);
  // The spine is round: shade by lines along it, close on the side away from the flame.
  let shade = '';
  const count = kind === 'pamphlet' ? 2 : Math.max(3, Math.round(w / 4.5));
  for (let k = 0; k < count; k++) {
    const u = 0.05 + 0.4 * (k / count) ** 1.5;
    shade += poly([at(u, 0.02 + r() * 0.03), at(u + jit(r) * 0.01, 0.97 - r() * 0.03)]);
  }
  const deep = kind === 'locked' || tone === INK.umber;
  let detail = '';
  let gilt = '';
  let lit = '';
  let dark = '';
  // Raised bands: their lower faces catch the flame, which is below them; their upper faces fall into shade.
  for (const t of b.bands ?? []) {
    dark += poly([at(0.02, t), at(0.98, t)]);
    lit += poly([at(0.06, t - 0.012), at(0.96, t - 0.012)]);
    dark += poly([at(0.04, t + 0.014), at(0.96, t + 0.014)]);
  }
  if (kind === 'calf') {
    // A dark lettering-piece between the first bands, ruled in gilt, and gilt dashes on each band.
    const bandsOf = b.bands ?? [];
    const lp = [at(0.1, bandsOf[3] + 0.02), at(0.9, bandsOf[3] + 0.02), at(0.9, bandsOf[4] - 0.02), at(0.1, bandsOf[4] - 0.02)];
    detail += shape(poly(lp, true), INK.oxblood, 0.7) + lines(poly([at(0.22, (bandsOf[3] + bandsOf[4]) / 2), at(0.78, (bandsOf[3] + bandsOf[4]) / 2)]), 0.8, INK.brass, ' opacity="0.8"');
    for (const t of bandsOf) gilt += poly([at(0.2, t), at(0.8, t)]);
  } else if (kind === 'morocco') {
    // Gilt panels between the bands, and a fleuron in each; on the tall one a paper shelf-mark at the foot.
    const bandsOf = b.bands ?? [];
    for (let k = 0; k < bandsOf.length - 1; k++) {
      const t0 = bandsOf[k] + 0.03;
      const t1 = bandsOf[k + 1] - 0.03;
      gilt += poly([at(0.18, t0), at(0.82, t0), at(0.82, t1), at(0.18, t1)], true);
      const c = at(0.5, (t0 + t1) / 2);
      gilt += `M${n2(c.x)} ${n2(c.y - 2.4)}L${n2(c.x + 2)} ${n2(c.y)}L${n2(c.x)} ${n2(c.y + 2.4)}L${n2(c.x - 2)} ${n2(c.y)}Z`;
    }
    gilt += poly([at(0.08, 0.06), at(0.92, 0.06)]) + poly([at(0.08, 0.95), at(0.92, 0.95)]);
    if (!b.chewed) {
      const tag = [at(0.16, 0.08), at(0.84, 0.08), at(0.84, 0.17), at(0.16, 0.17)];
      detail += shape(poly(tag, true), INK.bone, 0.6) + lines(poly([at(0.3, 0.125), at(0.7, 0.125)]), 0.6, INK.umber);
    }
  } else if (kind === 'cloth') {
    // Publisher's cloth: stamped rules at head and foot, a paper label gone brown, the cloth faded on the spine.
    gilt += poly([at(0.06, 0.07), at(0.94, 0.07)]) + poly([at(0.06, 0.09), at(0.94, 0.09)]) + poly([at(0.06, 0.92), at(0.94, 0.92)]) + poly([at(0.06, 0.94), at(0.94, 0.94)]);
    const label = [at(0.14, 0.62), at(0.86, 0.62), at(0.86, 0.78), at(0.14, 0.78)];
    detail += shape(poly(label, true), INK.vellum, 0.6) + lines(poly([at(0.26, 0.72), at(0.74, 0.72)]) + poly([at(0.3, 0.67), at(0.62, 0.67)]), 0.55, INK.umber);
    detail += `<path d="${poly([at(0.3, 0.12), at(0.7, 0.12), at(0.7, 0.88), at(0.3, 0.88)], true)}" fill="${INK.bone}" opacity="0.07"/>`;
  } else if (kind === 'vellum') {
    // Limp vellum, its title written down the spine by hand and its thongs laced through at head and foot.
    detail += lines(poly([at(0.5, 0.3), at(0.5, 0.74)]), 0.6, INK.umber) + lines(poly([at(0.32, 0.36), at(0.32, 0.6)]), 0.5, INK.umber, ' opacity="0.7"');
    dark += poly([at(0.1, 0.9), at(0.9, 0.9)]) + poly([at(0.1, 0.1), at(0.9, 0.1)]);
    detail += `<path d="${poly([at(0, 0.5), at(1, 0.48), at(1, 0.56), at(0, 0.58)], true)}" fill="${INK.umber}" opacity="0.12"/>`;
  } else if (kind === 'pamphlet') {
    // Paper wrappers, creased, the spine split.
    dark += poly([at(0.4, 0.04), at(0.46, 0.4), at(0.38, 0.7), at(0.42, 0.96)]);
  } else if (kind === 'locked') {
    // The grimoire: brass bosses at head and foot, a strap round it and a padlock that nobody has the key to.
    for (const t of [0.07, 0.93]) {
      const c = at(0.5, t);
      detail += `<circle cx="${n2(c.x)}" cy="${n2(c.y)}" r="2.6" fill="${INK.brass}" stroke="${K}" stroke-width="0.7"/><circle cx="${n2(c.x + 0.8)}" cy="${n2(c.y - 0.8)}" r="0.8" fill="${INK.gilt}" opacity="0.7"/>`;
    }
    const strap = [at(-0.04, 0.46), at(1.04, 0.45), at(1.04, 0.53), at(-0.04, 0.54)];
    detail += shape(poly(strap, true), INK.umber, 0.8) + `<path d="${poly(strap, true)}" fill="${K}" opacity="0.35"/>`;
    const hasp = at(0.5, 0.495);
    detail += `<path d="M${n2(hasp.x - 3.6)} ${n2(hasp.y - 4.6)}h7.2v9.2h-7.2Z" fill="${INK.brass}" stroke="${K}" stroke-width="0.8"/>`;
    // The lock hangs below the hasp on its shackle.
    const lock = pt(hasp.x + 0.6, hasp.y + 13);
    detail += lines(`M${n2(lock.x - 3.2)} ${n2(lock.y - 3)}C${n2(lock.x - 3.4)} ${n2(lock.y - 10)} ${n2(lock.x + 3.6)} ${n2(lock.y - 10)} ${n2(lock.x + 3.4)} ${n2(lock.y - 3)}`, 1.6, K)
      + lines(`M${n2(lock.x - 3.2)} ${n2(lock.y - 3)}C${n2(lock.x - 3.4)} ${n2(lock.y - 10)} ${n2(lock.x + 3.6)} ${n2(lock.y - 10)} ${n2(lock.x + 3.4)} ${n2(lock.y - 3)}`, 0.7, INK.brass)
      + shape(`M${n2(lock.x - 5.2)} ${n2(lock.y - 3.4)}h10.4v7.2q0 3.4 -5.2 3.4q-5.2 0 -5.2 -3.4Z`, INK.brass, 0.9)
      + `<path d="M${n2(lock.x)} ${n2(lock.y)}v3" stroke="${K}" stroke-width="1.2" stroke-linecap="round"/><circle cx="${n2(lock.x)}" cy="${n2(lock.y - 0.4)}" r="1.1" fill="${K}"/>`
      + lines(`M${n2(lock.x + 3.2)} ${n2(lock.y - 2)}v5`, 0.7, INK.gilt, ' opacity="0.7"');
    gilt += poly([at(0.12, 0.2), at(0.88, 0.2), at(0.88, 0.8), at(0.12, 0.8)], true);
  }
  // What sticks out of the top.
  let above = '';
  const top = (u: number) => at(u, 1);
  if (i === 2) {
    // Slips of paper, three, at three angles.
    for (const [u, hh, tilt] of [[0.25, 11, -0.18], [0.55, 7, 0.08], [0.8, 14, 0.22]] as const) {
      const a = top(u);
      const pts = [pt(a.x - 2.2, a.y + 2), pt(a.x - 2.2 + tilt * hh, a.y - hh), pt(a.x + 2.4 + tilt * hh, a.y - hh + 0.6), pt(a.x + 2.4, a.y + 2)];
      above += shape(poly(pts, true), INK.bone, 0.7) + lines(poly([pt(a.x - 0.8 + tilt * hh * 0.6, a.y - hh * 0.6), pt(a.x + 1.2 + tilt * hh * 0.6, a.y - hh * 0.6)]), 0.35, INK.umber);
    }
  }
  if (i === 4) {
    // A feather for a bookmark, its vane combed back by the shelf above.
    const a = top(0.62);
    const shaft = [pt(a.x, a.y + 4), pt(a.x - 2, a.y - 10), pt(a.x - 7, a.y - 22), pt(a.x - 14, a.y - 31)];
    let barbs = '';
    for (let k = 1; k < 9; k++) {
      const t = k / 9;
      const q = shaft[1].x + (shaft[3].x - shaft[1].x) * t;
      const qy = shaft[1].y + (shaft[3].y - shaft[1].y) * t;
      const len = 5.5 * Math.sin(Math.PI * (0.25 + t * 0.7));
      barbs += `M${n2(q)} ${n2(qy)}l${n2(len * 0.95)} ${n2(len * 0.15 + 1.5)}M${n2(q)} ${n2(qy)}l${n2(-len * 0.5)} ${n2(len * 0.55 + 1)}`;
    }
    const vane = [pt(a.x - 1, a.y - 6), pt(a.x + 4.6, a.y - 12), pt(a.x - 2, a.y - 26), pt(a.x - 13, a.y - 32), pt(a.x - 9, a.y - 20), pt(a.x - 4.6, a.y - 8)];
    above += `<path d="${blob(vane)}" fill="${INK.bone}" stroke="${K}" stroke-width="0.8"/>` + lines(barbs, 0.4, INK.umber, ' opacity="0.8"') + lines(curve(shaft), 0.9, INK.umber);
  }
  if (i === 5) {
    // A pressed leaf, half out of the pamphlet.
    const a = top(0.55);
    const leaf = [pt(a.x - 1.6, a.y + 3), pt(a.x - 5.6, a.y - 6), pt(a.x - 3.4, a.y - 15), pt(a.x + 1.6, a.y - 20), pt(a.x + 4.8, a.y - 12), pt(a.x + 3, a.y - 2), pt(a.x + 1.4, a.y + 3)];
    const vein = curve([pt(a.x, a.y + 3), pt(a.x - 0.4, a.y - 8), pt(a.x + 1.2, a.y - 18)]);
    above += `<path d="${blob(leaf)}" fill="${INK.verdigris}" stroke="${K}" stroke-width="0.8"/><path d="${blob(leaf)}" fill="${INK.vellum}" opacity="0.35"/>`
      + lines(`${vein}M${n2(a.x - 0.2)} ${n2(a.y - 4)}l-3.4 -3M${n2(a.x - 0.2)} ${n2(a.y - 9)}l-3 -3.4M${n2(a.x + 0.3)} ${n2(a.y - 6)}l3 -3M${n2(a.x + 0.6)} ${n2(a.y - 11)}l2.6 -3`, 0.4, INK.umber);
  }
  let below = '';
  if (i === 7) {
    // The ribbon, trailing out from under it and over the shelf's edge.
    const a = at(0.62, 0);
    const rib = [pt(a.x, a.y - 1), pt(a.x + 1, a.y + 9), pt(a.x - 1.5, a.y + 22), pt(a.x + 0.5, a.y + 33)];
    const tip = rib[3];
    below = lines(curve(rib), 4.2, K) + lines(curve(rib), 2.8, INK.oxblood)
      + shape(`M${n2(tip.x - 1.6)} ${n2(tip.y - 1)}L${n2(tip.x - 1.8)} ${n2(tip.y + 4.4)}L${n2(tip.x)} ${n2(tip.y + 2)}L${n2(tip.x + 1.8)} ${n2(tip.y + 4.6)}L${n2(tip.x + 1.6)} ${n2(tip.y - 1)}Z`, INK.oxblood, 0.6);
  }
  const ink = pale ? INK.umber : K;
  const c = at(0.5, 0.5);
  // A second set of lines across the shadow side, the way an engraver deepens a round thing.
  let cross = '';
  for (let k = 0; k < Math.round(h / 7); k++) {
    const t = 0.04 + (k / Math.round(h / 7)) * 0.92;
    cross += poly([at(0.03, t), at(0.2 + r() * 0.06, t + 0.035)]);
  }
  // Rubbed corners and a scuff or two, where hands have taken it down for a century.
  const rub = poly([at(0.82, 0.985), at(0.97, 0.96)]) + poly([at(0.04, 0.02), at(0.18, 0.012)]) + poly([at(0.55 + r() * 0.2, 0.3 + r() * 0.3), at(0.62 + r() * 0.2, 0.31 + r() * 0.3)]);
  const body = `${printed(d, c, 6, 0.45)}
    ${bite}${shape(d, tone, 1.5)}
    ${lines(shade, deep ? 0.6 : 0.5, ink, ` opacity="${pale ? 0.45 : 0.6}"`)}
    ${lines(poly([at(0.04, 0.03), at(0.04, 0.97)]), 1, ink, ' opacity="0.5"')}
    ${lines(cross, 0.4, ink, ` opacity="${pale ? 0.35 : 0.5}"`)}
    ${lines(rub, 0.9, pale ? INK.umber : INK.vellum, ' opacity="0.35"')}
    ${lines(dark, 0.7, K, ' opacity="0.7"')}
    ${lines(lit, 0.5, INK.bone, ' opacity="0.3"')}
    ${detail}
    ${lines(gilt, 0.7, pale ? INK.umber : INK.brass, ' opacity="0.75"')}
    ${lines(poly([at(0.93, 0.04), at(0.93, 0.96)]), 0.8, INK.gilt, ' opacity="0.28"')}`;
  return `<g class="study-book" data-toy="book" data-book="${i}" data-x="${x.toFixed(1)}" data-w="${w.toFixed(1)}" data-h="${h.toFixed(1)}" data-lean="${lean.toFixed(2)}" style="transform-origin:${(x + w / 2).toFixed(1)}px ${base}px">${below}${body}${above}</g>`;
}

/**
 * A book lying flat, seen from the front: its spine or its fore-edge to the room, `w` long and `t`
 * thick, its foot at y. Spines show their bands; fore-edges their pages.
 */
function lyingBook(x: number, y: number, w: number, t: number, tone: string, edge: boolean, r: Rand): string {
  const pts = P(x, y, x + w, y, x + w, y - t, x, y - t);
  const d = roughPoly(pts, r, 0.3);
  let inner = '';
  if (edge) {
    // The fore-edge: boards above and below, the pages between them, ruled fine.
    const boards = `<path d="${poly(P(x, y, x + w, y, x + w, y - 2.2, x, y - 2.2), true)}${poly(P(x, y - t + 2.2, x + w, y - t + 2.2, x + w, y - t, x, y - t), true)}" fill="${tone}"/>`;
    let leaves = '';
    for (let k = 1; k < 5; k++) leaves += `M${n2(x + 2)} ${n2(y - 2.2 - ((t - 4.4) * k) / 5)}H${n2(x + w - 2 - r() * 4)}`;
    inner = `<path d="${poly(P(x + 1, y - 2.2, x + w - 1, y - 2.2, x + w - 1, y - t + 2.2, x + 1, y - t + 2.2), true)}" fill="${INK.bone}"/>${boards}${lines(leaves, 0.35, INK.umber, ' opacity="0.7"')}`;
    return `${printed(d, pt(x + w / 2, y - t / 2), 6, 0.45)}${inner}<path d="${d}" fill="none" stroke="${K}" stroke-width="1.3"/>`;
  }
  let bands = '';
  for (let k = 1; k < 4; k++) bands += `M${n2(x + (w * k) / 4)} ${n2(y - 1)}V${n2(y - t + 1)}`;
  const shadeLines = `M${n2(x + 2)} ${n2(y - 1.2)}H${n2(x + w - 2)}M${n2(x + 3)} ${n2(y - 2.6)}H${n2(x + w - 3)}`;
  return `${printed(d, pt(x + w / 2, y - t / 2), 6, 0.45)}${shape(d, tone, 1.3)}${lines(bands, 0.7, K, ' opacity="0.6"')}${lines(shadeLines, 0.5, K, ' opacity="0.55"')}
    ${lines(`M${n2(x + 3)} ${n2(y - t + 1.6)}H${n2(x + w - 3)}`, 0.6, INK.brass, ' opacity="0.6"')}`;
}

/** The robin, stuffed long ago, on its own turned plinth, wearing a pair of spectacles it does not need. */
function robin(r: Rand): string {
  const plinth = P(86, 110, 124, 110, 122, 104, 88, 104);
  const body = P(90, 86, 101, 80, 113, 81, 121, 89, 120, 99, 112, 105, 100, 106, 91, 101, 86, 94);
  const tail = P(91, 93, 77, 96, 73, 101, 76, 103, 90, 101);
  const breast = P(113, 82, 121, 88, 121, 98, 114, 104, 108, 100, 108, 90);
  const wing = P(93, 88, 104, 86, 110, 92, 106, 100, 96, 101, 90, 96);
  const headC = pt(116, 77);
  const beak = P(123, 75.6, 130.5, 77.6, 123.4, 79.6);
  const eye = pt(118.2, 75.6);
  let feathers = '';
  for (let k = 0; k < 4; k++) feathers += curve([pt(95 + k * 3, 90 + k * 2), pt(99 + k * 3, 94 + k * 2), pt(101 + k * 3.2, 99 + k * 0.6)]);
  const belly = shadeIn(body, 80, 1.5, r, (x, y) => x < 104 || y > 101);
  return `<g class="robin">
    ${printed(blob(body), pt(104, 92), 6, 0.4)}
    ${shape(poly(plinth, true), INK.umber, 1.1)}${lines(`M88 106.6H122`, 0.5, INK.brass, ' opacity="0.6"')}
    ${lines('M101 105.5L100 110M108 105.5L109 110M98 110h5M106 110h5', 0.8, K)}
    ${shape(blob(tail), INK.umber, 1)}
    ${shape(blob(body), INK.umber, 1.2)}
    <path d="${blob(body)}" fill="${INK.brass}" opacity="0.28"/>
    ${shape(blob(breast), INK.oxblood, 0.8)}
    ${lines(belly, 0.45, K, ' opacity="0.65"')}
    ${shape(blob(wing), INK.umber, 0.8)}${lines(feathers, 0.45, K, ' opacity="0.8"')}
    ${shape(`M${headC.x - 8.6} ${headC.y}a8.6 8.6 0 1 0 17.2 0a8.6 8.6 0 1 0 -17.2 0Z`, INK.umber, 1.1)}
    <path d="M${headC.x - 8} ${headC.y}a8 8 0 0 1 14 -5" fill="${INK.brass}" opacity="0.25"/>
    <path d="M${headC.x + 2} ${headC.y + 4}q4 0 6.6 -3.2q1 4 -2 7.4q-3 1 -4.6 -4.2Z" fill="${INK.oxblood}"/>
    ${shape(poly(beak, true), INK.umber, 0.8)}
    <circle cx="${eye.x}" cy="${eye.y}" r="1.5" fill="${K}"/><circle cx="${eye.x + 0.5}" cy="${eye.y - 0.5}" r="0.5" fill="${INK.bone}"/>
    ${lines(`M${eye.x - 3} ${eye.y - 0.6}a3 3 0 1 0 6 0a3 3 0 1 0 -6 0M${eye.x + 3} ${eye.y - 0.8}q1.6 -1 3.2 0M${eye.x + 6.2} ${eye.y - 0.4}a2.4 2.4 0 1 0 4.8 0a2.4 2.4 0 1 0 -4.8 0M${eye.x - 3} ${eye.y - 1}L${eye.x - 8.6} ${eye.y - 2.4}`, 0.7, INK.brass)}
    ${lines(`M${eye.x - 1.6} ${eye.y - 2.2}q1 -0.8 2.2 -0.6`, 0.5, INK.bone, ' opacity="0.8"')}
    ${shape('M92 104.6h18v4.6h-18Z', INK.bone, 0.5)}${lines('M95 106.9h11', 0.4, INK.umber)}
    </g>`;
}

/** A seahorse in spirit, peaceful in its jar, with a paper label pasted on the glass. */
function specimenJar(r: Rand): string {
  const jx = 194;
  const jar = P(jx - 19, 147, jx + 19, 147, jx + 20, 100, jx + 15, 93, jx + 13, 87, jx - 13, 87, jx - 15, 93, jx - 20, 100);
  const liquid = P(jx - 18, 146, jx + 18, 146, jx + 18.6, 101, jx - 18.6, 101);
  // In profile, snout to the right: the crown, the long snout, the belly bowed forward, the tail curled under.
  const o = pt(jx - 4, 101.6);
  const s1 = 1.08;
  const body = place(P(0, -1, 2, -2.6, 3.6, 0.4, 5.2, 1.6, 10.6, 2.4, 12.2, 3.6, 11, 5.1, 5.6, 5.3, 4.8, 7.4, 6.6, 11, 8.6, 16, 8.2, 21, 6, 25.4, 2.8, 28, 0, 28.4, -1.8, 25, -3.8, 20, -4.2, 15, -2.8, 10.4, -3.6, 7, -3.2, 3, -1.4, 0.6), o.x, o.y, s1);
  const tail = place(P(1.4, 27.6, -0.6, 31.6, 0.4, 35.4, 3.6, 36.6, 5.6, 34.6, 4.6, 32.2, 2.6, 32.6, 2.8, 34.2), o.x, o.y, s1);
  const fin = place(P(-3.8, 13, -8.4, 15, -8, 19.6, -4, 20.4), o.x, o.y, s1);
  let ridges = '';
  for (let k = 0; k < 7; k++) {
    const y = 9 + k * 2.6;
    const half = 3.6 + Math.sin((k / 6) * Math.PI) * 2.6;
    ridges += `M${n2(o.x + (-2.6 - half * 0.25) * s1)} ${n2(o.y + y * s1)}q${n2(half * 0.9 * s1)} ${n2(0.9 * s1)} ${n2(half * 1.8 * s1)} ${n2(-0.2 * s1)}`;
  }
  const eye = pt(o.x + 2.6 * s1, o.y + 2.2 * s1);
  const label = P(jx - 15, 134, jx + 15, 134, jx + 15, 145, jx - 15, 145);
  return `<g class="specimen">
    ${printed(poly(jar, true), pt(jx, 117), 6, 0.42)}
    <path d="${poly(liquid, true)}" fill="${INK.verdigris}" opacity="0.4"/>
    <path d="${poly(jar, true)}" fill="${INK.bone}" opacity="0.05"/>
    ${shape(poly(fin, true), INK.vellum, 0.6)}${lines(`M${n2(fin[0].x - 0.6)} ${n2(fin[0].y + 1.4)}l-3.6 1.4M${n2(fin[0].x - 0.6)} ${n2(fin[0].y + 3.6)}l-3.6 1M${n2(fin[0].x - 0.4)} ${n2(fin[0].y + 5.6)}l-3.4 0.4`, 0.35, INK.umber)}
    ${lines(curve(tail), 3.4, K)}${lines(curve(tail), 2, INK.vellum)}
    ${shape(blob(body), INK.vellum, 0.9)}
    ${lines(shadeIn(body, 70, 1.4, r, (x) => x < o.x + 1), 0.4, INK.umber, ' opacity="0.8"')}
    ${lines(ridges, 0.45, INK.umber)}
    <circle cx="${n2(eye.x)}" cy="${n2(eye.y)}" r="1" fill="${K}"/>
    ${lines(`M${jx - 18.4} 101.2Q${jx} 103 ${jx + 18.4} 101.2`, 0.6, INK.bone, ' opacity="0.45"')}
    ${shape(poly(label, true), INK.bone, 0.7)}${lines(writing(jx - 12, 138.2, 24, 2, 3.8, r), 0.5, INK.umber)}
    <path d="${poly(jar, true)}" fill="none" stroke="${K}" stroke-width="1.4"/>
    ${lines(`M${jx + 15.6} 104Q${jx + 17.6} 118 ${jx + 16} 130`, 1.4, INK.bone, ' opacity="0.42"')}${lines(`M${jx - 15} 104Q${jx - 16.4} 112 ${jx - 15.6} 120`, 0.8, INK.bone, ' opacity="0.28"')}
    ${shape(poly(P(jx - 15, 87, jx + 15, 87, jx + 14, 79, jx - 14, 79), true), INK.oxblood, 1)}
    ${lines(`M${jx - 14} 83.4C${jx - 8} 86 ${jx} 81 ${jx + 8} 85.4S${jx + 13} 82 ${jx + 14.4} 84`, 0.7, K, ' opacity="0.6"')}
    ${lines(`M${jx - 13} 80.6H${jx + 13}`, 0.5, INK.gilt, ' opacity="0.3"')}</g>`;
}

/** A single stone, kept under a bell jar on a velvet cushion with a tag on a thread, as if it were a saint's bone. */
function bellJar(r: Rand): string {
  const cx = 252;
  const dome = `M${cx - 25} 139V96C${cx - 25} 67 ${cx + 25} 67 ${cx + 25} 96V139Z`;
  const base = P(cx - 32, 147, cx + 32, 147, cx + 29, 139, cx - 29, 139);
  const cushion = P(cx - 16, 138, cx - 18, 131, cx - 10, 127.6, cx + 10, 127.6, cx + 18, 131, cx + 16, 138);
  const tagPts = P(cx + 8, 130, cx + 18, 127, cx + 20, 133, cx + 10, 136);
  return `<g class="bell-jar">
    ${printed(dome, pt(cx, 110), 6, 0.36)}
    ${shape(poly(base, true), INK.umber, 1.2)}${lines(`M${cx - 28} 141.2H${cx + 28}`, 0.6, INK.brass, ' opacity="0.5"')}
    ${lines(shadeIn(base, 90, 2, r, (x) => x < cx - 8), 0.45, K, ' opacity="0.6"')}
    ${shape(blob(cushion), INK.verdigris, 1)}
    ${lines(shadeIn(cushion, 70, 1.5, r, (x, y) => x < cx - 4 || y > 135), 0.4, K, ' opacity="0.65"')}
    ${lines(`M${cx - 6} 129.4q6 -1.6 12 0`, 0.6, INK.bone, ' opacity="0.35"')}
    ${lines(`M${cx - 16.4} 137.6l-2.6 4.4M${cx - 16.4} 137.6l-0.6 5M${cx + 16.4} 137.6l2.6 4.4M${cx + 16.4} 137.6l0.6 5`, 0.8, INK.brass)}
    ${gem('red', cx - 1, 123, 6.6, 0.5)}
    ${lines(`M${cx + 3} 121Q${cx + 7} 122 ${cx + 9} 130`, 0.4, INK.vellum)}
    ${shape(poly(tagPts, true), INK.bone, 0.6)}${lines(`M${cx + 11.5} 131.8l6 -1.8`, 0.4, INK.umber)}
    <path d="${dome}" fill="${INK.bone}" opacity="0.06"/>
    <path d="${dome}" fill="none" stroke="${K}" stroke-width="1.3"/>
    ${lines(`M${cx + 19} 92C${cx + 20} 100 ${cx + 20} 118 ${cx + 19} 132`, 1.6, INK.bone, ' opacity="0.42"')}
    ${lines(`M${cx + 11} 75C${cx + 16} 78 ${cx + 19} 83 ${cx + 20} 88`, 1, INK.bone, ' opacity="0.4"')}
    ${lines(`M${cx - 18} 100C${cx - 19} 110 ${cx - 19} 120 ${cx - 18} 128`, 0.7, INK.bone, ' opacity="0.22"')}
    ${shape(`M${cx - 3} 71.6a3 3 0 1 1 6 0Z`, INK.bone, 0.8, ' fill-opacity="0.3"')}</g>`;
}

/** A star chart, folded in three and stood against the wall, its stars and its joining lines broken at the folds. */
function starChart(r: Rand): string {
  const y1 = 147;
  const y0 = 92;
  const xs = [288, 304, 312, 328];
  const panels = [
    P(xs[0], y1, xs[1], y1 - 1, xs[1], y0 + 1, xs[0], y0 + 3),
    P(xs[1], y1 - 1, xs[2], y1 - 3, xs[2], y0 - 1, xs[1], y0 + 1),
    P(xs[2], y1 - 3, xs[3], y1 - 2, xs[3], y0, xs[2], y0 - 1),
  ];
  let stars = '';
  let joins = '';
  const pts: Pt[] = [];
  for (let k = 0; k < 16; k++) {
    const p = k < 8 ? pt(xs[0] + 2 + r() * 14, y0 + 6 + r() * 46) : pt(xs[2] + 2 + r() * 14, y0 + 4 + r() * 46);
    pts.push(p);
    stars += `M${n2(p.x)} ${n2(p.y)}h0.01`;
  }
  joins += poly([pts[0], pts[3], pts[5], pts[2]]) + poly([pts[9], pts[11], pts[14]]) + poly([pts[12], pts[10]]);
  const arcs = curve(circlePts(xs[0] - 30, y0 + 60, 44, -60, 10, 8)) + curve(circlePts(xs[3] + 40, y0 + 20, 32, 120, 200, 8));
  return `<g class="star-chart">
    ${printed(poly(panels[0], true) + poly(panels[2], true), pt(308, 120), 5, 0.4)}
    ${panels.map((p, k) => shape(poly(p, true), k === 1 ? INK.vellum : INK.bone, 0.9)).join('')}
    <path d="${poly(panels[1], true)}" fill="${K}" opacity="0.3"/>
    ${lines(shadeIn(panels[1], 80, 1.4, r), 0.4, K, ' opacity="0.5"')}
    ${lines(arcs, 0.4, INK.lapis, ' opacity="0.6"')}
    ${lines(joins, 0.4, INK.lapis)}
    ${dots(stars, 1.7, INK.lapis)}</g>`;
}

/** A tin of pins with its lid off and leaning on it, the pins every way up. */
function pinTin(r: Rand): string {
  const x = 318;
  const y = 147;
  const body = `M${x - 11} ${y - 10}V${y - 1.6}C${x - 11} ${y + 1.2} ${x + 11} ${y + 1.2} ${x + 11} ${y - 1.6}V${y - 10}Z`;
  const rim = `M${x - 11} ${y - 10}a11 3 0 1 0 22 0a11 3 0 1 0 -22 0Z`;
  let pins = '';
  let heads = '';
  const colors = [INK.oxblood, INK.bone, INK.lapis, INK.bone, INK.oxblood, INK.verdigris];
  for (let k = 0; k < 6; k++) {
    const px = x - 8 + k * 3.2 + jit(r) * 0.6;
    const top = pt(px + jit(r) * 3.4, y - 16 - r() * 5);
    pins += `M${n2(px)} ${n2(y - 10)}L${n2(top.x)} ${n2(top.y)}`;
    heads += `<circle cx="${n2(top.x)}" cy="${n2(top.y)}" r="1.2" fill="${colors[k]}" stroke="${K}" stroke-width="0.45"/>`;
  }
  // The lid, on its edge against the tin's side.
  const lid = `M${x + 9} ${y}C${x + 8} ${y - 8} ${x + 12} ${y - 16} ${x + 16} ${y - 15}C${x + 19} ${y - 13} ${x + 18} ${y - 4} ${x + 15} ${y}Z`;
  return `<g class="pin-tin">
    ${printed(body, pt(x, y - 6), 5, 0.4)}
    ${lines(pins, 0.5, INK.vellum)}${heads}
    ${shape(body, INK.brass, 1)}
    ${lines(shadeIn(P(x - 11, y - 10, x + 11, y - 10, x + 11, y, x - 11, y), 90, 1.4, r, (px) => px < x - 2), 0.45, K, ' opacity="0.55"')}
    <path d="${rim}" fill="${K}" opacity="0.6" stroke="${K}" stroke-width="0.9"/>
    ${dots(`M${x - 6} ${y - 5}h0.01M${x - 8} ${y - 3}h0.01M${x + 4} ${y - 4}h0.01`, 1.2, INK.oxblood, ' opacity="0.7"')}
    ${shape(lid, INK.brass, 0.9)}${lines(`M${x + 11} ${y - 2}C${x + 11} ${y - 8} ${x + 13} ${y - 12} ${x + 15.6} ${y - 12.6}`, 0.6, INK.umber)}
    ${lines(`M${x + 16.4} ${y - 12}C${x + 17} ${y - 8} ${x + 16.4} ${y - 4} ${x + 15} ${y - 1}`, 0.6, INK.gilt, ' opacity="0.5"')}</g>`;
}

/** The reading glass, lying across the stack of books on the lower shelf. */
function magnifier(r: Rand): string {
  const c = pt(336, 252.6);
  void r;
  return `<g class="magnifier">
    <path d="M${c.x - 13} ${c.y + 3}a13 5 0 1 0 26 0a13 5 0 1 0 -26 0Z" fill="${K}" opacity="0.35"/>
    ${lines(`M${c.x - 12} ${c.y + 1}L${c.x - 22} ${c.y + 2.6}`, 3.2, K)}${lines(`M${c.x - 12} ${c.y + 1}L${c.x - 22} ${c.y + 2.6}`, 1.8, INK.brass)}
    ${shape(`M${c.x - 22} ${c.y + 0.4}L${c.x - 44} ${c.y + 3}Q${c.x - 47} ${c.y + 5.2} ${c.x - 44} ${c.y + 7}L${c.x - 22} ${c.y + 5}Z`, INK.umber, 1)}
    ${lines(`M${c.x - 30} ${c.y + 1.6}v4.6M${c.x - 37} ${c.y + 2.4}v4.4`, 0.6, K, ' opacity="0.7"')}
    <path d="M${c.x - 13} ${c.y}a13 5.6 0 1 0 26 0a13 5.6 0 1 0 -26 0Z" fill="${INK.bone}" opacity="0.14" stroke="${K}" stroke-width="2.6"/>
    <path d="M${c.x - 13} ${c.y}a13 5.6 0 1 0 26 0a13 5.6 0 1 0 -26 0Z" fill="none" stroke="${INK.brass}" stroke-width="1.3"/>
    ${lines(`M${c.x + 2} ${c.y - 3.6}q6 0.6 8.6 3`, 0.8, INK.bone, ' opacity="0.6"')}</g>`;
}

/** The jar of loose stones that rattles: wide-mouthed glass, a ground stopper, and a tag tied at its neck. */
function stoneJar(r: Rand): string {
  const jar = P(340, 296, 400, 296, 403, 240, 396, 230, 392, 222, 348, 222, 344, 230, 337, 240);
  const stones: [Color, number, number, number][] = [
    ['red', 350, 287, 6.4], ['blue', 365, 288, 6.2], ['green', 380, 287, 6.4], ['red', 393, 288, 5.6],
    ['green', 357, 276, 6], ['blue', 372, 275, 6.2], ['red', 387, 276, 6],
    ['blue', 350, 265, 5.8], ['red', 364, 264, 6], ['green', 379, 263.6, 6],
  ];
  const stopper = P(347, 222, 393, 222, 391, 214, 349, 214);
  const knob = `M362 214q-1 -8 8 -8q9 0 8 8Z`;
  return `<g class="study-jar" data-toy="jar" style="transform-origin:382px 296px"><g transform="translate(12 0)">
    ${printed(poly(jar, true), pt(370, 260), 6, 0.42)}
    <path d="${poly(jar, true)}" fill="${INK.verdigris}" opacity="0.22"/>
    ${stones.map(([color, x, y, size]) => gem(color, x + jit(r) * 0.6, y, size, 0.3)).join('')}
    <path d="${poly(jar, true)}" fill="none" stroke="${K}" stroke-width="1.6"/>
    ${lines('M396 238Q399 262 397 290', 1.8, INK.bone, ' opacity="0.4"')}${lines('M344 240Q342 252 343 262', 1, INK.bone, ' opacity="0.25"')}
    ${lines('M345 231Q370 236 395 231', 0.6, K, ' opacity="0.5"')}
    ${shape(poly(stopper, true), INK.vellum, 1.2)}<path d="${poly(stopper, true)}" fill="${K}" opacity="0.3"/>
    ${shape(knob, INK.vellum, 1.1)}${lines('M373 208.6q3 1 3.4 4', 0.7, INK.bone, ' opacity="0.7"')}
    ${lines('M393 226q8 4 9 14', 0.5, INK.vellum)}
    ${shape(poly(P(399, 238, 409, 236, 411, 247, 401, 249), true), INK.bone, 0.6)}${lines('M402.4 243l6 -1.2', 0.4, INK.umber)}</g></g>`;
}

/** The hourglass that turns: walnut ends, three turned posts, and the sand half run through. */
function hourglass(r: Rand): string {
  const g = 213;
  const cx = 445;
  const mid = g + 41.5;
  const glass = `M${cx - 15} ${g + 10}C${cx - 16} ${g + 26} ${cx - 3} ${mid - 6} ${cx - 2} ${mid}C${cx - 3} ${mid + 6} ${cx - 16} ${g + 57} ${cx - 15} ${g + 73}H${cx + 15}C${cx + 16} ${g + 57} ${cx + 3} ${mid + 6} ${cx + 2} ${mid}C${cx + 3} ${mid - 6} ${cx + 16} ${g + 26} ${cx + 15} ${g + 10}Z`;
  const heap = `M${cx - 14} ${g + 72}C${cx - 10} ${g + 62} ${cx - 3} ${g + 58} ${cx} ${g + 57}C${cx + 3} ${g + 58} ${cx + 10} ${g + 62} ${cx + 14} ${g + 72}Z`;
  const left = `M${cx - 11} ${g + 26}C${cx - 8} ${g + 30} ${cx - 4} ${g + 32} ${cx} ${g + 33}C${cx + 4} ${g + 32} ${cx + 8} ${g + 30} ${cx + 11} ${g + 26}C${cx + 9} ${g + 34} ${cx + 3} ${mid - 7} ${cx} ${mid - 3}C${cx - 3} ${mid - 7} ${cx - 9} ${g + 34} ${cx - 11} ${g + 26}Z`;
  const plate = (y: number) => P(cx - 24, y, cx + 24, y, cx + 24, y + 9, cx - 24, y + 9);
  const post = (x: number) => `M${x} ${g + 9}C${x - 2} ${g + 20} ${x + 2} ${g + 30} ${x} ${mid}C${x - 2} ${g + 54} ${x + 2} ${g + 64} ${x} ${g + 74}`;
  return `<g class="study-hourglass" data-toy="hourglass" style="transform-origin:${cx + 8}px ${mid}px"><g transform="translate(8 0)">
    ${printed(glass, pt(cx, mid), 6, 0.4)}
    ${lines(post(cx - 6), 4.6, K)}${lines(post(cx - 6), 2.6, INK.umber)}
    <path d="${glass}" fill="${INK.bone}" opacity="0.08"/>
    <path d="${heap}" fill="${INK.vellum}"/>${lines(shadeIn(P(cx - 14, g + 72, cx, g + 57, cx + 14, g + 72), 0, 1.4, r, (x) => x < cx - 3), 0.4, INK.umber, ' opacity="0.8"')}
    <path d="${left}" fill="${INK.vellum}"/>
    ${lines(`M${cx} ${mid - 3}V${g + 57}`, 0.9, INK.vellum)}
    <path d="${glass}" fill="none" stroke="${K}" stroke-width="1.3"/>
    ${lines(`M${cx + 9} ${g + 15}Q${cx + 11} ${g + 24} ${cx + 5} ${mid - 9}M${cx + 6} ${mid + 9}Q${cx + 12} ${g + 60} ${cx + 11} ${g + 68}`, 1.2, INK.bone, ' opacity="0.45"')}
    ${[cx - 20, cx + 20].map((x) => `${lines(post(x), 5, K)}${lines(post(x), 3, INK.umber)}${lines(post(x + 0.8), 0.8, INK.gilt, ' opacity="0.3"')}`).join('')}
    ${[g, g + 74].map((y) => `${shape(roughPoly(plate(y), r, 0.3), INK.umber, 1.3)}${lines(`M${cx - 22} ${y + 6.6}H${cx + 22}`, 0.5, K, ' opacity="0.6"')}${lines(`M${cx - 22} ${y + 1.8}H${cx + 22}`, 0.6, INK.brass, ' opacity="0.55"')}`).join('')}
  </g></g>`;
}

/** The small armillary sphere that spins: brass rings on a pillar, a lapis ball at its heart. */
function armillary(r: Rand): string {
  const ax = 380;
  const ay = 104;
  const ring = (d: string, w = 2.6) => `${lines(d, w + 2, K)}${lines(d, w, INK.brass)}`;
  const meridian = `M${ax - 25} ${ay}a25 25 0 1 0 50 0a25 25 0 1 0 -50 0Z`;
  let ticks = '';
  for (let k = 0; k < 24; k++) {
    const a = (k / 24) * Math.PI * 2;
    ticks += `M${n2(ax + Math.cos(a) * 23.4)} ${n2(ay + Math.sin(a) * 23.4)}L${n2(ax + Math.cos(a) * 26.4)} ${n2(ay + Math.sin(a) * 26.4)}`;
  }
  void r;
  return `<g class="study-armillary" data-toy="armillary">
    <path d="M${ax - 22} 146.5a22 3.4 0 1 0 44 0a22 3.4 0 1 0 -44 0Z" fill="${K}" opacity="0.45"/>
    ${printed(meridian, pt(ax, ay), 6, 0.3)}
    ${shape(`M${ax - 15} 146.6L${ax - 9} 138H${ax + 9}L${ax + 15} 146.6Z`, INK.brass, 1.3)}
    ${lines(`M${ax - 11} 140.6H${ax + 11}`, 0.6, K, ' opacity="0.5"')}${lines(`M${ax + 4} 139.4L${ax + 10} 145.6`, 0.7, INK.gilt, ' opacity="0.6"')}
    ${lines(`M${ax} 138V${ay + 25}`, 4.6, K)}${lines(`M${ax} 138V${ay + 25}`, 2.6, INK.brass)}
    <g class="armillary-rings" fill="none" style="transform-origin:${ax}px ${ay}px">
      ${ring(meridian)}
      ${lines(ticks, 0.6, K, ' opacity="0.8"')}
      <ellipse cx="${ax}" cy="${ay}" rx="25" ry="8" transform="rotate(-24 ${ax} ${ay})" stroke="${K}" stroke-width="4.2"/><ellipse cx="${ax}" cy="${ay}" rx="25" ry="8" transform="rotate(-24 ${ax} ${ay})" stroke="${INK.brass}" stroke-width="2.2"/>
      <ellipse cx="${ax}" cy="${ay}" rx="9" ry="25" stroke="${K}" stroke-width="3.8"/><ellipse cx="${ax}" cy="${ay}" rx="9" ry="25" stroke="${INK.umber}" stroke-width="1.8"/>
      ${lines(`M${ax + 17} ${ay - 18}A25 25 0 0 1 ${ax + 24} ${ay + 6}`, 1, INK.gilt, ' opacity="0.7"')}
    </g>
    <circle cx="${ax}" cy="${ay}" r="5.6" fill="${INK.lapis}" stroke="${K}" stroke-width="1.2"/><circle cx="${ax + 1.8}" cy="${ay - 1.8}" r="1.5" fill="${INK.bone}" opacity="0.6"/>
    <rect x="${ax - 30}" y="${ay - 30}" width="60" height="74" fill="transparent"/>
  </g>`;
}

/** The flame is below the shelves: a plank throws its shadow up the wall, behind what stands on it. */
function plankShadow(x0: number, x1: number, y: number): string {
  return `<path d="${poly(P(x0 - 14, y - 10, x1 - 8, y - 13, x1, y, x0, y), true)}" fill="${K}" opacity="0.42"/>`;
}

/** A walnut plank and its two carved brackets, its underside and the brackets' curves lit from below. */
function plank(x0: number, x1: number, y: number, depth: number, r: Rand): string {
  const face = roughPoly(P(x0, y, x1, y - 1, x1 + 1, y + depth, x0, y + depth + 1), r, 0.5);
  let grain = '';
  for (let k = 0; k < 3; k++) grain += roughLine(x0 + 4, y + 4 + k * (depth - 6) / 2, x1 - 4, y + 3 + k * (depth - 6) / 2, r, 0.6, 10);
  const bracket = (bx: number) => {
    const b = P(bx, y + depth, bx + 13, y + depth, bx + 12, y + depth + 8, bx + 6, y + depth + 22, bx + 1, y + depth + 34, bx - 1, y + depth + 20);
    return `${printed(curve([...b, b[0]]) + 'Z', pt(bx, y + depth + 16), 6, 0.4)}${shape(curve([...b, b[0]]) + 'Z', INK.umber, 1.3)}${lines(curve([pt(bx + 11, y + depth + 8), pt(bx + 5, y + depth + 22), pt(bx + 1.6, y + depth + 31)]), 0.8, INK.gilt, ' opacity="0.3"')}`;
  };
  return `${shape(face, INK.umber, 2)}
    ${lines(grain, 0.5, K, ' opacity="0.45"')}
    ${lines(roughLine(x0 + 2, y + depth - 1.2, x1 - 2, y + depth - 2, r, 0.4, 10), 1.2, INK.gilt, ' opacity="0.22"')}
    ${lines(roughLine(x0 + 2, y + 1.4, x1 - 2, y + 0.4, r, 0.4, 10), 1, K, ' opacity="0.6"')}
    ${bracket(x0 + 24)}${bracket(x1 - 38)}`;
}

/**
 * The shelves on the left wall. The upper: books lying flat with the robin on them, the seahorse,
 * the stone under glass, the star chart and the pins, and the armillary at the end. The lower: the
 * eight books, a stack of three with the reading glass on it, the jar of stones and the hourglass.
 */
export function roomShelf(r: Rand): string {
  let books = '';
  let x = 72;
  BOOKS.forEach((b, i) => {
    books += standingBook(i, x, b, rand(500 + i * 17));
    x += b.w + (b.lean ? b.lean : 0) + 2.2;
  });
  const upperStack = lyingBook(82, UPPER, 90, 14, INK.oxblood, false, r) + lyingBook(88, UPPER - 14, 78, 12, INK.verdigris, true, r) + lyingBook(92, UPPER - 26, 70, 11, INK.umber, false, r);
  const lowerStack = lyingBook(298, SHELF, 50, 15, INK.umber, true, r) + lyingBook(300, SHELF - 15, 46, 13, INK.lapis, false, r) + lyingBook(302, SHELF - 28, 42, 11, INK.oxblood, true, r);
  // At the far ends, where only a wide window shows them: an ink bottle, and a roll of charts tied up.
  const bottle = P(60, 147, 76, 147, 76, 131, 72, 128, 72, 122, 64, 122, 64, 128, 60, 131);
  const roll = `M38 296a4.6 4.6 0 0 1 0 -9.2H70a4.6 4.6 0 0 1 0 9.2Z`;
  const ends = `${printed(poly(bottle, true), pt(68, 136), 5, 0.4)}${shape(poly(bottle, true), K, 1.1)}${lines('M73.6 133V144', 0.8, INK.bone, ' opacity="0.3"')}
    ${shape(poly(P(63, 122, 73, 122, 72, 116, 64, 116), true), INK.vellum, 0.8)}
    ${printed(roll, pt(54, 291), 5, 0.4)}${shape(roll, INK.bone, 1)}${lines(shadeIn(P(38, 292, 70, 292, 70, 296, 38, 296), 0, 1.2, r), 0.4, INK.umber, ' opacity="0.7"')}
    ${lines('M70 286.8a4.6 4.6 0 0 1 0 9.2', 0.7, K)}${lines('M52 286.8v9.2', 2.4, INK.oxblood)}`;
  return `<g class="study-shelf">
    ${plankShadow(56, 414, UPPER)}${plankShadow(30, 484, SHELF)}
    ${plank(56, 414, UPPER, 16, r)}
    ${ends}
    ${upperStack}
    <g transform="translate(22 0)">${robin(r)}</g>
    ${specimenJar(r)}
    ${bellJar(r)}
    ${starChart(r)}
    ${pinTin(r)}
    ${armillary(r)}
    ${books}
    ${lowerStack}
    ${magnifier(r)}
    ${stoneJar(r)}
    ${hourglass(r)}
    <g class="shelf-fx"></g>
    ${plank(30, 484, SHELF, 22, r)}
  </g>`;
}

/* ───────────── the window ───────────── */

const WIN = { x0: 1168, x1: 1432, spring: 196, bottom: 352 } as const;
/** The moon, low over the roofs to the left, an observatory dome against it. */
const MOON = { x: 1224, y: 300, r: 40 } as const;

/** The window's arch, `out` units outside the glass. */
function arch(out: number): Pt[] {
  const { x0, x1, spring, bottom } = WIN;
  const cx = (x0 + x1) / 2;
  const rad = (x1 - x0) / 2;
  const pts: Pt[] = [pt(x0 - out, bottom + out * 0.4), pt(x0 - out, spring)];
  for (let a = 190; a < 360; a += 10) {
    const t = (a * Math.PI) / 180;
    pts.push(pt(cx + Math.cos(t) * (rad + out), spring + Math.sin(t) * (rad + out)));
  }
  pts.push(pt(x1 + out, spring), pt(x1 + out, bottom + out * 0.4));
  return pts;
}

/** A chimney stack with its pots, `pots` of them, on a roof at (x, y); `cowl` puts a hood on the last. */
function chimney(x: number, y: number, w: number, h: number, pots: number, r: Rand, cowl = false): { d: string; rim: string; smoke: Pt[] } {
  let d = poly(P(x, y, x, y - h, x + w, y - h, x + w, y), true);
  // The coping along its top.
  d += poly(P(x - 2, y - h, x - 2, y - h - 3, x + w + 2, y - h - 3, x + w + 2, y - h), true);
  let rim = `M${x} ${y - 1}V${y - h}`;
  const smoke: Pt[] = [];
  for (let k = 0; k < pots; k++) {
    const px = x + (w / pots) * (k + 0.5);
    const ph = 7 + r() * 5;
    const top = y - h - 3 - ph;
    d += poly(P(px - 2.4, y - h - 3, px - 2, top + 1.6, px - 3, top + 1.2, px - 3, top, px + 3, top, px + 3, top + 1.2, px + 2, top + 1.6, px + 2.4, y - h - 3), true);
    if (cowl && k === pots - 1) d += `M${n2(px - 3)} ${n2(top)}C${n2(px - 3)} ${n2(top - 6)} ${n2(px + 5)} ${n2(top - 7)} ${n2(px + 5.4)} ${n2(top - 2)}L${n2(px + 5.4)} ${n2(top + 1)}L${n2(px + 3)} ${n2(top)}Z`;
    else smoke.push(pt(px, top));
    rim += `M${n2(px - 2.2)} ${n2(y - h - 3)}L${n2(px - 2.8)} ${n2(top + 0.4)}`;
  }
  return { d, rim, smoke };
}

/** Smoke from a pot, drifting off to the left on the wind. */
function smokeFrom(p: Pt, r: Rand, len = 44): string {
  const pts: Pt[] = [p];
  for (let k = 1; k <= 6; k++) pts.push(pt(p.x - (len * k) / 6 + jit(r) * 1.5, p.y - 4 - k * 2.4 - Math.sin(k * 1.3) * 2 - k * k * 0.25));
  return curve(pts);
}

/**
 * A weathervane's pointing hand, its rod at (x, y): the index finger out to the left with the thumb
 * laid along it, three fingers curled under, a frilled cuff and a sleeve for the tail.
 */
function vaneHand(x: number, y: number): { d: string; inner: string; under: string } {
  const f = (v: number) => n2(x + v);
  const g = (v: number) => n2(y + v);
  const d = `M${f(-24)} ${g(-3.6)}C${f(-25.8)} ${g(-3.6)} ${f(-25.8)} ${g(-0.4)} ${f(-24)} ${g(-0.4)}L${f(-9)} ${g(-0.4)}`
    + `C${f(-10.4)} ${g(2.4)} ${f(-8.2)} ${g(4.4)} ${f(-5.8)} ${g(3.6)}C${f(-5.8)} ${g(5.8)} ${f(-2.6)} ${g(6.6)} ${f(-1.2)} ${g(4.8)}`
    + `C${f(-1)} ${g(6.8)} ${f(2.4)} ${g(7)} ${f(3.4)} ${g(5.2)}L${f(5)} ${g(5)}L${f(5)} ${g(-4.4)}`
    + `C${f(1)} ${g(-5.8)} ${f(-3)} ${g(-6.4)} ${f(-6)} ${g(-5.6)}L${f(-12)} ${g(-5.6)}C${f(-13.6)} ${g(-5.6)} ${f(-13.6)} ${g(-3.6)} ${f(-12)} ${g(-3.6)}Z`
    + poly(P(x + 5, y - 6.4, x + 9, y - 6, x + 9, y + 6.6, x + 5, y + 7), true)
    + poly(P(x + 9, y - 4.4, x + 24, y - 4, x + 27, y - 7.4, x + 27, y + 7.8, x + 24, y + 5, x + 9, y + 5.4), true);
  const inner = `M${f(-12)} ${g(-3.6)}L${f(-6)} ${g(-3.4)}M${f(-9)} ${g(-0.4)}L${f(-5)} ${g(0.6)}M${f(-5.8)} ${g(3.6)}L${f(-4)} ${g(1.6)}M${f(-1.2)} ${g(4.8)}L${f(0)} ${g(2.6)}`
    + `M${f(7)} ${g(-6)}V${g(6.8)}M${f(24)} ${g(-4)}L${f(24)} ${g(5)}`;
  const under = `M${f(-23)} ${g(0.6)}L${f(-10)} ${g(0.6)}M${f(-4)} ${g(5.6)}L${f(3)} ${g(5.6)}M${f(10)} ${g(4.4)}L${f(23)} ${g(4.2)}`;
  return { d, inner, under };
}

/**
 * The window, and the night over the street through it: chimney pots and slates against the sky's
 * ruled lines, the moon low behind an observatory dome with its slit open, a weathervane on the tall
 * house that is a hand pointing downwind, which is the wrong way for a vane, and one window lit
 * across the street with someone's telescope in it pointing back. A pane is cracked and mended with
 * strips of notebook. On the sill: a cup with its spoon left in, the brass telescope on its tripod,
 * and a pot plant that leans toward the moon. `sky-fx` takes the falling stars, behind the roofs.
 */
export function roomWindow(r: Rand): string {
  const { x0, x1, spring, bottom } = WIN;
  const cx = (x0 + x1) / 2;
  const rad = (x1 - x0) / 2;
  const casing = roughPoly(arch(20), r, 0.6);
  const bead = roughPoly(arch(6), r, 0.4);
  const glass = poly(arch(0), true);
  const clip = nextId('sky');
  const moonAt = (x: number, y: number) => Math.hypot(x - MOON.x, y - MOON.y);
  // The sky, ruled level: close and dark at the top, opening toward the roofs, and opening wide round
  // the moon; a slow mottle keeps it from printing like ruled paper.
  const mottle = noise2(Math.floor(r() * 1e6), 44);
  const rows = rowsBetween(spring - rad - 2, bottom + 2, 2.2, 3, r, 1);
  const sky = toneRows(rows, x0 - 2, x1 + 2, (x, y) => {
    const high = 0.3 + 0.7 * Math.min(1, Math.max(0, (bottom - 30 - y) / 230)) ** 0.8;
    const glow = smooth(MOON.r + 2, MOON.r + 150, moonAt(x, y)) ** 1.2;
    return high * (0.08 + 0.92 * glow) * (0.86 + 0.28 * mottle(x, y));
  }, { r, wave: 0.12, step: 2, min: 0.12, floor: 0.06 });
  // A few stars, small, where the sky is darkest.
  let stars = '';
  for (const [sx, sy] of [[1196, 116], [1262, 92], [1356, 104], [1404, 150], [1318, 166], [1214, 196], [1384, 214], [1290, 128]] as const) stars += `M${sx} ${sy}h0.01`;
  // The moon: a bone disc, its seas engraved in short level lines, its far limb shaded.
  const moonD = `M${MOON.x - MOON.r} ${MOON.y}a${MOON.r} ${MOON.r} 0 1 0 ${MOON.r * 2} 0a${MOON.r} ${MOON.r} 0 1 0 ${-MOON.r * 2} 0Z`;
  const seas = [inEllipse(MOON.x - 14, MOON.y - 16, 13, 9), inEllipse(MOON.x + 8, MOON.y - 26, 9, 6), inEllipse(MOON.x + 18, MOON.y - 10, 9, 8), inEllipse(MOON.x - 2, MOON.y - 4, 6, 4)];
  const mbox: [number, number, number, number] = [MOON.x - MOON.r, MOON.y - MOON.r, MOON.r * 2, MOON.r * 2];
  const maria = fill((x, y) => seas.some((f) => f(x, y)) && moonAt(x, y) < MOON.r - 1, mbox, 0, 1.5, { r, jag: 0.2 });
  const limb = fill((x, y) => moonAt(x, y) < MOON.r - 0.5 && moonAt(x + 10, y + 5) > MOON.r - 1, mbox, 0, 1.3, { r, jag: 0.1 });
  // The far street: a run of roofs, and the observatory on its roof against the moon.
  const far = poly(P(x0 - 4, 312, 1186, 304, 1196, 304, 1196, 312, 1254, 312, 1254, 300, 1262, 296, 1286, 304, 1300, 304, 1352, 300, 1362, 292, 1374, 300, x1 + 4, 296, x1 + 4, 330, x0 - 4, 330), true);
  const dome = `M1204 300V293C1204 274 1244 274 1244 293V300Z`;
  const observatory = `${dome}M1198 312V300H1250V312Z`;
  const slit = poly(P(1221.6, 277, 1226.4, 277, 1227.4, 299, 1220.6, 299), true);
  const scope = poly(P(1222, 290, 1236, 268.4, 1239.6, 270.4, 1226, 292), true);
  // The near roofs, in silhouette: a stack and its pots at the left, a gable, the tall narrow house with
  // its vane, and a run of roofs to the right with three pots and a cowl, over the lit window.
  const stackA = chimney(1178, 308, 18, 22, 2, r);
  const stackB = chimney(1386, 302, 26, 24, 3, r, true);
  const roofs = poly(P(
    x0 - 4, bottom + 4, x0 - 4, 310, 1212, 302, 1230, 316, 1262, 292, 1294, 316, 1312, 316, 1312, 290, 1331, 262, 1350, 290, 1350, 304,
    1358, 304, 1358, 300, x1 + 4, 304, x1 + 4, bottom + 4,
  ), true);
  const slates = toneRows([301, 305, 309, 313], 1236, 1290, (x, y) => (Math.abs(x - 1262) < (y - 291) * 1.05 ? 0.6 : 0), { r, wave: 0, max: 0.7 })
    + toneRows([272, 277, 282, 287], 1316, 1346, (x, y) => (Math.abs(x - 1331) < (y - 263) * 0.72 ? 0.6 : 0), { r, wave: 0, max: 0.7 });
  // Moonlight along the edges that face it.
  const rims = `M${x0} 310L1212 302M1262 293L1236 312M1331 263L1314 288M1358 300.6L1386 302` + stackA.rim + stackB.rim;
  // The weathervane: the rod, the cross-arms, the hand.
  const vx = 1333;
  const vane = `M1331 262V222M1322 246H1340`;
  const balls = `M1322 246h0.01M1340 246h0.01M1331 220.6h0.01`;
  const hand = vaneHand(vx, 231);
  // The window across the street, lit, a curtain half drawn, and a telescope in it pointing at ours.
  const lit = poly(P(1362, 314, 1380, 314, 1380, 336, 1362, 336), true);
  const theirScope = poly(P(1373, 329, 1356, 319.6, 1357.4, 317.4, 1374.6, 326.6), true);
  const watcher = `M1371 336V331C1371 328 1373 327 1375 326.6A3.4 3.6 0 1 1 1378.6 326.4C1380 327 1381 328.6 1381 331V336Z`;
  const smoke = stackB.smoke.map((p) => smokeFrom(p, r, 40 + r() * 16)).join('') + stackA.smoke.map((p) => smokeFrom(p, r, 30)).join('');
  // Glazing bars: a mullion, two transoms, the arch's two bars.
  let bars = `M${cx} ${spring - rad}V${bottom}`;
  for (const y of [spring, 278]) bars += `M${x0} ${y}H${x1}`;
  for (const a of [225, 315]) {
    const t = (a * Math.PI) / 180;
    bars += `M${cx} ${spring}L${n2(cx + Math.cos(t) * rad)} ${n2(spring + Math.sin(t) * rad)}`;
  }
  const barsLit = `M${x0 + 2} ${spring + 2.4}H${x1 - 2}M${x0 + 2} 280.4H${x1 - 2}M${cx + 2.4} ${spring - rad + 6}V${bottom - 2}`;
  // The cracked pane, high on the right, and the notebook paper pasted over the crack.
  const hit = pt(1412, 258);
  let crack = '';
  for (const [a, len] of [[200, 34], [250, 22], [300, 18], [20, 14], [100, 16], [150, 26]] as const) {
    const t = (a * Math.PI) / 180;
    const mid = pt(hit.x + Math.cos(t) * len * 0.5 + jit(r) * 2, hit.y + Math.sin(t) * len * 0.5 + jit(r) * 2);
    crack += poly([hit, mid, pt(hit.x + Math.cos(t + 0.12) * len, hit.y + Math.sin(t + 0.12) * len)]);
  }
  const strip = turn(P(1378, 257, 1414, 257, 1414, 265, 1378, 265), 1412, 258, 22);
  const strip2 = turn(P(1407, 253, 1418, 253, 1418, 263, 1407, 263), 1412, 258, -8);
  const ruled = (pts: Pt[]) => {
    const at = sheet(pts[0], pts[1], pts[2], pts[3]);
    return poly([at(0.04, 0.35), at(0.96, 0.35)]) + poly([at(0.04, 0.75), at(0.96, 0.75)]);
  };
  const sill = roughPoly(P(x0 - 38, bottom + 2, x1 + 38, bottom - 1, x1 + 44, bottom + 18, x0 - 44, bottom + 20), r, 0.6);
  return `<g class="study-window" data-toy="window">
    ${printed(casing, pt(cx, 200), 10, 0.45)}
    ${shape(casing, INK.umber, 2.4)}
    ${lines(poly(arch(14)), 0.8, K, ' opacity="0.6"')}${lines(poly(arch(10)), 0.6, K, ' opacity="0.45"')}
    ${lines(shadeIn(arch(20), 64, 3, r, (x, y) => x < cx - 60 || y < spring - 40), 0.6, K, ' opacity="0.5"')}
    ${lines(poly(arch(19).slice(0, 4)) + poly(arch(19).slice(-4)), 1.2, INK.gilt, ' opacity="0.3"')}
    ${shape(bead, INK.umber, 1.4)}<path d="${bead}" fill="${INK.brass}" opacity="0.25"/>
    <clipPath id="${clip}"><path d="${glass}"/></clipPath>
    <g clip-path="url(#${clip})">
      <rect x="${x0}" y="${spring - rad}" width="${x1 - x0}" height="${bottom - spring + rad}" fill="${INK.lapis}"/>
      <g color="${K}">${sky}</g>
      ${dots(stars, 1.7, INK.bone, ' opacity="0.85"')}
      <path d="${moonD}" fill="${INK.bone}"/>
      ${lines(limb, 0.45, INK.lapis, ' opacity="0.5"')}${lines(maria, 0.6, INK.lapis, ' opacity="0.6"')}
      <g class="sky-fx"></g>
      ${lines(smoke, 1.8, INK.vellum, ' opacity="0.2"')}
      <path d="${far}" fill="${K}" opacity="0.55"/>
      <path d="${observatory}" fill="${K}" opacity="0.85"/>
      ${lines('M1206.4 292C1206.4 279 1216 276 1221 276', 0.7, INK.lapis)}
      <path d="${slit}" fill="${INK.gilt}" opacity="0.8"/><path d="${scope}" fill="${K}"/>
      <path d="${roofs}${stackA.d}${stackB.d}" fill="${K}"/>
      <g color="${INK.lapis}">${slates}</g>
      ${lines(rims, 0.7, INK.lapis, ' opacity="0.9"')}
      ${lines(vane, 1.1, K)}${dots(balls, 2.8, K)}
      <path d="${hand.d}" fill="${INK.brass}" stroke="${K}" stroke-width="0.8"/>
      ${lines(hand.under, 1, INK.umber, ' opacity="0.8"')}${lines(hand.inner, 0.5, K)}
      <path d="${lit}" fill="${INK.gilt}" opacity="0.92"/>
      <path d="M1380 314h-6q1 12 3 22h3Z" fill="${INK.oxblood}" opacity="0.75"/>
      <path d="${watcher}${theirScope}" fill="${K}"/>
      ${lines(`M1362 324.6H1371`, 0.9, K)}
      <path d="M1396 326h6v9h-6Z" fill="${INK.gilt}" opacity="0.3"/>
      ${lines(`M${x0 + 18} 214L${x0 + 66} 116M${x0 + 34} 228L${x0 + 70} 156`, 3, INK.bone, ' opacity="0.08"')}
    </g>
    ${lines(crack, 0.5, INK.bone, ' opacity="0.75"')}
    ${printed(poly(strip, true), hit, 2, 0.35)}
    ${shape(poly(strip, true), INK.vellum, 0.6, ' fill-opacity="0.9"')}${lines(ruled(strip), 0.4, INK.lapis)}
    ${shape(poly(strip2, true), INK.bone, 0.6, ' fill-opacity="0.85"')}${lines(ruled(strip2), 0.4, INK.lapis)}
    ${lines(bars, 6, K)}${lines(bars, 3.4, INK.umber)}${lines(barsLit, 0.8, INK.gilt, ' opacity="0.35"')}
    <path d="${glass}" fill="none" stroke="${K}" stroke-width="3"/>
    ${printed(sill, pt(cx, bottom), 8, 0.5)}
    ${shape(sill, INK.umber, 2)}
    ${lines(roughLine(x0 - 40, bottom + 16, x1 + 40, bottom + 13, r, 0.4, 10), 1.6, INK.gilt, ' opacity="0.4"')}
    ${lines(roughLine(x0 - 36, bottom + 3, x1 + 36, bottom, r, 0.4, 10), 1.2, INK.lapis, ' opacity="0.5"')}
    ${sillCup(r)}${sillTelescope(r)}${sillPlant(r)}
  </g>`;
}

/** A cup left on the sill on its saucer, with the spoon still in it. */
function sillCup(r: Rand): string {
  const x = 1156;
  const y = WIN.bottom;
  const saucer = `M${x - 16} ${y - 1.6}a16 3.6 0 1 0 32 0a16 3.6 0 1 0 -32 0Z`;
  const cup = `M${x - 10} ${y - 18}C${x - 10} ${y - 6} ${x - 7} ${y - 2.6} ${x} ${y - 2.6}C${x + 7} ${y - 2.6} ${x + 10} ${y - 6} ${x + 10} ${y - 18}Z`;
  const handle = `M${x - 9.6} ${y - 15}C${x - 17} ${y - 16} ${x - 17} ${y - 7} ${x - 8.6} ${y - 8}`;
  return `<g class="sill-cup">
    ${printed(cup + saucer, pt(x, y - 8), 5, 0.4)}
    ${shape(saucer, INK.bone, 1)}
    ${lines(handle, 3.2, K)}${lines(handle, 1.6, INK.bone)}
    ${lines(`M${x + 1} ${y - 17}L${x + 11} ${y - 33}`, 2.6, K)}${lines(`M${x + 1} ${y - 17}L${x + 11} ${y - 33}`, 1.2, INK.brass)}
    <path d="M${x + 9.6} ${y - 33.6}a2.4 3.6 30 1 0 3 1.4Z" fill="${INK.brass}" stroke="${K}" stroke-width="0.7"/>
    ${shape(cup, INK.bone, 1.1)}
    ${lines(shadeIn(P(x - 10, y - 18, x + 10, y - 18, x + 6, y - 3, x - 6, y - 3), 80, 1.3, r, (px) => px < x - 2), 0.4, INK.umber, ' opacity="0.7"')}
    <path d="M${x - 10} ${y - 18}a10 2.4 0 1 0 20 0a10 2.4 0 1 0 -20 0Z" fill="${INK.umber}" stroke="${K}" stroke-width="0.9"/>
    ${lines(`M${x - 9.4} ${y - 13}C${x - 4} ${y - 11} ${x + 4} ${y - 11} ${x + 9.4} ${y - 13}`, 1.4, INK.lapis)}
    ${lines(`M${x + 7.6} ${y - 15}C${x + 8} ${y - 9} ${x + 6} ${y - 5.4} ${x + 3} ${y - 4}`, 0.8, INK.gilt, ' opacity="0.6"')}</g>`;
}

/** The brass telescope on its tripod, at the window as it always is. */
function sillTelescope(r: Rand): string {
  const y = WIN.bottom;
  const mount = pt(1238, 318);
  const legs = `M${mount.x} ${mount.y}L1212 ${y}M${mount.x} ${mount.y}L1240 ${y}M${mount.x} ${mount.y}L1262 ${y}`;
  // The tube, from the eyepiece low on the left to the object glass up to the right.
  const a = pt(1196, 334);
  const b = pt(1294, 298);
  const dir = pt((b.x - a.x) / Math.hypot(b.x - a.x, b.y - a.y), (b.y - a.y) / Math.hypot(b.x - a.x, b.y - a.y));
  const nrm = pt(-dir.y, dir.x);
  const seg = (t0: number, t1: number, w0: number, w1: number) => {
    const L = Math.hypot(b.x - a.x, b.y - a.y);
    const p0 = pt(a.x + dir.x * L * t0, a.y + dir.y * L * t0);
    const p1 = pt(a.x + dir.x * L * t1, a.y + dir.y * L * t1);
    return P(p0.x + nrm.x * w0, p0.y + nrm.y * w0, p1.x + nrm.x * w1, p1.y + nrm.y * w1, p1.x - nrm.x * w1, p1.y - nrm.y * w1, p0.x - nrm.x * w0, p0.y - nrm.y * w0);
  };
  const tubes = [seg(0, 0.2, 2.6, 2.8), seg(0.2, 0.44, 3.6, 3.8), seg(0.44, 0.94, 5, 6), seg(0.92, 1, 6.6, 6.6)];
  const L = Math.hypot(b.x - a.x, b.y - a.y);
  const ring = (t: number, w: number) => {
    const p = pt(a.x + dir.x * L * t, a.y + dir.y * L * t);
    return `M${n2(p.x + nrm.x * w)} ${n2(p.y + nrm.y * w)}L${n2(p.x - nrm.x * w)} ${n2(p.y - nrm.y * w)}`;
  };
  const under = (t0: number, t1: number, w: number) => {
    const p0 = pt(a.x + dir.x * L * t0 - nrm.x * w * 0.6, a.y + dir.y * L * t0 - nrm.y * w * 0.6);
    const p1 = pt(a.x + dir.x * L * t1 - nrm.x * w * 0.6, a.y + dir.y * L * t1 - nrm.y * w * 0.6);
    return `M${n2(p0.x)} ${n2(p0.y)}L${n2(p1.x)} ${n2(p1.y)}`;
  };
  const over = (t0: number, t1: number, w: number) => {
    const p0 = pt(a.x + dir.x * L * t0 + nrm.x * w * 0.55, a.y + dir.y * L * t0 + nrm.y * w * 0.55);
    const p1 = pt(a.x + dir.x * L * t1 + nrm.x * w * 0.55, a.y + dir.y * L * t1 + nrm.y * w * 0.55);
    return `M${n2(p0.x)} ${n2(p0.y)}L${n2(p1.x)} ${n2(p1.y)}`;
  };
  void r;
  return `<g class="sill-telescope">
    ${printed(poly(tubes[2], true), pt(1250, 316), 6, 0.35)}
    ${lines(legs, 3.4, K)}${lines(legs, 1.8, INK.umber)}${lines(`M${mount.x + 1} ${mount.y + 2}L1241 ${y - 2}`, 0.6, INK.gilt, ' opacity="0.4"')}
    ${tubes.map((t, k) => shape(poly(t, true), k === 3 ? INK.umber : INK.brass, 1.1)).join('')}
    ${lines(over(0.02, 0.92, 5) , 1.4, K, ' opacity="0.3"')}
    ${lines(under(0.04, 0.18, 2.6) + under(0.22, 0.42, 3.6) + under(0.46, 0.9, 5.4), 1, INK.gilt, ' opacity="0.8"')}
    ${lines(ring(0.2, 3.8) + ring(0.44, 5) + ring(0.6, 5.4) + ring(0.8, 5.8), 0.8, K)}
    <circle cx="${mount.x}" cy="${mount.y}" r="2.6" fill="${INK.brass}" stroke="${K}" stroke-width="0.8"/>
    <path d="M${n2(b.x - nrm.x * 6.6)} ${n2(b.y - nrm.y * 6.6)}L${n2(b.x + nrm.x * 6.6)} ${n2(b.y + nrm.y * 6.6)}" stroke="${INK.lapis}" stroke-width="1.6"/></g>`;
}

/** A pot plant on the sill, every stem and leaf of it leaning toward the moon. */
function sillPlant(r: Rand): string {
  const x = 1446;
  const y = WIN.bottom;
  const pot = P(x - 12, y - 20, x + 12, y - 20, x + 9, y, x - 9, y);
  const lip = P(x - 14, y - 24, x + 14, y - 24, x + 14, y - 19, x - 14, y - 19);
  // Stems from the soil, all arching up and over to the left.
  const stems = [
    P(x - 2, y - 24, x - 8, y - 42, x - 22, y - 56, x - 40, y - 62, x - 56, y - 62),
    P(x + 2, y - 24, x + 1, y - 46, x - 10, y - 64, x - 26, y - 74, x - 40, y - 76),
    P(x + 5, y - 24, x + 6, y - 40, x - 1, y - 52, x - 14, y - 58),
    P(x - 5, y - 24, x - 14, y - 34, x - 28, y - 38, x - 42, y - 37),
  ];
  let leaves = '';
  let veins = '';
  stems.forEach((st, k) => {
    const n = 4 + (k % 2);
    for (let i = 1; i <= n; i++) {
      const t = i / (n + 0.4);
      const idx = Math.min(st.length - 2, Math.floor(t * (st.length - 1)));
      const f = t * (st.length - 1) - idx;
      const p = pt(st[idx].x + (st[idx + 1].x - st[idx].x) * f, st[idx].y + (st[idx + 1].y - st[idx].y) * f);
      // Each leaf turned toward the moon too: up and to the left.
      const side = i % 2 ? 1 : -1;
      const ang = (-150 + side * 28 + jit(r) * 10) * (Math.PI / 180);
      const len = 8 + r() * 4;
      const tip = pt(p.x + Math.cos(ang) * len, p.y + Math.sin(ang) * len);
      const nx = -Math.sin(ang) * len * 0.3;
      const ny = Math.cos(ang) * len * 0.3;
      const mid = pt((p.x + tip.x) / 2, (p.y + tip.y) / 2);
      leaves += blob([p, pt(mid.x + nx, mid.y + ny), tip, pt(mid.x - nx, mid.y - ny)]);
      veins += `M${n2(p.x)} ${n2(p.y)}L${n2(tip.x)} ${n2(tip.y)}`;
    }
  });
  const stemD = stems.map((st) => curve(st)).join('');
  return `<g class="sill-plant">
    ${printed(poly(pot, true), pt(x, y - 12), 5, 0.4)}
    ${lines(stemD, 2.2, K)}${lines(stemD, 1, INK.verdigris)}
    <path d="${leaves}" fill="${INK.verdigris}" stroke="${K}" stroke-width="0.8"/>
    ${lines(veins, 0.4, INK.vellum, ' opacity="0.55"')}
    ${shape(poly(pot, true), INK.oxblood, 1.2)}<path d="${poly(pot, true)}" fill="${INK.vellum}" opacity="0.18"/>
    ${lines(shadeIn(pot, 80, 1.5, r, (px) => px > x + 1), 0.45, K, ' opacity="0.6"')}
    ${shape(poly(lip, true), INK.oxblood, 1.1)}<path d="${poly(lip, true)}" fill="${INK.vellum}" opacity="0.25"/>
    ${lines(`M${x - 8} ${y - 17}L${x - 6} ${y - 3}`, 1, INK.gilt, ' opacity="0.45"')}</g>`;
}
