/*
 * The three relics out of the old game, which the Shopkeeper gives up with his lamp: the Shopkeeper's Lamp, the
 * Running Mill and the Taken Men.
 */
import type { RelicId } from '../../game/types';
import { INK } from '../palette';
import type { RelicDraw } from './kit';

const { umber, vellum, bone, brass, gilt, oxblood, lapis, verdigris } = INK;
const oval = (x: number, y: number, a: number, b = a) =>
  `M${x - a} ${y}a${a} ${b} 0 1 0 ${2 * a} 0a${a} ${b} 0 1 0 ${-2 * a} 0Z`;

// A clay lamp of the plainest kind, pinched at the lip. There is a thumbprint in the clay, and nine notches.
const ninthLamp: RelicDraw = k => {
  const clay = k.finish(vellum, 'bone');
  const dark = k.finish(umber, 'wood');
  const bowl = 'M7 36Q18 44 34 43Q48 42 59 32Q58 46 45 52L42 57H20L17 51Q8 46 7 36Z';
  return [
    k.part('M10 40Q2 38 3 46Q5 53 15 51L16 48Q9 49 7.6 45Q7.6 42 12 43Z', clay, 1),
    k.part(bowl, clay), k.shade('M36 43Q48 42 59 32Q58 46 45 52L42 57H33Z', 58, 1.4, 0.55),
    k.inlay('M7 36Q18 29 33 30Q47 30 59 32Q48 42 34 43Q18 44 7 36Z', dark, 1), k.tone('M14 37Q26 33 42 35Q34 40 24 40Z', oxblood, 0.5),
    k.line('M19 52.4Q32 55 44 51.6', 0.7),
    k.fine(k.line('M16 45.6l1.4 3M20 46.8l1 3M24 47.5l.8 3M28 47.9l.4 3M32 47.9v3M36 47.5l-.4 3M40 46.7l-.8 3M44 45.4l-1.2 2.8M48 43.4l-1.6 2.6', 0.9)),
    k.odd(k.inlay(oval(11, 46.4, 3, 2.3), dark, 0.6) + k.line('M9.4 46.6Q11 44.8 12.6 46.4M10 47.4Q11 46 12 47.2', 0.45, bone)),
    k.moves([
      k.line('M52 35L55 29', 2.2, bone),
      k.inlay('M55 31C45 25 53 17 50 6C62 13 65 25 55 31Z', k.finish(gilt, 'brass'), 0.9), k.inlay('M55 30C50.6 25.6 55 22 54 16C60 21 60 27 55 30Z', bone, 0.6),
    ].join(''), 55, 31),
    k.glint('M12 41.4Q20 45 28 45.4M22 55H29'), k.pin(30, 36.4),
  ].join('');
};

// A strip of an old board with five men on it. The one in the middle is worn thin from going back and forth.
const runningMill: RelicDraw = k => {
  const wood = k.finish(umber, 'wood');
  const man = (x: number, y: number, ink: string) => k.inlay(oval(x, y + 1.8, 5.4, 4.4), umber, 0.8) + k.inlay(oval(x, y, 5.4, 4.4), ink, 1) + k.fine(k.line(`M${x - 2.4} ${y - 0.6}Q${x} ${y - 2.6} ${x + 2.4} ${y - 0.6}`, 0.6));
  const red = k.finish(oxblood, 'ruby');
  return [
    k.part('M7 9L57 6L59 55L6 58Z', wood), k.shade('M44 6.8L57 6L59 55L46 55.8Z', 82, 1.5, 0.4),
    k.line('M18 15V50M46 14V50M18 32.4H46', 2.6), k.line('M18 15V50M46 14V50M18 32.4H46', 1.1, vellum),
    k.fine(k.line('M9 20Q14 19 15 22M52 38Q55 40 57 38M24 53H34M28 11H38', 0.6)),
    man(18, 15, red), man(18, 49, red), man(46, 14, red), man(46, 49, red),
    k.odd(k.line('M24.5 27.4Q32 24.4 39 27M36.6 24.8L39.4 27.2L36 28.8M39.5 38Q32 41 25 38.4M27.4 36.4L24.6 38.2L28 40.4', 1, gilt)),
    k.moves(man(27, 32.4, k.finish(gilt, 'brass')), 32, 32),
    k.glint('M9 12L9.6 24M14 13.2L16 12M42.4 12.4L44.6 11'), k.pin(32, 9.4),
  ].join('');
};

// A drawstring bag, not quite shut, with men from three different sets spilling out of its mouth.
const takenMen: RelicDraw = k => {
  const hide = k.finish(verdigris, 'emerald');
  return [
    k.part('M20 22Q8 34 9 47Q12 58 30 58Q49 58 51 46Q51 33 40 22Z', hide), k.shade('M36 24Q45 38 40 57Q50 54 51 46Q51 33 40 22Z', 64, 1.5, 0.55),
    k.part('M17 14Q24 17 30 13.4Q37 17 44 13L40 23H20Z', hide), k.line('M22 24Q21 34 17 40M30 24V38M37 24Q39 32 42 37', 0.8),
    k.inlay('M18.6 20H41.6L41 24.4H19.4Z', k.finish(gilt, 'brass'), 0.9), k.line('M41 22Q50 20 51 27Q51 32 47 33M41 23Q46 26 45 31', 1.1, gilt),
    k.moves([
      k.part(oval(49, 50, 7, 5.4), k.finish(oxblood, 'ruby'), 1), k.line('M45.4 48.6Q49 46 52.6 48.6', 0.7),
      k.part('M36 52L45 51L46 58L37 59Z', k.finish(bone, 'bone'), 1), k.line('M38.4 53.8L43.6 53.2', 0.6),
    ].join(''), 46, 58),
    k.odd(k.part('M22 47Q21 42 25 41Q23 38 25.6 36.4Q29 36 29 39Q29 40.4 28 41Q32 42 31 47.4Z', k.finish(lapis, 'sapphire'), 0.9)),
    k.glint('M13 41Q13 36 17 31M24 15.8L27 15'), k.pin(30, 29),
  ].join('');
};

export const DRAWINGS: Partial<Record<RelicId, RelicDraw>> = {
  'the-ninth-lamp': ninthLamp,
  'the-running-mill': runningMill,
  'the-taken-men': takenMen,
};
