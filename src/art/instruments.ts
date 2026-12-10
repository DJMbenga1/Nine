import type { InstrumentId } from '../game/types';
import { INK } from './palette';
import { hash, hatch, nextId, polygon, rand, roughArc, roughCircle, roughLine, roughPoly, type Pt, type Rand } from './rough';

/**
 * The instruments. Each run carries one, bolted to the case beside the dial.
 * They are drawn like the rest of the machine: cut brass with a printed
 * shadow, shaded by hatching, a thin gilt edge where the lamp lands.
 *
 * Every instrument has one part that moves when it does its work, named by
 * class so the stylesheet can wake it: the astrolabe's rule turns, the
 * carillon's bells swing, the balance tips, the automaton's gears run, the
 * prism throws its colours, the reckoner's beads slide.
 */

interface Kit {
  r: Rand;
  /** A brass part with its shadow. */
  part(d: string, fill?: string, extra?: string): string;
  /** Hatching laid over a part, clipped to it. */
  shade(d: string, angle?: number, gap?: number): string;
  line(x1: number, y1: number, x2: number, y2: number, width?: number, color?: string, amp?: number): string;
}

function kit(seed: number): Kit {
  const r = rand(seed);
  return {
    r,
    part(d, fill = INK.brass, extra = '') {
      return `<path d="${d}" transform="translate(1.6 2.6)" fill="${INK.lacquer}" opacity="0.5"/><path d="${d}" fill="${fill}" stroke="${INK.lacquer}" stroke-width="1.1" stroke-linejoin="round" ${extra}/>`;
    },
    shade(d, angle = 40, gap = 2.2) {
      const id = nextId('ih');
      return `<clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})"><path d="${hatch(0, 0, 100, 100, angle, gap, r, 0.3)}" fill="none" stroke="${INK.lacquer}" stroke-width="0.55" opacity="0.45"/></g>`;
    },
    line(x1, y1, x2, y2, width = 1.1, color = INK.lacquer, amp = 0.25) {
      return `<path d="${roughLine(x1, y1, x2, y2, r, amp)}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round"/>`;
    },
  };
}

const pts = (...xy: number[]): Pt[] => {
  const out: Pt[] = [];
  for (let i = 0; i + 1 < xy.length; i += 2) out.push({ x: xy[i], y: xy[i + 1] });
  return out;
};

