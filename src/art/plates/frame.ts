import { INK } from '../palette';
import { hash, rand, type Rand } from '../rough';
import { n2, stipple, dots } from '../ink';

/**
 * An Omen's plate: an engraving printed on its own leaf and tipped into the book, the way plates
 * were in the natural histories. The leaf is a little paler than the page; the copper plate pressed a
 * shallow mark into it; the picture sits in one ruled border; the plate's number is cut above it;
 * and somebody has written in the margin.
 *
 * Every plate is drawn in ink, with at most one color laid on afterward by hand (its accent), and
 * one thing in it that ought not to be there.
 */

export const LEAF = { w: 200, h: 262 } as const;
/** The picture, inside its border. Plates draw in these coordinates. */
export const IMG = { x: 14, y: 20, w: 172, h: 200 } as const;
export const IMG_R = IMG.x + IMG.w;
export const IMG_B = IMG.y + IMG.h;

/** The colors a hand might have laid on a plate: pigments, each one thin. */
export const PIGMENT = {
  ochre: '#c58f32',
  vermilion: '#c4492d',
  rose: '#c86a4f',
  oxblood: INK.oxblood,
  lapis: '#3f6c9b',
  verdigris: '#3f8268',
  gilt: '#d2aa4d',
  copper: '#b5653a',
  ash: INK.ash,
} as const;
export type Pigment = keyof typeof PIGMENT;

/** The ink a plate is printed in: not quite black, as old ink never is. */
export const PRINT = '#1d1610';
/** The margin hand's ink: browner, and thinner. */
export const HAND_INK = '#5a3d26';
const LEAF_PAPER = '#efe5ca';
const MARK_PAPER = '#e9ddbf';

export interface PlateDef {
  /** The engraving, in IMG coordinates on the 200 × 262 leaf. */
  draw: (r: Rand, accent: string) => string;
  accent: Pigment;
  /** Drawn over the border and the margin, unclipped: something that will not stay in the picture. It is printed with the picture. */
  over?: (r: Rand, accent: string) => string;
  /** Added afterward in pencil, over the border and the margin, unclipped: an arrow, a tally. It goes in with the margin note, last. */
  pencil?: (r: Rand, accent: string) => string;
  /** Where the margin note sits, if the plate has one, and how it is written. */
  note?: { x?: number; y?: number; rotate?: number; anchor?: 'start' | 'middle' | 'end'; size?: number };
  /** The margin note's words while the plate is being drawn; they move to PLATE_NOTES in lore.ts. */
  draftNote?: string;
}

