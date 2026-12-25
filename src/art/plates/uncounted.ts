import { INK } from '../palette';
import type { Pt, Rand } from '../rough';
import { EVEN, curve, inPoly, lines, n2, pen, poly, pt, rowsBetween, smooth, solid, toneLines, toneRows } from '../ink';
import { candle, castShadow, hourglass, millBoard, posed, star, sub } from '../motifs';
import { IMG, IMG_B, IMG_R, PIGMENT, type PlateDef } from './frame';

/**
 * The plates of the three Omens the Codex does not count: The Afterimage, The Borrowed Shelf and The
 * Unfinished Figure. They have no number. Somebody engraved them, and did not bind them in.
 */

const PAPER = INK.bone;
const rect = (x: number, y: number, w: number, h: number): Pt[] => [pt(x, y), pt(x + w, y), pt(x + w, y + h), pt(x, y + h)];
const edge = (pts: readonly Pt[], width: number, r: Rand) => solid(pen([...pts, pts[0]], width, { profile: EVEN, min: 0.7, straight: true, r }));
const within = (x: number, y: number, [a, , c]: readonly Pt[]) => x > a.x && x < c.x && y > a.y && y < c.y;

/** A room: a papered wall down to `floor`, boards after it. `tone` may lift or darken any part of the wall. */
function room(floor: number, r: Rand, tone: (x: number, y: number) => number): string {
  let out = toneLines([IMG.x - 1, IMG.y - 1, IMG.w + 2, floor - IMG.y + 1], 90, 1.5, tone, { r: sub(r), wave: 0.12 });
  out += solid(pen([pt(IMG.x - 1, floor), pt(IMG_R + 1, floor)], 1.5, { profile: EVEN, straight: true, r }));
  out += toneRows(rowsBetween(floor + 2, IMG_B + 1, 1.3, 3, sub(r)), IMG.x - 1, IMG_R + 1, (x, y) => tone(x, Math.min(floor - 4, 2 * floor - y)) * 0.85, { r: sub(r) });
  const boards = [-90, -45, -8, 30, 72, 120].map((x) => `M${n2(100 + x * 0.55)} ${floor + 1}L${n2(100 + x * 1.5)} ${IMG_B}`).join('');
  return out + lines(boards, 0.5);
}

/* ───────────── The Afterimage ───────────── */

export const afterimage: PlateDef = {
  accent: 'ash',
  note: { x: IMG.x + 3, y: IMG_B + 15, rotate: -1 },
  draw(r, accent) {
    const FLOOR = 168;
    const bright = rect(26, 50, 46, 76);
    const dark = rect(128, 50, 46, 76);
    const light = [pt(36, FLOOR + 6), pt(76, FLOOR + 6), pt(100, IMG_B + 1), pt(30, IMG_B + 1)];
    const lit = inPoly(light);
    let out = room(FLOOR, r, (x, y) => {
      if (within(x, y, bright)) return 0;
      if (within(x, y, dark)) return 1;
      // The light falls away from the real window, and goes on round the other as if it shone.
      const near = Math.hypot((x - 49) / 60, (y - 88) / 74);
      const far = Math.hypot((x - 151) / 32, (y - 88) / 48);
      return 0.2 + 0.42 * smooth(0.5, 1.7, near) - 0.24 * (1 - smooth(0.9, 1.5, far));
    });
    out += `<path d="${poly(light, true)}" fill="${PAPER}"/>` + toneRows(rowsBetween(FLOOR + 6, IMG_B + 1, 1.6, 3, sub(r)), 28, 102, (x, y) => (lit(x, y) ? 0.08 : 0), { r: sub(r) });
    // The window: six panes, a sun too bright to look at, and nothing else.
    out += edge(bright, 2.4, r) + edge(rect(22, 126, 54, 5), 1.2, r);
    let rays = '';
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2;
      rays += `M${n2(49 + Math.cos(a) * 9)} ${n2(78 + Math.sin(a) * 9)}L${n2(49 + Math.cos(a) * (12 + (i % 2) * 5))} ${n2(78 + Math.sin(a) * (12 + (i % 2) * 5))}`;
    }
    out += lines(rays, 0.4) + `<circle cx="49" cy="78" r="6.6" fill="${PAPER}" stroke="${INK.lacquer}" stroke-width=".7"/>`;
    out += solid(pen([pt(41, 50), pt(41, 126)], 1.7, { profile: EVEN, straight: true, r }) + pen([pt(26, 74), pt(72, 74)], 1.7, { profile: EVEN, straight: true, r }) + pen([pt(26, 102), pt(72, 102)], 1.7, { profile: EVEN, straight: true, r }));
    // The same window, dark, on a wall that has none. It is turned about, and its sun is black.
    out += `<path d="${poly(dark, true)}" fill="${INK.lacquer}"/><circle cx="151" cy="78" r="13" fill="${accent}" opacity=".55"/>${solid('M144.4 78a6.6 6.6 0 1 0 13.2 0a6.6 6.6 0 1 0 -13.2 0Z')}`;
    out += lines('M159 50V126M128 74H174M128 102H174', 1.6, PAPER);
    out += lines(poly(rect(126, 48, 50, 80), true), 0.5, accent, ' stroke-dasharray="2 1.6"');
    // A picture that hangs beside it is where it always was.
    out += edge(rect(101, 62, 15, 19), 1, r) + lines('M108.500 62L108.500 52M103 77l4 -6l3 3l4 -7', 0.6);
    out += castShadow(103, 212, 40, 7, sub(r), 1);
    out += posed({ x: 100, y: 212, h: 74, face: 1, lean: 3, light: -1, near: [pt(0.1, -0.02), pt(0.14, -0.2)], far: [pt(-0.02, 0.14), pt(-0.04, 0.28)] }, sub(r)).markup;
    return out;
  },
};

