/*
 * Relics that open a way to play: the Stylite's Pillar, the Plain Habit, the Illuminated Page, the Drained
 * Flask, the Tarocchi, the Touchstone, Torricelli's Tube, the Moon Almanac, the Black Drop, the Lituus,
 * the Sounding Board, the Full Lamp, the Assayer's Hammer and the Bestiary.
 */
import type { RelicId } from '../../game/types';
import { INK } from '../palette';
import type { RelicDraw } from './kit';

const { lacquer, umber, vellum, bone, brass, gilt, oxblood, lapis, verdigris } = INK;
const oval = (x: number, y: number, a: number, b = a) =>
  `M${x - a} ${y}a${a} ${b} 0 1 0 ${2 * a} 0a${a} ${b} 0 1 0 ${-2 * a} 0Z`;
const spin = (x: number, y: number, degrees: number, svg: string) => `<g transform="rotate(${degrees} ${x} ${y})">${svg}</g>`;

// A column with a small hermit on top. A basket on a string is on its way up to him.
const stylite: RelicDraw = k => {
  const stone = k.finish(bone, 'bone');
  return [
    k.part('M22 26H42L43 53H21Z', stone), k.shade('M35 26H42L43 53H35Z', 72, 1.2, 0.6),
    k.line('M26 28L25.4 52M30 28V52M34 28V52M38 28L38.6 52', 0.8, umber),
    k.part('M16 53H48V59H16Z', stone), k.line('M18 56H46', 0.6), k.part('M18 20H46L42 27H22Z', stone), k.line('M19 22.4H45', 0.7),
    k.inlay(oval(20, 22.4, 2.4), vellum, 0.7), k.inlay(oval(44, 22.4, 2.4), vellum, 0.7),
    k.moves([
      k.part('M25 20Q25 11 32 10Q39 11 39 20Z', k.finish(umber, 'wood'), 1), k.part(oval(32, 8, 3.7, 4), bone, 0.9),
      k.inlay('M28.6 8.6Q32 11 35.4 8.6Q35.6 15 32 16.4Q28.4 15 28.6 8.6Z', vellum, 0.7), k.line('M30.6 7h.3M33.2 7h.3', 0.9), k.line('M28 18Q32 16 36 18', 0.7, gilt),
    ].join(''), 32, 20),
    k.odd([k.line('M39 18.6L51 21V37', 0.8), k.inlay('M47 37H55L53.6 43H48.4Z', gilt, 0.9), k.line('M48 39.6H54M47.4 37Q51 31.6 54.6 37', 0.7), k.inlay(oval(51, 36.6, 2, 1.4), oxblood, 0.5)].join('')),
    k.fine(k.line('M22 34L24 35M41 44L39.4 43.6M27 48L28.6 47', 0.6)), k.glint('M23.4 30L22.8 42M19 55H25'), k.pin(32, 56),
  ].join('');
};

