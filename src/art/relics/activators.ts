/*
 * Relics that answer a formation: the Peacock's Tail, Solomon's Circle, Homer's Golden Chain, the Plumb
 * Line, the Twin Cupels, the Mended Vessel, the Moneychanger, the Pontifex, the Iris Glass, the Athanor,
 * the Grafting Knife, the Rebis and the Tetraktys.
 */
import type { RelicId } from '../../game/types';
import { INK } from '../palette';
import type { RelicDraw } from './kit';

const { lacquer, umber, vellum, bone, brass, gilt, oxblood, lapis, verdigris } = INK;
const oval = (x: number, y: number, a: number, b = a) =>
  `M${x - a} ${y}a${a} ${b} 0 1 0 ${2 * a} 0a${a} ${b} 0 1 0 ${-2 * a} 0Z`;
const n = (v: number) => Math.round(v * 100) / 100;
const spin = (x: number, y: number, degrees: number, svg: string) => `<g transform="rotate(${degrees} ${x} ${y})">${svg}</g>`;

// A fan of feathers rising from the neck of a flask. One eye has not opened.
const peacock: RelicDraw = k => {
  const inks = [oxblood, verdigris, lapis, gilt, oxblood, verdigris, lapis];
  const feather = (i: number) => {
    const eye = i === 5 ? k.odd(k.line('M28.6 14Q32 16.6 35.4 14M30 15.4L29.4 17M34 15.4L34.6 17', 0.9))
      : k.inlay(oval(32, 13.4, 3, 3.8), inks[(i + 2) % 7], 0.7) + k.inlay(oval(32, 14.4, 1.4, 1.8), lacquer, 0.3);
    return spin(32, 46, -43.5 + i * 14.5, [
      k.part('M32 46Q29 32 26.4 19Q25.4 8.4 32 6.4Q38.6 8.4 37.6 19Q35 32 32 46Z', inks[i], 1),
      k.inlay(oval(32, 13.6, 4.7, 5.9), bone, 0.7), eye,
      k.fine(k.line('M32 21V41M32 26L28.6 22M32 26L35.4 22M32 31L29.4 27M32 31L34.6 27M32 36L30.4 33M32 36L33.6 33', 0.55, bone)),
    ].join(''));
  };
  const flask = 'M27 38H37V43Q45 46 45 52Q44 59 32 59Q20 59 19 52Q19 46 27 43Z';
  return [
    k.moves([0, 6, 1, 5, 2, 4, 3].map(feather).join(''), 32, 46),
    k.part(flask, k.finish(vellum, 'glass')),
    k.tone('M20 51Q32 48 44 51Q44 58 32 58Q21 58 20 51Z', oxblood, 0.7),
    k.line('M20 51Q32 54 44 51', 0.7), k.shade('M37 44Q45 47 44 53Q42 58 34 59Q40 53 37 44Z', 60, 1.3, 0.6),
    k.part('M25.6 36H38.4V39.4H25.6Z', k.finish(brass, 'brass'), 0.9),
    k.glint('M22.6 50Q23 47.4 26 46M24 55L27 56.6'), k.pin(32, 47),
  ].join('');
};

