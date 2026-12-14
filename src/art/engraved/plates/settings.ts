import { hash, rand, type Pt, type Rand } from '../../rough';
import { EVEN, arcPts, curve, fill, inEllipse, inPoly, lines, n2, pen, poly, pt, smooth, solid, spline, toneLines, unique } from '../../ink';
import { sub } from '../../motifs';
import { FONT, LEAF, MARK, PIGMENT, PRINT, figLabel, foxing, hatchShadow, manicule, marginNote, ruled, txt } from '../kit';

/**
 * Settings, as plate VII: drawn after the prototype's four plates (concepts/plate-world.ts), in their
 * vocabulary, for a page they never drew. The study's apparatus is catalogued as five numbered figures,
 * each in a ruled panel with its own specimen form beside it: a music box with its lid thrown back, for
 * the music; a hand bell, for the sounds; a metronome with a snail riding its weight, for the tempo; a
 * candle burning under a bell jar, for the stillness; and the keys to the Workshop's rooms, each bow cut
 * for its room and laid beside the room it opens. The two volumes are engraved scales, which the page's
 * pointers ride. A running head and the title above; the edition in the corner, where a book gives its
 * imprint; a printer's fist at the key; a note in the hand at the foot.
 *
 * The same five panels are printed again on a loose leaf laid over plate II, for Settings opened from
 * the pause. The leaf is the picture; the page sets the type, the scales' pointers, the slips and the keys
 * over it, in the plate's units (src/engraved/settings-sheet.css), where `SETTINGS` puts them.
 */

const SW = 480;
const SH = 300;

/** One panel of the form: its figure's number, and where it lies from the form's corner. */
interface Panel { fig: string; x: number; y: number; w: number; h: number }

/** Where the page's parts lie: the form's five panels from its own corner, and the form on each leaf. */
export const SETTINGS = {
  /** The music, the sounds and the tempo down the left; the stillness and the rooms down the right. */
  panels: [
    { fig: 'I', x: 0, y: 0, w: 206, h: 40 },
    { fig: 'II', x: 0, y: 48, w: 206, h: 60 },
    { fig: 'III', x: 0, y: 116, w: 206, h: 54 },
    { fig: 'IV', x: 214, y: 0, w: 206, h: 38 },
    { fig: 'V', x: 214, y: 46, w: 206, h: 124 },
  ] as readonly Panel[],
  /** The figure's cell at a panel's left, and the form set beside it. */
  cell: 44,
  text: { dx: 49, w: 152 },
  /** A scale's pointer, 5 wide, rides from y 14 down to the scale's rule at 23, below the line of its name. */
  scale: { rule: 23, pointer: 5 },
  /** The rooms: one row a room, each beside its key. */
  rooms: { top: 14, h: 17, gap: 2 },
  /** The leaf of plate VII. */
  plate: { x: 30, y: 84, edition: { x: 236, y: 51, w: 214, h: 27 }, key: { x: 360, y: 259, w: 90, h: 17 } },
  /** The loose leaf laid over plate II from the pause, from its own corner. */
  leaf: { w: 448, h: 248, x: 14, y: 46, key: { x: 354, y: 223, w: 80, h: 16 } },
} as const;

/* ───────────── the five figures ───────────── */

const seg = (a: Pt, b: Pt) => `M${n2(a.x)} ${n2(a.y)}L${n2(b.x)} ${n2(b.y)}`;
/** A point in a four-sided face: u along its first edge, v from that edge toward the far one. */
function quad(q: readonly Pt[], u: number, v: number): Pt {
  const a = pt(q[0].x + (q[1].x - q[0].x) * u, q[0].y + (q[1].y - q[0].y) * u);
  const b = pt(q[3].x + (q[2].x - q[3].x) * u, q[3].y + (q[2].y - q[3].y) * u);
  return pt(a.x + (b.x - a.x) * v, a.y + (b.y - a.y) * v);
}
const outline = (pts: readonly Pt[], w: number, r: Rand, straight = true) => solid(pen([...pts, pts[0], pts[1]], w, { profile: EVEN, straight, min: 0.75, r }), PRINT);

/** The ledge a figure stands on: a rule and a fine one, and the ground's shadow to the right of it. */
function ledge(y: number, w: number, shade: readonly Pt[], r: Rand): string {
  let out = lines(fill(inPoly(shade), [0, y - 12, w, 13], 45, 0.62, { r }), 0.26, PRINT);
  out += lines(`M3 ${n2(y)}H${n2(w - 3)}`, 0.55, PRINT) + lines(`M3 ${n2(y + 1.5)}H${n2(w - 3)}`, 0.25, PRINT);
  return out;
}

/**
 * Fig. I, the music: a music box. Where music came with the copy its lid is thrown back, the pinned
 * cylinder showing and the tune card pasted in the lid; where none came, its lid is shut.
 */
