/**
 * A prototype, not the game: what Ninefold would look like if every screen were drawn the way the
 * Omens' plates are. Each screen is one engraving on one leaf: cream paper, the warm black of printing
 * ink, tone made only of lines, and at most one color laid on by hand. The stones still wear their three
 * colors because play needs them, and each also carries the heraldic hatching for its tincture (gules
 * upright, azure level, vert slanting) so the colors can be told apart without seeing them.
 *
 * ?s=study | table | workshop | omen shows one screen alone, filling the window.
 */
import '@fontsource/im-fell-english/400.css';
import '@fontsource/im-fell-english/400-italic.css';
import '@fontsource/im-fell-english-sc/400.css';
import '@fontsource/eb-garamond/400.css';
import '@fontsource/eb-garamond/400-italic.css';
import '@fontsource/bodoni-moda/500.css';
import '@fontsource/caveat/400.css';
import '@fontsource/caveat/600.css';
import '@fontsource/grenze-gotisch/400.css';
import { hash, rand, type Pt, type Rand } from '../src/art/rough';
import {
  EVEN, SWELL, TAPER, arcPts, curve, dots, fill, inEllipse, inPoly, lines, n2, pen, poly, pt, rowsBetween, smooth, solid, spline, stipple, toneLines, toneRows,
} from '../src/art/ink';
import { book, candle, candlestick, hourglass, millBoard, smoke, star, sub, tuft } from '../src/art/motifs';
import { HAND_INK, PIGMENT, PRINT, marginNote } from '../src/art/plates/frame';
import { omenPlate } from '../src/art/plates';
import { OMEN_DEFS } from '../src/game/omens';

const SW = 480;
const SH = 300;
const LEAF = '#efe5ca';
const MARK = '#e9ddbf';
const FELL = 'IM Fell English, serif';
const FELL_SC = 'IM Fell English SC, serif';
const GAR = 'EB Garamond, serif';
const BOD = 'Bodoni Moda, serif';

/* ───────────── type and rules ───────────── */

function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

interface TextOpts { size?: number; font?: string; anchor?: 'start' | 'middle' | 'end'; italic?: boolean; fill?: string; ls?: number; weight?: number; knock?: number; opacity?: number }

function txt(x: number, y: number, s: string, o: TextOpts = {}): string {
  const knock = o.knock ? ` stroke="${MARK}" stroke-width="${o.knock}" paint-order="stroke" stroke-linejoin="round"` : '';
  return `<text x="${n2(x)}" y="${n2(y)}" font-family="${o.font ?? FELL}" font-size="${o.size ?? 6}"${o.anchor ? ` text-anchor="${o.anchor}"` : ''}${o.italic ? ' font-style="italic"' : ''}${o.ls ? ` letter-spacing="${o.ls}"` : ''}${o.weight ? ` font-weight="${o.weight}"` : ''}${o.opacity ? ` opacity="${o.opacity}"` : ''} fill="${o.fill ?? PRINT}"${knock}>${esc(s)}</text>`;
}

/** Several lines of set type, broken by hand at about `chars` letters a line. */
function para(x: number, y: number, s: string, chars: number, o: TextOpts & { lead?: number } = {}): { svg: string; end: number } {
  const words = s.split(' ');
  const rows: string[] = [];
  let row = '';
  for (const w of words) {
    if ((row + ' ' + w).trim().length > chars) { rows.push(row.trim()); row = w; } else row += ' ' + w;
  }
  if (row.trim()) rows.push(row.trim());
  const lead = o.lead ?? (o.size ?? 6) * 1.32;
  return { svg: rows.map((t, i) => txt(x, y + i * lead, t, o)).join(''), end: y + (rows.length - 1) * lead };
}

/** A ruled box: one rule, or a heavy rule with a fine one inside it, the way plates are bordered. */
function ruled(x: number, y: number, w: number, h: number, o: { double?: boolean; fill?: string; width?: number } = {}): string {
  let out = `<rect x="${n2(x)}" y="${n2(y)}" width="${n2(w)}" height="${n2(h)}" fill="${o.fill ?? 'none'}" stroke="${PRINT}" stroke-width="${o.width ?? 0.7}"/>`;
  if (o.double) out += `<rect x="${n2(x + 1.7)}" y="${n2(y + 1.7)}" width="${n2(w - 3.4)}" height="${n2(h - 3.4)}" fill="none" stroke="${PRINT}" stroke-width="0.3"/>`;
  return out;
}

/** A shadow laid in hatching under and to the right of a box, so it stands off the page like a raised slip. */
function hatchShadow(x: number, y: number, w: number, h: number, r: Rand, off = 1.6): string {
  const inside = (px: number, py: number) => px > x + off && px < x + w + off && py > y + off && py < y + h + off && !(px < x + w && py < y + h);
  return lines(fill(inside, [x, y, w + off + 1, h + off + 1], 45, 0.62, { r }), 0.28, PRINT);
}

/** A printer's fist pointing right, `s` long. */
function manicule(x: number, y: number, s: number, r: Rand, flip = false): string {
  const P = (u: number, v: number) => pt(x + (flip ? -u : u) * s, y + v * s);
  const hand = [P(-0.95, -0.3), P(-0.5, -0.36), P(-0.22, -0.24), P(0.74, -0.22), P(0.84, -0.13), P(0.74, -0.04), P(-0.12, -0.04), P(-0.1, 0.06), P(-0.2, 0.14), P(-0.3, 0.17), P(-0.34, 0.25), P(-0.52, 0.3), P(-0.95, 0.3)];
  const cuff = [P(-1.28, -0.38), P(-0.97, -0.38), P(-0.97, 0.38), P(-1.28, 0.38)];
  let out = `<path d="${poly(hand, true)}" fill="${MARK}"/>`;
  out += lines(fill(inPoly(hand), [x - s * 1.3, y - s * 0.5, s * 2.6, s], 30, Math.max(0.45, s * 0.12), { r, keep: (_px, py) => py > y - s * 0.05 }), Math.max(0.18, s * 0.025), PRINT);
  out += solid(pen([...hand, hand[0]], Math.max(0.35, s * 0.06), { profile: EVEN, straight: true, min: 0.7, r }), PRINT);
  out += solid(poly(cuff, true), PRINT);
  out += lines(curve([P(-0.6, -0.33), P(-0.42, -0.18), P(-0.22, -0.08)]), Math.max(0.22, s * 0.035), PRINT);
  out += lines(`M${n2(P(-0.3, 0.06).x)} ${n2(P(-0.3, 0.06).y)}L${n2(P(-0.55, 0.08).x)} ${n2(P(-0.55, 0.08).y)}M${n2(P(-0.45, 0.19).x)} ${n2(P(-0.45, 0.19).y)}L${n2(P(-0.7, 0.2).x)} ${n2(P(-0.7, 0.2).y)}`, Math.max(0.2, s * 0.03), PRINT);
  return out;
}

/** A key on the page: a printed slip, ruled twice, raised off the leaf by a hatched shadow. */
function key(x: number, y: number, w: number, h: number, label: string, r: Rand, o: { size?: number; price?: string; primary?: boolean; fist?: boolean } = {}): string {
  const size = o.size ?? h * 0.42;
  let out = hatchShadow(x, y, w, h, r);
  out += ruled(x, y, w, h, { double: true, fill: MARK, width: o.primary ? 1.1 : 0.7 });
  const cy = y + h / 2 + size * 0.34;
  // A diamond at either end, as the slips are printed.
  const dia = (dx: number) => `<path d="M${n2(dx)} ${n2(y + h / 2 - 1.1)}l1.1 1.1l-1.1 1.1l-1.1 -1.1z" fill="${PRINT}"/>`;
  out += dia(x + 4.2) + dia(x + w - 4.2);
  if (o.price) {
    out += txt(x + 8, cy, label, { font: FELL_SC, size, ls: 0.4 });
    out += txt(x + w - 8, cy + size * 0.06, o.price, { font: BOD, size: size * 1.25, anchor: 'end', weight: 500 });
  } else {
    out += txt(x + w / 2, cy, label, { font: FELL_SC, size, anchor: 'middle', ls: 0.4 });
  }
  if (o.fist) out += manicule(x - 3, y + h / 2, h * 0.62, r, false);
  return out;
}

/** A small caption above a panel's corner, the way a figure is numbered. */
const fig = (x: number, y: number, n: string) => txt(x, y, `Fig. ${n}.`, { italic: true, size: 4.6, anchor: 'end' });

/** Brown spots where the paper has aged, a few only. */
function foxing(r: Rand): string {
  let d = '';
  for (let i = 0; i < 6; i++) {
    const edge = r() < 0.7;
    const x = edge ? (r() < 0.5 ? 2 + r() * 9 : SW - 2 - r() * 9) : 20 + r() * (SW - 40);
    const y = 6 + r() * (SH - 12);
    d += stipple(x, y, 1.4 + r() * 2.4, 1.2 + r() * 2.4, 6 + Math.floor(r() * 9), r, 1.8);
  }
  return dots(d, 0.6, '#a9824f', ' opacity="0.35"');
}

/** One screen as one leaf: the paper, the impression of the plate, the picture and its number. */
function leafOf(id: string, no: string, label: string, body: string, r: Rand, foot?: string): string {
  return `<svg class="screen" id="${id}" viewBox="0 0 ${SW} ${SH}" role="img" aria-label="${esc(label)}">
<rect width="${SW}" height="${SH}" fill="${LEAF}"/>
${foxing(r)}
<rect x="4.5" y="4.5" width="${SW - 9}" height="${SH - 9}" rx="3" fill="${MARK}" stroke="#b9a274" stroke-width="0.55"/>
<path d="M5.7 ${SH - 6}V7.4Q5.7 5.7 7.4 5.7H${SW - 6}" fill="none" stroke="#f8f1de" stroke-width="0.7" opacity="0.9"/>
<g color="${PRINT}">${body}</g>
${txt(SW - 14, 13.4, `Pl. ${no}.`, { italic: true, size: 6.2, anchor: 'end' })}
${foot ?? ''}
</svg>`;
}

/* ───────────── stones ───────────── */

type Tint = 'red' | 'blue' | 'green' | 'gold';
const TINT: Record<Tint, string> = { red: PIGMENT.vermilion, blue: PIGMENT.lapis, green: PIGMENT.verdigris, gold: PIGMENT.gilt };

function stoneOutline(tint: Tint, cx: number, cy: number, rad: number, flat: number): Pt[] {
  const P = (x: number, y: number) => pt(cx + x * rad, cy + y * rad * flat);
  if (tint === 'blue') {
    const c = 0.36;
    return [P(-1 + c, -1), P(1 - c, -1), P(1, -1 + c), P(1, 1 - c), P(1 - c, 1), P(-1 + c, 1), P(-1, 1 - c), P(-1, -1 + c)].map((p) => pt(cx + (p.x - cx) * 0.9, cy + (p.y - cy) * 0.9));
  }
  if (tint === 'green') return Array.from({ length: 6 }, (_, i) => P(Math.cos(((i * 60 - 90) * Math.PI) / 180), Math.sin(((i * 60 - 90) * Math.PI) / 180)));
  return arcPts(cx, cy, rad, rad * flat, 0, 360, 40).slice(0, -1);
}

/**
 * A stone: knocked out of whatever is behind it, washed thin with its color, then cut in its
 * tincture's hatching, which swells toward the shadowed side and leaves a lit crescent bare. Its
 * shadow falls down and to the right in close slanting lines.
 */
function stone(cx: number, cy: number, rad: number, tint: Tint, r: Rand, o: { flat?: number; mark?: 'dots' | 'mask' | 'ring' | 'glass'; shadow?: boolean } = {}): string {
  const flat = o.flat ?? 1;
  const shape = stoneOutline(tint, cx, cy, rad, flat);
  const inside = inPoly(shape);
  const box: [number, number, number, number] = [cx - rad - 1, cy - rad * flat - 1, rad * 2 + 2, rad * 2 * flat + 2];
  let out = '';
  if (o.shadow !== false) {
    const sh = inEllipse(cx + rad * 0.32, cy + rad * flat * 0.42 + rad * 0.12, rad * 1.02, rad * flat * 0.86);
    out += lines(fill((x, y) => sh(x, y) && !inside(x, y), [cx - rad, cy - rad, rad * 2.6, rad * 2.4], 135, Math.max(0.5, rad * 0.075), { r }), 0.3, PRINT);
  }
  out += `<path d="${poly(shape, true)}" fill="${MARK}"/>`;
  out += `<path d="${poly(shape, true)}" fill="${TINT[tint]}" opacity="0.62"/>`;
  const lit = inEllipse(cx - rad * 0.42, cy - rad * flat * 0.42, rad * 0.32, rad * flat * 0.24);
  const tone = (x: number, y: number) => {
    if (!inside(x, y) || lit(x, y)) return 0;
    const d = ((x - cx) / rad + (y - cy) / (rad * flat)) * 0.5;
    return 0.32 + 0.5 * smooth(-0.8, 0.9, d);
  };
  const gap = Math.max(0.62, rad * 0.16);
  if (tint === 'gold') {
    out += dots(stipple(cx + rad * 0.2, cy + rad * flat * 0.2, rad * 0.85, rad * flat * 0.85, Math.round(rad * rad * 1.4), r, 1.1), Math.max(0.35, rad * 0.06), PRINT);
  } else {
    const angle = tint === 'red' ? 90 : tint === 'blue' ? 0 : 45;
    out += toneLines(box, angle, gap, tone, { r: sub(r), max: gap * 0.62, min: 0.16, wave: 0.04 });
  }
  // Facet rules inside the cut stones: an inner bevel.
  if (tint === 'blue' || tint === 'green') {
    const inner = shape.map((p) => pt(cx + (p.x - cx) * 0.7, cy + (p.y - cy) * 0.7));
    out += lines(poly([...inner, inner[0]]), Math.max(0.22, rad * 0.035), PRINT);
  }
  out += solid(pen([...shape, shape[0], shape[1]], Math.max(0.6, rad * 0.13), { profile: EVEN, straight: tint !== 'red' && tint !== 'gold', min: 0.6, r }), PRINT);
  // Its inscription, cut into the face and filled with paper.
  const m = o.mark;
  if (m === 'dots') for (const dx of [-0.32, 0, 0.32]) out += `<circle cx="${n2(cx + dx * rad)}" cy="${n2(cy)}" r="${n2(rad * 0.1)}" fill="${MARK}" stroke="${PRINT}" stroke-width="${n2(rad * 0.03)}"/>`;
  if (m === 'mask') out += `<path d="M${n2(cx - rad * 0.48)} ${n2(cy - rad * 0.1)}q${n2(rad * 0.48)} ${n2(-rad * 0.22)} ${n2(rad * 0.96)} 0q${n2(-rad * 0.1)} ${n2(rad * 0.42)} ${n2(-rad * 0.48)} ${n2(rad * 0.2)}q${n2(-rad * 0.38)} ${n2(rad * 0.22)} ${n2(-rad * 0.48)} ${n2(-rad * 0.2)}z" fill="${MARK}" stroke="${PRINT}" stroke-width="${n2(rad * 0.04)}"/><circle cx="${n2(cx - rad * 0.22)}" cy="${n2(cy - rad * 0.02)}" r="${n2(rad * 0.08)}" fill="${PRINT}"/><circle cx="${n2(cx + rad * 0.22)}" cy="${n2(cy - rad * 0.02)}" r="${n2(rad * 0.08)}" fill="${PRINT}"/>`;
  if (m === 'ring') out += `<circle cx="${n2(cx)}" cy="${n2(cy)}" r="${n2(rad * 0.34)}" fill="none" stroke="${MARK}" stroke-width="${n2(rad * 0.16)}"/><circle cx="${n2(cx)}" cy="${n2(cy)}" r="${n2(rad * 0.34)}" fill="none" stroke="${PRINT}" stroke-width="${n2(rad * 0.04)}"/>`;
  if (m === 'glass') out += `<ellipse cx="${n2(cx)}" cy="${n2(cy - rad * 0.12)}" rx="${n2(rad * 0.26)}" ry="${n2(rad * 0.34)}" fill="${MARK}" stroke="${PRINT}" stroke-width="${n2(rad * 0.05)}"/><path d="M${n2(cx)} ${n2(cy + rad * 0.22)}v${n2(rad * 0.36)}" stroke="${PRINT}" stroke-width="${n2(rad * 0.09)}"/>`;
  return out;
}

/* ───────────── I. The study ───────────── */

