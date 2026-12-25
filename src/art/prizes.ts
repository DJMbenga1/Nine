import type { Prize } from '../finale';
import type { EngravingId, InstrumentId, RelicId, StoneType } from '../game/types';
import { degreePlate } from './degreePlates';
import { boardOf } from '../game/board';
import type { Find, Rung } from '../game/unlocks';
import { egDevice } from './engraved/devices';
import { radiance } from './engraved/radiance';
import { boardPlate } from './face';
import { n2 } from './ink';
import { rand } from './rough';
import { engravingMark, relicMedallion } from './sigils';
import { stoneSvg } from './stones';

// All the dies share the same pin at (0, 0), from the centre of the dial to the closing leaf.
const black = '#211813', dark = '#5c341e', brass = '#c9933e', gold = '#f8d378', white = '#fff5d9';
const red = '#a9321d', blue = '#36657b', paper = '#f3dfb0';
const path = (d: string, f = 'none', s = black, w = 1.6) =>
  `<path d="${d}" fill="${f}" stroke="${s}" stroke-width="${w}"/>`;
const g = (transform: string, art: string) => `<g transform="${transform}">${art}</g>`;
const ring = (r: number, f = 'none', s = black, w = 1.5, x = 0, y = 0) =>
  `<circle r="${r}" cx="${x}" cy="${y}" fill="${f}" stroke="${s}" stroke-width="${w}"/>`;
const many = (n: number, f: (i: number) => string) => Array.from({ length: n }, (_, i) => f(i)).join('');
const radial = (n: number, f: (i: number) => string) => many(n, i => g(`rotate(${n2(360 * i / n)})`, f(i)));
const star = (x: number, y: number, k = 1, color = gold) => g(`translate(${x} ${y})scale(${k})`,
  path('M0 -10 Q1 -1 7 0 Q1 1 0 10 Q-1 1 -7 0 Q-1 -1 0 -10', color, 'none'));
const edge = (d: string) => path(d, 'none', black, 6) + path(d, 'none', gold, 3) + path(d, 'none', dark, .7);
const rule = (x: number, y: number, w: number, h: number, fill: string) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h * .4}" stroke="${black}" stroke-width="1.5" fill="${fill}"/>`;

// The Orrery and the Magus have the same silhouettes as the Workshop keys.
const base = path('M-19 18L-5 18Q-4 53 -24 56H24Q4 53 5 18Z', dark) + path('M-7 43Q-9 51 -18 55H-10L-5 45L-5 42', gold, 'none')
  + rule(-25, 55, 50, 5, brass) + rule(-13, 46, 26, 5, gold) + rule(-10, 40, 20, 5, brass) + rule(-20, 31, 40, 6, brass);

const globe = ring(43, paper) + ring(40, 'none', black, 4) + ring(40, 'none', brass, 2.2)
  + radial(48, i => path('M0 -42V-' + (i % 4 ? 40 : 36), 'none', black, i % 4 ? .8 : 1.6)) +
  path('M-35 24Q-29 25 -23 31M25 -32Q29 -28 31 -24', 'none', dark) +
  edge('M-40 -4C-50 36 43 41 39 -2C36 -35 -37 -35 -40 -4Z') +
  g('rotate(22)', edge('M0 -40 C-26 -40 -26 40 0 40C26 40 26 -40 0 -40Z') +
    path('M0 -48V47', 'none', black, 2.6) + ring(3, gold, black, 1.4, 0, -47)) +
  ring(13, blue, black, 2.4) + path('M-6 -9Q8 -6 3 10L10 6L11 -3L7 -9L0 -11Z', '#1b3447', 'none') +
  path('M-9 -5L-7 -7L-3 -7L-1 -10L5 -6L4 -4L0 -4L-1 0L4 2L0 5L-3 8L-3 4L-6 0L-5 -3Z', brass, black, .55) +
  ring(2.1, white, 'none', 0, -6, -5) + g('rotate(-27)', edge('M-45 0C-45 17 45 17 45 0C45 -17 -45 -17 -45 0Z') +
    many(14, i => path('M' + (-36 + i * 5.5) + ' ' + (9.7 - Math.pow(i - 6.5, 2) * .115) + 'v4', 'none', black, .7))) +
  ring(5, red, black, 1.3, 34, -9) + ring(1.7, gold, 'none', 0, 33, -10) + star(-28, -16, .65) + star(20, 19, .47);

