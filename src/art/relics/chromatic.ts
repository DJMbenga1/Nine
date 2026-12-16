import { INK } from '../palette';
import type { RelicDraw } from './kit';

const { gilt, brass, bone, lapis, verdigris, oxblood, umber } = INK;
const circle = (x: number, y: number, r: number) =>
  `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;

export const DRAWINGS = {
  // A triangular brass frame holds the signs of sulfur, mercury and salt.
  'three-principles': k => [
    k.part('M32 5L61 55H3ZM32 18L15 49H49Z', brass),
    k.line('M32 10L56 52H8Z', 1.2, gilt),
    ...([[32, 15, oxblood], [15, 47, lapis], [49, 47, verdigris]] as const).map(([x, y, ink]) =>
      k.part(circle(x, y, 12), gilt) + k.inlay(circle(x, y, 9.5), ink)
      + k.glint(`M${x - 8} ${y - 6}l3 -3`)),
    k.odd(k.line('M32 8L27 16H37ZM32 16V22M29 19H35', 1.6, bone)
      + k.line('M11 40Q15 46 19 40M15 49V54M12 52H18' + circle(15, 46, 3), 1.5, bone)
      + k.line(circle(49, 47, 5.5) + 'M43.5 47H54.5', 1.6, bone)),
    k.pin(32, 4),
  ].join(''),
  // A circulating vessel with two swan-necked return tubes.
  'the-pelican': k => [
    k.line('M27 15C3 4 -2 43 19 44M37 15C61 4 66 43 45 44', 6, brass),
    k.line('M27 15C3 4 -2 43 19 44M37 15C61 4 66 43 45 44', 2.5, bone),
    k.part('M26 9H38V27C57 38 50 59 32 59S7 38 26 27Z', bone),
    k.odd(k.inlay('M17 40Q24 36 32 40T47 40C50 61 14 61 17 40Z', verdigris)
      + k.inlay('M32 26Q24 36 32 36Q40 36 32 26Z', lapis)),
    k.part('M24 8H40V14H24ZM27 4H37V8H27Z', gilt),
    k.line('M25 23H39M21 53Q32 57 43 53', 2, brass),
    k.glint('M20 37L24 32M9 20L13 16M29 17V21'), k.pin(32, 7),
  ].join(''),
  // A suspended brass censer with a bed of coals.
  'the-censer': k => [
    k.part(circle(32, 8, 6), brass), k.inlay(circle(32, 8, 3), umber),
    k.odd(k.moves(
      k.line('M30 12L10 39M32 12V35M34 12L54 39', 2, brass)
      + k.line('M20 33Q12 28 20 23T19 12M42 33Q51 28 44 22T46 13', 1.5, bone)
      + k.part('M8 39H56Q53 54 37 55L41 59H23L27 55Q11 54 8 39Z', brass)
      + k.inlay('M10 39Q32 27 54 39Q32 46 10 39Z', oxblood)
      + k.line('M13 44Q32 51 51 44M17 49Q32 55 47 49', 1.5, gilt)
      + k.inlay(circle(23, 38, 2) + circle(32, 36, 2.5) + circle(41, 38, 2), gilt), 32, 10)),
    k.glint('M28 7L30 4M11 40L17 42'), k.pin(32, 9),
  ].join(''),
  // A pendant with two smaller garnets growing from the first.
  bloodline: k => [
    k.part('M30 17L34 17L34 34L48 41L46 45L32 38L18 45L16 41L30 34Z', brass),
    k.part('M32 5L46 19L32 36L18 19Z', gilt),
    k.inlay('M32 10L42 19L32 31L22 19Z', oxblood),
    k.line('M22 19L32 16L42 19L32 22ZM32 10V16M32 22V31', .75),
    k.glint('M24 18L31 12M26 20L31 18'),
    k.odd([17, 47].map(x => k.part(circle(x, 48, 9), brass) + k.inlay(circle(x, 48, 6), oxblood)
      + k.glint(`M${x - 4} 47l3 -3`, 1.6)).join('')),
    k.pin(32, 7),
  ].join(''),
  // A crown in a sealed, red alchemical vessel.
  'the-red-king': k => [
    k.part('M25 12H39V24C39 29 53 33 53 46Q53 57 40 58H24Q11 57 11 46C11 33 25 29 25 24Z', bone),
    k.inlay('M15 40Q23 37 32 40T49 40Q56 56 39 56H25Q9 56 15 40Z', oxblood),
    k.shade('M38 28Q57 40 49 53L38 57Q50 47 38 28Z', 56, 1.6),
    k.part('M21 10H43V16H21ZM24 6H40V10H24Z', brass),
    k.line('M26 19H38M26 22H38M26 24H38'),
    k.odd(k.inlay('M19 37L27 42L32 32L37 42L45 37L41 51H23Z', gilt)
      + k.line('M23 48H41') + k.inlay(circle(32, 43, 2.5), oxblood)),
    k.glint('M15 45Q15 37 25 31M23 12H37', 1.7),
    k.pin(32, 9),
  ].join(''),
  // Porcelain shell with a wave painted inside its spiral.
  'the-undertow': k => [
    k.part('M13 52C-5 15 39 -7 54 23Q64 46 35 48L17 57Z', bone),
    k.shade('M12 51Q2 27 21 17Q6 31 20 52Z', -40),
    k.inlay('M16 52C50 49 64 22 39 17C20 14 15 42 34 41C49 41 50 22 36 23Q45 30 36 34Q26 35 31 24C19 30 22 42 29 43Z', lapis),
    k.line('M16 50Q5 17 35 12M16 50Q12 24 23 21M16 51L24 41M21 52L33 48'),
    k.part('M9 51L24 47L25 51L11 56Z', gilt),
    k.odd(k.inlay(circle(35, 29, 4), brass) + k.glint('M33 28L35 27')),
    k.pin(31, 12),
  ].join(''),
  'the-blue-hour': k => [
    k.part(circle(32, 11, 7), brass), k.inlay(circle(32, 11, 4), umber),
    k.part(circle(32, 35, 24), brass), k.inlay(circle(32, 35, 21), gilt),
    k.inlay(circle(32, 35, 17), lapis),
    k.fine(Array.from({ length: 12 }, (_, i) =>
      `<path transform="rotate(${i * 30} 32 35)" d="M32 15V17" stroke="${umber}"/>`).join('')),
    k.inlay('M38 21Q30 36 47 37Q38 43 32 34Q28 25 38 21Z', bone),
    k.odd(k.moves(k.line('M20 36L32 35L24 24', 2, gilt) + k.inlay(circle(32, 35, 2.8), brass), 32, 35)),
    k.glint('M13 24Q17 16 28 14'), k.pin(32, 10),
  ].join(''),
  'the-golden-bough': k => [
    k.part('M10 52L32 31L42 13L46 15L36 32L50 30L51 33L33 37L14 57Z', brass),
    k.part('M23 42Q5 42 7 20Q26 20 23 42ZM32 30Q16 24 24 7Q39 12 32 30ZM40 23Q41 7 58 8Q57 23 40 23Z', verdigris),
    k.line('M10 24L23 42M25 11L32 30M40 23L55 11M12 33L18 35L17 29M24 19L29 21L31 17', .9, gilt),
    k.part('M46 32L50 32L49 42L46 42Z', brass),
    k.odd(k.moves(k.part(circle(47, 46, 11), gilt) + k.inlay(circle(47, 46, 8), brass)
      + k.inlay('M47 40L52 46L47 52L42 46Z', verdigris), 47, 32)),
    k.glint('M40 40L44 38M13 52L20 45'), k.pin(40, 20),
  ].join(''),
  // The king's purse wears the crown.
  'the-merchant-king': k => [
    k.part('M18 19H46C42 30 60 34 55 49Q53 58 32 57Q10 59 9 47C6 35 23 29 18 19Z', verdigris),
    k.shade('M37 27Q58 36 54 50Q50 57 32 56Q49 48 37 27Z', 65),
    k.line('M16 46Q17 34 25 28M36 28L40 33M31 28L28 34M46 48L41 53'),
    k.odd(k.part('M14 11L24 17L32 6L40 17L50 11L45 26H19Z', gilt)
      + k.line('M19 22H45') + k.inlay('M32 12L36 17L32 21L28 17Z', verdigris)),
    k.part(circle(31, 42, 11), brass), k.inlay(circle(31, 42, 8), gilt),
    k.line('M26 47L31 36L36 47M26 43H36M31 36V48', 1.4),
    k.glint('M19 20L24 20M24 36L28 34'), k.pin(32, 8),
  ].join(''),
} satisfies Record<string, RelicDraw>;
