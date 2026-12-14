import { INK } from '../palette';
import { jit, rand, type Pt, type Rand } from '../rough';
import { EVEN, SWELL, TAPER, inPoly, n2, noise2, pen, poly, pt, resample, rowsBetween, smooth, spline, toneLines, toneRows, type Profile } from '../ink';
import { IMG, IMG_B, IMG_R, type PlateDef } from './frame';

/**
 * The Thinning Smoke. A plate of five figures, all of one picture: a practitioner leaning out of a
 * wing chair to blow a smoke ring from a long clay pipe, and the ring is square, like a board. Each
 * figure is pulled from the same copper with less ink than the one before, the way a worn plate
 * prints: the shallow cuts go first, then the tone, then the outlines break, until Fig. 5 is a few
 * hairs of a man in a chair. His ring, in Fig. 5, is as sharp as it was in Fig. 1. There is no Fig. 6.
 */

const PAPER = INK.bone;
const LAC = INK.lacquer;
const ITALIC = 'font-family="IM Fell English, serif" font-style="italic"';

/* ───────────── the sheet: five impressions in a grid of six ───────────── */

const PW = 78;
const PH = 54;
const GUT = 6;
const X0 = IMG.x + 5;
const Y0 = IMG.y + 5;
const ROW = PH + 11;
const CELLS: [number, number][] = [[X0, Y0], [X0 + PW + GUT, Y0], [X0, Y0 + ROW], [X0 + PW + GUT, Y0 + ROW], [X0, Y0 + 2 * ROW]];
/** How much ink each pull took, Fig. 1 to Fig. 5. */
const INKS = [1, 0.78, 0.56, 0.35, 0.15];

/* ───────────── the worn copper ───────────── */

const WEAR_FINE = noise2(4517, 1.6);
const WEAR_MID = noise2(2207, 4.3);
const WEAR_BROAD = noise2(8803, 9.5);
/** How sound the copper still is here, 0 worn through to 1 crisp: one plate for every pull. */
const wear = (x: number, y: number) => Math.max(0, Math.min(1, (WEAR_FINE(x, y) * 0.34 + WEAR_MID(x, y) * 0.36 + WEAR_BROAD(x, y) * 0.3 - 0.5) * 2.5 + 0.5));
/** The same, without its finest grain: a long ruled line wears in long stretches, not in dashes. */
const wearLong = (x: number, y: number) => Math.max(0, Math.min(1, (WEAR_MID(x, y) * 0.5 + WEAR_BROAD(x, y) * 0.5 - 0.5) * 2.6 + 0.5));

const lengthOf = (p: readonly Pt[]) => {
  let s = 0;
  for (let i = 1; i < p.length; i++) s += Math.hypot(p[i].x - p[i - 1].x, p[i].y - p[i - 1].y);
  return s;
};

/**
 * One pull of the plate. Its hatching is gathered by width into a single group, its pen strokes into
 * a single path: the order of ink on ink does not matter, and whatever must stay paper is left out of
 * the tone where it is computed instead of painted over afterward.
 */
class Pull {
  private hatch = new Map<string, string>();
  private strokes = new Strokes();
  private paperLines = '';
  constructor(readonly ink: number, private readonly seeds: readonly number[]) {}
  private s = 0;
  seed() { return this.seeds[this.s++ % this.seeds.length]; }

  /**
   * A line cut `depth` deep (0 a scratch, 1 the deepest the burin goes), as it prints at this pull:
   * thinner, and broken wherever the copper has worn past the cut. `skip` leaves out what is behind.
   */
  cut(pts: readonly Pt[], width: number, depth: number, opts: { profile?: Profile; min?: number; straight?: boolean; step?: number; skip?: (x: number, y: number) => boolean } = {}) {
    this.strokes.add(cutPath(pts, width, this.ink, depth, opts));
  }

  /**
   * Tone by line in a region: two interleaved sets of lines, the shallow set wearing away faster
   * than the deep, so a worn pull has fewer lines as well as thinner ones.
   */
  tone(box: [number, number, number, number], angle: number, gap: number, t: (x: number, y: number) => number, opts: { max?: number; step?: number; wave?: number; shallow?: boolean } = {}) {
    const seed = this.seed();
    const o = { max: opts.max ?? gap * 0.8, floor: 0.05 + (1 - this.ink) * 0.09, min: 0.1, wave: opts.wave ?? gap * 0.18, step: opts.step ?? 0.75 };
    this.absorb(toneLines(box, angle, gap * 2, this.printed(t, opts.shallow ? 2.6 : 1.25), { ...o, r: rand(seed), phase: 0 }));
    this.absorb(toneLines(box, angle, gap * 2, this.printed(t, opts.shallow ? 3.6 : 2.6), { ...o, r: rand(seed), phase: 0.5 }));
  }

  /** Level rows, the same way: every other row shallow. */
  rows(ys: readonly number[], x0: number, x1: number, t: (x: number, y: number) => number, max: number) {
    const seed = this.seed();
    const o = { max, floor: 0.05 + (1 - this.ink) * 0.09, min: 0.1, step: 0.85 };
    this.absorb(toneRows(ys.filter((_, i) => i % 2 === 0), x0, x1, this.printed(t, 1.25), { ...o, r: rand(seed) }));
    this.absorb(toneRows(ys.filter((_, i) => i % 2 === 1), x0, x1, this.printed(t, 2.6), { ...o, r: rand(seed + 1) }));
  }