function musicBox(h: number, open: boolean, r: Rand): string {
  const g = h - 5;
  const front = [pt(6, g - 9.5), pt(28, g - 9.5), pt(28, g), pt(6, g)];
  const D = pt(5.4, -3.6);
  const side = [front[1], pt(28 + D.x, g - 9.5 + D.y), pt(28 + D.x, g + D.y), front[2]];
  const hingeL = pt(6 + D.x, g - 9.5 + D.y);
  const hingeR = side[1];
  const mouth = [front[0], front[1], hingeR, hingeL];
  let out = ledge(g, 44, [pt(28, g), pt(28 + D.x, g + D.y), pt(41, g + D.y), pt(39, g)], r);
  if (open) {
    const lid = [hingeL, hingeR, pt(hingeR.x + 6.2, 7.4), pt(hingeL.x + 6.2, 7.4)];
    // The lid: its inner face toned, and the tune card pasted on it, one tune struck out.
    out += `<path d="${poly(lid, true)}" fill="${MARK}"/>`;
    const card = [quad(lid, 0.16, 0.2), quad(lid, 0.84, 0.2), quad(lid, 0.84, 0.86), quad(lid, 0.16, 0.86)];
    const inCard = inPoly(card);
    out += toneLines([hingeL.x, 5, hingeR.x - hingeL.x + 4, hingeL.y - 4], 90, 0.7, (x, y) => (inPoly(lid)(x, y) && !inCard(x, y) ? 0.5 + 0.3 * smooth(hingeL.x, hingeR.x + 3, x) : 0), { r: sub(r) });
    out += lines(poly(card, true), 0.3, PRINT);
    let tune = '';
    [0.62, 0.5, 0.7, 0.44].forEach((w, i) => {
      const v = 0.3 + i * 0.13;
      tune += seg(quad(lid, 0.24, v), quad(lid, 0.24 + w * 0.8, v));
    });
    out += lines(tune, 0.22, PRINT);
    // One tune on the card has been struck out, firmly.
    out += lines(seg(quad(lid, 0.2, 0.69), quad(lid, 0.74, 0.67)), 0.32, PRINT);
    out += outline(lid, 0.6, r);
    // The stay that stops the lid from falling flat.
    out += lines(seg(pt(hingeR.x - 1.5, hingeR.y), pt(hingeR.x + 1.6, 13.5)), 0.3, PRINT);
    // Inside, in its own shade: the cylinder and its pins.
    out += `<path d="${poly(mouth, true)}" fill="${MARK}"/>`;
    out += toneLines([6, hingeL.y, 28, front[0].y - hingeL.y], 0, 0.55, (x, y) => (inPoly(mouth)(x, y) ? 0.85 : 0), { r: sub(r) });
    out += `<rect x="10.4" y="${n2(g - 11.7)}" width="14.5" height="1.5" rx="0.75" fill="${MARK}" stroke="${PRINT}" stroke-width="0.25"/>`;
    let pins = '';
    for (let i = 0; i < 10; i++) pins += `M${n2(11.4 + i * 1.4)} ${n2(g - 11.2 + (i % 3) * 0.3)}h0.3`;
    out += lines(pins, 0.35, PRINT);
  } else {
    // The lid shut down on it: its top in level grain with an inlaid line, its edge a band over the front.
    const t = 1.8;
    const top = mouth.map((p) => pt(p.x, p.y - t));
    const edge = [top[0], top[1], front[1], front[0]];
    const edgeSide = [top[1], top[2], hingeR, front[1]];
    out += `<path d="${poly(top, true)}${poly(edge, true)}${poly(edgeSide, true)}" fill="${MARK}"/>`;
    out += toneLines([6, top[3].y, 28 + D.x, front[0].y - top[3].y], 0, 0.6, (x, y) => (inPoly(top)(x, y) ? 0.16 + 0.2 * smooth(6, 34, x) : 0), { r: sub(r) });
    out += toneLines([6, top[0].y, 28 + D.x, t + 3.8], 90, 0.55, (x, y) => (inPoly(edge)(x, y) ? 0.42 : inPoly(edgeSide)(x, y) ? 0.78 : 0), { r: sub(r) });
    out += lines(poly([quad(top, 0.1, 0.24), quad(top, 0.9, 0.24), quad(top, 0.9, 0.76), quad(top, 0.1, 0.76)], true), 0.22, PRINT);
    out += outline(top, 0.6, r) + outline(edge, 0.45, r) + outline(edgeSide, 0.45, r);
  }
  // The box: the front in level grain with an inlaid line and a keyhole, the side in shadow, bun feet.
  out += `<path d="${poly(front, true)}${poly(side, true)}" fill="${MARK}"/>`;
  out += toneLines([6, g - 9.5, 22, 9.5], 0, 0.85, (x) => 0.18 + 0.24 * smooth(6, 28, x), { r: sub(r), wave: 0.12 });
  out += toneLines([28, g - 13.2, D.x, 13.2], 90, 0.62, (x, y) => (inPoly(side)(x, y) ? 0.72 : 0), { r: sub(r) });
  out += lines(poly([pt(7.6, g - 8), pt(26.4, g - 8), pt(26.4, g - 1.5), pt(7.6, g - 1.5)], true), 0.25, PRINT);
  out += `<path d="M16.2 ${n2(g - 6.6)}l1.2 0l0.4 1.6l-1 1.3l-1 -1.3z" fill="${MARK}" stroke="${PRINT}" stroke-width="0.25"/>`;
  out += solid(`M16.8 ${n2(g - 5.9)}m-0.35 0a0.35 0.35 0 1 0 0.7 0a0.35 0.35 0 1 0 -0.7 0`, PRINT);
  out += outline(front, 0.75, r) + outline(side, 0.6, r);
  out += solid(`${poly(arcPts(8.6, g, 1.7, 1.2, 0, 180, 6), true)}${poly(arcPts(25.4, g, 1.7, 1.2, 0, 180, 6), true)}`, PRINT);
  // The winding key, a butterfly, at its side.
  const k = pt(28 + D.x * 0.5, g - 5);
  out += lines(seg(k, pt(k.x + 3.6, k.y - 0.4)), 0.7, PRINT);
  out += `<path d="M${n2(k.x + 3.4)} ${n2(k.y - 0.4)}c-0.4 -2.6 2.6 -3 2 -0.2c0.6 2.6 -2.4 2.8 -2 0.2z" fill="${MARK}" stroke="${PRINT}" stroke-width="0.35"/>`;
  return out;
}

