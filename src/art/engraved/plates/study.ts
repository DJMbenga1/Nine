import { hash, rand, type Pt } from '../../rough';
import { EVEN, TAPER, arcPts, curve, fill, inEllipse, inPoly, lines, n2, pen, poly, pt, rowsBetween, smooth, solid, spline, toneLines, toneRows, unique } from '../../ink';
import { book, candle, candlestick, hourglass, millBoard, smoke, star, sub } from '../../motifs';
import { CLASSIC } from '../../../game/board';
import type { Color } from '../../../game/types';
import { FONT, HAND, LEAF, MARK, PIGMENT, PRINT, hatchShadow, leafPaper, manicule, marginNote, plateNumber, seeded, stoneFace, txt, type Tint } from '../kit';

/**
 * The study, as the engraved edition shows it: plate I of the prototype (concepts/plate-world.ts,
 * study()), drawn by the same code from the same seed, so the screen is the picture. The plate is 480 ×
 * 300; the scene is laid out at 1600 × 1000 (the plate at 10/3) so the study's small things answer the
 * hand in the units they always have (src/study-toys.ts).
 *
 * What answers the hand is drawn in its own group, in place in the picture, each in the scene's units
 * with the plate's drawing scaled inside it: the window (a star falls past it), the candle (its flame
 * bends from a breath), the books on the upper shelf (each does its own trick; the leaning one can be
 * stood up), the armillary (its rings spin), the jar of stones (it rattles), the hourglass (it turns),
 * and the old board on the baize, whose stones can be taken up and set on another point. The title
 * card and its contents are part of the picture; the page lays its own sign and keys over them.
 */

/** Scene units to a plate unit. */
export const EG_K = 10 / 3;
const K = EG_K;
const SW = 480;
const SH = 300;
const FELL = FONT.fell;
const FELL_SC = FONT.fellSc;
const k = (v: number) => n2(v * K);
/** Plate drawing set into the scene's units. */
const scaled = (inner: string) => (inner ? `<g transform="scale(3.333333)">${inner}</g>` : '');

/* ───────────── the old board on the baize ───────────── */

/** The board seen at a slant: a plate point (u, v in -1..1) on the table. */
function proj(u: number, v: number): Pt {
  const t = (v + 1) / 2;
  const half = 52 + t * 20;
  return pt(240 + u * half, 196 + t * 72);
}

/** A point of the old board, in plate units. */
function platePoint(index: number): Pt {
  const p = CLASSIC.points[index];
  return proj(((p.x - 50) / 42) * 0.86, ((p.y - 50) / 42) * 0.86);
}

/** A point of the old board, in the scene's units. */
export function egBoardPoint(index: number): Pt {
  const p = platePoint(index);
  return pt(p.x * K, p.y * K);
}

/** The stones as the prototype left them: two reds a point short of a mill along the top. */
export const EG_STUDY_STONES: readonly (readonly [number, Color])[] = [[1, 'red'], [10, 'blue'], [21, 'blue'], [20, 'red'], [14, 'green'], [4, 'blue'], [6, 'green'], [0, 'red']];

const tintOf = (color: Color): Tint => (color === 'prismatic' ? 'gold' : color);

/** A stone on the old board, nearer stones drawn larger, foreshortened; it can be taken up and moved. */
export function egStudyStone(index: number, color: Color): string {
  const p = platePoint(index);
  const rad = 4 + (p.y - 196) * 0.016;
  const r = seeded('eg-study-stone', index * 7 + color.length);
  const art = stoneFace(p.x, p.y - 0.6, rad, tintOf(color), r, { flat: 0.68 })
    + `<ellipse cx="${n2(p.x)}" cy="${n2(p.y - 1)}" rx="${n2(rad * 1.6)}" ry="${n2(rad * 1.3)}" fill="transparent"/>`;
  return `<g class="study-stone" data-toy="stone" data-at="${index}" data-color="${color}">${scaled(art)}</g>`;
}

/** The mills standing on the old board: the groove gone over in gilt, each stone ringed in pencil. */
export function egStudyMills(ids: readonly number[], fresh: readonly number[] = []): string {
  return ids.map((id) => {
    const mill = CLASSIC.mills[id];
    const a = platePoint(mill[0]);
    const b = platePoint(mill[2]);
    const d = `M${n2(a.x)} ${n2(a.y)}L${n2(b.x)} ${n2(b.y)}`;
    const rings = mill.map((point) => {
      const c = platePoint(point);
      const rad = 4 + (c.y - 196) * 0.016;
      return `<ellipse cx="${n2(c.x)}" cy="${n2(c.y - 0.8)}" rx="${n2(rad * 1.55)}" ry="${n2(rad * 1.2)}" fill="none" stroke="${HAND}" stroke-width="0.45" stroke-dasharray="1.6 0.7"/>`;
    }).join('');
    return `<g class="study-mill${fresh.includes(id) ? ' fresh' : ''}" stroke-linecap="round">${scaled(`<path d="${d}" stroke="${PIGMENT.gilt}" stroke-width="1.7" opacity="0.8"/><path d="${d}" stroke="${PRINT}" stroke-width="0.5"/>${rings}`)}</g>`;
  }).join('');
}

/* ───────────── the window and the candle, for the hand ───────────── */

const WIN = { x: 410, y: 66, r: 34, bottom: 116 };
const FLAME = pt(410, 166);

/** The window's sky, for a falling star to cross, in the scene's units: its sides, and the band above the roofs. */
export const EG_SKY = { left: (WIN.x - WIN.r) * K, right: (WIN.x + WIN.r) * K, top: (WIN.y - 26) * K, low: (WIN.bottom - 28) * K } as const;

/** Where the candle stands, in the scene's units: a breath from its left bends the flame to the right. */
export const EG_CANDLE_AT: Pt = pt(FLAME.x * K, FLAME.y * K);

/** The foot of the books on the upper shelf, in the scene's units: their dust rises from their tops. */
export const EG_SHELF_BASE = 64 * K;

/** A star falling past the window: paper-white strands across the night's lines. */
export function egMeteor(from: Pt, to: Pt): string {
  const d = `M${from.x.toFixed(1)} ${from.y.toFixed(1)}L${to.x.toFixed(1)} ${to.y.toFixed(1)}`;
  const strand = (dash: number, width: number, color: string, opacity: number) =>
    `<path d="${d}" pathLength="100" data-dash="${dash}" stroke="${color}" stroke-width="${width}" stroke-linecap="round" fill="none" opacity="${opacity}" stroke-dasharray="${dash} 400" stroke-dashoffset="${dash}"/>`;
  return `<g class="meteor" opacity="0">${strand(40, 1.4, MARK, 0.55)}${strand(22, 2.4, MARK, 0.9)}${strand(0.01, 4.6, LEAF, 1)}</g>`;
}

