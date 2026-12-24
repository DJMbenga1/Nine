import { FIRST_THREE, automatonFinds, type AutomatonFinds } from '../automaton';
import { boardOf } from '../game/board';
import type { BoardId, Color, InkMark } from '../game/types';
import { dyed, grooves } from './copywork';
import { n2 } from './ink';

/**
 * The pictures of The Sleeping Automaton: the brass head face to face, the board its eyes rest on, the
 * strip it writes, the slip it hands over, and the small brass key. The same in both editions.
 */

const K = '#241911';
const BRASS = '#c79a42';
const SHADE = '#96702a';
const PAPER = '#efe3c2';
export const STROKE_NUMERALS = ['II', 'IV', 'VI'] as const;

const path = (d: string, fill: string, w = 2.4) => `<path d="${d}" fill="${fill}" stroke="${K}" stroke-width="${w}" stroke-linejoin="round"/>`;
const line = (d: string, w = 1.6, color = K) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;

/** The Affliction's cobweb, drawn small. */
const web = (x: number, y: number, r: number, w = 0.9) => {
  const at = (i: number, d: number) => `${n2(x + Math.sin((i * Math.PI) / 4) * r * d)} ${n2(y - Math.cos((i * Math.PI) / 4) * r * d)}`;
  const spokes = Array.from({ length: 8 }, (_, i) => `M${at(i, 0.12)}L${at(i, 1)}`).join('');
  const rounds = [0.42, 0.7, 0.95].map((d) => `M${at(0, d)}${Array.from({ length: 8 }, (_, i) => `Q${at(i + 0.5, d * 0.78)} ${at(i + 1, d)}`).join('')}`).join('');
  return line(spokes + rounds, w);
};
const keyhole = (x: number, y: number, s: number) => `<path d="M${n2(x - 1.7 * s)} ${n2(y - s)}a${n2(1.95 * s)} ${n2(1.95 * s)} 0 1 1 ${n2(3.4 * s)} 0l${n2(0.7 * s)} ${n2(4.6 * s)}h${n2(-4.8 * s)}Z" fill="${K}"/>`;

/** What a pair of eyes does to rest on three points in turn: a nudge toward each, in the order they were made. */
function gaze(board: BoardId, marks: readonly InkMark[]): string {
  const { points } = boardOf(board);
  return marks.map(({ pos }, i) => `--g${i}:translate(${n2(((points[pos].x - 50) / 50) * 6)}px,${n2(1.5 + (points[pos].y / 100) * 4)}px)`).join(';');
}

