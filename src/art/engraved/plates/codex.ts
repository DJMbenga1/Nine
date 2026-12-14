import { hash, rand } from '../../rough';
import { lines, n2, smooth, toneLines, unique } from '../../ink';
import { sub } from '../../motifs';
import { FONT, LEAF, MARK, PRINT, foxing, manicule, marginNote, txt } from '../kit';

/**
 * The Codex, as plate VIII: drawn after the prototype's four plates (concepts/plate-world.ts) for the
 * book they only ever showed shut on the study's table. It lies open across the leaf as the Omen's book
 * does on plate IV, the gutter shaded down the middle and the edges of its many leaves showing at either
 * side. The left page is its front matter: a running head over a heavy rule and a fine one, the title,
 * the contents, the line where a reader writes what they are looking for, the key that shuts it, and a
 * note in the hand at the foot. The right page is the text, read down through a frame that stays where
 * it is: the margin ruled for the copyists' notes and a double rule at the foot.
 *
 * The leaf is the picture; the page sets the type, the contents, the find and the text over it, in the
 * plate's units (src/engraved/codex-sheet.css), where `CODEX` puts them.
 */

const SW = 480;
const SH = 300;

/** Where the spread's parts lie on the plate. */
export const CODEX = {
  /** The gutter, down the middle of the leaf. */
  gutter: 240,
  /** The left page's measure. */
  left: { x: 30, w: 192 },
  /** The frame the text is read through, on the right page; its running head sits inside its top. */
  reading: { x: 258, y: 32, w: 198, h: 242 },
  /** The right page's measure, the left page's mirrored across the gutter: its running head and the rules at its foot. */
  right: { x: 258, w: 192 },
  /** The measure of the text, from the right page's edge to short of the margin's ruled line. */
  column: 135,
  /** The ruled line the copyists wrote their notes beyond. */
  margin: 396,
} as const;

let drawn = '';

/**
 * The leaves under the open book's two pages: a few fine lines at each outer edge, closer toward the
 * binding. They begin below the plate's number, which is printed in the corner above them.
 */
function foreEdge(x: number, dir: 1 | -1): string {
  let d = '';
  for (let i = 0; i < 5; i++) {
    const xx = x + dir * (i * 0.95 + i * i * 0.08);
    d += `M${n2(xx)} ${n2(18 + i * 0.7)}V${n2(SH - 18 - i * 0.7)}`;
  }
  return lines(d, 0.28, PRINT);
}

/** The leaf under the Codex. */
export function egCodexPlate(): string {
  if (drawn) return drawn;
  const r = rand(hash('pw-codex'));
  const G = CODEX.gutter;
  const L = CODEX.left;
  let out = '';
  // The book open across the leaf: the gutter down the middle, and the edges of the leaves at either side.
  out += toneLines([G - 22, 8, 44, SH - 16], 90, 1.3, (x) => 0.38 * (1 - smooth(0, 20, Math.abs(x - G))), { r: sub(r) });
  out += lines(`M${G} 8V${SH - 8}`, 0.6, PRINT);
  out += foreEdge(9.5, 1) + foreEdge(SW - 9.5, -1);

  // The left page: the running head, the book on the left and the page on the right, over a heavy rule and a fine one.
  out += txt(L.x, 40, 'Ninefold', { font: FONT.fellSc, size: 6, ls: 0.6 });
  out += txt(L.x + L.w, 40, 'Contents', { font: FONT.fellSc, size: 6, ls: 0.6, anchor: 'end' });
  out += lines(`M${L.x} 45H${L.x + L.w}`, 0.8, PRINT) + lines(`M${L.x} 47H${L.x + L.w}`, 0.3, PRINT);
  // A fine rule under the contents.
  out += lines(`M${L.x} 212H${L.x + L.w}`, 0.3, PRINT);

  // The right page: the margin ruled for notes, and the frame's foot, a fine rule over a heavy one.
  const R = CODEX.reading;
  const P = CODEX.right;
  out += lines(`M${CODEX.margin} ${R.y + 18}V${R.y + R.h}`, 0.3, PRINT);
  out += lines(`M${P.x} ${R.y + R.h + 1.6}H${P.x + P.w}`, 0.3, PRINT) + lines(`M${P.x} ${R.y + R.h + 3.6}H${P.x + P.w}`, 0.8, PRINT);

  const foot = marginNote('I have read it ~~twice~~ nine times.', L.x, SH - 16, rand(hash('pw-codex-note')), { size: 7, rotate: -1 });
  const lr = rand(hash('pw-codex-leaf'));
  const leaf = `<rect width="${SW}" height="${SH}" fill="${LEAF}"/>${foxing(lr, SW, SH)}`
    + `<rect x="4.5" y="4.5" width="${SW - 9}" height="${SH - 9}" rx="3" fill="${MARK}" stroke="#b9a274" stroke-width="0.55"/>`
    + `<path d="M5.7 ${SH - 6}V7.4Q5.7 5.7 7.4 5.7H${SW - 6}" fill="none" stroke="#f8f1de" stroke-width="0.7" opacity="0.9"/>`;
  const number = txt(SW - 14, 13.4, 'Pl. VIII.', { italic: true, size: 6.2, anchor: 'end' });
  drawn = unique(`<svg class="codex-plate" viewBox="0 0 ${SW} ${SH}" preserveAspectRatio="none" aria-hidden="true" data-engraved="" color="${PRINT}">${leaf}<g color="${PRINT}">${out}</g>${number}${foot}</svg>`);
  return drawn;
}

let fist = '';

/**
 * The printer's fist that points, in the contents, at the part being read, as a picture the stylesheet
 * can lay beside any line: a `url()` for a custom property. It points right, its fingertip at the right
 * edge of a box 22 by 8, its cuff at the left.
 */
export function egCodexFist(): string {
  if (fist) return fist;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 22 8" color="${PRINT}">${manicule(13.2, 4, 10, rand(hash('pw-codex-fist')))}</svg>`;
  const data = encodeURIComponent(svg).replace(/'/g, '%27').replace(/\(/g, '%28').replace(/\)/g, '%29');
  fist = `url(data:image/svg+xml,${data})`;
  return fist;
}
