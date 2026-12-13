import { ENAMEL, INK } from './palette';
import { rand, roughArc, roughLine, type Rand } from './rough';

/**
 * NINEFOLD, lettered by hand rather than set in a font. Deco proportions:
 * high waists on E and F, a stadium O, hairline arms against heavy stems,
 * and a fine inline cut down every heavy stroke. Each letter is its own
 * group, so when the instrument is struggling they can come loose.
 */

type Stroke = { d: string; heavy: boolean };
type Letter = { w: number; draw: (x: number, r: Rand) => Stroke[] };

const H = 40;
const line = (x1: number, y1: number, x2: number, y2: number, r: Rand, heavy: boolean): Stroke => ({ d: roughLine(x1, y1, x2, y2, r, heavy ? 0.35 : 0.25, 5), heavy });
const arc = (cx: number, cy: number, rad: number, a0: number, a1: number, r: Rand, heavy: boolean): Stroke => ({ d: roughArc(cx, cy, rad, a0, a1, r, 0.2), heavy });

const LETTERS: Record<string, Letter> = {
  N: { w: 24, draw: (x, r) => [line(x + 2, 0, x + 2, H, r, false), line(x + 3, 1, x + 21, H - 1, r, true), line(x + 22, 0, x + 22, H, r, false)] },
  I: { w: 7, draw: (x, r) => [line(x + 3.5, 0, x + 3.5, H, r, true)] },
  E: { w: 18, draw: (x, r) => [line(x + 3, 0, x + 3, H, r, true), line(x + 3, 0.6, x + 17, 0.6, r, false), line(x + 3, 14, x + 13.5, 14, r, false), line(x + 3, H - 0.6, x + 17.5, H - 0.6, r, false)] },
  F: { w: 17, draw: (x, r) => [line(x + 3, 0, x + 3, H, r, true), line(x + 3, 0.6, x + 16.5, 0.6, r, false), line(x + 3, 14, x + 12.5, 14, r, false)] },
  O: { w: 25, draw: (x, r) => [line(x + 3, 10.5, x + 3, 29.5, r, true), line(x + 22, 10.5, x + 22, 29.5, r, true), arc(x + 12.5, 10.5, 9.5, 180, 360, r, false), arc(x + 12.5, 29.5, 9.5, 0, 180, r, false)] },
  L: { w: 16, draw: (x, r) => [line(x + 3, 0, x + 3, H, r, true), line(x + 3, H - 0.6, x + 15.5, H - 0.6, r, false)] },
  D: { w: 23, draw: (x, r) => [line(x + 3, 0, x + 3, H, r, true), line(x + 3, 0.6, x + 9, 0.6, r, false), arc(x + 9, 12.6, 12, 270, 360, r, false), line(x + 21, 12.6, x + 21, 27.4, r, true), arc(x + 9, 27.4, 12, 0, 90, r, false), line(x + 9, H - 0.6, x + 3, H - 0.6, r, false)] },
};

/**
 * `rich` is the title's lettering, set beside the devices: each stroke outlined in lacquer, laid in
 * their gold, lit along its left edge by the lamp, with the inline cut down the heavy stems. Behind each
 * letter waits its light, two steps of gilt laid thinly, shown only when the sign is lit.
 */
export function wordmark(text = 'NINEFOLD', seed = 9, className = 'wordmark', rich = false): string {
  const r = rand(seed);
  const gap = 7.5;
  let x = 4;
  const groups: string[] = [];
  [...text].forEach((ch, i) => {
    const letter = LETTERS[ch];
    if (!letter) { x += 12; return; }
    const strokes = letter.draw(x, r);
    const heavy = strokes.filter((s) => s.heavy).map((s) => s.d).join('');
    const light = strokes.filter((s) => !s.heavy).map((s) => s.d).join('');
    groups.push(rich
      ? `<g class="letter" style="--i:${i}">
      <g class="wr-halo" stroke="${INK.gilt}" stroke-linecap="round" stroke-linejoin="round"><g opacity="0.12"><path d="${heavy}${light}" stroke-width="16"/></g><g opacity="0.2"><path d="${heavy}${light}" stroke-width="11"/></g></g>
      <g class="wr-shadow" transform="translate(1.6 2.4)" stroke="${INK.lacquer}" opacity="0.6"><path d="${heavy}" stroke-width="8.4"/><path d="${light}" stroke-width="4.2"/></g>
      <g stroke="${INK.lacquer}"><path d="${heavy}" stroke-width="8.4"/><path d="${light}" stroke-width="4.2"/></g>
      <g class="wr-body" stroke="${ENAMEL.gold}"><path d="${heavy}" stroke-width="6.2"/><path d="${light}" stroke-width="2.1"/></g>
      <path class="wr-glint" d="${heavy}" transform="translate(-1.75 0)" stroke="${ENAMEL.light}" stroke-width="1.2"/>
      <path class="wr-inline" d="${heavy}" stroke="${ENAMEL.rim}" stroke-width="1"/>
    </g>`
      : `<g class="letter" style="--i:${i}">
      <g class="wm-shadow" transform="translate(1.3 1.8)"><path d="${heavy}" stroke-width="6.2"/><path d="${light}" stroke-width="2.1"/></g>
      <path class="wm-heavy" d="${heavy}" stroke-width="6.2"/>
      <path class="wm-light" d="${light}" stroke-width="2.1"/>
      <path class="wm-inline" d="${heavy}" stroke-width="0.9"/>
    </g>`);
    x += letter.w + gap;
  });
  const width = x - gap + 4;
  return `<svg class="${className}${rich ? ' rich' : ''}" viewBox="${rich ? `-2 -6 ${(width + 4).toFixed(1)} ${H + 13}` : `0 -4 ${width.toFixed(1)} ${H + 9}`}" role="img" aria-label="Ninefold">
    <g fill="none" stroke-linecap="square" stroke-linejoin="miter" stroke="${INK.gilt}">${groups.join('')}</g>
  </svg>`;
}
