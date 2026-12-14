import { INK } from '../palette';
import { jit, type Pt, type Rand } from '../rough';
import {
  EVEN, SWELL, TAPER, arcPts, circlePts, curve, inPoly, lines, n1, n2, noise2, pen, poly, pt, resample,
  rowsBetween, smooth, solid, spline, toneLines, toneRows,
} from '../ink';
import { cloudBelly, cloudShape, cypress, hill, longShadow, smoke, sub, tuft } from '../motifs';
import { IMG, IMG_B, IMG_R, type PlateDef } from './frame';

/**
 * The Broken Serpent. An emblem in the manner of the old alchemical books: the ouroboros round the
 * plate, every scale cut, and round it a band with the motto of the Chrysopoeia, ΕΝ ΤΟ ΠΑΝ, the All
 * is One. But the serpent has let go of its tail. The head has turned away, nose in the air, and the
 * tail hangs free in the sky inside the ring, where it has grown a small head of its own, which would
 * rather not discuss it. The motto is broken where the serpent is. Inside the ring the athanor has
 * gone cold under its sealed egg: the work was done once, and the stone sits finished in the glass.
 */

const PAPER = INK.bone;
const C = pt(100, 121);
const R_OUT = 82.4; // the band's outer rule
const R_IN = 72.6; // the band's inner rule
const R_MID = (R_OUT + R_IN) / 2;
const HORIZON = 141;
const SUN = pt(71, 93);
const MOON = pt(141, 111);

const rad = (d: number) => (d * Math.PI) / 180;
const at = (deg: number, r: number): Pt => pt(C.x + Math.cos(rad(deg)) * r, C.y + Math.sin(rad(deg)) * r);
const distC = (x: number, y: number) => Math.hypot(x - C.x, y - C.y);
/**
 * How far out from the middle the picture inside the ring can be seen at (x, y): to the serpent's
 * inner edge where it lies on the ring, and right out to the band in the gap it has left.
 */
function innerEdge(x: number, y: number): number {
  let a = (Math.atan2(y - C.y, x - C.x) * 180) / Math.PI;
  if (a < 0) a += 360;
  if (a >= 288 && a < RING_A) return R_IN;
  const aa = a < RING_A ? a + 360 : a;
  const s = 0.06 + ((aa - RING_A) / (RING_B - RING_A)) * (0.915 - 0.06);
  return R_IN - 0.9 - 2 * width(s) + 1.4;
}
const visible = (x: number, y: number) => distC(x, y) < innerEdge(x, y);

/** One decimal, without the leading zero: for the many small strokes of scales and shading. */
const c1 = (v: number) => n1(v).replace(/^(-?)0\./, '$1.');
const P1 = (p: Pt) => `${c1(p.x)} ${c1(p.y)}`;

/* ───────────── the serpent ───────────── */

/** The head that let go: where its skull meets the neck, and the way its nose now points. */
const HEAD_B = pt(166.4, 85.6);
const HEAD_DIR = -57;
const HEAD_LEN = 24;
/** Where the body leaves the ring for the neck, and where the tail leaves it, degrees clockwise. */
const RING_A = 351;
const RING_B = 290 + 360;

/** Light from the upper left and a little in front, as a unit vector (y down, z toward the viewer). */
const LX = -0.5;
const LY = -0.62;
const LZ = 0.6;

interface Sample { p: Pt; t: Pt; n: Pt; w: number }

/** Half the body's width along it, 0 behind the head to 1 at the end of the tail. */
function width(s: number): number {
  const body = 2.0 + 7.7 * (1 - s) ** 1.15;
  const neck = 1 - 0.36 * Math.exp(-(((s - 0.015) / 0.035) ** 2));
  // The tail thickens a little again where the new head has grown on it.
  return body * neck + 0.6 * smooth(0.965, 1, s);
}

/**
 * The spine: from behind the head, down the neck into the ring, round it clockwise with its back
 * along the band, and off it into the air. Where it lies on the ring its outer edge follows the band.
 */
function spine(): Pt[] {
  const f = pt(Math.cos(rad(HEAD_DIR)), Math.sin(rad(HEAD_DIR)));
  const pts: Pt[] = [pt(HEAD_B.x + f.x * 1.5, HEAD_B.y + f.y * 1.5), pt(HEAD_B.x - f.x * 4, HEAD_B.y - f.y * 4), pt(162.4, 96.6), pt(161.7, 104.6)];
  const s0 = 0.06;
  const s1 = 0.915;
  for (let a = RING_A + 4; a <= RING_B; a += 6) {
    const s = s0 + ((a - RING_A) / (RING_B - RING_A)) * (s1 - s0);
    pts.push(at(a, R_IN - 0.9 - width(s) + Math.sin(rad(a) * 4) * 0.35));
  }
  // Off the ring at the top, where it used to be in the mouth: a little way on, then down.
  pts.push(pt(127.4, 60.2), pt(131.6, 63.2), pt(134.3, 68.2), pt(135.2, 74.4), pt(134.4, 80.6), pt(132.2, 86.0));
  return pts;
}

const N = 330;
function build(): { S: Sample[]; step: number } {
  const pts = resample(spline(spine(), 6), N);
  let total = 0;
  for (let i = 1; i < N; i++) total += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
  const S = pts.map((p, i) => {
    const a = pts[Math.max(0, i - 2)];
    const b = pts[Math.min(N - 1, i + 2)];
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const t = pt((b.x - a.x) / len, (b.y - a.y) / len);
    return { p, t, n: pt(-t.y, t.x), w: width(i / (N - 1)) };
  });
  return { S, step: total / (N - 1) };
}

/** A point on the body: `phi` round the body from the back (-90) through the front (0) to the belly (90). */
const onBody = (sm: Sample, phi: number, along = 0): Pt => {
  const v = Math.sin(rad(phi)) * sm.w;
  return pt(sm.p.x + sm.n.x * v + sm.t.x * along, sm.p.y + sm.n.y * v + sm.t.y * along);
};
const bright = (sm: Sample, phi: number) => Math.sin(rad(phi)) * (sm.n.x * LX + sm.n.y * LY) + Math.cos(rad(phi)) * LZ;
const toneOf = (sm: Sample, phi: number) => Math.max(0, Math.min(1, (0.84 - bright(sm, phi)) * 1.1));

/** Where the scaled back gives way to the belly plates. */
const BACK0 = -74;
const BELLY = 30;

/** A band of ink along the points, each point its own width: `ribbon` at one decimal. */
function ribbon1(path: readonly Pt[], widths: readonly number[]): string {
  const n = path.length;
  if (n < 2) return '';
  const left: string[] = [];
  const right: string[] = [];
  for (let i = 0; i < n; i++) {
    const a = path[Math.max(0, i - 1)];
    const b = path[Math.min(n - 1, i + 1)];
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const w = widths[i] / 2;
    const nx = -(b.y - a.y) / len;
    const ny = (b.x - a.x) / len;
    left.push(P1(pt(path[i].x + nx * w, path[i].y + ny * w)));
    right.push(P1(pt(path[i].x - nx * w, path[i].y - ny * w)));
  }
  return `M${left.join('L')}L${right.reverse().join('L')}Z`;
}

