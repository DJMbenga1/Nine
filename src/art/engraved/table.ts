import { arcPts, dots, EVEN, fill, inEllipse, lines, n2, pen, poly, pt, smooth, solid, stipple, toneLines } from '../ink';
import type { BoardGeometry } from '../../game/board';
import { FONT, MARK, PIGMENT, PRINT, hatchShadow, plate, ruled, seeded, sub, txt } from './kit';

/**
 * The table, engraved (plate II): the gauges in the head of the plate, the Measure's wheel, the title
 * slip, the board's ground and its drilled points, the pegs for actions. Each keeps the classes and the
 * moving parts the table's code reads (a needle, a socket, a ray), so only the drawing differs.
 */

/** A needle: a tapered blade from a small tail through the hub, drawn pointing straight up from (cx, cy). */
function needle(cx: number, cy: number, length: number, seed: string): string {
  const r = seeded(seed);
  const blade = solid(pen([pt(cx, cy + length * 0.2), pt(cx, cy - length)], Math.max(1.4, length * 0.07), { profile: (t) => 1 - t * 0.85, straight: true, min: 0.2, r }), PRINT);
  const tail = `<circle cx="${n2(cx)}" cy="${n2(cy + length * 0.17)}" r="${n2(Math.max(1.4, length * 0.06))}" fill="${PRINT}"/>`;
  return `<g class="needle" style="transform-origin:${cx}px ${cy}px">${blade}${tail}</g>`;
}

function hub(cx: number, cy: number, rad: number): string {
  return `<circle cx="${cx}" cy="${cy}" r="${rad}" fill="${MARK}" stroke="${PRINT}" stroke-width="0.9"/><circle cx="${cx}" cy="${cy}" r="${n2(rad * 0.38)}" fill="${PRINT}"/>`;
}

/**
 * The score: a half dial, its rim cut in close lines, ticked to the target, the stretch past the
 * target washed in vermilion. Same box and needle as the painted dial (0 0 120 68, centre 60 60).
 */
export function egTallyDial(targetShare: number): string {
  const r = seeded('eg-tally');
  const cx = 60;
  const cy = 60;
  const R = 48;
  const target = 180 + 180 * targetShare;
  let out = `<path d="M${cx - R - 6} ${cy}A${R + 6} ${R + 6} 0 0 1 ${cx + R + 6} ${cy}Z" fill="${MARK}"/>`;
  // The rim: a band cut in lines that run toward the hub, closer on the right where the light leaves it.
  out += toneLines([cx - R - 7, cy - R - 7, (R + 7) * 2, R + 7], 90, 1.25, (x, y) => {
    const d = Math.hypot(x - cx, y - cy);
    return d > R + 1.2 && d < R + 5.6 && y < cy - 0.6 ? 0.35 + 0.4 * smooth(cx - R, cx + R, x) : 0;
  }, { r: sub(r), wave: 0.05 });
  // Past the target: vermilion, laid on as a band inside the scale.
  const z0 = (target * Math.PI) / 180;
  const zone = arcPts(cx, cy, R - 3.4, R - 3.4, target, 360, 16);
  out += `<path d="${poly(zone)}" fill="none" stroke="${PIGMENT.vermilion}" stroke-width="5" opacity="0.72"/>`;
  out += toneLines([cx, cy - R, R, R], 0, 1, (x, y) => {
    const d = Math.hypot(x - cx, y - cy);
    const a = Math.atan2(y - cy, x - cx) + Math.PI * 2;
    return d > R - 5.9 && d < R - 0.9 && a > z0 && y < cy ? 0.5 : 0;
  }, { r: sub(r), wave: 0.03 });
  let ticks = '';
  for (let i = 0; i <= 40; i++) {
    const a = ((180 + (180 * targetShare * i) / 40) * Math.PI) / 180;
    const l = i % 10 === 0 ? 8 : i % 5 === 0 ? 5.2 : 3;
    ticks += `M${n2(cx + Math.cos(a) * R)} ${n2(cy + Math.sin(a) * R)}L${n2(cx + Math.cos(a) * (R - l))} ${n2(cy + Math.sin(a) * (R - l))}`;
  }
  out += lines(ticks, 0.7, PRINT);
  for (let i = 1; i < 6; i++) {
    const a = ((180 + 180 * targetShare + (180 * (1 - targetShare) * i) / 6) * Math.PI) / 180;
    out += lines(`M${n2(cx + Math.cos(a) * R)} ${n2(cy + Math.sin(a) * R)}L${n2(cx + Math.cos(a) * (R - 2.6))} ${n2(cy + Math.sin(a) * (R - 2.6))}`, 0.5, PRINT);
  }
  // The target, a small diamond standing on the rim.
  const tx = cx + Math.cos(z0) * (R + 3.4);
  const ty = cy + Math.sin(z0) * (R + 3.4);
  out += `<path d="M${n2(tx)} ${n2(ty - 2.6)}l2.2 2.6l-2.2 2.6l-2.2 -2.6z" fill="${PRINT}" stroke="${MARK}" stroke-width="0.6" transform="rotate(${n2(target + 90)} ${n2(tx)} ${n2(ty)})"/>`;
  out += solid(pen(arcPts(cx, cy, R + 6, R + 6, 180, 360, 36), 1.6, { profile: EVEN, min: 0.9, r }) + pen(arcPts(cx, cy, R, R, 180, 360, 36), 0.8, { profile: EVEN, min: 0.9, r }), PRINT);
  out += solid(pen([pt(cx - R - 7, cy), pt(cx + R + 7, cy)], 1.5, { profile: EVEN, straight: true, min: 0.9, r }), PRINT);
  out += needle(cx, cy, R - 5, 'eg-tally-needle') + hub(cx, cy, 3.6);
  return plate(120, 68, out, { className: 'dial tally-dial', attrs: 'overflow="visible"' });
}

