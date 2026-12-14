import { type CodexArt, CX, INK } from './frame';
import { type Pt, type Rand, jit } from '../rough';
import { lines, pt, spline } from '../ink';

/**
 * The Lineage: a row of hands, each reaching out of its own cloud, passing one stone across the
 * width of the page. Each sleeve is from a different age: a Persian sleeve with an embroidered band,
 * a Greek drape, pleated Alexandrian linen, the plain wool of a cloister, a Florentine slashed sleeve,
 * an Elizabethan cuff with its ruff, a Victorian coat with a link at the cuff. The path the stone took
 * is ruled in fine dots from palm to palm. The Victorian hand has it now, in gold leaf, over the
 * last hand, which is bare, open and empty, and waiting. There is a very small moth on the coat.
 */

const P = CX.print;
const S = 1.62;

type Kind = 'persian' | 'greek' | 'linen' | 'wool' | 'slashed' | 'ruff' | 'coat' | 'bare';
type Pose = 'down' | 'up' | 'pinch' | 'left';
interface Hand { kind: Kind; cloud: Pt; wrist: Pt; angle: number; pose: Pose; top: boolean }

const HANDS: Hand[] = [
  { kind: 'persian', cloud: pt(33, 16), wrist: pt(48, 47), angle: 16, pose: 'down', top: true },
  { kind: 'greek', cloud: pt(100, 106), wrist: pt(112, 73), angle: -15, pose: 'up', top: false },
  { kind: 'linen', cloud: pt(162, 14), wrist: pt(176, 46), angle: 18, pose: 'down', top: true },
  { kind: 'wool', cloud: pt(226, 106), wrist: pt(240, 73), angle: -13, pose: 'up', top: false },
  { kind: 'slashed', cloud: pt(292, 14), wrist: pt(304, 46), angle: 15, pose: 'down', top: true },
  { kind: 'ruff', cloud: pt(354, 106), wrist: pt(368, 73), angle: -17, pose: 'up', top: false },
  { kind: 'coat', cloud: pt(416, 14), wrist: pt(430, 45), angle: 30, pose: 'pinch', top: true },
  { kind: 'bare', cloud: pt(510, 105), wrist: pt(484, 78), angle: 14, pose: 'left', top: false },
];
/** How each arm bows between its cloud and its wrist. */
const BEND = [-1.2, 1.4, -1, 1.2, -1.4, 1, -0.8, -1.6];

export const art: CodexArt | null = {
  kind: 'head',
  manner: 'spirit',
  label: 'the lineage: hands from seven ages passing one stone to an empty hand',
  draw: (r) => {
    let out = path();
    let fine = '';
    for (const h of HANDS) {
      out += reach(h, r);
      fine += shade(h);
    }
    return tight(out + lines(fine, 0.2, P));
  },
};

/* ───────────── placing a hand ───────────── */

/** From the hand's own units (wrist at the origin, fingers along +u, palm toward -v) to the page. */
function placer(h: Hand) {
  const k = (h.angle * Math.PI) / 180;
  const mx = h.pose === 'left' ? -1 : 1;
  const my = h.pose === 'down' ? -1 : 1;
  return (u: number, v: number): Pt => {
    const x = u * S * mx;
    const y = v * S * my;
    return pt(h.wrist.x + x * Math.cos(k) * (h.pose === 'left' ? 1 : 1) - y * Math.sin(k) * mx, h.wrist.y + x * Math.sin(k) * mx + y * Math.cos(k));
  };
}

/** A shape given as a start and cubic segments, in the hand's units, as path data on the page. */
function bez(at: (u: number, v: number) => Pt, start: [number, number], segs: number[][], close = true): string {
  const q = (u: number, v: number) => {
    const p = at(u, v);
    return `${f1(p.x)} ${f1(p.y)}`;
  };
  let d = `M${q(start[0], start[1])}`;
  for (const s of segs) d += `C${q(s[0], s[1])} ${q(s[2], s[3])} ${q(s[4], s[5])}`;
  return d + (close ? 'Z' : '');
}

/**
 * An open hand, seen three-quarters, fingers together and their tips a little fanned: the thumb on
 * the -v side. Turned palm up it offers; flipped, it is the back of a hand letting go.
 */