/** Strokes sorted into weights, each weight one path, so the scales print as a handful of paths. */
class Bins {
  d: string[];
  pen: (string | null)[];
  constructor(readonly widths: readonly number[], readonly cuts: readonly number[]) {
    this.d = widths.map(() => '');
    this.pen = widths.map(() => null);
  }
  bin(tone: number) {
    let k = 0;
    while (k < this.cuts.length && tone >= this.cuts[k]) k++;
    return k - 1;
  }
  /** A quadratic from `a` to `b` bowed toward `q`, joined to the last one where it can be. */
  arc(tone: number, a: Pt, q: Pt, b: Pt) {
    const k = this.bin(tone);
    if (k < 0) return;
    const start = P1(a);
    if (this.pen[k] !== start) this.d[k] += `M${start}`;
    this.d[k] += `q${c1(q.x - a.x)} ${c1(q.y - a.y)} ${c1(b.x - a.x)} ${c1(b.y - a.y)}`;
    this.pen[k] = P1(b);
  }
  lift() { this.pen = this.pen.map(() => null); }
  print(color: string = INK.lacquer): string {
    return this.d.map((d, k) => lines(d, this.widths[k], color)).join('');
  }
}

function serpent(r: Rand, accent: string): { halo: string; body: string } {
  const { S, step } = build();
  const total = step * (N - 1);
  let out = '';

  // The body's shape, for its paper and its colour.
  const left: Pt[] = [];
  const right: Pt[] = [];
  for (let i = 0; i < N; i += 3) {
    const sm = S[Math.min(N - 1, i)];
    left.push(onBody(sm, 90));
    right.push(onBody(sm, -90));
  }
  left.push(onBody(S[N - 1], 90));
  right.push(onBody(S[N - 1], -90));
  const shape = `M${[...left, ...right.reverse()].map(P1).join('L')}Z`;
  out += `<defs><path id="§bsbody" d="${shape}"/></defs><use href="#§bsbody" fill="${PAPER}"/>`;
  out += `<use href="#§bsbody" fill="${accent}" opacity="0.52" transform="translate(${n2(jit(r) * 0.6)} ${n2(jit(r) * 0.6)})" style="mix-blend-mode:multiply"/>`;

  // Scales: rows of small arcs round the back, each convex toward the tail and each row set half a
  // scale over from the last, cut heavier where the body turns from the light, left out where it shines.
  const scales = new Bins([0.2, 0.3, 0.42, 0.56], [0.16, 0.35, 0.55, 0.75]);
  let pos = 1.2;
  let row = 0;
  while (pos < total - 3) {
    const sm = S[Math.min(N - 1, Math.round(pos / step))];
    const across = sm.w > 6.4 ? 4 : sm.w > 3.2 ? 3 : 2;
    const df = (BELLY - BACK0) / across;
    const half = row % 2 ? 0.5 : 0;
    const scaleW = 2 * sm.w * Math.sin(rad(df / 2));
    const len = Math.max(1.45, scaleW * 0.6);
    for (let k = -1; k < across; k++) {
      const p0 = Math.max(BACK0 - 10, BACK0 + df * (k + half));
      const p1 = Math.min(BELLY, BACK0 + df * (k + 1 + half));
      if (p1 - p0 < df * 0.3) continue;
      const mid = (p0 + p1) / 2;
      const deep = len * 1.32 * ((p1 - p0) / df) ** 0.5;
      scales.arc(toneOf(sm, mid), onBody(sm, p0), onBody(sm, mid, deep + jit(r) * 0.12), onBody(sm, p1));
    }
    scales.lift();
    pos += len;
    row++;
  }
  out += scales.print();

  // The belly: broad plates across it, bowed toward the tail.
  const belly = new Bins([0.24, 0.34, 0.46], [0.12, 0.42, 0.66]);
  pos = 0.8;
  while (pos < total - 2.5) {
    const sm = S[Math.min(N - 1, Math.round(pos / step))];
    const len = Math.max(1.15, sm.w * 0.4);
    belly.arc(toneOf(sm, 64) + 0.12, onBody(sm, BELLY + 3), onBody(sm, 62, len * 0.9), onBody(sm, 88));
    belly.lift();
    pos += len;
  }
  out += belly.print();
  // The line along its side where the plates meet the scales.
  let seam = 'M';
  for (let i = 0; i < N; i += 3) seam += `${i ? 'L' : ''}${P1(onBody(S[i], BELLY))}`;
  out += lines(seam, 0.42);

  // Shade along the body on the side away from the light: lines that follow its length, swelling
  // as it turns into shadow.
  const shade = new Bins([0.24, 0.36, 0.5, 0.66], [0.6, 0.71, 0.81, 0.9]);
  for (let phi = -86; phi <= 86; phi += 8) {
    if (Math.abs(phi) < 34) continue;
    let prev: Pt | null = null;
    let prevK = -1;
    for (let i = 0; i < N; i += 4) {
      const sm = S[i];
      const k = shade.bin(toneOf(sm, phi) * Math.min(1, sm.w / 2.6));
      const p = onBody(sm, phi);
      // Each step is cut at the heavier of its two ends, so a line swells and thins as it runs.
      const kk = Math.max(k, prevK);
      if (prev && kk >= 0) {
        const start = P1(prev);
        if (shade.pen[kk] !== start) shade.d[kk] += `M${start}`;
        shade.pen[kk] = P1(p);
        shade.d[kk] += `L${shade.pen[kk]}`;
      }
      prev = p;
      prevK = k;
    }
    shade.lift();
  }
  out += shade.print();

  // The outline: heavy on the side away from the light, fine on the lit side.
  for (const side of [1, -1] as const) {
    const pts: Pt[] = [];
    const ws: number[] = [];
    for (let i = 0; i < N; i += 3) {
      const sm = S[i];
      pts.push(onBody(sm, 90 * side));
      const away = -(side * (sm.n.x * LX + sm.n.y * LY)) / 0.8;
      ws.push((0.45 + 1.05 * smooth(-0.5, 0.9, away)) * Math.min(1, 0.5 + sm.w / 5));
    }
    out += solid(ribbon1(pts, ws));
  }

  // The heads: the old one, which has turned away, and the new one at the end of the tail.
  const tip = S[N - 1];
  const big = head(HEAD_B, HEAD_DIR, HEAD_LEN, 'proud', accent, sub(r));
  const small = head(pt(tip.p.x - tip.t.x * 1.2, tip.p.y - tip.t.y * 1.2), (Math.atan2(tip.t.y, tip.t.x) * 180) / Math.PI - 6, 13.2, 'abashed', accent, sub(r), true);
  return { halo: big.halo + small.halo, body: out + big.art + small.art };
}

/**
 * A serpent's head in profile, from the back of the skull to the nose. `proud` has turned away with
 * its nose in the air and its eye half shut; `abashed` hangs, looks at the ground and colours.
 * `mirror` turns it to face the other way along the same line.
 */