function study(): string {
  const r = rand(hash('pw-study'));
  const B = { x: 14, y: 17, w: 452, h: 262 };
  const BR = B.x + B.w;
  const BB = B.y + B.h;
  const DADO = 122;
  const TABLE = 178;
  const flame = pt(410, 166);
  let out = '';

  // ── Places where the wall is hidden by something, so its tone stops there.
  const CART = { x: 158, y: 24, w: 164, h: 102 };
  const inCart = (x: number, y: number) => x > CART.x - 2 && x < CART.x + CART.w + 2 && y > CART.y - 2 && y < CART.y + CART.h + 2;
  const winC = pt(410, 66);
  const winR = 34;
  const winBottom = 116;
  const winShape: Pt[] = [...arcPts(winC.x, winC.y, winR, winR, 180, 360, 30), pt(winC.x + winR, winBottom), pt(winC.x - winR, winBottom)];
  const inWin = inPoly(winShape);
  const winOuter: Pt[] = [...arcPts(winC.x, winC.y, winR + 4, winR + 4, 180, 360, 30), pt(winC.x + winR + 4, winBottom + 2), pt(winC.x - winR - 4, winBottom + 2)];
  const inWinOuter = inPoly(winOuter);

  // ── The wall: printed paper with moths on it, upright lines darkening away from the candle.
  const light = (x: number, y: number) => 0.28 + 0.72 * smooth(22, 170, Math.hypot((x - flame.x) * 0.9, (y - flame.y) * 1.1));
  const wallTone = (x: number, y: number) => {
    if (inCart(x, y) || inWinOuter(x, y)) return 0;
    const v = 0.52 + 0.22 * (1 - smooth(B.y, B.y + 40, y)) + 0.16 * (1 - smooth(B.x, B.x + 70, x));
    return v * light(x, y);
  };
  out += toneLines([B.x - 1, B.y - 1, B.w + 2, DADO - B.y + 1], 90, 1.45, wallTone, { r: sub(r), wave: 0.12 });
  // The moths, printed in the paper in rows.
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
  out += solid(moths, PRINT, ' opacity="0.42"');
  // A picture rail under the ceiling.
  out += lines(`M${B.x} ${B.y + 5}H${BR}`, 0.5, PRINT);

  // ── The dado: panelled wood below the rail, darker, its panels moulded.
  out += toneLines([B.x - 1, DADO, B.w + 2, TABLE - DADO], 90, 1.15, (x, y) => 0.8 * light(x, y) + 0.1, { r: sub(r), wave: 0.3 });
  out += solid(pen([pt(B.x - 1, DADO), pt(BR + 1, DADO)], 2.2, { profile: EVEN, straight: true, r }), PRINT);
  out += lines(`M${B.x} ${DADO + 3}H${BR}`, 0.45, PRINT);
  for (let px = B.x + 8; px < BR - 30; px += 58) {
    const x0 = px;
    const x1 = px + 48;
    const y0 = DADO + 9;
    const y1 = TABLE - 6;
    out += `<rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}" fill="none" stroke="${MARK}" stroke-width="0.9" opacity="0.8"/>`;
    out += solid(pen([pt(x1, y0), pt(x1, y1), pt(x0, y1)], 0.9, { profile: EVEN, straight: true, min: 0.8, r }), PRINT);
  }

  // ── The window: an arch onto the town at night, the moon up.
  out += `<path d="${poly(winOuter, true)}" fill="${MARK}"/>`;
  const skyTone = (x: number, y: number) => {
    if (!inWin(x, y)) return 0;
    if (Math.hypot(x - 392, y - 85) < 8.5) return 0;
    return 0.95 - 0.25 * smooth(winC.y - winR, winBottom, y);
  };
  out += toneRows(rowsBetween(winC.y - winR, winBottom, 1.05, 1.5, sub(r)), winC.x - winR, winC.x + winR, skyTone, { r: sub(r), step: 0.6 });
  out += solid(pen(arcPts(392, 85, 6.6, 6.6, 0, 360, 30), 0.5, { profile: EVEN, min: 0.8, r }), PRINT);
  out += lines(curve(arcPts(394, 83, 2, 1.4, 0, 360, 10)), 0.3, PRINT);
  for (const [sx, sy, ss] of [[392, 48, 1.8], [438, 66, 1.4], [400, 62, 1.2], [426, 46, 1.6], [420, 84, 1.1], [404, 40, 1.3]] as const) out += star(sx, sy, ss, sub(r), 4, MARK);
  // The roofs and a chimney, with one lit window.
  const ib = winBottom;
  const roofs: Pt[] = [pt(376, ib - 12), pt(384, ib - 20), pt(392, ib - 12), pt(396, ib - 12), pt(396, ib - 26), pt(400, ib - 26), pt(400, ib - 16), pt(410, ib - 16), pt(418, ib - 24), pt(426, ib - 16), pt(434, ib - 16), pt(434, ib - 22), pt(437, ib - 22), pt(437, ib - 14), pt(445, ib - 14), pt(445, ib), pt(375, ib)];
  out += `<path d="${poly(roofs, true)}" fill="${PRINT}"/>`;
  out += `<rect x="415.5" y="${ib - 12}" width="3.2" height="4" fill="${MARK}"/>`;
  out += smoke(435.5, ib - 23, 14, sub(r), 0.7).replace(/fill="[^"]+"/, `fill="${MARK}"`);
  // The glazing: an upright, a cross-bar, the fan of the arch.
  let bars = `M${winC.x} ${winC.y - winR}V${ib}M${winC.x - winR} ${winC.y + 8}H${winC.x + winR}`;
  for (const a of [210, 240, 300, 330]) {
    const rad = (a * Math.PI) / 180;
    bars += `M${winC.x} ${winC.y}L${n2(winC.x + Math.cos(rad) * winR)} ${n2(winC.y + Math.sin(rad) * winR)}`;
  }
  out += lines(bars, 1.4, PRINT);
  out += lines(curve(arcPts(winC.x, winC.y, 8, 8, 180, 360, 10)), 1.2, PRINT);
  out += solid(pen([...winShape, winShape[0]], 1.4, { profile: EVEN, straight: true, min: 0.85, r }), PRINT);
  out += lines(poly([...winOuter, winOuter[0]]), 0.5, PRINT);
  // The sill, and on it a telescope trained on something that is not the moon.
  out += solid(pen([pt(winC.x - winR - 8, ib + 3), pt(winC.x + winR + 8, ib + 3)], 3, { profile: EVEN, straight: true, r }), PRINT);
  out += solid(pen([pt(386, ib - 1), pt(406, ib - 9)], 2.6, { profile: (t) => 0.65 + t * 0.35, straight: true, r }), PRINT);
  out += lines(`M397 ${ib - 5}l-4 ${6}M397 ${ib - 5}l1 ${6}M397 ${ib - 5}l5 ${5.6}`, 0.45, PRINT);
  out += lines(`M406.5 ${ib - 9.2}l3.2 -1.3`, 1.4, PRINT);

  // ── A silhouette in an oval frame, of somebody seen from behind.
  const ov = pt(345, 50);
  out += `<ellipse cx="${ov.x}" cy="${ov.y}" rx="12.5" ry="16" fill="${MARK}"/>`;
  out += lines(fill(inEllipse(ov.x, ov.y, 12.5, 16), [ov.x - 13, ov.y - 17, 26, 34], 90, 0.7, { r, keep: (x, y) => !inEllipse(ov.x, ov.y, 9.6, 13)(x, y) }), 0.42, PRINT);
  out += `<ellipse cx="${ov.x}" cy="${ov.y}" rx="9.6" ry="13" fill="${MARK}" stroke="${PRINT}" stroke-width="0.4"/>`;
  out += `<path d="M${ov.x - 7.4} ${ov.y + 12.4}q0 -7 4.4 -8.2q-2.8 -2 -2.8 -5.6q0 -5.4 5.8 -5.6q5.8 0.2 5.8 5.6q0 3.6 -2.8 5.6q4.4 1.2 4.4 8.2z" fill="${PRINT}"/>`;
  out += `<path d="M${ov.x - 5.6} ${ov.y - 3.4}l-1.4 -0.6l0.2 2.2zM${ov.x + 5.6} ${ov.y - 3.4}l1.4 -0.6l-0.2 2.2z" fill="${PRINT}"/>`;
  out += solid(pen(arcPts(ov.x, ov.y, 12.5, 16, 0, 360, 36), 1.1, { profile: EVEN, min: 0.8, r }), PRINT);
  out += lines(`M${ov.x} ${ov.y - 16}L${ov.x - 5} ${B.y + 5}M${ov.x} ${ov.y - 16}L${ov.x + 5} ${B.y + 5}`, 0.35, PRINT);

  // ── The shelves on the left: books, a bell jar, a jar of stones, the glass.
  const shelf = (y: number, x0: number, x1: number) => {
    let s = `<rect x="${x0}" y="${y}" width="${x1 - x0}" height="4" fill="${MARK}"/>`;
    s += toneLines([x0, y, x1 - x0, 4], 0, 0.8, (_x, yy) => (yy > y + 1.6 ? 0.7 : 0.15), { r: sub(r) });
    s += solid(pen([pt(x0, y), pt(x1, y), pt(x1, y + 4), pt(x0, y + 4), pt(x0, y)], 0.6, { profile: EVEN, straight: true, min: 0.8, r }), PRINT);
    for (const bx of [x0 + 10, x1 - 12]) s += solid(poly([pt(bx, y + 4), pt(bx + 3, y + 4), pt(bx + 3, y + 13), pt(bx - 6, y + 4)], true), PRINT);
    return s;
  };
  // Shelf one.
  const S1 = 64;
  const books1: [number, number, number, number][] = [[20, 6.5, 32, 0], [27, 5, 28, 0], [32.5, 7.5, 34, 0], [40.5, 5.5, 26, 0], [46.5, 6, 30, 0], [53, 4.5, 24, 0], [58, 7, 33, 0], [66, 5.5, 22, 5]];
  for (const [x, w, h, lean] of books1) {
    out += `<path d="${poly([pt(x, S1), pt(x + lean, S1 - h), pt(x + w + lean, S1 - h), pt(x + w, S1)], true)}" fill="${MARK}"/>`;
    out += book(x, S1, w, h, sub(r), { standing: true, bands: 2, lean });
  }
  // A bell jar over something small and stuffed.
  out += `<path d="M84 ${S1}V${S1 - 20}q0 -11 10 -11q10 0 10 11V${S1}z" fill="${MARK}"/>`;
  out += solid(pen([pt(84, S1), pt(84, S1 - 20), ...arcPts(94, S1 - 20, 10, 11, 180, 360, 12), pt(104, S1)], 0.6, { profile: EVEN, min: 0.7, r }), PRINT);
  out += lines(curve([pt(87, S1 - 18), pt(87.5, S1 - 25), pt(90, S1 - 28)]), 0.5, MARK);
  out += lines(curve([pt(87.4, S1 - 18), pt(87.9, S1 - 25), pt(90.4, S1 - 28.4)]), 0.25, PRINT);
  // A bird inside, standing on a twig, looking the other way.
  out += solid(poly(spline([pt(90, S1 - 7), pt(92, S1 - 13), pt(97, S1 - 14), pt(100, S1 - 11), pt(97, S1 - 7)], 3), true), PRINT);
  out += `<circle cx="91.2" cy="${S1 - 13.4}" r="2.4" fill="${PRINT}"/><path d="M89 ${S1 - 13.6}l-2 0.4l2 0.8z" fill="${PRINT}"/>`;
  out += lines(`M88 ${S1 - 3}H101M94 ${S1 - 7}V${S1 - 3}M96 ${S1 - 7}V${S1 - 3}`, 0.4, PRINT);
  out += lines(`M82 ${S1 - 1}H106`, 1.2, PRINT);
  // An armillary sphere.
  const arm = pt(124, S1 - 16);
  out += `<circle cx="${arm.x}" cy="${arm.y}" r="10" fill="${MARK}"/>`;
  out += solid(pen(arcPts(arm.x, arm.y, 10, 10, 0, 360, 30), 0.8, { profile: EVEN, min: 0.8, r }) + pen(arcPts(arm.x, arm.y, 10, 3.4, 0, 360, 24), 0.5, { profile: EVEN, min: 0.8, r }) + pen(arcPts(arm.x, arm.y, 3.6, 10, 0, 360, 24), 0.5, { profile: EVEN, min: 0.8, r }), PRINT);
  out += lines(`M${arm.x - 7} ${arm.y + 7}L${arm.x + 7} ${arm.y - 7}`, 0.5, PRINT);
  out += `<circle cx="${arm.x}" cy="${arm.y}" r="2" fill="${PRINT}"/>`;
  out += solid(pen([pt(arm.x, arm.y + 10), pt(arm.x, S1 - 2)], 1.4, { profile: EVEN, straight: true, r }) + pen([pt(arm.x - 5, S1 - 0.8), pt(arm.x + 5, S1 - 0.8)], 1.6, { profile: EVEN, straight: true, r }), PRINT);
  out += shelf(S1, B.x - 1, 150);
  // Shelf two: books lying, a jar of stones, the glass.
  const S2 = 110;
  out += `<path d="${poly([pt(20, S2), pt(46, S2), pt(46, S2 - 14), pt(20, S2 - 14)], true)}" fill="${MARK}"/>`;
  out += book(20, S2, 24, 5, sub(r)) + book(22, S2 - 5, 20, 4.6, sub(r)) + book(19, S2 - 9.6, 23, 4.4, sub(r));
  // The jar: glass, a waxed lid, a label, and stones of all three colors.
  const jar = { x: 60, w: 26, top: S2 - 30 };
  out += `<rect x="${jar.x}" y="${jar.top}" width="${jar.w}" height="30" rx="4" fill="${MARK}"/>`;
  const jr = sub(r);
  const jarStones: [number, number, Tint][] = [[66, S2 - 5, 'red'], [73, S2 - 5, 'blue'], [80, S2 - 5, 'green'], [69.5, S2 - 11, 'green'], [76.5, S2 - 11, 'red'], [72.5, S2 - 17, 'blue'], [79.5, S2 - 16.5, 'red'], [65.5, S2 - 16.5, 'blue']];
  for (const [x, y, t] of jarStones) out += stone(x, y, 3.2, t, jr, { shadow: false });
  out += solid(pen([pt(jar.x + 2, jar.top + 4), pt(jar.x + 1, S2 - 3), pt(jar.x + 4, S2), pt(jar.x + jar.w - 4, S2), pt(jar.x + jar.w - 1, S2 - 3), pt(jar.x + jar.w - 2, jar.top + 4)], 0.7, { profile: EVEN, min: 0.8, r }), PRINT);
  out += `<rect x="${jar.x + 1}" y="${jar.top - 4}" width="${jar.w - 2}" height="5" fill="${MARK}"/>`;
  out += toneLines([jar.x + 1, jar.top - 4, jar.w - 2, 5], 90, 0.8, () => 0.6, { r: sub(r) });
  out += lines(poly([pt(jar.x + 1, jar.top - 4), pt(jar.x + jar.w - 1, jar.top - 4), pt(jar.x + jar.w - 1, jar.top + 1), pt(jar.x + 1, jar.top + 1)], true), 0.6, PRINT);
  out += lines(curve([pt(jar.x + 4, jar.top + 6), pt(jar.x + 3.5, jar.top + 14), pt(jar.x + 4.5, S2 - 8)]), 0.9, MARK);
  // The glass on the end, nearly run.
  out += hourglass(108, S2, 26, sub(r), 0.08, 0.86);
  // A skull with a candle stub on it, as every study is obliged to have.
  const sk = pt(134, S2 - 8);
  out += `<path d="M${sk.x - 8} ${sk.y + 1}q0 -10 8 -10q8 0 8 10q0 3 -2 4v3h-12v-3q-2 -1 -2 -4z" fill="${MARK}"/>`;
  out += toneLines([sk.x - 9, sk.y - 10, 18, 18], 90, 0.7, (x, y) => (inEllipse(sk.x, sk.y - 1, 8, 9)(x, y) && x > sk.x + 1.5 ? 0.45 : 0), { r: sub(r) });
  out += lines(`M${sk.x - 8} ${sk.y + 1}q0 -10 8 -10q8 0 8 10q0 3 -2 4v3h-12v-3q-2 -1 -2 -4z`, 0.7, PRINT);
  out += `<ellipse cx="${sk.x - 3.2}" cy="${sk.y}" rx="2.4" ry="2.2" fill="${PRINT}"/><ellipse cx="${sk.x + 3.2}" cy="${sk.y}" rx="2.4" ry="2.2" fill="${PRINT}"/><path d="M${sk.x} ${sk.y + 2}l-1 2.4h2z" fill="${PRINT}"/>`;
  out += lines(`M${sk.x - 3.6} ${sk.y + 5.4}v2.6M${sk.x - 1.2} ${sk.y + 5.4}v2.6M${sk.x + 1.2} ${sk.y + 5.4}v2.6M${sk.x + 3.6} ${sk.y + 5.4}v2.6`, 0.35, PRINT);
  const stub = candle(sk.x + 1, sk.y - 9.6, 5, 3.2, sub(r), { flame: false, smoke: true, drips: 2 });
  out += `<rect x="${sk.x - 0.6}" y="${sk.y - 14}" width="3.2" height="5" fill="${MARK}"/>` + stub.ink;
  out += shelf(S2, B.x - 1, 150);

  // ── The title, printed on a board hung from two chains, as a title page is set.
  const C = CART;
  for (const cx of [C.x + 20, C.x + C.w - 20]) {
    let links = '';
    for (let y = B.y; y < C.y; y += 3.4) links += `M${cx - 0.9} ${n2(y)}h1.8v2.6h-1.8z`;
    out += lines(links, 0.45, PRINT);
  }
  const ch = 7;
  const board: Pt[] = [pt(C.x + ch, C.y), pt(C.x + C.w - ch, C.y), pt(C.x + C.w, C.y + ch), pt(C.x + C.w, C.y + C.h - ch), pt(C.x + C.w - ch, C.y + C.h), pt(C.x + ch, C.y + C.h), pt(C.x, C.y + C.h - ch), pt(C.x, C.y + ch)];
  out += hatchShadow(C.x, C.y, C.w, C.h, r, 2.4);
  out += `<path d="${poly(board, true)}" fill="${MARK}"/>`;
  // Rays behind the title, drawn the old way, alternate long and short.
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
    for (let k = 0; k <= steps; k++) {
      const rr = r0 + ((r1 - r0) * k) / steps;
      const p = pt(sun.x + Math.cos(rad) * rr * 1.4, sun.y + Math.sin(rad) * rr * 0.7);
      if (inner(p.x, p.y)) run.push(p);
      else if (run.length) break;
    }
    if (run.length > 1) rays += pen(run, i % 2 ? 0.55 : 0.8, { profile: TAPER, min: 0.05, straight: true, r });
    run = [];
  }
  out += solid(rays, PRINT, ' opacity="0.55"');
  out += solid(pen([...board, board[0], board[1]], 1.6, { profile: EVEN, straight: true, min: 0.85, r }), PRINT);
  const board2 = board.map((p) => pt(C.x + C.w / 2 + (p.x - C.x - C.w / 2) * 0.955, C.y + C.h / 2 + (p.y - C.y - C.h / 2) * 0.93));
  out += lines(poly([...board2, board2[0]]), 0.35, PRINT);
  out += txt(240, 64, 'NINEFOLD', { font: FELL_SC, size: 22, anchor: 'middle', ls: 1.2, knock: 4 });
  out += txt(240, 77, 'being a solitaire of mills, in nine Measures', { italic: true, size: 5.6, anchor: 'middle', knock: 2 });
  out += lines(`M${C.x + 32} 82.4H${240 - 5}M${240 + 5} 82.4H${C.x + C.w - 32}`, 0.4, PRINT) + `<path d="M240 80.4l2 2l-2 2l-2 -2z" fill="${PRINT}"/>`;
  // The menu, set as a table of contents.
  const entry = (y: number, label: string, page: string, size: number, x0: number) => {
    let e = txt(x0, y, label, { font: FELL_SC, size, ls: 0.3 });
    e += txt(C.x + C.w - 14, y, page, { font: FELL, size: size * 0.9, anchor: 'end', italic: true });
    const w = label.length * size * 0.56;
    let leaders = '';
    for (let x = x0 + w + 3; x < C.x + C.w - 14 - page.length * size * 0.5 - 2; x += 2.2) leaders += `M${n2(x)} ${n2(y - 0.6)}h0.01`;
    e += lines(leaders, 0.55, PRINT);
    return e;
  };
  out += entry(95, 'A New Attempt', 'I.', 8.4, C.x + 24);
  out += manicule(C.x + 14.5, 92.2, 8.6, sub(r));
  out += entry(107.5, 'The Codex', 'II.', 6.8, C.x + 24);
  out += entry(118.5, 'Settings', 'III.', 6.8, C.x + 24);

  // ── The table: boards running across, darker away from the candle.
  out += toneRows(rowsBetween(TABLE + 1, BB + 1, 1.0, 1.7, sub(r)), B.x - 1, BR + 1, (x, y) => (0.24 + 0.62 * smooth(30, 210, Math.hypot((x - flame.x) * 0.7, (y - 236) * 1.4))) * (0.82 + 0.18 * smooth(TABLE, BB, y)), { r: sub(r), step: 0.8, wave: 0.5 });
  out += solid(pen([pt(B.x - 1, TABLE), pt(BR + 1, TABLE)], 1.6, { profile: EVEN, straight: true, r }), PRINT);
  let seams = '';
  for (const sy of [208, 246]) seams += `M${B.x} ${sy}H${BR}`;
  out += lines(seams, 0.5, PRINT);
  // Tallies scratched into the edge: Attempts, counted by somebody.
  let tally = '';
  for (let g = 0; g < 7; g++) {
    const gx = 24 + g * 13;
    for (let k = 0; k < 4; k++) tally += `M${gx + k * 2.2} 185l0.3 7`;
    if (g < 6) tally += `M${gx - 1} 191.4L${gx + 8} 185.6`;
  }
  out += lines(tally, 0.5, PRINT);

  // ── The baize, and the board on it, seen at a slant.
  const proj = (u: number, v: number) => {
    const t = (v + 1) / 2;
    const half = 52 + t * 20;
    return pt(240 + u * half, 196 + t * 72);
  };
  const baize: Pt[] = [pt(166, 186), pt(314, 186), pt(338, 284), pt(142, 284)];
  out += `<path d="${poly(baize, true)}" fill="${MARK}"/>`;
  out += `<path d="${poly(baize, true)}" fill="${PIGMENT.verdigris}" opacity="0.5"/>`;
  out += toneLines([140, 186, 200, 100], 60, 1.1, (x, y) => (inPoly(baize)(x, y) ? 0.22 + 0.2 * smooth(186, 280, y) : 0), { r: sub(r) });
  out += lines(poly([baize[0], baize[1], baize[2]]) + poly([baize[0], baize[3]]), 0.6, PRINT);
  const o = 1.13;
  const frame: Pt[] = [proj(-o, -o), proj(o, -o), proj(o, o), proj(-o, o)];
  const face: Pt[] = [proj(-o, o), proj(o, o), pt(proj(o, o).x, proj(o, o).y + 4), pt(proj(-o, o).x, proj(-o, o).y + 4)];
  out += lines(fill((x, y) => inPoly([pt(face[0].x + 2, face[0].y + 3), pt(face[1].x + 4, face[1].y + 3), pt(face[1].x + 6, face[1].y + 9), pt(face[0].x + 2, face[0].y + 9)])(x, y), [150, 260, 190, 20], 30, 0.6, { r }), 0.35, PRINT);
  out += `<path d="${poly(face, true)}" fill="${MARK}"/>` + toneLines([150, 260, 190, 12], 0, 0.75, (x, y) => (inPoly(face)(x, y) ? 0.66 : 0), { r: sub(r) });
  out += `<path d="${poly(frame, true)}" fill="${MARK}"/>`;
  const inner2: Pt[] = [proj(-1, -1), proj(1, -1), proj(1, 1), proj(-1, 1)];
  out += toneLines([150, 188, 190, 84], 0, 0.9, (x, y) => (inPoly(frame)(x, y) && !inPoly(inner2)(x, y) ? 0.5 : 0), { r: sub(r), wave: 0.3 });
  out += solid(pen([...frame, frame[0], frame[1]], 0.9, { profile: EVEN, straight: true, min: 0.85, r }) + pen([...face.slice(1), face[0]], 0.7, { profile: EVEN, straight: true, min: 0.85, r }), PRINT);
  out += lines(poly([...inner2, inner2[0]]), 0.5, PRINT);
  const mb = millBoard(0, 0, 0.86);
  const P = mb.points.map((p) => proj(p.x, p.y));
  let grooves = '';
  for (const [a, b] of mb.lines) grooves += pen([P[a], P[b]], 0.75, { profile: EVEN, straight: true, min: 0.8, r });
  out += solid(grooves, PRINT);
  for (const p of P) out += `<ellipse cx="${n2(p.x)}" cy="${n2(p.y)}" rx="1.9" ry="1.35" fill="${PRINT}"/>`;
  const placed: [number, Tint][] = [[1, 'red'], [10, 'blue'], [21, 'blue'], [20, 'red'], [14, 'green'], [4, 'blue'], [6, 'green'], [0, 'red']];
  const sr = sub(r);
  for (const [i, t] of placed.sort((a, b) => P[a[0]].y - P[b[0]].y)) out += stone(P[i].x, P[i].y - 0.6, 4 + (P[i].y - 196) * 0.016, t, sr, { flat: 0.68 });
  // A fault in the board: a crack, mended with two staples.
  out += lines(curve([proj(-1.04, -0.1), proj(-0.86, -0.02), proj(-0.7, -0.12), proj(-0.55, -0.04)]), 0.45, PRINT);
  out += lines(`M${n2(proj(-0.86, -0.12).x)} ${n2(proj(-0.86, -0.12).y)}v3M${n2(proj(-0.68, -0.2).x)} ${n2(proj(-0.68, -0.2).y)}v3`, 0.9, PRINT);

  // ── The open book on the left, a quill and its well.
  const lp: Pt[] = [pt(28, 206), pt(92, 199), pt(96, 262), pt(22, 270)];
  const rp: Pt[] = [pt(92, 199), pt(152, 205), pt(158, 268), pt(96, 262)];
  const cover: Pt[] = [pt(24, 209), pt(155, 208), pt(162, 272), pt(18, 274)];
  out += `<path d="${poly(cover, true)}" fill="${MARK}"/>` + toneLines([16, 204, 150, 74], 90, 0.8, (x, y) => (inPoly(cover)(x, y) ? 0.74 : 0), { r: sub(r) });
  for (const pg of [lp, rp]) out += `<path d="${poly(pg, true)}" fill="${MARK}"/>`;
  out += toneLines([20, 198, 140, 76], 90, 0.6, (x, y) => (inPoly(lp)(x, y) || inPoly(rp)(x, y) ? 0.38 * (1 - smooth(0, 10, Math.abs(x - (92 + (y - 199) * 0.063)))) : 0), { r: sub(r) });
  out += solid(pen([...lp, lp[0]], 0.6, { profile: EVEN, straight: true, min: 0.8, r }) + pen([...rp, rp[0]], 0.6, { profile: EVEN, straight: true, min: 0.8, r }), PRINT);
  let script = '';
  for (let k = 0; k < 9; k++) {
    const y = 236 + k * 3.4;
    script += `M${n2(30 - k * 0.6)} ${n2(y + 0.4)}L${n2(88 + k * 0.4)} ${n2(y - 0.6)}`;
  }
  for (let k = 0; k < 15; k++) {
    const y = 212 + k * 3.5;
    if (k > 4 && k < 9) continue;
    script += `M${n2(100 + k * 0.3)} ${n2(y - 1)}L${n2(148 + k * 0.4)} ${n2(y + 0.4)}`;
  }
  out += lines(script, 0.32, PRINT, ' stroke-dasharray="3 0.8 5 1 2 0.9"');
  // On the left page, the board as a diagram; on the right a curve that goes somewhere unexpected.
  const dg = millBoard(60, 219, 12, -0.04);
  let dl = '';
  for (const [a, b] of dg.lines) dl += `M${n2(dg.points[a].x)} ${n2(dg.points[a].y)}L${n2(dg.points[b].x)} ${n2(dg.points[b].y)}`;
  out += lines(dl, 0.35, PRINT);
  out += `<circle cx="${n2(dg.points[0].x)}" cy="${n2(dg.points[0].y)}" r="1.2" fill="${PRINT}"/><circle cx="${n2(dg.points[1].x)}" cy="${n2(dg.points[1].y)}" r="1.2" fill="${PRINT}"/><circle cx="${n2(dg.points[2].x)}" cy="${n2(dg.points[2].y)}" r="1.2" fill="${PRINT}"/>`;
  out += lines(`M${n2(dg.points[0].x - 2)} ${n2(dg.points[0].y - 2.4)}H${n2(dg.points[2].x + 2)}`, 0.5, HAND_INK);
  out += lines(`M106 244L112 241L118 242L124 236L130 237L136 229L139 236L143 232`, 0.45, PRINT);
  out += lines(`M106 228V246H146`, 0.35, PRINT);
  // The ribbon.
  out += solid(poly([pt(94, 262), pt(97, 262), pt(98.5, 282), pt(96, 279), pt(93.5, 282)], true), PRINT);
  // The well, and the quill standing in it.
  out += `<path d="M160 197q-1 -7 2 -8h8q3 1 2 8z" fill="${PRINT}"/>` + `<ellipse cx="166" cy="189" rx="3.8" ry="1.2" fill="${MARK}" stroke="${PRINT}" stroke-width="0.5"/>`;
  const quill = [pt(166, 189), pt(150, 160), pt(134, 140)];
  let barbs = '';
  for (let k = 0; k < 20; k++) {
    const t = 0.25 + (k / 19) * 0.72;
    const q = pt(166 + (134 - 166) * t, 189 + (140 - 189) * t);
    const len = 5.6 * Math.sin(Math.PI * Math.min(1, (t - 0.2) * 1.3)) + 1;
    barbs += `M${n2(q.x)} ${n2(q.y)}l${n2(-len * 0.75)} ${n2(len * 0.35)}M${n2(q.x)} ${n2(q.y)}l${n2(len * 0.55)} ${n2(-len * 0.2)}`;
  }
  out += lines(barbs, 0.3, PRINT);
  out += solid(pen(quill, 0.9, { profile: (t) => 1 - t * 0.7, min: 0.2, r }), PRINT);

  // ── The candle, the one light in the picture.
  const stick = candlestick(flame.x, 236, 12, sub(r), 22);
  out += `<ellipse cx="${flame.x + 4}" cy="237" rx="16" ry="3.6" fill="${PRINT}" opacity="0.28"/>`;
  out += `<path d="M${flame.x - 3.6} ${stick.lip + 1}V${stick.lip - 54}h7.2V${stick.lip + 1}z" fill="${MARK}"/>`;
  const cnd = candle(flame.x, stick.lip + 1, 56, 7.2, sub(r), { flame: true, drips: 3 });
  out += stick.ink + cnd.ink;
  out += `<path d="${cnd.flame}" fill="${PIGMENT.gilt}" opacity="0.55"/>`;
  // Its ring of light on the dado is bare paper; a moth has come for it.
  out += solid(`M${flame.x + 16} ${flame.y - 8}l-3 -2.2l-0.8 2.6zM${flame.x + 16} ${flame.y - 8}l3 -2.6l0.6 2.8z`, PRINT);

  // ── An instrument with too many hands; coins; the purse.
  const ins = pt(352, 232);
  out += `<ellipse cx="${ins.x + 3}" cy="${ins.y + 4}" rx="17" ry="12" fill="${PRINT}" opacity="0.25"/>`;
  out += `<ellipse cx="${ins.x}" cy="${ins.y}" rx="16" ry="12.4" fill="${MARK}"/>`;
  out += toneLines([ins.x - 17, ins.y - 13, 34, 26], 0, 0.7, (x, y) => (inEllipse(ins.x, ins.y, 16, 12.4)(x, y) && !inEllipse(ins.x, ins.y, 13, 10)(x, y) ? 0.6 : 0), { r: sub(r) });
  out += solid(pen(arcPts(ins.x, ins.y, 16, 12.4, 0, 360, 40), 0.9, { profile: EVEN, min: 0.8, r }), PRINT);
  out += lines(curve(arcPts(ins.x, ins.y, 13, 10, 0, 360, 30)) + curve(arcPts(ins.x, ins.y, 8, 6.2, 0, 360, 24)), 0.35, PRINT);
  let ticks = '';
  for (let k = 0; k < 36; k++) {
    const a = (k * 10 * Math.PI) / 180;
    ticks += `M${n2(ins.x + Math.cos(a) * 13)} ${n2(ins.y + Math.sin(a) * 10)}L${n2(ins.x + Math.cos(a) * (k % 3 ? 11.8 : 10.8))} ${n2(ins.y + Math.sin(a) * (k % 3 ? 9.1 : 8.3))}`;
  }
  out += lines(ticks, 0.3, PRINT);
  for (const [a, l] of [[-60, 11], [200, 8], [100, 9], [20, 6]] as const) {
    const rad = (a * Math.PI) / 180;
    out += solid(pen([pt(ins.x, ins.y), pt(ins.x + Math.cos(rad) * l, ins.y + Math.sin(rad) * l * 0.78)], 0.9, { profile: (t) => 1 - t * 0.7, straight: true, min: 0.2, r }), PRINT);
  }
  out += `<circle cx="${ins.x}" cy="${ins.y}" r="1.2" fill="${PRINT}"/>`;
  out += `<path d="M${ins.x - 2.4} ${ins.y - 12.2}q2.4 -4 4.8 0" fill="none" stroke="${PRINT}" stroke-width="1"/>`;
  // Coins in a stack, and two strays.
  for (let k = 0; k < 6; k++) {
    const y = 262 - k * 2;
    out += `<ellipse cx="384" cy="${y}" rx="7" ry="2.4" fill="${MARK}" stroke="${PRINT}" stroke-width="0.5"/>`;
    out += lines(`M377 ${y}v1.4M391 ${y}v1.4`, 0.5, PRINT);
  }
  out += lines(fill(inEllipse(384, 252, 6, 2), [377, 249, 14, 6], 0, 0.6, { r, keep: (x) => x > 385 }), 0.3, PRINT);
  out += `<ellipse cx="368" cy="268" rx="5" ry="1.8" fill="${MARK}" stroke="${PRINT}" stroke-width="0.5"/><ellipse cx="398" cy="272" rx="5" ry="1.8" fill="${MARK}" stroke="${PRINT}" stroke-width="0.5"/>`;
  // The purse, tied, with a patch on it.
  const bag = spline([pt(430, 270), pt(418, 262), pt(420, 246), pt(434, 242), pt(450, 248), pt(454, 262), pt(444, 271)], 4);
  out += `<ellipse cx="438" cy="272" rx="18" ry="3" fill="${PRINT}" opacity="0.3"/>`;
  out += `<path d="${poly(bag, true)}" fill="${MARK}"/>`;
  out += toneLines([416, 238, 40, 36], 80, 0.85, (x, y) => (inPoly(bag)(x, y) ? 0.25 + 0.55 * smooth(424, 452, x + (y - 250) * 0.3) : 0), { r: sub(r), wave: 0.2 });
  out += solid(pen([...bag, bag[0]], 0.8, { profile: EVEN, min: 0.8, r }), PRINT);
  out += `<path d="M430 243l-3 -6l4 2l3 -3l1 4l5 -1l-3 5z" fill="${MARK}" stroke="${PRINT}" stroke-width="0.6"/>`;
  out += lines(`M428 244q6 2 12 -1`, 1, PRINT);
  out += `<rect x="438" y="253" width="7" height="6" fill="${MARK}" stroke="${PRINT}" stroke-width="0.4" stroke-dasharray="0.8 0.6" transform="rotate(8 441 256)"/>`;

  // ── The border, and the margin's remarks.
  const picture = `<defs><clipPath id="§study"><rect x="${B.x}" y="${B.y}" width="${B.w}" height="${B.h}"/></clipPath></defs><g clip-path="url(#§study)">${out}</g>`;
  let frameMarks = `<rect x="${B.x}" y="${B.y}" width="${B.w}" height="${B.h}" fill="none" stroke="${PRINT}" stroke-width="0.9"/>`;
  frameMarks += txt(B.x + 2, BB + 9.6, 'The Study, after dark.', { italic: true, size: 5.6 });
  const foot = marginNote('The sitter ~~declined~~ turned round.', 304, 13, rand(41), { rotate: -1.2, size: 6.4 }) + marginNote('Nobody else has a key. ~~Somebody~~ has a key.', BR - 2, BB + 10, rand(43), { anchor: 'end', rotate: 0.8, size: 7 });
  const pencil = lines(curve([pt(330, 16), pt(336, 24), pt(338, 32)]), 0.45, HAND_INK) + lines(`M338 32l-2.2 -2.4M338 32l1.2 -3`, 0.45, HAND_INK);
  return leafOf('study', 'I', 'The study: the title and the menu, drawn as an engraving', picture + frameMarks + pencil, rand(5), foot);
}

