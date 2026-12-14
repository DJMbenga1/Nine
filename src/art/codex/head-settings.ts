import { type CodexArt, CX, INK, PIGMENT, letter } from './frame';
import type { Pt, Rand } from '../rough';
import { arcPts, blob, curve, fill, inPoly, lines, n2, poly, pt, solid, toneLines, wash } from '../ink';

/**
 * The study's Settings, its headpiece: the apparatus for the room, set out on a shelf and numbered as
 * a maker's catalogue numbers its plates, one for each thing the page sets. A music box with its lid
 * thrown back and its tune card pasted inside it; a hand bell; a metronome, with a snail climbing its
 * rod from the weight; a candle burning under a bell jar, which it should not, with a plumb line hung
 * beside the flame to show that the flame does not move; and on a nail above the shelf, the keys to
 * the Workshop's rooms, each bow cut for its room.
 */

const P = CX.print;
const L = INK.lapis;
/** Where everything stands, and the shelf's front edge. */
const BASE = 103;
const EDGE = 108;
/** Each thing's middle, left to right in the order the page sets them. */
const BOXX = 75;
const BX = 176;
const MX = 280;
const JX = 385;
const KX = 490;

const seg = (a: Pt, b: Pt) => `M${n2(a.x)} ${n2(a.y)}L${n2(b.x)} ${n2(b.y)}`;
const add = (a: Pt, b: Pt, k = 1) => pt(a.x + b.x * k, a.y + b.y * k);
/** A point in a four-sided face: u along its top edge, v down from it. */
function quad(q: readonly Pt[], u: number, v: number): Pt {
  const top = pt(q[0].x + (q[1].x - q[0].x) * u, q[0].y + (q[1].y - q[0].y) * u);
  const bot = pt(q[3].x + (q[2].x - q[3].x) * u, q[3].y + (q[2].y - q[3].y) * u);
  return pt(top.x + (bot.x - top.x) * v, top.y + (bot.y - top.y) * v);
}
const face = (d: string, color: string, opacity: number, r: Rand) => wash(d, color, opacity, r, 0.6);

/** A shadow thrown along the shelf to the right, away from the light, hatched. */
function shadow(x: number, len: number, r: Rand): string {
  const s = [pt(x - 2, BASE), pt(x + len, BASE - 0.8), pt(x + len - 4, BASE - 4.6), pt(x - 2, BASE - 5)];
  return lines(fill(inPoly(s), [x - 2, BASE - 5.2, len + 2, 5.4], 68, 1.35, { r }), 0.32, P);
}

function shelf(r: Rand): string {
  let out = '';
  out += shadow(BOXX + 52, 30, r) + shadow(BX + 15, 16, r) + shadow(MX + 27, 22, r) + shadow(JX + 27, 20, r);
  out += lines(`M8 ${EDGE}L552 ${EDGE}`, 1.3, P) + lines(`M10 ${EDGE + 2.6}L550 ${EDGE + 2.6}`, 0.36, P);
  return out;
}