// A rough wool robe on a peg. One elbow is patched, and there is a mouse in the hood.
const habit: RelicDraw = k => {
  const wool = k.finish(vellum, 'bone');
  return [
    k.part('M22 4H42V8.6H22Z', k.finish(umber, 'wood')), k.line('M32 8V13', 3), k.line('M32 8V13', 1.4, gilt),
    k.moves([
      k.part('M23 17Q23 10 32 10Q41 10 41 17L52 23L58 43L49 47L46 37L48 59H16L18 37L15 47L6 43L12 23Z', wool),
      k.shade('M37 18L41 17L52 23L58 43L49 47L46 37L48 59H40Z', 60, 1.5, 0.5),
      k.line('M23 17Q27 24 32 24Q37 24 41 17M18 37L19 27M46 37L45 27M25 44L23 58M39 44L41 58M32 47V58', 0.8, umber),
      k.inlay('M25 17Q26 12.6 32 12.6Q38 12.6 39 17Q36 21.4 32 21.4Q28 21.4 25 17Z', umber, 0.8),
      k.line('M18 38.6Q32 43 46 38.6', 3), k.line('M18 38.6Q32 43 46 38.6', 1.6, gilt), k.line('M28 41L26 53M30 41.2L30 51', 2), k.line('M28 41L26 53M30 41.2L30 51', 0.9, gilt),
      k.inlay('M9 32L15 30L17 37L11 39.4Z', umber, 0.8), k.fine(k.line('M9 34h-1M12 30l-.4 -1M16 33h1M13.6 39l.4 1', 0.7)),
    ].join(''), 32, 10),
    k.odd([k.inlay(oval(32, 17.6, 3.6, 2.8), bone, 0.7), k.inlay(oval(29.6, 15.2, 1.4), oxblood, 0.5), k.inlay(oval(34.4, 15.2, 1.4), oxblood, 0.5), k.line('M30.8 17.4h.2M33 17.4h.2', 0.9)].join('')),
    k.glint('M13 26L10 36M21 30L20 36M20 50L19 56'), k.pin(27, 6.4),
  ].join('');
};

// A leaf of vellum with one great initial. A snail in the margin is jousting with a rabbit.
const page: RelicDraw = k => {
  const leaf = bone;
  return [
    k.part('M10 5L49 4L55 10L54 60L11 59Z', leaf), k.inlay('M49 4L48.4 11L55 10Z', vellum, 0.8), k.shade('M48 12L55 10L54 60H46Z', 55, 1.8, 0.35),
    k.moves([
      k.inlay('M15 10H34V31H15Z', k.finish(lapis, 'sapphire'), 1), k.line('M16.6 11.6H32.4V29.4H16.6Z', 0.7, gilt),
      k.inlay('M20 27V14H27Q31.4 15 29.6 18.6Q28.8 20 27 20.4Q31.6 21.4 30.4 25Q29.6 27 26 27ZM23.2 16.4V19.4H26Q28 18 26 16.4ZM23.2 21.8V24.8H26.4Q28.4 23.2 26.4 21.8Z', k.finish(gilt, 'brass'), 0.8),
    ].join(''), 24, 20),
    k.line('M38 12H46M38 16H48M38 20H45M38 24H48M38 28H47', 0.9, umber), k.line('M20 36H48M20 40H45M20 44H48', 0.9, umber),
    k.line('M15 31Q12 36 15 40T14 49Q14 55 20 55', 1.3, verdigris),
    k.inlay('M15 36Q18.6 33.4 19.4 37Q17 38.6 15 36ZM14.6 44Q11 42 10.8 46Q13 47.4 14.6 44Z', verdigris, 0.6), k.inlay(oval(15.4, 50.4, 1.8), oxblood, 0.6),
    k.odd([
      k.inlay('M23 56Q23 53.6 26 53.8Q25 48.6 29 48.4Q33 48.8 32 53Q34.6 52 35 50L36 54.6L34 56Z', gilt, 0.8), k.line('M29 50.4Q30.6 50.8 30 52.2Q28.4 53 27.6 51.6M35 50V47.8M36 50.6L37 48.6', 0.6),
      k.inlay('M46 56L45 51.6Q44.4 48.4 47 48.4L46.8 45L48.2 48L49.4 45.2L49.2 49Q51 53 50 56Z', bone, 0.8), k.line('M46.4 50.2h.2', 0.9), k.line('M37 53.4L46 52.6', 0.8, oxblood),
    ].join('')),
    k.glint('M12.4 9V22'), k.pin(42, 7.5),
  ].join('');
};