/** Fig. II, the sounds: a hand bell standing on its lip, a turned handle and a knob. */
function bell(h: number, r: Rand): string {
  const g = h - 5;
  const cx = 21;
  const top = g - 24;
  const half: [number, number][] = [[0, top], [4.6, top + 0.8], [7, top + 3.8], [8, top + 8.6], [8.8, top + 13.8], [10.2, top + 18.4], [12, top + 21.8], [12.6, g]];
  const sideOf = (m: number) => half.map(([dx, y]) => pt(cx + dx * m, y));
  const shape = spline([...sideOf(-1).reverse(), ...sideOf(1).slice(1)], 4);
  const inside = inPoly(shape);
  let out = ledge(g, 44, [pt(cx + 4, g), pt(cx + 12.6, g - 1.6), pt(cx + 21, g - 1.6), pt(cx + 19, g)], r);
  out += `<path d="${poly(shape, true)}" fill="${MARK}"/>`;
  // Its body toned in upright lines, swelling into the shadow on the right; the lit shoulder left bare.
  out += toneLines([cx - 13, top, 26, g - top], 90, 0.62, (x, y) => {
    if (!inside(x, y)) return 0;
    if (Math.abs(x - (cx - 4.6 - (y - top) * 0.18)) < 1.3) return 0;
    return 0.16 + 0.66 * smooth(cx - 7, cx + 11, x);
  }, { r: sub(r), wave: 0.05 });
  // Meridians down the shadowed side, following the flare, and the two bands at the sound bow.
  let mer = '';
  for (const m of [0.55, 0.78]) mer += curve(sideOf(m).slice(1));
  out += lines(mer, 0.3, PRINT);
  out += lines(curve(arcPts(cx, g - 3.4, 11.2, 1.2, 0, 180, 8)) + curve(arcPts(cx, g - 2.2, 11.9, 1.3, 0, 180, 8)), 0.32, PRINT);
  out += solid(pen([...shape, shape[0]], 0.75, { profile: EVEN, min: 0.7, r }), PRINT);
  out += lines(curve(arcPts(cx, g, 12.6, 1.3, 0, 180, 10)), 0.7, PRINT);
  // The ferrule, the turned handle and its knob.
  const ferrule = [pt(cx - 2.6, top - 2.6), pt(cx + 2.6, top - 2.6), pt(cx + 2.6, top + 0.4), pt(cx - 2.6, top + 0.4)];
  out += `<path d="${poly(ferrule, true)}" fill="${MARK}"/>` + toneLines([cx - 2.6, top - 2.6, 5.2, 3], 0, 0.6, (x) => 0.3 + 0.4 * smooth(cx - 2, cx + 2.6, x), { r: sub(r) }) + outline(ferrule, 0.45, r);
  const turn: [number, number][] = [[1.4, top - 2.6], [1.6, top - 5], [3.1, top - 8.4], [3, top - 11.6], [1.7, top - 14.2], [1.4, top - 15.4], [2.4, top - 16.1], [2.4, top - 17.3], [1.3, top - 17.8]];
  const handle = [...turn.map(([dx, y]) => pt(cx - dx, y)), ...turn.slice().reverse().map(([dx, y]) => pt(cx + dx, y))];
  const knob = pt(cx, top - 21.2);
  out += `<path d="${poly(handle, true)}" fill="${MARK}"/><circle cx="${n2(knob.x)}" cy="${n2(knob.y)}" r="3.4" fill="${MARK}"/>`;
  const inHandle = inPoly(handle);
  const inKnob = inEllipse(knob.x, knob.y, 3.4, 3.4);
  out += toneLines([cx - 4, knob.y - 3.6, 8, top - knob.y + 1], 90, 0.55, (x, y) => (inHandle(x, y) || inKnob(x, y) ? 0.2 + 0.6 * smooth(cx - 1.2, cx + 3, x) - (inKnob(x, y) && Math.hypot(x - knob.x + 1.2, y - knob.y + 1.2) < 1 ? 0.6 : 0) : 0), { r: sub(r) });
  out += solid(pen([...handle, handle[0]], 0.5, { profile: EVEN, min: 0.7, r }) + pen(arcPts(knob.x, knob.y, 3.4, 3.4, 0, 360, 24), 0.55, { profile: EVEN, min: 0.7, r }), PRINT);
  return out;
}