/* ───────────── II. The table ───────────── */

function table(): string {
  const r = rand(hash('pw-table'));
  let out = '';
  const L = { x: 14, w: 106 };
  const BD = { x: 127, y: 60, w: 226, h: 220 };
  const RT = { x: 360, w: 106 };

  // ── The head: the score's gauge, the title, the phenomena.
  // The score, as a gauge with a needle.
  const g = pt(42, 47);
  out += `<path d="M${g.x - 24} ${g.y}A24 24 0 0 1 ${g.x + 24} ${g.y}Z" fill="${MARK}"/>`;
  out += toneLines([g.x - 25, g.y - 25, 50, 25], 90, 0.7, (x, y) => (Math.hypot(x - g.x, y - g.y) < 24 && Math.hypot(x - g.x, y - g.y) > 20.4 && y < g.y ? 0.65 : 0), { r: sub(r) });
  out += `<path d="M${g.x - 19} ${g.y}A19 19 0 0 1 ${g.x + 19} ${g.y}" fill="none" stroke="${PIGMENT.vermilion}" stroke-width="3" stroke-dasharray="0 49 11 100" opacity="0.7"/>`;
  let gt = '';
  for (let k = 0; k <= 30; k++) {
    const a = Math.PI + (k / 30) * Math.PI;
    const l = k % 5 ? 2.2 : 4;
    gt += `M${n2(g.x + Math.cos(a) * 19.6)} ${n2(g.y + Math.sin(a) * 19.6)}L${n2(g.x + Math.cos(a) * (19.6 - l))} ${n2(g.y + Math.sin(a) * (19.6 - l))}`;
  }
  out += lines(gt, 0.35, PRINT);
  out += solid(pen([...arcPts(g.x, g.y, 24, 24, 180, 360, 30)], 1.2, { profile: EVEN, min: 0.8, r }) + pen([pt(g.x - 25, g.y), pt(g.x + 25, g.y)], 1.2, { profile: EVEN, straight: true, r }), PRINT);
  const na = Math.PI + 0.58 * Math.PI;
  out += solid(pen([pt(g.x - Math.cos(na) * 3, g.y - Math.sin(na) * 3), pt(g.x + Math.cos(na) * 18, g.y + Math.sin(na) * 18)], 1.1, { profile: (t) => 1 - t * 0.8, straight: true, min: 0.15, r }), PRINT);
  out += `<circle cx="${g.x}" cy="${g.y}" r="1.6" fill="${PRINT}"/>`;
  out += txt(g.x, g.y + 7.6, 'Score', { font: FELL_SC, size: 5, anchor: 'middle', ls: 0.5 });
  out += fig(g.x + 26, 22.5, '1');
  out += ruled(73, 22, 38, 17, { fill: MARK, width: 0.9 });
  out += txt(92, 36, '1280', { font: BOD, size: 15, anchor: 'middle', weight: 500 });
  out += txt(74, 47.5, 'of 2200', { italic: true, size: 7 });
  out += marginNote('last action +110', 112, 47, rand(7), { size: 6.6, rotate: -1.5 });
  // The title, on a slip.
  out += hatchShadow(190, 19, 100, 34, r);
  out += ruled(190, 19, 100, 34, { double: true, fill: MARK, width: 1 });
  out += txt(240, 40, 'NINEFOLD', { font: FELL_SC, size: 12.6, anchor: 'middle', ls: 1 });
  out += txt(240, 49.2, '·  The Classic  ·', { italic: true, size: 5, anchor: 'middle' });
  // The phenomena, as a small dial reading where things are.
  const pd = pt(372, 36);
  out += `<circle cx="${pd.x}" cy="${pd.y}" r="11" fill="${MARK}"/>`;
  out += solid(pen(arcPts(pd.x, pd.y, 11, 11, 0, 360, 30), 1, { profile: EVEN, min: 0.8, r }), PRINT);
  out += `<path d="M${pd.x} ${pd.y}L${pd.x + 8.6} ${pd.y + 2}A9 9 0 0 1 ${pd.x + 4} ${pd.y + 8}Z" fill="${PIGMENT.vermilion}" opacity="0.6"/>`;
  let pt2 = '';
  for (let k = 0; k < 16; k++) {
    const a = (k / 16) * Math.PI * 2;
    pt2 += `M${n2(pd.x + Math.cos(a) * 9)} ${n2(pd.y + Math.sin(a) * 9)}L${n2(pd.x + Math.cos(a) * 7.4)} ${n2(pd.y + Math.sin(a) * 7.4)}`;
  }
  out += lines(pt2, 0.35, PRINT);
  out += solid(pen([pt(pd.x, pd.y), pt(pd.x + 3, pd.y - 8)], 0.9, { profile: (t) => 1 - t * 0.7, straight: true, r }), PRINT);
  out += txt(388, 32, 'Phenomena', { font: FELL_SC, size: 5.6, ls: 0.5 });
  out += txt(388, 45, 'Resounding', { font: 'Caveat, cursive', size: 10, fill: HAND_INK });
  // A pinned leaf with a sign on it.
  out += `<g transform="rotate(4 450 36)">${hatchShadow(440, 20, 22, 28, r, 1.2)}${ruled(440, 20, 22, 28, { fill: MARK, width: 0.5 })}<path d="M451 26l-5 9h10z" fill="none" stroke="${PIGMENT.lapis}" stroke-width="0.9"/><circle cx="451" cy="31.6" r="4.6" fill="none" stroke="${PIGMENT.lapis}" stroke-width="0.5"/>${lines('M443.5 40h15M443.5 42.6h15M443.5 45.2h10', 0.3, PRINT)}<circle cx="451" cy="21.6" r="1" fill="${PRINT}"/></g>`;

  // ── The left column.
  // The Measure: a wheel with nine ports, the first open.
  out += ruled(L.x, 60, L.w, 86, { width: 0.8 });
  out += fig(L.x + L.w - 2, 66, '2');
  const mw = pt(L.x + L.w / 2, 94);
  out += `<circle cx="${mw.x}" cy="${mw.y}" r="24" fill="${MARK}"/>`;
  out += toneLines([mw.x - 25, mw.y - 25, 50, 50], 90, 0.75, (x, y) => { const d = Math.hypot(x - mw.x, y - mw.y); return d < 24 && d > 18 ? 0.55 + 0.25 * smooth(mw.x - 20, mw.x + 20, x) : 0; }, { r: sub(r) });
  out += solid(pen(arcPts(mw.x, mw.y, 24, 24, 0, 360, 40), 1.1, { profile: EVEN, min: 0.85, r }) + pen(arcPts(mw.x, mw.y, 18, 18, 0, 360, 36), 0.6, { profile: EVEN, min: 0.85, r }), PRINT);
  for (let k = 0; k < 9; k++) {
    const a = ((k * 40 - 90) * Math.PI) / 180;
    const p = pt(mw.x + Math.cos(a) * 21, mw.y + Math.sin(a) * 21);
    out += `<circle cx="${n2(p.x)}" cy="${n2(p.y)}" r="2.2" fill="${k === 0 ? PIGMENT.vermilion : MARK}" stroke="${PRINT}" stroke-width="0.6"${k === 0 ? ' fill-opacity="0.85"' : ''}/>`;
    if (k === 2 || k === 4 || k === 7) out += txt(p.x, p.y + 1.7, '?', { size: 4.6, anchor: 'middle', font: FELL });
  }
  out += txt(mw.x, mw.y - 5, 'Measure', { font: FELL_SC, size: 4.4, anchor: 'middle', ls: 0.4 });
  out += txt(mw.x, mw.y + 9, 'I', { font: FELL, size: 15, anchor: 'middle' });
  // The Affliction, printed on a black slip.
  out += `<rect x="${L.x + 10}" y="124" width="${L.w - 20}" height="17" fill="${PRINT}"/>`;
  out += txt(L.x + L.w / 2 + 4, 131.4, 'A minor Affliction', { font: FELL_SC, size: 5.4, anchor: 'middle', fill: MARK });
  out += txt(L.x + L.w / 2 + 4, 138, 'seals in 3', { font: FELL_SC, size: 4, anchor: 'middle', fill: MARK, ls: 0.3 });
  out += `<circle cx="${L.x + 16}" cy="132.6" r="2.4" fill="none" stroke="${MARK}" stroke-width="0.5"/><circle cx="${L.x + 21.4}" cy="132.6" r="2.4" fill="none" stroke="${MARK}" stroke-width="0.5" stroke-dasharray="1 0.7"/>`;
  // The actions, as beads on a counting tray.
  out += ruled(L.x, 152, L.w, 46, { width: 0.8 });
  out += fig(L.x + L.w - 2, 158, '3');
  out += txt(L.x + 30, 163, 'Actions', { font: FELL_SC, size: 6, ls: 0.6 });
  out += txt(L.x + 72, 163.4, '9', { font: BOD, size: 9, weight: 500 });
  out += `<rect x="${L.x + 12}" y="168" width="${L.w - 24}" height="25" fill="${MARK}" stroke="${PRINT}" stroke-width="0.5"/>`;
  out += toneLines([L.x + 12, 168, L.w - 24, 25], 0, 0.7, (x, y) => (y < 170.6 || x < L.x + 14.4 ? 0.6 : 0.08), { r: sub(r) });
  for (let k = 0; k < 10; k++) {
    const bx = L.x + 22 + (k % 5) * 15.5;
    const by = 175.6 + Math.floor(k / 5) * 11;
    if (k < 9) {
      out += lines(fill(inEllipse(bx + 1, by + 1.4, 4, 3), [bx - 4, by - 3, 10, 8], 135, 0.55, { r, keep: (x, y) => !inEllipse(bx, by, 4, 4)(x, y) }), 0.3, PRINT);
      out += `<circle cx="${bx}" cy="${by}" r="3.9" fill="${MARK}"/><circle cx="${bx}" cy="${by}" r="3.9" fill="${PIGMENT.ochre}" opacity="0.55"/>`;
      out += toneLines([bx - 4, by - 4, 8, 8], 90, 0.7, (x, y) => (inEllipse(bx, by, 3.9, 3.9)(x, y) && !inEllipse(bx - 1.3, by - 1.4, 1.2, 1)(x, y) ? 0.1 + 0.6 * smooth(-2, 3.5, (x - bx) + (y - by)) : 0), { r: sub(r) });
      out += `<circle cx="${bx}" cy="${by}" r="3.9" fill="none" stroke="${PRINT}" stroke-width="0.6"/>`;
    } else {
      out += `<circle cx="${bx}" cy="${by}" r="3.9" fill="${PRINT}"/><path d="M${bx - 3} ${by - 1}a3.3 3.3 0 0 1 5 -2" fill="none" stroke="${MARK}" stroke-width="0.3"/>`;
    }
  }
  // The purse.
  out += ruled(L.x, 204, L.w, 44, { width: 0.8 });
  out += fig(L.x + L.w - 2, 210, '4');
  const bag = spline([pt(34, 236), pt(24, 229), pt(26, 216), pt(36, 212), pt(48, 217), pt(50, 229), pt(42, 237)], 4);
  out += lines(fill(inEllipse(40, 237, 14, 2.4), [26, 234, 28, 6], 0, 0.6, { r }), 0.3, PRINT);
  out += `<path d="${poly(bag, true)}" fill="${MARK}"/>`;
  out += toneLines([22, 208, 32, 32], 80, 0.8, (x, y) => (inPoly(bag)(x, y) ? 0.2 + 0.55 * smooth(28, 50, x + (y - 222) * 0.3) : 0), { r: sub(r), wave: 0.2 });
  out += solid(pen([...bag, bag[0]], 0.7, { profile: EVEN, min: 0.8, r }), PRINT);
  out += `<path d="M34 213l-3 -5l4 1.6l2.4 -2.6l1 3.6l4 -1l-2.6 4z" fill="${MARK}" stroke="${PRINT}" stroke-width="0.5"/>` + lines(`M32.6 214q5 1.6 10 -0.6`, 0.9, PRINT);
  out += txt(60, 230, '$53', { font: BOD, size: 13, weight: 500 });
  out += txt(61, 242, '0', { font: BOD, size: 7, weight: 500 }) + txt(66.4, 242, 'in the bag', { font: FELL_SC, size: 4.6, ls: 0.3 });
  // The device: the carillon, five bells in a frame.
  out += ruled(L.x, 254, L.w, 26, { width: 0.8 });
  const cf = { x: L.x + 6, y: 258 };
  out += solid(pen([pt(cf.x, cf.y + 18), pt(cf.x, cf.y + 2), pt(cf.x + 26, cf.y + 2), pt(cf.x + 26, cf.y + 18)], 0.9, { profile: EVEN, straight: true, min: 0.85, r }), PRINT);
  out += lines(`M${cf.x - 2} ${cf.y + 18}h30M${cf.x} ${cf.y + 2}l13 -3l13 3`, 0.6, PRINT);
  for (let k = 0; k < 4; k++) {
    const bx = cf.x + 4.4 + k * 5.8;
    const bh = 5 + (k % 2) * 1.6;
    const bell = [pt(bx - 2.2, cf.y + 4 + bh), pt(bx - 1.6, cf.y + 5), pt(bx, cf.y + 4), pt(bx + 1.6, cf.y + 5), pt(bx + 2.2, cf.y + 4 + bh)];
    out += `<path d="${poly(bell, true)}" fill="${MARK}"/>` + toneLines([bx - 2.4, cf.y + 3.6, 5, bh + 2], 90, 0.55, (x, y) => (inPoly(bell)(x, y) && x > bx ? 0.6 : 0), { r: sub(r) });
    out += lines(poly([...bell, bell[0]]), 0.45, PRINT) + `<circle cx="${n2(bx)}" cy="${n2(cf.y + 5 + bh)}" r="0.7" fill="${PRINT}"/>`;
  }
  out += txt(L.x + 38, 264.4, 'The Carillon', { font: FELL_SC, size: 5.2, ls: 0.3 });
  out += marginNote('○○○ one scoring|action to the peal', L.x + 38, 271.4, rand(9), { size: 5.4, rotate: 0 });

  // ── The board, as a figure: an oak frame, the grooves cut into a pale ground, the points drilled.
  out += ruled(BD.x, BD.y, BD.w, BD.h, { width: 1 });
  out += fig(BD.x + BD.w - 2, BD.y - 2.4, '5');
  const fw = 8;
  const inner = { x: BD.x + fw, y: BD.y + fw, w: BD.w - fw * 2, h: BD.h - fw * 2 };
  out += toneLines([BD.x, BD.y, BD.w, BD.h], 0, 0.9, (x, y) => {
    const inFrame = !(x > inner.x && x < inner.x + inner.w && y > inner.y && y < inner.y + inner.h);
    if (!inFrame) return 0;
    const side = y < inner.y ? 0.35 : x < inner.x ? 0.5 : x > inner.x + inner.w ? 0.75 : 0.82;
    return side;
  }, { r: sub(r), wave: 0.35 });
  out += toneLines([BD.x, BD.y, BD.w, BD.h], 90, 0.9, (x, y) => {
    const side = (x < inner.x || x > inner.x + inner.w) && y > inner.y && y < inner.y + inner.h;
    return side ? (x < inner.x ? 0.5 : 0.75) : 0;
  }, { r: sub(r), wave: 0.35 });
  out += `<rect x="${inner.x}" y="${inner.y}" width="${inner.w}" height="${inner.h}" fill="${MARK}" stroke="${PRINT}" stroke-width="0.8"/>`;
  // The mitres at the corners of the frame.
  out += lines(`M${BD.x} ${BD.y}L${inner.x} ${inner.y}M${BD.x + BD.w} ${BD.y}L${inner.x + inner.w} ${inner.y}M${BD.x} ${BD.y + BD.h}L${inner.x} ${inner.y + inner.h}M${BD.x + BD.w} ${BD.y + BD.h}L${inner.x + inner.w} ${inner.y + inner.h}`, 0.5, PRINT);
  // A faint ground: the board's paper, lightly stippled where hands have been.
  out += dots(stipple(BD.x + BD.w / 2, BD.y + BD.h / 2, 80, 80, 260, sub(r), 0.9), 0.32, PRINT, ' opacity="0.3"');
  const C = pt(BD.x + BD.w / 2, BD.y + BD.h / 2);
  const mb = millBoard(C.x, C.y, 90);
  const P = mb.points;
  // Grooves: a dark cut with a lit lip along it.
  let gr = '';
  for (const [a, b] of mb.lines) gr += pen([P[a], P[b]], 1.5, { profile: EVEN, straight: true, min: 0.85, r });
  out += solid(gr, PRINT);
  let lip = '';
  for (const [a, b] of mb.lines) {
    const horiz = Math.abs(P[a].y - P[b].y) < 0.5;
    lip += horiz ? `M${n2(P[a].x)} ${n2(P[a].y + 1.5)}L${n2(P[b].x)} ${n2(P[b].y + 1.5)}` : `M${n2(P[a].x + 1.5)} ${n2(P[a].y)}L${n2(P[b].x + 1.5)} ${n2(P[b].y)}`;
  }
  out += lines(lip, 0.3, PRINT, ' opacity="0.7"');
  // The rose at the centre, with a vermilion ball in it.
  let rose = '';
  for (let k = 0; k < 8; k++) {
    const a = (k * 45 * Math.PI) / 180;
    const tip = pt(C.x + Math.cos(a) * 17, C.y + Math.sin(a) * 17);
    const l = pt(C.x + Math.cos(a - 0.32) * 8, C.y + Math.sin(a - 0.32) * 8);
    const rr = pt(C.x + Math.cos(a + 0.32) * 8, C.y + Math.sin(a + 0.32) * 8);
    rose += `M${n2(l.x)} ${n2(l.y)}L${n2(tip.x)} ${n2(tip.y)}L${n2(rr.x)} ${n2(rr.y)}`;
    const inner2 = pt(C.x + Math.cos(a) * 12, C.y + Math.sin(a) * 12);
    rose += `M${n2(C.x + Math.cos(a) * 7)} ${n2(C.y + Math.sin(a) * 7)}L${n2(inner2.x)} ${n2(inner2.y)}`;
  }
  out += `<circle cx="${C.x}" cy="${C.y}" r="20" fill="${MARK}"/>`;
  out += lines(rose, 0.55, PRINT) + lines(curve(arcPts(C.x, C.y, 20, 20, 0, 360, 40)), 0.5, PRINT);
  let rt = '';
  for (let k = 0; k < 48; k++) {
    const a = (k / 48) * Math.PI * 2;
    rt += `M${n2(C.x + Math.cos(a) * 20)} ${n2(C.y + Math.sin(a) * 20)}L${n2(C.x + Math.cos(a) * 21.6)} ${n2(C.y + Math.sin(a) * 21.6)}`;
  }
  out += lines(rt, 0.3, PRINT);
  out += `<circle cx="${C.x}" cy="${C.y}" r="4.4" fill="${PIGMENT.vermilion}" opacity="0.75"/>` + toneLines([C.x - 5, C.y - 5, 10, 10], 90, 0.6, (x, y) => (inEllipse(C.x, C.y, 4.4, 4.4)(x, y) && !inEllipse(C.x - 1.4, C.y - 1.5, 1.4, 1.1)(x, y) ? 0.2 + 0.5 * smooth(-3, 4, x - C.x + y - C.y) : 0), { r: sub(r) }) + `<circle cx="${C.x}" cy="${C.y}" r="4.4" fill="none" stroke="${PRINT}" stroke-width="0.6"/>`;
  // The points: each drilled, a brass rim round a dark well.
  const occupied = new Map<number, { t: Tint; m?: 'dots' | 'mask' | 'ring' | 'glass' }>([
    [0, { t: 'green', m: 'dots' }], [1, { t: 'green', m: 'ring' }], [2, { t: 'green', m: 'dots' }], [7, { t: 'green', m: 'dots' }], [6, { t: 'green', m: 'dots' }], [5, { t: 'green', m: 'dots' }],
    [3, { t: 'red', m: 'glass' }], [10, { t: 'red', m: 'mask' }], [12, { t: 'red' }], [20, { t: 'blue', m: 'dots' }],
  ]);
  const pr = sub(r);
  P.forEach((p, i) => {
    if (occupied.has(i)) return;
    out += `<circle cx="${n2(p.x)}" cy="${n2(p.y)}" r="5.4" fill="${MARK}"/>`;
    out += `<circle cx="${n2(p.x)}" cy="${n2(p.y)}" r="4.2" fill="${PRINT}"/>`;
    out += lines(fill(inEllipse(p.x, p.y, 4.1, 4.1), [p.x - 4, p.y - 4, 8, 8], 45, 0.7, { r: pr, keep: (x, y) => x - p.x + (y - p.y) > 2.4 }), 0.3, MARK, ' opacity="0.8"');
    out += `<circle cx="${n2(p.x)}" cy="${n2(p.y)}" r="4.6" fill="none" stroke="${PRINT}" stroke-width="1.2"/>`;
    out += `<path d="M${n2(p.x - 4.4)} ${n2(p.y + 1.6)}A4.7 4.7 0 0 0 ${n2(p.x + 1.6)} ${n2(p.y + 4.4)}" fill="none" stroke="${MARK}" stroke-width="0.35"/>`;
  });
  for (const [i, s] of occupied) out += stone(P[i].x, P[i].y, 9, s.t, pr, { mark: s.m });
  // A move offered: the pencil rings the point and writes what it would score.
  const hp = P[19];
  out += `<circle cx="${n2(hp.x)}" cy="${n2(hp.y)}" r="10.5" fill="none" stroke="${HAND_INK}" stroke-width="0.8" stroke-dasharray="2.2 1.1"/>`;
  out += marginNote('+3', hp.x + 9, hp.y - 9, rand(11), { size: 8, rotate: -6 });
  // Somebody's sums in the corner of the ground.
  out += txt(C.x, BD.y + BD.h + 9.6, 'Crescendo, 5 notes', { font: FELL_SC, size: 5.6, anchor: 'middle', ls: 0.5 });

  // ── The right column.
  // The hand, as a specimen tray: four compartments, a label in each.
  out += ruled(RT.x, 60, RT.w, 110, { width: 0.8 });
  out += fig(RT.x + RT.w - 2, 66, '6');
  out += txt(RT.x + RT.w / 2, 72, 'Your Hand', { font: FELL_SC, size: 6, anchor: 'middle', ls: 0.6 });
  const tray = { x: RT.x + 8, y: 78, w: RT.w - 16, h: 72 };
  out += `<rect x="${tray.x}" y="${tray.y}" width="${tray.w}" height="${tray.h}" fill="${MARK}"/>`;
  out += toneLines([tray.x, tray.y, tray.w, tray.h], 0, 0.75, (x, y) => {
    const mx = tray.x + tray.w / 2;
    const my = tray.y + tray.h / 2;
    if (x < tray.x + 3.5 || x > tray.x + tray.w - 3.5 || y < tray.y + 3.5 || y > tray.y + tray.h - 3.5) return 0.62;
    if (Math.abs(x - mx) < 1.3 || Math.abs(y - my) < 1.3) return 0.62;
    // The inside of each compartment, shadowed under its upper and left walls.
    const cx0 = x < mx ? tray.x + 3.5 : mx + 1.3;
    const cy0 = y < my ? tray.y + 3.5 : my + 1.3;
    return (x - cx0 < 3 || y - cy0 < 3) ? 0.42 : 0.04;
  }, { r: sub(r) });
  out += `<rect x="${tray.x}" y="${tray.y}" width="${tray.w}" height="${tray.h}" fill="none" stroke="${PRINT}" stroke-width="0.9"/>`;
  const cells: [number, number, Tint | null, string][] = [[0, 0, 'blue', 'Stone'], [1, 0, 'red', 'Gold'], [0, 1, 'blue', 'Stone'], [1, 1, null, '']];
  const hr = sub(r);
  for (const [cx, cy, t, name] of cells) {
    const x = tray.x + 3.5 + cx * (tray.w / 2 - 2.2) + (tray.w / 2 - 4.8) / 2;
    const y = tray.y + 3.5 + cy * (tray.h / 2 - 2.2) + 13;
    if (!t) { out += marginNote('empty', x - 6, y + 3, rand(17), { size: 5, rotate: -4 }); continue; }
    out += stone(x, y, 8.6, t, hr, { mark: t === 'red' ? 'dots' : 'dots' });
    // The label: a slip pasted under it.
    out += `<rect x="${n2(x - 9)}" y="${n2(y + 11.4)}" width="18" height="6" fill="${LEAF}" stroke="${PRINT}" stroke-width="0.35"/>`;
    out += txt(x, y + 15.9, name, { font: FELL_SC, size: 3.9, anchor: 'middle', ls: 0.3 });
    // The count, on a tag tied to it.
    out += `<circle cx="${n2(x + 9.6)}" cy="${n2(y - 7.6)}" r="3.6" fill="${MARK}" stroke="${PRINT}" stroke-width="0.5"/>` + txt(x + 9.6, y - 6.1, '10', { font: BOD, size: 3.8, anchor: 'middle', weight: 500 });
  }
  out += key(RT.x + 26, 154, RT.w - 52, 11, 'Discard', r, { size: 5 });
  // The relics, catalogued in a case.
  out += ruled(RT.x, 176, RT.w, 72, { width: 0.8 });
  out += fig(RT.x + RT.w - 2, 182, '7');
  out += txt(RT.x + RT.w / 2 - 4, 188, 'Relics', { font: FELL_SC, size: 6, anchor: 'middle', ls: 0.6 }) + txt(RT.x + RT.w / 2 + 16, 188.3, '9', { font: BOD, size: 7, weight: 500 });
  out += `<rect x="${RT.x + 14}" y="192" width="${RT.w - 28}" height="8" fill="${LEAF}" stroke="${PRINT}" stroke-width="0.35"/>`;
  out += txt(RT.x + RT.w / 2, 197.6, 'Starting relic · The Pendulum', { italic: true, size: 4.4, anchor: 'middle' });
  out += relicRow(RT.x + 10, 214, sub(r));
  // The keys.
  out += key(RT.x + 18, 253, RT.w - 36, 11, 'Ledger', r, { size: 5.2 });
  out += key(RT.x + 4, 268, RT.w / 2 - 7, 11, 'Sound on', r, { size: 4.4 });
  out += key(RT.x + RT.w / 2 + 3, 268, RT.w / 2 - 7, 11, 'Measured', r, { size: 4.4 });

  const foot = marginNote('Six green. I counted ~~twice~~ three times.', 466, 290, rand(19), { anchor: 'end', size: 6.6, rotate: 0.6 });
  return leafOf('table', 'II', 'The table during a Measure, drawn as an engraving', out, rand(6), foot);
}

