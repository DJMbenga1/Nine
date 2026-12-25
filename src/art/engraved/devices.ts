import type { InstrumentId } from '../../game/types';
import { lines, n2, solid, unique } from '../ink';
import { hash } from '../rough';
import { objectInk, pigmentBlocks } from './finishes';
import { HAND, LEAF, MARK, PRINT } from './kit';

// Plate II, Fig. 8. A device occupies 30 × 22 plate units. Use the same paper,
// pigment blocks and heraldic cuts as the relics. Pivots are in plate units too.
type Draw = (fill: ReturnType<typeof pigmentBlocks>['finish']) => string;
const repeat = (n: number, draw: (i: number) => string) => Array.from({ length: n }, (_, i) => draw(i)).join('');
const cut = (d: string, width = .22, ink: string = PRINT) => lines(d, width, ink);
const part = (d: string, fill: string = MARK, width = .4) =>
  solid(d, fill, ` stroke="${PRINT}" stroke-width="${width}"`);
const disc = (x: number, y: number, radius: number, fill: string = MARK, width = .32, stroke: string = PRINT) =>
  `<circle cx="${x}" cy="${y}" r="${radius}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`;
const pivot = (name: string, x: number, y: number, body: string) =>
  `<g class="${name}" style="transform-origin:${x}px ${y}px">${body}</g>`;
const mirror = (half: string) => half + `<g transform="translate(30 0) scale(-1 1)">${half}</g>`;
const ground = (x: number, end: number) =>
  cut(`M${x} 20.6H${end}M${x + 1} 21.12H${end - 2}M${x + 5} 21.55H${end - 1}`, .17);

/** The rete turns over a ruled sky. One pointer reaches past the graduated limb. */
const astrolabe: Draw = fill => {
  const brass = fill('brass');
  const at = (degrees: number, radius: number) => {
    const t = degrees * Math.PI / 180;
    return `${n2(15 + Math.cos(t) * radius)} ${n2(12.4 + Math.sin(t) * radius)}`;
  };
  const limb = disc(15, 1.7, 1.31, 'none', .46)
    + part('M11 5.2Q13 4.6 13.4 3L15 2.6L16.6 3Q17 4.6 19 5.2Z', brass)
    + cut('M13.6 3.9Q15 2.9 16.4 3.9')
    + disc(15, 12.4, 8.85, brass, .53)
    + disc(15, 12.4, 8.36, 'none', .16)
    + cut(repeat(60, i => `M${at(i * 6, 8.38)}L${at(i * 6, i % 5 ? 7.88 : 7.25)}`), .19)
    + disc(15, 12.4, 7.23, fill('blue'), .39)
    + cut('M7.9 12.4H22.1M15 5.3V19.5M8.4 12.4Q15 4.6 21.6 12.4Q15 20.2 8.4 12.4M9.6 16.7Q15 8.5 20.4 16.7', .19, LEAF);
  const rete = disc(15.65, 11.2, 5.15, 'none', .65) + disc(15.65, 11.2, 5.15, 'none', .27, LEAF)
    + cut('M15 6.1V16.3M10.7 9.3L15 12.4L20.4 9.4M15 12.4Q14.7 16.6 11 17.6M19.4 7.9Q22.1 8.4 23.4 8', .36)
    + part('M23.4 6.75L23.7 7.7L24.6 8L23.7 8.3L23.4 9.25L23.1 8.3L22.2 8L23.1 7.7Z', LEAF, .26)
    + cut('M10.7 9.3L10 8.7M15 6.1L16 7.7M19.3 14.9L20.9 15.7M11 17.6L11.7 16', .48);
  const rule = part('M6.7 12.4L8 11.84H22L23.3 12.4L22 12.96H8Z', LEAF, .35)
    + cut('M8.2 11.8V10.7H9V11.8M21 13V14H21.8V13M9 12.4H13.8M16.2 12.4H21', .25);
  return limb + pivot('rete', 15, 12.4, rete) + pivot('alidade', 15, 12.4, rule)
    + disc(15, 12.4, 1, brass) + disc(15, 12.4, .44, objectInk.oxblood, .16);
};

