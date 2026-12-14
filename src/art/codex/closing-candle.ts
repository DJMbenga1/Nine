import { type CodexArt, CX, INK, PIGMENT } from './frame';
import type { Pt, Rand } from '../rough';
import { EVEN, SWELL, TAPER, arcPts, curve, fill, inEllipse, lines, n2, pen, poly, pt, solid, wash } from '../ink';

/**
 * The record of an Attempt that fell quiet, its right-hand picture: a candle in its chamberstick,
 * just put out. The wick still glows at its tip and one thread of smoke goes up and turns over. The
 * snuffer stands where it was put down. A moth that had been circling the flame has settled on the
 * candle and gone to sleep there, and the three stones of the last mill are stacked beside it.
 */

const P = CX.print;
const X = 70;
/** The table's front edge. */
const EDGE = 110;
/** The dish's middle, and the candle's top and its wick's tip. */
const DISH = 100.5;
const TOP = 40;
const TIP = pt(67.8, 34.2);

/**
 * Straight hatching between two straight guides, a to b and c to d: each line a blend of the two,
 * spaced closer toward the second guide when bias is under 1, and drawn only over `span` of its
 * length. Cheaper on the page than following curved guides, and all a cylinder needs.
 */
function ruled(a: Pt, b: Pt, c: Pt, d: Pt, count: number, bias: number, span: (u: number) => [number, number]): string {
  let out = '';
  for (let k = 1; k < count; k++) {
    const u = (k / count) ** bias;
    const [t0, t1] = span(u);
    if (t1 - t0 < 0.03) continue;
    const p = pt(a.x + (c.x - a.x) * u, a.y + (c.y - a.y) * u);
    const q = pt(b.x + (d.x - b.x) * u, b.y + (d.y - b.y) * u);
    out += `M${n2(p.x + (q.x - p.x) * t0)} ${n2(p.y + (q.y - p.y) * t0)}L${n2(p.x + (q.x - p.x) * t1)} ${n2(p.y + (q.y - p.y) * t1)}`;
  }
  return out;
}

function table(r: Rand): string {
  let out = '';
  // The table's front, with its grain along it, closer together under the lip.
  let grain = '';
  for (const [i, y] of [112.2, 114.2, 117].entries()) grain += curve([pt(0, y), pt(54, y + Math.sin(i * 2) * 0.4), pt(108, y - 0.3), pt(160, y + 0.2)]);
  out += lines(grain, 0.36, P);
  out += lines(`M0 ${EDGE}L160 ${EDGE + 0.3}`, 1.2, P);
  // Shadows cast on the table top, away from the light at the upper left.
  out += lines(fill(inEllipse(85, DISH + 4.4, 35, 4.4), [48, DISH - 2, 76, 11], -6, 1.1, { r, keep: (x, y) => y > DISH + 2.6 && x > 64 }), 0.3, P);
  out += lines(fill(inEllipse(139, 107.6, 15, 2.2), [122, 104, 34, 6], -6, 1.1, { r, keep: (_x, y) => y > 106.8 }), 0.3, P);
  return out;
}

/** The snuffer, stood on its mouth like a little hat, its long handle out to the side and its finger ring at the end. */
function snuffer(r: Rand): string {
  let out = '';
  const apex = pt(22.6, 90.6);
  out += wash(poly([apex, pt(29.4, 106), pt(15.6, 106)], true), PIGMENT.ochre, 0.45, r, 0.4);
  out += lines(ruled(pt(23.4, 91.6), pt(29.2, 105.6), pt(21.8, 91.6), pt(16, 105.6), 7, 0.7, (u) => [0.1, u < 0.5 ? 1 : 0.3]), 0.3, P);
  out += solid(pen([apex, pt(15.6, 106)], 0.6, { profile: EVEN, r }) + pen([apex, pt(29.4, 106)], 1.1, { profile: EVEN, r }), P);
  out += solid(pen(arcPts(22.5, 106, 6.9, 1.6, 0, 180, 5), 0.9, { profile: EVEN, r }), P);
  out += `<circle cx="${n2(apex.x)}" cy="${n2(apex.y - 0.6)}" r="1" fill="${P}"/>`;
  out += solid(pen([pt(20.6, 95.4), pt(14, 92.4), pt(8.8, 89.4)], 1.1, { profile: EVEN, min: 0.7, r }), P);
  out += lines(curve(arcPts(6.4, 88, 2.8, 2.6, 0, 360, 8)), 0.95, P);
  return out;
}