// A bronze disk with the double circle and the star of two triangles. The gate at the edge stands open.
const circle: RelicDraw = k => {
  const bronze = k.finish(brass, 'brass');
  const at = (deg: number, r: number) => `${n(32 + r * Math.sin(deg * Math.PI / 180))} ${n(32 - r * Math.cos(deg * Math.PI / 180))}`;
  const tri = (turn: number, r: number) => `M${at(turn, r)}L${at(turn + 120, r)}L${at(turn + 240, r)}Z`;
  const signs = [
    'M-1.6 1.6L0 -1.8L1.6 1.6Z', 'M-1.6 -1.6H1.6M0 -1.6V1.8', 'M-1.7 0a1.7 1.7 0 1 0 3.4 0a1.7 1.7 0 1 0 -3.4 0', 'M0 -2V2M-1.6 0H1.6',
    'M-1.6 -1.4Q0 1.8 1.6 -1.4M0 0V2', 'M-1.6 1.6V-1.6L1.6 1.6V-1.6', 'M-1.6 -1.6L1.6 1.6M1.6 -1.6L-1.6 1.6', 'M-1.5 -1.7V1.7M1.5 -1.7V1.7M-1.5 0H1.5',
  ];
  const ring = signs.map((d, i) => `<g transform="translate(${at(i * 45 + 22.5, 21.6)}) rotate(${i * 45 + 22.5})">${k.line(d, 0.85)}</g>`).join('');
  return [
    k.part(oval(32, 32, 26), bronze, 1.4),
    k.inlay(oval(32, 32, 23.8), vellum, 0.7), k.shade('M32 8A24 24 0 0 1 32 56A30 30 0 0 0 32 8Z', 48, 1.5, 0.4),
    ring, k.inlay(oval(32, 32, 18.6), k.finish(umber, 'wood'), 1),
    k.moves([
      k.line(tri(0, 17.4), 3.6), k.line(tri(0, 17.4), 1.9, gilt), k.line(tri(180, 17.4), 3.6), k.line(tri(180, 17.4), 1.9, bone),
      k.line(`M${at(-60, 17.4)}L${at(-30, 10)}`, 1.9, gilt),
    ].join(''), 32, 32),
    k.inlay(oval(32, 32, 5.4), bronze, 0.9), k.inlay(oval(32, 32, 3), oxblood, 0.6), k.glint('M30.6 31L32 30'),
    k.odd([k.tone('M28.6 55.6L29.4 50H34.6L35.4 55.6L34.8 58.6H29.2Z', lacquer, 1), k.line('M29.4 50L28 58M34.6 50L38.6 57', 1.4, gilt)].join('')),
    k.glint('M9.6 26Q12 14 23 8.6M12 45L14 48'), k.pin(32, 9),
  ].join('');
};

// Five links from a ceiling hook, gold to iron. The fourth is a serpent biting its tail.
const chain: RelicDraw = k => {
  const gold = k.finish(gilt, 'brass');
  const link = (x: number, y: number, tilt: number, ink: string) => spin(x, y, tilt, [
    k.part(`M${x - 6.2} ${y - 5}a6.2 6.2 0 0 1 12.4 0v10a6.2 6.2 0 0 1 -12.4 0ZM${x - 2.8} ${y - 5}v10a2.8 2.8 0 0 0 5.6 0v-10a2.8 2.8 0 0 0 -5.6 0Z`, ink, 1),
    k.fine(k.line(`M${x + 4.6} ${y - 4}V${y + 5}M${x - 4.6} ${y + 1}V${y + 5}`, 0.5)), k.glint(`M${x - 4.7} ${y - 5}Q${x - 4} ${y - 9} ${x} ${y - 9.6}`, 0.9),
  ].join(''));
  const edge = (x: number, y: number) => k.part(`M${x - 2} ${y - 6.6}Q${x} ${y - 8} ${x + 2} ${y - 6.6}V${y + 6.6}Q${x} ${y + 8} ${x - 2} ${y + 6.6}Z`, gold, 0.95)
    + k.line(`M${x + 0.6} ${y - 5}V${y + 5}`, 0.5, umber);
  return [
    k.part('M20 5H44V9H20Z', k.finish(umber, 'wood')), k.line('M23 7H29M33 7H41', 0.5, vellum),
    k.line('M32 9V13', 3), k.line('M32 9V13', 1.4, gilt),
    k.moves([
      edge(32, 25), link(32, 17, 0, gold), link(32, 34, 0, gold), edge(32, 43),
      k.odd([
        k.part('M24.6 51.6A8.2 7 0 1 1 30 57.8L30.8 54.9A5 4 0 1 0 27.7 51.4Z', verdigris, 1),
        k.inlay('M23 50.6L25.6 47.6L29.2 50.2L28.6 53.4L25 53.6Z', verdigris, 0.8), k.line('M26 50.8h.4', 1.3, gilt),
        k.fine(k.line('M30 46.6L31 49M35 46.8L34 49.4M39.4 50L36.8 51M38.6 55L36.2 53.4M34.4 57.6L33.6 55', 0.55, bone)),
      ].join('')),
    ].join(''), 32, 9),
    k.tone('M36 34h3v5q0 3 -3 4Z', umber, 0.35), k.pin(25, 7),
  ].join('');
};