/** Fig. I, the music: a music box with its lid back, the cylinder and comb inside, its key at the side. */
function musicBox(r: Rand): string {
  let out = '';
  const x0 = BOXX - 47;
  const x1 = BOXX + 45;
  const top = 78.5;
  const bot = 100.6;
  const D = pt(7, -5);
  const front = [pt(x0, top), pt(x1, top), pt(x1, bot), pt(x0, bot)];
  const side = [pt(x1, top), add(pt(x1, top), D), add(pt(x1, bot), D), pt(x1, bot)];
  const hingeL = add(pt(x0, top), D);
  const hingeR = add(pt(x1, top), D);
  const lid = [pt(hingeL.x + 4, 40), pt(hingeR.x + 4, 40), hingeR, hingeL];
  // The lid, thrown back on its hinges: its edge, its inner face, and the tune card pasted in it.
  const edge = [lid[0], lid[1], add(lid[1], pt(-0.5, -2.4)), add(lid[0], pt(-0.5, -2.4))];
  out += face(poly(lid, true) + poly(edge, true), PIGMENT.copper, 0.42, r);
  out += `<path d="${poly(edge, true)}" fill="${P}" fill-opacity="0.22" stroke="${P}" stroke-width="0.6"/>`;
  out += lines(poly(lid, true), 0.75, P);
  const inset = [quad(lid, 0.04, 0.08), quad(lid, 0.96, 0.08), quad(lid, 0.96, 0.94), quad(lid, 0.04, 0.94)];
  out += lines(poly(inset, true), 0.35, P);
  const card = [quad(lid, 0.16, 0.18), quad(lid, 0.84, 0.18), quad(lid, 0.84, 0.82), quad(lid, 0.16, 0.82)];
  out += `<path d="${poly(card, true)}" fill="${CX.slipPaper}" stroke="${P}" stroke-width="0.5"/>`;
  out += lines(poly([quad(lid, 0.19, 0.23), quad(lid, 0.81, 0.23), quad(lid, 0.81, 0.77), quad(lid, 0.19, 0.77)], true), 0.25, INK.oxblood);
  let words = seg(quad(lid, 0.36, 0.32), quad(lid, 0.64, 0.32));
  const widths = [0.5, 0.42, 0.52, 0.3, 0.46];
  widths.forEach((w, i) => {
    const v = 0.44 + i * 0.065;
    words += seg(quad(lid, 0.24, v), quad(lid, 0.24 + w, v));
  });
  out += lines(words, 0.45, P, ' opacity="0.75"');
  // One tune on the card has been struck out, firmly.
  out += lines(seg(quad(lid, 0.21, 0.44 + 3 * 0.065 - 0.01), quad(lid, 0.6, 0.44 + 3 * 0.065 + 0.012)), 0.55, INK.oxblood);
  // The stay that keeps the lid from falling flat.
  out += lines(seg(add(hingeR, pt(-3, 0)), quad(lid, 0.93, 0.55)), 0.45, INK.brass);

  // The box: its front with an inlaid line and an escutcheon, its side in shadow, its bun feet.
  out += face(poly(front, true) + poly(side, true), PIGMENT.copper, 0.5, r);
  out += lines(fill(inPoly(side), [x1, top + D.y, D.x, bot - top - D.y], 90, 1.05, { r }), 0.34, P);
  out += lines(poly([pt(x0 + 2.4, top + 2.4), pt(x1 - 2.4, top + 2.4), pt(x1 - 2.4, bot - 2.4), pt(x0 + 2.4, bot - 2.4)], true), 0.4, INK.brass);
  let grain = '';
  for (const [i, y] of [84.6, 90.2, 95.4].entries()) grain += curve([pt(x0 + 5, y), pt(BOXX - 10, y + (i % 2 ? 0.6 : -0.5)), pt(BOXX + 22, y + 0.3), pt(x1 - 5, y - 0.2)]);
  out += lines(grain, 0.3, P, ' opacity="0.55"');
  out += `<path d="M${BOXX - 2.2} 86.4L${BOXX + 2.2} 86.4L${BOXX + 2.6} 89.6L${BOXX} 92.4L${BOXX - 2.6} 89.6Z" fill="${PIGMENT.gilt}" stroke="${P}" stroke-width="0.45"/>`;
  out += solid(`M${BOXX} 87.6a0.8 0.8 0 1 1 0.01 0ZM${BOXX - 0.4} 88.6L${BOXX + 0.4} 88.6L${BOXX + 0.5} 90.6L${BOXX - 0.5} 90.6Z`, P);
  let feet = '';
  for (const fx of [x0 + 4.5, x1 - 4.5]) feet += poly(arcPts(fx, bot, 3.4, 2.4, 0, 180, 6), true);
  out += solid(feet, P);
  // Inside, in its own shade: the pinned cylinder, the comb's teeth before it, and the governor's fan.
  const opening = [pt(x0, top), pt(x1, top), hingeR, hingeL];
  out += `<path d="${poly(opening, true)}" fill="${P}" fill-opacity="0.35"/>`;
  out += `<rect x="${x0 + 16}" y="74.3" width="54" height="2.8" rx="1.4" fill="${PIGMENT.gilt}" stroke="${P}" stroke-width="0.4"/>`;
  let pins = '';
  for (let i = 0; i < 17; i++) pins += `M${n2(x0 + 18.5 + i * 3.1)} ${74.9 + (i % 3) * 0.5}l0.6 0`;
  out += lines(pins, 0.5, P);
  let teeth = '';
  for (let i = 0; i < 19; i++) teeth += `M${n2(x0 + 18 + i * 2.75)} 78.1L${n2(x0 + 18.4 + i * 2.75)} 77.2`;
  out += lines(teeth, 0.4, INK.bone) + lines(`M${x0 + 17} 78.2L${x0 + 70} 78.2`, 0.5, P);
  out += `<circle cx="${x1 - 6}" cy="75.8" r="1.6" fill="${PIGMENT.gilt}" stroke="${P}" stroke-width="0.35"/>` + lines(`M${x1 - 7.4} 75.8L${x1 - 4.6} 75.8M${x1 - 6} 74.4L${x1 - 6} 77.2`, 0.3, P);
  out += lines(poly(front, true) + poly(side, true), 0.8, P);
  out += lines(seg(pt(x0, top), pt(x1, top)), 1.1, P);
  // The winding key, a butterfly, at the side.
  const k = pt(x1 + D.x / 2 + 1, 89);
  out += lines(seg(k, pt(k.x + 5.6, k.y)), 1.2, P);
  out += `<path d="M${n2(k.x + 5.2)} ${k.y}C${n2(k.x + 4.6)} ${k.y - 4.4} ${n2(k.x + 9.8)} ${k.y - 5} ${n2(k.x + 8.6)} ${k.y - 0.4}C${n2(k.x + 9.8)} ${k.y + 4.4} ${n2(k.x + 4.6)} ${k.y + 4.6} ${n2(k.x + 5.2)} ${k.y}Z" fill="${PIGMENT.gilt}" stroke="${P}" stroke-width="0.5"/>`;
  return out;
}