function head(b: Pt, dirDeg: number, len: number, mood: 'proud' | 'abashed', accent: string, r: Rand, mirror = false): { halo: string; art: string } {
  const f = pt(Math.cos(rad(dirDeg)), Math.sin(rad(dirDeg)));
  const g = mirror ? pt(f.y, -f.x) : pt(-f.y, f.x);
  const L = (u: number, v: number): Pt => pt(b.x + (f.x * u + g.x * v) * len, b.y + (f.y * u + g.y * v) * len);
  const local = (x: number, y: number) => {
    const dx = x - b.x;
    const dy = y - b.y;
    return { u: (dx * f.x + dy * f.y) / len, v: (dx * g.x + dy * g.y) / len };
  };
  const proud = mood === 'proud';
  // Crown from the back of the skull over the brow to the nose; then the lip and jaw back to the throat.
  const crown = proud
    ? [pt(-0.05, -0.31), pt(0.1, -0.35), pt(0.28, -0.36), pt(0.46, -0.41), pt(0.62, -0.37), pt(0.78, -0.27), pt(0.91, -0.17), pt(0.99, -0.1), pt(1.05, -0.03)]
    : [pt(-0.06, -0.32), pt(0.13, -0.41), pt(0.34, -0.46), pt(0.54, -0.44), pt(0.72, -0.35), pt(0.87, -0.21), pt(0.97, -0.08), pt(1.0, 0.02)];
  const jaw = proud
    ? [pt(1.03, 0.04), pt(0.9, 0.11), pt(0.72, 0.17), pt(0.5, 0.24), pt(0.3, 0.33), pt(0.12, 0.37), pt(-0.05, 0.34)]
    : [pt(0.96, 0.11), pt(0.82, 0.19), pt(0.6, 0.26), pt(0.36, 0.3), pt(0.12, 0.32), pt(-0.06, 0.32)];
  // The back of the skull, rounded over the neck, so the neck goes in under it.
  const nape = [pt(-0.13, 0.22), pt(-0.17, 0.0), pt(-0.13, -0.2)];
  const outlinePts = spline([...crown, ...jaw].map((q) => L(q.x, q.y)), 3);
  const shapePts = spline([...crown, ...jaw, ...nape, crown[0]].map((q) => L(q.x, q.y)), 3);
  const inside = inPoly(shapePts);
  const outline = `M${shapePts.map(P1).join('L')}Z`;
  const id = `§bs${mood}`;
  const halo = `<defs><path id="${id}" d="${outline}"/></defs><use href="#${id}" fill="${PAPER}" stroke="${PAPER}" stroke-width="${n2(len * 0.13)}" stroke-linejoin="round"/>`;
  let out = `<use href="#${id}" fill="${PAPER}"/>`;
  out += `<use href="#${id}" fill="${accent}" opacity="0.52" transform="translate(${n2(jit(r) * 0.4)} ${n2(jit(r) * 0.4)})" style="mix-blend-mode:multiply"/>`;

  // Shading: lines along the head, closer on the jaw and throat, which are turned from the light; the
  // eye, the lip and (on the abashed one) the cheek left bare.
  const xs = outlinePts.map((q) => q.x);
  const ys = outlinePts.map((q) => q.y);
  const box = [Math.min(...xs), Math.min(...ys), Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)] as const;
  const eyeAt = proud ? pt(0.57, -0.18) : pt(0.5, -0.155);
  out += toneLines(box, dirDeg + (mirror ? -3 : 3), Math.max(0.6, len * 0.042), (x, y) => {
    if (!inside(x, y)) return 0;
    const { u, v } = local(x, y);
    if (Math.hypot(u - eyeAt.x, v - eyeAt.y) < (proud ? 0.135 : 0.17)) return 0;
    const lipLine = proud ? 0.06 + (1 - u) * 0.05 : 0.1;
    if (Math.abs(v - lipLine) < 0.05 && u > 0.35) return 0;
    if (!proud && u > 0.48 && u < 0.86 && v > -0.04 && v < 0.12) return 0;
    const throat = smooth(lipLine, lipLine + 0.2, v);
    return proud ? 0.12 + 0.48 * throat + 0.16 * smooth(0.6, 1.0, u) * (1 - throat) : 0.08 + 0.34 * throat;
  }, { r, wave: len * 0.004 });

  // Plates on the crown, the scales of the lip, and the throat's fine folds.
  let fine = '';
  const plates: [number, number, number, number][] = proud
    ? [[0.17, -0.32, 0.22, -0.17], [0.33, -0.34, 0.36, -0.21], [0.74, -0.28, 0.72, -0.16], [0.86, -0.2, 0.84, -0.11]]
    : [[0.18, -0.41, 0.22, -0.24], [0.8, -0.28, 0.78, -0.15]];
  for (const [u0, v0, u1, v1] of plates) fine += curve([L(u0, v0), L((u0 + u1) / 2 + 0.03, (v0 + v1) / 2), L(u1, v1)]);
  const labials = proud ? 8 : 4;
  for (let k = 0; k < labials; k++) {
    const u = 0.44 + (k * 0.5) / labials;
    fine += curve([L(u, 0.08 + (1 - u) * 0.03), L(u + 0.035, 0.03 + (1 - u) * 0.03)]);
  }
  if (proud) for (let k = 0; k < 4; k++) fine += curve([L(0.1 + k * 0.08, 0.27 - k * 0.005), L(0.13 + k * 0.08, 0.2)]);
  fine += curve([jaw[jaw.length - 1], ...nape, crown[0]].map((q) => L(q.x, q.y)));
  out += lines(fine, Math.max(0.22, len * 0.014));

  // The mouth: shut, the corner turned down; the abashed one's a little crooked.
  const mouth = proud ? [L(1.02, 0.02), L(0.82, 0.075), L(0.6, 0.105), L(0.45, 0.12), L(0.37, 0.175)] : [L(0.97, 0.07), L(0.86, 0.115), L(0.77, 0.12), L(0.7, 0.16), L(0.64, 0.17)];
  out += lines(curve(mouth.map((q) => pt(q.x - g.x * len * 0.03, q.y - g.y * len * 0.03))), len * 0.035, PAPER);
  out += solid(pen(mouth, len * (proud ? 0.05 : 0.055), { profile: (t) => 0.45 + 0.55 * Math.sin(Math.PI * t), min: 0.45, r }));
  if (!proud) {
    // The tip of a tongue, put out and forgotten.
    const tongue = [L(0.97, 0.085), L(1.1, 0.12), L(1.19, 0.11)];
    const fork = `M${P1(L(1.19, 0.11))}L${P1(L(1.27, 0.07))}M${P1(L(1.19, 0.11))}L${P1(L(1.26, 0.16))}`;
    out += lines(curve(tongue) + fork, len * 0.07, PAPER) + lines(curve(tongue) + fork, len * 0.03);
  }
  out += solid(pen(outlinePts, len * (proud ? 0.055 : 0.07), { profile: EVEN, min: 0.55, r, steps: 1 }));
  const nos = proud ? L(0.92, -0.1) : L(0.9, -0.1);
  out += `<ellipse cx="${n2(nos.x)}" cy="${n2(nos.y)}" rx="${n2(len * 0.026)}" ry="${n2(len * 0.015)}" transform="rotate(${n2(dirDeg - 10)} ${n2(nos.x)} ${n2(nos.y)})" fill="${INK.lacquer}"/>`;

  // The eye.
  const eye = L(eyeAt.x, eyeAt.y);
  const er = len * (proud ? 0.078 : 0.11);
  out += `<circle cx="${n2(eye.x)}" cy="${n2(eye.y)}" r="${n2(er)}" fill="${PAPER}" stroke="${INK.lacquer}" stroke-width="${n2(len * (proud ? 0.022 : 0.03))}"/>`;
  // The lid: an arc of the eye's own circle across its top, filled; `drop` how far it has come down.
  const lid = (a0: number, a1: number, edge: Pt[]) => solid(poly([...arcPts(eye.x, eye.y, er * 1.06, er * 1.06, a0, a1, 10), ...edge], true));
  // Angles on the eye in the head's frame, turned into the page's.
  const toPage = (deg: number) => {
    const q = L(eyeAt.x + Math.cos(rad(deg)), eyeAt.y + Math.sin(rad(deg)));
    return (Math.atan2(q.y - eye.y, q.x - eye.x) * 180) / Math.PI;
  };
  const sweep = (a0: number, a1: number) => {
    let p0 = toPage(a0);
    let p1 = toPage(a1);
    if (mirror) [p0, p1] = [p1, p0];
    while (p1 < p0) p1 += 360;
    return [p0, p1] as const;
  };
  if (proud) {
    // Half shut, looking down its nose at nothing in particular.
    const pupil = L(0.612, -0.152);
    out += `<circle cx="${n2(pupil.x)}" cy="${n2(pupil.y)}" r="${n2(er * 0.46)}" fill="${INK.lacquer}"/>`;
    const [a0, a1] = sweep(172, 368);
    out += lid(a0, a1, [L(eyeAt.x + 0.075, eyeAt.y + 0.012), L(eyeAt.x - 0.075, eyeAt.y + 0.004)]);
    // The brow, heavy and level.
    out += solid(pen([L(0.44, -0.265), L(0.57, -0.305), L(0.71, -0.27)], len * 0.07, { profile: SWELL, min: 0.35, r }));
  } else {
    // Lid lowered, looking at the ground; the brow lifted toward the nose, as a worried brow is.
    const pupil = L(eyeAt.x + 0.045, eyeAt.y + 0.06);
    out += `<circle cx="${n2(pupil.x)}" cy="${n2(pupil.y)}" r="${n2(er * 0.48)}" fill="${INK.lacquer}"/>`;
    const [a0, a1] = sweep(180, 360);
    out += lid(a0, a1, [L(eyeAt.x + 0.11, eyeAt.y + 0.012), L(eyeAt.x - 0.11, eyeAt.y - 0.028)]);
    out += solid(pen([L(0.37, -0.28), L(0.5, -0.31), L(0.63, -0.37)], len * 0.06, { profile: SWELL, min: 0.4, r }));
    // A little colour in the cheek, cut in three strokes.
    let blush = '';
    for (let k = 0; k < 3; k++) {
      const a = L(0.56 + k * 0.08, 0.0);
      const c = L(0.52 + k * 0.08, 0.09);
      blush += `M${n2(a.x)} ${n2(a.y)}L${n2(c.x)} ${n2(c.y)}`;
    }
    out += lines(blush, len * 0.03);
  }
  return { halo, art: out };
}

