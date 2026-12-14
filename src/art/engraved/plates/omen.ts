import { rand, hash, type Pt } from '../../rough';
import { fill, inPoly, lines, n2, poly, pt, smooth, toneLines, unique } from '../../ink';
import { sub } from '../../motifs';
import type { OmenId } from '../../../game/types';
import { OMEN_DEFS } from '../../../game/omens';
import { FONT, LEAF, MARK, PRINT, foxing, manicule, marginNote, para, txt } from '../kit';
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
  under += toneLines([G - 22, 8, 44, SH - 16], 90, 1.3, (x) => 0.38 * (1 - smooth(0, 20, Math.abs(x - G))), { r: sub(r) });
  under += lines(`M${G} 8V${SH - 8}`, 0.6, PRINT);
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
  const edge = (t: number) => pt(px + pw * 0.2 + Math.sin(t * Math.PI) * 6 + t * 4, py - 2 + t * (ph + 4));
  const tissue: Pt[] = [pt(px - 3, py - 2), ...Array.from({ length: 13 }, (_, i) => edge(i / 12)), pt(px - 3, py + ph + 2)];
  over += `<path d="${poly(tissue, true)}" fill="#f6efdc" opacity="0.74"/>`;
  // Its free edge, turned back on itself along the top: the underside shows, a little darker.
  const curl: Pt[] = [edge(0), pt(edge(0).x + 14, py - 2), edge(0.16)];
  over += `<path d="${poly(curl, true)}" fill="#f8f2e2"/>` + toneLines([edge(0).x - 2, py - 3, 20, ph * 0.2], 60, 1, (x, yy) => (inPoly(curl)(x, yy) ? 0.22 : 0), { r: sub(r) });
  over += lines(poly([...curl, curl[0]]), 0.4, PRINT, ' opacity="0.7"');
  over += lines(poly(Array.from({ length: 13 }, (_, i) => edge(i / 12))), 0.4, PRINT, ' opacity="0.5"');
  // The edge's shadow on the plate, in a few short lines.
  over += lines(fill((x, yy) => { const e = edge((yy - py + 2) / (ph + 4)); return x > e.x && x < e.x + 2.2; }, [px + pw * 0.2, py, 16, ph], 80, 0.9, { r }), 0.3, PRINT, ' opacity="0.5"');
  // Through the tissue, the caption printed on its other side, backwards.
  over += `<text transform="translate(${n2(px + pw * 0.1)} ${n2(py + ph * 0.5)}) rotate(-90) scale(-1 1)" font-family="${FONT.fell}" font-style="italic" font-size="${n2(5.4 * (pw / 196))}" fill="${PRINT}" opacity="0.32" text-anchor="middle">${OMEN_DEFS[ids[0]].name}, as it was painted.</text>`;

  const foot = marginNote('Do not lift the tissue ~~at night~~ at all.', X0, SH - 18, rand(31), { size: 7, rotate: -1 });
  const lr = rand(9);
  const leaf = `<rect width="${SW}" height="${SH}" fill="${LEAF}"/>${foxing(lr, SW, SH)}`
    + `<rect x="4.5" y="4.5" width="${SW - 9}" height="${SH - 9}" rx="3" fill="${MARK}" stroke="#b9a274" stroke-width="0.55"/>`
    + `<path d="M5.7 ${SH - 6}V7.4Q5.7 5.7 7.4 5.7H${SW - 6}" fill="none" stroke="#f8f1de" stroke-width="0.7" opacity="0.9"/>`;
  const number = txt(SW - 14, 13.4, 'Pl. IV.', { italic: true, size: 6.2, anchor: 'end' });
  const open = (cls: string) => `<svg class="${cls}" viewBox="0 0 ${SW} ${SH}" preserveAspectRatio="none" aria-hidden="true" data-engraved="" color="${PRINT}">`;
  const spread = {
    under: unique(`${open('omen-under')}${leaf}<g color="${PRINT}">${under}</g>${number}${foot}</svg>`),
    over: unique(`${open('omen-over')}<g color="${PRINT}">${over}</g></svg>`),
    fist: unique(fist),
  };
  cache.set(key, spread);
  return spread;
}