const ROMAN: [number, string][] = [[10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
export function numeral(n: number): string {
  let out = '';
  for (const [v, s] of ROMAN) while (n >= v) { out += s; n -= v; }
  return out;
}

/**
 * A margin note in the hand font. `~~words~~` are struck through, as a correction; the rest is
 * written plainly. Lines break at `|`.
 */
export function marginNote(text: string, x: number, y: number, r: Rand, opts: { rotate?: number; anchor?: 'start' | 'middle' | 'end'; size?: number; color?: string } = {}): string {
  const size = opts.size ?? 7.4;
  const color = opts.color ?? HAND_INK;
  const anchor = opts.anchor ?? 'start';
  const rows = text.split('|');
  let out = '';
  let strikes = '';
  rows.forEach((row, i) => {
    const yy = y + i * size * 1.05;
    const parts = row.split(/(~~[^~]+~~)/).filter(Boolean);
    let spans = '';
    for (const part of parts) {
      const struck = part.startsWith('~~');
      const words = struck ? part.slice(2, -2) : part;
      spans += struck ? `<tspan class="struck">${esc(words)}</tspan>` : `<tspan>${esc(words)}</tspan>`;
    }
    out += `<text x="${n2(x)}" y="${n2(yy)}" text-anchor="${anchor}">${spans}</text>`;
    // A strike can't be measured in a string, so it is drawn by estimate: Caveat runs about 0.4 em a letter.
    let cursor = anchor === 'start' ? x : anchor === 'end' ? x - row.replace(/~~/g, '').length * size * 0.36 : x - (row.replace(/~~/g, '').length * size * 0.36) / 2;
    for (const part of parts) {
      const struck = part.startsWith('~~');
      const words = struck ? part.slice(2, -2) : part;
      const w = words.length * size * 0.36;
      if (struck) {
        const y0 = yy - size * 0.28 + (r() - 0.5) * 0.6;
        strikes += `M${n2(cursor - 1)} ${n2(y0 + 0.4)}Q${n2(cursor + w / 2)} ${n2(y0 - 0.9)} ${n2(cursor + w + 1)} ${n2(y0 + (r() - 0.5) * 0.8)}`;
      }
      cursor += w;
    }
  });
  const rot = opts.rotate ?? (r() - 0.5) * 3;
  return `<g class="plate-note" transform="rotate(${n2(rot)} ${n2(x)} ${n2(y)})" fill="${color}" font-family="Caveat, cursive" font-size="${size}">${out}<path d="${strikes}" fill="none" stroke="${color}" stroke-width="0.6" stroke-linecap="round"/></g>`;
}

function esc(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/** Foxing: a few brown spots where the paper has aged, never many. */
function foxing(r: Rand): string {
  let d = '';
  const spots = 2 + Math.floor(r() * 3);
  for (let i = 0; i < spots; i++) {
    const nearEdge = r() < 0.7;
    const x = nearEdge ? (r() < 0.5 ? 3 + r() * 10 : LEAF.w - 3 - r() * 10) : 10 + r() * 180;
    const y = 6 + r() * (LEAF.h - 12);
    d += stipple(x, y, 1.2 + r() * 2, 1 + r() * 2, 6 + Math.floor(r() * 8), r, 1.8);
  }
  return dots(d, 0.55, '#a9824f', ' opacity="0.35"');
}

/**
 * The leaf with its plate printed on it. `seed` varies only the paper (its spots and the slight
 * skew of the impression); the picture is the plate's own.
 */
export function leaf(def: PlateDef, plateNo: number, note: string | undefined, label: string, className = 'omen-plate', seed = 0): string {
  const accent = PIGMENT[def.accent];
  const r = rand(hash(`plate-${plateNo}`) + seed);
  const paper = rand(hash(`leaf-${plateNo}`) + seed * 7919);
  const skew = (paper() - 0.5) * 0.5;
  const picture = def.draw(r, accent);
  const over = def.over ? `<g class="plate-over">${def.over(r, accent)}</g>` : '';
  const pencil = def.pencil ? `<g class="plate-pencil">${def.pencil(r, accent)}</g>` : '';
  const no = `Pl. ${numeral(plateNo)}.`;
  const n = def.note ?? {};
  const noteMark = note ? marginNote(note, n.x ?? IMG.x + 2, n.y ?? IMG_B + 15, rand(plateNo * 13 + 5), { rotate: n.rotate, anchor: n.anchor, size: n.size }) : '';
  return `<svg class="${className}" viewBox="0 0 ${LEAF.w} ${LEAF.h}" role="img" aria-label="${esc(label)}">
<defs><clipPath id="§img"><rect x="${IMG.x}" y="${IMG.y}" width="${IMG.w}" height="${IMG.h}"/></clipPath></defs>
<rect class="leaf" width="${LEAF.w}" height="${LEAF.h}" fill="${LEAF_PAPER}"/>
${foxing(paper)}
<g transform="rotate(${n2(skew)} 100 131)">
<rect class="plate-mark" x="6" y="6" width="188" height="250" rx="2.4" fill="${MARK_PAPER}" stroke="#b9a274" stroke-width="0.55"/>
<path d="M7.2 254.6V8.6Q7.2 7.2 8.6 7.2H192.6" fill="none" stroke="#f8f1de" stroke-width="0.7" opacity="0.9"/>
<g class="picture" clip-path="url(#§img)" color="${PRINT}">${picture}</g>
<rect x="${IMG.x}" y="${IMG.y}" width="${IMG.w}" height="${IMG.h}" fill="none" stroke="${PRINT}" stroke-width="0.85"/>
<text x="${IMG_R}" y="${IMG.y - 4.6}" text-anchor="end" font-family="IM Fell English, serif" font-style="italic" font-size="6.6" fill="${PRINT}">${no}</text>
${over}${pencil}
</g>
${noteMark}
</svg>`;
}
