import { enhancementsOf } from '../game/defs';
import { intrinsicOf, rarityOf } from '../game/intrinsic';
import type { Color, IntrinsicId, Rarity, StoneType } from '../game/types';
import { LOOK_NEW } from '../look';
import { rarityBookmark } from './engraved/finishes';
import { ENGRAVED } from '../edition';
import { INK, STONE_INK } from './palette';
import { fill as hatchFill, inPoly, lines as inkLines, pen, solid as inkSolid, stipple, dots as inkDots, toneLines, smooth, EVEN, poly as inkPoly, n2 } from './ink';
import { MARK as EG_MARK, PRINT as EG_PRINT, TINT_WASH, TINT_HATCH, stoneOutline, type Tint } from './engraved/kit';
import { hash, hatch, jit, nextId, polygon, rand, roughArc, roughCircle, roughLine, roughPoly, type Pt, type Rand } from './rough';
import { INTRINSIC_SIGILS, STONE_SIGILS, drawSigil } from './sigils';

/**
 * A stone is a physical object, read in three layers.
 *
 *   The body tells the colour without the colour: round for oxblood, a cut
 *   square for lapis, a hexagon for verdigris, and for a prismatic stone a
 *   rounded triangle whose enamel is all three inks at once.
 *
 *   The face tells what the stone was born as: its innate type, inlaid in
 *   ivory. An ingot, a pearl laid down in layers, a stepped flame, two
 *   serpents, a shape and its reflection, a coronet, a dark recess, two rings
 *   that cannot be parted, a ghost with a second outline, a crescent, a dark
 *   disk in its corona.
 *
 *   The bezel tells how rare it is: plain brass, then a ring of beads, then a
 *   milled edge, then gilt with a sunburst behind it.
 *
 * Inscriptions bought from the trader are cut in gold. On a plain Stone they
 * take the centre, as they always did; on a stone with a nature of its own
 * they are struck into the bezel as hallmarks.
 *
 * Each stone's id seeds its faults: its tilt, how its rim wanders, how the
 * hatching falls. A stone keeps them all run.
 */

export interface StoneLike {
  id?: string;
  color: Color;
  type: StoneType;
  enhancements?: StoneType[];
  baseValue?: number;
  intrinsic?: IntrinsicId;
  rarity?: Rarity;
  /** How far a sealed Geode has cracked. */
  cracks?: number;
  /** A Chimera, wearing the nature in `intrinsic`. */
  chimera?: boolean;
}

/** A Reuleaux triangle, point up: three arcs, each centred on the opposite corner. */
function reuleaux(scale: number): Pt[] {
  const R = 24.5 * scale;
  const corners = polygon(32, 33.5, R, 3, -90);
  const side = R * Math.sqrt(3);
  const pts: Pt[] = [];
  for (let i = 0; i < 3; i++) {
    const a = corners[i];
    const b = corners[(i + 1) % 3];
    const c = corners[(i + 2) % 3];
    const a0 = Math.atan2(a.y - c.y, a.x - c.x);
    const a1 = Math.atan2(b.y - c.y, b.x - c.x);
    let span = a1 - a0;
    if (span > Math.PI) span -= Math.PI * 2;
    if (span < -Math.PI) span += Math.PI * 2;
    for (let k = 0; k < 7; k++) {
      const t = a0 + (span * k) / 7;
      pts.push({ x: c.x + Math.cos(t) * side, y: c.y + Math.sin(t) * side });
    }
  }
  return pts;
}

/** A run along the prismatic stone's edge, between two bearings seen from its middle, in degrees. */
function reuleauxArc(scale: number, from: number, to: number): string {
  const R = 24.5 * scale;
  const corners = polygon(32, 33.5, R, 3, -90);
  const side = R * Math.sqrt(3);
  const pts: Pt[] = [];
  for (let i = 0; i < 3; i++) {
    const a = corners[i];
    const b = corners[(i + 1) % 3];
    const c = corners[(i + 2) % 3];
    const a0 = Math.atan2(a.y - c.y, a.x - c.x);
    let span = Math.atan2(b.y - c.y, b.x - c.x) - a0;
    if (span > Math.PI) span -= Math.PI * 2;
    if (span < -Math.PI) span += Math.PI * 2;
    for (let k = 0; k <= 40; k++) {
      const t = a0 + (span * k) / 40;
      const p = { x: c.x + Math.cos(t) * side, y: c.y + Math.sin(t) * side };
      let bearing = (Math.atan2(p.y - 33.5, p.x - 32) * 180) / Math.PI;
      if (bearing < 0) bearing += 360;
      if (bearing >= from && bearing <= to) pts.push(p);
    }
  }
  pts.sort((p, q) => Math.atan2(p.y - 33.5, p.x - 32) - Math.atan2(q.y - 33.5, q.x - 32));
  return pts.length > 1 ? `M${pts.map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join('L')}` : '';
}

function outline(color: Color, scale: number, r: Rand, amp: number): string {
  if (color === 'red') return roughCircle(32, 32, 25 * scale, r, amp, 22);
  if (color === 'blue') {
    const h = 24 * scale;
    const c = 8 * scale;
    const pts: Pt[] = [
      { x: 32 - h + c, y: 32 - h }, { x: 32 + h - c, y: 32 - h }, { x: 32 + h, y: 32 - h + c }, { x: 32 + h, y: 32 + h - c },
      { x: 32 + h - c, y: 32 + h }, { x: 32 - h + c, y: 32 + h }, { x: 32 - h, y: 32 + h - c }, { x: 32 - h, y: 32 - h + c },
    ];
    return roughPoly(pts, r, amp);
  }
  if (color === 'prismatic') return roughPoly(reuleaux(scale), r, amp * 0.6);
  return roughPoly(polygon(32, 32, 26.5 * scale, 6, -90), r, amp);
}

/**
 * Where the bezel runs, for beads and milling: the radius halfway through it. The prismatic stone's
 * is measured as on the round one, and onBezel carries it onto its own brass.
 */
function bezelRadius(color: Color): number {
  if (color === 'red' || color === 'prismatic') return 22.2;
  if (color === 'blue') return 21.4;
  return 21.8;
}

/**
 * How far the prismatic stone's edge lies from (32,32) along a bearing, in radians clockwise from
 * east. A Reuleaux triangle is where three disks overlap, one round each corner, so its edge is the
 * nearest of their far sides.
 */
function reuleauxReach(scale: number, a: number): number {
  const R = 24.5 * scale;
  const side = R * Math.sqrt(3);
  const ux = Math.cos(a);
  const uy = Math.sin(a);
  let reach = Infinity;
  for (const c of polygon(32, 33.5, R, 3, -90)) {
    const b = (32 - c.x) * ux + (32 - c.y) * uy;
    const q = (32 - c.x) ** 2 + (32 - c.y) ** 2 - side * side;
    reach = Math.min(reach, -b + Math.sqrt(b * b - q));
  }
  return reach;
}

/**
 * How far from (32,32) a mark on the bezel sits along a bearing, in radians: `at` is the distance it
 * is given, measured as on the round oxblood stone, whose brass runs from 19.5 out to 25. Every other
 * body keeps the distance it is given. The prismatic stone's rounded triangle comes nearer the middle
 * on its sides than at its corners, so there a mark is carried to the same place across its own
 * brass, and one standing out past the rim stands as far past it.
 */
export function onBezel(color: Color, a: number, at: number): number {
  if (color !== 'prismatic') return at;
  const inner = reuleauxReach(0.78, a);
  const outer = reuleauxReach(1, a);
  if (at >= 25) return outer + (at - 25);
  return inner + ((at - 19.5) * (outer - inner)) / 5.5;
}

/** Where to put each inscription when a plain stone carries more than one. */
function layout(count: number): { x: number; y: number; s: number }[] {
  if (count <= 1) return [{ x: 32, y: 32, s: 1.04 }];
  if (count === 2) return [{ x: 25.5, y: 26, s: 0.62 }, { x: 38.5, y: 38, s: 0.62 }];
  if (count === 3) return [{ x: 32, y: 24.5, s: 0.52 }, { x: 24.5, y: 37.5, s: 0.52 }, { x: 39.5, y: 37.5, s: 0.52 }];
  return [{ x: 25, y: 25, s: 0.46 }, { x: 39, y: 25, s: 0.46 }, { x: 25, y: 39, s: 0.46 }, { x: 39, y: 39, s: 0.46 }];
}

/** Hallmark angles along the lower bezel, in degrees clockwise from east. */
const HALLMARKS: Record<number, number[]> = { 1: [52], 2: [56, 124], 3: [38, 90, 142], 4: [28, 69, 111, 152] };

function prismaticEnamel(clip: string): string {
  const c = { x: 32, y: 33 };
  const far = 40;
  const wedge = (a0: number, a1: number) => {
    const p0 = { x: c.x + Math.cos((a0 * Math.PI) / 180) * far, y: c.y + Math.sin((a0 * Math.PI) / 180) * far };
    const p1 = { x: c.x + Math.cos((a1 * Math.PI) / 180) * far, y: c.y + Math.sin((a1 * Math.PI) / 180) * far };
    const pm = { x: c.x + Math.cos((((a0 + a1) / 2) * Math.PI) / 180) * far * 1.4, y: c.y + Math.sin((((a0 + a1) / 2) * Math.PI) / 180) * far * 1.4 };
    return `M${c.x} ${c.y}L${p0.x.toFixed(1)} ${p0.y.toFixed(1)}L${pm.x.toFixed(1)} ${pm.y.toFixed(1)}L${p1.x.toFixed(1)} ${p1.y.toFixed(1)}Z`;
  };
  const seams = [-90, 30, 150].map((a) => `M${c.x} ${c.y}L${(c.x + Math.cos((a * Math.PI) / 180) * far).toFixed(1)} ${(c.y + Math.sin((a * Math.PI) / 180) * far).toFixed(1)}`).join('');
  return `<g clip-path="url(#${clip})">
      <path d="${wedge(150, 270)}" fill="${INK.oxblood}" data-tint="red"/>
      <path d="${wedge(-90, 30)}" fill="${INK.lapis}" data-tint="blue"/>
      <path d="${wedge(30, 150)}" fill="${INK.verdigris}" data-tint="green"/>
      <path d="${seams}" stroke="${INK.gilt}" stroke-width="1.1" fill="none"/>
    </g>`;
}

