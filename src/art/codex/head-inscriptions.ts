import { type CodexArt, CX, INK, PIGMENT } from './frame';
import { arcPts, curve, fill, inPoly, lines, n2, pen, poly, pt, rowsBetween, smooth, solid, spline, toneLines, toneRows, wash } from '../ink';
import { sub } from '../motifs';
import { type Pt, type Rand } from '../rough';

/**
 * VII. Inscriptions, Engravings and Services: the cutter's roll. A leather roll laid open on the
 * bench, seen from in front and above: a burin, nine pockets for the punch dies, each pocket stamped
 * with its die's mark so the die goes back where it came from, and a wide pocket for the stencil plate
 * the engravings are laid out with. The far end is still rolled, its ties trailing. One die is out: it
 * stands on a green stone on the steel block, and the hammer comes down on it.
 * Among the dies, a spoon, in a pocket of its own, stamped like the others.
 */

const INK_ = CX.print;
const PAPER = INK.bone;
const FLD = { x0: 30, y0: 5, x1: 530, y1: 115, n: 6 };
const IN = 2.6; // the fine rule, inside the heavy one
const ROLL = { x0: 44, top: 22, fold: 31, strip: 66, bot: 96 };
const CYL = { cx: 384, r: 9 }; // the end still rolled
const SQ = 0.71; // how much depth shortens, seen from in front and above
const BLOCK = { x0: 432, x1: 490, top: 73, front: 93, foot: 101 };
const STONE = { x: 459, y: 83, r: 13 };
const PUNCH_TOP = 51.4;
/** The hammer, raised: turned this far from striking flat, its face this far off the punch's head. */
const SWING = 24;
const GAP = 4.4;

/* ───────────── short path data (as in the other Adept pictures) ───────────── */

/**
 * Path data written short: relative commands, one decimal (each step taken from the rounded point
 * before it, so nothing drifts), no leading zeros, no needless separators or repeated command letters.
 */
function shortPath(d: string): string {
  const tokens = d.match(/[A-Za-z]|-?(?:\d+\.?\d*|\.\d+)(?:e-?\d+)?/g) ?? [];
  const r1 = (v: number) => Math.round(v * 10) / 10;
  const fmt = (v: number) => {
    let n = String(r1(v));
    if (n === '-0') n = '0';
    if (n.startsWith('0.')) n = n.slice(1);
    else if (n.startsWith('-0.')) n = `-${n.slice(2)}`;
    return n;
  };
  const ARITY: Record<string, number> = { M: 2, L: 2, C: 6, Q: 4, H: 1, V: 1, Z: 0, h: 1, v: 1, l: 2, m: 2 };
  let out = '';
  let lastCmd = '';
  let lastNum = '';
  const emit = (letter: string, nums: string[]) => {
    const implied = letter !== 'm' && letter !== 'z' && (letter === lastCmd || (letter === 'l' && lastCmd === 'm'));
    if (!implied) { out += letter; lastNum = ''; }
    for (const n of nums) {
      out += lastNum === '' || n.startsWith('-') || (n.startsWith('.') && lastNum.includes('.')) ? n : ` ${n}`;
      lastNum = n;
    }
    lastCmd = letter;
  };
  let cx = 0;
  let cy = 0;
  let sx = 0;
  let sy = 0;
  let i = 0;
  let cmd = '';
  while (i < tokens.length) {
    if (/[A-Za-z]/.test(tokens[i])) cmd = tokens[i++];
    else if (cmd === 'M') cmd = 'L';
    else if (cmd === 'm') cmd = 'l';
    const n = ARITY[cmd];
    if (n === undefined) return d;
    const v = tokens.slice(i, i + n).map(Number);
    i += n;
    if (cmd === 'Z' || cmd === 'z') { emit('z', []); cx = sx; cy = sy; continue; }
    if (cmd === 'M' || cmd === 'L') {
      const x = r1(v[0]);
      const y = r1(v[1]);
      emit(cmd === 'M' ? 'm' : 'l', [fmt(x - cx), fmt(y - cy)]);
      cx = x;
      cy = y;
      if (cmd === 'M') { sx = x; sy = y; }
    } else if (cmd === 'C' || cmd === 'Q') {
      const p = v.map(r1);
      emit(cmd.toLowerCase(), p.map((q, k) => fmt(q - (k % 2 ? cy : cx))));
      cx = p[p.length - 2];
      cy = p[p.length - 1];
    } else if (cmd === 'H') { const x = r1(v[0]); emit('h', [fmt(x - cx)]); cx = x; }
    else if (cmd === 'V') { const y = r1(v[0]); emit('v', [fmt(y - cy)]); cy = y; }
    else if (cmd === 'h' || cmd === 'v') {
      const raw = Math.abs(v[0]) < 0.05 ? (v[0] < 0 ? '-.01' : '.01') : fmt(v[0]);
      emit(cmd, [raw]);
      if (Math.abs(v[0]) >= 0.05) { if (cmd === 'h') cx = r1(cx + v[0]); else cy = r1(cy + v[0]); }
    } else if (cmd === 'l' || cmd === 'm') {
      const x = r1(cx + v[0]);
      const y = r1(cy + v[1]);
      emit(cmd, [fmt(x - cx), fmt(y - cy)]);
      cx = x;
      cy = y;
      if (cmd === 'm') { sx = x; sy = y; }
    }
  }
  return out;
}
const trim = (s: string) => s.replace(/ d="([^"]*)"/g, (_, d: string) => ` d="${shortPath(d)}"`);

