import { INK } from '../palette';
import type { RelicDraw } from './kit';

const { lacquer, umber, brass, gilt, bone, vellum, verdigris, oxblood, lapis } = INK;
const oval = (x: number, y: number, a: number, b = a) =>
  `M${x-a} ${y}a${a} ${b} 0 1 0 ${a*2} 0a${a} ${b} 0 1 0 -${a*2} 0Z`;

// A chipped piece of Baltic amber. The trapped bee still beats its wings.
const resin: RelicDraw = k => {
  const lump = 'M8 39L11 24L18 17L20 12L35 6L45 10L53 22L56 40L49 52L34 58L22 55L12 49Z';
  return [
    k.part(lump, brass),
    k.tone('M8 39L16 43L26 50L45 46L53 32L51 20L56 40L49 52L34 58L22 55L12 49Z', oxblood, .65),
    k.shade('M11 46L24 51L44 48L54 34L56 41L49 52L34 58L22 55Z', 55, 1.23, .8),
    k.inlay('M14 37L17 22L24 15L36 10L44 14L49 28L45 44L29 49L19 45Z', gilt, .58),
    k.tone('M14 37L26 20L44 14L36 10L24 15L17 22Z', bone, .7),
    k.line('M11 24L17 22M20 12L24 15M36 10L35 6M44 14L45 10M49 28L53 22M45 44L49 52M29 49L34 58M19 45L12 49', .68, umber),
    k.odd([
      k.line('M31 32L26 34L21 31M34 32L32 39L35 41M35 29L40 32L42 36M36 25Q38 19 41 20M37 26Q44 23 43 26', 1),
      k.inlay('M20 41Q22 30 30 30Q36 32 31 38Q27 42 20 41Z', brass, 1.25),
      k.line('M24 34Q24 38 28 40M27 32Q27 36 31 38', 1.9),
      k.inlay(oval(32,30,3.9), lacquer),
      k.inlay(oval(36,26,2.8), umber),
      k.moves(k.inlay('M31 29C10 27 24 12 29 23ZM33 31C37 48 49 36 39 33Z', bone, 1)
        + k.fine(k.line('M30 28L23 23M35 32L41 36M26 25L26 22', .56)), 32,30),
      k.glint('M36 25h.6M31 30h.6'),
    ].join('')),
    k.fine(k.line(oval(39,17,1.2)+oval(20,28,.7)+oval(39,42,1)+oval(37,44,.4), .52, umber)),
    k.glint('M15 34L18 23L24 17M27 15L32 13M31 47L36 46M22 51L25 52', 1.6),
    k.pin(40,10),
  ].join('');
};

// Three claw feet and a coal bed. One tongue of fire has a salamander's head.
const brazier: RelicDraw = k => {
  const bronze = k.finish(brass, 'brass');
  const bowl = 'M10 29C12 52 51 54 54 29Q32 35 10 29Z';
  return [
    k.part('M29 41H35L34 53L36 55H28L30 53Z', umber),
    k.part('M16 37L23 40Q17 45 17 53Q22 59 11 57Q8 54 13 52Z', bronze),
    k.part('M48 37L41 40Q47 45 47 53Q42 59 53 57Q56 54 51 52Z', bronze),
    k.line('M13 57L14 55M16 57V55M48 57V55M51 57L50 55M15 48L18 40M49 48L46 40', .8),
    k.part(bowl, bronze),
    k.shade('M15 38Q34 46 43 31L54 29Q48 55 15 38Z', 57, 1.2, .8),
    k.inlay('M13 35Q32 41 51 35L49 39Q32 45 15 39Z', oxblood),
    k.fine(k.line('M18 38L21 40L24 38L27 41L30 39L33 41L36 39L39 40L42 38L45 39L48 37', .72, gilt)),
    k.part('M7 27Q32 21 57 27L55 32Q32 38 9 32Z', bronze),
    k.inlay(oval(32,28,23,4), lacquer),
    k.moves([
      k.part('M17 30Q10 25 15 15Q16 21 22 21C18 12 28 12 26 4Q37 10 32 19Q42 15 39 7Q49 13 44 23Q49 23 51 16Q56 25 46 30Q32 34 17 30Z',oxblood,1.15),
      k.inlay('M22 31Q16 27 17 22L24 26Q22 20 28 14Q26 20 32 24Q40 20 41 15Q44 21 39 27L47 24L42 31Q32 33 22 31Z',brass,.76),
      k.odd(k.inlay('M27 31Q35 29 29 26L26 26L25 23Q38 22 36 29L40 28L38 31Z',gilt,.8)+k.line('M28 24h.2',1)),
      k.glint('M22 18L25 14M35 20L39 17M21 28L23 29'),
    ].join(''),32,31),
    k.line('M14 31Q32 34 50 31', 1.1),
    k.glint('M11 33L21 34M15 36L20 37M15 50L16 46M25 44L29 45',.84),
    k.pin(10,29),
  ].join('');
};