/* ───────────── The Borrowed Shelf ───────────── */

export const borrowedShelf: PlateDef = {
  accent: 'verdigris',
  note: { x: IMG_R - 3, y: IMG_B + 15, rotate: 0.8, anchor: 'end' },
  draw(r, accent) {
    const FLOOR = 196;
    const CASE = { x: 38, y: 32, w: 124, h: 164 };
    const ROWS = 5;
    const COLS = 7;
    const cell = { w: CASE.w / COLS, h: CASE.h / ROWS };
    const back = { row: 3, col: 2 };
    let out = room(FLOOR, r, (x, y) => 0.34 + 0.3 * smooth(40, 100, Math.abs(x - 100)) + 0.12 * (1 - smooth(20, 80, y)));
    out += `<path d="${poly(rect(CASE.x, CASE.y, CASE.w, CASE.h), true)}" fill="${PAPER}"/>`;
    // The dark inside the case, lifted by the lantern on the floor.
    out += toneLines([CASE.x, CASE.y, CASE.w, CASE.h], 0, 1.3, (x, y) => 0.96 - 0.4 * (1 - smooth(16, 92, Math.hypot(x - 78, (y - 176) * 0.9))), { r: sub(r), max: 1.12 });
    // A slip in every place, each with a name nobody can read.
    let names = '';
    for (let row = 0; row < ROWS; row++) for (let col = 0; col < COLS; col++) {
      if (row === back.row && col === back.col) continue;
      const w = 9 + r() * 2;
      const h = 17 + r() * 5;
      const x = CASE.x + (col + 0.5) * cell.w - w / 2 + (r() - 0.5) * 3;
      const foot = CASE.y + (row + 1) * cell.h - 3;
      const lean = (r() - 0.5) * 3.4;
      const slip = [pt(x + lean, foot - h), pt(x + w + lean, foot - h + r() * 0.8), pt(x + w, foot), pt(x, foot)];
      out += `<path d="${poly(slip, true)}" fill="${PAPER}" stroke="${INK.lacquer}" stroke-width=".55"/>`;
      for (let k = 0; k < 4; k++) names += `M${n2(x + 1.8 + lean * 0.7)} ${n2(foot - h + 4 + k * 3)}h${n2(w * (k === 3 ? 0.3 : 0.45 + r() * 0.25))}`;
    }
    out += lines(names, 0.5);
    let shelves = '';
    for (let row = 1; row < ROWS; row++) shelves += pen([pt(CASE.x, CASE.y + row * cell.h - 1.2), pt(CASE.x + CASE.w, CASE.y + row * cell.h - 1.2)], 2.6, { profile: EVEN, straight: true, r });
    out += `<path d="${shelves}" fill="${PAPER}" stroke="${INK.lacquer}" stroke-width=".9"/>`;
    // One thing has come back.
    const jx = CASE.x + (back.col + 0.5) * cell.w;
    const jy = CASE.y + (back.row + 1) * cell.h - 3;
    const jar = [pt(jx - 6, jy), pt(jx - 6.4, jy - 13), pt(jx - 3.6, jy - 17), pt(jx - 3.6, jy - 20), pt(jx + 3.6, jy - 20), pt(jx + 3.6, jy - 17), pt(jx + 6.4, jy - 13), pt(jx + 6, jy)];
    out += `<path d="${poly(jar, true)}" fill="${PAPER}"/><path d="M${n2(jx - 5.8)} ${n2(jy - 10)}H${n2(jx + 5.8)}L${n2(jx + 5.4)} ${n2(jy - 0.6)}H${n2(jx - 5.4)}Z" fill="${accent}" opacity=".7"/>` + edge(jar, 1.1, r) + solid(poly(rect(jx - 4.4, jy - 23, 8.8, 3.2), true));
    // The case itself, and its cornice.
    out += edge(rect(CASE.x - 2, CASE.y, CASE.w + 4, CASE.h + 2), 3.2, r);
    const top = [pt(CASE.x - 8, CASE.y - 7), pt(CASE.x + CASE.w + 8, CASE.y - 7), pt(CASE.x + CASE.w + 3, CASE.y), pt(CASE.x - 3, CASE.y)];
    out += `<path d="${poly(top, true)}" fill="${PAPER}"/>` + edge(top, 1.4, r);
    // A lantern set down on the floor, and a slip that has not found its place.
    const { ink, flame } = candle(80, 214, 13, 4.6, sub(r), { flame: true });
    out += `<ellipse cx="80" cy="214" rx="13" ry="3.4" fill="${PAPER}" stroke="${INK.lacquer}" stroke-width=".8"/><path d="${flame}" fill="${PIGMENT.ochre}" opacity=".8"/>${ink}`;
    const loose = [pt(116, 207), pt(130, 204.5), pt(133, 211), pt(119, 214)];
    return out + `<path d="${poly(loose, true)}" fill="${PAPER}" stroke="${INK.lacquer}" stroke-width=".8"/>` + lines('M120 209l8 -1.500M121 211.400l5 -1', 0.45);
  },
};

