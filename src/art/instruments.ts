import type { InstrumentId } from '../game/types';
import { LOOK_NEW } from '../look';
import { deviceArt, hasDevice } from './devices';
import { ENAMEL, INK } from './palette';
import { hash, hatch, nextId, polygon, rand, roughCircle, roughLine, roughPoly, type Pt, type Rand } from './rough';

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

const gold = ENAMEL.gold;
const light = ENAMEL.light;
const dark = INK.lacquer;

/** A raised stone with a small facet catching the light. */
function jewel(x: number, y: number, radius: number, color: string): string {
  return `<g transform="translate(${x} ${y})">
    <circle r="${radius}" fill="${color}" stroke="${dark}" stroke-width="1.6"/>
    <circle cx="${-radius * .3}" cy="${-radius * .35}" r="${radius * .32}" fill="${light}" opacity=".9"/>
  </g>`;
}

function astrolabe(k: Kit): string {
  const rim = roughCircle(50, 56, 40, k.r, .35, 48);
  const ticks = Array.from({ length: 36 }, (_, i) =>
    `<path transform="rotate(${10 * i} 50 56)" d="M50 17v${i % 4 ? 3 : 6}" stroke="${dark}" stroke-width="${i % 4 ? .8 : 2}"/>`
  ).join('');
  const stars = polygon(50, 56, 27, 9).map(({ x, y }, i) =>
    `<path transform="translate(${x} ${y}) scale(${i % 3 ? .58 : 1})" d="M0-5L1-1L4 0L1 1L0 5L-1 1L-4 0L-1-1Z" fill="${light}"/>`
  ).join('');
  return `
    <circle cx="50" cy="10" r="7" fill="none" stroke="${dark}" stroke-width="7"/>
    <circle cx="50" cy="10" r="7" fill="none" stroke="${gold}" stroke-width="4"/>
    ${k.part('M35 22L42 12H58L65 22Z', INK.brass)}
    ${k.part(rim, gold)}
    <circle cx="50" cy="56" r="36" fill="none" stroke="#b77428" stroke-width="4"/>
    ${ticks}
    <circle cx="50" cy="56" r="32" fill="#122552" stroke="${dark}" stroke-width="2"/>
    <g class="rete">
      ${stars}
      <g fill="none" stroke="#77baf1" stroke-width="1.3">
        <circle cx="50" cy="56" r="20"/>
        <ellipse cx="50" cy="56" rx="11" ry="31" transform="rotate(35 50 56)"/>
        <ellipse cx="50" cy="56" rx="11" ry="31" transform="rotate(-35 50 56)"/>
      </g>
      <path d="M50 34L55 51L72 56L55 61L50 78L45 61L28 56L45 51Z" fill="${gold}" stroke="${dark}"/>
      <path d="M50 34V56L45 51ZM50 78V56L55 61Z" fill="${light}"/>
    </g>
    <g class="alidade">
      ${k.part('M12 56L25 51V54H75V51L88 56L75 61V58H25V61Z', light)}
      ${jewel(50, 56, 6, '#339cde')}
    </g>`;
}

function carillon(k: Kit): string {
  const bell = (x: number, y: number, size: number, index: number) => `
    <g transform="translate(${x} ${y}) scale(${size})">
      <g class="bell b${index}" style="transform-origin:0 0">
        <path d="M0 0V10" stroke="${gold}" stroke-width="4"/>
        ${jewel(0, 42, 5, '#e55332')}
        ${k.part('M-18 40C-8 28-18 9 0 7C18 9 8 28 18 40Z', '#e89b30')}
        <path d="M0 8Q10 12 8 25L12 38H5L3 22Z" fill="#9d421d"/>
        <path d="M-8 33Q-10 13-3 12L-4 33Z" fill="${light}"/>
        <path d="M-11 21H11L12 28H-12Z" fill="${INK.oxblood}" stroke="${dark}"/>
        ${jewel(0, 24.5, 4, gold)}
        ${k.part('M-18 37H18L20 42H-20Z', gold)}
      </g>
    </g>`;
  return `
    ${k.part('M10 26H17V88H10ZM83 26H90V88H83Z', '#a83b28')}
    ${k.part('M4 88H96V95H4Z', '#83211e')}
    ${k.line(6, 89, 94, 89, 2.6, gold)}
    ${k.part('M3 23Q26 25 50 5Q74 25 97 23L90 33H10Z', '#ce412a')}
    <path d="M4 23Q26 25 50 5Q74 25 96 23M12 32H88" stroke="${gold}" stroke-width="3" fill="none"/>
    ${jewel(50, 18, 6, gold)}
    ${bell(21, 33, .62, 1)}${bell(79, 33, .62, 3)}${bell(50, 33, 1.08, 2)}
    <path d="M12 72L18 78L24 72M76 72L82 78L88 72" stroke="${gold}" stroke-width="3" fill="none"/>`;
}