/**
 * The Phenomena: a small round dial on a 270-degree sweep, its last stretch washed in vermilion. Same
 * box and needle as the painted gauge (0 0 80 80, centre 40 40).
 */
export function egComposureDial(): string {
  const r = seeded('eg-composure');
  const cx = 40;
  const cy = 40;
  const R = 29;
  let out = `<circle cx="${cx}" cy="${cy}" r="${R + 6}" fill="${MARK}"/>`;
  out += toneLines([cx - R - 7, cy - R - 7, (R + 7) * 2, (R + 7) * 2], 45, 1.2, (x, y) => {
    const d = Math.hypot(x - cx, y - cy);
    return d > R + 2.6 && d < R + 6 ? 0.25 + 0.5 * smooth(-R, R, x - cx + (y - cy)) : 0;
  }, { r: sub(r), wave: 0.04 });
  const red0 = 135 + 270 * 0.62;
  out += `<path d="M${cx} ${cy}${poly(arcPts(cx, cy, R - 1, R - 1, red0, 405, 14)).replace(/^M/, 'L')}Z" fill="${PIGMENT.vermilion}" opacity="0.55"/>`;
  let ticks = '';
  for (let i = 0; i <= 20; i++) {
    const a = ((135 + (270 * i) / 20) * Math.PI) / 180;
    const l = i % 5 === 0 ? 5.4 : 2.8;
    ticks += `M${n2(cx + Math.cos(a) * R)} ${n2(cy + Math.sin(a) * R)}L${n2(cx + Math.cos(a) * (R - l))} ${n2(cy + Math.sin(a) * (R - l))}`;
  }
  out += lines(ticks, 0.75, PRINT);
  out += solid(pen(arcPts(cx, cy, R + 6, R + 6, 0, 360, 40), 1.5, { profile: EVEN, min: 0.9, r }) + pen(arcPts(cx, cy, R + 2.4, R + 2.4, 0, 360, 40), 0.6, { profile: EVEN, min: 0.9, r }), PRINT);
  out += lines(poly(arcPts(cx, cy, R, R, 135, 405, 30)), 0.5, PRINT);
  out += needle(cx, cy, R - 4, 'eg-composure-needle') + hub(cx, cy, 3.2);
  return plate(80, 80, out, { className: 'dial composure-dial', attrs: 'overflow="visible"' });
}

