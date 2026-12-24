import { lines, n2, solid } from '../../ink';
import { FONT, HAND, LEAF, MARK, PIGMENT, PRINT, RUBRIC, seeded, txt } from '../kit';
import { portraitExtras } from '../../portrait';
import { workshopKey } from './settings';

// Small cuts for plate I. All coordinates here are in the 480 × 300 plate.
const cut = (d: string, w = .36, color = PRINT) => lines(d, w, color);
const shape = (d: string, fill = MARK, w = .5) =>
  solid(d, fill, ` stroke="${PRINT}" stroke-width="${w}" stroke-linejoin="round"`);
const pair = (x: number, y: number, half: string) =>
  `<g transform="translate(${x} ${y})">${half}<g transform="scale(-1 1)">${half}</g></g>`;
const repeat = (n: number, draw: (i: number) => string) => Array.from({ length: n }, (_, i) => draw(i)).join('');

/** A curling shoot, cut back to paper along each midrib. */
function sprig(count: number) {
  const tip = count * 3;
  const leaf = solid('M0 0Q-1 -4 5 -6Q4 -1 0 0Z', PRINT) + cut('M0 0Q1 -2 3.7 -4.6', .32, MARK);
  return cut(`M0 0q${tip / 2} 3 ${tip} 0`, .58)
    + repeat(count, i => {
      const t = i / count;
      return `<g transform="translate(${i * 3} ${n2(6 * t * (1 - t))}) scale(${n2(1 - t * .46)})">${leaf}<g transform="scale(1 -1)">${leaf}</g></g>`;
    }) + `<g transform="translate(${tip - 2} 0) rotate(34) scale(.7)">${leaf}</g>`;
}

export function cartouche(sprigY = 82) {
  // A watchful eye in a glory, with a spray of bay on either side.
  const scroll = cut('M8 0C15 -6 23 6 33 0S47 3 43 4Q40 5 40 2', .65)
    + cut('M9 1Q15 -2 20 2T34 1M42 2q1 1 1 0')
    + solid('M13 -2Q20 -2 23 -5Q17 -6 13 -2M26 2Q30 6 36 4Q33 2 26 2', PRINT)
    + '<g transform="translate(46 1) rotate(-4) scale(.83)">' + sprig(7) + '</g>';
  const corner = solid('M166 33l4 -4h10q-10 1 -10 7q-1 4 -4 6z', PRINT)
    + cut('M167 39q4 -9 0 -5q-.5 1 1 1M169 32l2 -2h5', .42, LEAF)
    + cut('M166 45q5 -2 6 -8t9 -6', .42);
  return corner + `<g transform="translate(480 0) scale(-1 1)">${corner}</g>`
    + pair(240, 36, scroll)
    + pair(240, 36, repeat(10, i => `<g transform="rotate(${i * 18})">${cut(`M0 -4.5v-${i % 2 ? 1 : 2.6}`, .46)}</g>`))
    + shape('M233 36Q240 29 247 36Q240 43 233 36Z', LEAF, .65)
    + '<circle cx="240" cy="36" r="2.65" fill="' + PRINT + '"/><circle cx="239" cy="35" r=".8" fill="' + LEAF + '"/>'
    + pair(240, sprigY, '<g transform="translate(52 0) scale(.68)">' + sprig(6) + '</g>');
}

/** Raised panels, their routed edges dark on top and bright along the foot. */
export function panelling() {
  const r = seeded('study-oak');
  let grain = '';
  for (let i = 0; i < 245; i++) {
    const x = n2(14 + 452 * r());
    const y = n2(127 + 35 * r());
    grain += `M${x} ${y}q${n2(r() * 3 - 1.5)} 6 0 ${n2(3 + 11 * r())}`;
  }
  return cut(grain, .23) + cut('M14 126H466M14 175H466', 1.2) + cut('M14 124H466M14 176.6H466')
    + repeat(5, i => `<g transform="translate(${17 + i * 90} 129)">`
      + cut('M0 0H86V43H0ZM3 3H83V40H3Z', .8)
      + cut('M1 42V1H85M4 39H82V4', 1.1, LEAF)
      + cut('M5 38V5H81M0 0L5 5M86 0L81 5M0 43L5 38M86 43L81 38', .68)
      + cut('M6 32V11Q12 11 12 6H74Q74 11 80 11V32Q74 32 74 37H12Q12 32 6 32Z')
      + '</g>');
}

