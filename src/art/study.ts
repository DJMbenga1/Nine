import { paintedBinding } from './binding';
import { CLASSIC } from '../game/board';
import type { Color, InstrumentId } from '../game/types';
import { LOOK_NEW } from '../look';
import { ENGRAVED } from '../edition';
import { EG_CANDLE_AT, EG_SHELF_BASE, EG_SKY, EG_STUDY_STONES, egBoardPoint, egMeteor, egStudyMills, egStudyScene, egStudyStone } from './engraved/plates/study';
import { studyBells } from './bellwork';
import { instrumentArt } from './instruments';
import { ENAMEL, INK, STONE_INK } from './palette';
import { deskBlotter, deskBoard, deskCandle, deskCoins, deskMill, deskPapers, deskPouch, deskStone, deskTop, inkwell } from './studydesk';
import { roomLight, roomShelf, roomWall, roomWindow } from './studyroom';
import { hatch, jit, nextId, polygon, rand, roughArc, roughCircle, roughLine, roughPoly, type Pt, type Rand } from './rough';

/**
 * The practitioner's study, behind the title, drawn in the manner of the devices: brass lit gold where
 * the candle reaches it, enamel and leather in deep colors, stones set like jewels with a facet catching
 * the flame, and every object with a printed shadow thrown away from the candle.
 *
 * The wall is papered in a lattice of small stars above a walnut wainscot. On the left a shelf of
 * gold-tooled books, a jar of stones, an hourglass and a small armillary sphere; on the right an arched
 * window onto the night, stars over the roofs, three of them in a line. On the walnut table: the old
 * board on a tooled leather blotter, the Codex open beside its inkwell and quill, the device chosen
 * last, the candle on its brass dish, a stack of coins and the bag of stones with a few spilled out.
 *
 * Drawn on a 1600 x 900 stage, sliced to cover from the bottom centre, the same as the Workshop.
 * The flame and its light live on their own small layers so that only they ever repaint.
 */

const W = 1600;
const H = 900;
const TABLE = 560;
/** The chair rail: wallpaper above it, wainscot below. */
const RAIL = 392;
const K = INK.lacquer;
const E = ENAMEL;

/** Nest a 100 x 100 drawing (an instrument, a stone) at a place on the stage. */
function nest(svg: string, x: number, y: number, size: number): string {
  return svg.replace('<svg ', `<svg x="${x}" y="${y}" width="${size}" height="${size}" `);
}

/** A printed shadow: the shape again, offset away from the candle and laid thinly in lacquer. */
function cast(d: string, dx: number, dy: number, opacity = 0.42): string {
  return `<path d="${d}" transform="translate(${dx} ${dy})" fill="${K}" opacity="${opacity}"/>`;
}

/** Engraver's shading over a shape: hatching across a box, clipped to the shape. */
function shade(d: string, box: [number, number, number, number], angle: number, gap: number, r: Rand, opacity = 0.32, width = 1, color: string = K): string {
  const id = nextId('ss');
  return `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${hatch(box[0], box[1], box[2], box[3], angle, gap, r, 0.3)}" clip-path="url(#${id})" fill="none" stroke="${color}" stroke-width="${width}" opacity="${opacity}"/>`;
}

/** An ellipse as a path, for the light and the shadows that are not drawn lines. */
function ellipse(cx: number, cy: number, rx: number, ry: number): string {
  return `M${cx - rx} ${cy}a${rx} ${ry} 0 1 0 ${rx * 2} 0a${rx} ${ry} 0 1 0 ${-rx * 2} 0Z`;
}

/** A four-pointed star, the devices' own. */
function star(x: number, y: number, size: number): string {
  const s = size;
  const t = size * 0.24;
  return `M${x} ${y - s}L${x + t} ${y - t}L${x + s} ${y}L${x + t} ${y + t}L${x} ${y + s}L${x - t} ${y + t}L${x - s} ${y}L${x - t} ${y - t}Z`;
}

/* ───────────── jewels: a stone's shape, so a jewel is never known by its color alone ───────────── */

export type JewelShape = 'round' | 'square' | 'hex' | 'tri';

const JEWEL_OF: Record<Color, { shape: JewelShape; lit: string }> = {
  red: { shape: 'round', lit: E.ruby },
  blue: { shape: 'square', lit: E.sapphire },
  green: { shape: 'hex', lit: E.jade },
  prismatic: { shape: 'tri', lit: E.light },
};

/** A stone's outline at a size, centered: round, chamfered square, hexagon, rounded triangle. */
function jewelPath(shape: JewelShape, x: number, y: number, size: number): string {
  const p = (pts: Pt[]) => `M${pts.map((q) => `${q.x.toFixed(2)} ${q.y.toFixed(2)}`).join('L')}Z`;
  if (shape === 'round') return ellipse(x, y, size, size);
  if (shape === 'hex') return p(polygon(x, y, size * 1.05, 6, -90));
  if (shape === 'tri') return p(polygon(x, y + size * 0.15, size * 1.2, 3, -90));
  const s = size * 0.9;
  const c = size * 0.38;
  return p([{ x: x - s + c, y: y - s }, { x: x + s - c, y: y - s }, { x: x + s, y: y - s + c }, { x: x + s, y: y + s - c }, { x: x + s - c, y: y + s }, { x: x - s + c, y: y + s }, { x: x - s, y: y + s - c }, { x: x - s, y: y - s + c }]);
}

/** A jewel set in a drawing, as the devices set theirs: the stone, and a facet catching the light. */
function setJewel(color: Color, x: number, y: number, size: number): string {
  const { shape, lit } = JEWEL_OF[color];
  return `<path d="${jewelPath(shape, x, y, size)}" fill="${lit}" stroke="${K}" stroke-width="${(size * 0.26).toFixed(2)}" stroke-linejoin="round"/>
    <circle cx="${(x - size * 0.32).toFixed(2)}" cy="${(y - size * 0.36).toFixed(2)}" r="${(size * 0.3).toFixed(2)}" fill="${E.light}" opacity="0.9"/>`;
}

/**
 * A stone lying on the table, seen from the chair: its shape squashed by the angle, its enamel in the
 * stone's own ink with a lit sheen across the top and a facet, set in a gold bezel when it is a board's.
 */
function tableStone(color: Color, x: number, y: number, s: number, bezel = true): string {
  const { shape, lit } = JEWEL_OF[color];
  const body = jewelPath(shape, 0, 0, 11);
  const at = `translate(${x.toFixed(1)} ${(y - 3 * s).toFixed(1)}) scale(${s.toFixed(3)} ${(s * 0.7).toFixed(3)})`;
  return `<path d="${ellipse(x - 7 * s, y + 3 * s, 15 * s, 7.5 * s)}" fill="${K}" opacity="0.45"/>
    ${bezel ? `<path d="${ellipse(x, y - 1.5 * s, 15 * s, 10 * s)}" fill="${E.gold}" stroke="${K}" stroke-width="1.6"/>` : ''}
    <g transform="${at}">
      <path d="${body}" fill="${STONE_INK[color]}" data-tint="${color}" stroke="${K}" stroke-width="2.4" stroke-linejoin="round"/>
      <path d="${jewelPath(shape, 0, -2.2, 7.4)}" fill="${lit}" opacity="0.55"/>
      <path d="${ellipse(-3.6, -4.4, 3.2, 2.6)}" fill="${E.light}" opacity="0.85"/>
    </g>`;
}

/* ───────────── the wall ───────────── */

/** Wallpaper above the rail, a lattice of lozenges with a small star at every crossing; walnut panels below. */
function wall(r: Rand): string {
  const P = 76;
  let lattice = '';
  for (let c = -Math.ceil(RAIL / P) * P; c <= W + RAIL; c += P) {
    lattice += roughLine(c, 0, c + RAIL, RAIL, r, 0.9, 12);
    lattice += roughLine(c, 0, c - RAIL, RAIL, r, 0.9, 12);
  }
  let stars = '';
  for (let m = 1; (m * P) / 2 < RAIL - 8; m++) {
    const y = (m * P) / 2;
    for (let x = m % 2 ? P / 2 : 0; x <= W; x += P) stars += star(x, y, 4.6);
  }
  const rail = roughPoly([{ x: 0, y: RAIL }, { x: W, y: RAIL - 3 }, { x: W, y: RAIL + 18 }, { x: 0, y: RAIL + 20 }], r, 0.8);
  // Raised panels: the bevel toward the candle catches it, the far one falls into shade.
  let panels = '';
  const top = RAIL + 34;
  const bottom = TABLE + 30;
  for (let x = 18; x < W; x += 216) {
    const o = [{ x, y: top }, { x: x + 190, y: top }, { x: x + 190, y: bottom }, { x, y: bottom }];
    const i = [{ x: x + 14, y: top + 13 }, { x: x + 176, y: top + 13 }, { x: x + 176, y: bottom }, { x: x + 14, y: bottom }];
    const bevel = (a: Pt, b: Pt, c: Pt, d: Pt, fill: string, opacity: number) => `<path d="M${a.x} ${a.y}L${b.x} ${b.y}L${c.x} ${c.y}L${d.x} ${d.y}Z" fill="${fill}" opacity="${opacity}"/>`;
    panels += `${bevel(o[0], o[1], i[1], i[0], E.gold, 0.13)}${bevel(o[1], o[2], i[2], i[1], E.gold, 0.08)}${bevel(o[3], o[0], i[0], i[3], K, 0.4)}
      <path d="${roughPoly(o, r, 0.6)}" fill="none" stroke="${K}" stroke-width="2"/>
      <path d="${roughPoly(i, r, 0.5)}" fill="none" stroke="${K}" stroke-width="1.4" opacity="0.8"/>
      <path d="${roughPoly([{ x: x + 28, y: top + 27 }, { x: x + 162, y: top + 27 }, { x: x + 162, y: bottom - 14 }, { x: x + 28, y: bottom - 14 }], r, 0.5)}" stroke="${E.gold}" stroke-width="1.2" opacity="0.2" fill="none"/>
      ${[[x + 28, top + 27], [x + 162, top + 27]].map(([px, py]) => `<path d="${star(px, py, 4)}" fill="${E.gold}" opacity="0.32"/>`).join('')}`;
  }
  return `<g class="study-wall">
    <rect width="${W}" height="${H}" fill="${K}"/>
    <rect width="${W}" height="${RAIL}" fill="${INK.umber}" opacity="0.32"/>
    <path d="${lattice}" stroke="${INK.umber}" stroke-width="2.2" fill="none" opacity="0.9"/>
    <path d="${stars}" fill="${INK.brass}" opacity="0.34"/>
    <rect y="${RAIL}" width="${W}" height="${TABLE - RAIL}" fill="${INK.umber}" opacity="0.62"/>
    ${panels}
    <path d="${rail}" transform="translate(0 7)" fill="${K}" opacity="0.5"/>
    <path d="${rail}" fill="${INK.umber}" stroke="${K}" stroke-width="2"/>
    <path d="${roughLine(0, RAIL + 2, W, RAIL - 1, r, 0.6, 24)}" stroke="${E.gold}" stroke-width="1.8" opacity="0.4" fill="none"/>
    <path d="${roughLine(0, RAIL + 12, W, RAIL + 9, r, 0.6, 24)}" stroke="${K}" stroke-width="1.6" opacity="0.7" fill="none"/>
  </g>`;
}

