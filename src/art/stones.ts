import { enhancementsOf } from '../game/defs';
import type { Color, StoneType } from '../game/types';
import { INK, STONE_INK } from './palette';
import { hash, hatch, jit, nextId, polygon, rand, roughArc, roughCircle, roughLine, roughPoly, type Pt, type Rand } from './rough';
import { INTRINSIC_SIGILS, STONE_SIGILS, drawSigil } from './sigils';
import type { IntrinsicId } from '../game/types';

/**
 * A stone is a physical object: a brass bezel with some thickness to it,
 * an enamel inlay, a groove where the two meet, engraved shading on the
 * side away from the lamp, and the inscription cut through the enamel to
 * the brass beneath. The shape tells the colour without the colour:
 * round for oxblood, a cut square for lapis, a hexagon for verdigris.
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
}

function outline(color: Color, scale: number, r: Rand, amp: number): string {
  if (color === 'red') return roughCircle(32, 32, 25 * scale, r, amp, 22);
  if (color === 'prismatic') return roughPoly(polygon(32, 32, 26 * scale, 8, -90), r, amp);
  if (color === 'blue') {
    const h = 24 * scale;
    const c = 8 * scale;
    const pts: Pt[] = [
      { x: 32 - h + c, y: 32 - h }, { x: 32 + h - c, y: 32 - h }, { x: 32 + h, y: 32 - h + c }, { x: 32 + h, y: 32 + h - c },
      { x: 32 + h - c, y: 32 + h }, { x: 32 - h + c, y: 32 + h }, { x: 32 - h, y: 32 + h - c }, { x: 32 - h, y: 32 - h + c },
    ];
    return roughPoly(pts, r, amp);
  }
  return roughPoly(polygon(32, 32, 26.5 * scale, 6, -90), r, amp);
}

/** Where to put each inscription when a stone carries more than one. */
function layout(count: number): { x: number; y: number; s: number }[] {
  if (count <= 1) return [{ x: 32, y: 32, s: 1.04 }];
  if (count === 2) return [{ x: 25.5, y: 26, s: 0.62 }, { x: 38.5, y: 38, s: 0.62 }];
  if (count === 3) return [{ x: 32, y: 24.5, s: 0.52 }, { x: 24.5, y: 37.5, s: 0.52 }, { x: 39.5, y: 37.5, s: 0.52 }];
  return [{ x: 25, y: 25, s: 0.46 }, { x: 39, y: 25, s: 0.46 }, { x: 25, y: 39, s: 0.46 }, { x: 39, y: 39, s: 0.46 }];
}

export function stoneSvg(stone: StoneLike, className = 'stone-art'): string {
  const seed = hash(stone.id ?? `${stone.color}:${stone.type}`);
  const r = rand(seed);
  const enamel = STONE_INK[stone.color];
  const tilt = jit(r) * 3.5;
  const rim = outline(stone.color, 1, r, 0.55);
  const inlay = outline(stone.color, 0.78, r, 0.45);
  const clip = nextId('sc');
  const shade = nextId('ss');

  const shading = hatch(8, 8, 48, 48, 38 + jit(r) * 6, 2.3, r, 0.35);
  const glint = roughArc(32, 32, 15.5, 196 + jit(r) * 6, 246 + jit(r) * 6, r, 0.3);
  const rimGlint = roughArc(32, 32, stone.color === 'red' ? 23.4 : stone.color === 'blue' ? 21.6 : stone.color === 'prismatic' ? 22.4 : 21, 204, 236, r, 0.3);

  const cuts = enhancementsOf(stone);
  const marks = cuts.length ? cuts : ['ordinary' as StoneType];
  const spots = layout(marks.length);
  const sigils = marks.slice(0, 4).map((type, i) => {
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
    return `<g transform="translate(${spot.x - 12 * s} ${spot.y - 12 * s}) scale(${s})">${body}</g>`;
  }).join('');

  let notches = '';
  const grown = Math.max(0, Math.min(14, Math.floor(((stone.baseValue ?? 10) - 10) / 2)));
  for (let i = 0; i < grown; i++) {
    const a = ((-150 + (120 * (i + 0.5)) / 14) * Math.PI) / 180;
    notches += roughLine(32 + Math.cos(a) * 19.8, 32 + Math.sin(a) * 19.8, 32 + Math.cos(a) * 22.6, 32 + Math.sin(a) * 22.6, r, 0.1, 1);
  }

  const innate = stone.intrinsic && stone.intrinsic !== 'stone'
    ? `<g transform="translate(22 43) scale(0.42)">${drawSigil(INTRINSIC_SIGILS[stone.intrinsic], {
      seed: seed + 9,
      weight: 1.6,
      amp: 0.18,
      ink: INK.bone,
      cut: INK.lacquer,
      depth: 0.7,
    })}</g>`
    : '';
  const wild = cuts.includes('prism') || stone.color === 'prismatic'
    ? `<path d="${roughCircle(32, 32, 28.6, r, 0.4, 26)}" fill="none" stroke="${INK.gilt}" stroke-width="1.2" stroke-dasharray="2.6 2.4"/>`
    : '';

  const marked = (cuts.length ? cuts : [stone.type]).join(' ');
  return `<svg viewBox="0 0 64 64" class="${className}" data-mark="${marked}" aria-hidden="true">
    <defs>
      <clipPath id="${clip}"><path d="${inlay}"/></clipPath>
      <clipPath id="${shade}"><circle cx="${45 + jit(r)}" cy="${46 + jit(r)}" r="25"/></clipPath>
    </defs>
    <path class="stone-shadow" d="${rim}" transform="translate(2 5)" fill="${INK.lacquer}" opacity="0.5"/>
    <g transform="rotate(${tilt.toFixed(2)} 32 32)">
      <path d="${rim}" transform="translate(0 2.4)" fill="${INK.umber}" stroke="${INK.lacquer}" stroke-width="1"/>
      <path d="${rim}" fill="${INK.brass}" stroke="${INK.lacquer}" stroke-width="1"/>
      <path d="${rimGlint}" fill="none" stroke="${INK.gilt}" stroke-width="1.6" stroke-linecap="round" opacity="0.9"/>
      <path d="${notches}" fill="none" stroke="${INK.lacquer}" stroke-width="1.1" stroke-linecap="round" opacity="0.8"/>
      <path d="${inlay}" fill="${enamel}"/>
      <g clip-path="url(#${clip})">
        <g clip-path="url(#${shade})"><path d="${shading}" fill="none" stroke="${INK.lacquer}" stroke-width="0.8" opacity="0.5"/></g>
        <path d="${glint}" fill="none" stroke="${INK.bone}" stroke-width="2.2" stroke-linecap="round" opacity="0.55"/>
      </g>
      <path d="${inlay}" fill="none" stroke="${INK.lacquer}" stroke-width="1.2" opacity="0.75"/>
      ${sigils}
      ${innate}
      ${wild}
    </g>
  </svg>`;
}
