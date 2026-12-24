import { INK } from '../palette';
import type { DeviceDraw } from './kit';

/**
 * The Scribe: a walnut writing slope with a strip of parchment wound over a brass roller, a pen held in
 * a jointed brass arm, and three glass wells hung above it, one for each color it can write in. Three
 * marks on the strip are circled. Nothing holds the pen.
 */
export const draw: DeviceDraw | null = (k) => {
  const { lacquer: L, brass: B, umber: U, bone: N, vellum: W, gilt: G, oxblood: R, lapis: Z, verdigris: V } = INK;
  const disc = (x: number, y: number, r: number) => `M${x - r} ${y}a${r} ${r} 0 1 1 ${2 * r} 0a${r} ${r} 0 1 1 ${-2 * r} 0Z`;
  const slope = 'M20 38 H80 L90 83 H10 Z';
  const plinth = 'M7 83 H93 V92 H7 Z';
  const strip = 'M32 32 H68 L73 86 Q74 91 69 91 H31 Q26 91 27 86 Z';
  const roller = 'M24 25 H76 V36 H24 Z';
  const well = (x: number, ink: string) => [
    k.part(`M${x - 1.6} 20 H${x + 1.6} V26 H${x - 1.6} Z`, B, 1),
    k.part(`M${x - 3.4} 5 H${x + 3.4} V8 Q${x + 7} 10 ${x + 6.4} 15 Q${x + 5.4} 20.6 ${x} 20.6 Q${x - 5.4} 20.6 ${x - 6.4} 15 Q${x - 7} 10 ${x - 3.4} 8 Z`, N, 1.2),
    k.inlay(`M${x - 6.2} 12 H${x + 6.2} Q${x + 6.4} 20 ${x} 20 Q${x - 6.4} 20 ${x - 6.2} 12 Z`, ink, 0.6),
    k.inlay(`M${x - 4} 3 H${x + 4} V5.6 H${x - 4} Z`, B, 0.9),
    k.glint(`M${x - 4} 10.6 Q${x - 4.8} 14 ${x - 3.4} 17`, 0.9),
  ].join('');
  let script = '';
  for (let y = 43; y < 80; y += 5) script += `M${38 - (y - 43) * 0.07} ${y}h${7 + (y % 3) * 2}m3 0h${5 + (y % 4)}`;
  return [
    k.part(disc(16, 94, 3.4), B, 1.1),
    k.part(disc(84, 94, 3.4), B, 1.1),
    k.part(slope, U),
    k.shade('M72 38 H80 L90 83 H78 Z', 80, 1.8, 0.5),
    k.part(plinth, U),
    k.shade('M55 83 H93 V92 H55 Z', 0, 1.8, 0.45),
    k.glint('M10 85 H40', 0.8),
    k.part(strip, N, 1.1),
    k.tone('M66 36 L71 84 Q72 90 68 91 H62 L60 36 Z', W, 0.8),
    k.fine(k.line(script, 0.7, U, 0.8)),
    // The three marks circled on the strip.
    k.inlay(disc(41, 53, 2.6), R, 0.6),
    k.inlay(disc(58, 63, 2.6), Z, 0.6),
    k.inlay(disc(44, 74, 2.6), V, 0.6),
    k.line(`${disc(41, 53, 4.6)}${disc(58, 63, 4.6)}${disc(44, 74, 4.6)}`, 0.7),
    k.part(roller, B),
    k.shade('M24 31 H76 V36 H24 Z', 0, 1.3, 0.6),
    k.glint('M27 27.6 H60', 1),
    k.part(disc(22, 30.5, 5), B, 1.2),
    k.part(disc(78, 30.5, 5), B, 1.2),
    k.inlay(disc(22, 30.5, 1.7), L, 0.4),
    k.inlay(disc(78, 30.5, 1.7), L, 0.4),
    well(34, R), well(50, Z), well(66, V),
    '<g class="quill" style="transform-origin:82px 46px">',
    k.part('M80 44 L84 48 L64 60 L61 57 Z', B, 1),
    k.part('M52 71 L63 55 Q70 40 90 26 Q90 38 84 46 Q76 56 65 58 L54 71.5 Z', N, 1.1),
    k.line('M53 71 Q66 51 86 31 M70 49 L78 48 M75 43 L83 41', 0.6),
    k.inlay(disc(82, 46, 3.4), G, 1),
    '</g>',
  ].join('');
};