/**
 * An arched window onto the night, on the right-hand wall: the astrolabe's own blue, stars and a
 * crescent over the roofs and a spire, three stars standing in a line and joined by a faint rule as
 * a practitioner would join them, leaded panes in a walnut casing, and a spyglass left on the sill.
 */
function nightWindow(r: Rand): string {
  const x0 = 1168;
  const x1 = 1432;
  const spring = 196;
  const bottom = 352;
  const cx = (x0 + x1) / 2;
  const rad = (x1 - x0) / 2;
  const arch = (out: number): Pt[] => {
    const pts: Pt[] = [{ x: x0 - out, y: bottom + out * 0.4 }, { x: x0 - out, y: spring }];
    for (let a = 190; a < 360; a += 10) {
      const t = (a * Math.PI) / 180;
      pts.push({ x: cx + Math.cos(t) * (rad + out), y: spring + Math.sin(t) * (rad + out) });
    }
    pts.push({ x: x1 + out, y: spring }, { x: x1 + out, y: bottom + out * 0.4 });
    return pts;
  };
  const casing = roughPoly(arch(20), r, 0.6);
  const bead = roughPoly(arch(6), r, 0.4);
  const glass = roughPoly(arch(0), r, 0.4);
  const clip = nextId('sky');

  // The sky: a few hundred small lights and some larger, a crescent, and a mill of three stars.
  let dust = '';
  for (let i = 0; i < 46; i++) {
    const x = x0 + 8 + r() * (x1 - x0 - 16);
    const y = spring - rad + 10 + r() * (bottom - spring + rad - 70);
    dust += ellipse(x, y, 0.8 + r() * 1.1, 0.8 + r() * 1.1);
  }
  let bright = '';
  for (let i = 0; i < 8; i++) bright += star(x0 + 20 + r() * (x1 - x0 - 40), spring - rad + 30 + r() * 170, 3 + r() * 4);
  const mill: Pt[] = [{ x: 1214, y: 186 }, { x: 1262, y: 166 }, { x: 1310, y: 146 }];
  const moon = { x: 1384, y: 118 };
  // The roofs of the town below, one window lit, and a spire.
  const roofs = roughPoly([
    { x: x0 - 4, y: bottom + 4 }, { x: x0 - 4, y: 318 }, { x: 1190, y: 300 }, { x: 1214, y: 318 }, { x: 1214, y: 306 }, { x: 1246, y: 290 },
    { x: 1278, y: 306 }, { x: 1290, y: 306 }, { x: 1290, y: 262 }, { x: 1297, y: 230 }, { x: 1304, y: 262 }, { x: 1304, y: 300 }, { x: 1334, y: 284 },
    { x: 1362, y: 300 }, { x: 1376, y: 300 }, { x: 1376, y: 286 }, { x: 1384, y: 286 }, { x: 1384, y: 300 }, { x: 1404, y: 312 }, { x: x1 + 4, y: 302 }, { x: x1 + 4, y: bottom + 4 },
  ], r, 0.6);
  const lit = [[1236, 318], [1340, 304], [1196, 330]].map(([x, y]) => `<rect x="${x}" y="${y}" width="5" height="7" fill="${INK.gilt}" opacity="0.85"/>`).join('');

  // Lead and wood: a mullion, two transoms, and the arch's own bars.
  let bars = roughLine(cx, spring - rad, cx, bottom, r, 0.4, 10);
  for (const y of [spring, 278]) bars += roughLine(x0, y, x1, y, r, 0.4, 10);
  for (const a of [225, 315]) {
    const t = (a * Math.PI) / 180;
    bars += roughLine(cx, spring, cx + Math.cos(t) * rad, spring + Math.sin(t) * rad, r, 0.3, 6);
  }
  const sill = roughPoly([{ x: x0 - 38, y: bottom + 2 }, { x: x1 + 38, y: bottom - 1 }, { x: x1 + 44, y: bottom + 18 }, { x: x0 - 44, y: bottom + 20 }], r, 0.6);
  // A spyglass lying on the sill, its draw tubes banded in gold.
  const tube = (a: number, b: number, h0: number, h1: number) => roughPoly([{ x: a, y: bottom - 2 - h0 }, { x: b, y: bottom - 5 - h1 }, { x: b, y: bottom - 5 }, { x: a, y: bottom - 2 }], r, 0.3);
  const glassTubes = [tube(1196, 1246, 15, 13), tube(1246, 1284, 12, 10), tube(1284, 1312, 9, 8)];
  return `<g class="study-window" data-toy="window">
    ${cast(casing, -10, 12, 0.5)}
    <path d="${casing}" fill="${INK.umber}" stroke="${K}" stroke-width="2.6"/>
    ${shade(casing, [x0 - 30, 40, x1 - x0 + 60, 330], 60, 6, r, 0.3)}
    <path d="${roughArc(cx, spring, rad + 14, 290, 350, r, 0.4)}" stroke="${E.gold}" stroke-width="2" opacity="0.35" fill="none"/>
    <path d="${bead}" fill="${E.gold}" stroke="${K}" stroke-width="1.6"/>
    <path d="${glass}" fill="${E.night}" stroke="${K}" stroke-width="2"/>
    <clipPath id="${clip}"><path d="${glass}"/></clipPath>
    <g clip-path="url(#${clip})">
      <rect x="${x0}" y="250" width="${x1 - x0}" height="110" fill="${E.sky}" opacity="0.1"/>
      <rect x="${x0}" y="290" width="${x1 - x0}" height="70" fill="${E.sky}" opacity="0.08"/>
      <path d="${dust}" fill="${E.light}" opacity="0.7"/>
      <path d="${bright}" fill="${E.light}"/>
      <path d="${ellipse(moon.x, moon.y, 34, 34)}" fill="${E.sky}" opacity="0.1"/>
      <path d="${ellipse(moon.x, moon.y, 19, 19)}" fill="${INK.bone}"/>
      <path d="${ellipse(moon.x + 8, moon.y - 5, 17, 17)}" fill="${E.night}"/>
      <path d="${roughLine(mill[0].x, mill[0].y, mill[2].x, mill[2].y, r, 0.3, 6)}" stroke="${E.sky}" stroke-width="1.4" opacity="0.6" fill="none" stroke-dasharray="3 4"/>
      ${mill.map((p) => `<path d="${star(p.x, p.y, 7)}" fill="${E.light}"/><path d="${ellipse(p.x, p.y, 2.2, 2.2)}" fill="${E.gold}"/>`).join('')}
      <g class="sky-fx"></g>
      <path d="${roofs}" fill="${K}"/>
      ${lit}
      <path d="${star(1297, 224, 4)}" fill="${E.gold}"/>
      <path d="${roughLine(x0 + 26, 210, x0 + 70, 120, r, 0.4, 4)}${roughLine(x0 + 44, 222, x0 + 76, 160, r, 0.4, 4)}" stroke="${E.light}" stroke-width="3" opacity="0.13" fill="none" stroke-linecap="round"/>
    </g>
    <path d="${bars}" stroke="${K}" stroke-width="6.5" fill="none" stroke-linecap="round"/>
    <path d="${bars}" stroke="${INK.brass}" stroke-width="2.2" fill="none" stroke-linecap="round"/>
    <path d="${glass}" fill="none" stroke="${K}" stroke-width="3"/>
    ${cast(sill, -8, 10, 0.5)}
    <path d="${sill}" fill="${INK.umber}" stroke="${K}" stroke-width="2"/>
    <path d="${roughLine(x0 - 36, bottom + 3, x1 + 36, bottom, r, 0.4, 10)}" stroke="${E.gold}" stroke-width="1.8" opacity="0.45" fill="none"/>
    <path d="${ellipse(1250, bottom + 1, 66, 5)}" fill="${K}" opacity="0.45"/>
    ${glassTubes.map((d) => `<path d="${d}" fill="${E.gold}" stroke="${K}" stroke-width="1.5"/>`).join('')}
    <path d="${roughLine(1198, bottom - 13, 1310, bottom - 9, r, 0.2, 6)}" stroke="${E.light}" stroke-width="1.6" opacity="0.8" fill="none"/>
    <path d="M1246 ${bottom - 17}L1246 ${bottom - 4}M1284 ${bottom - 14}L1284 ${bottom - 4}" stroke="${E.rim}" stroke-width="2.6"/>
    <path d="${ellipse(1196, bottom - 10, 3.2, 7.6)}" fill="${E.night}" stroke="${K}" stroke-width="1.4"/>
  </g>`;
}

