import { INK } from '../palette';
import { jit, type Pt, type Rand } from '../rough';
import { EVEN, circlePts, curve, inPoly, lines, n2, noise2, pen, poly, poly1, pt, resample, rowsBetween, smooth, solid, spline, toneLines, toneRows } from '../ink';
import { longShadow, posed, sub } from '../motifs';
import { IMG, IMG_B, IMG_R, type PlateDef } from './frame';

/**
 * The Unread Marks. A gallery of antiquities, and in it a tall stele of black stone, cut from its
 * lunette to its foot with rows of small marks in the old grammar (circles, chevrons, triangles,
 * pips), every cut filled with gold. From the middle of the stone the gold is coming away: each
 * mark lifts out of its cut as a small gilt moth with the mark on its wings, and the moths go up
 * the wall in a loose stream and out of the picture. The cuts stay behind, empty and perfectly
 * sharp. An antiquarian on the library steps puts a large glass to the emptied rows and reads them
 * with great attention, and the window throws his shadow, glass and all, onto the bare wall beside
 * him, where it reads the plaster just as closely. His notebook is open in his other hand. It is
 * blank, and the last thing on it is leaving.
 */

const PAPER = INK.bone;
const LAC = INK.lacquer;
const RAD = Math.PI / 180;

const CORNICE = 28;
const DADO = 150;
const WALL_FOOT = 181;
const HORIZON = 131;
const VP = pt(112, HORIZON);

/* ───────────── the stele ───────────── */

const S_FOOT = 170;
const S_SHOULDER = 55;
const S_FL = 44;
const S_FR = 96;
const S_SL = 45.6;
const S_SR = 94.4;
const ARCH_C = pt(70, S_SHOULDER);
const ARCH_RY = 15.5;
/** How much of the stele's right side shows. */
const SIDE_DX = 5.2;

/** The round head, broken away a little at the left shoulder. */
function archPts(): Pt[] {
  const out: Pt[] = [];
  const rx = (S_SR - S_SL) / 2;
  const chip = [0, 0, 1.3, 2.8, 1.9, 3.1, 1.2, 0.3];
  for (let i = 0; i <= 24; i++) {
    const a = (180 + i * 7.5) * RAD;
    let x = ARCH_C.x + Math.cos(a) * rx;
    let y = ARCH_C.y + Math.sin(a) * ARCH_RY;
    const k = chip[i] ?? 0;
    if (k) {
      const dx = ARCH_C.x - x;
      const dy = ARCH_C.y + 6 - y;
      const l = Math.hypot(dx, dy);
      x += (dx / l) * k;
      y += (dy / l) * k;
    }
    out.push(pt(x, y));
  }
  return out;
}
const ARCH = archPts();
const FACE: Pt[] = [pt(S_FL, S_FOOT), ...ARCH, pt(S_FR, S_FOOT)];
const ARCH_R = ARCH.slice(12);
const SIDE_OUT = ARCH_R.map((p, i) => {
  const t = i / (ARCH_R.length - 1);
  return pt(p.x + SIDE_DX * t ** 0.7, p.y + 1.2 * t);
});
const SIDE: Pt[] = [...ARCH_R, pt(S_FR, S_FOOT), pt(S_FR + SIDE_DX, S_FOOT - 1.4), ...[...SIDE_OUT].reverse()];
const inFace = inPoly(FACE);
const inSide = inPoly(SIDE);
const inStele = (x: number, y: number) => inFace(x, y) || inSide(x, y);

/** The inscribed field, its rows and columns. */
const PANEL = { l: 48.6, r: 91.4, t: 58.4, b: 164.6 };
const ROW0 = 62;
const PITCH_Y = 7;
const ROWS = 15;
const COL0 = 52.25;
const PITCH_X = 7.1;
const COLS = 6;
const GLYPH = 4.8;
/** The width of a cut, either side of its line. */
const CUT = 0.46;

/** The relief in the lunette: the board, three squares and their four spokes. */
const BOARD = pt(70, 47.2);

/* ───────────── the plinth, the steps, the rope ───────────── */

const UP = { l: 40.5, r: 99.5, t: 170, b: 179.5 };
const LOW = { l: 36, r: 104.5, t: 179.5, b: 189.5 };
const DEPTH = { x: 3.6, y: -2.1 };
const LAD_T = 137;
const STILE_L: [Pt, Pt] = [pt(105.5, LAD_T + 2.4), pt(100.5, 194)];
const STILE_R: [Pt, Pt] = [pt(123.5, LAD_T + 2.4), pt(128.5, 195)];
const BACK_LEG: [Pt, Pt] = [pt(123.5, LAD_T + 1), pt(142.5, 192.5)];
const POST = { x: 127, top: 104 };
/** The reader: where he stands, how tall he is, how far he leans toward the stone. */
const READER = { x: 114, h: 70, lean: -12 };

/* ───────────── small geometry ───────────── */

const lerp = (a: Pt, b: Pt, t: number): Pt => pt(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t);
function segD(x: number, y: number, a: Pt, b: Pt): number {
  const vx = b.x - a.x;
  const vy = b.y - a.y;
  const l2 = vx * vx + vy * vy || 1e-9;
  const t = Math.max(0, Math.min(1, ((x - a.x) * vx + (y - a.y) * vy) / l2));
  return Math.hypot(x - (a.x + vx * t), y - (a.y + vy * t));
}
function strokeD(x: number, y: number, strokes: readonly Pt[][]): number {
  let d = 1e9;
  for (const s of strokes) for (let i = 1; i < s.length; i++) d = Math.min(d, segD(x, y, s[i - 1], s[i]));
  return d;
}
const box = (x0: number, y0: number, x1: number, y1: number): [number, number, number, number] => [x0, y0, x1 - x0, y1 - y0];
/**
 * Straight segments at a tenth of a unit, written as short relative moves: for small things drawn
 * many times, like moths. The moves are taken between rounded points, so nothing drifts.
 */
