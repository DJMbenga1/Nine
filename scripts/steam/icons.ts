/**
 * Steam's achievement icons, drawn from the game's own art: enamel plates, each kind on its own color.
 * `npm run steam:icons` opens this page and photographs them (scripts/steam/icons.cjs).
 */
import '@fontsource/bodoni-moda/700.css';
import '../../src/style.css';
import { castBell } from '../../src/art/bellwork';
import { trader } from '../../src/art/den';
import { headArt } from '../../src/art/headwork';
import { instrumentArt } from '../../src/art/instruments';
import { unique } from '../../src/art/ink';
import { ENAMEL, INK } from '../../src/art/palette';
import { hash, rand } from '../../src/art/rough';
import { darkPage, figurePicture } from '../../src/art/secretArt';
import { stoneSvg } from '../../src/art/stones';
import { ACHIEVEMENTS, MYSTERIES } from '../../src/achievements';
import { automatonFinds } from '../../src/automaton';
import { INKS } from '../../src/art/copywork';
import { smallBottle } from '../../src/art/tenthwork';
import type { Color, StoneType } from '../../src/game/types';

type Id = typeof MYSTERIES[number]['id'] | typeof ACHIEVEMENTS[number]['id'];
const GOLD = ENAMEL.gold;
const DARK = INK.lacquer;
const PAPER = '#f1e4c8';
const RED = '#a9321d';

/** A drawing of the game's set at a place on the plate, `w` wide. */
const set = (svg: string, x: number, y: number, w: number, h = w, more = '') =>
  unique(svg).replace('<svg ', `<svg x="${x}" y="${y}" width="${w}" height="${h}" overflow="visible" ${more} `);
const stone = (color: Color, x: number, y: number, r: number, type: StoneType = 'ordinary') =>
  set(stoneSvg({ color, type }, 'stone-art', true), x - r, y - r, r * 2);

function plate(ground: string, inner: string, rays = GOLD): string {
  const burst = Array.from({ length: 36 }, (_, i) => {
    const a = (i * 10 + 5) * Math.PI / 180;
    return `M${(128 + 70 * Math.cos(a)).toFixed(1)} ${(128 + 70 * Math.sin(a)).toFixed(1)}L${(128 + 190 * Math.cos(a)).toFixed(1)} ${(128 + 190 * Math.sin(a)).toFixed(1)}`;
  }).join('');
  return `<svg viewBox="0 0 256 256" xmlns="http://www.w3.org/2000/svg">
    <rect width="256" height="256" fill="${ground}"/>
    <path d="${burst}" stroke="${rays}" stroke-width="2.4" opacity=".28"/>
    ${inner}
    <path d="M0 0H256V256H0ZM15 34V222L34 241H222L241 222V34L222 15H34Z" fill="${DARK}" fill-rule="evenodd"/>
    <path d="M15 34V222L34 241H222L241 222V34L222 15H34Z" fill="none" stroke="${GOLD}" stroke-width="5"/>
  </svg>`;
}

const numeral = (text: string, size: number, y: number, fill = PAPER) =>
  `<text x="128" y="${y}" text-anchor="middle" font-family="'Bodoni Moda'" font-weight="700" font-size="${size}" fill="${fill}" stroke="${DARK}" stroke-width="9" paint-order="stroke" stroke-linejoin="round">${text}</text>`;

/** Nine pips under a Measure's number, and one past them for Beyond. */
const pips = (lit: number, count = 9) => Array.from({ length: count }, (_, i) =>
  `<circle cx="${128 + (i - (count - 1) / 2) * 18}" cy="207" r="6.500" fill="${i < lit ? GOLD : DARK}" stroke="${i < lit ? DARK : GOLD}" stroke-width="2.500"/>`).join('');

const flame = (x: number, y: number, s: number) => `<g transform="translate(${x} ${y}) scale(${s})" stroke-linejoin="round">
  <path d="M0 0C-17 -5 -14 -22 -5 -33Q-3 -42 2 -50C5 -38 17 -26 15 -13Q13 -2 0 0Z" fill="#e0621f" stroke="${DARK}" stroke-width="3.500"/>
  <path d="M0 -4C-8 -8 -6 -17 1 -28C5 -19 10 -8 0 -4Z" fill="#ffe19b"/></g>`;

