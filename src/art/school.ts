import { ENGRAVED } from '../edition';
import { CLASSIC } from '../game/board';
import { FIRES } from '../game/fires';
import { M, cutout, numeral, rectPath, seed, shadeIn } from './bellwork';
import { trader } from './den';
import { egKeeper } from './engraved/plates/workshop';
import { lines, n2, poly, pt, toneLines } from './ink';
import { INK } from './palette';
import { rand, type Rand } from './rough';
import { starPath } from './skywork';

/**
 * The pictures of The Last School: the clay tablet from the bottom of the drawer, the schoolroom behind
 * its door, and the study in the morning.
 */

const CLAY = { face: '#b98a62', edge: '#8a6040', cut: '#3a2417', pale: '#d9b48c', ash: '#efe9da', brass: '#d3a94f' };
const square = (r: number) => `M${-r} ${-r}H${r}V${r}H${-r}Z`;

interface TabletLook {
  /** Pins still holding it. */
  pins?: number;
  sight?: boolean;
  back?: boolean;
  quarters?: number;
  label: string;
  /** What lies under it, drawn round 0 0 and a hundred units to its edge. */
  under?: string;
}

/** The tablet. By ash sight the tenth square is the frame of a door, on the side where no star is. */
export function tabletArt({ pins = 0, sight = false, back = false, quarters = 0, label, under = '' }: TabletLook): string {
  const r = rand(91);
  const nicks = Array.from({ length: 26 }, () => { const x = (r() - 0.5) * 196; const y = (r() - 0.5) * 196; return `M${n2(x)} ${n2(y)}l${n2((r() - 0.5) * 9)} ${n2((r() - 0.5) * 6)}`; }).join('');
  const slab = 'M-104 -99L-60 -105L20 -102L99 -106L105 -40L102 30L106 98L40 104L-30 101L-101 105L-105 30L-101 -40Z';
  const star = (x: number, y: number) => `<path d="${starPath(5, 7, x, y)}" fill="${CLAY.ash}"/>`;
  const squares = `<path d="${square(78)}${square(52)}${square(26)}M0 -78V-26M78 0H26M0 78V26M-78 0H-26" fill="none" stroke="${CLAY.cut}" stroke-width="3.4" stroke-linejoin="round"/>
    <path d="${square(78)}${square(52)}${square(26)}" transform="translate(1.6 1.8)" fill="none" stroke="${CLAY.pale}" stroke-width="1" opacity=".8"/>
    <path d="${square(92)}" fill="none" stroke="${CLAY.cut}" stroke-width="1.4" stroke-dasharray="7 4"/>`;
  const door = `<g stroke="${CLAY.ash}" fill="none" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
    <path d="M-92 -24H-46V24H-92Z"/><path d="M-87 -19H-51V-3H-87ZM-87 3H-51V19H-87Z" stroke-width="1.4"/>
    <path d="M-59 -9V-5M-64 4C-61 1 -63 -4 -59 -5C-55 -4 -57 1 -54 4ZM-60 6.500h2" stroke-width="2" fill="${CLAY.edge}"/></g>
    ${[[0, -78], [0, -52], [0, -26], [78, 0], [52, 0], [26, 0], [0, 78], [0, 52], [0, 26]].map(([x, y]) => star(x, y)).join('')}`;
  const behind = `<g fill="none" stroke="${CLAY.cut}" stroke-width="2"><path d="${square(60)}M-60 -60H60"/></g>
    ${[-60, 0, 60].map((x) => `<circle cx="${x}" cy="-60" r="11" fill="#33689c" stroke="${CLAY.cut}" stroke-width="2.4"/>`).join('')}
    <path d="M0 -44V-8M-6 -15L0 -7L6 -15" fill="none" stroke="${CLAY.cut}" stroke-width="1.6" stroke-dasharray="4 3"/>`;
  const places = [[-92, -92], [0, -99], [92, -92], [92, 92], [0, 99], [-92, 92]];
  const held = places.map(([x, y], i) => (i < 6 - pins ? `<circle cx="${x}" cy="${y}" r="4" fill="${CLAY.cut}"/>`
    : `<circle cx="${x}" cy="${y}" r="7" fill="${CLAY.brass}" stroke="${CLAY.cut}" stroke-width="1.8"/><path d="M${x - 4} ${y + 2}L${x + 4} ${y - 2}" stroke="${CLAY.cut}" stroke-width="1.6"/>`)).join('');
  return `<svg class="tablet-art" data-engraved="true" viewBox="-128 -128 256 256" role="img" aria-label="${label}">
    ${under ? `<g>${under}</g>` : ''}<g transform="rotate(${quarters * 90})"${under ? ' opacity=".84"' : ''}>
    <path d="${slab}" transform="translate(4 6)" fill="${CLAY.edge}" stroke="${CLAY.cut}" stroke-width="2.4"/>
    <path d="${slab}" fill="${CLAY.face}" stroke="${CLAY.cut}" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="${nicks}" stroke="${CLAY.edge}" stroke-width="1.6" stroke-linecap="round"/>
    ${back ? behind : squares}${!back && sight ? door : ''}${back ? '' : held}</g></svg>`;
}