function astrolabe(k: Kit): string {
  const { r } = k;
  const shackle = roughCircle(50, 9.5, 5, r, 0.2, 14);
  const throne = roughPoly(pts(41, 13, 59, 13, 56, 21, 44, 21), r, 0.3);
  const mater = roughCircle(50, 56, 38, r, 0.4, 40);
  const plate = roughCircle(50, 56, 30.5, r, 0.35, 36);
  let ticks = '';
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    const inner = i % 6 === 0 ? 31.5 : 33.5;
    ticks += roughLine(50 + Math.cos(a) * inner, 56 + Math.sin(a) * inner, 50 + Math.cos(a) * 36.6, 56 + Math.sin(a) * 36.6, r, 0.04, 1);
  }
  let tympan = '';
  for (const [rr, cy] of [[10, 52], [16, 50], [22, 48], [28, 46]]) tympan += roughArc(50, cy + 8, rr, 200, 340, r, 0.2);
  tympan += roughLine(20, 56, 80, 56, r, 0.15) + roughLine(50, 26, 50, 86, r, 0.15);
  const ring = roughCircle(50, 52, 17, r, 0.25, 30);
  const inner = roughCircle(50, 52, 14.4, r, 0.25, 28);
  const stars = [-60, 10, 70, 150, 215].map((deg, i) => {
    const a = (deg * Math.PI) / 180;
    const base = 16 + (i % 2) * 2;
    const tip = 27 + (i % 3) * 2;
    const w = 0.12;
    return roughPoly([
      { x: 50 + Math.cos(a - w) * base, y: 52 + Math.sin(a - w) * base },
      { x: 50 + Math.cos(a) * tip, y: 52 + Math.sin(a) * tip },
      { x: 50 + Math.cos(a + w) * base, y: 52 + Math.sin(a + w) * base },
    ], r, 0.15);
  }).join('');
  const rule = roughPoly(pts(12, 54.6, 46, 53.6, 54, 53.6, 88, 54.6, 88, 57.4, 54, 58.4, 46, 58.4, 12, 57.4), r, 0.2);
  const sight = roughPoly(pts(22, 50, 26, 50, 26, 54, 22, 54), r, 0.1) + roughPoly(pts(74, 58, 78, 58, 78, 62, 74, 62), r, 0.1);
  return `
    <path d="${shackle}" fill="none" stroke="${INK.lacquer}" stroke-width="4.4"/>
    <path d="${shackle}" fill="none" stroke="${INK.brass}" stroke-width="2.6"/>
    ${k.part(throne)}
    ${k.part(mater)}
    ${k.shade(mater, 35, 2.6)}
    <path d="${roughArc(50, 56, 35.4, 200, 250, r, 0.2)}" fill="none" stroke="${INK.gilt}" stroke-width="1.6" stroke-linecap="round"/>
    <path d="${ticks}" stroke="${INK.lacquer}" stroke-width="0.6" fill="none"/>
    <path d="${plate}" fill="${INK.umber}" stroke="${INK.lacquer}" stroke-width="1"/>
    <path d="${tympan}" fill="none" stroke="${INK.vellum}" stroke-width="0.5" opacity="0.55"/>
    <g class="rete">
      <path d="${stars}" fill="${INK.gilt}" stroke="${INK.lacquer}" stroke-width="0.7"/>
      <path d="${ring}${inner}" fill="${INK.gilt}" fill-rule="evenodd" stroke="${INK.lacquer}" stroke-width="0.7"/>
    </g>
    <g class="alidade">
      <path d="${rule}" transform="translate(1 2)" fill="${INK.lacquer}" opacity="0.45"/>
      <path d="${rule}" fill="${INK.brass}" stroke="${INK.lacquer}" stroke-width="0.9"/>
      <path d="${sight}" fill="${INK.umber}" stroke="${INK.lacquer}" stroke-width="0.6"/>
    </g>
    <path d="${roughCircle(50, 56, 3, r, 0.1, 10)}" fill="${INK.gilt}" stroke="${INK.lacquer}" stroke-width="0.9"/>`;
}

