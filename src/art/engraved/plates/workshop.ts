import { hash, rand, type Pt, type Rand } from '../../rough';
import { EVEN, SWELL, TAPER, curve, inEllipse, inPoly, lines, n2, pen, poly, pt, smooth, solid, spline, toneLines, unique } from '../../ink';
import { book, sub } from '../../motifs';
import { FONT, LEAF, MARK, PIGMENT, PRINT, marginNote, plateLeaf, seeded, txt } from '../kit';
import { binding, vine } from './study-cuts';
import { ruled } from './proto';

/**
 * Plate III keeps the prototype's 480 × 300 layout. The room and the prelude share
 * the same leaded window, skyline, shelves, lamps and hanging specimen.
 *
 * The leaf keeps his room: the shelves and what is on them, the crocodile under the ceiling, the two
 * lamps, the frame round it all. Everything on his side of the counter that changes (the tabs, the next
 * Measure, the wares, the ware described, the purse and the keys) is the page's, laid over the leaf where
 * the prototype set it (src/engraved/workshop-sheet.css).
 *
 * He is the page's too, so he can still look at you and change his mind about you: the engraved
 * Shopkeeper, with his uneven eyes and battered stovepipe, is cut into the parts the page moves (his
 * eyes and their lids, his brows, his mouths, his hat, his pointing hand) and set in the measure the
 * page's Shopkeeper is drawn in, 320 across (`egKeeper`).
 */

/** His room's picture on the plate. */
export const SHOP_PANEL = { x: 14, y: 17, w: 168, h: 263 } as const;

/**
 * The plate's units into his figure's: the head the prototype centres on (92, 222) falls where the
 * page's Shopkeeper has his (160, 152), three times the size, so every motion the page gives him in his
 * own measure (a brow raised six, a hat tipped about its band) suits this drawing as it did that one.
 */
const K = 3;
const FX = 160 - 92 * K;
const FY = 152 - 222 * K;
const inFigure = (s: string) => (s ? `<g transform="matrix(${K} 0 0 ${K} ${FX} ${FY})">${s}</g>` : '');
const fx = (x: number) => n2(x * K + FX);
const fy = (y: number) => n2(y * K + FY);

interface Keeper {
  body: string;
  chain: string;
  ears: string;
  head: string;
  eyeL: string;
  pupilL: string;
  eyeR: string;
  pupilR: string;
  monocle: string;
  monocleCord: string;
  browL: string;
  browR: string;
  nose: string;
  grin: string;
  hat: string;
  hand: string;
}

interface Drawn {
  leaf: string;
  keeper: Keeper;
}

/*
 * His room's things, as plate III draws them and where it draws them, each in the plate's units. The
 * plate calls them in its own order from its own seed; the prelude film (scripts/prelude/film-engraved.ts)
 * hangs them in a wider room of his.
 */

/** A shelf board from `x`, `w` across, its top at `y`: its front in level lines, dark under the lip. */
export function egShelf(x: number, w: number, y: number, r: Rand): string {
  return `<rect x="${x}" y="${y}" width="${w}" height="4" fill="${MARK}"/>` + toneLines([x, y, w, 4], 0, 0.8, (_x, yy) => (yy > y + 1.8 ? 0.72 : 0.12), { r: sub(r) })
    + lines(`M${x} ${y}H${x + w}M${x} ${y + 4}H${x + w}`, 0.6, PRINT);
}

/** A book standing on a shelf at `y`, `w` thick and `h` tall, leaning by `lean`. */
export function egBook(x: number, y: number, w: number, h: number, r: Rand, bands = 2, lean = 0): string {
  return `<path d="${poly([pt(x, y), pt(x + lean, y - h), pt(x + w + lean, y - h), pt(x + w, y)], true)}" fill="${MARK}"/>` + book(x, y, w, h, sub(r), { standing: true, bands, lean });
}

/** A glass jar standing at `y`, `w` × `h`, its lid sealed, with what is in it drawn first. */
export function egJar(x: number, y: number, w: number, h: number, inside: string, r: Rand): string {
  let j = `<rect x="${x}" y="${y - h}" width="${w}" height="${h}" rx="2.4" fill="${MARK}"/>` + inside;
  j += solid(pen([pt(x + 1, y - h + 3), pt(x, y - 2), pt(x + 2.4, y), pt(x + w - 2.4, y), pt(x + w, y - 2), pt(x + w - 1, y - h + 3)], 0.6, { profile: EVEN, min: 0.8, r }), PRINT);
  j += `<rect x="${x + 0.6}" y="${y - h - 3}" width="${w - 1.2}" height="3.6" fill="${PRINT}"/>`;
  j += lines(curve([pt(x + 2.6, y - h + 4), pt(x + 2.2, y - h / 2), pt(x + 3, y - 4)]), 0.8, MARK);
  return j;
}

/** Four crystals grown up off the top shelf. */
export function egCrystals(): string {
  const S1 = 70;
  let out = '';
  for (const [cx, h, a] of [[66, 18, -12], [70, 24, -2], [74, 16, 12], [78, 20, 22]] as const) {
    const rad = ((a - 90) * Math.PI) / 180;
    const tip = pt(cx + Math.cos(rad) * h, S1 + Math.sin(rad) * h);
    const shard = [pt(cx - 1.6, S1), tip, pt(cx + 1.6, S1)];
    out += `<path d="${poly(shard, true)}" fill="${MARK}"/>` + lines(poly([...shard, shard[0]]), 0.5, PRINT) + lines(`M${cx} ${S1}L${n2(tip.x)} ${n2(tip.y)}`, 0.3, PRINT);
  }
  return out;
}