// An empty retort lying on a ring of cork. A single violet is pressed against the glass from inside.
const flask: RelicDraw = k => {
  const glass = k.finish(vellum, 'glass');
  return [
    k.part('M15 53Q32 48 49 53L52 59H12Z', k.finish(umber, 'wood')), k.line('M15 56H49', 0.6, vellum),
    k.moves([
      k.part('M26 5H38V9L36.4 11V24Q51 30 51 42Q50 55 32 55.4Q14 55 13 42Q13 30 27.6 24V11L26 9Z', glass),
      k.inlay('M29.6 12H34.4V25.4Q47.6 31 47.6 42Q46.6 51.8 32 52Q17.4 51.8 16.4 42Q16.4 31 29.6 25.4Z', bone, 0.6),
      k.shade('M38 27Q51 32 50.6 43Q48 54 36 55Q46 44 38 27Z', 55, 1.4, 0.5),
      k.tone('M22 50Q32 53.6 42 50Q38 52.4 32 52.4Q26 52.4 22 50Z', oxblood, 0.7),
      k.odd([
        k.line('M31 48Q34 42 31 37', 1, verdigris),
        k.inlay('M31 37Q26 38.6 25 35Q28 32.4 31 36Q29 30.6 32.6 29.6Q36 31.6 32.4 36Q36.4 33.6 38 36.6Q36 39.6 32 37.4Q33.4 41 30.4 41Q29.4 39 31 37Z', lapis, 0.8), k.line('M31.4 36.4h.3', 1.6, gilt),
      ].join('')),
      k.inlay('M39 40L47.4 38L48.4 45L40.4 47Z', bone, 0.8), k.fine(k.line('M41 41.6L46 40.4M41.6 44L45 43.2', 0.6)),
    ].join(''), 32, 54),
    k.part('M25 4H39V7.6H25Z', k.finish(brass, 'brass'), 0.9), k.glint('M19 42Q19.6 34 26 29.6M20 47L22 49.4M29.4 11V19', 1.3), k.pin(32, 56),
  ].join('');
};

// Three painted cards in a fan. The Fool has walked half out of his.
const tarocchi: RelicDraw = k => {
  const paper = bone;
  const card = (tilt: number, back: string, picture: string) => spin(32, 58, tilt, [
    k.part('M21 11Q21 9 23 9H41Q43 9 43 11V45Q43 47 41 47H23Q21 47 21 45Z', paper, 1.1), k.inlay('M23.4 11.4H40.6V44.6H23.4Z', back, 0.8), picture,
  ].join(''));
  return k.moves([
    card(-27, k.finish(lapis, 'sapphire'), k.inlay('M36 20A8 8 0 1 0 36 33A9.6 9.6 0 0 1 36 20Z', bone, 0.8) + k.line('M27 38h.3M31 40h.3M36 38h.3M28 16h.3', 1.5, gilt)),
    card(27, k.finish(oxblood, 'ruby'), k.line('M32 16V38M24.6 27H39.4M26.8 20L37.2 34M37.2 20L26.8 34', 1.2, gilt) + k.inlay(oval(32, 27, 5.4), k.finish(gilt, 'brass'), 0.9) + k.line('M30.4 26.4h.3M33.4 26.4h.3M30.4 29Q32 30.4 33.6 29', 0.8)),
    card(0, k.finish(verdigris, 'emerald'), k.line('M24 38Q32 34 40 39', 0.8, bone)),
    k.odd([
      k.line('M39 26L47 13', 1.6, umber), k.inlay('M44.6 9.6Q49 7 51.4 10.6Q50.6 15.6 46.4 14.6Z', oxblood, 0.9),
      k.inlay('M31 27Q35 24 39 28L41 36H30Z', gilt, 0.9), k.line('M35 27V35', 0.7), k.inlay(oval(35.6, 22, 3.2, 3.4), bone, 0.8),
      k.inlay('M31.6 21Q32 16 36 15.4L42 13L40 19.4Q39 20 38.6 21Z', oxblood, 0.8), k.line('M37 22h.2', 1), k.line('M33 36L29 44M38 36L43 41L47 40', 2.2), k.line('M33 36L29 44M38 36L43 41L47 40', 1, lapis),
    ].join('')),
    k.part('M22 47H42L40 56H24Z', k.finish(umber, 'wood')), k.line('M24 50H40M25 53H39', 0.6, vellum), k.glint('M24.8 13V22M12 24L15 31'),
  ].join(''), 32, 56) + k.pin(32, 51);
};