/** Three cast bells and a bare hook, each bell fluted on the side away from the light. */
const carillon: Draw = fill => {
  const wood = fill('wood');
  const frame = mirror(
    part('M2.1 4.7H3.4V18.5H2.1Z', wood)
    + part('M1.6 4.6H4L3.5 6H2ZM1.6 18.4L2 16.8H3.5L4 18.4Z', MARK, .32)
    + cut('M2.48 6V16.6M1.9 5.3H3.7M2 17.5H3.5', .18)
    + solid('M3.6 8.4V4.8H6.5Q4.3 5.1 3.6 8.4', PRINT))
    + part('M1 4.7V3.2H8Q11.5 3.2 13.7 1L15 .6L16.3 1Q18.5 3.2 22 3.2H29V4.7Z', fill('green'))
    + cut('M.7 3.35H29.3M1.2 4.85H28.8', .35)
    + disc(15, 2.65, 1.13, LEAF) + disc(15, 2.65, .38, PRINT, .1)
    + part('M1.5 18.4H28.5V20.45H1.5Z', wood)
    + cut('M.7 18.25H29.3M.5 20.45H29.5', .42)
    + cut('M2 19H27.9', .18, MARK);
  return ground(1, 29) + frame + repeat(4, i => {
    const x = 6.6 + i * 5.6;
    // The second hook has lost its bell: 12, 9, 8 and 6, and the 9 is gone.
    if (i === 1) return cut(`M${x} 4.8v1.5q0 1.1 -.9 1.1t-.7 -.9`, .42);
    const h = 8.45 - i * 1.28;
    // Local origin at the crown. The lip, inside shadow and clapper keep
    // their thickness even on the shortest bell.
    const bell = cut('M0 -1.52V.3', .39)
      + disc(0, 0, .65, 'none', .36)
      + part(`M-2.34 ${h}C-1.32 ${h - 1.2} -.95 2.2 -1.38 .65Q0 -.16 1.38 .65C.95 2.2 1.32 ${h - 1.2} 2.34 ${h}Z`, fill('brass'))
      + cut(`M-1.3 1.25H1.3M-1.67 ${h - .87}H1.67M-1.93 ${h - .42}H1.93`, .21)
      + cut(repeat(4, j => `M${j * .27 + .16} 1.45Q${.25 + j * .26} ${h - 2} ${.46 + j * .35} ${h - .88}`), .18)
      + solid(`M-2.36 ${h}q2.36 -.56 4.72 0q-2.4 1.02 -4.72 0`, PRINT)
      + disc(0, h + .85, .58, objectInk.oxblood, .26);
    return pivot(`bell b${i || 1}`, x, 4.8, `<g transform="translate(${x} 6.25)">${bell}</g>`);
  });
};

/** A plumb line falls between the two pans. One holds a weight, the other a flame. */
const balance: Draw = fill => {
  const brass = fill('brass');
  const stand = part('M8.4 20.38L8.8 19.4Q12.8 19.2 13.7 16.5H16.3Q17.2 19.2 21.2 19.4L21.6 20.38Z', brass)
    + part('M13.6 16.5L14.3 14.3V5L15 1.1L15.7 5V14.3L16.4 16.5Z', LEAF)
    + cut('M15.15 7V14.4M13.8 14.5H16.2M13 16.8H17M12.6 17.45H17.4M9 19.47H21', .32)
    + cut(repeat(7, i => `M${15 + i * .23} 17.6l${i * .2} 1.8`), .17)
    + disc(15, 1.03, .64, brass);
  const pan = (x: number, weight: boolean) => {
    const load = weight
      ? disc(x, 10.9, .82, 'none', .42) + part('M2.55 14.35L3.3 11.6H5.5L6.25 14.35Z', fill('umber'))
        + cut('M3.92 11.95L3.5 13.9', .28, LEAF)
      : part('M25.7 14.44C22.5 13 25.86 11.6 25.17 8.89Q29.1 13.27 25.7 14.44Z', LEAF, .35)
        + solid('M25.67 14.25Q24.79 13.5 25.89 11.74Q26.98 13.73 25.67 14.25', objectInk.oxblood)
        + cut('M24.2 10.6l-.5 -.85M27.7 10l.37 -.64M26.6 8.86l.22 -.81', .19);
    const bowl = part('M-3.65 14.4Q0 18.7 3.65 14.4Z', brass, .36)
      + cut('M-3.9 14.3H3.9M-2.73 15Q0 15.45 2.73 15', .23)
      + cut('M.2 15.25v1.2M.65 15.2v1.19M1.1 15.2v1.05M1.55 15.2v.88M2 15.12v.75', .18);
    return pivot('pan', x, 5, load + `<g transform="translate(${x} 0)">${cut('M-3.6 14.3L0 5L3.6 14.3', .28)}${bowl}</g>`);
  };
  const beam = part('M3.3 5L15 3.45L26.7 5L15 5.95Z', brass)
    + mirror(cut('M5.75 4.9L12.9 4.4L12.9 5.29Z', .21) + disc(4.4, 5, .52, LEAF))
    + disc(15, 4.97, 1.12, fill('blue')) + disc(15, 5, .28, PRINT, .1);
  return ground(7, 24) + stand + pivot('beam', 15, 5, pan(4.4, true) + pan(25.6, false) + beam);
};

