import { ENGRAVED } from '../../edition';
import type { RelicId } from '../../game/types';
import { INK } from '../palette';
import type { RelicDraw } from './kit';

/**
 * Drawer F: shopkeepers-favor, corner-shop, the-bargain, crownless-fortune, small-fortune, the-hoarder, the-collector, the-curator, appraiser, three-pockets, satchel, rain-check.
 */

const n = (v: number) => Math.round(v * 10) / 10;
/** A round part as path data; `cw` 1 winds it the other way, to cut a hole. */
const disc = (x: number, y: number, r: number, cw = 0) =>
  `M${n(x - r)} ${y}a${r} ${r} 0 1 ${cw} ${n(2 * r)} 0a${r} ${r} 0 1 ${cw} ${n(-2 * r)} 0Z`;
/** An oval, the same way. */
const oval = (x: number, y: number, rx: number, ry: number, cw = 0) =>
  `M${n(x - rx)} ${y}a${rx} ${ry} 0 1 ${cw} ${n(2 * rx)} 0a${rx} ${ry} 0 1 ${cw} ${n(-2 * rx)} 0Z`;
const box = (x0: number, y0: number, x1: number, y1: number) => `M${x0} ${y0}H${x1}V${y1}H${x0}Z`;
/** A spot of ink with no outline: a hole, a bead, an eye. */
const dot = (x: number, y: number, r: number, ink: string = INK.lacquer) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${ink}"/>`;
/** Running stitches along a seam. */
const stitch = (d: string, ink: string = INK.vellum, o = 0.75) =>
  `<path d="${d}" fill="none" stroke="${ink}" stroke-width="0.5" stroke-dasharray="1.1 0.9" opacity="${o}"/>`;

