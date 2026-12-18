import type { RelicId } from '../../game/types';
import { INK } from '../palette';
import type { RelicDraw } from './kit';

const { lacquer, umber, vellum, bone, brass, gilt, lapis, verdigris } = INK;
const oval = (x: number, y: number, a: number, b = a) =>
  `M${x-a} ${y}a${a} ${b} 0 1 0 ${2*a} 0a${a} ${b} 0 1 0 ${-2*a} 0Z`;

// A gate from a city in miniature. The keeper's hourglass turns with the spindle.
const turnstile: RelicDraw = k => {
  const oak = k.finish(umber, 'wood');
  const bronze = k.finish(brass, 'brass');
  const foot = 'M19 51L25 48H39L45 51V55L39 58H25L19 55Z';
  const shaft = 'M24 24H40L38 30C35 32 36 42 39 45L41 47V51Q32 56 23 51V47L25 45C28 42 29 32 26 30Z';
  // The two bars lie in a horizontal plane seen from a little above.
  const bar = (x: number, y: number, dx: number, dy: number) => {
    const a = Math.atan2(dy, dx) * 180 / Math.PI;
    const end = Math.hypot(dx, dy);
    const path = `M${x} ${y}l${dx} ${dy}`;
    return [
      k.line(path, 4.5), k.line(path, 3.1, brass),
      `<g transform="translate(${x} ${y}) rotate(${a})">`,
      k.line(`M3 -.68H${end - 3}`, .6, bone, .85),
      k.line(`M4 .96H${end - 3}`, .64, umber, .65),
      k.inlay('M5 -2.5Q9 -1.6 11 -2V2Q8 1.5 5 2.5Z', bronze, .66),
      k.fine(k.line('M7 -1.9V1.9M9 -1.7V1.7', .5)),
      `<g transform="translate(${end} 0)">`,
      k.inlay('M-9 -1.7L-7 -2.5Q-4 -2 -2 -2.5L0 0L-2 2.5Q-4 2 -7 2.5L-9 1.7Z', oak, .85),
      k.line('M-7 -2V2M-3 -1.9V1.9', .8, gilt),
      k.inlay(oval(0, 0, 2.5), bronze, .9),
      k.glint('M-1 -.6L-.2 -1.2', .9), '</g></g>',
    ].join('');
  };
  return [
    k.part(foot, oak, 1.05), k.inlay('M19 51L25 48H39L45 51L39 54H25Z', bronze, .75),
    k.line('M19 53L25 56H39L45 53M25 54V58M39 54V58', .58, gilt),
    k.part(shaft, bronze, 1.05),
    k.inlay('M25 30Q32 33 39 30L37.6 33Q36.6 40 39.6 45Q32 48.5 24.4 45Q27.4 40 26.4 33Z', oak, .8),
    k.fine(k.line('M28 33Q29 42 26.6 44M30 34L29 45M36 33Q35 40 37.5 44M34 34L35 45', .57, vellum)),
    k.shade('M35 26H39L37 38L41 47V51L35 53Z', 56, 1.22, .58),
    k.inlay(oval(32, 38.6, 4.6, 6.2), brass, .85),
    k.odd(k.inlay('M29.4 34.7H34.6Q35 37 32 38.7Q35 41 34.6 42.6H29.4Q29 41 32 38.7Q29 37 29.4 34.7Z', bone, .78)),
    k.line('M23 47Q32 51 41 47M23 49Q32 53 41 49M25.5 28Q32 31 38.5 28', .72),
    k.glint('M24 48L28 49M21 52L24 53.5', .82),
    k.moves([
      bar(32, 21, -15, -8), bar(32, 21, 19, -9),
      k.part('M23 17Q32 13 41 17V24C41 30 23 30 23 24Z', bronze, 1.12),
      k.shade('M35 18H41V25Q40 28 35 28Z', 72, 1.15, .7),
      bar(32, 22, -24, 10), bar(32, 22, 23, 12),
      k.inlay(oval(32, 22.6, 4.8, 4.35), bronze, .85),
      k.inlay(oval(32, 22.6, 2.7), vellum, .7),
      k.line('M30.6 24L33.4 21', .82), k.glint('M28.6 21L30 19.8', .7),
    ].join(''), 32, 21),
    k.part('M22 17Q22 14 27 12L30 9H34L37 12Q42 14 42 17Q32 21 22 17Z', bronze, 1.04),
    k.line('M23 15Q32 18 41 15M27 12Q32 14 37 12M27 16L29 13M37 16L35 13', .65),
    k.glint('M25 14.7L28 13M26 17L31 17.8', .9),
    k.part('M30 10C26 7 31 5 32 3C33 5 38 7 34 10Z', brass, .9), k.pin(32, 8),
  ].join('');
};