// A brass bob on its string beside a mason's square. The string is knotted where it once broke.
const plumb: RelicDraw = k => {
  const metal = k.finish(brass, 'brass');
  const oak = k.finish(umber, 'wood');
  return [
    k.part('M10 6H54V12H17V58H10Z', oak), k.line('M12 8H52M12 11V56', 0.55, vellum),
    k.fine(k.line('M20 12v-2.4M25 12v-1.6M30 12v-2.4M40 12v-2.4M45 12v-1.6M50 12v-2.4M17 18h-2.4M17 24h-1.6M17 30h-2.4M17 36h-1.6M17 42h-2.4M17 48h-1.6', 0.6, gilt)),
    k.shade('M17 12H22L17 18Z', 45, 1.2, 0.6),
    k.moves([
      k.line('M35 12V34', 1.8), k.line('M35 12V34', 0.8, bone),
      k.odd(k.inlay('M32.6 21.6Q35 19.4 37.4 21.6Q38.4 23.6 35 24.4Q31.6 23.6 32.6 21.6Z', bone, 0.8) + k.line('M37 23L40 25.6M37 22L40.4 21.4', 0.8)),
      k.part('M31.6 33H38.4V36.6L43 40V46L35 60L27 46V40L31.6 36.6Z', metal),
      k.inlay('M27 40H43V43.4H27Z', gilt, 0.7), k.shade('M36 36L43 40V46L35 60Z', 62, 1.2, 0.65),
      k.line('M29 46.4H41M32 36.6H38', 0.65), k.fine(k.line('M31 41.7H33M35 41.7H37M39 41.7H41', 0.6)),
      k.glint('M29.6 41V45L33 52'),
    ].join(''), 35, 12),
    k.part('M31 9.4H39V14.4H31Z', metal, 0.9), k.pin(47, 9),
  ].join('');
};

// Two bone-ash cups on a tray. A bead of silver has settled in one, and a bead of gold in the other.
const cupels: RelicDraw = k => {
  const ash = k.finish(bone, 'bone');
  const cup = (x: number, y: number, bead: string) => [
    k.part(`M${x - 12} ${y}Q${x} ${y - 7} ${x + 12} ${y}L${x + 8.6} ${y + 17}Q${x} ${y + 20.6} ${x - 8.6} ${y + 17}Z`, ash),
    k.shade(`M${x + 2} ${y + 4}L${x + 12} ${y}L${x + 8.6} ${y + 17}Q${x + 5} ${y + 19} ${x} ${y + 19}Z`, 58, 1.3, 0.6),
    k.inlay(oval(x, y, 12, 4.8), vellum, 1), k.inlay(oval(x, y + 0.7, 8.6, 3), umber, 0.7),
    k.tone(oval(x + 2, y + 1.4, 5.6, 1.6), lacquer, 0.6),
    k.moves(k.inlay(oval(x - 1, y - 1.2, 3.7, 3.4), bead, 0.9) + k.glint(`M${x - 3} ${y - 2}Q${x - 2.4} ${y - 3.6} ${x - 1} ${y - 3.6}`), x, y),
    k.fine(k.line(`M${x - 8.4} ${y + 8}Q${x - 4} ${y + 10} ${x} ${y + 10}M${x - 6} ${y + 14}L${x - 4} ${y + 14.6}`, 0.5)),
  ].join('');
  return [
    k.part('M5 47L12 41H52L59 47L55 55H9Z', k.finish(brass, 'brass')), k.line('M9 48H55M11 52H53', 0.7),
    k.shade('M36 41H52L59 47L55 55H42Z', 50, 1.4, 0.5),
    cup(20, 28, k.finish(vellum, 'silver')), cup(44, 28, k.finish(gilt, 'brass')),
    k.odd(k.line('M44 35.6V43M40.4 36.6Q44 33.4 47.6 36.6M41 40.4H47', 1.1, oxblood)),
    k.glint('M8 47L12.4 43.4M11 32L13 40M35 32L36.6 39'), k.pin(32, 48),
  ].join('');
};