/** Things under the tablet, seen from above and drawn to its size. */
export function underSheet(ink: string): string {
  return `<rect x="-118" y="-118" width="236" height="236" fill="#e9dcb8" stroke="#8a7350" stroke-width="1.4"/>${ink}`;
}

/* ───────────── the schoolroom ───────────── */

const W = 1600;
const H = 900;
export interface Desk { x: number; y: number; s: number }
/** Nine desks, three and three and three. The last one is his. */
export const DESKS: readonly Desk[] = [
  { x: 560, y: 508, s: 0.72 }, { x: 800, y: 508, s: 0.72 }, { x: 1040, y: 508, s: 0.72 },
  { x: 500, y: 622, s: 0.92 }, { x: 800, y: 622, s: 0.92 }, { x: 1100, y: 622, s: 0.92 },
  { x: 430, y: 772, s: 1.16 }, { x: 800, y: 772, s: 1.16 }, { x: 1170, y: 772, s: 1.16 },
];
const glass = { x: 1086, y: 146, w: 210, h: 236 };

function room(r: Rand, lit: number, day: boolean): string {
  const floor = 470;
  const base = ENGRAVED ? M.paper : day ? '#6f5a3c' : ['#2a2119', '#33271b', '#3d2d1c', '#48351f'][Math.min(3, Math.floor(lit / 3))];
  const dark = day ? 0.1 : Math.max(0.16, 0.66 - lit * 0.055);
  let laths = '';
  for (let x = 24; x < W; x += 64) laths += `M${n2(x + r() * 5)} 330V${floor}`;
  let planks = '';
  for (let i = -9; i <= 9; i++) planks += `M${800 + i * 74} ${floor}L${800 + i * 210} ${H}`;
  const dusk = (x: number, y: number) => dark * (0.35 + 0.65 * Math.min(1, Math.hypot((x - 800) / 860, (y - 330) / 420)));
  return `<rect width="${W}" height="${H}" fill="${base}"/>
    <rect y="330" width="${W}" height="${floor - 330}" fill="${ENGRAVED ? M.board : INK.umber}" opacity="${ENGRAVED ? 0.7 : 0.55}"/>
    <g color="${M.line}">${toneLines([0, 0, W, floor], 90, 7, dusk, { r, max: 2.4, step: 14 })}</g>
    ${lines(laths, 1.3, M.line, ' opacity=".6"')}${lines(`M0 330H${W}M0 338H${W}`, 2, M.line)}
    <rect y="${floor}" width="${W}" height="${H - floor}" fill="${ENGRAVED ? M.board : day ? '#5b4129' : '#38271a'}"/>
    ${lines(planks, 1.4, M.line, ' opacity=".55"')}${lines(`M0 ${floor}H${W}`, 3, M.line)}
    ${[180, 560, 1040, 1420].map((x) => cutout(rectPath(x, 0, 40, 26), M.wood, 1.8)).join('')}${cutout(rectPath(-4, 22, W + 8, 22), M.wood, 2.2)}`;
}