/* ───────────── the shelf ───────────── */

/** A book standing on a shelf: the spine's leather, gold bands at head and foot, a label, the lit edge. */
function book(x: number, base: number, w: number, h: number, tone: string, lean: number, label: boolean, r: Rand): string {
  const pts: Pt[] = [{ x, y: base }, { x: x + w, y: base }, { x: x + w + lean, y: base - h }, { x: x + lean, y: base - h }];
  const d = roughPoly(pts, r, 0.6);
  const across = (t: number) => roughLine(x + lean * t + 1.5, base - h * t, x + w + lean * t - 1.5, base - h * t, r, 0.3, 4);
  const labelBox = label ? roughPoly([
    { x: x + 4 + lean * 0.52, y: base - h * 0.52 }, { x: x + w - 4 + lean * 0.52, y: base - h * 0.52 },
    { x: x + w - 4 + lean * 0.66, y: base - h * 0.66 }, { x: x + 4 + lean * 0.66, y: base - h * 0.66 },
  ], r, 0.3) : '';
  return `<g class="study-book" data-toy="book" style="transform-origin:${(x + w / 2).toFixed(1)}px ${base}px">${cast(d, -5, 3, 0.4)}
    <path d="${d}" fill="${tone}" stroke="${K}" stroke-width="2"/>
    ${shade(d, [x - 10, base - h - 4, w * 0.5 + 10 + Math.max(0, lean), h + 8], 70, 3.4, r, 0.35, 0.8)}
    <path d="${across(0.09)}${across(0.13)}${across(0.87)}${across(0.91)}" stroke="${E.gold}" stroke-width="1.8" fill="none"/>
    ${label ? `<path d="${labelBox}" fill="${E.gold}" stroke="${K}" stroke-width="1"/>` : ''}
    <path d="${roughLine(x + w - 2.6, base - 5, x + w + lean - 2.6, base - h + 5, r, 0.2, 4)}" stroke="${E.light}" stroke-width="1.6" opacity="0.32" fill="none"/></g>`;
}

function shelf(r: Rand): string {
  const plank = roughPoly([{ x: 30, y: 297 }, { x: 482, y: 294 }, { x: 484, y: 316 }, { x: 30, y: 319 }], r, 0.8);
  const upper = roughPoly([{ x: 60, y: 147 }, { x: 410, y: 145 }, { x: 412, y: 164 }, { x: 60, y: 166 }], r, 0.8);
  let books = '';
  let x = 50;
  const tones = [E.garnet, INK.lapis, E.forest, INK.oxblood, E.night, INK.umber, INK.verdigris, E.garnet];
  for (let i = 0; i < tones.length; i++) {
    const w = 18 + r() * 14;
    const h = 96 + r() * 46;
    const lean = i === 6 ? 24 : jit(r) * 2;
    books += book(x, 296, w, h, tones[i], lean, i % 3 !== 1, r).replace('data-toy="book"', `data-toy="book" data-book="${i}" data-x="${x.toFixed(1)}" data-w="${w.toFixed(1)}" data-h="${h.toFixed(1)}" data-lean="${lean.toFixed(2)}"`);
    x += w + (i === 6 ? 24 : 2.5);
  }
  // A jar of loose stones, each one cut to its shape and catching the light.
  const jar = roughPoly([{ x: 340, y: 296 }, { x: 400, y: 296 }, { x: 404, y: 236 }, { x: 392, y: 224 }, { x: 348, y: 224 }, { x: 336, y: 236 }], r, 0.8);
  const pebbles = (['red', 'blue', 'green', 'red', 'green', 'blue'] as Color[]).map((color, i) =>
    setJewel(color, 352 + (i % 3) * 17 + jit(r) * 2, 282 - Math.floor(i / 3) * 16, 7)).join('');
  const lid = roughPoly([{ x: 344, y: 224 }, { x: 396, y: 224 }, { x: 396, y: 211 }, { x: 344, y: 211 }], r, 0.4);
  // The hourglass: gold caps, glass, sand run half through.
  const g = 213;
  const hourglass = `<path d="M428 ${g + 8}L462 ${g + 8}L447 ${g + 40}L462 ${g + 74}L428 ${g + 74}L443 ${g + 40}Z" fill="${E.sky}" fill-opacity="0.14" stroke="${K}" stroke-width="1.6"/>
    <path d="M433 ${g + 74}L457 ${g + 74}L445 ${g + 54}Z M436 ${g + 24}L454 ${g + 24}L445 ${g + 36}Z" fill="${E.gold}" stroke="${K}" stroke-width="0.8"/>
    <path d="M445 ${g + 40}L445 ${g + 66}" stroke="${E.gold}" stroke-width="1.2"/>
    <path d="M452 ${g + 14}L446 ${g + 30}" stroke="${E.light}" stroke-width="1.6" opacity="0.6"/>
    <path d="M424 ${g + 2}L424 ${g + 80}M466 ${g + 2}L466 ${g + 80}" stroke="${K}" stroke-width="4"/><path d="M424 ${g + 2}L424 ${g + 80}M466 ${g + 2}L466 ${g + 80}" stroke="${E.gold}" stroke-width="2"/>
    ${[g, g + 74].map((y) => `<path d="${roughPoly([{ x: 418, y }, { x: 472, y }, { x: 472, y: y + 9 }, { x: 418, y: y + 9 }], r, 0.4)}" fill="${E.gold}" stroke="${K}" stroke-width="1.6"/><path d="M420 ${y + 2}L470 ${y + 2}" stroke="${E.light}" stroke-width="1.2" opacity="0.8"/>`).join('')}`;
  // On the upper shelf: a rolled chart with gold caps, a stoppered bottle, a small armillary sphere.
  const scroll = `<path d="${roughPoly([{ x: 90, y: 146 }, { x: 228, y: 146 }, { x: 228, y: 124 }, { x: 90, y: 124 }], r, 0.6)}" fill="${INK.bone}" stroke="${K}" stroke-width="2"/>
    ${shade(roughPoly([{ x: 90, y: 146 }, { x: 228, y: 146 }, { x: 228, y: 136 }, { x: 90, y: 136 }], r, 0.4), [86, 134, 150, 14], 0, 3, r, 0.25, 0.8, INK.umber)}
    <path d="${ellipse(229, 135, 7, 11)}" fill="${E.gold}" stroke="${K}" stroke-width="1.6"/><path d="${ellipse(89, 135, 5, 11)}" fill="${E.gold}" stroke="${K}" stroke-width="1.6"/>
    <path d="M150 124L150 146" stroke="${INK.oxblood}" stroke-width="5"/><path d="M150 146L146 156M150 146L155 155" stroke="${INK.oxblood}" stroke-width="2.6" stroke-linecap="round"/>`;
  const bottleBody = roughPoly([{ x: 268, y: 146 }, { x: 308, y: 146 }, { x: 308, y: 104 }, { x: 296, y: 92 }, { x: 296, y: 74 }, { x: 280, y: 74 }, { x: 280, y: 92 }, { x: 268, y: 104 }], r, 0.6);
  const bottle = `${cast(bottleBody, -5, 3)}<path d="${bottleBody}" fill="${E.night}" stroke="${K}" stroke-width="2"/>
    <path d="${roughPoly([{ x: 272, y: 114 }, { x: 304, y: 114 }, { x: 304, y: 132 }, { x: 272, y: 132 }], r, 0.3)}" fill="${INK.bone}" stroke="${K}" stroke-width="1.2"/>
    <path d="M278 120H298M280 126H294" stroke="${INK.umber}" stroke-width="1.2"/>
    <path d="${roughPoly([{ x: 278, y: 74 }, { x: 298, y: 74 }, { x: 296, y: 62 }, { x: 280, y: 62 }], r, 0.3)}" fill="${E.gold}" stroke="${K}" stroke-width="1.4"/>
    <path d="M302 108L303 142M286 80L286 90" stroke="${E.light}" stroke-width="2" opacity="0.5" stroke-linecap="round"/>`;
  const ax = 362;
  const ay = 104;
  const armillary = `<path d="${ellipse(ax - 4, 146, 22, 4)}" fill="${K}" opacity="0.45"/>
    <path d="${roughPoly([{ x: ax - 16, y: 146 }, { x: ax + 16, y: 146 }, { x: ax + 10, y: 138 }, { x: ax - 10, y: 138 }], r, 0.3)}" fill="${E.gold}" stroke="${K}" stroke-width="1.6"/>
    <path d="M${ax} 138L${ax} ${ay + 24}" stroke="${K}" stroke-width="4.4"/><path d="M${ax} 138L${ax} ${ay + 24}" stroke="${E.gold}" stroke-width="2.2"/>
    <g class="armillary-rings" fill="none" style="transform-origin:${ax}px ${ay}px">
      <path d="${ellipse(ax, ay, 25, 25)}" stroke="${K}" stroke-width="5"/><path d="${ellipse(ax, ay, 25, 25)}" stroke="${E.gold}" stroke-width="2.8"/>
      <ellipse cx="${ax}" cy="${ay}" rx="25" ry="8" transform="rotate(-24 ${ax} ${ay})" stroke="${K}" stroke-width="4.4"/><ellipse cx="${ax}" cy="${ay}" rx="25" ry="8" transform="rotate(-24 ${ax} ${ay})" stroke="${E.gold}" stroke-width="2.2"/>
      <ellipse cx="${ax}" cy="${ay}" rx="9" ry="25" stroke="${K}" stroke-width="4"/><ellipse cx="${ax}" cy="${ay}" rx="9" ry="25" stroke="${E.rim}" stroke-width="2"/>
      <path d="${roughArc(ax, ay, 23.4, 200, 280, r, 0.2)}" stroke="${E.light}" stroke-width="1.4" opacity="0.8"/>
    </g>
    ${setJewel('blue', ax, ay, 5)}`;
  const bracket = (bx: number, by: number) => `<path d="M${bx} ${by}L${bx + 12} ${by}L${bx + 12} ${by + 8}C${bx + 12} ${by + 26} ${bx + 4} ${by + 34} ${bx} ${by + 38}C${bx + 4} ${by + 26} ${bx} ${by + 16} ${bx} ${by}Z" fill="${E.gold}" stroke="${K}" stroke-width="1.6"/>`;
  return `<g class="study-shelf">
    ${cast(upper, -4, 9, 0.5)}
    <path d="${upper}" fill="${INK.umber}" stroke="${K}" stroke-width="2.4"/>
    <path d="${roughLine(62, 148, 408, 146, r, 0.4, 8)}" stroke="${E.gold}" stroke-width="1.4" opacity="0.4" fill="none"/>
    ${scroll}${bottle}
    <g class="study-armillary" data-toy="armillary">${armillary}<rect x="${ax - 30}" y="${ay - 30}" width="60" height="74" fill="transparent"/></g>
    ${books}
    <g class="study-jar" data-toy="jar" style="transform-origin:370px 296px">
    ${cast(jar, -5, 3)}
    <path d="${jar}" fill="${INK.verdigris}" fill-opacity="0.32" stroke="${K}" stroke-width="2"/>
    ${pebbles}
    <path d="M394 240L396 286M342 244L341 262" stroke="${E.light}" stroke-width="2.4" opacity="0.4" stroke-linecap="round"/>
    <path d="${lid}" fill="${E.gold}" stroke="${K}" stroke-width="2"/><path d="M346 214L394 214" stroke="${E.light}" stroke-width="1.4" opacity="0.8"/>
    </g>
    <g class="study-hourglass" data-toy="hourglass" style="transform-origin:445px ${g + 41.5}px">${hourglass}</g>
    <g class="shelf-fx"></g>
    ${cast(plank, -4, 10, 0.5)}
    <path d="${plank}" fill="${INK.umber}" stroke="${K}" stroke-width="2.4"/>
    <path d="${roughLine(32, 298, 480, 295, r, 0.5, 12)}" stroke="${E.gold}" stroke-width="1.6" opacity="0.4" fill="none"/>
    ${bracket(72, 318)}${bracket(440, 317)}${bracket(84, 165)}${bracket(380, 164)}
  </g>`;
}

