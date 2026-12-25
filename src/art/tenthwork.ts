import { M, castBell, cutout, seed, shadeIn } from './bellwork';
import { lines, n2, pt } from './ink';

/**
 * The small things of The Tenth Ink (tenthInk.ts): the pale moth and the paper it sits on, what the picture
 * under the study has that the study has not, and the bottle, the feather and the still.
 */

/** The moth, wings open, on a slip of blank paper pinned under it. */
export function paleMoth(x: number, y: number): string {
  const wing = (s: number) => `<path d="M0 -4C${s * 10} -26 ${s * 32} -24 ${s * 31} -10C${s * 30} -1 ${s * 16} 1 ${s * 3} 0C${s * 20} 2 ${s * 24} 12 ${s * 18} 18C${s * 11} 23 ${s * 3} 10 0 4Z" fill="${M.leaf}" stroke="${M.line}" stroke-width="1.7" stroke-linejoin="round"/>
    <circle cx="${s * 20}" cy="-12" r="3.4" fill="none" stroke="${M.line}" stroke-width="1.3"/>${lines(`M${s * 4} -4L${s * 24} -18M${s * 4} -2L${s * 27} -9M${s * 4} 3L${s * 15} 15`, 0.8, M.line, ' opacity=".6"')}`;
  return `<g class="tenth-moth" data-toy="pale-moth" transform="translate(${n2(x)} ${n2(y)})">
    <rect x="-50" y="-44" width="100" height="84" fill="transparent"/>
    <g transform="rotate(-5)">${cutout('M-44 -36H40L44 32L-41 35Z', M.lamp, 1.4)}<circle cx="-1" cy="-31" r="2" fill="${M.line}"/></g>
    <g class="moth-wings">${wing(1)}${wing(-1)}</g>
    ${lines('M0 -7L-6 -19M0 -7L6 -19', 1.1, M.line)}<ellipse cx="0" cy="1" rx="2.6" ry="9" fill="${M.line}"/></g>`;
}

/** The back of the portrait, over the front of it: a board, a cord, and what was written on it. */
export function portraitBack(x: number, y: number, w: number, h: number): string {
  const cx = x + w / 2;
  const cy = y + h / 2;
  const size = w / 5.6;
  const text = (dy: number, words: string) => `<text x="${n2(cx)}" y="${n2(cy + dy * size)}" font-family="Caveat, cursive" font-weight="700" font-size="${n2(size)}" text-anchor="middle" fill="${M.line}" transform="rotate(-4 ${n2(cx)} ${n2(cy)})">${words}</text>`;
  return `<g class="tenth-ghost"><ellipse cx="${n2(cx)}" cy="${n2(cy)}" rx="${n2(w / 2)}" ry="${n2(h / 2)}" fill="${M.lamp}" stroke="${M.line}" stroke-width="2"/>
    <ellipse cx="${n2(cx)}" cy="${n2(cy)}" rx="${n2(w / 2 - 4)}" ry="${n2(h / 2 - 5)}" fill="none" stroke="${M.line}" stroke-width=".8" stroke-dasharray="3 2"/>
    ${text(-1.15, 'Ours.')}${text(0, 'He would')}${text(1.1, 'not sit')}${text(2.2, 'still.')}</g>`;
}

/** The fourth bell, on the hook that has always been empty. */
export const hookBell = (x: number, y: number): string => `<g class="tenth-ghost">${castBell(x, y, 42, seed('under-bell'))}</g>`;

/** A falling star, stopped. */
export function stoppedStar(x: number, y: number): string {
  const spark = [0, 45, 90, 135].map((deg, i) => {
    const a = (deg * Math.PI) / 180;
    const d = i % 2 ? 6 : 13;
    return `M${n2(x - Math.cos(a) * d)} ${n2(y - Math.sin(a) * d)}L${n2(x + Math.cos(a) * d)} ${n2(y + Math.sin(a) * d)}`;
  }).join('');
  return `<g class="tenth-ghost">${lines(`M${n2(x + 112)} ${n2(y - 62)}L${n2(x)} ${n2(y)}`, 6, M.line)}${lines(`M${n2(x + 112)} ${n2(y - 62)}L${n2(x)} ${n2(y)}`, 2.6, M.lamp)}${lines(spark, 6, M.line)}${lines(spark, 2.6, M.lamp)}</g>`;
}

/** The bottle behind the inkwell, its foot at (x, y). `full` once there is ink in it. */
export function smallBottle(x: number, y: number, full = false): string {
  return `<g class="tenth-bottle" data-toy="bottle"><rect x="${x - 26}" y="${y - 72}" width="52" height="78" fill="transparent"/>
    ${cutout(`M${x - 17} ${y}V${y - 34}Q${x - 17} ${y - 42} ${x - 7} ${y - 44}V${y - 54}H${x + 7}V${y - 44}Q${x + 17} ${y - 42} ${x + 17} ${y - 34}V${y}Z`, M.leaf, 2)}
    ${full ? `<path d="M${x - 15} ${y - 2}V${y - 26}H${x + 15}V${y - 2}Z" fill="#8a8580"/>` : ''}
    ${cutout(`M${x - 6} ${y - 52}V${y - 63}H${x + 6}V${y - 52}Z`, M.wood, 1.6)}${lines(`M${x - 11} ${y - 32}V${y - 8}`, 1.4, M.line, ' opacity=".5"')}
    <text x="${x + 2}" y="${y - 10}" font-family="IM Fell English, serif" font-size="15" text-anchor="middle" fill="${M.line}">X</text></g>`;
}