const OPEN: [[number, number], number[][]] = [
  [0, -2.9],
  [
    [1.2, -3.1, 2.2, -3.4, 3.0, -4.0],
    [4.2, -5.6, 5.8, -7.0, 7.6, -7.7],
    [8.6, -8.1, 9.3, -7.6, 8.9, -6.9],
    [8.4, -6.0, 7.6, -4.9, 7.8, -3.6],
    [9.6, -3.4, 12.6, -3.7, 15.6, -4.0],
    [16.6, -4.1, 17.3, -3.4, 16.8, -2.6],
    [17.6, -2.4, 18.6, -1.9, 18.6, -1.1],
    [18.6, -0.4, 18.0, -0.2, 17.4, -0.2],
    [17.8, 0.3, 17.8, 1.1, 17.1, 1.5],
    [16.6, 1.8, 15.9, 1.8, 15.4, 1.8],
    [15.6, 2.4, 15.3, 3.3, 14.4, 3.5],
    [12.4, 3.9, 10.0, 4.1, 8.0, 4.1],
    [5.6, 4.1, 2.6, 3.8, 0, 3.1],
  ],
];
const OPEN_LINES: [[number, number], number[][]][] = [
  // Between the fingers, back toward the knuckles.
  [[16.8, -2.6], [[14.6, -2.2, 12.6, -2.0, 10.4, -2.0]]],
  [[17.4, -0.2], [[15.2, -0.1, 13.0, 0.1, 10.8, 0.2]]],
  [[15.4, 1.8], [[13.6, 2.0, 11.8, 2.2, 10.2, 2.3]]],
  // The ball of the thumb, and the heel of the hand.
  [[2.8, -2.4], [[4.6, -1.6, 6.2, -1.6, 7.8, -2.4]]],
  [[3.2, 1.6], [[5.2, 2.2, 7.0, 2.6, 8.6, 2.6]]],
  // A thumbnail.
  [[7.9, -7.6], [[8.4, -7.8, 8.8, -7.6, 8.9, -7.1]]],
];
/**
 * A hand pinching the stone between the tips of its finger and thumb, the other fingers curled under,
 * seen from the back: thumb on the +v side.
 */
const PINCH: [[number, number], number[][]] = [
  [0, -3.0],
  [
    [3.2, -3.4, 6.6, -3.6, 9.5, -3.3],
    [11.6, -3.1, 14.2, -2.6, 16.2, -1.4],
    [17.3, -0.7, 17.9, 0.2, 17.6, 0.9],
    [17.4, 1.5, 16.6, 1.6, 16.1, 1.0],
    [15.4, 0.2, 14.2, -0.4, 12.6, -0.5],
    [13.0, 0.4, 13.0, 1.6, 12.2, 2.3],
    [11.6, 2.8, 10.8, 2.8, 10.4, 2.6],
    [10.6, 3.2, 10.2, 3.8, 9.2, 3.9],
    [6.2, 4.2, 3.0, 4.0, 0, 3.3],
  ],
];
const PINCH_LINES: [[number, number], number[][]][] = [
  // The joints of the curled fingers, and the knuckle of the first.
  [[12.6, -0.5], [[11.8, -0.4, 11.2, 0.2, 11.1, 1.0]]],
  [[10.4, 2.6], [[10.0, 2.4, 9.4, 2.6, 9.2, 3.1]]],
  [[9.5, -3.3], [[9.9, -2.6, 10.0, -1.8, 9.7, -1.1]]],
];
/** The thumb of the pinching hand, laid along the palm, its tip meeting the finger's under the stone. */
const PINCH_THUMB: [[number, number], number[][]] = [
  [5.4, 2.4],
  [
    [8.4, 1.7, 12.0, 1.5, 15.0, 1.6],
    [16.0, 1.6, 16.9, 1.8, 17.0, 2.4],
    [17.1, 3.0, 16.4, 3.3, 15.4, 3.3],
    [12.4, 3.4, 9.4, 3.8, 6.4, 4.1],
  ],
];

/**
 * The finest lines: a few strokes running along the edge of a hand that is turned from the light, which
 * comes from the upper left. For the open hand, one set for each side; the pinching hand has one.
 */
const SHADE_HEEL: [[number, number], number[][]][] = [
  [[3.4, 2.6], [[6.2, 3.2, 9.6, 3.4, 13.2, 3.0]]],
  [[13.4, 2.6], [[14.3, 2.5, 14.9, 2.3, 15.3, 2.0]]],
  [[15.9, 1.0], [[16.5, 0.9, 16.9, 0.7, 17.1, 0.4]]],
];
const SHADE_THUMB: [[number, number], number[][]][] = [
  [[4.0, -4.1], [[5.0, -5.3, 6.2, -6.3, 7.6, -7.0]]],
  [[8.8, -3.0], [[10.8, -3.1, 12.8, -3.3, 14.9, -3.4]]],
  [[2.2, -2.7], [[2.5, -2.8, 2.8, -3.0, 3.1, -3.3]]],
];
const SHADE_PINCH: [[number, number], number[][]][] = [
  [[7.4, 3.5], [[10.0, 3.2, 12.6, 3.0, 15.0, 2.8]]],
  [[12.9, -1.1], [[14.2, -0.9, 15.4, -0.3, 16.4, 0.4]]],
  [[2.6, 2.7], [[3.4, 2.9, 4.2, 3.0, 5.0, 3.0]]],
];