/* ───────────── the band and its motto ───────────── */

type Stroke = { pts: Pt[]; w: number } | { ring: [number, number, number, number]; w: [number, number] };
interface Glyph { w: number; s: Stroke[] }
const S_ = (x0: number, y0: number, x1: number, y1: number, w: number): Stroke => ({ pts: [pt(x0, y0), pt(x1, y1)], w });

/** Capitals as a burin cuts them: thick down-strokes, thin cross-strokes, a small serif at each foot. */
const GLYPHS: Record<string, Glyph> = {
  E: { w: 0.6, s: [S_(0.08, 0, 0.08, 1, 0.15), S_(0.0, 0, 0.56, 0, 0.07), S_(0.08, 0.5, 0.44, 0.5, 0.07), S_(0.0, 1, 0.6, 1, 0.08), S_(0.56, 0, 0.58, 0.18, 0.06), S_(0.6, 1, 0.62, 0.8, 0.06)] },
  N: { w: 0.74, s: [S_(0.06, 0, 0.06, 1, 0.07), S_(0.06, 0, 0.68, 1, 0.15), S_(0.68, 0, 0.68, 1, 0.07), S_(-0.04, 1, 0.16, 1, 0.06), S_(0.58, 0, 0.78, 0, 0.06), S_(-0.04, 0, 0.1, 0, 0.06)] },
  T: { w: 0.66, s: [S_(0.0, 0, 0.66, 0, 0.08), S_(0.33, 0, 0.33, 1, 0.15), S_(0.22, 1, 0.44, 1, 0.06), S_(0.0, 0, 0.0, 0.17, 0.06), S_(0.66, 0, 0.66, 0.17, 0.06)] },
  O: { w: 0.8, s: [{ ring: [0.4, 0.5, 0.36, 0.5], w: [0.06, 0.15] }] },
  P: { w: 0.76, s: [S_(-0.06, 0.03, 0.82, 0.03, 0.16), S_(0.12, 0, 0.12, 1, 0.15), S_(0.64, 0, 0.64, 1, 0.15), S_(0.02, 1, 0.22, 1, 0.06), S_(0.54, 1, 0.74, 1, 0.06)] },
  A: { w: 0.78, s: [S_(0.04, 1, 0.39, 0, 0.07), S_(0.39, 0, 0.74, 1, 0.15), S_(0.2, 0.62, 0.58, 0.62, 0.07), S_(-0.06, 1, 0.14, 1, 0.06), S_(0.64, 1, 0.86, 1, 0.06)] },
};

/** The seven metals, as their planets are written. */
const SIGNS: Glyph[] = [
  // Saturn, lead
  { w: 0.8, s: [S_(0.28, 0.0, 0.28, 0.72, 0.11), S_(0.08, 0.17, 0.5, 0.17, 0.07), { pts: [pt(0.28, 0.5), pt(0.48, 0.4), pt(0.64, 0.52), pt(0.5, 0.8), pt(0.64, 1.0)], w: 0.09 }] },
  // Jupiter, tin
  { w: 0.8, s: [S_(0.6, 0.12, 0.6, 1.0, 0.11), S_(0.06, 0.72, 0.8, 0.72, 0.07), { pts: [pt(0.1, 0.18), pt(0.3, 0.06), pt(0.38, 0.3), pt(0.08, 0.72)], w: 0.09 }] },
  // Mars, iron
  { w: 0.84, s: [{ ring: [0.32, 0.66, 0.26, 0.26], w: [0.07, 0.11] }, S_(0.52, 0.46, 0.8, 0.1, 0.08), S_(0.52, 0.08, 0.82, 0.08, 0.07), S_(0.82, 0.08, 0.82, 0.38, 0.07)] },
  // the Sun, gold
  { w: 0.8, s: [{ ring: [0.4, 0.5, 0.38, 0.38], w: [0.07, 0.11] }, { ring: [0.4, 0.5, 0.05, 0.05], w: [0.11, 0.11] }] },
  // Venus, copper
  { w: 0.7, s: [{ ring: [0.35, 0.3, 0.25, 0.25], w: [0.07, 0.11] }, S_(0.35, 0.55, 0.35, 1.0, 0.11), S_(0.14, 0.8, 0.56, 0.8, 0.07)] },
  // Mercury, quicksilver
  { w: 0.7, s: [{ pts: [pt(0.12, 0.0), pt(0.35, 0.16), pt(0.58, 0.0)], w: 0.07 }, { ring: [0.35, 0.38, 0.19, 0.19], w: [0.07, 0.1] }, S_(0.35, 0.57, 0.35, 1.0, 0.11), S_(0.17, 0.8, 0.53, 0.8, 0.07)] },
  // the Moon, silver
  { w: 0.7, s: [{ pts: [pt(0.55, 0.04), pt(0.18, 0.18), pt(0.1, 0.5), pt(0.18, 0.82), pt(0.55, 0.96)], w: 0.15 }, { pts: [pt(0.55, 0.04), pt(0.36, 0.26), pt(0.32, 0.5), pt(0.36, 0.74), pt(0.55, 0.96)], w: 0.06 }] },
];