/** A brazen head on a turned foot. The quill sits behind a hinged jaw. */
const automaton: Draw = fill => {
  const brass = fill('brass');
  const plinth = part('M6 18.8H23V20.4H6Z', fill('wood'))
    + part('M8 18.8V17.9Q12 17.3 12.4 15.8V12H17V15.8Q17.35 17.3 21 17.9V18.8Z', brass)
    + cut('M11.9 15.84H17.5M11.6 16.44H17.8M8 18H21M14.6 14V16M15.3 14V16M16 13V16', .26)
    + solid('M14.18 19.42a.36 .36 0 1 1 .62 .23l.12 .45h-.85l.2 -.45Z', PRINT);
  const quill = part('M17.8 13Q19.7 5.5 26.3 .85Q26 4.1 24.7 6L23 6.9L24.2 6.8Q22.7 10.9 17.8 13Z', LEAF, .37)
    + cut('M16.3 15.3L25.2 2.8M20 10L21.2 6.9M21.3 8.3L22.6 5.42M22.63 6.46L23.57 4.38M20.5 10L22.35 9.07M21.45 8.42L23.2 7.62M23.7 5.34L25.23 4.26', .2);
  const head = part('M7.4 8.35C7.32 1.1 20.35 .84 20.48 8.1Q20.24 12.7 16.7 14.85L12.8 14.5L8.5 15.5L7.37 14.15L7.72 12.82L6.9 12.32L7.12 11.6L5.24 11.4L7.49 8.98Z', brass, .5)
    + cut('M7.67 7.45Q9 3.94 12.11 3.72M7.63 7.92Q9.24 6.76 11.18 8.05M7.63 11.35L8.42 11.52M7.43 12.49L9.36 12.1M15.6 13.73L17.2 13', .27)
    + part('M7.85 8.55Q9.57 7.7 10.86 8.85Q9.27 9.98 7.85 8.55Z', LEAF, .28)
    + disc(8.84, 8.8, .42, PRINT, .09)
    + cut('M8.8 9.84L9.63 10.43M9.36 9.66L10.77 10.46M10.1 9.45L11.53 10.2M10.7 9.2L11.78 9.74M17.5 4.15L19.94 8.2M16.53 4L19.92 9.45M16.31 4.87L19.47 10M16 5.56L19.1 10.7M16.5 7.78L18.81 11.35', .18)
    + part('M7.35 13.2Q10.1 13.03 15.43 10.77L16.55 12.72Q11.65 14.17 9.07 17.1L7.4 15.35Z', MARK)
    + cut('M7.9 13.95Q11 13.54 15 11.9M8.2 14.1L8.9 16.61M9.1 13.81L9.8 16.1M10 13.56L10.68 15.4M11 13.35L11.54 14.8M12 13L12.52 14.12M13 12.57L13.49 13.68', .24)
    + disc(16.58, 11.61, 1.42, brass) + disc(16.58, 11.61, .58, objectInk.oxblood, .25);
  const tooth = (i: number) => {
    const angle = Math.PI * i / 24;
    const radius = i % 4 < 2 ? 2.95 : 2.4;
    return `${i ? 'L' : 'M'}${n2(14.64 + radius * Math.cos(angle))} ${n2(7.27 + radius * Math.sin(angle))}`;
  };
  const gear = part(repeat(48, tooth) + 'Z', brass, .14)
    + disc(14.64, 7.27, 1.99, objectInk.umber, .2)
    + cut('M12.54 7.27H16.74M14.64 5.17V9.37M13.17 5.8L16.11 8.74M16.11 5.8L13.17 8.74', .36, MARK)
    + disc(14.64, 7.27, .69, LEAF, .24);
  const key = cut('M14 3.1V1.41M11.13 1.41H16.87', .47)
    + disc(11.13, 1.41, .82, brass) + disc(16.87, 1.41, .82, brass);
  return ground(4, 25) + plinth + quill + head + disc(14.64, 7.27, 3.36, PRINT)
    + pivot('gear', 14.64, 7.27, gear) + pivot('wind-key', 14, 1.41, key);
};

