import { boardOf } from '../game/board';
import type { BoardId } from '../game/types';
import { INKS, grooves } from './copywork';
import { n2 } from './ink';

/**
 * The pictures of The Other Practitioner: the back of the closing record, an action drawn in blue pencil,
 * and the room downstairs as it looks from the other counter. The same in both editions.
 */

const K = '#241911';
const PAPER = '#efe3c2';
const BLUE = INKS.c;

/** The back of the record: the same board from the far side, so everything is half a circle round. */
export function recordBack(board: BoardId, points: readonly number[], shown: number, label: string): string {
  const face = boardOf(board);
  const { mills } = face;
  const on = points.slice(0, shown);
  const lines = mills.filter((line) => line.every((point) => on.includes(point)))
    .map(([a, , c]) => `<path d="M${n2(face.points[a].x)} ${n2(face.points[a].y)}L${n2(face.points[c].x)} ${n2(face.points[c].y)}" stroke="#fffaf0" stroke-width="2.6" stroke-linecap="round"/>`).join('');
  // A stroke can come back to a point it has been on. The later number is the one that shows.
  const stones = on.map((point, i) => ({ point, i })).filter(({ point }, i) => on.lastIndexOf(point) === i).map(({ point, i }) => {
    const { x, y } = face.points[point];
    return `<g class="far-stone" style="--n:${i}"><circle cx="${n2(x)}" cy="${n2(y)}" r="4.6" fill="#fffaf0" stroke="${K}" stroke-width=".7"/>
      <text x="${n2(x)}" y="${n2(y + 1.9)}" transform="rotate(180 ${n2(x)} ${n2(y)})" text-anchor="middle" font-size="5.4" font-family="'IM Fell English', serif" fill="${K}">${i + 1}</text></g>`;
  }).join('');
  return `<svg class="far-record" data-engraved="true" viewBox="0 0 100 100" role="img" aria-label="${label}"><rect width="100" height="100" fill="#d8c79c"/><g transform="rotate(180 50 50)">${grooves(face)}${lines}${stones}</g></svg>`;
}

/** What somebody means to do, over a paper board: an arrow from where the stone is, or in from above, and from below where there is no room over the top row. */
export function intentArt(board: BoardId, turns: readonly number[] | undefined, from: number | null, to: number): string {
  const { points } = boardOf(board, turns);
  const b = points[to];
  const a = from === null ? { x: b.x + (b.x < 50 ? -1 : 1) * 9, y: b.y + (b.y < 12 ? 11 : -11) } : points[from];
  const long = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  const u = { x: (b.x - a.x) / long, y: (b.y - a.y) / long };
  const tip = { x: b.x - u.x * 6.6, y: b.y - u.y * 6.6 };
  const barb = (s: number) => `${n2(tip.x - u.x * 2.6 - u.y * 2 * s)} ${n2(tip.y - u.y * 2.6 + u.x * 2 * s)}`;
  const tail = from === null ? a : { x: a.x + u.x * 6, y: a.y + u.y * 6 };
  return `<svg class="pair-intent" data-engraved="true" viewBox="0 0 100 100" aria-hidden="true"><g fill="none" stroke="${BLUE}" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round">
    <circle cx="${n2(b.x)}" cy="${n2(b.y)}" r="5.8" stroke-dasharray="2.4 2"/><path d="M${n2(tail.x)} ${n2(tail.y)}L${n2(tip.x)} ${n2(tip.y)}M${barb(1)}L${n2(tip.x)} ${n2(tip.y)}L${barb(-1)}"/></g></svg>`;
}

