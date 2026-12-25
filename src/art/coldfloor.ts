import { ENGRAVED } from '../edition';
import { CLASSIC } from '../game/board';
import { M, cutout, rectPath, seed, shadeIn } from './bellwork';
import { grabHand } from './den';
import { lines, n2, poly, pt, toneLines } from './ink';
import { INK } from './palette';
import { keeperAt, lamp } from './school';

/**
 * The Cold Floor, under the Downstairs Workshop: the floor of the fire temple where the schools began, with
 * three squares cut into it, nine bowls round the far side for the nine fires, and the black sun on the wall.
 * Eight stones are where they were left on the last night. The place for the ninth is the middle of the near
 * edge. Also the pictures for what he says before he gives up his lamp.
 */

const W = 1600;
const H = 900;
const EYE = 880;
/** A place on the floor, u across and v toward you, each from -1 to 1 at the outer square. */
const at = (u: number, v: number) => pt(EYE + u * (290 + v * 62), 694 + v * 104 + v * v * 14);
const spot = (i: number) => {
  const xs = CLASSIC.points.map(({ x }) => x);
  const low = Math.min(...xs);
  const half = (Math.max(...xs) - low) / 2;
  const { x, y } = CLASSIC.points[i];
  return at((x - low) / half - 1, (y - low) / half - 1);
};

/** The place the last stone was meant for, between two blue ones. */
export const LAST_PLACE = 5;
export const LEFT_STANDING: readonly (readonly [number, 'red' | 'blue' | 'green'])[] = [
  [4, 'blue'], [6, 'blue'], [0, 'red'], [2, 'green'], [9, 'red'], [15, 'green'], [11, 'blue'], [20, 'red'],
];

const PALE = ENGRAVED ? M.paper : '#3b362f';
const GROUND = ENGRAVED ? M.board : '#2c2822';

function man(i: number, color: 'red' | 'blue' | 'green', more = ''): string {
  const { x, y } = spot(i);
  const s = 0.82 + ((y - 590) / 230) * 0.34;
  const body = color === 'red' ? 'M-21 -9a21 9 0 0 1 42 0v9a21 9 0 0 1 -42 0Z' : color === 'blue' ? 'M-21 -9H21V6H-21Z' : 'M0 -15L23 5H-23Z';
  const top = color === 'red' ? '<ellipse cy="-9" rx="21" ry="9"/>' : color === 'blue' ? '<path d="M-21 -9L-14 -17H14L21 -9Z"/>' : '<path d="M0 -15L23 5H8Z"/>';
  return `<g transform="translate(${n2(x)} ${n2(y)}) scale(${n2(s)})"${more}><ellipse cy="7" rx="26" ry="6" fill="${M.line}" opacity=".35"/>${cutout(body, M[color], 2.2)}<g fill="${M[color]}" stroke="${M.line}" stroke-width="1.8">${top}</g></g>`;
}

function bowl(i: number, lit: boolean): string {
  const turn = Math.PI * (1 + (i + 0.5) / 9);
  const x = EYE + Math.cos(turn) * 440;
  const y = 640 + Math.sin(turn) * 112;
  const s = 0.74 + ((y - 528) / 112) * 0.42;
  const flame = `<circle cy="-46" r="74" fill="${M.lamp}" opacity="${ENGRAVED ? 0.4 : 0.12}"/><circle cy="-42" r="38" fill="${M.lamp}" opacity="${ENGRAVED ? 0.55 : 0.2}"/>
    <path class="below-flame" d="M0 -20C-30 -28 -20 -58 -4 -84C4 -62 30 -50 20 -30Q14 -20 0 -20Z" fill="${ENGRAVED ? '#c96f33' : INK.brass}" stroke="${M.line}" stroke-width="2"/><path d="M1 -21Q-12 -32 1 -52Q14 -34 1 -21Z" fill="${M.lamp}"/>`;
  return `<g transform="translate(${n2(x)} ${n2(y)}) scale(${n2(s)})"><ellipse cy="34" rx="40" ry="8" fill="${M.line}" opacity=".3"/>${lit ? flame : ''}
    ${cutout('M-12 2H12L18 32H-18Z', PALE, 2)}${cutout('M-40 -22H40Q34 8 0 8T-40 -22Z', ENGRAVED ? M.brass : '#5b5145', 2.2)}<ellipse cy="-22" rx="40" ry="8" fill="${lit ? M.lamp : M.dark}" stroke="${M.line}" stroke-width="2"/>${lines('M-30 -8Q0 4 30 -8', 1.2, M.line)}</g>`;
}