/* ───────────── the table ───────────── */

/** The walnut top, its grain, the candle's light pooled on it, and the tooled leather blotter. */
function table(r: Rand): string {
  let grain = '';
  for (let i = 0; i < 15; i++) {
    const y = TABLE + 24 + i * 23 + jit(r) * 6;
    grain += roughLine(0, y, W, y + jit(r) * 10, r, 2.4, 20);
  }
  let sheen = '';
  for (let i = 0; i < 6; i++) {
    const y = TABLE + 50 + i * 52 + jit(r) * 8;
    sheen += roughLine(1100 + jit(r) * 40, y, 1580, y + jit(r) * 6, r, 1.4, 10);
  }
  // The blotter, in perspective under the board: forest leather, a gold-tooled double rule, corner lozenges.
  const corners = [{ x: 512, y: 588 }, { x: 1088, y: 588 }, { x: 1144, y: 908 }, { x: 456, y: 908 }];
  const inset = (t: number, v: number): Pt[] => {
    const lerp = (a: Pt, b: Pt, k: number): Pt => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k });
    const top = (k: number) => lerp(corners[0], corners[1], k);
    const bot = (k: number) => lerp(corners[3], corners[2], k);
    return [lerp(top(t), bot(t), v), lerp(top(1 - t), bot(1 - t), v), lerp(top(1 - t), bot(1 - t), 1.2), lerp(top(t), bot(t), 1.2)];
  };
  const leather = roughPoly(corners, r, 1);
  const rule1 = roughPoly(inset(0.03, 0.06), r, 0.6);
  const rule2 = roughPoly(inset(0.045, 0.1), r, 0.6);
  const lozenges = inset(0.045, 0.1).slice(0, 2).map((p) => `<path d="M${p.x} ${p.y - 7}L${p.x + 7} ${p.y}L${p.x} ${p.y + 7}L${p.x - 7} ${p.y}Z" fill="${E.gold}" stroke="${K}" stroke-width="1.2"/>`).join('');
  return `<g class="study-table">
    <path d="${roughPoly([{ x: 0, y: TABLE }, { x: W, y: TABLE - 4 }, { x: W, y: H }, { x: 0, y: H }], r, 2)}" fill="${INK.umber}"/>
    <path d="${grain}" stroke="${K}" stroke-width="1.6" fill="none" opacity="0.38"/>
    <path d="${sheen}" stroke="${E.gold}" stroke-width="1.4" fill="none" opacity="0.08"/>
    <path d="${roughLine(0, TABLE + 1, W, TABLE - 3, r, 0.8, 24)}" stroke="${E.gold}" stroke-width="2.4" fill="none" opacity="0.4"/>
    <path d="${roughLine(0, TABLE + 6, W, TABLE + 2, r, 0.8, 24)}" stroke="${K}" stroke-width="2" fill="none" opacity="0.5"/>
    <path d="${ellipse(1300, 724, 330, 92)}" fill="${INK.gilt}" opacity="0.045"/>
    <path d="${ellipse(1310, 722, 200, 56)}" fill="${INK.gilt}" opacity="0.06"/>
    ${cast(leather, -10, 6, 0.4)}
    <path d="${leather}" fill="${E.forest}" stroke="${K}" stroke-width="2.4"/>
    ${shade(leather, [440, 580, 330, 330], 62, 5, r, 0.3)}
    <path d="${rule1}" fill="none" stroke="${E.gold}" stroke-width="1.6" opacity="0.75"/>
    <path d="${rule2}" fill="none" stroke="${E.gold}" stroke-width="0.9" opacity="0.5"/>
    ${lozenges}
    <path d="${roughLine(1090, 592, 1140, 900, r, 0.6, 10)}" stroke="${E.light}" stroke-width="1.6" opacity="0.18" fill="none"/>
  </g>`;
}

/* ───────────── the old board, and the stones left on it ───────────── */

const BOARD_TL = { x: 640, y: 618 };
const BOARD_TR = { x: 960, y: 618 };
const BOARD_BL = { x: 586, y: 862 };
const BOARD_BR = { x: 1014, y: 862 };

/** A place on the old board's face, 0 to 1 across and down it, seen from the chair. */
function at(u: number, v: number): Pt {
  // A touch of foreshortening; the frame extends a little past 0 and 1, so keep the sign.
  const vv = Math.sign(v) * Math.abs(v) ** 1.08;
  const x0 = BOARD_TL.x + (BOARD_BL.x - BOARD_TL.x) * vv;
  const x1 = BOARD_TR.x + (BOARD_BR.x - BOARD_TR.x) * vv;
  return { x: x0 + (x1 - x0) * u, y: BOARD_TL.y + (BOARD_BL.y - BOARD_TL.y) * vv };
}

/** Where one of the old board's twenty-four points lies on the stage. */
export function boardPoint(index: number): Pt {
  if (ENGRAVED) return egBoardPoint(index);
  const pt = CLASSIC.points[index];
  return at((pt.x - 8) / 84, (pt.y - 8) / 84);
}

/** A stone left on the old board: the point it stands on and its color. */
export type StudyStone = readonly [number, Color];

/**
 * The stones left where the last study ended: two reds a point short of a mill, with a third red and
 * the blues and the green about the board, so a hand idling over it can make one.
 */
export const STUDY_STONES: readonly StudyStone[] = ENGRAVED ? EG_STUDY_STONES : [[0, 'red'], [1, 'red'], [20, 'red'], [9, 'blue'], [12, 'blue'], [21, 'blue'], [14, 'green']];

/** A stone standing on a point of the old board, nearer stones drawn larger; it can be taken up and moved. */
export function studyStone(index: number, color: Color): string {
  if (ENGRAVED) return egStudyStone(index, color);
  const p = boardPoint(index);
  const s = 0.92 + ((p.y - 618) / 244) * 0.46;
  return `<g class="study-stone" data-toy="stone" data-at="${index}" data-color="${color}">${LOOK_NEW ? deskStone(color, p.x, p.y, s) : tableStone(color, p.x, p.y, s)}<path d="${ellipse(p.x, p.y - 3, 22, 18)}" fill="transparent"/></g>`;
}

/** The stones on the old board, farthest first so the nearer stand in front. */
export function studyStones(stones: Iterable<StudyStone>): string {
  return [...stones].sort((a, b) => boardPoint(a[0]).y - boardPoint(b[0]).y || a[0] - b[0]).map(([index, color]) => studyStone(index, color)).join('');
}

/** The mills standing on the old board: three stones of one color on one line. */
export function standingMills(stones: Iterable<StudyStone>): number[] {
  const on = new Map(stones);
  return CLASSIC.mills.flatMap((mill, id) => {
    const color = on.get(mill[0]);
    return color && mill.every((point) => on.get(point) === color) ? [id] : [];
  });
}

