import { INK } from '../palette';
import type { DeviceDraw } from './kit';

/**
 * The Automaton: the brazen head of legend, a sage cast in brass on a turned socle and plinth. Its
 * bearded jaw hangs on a rivet, its heart turns behind a glass in its crown, a governor spins on its
 * pate, and no key was ever found for its keyhole. It keeps a quill behind its ear, having no hands.
 */
export const draw: DeviceDraw | null = (k) => {
  const { lacquer: L, brass: B, umber: U, bone: N, gilt: G, oxblood: R } = INK;
  const disc = (x: number, y: number, r: number) => `M${+(x - r).toFixed(1)} ${y}a${r} ${r} 0 1 1 ${2 * r} 0a${r} ${r} 0 1 1 ${-2 * r} 0Z`;
  const cap = 'M20 78.4 H80 a2 2 0 0 1 0 4 H20 a2 2 0 0 1 0-4 Z';
  const body = 'M21.4 82.4 H78.6 V91.4 H21.4 Z';
  const foot = 'M18.6 91.4 H81.4 q3.2 0 3.2 3 V96 H15.4 v-1.6 q0-3 3.2-3 Z';
  const collar = 'M47 63.2 H68.6 a1.4 1.4 0 0 1 0 2.8 H47 a1.4 1.4 0 0 1 0-2.8 Z';
  const stem = 'M49.4 66 H66 Q63 70.4 66.4 74.6 H49 Q52.4 70.4 49.4 66 Z';
  const base = 'M46.6 74.6 H68.8 q2.6 0 2.6 2.2 V78.4 H44 v-1.6 q0-2.2 2.6-2.2 Z';
  const neck = 'M50.4 48 H65 Q65.4 57 66.4 64 H49.2 Q50.2 57 50.4 48 Z';
  const beard = 'M29.4 53.4 Q32.8 52.4 35.6 50.8 Q46 44 57 38.2 Q58.6 43 58.6 49 Q59 55 51 59.4 Q42 64 36 70.6 Q34.6 71.6 34.2 70 Q33 66 30 61.4 Q27.8 57.6 28.4 54.6 Q28.6 53.6 29.4 53.4 Z';
  const head = 'M52 13 Q71.4 13.4 74.8 28 Q76.8 37.2 72.4 45.4 Q69.8 49.8 64.6 51.4 L58.6 49 Q58.6 43 57.4 39.6 Q54.9 39.7 53.2 42 Q50.6 42.1 48.8 44.4 Q46.2 44.4 44.4 46.6 Q41.8 46.6 40 48.8 Q37.4 48.7 35.6 50.8 Q31.2 51.4 28 48.8 Q26.8 47.2 28.2 45.8 L27.8 45 Q25 45 23.4 43.8 Q22.4 42.6 23.2 41.4 L26.8 36.6 Q28.4 35 30 34.2 Q30.4 33.2 29.6 31.8 Q29.4 26.4 31.4 22.6 Q36.4 13.4 52 13 Z';
  const hair = 'M56.4 34.6 Q59 30.6 61.8 33 Q64.4 29.8 67.4 32.4 Q70.4 30 72.8 33.4 Q76 34.4 75.2 39 Q73 47 64.6 51.4 L58.6 49 Q61.6 40 56.4 34.6 Z';
  const vane = 'M64.6 37 Q71.8 19.4 87 7 Q82.6 27 65.6 38 Z';
  // The heart: a pierced gilt wheel on a ruby.
  const cx = 48.6, cy = 24.6;
  const at = (a: number, r: number) => [cx + Math.cos(a) * r, cy + Math.sin(a) * r].map((n) => n.toFixed(1));
  let wheel = '';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    wheel += `${i ? 'L' : 'M'}${at(a - 0.2, 4.5)}L${at(a - 0.11, 5.7)}L${at(a + 0.11, 5.7)}L${at(a + 0.2, 4.5)}`.replace(/,/g, ' ');
  }
  wheel += 'Z';
  for (let i = 0; i < 4; i++) wheel += disc(...(at(i * 1.571 + 0.4, 2.8).map(Number) as [number, number]), 1.1);
  const dia = 'M52 3.8 L44.8 7.8 L52 10.6 L59.2 7.8 Z';
  return [
    // Plinth (its keyhole empty), socle and neck.
    k.part(body, U),
    k.shade(body, 90, 2.2, 0.35),
    k.part(foot, B),
    k.part(cap, B),
    k.inlay(disc(50, 86.9, 3.2), B, 0.8),
    `<path d="M49.2 86.2 a0.8 0.8 0 1 1 1.6 0 L50.4 88.6 H49.6 Z" fill="${L}"/>`,
    k.part(neck, B),
    k.part(base, B, 1.2),
    k.part(stem, B, 1.1),
    k.shade(`M64 82.4 H78.6 V91.4 H64 Z M62 91.4 H85 V96 H62 Z M17 80.8 H83 V82.6 H17 Z M62 74.6 H72 V78.4 H62 Z M60.4 66 H66 Q63 70.4 66.4 74.6 H60.4 Z ${neck}`, 90, 1, 0.55),
    k.part(collar, B, 1.2),
    k.glint('M20.4 79.6 H40 M19 92.8 H40 M47.6 64 H56 M46.6 75.8 H56', 0.8),
    // The mouth open mid-count; the bearded jaw on its rivet.
    `<path d="M27.6 48.4 L35.8 50.6 L28.8 54.2 Z" fill="${L}"/>`,
    k.part(beard, B),
    k.line('M31 56 Q32.4 61.6 35.6 66.6 M35 53.4 Q36.8 59 39.8 63.6 M40.2 50.6 Q42.4 56.2 45.2 60.4 M45.4 48 Q48 52.8 51.4 56.2 M50.8 45.2 Q53 49.4 56 53', 0.6),
    k.glint('M29.2 55.2 Q29.6 60 32.4 63.6 M29.8 54 Q31.4 53.6 33 53', 0.8),
    k.part(head, B),
    k.tone('M30.4 34.4 Q34.8 32.8 38.8 35.2 Q36 39.8 31 38.4 Q30 36.4 30.4 34.4 Z', U, 0.5),
    // What hair is left, in cast curls.
    k.inlay(hair, B, 0.9),
    k.line([[61, 36.6], [66, 35.4], [70.6, 37.4], [66.4, 40.6], [70.4, 42.6], [66, 45.4], [61.6, 47.8]].map(([x, y]) => `M${x} ${y}c0.4-1.8 2.8-2 3-0.2q0 1.4-1.6 0.8`).join(''), 0.6),
    // A heavy lid, a serious brow, a moustache.
    k.inlay('M31.2 36.8 Q34.4 34.6 37.4 36.4 Q34.4 39 31.2 36.8 Z', N, 0.6),
    `<circle cx="32.9" cy="36.8" r="0.95" fill="${L}"/>`,
    k.line('M30.6 36.5 Q34 33.8 38 36', 1.1),
    k.line('M29.8 32.4 Q34.6 30.2 39.4 32.4', 1.3),
    k.line('M25.8 43.2 Q27.2 42 28 43.6 M30.4 41.8 Q33.2 43.4 34.6 46.6', 0.65),
    k.line('M28.8 46.4 Q31.8 48.4 35.2 49.4 M28.6 47.8 Q31.2 49.4 34.2 50', 0.5),
    k.glint('M31.6 24.6 Q34.6 16.2 43 14.4', 1.3),
    k.glint('M24.6 40.4 L27.6 36.4 M37.6 40.6 Q40.2 39.6 42.8 40.6 M29 46.4 Q28.8 47.6 30 48.2', 0.8),
    // The crown glass and the heart behind it.
    k.inlay(disc(cx, cy, 7.8), B, 1.2),
    // The shadow side of head, hair, beard and glass, hatched as one.
    k.shade('M58.6 49 Q59 55 51 59.4 Q42 64 36 70.6 Q40.4 63.4 47 60 Q55.6 55.4 58.6 49 Z M58 13.6 Q70.6 15.6 74.8 28 Q75.8 32 75.4 36 Q69 31.4 62 32 Q63.4 22 58 13.6 Z M72.8 33.4 Q76 34.4 75.2 39 Q73 47 64.6 51.4 L63 50.6 Q71.4 44 72.8 33.4 Z M52.6 17.8 A7.8 7.8 0 0 1 48.6 32.4 V24.6 Z', 55, 1.2, 0.55),
    `<path d="${disc(cx, cy, 6.2)}" fill="${L}"/>`,
    `<g class="gear heart" style="transform-origin:${cx}px ${cy}px">`,
    `<path d="${wheel}" fill="${G}" fill-rule="evenodd" stroke="${L}" stroke-width="0.6"/>`,
    k.inlay(disc(cx, cy, 1.7), B, 0.6),
    k.inlay(disc(cx, cy, 1), R, 0.4),
    '</g>',
    k.glint('M43.6 22.2 Q45 19 48 18.7', 0.9),
    k.fine(k.line([0, 1, 2, 3, 4, 5].map((i) => `M${at(i * 1.047 + 0.5, 7).join(' ')}h0`).join(''), 0.9)),
    // The quill behind the ear.
    k.odd([
      k.line('M55.6 50.4 L65 37.4', 1.8),
      k.line('M55.8 50.1 L64.9 37.6', 0.8, N),
      k.part(vane, N, 1),
      k.shade('M65.1 37.5 Q77.2 22.6 87 7 Q82.6 27 65.6 38 Z', 60, 1.1, 0.4),
      k.line('M65.2 37 Q77 22.6 86.6 7.6', 0.6),
      k.fine(k.line('M73.6 24.8 l2.6 1.4 M77.8 19 l2.6 1.4 M70.6 29 l2.4 1.6 M81.6 13.6 l2.4 1.2', 0.45)),
      k.line('M75.2 22.6 l1.7 0.9', 0.8),
    ].join('')),
    k.inlay('M59 38 Q62.6 35 65.2 38.4 Q66.6 44.4 61 47.2 Q59 47.6 59.4 44.6 Q60 41.4 59 38 Z', B, 1),
    k.line('M61 39.6 Q64 39 63.4 42.4 Q62.8 44.4 61 44.4', 0.7),
    k.inlay(disc(58.6, 49, 1.4), B, 0.8),
    `<circle cx="58.2" cy="48.6" r="0.45" fill="${N}"/>`,
    // The governor, which spins while it counts.
    k.part('M49.2 13.6 Q49.2 11 52 11 Q54.8 11 54.8 13.6 Z', B, 1),
    k.line('M52 11.2 V3', 1.7),
    k.line('M52 11 V3.2', 0.7, G),
    `<g class="wind-key" style="transform-origin:52px 7px">`,
    k.line(dia, 1.6),
    k.line(dia, 0.6, B),
    k.inlay('M50.8 9.8 H53.2 V11.2 H50.8 Z', B, 0.6),
    k.inlay(disc(44.8, 7.8, 2.5) + disc(59.2, 7.8, 2.5), B, 1),
    k.glint('M43.6 7.2 l0.8-0.8 M58 7.2 l0.8-0.8', 1),
    '</g>',
    k.inlay(disc(52, 3, 1.1), G, 0.7),
  ].join('');
};