function sun(gold: boolean): string {
  const rays = Array.from({ length: 18 }, (_, i) => {
    const a = (i * Math.PI) / 9;
    const reach = i % 2 ? 118 : 142;
    const side = 0.075;
    const p = (r: number, t: number) => `${n2(EYE + Math.cos(t) * r)} ${n2(236 + Math.sin(t) * r)}`;
    return `M${p(92, a - side)}L${p(reach, a)}L${p(92, a + side)}Z`;
  }).join('');
  const face = gold ? (ENGRAVED ? '#e6bd55' : INK.gilt) : M.dark;
  return `${gold ? `<circle cx="${EYE}" cy="236" r="230" fill="${M.lamp}" opacity="${ENGRAVED ? 0.35 : 0.1}"/>` : ''}${cutout(rays, gold ? (ENGRAVED ? M.brass : INK.brass) : ENGRAVED ? M.line : '#171310', 1.8)}
    <circle cx="${EYE}" cy="236" r="80" fill="${face}" stroke="${M.line}" stroke-width="3"/><circle cx="${EYE}" cy="236" r="70" fill="none" stroke="${gold ? M.line : ENGRAVED ? M.leaf : '#6f6250'}" stroke-width="1.8"/>`;
}

function hall(lit: boolean): string {
  const r = seed('cold-floor');
  const floor = 508;
  let courses = '';
  for (let y = 26, row = 0; y < floor; y += 80, row++) {
    courses += `M0 ${y}H${W}`;
    for (let x = row % 2 ? -60 : 20; x < W; x += 190) courses += `M${n2(x + r() * 22)} ${y}v80`;
  }
  const dusk = (x: number, y: number) => (lit ? 0.06 : 0.3) + 0.5 * Math.min(1, Math.hypot((x - 900) / 880, (y - 330) / 560));
  const column = (x: number) => `${cutout(rectPath(x, -4, 82, floor + 4), PALE, 2.8)}${lines([18, 34, 50, 66].map((dx) => `M${x + dx} 30V${floor - 26}`).join(''), 1.5, M.line, ' opacity=".7"')}${cutout(rectPath(x - 12, floor - 26, 106, 32), PALE, 2.4)}${cutout(rectPath(x - 12, -4, 106, 30), PALE, 2.4)}
    ${shadeIn([pt(x + 54, 26), pt(x + 82, 26), pt(x + 82, floor - 26), pt(x + 54, floor - 26)], 84, 6, r, 1)}`;
  const joints = [-1.75, -1.3, 1.3, 1.75].map((u) => { const a = at(u, -1.6); const b = at(u * 1.12, 1.7); return `M${n2(a.x)} ${n2(a.y)}L${n2(b.x)} ${n2(b.y)}`; }).join('') + `M0 560H${W}M0 648H${W}M0 768H${W}`;
  return `<rect width="${W}" height="${H}" fill="${ENGRAVED ? M.paper : lit ? '#39301f' : '#1f1c19'}"/>${lines(courses, 1.4, M.line, ` opacity="${ENGRAVED ? 0.45 : 0.9}"`)}
    <g color="${M.line}">${toneLines([0, 0, W, floor], 90, 7, dusk, { r, max: 2.3, step: 14 })}</g>
    <rect y="${floor}" width="${W}" height="${H - floor}" fill="${lit && !ENGRAVED ? '#4a3b26' : GROUND}"/>${lines(joints, 1.3, M.line, ' opacity=".45"')}${lines(`M0 ${floor}H${W}`, 3, M.line)}${column(530)}${column(1148)}`;
}