function rel1(pts: readonly Pt[], close = false): string {
  const num = (v: number) => {
    const s = (Math.round(v * 10) / 10).toString();
    return s.replace(/^(-?)0\./, '$1.');
  };
  let d = '';
  let px = 0;
  let py = 0;
  let moved = false;
  pts.forEach((p, i) => {
    const x = Math.round(p.x * 10);
    const y = Math.round(p.y * 10);
    if (i === 0) d += `M${x / 10} ${y / 10}`;
    else if (x !== px || y !== py) {
      const dx = num((x - px) / 10);
      const dy = num((y - py) / 10);
      // After the first move the command repeats by itself; a sign is its own separator.
      d += `${moved ? (dx.startsWith('-') ? '' : ' ') : 'l'}${dx}${dy.startsWith('-') ? '' : ' '}${dy}`;
      moved = true;
    }
    px = x;
    py = y;
  });
  return close ? `${d}z` : d;
}

/** A ruled edge: architecture is drawn with the rule, not the pen. */
const rule = (pts: readonly Pt[], w: number, color: string = LAC) => lines(poly1(pts), w, color);
const disc = (cx: number, cy: number, rr: number) => `M${n2(cx - rr)} ${n2(cy)}a${n2(rr)} ${n2(rr)} 0 1 0 ${n2(2 * rr)} 0a${n2(rr)} ${n2(rr)} 0 1 0 ${n2(-2 * rr)} 0Z`;

/* ───────────── the marks ───────────── */

/**
 * The house grammar, cut small: circles and pips for value, chevrons and steps for growth, rays,
 * brackets, triangles. Each mark is a few strokes in a box of side `s` about (cx, cy).
 */
function glyph(kind: number, cx: number, cy: number, s: number, mirror = 1): Pt[][] {
  const P = (x: number, y: number) => pt(cx + x * s * mirror, cy + y * s);
  const ring = (rr: number, ox = 0, oy = 0, n = 12) => circlePts(cx + ox * s * mirror, cy + oy * s, rr * s, 0, 360, n);
  const pip = (ox: number, oy: number) => ring(0.07, ox, oy, 5);
  switch (kind) {
    case 0: return [ring(0.42)];
    case 1: return [ring(0.42), pip(0, 0)];
    case 2: return [pip(-0.2, 0), pip(0.2, 0)];
    case 3: return [[P(-0.44, 0.36), P(0, -0.42), P(0.44, 0.36), P(-0.44, 0.36)]];
    case 4: return [[P(-0.44, -0.36), P(0, 0.42), P(0.44, -0.36), P(-0.44, -0.36)]];
    case 5: return [[P(-0.44, 0.22), P(0, -0.24), P(0.44, 0.22)]];
    case 6: return [[P(-0.44, 0.0), P(0, -0.42), P(0.44, 0.0)], [P(-0.44, 0.42), P(0, 0.0), P(0.44, 0.42)]];
    case 7: return [[P(0, -0.46), P(0.34, 0), P(0, 0.46), P(-0.34, 0), P(0, -0.46)]];
    case 8: return [[P(0, -0.46), P(0.34, 0), P(0, 0.46), P(-0.34, 0), P(0, -0.46)], pip(0, 0)];
    case 9: return [[P(0, -0.46), P(0, 0.46)]];
    case 10: return [[P(-0.18, -0.46), P(-0.18, 0.46)], [P(0.18, -0.46), P(0.18, 0.46)]];
    case 11: return [[P(0.2, -0.46), P(-0.2, -0.46), P(-0.2, 0.46), P(0.2, 0.46)]];
    case 12: return [[P(0, -0.46), P(0, 0.46)], [P(-0.4, -0.23), P(0.4, 0.23)], [P(-0.4, 0.23), P(0.4, -0.23)]];
    case 13: return [circlePts(cx, cy, 0.42 * s, mirror > 0 ? 50 : 230, mirror > 0 ? 310 : 490, 9)];
    case 14: return [pip(-0.34, 0.2), pip(0, -0.2), pip(0.34, 0.2)];
    case 15: return [[P(-0.44, 0.42), P(-0.44, 0.12), P(-0.12, 0.12), P(-0.12, -0.16), P(0.2, -0.16), P(0.2, -0.44), P(0.44, -0.44)]];
    case 16: return [[P(-0.36, -0.36), P(0.36, -0.36), P(0.36, 0.36), P(-0.36, 0.36), P(-0.36, -0.36)]];
    case 17: return [[P(0, -0.44), P(0, 0.44)], [P(-0.44, 0), P(0.44, 0)]];
    default: return [[P(0, 0.46), P(0, -0.42)], [P(-0.3, -0.12), P(0, -0.44), P(0.3, -0.12)]];
  }
}
/** How often each mark is cut: some are as common as letters, some rare. */
const KINDS = [0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 3, 3, 3, 3, 4, 4, 5, 5, 5, 5, 6, 6, 7, 7, 7, 8, 8, 9, 9, 9, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13, 13, 14, 15, 16, 16, 17, 17, 18];

/** 0: still gilt. 1: emptied some while ago. 2: emptied this moment, its moth just above. */
type State = 0 | 1 | 2;
interface Mark { x: number; y: number; kind: number; state: State; strokes: Pt[][] }

/* ───────────── moths ───────────── */

/** A moth's right wings, seen from above, head up; half its span is 1. */
const FORE: Pt[] = [pt(0.05, -0.2), pt(0.3, -0.36), pt(0.68, -0.44), pt(0.97, -0.38), pt(0.93, -0.18), pt(0.72, 0.03), pt(0.38, 0.11), pt(0.06, 0.07)];
const HIND: Pt[] = [pt(0.05, 0.03), pt(0.33, 0.06), pt(0.62, 0.17), pt(0.64, 0.37), pt(0.44, 0.53), pt(0.18, 0.5), pt(0.05, 0.3)];

interface MothSpec { x: number; y: number; s: number; a: number; open: number; kind: number }
interface MothInk { wing: string; hair: string; mark: string; margin: string; body: string }