// A mason's cutaway model. The suspended plumb bob marks the midpoint of the missing span.
const abutments: RelicDraw = k => {
  const stone = k.finish(vellum, 'bone');
  const west = 'M6 23L13 20L27 21V28C20 31 17 37 17 44L20 50L14 53L5 51L7 44Z';
  const east = 'M58 18L51 15L37 16V23C45 26 47 33 47 42L44 48L50 51L59 49L57 42Z';
  const pier = (rise: number) => [
    `<g transform="translate(0 ${rise})">`,
    // Staggered courses and an exposed face under the spring of the arch.
    k.inlay('M13 25L27 22V28Q15 32 17 45L13 48Z', stone, .72),
    k.tone('M13 25L27 22V28Q15 32 17 45L13 48Z', umber, .25),
    k.shade('M14 33L22 29Q15 36 17 45L14 47Z', 38, 1.16, .68),
    k.line('M6.4 29L13 30L25 27M6.5 34L13 35L18 33M6.7 39L13 40L17 38M7 44L13 45L17 43M9.4 25L9.5 29M11 30V34.6M8.7 34.4V39M10 40V44M18 24V28.7M21.5 28V31', .6),
    k.fine(k.line('M8 32l1.4 -.4M11 36l1 1M8 42l.8 -.4M15 31l1.4 -.3M23 25l.8 -.3', .55, umber)),
    k.inlay('M7 43L13 44L17 42L20 50L14 53L5 51Z', vellum, .82),
    k.tone('M13 44L17 42L20 50L14 53Z', umber, .4),
    k.line('M13 44L14 53M6 47L13.5 48.5L18 46', .68),
    k.glint('M7 44L6 49M8 26L8 28M8 35V38', .7),
    k.inlay('M4 21L17 17L28 18L28 22L13 26L4 25Z', vellum, .93),
    k.inlay('M4 21L17 17L28 18L13 22Z', bone, .68),
    k.line('M13 22V26M19 20.5V24.2M23 19.4V23', .72),
    k.tone('M13 22L28 18V22L13 26Z', umber, .28),
    k.inlay('M11 20L12 15L14 14L17 15L18 20L15 21Z', brass, .86),
    k.line('M11.5 17L15 18L17 17M15 18V21', .62),
    k.glint('M6 21L12 21.6M14 22L18 21', .82),
    '</g>',
  ].join('');
  return [
    k.part(west, stone, 1.04), k.part(east, stone, 1.04),
    pier(0), '<g transform="translate(64 0) scale(-1 1)">', pier(-5), '</g>',
    // A line stretched taut between the two brass pegs.
    k.line('M15 16L49 11', 1.12), k.line('M15 15.7L49 10.7', .38, gilt),
    k.moves(k.odd([
      k.line('M32 13.5V30', .85),
      k.inlay(oval(32, 14, 1.45), brass, .64),
      k.inlay('M30 27H34L34 30Q39.5 33 32 42Q24.5 33 30 30Z', brass, .97),
      k.tone('M32 29H34Q40 33 32 42Z', umber, .38),
      k.line('M30 30H34M28.5 33Q32 34 35.5 33M32 34V41', .66),
      k.glint('M30 32L31 31M30 35L31 37', .75),
    ].join('')), 32, 14),
    k.line('M4 51Q13 55 22 50M40 49Q47 52 57 51M11 56Q15 57 26 54M33 51L39 50M26 58L38 56M45 55L54 54', .8, lapis, .84),
    k.fine(k.line('M6 54L10 55M16 54L23 52M26 51L31 50M32 53L44 52M39 57L47 56M20 58L23 57M55 53L59 52', .56, umber, .8)),
    k.pin(49, 11),
  ].join('');
};

