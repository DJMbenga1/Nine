import { ENGRAVED } from '../edition';
import type { Ink } from '../copyists';
import { HAND } from '../copyists';
import type { Author } from '../game/disputeList';
import { boardOf, type BoardGeometry } from '../game/board';
import type { Color } from '../game/types';
import { M, cutout, rectPath } from './bellwork';
import { n2 } from './ink';

/**
 * The pictures of The Three Copyists: their marks, their pages, the paper board they are laid on, the
 * drop on the quill and the cover the Shopkeeper made. Every ink has a shape as well as a color.
 */

export const INKS: Record<Author, string> = { a: '#6d4a22', b: '#96281d', c: '#24508a' };
const DYE: Record<Color, string> = { red: '#a53a2c', blue: '#3f6d9c', green: '#4d7d58', prismatic: '#8a7a9c' };

/** A hand's own mark, in a 12 by 12 box. */
export function handShape(hand: Author): string {
  if (hand === 'a') return '<path d="M2.4 2.6L9.7 2.2L9.5 9.6L2.2 9.8Z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>';
  if (hand === 'b') return '<path d="M6.2 1.9C9 1.8 10.3 4 10.1 6.2C9.9 8.7 8 10.2 5.8 10.1C3.4 10 1.8 8.2 1.9 5.8C2 3.5 3.8 2 6.6 2.1" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>';
  return '<path d="M1.4 7.2Q5 5.4 10 5.7M7 2.8L10.3 5.7L7.4 9.2" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>';
}

export const handMark = (hand: Author, label = '') =>
  `<svg class="hand-mark" data-engraved="true" viewBox="0 0 12 12" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'}>${handShape(hand)}</svg>`;

/** A small colored shape, as a stone of that color is cut. */
export function dyed(color: Color, x: number, y: number, r: number): string {
  const fill = `fill="${DYE[color]}" stroke="#241911" stroke-width="${n2(r * 0.14)}"`;
  if (color === 'red') return `<circle cx="${n2(x)}" cy="${n2(y)}" r="${n2(r)}" ${fill}/>`;
  if (color === 'blue') return `<path d="${rectPath(x - r * 0.9, y - r * 0.9, r * 1.8, r * 1.8)}" ${fill}/>`;
  const six = Array.from({ length: 6 }, (_, i) => `${n2(x + Math.sin((i * Math.PI) / 3) * r * 1.08)} ${n2(y - Math.cos((i * Math.PI) / 3) * r * 1.08)}`);
  return `<path d="M${six.join('L')}Z" ${fill}/>`;
}

export function grooves(board: BoardGeometry, dots = true): string {
  const lines = board.connections.map(([a, b]) => `M${n2(board.points[a].x)} ${n2(board.points[a].y)}L${n2(board.points[b].x)} ${n2(board.points[b].y)}`).join('');
  return `<path d="${lines}" fill="none" stroke="#5d4a33" stroke-width=".55" stroke-linecap="round"/>`
    + (dots ? board.points.map((p) => `<circle cx="${n2(p.x)}" cy="${n2(p.y)}" r="1.25" fill="#5d4a33"/>`).join('') : '');
}

export interface Sheets {
  /** Rings, in brown. */
  a?: readonly number[];
  /** Colors, in red ink. */
  b?: Readonly<Record<number, Color>>;
  /** An arrow, in blue. */
  c?: { from: number | null; to: number; color: Color };
}