  /** A reserved line of paper, for a highlight cut out of a dark thing. */
  paper(d: string) { this.paperLines += d; }

  private printed(t: (x: number, y: number) => number, power: number) {
    const k = this.ink ** power;
    const ink = this.ink;
    return (x: number, y: number) => {
      const v = t(x, y);
      if (v <= 0) return 0;
      return v * k * (1 - (1 - ink) * 0.6 * (1 - wear(x, y)));
    };
  }

  private absorb(markup: string) {
    for (const m of markup.matchAll(/<path d="([^"]*)" stroke-width="([^"]*)"\/>/g)) this.hatch.set(m[2], (this.hatch.get(m[2]) ?? '') + m[1]);
  }

  print(): string {
    let out = '';
    if (this.hatch.size) out += `<g fill="none" stroke="currentColor" stroke-linecap="round">${[...this.hatch].map(([w, d]) => `<path d="${d}" stroke-width="${w}"/>`).join('')}</g>`;
    if (this.paperLines) out += `<path d="${this.paperLines}" fill="none" stroke="${PAPER}" stroke-width="${n2(0.34 * Math.max(0.3, this.ink))}" stroke-linecap="round"/>`;
    return out + this.strokes.print();
  }
}

interface Cut { fill: string; hair: string; w: number }

/** Coordinates to one decimal: for filled strokes wide enough that a twentieth of a unit is nothing. */
const tenth = (d: string) => d.replace(/-?\d+\.\d+/g, (m) => (Math.round(parseFloat(m) * 10) / 10).toString());

function cutPath(pts: readonly Pt[], width: number, ink: number, depth: number, opts: { profile?: Profile; min?: number; straight?: boolean; step?: number; skip?: (x: number, y: number) => boolean } = {}): Cut {
  const profile = opts.profile ?? EVEN;
  const min = opts.min ?? 0.45;
  const step = opts.step ?? (opts.straight ? 2.4 : 1.0);
  const path = opts.straight ? pts : spline(pts, 4);
  const even = resample(path, Math.max(3, Math.ceil(lengthOf(path) / 0.4)));
  const limit = ink >= 0.999 ? -1 : (1 - ink) * 0.95 - depth * 0.32;
  const sound = opts.straight ? wearLong : wear;
  const w = width * Math.max(0.17, ink ** 0.9);
  // A hairline is a plain stroke; anything heavier is a pen stroke that can swell and taper.
  const hairline = w < 0.36;
  let fill = '';
  let hair = '';
  let run: Pt[] = [];
  let whole = true;
  const flush = () => {
    if (run.length >= 3) {
      const pts2 = resample(run, Math.max(2, Math.ceil(lengthOf(run) / step) + 1));
      if (hairline) hair += poly(pts2);
      else fill += tenth(pen(pts2, w, { profile: whole ? profile : SWELL, min: whole ? min : 0.3, straight: true }));
    }
    run = [];
  };
  for (const p of even) {
    if (sound(p.x, p.y) > limit && !(opts.skip && opts.skip(p.x, p.y))) run.push(p);
    else { whole = false; flush(); }
  }
  flush();
  return { fill, hair, w: Math.round(w * 100) / 100 };
}

