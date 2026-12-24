import { type CodexArt, CX, INK, PIGMENT, hand } from './frame';
import type { Pt, Rand } from '../rough';
import { EVEN, SWELL, TAPER, arcPts, between, curve, lines, n2, pen, poly, pt, rungs, solid, spline, wash } from '../ink';

/**
 * The record of an Attempt that fell quiet, its left-hand picture: the little brass bell that hangs
 * by the board, on its spring from an iron bracket, with its clapper bound up in red string so that
 * it cannot ring. A paper tag hangs off the string's loose end. Somebody wrote on it.
 */

const P = CX.print;
/** The bell's axis, and where its lip is. */
const X = 80;
const LIP = 79;

/** The bell's right side, crown to lip: the left is its mirror. */
const PROFILE: Pt[] = [pt(5.5, 32), pt(12.5, 33.6), pt(17, 38.5), pt(18.6, 47), pt(19.2, 57), pt(21, 65.5), pt(24.6, 72.5), pt(30, LIP)];
const right = PROFILE.map((p) => pt(X + p.x, p.y));
const left = PROFILE.map((p) => pt(X - p.x, p.y));

/** A strip of the bell's surface at height y, across its front: for the bands cast round it. */
function band(y: number, sag: number): Pt[] {
  const half = widthAt(y);
  return arcPts(X, y, half, sag, 180, 0, 14).map((p) => pt(p.x, y + (y - p.y)));
}

/** Half the bell's width at a height, read off its profile. */
function widthAt(y: number): number {
  const s = spline(PROFILE, 6);
  for (let i = 1; i < s.length; i++) {
    if (s[i].y >= y) {
      const a = s[i - 1];
      const b = s[i];
      return a.x + ((b.x - a.x) * (y - a.y)) / (b.y - a.y || 1);
    }
  }
  return PROFILE[PROFILE.length - 1].x;
}

function bracket(r: Rand): string {
  let out = '';
  // The wall plate, two screws in it, and the bar out from it with a curl at its end.
  const plate = [pt(3, 7), pt(10, 6.4), pt(10.4, 41), pt(3.2, 41.6)];
  out += solid(poly(plate, true), P);
  out += lines(`M4.4 9.2L4.6 39.6`, 0.35, INK.bone, ' opacity="0.7"');
  for (const y of [12, 36]) out += `<circle cx="6.8" cy="${y}" r="1.5" fill="${INK.bone}" opacity="0.55"/>` + lines(`M5.8 ${y - 0.7}L7.8 ${y + 0.7}`, 0.4, P);
  out += solid(pen([pt(10, 16.6), pt(40, 16.2), pt(70, 16.6), pt(92, 16.2)], 3.4, { profile: EVEN, min: 0.85, steps: 3, r }), P);
  out += solid(pen([pt(92, 16.2), pt(97, 15.4), pt(99, 12.2), pt(96.6, 9.4), pt(93.6, 10.8), pt(94.6, 13)], 2.2, { profile: TAPER, min: 0.35, r }), P);
  out += lines('M11 15.4L91 15', 0.4, INK.bone, ' opacity="0.65"');
  // The brace under it, a C-scroll out of the plate that meets the bar and curls back on itself.
  const brace = [pt(10, 36), pt(20, 34), pt(31, 27.5), pt(40, 19.6), pt(45, 17.8)];
  out += solid(pen(brace, 2.2, { profile: EVEN, min: 0.55, r }), P);
  out += solid(pen([pt(10.4, 36.4), pt(17, 39.6), pt(22.4, 37.6), pt(22, 33.4), pt(18.4, 32.4), pt(16.4, 34.8)], 1.7, { profile: TAPER, min: 0.3, r }), P);
  out += solid(pen([pt(29, 29.4), pt(25.5, 25.4), pt(27, 21.6), pt(30.6, 21.4), pt(31.4, 24.4)], 1.3, { profile: TAPER, min: 0.3, r }), P);
  return out;
}

/** The spring the bell hangs on, coil by coil, from the bar to the bell's crown. */
function spring(r: Rand): string {
  let back = '';
  let front = '';
  const top = 18.4;
  const bottom = 28.4;
  const turns = 7;
  for (let i = 0; i < turns; i++) {
    const y = top + ((bottom - top) * (i + 0.5)) / turns;
    back += curve(arcPts(X, y - 0.5, 3.4, 1.1, 180, 360, 4));
    front += curve(arcPts(X, y + 0.2, 3.4, 1.1, 0, 180, 4));
  }
  return lines(back, 0.35, P, ' opacity="0.6"') + lines(front, 0.7, P) + lines(`M${X} 28.6L${X} 31`, 1.2, P) + solid(pen(arcPts(X, 30.4, 3.1, 2.1, 180, 360, 4), 1.1, { profile: EVEN, min: 0.6, r }), P);
}