function board(lit: number): string {
  const chalk = ENGRAVED ? M.leaf : INK.bone;
  const at = (i: number) => CLASSIC.points[i];
  // One of the nine places on the chalk board for each fire: the three middles of each square but the last.
  const spots = [1, 3, 7, 9, 11, 15, 17, 19, 23].slice(0, lit).map((i) => `<circle cx="${n2(686 + at(i).x * 2.28)}" cy="${n2(112 + at(i).y * 2.28)}" r="7" fill="${chalk}"/>`).join('');
  const grooves = CLASSIC.mills.map((mill) => `M${n2(686 + at(mill[0]).x * 2.28)} ${n2(112 + at(mill[0]).y * 2.28)}L${n2(686 + at(mill[2]).x * 2.28)} ${n2(112 + at(mill[2]).y * 2.28)}`).join('');
  return `<g class="school-board" data-act="school-fire" data-n="${Math.min(lit, 8)}"><title>The blackboard</title>${cutout(rectPath(612, 96, 376, 262), M.wood, 2.8)}<rect x="626" y="110" width="348" height="234" fill="${ENGRAVED ? M.dark : '#1c2a25'}" stroke="${M.line}" stroke-width="2"/>
    ${lines(grooves, 2.2, chalk, ' stroke-linecap="round" opacity=".85"')}${spots}
    ${cutout(rectPath(640, 356, 320, 12), M.wood, 2)}${cutout('M700 352h26v5h-26ZM742 353h16v4h-16Z', M.leaf, 1)}</g>`;
}

function schoolWindow(day: boolean): string {
  const { x, y, w, h } = glass;
  const r = rand(17);
  const stars = Array.from({ length: 22 }, () => `<circle cx="${n2(x + 10 + r() * (w - 20))}" cy="${n2(y + 8 + r() * (h - 96))}" r="${n2(0.9 + r() * 1.5)}" fill="#f6e7b2"/>`).join('');
  const sky = day ? `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#e6b98c"/><rect x="${x}" y="${y}" width="${w}" height="${h * 0.48}" fill="#a9c6d4"/><circle cx="${x + 140}" cy="${y + 164}" r="30" fill="#f8e2a0" stroke="${M.line}" stroke-width="1.4"/>`
    : `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#1b2a48"/>${stars}`;
  // The town the study looks out on, from the other side of it.
  const roofs = `M${x} ${y + h}V${y + h - 40}l24 -26l24 26h14v-46h12v38h22l30 -34l28 34h20v-26h10v26l26 -18V${y + h}Z`;
  return `<g>${cutout(rectPath(x - 14, y - 14, w + 28, h + 28), M.wood, 2.8)}${sky}<path d="${roofs}" fill="${day ? (ENGRAVED ? '#5a4a38' : '#4b3a2c') : M.dark}"/>
    ${day ? '' : `<rect x="${x + 96}" y="${y + h - 26}" width="8" height="10" fill="${M.lamp}"/>`}
    ${lines(`M${x + w / 2} ${y}v${h}M${x} ${y + h / 3}h${w}M${x} ${y + (2 * h) / 3}h${w}`, 6, M.line)}${cutout(rectPath(x - 24, y + h + 12, w + 48, 14), M.wood, 2.2)}</g>
    ${day ? `<path d="M${x} ${y}H${x + w}L${x - 60} 900H${x - 560}Z" fill="#fff0bf" opacity="${ENGRAVED ? 0.4 : 0.16}" pointer-events="none"/>` : ''}`;
}