/** Pen strokes and hairlines gathered for printing: one path for the strokes, one per hairline weight. */
class Strokes {
  private fills = '';
  private hairs = new Map<number, string>();
  add(c: Cut) {
    this.fills += c.fill;
    if (c.hair) this.hairs.set(c.w, (this.hairs.get(c.w) ?? '') + c.hair);
  }
  print(): string {
    let out = this.fills ? `<path d="${this.fills}" fill="${LAC}"/>` : '';
    for (const [w, d] of this.hairs) out += `<path d="${d}" fill="none" stroke="${LAC}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
    return out;
  }
}

/** The outline of a limb along `pts`, `w0` wide at its start and `w1` at its end. */
function limb(pts: readonly Pt[], w0: number, w1: number): Pt[] {
  const path = spline(pts, 5);
  const n = path.length;
  const left: Pt[] = [];
  const right: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const a = path[Math.max(0, i - 1)];
    const b = path[Math.min(n - 1, i + 1)];
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const nx = -(b.y - a.y) / len;
    const ny = (b.x - a.x) / len;
    const w = (w0 + ((w1 - w0) * i) / (n - 1)) / 2;
    left.push(pt(path[i].x + nx * w, path[i].y + ny * w));
    right.push(pt(path[i].x - nx * w, path[i].y - ny * w));
  }
  return [...left, ...right.reverse()];
}

/** A smooth closed outline through the points. */
const closed = (pts: readonly Pt[], steps = 4) => spline([...pts, pts[0], pts[1]], steps).slice(0, -steps);

/** A region test with a quick box check first. */
function region(pts: readonly Pt[]): (x: number, y: number) => boolean {
  const xs = pts.map((p) => p.x);
  const ys = pts.map((p) => p.y);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const inside = inPoly(pts);
  return (x, y) => x >= x0 && x <= x1 && y >= y0 && y <= y1 && inside(x, y);
}

/* ───────────── the picture, in the coordinates of one figure (PW × PH) ───────────── */

const DADO = 23.6;
const SKIRT = 34.2;
const WALL_FOOT = 37;

// The wing chair, its near side: a raked back, the wing standing forward like an ear and sweeping
// down into a big rolled arm, the scroll at the arm's end, the skirt along the bottom.
const CHAIR = closed([
  pt(10.0, 36.4), pt(8.9, 31), pt(7.9, 23), pt(7.3, 15), pt(7.2, 9.6), pt(8.2, 6.4), pt(10.6, 4.8), pt(14.2, 4.2), pt(17.6, 4.4), pt(20.2, 5.8),
  pt(21.2, 8.6), pt(20.8, 12.0), pt(19.4, 15.2), pt(18.6, 18.0), pt(19.0, 20.0), pt(20.4, 20.9), pt(25.0, 20.5), pt(29.4, 20.5), pt(31.8, 20.9),
  pt(33.8, 22.4), pt(34.3, 24.6), pt(33.4, 26.6), pt(32.2, 27.3), pt(32.0, 29.5), pt(32.2, 34.1), pt(33.4, 34.5), pt(33.4, 36.4), pt(24, 36.5), pt(16, 36.5),
]);
const inChair = region(CHAIR);
const SCROLL = pt(31.7, 23.9);
const inScroll = (x: number, y: number) => Math.hypot(x - SCROLL.x, (y - SCROLL.y) * 0.95) < 2.25;
const inRoll = (x: number, y: number) => x > 19.4 && y < 23.6 && inChair(x, y) && !inScroll(x, y);
const CUSHION = closed([pt(32.0, 30.0), pt(35.0, 30.1), pt(35.8, 31.4), pt(35.6, 33.6), pt(32.2, 33.8)], 3);
const inCushion = region(CUSHION);

// The sitter, leaning out of it to blow, head back, eyes shut.
const HEAD = pt(24.9, 9.6);
const HR = 2.35;
const TILT = (-15 * Math.PI) / 180;
const H = (px: number, py: number) => {
  const ox = px * HR;
  const oy = py * HR;
  return pt(HEAD.x + ox * Math.cos(TILT) - oy * Math.sin(TILT), HEAD.y + ox * Math.sin(TILT) + oy * Math.cos(TILT));
};
const FACE = closed([H(-0.92, 0.05), H(-0.82, -0.78), H(-0.1, -1.1), H(0.68, -0.8), H(0.92, -0.3), H(1.02, 0.02), H(1.6, 0.4), H(1.02, 0.52), H(1.2, 0.68), H(1.04, 0.84), H(0.88, 1.02), H(0.3, 1.16), H(-0.35, 1.02), H(-0.8, 0.64)], 3);
const inFace = region(FACE);
const CAP = [H(-1.05, -0.28), H(-0.98, -1.56), H(0.86, -1.76), H(0.95, -0.58)];
const inCap = region(CAP);
const JACKET = closed([pt(22.2, 12.0), pt(20.0, 13.3), pt(18.4, 15.8), pt(17.2, 20), pt(16.4, 25), pt(16.2, 29.6), pt(22, 30.2), pt(28.6, 29.6), pt(27.6, 24.5), pt(27.0, 19.6), pt(26.4, 15.4), pt(25.2, 12.9), pt(24.0, 12.0)], 3);
const inJacket = region(JACKET);
const COLLAR = [pt(23.5, 11.9), pt(25.5, 12.5), pt(24.9, 14.3)];
const inCollar = region(COLLAR);
const SLEEVE_PATH = [pt(22.8, 14.0), pt(23.9, 17.2), pt(25.1, 19.6), pt(27.2, 18.8), pt(28.6, 17.6)];
const SLEEVE = limb(SLEEVE_PATH, 2.7, 2.0);
const inSleeve = region(SLEEVE);
const inSleeveHalo = region(limb(SLEEVE_PATH, 3.5, 2.8));
const HAND = pt(29.4, 17.1);
const inHand = (x: number, y: number) => Math.hypot(x - HAND.x - 0.1, y - HAND.y - 0.45) < 1.25;
const NEAR_LEG = limb([pt(24, 27.2), pt(30, 26.0), pt(34.0, 25.4), pt(36.2, 28.0), pt(37.8, 33.2), pt(38.5, 35.7)], 2.9, 2.0);
const inNearLeg = region(NEAR_LEG);
const FAR_LEG = limb([pt(24, 28.8), pt(30, 28.6), pt(33.2, 28.8), pt(34.3, 32), pt(35.0, 36.5), pt(35.3, 40.4)], 2.8, 2.0);
const inFarLeg = region(FAR_LEG);
const NEAR_SLIPPER = closed([pt(37.4, 35.2), pt(38.2, 37.4), pt(41.4, 37.9), pt(43.2, 37.0), pt(43.9, 35.8), pt(42.2, 36.6), pt(39.8, 35.7), pt(38.7, 34.7)], 3);
const inNearSlipper = region(NEAR_SLIPPER);
const FAR_SLIPPER = closed([pt(34.1, 40.0), pt(34.3, 41.8), pt(39.4, 42.0), pt(40.9, 41.3), pt(41.3, 40.4), pt(39.0, 40.7), pt(36.4, 39.8)], 3);
const inFarSlipper = region(FAR_SLIPPER);
const STEM = [pt(28.2, 16.2), pt(29.6, 17.3), pt(33.2, 19.5), pt(37.2, 21.0), pt(40.6, 21.6)];
const BOWL = closed([pt(40.0, 19.7), pt(40.2, 21.4), pt(40.9, 22.6), pt(41.6, 22.5), pt(42.2, 21.2), pt(42.4, 19.6)], 3);
const inBowl = region(BOWL);
const WISP = [pt(41.3, 19.3), pt(42.1, 17.1), pt(41.2, 14.6), pt(42.4, 11.9), pt(44.0, 9.6), pt(43.5, 6.6), pt(44.8, 3.8)];

/** The leather of the chair's near side: lit along the top and the back's edge, darkening downward. */
function chairTone(x: number, y: number): number {
  let v = 0.56 + 0.3 * smooth(22, 36, y) + 0.08 * smooth(12, 32, x);
  v -= 0.28 * (1 - smooth(7.4, 10.6, x));
  v -= 0.22 * (1 - smooth(4.4, 11, y));
  if (x > 17.5 && y < 20.5) v += 0.14 * smooth(16, 20.5, x); // the wing turning away
  return v;
}

/** Everything of the sitter and his chair that stands in front of the wall. */
const sitter = (x: number, y: number) => inChair(x, y) || inJacket(x, y) || inFace(x, y) || inCap(x, y) || inSleeve(x, y) || inNearLeg(x, y) || inFarLeg(x, y) || inCushion(x, y) || inNearSlipper(x, y) || inFarSlipper(x, y);

/* ───────────── the ring ───────────── */

// A rounded square of smoke, turned toward us and away to the right as it goes.
const RING = { c: pt(58.2, 12.0), side: 13.8, tube: 1.75, corner: 2.6 };
const DEG = Math.PI / 180;
const ROLL = -9 * DEG;
const YAW = 33 * DEG;
const PITCH = 22 * DEG;
type V3 = [number, number, number];
function orient(u: number, v: number, w: number): V3 {
  const x = u * Math.cos(ROLL) - v * Math.sin(ROLL);
  const y = u * Math.sin(ROLL) + v * Math.cos(ROLL);
  const x2 = x * Math.cos(YAW) + w * Math.sin(YAW);
  const z2 = -x * Math.sin(YAW) + w * Math.cos(YAW);
  return [x2, y * Math.cos(PITCH) - z2 * Math.sin(PITCH), y * Math.sin(PITCH) + z2 * Math.cos(PITCH)];
}
/** The centre line, evenly spaced, each point with its outward normal in the ring's plane. */
const RING_LINE: { c: V3; n: V3 }[] = (() => {
  const a = RING.side / 2;
  const rc = RING.corner;
  const raw: Pt[] = [];
  for (const [cx, cy, a0] of [[a - rc, a - rc, 0], [-(a - rc), a - rc, 90], [-(a - rc), -(a - rc), 180], [a - rc, -(a - rc), 270]] as const) {
    for (let k = 0; k <= 8; k++) {
      const t = ((a0 + (k / 8) * 90) * Math.PI) / 180;
      raw.push(pt(cx + Math.cos(t) * rc, cy + Math.sin(t) * rc));
    }
  }
  raw.push(raw[0]);
  const path = resample(raw, 181);
  path.pop();
  return path.map((p, i) => {
    const q = path[(i + 1) % path.length];
    const o = path[(i - 1 + path.length) % path.length];
    const tl = Math.hypot(q.x - o.x, q.y - o.y) || 1;
    return { c: orient(p.x, p.y, 0), n: orient((q.y - o.y) / tl, -(q.x - o.x) / tl, 0) };
  });
})();
const RING_Z = orient(0, 0, 1);
const toScreen = (v: V3): Pt => pt(RING.c.x + v[0], RING.c.y - v[1]);
const RING_PATH = RING_LINE.map((s) => toScreen(s.c));
const RING_BOX = (() => {
  const xs = RING_PATH.map((p) => p.x);
  const ys = RING_PATH.map((p) => p.y);
  return [Math.min(...xs) - 2.6, Math.max(...xs) + 2.6, Math.min(...ys) - 2.6, Math.max(...ys) + 2.6];
})();
const ringDist = (x: number, y: number) => {
  let best = 99;
  for (let i = 0; i < RING_PATH.length; i += 2) {
    const a = RING_PATH[i];
    const b = RING_PATH[(i + 2) % RING_PATH.length];
    const vx = b.x - a.x;
    const vy = b.y - a.y;
    const t = Math.max(0, Math.min(1, ((x - a.x) * vx + (y - a.y) * vy) / (vx * vx + vy * vy || 1)));
    best = Math.min(best, Math.hypot(x - (a.x + vx * t), y - (a.y + vy * t)));
  }
  return best;
};
const inRing = (x: number, y: number) => x > RING_BOX[0] && x < RING_BOX[1] && y > RING_BOX[2] && y < RING_BOX[3] && ringDist(x, y) < RING.tube + 0.4;
// The ring's outer and inner edges, as seen: the centre line pushed out and in by the tube.
const [RING_OUT, RING_IN] = (() => {
  const n = RING_PATH.length;
  const outer: Pt[] = [];
  const inner: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const a = RING_PATH[(i - 1 + n) % n];
    const b = RING_PATH[(i + 1) % n];
    const l = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    // The path runs counter-clockwise on the page, so (dy, -dx) points out of the ring.
    const nx = (b.y - a.y) / l;
    const ny = -(b.x - a.x) / l;
    outer.push(pt(RING_PATH[i].x + nx * RING.tube, RING_PATH[i].y + ny * RING.tube));
    inner.push(pt(RING_PATH[i].x - nx * RING.tube, RING_PATH[i].y - ny * RING.tube));
  }
  return [outer, inner];
})();

/**
 * The ring as it prints at `ink`: the coil of smoke turning round its tube, a hair where the light
 * lands and closer and heavier underneath; its edges drawn only on their shadowed sides; a broken
 * thread of breath behind it, back the way it came.
 */
function drawRing(ink: number): string {
  const light: V3 = [-0.5, 0.62, 0.6];
  const TURNS = 36;
  const PER = 14;
  const N = RING_LINE.length;
  const runs: [string, string, string] = ['', '', ''];
  let run: Pt[] = [];
  let cls = -1;
  const limit = ink >= 0.999 ? -1 : (1 - ink) * 0.95 - 0.5 * 0.32;
  const flush = () => {
    if (cls >= 0 && run.length >= 2) {
      const mid = run[Math.floor(run.length / 2)];
      if (wear(mid.x, mid.y) > limit) runs[cls] += poly(run);
    }
    run = [];
  };
  for (let k = 0; k <= TURNS * PER; k++) {
    const f = (k / (TURNS * PER)) * N;
    const i = Math.floor(f) % N;
    const j = (i + 1) % N;
    const u = f - Math.floor(f);
    const A = RING_LINE[i];
    const B = RING_LINE[j];
    const turn = Math.floor(k / PER);
    const phi = (k / PER) * Math.PI * 2;
    const d: V3 = [0, 0, 0];
    const c: V3 = [0, 0, 0];
    for (let e = 0; e < 3; e++) {
      const n = A.n[e] + (B.n[e] - A.n[e]) * u;
      d[e] = n * Math.cos(phi) + RING_Z[e] * Math.sin(phi);
      c[e] = A.c[e] + (B.c[e] - A.c[e]) * u + d[e] * RING.tube;
    }
    if (d[2] < 0.1) { flush(); cls = -1; continue; }
    const b = d[0] * light[0] + d[1] * light[1] + d[2] * light[2];
    // In the light only every other turn shows, as a hair; in shadow every turn, heavier.
    const want = b > 0.55 ? (turn % 2 ? -1 : 0) : b > 0.1 ? 1 : 2;
    const p = toScreen(c);
    if (want !== cls) {
      const last = run[run.length - 1];
      flush();
      if (last && want >= 0 && cls >= 0) run.push(last);
      cls = want;
    }
    if (cls >= 0) run.push(p);
  }
  flush();
  const scale = Math.max(0.35, ink ** 0.8);
  let out = '';
  [0.12, 0.2, 0.34].forEach((w, c) => {
    if (runs[c]) out += `<path d="${runs[c]}" fill="none" stroke="${LAC}" stroke-width="${n2(w * scale)}" stroke-linecap="round" stroke-linejoin="round"/>`;
  });
  // Edges, on the sides away from the light: the outer edge low and right, the inner edge high and left.
  const lx = -0.7;
  const ly = -0.7;
  const facing = (q: Pt, sign: number) => ((q.x - RING.c.x) * lx + (q.y - RING.c.y) * ly) * sign;
  const shadowed = (pts: Pt[], sign: number) => {
    const parts: Pt[][] = [];
    let cur: Pt[] = [];
    for (const q of pts) {
      if (facing(q, sign) < -1.2) cur.push(q);
      else if (cur.length) { parts.push(cur); cur = []; }
    }
    if (cur.length) {
      if (parts.length && facing(pts[0], sign) < -1.2) parts[0] = [...cur, ...parts[0]];
      else parts.push(cur);
    }
    return parts;
  };
  const strokes = new Strokes();
  for (const part of shadowed(RING_OUT, 1)) strokes.add(cutPath(part, 0.44, ink, 0.6, { profile: SWELL, min: 0.15, step: 0.8 }));
  for (const part of shadowed(RING_IN, -1)) strokes.add(cutPath(part, 0.32, ink, 0.5, { profile: SWELL, min: 0.15, step: 0.8 }));
  // The breath it left behind: one wavering hair back toward the mouth, broken, dying away.
  const from = RING_PATH[Math.floor(N * 0.55)];
  const trail = [pt(from.x - 0.4, from.y), pt(from.x - 3.4, from.y + 1.6), pt(from.x - 6.2, from.y + 0.4), pt(from.x - 8.4, from.y + 1.8), pt(from.x - 10.8, from.y + 0.6)];
  strokes.add(cutPath(trail, 0.24, ink, 0.4, { profile: TAPER, min: 0.15, step: 0.7, skip: (x, y) => wear(x * 1.9 + 7, y * 2.1) < 0.28 + 0.4 * smooth(from.x - 3, from.x - 10, x) }));
  return out + strokes.print();
}

/** The ring's colour, laid on by hand under the ink, a little off its mark. */
function ringWash(opacity: number, accent: string, slip: Pt): string {
  if (opacity < 0.02) return '';
  return `<path d="${poly(RING_PATH.filter((_, i) => i % 3 === 0), true)}" fill="none" stroke="${accent}" stroke-width="${n2(RING.tube * 2 + 0.7)}" stroke-linejoin="round" opacity="${n2(opacity)}" transform="translate(${n2(slip.x)} ${n2(slip.y)})"/>`;
}

/* ───────────── one impression of the picture ───────────── */

function scene(ink: number, seeds: readonly number[]): string {
  const p = new Pull(ink, seeds);

  // The wall: papered above the dado, plain upright lines, paler toward the light on the left; boarded
  // below it. The chair and its sitter throw their shadow on it, down and to the right.
  const thrown = (x: number, y: number) => inChair(x - 4.6, y - 3.0) || inJacket(x - 4.6, y - 3.0);
  p.tone([0, 0, PW, DADO], 90, 1.12, (x, y) => {
    if (sitter(x, y) || inRing(x, y)) return 0;
    let v = 0.08 + 0.22 * smooth(4, PW, x) + 0.1 * (1 - smooth(0, 10, y));
    if (thrown(x, y)) v = Math.max(v, 0.52);
    return v;
  });
  p.tone([0, DADO + 0.8, PW, SKIRT - DADO - 0.8], 90, 0.8, (x, y) => {
    if (sitter(x, y)) return 0;
    // The joints between the boards are darker, but go with the boards, not after them.
    let v = 0.26 + 0.16 * smooth(0, PW, x) + (Math.abs(((x + 1.2) % 4.2) - 2.1) > 1.85 ? 0.32 * ink ** 1.5 : 0);
    if (thrown(x, y)) v = Math.max(v, 0.66);
    return v;
  });
  p.tone([0, SKIRT, PW, WALL_FOOT - SKIRT], 0, 0.7, (x, y) => (sitter(x, y) ? 0 : 0.36 + 0.3 * smooth(SKIRT, WALL_FOOT, y)));
  p.cut([pt(-1, DADO), pt(PW + 1, DADO)], 0.55, 0.7, { straight: true, skip: sitter });
  p.cut([pt(-1, DADO + 0.9), pt(PW + 1, DADO + 0.9)], 0.25, 0.35, { straight: true, skip: sitter });
  p.cut([pt(-1, SKIRT), pt(PW + 1, SKIRT)], 0.45, 0.6, { straight: true, skip: sitter });
  p.cut([pt(-1, WALL_FOOT), pt(PW + 1, WALL_FOOT)], 0.8, 0.85, { straight: true, skip: sitter });

  // The floor: a carpet, its rows opening toward us, dark in the chair's shadow.
  p.rows(rowsBetween(WALL_FOOT + 0.9, PH + 1, 0.75, 1.5, rand(p.seed())), -1, PW + 1, (x, y) => {
    if (sitter(x, y)) return 0;
    let v = 0.07 + 0.13 * smooth(WALL_FOOT, PH, y);
    const d = ((x - 31) / 23) ** 2 + ((y - 42.6) / 2.6) ** 2;
    if (d < 1) v += 0.52 * (1 - d) * (1 - smooth(10, 54, x) * 0.6);
    return v;
  }, 0.85);

  // The seat cushion, showing past the arm.
  p.tone([31.6, 29.6, 4.8, 4.6], 90, 0.7, (x, y) => (inCushion(x, y) && !inNearLeg(x, y) && !inFarLeg(x, y) ? 0.4 + 0.4 * smooth(30.5, 33.8, y) : 0));
  p.cut(CUSHION, 0.45, 0.6, { min: 0.6, skip: (x, y) => inNearLeg(x, y) || inFarLeg(x, y) || inChair(x, y) });

  // The sitter: velvet jacket nearly black, a little lit along the back; trousers; slippers with the
  // toes turned up. Whatever the chair is in front of is left to the chair.
  const notChair = (x: number, y: number) => !inChair(x, y);
  p.tone([30, 27, 7, 15], 76, 0.6, (x, y) => (inFarLeg(x, y) && notChair(x, y) && !inNearLeg(x, y) ? 0.92 : 0), { max: 0.6 });
  p.tone([33.6, 39.4, 8.4, 3.2], 8, 0.55, (x, y) => (inFarSlipper(x, y) ? 0.95 : 0), { max: 0.55 });
  p.tone([14, 11, 16, 20], 68, 0.6, (x, y) => (inJacket(x, y) && notChair(x, y) && !inSleeveHalo(x, y) && !inHand(x, y) && !inCollar(x, y) ? 0.97 - 0.25 * (1 - smooth(20.6, 23.4, x)) : 0), { max: 0.62 });
  p.tone([28, 23, 12, 14], 72, 0.6, (x, y) => (inNearLeg(x, y) && notChair(x, y) ? 0.9 - 0.3 * (1 - smooth(25.0, 26.8, y)) * smooth(33.5, 35.5, x) : 0), { max: 0.6 });
  p.tone([37, 34.4, 7.4, 4], 12, 0.55, (x, y) => (inNearSlipper(x, y) ? 0.95 : 0), { max: 0.55 });
  p.cut(FAR_LEG.slice(Math.floor(FAR_LEG.length * 0.34), Math.floor(FAR_LEG.length * 0.66)), 0.4, 0.6, { skip: (x, y) => inChair(x, y) || inNearLeg(x, y) });
  p.cut(FAR_SLIPPER, 0.45, 0.6);
  p.cut(NEAR_LEG.slice(Math.floor(NEAR_LEG.length * 0.3), Math.floor(NEAR_LEG.length * 0.7)), 0.45, 0.65, { skip: inChair });
  p.cut([NEAR_LEG[Math.floor(NEAR_LEG.length * 0.79)], ...NEAR_LEG.slice(Math.floor(NEAR_LEG.length * 0.8))], 0.4, 0.6, { skip: inChair });
  p.cut(NEAR_SLIPPER, 0.5, 0.6);
  p.cut([pt(24.0, 12.0), pt(25.2, 12.9), pt(26.4, 15.4), pt(27.0, 19.6), pt(27.3, 21)], 0.7, 0.75, { skip: (x, y) => inSleeveHalo(x, y) || inHand(x, y) || inChair(x, y) });
  p.cut([COLLAR[0], COLLAR[2], COLLAR[1]], 0.3, 0.5, { straight: true, min: 0.8, step: 0.5 });
  // Frogging across the chest, and the slipper's embroidery, in paper.
  p.paper(`M25.1 15.1l1.3 -0.3M25.6 16.6l1.1 -0.3M40.2 37.3q1.4 0.5 2.6 -0.4`);

  // ── The chair, over the sitter's back and lap: dark leather, lit along its top edges.
  p.tone([7, 4, 28, 32.6], 93, 0.78, (x, y) => {
    if (!inChair(x, y) || inRoll(x, y)) return 0;
    if (inScroll(x, y)) return 0.86;
    return chairTone(x, y);
  });
  p.tone([7, 4, 28, 32.6], 32, 0.9, (x, y) => (!inChair(x, y) || inRoll(x, y) || inScroll(x, y) ? 0 : 1.6 * (chairTone(x, y) - 0.55)), { shallow: true });
  // The arm's roll: lines along it, bare on top where the light lands, close underneath.
  p.tone([19.2, 20.2, 15, 3.6], 2, 0.6, (x, y) => (inRoll(x, y) ? 0.08 + 0.75 * smooth(21.0, 23.6, y) : 0));
  p.cut(CHAIR.slice(0, 37), 0.62, 0.8, { min: 0.5, step: 1.2 });
  p.cut([...CHAIR.slice(36), CHAIR[0]], 1.0, 0.9, { min: 0.55, step: 1.2 });
  p.cut([pt(20.4, 23.7), pt(26, 23.9), pt(29.6, 23.6)], 0.4, 0.5, { profile: SWELL, min: 0.2 });
  p.cut([pt(19.6, 21.0), pt(19.3, 26), pt(19.6, 34)], 0.28, 0.35, { profile: SWELL, min: 0.2 });
  const spiral: Pt[] = [];
  for (let k = 0; k <= 24; k++) {
    const a = (k / 24) * Math.PI * 3.3 + 3.4;
    const rr = 0.25 + (k / 24) * 1.9;
    spiral.push(pt(SCROLL.x + Math.cos(a) * rr, SCROLL.y + Math.sin(a) * rr * 1.05));
  }
  p.cut(spiral, 0.4, 0.6, { profile: SWELL, min: 0.35, step: 0.6 });
  p.paper(`M${n2(SCROLL.x - 1.4)} ${n2(SCROLL.y - 1.5)}q1.4 -1 2.8 0.2`);
  p.cut([pt(8.9, 34.3), pt(20, 34.4), pt(32.4, 34.3)], 0.35, 0.4);
  // Brass nails along the skirt.
  let nails = '';
  for (let x = 10.6; x < 32; x += 1.55) if (ink >= 0.999 || wear(x, 35.4) > (1 - ink) * 0.95 - 0.1) nails += `M${n2(x)} 35.4h0.01`;
  p.cut([pt(32.6, 36.4), pt(32.9, 39.2), pt(32.7, 41.8)], 1.6, 0.85, { profile: (t) => 0.7 + 0.3 * Math.sin(t * Math.PI * 2.2), min: 0.6, straight: true, step: 0.8 });
  p.cut([pt(10.0, 36.4), pt(9.5, 39), pt(8.9, 41.2)], 1.3, 0.85, { profile: (t) => 0.7 + 0.3 * Math.sin(t * Math.PI * 2.2), min: 0.6, straight: true, step: 0.8 });

  // ── The sleeve resting on the arm, the hand, and the pipe: a long clay, the bowl over his knee.
  p.tone([21, 12.4, 9.4, 9], 58, 0.6, (x, y) => (inSleeve(x, y) && !inHand(x, y) ? 0.96 : 0), { max: 0.62 });
  p.cut(SLEEVE.slice(Math.floor(SLEEVE.length / 2)), 0.5, 0.7, { skip: inHand });
  p.cut(closed([pt(HAND.x - 0.9, HAND.y - 0.2), pt(HAND.x + 0.2, HAND.y - 0.8), pt(HAND.x + 1.2, HAND.y + 0.1), pt(HAND.x + 0.8, HAND.y + 1.2), pt(HAND.x - 0.6, HAND.y + 1.1)], 3), 0.34, 0.55, { min: 0.7, step: 0.5 });
  p.cut(STEM, 0.6, 0.75, { profile: (t) => 0.75 + 0.25 * t, min: 0.7, skip: inHand });
  p.tone([39.6, 19.2, 3.4, 4.2], 90, 0.5, (x, y) => (inBowl(x, y) ? 0.3 + 0.62 * smooth(40.4, 42.2, x) : 0), { max: 0.5 });
  p.cut(BOWL, 0.4, 0.6, { min: 0.6, step: 0.5 });
  p.cut(WISP, 0.7, 0.3, { profile: TAPER, min: 0.05 });

  // ── The head: a pale profile, lips pushed out, eyes shut with pleasure; a smoking cap with its tassel.
  p.cut(FACE, 0.5, 1.35, { min: 0.5, step: 0.6, skip: inCap });
  p.cut([H(0.26, -0.14), H(0.48, -0.02), H(0.74, -0.1)], 0.3, 0.55, { profile: SWELL, min: 0.3, step: 0.4 });
  p.cut([H(-0.18, -0.25), H(-0.4, 0.05), H(-0.2, 0.32)], 0.28, 0.4, { profile: SWELL, min: 0.3, step: 0.4 });
  p.tone([HEAD.x - 3.6, HEAD.y - 5.4, 6.6, 4.8], 84, 0.5, (x, y) => (inCap(x, y) ? 0.95 : 0), { max: 0.52 });
  p.cut([...CAP, CAP[0]], 0.42, 1.2, { straight: true, min: 0.7, step: 0.6 });
  p.paper(`M${n2(H(-1.0, -0.62).x)} ${n2(H(-1.0, -0.62).y)}L${n2(H(0.92, -0.86).x)} ${n2(H(0.92, -0.86).y)}`);
  p.cut([H(-0.05, -1.68), H(-0.75, -1.92), H(-1.3, -1.45), H(-1.5, -0.7)], 0.24, 0.45, { min: 0.8, step: 0.5 });
  p.cut([H(-1.5, -0.75), H(-1.58, 0.25)], 0.8, 0.6, { profile: (t) => 0.4 + 0.6 * t, min: 0.4, straight: true, step: 0.4 });

  return p.print() + (nails ? `<path d="${nails}" fill="none" stroke="${LAC}" stroke-width="${n2(0.66 * Math.max(0.3, ink))}" stroke-linecap="round"/>` : '');
}

export const plate: PlateDef | null = {
  accent: 'ash',
  draftNote: 'Fig. 6 not found.',
  note: { x: IMG_R - 4, y: IMG_B + 14, anchor: 'end', rotate: -1.2 },
  draw(r: Rand, accent: string) {
    const seeds = Array.from({ length: 40 }, () => Math.floor(r() * 1e9));
    let out = `<defs><clipPath id="§fade-pane"><rect x="0" y="0" width="${PW}" height="${PH}"/></clipPath></defs>`;
    INKS.forEach((ink, i) => {
      const [x, y] = CELLS[i];
      const last = i === INKS.length - 1;
      const turn = jit(r) * 0.3;
      const slip = pt(jit(r) * 0.6, jit(r) * 0.6);
      // The ring's colour fades with the rest, except in the last, where the ring has not faded at all.
      const washOpacity = last ? 0.55 : 0.55 * ink ** 1.4;
      out += `<g transform="translate(${n2(x + jit(r) * 0.2)} ${n2(y + jit(r) * 0.2)}) rotate(${n2(turn)} ${PW / 2} ${PH / 2})">`;
      out += `<g clip-path="url(#§fade-pane)">${ringWash(washOpacity, accent, slip)}${scene(ink, seeds)}${drawRing(last ? 1 : ink)}</g>`;
      // The ruled border, which wears with the rest.
      const box = [pt(0, 0), pt(PW, 0), pt(PW, PH), pt(0, PH)];
      const rule = new Strokes();
      for (let k = 0; k < 4; k++) rule.add(cutPath([box[k], box[(k + 1) % 4]], 0.7, ink, 0.85, { straight: true, min: 0.8 }));
      out += `${rule.print()}</g>`;
      out += `<text x="${n2(x + PW / 2)}" y="${n2(y + PH + 6.4)}" text-anchor="middle" ${ITALIC} font-size="5.6" fill="${LAC}">Fig. ${i + 1}.</text>`;
    });
    // Where Fig. 6 would be, the copper has been through the press with nothing left in it: the
    // frame's ridge stands in the paper, lit on one side and shadowed on the other.
    const [bx, by] = [X0 + PW + GUT, Y0 + 2 * ROW];
    const ridge = (dx: number, dy: number) => `M${n2(dx)} ${n2(PH + dy)}V${n2(dy)}H${n2(PW + dx)}V${n2(PH + dy)}Z`;
    out += `<g transform="translate(${n2(bx + jit(r) * 0.2)} ${n2(by + jit(r) * 0.2)}) rotate(${n2(jit(r) * 0.3)} ${PW / 2} ${PH / 2})">`;
    out += `<path d="${ridge(-0.3, -0.3)}" fill="none" stroke="#f8f1de" stroke-width="0.5" opacity="0.85"/>`;
    out += `<path d="${ridge(0.25, 0.25)}" fill="none" stroke="#b9a274" stroke-width="0.3" opacity="0.5"/></g>`;
    return out;
  },
};
