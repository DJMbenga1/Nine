import { INK } from './palette';
import { rand, type Pt, type Rand } from './rough';
import { blob, circlePts, n1, outline, pen, poly, pt, TAPER, EVEN, SWELL } from './ink';

/**
 * The glass case under his stand: the things he will not sell. None has a price and none is explained;
 * each has only his tag. A glove with six fingers, pinned out flat; an egg in its cup, opened from the
 * inside, with a ladder against it; a birdcage whose bird is a brass moon; a teaspoon standing on its
 * own under a bell jar; a watch with thirteen hours; a spare key; a jar of weather; and a door.
 *
 * Each is drawn on its own 120 by 150 card, standing on the case's floor at y 142, lit from the lamps
 * up and to the left. Each answers a press (lab-toys.ts): the part that would move is a group of
 * its own, class "moves", with its pivot in its style.
 */

export const ODDITIES = ['glove', 'egg', 'cage', 'spoon', 'watch', 'key', 'cloud', 'door'] as const;
export type OddityId = (typeof ODDITIES)[number];

const FLOOR = 142;
const LIGHT = 225;

const F = (d: string, fill: string, more = '') => (d ? `<path d="${d}" fill="${fill}"${more}/>` : '');
const S = (d: string, stroke: string, width: number, more = '') => (d ? `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"${more}/>` : '');
const P = (pts: readonly Pt[]) => poly(pts);
/** A pivot for a group that answers a press. */
const pivot = (x: number, y: number) => `style="transform-origin:${n1(x)}px ${n1(y)}px"`;

/** The shadow a thing throws on the velvet floor, away from the lamps. */
const shadow = (cx: number, rx: number, ry = 3.2) => `<ellipse cx="${n1(cx + rx * 0.18)}" cy="${n1(FLOOR + 0.6)}" rx="${n1(rx)}" ry="${n1(ry)}" fill="${INK.lacquer}" opacity="0.55"/>`;

/**
 * His tag: a little card on a thread, the corner clipped, the hole ringed, his words on it in his hand.
 * The thread runs from (ax, ay) to the hole; the tag hangs at (x, y), turned by `turn` degrees.
 */
function tag(ax: number, ay: number, x: number, y: number, turn: number, words: string, r: Rand): string {
  const rows = words.split('\n');
  const longest = Math.max(...rows.map((row) => row.length));
  const w = Math.round(13 + longest * 3.75);
  const h = 6 + rows.length * 9.5;
  const card = [pt(0, 3.5), pt(4.5, 0), pt(w, 0), pt(w, h), pt(4.5, h), pt(0, h - 3.5)];
  const sag = { x: (ax + x) / 2 + (r() - 0.5) * 3, y: Math.max(ay, y) + 6 };
  const text = rows.map((row, i) => `<tspan x="${n1(8.6 + (w - 8.6) / 2)}" y="${n1(10.6 + i * 9.5)}">${row}</tspan>`).join('');
  return `<g class="oddity-tag">
    ${S(`M${n1(ax)} ${n1(ay)}Q${n1(sag.x)} ${n1(sag.y)} ${n1(x + 2.6)} ${n1(y + h / 2)}`, INK.vellum, 0.7, ' opacity="0.85"')}
    <g transform="translate(${n1(x)} ${n1(y)}) rotate(${n1(turn)} 0 ${n1(h / 2)})">
      ${F(`${P(card)}Z`, INK.lacquer, ' transform="translate(1.2 1.6)" opacity="0.45"')}
      ${F(`${P(card)}Z`, INK.bone)}
      ${S(`${P(card)}Z`, INK.umber, 0.7)}
      <circle cx="4.6" cy="${n1(h / 2)}" r="1.6" fill="${INK.lacquer}" stroke="${INK.brass}" stroke-width="0.6"/>
      <text text-anchor="middle" class="oddity-words">${text}</text>
    </g>
  </g>`;
}

/* ───────────── the glove ───────────── */