function carillon(k: Kit): string {
  const { r } = k;
  const beam = roughPoly(pts(10, 20, 90, 20, 90, 26, 10, 26), r, 0.3);
  const crest = roughPoly(pts(34, 20, 38, 14, 46, 14, 50, 8, 54, 14, 62, 14, 66, 20), r, 0.3);
  const postL = roughPoly(pts(14, 26, 20, 26, 20, 86, 14, 86), r, 0.3);
  const postR = roughPoly(pts(80, 26, 86, 26, 86, 86, 80, 86), r, 0.3);
  const plinth = roughPoly(pts(6, 86, 94, 86, 94, 93, 6, 93), r, 0.3);
  const bell = (cx: number, top: number, w: number, h: number, cls: string, delay: string) => {
    const half = w / 2;
    const body = roughPoly(pts(
      cx - half * 0.35, top + 4,
      cx + half * 0.35, top + 4,
      cx + half * 0.55, top + h * 0.45,
      cx + half * 0.78, top + h * 0.8,
      cx + half, top + h,
      cx - half, top + h,
      cx - half * 0.78, top + h * 0.8,
      cx - half * 0.55, top + h * 0.45,
    ), r, 0.25);
    const crown = roughPoly(pts(cx - 2.6, top, cx + 2.6, top, cx + 2.6, top + 4, cx - 2.6, top + 4), r, 0.15);
    const lip = roughLine(cx - half + 1, top + h - 2.6, cx + half - 1, top + h - 2.6, r, 0.15);
    const clapper = roughCircle(cx, top + h + 3.2, 2.4, r, 0.1, 10);
    return `<g class="bell ${cls}" style="transform-origin:${cx}px ${top - 3}px;animation-delay:${delay}">
      ${k.line(cx, top - 3, cx, top, 1.4)}
      ${k.part(crown)}
      ${k.part(body)}
      ${k.shade(body, -50, 2)}
      <path d="${lip}" stroke="${INK.lacquer}" stroke-width="0.8" fill="none"/>
      <path d="${roughArc(cx - half * 0.2, top + h * 0.55, half * 0.55, 190, 250, r, 0.2)}" stroke="${INK.gilt}" stroke-width="1.3" fill="none" stroke-linecap="round"/>
      ${k.line(cx, top + h - 2, cx, top + h + 1.2, 1.1)}
      <path d="${clapper}" fill="${INK.umber}" stroke="${INK.lacquer}" stroke-width="0.8"/>
    </g>`;
  };
  return `
    ${k.part(postL, INK.umber)}${k.part(postR, INK.umber)}
    ${k.part(plinth, INK.umber)}
    ${k.part(crest)}
    ${k.part(beam)}
    <path d="${roughLine(12, 21.6, 88, 21.6, r, 0.15)}" stroke="${INK.gilt}" stroke-width="1" fill="none"/>
    ${bell(30, 30, 20, 22, 'b1', '0s')}
    ${bell(50, 30, 26, 30, 'b2', '0.12s')}
    ${bell(70, 30, 17, 18, 'b3', '0.24s')}`;
}

function balance(k: Kit): string {
  const { r } = k;
  const pillar = roughPoly(pts(47, 30, 53, 30, 54, 82, 46, 82), r, 0.25);
  const step1 = roughPoly(pts(36, 82, 64, 82, 64, 87, 36, 87), r, 0.25);
  const step2 = roughPoly(pts(26, 87, 74, 87, 74, 93, 26, 93), r, 0.25);
  const finial = roughPoly(pts(50, 18, 55, 24, 50, 30, 45, 24), r, 0.15);
  const beam = roughPoly(pts(10, 33, 46, 32, 50, 30.6, 54, 32, 90, 33, 90, 36.4, 54, 37, 50, 38.6, 46, 37, 10, 36.4), r, 0.2);
  const pan = (cx: number, y: number, ink: string, hang: number) => {
    const bowl = roughPoly(pts(cx - 11, y, cx + 11, y, cx + 7, y + 5, cx - 7, y + 5), r, 0.2);
    const weight = roughCircle(cx, y - 3, 3.6, r, 0.12, 10);
    return `${k.line(cx, hang, cx - 9, y, 0.7)}${k.line(cx, hang, cx + 9, y, 0.7)}
      <path d="${weight}" fill="${ink}" stroke="${INK.lacquer}" stroke-width="0.8"/>
      <path d="${roughArc(cx - 0.8, y - 3.8, 2.2, 200, 260, r, 0.05)}" stroke="${INK.bone}" stroke-width="0.8" fill="none" opacity="0.6"/>
      ${k.part(bowl)}`;
  };
  return `
    ${k.part(step2, INK.umber)}${k.part(step1)}
    ${k.part(pillar)}
    ${k.shade(pillar, 60, 1.8)}
    ${pan(50, 66, INK.lapis, 44)}
    <g class="beam" style="transform-origin:50px 34.6px">
      ${k.part(beam)}
      <path d="${roughLine(13, 33.4, 46, 32.8, r, 0.12)}" stroke="${INK.gilt}" stroke-width="0.9" fill="none" stroke-linecap="round"/>
      ${pan(16, 56, INK.oxblood, 35)}
      ${pan(84, 56, INK.verdigris, 35)}
      ${k.line(50, 37, 50, 44, 0.9)}
    </g>
    ${k.part(finial, INK.gilt)}
    <path d="${roughCircle(50, 34.6, 1.8, r, 0.08, 8)}" fill="${INK.gilt}" stroke="${INK.lacquer}" stroke-width="0.7"/>`;
}

