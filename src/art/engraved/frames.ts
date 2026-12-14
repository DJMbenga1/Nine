import { rand } from '../rough';
import { dots, n2, stipple } from '../ink';
import { MARK, PRINT } from './kit';

/**
 * The engraved edition's frames, for the stylesheet: each an SVG made to be cut into nine pieces by
 * `border-image`, so any box on the page can be printed as a slip, a ruled panel or a moulded frame at
 * whatever size it is laid out, without changing the page's markup.
 *
 * Each frame's edges repeat in whole steps (`round`), so its hatching never stretches: the middle of
 * every edge is a whole number of the hatching's steps long.
 *
 * - slip: a key. Ruled twice, its face paper, and a shadow cut in slanting lines below and to its
 *   right, outside its box (use with `border-image-outset`). `slipLit` is the same slip with a heavier
 *   outer rule, for a key under the hand.
 * - moulding: the heavy frame of a picture or a board, cut across in close lines between two rules.
 * - paper: the leaf, with a very few foxing spots, for the page.
 *
 * The CSS reads them from custom properties on the root (see ../engrave/index.ts): --eg-slip,
 * --eg-slip-lit, --eg-moulding, --eg-paper. The numbers the CSS needs to cut them are in SLICES.
 */

const url = (svg: string) => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;

/** Where each frame is cut, and how wide its pieces are, in pixels: top right bottom left. */
export const SLICES = {
  slip: { slice: '6 10 10 6', width: '6px 10px 10px 6px', outset: '0 4px 4px 0' },
  moulding: { slice: '12', width: '12px', outset: '0' },
} as const;

/** A slip 46 × 40: a 42 × 36 face, and 4 of shadow. The edges' middles are 30 and 24 long, ten and eight steps of 3. */
function slipSvg(lit: boolean): string {
  const W = 46;
  const H = 40;
  const fw = 42;
  const fh = 36;
  let hatch = '';
  for (let c = -H; c <= W; c += 3) hatch += `M${c} 0L${c + H} ${H}`;
  const shadow = `M4 ${fh}H${fw}V4H${W}V${H}H4Z`;
  const outer = lit ? 1.6 : 1;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">`
    + `<defs><clipPath id="s"><path d="${shadow}"/></clipPath></defs>`
    + `<path d="${hatch}" clip-path="url(#s)" stroke="${PRINT}" stroke-width="0.7" fill="none"/>`
    + `<rect x="${outer / 2}" y="${outer / 2}" width="${fw - outer}" height="${fh - outer}" fill="${MARK}" stroke="${PRINT}" stroke-width="${outer}"/>`
    + `<rect x="3" y="3" width="${fw - 6}" height="${fh - 6}" fill="none" stroke="${PRINT}" stroke-width="0.5"/>`
    + `</svg>`;
}

/**
 * A moulded frame 64 × 64, 12 deep: an outer rule, a band cut across in lines 2 apart (twenty to each
 * edge's middle of 40), a fine rule, and a narrow bare fillet inside. The corners are mitred.
 */
function mouldingSvg(): string {
  const S = 64;
  const B = 12;
  const band = 8;
  let d = '';
  // Strokes across the band on every side, each stopping at the mitre where two sides meet.
  for (let k = 3; k < S - 1; k += 2) {
    const reach = Math.min(band, k - 1, S - 1 - k);
    d += `M${k} 1V${n2(1 + reach)}M${k} ${S - 1}V${n2(S - 1 - reach)}M1 ${k}H${n2(1 + reach)}M${S - 1} ${k}H${n2(S - 1 - reach)}`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${S}" height="${S}" viewBox="0 0 ${S} ${S}">`
    + `<rect x="${B}" y="${B}" width="${S - 2 * B}" height="${S - 2 * B}" fill="${MARK}"/>`
    + `<rect x="0" y="0" width="${S}" height="${S}" fill="none" stroke="${PRINT}" stroke-width="2"/>`
    + `<path d="${d}" stroke="${PRINT}" stroke-width="0.85" fill="none"/>`
    + `<path d="M1 1L${band + 1} ${band + 1}M${S - 1} 1L${S - band - 1} ${band + 1}M1 ${S - 1}L${band + 1} ${S - band - 1}M${S - 1} ${S - 1}L${S - band - 1} ${S - band - 1}" stroke="${PRINT}" stroke-width="0.6"/>`
    + `<rect x="${band + 1}" y="${band + 1}" width="${S - 2 * band - 2}" height="${S - 2 * band - 2}" fill="none" stroke="${PRINT}" stroke-width="0.9"/>`
    + `<rect x="${B - 0.5}" y="${B - 0.5}" width="${S - 2 * B + 1}" height="${S - 2 * B + 1}" fill="none" stroke="${PRINT}" stroke-width="0.4"/>`
    + `</svg>`;
}

/** The leaf: paper, with a few brown spots of age, on a tile large enough that they do not seem to repeat. */
function paperSvg(): string {
  const W = 1100;
  const H = 860;
  const r = rand(4421);
  let d = '';
  for (let i = 0; i < 5; i++) d += stipple(60 + r() * (W - 120), 60 + r() * (H - 120), 1.4 + r() * 2.6, 1.2 + r() * 2.4, 6 + Math.floor(r() * 10), r, 1.8);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${dots(d, 0.7, '#a9824f', ' opacity="0.3"')}</svg>`;
}

let cached: Record<string, string> | null = null;

/** The frames as CSS custom properties, by name. */
export function engravedFrames(): Record<string, string> {
  cached ??= {
    '--eg-slip': url(slipSvg(false)),
    '--eg-slip-lit': url(slipSvg(true)),
    '--eg-moulding': url(mouldingSvg()),
    '--eg-paper': url(paperSvg()),
  };
  return cached;
}