/** Fig. II, the sounds: a hand bell on its lip, a turned handle. */
function bell(r: Rand): string {
  let out = '';
  const LIP = 101.4;
  const k = 1.22;
  const at = (dx: number, y: number) => pt(BX + dx * k, LIP - (LIP - y) * k);
  const half: [number, number][] = [[0, 79.6], [4.8, 80.5], [7.1, 83.5], [8.1, 88], [8.8, 92.8], [10.2, 97.2], [12.2, 100.2], [13, LIP]];
  const side = (m: number) => half.map(([dx, y]) => at(dx * m, y));
  const rim = arcPts(BX, LIP, 13 * k, 1.8, 0, 180, 8);
  const body = curve([...side(-1).reverse(), ...side(1).slice(1)]) + poly(rim).replace(/^M/, 'L') + 'Z';
  out += `<path d="${body}" fill="${PIGMENT.ochre}" fill-opacity="0.5" stroke="${P}" stroke-width="0.8"/>`;
  // Meridians down its shadowed side, following the flare, and two bands at the sound bow.
  let mer = '';
  for (const m of [0.52, 0.68, 0.8, 0.9]) mer += curve(side(m).slice(1));
  out += lines(mer, 0.34, P);
  out += lines(curve(arcPts(BX, at(0, 97.6).y, 10.4 * k, 1.4, 0, 180, 6)) + curve(arcPts(BX, at(0, 99.2).y, 11.6 * k, 1.5, 0, 180, 6)), 0.4, P);
  out += lines(curve(side(-0.6).slice(2, 7)), 1.1, INK.bone, ' opacity="0.9"');
  // The ferrule, the turned handle and its knob.
  const f = at(0, 77);
  out += `<rect x="${n2(BX - 3)}" y="${n2(f.y)}" width="6" height="3.2" fill="${PIGMENT.gilt}" stroke="${P}" stroke-width="0.45"/>`;
  const turn: [number, number][] = [[1.6, 77], [1.8, 74.6], [3.5, 70.8], [3.4, 67], [1.9, 63.8], [1.6, 62.4], [2.8, 61.6], [2.8, 60.2], [1.5, 59.6]];
  const handle = curve([...turn.map(([dx, y]) => at(-dx, y)), ...turn.slice().reverse().map(([dx, y]) => at(dx, y))]) + 'Z';
  const knob = at(0, 56.4);
  out += `<path d="${handle}M${n2(BX - 4.1)} ${n2(knob.y)}a4.1 4.1 0 1 0 8.2 0a4.1 4.1 0 1 0-8.2 0Z" fill="${PIGMENT.copper}" fill-opacity="0.55" stroke="${P}" stroke-width="0.6"/>`;
  out += lines(curve([at(1.2, 75.2), at(2.3, 70.6), at(1.6, 65)]) + curve([at(1.6, 54.6), at(3, 56.4), at(1.6, 58.6)]), 0.4, P);
  out += lines(`M${n2(BX - 1.8)} ${n2(knob.y - 1.8)}L${n2(BX - 0.7)} ${n2(knob.y - 2.6)}`, 0.8, INK.bone);
  return out;
}

