import type { InstrumentId } from '../../game/types';
import { EVEN, arcPts, inEllipse, inPoly, lines, n2, pen, poly, pt, smooth, solid, toneLines, unique } from '../ink';
import type { Pt, Rand } from '../rough';
import { MARK, PIGMENT, PRINT, seeded, sub } from './kit';

/**
 * The devices, engraved for plate II's Fig. 8: each a small figure in the plate's own units (a box of
 * 30 by 22, laid at (18, 256) on the plate), drawn as the prototype draws its carillon: a few firm
 * strokes, the body left paper, its far side hatched. The carillon is the prototype's own; the other
 * five are drawn after it. Each keeps the moving parts the painted devices have (a bell, a beam and its
 * pans, a gear and a key, the rays, the beads, the rete and alidade) so the page wakes them the same way;
 * every pivot is set inline, in these units.
 */

const firm = (pts: Pt[], w: number, r: Rand) => solid(pen(pts, w, { profile: EVEN, straight: true, min: 0.85, r }), PRINT);
const ring = (cx: number, cy: number, rad: number, w: number, r: Rand) => solid(pen(arcPts(cx, cy, rad, rad, 0, 360, 36), w, { profile: EVEN, min: 0.85, r }), PRINT);
const shade = (box: [number, number, number, number], inside: (x: number, y: number) => boolean, from: number, to: number, r: Rand, angle = 90, gap = 0.55) =>
  toneLines(box, angle, gap, (x, y) => (inside(x, y) ? 0.15 + 0.5 * smooth(from, to, x) : 0), { r: sub(r) });

/** The prototype's carillon: four bells hung in a gabled frame, each hatched on its dark side. */
function carillon(r: Rand): string {
  const cf = { x: 2, y: 2 };
  let out = firm([pt(cf.x, cf.y + 18), pt(cf.x, cf.y + 2), pt(cf.x + 26, cf.y + 2), pt(cf.x + 26, cf.y + 18)], 0.9, r);
  out += lines(`M${cf.x - 2} ${cf.y + 18}h30M${cf.x} ${cf.y + 2}l13 -3l13 3`, 0.6, PRINT);
  for (let k = 0; k < 4; k++) {
    const bx = cf.x + 4.4 + k * 5.8;
    const bh = 5 + (k % 2) * 1.6;
    const bell = [pt(bx - 2.2, cf.y + 4 + bh), pt(bx - 1.6, cf.y + 5), pt(bx, cf.y + 4), pt(bx + 1.6, cf.y + 5), pt(bx + 2.2, cf.y + 4 + bh)];
    out += `<g class="bell b${k}" style="transform-origin:${n2(bx)}px ${cf.y + 2}px">`
      + lines(`M${n2(bx)} ${cf.y + 2}v2`, 0.45, PRINT)
      + `<path d="${poly(bell, true)}" fill="${MARK}"/>`
      + toneLines([bx - 2.4, cf.y + 3.6, 5, bh + 2], 90, 0.55, (x, y) => (inPoly(bell)(x, y) && x > bx ? 0.6 : 0), { r: sub(r) })
      + lines(poly([...bell, bell[0]]), 0.45, PRINT)
      + `<circle cx="${n2(bx)}" cy="${n2(cf.y + 5 + bh)}" r="0.7" fill="${PRINT}"/></g>`;
  }
  return out;
}

