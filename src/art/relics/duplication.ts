import type { RelicId } from '../../game/types';
import { INK } from '../palette';
import type { RelicDraw } from './kit';

const { lacquer, umber, vellum, bone, brass, gilt, lapis, verdigris, oxblood } = INK;
const disc = (x: number, y: number, r: number) =>
  `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;

// The Treasury. A single pearl hangs in a vault of little mirrors. Its reflections have chains of their own.
const treasury: RelicDraw = k => {
  const wood = k.finish(umber, 'wood');
  const arch = 'M10 36V25C10 12 19 5 32 5S54 12 54 25V36Z';
  const drop = (x: number, top: number, y: number, size: number) => [
    k.line(`M${x} ${top}V${y}`, 1.5),
    k.line(`M${x} ${top}V${y}`, .65, gilt),
    `<g transform="translate(${x} ${y}) scale(${size})">`,
    k.inlay('M0 -8C-2 -5 -6 -2 -6 2A6 6 0 1 0 6 2C6 -2 2 -5 0 -8Z', bone, 1.1),
    k.tone('M3 -3Q6 5 -4 5Q1 10 5 5Q7 1 3 -3', lapis, .3),
    k.line('M-2 -6H2M-4 3Q-5 1 -3 -1', .66, brass),
    k.inlay(disc(0, -8, 1.65), gilt, .8),
    '</g>',
  ].join('');
  return [
    k.part(arch, wood),
    k.inlay('M12 35V25C12 1 52 1 52 25V35Z', brass),
    k.inlay('M15 35V24C15 4 49 4 49 24V35Z', lapis, 1),
    k.tone('M15 24L25 13L22 33H15ZM49 24L39 13L42 33H49Z', bone, .43),
    k.line('M15 24L25 13L22 33M49 24L39 13L42 33M16 33H48', .8, gilt),
    k.glint('M13 23Q14 12 26 9M16 29L21 21M41 29L48 21M26 18L29 14', .95),
    k.fine(k.line('M17 18L19 19M21 13L22 14M43 13L42 14M47 18L45 19M13 28V31M51 26V30', .64)),
    k.odd(k.moves(drop(19, 20, 26, .6) + drop(45, 20, 26, .6) + drop(32, 10, 23, 1), 32, 10)),
    // Velvet tray, chased straps and a keyhole in the escutcheon.
    k.part('M10 50H18L16 59H10ZM46 50H54V59H48Z', brass),
    k.part('M10 33H54L59 40V54H5V40Z', wood),
    k.inlay('M5 40L10 33H54L59 40Z', gilt),
    k.inlay('M10 38L12 34H52L54 38Z', oxblood, .7),
    k.shade('M6 49Q33 52 59 44V54H6Z', 65, 1.3, .48),
    k.line('M6 41H58M6 52H58', .95, brass),
    k.inlay('M9 40H14V54H9ZM50 40H55V54H50Z', brass, .8),
    k.inlay('M26 39H38V46L32 51L26 46Z', brass),
    k.inlay(disc(32, 43, 1.45) + 'M32 43L30.7 47H33.3Z', lacquer, .45),
    k.fine(k.line('M11 43H12M11 50H12M52 43H53M52 50H53M18 45Q20 42 23 44M40 49L46 47', .75, gilt)),
    ...[[16, 36], [20, 35], [24, 37], [39, 36], [44, 36], [47, 34], [50, 36]].map(([x, y]) =>
      k.inlay(disc(x, y, 2.05), gilt, .72) + k.line(`M${x-1} ${y+1}l2 -2`, .62, brass)),
    k.glint('M7 40H20M27 40H35M10 42V47', .9),
    k.pin(32, 7),
  ].join('');
};

// The ink on the paper runs in one stroke. Through the slanting faces of the spar it has two suns.
const spar: RelicDraw = k => {
  const paper = 'M15 6Q27 8 52 5C49 18 55 40 49 57Q34 61 9 57C15 44 10 19 15 6Z';
  const face = 'M6 21L47 12L59 39L18 48Z';
  const edge = 'M18 48L59 39L55 46L14 55Z';
  const sun = (x: number, y: number) => [
    `<g transform="translate(${x} ${y})">`,
    k.inlay('M0 -8L1.5 -3.5L5 -5L3.5 -1.5L7 0L3.5 1.5L5 5L1.5 3.5L0 8L-1.5 3.5L-5 5L-3.5 1.5L-7 0L-3.5 -1.5L-5 -5L-1.5 -3.5Z', lacquer, .6),
    k.inlay(disc(0, 0, 3.6), gilt, .7), k.inlay(disc(0, 0, 1), umber, .4),
    '</g>',
  ].join('');
  return [
    k.part(paper, bone),
    k.tone('M13 49L50 46L49 55L13 57Z', umber, .22),
    k.inlay('M9 57Q12 52 11 49Q8 52 6 54Z', vellum),
    k.line('M17 11L45 9M16 54L46 56', .64, umber),
    k.fine(k.line('M19 14L24 13M38 12L44 11M39 54H46M20 52H23M15 56L21 57', .55, umber)),
    k.line('M26 9V57', 1.4),
    k.part('M6 21L47 12L59 39L55 46L14 55L3 28Z', verdigris),
    k.inlay(edge, vellum, .84), k.tone(edge, verdigris, .54),
    k.shade(edge, -58, 1.45, .52),
    k.inlay(face, bone, 1), k.tone(face, verdigris, .23),
    k.tone('M6 21L47 12L44 16L10 24L18 48Z', verdigris, .46),
    k.tone('M18 48L23 42L54 35L59 39Z', lapis, .21),
    k.line('M14 55L18 48M6 21L18 48L59 39', .8),
    k.glint('M8 22L32 16.7M47 14L57 37M19 49L42 44', 1.1),
    k.odd(k.line('M26 17V46', 1.35) + sun(26, 33)
      + k.moves(k.line('M41 14V42', 1.2) + sun(41, 28), 26, 33)),
    k.fine(k.line('M43 16L45 18L44 23L48 21M50 39L54 34L52 33M10 28L12 25L13 27', .6, verdigris)),
    k.tone('M14 37L20 19L23 18L16 43ZM46 41L52 25L54 29L50 40Z', bone, .76),
    k.glint('M22 21L25 20M26 38L29 37M7 29L12 41', .85),
    k.pin(45, 8),
  ].join('');
};

// Multiplication. In an alchemist's bell glass a cutting of the ruby has borne fruit.
const multiplication: RelicDraw = k => {
  const glass = 'M12 49V30C12 2 52 2 52 30V49Z';
  const stock = 'M32 48Q34 40 29 36Q23 31 23 27M31 39Q32 35 40 31L41 28';
  const fruit = [
    k.inlay('M0 -9L7 -3L5 5L0 8L-6 4L-7 -3Z', oxblood, 1.1),
    k.tone('M0 -9L7 -3L2 -2L-3 3L-7 -3Z', gilt, .48),
    k.tone('M0 8L2 -2L7 -3L5 5Z', lacquer, .4),
    k.line('M-7 -3L2 -2L7 -3M0 -9L2 -2L0 8M-6 4L-3 3L5 5', .56),
    k.glint('M-5 -3L-1 -6M-4 -1L-3 1', 1.1),
    k.inlay('M-6 4Q-2 5 0 8Q1 5 6 4Q4 10 0 9Q-5 9 -6 4Z', brass, .68),
  ].join('');
  return [
    k.part('M26 13L29 10Q25 3 32 3T35 10L38 13Z', brass),
    k.part(glass, bone), k.tone(glass, verdigris, .24),
    k.tone('M43 13Q52 19 52 30V49H42Q53 27 43 13Z', lapis, .19),
    k.shade('M46 16Q52 22 52 30V49H47Q53 27 46 16Z', 49, 1.2, .5),
    k.line('M13 45C24 42 40 42 51 45', .7, umber, .6),
    k.inlay('M13 48Q16 44 24 46Q28 41 34 44Q38 43 43 46L51 48V51H13Z', umber),
    k.line(stock, 2.6), k.line(stock, 1.15, brass),
    k.odd(k.moves('<g transform="translate(23 26) rotate(-14)">' + fruit + '</g>', 24, 34)
      + k.moves('<g transform="translate(41 25) rotate(14)">' + fruit + '</g>', 39, 33)),
    k.inlay('M32 44Q22 44 18 36Q28 34 32 44ZM33 41Q37 34 46 36Q41 44 33 41Z', verdigris, .96),
    k.line('M21 37L31 43M35 40L43 37', .7, gilt),
    k.fine(k.line('M25 40V38M38 39L40 40M20 47H23M27 45L29 44M39 46L42 47', .54, gilt)),
    k.glint('M15 32Q14 17 28 13M15 36V41M48 24Q50 28 49 35', 1.32),
    k.glint('M18 23Q19 20 22 18M45 16L47 19', .72),
    // The turned foot and its two little brass shoes.
    k.part('M11 52H53V59H46L44 56H20L18 59H11Z', brass),
    k.part('M9 47Q32 51 55 47V54Q32 59 9 54Z', k.finish(umber, 'wood')),
    k.inlay('M10 46Q32 50 54 46L56 49Q32 54 8 49Z', brass),
    k.line('M11 53Q32 57 53 53', .83, gilt),
    k.glint('M12 48L24 49M12 56H16', .95),
    k.pin(32, 7),
  ].join('');
};

// The Master Engraver. A palm graver with a second, smaller iron tucked beneath the ferrule.
// Two little curls of metal have risen from the cuts.
const engraver: RelicDraw = k => {
  const grip = 'M25 23C31 17 25 14 32 8C40 1 54 4 58 14C63 25 55 34 47 34Q41 34 38 38Z';
  const shadow = 'M33 22C42 30 56 25 58 15Q61 33 47 34Q41 34 38 38Z';
  const iron = 'M27 25L37 35L15 54L4 57L8 47Z';
  const edge = 'M4 57L12 50L32 30L37 35L15 54Z';
  return [
    k.part(iron, k.finish(bone, 'silver')),
    k.tone(edge, lapis, .38), k.shade(edge, 36, 1.22, .56),
    k.line('M4 57L12 50L32 30M8 47L15 54', .86),
    k.glint('M11 46L25 30M7 53L9 49', 1.15),
    k.odd(k.moves([
      k.part('M35 32L41 38L26 53L18 56L20 50Z', vellum, 1.13),
      k.inlay('M18 56L38 35L41 38L26 53Z', umber, .7),
      k.glint('M22 50L35 36', .9),
      k.line('M20 50L26 53', .86),
    ].join(''), 38, 35)),
    k.part(grip, k.finish(umber, 'wood')),
    k.tone(shadow, lacquer, .37), k.shade(shadow, 55, 1.08, .72),
    k.line('M30 21Q38 10 50 10M33 25Q45 12 55 16M38 30Q48 22 55 23', .82, brass),
    k.fine(k.line('M32 14Q40 6 48 8M34 19Q42 12 49 13M38 25Q47 17 54 18M44 30L49 28', .62, lacquer)),
    k.glint('M32 12Q37 6 45 7M29 19L31 17', 1.17),
    // Engraved brass collar, with the tang fixed by a slotted screw.
    k.part('M21 26L28 19Q33 28 45 34L38 41Q28 36 21 26Z', brass, 1.14),
    k.line('M23 24Q31 34 40 39M26 21Q32 30 43 36', .8),
    k.fine(k.line('M25 25L27 24M27 27L29 26M35 35L37 33M38 36L40 35', .63)),
    k.inlay(disc(32, 31, 3), gilt), k.line('M31 29L33 33', .95),
    k.glint('M23 26L27 22M37 33L41 35', .86),
    k.moves([
      k.part('M4 57C6 62 17 63 18 59C19 55 12 55 13 59Q13 56 16 58C16 60 10 61 6 56Z', brass, .8),
      k.part('M18 56C24 62 38 58 37 51C36 44 26 46 27 52Q28 56 32 53Q28 54 30 50C33 47 38 54 30 56Q25 58 21 55Z', gilt, .86),
      k.glint('M7 59L10 60M28 51L30 48', .7),
    ].join(''), 18, 57),
    k.pin(48, 14),
  ].join('');
};

export const DRAWINGS = {
  'philosophers-cabinet': treasury,
  'second-creation': spar,
  multiplication,
  'master-engraver': engraver,
} satisfies Partial<Record<RelicId, RelicDraw>>;