/** Lays a glyph on the band, centred on `deg`, `h` tall; `flip` sets it upright for the lower half. */
function glyph(gl: Glyph, deg: number, h: number, flip: boolean, r: Rand): string {
  const map = (q: Pt): Pt => {
    const along = (((q.x - gl.w / 2) * h) / R_MID) * (180 / Math.PI);
    return flip ? at(deg - along, R_MID - h / 2 + q.y * h) : at(deg + along, R_MID + h / 2 - q.y * h);
  };
  let d = '';
  for (const st of gl.s) {
    if ('ring' in st) {
      const [cx, cy, rx, ry] = st.ring;
      const pts: Pt[] = [];
      const ws: number[] = [];
      const steps = rx > 0.1 ? 16 : 6;
      for (let k = 0; k <= steps; k++) {
        const a = (k / steps) * Math.PI * 2;
        pts.push(map(pt(cx + Math.cos(a) * rx, cy + Math.sin(a) * ry)));
        ws.push((st.w[0] + (st.w[1] - st.w[0]) * Math.abs(Math.cos(a)) ** 1.4) * h);
      }
      d += ribbon1(pts, ws);
    } else {
      // Straight in the glyph, so a little bent along the band.
      const local: Pt[] = [];
      for (let k = 0; k < st.pts.length - 1; k++) {
        const a = st.pts[k];
        const b = st.pts[k + 1];
        const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 0.55));
        for (let j = 0; j < n; j++) local.push(pt(a.x + ((b.x - a.x) * j) / n, a.y + ((b.y - a.y) * j) / n));
      }
      local.push(st.pts[st.pts.length - 1]);
      const pts = local.map(map);
      const ws = pts.map((_, i) => st.w * h * Math.min(1, 0.55 + Math.sin((Math.PI * i) / Math.max(1, pts.length - 1)) * 1.6));
      d += ribbon1(pts, ws);
    }
  }
  return d;
}

/** Sets a word along the band, clockwise from `deg`; returns the ink and where it ended. */
function word(text: string, deg: number, h: number, track: number, r: Rand): { d: string; end: number } {
  let d = '';
  let a = deg;
  const unit = ((h / R_MID) * 180) / Math.PI;
  for (const ch of text) {
    if (ch === ' ') { a += unit * 0.62; continue; }
    const gl = GLYPHS[ch];
    a += (gl.w / 2) * unit;
    d += glyph(gl, a, h, false, r);
    a += (gl.w / 2 + track) * unit;
  }
  return { d, end: a };
}

const MOTTO_A = 258;
const MOTTO_B = 354;

function band(r: Rand): string {
  // The rules, struck with compasses.
  let out = '';
  out += `<circle cx="${C.x}" cy="${C.y}" r="${R_OUT}" fill="none" stroke="${INK.lacquer}" stroke-width="1.15"/>`;
  out += `<circle cx="${C.x}" cy="${C.y}" r="${R_OUT - 1.7}" fill="none" stroke="${INK.lacquer}" stroke-width="0.3"/>`;
  out += `<circle cx="${C.x}" cy="${C.y}" r="${R_IN + 1.3}" fill="none" stroke="${INK.lacquer}" stroke-width="0.26"/>`;
  out += `<circle cx="${C.x}" cy="${C.y}" r="${R_IN}" fill="none" stroke="${INK.lacquer}" stroke-width="0.7"/>`;

  // ΕΝ ΤΟ before the break, ΠΑΝ after the head: the One and the All, no longer in one piece.
  let ink = '';
  const H = 6.3;
  const first = word('EN TO', MOTTO_A, H, 0.34, r);
  ink += first.d;
  const second = word('PAN', MOTTO_B, H, 0.34, r);
  ink += second.d;
  // Lozenges between, and the seven metals round the rest of the ring.
  const lozenge = (deg: number, s = 0.95) => {
    const c = at(deg, R_MID);
    const u = pt(Math.cos(rad(deg + 90)), Math.sin(rad(deg + 90)));
    const v = pt(Math.cos(rad(deg)), Math.sin(rad(deg)));
    return poly([pt(c.x + u.x * s, c.y + u.y * s), pt(c.x + v.x * s * 1.4, c.y + v.y * s * 1.4), pt(c.x - u.x * s, c.y - u.y * s), pt(c.x - v.x * s * 1.4, c.y - v.y * s * 1.4)], true);
  };
  const from = second.end + 7 - 360;
  const to = MOTTO_A - 7;
  const gap = (to - from) / SIGNS.length;
  SIGNS.forEach((gl, k) => {
    const deg = from + gap * (k + 0.5);
    ink += glyph(gl, deg, 6.2, deg > 5 && deg < 175, r);
    if (k < SIGNS.length - 1) ink += lozenge(deg + gap / 2);
  });
  ink += lozenge(from) + lozenge(to);
  return out + solid(ink);
}

/* ───────────── the corners ───────────── */

/** The four elements in the corners, as the books write them: fire, air, water, earth. */
const CORNERS: [number, number, 'fire' | 'air' | 'water' | 'earth'][] = [[27.5, 33.5, 'fire'], [172.5, 33.5, 'air'], [27.5, 206.5, 'water'], [172.5, 206.5, 'earth']];

/**
 * Straight strokes across the leaf at `angle`, `gap` apart, cut away inside the radius `from` gives: each
 * stroke is found by its crossings with the medallion and the corner roundels, so a whole field of
 * hatching is a few hundred short segments. The ends are left ragged, by hand, where they meet the rule.
 */
