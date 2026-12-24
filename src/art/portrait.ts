import { n2 } from './ink';
import { INK } from './palette';

/** Laid over the portrait of whichever sitter the room has: its lids or its eyes, and the key when it slips down. */
export const portraitExtras = (eyes: readonly [number, number][], s: number, key: { x: number; y: number; s: number }): string => `<g class="portrait-eyes">
    <g class="open-eyes">${eyes.map(([x, y]) => `<path d="M${n2(x - 2.2 * s)} ${y}Q${x} ${n2(y - 2 * s)} ${n2(x + 2.2 * s)} ${y}Q${x} ${n2(y + 2 * s)} ${n2(x - 2.2 * s)} ${y}Z" fill="${INK.gilt}"/><circle cx="${x}" cy="${y}" r="${n2(0.6 * s)}" fill="${INK.lacquer}"/>`).join('')}</g>
    <path class="shut-eyes" d="${eyes.map(([x, y]) => `M${n2(x - 2.2 * s)} ${y}Q${x} ${n2(y + 2 * s)} ${n2(x + 2.2 * s)} ${y}`).join('')}" fill="none" stroke="${INK.gilt}" stroke-width="${n2(0.6 * s)}" stroke-linecap="round"/></g>
  <g class="portrait-key" transform="translate(${key.x} ${key.y}) scale(${key.s})"><path d="M0 -6V2" stroke="${INK.lacquer}" stroke-width=".8"/><circle cx="0" cy="5" r="3.2" fill="${INK.gilt}" stroke="${INK.lacquer}" stroke-width="1"/><circle cx="0" cy="5" r="1.2" fill="${INK.lacquer}"/><path d="M-1 8H1V18H4V16H1V14H3.4V12H1" fill="${INK.gilt}" stroke="${INK.lacquer}" stroke-width=".8" stroke-linejoin="round"/></g>`;