/** A kid glove with six fingers, pinned out on a little board of lapis velvet. */
function glove(r: Rand): string {
  const board = [pt(26, 30), pt(94, 30), pt(97, FLOOR - 1), pt(23, FLOOR - 1)];
  const boardFace = F(`${P(board)}Z`, INK.lapis) + F(`${P(board)}Z`, INK.lacquer, ' opacity="0.35"')
    + outline(board, 1.6, LIGHT, 0.08, r) + S(`M27 33L93 33`, INK.bone, 0.5, ' opacity="0.25"');
  // The prop at its back, just showing either side.
  const prop = S(`M30 ${FLOOR}L36 120M90 ${FLOOR}L84 120`, INK.umber, 2.4);
  // Fingers, back to front: five along the top and the thumb from the side. Each is a round-ended column.
  const fingers: [number, number, number, number][] = [
    // x at its root, length, lean in degrees, width
    [44, 30, -13, 7.2], [51.6, 37, -6, 7.4], [59.4, 40, 0, 7.6], [67.2, 38, 6, 7.4], [74.6, 32, 12, 7.2], [81.2, 24, 20, 6.6],
  ];
  const palmTop = 86;
  let back = '';
  let seams = '';
  let pins = '';
  for (const [x, len, lean, w] of fingers) {
    const a = ((lean - 90) * Math.PI) / 180;
    const tip = pt(x + Math.cos(a) * len, palmTop + 4 + Math.sin(a) * len);
    const nx = -Math.sin(a) * (w / 2);
    const ny = Math.cos(a) * (w / 2);
    const base = pt(x, palmTop + 6);
    // A little narrower at the tip than at the root, and soft at the knuckle.
    const t = 0.86;
    const knuckle = pt(base.x + (tip.x - base.x) * 0.5, base.y + (tip.y - base.y) * 0.5);
    const finger = [
      pt(base.x - nx, base.y - ny), pt(knuckle.x - nx * 0.97, knuckle.y - ny * 0.97), pt(tip.x - nx * t, tip.y - ny * t),
      ...circlePts(tip.x, tip.y, (w / 2) * t, lean + 180, lean + 360, 7).slice(1, -1),
      pt(tip.x + nx * t, tip.y + ny * t), pt(knuckle.x + nx * 0.97, knuckle.y + ny * 0.97), pt(base.x + nx, base.y + ny),
    ];
    back += F(`${P(finger)}Z`, INK.bone) + outline(finger, 1.25, LIGHT, 0.12, r);
    // The shadow side of each finger, and the stitched point down its back.
    const mid = (k: number) => pt(base.x + (tip.x - base.x) * k, base.y + (tip.y - base.y) * k);
    back += F(pen([pt(mid(0.15).x + nx * 0.55, mid(0.15).y + ny * 0.55), pt(mid(0.85).x + nx * 0.55, mid(0.85).y + ny * 0.55)], 1.1, { profile: SWELL, r }), INK.vellum);
    seams += S(`M${n1(mid(0.05).x)} ${n1(mid(0.05).y)}L${n1(mid(0.62).x)} ${n1(mid(0.62).y)}`, INK.umber, 0.5, ' stroke-dasharray="1.4 1.2" opacity="0.7"');
    pins += `<circle cx="${n1(tip.x)}" cy="${n1(tip.y - 1.2)}" r="1.1" fill="${INK.brass}" stroke="${INK.lacquer}" stroke-width="0.5"/>`;
    // Two creases across it at the knuckle, where it has been worn by somebody.
    for (const k of [0.46, 0.52]) {
      const c = pt(base.x + (tip.x - base.x) * k, base.y + (tip.y - base.y) * k);
      seams += S(`M${n1(c.x - nx * 0.7)} ${n1(c.y - ny * 0.7)}Q${n1(c.x - (tip.x - base.x) * 0.03)} ${n1(c.y - (tip.y - base.y) * 0.03)} ${n1(c.x + nx * 0.7)} ${n1(c.y + ny * 0.7)}`, INK.umber, 0.4, ' opacity="0.55"');
    }
  }
  // The thumb, out to the left from low on the palm.
  const thumb = [pt(46, 112), pt(34, 104), pt(27, 96), pt(26.5, 91.5), pt(30.5, 90.5), pt(37, 96), pt(47, 100)];
  const thumbArt = F(blob(thumb), INK.bone) + outline(thumb, 1.25, LIGHT, 0.1, r)
    + `<circle cx="28.2" cy="91.4" r="1.1" fill="${INK.brass}" stroke="${INK.lacquer}" stroke-width="0.5"/>`;
  // The palm, over the roots of the fingers; its top edge is never drawn, so the fingers grow out of it.
  const palm = [pt(41, palmTop + 3), pt(47.5, palmTop + 1.2), pt(55, palmTop + 0.4), pt(63, palmTop + 0.4), pt(71, palmTop + 1.2), pt(78, palmTop + 2.2), pt(84.5, palmTop + 4.5),
    pt(83.5, 104), pt(80, 116), pt(44, 116), pt(41.5, 104)];
  const palmLines = F(pen([pt(84.6, palmTop + 6), pt(84, 100), pt(80.4, 115)], 1.5, { profile: EVEN, r }), INK.lacquer)
    + F(pen([pt(41, palmTop + 6), pt(41.4, 102), pt(44, 115)], 0.9, { profile: EVEN, r }), INK.lacquer);
  // Shading on the right of the palm, along the form.
  let shade = '';
  for (let k = 0; k < 6; k++) {
    const x = 74 + k * 1.7;
    shade += F(pen([pt(x, palmTop + 8 + k), pt(x - 0.6, 112 - k * 0.6)], 0.55, { profile: TAPER, r }), INK.umber, ' opacity="0.55"');
  }
  // The cuff: a band, a slit, two pearl buttons.
  const cuff = [pt(43.5, 115), pt(80.5, 115), pt(81.5, 133), pt(42.5, 133)];
  const cuffArt = F(`${P(cuff)}Z`, INK.vellum) + outline(cuff, 1.3, LIGHT, 0.08, r)
    + S('M43.5 118.5L80.6 118.5', INK.umber, 0.55, ' stroke-dasharray="1.3 1.1"')
    + S('M62 133L62 122', INK.lacquer, 0.9)
    + [124, 129].map((y) => `<circle cx="65.4" cy="${y}" r="1.5" fill="${INK.bone}" stroke="${INK.umber}" stroke-width="0.6"/>`).join('');
  const hand = `<g class="moves" ${pivot(62, 133)}>${back}${thumbArt}${F(blob(palm), INK.bone)}${palmLines}${shade}${seams}${pins}${cuffArt}</g>`;
  return `${shadow(60, 40)}${prop}${boardFace}${hand}${tag(91, 108, 66, 124, 7, 'Pair wanted', r)}`;
}

/* ───────────── the egg ───────────── */