/** The little cabinet on the top shelf, with an eye in its door that is not painted on. */
export function egCabinet(r: Rand): string {
  const S1 = 70;
  return `<rect x="86" y="${S1 - 26}" width="22" height="26" fill="${MARK}"/>` + toneLines([86, S1 - 26, 22, 26], 90, 0.7, (x) => (x > 102 ? 0.6 : 0.2), { r: sub(r) })
    + `<rect x="86" y="${S1 - 26}" width="22" height="26" fill="none" stroke="${PRINT}" stroke-width="0.8"/>` + `<ellipse cx="97" cy="${S1 - 13}" rx="6" ry="3.6" fill="${MARK}" stroke="${PRINT}" stroke-width="0.6"/><circle cx="97" cy="${S1 - 13}" r="2.2" fill="${PRINT}"/><circle cx="96.3" cy="${S1 - 13.8}" r="0.6" fill="${MARK}"/>`;
}

/** The skull on the second shelf, its far side in shade. */
export function egSkull(r: Rand): string {
  const S2 = 132;
  const sk = pt(98, S2 - 9);
  let out = `<path d="M${sk.x - 10} ${sk.y + 1}q0 -12 10 -12q10 0 10 12q0 3.4 -2.6 4.6v4.4h-14.8v-4.4q-2.6 -1.2 -2.6 -4.6z" fill="${MARK}"/>`;
  out += toneLines([sk.x - 11, sk.y - 12, 22, 22], 90, 0.7, (x, y) => (inEllipse(sk.x, sk.y - 1, 10, 11)(x, y) && x > sk.x + 3 ? 0.42 : 0), { r: sub(r) });
  out += lines(`M${sk.x - 10} ${sk.y + 1}q0 -12 10 -12q10 0 10 12q0 3.4 -2.6 4.6v4.4h-14.8v-4.4q-2.6 -1.2 -2.6 -4.6z`, 0.8, PRINT);
  out += `<ellipse cx="${sk.x - 4}" cy="${sk.y}" rx="3.2" ry="3" fill="${PRINT}"/><ellipse cx="${sk.x + 4}" cy="${sk.y}" rx="3.2" ry="3" fill="${PRINT}"/><path d="M${sk.x} ${sk.y + 3}l-1.3 3h2.6z" fill="${PRINT}"/>`;
  out += lines(`M${sk.x - 4.6} ${sk.y + 6.6}v3.6M${sk.x - 1.6} ${sk.y + 6.6}v3.6M${sk.x + 1.6} ${sk.y + 6.6}v3.6M${sk.x + 4.6} ${sk.y + 6.6}v3.6`, 0.4, PRINT);
  out += `<circle cx="${sk.x - 4}" cy="${sk.y}" r="3.9" fill="none" stroke="${PRINT}" stroke-width="0.5"/><circle cx="${sk.x + 4}" cy="${sk.y}" r="3.9" fill="none" stroke="${PRINT}" stroke-width="0.5"/>`;
  return out;
}

/**
 * A lamp hung on a chain from `chainTop`, its bowl's rim at `l`: a gilt flame (`.eg-flame`, its foot at
 * `l`) under a cone of glass.
 */
export function egLamp(l: Pt, r: Rand, chainTop = 136): string {
  let out = '';
  let ch = '';
  for (let y = chainTop; y < l.y - 12; y += 3.2) ch += `M${l.x - 0.8} ${n2(y)}h1.6v2.4h-1.6z`;
  out += lines(ch, 0.4, PRINT);
  const bowl = [pt(l.x - 9, l.y), pt(l.x - 6, l.y + 7), pt(l.x + 6, l.y + 7), pt(l.x + 9, l.y)];
  out += `<path d="M${l.x - 8} ${l.y}L${l.x} ${l.y - 13}L${l.x + 8} ${l.y}z" fill="${MARK}"/>`;
  out += lines(`M${l.x - 8} ${l.y}L${l.x} ${l.y - 13}L${l.x + 8} ${l.y}`, 0.6, PRINT);
  const fl = spline([pt(l.x - 2.4, l.y), pt(l.x - 2.6, l.y - 4), pt(l.x, l.y - 10), pt(l.x + 2.6, l.y - 4), pt(l.x + 2.4, l.y)], 4);
  out += `<g class="eg-flame"><path d="${poly(fl, true)}" fill="${PIGMENT.gilt}" opacity="0.6"/>${lines(poly([...fl, fl[0]]), 0.4, PRINT)}</g>`;
  out += `<path d="${poly(bowl, true)}" fill="${MARK}"/>` + toneLines([l.x - 9, l.y, 18, 7], 90, 0.6, (x, y) => (inPoly(bowl)(x, y) && x > l.x - 2 ? 0.66 : 0.1), { r: sub(r) }) + solid(pen([...bowl, bowl[0]], 0.7, { profile: EVEN, straight: true, min: 0.85, r }), PRINT);
  out += lines(`M${l.x} ${l.y + 7}v3`, 0.8, PRINT);
  return out;
}