export function headArt(label: string, finds: Readonly<AutomatonFinds> = automatonFinds()): string {
  const { last, asleep, strip, slip, turned, opened } = finds;
  const looking = !opened && !turned && !!last;
  const writing = asleep || !!strip || slip;
  const quill = `<g${writing ? ' transform="translate(-62 74) rotate(16 150 96)"' : ''}>${path('M150 112Q152 62 186 22Q190 48 178 66L170 72L176 72Q168 98 150 112Z', PAPER, 1.8)}${line('M146 120L183 32M160 84L172 58M163 92L176 74', 1.2)}</g>`;
  const eye = (x: number) => `<ellipse cx="${x}" cy="102" rx="14" ry="9.5" fill="${PAPER}" stroke="${K}" stroke-width="2.2"/><circle class="head-pupil" cx="${x}" cy="102" r="4.6" fill="${K}"/>`;
  const dome = opened
    // The crown is hinged back, and there is another device in the head.
    ? path('M54 88C60 40 34 26 20 34C8 44 16 72 40 86Z', SHADE) + path('M52 90H148L144 62Q100 52 56 62Z', '#2d1d14')
      + path('M66 84H134L128 66H72Z', '#6a4326', 1.8) + path('M82 60Q100 34 118 60V80H82Z', PAPER, 1.6)
      + [['red', 84], ['blue', 100], ['green', 116]].map(([color, x]) => path(`M${Number(x) - 6} 74h12l2 10h-16Z`, BRASS, 1.3) + dyed(color as Color, Number(x), 79, 3.4)).join('')
      + line('M88 50H110M86 56H106', 1.1)
    : path('M52 90C50 34 150 34 148 90Z', BRASS) + line('M100 48V88M64 66Q80 52 92 50', 1.3) + line('M108 50Q134 54 141 78M112 58Q130 62 135 80', 1.1, SHADE);
  return `<svg class="head-art" data-engraved="true" viewBox="0 0 200 232" role="img" aria-label="${label}" style="${looking ? gaze(last!.board, last!.marks) : ''}">
    <g${opened ? ' transform="translate(-76 18) rotate(-34 100 30)"' : ''}>${line('M100 44V30', 4)}<path d="M100 30C84 12 74 34 100 30C126 34 116 12 100 30Z" fill="none" stroke="${SHADE}" stroke-width="4"/></g>
    ${writing ? '' : quill}
    ${path('M80 160H120L126 188H74Z', SHADE)}
    ${path('M52 88H148V128C148 148 134 158 126 166H74C66 158 52 148 52 128Z', BRASS)}${dome}
    ${line('M56 88H144', 2)}${path('M96 100L104 100L108 126H92Z', SHADE, 1.6)}
    ${[50, 150].map((x) => `<circle cx="${x}" cy="108" r="9" fill="${SHADE}" stroke="${K}" stroke-width="2.2"/><circle cx="${x}" cy="108" r="3" fill="${K}"/>`).join('')}
    <g class="head-eyes${looking ? ' looking' : ''}">${eye(76)}${eye(124)}</g>
    ${path('M74 136H126L121 154H79Z', '#2d1d14', 2)}${slip || (strip && !opened) ? path(`M86 144H114V${slip ? 176 : 182}H86Z`, PAPER, 1.5) + line('M91 154H109M91 162H105M91 170H109', 1) : line('M84 136V153M92 136V154M100 136V154M108 136V154M116 136V153', 1.4, BRASS)}
    ${writing && !opened ? quill : ''}
    ${path('M34 188H166V212H34Z', '#6a4326')}${path('M28 212H172V222H28Z', '#4d2f1b')}
    ${keyhole(100, 199, 2.6)}${opened ? `<path d="M97 200H103M100 197V203" stroke="${BRASS}" stroke-width="2.4"/>` : ''}
    ${slip ? `<circle cx="146" cy="200" r="9" fill="#a97b4b"/>${web(146, 200, 8, turned ? 0.4 : 1)}` : ''}
  </svg>`;
}

/** The board its eyes rest on: three rings, in the order the stones went down. */
export function gazeArt(board: BoardId, marks: readonly InkMark[], label: string): string {
  const face = boardOf(board);
  return `<svg class="gaze-art" data-engraved="true" viewBox="0 0 100 100" role="img" aria-label="${label}"><rect x="1" y="1" width="98" height="98" fill="${PAPER}" stroke="${K}" stroke-width=".8"/>${grooves(face)}
    ${marks.map(({ pos }, i) => `<circle class="gaze-ring g${i}" cx="${n2(face.points[pos].x)}" cy="${n2(face.points[pos].y)}" r="5" fill="none" stroke="#96281d" stroke-width="1.6"/>`).join('')}</svg>`;
}

const numeral = (x: number, y: number, words: string) => {
  const side = x > 80 ? -1 : 1;
  return `<text x="${n2(x + side * (y < 12 ? 7.4 : 6.4))}" y="${n2(y < 12 ? y + 2.8 : y - 3.4)}" text-anchor="${side > 0 ? 'start' : 'end'}" font-size="8" font-family="'IM Fell English', serif" fill="${K}" stroke="${PAPER}" stroke-width="2" paint-order="stroke">${words}</text>`;
};