function balance(k: Kit): string {
  const jade = '#36b594';
  const pan = (x: number, color: string) => `
    <g transform="translate(${x} 32)">
      <path d="M-14 30L0 0L14 30" fill="none" stroke="${dark}" stroke-width="4"/>
      <path d="M-14 30L0 0L14 30" fill="none" stroke="${light}" stroke-width="2"/>
      ${jewel(0, 24, 7, color)}
      ${k.part('M-15 30Q0 54 15 30Z', jade)}
      ${k.line(-15, 30, 15, 30, 3, gold)}
      ${jewel(0, 42, 2.8, gold)}
    </g>`;
  return `
    ${k.part('M44 24L50 3L56 24L54 71L65 85H35L46 71Z', '#207261')}
    <path d="M50 6V76L44 84" fill="none" stroke="${light}" stroke-width="2"/>
    ${k.part('M30 82H70L79 92H21Z', jade)}
    ${k.line(24, 91, 76, 91, 3, gold)}
    <g class="beam" style="transform-origin:50px 34.6px">
      ${pan(18, '#ee5644')}${pan(82, '#53d087')}
      ${k.part('M7 19Q20 35 50 26Q80 35 93 19L88 32Q72 43 50 39Q28 43 12 32Z', jade)}
      <path d="M9 22Q24 37 50 28Q76 37 91 22" stroke="${light}" stroke-width="2" fill="none"/>
      ${jewel(18, 31, 4, gold)}${jewel(82, 31, 4, gold)}
    </g>
    ${jewel(50, 34, 11, gold)}${jewel(50, 34, 7.5, '#357ad6')}`;
}

function automaton(k: Kit): string {
  const copper = '#e16b36';
  const gear = roughPoly(polygon(50, 73, 16, 40).map(({ x, y }, i) =>
    i % 4 < 2 ? { x, y } : { x: 50 + (x - 50) * .78, y: 73 + (y - 73) * .78 }), k.r, .1);
  return `
    <g class="wind-key" style="transform-origin:50px 12px">
      <path d="M50 12C34-7 26 24 50 12C74 24 66-7 50 12Z" fill="none" stroke="${gold}" stroke-width="5"/>
    </g>
    ${k.line(50, 12, 50, 23, 4, gold)}
    ${k.part('M24 28H12V43H24ZM76 28H88V43H76Z', gold)}
    ${k.part('M18 30L27 20H73L82 30V48L73 55H27L18 48Z', copper)}
    ${k.part('M24 31L30 26H70L76 31V44H24Z', '#372221')}
    ${jewel(37, 35, 7.5, '#80fff4')}${jewel(63, 35, 7.5, '#80fff4')}
    ${k.line(39, 49, 61, 49, 3, dark)}
    ${k.part('M22 56H78L72 89H28Z', copper)}
    ${k.part('M10 62L21 58L23 79L8 84ZM90 62L79 58L77 79L92 84Z', INK.brass)}
    ${k.part('M25 88H43V95H22ZM57 88H75L78 95H57Z', INK.brass)}
    <circle cx="50" cy="73" r="18" fill="${dark}"/>
    <g class="gear heart" style="transform-origin:50px 73px">
      ${k.part(gear, gold)}
      ${jewel(50, 73, 7, copper)}
      ${k.line(46, 73, 54, 73, 2, dark)}
    </g>`;
}