/**
 * Nine relics in a case, each a small engraving, drawn here only as stand-ins: the real ones are the
 * relics' own drawings, which this prototype does not redraw.
 */
function relicRow(x0: number, y0: number, r: Rand): string {
  let out = '';
  const cell = 17.2;
  const at = (i: number) => pt(x0 + (i % 5) * cell + cell / 2 - 1, y0 + Math.floor(i / 5) * 19);
  // The case's compartments.
  for (let i = 0; i < 10; i++) {
    const p = at(i);
    out += `<rect x="${n2(p.x - 7.6)}" y="${n2(p.y - 8)}" width="15.2" height="16" fill="none" stroke="${PRINT}" stroke-width="0.3"/>`;
  }
  // 0 The Pendulum (marked as chosen).
  let p = at(0);
  out += `<rect x="${n2(p.x - 7.6)}" y="${n2(p.y - 8)}" width="15.2" height="16" fill="none" stroke="${PRINT}" stroke-width="1"/>`;
  out += lines(`M${p.x - 4} ${p.y - 6}h8M${p.x} ${p.y - 6}L${p.x + 2} ${p.y + 3}`, 0.5, PRINT) + `<circle cx="${p.x + 2.2}" cy="${p.y + 4}" r="2.2" fill="${PRINT}"/>`;
  out += lines(curve(arcPts(p.x, p.y - 6, 9, 9, 70, 110, 6)), 0.3, PRINT, ' stroke-dasharray="0.6 0.6"');
  // 1 A bell.
  p = at(1);
  out += `<path d="M${p.x - 5} ${p.y + 4}q1 -1 1 -4q0 -5 4 -5q4 0 4 5q0 3 1 4z" fill="${MARK}" stroke="${PRINT}" stroke-width="0.6"/>` + toneLines([p.x - 5, p.y - 6, 10, 11], 90, 0.55, (x, y) => (x > p.x + 0.5 && y > p.y - 4 && y < p.y + 4 && x < p.x + 4.5 ? 0.6 : 0), { r: sub(r) }) + `<circle cx="${p.x}" cy="${p.y + 5.2}" r="1" fill="${PRINT}"/><path d="M${p.x} ${p.y - 5}v-2" stroke="${PRINT}" stroke-width="0.8"/>`;
  // 2 A key that opens itself.
  p = at(2);
  out += `<circle cx="${p.x - 3.4}" cy="${p.y}" r="2.8" fill="none" stroke="${PRINT}" stroke-width="1"/>` + lines(`M${p.x - 0.6} ${p.y}h7M${p.x + 4} ${p.y}v2.6M${p.x + 6} ${p.y}v3.6`, 0.9, PRINT);
  // 3 A crowned bird.
  p = at(3);
  out += solid(poly(spline([pt(p.x - 5, p.y + 3), pt(p.x - 1, p.y - 2), pt(p.x + 3, p.y - 3), pt(p.x + 5, p.y), pt(p.x + 1, p.y + 4)], 3), true), PRINT) + solid(poly([pt(p.x - 1, p.y - 0.5), pt(p.x - 6, p.y - 6), pt(p.x + 1, p.y - 2)], true), PRINT) + `<path d="M${p.x + 2} ${p.y - 3.2}l0.6 -2.4l0.8 1.4l0.8 -1.6l0.6 2.6z" fill="${PIGMENT.gilt}" stroke="${PRINT}" stroke-width="0.3"/>`;
  // 4 A glass eye on a stand.
  p = at(4);
  out += `<circle cx="${p.x}" cy="${p.y - 1.4}" r="4.2" fill="${MARK}" stroke="${PRINT}" stroke-width="0.6"/><circle cx="${p.x + 0.8}" cy="${p.y - 1.2}" r="1.9" fill="${PIGMENT.lapis}" opacity="0.8"/><circle cx="${p.x + 0.9}" cy="${p.y - 1.2}" r="0.9" fill="${PRINT}"/>` + lines(`M${p.x} ${p.y + 2.8}v3M${p.x - 2.6} ${p.y + 6}h5.2`, 0.7, PRINT);
  // 5 A telescope.
  p = at(5);
  out += solid(pen([pt(p.x - 6, p.y + 3), pt(p.x + 5, p.y - 3)], 2.4, { profile: (t) => 0.55 + t * 0.45, straight: true, r }), PRINT) + lines(`M${p.x - 1} ${p.y + 0.6}l-1.6 5M${p.x - 1} ${p.y + 0.6}l2 5`, 0.4, PRINT);
  // 6 An hourglass.
  p = at(6);
  out += hourglass(p.x, p.y + 6, 12, sub(r), 0.5, 0.4);
  // 7 A candle that is lit at both ends.
  p = at(7);
  out += `<rect x="${p.x - 6}" y="${p.y - 1.3}" width="12" height="2.6" fill="${MARK}" stroke="${PRINT}" stroke-width="0.5"/>` + `<path d="M${p.x - 6} ${p.y}q-2.6 -0.6 -3.4 -2q1.6 0.2 3.4 1.4zM${p.x + 6} ${p.y}q2.6 -0.6 3.4 -2q-1.6 0.2 -3.4 1.4z" fill="${PIGMENT.gilt}" stroke="${PRINT}" stroke-width="0.35"/>`;
  // 8 A feather.
  p = at(8);
  let barbs = '';
  for (let k = 0; k < 7; k++) barbs += `M${n2(p.x - 3 + k)} ${n2(p.y + 3 - k)}l-2 -1.4M${n2(p.x - 3 + k)} ${n2(p.y + 3 - k)}l1.4 1.8`;
  out += lines(`M${p.x - 5} ${p.y + 5}L${p.x + 5} ${p.y - 5}`, 0.6, PRINT) + lines(barbs, 0.35, PRINT);
  // 9 is empty: room on the rack.
  return out;
}