function shelves(r: Rand): string {
  let books = '';
  const dyes = [M.red, M.blue, M.green, M.brass, M.cloth];
  for (let row = 0; row < 3; row++) {
    let x = 338;
    const base = 212 + row * 86;
    while (x < 548) {
      const w = 11 + r() * 13;
      const h = 44 + r() * 24;
      if (r() > 0.1) books += cutout(rectPath(x, base - h, w, h), dyes[Math.floor(r() * 5)], 1.2) + lines(`M${n2(x + 2)} ${n2(base - h + 9)}h${n2(w - 4)}`, 1, M.line);
      x += w + 1.5;
    }
  }
  return `<g class="school-shelf" data-act="school-archive"><title>The Archive</title>${cutout(rectPath(322, 122, 248, 282), M.wood, 2.8)}<rect x="334" y="134" width="224" height="258" fill="${M.dark}"/>${books}
    ${[212, 298, 384].map((y) => cutout(rectPath(328, y, 236, 9), M.wood, 1.6)).join('')}</g>`;
}

function door(): string {
  return `<g class="school-door" data-act="title"><title>Back to the study</title>${cutout(rectPath(76, 122, 172, 350), M.wood, 2.8)}<path d="M90 136H234V470H90Z" fill="${M.lamp}" stroke="${M.line}" stroke-width="2"/>
    ${cutout('M90 136L40 160V492L90 470Z', M.board, 2.4)}${lines('M80 160L50 176V300L80 292ZM80 318L50 328V460L80 446Z', 1.5, M.line)}
    <circle cx="54" cy="314" r="6" fill="${M.brass}" stroke="${M.line}" stroke-width="1.6"/>
    ${lines('M110 470V300H214V470M110 330H214', 1.4, M.line, ' opacity=".5"')}</g>`;
}

export function lamp(x: number, y: number, s: number, lit: boolean): string {
  return `<g transform="translate(${n2(x)} ${n2(y)}) scale(${n2(s)})">${lit ? `<circle cy="-22" r="62" fill="${M.lamp}" opacity="${ENGRAVED ? 0.42 : 0.13}"/><circle cy="-22" r="32" fill="${M.lamp}" opacity="${ENGRAVED ? 0.6 : 0.22}"/>` : ''}
    ${cutout('M-25 -10Q0 -2 28 -13Q24 2 9 3L11 8H-10L-8 3Q-22 1 -25 -10Z', ENGRAVED ? '#c59b72' : '#9a6b46', 2)}${lines('M-18 -4l5 5m1 -5l5 5m1 -5l5 5m1 -5l5 5', 1, M.line)}
    ${lit ? `<path class="below-flame" d="M8 -11C-8 -20 8 -30 5 -44C20 -31 22 -18 8 -11Z" fill="${ENGRAVED ? '#c96f33' : INK.brass}" stroke="${M.line}" stroke-width="1.6"/><path d="M8 -13Q3 -19 9 -27Q13 -18 8 -13Z" fill="${M.lamp}"/>` : lines('M8 -11v-6', 2, M.line)}</g>`;
}

function desk({ x, y, s }: Desk, i: number, fires: number, r: Rand): string {
  const lit = i < fires;
  const top = [pt(-92, -34), pt(92, -34), pt(108, 8), pt(-108, 8)];
  const mine = i === 8;
  // His lamp has not been here since the last night. The dust kept its place for him.
  const dust = `<ellipse cx="50" cy="-10" rx="27" ry="8" fill="none" stroke="${ENGRAVED ? M.line : M.leaf}" stroke-width="2.2" stroke-dasharray="4 3" opacity=".7"/>`;
  const label = lit ? `${FIRES[i].name}, lit` : i === fires ? FIRES[i].name : mine ? 'A desk with no lamp on it' : 'A cold lamp';
  return `<g class="school-desk${lit ? ' lit' : i === fires ? ' next' : ''}" data-act="school-fire" data-n="${i}" transform="translate(${x} ${y}) scale(${s})"><title>${label}</title>
    <ellipse cy="98" rx="128" ry="12" fill="${M.line}" opacity=".28"/>
    ${cutout('M-90 8H-74V92H-90ZM74 8H90V92H74Z', M.wood, 2.2)}${cutout(rectPath(-96, 8, 192, 26), M.board, 2.2)}${cutout(poly(top, true), M.wood, 2.6)}
    ${shadeIn([pt(-96, 9), pt(96, 9), pt(96, 33), pt(-96, 33)], 0, 6, r, 0.9)}
    ${cutout('M-66 -26H-8L-6 -6H-72Z', M.leaf, 1.6)}${lines('M-58 -20H-16M-60 -15H-14M-62 -10H-24', 1, M.line)}
    ${mine && fires < 8 ? dust : lamp(50, -14, 0.92, lit)}
    ${cutout('M-34 66H34L38 78H-38Z', M.board, 2)}${lines('M-30 78V98M30 78V98', 5, M.line)}${numeral(0, 28, ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX'][i], 17, ENGRAVED ? M.line : M.brass)}</g>`;
}