function chamberstick(r: Rand): string {
  let out = '';
  // The dish, its rim and its well, and the ring to carry it by.
  out += wash(poly(arcPts(X, DISH, 34, 7.6, 0, 360, 20), true), PIGMENT.ochre, 0.38, r, 0.6);
  out += lines(fill(inEllipse(X, DISH, 34, 7.6), [X - 35, DISH - 8, 70, 17], -4, 1, { r, keep: (x, y) => y > DISH + 2.4 && x > X + 4 }), 0.3, P);
  out += lines(curve(arcPts(X, DISH - 0.6, 27, 5.2, 180, 360, 10)), 0.42, P);
  out += solid(pen(arcPts(X, DISH, 34, 7.6, 0, 180, 6), 1.4, { profile: SWELL, min: 0.5, r }), P);
  out += lines(curve(arcPts(X, DISH, 34, 7.6, 180, 360, 10)), 0.6, P);
  out += lines(curve(arcPts(X, DISH + 2, 34, 7.6, 14, 166, 7)), 0.55, P);
  out += lines(curve(arcPts(X + 40, DISH - 1.6, 6.6, 5, 0, 360, 10)), 1.5, P);
  // The socket.
  const top = 89;
  out += wash(`M${X - 8.4} ${DISH - 1}L${X - 8.4} ${top}L${X + 8.4} ${top}L${X + 8.4} ${DISH - 1}Z`, PIGMENT.ochre, 0.42, r, 0.3);
  out += lines(ruled(pt(X - 8.4, top + 0.4), pt(X - 8.4, DISH - 1.2), pt(X + 8.4, top + 0.4), pt(X + 8.4, DISH - 1.2), 9, 0.55, (u) => (u > 0.5 || u < 0.12 ? [0, 1] : [0, 0])), 0.32, P);
  out += solid(pen([pt(X - 8.4, top + 0.2), pt(X - 8.4, DISH - 1)], 0.6, { profile: EVEN, r }) + pen([pt(X + 8.4, top + 0.2), pt(X + 8.4, DISH - 1)], 1.1, { profile: EVEN, r }), P);
  out += lines(curve(arcPts(X, top, 9.4, 2.2, 0, 360, 10)), 0.7, P);
  return out;
}

function candle(r: Rand): string {
  let out = '';
  const l = [pt(X - 6.6, 88.6), pt(X - 6.5, TOP + 0.8)];
  const rt = [pt(X + 6.6, 88.6), pt(X + 6.4, TOP)];
  // Wax is white and soft: a little shading, all on its far side.
  out += lines(ruled(l[0], l[1], rt[0], rt[1], 9, 0.4, (u) => [0.05, u > 0.62 ? 1 : u > 0.45 ? 0.45 : 0]), 0.3, P);
  out += solid(pen(l, 0.6, { profile: EVEN, r }) + pen(rt, 1.1, { profile: EVEN, r }), P);
  out += lines(curve(arcPts(X, TOP + 0.4, 6.5, 1.8, 0, 180, 6)), 0.55, P) + lines(curve(arcPts(X, TOP + 0.4, 6.5, 1.8, 180, 360, 6)), 0.32, P);
  // Two drips that ran and set, one of them most of the way to the socket.
  out += lines(curve([pt(X - 4.8, TOP + 1.6), pt(X - 4.9, TOP + 10), pt(X - 3.6, TOP + 13.4), pt(X - 2.4, TOP + 10), pt(X - 2.6, TOP + 1.8)]), 0.36, P);
  out += lines(curve([pt(X + 2.8, TOP + 1.6), pt(X + 2.5, TOP + 24), pt(X + 3.3, TOP + 37), pt(X + 4.6, TOP + 39.6), pt(X + 5.3, TOP + 36), pt(X + 4.6, TOP + 22), pt(X + 4.4, TOP + 1.8)]), 0.36, P);
  // The wick, bent over and black, with the last of the glow at its tip.
  out += solid(pen([pt(X, TOP + 0.2), pt(X - 0.3, TOP - 2.8), pt(TIP.x + 0.8, TIP.y + 1.4), TIP], 1.1, { profile: TAPER, min: 0.5, r }), P);
  out += `<circle class="cx-ember" cx="${n2(TIP.x)}" cy="${n2(TIP.y)}" r="1.15" fill="${PIGMENT.vermilion}"/><circle cx="${n2(TIP.x - 0.25)}" cy="${n2(TIP.y - 0.25)}" r="0.55" fill="${INK.gilt}"/>`;
  return out;
}