// A dark pebble streaked with gold, and the needle it was tried with. One streak is brass.
const touchstone: RelicDraw = k => {
  const slab = 'M7 31L15 15L33 8L51 15L58 32L52 48L34 57L14 50Z';
  return [
    k.part(slab, umber), k.tone('M15 15L33 8L51 15L46 24L30 20L18 26Z', lapis, 0.8),
    k.line('M15 15L18 26L30 20L33 8M18 26L7 31M30 20L46 24L51 15M46 24L58 32', 0.7, vellum, 0.7), k.shade('M46 24L58 32L52 48L34 57L38 40Z', 48, 1.5, 0.7),
    k.line('M18 35L33 28', 3.4, k.finish(gilt, 'brass')), k.line('M21 42L38 33.6', 3.2, gilt), k.line('M22 33.6L29 30.4M26 40L34 36', 0.7, bone),
    k.odd(k.line('M27 48L41 41', 3) + k.line('M27 48L41 41', 1.5, brass) + k.line('M42 43.4L46 47.4M46 43.4L42 47.4', 1.2, bone)),
    k.moves([k.part('M37 28.6L55 7L59 10.4L40.6 31.4L36 33Z', k.finish(brass, 'brass'), 1), k.inlay('M37 28.6L40.6 31.4L36 33Z', gilt, 0.7), k.line('M43 24.4L45.6 26.8M50 16L53 18.4M41 28L55 11', 0.6)].join(''), 38, 31),
    k.glint('M12 29L17 18L28 13M16 47L24 50'), k.pin(33, 13),
  ].join('');
};

// A tube of mercury stood on its head in a dish. A tiny star hangs in the space at the top.
const tube: RelicDraw = k => {
  const glass = k.finish(vellum, 'glass');
  const silver = k.finish(bone, 'silver');
  return [
    k.part('M8 45H56L51 58H13Z', k.finish(umber, 'wood')), k.line('M12 50H52M13 54H51', 0.6, vellum),
    k.inlay(oval(32, 45, 24, 5.4), k.finish(brass, 'brass'), 1.1), k.inlay(oval(32, 45, 20.6, 3.8), silver, 0.8), k.line('M16 45.6Q22 47.6 28 47.8', 0.6, umber),
    k.moves([
      k.part('M26 45V9Q26 4 32 4Q38 4 38 9V45Q32 47.6 26 45Z', glass), k.inlay('M28 45V21Q32 19.4 36 21V45Q32 46.4 28 45Z', silver, 0.8),
      k.shade('M33.6 20.4L36 21V45L33.6 45.8Z', 75, 0.9, 0.7),
      k.odd(k.inlay('M32 8L33.2 11.4L36.4 12L33.2 13L32 16.4L30.8 13L27.6 12L30.8 11.4Z', gilt, 0.6)),
    ].join(''), 32, 45),
    k.part('M43 8H50V44H43Z', k.finish(gilt, 'wood'), 1), k.line('M43 12H46M43 16H47.6M43 20H46M43 24H47.6M43 28H46M43 32H47.6M43 36H46M43 40H47.6', 0.8),
    k.line('M38 21H43', 1.2, oxblood), k.glint('M27.8 10V18M29.6 25V38M11 46L14.6 54'), k.pin(47, 49.5),
  ].join('');
};

