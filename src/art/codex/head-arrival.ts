import { type CodexArt, CX, INK, PIGMENT, hand } from './frame';
import type { Pt, Rand } from '../rough';
import { TAPER, arcPts, curve, fill, inPoly, lines, n2, pen, poly, pt, solid, toneLines } from '../ink';

/**
 * The opening pages, at the place where the story reaches the reader: the last school's manuscripts
 * have come, with a board, and a stair leads up to a Workshop where a shopkeeper was already expecting
 * them. A packing crate stands opened at the foot of the stair, its lid on the floor with the bar that
 * opened it, the board standing up out of the straw among bundles of papers. Pasted on the crate is a
 * forwarding label written over for twenty-five centuries, every address struck out but the last, and
 * stencilled across it THIS WAY UP, the arrow pointing at the stair. At the top of the stair his lamp
 * is lit and the door stands open; on the bottom step a cup of tea is waiting, with a card propped
 * against the riser asking one question.
 */

const P = CX.print;
/** The floor, the crate, and the stair's foot, rise, run and landing. */
const FLOOR = 108;
const STEPS = 7;
const RISE = 9.2;
const RUN = 12.4;
const FOOT = pt(372, FLOOR);
const LANDING = FLOOR - STEPS * RISE;
const TOPX = FOOT.x + STEPS * RUN;
const POST = TOPX + 1.6;
/** The newel post's height above the landing, and where the lamp on it puts its flame. */
const NEWEL = 14;
const FLAME = pt(POST, LANDING - NEWEL - 4 - 9 - 9.8);
/** The crate's front face, and the depth it goes back by. */
const C0 = 206;
const C1 = 326;
const CT = 62;
const D = pt(11, -7);

const seg = (a: Pt, b: Pt) => `M${n2(a.x)} ${n2(a.y)}L${n2(b.x)} ${n2(b.y)}`;
const stepAt = (i: number) => pt(FOOT.x + i * RUN, FOOT.y - i * RISE);
/** How far a place is from the lamp's light: nothing near the flame, everything at the far end of the room. */
const shade = (x: number, y: number) => Math.max(0, Math.min(1, (Math.hypot(x - FLAME.x, y - FLAME.y) - 34) / 230));

function floor(r: Rand): string {
  let out = lines(`M24 ${FLOOR}L560 ${FLOOR}`, 0.9, P);
  // Long boards running across, their ends staggered.
  out += lines(`M40 113.2L188 113.2M204 113.4L420 113.2M436 113.2L560 113.4M12 118.4L120 118.4M136 118.6L352 118.4M368 118.4L560 118.6`, 0.32, P, ' opacity="0.7"');
  // The crate's shadow, thrown along the floor away from the lamp.
  const sh = [pt(C0 + 2, FLOOR), pt(C0 - 44, FLOOR - 1.4), pt(C0 - 36, FLOOR - 6.6), pt(C0 + 2, FLOOR - 6.8)];
  out += lines(fill(inPoly(sh), [C0 - 44, FLOOR - 7, 47, 7.2], -64, 1.5, { r }), 0.32, P);
  return out;
}