// A little atlas of the heavens bound in red leather. The last star is sewn to the bookmark.
const polymath: RelicDraw = k => {
  const pages = 'M7 20Q21 14 32 23Q43 14 57 20L59 49Q44 45 34 53H30Q20 46 5 49Z';
  return [
    k.part('M6 22L32 27L58 22L61 52Q48 49 36 55Q32 59 28 55Q16 50 3 52Z',oxblood),
    k.part(pages,vellum),
    k.shade('M6 42L32 48L58 42L59 49Q45 45 34 53H30Q20 46 5 49Z',68,1.16,.6),
    k.line('M7 47Q21 44 31 51M34 51Q44 44 57 47',.66),
    k.inlay('M8 17Q21 11 32 22Q43 12 56 17L58 45Q42 41 32 50Q21 41 6 45Z',bone,1.2),
    k.tone('M25 17L32 22L38 18L34 48L32 50L29 48Z',umber,.25),
    k.line('M32 22V50M9 42Q18 39 27 44M36 45Q45 39 55 42',.72),
    k.inlay(oval(19,30,8.8), lapis,.85),
    k.fine(k.line('M12 32L17 26L21 32L25 29M18 34L20 36L24 34',.55,bone)
      + k.line('M10 20Q20 16 28 23M36 24Q43 19 53 20M37 28Q45 23 53 24M37 31Q45 26 51 27M37 34Q44 30 54 30M37 37Q44 33 54 33M37 40Q44 36 50 36',.85)),
    k.line('M12 32h.1M17 26h.1M21 32h.1M25 29h.1M18 34h.1M24 34h.1',1.7,gilt),
    k.odd(k.line('M19 39Q22 43 19 54',1.4,oxblood)+k.part('M19 51L20 55L24 56L20 57L19 61L18 57L14 56L18 55Z',gilt,.8)),
    k.moves([
      k.part('M40 33C39 21 43 9 60 4Q60 12 55 16L51 17L55 18L49 23L45 24L48 25Z', verdigris),
      k.shade('M40 32L60 4Q58 16 49 23L45 24L48 25Z',-22,1.4,.64),
      k.line('M36 41Q44 23 57 8',2.1), k.line('M37 39Q44 23 57 8',.95,gilt),
      k.glint('M43 21L46 15M48 13L53 9'),
    ].join(''),36,41),
    k.pin(11,17),
  ].join('');
};