// A bowl joined with gold. One small chip in the rim was left as it was.
const vessel: RelicDraw = k => {
  const clay = k.finish(lapis, 'sapphire');
  const seam = 'M20 21L25 30L21 37L27 45L25 53M25 30L36 32L42 23M36 32L41 41L51 38M41 41L38 52';
  return [
    k.part('M23 51H41L44 58H20Z', clay), k.line('M22 55H42', 0.7, gilt),
    k.part('M7 21Q32 11 57 21Q56 44 40 53H24Q8 44 7 21Z', clay),
    k.shade('M42 22L57 21Q56 44 40 53H33Q46 40 42 22Z', 58, 1.4, 0.6),
    k.inlay(oval(32, 21, 25, 6.4), vellum, 1), k.inlay(oval(32, 21.6, 21.6, 4.6), umber, 0.8),
    k.tone('M12 22Q32 29 52 22Q46 26.4 32 26.2Q18 26.4 12 22Z', bone, 0.4),
    k.moves(k.line(seam, 2.7) + k.line(seam, 1.4, gilt), 32, 36),
    k.fine(k.line('M12 32Q13 38 17 43M47 45Q51 41 52.6 36', 0.6, bone)),
    k.odd(k.inlay('M44 15.4L49 16.6L46.8 20L43.6 19Z', lacquer, 0.6) + k.line('M43 15.2L43.6 19L46.8 20L50 17', 0.8, bone)),
    k.glint('M11 25Q12 32 15 37M12 19Q17 16.6 24 15.8'), k.pin(30, 56),
  ].join('');
};

// A folding bench with scales on it and foreign coins in a row. One coin has been bitten.
const changer: RelicDraw = k => {
  const oak = k.finish(umber, 'wood');
  const metal = k.finish(brass, 'brass');
  const pan = (x: number) => k.line(`M${x} 17L${x - 7} 29M${x} 17L${x + 7} 29`, 0.8) + k.part(`M${x - 8.4} 29H${x + 8.4}Q${x + 6} 34.6 ${x} 34.6Q${x - 6} 34.6 ${x - 8.4} 29Z`, metal, 1);
  return [
    k.part('M14 47L22 47L48 60H40ZM50 47L42 47L16 60H24Z', oak, 1), k.line('M29 52L35 55', 0.6, vellum),
    k.part('M6 41H58V48H6Z', oak), k.line('M8 44.6H56M20 41V48M43 41V48', 0.6, vellum),
    k.part('M30.4 12H33.6V37H38V41H26V37H30.4Z', metal, 1),
    k.moves([
      pan(15), pan(49), k.inlay(oval(15, 28, 4.6, 2.2), gilt, 0.8), k.inlay(oval(48, 28, 5, 2), vellum, 0.8), k.inlay(oval(49, 25.8, 5, 2), vellum, 0.8),
      k.part('M12 15.4Q24 17 32 11.4Q40 17 52 15.4V18.6Q40 20 32 15.6Q24 20 12 18.6Z', metal, 1),
    ].join(''), 32, 13),
    k.part('M32 4L35.4 9L32 14L28.6 9Z', gilt, 0.9),
    k.inlay(oval(13, 40, 5, 2.2), k.finish(vellum, 'silver'), 0.8), k.inlay(oval(51, 40, 4.4, 2), gilt, 0.8),
    k.odd(k.inlay('M21.6 34.4A4.4 4.4 0 1 0 25.4 38.6Q23.6 39 23.4 37.4Q21.4 37.2 21.6 34.4Z', gilt, 0.8)),
    k.glint('M9 42.8H17M14 16.8L20 17.2M9.6 31L11 32.8'), k.pin(32, 45),
  ].join('');
};