/** Fig. III, the tempo: a metronome, its rod caught in its swing, a snail climbing it from the weight. */
function metronome(r: Rand): string {
  let out = '';
  const caseB = BASE - 6.8;
  const caseT = 22;
  // The swing, set out above it with its scale, in the construction's ink.
  const pivot = pt(MX, 84);
  const R = 76;
  out += lines(curve(arcPts(MX, pivot.y, R, R, -111, -69, 7)), 0.42, L, ' stroke-dasharray="2.2 1.4"');
  let ticks = '';
  for (let a = -110; a <= -70; a += 5) {
    const t = (a * Math.PI) / 180;
    const len = a % 10 === 0 ? 3.2 : 1.8;
    ticks += seg(pt(MX + Math.cos(t) * R, pivot.y + Math.sin(t) * R), pt(MX + Math.cos(t) * (R - len), pivot.y + Math.sin(t) * (R - len)));
  }
  out += lines(ticks, 0.36, L);
  out += letter('B', MX - 29.4, 14, 8) + letter('C', MX + 29.4, 14, 8);

  // The plinth and the case, its right-hand margin in shadow.
  const plinth = [pt(MX - 27, BASE), pt(MX - 27, BASE - 4.4), pt(MX - 23.5, BASE - 4.4), pt(MX - 23.5, caseB), pt(MX + 23.5, caseB), pt(MX + 23.5, BASE - 4.4), pt(MX + 27, BASE - 4.4), pt(MX + 27, BASE)];
  const body = [pt(MX - 20, caseB), pt(MX - 6.4, caseT), pt(MX + 6.4, caseT), pt(MX + 20, caseB)];
  const cap = [pt(MX - 7.6, caseT), pt(MX - 4.6, caseT - 3.4), pt(MX + 4.6, caseT - 3.4), pt(MX + 7.6, caseT)];
  const recess = [pt(MX - 3.6, 28.5), pt(MX + 3.6, 28.5), pt(MX + 13, 88), pt(MX - 13, 88)];
  out += face(poly(plinth, true) + poly(body, true) + poly(cap, true), PIGMENT.copper, 0.5, r);
  const strip = [pt(MX + 6.4, caseT), pt(MX + 20, caseB), pt(MX - 20, caseB), pt(MX - 13, 88), pt(MX + 13, 88), pt(MX + 3.6, 28.5)];
  out += lines(fill(inPoly(strip), [MX - 20, caseT, 40, caseB - caseT], -62, 1.5, { r, keep: (x, y) => x > MX + 2 || y > 88.6 }), 0.32, P);
  out += lines(fill(inPoly(plinth), [MX - 27, caseB, 54, BASE - caseB], 90, 1.2, { r, keep: (x) => x > MX + 10 }), 0.32, P);
  out += `<g color="${P}">${toneLines([MX - 13, 28.5, 26, 59.5], 90, 1, (x, y) => (inPoly(recess)(x, y) ? 0.72 : 0), { r, max: 0.8 })}</g>`;
  out += lines(poly(recess, true), 0.5, P);
  // The scale behind the rod, and the pivot.
  const scale = [pt(MX - 2.4, 31.5), pt(MX + 2.4, 31.5), pt(MX + 3.2, 80.5), pt(MX - 3.2, 80.5)];
  out += `<path d="${poly(scale, true)}" fill="${CX.slipPaper}" stroke="${P}" stroke-width="0.35"/>`;
  let marks = '';
  for (let i = 0; i < 16; i++) {
    const y = 34 + i * 3;
    const w = i % 4 === 0 ? 2.2 : 1.2;
    marks += `M${n2(MX - w)} ${y}L${n2(MX + w)} ${y}`;
  }
  out += lines(marks, 0.3, P);
  out += lines(poly(plinth, true) + poly(body, true) + poly(cap, true), 0.8, P);
  out += `<circle cx="${MX}" cy="${caseT - 5.2}" r="1.7" fill="${PIGMENT.gilt}" stroke="${P}" stroke-width="0.5"/>`;
  out += `<rect x="${MX - 6}" y="${BASE - 3.3}" width="12" height="2.2" fill="${PIGMENT.gilt}" stroke="${P}" stroke-width="0.35"/>`;
  // The winding key at its side.
  const kx = MX + 6.4 + 13.6 * ((78 - caseT) / (caseB - caseT));
  out += lines(seg(pt(kx, 78), pt(kx + 4, 78)), 1, P);
  out += `<path d="M${n2(kx + 3.6)} 78C${n2(kx + 3)} 74.2 ${n2(kx + 7.6)} 73.8 ${n2(kx + 6.8)} 77.7C${n2(kx + 7.6)} 81.8 ${n2(kx + 3)} 81.8 ${n2(kx + 3.6)} 78Z" fill="${PIGMENT.gilt}" stroke="${P}" stroke-width="0.45"/>`;

  // The rod, caught leaning, and the weight high up it: a slow tempo.
  const tilt = (-5 * Math.PI) / 180;
  const u = pt(Math.sin(tilt), -Math.cos(tilt));
  const v = pt(Math.cos(tilt), Math.sin(tilt));
  out += lines(seg(pivot, add(pivot, u, 60)), 1.1, P) + lines(seg(add(pivot, u, 4), add(pivot, u, 59)), 0.35, INK.bone, ' opacity="0.7"');
  out += `<circle cx="${MX}" cy="${pivot.y}" r="2.2" fill="${PIGMENT.gilt}" stroke="${P}" stroke-width="0.5"/>`;
  const c = add(pivot, u, 33);
  const at = (a: number, b: number) => add(add(c, v, a), u, b);
  const weight = [at(-4.2, 3.3), at(4.2, 3.3), at(5, -3.3), at(-5, -3.3)];
  out += `<path d="${poly(weight, true)}" fill="${PIGMENT.gilt}" stroke="${P}" stroke-width="0.55"/>`;
  out += lines(seg(at(1.8, 2.4), at(2.6, -2.4)) + seg(at(3, 2.4), at(3.8, -2.4)), 0.35, P) + lines(seg(at(-3, 2.4), at(-3.6, -2.4)), 0.6, INK.bone);
  // The snail, sitting on the weight in profile, its head out over the edge, its horns up.
  const t = 3.3;
  const foot = [at(-2.6, t), at(5.6, t), at(8.4, t + 0.6), at(9.2, t + 2.2), at(8, t + 3), at(5.4, t + 2.4), at(1, t + 2.2)];
  out += `<path d="${curve([...foot, foot[0]])}Z" fill="${INK.vellum}" stroke="${P}" stroke-width="0.45"/>`;
  const horns = [at(10.6, t + 6.6), at(8.6, t + 6.2)];
  out += lines(seg(at(8.6, t + 2.6), horns[0]) + seg(at(7.8, t + 2.8), horns[1]), 0.45, P);
  out += solid(horns.map((e) => `M${n2(e.x - 0.6)} ${n2(e.y)}a0.6 0.6 0 1 0 1.2 0a0.6 0.6 0 1 0-1.2 0Z`).join(''), P);
  const shell = at(1.6, t + 5.6);
  out += `<circle cx="${n2(shell.x)}" cy="${n2(shell.y)}" r="4.1" fill="${PIGMENT.ochre}" stroke="${P}" stroke-width="0.55"/>`;
  const spiral: Pt[] = [];
  for (let i = 0; i <= 11; i++) {
    const a = 2.4 + i * 0.95;
    const rad = 0.35 + i * 0.32;
    spiral.push(pt(shell.x + Math.cos(a) * rad, shell.y + Math.sin(a) * rad));
  }
  out += lines(curve(spiral), 0.45, P);
  return out;
}

