import { ENGRAVED } from '../../edition';
import { INK } from '../palette';
import type { RelicDraw } from './kit';

const { gilt, brass, bone, lapis, verdigris, oxblood, umber } = INK;
const circle = (x: number, y: number, r: number) =>
  `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;

export const DRAWINGS = {
  // A chased gold circlet. Two laurel sprays meet at an emerald in a hinged setting.
  'the-circlet': k => {
    const band = 'M3 27C6 6 58 6 61 27L60 36C51 19 13 19 4 36Z';
    const face = 'M3 26Q12 38 32 37Q52 38 61 26L59 38Q50 49 32 49Q14 49 5 38Z';
    const spray = [
      k.part('M31 42Q19 38 13 23Q21 24 25 31Q23 24 26 19Q32 26 31 42Z', gilt, .9),
      k.line('M17 26L28 38L26 23M22 29L20 30M27 28L29 26', .68),
      k.inlay('M25 42Q12 42 7 31Q20 30 25 42Z', brass, .8),
      k.line('M10 33L22 40M16 36L13 36M18 37L17 34', .7, gilt),
      k.inlay(circle(11, 39, 2.4), gilt, .72), k.inlay(circle(11, 39, 1.32), oxblood, .45),
      k.glint('M10 38L11 37.7M16 25L18 26', .75),
    ].join('');
    return [
      k.part(band, brass, 1.05),
      k.inlay('M5 26C11 10 53 10 59 26Q32 15 5 26Z', umber, .67),
      k.shade(band, -64, 1.4, .58),
      k.glint('M8 20Q17 12 35 13M46 15L51 17', .92),
      k.part(face, brass, 1.02),
      k.line('M5 30Q15 40 32 39Q49 40 59 30M6 36Q17 46 32 46Q47 46 58 36', .74),
      k.shade('M5 37Q31 53 59 37Q50 49 32 49Q14 49 5 37Z', 78, 1.25, .7),
      spray, '<g transform="translate(64 0) scale(-1 1)">' + spray + '</g>',
      k.part('M19 40L32 24L45 40L32 55Z', gilt, 1.12),
      k.odd(k.moves(
        k.inlay('M22 40L32 28L42 40L32 52Z', verdigris, .92)
        + k.tone('M22 40L32 28L29 40L32 52Z', bone, .46)
        + k.tone('M29 40L42 40L32 52Z', umber, .46)
        + k.line('M22 40H42M32 28L35 40L32 52', .57)
        + k.glint('M26 38L31 32M31 42L32 45', 1.05), 32, 40)),
      k.fine(k.line('M13 42L19 44M45 44L51 42M23 36L28 30M36 30L41 36', .53, bone)),
      k.pin(32, 16),
    ].join('');
  },
  // Two enamel discs in a single clasp. The overlap holds a third color.
  'the-conjunction': k => [
    k.part('M22 18L18 6L27 11L32 3L37 11L46 6L42 18Z', gilt),
    k.part(circle(21, 33, 18) + circle(43, 33, 18), brass),
    k.inlay(circle(21, 33, 15), oxblood), k.inlay(circle(43, 33, 15), lapis),
    k.inlay(circle(16, 33, 6), gilt),
    k.line('M16 22V25M16 41V44M6 33H8M24 33H26M9 26L11 28M21 38L23 40M9 40L11 38M21 28L23 26', 1.3, gilt),
    k.inlay('M51 25A9 9 0 1 0 51 41Q41 33 51 25Z', bone),
    k.odd(k.moves(k.part('M32 16Q49 33 32 50Q15 33 32 16Z', gilt)
      + k.inlay('M32 22L37 33L32 44L27 33Z', verdigris)
      + k.glint('M29 33L32 26'), 32, 33)),
    k.part('M32 49Q23 60 32 61Q41 60 32 49Z', gilt),
    k.glint('M7 25Q11 17 21 17'), k.pin(32, 12),
  ].join(''),
  // The red stone, with the circle, square and triangle of the Great Work.
  'the-philosophers-stone': k => [
    k.part('M8 24L19 10L38 5L55 18L58 34L47 49H17Z', oxblood),
    k.inlay('M8 24L19 10L38 5L29 17ZM47 49L48 23L55 18L58 34Z', umber),
    k.line('M8 24L19 22L29 17L48 23L55 18M38 5L29 17M19 22L17 39L28 48M48 23L47 49', 1, brass),
    k.odd(k.moves(k.line(circle(33, 32, 12) + 'M33 20L22 38H44ZM29 30H37V38H29Z' + circle(33, 34, 3), 1.35, gilt), 33, 32)),
    k.part('M9 41Q32 53 55 41L50 51H14ZM19 51H45L52 59H12Z', brass),
    k.line('M16 56H48M18 47Q32 51 46 47', 1.3, gilt),
    k.glint('M14 21L21 12L28 10M39 9L46 15'), k.pin(32, 52),
  ].join(''),
  // An astronomer's dial with two planets fixed half a turn apart.
  'the-opposition': k => [
    k.part(circle(32, 32, 24), brass), k.inlay(circle(32, 32, 20), lapis),
    k.line(circle(32, 32, 14) + 'M32 10V17M32 47V54M10 32H17M47 32H54M18 18L22 22M42 42L46 46', 1.2, gilt),
    k.odd(k.moves(k.part('M11 49L48 10L53 15L16 54Z', gilt)
      + k.part(circle(13, 51, 10), brass) + k.inlay(circle(13, 51, 7), verdigris)
      + k.part(circle(51, 13, 10), gilt) + k.inlay(circle(51, 13, 7), oxblood)
      + k.glint('M8 50Q9 46 13 46M46 12Q47 8 51 8'), 32, 32)),
    k.inlay(circle(32, 32, 6), gilt), k.glint('M12 23Q18 10 32 10'), k.pin(32, 32),
  ].join(''),
  // Three plummets hang level from a pierced brass beam.
  equilibrium: k => [
    k.part('M17 13Q32 -4 47 13L42 16Q32 5 22 16Z', brass),
    k.part(circle(32, 8, 5), gilt), k.inlay(circle(32, 8, 2.4), umber),
    k.part('M3 14L8 11H56L61 14L56 19H8Z', brass),
    k.line('M8 13H56M7 17H57', 1, gilt),
    ENGRAVED ? k.fine(k.line('M6 15H58M7 12L9 15L7 18M57 12L55 15L57 18M21 12L24 15L21 18M43 12L40 15L43 18', .54)) : '',
    k.odd(([[12, oxblood], [32, lapis], [52, verdigris]] as const).map(([x, color]) => k.moves(
      k.line(`M${x} 18V37`, 1.6, umber)
      + k.part(circle(x, 16, 3), gilt)
      + k.part(`M${x} 32l8 10-8 17-8-17Z`, brass)
      + k.inlay(`M${x} 36l5.5 6-5.5 12-5.5-12Z`, color)
      + k.line(`M${x} 36V54m-5.5-12h11`, 0.8, gilt)
      + k.glint(`M${x - 4} 42l3-4`), x, 16)).join('')),
    k.glint('M8 12H24M29 6L32 4'), k.pin(32, 7),
  ].join(''),
  // A triangular brass frame holds the signs of sulfur, mercury and salt.
  'three-principles': k => [
    k.part('M32 5L61 55H3ZM32 18L15 49H49Z', brass),
    k.line('M32 10L56 52H8Z', 1.2, gilt),
    ENGRAVED ? k.fine(k.line('M14 42L25 21M39 21L50 42M22 54H42M26 51L29 54M29 51L32 54M32 51L35 54M35 51L38 54', .64)) : '',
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
    ENGRAVED ? k.line('M27 15C3 4 -2 43 19 44M37 15C61 4 66 43 45 44', .53) : '',
    k.part('M26 9H38V27C57 38 50 59 32 59S7 38 26 27Z', bone),
    k.odd(k.inlay('M17 40Q24 36 32 40T47 40C50 61 14 61 17 40Z', verdigris)
      + k.inlay('M32 26Q24 36 32 36Q40 36 32 26Z', lapis)),
    k.part('M24 8H40V14H24ZM27 4H37V8H27Z', gilt),
    k.line('M25 23H39M21 53Q32 57 43 53', 2, brass),
    ENGRAVED ? k.fine(k.line('M27 11H37M35 16V26Q48 31 47 43M37 26Q45 31 47.6 36M31 56Q42 55 46 48M17 46Q27 50 34 47M37 43q6 -2 8 .2M15 39Q15 33 23 28M28 15V20', .59)) : '',
    k.glint('M20 37L24 32M9 20L13 16M29 17V21'), k.pin(32, 7),
  ].join(''),
  // A suspended brass censer with a bed of coals.
  'the-censer': k => [
    k.part(circle(32, 8, 6), brass), k.inlay(circle(32, 8, 3), umber),
    k.odd(k.moves(
      k.line('M30 12L10 39M32 12V35M34 12L54 39', 2, brass)
      + k.line('M20 33Q12 28 20 23T19 12M42 33Q51 28 44 22T46 13', 1.5, bone)
      + (ENGRAVED ? k.line('M20 33Q12 28 20 23T19 12M42 33Q51 28 44 22T46 13M22 31C15 26 29 22 23 18M40 32Q47 27 41 24M31 12V32M29 12L9 39M35 12L55 39', .64, umber) : '')
      + k.part('M8 39H56Q53 54 37 55L41 59H23L27 55Q11 54 8 39Z', brass)
      + k.inlay('M10 39Q32 27 54 39Q32 46 10 39Z', oxblood)
      + k.line('M13 44Q32 51 51 44M17 49Q32 55 47 49', 1.5, gilt)
      + (ENGRAVED ? k.fine(k.line('M12 42Q32 52 52 42M19 51Q32 56 45 51M26 56H38M40 47L38 52M43 46L41 51M46 45L44 50M49 44L47 48', .67)) : '')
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
    ENGRAVED ? k.fine(k.line('M28 11V15M30 11V15M32 11V15M34 11V15M36 11V15M28 28Q22 32 19 36M38 29Q41 31 43 35M16 50Q22 58 40 54M18 49L20 52', .65)) : '',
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
    ENGRAVED ? [
      k.line(circle(32, 35, 20) + circle(32, 35, 14.7), .52),
      k.fine(k.line('M17 39Q25 40 31 31M22 44Q32 44 37 40M20 39Q20 47 29 49M21 41Q23 45 28 46M27 49L34 47M30 51L40 46', .47, umber)),
      k.tone('M24 24l.8 2.7 2.7 .8 -2.7 .8 -.8 2.7 -.8 -2.7 -2.7 -.8 2.7 -.8ZM36 44l.7 2 2 .7 -2 .7 -.7 2 -.7 -2 -2 -.7 2 -.7Z', bone, 1),
    ].join('') : '',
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
    ENGRAVED ? k.fine(k.line('M10 30L14 31V25M13 37L20 38L20 31M13 28L12 24M24 16L27 17L28 12M28 25L31 26L33 21M45 13L45 19L52 18M49 11L49 16L54 15M12 55L32 35M30 33L35 34', .62)) : '',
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
    ENGRAVED ? k.fine(k.line('M13 44Q12 38 23 27M19 40L24 31M26 27L23 33M34 27L36 31M39 27L43 35M43 27Q52 37 49 45M14 51Q22 57 37 55M42 55Q48 51 50 46', .75)) : '',
    k.odd(k.part('M14 11L24 17L32 6L40 17L50 11L45 26H19Z', gilt)
      + k.line('M19 22H45') + k.inlay('M32 12L36 17L32 21L28 17Z', verdigris)),
    k.part(circle(31, 42, 11), brass), k.inlay(circle(31, 42, 8), gilt),
    k.line('M26 47L31 36L36 47M26 43H36M31 36V48', 1.4),
    k.glint('M19 20L24 20M24 36L28 34'), k.pin(32, 8),
  ].join(''),
} satisfies Record<string, RelicDraw>;
