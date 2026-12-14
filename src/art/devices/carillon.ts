import { INK } from '../palette';
import type { DeviceDraw } from './kit';

const f = (n: number) => Math.round(n * 10) / 10;
/** A swinging part's shadow, cast inside its group to swing with it. */
const cast = (d: string) => `<path d="${d}" transform="translate(2.2 3.2)" fill="${INK.lacquer}" opacity="0.5"/>`;
/** Scaled points: pairs are lines, fours quadratics, sixes cubics. */
const path = (pts: number[][], x: number, y: number, s: number, sy = s) =>
  pts.map((p, i) => (p.length > 4 ? 'C' : p.length > 2 ? 'Q' : i ? 'L' : 'M') + p.map((v, j) => f(j % 2 ? y + v * sy : x + v * s)).join(' ')).join('');
const oval = (x: number, y: number, rx: number, ry = rx) => `M${f(x - rx)} ${f(y)}a${f(rx)} ${f(ry)} 0 1 1 ${f(2 * rx)} 0a${f(rx)} ${f(ry)} 0 1 1 ${f(-2 * rx)} 0Z`;
/** A bell, in units of its width from its shoulder. */
const BODY = [[0, 0], [0.2, 0, 0.33, 0.04, 0.335, 0.18], [0.34, 0.38, 0.36, 0.55, 0.41, 0.7], [0.45, 0.81, 0.5, 0.83, 0.5, 0.88],
  [0.5, 0.95, -0.5, 0.95, -0.5, 0.88], [-0.5, 0.83, -0.45, 0.81, -0.41, 0.7], [-0.36, 0.55, -0.34, 0.38, -0.335, 0.18], [-0.33, 0.04, -0.2, 0, 0, 0]];
const side = (s: number, v: number) => [[s * 0.33, v], [s * 0.345, 0.38, s * 0.36, 0.55, s * 0.41, 0.7], [s * 0.45, 0.8, s * 0.5, 0.83, s * 0.5, 0.87]];
const BOW = [[-0.44, 0.75], [-0.2, 0.8, 0.2, 0.8, 0.44, 0.75]];
/** A bat hung by its feet, wings folded. */
const BAT = [[0.8, 0], [2.6, 1.2, 3.7, 3.4, 3.7, 5.6], [3.7, 6.8, 3.4, 7.6, 3, 8.1], [3.8, 8.9], [2.6, 8.6], [2.6, 9, 2.9, 9.7, 2.6, 10.3], [4.6, 13.6],
  [1.2, 11.3], [0, 11.7, -1.2, 11.3], [-4.6, 13.6], [-2.6, 10.3], [-2.9, 9.7, -2.6, 9, -2.6, 8.6], [-3.8, 8.9], [-3, 8.1], [-3.4, 7.6, -3.7, 6.8, -3.7, 5.6],
  [-3.7, 3.4, -2.6, 1.2, -0.8, 0]];

/**
 * The Carillon: three bells in Pythagoras' 12 : 8 : 6 (octave, fifth, fourth) in a turned frame
 * under a copper cupola, over the pinned barrel that plays them. A bat hangs in the great bell for
 * its clapper, one eye open.
 */
