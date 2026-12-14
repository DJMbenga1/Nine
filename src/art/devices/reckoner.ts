import { INK } from '../palette';
import type { DeviceDraw } from './kit';

/**
 * The Reckoner: a counting frame of walnut, brass-cornered, on brass ball feet, with four brass wires
 * of turned ivory beads before an ebonized board. The marks on the board beneath the beads are worn
 * smooth where thumbs have pushed them. The last bead on the last wire is a skull.
 */
export const draw: DeviceDraw | null = (k) => {
  const { lacquer: L, brass: B, umber: U, bone: N, vellum: W, gilt: G, oxblood: R } = INK;
  const r1 = (svg: string) => svg.replace(/\d+\.\d{4,}/g, (n) => String(+(+n).toFixed(1)));
  const disc = (x: number, y: number, r: number) => `M${x - r} ${y} A${r} ${r} 0 1 1 ${x + r} ${y} A${r} ${r} 0 1 1 ${x - r} ${y} Z`;
  const frame = 'M8 15 H92 V83 H8 Z M14.6 21.6 V76.4 H85.4 V21.6 Z';
  const board = 'M14.6 21.6 H85.4 V76.4 H14.6 Z';
  const fillet = 'M14.6 21.6 H85.4 V76.4 H14.6 Z M16 23 V75 H84 V23 Z';
  const crest = 'M33 15.2 C34.6 9.8 41 5.6 50 5.6 C59 5.6 65.4 9.8 67 15.2 Z';
  const urn = (x: number) => r1(`M${x - 3.2} 15.2 C${x - 3.2} 13.4 ${x - 2.4} 12.6 ${x - 1.4} 12.2 C${x - 2.8} 11 ${x - 2.6} 8.4 ${x} 5.8 C${x + 2.6} 8.4 ${x + 2.8} 11 ${x + 1.4} 12.2 C${x + 2.4} 12.6 ${x + 3.2} 13.4 ${x + 3.2} 15.2 Z`);
  const ROWS = [29, 42.6, 56.2, 69.8];
  const COUNT = [3, 1, 4, 1];
  const bead = (x: number, y: number) => `M${x - 3.9} ${y - 1.2} C${x - 3.2} ${y - 3.4} ${x - 1.4} ${y - 5.9} ${x} ${y - 5.9} C${x + 1.4} ${y - 5.9} ${x + 3.2} ${y - 3.4} ${x + 3.9} ${y - 1.2} V${y + 1.2} C${x + 3.2} ${y + 3.4} ${x + 1.4} ${y + 5.9} ${x} ${y + 5.9} C${x - 1.4} ${y + 5.9} ${x - 3.2} ${y + 3.4} ${x - 3.9} ${y + 1.2} Z`;
  const turned = (x: number, y: number) => [
    `<path d="${bead(x, y)}" transform="translate(1.1 1.5)" fill="${L}" opacity="0.55"/>`,
    k.inlay(bead(x, y), N, 0.9),
    k.tone(`M${x} ${y - 5.9} C${x + 1.4} ${y - 5.9} ${x + 3.2} ${y - 3.4} ${x + 3.9} ${y - 1.2} V${y + 1.2} C${x + 3.2} ${y + 3.4} ${x + 1.4} ${y + 5.9} ${x} ${y + 5.9} Z`, W, 0.95),
    k.tone(`M${x + 3.9} ${y + 1.2} C${x + 3.2} ${y + 3.4} ${x + 1.4} ${y + 5.9} ${x} ${y + 5.9} C${x + 1.2} ${y + 4.2} ${x + 2.6} ${y + 2.4} ${x + 3.9} ${y + 1.2} Z`, U, 0.55),
    k.glint(`M${x - 2.8} ${y - 2} C${x - 2.2} ${y - 3.4} ${x - 1.4} ${y - 4.6} ${x - 0.5} ${y - 5}`, 0.9),
  ].join('');
  let beads = '';
  ROWS.forEach((y, row) => {
    for (let i = 0; i < 5; i++) {
      const moving = i < COUNT[row];
      if (row === 3 && i === 4) continue;
      beads += `<g class="bead${moving ? '' : ' rest'}" style="--row:${row}">${r1(turned(moving ? 21 + i * 10 : 79 - (4 - i) * 10, y))}</g>`;
    }
  });
  // The marks beneath the beads, worn away where the beads have travelled.
  let marks = '';
  let worn = '';
  ROWS.forEach((y, row) => {
    const from = 26 + COUNT[row] * 10;
    for (let x = from + 1; x < from + 8; x += 2.6) {
      const m = `M${x.toFixed(1)} ${y - 4.4}v1.8M${x.toFixed(1)} ${y + 2.6}v1.8`;
      if (x < from + 3 || x > from + 6) marks += m;
      else worn += m;
    }
  });
  const skull = 'M74.4 69.2 C74.2 65.6 76.4 63.6 79 63.6 C81.6 63.6 83.8 65.6 83.6 69.2 C83.6 70.8 82.8 71.8 82.4 72.4 V74.6 C82.4 75.4 81.8 76 81 76 H77 C76.2 76 75.6 75.4 75.6 74.6 V72.4 C75.2 71.8 74.4 70.8 74.4 69.2 Z';
  return r1([
    k.part(disc(17, 89.8, 4.6), B, 1.3),
    k.part(disc(83, 89.8, 4.6), B, 1.3),
    k.part('M12.4 83 H21.6 Q21.6 85.4 20 85.4 H14 Q12.4 85.4 12.4 83 Z M78.4 83 H87.6 Q87.6 85.4 86 85.4 H80 Q78.4 85.4 78.4 83 Z', B, 1.1),
    k.glint('M13.4 90 C13.6 88.6 14.2 87.4 15.2 86.8 M79.4 90 C79.6 88.6 80.2 87.4 81.2 86.8 M14 84.2 H16.4 M80 84.2 H82.4', 0.8),
    k.part(crest, U, 1.4),
    k.glint('M36 12.6 C38 9.6 42 7.4 46.6 7', 0.8),
    k.inlay(disc(50, 10.8, 2.8), B, 0.9),
    k.inlay(disc(50, 10.8, 1.5), R, 0.6),
    `<circle cx="49.5" cy="10.3" r="0.45" fill="${N}"/>`,
    k.part(urn(11.4), B, 1.1),
    k.part(urn(88.6), B, 1.1),
    k.glint('M10 11 C10 9.8 10.4 8.8 11 8.2 M87.2 11 C87.2 9.8 87.6 8.8 88.2 8.2', 0.6),
    k.part(board, U),
    k.tone(board, L, 0.6),
    k.shade(board, 90, 2.6, 0.25),
    k.fine(k.line(marks, 0.5, W, 0.45) + k.line(worn, 0.5, W, 0.15)),
    ...ROWS.map((y) => k.line(`M14.6 ${y} H85.4`, 1.9) + k.line(`M14.6 ${y} H85.4`, 0.8, B)),
    ...ROWS.map((y, row) => k.line(`M${27 + COUNT[row] * 10} ${y - 0.2} H${33 + COUNT[row] * 10}`, 0.5, G, 0.9)),
    beads,
    // The last bead on the last wire.
    k.odd(`<g class="bead rest" style="--row:3">${[
      `<path d="${skull}" transform="translate(1.1 1.5)" fill="${L}" opacity="0.55"/>`,
      k.inlay(skull, N, 0.9),
      k.tone('M81.4 64.2 C83 65.2 83.8 67 83.6 69.2 C83.6 70.8 82.8 71.8 82.4 72.4 V74.6 C82.4 75.4 81.8 76 81 76 H79.6 C81.4 72.8 82.6 68.4 81.4 64.2 Z', W, 0.95),
      `<g fill="${L}"><ellipse cx="77" cy="69.2" rx="1.3" ry="1.5"/><ellipse cx="81" cy="69.2" rx="1.3" ry="1.5"/><path d="M79 71 L78.2 72.6 H79.8 Z"/></g>`,
      k.line('M76.2 73.8 H81.8 M77.4 73.8 V75.8 M78.6 73.8 V75.8 M79.8 73.8 V75.8 M81 73.8 V75.8', 0.4),
      k.glint('M75.6 67.8 C75.6 66.2 76.6 64.8 78 64.4', 0.8),
    ].join('')}</g>`),
    // The frame: walnut, a brass fillet inside, brass at the corners.
    k.part(frame, U),
    k.fine(k.line('M10 17.4 H90 M10 19.4 H62 M10.6 30 V70 M12.4 24 V60 M20 80 H84 M88 30 V70', 0.4, W, 0.3)),
    k.tone('M8 15 H92 L85.4 21.6 H14.6 V76.4 L8 83 Z', W, 0.18),
    k.tone('M9.4 34 Q11.6 30.6 13.6 33.4 Q14 44 12.8 53 Q10.4 55 9.4 50.6 Z', W, 0.22),
    // Shadow sides: the feet, the crest, the finials, the right stile and the bottom rail.
    k.shade('M17 85.2 A4.6 4.6 0 0 1 17 94.4 Z M83 85.2 A4.6 4.6 0 0 1 83 94.4 Z M17 83 H21.6 Q21.6 85.4 20 85.4 H17 Z M83 83 H87.6 Q87.6 85.4 86 85.4 H83 Z M50 5.6 C59 5.6 65.4 9.8 67 15.2 H50 Z M88.6 5.8 C91.2 8.4 91.4 11 90 12.2 C91 12.6 91.8 13.4 91.8 15.2 H88.6 Z M11.4 5.8 C14 8.4 14.2 11 12.8 12.2 C13.8 12.6 14.6 13.4 14.6 15.2 H11.4 Z M85.4 15 H92 V83 H85.4 Z', 90, 1, 0.5),
    k.shade('M8 76.4 H92 V83 H8 Z', 0, 1.3, 0.4),
    k.line('M8 15 L14.6 21.6 M92 15 L85.4 21.6 M8 83 L14.6 76.4 M92 83 L85.4 76.4', 0.5, L, 0.7),
    k.inlay(fillet, B, 0.7),
    k.tone('M84 23 H85.4 V76.4 H14.6 V75 H84 Z', L, 0.45),
    ...[[8, 15, 1, 1], [92, 15, -1, 1], [8, 83, 1, -1], [92, 83, -1, -1]].map(([x, y, sx, sy]) =>
      k.inlay(`M${x} ${y} H${x + 8.6 * sx} V${y + 2.4 * sy} H${x + 2.4 * sx} V${y + 8.6 * sy} H${x} Z`, B, 0.8)),
    k.fine(k.line([[13, 16.2], [9.2, 20], [87, 16.2], [90.8, 20], [13, 81.8], [9.2, 78], [87, 81.8], [90.8, 78]].map(([x, y]) => `M${x} ${y}h0`).join(''), 1)),
    k.glint('M9.6 28 V40', 0.9),
    k.glint('M22 16.4 H40', 0.8),
  ].join(''));
};