/** A moth in flight: its wings in gilt (laid by the caller), the mark it was on each forewing. */
function moth(m: MothSpec, r: Rand): MothInk {
  const c = Math.cos(m.a * RAD);
  const sn = Math.sin(m.a * RAD);
  const T = (px: number, py: number): Pt => {
    const qx = px * m.open * m.s;
    const qy = py * m.s;
    return pt(m.x + qx * c - qy * sn, m.y + qx * sn + qy * c);
  };
  // A moth is small: its wings are drawn to a tenth of a unit, which is past what the eye can find.
  const wingD = (shape: Pt[], side: 1 | -1) => rel1(spline([...shape, shape[0]].map((p) => T(p.x * side, p.y + jit(r) * 0.02)), 2), true);
  const wing = wingD(FORE, 1) + wingD(FORE, -1) + wingD(HIND, 1) + wingD(HIND, -1);
  let mark = '';
  for (const side of [1, -1] as const) {
    for (const s of glyph(m.kind, 0.55 * side, -0.15, 0.4, side)) mark += rel1(s.map((p) => T(p.x, p.y)));
  }
  let hair = '';
  let margin = '';
  for (const side of [1, -1] as const) {
    if (m.s > 2.3) hair += rel1([T(0.07 * side, -0.06), T(0.6 * side, -0.33), T(0.92 * side, -0.32)]) + rel1([T(0.07 * side, 0.0), T(0.62 * side, 0.02)]);
    // Antennae.
    hair += rel1([T(0.03 * side, -0.37), T(0.15 * side, -0.62), T(0.3 * side, -0.74)]);
    // The dark border along each forewing's outer margin, which every moth in the book has.
    margin += rel1([T(0.95 * side, -0.35), T(0.87 * side, -0.15), T(0.72 * side, 0.01)]);
  }
  // The body, a spindle from the head to the tip of the abdomen.
  const mid = T(0, 0.05);
  const len = 0.42 * m.s;
  const phi = m.a + 90;
  const dx = Math.cos(phi * RAD) * len;
  const dy = Math.sin(phi * RAD) * len;
  const w = 0.12 * m.s;
  const body = `M${n2(mid.x - dx)} ${n2(mid.y - dy)}a${n2(len)} ${n2(w)} ${n2(phi)} 1 0 ${n2(2 * dx)} ${n2(2 * dy)}a${n2(len)} ${n2(w)} ${n2(phi)} 1 0 ${n2(-2 * dx)} ${n2(-2 * dy)}Z`;
  return { wing, hair, mark, margin, body };
}

/**
 * Moths printed together: paper, then the gilt laid by hand a little out of register, then the ink.
 * The wings are written once and printed three times. `id` names them, unique to the call.
 */
function printMoths(list: MothSpec[], r: Rand, accent: string, id: string): string {
  const parts = list.map((m) => moth(m, r));
  const use = (more: string) => `<use href="#§${id}"${more}/>`;
  return (
    `<defs><path id="§${id}" d="${parts.map((p) => p.wing).join('')}"/></defs>` +
    use(` fill="${PAPER}" stroke="${PAPER}" stroke-width="1.1" stroke-linejoin="round"`) +
    use(` fill="${accent}" opacity="0.62" transform="translate(0.25 -0.2)"`) +
    use(` fill="none" stroke="${LAC}" stroke-width="0.3" stroke-linejoin="round"`) +
    lines(parts.map((p) => p.hair).join(''), 0.18) +
    lines(parts.map((p) => p.margin).join(''), 0.42) +
    lines(parts.map((p) => p.mark).join(''), 0.32) +
    solid(parts.map((p) => p.body).join(''))
  );
}

/**
 * A straight board of wood from a to b: paper, a few lines along its length crowded toward the side
 * away from the light, a thin edge on the lit side and a heavy one on the other.
 */
function plank(a: Pt, b: Pt, w: number, shade: number, r: Rand): string {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const l = Math.hypot(dx, dy) || 1;
  const nx = (-dy / l) * (w / 2);
  const ny = (dx / l) * (w / 2);
  // The side whose normal points up and to the left faces the window.
  const plusLit = nx + ny * 0.6 < 0;
  const at = (f: number, t: number) => {
    const k = plusLit ? 1 - 2 * f : 2 * f - 1;
    return pt(a.x + dx * t + nx * k, a.y + dy * t + ny * k);
  };
  const shape = [at(0, 0), at(0, 1), at(1, 1), at(1, 0)];
  let hatch = '';
  const count = Math.max(1, Math.round((w / 0.8) * (0.4 + shade)));
  for (let i = 0; i < count; i++) {
    const f = 1 - ((i + 0.7) / (count + 0.4)) * 0.8;
    hatch += poly1([at(f, 0.03 + r() * 0.05), at(f + jit(r) * 0.04, 0.5), at(f, 0.92 + r() * 0.06)]);
  }
  return `<path d="${poly(shape, true)}" fill="${PAPER}"/>` + lines(hatch, 0.3) +
    rule([shape[0], shape[1]], 0.4) + rule([shape[3], shape[2]], 0.8);
}

/* ───────────── the plate ───────────── */