function hatch(angle: number, gap: number, width: number, from: (o: number) => number, r: Rand): string {
  const dx = Math.cos(rad(angle));
  const dy = Math.sin(rad(angle));
  const reach = 150;
  let d = '';
  for (let o = -reach; o <= reach; o += gap * (0.9 + r() * 0.2)) {
    // The line: C + o * normal + t * direction. Where it passes outside the radius `lo`.
    const lo = from(o);
    const cut: [number, number][] = [];
    if (Math.abs(o) < lo) {
      const h = Math.sqrt(lo * lo - o * o);
      cut.push([-h - jit(r) * 0.5, h + jit(r) * 0.5]);
    }
    for (const [cx, cy] of CORNERS) {
      const ox = cx - C.x;
      const oy = cy - C.y;
      const along = ox * dx + oy * dy;
      const across = -ox * dy + oy * dx - o;
      if (Math.abs(across) < 8.6) {
        const h = Math.sqrt(8.6 * 8.6 - across * across);
        cut.push([along - h, along + h]);
      }
    }
    cut.sort((a, b) => a[0] - b[0]);
    let t = -reach;
    const seg = (a: number, b: number) => {
      if (b - a < 0.6) return;
      const ax = C.x - dy * o + dx * a;
      const ay = C.y + dx * o + dy * a;
      const bx = C.x - dy * o + dx * b;
      const by = C.y + dx * o + dy * b;
      // Only what lands on the picture is cut.
      let t0 = 0;
      let t1 = 1;
      const ex = bx - ax;
      const ey = by - ay;
      for (const [p, q] of [[-ex, ax - (IMG.x - 1)], [ex, IMG_R + 1 - ax], [-ey, ay - (IMG.y - 1)], [ey, IMG_B + 1 - ay]] as const) {
        if (p === 0) { if (q < 0) return; continue; }
        const t = q / p;
        if (p < 0) t0 = Math.max(t0, t);
        else t1 = Math.min(t1, t);
      }
      if (t1 - t0 <= 0.002) return;
      d += `M${c1(ax + ex * t0)} ${c1(ay + ey * t0)}L${c1(ax + ex * t1)} ${c1(ay + ey * t1)}`;
    };
    for (const [a, b] of cut) {
      seg(t, a);
      t = Math.max(t, b);
    }
    seg(t, reach);
  }
  return lines(d, width);
}

/** The corners outside the medallion: hatched, darker toward their points, the four elements in roundels. */
function spandrels(r: Rand): string {
  const wobble = noise2(Math.floor(r() * 1e6), 30);
  let out = '';
  // One set of strokes over all four corners, and a second across it in the outer parts, its edge
  // wandering, so the corners go dark toward their points.
  out += hatch(45, 1.5, 0.42, () => R_OUT + 1.2, r);
  out += hatch(-45, 1.6, 0.34, (o) => R_OUT + 13 + wobble(o, 3) * 12, r);
  let ink = '';
  for (const [cx, cy, el] of CORNERS) {
    out += `<circle cx="${cx}" cy="${cy}" r="7.4" fill="none" stroke="${INK.lacquer}" stroke-width="0.7"/><circle cx="${cx}" cy="${cy}" r="6.3" fill="none" stroke="${INK.lacquer}" stroke-width="0.25"/>`;
    const up = el === 'fire' || el === 'air';
    const sz = 4.1;
    const tri = up ? [pt(cx, cy - sz), pt(cx + sz * 0.9, cy + sz * 0.62), pt(cx - sz * 0.9, cy + sz * 0.62)] : [pt(cx, cy + sz), pt(cx + sz * 0.9, cy - sz * 0.62), pt(cx - sz * 0.9, cy - sz * 0.62)];
    ink += pen([...tri, tri[0], tri[1]], 0.75, { profile: EVEN, straight: true, min: 0.8, r });
    if (el === 'air' || el === 'earth') ink += pen([pt(cx - sz * 0.78, cy + (up ? 0.6 : -0.6)), pt(cx + sz * 0.78, cy + (up ? 0.6 : -0.6))], 0.55, { profile: EVEN, straight: true, r });
  }
  return out + solid(ink);
}

/* ───────────── inside the ring ───────────── */

function scene(r: Rand): string {
  let out = '';
  // The sky: level lines, closer toward the top, bare about the sun and the moon.
  const cloudA = cloudShape(40, 125.5, 34, 6.5, sub(r));
  const cloudB = cloudShape(118, 131.5, 30, 5, sub(r));
  const skyTone = (x: number, y: number) => {
    if (y > HORIZON || !visible(x, y) || cloudA(x, y) || cloudB(x, y)) return 0;
    const ds = Math.hypot(x - SUN.x, y - SUN.y);
    const dm = Math.hypot(x - MOON.x, y - MOON.y);
    const v = 0.1 + 0.46 * (1 - smooth(C.y - 74, HORIZON - 6, y)) ** 1.2;
    return v * smooth(9.5, 22, ds) * smooth(6.8, 8.8, dm);
  };
  out += toneRows(rowsBetween(C.y - R_IN - 1, HORIZON, 1.25, 2.2, sub(r)), C.x - R_IN - 1, C.x + R_IN + 1, skyTone, { r: sub(r), step: 1.4, wave: 0.05 });

  out += cloudBelly(40, 125.4, 34, sub(r), 0.42) + cloudBelly(118, 131.4, 30, sub(r), 0.38);

  // The sun, with a face, and its rays cut the old way: straight and wavy by turns.
  let rays = '';
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * 360 + 5;
    const c = Math.cos(rad(a));
    const s = Math.sin(rad(a));
    if (i % 2 === 0) {
      rays += pen([pt(SUN.x + c * 8.6, SUN.y + s * 8.6), pt(SUN.x + c * 16.5, SUN.y + s * 16.5)], 1.15, { profile: TAPER, min: 0.04, straight: true, r });
    } else {
      const wav: Pt[] = [];
      for (let k = 0; k <= 4; k++) {
        const d = 8.6 + k * 1.6;
        const off = Math.sin(k * 2.2) * 0.8;
        wav.push(pt(SUN.x + c * d - s * off, SUN.y + s * d + c * off));
      }
      rays += pen(wav, 0.85, { profile: TAPER, min: 0.05, r, steps: 2 });
    }
  }
  out += solid(rays);
  out += solid(pen(circlePts(SUN.x, SUN.y, 7.4, 200, 560, 24), 0.85, { profile: EVEN, min: 0.6, r, steps: 1 }));
  let face = '';
  face += curve([pt(SUN.x - 3.7, SUN.y - 1.4), pt(SUN.x - 2.4, SUN.y - 1.75), pt(SUN.x - 1.1, SUN.y - 1.45)]);
  face += curve([pt(SUN.x + 1.1, SUN.y - 1.45), pt(SUN.x + 2.4, SUN.y - 1.75), pt(SUN.x + 3.7, SUN.y - 1.4)]);
  face += curve([pt(SUN.x - 3.5, SUN.y - 3.0), pt(SUN.x - 2.3, SUN.y - 3.5), pt(SUN.x - 1.2, SUN.y - 3.1)]) + curve([pt(SUN.x + 1.2, SUN.y - 3.4), pt(SUN.x + 2.4, SUN.y - 3.9), pt(SUN.x + 3.6, SUN.y - 3.6)]);
  face += curve([pt(SUN.x - 0.1, SUN.y - 1.2), pt(SUN.x + 0.5, SUN.y + 1.0), pt(SUN.x - 0.5, SUN.y + 1.3)]);
  face += curve([pt(SUN.x - 2.0, SUN.y + 3.3), pt(SUN.x + 0.2, SUN.y + 3.2), pt(SUN.x + 2.3, SUN.y + 2.9)]);
  out += lines(face, 0.42);
  // It has noticed the serpent, and is looking at it sideways.
  out += `<circle cx="${n2(SUN.x - 1.75)}" cy="${n2(SUN.y - 1.25)}" r="0.6" fill="${INK.lacquer}"/><circle cx="${n2(SUN.x + 3.05)}" cy="${n2(SUN.y - 1.25)}" r="0.6" fill="${INK.lacquer}"/>`;

  // The moon, a crescent lit on the side toward the sun.
  const limb = arcPts(MOON.x, MOON.y, 6, 6, 110, 290, 14);
  const term = arcPts(MOON.x - 2.6, MOON.y, 4.4, 5.6, 290, 110, 14);
  out += solid(pen(limb, 1.3, { profile: SWELL, min: 0.15, r, steps: 2 }));
  out += lines(curve(term), 0.4);

  // The country: a far range with a town on it, and nearer hills.
  out += hill([pt(37, HORIZON - 4), pt(50, HORIZON - 9), pt(64, HORIZON - 6), pt(84, HORIZON - 3), pt(118, HORIZON - 4), pt(138, HORIZON - 8), pt(156, HORIZON - 5), pt(163, HORIZON - 3)], HORIZON + 1, sub(r), { lines: 3, width: 0.55 });
  let town = '';
  for (const [tx, tw, th] of [[45, 2.2, 6], [48.5, 3, 4], [52.5, 2, 7.5], [55.5, 3.2, 3.6]] as const) town += poly([pt(tx, HORIZON - 7), pt(tx, HORIZON - 7 - th), pt(tx + tw / 2, HORIZON - 9 - th), pt(tx + tw, HORIZON - 7 - th), pt(tx + tw, HORIZON - 7)], true);
  out += solid(town);
  out += hill([pt(38, HORIZON + 6), pt(48, HORIZON + 2), pt(66, HORIZON + 4), pt(84, HORIZON + 8)], HORIZON + 9, sub(r), { lines: 3, width: 0.7 });
  out += hill([pt(124, HORIZON + 9), pt(140, HORIZON + 2), pt(156, HORIZON + 1), pt(162, HORIZON + 4)], HORIZON + 11, sub(r), { lines: 4, width: 0.75 });

  // The ground, darker toward the viewer.
  const mottle = noise2(Math.floor(r() * 1e6), 11);
  const groundTone = (x: number, y: number) => (visible(x, y) ? (0.18 + 0.3 * smooth(HORIZON + 10, C.y + 60, y)) * (0.75 + 0.5 * mottle(x, y)) : 0);
  out += toneRows(rowsBetween(HORIZON + 4, C.y + R_IN, 1.1, 2.2, sub(r), 1.1), C.x - R_IN, C.x + R_IN, groundTone, { r: sub(r), step: 1.4, wave: 0.12, floor: 0.08 });

  // A cypress on the left, a round tree on the right.
  out += cypress(60, 156, 27, sub(r));
  out += smallTree(140, 151, 14, sub(r));

  out += athanor(sub(r));
  for (const [gx, gy, s] of [[80, 176, 3.6], [128, 174, 3.2], [70, 168, 2.6], [134, 165, 2.4]] as const) out += tuft(gx, gy, s, sub(r));
  return out;
}

