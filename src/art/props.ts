import { INK, STONE_INK } from './palette';
import { hatch, jit, rand, roughCircle, roughLine, roughPoly, type Rand } from './rough';
import { ENGRAVED } from '../edition';
import { egMeasureDial } from './engraved/table';

/**
 * The Measure disc: a small brass dial on the left of the case with nine sockets, one for each
 * Measure of an Attempt. Kept Measures are gilded, the one in hand is marked in vermilion. The
 * third, sixth and ninth sockets carry the class `omen-slot`: the Omens will gather there, and
 * nothing marks them yet.
 */
export function measureDial(seed = 6): string {
  if (ENGRAVED) return egMeasureDial();
  const r = rand(seed);
  const marks = Array.from({ length: 9 }, (_, i) => {
    const a = ((-90 + i * 40) * Math.PI) / 180;
    const x = 50 + Math.cos(a) * 37;
    const y = 50 + Math.sin(a) * 37;
    const omen = (i + 1) % 3 === 0 ? ' omen-slot' : '';
    return `<g class="m-mark${omen}" data-m="${i + 1}">
      <path class="m-socket" d="${roughCircle(x, y, 4.6, r, 0.25, 10)}"/>
      <path class="m-fill" d="${roughCircle(x, y, 3.1, r, 0.2, 9)}"/>
    </g>`;
  }).join('');
  const ticks = Array.from({ length: 36 }, (_, i) => {
    if (i % 4 === 0) return '';
    const a = ((-90 + i * 10) * Math.PI) / 180;
    return roughLine(50 + Math.cos(a) * 42.5, 50 + Math.sin(a) * 42.5, 50 + Math.cos(a) * 44.5, 50 + Math.sin(a) * 44.5, r, 0.05, 1);
  }).join('');
  return `<svg class="measure-dial" viewBox="0 0 100 100" aria-hidden="true">
    <path class="m-rim" d="${roughCircle(50, 50, 48, r, 0.5, 36)}"/>
    <path class="m-face" d="${roughCircle(50, 50, 44, r, 0.4, 36)}"/>
    <path class="m-ticks" d="${ticks}"/>
    <path class="m-ring" d="${roughCircle(50, 50, 29, r, 0.3, 30)}"/>
    ${marks}
  </svg>`;
}

/* ───────────── things left on the table around the case ───────────── */

function candle(r: Rand): string {
  const wax = roughPoly([{ x: 26, y: 70 }, { x: 54, y: 70 }, { x: 55, y: 170 }, { x: 25, y: 170 }], r, 0.8);
  const flame = (h: number, w: number) => `M40 ${58 - h} C${40 + w * 0.9} ${58 - h * 0.55} ${40 + w} 54 40 64 C${40 - w} 54 ${40 - w * 0.8} ${58 - h * 0.6} 40 ${58 - h} Z`;
  return `<svg class="prop prop-candle" viewBox="0 0 80 200" aria-hidden="true">
    <ellipse cx="44" cy="190" rx="38" ry="7" fill="${INK.lacquer}" opacity="0.5"/>
    <path class="dish" d="${roughPoly([{ x: 6, y: 170 }, { x: 74, y: 170 }, { x: 66, y: 186 }, { x: 14, y: 186 }], r, 0.8)}" fill="${INK.brass}" stroke="${INK.lacquer}" stroke-width="2"/>
    <path class="handle" d="M74 174 C88 168 92 182 80 188" stroke="${INK.brass}" stroke-width="3.4" fill="none"/>
    <g class="wax">
      <path d="${wax}" fill="${INK.bone}" stroke="${INK.lacquer}" stroke-width="2" vector-effect="non-scaling-stroke"/>
      <path d="M30 70 C28 88 33 96 31 108 C35 100 37 84 38 70 Z M48 70 C52 78 49 90 52 98 C55 88 54 78 54 70 Z" fill="${INK.bone}" stroke="${INK.lacquer}" stroke-width="1.4" vector-effect="non-scaling-stroke"/>
      <path d="M29 84 L30 162" stroke="${INK.gilt}" stroke-width="2.4" opacity="0.5" vector-effect="non-scaling-stroke"/>
    </g>
    <g class="wick">
      <path d="M40 70 L40 60" stroke="${INK.lacquer}" stroke-width="2"/>
      <g class="flame" style="transform-origin:40px 64px">
        <path class="f1 flame-tongue" d="${flame(30, 10)}" fill="${INK.oxblood}"/>
        <path class="f2 flame-tongue" d="${flame(23, 7)}" fill="${INK.brass}"/>
        <path class="f3 flame-tongue" d="${flame(15, 4.4)}" fill="${INK.gilt}"/>
        <path class="f4 flame-tongue" d="${flame(7, 2)}" fill="${INK.bone}"/>
      </g>
    </g>
  </svg>`;
}

function glow(r: Rand): string {
  return `<svg class="prop prop-glow" viewBox="0 0 200 200" aria-hidden="true">${[[96, 0.05], [66, 0.07], [38, 0.09]].map(([rad, a]) => `<path class="glow-ring" d="${roughCircle(100, 100, rad, r, 4, 22)}" fill="${INK.gilt}" opacity="${a}"/>`).join('')}</svg>`;
}