/** The three beams have the cuts of the three stones, down to the drops of ink. */
const prism: Draw = fill => {
  const brass = fill('brass');
  const base = part('M1 18.5L2.63 17.57H28.82L27.43 18.5V20.42H1Z', fill('wood'))
    + part('M27.43 18.5L28.82 17.57V19.4L27.43 20.42Z', HAND, .31)
    + cut('M1 18.5H27.4M1.7 19.23H15.6', .19)
    + part('M2.3 12.5H13.7L13.3 13.48H8.94V16.37Q9.08 17.33 11.56 17.5V18.17H4.45V17.5Q6.67 17.28 7 16.37V13.48H2.7Z', brass)
    + cut('M6.44 14H9.47M6.44 16.2H9.47M8.32 14V16.2M5.57 17.53H10.58', .28);
  const rays = (['red', 'green', 'blue'] as const).map((field, i) => {
    const x = 26 - i * 4.06, y = 6.34 + i * .87;
    return `<g class="ray r${i + 1}">` + part(`M9.1 ${y}L${x + 1} 18.04H${x - .97}L9 ${y + .51}Z`, fill(field), .22)
      + part(`M${x - 1.4} 18.1q1.37 -.56 2.8 0q-.12 .4 -1.1 .46v${.66 + i * .31}q-.4 1.26 -.68 0v-${.66 + i * .31}q-.83 0 -1.02 -.46Z`, fill(field), .19)
      + '</g>';
  }).join('');
  const glass = part('M2.6 12.48L7.8 1.62L9.54 .91L14.7 11.54L13.13 12.48Z', fill('glass'), .46)
    + part('M7.8 1.62L9.54 .91L14.7 11.54L13.13 12.48Z', fill('blue'), .25)
    + cut('M4.4 11.49L7.81 4.36L11.49 11.49ZM5 10.8H10.92M8.33 6.22L9.85 10.7M8.27 7.9L9.23 10.7', .18, HAND)
    + cut('M.47 6.88L5.8 5.73L10.04 6.54M.44 8.03L5.35 6.73L11.3 8.97', .22)
    + cut('M.6 7.4L5.59 6.21L10.56 7.48', .46, LEAF)
    + part('M2.39 11.57H3.54V13.36H2.39ZM12.32 11.57H13.49V13.36H12.32Z', brass, .27);
  return ground(.48, 29.65) + base + rays + glass;
};

/** Turned ivory on four wires, set in a mortised frame. The last bead is a skull. */
const reckoner: Draw = fill => {
  const wood = fill('wood'), brass = fill('brass');
  const frame = part('M2.26 2.67H27.74V19.35H2.26Z', wood, .47)
    + part('M4 4.33H26V17.69H4Z', MARK, .35)
    + solid('M4.15 4.48H25.88V5.03H4.8V17.56H4.15Z', PRINT)
    + part('M9.2 2.68Q11.6 2.4 13.53 1.23Q15 -.07 16.47 1.23Q18.4 2.4 20.8 2.68Z', brass, .32)
    + disc(15, 1.72, .52, objectInk.oxblood, .18)
    + mirror(part('M1.9 2.41H6.11V3.62H3.43V6.53H1.9ZM1.9 15.67H3.43V18.37H6.11V19.56H1.9Z', brass, .29)
      + cut('M2.7 6.59V15.62M2.68 3v.12M2.68 18.8v.12', .3)
      + part('M2.22 19.48H4.34L4 20.52H2.45Z', HAND, .26));
  const rows = repeat(4, row => {
    const y = n2(6.64 + row * 3.19);
    return cut(`M4 ${y}H26`, .29) + repeat(5, i => {
      const moving = i < 2 + row % 2;
      const x = moving ? 6.3 + i * 2.48 : 24.14 - (4 - i) * 2.48;
      const bead = row === 3 && i === 4
        ? part('M-.65 .31C-1.78 -1.75 1.78 -1.75 .65 .31L.55 1.09H-.55Z', LEAF, .31)
          + cut('M-.41 -.15v.16M.41 -.15v.16M0 .47v.56', .34)
        : part('M0 -1.29C1.47 -1.29 1.47 1.29 0 1.29C-1.47 1.29 -1.47 -1.29 0 -1.29Z', moving ? LEAF : fill('vellum'), .34)
          + cut('M.22 -1.13Q.78 -.04 .22 1.13M.57 -1Q1.26 0 .57 1', .18);
      return `<g class="bead${moving ? '' : ' rest'}" style="--row:${row}"><g transform="translate(${n2(x)} ${y})">${bead}</g></g>`;
    });
  });
  return ground(1, 29) + frame + rows;
};