/** Fig. III, the tempo: a metronome, its rod caught leaning, and a snail riding the weight. */
function metronome(h: number, r: Rand): string {
  const g = h - 5;
  const cx = 21;
  const caseB = g - 3.6;
  const caseT = 19;
  const plinth = [pt(cx - 13, g), pt(cx - 13, caseB), pt(cx + 13, caseB), pt(cx + 13, g)];
  const body = [pt(cx - 10.5, caseB), pt(cx - 3.6, caseT), pt(cx + 3.6, caseT), pt(cx + 10.5, caseB)];
  const cap = [pt(cx - 4.4, caseT), pt(cx - 2.6, caseT - 2.4), pt(cx + 2.6, caseT - 2.4), pt(cx + 4.4, caseT)];
  const recess = [pt(cx - 1.9, caseT + 3.4), pt(cx + 1.9, caseT + 3.4), pt(cx + 6.6, caseB - 6), pt(cx - 6.6, caseB - 6)];
  const scale = [pt(cx - 1, caseT + 4.4), pt(cx + 1, caseT + 4.4), pt(cx + 1.6, caseB - 7.4), pt(cx - 1.6, caseB - 7.4)];
  const pivot = pt(cx, caseB - 7.6);
  let out = ledge(g, 44, [pt(cx + 13, g), pt(cx + 13, caseB), pt(cx + 20, caseB), pt(cx + 21.5, g)], r);
  // The swing, set out above it on a dotted arc, with its marks.
  const R = pivot.y - 2.6;
  out += lines(curve(arcPts(cx, pivot.y, R, R, -112, -68, 9)), 0.25, PRINT, ' stroke-dasharray="1 0.9"');
  let ticks = '';
  for (const a of [-110, -100, -90, -80, -70]) {
    const t = (a * Math.PI) / 180;
    ticks += seg(pt(cx + Math.cos(t) * R, pivot.y + Math.sin(t) * R), pt(cx + Math.cos(t) * (R - (a === -90 ? 2 : 1.2)), pivot.y + Math.sin(t) * (R - (a === -90 ? 2 : 1.2))));
  }
  out += lines(ticks, 0.25, PRINT);
  // The case: light on its left face, in shadow down its right; the recess dark, the scale pale in it.
  const inBody = inPoly(body);
  const inPlinth = inPoly(plinth);
  const inRecess = inPoly(recess);
  const inScale = inPoly(scale);
  out += `<path d="${poly(plinth, true)}${poly(body, true)}${poly(cap, true)}" fill="${MARK}"/>`;
  out += toneLines([cx - 13, caseT - 2.4, 26, g - caseT + 2.4], 90, 0.62, (x, y) => {
    if (inScale(x, y)) return 0;
    if (inRecess(x, y)) return 0.9;
    if (inBody(x, y) || inPoly(cap)(x, y)) return x > cx ? 0.52 + 0.2 * smooth(cx, cx + 9, x) : 0.14;
    if (inPlinth(x, y)) return x > cx + 4 ? 0.62 : 0.2;
    return 0;
  }, { r: sub(r) });
  let marks = '';
  for (let i = 0; i < 5; i++) {
    const y = caseT + 6 + i * 2.7;
    marks += `M${n2(cx - (i % 2 ? 0.6 : 1))} ${n2(y)}h${i % 2 ? 1.2 : 2}`;
  }
  out += lines(marks, 0.22, PRINT);
  out += outline(recess, 0.35, r);
  out += outline(plinth, 0.6, r) + outline(body, 0.7, r) + outline(cap, 0.5, r);
  // The rod, leaning, the weight high up it, and on the weight a snail in no hurry.
  const tilt = (-9 * Math.PI) / 180;
  const u = pt(Math.sin(tilt), -Math.cos(tilt));
  const v = pt(Math.cos(tilt), Math.sin(tilt));
  const along = (k: number, s = 0) => pt(pivot.x + u.x * k + v.x * s, pivot.y + u.y * k + v.y * s);
  out += solid(pen([pivot, along(R - 3.4)], 0.7, { profile: EVEN, straight: true, min: 0.8, r }), PRINT);
  out += `<circle cx="${n2(pivot.x)}" cy="${n2(pivot.y)}" r="1.1" fill="${MARK}" stroke="${PRINT}" stroke-width="0.35"/>`;
  const wk = 24.5;
  const weight = [along(wk - 2, -2.6), along(wk - 2, 2.6), along(wk + 2, 3.1), along(wk + 2, -3.1)];
  out += `<path d="${poly(weight, true)}" fill="${MARK}"/>` + toneLines([pivot.x - 8, along(wk + 3).y, 14, 6], 90, 0.5, (x, y) => (inPoly(weight)(x, y) ? (x > along(wk).x + 0.6 ? 0.7 : 0.18) : 0), { r: sub(r) }) + outline(weight, 0.45, r);
  // The snail: its foot along the weight's top, its shell a spiral, its horns up.
  const foot = [along(wk + 2, -2.2), along(wk + 2, 3.4), along(wk + 2.5, 4.6), along(wk + 3.3, 4.8), along(wk + 3, 3.6), along(wk + 2.7, -1.6)];
  out += `<path d="${curve([...foot, foot[0]])}Z" fill="${MARK}" stroke="${PRINT}" stroke-width="0.3"/>`;
  out += lines(seg(along(wk + 3.1, 4.4), along(wk + 5.4, 5.6)) + seg(along(wk + 3.1, 4), along(wk + 5.6, 4.6)), 0.25, PRINT);
  const shell = along(wk + 4.4, 0.4);
  out += `<circle cx="${n2(shell.x)}" cy="${n2(shell.y)}" r="2.2" fill="${MARK}" stroke="${PRINT}" stroke-width="0.4"/>`;
  const spiral: Pt[] = [];
  for (let i = 0; i <= 10; i++) {
    const a = 2.2 + i * 0.95;
    const rad = 0.2 + i * 0.17;
    spiral.push(pt(shell.x + Math.cos(a) * rad, shell.y + Math.sin(a) * rad));
  }
  out += lines(curve(spiral), 0.28, PRINT);
  return out;
}