/** A hand: its outline filled with the paper, and a few lines inside it for the fingers and creases. */
function hand(h: Hand): string {
  const at = placer(h);
  const [start, segs] = h.pose === 'pinch' ? PINCH : OPEN;
  let out = `<path d="${bez(at, start, segs)}" fill="${INK.bone}" stroke="${P}" stroke-width="0.5"/>`;
  let inner = '';
  for (const [s, g] of h.pose === 'pinch' ? PINCH_LINES : OPEN_LINES) inner += bez(at, s, g, false);
  out += lines(inner, 0.3, P);
  if (h.pose === 'pinch') out += `<path d="${bez(at, PINCH_THUMB[0], PINCH_THUMB[1])}" fill="${INK.bone}" stroke="${P}" stroke-width="0.5"/>` + lines(bez(at, [15.6, 1.8], [[16.1, 1.9, 16.5, 2.1, 16.6, 2.6]], false), 0.26, P);
  return out;
}

/** The finest lines of a hand, along its edge turned from the light, as path data; all the hands' go
 * down together, last. */
function shade(h: Hand): string {
  const at = placer(h);
  // Which side of the hand is turned from the light: the side whose outward way runs down and right.
  const o = at(0, 0);
  const v = at(0, 1);
  const shaded = h.pose === 'pinch' ? SHADE_PINCH : v.x - o.x + (v.y - o.y) > 0 ? SHADE_HEEL : SHADE_THUMB;
  let fine = '';
  for (const [s, g] of shaded) fine += bez(at, s, g, false);
  return fine;
}

/* ───────────── sleeves ───────────── */

/** The run of an arm from its cloud to its wrist: along it, across it, and points on it. */
function axis(h: Hand) {
  const dx = h.wrist.x - h.cloud.x;
  const dy = h.wrist.y - h.cloud.y;
  const len = Math.hypot(dx, dy);
  const a = pt(dx / len, dy / len);
  const n = pt(-a.y, a.x);
  // t from 0 at the cloud to 1 at the wrist; s across the sleeve.
  const at = (t: number, s: number) => pt(h.cloud.x + dx * t + n.x * s, h.cloud.y + dy * t + n.y * s);
  return { a, n, len, at };
}

/** A sleeve as a tube from the cloud to the wrist, wider or narrower at each end, with its cuff's opening. */
function tube(h: Hand, w0: number, w1: number, swell = 0.6, cuff = 1.6, t0 = 0, t1 = 1): { body: string; open: string } {
  const { at } = axis(h);
  const bend = BEND[HANDS.indexOf(h)] ?? 0;
  const side = (sgn: number) => [at(t0, (sgn * w0) / 2), at((t0 + t1) / 2, sgn * ((w0 + w1) / 4 + swell) + bend), at(t1, (sgn * w1) / 2)];
  const l = side(-1);
  const rr = side(1);
  const c = at(t1 + cuff / axis(h).len, 0);
  const body = `M${q(l[0])}Q${q(l[1])} ${q(l[2])}Q${q(c)} ${q(rr[2])}Q${q(rr[1])} ${q(rr[0])}Z`;
  const back = at(t1 - cuff / axis(h).len, 0);
  const open = `M${q(l[2])}Q${q(back)} ${q(rr[2])}`;
  return { body, open };
}