function automaton(k: Kit): string {
  const { r } = k;
  const head = roughPoly(pts(28, 24, 36, 24, 36, 18, 64, 18, 64, 24, 72, 24, 72, 58, 28, 58), r, 0.3);
  const brow = roughLine(32, 30, 68, 30, r, 0.2);
  const neck = roughPoly(pts(42, 58, 58, 58, 58, 64, 42, 64), r, 0.2);
  const chest = roughPoly(pts(20, 64, 80, 64, 76, 94, 24, 94), r, 0.3);
  const grille = [46, 49.5, 53].map((y) => roughLine(39, y, 61, y, r, 0.15)).join('');
  const gear = (cx: number, cy: number, rad: number, teeth: number, cls: string) => {
    const outline: Pt[] = [];
    for (let i = 0; i < teeth * 2; i++) {
      const a = (i / (teeth * 2)) * Math.PI * 2;
      const rr = i % 2 === 0 ? rad : rad * 0.8;
      outline.push({ x: cx + Math.cos(a) * rr, y: cy + Math.sin(a) * rr });
      const a2 = ((i + 0.5) / (teeth * 2)) * Math.PI * 2;
      outline.push({ x: cx + Math.cos(a2) * rr, y: cy + Math.sin(a2) * rr });
    }
    const hub = roughCircle(cx, cy, rad * 0.32, r, 0.1, 10);
    return `<g class="gear ${cls}" style="transform-origin:${cx}px ${cy}px">
      ${k.part(roughPoly(outline, r, 0.1), INK.gilt)}
      <path d="${hub}" fill="${INK.lacquer}"/>
      ${k.line(cx - rad * 0.6, cy, cx + rad * 0.6, cy, 0.8)}
    </g>`;
  };
  const key = roughPoly(pts(74, 38, 80, 38, 80, 34, 88, 30, 90, 36, 88, 42, 80, 38.6), r, 0.2);
  return `
    ${k.part(chest, INK.umber)}
    ${k.shade(chest, 30, 2.4)}
    ${k.part(neck)}
    ${k.part(head)}
    ${k.shade(head, 45, 2.6)}
    <path d="${brow}" stroke="${INK.lacquer}" stroke-width="1" fill="none"/>
    <path d="${roughArc(50, 40, 20, 200, 240, r, 0.2)}" stroke="${INK.gilt}" stroke-width="1.4" fill="none" stroke-linecap="round"/>
    ${gear(41, 38, 6.2, 8, 'eye left')}
    ${gear(59, 38, 6.2, 8, 'eye right')}
    <path d="${grille}" stroke="${INK.lacquer}" stroke-width="1.3" fill="none"/>
    ${gear(50, 79, 10, 10, 'heart')}
    <g class="key" style="transform-origin:76px 38px">${k.part(key)}</g>`;
}

