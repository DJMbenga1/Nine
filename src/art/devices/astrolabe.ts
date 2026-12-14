import { INK } from '../palette';
import type { DeviceDraw } from './kit';

const f = (n: number) => Math.round(n * 10) / 10;
const rad = (a: number) => (a * Math.PI) / 180;
/** A point r from (x, y) at a degrees clockwise from east; the plate's centre is 50 56. */
const at = (r: number, a: number, x = 50, y = 56) => `${f(x + r * Math.cos(rad(a)))} ${f(y + r * Math.sin(rad(a)))}`;
const circ = (r: number, x = 50, y = 56, back = 0) =>
  `M${f(x - r)} ${y}a${r} ${r} 0 1 ${1 - back} ${f(2 * r)} 0a${r} ${r} 0 1 ${1 - back} ${f(-2 * r)} 0Z`;
const arc = (r: number, a0: number, a1: number, x = 50, y = 56) => `M${at(r, a0, x, y)}A${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${at(r, a1, x, y)}`;
const band = (r0: number, r1: number, a0: number, a1: number, x = 50, y = 56) =>
  `${arc(r1, a0, a1, x, y)}L${at(r0, a1, x, y)}A${r0} ${r0} 0 ${a1 - a0 > 180 ? 1 : 0} 0 ${at(r0, a0, x, y)}Z`;
/** A star pointer of the rete: a flame from its root on the frame to the star at its tip. */
const flame = (x: number, y: number, a: number, l: number) => {
  const [c, s] = [Math.cos(rad(a)), Math.sin(rad(a))];
  const p = (u: number, v: number) => `${f(x + c * u * l - s * v)} ${f(y + s * u * l + c * v)}`;
  return `M${p(0, -1.1)}C${p(0.45, -1.8)} ${p(0.75, -0.3)} ${p(1, 0)}C${p(0.6, 0.4)} ${p(0.35, 1.7)} ${p(0, 1.1)}Z`;
};
/** A star: n long rays, with short ones between when n is 8. */
const star = (x: number, y: number, s: number, n = 4) => {
  let d = '';
  for (let i = 0; i < n * 2; i++) d += `${i ? 'L' : 'M'}${at(i % 2 ? s * 0.36 : i % 4 && n > 4 ? s * 0.6 : s, (i * 180) / n - 90, x, y)}`;
  return `${d}Z`;
};

/** A stroke and its mirror image across the instrument's upright. */
const both = (d: string) => d + d.replace(/([\d.]+) ([\d.]+)/g, (_, x, y) => `${f(100 - +x)} ${y}`);

/**
 * The Astrolabe: a brass mater hung from its throne and ring, a lapis plate engraved with the
 * almucantars, the openwork rete and the rule. One of the rete's nine stars would not fit on the
 * plate; its pointer is bent out over the limb, and it goes round outside with the others.
 */