const orrery = base + g('translate(0 -11)', globe) + path('M-45 13Q-53 -1 -46 -21M-47 17Q-54 8 -53 -7M36 24Q47 16 49 2', 'none', dark, .8);

const crank = radial(24, () => path('M-4 -44L-3 -51H3L4 -44', dark, black, 1.5)) +
  ring(45, brass, black, 2) + ring(41, 'none', dark, 2) + ring(37, paper, black, 2) +
  radial(6, () => path('M-3 -6L-3.4 -33L-7 -37Q0 -39 7 -37L3.4 -33L3 -6Z', brass) + path('M0 -33V-7', 'none', dark, .9) + ring(2, white, black, 1, 0, -41)) +
  radial(36, i => i % 6 ? path('M0 -43L-1 -39', 'none', black, .8) : '') +
  g('rotate(45)', path('M-8 0L-5 -55L6 -55L8 0Z', brass, black, 2) + path('M-4 0L-2 -53', 'none', gold, 2) + path('M3 -4L4 -52', 'none', dark, 1.3)) +
  ring(14, dark) + ring(12, gold) + ring(7, brass) + ring(3, black) +
  g('translate(39 -46)rotate(14)', ring(7, brass, black, 1, 0, 6) + path('M-6 7Q-10 -2 -7 -17Q0 -22 7 -17Q10 -2 6 7Z', red, black, 2) +
    path('M-4 -14L-4 3M-1 -16V4', 'none', gold, 1.5) + path('M4 -12V4M6 -11V3', 'none', dark, 1.2) + rule(-8, -19, 16, 5, gold) + rule(-8, 4, 16, 4, brass));

const planchetteOutline = 'M0 -62C38 -34 55 6 50 33C44 62 -44 62 -50 33C-55 6 -38 -34 0 -62Z';

const planchette = path(planchetteOutline, dark, black, 3) + g('scale(.92)', path(planchetteOutline, '#76391e', gold, 1.2)) + g('scale(.86)', path(planchetteOutline, 'none', black, 1.4)) +
  g('translate(0 -7)', ring(30, brass, black, 2) + ring(26, black) + radial(36, () => path('M0 -30V-26', 'none', black, .95)) +
    path('M-22 0Q0 -23 22 0Q0 23 -22 0Z', white, brass, 1.4) + ring(10, blue, black, 1) + ring(5, black) + ring(2.5, white, 'none', 0, -3, -3) +
    radial(18, i => Math.abs(Math.cos(i * Math.PI / 9)) > .48 ? path('M0 -21V-16', 'none', gold, .85) : '')) +
  star(0, -46, .8) + star(-34, 17, .82) + star(34, 17, .82) +
  path('M-10 26Q0 42 10 26C8 45 -8 45 -10 26Z', gold, black, 1) +
  many(9, i => ring(i % 2 ? 1 : 2, gold, black, .65, -32 + i * 8, 42 - ((i - 4) ** 2) * .45)) +
  [-1, 1].map(s => g('scale(' + s + ' 1)', path('M13 39Q19 22 38 29Q19 37 18 38Q17 25 31 27', 'none', gold, 1))).join('');