const rule = (a: Pt, b: Pt, w: number, color: string = INK_) => lines(`M${n2(a.x)} ${n2(a.y)}L${n2(b.x)} ${n2(b.y)}`, w, color);
const stroke = (d: string, w: number, color: string = INK_) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linejoin="round"/>`;
const evenodd = (s: string) => s.replace('<path ', '<path fill-rule="evenodd" ');

/* ───────────── the marks on the dies (the stones' inscriptions, on the 24-unit grid) ───────────── */

type Prim = { k: 'L' | 'O' | 'P' | 'C' | 'D' | 'A' | 'F'; p: number[] };
const L = (...p: number[]): Prim => ({ k: 'L', p });
const O = (...p: number[]): Prim => ({ k: 'O', p });
const P = (...p: number[]): Prim => ({ k: 'P', p });
const C = (...p: number[]): Prim => ({ k: 'C', p });
const D = (...p: number[]): Prim => ({ k: 'D', p });
const A = (...p: number[]): Prim => ({ k: 'A', p });
const F = (...p: number[]): Prim => ({ k: 'F', p });
const rays = (r0: number, r1: number, n: number, alt: number): Prim[] =>
  Array.from({ length: n }, (_, i) => {
    const a = ((-90 + (360 * i) / n) * Math.PI) / 180;
    const r = i % 2 ? r1 - alt : r1;
    return L(12 + Math.cos(a) * r0, 12 + Math.sin(a) * r0, 12 + Math.cos(a) * r, 12 + Math.sin(a) * r);
  });

const MARKS: Record<string, Prim[]> = {
  golden: [C(12, 12, 4.4), D(12, 12, 1.5), ...rays(6.6, 10.4, 8, 1.8)],
  ruby: [O(4.5, 20.5, 12, 15.5, 19.5, 20.5), O(6.5, 15.5, 12, 11.5, 17.5, 15.5), O(8.5, 10.8, 12, 8.2, 15.5, 10.8), F(12, 2.6, 13.8, 4.8, 12, 7, 10.2, 4.8)],
  mercury: [C(16.5, 12, 4), D(16.5, 12, 1.2), L(2.5, 8.2, 11, 8.2), L(5, 12, 11.4, 12), L(7.5, 15.8, 11, 15.8)],
  crown: [P(4.5, 18, 4.5, 9.5, 8.3, 13, 12, 5, 15.7, 13, 19.5, 9.5, 19.5, 18), L(3.5, 21, 20.5, 21), D(9.5, 15.6, 1.2), D(14.5, 15.6, 1.2)],
  emerald: [D(12, 12, 2.2), O(3.5, 8.5, 3.5, 3.5, 8.5, 3.5), O(15.5, 3.5, 20.5, 3.5, 20.5, 8.5), O(20.5, 15.5, 20.5, 20.5, 15.5, 20.5), O(8.5, 20.5, 3.5, 20.5, 3.5, 15.5)],
  sapphire: [A(12, 8.6, 4.4, 125, 415), O(9.48, 12.2, 8, 20.5, 16, 20.5, 14.52, 12.2), D(12, 8.6, 1.1)],
  onyx: [C(12, 12, 8.4), D(12, 12, 3.4)],
  magnetic: [L(6, 3, 6, 13), L(18, 3, 18, 13), A(12, 13, 6, 0, 180), L(3.4, 6.5, 8.6, 6.5), L(15.4, 6.5, 20.6, 6.5)],
  jasper: [C(12, 12, 8.2), L(4.4, 9, 19.6, 9), L(4.2, 12, 19.8, 12), L(4.4, 15, 19.6, 15)],
  // Not a die's: the spoon's pocket is stamped with the spoon.
  spoon: [A(12, 7.6, 4.2, 0, 360), O(12, 12.4, 12, 21)],
};

/** A mark laid on a flat surface seen from in front and above: its strokes and its filled dots. */
function markPaths(m: Prim[], cx: number, cy: number, s: number, sq = SQ): { strokes: string; dots: string } {
  const T = (x: number, y: number) => pt(cx + (x - 12) * s, cy + (y - 12) * s * sq);
  let strokes = '';
  let dots = '';
  for (const { k, p } of m) {
    if (k === 'L') strokes += poly([T(p[0], p[1]), T(p[2], p[3])]);
    else if (k === 'O' || k === 'P' || k === 'F') {
      const pts: Pt[] = [];
      for (let i = 0; i < p.length; i += 2) pts.push(T(p[i], p[i + 1]));
      if (k === 'F') dots += poly(pts, true);
      else strokes += poly(pts, k === 'P');
    } else {
      const c = T(p[0], p[1]);
      const rx = p[2] * s;
      const ry = p[2] * s * sq;
      if (k === 'C') strokes += poly(arcPts(c.x, c.y, rx, ry, 0, 360, 14), true);
      else if (k === 'A') strokes += poly(arcPts(c.x, c.y, rx, ry, p[3], p[4], 12), p[4] - p[3] >= 360);
      else dots += poly(arcPts(c.x, c.y, rx, ry, 0, 360, 8), true);
    }
  }
  return { strokes, dots };
}

/** A mark stamped into leather. */
function stamped(m: Prim[], cx: number, cy: number): string {
  const cut = markPaths(m, cx, cy, 0.46);
  return lines(cut.strokes, 0.62, INK_) + solid(cut.dots, INK_);
}

/* ───────────── the roll ───────────── */

type Pocket = { x0: number; x1: number; what: 'burin' | 'die' | 'spoon' | 'empty' | 'plate'; mark?: string; die?: Die };
type Die = { w: number; top: number; flare: number; lean: number; knurl?: boolean; facets?: boolean; ring?: boolean };

const POCKETS: Pocket[] = (() => {
  const out: Pocket[] = [{ x0: 48, x1: 72, what: 'burin' }];
  const row: [Pocket['what'], string, Die?][] = [
    ['die', 'ruby', { w: 6.6, top: 33.4, flare: 1, lean: -0.6, ring: true }],
    ['die', 'mercury', { w: 7, top: 36, flare: 1.5, lean: 0.5 }],
    ['die', 'crown', { w: 6.4, top: 32.4, flare: 0.7, lean: 0 }],
    ['die', 'emerald', { w: 7.2, top: 34.8, flare: 1.3, lean: -0.4, facets: true }],
    ['die', 'sapphire', { w: 6.4, top: 37, flare: 1.1, lean: 0.9 }],
    ['spoon', 'spoon'],
    ['die', 'onyx', { w: 7, top: 33.6, flare: 1.5, lean: -0.3, knurl: true }],
    ['empty', 'golden'],
    ['die', 'magnetic', { w: 6.6, top: 32.8, flare: 0.9, lean: 0.4, ring: true }],
    ['die', 'jasper', { w: 7, top: 35.6, flare: 1.2, lean: -0.7, facets: true }],
  ];
  row.forEach(([what, mark, die], i) => out.push({ x0: 72 + i * 22, x1: 94 + i * 22, what, mark, die }));
  out.push({ x0: 294, x1: 373, what: 'plate' });
  return out;
})();

/** The visible part of a punch die lying in its pocket: head up, face down in the pocket. */
function die(cx: number, v: Die, r: Rand): string {
  const w = v.w;
  const bot = ROLL.strip + 1.5;
  const X = (y: number) => cx + (v.lean * (bot - y)) / (bot - v.top);
  const neck = v.top + 2.8;
  const hw = w / 2 + v.flare;
  const head = [pt(X(neck) - w / 2, neck), pt(X(neck) - hw, v.top + 1.9), ...arcPts(X(v.top), v.top + 1.9, hw, 1.9, 180, 360, 6).slice(1, -1), pt(X(neck) + hw, v.top + 1.9), pt(X(neck) + w / 2, neck)];
  const body = [...head, pt(cx + w / 2, bot), pt(cx - w / 2, bot)];
  let ink = '';
  // Its shadow on the leather, to the right.
  ink += solid(poly([pt(X(neck) + hw - 0.2, v.top + 2), pt(X(neck) + hw + 1.9, v.top + 3.8), pt(cx + w / 2 + 2.3, bot), pt(cx + w / 2, bot)], true), INK_);
  ink += solid(poly(body, true), PAPER);
  // Steel: the side away from the light dark, a bright line down the near side, a reflection at its edge.
  ink += solid(poly([pt(X(neck) + w / 2 - 1.5, neck), pt(X(neck) + w / 2, neck), pt(cx + w / 2, bot), pt(cx + w / 2 - 1.5, bot)], true), INK_);
  ink += lines(`M${n2(X(neck + 1) + w / 2 - 2.6)} ${n2(neck + 1.6)}L${n2(cx + w / 2 - 2.6)} ${n2(bot)}M${n2(X(neck + 1) - w / 2 + 1)} ${n2(neck + 2)}L${n2(cx - w / 2 + 1)} ${n2(bot)}`, 0.3, INK_);
  ink += lines(curve(arcPts(X(v.top), v.top + 2.2, hw - 1, 1.3, 205, 300, 3)), 0.35, INK_);
  if (v.facets) ink += lines(`M${n2(X(neck) - 1.2)} ${n2(neck)}L${n2(cx - 1.2)} ${n2(bot)}`, 0.35, INK_);
  if (v.ring) {
    const y = neck + 5;
    ink += lines(`M${n2(X(y) - w / 2)} ${n2(y)}h${w}M${n2(X(y + 1) - w / 2)} ${n2(y + 1)}h${w}`, 0.45, INK_);
  }
  if (v.knurl) {
    const y0 = neck + 6;
    const k = inPoly([pt(X(y0) - w / 2, y0), pt(X(y0) + w / 2, y0), pt(X(y0 + 7) + w / 2, y0 + 7), pt(X(y0 + 7) - w / 2, y0 + 7)]);
    const box: [number, number, number, number] = [X(y0) - w / 2 - 1, y0 - 1, w + 2, 9];
    ink += lines(fill(k, box, 55, 1.2, { r, jag: 0 }) + fill(k, box, 125, 1.2, { r, jag: 0 }), 0.32, INK_);
  }
  // The burr where the head has spread under the hammer: a dark lip under it.
  ink += solid(poly([pt(X(neck) - hw + 0.6, v.top + 2.1), pt(X(neck) + hw, v.top + 1.9), pt(X(neck) + hw - 0.5, v.top + 2.9), pt(X(neck) - hw + 1.2, v.top + 2.9)], true), INK_);
  ink += stroke(poly(body, true), 0.75);
  return ink;
}

/** The burin: its mushroom handle up, the shank down into the pocket. */
function burin(cx: number, r: Rand): string {
  const top = 33.2;
  // The handle: a mushroom of box wood, cut flat along one side so the graver lies low to the work.
  const knob = [pt(cx - 6.4, top + 5.2), pt(cx - 6.2, top + 2.6), ...arcPts(cx + 0.4, top + 5.2, 7, 5.2, 205, 360, 8), pt(cx + 6.8, top + 6.8), pt(cx + 3.2, top + 10), pt(cx - 3.2, top + 10), pt(cx - 6.4, top + 6.8)];
  let ink = '';
  ink += solid(poly([pt(cx + 5, top + 1.2), pt(cx + 9.2, top + 4.6), pt(cx + 9, top + 8.8), pt(cx + 4.2, top + 11.8), pt(cx + 3.4, top + 13.4), pt(cx + 4.2, ROLL.strip + 1), pt(cx + 1.8, ROLL.strip + 1)], true), INK_);
  ink += solid(poly(knob, true), PAPER);
  // Turned: its shading runs round it, close on the side away from the light.
  let turn = '';
  for (const k of [0.86, 0.72, 0.58, 0.44]) turn += curve(arcPts(cx + 0.4, top + 5.6, 7 * k, 5.2 * k, 300 - k * 40, 380 + (1 - k) * 30, 4));
  ink += lines(turn, 0.32, INK_) + lines(`M${n2(cx - 5.6)} ${n2(top + 2.8)}L${n2(cx - 5.8)} ${n2(top + 6.6)}`, 0.3, INK_);
  ink += stroke(poly(knob, true), 0.75);
  // The ferrule, and the shank of square steel set on its corner.
  const fer = [pt(cx - 3.2, top + 10), pt(cx + 3.2, top + 10), pt(cx + 2.8, top + 13.2), pt(cx - 2.8, top + 13.2)];
  ink += solid(poly(fer, true), PAPER) + wash(poly(fer, true), PIGMENT.ochre, 0.7, r, 0) + stroke(poly(fer, true), 0.6);
  ink += lines(`M${n2(cx - 3)} ${n2(top + 11.2)}h6M${n2(cx - 2.9)} ${n2(top + 12.2)}h5.8`, 0.3, INK_);
  const shank = [pt(cx - 1.7, top + 13.2), pt(cx + 1.7, top + 13.2), pt(cx + 1.9, ROLL.strip + 1.5), pt(cx - 1.9, ROLL.strip + 1.5)];
  ink += solid(poly(shank, true), PAPER) + solid(poly([pt(cx + 0.2, top + 13.2), pt(cx + 1.7, top + 13.2), pt(cx + 1.9, ROLL.strip + 1.5), pt(cx + 0.2, ROLL.strip + 1.5)], true), INK_) + stroke(poly(shank, true), 0.6);
  return ink;
}

/** A pewter spoon, its bowl up, its handle down into the pocket like a tool. */
function spoon(cx: number, r: Rand): string {
  const by = 42;
  const bowl = arcPts(cx, by, 5.4, 7.2, 0, 360, 18);
  let ink = '';
  ink += solid(poly([...arcPts(cx + 1.6, by + 1.2, 5.4, 7.2, -70, 100, 8), pt(cx + 2.8, by + 9), pt(cx + 3.6, ROLL.strip + 1), pt(cx + 1.4, ROLL.strip + 1), pt(cx + 0.8, by + 8)], true), INK_);
  const handle = [pt(cx - 1, by + 6.8), pt(cx + 1, by + 6.8), pt(cx + 1.5, ROLL.strip + 1.5), pt(cx - 1.5, ROLL.strip + 1.5)];
  ink += `<path d="${poly(handle, true)}" fill="${PAPER}" stroke="${INK_}" stroke-width="0.55"/>`;
  ink += lines(`M${n2(cx + 0.5)} ${n2(by + 8)}L${n2(cx + 0.7)} ${ROLL.strip + 1}`, 0.25, INK_);
  ink += `<path d="${poly(bowl, true)}" fill="${PAPER}"/>`;
  // The hollow of the bowl: shaded on the side toward the light, bright across from it.
  let hollow = '';
  for (const k of [0.84, 0.68, 0.52]) hollow += curve(arcPts(cx, by, 5.4 * k, 7.2 * k, 140 + (1 - k) * 40, 290 - (1 - k) * 30, 6));
  ink += lines(hollow, 0.32, INK_);
  ink += lines(curve(arcPts(cx, by, 4.5, 6.3, 10, 120, 5)), 0.4, INK_);
  ink += stroke(poly(bowl, true), 0.75);
  void r;
  return ink;
}

/** The stencil plate: brass, cut through with the shapes of the engravings, bridged where a cut would fall out. */
function plate(x0: number, x1: number, r: Rand): { ink: string } {
  const top = 38.4;
  const bot = ROLL.strip + 1.5;
  const outer = [pt(x0, bot), pt(x0, top + 1.6), pt(x0 + 1.6, top), pt(x1 - 1.6, top), pt(x1, top + 1.6), pt(x1, bot)];
  const cy = top + 11.4;
  const holes: Pt[][] = [];
  const S = 0.5; // the stencil's grid, a little larger than a die's
  const T = (cx: number) => (x: number, y: number) => pt(cx + (x - 12) * S, cy + (y - 12) * S * SQ);
  // A lozenge within a lozenge, in two halves either side of the bridges.
  {
    const t = T(x0 + 11);
    holes.push([t(11.4, 1.8), t(1.8, 12), t(11.4, 22.2), t(11.4, 17.4), t(6.8, 12), t(11.4, 6.6)]);
    holes.push([t(12.6, 1.8), t(22.2, 12), t(12.6, 22.2), t(12.6, 17.4), t(17.2, 12), t(12.6, 6.6)]);
  }
  // A stepped bolt.
  {
    const t = T(x0 + 27.5);
    holes.push([t(15, 1.5), t(6.6, 13.2), t(11.6, 13.2), t(8.4, 22.6), t(17.6, 10.4), t(12.6, 10.4), t(18, 1.5)]);
  }
  // A ring round a pip, bridged left and right; the pip a hole of its own.
  {
    const c = T(x0 + 44)(12, 12);
    const ring = (a0: number, a1: number) => [...arcPts(c.x, c.y, 8.2 * S, 8.2 * S * SQ, a0, a1, 7), ...arcPts(c.x, c.y, 5.6 * S, 5.6 * S * SQ, a1, a0, 7)];
    holes.push(ring(-168, -12), ring(12, 168), arcPts(c.x, c.y, 2.4 * S, 2.4 * S * SQ, 0, 360, 8));
  }
  // A triangle.
  {
    const t = T(x0 + 59.6);
    holes.push([t(12, 3.6), t(20.6, 19.6), t(3.4, 19.6)]);
  }
  const holeD = holes.map((h) => poly(h, true)).join('');
  const inHole = holes.map((h) => inPoly(h));
  const plateD = poly(outer, true) + holeD;
  let ink = '';
  ink += solid(poly([pt(x1, top + 1.6), pt(x1 + 2.2, top + 3.6), pt(x1 + 2.4, bot), pt(x1, bot)], true), INK_);
  ink += evenodd(solid(plateD, PAPER));
  ink += evenodd(wash(plateD, PIGMENT.ochre, 0.42, r, 0));
  // Polished: ruled on the slant, a bright band left bare where the light runs across it.
  const onPlate = (x: number, y: number) => inPoly(outer)(x, y) && !inHole.some((f) => f(x, y));
  ink += lines(fill(onPlate, [x0, top, x1 - x0, bot - top], 125, 1.3, { r, jag: 0.04, keep: (x, y) => { const u = x - x0 + (y - top) * 0.7; return (u > 16 && u < 28) || u > 46; } }), 0.3, INK_);
  ink += stroke(holeD, 0.55);
  ink += stroke(poly(outer), 0.85);
  // Two holes to hang it by.
  ink += `<circle cx="${n2(x0 + 4)}" cy="${n2(top + 3.2)}" r="1.1" fill="${INK_}"/><circle cx="${n2(x1 - 4)}" cy="${n2(top + 3.2)}" r="1.1" fill="${INK_}"/>`;
  return { ink };
}

/** Points on the near end of the rolled leather: a spiral, from the inside out. */
function spiral(cx: number, cy: number, r0: number, r1: number, turns: number): Pt[] {
  const out: Pt[] = [];
  const n = Math.round(turns * 14);
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const a = -Math.PI / 2 + t * turns * Math.PI * 2;
    const rr = r0 + (r1 - r0) * t;
    out.push(pt(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * SQ));
  }
  return out;
}

/* ───────────── the strike ───────────── */

/** Where the hammer is: a point given along the haft (x) and along the head toward its face (y). */
function hammerAt(x: number, y: number): Pt {
  const b = (SWING * Math.PI) / 180;
  const fx = -Math.sin(b);
  const fy = Math.cos(b);
  // The face's middle stands GAP off the punch's head; the eye is 11 back from the face.
  const hx = STONE.x + 0.3 - fx * (11 + GAP);
  const hy = PUNCH_TOP - fy * (11 + GAP);
  return pt(hx + x * Math.cos(b) - y * Math.sin(b), hy + x * Math.sin(b) + y * Math.cos(b));
}

function strike(r: Rand): string {
  let ink = '';
  const B = BLOCK;
  // The steel block, its top a little chamfered, and its shadow.
  ink += solid(poly([pt(B.x1, B.top), pt(B.x1 + 6.6, B.top + 3), pt(B.x1 + 7.4, B.foot + 3.2), pt(B.x1, B.foot)], true), INK_);
  const topFace = [pt(B.x0, B.top), pt(B.x1, B.top), pt(B.x1, B.front), pt(B.x0, B.front)];
  const front = [pt(B.x0, B.front), pt(B.x1, B.front), pt(B.x1, B.foot), pt(B.x0, B.foot)];
  ink += solid(poly(topFace, true) + poly(front, true), PAPER);
  ink += toneRows(rowsBetween(B.front + 1.6, B.foot - 0.4, 1.05, 1.05), B.x0 + 0.4, B.x1 - 0.4, (x) => 0.6 + 0.35 * smooth(B.x0, B.x1, x), { r, step: 2, wave: 0 });
  ink += lines(`M${B.x0 + 2} ${B.top + 2.6}h22M${B.x0 + 34} ${B.top + 4.6}h20M${B.x0 + 40} ${B.front - 3}h15M${B.x0 + 1} ${B.front - 1.6}h${B.x1 - B.x0 - 2}`, 0.28, INK_);
  ink += stroke(poly(topFace, true), 0.8) + stroke(poly([pt(B.x0, B.front), pt(B.x0, B.foot), pt(B.x1, B.foot), pt(B.x1, B.front)]), 1.1);

  // The stone: a green one, six-sided, in its bezel, lying on the block.
  const S = STONE;
  const hex = (k: number) => Array.from({ length: 6 }, (_, i) => pt(S.x + Math.cos((i * 60 * Math.PI) / 180) * S.r * k, S.y + Math.sin((i * 60 * Math.PI) / 180) * S.r * k * SQ));
  const rim = hex(1);
  const face = hex(0.78);
  const edge = [rim[0], rim[1], rim[2], rim[3], pt(rim[3].x, rim[3].y + 2.2), pt(rim[2].x, rim[2].y + 2.2), pt(rim[1].x, rim[1].y + 2.2), pt(rim[0].x, rim[0].y + 2.2)];
  ink += solid(poly([rim[0], pt(rim[0].x + 3.4, rim[0].y + 2.6), pt(rim[1].x + 3.8, rim[1].y + 3.8), pt(rim[1].x, rim[1].y + 2.2)], true), INK_);
  ink += solid(poly(edge, true), INK_);
  ink += solid(poly(rim, true), PAPER) + wash(poly(rim, true), PIGMENT.ochre, 0.6, r, 0) + wash(poly(face, true), PIGMENT.verdigris, 0.92, r, 0);
  ink += lines(fill(inPoly(face), [S.x - S.r, S.y - S.r, S.r * 2, S.r * 2], 20, 0.85, { r, jag: 0.05, keep: (x, y) => x - S.x + (y - S.y) * 1.4 > 2 }), 0.3, INK_);
  ink += stroke(poly(face, true), 0.45) + stroke(poly(rim, true), 0.85);
  // The punch's shadow across the stone and the block.
  ink += solid(poly([pt(S.x + 2.2, S.y + 0.4), pt(S.x + 24, S.y + 4.8), pt(S.x + 24.4, S.y + 7.6), pt(S.x + 1, S.y + 2)], true), INK_);
  // Its fresh mark, bright: the golden die's sun, struck round the punch's foot.
  const gilt = markPaths([...MARKS.golden.slice(2), C(12, 12, 4.4)], S.x, S.y, 0.84);
  ink += lines(gilt.strokes, 1.3, INK.brass) + lines(gilt.strokes, 0.85, INK.gilt);

  // The punch, upright on the stone, its head spread by the blows.
  const px = S.x;
  const foot = S.y;
  const pw = 6.8;
  const top = PUNCH_TOP;
  const neck = top + 3;
  const punch = [pt(px - 2.2, foot), pt(px - pw / 2, foot - 6), pt(px - pw / 2, neck), pt(px - pw / 2 - 1.5, top + 2), pt(px - pw / 2 - 0.9, top + 0.6), pt(px + pw / 2 + 0.9, top + 0.6), pt(px + pw / 2 + 1.5, top + 2), pt(px + pw / 2, neck), pt(px + pw / 2, foot - 6), pt(px + 2.2, foot)];
  ink += solid(poly(punch, true), PAPER);
  ink += solid(poly([pt(px + pw / 2 - 1.5, neck), pt(px + pw / 2, neck), pt(px + pw / 2, foot - 6), pt(px + 2.2, foot), pt(px + 1, foot), pt(px + pw / 2 - 1.5, foot - 6)], true), INK_);
  ink += lines(`M${n2(px + 0.6)} ${n2(neck + 1.4)}V${n2(foot - 6.4)}M${n2(px - pw / 2 + 1)} ${n2(neck + 2)}V${n2(foot - 6.6)}`, 0.3, INK_);
  ink += solid(poly([pt(px - pw / 2 - 1, top + 2.1), pt(px + pw / 2 + 1.5, top + 2), pt(px + pw / 2 + 1, top + 3), pt(px - pw / 2 - 0.4, top + 3)], true), INK_);
  ink += stroke(poly(punch, true), 0.75);

  // The hammer, raised over it: steel head, ash haft, the haft running out past the field.
  const H = hammerAt;
  const head = [H(-4.6, 11), H(4.6, 11), H(5.2, 9.6), H(4.3, 8.2), H(4.3, -7.4), H(1.9, -13.2), H(-1.9, -13.2), H(-4.3, -7.4), H(-4.3, 8.2), H(-5.2, 9.6)];
  const haftTop = [H(3, -2.4), H(30, -2.1), H(80, -2.5)];
  const haftBot = [H(3, 2.4), H(30, 2.1), H(80, 2.5)];
  const haft = [...haftTop, ...[...haftBot].reverse()];
  ink += solid(poly(haft, true), PAPER) + wash(poly(haft, true), PIGMENT.ochre, 0.55, r, 0);
  ink += lines(poly([H(8, 0.4), H(80, 0.3)]) + poly([H(14, -1), H(80, -1.2)]) + poly([H(22, 1.3), H(80, 1.5)]), 0.3, INK_);
  ink += stroke(poly(haftTop), 0.7) + stroke(poly(haftBot), 1.1);
  ink += solid(poly(head, true), PAPER);
  ink += toneLines([H(-6, 0).x - 8, H(0, -14).y - 2, 24, 32], SWING + 90, 0.85, (x, y) => {
    if (!inPoly(head)(x, y)) return 0;
    const b = (SWING * Math.PI) / 180;
    const u = (x - H(0, 0).x) * Math.cos(b) + (y - H(0, 0).y) * Math.sin(b);
    return 0.12 + 0.8 * smooth(-1, 4.4, u);
  }, { r, max: 0.66, wave: 0, step: 1.6 });
  ink += stroke(poly(head, true), 0.8);
  ink += lines(poly([H(-4.3, 8.2), H(4.3, 8.2)]) + poly([H(-4.3, -7.4), H(4.3, -7.4)]), 0.45, INK_);
  return ink;
}

/* ───────────── the picture ───────────── */

export const art: CodexArt | null = {
  kind: 'head',
  manner: 'alchemy',
  label: "The cutter's roll laid open, its dies in their stamped pockets, one die out on the block under the hammer",
  draw: (r) => {
    let under = '';
    let out = '';
    const { x0, y0, x1, y1, n } = FLD;

    // ── The field: a heavy rule and a fine one, the corners cut round.
    const frame = (k: number) => {
      const R = n + k;
      const s = Math.sqrt(R * R - k * k);
      const a = x0 + k;
      const b = x1 - k;
      const c = y0 + k;
      const d = y1 - k;
      return `M${n2(x0 + s)} ${n2(c)}H${n2(x1 - s)}A${n2(R)} ${n2(R)} 0 0 0 ${n2(b)} ${n2(y0 + s)}V${n2(y1 - s)}A${n2(R)} ${n2(R)} 0 0 0 ${n2(x1 - s)} ${n2(d)}H${n2(x0 + s)}A${n2(R)} ${n2(R)} 0 0 0 ${n2(a)} ${n2(y1 - s)}V${n2(y0 + s)}A${n2(R)} ${n2(R)} 0 0 0 ${n2(x0 + s)} ${n2(c)}Z`;
    };
    out += `<defs><clipPath id="§f"><path d="${frame(IN)}"/></clipPath></defs>`;

    // ── The bench: planks of a close grain, darker toward us, the rows stopping at whatever lies on them.
    const onRoll = (x: number, y: number) => x > ROLL.x0 - 1 && x < CYL.cx + CYL.r + 1 && y > ROLL.top - 1 && y < ROLL.bot + 1.6;
    const onCyl = (x: number, y: number) => x > CYL.cx - CYL.r - 1 && x < CYL.cx + CYL.r + 1 && y > ROLL.top - 2 * CYL.r * SQ - 1 && y < ROLL.bot + 1;
    const onBlock = (x: number, y: number) => x > BLOCK.x0 - 1 && x < BLOCK.x1 + 7.6 && y > BLOCK.top - 1 && y < BLOCK.foot + 3.6;
    const onStrike = (x: number, y: number) => Math.abs(x - STONE.x) < 6 && y > PUNCH_TOP - 1 && y < STONE.y;
    const onHaft = inPoly([hammerAt(-7, 12), hammerAt(-7, -15), hammerAt(7, -15), hammerAt(7, -3.4), hammerAt(90, -3.4), hammerAt(90, 3.4), hammerAt(7, 3.4), hammerAt(7, 12)]);
    const benchTone = (x: number, y: number) => {
      if (onRoll(x, y) || onCyl(x, y) || onBlock(x, y) || onStrike(x, y) || onHaft(x, y)) return 0;
      return 0.1 + 0.38 * smooth(40, y1, y);
    };
    let bench = toneRows(rowsBetween(y0 + IN + 1, y1 - IN, 3.3, 2.1, sub(r), 1), x0 + IN, x1 - IN, benchTone, { r: sub(r), step: 3, wave: 0 });
    // The seams between the planks.
    bench += lines(`M${x0} 13.6H${ROLL.x0 - 1}M${CYL.cx + CYL.r + 1} 13.6H${x1}M${x0} 104.6H${x1}`, 0.7, INK_);

    // ── The roll: leather, the flap at the far side, the pockets along the near side.
    let roll = '';
    const right = CYL.cx - CYL.r; // the flat leather runs to the drum
    const flat = [pt(ROLL.x0 + 3, ROLL.top), pt(right, ROLL.top), pt(right, ROLL.bot), pt(ROLL.x0 + 3, ROLL.bot), pt(ROLL.x0, ROLL.bot - 3), pt(ROLL.x0, ROLL.top + 3)];
    const flatD = poly(flat, true);
    roll += solid(poly([pt(ROLL.x0 + 1, ROLL.bot), pt(right, ROLL.bot), pt(right + 2, ROLL.bot + 1.6), pt(ROLL.x0 + 3, ROLL.bot + 1.6)], true), INK_);
    under += wash(flatD, PIGMENT.ochre, 0.5, sub(r), 0.2) + wash(flatD, PIGMENT.oxblood, 0.2, sub(r), 0.2);
    const stripD = poly([pt(ROLL.x0, ROLL.strip), pt(right, ROLL.strip), pt(right, ROLL.bot), pt(ROLL.x0 + 3, ROLL.bot), pt(ROLL.x0, ROLL.bot - 3)], true);
    under += wash(stripD, PIGMENT.ochre, 0.22, sub(r), 0.1);
    under += wash(poly([pt(ROLL.x0, ROLL.fold), pt(right, ROLL.fold), pt(right, ROLL.strip), pt(ROLL.x0, ROLL.strip)], true), PIGMENT.oxblood, 0.2, sub(r), 0.1);
    under += wash(poly([pt(right - 9, ROLL.top), pt(right, ROLL.top), pt(right, ROLL.bot), pt(right - 6, ROLL.bot)], true), PIGMENT.oxblood, 0.22, sub(r), 0.3);
    // The flap's leather, and the strip's lower half, in a close tone; the rest the wash alone.
    roll += toneRows(rowsBetween(ROLL.top + 1.2, ROLL.fold - 1, 1.5, 1.5), ROLL.x0 + 1, right, (x) => 0.22 + 0.25 * smooth(right - 60, right, x), { r: sub(r), step: 3, wave: 0 });
    roll += toneRows(rowsBetween(ROLL.strip + 21, ROLL.bot - 1, 1.5, 1.5), ROLL.x0 + 1, right, (x, y) => (0.1 + 0.35 * smooth(ROLL.strip + 20, ROLL.bot, y)) * (1 + 0.6 * smooth(right - 50, right, x)), { r: sub(r), step: 3, wave: 0 });

    // The tools, in their pockets.
    let tools = '';
    let mouths = '';
    let labels = '';
    for (const p of POCKETS) {
      const cx = (p.x0 + p.x1) / 2;
      if (p.what === 'die' && p.die) tools += die(cx, p.die, sub(r));
      else if (p.what === 'burin') tools += burin(cx, sub(r));
      else if (p.what === 'spoon') tools += spoon(cx, sub(r));
      else if (p.what === 'plate') tools += plate(p.x0 + 6, p.x1 - 7, sub(r)).ink;
      // Each mouth gapes where its tool goes in; the empty one gapes widest.
      const half = p.what === 'plate' ? (p.x1 - p.x0) / 2 - 6 : p.what === 'burin' ? 3.4 : p.what === 'empty' ? 5.6 : 5;
      const deep = p.what === 'empty' ? 1.8 : 1.1;
      mouths += `M${n2(cx - half)} ${ROLL.strip + 0.2}Q${n2(cx)} ${n2(ROLL.strip + 0.2 - deep * 2)} ${n2(cx + half)} ${ROLL.strip + 0.2}Q${n2(cx)} ${n2(ROLL.strip + 0.9)} ${n2(cx - half)} ${ROLL.strip + 0.2}Z`;
      if (p.mark) labels += stamped(MARKS[p.mark], cx, ROLL.strip + 10.8);
    }
    // The edge of the strip, risen a little over each tool.
    let edge = `M${ROLL.x0} ${ROLL.strip}`;
    for (const p of POCKETS) {
      const cx = (p.x0 + p.x1) / 2;
      const half = p.what === 'plate' ? (p.x1 - p.x0) / 2 - 5 : 5.6;
      const lift = p.what === 'empty' ? -0.5 : 0.7;
      edge += `L${n2(cx - half - 1.5)} ${ROLL.strip}Q${n2(cx)} ${n2(ROLL.strip - lift * 2)} ${n2(cx + half + 1.5)} ${ROLL.strip}`;
    }
    edge += `L${right} ${ROLL.strip}`;
    roll += tools + solid(mouths, INK_) + stroke(edge, 0.8);
    // Stitching: pale waxed thread round the edges, along the fold and the strip, between the pockets.
    let stitch = `M${ROLL.x0 + 2.4} ${ROLL.top + 4}V${ROLL.bot - 4}M${ROLL.x0 + 4} ${ROLL.top + 2.2}H${right - 2}M${ROLL.x0 + 2.6} ${ROLL.fold + 1}H${right - 2}M${ROLL.x0 + 4} ${ROLL.bot - 2.2}H${right - 2}M${ROLL.x0 + 2.6} ${ROLL.strip + 2.2}H${right - 2}`;
    for (const p of POCKETS.slice(1)) stitch += `M${p.x0} ${ROLL.strip + 2.4}V${ROLL.bot - 2.6}`;
    roll += lines(stitch, 0.55, PAPER, ' stroke-dasharray="1.5 1.2"');
    roll += lines(`M${ROLL.x0} ${ROLL.fold}H${right}`, 0.45, INK_);
    roll += labels;
    // Each full pocket is a little round over what is in it: its side away from the light shaded.
    let bulge = '';
    for (const p of POCKETS) {
      if (p.what === 'empty') continue;
      for (let k = 0; k < 2; k++) {
        const x = p.x1 - 1.9 - k * 1.5;
        bulge += `M${n2(x)} ${n2(ROLL.strip + 3.4 + k * 2)}V${n2(ROLL.bot - 3.6 - k * 1.8)}`;
      }
    }
    roll += lines(bulge, 0.32, INK_);
    // The grain of the leather, worn into it here and there.
    const gr = sub(r);
    let grain = '';
    for (let i = 0; i < 62; i++) {
      const onStrip = i < 44;
      const x = ROLL.x0 + 4 + gr() * (right - ROLL.x0 - 8);
      const y = onStrip ? ROLL.strip + 3 + gr() ** 0.7 * (ROLL.bot - ROLL.strip - 6) : ROLL.top + 3 + gr() * (ROLL.fold - ROLL.top - 5);
      const p = POCKETS.find((q) => x >= q.x0 && x < q.x1);
      if (onStrip && p?.mark && Math.abs(x - (p.x0 + p.x1) / 2) < 6.4 && Math.abs(y - (ROLL.strip + 10.8)) < 5) continue;
      grain += `M${n2(x)} ${n2(y)}h.01`;
    }
    roll += lines(grain, 0.5, INK_);
    roll += stroke(flatD, 0.95);

    // The end still rolled: a drum of leather, its spiral end toward us, its ties trailing off.
    const cl = CYL.cx - CYL.r;
    const cr = CYL.cx + CYL.r;
    const nearC = ROLL.bot - CYL.r * SQ;
    const farC = ROLL.top - CYL.r * SQ;
    const drum = [...arcPts(CYL.cx, farC, CYL.r, CYL.r * SQ, 180, 360, 10), ...arcPts(CYL.cx, nearC, CYL.r, CYL.r * SQ, 0, 180, 12)];
    roll += solid(poly([pt(cr, farC), pt(cr + 6.8, farC + 4), pt(cr + 7.6, ROLL.bot + 2.6), pt(cr - 2, ROLL.bot + 1.2)], true), INK_);
    const endFace = arcPts(CYL.cx, nearC, CYL.r, CYL.r * SQ, 0, 360, 18);
    const drumD = poly(drum, true) + poly(endFace, true);
    under += evenodd(wash(drumD, PIGMENT.ochre, 0.5, sub(r), 0)) + evenodd(wash(drumD, PIGMENT.oxblood, 0.24, sub(r), 0));
    under += wash(poly(endFace, true), PIGMENT.ochre, 0.4, sub(r), 0);
    roll += toneLines([cl, farC - CYL.r * SQ, CYL.r * 2, nearC - farC + CYL.r * SQ], 90, 1.05, (x, y) => {
      const bow = Math.sqrt(Math.max(0, 1 - ((x - CYL.cx) / CYL.r) ** 2)) * CYL.r * SQ;
      if (y > nearC - bow || y < farC - bow) return 0;
      const u = (x - cl) / (CYL.r * 2);
      return u > 0.93 ? 0.45 : 0.08 + 0.85 * smooth(0.36, 0.95, u);
    }, { r: sub(r), max: 0.8, wave: 0, step: 2.5 });
    roll += stroke(poly(spiral(CYL.cx + 0.4, nearC, 1.2, CYL.r - 0.9, 3.2)), 0.6);
    roll += stroke(poly(drum, true), 0.95) + stroke(poly(endFace, true), 0.6);
    // The ties.
    const ties = [
      [pt(cr - 0.6, 44), pt(cr + 7, 47.6), pt(cr + 10.4, 58), pt(cr + 6.6, 70), pt(cr + 13, 82.6), pt(cr + 27, 88.4), pt(cr + 33.6, 85.4)],
      [pt(cr - 0.6, 51), pt(cr + 5, 55.4), pt(cr + 4.6, 66), pt(cr + 9, 76), pt(cr + 21, 80.4), pt(cr + 31, 78.2), pt(cr + 37.6, 81.8)],
    ];
    for (const t of ties) {
      const s = spline(t, 3);
      roll += lines(poly(s.map((q) => pt(q.x + 1.2, q.y + 1.5))), 2, INK_);
      roll += lines(poly(s), 2.6, INK_) + lines(poly(s), 1.7, INK.umber) + lines(poly(s.slice(2).map((q) => pt(q.x - 0.3, q.y - 0.4))), 0.4, PAPER);
      const e = t[t.length - 1];
      roll += `<circle cx="${n2(e.x)}" cy="${n2(e.y)}" r="1.9" fill="${INK_}"/>`;
    }

    const hit = strike(sub(r));

    out += `<g clip-path="url(#§f)">${bench}${under}${roll}${hit}</g>`;
    out += `<path d="${frame(0)}" fill="none" stroke="${INK_}" stroke-width="1.9"/>`;
    out += `<path d="${frame(IN)}" fill="none" stroke="${INK_}" stroke-width="0.55"/>`;
    return trim(`<g color="${INK_}">${out}</g>`);
  },
};