/** The clay lamp, with a flame for each wick lit. */
function lamp(count: number, y = 0): string {
  const rows = count > 6 ? [count - 5, 5] : [count];
  const s = count === 1 ? 2 : count <= 3 ? 1.5 : count <= 6 ? 0.95 : 0.9;
  const step = count === 1 ? 0 : count <= 3 ? 50 : count <= 6 ? 28 : 33;
  const flames = rows.map((n, row) => Array.from({ length: n }, (_, i) =>
    flame(128 + (i - (n - 1) / 2) * step, 145 + y - (rows.length - 1 - row) * 45 - Math.abs(i - (n - 1) / 2) * -1.500, s)).join('')).join('');
  return `${flames}<g transform="translate(0 ${y})" stroke="${DARK}" stroke-linejoin="round">
    <path d="M38 141Q128 166 218 141Q208 187 154 190L163 212H93L102 190Q48 187 38 141Z" fill="#b8693a" stroke-width="5"/>
    <path d="M56 163Q128 183 200 163" fill="none" stroke-width="3"/><path d="M70 173l9 9m7-6 8 8m9-6 8 8m9-7 8 7m9-8 8 7m9-9 7 6" fill="none" stroke-width="2.500"/></g>`;
}

const eye = (y: number, s: number, iris: string) => `<g transform="translate(128 ${y}) scale(${s})" stroke="${DARK}" stroke-linejoin="round">
  <path d="M-62 0Q0 -58 62 0Q0 58 -62 0Z" fill="${PAPER}" stroke-width="5"/><circle r="25" fill="${iris}" stroke-width="4.500"/><circle r="10" fill="${DARK}"/><circle cx="8" cy="-9" r="5" fill="#fff" stroke="none"/></g>`;

const paper = (inner: string, tilt = -3) => `<g transform="rotate(${tilt} 128 128)"><path d="M52 44L203 41L206 213L50 216Z" fill="${PAPER}" stroke="${DARK}" stroke-width="5" stroke-linejoin="round"/>${inner}</g>`;

/** A moth, the small bad sign: the study keeps one too. */
const moth = `<g stroke="${DARK}" stroke-width="4.500" stroke-linejoin="round" stroke-linecap="round">
  <path d="M123 113C96 58 48 62 42 88C39 116 62 143 86 146C62 158 66 194 88 196C108 194 121 166 125 144ZM133 113C160 58 208 62 214 88C217 116 194 143 170 146C194 158 190 194 168 196C148 194 135 166 131 144Z" fill="${INK.vellum}"/>
  <circle cx="82" cy="103" r="14" fill="${RED}"/><circle cx="174" cy="103" r="14" fill="${RED}"/><circle cx="82" cy="103" r="4" fill="${DARK}"/><circle cx="174" cy="103" r="4" fill="${DARK}"/>
  <path d="M55 83Q82 76 108 106M201 83Q174 76 148 106M80 168l18 -12M176 168l-18 -12" fill="none" stroke-width="3"/>
  <path d="M128 92Q141 101 136 150Q134 178 128 188Q122 178 120 150Q115 101 128 92Z" fill="${INK.umber}"/><path d="M125 93Q112 72 98 68M131 93Q144 72 158 68M121 126H135M121 142H135M122 157H134" fill="none" stroke-width="3.500"/></g>`;

/** The board is watching: teeth, an eye and a crown of thorns. */
const mask = `<g stroke="${DARK}" stroke-width="5" stroke-linejoin="round"><path d="M50 102L42 48L78 78L98 38L128 72L158 38L178 78L214 48L206 102Q212 178 128 216Q44 178 50 102Z" fill="${INK.umber}"/>
  <path d="M68 109Q93 92 114 119Q90 135 68 109ZM188 109Q163 92 142 119Q166 135 188 109Z" fill="${GOLD}"/><path d="M94 104V126M162 104V126" stroke-width="7"/>
  <path d="M76 155Q128 176 180 155Q170 190 128 200Q86 190 76 155Z" fill="${PAPER}"/><path d="M92 160l9 17 9 -13 9 19 9 -18 9 18 9 -19 9 13 9 -17" fill="none" stroke-width="4"/></g>`;