/* ───────────── III. The workshop ───────────── */

function workshop(): string {
  const r = rand(hash('pw-workshop'));
  let out = '';
  const SP = { x: 14, y: 17, w: 168, h: 263 };
  const SPR = SP.x + SP.w;
  const SPB = SP.y + SP.h;
  let pic = '';

  // ── The shop: a dim room of shelves, a crocodile under the ceiling, two lamps.
  const lamps = [pt(36, 166), pt(160, 166)];
  const dim = (x: number, y: number) => Math.min(...lamps.map((l) => Math.hypot(x - l.x, (y - l.y) * 1.1)));
  pic += toneLines([SP.x - 1, SP.y - 1, SP.w + 2, SP.h + 2], 90, 1.35, (x, y) => 0.32 + 0.48 * smooth(10, 90, dim(x, y)), { r: sub(r), wave: 0.15 });
  const shelfYs = [70, 132, 190];
  for (const sy of shelfYs) {
    pic += `<rect x="${SP.x}" y="${sy}" width="${SP.w}" height="4" fill="${MARK}"/>` + toneLines([SP.x, sy, SP.w, 4], 0, 0.8, (_x, y) => (y > sy + 1.8 ? 0.72 : 0.12), { r: sub(r) });
    pic += lines(`M${SP.x} ${sy}H${SPR}M${SP.x} ${sy + 4}H${SPR}`, 0.6, PRINT);
  }
  // On the top shelf: books, a jar with an S in it, crystals, a cabinet with an eye.
  const S1 = 70;
  for (const [x, w, h, lean] of [[18, 6, 30, 0], [24.5, 5, 26, 0], [30, 7, 32, 0], [116, 6, 28, 0], [122.5, 5, 24, 0], [128, 6.5, 31, 0], [135, 5, 22, -5]] as [number, number, number, number][]) {
    pic += `<path d="${poly([pt(x, S1), pt(x + lean, S1 - h), pt(x + w + lean, S1 - h), pt(x + w, S1)], true)}" fill="${MARK}"/>` + book(x, S1, w, h, sub(r), { standing: true, bands: 2, lean });
  }
  const jar = (x: number, y: number, w: number, h: number, inside: string) => {
    let j = `<rect x="${x}" y="${y - h}" width="${w}" height="${h}" rx="2.4" fill="${MARK}"/>` + inside;
    j += solid(pen([pt(x + 1, y - h + 3), pt(x, y - 2), pt(x + 2.4, y), pt(x + w - 2.4, y), pt(x + w, y - 2), pt(x + w - 1, y - h + 3)], 0.6, { profile: EVEN, min: 0.8, r }), PRINT);
    j += `<rect x="${x + 0.6}" y="${y - h - 3}" width="${w - 1.2}" height="3.6" fill="${PRINT}"/>`;
    j += lines(curve([pt(x + 2.6, y - h + 4), pt(x + 2.2, y - h / 2), pt(x + 3, y - 4)]), 0.8, MARK);
    return j;
  };
  pic += jar(42, S1, 16, 24, `<path d="M52 ${S1 - 18}q-5 0 -5 3.4q0 3 4.4 3.6q4.4 0.8 4 3.8q-0.4 3.4 -5.4 3" fill="none" stroke="${PRINT}" stroke-width="1.6"/>`);
  // Crystals.
  for (const [cx, h, a] of [[66, 18, -12], [70, 24, -2], [74, 16, 12], [78, 20, 22]] as const) {
    const rad = ((a - 90) * Math.PI) / 180;
    const tip = pt(cx + Math.cos(rad) * h, S1 + Math.sin(rad) * h);
    const shard = [pt(cx - 1.6, S1), tip, pt(cx + 1.6, S1)];
    pic += `<path d="${poly(shard, true)}" fill="${MARK}"/>` + lines(poly([...shard, shard[0]]), 0.5, PRINT) + lines(`M${cx} ${S1}L${n2(tip.x)} ${n2(tip.y)}`, 0.3, PRINT);
  }
  // A cabinet with an eye painted on its door.
  pic += `<rect x="86" y="${S1 - 26}" width="22" height="26" fill="${MARK}"/>` + toneLines([86, S1 - 26, 22, 26], 90, 0.7, (x) => (x > 102 ? 0.6 : 0.2), { r: sub(r) });
  pic += `<rect x="86" y="${S1 - 26}" width="22" height="26" fill="none" stroke="${PRINT}" stroke-width="0.8"/>` + `<ellipse cx="97" cy="${S1 - 13}" rx="6" ry="3.6" fill="${MARK}" stroke="${PRINT}" stroke-width="0.6"/><circle cx="97" cy="${S1 - 13}" r="2.2" fill="${PRINT}"/><circle cx="96.3" cy="${S1 - 13.8}" r="0.6" fill="${MARK}"/>`;
  // The second shelf: a skull, books, bottles, a lamp each side.
  const S2 = 132;
  const sk = pt(98, S2 - 9);
  pic += `<path d="M${sk.x - 10} ${sk.y + 1}q0 -12 10 -12q10 0 10 12q0 3.4 -2.6 4.6v4.4h-14.8v-4.4q-2.6 -1.2 -2.6 -4.6z" fill="${MARK}"/>`;
  pic += toneLines([sk.x - 11, sk.y - 12, 22, 22], 90, 0.7, (x, y) => (inEllipse(sk.x, sk.y - 1, 10, 11)(x, y) && x > sk.x + 3 ? 0.42 : 0), { r: sub(r) });
  pic += lines(`M${sk.x - 10} ${sk.y + 1}q0 -12 10 -12q10 0 10 12q0 3.4 -2.6 4.6v4.4h-14.8v-4.4q-2.6 -1.2 -2.6 -4.6z`, 0.8, PRINT);
  pic += `<ellipse cx="${sk.x - 4}" cy="${sk.y}" rx="3.2" ry="3" fill="${PRINT}"/><ellipse cx="${sk.x + 4}" cy="${sk.y}" rx="3.2" ry="3" fill="${PRINT}"/><path d="M${sk.x} ${sk.y + 3}l-1.3 3h2.6z" fill="${PRINT}"/>`;
  pic += lines(`M${sk.x - 4.6} ${sk.y + 6.6}v3.6M${sk.x - 1.6} ${sk.y + 6.6}v3.6M${sk.x + 1.6} ${sk.y + 6.6}v3.6M${sk.x + 4.6} ${sk.y + 6.6}v3.6`, 0.4, PRINT);
  // A pair of spectacles on the skull, because it reads.
  pic += `<circle cx="${sk.x - 4}" cy="${sk.y}" r="3.9" fill="none" stroke="${PRINT}" stroke-width="0.5"/><circle cx="${sk.x + 4}" cy="${sk.y}" r="3.9" fill="none" stroke="${PRINT}" stroke-width="0.5"/>`;
  for (const [x, w, h] of [[66, 7, 30], [73.5, 5, 26], [112, 6, 32], [118.5, 7, 28]] as [number, number, number][]) pic += `<path d="${poly([pt(x, S2), pt(x, S2 - h), pt(x + w, S2 - h), pt(x + w, S2)], true)}" fill="${MARK}"/>` + book(x, S2, w, h, sub(r), { standing: true, bands: 3 });
  pic += jar(130, S2, 12, 18, `<circle cx="136" cy="${S2 - 7}" r="3" fill="none" stroke="${PRINT}" stroke-width="0.6"/>`);
  // A note pinned to the shelf edge.
  pic += `<g transform="rotate(-6 92 140)">${ruled(84, 135, 14, 12, { fill: LEAF, width: 0.4 })}${lines('M86 139h10M86 141.6h10M86 144.2h6', 0.3, PRINT)}<circle cx="91" cy="136.6" r="0.9" fill="${PRINT}"/></g>`;
  // The lamps, hung on chains, their flames bare paper with a little gilt.
  for (const l of lamps) {
    let ch = '';
    for (let y = 136; y < l.y - 12; y += 3.2) ch += `M${l.x - 0.8} ${n2(y)}h1.6v2.4h-1.6z`;
    pic += lines(ch, 0.4, PRINT);
    const bowl = [pt(l.x - 9, l.y), pt(l.x - 6, l.y + 7), pt(l.x + 6, l.y + 7), pt(l.x + 9, l.y)];
    pic += `<path d="M${l.x - 8} ${l.y}L${l.x} ${l.y - 13}L${l.x + 8} ${l.y}z" fill="${MARK}"/>`;
    pic += lines(`M${l.x - 8} ${l.y}L${l.x} ${l.y - 13}L${l.x + 8} ${l.y}`, 0.6, PRINT);
    const fl = spline([pt(l.x - 2.4, l.y), pt(l.x - 2.6, l.y - 4), pt(l.x, l.y - 10), pt(l.x + 2.6, l.y - 4), pt(l.x + 2.4, l.y)], 4);
    pic += `<path d="${poly(fl, true)}" fill="${PIGMENT.gilt}" opacity="0.6"/>` + lines(poly([...fl, fl[0]]), 0.4, PRINT);
    pic += `<path d="${poly(bowl, true)}" fill="${MARK}"/>` + toneLines([l.x - 9, l.y, 18, 7], 90, 0.6, (x, y) => (inPoly(bowl)(x, y) && x > l.x - 2 ? 0.66 : 0.1), { r: sub(r) }) + solid(pen([...bowl, bowl[0]], 0.7, { profile: EVEN, straight: true, min: 0.85, r }), PRINT);
    pic += lines(`M${l.x} ${l.y + 7}v3`, 0.8, PRINT);
  }

  // ── The crocodile, stuffed, slung from the ceiling, in verdigris.
  const croc = spline([pt(16, 32), pt(26, 29), pt(40, 31), pt(60, 28), pt(84, 26), pt(110, 27), pt(132, 30), pt(150, 32), pt(166, 33), pt(178, 31), pt(166, 36), pt(150, 38), pt(132, 40), pt(110, 41), pt(84, 40), pt(60, 37), pt(40, 37), pt(26, 36), pt(16, 34)], 3);
  pic += `<path d="${poly(croc, true)}" fill="${MARK}"/><path d="${poly(croc, true)}" fill="${PIGMENT.verdigris}" opacity="0.5"/>`;
  pic += toneLines([14, 24, 168, 20], 90, 0.9, (x, y) => (inPoly(croc)(x, y) ? 0.2 + 0.55 * smooth(31, 40, y) : 0), { r: sub(r) });
  let scutes = '';
  for (let x = 30; x < 160; x += 4.4) scutes += `M${x} ${n2(29.4 - Math.sin((x - 16) / 52) * 3)}l1.6 -1.8l1.6 1.8`;
  pic += lines(scutes, 0.45, PRINT);
  pic += solid(pen([...croc, croc[0]], 0.8, { profile: EVEN, min: 0.8, r }), PRINT);
  // Its legs, splayed, and its eye, open.
  for (const [lx, ly] of [[62, 37.6], [74, 38.4], [118, 40.4], [130, 39.8]] as const) pic += solid(pen([pt(lx, ly), pt(lx - 2, ly + 5), pt(lx - 5, ly + 6)], 1.4, { profile: TAPER, min: 0.3, r }), PRINT);
  pic += `<circle cx="160" cy="32" r="1.6" fill="${MARK}" stroke="${PRINT}" stroke-width="0.5"/><circle cx="160.3" cy="32" r="0.7" fill="${PRINT}"/>`;
  pic += lines(`M168 34.6l9 -2M170 33.4v1.4M173 33v1.4`, 0.4, PRINT);
  for (const hx of [52, 132]) pic += lines(`M${hx} ${SP.y}L${hx} 28`, 0.5, PRINT);
  // A ticket tied to its tail: it is for sale, and has been for some time.
  pic += lines(`M22 35q-1 6 2 9`, 0.35, PRINT) + `<g transform="rotate(10 25 48)">${ruled(20, 44, 12, 7, { fill: LEAF, width: 0.4 })}${txt(26, 49.2, 'N.F.S.', { size: 3, anchor: 'middle', font: FELL_SC })}</g>`;

  // ── The Shopkeeper, from the waist up, pointing at something better than what you were looking at.
  const H = pt(92, 222);
  const sr = sub(r);
  // His coat and shoulders first.
  const coat: Pt[] = [pt(30, SPB + 2), pt(36, 268), pt(48, 256), pt(70, 250), pt(92, 252), pt(114, 250), pt(136, 256), pt(148, 266), pt(154, SPB + 2)];
  pic += `<path d="${poly(coat, true)}" fill="${MARK}"/>`;
  pic += toneLines([28, 246, 130, 40], 70, 0.95, (x, y) => (inPoly(coat)(x, y) ? 0.5 + 0.3 * smooth(80, 150, x) - 0.2 * smooth(270, 252, y) : 0), { r: sub(r), wave: 0.25 });
  pic += solid(pen(coat, 1.2, { profile: EVEN, min: 0.8, r }), PRINT);
  // The waistcoat and shirt-front between the lapels; a cravat; the watch chain.
  const front: Pt[] = [pt(78, 252), pt(92, 254), pt(106, 252), pt(102, SPB + 2), pt(82, SPB + 2)];
  pic += `<path d="${poly(front, true)}" fill="${MARK}"/>` + toneLines([76, 250, 32, 34], 0, 0.8, (x, y) => (inPoly(front)(x, y) && Math.abs(x - 92) > 4 ? 0.36 : 0), { r: sub(r) });
  pic += lines(poly([...front, front[0]]), 0.7, PRINT);
  pic += solid(poly([pt(70, 250), pt(84, 270), pt(80, SPB + 2), pt(66, SPB + 2), pt(64, 256)], true) + poly([pt(114, 250), pt(100, 270), pt(104, SPB + 2), pt(118, SPB + 2), pt(120, 256)], true), PRINT);
  pic += `<path d="M86 252l6 6l6 -6l-2 8l-4 -2l-4 2z" fill="${PIGMENT.verdigris}" opacity="0.7"/>` + lines(`M86 252l6 6l6 -6l-2 8l-4 -2l-4 2z`, 0.5, PRINT);
  for (const by of [266, 273]) pic += `<circle cx="92" cy="${by}" r="1.1" fill="${PRINT}"/>`;
  pic += lines(curve([pt(92, 268), pt(98, 274), pt(104, 271)]), 0.5, PRINT, ' stroke-dasharray="0.8 0.5"');
  // His ears: long, pointed, out to the sides, with a notch in the left one.
  const earL: Pt[] = [pt(H.x - 20, H.y - 8), pt(H.x - 42, H.y - 22), pt(H.x - 50, H.y - 26), pt(H.x - 44, H.y - 14), pt(H.x - 34, H.y + 2), pt(H.x - 20, H.y + 8)];
  const earR: Pt[] = earL.map((p) => pt(2 * H.x - p.x, p.y));
  for (const ear of [earL, earR]) {
    const sp = spline(ear, 4);
    pic += `<path d="${poly(sp, true)}" fill="${MARK}"/>`;
    pic += toneLines([H.x - 52, H.y - 30, 104, 42], 30, 0.85, (x, y) => (inPoly(sp)(x, y) ? 0.18 + 0.4 * smooth(H.y - 14, H.y + 6, y) : 0), { r: sub(sr) });
    pic += solid(pen([...sp, sp[0]], 0.9, { profile: EVEN, min: 0.7, r }), PRINT);
  }
  pic += lines(curve([pt(H.x - 24, H.y - 4), pt(H.x - 36, H.y - 14), pt(H.x - 42, H.y - 18)]) + curve([pt(H.x + 24, H.y - 4), pt(H.x + 36, H.y - 14), pt(H.x + 42, H.y - 18)]), 0.4, PRINT);
  pic += `<path d="M${H.x - 46} ${H.y - 21}l3 1.4l-1.6 2.2z" fill="${MARK}"/>`;
  // The head: long, pale, its far side in shade.
  const head = spline([pt(H.x - 22, H.y - 18), pt(H.x - 24, H.y + 2), pt(H.x - 18, H.y + 20), pt(H.x - 6, H.y + 30), pt(H.x + 6, H.y + 30), pt(H.x + 18, H.y + 20), pt(H.x + 24, H.y + 2), pt(H.x + 22, H.y - 18)], 4);
  pic += `<path d="${poly(head, true)}" fill="${MARK}"/>`;
  pic += toneLines([H.x - 26, H.y - 20, 52, 52], 80, 0.8, (x, y) => (inPoly(head)(x, y) ? 0.06 + 0.42 * smooth(H.x + 4, H.x + 24, x) + 0.3 * smooth(H.y + 16, H.y + 30, y) * smooth(H.x - 10, H.x + 16, x) : 0), { r: sub(sr) });
  pic += solid(pen(head, 1.1, { profile: EVEN, min: 0.7, r }), PRINT);
  // Eyes: one wide, the other wider behind a monocle on a chain.
  pic += `<ellipse cx="${H.x - 9}" cy="${H.y + 1}" rx="5.6" ry="6" fill="${LEAF}" stroke="${PRINT}" stroke-width="0.8"/><circle cx="${H.x - 7.6}" cy="${H.y + 2}" r="2.8" fill="${PRINT}"/><circle cx="${H.x - 8.4}" cy="${H.y + 1}" r="0.8" fill="${LEAF}"/>`;
  pic += `<ellipse cx="${H.x + 10}" cy="${H.y + 1}" rx="6.6" ry="7" fill="${LEAF}" stroke="${PRINT}" stroke-width="0.8"/><circle cx="${H.x + 11.4}" cy="${H.y + 2.2}" r="3.4" fill="${PRINT}"/><circle cx="${H.x + 10.4}" cy="${H.y + 1}" r="0.9" fill="${LEAF}"/>`;
  pic += `<circle cx="${H.x + 10}" cy="${H.y + 1}" r="9.4" fill="none" stroke="${PRINT}" stroke-width="1.6"/><circle cx="${H.x + 10}" cy="${H.y + 1}" r="8.4" fill="none" stroke="${PIGMENT.gilt}" stroke-width="0.6"/>`;
  pic += lines(curve([pt(H.x + 18, H.y + 6), pt(H.x + 26, H.y + 24), pt(H.x + 18, H.y + 36), pt(H.x + 8, 256)]), 0.5, PRINT, ' stroke-dasharray="1 0.6"');
  pic += solid(pen([pt(H.x - 16, H.y - 7), pt(H.x - 9, H.y - 10), pt(H.x - 3, H.y - 7)], 1.3, { profile: SWELL, min: 0.2, r }) + pen([pt(H.x + 3, H.y - 10), pt(H.x + 10, H.y - 13), pt(H.x + 18, H.y - 10)], 1.3, { profile: SWELL, min: 0.2, r }), PRINT);
  // The nose: long, hooked down past the lip.
  const nose = [pt(H.x - 1, H.y + 2), pt(H.x - 4, H.y + 14), pt(H.x - 3, H.y + 21), pt(H.x + 1, H.y + 22), pt(H.x + 3, H.y + 17), pt(H.x + 2, H.y + 4)];
  pic += `<path d="${poly(spline(nose, 4), true)}" fill="${MARK}"/>` + toneLines([H.x - 5, H.y, 10, 24], 80, 0.6, (x, y) => (inPoly(spline(nose, 4))(x, y) && x > H.x ? 0.55 : 0), { r: sub(sr) }) + solid(pen(spline(nose, 4).slice(2), 0.8, { profile: EVEN, min: 0.7, r }), PRINT);
  // The grin, with one tooth that went its own way.
  pic += solid(pen(spline([pt(H.x - 13, H.y + 20), pt(H.x - 4, H.y + 25), pt(H.x + 8, H.y + 24), pt(H.x + 15, H.y + 18)], 4), 1.2, { profile: SWELL, min: 0.25, r }), PRINT);
  pic += `<path d="M${H.x - 6} ${H.y + 24}l1 2.6l1.4 -2.4z" fill="${LEAF}" stroke="${PRINT}" stroke-width="0.4"/><path d="M${H.x + 5} ${H.y + 23.6}l1.6 -3.4l1 3.2z" fill="${LEAF}" stroke="${PRINT}" stroke-width="0.4"/>`;
  // The hat: tall, battered, a patch, goggles round the band and a feather in it.
  const hat: Pt[] = [pt(H.x - 20, H.y - 20), pt(H.x - 18, H.y - 62), pt(H.x - 12, H.y - 66), pt(H.x + 16, H.y - 64), pt(H.x + 22, H.y - 58), pt(H.x + 20, H.y - 20)];
  const brim: Pt[] = spline([pt(H.x - 36, H.y - 18), pt(H.x - 30, H.y - 24), pt(H.x, H.y - 25), pt(H.x + 30, H.y - 24), pt(H.x + 38, H.y - 19), pt(H.x + 28, H.y - 14), pt(H.x, H.y - 14), pt(H.x - 28, H.y - 13)], 4);
  pic += `<path d="${poly(hat, true)}" fill="${MARK}"/>`;
  pic += toneLines([H.x - 22, H.y - 68, 46, 50], 92, 0.85, (x, y) => (inPoly(hat)(x, y) ? 0.84 + 0.16 * smooth(H.x - 4, H.x + 18, x) - (Math.abs(x - (H.x - 10)) < 2.6 ? 0.55 : 0) : 0), { r: sub(sr), wave: 0.1 });
  pic += solid(pen([...hat, hat[0]], 1, { profile: EVEN, straight: true, min: 0.8, r }), PRINT);
  pic += `<path d="${poly(brim, true)}" fill="${PRINT}"/>` + lines(curve(brim.slice(0, 18)), 0.4, MARK);
  pic += `<rect x="${H.x - 19}" y="${H.y - 33}" width="39" height="6" fill="${MARK}"/>` + toneLines([H.x - 19, H.y - 33, 39, 6], 0, 0.6, () => 0.45, { r: sub(sr) }) + lines(`M${H.x - 19} ${H.y - 33}h39M${H.x - 19} ${H.y - 27}h39`, 0.6, PRINT);
  pic += `<circle cx="${H.x - 6}" cy="${H.y - 30}" r="4" fill="${MARK}" stroke="${PRINT}" stroke-width="1"/><circle cx="${H.x + 4}" cy="${H.y - 30}" r="4" fill="${MARK}" stroke="${PRINT}" stroke-width="1"/>` + lines(`M${H.x - 2} ${H.y - 30}h2`, 0.8, PRINT) + lines(`M${H.x - 8} ${H.y - 31.6}l2 -1M${H.x + 2} ${H.y - 31.6}l2 -1`, 0.4, PRINT);
  pic += `<rect x="${H.x + 6}" y="${H.y - 52}" width="9" height="9" fill="${MARK}" stroke="${PRINT}" stroke-width="0.5" stroke-dasharray="1 0.6" transform="rotate(-8 ${H.x + 10} ${H.y - 48})"/>` + lines(`M${H.x + 7} ${H.y - 46}l7 -1M${H.x + 8} ${H.y - 49}l6 4`, 0.3, PRINT);
  const plume = [pt(H.x - 16, H.y - 34), pt(H.x - 24, H.y - 56), pt(H.x - 20, H.y - 76), pt(H.x - 12, H.y - 84)];
  let pb = '';
  for (let k = 1; k < 16; k++) {
    const t = k / 16;
    const q = spline(plume, 4)[Math.floor(t * (spline(plume, 4).length - 1))];
    pb += `M${n2(q.x)} ${n2(q.y)}l${n2(-3.6 * Math.sin(t * 3))} ${n2(-1.6)}`;
  }
  pic += lines(pb, 0.4, PRINT) + solid(pen(spline(plume, 4), 0.8, { profile: (t) => 1 - t * 0.7, min: 0.2, r }), PRINT);
  // The hand, raised, one finger up.
  const hand = spline([pt(140, 266), pt(144, 246), pt(148, 236), pt(150, 222), pt(153, 222), pt(154, 236), pt(158, 238), pt(160, 246), pt(156, 258), pt(152, 268)], 3);
  pic += `<path d="${poly(hand, true)}" fill="${MARK}"/>` + toneLines([138, 218, 24, 52], 80, 0.7, (x, y) => (inPoly(hand)(x, y) ? 0.1 + 0.45 * smooth(150, 160, x) : 0), { r: sub(sr) }) + solid(pen([...hand, hand[0]], 0.8, { profile: EVEN, min: 0.75, r }), PRINT);
  pic += lines(`M150 242q4 1 8 0M149 248q4 1 9 0`, 0.4, PRINT);
  pic += `<rect x="136" y="262" width="20" height="9" fill="${MARK}" transform="rotate(-10 146 266)"/>` + `<g transform="rotate(-10 146 266)">${toneLines([136, 262, 20, 9], 90, 0.7, () => 0.5, { r: sub(sr) })}${lines('M136 262h20v9h-20z', 0.6, PRINT)}</g>`;

  out += `<defs><clipPath id="§shop"><rect x="${SP.x}" y="${SP.y}" width="${SP.w}" height="${SP.h}"/></clipPath></defs><g clip-path="url(#§shop)">${pic}</g>`;
  out += `<rect x="${SP.x}" y="${SP.y}" width="${SP.w}" height="${SP.h}" fill="none" stroke="${PRINT}" stroke-width="0.9"/>`;
  // What he says, written on a slip pinned to the shelf.
  out += `<g transform="rotate(-2.5 96 104)">${hatchShadow(26, 94, 140, 22, r, 1.4)}${ruled(26, 94, 140, 22, { fill: LEAF, width: 0.5 })}<circle cx="96" cy="96.4" r="1" fill="${PRINT}"/></g>`;
  out += marginNote('Oh! A new practitioner!|Come in, come in!', 34, 104, rand(23), { size: 8.6, rotate: -2.5, color: PRINT });

  // ── The counter's head: tabs, the next Measure, its Affliction.
  const RX = 192;
  const tabs: [string, number][] = [['Bag 12', 34], ['Relics 9', 40], ['Studies', 38], ['Cull $4', 36]];
  let tx = RX;
  for (const [t, w] of tabs) { out += key(tx, 18, w, 12, t, r, { size: 5 }); tx += w + 5; }
  out += txt(466, 27, '← Return to the board', { italic: true, size: 6, anchor: 'end' });
  out += ruled(RX, 36, 274, 20, { width: 0.8 });
  out += txt(RX + 6, 43, 'Next', { font: FELL_SC, size: 4, ls: 0.4 }) + txt(RX + 6, 52, 'Measure II', { font: FELL_SC, size: 7.4, ls: 0.4 });
  out += lines(`M${RX + 54} 39v14`, 0.4, PRINT);
  out += txt(RX + 60, 43, 'Target', { font: FELL_SC, size: 4, ls: 0.4 }) + txt(RX + 60, 52.6, '200', { font: BOD, size: 9.4, weight: 500 });
  out += lines(`M${RX + 86} 39v14`, 1.1, PIGMENT.vermilion);
  out += txt(RX + 92, 45.6, 'A minor Affliction', { font: 'Grenze Gotisch, ' + FELL, size: 6.8 }) + txt(RX + 92, 52.6, 'Binding ×2 · Alternation ×3', { font: GAR, size: 4.8 });
  out += key(RX + 220, 39.4, 50, 13, 'Rules & board', r, { size: 4.4 });

  // ── The wares, catalogued: four figures in a row.
  const wares: { no: string; name: string; kind: string; rarity: string; price: string; draw: (cx: number, cy: number, rr: Rand) => string }[] = [
    { no: '309', name: 'Stone', kind: 'Stone', rarity: 'common', price: '$3', draw: (cx, cy, rr) => wareStone(cx, cy, rr) },
    { no: '992', name: 'Crossroads', kind: 'Relic', rarity: 'common', price: '$5', draw: (cx, cy, rr) => signpost(cx, cy, rr) },
    { no: '291', name: 'Polish', kind: 'Service', rarity: '', price: '$3', draw: (cx, cy, rr) => polishTag(cx, cy, rr) },
    { no: '346', name: 'The Wandering Sigil', kind: 'Relic', rarity: 'uncommon', price: '$7', draw: (cx, cy, rr) => sigilFrame(cx, cy, rr) },
  ];
  wares.forEach((w, i) => {
    const x = RX + 1 + i * 70;
    const y = 62;
    const cw = 63;
    const sel = i === 1;
    out += ruled(x, y, cw, 132, { double: sel, width: sel ? 1.2 : 0.7, fill: MARK });
    out += `<rect x="${x + 4}" y="${y + 4}" width="${cw - 8}" height="76" fill="none" stroke="${PRINT}" stroke-width="0.5"/>`;
    const cr = sub(r);
    out += toneLines([x + 4, y + 4, cw - 8, 76], 90, 1.2, (px, py) => 0.12 + 0.3 * smooth(20, 46, Math.hypot(px - (x + cw / 2), (py - (y + 42)) * 1.1)), { r: sub(cr) });
    out += w.draw(x + cw / 2, y + 42, cr);
    out += txt(x + cw / 2, y + 90, `No. ${w.no}`, { size: 4.4, anchor: 'middle', ls: 0.3 });
    out += txt(x + cw / 2, y + 101, w.name, { size: w.name.length > 12 ? 6 : 8.4, anchor: 'middle' });
    out += txt(x + cw / 2, y + 109, w.rarity ? `${w.kind} · ${w.rarity}` : w.kind, { font: FELL_SC, size: 4.2, anchor: 'middle', ls: 0.4, italic: false });
    out += lines(`M${x + 14} ${y + 113}h${cw - 28}`, 0.35, PRINT);
    out += txt(x + cw / 2, y + 126, w.price, { font: BOD, size: 11, anchor: 'middle', weight: 500 });
  });

  // ── The ware described.
  const DY = 200;
  out += ruled(RX, DY, 274, 54, { width: 0.8 });
  out += txt(RX + 8, DY + 9, 'Relic · common · hangs on your rack', { font: FELL_SC, size: 4.6, ls: 0.4 });
  out += txt(RX + 8, DY + 24, 'Crossroads', { size: 13 });
  out += para(RX + 8, DY + 35, 'Each direct mill gains +15 points for each of its points where four grooves meet.', 46, { font: GAR, size: 6.2 }).svg;
  out += lines(`M${RX + 188} ${DY + 6}v42`, 0.4, PRINT);
  out += key(RX + 196, DY + 7, 70, 16, 'Buy', r, { size: 6.4, price: '$5', primary: true });
  out += txt(RX + 231, DY + 35, 'Purse $64 → $59', { font: GAR, size: 6, anchor: 'middle' });
  out += txt(RX + 231, DY + 45, 'Shift-click a ware, or press B,', { italic: true, size: 3.8, anchor: 'middle' }) + txt(RX + 231, DY + 49.6, 'to buy it at once', { italic: true, size: 3.8, anchor: 'middle' });

  // ── The foot: the purse, restocking, and on to the next Measure.
  out += txt(RX + 2, 276, '$64', { font: BOD, size: 15, weight: 500 }) + txt(RX + 34, 275.4, 'in your purse', { font: FELL_SC, size: 4.8, ls: 0.4 });
  out += key(RX + 104, 262, 58, 17, 'Restock', r, { size: 5.6, price: '$2' });
  out += key(RX + 170, 261, 104, 19, 'Start Measure II', r, { size: 7, primary: true });

  const foot = marginNote('He has ~~two~~ the one crocodile.', 182, 291, rand(29), { anchor: 'end', size: 6.6, rotate: 0.5 });
  return leafOf('workshop', 'III', 'The workshop between Measures, drawn as an engraving', out, rand(8), foot);
}