function sleeve(h: Hand, r: Rand): string {
  const { at, len } = axis(h);
  const fill = (d: string, w = 0.55) => `<path d="${d}" fill="${INK.bone}" stroke="${P}" stroke-width="${w}"/>`;
  let out = '';
  switch (h.kind) {
    case 'persian': {
      // A wide sleeve with an embroidered band at the cuff: lozenges between two rules.
      const t = tube(h, 15, 19, 0.8);
      out += fill(t.body) + lines(t.open, 0.35, P);
      const b0 = 1 - 4 / len;
      const b1 = 1 - 9 / len;
      let band = '';
      for (const tb of [b0, b1]) band += `M${q(at(tb, -9.3))}L${q(at(tb, 9.3))}`;
      let loz = '';
      for (let s = -7.2; s <= 7.3; s += 3.6) {
        const c = at((b0 + b1) / 2, s);
        const u = pt((at(b0, s).x - at(b1, s).x) / 2.4, (at(b0, s).y - at(b1, s).y) / 2.4);
        const v = pt((at(0, 1).x - at(0, 0).x) * 1.3, (at(0, 1).y - at(0, 0).y) * 1.3);
        loz += `M${q(pt(c.x + u.x, c.y + u.y))}L${q(pt(c.x + v.x, c.y + v.y))}L${q(pt(c.x - u.x, c.y - u.y))}L${q(pt(c.x - v.x, c.y - v.y))}Z`;
      }
      out += lines(band, 0.35, P) + `<path d="${loz}" fill="none" stroke="${P}" stroke-width="0.28"/>`;
      let dots = '';
      for (let s = -5.4; s <= 5.5; s += 3.6) {
        const c = at((b0 + b1) / 2, s);
        dots += `M${f1(c.x - 0.3)} ${f1(c.y)}h0.6`;
      }
      out += lines(dots, 0.7, P);
      // Long folds down the sleeve.
      out += lines(`M${q(at(0.12, -3))}Q${q(at(0.5, -4.2))} ${q(at(b1 - 0.03, -5))}M${q(at(0.2, 3.6))}Q${q(at(0.55, 4.6))} ${q(at(b1 - 0.04, 5.6))}`, 0.28, P);
      break;
    }
    case 'greek': {
      // The loose sleeve of a chiton, caught along the top with small brooches, falling in soft folds
      // to a wavy edge.
      const t = tube(h, 10, 15, 0.6, 1);
      out += fill(t.body, 0.5);
      const pins = [0.3, 0.52, 0.74].map((tp) => at(tp, -2.6 + tp * 0.6));
      let folds = '';
      pins.forEach((p, i) => {
        folds += `M${q(p)}Q${q(at(0.62 + i * 0.1, 1.2))} ${q(at(0.98, 2.6 + i * 1.8))}`;
        folds += `M${q(p)}Q${q(at(0.5 + i * 0.12, -4))} ${q(at(0.97, -4.6 + i * 1.6))}`;
      });
      out += lines(folds, 0.26, P);
      let wave = `M${q(at(1, -7.4))}`;
      for (let k = 0; k < 5; k++) wave += `Q${q(at(1 + (k % 2 ? -1.6 : 1.6) / len, -7.4 + k * 3 + 1.5))} ${q(at(1, -7.4 + (k + 1) * 3))}`;
      out += lines(wave, 0.32, P);
      let brooch = '';
      for (const p of pins) brooch += `M${f1(p.x - 0.8)} ${f1(p.y)}a0.8 0.8 0 1 0 1.6 0a0.8 0.8 0 1 0 -1.6 0`;
      out += `<path d="${brooch}" fill="${INK.bone}" stroke="${P}" stroke-width="0.35"/>`;
      break;
    }
    case 'linen': {
      // Fine linen, pleated close, all down its length.
      const t = tube(h, 11, 9.6, 0.4);
      out += fill(t.body) + lines(t.open, 0.35, P);
      let pleats = '';
      for (let s = -4.2; s <= 4.21; s += 1.05) pleats += `M${q(at(0.06, s * 1.1))}Q${q(at(0.5, s * 1.08 + 0.3))} ${q(at(0.97, s * 0.92))}`;
      out += lines(pleats, 0.22, P);
      break;
    }
    case 'wool': {
      // Plain wool, broad and heavy, in a few soft folds.
      const t = tube(h, 14, 18, 1.2, 2.2);
      out += fill(t.body, 0.6) + lines(t.open, 0.4, P);
      out += lines(`M${q(at(0.1, -2))}Q${q(at(0.55, -3.4))} ${q(at(0.86, -5.2))}M${q(at(0.3, 2.6))}Q${q(at(0.62, 3.4))} ${q(at(0.9, 4.6))}M${q(at(0.5, 5))}Q${q(at(0.75, 6.4))} ${q(at(0.92, 7.4))}`, 0.32, P);
      break;
    }
    case 'slashed': {
      // A puffed sleeve banded in three, slashed to show the lining through.
      const t = tube(h, 13.5, 9, 1.2, 1.2);
      out += fill(t.body) + lines(t.open, 0.35, P);
      let bands = '';
      let slits = '';
      for (const tb of [0.26, 0.52, 0.76]) {
        const w = 6.9 - tb * 2.6;
        bands += `M${q(at(tb, -w))}Q${q(at(tb + 0.03, 0))} ${q(at(tb, w))}`;
      }
      for (const [tc, s] of [[0.13, -3], [0.13, 2.4], [0.39, -2.6], [0.39, 2.8], [0.64, -2.2], [0.64, 2.2], [0.88, 0]]) {
        const hl = 0.075;
        slits += `M${q(at(tc - hl, s))}Q${q(at(tc, s + 1))} ${q(at(tc + hl, s))}Q${q(at(tc, s - 1))} ${q(at(tc - hl, s))}Z`;
      }
      out += lines(bands, 0.32, P) + `<path d="${slits}" fill="${P}" opacity="0.82"/>`;
      break;
    }
    case 'ruff': {
      // A close sleeve quilted in a lattice, and a ruff at the wrist.
      const t = tube(h, 11, 8.6, 0.5, 0.8);
      out += fill(t.body);
      let lattice = '';
      for (let k = -2; k <= 3; k++) {
        lattice += `M${q(at(0.1 + k * 0.16, -5))}L${q(at(0.1 + k * 0.16 + 0.3, 5))}`;
        lattice += `M${q(at(0.1 + k * 0.16, 5))}L${q(at(0.1 + k * 0.16 + 0.3, -5))}`;
      }
      out += `<g>${lines(clipLines(lattice, h, 0.02, 0.88, 4.6), 0.22, P)}</g>`;
      // The ruff: a stiff band of pleats round the wrist, scalloped at both edges, its folds showing as
      // little hooks.
      const { a, n } = axis(h);
      const c = at(1, 0.2);
      const ring = (u: number, v: number) => pt(c.x + n.x * u + a.x * v, c.y + n.y * u + a.y * v);
      const k = 8;
      const span = 15.6;
      let band = `M${q(ring(-span / 2, -2))}`;
      for (let i = 0; i < k; i++) band += `Q${q(ring(-span / 2 + ((i + 0.5) * span) / k, -3.6))} ${q(ring(-span / 2 + ((i + 1) * span) / k, -2))}`;
      band += `Q${q(ring(span / 2 + 1.2, 0))} ${q(ring(span / 2, 2))}`;
      for (let i = k - 1; i >= 0; i--) band += `Q${q(ring(-span / 2 + ((i + 0.5) * span) / k, 3.8))} ${q(ring(-span / 2 + (i * span) / k, 2))}`;
      band += `Q${q(ring(-span / 2 - 1.2, 0))} ${q(ring(-span / 2, -2))}Z`;
      out += `<path d="${band}" fill="${INK.bone}" stroke="${P}" stroke-width="0.42"/>`;
      let hooks = '';
      for (let i = 1; i < k; i++) {
        const u = -span / 2 + (i * span) / k;
        hooks += `M${q(ring(u, -2.1))}Q${q(ring(u + 1.1, 0))} ${q(ring(u, 2.1))}`;
      }
      out += lines(hooks, 0.24, P);
      break;
    }
    case 'coat': {
      // A dark wool coat, its shirt cuff showing with a link through it; and on the coat, a moth.
      const shirt = tube(h, 8.6, 8.2, 0, 1.4);
      const coat = tube({ ...h, wrist: at(1 - 3.4 / len, 0) }, 12.5, 11, 0.5, 1.2);
      out += fill(shirt.body, 0.45);
      const link = at(1 - 1.6 / len, 2.6);
      out += `<ellipse cx="${f1(link.x)}" cy="${f1(link.y)}" rx="1" ry="0.75" fill="${INK.bone}" stroke="${INK.brass}" stroke-width="0.4"/>`;
      out += fill(coat.body, 0.55);
      let hatch = '';
      for (let s = -5.6; s <= 5.61; s += 0.8) hatch += `M${q(at(0.02, s * 1.04))}Q${q(at(0.45, s * 1.06 + 0.25))} ${q(at(1 - 3.6 / len, s * 0.92))}`;
      out += lines(hatch, 0.42, P);
      out += lines(coat.open, 0.4, P);
      out += moth(at(0.55, -1.6), (h.angle + 64 + jit(r) * 4) % 360);
      break;
    }
    case 'bare': {
      const arm = tube(h, 9, 7.2, 0.4, 0);
      out += fill(arm.body, 0.5) + lines(`M${q(at(0.3, 1.2))}Q${q(at(0.6, 1.8))} ${q(at(0.9, 1.4))}`, 0.26, P);
      break;
    }
  }
  return out;
}