const board = (() => {
  const at = [42, 74, 106].map((d) => d * 0.8);
  const rings = at.map((d) => `M${128 - d} ${128 - d}H${128 + d}V${128 + d}H${128 - d}Z`).join('');
  const [a, , c] = at;
  const cross = `M128 ${128 - c}V${128 - a}M128 ${128 + a}V${128 + c}M${128 - c} 128H${128 - a}M${128 + a} 128H${128 + c}`;
  return `<path d="M27 27H229V229H27Z" fill="${PAPER}" stroke="${DARK}" stroke-width="5"/><path d="${rings}${cross}" fill="none" stroke="${DARK}" stroke-width="5"/>
    ${stone('red', 128 - c, 128 - c, 22)}${stone('red', 128, 128 - c, 22)}${stone('red', 128 + c, 128 - c, 22)}${stone('green', 128 + c, 128 + c, 22)}${stone('blue', 128 - at[1], 128, 22)}${stone('blue', 128 - at[1], 128 + at[1], 20)}`;
})();

const quill = `<g stroke="${DARK}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><path d="M125 184Q145 108 214 42Q222 102 176 142Q158 160 133 168Z" fill="#fff8e4"/><path d="M116 200Q142 128 203 59" fill="none"/><path d="M167 104l22 5M152 125l24 5M179 87l19 2" fill="none" stroke-width="3"/></g>`;

