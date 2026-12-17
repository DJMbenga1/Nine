import { INK } from '../palette';
import type { RelicDraw } from './kit';

const { lacquer, brass, gilt, bone, umber, oxblood } = INK;
const parchment = '#f5e8c5';
const bronze = '#a06930';
const gold = '#dfb45c';
const disk = (x: number, y: number, r: number) =>
  `M${x - r} ${y}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0Z`;

// A marriage jewel. The two profiles share a single outline, cut into the silver moon.
const conjunction: RelicDraw = k => {
  const moon = 'M32 11C59 11 62 47 32 50Q36 47 34 43Q32 40.5 35 39L33.6 37.7L36.3 36.2Q39 35 36 34L31 32.6L36.2 26.6Q38 22 35.8 18Z';
  const rays: string[] = [];
  const cuts: string[] = [];
  const point = (angle: number, r: number) => {
    const t = angle * Math.PI / 180;
    return `${(32 + r * Math.cos(t)).toFixed(2)} ${(30 + r * Math.sin(t)).toFixed(2)}`;
  };
  for (let i = 0; i < 24; i++) {
    const a = i * 15;
    if (i === 6 || i === 18) continue;
    const tip = point(a, i % 2 ? 25.2 : 28);
    const base = point(a - 7.5, 18);
    const end = point(a + 7.5, 18);
    rays.push(i % 2
      ? `M${base}C${point(a - 9, 22)} ${point(a + 4, 22)} ${tip}Q${point(a + 7, 23)} ${end}Z`
      : `M${base}L${tip}L${end}Z`);
    cuts.push(`M${point(a + 2, 19)}L${point(a, i % 2 ? 23 : 26)}`);
  }
  return [
    k.part(rays.join(''), gold, .82), k.fine(k.line(cuts.join(''), .48, umber)),
    k.part(disk(32, 6, 4.4), brass, 1), k.inlay(disk(32, 6, 2.35), umber, .6),
    k.part('M27 10Q32 7 37 10L36 15H28Z', brass, .8),
    k.part(disk(32, 30, 20.6), bronze, 1.05),
    k.inlay(disk(32, 30, 19.3), gold, .58),
    k.tone('M16 20Q22 9 33 11Q38 17 34 25C27 18 22 20 16 26Z', gilt, .75),
    k.tone('M14 34Q25 47 35 42L32 49Q18 48 14 34Z', bronze, .64),
    k.shade('M15 20Q11 37 27 45L35 46L33 49Q9 47 15 20Z', 29, 1.1, .72),
    k.odd(k.inlay(moon, '#c3ccc9', 1.08)
      + k.tone('M33 12C56 15 54 43 37 48Q44 42 43 38Q48 24 33 12Z', '#63788a', .7)
      + k.shade('M39 13C58 19 55 45 34 49Q57 36 39 13Z', -34, 1.1, .74)
      + k.glint('M35.8 14Q41 17 43 23M39 40L37 43', 1)),
    // Brows, lowered lids, nostrils and a line of rouge at the lips.
    k.line('M18 26Q23 21 30 25M19 28Q24 31.5 29 27.4M38 25Q42 22 46 25M38 28Q41 30.9 45 27.2', 1.13),
    k.line('M20 27Q25 28.7 28 26.8M22 30L21 31M25 30L24 31M39.6 29L40 30.3M43 29L44 30M30 25Q32 27 29 31L27 33Q26.6 34.4 30 34M35 33Q36.5 32 37.8 33M25 38Q29 37 32 38M26 39Q29 40.6 31 39M35 38L39 37', .68),
    k.line('M26 38.8Q29 39.3 31 38.4M35 38.3L38 38', .7, oxblood),
    k.fine(k.line('M18 32L21 34M19 31L23 34M21 31L24 33M24 32L25 33M43 32L41 34M45 32L42 35M46 33L44 35M27 42L30 42.5M28 43.5L31 44', .44, umber)),
    k.glint('M16 21Q20 13 29 12M26 17Q29 16 31 17M23 35L24.5 35.5', .82),
    k.part('M30 49H34L33 54H31Z', brass, .75),
    k.moves(k.part('M32 51Q41 60 32 62Q23 60 32 51Z', oxblood, .93) + k.glint('M30 58L31.6 55', 1.15), 32, 51),
    k.pin(32, 9),
  ].join('');
};