/** An egg in a brass cup, opened from the inside, a ladder against it and its lid on the floor. */
function egg(r: Rand): string {
  const cx = 56;
  // The cup: a foot, a stem, a bowl.
  const foot = [pt(cx - 15, FLOOR), pt(cx - 13, FLOOR - 4), pt(cx + 13, FLOOR - 4), pt(cx + 15, FLOOR)];
  const stem = [pt(cx - 4, FLOOR - 4), pt(cx - 3, FLOOR - 16), pt(cx + 3, FLOOR - 16), pt(cx + 4, FLOOR - 4)];
  const bowl = [pt(cx - 17, 104), pt(cx + 17, 104), pt(cx + 14, 118), pt(cx + 6, FLOOR - 15), pt(cx - 6, FLOOR - 15), pt(cx - 14, 118)];
  const brass = (pts: Pt[], width: number) => F(blob(pts), INK.brass) + outline(pts, width, LIGHT, 0.1, r);
  let shine = F(pen([pt(cx - 12, 108), pt(cx - 8, 119), pt(cx - 3, 124)], 1.6, { profile: SWELL, r }), INK.gilt, ' opacity="0.9"');
  for (let k = 0; k < 5; k++) shine += F(pen([pt(cx + 6 + k * 1.8, 106), pt(cx + 4 + k * 1.2, 122 - k)], 0.6, { profile: TAPER, r }), INK.umber, ' opacity="0.7"');
  // The egg, its top gone in a broken ring: the shell up to its edge, the dark inside seen a little from
  // above, and the near lip of the shell across it.
  const rimY = 80;
  const jag: Pt[] = [];
  // Broken, not cut: a few teeth of shell, none alike.
  const teeth = [0.6, -2.8, 0.2, -4.4, -1.2, 0.9, -3.1, 0.4, -1.8, -0.2];
  teeth.forEach((dy, k) => jag.push(pt(cx - 12.6 + k * (25.2 / (teeth.length - 1)) + (r() - 0.5) * 0.8, rimY - 0.4 + dy)));
  const shellBody = [pt(cx - 15.6, 100), pt(cx - 14.8, 88), pt(cx - 13.4, rimY + 1.4), ...jag, pt(cx + 13.4, rimY + 1.4), pt(cx + 14.8, 88), pt(cx + 15.6, 100), pt(cx + 10, 108), pt(cx - 10, 108)];
  let eggShade = '';
  for (let k = 0; k < 7; k++) eggShade += F(pen([pt(cx + 3 + k * 1.7, 86 + k * 0.4), pt(cx + 2 + k * 1.6, 104 - k * 0.5)], 0.55, { profile: SWELL, r }), INK.vellum);
  const eggArt = F(`${P(shellBody)}Z`, INK.bone) + eggShade + outline(shellBody, 1.2, LIGHT, 0.14, r)
    + `<ellipse cx="${cx}" cy="${rimY + 0.8}" rx="11.4" ry="3.3" fill="${INK.lacquer}"/>`
    + F(pen([pt(cx - 12, rimY + 1.2), pt(cx - 4, rimY + 4), pt(cx + 4, rimY + 4), pt(cx + 12, rimY + 1.2)], 1.5, { profile: EVEN, r }), INK.bone)
    + S(`M${cx - 10} ${rimY + 3.4}Q${cx} ${rimY + 6.2} ${cx + 10} ${rimY + 3.4}`, INK.vellum, 0.5);
  // The lid, fallen on the floor, rocking on its curve.
  const lid = [pt(78, FLOOR - 1), pt(80, FLOOR - 8), pt(86, FLOOR - 11), pt(92, FLOOR - 8.5), pt(93.5, FLOOR - 2.5), pt(89, FLOOR - 4.8), pt(85, FLOOR - 3.2), pt(81.5, FLOOR - 4.6)];
  const lidArt = `<g class="moves" ${pivot(86, FLOOR)}>${F(`${P(lid)}Z`, INK.bone)}${outline(lid, 1, LIGHT, 0.1, r)}${F(pen([pt(88, FLOOR - 9.5), pt(91.5, FLOOR - 5)], 0.6, { profile: SWELL, r }), INK.vellum)}</g>`;
  // The ladder, leant against the egg from the floor to its rim: two rails and seven rungs.
  const rail = (x0: number, x1: number) => F(pen([pt(x0, FLOOR), pt(x1, 79)], 2.4, { profile: EVEN, straight: true, min: 0.7, r }), INK.lacquer)
    + F(pen([pt(x0 - 0.2, FLOOR - 0.6), pt(x1 - 0.2, 79.6)], 1.4, { profile: EVEN, straight: true, min: 0.7, r }), INK.vellum);
  let rungs = '';
  for (let k = 1; k <= 7; k++) {
    const t = k / 8;
    const y = FLOOR + (79 - FLOOR) * t;
    rungs += S(`M${n1(22 + (35.5 - 22) * t)} ${n1(y)}L${n1(29 + (41.5 - 29) * t)} ${n1(y)}`, INK.lacquer, 1.6) + S(`M${n1(22.4 + (35.5 - 22) * t)} ${n1(y - 0.3)}L${n1(28.6 + (41.5 - 29) * t)} ${n1(y - 0.3)}`, INK.vellum, 0.8);
  }
  const ladder = `${rail(22, 35.5)}${rail(29, 41.5)}${rungs}`;
  return `${shadow(57, 26)}${eggArt}${brass(foot, 1.2)}${brass(stem, 1)}${brass(bowl, 1.3)}${shine}${ladder}${lidArt}${tag(cx + 14, 114, 74, 118, -6, 'Vacated', r)}`;
}

/* ───────────── the cage ───────────── */