export function houseKey() {
  return '<title>Open Settings</title><rect x="207" y="136" width="66" height="30" fill="transparent"/>'
    + cut('M219 148v-5q0 -2 2 -2M256 151v-8q0 -2 2 -2', 1.3)
    + `<g transform="translate(202 150) scale(1.68)">${workshopKey(0, 'quatrefoil', seeded('house-key'))}</g>`
    + cut('M229 150H262', .65, PIGMENT.gilt)
    + cut('M256 150q1 5 3 0M219 149q2 4 3 0', 1.2);
}

export function nightTown() {
  const r = seeded('study-night');
  // Distant stars and a belfry behind the closer roofs.
  let out = cut(repeat(76, () => {
    const x = 379 + r() * 62;
    const y = 66 - Math.sqrt(31 ** 2 - (x - 410) ** 2) + r() * 40;
    return Math.hypot(x - 392, y - 85) > 10 ? `M${n2(x)} ${n2(y)}h.05` : '';
  }), .48, LEAF);
  out += solid('M415 100V83L413 82Q418 78 420 62Q422 78 427 82L425 83V103Z', PRINT)
    + cut('M415 82H425M416 83.3H424M420 69L418 79M416 92H424M416 94V98M420 59V65M418 61H422', .45, MARK)
    + cut('M417 89v-3M420 89v-3M423 89v-3', .94, PIGMENT.gilt);
  out += cut('M386 85q0 4 4 5M387 85q0 3 3 4M392 80l-1 1M396 85q1 2 -1 3', .32);
  return out;
}

export function roofCuts() {
  return cut('M377 105l7 -7l7 7M384 98v6M392 105h11M397 92v10M396 91h4M410 102l8 -8l8 8h8M418 95v6M435 96h2M430 104h13', .4, MARK)
    + cut('M381 108v2m4 -2v2m8 -3v2m8 -4v2M429 107v2m3 -2v2M440 106v2', 1.3, PIGMENT.gilt)
    + cut('M417 104v4M415 106h4', .48)
    + cut('M374 116V66A36 36 0 0 1 446 66V116M372 69h4m-4 2h4M444 69h4m-4 2h4', .52)
    + repeat(17, i => `<g transform="rotate(${i * 10} 410 66)">${cut('M372 66h4', .45)}</g>`);
}

export function cameo() {
  return cut('M340 22l5 12l5 -12M344 30q-6 -6 -6 -1q0 3 7 1q8 2 7 -1q0 -4 -7 1', .62)
    + '<ellipse cx="345" cy="50" rx="13" ry="16.5" fill="' + PRINT + '"/>'
    + '<ellipse cx="345" cy="50" rx="11.5" ry="15" fill="none" stroke="' + MARK + '" stroke-dasharray=".35 1.55" stroke-linecap="round" stroke-width="1"/>'
    + '<ellipse cx="345" cy="50" rx="10" ry="13.5" fill="' + MARK + '"/>'
    + cut('M338 46q7 -14 14 0M337 45q8 -15 16 0M337 43q8 -13 16 0')
    + solid('M338 60Q338 55 342 53Q337 51 338 48L337 42L342 45Q345 44 348 45L353 42L352 48Q353 51 348 53Q352 55 352 60Q345 67 338 60', PRINT)
    + cut('M341 54q4 2 8 0M339 59l2 -3m-1 4l2 -3m0 4l1 -3m8 1l-2 -3', .45, MARK)
    + '<circle cx="345" cy="56" r="1" fill="' + PIGMENT.gilt + '"/>'
    + '<g class="answer">' + pair(345, 49, solid('M1 0Q3 -2 5 -1Q4 2 1 0', PIGMENT.gilt)
      + cut('M3 -1v1.7', .52) + cut('M1 2l7 -1M1 2.8l7 1', .32, MARK)) + '</g>'
    + portraitExtras([[342, 48.6], [348, 48.6]], 1, { x: 345, y: 69, s: .8 });
}

export function binding(x: number, w: number, h: number, lean: number, i: number) {
  return `<g transform="translate(${x} 64) skewX(${-Math.atan(lean / h) * 180 / Math.PI}) scale(${w / 6} ${h / 30})">`
    + solid('M0 -22h6v8H0Z', i % 3 === 0 ? RUBRIC : PRINT)
    + cut('M1 -20h4M1 -19h4M2 -17h2M1 -15h4', .38, LEAF)
    + cut('M0 -2h6M0 -5h6M0 -24h6M0 -28h6M1 -26h4', .48)
    + solid('M3 -12l1.6 2l-1.6 2l-1.6 -2Z', PRINT) + '</g>';
}