function bell(r: Rand): string {
  let out = '';
  const crown = arcPts(X, 32.4, 5.5, 2.4, 180, 360, 8);
  const body = [...left.slice().reverse(), ...crown, ...right];
  const front = arcPts(X, LIP, 30, 5, 0, 180, 18);
  const shape = `${poly(spline(body, 3))}L${front.map((p) => `${n2(p.x)} ${n2(p.y)}`).join('L')}Z`;
  out += wash(shape, PIGMENT.ochre, 0.38, r, 0.6);
  // Its mouth: the inside is dark, seen from a little below, with the lip catching the light.
  const mouth = arcPts(X, LIP, 27.6, 3.9, 0, 360, 24);
  out += solid(poly(mouth, true), P);
  out += lines(curve(arcPts(X, LIP + 0.3, 24, 2.6, 200, 340, 10)), 0.35, INK.brass, ' opacity="0.8"');
  // Shading like turned brass: a dark streak at the near edge, bare where the light lands, deepening round to the right, a little light again at the rim.
  // The lines start below the crown, so they never gather there into a cage.
  const meridians = between(left, right, 22, {
    r,
    wobble: 0.12,
    span: (u) => (u < 0.11 ? [0.2, 0.94] : u < 0.5 ? [0, 0] : u > 0.94 ? [0.3, 0.9] : [0.14 + (1 - u) * 0.3, 1]),
  });
  out += lines(meridians, 0.34, P);
  const deep = between(left, right, 22, { r, wobble: 0.1, span: (u) => (u > 0.7 && u < 0.92 ? [0.26, 0.98] : [0, 0]) });
  out += lines(deep, 0.46, P);
  // Two bands cast round it, and the crown's collar.
  out += lines(curve(band(43, 1.6)) + curve(band(45.4, 1.7)), 0.45, P);
  out += lines(curve(band(69.5, 2.6)) + curve(band(71.6, 2.8)), 0.45, P);
  out += lines(rungs(band(43, 1.6).slice(9), band(45.4, 1.7).slice(9), 6, 0.2, { r }), 0.3, P);
  // The silhouette: heavier on the shadow side.
  out += solid(pen(left, 0.7, { profile: EVEN, min: 0.5, r }) + pen(right, 1.3, { profile: EVEN, min: 0.55, r }), P);
  out += solid(pen(arcPts(X, 32.4, 5.5, 2.4, 180, 360, 4), 0.8, { profile: EVEN, min: 0.5, r }), P);
  out += solid(pen(arcPts(X, LIP, 30, 5, 0, 180, 8), 1.25, { profile: SWELL, min: 0.45, r }), P);
  return out;
}

/** The clapper: its rod down out of the dark, and the ball. */
function clapper(r: Rand): string {
  let out = '';
  out += solid(pen([pt(X, LIP - 1), pt(X, 93.6)], 1.6, { profile: EVEN, min: 0.85, r }), P);
  out += `<circle cx="${X}" cy="97.4" r="4.4" fill="${P}"/>`;
  out += `<circle cx="${X - 1.5}" cy="95.9" r="1.2" fill="${INK.bone}" opacity="0.75"/>`;
  out += lines(curve(arcPts(X, 97.4, 3.3, 3.3, 30, 120, 6)), 0.35, INK.bone, ' opacity="0.45"');
  return out;
}

/** The string: three turns round the rod, one end up to the bracket and knotted there, the other hanging with its tag. */
function string(r: Rand): string {
  const red = INK.oxblood;
  let out = '';
  let turns = '';
  for (let i = 0; i < 3; i++) {
    const y = 86.6 + i * 1.9;
    turns += `M${n2(X - 1.6)} ${n2(y)}Q${X} ${n2(y + 1.9)} ${n2(X + 1.6)} ${n2(y + 0.9)}`;
  }
  out += lines(turns, 0.75, red);
  // Up past the bell's side to the bar, wound twice round it, and the two ends of the knot.
  out += lines(curve([pt(X - 1.6, 86.8), pt(66, 88.6), pt(52, 86.4), pt(44.6, 77), pt(41.6, 60), pt(40.4, 40), pt(40.2, 20)]), 0.6, red);
  out += lines(`M38.5 14.6Q40.8 13.8 41.8 15.6Q41.6 18.6 38.8 18.8M39 14.2Q37.2 16.4 39.4 19`, 0.6, red);
  out += lines(curve([pt(41, 18.8), pt(43.4, 22.4), pt(43, 26.4)]) + curve([pt(39.4, 18.9), pt(37.2, 23.2), pt(38, 27.2)]), 0.5, red);
  // The loose end, and the tag on it.
  out += lines(curve([pt(X + 1.6, 91.4), pt(84.6, 96), pt(88.8, 101.2), pt(92, 104.6)]), 0.55, red);
  const tag = [pt(91, 104.6), pt(95, 101.6), pt(122, 107), pt(120, 118), pt(91.6, 112.8), pt(89.6, 108.4)];
  out += solid(poly(tag, true), CX.slipPaperWarm, ' opacity="0.95"');
  out += lines(poly(tag, true), 0.55, P);
  out += `<circle cx="93.9" cy="106" r="1.5" fill="none" stroke="${INK.brass}" stroke-width="0.9"/>`;
  out += hand('Hush.', 107.4, 113.4, r, { rotate: 11, anchor: 'middle', size: 9.5 });
  return out;
}

export const art: CodexArt = {
  kind: 'emblem',
  manner: 'philosophy',
  label: 'the bell by the board, its clapper bound with string',
  draw: (r) => bracket(r) + spring(r) + bell(r) + clapper(r) + string(r),
};

/** The same bell once the stair is open: nobody has said who took the string off. */
export const free: CodexArt = {
  ...art,
  label: 'the bell by the board, its clapper free',
  draw: (r) => bracket(r) + spring(r) + bell(r) + clapper(r),
};