const violet = '#4b4159';
const DRAW: Record<string, () => string> = {
  MEASURE_VI: () => plate(INK.lapis, numeral('VI', 142, 173) + pips(6)),
  THE_NINTH: () => plate(INK.lapis, numeral('IX', 142, 173, GOLD) + pips(9)),
  BEYOND: () => plate(violet, numeral('X', 150, 173) + pips(10, 10), PAPER),
  LESSER_OMEN: () => plate(INK.oxblood, moth),
  GREATER_OMEN: () => plate(INK.oxblood, mask),
  OMENS_10: () => plate(INK.oxblood, `<g stroke="${GOLD}" stroke-width="7" stroke-linecap="round">${Array.from({ length: 10 }, (_, i) => {
    const a = (i * 36 - 90) * Math.PI / 180;
    return `<path d="M${128 + 80 * Math.cos(a)} ${128 + 80 * Math.sin(a)}L${128 + 99 * Math.cos(a)} ${128 + 99 * Math.sin(a)}"/>`;
  }).join('')}</g>${eye(128, 1.15, RED)}`),
  DEVICES_3: () => plate(INK.verdigris, `<circle cx="128" cy="128" r="101" fill="${PAPER}" stroke="${DARK}" stroke-width="5"/>` + set(instrumentArt('balance'), 30, 44, 104) + set(instrumentArt('carillon'), 122, 44, 104) + set(instrumentArt('astrolabe'), 70, 108, 116)),
  BOARDS_5: () => plate(INK.verdigris, `<g transform="translate(128 128) scale(.86) translate(-128 -128)">${board}</g>`),
  FINDS_25: () => plate(INK.verdigris, `<g stroke="${DARK}" stroke-width="5" stroke-linejoin="round"><path d="M80 112Q24 160 48 201Q64 226 128 225Q192 226 208 201Q232 160 176 112Z" fill="${RED}"/><path d="M76 98Q128 118 180 98L188 112Q128 136 68 112Z" fill="${GOLD}"/><path d="M92 135Q68 165 72 195M128 141V203M164 135Q188 165 184 195" fill="none" stroke-width="3"/></g>
    ${stone('blue', 92, 78, 27)}${stone('green', 164, 78, 27)}${stone('red', 128, 62, 32)}`),
  FINDS_ALL: () => plate(INK.verdigris, set(trader(), 20, 22, 216, 250, 'preserveAspectRatio="xMidYMin slice"')),
  DEGREE_III: () => plate('#1d2b45', lamp(3, 8)),
  DEGREE_VI: () => plate('#1d2b45', lamp(6, 2)),
  DEGREE_IX: () => plate('#c98a2c', lamp(9, 12), '#fff2bf'),
  DEGREE_XVIII: () => plate('#c98a2c', `<g stroke="#fff2bf" stroke-width="9" stroke-linecap="round">${Array.from({ length: 9 }, (_, i) => {
    const a = (i * 40 - 90) * Math.PI / 180;
    return `<path d="M${128 + 74 * Math.cos(a)} ${128 + 74 * Math.sin(a)}L${128 + 94 * Math.cos(a)} ${128 + 94 * Math.sin(a)}"/>`;
  }).join('')}</g><circle cx="128" cy="128" r="60" fill="#fff2bf"/><path d="M24 128H232" stroke="${DARK}" stroke-width="11"/><path d="M24 128H232" stroke="${GOLD}" stroke-width="4"/>
    ${stone('red', 54, 128, 29)}${stone('red', 202, 128, 29)}${stone('red', 128, 128, 45)}`, '#fff2bf'),
  DARK_PAGE: () => plate('#5d2019', set(darkPage(true), -48, -22, 352, 273)),
  HIS_NAME: () => plate(violet, lamp(1, 8), PAPER),
  EMPTY_FIGURE: () => plate(violet, `<g transform="translate(128 128) rotate(-3) scale(2.550)">${figurePicture(true, DARK, PAPER)}</g>`, PAPER),
  UNSIGNED_PAGE: () => plate(violet, paper(`<path d="M70 70H184M70 90H176M70 110H150M70 130H128" stroke="${DARK}" stroke-width="4"/><path d="M70 193C82 160 94 171 87 187S103 170 108 187S121 172 126 188" fill="none" stroke="${RED}" stroke-width="6" stroke-linecap="round"/>`) + quill, PAPER),
  FOURTH_BELL: () => plate(violet, `<path d="M40 48H216" stroke="${DARK}" stroke-width="16"/><path d="M40 48H216" stroke="${GOLD}" stroke-width="7"/>
    <g transform="translate(128 56)">${castBell(0, 0, 150, rand(hash('icon-bell')))}</g>`, PAPER),
  THREE_COPYISTS: () => plate(violet, paper(`<g fill="none" stroke-width="13" stroke-linejoin="round" stroke-linecap="round"><path d="M75 66H121V112H75Z" stroke="#6d4a22"/><circle cx="162" cy="116" r="27" stroke="#96281d"/><path d="M75 184H164M140 160L166 184L140 207" stroke="#24508a"/></g>`), PAPER),
  // The sky's three circles, a star on each in three quarters, and the south left empty.
  MISSING_CONSTELLATION: () => plate(violet, `<circle cx="128" cy="128" r="99" fill="${ENAMEL.night}" stroke="${DARK}" stroke-width="6"/>
    <g fill="none" stroke="${GOLD}" stroke-width="3.500">${[34, 58, 82].map((r) => `<circle cx="128" cy="128" r="${r}"/>`).join('')}</g>
    <path d="M128 162V210" stroke="${PAPER}" stroke-width="5" stroke-dasharray="7 7"/>
    ${[34, 58, 82].flatMap((r) => [180, 270, 0].map((turn) => {
      const a = turn * Math.PI / 180;
      const star = Array.from({ length: 8 }, (_, i) => `${i ? 'L' : 'M'}${(Math.cos(i * Math.PI / 4) * (i % 2 ? 5.500 : 15)).toFixed(1)} ${(Math.sin(i * Math.PI / 4) * (i % 2 ? 5.500 : 15)).toFixed(1)}`).join('');
      return `<path transform="translate(${(128 + r * Math.cos(a)).toFixed(1)} ${(128 + r * Math.sin(a)).toFixed(1)})" d="${star}Z" fill="#fff2bf" stroke="${DARK}" stroke-width="2.500" stroke-linejoin="round"/>`;
    })).join('')}`, PAPER),
  // The brass head with its crown hinged back, and The Scribe inside.
  SLEEPING_AUTOMATON: () => plate(violet, set(headArt('', { ...automatonFinds(), opened: true, slip: true, turned: true }), 28, 18, 200, 224), PAPER),
  // The second chair, drawn up from the far side in blue pencil.
  OTHER_PRACTITIONER: () => plate(violet, paper(`<g fill="none" stroke="${INKS.c}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"><path d="M92 64V206M164 64V206M92 78Q128 66 164 78M92 104Q128 92 164 104M78 146H178L186 164H70Z"/><path d="M76 164V206M180 164V206" stroke-width="7"/></g><path d="M80 148H176L182 162H74Z" fill="${RED}"/>`), PAPER),
  // The small bottle with the ten on its label, full of ash.
  TENTH_INK: () => plate(violet, `<g transform="translate(128 222) scale(3)">${smallBottle(0, 0, true)}</g>`, PAPER),
  // Three stones and the way the middle one goes back, in blue pencil.
  LAST_SCHOOL: () => plate(violet, paper(`<path d="M58 84H198M128 84V176" fill="none" stroke="${DARK}" stroke-width="6"/><path d="M128 128V98M116 110L128 96L140 110" fill="none" stroke="${INKS.c}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/><g fill="#33689c" stroke="${DARK}" stroke-width="6"><circle cx="58" cy="84" r="19"/><circle cx="198" cy="84" r="19"/><circle cx="128" cy="160" r="19"/></g><circle cx="128" cy="84" r="17" fill="none" stroke="${INKS.c}" stroke-width="5" stroke-dasharray="9 7"/>`), PAPER),
  // The ninth lamp, and the sun behind it.
  LAST_LAMP: () => plate(violet, `<circle cx="128" cy="142" r="66" fill="#f3d078" stroke="${DARK}" stroke-width="5"/><path d="M128 58V38M69 83L54 68M187 83L202 68M46 142H28M210 142H228" stroke="#f3d078" stroke-width="9" stroke-linecap="round"/>
    <path d="M58 168Q128 192 200 160Q190 206 148 208L154 222H100L106 208Q66 204 58 168Z" fill="#a8744c" stroke="${DARK}" stroke-width="6" stroke-linejoin="round"/><path d="M144 166C96 140 148 118 138 74C184 114 188 150 144 166Z" fill="${RED}" stroke="${DARK}" stroke-width="5" stroke-linejoin="round"/><path d="M144 160Q126 144 146 118Q160 146 144 160Z" fill="#fff2bf"/>`, PAPER),
  // His green stone, on the square board it opens.
  FIRST_GAME: () => plate(violet, `<g fill="none" stroke="${DARK}" stroke-width="6"><path d="M44 44H212V212H44Z" fill="${PAPER}"/><path d="M76 76H180V180H76ZM128 44V76M128 180V212M44 128H76M180 128H212"/></g>${set(stoneSvg({ color: 'green', type: 'ordinary' }), 76, 76, 104)}`, PAPER),
  HIS_LAMP: () => plate(violet, `<circle cx="128" cy="112" r="78" fill="#f3d078" opacity=".35"/><path d="M174 134C146 116 158 84 178 48C182 76 212 94 198 120Q190 134 174 134Z" fill="#f3d078" stroke="${DARK}" stroke-width="5"/><path d="M44 134H206Q196 196 128 196T44 134Z" fill="${PAPER}" stroke="${DARK}" stroke-width="6"/><path d="M50 146Q18 146 24 168T62 176" fill="none" stroke="${PAPER}" stroke-width="12"/><path d="M66 156Q128 178 184 156" fill="none" stroke="${DARK}" stroke-width="4"/>`, PAPER),
  LAST_STONE: () => plate(violet, `<circle cx="128" cy="78" r="34" fill="#f3d078" stroke="${DARK}" stroke-width="5"/><path d="M128 32V18M82 78H64M174 78H192M96 46L84 34M160 46L172 34" stroke="#f3d078" stroke-width="8" stroke-linecap="round"/><path d="M34 188H222" stroke="${PAPER}" stroke-width="8"/>${[24, 92, 160].map((x) => set(stoneSvg({ color: 'blue', type: 'ordinary' }), x, 152, 72)).join('')}`, PAPER),
  DISPUTES: () => plate(violet, `<g stroke="${DARK}" stroke-width="5" stroke-linejoin="round"><path d="M128 78Q82 48 34 66V192Q82 176 128 204Q174 176 222 192V66Q174 48 128 78Z" fill="${PAPER}"/><path d="M128 78V204" stroke-width="4"/></g>
    <g fill="none" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"><path d="M56 126L74 147L107 98" stroke="#96281d"/><path d="M150 126L168 147L201 98" stroke="#24508a"/></g>`, PAPER),
};

const UNKNOWN = () => plate('#3a3733', numeral('???', 92, 158, '#a8a196'), '#a8a196');

export const ids = [...ACHIEVEMENTS, ...MYSTERIES].map((entry) => ({ id: entry.id as Id, hidden: 'hidden' in entry }));
const main = document.querySelector('#icons')!;
for (const { id, hidden } of ids) {
  if (!DRAW[id]) throw Error(`No icon is drawn for ${id}`);
  main.insertAdjacentHTML('beforeend', `<div class="icon" data-file="${id}">${DRAW[id]()}</div>`);
  main.insertAdjacentHTML('beforeend', hidden ? `<div class="icon" data-file="${id}_locked">${UNKNOWN()}</div>`
    : `<div class="icon" data-file="${id}_locked" style="filter:grayscale(1) brightness(.72) contrast(.9)">${DRAW[id]()}</div>`);
}
await document.fonts.ready;
document.body.dataset.ready = '';
