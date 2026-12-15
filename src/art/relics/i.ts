import type { RelicId } from '../../game/types';
import { INK } from '../palette';
import type { RelicDraw } from './kit';

/**
 * Drawer I: master-mason, the-chisel, the-self-cutting-burin, whetstone, chalk, mortar, the-copper-nail, ancient-foundation, the-junction, the-single-cut, the-lapidary, sympathetic-cut.
 */

/** A round part as path data: a ball, a rivet, a dot of paint. */
const n = (v: number) => Math.round(v * 10) / 10;
const disc = (x: number, y: number, r: number) => `M${n(x - r)} ${y}a${r} ${r} 0 1 0 ${n(2 * r)} 0a${r} ${r} 0 1 0 ${n(-2 * r)} 0Z`;

export const DRAWINGS: Partial<Record<RelicId, RelicDraw>> = {
  // The Mason's Mark. A dressed ashlar with its mason's bow-and-arrow cut in the face. He was paid by
  // the stone, so on top sits a pebble he dressed just as carefully, and marked.
  'master-mason': (k) => {
    const top = 'M36 30L8 22L27 16L55 24Z';
    const left = 'M8 22L36 30V56L8 48Z';
    const right = 'M36 30L55 24V50L36 56Z';
    const panel = 'M10.2 25L33.8 31.8V53L10.2 46.2Z';
    const mark = 'M23.5 33.9Q17.5 37.7 23.5 44.9M17 37.6L28.5 40.9M26 38.1L28.5 40.9L26 42.1M15.5 35.3L17 37.6L15.5 38.9';
    const mLeft = 'M31.5 13.3L41 16V24.8L31.5 22.1Z';
    const mRight = 'M41 16L47.5 14V22.8L41 24.8Z';
    return [
      k.part(left, INK.vellum),
      k.fine(k.shade(panel, 75, 1.1, 0.28)),
      k.line(panel, 0.4, INK.umber, 0.6),
      k.part(right, INK.vellum),
      k.shade(right, 82, 1.3, 0.6),
      k.part(top, INK.bone),
      k.line(mark, 1.4),
      k.line('M24 34.6Q18.6 38 24 45.4M17.6 38.3L28.4 41.6', 0.45, INK.bone, 0.8),
      k.glint('M9.2 21.4L26.4 16.6', 0.9),
      k.glint('M8.9 24.2V46.6', 0.8),
      k.inlay('M36 33.6L34.8 35.4L36 36.4ZM8 44.6L9.4 47.2L8 47.6ZM50.8 22.8L53 23.4L51.4 24.4Z', INK.umber, 0.4),
      k.odd([
        k.tone('M41 24.8L47.5 22.8L51.6 24.2L45.4 26.4Z', INK.lacquer, 0.35),
        k.part(mLeft, INK.vellum, 0.9),
        k.part(mRight, INK.vellum, 0.9),
        k.shade(mRight, 82, 1, 0.6),
        k.part('M41 16L31.5 13.3L38 11.3L47.5 14Z', INK.bone, 0.9),
        k.line('M36.7 17.7Q34.7 19 36.7 21.4M34.5 18.9L38.4 20M37.6 19.1L38.4 20L37.6 20.5M34 18.1L34.5 18.9L34 19.4', 0.55),
        k.glint('M32.2 13.2L37.4 11.6', 0.6),
      ].join('')),
      k.pin(46, 37),
    ].join('');
  },

  // The Chisel. Octagon steel from a cathedral yard, its edge ground bright many times and its head
  // spread by a lifetime of the mallet. Somebody has tied a velvet cushion over the head.
  'the-chisel': (k) => {
    // Drawn upright, head at the top, and laid over on the diagonal.
    const at = (x: number, y: number) => [n(32 + (x + y - 64) * 0.7071), n(32 + (y - x) * 0.7071)] as const;
    const t = (d: string) => d.replace(/(-?\d*\.?\d+) (-?\d*\.?\d+)/g, (_, x, y) => at(+x, +y).join(' '));
    const dot = (x: number, y: number, r: number) => disc(...at(x, y), r);
    const steel = 'M28.8 16.4L35.2 16.4L35.2 45.4L38.2 55.6L38.4 59L25.6 59L25.8 55.6L28.8 45.4Z';
    const dark = 'M28.8 16.4L30.9 16.4L30.9 45.4L30 55.6L25.8 55.6L28.8 45.4Z';
    const head = 'M28.8 17.4C27.4 17.8 25.6 17.4 25.4 16C24.6 15.2 25 13.8 26.2 13.6L37.8 13.6C39 13.8 39.4 15.2 38.6 16C38.4 17.4 36.6 17.8 35.2 17.4C34.4 18.2 33.4 17.6 32.8 18.2C32.2 18.6 31.4 18.6 30.8 18.2C30.2 17.6 29.2 18.2 28.8 17.4Z';
    const cushion = 'M25.2 5C28.6 6.3 35.4 6.3 38.8 5C37.9 8.1 37.9 11.2 39 14.4C35.6 13.2 28.4 13.2 25 14.4C26.1 11.2 26.1 8.1 25.2 5Z';
    const cord = 'M25.4 14.2L28.6 19.2M38.6 14.2L35.4 20M28.6 19.2L35.4 20';
    return [
      k.part(t(steel), INK.bone),
      k.tone(t('M30.9 16.4L33.1 16.4L33.1 45.4L34 55.6L30 55.6L30.9 45.4Z'), INK.lapis, 0.16),
      k.tone(t(dark), INK.lapis, 0.3),
      k.shade(t(dark), 45, 1, 0.55),
      k.line(t('M30.9 17.8L30.9 45.4L30 55.6M33.1 17.8L33.1 45.4L34 55.6'), 0.5, INK.lacquer, 0.6),
      k.glint(t('M34.6 18.4L34.6 45.4L37.4 54.8'), 1.1),
      // The edge, ground bright again and again.
      k.inlay(t('M25.8 55.6L38.2 55.6L38.4 59L25.6 59Z'), INK.bone, 0.8),
      k.fine(k.line(t('M26.8 57.4L37.2 57.4M28.4 56.4L30.8 58.2M33.4 56.4L36 58.2'), 0.35, INK.umber, 0.6)),
      k.glint(t('M26.4 56.5L37.6 56.5'), 1.2),
      k.part(t(head), INK.bone, 1.1),
      k.tone(t(head), INK.lapis, 0.2),
      k.shade(t('M25.4 16C25.6 17.4 27.4 17.8 28.8 17.4C29.2 18.2 30.2 17.6 30.8 18.2C31.4 18.6 32.2 18.6 32.8 18.2L32.8 15.4L25 15.4Z'), 45, 0.9, 0.55),
      // The cushion, tied on over the head with a cord, so the mallet need not hurt it.
      k.odd([
        k.line(t(cord), 1.9),
        k.line(t(cord), 0.9, INK.oxblood),
        k.part(t('M35.6 19.6C37.8 17 40.6 17.4 40.2 19.4C39.8 21 37.4 20.4 35.6 19.6ZM35.6 19.6C37.4 21 39 23.6 37.6 24.4C36.2 25 35.6 22.4 35.6 19.6Z'), INK.oxblood, 0.8),
        k.line(t('M35.8 19.8C37.2 22.6 39.6 25.2 42.2 26M35.8 19.8C35.2 23.2 36 27 37.4 29'), 0.8, INK.oxblood),
        k.part(t(cushion), INK.verdigris, 1.2),
        k.shade(t('M26 10.6C26.1 11.9 25.8 13.2 25 14.4C28.4 13.2 35.6 13.2 39 14.4C38.2 13.2 37.9 11.9 37.9 10.6Z'), 45, 1.1, 0.5),
        k.line(t('M28.8 7.4C29.5 9.2 29.5 11.2 28.6 13M35.2 7.4C34.5 9.2 34.5 11.2 35.4 13'), 0.5, INK.lacquer, 0.5),
        k.inlay(dot(32, 9.8, 1.1), INK.gilt, 0.6),
        k.glint(t('M26.6 6.5C29.8 7.4 34.2 7.4 37.4 6.5'), 1.1),
        k.part(dot(25.2, 5, 1.3) + dot(38.8, 5, 1.3) + dot(25, 14.4, 1.3) + dot(39, 14.4, 1.3), INK.gilt, 0.8),
      ].join('')),
      k.pin(32, 34),
    ].join('');
  },

  // The Self-Cutting Burin. A cathedral engraver's graver, boxwood handle and a square steel point,
  // always sharp, and every morning somewhere else on the bench. It has packed a bundle.
  'the-self-cutting-burin': (k) => {
    const handle = 'M37.4 31.4C40.4 25.4 45 21.8 50.4 21.8C55.4 21.8 58.4 25.8 58.4 30.6C58.4 34.6 57 37.4 55 39H41.4C39.8 38.2 38.4 37.4 37.4 37Z';
    const shank = 'M34.6 32.6L11.4 35.8L6.2 39.6L34.6 36.6Z';
    const bag = 'M14.6 37.6C10.6 39.4 9.8 45 12.6 48C15.6 51 23.4 51 26 47.8C28.6 44.6 27.4 39.4 23.2 37.4C20.4 36.4 17.2 36.4 14.6 37.6Z';
    return [
      k.part(shank, INK.umber, 1.1),
      k.shade('M34.6 34.8L9 38.2L6.2 39.6L34.6 36.6Z', 0, 1, 0.6),
      k.glint('M32.6 33.1L13.6 35.8', 0.7),
      k.inlay('M11.4 35.8L6.2 39.6L13 38.2Z', INK.bone, 0.6),
      k.part('M33.6 31.6Q35.8 30.8 38 31.6V37.4Q35.8 38.2 33.6 37.4Z', INK.brass, 1),
      k.glint('M34.4 32.6H37.2', 0.6),
      k.part(handle, k.finish(INK.vellum, 'wood')),
      k.shade('M42 34.6C48 35 54.6 33.4 58.6 30V40H42Z', 25, 1.4, 0.5),
      k.fine(k.line('M40.6 31C43.4 27 46.8 25.2 50.4 25M43.6 35C46.8 31.4 50.6 29.8 55 30.4', 0.4, INK.umber, 0.7)),
      k.glint('M39.8 28.6C42.4 25 45.8 23.4 49.6 23.2', 1),
      k.odd(k.moves([
        k.part(bag, INK.oxblood, 1.1),
        k.shade('M19 40C24 40 28 42 27.6 46C26 49.6 21 50.4 16 49.6Z', 40, 1.3, 0.5),
        k.line('M19.6 38.4C18.4 42 17.6 45.6 18 49M22.2 38.6C23.6 41.6 24.4 44.6 24.2 48', 0.5, INK.lacquer, 0.6),
        `<path d="${disc(14.4, 42.2, 0.7)}${disc(16.4, 46.8, 0.7)}${disc(20.8, 44.2, 0.7)}${disc(24.4, 41.6, 0.7)}${disc(22.6, 48.2, 0.6)}${disc(13.4, 45.8, 0.5)}" fill="${INK.bone}"/>`,
        k.part('M16.4 36.6C15.2 34.6 13.8 33 12.4 32.4C14.6 31.6 17.4 33 18.8 35.4Z', INK.oxblood, 0.9),
        k.part('M20.4 35.2C21.4 32.8 23.4 31 25.6 31C24.8 32.8 23.6 34.8 22.4 36.6Z', INK.oxblood, 0.9),
        k.part('M17.2 34.8C18.4 33.4 21 33.4 22 34.8C22.6 36.2 21.4 37.8 19.6 37.8C17.8 37.8 16.6 36.2 17.2 34.8Z', INK.oxblood, 1),
        `<path d="${disc(14.8, 33.6, 0.5)}${disc(23.6, 32.4, 0.5)}" fill="${INK.bone}"/>`,
      ].join(''), 19.6, 35.4)),
      k.pin(49, 28.4),
    ].join('');
  },

  // Whetstone. A blue hone on its oak block, a smooth groove worn down the middle. Whatever its name
  // says, it cannot bear to be wet, and somebody has fitted it with an umbrella.
  whetstone: (k) => {
    const front = 'M12 38L48.5 21.7V33.7L12 50Z';
    const top = 'M12 38L48.5 21.7L54 14.2L17.5 30.5Z';
    const end = 'M48.5 21.7L54 14.2V26.2L48.5 33.7Z';
    const groove = 'M23.9 30.2Q33.2 28.5 48.1 19.4Q38.7 21 23.9 30.2Z';
    const canopy = 'M10.2 12C11.3 8.5 17.1 6.2 24.3 7.7C31.6 9.2 36 13.6 35.7 17.2Q32.2 16.1 29 17.1Q25.8 15.6 22.6 16.1Q19.9 14.4 16.3 14.5Q13.8 12.3 10.2 12Z';
    return [
      k.part(front, INK.lapis),
      k.shade('M12 38L48.5 21.7V28.7L12 45Z', 65, 1.5, 0.35),
      k.inlay('M12 45L48.5 28.7V33.7L12 50Z', INK.umber, 0.7),
      k.fine(k.line('M14 47.6C24 43.6 36 38.6 47 33.4', 0.4, INK.vellum, 0.5)),
      k.part(end, INK.lapis),
      k.inlay('M48.5 28.7L54 21.2V26.2L48.5 33.7Z', INK.umber, 0.6),
      k.shade(end, 0, 1, 0.6),
      k.part(top, INK.lapis),
      k.tone(top, INK.bone, 0.3),
      k.tone(groove, INK.bone, 0.3),
      k.shade('M23.9 30.2Q33.2 28.5 48.1 19.4Q35.3 25.7 23.9 30.2Z', 20, 1, 0.5),
      k.line(groove, 0.5, INK.lacquer, 0.7),
      k.glint('M27.3 28.1Q38.2 22.4 45.6 19.9', 0.7),
      k.glint('M13.5 37.2L47.3 22.1', 0.9),
      k.odd([
        k.inlay('M17.4 32.4C17.4 31.4 21.2 31.4 21.2 32.4C21.2 33.4 17.4 33.4 17.4 32.4Z', INK.brass, 0.6),
        k.part('M18.6 32.1L22 15.8L23.3 16.1L20 32.4Z', INK.umber, 0.7),
        k.fine(k.line('M21.4 16.9L13.4 13.2M23.4 17.3L32.2 17.1', 0.35, INK.lacquer, 0.8)),
        k.inlay('M20.8 18.8L21.3 16.7L23.6 17.2L23.2 19.3Z', INK.brass, 0.5),
        k.part(canopy, INK.oxblood, 1.1),
        k.shade('M24.3 7.7C31.6 9.2 36 13.6 35.7 17.2Q32.2 16.1 29 17.1Q25.8 15.6 22.6 16.1Z', 60, 1.1, 0.5),
        k.line('M24.3 7.7Q19 10.7 16.3 14.5M24.3 7.7L22.6 16.1M24.3 7.7Q28 12.6 29 17.1', 0.5, INK.lacquer, 0.7),
        k.glint('M12 11.1Q17.2 7.5 22.2 7.9', 0.8),
        k.inlay('M23.4 7.7L24.9 5L25.2 8.1Z', INK.brass, 0.5),
        `<path d="${disc(10.2, 12, 0.6)}${disc(16.3, 14.5, 0.6)}${disc(22.6, 16.1, 0.6)}${disc(29, 17.1, 0.6)}${disc(35.7, 17.2, 0.6)}" fill="${INK.brass}" stroke="${INK.lacquer}" stroke-width="0.4"/>`,
      ].join('')),
      k.pin(42.2, 34.6),
    ].join('');
  },

  // Chalk. A fat stick of mason's chalk, worn to a slant at one end and snapped at the other. In case
  // anyone should move it, it has drawn round itself on the velvet where it lies.
  chalk: (k) => {
    // Drawn lying level, then tipped a little.
    const at = (x: number, y: number) => [n(32 + (x - 32) * 0.986 - (y - 32) * 0.169), n(32 + (x - 32) * 0.169 + (y - 32) * 0.986)] as const;
    const t = (d: string) => d.replace(/(-?\d*\.?\d+) (-?\d*\.?\d+)/g, (_, x, y) => at(+x, +y).join(' '));
    const dot = (x: number, y: number, r: number) => disc(...at(x, y), r);
    const stick = 'M24.6 38.4C23.4 39.7 19.4 37.8 15.8 34.3C12.2 30.8 10.2 26.9 11.4 25.6L51.2 25.6L52.8 27.4L51.6 29.2L53.4 31L52.2 33.2L53.8 35.4L52.4 36.8L53 38.4Z';
    const face = 'M24.6 38.4C23.4 39.7 19.4 37.8 15.8 34.3C12.2 30.8 10.2 26.9 11.4 25.6C12.6 24.3 16.6 26.2 20.2 29.7C23.8 33.2 25.8 37.1 24.6 38.4Z';
    const ring = 'M30.4 42.7C38 43 50 42.6 54.8 42C57.8 41.5 58 34 57.3 28.2C56.9 24.6 55.1 22.5 52 22.2C42 21.4 24 21.6 13.2 22.3C8.5 22.7 6.4 27 7.5 31.4C8.5 35.6 12.2 39.9 18 41.7C21.4 42.7 25 43 27.6 42.5';
    return [
      k.part(t(stick), INK.bone),
      k.tone(t('M19 32L52.4 32L53.8 35.4L52.4 36.8L53 38.4L18.4 38.4C19.6 36.6 19.6 34.2 19 32Z'), INK.vellum, 0.85),
      k.fine(k.shade(t('M19.4 34.6L53.2 34.6L53 38.4L18.4 38.4Z'), 10, 1.3, 0.35)),
      k.tone(t('M51.2 25.6L52.8 27.4L51.6 29.2L53.4 31L52.2 33.2L53.8 35.4L52.4 36.8L53 38.4L50.6 38.4L51.2 36.6L49.8 35L50.6 33L49.2 31L50 29.2L49.4 27.4Z'), INK.vellum, 1),
      k.fine(k.tone(dot(50.8, 30.4, 0.5) + dot(51.4, 34.2, 0.4) + dot(50.4, 37.2, 0.3), INK.umber, 0.8)),
      k.inlay(t(face), INK.bone, 0.7),
      k.fine(k.line(t('M14 28.6L19.4 34M16.4 28.2L21.4 33.4M13.8 31.4L17.6 35.2'), 0.4, INK.vellum)),
      k.glint(t('M20.4 27.6L48.6 27.6'), 1.2),
      // The line it drew round itself, quickly and not quite all the way, and the dust it left doing so.
      k.odd([
        k.fine(`<path d="${t(ring)}" fill="none" stroke="${INK.bone}" stroke-width="1.1" stroke-linecap="round" stroke-dasharray="10 0.8 6 0.6" opacity="0.85"/>`),
        `<path d="${dot(28.4, 44, 0.5) + dot(26.2, 43.8, 0.3) + dot(9.4, 37.8, 0.4) + dot(11, 40.4, 0.3) + dot(56.6, 44, 0.4)}" fill="${INK.bone}" opacity="0.8"/>`,
      ].join('')),
      k.pin(34.3, 30.4),
    ].join('');
  },

  // Mortar. A bricklayer's trowel, its blade worn bright by sand, with a dab of mortar on it. Even
  // a small wall needs a good joint, so someone has built one, three courses high, on the blade.
  mortar: (k) => {
    const blade = 'M18.4 30.7Q32.6 18.4 56.1 7.9Q46.4 29.2 33.5 45.5Q32.1 46.9 30.7 45.5Q24 40 18.5 33.3Q17.1 31.9 18.4 30.7Z';
    return [
      k.part(blade, INK.umber),
      k.tone(blade, INK.bone, 0.3),
      k.tone('M25.3 28Q38.4 18.5 51 11.3L50.9 14Q38.4 24.2 27.8 33.3Z', INK.bone, 0.35),
      k.shade('M33.5 45.5Q46.4 29.2 56.1 7.9L53.6 11Q43.1 28.8 31.4 42.5Z', 45, 1.1, 0.6),
      k.glint('M20.3 30.1Q31.8 20.3 46.9 12.8', 0.9),
      k.part('M29 33.6V29L20.8 37.2L22.2 38.6L29.5 31.3V35.9Z', INK.umber, 0.9),
      k.part('M17.6 38.9Q12.7 41.9 9 46.7Q8.7 50.7 12.7 50.4Q17.5 46.7 20.5 41.8Z', INK.vellum, 1.1),
      k.shade('M19.5 40.8L9.9 50.4L12.3 52.8L21.9 43.2Z', 45, 1.2, 0.5),
      k.fine(k.line('M17.5 42.5Q14 44.6 11.8 48.1', 0.4, INK.umber, 0.7)),
      k.glint('M16.8 40.3Q13.4 42.6 10.3 46.6', 0.8),
      k.part('M20.1 36L17.4 38.6L20.8 42L23.4 39.3Z', INK.brass, 0.9),
      k.odd([
        k.inlay('M32.6 27.4C32 25.6 34.4 24.6 36.4 25C39 24 43 24.2 45.8 25C48.4 25.4 49.4 27.2 47.6 28.4C44.6 29.6 38.6 29.8 35 29.2C33.6 29 32.8 28.4 32.6 27.4Z', INK.bone, 0.7),
        k.part('M35.4 26.4V19.2L36.9 18H47.1V25.2L45.6 26.4Z', INK.bone, 0.8),
        k.inlay('M36.9 18L35.4 19.2H45.6L47.1 18Z', INK.vellum, 0.4),
        k.inlay('M35.4 24.4H40.2V26.4H35.4ZM40.8 24.4H45.6V26.4H40.8ZM35.4 21.8H37.5V23.8H35.4ZM38.1 21.8H42.9V23.8H38.1ZM43.5 21.8H45.6V23.8H43.5ZM35.4 19.2H40.2V21.2H35.4ZM40.8 19.2H45.6V21.2H40.8Z', INK.oxblood, 0.4),
        k.shade('M45.6 19.2L47.1 18V25.2L45.6 26.4Z', 90, 0.8, 0.6),
      ].join('')),
      k.pin(23.2, 31.6),
    ].join('');
  },

  // The Copper Nail. Driven through two oak beams at once, bright where the hammer struck and green
  // where the rain ran down. Copper is said to kill a tree; the upper beam has put out a leaf.
  'the-copper-nail': (k) => {
    const head = 'M26.2 19.2C26.2 18 28.4 17 31 17C33.6 17 35.8 18 35.8 19.2V20.2C35.8 21.4 33.6 22.4 31 22.4C28.4 22.4 26.2 21.4 26.2 20.2Z';
    return [
      k.part('M38 33H52L58 28H44Z', INK.umber, 1),
      k.tone('M38 33H52L58 28H44Z', INK.bone, 0.2),
      k.part('M52 33L58 28V38L52 43Z', INK.vellum),
      k.line('M53.6 37.8Q55 34.4 57 32.6M54.6 40.6Q56.6 36.6 57.6 35.4', 0.4, INK.umber, 0.8),
      k.part('M20 33H52V43H20Z', INK.umber),
      k.fine(k.line('M20 36.4C30 35.6 40 37.4 52 36M20 40C31 38.8 41 41 52 39.6', 0.4, INK.vellum, 0.5)),
      k.shade('M20 33H52V43H20Z', 0, 1.6, 0.35),
      k.part('M30 42.6L31 47.8L32 42.6Z', INK.brass, 0.8),
      k.tone('M30 42.6L31 47.8L32 42.6Z', INK.oxblood, 0.4),
      k.part('M6 23L12 18H44L38 23Z', INK.umber),
      k.tone('M6 23L12 18H44L38 23Z', INK.bone, 0.2),
      k.part('M38 23L44 18V28L38 33Z', INK.vellum),
      k.line('M39.6 27.6Q41 24.4 43 22.6M40.6 30.6Q42.6 26.6 43.6 25.4', 0.4, INK.umber, 0.8),
      k.part('M6 23H38V33H6Z', INK.umber),
      k.fine(k.line('M6 26.4C15 25.6 25 27.4 38 26M6 30C17 28.8 27 31 38 29.6', 0.4, INK.vellum, 0.5)),
      k.glint('M7 22.6L12.4 18.6H30', 0.7),
      k.tone('M28.6 23Q28.4 26 29.2 29.4Q29.8 26.4 30 23ZM32 23Q32.4 25 31.8 27.6Q33.2 25.2 33.2 23ZM25.4 21.6Q31 24.2 36.6 21.6Q31 19.4 25.4 21.6Z', INK.verdigris, 0.75),
      k.part(head, INK.brass, 1.1),
      k.tone(head, INK.oxblood, 0.5),
      k.inlay('M26.2 19.2C26.2 18 28.4 17 31 17C33.6 17 35.8 18 35.8 19.2C35.8 20.4 33.6 21.4 31 21.4C28.4 21.4 26.2 20.4 26.2 19.2Z', INK.brass, 0.5),
      k.tone('M26.2 19.2C26.2 18 28.4 17 31 17C33.6 17 35.8 18 35.8 19.2C35.8 20.4 33.6 21.4 31 21.4C28.4 21.4 26.2 20.4 26.2 19.2Z', INK.oxblood, 0.25),
      k.inlay('M28.4 18.9C28.4 18.4 29.4 18 30.4 18C31.6 18 32.4 18.4 32.4 18.9C32.4 19.4 31.6 19.8 30.4 19.8C29.4 19.8 28.4 19.4 28.4 18.9Z', INK.gilt, 0.3),
      k.odd(k.moves([
        k.line('M13 20.6C12.6 17.4 10.4 14.6 11.6 11.2', 0.8, INK.umber),
        k.part('M11.8 14.4C9.8 12.6 6.8 12.8 5.4 14.4C7.4 16 10.2 16 11.8 14.4Z', INK.verdigris, 0.8),
        k.part('M11.6 11.2C12.2 8.6 15 7.2 17.4 7.6C16.8 10.2 14.2 11.8 11.6 11.2Z', INK.verdigris, 0.8),
        k.line('M11.6 14.4L6.6 14.4M11.8 11L16.6 7.8', 0.35, INK.bone, 0.6),
      ].join(''), 13, 20.6)),
      k.pin(46.4, 38),
    ].join('');
  },

  // The Temple Step. From the stair of a fire temple, worn hollow by the bare feet of priests. A pebble
  // rested there so long it did what rolling stones never do, and gathered moss.
  'ancient-foundation': (k) => {
    const riser = 'M4 41Q24 47 44 41V52H4Z';
    const riser2 = 'M10.6 21Q30.6 25.8 50.6 21V32H10.6Z';
    const side = 'M44 52V41L50.6 32V21L57.2 12V34Z';
    const pebble = 'M30.6 38.1C30.4 35.1 33.2 33.7 36.4 33.7C39.9 33.7 42.4 35.1 42.1 37.8C41.9 40.4 39.2 41.7 36.4 41.7C33.2 41.7 30.9 40.8 30.6 38.1Z';
    return [
      k.part('M10.6 21Q30.6 25.8 50.6 21L57.2 12H17.2Z', INK.vellum),
      k.tone('M16 22.1Q31 15.6 46 22Q31 24.8 16 22.1Z', INK.bone, 0.35),
      k.shade('M16 22.1Q18.6 17.6 28 17.8Q21.6 19.2 21.8 23Z', 120, 1.1, 0.5),
      k.line('M16 22.1Q31 15.6 46 22', 0.5, INK.umber, 0.8),
      k.glint('M12.2 21.3Q30.6 25.6 49 21.3M18.6 12.8H40', 0.8),
      k.part(riser2, INK.vellum),
      k.fine(k.shade(riser2, 95, 1.6, 0.25)),
      k.part('M4 41Q24 47 44 41L50.6 32H10.6Z', INK.vellum),
      k.tone('M9 42.3Q25 33 41 41.8Q25 45.9 9 42.3Z', INK.bone, 0.35),
      k.shade('M9 42.3Q12.4 35.4 24 35.6Q16 37.6 16.4 43.6Z', 120, 1.1, 0.5),
      k.line('M9 42.3Q25 33 41 41.8', 0.5, INK.umber, 0.8),
      k.glint('M5.6 41.3Q24 46.4 42.4 41.3', 1),
      k.part(riser, INK.vellum),
      k.fine(k.shade(riser, 95, 1.6, 0.25)),
      k.part(side, INK.vellum),
      k.shade(side, 70, 1.2, 0.6),
      k.fine(k.line('M47.6 47L46.6 48.8M7 49.4L9 48.8M30 29.6L32 29.2', 0.5, INK.umber, 0.7)),
      k.odd([
        k.tone('M33.6 39C33.6 37.1 35.9 36.5 38 36.5C40.5 36.7 43.1 37.8 42.8 39.9C42.6 41.5 40.5 42.4 38.2 42.4C35.7 42.4 33.6 41.1 33.6 39Z', INK.lacquer, 0.45),
        k.part(pebble, INK.umber, 1),
        k.tone(pebble, INK.bone, 0.25),
        k.glint('M32.3 39.7Q33.2 40.8 35.2 41.1', 0.6),
        k.inlay('M30.4 37.8Q29.3 35.3 31.6 34.6Q31.8 32.5 34.1 32.8Q35.2 31.2 37.3 32.1Q39.4 31.4 40.3 33.2Q42.8 33.7 42.4 36.2Q43.3 37.6 42.1 38.1Q41.5 39.2 40.3 38.5Q39.4 39.9 38 39Q36.6 40.1 35.5 39Q34.1 39.9 33.2 38.8Q31.8 39.4 31.3 38.3Q30.6 38.8 30.4 37.8Z', INK.verdigris, 0.6),
        k.line('M30.9 34.4l-0.6-0.5M33.4 32.5l-0.3-0.8M36.4 31.6l0-0.9M39.6 32.1l0.5-0.8M41.9 33.9l0.7-0.5M33.6 36.2q1.1 0.7 2.3 0M37.1 35.1q1.4 0.7 2.5-0.2', 0.35, INK.lacquer, 0.7),
        k.glint('M32 35.1Q32.9 33.9 34.3 33.7M35.7 33Q36.9 32.3 38.2 32.5', 0.5),
      ].join('')),
      k.pin(53.9, 26),
    ].join('');
  },

  // The Meeting Stone. A whitewashed guide post where several roads meet, with a carved hand for
  // each road. Anyone arriving is greeted: one hand has come around to raise the post's cap.
  'the-junction': (k) => {
    const post = 'M24.6 47.6L25.8 19.4H34.2L35.4 47.6Z';
    return [
      k.part('M15 49.6L20.6 45.6H48.6L43 49.6Z', INK.vellum, 1.1),
      k.part('M15 49.6H43V57H15Z', INK.vellum, 1.1),
      k.part('M43 49.6L48.6 45.6V53L43 57Z', INK.vellum, 1.1),
      k.shade('M43 49.6L48.6 45.6V53L43 57Z', 80, 1.1, 0.6),
      k.part('M25.6 25.6L13 24.4V29.2L25.5 30.4Z', INK.bone, 1),
      k.part('M13.4 23.8L11.4 24V29.8L13.4 30Z', INK.bone, 0.8),
      k.part('M11.6 24.6Q8.6 24 7.4 25.4L4.4 25.2Q3.4 26.1 4.4 27Q6.4 27.2 7.4 27.2Q7 29.6 9.4 29.8H11.6Z', INK.bone, 0.9),
      k.part('M35 33L48.6 34.4V39L35.1 37.6Z', INK.bone, 1),
      k.part('M48.4 33.6L50.4 33.8V39.8L48.4 39.6Z', INK.bone, 0.8),
      k.part('M50.2 34.2Q53.4 33.8 54.4 35.2L57.6 35.2Q58.6 36 57.6 36.8Q55.6 37 54.6 37.2Q55 39.4 52.6 39.6H50.2Z', INK.bone, 0.9),
      k.shade('M13 27.8L25.5 29V30.4L13 29.2ZM35 36.2L48.6 37.6V39L35.1 37.6Z', 0, 0.8, 0.6),
      k.part(post, INK.bone),
      k.shade('M31.8 19.4H34.2L35.4 47.6H32.6Z', 90, 1.1, 0.6),
      k.line('M28.4 19.4L27.8 47.6M31.8 19.4L32.6 47.6', 0.4, INK.umber, 0.6),
      k.inlay('M25.8 19.4Q30 17.4 34.2 19.4Q30 21.2 25.8 19.4Z', INK.bone, 0.6),
      k.tone('M30 19.6Q32 18.8 33.6 19.6Q32 20.4 30 19.6Z', INK.lacquer, 0.3),
      k.part('M29.4 18.8V16.4H30.6V18.8Z', INK.umber, 0.5),
      k.tone('M27 36C28 34 30.4 35 30.8 37C30.6 39 28 39.6 27.2 38ZM18.6 52C20.6 50.6 23.6 51.2 24 53C22.6 54.4 19.6 54.2 18.6 52Z', INK.verdigris, 0.5),
      k.glint('M27 22V46', 0.8),
      k.odd(k.moves([
        k.part('M33.6 20.9L39.9 19.7L37.4 16.8L39.8 14.4L45 19.7Q46.2 22 44 23L34.4 25.1Z', INK.bone, 1),
        k.shade('M34.4 25.1L44 23Q46.2 22 45 19.7L43.6 21.4L34.2 23.4Z', 0, 0.8, 0.5),
        k.part('M37.4 17.2Q35.6 16.2 35.6 14.4Q36 13.2 37.2 13.2L39.2 12.4Q40.4 12.2 40.6 13.2L41.6 13.4Q42.4 14 41.4 14.8L40.6 16.2Z', INK.bone, 0.8),
        k.part('M24 14.8Q24.5 16.7 31.1 15Q37.7 13.4 37.2 11.6Q36.8 10 30.2 11.6Q23.6 13.3 24 14.8Z', INK.bone, 1),
        k.part('M25.7 13.8C24.6 9.3 26.4 7.2 29 6.6C31.5 6 34.1 7 35.2 11.4Q30.7 13.8 25.7 13.8Z', INK.bone, 1),
        k.shade('M30.6 6.4C32.6 6.5 34.3 7.7 35.2 11.4Q33.5 12.5 32.2 12.8Z', 60, 1, 0.5),
        k.glint('M26.5 11.7C26.2 9.8 27.1 8.3 28.6 7.6', 0.7),
        `<path d="${disc(28.8, 5.8, 1.2)}" fill="${INK.bone}" stroke="${INK.lacquer}" stroke-width="0.8"/>`,
      ].join(''), 34, 23)),
      k.pin(30, 40.4),
    ].join('');
  },

  // The Single Cut. A rough block of dark slate, untouched but for one clean stroke made with great
  // care, after which the chisel was put away. The stroke has since been framed and hung.
  'the-single-cut': (k) => {
    const front = 'M9 28L31 22.4L48 26.4L52.4 44L41 54L14 52.4L7.4 40.4Z';
    const top = 'M9 28L16.6 19.4L37.6 15.2L54 20.4L48 26.4L31 22.4Z';
    const side = 'M48 26.4L54 20.4L58 35.6L52.4 44Z';
    return [
      k.part(front, INK.umber),
      k.tone(front, INK.bone, 0.1),
      k.fine(k.shade('M7.4 40.4L14 52.4L41 54L52.4 44L50 34Q30 48 7.4 40.4Z', 35, 1.5, 0.4)),
      k.part(top, INK.umber),
      k.tone(top, INK.bone, 0.28),
      k.part(side, INK.umber),
      k.shade(side, 70, 1.1, 0.65),
      k.glint('M10 27.4L16.8 20.2L37.4 16.2', 0.9),
      k.glint('M9.6 29.4L8.6 39.4', 0.7),
      k.glint('M31.2 23.4L47.4 27.2', 0.5),
      k.line('M23 40.5L37.8 36.5', 1.2),
      k.line('M23.3 41.1L38 37.1', 0.45, INK.bone, 0.9),
      k.odd([
        k.line('M19 32.4L30.4 26.8L41.4 30.8', 0.45, INK.vellum),
        `<path d="${disc(30.4, 26.8, 0.8)}" fill="${INK.brass}" stroke="${INK.lacquer}" stroke-width="0.4"/>`,
        k.inlay('M17.5 33.1L42.6 31.3L43.5 44.1L18.4 45.9ZM20 35.3L20.6 43.3L41 41.9L40.4 33.9Z', INK.gilt, 0.8),
        k.line('M19.1 34.5L41.2 32.9L41.9 42.7', 0.4, INK.brass),
        `<path d="${disc(17.5, 33.1, 1.3)}${disc(42.6, 31.3, 1.3)}${disc(43.5, 44.1, 1.3)}${disc(18.4, 45.9, 1.3)}" fill="${INK.gilt}" stroke="${INK.lacquer}" stroke-width="0.6"/>`,
        k.glint('M19.4 33.4L30 32.6', 0.6),
      ].join('')),
      k.pin(19.4, 22.6),
    ].join('');
  },

  // The Lapidary. A cutter's loupe, horn-handled, over a sapphire. Stones that pass beneath it come
  // away heavier, and here is why: the glass has run, and a drop of it is about to join the stone.
  'the-lapidary': (k) => {
    const ring = 'M14 25A13.6 12.2 0 1 1 41.2 25A13.6 12.2 0 1 1 14 25ZM16.4 25A11.2 9.8 0 1 0 38.8 25A11.2 9.8 0 1 0 16.4 25Z';
    const glass = 'M16.4 25A11.2 9.8 0 1 1 38.8 25A11.2 9.8 0 1 1 16.4 25Z';
    const handle = 'M43.8 13.6L54.2 4.9Q58.1 3.4 58.6 6.6Q59 8.4 57.6 9.3L46.6 17.2Z';
    const drop = 'M26.2 36.6C26 38.6 25 40 25 41.6C25 43.2 26.2 44.2 27.6 44.2C29 44.2 30.2 43.2 30.2 41.6C30.2 40 29.2 38.6 29 36.6';
    return [
      k.part('M21 46.6H31L34.6 50.2L26 57.6L17.4 50.2Z', INK.lapis),
      k.shade('M26 46.6H31L34.6 50.2L26 57.6Z', 60, 1, 0.5),
      k.line('M17.4 50.2H34.6M21 46.6L22.6 50.2L26 46.6L29.4 50.2L31 46.6M20 50.2L26 57.6L32 50.2M23.4 50.2L26 57.6L28.6 50.2', 0.4, INK.lacquer, 0.8),
      k.glint('M21.6 47.6L23.4 49.6M18.8 50.8L22 54', 0.7),
      k.part(handle, INK.umber, 1.1),
      k.shade('M46.6 17.2L57.6 9.3Q59 8.4 58.6 6.6L45.4 15.6Z', 40, 1, 0.6),
      k.fine(k.tone('M48 13.6C49 12.2 51 11.4 51.6 12.4C51 13.8 49 15 48 13.6ZM53.6 8.6C54.6 7.6 56 7.8 55.6 9C54.8 9.8 53.8 9.6 53.6 8.6Z', INK.oxblood, 0.7)),
      k.glint('M45.2 13.4L53.8 6.4', 0.7),
      k.part('M42.3 14.7L43.7 13.5L46.7 17.3L45.3 18.5Z', INK.brass, 0.8),
      k.part('M38.4 18.7L42.8 15.3L44.8 17.9L40.4 21.3Z', INK.brass, 0.9),
      k.tone(glass, k.finish(INK.bone, 'glass'), 0.15),
      k.tone('M16.8 27.4A11.2 9.8 0 0 0 38.4 27.4Q27.6 31.4 16.8 27.4Z', INK.bone, 0.18),
      k.line(glass, 0.6),
      k.glint('M19.4 22C20.4 18.4 23.6 16.2 27.4 15.8', 1.4),
      k.glint('M21.2 25.6C21 24.6 21.2 23.6 21.6 22.8', 0.8),
      k.line('M35.6 29.2C34.4 31 32.4 32.4 30 33', 0.7, INK.bone, 0.5),
      `<path d="${disc(33.2, 18.6, 0.7)}" fill="${INK.bone}"/>`,
      k.part(ring, INK.brass, 1),
      k.shade('M41.2 25A13.6 12.2 0 0 1 27.6 37.2V34.8A11.2 9.8 0 0 0 38.8 25Z', 50, 1, 0.55),
      k.glint('M16.2 21.6C17.8 17.2 22 14 27 13.4', 0.7),
      k.odd(k.moves([
        k.tone(drop, INK.bone, 0.3),
        k.line(drop, 0.6),
        k.glint('M26.4 40.6C26.4 41.6 26.6 42.2 27 42.6', 0.7),
      ].join(''), 27.6, 37)),
      k.pin(55.6, 7.6),
    ].join('');
  },

  // Sympathetic Cut. Two tuning forks of one pattern on a mahogany box: strike one and the other
  // answers. The second was cut in stone by a mason who should have known better. It answers anyway.
  'sympathetic-cut': (k) => {
    const fork1 = 'M15.6 9.4H18.2V27.6Q18.2 29.6 20 29.6Q21.8 29.6 21.8 27.6V9.4H24.4V27.8Q24.4 32.6 21 33.4V40.6H19V33.4Q15.6 32.6 15.6 27.8Z';
    const fork2 = 'M35.8 11.2L40.2 10.2L40.4 27.2Q40.6 29.8 42.2 29.8Q44 29.8 44.2 27.2L44 12L45.6 10.6L46.6 11.8L48.4 11L48.6 28Q48.4 34 44.2 35L44.4 40.6H40L40.2 35Q36 34 35.8 28.4L36.2 20Z';
    return [
      k.part('M8 44L13 39.4H57L52 44Z', INK.oxblood),
      k.tone('M8 44L13 39.4H57L52 44Z', INK.bone, 0.2),
      k.part('M8 44H52V55H8Z', INK.oxblood),
      k.fine(k.line('M8 47.6C20 46.8 36 48.4 52 47.4M8 51.6C24 50.6 38 52.4 52 51.2', 0.4, INK.lacquer, 0.6)),
      k.part('M52 44L57 39.4V50.4L52 55Z', INK.oxblood),
      k.shade('M52 44L57 39.4V50.4L52 55Z', 80, 1, 0.6),
      k.inlay('M53.2 45.4L55.8 43V49.4L53.2 51.8Z', INK.lacquer, 0.5),
      k.glint('M9.6 43.6L13.6 40.4H40', 0.7),
      k.part(fork1, INK.brass, 1),
      k.shade('M21.8 9.4H24.4V27.8Q24.4 32.6 21 33.4V40.6H20V33Q23 31.6 23 27.6V9.4Z', 90, 0.9, 0.6),
      k.glint('M16.6 10.6V27.6', 0.7),
      `<path d="${disc(20, 41.2, 1.7)}" fill="${INK.brass}" stroke="${INK.lacquer}" stroke-width="0.8"/>`,
      k.line('M13.4 11Q12.4 14 13.4 17M26.6 11Q27.6 14 26.6 17', 0.6, INK.bone, 0.8),
      k.odd(k.moves([
        k.part(fork2, INK.vellum, 1.1),
        k.shade('M46.4 11.4L48.4 11L48.6 28Q48.4 34 44.2 35L44.4 40.6H42.8V34Q46.6 32.6 46.6 28Z', 90, 0.9, 0.55),
        k.fine(k.line('M37 14l2 1.4M36.8 18.4l2 1.4M36.8 23l2 1.4M45.2 15l2 1.4M45.2 19.4l2 1.4M45.2 24l2 1.4', 0.4, INK.umber, 0.7)),
        k.line('M33.6 12.4Q32.6 15.4 33.6 18.4M50.8 12.4Q51.8 15.4 50.8 18.4M32 13.8Q31.2 15.4 32 17M52.4 13.8Q53.2 15.4 52.4 17', 0.6, INK.bone, 0.8),
        `<path d="${disc(42.2, 41.2, 1.9)}" fill="${INK.vellum}" stroke="${INK.lacquer}" stroke-width="0.8"/>`,
      ].join(''), 42.2, 41)),
      k.pin(12.6, 49.6),
    ].join('');
  },
};