/** The crocodile, stuffed, slung on two cords from `top`, in verdigris, with its label: not for sale. */
export function egCrocodile(r: Rand, top: number = SHOP_PANEL.y): string {
  let out = '';
  const croc = spline([pt(16, 32), pt(26, 29), pt(40, 31), pt(60, 28), pt(84, 26), pt(110, 27), pt(132, 30), pt(150, 32), pt(166, 33), pt(178, 31), pt(166, 36), pt(150, 38), pt(132, 40), pt(110, 41), pt(84, 40), pt(60, 37), pt(40, 37), pt(26, 36), pt(16, 34)], 3);
  out += `<path d="${poly(croc, true)}" fill="${MARK}"/><path d="${poly(croc, true)}" fill="${PIGMENT.verdigris}" opacity="0.5"/>`;
  out += toneLines([14, 24, 168, 20], 90, 0.9, (x, y) => (inPoly(croc)(x, y) ? 0.2 + 0.55 * smooth(31, 40, y) : 0), { r: sub(r) });
  let scutes = '';
  for (let x = 30; x < 160; x += 4.4) scutes += `M${x} ${n2(29.4 - Math.sin((x - 16) / 52) * 3)}l1.6 -1.8l1.6 1.8`;
  out += lines(scutes, 0.45, PRINT);
  out += solid(pen([...croc, croc[0]], 0.8, { profile: EVEN, min: 0.8, r }), PRINT);
  for (const [lx, ly] of [[62, 37.6], [74, 38.4], [118, 40.4], [130, 39.8]] as const) out += solid(pen([pt(lx, ly), pt(lx - 2, ly + 5), pt(lx - 5, ly + 6)], 1.4, { profile: TAPER, min: 0.3, r }), PRINT);
  out += `<circle cx="160" cy="32" r="1.6" fill="${MARK}" stroke="${PRINT}" stroke-width="0.5"/><circle cx="160.3" cy="32" r="0.7" fill="${PRINT}"/>`;
  out += lines(`M168 34.6l9 -2M170 33.4v1.4M173 33v1.4`, 0.4, PRINT);
  for (const hx of [52, 132]) out += lines(`M${hx} ${top}L${hx} 28`, 0.5, PRINT);
  out += lines(`M22 35q-1 6 2 9`, 0.35, PRINT) + `<g transform="rotate(10 25 48)">${ruled(20, 44, 12, 7, { fill: LEAF, width: 0.4 })}${txt(26, 49.2, 'N.F.S.', { size: 3, anchor: 'middle', font: FONT.fellSc })}</g>`;
  return out;
}

// Backlight from the high window falls across the shelves. Its tall panes
// leave a quiet space behind the two ears and the feather.
export function egWorkshopWindow(horizon = 156): string {
  const cut = (d: string, w: number, color = PRINT) => lines(d, w, color);
  const shape = (d: string, color: string) => solid(d, color, ` stroke="${PRINT}" stroke-width="0.7" stroke-linejoin="round"`);
  const mirror = (side: string) => side + `<g transform="translate(480 0) scale(-1 1)">${side}</g>`;
  const r = seeded('leaded-window');
  const sky = 'M114 205V108A126 99 0 0 1 366 108V205Z';
  const frame = 'M111 205V108A129 102 0 0 1 369 108V205';
  let town = '';
  for (let x = 105; x < 366;) {
    const w = Math.round(14 + r() * 15);
    const y = Math.round(horizon + r() * 24);
    town += shape(`M${x} 202V${y}l${w / 2} -13l${w / 2} 13V202Z`, MARK)
      + cut(`M${x} ${y}h${w}m-5 -4v-10h3v12`, .65)
      + [0, 1, 2].map(i => cut(`M${x + 4 + (w - 8) * i / 2} ${y + 4}v4`, 1.6)).join('');
    x += w;
  }
  return unique(shape(frame + 'Z', PRINT) + shape(sky, LEAF)
    + `<clipPath id="§arch"><path d="${sky}"/></clipPath><g clip-path="url(#§arch)">`
    + toneLines([113, 8, 254, 195], 0, 1.65, (x, y) => .55 * smooth(55, 158, Math.hypot(x - 240, y - 92)), { r, max: .76 })
    + cut('M121 124q8 -2 19 -2t28 -1M303 118q11 0 23 -1t29 -1M320 113h24M126 128h17', .48, '#d0a451')
    + town
    + mirror(cut('M143 32V204M180 14V203M112 101H240M112 145H180M240 100L132 23M240 100L184 0', 2.2)
      + cut('M113 97H240M146 35V204M183 12V200M240 96L136 20', .48)
      + cut('M113 65L143 90L180 65L216 90M114 65L143 40L180 65L215 40', .47))
    + '</g>' + cut(frame, 2.5) + cut('M107 197V108A133 106 0 0 1 373 108V197', .85));
}

let drawn: Drawn | null = null;