/** The lattice of the quilted sleeve, clipped to the sleeve. */
function clipLines(d: string, h: Hand, t0: number, t1: number, half: number): string {
  const { at, a, n } = axis(h);
  const o = at(0, 0);
  let out = '';
  for (const m of d.matchAll(/M(-?[\d.]+) (-?[\d.]+)L(-?[\d.]+) (-?[\d.]+)/g)) {
    const p = pt(+m[1], +m[2]);
    const e = pt(+m[3], +m[4]);
    const local = (x: Pt) => {
      const dx = x.x - o.x;
      const dy = x.y - o.y;
      return [(dx * a.x + dy * a.y) / axis(h).len, dx * n.x + dy * n.y];
    };
    let [ta, sa] = local(p);
    let [tb, sb] = local(e);
    // Clip the segment to the box t0..t1, -half..half in the sleeve's own terms.
    let u0 = 0;
    let u1 = 1;
    const clip = (pv: number, qv: number) => {
      if (pv === 0) return qv >= 0;
      const r = qv / pv;
      if (pv < 0) u0 = Math.max(u0, r);
      else u1 = Math.min(u1, r);
      return true;
    };
    const dt = tb - ta;
    const ds = sb - sa;
    if (clip(-dt, ta - t0) && clip(dt, t1 - ta) && clip(-ds, sa + half) && clip(ds, half - sa) && u1 > u0) {
      const A = pt(p.x + (e.x - p.x) * u0, p.y + (e.y - p.y) * u0);
      const B = pt(p.x + (e.x - p.x) * u1, p.y + (e.y - p.y) * u1);
      out += `M${q(A)}L${q(B)}`;
    }
    void ta; void tb; void sa; void sb;
    ta = tb; sa = sb;
  }
  return out;
}