/* ───────────── The Unfinished Figure ───────────── */

export const unfinishedFigure: PlateDef = {
  accent: 'ash',
  note: { x: IMG.x + 3, y: IMG_B + 15, rotate: 0.6 },
  draw(r, accent) {
    const FLOOR = 172;
    const sheet = [pt(58, 46), pt(140, 42), pt(143, 136), pt(61, 140)];
    const on = inPoly(sheet);
    const moon = pt(164, 62);
    let out = room(FLOOR, r, (x, y) => (on(x, y) ? 0 : 0.42 + 0.3 * smooth(60, 120, Math.hypot(x - 100, (y - 92) * 0.8)) - 0.3 * (1 - smooth(12, 26, Math.hypot(x - moon.x, y - moon.y)))));
    // A round window, high up.
    out += `<circle cx="${moon.x}" cy="${moon.y}" r="12" fill="${INK.lacquer}"/><circle cx="${moon.x + 3}" cy="${moon.y - 2}" r="5" fill="${PAPER}"/>` + star(moon.x - 6, moon.y + 4, 1.4, sub(r), 4, PAPER) + lines(`M${moon.x - 12} ${moon.y}h24M${moon.x} ${moon.y - 12}v24`, 1.2, PAPER);
    out += solid(pen([...Array.from({ length: 25 }, (_, i) => pt(moon.x + Math.cos((i * Math.PI) / 12) * 13, moon.y + Math.sin((i * Math.PI) / 12) * 13))], 2, { profile: EVEN, min: 0.8, r }));
    // The easel, and the sheet on it.
    const leg = (a: Pt, b: Pt, w = 3.2) => pen([a, b], w, { profile: EVEN, straight: true, r });
    out += castShadow(60, 206, 96, 8, sub(r), 1) + solid(leg(pt(100, 26), pt(101, 176), 2.4) + leg(pt(94, 30), pt(56, 208)) + leg(pt(107, 30), pt(150, 206)) + leg(pt(50, 143), pt(152, 138), 4));
    out += `<path d="${poly(sheet, true)}" fill="${PAPER}"/>` + edge(sheet, 1.4, r) + solid(leg(pt(93, 42), pt(107, 41), 4));
    // The board, hardly there: three of its lines drawn over, and the one that would join them left.
    const board = millBoard(100.5, 91, 34, -0.04);
    out += lines(board.lines.map(([a, b]) => `M${n2(board.points[a].x)} ${n2(board.points[a].y)}L${n2(board.points[b].x)} ${n2(board.points[b].y)}`).join(''), 0.45, INK.umber, ' opacity=".7"');
    const stroke = (a: number, b: number) => pen([board.points[a], board.points[b]], 4.2, { profile: EVEN, min: 0.5, r: sub(r) });
    out += `<path d="${stroke(0, 2)}${stroke(8, 10)}${stroke(16, 18)}" fill="${accent}"/><path d="${stroke(0, 2)}${stroke(8, 10)}${stroke(16, 18)}" fill="none" stroke="${INK.lacquer}" stroke-width=".45"/>`;
    out += lines(`M${n2(board.points[1].x)} ${n2(board.points[1].y)}L${n2(board.points[17].x)} ${n2(board.points[17].y)}`, 0.8, accent, ' stroke-dasharray="2 2.200"');
    // The stool, pushed back and tipped, and the chalk on the floor where it stopped rolling.
    const seat = [pt(24, 180), pt(46, 173), pt(48, 178), pt(26, 185)];
    out += solid(leg(pt(28, 184), pt(37, 210), 2) + leg(pt(44, 178), pt(56, 199), 2) + leg(pt(36, 181), pt(47, 207), 2)) + `<path d="${poly(seat, true)}" fill="${PAPER}"/>` + edge(seat, 1.3, r);
    out += `<path d="M112 211l12 -3l1.200 3.400l-12 3Z" fill="${PAPER}" stroke="${INK.lacquer}" stroke-width=".9"/>` + lines(curve([pt(127, 210), pt(136, 207), pt(141, 209), pt(147, 206)]), 0.4);
    out += hourglass(172, 206, 24, sub(r), 0.02, 0.98);
    return out;
  },
};
