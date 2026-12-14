import { hash, rand, type Rand } from '../../rough';
import { EVEN, fill, inEllipse, inPoly, lines, n2, pen, poly, pt, smooth, solid, spline, toneLines, unique } from '../../ink';
import { sub } from '../../motifs';
import { FONT, LEAF, MARK, PRINT, figLabel, foxing, hatchShadow, manicule, marginNote, ruled, stoneFace, txt } from '../kit';

/**
 * The preparation, as plate V: drawn after the prototype's four plates (concepts/plate-world.ts), in
 * their vocabulary, for the screen they never drew. A running head and a title; the boards and the
 * devices laid out as specimens, each in a cell of a dark felt tray like the hand's on plate II, the
 * trays in ruled panels numbered as figures; the note under each tray; the keys, with a printer's fist at
 * the first; a note in the hand at the foot.
 *
 * The leaf is the picture; the page sets the type, the specimens and the keys over it, in the plate's
 * units (src/engraved/preparation-sheet.css), where `PREP` puts them.
 */

const SW = 480;
const SH = 300;

/** Where the page's parts lie on the plate. */
export const PREP = {
  panels: [{ x: 30, y: 90, w: 204, h: 154 }, { x: 246, y: 90, w: 204, h: 154 }],
  /** A tray inside its panel, and its cells: three across, two down. */
  tray: { dx: 8, dy: 18, w: 188, h: 104, pad: 3.5, gap: 2.6 },
  keys: { y: 256, h: 18, first: { x: 262, w: 90 }, second: { x: 360, w: 90 } },
} as const;

/** A cell of a tray, in plate units. */
export function prepCell(panel: number, index: number): { x: number; y: number; w: number; h: number } {
  const p = PREP.panels[panel];
  const t = PREP.tray;
  const w = (t.w - 2 * t.pad - 2 * t.gap) / 3;
  const h = (t.h - 2 * t.pad - t.gap) / 2;
  return { x: p.x + t.dx + t.pad + (index % 3) * (w + t.gap), y: p.y + t.dy + t.pad + Math.floor(index / 3) * (h + t.gap), w, h };
}

/** A tray of six cells lined in dark felt: close level lines between the cells, the cells left pale. */
function tray(panel: number, r: Rand): string {
  const p = PREP.panels[panel];
  const t = PREP.tray;
  const x = p.x + t.dx;
  const y = p.y + t.dy;
  const cells = Array.from({ length: 6 }, (_, i) => prepCell(panel, i));
  const inCell = (px: number, py: number) => cells.find((c) => px > c.x && px < c.x + c.w && py > c.y && py < c.y + c.h);
  let out = `<rect x="${x}" y="${y}" width="${t.w}" height="${t.h}" fill="${MARK}"/>`;
  out += toneLines([x, y, t.w, t.h], 0, 0.75, (px, py) => {
    const c = inCell(px, py);
    if (!c) return 0.62;
    // Each cell is sunk a little: its top and left edges in shadow.
    return px - c.x < 2.6 || py - c.y < 2.6 ? 0.4 : 0.03;
  }, { r: sub(r) });
  out += `<rect x="${x}" y="${y}" width="${t.w}" height="${t.h}" fill="none" stroke="${PRINT}" stroke-width="0.9"/>`;
  for (const c of cells) out += `<rect x="${n2(c.x)}" y="${n2(c.y)}" width="${n2(c.w)}" height="${n2(c.h)}" fill="none" stroke="${PRINT}" stroke-width="0.3"/>`;
  return out;
}