/** The prototype's plate III, drawn once: the leaf, and his parts set aside for the figure. */
function draw(): Drawn {
  if (drawn) return drawn;
  const r = rand(hash('pw-workshop'));
  let out = '';
  const SP = SHOP_PANEL;
  const SPB = SP.y + SP.h;
  let pic = '';

  // The narrow plate looks straight down the aisle of the prelude. Keep
  // the new details on a separate seed so they never change his portrait.
  const detail = seeded('workshop-joinery');
  const recess = (x: number) => smooth(42, 88, Math.abs(x - 98));
  pic += toneLines([14, 17, 168, 263], 90, 1.48, x => .36 + .5 * recess(x), { r: sub(r), max: .94 });
  pic += toneLines([14, 17, 168, 263], 50, 1.49, (x, y) =>
    .58 * recess(x) + .55 * smooth(58, 18, y), { r: detail, max: .95 });
  const shelves = [86, 140, 195];
  for (const y of shelves) {
    pic += egShelf(SP.x, SP.w, y, r)
      + toneLines([14, y + 4, 168, 12], 41, 1.18, (_, v) => smooth(y + 16, y + 4, v), { r: detail, max: .82 })
      + solid(`M17 ${y + 4}h15q-10 3 -12 14h-3Z M179 ${y + 4}h-15q10 3 12 14h3Z`, PRINT);
  }

  // Above the arch, a run of bindings, his specimens and the little eye cabinet.
  pic += '<g transform="translate(0 16)">';
  for (const [x, w, h, lean] of [[18, 6, 30, 0], [24.5, 5, 26, 0], [30, 7, 32, 0], [116, 6, 28, 0], [122.5, 5, 24, 0], [128, 6.5, 31, 0], [135, 5, 22, -5]]) {
    pic += egBook(x, 70, w, h, r, 2, lean);
  }
  pic += egJar(42, 70, 16, 24, lines('M52 52q-5 0 -5 3.4q0 3 4.4 3.6q4.4 .8 4 3.8q-.4 3.4 -5.4 3', 1.6, PRINT), r)
    + egCrystals() + egCabinet(r) + '</g>';
  pic += solid('M145 86V69H172V75H175V86Z', MARK);
  pic += book(146, 86, 29, 6, detail) + book(148, 80, 24, 5, detail) + book(145, 75, 27, 6, detail);
  pic += egShelf(14, 168, 18, detail)
    + solid('M14 22H37L14 42Z M182 22H159L182 42Z', PRINT)
    + lines('M14 38L33 22M182 38L163 22', .65, MARK);

  // The arch masks the middle of the shelves. The sill catches the light
  // behind his shoulders, clear of the two lamps and the note he pins up.
  pic += '<g transform="translate(-2.8 92) scale(.42 .71)">' + egWorkshopWindow(133) + '</g>';
  pic += egShelf(14, 168, 235, detail);
  pic += '<g transform="translate(69 8)">' + egSkull(r) + '</g>';
  for (const [x, w, h] of [[16, 7, 30], [23.5, 5, 26], [29, 6, 32], [35.5, 7, 28]]) pic += egBook(x, 195, w, h, r, 3);
  pic += egJar(163, 195, 12, 18, `<circle cx="169" cy="188" r="3" fill="none" stroke="${PRINT}" stroke-width=".6"/>`, r);
  pic += '<g transform="translate(0 131)">' + binding(16, 7, 30, 0, 0) + binding(29, 6, 32, 0, 1) + '</g>';
  pic += '<g transform="translate(30 140) scale(.64) translate(-351 -121)">' + vine() + '</g>';
  for (const x of [27, 165]) pic += egBook(x, 235, 7, 29, detail, 3) + egBook(x + 7.5, 235, 6, 25, detail, 2, 3);
  pic += egLamp(pt(48, 161), r, 90) + egLamp(pt(148, 161), r, 90);
  pic += egCrocodile(r, 22);

  // ── The Shopkeeper: drawn here in the prototype's order, each part set aside for the figure.
  const k: Keeper = { body: '', chain: '', ears: '', head: '', eyeL: '', pupilL: '', eyeR: '', pupilR: '', monocle: '', monocleCord: '', browL: '', browR: '', nose: '', grin: '', hat: '', hand: '' };
  const H = pt(92, 222);
  const sr = sub(r);
  const coat: Pt[] = [pt(30, SPB + 2), pt(36, 268), pt(48, 256), pt(70, 250), pt(92, 252), pt(114, 250), pt(136, 256), pt(148, 266), pt(154, SPB + 2)];
  k.body += `<path d="M80 242H104L101 258H83Z" fill="${PRINT}"/>
    <path d="${poly(coat, true)}" fill="${MARK}"/>`;
  k.body += toneLines([28, 246, 130, 40], 70, 0.95, (x, y) => (inPoly(coat)(x, y) ? 0.5 + 0.3 * smooth(80, 150, x) - 0.2 * smooth(270, 252, y) : 0), { r: sub(r), wave: 0.25 });
  k.body += solid(pen(coat, 1.2, { profile: EVEN, min: 0.8, r }), PRINT);
  const front: Pt[] = [pt(78, 252), pt(92, 254), pt(106, 252), pt(102, SPB + 2), pt(82, SPB + 2)];
  k.body += `<path d="${poly(front, true)}" fill="${MARK}"/>` + toneLines([76, 250, 32, 34], 0, 0.8, (x, y) => (inPoly(front)(x, y) && Math.abs(x - 92) > 4 ? 0.36 : 0), { r: sub(r) });
  k.body += lines(poly([...front, front[0]]), 0.7, PRINT);
  k.body += solid(poly([pt(70, 250), pt(84, 270), pt(80, SPB + 2), pt(66, SPB + 2), pt(64, 256)], true) + poly([pt(114, 250), pt(100, 270), pt(104, SPB + 2), pt(118, SPB + 2), pt(120, 256)], true), PRINT);
  k.body += `<path d="M86 252l6 6l6 -6l-2 8l-4 -2l-4 2z" fill="${PIGMENT.verdigris}" opacity="0.7"/>` + lines(`M86 252l6 6l6 -6l-2 8l-4 -2l-4 2z`, 0.5, PRINT);
  for (const by of [266, 273]) k.body += `<circle cx="92" cy="${by}" r="1.1" fill="${PRINT}"/>`;
  k.chain += lines(curve([pt(92, 268), pt(98, 274), pt(104, 271)]), 0.5, PRINT, ' stroke-dasharray="0.8 0.5"');
  // Saw-toothed collar and a ring of keys hanging over the black lapel.
  k.body += `<path d="M70 250l16 4 4 8-10-5 1 6z M114 250l-16 4-4 8 10-5-1 6z" fill="${LEAF}" stroke="${PRINT}" stroke-width=".65"/>`;
  k.body += `<g class="keys"><circle cx="108" cy="263" r="3" fill="none" stroke="${PIGMENT.gilt}" stroke-width=".9"/>`
    + lines('M107 265l-3 9 2 .6m-1.5-2.5l2 .6M109 266l2 11 3-.6m-3.5-2l2-.4M110 265l6 7 2-2', 1, PIGMENT.gilt) + '</g>';
  k.body += lines('M56 255q-9 11-8 25M58 255q-8 13-8 25M128 255q10 9 10 24M57 266l9 2-2 10-10-2z', .55, PRINT, ' stroke-dasharray="1.4 .9"');
  // The blue replacement sleeve, waistcoat and open pocket instrument.
  const blue = '#344964';
  const { gilt, vermilion } = PIGMENT;
  k.body += `<path d="M31 282Q31 255 63 252L54 282Z" fill="${blue}" opacity=".8"/>
    <path d="M83 256L101 256L98 281H86Z" fill="${vermilion}" stroke="${PRINT}"/>
    <path d="M85 255H99L95 264L97 280H87L90 264Z" fill="${blue}" stroke="${PRINT}"/>
    <path d="M88 263H96M89 266H95M90 269H94" stroke="${gilt}"/>
    <g class="pocket-dial" stroke="${PRINT}" stroke-width="1" stroke-linejoin="round">
      <path d="M41 282Q42 273 56 262L66 274L61 282" fill="${blue}"/>
      <path d="M51 267L57 261L67 271L60 278Z" fill="${LEAF}"/>
      <path d="M57 265Q54 254 63 253L73 263Q72 274 64 272Z" fill="${MARK}"/>
      <circle cx="66" cy="253" r="2.4" fill="none"/>
      <circle cx="66" cy="262" r="8" fill="${gilt}"/>
      <circle cx="66" cy="262" r="6.3" fill="${LEAF}"/>
      <path class="pocket-hand" d="M62 266L65 261L70 257L67 263Z" fill="${vermilion}" stroke-width=".5"/>
      <path d="M66 256v2M66 266v2M60 262h2M70 262h2"/>
      <path d="M57 265Q54 260 58 258Q62 257 61 261L60 265M71 265q6-2 5 2l-3 1q4 1 0 3l-6 1" fill="${MARK}"/>
    </g>`;
  // Swept bat ears with folded inner rims, a garnet drop and a brass cuff.
  const ear = 'M68 215Q47 206 35 197Q38 226 51 231L67 235Z';
  k.ears = `<g stroke="${PRINT}" stroke-linejoin="round">
    ${['', 'translate(184 0) scale(-1 1)'].map(transform => `<g transform="${transform}">
      <path d="${ear}" fill="${MARK}" stroke-width="1.3"/>
      <path d="M63 220L41 205Q43 224 62 228Z" fill="#bd8458" fill-opacity=".48" stroke-width=".65"/>
      ${lines('M44 211l15 10M45 214l13 9M47 217l11 8M49 221l6 4M45 226l12 5', .5, PRINT)}
    </g>`).join('')}
    <circle cx="44" cy="228" r="2.4" fill="${gilt}"/><path d="M44 230l3 5-3 4-3-4Z" fill="${vermilion}"/>
    <path d="M142 202q0-8 7-6l2 7-5 3Z" fill="${gilt}"/>
  </g>`;
  // A broad, round face. The burin turns across the cheek and under the chin.
  const head = spline([pt(64, 199), pt(60, 218), pt(64, 236), pt(76, 246), pt(92, 251), pt(109, 245), pt(121, 233), pt(124, 214), pt(118, 199)], 5);
  k.head = solid(poly(head, true), MARK);
  const inside = inPoly(head);
  k.head += toneLines([59, 197, 67, 56], 66, .98, (x,y) => inside(x,y) ? .62 * smooth(102,124,x) + .4 * smooth(241,251,y) : 0, { r: sub(sr) });
  k.head += toneLines([59, 197, 67, 56], -48, 1.25, (x,y) => inside(x,y) ? .48 * smooth(111,124,x) : 0, { r: sub(sr) });
  k.head += solid(pen(head, 1.5, { profile: EVEN, min: .8, r }), PRINT);
  k.head += lines('M61 206l-5-4m6 7-6-2m66 0 6-4m-6 7 6-2M65 227l5 2m-4 0 3 2m44-5 6-3m-5 5 4-2M73 231l3 1', .65, PRINT);
  // Keep both pupils and lids in their own local coordinates for tracking.
  k.eyeL = `<ellipse cx="81" cy="222" rx="8.6" ry="8.9" fill="${LEAF}" stroke="${PRINT}" stroke-width=".95"/>`
    + lines('M72 220q2-10 12-8M72 226q5 9 14 5M76 233l4 1', .5, PRINT);
  k.pupilL = `<circle cx="81" cy="222" r="4.7" fill="${PRINT}"/><circle class="iris-rim" cx="81" cy="222" r="4" fill="none" stroke="${gilt}" stroke-width=".45"/><circle class="glint" cx="79.6" cy="220.2" r="1.3" fill="${LEAF}"/><circle cx="83" cy="224" r=".6" fill="${LEAF}"/>`;
  k.eyeR = `<ellipse cx="${H.x + 10}" cy="${H.y + 1}" rx="6.6" ry="7" fill="${LEAF}" stroke="${PRINT}" stroke-width="0.8"/>`;
  k.pupilR = `<circle cx="${H.x + 11.4}" cy="${H.y + 2.2}" r="3.4" fill="${PRINT}"/><circle class="iris-rim" cx="${H.x + 11.4}" cy="${H.y + 2.2}" r="3" fill="none" stroke="${PIGMENT.gilt}" stroke-width="0.4"/><circle class="glint" cx="${H.x + 10.4}" cy="${H.y + 1}" r="0.9" fill="${LEAF}"/>`;
  k.monocle = `<circle cx="${H.x + 10}" cy="${H.y + 1}" r="9.4" fill="none" stroke="${PRINT}" stroke-width="1.6"/><circle cx="${H.x + 10}" cy="${H.y + 1}" r="8.4" fill="none" stroke="${PIGMENT.gilt}" stroke-width="0.6"/>`;
  k.monocleCord = lines(curve([pt(115, 220), pt(125, 242), pt(H.x + 18, H.y + 36), pt(H.x + 8, 256)]), 0.5, PRINT, ' stroke-dasharray="1 0.6"');
  k.monocle += lines('M93 220q-2-2-4 0M97 216l-2 3M109 226l-3 4M112 221l3-1', .7, PRINT);
  k.browL = solid(pen([pt(65, 208), pt(73, 203), pt(87, 206)], 2.8, { profile: SWELL, min: .25, r }), PRINT);
  k.browR = solid(pen([pt(96, 205), pt(105, 201), pt(116, 205)], 2.5, { profile: SWELL, min: .25, r }), PRINT);
  // The nose hangs over his smile, with a dark nostril on its turned-up tip.
  k.nose = `<path d="M88 232Q89 218 92 217Q95 216 99 232C108 236 103 243 97 243Q88 243 88 232Z" fill="${MARK}" stroke="${PRINT}" stroke-width="1.25"/>
    <path d="M98 237q3-3 4 2q-4 3-4-2" fill="${PRINT}"/>`
    + lines('M94 222l-2 3m3 0-3 4m4-1-4 5m5-3-4 6m5-4-4 6m5-4-4 6m-5-3 3 4', .55, PRINT);
  k.grin = `<path d="M69 232Q89 248 115 230Q95 259 69 232Z" fill="${PRINT}"/>
    <path d="M74 236l5 2-1 3zM105 237l4-2-1 4-3 2z" fill="${LEAF}"/>
    <path d="M81 239l5 1.5-.6 4-4-2z" fill="${gilt}"/>`
    + lines('M68 235q2-6 7-4M110 229q6-2 7 4M87 247q6 2 13-1', .75, PRINT);
  // A crushed stovepipe, flared at its base with a rolled brim and a cobalt repair.
  k.hat = `<g transform="rotate(-5 92 200)" stroke="${PRINT}" stroke-linejoin="round">
    <path d="M65 198L64 184Q63 178 70 177L71 167Q72 163 79 164L81 155Q81 152 87 152L108 154Q113 154 112 160L111 169Q118 169 117 179L121 195Z" fill="${PRINT}"/>
    ${lines('M68 186q0-6 5-6l1-12 6-1 3-11 17 1M71 185l2-3M76 177l2-8M85 162l1-4M112 173l2 9M79 180q16-4 31-1', .65, MARK)}
    <path d="M97 162l11 1-1 10-12-2Z" fill="${blue}" stroke="${LEAF}" stroke-width=".65" stroke-dasharray="1.4 1"/>
    <path d="M66 187Q92 184 118 186L119 194H66Z" fill="${gilt}"/>
    ${lines('M67 190q26-3 51-2M67 192q26-3 51-2',.42,PRINT)}
    <path d="M50 198Q49 193 59 193L124 192Q139 189 133 197Q129 202 108 201L57 203Q51 203 50 198Z" fill="${PRINT}"/>
    ${lines('M54 198q0-3 9-3l60-1M62 201l53-2M125 199l6-3',.6,MARK)}
    <g stroke="${gilt}" stroke-width="1.15" fill="${PRINT}">
      <circle cx="88" cy="183" r="3.6"/><circle cx="97" cy="183" r="3.6"/><path d="M91 183h3m-10 0-12 3m29-3 12 2"/>
    </g>
    ${lines('M86 184l3-3m6 3 3-3',.65,LEAF)}
    <path d="M117 184Q124 154 150 152L143 161L145 162L134 168L137 169Z" fill="${vermilion}" stroke-width=".85"/>
    ${lines('M114 187Q130 163 148 153M124 175l2-9m4 2 2-8m4 4 5-1m-12 7 5-1',.65,PRINT)}
  </g>`;
  // The hand, raised, one finger up.
  const hand = spline([pt(140, 266), pt(144, 246), pt(144, 235), pt(143, 217), pt(146, 216), pt(149, 233), pt(153, 233), pt(156, 236), pt(159, 238), pt(159, 244), pt(156, 250), pt(153, 254), pt(152, 268)], 3);
  k.hand += `<path d="${poly(hand, true)}" fill="${MARK}"/>` + toneLines([138, 218, 24, 52], 80, 0.7, (x, y) => (inPoly(hand)(x, y) ? 0.1 + 0.45 * smooth(150, 160, x) : 0), { r: sub(sr) }) + solid(pen([...hand, hand[0]], 0.8, { profile: EVEN, min: 0.75, r }), PRINT);
  k.hand += lines(`M149 233l-1 8q2 3 4 1l1-7M152 242q3 4 4-1l.5-4M156 243q2 2 3 0M144 235q-5 6 0 12M145 241q8-5 9 1l-6 5M145 224l2-.3M148 251l4-.6`, 0.4, PRINT);
  k.hand += `<rect x="136" y="262" width="20" height="9" fill="${vermilion}" transform="rotate(-10 146 266)"/>` + `<g transform="rotate(-10 146 266)">${toneLines([136, 262, 20, 9], 90, 0.7, () => 0.5, { r: sub(sr) })}${lines('M136 262h20v9h-20z', 0.6, PRINT)}</g>`;

  out += `<defs><clipPath id="§shop"><rect x="${SP.x}" y="${SP.y}" width="${SP.w}" height="${SP.h}"/></clipPath></defs><g clip-path="url(#§shop)">${pic}</g>`;
  out += `<rect x="${SP.x}" y="${SP.y}" width="${SP.w}" height="${SP.h}" fill="none" stroke="${PRINT}" stroke-width="0.9"/>`;
  // What he says, the tabs, the next Measure, the wares, the ware described, the purse and the keys
  // are the page's from here on; none of the leaf after this point draws from the plate's seed.

  const foot = marginNote('He has ~~two~~ the one crocodile.', 182, 291, rand(29), { anchor: 'end', size: 6.6, rotate: 0.5 });
  drawn = {
    leaf: plateLeaf('workshop-plate', 'Pl. III.', out, foot, rand(8)),
    keeper: k,
  };
  return drawn;
}

