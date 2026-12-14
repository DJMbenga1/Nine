import { INK } from '../palette';
import type { DeviceDraw } from './kit';

/** A swinging part's shadow, cast inside its group so that it swings with it. */
const cast = (d: string) => `<path d="${d}" transform="translate(2.2 3.2)" fill="${INK.lacquer}" opacity="0.5"/>`;
const circ = (r: number, x: number, y: number) => `M${x - r} ${y}a${r} ${r} 0 1 1 ${2 * r} 0a${r} ${r} 0 1 1 ${-2 * r} 0Z`;
/** A pan on the hook at x: its dish seen from above, and its bowl in front. */
const rim = (x: number) => `M${x - 9.6} 66a9.6 2.4 0 1 1 19.2 0a9.6 2.4 0 1 1 -19.2 0Z`;
const bowl = (x: number) => `M${x - 9.6} 66a9.6 2.4 0 0 0 19.2 0C${x + 9.6} 70.8 ${x + 5.2} 73.4 ${x} 73.4S${x - 9.6} 70.8 ${x - 9.6} 66Z`;
const legL = 'M47 81.6C43 82.2 39.4 84.2 37 87.4C35.2 89.8 33.4 92.4 30.8 93.4C30 93.8 29.6 94.4 29.8 95.2H24.4C23.8 94.2 24.4 93 25.6 92.6C28.2 91.6 30.4 88.6 32.4 85.6C35.6 81.2 40.6 79 45.6 78.4Z';
const legR = 'M54.4 78.4C59.4 79 64.4 81.2 67.6 85.6C69.6 88.6 71.8 91.6 74.4 92.6C75.6 93 76.2 94.2 75.6 95.2H70.2C70.4 94.4 70 93.8 69.2 93.4C66.6 92.4 64.8 89.8 63 87.4C60.6 84.2 57 82.2 53 81.6Z';

/**
 * The Balance: a trussed beam on a turned column with an index for its tongue, on three scrolled
 * feet. In one pan an iron weight; in the other a flame burning on nothing, weighing as much.
 */
