import { enhancementsOf } from '../game/defs';
import { intrinsicOf, rarityOf } from '../game/intrinsic';
import type { Color, IntrinsicId, Rarity, StoneType } from '../game/types';
import { INK, STONE_INK } from './palette';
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
 *   ivory. An ingot, a cut gem, a stepped flame, a shape and its reflection,
 *   a coronet, an eclipse, two rings that cannot be parted.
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

/** Where the bezel runs, for beads and milling: the radius halfway through it. */
function bezelRadius(color: Color): number {
  if (color === 'red') return 22.2;
  if (color === 'blue') return 21.4;
  if (color === 'prismatic') return 20;
  return 21.8;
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
      <path d="${wedge(150, 270)}" fill="${INK.oxblood}"/>
      <path d="${wedge(-90, 30)}" fill="${INK.lapis}"/>
      <path d="${wedge(30, 150)}" fill="${INK.verdigris}"/>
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
      beads += `<path d="${roughCircle(32 + Math.cos(a) * br, 32 + Math.sin(a) * br, 1.05, r, 0.1, 6)}"/>`;
    }
    return { under: '', over: `<g fill="${INK.gilt}" stroke="${INK.lacquer}" stroke-width="0.45">${beads}</g>` };
  }
  if (rarity === 'rare') {
    let mill = '';
    const n = 34;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      mill += roughLine(32 + Math.cos(a) * (br - 1.6), 32 + Math.sin(a) * (br - 1.6), 32 + Math.cos(a) * (br + 1.8), 32 + Math.sin(a) * (br + 1.8), r, 0.05, 1);
    }
    const jewel = roughPoly(polygon(32, 32 - br, 2.1, 4, -90), r, 0.1);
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
      const pts: Pt[] = [
        { x: 32 + Math.cos(a - w) * 25.5, y: 32 + Math.sin(a - w) * 25.5 },
        { x: 32 + Math.cos(a) * long, y: 32 + Math.sin(a) * long },
        { x: 32 + Math.cos(a + w) * 25.5, y: 32 + Math.sin(a + w) * 25.5 },
      ];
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
function hallmark(type: StoneType, angle: number, br: number, seed: number, r: Rand): string {
  const a = (angle * Math.PI) / 180;
  const x = 32 + Math.cos(a) * (br + 0.8);
  const y = 32 + Math.sin(a) * (br + 0.8);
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

function moreMark(x: number, y: number, size: number, more: number, r: Rand, disc: boolean): string {
  const ground = disc
    ? `<path d="${roughCircle(x, y, size * 0.72, r, 0.15, 10)}" transform="translate(0.5 0.9)" fill="${INK.lacquer}" opacity="0.6"/>
      <path d="${roughCircle(x, y, size * 0.72, r, 0.15, 10)}" fill="${INK.gilt}" stroke="${INK.lacquer}" stroke-width="0.7"/>`
    : '';
  const ink = disc ? INK.lacquer : INK.gilt;
  const edge = disc ? 'none' : INK.lacquer;
  return `<g class="cut-mark cut-more">${ground}<text x="${x.toFixed(2)}" y="${(y + size * 0.34).toFixed(2)}" text-anchor="middle" font-size="${size.toFixed(2)}" font-weight="700" font-family="Georgia, serif" fill="${ink}" stroke="${edge}" stroke-width="${disc ? 0 : 1.6}" paint-order="stroke" letter-spacing="-0.3">+${more}</text></g>`;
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

export function stoneSvg(stone: StoneLike, className = 'stone-art'): string {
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
  const rimGlint = roughArc(32, 32, stone.color === 'red' ? 23.4 : stone.color === 'blue' ? 21.6 : 21, 204, 236, r, 0.3);
  const br = bezelRadius(stone.color);

  const cuts = enhancementsOf(stone);
  let face = '';
  let hallmarks = '';
  if (innate === 'stone') {
    // A plain Stone: its inscriptions take the centre, in gold.
    const marks = cuts.length ? cuts : ['ordinary' as StoneType];
    const spots = layout(marks.length);
    const more = marks.length > SHOWN ? marks.length - (SHOWN - 1) : 0;
    face = marks.slice(0, more ? SHOWN - 1 : SHOWN).map((type, i) => {
      const spot = spots[i];
      const s = spot.s;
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
    hallmarks = cuts.slice(0, more ? SHOWN - 1 : SHOWN).map((type, i) => `<g class="hallmark">${hallmark(type, angles[i], br, seed + i * 17, r)}</g>`).join('');
    if (more) {
      const a = (angles[SHOWN - 1] * Math.PI) / 180;
      hallmarks += moreMark(32 + Math.cos(a) * (br + 0.8), 32 + Math.sin(a) * (br + 0.8), 7.6, more, r, true);
    }
  }

  let notches = '';
  const grown = Math.max(0, Math.min(14, Math.floor(((stone.baseValue ?? 10) - 10) / 2)));
  for (let i = 0; i < grown; i++) {
    const a = ((-150 + (120 * (i + 0.5)) / 14) * Math.PI) / 180;
    notches += roughLine(32 + Math.cos(a) * 19.8, 32 + Math.sin(a) * 19.8, 32 + Math.cos(a) * 22.6, 32 + Math.sin(a) * 22.6, r, 0.1, 1);
  }

  const wild = cuts.includes('prism')
    ? `<path d="${roughCircle(32, 32, 28.6, r, 0.4, 26)}" fill="none" stroke="${INK.gilt}" stroke-width="1.2" stroke-dasharray="2.6 2.4"/>`
    : '';
  const marks = rarityMarks(stone.color, rarity, r);
  const bezel = rarity === 'legendary' || innate === 'gold' ? INK.gilt : INK.brass;
  const bezelLight = rarity === 'legendary' || innate === 'gold' ? INK.bone : INK.gilt;
  const enamel = prismatic
    ? `<path d="${inlay}" fill="${INK.lacquer}"/>${prismaticEnamel(clip)}`
    : `<path d="${inlay}" fill="${STONE_INK[stone.color]}"/>`;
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