/** The leaf under the workshop: his room, and the plate's paper, mark and number. */
export function egWorkshopPlate(): string {
  return draw().leaf;
}

/** The mouths the prototype did not draw, for his other moods: shut in a smirk, pursed, and an O. */
function otherMouths(r: Rand): { smirk: string; flat: string; oh: string } {
  const H = pt(92, 222);
  const smirk = solid(pen([pt(H.x - 11, H.y + 21.4), pt(H.x - 3, H.y + 23.6), pt(H.x + 6, H.y + 23), pt(H.x + 13, H.y + 18.6)], 1.1, { profile: SWELL, min: 0.25, r }), PRINT)
    + lines(curve([pt(H.x + 13, H.y + 17.4), pt(H.x + 15, H.y + 18.6), pt(H.x + 14.4, H.y + 20.6)]), 0.4, PRINT);
  const flat = solid(pen([pt(H.x - 7, H.y + 23.6), pt(H.x - 2, H.y + 23), pt(H.x + 3, H.y + 23.4), pt(H.x + 8, H.y + 22.8)], 1, { profile: SWELL, min: 0.3, r }), PRINT)
    + lines(`M${H.x - 7.4} ${H.y + 23.4}l-1.2 -0.8M${H.x - 7.4} ${H.y + 24}l-1 1M${H.x + 8.4} ${H.y + 22.6}l1.2 -0.9M${H.x + 8.4} ${H.y + 23.2}l1.1 0.9`, 0.35, PRINT);
  const oh = `<ellipse cx="${H.x + 1}" cy="${H.y + 23.6}" rx="2.2" ry="2.8" fill="${PRINT}"/>` + lines(`M${H.x - 0.4} ${H.y + 25.4}q1.4 0.7 2.8 0`, 0.4, PIGMENT.vermilion);
  return { smirk, flat, oh };
}