/** The three squares, cut deep. */
function cutBoard(lit: boolean): string {
  const quad = (s: number) => poly([at(-s, -s), at(s, -s), at(s, s), at(-s, s)], true);
  const d = CLASSIC.mills.map((mill) => { const a = spot(mill[0]); const b = spot(mill[2]); return `M${n2(a.x)} ${n2(a.y)}L${n2(b.x)} ${n2(b.y)}`; }).join('');
  return `${cutout(quad(1.17), lit && !ENGRAVED ? '#6b5636' : PALE, 2.6)}${lines(d, 8, M.line, ' stroke-linecap="round"')}${lines(d, 3, lit ? (ENGRAVED ? '#c96f33' : INK.gilt) : ENGRAVED ? M.leaf : '#110e0c', ' stroke-linecap="round"')}`;
}

const place = (more = '') => { const { x, y } = spot(LAST_PLACE); return `<ellipse cx="${n2(x)}" cy="${n2(y)}" rx="27" ry="10" fill="none" stroke="${ENGRAVED ? '#93321f' : M.lamp}" stroke-width="4" stroke-dasharray="7 6"${more}/>`; };

/** `down`: the last stone is on the board. `lit`: he laid it, and the fires have come up. */
export function coldFloorScene(down: boolean, lit: boolean): string {
  const r = seed('cold-block');
  const loose = `<g class="cold-stone" data-act="last-stone"><title>The last stone</title><circle cx="1372" cy="648" r="40" fill="transparent"/>${cutout('M1350 643H1394V659H1350Z', M.blue, 2.4)}${cutout('M1350 643L1357 634H1387L1394 643Z', M.blue, 2)}</g>`;
  return `<svg class="below-scene cold-scene" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMaxYMax slice" aria-hidden="true" data-engraved="">
    ${hall(lit)}${sun(lit)}${Array.from({ length: 9 }, (_, i) => bowl(i, lit)).join('')}
    <g${lit ? ' class="cold-board" data-act="first-game"' : ''}>${lit ? '<title>The old board</title>' : ''}${cutBoard(lit)}${LEFT_STANDING.map(([i, color]) => man(i, color)).join('')}${down ? man(LAST_PLACE, 'blue') : place()}</g>
    <g class="below-keeper">${keeperAt(1356, 372, 216)}</g>${cutout('M1334 636H1590L1612 676H1306Z', PALE, 2.8)}${cutout(rectPath(1306, 676, 306, 116), PALE, 2.8)}
    ${shadeIn([pt(1500, 678), pt(1610, 678), pt(1610, 790), pt(1500, 790)], 62, 7, r, 1.1)}${lines('M1306 734H1600M1420 676V734M1510 734V792', 1.4, M.line, ' opacity=".6"')}
    ${lamp(1530, 650, 1, true)}${down ? '' : loose}</svg>`;
}

/* ───────────── what he says ───────────── */

const frame = (inner: string) => `<svg class="cold-scene" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" aria-hidden="true" data-engraved="">${inner}</svg>`;