function wareStone(cx: number, cy: number, r: Rand): string {
  // A price tag behind it on a string.
  let out = `<g transform="rotate(-16 ${cx - 12} ${cy + 6})">${ruled(cx - 26, cy - 2, 22, 12, { fill: LEAF, width: 0.6 })}<circle cx="${cx - 22}" cy="${cy + 4}" r="1.2" fill="none" stroke="${PRINT}" stroke-width="0.5"/></g>`;
  out += lines(curve([pt(cx - 22, cy + 8), pt(cx - 18, cy + 20), pt(cx - 8, cy + 16)]), 0.4, PRINT);
  out += stone(cx + 3, cy - 2, 19, 'green', r, { mark: 'dots' });
  return out;
}

function signpost(cx: number, cy: number, r: Rand): string {
  let out = '';
  out += lines(fill(inEllipse(cx + 6, cy + 30, 16, 3), [cx - 12, cy + 26, 36, 8], 0, 0.6, { r }), 0.3, PRINT);
  out += tuft(cx - 4, cy + 31, 5, sub(r)) + tuft(cx + 6, cy + 31, 4, sub(r));
  const post = [pt(cx - 2, cy + 31), pt(cx - 2, cy - 26), pt(cx + 2, cy - 26), pt(cx + 2, cy + 31)];
  out += `<path d="${poly(post, true)}" fill="${MARK}"/>` + toneLines([cx - 2, cy - 26, 4, 57], 90, 0.6, (x) => (x > cx ? 0.7 : 0.15), { r: sub(r) }) + lines(poly([...post, post[0]]), 0.6, PRINT);
  out += `<path d="M${cx - 3} ${cy - 26}l3 -6l3 6z" fill="${MARK}" stroke="${PRINT}" stroke-width="0.6"/>`;
  const arm = (y: number, dir: 1 | -1, len: number, tilt: number) => {
    const a: Pt[] = [pt(cx, y - 3.4), pt(cx + dir * (len - 4), y - 3.4 + tilt), pt(cx + dir * len, y + tilt), pt(cx + dir * (len - 4), y + 3.4 + tilt), pt(cx, y + 3.4)];
    let s = `<path d="${poly(a, true)}" fill="${MARK}"/>`;
    s += toneLines([cx - len - 1, y - 6, len * 2 + 2, 12], 0, 0.7, (x, yy) => (inPoly(a)(x, yy) ? (yy > y + tilt * ((x - cx) / len) * dir + 1.6 ? 0.5 : 0.1) : 0), { r: sub(r) });
    s += solid(pen([...a, a[0]], 0.7, { profile: EVEN, straight: true, min: 0.85, r }), PRINT);
    return s;
  };
  out += arm(cy - 17, -1, 22, -1) + arm(cy - 6, 1, 24, 1.4) + arm(cy + 6, -1, 18, 2);
  // The fourth arm, down on the ground, pointing at the ground.
  const down: Pt[] = [pt(cx + 8, cy + 28), pt(cx + 22, cy + 26), pt(cx + 25, cy + 29), pt(cx + 22, cy + 31.4), pt(cx + 8, cy + 31.6)];
  out += `<path d="${poly(down, true)}" fill="${MARK}"/>` + lines(poly([...down, down[0]]), 0.6, PRINT);
  return out;
}