/** What the bezel says about rarity. */
function rarityMarks(color: Color, rarity: Rarity, r: Rand): { under: string; over: string } {
  const br = bezelRadius(color);
  if (rarity === 'uncommon') {
    let beads = '';
    const n = 12;
    for (let i = 0; i < n; i++) {
      const a = ((i + 0.5) / n) * Math.PI * 2;
      const at = onBezel(color, a, br);
      beads += `<path d="${roughCircle(32 + Math.cos(a) * at, 32 + Math.sin(a) * at, 1.05, r, 0.1, 6)}"/>`;
    }
    return { under: '', over: `<g fill="${INK.gilt}" stroke="${INK.lacquer}" stroke-width="0.45">${beads}</g>` };
  }
  if (rarity === 'rare') {
    let mill = '';
    const n = 34;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const from = onBezel(color, a, br - 1.6);
      const to = onBezel(color, a, br + 1.8);
      mill += roughLine(32 + Math.cos(a) * from, 32 + Math.sin(a) * from, 32 + Math.cos(a) * to, 32 + Math.sin(a) * to, r, 0.05, 1);
    }
    const jewel = roughPoly(polygon(32, 32 - onBezel(color, -Math.PI / 2, br), 2.1, 4, -90), r, 0.1);
    return {
      under: '',
      over: `<path d="${mill}" stroke="${INK.lacquer}" stroke-width="0.7" fill="none" opacity="0.75"/>
        <path d="${jewel}" fill="${INK.bone}" stroke="${INK.lacquer}" stroke-width="0.6"/>`,
    };
  }
  if (rarity === 'legendary') {
    let rays = '';
    const n = 16;
    for (let i = 0; i < n; i++) {
      const a = ((i + 0.5) / n) * Math.PI * 2;
      const long = i % 2 === 0 ? 31.5 : 29.6;
      const w = 0.075;
      const ray = (b: number, at: number): Pt => ({ x: 32 + Math.cos(b) * onBezel(color, b, at), y: 32 + Math.sin(b) * onBezel(color, b, at) });
      const pts: Pt[] = [ray(a - w, 25.5), ray(a, long), ray(a + w, 25.5)];
      rays += roughPoly(pts, r, 0.12);
    }
    return {
      under: `<path class="legend-rays" d="${rays}" fill="${INK.gilt}" stroke="${INK.lacquer}" stroke-width="0.55"/>`,
      over: '',
    };
  }
  return { under: '', over: '' };
}

/** A gold hallmark struck into the bezel, carrying one inscription. */
function hallmark(type: StoneType, angle: number, color: Color, seed: number, r: Rand): string {
  const a = (angle * Math.PI) / 180;
  const at = onBezel(color, a, bezelRadius(color) + 0.8);
  const x = 32 + Math.cos(a) * at;
  const y = 32 + Math.sin(a) * at;
  const disc = roughCircle(x, y, 5.5, r, 0.15, 10);
  const mark = drawSigil(STONE_SIGILS[type], { seed, weight: 2.8, amp: 0.2, ink: INK.lacquer, cut: null });
  return `<path d="${disc}" transform="translate(0.5 0.9)" fill="${INK.lacquer}" opacity="0.6"/>
    <path d="${disc}" fill="${INK.gilt}" stroke="${INK.lacquer}" stroke-width="0.7"/>
    <g transform="translate(${(x - 4.1).toFixed(2)} ${(y - 4.1).toFixed(2)}) scale(0.34)">${mark}</g>`;
}

/**
 * More inscriptions than there is room for: three are drawn and the fourth place holds a count
 * of the rest, so no stone ever looks as if it has fewer than it does. Inspection lists them all.
 */
const SHOWN = 4;

// When the last space holds a count, give each distinct cut a turn before
// repeating one. The original inscription order still drives the rules.
function displayCuts(cuts: StoneType[]): StoneType[] {
  if (cuts.length <= SHOWN) return cuts;
  const seen = new Set<StoneType>();
  const repeats: StoneType[] = [];
  for (const cut of cuts) {
    if (seen.has(cut)) repeats.push(cut);
    else seen.add(cut);
  }
  return [...seen, ...repeats];
}

function moreMark(x: number, y: number, size: number, more: number, r: Rand, disc: boolean): string {
  const ground = disc
    ? `<path d="${roughCircle(x, y, size * 0.72, r, 0.15, 10)}" transform="translate(0.5 0.9)" fill="${INK.lacquer}" opacity="0.6"/>
      <path d="${roughCircle(x, y, size * 0.72, r, 0.15, 10)}" fill="${INK.gilt}" stroke="${INK.lacquer}" stroke-width="0.7"/>`
    : '';
  const ink = disc ? INK.lacquer : INK.gilt;
  const font = size * 2 / (String(more).length + 1);
  const edge = disc ? 'none' : INK.lacquer;
  return `<g class="cut-mark cut-more">${ground}<text x="${x.toFixed(2)}" y="${(y + font * 0.34).toFixed(2)}" text-anchor="middle" font-size="${font.toFixed(2)}" font-weight="700" font-family="Georgia, serif" fill="${ink}" stroke="${edge}" stroke-width="${disc ? 0 : 1.6}" paint-order="stroke" letter-spacing="-0.3">+${more}</text></g>`;
}

/**
 * What some natures do to the enamel itself, whatever the stone's colour:
 *   Ember is cracked through, and the cracks are lit from inside.
 *   Void sinks: a dark recess where the face should be, its far wall catching the light.
 *   Eternal is bound by a band of loops that interlock and never end.
 *   Moonstone carries a pale sheen that floats across the face, the way moonlight lies on water.
 *   The Eclipse is darkened at its heart, and a thin ring of light shows round the dark.
 */
function natureMaterial(innate: IntrinsicId, clip: string, r: Rand): string {
  if (innate === 'phantom') {
    return `<g clip-path="url(#${clip})" fill="none" stroke="#ccffff" opacity=".55">
      <circle cx="38" cy="30" r="18" stroke-width="2"/>
      <circle cx="42" cy="28" r="18" stroke-dasharray="5 3"/>
      <path d="M15 33Q12 45 26 49Q17 43 15 33" fill="#ccffff"/>
    </g>`;
  }
  if (innate === 'trickster') {
    return `<g clip-path="url(#${clip})" fill="none" stroke="${INK.gilt}" stroke-width="2">
      <path d="M12 32A20 20 0 0 1 43 15M52 32A20 20 0 0 1 21 49" stroke-dasharray="4 2"/>
      <path d="M39 10L45 16L37 17M25 54L19 48L27 47"/>
    </g>`;
  }
  if (innate === 'ember') {
    let cracks = '';
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + jit(r) * 0.5;
      let x = 32 + Math.cos(a) * 6;
      let y = 32 + Math.sin(a) * 6;
      let d = `M${x.toFixed(1)} ${y.toFixed(1)}`;
      for (let k = 0; k < 4; k++) {
        const heading = a + jit(r) * 0.9;
        x += Math.cos(heading) * (4 + r() * 2.4);
        y += Math.sin(heading) * (4 + r() * 2.4);
        d += `L${x.toFixed(1)} ${y.toFixed(1)}`;
      }
      cracks += d;
    }
    return `<g clip-path="url(#${clip})" class="ember-cracks">
      <path d="${cracks}" fill="none" stroke="${INK.lacquer}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/>
      <path d="${cracks}" fill="none" stroke="${INK.oxblood}" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"/>
      <path class="ember-light" d="${cracks}" fill="none" stroke="${INK.gilt}" stroke-width="0.7" stroke-linejoin="round" stroke-linecap="round"/>
    </g>`;
  }
  if (innate === 'void') {
    const hollow = roughCircle(32, 32, 13.5, r, 0.35, 18);
    const lit = roughArc(32, 32, 13.2, 20, 120, r, 0.2);
    return `<g clip-path="url(#${clip})">
      <path d="${hatch(8, 8, 48, 48, -40, 1.6, r, 0.3)}" fill="none" stroke="${INK.lacquer}" stroke-width="0.7" opacity="0.45"/>
      <path d="${hollow}" fill="${INK.lacquer}" opacity="0.82"/>
      <path d="${roughArc(32, 32, 12.4, 200, 300, r, 0.2)}" fill="none" stroke="${INK.lacquer}" stroke-width="2.4" stroke-linecap="round"/>
      <path d="${lit}" fill="none" stroke="${INK.vellum}" stroke-width="1" stroke-linecap="round" opacity="0.6"/>
    </g>`;
  }
  if (innate === 'malachite') {
    return `<g clip-path="url(#${clip})" fill="none" stroke="${INK.bone}" opacity=".5">
      <path d="M7 22Q26 9 43 18T62 17M6 26Q26 13 43 22T64 21M6 43Q28 34 42 46T64 41M6 47Q28 38 42 50T64 45"/>
    </g>`;
  }
  if (innate === 'geode') {
    return `<g clip-path="url(#${clip})" fill="none">
      <path d="${roughCircle(32, 32, 17, r, 0.5, 20)}" stroke="${INK.lacquer}" stroke-width="1.6" opacity=".35"/>
      <path d="${roughCircle(32, 32, 14.4, r, 0.5, 20)}" stroke="${INK.bone}" opacity=".4"/>
    </g>`;
  }
  if (innate === 'chimera') return `<g clip-path="url(#${clip})">${scales(false)}</g>`;
  if (innate === 'moonstone') {
    const sheen = roughArc(30, 34, 15, 200, 330, r, 0.25);
    return `<g clip-path="url(#${clip})" class="moon-sheen">
      <path d="${sheen}" fill="none" stroke="#e6efff" stroke-width="5" stroke-linecap="round" opacity="0.35"/>
      <path d="${sheen}" fill="none" stroke="#f6faff" stroke-width="1.6" stroke-linecap="round" opacity="0.7"/>
    </g>`;
  }
  if (innate === 'eclipse') {
    const disk = roughCircle(32, 32, 11.5, r, 0.2, 18);
    const corona = roughCircle(32, 32, 13.4, r, 0.25, 20);
    return `<g clip-path="url(#${clip})" class="eclipse-disk">
      <path d="${corona}" fill="none" stroke="${INK.gilt}" stroke-width="2.2" opacity="0.75"/>
      <path d="${disk}" fill="${INK.lacquer}" opacity="0.9"/>
    </g>`;
  }
  if (innate === 'eternal') {
    let loops = '';
    const n = 12;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      loops += roughCircle(32 + Math.cos(a) * 17, 32 + Math.sin(a) * 17, 3.4, r, 0.12, 10);
    }
    return `<g clip-path="url(#${clip})" class="eternal-band">
      <path d="${loops}" fill="none" stroke="${INK.lacquer}" stroke-width="1.9"/>
      <path d="${loops}" fill="none" stroke="${INK.gilt}" stroke-width="0.8" opacity="0.85"/>
    </g>`;
  }
  return '';
}

/**
 * A stone, as the table, the hand and the Workshop show it. `near` is for a stone seen large (the
 * Workshop's cushion, the Codex, the art bible): the same stone, with what only a close look finds.
 */
export function stoneSvg(stone: StoneLike, className = 'stone-art', near = false): string {
  if (ENGRAVED) return gemSvg(stone, className, near, true);
  return LOOK_NEW ? gemSvg(stone, className, near) : oldStoneSvg(stone, className);
}

/* ───────────── the engraved edition's stone ───────────── */

/** The exact outline of a stone's body at `scale`, without its rim's wander: for hatching to follow. */
function bodyPts(color: Color, scale: number): Pt[] {
  if (color === 'red') return Array.from({ length: 44 }, (_, i) => ({ x: 32 + Math.cos((i / 44) * Math.PI * 2) * 25 * scale, y: 32 + Math.sin((i / 44) * Math.PI * 2) * 25 * scale }));
  if (color === 'blue') {
    const h = 24 * scale;
    const c = 8 * scale;
    return [
      { x: 32 - h + c, y: 32 - h }, { x: 32 + h - c, y: 32 - h }, { x: 32 + h, y: 32 - h + c }, { x: 32 + h, y: 32 + h - c },
      { x: 32 + h - c, y: 32 + h }, { x: 32 - h + c, y: 32 + h }, { x: 32 - h, y: 32 + h - c }, { x: 32 - h, y: 32 - h + c },
    ];
  }
  if (color === 'prismatic') return reuleaux(scale);
  return polygon(32, 32, 26.5 * scale, 6, -90);
}