/** Across the old board from you, with his hands in his lap. The lamp is behind him, or between you. */
export function acrossTheBoard(offered: boolean): string {
  const r = seed('concession');
  const top = [pt(300, 620), pt(1300, 620), pt(1500, 830), pt(100, 830)];
  const on = (u: number, v: number) => pt(800 + u * (245 + v * 38), 722 + v * 74);
  const square = (s: number) => `M${[on(-s, -s), on(s, -s), on(s, s), on(-s, s)].map(({ x, y }) => `${n2(x)} ${n2(y)}`).join('L')}Z`;
  const links = [[0, -1], [0, 1], [-1, 0], [1, 0]].map(([u, v]) => { const a = on(u, v); const b = on(u / 3, v / 3); return `M${n2(a.x)} ${n2(a.y)}L${n2(b.x)} ${n2(b.y)}`; }).join('');
  const dusk = (x: number, y: number) => 0.16 + 0.6 * Math.min(1, Math.hypot((x - 800) / 780, (y - 380) / 520));
  const piece = (u: number, v: number, fill: string) => { const { x, y } = on(u, v); return cutout(`M${n2(x - 20)} ${n2(y - 7)}a20 8 0 0 1 40 0v7a20 8 0 0 1 -40 0Z`, fill, 2) + `<ellipse cx="${n2(x)}" cy="${n2(y - 7)}" rx="20" ry="8" fill="${fill}" stroke="${M.line}" stroke-width="1.6"/>`; };
  return frame(`<rect width="${W}" height="${H}" fill="${ENGRAVED ? M.paper : '#241a12'}"/><g color="${M.line}">${toneLines([0, 0, W, 640], 90, 7, dusk, { r, max: 2.4, step: 14 })}</g>
    ${offered ? '' : `${cutout(rectPath(1060, 330, 300, 16), M.wood, 2.4)}${lamp(1210, 316, 1.3, true)}`}
    ${offered ? `<circle cx="800" cy="560" r="330" fill="${M.lamp}" opacity="${ENGRAVED ? 0.25 : 0.07}"/>` : ''}<g>${keeperAt(596, 170, 408)}</g>
    ${cutout(poly(top, true), M.wood, 3)}${cutout('M100 830H1500V900H100Z', M.board, 3)}${shadeIn([pt(1100, 622), pt(1300, 622), pt(1498, 828), pt(1230, 828)], 30, 9, r, 1.1)}
    ${cutout(square(1.2), M.leaf, 2.4)}${lines(square(1) + square(0.67) + square(0.34) + links, 2.2, M.line)}
    ${piece(-1, -1, M.red)}${piece(0, -1, M.red)}${piece(1, -1, M.red)}${piece(-0.67, 0, M.red)}${piece(0.67, 0.67, M.green)}${piece(-0.34, 0.34, M.green)}
    ${offered ? lamp(800, 706, 2.5, true) : ''}`);
}

/** The last night: two hands over one place, and nobody looking at the fires. */
export function lastNight(): string {
  const { x, y } = spot(LAST_PLACE);
  const arm = (side: 1 | -1, cloth: string) => `<g transform="translate(${n2(x + side * 104)} ${n2(y - 34)}) scale(${-side} 1) rotate(16)">${cutout('M-330 -74L6 -28V32L-330 74Z', cloth, 2.8)}${lines('M-250 -44L-20 -14M-260 6L-20 6M-246 48L-20 20', 1.4, M.line, ' opacity=".6"')}${cutout('M-8 -32H14V34H-8Z', M.brass, 2)}<g transform="translate(14 0)">${grabHand(false, side > 0 ? 4 : 7)}</g></g>`;
  return frame(`${hall(false)}${sun(false)}${Array.from({ length: 9 }, (_, i) => bowl(i, i < 1)).join('')}${cutBoard(false)}${LEFT_STANDING.map(([i, color]) => man(i, color)).join('')}${place()}${arm(-1, M.red)}${arm(1, M.green)}`);
}

/** Laid over the Downstairs Workshop: his lamp on the counter, and light round a hatch in the floor. */
export function hatch(lit: boolean): string {
  const light = lit ? (ENGRAVED ? '#e6bd55' : INK.gilt) : M.lamp;
  return `<g class="below-hatch" data-act="cold-floor"><title>The hatch in the floor</title><path d="M548 772H700L716 852H526Z" fill="${light}" opacity="${ENGRAVED ? 0.9 : 0.5}"/>${cutout('M556 778H692L706 845H537Z', M.board, 2.4)}${lines('M600 778L590 845M648 778L654 845', 1.4, M.line)}<ellipse cx="622" cy="830" rx="13" ry="6" fill="none" stroke="${M.line}" stroke-width="5"/><ellipse cx="622" cy="830" rx="13" ry="6" fill="none" stroke="${M.brass}" stroke-width="2.4"/></g>${lamp(610, 586, 0.82, true)}`;
}