/** A domed birdcage, the door open, a feather on the floor, and on the perch a crescent moon of brass. */
function cage(r: Rand): string {
  const cx = 58;
  const left = cx - 26;
  const right = cx + 26;
  const top = 46;
  const base = FLOOR - 8;
  // The ring it hangs by and the dome's crown.
  let wires = `<circle cx="${cx}" cy="${top - 15}" r="4.2" fill="none" stroke="${INK.brass}" stroke-width="1.5"/>`;
  wires += F(blob([pt(cx - 4, top - 8), pt(cx + 4, top - 8), pt(cx + 3, top - 3), pt(cx - 3, top - 3)]), INK.brass) + S(`M${cx - 4} ${top - 8}L${cx + 4} ${top - 8}`, INK.lacquer, 0.6);
  // The bars: each from the crown down the dome and straight to the base.
  const bars = 9;
  for (let k = 0; k < bars; k++) {
    const t = k / (bars - 1);
    const x = left + (right - left) * t;
    const lean = (t - 0.5) * 2;
    const domeY = top + 18 - Math.cos((t - 0.5) * Math.PI) * 14;
    const front = Math.abs(lean) < 0.9;
    const d = `M${n1(cx + lean * 3)} ${top - 3}Q${n1(cx + lean * 24)} ${n1(top)} ${n1(x)} ${n1(domeY + 6)}L${n1(x)} ${base}`;
    // The door is the bar pair right of centre: open, so those bars stop at the door's top.
    if (k === 5 || k === 6) {
      wires += S(`M${n1(cx + lean * 3)} ${top - 3}Q${n1(cx + lean * 24)} ${n1(top)} ${n1(x)} ${n1(domeY + 6)}L${n1(x)} 92`, INK.brass, front ? 1.1 : 0.9);
      wires += S(`M${n1(x)} 92L${n1(x)} 92.1`, INK.lacquer, 1.2);
    } else {
      wires += S(d, INK.lacquer, 1.8, ' opacity="0.65"') + S(d, INK.brass, front ? 1.1 : 0.9);
    }
  }
  // Hoops round it.
  const hoop = (y: number, ry: number) => S(`M${left} ${y}Q${cx} ${y + ry} ${right} ${y}`, INK.brass, 1.3);
  wires += hoop(66, 3) + hoop(92, 3.4) + S(`M${left + 0.5} 92L${right - 0.5} 92`, INK.lacquer, 0.4, ' opacity="0.3"');
  // The open door, swung out to the right on its hinge.
  const door = [pt(x0(5), 92), pt(x0(6) + 13, 96), pt(x0(6) + 13, base + 3), pt(x0(5), base)];
  function x0(k: number) { return left + ((right - left) * k) / (bars - 1); }
  let doorArt = S(`${P(door)}Z`, INK.brass, 1.1);
  for (let k = 1; k <= 3; k++) {
    const t = k / 4;
    doorArt += S(`M${n1(x0(5) + (x0(6) + 13 - x0(5)) * t)} ${n1(92 + 4 * t)}L${n1(x0(5) + (x0(6) + 13 - x0(5)) * t)} ${n1(base + 3 * t)}`, INK.brass, 0.8);
  }
  // The base: a turned wooden drum.
  const drum = [pt(left - 4, base - 2), pt(right + 4, base - 2), pt(right + 5, FLOOR), pt(left - 5, FLOOR)];
  const drumArt = F(`${P(drum)}Z`, INK.umber) + outline(drum, 1.4, LIGHT, 0.06, r)
    + S(`M${left - 3} ${base + 2}L${right + 3} ${base + 2}`, INK.brass, 1) + S(`M${left - 2} ${base - 0.6}L${right - 8} ${base - 0.6}`, INK.gilt, 0.6, ' opacity="0.5"');
  // The perch, and the moon on it.
  const perch = S(`M${left + 1} 104L${right - 1} 104`, INK.umber, 2.2) + S(`M${left + 1} 103.3L${right - 1} 103.3`, INK.vellum, 0.5, ' opacity="0.5"');
  const moon = [...circlePts(cx - 3, 90, 13.5, 120, 400, 26)];
  const inner = [...circlePts(cx + 3.6, 87.4, 10.6, 400, 120, 24)];
  const crescent = `${P(moon)}L${P(inner).slice(1)}Z`;
  let moonShade = '';
  for (let k = 0; k < 4; k++) moonShade += F(pen([pt(cx - 4 + k * 1.5, 99.5 - k * 0.6), pt(cx + 4 + k * 1.1, 96 - k * 1.4)], 0.55, { profile: SWELL, r }), INK.brass);
  const moonArt = `<g class="moves" ${pivot(cx - 3, 104)}>${F(crescent, INK.gilt)}${F(pen([...circlePts(cx - 3, 90, 11.6, 150, 230, 10)], 1.6, { profile: SWELL, r }), INK.bone, ' opacity="0.7"')}${moonShade}${S(crescent, INK.lacquer, 1.1)}<circle cx="${cx - 11.2}" cy="87.6" r="1" fill="${INK.lacquer}"/></g>`;
  // One feather on the floor of the cage: someone lived here once.
  const feather = F(pen([pt(cx + 8, base - 1.2), pt(cx + 15, base - 3.5), pt(cx + 22, base - 2.6)], 2.6, { profile: SWELL, min: 0.2, r }), INK.bone) + S(`M${cx + 7} ${base - 0.8}Q${cx + 15} ${base - 3.6} ${cx + 23} ${base - 2.4}`, INK.umber, 0.45);
  return `${shadow(58, 34)}${drumArt}${feather}${perch}${moonArt}${wires}${doorArt}${tag(right - 1, 68, 78, 72, 8, 'Returned', r)}`;
}