function compositionTable(): string {
  const rings = [42, 28, 14].map((h) => `M${1452 - h * 1.7} ${676 - h * 0.62}H${1452 + h * 1.7}L${1452 + h * 2.1} ${676 + h * 0.62}H${1452 - h * 2.1}Z`).join('');
  return `<g class="school-table" data-act="school-compose"><title>The Composition Table</title>${lines('M1350 720V850M1566 720V850', 14, M.line)}
    ${cutout('M1336 634H1568L1604 718H1300Z', ENGRAVED ? M.green : INK.verdigris, 2.8)}${cutout('M1300 718H1604V736H1300Z', M.wood, 2.4)}
    ${lines(rings, 1.8, ENGRAVED ? M.line : INK.bone)}
    ${[[1380, 650, M.red], [1452, 702, M.blue], [1512, 676, M.green]].map(([x, y, fill]) => `<ellipse cx="${x}" cy="${y}" rx="11" ry="6.5" fill="${fill}" stroke="${M.line}" stroke-width="1.8"/>`).join('')}</g>`;
}

export const keeperAt = (x: number, y: number, w: number) => (ENGRAVED ? egKeeper() : trader()).replace('<svg ', `<svg x="${x}" y="${y}" width="${w}" height="${n2(w * 1.1875)}" `);

/** He has a high desk by the window. In the morning he is asleep in a chair beside it. */
function teacher(day: boolean, r: Rand): string {
  if (day) return sleeper(1216, 300, 236, 560) + cutout('M1190 556H1476V596H1190Z', M.wood, 2.4) + lines('M1206 596V650M1460 596V650', 10, M.line);
  return `<g class="below-keeper">${keeperAt(1222, 268, 232)}</g>${cutout('M1204 512H1472L1486 534H1190Z', M.wood, 2.6)}${cutout(rectPath(1210, 534, 256, 116), M.board, 2.6)}
    ${shadeIn([pt(1390, 536), pt(1464, 536), pt(1464, 648), pt(1390, 648)], 70, 6, r, 1)}${lines('M1228 550H1448V634H1228Z', 1.6, M.line)}
    ${cutout('M1254 508L1330 502L1338 520L1246 526Z', M.leaf, 1.6)}${lines('M1262 512l58 -4M1262 518l62 -5', 1, M.line)}`;
}

/** The Shopkeeper asleep, in a high-backed chair, with somebody's blanket over him. `foot` is where he is cut off. */
function sleeper(x: number, y: number, w: number, foot: number): string {
  const k = w / 236;
  const back = `M${n2(x + 14 * k)} ${foot}V${n2(y + 96 * k)}Q${n2(x + 118 * k)} ${n2(y + 24 * k)} ${n2(x + 222 * k)} ${n2(y + 96 * k)}V${foot}Z`;
  const cloth = `M${n2(x + 26 * k)} ${foot}Q${n2(x + 30 * k)} ${n2(y + 206 * k)} ${n2(x + 78 * k)} ${n2(y + 196 * k)}Q${n2(x + 118 * k)} ${n2(y + 214 * k)} ${n2(x + 160 * k)} ${n2(y + 196 * k)}Q${n2(x + 208 * k)} ${n2(y + 206 * k)} ${n2(x + 212 * k)} ${foot}Z`;
  const mid = foot - 16 * k;
  // His eyes are shut: a line under each lid, where his own drawing puts the eye.
  const art = keeperAt(x, y, w);
  const shut = [...art.matchAll(/class="eye[^"]*" data-cx="([\d.]+)" data-cy="([\d.]+)" data-reach="([\d.]+)"/g)].map(([, cx, cy, reach]) => {
    const wide = Number(reach) * 1.9;
    return `M${n2(Number(cx) - wide)} ${cy}q${n2(wide)} ${n2(wide * 0.75)} ${n2(wide * 2)} 0`;
  }).join('');
  const asleep = art.replace(/<\/svg>\s*$/, `<path d="${shut}" fill="none" stroke="${M.line}" stroke-width="4" stroke-linecap="round"/></svg>`);
  return `<g class="keeper-asleep">${cutout(back, M.red, 2.6)}<g transform="rotate(5 ${n2(x + 118 * k)} ${foot})">${asleep}</g>
    ${cutout(cloth, M.green, 2.4)}${lines(`M${n2(x + 34 * k)} ${n2(mid)}H${n2(x + 204 * k)}M${n2(x + 80 * k)} ${n2(y + 200 * k)}V${foot}M${n2(x + 118 * k)} ${n2(y + 212 * k)}V${foot}M${n2(x + 158 * k)} ${n2(y + 200 * k)}V${foot}`, 1.6, M.line, ' opacity=".7"')}</g>`;
}