/** A strip of paper over a writing slope, three wells of ink above it, and a pen that nobody holds. */
const scribe: Draw = fill => {
  const brass = fill('brass'), wood = fill('wood');
  const circles = [[12.2, 11.8, 'red'], [17.2, 13.9, 'blue'], [12.8, 16.4, 'green']] as const;
  const desk = part('M6.2 8.4H23.8L27 18.4H3Z', wood, .45)
    + cut('M22.3 9L25 17.8M21.4 9L23.8 17.8M20.6 9L22.6 17.8', .16)
    + part('M1.9 18.4H28.1V20.5H1.9Z', wood)
    + cut('M2.4 19.1H27.6', .18, MARK);
  const strip = part('M9.6 7.4H20.4L21.6 18.9Q21.6 20 20.6 20H9.4Q8.4 20 8.4 18.9Z', LEAF, .36)
    + cut('M10.2 9.6h3.2m.9 0h3.6M14.6 11.8h4.3M10 13.9h4.6M15.6 16.4h3.6M9.8 18.4h2.6m1 0h5', .2, HAND)
    + circles.map(([x, y, ink]) => disc(x, y, .72, fill(ink), .16) + disc(x, y, 1.32, 'none', .24, HAND)).join('');
  const roller = part('M7.4 5.9H22.6V8.6H7.4Z', brass)
    + cut('M8 7.6H22M8 8.05H22', .17)
    + disc(6.9, 7.25, 1.35, brass) + disc(23.1, 7.25, 1.35, brass)
    + disc(6.9, 7.25, .42, PRINT, .1) + disc(23.1, 7.25, .42, PRINT, .1);
  const wells = (['red', 'blue', 'green'] as const).map((ink, i) => {
    const x = 10.4 + i * 4.6;
    return part(`M${n2(x - .4)} 4.7H${n2(x + .4)}V6H${n2(x - .4)}Z`, brass, .22)
      + part(`M${n2(x - .8)} .9H${n2(x + .8)}V1.6Q${n2(x + 1.8)} 2.1 ${n2(x + 1.7)} 3.2Q${n2(x + 1.5)} 4.9 ${n2(x)} 4.9Q${n2(x - 1.5)} 4.9 ${n2(x - 1.7)} 3.2Q${n2(x - 1.8)} 2.1 ${n2(x - .8)} 1.6Z`, fill(ink), .34)
      + part(`M${n2(x - 1)} .4H${n2(x + 1)}V1.1H${n2(x - 1)}Z`, brass, .24)
      + cut(`M${n2(x - 1.05)} 2.6Q${n2(x - 1.1)} 3.6 ${n2(x - .5)} 4.1`, .22, LEAF);
  }).join('');
  const quill = part('M24.6 10.1L25.4 10.9L19.9 13.4L19.4 12.7Z', brass, .26)
    + part('M16.4 16.2L19.2 12.4Q21.4 8.3 27.2 4.6Q27.3 7.6 25.4 9.7Q23 12.2 19.8 12.9L16.8 16.4Z', LEAF, .37)
    + cut('M16.6 16.2Q20.6 10.6 26 6.1M21.6 10.5L24.2 10.2M23.2 8.8L25.8 8.4', .2)
    + disc(25, 10.4, .95, brass);
  return ground(2, 28.4) + desk + strip + roller + wells + pivot('quill', 25, 10.4, quill);
};

const DRAW: Record<InstrumentId, Draw> = { astrolabe, carillon, balance, automaton, prism, reckoner, scribe };
const drawn = new Map<InstrumentId, string>();

export function egDevice(id: InstrumentId, className = 'instrument-art'): string {
  let inner = drawn.get(id);
  if (inner === undefined) {
    const plate = pigmentBlocks(hash(`eg-device-${id}`), .34);
    const body = DRAW[id](plate.finish);
    inner = plate.defs() + body;
    drawn.set(id, inner);
  }
  return unique(`<svg class="${className} inst-${id} eg-device" viewBox="0 0 30 22" aria-hidden="true" data-engraved stroke-linejoin="round">${inner}</svg>`);
}