/** The stair in elevation, rising to the landing, its mass shaded by the distance from the lamp. */
function stair(r: Rand): string {
  let out = '';
  const profile: Pt[] = [FOOT];
  for (let i = 0; i < STEPS; i++) {
    const s = stepAt(i);
    profile.push(pt(s.x, s.y - RISE), pt(s.x + RUN, s.y - RISE));
  }
  const mass = [...profile, pt(560, LANDING), pt(560, FLOOR)];
  const lit = (x: number, y: number) => Math.max(0, Math.min(1, (Math.hypot(x - FLAME.x, y - FLAME.y) - 26) / 80));
  out += `<g color="${P}">${toneLines([FOOT.x, LANDING, 560 - FOOT.x, FLOOR - LANDING], -38, 1.7, (x, y) => (inPoly(mass)(x, y) ? 0.12 + lit(x, y) * 0.5 : 0), { r, max: 0.62, floor: 0.05 })}</g>`;
  let risers = '';
  let treads = '';
  for (let i = 0; i < STEPS; i++) {
    const s = stepAt(i);
    risers += seg(s, pt(s.x, s.y - RISE));
    treads += seg(pt(s.x - 1.2, s.y - RISE), pt(s.x + RUN, s.y - RISE));
  }
  out += lines(risers, 0.9, P) + lines(treads, 1.2, P);
  out += lines(seg(pt(TOPX - 1.2, LANDING), pt(560, LANDING)), 1.5, P) + lines(seg(pt(TOPX, LANDING + 2.4), pt(560, LANDING + 2.4)), 0.4, P);
  // The banister: a rail rising with the stair, a baluster on each tread, the newel post at the top.
  const h = NEWEL;
  const rail0 = pt(FOOT.x + RUN * 0.5, FOOT.y - RISE - h);
  const rail1 = pt(POST, LANDING - h - 2);
  out += lines(seg(rail0, rail1), 1.5, P) + lines(seg(pt(rail0.x, rail0.y - 0.7), pt(rail1.x, rail1.y - 0.7)), 0.35, INK.bone, ' opacity="0.7"');
  let balusters = '';
  for (let i = 0; i < STEPS; i++) {
    const x = stepAt(i).x + RUN * 0.5;
    const t = (x - rail0.x) / (rail1.x - rail0.x);
    balusters += seg(pt(x, stepAt(i).y - RISE), pt(x, rail0.y + (rail1.y - rail0.y) * t));
  }
  out += lines(balusters, 0.7, P);
  // The newel at the foot, turned, with its ball.
  out += solid(poly([pt(FOOT.x + 4, FOOT.y - RISE), pt(FOOT.x + 4, rail0.y - 1), pt(FOOT.x + 3.2, rail0.y - 2.6), pt(FOOT.x + 8.8, rail0.y - 2.6), pt(FOOT.x + 8, rail0.y - 1), pt(FOOT.x + 8, FOOT.y - RISE)], true), P);
  out += `<circle cx="${FOOT.x + 6}" cy="${n2(rail0.y - 5)}" r="2.6" fill="${P}"/>`;
  const capY = LANDING - h - 4;
  out += solid(poly([pt(POST - 2.2, LANDING), pt(POST - 2.2, capY + 3), pt(POST - 3.2, capY + 1.6), pt(POST - 3.2, capY), pt(POST + 3.2, capY), pt(POST + 3.2, capY + 1.6), pt(POST + 2.2, capY + 3), pt(POST + 2.2, LANDING)], true), P);
  out += lines(seg(pt(POST - 1.2, capY + 3.4), pt(POST - 1.2, LANDING - 0.6)), 0.5, INK.gilt, ' opacity="0.8"');
  return out;
}