export const draw: DeviceDraw | null = (k) => {
  const right = 'C51.8 8.6 53.2 10.2 53.4 12.6C54.6 15.8 57.4 17.6 60.4 19.2C64 21 66.6 25 67 30';
  const throne = `M33 30C33.4 25 36 21 39.6 19.2C42.6 17.6 45.4 15.8 46.6 12.6C46.8 10.2 48.2 8.6 50 8.6${right}Z`;
  const lower = 'L78.6 57.3L54 58C53.2 59.6 51.7 60.4 50 60.4C48.3 60.4 46.8 59.6 46 58L21.4 57.3Z';
  const rule = `M16 56L21.4 54.7L46 54C46.8 52.4 48.3 51.6 50 51.6C51.7 51.6 53.2 52.4 54 54L78.6 54.7L84 56${lower}`;
  // The rete's rings, bars and scrolls, cast in one piece with its flames.
  const rods: [string, number][] = [
    [circ(28.4), 1.5],
    [circ(20.4, 50, 47.8), 2.1],
    [circ(3), 1.2],
    ['M21.6 56H78.4M50 27.6V84.4', 1.1],
    [both('M50 77.4C42 78 34.8 73.6 33.8 66.6C33.2 62.4 34.4 58.8 36.4 56'), 1],
    [both('M42.2 76.8C40.6 74.2 41.4 71 44.2 70.4C46.2 70 47.6 71.6 47 73.2'), 0.8],
    [`M${at(28.4, -30)}L${at(33.2, -30)}Q${at(36.4, -30.6)} ${at(38, -28.2)}`, 0.9],
  ];
  const pointers: [number, number, number, number][] = [
    [30.3, 42.5, 195, 4.6], [64.4, 33.4, 135, 4.4], [39.8, 30.1, 60, 4.2], [73, 56, -100, 5],
    [27, 56, 80, 5], [50, 81, 180, 5.4], [35.2, 70.4, 30, 4.4], [64.8, 70.4, -40, 4.6],
  ];
  const flames = pointers.map(([x, y, a, l]) => flame(x, y, a, l)).join('');
  const tips = pointers.map(([x, y, a, l]) => star(x + Math.cos(rad(a)) * l, y + Math.sin(rad(a)) * l, 1.9)).join('');
  let ticks = '';
  let small = '';
  let zodiac = '';
  let marks = '';
  for (let i = 0; i < 72; i++) {
    if (i % 3) small += `M${at(33.8, i * 5)}L${at(35.4, i * 5)}`;
    else {
      ticks += `M${at(31.6, i * 5)}L${at(35.4, i * 5)}`;
      marks += `M${at(32.6, i * 5 + 5.6)}L${at(32.6, i * 5 + 9.4)}`;
    }
  }
  for (let i = 0; i < 36; i++) zodiac += `M${at(i % 3 ? 19.6 : 19.1, i * 10, 50, 47.8)}L${at(21.4, i * 10, 50, 47.8)}`;
  const almucantars = [[30, 34], [33, 26.5], [35.6, 19.6], [37.6, 13.6], [39, 8.4], [40.2, 4]]
    .map(([y, r], i) => k.line(circ(r, 50, y), i ? 0.5 : 0.8, INK.gilt, i ? 0.5 : 0.75)).join('');
  const azimuths = both('M50 40.6L80.8 44.4M50 40.6L71.9 56M50 40.6L58.8 62.8');
  return [
    // The throne and its volutes; the ring it hangs by.
    k.part(throne, INK.brass, 1.5),
    k.shade(`M50 8.6${right}H50Z`, 60, 1.2, 0.45),
    k.inlay('M50 14.2C51.3 15.6 52 16.9 52 18C52 19.1 51.1 19.8 50 19.8C48.9 19.8 48 19.1 48 18C48 16.9 48.7 15.6 50 14.2Z', INK.lacquer, 0.6),
    k.inlay(circ(1.2, 50, 11.4), INK.lacquer, 0.5),
    k.glint('M41.4 18.6C44 17.2 45.8 15.2 46.8 12.4M47.4 10.6C47.9 9.8 48.7 9.4 49.6 9.3', 0.8),
    k.part(`${circ(2.7, 40, 17.8)}${circ(2.7, 60, 17.8)}`, INK.brass, 1.2),
    k.line(both('M41.6 18.4C41.6 16 38.2 15.8 38.2 18.2C38.2 19.6 40.2 19.6 40 18.4'), 0.6),
    k.part(`${circ(4, 50, 7)}${circ(2.5, 50, 7, 1)}`, INK.brass, 1.1),
    k.shade(band(2.5, 4, -20, 150, 50, 7) + band(0, 2.7, -30, 150, 60, 17.8), 50, 1, 0.55),
    k.glint(arc(3.25, 205, 300, 50, 7), 0.9),
    // The mater, its limb divided.
    k.part(circ(37), INK.brass, 1.7),
    k.shade(band(30.8, 37, -35, 145), 135, 1.5, 0.4),
    k.shade(band(35.4, 37, -10, 120), 135, 0.9, 0.5),
    k.line(circ(35.4), 0.6),
    k.line(ticks, 0.7),
    k.fine(k.line(small, 0.45)),
    k.fine(k.line(marks, 0.5, INK.lacquer, 0.7)),
    k.glint(arc(35.7, 190, 254), 0.9),
    // The plate, lapis engraved in gilt, under the limb's shadow.
    `<clipPath id="§ap"><path d="${circ(30.8)}"/></clipPath>`,
    k.inlay(circ(30.8), INK.lapis, 1.1),
    `<g clip-path="url(#§ap)">${almucantars}${k.line(`${circ(20.6)}${circ(12)}`, 0.5, INK.gilt, 0.35)}${k.fine(k.line(azimuths, 0.4, INK.gilt, 0.35))}${k.line(circ(32, 51.3, 57.8), 2.4, INK.lacquer, 0.55)}</g>`,
    k.glint(arc(31.4, 20, 75), 0.6),
    // The rete, turning.
    `<g class="rete">`,
    rods.map(([d, w]) => k.line(d, w + 1.1)).join(''),
    k.inlay(flames, INK.lacquer, 1),
    rods.map(([d, w]) => k.line(d, w, INK.brass)).join(''),
    k.tone(flames, INK.brass, 1),
    k.fine(k.line(zodiac, 0.4)),
    k.inlay(tips, INK.gilt, 0.4),
    k.odd(`${k.inlay(star(85.5, 37.1, 4.1, 8), INK.gilt, 0.6)}${k.glint('M84.7 36.2l-0.4-0.6', 0.8)}`),
    `</g>`,
    // The rule; the pin and its horse.
    `<g class="alidade">`,
    `<g transform="translate(0.9 1.5)">${k.tone(rule, INK.lacquer, 0.4)}</g>`,
    k.inlay(rule, INK.brass, 1.1),
    k.shade(`M16 56H84${lower}`, 0, 0.9, 0.5),
    k.fine(k.line('M22 56H45.4M54.6 56H78', 0.4, INK.lacquer, 0.7)),
    k.glint('M22.4 55L45.6 54.4M47.4 53C48.2 52.4 49.2 52.2 50.2 52.2', 0.7),
    `</g>`,
    k.inlay(circ(2.3), INK.brass, 0.9),
    k.inlay('M47.6 55.3H52.4L51.9 56.7H48.1Z', INK.umber, 0.6),
    k.glint('M48.8 54.6L49.6 54.3', 0.6),
  ].join('');
};