/** The astrolabe: a hung plate, its limb ticked, the rete turning over it and the alidade across. */
function astrolabe(r: Rand): string {
  const c = pt(15, 12.4);
  const R = 8.6;
  let out = `<circle cx="${c.x}" cy="${c.y}" r="${R}" fill="${MARK}"/>`;
  out += shade([c.x - R, c.y - R, R * 2, R * 2], inEllipse(c.x, c.y, R, R), c.x - 2, c.x + R, r);
  out += ring(c.x, c.y, R, 0.8, r) + lines(poly(arcPts(c.x, c.y, R - 1.8, R - 1.8, 0, 360, 40), true), 0.35, PRINT);
  let ticks = '';
  for (let k = 0; k < 36; k++) {
    const a = (k / 36) * Math.PI * 2;
    const l = k % 3 === 0 ? 1.3 : 0.7;
    ticks += `M${n2(c.x + Math.cos(a) * R)} ${n2(c.y + Math.sin(a) * R)}L${n2(c.x + Math.cos(a) * (R - l))} ${n2(c.y + Math.sin(a) * (R - l))}`;
  }
  out += lines(ticks, 0.28, PRINT);
  // The throne and shackle it hangs by.
  out += `<path d="M${c.x - 2} ${n2(c.y - R + 0.4)}q2 -2.6 4 0z" fill="${MARK}" stroke="${PRINT}" stroke-width="0.45"/>`;
  out += lines(poly(arcPts(c.x, c.y - R - 1.9, 1.1, 1.1, 0, 360, 14), true), 0.45, PRINT);
  // The rete: a pierced ring for the ecliptic and a few star pointers.
  let rete = lines(poly(arcPts(c.x + 1.3, c.y - 0.8, 4.6, 4.6, 0, 360, 32), true), 0.4, PRINT);
  for (const [a, l] of [[-60, 6.1], [20, 5.4], [110, 6.2], [200, 5]] as const) {
    const t = (a * Math.PI) / 180;
    const tip = pt(c.x + Math.cos(t) * l, c.y + Math.sin(t) * l);
    const s = pt(c.x + Math.cos(t + 0.5) * 2.6, c.y + Math.sin(t + 0.5) * 2.6);
    rete += lines(`M${n2(s.x)} ${n2(s.y)}Q${n2((s.x + tip.x) / 2 + 0.6)} ${n2((s.y + tip.y) / 2 - 0.6)} ${n2(tip.x)} ${n2(tip.y)}`, 0.35, PRINT);
    rete += `<circle cx="${n2(tip.x)}" cy="${n2(tip.y)}" r="0.4" fill="${PRINT}"/>`;
  }
  out += `<g class="rete" style="transform-origin:${c.x}px ${c.y}px">${rete}</g>`;
  const ali = [pt(c.x - R + 1, c.y - 0.45), pt(c.x + R - 1, c.y - 0.45), pt(c.x + R - 1, c.y + 0.45), pt(c.x - R + 1, c.y + 0.45)];
  out += `<g class="alidade" style="transform-origin:${c.x}px ${c.y}px"><path d="${poly(ali, true)}" fill="${MARK}" stroke="${PRINT}" stroke-width="0.4"/>`
    + `<path d="M${c.x - 5.6} ${c.y - 0.45}v-1.2h0.9v1.2M${c.x + 4.7} ${c.y - 0.45}v-1.2h0.9v1.2" fill="none" stroke="${PRINT}" stroke-width="0.35"/></g>`;
  out += `<circle cx="${c.x}" cy="${c.y}" r="0.9" fill="${MARK}" stroke="${PRINT}" stroke-width="0.4"/>`;
  return out;
}