/** The strip: the same board, with a color at each point, and a tick where it was answered. */
export function stripArt(label: string): string {
  const { strip } = automatonFinds();
  if (!strip) return '';
  const face = boardOf(strip.board);
  return `<svg class="strip-art" data-engraved="true" viewBox="0 0 100 100" role="img" aria-label="${label}"><path d="M1 3L8 1L16 3L25 1L34 3L43 1L52 3L61 1L70 3L79 1L88 3L99 1V97L91 99L82 97L73 99L64 97L55 99L46 97L37 99L28 97L19 99L10 97L1 99Z" fill="${PAPER}" stroke="${K}" stroke-width=".8"/>
    <g>${grooves(face)}${strip.marks.map(({ pos, color }, i) => {
      const { x, y } = face.points[pos];
      return `${color === 'prismatic' ? '' : dyed(color, x, y, 3.6)}<circle cx="${n2(x)}" cy="${n2(y)}" r="5.8" fill="none" stroke="${K}" stroke-width="1" stroke-dasharray="${strip.ticks[i] ? 'none' : '2.4 1.6'}"/>
        ${strip.ticks[i] ? line(`M${n2(x - 3.4)} ${n2(y + 0.4)}L${n2(x - 0.6)} ${n2(y + 3.4)}L${n2(x + 5)} ${n2(y - 5)}`, 3.2, PAPER) + line(`M${n2(x - 3.4)} ${n2(y + 0.4)}L${n2(x - 0.6)} ${n2(y + 3.4)}L${n2(x + 5)} ${n2(y - 5)}`, 1.6) : ''}${numeral(x, y, STROKE_NUMERALS[i])}`;
    }).join('')}</g></svg>`;
}

/** The slip from its mouth: a sleeping man, a keyhole, and the mark of Dormancy. */
export const slipArt = (): string => `<svg class="slip-art" data-engraved="true" viewBox="0 0 240 90" role="img" aria-label="A slip of paper with three small drawings: a sleeping man, a keyhole, and a cobweb">
  <path d="M2 5L236 2L238 86L4 88Z" fill="${PAPER}" stroke="${K}" stroke-width="1.4"/>
  ${line('M18 66H78M20 58Q34 44 50 50Q66 44 76 58V66M20 66V50', 1.8)}<circle cx="31" cy="46" r="8" fill="${PAPER}" stroke="${K}" stroke-width="1.8"/>${line('M27 45q2 2 4 0M33 45q2 2 3 0M29 50q2 1 4 0', 1.1)}
  ${line('M44 32h7l-7 8h7M56 20h9l-9 10h9', 1.4)}${keyhole(120, 40, 7)}${web(198, 45, 27, 1.5)}${line('M94 18V72M150 18V72', 0.7)}</svg>`;

/** What it reads back, a stone at a time. */
export function readArt(shown: number): string {
  const face = boardOf('classic');
  return `<svg class="read-art" data-engraved="true" viewBox="0 0 100 100" role="img" aria-label="The Classic board, with ${shown === 3 ? 'three blue stones along the top edge' : shown === 2 ? 'blue stones on both top corners' : 'a blue stone on the top left corner'}"><rect x="1" y="1" width="98" height="98" fill="${PAPER}" stroke="${K}" stroke-width=".8"/>${grooves(face)}
    ${FIRST_THREE.slice(0, shown).map(({ pos, color }) => dyed(color, face.points[pos].x, face.points[pos].y, 4.6)).join('')}</svg>`;
}

/** The small brass key with a seven on it. */
export const keyArt = (): string => `<svg class="key-art" data-engraved="true" viewBox="0 0 200 80" role="img" aria-label="A small brass key with a seven on the bow">
  ${path('M72 34H176V56H166V48H158V60H146V48H136V46H72Z', BRASS)}<circle cx="44" cy="40" r="30" fill="${BRASS}" stroke="${K}" stroke-width="2.4"/><circle cx="44" cy="40" r="22" fill="${PAPER}" stroke="${K}" stroke-width="1.6"/>
  <text x="44" y="53" text-anchor="middle" font-size="36" font-family="'IM Fell English', serif" fill="${K}">7</text>${path('M74 28H84V52H74Z', SHADE, 1.8)}</svg>`;