export const DRAWINGS: Partial<Record<RelicId, RelicDraw>> = {
  // The Shopkeeper's Favor. A brass key from behind his counter, bent from years of forcing the
  // till and green with handling. Its teeth are all its own but one, which is gold, like his.
  'shopkeepers-favor': (k) => {
    const shank = 'M24.9 19.8L36 28.5Q38 30 38.5 32.4L40.2 40.4L48.3 38.7Q50 38.3 50.4 40.1Q50.8 41.8 49 42.2L45.7 42.9L46.1 44.7L49.4 44Q51.2 43.6 51.5 45.4Q51.9 47.1 50.2 47.5L46.8 48.2L47.2 49.8L50.7 49Q52.3 48.7 52.6 50.2Q52.9 51.7 51.4 52L43 53.8L38.5 54.8L34 33.6Q33.8 32.6 32.6 31.6L22.1 23.5Z';
    const collar = 'M23.6 16.9L26.3 19L21.6 25L19 22.9Z';
    return [
      k.part(shank, INK.brass, 1.2),
      k.shade('M23.5 22L36.3 32L34.5 34.4L21.6 24.4Z', 38, 1.3, 0.5),
      k.shade('M36.4 31.8L41.2 54.2L43.2 53.8L38.5 31.4Z', 78, 1.2, 0.45),
      k.shade('M42.4 39.9L45.3 53.3L53.5 51.6L50.6 38.2Z', 168, 1.3, 0.4),
      // verdigris where the old brass is never rubbed
      k.tone('M34.4 31.2C35.6 30.6 37 31.4 37.4 33C37.8 34.6 36.4 35.6 35.4 35ZM47.4 39.1L48.3 38.7Q50 38.3 50.4 40.1Q50.8 41.8 49 42.2L47.6 42.5ZM48.4 49.5L50.7 49Q52.3 48.7 52.6 50.2Q52.9 51.7 51.4 52L48.6 52.6Z', INK.verdigris, 0.55),
      k.line('M36.8 29.1Q35.9 31.3 34.3 33.1', 0.6, INK.lacquer, 0.7),
      k.line('M42.4 39.9L45.3 53.3', 0.5, INK.lacquer, 0.55),
      k.glint('M25.6 21.6L34.9 28.9', 1),
      k.glint('M35.3 34.7L39.2 53.4', 0.9),
      k.part(disc(15, 15, 9) + disc(15, 15, 4.4, 1), INK.brass),
      k.shade('M21.9 9.2A9 9 0 0 1 9.2 21.9L12.2 18.4A4.4 4.4 0 0 0 18.4 12.2Z', 38, 1.3, 0.45),
      k.tone('M23.1 17.2A8.4 8.4 0 0 1 14.3 23.4L14.5 20.6C15.6 20.2 16 19.4 17 19.6C18.2 19.8 18.6 19.4 19.2 18.6C19.6 17.8 19.4 17.2 19.9 16.8Z', INK.verdigris, 0.55),
      k.fine(k.line(disc(15, 15, 6.7), 0.45, INK.lacquer, 0.45)),
      // rubbed bright where the thumb goes
      k.glint('M7.4 13.7A7.7 7.7 0 0 1 13.9 7.4', 1.3),
      k.glint('M19.9 16.3A5.1 5.1 0 0 1 15.9 20', 0.7),
      k.part(collar, INK.brass, 1),
      k.shade(collar, 38, 1, 0.5),
      k.line('M25 18L20.3 24', 0.5, INK.lacquer, 0.6),
      // The gold tooth.
      k.odd([
        k.inlay('M45.7 44.8L49.4 44Q51.2 43.6 51.5 45.4Q51.9 47.1 50.2 47.5L46.4 48.3Z', INK.gilt, 0.9),
        k.glint('M46.8 45.3L49.8 44.7Q50.7 44.6 51 45.5', 0.9),
      ].join('')),
      k.pin(9.9, 19.3),
    ].join('');
  },

  // The Corner Stall. A painted model of a market stall that stands on a corner, with an awning
  // over each bend in the road. Its pennant has learned to go around the corner too.
  'corner-shop': (k) => {
    const back = 'M9 38V22L32 17L55 22V38L32 33.5Z';
    const top = 'M9 38L32 33.5L55 38L32 43Z';
    const faceR = 'M32 43L55 38V52.5L32 58Z';
    // two awnings (s -1 left, 1 right) of six scallops, striped on every other one
    const x = (s: number, i: number) => n(32 + s * 26.5 * (1 - i / 6));
    const sc = (s: number, i: number) => `A2.2 2.2 0 0 ${s > 0 ? 1 : 0} ${x(s, i)} ${n(26 + 0.4 * i)}`;
    const awn = (s: number) => `M32 13L${32 + 24 * s} 18.5L${x(s, 0)} 26${[1, 2, 3, 4, 5, 6].map((i) => sc(s, i)).join('')}Z`;
    const stripes = (s: number) => [0, 1, 2].map((j) => `M${32 + s * 8 * j} ${n(13 + 1.83 * j)}L${32 + s * (8 * j + 4)} ${n(13.9 + 1.83 * j)}L${x(s, 5 - 2 * j)} ${n(28 - 0.8 * j)}${sc(s, 6 - 2 * j)}Z`).join('');
    const flag = 'M32.6 5L44.6 5.4L44.4 15.4L42.9 13.8L41.4 15.6V8.6L32.6 9Z';
    return [
      k.part(back, INK.umber),
      k.shade(back, 0, 1.1, 0.7),
      k.part(box(31, 20, 33, 43) + box(8.2, 24, 10, 38.6) + box(54, 24, 55.8, 38.6), INK.umber, 1),
      k.part('M9 38L32 43V58L9 52.5Z', INK.verdigris),
      k.part(faceR, INK.verdigris),
      k.shade(faceR, 90, 1.3, 0.5),
      k.fine(k.line('M15 39.3V53.9M21 40.6V55.4M27 41.9V56.8M37 41.9V56.8M43 40.6V55.4M49 39.3V53.9', 0.5, INK.lacquer, 0.55)),
      k.glint('M10.4 39.6V51', 0.7),
      k.part(top, INK.vellum, 1.1),
      k.glint('M11 38.2L31 42.6', 0.8),
      // a cheese, and a sack of meal open for the scoop
      k.inlay('M17.4 37.6V39.2C17.4 40.2 25.2 40.2 25.2 39.2V37.6Z', INK.brass, 0.7),
      k.inlay(oval(21.3, 37.6, 3.9, 1), INK.gilt, 0.6),
      k.inlay('M37.6 39.4C36.6 37 37 34.8 38 33.4H44.2C45.2 34.8 45.6 37 44.6 39.4Z', INK.bone, 0.8),
      k.inlay(oval(41.1, 33.4, 3.2, 1.1), INK.bone, 0.7),
      k.inlay(oval(41.1, 33.4, 2.4, 0.6), INK.brass, 0.4),
      k.part(awn(-1), INK.bone, 1.1),
      k.inlay(stripes(-1), INK.oxblood, 0.5),
      k.glint('M30 13.9L10 18.6', 0.8),
      k.part(awn(1), INK.bone, 1.1),
      k.inlay(stripes(1), INK.oxblood, 0.5),
      k.shade(awn(1), 100, 1.6, 0.35),
      k.part(box(31.6, 4.6, 32.6, 13) + disc(32.1, 4.2, 1.1), INK.brass, 0.8),
      // The pennant, which turns the corner with the wind.
      k.odd(k.moves([
        k.inlay(flag, INK.gilt, 0.9),
        k.line('M41.4 8.6L44.6 5.4', 0.5),
        k.shade('M41.4 8.6H44.5V15.4H41.4Z', 90, 1.1, 0.45),
        k.glint('M33.6 6H40.8', 0.6),
      ].join(''), 32.6, 7)),
      k.pin(14.4, 45.6),
    ].join('');
  },

  // The Bargain. A shop tag in the Shopkeeper's hand, good for one small kindness each visit, as
  // they have been since Ostanes. Its string ends in a fish hook, as bargains do.
  'the-bargain': (k) => {
    const tag = 'M18.5 14.5L26.7 13.9L54.8 32.1L45.3 46.8L37.7 48.4L14.2 33.2L11.5 25.5Z' + disc(19.9, 23.2, 1.6, 1);
    const hook = 'M9.4 43.4V51.2C9.4 56.6 16.4 56.8 16.4 51.2V48.4';
    const barb = 'M16.4 48.4L14.6 51.4';
    return [
      k.part(tag, INK.vellum, 1.1),
      k.shade('M17.6 30.6L44.5 48.1L42.3 51.4L15.4 34Z', 33, 1.5, 0.3),
      k.line('M28.2 18.1L51.7 33.3', 0.5, INK.oxblood, 0.8),
      k.line('M27.6 20.8L48.6 34.4M25.6 23.8L44.1 35.8M23.7 26.8L44.2 40.2M21.7 29.8L35.1 38.6', 0.55, INK.umber, 0.75),
      k.fine(k.line('M28.4 16.2L17 33.8', 0.4, INK.oxblood, 0.5)),
      k.inlay('M45.3 46.8L40.7 43.8L37.7 48.4Z', INK.bone, 0.7),
      k.glint('M19.4 15.5L26.5 14.8L45.9 27.4', 0.8),
      k.inlay(disc(19.9, 23.2, 3.1) + disc(19.9, 23.2, 1.6, 1), INK.brass, 0.7),
      k.glint('M17.6 21.6A2.6 2.6 0 0 1 19.6 20.4', 0.5),
      k.moves([
        k.line('M19.9 23.2C17 19.4 11 15.6 8.4 19.6C6.2 23 10.6 27.4 9.8 32.6C9.4 35.6 8.6 38.4 9.4 41.6', 0.7, INK.bone),
        // The fish hook.
        k.odd([
          k.line(disc(9.4, 42.5, 1), 1.4),
          k.line(disc(9.4, 42.5, 1), 0.7, INK.brass),
          k.line(hook + barb, 2),
          k.line(hook + barb, 1.1, INK.brass),
          k.glint('M10.2 45V51.4', 0.5),
        ].join('')),
      ].join(''), 19.9, 23.2),
      k.pin(44.6, 35),
    ].join('');
  },

  // Crownless Fortune. A fat purse of oxblood leather, full to the strings, with no crest on it
  // anywhere. Its owner preferred not to say whose it had been, and so, it seems, does the purse.
  'crownless-fortune': (k) => {
    const body = 'M24.6 21C13.6 23.6 6.4 33 7.4 43C8.4 53 18.6 58 31 58C43.4 58 53.6 53 54.6 43C55.6 33 48.4 23.6 37.4 21Z';
    const frill = 'M24.2 20.8C20.6 19.6 16.4 17.2 15.8 14.2C15.4 12.2 17.2 11.2 19.2 11.8C20.6 10 23.4 9.6 25.4 10.6C27.6 8.8 31.2 9 33 10.6C35.6 9.6 38.6 10.6 39.6 12.6C41.6 13.4 42.4 15.6 41.2 17.6C40.4 19 39.2 20 37.8 20.8Z';
    const mask = 'M13.6 30.6C16 26.6 24 26 31 29.4C38 26 46 26.6 48.4 30.6C49.8 34 47 37.6 42.4 37.6C38.4 37.6 34.4 35.2 31 33.4C27.6 35.2 23.6 37.6 19.6 37.6C15 37.6 12.2 34 13.6 30.6Z';
    const eyes = 'M19 32C20.8 34 25.4 33.6 27 31.6C25 29.6 20.6 29.8 19 32ZM35 31.6C36.6 33.6 41.2 34 43 32C41.4 29.8 37 29.6 35 31.6Z';
    const tails = 'M52.8 31.4C55 30.4 56.6 28.4 57.6 26.6L58.6 27.6C57.6 29.6 55.6 31.6 53 32.4ZM53 32.6C55.4 33.2 57.2 35 58 37.2L56.8 37.8C56 35.8 54.6 34.4 52.8 33.8Z';
    return [
      k.part('M27.6 10.4C27.6 8.4 30.8 6.8 33.4 7.6C35.4 8.2 35.8 10 34.4 11Z', INK.gilt, 0.8),
      k.part(body, INK.oxblood),
      k.shade('M43 23.6C50.6 27.4 54 34.4 53.8 42.6C53.6 50.4 45.6 55.8 36.4 57.2C43.6 52.4 48 46 47.8 38.4C47.6 31.6 46 27 43 23.6Z', 40, 1.3, 0.55),
      stitch('M10.4 47.6C14.4 54 22.4 56.6 31 56.6C39.6 56.6 47.6 54 51.6 47.6'),
      k.glint('M11.6 37.4C12.4 32 15.6 28 20 25.4', 1.1),
      k.part(frill, INK.oxblood, 1.1),
      k.line('M24.4 19.2C22.6 17 21 14.6 19.4 12.6M28.4 18.4C27.8 16 26.8 13.2 25.4 10.8M32.6 18.4C32.8 15.8 33 13.2 33 10.8M36.6 19C37.4 17 38.4 14.6 39.2 12.8', 0.5, INK.lacquer, 0.55),
      k.glint('M17 13.4C17.6 15 19.4 16.8 21.6 18', 0.7),
      // a twisted brass drawstring, knotted, one end loose
      k.part('M23.4 19.4C27 18.2 35 18.2 38.6 19.4L38.4 21.8C35 23 27 23 23.6 21.8Z', INK.brass, 0.9),
      k.line([25.2, 27.6, 30, 32.4, 34.8].map((x) => `M${x} 19L${n(x + 1)} 22.6`).join(''), 0.45, INK.umber, 0.9),
      k.part('M38.2 20.6C40 19.4 42.4 19.6 42.6 21C42.8 22.4 40.6 23.2 38.4 22.4Z', INK.brass, 0.8),
      k.line('M41.8 22.4C43 24 43.4 25.4 43.2 26.6', 0.9, INK.brass),
      // Folds radiate from the knot. A seam follows the purse's weight.
      ENGRAVED ? k.fine(k.line('M22 24Q17 29 16 40M26 23Q21 37 23 41M29 23L28 27M35 23Q40 28 40 37M39 23Q45 29 45 39M9 44Q15 54 30 54T53 44M10 47Q16 56 27 55M14 42l6 10M16 43l6 10M19 45l5 8M23 48l4 5M46 40L41 52M48 41L44 50M44 41L38 53', .57)) : '',
      // The mask, which keeps the purse's secret.
      k.odd([
        k.inlay('M14 30.4L9.4 30.8L9.2 33.4L13.8 33ZM48.2 30.4L52.6 30.8L52.8 33.4L48.4 33Z', INK.lacquer, 0.5),
        ENGRAVED
          ? k.inlay('M12 29Q24 24 31 29Q39 24 50 29Q46 41 36 36L31 41L26 36Q17 41 12 29Z', INK.lacquer, .8)
            + k.tone(eyes, INK.bone, 1)
            + k.line('M30 31L28 35L31 38M15 30L17 33M47 30L45 33M20 35L24 34M42 35L38 34', .55, INK.bone)
          : k.inlay(mask + eyes, INK.lacquer, 0.8),
        k.glint('M16 29.6C19 27.6 24.4 27.4 28.6 29', 0.7),
        k.moves(k.part(tails, INK.lacquer, 0.8), 53, 32.6),
      ].join('')),
      k.pin(22.6, 21.8),
    ].join('');
  },

  // The Enneagram. Nine brass pins on a hoop, strung with the figure in silk, on the swivel stand
  // the movements class used at Fontainebleau. One of the dancers is still out on the line.
  'small-fortune': (k) => {
    const hoop = oval(32, 26.4, 17.1, 20.4) + oval(32, 26.4, 15, 17.8, 1);
    const yoke = 'M11.6 26.4C11.6 41 20.4 50.8 32 50.8C43.6 50.8 52.4 41 52.4 26.4H49.6C49.6 39.4 42 48 32 48C22 48 14.4 39.4 14.4 26.4Z';
    const foot = 'M19 58.4C19 55.8 22 54.6 25.4 54.2C27.2 53 29.2 52.4 32 52.4C34.8 52.4 36.8 53 38.6 54.2C42 54.6 45 55.8 45 58.4Z';
    const pins = [32, 7.3, 42.3, 11.8, 47.8, 23.1, 45.9, 35.9, 37.5, 44.3, 26.5, 44.3, 18.1, 35.9, 16.2, 23.1, 21.7, 11.8];
    const pole = 'M27.4 30Q37 25.6 46.6 30';
    return [
      k.part(box(30, 49.6, 34, 53.2), INK.brass, 1),
      k.part(foot, INK.umber),
      k.shade(foot, 90, 1.2, 0.6),
      k.glint('M21.8 56.2C24 55 26 54.8 27.6 54', 0.7),
      k.part(yoke, INK.brass, 1.1),
      k.shade('M32 48.2C42 48 49.6 39.4 49.6 26.4H52.4C52.4 41 43.6 50.8 32 50.8Z', 0, 1.2, 0.5),
      k.glint('M12.8 30C13.4 39 19 46.6 26 49', 0.8),
      k.part(hoop, INK.brass, 1.1),
      k.shade('M37.9 7.2A17.1 20.4 0 0 1 26.1 45.6L26.9 43.1A15 17.8 0 0 0 37.1 9.7Z', 30, 1.2, 0.45),
      k.glint('M16.4 31.4A16.1 19.2 0 0 1 26.5 8.4', 1),
      k.line('M32 9L44.7 35.1L19.3 35.1Z', 0.55, INK.gilt),
      k.line('M41.4 13.1L37 42.8L46.4 23.4L22.6 13.1L27 42.8L17.6 23.4Z', 0.5, INK.bone),
      pins.filter((_, i) => i % 2 === 0).map((x, i) => k.inlay(disc(x, pins[i * 2 + 1], 1.1), INK.gilt, 0.5)).join(''),
      k.part(disc(13, 26.4, 2.2) + disc(51, 26.4, 2.2), INK.brass, 1),
      k.glint('M11.8 25.6A1.4 1.4 0 0 1 12.8 24.8M49.8 25.6A1.4 1.4 0 0 1 50.8 24.8', 0.6),
      // A dancer from the class, out on the line with her balancing pole.
      k.odd(k.moves([
        k.line(pole, 1.4),
        k.line(pole, 0.7, INK.vellum),
        k.line('M36.2 24.6L31.7 28.4M38.4 24.6L42.9 28.4M37.8 30.5L38.7 35.1M36.4 30.5L34.8 32.7L36.2 35.1', 0.75),
        k.inlay('M35.9 23.8C35.9 23.4 38.7 23.4 38.7 23.8L39 28.8H35.6Z', INK.oxblood, 0.6),
        k.inlay('M33.6 28.2C35 27.4 39.5 27.4 40.9 28.2L42 29.9C39.2 31 35.3 31 32.5 29.9Z', INK.bone, 0.6),
        k.line('M34.6 29.4L34 30.2M37.2 29.2V30.6M39.8 29.4L40.6 30.2', 0.35, INK.lacquer, 0.6),
        k.inlay(disc(37.3, 21.8, 1.6), INK.bone, 0.6),
      ].join(''), 37, 35.1)),
      k.pin(25.6, 55.8),
    ].join('');
  },

  // The Grand Census. Four ranks of stones form the Pythagorean tetractys.
  'the-grand-census': (k) => {
    const rows = [INK.brass, INK.lapis, INK.oxblood, INK.verdigris];
    const stones = rows.map((ink, row) => Array.from({ length: row + 1 }, (_, column) => {
      const x = 32 + 11 * (column - row / 2);
      const y = n(18 + 9.45 * row);
      const stone = [
        k.inlay(disc(x, y, 4.65), ink, 1.2),
        k.tone(`M${x - 3.6} ${n(y + 1)}q5 2.5 7.2-3.3q0 7-5 5.7Z`, INK.lacquer, 0.45),
        k.glint(`M${x - 2.8} ${n(y - 0.6)}q0.5-2.5 2.8-2.5`, 0.95),
        k.line(`M${n(x + 1.6)} ${n(y + 3)}l1.7-1.8m-3.1 2.1l1.2-1.2`, 0.45),
      ].join('');
      return row === 0 ? k.odd(stone) : stone;
    }).join('')).join('');
    return [
      k.pin(32, 5),
      k.part('M3 55L32 4L61 55L58 59H6Z', INK.brass, 1.5),
      k.inlay('M32 9L56 52H8Z', INK.umber),
      k.line('M32 6L59 54H5Z', 0.65, INK.gilt),
      k.inlay('M3 55H61L58 59H6Z', INK.brass),
      k.line(Array.from({ length: 19 }, (_, i) => `M${n(5 + i * 2.95)} 55l1 3`).join(''), 0.6),
      k.inlay('M2 54L6 48L12 48L8 54ZM62 54L58 48L52 48L56 54Z', INK.gilt),
      k.glint('M4 53L9 50M60 53L55 50', 0.8),
      stones,
    ].join('');
  },

  // The Hoarder's Cairn. River stones, every one of them known by name, stacked with such care
  // that the whole heap now stands on the smallest.
  'the-hoarder': (k) => {
    const s5 = 'M9 20C7 14 20 10.2 32 10.2C44 10.2 56 12 55.4 17.6C55 22 46 25 33 25.4C21 25.8 10 24.4 9 20Z';
    const s4 = 'M17.4 31.4C17 27.4 23 25.6 33 25.4C43 25.2 50 27 49.8 30.4C49.6 34 43 35.9 33.6 35.9C25 35.9 17.8 34.6 17.4 31.4Z';
    const s3 = 'M20 41.6C19.4 38.4 24 35.8 31 35.6C37.6 35.4 42.4 36.8 42.2 39.6C42 42.6 37 45 30.8 45C24.8 45 20.4 44.2 20 41.6Z';
    const lo3 = 'M42.2 39.6C42 42.6 37 45 30.8 45C24.8 45 20.4 44.2 20 41.6C26 43.8 36 43 42.2 39.6Z';
    const s2 = 'M25.6 48.4C25.6 45.8 28.8 44.6 32.6 44.8C37 45 40.4 46.8 40.4 49.2C40.4 51.4 37 52.6 33 52.4C28.6 52.2 25.6 50.8 25.6 48.4Z';
    return [
      // The smallest, at the bottom, holding up the rest.
      k.odd([
        k.part(oval(31.6, 55.2, 3, 2.8), INK.vellum, 1.1),
        k.tone('M34.6 55.2A3 2.8 0 0 1 28.9 56.2C31 57 33 56.8 34.6 55.2Z', INK.lacquer, 0.35),
        k.glint('M29.6 54.4C29.9 53.6 30.6 53.1 31.6 53', 0.7),
      ].join('')),
      k.part(s2, INK.brass, 1.2),
      k.line('M27.6 48.6C29 46.4 37 46 38.6 49.4M29 49.8C31 48 36 48 37.4 50', 0.5, INK.umber, 0.7),
      k.shade('M40.4 49.2C40.4 51.4 37 52.6 33 52.4C29.6 52.2 27.2 51.6 26.4 50.6C31 51.4 37 51 40.4 49.2Z', 20, 1.1, 0.55),
      k.glint('M27 47.4C28 46 30 45.4 32 45.4', 0.7),
      k.part(s3 + oval(37.4, 40, 1.9, 1.3, 1), INK.bone, 1.2),
      k.tone(lo3, INK.vellum, 0.9),
      k.shade(lo3, 20, 1, 0.4),
      k.glint('M21.6 40.2C22.8 38 26 36.8 29.6 36.6', 0.8),
      k.part(s4, INK.umber),
      k.shade(s4, 12, 1.5, 0.4),
      k.line('M20.4 31.6C27 32.6 38 32.6 47.6 31.2M21 28.6C28 27.8 38 27.6 46.8 28.4', 0.45, INK.lacquer, 0.6),
      k.line('M23.8 34.8C27.4 31.4 33.6 28.6 41 25.6', 0.8, INK.bone, 0.85),
      k.glint('M19 29.6C20.6 27.6 23.6 26.4 27.4 26', 0.8),
      // the great sandstone on top, with an ammonite in it
      k.moves([
        k.part(s5, INK.vellum),
        k.shade('M55.4 17.6C55 22 46 25 33 25.4C21 25.8 10 24.4 9 20C16 23 40 23.4 55.4 17.6Z', 20, 1.2, 0.55),
        k.line('M12.2 21.2C20 22.6 33 22.8 46 21.4M11.6 16.6C19 15.4 32 14.6 46.4 15.2', 0.45, INK.umber, 0.45),
        k.line('M21.6 17.6C21.6 16.8 20.4 16.6 20.2 17.6C20 18.8 21.8 19.2 22.4 18C23 16.4 21 15.2 19.6 16.2C18 17.4 18.8 20.2 21.2 20.4C23.8 20.6 24.8 18 24.2 16.2', 0.55, INK.umber, 0.85),
        k.glint('M10.8 17.4C12.4 14.4 17 12.4 22 11.6', 1),
      ].join(''), 34, 25.4),
      k.pin(45.4, 30.4),
    ].join('');
  },

  // The Collector's Cabinet. An alchemist's specimen cabinet with a drawer for each nature of
  // stone, every one labeled, even the empty ones. One of the empty ones is ajar, and it is not
  // empty: an octopus has moved in.
  'the-collector': (k) => {
    const side = 'M45 11.6L51 8.6V47L45 50Z';
    const front = box(13, 11.6, 45, 50);
    const ajar = 'M41.8 40.2L43.4 39.4V48.4L41.8 49.2Z';
    const arm = 'M36.4 41.2C38.6 44.8 39.2 48.6 39.4 52.2C39.8 56.4 43.6 58.6 47.4 58.4C51.4 58.2 54.6 55.2 54.6 51.2C54.6 49.4 53.8 48.2 52.6 48.2C51.6 48.2 51.2 49.2 51.8 49.8C52.6 50.4 53 51 52.8 52.2C52.4 54.6 50.2 56.4 47.6 56.4C44.6 56.4 42.8 54 42.6 50.6C42.4 46.6 42 43 40.6 39.4Z';
    const drawers: string[] = [];
    [[13.2, 7.4, 4], [21.4, 8, 3], [30.2, 8.4, 3], [39.4, 9, 2]].forEach(([y, h, c]) => {
      const w = (29.6 - 0.8 * c) / c;
      for (let i = 0; i < c; i++) {
        const a = c === 2 && i ? 1.6 : 0; // the ajar one, pulled toward us
        const x = n(14.6 + i * (w + 0.8) - a), t = n(y + a / 2), m = n(x + w / 2), l = c > 3 ? 1.3 : 1.7;
        drawers.push(
          k.inlay(box(x, t, n(x + w), n(t + h)), INK.umber, 0.6),
          k.inlay(box(n(m - l), n(t + 1.2), n(m + l), n(t + 2.9)), INK.vellum, 0.4),
          k.inlay(disc(m, n(t + h * 0.64), 0.75), INK.brass, 0.4),
        );
      }
    });
    return [
      k.part(side, INK.umber),
      k.shade(side, 90, 1.1, 0.65),
      k.part(front, INK.umber),
      k.shade(front, 90, 2.2, 0.25),
      k.glint('M13.9 13V48.6', 0.6),
      k.inlay('M29.4 39.4H43.4L41.8 40.2H27.8Z', INK.lacquer, 0.5),
      k.inlay(ajar, INK.umber, 0.5),
      k.shade(ajar, 0, 0.9, 0.6),
      drawers.join(''),
      k.part('M11.4 8.2L17.8 5H53V8.4L46.6 11.6H11.4Z', INK.umber, 1.2),
      k.inlay('M11.4 8.2L17.8 5H53L46.6 8.2Z', INK.umber, 0.6),
      k.shade('M46.6 8.2L53 5V8.4L46.6 11.6Z', 90, 1, 0.7),
      k.glint('M12.6 8.9H45.6', 0.7),
      k.part('M12 50H46L52 47V50L46 53H12Z', INK.umber, 1.2),
      k.shade('M46 50L52 47V50L46 53Z', 90, 1, 0.7),
      k.part('M13.4 53H18.2V55.6C18.2 57.4 13.4 57.4 13.4 55.6ZM48.6 51H51.6V53.2C51.6 54.6 48.6 54.6 48.6 53.2Z', INK.umber, 1),
      // The tenant, filed under no nature at all.
      k.odd(k.moves([
        k.part(arm, INK.oxblood, 1.1),
        k.shade(arm, 70, 1.3, 0.3),
        `<path d="${disc(41.8, 45.6, 0.75)}${disc(42.2, 48.8, 0.75)}${disc(42.9, 51.8, 0.7)}${disc(44.6, 54.4, 0.65)}${disc(47.6, 55.5, 0.6)}${disc(50.4, 54.6, 0.5)}${disc(51.9, 52.6, 0.42)}" fill="${INK.vellum}" stroke="${INK.lacquer}" stroke-width="0.3"/>`,
        k.glint('M38.4 43.6C39.4 46.2 40 49 40.4 53', 0.7),
      ].join(''), 38.6, 40.2)),
      k.pin(15.4, 9.8),
    ].join('');
  },

  // The Curator's Frame. A librarian's hinged double frame, for holding two leaves up to the light
  // before choosing between them. A bookworm has saved him the trouble.
  'the-curator': (k) => {
    const left = 'M7 10L30.8 14.4V49.6L7 54Z';
    const leftIn = 'M10 13.6L28.4 17V47L10 50.4Z';
    const right = 'M33.2 14.4L57 10V54L33.2 49.6Z';
    const rightIn = 'M35.6 17L54 13.6V50.4L35.6 47Z';
    const worm = 'M22.4 38C21.4 35 22.6 32 25.6 31.4';
    return [
      k.part(left, INK.umber),
      k.shade(left, 80, 1.3, 0.55),
      k.part(right, INK.umber),
      k.shade('M33.2 46.4L57 50.4V54L33.2 49.6Z', 0, 1.2, 0.5),
      k.glint('M8 11.6L29.6 15.6M56 11.6L34.4 15.6', 0.7),
      k.inlay(leftIn, INK.vellum, 0.8),
      k.inlay(rightIn, INK.bone, 0.8),
      k.line('M11.4 17.5L27.2 19.8M11.4 20.4L27.2 22.3M11.4 23.3L27.2 24.7M11.4 26.2L27.2 27.1M11.4 29.1L22 29.4M11.4 34.2L27.2 33.8M11.4 37.1L27.2 36.3M11.4 40L27.2 38.7M11.4 42.9L27.2 41.1M11.4 45.8L19 44.7', 0.5, INK.umber, 0.6),
      k.line('M52.6 17.5L36.8 19.8M52.6 20.4L36.8 22.3M52.6 23.3L42 24.4M52.6 26.2L36.8 27.1M52.6 29.1L36.8 29.6M52.6 34.2L36.8 33.8M52.6 37.1L36.8 36.3M52.6 40L36.8 38.7M52.6 42.9L44 41.9M52.6 45.8L36.8 43.6', 0.5, INK.umber, 0.6),
      // The worm's way through the leaf it chose, and the worm.
      k.odd([
        k.line('M11.6 47.4C14.4 46.2 13 43.2 15.8 42.2C18.6 41.2 19.4 44 21.6 42.4C23.4 41.2 21.6 39.4 22.4 38', 1.9, INK.vellum),
        k.line('M11.6 47.4C14.4 46.2 13 43.2 15.8 42.2C18.6 41.2 19.4 44 21.6 42.4C23.4 41.2 21.6 39.4 22.4 38', 1.1, INK.lacquer, 0.85),
        k.moves([
          k.line(worm, 3.6),
          k.line(worm, 2.6, INK.bone),
          k.line('M21.2 36.6L23.2 36.2M21.2 34.6L23.4 35M22.2 32.8L23.8 34.2M23.8 31.8L24.6 33.6', 0.45, INK.lacquer, 0.8),
          k.inlay(disc(26.4, 31.4, 1.4), INK.umber, 0.6),
          k.glint('M21.6 35.4C21.6 34 22 33 22.8 32.4', 0.5),
        ].join(''), 22.4, 38),
      ].join('')),
      k.tone(leftIn + rightIn, INK.bone, 0.12),
      k.glint('M11.6 22L16 16.4M11.6 27L19.4 17.6M37 23L42 16.6M37 28.4L45.6 16.2', 0.5),
      k.part(box(29.8, 19, 34.2, 22.6) + box(29.8, 41.4, 34.2, 45), INK.brass, 0.9),
      k.line('M32 19V22.6M32 41.4V45', 0.5),
      k.pin(52.4, 12.4),
    ].join('');
  },

  // The Appraiser's Tray. Blue velvet in a walnut tray, brought out from under the counter only
  // for the best pieces. Under the loupe today is a flea, which he has been watching all morning.
  appraiser: (k) => {
    const rimTop = 'M11 12H53L59 42H5Z';
    const velvet = 'M14.4 14.8H49.6L54.6 39.4H9.4Z';
    const front = box(5, 42, 59, 48.4);
    const lens = oval(41, 27, 9.2, 7.2);
    const legs = 'M38.6 28.6L37.6 31.2L36.2 32M41 29.8L40.6 32.4L39.2 33.2M44.6 29.6L42.6 32L45.8 33L47 32.2';
    return [
      k.part(front, INK.umber, 1.2),
      k.shade(front, 0, 1.2, 0.55),
      k.inlay(box(5, 42, 8.4, 48.4) + box(55.6, 42, 59, 48.4), INK.brass, 0.6),
      k.part(rimTop, INK.umber, 1.2),
      k.glint('M12 13H52', 0.7),
      k.glint('M6.4 41L11.8 13.4', 0.6),
      k.inlay(velvet, INK.lapis, 0.8),
      k.shade(velvet, 60, 1.5, 0.35),
      k.tone('M14.4 14.8H49.6L50 16.6H14Z', INK.lacquer, 0.5),
      // a ring in its slot, and the empty place of a brooch
      k.line('M14.8 27.6C17 28.6 22.6 28.6 24.8 27.6', 1.4),
      k.part(oval(19.8, 24.2, 3, 3.8) + oval(19.8, 24.2, 2, 2.8, 1), INK.gilt, 0.8),
      k.glint('M17.4 23A2.6 3.2 0 0 1 19 20.8', 0.6),
      k.tone(oval(22.6, 34, 4.4, 2.2), INK.lacquer, 0.55),
      k.glint('M26.4 34.8A4 1.8 0 0 1 21.8 36', 0.5),
      k.part('M30.6 27A10.4 8.2 0 0 0 51.4 27V30.2A10.4 8.2 0 0 1 30.6 30.2Z', INK.lacquer, 1),
      k.part(oval(41, 27, 10.4, 8.2), INK.brass, 1),
      k.shade('M51.4 27A10.4 8.2 0 0 1 41 35.2A9.2 7.2 0 0 0 50.2 27Z', 40, 1, 0.5),
      k.glint('M31.6 25A9.6 7.4 0 0 1 37 19.6', 0.8),
      k.inlay(lens, k.finish(INK.lapis, 'sapphire'), 0.8),
      k.shade(lens, 60, 2.6, 0.4),
      // The flea, magnified.
      k.odd(k.moves([
        k.line(legs, 1.3),
        k.line(legs, 0.55, INK.brass),
        k.line('M44.6 29.6L42.6 32', 1.9),
        k.line('M44.6 29.6L42.6 32', 1, INK.brass),
        k.inlay('M37.8 26C37.8 23 40.6 21.6 43.4 21.8C46.4 22 48 24.4 47.4 27C46.8 29.4 44.4 30 42 29.8C39.6 29.6 37.8 28.4 37.8 26ZM38.4 28.2C37 28.8 35.6 28.4 35.4 27C35.2 25.6 36.6 24.6 38.2 24.8Z', INK.brass, 0.6),
        k.line('M36 28.4L35.6 30.4', 0.6),
        k.line('M40.2 22.4C39.6 24.6 39.8 27.4 40.6 29.6M43 21.8C42.4 24.4 42.6 27.2 43.4 29.8M45.6 22.6C45 25 45.2 27.4 46 29.4', 0.5, INK.umber),
        k.fine(k.line('M45.8 22.4L46.6 21.4M47.2 24L48.2 23.4M47.6 26.4L48.8 26.4M47.2 28.4L48.2 28.8M43.4 21.8L43.6 20.8', 0.4)),
        k.glint('M38.6 24.6C39.6 23 41.2 22.4 42.6 22.4', 0.6),
      ].join(''), 41, 27)),
      k.tone(lens, k.finish(INK.bone, 'glass'), 0.14),
      k.glint('M34.2 24.6C35 22.6 37 21.2 39.6 20.8', 0.9),
      k.pin(11.6, 45.2),
    ].join('');
  },

  // Three Pockets. A dyer's waistcoat with one pocket for each dye, and each pocket has stained
  // its own way down. He has done it up one button out, and has been like that all day.
  'three-pockets': (k) => {
    const back = 'M19.6 6.8C24 8.4 40 8.4 44.4 6.8L44 30H20Z';
    const left = 'M19.6 6.8L26.4 6.4C27 14.6 29.2 22.6 31.8 28.6H34V55L31.6 58C25 55.2 17.6 52.4 12 51V26.4C16.2 21.8 19 14.6 19.6 6.8Z';
    const right = 'M44.4 6.8L37.6 6.4C37 12.4 35 18 32.4 23H30.6V46L32.8 48.8C38.6 48.8 46.4 50 52 50.4V26.4C47.8 21.8 45 14.6 44.4 6.8Z';
    const red = 'M40 21.9C40.6 23.4 40 24.6 41 25.4C41.8 26 42.4 25.2 42.6 26.6C42.8 28.6 42.6 30.4 43.4 30.6C44.2 30.8 44.2 29 44.4 27.4C44.6 25.8 45.6 26.2 46.2 24.8C46.8 23.6 46.4 22.2 47 20.8Z';
    const blue = 'M15.5 40.8C15.4 42.6 16.6 43.2 16.8 44.6C17 46 16.6 48.4 17.4 48.6C18.2 48.8 18.4 46.6 18.8 45.4C19.2 44.2 20.4 44.8 21 43.8C21.4 43 22.6 43.6 23 44.6C23.4 45.6 23.2 46.8 24 46.6C24.8 46.4 24.2 44.2 24.4 41.8Z';
    const green = 'M38.6 40.6C38.8 42.2 39.8 42.2 40.2 43.4C40.6 44.6 40.2 47.4 41 47.6C41.8 47.8 42 45 42.4 43.8C42.8 42.8 44 43.4 44.6 42.6C45.2 41.8 46.2 42.6 46.6 41.4C46.8 40.6 47.2 40.2 47.6 39.6Z';
    return [
      k.part(back, INK.umber),
      k.shade(back, 0, 1.2, 0.6),
      k.part(left, INK.vellum),
      k.glint('M18.6 9C18 16 15.6 22 12.8 25.4', 0.8),
      k.tone(blue, INK.lapis, 0.7),
      k.line(blue, 0.45, INK.lapis),
      k.inlay('M15.6 39L24.6 40L24.4 41.8L15.4 40.8Z', INK.vellum, 0.7),
      k.part(right, INK.vellum),
      k.shade('M44.4 6.8C45 14.6 47.8 21.8 52 26.4V50.4L46.6 49.8C47 38 46.4 18 44.4 6.8Z', 80, 1.4, 0.45),
      k.line('M34.4 29C39.6 34.6 45 41.4 48.8 48.4M33.8 36.4C37.6 40.8 41 45 43.4 49', 0.5, INK.umber, 0.5),
      k.tone(red, INK.oxblood, 0.7),
      k.line(red, 0.45, INK.oxblood),
      k.inlay('M39.6 20.4L46.8 19.2L47 20.8L39.8 22Z', INK.vellum, 0.7),
      k.tone(green, INK.verdigris, 0.7),
      k.line(green, 0.45, INK.verdigris),
      k.inlay('M38.4 38.8L47.4 37.8L47.6 39.6L38.6 40.6Z', INK.vellum, 0.7),
      // One button out all the way down: an empty hole at the top, a spare button at the bottom.
      k.odd([
        k.line('M31 24.6H33.8', 1.1),
        k.line('M31.2 24.6H33.6', 0.4, INK.bone),
        k.inlay(disc(32.4, 52.6, 1.2), INK.brass, 0.6),
        k.glint('M31.8 52A0.7 0.7 0 0 1 32.4 51.6', 0.4),
      ].join('')),
      [29.8, 34.8, 39.8, 44.8].map((y) => k.inlay(disc(32.2, y, 1.2), INK.brass, 0.6) + k.glint(`M31.6 ${n(y - 0.6)}A0.7 0.7 0 0 1 32.2 ${n(y - 1)}`, 0.4)).join(''),
      k.pin(22.8, 8.4),
    ].join('');
  },

  // The Satchel. A student's satchel in brown leather, buckled and scuffed. A hidden seam yields
  // another pocket, where the crib was kept, and the crib has come down in folds for all to see.
  satchel: (k) => {
    const gusset = 'M46 16L51.4 12.8V39C51.4 40.8 50.4 41.6 49 42.4L46 44Z';
    const body = 'M8 16H46V41.6C46 43.6 44.6 44.6 42.6 44.6H11.4C9.4 44.6 8 43.6 8 41.6Z';
    const flap = 'M7.4 15H46.6V28C46.6 33.4 38 36.6 27 36.6C16 36.6 7.4 33.4 7.4 28Z';
    const handle = 'M21 13.4C21 3.8 36 3.8 36 13.4H32.6C32.6 7.6 24.4 7.6 24.4 13.4Z';
    const crib = 'M35.4 44.6H41.4L42.6 47.2L41.4 49.8L42.6 52.4L41.4 55L42.6 57.6H36.6L35.4 55L36.6 52.4L35.4 49.8L36.6 47.2Z';
    const buckle = (x: number) => `M${x - 1.2} 37.4H${x + 4.8}V42.2H${x - 1.2}ZM${x} 38.6V41H${x + 3.6}V38.6Z`;
    return [
      k.part(gusset, INK.umber),
      k.shade(gusset, 90, 1.1, 0.6),
      k.part(body, INK.umber),
      k.shade(body, 0, 1.6, 0.4),
      k.part(handle, INK.umber, 1.1),
      k.shade('M32.6 13.4C32.6 7.6 28.5 6.2 28.5 6.2C33 6.2 36 8.6 36 13.4Z', 90, 1, 0.5),
      k.glint('M22.6 10.6C23 8.2 24.6 6.8 26.6 6.2', 0.6),
      k.part('M7.4 15L12.8 11.8H52L46.6 15Z', INK.umber, 1.1),
      k.inlay(box(20.4, 12, 25, 14.6) + box(32, 12, 36.6, 14.6), INK.brass, 0.6),
      k.part(flap, INK.umber),
      k.shade('M7.4 26H46.6V28C46.6 33.4 38 36.6 27 36.6C16 36.6 7.4 33.4 7.4 28Z', 0, 1.4, 0.35),
      stitch('M9.2 16.6V27.8C9.2 32.2 17 34.8 27 34.8C37 34.8 44.8 32.2 44.8 27.8V16.6'),
      k.glint('M8.6 28V16.2H30', 0.8),
      k.inlay(box(15, 15, 18.6, 41.8) + box(34.4, 15, 38, 41.8), INK.umber, 0.7),
      k.fine(stitch('M15.6 16V33.6M18 16V33.6M35 16V34.4M37.4 16V34.4', INK.vellum, 0.5)),
      k.inlay(buckle(15) + buckle(34.4), INK.brass, 0.7),
      k.line('M16.8 38.6V41M36.2 38.6V41', 0.6, INK.brass),
      // The crib, out of its hidden seam.
      k.odd(k.moves([
        k.part(crib, INK.bone, 0.9),
        k.inlay('M36.6 47.2H42.6L41.4 49.8H35.4ZM36.6 52.4H42.6L41.4 55H35.4Z', INK.vellum, 0.5),
        k.fine(k.line('M36.8 45.6H40.6M37.4 46.4H40.2M36.8 50.8H40.8M37.4 51.6H41M36.8 56H40.6M37.4 56.8H39.6', 0.35, INK.umber, 0.8)),
      ].join(''), 38.4, 44.6)),
      k.line('M34.6 44.6H42.2', 1.2),
      k.pin(16.8, 21),
    ].join('');
  },

  // The Morning Token. A brass token from a scriptorium, stamped with a quill and good until
  // morning, for scribes who finished early. It is nearly morning, and it has begun to melt.
  'rain-check': (k) => {
    const token = 'M27.6 14.6V10.6A4.4 4.4 0 0 1 36.4 10.6V14.6A16 16 0 0 1 47.6 34C47.6 37 46.6 39.4 45.6 41.6C44.8 43.6 45 46.4 45.2 49.4C45.4 52.4 44.6 54 43.4 54C42.2 54 41.6 52.4 41.6 49.8C41.6 47.4 40.8 46 39.2 46C37.4 46 36.6 47.6 36 49.2C35.4 50.8 34.4 51.2 33.6 50.4C32.8 49.6 33.2 48 31.8 47C30.4 46 27.4 46.4 25.6 45.4C24 44.6 23.2 45.4 22.8 46.8C22.4 48.2 21.4 48.6 20.8 47.6C20.2 46.6 20.6 44.8 19.8 43.2C18.4 40.6 16.4 38 16.4 34.4A16 16 0 0 1 27.6 14.6Z' + disc(32, 10.6, 1.9, 1);
    const rim = 'M19.7 35.7A13.6 13.6 0 1 1 44.3 35.7C43.6 38.6 42.8 41 42.8 44.2C42.2 42.4 40.8 41.8 38.8 42C36.4 42.2 35 43.8 34 45.4C33 43.4 30.6 42.8 27.6 42.4C24.6 42 21 39.6 19.7 35.7Z';
    return [
      k.part(token, INK.brass),
      k.shade('M44.6 20.6A16 16 0 0 1 47.6 34C47.6 37 46.6 39.4 45.6 41.6C44.8 43.6 45 46.4 45.2 49.4C45.4 52.4 44.6 54 43.4 54C43.2 49 43.4 44 44 40C45 33 45.6 27 44.6 20.6Z', 45, 1.3, 0.5),
      k.line(rim, 0.8, INK.lacquer, 0.8),
      k.glint('M19.6 28.4A12.8 12.8 0 0 1 28.4 18', 0.8),
      k.inlay('M39.8 17.4C41 21 40 25.4 37.2 28.4C35.2 30.6 32.8 31.4 30.6 31C30.4 28.4 31.2 25 33.2 22C35 19.4 37.4 17.8 39.8 17.4Z', INK.brass, 0.6),
      k.shade('M39.8 17.4C41 21 40 25.4 37.2 28.4C35.2 30.6 32.8 31.4 30.6 31C33.6 29 37 25.4 39.8 17.4Z', 45, 1, 0.5),
      k.fine(k.line('M38 20.4L35.6 21M37.6 23.2L34.2 24.2M36 26.4L32.6 27.2M34 28.8L31.4 29.6', 0.4, INK.lacquer, 0.7)),
      k.line('M39.4 18C36 22.6 33 27 30.6 31C29 33.6 27.8 36 27.4 38C27.2 39.6 27.8 40.6 27.4 41.6', 0.6),
      k.glint('M18.4 26A14.6 14.6 0 0 1 26.6 16.4', 1.1),
      k.glint('M28.8 9.6A3.4 3.4 0 0 1 31 7.4', 0.7),
      // The melt, and the first drop of it to fall.
      k.odd([
        k.part('M43.4 58.4C42.5 58.4 42 57.7 42.3 56.9L43.4 55.2L44.5 56.9C44.8 57.7 44.3 58.4 43.4 58.4Z', INK.brass, 0.8),
        k.glint('M42.3 47V51.6M34.2 48.2V49.4M21.4 45.2V46.6', 0.6),
        dot(43, 57.4, 0.35, INK.bone),
      ].join('')),
      k.pin(32, 10.6),
    ].join('');
  },
};