/** His lamp on the post, turned up, and its light; the door at the top standing open, the room beyond lit. */
function lamp(r: Rand): string {
  let out = '';
  // The door first, behind the light.
  const x0 = 506;
  const x1 = 534;
  out += `<rect x="${x0 + 2}" y="0" width="${x1 - x0 - 4}" height="${LANDING}" fill="${PIGMENT.gilt}" opacity="0.55"/>`;
  out += `<g color="${P}">${toneLines([x0 + 10, 0, x1 - 2 - (x0 + 10), LANDING], 90, 1.05, () => 0.7, { r, max: 0.8 })}</g>`;
  out += lines(poly([pt(x0 + 10, 0), pt(x0 + 10, LANDING), pt(x1 - 2, LANDING)]), 0.6, P);
  out += `<circle cx="${x0 + 12.4}" cy="22" r="0.9" fill="${INK.brass}"/>`;
  out += lines(poly([pt(x0, LANDING), pt(x0, 0)]) + poly([pt(x1, 0), pt(x1, LANDING)]), 1.8, P);
  out += `<path d="M${x0 + 2} ${LANDING}L${x0 + 10} ${LANDING}L${x0 - 8} ${n2(LANDING + 2.4)}L${x0 - 22} ${n2(LANDING + 2.4)}Z" fill="${PIGMENT.gilt}" opacity="0.5"/>`;
  // The light: gold laid round the flame and rays ruled out from it, stopped short of the door.
  let rays = '';
  const count = 28;
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    const r0 = 10 + (i % 2) * 2.5;
    const reach = (i % 2 ? 22 : 36) + r() * 6;
    const r1 = Math.cos(a) > 0.05 ? Math.min(reach, (x0 - 4 - FLAME.x) / Math.cos(a)) : reach;
    rays += seg(pt(FLAME.x + Math.cos(a) * r0, FLAME.y + 6 + Math.sin(a) * r0), pt(FLAME.x + Math.cos(a) * r1, FLAME.y + 6 + Math.sin(a) * r1));
  }
  out += `<circle class="cx-glow" cx="${n2(FLAME.x)}" cy="${n2(FLAME.y + 6)}" r="13" fill="${PIGMENT.gilt}" opacity="0.4"/>` + lines(rays, 0.34, INK.brass);
  // The lamp: a foot, a round brass font, a tall chimney, the flame inside it.
  const base = LANDING - NEWEL - 4;
  out += solid(poly(arcPts(POST, base - 0.4, 3.6, 1, 180, 360, 6), true) + `M${n2(POST - 1.4)} ${n2(base - 0.6)}L${n2(POST - 1)} ${n2(base - 3)}L${n2(POST + 1)} ${n2(base - 3)}L${n2(POST + 1.4)} ${n2(base - 0.6)}Z`, P);
  out += `<path d="${poly(arcPts(POST, base - 6, 4.4, 3.2, 0, 360, 12), true)}" fill="${PIGMENT.gilt}" stroke="${P}" stroke-width="0.6"/>`;
  const c0 = base - 9;
  const glass = [pt(POST - 2.2, c0), pt(POST - 3.2, c0 - 4), pt(POST - 1.6, c0 - 8), pt(POST - 1.5, c0 - 15), pt(POST + 1.5, c0 - 15), pt(POST + 1.6, c0 - 8), pt(POST + 3.2, c0 - 4), pt(POST + 2.2, c0)];
  const fl = [pt(POST - 1, c0 - 0.6), pt(POST - 2, c0 - 4), pt(POST, FLAME.y), pt(POST + 2, c0 - 4), pt(POST + 1, c0 - 0.6)];
  out += `<g class="cx-flame"><path d="${curve(fl)}Z" fill="${PIGMENT.gilt}" stroke="${PIGMENT.vermilion}" stroke-width="0.5"/>${solid(curve([pt(POST - 0.5, c0 - 0.8), pt(POST, c0 - 5), pt(POST + 0.5, c0 - 0.8)]) + 'Z', INK.bone)}</g>`;
  out += lines(curve(glass), 0.5, P) + lines(seg(pt(POST - 1, c0 - 13.6), pt(POST - 1.1, c0 - 9)), 0.4, INK.bone);
  out += lines(seg(pt(POST - 2.6, c0 + 0.2), pt(POST + 2.6, c0 + 0.2)), 1, P);
  return out;
}

/** On the bottom step, the tea he brought down, and a card leaning on the riser below it. */
function tea(r: Rand): string {
  let out = '';
  const x = 378.4;
  const y = FOOT.y - RISE;
  out += lines(curve(arcPts(x, y - 0.6, 4.6, 1, 0, 180, 6)), 0.7, P);
  const cup = [pt(x - 2.9, y - 5.8), pt(x - 2.5, y - 2.3), pt(x - 1.2, y - 1.2), pt(x + 1.2, y - 1.2), pt(x + 2.5, y - 2.3), pt(x + 2.9, y - 5.8)];
  out += `<path d="${poly(cup, true)}" fill="${INK.bone}" stroke="${P}" stroke-width="0.6"/>`;
  out += lines(curve(arcPts(x + 3.5, y - 4.1, 1.3, 1.4, -90, 90, 5)), 0.55, P) + lines(seg(pt(x - 2.5, y - 4.4), pt(x + 2.5, y - 4.4)), 0.5, INK.oxblood, ' opacity="0.8"');
  out += solid(pen([pt(x - 0.6, y - 6.8), pt(x + 0.7, y - 9.4), pt(x - 0.6, y - 12.2), pt(x + 0.6, y - 15)], 0.6, { profile: TAPER, min: 0.1, r }), INK.bone, ' opacity="0.9"');
  // The card, folded to stand, with his one question on it.
  const card = [pt(380.6, FLOOR), pt(381.6, 99.6), pt(395.4, 100.2), pt(395, FLOOR)];
  out += `<path d="${poly(card, true)}" fill="${CX.slipPaper}" stroke="${P}" stroke-width="0.45"/>`;
  out += hand('Milk?', 388.2, 106.2, r, { size: 6.4, color: INK.verdigris, rotate: 2 });
  return out;
}