const TINT_OF: Record<Color, Tint> = { red: 'red', blue: 'blue', green: 'green', prismatic: 'gold' };

/** Cut the sides of the setting in relief. Keep the face free for its original inlays. */
function engravedBody(stone: StoneLike, r: Rand, near: boolean, rich: boolean) {
  const color = stone.color;
  const tint = TINT_OF[color];
  const R = 25;
  // The prototype's stone of this size, in box units: lines weigh `k` times a plate unit.
  const k = R / (near ? 16 : 9);
  const rad = R / k;
  const shape = stoneOutline(tint, 32, 32, R);
  const inside = inPoly(shape);
  const sh = (x: number, y: number) => ((x - (32 + R * 0.32)) / (R * 1.02)) ** 2 + ((y - (32 + R * 0.42 + R * 0.12)) / (R * 0.86)) ** 2 <= 1;
  const shadow = inkLines(hatchFill((x, y) => sh(x, y) && !inside(x, y), [32 - R, 32 - R, R * 2.6, R * 2.4], 135, Math.max(0.5, rad * 0.075) * k, { r }), 0.3 * k, EG_PRINT);
  const lit = (x: number, y: number) => ((x - (32 - R * 0.42)) / (R * 0.32)) ** 2 + ((y - (32 - R * 0.42)) / (R * 0.24)) ** 2 <= 1;
  const tone = (within: (x: number, y: number) => boolean) => (x: number, y: number) => {
    if (!within(x, y) || lit(x, y)) return 0;
    const d = ((x - 32) / R + (y - 32) / R) * 0.5;
    return 0.52 * smooth(-0.45, 0.95, d);
  };
  const gap = Math.max(0.62, rad * 0.16) * k;
  const box: [number, number, number, number] = [32 - R - 1, 32 - R - 1, R * 2 + 2, R * 2 + 2];
  const cut = (t: Tint, within: (x: number, y: number) => boolean) => {
    const hatch = TINT_HATCH[t];
    if (hatch === 'dots') {
      const pts = stipple(32 + R * 0.2, 32 + R * 0.2, R * 0.85, R * 0.85, Math.round(rad * rad * 1.4), r, 1.1);
      return inkDots(pts, Math.max(0.35, rad * 0.06) * k, EG_PRINT);
    }
    return toneLines(box, hatch, gap, tone(within), { r, max: gap * 0.48, min: 0.16 * k, wave: 0.04 });
  };
  const body = inkPoly(shape, true);
  const metal = rich ? '#ffce61' : '#c29149';
  const bezel = `<path d="${body}" transform="translate(0 3.2)" fill="#663d21" stroke="${EG_PRINT}" stroke-width="1.8"/>
    <path d="${body}" fill="${EG_MARK}"/>`;
  let enamel = '';
  if (color === 'prismatic') {
    const c = { x: 32, y: 33 };
    const sector = (a0: number, a1: number) => (x: number, y: number) => {
      let a = (Math.atan2(y - c.y, x - c.x) * 180) / Math.PI;
      while (a < a0) a += 360;
      return a < a1 && inside(x, y);
    };
    const parts: [Tint, number, number][] = [['red', 150, 270], ['blue', -90, 30], ['green', 30, 150]];
    for (const [t, a0, a1] of parts) {
      const wedge = [c, ...Array.from({ length: 13 }, (_, i) => {
        const a = ((a0 + ((a1 - a0) * i) / 12) * Math.PI) / 180;
        return { x: c.x + Math.cos(a) * 40, y: c.y + Math.sin(a) * 40 };
      })];
      enamel += `<clipPath id="§w${t}"><path d="${inkPoly(wedge, true)}"/></clipPath>`;
      enamel += `<path d="${body}" clip-path="url(#§w${t})" fill="${TINT_WASH[t]}" opacity=".93"/>`;
      enamel += `<g color="${EG_PRINT}">${cut(t, sector(a0, a1))}</g>`;
    }
    const seams = [-90, 30, 150].map((a) => `M${c.x} ${c.y}L${n2(c.x + Math.cos((a * Math.PI) / 180) * R)} ${n2(c.y + Math.sin((a * Math.PI) / 180) * R)}`).join('');
    enamel += inkLines(seams, 0.35 * k, EG_PRINT);
  } else {
    enamel = `<path d="${body}" fill="${TINT_WASH[tint]}" opacity=".94"/><g color="${EG_PRINT}">${cut(tint, inside)}</g>`;
  }
  const inset = (scale: number) => shape.map(p => ({ x: 32 + (p.x - 32) * scale, y: 32 + (p.y - 32) * scale }));
  // Facet the octagon and hexagon. Round agates take two curved graver cuts.
  if (color === 'blue' || color === 'green') {
    const inner = inset(.69);
    shape.forEach((p, i) => {
      const j = (i + 1) % shape.length;
      const light = p.x + p.y + shape[j].x + shape[j].y < 128;
      enamel += `<path d="${inkPoly([p, shape[j], inner[j], inner[i]], true)}" fill="${light ? '#ffefca' : EG_PRINT}" opacity=".29"/>`;
    });
    enamel += inkLines(inkPoly(inner, true), .65, EG_PRINT);
  } else if (color === 'red') {
    enamel += inkLines('M14 30Q16 16 30 14M17 26Q20 19 25 18', 1.2, '#ffdfae');
  }
  const rail = inkPoly(inset(.905), true);
  const rule = inkLines(rail, 4.3, EG_PRINT) + inkLines(rail, 2.7, metal)
    + inkSolid(pen([...shape, shape[0], shape[1]], near ? 1 : 1.45, { profile: EVEN, straight: color === 'blue' || color === 'green', min: 0.6, r }), EG_PRINT);
  return { shadow, bezel, enamel, rule, body };
}

/** The stone as it was drawn before the new look: every nature the same badge with its sign inlaid. */
function oldStoneSvg(stone: StoneLike, className: string): string {
  const innate = intrinsicOf(stone);
  const rarity = stone.rarity ?? rarityOf(innate);
  const seed = hash(stone.id ?? `${stone.color}:${stone.type}:${innate}`);
  const r = rand(seed);
  const prismatic = stone.color === 'prismatic';
  const tilt = prismatic ? jit(r) * 2 : jit(r) * 3.5;
  const rim = outline(stone.color, 1, r, 0.55);
  const inlay = outline(stone.color, 0.78, r, 0.45);
  const clip = nextId('sc');
  const shade = nextId('ss');

  const shading = hatch(8, 8, 48, 48, 38 + jit(r) * 6, 2.3, r, 0.35);
  const glint = roughArc(32, 32, 15.5, 196 + jit(r) * 6, 246 + jit(r) * 6, r, 0.3);
  const rimGlint = prismatic ? reuleauxArc(0.9, 196, 232) : roughArc(32, 32, stone.color === 'red' ? 23.4 : stone.color === 'blue' ? 21.6 : 21, 204, 236, r, 0.3);
  const br = bezelRadius(stone.color);

  const cuts = enhancementsOf(stone);
  let face = '';
  let hallmarks = '';
  if (innate === 'stone') {
    // A plain Stone: its inscriptions take the centre, in gold.
    const marks = cuts.length ? displayCuts(cuts) : ['ordinary' as StoneType];
    const spots = layout(marks.length);
    const more = marks.length > SHOWN ? marks.length - (SHOWN - 1) : 0;
    face = marks.slice(0, more ? SHOWN - 1 : SHOWN).map((type, i) => {
      const spot = spots[i];
      // Uncut, the stone's own small mark sits quietly in the agate; inscriptions take the face.
      const s = cuts.length ? spot.s : 0.74;
      const body = drawSigil(STONE_SIGILS[type], {
        seed: seed + i * 31,
        weight: type === 'ordinary' ? 1.4 : 1.9 / Math.max(0.75, s),
        amp: 0.24,
        ink: INK.gilt,
        cut: INK.lacquer,
        depth: 0.8,
      });
      return `<g class="cut-mark" transform="translate(${spot.x - 12 * s} ${spot.y - 12 * s}) scale(${s})">${body}</g>`;
    }).join('');
    if (more) face += moreMark(spots[SHOWN - 1].x, spots[SHOWN - 1].y, 10.5, more, r, false);
  } else {
    // A stone with a nature of its own: the nature is inlaid in ivory at the centre.
    const s = prismatic ? 0.8 : 0.9;
    const cy = prismatic ? 34 : 31.5;
    const body = drawSigil(INTRINSIC_SIGILS[innate], { seed: seed + 5, weight: 2.1, amp: 0.2, ink: INK.bone, cut: INK.lacquer, depth: 0.85 });
    face = `<g class="innate innate-${innate}" transform="translate(${32 - 12 * s} ${cy - 12 * s}) scale(${s})">${body}</g>`;
    const angles = HALLMARKS[Math.min(SHOWN, cuts.length)] ?? [];
    const more = cuts.length > SHOWN ? cuts.length - (SHOWN - 1) : 0;
    hallmarks = displayCuts(cuts).slice(0, more ? SHOWN - 1 : SHOWN).map((type, i) => `<g class="hallmark">${hallmark(type, angles[i], stone.color, seed + i * 17, r)}</g>`).join('');
    if (more) {
      const a = (angles[SHOWN - 1] * Math.PI) / 180;
      const at = onBezel(stone.color, a, br + 0.8);
      hallmarks += moreMark(32 + Math.cos(a) * at, 32 + Math.sin(a) * at, 7.6, more, r, true);
    }
  }

  let notches = '';
  const grown = Math.max(0, Math.min(14, Math.floor(((stone.baseValue ?? 10) - 10) / 2)));
  for (let i = 0; i < grown; i++) {
    const a = ((-150 + (120 * (i + 0.5)) / 14) * Math.PI) / 180;
    const from = onBezel(stone.color, a, 19.8);
    const to = onBezel(stone.color, a, 22.6);
    notches += roughLine(32 + Math.cos(a) * from, 32 + Math.sin(a) * from, 32 + Math.cos(a) * to, 32 + Math.sin(a) * to, r, 0.1, 1);
  }

  const wild = cuts.includes('prism')
    ? `<path class="cut-mark cut-ring" d="${roughCircle(32, 32, 28.6, r, 0.4, 26)}" fill="none" stroke="${INK.gilt}" stroke-width="1.2" stroke-dasharray="2.6 2.4"/>`
    : '';
  const marks = rarityMarks(stone.color, rarity, r);
  const bezel = rarity === 'legendary' || innate === 'gold' ? INK.gilt : INK.brass;
  const bezelLight = rarity === 'legendary' || innate === 'gold' ? INK.bone : INK.gilt;
  const enamel = prismatic
    ? `<path d="${inlay}" fill="${INK.lacquer}"/>${prismaticEnamel(clip)}`
    : `<path d="${inlay}" fill="${STONE_INK[stone.color]}" data-tint="${stone.color}"/>`;
  const material = natureMaterial(innate, clip, r);

  const mark = (cuts.length ? cuts : [stone.type]).join(' ');
  return `<svg viewBox="0 0 64 64" class="${className} rarity-${rarity}" data-innate="${innate}" data-mark="${mark}" data-cuts="${cuts.length}" aria-hidden="true">
    <defs>
      <clipPath id="${clip}"><path d="${inlay}"/></clipPath>
      <clipPath id="${shade}"><circle cx="${45 + jit(r)}" cy="${46 + jit(r)}" r="25"/></clipPath>
    </defs>
    <path class="stone-shadow" d="${rim}" transform="translate(2 5)" fill="${INK.lacquer}" opacity="0.5"/>
    <g transform="rotate(${tilt.toFixed(2)} 32 32)">
      ${marks.under}
      <path d="${rim}" transform="translate(0 2.4)" fill="${INK.umber}" stroke="${INK.lacquer}" stroke-width="1"/>
      <path d="${rim}" fill="${bezel}" stroke="${INK.lacquer}" stroke-width="1"/>
      <path d="${rimGlint}" fill="none" stroke="${bezelLight}" stroke-width="1.6" stroke-linecap="round" opacity="0.9"/>
      ${marks.over}
      <path d="${notches}" fill="none" stroke="${INK.lacquer}" stroke-width="1.1" stroke-linecap="round" opacity="0.8"/>
      ${enamel}
      <g clip-path="url(#${clip})">
        <g clip-path="url(#${shade})"><path d="${shading}" fill="none" stroke="${INK.lacquer}" stroke-width="0.8" opacity="0.5"/></g>
        <path d="${glint}" fill="none" stroke="${INK.bone}" stroke-width="2.2" stroke-linecap="round" opacity="0.55"/>
      </g>
      ${material}
      <path d="${inlay}" fill="none" stroke="${INK.lacquer}" stroke-width="1.2" opacity="0.75"/>
      ${face}
      ${hallmarks}
      ${wild}
    </g>
  </svg>`;
}