/** Any of the three pages over the paper board. */
export function sheetArt(sheets: Sheets, label: string): string {
  const board = boardOf('classic');
  const at = (i: number) => board.points[i];
  let art = grooves(board);
  if (sheets.b) art += `<g>${Object.entries(sheets.b).map(([i, color]) => dyed(color, at(+i).x, at(+i).y, 2.9)).join('')}</g>`;
  if (sheets.a) art += `<g fill="none" stroke="${INKS.a}" stroke-width="1">${sheets.a.map((i) => `<path d="${rectPath(at(i).x - 4.6, at(i).y - 4.6, 9.2, 9.2)}"/>`).join('')}</g>`;
  if (sheets.c) {
    const to = at(sheets.c.to);
    // A stone from the hand comes in from off the board.
    const from = sheets.c.from === null ? { x: to.x < 50 ? to.x - 15 : to.x + 15, y: to.y + 15 } : at(sheets.c.from);
    const long = Math.hypot(to.x - from.x, to.y - from.y);
    const u = { x: (to.x - from.x) / long, y: (to.y - from.y) / long };
    const tip = { x: to.x - u.x * 2.2, y: to.y - u.y * 2.2 };
    const barb = (s: number) => `${n2(tip.x - u.x * 3.4 - u.y * 2.3 * s)} ${n2(tip.y - u.y * 3.4 + u.x * 2.3 * s)}`;
    art += `<path d="M${n2(from.x)} ${n2(from.y)}L${n2(tip.x)} ${n2(tip.y)}M${barb(1)}L${n2(tip.x)} ${n2(tip.y)}L${barb(-1)}" fill="none" stroke="${INKS.c}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>${dyed(sheets.c.color, from.x, from.y, 2)}`;
  }
  return `<svg class="copy-sheet" data-engraved="true" viewBox="0 0 100 100" role="img" aria-label="${label}">${art}</svg>`;
}

/* ───────────── the quill in the study ───────────── */

/** On the desk to the left of the inkwell, clear of the Codex, in each scene's own units. */
const DROP = ENGRAVED ? { x: 455, y: 622, s: 1.5 } : { x: 412, y: 586, s: 1.3 };

/** The ink on the quill: a drop, and beside it the mark of the hand it belongs to. */
export function quillDrop(ink: Ink, dripping: boolean): string {
  const hand: Author | null = dripping && ink === 'all' ? 'a' : ink === 'all' ? null : ink;
  if (!hand) return '<g class="quill-drop"></g>';
  const { x, y, s } = DROP;
  // On the painted room's dark desk the ink needs a light edge to be seen.
  const rim = ENGRAVED ? M.line : M.leaf;
  return `<g class="quill-drop${dripping ? ' dripping' : ''}" data-toy="quill" transform="translate(${x} ${y}) scale(${s})" style="color:${INKS[hand]}"><title>${HAND[hand].ink} ink</title>
    <path class="ink-pool" d="M-9 14C-10 9 8 8 10 13C13 18 -8 20 -9 14Z" fill="currentColor" stroke="${rim}" stroke-width=".9"/>
    <path class="ink-bead" d="M0 -9C4 -3 5 0 5 3A5 5 0 0 1 -5 3C-5 0 -4 -3 0 -9Z" fill="currentColor" stroke="${rim}" stroke-width=".9"/>
    <g transform="translate(15 2) scale(1.25)">${cutout('M-2.5 -2.5H14.5V14.5H-2.5Z', M.leaf, 0.7)}${handShape(hand)}</g></g>`;
}

/* ───────────── the cover ───────────── */

/** The bound book, for the examination table: a plain cover with the three marks and one place left. */
export function coverArt(title: string): string {
  const mark = (hand: Author, x: number) => `<g transform="translate(${x} 96) scale(2.1)" style="color:${INKS[hand]}">${handShape(hand)}</g>`;
  return `<svg class="bell-art" data-engraved="true" viewBox="0 0 220 152" role="img" aria-label="${title}">
    ${cutout('M4 4H216V148H4Z', M.cloth, 2)}<path d="M26 4V148M14 4V148" stroke="${M.line}" stroke-width="1.1"/>
    ${cutout('M46 20H200V82H46Z', M.leaf, 1.4)}
    <text x="123" y="47" text-anchor="middle" font-family="'IM Fell English', serif" font-size="18" fill="${M.line}">The Three</text>
    <text x="123" y="69" text-anchor="middle" font-family="'IM Fell English', serif" font-size="18" fill="${M.line}">Copyists</text>
    ${mark('a', 56)}${mark('b', 92)}${mark('c', 128)}<path d="M164 121H192" stroke="${M.line}" stroke-width="1.6"/></svg>`;
}