/** Fig. IV, the stillness: a candle under a bell jar, which ought to put it out, and a plumb line beside the flame. */
function jar(r: Rand): string {
  let out = '';
  // The turned stand.
  const top = 97.6;
  const low = 100.4;
  const front = `M${JX - 27} ${top}L${JX - 27} ${low}${poly(arcPts(JX, low, 27, 2.6, 180, 0, 10)).replace(/^M/, 'L')}L${JX + 27} ${top}${poly(arcPts(JX, top, 27, 2.8, 0, 180, 10)).replace(/^M/, 'L')}Z`;
  const disc = poly(arcPts(JX, top, 27, 2.8, 0, 360, 18), true);
  out += `<path d="${front}${disc}" fill="${PIGMENT.copper}" fill-opacity="0.5" stroke="${P}" stroke-width="0.7"/>`;
  out += lines(fill((x, y) => y > top + 1 && x > JX + 8 && x < JX + 27, [JX + 8, top, 19, 6], 90, 1.4, { r, keep: (x, y) => y < low + Math.sqrt(Math.max(0, 1 - ((x - JX) / 27) ** 2)) * 2.6 }), 0.32, P);
  // The chamberstick and the candle, burning perfectly upright.
  out += `<path d="${poly(arcPts(JX, 95.4, 10, 1.7, 0, 360, 14), true)}" fill="${PIGMENT.gilt}" stroke="${P}" stroke-width="0.5"/>`;
  out += `<rect x="${JX - 2.4}" y="91.6" width="4.8" height="3.4" fill="${PIGMENT.gilt}" stroke="${P}" stroke-width="0.45"/>`;
  const candle = `M${JX - 3.2} 91.6L${JX - 3.2} 60.4C${JX - 1.6} 59.6 ${JX + 1.6} 59.6 ${JX + 3.2} 60.4L${JX + 3.2} 91.6Z`;
  out += `<path d="${candle}" fill="${CX.slipPaper}" stroke="${P}" stroke-width="0.55"/>`;
  out += lines(`M${JX + 1.4} 62L${JX + 1.4} 91M${JX + 2.3} 61.4L${JX + 2.3} 91.2`, 0.32, P);
  out += lines(`M${JX - 3.2} 61C${JX - 3.7} 64 ${JX - 3.4} 66.6 ${JX - 3} 68.4`, 0.9, CX.slipPaper) + lines(`M${JX - 3.6} 61.4C${JX - 4} 64 ${JX - 3.7} 66.6 ${JX - 3.2} 68.6`, 0.35, P);
  out += lines(`M${JX} 60L${JX} 57.2`, 0.6, P);
  out += `<path d="M${JX} 57.4C${JX - 3.4} 54.8 ${JX - 2.8} 48.8 ${JX} 42.8C${JX + 2.8} 48.8 ${JX + 3.4} 54.8 ${JX} 57.4Z" fill="${PIGMENT.gilt}" stroke="${PIGMENT.vermilion}" stroke-width="0.5"/>`;
  out += solid(`M${JX} 56.8C${JX - 1.3} 55.4 ${JX - 1} 52.6 ${JX} 50.4C${JX + 1} 52.6 ${JX + 1.3} 55.4 ${JX} 56.8Z`, INK.bone);
  // Its axis, run on up past the tip; and the plumb line hung from the glass beside it, parallel to it.
  out += lines(`M${JX} 41L${JX} 31.6`, 0.4, L, ' stroke-dasharray="4 1.2 1 1.2"');
  const px = JX + 9.6;
  out += lines(`M${px} 30.4L${px} 57.6`, 0.3, P);
  out += `<path d="M${px - 1.7} 57.6L${px + 1.7} 57.6L${px} 62.6Z" fill="${PIGMENT.gilt}" stroke="${P}" stroke-width="0.45"/>`;
  out += lines(`M${px - 0.9} 30.6C${px - 0.9} 29.4 ${px + 0.9} 29.4 ${px + 0.9} 30.6`, 0.4, P);
  // The glass: its rim on the stand, its outline, the thickness at its edge and the light in it.
  const glass: [number, number][] = [[23, 97], [23.2, 88], [23.3, 70], [22.6, 56], [20.6, 46], [17, 37.4], [11.6, 31], [6, 27.6], [0, 26.6]];
  const outlineD = curve([...glass.map(([dx, y]) => pt(JX - dx, y)), ...glass.slice(0, -1).reverse().map(([dx, y]) => pt(JX + dx, y))]);
  out += lines(outlineD, 0.75, P);
  out += lines(curve(arcPts(JX, 97, 23, 2.2, 0, 180, 10)), 0.6, P) + lines(curve(arcPts(JX, 97, 23, 2.2, 180, 360, 10)), 0.3, P, ' opacity="0.6"');
  out += lines(curve(glass.slice(1, 6).map(([dx, y]) => pt(JX - dx + 1.3, y))), 0.35, P, ' opacity="0.6"');
  out += lines(curve([pt(JX - 18.4, 86), pt(JX - 18.8, 66), pt(JX - 17.2, 50), pt(JX - 13.6, 40.6)]), 1.5, INK.bone, ' opacity="0.9"');
  out += lines(curve([pt(JX + 12.4, 34.6), pt(JX + 15.6, 38.4), pt(JX + 17.6, 42.6)]), 1, INK.bone, ' opacity="0.9"');
  // The knob on top.
  out += lines(`M${JX - 1.8} 26.8L${JX - 1.5} 24.6M${JX + 1.8} 26.8L${JX + 1.5} 24.6`, 0.5, P);
  out += `<circle cx="${JX}" cy="21.6" r="3.2" fill="${INK.bone}" fill-opacity="0.5" stroke="${P}" stroke-width="0.6"/>`;
  out += lines(`M${JX - 1.6} 20.6L${JX - 0.9} 19.9`, 0.7, INK.bone);
  return out;
}