/** A standing mill's groove lit gold under its stones, each stone in a ring of light; one just made (`fresh`) flares as it lights. */
export function studyMills(ids: readonly number[], fresh: readonly number[] = []): string {
  if (ENGRAVED) return egStudyMills(ids, fresh);
  if (LOOK_NEW) return ids.map((id) => deskMill(CLASSIC.mills[id].map((point) => boardPoint(point)), fresh.includes(id))).join('');
  return ids.map((id) => {
    const mill = CLASSIC.mills[id];
    const p = boardPoint(mill[0]);
    const q = boardPoint(mill[2]);
    const d = `M${p.x.toFixed(1)} ${p.y.toFixed(1)}L${q.x.toFixed(1)} ${q.y.toFixed(1)}`;
    // Each stone of the mill stands in a ring of light, two steps of gold that show round its bezel.
    const rings = mill.map((point) => {
      const c = boardPoint(point);
      const s = 0.92 + ((c.y - 618) / 244) * 0.46;
      return `<path d="${ellipse(c.x, c.y - 1.5 * s, 25 * s, 17 * s)}" fill="${E.gold}" opacity="0.3"/><path d="${ellipse(c.x, c.y - 1.5 * s, 20 * s, 13.5 * s)}" fill="${E.gold}" opacity="0.5"/>`;
    }).join('');
    return `<g class="study-mill${fresh.includes(id) ? ' fresh' : ''}" stroke-linecap="round">${rings}<path d="${d}" stroke="${INK.gilt}" stroke-width="12" opacity="0.26"/><path d="${d}" stroke="${E.gold}" stroke-width="5"/><path d="${d}" stroke="${E.light}" stroke-width="2"/></g>`;
  }).join('');
}

/** The old board on the table, seen from the chair: brass at its corners, its grooves cut with a bright lip. */
function oldBoard(r: Rand, left: readonly StudyStone[]): string {
  const frameOut = roughPoly([at(-0.08, -0.08), at(1.08, -0.08), at(1.08, 1.06), at(-0.08, 1.06)], r, 1.2);
  const inlay = roughPoly([at(-0.055, -0.055), at(1.055, -0.055), at(1.055, 1.04), at(-0.055, 1.04)], r, 0.6);
  const face = roughPoly([at(-0.03, -0.03), at(1.03, -0.03), at(1.03, 1.02), at(-0.03, 1.02)], r, 0.8);
  const point = boardPoint;
  const grooves = CLASSIC.mills.map((mill) => {
    const p = point(mill[0]);
    const q = point(mill[2]);
    return roughLine(p.x, p.y, q.x, q.y, r, 0.7);
  }).join('');
  const depth = (y: number) => 0.75 + ((y - 618) / 244) * 0.35;
  const seats = CLASSIC.points.map((_, i) => {
    const p = point(i);
    const s = depth(p.y);
    return `<path d="${ellipse(p.x, p.y, 7.4 * s, 5 * s)}" fill="${E.gold}" stroke="${K}" stroke-width="1.4"/><path d="${ellipse(p.x - 2 * s, p.y - 1.4 * s, 2 * s, 1.3 * s)}" fill="${E.light}" opacity="0.8"/>`;
  }).join('');
  const caps = ([[-0.08, -0.08, 1, 1], [1.08, -0.08, -1, 1], [1.08, 1.06, -1, -1], [-0.08, 1.06, 1, -1]] as const).map(([u, v, du, dv]) => {
    const a = at(u, v);
    const b = at(u + du * 0.13, v);
    const c = at(u, v + dv * 0.13);
    const rivet = at(u + du * 0.035, v + dv * 0.035);
    return `<path d="M${a.x} ${a.y}L${b.x} ${b.y}L${c.x} ${c.y}Z" fill="${E.gold}" stroke="${K}" stroke-width="1.8" stroke-linejoin="round"/><path d="${ellipse(rivet.x, rivet.y, 2.6, 2)}" fill="${E.rim}" stroke="${K}" stroke-width="0.8"/>`;
  }).join('');
  let wear = '';
  for (let i = 0; i < 16; i++) {
    const p = at(r(), r());
    wear += roughLine(p.x, p.y, p.x + jit(r) * 16, p.y + jit(r) * 6, r, 0.6, 2);
  }
  return `<g class="study-board" data-toy="board">
    ${cast(frameOut, -16, 9, 0.45)}
    <path d="${frameOut}" fill="${INK.umber}" stroke="${K}" stroke-width="3"/>
    ${shade(frameOut, [560, 600, 160, 290], 60, 4, r, 0.35)}
    <path d="${inlay}" fill="none" stroke="${E.gold}" stroke-width="1.6" opacity="0.8"/>
    <path d="${face}" fill="${INK.bone}" stroke="${K}" stroke-width="2"/>
    <path d="${face}" fill="${INK.vellum}" opacity="0.42"/>
    ${shade(face, [580, 610, 200, 270], 66, 5, r, 0.2, 1, INK.umber)}
    <path d="${wear}" stroke="${INK.vellum}" stroke-width="2" fill="none" opacity="0.7"/>
    <path d="${grooves}" stroke="${K}" stroke-width="3.6" fill="none" stroke-linecap="round"/>
    <path d="${grooves}" transform="translate(0.6 1.6)" stroke="${E.gold}" stroke-width="1.1" fill="none" stroke-linecap="round" opacity="0.7"/>
    ${seats}
    ${caps}
    <g class="study-mills">${studyMills(standingMills(left))}</g>
    <g class="study-stones">${studyStones(left)}</g>
  </g>`;
}

/** The Codex, left open: oxblood leather tooled in gold, gilt page edges, a diagram set with rubies, a ribbon. */
function manuscript(r: Rand): string {
  const left = roughPoly([{ x: 180, y: 640 }, { x: 352, y: 628 }, { x: 356, y: 818 }, { x: 150, y: 830 }], r, 1.4);
  const right = roughPoly([{ x: 352, y: 628 }, { x: 524, y: 642 }, { x: 556, y: 834 }, { x: 356, y: 818 }], r, 1.4);
  const cover = roughPoly([{ x: 168, y: 632 }, { x: 536, y: 634 }, { x: 572, y: 850 }, { x: 136, y: 846 }], r, 1.6);
  const tooling = roughPoly([{ x: 160, y: 834 }, { x: 556, y: 838 }, { x: 562, y: 845 }, { x: 146, y: 841 }], r, 0.6);
  let script = '';
  for (let i = 0; i < 7; i++) {
    const y = 666 + i * 20;
    script += roughLine((i < 2 ? 408 : 380) + i * 1.6, y, 512 + i * 4, y + 2, r, 1, 7);
  }
  for (let i = 0; i < 3; i++) {
    const y = 770 + i * 17;
    script += roughLine(180 - i * 4, y, 330, y - 2, r, 1, 7);
  }
  let edges = '';
  for (let i = 1; i <= 3; i++) edges += roughLine(152 - i, 830 + i * 3, 354, 818 + i * 3, r, 0.4, 6) + roughLine(358, 818 + i * 3, 556 + i, 834 + i * 3, r, 0.4, 6);
  const ring = roughCircle(258, 702, 40, r, 1.2, 18);
  const tri = roughPoly([{ x: 258, y: 664 }, { x: 292, y: 724 }, { x: 224, y: 724 }], r, 1);
  const cap = roughPoly([{ x: 380, y: 654 }, { x: 402, y: 655 }, { x: 402, y: 678 }, { x: 381, y: 677 }], r, 0.4);
  return `<g class="study-manuscript">
    ${cast(cover, -12, 8, 0.45)}
    <path d="${cover}" fill="${INK.oxblood}" stroke="${K}" stroke-width="2.4"/>
    ${shade(cover, [130, 620, 120, 240], 60, 4, r, 0.4)}
    <path d="${tooling}" fill="none" stroke="${E.gold}" stroke-width="1.4" opacity="0.8"/>
    <path d="${edges}" stroke="${E.gold}" stroke-width="1.6" fill="none" opacity="0.85"/>
    <path d="${left}" fill="${INK.bone}" stroke="${K}" stroke-width="2"/>
    <path d="${right}" fill="${INK.bone}" stroke="${K}" stroke-width="2"/>
    ${shade(`${left}${right}`, [300, 628, 90, 210], 90, 5, r, 0.55, 1.4, INK.vellum)}
    ${shade(left, [146, 626, 60, 210], 70, 5, r, 0.3, 1, INK.vellum)}
    <path d="${script}" stroke="${INK.umber}" stroke-width="1.8" fill="none" opacity="0.8"/>
    <path d="${cap}" fill="${INK.oxblood}" stroke="${K}" stroke-width="1.2"/>
    <path d="M391 659L397 666L391 673L385 666Z" fill="${E.gold}"/>
    <path d="${ring}" stroke="${E.night}" stroke-width="3" fill="none"/>
    <path d="${roughCircle(258, 702, 33, r, 0.8, 16)}" stroke="${E.gold}" stroke-width="1.4" fill="none" opacity="0.9"/>
    <path d="${tri}" stroke="${E.rim}" stroke-width="2" fill="none"/>
    ${[[258, 664], [292, 724], [224, 724]].map(([x, y]) => setJewel('red', x, y, 5.6)).join('')}
    <path d="M354 628C352 700 360 760 350 862" stroke="${K}" stroke-width="7.4" fill="none" stroke-linecap="round" opacity="0.6"/>
    <path d="M354 628C352 700 360 760 350 862" stroke="${INK.oxblood}" stroke-width="5" fill="none" stroke-linecap="round"/>
    <path d="M346 860L350 876L354 864L360 875L357 858Z" fill="${INK.oxblood}" stroke="${K}" stroke-width="1.2"/>
  </g>`;
}