/** Fig. IV, the stillness: a candle burning under a bell jar, which ought to put it out, and a plumb line hung beside the flame. */
function jar(h: number, r: Rand): string {
  const g = h - 5;
  const cx = 21;
  let out = ledge(g, 44, [pt(cx + 8, g), pt(cx + 14, g - 1.6), pt(cx + 21, g - 1.6), pt(cx + 19, g)], r);
  // The turned stand.
  const standT = g - 2.4;
  const band = [...arcPts(cx, standT, 13.6, 1.5, 180, 360, 12), ...arcPts(cx, g, 13.6, 1.5, 0, 180, 12)];
  out += `<path d="${poly(band, true)}" fill="${MARK}"/>`;
  out += toneLines([cx - 14, standT - 1.6, 28, 5], 90, 0.55, (x, y) => (inPoly(band)(x, y) && y > standT ? 0.2 + 0.55 * smooth(cx - 4, cx + 13, x) : 0), { r: sub(r) });
  out += outline(band, 0.5, r, false);
  out += lines(curve(arcPts(cx, standT, 13.6, 1.5, 0, 180, 10)), 0.4, PRINT);
  // The chamberstick and the candle, upright, its flame upright too.
  out += `<path d="${poly(arcPts(cx, standT - 0.6, 5, 0.9, 0, 360, 14), true)}" fill="${MARK}" stroke="${PRINT}" stroke-width="0.35"/>`;
  const wax = [pt(cx - 1.5, standT - 0.8), pt(cx - 1.5, g - 15.2), pt(cx + 1.5, g - 15.2), pt(cx + 1.5, standT - 0.8)];
  out += `<path d="${poly(wax, true)}" fill="${MARK}"/>` + lines(`M${n2(cx + 0.5)} ${n2(g - 14.4)}V${n2(standT - 1)}M${n2(cx + 1)} ${n2(g - 14.6)}V${n2(standT - 1)}`, 0.2, PRINT) + outline(wax, 0.4, r);
  const wick = pt(cx, g - 16.4);
  out += lines(seg(pt(cx, g - 15.2), wick), 0.35, PRINT);
  const flame = spline([pt(cx - 1, wick.y + 0.2), pt(cx - 1.3, wick.y - 1.8), pt(cx, wick.y - 5.4), pt(cx + 1.3, wick.y - 1.8), pt(cx + 1, wick.y + 0.2)], 4);
  out += `<path d="${poly(flame, true)}" fill="${PIGMENT.gilt}" opacity="0.6"/>` + lines(curve(flame), 0.3, PRINT);
  // The plumb line, hung from the glass beside the flame, as straight as the flame.
  const px = cx + 5;
  out += lines(`M${px} ${n2(g - 25.6)}V${n2(wick.y - 2.2)}`, 0.2, PRINT);
  out += `<path d="M${px} ${n2(wick.y - 2.4)}c0.9 0.8 1 1.6 0 2.6c-1 -1 -0.9 -1.8 0 -2.6z" fill="${PRINT}"/>`;
  // The glass: its dome and knob, the thickness down its shadowed side, the light on its left.
  const glass: [number, number][] = [[11.2, standT - 0.4], [11.4, g - 11], [11, g - 17], [9.6, g - 21.4], [7, g - 24.6], [3.6, g - 26.4], [0, g - 26.9]];
  const outlineD = curve([...glass.map(([dx, y]) => pt(cx - dx, y)), ...glass.slice(0, -1).reverse().map(([dx, y]) => pt(cx + dx, y))]);
  out += lines(outlineD, 0.55, PRINT);
  out += lines(curve(glass.slice(1, 6).map(([dx, y]) => pt(cx + dx - 0.9, y))), 0.25, PRINT);
  out += lines(curve([pt(cx - 9.2, g - 6), pt(cx - 9.6, g - 13), pt(cx - 8.4, g - 18.4), pt(cx - 6.2, g - 21.8)]), 0.9, LEAF);
  out += lines(curve(arcPts(cx, standT - 0.4, 11.2, 1.1, 0, 180, 8)), 0.35, PRINT);
  out += `<circle cx="${cx}" cy="${n2(g - 28.6)}" r="1.6" fill="${MARK}" stroke="${PRINT}" stroke-width="0.4"/>`;
  return out;
}

