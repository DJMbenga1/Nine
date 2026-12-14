/**
 * The prelude in the engraved edition: the same film as film.ts, on the same beats (beats.ts), so the
 * same score fits it, drawn as a plate of the book being printed and coming to life. The plate is his
 * Workshop, plate III, opened out to the width of the film: the same shelves, crocodile and lamps, cut
 * by plate III's own hands (src/art/engraved/plates/workshop.ts), and the same Shopkeeper (egKeeper),
 * on a leaf with its plate mark, its border and its caption.
 *
 * - The plate comes up under the press's roller: the dark in two passes of open crosshatch, each a
 *   little behind the last, and the room under a third.
 * - A spark drifts up; the lamps catch as gilt flames, and the hatching round each opens into bare paper.
 * - He comes up behind the counter in solid ink, the dark's lines stopping short of him; his eyes open.
 * - The reveal: the light floods the plate for a frame, his ink opens into crosshatch and then into his
 *   own engraving, and beams of bare paper turn behind him, over the room and not over his counter.
 * - The wares burst from the counter: the stones in their tinctures, the relics as the edition prints
 *   them, each on a ground of paper in its own shape.
 * - NINEFOLD is struck letter by letter into the plate on his counter, set as the study's title is set.
 * - His words on a slip pinned up, as on plate III; then the impression fades to the bare leaf the study
 *   is printed on, and the film gives way to it.
 *
 * No filters, gradients or glows: every tone is lines. Each field of lines is cut from its own seed at
 * every frame, so a line stays where it is and only swells, thins or lifts as the light asks.
 * window.render(t) sets every element for time t, so a capture is exact. See README.md beside this file.
 */
import { hash, rand, type Pt } from '../../src/art/rough';
import { EVEN, lines, n2, pen, poly, pt, rowsBetween, smooth, solid, toneLines, toneRows } from '../../src/art/ink';
import { book, sub } from '../../src/art/motifs';
import { FONT, LEAF, MARK, PIGMENT, PLATE_EDGE, PRINT, foxing, hatchShadow, marginNote, ruled, seeded, stoneFace, txt, type Tint } from '../../src/art/engraved/kit';
import { egBook, egCabinet, egCrocodile, egCrystals, egJar, egKeeper, egLamp, egShelf, egSkull } from '../../src/art/engraved/plates/workshop';
import { relicMedallion } from '../../src/art/sigils';
import * as relicDrawings from '../../src/art/relics';
import { layInRelicBook } from '../../src/art/relics/shelf';
import { engraveSvg } from '../../src/art/engrave/svg';
import {
  DRIFT, DURATION, ERUPT, GLINTS, REVEAL, RISE, SETTLED, SLIP as SLIP_AT,
  brow, burstMotes, cameraPath, clamp, driftMotes, emberMotes, fadeStep, flame, flare, flash, flick, gaze, glintAt, grin, h1, hatStretch, hatTilt, headTilt,
  lampLight, lerp, letterAt, letterDust, lidOf, outCubic, raysOut, raysTurn, riseY, rock, seg, shake, silStep, slipAt, sway, torchLevel, wareAt, written,
} from './beats';

// ───────── the leaf ─────────
/** The leaf, in plate units: 480 × 270, filmed at 1600 × 900, a unit to 10/3 of a pixel. */
const W = 480;
const H = 270;
/** The painted film's stage pixels to plate units, for the motion both films share. */
const PX = 0.3;
/** The picture, inside its border. */
const B = { x: 14, y: 17, w: 452, h: 235 } as const;
const BR = B.x + B.w;
const BB = B.y + B.h;
/**
 * The film's own fields of line (the wall, the dark, the counter) are cut this much wider apart than
 * the book's, so that a line is still a line once the film is encoded for the page.
 */
const CUT = 1.45;
/** How far the room is drawn past the border, so the camera's shakes never find its edge. */
const OVER = 14;
const X0 = B.x - OVER;
const X1 = BR + OVER;
const Y0 = B.y - OVER;
const Y1 = BB + OVER;

// ───────── his room ─────────
/** Plate III's units in the film's: his room and him, a little larger than the plate shows them. */
const K3 = 1.17;
/** The top of his counter, which he stands behind. */
const COUNTER = 178;
/** The two shelves along the back wall. */
const S1 = 66;
const S2 = 128;
/** Each lamp's bowl, where its flame stands, and the middle of each flame. */
const LAMPS: Pt[] = [pt(168, 88), pt(312, 88)];
const FLAMES: Pt[] = LAMPS.map((l) => pt(l.x, l.y - 5 * K3));
/** The Shopkeeper: his figure's measure (320 across, his head's middle at 160, 152) set to the film's. */
const KS = K3 / 3;
const HEAD = pt(240, 110);
const KX = HEAD.x - 160 * KS;
const KY = HEAD.y - 152 * KS;
/** How far below his place he waits, hidden behind the counter, and how far when only his eyes are over it. */
const HIDDEN = 175;
const PEEK = 53;
/** Points in his own measure: the hinge of his hat, his neck, his feet, his monocle, his odd tooth, his mouth. */
const HAT_HINGE = pt(160, 95);
const NECK = pt(160, 250);
const FEET = pt(160, 330);
const MONOCLE = pt(190, 155);
const ODD_TOOTH = pt(178, 216);
const MOUTH = pt(163, 220);
const BROWS = [pt(131, 126), pt(191, 117)];
/** The plate on his counter's front, which takes the title. */
const PLATE = { x: 240, y: 219, w: 236, h: 48 } as const;
const TITLE = 'NINEFOLD';