function prism(k: Kit): string {
  const { r } = k;
  const plinth = roughPoly(pts(22, 84, 78, 84, 82, 93, 18, 93), r, 0.3);
  const post = roughPoly(pts(46, 72, 54, 72, 55, 84, 45, 84), r, 0.2);
  const front = roughPoly(pts(46, 20, 72, 70, 20, 70), r, 0.25);
  const side = roughPoly(pts(46, 20, 56, 15, 82, 65, 72, 70), r, 0.25);
  const beam = roughPoly(pts(2, 46, 34, 43, 34, 46.5, 2, 49.5), r, 0.15);
  const ray = (cls: string, ink: string, y0: number, y1: number, y2: number) =>
    `<path class="ray ${cls}" d="${roughPoly(pts(62, y0, 98, y1, 98, y2, 62, y0 + 2.4), r, 0.15)}" fill="${ink}" stroke="${INK.lacquer}" stroke-width="0.6"/>`;
  return `
    ${k.part(plinth, INK.umber)}
    ${k.part(post)}
    <path d="${beam}" fill="${INK.bone}" stroke="${INK.lacquer}" stroke-width="0.6" opacity="0.9"/>
    ${ray('r1', INK.oxblood, 44, 30, 37)}
    ${ray('r2', INK.lapis, 47, 46, 53)}
    ${ray('r3', INK.verdigris, 50, 62, 69)}
    ${k.part(side, INK.umber)}
    ${k.shade(side, -30, 1.8)}
    ${k.part(front, INK.vellum)}
    ${k.shade(front, 70, 3.6)}
    <path d="${roughLine(44.5, 26, 27, 64, r, 0.2)}" stroke="${INK.bone}" stroke-width="1.8" fill="none" stroke-linecap="round" opacity="0.85"/>
    <path d="${roughPoly(pts(43, 72, 57, 72, 57, 75, 43, 75), r, 0.1)}" fill="${INK.gilt}" stroke="${INK.lacquer}" stroke-width="0.7"/>`;
}

function reckoner(k: Kit): string {
  const { r } = k;
  const frame = roughPoly(pts(10, 20, 90, 20, 90, 86, 10, 86), r, 0.35);
  const well = roughPoly(pts(16, 26, 84, 26, 84, 80, 16, 80), r, 0.3);
  const plate = roughPoly(pts(34, 8, 66, 8, 70, 20, 30, 20), r, 0.25);
  const feet = roughPoly(pts(12, 86, 20, 86, 18, 93, 14, 93), r, 0.15) + roughPoly(pts(80, 86, 88, 86, 86, 93, 82, 93), r, 0.15);
  const rows = [34, 46, 58, 70];
  const rods = rows.map((y) => roughLine(16, y, 84, y, r, 0.12)).join('');
  const beads = rows.map((y, row) => {
    const counts = [3, 2, 4, 1][row];
    let out = '';
    for (let i = 0; i < counts; i++) {
      const x = 24 + i * 9.4;
      const bead = roughPoly(polygon(x, y, 4.6, 6, 0), r, 0.12);
      out += `<g class="bead" style="--row:${row};--i:${i}">${k.part(bead, row === 1 ? INK.oxblood : INK.gilt)}</g>`;
    }
    const tail = roughPoly(polygon(76, y, 4.6, 6, 0), r, 0.12);
    return out + `<g class="bead rest">${k.part(tail, INK.brass)}</g>`;
  }).join('');
  return `
    ${k.part(feet, INK.umber)}
    ${k.part(frame)}
    <path d="${well}" fill="${INK.umber}" stroke="${INK.lacquer}" stroke-width="1"/>
    ${k.shade(well, 50, 2.8)}
    ${k.part(plate, INK.gilt)}
    <path d="${roughLine(42, 14, 58, 14, r, 0.2)}" stroke="${INK.lacquer}" stroke-width="1.4" fill="none"/>
    <path d="${rods}" stroke="${INK.vellum}" stroke-width="1" fill="none"/>
    ${k.line(56, 26, 56, 80, 1.4, INK.brass)}
    ${beads}
    <path d="${roughLine(12, 22.4, 60, 22.4, r, 0.2)}" stroke="${INK.gilt}" stroke-width="1" fill="none"/>`;
}

const DRAW: Record<InstrumentId, (k: Kit) => string> = { astrolabe, carillon, balance, automaton, prism, reckoner };

export function instrumentArt(id: InstrumentId, seed = 0, className = 'instrument-art'): string {
  return `<svg class="${className} inst-${id}" viewBox="0 0 100 100" aria-hidden="true">${DRAW[id](kit(hash(`inst${id}`) + seed))}</svg>`;
}