/** One key: its bow cut for its room, its shank, and its bit. */
function key(at: Pt, dir: Pt, len: number, bow: string): string {
  const side = pt(-dir.y, dir.x);
  const c = add(at, dir, 3.8);
  let shape = '';
  if (bow === 'cog') {
    const pts: Pt[] = [];
    for (let i = 0; i < 32; i++) {
      const rad = Math.floor(i / 2) % 2 ? 3.1 : 4.2;
      const a = ((i + 0.5) / 32) * Math.PI * 2;
      pts.push(pt(c.x + Math.cos(a) * rad, c.y + Math.sin(a) * rad));
    }
    shape = poly(pts, true);
  } else if (bow === 'quatrefoil') {
    const pts: Pt[] = [];
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const rad = 2.5 + 1.6 * Math.abs(Math.cos(2 * a));
      pts.push(pt(c.x + Math.cos(a) * rad, c.y + Math.sin(a) * rad));
    }
    shape = blob(pts);
  } else if (bow === 'planchette') {
    const tip = add(c, dir, 4.6);
    const back = add(c, dir, -3.6);
    shape = `M${n2(tip.x)} ${n2(tip.y)}C${n2(tip.x - side.x * 2.6 - dir.x * 2)} ${n2(tip.y - side.y * 2.6 - dir.y * 2)} ${n2(back.x - side.x * 5)} ${n2(back.y - side.y * 5)} ${n2(back.x)} ${n2(back.y)}C${n2(back.x + side.x * 5)} ${n2(back.y + side.y * 5)} ${n2(tip.x + side.x * 2.6 - dir.x * 2)} ${n2(tip.y + side.y * 2.6 - dir.y * 2)} ${n2(tip.x)} ${n2(tip.y)}Z`;
  } else {
    shape = `M${n2(c.x - 3.8)} ${n2(c.y)}a3.8 3.8 0 1 0 7.6 0a3.8 3.8 0 1 0-7.6 0Z`;
  }
  const hole = bow === 'orbit' ? 2.7 : bow === 'planchette' ? 1.3 : 1.5;
  const h = bow === 'planchette' ? add(c, dir, -0.4) : c;
  shape += `M${n2(h.x - hole)} ${n2(h.y)}a${hole} ${hole} 0 1 1 ${n2(hole * 2)} 0a${hole} ${hole} 0 1 1 ${n2(-hole * 2)} 0Z`;
  let out = `<path d="${shape}" fill="${PIGMENT.gilt}" fill-rule="evenodd" stroke="${P}" stroke-width="0.5"/>`;
  if (bow === 'orbit') out += solid(`M${n2(c.x - 0.9)} ${n2(c.y)}a0.9 0.9 0 1 0 1.8 0a0.9 0.9 0 1 0-1.8 0Z`, P) + `<circle cx="${n2(c.x + 2.2)}" cy="${n2(c.y - 2.2)}" r="0.9" fill="${INK.bone}" stroke="${P}" stroke-width="0.3"/>`;
  const s0 = add(c, dir, bow === 'planchette' ? 4.4 : 3.8);
  const s1 = add(c, dir, len);
  out += lines(seg(s0, s1), 1.9, P) + lines(seg(add(s0, dir, 0.4), add(s1, dir, -0.4)), 0.8, PIGMENT.gilt);
  // The collar on the shank, and the bit with its wards.
  out += lines(seg(add(add(c, dir, 6.6), side, -1.5), add(add(c, dir, 6.6), side, 1.5)), 1, P);
  const b0 = add(c, dir, len - 6.4);
  const bit = [add(b0, side, 0.8), add(add(b0, side, 4.4), dir, 0), add(add(b0, side, 4.4), dir, 1.8), add(add(b0, side, 2.8), dir, 1.8), add(add(b0, side, 2.8), dir, 3.4), add(add(b0, side, 4.4), dir, 3.4), add(add(b0, side, 4.4), dir, 6), add(add(b0, side, 0.8), dir, 6)];
  out += `<path d="${poly(bit, true)}" fill="${PIGMENT.gilt}" stroke="${P}" stroke-width="0.45"/>`;
  return out;
}