const $ = (id: string) => document.getElementById(id)!;
const inner = (svg: string) => svg.replace(/^\s*<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');
/** A drawing in its own units, its point (px, py) set at (x, y) in the film, `k` times as large. */
const place = (svg: string, px: number, py: number, x: number, y: number, k = K3) => `<g transform="translate(${n2(x - px * k)} ${n2(y - py * k)}) scale(${k})">${svg}</g>`;

/** The leaf the plate is printed on: paper, its foxing, the plate mark, the border, the caption and a note. */
function leaf(): { under: string; over: string } {
  const under = `<rect width="${W}" height="${H}" fill="${LEAF}"/>${foxing(rand(11), W, H)}`
    + `<rect x="4.5" y="4.5" width="${W - 9}" height="${H - 9}" rx="3" fill="${MARK}" stroke="${PLATE_EDGE}" stroke-width="0.55"/>`
    + `<path d="M5.7 ${H - 6}V7.4Q5.7 5.7 7.4 5.7H${W - 6}" fill="none" stroke="#f8f1de" stroke-width="0.7" opacity="0.9"/>`;
  const over = `<rect x="${B.x}" y="${B.y}" width="${B.w}" height="${B.h}" fill="none" stroke="${PRINT}" stroke-width="0.9"/>`
    + txt(W - 14, 13.4, 'Pl. III.', { italic: true, size: 6.2, anchor: 'end' })
    + txt(B.x + 2, BB + 9.6, 'The Workshop, after dark.', { italic: true, size: 5.6 })
    // The note stops well short of the corner, where the page sets its key to skip the film (study.css).
    + marginNote('He was expecting ~~somebody~~ you.', BR - 66, BB + 10.2, rand(47), { anchor: 'end', rotate: 0.8, size: 7 });
  return { under, over };
}

/** The wall behind him, in upright lines as plate III cuts it, darker away from the lamps. */
function wallTone(x: number, y: number): number {
  const dim = Math.min(...FLAMES.map((f) => Math.hypot(x - f.x, (y - f.y) * 1.1)));
  return 0.32 + 0.48 * smooth(12, 105, dim);
}

/** The room: the shelves and everything on them, the crocodile, the lamps. All of it is plate III's. */
function room(): { back: string; lamps: string[] } {
  const r = rand(hash('film-room'));
  let out = '';
  // The two shelves, the width of the room, on brackets.
  for (const y of [S1, S2]) {
    out += place(egShelf(0, (X1 - X0) / K3, 0, sub(r)), 0, 0, X0, y);
    for (const bx of [8, 128, 352, 472]) out += solid(poly([pt(bx, y + 4.7), pt(bx + 3.4, y + 4.7), pt(bx + 3.4, y + 15), pt(bx - 7, y + 4.7)], true), PRINT);
  }
  const books = (list: readonly (readonly [number, number, number, number?])[], x: number, y: number, bands: number) =>
    place(list.map(([bx, w, h, lean]) => egBook(bx, 0, w, h, sub(r), bands, lean ?? 0)).join(''), 0, 0, x, y);
  const lying = (x: number, y: number) => place(`<path d="${poly([pt(0, 0), pt(28, 0), pt(28, -15), pt(0, -15)], true)}" fill="${MARK}"/>` + book(0, 0, 24, 5, sub(r)) + book(2, -5, 20, 4.6, sub(r)) + book(-1, -9.6, 23, 4.4, sub(r)), 0, 0, x, y);
  const sJar = `<path d="M52 52q-5 0 -5 3.4q0 3 4.4 3.6q4.4 0.8 4 3.8q-0.4 3.4 -5.4 3" fill="none" stroke="${PRINT}" stroke-width="1.6"/>`;
  const oJar = (cx: number) => `<circle cx="${cx}" cy="125" r="3" fill="none" stroke="${PRINT}" stroke-width="0.6"/>`;

  // The top shelf: books, the jar with an S in it, crystals, the cabinet with an eye, more books.
  out += books([[0, 6, 30], [6.5, 5, 26], [12, 7, 32], [19.5, 5.5, 24], [25.5, 6, 29]], 18, S1, 2);
  out += place(egJar(42, 70, 16, 24, sJar, sub(r)), 42, 70, 56, S1);
  out += place(egCrystals(), 62, 70, 82, S1);
  out += lying(108, S1);
  out += books([[0, 6, 20], [6.5, 5, 17], [12, 6.5, 21], [19, 5, 15, -4]], 210, S1, 2);
  out += `<g id="cabinet">${place(egCabinet(sub(r)), 86, 70, 254, S1)}</g>`;
  out += books([[0, 5, 16], [5.5, 6, 18]], 290, S1, 2);
  out += books([[0, 6, 30], [6.5, 5, 26], [12, 6.5, 31], [19, 5, 22, -5]], 352, S1, 2);
  out += place(egJar(130, 132, 12, 18, oJar(136), sub(r)), 130, 132, 390, S1);
  out += books([[0, 6, 28], [6.5, 5, 32], [12, 7, 27], [19.5, 5.5, 30], [25.5, 6, 25]], 418, S1, 2);
  // The second shelf: books, the skull, a jar, a note pinned under it, books.
  out += books([[0, 7, 30], [7.5, 5, 26], [13, 6, 32], [19.5, 7, 28]], 16, S2, 3);
  out += place(egSkull(sub(r)), 98, 132, 66, S2);
  out += place(egJar(130, 132, 12, 18, oJar(136), sub(r)), 130, 132, 86, S2);
  out += place(`<g transform="rotate(-6 92 140)">${ruled(84, 135, 14, 12, { fill: LEAF, width: 0.4 })}${lines('M86 139h10M86 141.6h10M86 144.2h6', 0.3, PRINT)}<circle cx="91" cy="136.6" r="0.9" fill="${PRINT}"/></g>`, 84, 135, 150, S2 + 5);
  out += books([[0, 6, 24], [6.5, 5, 28], [12, 7, 22]], 118, S2, 3);
  out += books([[0, 6, 24], [6.5, 5, 21], [12, 6, 25]], 196, S2, 3);
  out += lying(250, S2);
  out += books([[0, 7, 26], [7.5, 5, 30], [13, 6, 24], [19.5, 7, 28]], 334, S2, 3);
  out += place(egJar(42, 70, 16, 24, sJar, sub(r)), 42, 70, 372, S2);
  out += lying(398, S2);
  out += books([[0, 6, 30], [6.5, 6, 26], [13, 5, 31]], 440, S2, 3);
  // The crocodile, slung from the ceiling over everything.
  out += `<g id="croc">${place(egCrocodile(sub(r), -6), 16, 26, 135, 20, 1.3)}</g>`;
  // The lamps, each on its chain from the ceiling; their flames are lit from render().
  const lamps = LAMPS.map((l, i) => `<g class="lamp" id="lamp${i}">${place(egLamp(pt(0, 0), sub(r), -(l.y + 8) / K3), 0, 0, l.x, l.y)}</g>`);
  return { back: out, lamps };
}

/** The counter: its top, its front in level lines like wood, two sunk panels and the plate in the middle. */
function counter(): string {
  const r = rand(hash('film-counter'));
  const P = PLATE;
  const px0 = P.x - P.w / 2;
  const py0 = P.y - P.h / 2;
  const top = COUNTER - 6;
  const panels = [[24, 190, 86, 52], [370, 190, 86, 52]] as const;
  const inPanel = (x: number, y: number) => panels.some(([x0, y0, w, h]) => x > x0 && x < x0 + w && y > y0 && y < y0 + h);
  const inPlate = (x: number, y: number) => x > px0 - 1 && x < px0 + P.w + 3.5 && y > py0 - 1 && y < py0 + P.h + 3.5;
  let out = `<rect x="${X0}" y="${top}" width="${X1 - X0}" height="${Y1 - top}" fill="${MARK}"/>`;
  // The front: boards running across, darkening toward the floor.
  out += toneRows(rowsBetween(COUNTER + 1, Y1, 1.05 * CUT, 1.45 * CUT, sub(r)), X0, X1, (x, y) => (inPlate(x, y) ? 0 : inPanel(x, y) ? 0.36 + 0.2 * smooth(COUNTER, Y1, y) : 0.56 + 0.26 * smooth(COUNTER, Y1, y)), { r: sub(r), step: 0.8, wave: 0.3 });
  // Two panels sunk into it, in shadow along their top and left, where the light from above cannot reach.
  for (const [x0, y0, w, h] of panels) {
    out += ruled(x0, y0, w, h, { width: 0.6 });
    out += solid(pen([pt(x0 + w, y0 + 0.6), pt(x0 + 0.6, y0 + 0.6), pt(x0 + 0.6, y0 + h)], 1.6, { profile: EVEN, straight: true, min: 0.8, r }), PRINT);
    out += lines(`M${x0 + 3} ${y0 + h - 3}H${x0 + w - 3}V${y0 + 3}`, 0.4, MARK);
  }
  // The top, lit from above: a narrow board seen from over it, its front edge a heavy rule.
  out += toneRows(rowsBetween(top + 0.8, COUNTER - 0.6, 0.95 * CUT, 1.2 * CUT), X0, X1, () => 0.2, { r: sub(r), step: 0.8, wave: 0.2 });
  out += lines(`M${X0} ${top}H${X1}`, 0.5, PRINT);
  out += solid(pen([pt(X0, COUNTER), pt(X1, COUNTER)], 1.7, { profile: EVEN, straight: true, r }), PRINT);
  out += lines(`M${X0} ${COUNTER + 1.8}H${X1}`, 0.5, MARK);
  for (const x of [12, 132, 348, 468]) out += `<circle cx="${x}" cy="184" r="1.5" fill="${MARK}" stroke="${PRINT}" stroke-width="0.5"/><circle cx="${x - 0.4}" cy="183.6" r="0.4" fill="${PRINT}"/>`;
  // The plate, screwed to the front and standing off it: ruled twice, its face cut in fine level lines.
  out += hatchShadow(px0, py0, P.w, P.h, r, 2.4);
  out += ruled(px0, py0, P.w, P.h, { double: true, fill: MARK, width: 1.1, inset: 2.2 });
  out += toneLines([px0 + 4, py0 + 4, P.w - 8, P.h - 8], 0, 0.95 * CUT, (_x, y) => 0.1 + 0.08 * smooth(py0, py0 + P.h, y), { r: sub(r), wave: 0.05 });
  for (const [kx, ky] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    const cx = P.x + kx * (P.w / 2 - 5.2);
    const cy = P.y + ky * (P.h / 2 - 5.2);
    out += `<circle cx="${n2(cx)}" cy="${n2(cy)}" r="1.6" fill="${MARK}" stroke="${PRINT}" stroke-width="0.5"/>` + lines(`M${n2(cx - 1.1)} ${n2(cy - 0.5)}L${n2(cx + 1.1)} ${n2(cy + 0.5)}`, 0.4, PRINT);
  }
  return out;
}

// ───────── the wares ─────────
/**
 * The wares, in the order of beats.ts's WARES, which says when each flies and where it hangs on the
 * painted stage; carried onto the plate, each hangs at the same place. `nudge` moves a relic a little
 * off its place, in plate units, where a shelf of plate III would otherwise run through it.
 */
type Ware = { tint?: Tint; relic?: string; size: number; nudge?: readonly [number, number] };
// The game fetches the relics' drawings after it opens; the film lays them in before its wares are drawn.
layInRelicBook(relicDrawings);
const WARES: Ware[] = [
  { tint: 'gold', size: 15 },
  { tint: 'red', size: 10.5 },
  { tint: 'blue', size: 10.5 },
  { tint: 'green', size: 10 },
  { relic: 'the-ninth-bell', size: 38.4, nudge: [0, 16] },
  { relic: 'hourglass', size: 35.4 },
  { relic: 'twin-crown', size: 35.4 },
];

function wareArt(w: Ware, i: number): string {
  if (w.tint) return stoneFace(0, 0, w.size, w.tint, seeded('film-ware', i), { shadow: false });
  const svg = relicMedallion(w.relic as Parameters<typeof relicMedallion>[0]);
  return svg.replace('<svg', `<svg x="${-w.size / 2}" y="${-w.size / 2}" width="${w.size}" height="${w.size}"`);
}

// ───────── the slip ─────────
const SLIP = { x: 396, y: 47, w: 120, h: 30, rot: -2.5 };
const SLIP_FONT = 9.6;
const SAYS = ['Come closer.', 'I’ve something to show you.'];

function measure(text: string, font: string, size: number, spacing = 0): SVGTextElement {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.innerHTML = `<text x="0" y="0" font-family="${font}" font-size="${size}" letter-spacing="${spacing}">${text}</text>`;
  document.body.appendChild(svg);
  return svg.firstChild as SVGTextElement;
}

function slip(): string {
  const r = rand(hash('film-slip'));
  const { w, h } = SLIP;
  return hatchShadow(-w / 2, -h / 2, w, h, r, 1.6)
    + ruled(-w / 2, -h / 2, w, h, { fill: LEAF, width: 0.55 })
    + `<g font-family="Caveat" font-size="${SLIP_FONT}" fill="${PRINT}">
      <clipPath id="ink0"><rect id="ink0r" x="${-w / 2}" y="${-h / 2}" width="0" height="${h / 2 + 1}"/></clipPath>
      <clipPath id="ink1"><rect id="ink1r" x="${-w / 2}" y="1" width="0" height="${h / 2}"/></clipPath>
      <text x="${-w / 2 + 7}" y="-2.4" clip-path="url(#ink0)">${SAYS[0]}</text>
      <text x="${-w / 2 + 7}" y="9.6" clip-path="url(#ink1)">${SAYS[1]}</text>
    </g>`
    + `<circle cx="0" cy="${-h / 2 + 2.4}" r="1.15" fill="${PRINT}"/><circle cx="-0.35" cy="${-h / 2 + 2.05}" r="0.35" fill="${LEAF}"/>`;
}

// ───────── light ─────────
/** A four-point glint, the way an engraver marks light caught on metal. */
const glintPath = (s: number) => {
  const k = s * 0.16;
  return `M0 ${n2(-s)}L${n2(k)} ${n2(-k)}L${n2(s)} 0L${n2(k)} ${n2(k)}L0 ${n2(s)}L${n2(-k)} ${n2(k)}L${n2(-s)} 0L${n2(-k)} ${n2(-k)}Z`;
};

/** How far the light floods the plate on beats.ts's flashes, lifting its lines for a frame or two. */
const flood = (t: number) => [1, 0.5, 0.4][flash(t)] ?? 0;

/** The lamps' reach at time t: the radius each lights, in plate units. */
const reach = (t: number) => FLAMES.map((_, i) => 165 * lampLight(t, i));

/** The paper the beams may open: the room above his counter, never the counter or its plate in front of him. */
const BEAMS_BELOW = COUNTER - 6;

/** Beams of bare paper turning behind him from the reveal on, in ticks: how much they thin the lines at (x, y). */
function beams(t: number, dy: number): ((x: number, y: number) => number) | null {
  if (t < REVEAL) return null;
  const on = raysOut(t);
  const strength = on * (0.34 + 0.4 * clamp(flare(t)));
  const c = pt(HEAD.x, HEAD.y - 6 + dy);
  const turn = (raysTurn(t) * Math.PI) / 180;
  const length = 390 * (0.2 + 0.8 * on);
  const n = 28;
  const step = (Math.PI * 2) / n;
  const half = (Math.PI / n) * 0.42;
  return (x, y) => {
    if (y >= BEAMS_BELOW) return 0;
    const dx = x - c.x;
    const dyy = y - c.y;
    const d = Math.hypot(dx, dyy);
    if (d > length || d < 6) return 0;
    const a = Math.atan2(dyy, dx) - turn;
    const k = Math.round(a / step);
    const off = Math.abs(a - k * step);
    if (off > half) return 0;
    return strength * (((k % 2) + 2) % 2 ? 0.55 : 1) * (1 - smooth(half * 0.55, half, off)) * smooth(6, 30, d);
  };
}

/**
 * Round his figure while it is still the dark's (before the light breaks), the cuts stop short of him:
 * the lines thin as they come near and end a little way off, so he stands clear of the dark the way an
 * engraver leaves a figure clear of its ground. `near` is his distance at (x, y), in plate units.
 */
const CLEAR = [0.7, 7] as const;
const clearing = (near: ((x: number, y: number) => number) | null) => (x: number, y: number) =>
  (near && y < BEAMS_BELOW ? smooth(CLEAR[0], CLEAR[1], near(x, y)) : 1);

/** How dark the room is at (x, y): 1 is the plate as inked, 0 bare. Every lamp opens it round itself. */
function darkness(t: number, dy: number, near: ((x: number, y: number) => number) | null): (x: number, y: number) => number {
  const R = reach(t);
  const lift = flood(t);
  const ray = beams(t, dy);
  const clear = clearing(near);
  // From the reveal on the room is printed: the dark draws back into the corners.
  const cap = t < REVEAL ? 1 : lerp(1, 0.46, outCubic(seg(t, REVEAL, REVEAL + 0.4)));
  return (x, y) => {
    let d = 1;
    for (let i = 0; i < FLAMES.length; i++) {
      if (R[i] < 1) continue;
      const dist = Math.hypot(x - FLAMES[i].x, (y - FLAMES[i].y) * 1.1);
      d = Math.min(d, smooth(0.3 * R[i], 1.05 * R[i], dist));
    }
    return d * cap * (1 - lift) * (1 - (ray ? ray(x, y) : 0)) * clear(x, y);
  };
}

/** How far the press's roller has come across the plate on its kth pass (the two cuts of the dark, then the room): the impression is up to here. */
const pressed = (t: number, k: number) => X0 + (X1 - X0 + 1) * outCubic(seg(t, k * 0.08, k * 0.08 + 0.26));

/**
 * The wall's lines at time t: its own tone, opened into bare paper round each flame that burns. Where
 * the dark lies, the dark's cuts take the place of the wall's, so the two never pile into a screen of dots.
 */
function wall(t: number, dy: number, near: ((x: number, y: number) => number) | null): string {
  const fl = flare(t);
  const lit = FLAMES.map((_, i) => torchLevel(t, i) * (1 + 0.08 * flick(i + 5, t, 10)));
  const glow = 24 * (1 + 0.5 * fl);
  const lift = flood(t);
  const ray = beams(t, dy);
  const clear = clearing(near);
  const front = pressed(t, 2);
  const D = darkness(t, dy, near);
  const tone = (x: number, y: number) => {
    if (x >= front) return 0;
    let open = 0;
    for (let i = 0; i < FLAMES.length; i++) if (lit[i] > 0) open = Math.max(open, lit[i] * (1 - smooth(5, glow, Math.hypot(x - FLAMES[i].x, (y - FLAMES[i].y) * 0.8))));
    return wallTone(x, y) * (1 - open) * (1 - lift) * (1 - (ray ? ray(x, y) : 0)) * clear(x, y) * (1 - D(x, y));
  };
  return toneLines([X0, Y0, X1 - X0, COUNTER - Y0], 90, 1.4 * CUT, tone, { r: rand(hash('film-wall')), wave: 0.16 });
}

/**
 * The dark itself: two cuts of crosshatch, slanting and slanting across, the second coming in as the
 * tone deepens. Even the deepest dark is open crosshatch: no cut swells past `DEEP` of its full
 * weight, so its lines never close up into flat ink, and the paper between them stays open.
 */
const DEEP = 0.75;
function dark(t: number, dy: number, near: ((x: number, y: number) => number) | null): string {
  const D = darkness(t, dy, near);
  const box = [X0, Y0, X1 - X0, Y1 - Y0] as const;
  const cuts = [
    { angle: 45, tone: (d: number) => d / 0.55 },
    { angle: 135, tone: (d: number) => (d - 0.38) / 0.62 },
  ];
  return cuts.map((c, k) => {
    const front = pressed(t, k);
    if (front <= X0) return '';
    return toneLines(box, c.angle, 1.25 * CUT, (x, y) => (x < front ? DEEP * clamp(c.tone(D(x, y))) : 0), { r: rand(hash(`film-dark-${k + 1}`)), wave: 0.1 });
  }).join('');
}

/**
 * How far each point of the plate is from his figure, for the clearing round him: his figure is laid
 * on a fine grid of the plate as it stands this frame (hat, head and all), and the distance out from it
 * is measured across the grid. Only what stands above the counter counts.
 */
const GRID = { x: 120, y: -10, w: 240, h: COUNTER - 6 + 10, k: 2 } as const;
const gridCanvas = document.createElement('canvas');
function nearFigure(): (x: number, y: number) => number {
  const { x: gx, y: gy, w, h, k } = GRID;
  const cw = w * k;
  const ch = h * k;
  gridCanvas.width = cw;
  gridCanvas.height = ch;
  const ctx = gridCanvas.getContext('2d', { willReadFrequently: true })!;
  ctx.clearRect(0, 0, cw, ch);
  const cam = ($('cam') as unknown as SVGGraphicsElement).getCTM()!.inverse();
  ctx.fillStyle = '#000';
  ctx.strokeStyle = '#000';
  ctx.lineJoin = 'round';
  document.querySelectorAll<SVGGraphicsElement>('#seal path, #seal circle, #seal ellipse, #seal rect').forEach((el) => {
    if (el.closest('clipPath, defs, .arm-point')) return;
    const m = cam.multiply(el.getCTM()!);
    ctx.setTransform(m.a * k, m.b * k, m.c * k, m.d * k, (m.e - gx) * k, (m.f - gy) * k);
    let path: Path2D;
    if (el instanceof SVGPathElement) path = new Path2D(el.getAttribute('d') ?? '');
    else {
      path = new Path2D();
      const n = (a: string) => Number(el.getAttribute(a) ?? 0);
      if (el instanceof SVGCircleElement) path.arc(n('cx'), n('cy'), n('r'), 0, Math.PI * 2);
      else if (el instanceof SVGEllipseElement) path.ellipse(n('cx'), n('cy'), n('rx'), n('ry'), 0, 0, Math.PI * 2);
      else path.rect(n('x'), n('y'), n('width'), n('height'));
    }
    if (el.getAttribute('fill') !== 'none') ctx.fill(path);
    ctx.lineWidth = parseFloat(getComputedStyle(el).strokeWidth) || 0;
    if (ctx.lineWidth > 0) ctx.stroke(path);
  });
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const px = ctx.getImageData(0, 0, cw, ch).data;
  // A two-pass chamfer distance, in grid cells: 0 on the figure, growing outward.
  const far = 1e6;
  const d = new Float32Array(cw * ch);
  for (let i = 0; i < cw * ch; i++) d[i] = px[i * 4 + 3] > 96 ? 0 : far;
  const a = 1;
  const b = Math.SQRT2;
  for (let y = 0; y < ch; y++) {
    for (let x = 0; x < cw; x++) {
      const i = y * cw + x;
      if (d[i] === 0) continue;
      let v = d[i];
      if (x > 0) v = Math.min(v, d[i - 1] + a);
      if (y > 0) {
        v = Math.min(v, d[i - cw] + a);
        if (x > 0) v = Math.min(v, d[i - cw - 1] + b);
        if (x < cw - 1) v = Math.min(v, d[i - cw + 1] + b);
      }
      d[i] = v;
    }
  }
  for (let y = ch - 1; y >= 0; y--) {
    for (let x = cw - 1; x >= 0; x--) {
      const i = y * cw + x;
      let v = d[i];
      if (x < cw - 1) v = Math.min(v, d[i + 1] + a);
      if (y < ch - 1) {
        v = Math.min(v, d[i + cw] + a);
        if (x < cw - 1) v = Math.min(v, d[i + cw + 1] + b);
        if (x > 0) v = Math.min(v, d[i + cw - 1] + b);
      }
      d[i] = v;
    }
  }
  return (x, y) => {
    const cx = Math.floor((x - gx) * k);
    const cy = Math.floor((y - gy) * k);
    if (cx < 0 || cy < 0 || cx >= cw || cy >= ch) return far;
    return d[cy * cw + cx] / k;
  };
}

// ───────── the stage ─────────
/**
 * His figure, four times: as engraved; as a hairline of paper round him; in solid ink, its outlines
 * a little heavier, so that no seam between his parts shows the paper through; and in solid ink.
 */
function keeperCopies(): { lit: string; rim: string; seal: string; sil: string } {
  const art = inner(egKeeper());
  const ids = [...art.matchAll(/id="([^"]+)"/g)].map((m) => m[1]);
  const copy = (tag: string) => ids.reduce((s, id) => s.split(`id="${id}"`).join(`id="${tag}${id}"`).split(`url(#${id})`).join(`url(#${tag}${id})`), art);
  return { lit: copy('lit-'), rim: copy('rim-'), seal: copy('seal-'), sil: copy('sil-') };
}

function build(): void {
  SLIP.w = Math.ceil(Math.max(...SAYS.map((s) => measure(s, 'Caveat', SLIP_FONT).getComputedTextLength())) + 14);
  SLIP.x = BR - 8 - SLIP.w / 2;
  document.body.innerHTML = '';
  // The title is set as the study's is: IM Fell small capitals, each letter its own, fitted to the plate.
  const probe = measure(TITLE, FONT.fellSc, 30, 1.6);
  const width = probe.getComputedTextLength();
  const size = (30 * (PLATE.w - 30)) / width;
  const k = size / 30;
  const letters = [...TITLE].map((ch, i) => {
    const x0 = probe.getStartPositionOfChar(i).x * k;
    const box = probe.getExtentOfChar(i);
    return { ch, x: PLATE.x - (PLATE.w - 30) / 2 + x0, w: box.width * k };
  });
  document.body.innerHTML = '';

  const { under, over } = leaf();
  const { back, lamps } = room();
  const keeper = keeperCopies();
  const baseline = PLATE.y + size * 0.27;
  document.body.innerHTML = `<svg id="stage" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" color="${PRINT}">
  <defs>
    <clipPath id="picture"><rect x="${B.x}" y="${B.y}" width="${B.w}" height="${B.h}"/></clipPath>
    <clipPath id="aboveCounter" clipPathUnits="userSpaceOnUse"><rect x="${X0}" y="${Y0 - 40}" width="${X1 - X0}" height="${COUNTER - 6 - Y0 + 40}"/></clipPath>
    <pattern id="cross" patternUnits="userSpaceOnUse" width="1.2" height="1.2" patternTransform="rotate(45)"><path d="M-0.1 0.6H1.3M0.6 -0.1V1.3" stroke="${PRINT}" stroke-width="0.52"/></pattern>
    <pattern id="single" patternUnits="userSpaceOnUse" width="1.2" height="1.2" patternTransform="rotate(45)"><path d="M-0.1 0.6H1.3" stroke="${PRINT}" stroke-width="0.4"/></pattern>
  </defs>
  ${under}
  <g clip-path="url(#picture)">
    <g id="cam">
      <g id="wall"></g>
      <g id="room">${back}</g>
      <g id="beams"></g>
      ${lamps.join('')}
      <g id="rig"><g id="lit">${keeper.lit}</g></g>
      <g id="counter">${counter()}</g>
      <g id="wares">${WARES.map((w, i) => `<g class="ware" id="ware${i}" opacity="0">${wareArt(w, i)}</g>`).join('')}</g>
      <rect id="blank" x="${X0}" y="${Y0}" width="${X1 - X0}" height="${Y1 - Y0}" fill="${MARK}"/>
      <g id="dark"></g>
      <g clip-path="url(#aboveCounter)"><g id="rigTop"><g id="rim">${keeper.rim}</g><g id="seal">${keeper.seal}</g><g id="sil">${keeper.sil}</g></g></g>
      <g id="glints"></g>
      <g id="sparks"></g>
      <g id="title">${letters.map((l, i) => `<g class="letter" id="letter${i}" data-cx="${n2(l.x + l.w / 2)}" data-base="${n2(baseline)}" data-w="${n2(l.w)}">${txt(l.x, baseline, l.ch, { font: FONT.fellSc, size, knock: 1.6 })}</g>`).join('')}</g>
      <g id="strikes"></g>
    </g>
  </g>
  ${over}
  <g id="slipWrap" opacity="0"><g id="slip">${slip()}</g></g>
  <rect id="fade" x="0" y="0" width="${W}" height="${H}" fill="${LEAF}" opacity="0"/>
</svg>`;

  // Lids are moved by attribute, so their inline transform-origins are read and cleared.
  document.querySelectorAll<SVGGElement>('#stage .lid').forEach((el) => {
    const m = /transform-origin:\s*([-\d.]+)px\s+([-\d.]+)px/.exec(el.getAttribute('style') ?? '');
    if (m) { el.dataset.ox = m[1]; el.dataset.oy = m[2]; }
    el.removeAttribute('style');
  });
  // His other mouths, and the lines of a very long life, are for the Workshop's moods, not tonight.
  document.querySelectorAll('#stage .m-smirk, #stage .m-flat, #stage .m-o, #stage .ancient').forEach((el) => el.remove());
  // The cabinet's eye, which follows where he looks.
  const cab = $('cabinet');
  const iris = [...cab.querySelectorAll('circle')].filter((c) => ['2.2', '0.6'].includes(c.getAttribute('r') ?? ''));
  const pupil = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  pupil.id = 'cabinetEye';
  iris[0].parentNode!.insertBefore(pupil, iris[0]);
  iris.forEach((c) => pupil.appendChild(c));
}

/**
 * The relics are printed by the edition's own press, once each hangs at its full size. Each is then
 * laid on a ground of its own shape in bare paper, a little wider than it is, so it stands in front of
 * the shelves and their books rather than among them, and its glass is not ruled through by the wall.
 */
function printRelics(): void {
  render(ERUPT + 1.6);
  document.querySelectorAll<SVGSVGElement>('#wares svg').forEach((svg) => {
    engraveSvg(svg);
    const ground = svg.cloneNode(true) as SVGSVGElement;
    // Its own definitions stay with the relic; the ground's clips still find them there.
    ground.querySelectorAll('defs, pattern, clipPath, mask, title').forEach((el) => el.remove());
    [ground, ...ground.querySelectorAll('*')].forEach((el) => el.removeAttribute('id'));
    ground.classList.add('relic-ground');
    svg.parentNode!.insertBefore(ground, svg);
  });
}

// ───────── per frame ─────────
/**
 * The painted film's camera, carried onto the plate. Plate III's hat is far taller than the painted
 * one, so the camera goes in less deep at its deepest (the zoom eases off above about 1.4), and it
 * never looks so low that the crown of his hat leaves the picture: his whole hat and his chin stay in
 * it, as they do in the painted film. Once it has come to rest after the whip it stays still: the
 * painted film's slow drift would set every fine line of the plate crawling.
 */
const DEPTH = 0.93;
/** The top of his hat's crown when he stands in his place, and the air the camera leaves over it. */
const CROWN = 31;
const AIR = 3;
/** The lesser of a and b, rounded off over about k, so the camera never turns a corner. */
const softMin = (a: number, b: number, k: number) => Math.min(a, b) - k * Math.log1p(Math.exp(-Math.abs(a - b) / k));
function camera(t: number): { s: number; fx: number; fy: number } {
  const c = cameraPath(t);
  const s = t >= SETTLED ? 1 : 1 + DEPTH * Math.tanh((c.s - 1) / DEPTH);
  const hw = B.w / 2 / s;
  const hh = B.h / 2 / s;
  let fx = B.x + B.w / 2 + (c.fx - 800) * PX;
  let fy = softMin(B.y + B.h / 2 + (c.fy - 450) * PX, CROWN + riseY(t, HIDDEN, PEEK, 0.6) - AIR + hh, 2);
  fx = clamp(fx, B.x + hw, BR - hw);
  fy = clamp(fy, B.y + hh, BB - hh);
  return { s, fx, fy };
}

function rigTransform(t: number): string {
  const dy = riseY(t, HIDDEN, PEEK, 0.6);
  return `translate(${n2(KX)} ${n2(KY + dy)}) scale(${n2(KS)}) rotate(${rock(t).toFixed(2)} ${FEET.x} ${FEET.y})`;
}

type Spark = { x: number; y: number; s: number; kind: 'star' | 'gilt' | 'dot' };

/** Where the bursts are thrown from, in the order of beats.ts's BURSTS: each lamp, both again a little higher, the counter. */
const BURST_FROM = [[FLAMES[0].x, FLAMES[0].y], [FLAMES[1].x, FLAMES[1].y], [FLAMES[0].x, FLAMES[0].y - 3], [FLAMES[1].x, FLAMES[1].y - 3], [240, COUNTER]] as const;
/** Where each lamp sheds its sparks from, over its flame. */
const EMBERS_FROM = FLAMES.map((f) => [f.x, f.y - 8] as const);

function sparks(t: number): Spark[] {
  const out: Spark[] = [];
  // The first spark, drifting up to the left lamp from where the painted film's starts.
  for (const { e, sway: wave, n } of driftMotes(t)) {
    out.push({ x: lerp(DRIFT.x * PX, FLAMES[0].x, e) + DRIFT.sway * PX * wave, y: lerp(DRIFT.y * PX, FLAMES[0].y, e), s: 2.2 - n * 0.36, kind: n ? 'star' : 'gilt' });
  }
  // Each lamp sheds sparks once it is lit: fewer than the painted film's, as each is a larger mark.
  for (const m of emberMotes(t, EMBERS_FROM, 0.17, PX)) {
    if (m.o <= 0) continue;
    out.push({ x: m.x, y: m.y, s: (0.5 + h1(m.seed + 4) * 0.5) * (0.5 + 0.5 * m.o), kind: h1(m.seed + 5) > 0.55 ? 'dot' : 'star' });
  }
  // Bursts: each lamp catching, the reveal, the wares.
  for (const m of burstMotes(t, BURST_FROM, PX)) {
    if (m.o <= 0) continue;
    out.push({ x: m.x, y: m.y, s: (0.7 + h1(m.seed + 3) * 0.9) * (0.45 + 0.55 * m.o), kind: h1(m.seed + 4) > 0.6 ? 'dot' : h1(m.seed + 6) > 0.7 ? 'gilt' : 'star' });
  }
  return out;
}

/** A spark as an engraver cuts one: a star of bare paper ruled round in ink, a gilt one touched with gold, or a dot. */
function sparkMarkup(p: Spark): string {
  if (p.kind === 'dot') return `<path d="M${n2(p.x)} ${n2(p.y)}h0.01" stroke="${PRINT}" stroke-width="${n2(p.s * 0.9)}" stroke-linecap="round"/>`;
  const star = `<path d="${glintPath(p.s * 1.5)}" transform="translate(${n2(p.x)} ${n2(p.y)})" fill="${LEAF}" stroke="${PRINT}" stroke-width="${n2(Math.min(0.3, p.s * 0.14))}"/>`;
  return p.kind === 'gilt' ? star + `<circle cx="${n2(p.x)}" cy="${n2(p.y)}" r="${n2(p.s * 0.32)}" fill="${PIGMENT.gilt}" opacity="0.6"/>` : star;
}

function render(t: number): void {
  const dy = riseY(t, HIDDEN, PEEK, 0.6);

  // The camera, and its shake on the beats.
  const cam = camera(t);
  const [sx, sy] = shake(t);
  $('cam').setAttribute('transform', `translate(${n2(B.x + B.w / 2 + sx * PX)} ${n2(B.y + B.h / 2 + sy * PX)}) scale(${cam.s.toFixed(4)}) translate(${n2(-cam.fx)} ${n2(-cam.fy)})`);

  // The lamps: their flames catch with an overshoot, then flicker in steps.
  document.querySelectorAll('#cam .lamp').forEach((lamp, i) => {
    const [fx, fy] = flame(t, i);
    lamp.querySelector('.eg-flame')!.setAttribute('transform', `scale(${fx.toFixed(3)} ${fy.toFixed(3)})`);
  });

  // The room's small lives: the crocodile turns a little on its cords, the cabinet's eye watches him.
  $('croc').setAttribute('transform', `rotate(${(0.5 * sway(t)).toFixed(2)} 240 ${Y0})`);
  const [gx, gy] = gaze(t);
  $('cabinetEye').setAttribute('transform', `translate(${(gx * 1.4).toFixed(2)} ${(gy * 0.8).toFixed(2)})`);

  // The Shopkeeper: in ink in the dark until the reveal, then his ink opens into crosshatch and then into his engraving.
  const rt = rigTransform(t);
  $('rig').setAttribute('transform', rt);
  $('rigTop').setAttribute('transform', rt);
  const step = silStep(t);
  const inDark = t >= RISE[0] && step > 0;
  $('lit').setAttribute('display', step === 1 ? 'none' : 'inline');
  $('rim').setAttribute('display', inDark && step === 1 ? 'inline' : 'none');
  $('seal').setAttribute('display', inDark && step === 1 ? 'inline' : 'none');
  const sil = $('sil');
  sil.setAttribute('display', inDark ? 'inline' : 'none');
  sil.setAttribute('class', step === 1 ? '' : step > 0.5 ? 'cross' : 'single');

  document.querySelectorAll<SVGGElement>('#stage .eye').forEach((eye) => {
    const reachIn = Number(eye.dataset.reach ?? 4.5);
    eye.querySelector('.pupil')!.setAttribute('transform', `translate(${(gx * reachIn).toFixed(2)} ${(gy * reachIn).toFixed(2)})`);
    const l = eye.querySelector<SVGGElement>('.lid')!;
    const ox = Number(l.dataset.ox);
    const oy = Number(l.dataset.oy);
    const ls = lidOf(t, eye.classList.contains('left'));
    l.setAttribute('transform', `translate(${ox} ${oy}) scale(1 ${ls}) translate(${-ox} ${-oy})`);
  });

  // Brows: up in delight at the reveal, arched at the grin.
  const bl = brow(t, true);
  const br = brow(t, false);
  document.querySelectorAll('#stage .brow.left').forEach((b) => b.setAttribute('transform', `translate(0 ${bl.dy.toFixed(2)}) rotate(${bl.deg.toFixed(2)} ${BROWS[0].x} ${BROWS[0].y})`));
  document.querySelectorAll('#stage .brow.right').forEach((b) => b.setAttribute('transform', `translate(0 ${br.dy.toFixed(2)}) rotate(${br.deg.toFixed(2)} ${BROWS[1].x} ${BROWS[1].y})`));

  // The grin widens.
  const wide = grin(t);
  document.querySelectorAll('#stage .mouth').forEach((m) => m.setAttribute('transform', `translate(${MOUTH.x} ${MOUTH.y}) scale(${wide.toFixed(3)}) translate(${-MOUTH.x} ${-MOUTH.y})`));

  // The hat: stretched by the leap, tipping in ticks, hopping at the wares and the title.
  const hat = `translate(${HAT_HINGE.x} ${HAT_HINGE.y}) scale(1 ${hatStretch(t).toFixed(3)}) rotate(${hatTilt(t)}) translate(${-HAT_HINGE.x} ${-HAT_HINGE.y})`;
  document.querySelectorAll('#stage .hat').forEach((h) => h.setAttribute('transform', hat));

  // The head bobs in ticks, and tilts as he speaks.
  const tilt = `rotate(${headTilt(t).toFixed(2)} ${NECK.x} ${NECK.y})`;
  document.querySelectorAll('#stage .trader-head').forEach((h) => h.setAttribute('transform', tilt));

  // The impression comes up under the roller: the dark in two passes, the room under a third. While
  // he is still the dark's, its cuts stop short of him, wherever his figure stands this frame.
  const near = inDark && step === 1 ? nearFigure() : null;
  const front = pressed(t, 2);
  $('blank').setAttribute('x', n2(front));
  $('blank').setAttribute('display', front < X1 ? 'inline' : 'none');
  $('wall').innerHTML = front <= X0 ? '' : wall(t, dy, near);
  $('dark').innerHTML = dark(t, dy, near);

  // Glints: on the monocle and the odd tooth, in his own measure.
  const glints: string[] = [];
  for (const g of GLINTS) {
    const on = glintAt(t, g);
    if (!on) continue;
    const at = g.on === 'tooth' ? ODD_TOOTH : MONOCLE;
    glints.push(`<g transform="translate(${at.x} ${at.y}) rotate(${on.deg.toFixed(1)})"><path d="${glintPath(on.s)}" fill="${LEAF}" stroke="${PRINT}" stroke-width="1.4"/><path d="${glintPath(on.s * 0.45)}" fill="${PIGMENT.gilt}" opacity="0.6" transform="rotate(45)"/></g>`);
  }
  $('glints').setAttribute('transform', `${rt} ${tilt}`);
  $('glints').innerHTML = glints.join('');

  // The wares burst from the counter and hang about him, on the painted film's paths carried onto the plate.
  WARES.forEach((w, i) => {
    const g = $(`ware${i}`);
    const at = wareAt(t, i, COUNTER / PX);
    if (!at) { g.setAttribute('opacity', '0'); return; }
    const [nx, ny] = w.nudge ?? [0, 0];
    g.setAttribute('opacity', '1');
    g.setAttribute('transform', `translate(${(at.x * PX + nx * at.e).toFixed(2)} ${(at.y * PX + ny * at.e).toFixed(2)}) rotate(${at.rot.toFixed(1)}) scale(${at.s.toFixed(3)})`);
  });

  // Sparks.
  $('sparks').innerHTML = sparks(t).map(sparkMarkup).join('');

  // The title, struck letter by letter into the plate: the punch comes down, then the letter is in the metal.
  const strikes: string[] = [];
  document.querySelectorAll<SVGGElement>('#title .letter').forEach((g, i) => {
    const l = letterAt(t, i, 14 * PX);
    if (!l) { g.setAttribute('display', 'none'); return; }
    const cx = Number(g.dataset.cx);
    const base = Number(g.dataset.base);
    const cy = base - PLATE.h * 0.18;
    g.setAttribute('display', 'inline');
    g.setAttribute('transform', `translate(${cx} ${n2(cy + l.dy)}) scale(${l.scale.toFixed(3)}) translate(${-cx} ${-cy})`);
    // Coming down it is only the punch's outline; once it lands it is cut.
    const text = g.querySelector('text')!;
    if (!l.landed) { text.setAttribute('fill', 'none'); text.setAttribute('stroke', PRINT); text.setAttribute('stroke-width', '0.3'); }
    else { text.setAttribute('fill', PRINT); text.setAttribute('stroke', MARK); text.setAttribute('stroke-width', '1.6'); }
    // Where it lands: a short stroke out to either side, and a little dust of stipple thrown up.
    const a = l.since;
    if (a > 0 && a < 0.14) {
      const half = Number(g.dataset.w) / 2 + 1.5;
      const len = 1.5 + 14 * a;
      for (const side of [-1, 1]) strikes.push(lines(`M${n2(cx + side * half)} ${n2(base - 2)}l${n2(side * len)} ${n2(-len * 0.45)}M${n2(cx + side * (half + 0.6))} ${n2(base - 6)}l${n2(side * len * 0.8)} ${n2(-len * 0.9)}`, 0.35, PRINT));
    }
    const dust = letterDust(i, a, PX).filter((m) => m.o > 0).map((m) => `M${n2(cx + m.dx)} ${n2(base - 1.2 + m.dy)}h0.01`).join('');
    if (dust) strikes.push(`<path d="${dust}" stroke="${PRINT}" stroke-width="0.7" stroke-linecap="round"/>`);
  });
  $('strikes').innerHTML = strikes.join('');

  // His words, pinned up and written out.
  const sl = slipAt(t);
  $('slipWrap').setAttribute('opacity', t < SLIP_AT ? '0' : '1');
  $('slip').setAttribute('transform', `translate(${n2(SLIP.x)} ${SLIP.y}) rotate(${(SLIP.rot + sl.swing).toFixed(2)}) scale(${sl.scale.toFixed(3)})`);
  $('ink0r').setAttribute('width', n2(lerp(0, SLIP.w, written(t, 0))));
  $('ink1r').setAttribute('width', n2(lerp(0, SLIP.w, written(t, 1))));

  // The impression fades to the bare leaf in three pulls, each fainter: the study is printed on the next.
  $('fade').setAttribute('opacity', String(fadeStep(t)));
}

declare global {
  interface Window { render: (t: number) => void; ready: Promise<void>; DURATION: number }
}

window.DURATION = DURATION;
window.render = render;
window.ready = (async () => {
  await Promise.all(['40px Caveat', "30px 'IM Fell English SC'", "30px 'IM Fell English'", "italic 30px 'IM Fell English'"].map((f) => document.fonts.load(f)));
  build();
  printRelics();
  await document.fonts.ready;
  await new Promise((r) => requestAnimationFrame(() => r(null)));
  render(0);
})();