const letter = g('rotate(-9)', path('M-54 -33H54V34H-54Z', white, black, 2.4) + path('M-54 31L-10 -6H10L54 31V34H-54Z', paper) +
  many(12, i => path('M' + (-50 + i * 2) + ' 26l10 -8 M' + (50 - i * 2) + ' 26l-10 -8', 'none', dark, .53)) +
  path('M-54 -33L-5 9Q0 14 5 9L54 -33Z', white, black, 2) + path('M-46 -30L0 7L46 -30M-51 -26L-15 6M51 -26L15 6M-52 30L-23 6M52 30L23 6', 'none', dark, .85) +
  path('M-4 5L-20 47L-11 41L-6 49L0 20L10 47L13 38L23 42L7 4Z', red, black, 1.6) + path('M-4 15L-13 38M5 15L15 36', 'none', gold, 1) +
  g('translate(0 6)', ring(17, red) + ring(13, red, dark, 2) + ring(11, 'none', gold, .8) + star(0, 0, 1.1) + ring(2.25, white, black, .8)));

const inset = (x: number, y: number, w: number, h: number, art: string) =>
  `<svg x="${x}" y="${y}" width="${w}" height="${h}">${art}</svg>`;

function openedDie({ board, device, nature }: Rung) {
  if (board) return inset(-48, -48, 96, 96, boardPlate(boardOf(board)));
  if (device) return inset(-60, -44, 120, 88, egDevice(device, 'prize-device'));
  if (nature) return inset(-50, -50, 100, 100, stoneSvg({ id: `prize-${nature}`, color: nature === 'geode' ? 'blue' : 'red', type: 'ordinary', intrinsic: nature }, 'stone-art', true));
  return inset(-56, -56, 112, 112, relicMedallion('painter'));
}

function foundDie({ kind, id }: Find) {
  if (kind === 'relics') return inset(-56, -56, 112, 112, relicMedallion(id as RelicId));
  if (kind === 'engravings') return inset(-46, -46, 92, 92, engravingMark(id as EngravingId));
  return inset(-46, -46, 92, 92, stoneSvg({ id: `prize-${id}`, color: 'red', type: id as StoneType }));
}

function die(prize: Prize, device: InstrumentId) {
  switch (prize.kind) {
    case 'room':
      if (prize.room === 'orrery') return orrery;
      if (prize.room === 'automaton') return crank;
      if (prize.room === 'seance') return planchette;
      return letter;
    case 'opened': return openedDie(prize.rung);
    case 'found': return foundDie(prize.find);
    case 'page': return letter;
    case 'degree':
      return `<svg x="-68" y="-68" width="136" height="136">${degreePlate(prize.level)}</svg>`;
    case 'mastery':
      return `<svg x="-60" y="-44" width="120" height="88">${egDevice(device, 'prize-device')}</svg>`;
    case 'beyond': return '';
  }
}

export function medal(prize: Prize, device: InstrumentId) {
  if (prize.kind === 'beyond') return radiance(true);
  return `<svg class="prize-medal" data-engraved aria-hidden="true" viewBox="-92 -92 184 184" stroke-linecap="round" stroke-linejoin="round">
    ${ring(90, black, gold, 2)}${ring(86, paper, brass, 2)}${ring(82, 'none', '#724220', 1.1)}
    ${radial(72, i => path('M0 -81v' + (i % 3 ? 3 : 8), 'none', '#885029', .65))}
    ${radial(4, () => star(0, -72, .6, red))}
    <g class="prize-die">${die(prize, device)}</g>
  </svg>`;
}

// A nine-pointed wheel with a separate set of longer rays for a newly opened Degree.
const gilt = '#efc372', sun = '#ffdc8b', bronze = '#b68648';
function rays() {
  const random = rand(9822);
  const cuts = radial(152, i => {
    const inner = 106 + random() * 17;
    const outer = inner + (i % 4 ? 14 : 32) * (.7 + random()) * (.48 + Math.cos(i * Math.PI / 76) ** 4 * 2.4);
    return path(`M${n2(inner)} -1L${n2(outer)} 0L${n2(inner)} 1Z`, i % 4 ? '#805438' : gilt, 'none');
  });
  const arms = radial(2, () => path('M118 -3L312 0L118 3Z', bronze, 'none') +
    star(257, 0, 1.5, sun) + path('M126 36Q210 34 234 8M126 -36Q210 -34 234 -8', 'none', bronze, 1) +
    many(7, i => star(130 + i * 15, 32 - i * i * .48, .32) + star(130 + i * 15, -32 + i * i * .48, .32)));
  return cuts + arms;
}

