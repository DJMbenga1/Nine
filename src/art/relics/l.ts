import type { RelicId } from '../../game/types';
import { INK } from '../palette';
import type { RelicDraw } from './kit';

/**
 * Drawer L: traveler, the-long-road, pilgrim, the-worn-sandal, the-winged-sandals, the-cartographer, crossroads, outer-watch, ferryman, the-procession, low-tide, springboard, the-wandering-sigil.
 */

const n = (v: number) => Math.round(v * 10) / 10;
/** A round part as path data: a wheel, a rivet, a knob. `cw` 1 winds it the other way, to cut a hole. */
const disc = (x: number, y: number, r: number, cw = 0) =>
  `M${n(x - r)} ${y}a${r} ${r} 0 1 ${cw} ${n(2 * r)} 0a${r} ${r} 0 1 ${cw} ${n(-2 * r)} 0Z`;

export const DRAWINGS: Partial<Record<RelicId, RelicDraw>> = {
  // Mercury's pair, one heel already lifting. Three flight feathers on each buckle.
  'the-winged-sandals': (k) => {
    const sandal = (x: number, y: number) => {
      const toe = `M${x} ${y}`;
      const leather = toe + 'q0 -4 8 -5q8 0 17 -6q7 -4 8 0q1 4 -8 8q-13 7 -20 6q-5 0 -5 -3Z';
      return [
        k.part(toe + 'v3q2 8 22 0l11 -6v-8l-11 6Z', INK.umber),
        k.part(leather, INK.brass),
        k.shade(leather, 52, 1.6, .4),
        k.glint(toe + 'm2 1q6 4 22 -4'),
        k.part(toe + 'm6 -4q0 -10 8 -6l9 7l-5 3q-9 -11 -12 -4Z', INK.oxblood),
        k.part(toe + 'm12 6q-2 -9 12 -17l4 2q-11 7 -11 13Z', INK.oxblood),
        k.glint(toe + 'm14 4q0 -6 9 -13', .8),
        k.part(toe + 'm22 -5l-1 -10l10 -2l1 9Z', INK.umber),
        k.inlay(toe + 'm21 -9l11 -3l-1 -3l-10 2Z', INK.gilt),
      ].join('');
    };
    const wing = (x: number, y: number) => {
      const tip = `M${x} ${y}`;
      const feathers = tip + 'q-6 -12 5 -16q7 -3 10 -8q1 9 -7 14l8 -4q-2 7 -10 9l7 -1q-3 6 -13 6Z';
      return k.moves([
        k.part(feathers, INK.bone),
        k.shade(tip + 'q-5 -11 4 -15l-2 6l5 2l-4 6Z', 35, 1.3, .6),
        k.line(tip + 'm0 -2q1 -6 8 -8m-7 7l5 -2m-6 -2q2 -6 9 -10', .85, INK.umber),
        k.inlay(disc(x, y, 3.1), INK.gilt),
        k.inlay(disc(x, y, 1.5), INK.lapis, .55),
        k.glint(tip + 'm-1 -1l1 -.3', .7),
      ].join(''), x, y);
    };
    return [
      sandal(5, 40), sandal(14, 50),
      k.odd(wing(32, 30) + wing(41, 40)),
      k.pin(28, 47),
    ].join('');
  },

  // The Wanderer's Staff. Blackthorn, worn pale where the hand goes, with a road carved along it
  // that never comes to an end. Somebody has fitted a caster to its foot, and now it glides.
  traveler: (k) => {
    const staff = 'M22.3 45.3L29 37.8L35.8 30.4L39.9 25.4L44.6 19.9L49.3 15.4L44.7 11.4L40.9 16.6L36 22L31.6 26.6L25.1 34.3L18.5 41.9Z';
    return [
      // The wrist thong, through a hole under the knob.
      k.part('M44.6 15.9C49.6 17 57.4 22.8 57 27.4C56.6 30 53.6 29.6 51.6 27C49.2 24 46.2 20.2 43.6 18.4Z M47.8 19.4C49.8 22 51.6 24.4 53 26C54.2 27.2 55.2 27.2 55.3 26.4C55.5 24.4 51.4 20.8 47.8 19.4Z', INK.oxblood, 1),
      k.glint('M50 19.2C53 21 55.6 23.6 56 26', 0.5),
      k.part(staff, k.finish(INK.umber, 'wood')),
      k.shade('M22.3 45.3L29 37.8L35.8 30.4L39.9 25.4L44.6 19.9L49.3 15.4L47.4 13.7L20.8 43.9Z', -49, 1.1, 0.65),
      k.tone('M40 25.5L44.8 20L40.7 16.4L35.9 21.9Z', INK.vellum, 0.45),
      k.fine(k.line('M22.5 43.3L29.5 35.5M30.9 33.5L37.3 26.3', 0.4, INK.lacquer, 0.6)),
      k.line('M22.3 41.5Q24.6 41.8 23.9 39.6T25.6 37.7T27.3 35.7T29 33.8T30.7 31.9T32.4 30T34.1 28.1T35.7 26.2T37.4 24.3', 0.8, INK.vellum),
      k.line('M43.3 17.6Q45.5 18 44.9 15.8T46.5 14', 0.8, INK.vellum),
      k.glint('M21.9 39.5L35.6 23.8', 0.6),
      k.glint('M37.1 22.4L41.4 17.5', 1.3),
      `<path d="${disc(44.1, 17.3, 0.9)}" fill="${INK.lacquer}"/>`,
      k.part('M47.6 17.4L48.8 16.1L44.1 11.9L43 13.3Z', INK.brass, 0.9),
      k.part(disc(49.1, 11.4, 4), INK.umber),
      k.shade('M52.6 9.4A4 4 0 0 1 45.9 13.8A4.8 4.8 0 0 0 52.6 9.4Z', 40, 0.9, 0.7),
      k.glint('M47.1 10.1Q47.6 9 48.7 8.7', 1.3),
      // The caster.
      k.odd([
        k.part(disc(12.6, 49.6, 5.6), INK.bone, 1.1),
        k.shade('M16.9 46A5.6 5.6 0 0 1 7.8 52.4A7.4 7.4 0 0 0 16.9 46Z', 45, 1, 0.5),
        k.line(disc(12.6, 49.6, 4.3), 0.4, INK.lacquer, 0.6),
        k.glint('M7.7 49.9A4.9 4.9 0 0 1 11 44.9', 0.9),
        k.part('M18.2 43.7L20.1 46.3L13.4 50.7A1.3 1.3 0 0 1 11.9 48.5Z', INK.brass, 1),
        k.part('M23.3 46.4L22.1 47.7L16.1 42.4L17.3 41.1Z', INK.brass, 0.9),
        k.part('M22.3 45.6L24.8 42.7L20.8 39.1L18.2 41.9Z', INK.brass, 1),
        k.shade('M22.3 45.6L24.8 42.7L22.8 40.9L20.3 43.8Z', -49, 1, 0.5),
        k.glint('M19 41.5L21 39.4', 0.6),
        `<path d="${disc(12.6, 49.6, 1.1)}" fill="${INK.brass}" stroke="${INK.lacquer}" stroke-width="0.5"/><path d="${disc(12.6, 49.6, 0.4)}" fill="${INK.lacquer}"/>`,
      ].join('')),
      k.pin(54.6, 27.8),
    ].join('');
  },

  // The Long Road. The road from Persia into Greece, drawn in red on a strip of vellum and wound on
  // a roller nobody has ever come to the end of. The army of Xerxes is still marching out of it, as ants.
  'the-long-road': (k) => {
    const strip = 'M33 18.5C26 18.5 24 22 21 26C18 30 15 33.5 10 33.5V46.5C15 46.5 18 43 21 39C24 35 26 31.5 33 31.5Z';
    const drum = 'M33 18.5A11.5 4.6 0 0 1 56 18.5V31.5A11.5 4.6 0 0 1 33 31.5Z';
    const ant = (x: number, y: number) => `M${n(x + 0.5)} ${y}a1 0.7 0 1 0 2 0a1 0.7 0 1 0 -2 0ZM${n(x - 0.5)} ${y}a0.5 0.45 0 1 0 1 0a0.5 0.45 0 1 0 -1 0ZM${n(x - 1.7)} ${n(y - 0.1)}a0.6 0.55 0 1 0 1.2 0a0.6 0.55 0 1 0 -1.2 0Z`;
    const legs = (x: number, y: number) => `M${n(x - 0.6)} ${n(y + 1.1)}L${x} ${y}L${n(x + 0.6)} ${n(y + 1.1)}M${n(x - 0.3)} ${n(y - 0.9)}L${x} ${y}`;
    const file: [number, number][] = [[31.4, 25.4], [27.2, 26.6], [23.6, 29.6], [20.4, 33.6], [17.2, 37.4], [13.6, 39.8]];
    return [
      k.part(strip, INK.vellum, 1.1),
      k.tone('M33 18.5C26 18.5 24 22 21 26C18 30 15 33.5 10 33.5V39C15 39 18 36 21 32C24 28 26 24.5 33 24.5Z', INK.bone, 0.55),
      k.shade('M21 26C18 30 15 33.5 10 33.5V46.5C15 46.5 18 43 21 39Z', 80, 1.6, 0.25),
      k.tone('M22.6 23.6C23.6 22.4 24.6 21.6 25.4 21V34C24.4 34.6 23.6 35.4 22.6 36.6Z', INK.lapis, 0.45),
      k.fine(k.line('M27.2 22.4L28.4 20.4L29.6 22.2L30.6 20.8L31.6 22.4M14.4 33.6L15.6 31.6L16.8 33.2M12.4 42.4V40.2H13.6V42.2M14.4 43.4V41.6H15.4V43', 0.45, INK.umber)),
      k.line('M33 25C27 25 24.8 28 22 31.6C19 35.6 15.4 40 10 40', 0.7, INK.oxblood),
      k.part(drum, INK.vellum),
      k.shade('M49 22.7A11.5 4.6 0 0 0 56 18.5V31.5A11.5 4.6 0 0 1 49 35.7Z', 90, 1.1, 0.5),
      k.line('M33 25A11.5 4.6 0 0 0 56 25', 0.7, INK.oxblood),
      k.inlay('M33 18.5A11.5 4.6 0 1 1 56 18.5A11.5 4.6 0 1 1 33 18.5Z', INK.bone, 0.8),
      k.line(`M45.5 18.5${Array.from({ length: 9 }, (_, i) => `A${i + 1.5} ${n(0.4 * i + 0.6)} 0 0 1 ${44.5 + (i % 2 ? 1 : -1) * (i + 2)} 18.5`).join('')}`, 0.45, INK.umber, 0.8),
      k.glint('M34.6 29.6V21.4', 0.9),
      k.part('M43.4 18.6V12H45.6V18.6Z', INK.umber, 0.9),
      k.part(disc(44.5, 10.4, 2.5), INK.umber, 1),
      k.glint('M42.9 9.8C43.1 9 43.6 8.6 44.3 8.5', 0.7),
      k.part('M7 32.4H11.2V47.8H7Z', INK.bone, 1),
      k.shade('M9.4 32.4H11.2V47.8H9.4Z', 90, 1, 0.45),
      k.part(disc(9.1, 30.6, 1.7), INK.umber, 0.9),
      k.part(disc(9.1, 49.6, 1.7), INK.umber, 0.9),
      // The army, on the march.
      k.odd([
        `<path d="${file.map(([x, y]) => ant(x, y)).join('')}" fill="${INK.lacquer}"/>`,
        k.fine(k.line(file.map(([x, y]) => legs(x, y)).join(''), 0.35)),
      ].join('')),
      k.pin(44.5, 10.4),
    ].join('');
  },

  // The Pilgrim. A scallop from the road to Santiago, pierced at the ears for its cord, and then,
  // since the miles home are counted only once, stamped and sent back to its owner by post.
  pilgrim: (k) => {
    // A point at angle a (radians from straight up) and radius r about (32, cy); the rim's scallops.
    const P = (a: number, r: number, cy = 30.2) => `${n(32 + r * Math.sin(a))} ${n(cy - r * Math.cos(a))}`;
    const rim = (from: number, to: number) => {
      let d = `L${P(from * 0.337, 22.6)}`;
      for (let i = from; i < to; i++) d += `Q${P((i + 0.5) * 0.337, 25)} ${P((i + 1) * 0.337, 22.6)}`;
      return d;
    };
    const ribs = Array.from({ length: 13 }, (_, i) => `M${P((i - 6) * 0.178, 5.5, 51.5)}L${P((i - 6) * 0.342, 22)}`).join('');
    const cord = 'M41.8 52.2C44.6 55.8 50.6 57.6 54.6 55.8C58 54.2 58.6 50.2 56.4 48';
    return [
      k.part(`M22.4 47.8${rim(-7, 7)}L41.6 47.8L44.8 49.2L45.6 55H18.4L19.2 49.2Z`, INK.vellum),
      k.tone(`M32 51.5L22.4 47.8${rim(-7, 0)}Z`, INK.bone, 0.6),
      k.tone('M17.6 42.3A15.4 15.4 0 1 1 46.4 42.3L44.7 43.3A13.6 13.6 0 1 0 19.3 43.3ZM12.5 39A20.8 20.8 0 1 1 51.5 39L50.2 39.8A19.4 19.4 0 1 0 13.8 39.8Z', INK.oxblood, 0.25),
      k.line(ribs, 0.55, INK.umber, 0.85),
      k.shade(`M32 51.5${rim(2, 7)}L41.6 47.8Z`, 60, 1.4, 0.45),
      k.fine(k.line('M22.4 45.4A10.2 10.2 0 1 1 41.6 45.4M16.1 41.3A17 17 0 1 1 47.9 41.3', 0.35, INK.umber, 0.6)),
      k.line('M19.2 49.2L22.4 47.8M44.8 49.2L41.6 47.8', 0.6, INK.umber),
      k.fine(k.line('M20 51.2H27.6M20 53.2H27.4M36.4 51.2H44M36.6 53.2H44', 0.35, INK.umber, 0.7)),
      k.glint('M8.8 31C8.4 27.6 9.4 23.4 11.6 20.4M14.4 15.6C16.6 11.6 20.6 9 24.6 8.6', 0.9),
      `<path d="${disc(41.8, 52.2, 0.9)}${disc(22.2, 52.2, 0.9)}" fill="${INK.lacquer}"/>`,
      k.line(cord, 2.3),
      k.line(cord, 1.2, INK.vellum),
      // The stamp and the postmark.
      k.odd([
        `<g transform="rotate(-10 37 27)">`,
        `<path d="M31 20H43V34H31Z" fill="${INK.bone}" stroke="${INK.vellum}" stroke-width="1.1" stroke-dasharray="0.6 0.5"/>`,
        k.inlay('M32.6 21.6H41.4V32.4H32.6Z', INK.oxblood, 0.4),
        k.inlay('M37 23A3 3.9 0 1 1 37 30.8A3 3.9 0 1 1 37 23Z', INK.bone, 0.4),
        k.inlay('M37 29.4L35 26.4Q37 23.6 39 26.4Z', INK.gilt, 0.35),
        k.line('M33.6 22.6H40.4M33.6 31.4H40.4', 0.35, INK.bone, 0.8),
        `</g>`,
        k.line('M32.6 34.6A4.8 4.8 0 1 1 23 34.6A4.8 4.8 0 1 1 32.6 34.6ZM31.4 34.6A3.6 3.6 0 1 1 24.2 34.6A3.6 3.6 0 1 1 31.4 34.6ZM25.8 34H29.8M25.8 35.6H29.8', 0.4, INK.lacquer, 0.75),
        k.line('M33.6 31.6Q35.4 30.6 37.2 31.6T40.8 31.6T44.4 31.6M33.6 34.8Q35.4 33.8 37.2 34.8T40.8 34.8T44.4 34.8', 0.45, INK.lacquer, 0.75),
      ].join('')),
      k.pin(22.2, 52.2),
    ].join('');
  },

  // The Worn Sandal. A monk's sandal in tan leather, worn thin at the heel by years of walking the
  // cloister every evening, at the same hour and the same pace. There is a winding key in the heel.
  'the-worn-sandal': (k) => {
    const sole = 'c3.8 -2.9 10.2 -0.9 14 4.6c3.8 5.6 3.5 9.2 6.6 14.1c4.7 7.2 6.9 13.4 3 15.9c-3.9 2.5 -8.6 -2 -12.5 -8.6c-3.3 -5.9 -7.3 -6.7 -10.9 -12.4c-3.7 -5.6 -4 -10.7 -0.2 -13.6z';
    // The sandal's own frame, toe up, for what is drawn on it.
    const g = (svg: string) => `<g transform="translate(27.3 24.7) rotate(-33) scale(0.96)">${svg}</g>`;
    const bow = 'M41.9 47.2C42.5 44.6 47.1 41.4 49.5 43.7C51.8 45.9 51.8 49.3 49.4 50.9C47.9 51.8 46 51.7 44.6 51.3C44.4 52.8 43.7 54.6 42.3 55.5C39.9 57.1 36.7 55.7 35.6 52.7C34.5 49.6 39.3 46.7 41.9 47.2Z';
    return [
      k.part(`M15.8 9.7${sole}`, INK.umber),
      k.shade(`M15.8 9.7${sole}`, 30, 1.1, 0.55),
      k.part(`M15 7.5${sole}`, INK.brass),
      k.tone(`M15 7.5${sole}`, INK.umber, 0.25),
      k.fine(`<path d="M15 7.5${sole}" transform="matrix(.86 0 0 .86 3.8 3.5)" fill="none" stroke="${INK.umber}" stroke-width="0.6" stroke-dasharray="1.1 1"/>`),
      g([
        // Worn dark where the foot went: ball, heel, toes.
        k.tone(`M-6 -11a6 7 0 1 0 12 0a6 7 0 1 0 -12 0ZM-4.2 14.4a4.2 5 0 1 0 8.4 0a4.2 5 0 1 0 -8.4 0Z${disc(-4.4, -18.4, 1.9)}${disc(-0.4, -19.6, 1.3)}${disc(2.4, -19, 1.2)}${disc(4.6, -17.8, 1.1)}${disc(6.4, -16.2, 1)}`, INK.umber, 0.45),
        k.tone('M-8.2 -12C-4.4 -14 4.2 -14 8.2 -11.6L8 -10.2C4.2 -12.6 -4.4 -12.6 -8 -10.6ZM-5.6 4.4C-2.6 3.2 2.6 3.1 6 3.9L6 5.5C2.6 4.7 -2.6 4.8 -5.6 6Z', INK.lacquer, 0.35),
        k.glint('M-7.8 -12C-7.6 -16.4 -5 -20.6 -1.4 -21M-2.8 10.8C-1.6 9.8 0.8 9.8 2.2 10.6', 0.8),
      ].join('')),
      k.part('M12.1 16.5C14.2 12.6 21.4 7.9 26.1 8.1L28 10.8C23.2 10.6 16 15.4 14 19.2Z', INK.umber, 1),
      k.part('M19.3 25.8C21 22.1 27.4 17.8 32 17.8L36.2 24.6C31.9 24.7 25.5 29 24 32.3Z', INK.umber),
      k.shade('M34.5 21.9L36.2 24.6C31.9 24.7 25.5 29 24 32.3L22.3 29.8C23.9 26.5 30.2 22.1 34.5 21.9Z', 30, 1, 0.6),
      g(k.fine(`<path d="M-6.8 -2.8C-3.6 -4.8 3.6 -5 7.2 -2.6M-6.6 4C-3.6 2 3.6 1.8 7 4.2" fill="none" stroke="${INK.bone}" stroke-width="0.4" stroke-dasharray="0.9 0.8" opacity="0.7"/>`)),
      k.part('M27.2 19.3L30.9 17.6L35.2 24.2L31.4 25.7Z', INK.brass, 0.8),
      `<path d="M29.1 20.1L30.9 19.3L33.5 23.4L31.7 24.1Z" fill="${INK.umber}"/>`,
      // The winding key.
      k.odd([
        k.part('M37.3 41.8L38.9 40.8L41.7 45.1L40.1 46.2ZM38.6 46.4L42.5 43.9L43.9 46L40 48.5Z', INK.brass, 0.8),
        k.part(bow, INK.brass, 1),
        k.shade(bow, 30, 1.2, 0.4),
        g(k.glint('M-7.4 28.8C-6.4 27.2 -3.6 27 -1.4 28.2M1.6 28C3.4 27 6.2 27 7.4 28.4', 0.6)),
      ].join('')),
      k.pin(22, 29.5),
    ].join('');
  },

  // The Cartographer. A terrestrial globe on a turned stand, the road west drawn across its middle
  // and the edges left blank. The world would not sit still for its maker, so he clamped it.
  'the-cartographer': (k) => {
    return [
      k.part('M16.9 51.8A9.6 2.2 0 0 1 36.1 51.8V53.6A9.6 2.2 0 0 1 16.9 53.6Z', INK.umber),
      k.shade('M16.9 51.8A9.6 2.2 0 0 0 36.1 51.8V53.6A9.6 2.2 0 0 1 16.9 53.6Z', 90, 1.1, 0.5),
      k.inlay('M16.9 51.8A9.6 2.2 0 1 1 36.1 51.8A9.6 2.2 0 1 1 16.9 51.8Z', INK.umber, 0.8),
      k.glint('M19 51.2C22 50 27 49.8 30.4 50.2', 0.6),
      k.part('M24.4 47.4H28.6L27.8 48.5Q29.8 49.5 27.9 50.6L28.9 51.8H24.1L25.1 50.6Q23.2 49.5 25.2 48.5Z', INK.umber, 1),
      k.part('M23 44.4H30L28.8 47.6H24.2Z', INK.brass, 1),
      k.part(disc(26.5, 29.5, 13), INK.bone),
      k.shade('M34 18.9A13 13 0 0 1 15.9 37A15.9 15.9 0 0 0 34 18.9Z', 45, 1.2, 0.45),
      k.line('M14.6 24.3A13 3.6 23.5 0 0 38.4 34.7', 0.4, INK.umber, 0.45),
      k.fine(k.line('M29.2 21.6L30.1 20.1L31.1 21.4M33.3 32L34.3 30.6L35.2 31.9M24.6 33.5L25.4 32.2L26.2 33.3', 0.45, INK.umber)),
      k.line('M31.9 19.8C30.8 22.2 32.4 24.3 31.3 26.8C30.3 29 31.7 31.1 30.9 33.6', 0.6, INK.lapis),
      `<path d="M37.6 27.8C32.8 28.5 28.1 28.4 24.1 29.7C22.5 30.1 21 30.6 19.4 30.5" fill="none" stroke="${INK.oxblood}" stroke-width="0.8" stroke-dasharray="1.2 0.8"/><path d="M36.5 26.5H38.1V28.2H36.5Z" fill="${INK.umber}"/>`,
      k.glint('M16.5 25.9C17.5 21.9 20.5 18.9 24.1 17.9', 1.1),
      k.part(`${disc(26.5, 29.5, 15.6)}${disc(26.5, 29.5, 14, 1)}`, INK.brass, 0.9),
      k.shade('M39.3 20.6A15.6 15.6 0 0 1 17.6 42.3L18.5 41A14 14 0 0 0 38 21.5Z', 45, 1, 0.5),
      k.glint('M12.2 25.7A14.8 14.8 0 0 1 21.4 15.6', 0.7),
      `<path d="${disc(32.4, 15.9, 1.1)}${disc(20.6, 43.1, 1.1)}" fill="${INK.brass}" stroke="${INK.lacquer}" stroke-width="0.6"/>`,
      // The clamp.
      k.odd([
        k.part('M47.6 6.4H50.4V58.2H23V55.8H47.6Z', INK.umber, 1.1),
        k.part('M23.6 55.2H28.4V55.8H23.6Z', INK.umber, 0.6),
        k.shade('M49 6.4H50.4V58.2H23V57H49Z', 0, 1, 0.6),
        k.part('M25.9 5.4H27.1V12.8H25.9Z', INK.brass, 0.7),
        k.part('M24.2 12.6H28.8L28.3 13.9H24.7Z', INK.brass, 0.8),
        k.part('M23.4 7.4H46.6V6.6H51.4V11.4H46.6V10.6H23.4Z', INK.umber, 1.1),
        k.shade('M23.4 9.2H51.4V11.4H46.6V10.6H23.4Z', 0, 0.9, 0.6),
        k.part('M22.6 5H30.4V6.2H22.6Z', INK.brass, 0.8),
        `<path d="${disc(22.6, 5.6, 0.8)}${disc(30.4, 5.6, 0.8)}" fill="${INK.brass}" stroke="${INK.lacquer}" stroke-width="0.6"/>`,
        k.glint('M48.2 12.8V54.6M24.4 8.2H45.8', 0.6),
      ].join('')),
      k.pin(19.2, 52.8),
    ].join('');
  },

  // The Twin Roads. A fingerpost where four roads meet, its brass cap rubbed bright by every hand that
  // leaned there to choose. Three of its arms point along the roads. The fourth points down.
  crossroads: (k) => {
    const arm = (d: string, rule: string) => k.part(d, INK.bone, 1.1) + k.line(rule, 0.45, INK.lacquer, 0.7);
    return [
      k.part('M16.6 55.2C19.6 51 26 49.6 32 49.6C38 49.6 45.4 51 48.4 55.2C41 57 24 57 16.6 55.2Z', INK.umber),
      k.shade('M32 49.6C38 49.6 45.4 51 48.4 55.2C41 57 32 57 26 56.6C34 55 36 52 32 49.6Z', 30, 1.1, 0.5),
      k.line('M20.4 53.4L19.6 51.4M21.6 53L22.2 50.8M43 52.6L43.4 50.4M44.6 53.4L46 51.6M37.6 51L38.2 49.2', 0.6, INK.verdigris),
      k.part('M11.4 22.2L31 21.6V23L11.6 23.6Z', INK.umber, 0.8),
      arm('M31 16.4L11.6 15.2L7.4 18.6L11.4 22.2L31 21.6Z', 'M14 17.6L28 18.2M14.2 19.8L24.6 20.2'),
      k.part('M52.6 29.8L33 28.8V30.2L52.4 31.2Z', INK.umber, 0.8),
      arm('M33 22.6L52.6 23.2L57 26.4L52.6 29.8L33 28.8Z', 'M36 24.8L49.6 25.4M36 27L46.4 27.4'),
      k.part('M13 39.6L31 37.4V38.8L13.2 41Z', INK.umber, 0.8),
      arm('M31 31.6L12.8 33L8.8 36.4L13 39.6L31 37.4Z', 'M15.4 35L28 34.2M15.6 37.2L25 36.6'),
      k.part('M29.6 13.2H34.4V51H29.6Z', INK.umber),
      k.shade('M32.4 13.2H34.4V51H32.4Z', 90, 1, 0.65),
      k.fine(k.line('M30.8 17V27M31.4 32V44', 0.4, INK.lacquer, 0.6)),
      k.glint('M30.4 24V30M30.4 40V48', 0.6),
      k.part('M28.6 13H35.4V15.2H28.6Z', INK.brass, 0.9),
      k.part('M27.8 13.2L32 8L36.2 13.2Z', INK.brass),
      k.shade('M32 8L36.2 13.2H32Z', 90, 0.8, 0.55),
      k.line('M29.6 12.2L31.8 9.4', 1.2, INK.gilt),
      // The fourth arm.
      k.odd([
        k.part('M31.2 40L39.2 52.3L40.3 52.9L32.3 40.6Z', INK.umber, 0.8),
        arm('M35.6 37.2L43.6 49.4L43.6 54.2L39.2 52.3L31.2 40Z', 'M35.6 40.1L40.9 48.3M34 41.1L37.9 47.2'),
      ].join('')),
      k.pin(22.6, 53.2),
    ].join('');
  },

  // Outer Watch. A sentry's spyglass in brass and red leather, for the man who walks the outer square
  // at dusk. It has been bent at a right angle, so that he can watch around corners as well.
  'outer-watch': (k) => {
    return [
      k.part('M6.8 45.4Q6.4 48 6.8 50.6H10.6V45.4Z', INK.brass, 1),
      k.part('M10.4 45.2H17.8V50.8H10.4Z', INK.brass, 1),
      k.part('M17.6 44.6H24.6V51.4H17.6Z', INK.brass, 1),
      k.part('M24.4 43.6H40V52.4H24.4Z', INK.oxblood),
      k.shade('M6.8 48H10.6V50.6H6.8ZM10.4 48H17.8V50.8H10.4ZM17.6 48.2H24.6V51.4H17.6ZM24.4 48.6H40V52.4H24.4Z', 0, 1, 0.55),
      k.inlay('M10.4 44.8H12V51.2H10.4Z', INK.brass, 0.7),
      k.inlay('M17.6 44.2H19.2V51.8H17.6Z', INK.brass, 0.7),
      k.inlay('M24.2 43.2H26.4V52.8H24.2Z', INK.brass, 0.8),
      k.inlay('M38.2 43.2H40.4V52.8H38.2Z', INK.brass, 0.8),
      k.fine(`<path d="M27.4 48H37.2" stroke="${INK.bone}" stroke-width="0.45" stroke-dasharray="1 0.8" opacity="0.7"/>`),
      k.glint('M7.6 46.2H10M12.6 46.1H17.2M19.8 45.5H24M27.2 44.6H37.4', 0.7),
      k.part('M44.4 18H53.2V39.2H44.4Z', INK.oxblood),
      k.shade('M49.4 18H53.2V39.2H49.4Z', 90, 1, 0.55),
      k.fine(`<path d="M48.8 21V35.8" stroke="${INK.bone}" stroke-width="0.45" stroke-dasharray="1 0.8" opacity="0.7"/>`),
      k.inlay('M44 37H53.6V39.4H44Z', INK.brass, 0.8),
      k.inlay('M44 18H53.6V20.2H44Z', INK.brass, 0.8),
      k.part('M43.2 12.4H54.4V18.4H43.2Z', INK.brass),
      k.shade('M50.2 12.4H54.4V18.4H50.2Z', 90, 1, 0.5),
      k.inlay('M43.2 12.4A5.6 1.8 0 1 1 54.4 12.4A5.6 1.8 0 1 1 43.2 12.4Z', INK.lapis, 0.9),
      k.glint('M45 12.2C46.2 11.4 48 11.1 49.6 11.2', 0.7),
      k.glint('M45.4 21.4V35.4M44.2 13.6V17.4', 0.7),
      // The elbow.
      k.odd([
        k.part('M40 52.4A13.2 13.2 0 0 0 53.2 39.2H44.4A4.4 4.4 0 0 1 40 43.6Z', INK.brass),
        k.shade('M40 52.4A13.2 13.2 0 0 0 53.2 39.2H48.8A8.8 8.8 0 0 1 40 48Z', 45, 1, 0.5),
        k.line('M43.8 41.4L51.4 45.8M42.2 43L46.6 50.6', 0.8),
        `<path d="${disc(45.8, 42.6, 0.5)}${disc(49.2, 44.6, 0.5)}${disc(43.4, 45.4, 0.5)}${disc(45.4, 48.8, 0.5)}" fill="${INK.lacquer}"/>`,
        k.glint('M40.8 44.6A4.6 4.6 0 0 0 45.2 40.2', 0.8),
      ].join('')),
      k.pin(31.4, 48),
    ].join('');
  },

  // The Ferryman. A copper obol for the passage to the far shore, struck with a dolphin. This
  // ferryman never spent his: he stepped a mast in it and went across on his own.
  ferryman: (k) => {
    const coin = 'M9.5 46A20.5 8.2 0 0 1 50.5 46V49.4A20.5 8.2 0 0 1 9.5 49.4Z';
    const face = 'M9.5 46A20.5 8.2 0 1 1 50.5 46A20.5 8.2 0 1 1 9.5 46Z';
    return [
      k.part(coin, INK.brass),
      k.tone(coin, INK.oxblood, 0.4),
      k.shade('M9.5 46A20.5 8.2 0 0 0 50.5 46V49.4A20.5 8.2 0 0 1 9.5 49.4Z', 90, 1, 0.5),
      k.inlay(face, INK.brass, 0.8),
      k.tone(face, INK.oxblood, 0.35),
      k.tone('M12 44.2C14 42.4 17 41.4 19.4 41.8C17.6 43.2 15 44.4 12 44.2ZM41 51.6C44 51.4 47.4 50 49 48.4C48.6 50.4 45 52.4 41 51.6Z', INK.verdigris, 0.6),
      k.fine(`<path d="M11.6 46A18.4 7.2 0 1 1 48.4 46A18.4 7.2 0 1 1 11.6 46Z" fill="none" stroke="${INK.lacquer}" stroke-width="0.6" stroke-dasharray="0.3 1" opacity="0.6"/>`),
      k.line('M21.4 47.8C23 44.8 27.4 43.4 31.4 44C34 44.4 36 45.6 37.2 47.2C35.8 46.8 34.6 47 33.8 47.8C32.4 47 30 46.8 28 47.4C26 48 23.4 48.6 21.4 47.8ZM37.2 47.2L39.2 45.6M37.2 47.2L38.8 48.8M29.4 44L30.6 42.6L31.4 44', 0.6),
      k.glint('M23.2 46.6C25.4 45 28.4 44.4 31 44.8', 0.6),
      k.glint('M12.4 47C14.6 44 20 42 26 41.4', 0.8),
      // The mast and the sail.
      k.odd([
        k.part('M29.4 46V9.6H31V46Z', INK.umber, 0.9),
        k.part('M28.4 44.6H32V46.6H28.4Z', INK.brass, 0.8),
        k.line('M18.6 32.4L13 44.6M44 31.6L47.6 44', 0.45),
        k.part('M17.4 15.8L43.8 14.4C45.4 20 45.4 26.4 44 31.6C36 33.8 26 33.8 18.6 32.4C17 27 16.6 21 17.4 15.8Z', INK.vellum, 1.1),
        k.tone('M17.4 15.8L30.6 15.1C30.4 21 30.4 27 30.8 33.4C26.4 33.4 22.2 33 18.6 32.4C17 27 16.6 21 17.4 15.8Z', INK.bone, 0.6),
        k.shade('M37.2 14.8L43.8 14.4C45.4 20 45.4 26.4 44 31.6C41.8 32.2 39.6 32.7 37.4 33.1C37.8 27 37.6 20.6 37.2 14.8Z', 80, 1.2, 0.4),
        k.line('M24 15.6C23.4 21 23.6 27 24.6 32.8M30.6 15.2C30.4 21 30.4 27 30.8 33.4M37.2 14.8C37.6 20.6 37.8 27 37.4 33.2', 0.45, INK.umber, 0.8),
        k.part('M16.8 14.4L44.2 12.8L44.4 14.6L17 16.2Z', INK.umber, 0.9),
        k.moves(k.part('M31 9.8L38.2 11.4L31 13.2Z', INK.oxblood, 0.8), 31, 11.4),
      ].join('')),
      k.pin(13.6, 47.4),
    ].join('');
  },

  // The Procession. Two figures carved in bone, hooded, one behind the other, on a walnut plinth.
  // An anchorite counted them every morning for a year and wrote each time that they had moved.
  // The dust on the plinth agrees with him.
  'the-procession': (k) => {
    const robe = (x: number) => `M${x} 46c-0.6 -6 -1 -13 0 -18.4c0.4 -3.2 0 -6.6 0.8 -8.6c0.8 -2.2 3.2 -3.2 5 -2.2c1.8 1 2.8 3.2 2.6 5.8c-0.2 1 -0.8 1.8 -1.6 2c1.2 1.8 2.2 4.6 2.8 7.8c0.6 4 1.2 8.6 2 13.6z`;
    const side = (x: number) => `M${n(x + 5.8)} 16.8c1.8 1 2.8 3.2 2.6 5.8c-0.2 1 -0.8 1.8 -1.6 2c1.2 1.8 2.2 4.6 2.8 7.8c0.6 4 1.2 8.6 2 13.6l-5.2 0c-0.4 -6 -0.2 -12 0.4 -18c-0.2 -4 -0.6 -8 -1 -11.2z`;
    const monk = (x: number) => [
      k.part(robe(x), INK.bone),
      k.shade(side(x), 70, 1.2, 0.5),
      `<path d="M${n(x + 6.8)} 19.4c1.2 0.6 1.4 3 0.2 4.2c-1 -0.8 -1.2 -3 -0.2 -4.2z" fill="${INK.lacquer}"/>`,
      k.inlay(`M${n(x + 3.4)} 28.2c2.2 -0.8 5.2 0.2 6.2 2.8c0.2 1.6 -1 2.2 -2.4 1.8c-1.4 -0.4 -3.2 -1.4 -3.8 -4.6z`, INK.bone, 0.6),
      k.line(`M${n(x + 2.6)} 34.6c-0.4 4 -0.2 7.8 0.2 11M${n(x + 5.6)} 34.8c0.2 4 0.8 7.6 1.4 10.8`, 0.5, INK.umber, 0.8),
      k.line(`M${x} 34.6q4.8 0.9 9.6 -0.3M${n(x + 4)} 35.1l-0.5 5.2`, 0.7, INK.umber),
      k.glint(`M${n(x + 1.2)} 21c0.2 -2.2 1.8 -3.8 3.6 -4`, 0.8),
    ].join('');
    return [
      k.part('M6.2 48H55.8V55.4H6.2Z', INK.umber),
      k.shade('M6.2 48H55.8V55.4H6.2Z', 0, 1.3, 0.5),
      k.line('M6.4 50H55.6', 0.5, INK.lacquer, 0.8),
      k.part('M55.8 48L58 44.2V51.6L55.8 55.4Z', INK.umber, 1),
      k.shade('M55.8 48L58 44.2V51.6L55.8 55.4Z', 90, 0.9, 0.7),
      k.part('M8.4 44.2H58L55.8 48H6.2Z', INK.umber, 1),
      k.tone('M8.4 44.2H58L55.8 48H6.2Z', INK.vellum, 0.45),
      k.glint('M8 48.6H30', 0.5),
      // Where they stood yesterday.
      k.odd([
        `<path d="M8.6 46.1a4.4 1.3 0 1 0 8.8 0a4.4 1.3 0 1 0 -8.8 0ZM18 46.1a4.4 1.3 0 1 0 8.8 0a4.4 1.3 0 1 0 -8.8 0Z" fill="${INK.umber}"/>`,
        k.fine(k.line('M17.8 46.6C21 46.9 24 46.8 26.6 46.9M27.4 46.4C30 46.6 31.6 46.5 33 46.6', 0.4, INK.umber, 0.6)),
      ].join('')),
      monk(29.6),
      monk(41.6),
      k.pin(52.4, 51.8),
    ].join('');
  },

  // Low Tide. A ship in a bottle with the sea let out of it: two boats lie on the sand. One has been
  // turned over and lived in, as the fisherfolk do, and its chimney is smoking.
  'low-tide': (k) => {
    const bottle = 'M5.9 31.2Q5.2 28.3 8.3 27.6L29.6 22.6C33.5 21.7 36.5 24.3 38.7 25.9C40 26.8 40.8 27 42.2 26.7L46.7 25.7L46.5 24.9L49 24.3L51.1 33.3L48.6 33.9L48.4 33.1L43.9 34.1C42.6 34.4 41.9 35 41.2 36.4C39.9 38.7 38.2 42.4 34.3 43.3L13.1 48.2Q10 48.9 9.3 46Z';
    return [
      k.part('M9.4 52.2H35V55.6H9.4Z', INK.umber),
      k.shade('M9.4 52.2H35V55.6H9.4Z', 0, 1.1, 0.5),
      k.part('M13.2 47.6L17.6 46.6V52.2H13.2Z', INK.vellum, 1),
      k.part('M26.4 44.6L30.6 43.6V52.2H26.4Z', INK.vellum, 1),
      k.shade('M16 46.9L17.6 46.6V52.2H16ZM29 44L30.6 43.6V52.2H29Z', 90, 0.9, 0.55),
      k.part(bottle, INK.verdigris),
      `<g transform="rotate(-13 7.6 38.6)">`,
      k.inlay('M8.8 43.4C12.4 42.2 16.6 42 20.4 42.6C24.2 43.2 27 44.4 30.6 44.2C33.4 44 35.4 43.4 37.8 44.4L39.6 45.4C37.4 47.6 35.6 48.2 32.6 48.2H10.8Q8.6 48.2 8.4 46Z', INK.brass, 0.5),
      `<path d="M30.6 45.2C32.6 44.6 35 44.8 37 45.4C35 46.2 32.6 46.2 30.6 45.2Z" fill="${INK.lapis}"/>`,
      k.line('M14.4 40L13.4 31.4', 0.7, INK.vellum),
      k.inlay('M13.9 33.2L16.8 34L14.2 37.2Z', INK.bone, 0.5),
      k.inlay('M9.8 40.4L19 39.2C18.4 41.8 17.2 43 14.6 43.2C12.4 43.4 10.6 42.4 9.8 40.4Z', INK.umber, 0.6),
      k.inlay('M19.4 44.2C19.4 41.4 21.4 39.4 24 38.8L32 38.6C34.8 39.2 36.6 41.4 36.8 44.4Z', INK.umber, 0.7),
      k.line('M20.4 42.2C22.4 40.8 26 40.4 28.6 40.4C31.4 40.4 34.2 40.8 35.8 42.2', 0.35, INK.vellum, 0.8),
      k.line('M22.4 39.6L34 39.4', 1.1),
      k.glint('M20.6 41.6C21.2 40.4 22.4 39.8 23.6 39.6', 0.6),
      // The house and its chimney.
      k.odd([
        `<path d="M24.2 44.2V42Q25.2 40.6 26.2 42V44.2ZM29.6 41.6H31V43H29.6Z" fill="${INK.gilt}"/>`,
        `<path d="M32.2 39H33.4V34.2H32.2ZM31.6 34.2H34V33.2H31.6Z" fill="${INK.lacquer}"/>`,
        k.line('M32.8 32.6C31.4 31.6 33.4 30.8 32.2 30C31.2 29.4 29.8 31 27.8 31C25.6 31 24.4 30 22.4 30.6', 0.9, INK.bone, 0.9),
      ].join('')),
      `</g>`,
      k.tone(bottle, INK.verdigris, 0.2),
      k.tone('M13.1 48.2L34.3 43.3C38.2 42.4 39.9 38.7 41.2 36.4L39.8 35.9C38 38.8 36.2 40.8 33.5 41.4L12.5 46.3Z', INK.lacquer, 0.4),
      k.glint('M8.6 29.5L20.4 26.8M33.6 24.2C35 24.6 36 25.4 37.1 26.7', 1.1),
      k.glint('M42.9 28L46.4 27.2M7.4 32.6L9.6 42.4', 0.7),
      k.part('M49.1 25.6L52.9 24.2Q53.9 24 54.2 25.4L55.3 30.1Q55.6 31.4 54.6 31.6L50.6 32.1Z', INK.vellum, 1),
      k.shade('M50.6 32.1L54.6 31.6Q55.6 31.4 55.3 30.1L54.7 27.6L50 28.6Z', 80, 0.9, 0.5),
      k.pin(12.6, 53.9),
    ].join('');
  },

  // The Vaulting Pole. A long ash pole, iron-shod for the turf, bowed at the middle by the weight
  // of a jump it remembers. The jumper let go long ago. His glove did not.
  springboard: (k) => {
    return [
      k.part('M7.4 57.2C8.6 54.2 12.6 53 16.4 53.6C19.6 54.2 21.6 55.8 22 57.6C17 58.4 11.6 58.4 7.4 57.2Z', INK.umber),
      k.line('M9.4 55.6L8.8 53.6M11 55L11.4 52.8M19.4 55.4L20.4 53.6M20.8 56.2L22.4 55', 0.6, INK.verdigris),
      k.part('M16.1 55.5Q52 44.5 42.5 7.6L39.5 8.4Q48 41.5 14.9 51.7Z', INK.vellum),
      k.shade('M16.1 55.5Q52 44.5 42.5 7.6L41.2 8Q50.3 43.2 15.6 53.9Z', 30, 1.2, 0.5),
      k.glint('M18.6 51.6Q48.4 42.6 40.4 10.4', 0.6),
      k.line('M24 52.5L22.3 48.9M24.7 52.1L23 48.6M33.5 46.5L31.1 43.6M34 46L31.6 43.2M40.1 38.7L37.1 36.9M40.5 38.2L37.4 36.4M43.2 31.6L39.9 30.6M43.4 30.9L40.1 30', 0.6, INK.umber),
      k.part('M44.7 24.7L44.8 21L44.6 17.1L44 13.1L43.3 9.7L42.8 7.5L39.2 8.5L39.7 10.5L40.3 13.8L40.8 17.5L40.9 21L40.8 24.4Z', INK.umber, 1),
      k.part('M16.1 55.7L18.1 55.1L16.8 50.9L14.9 51.5L12 53.6L12.5 55.6Z', INK.umber, 1),
      k.line('M12.2 54.6L9.2 56.8M12.2 54.6L8.8 54.4M12.2 54.6L10.4 57.6', 1, INK.umber),
      // The glove.
      k.odd([
        k.part('M34.2 19.4L38.6 22.4L33.6 32.2A4.8 1.8 38.5 0 1 26.1 26.2Z', INK.oxblood),
        k.inlay('M26.1 26.2A4.8 1.8 38.5 1 0 33.6 32.2A4.8 1.8 38.5 1 0 26.1 26.2Z', INK.lacquer, 0.6),
        k.shade('M38.6 22.4L33.6 32.2L31 30.4L36.4 20.9Z', 30, 1, 0.5),
        k.fine(`<path d="M35.6 21.6L29.6 29.4" fill="none" stroke="${INK.bone}" stroke-width="0.4" stroke-dasharray="0.9 0.7" opacity="0.7"/>`),
        k.part('M37.6 8.6C34.4 8.4 32.2 11 32.2 14.8C32.2 18.2 33.6 21 36.4 22.2L39.6 20.8V9Z', INK.oxblood),
        ...[9.2, 11.7, 14.2, 16.7].map((y) => k.part(`M36.8 ${y}L45 ${n(y - 0.8)}a1.3 1.3 0 0 1 0.2 2.6L36.8 ${n(y + 2.5)}Z`, INK.oxblood, 0.9)),
        k.shade('M32.2 14.8C32.2 18.2 33.6 21 36.4 22.2L39.6 20.8V18.6L45.6 17.6L45.4 19.6L36.8 21.2C35 20.4 33.6 18 33.4 14.8Z', 30, 0.9, 0.5),
        k.glint('M33.4 13.6C33.6 11.4 35 9.8 36.8 9.6M38.2 10.2L42.8 9.6M38.2 12.7L42.8 12.1M38.2 15.2L42.8 14.6M38.2 17.7L42.8 17.1', 0.6),
      ].join('')),
      k.pin(30, 46.8),
    ].join('');
  },

  // The Wandering Sigil. A schoolroom slate on which a student drew a sigil, as Spare taught, and
  // then wiped it away so as to forget it. It has turned up on the sponge.
  'the-wandering-sigil': (k) => {
    return [
      k.part('M6.3 12.3L45 6.8L48.9 34.5L10.2 40Z', INK.vellum),
      k.shade('M45 6.8L48.9 34.5L10.2 40L13.3 35.9L44.8 31.5L41.9 10.9Z', 80, 1.1, 0.5),
      k.inlay('M10.4 15.3L41.9 10.9L44.8 31.5L13.3 35.9Z', INK.lacquer, 0.8),
      k.tone('M10.4 15.3L41.9 10.9L44.8 31.5L13.3 35.9Z', INK.lapis, 0.3),
      k.line('M11.1 20.5L42.6 16.1M11.9 25.6L43.4 21.2M12.6 30.8L44.1 26.4', 0.35, INK.bone, 0.16),
      k.tone('M14.4 30.4C18.6 24 27.4 19.6 37.4 18.6C31 21.4 24.4 25.4 19.6 31.6C17.6 32.8 15.4 32.4 14.4 30.4ZM22 33.4C27.6 30.2 34 27.6 41.8 26.4C36 29.4 29.4 32 23.8 34.6Z', INK.bone, 0.16),
      k.line('M20.8 22.4C23 21 26 21.6 27 23.6M24 19.6L26.4 27', 0.6, INK.bone, 0.2),
      k.line('M6.3 12.3L10.4 15.3M45 6.8L41.9 10.9M48.9 34.5L44.8 31.5M10.2 40L13.3 35.9', 0.5, INK.umber),
      k.fine(k.line('M8.8 16.2L11.4 36.6M15 9.4L40.4 5.9', 0.35, INK.umber, 0.5)),
      k.glint('M7.4 13L42.6 8.1M7.5 14.1L10.8 37.5', 0.7),
      `<path d="${disc(46.7, 32.9, 0.8)}" fill="${INK.lacquer}"/>`,
      // The sponge, on its string, with the sigil on it.
      k.moves([
        k.line('M46.7 32.9C47.6 36.4 46.6 40.4 47.6 44.2', 1.7),
        k.line('M46.7 32.9C47.6 36.4 46.6 40.4 47.6 44.2', 0.8, INK.vellum),
        k.part('M42.6 47.4C42.4 44.8 45 43.4 47.6 43.8C50.4 43 53.6 44.4 54 47C55.4 48.8 54.6 52.4 52.2 53.4C50.4 55.2 46.6 55.4 44.6 53.8C42.2 53.2 41.4 49.6 42.6 47.4Z', INK.umber),
        k.shade('M54 47C55.4 48.8 54.6 52.4 52.2 53.4C50.4 55.2 46.6 55.4 44.6 53.8C48 53.6 52.6 51.4 54 47Z', 30, 1, 0.6),
        `<path d="${disc(44.6, 46.6, 0.6)}${disc(52.2, 45.8, 0.5)}${disc(53.4, 50.6, 0.6)}${disc(45.2, 52.4, 0.5)}${disc(49.6, 53.8, 0.5)}${disc(48.4, 45, 0.4)}" fill="${INK.lacquer}"/>`,
        k.odd(k.line('M43.8 49.6C45.4 47.6 47 51.4 48.8 49.2C50.2 47.6 51.6 47.8 52.6 49M46.4 45.8L49.6 53.2L51.2 52.6M46.4 45.8L48.4 45.2M53.4 49.4a0.7 0.7 0 1 1 0.1 0', 0.8, INK.bone)),
      ].join(''), 46.7, 32.9),
      k.pin(8.5, 13.9),
    ].join('');
  },
};