// A Roman rain tank. The lowest mark on the gauge is a tiny fish.
const cistern: RelicDraw = k => {
  const stone = k.finish(vellum, 'bone');
  const wall = 'M10 28H54L52 48C49 59 15 59 12 48Z';
  return [
    k.part('M11 45Q32 40 53 45L56 51C51 62 13 62 8 51Z',vellum),
    k.line('M10 51C20 60 44 60 54 51',.78),
    k.part(wall,stone),
    k.line('M11 37C18 45 46 45 53 37M12 43C21 52 44 51 53 43M18 35V41M33 37V43M46 35V41M24 43V48M39 43V48M15 41L16 46M50 40V46M19 47V53M32 50V56M45 48V53'),
    k.shade('M10 30H54L52 49L45 54L38 55Q44 50 42 38L11 37Z',55,1.15,.78),
    k.fine(k.line('M14 44l1 .4M20 45l2 .6M26 51l3 .4M35 45h2M40 51l2 -.4M26 39h3M14 38l1 .5',.65,umber)),
    k.part('M7 25H57V30C55 42 9 42 7 30Z',brass),
    k.part(oval(32,25,25,9),vellum),
    k.inlay(oval(32,25,21,6.6),umber),
    k.inlay('M12 27C18 21 46 21 52 27C47 33 17 33 12 27Z',lapis,.7),
    k.line('M9 29L13 28M18 33L20 30M32 35V32M46 33L44 30M55 28L51 27M10 20L14 22M52 20L49 22'),
    k.glint('M14 27L19 26M23 29L31 30M40 26H47M14 34L22 36'),
    k.part('M32 21V12L38 6L46 8L49 12V24L44 25L43 16L40 15L39 22Z',verdigris),
    k.line('M34 14L39 10L44 11L46 14L47 23M44 18L49 17'),
    k.inlay(oval(35,20,4.6,2.6),brass),
    k.moves(k.inlay('M33 20H37C40 23 33 24 36 27H30C35 24 31 23 33 20Z',lapis,.72)
      + k.glint('M34 21Q36 22 33 25M29 27Q32 29 37 27',1),35,20),
    k.part('M19 12L24 11L25 29L20 28Z',brass),
    k.line('M20 15H23M20 18H22M20 21H24M21 24H23',.75),
    k.odd(k.inlay('M19 28L22 27Q25 25 28 27Q25 30 22 28L19 30Z',gilt,.6)+k.line('M26 27h.1',.8)),
    k.pin(42,8),
  ].join('');
};

// The wake bends a fallen leaf back toward the stern.
const wake: RelicDraw = k => {
  const wood = k.finish(umber,'wood');
  const waves = 'M4 47Q11 41 19 45T35 45T51 45L60 44L54 49L58 51Q51 56 43 53T26 54Q19 58 11 53L16 50Z';
  return [
    k.part(waves,lapis,1),
    k.glint('M7 47Q12 45 16 47M21 50Q28 53 34 49M31 53Q39 49 44 51M47 50L53 48M18 54H21'),
    k.part('M15 36Q36 43 60 32L52 45Q39 54 22 47Z',wood),
    k.inlay('M15 36Q36 43 60 32L58 36Q38 46 17 40Z',brass),
    k.line('M22 43Q40 47 55 40M26 47Q37 50 49 45',.75,gilt),
    k.part('M34 40L32 7L34 6L37 40Z',brass,1),
    k.moves([
      k.part('M32 7L34 37Q21 32 9 35Q26 25 32 7Z',bone,1.05),
      k.shade('M10 35Q28 31 32 8L34 37Q23 33 10 35Z',44,1.3,.55),
      k.part('M36 10Q51 14 56 30Q48 28 37 36Q45 23 36 10Z',oxblood,1.05),
      k.inlay('M40 15Q46 19 49 30L44 32Q45 24 40 15Z',vellum,.55),
      k.part('M33 6Q26 2 22 6L17 5L21 9L17 12Q26 13 33 8Z',oxblood,.88),
      k.fine(k.line('M32 16Q28 29 19 32M38 11L58 33M31 11L12 35',.58)),
    ].join(''),35,38),
    k.odd(k.part('M6 36C9 29 13 40 15 40Q7 44 6 36Z',verdigris,.87)+k.line('M8 37L17 42',.78)),
    k.glint('M23 9L27 7M47 18L50 22M24 39H31',.86),
    k.pin(34,9),
  ].join('');
};