// A small silver looking glass, worn through at the edges. A second moon appears in the water.
const memoryGlass: RelicDraw = k => {
  const silver = k.finish(vellum, 'silver');
  const face = oval(32, 24, 13.4, 15.8);
  const handle = 'M26 40C30 45 31 47 27 52C24 57 29 59 32 61C35 59 40 57 37 52C33 47 34 45 38 40Z';
  const leaves = [
    k.inlay('M32 44C26 42 21 47 18 40C16 35 22 34 22 38Q20 37 20 40Q22 42 23 39C24 34 29 38 32 44Z', brass, .82),
    k.line('M21 42C25 45 25 38 30 43M23 43L26 40', .62),
    k.glint('M18.7 40Q18 38 19 37.5', .82),
  ].join('');
  const beads = Array.from({length: 34}, (_, i) => {
    const a = i * Math.PI / 17;
    return oval(32 + 15.8*Math.sin(a), 24 + 18.3*Math.cos(a), .68);
  }).join('');
  return [
    k.part(handle, silver, 1.06),
    k.shade('M32 44H36Q34 48 37 53Q40 57 32 61Z', 59, 1.2, .53),
    k.inlay('M29 45Q32 46 35 45V48Q32 49 29 48Z', brass, .78),
    k.inlay('M32 49Q33 52 36 55Q35 58 32 59Q29 58 28 55Q31 52 32 49Z', brass, .72),
    k.inlay(oval(32, 55, 1.95, 2.35), verdigris, .74), k.glint('M31 55L32 54', .72),
    k.part(oval(32, 24, 17.9, 20.3), silver, 1.07),
    k.shade('M16 34A18 20 0 0 0 48 14Q49 44 16 34Z', 52, 1.28, .44),
    k.inlay(oval(32, 24, 16.95, 19.3), brass, .62),
    k.fine(k.inlay(beads, bone, .46)),
    k.inlay(oval(32, 24, 14.8, 17.2), umber, .65),
    k.inlay(face, k.finish(bone, 'glass'), .85),
    k.tone(face, lapis, .22),
    k.tone('M19 25Q20 9 35 8Q18 19 23 35ZM23 35Q41 43 45 20Q44 49 23 35Z', umber, .29),
    k.tone('M20 30L37 10L40 13L22 33ZM27 36L43 17L44 20L28 37Z', bone, .53),
    k.line('M22 26Q31 24 42 25M24 28L33 27.4M36 28L40 27M26 31L31 30M34 32L39 31M30 35L36 34', .58, lapis, .66),
    k.odd([
      k.inlay('M33 12C23 14 26 25 36 22Q28 19 33 12Z', gilt, .7),
      k.moves(k.line('M29 27H36M28 29H33M29 31H32M31 33H33', 1.15, gilt) +
        k.line('M28 27Q26 31 33 34M31 30L35 27', .65, umber), 32, 25),
    ].join('')),
    k.glint('M21 21Q23 13 29 11M35 19L39 14M39 20L41 17M35 35L40 30', .95),
    leaves, '<g transform="translate(64 0) scale(-1 1)">', leaves, '</g>',
    k.inlay('M22 9Q20 4 25 6Q29 8 32 2Q35 8 39 6Q44 4 42 9Q38 6 32 11Q26 6 22 9Z', brass, .78),
    k.glint('M16 23Q16 17 20 12M24 7L27 8', .78), k.pin(32, 6.5),
  ].join('');
};

export const DRAWINGS: Partial<Record<RelicId, RelicDraw>> = {
  'the-turnstile': turnstile,
  'the-abutments': abutments,
  'the-memory-glass': memoryGlass,
};