/** A small round-headed tree: a scalloped crown, shaded from the lower right, and a short trunk. */
function smallTree(x: number, y: number, h: number, r: Rand): string {
  const cr = h * 0.33;
  const cx = x;
  const cy = y - h + cr;
  const pts: Pt[] = [];
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * Math.PI * 2;
    const k = 0.86 + r() * 0.16 + (i % 2) * 0.07;
    pts.push(pt(cx + Math.cos(a) * cr * k, cy + Math.sin(a) * cr * k * 0.9));
  }
  const crown = spline([...pts, pts[0]], 2);
  const inside = inPoly(crown);
  let out = lines(`M${c1(x)} ${c1(y)}L${c1(x + 0.3)} ${c1(cy + cr * 0.4)}`, h * 0.07);
  out += `<path d="M${crown.map(P1).join('L')}Z" fill="${PAPER}"/>`;
  out += toneLines([cx - cr - 1, cy - cr - 1, cr * 2 + 2, cr * 2 + 2], 35, 0.72, (px, py) => (inside(px, py) ? 0.12 + 0.72 * smooth(-cr * 0.4, cr, px - cx + (py - cy) * 0.8) : 0), { r, wave: 0.04 });
  out += solid(pen(crown, 0.6, { profile: EVEN, min: 0.5, r, steps: 1 }));
  return out;
}

/**
 * The athanor: a round brick furnace with its fire out and the sealed egg in its top, standing on a
 * block of stone with the board cut in its face, a mill made on its top line.
 */
