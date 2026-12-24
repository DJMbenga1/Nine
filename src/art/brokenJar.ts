import { M, cutout, shadeIn, seed } from './bellwork';
import { pt } from './ink';

/** What is left of the jar of stones: its foot with a torn edge, the lid lying by it, and splinters. `box` is where the jar stood. */
export function brokenJar({ x, y, width: w, height: h }: { x: number; y: number; width: number; height: number }): string {
  const at = (u: number, v: number) => pt(x + u * w, y + h - v * h);
  const shape = (...points: [number, number][]) => points.map(([u, v]) => at(u, v));
  const path = (pts: ReturnType<typeof shape>) => `M${pts.map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join('L')}Z`;
  const back = shape([.1, .06], [.1, .3], [.24, .22], [.36, .36], [.52, .2], [.66, .32], [.78, .18], [.9, .4], [.9, .06]);
  const front = shape([.06, .03], [.05, .42], [.17, .25], [.27, .31], [.38, .11], [.55, .17], [.7, .1], [.8, .24], [.95, .5], [.94, .03], [.86, 0], [.14, 0]);
  const lid = shape([.32, .17], [.98, .02], [1.02, .12], [.37, .28]);
  const splinters: [number, number][][] = [
    [[-.16, 0], [-.05, .1], [.01, .01]], [[1.02, 0], [1.13, .13], [1.17, .01]], [[-.02, 0], [.06, .05], [.1, 0]],
  ];
  return `<g class="jar-broken" stroke-linejoin="round">
    ${cutout(path(back), M.leaf, 1.2, ' fill-opacity=".45"')}
    ${cutout(path(lid), M.cloth, 1.6)}${shadeIn(lid, 80, 3, seed('jar-lid'), .8)}
    ${cutout(path(front), M.leaf, 1.8, ' fill-opacity=".55"')}
    ${splinters.map((points) => cutout(path(shape(...points)), M.leaf, 1.3)).join('')}
    <rect x="${x}" y="${y + h * .5}" width="${w}" height="${h * .5}" fill="transparent"/>
  </g>`;
}