/** The moth: two pairs of wings spread flat, a body, two feelers; very small. */
function moth(c: Pt, deg: number): string {
  const k = (deg * Math.PI) / 180;
  const at = (u: number, v: number) => pt(c.x + u * Math.cos(k) - v * Math.sin(k), c.y + u * Math.sin(k) + v * Math.cos(k));
  const wing = (sg: number) => `M${q(at(0.4, 0))}L${q(at(1.6, sg * 2.6))}Q${q(at(0.2, sg * 3.1))} ${q(at(-0.5, sg * 2.2))}L${q(at(-0.2, 0))}Z` + `M${q(at(-0.2, 0))}L${q(at(-1.6, sg * 1.7))}Q${q(at(-2.3, sg * 0.8))} ${q(at(-1.6, 0))}Z`;
  let out = `<path d="${wing(1)}${wing(-1)}" fill="${CX.slipPaper}" stroke="${P}" stroke-width="0.22"/>`;
  out += lines(`M${q(at(1.2, 0))}L${q(at(-1.7, 0))}M${q(at(1.1, 0.2))}Q${q(at(2.2, 0.5))} ${q(at(2.6, 1.3))}M${q(at(1.1, -0.2))}Q${q(at(2.2, -0.5))} ${q(at(2.6, -1.3))}`, 0.25, P);
  return out;
}

/* ───────────── the stone and its road ───────────── */

/** Where the stone lay in each hand: just over an upturned palm, just under one turned down. */
function palm(h: Hand): Pt {
  const at = placer(h);
  return h.pose === 'pinch' ? at(18.7, 1.75) : at(12.5, -4.4);
}

/** The road the stone took, from the first palm to the hand that has it now, ruled in fine dots. */
function path(): string {
  const stops = HANDS.slice(0, 7).map(palm);
  // A smooth curve through the palms, as cubic pieces (Catmull-Rom), dotted by its dash.
  let d = `M${q(stops[0])}`;
  for (let i = 0; i < stops.length - 1; i++) {
    const p0 = stops[Math.max(0, i - 1)];
    const p1 = stops[i];
    const p2 = stops[i + 1];
    const p3 = stops[Math.min(stops.length - 1, i + 2)];
    d += `C${q(pt(p1.x + (p2.x - p0.x) / 6, p1.y + (p2.y - p0.y) / 6))} ${q(pt(p2.x - (p3.x - p1.x) / 6, p2.y - (p3.y - p1.y) / 6))} ${q(p2)}`;
  }
  return lines(d, 0.55, P, ' stroke-dasharray="0 2.1"');
}