export const draw: DeviceDraw | null = (k) => {
  const under = 'V22.8C76 23.2 62 24.8 53.6 26.2C51.6 27.4 48.4 27.4 46.4 26.2C38 24.8 24 23.2 13.4 22.8Z';
  const beam = `M13.4 19.2C24 18.8 38 17.2 46.4 15.8C48.4 14.6 51.6 14.6 53.6 15.8C62 17.2 76 18.8 86.6 19.2${under}`;
  const flank = 'H53V29.6C54 29.8 54.2 32.6 53 32.8L52.2 33.4V57.6C54.6 58.6 55 63.6 52.6 65.4L52.2 65.8V76.4';
  const column = `M47 26${flank}H47.8V65.8L47.4 65.4C45 63.6 45.4 58.6 47.8 57.6V33.4L47 32.8C45.8 32.6 46 29.8 47 29.6Z`;
  const weight = 'M9.2 56.4C9.2 55.2 11.4 54.4 14 54.4S18.8 55.2 18.8 56.4V68.6C18.8 69.8 16.6 70.6 14 70.6S9.2 69.8 9.2 68.6Z';
  const knob = `M13 54.8V52.6H15V54.8Z${circ(2.1, 14, 50.8)}`;
  const fire = 'M86 70C82 69.8 80.4 65.8 81 62.4C81.6 59 84.2 57.4 84.6 54C84.8 52.2 84.4 50.4 83.6 49C87 50.4 89.8 53.8 90.2 57.4C90.6 59.8 89.8 61.2 90.2 62.6C90.8 61.6 91.2 60.6 91.2 59.4C92.6 61.6 92.4 66 90.2 68.2C89 69.4 87.6 70 86 70Z';
  const needle = 'M49 26L50 47.8L51 26Z';
  let scale = '';
  for (let a = 80; a <= 100; a += 2.5) {
    const [c, s] = [Math.cos((a * Math.PI) / 180), Math.sin((a * Math.PI) / 180)];
    const r = a === 90 ? 24.6 : a % 5 ? 26.6 : 25.6;
    scale += `M${(50 + c * r).toFixed(1)} ${(21 + s * r).toFixed(1)}L${(50 + c * 28).toFixed(1)} ${(21 + s * 28).toFixed(1)}`;
  }
  // Each pan is grouped about its hook, so the stylesheet can turn it back against the beam to hang plumb.
  const pan = (x: number, load: string, heft = '', dark = '') => {
    const chain = `M${x} 27.6L${x - 9.2} 66M${x} 27.6L${x + 9.2} 66`;
    return [
      `<g class="pan" style="transform-origin:${x}px 27.6px">`,
      cast(rim(x) + bowl(x) + heft),
      k.line(chain, 1.5),
      k.line(chain, 0.6, INK.brass),
      k.inlay(rim(x), INK.brass, 0.9),
      k.tone(rim(x), INK.lacquer, 0.3),
      load,
      k.inlay(bowl(x), INK.brass, 1.3),
      k.shade(`M${x} 68.4A9.6 2.4 0 0 0 ${x + 9.6} 66C${x + 9.6} 70.8 ${x + 5.2} 73.4 ${x} 73.4Z${dark}`, 120, 0.9, 0.55),
      k.glint(`M${x - 7.8} 68.6C${x - 6.6} 70.4 ${x - 4.6} 71.6 ${x - 2.4} 72`, 0.8),
      `</g>`,
    ].join('');
  };
  return [
    // Three scrolled feet and a turned column, with the index on it.
    k.part(legL + legR, INK.brass, 1.3),
    k.shade(`${legR}M47 81.6C43 82.2 39.4 84.2 37 87.4C35.2 89.8 33.4 92.4 30.8 93.4L29 92.4C31 91 33 88.6 34.6 86.4C37.4 82.6 41.4 80.6 46 80Z`, 90, 1, 0.5),
    k.glint('M44.6 79.4C40 80.4 36 82.6 33.2 86.2C31.6 88.4 29.6 90.8 27.4 92.2M55.4 79.4C59 80 62.4 81.6 65 84.2', 0.7),
    k.part('M48.2 82H51.8L52.4 92.2C54 92.8 55 94 54.8 95.8H45.2C45 94 46 92.8 47.6 92.2Z', INK.brass, 1.3),
    k.part('M44.4 76H55.6C57 77.6 57 81 55.6 82.6H44.4C43 81 43 77.6 44.4 76Z', INK.brass, 1.3),
    k.glint('M45 77.6C44.6 78.6 44.6 80 45 81', 0.8),
    k.part('M48.9 21L49.3 13.4H50.7L51.1 21Z', INK.brass, 0.9),
    k.part(circ(2.4, 50, 10.6), INK.brass, 1),
    k.part('M49.3 8.4L50 4.4L50.7 8.4Z', INK.brass, 0.8),
    k.glint('M48.4 9.8C48.8 9 49.4 8.6 50.2 8.5', 0.7),
    k.part('M46.4 19H53.6L53 26H47Z', INK.brass, 1.1),
    k.part(column, INK.brass, 1.3),
    k.shade(`M51 26${flank}H51ZM50 82H51.8L52.4 92.2C54 92.8 55 94 54.8 95.8H50ZM50 76H55.6C57 77.6 57 81 55.6 82.6H50Z`, 90, 0.9, 0.55),
    k.glint('M48.6 34V57M47 59.4C46.4 61 46.6 62.6 47.4 63.8M48.6 66.4V75.6', 0.7),
    k.part('M44.8 45.3A24.8 24.8 0 0 0 55.2 45.3L55.9 48.8A28.4 28.4 0 0 1 44.1 48.8Z', INK.brass, 1),
    k.line(scale, 0.5),
    // The beam and all it carries swings.
    `<g class="beam" style="transform-origin:50px 21px">`,
    cast(beam + circ(2.8, 14, 21) + circ(2.8, 86, 21) + needle),
    pan(14, [
      k.inlay(weight, INK.umber, 1.1),
      k.line('M9.2 56.4C9.2 57.6 11.4 58.4 14 58.4S18.8 57.6 18.8 56.4', 0.6),
      k.glint('M10.6 59.4V67', 0.9),
      k.fine(k.line('M11.6 62.4H16.4', 0.5, INK.vellum, 0.8)),
      k.inlay(knob, INK.brass, 0.8),
      k.glint('M12.8 50C13 49.4 13.4 49.1 14 49', 0.6),
    ].join(''), weight + knob, 'M14 54.4C16.6 54.4 18.8 55.2 18.8 56.4V68.6C18.8 69.8 16.6 70.6 14 70.6Z'),
    pan(86, k.odd([
      k.inlay(fire, INK.gilt, 0.9),
      k.inlay('M82.8 67.2C82.8 65.6 84.2 64.6 86 64.6S89.2 65.6 89.2 67.2C89.2 68.6 87.8 69.4 86 69.4S82.8 68.6 82.8 67.2Z', INK.lapis, 0.6),
      k.inlay('M86 68.6C84.2 68.4 83.6 66.2 84 64.4C84.4 62.6 85.8 61.2 86 59C87.8 60.8 88.6 62.8 88.4 65C88.2 67 87.2 68.6 86 68.6Z', INK.bone, 0.5),
      k.fine(k.line('M86.4 47.6C85.2 45.6 87.4 43.8 86.2 41.8C85.6 40.8 86.2 39.8 86.8 39.2', 0.5, INK.vellum, 0.8)),
    ].join(''))),
    k.inlay(beam, INK.brass, 1.4),
    k.shade(`M13.4 21H86.6${under}`, 0, 0.9, 0.5),
    k.inlay('M21 21L25.6 19.8L30.2 21L25.6 22.2ZM32.8 21L37.6 19.2L42.4 21L37.6 22.8ZM79 21L74.4 19.8L69.8 21L74.4 22.2ZM67.2 21L62.4 19.2L57.6 21L62.4 22.8Z', INK.lacquer, 0.4),
    k.glint('M16 19.8C26 19.2 38 17.8 45.8 16.6', 0.8),
    k.inlay(circ(2.8, 14, 21) + circ(2.8, 86, 21), INK.brass, 1.1),
    k.line('M14 23.8V27.6M86 23.8V27.6', 1.1),
    k.inlay(needle, INK.brass, 0.7),
    k.inlay(circ(3.8, 50, 21), INK.brass, 1.1),
    k.inlay(circ(1.1, 50, 21), INK.lacquer, 0.4),
    k.glint('M47.4 19.6C47.8 18.8 48.6 18.2 49.6 18.1M12.4 19.8C12.8 19.2 13.4 18.9 14 18.9M84.4 19.8C84.8 19.2 85.4 18.9 86 18.9', 0.6),
    `</g>`,
  ].join('');
};