function corona() {
  return radial(2, () => many(15, i => {
    const reach = (330 - 16 * Math.abs(i - 7)) * (i % 2 ? 1 : .86);
    return g(`rotate(${n2((i - 7) * 4.3)})`, path(`M94 -4L${reach} 0L94 4Z`, i % 2 ? '#e87b44' : bronze, 'none') +
      path(`M94 -3L${reach} 0H94Z`, sun, 'none') + (i % 2 ? star(reach + 18, 0, .65) : ''));
  }));
}

function dial() {
  return radial(36, i => {
    const r = i % 4 ? 111 : 126;
    return path(`M-5 -97 L0 -${r}L5 -97`, i % 4 ? '#864629' : bronze, gilt, .9) +
      path(`M0 -99V-${r - 4}L4 -99`, black, 'none');
  }) + ring(102, '#130f10', bronze, 1.3) + ring(98, 'none', sun, 2) +
    radial(108, i => path(i % 3 ? 'M0 -96v4' : 'M0 -96v6', 'none', i % 3 ? bronze : gilt, 1.3)) +
    radial(9, () => path('M-9 -98L0 -114L9 -98L0 -85Z', '#913625', sun, 1.4) +
      path('M0 -106L5 -99L0 -92L-5 -99Z', '#f28046', 'none') + path('M0 -105V-99L-4 -99Z', white, 'none'));
}

export function prizeWheel() {
  const random = rand(421);
  const sparks = many(46, i => {
    const a = Math.PI * 2 * random();
    const x = Math.cos(a) * (140 + random() * 154), y = Math.sin(a) * (122 + random() * 28);
    const cut = i % 3 ? ring(1.4, gilt, 'none') : star(0, 0, .25 + random() * .62, i % 2 ? white : gilt);
    return `<g transform="translate(${n2(x)} ${n2(y)})"><g class="prize-spark" style="animation-delay:${i * 14}ms">${cut}</g></g>`;
  });
  return `<svg aria-hidden="true" data-engraved class="prize-wheel" viewBox="-92 -92 184 184">
    <g class="prize-corona">${corona()}</g>
    <g class="prize-rays">${rays()}</g><g class="prize-rim">${dial()}</g>${sparks}
  </svg>`;
}

export function prizeSky() {
  const random = rand(1721);
  const chart = [281, 292, 370, 421, 427, 520, 632].map(r => ring(r, 'none', bronze, .75)).join('') +
    radial(360, i => path(i % 5 ? 'M292 0h-3M421 0h-3' : 'M292 0h-10M421 0h-10', 'none', bronze, .8)) +
    radial(18, () => path('M240 0H735', 'none', bronze, .65)) +
    path('M140 208Q295 209 627 -105M217 208Q432 46 634 60M161 214Q357 203 627 -94', 'none', bronze, .8);
  const stars = many(330, i => {
    const x = Math.round(random() * 1200 - 600), y = Math.round(random() * 495 - 184);
    if (Math.abs(x) < 465 && y > 140) return '';
    return `<g transform="translate(${x} ${y})" opacity="${n2(.2 + .66 * random())}">${i % 13 ?
      ring(.3 + random() * .76, gilt, 'none') : star(0, 0, .16 + random() * .55, bronze)}</g>`;
  });
  return `<svg data-engraved aria-hidden="true" class="prize-sky" viewBox="-640 -228 1280 720" preserveAspectRatio="none">
    <clipPath id="prize-sky-cut"><path d="M180 -120Q363 29 301 179L517 321H613V-185H210Z"/></clipPath>
    <g clip-path="url(#prize-sky-cut)" id="prize-sky-half" opacity=".24">${chart}</g>
    <use href="#prize-sky-half" transform="scale(-1 1)"/>${stars}
  </svg>`;
}