/**
 * The Measure: a wheel with nine ports. The band between the rim and the ring is cut in lines that
 * run round it, darker on its right; the ports keep their classes, so a kept Measure, the one in
 * hand and the Omens' three are told by the stylesheet. Same box as the painted dial (0 0 100 100).
 */
export function egMeasureDial(): string {
  const r = seeded('eg-measure');
  let out = `<circle class="m-rim" cx="50" cy="50" r="47.5"/>`;
  out += toneLines([1, 1, 98, 98], 90, 1.5, (x, y) => {
    const d = Math.hypot(x - 50, y - 50);
    return d > 31 && d < 46.4 ? 0.28 + 0.42 * smooth(10, 90, x) : 0;
  }, { r: sub(r), wave: 0.06 });
  out += solid(pen(arcPts(50, 50, 47.5, 47.5, 0, 360, 48), 1.8, { profile: EVEN, min: 0.9, r }) + pen(arcPts(50, 50, 30, 30, 0, 360, 40), 0.9, { profile: EVEN, min: 0.9, r }), PRINT);
  let ticks = '';
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    ticks += `M${n2(50 + Math.cos(a) * 45.2)} ${n2(50 + Math.sin(a) * 45.2)}L${n2(50 + Math.cos(a) * (i % 2 ? 46.4 : 47.4))} ${n2(50 + Math.sin(a) * (i % 2 ? 46.4 : 47.4))}`;
  }
  out += `<path class="m-ticks" d="${ticks}" fill="none" stroke="${MARK}" stroke-width="0.5"/>`;
  out += `<circle class="m-face" cx="50" cy="50" r="29.4"/>`;
  out += `<circle class="m-ring" cx="50" cy="50" r="30" fill="none"/>`;
  const marks = Array.from({ length: 9 }, (_, i) => {
    const a = ((-90 + i * 40) * Math.PI) / 180;
    const x = 50 + Math.cos(a) * 38.5;
    const y = 50 + Math.sin(a) * 38.5;
    const omen = (i + 1) % 3 === 0 ? ' omen-slot' : '';
    return `<g class="m-mark${omen}" data-m="${i + 1}"><circle class="m-socket" cx="${n2(x)}" cy="${n2(y)}" r="5.2"/><circle class="m-fill" cx="${n2(x)}" cy="${n2(y)}" r="3.5"/></g>`;
  }).join('');
  return plate(100, 100, out + marks, { className: 'measure-dial', attrs: 'overflow="visible"' });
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
  const scale = halo / 9.2;
  const r0 = room.occupied ? halo * 0.56 : 3.2 * scale;
  const r1 = room.occupied ? halo * 0.94 : 8.4 * scale;
  const rays = Array.from({ length: 9 }, (_, i) => {
    const a = ((i * 40 - 90) * Math.PI) / 180;
    const half = (0.3 * Math.PI) / 9;
    const tip = pt(50 + Math.cos(a) * r1, 50 + Math.sin(a) * r1);
    const left = pt(50 + Math.cos(a - half) * r0, 50 + Math.sin(a - half) * r0);
    const right = pt(50 + Math.cos(a + half) * r0, 50 + Math.sin(a + half) * r0);
    const mid = pt(50 + Math.cos(a) * r0 * 0.92, 50 + Math.sin(a) * r0 * 0.92);
    return `<path class="ray" data-ray="${i}" d="${poly([mid, left, tip, right], true)}"/>`;
  }).join('');
  let notches = '';
  for (let k = 0; k < 54; k++) {
    const a = (k / 54) * Math.PI * 2;
    const l = (k % 6 === 0 ? 1.3 : 0.7) * Math.max(0.6, scale);
    notches += `M${n2(50 + Math.cos(a) * halo)} ${n2(50 + Math.sin(a) * halo)}L${n2(50 + Math.cos(a) * (halo + l))} ${n2(50 + Math.sin(a) * (halo + l))}`;
  }
  const g = 2.4 * Math.max(0.6, scale);
  const gem = room.occupied ? '' : `<circle class="gem" cx="50" cy="50" r="${n2(g)}"/>`
    + `<g class="gem-cut">${toneLines([50 - g, 50 - g, g * 2, g * 2], 90, Math.max(0.36, g * 0.26), (x, y) => (inEllipse(50, 50, g, g)(x, y) && !inEllipse(50 - g * 0.36, 50 - g * 0.4, g * 0.3, g * 0.24)(x, y) ? 0.2 + 0.6 * smooth(-g, g, x - 50 + (y - 50)) : 0), { r: sub(r), min: 0.08, max: g * 0.12 })}</g>`;
  const ring = `<circle class="halo" cx="50" cy="50" r="${n2(halo)}"/>`;
  const rule = `<rect class="rule" x="1.4" y="1.4" width="97.2" height="97.2"/>`;
  const wear = dots(stipple(50, 50, 30, 30, 160, sub(r), 0.8), 0.18, PRINT, ' class="ground-wear" opacity="0.22"');
  return `${rule}${wear}${decor}${history}<g class="heart${room.occupied ? ' collar' : ''}"><circle class="halo-ground" cx="50" cy="50" r="${n2(halo)}"/>${ring}<path class="halo-notch" d="${notches}"/><g class="rays">${rays}</g>${gem}</g>`;
}

