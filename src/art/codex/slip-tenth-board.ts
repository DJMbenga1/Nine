import { type CodexArt, CX, INK, PIGMENT, hand, letter } from './frame';
import { type Pt, type Rand, jit } from '../rough';
import { lines, pt, wash } from '../ink';

/**
 * Pasted in "IX. Boards and Devices": somebody's tenth board. On a slip torn from something larger, a
 * careful drawing of the board's three squares with a fourth set inside the inner one, too small to
 * stand a stone in, and a speck of gold leaf laid in it; the whole crossed through with two strokes
 * of pencil, and under it, in the same pencil, "tried it. it does not ring." It is lettered Fig. 10.
 * A strip of brown paper tape fixes it to the page by one corner.
 */

const P = CX.print;
const H = CX.hand;

/** The slip, in its own terms before it is turned: so wide, so high, its top left corner here on the page. */
const W = 170;
const T = 118;
const AT = pt(14, 14);
const TURN = 2.2;
const C = pt(AT.x + W / 2, AT.y + T / 2);

/** The board's middle on the slip, and the half-widths of its squares; the fourth is the new one. */
const B = pt(60, 54);
const HALF = [28, 18.7, 9.4, 2.7];

export const art: CodexArt | null = {
  kind: 'slip',
  manner: 'spirit',
  label: 'a tenth board with a fourth square too small for a stone, crossed out: it does not ring',
  draw: (r) => {
    const edge = outline(r);
    const turn = `rotate(${TURN} ${C.x} ${C.y})`;
    let out = `<g transform="translate(2.6 2.4) ${turn}"><path d="${edge}" fill="${INK.lacquer}" opacity="0.35"/></g>`;
    out += `<g transform="${turn}"><path d="${edge}" fill="${CX.slipPaper}"/>`;
    out += lines(tornFibres(r), 0.2, INK.vellum, ' opacity="0.75"');
    out += board() + strokes(r);
    out += letter('Fig. 10', AT.x + 16, AT.y + T - 12, 7, P, 'start');
    out += hand('tried it. | it does not ring.', AT.x + 105, AT.y + 97, r, { rotate: -4, size: 10.5 });
    out += tape(r) + '</g>';
    return tight(out);
  },
};

/** The slip's edge: cut straight on three sides, torn along the bottom, where it came away from something. */
function outline(r: Rand): string {
  const pts: Pt[] = [pt(AT.x, AT.y), pt(AT.x + W, AT.y + 0.4), pt(AT.x + W - 0.3, AT.y + T - 4)];
  // The torn edge: a ragged run with a few deeper bites.
  let x = AT.x + W - 0.3;
  let y = AT.y + T - 4;
  while (x > AT.x + 2) {
    x -= 1.6 + r() * 2.6;
    const bite = r() < 0.12 ? 1.6 + r() * 1.6 : 0;
    y = AT.y + T - 3 + Math.sin(x * 0.07) * 1.6 + jit(r) * 0.9 + bite;
    pts.push(pt(Math.max(AT.x, x), y));
  }
  pts.push(pt(AT.x, AT.y + T - 2.4));
  return pts.map((p, i) => `${i ? 'L' : 'M'}${f1(p.x)} ${f1(p.y)}`).join('') + 'Z';
}

/** Where paper tears, its fibres show: short hairs along the torn edge, leaning every way, a few
 * standing out past it. */
function tornFibres(r: Rand): string {
  let d = '';
  for (let x = AT.x + 3; x < AT.x + W - 3; x += 2.2 + r() * 3.4) {
    const y = AT.y + T - 3.6 + Math.sin(x * 0.07) * 1.6 + jit(r) * 0.5;
    d += `M${f1(x)} ${f1(y - r() * 0.8)}l${f1(jit(r) * 1.4)} ${f1(0.7 + r() * (r() < 0.2 ? 2.2 : 1))}`;
  }
  return d;
}

/** The careful drawing: three squares joined at their middles, a fourth inside, and a speck of leaf in it. */
function board(): string {
  const o = pt(AT.x + B.x, AT.y + B.y);
  const sq = (h: number) => `M${f1(o.x - h)} ${f1(o.y - h)}H${f1(o.x + h)}V${f1(o.y + h)}H${f1(o.x - h)}Z`;
  const joins = (a: number, c: number) =>
    `M${f1(o.x)} ${f1(o.y - a)}V${f1(o.y - c)}M${f1(o.x)} ${f1(o.y + c)}V${f1(o.y + a)}M${f1(o.x - a)} ${f1(o.y)}H${f1(o.x - c)}M${f1(o.x + c)} ${f1(o.y)}H${f1(o.x + a)}`;
  const [a, , c, d] = HALF;
  let out = lines(sq(a) + sq(HALF[1]) + sq(c) + joins(a, c), 0.42, P);
  out += lines(sq(a + 1.6), 0.22, P);
  // The new square, drawn finer, as one draws a thing one is not sure of, and joined like the others.
  out += lines(sq(d) + joins(c, d), 0.3, P);
  // The points: a small ring where a stone would stand, and on the new square only pricks.
  const ring = (x: number, y: number, k: number) => `M${f1(x - k)} ${f1(y)}a${k} ${k} 0 1 0 ${2 * k} 0a${k} ${k} 0 1 0 ${-2 * k} 0`;
  const AROUND = [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]];
  let rings = '';
  let pricks = '';
  for (const h of HALF) {
    for (const [u, v] of AROUND) {
      if (h === d) pricks += ring(o.x + u * h, o.y + v * h, 0.45);
      else rings += ring(o.x + u * h, o.y + v * h, 1.1);
    }
  }
  out += `<path d="${rings}" fill="${CX.slipPaper}" stroke="${P}" stroke-width="0.36"/><path d="${pricks}" fill="${P}"/>`;
  // And the speck of gold leaf, laid in the little square: a flake, not a dot.
  const g = pt(o.x - 0.2, o.y - 0.3);
  const flake = [[-1.6, -0.6], [-0.2, -1.4], [1.5, -1], [1.1, 0.3], [1.6, 1.2], [-0.5, 1.2], [-1.4, 0.6]];
  out += `<path d="M${flake.map(([u, v]) => `${f1(g.x + u)} ${f1(g.y + v)}`).join('L')}Z" fill="${INK.gilt}" stroke="${INK.brass}" stroke-width="0.3"/>`;
  return out;
}