/** What came in the crate, standing up out of the straw: the board, a book, bundles of papers, a roll. */
function contents(r: Rand): string {
  let out = '';
  // The board, standing, a little turned: walnut, its three squares cut in brass.
  const c = pt(262, 46);
  const turn = (7 * Math.PI) / 180;
  const at = (x: number, y: number) => pt(c.x + x * Math.cos(turn) - y * Math.sin(turn), c.y + x * Math.sin(turn) + y * Math.cos(turn));
  const H = 24;
  const face = [at(-H, -H), at(H, -H), at(H, H), at(-H, H)];
  const edge = [at(H, -H), at(H + 2.2, -H + 1.4), at(H + 2.2, H + 1.4), at(H, H)];
  out += `<path d="${poly(edge, true)}" fill="${PIGMENT.copper}" fill-opacity="0.75" stroke="${P}" stroke-width="0.6"/>`;
  out += `<path d="${poly(face, true)}" fill="${PIGMENT.copper}" fill-opacity="0.55" stroke="${P}" stroke-width="0.8"/>`;
  let squares = '';
  for (const k of [19, 12.6, 6.2]) squares += poly([at(-k, -k), at(k, -k), at(k, k), at(-k, k)], true);
  squares += seg(at(0, -19), at(0, -6.2)) + seg(at(-19, 0), at(-6.2, 0)) + seg(at(19, 0), at(6.2, 0));
  out += lines(squares, 0.7, INK.brass);
  let pts = '';
  for (const k of [19, 12.6, 6.2]) for (const [u, v] of [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0]]) {
    const p = at(u * k, v * k);
    pts += `M${n2(p.x)} ${n2(p.y)}l0.01 0`;
  }
  out += `<path d="${pts}" fill="none" stroke="${P}" stroke-width="1.5" stroke-linecap="round"/>`;
  // Two stones left in their points, as they were when it was packed.
  const s1 = at(-12.6, -12.6);
  const s2 = at(19, 0);
  out += `<circle cx="${n2(s1.x)}" cy="${n2(s1.y)}" r="2.2" fill="${PIGMENT.lapis}" stroke="${P}" stroke-width="0.5"/><circle cx="${n2(s2.x)}" cy="${n2(s2.y)}" r="2.2" fill="${PIGMENT.vermilion}" stroke="${P}" stroke-width="0.5"/>`;
  out += lines(seg(at(-H + 1.6, -H + 2), at(-H + 1.6, H - 6)), 0.6, INK.bone, ' opacity="0.6"');
  // A book standing at the left, and at the right the bundles of papers, tied up, and a roll.
  out += `<path d="M219 62L220 41.6L233.4 40.8L233 62Z" fill="${PIGMENT.oxblood}" fill-opacity="0.55" stroke="${P}" stroke-width="0.6"/>`;
  out += lines(`M220.2 45.4L233.2 44.8M220 57.4L233 57.2`, 0.8, INK.gilt);
  const bundle = (x: number, y: number, w: number, h: number, tilt: number) => {
    const q = [pt(x, y), pt(x + w, y + tilt), pt(x + w, y + h + tilt), pt(x, y + h)];
    let s = `<path d="${poly(q, true)}" fill="${CX.slipPaperWarm}" stroke="${P}" stroke-width="0.55"/>`;
    let leaves = '';
    for (let k = 1; k < 4; k++) leaves += seg(pt(x + 0.6, y + (h * k) / 4), pt(x + w - 0.6, y + (h * k) / 4 + tilt));
    s += lines(leaves, 0.3, P, ' opacity="0.6"');
    s += lines(seg(pt(x + w * 0.5, y + tilt * 0.5 - 0.4), pt(x + w * 0.5, y + h + tilt * 0.5)) + seg(pt(x, y + h * 0.5), pt(x + w, y + h * 0.5 + tilt)), 0.6, INK.oxblood);
    return s;
  };
  out += bundle(291, 47, 15, 15, -1.2) + bundle(304.6, 40.4, 13, 12, 1.4);
  out += `<path d="M309 62L321.4 36.4L325.6 38.6L313.6 62Z" fill="${CX.slipPaper}" stroke="${P}" stroke-width="0.55"/>`;
  out += `<ellipse cx="323.5" cy="37.5" rx="2.4" ry="1.2" transform="rotate(28 323.5 37.5)" fill="${CX.slipPaperWarm}" stroke="${P}" stroke-width="0.5"/>`;
  out += lines(`M313.4 52.4L317.6 54.4`, 0.9, INK.lapis);
  return out;
}