// A priest's tall cap, embroidered with a bridge of three arches. A twig is tied to the point.
const pontifex: RelicDraw = k => {
  const wool = bone;
  return [
    k.part('M13 47Q12 24 25 13L32 9L39 13Q52 24 51 47Z', wool),
    k.shade('M36 12Q52 24 51 47H42Q44 26 36 12Z', 56, 1.4, 0.55),
    k.line('M32 12V24M24 16Q18 26 17.6 37', 0.6, umber),
    k.inlay('M12 45Q32 51 52 45L54 54Q32 61 10 54Z', oxblood, 1.1), k.line('M12 48.4Q32 54.4 52 48.4M11.4 52.4Q32 58.4 52.8 52.4', 0.7, gilt),
    k.moves([
      k.inlay('M15 29Q32 24.6 49 29L50 42Q46.6 34 42.6 41.4L39.6 42Q32 31 24.6 42L21.4 41.4Q17 34 14 42Z', k.finish(gilt, 'brass'), 0.95),
      k.line('M15 31.4Q32 27 49 31.4', 0.65), k.fine(k.line('M20 28.4V31M26 27.4V30M32 27V29.6M38 27.4V30M44 28.4V31M23 34L24 38M41 34L40 38', 0.55)),
    ].join(''), 32, 34),
    k.line('M14 43.6Q17 42 20 43.6T26 43.6T32 43.6T38 43.6T44 43.6T50 43.6', 0.9, lapis),
    k.odd([
      k.line('M32 11L33 2', 1.8, umber), k.inlay('M32.6 7Q27 6.4 26.4 2.6Q31 2 32.6 7Z', verdigris, 0.7), k.inlay('M32.8 5.4Q36 1.4 40 3Q38 6.8 32.8 5.4Z', verdigris, 0.7),
      k.line('M29.6 10H34.6M29.6 12H34.4', 0.8, bone),
    ].join('')),
    k.glint('M17 34Q18 25 23 19M15 50L22 52'), k.pin(32, 52),
  ].join('');
};

// A prism in a stand, throwing three rays that stop a little short of one another.
const iris: RelicDraw = k => {
  const metal = k.finish(brass, 'brass');
  const ray = (d: string, ink: string) => k.inlay(d, ink, 0.8);
  return [
    k.line('M4 33L22 28', 2.8), k.line('M4 33L22 28', 1.5, bone),
    k.moves([ray('M41 23L60 11L61 17L43 27Z', oxblood), ray('M44 29L62 22L62 28L46 33Z', verdigris), ray('M47 35L62 33.6L61 39.6L49 39Z', lapis)].join(''), 40, 30),
    k.part('M20 49H44V54L49 59H15L20 54Z', metal), k.line('M20 54H44M17 57H47', 0.7),
    k.part('M31 6L52 47H10Z', k.finish(vellum, 'glass')),
    k.inlay('M31 6L36 38L52 47Z', bone, 0.8), k.inlay('M36 38L10 47H52Z', k.finish(lapis, 'glass'), 0.8),
    k.shade('M31 6L36 38L10 47Z', 68, 1.7, 0.35),
    k.line('M22 28L41 24M22 28L45 32M22 28L48 37', 0.6, umber, 0.8),
    k.odd(k.inlay('M27 27Q31 23.4 35 27Q31 30.6 27 27Z', bone, 0.7) + k.inlay(oval(31, 27, 1.7), lapis, 0.4) + k.line('M28 24L27 22M31 23.2V21M34 24L35 22', 0.6)),
    k.glint('M29 13L16 40M20 51.6H28'), k.pin(32, 53),
  ].join('');
};

// A tower furnace, domed, with its fire door open. Somebody has set a loaf on the ledge to warm.
const athanor: RelicDraw = k => {
  const brick = k.finish(oxblood, 'ruby');
  const iron = k.finish(umber, 'wood');
  return [
    k.part('M13 55V26H45V55Z', brick), k.shade('M36 26H45V55H36Z', 52, 1.4, 0.6),
    k.fine(k.line('M13 32H45M13 38H20M38 38H45M13 44H19M39 44H45M13 50H19M39 50H45M20 26V32M29 26V32M38 26V32M16 32V38M42 32V38M17 44V50M41 44V50', 0.6, bone)),
    k.part('M11 27Q13 11 29 11Q45 11 47 27Z', brick), k.line('M17 24Q20 15 28 14.4M34 14.6Q41 17 42 25', 0.65, bone),
    k.part('M44 58V15H55V58Z', iron), k.part('M42.6 11H56.4V16H42.6Z', k.finish(brass, 'brass'), 1), k.line('M46 21H53M46 27H53M46 33H53M46 39H53M46 45H53M46 51H53', 0.6, vellum),
    k.inlay('M20 55V43Q20 35 29 35Q38 35 38 43V55Z', lacquer, 1),
    k.moves(k.inlay('M22 55Q20.6 48 25 44Q25.6 47 27.4 47Q26.6 41 31 38Q30.6 43 34 45.6Q38 50 35.6 55Z', gilt, 0.7) + k.inlay('M26 55Q25.6 51 29 48Q32.6 51 32 55Z', bone, 0.4), 29, 55),
    k.part('M8 55H57V60H8Z', iron), k.line('M10 57.4H54', 0.5, vellum),
    k.inlay('M24 12.4L26 6H32L34 12.4Z', k.finish(brass, 'brass'), 0.9),
    k.odd(k.inlay('M8 25.4Q8 20.6 13.6 20.6Q19 20.6 19 25.4Q19 27.4 13.6 27.4Q8 27.4 8 25.4Z', gilt, 0.9) + k.line('M11 21.8L12 24M14 21.2L15 23.6', 0.7, umber)),
    k.glint('M15 30V41M46.4 18V30M22 7.4'), k.pin(49.5, 13),
  ].join('');
};

