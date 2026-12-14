import { hash, rand, type Pt, type Rand } from '../../rough';
import { EVEN, SWELL, TAPER, curve, inEllipse, inPoly, lines, n2, pen, poly, pt, smooth, solid, spline, toneLines, unique } from '../../ink';
import { book, sub } from '../../motifs';
import { FONT, LEAF, MARK, PIGMENT, PRINT, marginNote, plateLeaf, seeded, txt } from '../kit';
import { ruled } from './proto';

/**
 * The workshop, as the prototype's plate III (concepts/plate-world.ts, workshop()), drawn by the same
 * code from the same seed, so the screen is the picture. The plate is 480 × 300, fitted to the window
 * as the study's and the table's are.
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

let drawn: Drawn | null = null;

/** The prototype's plate III, drawn once: the leaf, and his parts set aside for the figure. */
function draw(): Drawn {
  if (drawn) return drawn;
  const r = rand(hash('pw-workshop'));
  let out = '';
  const SP = SHOP_PANEL;
  const SPB = SP.y + SP.h;
  let pic = '';

  // ── The shop: a dim room of shelves, a crocodile under the ceiling, two lamps.
  const lamps = [pt(36, 166), pt(160, 166)];
  const dim = (x: number, y: number) => Math.min(...lamps.map((l) => Math.hypot(x - l.x, (y - l.y) * 1.1)));
  pic += toneLines([SP.x - 1, SP.y - 1, SP.w + 2, SP.h + 2], 90, 1.35, (x, y) => 0.32 + 0.48 * smooth(10, 90, dim(x, y)), { r: sub(r), wave: 0.15 });
  const shelfYs = [70, 132, 190];
  for (const sy of shelfYs) pic += egShelf(SP.x, SP.w, sy, r);
  // On the top shelf: books, a jar with an S in it, crystals, a cabinet with an eye.
  const S1 = 70;
  for (const [x, w, h, lean] of [[18, 6, 30, 0], [24.5, 5, 26, 0], [30, 7, 32, 0], [116, 6, 28, 0], [122.5, 5, 24, 0], [128, 6.5, 31, 0], [135, 5, 22, -5]] as [number, number, number, number][]) {
    pic += egBook(x, S1, w, h, r, 2, lean);
  }
  pic += egJar(42, S1, 16, 24, `<path d="M52 ${S1 - 18}q-5 0 -5 3.4q0 3 4.4 3.6q4.4 0.8 4 3.8q-0.4 3.4 -5.4 3" fill="none" stroke="${PRINT}" stroke-width="1.6"/>`, r);
  pic += egCrystals();
  pic += egCabinet(r);
  // The second shelf: a skull, books, bottles, a lamp each side.
  const S2 = 132;
  pic += egSkull(r);
  for (const [x, w, h] of [[66, 7, 30], [73.5, 5, 26], [112, 6, 32], [118.5, 7, 28]] as [number, number, number][]) pic += egBook(x, S2, w, h, r, 3);
  pic += egJar(130, S2, 12, 18, `<circle cx="136" cy="${S2 - 7}" r="3" fill="none" stroke="${PRINT}" stroke-width="0.6"/>`, r);
  pic += `<g transform="rotate(-6 92 140)">${ruled(84, 135, 14, 12, { fill: LEAF, width: 0.4 })}${lines('M86 139h10M86 141.6h10M86 144.2h6', 0.3, PRINT)}<circle cx="91" cy="136.6" r="0.9" fill="${PRINT}"/></g>`;
  for (const l of lamps) pic += egLamp(l, r);

  // ── The crocodile, stuffed, slung from the ceiling, in verdigris.
  pic += egCrocodile(r);

  // ── The Shopkeeper: drawn here in the prototype's order, each part set aside for the figure.
  const k: Keeper = { body: '', chain: '', ears: '', head: '', eyeL: '', pupilL: '', eyeR: '', pupilR: '', monocle: '', monocleCord: '', browL: '', browR: '', nose: '', grin: '', hat: '', hand: '' };
  const H = pt(92, 222);
  const sr = sub(r);
  const coat: Pt[] = [pt(30, SPB + 2), pt(36, 268), pt(48, 256), pt(70, 250), pt(92, 252), pt(114, 250), pt(136, 256), pt(148, 266), pt(154, SPB + 2)];
  k.body += `<path d="${poly(coat, true)}" fill="${MARK}"/>`;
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
  // His ears: long, pointed, out to the sides, with a notch in the left one.
  const earL: Pt[] = [pt(H.x - 20, H.y - 8), pt(H.x - 42, H.y - 22), pt(H.x - 50, H.y - 26), pt(H.x - 44, H.y - 14), pt(H.x - 34, H.y + 2), pt(H.x - 20, H.y + 8)];
  const earR: Pt[] = earL.map((p) => pt(2 * H.x - p.x, p.y));
  for (const ear of [earL, earR]) {
    const sp = spline(ear, 4);
    k.ears += `<path d="${poly(sp, true)}" fill="${MARK}"/>`;
    k.ears += toneLines([H.x - 52, H.y - 30, 104, 42], 30, 0.85, (x, y) => (inPoly(sp)(x, y) ? 0.18 + 0.4 * smooth(H.y - 14, H.y + 6, y) : 0), { r: sub(sr) });
    k.ears += solid(pen([...sp, sp[0]], 0.9, { profile: EVEN, min: 0.7, r }), PRINT);
  }
  k.ears += lines(curve([pt(H.x - 24, H.y - 4), pt(H.x - 36, H.y - 14), pt(H.x - 42, H.y - 18)]) + curve([pt(H.x + 24, H.y - 4), pt(H.x + 36, H.y - 14), pt(H.x + 42, H.y - 18)]), 0.4, PRINT);
  k.ears += `<path d="M${H.x - 46} ${H.y - 21}l3 1.4l-1.6 2.2z" fill="${MARK}"/>`;
  // The head: long, pale, its far side in shade.
  const head = spline([pt(H.x - 22, H.y - 18), pt(H.x - 24, H.y + 2), pt(H.x - 18, H.y + 20), pt(H.x - 6, H.y + 30), pt(H.x + 6, H.y + 30), pt(H.x + 18, H.y + 20), pt(H.x + 24, H.y + 2), pt(H.x + 22, H.y - 18)], 4);
  k.head += `<path d="${poly(head, true)}" fill="${MARK}"/>`;
  k.head += toneLines([H.x - 26, H.y - 20, 52, 52], 80, 0.8, (x, y) => (inPoly(head)(x, y) ? 0.06 + 0.42 * smooth(H.x + 4, H.x + 24, x) + 0.3 * smooth(H.y + 16, H.y + 30, y) * smooth(H.x - 10, H.x + 16, x) : 0), { r: sub(sr) });
  k.head += solid(pen(head, 1.1, { profile: EVEN, min: 0.7, r }), PRINT);
  // One startled moon of an eye, the other peering through a brass glass.
  k.eyeL = `<ellipse cx="81" cy="222" rx="8.6" ry="8.9" fill="${LEAF}" stroke="${PRINT}" stroke-width="1.1"/>`
    + lines('M71 221q1-10 12-9M72 227q5 8 14 4M75 232l4 2M70 224l-3 1M71 226l-3 2', .55, PRINT);
  k.pupilL = `<circle cx="82" cy="222" r="4.6" fill="${PRINT}"/><circle class="iris-rim" cx="82" cy="222" r="4" fill="none" stroke="${PIGMENT.gilt}" stroke-width=".5"/><circle class="glint" cx="80.6" cy="220.2" r="1.3" fill="${LEAF}"/><circle cx="84" cy="224" r=".6" fill="${LEAF}"/>`;
  k.eyeR = `<ellipse cx="${H.x + 10}" cy="${H.y + 1}" rx="6.6" ry="7" fill="${LEAF}" stroke="${PRINT}" stroke-width="0.8"/>`;
  k.pupilR = `<circle cx="${H.x + 11.4}" cy="${H.y + 2.2}" r="3.4" fill="${PRINT}"/><circle class="iris-rim" cx="${H.x + 11.4}" cy="${H.y + 2.2}" r="3" fill="none" stroke="${PIGMENT.gilt}" stroke-width="0.4"/><circle class="glint" cx="${H.x + 10.4}" cy="${H.y + 1}" r="0.9" fill="${LEAF}"/>`;
  k.monocle = `<circle cx="${H.x + 10}" cy="${H.y + 1}" r="9.4" fill="none" stroke="${PRINT}" stroke-width="1.6"/><circle cx="${H.x + 10}" cy="${H.y + 1}" r="8.4" fill="none" stroke="${PIGMENT.gilt}" stroke-width="0.6"/>`;
  k.monocleCord = lines(curve([pt(H.x + 18, H.y + 6), pt(H.x + 26, H.y + 24), pt(H.x + 18, H.y + 36), pt(H.x + 8, 256)]), 0.5, PRINT, ' stroke-dasharray="1 0.6"');
  k.monocle += lines('M93 220q-2-2-4 0M97 216l-2 3M109 226l-3 4M112 221l3-1', .7, PRINT);
  k.browL = solid(pen([pt(71, 215), pt(78, 210), pt(88, 213)], 2.5, { profile: SWELL, min: .25, r }), PRINT);
  k.browR = solid(pen([pt(94, 212), pt(102, 209), pt(112, 213)], 2.2, { profile: SWELL, min: .25, r }), PRINT);
  // A hooked nose with short cuts around the turn, and a crooked flash of gold.
  k.nose = `<path d="M92 220C92 229 104 237 98 241Q94 244 90 240Q86 238 89 234L91 222" fill="${MARK}" stroke="${PRINT}" stroke-width=".95"/>`
    + lines('M94 227l-2 5M96 230l-3 5M97 232l-3 5M98 234l-2 4M99 236l-1 3M90 238q2-2 3 1', .5, PRINT);
  k.grin = `<path d="M75 238Q91 249 109 237Q94 257 75 238Z" fill="${PRINT}"/>
    <path d="M80 241l4 1.6-.5 3-3-2z" fill="${PIGMENT.gilt}"/>
    <path d="M99 242l4-1.5-1 3-2 .8z" fill="${LEAF}"/>`
    + lines('M74 240q0-3 4-3M106 236q4-1 5 3M88 249q4 1 8-1', .65, PRINT);
  k.head += lines('M73 232l3 2M76 233l2 1M105 233l4-1M106 235l5-2M72 216l-2-5M110 214l3-5', .45, PRINT)
    + `<circle cx="78" cy="235" r=".7" fill="${PRINT}"/>`;
  // The hat: tall, battered, a patch, goggles round the band and a feather in it.
  const hat: Pt[] = [pt(H.x - 20, H.y - 20), pt(H.x - 18, H.y - 62), pt(H.x - 12, H.y - 66), pt(H.x + 16, H.y - 64), pt(H.x + 22, H.y - 58), pt(H.x + 20, H.y - 20)];
  const brim: Pt[] = spline([pt(H.x - 36, H.y - 18), pt(H.x - 30, H.y - 24), pt(H.x, H.y - 25), pt(H.x + 30, H.y - 24), pt(H.x + 38, H.y - 19), pt(H.x + 28, H.y - 14), pt(H.x, H.y - 14), pt(H.x - 28, H.y - 13)], 4);
  k.hat += `<path d="${poly(hat, true)}" fill="${MARK}"/>`;
  k.hat += toneLines([H.x - 22, H.y - 68, 46, 50], 92, 0.85, (x, y) => (inPoly(hat)(x, y) ? 0.84 + 0.16 * smooth(H.x - 4, H.x + 18, x) - (Math.abs(x - (H.x - 10)) < 2.6 ? 0.55 : 0) : 0), { r: sub(sr), wave: 0.1 });
  k.hat += solid(pen([...hat, hat[0]], 1, { profile: EVEN, straight: true, min: 0.8, r }), PRINT);
  k.hat += `<path d="${poly(brim, true)}" fill="${PRINT}"/>` + lines(curve(brim.slice(0, 18)), 0.4, MARK);
  k.hat += `<rect x="${H.x - 19}" y="${H.y - 33}" width="39" height="6" fill="${MARK}"/>` + toneLines([H.x - 19, H.y - 33, 39, 6], 0, 0.6, () => 0.45, { r: sub(sr) }) + lines(`M${H.x - 19} ${H.y - 33}h39M${H.x - 19} ${H.y - 27}h39`, 0.6, PRINT);
  k.hat += `<circle cx="${H.x - 6}" cy="${H.y - 30}" r="4" fill="${MARK}" stroke="${PRINT}" stroke-width="1"/><circle cx="${H.x + 4}" cy="${H.y - 30}" r="4" fill="${MARK}" stroke="${PRINT}" stroke-width="1"/>` + lines(`M${H.x - 2} ${H.y - 30}h2`, 0.8, PRINT) + lines(`M${H.x - 8} ${H.y - 31.6}l2 -1M${H.x + 2} ${H.y - 31.6}l2 -1`, 0.4, PRINT);
  k.hat += `<rect x="${H.x + 6}" y="${H.y - 52}" width="9" height="9" fill="${MARK}" stroke="${PRINT}" stroke-width="0.5" stroke-dasharray="1 0.6" transform="rotate(-8 ${H.x + 10} ${H.y - 48})"/>` + lines(`M${H.x + 7} ${H.y - 46}l7 -1M${H.x + 8} ${H.y - 49}l6 4`, 0.3, PRINT);
  // A stepped, leaning crown. Leave narrow paper cuts along the dents.
  k.hat += `<path d="M73 171L68 159Q69 154 76 154L80 144L103 146L108 155L111 170Q93 167 73 171Z" fill="${PRINT}"/>`
    + lines('M74 168l-2-9 4-2M77 166l-2-6M78 155q17-3 27 1M81 153l2-7 15 2M84 151l1-4M103 159l2 7M80 169q13-4 29-1', .6, MARK);
  k.hat += `<path d="M68 189Q51 164 39 165Q41 171 48 174L45 175L55 179L52 180Z" fill="${PIGMENT.vermilion}" stroke="${PRINT}" stroke-width=".8"/>`
    + lines('M43 167Q59 177 74 192M50 172l-2-4M54 175l-1-4M59 179l-1-4M54 175l-6-1M59 179l-5-1', .52, PRINT);
  k.hat += lines('M73 195h39M75 196h36', .5, PIGMENT.gilt);
  k.hat = `<g transform="rotate(-6 92 204)">${k.hat}</g>`;
  // The hand, raised, one finger up.
  const hand = spline([pt(140, 266), pt(144, 246), pt(144, 235), pt(143, 217), pt(146, 216), pt(149, 233), pt(153, 233), pt(156, 236), pt(159, 238), pt(159, 244), pt(156, 250), pt(153, 254), pt(152, 268)], 3);
  k.hand += `<path d="${poly(hand, true)}" fill="${MARK}"/>` + toneLines([138, 218, 24, 52], 80, 0.7, (x, y) => (inPoly(hand)(x, y) ? 0.1 + 0.45 * smooth(150, 160, x) : 0), { r: sub(sr) }) + solid(pen([...hand, hand[0]], 0.8, { profile: EVEN, min: 0.75, r }), PRINT);
  k.hand += lines(`M149 233l-1 8q2 3 4 1l1-7M152 242q3 4 4-1l.5-4M156 243q2 2 3 0M144 235q-5 6 0 12M145 241q8-5 9 1l-6 5M145 224l2-.3M148 251l4-.6`, 0.4, PRINT);
  k.hand += `<rect x="136" y="262" width="20" height="9" fill="${MARK}" transform="rotate(-10 146 266)"/>` + `<g transform="rotate(-10 146 266)">${toneLines([136, 262, 20, 9], 90, 0.7, () => 0.5, { r: sub(sr) })}${lines('M136 262h20v9h-20z', 0.6, PRINT)}</g>`;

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
        <g class="eye left" data-cx="${fx(81)}" data-cy="${fy(222)}" data-reach="7">
          ${inFigure(k.eyeL)}
          <g clip-path="url(#§keyeL)"><g class="pupil"><g class="iris">${inFigure(k.pupilL)}</g></g></g>
          <g class="lid" style="transform-origin:${fx(81)}px ${fy(213)}px">${inFigure(lidL)}</g>
        </g>
        <g class="eye right" data-cx="${fx(H.x + 10)}" data-cy="${fy(H.y + 1)}" data-reach="5">
          ${inFigure(k.eyeR)}
          <g clip-path="url(#§keyeR)"><g class="pupil"><g class="iris">${inFigure(k.pupilR)}</g></g></g>
          <g class="lid" style="transform-origin:${fx(H.x + 10)}px ${fy(H.y - 6)}px">${inFigure(lidR)}</g>
          ${inFigure(k.monocle)}
        </g>
        <g class="chain">${inFigure(k.monocleCord)}</g>
        <g class="brow left">${inFigure(k.browL)}</g><g class="brow right">${inFigure(k.browR)}</g>
        ${inFigure(k.nose)}
        <g class="mouth"><g class="m-grin">${inFigure(k.grin)}</g><g class="m-smirk">${inFigure(m.smirk)}</g><g class="m-flat">${inFigure(m.flat)}</g><g class="m-o">${inFigure(m.oh)}</g></g>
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