/** The crate, opened: planks and battens, nailed; its straw; the label; the stencil. */
function crate(r: Rand): string {
  let out = '';
  const front = [pt(C0, CT), pt(C1, CT), pt(C1, FLOOR), pt(C0, FLOOR)];
  const side = [pt(C1, CT), pt(C1 + D.x, CT + D.y), pt(C1 + D.x, FLOOR + D.y), pt(C1, FLOOR)];
  const back = [pt(C0, CT), pt(C0 + D.x, CT + D.y), pt(C1 + D.x, CT + D.y), pt(C1, CT)];
  // The inside of the far wall, seen over the front, in shade.
  out += `<path d="${poly(back, true)}" fill="${P}" fill-opacity="0.45" stroke="${P}" stroke-width="0.6"/>`;
  out += contents(r);
  // Straw standing up out of the opening.
  let straw = '';
  for (let i = 0; i < 26; i++) {
    const x = C0 + 4 + i * 4.5 + r() * 2;
    const len = 2.4 + r() * 4;
    const lean = (r() - 0.5) * 4;
    straw += `M${n2(x)} ${CT + 0.6}q${n2(lean * 0.3)} ${n2(-len * 0.6)} ${n2(lean)} ${n2(-len)}`;
  }
  out += lines(straw, 0.6, PIGMENT.ochre);
  // The front and the side: pine, planked, the front a little shaded the further it is from the lamp.
  out += solid(poly(front, true) + poly(side, true), INK.bone) + `<path d="${poly(front, true)}${poly(side, true)}" fill="${PIGMENT.ochre}" fill-opacity="0.38"/>`;
  out += `<g color="${P}">${toneLines([C0, CT, C1 - C0, FLOOR - CT], -72, 1.6, (x, y) => (inPoly(front)(x, y) ? shade(x, y) * 0.55 : 0), { r, max: 0.5, floor: 0.08 })}</g>`;
  let seams = '';
  for (const y of [CT + 15.3, CT + 30.6]) seams += seg(pt(C0, y), pt(C1, y)) + seg(pt(C1, y), pt(C1 + D.x, y + D.y));
  out += lines(seams, 0.5, P);
  let grain = '';
  for (const [i, y] of [CT + 6, CT + 11, CT + 22.4, CT + 37.4, CT + 42].entries()) grain += curve([pt(C0 + 10, y), pt(C0 + 50, y + (i % 2 ? 0.6 : -0.5)), pt(C1 - 30, y + 0.3), pt(C1 - 10, y)]);
  out += lines(grain, 0.28, P, ' opacity="0.55"');
  // The battens at the ends, and their nails.
  out += `<path d="M${C0} ${CT}h8.4v${FLOOR - CT}h-8.4ZM${C1 - 8.4} ${CT}h8.4v${FLOOR - CT}h-8.4Z" fill="${PIGMENT.ochre}" fill-opacity="0.3" stroke="${P}" stroke-width="0.6"/>`;
  let nails = '';
  for (const x of [C0 + 4.2, C1 - 4.2]) for (const y of [CT + 3.4, CT + 22.6, FLOOR - 3.4]) nails += `M${n2(x)} ${n2(y)}l0.01 0`;
  out += `<path d="${nails}" fill="none" stroke="${P}" stroke-width="1.3" stroke-linecap="round"/>`;
  out += lines(poly(front, true) + poly(side, true), 0.8, P) + lines(seg(pt(C0, CT), pt(C1, CT)), 1.1, P);
  // Pasted on the front, the forwarding label: every address struck out in a different ink but the last.
  const lx = 219;
  const ly = 66.4;
  out += `<g transform="rotate(-2.4 ${lx + 21} ${ly + 19})"><path d="M${lx} ${ly}h42v38.6h-42Z" fill="${CX.slipPaperWarm}" stroke="${P}" stroke-width="0.5"/>`;
  out += lines(`M${lx + 2} ${ly + 2.2}h38`, 0.3, INK.oxblood);
  const places: [string, string][] = [['Memphis', INK.umber], ['Baghdad', INK.lapis], ['Florence', INK.oxblood], ['Mortlake', P], ['Adyar', INK.umber], ['Fontainebleau', INK.lapis]];
  let struck = '';
  places.forEach(([name, ink], i) => {
    const y = ly + 7.6 + i * 4.7;
    out += hand(name, lx + 3.4, y, r, { size: 4.4, color: ink, anchor: 'start' });
    struck += `M${n2(lx + 2.6)} ${n2(y - 1.3)}L${n2(lx + 5.6 + name.length * 2.05)} ${n2(y - 1.7 + r() * 0.8)}`;
  });
  out += lines(struck, 0.45, P);
  out += hand('Yours.', lx + 21, ly + 36.6, r, { size: 6.6, color: INK.verdigris });
  out += '</g>';
  // Stenciled across the planks, and the arrow at the end of it pointing at the stair.
  out += `<text x="${C1 - 37}" y="${CT + 26.6}" text-anchor="middle" font-family="IM Fell English SC, serif" font-size="6.6" letter-spacing="0.7" fill="${P}" opacity="0.72">THIS WAY UP</text>`;
  out += `<path d="M${C1 - 52} ${CT + 33.6}L${C1 - 20} ${CT + 33.6}L${C1 - 20} ${CT + 31.4}L${C1 - 14.6} ${CT + 34.6}L${C1 - 20} ${CT + 37.8}L${C1 - 20} ${CT + 35.6}L${C1 - 52} ${CT + 35.6}Z" fill="${P}" opacity="0.72"/>`;
  // Straw spilled at its foot.
  let spill = '';
  for (let i = 0; i < 22; i++) {
    const x = (i < 12 ? C0 - 18 : C1 - 6) + (i % 12) * 2.6 + r() * 2;
    const y = FLOOR - 0.6 + r() * 2.6;
    const a = (r() - 0.5) * 1.6;
    spill += `M${n2(x)} ${n2(y)}l${n2(Math.cos(a) * 4)} ${n2(Math.sin(a) * 2 - 0.8)}`;
  }
  out += lines(spill, 0.55, PIGMENT.ochre) + lines(spill.replace(/M([\d.]+) ([\d.]+)/g, (_m, x, y) => `M${n2(+x + 0.8)} ${n2(+y + 0.5)}`), 0.3, P, ' opacity="0.6"');
  return out;
}