/** The inkwell, night-blue glass with a gold collar, and the quill standing in it. */
function quill(r: Rand): string {
  const pot = roughPoly([{ x: 572, y: 652 }, { x: 618, y: 652 }, { x: 626, y: 692 }, { x: 564, y: 692 }], r, 1);
  const feather = `M592 640 C566 590 520 540 470 512 C500 548 532 590 562 626 Z`;
  return `<g class="study-quill">
    <path d="${ellipse(584, 694, 40, 7)}" fill="${K}" opacity="0.45"/>
    <path d="${pot}" fill="${E.night}" stroke="${K}" stroke-width="2"/>
    <path d="M614 660L620 688" stroke="${E.light}" stroke-width="2.4" opacity="0.45" stroke-linecap="round"/>
    <path d="${roughPoly([{ x: 574, y: 652 }, { x: 616, y: 652 }, { x: 613, y: 641 }, { x: 577, y: 641 }], r, 0.4)}" fill="${E.gold}" stroke="${K}" stroke-width="1.6"/>
    <path d="M578 644L612 644" stroke="${E.light}" stroke-width="1.2" opacity="0.8"/>
    <path d="${feather}" fill="${INK.bone}" stroke="${K}" stroke-width="2"/>
    ${shade(feather, [470, 510, 130, 140], -50, 6, r, 0.6, 1, INK.vellum)}
    <path d="M592 642 C560 600 520 556 476 518" stroke="${E.rim}" stroke-width="1.6" fill="none"/>
    <path d="M540 590L548 580M524 572L532 562M508 556L514 547" stroke="${E.gold}" stroke-width="1.2" opacity="0.7"/>
  </g>`;
}

/** The candle on its dish of brass, the dish lit gold where the flame is nearest. */
function candle(r: Rand): string {
  const wax = roughPoly([{ x: 1302, y: 606 }, { x: 1338, y: 606 }, { x: 1340, y: 706 }, { x: 1300, y: 706 }], r, 0.8);
  const drip = `M1306 606 C1304 626 1310 636 1308 650 C1312 640 1314 622 1316 606 Z M1330 606 C1334 616 1330 628 1334 636 C1338 624 1336 614 1336 606 Z`;
  const dish = roughPoly([{ x: 1262, y: 704 }, { x: 1382, y: 704 }, { x: 1368, y: 724 }, { x: 1276, y: 724 }], r, 0.8);
  return `<g class="study-candle" data-toy="candle">
    <path d="${ellipse(1318, 728, 76, 12)}" fill="${K}" opacity="0.45"/>
    <path d="M1380 710 C1402 702 1410 722 1390 730" stroke="${K}" stroke-width="7" fill="none"/>
    <path d="M1380 710 C1402 702 1410 722 1390 730" stroke="${E.gold}" stroke-width="3.6" fill="none"/>
    <path d="${dish}" fill="${E.gold}" stroke="${K}" stroke-width="2"/>
    <path d="${roughLine(1278, 718, 1366, 718, r, 0.4, 6)}" stroke="${E.rim}" stroke-width="3" fill="none" opacity="0.8"/>
    <path d="${roughLine(1268, 707, 1376, 707, r, 0.4, 6)}" stroke="${E.light}" stroke-width="1.8" fill="none"/>
    <path d="${wax}" fill="${INK.bone}" stroke="${K}" stroke-width="2"/>
    ${shade(wax, [1296, 600, 18, 110], 70, 3.4, r, 0.5, 1, INK.vellum)}
    <path d="${drip}" fill="${INK.bone}" stroke="${K}" stroke-width="1.4"/>
    <path d="M1320 606 L1320 592" stroke="${K}" stroke-width="2.4"/>
    <path d="M1333 616 L1335 700" stroke="${E.light}" stroke-width="2.6" opacity="0.6"/>
    <rect x="1290" y="536" width="60" height="70" fill="transparent"/>
  </g>`;
}

/** A stack of coins from the purse, and two lying loose, each struck with a small star. */
function coins(r: Rand): string {
  const coin = (x: number, y: number, rx: number, top: boolean) => {
    const ry = rx * 0.36;
    return `<path d="${ellipse(x, y + 3.6, rx, ry)}" fill="${E.rim}" stroke="${K}" stroke-width="1.6"/>
      <path d="${ellipse(x, y, rx, ry)}" fill="${E.gold}" stroke="${K}" stroke-width="1.6"/>
      ${top ? `<path d="${ellipse(x, y, rx * 0.7, ry * 0.66)}" fill="none" stroke="${E.rim}" stroke-width="1.2"/><path d="${star(x, y, ry * 0.55)}" transform="translate(${x} ${y}) scale(1.8 1) translate(${-x} ${-y})" fill="${E.rim}"/>` : ''}
      <path d="${roughArc(x, y, rx * 0.9, 200, 290, r, 0.2)}" transform="translate(${x} ${y}) scale(1 0.36) translate(${-x} ${-y})" stroke="${E.light}" stroke-width="2.2" fill="none" opacity="0.85"/>`;
  };
  let stack = '';
  for (let i = 0; i < 6; i++) stack += coin(1234 + jit(r) * 2.4, 836 - i * 7, 24, i === 5);
  return `<g class="study-coins">
    <path d="${ellipse(1222, 842, 36, 10)}" fill="${K}" opacity="0.45"/>
    <path d="${ellipse(1180, 872, 22, 7)}" fill="${K}" opacity="0.4"/>
    ${coin(1190, 866, 21, true)}
    ${coin(1288, 874, 20, true)}
    ${stack}
  </g>`;
}

/** The bag of stones: velvet gathered at the neck by a gold cord, and three stones spilled before it. */
function pouch(r: Rand): string {
  const cx = 1440;
  const cy = 808;
  const body = roughPoly([{ x: cx - 30, y: cy - 20 }, { x: cx + 30, y: cy - 20 }, { x: cx + 50, y: cy + 10 }, { x: cx + 46, y: cy + 44 }, { x: cx + 6, y: cy + 56 }, { x: cx - 42, y: cy + 48 }, { x: cx - 52, y: cy + 14 }], r, 1.4);
  const neck = roughPoly([{ x: cx - 18, y: cy - 40 }, { x: cx + 20, y: cy - 42 }, { x: cx + 26, y: cy - 18 }, { x: cx - 26, y: cy - 16 }], r, 1);
  const lip = roughPoly([{ x: cx - 26, y: cy - 40 }, { x: cx - 10, y: cy - 52 }, { x: cx + 4, y: cy - 44 }, { x: cx + 16, y: cy - 54 }, { x: cx + 28, y: cy - 40 }], r, 1, false);
  return `<g class="study-pouch">
    ${cast(body, -14, 8, 0.45)}
    <path d="${body}" fill="${INK.oxblood}" stroke="${K}" stroke-width="2.4"/>
    ${shade(body, [cx - 56, cy - 24, 64, 84], 64, 3.6, r, 0.5)}
    <path d="${roughLine(cx - 18, cy - 14, cx - 26, cy + 40, r, 1.6, 5)}${roughLine(cx + 8, cy - 14, cx + 12, cy + 50, r, 1.6, 5)}" stroke="${K}" stroke-width="1.4" fill="none" opacity="0.5"/>
    <path d="${roughArc(cx, cy + 14, 42, 300, 380, r, 0.6)}" stroke="${E.ruby}" stroke-width="2.2" fill="none" opacity="0.55"/>
    <path d="${neck}" fill="${INK.oxblood}" stroke="${K}" stroke-width="2"/>
    ${shade(neck, [cx - 28, cy - 44, 30, 30], 64, 3.6, r, 0.5)}
    <path d="${lip}" fill="none" stroke="${K}" stroke-width="2"/>
    <path d="M${cx - 28} ${cy - 20} Q${cx} ${cy - 10} ${cx + 28} ${cy - 22}" stroke="${K}" stroke-width="5.4" fill="none"/>
    <path d="M${cx - 28} ${cy - 20} Q${cx} ${cy - 10} ${cx + 28} ${cy - 22}" stroke="${E.gold}" stroke-width="3" fill="none"/>
    <path d="M${cx + 26} ${cy - 20} Q${cx + 44} ${cy - 18} ${cx + 46} ${cy + 2} M${cx + 26} ${cy - 20} Q${cx + 34} ${cy - 6} ${cx + 30} ${cy + 8}" stroke="${K}" stroke-width="4.4" fill="none" stroke-linecap="round"/>
    <path d="M${cx + 26} ${cy - 20} Q${cx + 44} ${cy - 18} ${cx + 46} ${cy + 2} M${cx + 26} ${cy - 20} Q${cx + 34} ${cy - 6} ${cx + 30} ${cy + 8}" stroke="${E.gold}" stroke-width="2.2" fill="none" stroke-linecap="round"/>
    ${setJewel('green', cx + 46, cy + 4, 3)}${setJewel('red', cx + 30, cy + 10, 3)}
    ${tableStone('blue', cx - 70, cy + 52, 0.9, false)}
    ${tableStone('green', cx - 98, cy + 66, 0.85, false)}
    ${tableStone('red', cx - 52, cy + 74, 0.9, false)}
  </g>`;
}