/** A drilled point: a pale collar, a dark well, the far wall of the well cut in fine lines. Same box as the painted socket (0 0 20 20). */
export function egSeat(pos: number): string {
  const r = seeded('eg-seat', pos);
  const lip = lines(fill(inEllipse(10, 10, 5.5, 5.5), [4, 4, 12, 12], 45, 0.9, { r, keep: (x, y) => x - 10 + (y - 10) > 3.4 }), 0.42, MARK, ' class="seat-wall"');
  return plate(20, 20, `<circle class="seat-rim" cx="10" cy="10" r="8.4"/><circle class="seat-hole" cx="10" cy="10" r="6"/>${lip}<path class="seat-glint" d="M${n2(10 - 7.2)} ${n2(10 + 1.8)}A7.4 7.4 0 0 0 ${n2(10 + 1.8)} ${n2(10 + 7.2)}"/>`, { className: 'seat-art', attrs: 'overflow="visible"' });
}

/** An action, as a bead on a counting tray: ochre, cut in lines toward its shadowed side, a lit spot left bare. Same box as the painted peg (0 0 16 16). */
export function egPeg(index: number): string {
  const r = seeded('eg-peg', index);
  const shadow = lines(fill((x, y) => inEllipse(9.2, 10.4, 5.6, 4.6)(x, y) && !inEllipse(8, 8, 5.6, 5.6)(x, y), [2, 2, 14, 14], 135, 0.9, { r }), 0.4, PRINT);
  const tone = toneLines([2.4, 2.4, 11.2, 11.2], 90, 1.05, (x, y) => (inEllipse(8, 8, 5.4, 5.4)(x, y) && !inEllipse(6.2, 6, 1.7, 1.4)(x, y) ? 0.1 + 0.62 * smooth(-3, 4.5, x - 8 + (y - 8)) : 0), { r: sub(r), min: 0.1, wave: 0.03 });
  return plate(16, 16, `<circle class="peg-hole" cx="8" cy="8" r="6.2"/><g class="peg-pin">${shadow}<circle class="peg-top" cx="8" cy="8" r="5.6"/><g class="peg-cut">${tone}</g><circle class="peg-side" cx="8" cy="8" r="5.6"/></g>`, { className: 'peg-art', attrs: 'overflow="visible"' });
}