/** The moth, asleep on the candle's side: wings folded flat into a broad arrowhead, its feathered antennae up. */
function moth(r: Rand): string {
  let out = '';
  const head = pt(X + 0.6, 57.4);
  const wing = [head, pt(X + 3.6, 58.6), pt(X + 7.6, 64.4), pt(X + 8.2, 68.2), pt(X + 5.2, 68), pt(X + 3, 66.8), pt(X + 0.6, 67.8), pt(X - 1.8, 66.8), pt(X - 4, 68), pt(X - 7, 68.2), pt(X - 6.4, 64.4), pt(X - 2.4, 58.6)];
  const shape = poly(wing, true);
  out += solid(shape, CX.slipPaperWarm);
  out += wash(shape, PIGMENT.ochre, 0.6, r, 0.25);
  // Its markings: a dark band across each wing, a spot, and the fringe of the far wing in shadow.
  out += lines(curve([pt(X - 5.4, 63.8), pt(X - 2.6, 62.6), pt(X + 0.6, 63.6), pt(X + 3.8, 62.6), pt(X + 6.6, 63.8)]), 0.6, INK.umber);
  out += lines(fill((x, y) => y > 64 + Math.abs(x - X - 0.6) * 0.1 && y < 67.6 && x > X + 1.4 && x < X + 8, [X, 63, 9, 6], 60, 0.8, { r }), 0.3, P);
  out += `<circle cx="${n2(X - 4.2)}" cy="65.8" r="0.5" fill="${INK.umber}"/><circle cx="${n2(X + 5.4)}" cy="65.8" r="0.5" fill="${INK.umber}"/>`;
  out += lines(`M${n2(head.x)} ${n2(head.y + 1)}L${n2(X + 0.6)} 67.4`, 0.3, P);
  out += lines(poly(wing, true), 0.55, P);
  out += `<circle cx="${n2(head.x)}" cy="${n2(head.y - 0.2)}" r="1.25" fill="${P}"/>`;
  let feather = '';
  for (const tipX of [-4.2, 5.4]) {
    const a = pt(head.x + Math.sign(tipX) * 0.5, head.y - 0.9);
    const b = pt(head.x + tipX, head.y - 5.6);
    feather += `M${n2(a.x)} ${n2(a.y)}L${n2(b.x)} ${n2(b.y)}`;
    for (let k = 1; k < 5; k++) {
      const t = k / 5;
      const x = a.x + (b.x - a.x) * t;
      const y = a.y + (b.y - a.y) * t;
      const s = 0.9 * Math.sin(t * Math.PI) + 0.25;
      feather += `M${n2(x - s)} ${n2(y - s * 0.4)}L${n2(x)} ${n2(y + 0.4)}L${n2(x + s)} ${n2(y - s * 0.4)}`;
    }
  }
  out += lines(feather, 0.32, P);
  return out;
}

/** The three stones of the last mill, stacked and put by: three reds, as a mill is one color. */
function stones(r: Rand): string {
  let out = '';
  const rx = 12.4;
  const ry = 3.6;
  const h = 3.4;
  const stack: [number, number, string][] = [[137, 106.4, PIGMENT.oxblood], [138.4, 102.6 - 0.4, PIGMENT.oxblood], [136.6, 98.8 - 0.8, PIGMENT.oxblood]];
  for (const [x, y, color] of stack) {
    const top = y - h;
    const body = [...arcPts(x, top, rx, ry, 180, 360, 8), ...arcPts(x, y, rx, ry, 0, 180, 8)];
    out += solid(poly(body, true), CX.slipPaper);
    out += wash(poly(body, true), color, 0.62, r, 0.3);
    out += lines(fill(inEllipse(x, top, rx, ry), [x - rx, top - ry, rx * 2, ry * 2], -10, 1.1, { r, keep: (px) => px > x + 5 }), 0.26, P);
    out += lines(curve(arcPts(x, y, rx, ry, 0, 180, 7)), 0.95, P);
    out += lines(curve(arcPts(x, top, rx, ry, 0, 360, 10)) + `M${n2(x - rx)} ${n2(top)}L${n2(x - rx)} ${n2(y)}M${n2(x + rx)} ${n2(top)}L${n2(x + rx)} ${n2(y)}`, 0.5, P);
    out += lines(curve(arcPts(x - 3, top - 0.6, 6, 1.4, 196, 290, 4)), 0.6, INK.bone, ' opacity="0.85"');
  }
  return out;
}

/** One thread of smoke from the wick: a ribbon that turns over on itself as it rises and drifts. */
function smoke(r: Rand): string {
  const steps = 22;
  const ph = r() * 6.28;
  const mid: Pt[] = [];
  const width: number[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    mid.push(pt(TIP.x + Math.sin(ph + t * 7.4) * (0.6 + t * 4.4) + t * t * 10, TIP.y - 1 - t * 33));
    width.push((0.3 + t * 2.6) * Math.abs(Math.cos(t * 8.6 + 0.4)) + 0.18);
  }
  const a: Pt[] = [];
  const b: Pt[] = [];
  for (let i = 0; i <= steps; i++) {
    const p = mid[Math.max(0, i - 1)];
    const q = mid[Math.min(steps, i + 1)];
    const len = Math.hypot(q.x - p.x, q.y - p.y) || 1;
    const nx = -(q.y - p.y) / len;
    const ny = (q.x - p.x) / len;
    a.push(pt(mid[i].x + nx * width[i], mid[i].y + ny * width[i]));
    b.push(pt(mid[i].x - nx * width[i], mid[i].y - ny * width[i]));
  }
  // Fainter as it goes: the top of it one hair only.
  const cut = Math.round(steps * 0.7);
  return `<g class="cx-smoke">${lines(curve(a.slice(0, cut + 1)) + curve(b.slice(0, cut + 1)), 0.36, P, ' opacity="0.85"')}${lines(curve(mid.slice(cut)), 0.32, P, ' opacity="0.6"')}</g>`;
}

export const art: CodexArt = {
  kind: 'emblem',
  manner: 'philosophy',
  label: 'the candle put out, a moth asleep on it, and the last mill stacked',
  draw: (r) => table(r) + snuffer(r) + chamberstick(r) + stones(r) + candle(r) + moth(r) + smoke(r),
};