/** One key, laid flat: its bow cut for its room, its shank, its collar, and its bit with the wards. */
function key(y: number, bow: 'ring' | 'orbit' | 'cog' | 'planchette' | 'quatrefoil', r: Rand): string {
  const c = pt(9.6, y);
  let shape: Pt[];
  if (bow === 'cog') {
    shape = Array.from({ length: 24 }, (_, i) => {
      const rad = Math.floor(i / 2) % 2 ? 3.1 : 4.1;
      const a = ((i + 0.5) / 24) * Math.PI * 2;
      return pt(c.x + Math.cos(a) * rad, c.y + Math.sin(a) * rad);
    });
  } else if (bow === 'quatrefoil') {
    shape = Array.from({ length: 32 }, (_, i) => {
      const a = (i / 32) * Math.PI * 2;
      const rad = 2.7 + 1.5 * Math.abs(Math.cos(2 * a));
      return pt(c.x + Math.cos(a) * rad, c.y + Math.sin(a) * rad);
    });
  } else if (bow === 'planchette') {
    // A planchette's heart, its point toward the shank.
    shape = spline([pt(c.x + 4.4, c.y), pt(c.x + 0.6, c.y - 3.6), pt(c.x - 3.4, c.y - 3.4), pt(c.x - 4, c.y), pt(c.x - 3.4, c.y + 3.4), pt(c.x + 0.6, c.y + 3.6), pt(c.x + 4.4, c.y)], 3);
  } else shape = arcPts(c.x, c.y, bow === 'orbit' ? 4.2 : 3.8, bow === 'orbit' ? 4.2 : 3.8, 0, 360, 28).slice(0, -1);
  const hole = bow === 'orbit' ? 2.6 : bow === 'planchette' ? 1.2 : 1.5;
  const inBow = inPoly(shape);
  const inHole = inEllipse(c.x, c.y, hole, hole);
  const sx0 = c.x + (bow === 'planchette' ? 4.2 : 3.6);
  const sx1 = 36;
  const shank = [pt(sx0, y - 0.9), pt(sx1, y - 0.9), pt(sx1, y + 0.9), pt(sx0, y + 0.9)];
  const bit = [pt(sx1 - 5.4, y + 0.9), pt(sx1, y + 0.9), pt(sx1, y + 5), pt(sx1 - 1.6, y + 5), pt(sx1 - 1.6, y + 3.4), pt(sx1 - 3.4, y + 3.4), pt(sx1 - 3.4, y + 5), pt(sx1 - 5.4, y + 5)];
  // Its shadow on the paper, down and to the right.
  const shadow = (x: number, yy: number) => {
    const sx = x - 0.9;
    const sy = yy - 1.1;
    const lit = (px: number, py: number) => (inBow(px, py) && !inHole(px, py)) || inPoly(shank)(px, py) || inPoly(bit)(px, py);
    return lit(sx, sy) && !lit(x, yy);
  };
  let out = lines(fill(shadow, [c.x - 5, y - 5, 33, 12], 45, 0.55, { r }), 0.22, PRINT);
  out += `<path d="${poly(shape, true)}${poly(arcPts(c.x, c.y, hole, hole, 0, 360, 16), true)}" fill="${MARK}" fill-rule="evenodd"/>`;
  out += `<path d="${poly(shank, true)}${poly(bit, true)}" fill="${MARK}"/>`;
  out += toneLines([c.x - 5, y - 5, 33, 11], 0, 0.5, (x, yy) => {
    if (inBow(x, yy) && !inHole(x, yy)) return 0.14 + 0.5 * smooth(c.y - 3, c.y + 4, yy + (x - c.x) * 0.4);
    if (inPoly(shank)(x, yy)) return yy > y ? 0.75 : 0.12;
    if (inPoly(bit)(x, yy)) return 0.3 + 0.4 * smooth(y + 1, y + 5, yy);
    return 0;
  }, { r: sub(r), min: 0.14 });
  out += outline(shape, 0.5, r, bow === 'cog') + solid(pen(arcPts(c.x, c.y, hole, hole, 0, 360, 16), 0.35, { profile: EVEN, min: 0.7, r }), PRINT);
  if (bow === 'orbit') out += `<circle cx="${n2(c.x + 3)}" cy="${n2(c.y - 3)}" r="0.9" fill="${MARK}" stroke="${PRINT}" stroke-width="0.3"/>` + solid(`M${n2(c.x - 0.6)} ${n2(c.y)}a0.6 0.6 0 1 0 1.2 0a0.6 0.6 0 1 0 -1.2 0`, PRINT);
  out += lines(`M${n2(sx0)} ${n2(y - 0.9)}H${sx1}M${n2(sx0)} ${n2(y + 0.9)}H${sx1 - 5.4}`, 0.4, PRINT);
  out += lines(seg(pt(sx0 + 2.4, y - 1.7), pt(sx0 + 2.4, y + 1.7)), 0.7, PRINT);
  out += outline(bit, 0.4, r);
  return out;
}