/* ───────────── the new look: every nature its own material ───────────── */

/**
 * In the new look a stone's nature is not only a sign inlaid on the same badge: it is what the stone
 * is made of, and the sign is made of that too.
 *
 *   Stone      banded like agate, quiet; its inscriptions take the centre in gold, as they always did
 *   Gold       gilding begun and never finished, leaf laid on in torn patches; an ingot in the middle
 *   Pearl      nacre laid down in rings around a pearl, one more ring for every layer it has grown;
 *              close to, four claws hold it
 *   Ember      charred dark, cracked through, lit from inside, a coal at its heart
 *   Trickster  harlequin lozenges, and the comedy trickster's half-mask, its ties flying two ways
 *   Mirror     a hand-glass let into the enamel
 *   Crown      a coronet sitting on top of the stone, and a cut jewel in the middle
 *   Void       a hole through it, its far wall catching the light
 *   Malachite  concentric mineral bands around a diamond
 *   Geode      a rough nodule with crystals in it, its rind cracked further each time it scores
 *   Chimera    scales, and one face for three beasts: a lion's mane, a goat's horns, a serpent below
 *   Moonstone  milky, a sheen floating across it, the crescent with the almanac's face on it
 *   Eternal    a serpent round it with its tail in its mouth, and the two rings that cannot be parted
 *   Phantom    pale, and a ghost of its outline a little way off, the one it leaves behind it
 *   Eclipse    the dark disk, the corona round it and the one bright bead of light at its edge
 *
 * The body's shape still tells the color, the bezel still tells the rarity, and inscriptions are
 * still struck as hallmarks into the bezel of a stone with a nature. Only the nine inks; ash is not
 * a stone's.
 *
 * Two distances: the table's, and close to (`near`), for a stone on a shop cushion or a page of
 * its own, where the agate's finer bands, the gold leaf's crinkles, the mask's cheeks, the moon's
 * face and the bezel's scratches show.
 */

/** Where the top of the rim is, for the coronet to sit on. */
function rimTop(color: Color): number {
  if (color === 'red') return 7;
  if (color === 'blue') return 8;
  if (color === 'prismatic') return 9;
  return 5.5;
}

const f1 = (n: number) => n.toFixed(1);

/** A crack or a vein: a walk from the rim inward, turning a little at each step. */
function walk(r: Rand, a: number, from: number, steps: number, step: number, wander: number): { d: string; end: Pt } {
  let x = 32 + Math.cos(a) * from;
  let y = 32 + Math.sin(a) * from;
  let d = `M${f1(x)} ${f1(y)}`;
  let heading = a + Math.PI;
  for (let k = 0; k < steps; k++) {
    heading += jit(r) * wander;
    x += Math.cos(heading) * step * (0.8 + r() * 0.4);
    y += Math.sin(heading) * step * (0.8 + r() * 0.4);
    d += `L${f1(x)} ${f1(y)}`;
  }
  return { d, end: { x, y } };
}

/** A crescent: the circle at (cx, cy) less the circle offset by (ox, oy). */
function crescentPath(cx: number, cy: number, radius: number, ox: number, oy: number, inner: number): string {
  // The two circles cross where both distances hold; found by sampling the outer circle.
  const outer: Pt[] = [];
  for (let i = 0; i <= 48; i++) {
    const t = (i / 48) * Math.PI * 2;
    const p = { x: cx + Math.cos(t) * radius, y: cy + Math.sin(t) * radius };
    if (Math.hypot(p.x - (cx + ox), p.y - (cy + oy)) > inner) outer.push(p);
  }
  if (outer.length < 3) return '';
  // Rotate the run so it starts where it leaves the inner circle.
  let start = 0;
  for (let i = 0; i < outer.length; i++) {
    const a = outer[i];
    const b = outer[(i + 1) % outer.length];
    if (Math.hypot(a.x - b.x, a.y - b.y) > (Math.PI * 2 * radius) / 40) start = (i + 1) % outer.length;
  }
  const run = [...outer.slice(start), ...outer.slice(0, start)];
  const first = run[0];
  const last = run[run.length - 1];
  const a0 = Math.atan2(last.y - (cy + oy), last.x - (cx + ox));
  const a1 = Math.atan2(first.y - (cy + oy), first.x - (cx + ox));
  let span = a1 - a0;
  while (span > 0) span -= Math.PI * 2;
  const back: Pt[] = [];
  for (let i = 1; i < 16; i++) {
    const t = a0 + (span * i) / 16;
    back.push({ x: cx + ox + Math.cos(t) * inner, y: cy + oy + Math.sin(t) * inner });
  }
  return `M${[...run, ...back].map((p) => `${f1(p.x)} ${f1(p.y)}`).join('L')}Z`;
}

const signAt = (innate: IntrinsicId, x: number, y: number, s: number, body: string, extra = '') =>
  `<g class="innate innate-${innate}"${extra}><g transform="translate(${f1(x - 12 * s)} ${f1(y - 12 * s)}) scale(${s})">${body}</g></g>`;

/** The Chimera's hide, every other scale dark. It keeps it under whatever nature it is wearing. */
function scales(near: boolean): string {
  let dark = '';
  let edge = '';
  for (let row = 0, y = 8; y < 60; y += 5.2, row++) for (let i = 0, x = row % 2 ? 6 : 10; x < 62; x += 8, i++) {
    const d = `M${f1(x - 4)} ${f1(y)}Q${f1(x - 3.6)} ${f1(y + 5.6)} ${f1(x)} ${f1(y + 7)}Q${f1(x + 3.6)} ${f1(y + 5.6)} ${f1(x + 4)} ${f1(y)}`;
    if ((i + (row >> 1)) % 2 === 0) dark += `${d}Z`;
    edge += d;
  }
  return `<path d="${dark}" fill="${INK.lacquer}" opacity="0.2"/><path d="${edge}" fill="none" stroke="${INK.lacquer}" stroke-width="${near ? 0.7 : 0.9}" opacity="0.34"/>`;
}

interface Nature {
  /** Drawn inside the enamel, over its colour and shading. */
  inside: string;
  /** Drawn over the enamel's edge: the sign, and anything that stands proud of the stone. */
  over: string;
}

