import type { RelicId } from '../../game/types';
import { INK } from '../palette';
import type { RelicDraw } from './kit';

const n = (v: number) => Math.round(v * 10) / 10;

/** A circle as a path, wound clockwise on the page as solid parts are; cw 0 winds it the other way, to punch a hole. */
const disc = (x: number, y: number, r: number, cw = 1) =>
  `M${n(x - r)} ${n(y)}a${r} ${r} 0 1 ${cw} ${n(2 * r)} 0a${r} ${r} 0 1 ${cw} ${n(-2 * r)} 0Z`;

/** A path drawn about the origin (absolute M, L, Q, C and Z only), turned deg clockwise and set down at (x, y). */
const turn = (d: string, deg: number, x: number, y: number) => {
  const c = Math.cos((deg * Math.PI) / 180);
  const s = Math.sin((deg * Math.PI) / 180);
  return d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, a: string, b: string) => `${n(x + +a * c - +b * s)} ${n(y + +a * s + +b * c)}`);
};

/**
 * Drawer N: apprentice, scavenger, butcher, common-man, foundling, survivor, the-changeling, the-menagerie, sleight-of-hand, empty-sleeve, steady-hand, glass-house.
 */
export const DRAWINGS: Partial<Record<RelicId, RelicDraw>> = {
  // The Apprentice. A scholar's square cap, from the day an apprentice mason was made a master. Where
  // the tassel hung there is a plumb bob instead: the first lesson is a straight line, and so is the last.
  apprentice: (k) => {
    const cap = 'M16.6 24H47.6C47.9 32 46.6 39.6 43 43.2C38.6 46.8 25.6 46.8 21.4 43.2C17.6 39.6 16.2 32 16.6 24Z';
    const board = 'M6 21L30 11L58 19.6L34 30.2Z';
    const edge = 'M6 21L34 30.2L58 19.6V21.8L34 32.4L6 23.2Z';
    const cord = 'M32 20.6Q41.4 21.2 50 23.1Q50.6 23.6 50.6 25.6V46.8';
    const bob = 'M48.6 46.6H52.6Q54.9 47.6 54.8 50L50.6 57.8L46.4 50Q46.3 47.6 48.6 46.6Z';
    return [
      k.part(cap, INK.umber),
      k.shade('M38 24H47.6C47.9 32 46.6 39.6 43 43.2C41.4 44.6 39 45.6 36.4 46C40 40 40.6 31 38 24Z', 70, 1.2, 0.6),
      k.tone('M16.6 26.7L34 32.4L47.6 26.4V30L34 36.2L16.6 30.2Z', INK.lacquer, 0.5),
      k.line('M17.8 37C19.6 41.6 24.6 44.2 32 44.4C39.4 44.2 44.4 41.6 46.4 37', 0.6, INK.lacquer, 0.8),
      k.glint('M18.4 31C18.6 36 19.8 39.8 22.4 42.2', 0.8),
      k.part(board, INK.umber),
      k.part(edge, INK.lacquer, 1.1),
      k.glint('M8 20.4L29.6 11.6', 0.9),
      k.line('M31.4 11.6L56 19', 0.5, INK.bone, 0.35),
      k.tone('M29.4 28.6L34 30.2L38.6 28.2L34 26.8Z', INK.bone, 0.3),
      k.line(cord, 1.9, INK.lacquer),
      k.line(cord, 0.9, INK.gilt),
      k.inlay(disc(32, 20.6, 1.7), INK.gilt, 0.7),
      // The plumb bob, where the tassel was.
      k.odd([
        k.part(bob, INK.brass),
        k.tone('M50.6 46.6H52.6Q54.9 47.6 54.8 50L50.6 57.8Z', INK.lacquer, 0.3),
        k.line('M46.6 49.8Q50.6 51 54.6 49.8', 0.5, INK.lacquer, 0.8),
        k.inlay('M49.4 46.8V45.2H51.8V46.8Z', INK.brass, 0.6),
        k.glint('M47.6 48.8Q48.2 47.6 49.6 47.2M47.8 51.2L49.8 55.4', 0.7),
      ].join('')),
      k.pin(15.4, 20.4),
    ].join('');
  },

  // The Scavenger. A jackdaw's nest from the eaves of a library, lined with torn drafts. They turn out to
  // have been its own: it keeps its ink and its quill in there as well.
  scavenger: (k) => {
    const bowl = 'M7 33C6.6 29.4 9.6 26.6 12.4 25.6C15 23 19.6 22.4 23 21.8C26 21 29 21.4 32 21.2C35.6 21.4 39 21 42 21.8C45.6 22.2 50.4 23.4 52.6 25.8C55.6 27 57.4 29.8 57 33C57.6 37.4 54.6 42 50.6 45.6C46.6 49.4 40 51 32 51.6C24 51.2 17.4 49.2 13.4 45.6C9.6 42.4 6.6 37.6 7 33Z';
    const ends = 'M10.4 41Q5.6 36 3.6 28.4M22 23.2Q15 21.8 8.6 23.8M39 21.8Q47 20.2 55 22.6M52 45Q57.4 40.6 60 34.2M22.6 50.6Q30 54.8 38.6 53.6M9.6 43Q11 48.6 16.4 51M48.4 25.4L54.4 18.4M30.4 21.6L28.2 17';
    const twigs = 'M9 37.4C16 40 24 46 31 51.4M12 30.6C20 36 30 40.6 44 41.6M18 49.2C28 45 40 44.6 52 44.4M23 50.8C30 42.4 40 38.6 54.6 38M40.4 50.6C44 44 50 40 56.4 35.4M8.6 34.6C14 42 20 46.4 26 47.8M10.6 27.6C16 24.2 24 22.4 32 22.8M31 22.4C39 22 48 23.4 54 27.4';
    const quill = 'M38.2 21.6C40.4 15.2 44.4 9.6 50.4 5.6C49.4 11.6 46.2 17.2 40.8 22.4Z';
    return [
      k.part(bowl, INK.umber),
      k.shade('M20 49.6C24 51 28 51.6 32 51.6C46.4 51.6 57 43 57 33C55 39 50 44 42 46.6C34 49 26 49.6 20 49.6Z', 50, 1.3, 0.6),
      k.line(twigs, 1.6, INK.lacquer, 0.7),
      k.line(twigs, 0.7, INK.vellum, 0.6),
      k.line(ends, 2.4, INK.lacquer),
      k.line(ends, 1, INK.umber),
      k.line(ends, 0.4, INK.vellum, 0.6),
      k.inlay('M15 31C15 27.4 22.6 24.4 32 24.4C41.4 24.4 49 27.4 49 31C49 34.6 41.4 37.6 32 37.6C22.6 37.6 15 34.6 15 31Z', INK.lacquer, 0.8),
      k.part('M17.4 27.6L16.4 20.4L19.2 21.4L20.6 18.8L23.2 20.6L25.4 18.4L27.6 26.4Z', INK.vellum, 0.9),
      k.inlay('M18 32.8L26.6 29.6L29.6 34.6L20.6 36.8ZM37.6 35.8L46.6 33.4L50 39.6L47.8 40.4L48.8 42.6L41.2 44.2Z', INK.vellum, 0.8),
      k.line('M17.8 24.4L26 22.8M18.2 26.4L26.6 24.8M40.4 38L47.4 36.2M41.6 40.4L48.2 38.8M42.4 42.6L47.6 41.6M19.4 34.4L27.4 31.8', 0.4, INK.umber, 0.7),
      // The author's ink and quill.
      k.odd([
        k.part('M32.6 33.6V29Q32.6 27.4 34.6 27.2H38.6Q40.6 27.4 40.6 29V33.6Q36.6 35.2 32.6 33.6ZM35 27.4V25.2H38.2V27.4Z', INK.bone, 1.1),
        k.inlay('M35 25.2Q36.6 24.4 38.2 25.2Q36.6 26 35 25.2Z', INK.lacquer, 0.5),
        k.shade('M37.6 27.2H38.6Q40.6 27.4 40.6 29V33.6Q39 34.3 37.4 34.4Q38.6 31 37.6 27.2Z', 70, 1.1, 0.5),
        k.glint('M33.8 29.2V32.6', 0.7),
        k.part(quill, INK.bone, 1),
        k.line('M36.6 25.2Q42.4 15 50.4 5.6', 0.6, INK.umber),
        k.line('M41 17.2L42.6 18.6M43.4 13.6L45 14.8M45.8 10.6L47.2 11.4', 0.4, INK.vellum),
      ].join('')),
      k.pin(11.6, 35),
    ].join('');
  },

  // The Butcher. A cleaver from a monastery kitchen, where no scrap of anything went to waste: not even
  // the round of iron punched out of the blade to hang it by, which now hangs by it.
  butcher: (k) => {
    const blade = 'M19.2 32L45.4 13.6Q52.7 21.9 58 31.6Q45.8 42.1 31.8 50Z' + disc(44.2, 20.6, 2.8, 0);
    const handle = 'M19.9 33L23.6 38.2L10 47.7C8.4 48.9 4.7 43.7 6.3 42.5Z';
    const string = 'M44.4 18.2Q48.6 12 53.2 9.4';
    return [
      k.part(blade, INK.umber),
      k.shade(blade, -35, 1.5, 0.35),
      k.tone('M19.2 32L45.4 13.6L46.6 15.3L20.4 33.7Z', INK.lacquer, 0.45),
      k.inlay('M31.8 50Q45.8 42.1 58 31.6L56.5 29.5Q44.6 39.8 30.3 47.9Z', INK.bone, 0.6),
      k.glint('M21.2 31.4L44.2 15.2', 0.8),
      k.glint('M46.6 21.8Q45.8 23.4 44 23.4', 0.6),
      k.part(handle, k.finish(INK.umber, 'wood')),
      k.shade(handle, -35, 1, 0.55),
      k.inlay('M19.9 33L23.6 38.2L22.2 39.2L18.5 34Z', INK.brass, 0.7),
      k.inlay(disc(17.6, 38.5, 1.1) + disc(12.2, 42.2, 1.1), INK.brass, 0.6),
      k.glint('M18.4 34.6L7.6 42.2', 0.6),
      // The punched-out round, kept.
      k.odd([
        k.line(string, 1.6, INK.lacquer),
        k.line(string, 0.7, INK.bone),
        k.part(disc(54.6, 10.4, 2.8) + disc(53.6, 9.4, 0.7, 0), INK.umber),
        k.shade(disc(54.6, 10.4, 2.8), -35, 1.1, 0.4),
        k.glint('M52.4 10.6Q52.6 8.4 54.4 7.8', 0.6),
      ].join('')),
      k.pin(26.6, 38.4),
    ].join('');
  },

  // The Common Man. A rush-seated ladder-back chair, made between them by five neighbors for the sixth.
  // One of them had no wood to spare, so she gave her rolling pin.
  'common-man': (k) => {
    const posts = 'M25.6 5.6H28.4V45.6H25.6ZM50.6 9.6H53.4V49.6H50.6Z';
    const slats = 'M28.4 20Q39.5 20.8 50.6 23.6V26.6L28.4 23ZM28.4 15Q39.5 15.8 50.6 18.6V21.6L28.4 18ZM28.4 10Q39.5 10.8 50.6 13.6V16.6L28.4 13Z';
    const roller = 'M25.6 3L53.4 7.4Q54.6 9.7 53.4 12L25.6 7.6Q24.4 5.3 25.6 3ZM21.6 3.6L25.6 4.2V6.4L21.6 5.8Q20.6 4.7 21.6 3.6ZM53.4 8.6L57.4 9.2Q58.2 10.3 57.4 11.4L53.4 10.8Z';
    const seat = 'M8 34L27 27L52 31L34 39.4Z';
    const legs = 'M6.6 34Q8 31.8 9.4 34V52.6H6.6ZM32.6 39.4Q34 37.2 35.4 39.4V57.8H32.6Z';
    const rungs = 'M9.4 46.4L32.6 51.2V52.8L9.4 48ZM35.4 49.6L50.6 42.6V44.2L35.4 51.2Z';
    return [
      k.part(posts, INK.umber),
      k.shade('M27.2 5.6H28.4V45.6H27.2ZM52.2 9.6H53.4V49.6H52.2Z', 60, 0.9, 0.6),
      k.part(slats, INK.umber, 1.1),
      k.shade(slats, 60, 1.4, 0.35),
      k.glint('M29.4 10.8Q39.5 11.4 49.6 14M29.4 15.8Q39.5 16.4 49.6 19M29.4 20.8Q39.5 21.4 49.6 24', 0.5),
      // The rolling pin, lashed on for a top rail.
      k.odd([
        k.part(roller, INK.vellum, 1.1),
        k.shade('M25.4 5.4L54.4 10L53.4 12L25.6 7.6Z', 60, 1, 0.45),
        k.glint('M26.6 3.8L52.6 8', 0.8),
        k.line('M26.4 2.4L27.8 8.2M51.2 6.4L52.6 12.2', 0.7, INK.bone),
        k.fine(k.line('M31 5h.1M35.6 6.4h.1M40 6.6h.1M44.6 8h.1M48.4 8.2h.1M33 7.4h.1', 0.9, INK.bone, 0.8)),
      ].join('')),
      k.part(seat, INK.vellum),
      k.shade('M8 34L30.1 32.5L34 39.4Z', 12, 1.1, 0.45),
      k.shade('M34 39.4L30.1 32.5L52 31Z', -25, 1.1, 0.55),
      k.shade('M52 31L30.1 32.5L27 27Z', 9, 1.1, 0.4),
      k.shade('M27 27L30.1 32.5L8 34Z', -20, 1.1, 0.4),
      k.line('M8 34L52 31M27 27L34 39.4', 0.6, INK.umber, 0.8),
      k.part('M8 34L34 39.4V42L8 36.6Z', INK.umber, 1.1),
      k.part('M34 39.4L52 31V33.6L34 42Z', INK.umber, 1.1),
      k.shade('M34 39.4L52 31V33.6L34 42Z', 60, 0.9, 0.6),
      k.part(legs, INK.umber),
      k.shade('M8.2 34H9.4V52.6H8.2ZM34.2 39.4H35.4V57.8H34.2Z', 60, 0.9, 0.6),
      k.glint('M7.4 36V51.4M33.4 41.4V56.6', 0.6),
      k.part(rungs, INK.umber, 1),
      k.pin(39.6, 18.3),
    ].join('');
  },

  // Foundling. A painted rocking cradle, left on the school step one winter night with a stranger asleep
  // in it. The stranger is a mandrake, and nobody has yet dared to wake it.
  foundling: (k) => {
    const rocker = 'M8 41.2Q29 50.2 50 41.2Q50.6 42.6 49.6 43.6Q29 53.4 8.4 43.6Q7.4 42.6 8 41.2Z';
    const far = 'M14.3 36.3Q35.3 45.3 56.3 36.3Q56.9 37.7 55.9 38.7Q35.3 48.5 14.7 38.7Q13.7 37.7 14.3 36.3Z';
    const foot = 'M46 30L52.3 25.1L49.3 36.1L43 41Z';
    const hood = 'M12 30V21.6Q12 13.4 21 13Q25.2 13.4 26.4 17.4Q27.4 23.6 26 30Z';
    const top = 'M12 21.6L18.3 16.7Q18.3 8.5 27.3 8.1Q31.5 8.5 32.7 12.5L26.4 17.4Q25.2 13.4 21 13Q12 13.4 12 21.6Z';
    const bundle = 'M25 29.8C25.4 26 28.6 23.4 33 23L46 22.8C50 22.8 52.4 24 52.4 25.8C52.4 27.8 50.8 29.2 49 29.8Z';
    const leaves = 'M28.4 24.2C27.6 18.4 28.8 12.8 32 8.6C33.4 13.6 32.4 19.2 29.8 24.4ZM29.2 24.4C31 18.6 34.4 13.8 39.4 11C38.8 16.4 35.4 21.2 30.4 25ZM30 25C33.6 21 38.4 18.4 44 18C41.6 22 36.8 24.8 30.8 25.8Z';
    const roots = 'M51.4 27.6C53 28.6 54.2 30.4 54.6 32.6M52.2 26.2C54.4 26 56.2 26.8 57.4 28.4M53.2 29.6L55.2 29.8';
    return [
      k.part(far, INK.oxblood, 1.1),
      k.part(foot, INK.oxblood),
      k.shade(foot, 60, 1.1, 0.55),
      k.part('M12 30H46L43 41H15ZM15 41H18.4V44.6H15ZM40 41H43.4V44.6H40Z', INK.oxblood),
      k.part(rocker, INK.oxblood, 1.1),
      k.shade('M8.4 43.6Q29 53.4 49.6 43.6Q29 50.6 8.4 43.6Z', 60, 0.9, 0.6),
      k.glint('M10 42.4Q29 49.4 48 42.4', 0.6),
      k.inlay('M24 30L30.3 25.1H52.3L46 30Z', INK.umber, 0.8),
      k.part(bundle, INK.bone, 1.1),
      k.inlay('M36 23L39.6 22.8L38.8 29.8H35.2Z', INK.oxblood, 0.6),
      k.line('M28 26.4C31 25.4 33.4 25.4 35 25.8M40.6 24.8C44.6 24.4 48.6 24.8 51.4 26', 0.5, INK.vellum),
      k.part(hood, INK.oxblood),
      k.part(top, INK.oxblood),
      k.tone(top, INK.bone, 0.15),
      k.line('M14.4 17.4L20.7 12.5M17.8 14.4L24.1 9.5M22.6 13.2L28.9 8.3', 0.5, INK.lacquer, 0.6),
      k.inlay('M26 30Q27.4 23.6 26.4 17.4L32.7 12.5Q33.7 18.7 32.3 25.1Z', INK.lacquer, 0.8),
      k.line('M14.6 32H43.4L41.4 39H16.4Z', 0.5, INK.gilt, 0.8),
      k.glint('M26.8 30.2H45.4M13.2 28.8V21.6Q13.4 14.6 20.6 14.2', 0.7),
      // The stranger.
      k.odd([
        k.moves([
          k.part(leaves, INK.verdigris, 1),
          k.line('M29.2 23.4Q30 15 32 9.2M30 24.2Q34 16.4 39 11.6M30.6 25.2Q37 20.8 43.4 18.2', 0.4, INK.bone, 0.5),
        ].join(''), 29.6, 24.6),
        k.line(roots, 1.9, INK.lacquer),
        k.line(roots, 0.9, INK.vellum),
      ].join('')),
      k.pin(17, 35),
    ].join('');
  },

  // The Survivor. A tally stick with a single notch, cut deep on the last night of a hard rite. It came
  // close to breaking there, and has been splinted and bandaged, and has pulled through.
  survivor: (k) => {
    const at = (d: string) => turn(d, 40, 7.5, 11.4);
    const stick = 'M1.2 -5L24.6 -5L28.2 -0.6L31.6 -5L62.8 -5Q64.2 -4.6 64 -2.6L63.8 3.6Q63.4 5.2 61.8 5L2.2 5Q0.4 4.8 0.4 3.4L0.2 -3.4Q0.2 -4.8 1.2 -5Z';
    const bark = 'M0.3 1.6L63.9 1.6L63.8 3.6Q63.4 5.2 61.8 5L2.2 5Q0.4 4.8 0.4 3.4Z';
    const bandage = 'M33.4 -9.4L37.4 -9.8L37.6 -9.4L41.6 -9.8L41.8 -9.4L45.8 -9.8L46 -9.4L49.4 -9.6L49.6 9.6L46.2 9.8L46 9.4L42 9.8L41.8 9.4L37.8 9.8L37.6 9.4L33.6 9.6Z';
    return [
      k.part(at(stick), INK.vellum),
      k.inlay(at(bark), INK.umber, 0.6),
      k.shade(at(bark), 130, 1.2, 0.5),
      k.line(at('M4 -2.4L21 -2.6M8 -0.6L26.6 -0.4M52 -2.4L60 -2.2M52 -0.4L61.4 -0.2M3 3.2L20 3.4M54 3.4L62 3.2'), 0.4, INK.umber, 0.55),
      k.glint(at('M2 -4.2L24 -4.2M51 -4.2L62 -4.2'), 0.7),
      k.inlay(at('M28.2 -0.6L31.6 -5L33 -5L29.2 0Z'), INK.bone, 0.5),
      k.line(at('M28.6 -0.2Q30.4 0.8 34 0.6'), 0.6),
      // The splint and the bandage.
      k.odd([
        k.part(at('M21.6 -8.8L54.8 -8.8L55.4 -5L21 -5ZM22.4 5L55.4 5L54.8 8.8L23 8.8Z'), INK.brass, 1.1),
        k.tone(at('M22.7 7L55.1 7L54.8 8.8L23 8.8Z'), INK.lacquer, 0.35),
        k.line(at('M23 -6.6L33 -6.4M50 -7.2L54 -7.2M24 6.2L33 6.4M50 6.6L54.4 6.4'), 0.4, INK.umber, 0.7),
        k.glint(at('M22.4 -8.2L33 -8.2M50 -8.2L54.2 -8.2'), 0.6),
        k.part(at(bandage), INK.bone, 1.2),
        k.tone(at('M33.5 2.4L49.5 2.4L49.6 9.6L46.2 9.8L46 9.4L42 9.8L41.8 9.4L37.8 9.8L37.6 9.4L33.6 9.6Z'), INK.vellum, 0.8),
        k.line(at('M37.8 -9.6L35.8 9.6M42 -9.6L40 9.6M46.2 -9.6L44.2 9.6'), 0.5, INK.vellum),
        k.glint(at('M34.4 -7.6L33.8 -1M38.6 -7.8L38 -1M42.8 -7.8L42.2 -1M47 -7.8L46.4 -1'), 0.6),
        k.part(at('M41.4 -10C39.6 -13.8 36.4 -14 36.8 -11.6C37.2 -10 39.6 -9.8 41.4 -10ZM41.4 -10C43.2 -13.8 46.4 -14 46 -11.6C45.6 -10 43.2 -9.8 41.4 -10Z'), INK.bone, 1),
        k.inlay(at('M40.8 -9.6L39.6 -6L40.6 -5.8L41.6 -9.2ZM42 -9.6L43.6 -6.2L42.6 -5.8L41.2 -9.2Z'), INK.bone, 0.7),
        k.inlay(at('M40.4 -10Q41.4 -11.2 42.4 -10Q41.4 -9 40.4 -10Z'), INK.vellum, 0.6),
      ].join('')),
      k.pin(11.4, 13),
    ].join('');
  },

  // The Changeling. A pine cone, found one morning in a school's cabinet in place of another. It is a
  // very good likeness of a pine cone, apart from the nose, and the feet, and the tail.
  'the-changeling': (k) => {
    const at = (d: string) => turn(d, 8, 30.6, 52.4);
    // An egg broadest a third of the way up from the stalk: t is how far toward the tip, a the angle around.
    const rad = (t: number) => 36.9 * Math.sqrt(Math.max(0, t)) * Math.max(0, 1 - t) ** 0.9;
    const p = (t: number, a: number, lift = 1) => {
      const b = Math.max(-1.57, Math.min(1.57, a));
      return `${n(rad(t) * lift * Math.sin(b))} ${n(-46 * t + rad(t) * Math.cos(b) * 0.18)}`;
    };
    // The scales in two crossing spirals: plates with their tips standing out, pale where the lamp lands.
    let [sc, up, tip] = ['', '', ''];
    for (let t = 0.04, r = 0; t < 0.94; r++) {
      const h = 0.0068 * rad(t) + 0.012;
      for (let a = (r % 2) * 0.31 + t * 0.6 - 2.5; a < 1.9; a += 0.63) {
        if (a < -1.9) continue;
        const [L, T, R] = [p(t, a - 0.26), p(t + 0.85 * h, a, 1.14), p(t, a + 0.26)];
        sc += `M${L}L${T}L${R}L${p(t - 0.85 * h, a)}Z`;
        up += `M${L}L${T}L${R}Z`;
        tip += `M${p(t + 0.4 * h, a - 0.14, 1.05)}L${T}L${p(t + 0.4 * h, a + 0.14, 1.05)}Z`;
      }
      t += h;
    }
    const tail = 'M12.4 -5.8C17.6 -4 23.2 -6.2 24 -11C24.8 -15.4 21 -17.6 18.6 -16C17 -14.8 17.6 -12.6 19.4 -12.6C18.8 -13.4 18.8 -14.6 19.8 -15C21.6 -15.6 22.8 -13.6 22.2 -11.4C21.4 -8.4 17.4 -7.2 12.6 -8.2Z';
    return [
      // The giveaways.
      k.odd([
        k.moves(k.part(at(tail), INK.vellum, 0.9), 44, 47.2),
        k.part(at('M-6.4 -1.6Q-6.2 4 -9.8 4L-12.4 4Q-14 3.8 -13.2 2.8Q-14.2 2 -13 1.4Q-13.4 0.2 -11.6 0ZM10.6 -1.4Q10.8 4.4 7.2 4.4L4.6 4.4Q3 4.2 3.8 3.2Q2.8 2.4 4 1.8Q3.6 0.6 5.4 0.4Z'), INK.vellum, 0.9),
        k.part(at('M-11 -25.6Q-14.4 -25.4 -16.6 -26.8Q-17.8 -28.4 -16.6 -30Q-14.4 -31.4 -11 -30.8Z'), INK.vellum, 0.9),
        k.part(at('M-15.8 -28.4Q-16 -30.8 -18 -30.4Q-20 -28.4 -17.8 -26.4Q-15.8 -26.2 -15.8 -28.4Z'), INK.oxblood, 0.8),
        k.glint(at('M-18.2 -29.4L-17.4 -29.8'), 0.7),
        k.line(at('M-15 -26.8L-19.6 -24M-14.8 -28.2L-20.8 -27.8M-15 -29.6L-19.6 -32.6'), 0.4, INK.bone, 0.85),
      ].join('')),
      k.part(at('M-3.2 0.6Q-2.4 5 -4.6 8.4L-0.4 9.2Q1.4 5.2 2.6 0.8Z'), INK.umber, 1.1),
      k.inlay(at('M-4.6 8.4Q-2.6 7.6 -0.4 9.2Q-2.4 10.4 -4.6 8.4Z'), INK.vellum, 0.6),
      k.part(at('M0 2C-9 2 -15 -6 -14.8 -16.4C-14.6 -27 -8 -38 0 -47C8 -38 14.6 -27 14.8 -16.4C15 -6 9 2 0 2Z'), INK.lacquer),
      k.inlay(at(sc), INK.umber, 0.5),
      k.tone(at(up), INK.brass, 0.85),
      k.tone(at(tip), INK.bone, 0.75),
      k.shade(at('M0 -47C8 -38 14.6 -27 14.8 -16.4C15 -6 9 2 0 2C5 -6 8 -24 0 -47Z'), 60, 1.2, 0.5),
      k.pin(38.6, 39.6),
    ].join('');
  },

  // The Menagerie. A brass cage from an alchemist's workroom, kept for stones of every nature, which are
  // said to get along. One of them has taken to the swing.
  'the-menagerie': (k) => {
    const bar = (s: number, f: number) => {
      const [x, y] = [n(32 + 18 * s), n(24 + f * 3.6 * Math.sqrt(1 - s * s))];
      return `M${x} ${y}V${n(y + 23.4)}` + (f > 0 && s * s < 1 ? `C${x} ${n(y - 9)} ${n(32 + 10 * s)} 11.6 32 11.4` : '');
    };
    const ring = (y: number, f: number) => `M14 ${y}C14 ${y + 2 * f} 22 ${y + 3.6 * f} 32 ${y + 3.6 * f}C42 ${y + 3.6 * f} 50 ${y + 2 * f} 50 ${y}`;
    const back = [-0.95, -0.59, 0, 0.59, 0.95].map((s) => bar(s, -1)).join('') + ring(24, -1) + ring(47.4, -1);
    const bars = [-1, -0.81, -0.31, 0.31, 0.81, 1].map((s) => bar(s, 1)).join('') + 'M14 24C14 15 22 11.4 32 11.4S50 15 50 24';
    const rings = ring(24, 1) + ring(47.4, 1);
    const quartz = 'M18.6 47.6L19.2 41L21 38.6L22.8 40.8L22.6 47.8Z';
    const nugget = 'M38.2 48.8C37.6 46.6 39.2 44.6 41.6 44.8C43.6 44 46 45 45.8 47.2C46 49.2 43.6 50.2 41.6 50C39.8 50.4 38.4 50 38.2 48.8Z';
    const hoop = 'M28.6 38.4Q28.2 20 32 14.4Q35.8 20 35.4 38.4';
    return [
      k.part('M12 48.4C12 45.6 21 44 32 44S52 45.6 52 48.4V52.4C52 55.2 43 56.8 32 56.8S12 55.2 12 52.4Z', INK.umber),
      k.shade('M12 49H52V52.4C52 55.2 43 56.8 32 56.8S12 55.2 12 52.4Z', 60, 1.2, 0.5),
      k.part('M14 47.4V24C14 15 22 11.4 32 11.4S50 15 50 24V47.4Z', INK.lacquer, 1),
      k.line(back, 0.6, INK.brass, 0.45),
      k.inlay('M15 47.4C15 45.4 22.6 44 32 44S49 45.4 49 47.4S41.4 50.8 32 50.8S15 49.4 15 47.4Z', INK.vellum, 0.6),
      k.tone(quartz, INK.bone, 0.3),
      k.line(quartz + 'M21 38.8V47.6', 0.5, INK.bone, 0.9),
      k.inlay(nugget, INK.gilt, 0.6),
      k.moves([
        k.line(hoop, 1.7, INK.lacquer),
        k.line(hoop, 0.9, INK.gilt),
        k.inlay('M27 37.8H37V39.6H27Z', INK.vellum, 0.6),
        // The stone that has taken to the swing.
        k.odd([
          k.part('M28.6 37.8L28 34.2L29.6 31.2L32.6 30.4L35.4 31.8L36 35L35.2 37.8Z', INK.lapis, 1.1),
          k.shade('M31.4 34.6L35.4 31.8L36 35L35.2 37.8H30.8Z', 60, 1, 0.5),
          k.glint('M28.8 34L30 31.8L32.4 31.2', 0.7),
          k.fine(k.line('M30.2 33.4h.1M33.4 32.2h.1M34.4 35.6h.1M32.2 36.4h.1', 1, INK.gilt)),
        ].join('')),
      ].join(''), 32, 14.4),
      k.line(bars, 2, INK.lacquer),
      k.line(bars, 0.9, INK.brass),
      k.line(rings, 2.4, INK.lacquer),
      k.line(rings, 1.3, INK.brass),
      k.glint('M15.4 22C16.2 16.4 21 13 27 12.2', 0.6),
      k.part('M30 11.6C30 9.6 30.8 8.4 32 8.4S34 9.6 34 11.6Z' + disc(32, 5.4, 2.6) + disc(32, 5.4, 1.3, 0), INK.brass, 1),
      k.pin(18, 52.8),
    ].join('');
  },

  // Sleight of Hand. A street conjurer's white kid gloves, tied together at the cuffs so that the pair
  // can never be parted. They are both left gloves, and always have been: the same hand twice over.
  'sleight-of-hand': (k) => {
    const g = 'M-9 20.2L-7 7.9Q-8.1 1.8 -7.9 -4.6L-7.9 -11.4Q-7.9 -13.4 -6.1 -13.4Q-4.2 -13.4 -4.2 -11.4L-4 -6.6L-4 -15.5Q-4 -17.3 -2.2 -17.3Q-0.4 -17.3 -0.4 -15.5L-0.2 -7L-0.2 -17.1Q-0.2 -19 1.7 -19Q3.5 -19 3.5 -17.1L3.7 -7L3.9 -15.3Q3.9 -17.1 5.7 -17.1Q7.5 -17.1 7.5 -15.3L7.5 -3.2L12 -5.6Q14.2 -6.6 15.6 -5.4Q16.4 -4 15 -2.8L8.8 3.4L7.2 7.9L9.4 20.2Q0.2 21.5 -9 20.2Z';
    const glove = (deg: number, x: number, y: number) => {
      const at = (d: string) => turn(d, deg, x, y);
      return [
        k.part(at(g), INK.bone),
        k.shade(at('M3.3 -3.2L7.5 -3.2L12 -5.6Q14.2 -6.6 15.6 -5.4Q16.4 -4 15 -2.8L8.8 3.4L7.2 7.9L9.4 20.2Q5.5 21 2.2 21.1Z'), 60, 1.3, 0.3),
        k.line(at('M-4 -5.5L-3.5 1.5M-0.2 -5.9L0 1.3M3.7 -5.9L3.3 1.5M-7 7.9Q0 9.4 7.2 7.9M7.8 -0.6Q10.4 -1.8 12.6 -4.4'), 0.5, INK.vellum),
        k.line(at('M-6.8 -7.5Q-6.1 -7 -5.3 -7.5M-2.9 -8.6Q-2.2 -8.1 -1.5 -8.6M0.9 -8.8Q1.7 -8.3 2.4 -8.8M4.8 -8.5Q5.5 -7.9 6.3 -8.5'), 0.4, INK.umber, 0.6),
        k.inlay(at('M-8.8 19.5Q0.2 20.8 9.2 19.5L9.4 20.2Q0.2 21.5 -9 20.2Z'), INK.lacquer, 0.5),
        k.inlay(at('M-8.4 14.2Q0.2 15.4 8.4 14.2L8.8 16.8Q0.2 18 -8.8 16.8Z'), INK.oxblood, 0.6),
        k.line(at('M4.8 10.4L5.3 10.4'), 2.4, INK.lacquer),
        k.line(at('M4.8 10.4L5.3 10.4'), 1.4, INK.gilt),
        k.glint(at('M-7 -10.1L-7 -4.2Q-7.2 0.9 -6.3 5.5'), 0.6),
      ].join('');
    };
    return [
      // The second glove, which ought to have been a right.
      k.odd(glove(27, 43.4, 33)),
      glove(-27, 19.4, 33),
      k.inlay('M31.4 43.4C29.8 45 26.8 46.2 25.8 43.6C24.8 40.8 28 39.8 31.4 43.4ZM31.4 43.4C34.8 39.8 38 40.8 37 43.6C36 46.2 33 45 31.4 43.4ZM30.8 44L31.8 44.8L29.6 51.6L27.6 51.2ZM32 44L35.8 50.8L33.8 51.4L31.2 44.8Z', INK.oxblood, 0.7),
      k.inlay(disc(31.4, 43.6, 1.3), INK.oxblood, 0.7),
      k.pin(16.6, 31.6),
    ].join('');
  },

  // Empty Sleeve. The sleeve of a conjurer's tailcoat, cut away at the shoulder and turned out for the
  // audience, to show that there is nothing up it. The silks are still coming.
  'empty-sleeve': (k) => {
    const sleeve = 'M7.4 12.6C11.6 8.6 21 8.6 25.2 11.4C24.2 18 23.4 26 23.2 33.6C23.2 35.4 23.8 36.6 25 37.2C25.8 37.8 26.6 38.2 27.4 38.2L42.4 38L42.6 49.6L22 50.8C15.6 50.6 11.4 47.6 9.4 41.4C6.4 33 6.4 22 7.4 12.6Z';
    const cuff = 'M42.2 37.2L47.6 36.4C49.8 36.2 51.2 39.6 51.2 43.8C51.2 48 49.8 51.4 47.6 51.2L42.6 50.4Z';
    const folds = 'M23.4 35.6C21.4 38.4 17.8 40.6 13.4 41.2M24.4 38C22.6 41.6 19 44 15 45M26.6 38.8C25.6 42.4 23.2 45.6 19.6 47.6M30 47.4C33.6 46.4 37.6 46.4 41.6 46.8';
    const silks: [string, string][] = [
      ['M49.4 40.4C47.2 38.2 46.6 34.6 47.8 32.4C49.2 30.4 52.4 29.8 54.6 28.6C56.8 30.8 57.4 34.2 56.2 36.4C54.8 38.4 51.6 39 49.4 40.4Z', INK.oxblood],
      ['M54.6 28.6C52.6 27.6 49.2 27.2 48.2 25.2C47.6 22.6 49 19.6 50.4 17.6C52.6 18.4 55.8 19.2 56.8 21.4C57.4 24 56 26.6 54.6 28.6Z', INK.lapis],
      ['M50.4 17.6C48.2 15.6 47.8 12.2 49 10C50.6 8.2 53.4 7.6 55.4 6.6C57.4 8.8 58 12.2 56.8 14.2C55.2 16 52.6 16.6 50.4 17.6Z', INK.verdigris],
    ];
    return [
      k.part(sleeve, INK.umber),
      k.shade('M7 18C6.6 27 7 35 9.4 41.4C11.4 47.6 15.6 50.6 22 50.8L42.6 49.6L42.5 45.6L22.4 46.6C17.6 46.6 14.4 44 12.6 39C10.4 33 10.2 25 10.6 15.4Z', 45, 1.2, 0.55),
      k.inlay('M7.4 12.6C11.6 8.6 21 8.6 25.2 11.4C21.4 14.8 11.6 15.6 7.4 12.6Z', INK.oxblood, 0.8),
      k.inlay('M10.8 12.6C14.2 11 19.6 10.8 22.4 11.8C19.6 13.6 14.2 14 10.8 12.6Z', INK.lacquer, 0.5),
      k.line(folds, 0.7, INK.lacquer),
      k.line('M22.8 34.8C20.8 37.4 17.4 39.4 13.6 40.2M10 16.4C9.4 26 9.6 35 12.6 42.6', 0.5, INK.vellum, 0.5),
      k.glint('M8.6 16.6C8 24 8 31 9.6 37.6M27.8 39.4L41.2 39.2', 0.7),
      k.part(cuff, INK.bone, 1.1),
      k.line('M44.8 37L45.2 50.8', 0.5, INK.vellum),
      k.inlay('M46.6 43.8C46.6 40.2 47.6 37.6 48.6 37.6C49.6 37.6 50.4 40.2 50.4 43.8C50.4 47.4 49.6 50 48.6 50C47.6 50 46.6 47.4 46.6 43.8Z', INK.lacquer, 0.6),
      k.inlay(disc(38.4, 40.8, 1) + disc(34.8, 41, 1) + disc(43.6, 44, 1.2), INK.gilt, 0.6),
      // The silks, still coming.
      k.odd(k.moves([
        ...silks.map(([d, c]) => k.part(d, c, 1)),
        k.line('M49.6 38.6Q50.4 33.4 54 29.6M52.6 38.2Q55.4 34.6 55.2 30.6M53.4 27Q50.2 23.6 51 18.6M55.8 25.4Q55.8 21.6 52.2 18.6M50.6 15.6Q50.6 11.4 54.4 7.8M53.8 16.2Q56.6 13 56.2 9.2', 0.5, INK.bone, 0.45),
        k.line('M54.6 28.6h.1M50.4 17.6h.1', 2.8, INK.lacquer),
        k.line('M54.6 28.6h.1M50.4 17.6h.1', 1.5, INK.gilt),
      ].join(''), 49.4, 40.4)),
      k.pin(16.4, 26),
    ].join('');
  },

  // Steady Hand. Two red bricks, the one laid upon the other with a good joint between, as an apprentice is
  // shown on his first morning. The hollow in the top of a brick is called its frog, and this one has one.
  'steady-hand': (k) => {
    const frog = 'M33.2 34.4C32.4 31.8 34.2 29.2 37.4 29C40.6 28.8 42.8 30.4 42.6 33C42.4 35 39.8 36 37.2 35.8C35.2 35.8 33.6 35.4 33.2 34.4Z';
    return [
      k.part('M6 39.8L7.6 38.2L16 31L42 38V45.4L32 53L6 46Z', INK.oxblood),
      k.tone('M6 39.8L7.6 38.2L16 31L42 38L32 45.6Z', INK.bone, 0.15),
      k.tone('M7 41.4C12 42 16 44.6 17.4 48.4L7 45.6Z', INK.lacquer, 0.25),
      k.shade('M32 45.6L42 38V45.4L32 53Z', 60, 1.1, 0.6),
      k.line('M6.6 39.4L32 45.6L42 38M32 45.6V53', 0.8, INK.lacquer),
      k.inlay('M19 40.7L32 44.2V45.6L19 42.1ZM19 40.7L29 33.1V34.5L19 42.1Z', INK.vellum, 0.6),
      k.part('M19 33.3L29 25.7L53.6 32.3L55 33.6V40.1L45 47.7L19 40.7Z', INK.oxblood),
      k.tone('M19 33.3L29 25.7L53.6 32.3L45 40.3Z', INK.bone, 0.15),
      k.shade('M45 40.3L55 32.7V40.1L45 47.7Z', 60, 1.1, 0.6),
      k.line('M19 33.3L45 40.3L54.4 33.2M45 40.3V47.7', 0.8, INK.lacquer),
      k.inlay('M26.7 32.8L31.7 29L47.3 33.2L42.3 37Z', INK.umber, 0.6),
      k.tone('M31.7 29L47.3 33.2L46.2 34.1L31.3 30.1Z', INK.bone, 0.2),
      k.glint('M8.4 39.2L31 45.2M20 33.8L44 40.2', 0.6),
      k.fine([
        k.line('M10 43h.1M24 48.6h.1M15.6 46.2h.1M28 40h.1M37 42h.1M23 37h.1M51 37.6h.1M48 43.6h.1M38.6 46.6h.1', 0.9, INK.lacquer, 0.45),
        k.line('M13 44h.1M20 45.6h.1M27 47.4h.1M33 39.2h.1M25 39.6h.1M49.4 40.4h.1', 0.8, INK.bone, 0.35),
        k.line('M20.4 41.6Q21.6 42.8 22.8 42.4M26 43.2Q27.2 44.4 28.4 44', 0.5, INK.vellum),
      ].join('')),
      // The frog in the frog.
      k.odd([
        k.part(frog + disc(35.2, 29.4, 1.3) + disc(38.4, 29, 1.3), INK.verdigris, 1),
        k.inlay(disc(35.2, 29.2, 0.7) + disc(38.4, 28.8, 0.7), INK.gilt, 0.4),
        k.line('M34.9 29.2H35.5M38.1 28.8H38.7', 0.4, INK.lacquer),
        k.line('M33.8 32.6Q35.6 33.8 37.6 33M40 35.4C42.2 36 43.6 34.8 43.2 33', 0.5, INK.lacquer),
        k.line('M34.2 35.2L33.2 37M36.2 35.8L35.8 37.6', 1.6, INK.lacquer),
        k.line('M34.2 35.2L33.2 37M36.2 35.8L35.8 37.6', 0.7, INK.verdigris),
        k.glint('M35.6 30.4Q38.2 29.8 40.6 30.6', 0.6),
        k.fine(k.line('M39.2 31.8h.1M40.6 33h.1M37.4 32.2h.1', 1, INK.lacquer, 0.5)),
      ].join('')),
      k.pin(10.6, 43),
    ].join('');
  },

  // Glass House. A Wardian case with a fern in it, every pane ground by one lens-maker, and a hairline
  // fracture running from the roof to the latch. He ground the door a little too well.
  'glass-house': (k) => {
    let rib = '';
    let leaf = '';
    for (const [x0, y0, cx, cy, x1, y1] of [[24, 42, 14, 34, 12.6, 22], [25, 42, 22, 26, 24, 15.4], [26, 42, 34, 30, 40, 19], [27, 42, 40, 38, 51, 29]]) {
      rib += `M${x0} ${y0}Q${cx} ${cy} ${x1} ${y1}`;
      for (let t = 0.2; t < 0.95; t += 0.1) {
        const u = 1 - t;
        const [px, py] = [u * u * x0 + 2 * u * t * cx + t * t * x1, u * u * y0 + 2 * u * t * cy + t * t * y1];
        let [tx, ty] = [u * (cx - x0) + t * (x1 - cx), u * (cy - y0) + t * (y1 - cy)];
        const m = Math.hypot(tx, ty) / (4.2 - 4 * t);
        [tx, ty] = [tx / m, ty / m];
        const P = `${n(px)} ${n(py)}`;
        for (const s of [0.85, -0.85]) {
          const [ex, ey] = [px - ty * s + tx / 2, py + tx * s + ty / 2];
          const [qx, qy, ox, oy] = [(px + ex) / 2, (py + ey) / 2, (ey - py) * 0.3, (px - ex) * 0.3];
          leaf += `M${P}Q${n(qx + ox)} ${n(qy + oy)} ${n(ex)} ${n(ey)}Q${n(qx - ox)} ${n(qy - oy)} ${P}Z`;
        }
      }
    }
    const fern = k.inlay(leaf, INK.verdigris, 0.4) + k.line(rib, 0.7, INK.verdigris);
    const glass = 'M9 45.6V30L14 14H48L53 24V39.6L43 45.6Z';
    const door = 'M26 30H43V45.6H26Z';
    const bars = 'M9 30V45.6H43V30ZM26 30V45.6M43 45.6L53 39.6V24L43 30M48 27V42.6M9 30L14 14H48L43 30M26 30L31 14M48 14L53 24';
    return [
      k.part('M8 46L18 40H54V49L44 55H8ZM10 55H14V57.4Q12 58.4 10 57.4ZM40 55H44V57.4Q42 58.4 40 57.4Z', INK.umber),
      k.shade('M8 46H44V55H8Z', 0, 1.6, 0.4),
      k.shade('M44 46L54 40V49L44 55Z', 60, 1.1, 0.6),
      k.part(glass, k.finish(INK.lacquer, 'glass'), 1),
      k.inlay('M9 45.6V41.8Q26 40 43 41.6L53 35.8V39.6L43 45.6Z', INK.umber, 0.6),
      fern,
      // The door, ground a little too well.
      k.odd([
        `<clipPath id="§nlens"><path d="${door}"/></clipPath><g clip-path="url(#§nlens)">`,
        k.tone(door, INK.lacquer, 1),
        `<g transform="matrix(2.6 0 0 2.6 -55.2 -60.5)">${fern}</g></g>`,
        k.line('M28.4 33.8Q31 31.4 34.6 31.6', 0.7, INK.bone, 0.8),
      ].join('')),
      k.tone(glass, k.finish(INK.bone, 'glass'), 0.12),
      k.glint('M11 43L13.4 33.4M15.4 27.6L18 18M45 42L49.8 30.4', 0.6),
      k.line(bars, 2.4, INK.lacquer),
      k.line(bars, 1.1, INK.brass),
      k.part('M13 12.6H49V14.6H13Z' + disc(13, 13.6, 1.4) + disc(49, 13.6, 1.4) + disc(31, 10.2, 2.4) + disc(31, 10.2, 1.3, 0), INK.brass, 1),
      k.inlay('M26.6 36.6H30V39H26.6Z' + disc(30.6, 37.8, 0.9), INK.brass, 0.6),
      k.fine(k.line('M31.4 14.6L30.2 18.8L30.8 21.6L29.4 25.6L28.6 29.4L28.4 33L27.8 36.4', 0.4, INK.bone, 0.9)),
      k.pin(14, 51),
    ].join('');
  },
};