export const draw: DeviceDraw | null = (k) => {
  const bell = (i: number, x: number, w: number) => {
    const at = (pts: number[][]) => path(pts, x, 38.8, w);
    const body = `${at(BODY)}Z`;
    const [a, b] = [f(x - w / 4), f(x + w / 4)];
    const yoke = `M${a} 34H${b}V36Q${b} 38.4 ${x} 38.4Q${a} 38.4 ${a} 36Z`;
    const crown = `M${f(x - 1.7)} 37.6H${f(x + 1.7)}L${f(x + 1.3)} 39.4H${f(x - 1.3)}Z`;
    const lip = 38.8 + 0.875 * w;
    const t = lip + 0.8;
    const bat = (pts: number[][]) => path(pts, x, t, 0.88);
    const batD = `${bat(BAT)}Z`;
    return [
      `<g class="bell b${i}" style="transform-origin:${x}px 35.6px">`,
      cast(yoke + crown + body + (i === 1 ? batD : '')),
      k.inlay(crown, INK.brass, 0.9),
      k.inlay(body, INK.brass, 1.5),
      k.line(at([[-0.25, 0.1], [-0.28, 0.3, -0.27, 0.5, -0.36, 0.78]]), 0.12 * w, INK.gilt, 0.55),
      [0.92, 0.82, 0.72].map((s, j) => k.line(at(side(s, 0.16 + j * 0.06)), 0.6, INK.lacquer, 0.8 - j * 0.18)).join(''),
      k.line(at([[0.36, 0.5], [0.4, 0.6, 0.43, 0.68, 0.47, 0.76]]), 1, INK.lacquer, 0.5),
      k.line(at([...BOW, [0.46, 0.79], [0.2, 0.84, -0.2, 0.84, -0.46, 0.79]]), 0.6),
      k.fine(k.line(at([[-0.335, 0.2], [-0.12, 0.24, 0.12, 0.24, 0.335, 0.2], [0.335, 0.27], [0.12, 0.31, -0.12, 0.31, -0.335, 0.27]]), 0.45, INK.lacquer, 0.8)),
      k.glint(at([[-0.25, 0.1], [-0.27, 0.25, -0.27, 0.42, -0.31, 0.6]]), 1.1),
      k.inlay(oval(x, lip, 0.44 * w, 0.06 * w), INK.lacquer, 0.6),
      i === 1
        ? k.odd([
          [1.6, 0.7].map((v, j) => k.line(`M${x} ${f(lip - 0.4)}V${f(t + 0.4)}`, v, j ? INK.brass : INK.lacquer)).join(''),
          k.inlay(batD, INK.umber, 0.9),
          k.tone(`${bat([...BAT.slice(0, 3), [0, 8.8], [-3, 8.1], ...BAT.slice(-2)])}Z`, INK.oxblood, 0.6),
          k.line(bat([[1, 0.7], [2.3, 2.4, 2.8, 5, 2.5, 7.8]]) + bat([[-1, 0.7], [-2.3, 2.4, -2.8, 5, -2.5, 7.8]]) + bat([[0.2, 1.2], [0.6, 3.6, 0.4, 6.4, 0, 8.4]]), 0.45, INK.lacquer, 0.9),
          k.inlay(`${bat([[2.5, 10.8], [4, 13], [1.5, 11.5]])}Z${bat([[-2.5, 10.8], [-4, 13], [-1.5, 11.5]])}Z`, INK.vellum, 0.3),
          k.glint(bat([[-3.2, 3], [-3.4, 4.4, -3.4, 5.6, -3.2, 6.8]]), 0.5),
          k.inlay(oval(x + 0.9, t + 8.8, 0.6), INK.gilt, 0.35),
          k.line(`M${f(x - 1.5)} ${f(t + 8.7)}q0.6 0.5 1.2 0`, 0.5),
        ].join(''))
        : k.line(`M${x} ${f(lip - 0.4)}V${f(lip + 0.07 * w)}`, 0.8) + k.inlay(oval(x, lip + 0.11 * w, 0.075 * w), INK.umber, 0.8),
      k.inlay(yoke, INK.umber, 1.1),
      k.line(`M${f(x - w / 7.3)} 34V38M${f(x + w / 7.3)} 34V38`, 0.7, INK.brass),
      k.inlay(oval(x, 35.6, 1.1), INK.brass, 0.6),
      `</g>`,
    ].join('');
  };
  const post = (x: number) => `M${x - 2.2} 35.6h4.4v4.8c1.4 1 1.4 4 0 5v11.6c1.8 1.6 1.8 5.8 0 7.2v8.4h-4.4v-8.4c-1.8-1.4-1.8-5.6 0-7.2v-11.6c-1.4-1-1.4-4 0-5Z`;
  const ends = (x: number) => `M${x - 3.6} 32.4h7.2v1.2l-1.2 2h-4.8l-1.2-2Zm1.2 40h4.8l1.2 1.8v1.2h-7.2v-1.2Zm-0.4-27.8h5.6v1.6h-5.6Zm0.2 11.2h5.2v1.6h-5.2Z`;
  const posts = post(10) + post(90);
  const box = 'M5.4 77.6H94.6V91.6H5.4Z';
  const lintel = 'M4 24.6H96V30.8H4Z';
  const dome = (pts: number[][]) => path(pts, 50, 6.2, 36, 17.2);
  let pins = '';
  for (let i = 0; i < 21; i++) pins += oval(31.4 + ((i * 29) % 38), 83.6 + (i % 3) * 1.4, 0.33);
  return [
    // The case and its barrel.
    k.part(oval(12.4, 94.4, 5, 2.6) + oval(87.6, 94.4, 5, 2.6), INK.brass, 1.1),
    k.part(box, INK.umber, 1.5),
    k.shade(box, 8, 1.7, 0.4),
    k.inlay('M26 80.8H74V89.2H26Z', INK.lacquer, 1),
    k.inlay('M29.6 82.2h40.8c2.4 0 2.4 5.6 0 5.6h-40.8c-2.4 0-2.4-5.6 0-5.6Z', INK.brass, 0.9),
    k.glint('M30.4 83.2H58', 0.6),
    k.fine(k.inlay(pins, INK.lacquer, 0.2)),
    k.part('M3.6 75.2H96.4V77.8H3.6ZM3.6 91.4H96.4V93.8H3.6Z', INK.brass, 1.2),
    k.glint('M5.4 76.2H28M5.4 92.4H18', 0.8),
    // The frame and cupola.
    k.part(posts, INK.umber, 1.4),
    k.shade(posts, 90, 1, 0.5),
    k.glint('M8.6 36.6V71.8M88.6 36.6V71.8', 0.6),
    k.part(ends(10) + ends(90), INK.brass, 1),
    k.part('M12.4 32.4H19.6Q13.4 33.4 12.4 39.6ZM80.4 32.4H87.6V39.6Q86.6 33.4 80.4 32.4Z', INK.brass, 0.9),
    k.part([30.8, 56.3, 75.6].map((x) => `M${f(x - 1.4)} 31H${f(x + 1.4)}V36.6H${f(x - 1.4)}Z`).join(''), INK.brass, 0.9),
    k.part(lintel, INK.umber, 1.5),
    k.shade(`${lintel}M27 85.4H73V88H27Z`, 0, 1, 0.5),
    k.part('M4.6 30.6H95.4V32.4H4.6Z', INK.brass, 1.1),
    k.inlay(oval(50, 27.7, 7.4, 2.3), INK.brass, 0.7),
    k.fine(k.line('M45 27H55M46.2 28.5H53.8', 0.45, INK.lacquer, 0.7)),
    k.part(oval(7.4, 20.6, 1.9) + oval(92.6, 20.6, 1.9), INK.brass, 1),
    k.part(`${dome(BODY)}Z`, INK.verdigris, 1.5),
    k.shade(`${dome([[0, 0], ...BODY.slice(1, 4), [0.5, 0.95, 0, 0.95, 0, 0.94]])}Z`, 70, 1.2, 0.5),
    k.line([0.75, 0.4, -0.4, -0.75].map((s) => dome(side(s, 0.02))).join('') + dome([[0, 0], [0, 0.93]]), 0.55, INK.lacquer, 0.8),
    k.line(dome(BOW), 0.6),
    k.glint(dome([[-0.24, 0.12], [-0.28, 0.3, -0.29, 0.5, -0.38, 0.74]]), 0.9),
    k.part('M3 22.4H97V24.8H3Z', INK.brass, 1.2),
    k.glint('M5 23.4H22', 0.7),
    k.part(`M48.9 6.6V5.2H51.1V6.6Z${oval(50, 3.6, 1.8)}`, INK.brass, 1),
    k.glint('M48.8 3.1C49.1 2.6 49.5 2.3 50 2.3', 0.6),
    // The bells, 12 : 8 : 6.
    bell(1, 30.8, 25.2),
    bell(2, 56.3, 16.8),
    bell(3, 75.6, 12.6),
  ].join('');
};