/** A vellum cover, cut in the same ink as the shelf books. The bookmark is the only wash. */
export function studyBinding() {
  const spine = shape('M12 0H4Q0 0 0 4L-1 67Q0 62 6 63H12Z', MARK, .78)
    + cut('M2 2L1 63M3.5 1L2.5 62M5 1L4.5 62M7 2L6 62M11 0V63M9 1V62', .44)
    + repeat(4, i => `<g transform="translate(${n2(-i * .25)} ${6 + i * 16})">`
      + shape('M0 2Q3 0 11 1V4Q4 3 0 5Z', LEAF, .52)
      + cut('M0 4Q4 2 11 3', .39) + '</g>');
  const pages = shape('M3 52H98L99 72H4Q-1 72 -1 67Z', PRINT, .82)
    + shape('M6 61H97L97.5 70H7Q4 66 6 61Z', LEAF, .7)
    + cut('M6 64H97M7 66Q30 65 73 66H97M7 67.4L30 67M41 68L97 67.4M7 69L61 68.7M76 69L97 68.6', .32)
    + cut(repeat(9, i => `M${7 + i} 63l1 7`), .33)
    + shape('M65 66L71 66L72 79L68.5 76L65.5 79Z', RUBRIC, .53);
  const stamp = `<g transform="translate(55 40) scale(1 .82)">`
    + cut('M0 -14L19 0L0 14L-19 0ZM0 -12L16 0L0 12L-16 0Z', .44)
    + solid('M-10 0Q0 -11 10 0Q0 11 -10 0', PRINT)
    + solid('M-8.5 0Q0 -8 8.5 0Q0 9 -8.5 0', MARK)
    + `<circle r="4.2" fill="currentColor"/><circle cx="-1.45" cy="-1.5" r="1.05" fill="${LEAF}"/>`
    + pair(0, 0, solid('M22 0l2 -1.6L26 0l-2 1.6Z', PRINT) + cut('M27 0h6', .48)) + '</g>';
  return '<g class="bound-volume" transform="translate(35 197) rotate(-6 49 36) skewX(-4)"><title>Open the Codex</title>'
    + cut(repeat(96, i => `M${i + 3} 72l3 3`) + repeat(71, i => `M${n2(94 + 5 * Math.min(1, i / 63))} ${i + 1}l3 3`), .38)
    + pages + shape('M5 0H94L99 63H5Z', MARK, .88) + spine
    + cut('M13 1L13 62M16 4H90L94 59H16ZM18 6H88L92 57H18Z', .42)
    + cut('M16 12L24 4M84 4L91 11M16 51L24 59M86 59L93 52', .52)
    + cut(repeat(32, i => `M${17 + i * 2.5} 60l1.7 2`), .32)
    + cut(repeat(30, i => `M${n2(91 + i * .15)} ${2 + i * 2}l2.5 2.6`), .36)
    + txt(54, 23, 'The Codex', { font: FONT.fellSc, size: 9.2, anchor: 'middle', ls: .32 })
    + stamp + '</g>';
}

export function specimen() {
  return shape('M84 62V44C84 29 104 29 104 44V62Z', LEAF, .72)
    + shape('M93 33q-3 -5 1 -5t1 5Z') + cut('M85 60V45q0 -8 6 -10M102 60V44q0 -7 -4 -8M103 60V44M101 59V45M100 43q0 -4 -3 -5')
    + cut('M83 61h22M82 63h24', 1.6) + cut('M88 59q5 -3 13 -1M92 54l-1 4m4 -4l1 4', .78)
    + '<g class="songbird" style="transform-origin:94px 56px">'
    + solid('M86 47l2 -1q3 -6 7 0q4 2 5 7l2 3l-6 -2q-7 3 -7 -6Z', PRINT)
    + cut('M92 48q5 0 7 5M92 49l6 4M92 50l4 3M90 49q0 3 2 4', .38, MARK)
    + cut('M90.5 46h.05', 1, LEAF) + '</g>'
    + '<g class="answer">' + cut('M92 41v-3l5 -1v3', .6) + cut('M91 41h1m4 -1h1', 1.6) + '</g>';
}