/** A dark feather that has come down from the bird. */
export function looseFeather(x: number, y: number): string {
  let barbs = '';
  for (let i = 0; i < 9; i++) barbs += `M${n2(-30 + i * 6)} 0l${n2(8 - i * 0.3)} ${n2(-9 + Math.abs(i - 4) * 0.8)}M${n2(-30 + i * 6)} 0l${n2(8 - i * 0.3)} ${n2(8 - Math.abs(i - 4) * 0.8)}`;
  return `<g class="tenth-feather" data-toy="feather" transform="translate(${x} ${y}) rotate(-14)"><rect x="-50" y="-22" width="98" height="44" fill="transparent"/>
    ${cutout('M-36 0C-24 -14 14 -14 34 0C14 13 -24 13 -36 0Z', M.dark, 1.6, ` paint-order="stroke"`)}${lines(barbs, 0.8, M.leaf, ' opacity=".55"')}${lines('M-46 1L32 0', 2.4, M.leaf)}${lines('M-46 1L32 0', 1, M.line)}</g>`;
}

/** His saucer of water, on the counter downstairs. */
export const saucer = (x: number, y: number): string => `<g class="below-saucer" data-act="tenth-still"><title>A saucer of water</title>
    ${cutout(`M${x - 30} ${y - 12}Q${x} ${y + 12} ${x + 30} ${y - 12}Z`, M.leaf, 1.8)}<ellipse cx="${x}" cy="${y - 12}" rx="30" ry="6" fill="#8fb3c4" stroke="${M.line}" stroke-width="1.8"/></g>`;

/** The still, brought down from the Workshop: its pot, its long beak and the bottle under it. */
export function still(x: number, y: number, s = 1): string {
  const r = seed('still');
  return `<g class="tenth-still" transform="translate(${x} ${y}) scale(${s})">
    ${cutout('M-34 0V-20H34V0Z', M.red, 2)}${lines('M-34 -10H34M-14 -20V-10M12 -20V-10M0 -10V0M-22 -10V0M22 -10V0', 1.1, M.line)}
    ${cutout('M-28 -20C-36 -62 36 -62 28 -20Z', M.brass, 2.2)}${shadeIn([pt(6, -50), pt(28, -40), pt(28, -22), pt(6, -22)], 70, 4, r, 0.9)}
    ${lines('M6 -64C44 -78 58 -56 66 -36', 9, M.line)}${lines('M6 -64C44 -78 58 -56 66 -36', 5, M.brass)}
    ${cutout('M-11 -48V-62C-18 -82 18 -82 11 -62V-48Z', M.brass, 2)}
    <g transform="translate(68 0) scale(.62)">${smallBottle(0, 0).replace(' data-toy="bottle"', '')}</g></g>`;
}

/** Eight people behind him, where they have been standing for some time. */
export function company(): string {
  // Where each stands, how tall, and what they wore: a hood, a cap, a hat, or nothing.
  const them: [number, number, string][] = [[470, 208, 'hood'], [520, 238, 'cap'], [566, 218, 'bare'], [604, 252, 'hat'], [708, 250, 'hood'], [752, 220, 'bare'], [800, 236, 'hat'], [852, 206, 'cap']];
  return `<g class="below-company">${them.map(([x, h, wore]) => {
    const top = 604 - h;
    const head = `M${x - 13} ${top + 18}a13 16 0 1 0 26 0a13 16 0 1 0 -26 0Z`;
    const over = wore === 'hood' ? `M${x - 22} ${top + 44}Q${x - 24} ${top - 10} ${x} ${top - 8}Q${x + 24} ${top - 10} ${x + 22} ${top + 44}Z`
      : wore === 'hat' ? `M${x - 21} ${top + 8}H${x + 21}L${x + 12} ${top + 4}V${top - 22}H${x - 12}V${top + 4}Z`
      : wore === 'cap' ? `M${x - 14} ${top + 10}Q${x} ${top - 14} ${x + 14} ${top + 10}Z` : '';
    return `<g><path d="M${x - 34} 606C${x - 36} ${top + 96} ${x - 32} ${top + 52} ${x} ${top + 42}C${x + 32} ${top + 52} ${x + 36} ${top + 96} ${x + 34} 606Z"/><path d="${head}"/>${over ? `<path d="${over}"/>` : ''}<path class="face" d="M${x - 6} ${top + 17}h3M${x + 4} ${top + 17}h3M${x - 4} ${top + 26}q4 3 8 0"/></g>`;
  }).join('')}</g>`;
}