// A folding knife with a hooked blade, and the cutting it has just made. The cut end is already in bud.
const grafting: RelicDraw = k => {
  const steel = k.finish(vellum, 'silver');
  const haft = k.finish(umber, 'wood');
  return [
    k.moves([
      k.part('M31 32L46 15Q50 8 58 6Q57 17 50 24L38 39Z', steel), k.line('M34 33L48 18Q51 12 55 9', 0.65), k.shade('M50 11L58 6Q57 17 50 24L38 39L36 37Z', 40, 1.3, 0.5),
      k.part('M36 30L41 36L20 57Q13 61 9 57Q6 52 12 47Z', haft), k.line('M34 35L15 53M37 37L19 55', 0.6, vellum),
      k.inlay('M33 29.4L42 38.4L38 41.6L29.6 32.6Z', k.finish(brass, 'brass'), 0.9),
      k.fine(k.inlay(oval(25, 45, 1.3), gilt, 0.5) + k.inlay(oval(15, 54, 1.3), gilt, 0.5)),
    ].join(''), 36, 34),
    k.part('M5 12L9 8L27 24L24 27.6Z', k.finish(verdigris, 'wood')), k.inlay('M24 27.6L27 24L30.6 29Z', bone, 0.8),
    k.part('M13 15Q11 5 20 3Q23 11 13 15ZM18 20Q26 11 32 15Q28 23 18 20Z', verdigris, 1),
    k.line('M13.4 14.4Q15 8 19 4.6M19 19.4Q26 17 31 15.6', 0.6, bone),
    k.odd(k.inlay('M7 11Q1.6 10 3 4.6Q8.6 5 9 9Z', oxblood, 0.8) + k.line('M4 5.6L7.4 9.4', 0.5, bone)),
    k.glint('M41 23L48 15M14 50L20 44'), k.pin(35.5, 35.5),
  ].join('');
};