// A little almanac open at a month of moons. The thirteenth has been drawn in by hand.
const almanac: RelicDraw = k => {
  const paper = bone;
  let moons = '';
  for (let i = 0; i < 12; i++) {
    const x = (i % 6 < 3 ? 13.4 : 37.6) + (i % 3) * 6.6;
    const y = i < 6 ? 25 : 35;
    const bite = (i / 11) * 5 - 2.5;
    moons += k.inlay(oval(x, y, 2.5), i === 5 || i === 6 ? gilt : bone, 0.7) + (Math.abs(bite) < 0.5 ? '' : k.tone(`M${x} ${y - 2.5}A2.5 2.5 0 0 ${bite > 0 ? 1 : 0} ${x} ${y + 2.5}A${(Math.abs(bite) + 0.6).toFixed(1)} 2.8 0 0 ${bite > 0 ? 0 : 1} ${x} ${y - 2.5}Z`, lacquer, 0.95));
  }
  return [
    k.part('M4 14L30 10L32 12L34 10L60 14V55L34 52L32 54L30 52L4 55Z', k.finish(lapis, 'sapphire')),
    k.part('M7 13Q20 6 32 13Q44 6 57 13V51Q44 45 32 51Q20 45 7 51Z', paper, 1.1),
    k.shade('M32 13Q36 10 40 9.8V46.8Q36 48 32 51Z', 82, 1.1, 0.55), k.line('M32 13V51', 1), k.line('M11 17.6Q20 13 28 17M36 17Q44 13 53 17.6', 1.2, oxblood),
    k.moves(moons, 32, 30), k.fine(k.line('M11 29.6H28M36 29.6H53M11 40H28M36 40H46M11 43H25', 0.55, umber)),
    k.odd(k.line('M49.6 41A3 3 0 1 0 49.8 46.4A3.6 3.6 0 0 1 49.6 41M52 40l1.6 -2M53 43h2', 0.95, oxblood)),
    k.part('M44 5H49V20L46.5 17.4L44 20Z', k.finish(oxblood, 'ruby'), 0.8), k.glint('M9.4 15V26M5.6 18V30'), k.pin(20, 48),
  ].join('');
};

// The Sun in a brass eyepiece, with the planet joined to its edge by a dark thread.
const drop: RelicDraw = k => {
  const metal = k.finish(brass, 'brass');
  let teeth = '';
  for (let i = 0; i < 24; i++) teeth += spin(32, 32, i * 15, k.line('M32 5.4V8', 0.9));
  return [
    k.part('M27 53H37V61H27Z', k.finish(umber, 'wood')), k.part(oval(32, 32, 27.4), metal, 1.4), k.fine(teeth),
    k.inlay(oval(32, 32, 22.8), k.finish(lapis, 'glass'), 1.1), k.shade('M32 9.2A22.8 22.8 0 0 1 54 37A29 29 0 0 0 32 26Z', 40, 1.5, 0.5),
    k.inlay('M10 37A29 29 0 0 1 54 37A22.8 22.8 0 0 1 10 37Z', k.finish(gilt, 'brass'), 0.9), k.tone('M14 41A27 27 0 0 1 50 41A22 22 0 0 1 14 41Z', oxblood, 0.4),
    k.line('M12 32.6L9.8 30M20 28L18.4 24.6M44 28L45.6 24.6M52 32.6L54.2 30', 1, gilt),
    k.odd(k.moves(k.inlay('M29.8 26.4H34.2Q33 30 34.4 32.6A6.4 6.4 0 1 1 29.6 32.6Q31 30 29.8 26.4Z', lacquer, 0.8) + k.glint('M28 37Q28.6 35 30 34.4', 0.9), 32, 27)),
    k.fine(k.line('M32 10V22M32 47V54M10 32H16M48 32H54', 0.45, vellum, 0.8)), k.line('M19 47Q32 52.6 45 47', 0.6, umber),
    k.glint('M8 26Q12 13 24 8M14 21Q18 14.6 24 12'), k.pin(32, 57),
  ].join('');
};