/** The bag, shut, with three stones let out of it beside the title. */
function bag(cx: number, cy: number, r: Rand): string {
  const s = 1;
  const P = (x: number, y: number) => pt(cx + (x - 37) * s, cy + (y - 225) * s);
  const shape = spline([P(34, 236), P(24, 229), P(26, 216), P(36, 212), P(48, 217), P(50, 229), P(42, 237)], 4);
  let out = lines(fill(inEllipse(cx + 3, cy + 12.6, 17, 2.6), [cx - 15, cy + 9, 36, 7], 0, 0.6, { r }), 0.3, PRINT);
  out += `<path d="${poly(shape, true)}" fill="${MARK}"/>`;
  out += toneLines([cx - 18, cy - 18, 36, 36], 80, 0.8, (x, y) => (inPoly(shape)(x, y) ? 0.2 + 0.55 * smooth(cx - 10, cx + 14, x + (y - cy) * 0.3) : 0), { r: sub(r), wave: 0.2 });
  out += solid(pen([...shape, shape[0]], 0.7, { profile: EVEN, min: 0.8, r }), PRINT);
  const neck = P(34, 213);
  out += `<path d="M${n2(neck.x)} ${n2(neck.y)}l-3.4 -5.8l4.6 1.8l2.8 -3l1.2 4.1l4.6 -1.2l-3 4.6z" fill="${MARK}" stroke="${PRINT}" stroke-width="0.5"/>`;
  out += lines(`M${n2(neck.x - 1.6)} ${n2(neck.y + 1.2)}q5.8 1.8 11.5 -0.7`, 0.9, PRINT);
  // The drawstring, loose, and three stones out on the leaf.
  out += lines(`M${n2(neck.x + 8)} ${n2(neck.y + 0.6)}c4 1 6 6 3 9s-1 6 3 7`, 0.45, PRINT);
  const sr = sub(r);
  out += stoneFace(cx + 22, cy + 9, 4.2, 'red', sr) + stoneFace(cx + 31, cy + 10.6, 4.2, 'blue', sr) + stoneFace(cx + 26.5, cy + 3, 4.2, 'green', sr);
  return out;
}

let drawn = '';

/** The leaf under the preparation. */
export function egPreparationPlate(): string {
  if (drawn) return drawn;
  const r = rand(hash('pw-preparation'));
  let out = '';
  // The running head: the page's word on the left, the leaf's on the right; a heavy rule and a fine one.
  out += txt(450, 40, 'Before the First Measure', { font: FONT.fellSc, size: 6, ls: 0.6, anchor: 'end' });
  out += lines('M30 45H450', 0.8, PRINT) + lines('M30 47H450', 0.3, PRINT);
  out += bag(384, 71, r);
  // The two trays, each in its numbered panel, raised off the leaf by its shadow.
  PREP.panels.forEach((p, i) => {
    out += hatchShadow(p.x, p.y, p.w, p.h, r, 1.6);
    out += ruled(p.x, p.y, p.w, p.h, { width: 0.8 });
    out += figLabel(p.x + p.w - 2, p.y - 2, String(i + 1));
    out += txt(p.x + p.w / 2, p.y + 12, i === 0 ? 'The Boards' : 'The Devices', { font: FONT.fellSc, size: 6, anchor: 'middle', ls: 0.6 });
    out += tray(i, r);
    // Under the tray, a fine rule over the note.
    out += lines(`M${p.x + 30} ${p.y + 126.5}H${p.x + p.w - 30}`, 0.3, PRINT);
  });
  // The fist at the first key.
  const k = PREP.keys;
  out += manicule(k.first.x - 4, k.y + k.h / 2, 11, sub(r));

  const foot = marginNote('I have tried them all. ~~Twice.~~ Most of them twice.', 30, SH - 18, rand(hash('pw-preparation-note')), { size: 7, rotate: -1 });
  const lr = rand(hash('pw-preparation-leaf'));
  const leaf = `<rect width="${SW}" height="${SH}" fill="${LEAF}"/>${foxing(lr, SW, SH)}`
    + `<rect x="4.5" y="4.5" width="${SW - 9}" height="${SH - 9}" rx="3" fill="${MARK}" stroke="#b9a274" stroke-width="0.55"/>`
    + `<path d="M5.7 ${SH - 6}V7.4Q5.7 5.7 7.4 5.7H${SW - 6}" fill="none" stroke="#f8f1de" stroke-width="0.7" opacity="0.9"/>`;
  const number = txt(SW - 14, 13.4, 'Pl. V.', { italic: true, size: 6.2, anchor: 'end' });
  drawn = unique(`<svg class="preparation-plate" viewBox="0 0 ${SW} ${SH}" preserveAspectRatio="none" aria-hidden="true" data-engraved="" color="${PRINT}">${leaf}<g color="${PRINT}">${out}</g>${number}${foot}</svg>`);
  return drawn;
}
