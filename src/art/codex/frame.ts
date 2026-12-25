import { INK } from '../palette';
import { hash, rand, type Rand } from '../rough';
import { n2 } from '../ink';
import { HAND_INK, PIGMENT, PRINT, marginNote } from '../plates/frame';
import { drawnAhead } from '../ahead';

/**
 * The Codex's own pictures. The Codex was copied out by practitioners of all three traditions, and
 * each drew in its own manner:
 *
 * - **Natural philosophy** draws as a geometer does: ruled construction, compass arcs with their
 *   centers pricked, points lettered B to K as Llull lettered his wheels, plan and elevation, a
 *   dimension line where a measure matters. Printed ink, with the construction in lapis.
 * - **Alchemy** draws emblems: a vessel, a furnace, a serpent, a small figure at work, in an oval
 *   or a ruled field, washed by hand in oxblood and verdigris.
 * - **Spiritual inquiry** draws what cannot be seen as if it could: spheres, rays of sound, clouds
 *   with something in them, a little gold leaf laid where the light is.
 *
 * A section's headpiece sits under its title, a tradition's emblem at the head of its column, and a
 * slip of paper is pasted into a margin with somebody's other idea on it.
 */

export type Manner = 'philosophy' | 'alchemy' | 'spirit';

/** Each kind of picture and the box it is drawn in. */
export const BOX = {
  /** A section's headpiece, under its title, on the page itself. */
  head: { w: 560, h: 120 },
  /** A tradition's emblem, at the head of its column. */
  emblem: { w: 160, h: 120 },
  /** A slip of other paper pasted into the margin: the slip itself is part of the drawing. */
  slip: { w: 200, h: 150 },
} as const;
export type CodexKind = keyof typeof BOX;

/**
 * The inks of the book: the printed line and the hand that wrote in it. Lines are drawn in these or in
 * the nine inks (`INK`); color laid on by hand is a thin wash of a pigment (`PIGMENT`, with `wash`).
 */
export const CX = {
  print: PRINT,
  hand: HAND_INK,
  /** The paper of a pasted slip: a different stock from the page, a shade cooler or warmer. */
  slipPaper: '#efe6cf',
  slipPaperWarm: '#e6d3a8',
} as const;
export { INK, PIGMENT };

export interface CodexArt {
  kind: CodexKind;
  manner: Manner;
  /** What the picture shows, in a few plain words. */
  label: string;
  /** The drawing, in its kind's box (0 0 w h). Ids, if any, are written with the `§` prefix. */
  draw: (r: Rand) => string;
}

/** Lettering for a figure: a point's letter, Fig., Prop., in the italic of an old geometry. */
export function letter(text: string, x: number, y: number, size = 9, color: string = INK.lapis, anchor: 'start' | 'middle' | 'end' = 'middle'): string {
  return `<text x="${n2(x)}" y="${n2(y)}" text-anchor="${anchor}" font-family="IM Fell English, serif" font-style="italic" font-size="${n2(size)}" fill="${color}">${esc(text)}</text>`;
}

/** A practitioner's pencil note in the picture: `~~words~~` struck through, `|` for a new line. */
export function hand(text: string, x: number, y: number, r: Rand, opts: { rotate?: number; anchor?: 'start' | 'middle' | 'end'; size?: number; color?: string } = {}): string {
  return marginNote(text, x, y, r, { size: 10, color: CX.hand, ...opts });
}

const drawn = new Map<string, string>();

/** The drawing inside one picture, from its own seed: the same every time. */
export function drawCodexInner(id: string, art: CodexArt): string {
  return art.draw(rand(hash(`codex:${id}`)));
}

/** One picture as markup: drawn once, the same way every time, and then reused. */
export function codexSvg(id: string, art: CodexArt, className = ''): string {
  let inner = drawn.get(id);
  if (inner === undefined) {
    inner = drawnAhead.get(`codex:${id}`) ?? drawCodexInner(id, art);
    drawn.set(id, inner);
  }
  const { w, h } = BOX[art.kind];
  return `<svg class="cx-art cx-${art.kind} cx-${art.manner}${className ? ` ${className}` : ''}" data-cx="${id}" viewBox="0 0 ${w} ${h}" aria-hidden="true" stroke-linejoin="round">${inner}</svg>`;
}

function esc(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