/* ───────────── the spoon ───────────── */

/** A teaspoon standing on the tip of its handle, alone, under a bell jar on a turned base. */
function spoon(r: Rand): string {
  const cx = 60;
  const baseTop = FLOOR - 9;
  const plinth = [pt(cx - 30, baseTop), pt(cx + 30, baseTop), pt(cx + 33, FLOOR), pt(cx - 33, FLOOR)];
  const plinthArt = F(`${P(plinth)}Z`, INK.umber) + outline(plinth, 1.4, LIGHT, 0.06, r)
    + S(`M${cx - 29} ${baseTop + 1.2}L${cx + 20} ${baseTop + 1.2}`, INK.gilt, 0.6, ' opacity="0.45"')
    + `<ellipse cx="${cx}" cy="${baseTop}" rx="30" ry="3" fill="${INK.lacquer}" opacity="0.6"/>`;
  // The spoon: a thin handle swelling to a bowl at the top, standing on the very end of it.
  const tip = pt(cx, baseTop - 0.5);
  const spoonArt = `<g class="moves" ${pivot(tip.x, tip.y)}>
    ${F(pen([tip, pt(cx - 0.4, baseTop - 26), pt(cx, baseTop - 46)], 3, { profile: (t) => 0.35 + t * 0.65, min: 0.3, r }), INK.vellum)}
    ${S(`M${cx + 0.9} ${baseTop - 3}L${cx + 1.1} ${baseTop - 44}`, INK.lacquer, 0.6, ' opacity="0.6"')}
    ${F(blob([pt(cx, baseTop - 47), pt(cx - 6.5, baseTop - 54), pt(cx - 6, baseTop - 66), pt(cx, baseTop - 71), pt(cx + 6, baseTop - 66), pt(cx + 6.5, baseTop - 54)]), INK.vellum)}
    ${outline([pt(cx, baseTop - 47), pt(cx - 6.5, baseTop - 54), pt(cx - 6, baseTop - 66), pt(cx, baseTop - 71), pt(cx + 6, baseTop - 66), pt(cx + 6.5, baseTop - 54)], 1.1, LIGHT, 0.12, r)}
    ${F(pen([pt(cx - 3.5, baseTop - 56), pt(cx - 3.2, baseTop - 64)], 1.4, { profile: SWELL, r }), INK.bone)}
  </g>`;
  // The bell jar: a dome of glass, drawn only where the light catches it.
  const jar = [pt(cx - 25, baseTop - 1), pt(cx - 25, 62), pt(cx - 20, 44), pt(cx - 9, 35), pt(cx + 9, 35), pt(cx + 20, 44), pt(cx + 25, 62), pt(cx + 25, baseTop - 1)];
  const glass = F(`${P(jar)}Z`, INK.bone, ' opacity="0.05"')
    + S(blob(jar).replace(/Z$/, ''), INK.vellum, 0.9, ' opacity="0.55"')
    + F(pen([pt(cx - 19, 112), pt(cx - 20, 72), pt(cx - 14, 48)], 2.4, { profile: SWELL, r }), INK.bone, ' opacity="0.55"')
    + F(pen([pt(cx + 17, 60), pt(cx + 19, 84)], 1.3, { profile: SWELL, r }), INK.bone, ' opacity="0.35"')
    + `<circle cx="${cx}" cy="31" r="3.4" fill="${INK.vellum}" opacity="0.7"/><circle cx="${cx - 1}" cy="30" r="1.2" fill="${INK.bone}" opacity="0.8"/>`;
  return `${shadow(60, 34)}${plinthArt}${spoonArt}${glass}${tag(cx + 24, 96, 72, 108, -8, 'Do not\nlift', r)}`;
}

/* ───────────── the watch ───────────── */

