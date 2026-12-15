import { ENGRAVED } from '../../edition';
import type { RelicId } from '../../game/types';
import { INK } from '../palette';
import type { RelicDraw } from './kit';

/**
 * Drawer B: hourglass, the-pendulum, pocket-watch, sundial, timekeeper, borrowed-time, yardstick, counterweight, needle, first-principles, the-lodestone, the-crooked-rule.
 */
export const DRAWINGS: Partial<Record<RelicId, RelicDraw>> = {
  // Flamel's Hourglass. Turned walnut ends, three brass posts, the sand barely moving; a snail on
  // the top has been making better time than the sand all evening.
  hourglass: (k) => {
    const topCap = 'M12 9.5 C12 7.6 14 6.6 17 6.6 H47 C50 6.6 52 7.6 52 9.5 V11.6 C52 13.2 50.6 14 48.8 14 H15.2 C13.4 14 12 13.2 12 11.6 Z';
    const botCap = 'M12 52.4 C12 50.8 13.4 50 15.2 50 H48.8 C50.6 50 52 50.8 52 52.4 V54.5 C52 56.4 50 57.4 47 57.4 H17 C14 57.4 12 56.4 12 54.5 Z';
    const glass = 'M21.6 14 C19.4 21.6 23.2 27.6 30.4 31.2 C31.4 31.7 31.4 32.3 30.4 32.8 C23.2 36.4 19.4 42.4 21.6 50 H42.4 C44.6 42.4 40.8 36.4 33.6 32.8 C32.6 32.3 32.6 31.7 33.6 31.2 C40.8 27.6 44.6 21.6 42.4 14 Z';
    const sandTop = 'M22.4 18.6 C22.8 23.8 26 27.6 30.6 30.6 C31.6 31.2 32.4 31.2 33.4 30.6 C38 27.6 41.2 23.8 41.6 18.6 C35 20.2 29 20.2 22.4 18.6 Z';
    const sandBot = 'M23.6 50 C25.6 47.2 29.4 45.2 32 45.2 C34.6 45.2 38.4 47.2 40.4 50 Z';
    const post = (x: number) => `M${x - 1.5} 14 H${x + 1.5} V50 H${x - 1.5} Z`;
    return [
      k.part(post(38.5), INK.brass, 0.9),
      k.shade(post(38.5), 0, 1.2, 0.6),
      k.tone(glass, k.finish(INK.bone, 'glass'), 0.16),
      k.line(glass, 1),
      k.inlay(sandTop, INK.brass, 0.7),
      k.fine(k.shade(sandTop, 35, 1.5, 0.35)),
      k.inlay(sandBot, INK.brass, 0.7),
      // The grains coming down, a long way apart.
      `<circle cx="32" cy="35.4" r="0.75" fill="${INK.brass}" stroke="${INK.lacquer}" stroke-width="0.3"/><circle cx="32.1" cy="40.2" r="0.7" fill="${INK.brass}" stroke="${INK.lacquer}" stroke-width="0.3"/>`,
      k.glint('M23.6 17 C22.6 21.4 24 25 27 27.8', 1.2),
      k.glint('M23.4 47.6 C23 44.6 24.4 41.6 27.4 39', 0.9),
      k.part(post(15.2), INK.brass, 1),
      k.part(post(48.8), INK.brass, 1),
      k.shade(post(48.8), 0, 1, 0.7),
      k.glint('M14.6 16 V48', 0.6),
      k.part(topCap, k.finish(INK.umber, 'wood')),
      k.shade(topCap, 90, 1.4, 0.55),
      k.line('M14 11.2 H50', 0.6, INK.lacquer, 0.7),
      k.glint('M16 8.4 H38', 0.8),
      k.part(botCap, k.finish(INK.umber, 'wood')),
      k.shade(botCap, 90, 1.4, 0.55),
      k.line('M14 52.8 H50', 0.6, INK.lacquer, 0.7),
      k.glint('M16 51.6 H30', 0.7),
      // The snail, on its way along the top.
      k.odd([
        k.inlay('M35.2 6.6 C35.6 4.6 37 3.6 38.6 4.2 L41 5.2 H48.2 C49 5.2 49.4 6 48.8 6.6 Z', INK.vellum, 0.7),
        k.inlay('M39.4 5.6 C38.8 2.4 40.8 0.4 43.4 0.6 C46 0.8 47.4 3 46.8 5 C46.6 5.6 46.2 5.8 45.6 5.8 H40 C39.7 5.8 39.5 5.7 39.4 5.6 Z', INK.brass, 0.8),
        k.line('M43.2 4.6 C42 4.4 41.8 2.8 43 2.4 C44.4 2 45.4 3.2 45 4.4', 0.6),
        k.line('M36.4 4.6 L35.4 2 M37.6 4.2 L37.8 1.6', 0.55),
        '<circle cx="35.4" cy="1.9" r="0.55" fill="#17120d"/><circle cx="37.8" cy="1.5" r="0.55" fill="#17120d"/>',
        k.glint('M41 1.8 C41.8 1.2 42.8 1 43.6 1.2', 0.6),
      ].join('')),
      k.pin(22, 10.4),
    ].join('');
  },

  // The Pendulum. A regulator's pendulum, walnut rod and brass bob, caught at the top of its swing.
  // From the bob hangs a second, smaller pendulum, which has decided to swing the other way.
  'the-pendulum': (k) => {
    const bob = 'M18.2 33 A12.6 12.6 0 1 1 43.4 33 A12.6 12.6 0 1 1 18.2 33 Z';
    return [
      k.moves([
        k.part('M20.1 17.8 L29.4 33.9 L32.3 32.2 L23.1 16.1 Z', INK.umber, 1.1),
        k.fine(k.line('M22.7 18 L25.9 23.3 M22.6 19.9 L25.9 25.4', 0.4, INK.lacquer, 0.7)),
        k.glint('M22.9 17.4 L25.9 22.6', 0.6),
        k.part('M36.3 43.7 L38.9 48.2 L40 47.6 L37.4 43.1 Z', INK.brass, 0.7),
        k.part('M35.6 45.5 L36.8 47.6 L40.5 45.5 L39.3 43.4 Z', INK.brass, 0.9),
        k.part('M19.1 34.1 A12.6 12.6 0 1 1 44.3 34.1 A12.6 12.6 0 1 1 19.1 34.1 Z', INK.brass),
        k.shade('M19.1 34.1 A12.6 12.6 0 1 1 44.3 34.1 A12.6 12.6 0 1 1 19.1 34.1 Z', 45, 0.9, 0.7),
        k.part(bob, INK.brass),
        k.shade('M40.5 24.9 A12.6 12.6 0 0 1 21.2 41.1 A16.4 16.4 0 0 0 40.5 24.9 Z', 60, 1.3, 0.55),
        k.line('M21 33 A9.8 9.8 0 1 1 40.6 33 A9.8 9.8 0 1 1 21 33 Z', 0.6, INK.lacquer, 0.6),
        k.fine(k.line('M22 33 A8.8 8.8 0 1 1 39.6 33 A8.8 8.8 0 1 1 22 33 Z', 0.4, INK.lacquer, 0.45)),
        k.glint('M20.2 29.6 A11.2 11.2 0 0 1 27.4 22.4', 1.4),
        k.fine(k.glint('M23.9 29.8 A7.7 7.7 0 0 1 27 26.3', 0.7)),
        k.part('M17.9 15.2 L19.6 18.1 L23.6 15.8 L21.9 12.9 Z', INK.brass, 0.9),
        k.line('M18.8 16.7 L22.7 14.4', 0.4, INK.lacquer, 0.7),
        k.part('M16.9 11.2 L18.9 14.6 L20.9 13.4 L18.9 10 Z', INK.lacquer, 0.8),
        k.glint('M17.6 11.3 L19.1 13.9', 0.5),
        // The little one, swinging the other way.
        k.odd([
          k.line('M38.5 47.9 A0.9 0.9 0 1 1 40.3 47.9 A0.9 0.9 0 1 1 38.5 47.9 Z', 0.5),
          k.part('M38.5 48.4 L36 52.3 L36.8 52.9 L39.4 48.9 Z', INK.brass, 0.5),
          k.part('M32 54.9 A2.9 2.9 0 1 1 37.8 54.9 A2.9 2.9 0 1 1 32 54.9 Z', INK.brass, 0.8),
          k.shade('M37.4 53.6 A2.9 2.9 0 0 1 33.2 57.1 A3.6 3.6 0 0 0 37.4 53.6 Z', 60, 0.8, 0.6),
          k.glint('M32.9 54.3 A2 2 0 0 1 34.3 52.9', 0.6),
        ].join('')),
      ].join(''), 15.6, 6.6),
      k.part('M15.4 12 L12.5 7 A2.9 2.9 0 0 1 17.5 4.1 L20.4 9.1 Z', INK.brass, 1.1),
      k.pin(15.6, 6.6),
    ].join('');
  },

  // Pocket Watch. A gilt open-face watch from a clockmaker's bench, leaning forward. It has been
  // put on a lead, collar and all, since it took to running off whenever the purse was light.
  'pocket-watch': (k) => {
    const caseD = 'M8.5 40 A16.1 16.1 0 1 1 40.7 40 A16.1 16.1 0 1 1 8.5 40 Z';
    return [
      k.part('M12 16.1 A6.9 6 -13 1 1 25.4 13 A6.9 6 -13 1 1 12 16.1 Z M13.9 15.7 A5 4.2 -13 1 0 23.6 13.4 A5 4.2 -13 1 0 13.9 15.7 Z', INK.brass, 1),
      k.glint('M13 13.6 C14.2 11.2 16.6 10 19 9.8', 0.7),
      k.part('M17.1 21.5 L16.6 19.1 C16.3 17.8 17.4 17 19.2 16.6 C21 16.2 22.4 16.4 22.7 17.7 L23.2 20.1 Z', INK.brass, 1),
      k.fine(k.line('M17.8 17.6 L18.6 21 M19.2 16.8 L20.1 20.6 M20.9 16.8 L21.7 20.3', 0.4, INK.lacquer, 0.7)),
      k.part('M18.8 25.2 L17.9 21.2 L22.4 20.1 L23.3 24.2 Z', INK.brass, 1),
      k.part(caseD, INK.brass),
      k.shade('M38.6 31.9 A16.1 16.1 0 0 1 10.6 48.1 A20.2 20.2 0 0 0 38.6 31.9 Z', 45, 1.2, 0.6),
      k.inlay('M11 40 A13.6 13.6 0 1 1 38.2 40 A13.6 13.6 0 1 1 11 40 Z', INK.bone, 0.8),
      k.line('M12.7 40 A11.9 11.9 0 1 1 36.5 40 A11.9 11.9 0 1 1 12.7 40 Z', 0.4, INK.lacquer, 0.6),
      k.line('M28.1 28.6 L28.4 27.5 M33.3 31.9 L34.2 31.1 M36 43.5 L37.1 43.8 M32.7 48.7 L33.5 49.6 M21.1 51.4 L20.8 52.5 M15.9 48.1 L15 48.9 M13.2 36.5 L12.1 36.2 M16.5 31.3 L15.7 30.4', 0.6),
      k.line('M22.2 29.7 L21.7 27.2 M34.9 37.6 L37.4 37.1 M14.3 42.4 L11.8 42.9 M26.9 50.3 L27.4 52.8', 1),
      k.fine(k.line('M22.8 46.2 A3.2 3.2 0 1 1 29.3 46.2 A3.2 3.2 0 1 1 22.8 46.2 Z M26 46.2 L25.7 48.8', 0.4)),
      ENGRAVED ? '<g class="watch-hands">' : '',
      k.line('M24.6 40 L17.3 37.5 M24.6 40 L32.4 32.2', 0.9),
      k.inlay('M17.5 38 A1.2 1.2 0 1 1 19.9 38 A1.2 1.2 0 1 1 17.5 38 Z M29.9 33.6 A1 1 0 1 1 31.9 33.6 A1 1 0 1 1 29.9 33.6 Z', INK.bone, 0.6),
      ENGRAVED ? '</g>' : '',
      `<circle cx="24.6" cy="40" r="1.1" fill="${INK.lacquer}"/>`,
      k.glint('M10.1 36.1 A15 15 0 0 1 18.3 26.4', 1.3),
      // The collar and lead.
      k.odd([
        k.part('M25.2 23.1 C33.4 21.9 42.6 18.6 50.8 13.7 L49.6 11.5 C41.6 16.2 32.8 19.4 24.8 20.5 Z', INK.oxblood, 1),
        k.part('M49.2 12.1 A5.4 3.5 -32 1 1 58.4 6.3 A5.4 3.5 -32 1 1 49.2 12.1 Z M50.9 11 A3.4 1.5 -32 1 0 56.7 7.4 A3.4 1.5 -32 1 0 50.9 11 Z', INK.oxblood, 1),
        k.fine(k.line('M30.3 20.8 L32 20.3 M36.7 18.9 L38.4 18.2 M43.1 16.3 L44.7 15.5', 0.4, INK.bone, 0.8)),
        k.line('M49.4 13.4 L51 12.2 M48.4 12 L49.8 10.8', 0.4, INK.bone, 0.85),
        k.glint('M33 19.6 C39 18 44 15.8 48.6 12.8', 0.5),
        k.part('M16.9 22.3 C16.7 21.4 23.6 19.8 23.8 20.7 L24.3 23.1 C24.5 23.9 17.6 25.5 17.4 24.7 Z', INK.oxblood, 0.9),
        k.inlay('M18.7 21 L21.6 20.3 L22.5 24.4 L19.6 25 Z', INK.brass, 0.6),
        k.line('M19.6 21.5 L21 21.2 L21.6 23.8 L20.2 24.2 Z M20.3 21.5 L20.9 23.9', 0.4),
        k.line('M23.7 20.7 C25.6 20.2 26.1 22.5 24.2 22.9', 0.8, INK.brass),
      ].join('')),
      k.pin(17.7, 9.9),
    ].join('');
  },

  // Sundial. A bronze dial from a cloister garden, green where the rain stands, its morning cuts
  // still bright. Somebody has put a straw boater on the gnomon, to keep the sun off it.
  sundial: (k) => {
    const plate = 'M6.5 43 A25.5 10.5 0 0 1 57.5 43 V46.2 A25.5 10.5 0 0 1 6.5 46.2 Z';
    const face = 'M6.5 43 A25.5 10.5 0 1 1 57.5 43 A25.5 10.5 0 1 1 6.5 43 Z';
    const gnomon = 'M19.5 43 L45 19.5 C46 18.8 47.4 19.4 47.2 20.8 C46.8 24.2 44.6 26 44.8 29.2 C45 32.6 47.6 34 47.2 37.6 L46.8 43 Z';
    return [
      k.part(plate, INK.brass),
      k.shade('M6.5 43 A25.5 10.5 0 0 0 57.5 43 V46.2 A25.5 10.5 0 0 1 6.5 46.2 Z', 90, 1.2, 0.6),
      k.inlay(face, INK.brass, 0.8),
      k.tone('M12 39.4 C16 36.6 22.6 35 27.4 35.8 C24.6 38 17.6 40 12 39.4 Z M30 51.6 C36 52 43.6 50.6 48.4 48.2 C46.4 50.8 38.4 53 30 51.6 Z', INK.verdigris, 0.55),
      k.line('M10.4 43 A21.6 8.7 0 1 1 53.6 43 A21.6 8.7 0 1 1 10.4 43 Z M13.4 43 A18.6 7.4 0 1 1 50.6 43 A18.6 7.4 0 1 1 13.4 43 Z', 0.5, INK.lacquer, 0.6),
      k.fine(k.line('M19.5 43 L19.5 37.5 M19.5 43 L25.5 36.1 M19.5 43 L33.2 35.6 M19.5 43 L40.6 36.4 M19.5 43 L46.2 38.2 M19.5 43 L49.5 40.5 M19.5 43 L49.5 45.5 M19.5 43 L46.2 47.8 M19.5 43 L40.6 49.6 M19.5 43 L33.2 50.4 M19.5 43 L25.5 49.9 M19.5 43 L19.5 48.5', 0.35, INK.lacquer, 0.55)),
      k.line('M49.5 45.5 L52.5 45.7 M46.2 47.8 L49.1 48.3 M40.6 49.6 L43.3 50.4 M33.2 50.4 L35.5 51.6 M25.5 49.9 L26.8 51.4 M19.5 48.5 L19.5 50.1', 0.7, INK.lacquer, 0.85),
      // The morning cuts, catching the light.
      k.line('M19.5 37.5 L19.5 35.9 M25.5 36.1 L26.8 34.6 M33.2 35.6 L35.5 34.4 M40.6 36.4 L43.3 35.6 M46.2 38.2 L49.1 37.7 M49.5 40.5 L52.5 40.3', 0.8, INK.gilt),
      k.glint('M9 40.4 C11.6 37.6 17 35.2 23 33.8', 1),
      k.part(gnomon, INK.brass, 1.1),
      k.shade('M44.8 22 C46 27 45.2 31 46.2 33.6 C47.4 35.4 47 39 46.8 43 L40 43 Z', 90, 1.1, 0.5),
      k.tone('M22 43 L30 35.6 C32 38.6 36 40.4 40.4 41 L41 43 Z', INK.verdigris, 0.5),
      k.glint('M21.2 41.6 L44.6 20.2', 0.8),
      // The hat.
      k.odd([
        k.part('M37.2 20 A7.8 2.4 -13 1 1 52.4 16.4 A7.8 2.4 -13 1 1 37.2 20 Z', INK.vellum, 0.9),
        k.part('M40.2 18.8 L39.3 13.9 A4.4 1.3 -13 0 1 47.9 11.9 L49.2 16.8 A4.6 1.4 -13 0 1 40.2 18.8 Z', INK.vellum, 0.9),
        k.inlay('M39.3 13.9 A4.4 1.3 -13 1 1 47.9 11.9 A4.4 1.3 -13 1 1 39.3 13.9 Z', INK.vellum, 0.7),
        k.inlay('M40.2 18.8 L39.9 17.2 A4.6 1.4 -13 0 0 48.8 15.1 L49.2 16.8 A4.6 1.4 -13 0 1 40.2 18.8 Z', INK.oxblood, 0.6),
        k.fine(k.line('M40.6 16.1 L40.3 14.3 M42.7 15.8 L42.2 13.8 M44.9 15.3 L44.5 13.2 M47 14.6 L46.5 12.9 M38.4 20 A6.6 1.6 -13 0 0 51.3 17', 0.35, INK.umber, 0.7)),
        k.shade('M46 12.6 L49.2 16.8 L52.4 16.4 L47.6 18.6 Z', 80, 1, 0.45),
        k.glint('M40.6 17.8 L40 14.6 M37.7 19.3 A7.4 2 -13 0 1 41.4 16.9', 0.6),
      ].join('')),
      k.pin(12.4, 42.6),
    ].join('');
  },

  // Timekeeper. A one-handed brass lantern clock that marks the centuries. It has stood in one
  // place for so long that an oak has taken root in the urn of one of its finials.
  timekeeper: (k) => {
    const pillar = (x: number) => `M${x} 23.4 H${x + 3.6} V50.6 H${x} Z`;
    const foot = (x: number) => `M${x} 53 A1.8 4.2 0 0 0 ${x + 3.6} 53 Z`;
    const twig = 'M48 18.6 C48 15.6 49 13 51 11 C52 10 53 9.4 54.3 8.6 M49.5 13.4 C48.9 12 48.5 10.6 48.4 8.8 M51 11 C52 11.4 52.8 12.2 52.8 13.2';
    return [
      k.part('M23.4 16 C23.4 10.4 27.2 7 32 7 C36.8 7 40.6 10.4 40.6 16 Z', INK.gilt, 1),
      k.shade('M33.4 7.4 C38.4 8.2 40.6 11.6 40.6 16 H34.6 Z', 70, 1, 0.6),
      k.part('M18.4 17.8 C19 11 25 5.6 32 5.6 C39 5.6 45 11 45.6 17.8 L44 17.8 C43.4 12 38 7.4 32 7.4 C26 7.4 20.6 12 20 17.8 Z', INK.brass, 0.9),
      k.part('M30.4 5.8 C30.2 3.6 33.8 3.6 33.6 5.8 Z', INK.brass, 0.8),
      k.part('M19 21 C19 18.4 21.4 17.4 23.2 18.6 C24.4 15.8 27.4 14.6 29.8 16 C30.4 14 33.6 14 34.2 16 C36.6 14.6 39.6 15.8 40.8 18.6 C42.6 17.4 45 18.4 45 21 Z', INK.brass, 1),
      k.line('M26.4 18 L26.9 17.6 M37.1 17.6 L37.6 18 M31.5 17.3 H32.5 M22 19.6 H22.2 M41.8 19.6 H42', 1.3),
      k.part('M14.4 21 C14 19.2 14.8 17.8 16 17.8 C17.2 17.8 18 19.2 17.6 21 Z M14.8 16.4 A1.2 1.2 0 1 1 17.2 16.4 A1.2 1.2 0 1 1 14.8 16.4 Z', INK.gilt, 0.9),
      k.part('M13 21 H51 V23.4 H13 Z M13 50.6 H51 V53 H13 Z', INK.brass, 1),
      k.part('M17.6 23.4 H46.4 V50.6 H17.6 Z', INK.brass),
      k.part(pillar(14.2) + pillar(46.2), INK.brass, 1),
      k.shade(pillar(46.2), 0, 1, 0.7),
      k.shade('M17.6 23.4 H46.4 V50.6 H17.6 V47 C24 50 40 50 44.6 42 C46 34 41 26 33 25 Z', 60, 1.3, 0.35),
      k.shade('M13 50.6 H51 V53 H13 Z', 90, 1.1, 0.55),
      k.part(foot(14.4) + foot(46), INK.brass, 0.9),
      k.inlay('M20.4 37.5 A11.6 11.6 0 1 1 43.6 37.5 A11.6 11.6 0 1 1 20.4 37.5 Z M23.8 37.5 A8.2 8.2 0 1 0 40.2 37.5 A8.2 8.2 0 1 0 23.8 37.5 Z', INK.bone, 0.7),
      k.shade('M23.8 37.5 A8.2 8.2 0 1 1 40.2 37.5 A8.2 8.2 0 1 1 23.8 37.5 Z', 45, 1.6, 0.3),
      `<circle cx="32" cy="37.5" r="9.9" pathLength="120" fill="none" stroke="${INK.lacquer}" stroke-width="2.1" stroke-dasharray="1.6 8.4" stroke-dashoffset="0.8"/>`,
      k.glint('M14.9 25 V49 M19 22.2 H40', 0.6),
      k.glint('M21.8 34 A10.4 10.4 0 0 1 28.4 27.6', 0.9),
      k.moves(k.inlay('M28.5 38.2 L29.6 40.2 L37 35.3 L39.2 35.6 L41.7 31.9 L37.2 32.2 L36.4 34.3 Z', INK.lacquer, 0.5), 32, 37.5),
      `<circle cx="32" cy="37.5" r="1.2" fill="${INK.brass}" stroke="${INK.lacquer}" stroke-width="0.5"/>`,
      // The oak, growing out of the finial's urn.
      k.odd([
        k.part('M46.4 21 C46 19.6 46.6 18.4 48 18.4 C49.4 18.4 50 19.6 49.6 21 Z', INK.gilt, 0.9),
        k.line(twig, 1.7),
        k.line(twig, 0.8, INK.umber),
        k.inlay('M54.3 8.3 Q57.9 9.7 56.6 7.4 Q59.8 8.6 57.7 5.8 Q59.5 5.8 58 3.4 Q55.3 2.7 55.8 4.4 Q52.5 3.2 54.5 5.9 Q52 5.3 54.3 8.3 Z', INK.verdigris, 0.6),
        k.inlay('M48.4 8.6 Q51.7 6.6 49.1 6.2 Q51.9 4.4 48.4 4.3 Q49.6 2.9 46.8 2.6 Q44.5 4.3 46.2 4.9 Q43.2 6.7 46.6 6.9 Q44.5 8.5 48.4 8.6 Z', INK.verdigris, 0.6),
        k.line('M54.3 8.3 L57.4 4.2 M48.4 8.6 L47.1 3.6', 0.4, INK.lacquer, 0.8),
        k.inlay('M51.6 14 C51.6 16 52.2 17.2 52.8 17.2 C53.4 17.2 54 16 54 14 Z', INK.brass, 0.6),
        k.inlay('M51.3 14.2 C51.3 13.2 52 12.8 52.8 12.8 C53.6 12.8 54.3 13.2 54.3 14.2 Z', INK.umber, 0.6),
      ].join('')),
      k.pin(21.6, 27),
    ].join('');
  },

  // Borrowed Time. A twin-bell alarm clock in blue enamel, with one of its bells gone. Where the
  // bell should be, a bill has been left on the post; tomorrow's, by the look of it.
  'borrowed-time': (k) => {
    const bezel = 'M16.4 35.6 A15.2 15.2 0 1 1 46.8 35.6 A15.2 15.2 0 1 1 16.4 35.6 Z';
    return [
      k.part('M23.6 47.3 L25.6 48.7 L20.4 55.9 L18.4 54.5 Z M43.4 47.3 L41.4 48.7 L46.6 55.9 L48.6 54.5 Z', INK.brass, 1),
      k.part('M17 55.6 A2 2 0 1 1 21 55.6 A2 2 0 1 1 17 55.6 Z M46 55.6 A2 2 0 1 1 50 55.6 A2 2 0 1 1 46 55.6 Z', INK.brass, 0.9),
      k.part('M41.7 23.3 L43.9 18.3 L45.3 18.9 L43.1 23.9 Z M22.9 23.9 L18.5 13.1 L19.9 12.5 L24.3 23.3 Z M31.9 21.4 V13.8 H33.3 V21.4 Z', INK.brass, 0.8),
      k.part('M30.7 12.4 A1.9 1.9 0 1 1 34.5 12.4 A1.9 1.9 0 1 1 30.7 12.4 Z', INK.brass, 0.9),
      k.part('M39.1 14.3 A7 7.4 38 0 1 50.1 22.9 Z', INK.brass, 1.1),
      k.shade('M49.2 12.8 A7 7.4 38 0 1 50.1 22.9 L46 19.8 C48.4 18.4 49.6 15.6 49.2 12.8 Z', -52, 1, 0.6),
      k.part('M38.8 13.7 L50.8 23 L49.9 24.2 L37.9 14.8 Z', INK.brass, 0.8),
      k.glint('M40.6 13.2 C42 11.2 44.6 10.4 47 10.8', 0.9),
      `<circle cx="49.3" cy="12.6" r="1" fill="${INK.brass}" stroke="${INK.lacquer}" stroke-width="0.6"/>`,
      k.part('M19 35.6 A15 15 0 1 1 49 35.6 A15 15 0 1 1 19 35.6 Z', INK.lapis),
      k.shade('M41.4 22.4 A15 15 0 0 1 41.4 48.8 A14 14 0 0 0 41.4 22.4 Z', 90, 1, 0.6),
      k.part(bezel, INK.lapis),
      k.shade('M44.6 27.6 A15.2 15.2 0 0 1 22 47.4 A17 17 0 0 0 44.6 27.6 Z', 45, 1.3, 0.5),
      k.inlay('M18.4 35.6 A13.2 13.2 0 1 1 44.8 35.6 A13.2 13.2 0 1 1 18.4 35.6 Z', INK.brass, 0.6),
      k.inlay('M19 35.6 A12.6 12.6 0 1 1 44.2 35.6 A12.6 12.6 0 1 1 19 35.6 Z', INK.bone, 0.6),
      k.line('M31.6 25 V26.6 M31.6 44.6 V46.2 M21 35.6 H22.6 M40.6 35.6 H42.2', 1),
      k.line('M36.9 26.4 L36.3 27.5 M40.8 30.3 L39.7 30.9 M40.8 40.9 L39.7 40.3 M36.9 44.8 L36.3 43.7 M26.3 44.8 L26.9 43.7 M22.4 40.9 L23.5 40.3 M22.4 30.3 L23.5 30.9 M26.3 26.4 L26.9 27.5', 0.6),
      k.line('M31.6 35.6 L35.5 41.8', 0.6, INK.gilt),
      k.line('M31.6 35.6 L26.1 32.4 M31.6 35.6 L38.8 29.4', 1),
      `<circle cx="31.6" cy="35.6" r="1.1" fill="${INK.brass}" stroke="${INK.lacquer}" stroke-width="0.5"/>`,
      k.glint('M18.6 30 A14 14 0 0 1 27 21.8', 1.2),
      // The bill, left where the bell was.
      k.odd([
        k.part('M9.6 16.4 L21.6 14 L23.8 25.8 L11.8 28.2 Z', INK.vellum, 1),
        k.shade('M21.6 14 L23.8 25.8 L19.6 26.6 Z', 80, 1.2, 0.35),
        k.line('M11.6 19.4 L20.2 17.6 M12 21.6 L19.4 20.1 M12.6 24.2 L18.4 23', 0.4, INK.lacquer, 0.6),
        k.line('M17.8 25.6 L22.4 24.6 M17.9 26.3 L22.5 25.3', 0.45, INK.oxblood, 0.9),
        k.part('M19.6 15.6 L18.5 13.1 L19.9 12.5 L20.9 15 Z', INK.brass, 0.7),
        `<circle cx="19.1" cy="12.6" r="1.1" fill="${INK.brass}" stroke="${INK.lacquer}" stroke-width="0.6"/>`,
        k.line('M19.4 15.4 C19.8 16 20.6 16 20.9 15.4', 0.4),
      ].join('')),
      k.pin(19.4, 41.6),
    ].join('');
  },

  // Yardstick. Boxwood, brass-capped, worn pale where it is held. Its inches get shorter toward
  // one end, which is the end he measures from.
  yardstick: (k) => {
    const face = 'M6.7 46.9 L52.9 12.5 L58.3 19.9 L12.1 54.3 Z';
    return [
      k.part('M12.1 54.3 L58.3 19.9 L59 21.9 L13.9 55.5 Z', INK.umber, 1),
      k.part(face, k.finish(INK.vellum, 'wood')),
      k.shade('M11.3 53.2 L57.5 18.8 L58.3 19.9 L12.1 54.3 Z', 0, 0.8, 0.35),
      k.fine(k.line('M15.9 47.5 L34.5 34.1 M28.8 39.9 L51.9 22.2 M17.2 44.3 L29.3 35.5 M36.2 31.4 L47.6 23.3', 0.35, INK.umber, 0.55)),
      k.glint('M11.3 44.2 L48.9 16.2', 0.9),
      k.tone('M15.4 41.4 C18 38.6 22 36 24.4 36.6 C27.4 38.6 28 41.6 26.6 42.8 C24 45.2 20.4 47.8 18.4 47.4 C15.6 45.6 14.6 43 15.4 41.4 Z', INK.bone, 0.35),
      // The inches, shrinking.
      k.odd([
        k.line('M11.1 43.6 L13.5 46.8 M18.3 38.2 L20 40.5 M24.2 33.8 L25.9 36.1 M29 30.3 L31.4 33.5 M33 27.3 L34.7 29.6 M36.2 24.9 L37.9 27.1 M38.9 22.9 L41.3 26.1 M41.1 21.3 L42.7 23.5 M42.9 20 L44.5 22.2 M44.3 18.9 L46.7 22.1 M45.5 18 L47.2 20.2 M46.5 17.2 L48.2 19.5 M47.3 16.6 L49.7 19.8 M48 16.1 L49.7 18.4 M48.5 15.7 L50.2 18', 0.6),
        k.line('M14.7 40.9 L15.7 42.2 M12.9 42.2 L13.5 43 M16.5 39.6 L17.1 40.4 M21.3 36 L22.2 37.3 M19.8 37.1 L20.4 37.9 M22.7 34.9 L23.3 35.7 M26.6 32 L27.6 33.3 M25.4 32.9 L26 33.7 M27.8 31.2 L28.4 32 M31 28.8 L32 30.1 M34.6 26.1 L35.6 27.4 M37.6 23.9 L38.5 25.2 M40 22.1 L40.9 23.4', 0.45),
      ].join('')),
      k.part('M5.9 46.9 L10.1 43.8 L17.2 53.4 L13.6 56.1 L11.7 54.6 Z', INK.brass, 1),
      k.part('M48.9 14.9 L53.1 11.8 L58.8 19.5 L59.6 21.8 L56 24.5 Z', INK.brass, 1),
      k.line('M11.7 54.6 L15.8 51.5 M54.7 22.6 L58.8 19.5', 0.5, INK.lacquer, 0.7),
      k.glint('M7 47 L9.9 44.9 M50 15 L52.9 12.9', 0.7),
      `<circle cx="11.5" cy="49.8" r="1.2" fill="${INK.lacquer}"/>`,
      k.pin(11.5, 49.6),
    ].join('');
  },

  // Counterweight. A brass knob weight from an alchemist's balance, a full pound of it. A feather
  // was left lying on it overnight, and in the morning that side had given way.
  counterweight: (k) => {
    const crushed = 'M34 18.6 C38.7 24.1 45 29 47.5 36 C42.7 37.6 37.9 28.9 34 27.4 Z';
    return [
      k.part('M16.5 23 V51.6 A15.5 4.4 0 0 0 47.5 51.6 V48.4 L50.2 46.4 L47.2 44.2 L50 42 L47.2 39.8 L49.2 37.8 L47.5 36 C45 29 38.7 24.1 34 18.6 A15.5 4.4 0 0 0 16.5 23 Z', INK.brass),
      k.shade('M38.5 30 L47.5 36 V51.6 A15.5 4.4 0 0 1 38.5 55.6 Z', 90, 1.1, 0.5),
      k.line('M16.5 27.4 A15.5 4.4 0 0 0 37 31.6 M16.5 47.4 A15.5 4.4 0 0 0 40 51.2', 0.55, INK.lacquer, 0.7),
      k.glint('M18.2 27 V50', 1.1),
      k.inlay('M16.5 23 A15.5 4.4 0 0 1 34 18.6 V27.4 A15.5 4.4 0 0 1 16.5 23 Z', INK.brass, 0.8),
      k.inlay(crushed, INK.brass, 0.8),
      k.shade(crushed, 50, 1, 0.55),
      k.glint('M19 22.6 C21.6 21 25.6 20.6 29.6 20.8', 0.7),
      k.part('M29 23.6 L29.9 18.8 L34.8 19.7 L34 24.4 Z', INK.brass, 0.9),
      k.part('M28.4 19.2 L28.7 17.6 L36.3 19 L36.1 20.5 Z', INK.brass, 0.9),
      k.part('M28.8 14.1 A4.4 4.4 0 1 1 37.6 14.1 A4.4 4.4 0 1 1 28.8 14.1 Z', INK.brass, 1),
      k.shade('M36.1 10.8 A4.4 4.4 0 0 1 30.4 17.5 A5.6 5.6 0 0 0 36.1 10.8 Z', 60, 0.9, 0.55),
      k.glint('M30.2 13 A3.2 3.2 0 0 1 32.1 11.1', 0.8),
      // The feather, and the side it has pressed in.
      k.odd([
        k.shade('M49.2 37.8 C46 40.2 42 41.4 38.4 41.6 L38.6 43.6 C41.8 43.4 45 42 47.2 39.8 Z M50 42 C46.8 44.4 42.6 45.6 38.6 45.8 L38.8 48 C41.8 47.8 45 46.4 47.2 44.2 Z M50.2 46.4 C47 48.8 42.8 50 38.8 50.2 L39 52.4 C42 52.2 45.2 51 47.5 48.4 Z', -15, 0.7, 0.7),
        k.line('M47.2 39.8 C45 42 41.8 43.4 38.6 43.6 M47.2 44.2 C45 46.4 41.8 47.8 38.8 48', 0.5, INK.lacquer, 0.8),
        k.glint('M49 37.4 C46 39.6 42.2 40.8 38.8 41 M49.8 41.6 C46.8 43.8 42.8 45 39 45.2 M50 46 C47 48.2 43 49.4 39.2 49.6', 0.5),
        k.part('M38.8 24.4 L42.6 24.4 L47.2 26.7 L51 29.9 L52.9 33 L53.1 35.7 L50.2 35.4 L45.9 33.2 L41.3 29.3 L39.1 26.3 Z', INK.bone, 0.7),
        k.line('M41.5 26.6 L45.3 26 M41.5 26.6 L42 29.5 M43.9 28.4 L47.7 27.8 M43.9 28.4 L44.4 31.4 M46.3 30.3 L50 29.7 M46.3 30.3 L46.8 33.2 M48.6 32.1 L52.4 31.5 M48.6 32.1 L49.1 35.1', 0.3, INK.umber, 0.7),
        k.line('M35.9 22.3 L52.8 35.4', 0.6, INK.vellum),
        k.line('M38.7 24.9 L36.9 25.5 M39.5 24.5 L40 22.6', 0.4, INK.bone),
      ].join('')),
      k.pin(23, 38),
    ].join('');
  },

  // Compass Needle. A magnetized needle on a silk thread, blued at its north end, where it has been
  // given a small ivory hand. The hand does not point north. It turns back to point to where you were.
  needle: (k) => {
    const hand = 'M13.4 41.4 Q16.8 40.6 20.6 41.4 L27.6 41.6 Q29.2 41.8 29.2 43 Q29.2 44.2 27.6 44.4 L22 44.6 Q23 45.4 22.8 46.4 Q22.4 47.2 21.6 47.2 Q22.6 48 22.2 49 Q21.8 49.8 21 49.6 Q21.2 50.6 20.4 51 Q19.4 51.4 17.8 51 Q14.6 50.4 13.4 48.4 Z';
    return [
      k.line('M36 8.6 V30', 1.6),
      k.line('M36 8.6 V30', 0.8, INK.bone),
      k.moves([
        k.part('M15 36 L36 30.6 L36 41.4 Z', INK.lapis, 1.2),
        k.tone('M15 36 L36 30.6 L36 36 Z', INK.bone, 0.35),
        k.tone('M15 36 L36 36 L36 41.4 Z', INK.lacquer, 0.3),
        k.part('M36 30.6 L59 36 L36 41.4 Z', INK.bone, 1.2),
        k.tone('M36 36 L59 36 L36 41.4 Z', INK.vellum, 0.9),
        k.line('M16 36 L58 36', 0.5, INK.lacquer, 0.5),
        k.glint('M18 34.4 L33.8 30.4 M38.6 31.4 L55.4 35.2', 0.8),
        k.part('M33 36 A3 3 0 1 1 39 36 A3 3 0 1 1 33 36 Z', INK.brass, 1),
        `<circle cx="36" cy="36" r="1.1" fill="${INK.lacquer}"/>`,
        k.glint('M34 35 A2.1 2.1 0 0 1 35.2 33.8', 0.6),
        k.part('M34.7 30.4 A1.3 1.3 0 1 1 37.3 30.4 A1.3 1.3 0 1 1 34.7 30.4 Z', INK.brass, 0.8),
        // The hand, turned back on itself.
        k.odd([
          k.part('M17.6 33.2 Q10 33.2 9.6 40.8 Q9.4 46.8 13.6 48.8 L14.4 41.4 Q12.8 40.8 12.9 39.4 Q13.2 37.8 17.6 38.6 Z', INK.vellum, 1),
          k.line('M9.8 43.2 Q11.8 43.8 14 43.2 M10.4 45.4 Q12 46.2 13.8 45.6', 0.45, INK.lacquer, 0.8),
          k.glint('M15.4 34.4 Q11 35 10.6 39.6', 0.6),
          k.part(hand, INK.bone, 1),
          k.line('M22 44.6 Q19.6 44.8 18.6 45.6 M21.6 47.2 L18.6 47.4 M21 49.6 L18.2 49.4', 0.4, INK.lacquer, 0.8),
          k.glint('M15.2 42.4 Q18.4 41.6 21.4 42.4', 0.6),
        ].join('')),
      ].join(''), 36, 30.4),
      k.line('M34.8 8.2 C34.8 6.4 37.2 6.4 37.2 8.2 C37.2 9.2 36 9.6 36 9.6', 0.7, INK.bone),
      k.pin(36, 7.4),
    ].join('');
  },

  // The Compasses. Brass dividers with a pencil in one leg, open on the first figure every student
  // is set. The steel point has been stuck in an apple for safekeeping, as students will.
  'first-principles': (k) => {
    return [
      k.part('M14.1 44.8 L12.2 50.5 L15.9 45.7 Z', INK.umber, 0.8),
      k.part('M28.5 13.6 L13.6 44.9 L16 46.3 L33.6 16.3 Z', INK.brass, 1.1),
      k.shade('M29.9 17.8 L15.1 45.7 L16 46.3 L32.1 18.9 Z', 90, 0.8, 0.6),
      k.glint('M27.2 18.6 L16.4 40.8', 0.7),
      k.moves([
        k.part('M30.1 16.2 L43 43.3 L46.2 41.9 L35.5 13.9 Z', INK.brass, 1.1),
        k.shade('M34.2 17.7 L44.9 42.5 L46.2 41.9 L36.5 16.7 Z', 0, 0.8, 0.6),
        k.glint('M33.2 20.3 L41.7 38.4', 0.7),
        k.part('M45.4 48.3 L46.9 51.2 L49.3 53.6 L49.3 50.2 L48.2 47.2 Z', INK.vellum, 0.8),
        k.inlay('M48.1 52.2 L49.3 53.6 L49.2 51.7 Z', INK.lacquer, 0.4),
        k.part('M41.9 42.9 L44.9 48.6 L48.7 46.9 L46.7 40.8 Z', INK.brass, 1),
        k.line('M47.7 43.2 L42.9 45.3', 0.5),
      ].join(''), 32, 13.2),
      k.part('M30.6 9 V5.6 C30.6 4.4 33.4 4.4 33.4 5.6 V9 Z', INK.gilt, 0.9),
      k.fine(k.line('M31.5 5.4 V8.8 M32.5 5.4 V8.8', 0.35, INK.lacquer, 0.6)),
      k.part('M26.6 13.2 A5.4 5.4 0 1 1 37.4 13.2 A5.4 5.4 0 1 1 26.6 13.2 Z', INK.brass, 1.1),
      k.shade('M36.3 9.8 A5.4 5.4 0 0 1 28.4 17.6 A6.4 6.4 0 0 0 36.3 9.8 Z', 50, 0.9, 0.55),
      k.glint('M27.8 11.4 C28.4 9.6 30 8.4 32 8.2', 0.8),
      // The apple on the point.
      k.odd([
        k.part('M8.6 50.6 C8.6 46.8 11.2 44.8 13.8 45.8 C14.2 46 14.8 46 15.2 45.8 C17.8 44.8 20.4 46.8 20.4 50.6 C20.4 54.6 17.8 57.4 14.6 57.4 C11.4 57.4 8.6 54.6 8.6 50.6 Z', INK.oxblood, 1),
        k.shade('M20.4 50.6 C20.4 54.6 17.8 57.4 14.6 57.4 C17.4 55.2 18.6 51.8 17.8 47.6 C19.4 48 20.4 49.2 20.4 50.6 Z', 40, 1, 0.5),
        k.glint('M10.6 50 C10.6 48.4 11.4 47.4 12.6 47.2', 1.1),
        k.line('M13.8 46 C13.4 44.4 12.4 43.4 11.2 43', 0.8, INK.umber),
        k.inlay('M12.4 44.4 C11.2 41.8 7.8 41.4 6.4 42.4 C7.8 44.4 10.2 45.2 12.4 44.4 Z', INK.verdigris, 0.6),
        k.line('M11.8 43.9 C10.4 43 8.8 42.6 7.2 42.6', 0.3, INK.lacquer, 0.6),
      ].join('')),
      k.pin(32, 13.2),
    ].join('');
  },

  // The Lodestone. Lodestone armed in brass, with iron feet and a keeper, the way a gentleman kept
  // one in his study. Somebody's spectacles have drifted across the table to it and stuck.
  'the-lodestone': (k) => {
    const stone = 'M14.4 27 L19 18.4 L27.6 14.6 L37.6 14.8 L46 18.8 L50.2 27.6 L49.4 37.6 L45.6 44.8 L36.4 47.6 L24.2 47.2 L17.2 42.8 L13.8 34.6 Z';
    const lensA = 'M32 33 A5 5 0 1 1 42 33 A5 5 0 1 1 32 33 Z';
    const lensB = 'M41.4 37.6 A5 5 0 1 1 51.4 37.6 A5 5 0 1 1 41.4 37.6 Z';
    return [
      k.part('M28.4 8 A3.6 3.6 0 1 1 35.6 8 A3.6 3.6 0 1 1 28.4 8 Z M30.1 8 A1.9 1.9 0 1 0 33.9 8 A1.9 1.9 0 1 0 30.1 8 Z', INK.brass, 1),
      k.part(stone, INK.umber),
      k.tone('M19 18.4 L27.6 14.6 L37.6 14.8 L35.6 23 L24 26 Z', INK.bone, 0.3),
      k.tone('M14.4 27 L19 18.4 L24 26 L21.4 37 L13.8 34.6 Z', INK.bone, 0.14),
      k.shade('M37.6 14.8 L46 18.8 L50.2 27.6 L41.6 33.4 L35.6 23 Z', 60, 1.3, 0.5),
      k.shade('M50.2 27.6 L49.4 37.6 L45.6 44.8 L36.4 47.6 L30.4 38.6 L41.6 33.4 Z', 30, 0.9, 0.8),
      k.shade('M13.8 34.6 L21.4 37 L30.4 38.6 L36.4 47.6 L24.2 47.2 L17.2 42.8 Z', 120, 1.1, 0.65),
      k.line('M19 18.4 L24 26 L35.6 23 L37.6 14.8 M24 26 L21.4 37 L13.8 34.6 M35.6 23 L41.6 33.4 L50.2 27.6 M41.6 33.4 L30.4 38.6 L21.4 37 M30.4 38.6 L36.4 47.6', 0.6, INK.lacquer, 0.85),
      k.glint('M15.6 26.6 L19.4 19.6 L27.6 15.8 L36.6 16', 0.9),
      k.glint('M25 25.4 L34.8 22.8', 0.7),
      k.part('M27 15.4 C27 12.4 29.4 11.4 32 11.4 C34.6 11.4 37 12.4 37 15.4 L35 16.4 H29 Z', INK.brass, 1),
      k.glint('M28.6 13.6 C29.4 12.6 30.6 12.2 32 12.2', 0.6),
      k.part('M12.2 26.6 L15.2 25.4 L17.6 44.2 L14.6 45.2 Z', INK.brass, 1),
      k.part('M49.4 26.2 L52.4 27.4 L49 45.4 L46.2 44.4 Z', INK.brass, 1),
      k.shade('M49.4 26.2 L52.4 27.4 L49 45.4 L46.2 44.4 Z', 0, 1, 0.6),
      k.part('M18 44.4 H25.4 V50.4 H18 Z', INK.umber, 1),
      k.part('M38.6 44.4 H46 V50.4 H38.6 Z', INK.umber, 1),
      k.part('M14.6 50.4 H49.4 C50.4 50.4 50.8 51.2 50.8 52.4 C50.8 53.6 50.4 54.4 49.4 54.4 H14.6 C13.6 54.4 13.2 53.6 13.2 52.4 C13.2 51.2 13.6 50.4 14.6 50.4 Z', INK.umber, 1.1),
      k.shade('M13.2 52.4 H50.8 V54.4 H13.2 Z', 0, 1, 0.6),
      k.glint('M15 51.4 H34 M19 45.4 H24.4 M39.6 45.4 H45', 0.6),
      k.glint('M30.4 6 C31.2 5 32.6 4.8 33.6 5.4', 0.6),
      // The spectacles.
      k.odd([
        k.tone(lensA + lensB, INK.bone, 0.22),
        k.line(lensA + lensB, 1.9),
        k.line(lensA + lensB, 0.9, INK.bone),
        k.line('M41.8 32 C43.2 31.6 44.2 32.4 44.4 34', 1.7),
        k.line('M41.8 32 C43.2 31.6 44.2 32.4 44.4 34', 0.7, INK.bone),
        k.line('M51.3 36.6 L57.2 33.4 C58.2 32.8 58.8 33.6 58.2 34.6', 1.6),
        k.line('M51.3 36.6 L57.2 33.4 C58.2 32.8 58.8 33.6 58.2 34.6', 0.6, INK.bone),
        k.glint('M33.8 31 C34.4 29.6 35.6 29 36.8 29 M43.2 35.6 C43.8 34.2 45 33.6 46.2 33.6', 0.9),
      ].join('')),
      k.pin(32, 8),
    ].join('');
  },

  // The Crooked Rule. An ebony rule bound in gilt and bent at the middle the way an elbow bends.
  // Someone thrifty has stitched a suede patch over the bend, as one does on an elbow.
  'the-crooked-rule': (k) => {
    return [
      k.part('M8.1 7.4 L11.7 41.2 C12.4 48.2 14.6 50.4 21.5 51.3 L57.3 55.7 L58.3 47.1 L22.6 42.8 Q20.4 42.5 20.2 40.3 L16.7 6.5 Z', INK.umber),
      k.shade('M8.1 7.4 L12.2 46.2 L20.7 45.3 L16.7 6.5 Z', -96, 1.1, 0.65),
      k.shade('M57.3 55.7 L16.6 50.7 L17.6 42.2 L58.3 47.1 Z', 7, 1.1, 0.65),
      k.line('M20.2 43.3 L19.6 45.6 M19.9 43.1 L17.6 45.3 M19.7 42.7 L17.3 43.3', 0.45, INK.lacquer, 0.9),
      k.line('M12.6 40.6 L9.5 11.3 M22.2 50.4 L53.4 54.2', 0.6, INK.gilt, 0.9),
      k.line('M19.6 36.4 L16 36.8 M19.3 34 L17.9 34.2 M19.1 31.6 L16.6 31.9 M18.8 29.2 L17.4 29.4 M18.6 26.8 L15 27.2 M18.3 24.5 L16.8 24.6 M18.1 22.1 L15.6 22.3 M17.8 19.7 L16.3 19.8 M17.6 17.3 L14 17.7 M17.3 14.9 L15.8 15.1 M17.1 12.5 L14.6 12.8 M26.5 43.4 L26.1 47 M28.9 43.7 L28.7 45.2 M31.3 44 L31 46.5 M33.7 44.3 L33.5 45.8 M36.1 44.6 L35.6 48.2 M38.4 44.9 L38.3 46.4 M40.8 45.2 L40.5 47.7 M43.2 45.5 L43 47 M45.6 45.8 L45.1 49.4 M48 46.1 L47.8 47.6 M50.3 46.4 L50 48.9 M52.7 46.7 L52.5 48.2', 0.55, INK.gilt),
      k.part('M8.2 11.3 L7.7 7.1 L17 6.1 L17.4 10.3 Z', INK.gilt, 0.9),
      k.part('M53.5 55.6 L57.6 56.1 L58.8 46.8 L54.6 46.3 Z', INK.gilt, 0.9),
      k.glint('M9.6 12 L12.4 38.6', 0.8),
      k.glint('M23.5 43.7 L53.8 47.4', 0.6),
      `<circle cx="13.2" cy="14.5" r="1.3" fill="${INK.lacquer}"/>`,
      // The elbow patch.
      k.odd([
        k.part('M10.7 40.9 A8 5.2 45 1 1 22.1 52.3 A8 5.2 45 1 1 10.7 40.9 Z', INK.vellum, 1.1),
        k.shade('M10.7 40.9 A8 5.2 45 0 0 22.1 52.3 Z', 45, 1, 0.35),
        `<path d="M11.5 41.7 A6.9 4.1 45 1 1 21.3 51.5 A6.9 4.1 45 1 1 11.5 41.7 Z" fill="none" stroke="${INK.umber}" stroke-width="0.6" stroke-dasharray="1.1 0.8"/>`,
        k.fine(k.line('M14 44.6 L16.6 47.2 M13 46.4 L15.2 48.6 M15.8 43.6 L18.2 46 M17.2 47.8 L19.2 49.8', 0.3, INK.umber, 0.5)),
        k.glint('M12.8 40.9 C14 40.2 15.6 40.4 17 41.2', 0.7),
      ].join('')),
      k.pin(13.2, 14.3),
    ].join('');
  },
};