// The augur's crook, cut from ash without a knot. A sparrow has settled in the curl.
const lituus: RelicDraw = k => {
  const ash = k.finish(umber, 'wood');
  const staff = 'M20 60L15.4 58Q22 42 26 27Q30 7 44 6Q57 7 56 19Q54 30 43 29Q35 27 37.6 20Q40 15.6 45 18Q46.6 21 43.4 22.4Q42 25 44 25Q50.6 25 51 18.6Q51 11.4 43.6 11Q34 12 31 28Q27 45 20 60Z';
  return [
    k.moves([
      k.part(staff, ash), k.line('M18.6 57Q26 41 28.6 27Q32 9.6 43 8.4Q53 9 53.4 18Q53 26.4 44.6 27.2', 0.7, vellum), k.shade('M22 58L31 28Q27 45 20 60Z', 60, 1, 0.6),
      k.inlay('M23.4 33.4L30.4 35L29.4 39L22.2 37.4Z', k.finish(gilt, 'brass'), 0.9), k.inlay('M20.4 42L27.6 44L26.4 47.4L19 45.4Z', k.finish(gilt, 'brass'), 0.9), k.fine(k.line('M25.6 34.6L25 37.4M28 35.2L27.4 38M22.6 43.4L22 45.6M25 44L24.4 46.2', 0.6)),
    ].join(''), 18, 58),
    k.odd([
      k.part('M34 12Q34.6 6.4 40 6L43 3.4Q47 3 47.6 6.4L50.6 7.4L47.4 8.6Q46.6 13.4 40 13.6L29 15Z', k.finish(bone, 'bone'), 0.9),
      k.inlay('M36 11Q39 7.6 43 9Q42 12.4 33 13.2Z', oxblood, 0.7), k.line('M45 5.8h.2', 1.1), k.line('M41 13.4V16M43 13V15.4', 0.8),
    ].join('')),
    k.line('M8 14L11 11L14 14M4 24L7 21L10 24M12 32L14.4 29.6L17 32', 1.1), k.part('M12.6 57H23V61.4H12.6Z', k.finish(brass, 'brass'), 1),
    k.glint('M27.4 25Q30 13 38 9.6M20 52L23 45'), k.pin(27, 28),
  ].join('');
};

// The unvarnished front of a viol. The maker's pencil has written one word where nobody would look.
const board: RelicDraw = k => {
  const spruce = k.finish(gilt, 'wood');
  const body = 'M32 4Q46 5 45 16Q43.6 23 48 28Q54 34 53 44Q51 59 32 60Q13 59 11 44Q10 34 16 28Q20.4 23 19 16Q18 5 32 4Z';
  return [
    k.part(body, spruce), k.shade('M40 6Q46.4 9 45 16Q43.6 23 48 28Q54 34 53 44Q51 57 38 59.6Q49 40 40 6Z', 66, 1.5, 0.5),
    k.fine(k.line('M24 8V57M27.4 6V58M36.6 6V58M40 8V57M20.4 30V54M43.6 30V54M16.6 34V49M47.4 34V49', 0.45, umber, 0.8)),
    k.line('M32 7Q43.6 8 42.4 16Q41 24 46 29.6Q51 35 50 44Q48.4 56.4 32 57Q15.6 56.4 14 44Q13 35 18 29.6Q23 24 21.6 16Q20.4 8 32 7Z', 0.8),
    k.inlay(oval(32, 33, 6.8), lacquer, 1.1), k.line(oval(32, 33, 9), 0.8, oxblood), k.line(oval(32, 33, 8), 0.5, bone),
    k.line('M20 38Q17 40 19.4 43Q22 46 19 50M44 38Q47 40 44.6 43Q42 46 45 50', 1.9), k.line('M20 38h.1M19 50h.1M44 38h.1M45 50h.1', 3),
    k.moves(k.line('M30.4 8V51M33.6 8V51', 0.7, vellum) + k.part('M23.6 49H40.4L38.6 53.4H25.4Z', k.finish(umber, 'wood'), 0.9), 32, 30),
    k.odd(k.line('M29.4 33.4Q30 31 31 33.4T33 33.4T35 32.6M29.6 35.8H33.4', 0.8, bone)), k.glint('M22 13Q23.6 8.6 28 7.4M14.6 38Q14 46 18 51'), k.pin(32, 13),
  ].join('');
};