/** The stone itself, in gold leaf, pinched in the Victorian fingers, and ringing a little as stones do. */
function stone(h: Hand): string {
  const c = palm(h);
  const rx = 2.2 * S;
  const ry = 1.85 * S;
  let rays = '';
  for (let k = 0; k < 11; k++) {
    const a = ((-40 + k * 26) * Math.PI) / 180;
    if (k === 6 || k === 7) continue;
    const r0 = 5.6 + (k % 2) * 0.8;
    const r1 = r0 + 2.6 + (k % 3) * 1.1;
    rays += `M${f1(c.x + Math.cos(a) * r0)} ${f1(c.y + Math.sin(a) * r0)}L${f1(c.x + Math.cos(a) * r1)} ${f1(c.y + Math.sin(a) * r1)}`;
  }
  return lines(rays, 0.26, P) + `<ellipse cx="${f1(c.x)}" cy="${f1(c.y)}" rx="${f1(rx)}" ry="${f1(ry)}" fill="${INK.gilt}" stroke="${INK.brass}" stroke-width="0.4"/>` +
    lines(`M${f1(c.x + rx * 0.9)} ${f1(c.y - ry * 0.3)}A${f1(rx)} ${f1(ry)} 0 0 1 ${f1(c.x - rx * 0.3)} ${f1(c.y + ry * 0.96)}`, 0.42, P);
}

/* ───────────── clouds ───────────── */

type Billow = readonly [number, number, number, number];

/** A small heaped cloud for each arm to come out of: a back row of billows and a front row, no two alike. */
function puff(h: Hand, r: Rand): Billow[] {
  const { x, y } = h.cloud;
  const f = h.top ? 1 : -1;
  const out: Billow[] = [];
  for (const dx of [-11, 1, 12]) {
    const rx = 8.4 + r() * 2.2;
    out.push([x + dx + jit(r) * 2, y - f * (3.2 + r() * 1.4), rx, rx * (0.72 + r() * 0.08)]);
  }
  for (const dx of [-6.5, 7]) {
    const rx = 7 + r() * 1.8;
    out.push([x + dx + jit(r) * 1.6, y + f * (3 + r()), rx, rx * (0.7 + r() * 0.08)]);
  }
  const end = r() < 0.5 ? -1 : 1;
  out.push([x + end * (19 + r() * 2), y + f * (0.6 + r()), 5.2 + r(), 4 + r() * 0.6]);
  return out;
}

function reach(h: Hand, r: Rand): string {
  let out = '';
  if (h.pose === 'pinch') out += stone(h);
  out += hand(h);
  out += sleeve(h, r);
  out += cloud(puff(h, r), r);
  return out;
}

function cloud(billows: readonly Billow[], r: Rand): string {
  // Each billow's edge where it shows: fine on the side the light comes from, fuller on the side away
  // from it, with a second line under that.
  let light = '';
  let dark = '';
  let under = '';
  billows.forEach(([x, y, rx, ry], i) => {
    const others = billows.filter((_, j) => j !== i);
    const open = (p: Pt) => {
      const a = Math.atan2((p.y - y) / ry, (p.x - x) / rx);
      return !inside(billows, pt(p.x + Math.cos(a) * 2.6, p.y + Math.sin(a) * 2.6), 0);
    };
    for (const [a0, a1] of spans(x, y, rx, ry, 4, (p) => !inside(others, p, 0.1) && open(p))) {
      if (((a1 - a0) * Math.PI * (rx + ry)) / 360 < 3) continue;
      for (const [b0, b1] of clipSpan(a0, a1, -30, 165)) dark += arc(x, y, rx, ry, b0, b1);
      for (const [b0, b1] of clipSpan(a0, a1, 165, 330)) light += arc(x, y, rx, ry, b0, b1);
      if (i === 3 || i === 4) for (const [b0, b1] of clipSpan(a0, a1, 25, 140)) under += arc(x - 0.2, y - 0.25, rx - 0.12, ry - 0.15, b0, b1);
    }
  });
  let body = '';
  for (const [x, y, rx, ry] of billows) body += `M${f1(x - rx + 0.3)} ${f1(y)}a${f1(rx - 0.3)} ${f1(ry - 0.3)} 0 1 0 ${f1(2 * (rx - 0.3))} 0a${f1(rx - 0.3)} ${f1(ry - 0.3)} 0 1 0 ${f1(-2 * (rx - 0.3))} 0Z`;
  // A wisp drawn out from its outer end.
  const end = billows[billows.length - 1];
  const side = end[0] > billows[1][0] ? 1 : -1;
  const wx = end[0] + side * end[2] * 0.7;
  const wy = end[1] + end[3] * 0.55;
  const wisp = `M${f1(wx)} ${f1(wy)}Q${f1(wx + side * 7)} ${f1(wy + 1.2)} ${f1(wx + side * (14 + r() * 4))} ${f1(wy + 0.2)}M${f1(wx - side * 1)} ${f1(wy + 1.8)}Q${f1(wx + side * 5)} ${f1(wy + 2.8)} ${f1(wx + side * (10 + r() * 3))} ${f1(wy + 2.3)}`;
  return `<path d="${body}" fill="${INK.bone}"/>` + levels(billows, r, 2.1, 0.78, [0.2, 0.32]) + lines(light, 0.32, P) + lines(dark, 0.52, P) + lines(under, 0.3, P) + lines(wisp, 0.24, P);
}