/** The lines a very long life leaves, shown when he is, for a moment, ancient. */
function ancientLines(): string {
  const H = pt(92, 222);
  return lines(
    `M${H.x - 14} ${H.y - 14}q7 -1.6 13 0M${H.x + 2} ${H.y - 15}q7 -1.6 13 0.4M${H.x - 10} ${H.y - 17.4}q10 -1.6 20 0`
    + `M${H.x - 15.6} ${H.y + 1}l-3 -1.6M${H.x - 15.4} ${H.y + 3}l-3.2 0.4M${H.x - 15} ${H.y + 4.8}l-2.6 1.6`
    + `M${H.x - 14} ${H.y + 8.4}q5 2 10 0M${H.x + 5} ${H.y + 9.6}q5 2 10.6 -0.4M${H.x - 16} ${H.y + 13}q2 4 0 8M${H.x + 18} ${H.y + 13}q-2 4 0 8`,
    0.35,
    PRINT,
  );
}

let keeperCache = '';

/**
 * The Shopkeeper on the page: an SVG in his figure's measure (viewBox 0 -20
 * 320 380, which the page reads to aim his eyes and his hand), with the parts it moves named as the
 * page's own Shopkeeper names them: `.eye` (with `data-cx`, `data-cy`, `data-reach`), `.pupil`, `.iris`,
 * `.lid`, `.brow`, `.mouth` and its `.m-*`, `.hat`, `.chain`, `.ancient`, `.glint`, `.iris-rim`,
 * `.mien` and `.arm-point`. He is cut off where his room's frame is, at the foot of the picture.
 */
