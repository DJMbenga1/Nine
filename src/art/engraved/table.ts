import { arcPts, dots, EVEN, fill, inEllipse, lines, n2, pen, poly, pt, smooth, solid, stipple, toneLines } from '../ink';
import type { BoardGeometry } from '../../game/board';
import { FONT, MARK, PIGMENT, PRINT, hatchShadow, plate, ruled, seeded, sub, txt } from './kit';

/**
 * The table, engraved (plate II): the gauges in the head of the plate, the Measure's wheel, the title
 * slip, the board's ground and its drilled points, the pegs for actions. Each keeps the classes and the
 * moving parts the table's code reads (a needle, a socket, a ray), so only the drawing differs.
 */

/**
 * The score, as the prototype's plate II draws it (Fig. 1): a half dial at (42, 47) in the plate's units,
 * its rim cut in lines toward the hub, thirty ticks, the stretch past the target washed in vermilion,
 * and a tapered needle on a small hub. The drawing is in the plate's own coordinates, so laid on the
 * plate it falls exactly on the prototype's; on the plate the face is the plate's, and only the needle
 * (`.needle`, turned by the page) and its hub are shown (`.dial-face` is hidden there).
 */
export function egTallyDial(targetShare: number): string {
  const r = seeded('eg-tally');
  const g = pt(42, 47);
  let face = `<path d="M${g.x - 24} ${g.y}A24 24 0 0 1 ${g.x + 24} ${g.y}Z" fill="${MARK}"/>`;
  face += toneLines([g.x - 25, g.y - 25, 50, 25], 90, 0.7, (x, y) => (Math.hypot(x - g.x, y - g.y) < 24 && Math.hypot(x - g.x, y - g.y) > 20.4 && y < g.y ? 0.65 : 0), { r: sub(r) });
  const arc = Math.PI * 19;
  face += `<path d="M${g.x - 19} ${g.y}A19 19 0 0 1 ${g.x + 19} ${g.y}" fill="none" stroke="${PIGMENT.vermilion}" stroke-width="3" stroke-dasharray="0 ${n2(arc * targetShare)} ${n2(arc * (1 - targetShare) + 0.1)} 100" opacity="0.7"/>`;
  let gt = '';
  for (let k = 0; k <= 30; k++) {
    const a = Math.PI + (k / 30) * Math.PI;
    const l = k % 5 ? 2.2 : 4;
    gt += `M${n2(g.x + Math.cos(a) * 19.6)} ${n2(g.y + Math.sin(a) * 19.6)}L${n2(g.x + Math.cos(a) * (19.6 - l))} ${n2(g.y + Math.sin(a) * (19.6 - l))}`;
  }
  face += lines(gt, 0.35, PRINT);
  face += solid(pen([...arcPts(g.x, g.y, 24, 24, 180, 360, 30)], 1.2, { profile: EVEN, min: 0.8, r }) + pen([pt(g.x - 25, g.y), pt(g.x + 25, g.y)], 1.2, { profile: EVEN, straight: true, r }), PRINT);
  const blade = solid(pen([pt(g.x, g.y + 3), pt(g.x, g.y - 18)], 1.1, { profile: (t) => 1 - t * 0.8, straight: true, min: 0.15, r: seeded('eg-tally-needle') }), PRINT);
  const needle = `<g class="needle" style="transform-origin:${g.x}px ${g.y}px">${blade}</g><circle cx="${g.x}" cy="${g.y}" r="1.6" fill="${PRINT}"/>`;
  return plate(50, 30, `<g class="dial-face">${face}</g>${needle}`, { className: 'dial tally-dial', attrs: 'overflow="visible"' }).replace('viewBox="0 0 50 30"', 'viewBox="17 21 50 30"');
}

/**
 * The Phenomena, as the prototype draws it: a small round dial at (372, 36), sixteen ticks, a wedge of
 * vermilion where things stand loudest, and a fine tapered needle (`.needle`, turned by the page).
 */