/** The crate's lid on the floor, its nails standing up out of it, and the bar that opened it lying across. */
function lid(r: Rand): string {
  let out = '';
  const q = [pt(120, 116.4), pt(198, 116.4), pt(204, 110.2), pt(127, 110.2)];
  out += `<path d="${poly(q, true)}" fill="${PIGMENT.ochre}" fill-opacity="0.38" stroke="${P}" stroke-width="0.7"/>`;
  out += lines(seg(pt(123.6, 113.3), pt(201, 113.3)), 0.45, P) + lines(`M132 116.4L137.8 110.2M186 116.4L191.8 110.2`, 0.5, P);
  let nails = '';
  for (const [x, y, lean] of [[134.6, 112, 0.6], [134, 115, -0.4], [188.4, 112, 1.6], [188, 115, 0.2]] as const) nails += `M${x} ${y}l${lean} -3.4`;
  out += lines(nails, 0.55, P);
  // The bar: iron, a claw at one end and a chisel at the other.
  out += lines(`M142 118.6L196 112.8`, 1.6, P) + lines(`M142.6 117.8L195.4 112.2`, 0.4, INK.bone, ' opacity="0.6"');
  out += lines(`M142 118.6C138 119 136.4 116.4 138.2 114.4`, 1.5, P);
  out += lines(fill((x, y) => y > 116.6 && y < 119.6 && x > 100 && x < 132, [100, 116.6, 32, 3], -64, 1.8, { r }), 0.3, P);
  return out;
}