export function egKeeper(): string {
  if (keeperCache) return keeperCache;
  const k = draw().keeper;
  const m = otherMouths(seeded('eg-keeper-mouths'));
  const H = pt(92, 222);
  // His lids: each covers its eye when shut, hinged at the eye's top, and is kept almost open.
  const lidL = `<ellipse cx="81" cy="222" rx="8.7" ry="9" fill="${MARK}" stroke="${PRINT}" stroke-width=".7"/>`;
  const lidR = `<path d="M${H.x + 3.2} ${H.y + 1}C${H.x + 3.6} ${H.y - 7.8} ${H.x + 16.4} ${H.y - 7.8} ${H.x + 16.8} ${H.y + 1}C${H.x + 13.6} ${H.y + 9.6} ${H.x + 6.4} ${H.y + 9.6} ${H.x + 3.2} ${H.y + 1}Z" fill="${MARK}" stroke="${PRINT}" stroke-width="0.7"/>`;
  // Each pupil is clipped by its eye, in the figure's measure, so it can roam and never leave the white.
  const clip = (id: string, cx: number, cy: number, rx: number, ry: number) => `<clipPath id="${id}"><ellipse cx="${fx(cx)}" cy="${fy(cy)}" rx="${n2(rx * K)}" ry="${n2(ry * K)}"/></clipPath>`;
  const panel = SHOP_PANEL;
  const svg = `<svg class="trader-art eg-keeper" viewBox="0 -20 320 380" aria-hidden="true" data-engraved="">
    <defs>
      <clipPath id="§kroom"><rect x="${fx(panel.x)}" y="${fy(panel.y)}" width="${n2(panel.w * K)}" height="${n2(panel.h * K)}"/></clipPath>
      ${clip('§keyeL', 81, 222, 8.2, 8.5)}${clip('§keyeR', H.x + 10, H.y + 1, 6.2, 6.6)}
    </defs>
    <g clip-path="url(#§kroom)">
      <g class="trader-body">${inFigure(k.body)}<g class="chain">${inFigure(k.chain)}</g></g>
      <g class="trader-head"><g class="mien">
        ${inFigure(k.ears + k.head)}
        <g class="ancient">${inFigure(ancientLines())}</g>
        <g transform="translate(${fx(78)} ${fy(216)}) scale(1.34) translate(-${fx(81)} -${fy(222)})">
        <g class="eye left" data-cx="${fx(78)}" data-cy="${fy(216)}" data-reach="7">
          ${inFigure(k.eyeL)}
          <g clip-path="url(#§keyeL)"><g class="pupil"><g class="iris">${inFigure(k.pupilL)}</g></g></g>
          <g class="lid" style="transform-origin:${fx(81)}px ${fy(213)}px">${inFigure(lidL)}</g>
        </g>
        </g>
        <g transform="translate(${fx(106)} ${fy(215)}) scale(1.1) translate(-${fx(102)} -${fy(223)})">
        <g class="eye right" data-cx="${fx(106)}" data-cy="${fy(215)}" data-reach="5">
          ${inFigure(k.eyeR)}
          <g clip-path="url(#§keyeR)"><g class="pupil"><g class="iris">${inFigure(k.pupilR)}</g></g></g>
          <g class="lid" style="transform-origin:${fx(H.x + 10)}px ${fy(H.y - 6)}px">${inFigure(lidR)}</g>
          <g class="monocle" style="transform-origin:${fx(102)}px ${fy(223)}px">${inFigure(k.monocle)}
            ${inFigure('<path class="lens-glint" d="M96 222l6-6m-5 9 8-8" stroke="#fffbe1" stroke-width="1.5" opacity="0"/>')}
          </g>
        </g>
        </g>
        <g class="chain">${inFigure(k.monocleCord)}</g>
        <g class="brow left">${inFigure(k.browL)}</g><g class="brow right">${inFigure(k.browR)}</g>
        <g class="mouth"><g class="m-grin">${inFigure(k.grin)}</g><g class="m-smirk">${inFigure(m.smirk)}</g><g class="m-flat">${inFigure(m.flat)}</g><g class="m-o">${inFigure(m.oh)}</g></g>
        ${inFigure(k.nose)}
        <g class="hat">${inFigure(k.hat)}</g>
      </g></g>
      <g class="arm-point">${inFigure(k.hand)}</g>
    </g>
  </svg>`;
  keeperCache = unique(svg);
  return keeperCache;
}

/** Where his figure lies on the plate, for the sheet: its viewBox (0 -20 320 380) in plate units. */
export const KEEPER_BOX = { x: (0 - FX) / K, y: (-20 - FY) / K, w: 320 / K, h: 380 / K } as const;

/** At his accounts, looking down at the suspect tenth entry. The hand and the
 * two pupils are independent of the interactive portrait behind the counter. */
export function keeperAtAccounts(): string {
  const k = draw().keeper;
  return k.body + k.chain + k.ears + k.head + k.eyeL + k.eyeR
    + `<g class="ledger-gaze" transform="translate(-1.8 2)">${k.pupilL + k.pupilR}</g>`
    + k.monocle + k.monocleCord + k.browL
    + `<g transform="translate(0 -2)">${k.browR}</g>`
    + k.grin + k.nose + k.hat + k.hand;
}