export function egComposureDial(): string {
  const r = seeded('eg-composure');
  const pd = pt(372, 36);
  let face = `<circle cx="${pd.x}" cy="${pd.y}" r="11" fill="${MARK}"/>`;
  face += solid(pen(arcPts(pd.x, pd.y, 11, 11, 0, 360, 30), 1, { profile: EVEN, min: 0.8, r }), PRINT);
  face += `<path d="M${pd.x} ${pd.y}L${pd.x + 8.6} ${pd.y + 2}A9 9 0 0 1 ${pd.x + 4} ${pd.y + 8}Z" fill="${PIGMENT.vermilion}" opacity="0.6"/>`;
  let ticks = '';
  for (let k = 0; k < 16; k++) {
    const a = (k / 16) * Math.PI * 2;
    ticks += `M${n2(pd.x + Math.cos(a) * 9)} ${n2(pd.y + Math.sin(a) * 9)}L${n2(pd.x + Math.cos(a) * 7.4)} ${n2(pd.y + Math.sin(a) * 7.4)}`;
  }
  face += lines(ticks, 0.35, PRINT);
  const blade = solid(pen([pt(pd.x, pd.y), pt(pd.x, pd.y - 8.54)], 0.9, { profile: (t) => 1 - t * 0.7, straight: true, r: seeded('eg-composure-needle') }), PRINT);
  return plate(24, 24, `<g class="dial-face">${face}</g><g class="needle" style="transform-origin:${pd.x}px ${pd.y}px">${blade}</g>`, { className: 'dial composure-dial', attrs: 'overflow="visible"' }).replace('viewBox="0 0 24 24"', 'viewBox="360 24 24 24"');
}

/**
 * The Measure, as the prototype draws it (Fig. 2): a wheel at (67, 94), its band cut in upright lines
 * darker to the right, and nine ports round it. The ports keep their classes, so the Measure in hand,
 * the kept ones and the Omens' three are told by the stylesheet.
 */
export function egMeasureDial(): string {
  const r = seeded('eg-measure');
  const mw = pt(67, 94);
  let face = `<circle class="m-rim" cx="${mw.x}" cy="${mw.y}" r="24" fill="${MARK}"/>`;
  face += toneLines([mw.x - 25, mw.y - 25, 50, 50], 90, 0.75, (x, y) => { const d = Math.hypot(x - mw.x, y - mw.y); return d < 24 && d > 18 ? 0.55 + 0.25 * smooth(mw.x - 20, mw.x + 20, x) : 0; }, { r: sub(r) });
  face += solid(pen(arcPts(mw.x, mw.y, 24, 24, 0, 360, 40), 1.1, { profile: EVEN, min: 0.85, r }) + pen(arcPts(mw.x, mw.y, 18, 18, 0, 360, 36), 0.6, { profile: EVEN, min: 0.85, r }), PRINT);
  const marks = Array.from({ length: 9 }, (_, i) => {
    const a = ((i * 40 - 90) * Math.PI) / 180;
    const x = mw.x + Math.cos(a) * 21;
    const y = mw.y + Math.sin(a) * 21;
    const omen = (i + 1) % 3 === 0 ? ' omen-slot' : '';
    return `<g class="m-mark${omen}" data-m="${i + 1}"><circle class="m-socket" cx="${n2(x)}" cy="${n2(y)}" r="2.2"/><circle class="m-fill" cx="${n2(x)}" cy="${n2(y)}" r="2.2"/></g>`;
  }).join('');
  return plate(48, 48, `<g class="dial-face">${face}</g>${marks}`, { className: 'measure-dial', attrs: 'overflow="visible"' }).replace('viewBox="0 0 48 48"', 'viewBox="43 70 48 48"');
}

/**
 * The title: a slip ruled twice, raised off the leaf on a hatched shadow, the name set in capitals.
 * The board's name is lettered under it by the page (the `.maker` line). Same box as the painted
 * plaque (0 0 316 98).
 */