function polishTag(cx: number, cy: number, r: Rand): string {
  let out = `<g transform="rotate(-8 ${cx} ${cy})">`;
  const tag: Pt[] = [pt(cx - 18, cy - 16), pt(cx + 22, cy - 16), pt(cx + 22, cy + 18), pt(cx - 18, cy + 18), pt(cx - 26, cy + 1)];
  out += lines(fill(inPoly(tag.map((p) => pt(p.x + 2, p.y + 2))), [cx - 28, cy - 18, 54, 40], 45, 0.6, { r, keep: (x, y) => !inPoly(tag)(x, y) }), 0.3, PRINT);
  out += `<path d="${poly(tag, true)}" fill="${LEAF}"/>` + solid(pen([...tag, tag[0]], 0.8, { profile: EVEN, straight: true, min: 0.85, r }), PRINT);
  let rl = '';
  for (let y = cy - 10; y < cy + 16; y += 3) rl += `M${cx - 12} ${y}H${cx + 18}`;
  out += lines(rl, 0.25, PRINT, ' opacity="0.6"');
  out += `<circle cx="${cx - 20}" cy="${cy + 1}" r="2" fill="${MARK}" stroke="${PRINT}" stroke-width="0.7"/>`;
  // A ring on it, being polished by a small cloth.
  out += `<circle cx="${cx + 3}" cy="${cy + 2}" r="9" fill="none" stroke="${PRINT}" stroke-width="3.4"/><circle cx="${cx + 3}" cy="${cy + 2}" r="9" fill="none" stroke="${MARK}" stroke-width="0.6" stroke-dasharray="3 4"/>`;
  out += `<rect x="${cx + 7}" y="${cy - 14}" width="9" height="6" rx="1.5" fill="${MARK}" stroke="${PRINT}" stroke-width="1.6" transform="rotate(30 ${cx + 11} ${cy - 11})"/>`;
  out += `</g>`;
  out += lines(curve([pt(cx - 22, cy - 2), pt(cx - 26, cy - 22), pt(cx - 16, cy - 36)]), 0.45, PRINT);
  // Sparkles, because it worked.
  out += star(cx + 18, cy - 4, 2.6, sub(r), 4, PRINT) + star(cx + 22, cy + 10, 1.8, sub(r), 4, PRINT);
  return out;
}