export const plate: PlateDef | null = {
  accent: 'gilt',
  note: { x: IMG.x + 3, y: IMG_B + 14, rotate: -1.1 },
  draftNote: '~~Unreadable.~~ Perfectly legible. Means nothing.',
  draw(r: Rand, accent: string) {
    let out = '';

    // ── The antiquarian first, though he is drawn last: his hands decide where the glass is.
    const who = posed({ x: READER.x, y: LAD_T, h: READER.h, face: -1, lean: READER.lean, hat: 'bald', beard: true, light: -1, far: [pt(0.16, 0.02), pt(0.31, -0.07)], near: [pt(0.03, 0.16), pt(0.06, 0.23)] }, sub(r));
    const HANDLE_A = 28 * RAD;
    const LR = 8.4;
    const LENS = pt(who.far.x - Math.cos(HANDLE_A) * (7 + LR), who.far.y - Math.sin(HANDLE_A) * (7 + LR));

    // ── The marks. The rows nearest the top were emptied first; the two in the middle are going now.
    const marks: (Mark | null)[][] = [];
    const lensRow = Math.round((LENS.y - ROW0) / PITCH_Y);
    const lensCol = Math.round((LENS.x - COL0) / PITCH_X);
    const vacated = new Set(['6,0', '6,2', '7,1', '7,4']);
    for (let ri = 0; ri < ROWS; ri++) {
      const row: (Mark | null)[] = [];
      const y = ROW0 + ri * PITCH_Y;
      const last = ri === ROWS - 1 ? 4 : COLS;
      for (let ci = 0; ci < COLS; ci++) {
        const key = `${ri},${ci}`;
        if (ci >= last || (r() < 0.07 && !vacated.has(key))) { row.push(null); continue; }
        let x = COL0 + ci * PITCH_X + jit(r) * 0.25;
        let yy = y + jit(r) * 0.2;
        let kind = KINDS[Math.floor(r() * KINDS.length)];
        let state: State = ri < 6 ? 1 : ri < 8 ? (r() < 0.55 ? 1 : 0) : ri === 8 && r() < 0.3 ? 1 : 0;
        if (vacated.has(key)) state = 2;
        if (ri === lensRow && ci === lensCol) { x = LENS.x; yy = LENS.y; kind = 3; state = 1; }
        const mirror = r() < 0.5 ? 1 : -1;
        row.push({ x, y: yy, kind, state, strokes: glyph(kind, x, yy, GLYPH, mirror) });
      }
      marks.push(row);
    }
    const markAt = (x: number, y: number): { d: number; m: Mark } | null => {
      const ri = Math.round((y - ROW0) / PITCH_Y);
      const ci = Math.round((x - COL0) / PITCH_X);
      if (ri < 0 || ri >= ROWS || ci < 0 || ci >= COLS) return null;
      const m = marks[ri][ci];
      if (!m || Math.abs(x - m.x) > 3.3 || Math.abs(y - m.y) > 3.3) return null;
      return { d: strokeD(x, y, m.strokes), m };
    };
    // The board in the lunette, in relief.
    const boardStrokes: Pt[][] = [];
    for (let k = 0; k < 3; k++) {
      const h = 5.2 * (1 - k / 3);
      boardStrokes.push([pt(BOARD.x - h, BOARD.y - h), pt(BOARD.x + h, BOARD.y - h), pt(BOARD.x + h, BOARD.y + h), pt(BOARD.x - h, BOARD.y + h), pt(BOARD.x - h, BOARD.y - h)]);
    }
    boardStrokes.push([pt(BOARD.x, BOARD.y - 5.2), pt(BOARD.x, BOARD.y - 1.73)], [pt(BOARD.x, BOARD.y + 1.73), pt(BOARD.x, BOARD.y + 5.2)], [pt(BOARD.x - 5.2, BOARD.y), pt(BOARD.x - 1.73, BOARD.y)], [pt(BOARD.x + 1.73, BOARD.y), pt(BOARD.x + 5.2, BOARD.y)]);

    // ── The stone itself: black, polished, a little mottled, its head and its left edge in the light.
    const mottle = noise2(Math.floor(r() * 1e6), 7);
    const stone = (x: number, y: number) => {
      let v = 0.72 + 0.12 * smooth(62, 96, x) - 0.3 * (1 - smooth(S_FL, S_FL + 7, x));
      v += (mottle(x, y) - 0.5) * 0.1;
      v -= 0.12 * (1 - smooth(ARCH_C.y - ARCH_RY, ARCH_C.y + 12, y));
      return v;
    };
    const panelEdge = (x: number, y: number) => {
      if (x < PANEL.l - 0.6 || x > PANEL.r + 0.6 || y < PANEL.t - 0.6 || y > PANEL.b + 0.6) return 9;
      return Math.min(Math.abs(x - PANEL.l), Math.abs(x - PANEL.r), Math.abs(y - PANEL.t), Math.abs(y - PANEL.b));
    };
    const inLens = (x: number, y: number) => (x - LENS.x) ** 2 + (y - LENS.y) ** 2 < (LR + 0.9) ** 2;
    const faceTone = (x: number, y: number) => {
      if (!inFace(x, y) || inLens(x, y)) return 0;
      let v = stone(x, y);
      if (panelEdge(x, y) < 0.3) v *= 0.25;
      if (y < PANEL.t - 1 && strokeD(x, y, boardStrokes) < 0.42) return 0;
      // A cut still gilt, or emptied this moment, is left bare; the long-emptied ones are drawn after.
      const hit = markAt(x, y);
      if (hit && hit.m.state !== 1 && hit.d < CUT) return 0;
      return v;
    };

    // ── The wall: upright lines, darker under the cornice and into the far corner; the stele's shadow;
    // below the rail, sunk panels.
    const wallShadow = inPoly(FACE.map((p) => pt(p.x + 8, p.y + 5)));
    const plaster = noise2(Math.floor(r() * 1e6), 40);
    const panels: [number, number][] = [[IMG.x + 2.5, 37], [110.5, 147], [151.5, IMG_R + 6]];
    const PAN_T = DADO + 4.6;
    const PAN_B = WALL_FOOT - 7.6;
    const inPanel = (x: number, y: number) => y > PAN_T && y < PAN_B && panels.some(([a, b]) => x > a && x < b);
    // The side window's light lies on the far wall in a slanted patch, and the reader's shadow is in it,
    // glass and all; the glass throws a ring with the light still in the middle of it.
    const PATCH = [pt(118.5, 36.5), pt(193, 32.5), pt(201, 132.5), pt(127, 136.5)];
    const inPatch = inPoly(PATCH);
    const patchDepth = (x: number, y: number) => (inPatch(x, y) ? Math.min(...PATCH.map((a, i) => segD(x, y, a, PATCH[(i + 1) % 4]))) : 0);
    const SH = pt(57, 4);
    // His coat, laid out the way the figure lays it: a frame leaning from the hip.
    const lean = READER.lean * RAD;
    const L = (px: number, py: number, bend = true) => {
      let qx = px;
      let qy = py;
      if (bend && py < -0.47) {
        const oy = py + 0.47;
        qx = px * Math.cos(lean) - oy * Math.sin(-lean);
        qy = -0.47 + px * Math.sin(-lean) + oy * Math.cos(lean);
      }
      return pt(READER.x - qx * READER.h, LAD_T + qy * READER.h);
    };
    const inCoat = inPoly(spline([L(-0.03, -0.855), L(-0.07, -0.8), L(-0.085, -0.66), L(-0.075, -0.48), L(-0.12, -0.13, false), L(-0.04, -0.113, false), L(0.05, -0.119, false), L(0.11, -0.139, false), L(0.072, -0.49), L(0.078, -0.67), L(0.055, -0.79), L(0.034, -0.85), L(-0.03, -0.855)], 3));
    const nose = pt(who.head.x - 3.9, who.head.y + 0.6);
    const beard = pt(who.head.x - 1.6, who.head.y + 3.2);
    const inReader = (x: number, y: number) =>
      Math.hypot(x - who.head.x, y - who.head.y) < 3.7 ||
      Math.hypot(x - nose.x, y - nose.y) < 1.1 ||
      Math.hypot(x - beard.x, y - beard.y) < 2.1 ||
      inCoat(x, y) ||
      (y > LAD_T - 10 && y < LAD_T && Math.abs(x - READER.x) < 3.2) ||
      segD(x, y, L(-0.045, -0.78), who.far) < 1.8 ||
      segD(x, y, who.far, pt(LENS.x + Math.cos(HANDLE_A) * LR, LENS.y + Math.sin(HANDLE_A) * LR)) < 1.0 ||
      Math.abs(Math.hypot(x - LENS.x, y - LENS.y) - LR) < 1.3 ||
      segD(x, y, L(0.04, -0.775), who.near) < 1.8 ||
      Math.hypot((x - (who.near.x - 1)) / 7.4, (y - (who.near.y - 4.6)) / 4.4) < 1;
    const wallTone = (x: number, y: number) => {
      if (y > WALL_FOOT - 4.2 || y < CORNICE || inStele(x, y)) return 0;
      let v = 0.09 + 0.25 * (1 - smooth(IMG.x, 128, x)) + 0.17 * (1 - smooth(CORNICE, CORNICE + 26, y)) + 0.05 * smooth(160, IMG_R, x);
      v += (plaster(x, y) - 0.5) * 0.06;
      v = Math.max(v, 0.08);
      if (y > DADO + 2.8) v = inPanel(x, y) ? v + 0.16 : v - 0.02;
      if (wallShadow(x, y)) v = Math.max(v, 0.44 + 0.1 * smooth(80, 170, y));
      return v * (1 - 0.9 * smooth(0, 3, patchDepth(x, y)));
    };
    out += toneLines(box(IMG.x - 1, CORNICE, IMG_R + 1, WALL_FOOT - 4.2), 90, 1.7, wallTone, { r: sub(r), wave: 0.18, step: 1.2 });
    // His shadow is cut finer than the wall, so that its edge is a clean one.
    const shadowTone = (x: number, y: number) => (patchDepth(x, y) > 1.4 && inReader(x - SH.x, y - SH.y) ? 0.42 : 0);
    out += toneLines(box(126, 60, IMG_R + 1, 142), 90, 0.9, shadowTone, { r: sub(r), wave: 0, step: 0.3 });
    // The panels' mouldings: shadow along the top and the left of each, light along the bottom and right.
    let panelDark = '';
    let panelLit = '';
    for (const [a, b] of panels) {
      panelDark += `M${n2(a)} ${n2(PAN_B)}V${n2(PAN_T)}H${n2(b)}`;
      panelLit += `M${n2(a + 0.8)} ${n2(PAN_B - 0.6)}H${n2(b - 0.6)}V${n2(PAN_T + 0.8)}`;
    }
    out += lines(panelDark, 0.55) + lines(panelLit, 0.4, PAPER);
    // The cornice, the rail, the skirting.
    out += toneRows(rowsBetween(IMG.y, CORNICE - 0.6, 0.9, 0.9), IMG.x - 1, IMG_R + 1, (_x, y) => (y < 22.4 ? 0.55 : y < 24.6 ? 0.14 : 0.42), { r: sub(r), step: 1.2 });
    let dentils = '';
    for (let x = IMG.x + 1; x < IMG_R; x += 3.1) dentils += `M${n2(x)} 22.9V25.6`;
    out += lines(dentils, 1.0);
    out += rule([pt(IMG.x - 1, CORNICE), pt(IMG_R + 1, CORNICE)], 1.3);
    let rail = '';
    let railThin = '';
    for (const [a, b] of [[IMG.x - 1, S_FL - 0.5], [S_FR + SIDE_DX, IMG_R + 1]] as const) {
      rail += `M${n2(a)} ${DADO}H${n2(b)}`;
      railThin += `M${n2(a)} ${DADO + 2.6}H${n2(b)}`;
    }
    out += lines(rail, 1.1) + lines(railThin, 0.35);
    out += toneLines(box(IMG.x - 1, WALL_FOOT - 4.2, IMG_R + 1, WALL_FOOT), 90, 0.9, () => 0.42, { r: sub(r) });
    out += rule([pt(IMG.x - 1, WALL_FOOT), pt(IMG_R + 1, WALL_FOOT)], 1.2);
    out += lines(`M${IMG.x - 1} ${WALL_FOOT - 4.2}H${IMG_R + 1}`, 0.5);

    // ── The floor: flags of stone, pale, darker toward us and in the shadows.
    const stepPoly = (b: typeof UP) => [pt(b.l, b.b), pt(b.l, b.t), pt(b.l + DEPTH.x, b.t + DEPTH.y), pt(b.r + DEPTH.x, b.t + DEPTH.y), pt(b.r + DEPTH.x, b.b + DEPTH.y), pt(b.r, b.b)];
    const inUp = inPoly(stepPoly(UP));
    const inLow = inPoly(stepPoly(LOW));
    const plinthShadow = inPoly([pt(LOW.r, LOW.b), pt(LOW.r + DEPTH.x, LOW.b + DEPTH.y), pt(LOW.r + 24, LOW.b - 1), pt(LOW.r + 16, LOW.b + 3.6)]);
    const floorTone = (x: number, y: number) => {
      if (inLow(x, y) || inUp(x, y)) return 0;
      let v = 0.08 + 0.24 * smooth(188, IMG_B, y);
      if (plinthShadow(x, y)) v += 0.42;
      return v;
    };
    out += toneRows(rowsBetween(WALL_FOOT + 0.9, IMG_B + 1, 1.0, 2.3, sub(r)), IMG.x - 1, IMG_R + 1, floorTone, { r: sub(r), step: 0.9 });
    // Joints between the flags: some running away to the far wall, a few across.
    let joints = '';
    for (let x0 = 0; x0 < 200; x0 += 19) {
      const end = pt(VP.x + (x0 - VP.x) * ((IMG_B + 2 - HORIZON) / (WALL_FOOT - HORIZON)), IMG_B + 2);
      joints += `M${n2(x0)} ${WALL_FOOT + 0.6}L${n2(end.x)} ${n2(end.y)}`;
    }
    for (const y of [188, 198.5, 213]) joints += `M${IMG.x - 1} ${y}H${IMG_R + 1}`;
    out += lines(joints, 0.26, LAC, ' opacity="0.5"');
    // The shadows of the steps' legs, thrown along the floor away from the window.
    for (const [foot, len] of [[STILE_L[1], 17], [STILE_R[1], 18], [BACK_LEG[1], 15]] as const) {
      out += longShadow(pt(foot.x + 0.6, foot.y + 0.2), pt(foot.x + len, foot.y + len * 0.16), 2.4, sub(r), 0.62);
    }

    // ── The plinth: two plain steps of pale stone, and the museum's card.
    const step = (b: typeof UP, sideTone: number) => {
      const front = [pt(b.l, b.b), pt(b.l, b.t), pt(b.r, b.t), pt(b.r, b.b)];
      const top = [pt(b.l, b.t), pt(b.l + DEPTH.x, b.t + DEPTH.y), pt(b.r + DEPTH.x, b.t + DEPTH.y), pt(b.r, b.t)];
      const side = [pt(b.r, b.t), pt(b.r + DEPTH.x, b.t + DEPTH.y), pt(b.r + DEPTH.x, b.b + DEPTH.y), pt(b.r, b.b)];
      let s = `<path d="${poly([...front, ...side], true)}" fill="${PAPER}"/>`;
      const inFront = inPoly(front);
      const inS = inPoly(side);
      s += toneLines(box(b.l - 1, b.t - 1, b.r + 1, b.b + 1), 0, 0.95, (x, y) => (inFront(x, y) ? 0.1 + 0.14 * smooth(b.l, b.r, x) + 0.1 * smooth(b.t, b.b, y) : 0), { r: sub(r) });
      s += toneLines(box(b.r - 0.5, b.t + DEPTH.y - 0.5, b.r + DEPTH.x + 0.5, b.b + 0.5), 90, 0.7, (x, y) => (inS(x, y) ? sideTone : 0), { r: sub(r) });
      s += rule([...top, top[0]], 0.55);
      s += rule([pt(b.l, b.t), pt(b.l, b.b), pt(b.r, b.b), pt(b.r + DEPTH.x, b.b + DEPTH.y), pt(b.r + DEPTH.x, b.t + DEPTH.y)], 0.8);
      s += lines(`M${n2(b.r)} ${n2(b.t)}V${n2(b.b)}`, 0.45);
      return s;
    };
    out += step(LOW, 0.62);

    // ── The stele's side, in its own shadow.
    out += toneLines(box(S_SR - 1, ARCH_C.y - ARCH_RY - 1, S_FR + SIDE_DX + 1, S_FOOT + 1), 90, 0.7, (x, y) => (inSide(x, y) && !inFace(x, y) ? 0.8 + 0.12 * smooth(60, 160, y) : 0), { r: sub(r) });

    // ── The gold, laid by hand into every cut that still has it, a little outside the lines.
    let gilt = '';
    for (const row of marks) for (const m of row) if (m && m.state === 0) gilt += m.strokes.map((s) => poly(s)).join('');
    out += lines(gilt, 1.55, accent, ' opacity="0.75"');

    // ── The face, toned in level lines, its cuts left bare.
    out += toneLines(box(S_FL - 1, ARCH_C.y - ARCH_RY - 1, S_FR + 1, S_FOOT + 1), 0, 1.0, faceTone, { r: sub(r), wave: 0.08, step: 0.6 });
    // The cuts emptied some while ago: still there, still sharp, the dust already in them.
    let faint = '';
    for (const row of marks) for (const m of row) if (m && m.state === 1 && !inLens(m.x, m.y)) faint += m.strokes.map((st) => poly1(st)).join('');
    out += lines(faint, 0.55, PAPER, ' opacity="0.55"');
    // The relief's shadow, and the floor of each cut just emptied, still clean.
    out += lines(boardStrokes.map((s) => poly(s.map((p) => pt(p.x + 0.4, p.y + 0.45)))).join(''), 0.3, LAC, ' opacity="0.8"');
    let cutShadow = '';
    for (const row of marks) for (const m of row) if (m && m.state === 2) cutShadow += m.strokes.map((s) => poly(s.map((p) => pt(p.x - 0.18, p.y - 0.22)))).join('');
    out += lines(cutShadow, 0.2, LAC, ' opacity="0.75"');
    // The outline: heavy on the shadow side, the broken shoulder ragged.
    out += solid(pen([...ARCH.slice(0, 13)], 0.8, { profile: EVEN, min: 0.6, r }));
    out += solid(pen([pt(S_FL, S_FOOT), ARCH[0]], 0.7, { profile: EVEN, straight: true, min: 0.6, r }));
    out += solid(pen([...SIDE_OUT, pt(S_FR + SIDE_DX, S_FOOT - 1.4)], 1.5, { profile: EVEN, min: 0.6, r }));
    out += lines(poly([...ARCH_R, pt(S_FR, S_FOOT)]), 0.5);
    out += lines(poly(ARCH.slice(1, 8).map((p) => pt(p.x + 0.6, p.y + 0.8))), 0.25, PAPER);

    out += step(UP, 0.6);
    // The museum's card, pinned to the plinth. Whatever else has happened, the stone is still inscribed.
    out += `<rect x="61.6" y="172.2" width="17.6" height="5.4" fill="${PAPER}" stroke="${LAC}" stroke-width="0.4"/>`;
    out += `<text x="70.4" y="175" text-anchor="middle" font-family="IM Fell English, serif" font-size="2.5" letter-spacing="0.35" fill="${LAC}">INSCRIBED</text>`;
    out += lines(`M64.4 176.4h12`, 0.2, LAC, ' opacity="0.6"');

    // ── The rope that barred the public, unhooked to let the steps in, and left on the floor.
    const postX = 24;
    out += solid(`M${postX - 3.6} 208.2q3.6 -2.6 7.2 0q-3.6 1.5 -7.2 0Z`);
    out += solid(pen([pt(postX, 207.4), pt(postX, 186.5)], 1.3, { profile: EVEN, straight: true, min: 0.8, r }));
    out += solid(disc(postX, 185.2, 1.45));
    out += lines(`M${postX - 0.4} 184.4l0.3 -0.3`, 0.35, PAPER);
    const rope = spline([pt(postX + 0.8, 188.4), pt(37, 196.6), pt(52, 203.8), pt(67, 208.6), pt(81, 210.9), pt(93, 211.4)], 4);
    out += solid(pen(rope, 1.7, { profile: (t) => Math.min(1, t * 14, (1 - t) * 30), min: 0.6, r }));
    out += lines(poly(rope.slice(1, -2).map((p) => pt(p.x, p.y - 0.45))), 0.3, PAPER, ' opacity="0.8"');
    out += lines(`M93 211.4q2.6 -0.4 2.8 -2.1q0 -1.3 -1.3 -1.1`, 0.55);

    // ── The moths: four lifting out of cuts emptied this moment, the rest going up the wall.
    const stream: MothSpec[] = [];
    const lifts: [number, number, number, number, number][] = [[0.7, -3.6, 2.1, -12, 0.45], [1.0, -3.9, 2.2, 18, 0.62], [-0.4, -3.4, 2.0, -5, 0.3], [0.8, -3.7, 2.1, 25, 0.5]];
    for (const key of vacated) {
      const [ri, ci] = key.split(',').map(Number);
      const m = marks[ri][ci];
      if (!m) continue;
      const [dx, dy, s, a, open] = lifts[stream.length];
      stream.push({ x: m.x + dx, y: m.y + dy, s, a, open, kind: m.kind });
    }
    // The rest go up the stone past the glass, over the reader's head (he does not look up) and away
    // across the pale wall, loosening as they go.
    const way = resample(spline([pt(66, 104), pt(59, 92), pt(57, 79), pt(61, 66), pt(72, 55.5), pt(90, 50), pt(110, 50.5), pt(131, 47), pt(152, 43), pt(171, 40), pt(193, 37.5)], 8), 90);
    const along: [number, number, number, number][] = [
      [0.02, 1.5, 0.45, -10], [0.05, -2.5, 0.6, 12], [0.08, 3.2, 0.75, -20], [0.11, -0.8, 0.9, 25], [0.15, 4.0, 0.55, -8], [0.19, -3.5, 1.0, 18],
      [0.24, 1.8, 0.7, -25], [0.29, -4.8, 0.85, 8], [0.34, 3.5, 0.6, -15], [0.4, -2.0, 1.0, 20], [0.46, 5.5, 0.75, -10], [0.52, -4.5, 0.9, 28],
      [0.58, 2.0, 0.55, -20], [0.65, -6.5, 1.0, 10], [0.72, 6.0, 0.8, -28], [0.79, -3.0, 0.95, 15], [0.87, 7.5, 0.65, -12], [0.94, -5.0, 0.9, 22],
    ];
    for (const [t, off, open, da] of along) {
      const i = Math.min(way.length - 2, Math.round(t * (way.length - 1)));
      const p = way[i];
      const q = way[i + 1];
      const tx = q.x - p.x;
      const ty = q.y - p.y;
      const l = Math.hypot(tx, ty) || 1;
      const heading = (Math.atan2(tx, -ty) * 180) / Math.PI;
      stream.push({ x: p.x - (ty / l) * off, y: p.y + (tx / l) * off, s: 2.3 + 1.3 * t + jit(r) * 0.15, a: heading + da, open, kind: KINDS[Math.floor(r() * KINDS.length)] });
    }
    // Two that have gone their own way.
    stream.push({ x: 41, y: 41, s: 2.7, a: -55, open: 0.6, kind: 0 }, { x: 147, y: 68, s: 2.9, a: 62, open: 0.85, kind: 5 });
    out += printMoths(stream, sub(r), accent, 'ms');

    // ── The library steps: a leg behind and the post, the treads, the stiles, the platform.
    out += plank(BACK_LEG[0], BACK_LEG[1], 2.3, 0.4, sub(r));
    out += plank(pt(POST.x - 0.5, LAD_T + 0.5), pt(POST.x, POST.top + 1.5), 1.9, 0.3, sub(r));
    out += solid(disc(POST.x, POST.top, 1.7));
    out += lines(`M${POST.x - 0.8} ${POST.top - 0.6}l0.5 -0.5`, 0.4, PAPER);
    for (const y of [151, 165, 179]) {
      const t = (y - STILE_L[0].y) / (STILE_L[1].y - STILE_L[0].y);
      const a = lerp(STILE_L[0], STILE_L[1], t);
      const b = lerp(STILE_R[0], STILE_R[1], t);
      const top = [pt(a.x, y), pt(a.x + 2.3, y - 2.2), pt(b.x + 2.3, y - 2.2), pt(b.x, y)];
      out += `<path d="${poly(top, true)}" fill="${PAPER}"/>` + rule([...top, top[0]], 0.4);
      out += plank(pt(a.x, y + 1), pt(b.x, y + 1), 2.0, 0.22, sub(r));
    }
    out += plank(STILE_L[0], STILE_L[1], 2.8, 0.28, sub(r)) + plank(STILE_R[0], STILE_R[1], 2.8, 0.38, sub(r));
    const plat = [pt(103, LAD_T), pt(105.6, LAD_T - 1.7), pt(128.4, LAD_T - 1.7), pt(126, LAD_T)];
    out += `<path d="${poly(plat, true)}" fill="${PAPER}"/>` + rule([...plat, plat[0]], 0.45);
    out += plank(pt(103, LAD_T + 1.3), pt(126, LAD_T + 1.3), 2.6, 0.32, sub(r));

    // ── The glass: what it shows is the stone at twice the size, and the cut in it, quite empty.
    const M = 1.9;
    const lensTone = (x: number, y: number) => {
      const dx = x - LENS.x;
      const dy = y - LENS.y;
      if (dx * dx + dy * dy > (LR - 0.5) ** 2) return 0;
      const px = LENS.x + dx / M;
      const py = LENS.y + dy / M;
      const hit = markAt(px, py);
      if (hit && hit.d < CUT) return 0;
      return stone(px, py) - 0.1;
    };
    out += `<circle cx="${n2(LENS.x)}" cy="${n2(LENS.y)}" r="${LR}" fill="${PAPER}"/>`;
    out += toneLines(box(LENS.x - LR, LENS.y - LR, LENS.x + LR, LENS.y + LR), 0, 0.8 * M, lensTone, { r: sub(r), wave: 0.1 });
    // Inside the big cut, the shadow of its upper wall: a groove, and nothing in it.
    const big = glyph(3, LENS.x, LENS.y, GLYPH * M);
    out += lines(big.map((s) => poly(s.map((p) => pt(p.x - 0.42, p.y - 0.4)))).join(''), 0.45, LAC, ' opacity="0.85"');
    // A glint on the glass, and the brass rim.
    out += lines(curve(circlePts(LENS.x, LENS.y, LR - 1.6, 200, 250, 6)), 0.7, PAPER, ' opacity="0.95"');
    out += solid(pen(circlePts(LENS.x, LENS.y, LR + 0.3, 0, 360, 36), 1.5, { profile: EVEN, min: 0.85, r }));
    out += lines(curve(circlePts(LENS.x, LENS.y, LR - 0.5, 0, 360, 30)), 0.25);
    // The handle, turned, running down to his hand.
    const hx = Math.cos(HANDLE_A);
    const hy = Math.sin(HANDLE_A);
    const rim = pt(LENS.x + hx * (LR + 0.8), LENS.y + hy * (LR + 0.8));
    out += solid(pen([rim, pt(rim.x + hx * 2.2, rim.y + hy * 2.2)], 1.1, { profile: EVEN, straight: true, r }));
    out += solid(pen([pt(rim.x + hx * 2, rim.y + hy * 2), pt(who.far.x + hx * 1.5, who.far.y + hy * 1.5)], 1.9, { profile: (t) => 0.8 + 0.2 * Math.sin(t * Math.PI * 3) ** 2, min: 0.7, straight: true, r }));

    // ── The antiquarian, and his spectacles.
    out += who.markup;
    const eye = pt(who.head.x - 1.7, who.head.y - 0.6);
    out += `<circle cx="${n2(eye.x)}" cy="${n2(eye.y)}" r="1.0" fill="none" stroke="${LAC}" stroke-width="0.32"/>`;
    out += lines(`M${n2(eye.x + 0.95)} ${n2(eye.y)}L${n2(who.head.x + 1.3)} ${n2(who.head.y - 0.8)}`, 0.24);

    // ── His notebook, open, blank. The one mark it had is leaving.
    const nb = who.near;
    const tilt = -12 * RAD;
    const K = 1.15;
    const C = pt(nb.x - 0.96, nb.y - 4.5);
    const B = (u: number, v: number): Pt => pt(C.x + K * (u * Math.cos(tilt) - v * Math.sin(tilt)), C.y + K * (u * Math.sin(tilt) + v * Math.cos(tilt)));
    const cover = [B(-5.9, -2.7), B(0, -3.4), B(5.9, -2.7), B(5.9, 4.1), B(0, 3.5), B(-5.9, 4.1)];
    out += solid(poly(cover, true));
    const leftPage = spline([B(-5.4, -3.0), B(-2.6, -3.5), B(-0.2, -3.2)], 3).concat(spline([B(-0.2, 3.1), B(-2.6, 3.4), B(-5.4, 3.5)], 3));
    const rightPage = spline([B(0.2, -3.2), B(2.6, -3.5), B(5.4, -3.0)], 3).concat(spline([B(5.4, 3.5), B(2.6, 3.4), B(0.2, 3.1)], 3));
    out += `<path d="${poly(leftPage, true)}${poly(rightPage, true)}" fill="${PAPER}" stroke="${LAC}" stroke-width="0.3" stroke-linejoin="round"/>`;
    let rules = '';
    for (let k = 0; k < 4; k++) {
      const v = -1.6 + k * 1.3;
      rules += poly([B(-4.8, v), B(-0.8, v - 0.2)]) + poly([B(0.8, v - 0.2), B(4.8, v)]);
    }
    out += lines(rules, 0.14, LAC, ' opacity="0.4"');
    out += lines(poly([B(0, -3.2), B(0, 3.1)]), 0.3);
    // Where the mark was, the faintest ring.
    const was = B(2.9, 0.3);
    out += lines(poly(circlePts(was.x, was.y, 1.0, 0, 360, 10)) + `M${n2(was.x)} ${n2(was.y)}h0.01`, 0.18, LAC, ' opacity="0.45"');
    // His thumb on the foot of the page.
    const thumb = B(0.9, 3.0);
    out += `<ellipse cx="${n2(thumb.x)}" cy="${n2(thumb.y)}" rx="1.15" ry="0.7" transform="rotate(-25 ${n2(thumb.x)} ${n2(thumb.y)})" fill="${PAPER}" stroke="${LAC}" stroke-width="0.3"/>`;
    const flown = B(1.6, -7.8);
    out += printMoths([{ x: flown.x, y: flown.y, s: 3.0, a: -40, open: 0.8, kind: 1 }], sub(r), accent, 'mn');
    return out;
  },
  over(r: Rand, accent: string) {
    // One has already reached the border and is going over it.
    return printMoths([{ x: 186.3, y: 38.4, s: 3.6, a: 80, open: 0.9, kind: 12 }], r, accent, 'mo');
  },
};