function athanor(r: Rand): string {
  const x = 103;
  const foot = 174.5;
  const pedTop = 160; // the block's top, under its cornice
  const px0 = 92;
  const px1 = 114;
  const x0 = 94.6; // the tower
  const x1 = 111.4;
  const top = 134;
  const base = pedTop - 1.8;
  let out = '';
  // Its shadow, away from the sun.
  out += longShadow(pt(114, foot - 0.4), pt(135, foot + 3.5), 8, sub(r), 0.72);

  // The block: its face lit from the left, bare about the board; the cornice and the plinth.
  const face = [pt(px0, foot), pt(px0, pedTop), pt(px1, pedTop), pt(px1, foot)];
  out += `<path d="${poly(face, true)}" fill="${PAPER}"/>`;
  const B = pt(x, 167.3);
  const bh = 5.4;
  out += toneLines([px0, pedTop, px1 - px0, foot - pedTop], 90, 0.8, (px, py) => {
    if (px < px0 || px > px1 || py < pedTop || py > foot) return 0;
    if (Math.abs(px - B.x) < bh + 1.2 && Math.abs(py - B.y) < bh + 1.2) return 0;
    return 0.16 + 0.42 * smooth(px0 + 6, px1, px);
  }, { r: sub(r), wave: 0.05 });
  // The board, cut into the stone: three squares, their middles joined, and a mill on the top line.
  let board = '';
  for (const k of [1, 0.66, 0.32]) {
    const s = bh * k;
    board += `M${n2(B.x - s)} ${n2(B.y - s)}H${n2(B.x + s)}V${n2(B.y + s)}H${n2(B.x - s)}Z`;
  }
  board += `M${n2(B.x)} ${n2(B.y - bh)}V${n2(B.y - bh * 0.32)}M${n2(B.x)} ${n2(B.y + bh * 0.32)}V${n2(B.y + bh)}M${n2(B.x - bh)} ${n2(B.y)}H${n2(B.x - bh * 0.32)}M${n2(B.x + bh * 0.32)} ${n2(B.y)}H${n2(B.x + bh)}`;
  out += lines(board, 0.34);
  let points = '';
  let mill = '';
  for (const k of [1, 0.66, 0.32]) {
    const s = bh * k;
    for (const [dx, dy] of [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]] as const) {
      const dot = `M${c1(B.x + dx * s)} ${c1(B.y + dy * s)}h.01`;
      if (k === 1 && dy === -1) mill += dot;
      else points += dot;
    }
  }
  out += lines(points, 0.85) + lines(mill, 1.9);
  out += lines(poly(face, true), 0.7);
  const cornice = [pt(px0 - 1.6, pedTop), pt(px0 - 1.6, pedTop - 2), pt(px1 + 1.6, pedTop - 2), pt(px1 + 1.6, pedTop)];
  out += `<path d="${poly(cornice, true)}" fill="${PAPER}"/>`;
  out += toneLines([px0 - 2, pedTop - 2, px1 - px0 + 4, 2], 0, 0.55, (px, py) => (py > pedTop - 1.9 && py < pedTop - 0.1 ? 0.5 + 0.35 * smooth(px0, px1 + 2, px) : 0), { r: sub(r), wave: 0.02 });
  out += lines(poly(cornice, true), 0.65);
  out += lines(`M${px0 - 1} ${foot}H${px1 + 1}`, 1.3);

  // The tower: a cylinder of brick, lit on the left.
  const tower = [pt(x0, base), pt(x0, top), pt(x1, top), pt(x1, base)];
  const inTower = inPoly(tower);
  out += `<path d="${poly(tower, true)}" fill="${PAPER}"/>`;
  out += toneLines([x0, top, x1 - x0, base - top], 90, 0.9, (px, py) => (inTower(px, py) ? 0.1 + 0.72 * smooth(x - 4, x1, px) ** 1.2 : 0), { r: sub(r), wave: 0.05 });
  let courses = '';
  for (let yy = top + 2.6; yy < base - 0.5; yy += 2.6) courses += `M${c1(x0)} ${c1(yy)}Q${c1(x)} ${c1(yy + 2.1)} ${c1(x1)} ${c1(yy)}`;
  out += lines(courses, 0.3);
  // Joints between the bricks, staggered course by course.
  let joints = '';
  let k = 0;
  for (let yy = top + 2.6; yy < base - 2.6; yy += 2.6) {
    for (let jx = x0 + 2.3 + (k % 2) * 2.2; jx < x1 - 1.5; jx += 4.4) {
      const sag = 1.05 * (1 - ((jx - x) / ((x1 - x0) / 2)) ** 2);
      joints += `M${c1(jx)} ${c1(yy + sag)}v2.6`;
    }
    k++;
  }
  out += lines(joints, 0.25);
  // The fire door, open; inside, the fire is out: a few cold coals and no light at all.
  const door = [pt(98.8, base), pt(98.8, 151.6), ...arcPts(x, 151.6, 4.2, 3.9, 180, 360, 8), pt(107.2, base)];
  out += solid(poly(door, true));
  let coals = '';
  for (const [cx, cy, s] of [[100.8, base - 1.1, 1.0], [102.9, base - 1.5, 1.2], [105.2, base - 1.1, 0.95], [102, base - 2.9, 0.75], [104.3, base - 3, 0.85]] as const) coals += `M${arcPts(cx, cy, s, s * 0.7, 190, 350, 4).map(P1).join('L')}`;
  out += lines(coals, 0.32, PAPER, ' opacity="0.7"');
  // Its iron door, swung open to the left on its hinge.
  const leaf = [pt(98.6, base - 0.3), pt(95.2, base + 1.3), pt(95.2, 149.8), pt(98.6, 147.8)];
  out += `<path d="${poly(leaf, true)}" fill="${PAPER}"/>`;
  out += lines(poly(leaf, true), 0.55) + lines(`M96.1 ${base - 5}l1.7-1M96.1 ${base - 2.4}l1.7-1`, 0.3);
  // The dome and its collar, and a flue with the last of the smoke going up it.
  const dome = arcPts(x, top, (x1 - x0) / 2 + 0.6, 6.6, 180, 360, 12);
  const inDome = inPoly(dome);
  out += `<path d="${poly([...dome, pt(x1 + 0.6, top)], true)}" fill="${PAPER}"/>`;
  out += toneLines([x0, top - 7.5, x1 - x0 + 1, 7.5], 90, 0.85, (px, py) => (inDome(px, py) ? 0.08 + 0.62 * smooth(x, x1, px) : 0), { r: sub(r), wave: 0.04 });
  out += solid(pen(dome, 0.9, { profile: EVEN, min: 0.5, r, steps: 2 }));
  const flue = [pt(109.6, 131.2), pt(113.6, 129.6), pt(113.6, 123.6), pt(115.6, 123.6), pt(115.6, 130.8), pt(110.2, 133.4)];
  out += `<path d="${poly(flue, true)}" fill="${PAPER}"/>` + lines(poly(flue, true), 0.6) + lines('M114.6 124v6.4', 0.5);
  out += smoke(114.6, 122.6, 11, sub(r), 0.5);
  out += lines(`M${c1(x0 - 0.6)} ${top}H${c1(x1 + 0.6)}`, 1.1) + lines(`M${c1(x0)} ${top}V${c1(base)}`, 0.6) + lines(`M${c1(x1)} ${top}V${c1(base)}`, 1.1);
  // The philosophers' egg, sealed at the neck; at the bottom of it the stone, finished.
  const e0 = top - 6.6;
  const egg = spline([pt(x, e0 + 1), pt(x - 5.8, e0 - 3.2), pt(x - 5.3, e0 - 9.6), pt(x - 2.2, e0 - 14.2), pt(x - 1.2, e0 - 15.4), pt(x - 1.15, e0 - 24), pt(x + 1.15, e0 - 24), pt(x + 1.2, e0 - 15.4), pt(x + 2.2, e0 - 14.2), pt(x + 5.3, e0 - 9.6), pt(x + 5.8, e0 - 3.2), pt(x, e0 + 1)], 3);
  out += `<path d="${poly(egg, true)}" fill="${PAPER}"/>`;
  out += lines(curve(arcPts(x + 0.4, e0 - 5.4, 4.1, 4.8, 290, 385, 6)), 0.3);
  out += solid(pen(egg, 0.5, { profile: EVEN, min: 0.6, r, steps: 1 }));
  out += lines(curve([pt(x - 3.6, e0 - 3), pt(x - 4.1, e0 - 7.2), pt(x - 2.2, e0 - 11.6)]) + `M${c1(x - 0.5)} ${c1(e0 - 22.4)}v5.5`, 0.5, PAPER);
  const stone = pt(x + 0.4, e0 - 1.8);
  out += toneLines([stone.x - 2, stone.y - 2, 4, 4], 30, 0.45, (px, py) => (Math.hypot(px - stone.x, py - stone.y) < 1.6 ? 0.45 + 0.5 * smooth(-1.6, 1.6, px - stone.x + py - stone.y) : 0), { r: sub(r) });
  out += lines(`M${circlePts(stone.x, stone.y, 1.65, 0, 360, 10).map(P1).join('L')}Z`, 0.4);
  out += solid(poly(spline([pt(x - 2, e0 - 23.9), pt(x - 1.6, e0 - 25.6), pt(x, e0 - 26.4), pt(x + 1.6, e0 - 25.6), pt(x + 2, e0 - 23.9)], 3), true));
  out += solid(pen(arcPts(x, e0 + 0.9, 5.2, 1.3, 0, 180, 8), 1.1, { profile: EVEN, min: 0.6, r, steps: 2 }));
  return out;
}

export const plate: PlateDef | null = {
  accent: 'verdigris',
  draftNote: 'Will not eat the same tail twice.',
  note: { x: IMG.x + 3, y: IMG_B + 14, rotate: -1.2 },
  draw(r: Rand, accent: string) {
    let out = '';
    out += spandrels(sub(r));
    out += `<clipPath id="§bsdisc"><circle cx="${C.x}" cy="${C.y}" r="${R_IN}"/></clipPath>`;
    out += `<g clip-path="url(#§bsdisc)">${scene(sub(r))}</g>`;
    out += band(sub(r));
    const snake = serpent(sub(r), accent);
    out += snake.halo + snake.body;
    return out;
  },
};