// A clay lamp, brim full. The handle is a sleeping cat, or a potter's idea of one.
const lamp: RelicDraw = k => {
  const clay = k.finish(oxblood, 'wood');
  return [
    k.part('M20 50H42L46 58H16Z', clay), k.line('M18 55H44', 0.7, bone),
    k.part('M8 36Q10 29 25 28Q40 27 46 30Q53 32 60 27L61 33Q54 44 45 47Q39 52 27 52Q11 51 8 36Z', clay), k.shade('M44 31Q53 33 60 28L61 33Q54 44 45 47Q39 52 30 52Q42 44 44 31Z', 52, 1.5, 0.55),
    k.inlay(oval(27, 34, 16, 5.4), vellum, 1), k.inlay(oval(27, 34.6, 13.6, 4), k.finish(gilt, 'brass'), 0.8), k.line('M17 34Q22 32.4 27 33.4', 0.9, bone),
    k.fine(k.line('M13 43Q20 47.6 28 47.6T42 43.4M16 41.4l1.6 2.6M22 43.6l1 2.8M28 44.2v2.8M34 43.6l-1 2.8M40 41.6l-1.4 2.4', 0.6, bone)),
    k.moves(k.part('M55 28Q48.6 21 54 14.6Q55 9.6 53 5Q62.6 11.6 61 20.4Q60.4 26 55 28Z', gilt, 1) + k.inlay('M55.4 27Q52.6 22 56.4 16.6Q59.4 22 55.4 27Z', bone, 0.5), 56, 28),
    k.odd([
      k.part('M3 38Q1 27 8 22.6Q15 20 18 26Q18.6 31 13 33Q9 35 10 40Q6 42.6 3 38Z', k.finish(umber, 'wood'), 1), k.inlay('M8.6 23.6L8 17.6L12 21L16 18L17.6 24.6Q17.6 29 13 29Q8.6 28.6 8.6 23.6Z', umber, 0.9),
      k.line('M10.4 25.2Q11.4 26.2 12.4 25.2M14 25.2Q15 26.2 16 25.2M13.2 27h.1', 0.7, bone), k.line('M4.4 34Q8 32 7 28', 0.7, vellum),
    ].join('')),
    k.glint('M12 40Q14 45 19 47.6M22 54H28'), k.pin(33, 54),
  ].join('');
};

// A small hammer and the stone it has just opened. The crystals inside are not all the same color.
const hammer: RelicDraw = k => {
  const steel = k.finish(vellum, 'silver');
  const rind = k.finish(umber, 'wood');
  return [
    k.part('M34 43Q35 33 46 32Q59 33 60 45Q59 58 46 59Q35 57 34 43Z', rind), k.inlay('M38 45Q39 37 47 36.4Q56 37.4 56.4 46Q55 54.6 47 55Q39 54 38 45Z', bone, 1),
    k.odd([
      k.inlay('M39 46L44 43.6L46 46L43 49.6Z', lapis, 0.7), k.inlay('M44 38L47.4 43L50.4 37.4Z', oxblood, 0.7), k.inlay('M55.6 43L50 45L53.4 50.4Z', verdigris, 0.7), k.inlay('M43 54L46.4 48.6L50 54Z', gilt, 0.7),
      k.inlay('M46 46L47.4 43L50 45L49.4 48.4L46.4 48.6Z', lacquer, 0.6),
    ].join('')),
    k.fine(k.line('M36.4 38l-1 -1M57 38l1 -1M58 50l1.2 .8M41 56l-.8 1.4', 0.7, bone)),
    k.moves([
      k.part('M27.6 21L17 36L6 55Q8 60 12.6 58.6L25 39L34 25Z', rind), k.line('M28 26L10 56', 0.7, vellum),
      k.part('M12 12L20 5L42 20L45 28L37 30L15 18Z', steel), k.inlay('M12 12L20 5L24 8L16.6 18.8L15 18Z', k.finish(brass, 'brass'), 0.9), k.shade('M24 21L42 20L45 28L37 30Z', 30, 1.2, 0.6), k.line('M20 14L38 25.6', 0.7),
    ].join(''), 10, 56),
    k.line('M46 28L49 23M51 30L56 26M43 25', 1.2, gilt), k.glint('M16 11L20 8M28 13L38 20M12 51L17 42'), k.pin(30, 18.5),
  ].join('');
};