function nature(innate: IntrinsicId, stone: StoneLike, seed: number, r: Rand, near: boolean): Nature {
  const color = stone.color;
  const lines = (d: string, color2: string, width: number, opacity = 1, more = '') =>
    d ? `<path d="${d}" fill="none" stroke="${color2}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" opacity="${opacity}"${more}/>` : '';

  if (innate === 'stone') {
    // Agate: bands laid down one inside another, each a little off the last.
    const scales = near ? [0.68, 0.6, 0.52, 0.44, 0.36, 0.28, 0.2] : [0.66, 0.52, 0.38, 0.24];
    const bands = scales.map((k, i) => {
      const d = outline(color, k, r, 0.9 + r() * 0.5);
      const dx = 0.8 + i * 0.35 + jit(r) * 0.4;
      const dy = 1.2 + i * 0.45 + jit(r) * 0.4;
      return i % 2
        ? `<path d="${d}" transform="translate(${f1(dx)} ${f1(dy)})" fill="none" stroke="${INK.bone}" stroke-width="${near ? 0.5 : 0.7}" opacity="0.16"/>`
        : `<path d="${d}" transform="translate(${f1(dx)} ${f1(dy)})" fill="none" stroke="${INK.lacquer}" stroke-width="${near ? 0.9 : 1.3}" opacity="0.2"/>`;
    }).join('');
    let flecks = '';
    if (near) for (let i = 0; i < 14; i++) flecks += `M${f1(14 + r() * 36)} ${f1(14 + r() * 36)}h0.01`;
    return { inside: bands + lines(flecks, INK.lacquer, 0.9, 0.35), over: '' };
  }

  if (innate === 'gold') {
    // Gilding begun and never finished: leaf laid on in torn patches, an ingot set in the middle.
    const patch = (cx: number, cy: number, rad: number) => {
      const n = 7 + Math.floor(r() * 3);
      const turn = r() * Math.PI * 2;
      const pts: Pt[] = [];
      for (let k = 0; k < n; k++) {
        const a = turn + (k / n) * Math.PI * 2 + jit(r) * 0.25;
        const rr = rad * (0.62 + r() * 0.5);
        pts.push({ x: cx + Math.cos(a) * rr, y: cy + Math.sin(a) * rr * 0.82 });
      }
      return `M${pts.map((p) => `${f1(p.x)} ${f1(p.y)}`).join('L')}Z`;
    };
    let leaf = '';
    let crinkle = '';
    const n = near ? 4 : 3;
    const base = r() * Math.PI * 2;
    for (let i = 0; i < n; i++) {
      const a = base + (i / n) * Math.PI * 2 + jit(r) * 0.4;
      const d = 14.5 + r() * 4;
      const cx = 32 + Math.cos(a) * d;
      const cy = 32 + Math.sin(a) * d;
      leaf += patch(cx, cy, 4.6 + r() * 2.2);
      if (near) crinkle += `M${f1(cx - 2 + jit(r))} ${f1(cy + jit(r))}l${f1(1.4 + r())} ${f1(jit(r) * 1.4)}l${f1(1.2 + r())} ${f1(jit(r) * 1.4)}`;
    }
    if (near) for (let i = 0; i < 5; i++) {
      const a = r() * Math.PI * 2;
      const d = 9 + r() * 12;
      leaf += patch(32 + Math.cos(a) * d, 32 + Math.sin(a) * d, 0.9 + r() * 0.8);
    }
    const ingot = `<path d="M24.6 36.4 L39.4 36.4 L36.9 30.2 L27.1 30.2 Z" fill="${INK.gilt}" stroke="${INK.lacquer}" stroke-width="0.9" stroke-linejoin="round"/>
      <path d="M27.1 30.2 L36.9 30.2 L35.5 26.6 L28.5 26.6 Z" fill="${INK.bone}" stroke="${INK.lacquer}" stroke-width="0.9" stroke-linejoin="round"/>
      <path d="M26.3 35.2 L37.7 35.2" stroke="${INK.brass}" stroke-width="0.8" opacity="0.8"/>
      <circle cx="32" cy="33.1" r="1.15" fill="none" stroke="${INK.lacquer}" stroke-width="0.6" opacity="0.7"/>`;
    return {
      inside: `<path d="${leaf}" transform="translate(0.5 0.8)" fill="${INK.lacquer}" opacity="0.3"/>
        <path d="${leaf}" fill="${INK.gilt}" stroke="${INK.brass}" stroke-width="0.6" stroke-linejoin="round"/>
        ${lines(crinkle, INK.brass, 0.5, 0.9)}`,
      over: `<g class="innate innate-gold">${ingot}</g>`,
    };
  }

  if (innate === 'ruby') {
    // The Pearl: nacre laid in rings, one ring more for every five it has grown, round a pearl.
    const grown = Math.max(0, Math.min(5, Math.floor(((stone.baseValue ?? 10) - 10) / 5)));
    const rings = 2 + grown;
    let nacre = '';
    for (let i = 0; i < rings; i++) {
      const k = 0.7 - (i * 0.3) / Math.max(1, rings - 1);
      nacre += `<path d="${outline(color, k, r, 0.5)}" fill="none" stroke="${INK.bone}" stroke-width="${i === 0 ? 1.1 : 0.75}" opacity="${0.18 + i * 0.03}"/>`;
    }
    const cx = 32;
    const cy = 31.4;
    const pearl = `<path d="${roughCircle(cx + 0.6, cy + 1.2, 7.3, r, 0.15, 16)}" fill="${INK.lacquer}" opacity="0.45"/>
      <path d="${roughCircle(cx, cy, 7.2, r, 0.12, 18)}" fill="${INK.bone}" stroke="${INK.lacquer}" stroke-width="0.95"/>
      <path d="${crescentPath(cx, cy, 6.7, -2.2, -2.2, 6.9)}" fill="${INK.vellum}" opacity="0.95"/>
      ${near ? `<path d="${roughArc(cx, cy, 5.6, 20, 110, r, 0.1)}" fill="none" stroke="${INK.lapis}" stroke-width="0.6" opacity="0.4"/><path d="${roughArc(cx, cy, 5.2, 115, 160, r, 0.1)}" fill="none" stroke="${INK.oxblood}" stroke-width="0.5" opacity="0.35"/>` : ''}
      <circle cx="${cx - 2.4}" cy="${cy - 2.6}" r="${near ? 1.3 : 1.6}" fill="${INK.bone}" stroke="${INK.vellum}" stroke-width="0.4"/>
      ${near ? [45, 135, 225, 315].map((deg) => {
        const a = (deg * Math.PI) / 180;
        const d = `M${f1(cx + Math.cos(a) * 9.3)} ${f1(cy + Math.sin(a) * 9.3)}L${f1(cx + Math.cos(a) * 6.7)} ${f1(cy + Math.sin(a) * 6.7)}`;
        return `<path d="${d}" stroke="${INK.lacquer}" stroke-width="2.6" stroke-linecap="round"/><path d="${d}" stroke="${INK.brass}" stroke-width="1.5" stroke-linecap="round"/>`;
      }).join('') : ''}`;
    return { inside: nacre, over: `<g class="innate innate-ruby">${pearl}</g>` };
  }

  if (innate === 'ember') {
    // Charred, cracked through, lit from inside; a coal at the heart.
    let cracks = '';
    for (let i = 0; i < (near ? 6 : 4); i++) {
      const a = (i / (near ? 6 : 4)) * Math.PI * 2 + jit(r) * 0.5;
      let x = 32 + Math.cos(a) * 6;
      let y = 32 + Math.sin(a) * 6;
      let d = `M${f1(x)} ${f1(y)}`;
      for (let k = 0; k < 4; k++) {
        const heading = a + jit(r) * 0.9;
        x += Math.cos(heading) * (4 + r() * 2.4);
        y += Math.sin(heading) * (4 + r() * 2.4);
        d += `L${f1(x)} ${f1(y)}`;
      }
      cracks += d;
    }
    let ash = '';
    if (near) for (let i = 0; i < 18; i++) ash += `M${f1(12 + r() * 40)} ${f1(12 + r() * 40)}h0.01`;
    const coal = drawSigil(INTRINSIC_SIGILS.ember, { seed: seed + 5, weight: 2.3, amp: 0.2, ink: INK.gilt, cut: INK.oxblood, depth: 0.9 });
    return {
      inside: `<path d="${outline(color, 0.8, r, 0.3)}" fill="${INK.lacquer}" opacity="0.42"/>
        <path d="${roughCircle(32, 32, 9.5, r, 0.6, 14)}" fill="${INK.oxblood}" opacity="0.55"/>
        <g class="ember-cracks">
          <path d="${cracks}" fill="none" stroke="${INK.lacquer}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/>
          <path d="${cracks}" fill="none" stroke="${INK.oxblood}" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"/>
          <path class="ember-light" d="${cracks}" fill="none" stroke="${INK.gilt}" stroke-width="0.7" stroke-linejoin="round" stroke-linecap="round"/>
        </g>${lines(ash, INK.bone, 0.8, 0.35)}`,
      over: signAt('ember', 32, 31.6, 0.66, coal),
    };
  }

  if (innate === 'trickster') {
    // Harlequin lozenges, every other one dark, and the two arrows of the swap.
    let dark = '';
    let grid = '';
    const step = 6.2;
    for (let i = -5; i <= 5; i++) {
      for (let j = -5; j <= 5; j++) {
        const x = 32 + (i - j) * step;
        const y = 32 + (i + j) * step;
        if (Math.abs(x - 32) > 30 || Math.abs(y - 32) > 30) continue;
        const d = `M${f1(x)} ${f1(y - step)}L${f1(x + step)} ${f1(y)}L${f1(x)} ${f1(y + step)}L${f1(x - step)} ${f1(y)}Z`;
        if ((i + j + 100) % 2 === 0) dark += d;
        else grid += d;
      }
    }
    // The trickster of the old comedies wears a black half-mask; this one is ivory, and its ties
    // fly off in opposite directions, the one way the stone can travel.
    const mask = 'M0.8 6.8 C2.6 8.2 5.6 8.6 8.6 7.8 C10.2 7.4 11.2 9.2 12 9.2 C12.8 9.2 13.8 7.4 15.4 7.8 C18.4 8.6 21.4 8.2 23.2 6.8 C23.4 10.6 21.6 14.8 17.6 16.2 C15.4 16.8 13.4 15.2 12 13.6 C10.6 15.2 8.6 16.8 6.4 16.2 C2.4 14.8 0.6 10.6 0.8 6.8 Z';
    const eyes = 'M5.2 11.7 C6.1 10.3 8.5 10.2 9.7 11.4 C8.8 12.7 6.3 12.9 5.2 11.7 Z M18.8 11.7 C17.9 10.3 15.5 10.2 14.3 11.4 C15.2 12.7 17.7 12.9 18.8 11.7 Z';
    const ties = 'M1.1 8.2 C-0.8 10.6 -1.1 13.6 0.3 17.4 M22.9 7.6 C24.6 5.6 24.9 3.2 23.6 0.4';
    const face = `<path d="${ties}" fill="none" stroke="${INK.lacquer}" stroke-width="2.6" stroke-linecap="round"/>
      <path d="${ties}" fill="none" stroke="${INK.bone}" stroke-width="1.2" stroke-linecap="round"/>
      <path d="${mask}" transform="translate(0.5 0.9)" fill="${INK.lacquer}" opacity="0.5"/>
      <path d="${mask}" fill="${INK.bone}" stroke="${INK.lacquer}" stroke-width="1.05" stroke-linejoin="round"/>
      <path d="${eyes}" fill="${INK.lacquer}"/>
      ${near ? `<path d="M3.2 13.6 C4.8 15.4 7.4 15.6 9.4 14.6 M20.8 13.6 C19.2 15.4 16.6 15.6 14.6 14.6" fill="none" stroke="${INK.vellum}" stroke-width="0.7" stroke-linecap="round"/><path d="M4.6 9.6 C6.4 9 8.4 9 9.8 9.8 M19.4 9.6 C17.6 9 15.6 9 14.2 9.8" fill="none" stroke="${INK.lacquer}" stroke-width="0.45" opacity="0.7"/>` : ''}`;
    return {
      inside: `<path d="${dark}" fill="${INK.lacquer}" opacity="0.26"/>${near ? lines(grid, INK.bone, 0.4, 0.3) : ''}`,
      over: signAt('trickster', 32, 32, 0.92, face),
    };
  }

  if (innate === 'mirror') {
    // A hand-glass let into the enamel: its glass catching the light, its handle in brass.
    const glass = 'M32 18.6 C37.2 18.6 40.4 23.4 40.4 29 C40.4 34.6 37.2 39.2 32 39.2 C26.8 39.2 23.6 34.6 23.6 29 C23.6 23.4 26.8 18.6 32 18.6 Z';
    const clip = nextId('mg');
    const handle = `<path d="M30.4 38.6 L33.6 38.6 L33.2 46.6 L30.8 46.6 Z" fill="${INK.brass}" stroke="${INK.lacquer}" stroke-width="0.8" stroke-linejoin="round"/>
      <circle cx="32" cy="47.4" r="1.7" fill="${INK.brass}" stroke="${INK.lacquer}" stroke-width="0.8"/>`;
    const reflection = near
      ? `<path d="M27.4 30.6 L29.6 26.4 L29.6 34.8 Z" fill="${INK.lacquer}" opacity="0.45"/><path d="M36.6 30.6 L34.4 26.4 L34.4 34.8 Z" fill="none" stroke="${INK.lacquer}" stroke-width="0.5" opacity="0.4"/><path d="M32 21 L32 37" stroke="${INK.lacquer}" stroke-width="0.35" opacity="0.4" stroke-dasharray="1 1"/>`
      : '';
    return {
      inside: '',
      over: `<g class="innate innate-mirror">
        <clipPath id="${clip}"><path d="${glass}"/></clipPath>
        ${handle}
        <path d="${glass}" transform="translate(0.6 1.1)" fill="${INK.lacquer}" opacity="0.45"/>
        <path d="${glass}" fill="${INK.bone}"/>
        <g clip-path="url(#${clip})">
          <path d="M18 40 L44 14" stroke="${INK.vellum}" stroke-width="5.4"/>
          <path d="M22 46 L48 20" stroke="${INK.vellum}" stroke-width="1.6"/>
          ${reflection}
        </g>
        <path d="${glass}" fill="none" stroke="${INK.gilt}" stroke-width="1.7"/>
        <path d="${glass}" fill="none" stroke="${INK.lacquer}" stroke-width="0.6"/>
      </g>`,
    };
  }

  if (innate === 'crown') {
    // A coronet sitting on top of the stone, and a jewel cut with a table in the middle.
    const top = rimTop(color);
    const b = top + 5.4;
    const coronet = `M21.6 ${f1(b)} L21.2 ${f1(b - 6.4)} L25.6 ${f1(b - 3.4)} L28.2 ${f1(b - 8.6)} L32 ${f1(b - 4.4)} L35.8 ${f1(b - 8.6)} L38.4 ${f1(b - 3.4)} L42.8 ${f1(b - 6.4)} L42.4 ${f1(b)} Z`;
    const band = `M21.4 ${f1(b)} L42.6 ${f1(b)} L42.2 ${f1(b + 2.8)} L21.8 ${f1(b + 2.8)} Z`;
    const pearls = [[21.2, b - 6.4], [28.2, b - 8.6], [35.8, b - 8.6], [42.8, b - 6.4]]
      .map(([x, y]) => `<circle cx="${f1(x)}" cy="${f1(y - 0.6)}" r="1.25" fill="${INK.bone}" stroke="${INK.lacquer}" stroke-width="0.6"/>`).join('');
    const oct = polygon(32, 32, 7.2, 8, -67.5);
    const table = polygon(32, 32, 3.9, 8, -67.5);
    const facets = oct.map((p, i) => `M${f1(p.x)} ${f1(p.y)}L${f1(table[i].x)} ${f1(table[i].y)}`).join('');
    const jewel = `<path d="${roughPoly(oct, r, 0.1)}" transform="translate(0.5 1)" fill="${INK.lacquer}" opacity="0.45"/>
      <path d="${roughPoly(oct, r, 0.1)}" fill="${INK.bone}" stroke="${INK.lacquer}" stroke-width="0.9"/>
      <path d="${roughPoly(table, r, 0.05)}" fill="${STONE_INK[color === 'prismatic' ? 'red' : color]}" data-tint="${color === 'prismatic' ? 'red' : color}" opacity="0.55" stroke="${INK.lacquer}" stroke-width="0.6"/>
      <path d="${facets}" stroke="${INK.lacquer}" stroke-width="0.5" opacity="0.8"/>
      <path d="M28.6 29.2 L30.6 28.2" stroke="${INK.bone}" stroke-width="0.9" stroke-linecap="round"/>`;
    return {
      inside: '',
      over: `<g class="innate innate-crown">
        <path d="${coronet}" transform="translate(0.6 1)" fill="${INK.lacquer}" opacity="0.5"/>
        <path d="${coronet}" fill="${INK.gilt}" stroke="${INK.lacquer}" stroke-width="0.9" stroke-linejoin="round"/>
        <path d="${band}" fill="${INK.brass}" stroke="${INK.lacquer}" stroke-width="0.9" stroke-linejoin="round"/>
        <circle cx="32" cy="${f1(b + 1.4)}" r="1.15" fill="${INK.oxblood}" stroke="${INK.lacquer}" stroke-width="0.5"/>
        ${near ? `<path d="M24 ${f1(b + 1.4)} h4 M36 ${f1(b + 1.4)} h4" stroke="${INK.lacquer}" stroke-width="0.4" stroke-dasharray="0.6 0.8"/>` : ''}
        ${pearls}${jewel}
      </g>`,
    };
  }

  if (innate === 'void') {
    // A hole through the stone. Its far wall catches the light; something may be down there.
    const hollow = roughCircle(32, 32, 12.8, r, 0.3, 18);
    return {
      inside: `<path d="${hatch(8, 8, 48, 48, -40, near ? 1.2 : 1.6, r, 0.3)}" fill="none" stroke="${INK.lacquer}" stroke-width="0.7" opacity="0.45"/>`,
      over: `<g class="innate innate-void">
        <path d="${roughCircle(32, 32, 14.6, r, 0.25, 20)}" fill="none" stroke="${INK.lacquer}" stroke-width="2.6" opacity="0.45"/>
        <path d="${hollow}" fill="${INK.lacquer}"/>
        <path d="${roughArc(32, 32, 11.4, 25, 115, r, 0.2)}" fill="none" stroke="${INK.vellum}" stroke-width="1.5" stroke-linecap="round" opacity="0.7"/>
        <path d="${roughArc(32, 32, 13.9, 205, 255, r, 0.2)}" fill="none" stroke="${INK.bone}" stroke-width="0.8" stroke-linecap="round" opacity="0.55"/>
        ${near ? `<circle cx="33.6" cy="33.2" r="0.55" fill="${INK.bone}" opacity="0.8"/><path d="${roughArc(32, 32, 9.6, 40, 100, r, 0.2)}" fill="none" stroke="${INK.umber}" stroke-width="1" opacity="0.8"/>` : ''}
      </g>`,
    };
  }

  if (innate === 'malachite') {
    // Concentric mineral bands around an off-centre nodule. Leave the
    // colored enamel visible so even a tiny red or blue specimen reads true.
    const bands = [4, 7, 10, 15, 18, 22, 26, 29, 34, 37].map((radius, i) =>
      lines(roughCircle(20, 21, radius, r, 0.9, 30), i % 2 ? INK.lacquer : INK.bone, i % 2 ? 2.1 : 1, 0.38)
    ).join('');
    const inlay = `<path d="M12 0L23 10L12 24L1 10Z" fill="${INK.verdigris}" stroke="${INK.lacquer}" stroke-width="3"/>
      <path d="M12 0L23 10L12 24L1 10ZM12 5L18 11L12 18L6 11Z" stroke="${INK.gilt}" stroke-width="1.6" fill="none"/>
      <path d="M12 8L15 11L12 15L9 11Z" fill="${INK.bone}"/>`;
    return { inside: bands, over: signAt('malachite', 32, 32, 1.1, inlay) };
  }
  if (innate === 'geode') {
    // A rough nodule set in clear enamel, its top knocked off and crystals standing in it. Each time
    // it scores, the crystals show further and the rind splits again.
    const cracks = Math.max(0, Math.min(2, stone.cracks ?? 0));
    const rock = 'M0.8 12.4 L4.4 14.6 L7.6 12.8 L11.8 15.2 L15.8 12.9 L19.4 14.8 L23.2 12.2 L22.6 17 L18.8 21.6 L12.2 23.2 L5.4 21.6 L1.6 17.2 Z';
    const back = 'M0.8 12.4 L4.6 9.6 L10 8.4 L15.6 8.6 L20 9.8 L23.2 12.2 L19.4 16 L4.4 16 Z';
    // Each crystal is two faces, the lit one and the one in the stone's own colour.
    const crystals: [string, string][] = [
      ['M4.2 15.6 L1.9 8.4 L3.6 4.8 L7.4 15.6 Z', 'M3.6 4.8 L6.9 6.6 L10 15.6 L7.4 15.6 Z'],
      ['M14.4 15.6 L17.4 6.8 L20.6 5 L17.4 15.6 Z', 'M20.6 5 L22 8.6 L19.8 15.6 L17.4 15.6 Z'],
      ['M8.2 16 L8 5.4 L11.8 0.6 L12 16 Z', 'M11.8 0.6 L15.8 5.4 L15.6 16 L12 16 Z'],
    ];
    const tint = color === 'prismatic' ? 'red' : color;
    const cluster = crystals.map(([lit, dim]) => `<path d="${lit}" fill="${INK.bone}"/><path d="${dim}" fill="${STONE_INK[tint]}" data-tint="${tint}"/><path d="${dim}" fill="${INK.bone}" opacity="0.5"/>
      ${lines(lit + dim, INK.lacquer, 0.85)}`).join('');
    const splits = ['M7.6 12.8L8.6 16L7.4 18.4', 'M15.8 12.9L15 16.4L16.6 19.4', 'M11.8 15.2L12.4 18L11.2 20.6L12 23'].slice(0, cracks + 1).join('');
    const tall = [0.92, 1.04, 1.16][cracks];
    const nodule = `<path d="${rock}" transform="translate(0.6 1.1)" fill="${INK.lacquer}" opacity="0.5"/>
      <path d="${back}" fill="${INK.lacquer}" stroke="${INK.lacquer}" stroke-width="1" stroke-linejoin="round"/>
      <g transform="translate(12 16) scale(${tall}) translate(-12 -16)">${cluster}</g>
      <path d="${rock}" fill="${INK.brass}" stroke="${INK.lacquer}" stroke-width="1.05" stroke-linejoin="round"/>
      <path d="M23.2 12.2 L22.6 17 L18.8 21.6 L12.2 23.2 L5.4 21.6 L11.6 20.8 L17.6 18.8 Z" fill="${INK.umber}" opacity="0.5"/>
      ${lines('M2 14.2L4.4 15.7L7.4 14', INK.gilt, 0.9)}
      ${near ? lines('M4.2 17.6h0.01M6.2 19.4h0.01M10 18h0.01M13.4 19h0.01M18.6 16.4h0.01M20.6 15.4h0.01', INK.umber, 1.1) : ''}
      ${lines(splits, INK.lacquer, 0.95)}`;
    // The enamel round it is banded like the agate it grew in.
    const bands = [0.72, 0.6].map((k, i) => lines(outline(color, k, r, 0.7), i ? INK.bone : INK.lacquer, i ? 0.8 : 1.3, i ? 0.3 : 0.22)).join('');
    return { inside: bands, over: signAt('geode', 32, 32, 1.06, nodule) };
  }
  if (innate === 'chimera') {
    // One beast's face for all three: the lion's mane and muzzle, the goat's horns, and under the
    // chin the serpent that is its tail, head up. Drawn as the Trickster's mask is, in ivory.
    const mane = (() => {
      const points = 13;
      let d = '';
      for (let i = 0; i < points; i++) {
        const a = -Math.PI / 2 + ((i + 0.5) / points) * Math.PI * 2;
        const half = Math.PI / points;
        const at = (b: number, k: number) => `${f1(12 + Math.cos(b) * k)} ${f1(12.4 + Math.sin(b) * k)}`;
        d += `${i ? 'L' : 'M'}${at(a - half, 7)}Q${at(a - half * 0.3, 9.6)} ${at(a, 10)}Q${at(a + half * 0.7, 8.6)} ${at(a + half, 7)}`;
      }
      return `${d}Z`;
    })();
    const horn = 'M8.6 6.6 C7.6 3.4 5 1.6 1.2 2.2 C-0.6 2.6 -1.4 4.2 -0.8 6 C0.4 4.8 2.2 4.6 3.6 5.6 C4.8 6.4 5.4 7.6 5.8 9 Z';
    const ridges = 'M6.8 4.2L5.2 6.6M4.4 2.6L3.4 5.2M1.8 2.4L1.6 4.8';
    const face = 'M12 6.4 C14.6 6.4 16.9 8 16.9 10.6 C16.9 12.6 15.8 13.6 15.2 15 C14.7 16.6 13.6 17.8 12 17.8 C10.4 17.8 9.3 16.6 8.8 15 C8.2 13.6 7.1 12.6 7.1 10.6 C7.1 8 9.4 6.4 12 6.4 Z';
    const both = (d: string, fill: string, width: number) => ['', ' transform="translate(24 0) scale(-1 1)"']
      .map((flip) => `<path d="${d}" fill="${fill}" stroke="${INK.lacquer}" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round"${flip}/>`).join('');
    const coil = 'M4.2 18.6 C6.4 23.4 13.6 24.4 17.6 21.6 C20 19.8 19.2 17.4 21.4 16.4';
    const head = 'M19.6 17.4 C19.2 15 20.6 13 23 12.6 C24.6 12.4 25.8 13.6 25.4 15 C24.8 16.8 22.4 18.4 19.6 17.4 Z';
    const beast = `<path d="${mane}" transform="translate(0.5 1)" fill="${INK.lacquer}" opacity="0.5"/>
      <path d="${mane}" fill="${INK.gilt}" stroke="${INK.lacquer}" stroke-width="1" stroke-linejoin="round"/>
      ${near ? `<path d="M12 4.4V3.6M17.6 6.8L18.4 6M6.4 6.8L5.6 6M19.4 12.6H20.4M4.6 12.6H3.6M17.8 17.6L18.6 18.4M6.2 17.6L5.4 18.4" stroke="${INK.brass}" stroke-width="0.8" stroke-linecap="round"/>` : ''}
      ${both(horn, INK.bone, 0.95)}${near ? both(ridges, 'none', 0.5) : ''}
      <path d="${face}" fill="${INK.bone}" stroke="${INK.lacquer}" stroke-width="0.95" stroke-linejoin="round"/>
      ${both('M8.4 10.2 Q9.8 9.4 11 10.8 Q9.6 11.8 8.4 10.2 Z', INK.lacquer, 0.4)}
      <path d="M10.5 13.4H13.5L12 15.2Z" fill="${INK.lacquer}" stroke="${INK.lacquer}" stroke-width="0.5" stroke-linejoin="round"/>
      <path d="M12 15.2V16.2M10.2 16.2Q11.2 17 12 16.2Q12.8 17 13.8 16.2" fill="none" stroke="${INK.lacquer}" stroke-width="0.6" stroke-linecap="round"/>
      <path d="${coil}" fill="none" stroke="${INK.lacquer}" stroke-width="4" stroke-linecap="round"/>
      <path d="${coil}" fill="none" stroke="${INK.bone}" stroke-width="2.3" stroke-linecap="round"/>
      <path d="${coil}" fill="none" stroke="${INK.verdigris}" stroke-width="${near ? 2.3 : 1.2}" stroke-linecap="round" stroke-dasharray="${near ? '1.1 0.9' : '2 1.4'}"/>
      <path d="${head}" fill="${INK.bone}" stroke="${INK.lacquer}" stroke-width="0.9" stroke-linejoin="round"/>
      <circle cx="23" cy="14.6" r="0.6" fill="${INK.lacquer}"/>`;
    return { inside: scales(near), over: signAt('chimera', 32, 31.4, 0.94, beast) };
  }
  if (innate === 'moonstone') {
    // Milky, a sheen floating over it the way moonlight lies on water, and the crescent.
    const sheen = roughArc(30, 35, 15, 200, 330, r, 0.25);
    // The crescent, with the face the old almanacs gave it on its inner edge.
    const crescent = 'M15.6 3.4 A9.1 9.1 0 1 0 15.6 20.6 Q13.4 19.4 12.9 17.6 Q12.3 16.6 12.9 16 L12.3 15.3 Q13.2 15 13.1 14.3 Q15.1 13.1 14.3 12.2 Q12.5 11.7 12.1 10.6 Q11.5 9 12.5 7.8 Q12.6 5.4 15.6 3.4 Z';
    const moon = `<path d="${crescent}" transform="translate(0.5 0.9)" fill="${INK.lacquer}" opacity="0.5"/>
      <path d="${crescent}" fill="${INK.bone}" stroke="${INK.lacquer}" stroke-width="1.05" stroke-linejoin="round"/>
      <path d="M9.6 10.2 Q10.6 11 11.4 10.2" fill="none" stroke="${INK.lacquer}" stroke-width="0.75" stroke-linecap="round"/>
      ${near ? `<path d="M5 7.4 A7.2 7.2 0 0 0 5.4 17.2" fill="none" stroke="${INK.vellum}" stroke-width="1.1" stroke-linecap="round"/><circle cx="10.6" cy="13.4" r="0.8" fill="${INK.oxblood}" opacity="0.35"/><path d="M9.2 9.2 Q10.4 8.6 11.6 9.2" fill="none" stroke="${INK.lacquer}" stroke-width="0.4" opacity="0.7"/>` : ''}`;
    return {
      inside: `<path d="${outline(color, 0.8, r, 0.3)}" fill="${INK.bone}" opacity="0.28"/>
        <g class="moon-sheen">
          <path d="${sheen}" fill="none" stroke="${INK.bone}" stroke-width="5" stroke-linecap="round" opacity="0.3"/>
          <path d="${sheen}" fill="none" stroke="${INK.bone}" stroke-width="1.6" stroke-linecap="round" opacity="0.6"/>
          ${near ? `<path d="${roughArc(33, 30, 17, 120, 190, r, 0.25)}" fill="none" stroke="${INK.lapis}" stroke-width="1.2" stroke-linecap="round" opacity="0.4"/>` : ''}
        </g>`,
      over: signAt('moonstone', 33, 32, 0.9, moon),
    };
  }

  if (innate === 'eternal') {
    // A serpent round the stone, its tail in its mouth, and the two rings that cannot be parted.
    const R = 16.4;
    const from = -72;
    const to = 250;
    const body = roughArc(32, 32, R, from, to, r, 0.12);
    let scales = '';
    const count = near ? 30 : 16;
    for (let i = 0; i <= count; i++) {
      const a = ((from + ((to - from) * i) / count) * Math.PI) / 180;
      scales += `M${f1(32 + Math.cos(a) * (R - 1.3))} ${f1(32 + Math.sin(a) * (R - 1.3))}L${f1(32 + Math.cos(a + 0.06) * (R + 1.3))} ${f1(32 + Math.sin(a + 0.06) * (R + 1.3))}`;
    }
    // The head, seen from above, its jaws closed on the tip of its own tail.
    const ha = (-86 * Math.PI) / 180;
    const hx = 32 + Math.cos(ha) * R;
    const hy = 32 + Math.sin(ha) * R;
    const along = (-86 + 90) * 1;
    const skull = 'M-4.4 0 C-4.2 -2.4 -1.6 -3.2 0.8 -2.8 C2.8 -2.4 4.4 -1.2 4.8 0 C4.4 1.2 2.8 2.4 0.8 2.8 C-1.6 3.2 -4.2 2.4 -4.4 0 Z';
    const head = `<g transform="translate(${f1(hx)} ${f1(hy)}) rotate(${f1(along)})">
        <path d="${skull}" transform="translate(0.4 0.8)" fill="${INK.lacquer}" opacity="0.5"/>
        <path d="${skull}" fill="${INK.gilt}" stroke="${INK.lacquer}" stroke-width="0.8" stroke-linejoin="round"/>
        <path d="M-2.6 -1.4 C-1 -2 1 -2 2.4 -1.2 M-2.6 1.4 C-1 2 1 2 2.4 1.2" fill="none" stroke="${INK.brass}" stroke-width="0.5"/>
        <circle cx="0.9" cy="-1.5" r="0.62" fill="${INK.lacquer}"/><circle cx="0.9" cy="1.5" r="0.62" fill="${INK.lacquer}"/>
        ${near ? `<path d="M3.6 -0.5 h0.6 M3.6 0.5 h0.6" stroke="${INK.lacquer}" stroke-width="0.4"/><path d="M-3.4 -0.9 C-2.2 -0.3 -2.2 0.3 -3.4 0.9" fill="none" stroke="${INK.lacquer}" stroke-width="0.35" opacity="0.6"/>` : ''}
      </g>`;
    const rings = drawSigil(INTRINSIC_SIGILS.eternal, { seed: seed + 5, weight: 2.2, amp: 0.15, ink: INK.gilt, cut: INK.lacquer, depth: 0.85 });
    return {
      inside: '',
      over: `<g class="eternal-band">
          <path d="${body}" fill="none" stroke="${INK.lacquer}" stroke-width="4.4" stroke-linecap="round"/>
          <path d="${body}" fill="none" stroke="${INK.gilt}" stroke-width="3" stroke-linecap="round"/>
          <path d="${scales}" stroke="${INK.lacquer}" stroke-width="0.5" opacity="0.6"/>
          ${head}
        </g>${signAt('eternal', 32, 32, 0.74, rings)}`,
    };
  }

  if (innate === 'phantom') {
    // Pale, half there, and its own outline a little way off: the ghost it leaves when it goes.
    const ghost = drawSigil(INTRINSIC_SIGILS.phantom, { seed: seed + 5, weight: 2, amp: 0.2, ink: INK.bone, cut: INK.lacquer, depth: 0.7 });
    return {
      inside: `<path d="${outline(color, 0.8, r, 0.3)}" fill="${INK.bone}" opacity="0.3"/>`,
      over: `<path class="phantom-after" d="${outline(color, 1, r, 0.5)}" transform="translate(-3.4 -2.8)" fill="none" stroke="${INK.bone}" stroke-width="1" stroke-dasharray="2.2 1.8" opacity="0.65"/>
        ${signAt('phantom', 32, 32, 0.82, ghost, ' opacity="0.92"')}`,
    };
  }

  if (innate === 'eclipse') {
    // The dark disk, its corona, and the one bright bead of light at its edge.
    let streamers = '';
    const n = near ? 16 : 10;
    for (let i = 0; i < n; i++) {
      const a = ((i + r() * 0.5) / n) * Math.PI * 2;
      const len = 13 + r() * (near ? 7 : 5);
      streamers += `M${f1(32 + Math.cos(a) * 12.4)} ${f1(32 + Math.sin(a) * 12.4)}L${f1(32 + Math.cos(a) * len)} ${f1(32 + Math.sin(a) * len)}`;
    }
    const ba = (-38 * Math.PI) / 180;
    const bx = 32 + Math.cos(ba) * 11.8;
    const by = 32 + Math.sin(ba) * 11.8;
    return {
      inside: '',
      over: `<g class="innate innate-eclipse"><g class="eclipse-disk">
        <path d="${streamers}" stroke="${INK.gilt}" stroke-width="0.6" stroke-linecap="round" opacity="0.75"/>
        <path d="${roughCircle(32, 32, 12, r, 0.2, 20)}" fill="none" stroke="${INK.gilt}" stroke-width="1.5" opacity="0.9"/>
        <path d="${roughCircle(32, 32, 11.2, r, 0.2, 20)}" fill="${INK.lacquer}"/>
        <circle cx="${f1(bx)}" cy="${f1(by)}" r="1.8" fill="${INK.gilt}" stroke="${INK.bone}" stroke-width="0.5"/>
        <path d="M${f1(bx - 3.2)} ${f1(by)}H${f1(bx + 3.2)}M${f1(bx)} ${f1(by - 3.2)}V${f1(by + 3.2)}" stroke="${INK.bone}" stroke-width="0.45" stroke-linecap="round"/>
      </g></g>`,
    };
  }
  return { inside: '', over: '' };
}