function levels(forms: readonly Billow[], r: Rand, gap: number, reach: number, widths: readonly number[]): string {
  const rows = widths.map(() => '');
  const near = (b: Billow) => b[1] + b[3];
  for (const b of forms) {
    const [x, y, rx, ry] = b;
    const front = forms.filter((o) => o !== b && near(o) > near(b));
    const cx = x - rx * 0.4;
    const cy = y - ry * 0.5;
    const y0 = y - ry * 0.25 + r() * gap * 0.6;
    for (let yy = y0; yy < y + ry - 0.45; yy += gap * (0.94 + r() * 0.12)) {
      const f = (yy - y0) / (y + ry - y0);
      let run: number[] = [];
      const flush = () => {
        const a = run[0];
        const e = run[run.length - 1];
        if (run.length > 1 && e - a > 1.8) {
          const bow = (0.15 + f * 0.55) * Math.min(1, (e - a) / rx) * (ry / 6);
          rows[Math.min(widths.length - 1, Math.floor(f * widths.length))] += `M${f1(a)} ${f1(yy)}Q${f1((a + e) / 2)} ${f1(yy + bow * 2)} ${f1(e)} ${f1(yy)}`;
        }
        run = [];
      };
      for (let xx = x - rx; xx <= x + rx; xx += 0.6) {
        const p = pt(xx, yy);
        const d = Math.hypot((xx - cx) / rx, (yy - cy) / ry);
        if (inside([b], p, 0.55) && !inside(front, p, -0.35) && d > reach + jit(r) * 0.03) run.push(xx);
        else flush();
      }
      flush();
    }
  }
  return rows.map((d, i) => lines(d, widths[i], P)).join('');
}

function inside(billows: readonly Billow[], p: Pt, pad: number): boolean {
  return billows.some(([x, y, rx, ry]) => ((p.x - x) / (rx - pad)) ** 2 + ((p.y - y) / (ry - pad)) ** 2 < 1);
}

function spans(x: number, y: number, rx: number, ry: number, step: number, ok: (p: Pt) => boolean): [number, number][] {
  const at = (a: number) => pt(x + Math.cos((a * Math.PI) / 180) * rx, y + Math.sin((a * Math.PI) / 180) * ry);
  const out: [number, number][] = [];
  let start = -1;
  let base = 0;
  for (let a = 0; a < 360; a += step) if (!ok(at(a))) { base = a; break; }
  for (let a = base; a <= base + 360; a += step) {
    const good = a < base + 360 && ok(at(a));
    if (good && start < 0) start = a;
    if (!good && start >= 0) {
      if (a - step > start) out.push([start, a - step]);
      start = -1;
    }
  }
  return out;
}

function clipSpan(a0: number, a1: number, lo: number, hi: number): [number, number][] {
  const out: [number, number][] = [];
  for (const k of [-720, -360, 0, 360, 720]) {
    const s = Math.max(a0, lo + k);
    const e = Math.min(a1, hi + k);
    if (e - s > 2) out.push([s, e]);
  }
  return out;
}

function arc(x: number, y: number, rx: number, ry: number, a0: number, a1: number): string {
  const p = (a: number) => `${f1(x + Math.cos((a * Math.PI) / 180) * rx)} ${f1(y + Math.sin((a * Math.PI) / 180) * ry)}`;
  return `M${p(a0)}A${f1(rx)} ${f1(ry)} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${p(a1)}`;
}

/* ───────────── small things ───────────── */

const f1 = (n: number) => (Math.round(n * 10) / 10).toString();
const q = (p: Pt) => `${f1(p.x)} ${f1(p.y)}`;

function tight(markup: string): string {
  return markup.replace(/ d="([^"]*)"/g, (_, d: string) => ` d="${d.replace(/-?\d*\.\d+/g, (v) => f1(parseFloat(v)))}"`);
}