export function mouse() {
  return '<g class="answer">' + shape('M25 93Q19 85 33 86L40 91Q37 94 25 93Z')
    + shape('M30 87C26 81 36 80 33 87', LEAF) + cut('M24 90C14 92 18 80 23 83M37 91l6 -2m-6 2h6M26 88l-1 3m3 -4l-2 5m3 -4l-2 4')
    + cut('M35 89h.1M40 91h.1', 1.2) + '</g>';
}

export function deathHead() {
  return shape('M127 104C122 96 129 91 135 92C145 92 145 101 141 104L139 105L138 110H130L129 105Z', LEAF, .75)
    + solid('M128 100q0 -3 5 -1q1 5 -3 4q-2 0 -2 -3M140 100q0 -3 -5 -1q-1 5 3 4q2 0 2 -3M134 102l-1.6 3l1.6 -.6l1.6 .6Z', PRINT)
    + cut('M126 100q1 -4 6 -4M127 97q1 -2 4 -2M137 93q5 3 5 7M137 94q4 3 4 7M136 95l4 3M128 103l3 2m9 -2l-3 2M130 107h8m-7 -1v3m2 -3v3m2 -3v3m2 -3v3M134 92l-1 2l2 1l-1 2')
    + shape('M132 92V86Q135 87 137 86V95Q135 96 135 92Z') + cut('M134 87l.5 -3M136 88v4', .57)
    + '<g class="answer">' + shape('M134 85Q130 84 135 76Q135 80 137 82Q138 85 134 85Z', PIGMENT.gilt)
    + cut('M130 101h.4M137 101h.4', 1.7, PIGMENT.gilt) + '</g>';
}

export function featherParts() {
  const r = seeded('quill');
  let barbs = '';
  for (let i = 0; i < 38; i++) {
    const t = i / 38;
    const w = Math.sin(Math.PI * (t * .9 + .1)) ** .65;
    const x = -1 - 8 * t * t;
    const y = -12 - 39 * t;
    for (const side of [-1, 1]) {
      const length = w * (side < 0 ? 5 : 7) * (.76 + r() * .24);
      barbs += `M${n2(x)} ${n2(y)}q${n2(side * length * .86)} -2 ${n2(side * length - t * 2)} ${n2(-length - 1)}`;
    }
  }
  const well = shape('M158 197l-1 -6l5 -4v-3h8v3l5 4l-1 6q-9 3 -16 0Z', PRINT)
    + cut('M160 192v4m1 -5v5m2 -5v3M163 186h6M163 188h6M159 197q6 2 14 0', .5, LEAF);
  const plume = '<g class="plume" style="transform-origin:166px 186px"><g transform="translate(166 186) rotate(-25)">'
    + shape('M-1 -10C-10 -13 -3 -20 -9 -24L-6 -23Q-13 -30 -10 -53Q-2 -48 0 -39L-2 -40Q6 -32 4 -24L2 -26Q8 -18 -1 -10Z', LEAF)
    + cut(barbs, .42) + cut('M0 0Q-1 -28 -10 -52', 1) + cut('M.5 0Q-.5 -28 -9.5 -52', .42, LEAF)
    + cut('M0 0Q-1 -28 -10 -52', 12, 'transparent') + '</g></g>';
  return { well, plume };
}

export function feather() {
  const { well, plume } = featherParts();
  return well + plume
    + '<g class="answer">' + cut('M56 191q7 -14 9 -7t-6 6q15 -6 12 -2t7 -2q-2 4 8 1t-12 5t17 -1', .8, RUBRIC) + '</g>';
}

export function moth() {
  return '<rect x="418" y="141" width="24" height="27" fill="transparent"/><g class="wings" style="transform-origin:430px 157px">'
    + pair(430, 157, shape('M0 0Q3 -6 9 -6Q11 -1 5 1Q9 5 3 6L0 2Z', LEAF)
      + cut('M1 0L9 -5M1 1Q7 0 9 -3M1 2l4 3M0 -1q0 -5 3 -6', .42)
      + solid('M4 -3q1 -2 3 -1q-1 3 -3 1M2 3q3 -2 3 1Z', PRINT))
    + cut('M430 155v5', 1.45) + '</g>';
}

export function brass() {
  return shape('M396 234Q400 230 406 230L405 218H415L414 230Q420 230 424 234Q414 242 396 234Z', LEAF)
    + cut('M397 234Q410 240 423 234M399 233Q410 238 421 233M401 232Q410 236 419 232M413 220V231M412 220V231M411 220V230M406 228H414', .62)
    + shape('M397 217q13 3 26 0q-3 7 -13 7t-13 -7Z')
    + cut('M400 219Q410 225 420 219M404 222Q410 224 416 222M398 218Q410 221 422 218', .58)
    + cut('M406 163q-2 6 0 18t-1 16M414 173v29m1 -11v21', .38)
    + repeat(17, i => `<g transform="rotate(${i * 14 - 112} 410 158)">${cut(`M410 149v-${i % 2 ? 4 : 7}`, .39)}</g>`);
}