/** Fig. V, the Workshop: the five keys laid out one above another, each beside the room it opens. */
function keys(r: Rand): string {
  const { top, h, gap } = SETTINGS.rooms;
  const bows = ['ring', 'orbit', 'cog', 'planchette', 'quatrefoil'] as const;
  return bows.map((bow, i) => key(top + i * (h + gap) + h / 2, bow, sub(r))).join('');
}

/** Each figure, drawn once in its cell's own units. */
const figures = new Map<boolean, string[]>();
function figuresOnce(music: boolean): string[] {
  const cached = figures.get(music);
  if (cached) return cached;
  const r = rand(hash('pw-settings-figures'));
  const p = SETTINGS.panels;
  const drawn = [musicBox(p[0].h, music, sub(r)), bell(p[1].h, sub(r)), metronome(p[2].h, sub(r)), jar(p[3].h, sub(r)), keys(sub(r))];
  figures.set(music, drawn);
  return drawn;
}

/* ───────────── the form ───────────── */

/** A scale engraved for a pointer to ride: a fine rule and a heavy one under it, marked every five in the hundred. */
function scale(x: number, y: number, w: number): string {
  const { pointer } = SETTINGS.scale;
  const x0 = x + pointer / 2;
  const span = w - pointer;
  let ticks = '';
  for (let v = 0; v <= 100; v += 5) {
    const tx = x0 + (span * v) / 100;
    const len = v % 50 === 0 ? 3.4 : v % 25 === 0 ? 2.4 : 1.4;
    ticks += `M${n2(tx)} ${n2(y)}V${n2(y - len)}`;
  }
  return lines(ticks, 0.3, PRINT) + lines(`M${n2(x0 - 1)} ${n2(y)}H${n2(x0 + span + 1)}`, 0.3, PRINT) + lines(`M${n2(x0 - 1)} ${n2(y + 1)}H${n2(x0 + span + 1)}`, 0.7, PRINT);
}

/** The form's five panels, each raised off the leaf, numbered, with its figure in the cell at its left. */
function form(ox: number, oy: number, music: boolean, r: Rand): string {
  const drawn = figuresOnce(music);
  const { cell, text } = SETTINGS;
  let out = '';
  SETTINGS.panels.forEach((p, i) => {
    const x = ox + p.x;
    const y = oy + p.y;
    out += hatchShadow(x, y, p.w, p.h, r, 1.6);
    out += ruled(x, y, p.w, p.h, { width: 0.8 });
    out += figLabel(x + p.w - 2, y - 2, p.fig);
    out += lines(`M${n2(x + cell)} ${n2(y + 2.5)}V${n2(y + p.h - 2.5)}`, 0.3, PRINT);
    out += `<g transform="translate(${n2(x)} ${n2(y)})">${drawn[i]}</g>`;
    const tx = x + text.dx;
    if ((i === 0 && music) || i === 1) out += scale(tx, y + SETTINGS.scale.rule, text.w);
    // The sounds' panel sets two things: a fine rule between them.
    if (i === 1) out += lines(`M${n2(tx)} ${n2(y + 35)}H${n2(tx + text.w)}`, 0.25, PRINT);
  });
  return out;
}