function papers(r: Rand): string {
  const sheet = (pts: Pt[], lines: number) => {
    const d = roughPoly(pts, r, 1.4);
    let rule = '';
    for (let i = 1; i <= lines; i++) {
      const t = i / (lines + 1);
      const a = { x: pts[0].x + (pts[3].x - pts[0].x) * t, y: pts[0].y + (pts[3].y - pts[0].y) * t };
      const b = { x: pts[1].x + (pts[2].x - pts[1].x) * t, y: pts[1].y + (pts[2].y - pts[1].y) * t };
      rule += roughLine(a.x + 12, a.y, b.x - 18 - r() * 30, b.y, r, 0.8, 6);
    }
    return `${cast(d, -8, 5, 0.4)}<path d="${d}" fill="${INK.bone}" stroke="${K}" stroke-width="2"/><path d="${rule}" stroke="${INK.umber}" stroke-width="1.5" fill="none" opacity="0.6"/>`;
  };
  return `<g class="study-papers">
    ${sheet([{ x: 1360, y: 778 }, { x: 1592, y: 752 }, { x: 1612, y: 904 }, { x: 1380, y: 916 }], 6)}
    ${sheet([{ x: -20, y: 760 }, { x: 120, y: 770 }, { x: 110, y: 900 }, { x: -30, y: 905 }], 5)}
  </g>`;
}

/** The corners of the room fall away from the candle, in three steps of lacquer laid thinly; a press goes through them. */
function vignette(): string {
  return [[920, 600, 0.22], [800, 500, 0.16], [690, 430, 0.1]].map(([rx, ry, a]) =>
    `<path d="M-10 -10H${W + 10}V${H + 10}H-10Z${ellipse(800, 470, rx, ry)}" fill-rule="evenodd" fill="${K}" opacity="${a}" pointer-events="none"/>`).join('');
}

/** The candle's flame and glow, on their own layers above the scene. */
const CANDLE: Pt = { x: 1320, y: 584 };
const GLOW_REACH = 230;

export function studyScene(instrument: InstrumentId = 'astrolabe', seed = 7, stones: readonly StudyStone[] = STUDY_STONES, canContinue = false, bells = studyBells('shut')): string {
  if (ENGRAVED) return egStudyScene(stones, canContinue, bells);
  if (LOOK_NEW) return roomScene(instrument, seed, stones, bells);
  const r = rand(seed);
  const glow = [[GLOW_REACH - 10, 0.05], [150, 0.07], [90, 0.09]].map(([rad, a]) => `<path d="${roughCircle(CANDLE.x, CANDLE.y, rad, rand(40 + rad), 6, 26)}" fill="${INK.gilt}" opacity="${a}"/>`).join('');
  const lights = sceneLights(r);
  return `<svg class="study-scene" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax slice" aria-hidden="true" stroke-linejoin="round">
    ${wall(r)}
    ${bells}
    <path d="${ellipse(CANDLE.x, CANDLE.y - 40, 520, 300)}" fill="${INK.gilt}" opacity="0.03"/>
    ${nightWindow(r)}
    ${shelf(r)}
    ${table(r)}
    ${glow}
    ${manuscript(r)}
    ${quill(r)}
    ${oldBoard(r, stones)}
    <path d="${ellipse(1116, 772, 82, 14)}" fill="${K}" opacity="0.45"/>
    ${nest(instrumentArt(instrument, 2, 'instrument-art study-instrument'), 1060, 620, 150)}
    ${candle(r)}
    ${papers(r)}
    ${coins(r)}
    ${pouch(r)}
    ${tableStone('green', 1050, 866, 1.05, false)}
    ${tableStone('blue', 540, 878, 1.05, false)}
    ${vignette()}
  </svg>
  ${lights}`;
}

/** Every path's numbers to one decimal, a tenth of a unit being past what any screen shows: the room's markup is large. */
function slim(svg: string): string {
  return svg.replace(/ d="([^"]*)"/g, (_, d: string) => ` d="${d.replace(/-?\d+\.\d{2,}/g, (v) => String(Math.round(Number(v) * 10) / 10))}"`);
}

/**
 * The study in the new look (src/look.ts), drawn in studyroom.ts: the same room and every toy in it,
 * lived in. The flame, its light and the dust in it are the same small layers as the old look's.
 */
function roomScene(instrument: InstrumentId, seed: number, stones: readonly StudyStone[], bells: string): string {
  const r = rand(seed + 5);
  // A pool of warmth on the desk round the candle; the page's light layer carries the glow itself.
  const glow = [[260, 70, 0.06], [170, 46, 0.07]].map(([rx, ry, a]) => `<path d="${roughPoly(polygon(0, 0, 1, 36, 0).map((p) => ({ x: CANDLE.x - 10 + p.x * rx, y: 712 + p.y * ry })), rand(41 + rx), 2)}" fill="${INK.gilt}" opacity="${a}"/>`).join('');
  const geometry = {
    at,
    points: CLASSIC.points.map((_, i) => boardPoint(i)),
    lines: CLASSIC.mills.map((mill) => [boardPoint(mill[0]), boardPoint(mill[2])] as const),
  };
  const back = slim(`${roomWall(rand(seed + 1))}
    ${bells}
    ${roomWindow(rand(seed + 4))}
    ${roomShelf(rand(seed + 3))}
    ${deskTop(r)}
    ${glow}
    ${deskBlotter(r)}
    ${inkwell(r)}
    <g class="study-folio" data-act="codex" transform="translate(200 633) scale(3.05 2.85) rotate(-6 53 38) skewX(-4)">${paintedBinding()}</g>
    ${deskBoard(r, geometry, studyMills(standingMills(stones)), studyStones(stones))}
    <path d="${ellipse(1116, 772, 82, 14)}" fill="${K}" opacity="0.45"/>`);
  const front = slim(`${deskCandle(r)}
    ${deskPapers(r)}
    ${deskCoins(r)}
    ${deskPouch(r)}
    ${deskStone('green', 1050, 866, 1.05, false)}
    ${deskStone('blue', 540, 878, 1.05, false)}
    ${roomLight(rand(seed + 6))}`);
  return `<svg class="study-scene" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax slice" aria-hidden="true" stroke-linejoin="round">
    ${back}
    ${nest(instrumentArt(instrument, 2, 'instrument-art study-instrument'), 1060, 620, 150)}
    ${front}
  </svg>
  ${sceneLights(rand(seed + 2))}`;
}

/** The candle's flame, its glow and the dust turning in it, on their own layers above the scene; the same in both looks. */
function sceneLights(r: Rand): string {
  const flame = (h: number, w: number) => `M${CANDLE.x} ${CANDLE.y - h} C${CANDLE.x + w * 0.9} ${CANDLE.y - h * 0.55} ${CANDLE.x + w} ${CANDLE.y - 4} ${CANDLE.x} ${CANDLE.y + 8} C${CANDLE.x - w} ${CANDLE.y - 4} ${CANDLE.x - w * 0.8} ${CANDLE.y - h * 0.6} ${CANDLE.x} ${CANDLE.y - h} Z`;
  const motes = Array.from({ length: 9 }, () => {
    const a = r() * Math.PI * 2;
    const d = 30 + r() * 170;
    const dur = 10 + r() * 8;
    return `<i class="mote" style="--x:${(CANDLE.x + Math.cos(a) * d).toFixed(0)};--y:${(CANDLE.y + Math.sin(a) * d * 0.7).toFixed(0)};--m:${(2 + r() * 1.5).toFixed(1)}px;--d:${dur.toFixed(1)}s;--k:${(-r() * dur).toFixed(1)}s;--dx:${(jit(r) * 40).toFixed(0)}px;--dy:${(-20 - r() * 40).toFixed(0)}px"></i>`;
  }).join('');
  return `<div class="scene-lights" aria-hidden="true">
    <svg class="scene-light" style="--x:${CANDLE.x};--y:${CANDLE.y};--reach:${GLOW_REACH};--n:0" viewBox="${CANDLE.x - GLOW_REACH} ${CANDLE.y - GLOW_REACH} ${GLOW_REACH * 2} ${GLOW_REACH * 2}">${[[110, 0.05], [60, 0.07]].map(([rad, a]) => `<path d="${roughCircle(CANDLE.x, CANDLE.y, rad, rand(90 + rad), 5, 22)}" fill="${INK.gilt}" opacity="${a}"/>`).join('')}</svg>
    <svg class="scene-piece study-flame" style="--x:${CANDLE.x};--y:${CANDLE.y};--reach:40" viewBox="${CANDLE.x - 40} ${CANDLE.y - 40} 80 80">
      <path class="flame-smoke" d="M${CANDLE.x} ${CANDLE.y + 2}c-5 -8 5 -14 0 -22c-5 -8 5 -14 0 -22" stroke="${INK.vellum}" stroke-width="2" fill="none" stroke-linecap="round" opacity="0"/>
      <g class="flame-gust" style="transform-origin:${CANDLE.x}px ${CANDLE.y + 8}px">
        <g class="flame" style="transform-origin:${CANDLE.x}px ${CANDLE.y + 8}px">
          <path class="f1" d="${flame(34, 11)}" fill="${INK.oxblood}"/>
          <path class="f2" d="${flame(27, 8)}" fill="${INK.brass}"/>
          <path class="f3" d="${flame(18, 5)}" fill="${INK.gilt}"/>
          <path class="f4" d="${flame(9, 2.4)}" fill="${INK.bone}"/>
        </g>
      </g>
    </svg>
    ${motes}
  </div>`;
}

/** Where the candle's flame stands on the stage, for a breath to come at it from one side or the other. */
export const CANDLE_AT: Pt = ENGRAVED ? EG_CANDLE_AT : CANDLE;

/** The window's sky, for a falling star to cross: its sides, and the band above the roofs. */
export const SKY: { readonly left: number; readonly right: number; readonly top: number; readonly low: number } = ENGRAVED ? EG_SKY : { left: 1180, right: 1420, top: 70, low: 200 };

/** The foot of the books on the shelf, in the study's units: their dust rises from their tops. */
export const SHELF_BASE = ENGRAVED ? EG_SHELF_BASE : 296;

/**
 * A star falling across the window: a thin line along its path, the tail in sky blue (in the new look,
 * whose sky is lapis, a thread of bone), a brighter core and a bead of bone at its head. Each strand is one dash travelling down the same path (its length
 * normalized to 100), so the page moves the whole star by moving the dashes; `data-dash` is each one's length.
 */