function book(r: Rand): string {
  const left = roughPoly([{ x: 30, y: 30 }, { x: 150, y: 22 }, { x: 152, y: 190 }, { x: 14, y: 198 }], r, 1.4);
  const right = roughPoly([{ x: 150, y: 22 }, { x: 272, y: 32 }, { x: 290, y: 202 }, { x: 152, y: 190 }], r, 1.4);
  const cover = roughPoly([{ x: 22, y: 26 }, { x: 280, y: 28 }, { x: 300, y: 212 }, { x: 4, y: 208 }], r, 1.6);
  let script = '';
  for (let i = 0; i < 8; i++) script += roughLine(170, 52 + i * 17, 262 + i * 2, 54 + i * 17, r, 0.8, 6);
  for (let i = 0; i < 4; i++) script += roughLine(34 - i * 2, 130 + i * 15, 136, 128 + i * 15, r, 0.8, 6);
  const sq = (h: number) => roughPoly([{ x: 84 - h, y: 76 - h }, { x: 84 + h, y: 76 - h }, { x: 84 + h, y: 76 + h }, { x: 84 - h, y: 76 + h }], r, 0.6);
  const cross = `${roughLine(84, 46, 84, 62, r, 0.3)}${roughLine(84, 90, 84, 106, r, 0.3)}${roughLine(54, 76, 70, 76, r, 0.3)}${roughLine(98, 76, 114, 76, r, 0.3)}`;
  return `<svg class="prop prop-book" viewBox="0 0 304 224" aria-hidden="true">
    <path d="${roughPoly([{ x: 10, y: 212 }, { x: 300, y: 216 }, { x: 302, y: 224 }, { x: 8, y: 222 }], r, 1)}" fill="${INK.lacquer}" opacity="0.5"/>
    <path d="${cover}" fill="${INK.lapis}" stroke="${INK.lacquer}" stroke-width="2.4"/>
    <path d="${left}" fill="${INK.bone}" stroke="${INK.lacquer}" stroke-width="2"/>
    <path d="${right}" fill="${INK.bone}" stroke="${INK.lacquer}" stroke-width="2"/>
    <path class="script" d="${script}" stroke="${INK.umber}" stroke-width="1.6" fill="none" opacity="0.75"/>
    <path class="diagram" d="${sq(30)}${sq(19)}${sq(8)}${cross}" stroke="${INK.umber}" stroke-width="1.8" fill="none"/>
    <path class="diagram rubric" d="${roughLine(54, 46, 114, 46, r, 0.3)}" stroke="${INK.oxblood}" stroke-width="2.6" fill="none"/>
    <path d="M151 22 C150 90 156 150 148 222" stroke="${INK.oxblood}" stroke-width="4" fill="none" stroke-linecap="round"/>
  </svg>`;
}

function quill(r: Rand): string {
  const pot = roughPoly([{ x: 56, y: 150 }, { x: 112, y: 150 }, { x: 118, y: 200 }, { x: 50, y: 200 }], r, 1);
  const feather = `M84 140 C70 92 44 46 14 8 C30 52 52 100 70 142 Z`;
  return `<svg class="prop prop-quill" viewBox="0 0 160 216" aria-hidden="true">
    <ellipse cx="88" cy="203" rx="50" ry="9" fill="${INK.lacquer}" opacity="0.5"/>
    <path d="${pot}" fill="${INK.lacquer}" stroke="${INK.umber}" stroke-width="2"/>
    <path class="collar" d="${roughPoly([{ x: 60, y: 150 }, { x: 108, y: 150 }, { x: 106, y: 140 }, { x: 62, y: 140 }], r, 0.4)}" fill="${INK.brass}" stroke="${INK.lacquer}" stroke-width="1.6"/>
    <path d="M62 160 L66 194" stroke="${INK.bone}" stroke-width="2.4" opacity="0.25"/>
    <g class="feather"><path d="${feather}" fill="${INK.bone}" stroke="${INK.lacquer}" stroke-width="2"/>
    <path d="M82 142 C64 96 40 52 18 12" stroke="${INK.vellum}" stroke-width="1.6" fill="none"/></g>
    ${[[136, 186, 'red'], [22, 196, 'green']].map(([x, y, color]) => `<ellipse class="loose ${color}" cx="${x}" cy="${y}" rx="13" ry="9" fill="${STONE_INK[color as 'red' | 'green']}" data-tint="${color as 'red' | 'green'}" stroke="${INK.lacquer}" stroke-width="2"/><path d="M${(x as number) - 6} ${(y as number) - 3} q3 -3 8 -2" stroke="${INK.bone}" stroke-width="1.6" fill="none" opacity="0.5"/>`).join('')}
  </svg>`;
}

