import { hash, rand } from '../../rough';
import { lines, unique } from '../../ink';
import { sub } from '../../motifs';
import { LEAF, MARK, PRINT, figLabel, foxing, hatchShadow, manicule, marginNote, ruled, txt } from '../kit';

/**
 * The record of an Attempt, as plate VI: drawn after the prototype's four plates (concepts/plate-world.ts)
 * for a page they never drew. A running head over a double rule; the title set large, the reason and the
 * consoling line under it; the record's two pictures as numbered figures; the four headline figures
 * each in a ruled box raised by its hatched shadow, as plate II sets the score; the ledger of smaller
 * counts between two rules; the relics owned; the keys, with a printer's fist at the first; and a note in
 * the hand at the foot.
 *
 * The leaf is the picture; the page sets the type, the pictures, the figures, the medals and the keys over
 * it, in the plate's units (src/engraved/record-sheet.css), where `RECORD` puts them.
 */

const SW = 480;
const SH = 300;

/** Where the record's parts lie on the plate. */
export const RECORD = {
  figures: [{ x: 312, y: 60, w: 66, h: 52 }, { x: 384, y: 60, w: 66, h: 52 }],
  /** The four headline figures, side by side. */
  gauges: { x: 30, y: 124, w: 96, h: 44, gap: 12 },
  ledger: { top: 178, bottom: 206 },
  keys: { y: 256, h: 18, first: { x: 248, w: 104 }, second: { x: 360, w: 90 } },
} as const;

const drawn = new Map<string, string>();

/** The leaf under the record: the Ninth complete, or the board fallen quiet. */
export function egRecordPlate(victory: boolean): string {
  const key = victory ? 'won' : 'lost';
  const cached = drawn.get(key);
  if (cached) return cached;
  const r = rand(hash('pw-record'));
  let out = '';
  out += lines('M30 45H450', 0.8, PRINT) + lines('M30 47H450', 0.3, PRINT);
  // The two pictures, each a figure of its own.
  RECORD.figures.forEach((f, i) => {
    out += hatchShadow(f.x, f.y, f.w, f.h, r, 1.4);
    out += ruled(f.x, f.y, f.w, f.h, { width: 0.7, fill: LEAF });
    out += figLabel(f.x + f.w - 2, f.y - 2, String(i + 1));
  });
  // The four figures that tell the Attempt, each boxed as plate II boxes the score.
  const g = RECORD.gauges;
  for (let i = 0; i < 4; i++) {
    const x = g.x + i * (g.w + g.gap);
    out += hatchShadow(x, g.y, g.w, g.h, r, 1.6);
    out += ruled(x, g.y, g.w, g.h, { width: 0.8, double: true, fill: MARK });
  }
  // The ledger between a rule and a fine one.
  out += lines(`M30 ${RECORD.ledger.top}H450`, 0.5, PRINT) + lines(`M30 ${RECORD.ledger.bottom}H450`, 0.3, PRINT);
  const k = RECORD.keys;
  out += manicule(k.first.x - 4, k.y + k.h / 2, 11, sub(r));

  const note = victory ? 'The lamp is ~~still~~ brighter. I went up to look.' : 'Set them out again ~~tomorrow~~ tonight.';
  const foot = marginNote(note, 30, SH - 16, rand(hash(`pw-record-note-${key}`)), { size: 7, rotate: -1 });
  const lr = rand(hash('pw-record-leaf'));
  const leaf = `<rect width="${SW}" height="${SH}" fill="${LEAF}"/>${foxing(lr, SW, SH)}`
    + `<rect x="4.5" y="4.5" width="${SW - 9}" height="${SH - 9}" rx="3" fill="${MARK}" stroke="#b9a274" stroke-width="0.55"/>`
    + `<path d="M5.7 ${SH - 6}V7.4Q5.7 5.7 7.4 5.7H${SW - 6}" fill="none" stroke="#f8f1de" stroke-width="0.7" opacity="0.9"/>`;
  const number = txt(SW - 14, 13.4, 'Pl. VI.', { italic: true, size: 6.2, anchor: 'end' });
  const svg = unique(`<svg class="record-plate" viewBox="0 0 ${SW} ${SH}" preserveAspectRatio="none" aria-hidden="true" data-engraved="" color="${PRINT}">${leaf}<g color="${PRINT}">${out}</g>${number}${foot}</svg>`);
  drawn.set(key, svg);
  return svg;
}