// A double-bitted key. The two cuts interlock when turned through half a circle.
const key: RelicDraw = k => {
  const gold = k.finish(brass,'brass');
  const bow = 'M31 25C40 9 24 2 18 10C10 7 4 16 9 22C4 30 15 38 25 31L29 33L33 29Z';
  const shaft = 'M24 29L29 24L57 52L57 56L53 57Z';
  return [
    k.moves([
      k.part('M38 36L49 25L54 30L51 33L54 36L57 33L60 36L49 47Z',gold),
      k.part('M36 38L25 49L30 54L33 51L36 54L33 57L36 60L47 49Z',gold),
      k.line('M42 36L49 29L51 31M36 42L29 49L31 51M45 39L50 34M39 45L34 50'),
      k.shade('M27 50L39 38L47 46L36 60L33 57L36 54L33 51L30 54Z',51,1.31),
      k.part(shaft,gold),
      k.line('M28 30L54 56M56 52L52 56',.92),
      k.glint('M33 30L53 50',1.4),
      k.part('M29 37Q27 33 36 28L39 31L32 39Z',verdigris),
      k.part('M27 35Q29 29 35 27L36 29L29 37Z',gilt,1),
      k.part('M46 52Q48 48 52 46L54 48Q50 50 48 54Z',gilt,1),
    ].join(''),29,29),
    k.part(bow,gold),
    k.shade('M8 24Q17 33 32 21L31 26L33 29L29 33L25 31Q10 39 8 24Z',48,1.2,.7),
    k.inlay('M13 20Q10 13 18 14Q21 18 18 19Q15 22 13 20ZM21 15C27 8 32 18 25 23Z',umber,1),
    k.inlay('M15 23C11 30 20 32 23 25Z',umber,1),
    k.odd(k.inlay('M19 19L25 18L28 22L23 28L18 25Z',k.finish(lapis,'sapphire'))
      + k.line('M20 20L24 21L23 26M24 21L27 22',.7,bone)),
    k.glint('M10 18Q11 12 16 12M22 10Q26 8 29 13M12 28L15 30'),
    k.pin(25,10),
  ].join('');
};

// Half carved bone and half blue glass. In the optician's lens is a second, smaller face.
const mask: RelicDraw = k => {
  const ivory = k.finish(bone,'bone');
  const gold = k.finish(brass,'brass');
  const face = 'M12 18Q16 5 33 6Q52 6 53 23L49 37Q47 50 34 59L29 58Q17 50 15 37Z';
  const glass = 'M33 6Q52 6 53 23L49 37Q47 50 34 59L31 58L32 46L35 40L31 36Z';
  return [
    k.part('M17 23Q2 13 6 29L12 36L8 42L4 39L6 53Q17 48 14 37L10 26L16 32Z',oxblood),
    k.part('M50 24Q61 12 60 30L56 39L60 45L56 54Q49 50 54 34L56 25L50 30Z',oxblood),
    k.fine(k.line('M7 22Q6 26 10 31M7 49L11 43M57 23Q61 27 56 35M55 45L57 47',.74,gilt)),
    k.part(face,ivory),
    k.inlay(glass,k.finish(lapis,'sapphire')),
    k.shade('M12 20L19 32L20 41L31 56L30 59L17 47ZM51 25L43 38L39 49L32 58L50 49Z',58,1.14,.75),
    k.inlay('M13 18Q24 20 32 13Q44 20 52 17L50 13Q39 14 32 8Q27 14 15 14Z',gold,.85),
    k.inlay('M17 28Q23 21 29 31Q22 34 17 28Z',lacquer),
    k.line('M16 25Q21 19 29 25M19 34L24 35L28 33M31 29L28 39L32 41L36 39',1.15),
    k.inlay('M25 46L30 44L32 45L34 44L39 46Q32 53 25 46Z',oxblood,.88),
    k.line('M27 46H37M29 52Q32 50 35 52',.7),
    k.inlay('M47 31L52 49L49 51L44 32Z',gold),
    k.moves([
      k.inlay(oval(42,28,10.4),gold,1.25),
      k.inlay(oval(42,28,8.1),k.finish(verdigris,'glass'),1.1),
      k.odd(k.inlay('M37 25Q42 21 47 25L45 31L42 34L39 31Z',bone,.8)
        + k.line('M39 27L41 28M45 27L43 28M41 31H43',1)),
      k.glint('M36 27Q37 22 42 21M46 33L48 30',1.6),
    ].join(''),42,28),
    k.fine(k.line('M36 39L40 43L44 39M37 51L42 46M36 15L42 16M20 39L23 41',.75,gilt)),
    k.glint('M17 18L25 16M24 36L21 35M48 38L50 45M30 47H33'),
    k.pin(32,9),
  ].join('');
};

export const DRAWINGS = {
  'amber-resin': resin,
  'the-pyre': brazier,
  'the-polymath': polymath,
  'the-reservoir': cistern,
  'the-wake': wake,
  'the-reversal': key,
  'the-doppelganger': mask,
};