/** The balance: a post on a foot, a beam on a knife-edge, two pans on cords. */
function balance(r: Rand): string {
  const top = pt(15, 5.2);
  let out = lines(`M2 20.4h26`, 0.6, PRINT);
  const foot = [pt(10.4, 20.4), pt(12, 17.6), pt(18, 17.6), pt(19.6, 20.4)];
  out += `<path d="${poly(foot, true)}" fill="${MARK}"/>` + shade([10, 17.4, 10, 3.2], inPoly(foot), 13, 20, r) + lines(poly([...foot, foot[0]]), 0.5, PRINT);
  out += firm([pt(15, 17.6), pt(15, top.y + 0.6)], 1, r);
  out += `<path d="M${top.x - 1.1} ${top.y + 1.4}L${top.x} ${top.y - 1.6}L${top.x + 1.1} ${top.y + 1.4}z" fill="${PRINT}"/>`;
  let beam = firm([pt(3.4, top.y), pt(26.6, top.y)], 0.8, r);
  beam += `<circle cx="${top.x}" cy="${top.y}" r="0.8" fill="${MARK}" stroke="${PRINT}" stroke-width="0.4"/>`;
  for (const x of [4.4, 25.6]) {
    const panY = 14;
    const pan = [...arcPts(x, panY, 3.6, 1.8, 0, 180, 10)];
    beam += `<g class="pan" style="transform-origin:${x}px ${top.y}px">`
      + lines(`M${x} ${top.y}L${n2(x - 3.4)} ${panY}M${x} ${top.y}L${n2(x + 3.4)} ${panY}`, 0.3, PRINT)
      + `<path d="${poly(pan, true)}" fill="${MARK}"/>`
      + toneLines([x - 3.6, panY, 7.2, 2], 90, 0.5, (px, py) => (inPoly(pan)(px, py) && px > x - 0.6 ? 0.5 : 0), { r: sub(r) })
      + lines(poly([...pan, pan[0]]), 0.45, PRINT) + `</g>`;
  }
  out += `<g class="beam" style="transform-origin:${top.x}px ${top.y}px">${beam}</g>`;
  return out;
}

/** The automaton: a small cabinet with a gear seen through its door and a key wound on its top. */
function automaton(r: Rand): string {
  const box = [pt(6, 6), pt(24, 6), pt(24, 20), pt(6, 20)];
  let out = lines(`M3 20.4h24`, 0.6, PRINT);
  out += `<path d="${poly(box, true)}" fill="${MARK}"/>` + shade([6, 6, 18, 14], (x, y) => inPoly(box)(x, y) && !inEllipse(15, 13, 5.2, 5.2)(x, y), 12, 24, r);
  out += firm([...box, box[0]], 0.8, r) + lines(`M5 6h20M7.4 18.6h15.2`, 0.45, PRINT);
  out += `<circle cx="15" cy="13" r="5.2" fill="${MARK}"/>` + lines(poly(arcPts(15, 13, 5.2, 5.2, 0, 360, 32), true), 0.5, PRINT);
  // The gear: twelve teeth on a pierced wheel.
  const c = pt(15, 13);
  const teeth: Pt[] = [];
  for (let k = 0; k < 24; k++) {
    const a = (k / 24) * Math.PI * 2;
    const rad = k % 2 === 0 ? 4.3 : 3.5;
    teeth.push(pt(c.x + Math.cos(a - 0.1) * rad, c.y + Math.sin(a - 0.1) * rad), pt(c.x + Math.cos(a + 0.1) * rad, c.y + Math.sin(a + 0.1) * rad));
  }
  let gear = `<path d="${poly(teeth, true)}" fill="${MARK}" stroke="${PRINT}" stroke-width="0.4"/>`;
  gear += toneLines([c.x - 4.4, c.y - 4.4, 8.8, 8.8], 45, 0.5, (x, y) => (inPoly(teeth)(x, y) && !inEllipse(c.x, c.y, 2.2, 2.2)(x, y) ? 0.2 + 0.4 * smooth(c.x - 3, c.x + 4, x) : 0), { r: sub(r) });
  gear += lines(poly(arcPts(c.x, c.y, 2.2, 2.2, 0, 360, 20), true), 0.35, PRINT);
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * Math.PI * 2 + 0.4;
    gear += lines(`M${n2(c.x + Math.cos(a) * 0.9)} ${n2(c.y + Math.sin(a) * 0.9)}L${n2(c.x + Math.cos(a) * 3.4)} ${n2(c.y + Math.sin(a) * 3.4)}`, 0.5, PRINT);
  }
  gear += `<circle cx="${c.x}" cy="${c.y}" r="0.8" fill="${PRINT}"/>`;
  out += `<g class="gear" style="transform-origin:${c.x}px ${c.y}px">${gear}</g>`;
  // The key, its bow two loops on a stem.
  out += `<g class="wind-key" style="transform-origin:15px 3px">`
    + lines(`M15 6V3.4`, 0.6, PRINT)
    + `<path d="M15 3.2C12.4 0.6 10.6 2.6 12 3.6C13 4.3 14.2 3.6 15 3.2C15.8 3.6 17 4.3 18 3.6C19.4 2.6 17.6 0.6 15 3.2Z" fill="${MARK}" stroke="${PRINT}" stroke-width="0.45"/></g>`;
  return out;
}