export function coin(x: number, y: number, width: number) {
  return `<g transform="translate(${x} ${y}) scale(${width / 7} .46)">`
    + shape('M-7 0a7 7 0 1 0 14 0a7 7 0 1 0 -14 0', PIGMENT.gilt, .8)
    + '<circle r="5.5" fill="none" stroke="' + PRINT + '" stroke-dasharray=".55 .8" stroke-width=".86"/>'
    + txt(0, 2, 'IX', { anchor: 'middle', size: 6.6 }) + '</g>';
}

export function drawstring() {
  return cut('M428 244Q406 229 410 241Q413 248 428 244Q443 233 446 238T428 244Q407 247 407 260M429 244Q414 253 415 263', 1.65)
    + cut('M428 244Q406 229 410 241Q413 248 428 244Q443 233 446 238T428 244Q407 247 407 260M429 244Q414 253 415 263', .56, LEAF)
    + cut('M430 243l-1 -4m4 4l1 -4m2 4l2 -3M428 245q-9 8 -6 17M429 246q-5 6 -4 11M432 245q2 3 -1 7M436 245q8 2 11 8M438 245q10 3 13 12M421 264q12 10 28 2M425 265q11 6 24 0M433 266q11 1 17 -4', .7)
    + solid('M405 264l2 -6l3 6Z M412 267l3 -6l2 6Z', PRINT)
    + shape('M435 252l10 1l-1 9l-10 -2Z', LEAF)
    + cut('M436 253l8 7m-8 -1l8 -5', .55, HAND)
    + `<g class="answer">${coin(403, 247, 6)}${coin(397, 258, 5)}</g>`;
}

/** A night-blooming vine in a clay pot. The flowers open together. */
export function vine() {
  const r = seeded('study-vine');
  const leaf = shape('M0 0Q-1 -6 5 -5Q10 -7 12 -10Q13 -1 8 1Q2 4 0 0Z', PRINT)
    + cut('M0 0Q7 -1 11 -8M3 -1l1 -3M6 -2l1 -2M6 -2l4 .6M8 -4l3 .3', .39, MARK);
  const sprout = (x: number, y: number, a: number) =>
    `<g transform="translate(${x} ${y}) rotate(${a}) scale(${n2(.59 + r() * .35)})">${leaf}</g>`;
  let out = '<rect x="337" y="83" width="29" height="38" fill="transparent"/>'
    + shape('M341 101l3 19q7 2 14 0l4 -19Z', LEAF)
    + cut(repeat(16, i => `M${344 + i * .9} 104l${n2((8 - i) * .15)} 15`), .48)
    + shape('M339 99q12 -2 24 0l-.5 5q-12 2 -23 0Z')
    + cut('M340 100q12 2 22 0M340 103q12 2 22 0M344 118q7 2 14 0', .7)
    + cut('M351 100Q358 68 366 77T362 84M351 100Q344 73 333 88T334 101M351 99C322 99 352 128 332 142Q318 153 333 161M353 98Q373 80 363 112T366 146', .86);
  for (const [x,y,a] of [[353,92,-14],[355,84,-95],[359,76,28],[348,92,-71],[341,83,-117],[336,85,-167],[340,101,-157],[339,109,100],[339,114,191],[339,122,65],[338,129,178],[334,138,73],[329,145,139],[329,157,84],[361,93,43],[365,99,142],[364,107,84],[361,117,163],[360,125,73],[360,130,166],[363,141,62]]) {
    out += sprout(x, y, a);
  }
  const flower = repeat(5, i => `<g transform="rotate(${i * 72})">${shape('M0 0Q-5 -6 0 -6Q5 -6 0 0Z', LEAF)}${cut('M0 -1V-4', .48, RUBRIC)}</g>`)
    + '<circle r="1.6" fill="' + RUBRIC + '"/>';
  return out + '<g class="answer">' + [[348,89],[336,109],[363,81],[359,123],[333,155]]
    .map(([x,y]) => `<g transform="translate(${x} ${y})">${flower}</g>`).join('') + '</g>';
}