function gemSvg(stone: StoneLike, className: string, near: boolean, engraved = false): string {
  const innate = intrinsicOf(stone);
  const rarity = stone.rarity ?? rarityOf(innate);
  const seed = hash(stone.id ?? `${stone.color}:${stone.type}:${innate}`);
  const r = rand(seed);
  const prismatic = stone.color === 'prismatic';
  const tilt = prismatic ? jit(r) * 2 : jit(r) * 3.5;
  const rim = outline(stone.color, 1, r, 0.55);
  const inlay = outline(stone.color, 0.78, r, 0.45);
  const clip = nextId('sc');
  const shade = nextId('ss');

  const shading = hatch(8, 8, 48, 48, 38 + jit(r) * 6, near ? 1.6 : 2.3, r, 0.35);
  const glint = roughArc(32, 32, 15.5, 196 + jit(r) * 6, 246 + jit(r) * 6, r, 0.3);
  const rimGlint = prismatic ? reuleauxArc(0.9, 196, 232) : roughArc(32, 32, stone.color === 'red' ? 23.4 : stone.color === 'blue' ? 21.6 : 21, 204, 236, r, 0.3);
  const br = bezelRadius(stone.color);

  const cuts = enhancementsOf(stone);
  let face = '';
  let hallmarks = '';
  if (innate === 'stone') {
    // A plain Stone: its inscriptions take the centre, in gold.
    const marks = cuts.length ? displayCuts(cuts) : ['ordinary' as StoneType];
    const spots = layout(marks.length);
    const more = marks.length > SHOWN ? marks.length - (SHOWN - 1) : 0;
    face = marks.slice(0, more ? SHOWN - 1 : SHOWN).map((type, i) => {
      const spot = spots[i];
      // Uncut, the stone's own small mark sits quietly in the agate; inscriptions take the face.
      const s = cuts.length ? spot.s : 0.74;
      const body = drawSigil(STONE_SIGILS[type], {
        seed: seed + i * 31,
        weight: type === 'ordinary' ? 1.7 : 1.9 / Math.max(0.75, s),
        amp: 0.24,
        ink: INK.gilt,
        cut: INK.lacquer,
        depth: 0.8,
      });
      return `<g class="cut-mark" transform="translate(${spot.x - 12 * s} ${spot.y - 12 * s}) scale(${s})">${body}</g>`;
    }).join('');
    if (more) face += moreMark(spots[SHOWN - 1].x, spots[SHOWN - 1].y, 10.5, more, r, false);
  } else {
    const angles = HALLMARKS[Math.min(SHOWN, cuts.length)] ?? [];
    const more = cuts.length > SHOWN ? cuts.length - (SHOWN - 1) : 0;
    hallmarks = displayCuts(cuts).slice(0, more ? SHOWN - 1 : SHOWN).map((type, i) => `<g class="hallmark">${hallmark(type, angles[i], stone.color, seed + i * 17, r)}</g>`).join('');
    if (more) {
      const a = (angles[SHOWN - 1] * Math.PI) / 180;
      const at = onBezel(stone.color, a, br + 0.8);
      hallmarks += moreMark(32 + Math.cos(a) * at, 32 + Math.sin(a) * at, 7.6, more, r, true);
    }
  }
  const made = nature(innate, stone, seed, r, near);
  if (stone.chimera && innate !== 'chimera') made.inside = scales(near) + made.inside;

  let notches = '';
  const grown = Math.max(0, Math.min(14, Math.floor(((stone.baseValue ?? 10) - 10) / 2)));
  for (let i = 0; i < grown; i++) {
    const a = ((-150 + (120 * (i + 0.5)) / 14) * Math.PI) / 180;
    const from = onBezel(stone.color, a, 19.8);
    const to = onBezel(stone.color, a, 22.6);
    notches += roughLine(32 + Math.cos(a) * from, 32 + Math.sin(a) * from, 32 + Math.cos(a) * to, 32 + Math.sin(a) * to, r, 0.1, 1);
  }

  const wild = cuts.includes('prism')
    ? `<path class="cut-mark cut-ring" d="${roughCircle(32, 32, 28.6, r, 0.4, 26)}" fill="none" stroke="${INK.gilt}" stroke-width="1.2" stroke-dasharray="2.6 2.4"/>`
    : '';
  // A Crown's coronet sits where a rare stone's bezel jewel would: the jewel goes underneath instead.
  let marks = rarityMarks(stone.color, rarity, r);
  if (innate === 'crown' && rarity === 'rare') marks = { under: marks.under, over: marks.over.replace(/<path d="[^"]*" fill="#e8dbbd"[^>]*\/>/, '') };
  const bezel = rarity === 'legendary' || innate === 'gold' ? INK.gilt : INK.brass;
  const bezelLight = rarity === 'legendary' || innate === 'gold' ? INK.bone : INK.gilt;
  const enamel = prismatic
    ? `<path d="${inlay}" fill="${INK.lacquer}"/>${prismaticEnamel(clip)}`
    : `<path d="${inlay}" fill="${STONE_INK[stone.color]}" data-tint="${stone.color}"/>`;
  // Close to, the bezel shows the rule engraved round it and the scratches of being handled.
  let wear = '';
  if (near) {
    let scratches = '';
    for (let i = 0; i < 7; i++) {
      const a = ((30 + r() * 120) * Math.PI) / 180;
      const rr = onBezel(stone.color, a, br - 1 + r() * 2.4);
      scratches += `M${f1(32 + Math.cos(a) * rr)} ${f1(32 + Math.sin(a) * rr)}l${f1(jit(r) * 2.6)} ${f1(jit(r) * 1.4)}`;
    }
    wear = `<path d="${outline(stone.color, 0.89, r, 0.3)}" fill="none" stroke="${INK.lacquer}" stroke-width="0.45" opacity="0.5"/>
      <path d="${scratches}" stroke="${INK.lacquer}" stroke-width="0.3" opacity="0.55"/>`;
  }

  const mark = (cuts.length ? cuts : [stone.type]).join(' ');
  if (engraved) {
    // This SVG is already engraved. A second press would bleach the jewels and hallmarks.
    const body = engravedBody(stone, r, near, rarity === 'legendary' || innate === 'gold');
    if (innate === 'stone' && !cuts.length) {
      face = [24, 32, 40].map(x => `<circle cx="${x}" cy="32" r="2.5" fill="${EG_MARK}" stroke="${EG_PRINT}" stroke-width=".8"/>`).join('');
    }
    return `<svg data-engraved="" viewBox="0 0 64 64" class="${className} rarity-${rarity}${near ? ' near' : ''}" data-innate="${innate}" data-mark="${mark}" data-cuts="${cuts.length}" aria-hidden="true" color="${EG_PRINT}">
    <defs>
      <clipPath id="${clip}"><path d="${inlay}"/></clipPath>
    </defs>
    <g class="stone-shadow">${body.shadow}</g>
    <path class="contact-print" d="${body.body}" transform="translate(2.2 6)" fill="#241808" opacity=".86"/>
    <g transform="rotate(${tilt.toFixed(2)} 32 32)">
      ${marks.under}
      <g>${body.bezel}${body.enamel.replace(/§w(red|blue|green)/g, (_m, t: string) => `${clip}-${t}`)}</g>
      <path d="${notches}" fill="none" stroke="${INK.lacquer}" stroke-width="1.1" stroke-linecap="round"/>
      <g clip-path="url(#${clip})">${made.inside}
        <path class="facet-light" opacity="0" fill="#fff9df" d="M38 0h6L22 64h-3Z M48 0h1L27 64h-1Z"/>
      </g>
      <g clip-path="url(#${clip})">
        <path d="M8 31Q19 12 46 11L45 4H5Z" fill="#fff2cb" opacity=".28"/>
        <path d="M8 51Q42 52 54 24L60 56H8Z" fill="#180e0c" opacity=".36"/>
        <path d="M14 27Q19 17 28 16M30 15L34 14" fill="none" stroke="#fff6d6" stroke-width="1.5"/>
      </g>
      ${body.rule}
      <path d="${rimGlint}" fill="none" stroke="${bezelLight}" stroke-width="1.6" stroke-linecap="round"/>
      ${wear}${marks.over}
      ${made.over}
      ${face}
      ${hallmarks}
      ${wild}
    </g>
    ${rarityBookmark(rarity)}
  </svg>`;
  }
  return `<svg viewBox="0 0 64 64" class="${className} rarity-${rarity}${near ? ' near' : ''}" data-innate="${innate}" data-mark="${mark}" data-cuts="${cuts.length}" aria-hidden="true">
    <defs>
      <clipPath id="${clip}"><path d="${inlay}"/></clipPath>
      <clipPath id="${shade}"><circle cx="${45 + jit(r)}" cy="${46 + jit(r)}" r="25"/></clipPath>
    </defs>
    <g class="stone-shadow" fill="#241409">
      <path d="${rim}" transform="translate(5 9)" opacity=".21"/>
      <path d="${rim}" transform="translate(3 7)" opacity=".45"/>
    </g>
    <path class="contact-print" d="${rim}" transform="translate(1 5)" fill="#170e0a" opacity=".88"/>
    <g transform="rotate(${tilt.toFixed(2)} 32 32)">
      ${marks.under}
      <path d="${rim}" transform="translate(0 3.8)" fill="#613412" stroke="${INK.lacquer}" stroke-width="1"/>
      <path d="${rim}" fill="${bezel}" stroke="${INK.lacquer}" stroke-width="1"/>
      <path d="${rimGlint}" fill="none" stroke="${bezelLight}" stroke-width="1.6" stroke-linecap="round" opacity="0.9"/>
      ${wear}
      ${marks.over}
      <path d="${notches}" fill="none" stroke="${INK.lacquer}" stroke-width="1.1" stroke-linecap="round" opacity="0.8"/>
      <path d="${rim}" transform="translate(1.35 1.35) scale(.925)" stroke="#ffdf8d" stroke-width="1.65" fill="none"/>
      ${enamel}
      <g clip-path="url(#${clip})">
        ${made.inside}
        <path d="M3 44Q25 22 58 22V2H3Z" fill="#fff0bc" opacity=".17"/>
        <path d="M8 51Q46 54 55 12L60 59H8Z" fill="#180e15" opacity=".48"/>
        <path d="${inlay}" fill="none" stroke="#1d1011" stroke-width="5" opacity=".32"/>
        <path d="M14 29Q18 15 34 15L29 18Q20 19 14 29Z" fill="#fff9de" opacity=".84"/>
        <path d="M34 49L44 45" stroke="#ffd57d" opacity=".65" stroke-width="1.5"/>
        <g clip-path="url(#${shade})"><path d="${shading}" fill="none" stroke="${INK.lacquer}" stroke-width="${near ? 0.55 : 0.8}" opacity="0.5"/></g>
        <path d="${glint}" fill="none" stroke="${INK.bone}" stroke-width="2.2" stroke-linecap="round" opacity="0.55"/>
      </g>
      <path d="${inlay}" fill="none" stroke="${INK.lacquer}" stroke-width="1.2" opacity="0.75"/>
      ${made.over}
      ${face}
      ${hallmarks}
      ${wild}
    </g>
  </svg>`;
}