function prism(k: Kit): string {
  const ray = (index: number, y: number, color: string) => `
    <path class="ray r${index}" d="M57 46L98 ${y}V${y + 11}L57 53Z" fill="${color}" stroke="${dark}" stroke-width="1.3"/>`;
  return `
    ${k.part('M35 69H57L60 86H32Z', INK.brass)}
    ${k.part('M21 84H71L78 92H14Z', '#67518b')}
    ${k.line(19, 89, 72, 89, 2, light)}
    ${k.line(2, 50, 33, 50, 7, dark)}
    ${k.line(2, 50, 33, 50, 4.5, light)}
    ${ray(1, 12, '#ff6356')}${ray(2, 42, '#63baff')}${ray(3, 72, '#57e1a1')}
    ${k.part('M10 76L44 8L80 76Z', '#9063be')}
    <path d="M44 8L50 55L10 76Z" fill="#8fe0ee"/>
    <path d="M10 76L50 55L80 76Z" fill="#5554a5"/>
    <path d="M44 8L50 55L80 76L44 8L10 76L50 55" fill="none" stroke="#fff8ed" stroke-width="2.2"/>
    <path d="M23 50H48L62 43M48 50L67 59" fill="none" stroke="${light}" stroke-width="3"/>
    <path d="M48 32L51 46L62 50L51 53L48 66L44 53L33 50L44 46Z" fill="white"/>
    <path d="M70 5L72 12L79 14L72 16L70 23L68 16L61 14L68 12Z" fill="${light}"/>`;
}

function reckoner(k: Kit): string {
  const frame = roughPoly(pts(7, 18, 93, 18, 93, 88, 7, 88), k.r, .3);
  const rows = ['#ffac89', '#ffe595', '#e797bb', '#fff2cd'].map((color, row) => {
    const y = 32 + 14 * row;
    const bead = (x: number, i: number) => `
      <g class="bead${i < 0 ? ' rest' : ''}" style="--row:${row}">
        <rect x="${x - 5}" y="${y - 6}" width="10" height="12" rx="4" fill="${color}" stroke="${dark}" stroke-width="1.2"/>
        ${k.line(x - 2, y - 3, x - 2, y + 1, 2, '#fff9de')}
      </g>`;
    const count = [2, 4, 1, 3][row];
    return k.line(14, y, 86, y, 2, gold) + Array.from({ length: 5 }, (_, i) =>
      i < count ? bead(21 + i * 10, i) : bead(79 - (4 - i) * 10, -1)).join('');
  }).join('');
  return `
    ${k.part('M10 85H24V94H10ZM76 85H90V94H76Z', INK.brass)}
    ${k.part('M21 19L33 12H40L50 3L60 12H67L79 19Z', gold)}
    ${k.part(frame, '#91415c')}
    ${k.shade(frame, 35, 3)}
    <path d="M14 25H86V81H14Z" fill="#321d36" stroke="${gold}" stroke-width="2"/>
    ${k.line(5, 18, 95, 18, 4, gold)}${k.line(5, 88, 95, 88, 4, gold)}
    ${jewel(50, 13, 5, '#ba305c')}
    ${rows}`;
}

function scribe(k: Kit): string {
  const well = (x: number, ink: string) => k.part(`M${x - 6} 9H${x + 6}L${x + 7} 18Q${x} 27 ${x - 7} 18Z`, ink)
    + k.part(`M${x - 5} 5H${x + 5}V9H${x - 5}Z`, gold);
  return `
    ${k.part('M20 38H80L90 84H10Z', INK.umber)}
    ${k.part('M6 84H94V93H6Z', INK.umber)}
    ${k.part('M32 34H68L73 88H27Z', INK.bone)}
    ${k.line(38, 46, 60, 46)}${k.line(48, 56, 64, 56)}${k.line(36, 68, 54, 68)}${k.line(52, 78, 66, 78)}
    ${jewel(40, 56, 4, INK.oxblood)}${jewel(60, 67, 4, INK.lapis)}${jewel(42, 78, 4, INK.verdigris)}
    ${k.part('M22 27H78V37H22Z', gold)}
    ${well(34, INK.oxblood)}${well(50, INK.lapis)}${well(66, INK.verdigris)}
    <g class="quill" style="transform-origin:82px 46px">
      ${k.part('M52 72L62 56Q70 38 92 25Q90 42 80 50Q74 56 65 59Z', INK.bone)}
      ${k.line(53, 71, 86, 31)}
      ${jewel(82, 46, 4, gold)}
    </g>`;
}

const DRAW: Record<InstrumentId, (k: Kit) => string> = { astrolabe, carillon, balance, automaton, prism, reckoner, scribe };

export function instrumentArt(id: InstrumentId, seed = 0, className = 'instrument-art'): string {
  if (LOOK_NEW && hasDevice(id)) return deviceArt(id, className);
  return `<svg class="${className} inst-${id}" viewBox="0 0 100 100" aria-hidden="true" stroke-linejoin="round">${DRAW[id](kit(hash(`inst${id}`) + seed))}</svg>`;
}