function sigilFrame(cx: number, cy: number, r: Rand): string {
  let out = '';
  const f = { x: cx - 22, y: cy - 22, w: 44, h: 34 };
  out += lines(fill((x, y) => x > f.x + 3 && x < f.x + f.w + 3 && y > f.y + 3 && y < f.y + f.h + 3 && !(x < f.x + f.w && y < f.y + f.h), [f.x, f.y, f.w + 4, f.h + 4], 45, 0.6, { r }), 0.3, PRINT);
  out += `<rect x="${f.x}" y="${f.y}" width="${f.w}" height="${f.h}" fill="${MARK}"/>`;
  out += toneLines([f.x, f.y, f.w, f.h], 45, 0.8, (x, y) => (x < f.x + 4 || x > f.x + f.w - 4 || y < f.y + 4 || y > f.y + f.h - 4 ? 0.55 : 0), { r: sub(r) });
  const inn = { x: f.x + 5, y: f.y + 5, w: f.w - 10, h: f.h - 10 };
  out += `<rect x="${inn.x}" y="${inn.y}" width="${inn.w}" height="${inn.h}" fill="${PIGMENT.verdigris}" opacity="0.4"/>`;
  out += toneRows(rowsBetween(inn.y, inn.y + inn.h, 0.9, 1.2, sub(r)), inn.x, inn.x + inn.w, () => 0.62, { r: sub(r), step: 0.6 });
  // The sigil, which is not where it was a moment ago.
  out += lines(`M${cx - 8} ${cy - 2}l6 -8l5 10l6 -8M${cx - 6} ${cy - 10}h12`, 1.5, MARK);
  out += lines(`M${cx - 14} ${cy - 6}l6 -8l5 10l6 -8M${cx - 12} ${cy - 14}h12`, 0.4, MARK, ' stroke-dasharray="1 0.8"');
  out += `<rect x="${f.x}" y="${f.y}" width="${f.w}" height="${f.h}" fill="none" stroke="${PRINT}" stroke-width="0.9"/><rect x="${inn.x}" y="${inn.y}" width="${inn.w}" height="${inn.h}" fill="none" stroke="${PRINT}" stroke-width="0.6"/>`;
  out += `<circle cx="${f.x + 1.6}" cy="${f.y + 1.6}" r="3" fill="${MARK}" stroke="${PRINT}" stroke-width="0.7"/>`;
  // A wax seal on a ribbon, hanging off the frame.
  out += lines(`M${cx + 16} ${f.y + f.h}l2 10`, 0.6, PRINT);
  out += `<circle cx="${cx + 18.4}" cy="${f.y + f.h + 14}" r="5" fill="${PRINT}"/>` + lines(`M${cx + 16} ${f.y + f.h + 13}l2.4 2.6l2.4 -3.6`, 0.6, MARK);
  return out;
}

/* ───────────── IV. An Omen ───────────── */

function omen(): string {
  const r = rand(hash('pw-omen'));
  let out = '';
  // The book open across the leaf: the gutter down the middle, the left page set in type.
  const G = 238;
  out += toneLines([G - 22, 8, 44, SH - 16], 90, 1.3, (x) => 0.38 * (1 - smooth(0, 20, Math.abs(x - G))), { r: sub(r) });
  out += lines(`M${G} 8V${SH - 8}`, 0.6, PRINT);
  const def = OMEN_DEFS['black-sun'];
  const x0 = 30;
  out += txt(x0, 40, 'Measure IX', { font: FELL_SC, size: 6, ls: 0.6 });
  out += txt(G - 16, 40, 'A Final Omen', { font: FELL_SC, size: 6, ls: 0.6, anchor: 'end' });
  out += lines(`M${x0} 45H${G - 16}`, 0.8, PRINT) + lines(`M${x0} 47H${G - 16}`, 0.3, PRINT);
  out += txt(x0, 72, def.name, { size: 24 });
  out += txt(x0, 84, 'its plate opposite, under the tissue', { italic: true, size: 5.6 });
  const obs = para(x0, 101, def.observation, 64, { font: GAR, italic: true, size: 6.6, lead: 9 });
  // A drop capital for the observation.
  out += obs.svg;
  let y = obs.end + 14;
  out += ruled(x0, y, G - 16 - x0, 50, { width: 0.8 });
  out += txt(x0 + 6, y + 10, 'What it does', { font: FELL_SC, size: 5.4, ls: 0.5 });
  out += para(x0 + 6, y + 21, def.effect, 66, { font: GAR, size: 6.6, lead: 8.6 }).svg;
  out += txt(x0 + 6, y + 45, `Affects: ${def.affects.join(', ')}`, { italic: true, size: 5 });
  y += 62;
  out += key(x0 + 28, y, 136, 20, 'Begin the Measure', r, { size: 7.6, primary: true });
  out += manicule(x0 + 14, y + 10, 12, sub(r));

  // ── The right page: the plate, tipped in, and its tissue guard half turned back.
  const raw = omenPlate('black-sun') ?? '';
  const pw = 196;
  const ph = (pw * 262) / 200;
  const px = G + (SW - G - pw) / 2 + 2;
  const py = (SH - ph) / 2 + 2;
  out += hatchShadow(px, py, pw, ph, r, 1.4);
  out += raw.replace(/<svg class="omen-plate"/, `<svg x="${n2(px)}" y="${n2(py)}" width="${pw}" height="${n2(ph)}"`);
  // The tissue: thin paper bound in at the gutter side, lying over the left of the plate, its free
  // edge lifted and curling back so the picture can be seen.
  const edge = (t: number) => pt(px + pw * 0.2 + Math.sin(t * Math.PI) * 6 + t * 4, py - 2 + t * (ph + 4));
  const tissue: Pt[] = [pt(px - 3, py - 2), ...Array.from({ length: 13 }, (_, i) => edge(i / 12)), pt(px - 3, py + ph + 2)];
  out += `<path d="${poly(tissue, true)}" fill="#f6efdc" opacity="0.74"/>`;
  // Its free edge, turned back on itself along the top: the underside shows, a little darker.
  const curl: Pt[] = [edge(0), pt(edge(0).x + 14, py - 2), edge(0.16)];
  out += `<path d="${poly(curl, true)}" fill="#f8f2e2"/>` + toneLines([edge(0).x - 2, py - 3, 20, ph * 0.2], 60, 1, (x, yy) => (inPoly(curl)(x, yy) ? 0.22 : 0), { r: sub(r) });
  out += lines(poly([...curl, curl[0]]), 0.4, PRINT, ' opacity="0.7"');
  out += lines(poly(Array.from({ length: 13 }, (_, i) => edge(i / 12))), 0.4, PRINT, ' opacity="0.5"');
  // The edge's shadow on the plate, in a few short lines.
  out += lines(fill((x, yy) => { const e = edge((yy - py + 2) / (ph + 4)); return x > e.x && x < e.x + 2.2; }, [px + pw * 0.2, py, 16, ph], 80, 0.9, { r }), 0.3, PRINT, ' opacity="0.5"');
  // Through the tissue, the caption printed on its other side, backwards.
  out += `<text transform="translate(${n2(px + pw * 0.1)} ${n2(py + ph * 0.5)}) rotate(-90) scale(-1 1)" font-family="${FELL}" font-style="italic" font-size="5.4" fill="${PRINT}" opacity="0.32" text-anchor="middle">The Black Sun, as it was painted.</text>`;

  const foot = marginNote('Do not lift the tissue ~~at night~~ at all.', x0, SH - 18, rand(31), { size: 7, rotate: -1 });
  return leafOf('omen', 'IV', 'An Omen announced, its plate tipped into a book, drawn as an engraving', out, rand(9), foot);
}

/* ───────────── the page ───────────── */

const SCREENS: Record<string, () => string> = { study, table, workshop, omen };
const params = new URLSearchParams(location.search);
const only = params.get('s');
const main = document.getElementById('world')!;
document.body.style.cssText = 'margin:0;background:#2a221a;color:#e9ddbf;font-family:"EB Garamond",serif;';
document.fonts.ready.then(() => {
  if (only && SCREENS[only]) {
    main.style.cssText = 'width:100vw;height:100vh;display:grid;place-items:center;overflow:hidden';
    main.innerHTML = SCREENS[only]();
    const svg = main.querySelector('svg')!;
    svg.style.cssText = 'width:min(100vw, 160vh);height:auto;display:block';
  } else {
    main.style.cssText = 'max-width:1440px;margin:0 auto;padding:24px;display:grid;gap:28px';
    main.innerHTML = `<header style="font-family:'IM Fell English',serif"><h1 style="font-weight:400;margin:0 0 6px">The whole game as a book of plates</h1><p style="margin:0;max-width:72ch;opacity:.8">A prototype: the study, the table, the workshop and an Omen, each drawn the way the Omens' plates are drawn. Not wired to the game. <code>?s=study</code>, <code>table</code>, <code>workshop</code> or <code>omen</code> shows one alone.</p></header>` +
      Object.entries(SCREENS).map(([id, fn]) => `<figure style="margin:0"><a href="?s=${id}" style="display:block">${fn()}</a></figure>`).join('');
    for (const svg of main.querySelectorAll('svg.screen')) (svg as SVGElement).style.cssText = 'width:100%;height:auto;display:block';
  }
  document.body.dataset.ready = '1';
});
void ((_: unknown) => 0)([SWELL, smoke]);