/** Fig. V, the Workshop: a rack of hooks on the wall, one key on each for each room, each bow cut for its room. */
function keys(r: Rand): string {
  let out = '';
  const top = 17;
  const SET: [number, string][] = [[30, 'plain'], [36, 'orbit'], [41, 'cog'], [35, 'planchette'], [29, 'quatrefoil']];
  // The rack: a walnut board with a molding, two screws, its shadow on the wall.
  out += `<path d="M${KX - 37} ${top + 10.6}L${KX + 41} ${top + 10.6}L${KX + 41} ${top + 2.6}" fill="none" stroke="${P}" stroke-width="2.2" opacity="0.16"/>`;
  out += `<rect x="${KX - 39}" y="${top}" width="78" height="9" fill="${PIGMENT.copper}" fill-opacity="0.5" stroke="${P}" stroke-width="0.7"/>`;
  out += lines(`M${KX - 37.6} ${top + 2.4}L${KX + 37.6} ${top + 2.4}`, 0.35, P) + `<rect x="${KX - 39}" y="${top + 6.4}" width="78" height="2.6" fill="${P}" opacity="0.3"/>`;
  out += solid(`M${KX - 33.4} ${top + 5}a1.2 1.2 0 1 0 2.4 0a1.2 1.2 0 1 0-2.4 0ZM${KX + 31} ${top + 5}a1.2 1.2 0 1 0 2.4 0a1.2 1.2 0 1 0-2.4 0Z`, P);
  let shade = '';
  let hooks = '';
  const keysOut: string[] = [];
  SET.forEach(([len, bow], i) => {
    const x = KX + (i - 2) * 15;
    const hang = pt(x, top + 13.2);
    shade += `M${x + 2.4} ${top + 19}L${x + 2.4} ${n2(top + 14 + len)}`;
    hooks += `M${x} ${top + 9}L${x} ${top + 12.6}C${x} ${top + 14.6} ${x + 2.6} ${top + 14.6} ${x + 2.6} ${top + 12.4}`;
    keysOut.push(key(hang, pt(0, 1), len, bow));
  });
  out += lines(shade, 1.8, P, ' opacity="0.15"') + keysOut.join('') + lines(hooks, 1, P);
  return out;
}

export const art: CodexArt = {
  kind: 'head',
  manner: 'philosophy',
  label: 'The apparatus of the study: a music box, a hand bell, a metronome with a snail on it, a candle under a bell jar and the keys to the rooms',
  draw: (r) => {
    let out = shelf(r) + musicBox(r) + bell(r) + metronome(r) + jar(r) + keys(r);
    const figs: [string, number][] = [['Fig. I.', BOXX + 3], ['Fig. II.', BX], ['Fig. III.', MX], ['Fig. IV.', JX], ['Fig. V.', KX]];
    for (const [text, x] of figs) out += letter(text, x, 117.6, 7.4);
    return out;
  },
};