// A raw cinnabar crystal in a small chased mount. Each facet has its own plane of cuts.
const stone: RelicDraw = k => {
  const body = 'M12 27L21 12L37 4L47 10L54 25L49 40L37 46L20 41Z';
  return [
    k.part('M22 48L42 48Q41 52 51 55L53 58Q34 63 11 58L13 55Q23 53 22 48Z', brass, 1),
    k.tone('M12 57Q31 60 52 56L53 58Q32 63 11 58Z', umber, .7),
    k.line('M13 55Q31 59 51 55M16 54Q32 56 47 54M21 52Q32 53 43 52', .68),
    k.inlay('M25 45L37 45L41 53Q31 56 22 53Z', umber),
    k.part('M17 45L12 51L10 57L6 57L7 51L12 42ZM47 45L52 51L54 57L58 57L57 51L52 42Z', bronze, 1),
    k.line('M8 54L10 49L14 45M56 54L54 49L50 45', .85, gilt),
    k.odd([
      k.part(body, oxblood, 1.14),
      k.inlay('M12 27L21 12L37 4L30 18Z', '#de6943', .65),
      k.inlay('M37 4L47 10L43 20L30 18Z', '#b43520', .7),
      k.inlay('M47 10L54 25L43 20Z', '#e68451', .68),
      k.inlay('M12 27L30 18L22 36L20 41Z', '#b64025', .6),
      k.inlay('M30 18L43 20L38 37L22 36Z', '#8e231e', .72),
      k.inlay('M43 20L54 25L49 40L38 37Z', '#581d1b', .72),
      k.inlay('M20 41L22 36L38 37L49 40L37 46Z', '#461c19', .5),
      k.shade('M26 35L39 21L43 20L38 37L22 36Z', -42, 1.12, .67),
      k.shade('M54 25L49 40L38 37Z', 48, 1.07, .85),
      k.shade('M12 27L16 25L21 40Z', -19, 1.1, .8),
      k.line('M15 26L30 18L43 20M30 18L37 5M22 35L29 20M44 21L50 24M33 36L38 37', .65, '#f1a05a'),
      k.glint('M19 20L22 13L33 7M24 14L30 11M31 20L36 20.8', 1),
      k.inlay('M26 9L27 16L33 17L27 18.3L25 26L24.5 18.5L19 17L24.5 16Z', parchment, .18),
      k.fine(k.line('M34 9L30 16M36 24L33 29L29 31L28 35M32 29L32 31M44 27L48 23M43 30L49 25M39 12L44 13', .43, '#eb8552')),
    ].join('')),
    k.part('M8 34Q30 45 56 34L52 44Q32 56 12 44Z', brass, 1.08),
    k.inlay('M11 38Q32 46 53 38L51 43Q32 52 13 43Z', bronze, .7),
    k.shade('M14 43Q32 50 51 43L46 47Q31 53 14 45Z', 76, 1.12, .8),
    ...[false, true].map(right => {
      const claw = 'M18 44Q9 42 8 32Q6 28 10 27Q14 27 13 33Q13 37 21 41L22 46Z';
      const leaves = k.part(claw, gold, 1) + k.line('M10 32Q11 41 18 42M16 44Q12 43 10 39', .58)
        + k.inlay(disk(10, 30, 1.8), brass, .5) + k.glint('M9 29L10 28.5', .8);
      return right ? `<g transform="translate(64 0) scale(-1 1)">${leaves}</g>` : leaves;
    }),
    k.fine(k.line('M19 40L22 43L24 41L27 44L29 42M35 42L37 44L40 41L42 43L45 40', .7, gilt)),
    k.part('M26 42L32 34L38 42L32 51Z', gold, .96), k.pin(32, 43),
  ].join('');
};

// A brass orrery. A sloping arm carries two enamel planets, with a toothed wheel at the axle.
const opposition: RelicDraw = k => {
  const planet = (x: number, y: number, r: number, color: string) => [
    k.part(disk(x, y, r), color, 1),
    k.shade(`M${x - .9 * r} ${y + .4 * r}q${1.4 * r} ${r * .1} ${1.35 * r} ${-1.26 * r}a${r} ${r} 0 0 1 ${-1.35 * r} ${1.26 * r}Z`, 38, 1, .9),
    k.glint(`M${x - r * .7} ${y}q${r * .1} ${-r * .58} ${r * .62} ${-r * .7}`, 1.15),
    k.line(`M${x-r*.91} ${y+r*.28}q${r*.85} ${r*.16} ${r*1.66} ${-r*.86}`, .54, gilt),
  ].join('');
  const arm = 'M10 38L53 11L55 14L12 41Z';
  return [
    k.part('M15 54Q31 48 49 54L52 58Q33 64 12 58Z', umber, 1.1),
    k.inlay('M15 54Q32 49 49 54Q37 59 15 54Z', brass, .68),
    k.line('M15 57.5Q32 61 49 57.5', .77, gilt),
    k.part('M28 28H36L35 46Q35 51 43 52V54Q33 57 21 54V52Q29 51 29 46Z', brass, 1),
    k.shade('M33 29H35V47L41 52H34Z', 72, 1.1, .8),
    k.line('M22 52Q33 54 42 52M25 50H39M28 46H36M30 36V44', .72),
    k.part('M24 38H40L39 41H25Z', gold, .88),
    k.part('M32 6C58 7 57 45 32 46C7 46 6 6 32 6ZM32 9C10 9 12 43 32 43C53 42 54 10 32 9Z', brass, .77),
    k.fine(Array.from({length: 48}, (_, i) => `<path transform="rotate(${7.5*i} 32 26)" d="M32 6.5v${i%3 ? 1.4 : 2.3}" stroke="${lacquer}" stroke-width=".42"/>`).join('')),
    k.line('M30 4H34M32 4V27M17 16L48 35', .85),
    k.part('M5 21C10 13 60 26 59 32C57 40 4 28 5 21ZM7 21C8 26 56 36 57 32C58 28 12 16 7 21Z', gold, .75),
    k.odd(k.moves(k.part(arm, gold, .98)
      + k.line('M12 38L52 13', .62, bone)
      + planet(11, 39, 7.75, '#31597b') + planet(53, 12.8, 7.4, '#ab422c'), 32, 26)),
    k.part(disk(32, 26, 7), brass, 1), k.inlay(disk(32, 26, 5.5), bronze, .62),
    k.fine(Array.from({length: 16}, (_, i) => `<path transform="rotate(${22.5*i} 32 26)" d="M32 19v1.4" stroke="${lacquer}" stroke-width=".64"/>`).join('')),
    k.glint('M26 24Q27 21 30 20M22 11Q26 8 31 8', .68), k.pin(32, 26),
  ].join('');
};

export const ENGRAVED_COLORS = {
  'the-conjunction': conjunction,
  'the-philosophers-stone': stone,
  'the-opposition': opposition,
};