export function egPlaque(): string {
  const r = seeded('eg-plaque');
  let out = hatchShadow(6, 6, 300, 82, r, 6, 2.2, 0.8);
  out += ruled(6, 6, 300, 82, { double: true, fill: MARK, width: 2.2, inset: 5 });
  out += txt(156, 56, 'NINEFOLD', { font: FONT.fellSc, size: 40, anchor: 'middle', ls: 6 });
  return plate(316, 98, out, { className: 'plaque-art' });
}

/**
 * The board's ground: a fine rule inside the frame, the board's own figures and history (printed by
 * the press), and the rose at its heart, a star of nine points in a ticked ring. The rays keep their
 * class and number, so each lights as the painted ones do.
 */
export function egHeart(geometry: BoardGeometry, room: { radius: number; occupied: boolean }, decor: string, history: string): string {
  const r = seeded(`eg-heart-${geometry.id}`);
  const halo = room.occupied ? Math.min(11.5, room.radius) : room.radius;
  // The prototype's rose, in its own measure: a ring of 20, rays from 8 to 17, spokes from 7 to 12 and a
  // ball of 4.4. One unit here is that ring's twentieth.
  const u = halo / 20;
  const r0 = room.occupied ? halo * 0.56 : 8 * u;
  const r1 = room.occupied ? halo * 0.94 : 17 * u;
  let edges = '';
  const rays = Array.from({ length: 9 }, (_, i) => {
    const a = ((i * 40 - 90) * Math.PI) / 180;
    const half = 0.32;
    const tip = pt(50 + Math.cos(a) * r1, 50 + Math.sin(a) * r1);
    const left = pt(50 + Math.cos(a - half) * r0, 50 + Math.sin(a - half) * r0);
    const right = pt(50 + Math.cos(a + half) * r0, 50 + Math.sin(a + half) * r0);
    const mid = pt(50 + Math.cos(a) * r0 * 0.92, 50 + Math.sin(a) * r0 * 0.92);
    edges += `M${n2(left.x)} ${n2(left.y)}L${n2(tip.x)} ${n2(tip.y)}L${n2(right.x)} ${n2(right.y)}`;
    return `<path class="ray" data-ray="${i}" d="${poly([mid, left, tip, right], true)}"/>`;
  }).join('');
  let notches = '';
  for (let k = 0; k < 48; k++) {
    const a = (k / 48) * Math.PI * 2;
    const l = 1.6 * u;
    notches += `M${n2(50 + Math.cos(a) * halo)} ${n2(50 + Math.sin(a) * halo)}L${n2(50 + Math.cos(a) * (halo + l))} ${n2(50 + Math.sin(a) * (halo + l))}`;
  }
  const s0 = room.occupied ? r1 * 0.41 : 7 * u;
  const s1 = room.occupied ? r1 * 0.7 : 12 * u;
  const spokes = Array.from({ length: 9 }, (_, i) => {
    const a = ((i * 40 - 90) * Math.PI) / 180;
    return `M${n2(50 + Math.cos(a) * s0)} ${n2(50 + Math.sin(a) * s0)}L${n2(50 + Math.cos(a) * s1)} ${n2(50 + Math.sin(a) * s1)}`;
  }).join('');
  // A brass pointer tracks the perimeter without moving the nine progress rays.
  const hand = room.occupied ? '' : `<g transform="translate(50 50)"><path class="rose-hand"
    d="M0 -${n2(halo * 1.08)}l${n2(2 * u)} ${n2(3 * u)}h-${n2(4 * u)}Z"/></g>`;
  const g = 4.4 * u;
  const gem = room.occupied ? '' : `<circle class="gem" cx="50" cy="50" r="${n2(g)}"/>`
    + `<g class="gem-cut">${toneLines([50 - g * 1.14, 50 - g * 1.14, g * 2.28, g * 2.28], 90, 0.6 * u, (x, y) => (inEllipse(50, 50, g, g)(x, y) && !inEllipse(50 - 1.4 * u, 50 - 1.5 * u, 1.4 * u, 1.1 * u)(x, y) ? 0.2 + 0.5 * smooth(-3 * u, 4 * u, x - 50 + (y - 50)) : 0), { r: sub(r), step: 0.5 * u, min: 0.12 * u, floor: 0.04 * u })}</g>`
    + `<circle class="gem-rim" cx="50" cy="50" r="${n2(g)}"/>`;
  const ring = `<circle class="halo" cx="50" cy="50" r="${n2(halo)}"/>`;
  const rule = `<rect class="rule" x="1.4" y="1.4" width="97.2" height="97.2"/>`;
  const wear = dots(stipple(50, 50, 30, 30, 160, sub(r), 0.8), 0.18, PRINT, ' class="ground-wear" opacity="0.22"');
  return `${rule}${wear}${decor}${history}<g class="heart${room.occupied ? ' collar' : ''}"><circle class="halo-ground" cx="50" cy="50" r="${n2(halo)}"/>${ring}<path class="halo-notch" d="${notches}"/><g class="rays">${rays}</g><path class="ray-edge" d="${edges}"/><path class="ray-spokes" d="${spokes}"/>${gem}${hand}</g>`;
}