/** Downstairs, in blue pencil, by somebody sitting where the second chair is. You are at the table. */
export function farRoom(label: string): string {
  const line = (d: string, w = 1.6, more = '') => `<path d="${d}" fill="none" stroke="${BLUE}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${more}/>`;
  const solid = (d: string, w = 1.6) => `<path d="${d}" fill="${PAPER}" stroke="${BLUE}" stroke-width="${w}" stroke-linejoin="round"/>`;
  const tone = (x: number, y: number, w: number, h: number, step = 5) => {
    let d = '';
    for (let i = 0; i * step < w; i++) d += `M${n2(x + i * step)} ${n2(y + h)}l${n2(h * 0.35)} ${n2(-h)}`;
    return line(d, 0.6, ' opacity=".55"');
  };
  return `<svg class="far-room" data-engraved="true" viewBox="0 0 360 240" role="img" aria-label="${label}"><rect width="360" height="240" fill="${PAPER}"/>
    ${line('M8 10H352M8 22H350', 1.2)}${[30, 96, 162, 228, 294].map((x) => solid(`M${x} 22h20v13h-20Z`, 1.2)).join('')}
    ${line('M10 142H350', 1)}${tone(12, 36, 60, 34)}${tone(290, 40, 50, 60)}
    ${/* The stair, on the other hand from where you know it. */ line('M350 60L276 142M334 58L262 138M344 68h-18M330 84h-18M316 100h-18M302 116h-18M288 132h-18', 1.3)}
    ${/* The bell with nine on it. */ line('M232 35V66', 1)}${solid('M218 96C222 90 220 70 232 66C244 70 242 90 246 96Z', 1.4)}${line('M228 96a4 4 0 0 0 8 0', 1.2)}
    ${/* The cabinet, eighty-one drawers. */ solid('M22 52H86V138H22Z')}${line([61, 71, 80, 90, 99, 109, 119, 128].map((y) => `M22 ${y}H86`).join('') + [29, 36, 43, 50, 58, 65, 72, 79].map((x) => `M${x} 52V138`).join(''), 0.7)}
    ${/* The Shopkeeper, at his own counter, trimming the lamp. */ solid('M250 142C248 118 254 108 264 107C274 108 280 118 279 142Z')}${solid('M256 100a8.500 9 0 1 0 17 0a8.500 9 0 1 0 -17 0Z')}${solid('M249 94H280L274 90L272 76H257L255 90Z')}${line('M252 122L240 130L236 128', 1.6)}
    ${solid('M206 142H322V170H206Z')}${line('M200 142H328M224 150v14M250 150v14M276 150v14M302 150v14', 1.2)}${solid('M228 142v-12h8v12Z', 1.2)}${line('M232 129c-4 -4 0 -10 0 -10s4 6 0 10', 1.2)}
    ${/* You, at the table, over a page. Nobody could say what you look like from here. */ solid('M112 150C108 126 118 114 133 113C149 114 158 127 155 150Z', 2)}${tone(122, 124, 26, 24, 4)}
    ${solid('M121 101C121 88 144 86 146 100C147 111 141 117 133 117C126 117 121 111 121 101Z', 2)}${line('M122 98C126 88 141 87 146 98M125 95C129 90 137 89 142 94', 1.4)}
    ${solid('M88 150H184L196 170H76Z', 2)}${solid('M116 154H146L150 164H114Z', 1.2)}${line('M121 157h20M120 160h22', 0.8)}${line('M116 134L122 156M151 134L142 156', 2)}
    ${line('M172 152V128q0 -5 -8 -5h-6', 1.8)}<ellipse cx="152" cy="124" rx="9" ry="4" fill="${PAPER}" stroke="${BLUE}" stroke-width="1.8"/>${line('M84 170V196M188 170V196', 2)}
    ${/* The near counter, a saucer, the page this is drawn on and the hand that is drawing. */ solid('M-4 200H364V244H-4Z', 2)}${line('M0 208H360', 0.8)}
    ${solid('M44 214a22 6 0 1 0 44 0a22 6 0 1 0 -44 0Z', 1.4)}${line('M54 214q12 -5 24 0', 0.9)}
    ${solid('M176 210L276 206L290 244H170Z', 1.4)}${line('M190 216l70 -3M192 222l42 -2', 0.8)}
    ${solid('M300 250C296 232 284 226 268 224L250 224C244 225 246 231 252 231L262 232C256 235 258 240 264 240L276 246Z', 1.8)}${line('M242 234L276 206', 3.4)}${line('M242 234l5 -1M262 232l10 1', 1)}${solid('M298 250L292 230L336 218L364 232V250Z', 1.8)}${tone(306, 226, 46, 14)}</svg>`;
}