/** The prism: a glass on a small stand, a ray let in at its left and three let out at its right. */
function prism(r: Rand): string {
  const g = [pt(7, 17.6), pt(12, 6), pt(17, 17.6)];
  let out = lines(`M2 20.4h26M8.6 17.6l-0.8 2.8M15.4 17.6l0.8 2.8`, 0.6, PRINT);
  out += lines(`M0.6 13.4L9.4 11.6`, 0.6, PRINT);
  const colors = [PIGMENT.vermilion, PIGMENT.gilt, PIGMENT.lapis];
  for (let n = 0; n < 3; n++) {
    const y0 = 9.6 + n * 1.2;
    const y1 = 6.4 + n * 4.4;
    const wedge = [pt(14.6, y0), pt(29.4, y1), pt(29.4, y1 + 2.8), pt(14.6, y0 + 1)];
    out += `<g class="ray r${n + 1}"><path d="${poly(wedge, true)}" fill="${colors[n]}" fill-opacity="0.55"/>`
      + toneLines([14.6, 6, 15, 14], [90, 0, 45][n], 0.6, (x, y) => (inPoly(wedge)(x, y) ? 0.35 : 0), { r: sub(r) })
      + lines(poly([...wedge, wedge[0]]), 0.3, PRINT) + `</g>`;
  }
  out += `<path d="${poly(g, true)}" fill="${MARK}"/>` + shade([7, 6, 10, 11.6], inPoly(g), 11, 17, r);
  out += firm([...g, g[0]], 0.8, r) + lines(`M12 6L12.6 17.6`, 0.3, PRINT);
  return out;
}

/** The reckoner: an abacus of four wires, its beads pushed home or waiting to be counted. */
function reckoner(r: Rand): string {
  let out = lines(`M2 20.4h26`, 0.6, PRINT);
  const frame = [pt(3, 3), pt(27, 3), pt(27, 19), pt(3, 19)];
  out += firm([...frame, frame[0]], 0.9, r) + lines(`M4.4 4.4h21.2v13.2h-21.2z`, 0.35, PRINT);
  for (let row = 0; row < 4; row++) {
    const y = 6.4 + row * 3.4;
    out += lines(`M4.4 ${n2(y)}h21.2`, 0.3, PRINT);
    for (let k = 0; k < 5; k++) {
      const moving = k < 2 + (row % 2);
      const x = moving ? 6.4 + k * 2.4 : 24 - (4 - k) * 2.4;
      const bead = `<ellipse cx="${n2(x)}" cy="${n2(y)}" rx="1.1" ry="1.3" fill="${MARK}" stroke="${PRINT}" stroke-width="0.4"/>`
        + toneLines([x - 1.1, y - 1.3, 2.2, 2.6], 90, 0.45, (px, py) => (inEllipse(x, y, 1.1, 1.3)(px, py) && px > x - 0.2 ? 0.55 : 0), { r: sub(r) });
      out += `<g class="bead${moving ? '' : ' rest'}" style="--row:${row}">${bead}</g>`;
    }
  }
  return out;
}

const DRAW: Record<InstrumentId, (r: Rand) => string> = { astrolabe, carillon, balance, automaton, prism, reckoner };
const drawn = new Map<InstrumentId, string>();

/** A device, engraved, as its figure on the plate. Its drawing is the same every time. */
export function egDevice(id: InstrumentId, className = 'instrument-art'): string {
  let inner = drawn.get(id);
  if (inner === undefined) {
    inner = DRAW[id](seeded(`eg-device-${id}`));
    drawn.set(id, inner);
  }
  return unique(`<svg class="${className} inst-${id} eg-device" viewBox="0 0 30 22" aria-hidden="true" data-engraved stroke-linejoin="round">${inner}</svg>`);
}
