import { rand, hash } from '../../rough';
import { n2, unique } from '../../ink';
import { sub } from '../../motifs';
import type { OmenId } from '../../../game/types';
import { OMEN_DEFS } from '../../../game/omens';
import { FONT, PRINT, manicule, marginNote, openBook, para, plate, plateLeaf, tissueGuard } from '../kit';
import { hatchShadow } from './proto';

/**
 * An Omen announced, as the prototype's plate IV (concepts/plate-world.ts, omen()): a book open across
 * the leaf, the Omen set in type on the left page and its plate tipped in on the right, under a tissue
 * guard half turned back. It is drawn by the prototype's code from the prototype's seed, so the Black
 * Sun's spread is the prototype's picture.
 *
 * The page sets the left page's type, its box and its key live, where the prototype set them, and the
 * Omen's own plate (src/art/plates) lies between the two drawings made here: `under`, the leaf with its
 * gutter, the plate's shadow, the note at the foot and the plate's number; and `over`, the tissue, which
 * lies on the plate. The prototype's parts that the page sets live are still drawn here, in its order,
 * and set aside, so every hatch the plate keeps is cut as the prototype cut it.
 */

const SW = 480;
const SH = 300;
/** The gutter, and where the left page's type starts. */
const G = 238;
const X0 = 30;

/** Where an Omen's plate is tipped in on the right page, in plate units: one alone as the prototype set it, two side by side. */
export function omenPlateBoxes(count: number): { x: number; y: number; w: number; h: number }[] {
  if (count <= 1) {
    const w = 196;
    const h = (w * 262) / 200;
    return [{ x: G + (SW - G - w) / 2 + 2, y: (SH - h) / 2 + 2, w, h }];
  }
  const gap = 10;
  const w = Math.min(196, (SW - G - 24 - gap * (count - 1)) / count);
  const h = (w * 262) / 200;
  return Array.from({ length: count }, (_, i) => ({ x: G + 14 + i * (w + gap), y: (SH - h) / 2 + 2, w, h }));
}

interface Spread { under: string; over: string; fist: string }
const cache = new Map<string, Spread>();

/**
 * The spread for these Omens: the leaf under the plate, the tissue over it, and the printer's fist that
 * points at the key. The prototype drew the Black Sun's; another Omen's is cut the same way, the caption
 * through its tissue naming it.
 */
export function egOmenSpread(ids: readonly OmenId[]): Spread {
  const key = ids.join('+');
  const known = cache.get(key);
  if (known) return known;
  const r = rand(hash('pw-omen'));
  let under = '';
  let over = '';
  // The book open across the leaf: the gutter down the middle.
  under += openBook(G, r);
  // The left page's type, its box and its key are the page's. The key's shadow and the fist are cut
  // where the prototype cut them for the Black Sun, whose observation sets how far down they fall.
  const obs = para(X0, 101, OMEN_DEFS['black-sun'].observation, 64, { font: FONT.garamond, italic: true, size: 6.6, lead: 9 });
  const ky = obs.end + 14 + 62;
  hatchShadow(X0 + 28, ky, 136, 20, r);
  const fx = X0 + 14;
  const fy = ky + 10;
  const fist = `<svg class="omen-fist" viewBox="${n2(fx - 16)} ${n2(fy - 5)} 28 10" aria-hidden="true" data-engraved="">${manicule(fx, fy, 12, sub(r))}</svg>`;

  // The right page: each plate tipped in, and over the first its tissue guard, half turned back.
  const boxes = omenPlateBoxes(ids.length);
  boxes.forEach((b, i) => { under += hatchShadow(b.x, b.y, b.w, b.h, i === 0 ? r : sub(r), 1.4); });
  const { x: px, y: py, w: pw, h: ph } = boxes[0];
  // The tissue: thin paper bound in at the gutter side, lying over the left of the plate, its free
  // edge lifted and curling back so the picture can be seen.
  over += tissueGuard(boxes[0], 'left', r, { at: 0.2, bow: 6 });
  // Through the tissue, the caption printed on its other side, backwards.
  over += `<text transform="translate(${n2(px + pw * 0.1)} ${n2(py + ph * 0.5)}) rotate(-90) scale(-1 1)" font-family="${FONT.fell}" font-style="italic" font-size="${n2(5.4 * (pw / 196))}" fill="${PRINT}" opacity="0.32" text-anchor="middle">${OMEN_DEFS[ids[0]].name}, as it was painted.</text>`;

  const foot = marginNote('Do not lift the tissue ~~at night~~ at all.', X0, SH - 18, rand(31), { size: 7, rotate: -1 });
  const spread = {
    under: plateLeaf('omen-under', 'Pl. IV.', under, foot, rand(9)),
    over: plate(SW, SH, `<g color="${PRINT}">${over}</g>`, { className: 'omen-over', preserve: 'none' }),
    fist: unique(fist),
  };
  cache.set(key, spread);
  return spread;
}