// A thick little book with a beast tooled on the cover. Its tail has come out over the edge.
const bestiary: RelicDraw = k => {
  const hide = k.finish(oxblood, 'ruby');
  const gold = k.finish(gilt, 'brass');
  return [
    k.part('M13 8L49 5L56 11L57 55L20 60L12 54Z', k.finish(bone, 'bone')), k.line('M50 8L51 56M52.4 9.6L53.4 55.4M54.4 10.6L55.4 55M20 57L56 52.6M18 56L56 50.6', 0.5, umber),
    k.part('M10 9Q10 6.6 13 6.4L46 4.4Q49 4.4 49 7L50 51Q50 53.6 47 54L15 58Q11 58 11 55Z', hide), k.shade('M38 5L49 7L50 51L40 55Z', 58, 1.6, 0.45),
    k.line('M17 6.6L18.4 57', 1.2), k.line('M22 11L45 9.6L46 48L23.4 51Z', 1.6), k.line('M22 11L45 9.6L46 48L23.4 51Z', 0.8, gilt),
    k.fine(k.line('M11 15H16.6M11 26H17M11 38H17.4M11 49H17.8', 1.4, gilt)),
    k.moves([
      k.inlay('M27 42Q25 34 29 30L34 28.6Q40 29.6 41 36L42 43H38L37 38H32L31.4 43Z', gold, 0.9),
      k.inlay('M24.6 25L28 21L32.4 22L33.4 27L30 31.6L25.6 30Z', gold, 0.8), k.inlay('M33 29L31.6 20L30 15.6L33.6 18L36.4 17.6L39 14.6L38.6 20L37 29Z', bone, 0.8),
      k.line('M27.4 25.6h.2M33.8 21.4h.2M36.6 21.2h.2', 1), k.line('M26 28.4H28M34.6 25H36', 0.6),
    ].join(''), 34, 36),
    k.odd(k.line('M40 34Q47 33 45.6 27Q44 21.6 49 19.4Q55 18.6 56.4 23', 3.6) + k.line('M40 34Q47 33 45.6 27Q44 21.6 49 19.4Q55 18.6 56.4 23', 2, verdigris) + k.inlay('M53.6 22.6L57 20.6L60 24L57.6 28.6L54.4 26.6Z', verdigris, 0.8) + k.line('M56.6 24h.2', 1, gilt) + k.line('M57.6 28.4L58.4 31M58.2 28.6L60 30.4', 0.6, oxblood)),
    k.part('M47 40H54V45H47Z', k.finish(brass, 'brass'), 0.9), k.glint('M13 10L14 22M25 12.6L34 12'), k.pin(35, 53),
  ].join('');
};

export const DRAWINGS: Partial<Record<RelicId, RelicDraw>> = {
  'the-stylite': stylite,
  'the-plain-habit': habit,
  'the-illuminated-page': page,
  'the-drained-flask': flask,
  'the-tarocchi': tarocchi,
  'the-touchstone': touchstone,
  'torricellis-tube': tube,
  'the-moon-almanac': almanac,
  'the-black-drop': drop,
  'the-lituus': lituus,
  'the-sounding-board': board,
  'the-full-lamp': lamp,
  'the-assayers-hammer': hammer,
  'the-bestiary': bestiary,
};