/* ───────────── the plate ───────────── */

/**
 * The study as a whole scene. `stones` are the stones as they stand on the old board now. Everything
 * else is the prototype's plate, line for line.
 */
export function egStudyScene(stones: Iterable<readonly [number, Color]>): string {
  const r = rand(hash('pw-study'));
  const B = { x: 14, y: 17, w: 452, h: 262 };
  const BR = B.x + B.w;
  const BB = B.y + B.h;
  const DADO = 122;
  const TABLE = 178;
  const flame = FLAME;

  // The picture is laid down in order: plate drawing gathers in `buf`; a part that answers the hand is
  // set in its own group, in the scene's units, where it falls in the order.
  let out = '';
  let buf = '';
  const flush = () => {
    out += scaled(buf);
    buf = '';
  };
  const toy = (attrs: string, inner: string, after = '') => {
    flush();
    out += `<g ${attrs}>${scaled(inner)}${after}</g>`;
  };

  // ── Places where the wall is hidden by something, so its tone stops there.
  const CART = { x: 158, y: 24, w: 164, h: 102 };
  const inCart = (x: number, y: number) => x > CART.x - 2 && x < CART.x + CART.w + 2 && y > CART.y - 2 && y < CART.y + CART.h + 2;
  const winC = pt(WIN.x, WIN.y);
  const winR = WIN.r;
  const winBottom = WIN.bottom;
  const winShape: Pt[] = [...arcPts(winC.x, winC.y, winR, winR, 180, 360, 30), pt(winC.x + winR, winBottom), pt(winC.x - winR, winBottom)];
  const inWin = inPoly(winShape);
  const winOuter: Pt[] = [...arcPts(winC.x, winC.y, winR + 4, winR + 4, 180, 360, 30), pt(winC.x + winR + 4, winBottom + 2), pt(winC.x - winR - 4, winBottom + 2)];
  const inWinOuter = inPoly(winOuter);

  // ── The wall: printed paper with moths on it, upright lines darkening away from the candle.
  const light = (x: number, y: number) => 0.28 + 0.72 * smooth(22, 170, Math.hypot((x - flame.x) * 0.9, (y - flame.y) * 1.1));
  const wallTone = (x: number, y: number) => {
    if (inCart(x, y) || inWinOuter(x, y)) return 0;
    const v = 0.52 + 0.22 * (1 - smooth(B.y, B.y + 40, y)) + 0.16 * (1 - smooth(B.x, B.x + 70, x));
    return v * light(x, y) * (0.45 + 0.55 * smooth(40, 180, Math.abs(x - 245)));
  };
  buf += toneLines([B.x - 1, B.y - 1, B.w + 2, DADO - B.y + 1], 90, 2.35, wallTone, { r: sub(r), max: .88, wave: 0.12 });
  let moths = '';
  for (let row = 0; row < 5; row++) {
    for (let col = 0; col < 20; col++) {
      const x = B.x + 12 + col * 23 + (row % 2) * 11.5;
      const y = B.y + 12 + row * 21;
      if (inCart(x, y) || inWinOuter(x + 4, y) || inWinOuter(x - 4, y) || (x < 156 && y > 22 && y < 112) || y > DADO - 6) continue;
      const s = 2.1;
      moths += `M${n2(x)} ${n2(y)}l${-s} ${-s * 0.7}l${-s * 0.3} ${s * 0.9}z M${n2(x)} ${n2(y)}l${s} ${-s * 0.7}l${s * 0.3} ${s * 0.9}z M${n2(x)} ${n2(y)}l${-s * 0.7} ${s * 0.8}l${s * 0.3} ${s * 0.2}z M${n2(x)} ${n2(y)}l${s * 0.7} ${s * 0.8}l${-s * 0.3} ${s * 0.2}z`;
    }
  }
  buf += solid(moths, PRINT, ' opacity="0.42"');
  buf += lines(`M${B.x} ${B.y + 5}H${BR}`, 0.5, PRINT);

  // ── The dado: panelled wood below the rail, darker, its panels moulded.
  buf += toneLines([B.x - 1, DADO, B.w + 2, TABLE - DADO], 90, 2.04, (x, y) => light(x, y) * smooth(0.28, 0.76, light(x, y)), { r: sub(r), max: .62, wave: 0.38 });
  buf += solid(pen([pt(B.x - 1, DADO), pt(BR + 1, DADO)], 2.2, { profile: EVEN, straight: true, r }), PRINT);
  buf += lines(`M${B.x} ${DADO + 3}H${BR}`, 0.45, PRINT);
  for (let px = B.x + 8; px < BR - 30; px += 58) {
    const x0 = px;
    const x1 = px + 48;
    const y0 = DADO + 9;
    const y1 = TABLE - 6;
    buf += `<rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}" fill="none" stroke="${MARK}" stroke-width="0.9" opacity="0.8"/>`;
    buf += solid(pen([pt(x1, y0), pt(x1, y1), pt(x0, y1)], 0.9, { profile: EVEN, straight: true, min: 0.8, r }), PRINT);
  }

  // ── The window: an arch onto the town at night, the moon up. A press sends a star past it.
  let win = `<path d="${poly(winOuter, true)}" fill="${MARK}"/>`;
  const skyTone = (x: number, y: number) => {
    if (!inWin(x, y)) return 0;
    if (Math.hypot(x - 392, y - 85) < 8.5) return 0;
    return 0.95 - 0.25 * smooth(winC.y - winR, winBottom, y);
  };
  win += `<path d="${poly(winShape, true)}" fill="#34475d"/><circle cx="392" cy="85" r="8.5" fill="${LEAF}"/>`;
  win += toneRows(rowsBetween(winC.y - winR, winBottom, 1.75, 2.45, sub(r)), winC.x - winR, winC.x + winR, skyTone, { r: sub(r), step: 0.6, max: .9 });
  win += solid(pen(arcPts(392, 85, 6.6, 6.6, 0, 360, 30), 0.5, { profile: EVEN, min: 0.8, r }), PRINT);
  win += lines(curve(arcPts(394, 83, 2, 1.4, 0, 360, 10)), 0.3, PRINT);
  for (const [sx, sy, ss] of [[392, 48, 1.8], [438, 66, 1.4], [400, 62, 1.2], [426, 46, 1.6], [420, 84, 1.1], [404, 40, 1.3]] as const) win += star(sx, sy, ss, sub(r), 4, MARK);
  const ib = winBottom;
  const roofs: Pt[] = [pt(376, ib - 12), pt(384, ib - 20), pt(392, ib - 12), pt(396, ib - 12), pt(396, ib - 26), pt(400, ib - 26), pt(400, ib - 16), pt(410, ib - 16), pt(418, ib - 24), pt(426, ib - 16), pt(434, ib - 16), pt(434, ib - 22), pt(437, ib - 22), pt(437, ib - 14), pt(445, ib - 14), pt(445, ib), pt(375, ib)];
  // The falling star crosses the sky behind the roofs and the glazing.
  const sky = `<g class="sky-fx" clip-path="url(#§sky)"></g>`;
  let front = `<path d="${poly(roofs, true)}" fill="${PRINT}"/>`;
  front += `<rect x="415.5" y="${ib - 12}" width="3.2" height="4" fill="${PIGMENT.gilt}"/>`;
  front += smoke(435.5, ib - 23, 14, sub(r), 0.7).replace(/fill="[^"]+"/, `fill="${MARK}"`);
  let bars = `M${winC.x} ${winC.y - winR}V${ib}M${winC.x - winR} ${winC.y + 8}H${winC.x + winR}`;
  for (const a of [210, 240, 300, 330]) {
    const rad = (a * Math.PI) / 180;
    bars += `M${winC.x} ${winC.y}L${n2(winC.x + Math.cos(rad) * winR)} ${n2(winC.y + Math.sin(rad) * winR)}`;
  }
  front += lines(bars, 1.4, PRINT);
  front += lines(curve(arcPts(winC.x, winC.y, 8, 8, 180, 360, 10)), 1.2, PRINT);
  front += solid(pen([...winShape, winShape[0]], 1.4, { profile: EVEN, straight: true, min: 0.85, r }), PRINT);
  front += lines(poly([...winOuter, winOuter[0]]), 0.5, PRINT);
  front += solid(pen([pt(winC.x - winR - 8, ib + 3), pt(winC.x + winR + 8, ib + 3)], 3, { profile: EVEN, straight: true, r }), PRINT);
  front += solid(pen([pt(386, ib - 1), pt(406, ib - 9)], 2.6, { profile: (t) => 0.65 + t * 0.35, straight: true, r }), PRINT);
  front += lines(`M397 ${ib - 5}l-4 ${6}M397 ${ib - 5}l1 ${6}M397 ${ib - 5}l5 ${5.6}`, 0.45, PRINT);
  front += lines(`M406.5 ${ib - 9.2}l3.2 -1.3`, 1.4, PRINT);
  toy('class="study-window" data-toy="window"', win, sky + scaled(front));

  // ── A silhouette in an oval frame, of somebody seen from behind.
  const ov = pt(345, 50);
  buf += `<ellipse cx="${ov.x}" cy="${ov.y}" rx="12.5" ry="16" fill="${MARK}"/>`;
  buf += lines(fill(inEllipse(ov.x, ov.y, 12.5, 16), [ov.x - 13, ov.y - 17, 26, 34], 90, 0.7, { r, keep: (x, y) => !inEllipse(ov.x, ov.y, 9.6, 13)(x, y) }), 0.42, PRINT);
  buf += `<ellipse cx="${ov.x}" cy="${ov.y}" rx="9.6" ry="13" fill="${MARK}" stroke="${PRINT}" stroke-width="0.4"/>`;
  buf += `<path d="M${ov.x - 7.4} ${ov.y + 12.4}q0 -7 4.4 -8.2q-2.8 -2 -2.8 -5.6q0 -5.4 5.8 -5.6q5.8 0.2 5.8 5.6q0 3.6 -2.8 5.6q4.4 1.2 4.4 8.2z" fill="${PRINT}"/>`;
  buf += `<path d="M${ov.x - 5.6} ${ov.y - 3.4}l-1.4 -0.6l0.2 2.2zM${ov.x + 5.6} ${ov.y - 3.4}l1.4 -0.6l-0.2 2.2z" fill="${PRINT}"/>`;
  buf += solid(pen(arcPts(ov.x, ov.y, 12.5, 16, 0, 360, 36), 1.1, { profile: EVEN, min: 0.8, r }), PRINT);
  buf += lines(`M${ov.x} ${ov.y - 16}L${ov.x - 5} ${B.y + 5}M${ov.x} ${ov.y - 16}L${ov.x + 5} ${B.y + 5}`, 0.35, PRINT);

  // ── The shelves on the left: books, a bell jar, a jar of stones, the glass.
  const shelf = (y: number, x0: number, x1: number) => {
    let s = `<rect x="${x0}" y="${y}" width="${x1 - x0}" height="4" fill="${MARK}"/>`;
    s += toneLines([x0, y, x1 - x0, 4], 0, 0.8, (_x, yy) => (yy > y + 1.6 ? 0.7 : 0.15), { r: sub(r) });
    s += solid(pen([pt(x0, y), pt(x1, y), pt(x1, y + 4), pt(x0, y + 4), pt(x0, y)], 0.6, { profile: EVEN, straight: true, min: 0.8, r }), PRINT);
    for (const bx of [x0 + 10, x1 - 12]) s += solid(poly([pt(bx, y + 4), pt(bx + 3, y + 4), pt(bx + 3, y + 13), pt(bx - 6, y + 4)], true), PRINT);
    return s;
  };
  // Shelf one. Each book answers the hand; the leaning one, the seventh trick, stands up.
  const S1 = 64;
  const books1: [number, number, number, number][] = [[20, 6.5, 32, 0], [27, 5, 28, 0], [32.5, 7.5, 34, 0], [40.5, 5.5, 26, 0], [46.5, 6, 30, 0], [53, 4.5, 24, 0], [58, 7, 33, 0], [66, 5.5, 22, 5]];
  books1.forEach(([x, w, h, lean], i) => {
    const art = `<path d="${poly([pt(x, S1), pt(x + lean, S1 - h), pt(x + w + lean, S1 - h), pt(x + w, S1)], true)}" fill="${MARK}"/>` + book(x, S1, w, h, sub(r), { standing: true, bands: 2, lean });
    const trick = i === 7 ? 6 : i === 6 ? 7 : i;
    toy(`class="study-book" data-toy="book" data-book="${trick}" data-x="${k(x)}" data-w="${k(w)}" data-h="${k(h)}" data-lean="${k(lean)}" style="transform-origin:${k(x + w / 2)}px ${k(S1)}px"`, art);
  });
  // A bell jar over something small and stuffed.
  buf += `<path d="M84 ${S1}V${S1 - 20}q0 -11 10 -11q10 0 10 11V${S1}z" fill="${MARK}"/>`;
  buf += solid(pen([pt(84, S1), pt(84, S1 - 20), ...arcPts(94, S1 - 20, 10, 11, 180, 360, 12), pt(104, S1)], 0.6, { profile: EVEN, min: 0.7, r }), PRINT);
  buf += lines(curve([pt(87, S1 - 18), pt(87.5, S1 - 25), pt(90, S1 - 28)]), 0.5, MARK);
  buf += lines(curve([pt(87.4, S1 - 18), pt(87.9, S1 - 25), pt(90.4, S1 - 28.4)]), 0.25, PRINT);
  buf += solid(poly(spline([pt(90, S1 - 7), pt(92, S1 - 13), pt(97, S1 - 14), pt(100, S1 - 11), pt(97, S1 - 7)], 3), true), PRINT);
  buf += `<circle cx="91.2" cy="${S1 - 13.4}" r="2.4" fill="${PRINT}"/><path d="M89 ${S1 - 13.6}l-2 0.4l2 0.8z" fill="${PRINT}"/>`;
  buf += lines(`M88 ${S1 - 3}H101M94 ${S1 - 7}V${S1 - 3}M96 ${S1 - 7}V${S1 - 3}`, 0.4, PRINT);
  buf += lines(`M82 ${S1 - 1}H106`, 1.2, PRINT);
  // An armillary sphere: its rings spin on their pivot.
  const arm = pt(124, S1 - 16);
  let rings = `<circle cx="${arm.x}" cy="${arm.y}" r="10" fill="${MARK}"/>`;
  rings += solid(pen(arcPts(arm.x, arm.y, 10, 10, 0, 360, 30), 0.8, { profile: EVEN, min: 0.8, r }) + pen(arcPts(arm.x, arm.y, 10, 3.4, 0, 360, 24), 0.5, { profile: EVEN, min: 0.8, r }) + pen(arcPts(arm.x, arm.y, 3.6, 10, 0, 360, 24), 0.5, { profile: EVEN, min: 0.8, r }), PRINT);
  rings += lines(`M${arm.x - 7} ${arm.y + 7}L${arm.x + 7} ${arm.y - 7}`, 0.5, PRINT);
  rings += `<circle cx="${arm.x}" cy="${arm.y}" r="2" fill="${PRINT}"/>`;
  const stand = solid(pen([pt(arm.x, arm.y + 10), pt(arm.x, S1 - 2)], 1.4, { profile: EVEN, straight: true, r }) + pen([pt(arm.x - 5, S1 - 0.8), pt(arm.x + 5, S1 - 0.8)], 1.6, { profile: EVEN, straight: true, r }), PRINT);
  toy('class="study-armillary" data-toy="armillary"', `${stand}<rect x="${arm.x - 12}" y="${arm.y - 12}" width="24" height="${S1 - arm.y + 12}" fill="transparent"/>`,
    `<g class="armillary-rings" style="transform-origin:${k(arm.x)}px ${k(arm.y)}px">${scaled(rings)}</g>`);
  buf += shelf(S1, B.x - 1, 150);
  // Shelf two: books lying, a jar of stones, the glass.
  const S2 = 110;
  buf += `<path d="${poly([pt(20, S2), pt(46, S2), pt(46, S2 - 14), pt(20, S2 - 14)], true)}" fill="${MARK}"/>`;
  buf += book(20, S2, 24, 5, sub(r)) + book(22, S2 - 5, 20, 4.6, sub(r)) + book(19, S2 - 9.6, 23, 4.4, sub(r));
  // The jar: glass, a waxed lid, a label, and stones of all three colors. It rattles.
  const jar = { x: 60, w: 26, top: S2 - 30 };
  let jarArt = `<rect x="${jar.x}" y="${jar.top}" width="${jar.w}" height="30" rx="4" fill="${MARK}"/>`;
  const jr = sub(r);
  const jarStones: [number, number, Tint][] = [[66, S2 - 5, 'red'], [73, S2 - 5, 'blue'], [80, S2 - 5, 'green'], [69.5, S2 - 11, 'green'], [76.5, S2 - 11, 'red'], [72.5, S2 - 17, 'blue'], [79.5, S2 - 16.5, 'red'], [65.5, S2 - 16.5, 'blue']];
  for (const [x, y, t] of jarStones) jarArt += stoneFace(x, y, 3.2, t, jr, { shadow: false });
  jarArt += solid(pen([pt(jar.x + 2, jar.top + 4), pt(jar.x + 1, S2 - 3), pt(jar.x + 4, S2), pt(jar.x + jar.w - 4, S2), pt(jar.x + jar.w - 1, S2 - 3), pt(jar.x + jar.w - 2, jar.top + 4)], 0.7, { profile: EVEN, min: 0.8, r }), PRINT);
  jarArt += `<rect x="${jar.x + 1}" y="${jar.top - 4}" width="${jar.w - 2}" height="5" fill="${MARK}"/>`;
  jarArt += toneLines([jar.x + 1, jar.top - 4, jar.w - 2, 5], 90, 0.8, () => 0.6, { r: sub(r) });
  jarArt += lines(poly([pt(jar.x + 1, jar.top - 4), pt(jar.x + jar.w - 1, jar.top - 4), pt(jar.x + jar.w - 1, jar.top + 1), pt(jar.x + 1, jar.top + 1)], true), 0.6, PRINT);
  jarArt += lines(curve([pt(jar.x + 4, jar.top + 6), pt(jar.x + 3.5, jar.top + 14), pt(jar.x + 4.5, S2 - 8)]), 0.9, MARK);
  toy(`class="study-jar" data-toy="jar" style="transform-origin:${k(jar.x + jar.w / 2)}px ${k(S2)}px"`, jarArt);
  // The glass on the end, nearly run. It turns over.
  toy(`class="study-hourglass" data-toy="hourglass" style="transform-origin:${k(108)}px ${k(S2 - 13)}px"`, hourglass(108, S2, 26, sub(r), 0.08, 0.86) + `<rect x="100" y="${S2 - 27}" width="16" height="27" fill="transparent"/>`);
  // Dust shaken from a book rises here, in the scene's own units.
  flush();
  out += '<g class="shelf-fx"></g>';
  // A skull with a candle stub on it, as every study is obliged to have.
  const sk = pt(134, S2 - 8);
  buf += `<path d="M${sk.x - 8} ${sk.y + 1}q0 -10 8 -10q8 0 8 10q0 3 -2 4v3h-12v-3q-2 -1 -2 -4z" fill="${MARK}"/>`;
  buf += toneLines([sk.x - 9, sk.y - 10, 18, 18], 90, 0.7, (x, y) => (inEllipse(sk.x, sk.y - 1, 8, 9)(x, y) && x > sk.x + 1.5 ? 0.45 : 0), { r: sub(r) });
  buf += lines(`M${sk.x - 8} ${sk.y + 1}q0 -10 8 -10q8 0 8 10q0 3 -2 4v3h-12v-3q-2 -1 -2 -4z`, 0.7, PRINT);
  buf += `<ellipse cx="${sk.x - 3.2}" cy="${sk.y}" rx="2.4" ry="2.2" fill="${PRINT}"/><ellipse cx="${sk.x + 3.2}" cy="${sk.y}" rx="2.4" ry="2.2" fill="${PRINT}"/><path d="M${sk.x} ${sk.y + 2}l-1 2.4h2z" fill="${PRINT}"/>`;
  buf += lines(`M${sk.x - 3.6} ${sk.y + 5.4}v2.6M${sk.x - 1.2} ${sk.y + 5.4}v2.6M${sk.x + 1.2} ${sk.y + 5.4}v2.6M${sk.x + 3.6} ${sk.y + 5.4}v2.6`, 0.35, PRINT);
  const stub = candle(sk.x + 1, sk.y - 9.6, 5, 3.2, sub(r), { flame: false, smoke: true, drips: 2 });
  buf += `<rect x="${sk.x - 0.6}" y="${sk.y - 14}" width="3.2" height="5" fill="${MARK}"/>` + stub.ink;
  buf += shelf(S2, B.x - 1, 150);

  // ── The title, printed on a board hung from two chains, as a title page is set.
  const C = CART;
  for (const cx of [C.x + 20, C.x + C.w - 20]) {
    let links = '';
    for (let y = B.y; y < C.y; y += 3.4) links += `M${cx - 0.9} ${n2(y)}h1.8v2.6h-1.8z`;
    buf += lines(links, 0.45, PRINT);
  }
  const ch = 7;
  const board: Pt[] = [pt(C.x + ch, C.y), pt(C.x + C.w - ch, C.y), pt(C.x + C.w, C.y + ch), pt(C.x + C.w, C.y + C.h - ch), pt(C.x + C.w - ch, C.y + C.h), pt(C.x + ch, C.y + C.h), pt(C.x, C.y + C.h - ch), pt(C.x, C.y + ch)];
  buf += hatchShadow(C.x, C.y, C.w, C.h, r, 2.4);
  buf += `<path d="${poly(board, true)}" fill="${MARK}"/>`;
  const sun = pt(240, 58);
  let rays = '';
  const inner = (x: number, y: number) => x > C.x + 5 && x < C.x + C.w - 5 && y > C.y + 5 && y < 74;
  for (let i = 0; i < 44; i++) {
    const a = 180 + (i / 43) * 180;
    const rad = (a * Math.PI) / 180;
    const r0 = 22;
    const r1 = i % 2 ? 60 : 90;
    const steps = 12;
    let run: Pt[] = [];
    for (let s = 0; s <= steps; s++) {
      const rr = r0 + ((r1 - r0) * s) / steps;
      const p = pt(sun.x + Math.cos(rad) * rr * 1.4, sun.y + Math.sin(rad) * rr * 0.7);
      if (inner(p.x, p.y)) run.push(p);
      else if (run.length) break;
    }
    if (run.length > 1) rays += pen(run, i % 2 ? 0.55 : 0.8, { profile: TAPER, min: 0.05, straight: true, r });
    run = [];
  }
  buf += `<g class="eg-rays">${solid(rays, PRINT, ' opacity="0.55"')}</g>`;
  buf += solid(pen([...board, board[0], board[1]], 1.6, { profile: EVEN, straight: true, min: 0.85, r }), PRINT);
  const board2 = board.map((p) => pt(C.x + C.w / 2 + (p.x - C.x - C.w / 2) * 0.955, C.y + C.h / 2 + (p.y - C.y - C.h / 2) * 0.93));
  buf += lines(poly([...board2, board2[0]]), 0.35, PRINT);
  // NINEFOLD, each letter its own, so the sign can light letter by letter.
  const letters = [...'NINEFOLD'].map((ch2, i) => `<tspan class="eg-letter" style="--i:${i}">${ch2}</tspan>`).join('');
  buf += `<text class="eg-sign" x="240" y="64" font-family="${FELL_SC}" font-size="22" text-anchor="middle" letter-spacing="1.2" fill="${PRINT}" stroke="${MARK}" stroke-width="4" paint-order="stroke" stroke-linejoin="round">${letters}</text>`;
  buf += txt(240, 77, 'being a solitaire of mills, in nine Measures', { italic: true, size: 5.6, anchor: 'middle', knock: 2 });
  buf += lines(`M${C.x + 32} 82.4H${240 - 5}M${240 + 5} 82.4H${C.x + C.w - 32}`, 0.4, PRINT) + `<path d="M240 80.4l2 2l-2 2l-2 -2z" fill="${PRINT}"/>`;
  // The menu, set as a table of contents; a printer's fist points at the line about to be chosen.
  const entry = (y: number, label: string, page: string, size: number, x0: number, fill = PRINT) => {
    let e = txt(x0, y, label, { font: FELL_SC, size, ls: 0.3, fill });
    e += txt(C.x + C.w - 14, y, page, { font: FELL, size: size * 0.9, anchor: 'end', italic: true, fill });
    const w = label.length * size * 0.56;
    let leaders = '';
    for (let x = x0 + w + 3; x < C.x + C.w - 14 - page.length * size * 0.5 - 2; x += 2.2) leaders += `M${n2(x)} ${n2(y - 0.6)}h0.01`;
    e += lines(leaders, 0.55, fill);
    return e;
  };
  buf += `<path class="attempt-tab" d="M178 85H314L311 91.6L314 98H178L181 91.6Z" fill="#842e24" stroke="${PRINT}" stroke-width=".6"/>`;
  buf += lines('M182 86.4H311M182 96.6H311', .36, LEAF);
  buf += entry(95, 'A New Attempt', 'I.', 8.4, C.x + 26, LEAF);
  buf += `<g class="toc-fist" data-entry="new-run">${manicule(C.x + 14.5, 92.2, 8.6, sub(r))}</g>`;
  buf += entry(107.5, 'The Codex', 'II.', 6.8, C.x + 24);
  buf += `<g class="toc-fist" data-entry="codex">${manicule(C.x + 15.6, 105.2, 7.2, seeded('eg-fist', 2))}</g>`;
  buf += entry(118.5, 'Settings', 'III.', 6.8, C.x + 24);
  buf += `<g class="toc-fist" data-entry="settings">${manicule(C.x + 15.6, 116.2, 7.2, seeded('eg-fist', 3))}</g>`;

  // ── The table: boards running across, darker away from the candle.
  buf += toneRows(rowsBetween(TABLE + 1, BB + 1, 1.6, 2.8, sub(r)), B.x - 1, BR + 1, (x, y) => (0.24 + 0.62 * smooth(30, 210, Math.hypot((x - flame.x) * 0.7, (y - 236) * 1.4))) * (0.82 + 0.18 * smooth(TABLE, BB, y)), { r: sub(r), step: 0.8, max: 1.05, wave: 0.65 });
  buf += solid(pen([pt(B.x - 1, TABLE), pt(BR + 1, TABLE)], 1.6, { profile: EVEN, straight: true, r }), PRINT);
  let seams = '';
  for (const sy of [208, 246]) seams += `M${B.x} ${sy}H${BR}`;
  buf += lines(seams, 0.5, PRINT);
  let tally = '';
  for (let g = 0; g < 7; g++) {
    const gx = 24 + g * 13;
    for (let s = 0; s < 4; s++) tally += `M${gx + s * 2.2} 185l0.3 7`;
    if (g < 6) tally += `M${gx - 1} 191.4L${gx + 8} 185.6`;
  }
  buf += lines(tally, 0.5, PRINT);

  // ── The baize, and the old board on it, seen at a slant. Its stones can be taken up and moved.
  const baize: Pt[] = [pt(166, 186), pt(314, 186), pt(338, 284), pt(142, 284)];
  let boardArt = `<path d="${poly(baize, true)}" fill="${MARK}"/>`;
  boardArt += `<path d="${poly(baize, true)}" fill="${PIGMENT.verdigris}" opacity="0.5"/>`;
  boardArt += toneLines([140, 186, 200, 100], 60, 1.75, (x, y) => (inPoly(baize)(x, y) ? 0.22 + 0.2 * smooth(186, 280, y) : 0), { r: sub(r) });
  boardArt += lines(poly([baize[0], baize[1], baize[2]]) + poly([baize[0], baize[3]]), 0.6, PRINT);
  const o = 1.13;
  const frame: Pt[] = [proj(-o, -o), proj(o, -o), proj(o, o), proj(-o, o)];
  const face: Pt[] = [proj(-o, o), proj(o, o), pt(proj(o, o).x, proj(o, o).y + 4), pt(proj(-o, o).x, proj(-o, o).y + 4)];
  boardArt += lines(fill((x, y) => inPoly([pt(face[0].x + 2, face[0].y + 3), pt(face[1].x + 4, face[1].y + 3), pt(face[1].x + 6, face[1].y + 9), pt(face[0].x + 2, face[0].y + 9)])(x, y), [150, 260, 190, 20], 30, 0.6, { r }), 0.35, PRINT);
  boardArt += `<path d="${poly(face, true)}" fill="${MARK}"/>` + toneLines([150, 260, 190, 12], 0, 0.75, (x, y) => (inPoly(face)(x, y) ? 0.66 : 0), { r: sub(r) });
  boardArt += `<path d="${poly(frame, true)}" fill="${MARK}"/>`;
  const inner2: Pt[] = [proj(-1, -1), proj(1, -1), proj(1, 1), proj(-1, 1)];
  boardArt += toneLines([150, 188, 190, 84], 0, 0.9, (x, y) => (inPoly(frame)(x, y) && !inPoly(inner2)(x, y) ? 0.5 : 0), { r: sub(r), wave: 0.3 });
  boardArt += solid(pen([...frame, frame[0], frame[1]], 0.9, { profile: EVEN, straight: true, min: 0.85, r }) + pen([...face.slice(1), face[0]], 0.7, { profile: EVEN, straight: true, min: 0.85, r }), PRINT);
  boardArt += lines(poly([...inner2, inner2[0]]), 0.5, PRINT);
  const mb = millBoard(0, 0, 0.86);
  const P = mb.points.map((p) => proj(p.x, p.y));
  let grooves = '';
  for (const [a, b] of mb.lines) grooves += pen([P[a], P[b]], 0.75, { profile: EVEN, straight: true, min: 0.8, r });
  boardArt += solid(grooves, PRINT);
  for (const p of P) boardArt += `<ellipse cx="${n2(p.x)}" cy="${n2(p.y)}" rx="1.9" ry="1.35" fill="${PRINT}"/>`;
  // The prototype's own stones drew from here; the live ones keep their own seeds, so a moved stone is the same stone.
  sub(r);
  boardArt += lines(curve([proj(-1.04, -0.1), proj(-0.86, -0.02), proj(-0.7, -0.12), proj(-0.55, -0.04)]), 0.45, PRINT);
  boardArt += lines(`M${n2(proj(-0.86, -0.12).x)} ${n2(proj(-0.86, -0.12).y)}v3M${n2(proj(-0.68, -0.2).x)} ${n2(proj(-0.68, -0.2).y)}v3`, 0.9, PRINT);
  toy('class="study-board" data-toy="board"', boardArt);
  const live = [...stones].sort((a, b) => platePoint(a[0]).y - platePoint(b[0]).y || a[0] - b[0]);
  const on = new Map(live);
  const standing = CLASSIC.mills.flatMap((mill, id) => (on.get(mill[0]) && mill.every((q) => on.get(q) === on.get(mill[0])) ? [id] : []));
  out += `<g class="study-mills">${egStudyMills(standing)}</g><g class="study-stones">${live.map(([i, c]) => egStudyStone(i, c)).join('')}</g>`;

  // ── The open book on the left, a quill and its well.
  const lp: Pt[] = [pt(28, 206), pt(92, 199), pt(96, 262), pt(22, 270)];
  const rp: Pt[] = [pt(92, 199), pt(152, 205), pt(158, 268), pt(96, 262)];
  const cover: Pt[] = [pt(24, 209), pt(155, 208), pt(162, 272), pt(18, 274)];
  buf += `<path d="${poly(cover, true)}" fill="${MARK}"/>` + toneLines([16, 204, 150, 74], 90, 0.8, (x, y) => (inPoly(cover)(x, y) ? 0.74 : 0), { r: sub(r) });
  for (const pg of [lp, rp]) buf += `<path d="${poly(pg, true)}" fill="${MARK}"/>`;
  buf += toneLines([20, 198, 140, 76], 90, 0.6, (x, y) => (inPoly(lp)(x, y) || inPoly(rp)(x, y) ? 0.38 * (1 - smooth(0, 10, Math.abs(x - (92 + (y - 199) * 0.063)))) : 0), { r: sub(r) });
  buf += solid(pen([...lp, lp[0]], 0.6, { profile: EVEN, straight: true, min: 0.8, r }) + pen([...rp, rp[0]], 0.6, { profile: EVEN, straight: true, min: 0.8, r }), PRINT);
  let script = '';
  for (let s = 0; s < 9; s++) {
    const y = 236 + s * 3.4;
    script += `M${n2(30 - s * 0.6)} ${n2(y + 0.4)}L${n2(88 + s * 0.4)} ${n2(y - 0.6)}`;
  }
  for (let s = 0; s < 15; s++) {
    const y = 212 + s * 3.5;
    if (s > 4 && s < 9) continue;
    script += `M${n2(100 + s * 0.3)} ${n2(y - 1)}L${n2(148 + s * 0.4)} ${n2(y + 0.4)}`;
  }
  buf += lines(script, 0.32, PRINT, ' stroke-dasharray="3 0.8 5 1 2 0.9"');
  const dg = millBoard(60, 219, 12, -0.04);
  let dl = '';
  for (const [a, b] of dg.lines) dl += `M${n2(dg.points[a].x)} ${n2(dg.points[a].y)}L${n2(dg.points[b].x)} ${n2(dg.points[b].y)}`;
  buf += lines(dl, 0.46, PIGMENT.lapis, ' class="folio-plan"');
  buf += `<circle cx="${n2(dg.points[0].x)}" cy="${n2(dg.points[0].y)}" r="1.2" fill="${PRINT}"/><circle cx="${n2(dg.points[1].x)}" cy="${n2(dg.points[1].y)}" r="1.2" fill="${PRINT}"/><circle cx="${n2(dg.points[2].x)}" cy="${n2(dg.points[2].y)}" r="1.2" fill="${PRINT}"/>`;
  buf += lines(`M${n2(dg.points[0].x - 2)} ${n2(dg.points[0].y - 2.4)}H${n2(dg.points[2].x + 2)}`, 0.5, HAND);
  buf += lines(`M106 244L112 241L118 242L124 236L130 237L136 229L139 236L143 232`, 0.65, HAND, ' class="folio-trace"');
  buf += lines(`M106 228V246H146`, 0.35, PRINT);
  buf += solid(poly([pt(94, 262), pt(97, 262), pt(98.5, 282), pt(96, 279), pt(93.5, 282)], true), PIGMENT.vermilion);
  buf += `<path d="M160 197q-1 -7 2 -8h8q3 1 2 8z" fill="${PRINT}"/>` + `<ellipse cx="166" cy="189" rx="3.8" ry="1.2" fill="${MARK}" stroke="${PRINT}" stroke-width="0.5"/>`;
  const quill = [pt(166, 189), pt(150, 160), pt(134, 140)];
  let barbs = '';
  for (let s = 0; s < 20; s++) {
    const t = 0.25 + (s / 19) * 0.72;
    const q = pt(166 + (134 - 166) * t, 189 + (140 - 189) * t);
    const len = 5.6 * Math.sin(Math.PI * Math.min(1, (t - 0.2) * 1.3)) + 1;
    barbs += `M${n2(q.x)} ${n2(q.y)}l${n2(-len * 0.75)} ${n2(len * 0.35)}M${n2(q.x)} ${n2(q.y)}l${n2(len * 0.55)} ${n2(-len * 0.2)}`;
  }
  buf += lines(barbs, 0.3, PRINT);
  buf += solid(pen(quill, 0.9, { profile: (t) => 1 - t * 0.7, min: 0.2, r }), PRINT);

  // ── The candle, the one light in the picture. A breath bends its flame; three put it nearly out.
  const stick = candlestick(flame.x, 236, 12, sub(r), 22);
  let cdl = `<ellipse cx="${flame.x + 4}" cy="237" rx="16" ry="3.6" fill="${PRINT}" opacity="0.28"/>`;
  cdl += `<path d="M${flame.x - 3.6} ${stick.lip + 1}V${stick.lip - 54}h7.2V${stick.lip + 1}z" fill="${MARK}"/>`;
  const cnd = candle(flame.x, stick.lip + 1, 56, 7.2, sub(r), { flame: true, drips: 3 });
  // The candle's last line is its flame's outline (src/art/motifs.ts, candle): it bends with the flame.
  const cut = cnd.ink.lastIndexOf('<path');
  cdl += stick.ink + cnd.ink.slice(0, cut);
  cdl += `<rect x="${flame.x - 12}" y="${stick.lip - 70}" width="24" height="${236 - stick.lip + 74}" fill="transparent"/>`;
  const wick = pt(flame.x, stick.lip + 1 - 56 - 1.6);
  const gust = `<g class="flame-gust" style="transform-origin:${k(wick.x)}px ${k(wick.y)}px">${scaled(`<path class="scene-light" d="${cnd.flame}" fill="${PIGMENT.gilt}" fill-opacity="0.55"/>${cnd.ink.slice(cut)}`)}</g>`;
  const fume = `<g class="flame-smoke" opacity="0">${scaled(smoke(wick.x, wick.y - 10, 16, seeded('eg-fume'), 0.5))}</g>`;
  toy('class="study-candle" data-toy="candle"', cdl, gust + fume);
  buf += solid(`M${flame.x + 16} ${flame.y - 8}l-3 -2.2l-0.8 2.6zM${flame.x + 16} ${flame.y - 8}l3 -2.6l0.6 2.8z`, PRINT);

  // ── An instrument with too many hands; coins; the purse.
  const ins = pt(352, 232);
  buf += `<ellipse cx="${ins.x + 3}" cy="${ins.y + 4}" rx="17" ry="12" fill="${PRINT}" opacity="0.25"/>`;
  buf += `<ellipse cx="${ins.x}" cy="${ins.y}" rx="16" ry="12.4" fill="${MARK}"/>`;
  buf += toneLines([ins.x - 17, ins.y - 13, 34, 26], 0, 0.7, (x, y) => (inEllipse(ins.x, ins.y, 16, 12.4)(x, y) && !inEllipse(ins.x, ins.y, 13, 10)(x, y) ? 0.6 : 0), { r: sub(r) });
  buf += solid(pen(arcPts(ins.x, ins.y, 16, 12.4, 0, 360, 40), 0.9, { profile: EVEN, min: 0.8, r }), PRINT);
  buf += lines(curve(arcPts(ins.x, ins.y, 13, 10, 0, 360, 30)) + curve(arcPts(ins.x, ins.y, 8, 6.2, 0, 360, 24)), 0.35, PRINT);
  let ticks = '';
  for (let s = 0; s < 36; s++) {
    const a = (s * 10 * Math.PI) / 180;
    ticks += `M${n2(ins.x + Math.cos(a) * 13)} ${n2(ins.y + Math.sin(a) * 10)}L${n2(ins.x + Math.cos(a) * (s % 3 ? 11.8 : 10.8))} ${n2(ins.y + Math.sin(a) * (s % 3 ? 9.1 : 8.3))}`;
  }
  buf += lines(ticks, 0.3, PRINT);
  buf += `<g transform="translate(352 232) scale(1 .78)"><g class="folio-pointer"><path d="M-2 1L-1 -10L1 1L0 4Z" fill="${PIGMENT.vermilion}" stroke="${PRINT}" stroke-width=".4"/></g></g>`;
  for (const [a, l] of [[-60, 11], [200, 8], [100, 9], [20, 6]] as const) {
    const rad = (a * Math.PI) / 180;
    const hand = solid(pen([pt(ins.x, ins.y), pt(ins.x + Math.cos(rad) * l, ins.y + Math.sin(rad) * l * 0.78)], 0.9, { profile: (t) => 1 - t * 0.7, straight: true, min: 0.2, r }), PRINT);
    // Keep the seeded pen sequence intact when the moving needle replaces the first hand.
    if (a !== -60) buf += hand;
  }
  buf += `<circle cx="${ins.x}" cy="${ins.y}" r="1.2" fill="${PRINT}"/>`;
  buf += `<path d="M${ins.x - 2.4} ${ins.y - 12.2}q2.4 -4 4.8 0" fill="none" stroke="${PRINT}" stroke-width="1"/>`;
  for (let s = 0; s < 6; s++) {
    const y = 262 - s * 2;
    buf += `<ellipse cx="384" cy="${y}" rx="7" ry="2.4" fill="${MARK}" stroke="${PRINT}" stroke-width="0.5"/>`;
    buf += lines(`M377 ${y}v1.4M391 ${y}v1.4`, 0.5, PRINT);
  }
  buf += lines(fill(inEllipse(384, 252, 6, 2), [377, 249, 14, 6], 0, 0.6, { r, keep: (x) => x > 385 }), 0.3, PRINT);
  buf += `<ellipse cx="368" cy="268" rx="5" ry="1.8" fill="${MARK}" stroke="${PRINT}" stroke-width="0.5"/><ellipse cx="398" cy="272" rx="5" ry="1.8" fill="${MARK}" stroke="${PRINT}" stroke-width="0.5"/>`;
  const bag = spline([pt(430, 270), pt(418, 262), pt(420, 246), pt(434, 242), pt(450, 248), pt(454, 262), pt(444, 271)], 4);
  buf += `<ellipse cx="438" cy="272" rx="18" ry="3" fill="${PRINT}" opacity="0.3"/>`;
  buf += `<path d="${poly(bag, true)}" fill="${MARK}"/>`;
  buf += toneLines([416, 238, 40, 36], 80, 0.85, (x, y) => (inPoly(bag)(x, y) ? 0.25 + 0.55 * smooth(424, 452, x + (y - 250) * 0.3) : 0), { r: sub(r), wave: 0.2 });
  buf += solid(pen([...bag, bag[0]], 0.8, { profile: EVEN, min: 0.8, r }), PRINT);
  buf += `<path d="M430 243l-3 -6l4 2l3 -3l1 4l5 -1l-3 5z" fill="${MARK}" stroke="${PRINT}" stroke-width="0.6"/>`;
  buf += lines(`M428 244q6 2 12 -1`, 1, PRINT);
  buf += `<rect x="438" y="253" width="7" height="6" fill="${MARK}" stroke="${PRINT}" stroke-width="0.4" stroke-dasharray="0.8 0.6" transform="rotate(8 441 256)"/>`;
  flush();

  // ── The border, and the margin's remarks.
  let marks = `<rect x="${B.x}" y="${B.y}" width="${B.w}" height="${B.h}" fill="none" stroke="${PRINT}" stroke-width="0.9"/>`;
  marks += txt(B.x + 2, BB + 9.6, 'The Study, after dark.', { italic: true, size: 5.6 });
  const foot = marginNote('The sitter ~~declined~~ turned round.', 304, 13, rand(41), { rotate: -1.2, size: 6.4 }) + marginNote('Nobody else has a key. ~~Somebody~~ has a key.', BR - 2, BB + 10, rand(43), { anchor: 'end', rotate: 0.8, size: 7 });
  const pencil = lines(curve([pt(330, 16), pt(336, 24), pt(338, 32)]), 0.45, HAND) + lines(`M338 32l-2.2 -2.4M338 32l1.2 -3`, 0.45, HAND);

  // ── The leaf: paper, the impression of the plate, the picture and its number.
  const leaf = leafPaper(rand(5));
  const number = plateNumber('Pl. I.');
  const defs = `<defs><clipPath id="§study"><rect x="${k(B.x)}" y="${k(B.y)}" width="${k(B.w)}" height="${k(B.h)}"/></clipPath><clipPath id="§sky"><path d="${poly(winShape.map((p) => pt(p.x * K, p.y * K)), true)}"/></clipPath></defs>`;
  return unique(`<svg class="study-scene" viewBox="0 0 ${SW * K} ${SH * K}" preserveAspectRatio="xMidYMid meet" aria-hidden="true" data-engraved="" color="${PRINT}">${defs}${scaled(leaf)}<g clip-path="url(#§study)">${out}</g>${scaled(marks + pencil + number + foot)}</svg>`);
}