/* ───────────── the study in the morning ───────────── */

const PANE = ENGRAVED ? { x: 410 * (10 / 3), y: 66 * (10 / 3), r: 40 * (10 / 3), low: 112 * (10 / 3) } : { x: 1300, y: 196, r: 128, low: 352 };

/** Laid over the study's window: the same town, with the sun on it. `front` goes over the room, and `him` behind the desk. */
export function morningStudy(): { front: string; him: string } {
  const { x, y, r, low } = PANE;
  const arch = `M${n2(x - r)} ${n2(low)}V${n2(y)}A${n2(r)} ${n2(r)} 0 0 1 ${n2(x + r)} ${n2(y)}V${n2(low)}Z`;
  const roofs = `M${n2(x - r)} ${n2(low)}v-34l26 -28l28 28h20v-40h12v32h24l26 -34l28 34h18v-28h12v28l${n2(2 * r - 194)} -16v58Z`;
  const bars = `M${n2(x)} ${n2(y - r)}V${n2(low)}M${n2(x - r)} ${n2(y)}H${n2(x + r)}M${n2(x - r)} ${n2(y + (low - y) * 0.52)}H${n2(x + r)}`;
  return {
    front: `<g class="morning" pointer-events="none"><path d="${arch}" fill="#a9c6d4"/><clipPath id="morning-pane"><path d="${arch}"/></clipPath>
      <g clip-path="url(#morning-pane)"><path d="M${n2(x - r)} ${n2(y + 26)}h${n2(2 * r)}V${n2(low)}h${n2(-2 * r)}Z" fill="#efc493"/><circle cx="${n2(x + r * 0.36)}" cy="${n2(y + 58)}" r="25" fill="#fbe7a6" stroke="${M.line}" stroke-width="1.6"/><path d="${roofs}" fill="#5a4a38"/></g>
      ${lines(bars, 5, M.line)}<path d="${arch}" fill="none" stroke="${M.line}" stroke-width="5"/>
      <path class="morning-light" d="M${n2(x - r)} ${n2(y - r * 0.5)}L${n2(x + r)} ${n2(low)}L${n2(x - 260)} 900H${n2(x - 900)}Z" fill="#fff0bf" opacity="${ENGRAVED ? 0.24 : 0.15}"/></g>`,
    him: ENGRAVED ? sleeper(924, 418, 154, 594) : sleeper(1000, 352, 190, 600),
  };
}

export function schoolScene(lit: number, day: boolean): string {
  const r = seed('last-school');
  return `<svg class="below-scene school-scene" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax slice" aria-hidden="true" data-engraved="">
    ${room(r, lit, day)}${door()}${shelves(r)}${board(lit)}${schoolWindow(day)}${teacher(day, r)}
    ${DESKS.map((place, i) => desk(place, i, lit, r)).join('')}${compositionTable()}</svg>`;
}