export function meteor(from: Pt, to: Pt): string {
  if (ENGRAVED) return egMeteor(from, to);
  const d = `M${from.x.toFixed(1)} ${from.y.toFixed(1)}L${to.x.toFixed(1)} ${to.y.toFixed(1)}`;
  const strand = (dash: number, width: number, color: string, opacity: number) =>
    `<path d="${d}" pathLength="100" data-dash="${dash}" stroke="${color}" stroke-width="${width}" stroke-linecap="round" fill="none" opacity="${opacity}" stroke-dasharray="${dash} 400" stroke-dashoffset="${dash}"/>`;
  if (LOOK_NEW) return `<g class="meteor" opacity="0">${strand(40, 1.4, INK.bone, 0.5)}${strand(22, 2.2, INK.gilt, 0.9)}${strand(0.01, 4.4, INK.bone, 1)}</g>`;
  return `<g class="meteor" opacity="0">${strand(40, 1.4, E.sky, 0.55)}${strand(22, 2.2, E.light, 0.9)}${strand(0.01, 4.4, INK.bone, 1)}</g>`;
}

/**
 * The emblem of the opening pages and of Beyond the Ninth, drawn from the board itself: three nested
 * squares joined at their midpoints, the twenty-four points, one mill picked out in vermilion, inside a
 * ring of nine marks.
 */
export function emblem(seed = 4): string {
  const r = rand(seed);
  const toEmblem = (v: number) => 50 + (v - 50) * (30 / 42);
  const lines = CLASSIC.mills.map((mill) => {
    const a = CLASSIC.points[mill[0]];
    const b = CLASSIC.points[mill[2]];
    return roughLine(toEmblem(a.x), toEmblem(a.y), toEmblem(b.x), toEmblem(b.y), r, 0.25);
  }).join('');
  const lit = new Set(CLASSIC.mills[0]);
  const dots = CLASSIC.points.map((p, i) => `<path class="${lit.has(i) ? 'em-lit' : 'em-dot'}" d="${roughCircle(toEmblem(p.x), toEmblem(p.y), lit.has(i) ? 2.6 : 1.9, r, 0.15, 8)}"/>`).join('');
  const marks = Array.from({ length: 9 }, (_, i) => {
    const a = ((-90 + i * 40) * Math.PI) / 180;
    return roughLine(50 + Math.cos(a) * 43.5, 50 + Math.sin(a) * 43.5, 50 + Math.cos(a) * 47.5, 50 + Math.sin(a) * 47.5, r, 0.1, 1);
  }).join('');
  return `<svg class="emblem" viewBox="0 0 100 100" aria-hidden="true">
    <path class="em-ring" d="${roughCircle(50, 50, 46, r, 0.4, 40)}"/>
    <path class="em-ring thin" d="${roughCircle(50, 50, 41.5, r, 0.3, 40)}"/>
    <path class="em-mark" d="${marks}"/>
    <path class="em-line" d="${lines}"/>
    ${dots}
  </svg>`;
}

/* ───────────── the title: the plaque's rays, its chains, the menu's plates ───────────── */

/**
 * Rays fanned behind NINEFOLD on the plaque, in the manner of the case's crest: long and short in
 * turn, laid thinly so the plaque stays dark.
 */
export function plaqueRays(count = 36): string {
  const r = rand(61);
  let rays = '';
  for (let i = 0; i < count; i++) {
    const a = (Math.PI * 2 * i) / count + Math.PI / count;
    const reach = i % 2 ? 230 : 330;
    const w = i % 2 ? 0.03 : 0.045;
    const x1 = Math.cos(a - w) * reach;
    const y1 = Math.sin(a - w) * reach;
    const x2 = Math.cos(a + w) * reach;
    const y2 = Math.sin(a + w) * reach;
    rays += `M${(jit(r) * 0.6).toFixed(1)} 0L${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}Z`;
  }
  return `<svg class="plaque-rays" viewBox="-330 -330 660 660" aria-hidden="true"><path d="${rays}"/></svg>`;
}

/**
 * A brass chain for the plaque to hang from, drawn long and anchored at its foot: the element shows
 * as much of it as it is tall, and the rest runs up out of the room.
 */
export function titleChain(seed: number): string {
  const r = rand(seed);
  const links = 64;
  const pitch = 26;
  let flat = '';
  let edge = '';
  for (let i = 0; i < links; i++) {
    const y = i * pitch;
    flat += roughPoly([{ x: 2.6, y: y + 4 }, { x: 5, y: y + 1 }, { x: 9, y: y + 1 }, { x: 11.4, y: y + 4 }, { x: 11.4, y: y + 13 }, { x: 9, y: y + 16 }, { x: 5, y: y + 16 }, { x: 2.6, y: y + 13 }], r, 0.25);
    edge += `M7 ${y + 12.5}L7 ${y + pitch + 3.5}`;
  }
  return `<svg class="chain-art" viewBox="0 0 14 ${links * pitch + 4}" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <path d="${flat}" fill="none" stroke="${K}" stroke-width="4"/>
    <path d="${flat}" fill="none" stroke="${INK.brass}" stroke-width="2"/>
    <path d="${edge}" stroke="${K}" stroke-width="4.6" stroke-linecap="round"/>
    <path d="${edge}" stroke="${E.gold}" stroke-width="2.4" stroke-linecap="round"/>
  </svg>`;
}

/** The enamel a menu plate is fired in. */
export type PlateTone = 'night' | 'garnet' | 'forest';

/**
 * The frame of a menu plate, drawn to the plate's proportions: a gold rim with the lamp along its
 * upper edge and the burnt brass along its lower, a field of enamel shaded by hatching at its foot,
 * and a fine gold rule inside it. The first plate also carries a small star at its far end.
 */
export function plateArt(w: number, h: number, tone: PlateTone, seed: number, withStar = false): string {
  const r = rand(seed);
  const c = Math.round(h * 0.2);
  const chamfer = (inset: number, cut: number): Pt[] => [
    { x: inset + cut, y: inset }, { x: w - inset - cut, y: inset }, { x: w - inset, y: inset + cut },
    { x: w - inset, y: h - inset - cut }, { x: w - inset - cut, y: h - inset }, { x: inset + cut, y: h - inset },
    { x: inset, y: h - inset - cut }, { x: inset, y: inset + cut },
  ];
  const body = roughPoly(chamfer(1.5, c), r, 0.45);
  const field = roughPoly(chamfer(6.5, c - 3), r, 0.35);
  const rule = roughPoly(chamfer(10.5, c - 5), r, 0.3);
  const id = nextId('plate');
  const sx = w - 10.5 - (c - 5) - 14;
  return `<svg class="plate-art" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true">
    <path d="${body}" fill="${E.gold}" stroke="${K}" stroke-width="2.2"/>
    <path d="${roughLine(c + 1, 3.6, w - c - 1, 3.6, r, 0.3, 8)}" stroke="${E.light}" stroke-width="1.8" fill="none" stroke-linecap="round"/>
    <path d="${roughLine(c + 1, h - 3.6, w - c - 1, h - 3.6, r, 0.3, 8)}" stroke="${E.rim}" stroke-width="2.2" fill="none" stroke-linecap="round"/>
    <path d="${field}" fill="${E[tone]}" data-eg-ground="paper" stroke="${K}" stroke-width="1.5"/>
    <clipPath id="${id}"><path d="${field}"/></clipPath>
    <path d="${hatch(0, h * 0.5, w, h * 0.6, 32, 3.6, r, 0.3)}" clip-path="url(#${id})" fill="none" stroke="${K}" stroke-width="0.8" opacity="0.5"/>
    <path d="${rule}" fill="none" stroke="${E.gold}" stroke-width="1.1" opacity="0.62"/>
    ${withStar ? `<path class="plate-star" d="${star(sx, h / 2, h * 0.14)}" fill="${E.gold}" stroke="${K}" stroke-width="0.8"/>` : ''}
  </svg>`;
}

/**
 * The jewel at the near end of a plate, in a gold bezel: dark in its seat until its plate is under the
 * hand or the focus, then lit, with a facet. Its shape is its stone's, so it is known without its color.
 */
export function plateJewel(color: Color, seed: number): string {
  const r = rand(seed);
  const { shape, lit } = JEWEL_OF[color];
  const bezel = roughCircle(20, 20, 16.5, r, 0.3, 24);
  return `<svg class="plate-jewel" viewBox="0 0 42 42" aria-hidden="true">
    <path d="${bezel}" transform="translate(1.4 2.2)" fill="${K}" opacity="0.5"/>
    <path d="${bezel}" fill="${E.gold}" stroke="${K}" stroke-width="1.6"/>
    <path d="${roughArc(20, 20, 14.6, 200, 290, r, 0.2)}" fill="none" stroke="${E.light}" stroke-width="1.6" stroke-linecap="round"/>
    <circle cx="20" cy="20" r="12.4" fill="none" stroke="${E.rim}" stroke-width="2"/>
    <circle cx="20" cy="20" r="10.8" fill="${K}"/>
    <path d="${jewelPath(shape, 20, 20, 7.4)}" fill="${STONE_INK[color]}" data-tint="${color}" stroke="${K}" stroke-width="1.4" stroke-linejoin="round"/>
    <g class="gem-lit">
      <path d="${jewelPath(shape, 20, 20, 7.4)}" fill="${lit}" data-tint="${color}" stroke="${K}" stroke-width="1.4" stroke-linejoin="round"/>
      <circle cx="17.6" cy="17.3" r="2.3" fill="${E.light}" opacity="0.92"/>
    </g>
  </svg>`;
}