/** A pocket watch on a little brass stand, with thirteen hours on its dial and its chain let down. */
function watch(r: Rand): string {
  const cx = 58;
  const cy = 80;
  const R = 23;
  // The stand: two legs and a hook.
  const stand = F(pen([pt(cx - 18, FLOOR), pt(cx - 4, 60)], 2.2, { profile: EVEN, straight: true, r }), INK.brass)
    + F(pen([pt(cx + 18, FLOOR), pt(cx + 4, 60)], 2.2, { profile: EVEN, straight: true, r }), INK.brass)
    + S(`M${cx - 18} ${FLOOR}L${cx - 4} 60M${cx + 18} ${FLOOR}L${cx + 4} 60`, INK.lacquer, 0.5, ' opacity="0.6"')
    + S(`M${cx} 52Q${cx + 6} 48 ${cx + 3} 44Q${cx} 41 ${cx - 2} 45`, INK.brass, 1.6);
  // Case and bow.
  const bow = `<circle cx="${cx}" cy="${cy - R - 5}" r="4.4" fill="none" stroke="${INK.brass}" stroke-width="1.6"/>` + F(blob([pt(cx - 3, cy - R - 2), pt(cx + 3, cy - R - 2), pt(cx + 2.4, cy - R + 1.5), pt(cx - 2.4, cy - R + 1.5)]), INK.brass);
  const caseRing = circlePts(cx, cy, R, 0, 360, 40);
  const caseArt = F(blob(caseRing), INK.brass) + outline(caseRing, 1.6, LIGHT, 0.06, r) + F(pen(circlePts(cx, cy, R - 1.6, 150, 250, 14), 1.4, { profile: SWELL, r }), INK.gilt);
  const face = `<circle cx="${cx}" cy="${cy}" r="${R - 3.4}" fill="${INK.bone}" stroke="${INK.umber}" stroke-width="0.7"/>`;
  // Thirteen hours: thirteen ticks, the top one marked XIII.
  let ticks = '';
  for (let k = 0; k < 13; k++) {
    const a = ((k / 13) * 360 - 90) * (Math.PI / 180);
    const r0 = R - 5;
    const r1 = k === 0 ? R - 5 : R - 8.4;
    if (k === 0) continue;
    ticks += S(`M${n1(cx + Math.cos(a) * r0)} ${n1(cy + Math.sin(a) * r0)}L${n1(cx + Math.cos(a) * r1)} ${n1(cy + Math.sin(a) * r1)}`, INK.lacquer, 1);
  }
  ticks += `<text x="${cx}" y="${cy - R + 10.6}" text-anchor="middle" class="oddity-dial">XIII</text>`;
  const hands = `<g class="moves" ${pivot(cx, cy)}>
    ${F(pen([pt(cx, cy), pt(cx - 7.5, cy + 9)], 1.8, { profile: (t) => 1 - t * 0.7, r }), INK.lacquer)}
    ${F(pen([pt(cx, cy), pt(cx + 12.5, cy - 9.5)], 1.2, { profile: (t) => 1 - t * 0.8, r }), INK.lacquer)}
  </g><circle cx="${cx}" cy="${cy}" r="1.4" fill="${INK.brass}" stroke="${INK.lacquer}" stroke-width="0.5"/>`;
  // The chain, let down in a loop to the floor and up to a fob.
  let chain = '';
  const links = 18;
  for (let k = 0; k <= links; k++) {
    const t = k / links;
    const x = cx + 3 + 26 * t;
    const y = cy - R - 4 + Math.sin(t * Math.PI) * 58 + t * 4;
    chain += `<ellipse cx="${n1(x)}" cy="${n1(y)}" rx="1.5" ry="1" transform="rotate(${n1(40 + t * 80)} ${n1(x)} ${n1(y)})" fill="none" stroke="${INK.brass}" stroke-width="0.7"/>`;
  }
  const fob = F(blob([pt(cx + 28, cy - R + 1), pt(cx + 33, cy - R + 2), pt(cx + 33, cy - R + 9), pt(cx + 30.5, cy - R + 12), pt(cx + 28, cy - R + 9)]), INK.oxblood) + outline([pt(cx + 28, cy - R + 1), pt(cx + 33, cy - R + 2), pt(cx + 33, cy - R + 9), pt(cx + 30.5, cy - R + 12), pt(cx + 28, cy - R + 9)], 0.8, LIGHT, 0, r);
  return `${shadow(58, 24)}${stand}${chain}${bow}${caseArt}${face}${ticks}${hands}${fob}${tag(cx - 15, 110, 4, 116, -5, 'Do not\nwind', r)}`;
}

/* ───────────── the key ───────────── */