/** One stroke of pencil from a to b, bowed through m: pressed at the start, thinning as the hand lifts. */
function pencil(a: Pt, m: Pt, b: Pt, w: number): string {
  const left: string[] = [];
  const right: string[] = [];
  for (let i = 0; i <= 10; i++) {
    const t = i / 10;
    const x = (1 - t) * (1 - t) * a.x + 2 * (1 - t) * t * m.x + t * t * b.x;
    const y = (1 - t) * (1 - t) * a.y + 2 * (1 - t) * t * m.y + t * t * b.y;
    const dx = (1 - t) * (m.x - a.x) + t * (b.x - m.x);
    const dy = (1 - t) * (m.y - a.y) + t * (b.y - m.y);
    const len = Math.hypot(dx, dy) || 1;
    const half = (w / 2) * (0.6 + 0.4 * Math.min(1, t / 0.2)) * (1 - 0.85 * t ** 3);
    left.push(`${f1(x - (dy / len) * half)} ${f1(y + (dx / len) * half)}`);
    right.unshift(`${f1(x + (dy / len) * half)} ${f1(y - (dx / len) * half)}`);
  }
  return `M${left.join('L')}L${right.join('L')}Z`;
}

/** Two strokes of pencil across the drawing, the second gone over again at its start, as one does
 * when one means it; they cross a little below the middle, so the leaf still shows. */
function strokes(r: Rand): string {
  const o = pt(AT.x + B.x, AT.y + B.y);
  const at = (u: number, v: number) => pt(o.x + u, o.y + v);
  const end = at(37, 35 + jit(r));
  let d = pencil(at(-36 + jit(r), -30), at(1, 4.5), end, 1.7);
  d += pencil(at(-33, 35 + jit(r)), at(-1, 6), at(36 + jit(r), -26), 1.6);
  d += pencil(at(-31.5, 33.6), at(-12, 16), at(-4, 9.4), 0.9);
  // Where the hand left the paper after the first stroke, a small hook.
  d += pencil(end, pt(end.x + 1.5, end.y + 1.1), pt(end.x - 0.3, end.y + 2.2), 0.5);
  return `<path d="${d}" fill="${H}" opacity="0.78"/>`;
}

/** A strip of brown paper tape across the top right corner, half on the slip and half on the page. */
function tape(r: Rand): string {
  const x = AT.x + W - 30;
  const y = AT.y - 7;
  const k = (38 * Math.PI) / 180;
  const at = (u: number, v: number) => pt(x + u * Math.cos(k) - v * Math.sin(k), y + u * Math.sin(k) + v * Math.cos(k));
  const L = 40;
  const w = 9;
  const pts: Pt[] = [];
  // Square-cut at one end, torn at the other.
  pts.push(at(0, 0), at(L, 0));
  for (let v = 1.5; v < w; v += 1.5) pts.push(at(L + jit(r) * 1.1, v));
  pts.push(at(L + 0.6, w), at(0, w));
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${f1(p.x)} ${f1(p.y)}`).join('') + 'Z';
  let out = `<path d="${d}" fill="${INK.vellum}" opacity="0.88"/>`;
  out += wash(d, PIGMENT.ochre, 0.18, r, 0.4);
  let grain = '';
  for (const v of [2.2, 4.6, 7]) {
    const a = at(1.5 + r() * 4, v);
    const b = at(L - 3 - r() * 6, v + jit(r) * 0.4);
    grain += `M${f1(a.x)} ${f1(a.y)}L${f1(b.x)} ${f1(b.y)}`;
  }
  out += lines(grain, 0.2, INK.umber, ' opacity="0.45"');
  return out;
}

const f1 = (n: number) => (Math.round(n * 10) / 10).toString();

function tight(markup: string): string {
  return markup.replace(/ d="([^"]*)"/g, (_, d: string) => ` d="${d.replace(/-?\d*\.\d+/g, (v) => f1(parseFloat(v)))}"`);
}
