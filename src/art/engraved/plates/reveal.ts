import { hash, rand } from '../../rough';
import { lines } from '../../ink';
import { sub } from '../../motifs';
import { FONT, MARK, PRINT, figLabel, hatchShadow, looseLeaf, manicule, plate, ruled, txt } from '../kit';
import { leafAhead } from '../../ahead';

/**
 * The bag opened, drawn after the prototype's four plates for the moment they never drew: a leaf laid
 * over plate II before the first Measure, as a loose page is laid over a plate. A ruled panel raised off
 * the plate by its hatched shadow; a running head over a double rule; the starting relic, when there is
 * one, as a ruled figure of its own; and a printer's fist at the key.
 *
 * The leaf is the picture; the page sets the type, the stones and the key over it, in the plate's units
 * (src/engraved/reveal-sheet.css), where `REVEAL` puts them.
 */

/** Where the leaf's parts lie, in plate units, from its top left corner. */
export const REVEAL = {
  w: 320,
  h: 200,
  /** The starting relic's figure. */
  relic: { x: 206, y: 50, w: 100, h: 80 },
  key: { x: 216, y: 172, w: 90, h: 16 },
} as const;

const drawn = new Map<string, string>();

/** The leaf under the bag opened: with the starting relic's figure ruled, or without. */
export function egRevealLeaf(relic: boolean): string {
  const key = relic ? 'relic' : 'none';
  const cached = drawn.get(key) ?? leafAhead(`reveal:${key}`);
  if (cached) {
    drawn.set(key, cached);
    return cached;
  }
  const { w: W, h: H } = REVEAL;
  const r = rand(hash('pw-reveal'));
  let out = looseLeaf(0, 0, W, H, r, rand(hash('pw-reveal-leaf')));
  // The running head: the page's board and device on the left, the leaf's own words on the right.
  out += txt(W - 14, 15, 'Before the First Measure', { font: FONT.fellSc, size: 5.4, ls: 0.5, anchor: 'end' });
  out += lines(`M14 19H${W - 14}`, 0.8, PRINT) + lines(`M14 21H${W - 14}`, 0.3, PRINT);
  // A fine rule over the note in the hand, under the heaps.
  out += lines('M14 146.5H196', 0.3, PRINT);
  if (relic) {
    const b = REVEAL.relic;
    // The figure and the fist come in with the relic and the key, once the stones are out.
    out += `<g class="reveal-later">${hatchShadow(b.x, b.y, b.w, b.h, sub(r), 1.4)}${ruled(b.x, b.y, b.w, b.h, { width: 0.7, fill: MARK })}${figLabel(b.x + b.w - 2, b.y - 2, '1')}</g>`;
  }
  const k = REVEAL.key;
  out += `<g class="reveal-later">${manicule(k.x - 4, k.y + k.h / 2, 10, sub(r))}</g>`;
  const svg = plate(W + 4, H + 4, out, { className: 'reveal-plate', preserve: 'none' });
  drawn.set(key, svg);
  return svg;
}