/** Already out of the crate: a stack of books on the floor, the top one open, and somebody's spectacles left on it. */
function books(r: Rand): string {
  let out = '';
  const sh = [pt(64, FLOOR), pt(30, FLOOR - 1.2), pt(36, FLOOR - 5.4), pt(64, FLOOR - 5.6)];
  out += lines(fill(inPoly(sh), [30, FLOOR - 6, 35, 6.2], -64, 1.5, { r }), 0.32, P);
  // Spine, fore-edge, spine: three bindings of three ages.
  const stack: [number, number, number, number, string, boolean][] = [
    [62, 108, 46, 8.2, PIGMENT.oxblood, true],
    [66.4, 99.8, 38.6, 6.6, PIGMENT.lapis, false],
    [64, 93.2, 36.4, 5.4, PIGMENT.verdigris, true],
  ];
  for (const [x, y, w, h, ink, spine] of stack) {
    out += `<path d="M${x} ${y}h${w}v${-h}h${-w}Z" fill="${spine ? ink : CX.slipPaperWarm}" fill-opacity="${spine ? 0.6 : 1}" stroke="${P}" stroke-width="0.6"/>`;
    if (spine) out += lines(`M${n2(x + 5)} ${y}v${-h}M${n2(x + w - 5)} ${y}v${-h}`, 0.9, INK.gilt) + lines(`M${n2(x + w * 0.3)} ${n2(y - h / 2)}h${n2(w * 0.4)}`, 0.6, INK.gilt);
    else {
      out += `<path d="M${x} ${y}h${w}v-1.3h${-w}ZM${x} ${n2(y - h + 1.3)}h${w}v-1.3h${-w}Z" fill="${ink}" fill-opacity="0.65"/>`;
      out += lines(`M${x + 1} ${n2(y - 2.6)}h${n2(w - 2)}M${x + 1} ${n2(y - 3.6)}h${n2(w - 2)}M${x + 1} ${n2(y - 4.6)}h${n2(w - 2)}`, 0.25, P, ' opacity="0.7"');
    }
  }
  // The book open on top, and the spectacles on it.
  const top = 87.8;
  out += `<path d="M62 ${top}C68 ${top - 3.4} 76 ${top - 3.6} 82 ${top - 1.4}C88 ${top - 3.6} 96 ${top - 3.4} 102 ${top}L102 ${top + 1}C96 ${top - 2.2} 88 ${top - 2.2} 82 ${top}C76 ${top - 2.2} 68 ${top - 2.2} 62 ${top + 1}Z" fill="${CX.slipPaper}" stroke="${P}" stroke-width="0.6"/>`;
  out += lines(`M66 ${top - 1.6}L76 ${top - 2.8}M66 ${top - 0.4}L74 ${top - 1.4}M87.6 ${top - 2.9}L98 ${top - 1.8}M88 ${top - 1.7}L96.4 ${top - 0.6}`, 0.3, P, ' opacity="0.7"');
  out += `<path d="M72.4 ${top - 3.8}a2.6 1.3 0 1 0 5.2 0a2.6 1.3 0 1 0-5.2 0ZM80.6 ${top - 3.6}a2.6 1.3 0 1 0 5.2 0a2.6 1.3 0 1 0-5.2 0Z" fill="${INK.bone}" fill-opacity="0.5" stroke="${P}" stroke-width="0.5"/>`;
  out += lines(`M77.6 ${top - 3.9}q1.5 -1 3 0.2M72.4 ${top - 3.8}l-3.4 -1.6M85.8 ${top - 3.6}l3.2 -1.9`, 0.45, P);
  return out;
}

export const art: CodexArt = {
  kind: 'head',
  manner: 'spirit',
  label: 'The last school\'s crate opened at the foot of the stair, the board in the straw, a lamp lit at the top and tea on the bottom step',
  draw: (r) => floor(r) + stair(r) + lamp(r) + books(r) + crate(r) + lid(r) + tea(r),
};