/**
 * A drilled point, as the prototype drills one: a paper collar 5.4 across, a dark well, its far wall cut
 * in fine pale lines, a firm rim, and a lit edge on the near side. Drawn in the plate's units round its
 * centre; the page makes a point 12 units wide, so it is the prototype's size.
 */
export function egSeat(pos: number): string {
  const r = seeded('eg-seat', pos);
  const wall = lines(fill(inEllipse(0, 0, 4.1, 4.1), [-4, -4, 8, 8], 45, 0.7, { r, keep: (x, y) => x + y > 2.4 }), 0.3, MARK, ' class="seat-wall"');
  return plate(12, 12, `<circle class="seat-rim" cx="0" cy="0" r="5.4"/><circle class="seat-hole" cx="0" cy="0" r="4.2"/>${wall}<path d="M-3.4 1.4Q.4 3.9 3.8 -.6A3.9 3.9 0 0 1 -3.4 1.4" fill="#e7c388"/><circle class="seat-ring" cx="0" cy="0" r="4.6"/><path class="seat-glint" d="M-4.4 1.6A4.7 4.7 0 0 0 1.6 4.4"/>`, { className: 'seat-art', attrs: 'overflow="visible"' }).replace('viewBox="0 0 12 12"', 'viewBox="-6 -6 12 12"');
}

/** An action, as a bead on a counting tray: ochre, cut in lines toward its shadowed side, a lit spot left bare. Same box as the painted peg (0 0 16 16). */
export function egPeg(index: number): string {
  const r = seeded('eg-peg', index);
  const shadow = lines(fill((x, y) => inEllipse(9.2, 10.4, 5.6, 4.6)(x, y) && !inEllipse(8, 8, 5.6, 5.6)(x, y), [2, 2, 14, 14], 135, 0.9, { r }), 0.4, PRINT);
  const tone = toneLines([2.4, 2.4, 11.2, 11.2], 90, 1.05, (x, y) => (inEllipse(8, 8, 5.4, 5.4)(x, y) && !inEllipse(6.2, 6, 1.7, 1.4)(x, y) ? 0.1 + 0.62 * smooth(-3, 4.5, x - 8 + (y - 8)) : 0), { r: sub(r), min: 0.1, wave: 0.03 });
  return plate(16, 16, `<circle class="peg-hole" cx="8" cy="8" r="6.2"/><g class="peg-pin">${shadow}<circle class="peg-top" cx="8" cy="8" r="5.6"/><g class="peg-cut">${tone}</g><circle class="peg-side" cx="8" cy="8" r="5.6"/></g>`, { className: 'peg-art', attrs: 'overflow="visible"' });
}