// A carved figure: one robe, two crowned heads. They share a cup, and only one of them is looking at it.
const rebis: RelicDraw = k => {
  const ivory = k.finish(bone, 'bone');
  const head = (x: number, hair: string, crown: string) => [
    k.part(oval(x, 19, 6.2, 7.2), ivory, 1),
    k.inlay(`M${x - 6.6} 19Q${x - 7} 10.6 ${x} 10.6Q${x + 7} 10.6 ${x + 6.6} 19Q${x + 4} 14.4 ${x} 14.6Q${x - 4} 14.4 ${x - 6.6} 19Z`, hair, 0.7),
    k.inlay(`M${x - 6} 11.6L${x - 7} 4L${x - 3} 7.6L${x} 2.8L${x + 3} 7.6L${x + 7} 4L${x + 6} 11.6Z`, crown, 0.9),
    k.line(`M${x - 0.2} 18.6L${x - 0.8} 21.4H${x + 0.6}M${x - 1.8} 23.6H${x + 1.8}`, 0.6),
  ].join('');
  return [
    k.part('M17 27Q32 21 47 27L53 58H11Z', ivory),
    k.inlay('M32 24.4Q41 24.6 47 27L53 58H32Z', k.finish(lapis, 'sapphire'), 1), k.inlay('M32 24.4Q23 24.6 17 27L11 58H32Z', k.finish(oxblood, 'ruby'), 1),
    k.shade('M41 28L47 27L53 58H43Z', 65, 1.3, 0.6), k.line('M20 34L16 57M25 40L23 57M39 40L41 57M44 34L48 57', 0.65, bone),
    k.moves(head(22.6, umber, k.finish(gilt, 'brass')) + head(41.4, gilt, k.finish(vellum, 'silver')), 32, 27),
    k.odd(k.line('M20.4 18h.5M24.2 18h.5', 1.4) + k.line('M38.6 18.6Q39.6 17.4 40.6 18.6M42.4 18.6Q43.4 17.4 44.4 18.6', 0.8)),
    k.inlay('M26 35H38Q38 42 33.4 43V47H36.4V49H27.6V47H30.6V43Q26 42 26 35Z', k.finish(gilt, 'brass'), 0.9), k.line('M27.6 37H36.4', 0.6),
    k.inlay('M18 37Q22 34 27 37.4L26 40.4Q21 41 18 37ZM46 37Q42 34 37 37.4L38 40.4Q43 41 46 37Z', ivory, 0.8),
    k.part('M9 56H55V61H9Z', k.finish(umber, 'wood')), k.glint('M19.6 30L17.4 40M28.6 38Q29 40 30.4 41M12 58H22'), k.pin(32, 29),
  ].join('');
};

// Ten pebbles in four rows on a slate. The one at the top is warmer than the rest.
const tetraktys: RelicDraw = k => {
  const slate = k.finish(umber, 'wood');
  const inks = [gilt, oxblood, lapis, verdigris, bone, verdigris, lapis, bone, oxblood, vellum];
  let i = 0;
  let stones = '';
  for (let row = 0; row < 4; row++) for (let col = 0; col <= row; col++) {
    const x = 32 + (col - row / 2) * 11.4;
    const y = 18.4 + row * 10.6;
    const ink = inks[i++];
    const pebble = k.inlay(oval(x, y, row ? 4.4 : 5, row ? 3.9 : 4.6), ink, 1) + k.glint(`M${n(x - 2.6)} ${n(y - 1)}Q${n(x - 2)} ${n(y - 2.6)} ${n(x)} ${n(y - 2.7)}`, 0.9);
    stones += k.tone(oval(x + 0.8, y + 1.6, 4.8, 4), lacquer, 0.6) + (row ? pebble
      : k.odd(k.line('M32 11.4V8.6M26.6 13L24.8 11M37.4 13L39.2 11M24.8 18.4H22.4M39.2 18.4H41.6', 1, gilt) + pebble));
  }
  return [
    k.part('M29 3.6H35L61 56L57.6 60H6.4L3 56Z', slate), k.inlay('M31 8.4H33L55.4 54.6H8.6Z', k.finish(lacquer, 'wood'), 0.9),
    k.line('M31 8.4H33L55.4 54.6H8.6Z', 0.7, vellum),
    k.fine(k.line('M26.3 28.6L32 18.4L37.7 28.6ZM20.6 39.4L26.3 29L32 39.4L37.7 29L43.4 39.4M15 50.2L20.6 39.8L26.3 50.2L32 39.8L37.7 50.2L43.4 39.8L49 50.2Z', 0.5, vellum, 0.7)),
    k.moves(stones, 32, 38), k.line('M12 57.4H50', 0.6, vellum), k.glint('M27 9L8 48'), k.pin(32, 57),
  ].join('');
};

export const DRAWINGS: Partial<Record<RelicId, RelicDraw>> = {
  'the-peacocks-tail': peacock,
  'solomons-circle': circle,
  'the-golden-chain': chain,
  'the-plumb-line': plumb,
  'the-twin-cupels': cupels,
  'the-mended-vessel': vessel,
  'the-moneychanger': changer,
  'the-pontifex': pontifex,
  'the-iris-glass': iris,
  'the-athanor': athanor,
  'the-grafting-knife': grafting,
  'the-rebis': rebis,
  'the-tetraktys': tetraktys,
};