function note(r: Rand): string {
  const sheet = roughPoly([{ x: 6, y: 10 }, { x: 132, y: 4 }, { x: 138, y: 150 }, { x: 10, y: 156 }], r, 1.4);
  let lines = '';
  for (let i = 0; i < 5; i++) lines += roughLine(20, 96 + i * 11, 104 + r() * 20, 96 + i * 11 + jit(r), r, 0.6, 5);
  const ring = roughCircle(70, 50, 26, r, 0.8, 16);
  const tri = roughPoly([{ x: 70, y: 24 }, { x: 92, y: 63 }, { x: 48, y: 63 }], r, 0.6);
  return `<svg class="prop prop-note" viewBox="0 0 144 162" aria-hidden="true">
    <path d="${sheet}" transform="translate(4 5)" fill="${INK.lacquer}" opacity="0.45"/>
    <clipPath id="prop-note-clip"><path d="${sheet}"/></clipPath>
    <path d="${sheet}" fill="${INK.bone}" stroke="${INK.lacquer}" stroke-width="2"/>
    <path d="${hatch(6, 4, 132, 152, 60, 12, r, 0.4)}" stroke="${INK.vellum}" stroke-width="0.8" fill="none" opacity="0.4" clip-path="url(#prop-note-clip)"/>
    <path class="note-figure" d="${ring}${tri}" stroke="${INK.lapis}" stroke-width="1.8" fill="none"/>
    <path class="note-lines" d="${lines}" stroke="${INK.umber}" stroke-width="1.4" fill="none" opacity="0.7"/>
    <path d="${roughCircle(70, 10, 5, r, 0.3, 8)}" fill="${INK.brass}" stroke="${INK.lacquer}" stroke-width="1.4"/>
  </svg>`;
}

/**
 * Everything left on the table, around the case. Purely decorative and hidden on narrow screens. In the
 * new look the book, the inkwell and the note lie across the case's edges instead (caseProps).
 */
export function tableProps(seed = 12, onCase = false): string {
  const r = rand(seed);
  const glowArt = glow(r);
  const candleArt = candle(r);
  const loose = `${book(r)}${quill(r)}${note(r)}`;
  return `<div class="table-props" aria-hidden="true"><i class="prop-dusk"></i>${glowArt}${candleArt}${onCase ? '' : loose}</div>`;
}

/** The new look: the book, the inkwell and the note, drawn as on the table, laid across the case's edges. */
export function caseProps(seed = 12): string {
  const r = rand(seed);
  glow(r);
  candle(r);
  return `<div class="case-props" aria-hidden="true">${book(r)}${quill(r)}${note(r)}</div>`;
}

/** One layer of engraved shade: straight strokes a hand apart, each a little off true. */
function shade(w: number, h: number, angle: number, gap: number, r: Rand): string {
  const rad = (angle * Math.PI) / 180;
  const dx = Math.cos(rad);
  const dy = Math.sin(rad);
  const reach = Math.hypot(w, h) / 2;
  let d = '';
  for (let o = -reach; o <= reach; o += gap * (0.8 + r() * 0.4)) {
    const px = w / 2 - dy * o;
    const py = h / 2 + dx * o;
    const a = reach * (0.9 + r() * 0.1);
    const b = reach * (0.9 + r() * 0.1);
    const tilt = jit(r) * 0.012;
    d += `M${(px - (dx + tilt) * a).toFixed(0)} ${(py - (dy - tilt) * a).toFixed(0)}L${(px + (dx + tilt) * b).toFixed(0)} ${(py + (dy - tilt) * b).toFixed(0)}`;
  }
  return d;
}

/**
 * The new look: the candle's light across the case, told the way an engraving tells it, by where the
 * shading stops. Each layer of strokes is masked away within a circle about the candle, each circle
 * wider than the last, so the case darkens in a few clean steps away from the flame. The circles
 * follow --light (set with the candle's wax): as the candle burns down, or under an Omen, the light
 * draws in. The layer lies under everything on the case.
 */
export function caseLight(seed = 19): string {
  const r = rand(seed);
  const W = 2600;
  const H = 1700;
  const layers = [
    { angle: -38, gap: 9, k: 0.34, a: 0.46 },
    { angle: 52, gap: 9, k: 0.54, a: 0.42 },
    { angle: -34, gap: 7, k: 0.74, a: 0.42 },
    { angle: 6, gap: 5, k: 0.96, a: 0.36 },
  ];
  const masks = layers.map((layer, i) => `<mask id="case-light-${i}" maskUnits="userSpaceOnUse" x="0" y="0" width="100%" height="100%">
      <rect width="100%" height="100%" fill="#fff"/><circle class="cl-hole" cx="-3%" cy="13%" style="--k:${layer.k}" fill="#000"/></mask>`).join('');
  const strokes = layers.map((layer, i) => `<path d="${shade(W, H, layer.angle, layer.gap, r)}" mask="url(#case-light-${i})" stroke="${INK.lacquer}" stroke-width="1.2" opacity="${layer.a}"/>`).join('');
  const pools = [[0.3, 0.06], [0.18, 0.06], [0.09, 0.05]].map(([k, a]) => `<circle class="cl-hole" cx="-3%" cy="13%" style="--k:${k}" fill="${INK.gilt}" opacity="${a}"/>`).join('');
  return `<svg class="case-light" aria-hidden="true"><defs>${masks}</defs>${pools}${strokes}</svg>`;
}