const leafCache = new Map<string, string>();

/** The paper and the plate's impression under a whole plate. */
function paper(seed: string): string {
  const lr = rand(hash(seed));
  return `<rect width="${SW}" height="${SH}" fill="${LEAF}"/>${foxing(lr, SW, SH)}`
    + `<rect x="4.5" y="4.5" width="${SW - 9}" height="${SH - 9}" rx="3" fill="${MARK}" stroke="#b9a274" stroke-width="0.55"/>`
    + `<path d="M5.7 ${SH - 6}V7.4Q5.7 5.7 7.4 5.7H${SW - 6}" fill="none" stroke="#f8f1de" stroke-width="0.7" opacity="0.9"/>`;
}

/** The running head's own words, on the right of the double rule. */
const HEAD = 'The Apparatus, in Five Figures';

/** The leaf under Settings, opened from the study: with the music's scale, or with none where no music came with the copy. */
export function egSettingsPlate(music: boolean): string {
  const id = music ? 'plate-music' : 'plate-quiet';
  const cached = leafCache.get(id);
  if (cached) return cached;
  const r = rand(hash('pw-settings'));
  const { plate } = SETTINGS;
  let out = '';
  out += txt(450, 40, HEAD, { font: FONT.fellSc, size: 6, ls: 0.6, anchor: 'end' });
  out += lines('M30 45H450', 0.8, PRINT) + lines('M30 47H450', 0.3, PRINT);
  // The edition, set in the corner the way a book gives its imprint: a fine rule to the left of it.
  const e = plate.edition;
  out += lines(`M${e.x - 7} ${e.y + 1}V${e.y + e.h - 1}`, 0.3, PRINT);
  out += form(plate.x, plate.y, music, r);
  const k = plate.key;
  out += manicule(k.x - 4, k.y + k.h / 2, 11, sub(r));
  const foot = marginNote('The candle ought to be out. It ~~is not~~ never is.', 30, SH - 16, rand(hash('pw-settings-note')), { size: 7, rotate: -1 });
  const number = txt(SW - 14, 13.4, 'Pl. VII.', { italic: true, size: 6.2, anchor: 'end' });
  const svg = unique(`<svg class="settings-plate" viewBox="0 0 ${SW} ${SH}" preserveAspectRatio="none" aria-hidden="true" data-engraved="" color="${PRINT}">${paper('pw-settings-leaf')}<g color="${PRINT}">${out}</g>${number}${foot}</svg>`);
  leafCache.set(id, svg);
  return svg;
}

/** The loose leaf laid over plate II when Settings is opened from the pause: the same five panels, and the key back. */
export function egPauseSettingsLeaf(music: boolean): string {
  const id = music ? 'leaf-music' : 'leaf-quiet';
  const cached = leafCache.get(id);
  if (cached) return cached;
  const { leaf } = SETTINGS;
  const W = leaf.w;
  const H = leaf.h;
  const r = rand(hash('pw-settings-pause'));
  let out = hatchShadow(0, 0, W, H, r, 2.2);
  out += `<rect width="${W}" height="${H}" fill="${MARK}"/>${foxing(rand(hash('pw-settings-pause-leaf')), W, H, 5)}`;
  out += ruled(0, 0, W, H, { width: 0.8 });
  out += ruled(3, 3, W - 6, H - 6, { width: 0.3 });
  // The running head: the pause on the left, the leaf's own words on the right.
  out += txt(14, 15, 'Paused', { font: FONT.fellSc, size: 5.4, ls: 0.5 });
  out += txt(W - 14, 15, HEAD, { font: FONT.fellSc, size: 5.4, ls: 0.5, anchor: 'end' });
  out += lines(`M14 19H${W - 14}`, 0.8, PRINT) + lines(`M14 21H${W - 14}`, 0.3, PRINT);
  out += form(leaf.x, leaf.y, music, sub(r));
  const k = leaf.key;
  out += manicule(k.x - 4, k.y + k.h / 2, 10, sub(r));
  out += marginNote('The snail is still on the weight. ~~Asleep.~~ Thinking.', 14, H - 16, rand(hash('pw-settings-pause-note')), { size: 6.6, rotate: -1 });
  const svg = unique(`<svg class="settings-pause-plate" viewBox="0 0 ${W + 4} ${H + 4}" preserveAspectRatio="none" aria-hidden="true" data-engraved="" color="${PRINT}">${out}</svg>`);
  leafCache.set(id, svg);
  return svg;
}