/** A great iron key on a cushion of oxblood velvet, a keyhole of its own cut in its bow. */
function key(r: Rand): string {
  // The cushion: a fat pad with its corners tasselled.
  const pad = [pt(14, FLOOR - 2), pt(18, FLOOR - 15), pt(60, FLOOR - 19), pt(102, FLOOR - 15), pt(106, FLOOR - 2), pt(60, FLOOR + 1)];
  let cushion = F(blob(pad), INK.oxblood) + outline(pad, 1.4, LIGHT, 0.05, r)
    + F(pen([pt(22, FLOOR - 13), pt(60, FLOOR - 16.5), pt(96, FLOOR - 13)], 1.4, { profile: SWELL, r }), INK.bone, ' opacity="0.25"');
  for (let k = 0; k < 9; k++) cushion += F(pen([pt(70 + k * 3.4, FLOOR - 12), pt(68 + k * 3.6, FLOOR - 1)], 0.6, { profile: SWELL, r }), INK.lacquer, ' opacity="0.45"');
  cushion += [[16, FLOOR - 4], [104, FLOOR - 4]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.2" fill="${INK.brass}" stroke="${INK.lacquer}" stroke-width="0.6"/>`).join('');
  // The key lies along it, a little turned: bow at the left, the bit at the right.
  const y = FLOOR - 24;
  const shaft = F(pen([pt(40, y), pt(96, y - 6)], 4.6, { profile: EVEN, straight: true, min: 0.8, r }), INK.ash)
    + F(pen([pt(41, y - 1.6), pt(95, y - 7.4)], 1, { profile: EVEN, straight: true, r }), INK.bone, ' opacity="0.45"')
    + S(`M40 ${y + 2.3}L96 ${y - 3.7}`, INK.lacquer, 0.9);
  const bit = [pt(84, y - 5), pt(84.5, y + 6.5), pt(88, y + 6.5), pt(88, y + 3), pt(91, y + 3), pt(91.4, y + 6.2), pt(95, y + 5.8), pt(95, y - 6.5)];
  const bitArt = F(`${P(bit)}Z`, INK.ash) + outline(bit, 1.1, LIGHT, 0.05, r);
  const bowRing = circlePts(29, y + 1.5, 13.5, 0, 360, 30);
  const bowArt = F(blob(bowRing), INK.ash) + outline(bowRing, 1.5, LIGHT, 0.06, r)
    + `<circle cx="29" cy="${y + 1.5}" r="8" fill="${INK.oxblood}" stroke="${INK.lacquer}" stroke-width="1"/>`
    // Its own keyhole, cut through the middle of the bow.
    + F(`M29 ${y - 3.2}a2.4 2.4 0 1 1 -0.01 0Z`, INK.lacquer) + F(`M27.9 ${y - 1}L30.1 ${y - 1}L31 ${y + 6}L27 ${y + 6}Z`, INK.lacquer)
    + F(pen(circlePts(29, y + 1.5, 11.6, 160, 250, 10), 1.4, { profile: SWELL, r }), INK.bone, ' opacity="0.5"');
  const collar = S(`M42 ${y - 4.5}L42.8 ${y + 4.6}M45 ${y - 4.8}L45.8 ${y + 4.3}`, INK.lacquer, 1.2);
  const keyArt = `<g class="moves" ${pivot(62, y)}>${shaft}${bitArt}${bowArt}${collar}</g>`;
  return `${shadow(60, 46, 3.6)}${cushion}${keyArt}${tag(96, y - 2, 72, 76, 6, 'Spare', r)}`;
}

/* ───────────── the cloud ───────────── */

/** A stoppered jar with a little weather in it: a cloud, and the rain from it pooled in the bottom. */
function cloud(r: Rand): string {
  const cx = 58;
  const jar = [pt(cx - 22, FLOOR - 2), pt(cx - 25, 100), pt(cx - 24, 62), pt(cx - 16, 52), pt(cx - 13, 44), pt(cx + 13, 44), pt(cx + 16, 52), pt(cx + 24, 62), pt(cx + 25, 100), pt(cx + 22, FLOOR - 2)];
  // The puddle: the rain so far, a lapis lens in the bottom.
  const puddle = F(`M${cx - 21} ${FLOOR - 9}Q${cx} ${FLOOR - 13} ${cx + 21} ${FLOOR - 9}L${cx + 20} ${FLOOR - 3}Q${cx} ${FLOOR} ${cx - 20} ${FLOOR - 3}Z`, INK.lapis, ' opacity="0.85"')
    + S(`M${cx - 16} ${FLOOR - 10.2}Q${cx - 4} ${FLOOR - 12.6} ${cx + 8} ${FLOOR - 11.4}`, INK.bone, 0.6, ' opacity="0.5"');
  // The cloud: lobes of bone, shaded underneath in ash.
  const lobes: [number, number, number][] = [[cx - 10, 76, 8], [cx - 1, 71, 10], [cx + 10, 75, 8.5], [cx + 4, 81, 8], [cx - 7, 81, 7.5]];
  let cl = '';
  for (const [x, y, rad] of lobes) cl += F(blob(circlePts(x, y, rad, 0, 360, 14)), INK.bone);
  cl += F(`M${cx - 17} 82Q${cx} 92 ${cx + 18} 81Q${cx + 12} 88 ${cx} 89Q${cx - 12} 89 ${cx - 17} 82Z`, INK.ash, ' opacity="0.8"');
  for (const [x, y, rad] of lobes.slice(0, 3)) cl += S(`M${n1(x - rad * 0.9)} ${n1(y - rad * 0.2)}A${rad} ${rad} 0 0 1 ${n1(x + rad * 0.6)} ${n1(y - rad * 0.8)}`, INK.umber, 0.6, ' opacity="0.7"');
  // The rain, in short strokes, dashed so it can be made to fall.
  let rain = '';
  for (let k = 0; k < 7; k++) {
    const x = cx - 13 + k * 4.3 + (r() - 0.5) * 1.5;
    rain += S(`M${n1(x)} ${90 + (k % 2) * 3}L${n1(x - 2.4)} ${FLOOR - 13}`, INK.lapis, 0.8, ' stroke-dasharray="3.5 4"');
  }
  const weather = `<g class="moves">${`<g class="rain">${rain}</g>`}${`<g class="puff" ${pivot(cx, 80)}>${cl}</g>`}</g>`;
  // The glass, the cork, the string round its neck.
  const glass = F(blob(jar), INK.bone, ' opacity="0.06"') + outline(jar, 1.1, LIGHT, 0.2, r)
    + F(pen([pt(cx - 19, 128), pt(cx - 20.5, 92), pt(cx - 17, 64)], 2.6, { profile: SWELL, r }), INK.bone, ' opacity="0.5"')
    + F(pen([pt(cx + 19, 70), pt(cx + 20, 96)], 1.2, { profile: SWELL, r }), INK.bone, ' opacity="0.3"');
  const cork = [pt(cx - 11, 46), pt(cx - 12, 34), pt(cx + 12, 34), pt(cx + 11, 46)];
  let corkArt = F(`${P(cork)}Z`, INK.vellum) + outline(cork, 1.1, LIGHT, 0.05, r);
  for (let k = 0; k < 9; k++) corkArt += `<circle cx="${n1(cx - 9 + r() * 18)}" cy="${n1(36 + r() * 8)}" r="0.55" fill="${INK.umber}"/>`;
  const string = S(`M${cx - 15} 50Q${cx} 54 ${cx + 15} 50`, INK.oxblood, 1.1) + S(`M${cx + 14} 50L${cx + 19} 58M${cx + 14} 50L${cx + 21} 55`, INK.oxblood, 0.9);
  return `${shadow(58, 26)}${puddle}${weather}${glass}${corkArt}${string}${tag(cx + 18, 54, 74, 92, 7, 'Weather\n(local)', r)}`;
}

/* ───────────── the door ───────────── */

/** A little door in a frame and no wall, a mat before it, standing a crack open on a light from somewhere. */
function door(r: Rand): string {
  const x0 = 34;
  const x1 = 84;
  const top = 34;
  const sill = FLOOR - 5;
  // The frame: posts, lintel and sill.
  const frame = [pt(x0 - 6, sill + 5), pt(x0 - 6, top - 6), pt(x1 + 6, top - 6), pt(x1 + 6, sill + 5), pt(x1, sill + 5), pt(x1, top), pt(x0, top), pt(x0, sill + 5)];
  const frameArt = F(`${P(frame)}Z`, INK.umber) + outline(frame, 1.4, LIGHT, 0.04, r)
    + S(`M${x0 - 4.5} ${top - 4}L${x1 + 4.5} ${top - 4}`, INK.gilt, 0.6, ' opacity="0.4"')
    + S(`M${x1 + 4} ${top - 3}L${x1 + 4} ${sill + 4}`, INK.lacquer, 1.2, ' opacity="0.7"');
  // Whatever is behind it is lit: a narrow wedge of gilt where it stands open.
  const gap = F(`M${x1 - 0.5} ${top + 0.5}L${x1 - 6} ${top + 2}L${x1 - 6} ${sill - 0.5}L${x1 - 0.5} ${sill}Z`, INK.gilt);
  const spill = F(`M${x1 - 6} ${sill}L${x1 + 22} ${FLOOR + 1}L${x1 - 0.5} ${FLOOR + 1}L${x1 - 0.5} ${sill}Z`, INK.gilt, ' opacity="0.28"');
  // The door itself, hinged on the left, swung in a little so its far edge stands off the post.
  const leaf = [pt(x0, top), pt(x1 - 6, top + 2), pt(x1 - 6, sill - 0.5), pt(x0, sill)];
  let panels = '';
  for (const [y0, y1] of [[top + 6, top + 44], [top + 52, sill - 7]]) {
    const p = [pt(x0 + 6, y0), pt(x1 - 12, y0 + 1), pt(x1 - 12, y1), pt(x0 + 6, y1)];
    panels += S(`${P(p)}Z`, INK.lacquer, 1) + S(`M${x0 + 6.6} ${y1 - 0.6}L${x1 - 12.6} ${y1 - 0.6}L${x1 - 12.6} ${y0 + 1.8}`, INK.vellum, 0.5, ' opacity="0.35"');
  }
  let grain = '';
  for (let k = 0; k < 5; k++) grain += F(pen([pt(x0 + 9 + k * 7, top + 9), pt(x0 + 8 + k * 7.2, sill - 10)], 0.4, { profile: SWELL, r }), INK.lacquer, ' opacity="0.35"');
  const knob = `<circle cx="${x1 - 12}" cy="${(top + sill) / 2 + 6}" r="2.5" fill="${INK.brass}" stroke="${INK.lacquer}" stroke-width="0.7"/><circle cx="${x1 - 12.8}" cy="${(top + sill) / 2 + 5.2}" r="0.8" fill="${INK.gilt}"/>`;
  const leafArt = `<g class="moves" ${pivot(x0, (top + sill) / 2)}>${F(`${P(leaf)}Z`, INK.oxblood)}${grain}${panels}${outline(leaf, 1.3, LIGHT, 0.04, r)}${knob}</g>`;
  // The mat, and the step of the sill.
  const mat = F(`M${x0 - 10} ${FLOOR + 0.5}L${x0 - 4} ${sill + 1}L${x1 + 4} ${sill + 1}L${x1 + 10} ${FLOOR + 0.5}Z`, INK.verdigris)
    + S(`M${x0 - 10} ${FLOOR + 0.5}L${x0 - 4} ${sill + 1}L${x1 + 4} ${sill + 1}L${x1 + 10} ${FLOOR + 0.5}Z`, INK.lacquer, 0.9)
    + S(`M${x0 - 6} ${FLOOR - 1.3}L${x1 + 6} ${FLOOR - 1.3}`, INK.bone, 0.5, ' stroke-dasharray="1 1.4" opacity="0.6"');
  return `${shadow(60, 34)}${spill}${frameArt}${gap}${leafArt}${mat}${tag(x0 - 3, 68, 2, 84, -9, 'Not for\nsale', r)}`;
}

const DRAW: Record<OddityId, (r: Rand) => string> = { glove, egg, cage, spoon, watch, key, cloud, door };

/** The glass of the case: nothing but the two or three places it catches the lamps. */
const GLASS = `<svg class="oddities-glass" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
  <path d="M7 0H17L5 100H-5Z" fill="${INK.bone}" opacity="0.045"/><path d="M20 0H22.5L10.5 100H8Z" fill="${INK.bone}" opacity="0.06"/>
  <path d="M71 0H80L68 100H59Z" fill="${INK.bone}" opacity="0.03"/></svg>`;

/** One oddity, on its own card, to stand in the case. */
export function oddityArt(id: OddityId, seed = 0): string {
  const r = rand(seed * 37 + id.length * 101 + id.charCodeAt(0));
  return `<svg class="oddity" data-oddity="${id}" viewBox="0 0 120 150" preserveAspectRatio="xMidYMax meet" aria-hidden="true">${DRAW[id](r)}</svg>`;
}

/**
 * The case: its walnut and glass are the stylesheet's; what is in it is drawn here, in his order, the
 * most peculiar first, so a narrow case shows those.
 */
export function odditiesCase(seed = 0): string {
  return `<div class="oddities" aria-hidden="true"><div class="oddities-case"><div class="oddities-floor">${ODDITIES.map((id) => oddityArt(id, seed)).join('')}</div>${GLASS}</div></div>`;
}

