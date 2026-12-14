import { type CodexArt, CX, INK } from './frame';
import { type Pt, type Rand, jit } from '../rough';
import { SWELL, inPoly, lines, pt, ribbon, solid, spline } from '../ink';

/**
 * Spiritual inquiry's emblem. A great ear leans out of a cloud bank and listens, with the gravity
 * of an instrument, to three stones standing in a line on a groove of the board. The sound of the
 * line rises to it along fine ruled rays, and where it travels the rays are laid with gold leaf.
 * The ear wears an earring, and the earring is the board.
 */

const P = CX.print;
const LIGHT = 225;

/* ── the ear, in its own units: u across (0 at the back of the rim), v down (0 at its top) ── */
const H = 66;
const EX = 48.5;
const EY = 4;
const E = (u: number, v: number): Pt => pt(EX + u * H, EY + v * H);
const E2 = (list: readonly (readonly [number, number])[]) => list.map(([u, v]) => E(u, v));

const OUTER = E2([[0.56, 0.17], [0.5, 0.065], [0.4, 0.012], [0.28, 0], [0.16, 0.025], [0.07, 0.1], [0.018, 0.22], [0.012, 0.37], [0.045, 0.52], [0.1, 0.645], [0.155, 0.75], [0.18, 0.85], [0.225, 0.94], [0.3, 0.995], [0.385, 0.985], [0.44, 0.925], [0.465, 0.84]]);
const RIM = E2([[0.5, 0.2], [0.455, 0.115], [0.375, 0.07], [0.275, 0.06], [0.18, 0.085], [0.11, 0.15], [0.075, 0.25], [0.072, 0.37], [0.1, 0.5], [0.15, 0.61], [0.2, 0.69], [0.235, 0.735]]);
const AH_STEM = E2([[0.33, 0.715], [0.285, 0.655], [0.245, 0.565], [0.225, 0.465], [0.23, 0.37]]);
const AH_SUP = E2([[0.23, 0.37], [0.225, 0.29], [0.25, 0.21], [0.3, 0.16], [0.37, 0.14]]);
const AH_INF = E2([[0.23, 0.37], [0.3, 0.335], [0.39, 0.31], [0.47, 0.305]]);
const CRUS = E2([[0.535, 0.26], [0.48, 0.335], [0.41, 0.385], [0.365, 0.4]]);
const TRAGUS = E2([[0.505, 0.47], [0.465, 0.515], [0.45, 0.585], [0.465, 0.655], [0.5, 0.695]]);
const ANTITRAGUS = E2([[0.315, 0.73], [0.355, 0.695], [0.405, 0.695], [0.44, 0.73]]);
const NOTCH = E(0.43, 0.585);
const LOBE_BOTTOM = E(0.3, 0.995);

/* ── the clouds: billows [x, y, rx, ry]; the lower ones are the nearer ── */
type Billow = readonly [number, number, number, number];
const RIGHT: Billow[] = [
  [106, 10, 10, 7.5], [124, 13, 10, 8], [139, 25, 8, 7], [92, 18, 7.5, 6.8], [108, 24, 10.5, 8.5], [126, 32, 10, 8],
  [91, 31, 7, 7], [106, 38, 9.5, 8], [124, 46, 8.5, 6.5], [140, 40, 6.5, 5.5], [90, 44, 7, 6.8], [104, 51, 8.5, 6.5], [86.5, 56, 7.5, 6.5], [99, 60, 6, 4.4],
];
const LEFT: Billow[] = [[37, 32, 8.5, 6.5], [25, 38, 8, 6], [45, 41, 7, 5.6], [33, 45, 8, 5.4], [16, 45, 5.5, 4.2]];

const STONES = [39, 80, 121];
const SY = 106;

export const art: CodexArt | null = {
  kind: 'emblem',
  manner: 'spirit',
  label: 'a great ear among clouds, listening to three stones in a line',
  draw: (r) => {
    const earShape = spline([...OUTER, E(0.6, 0.5)], 3);
    const inEar = inPoly(earShape);
    const inRight = (p: Pt) => inside(RIGHT, p, 0.25);
    let out = '';
    out += rays(r, (p) => !inEar(p.x, p.y) && !inRight(p));
    out += cloud(LEFT, r, (p) => !inEar(p.x, p.y));
    out += ear(r, (p) => !inRight(p));
    out += cloud(RIGHT, r, () => true);
    out += board(r);
    out += earring();
    return tight(out);
  },
};

/* ───────────── drawing ───────────── */

/** The rays: fine rules from each stone to the ear, gold leaf laid across them where the sound goes. */
function rays(r: Rand, open: (p: Pt) => boolean): string {
  let leaf = '';
  let rule = '';
  for (const sx of STONES) {
    const top = pt(sx, SY - 3.6);
    const len = Math.hypot(top.x - NOTCH.x, top.y - NOTCH.y);
    const th = Math.atan2(top.y - NOTCH.y, top.x - NOTCH.x);
    const phi = Math.atan2(4.6, len);
    const at = (rr: number, a: number) => `${f1(NOTCH.x + Math.cos(a) * rr)} ${f1(NOTCH.y + Math.sin(a) * rr)}`;
    // The leaf goes on in pulses, curved like the fronts of a sound closing on the ear.
    let rr = len - 2.4;
    for (let k = 0; k < 5 && rr > 12; k++) {
      const band = 3.1 - k * 0.3;
      leaf += `M${at(rr, th - phi)}A${f1(rr)} ${f1(rr)} 0 0 1 ${at(rr, th + phi)}L${at(rr - band, th + phi)}A${f1(rr - band)} ${f1(rr - band)} 0 0 0 ${at(rr - band, th - phi)}Z`;
      rr -= band + 3.3 - k * 0.28;
    }
    for (let k = 0; k < 5; k++) {
      // Each ray runs until the ear or the cloud takes it.
      const a = th + (k - 2) * phi * 0.48;
      let end = len - 0.2;
      while (end > 2 && open(pt(NOTCH.x + Math.cos(a) * end, NOTCH.y + Math.sin(a) * end))) end -= 0.5;
      rule += `M${at(len - 0.2, a)}L${at(end + 0.4 + r() * 0.4, a)}`;
    }
  }
  return gilt(leaf, 0.3) + lines(rule, 0.3, P);
}

function ear(r: Rand, visible: (p: Pt) => boolean): string {
  let fine = '';
  // Under the curl of the rim: short strokes across the groove, longest where the rim overhangs most.
  const rim = resampleBy(spline(RIM.slice(1, 10), 4), 1.6);
  rim.forEach((p, i) => {
    if (i < 1 || i > rim.length - 2) return;
    const q = rim[i + 1];
    const tl = Math.hypot(q.x - p.x, q.y - p.y) || 1;
    const nx = (q.y - p.y) / tl;
    const ny = -(q.x - p.x) / tl;
    const t = i / rim.length;
    const len = 0.9 + 2.0 * Math.sin(Math.min(1, t * 1.6) * Math.PI * 0.5) * (1 - t * 0.55) + jit(r) * 0.3;
    fine += `M${f1(p.x + nx * 0.4)} ${f1(p.y + ny * 0.4)}l${f1(nx * len)} ${f1(ny * len)}`;
  });
  // The bowl: a crescent of strokes under the ridge of the antihelix, closing toward the opening.
  for (let k = 0; k < 4; k++) {
    const s = k / 3;
    fine += path1(spline([E(0.265 + s * 0.03, 0.45 + s * 0.03), E(0.27 + s * 0.045, 0.53 + s * 0.01), E(0.3 + s * 0.05, 0.6), E(0.34 + s * 0.035, 0.645 - s * 0.015)], 3));
  }
  // A few strokes round the opening, where the bowl goes deepest.
  for (let k = 0; k < 3; k++) fine += path1(spline([E(0.37 - k * 0.012, 0.5 + k * 0.03), E(0.375 - k * 0.01, 0.56 + k * 0.025), E(0.39, 0.62 + k * 0.012)], 3));
  // The cymba under the crus of the rim, and the fossa between the crura.
  for (let k = 0; k < 3; k++) fine += path1(spline([E(0.28 + k * 0.02, 0.365 + k * 0.012), E(0.36, 0.35 + k * 0.016), E(0.44, 0.335 + k * 0.01)], 3));
  for (let k = 0; k < 2; k++) fine += path1(spline([E(0.255 + k * 0.014, 0.29 - k * 0.022), E(0.295 + k * 0.016, 0.235 - k * 0.016), E(0.35 + k * 0.01, 0.2 - k * 0.012)], 3));
  // The lobe, shaded where it turns away.
  for (let k = 0; k < 3; k++) fine += path1(spline([E(0.22 + k * 0.02, 0.875 + k * 0.01), E(0.28 + k * 0.015, 0.935 - k * 0.012), E(0.36, 0.955 - k * 0.025)], 3));
  let out = lines(clipRuns(fine, visible), 0.25, P);

  // The opening, dark behind the tragus.
  const canal = [E(0.42, 0.52), E(0.4, 0.57), E(0.41, 0.625), E(0.448, 0.635), E(0.452, 0.575), E(0.44, 0.522)];
  out += solid(poly1(spline([...canal, canal[0]], 3), true), P);

  // Folds: the ridge and its two crura, the crus of the rim, tragus and antitragus, the rim's inner edge.
  const folds: [Pt[], number][] = [[AH_STEM, 1.0], [AH_SUP, 0.7], [AH_INF, 0.9], [CRUS, 0.85], [TRAGUS, 0.95], [ANTITRAGUS, 0.85], [RIM, 0.8]];
  for (const [pts, w] of folds) for (const run of runs(spline(pts, 3), visible)) out += solid(stroke(run, w, SWELL, 0.22), P);
  // The outer rim, heavier where it turns from the light.
  for (const run of runs(spline(OUTER, 3), visible)) out += solid(facing(run, 1.8, 0.6), P);
  return out;
}

function board(r: Rand): string {
  // The groove: two fine rules, broken under the stones, and the line's ends as points.
  let groove = '';
  for (const y of [SY + 2.2, SY + 3.4]) {
    let x0 = 22;
    for (const sx of STONES) {
      groove += `M${f1(x0)} ${f1(y)}H${f1(sx - 8.6)}`;
      x0 = sx + 8.6;
    }
    groove += `M${f1(x0)} ${f1(y)}H138`;
  }
  let out = lines(groove, 0.32, P);
  for (const x of [20.6, 139.4]) out += `<circle cx="${x}" cy="${SY + 2.8}" r="1.3" fill="none" stroke="${P}" stroke-width="0.5"/>`;
  for (const sx of STONES) out += stone(sx, SY, r);
  return out;
}

/** A polished stone seen a little from above: level strokes on its far side, its shadow thrown right. */
function stone(cx: number, cy: number, r: Rand): string {
  const rx = 7.6;
  const ry = 4.7;
  let shadow = '';
  for (let k = 0; k < 3; k++) {
    const y = cy + ry * 0.62 + k * 0.85;
    const x = cx + 2.4 + k * 0.9;
    const half = rx * (0.88 - k * 0.22);
    shadow += `M${f1(x - half)} ${f1(y)}H${f1(x + half + 1.2)}`;
  }
  let out = lines(shadow, 0.5, P);
  out += `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${INK.bone}"/>`;
  out += levels([[cx, cy, rx, ry]], r, () => true, 0.92, 0.6, [0.24, 0.34, 0.46]);
  // The rim: a fine line all round, pressed harder along the side away from the light.
  out += `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="none" stroke="${P}" stroke-width="0.55"/>`;
  out += lines(arc(cx - 0.25, cy - 0.3, rx - 0.1, ry - 0.12, -40, 160) + arc(cx - 0.45, cy - 0.5, rx - 0.15, ry - 0.2, 5, 125), 0.45, P);
  return out;
}

/** The peculiar part: a little ring through the lobe, and from it the board's three squares. */
function earring(): string {
  const ringC = pt(LOBE_BOTTOM.x - 0.3, LOBE_BOTTOM.y + 0.6);
  let out = `<circle cx="${f1(ringC.x)}" cy="${f1(ringC.y)}" r="1.45" fill="none" stroke="${P}" stroke-width="0.5"/>`;
  const c = pt(ringC.x + 0.2, ringC.y + 5.1);
  const tilt = 4;
  const sq = (s: number) => [pt(-s, -s), pt(s, -s), pt(s, s), pt(-s, s)].map((p) => rot(p, tilt, c));
  out += gilt(poly1(sq(2.9), true), 0.3);
  let d = poly1(sq(2.9), true) + poly1(sq(1.9), true) + poly1(sq(0.9), true);
  for (const [ax, ay] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
    const a = rot(pt(ax * 2.9, ay * 2.9), tilt, c);
    const b = rot(pt(ax * 0.9, ay * 0.9), tilt, c);
    d += `M${f1(a.x)} ${f1(a.y)}L${f1(b.x)} ${f1(b.y)}`;
  }
  out += lines(d, 0.3, P);
  const hook = rot(pt(0, -2.9), tilt, c);
  out += lines(`M${f1(hook.x)} ${f1(hook.y)}L${f1(ringC.x + 0.1)} ${f1(ringC.y + 1.45)}`, 0.4, P);
  return out;
}

/* ───────────── the cloud ───────────── */

/**
 * A bank of cloud as the old engravers cut one: its outside drawn, heavier along the underside, and
 * each billow modelled with level strokes laid across its shadowed side, bowed a little round it,
 * longer and heavier toward its foot, lifting off to bare paper on the lit shoulder. Where a nearer
 * (lower) billow rises in front of a farther one, its bare top meets the other's strokes, and that
 * is all the line the inside of a cloud needs.
 */
function cloud(billows: readonly Billow[], r: Rand, allow: (p: Pt) => boolean): string {
  let edge = '';
  let under = '';
  billows.forEach(([x, y, rx, ry], i) => {
    const others = billows.filter((_, j) => j !== i);
    // An edge counts only where the paper just outside it is open sky, not a pinhole between billows.
    const open = (p: Pt) => {
      const a = Math.atan2((p.y - y) / ry, (p.x - x) / rx);
      return !inside(billows, pt(p.x + Math.cos(a) * 3, p.y + Math.sin(a) * 3), 0);
    };
    for (const [a0, a1] of spans(x, y, rx, ry, 4, (p) => !inside(others, p, 0.1) && allow(p) && open(p))) {
      if (((a1 - a0) * Math.PI * (rx + ry)) / 360 < 3.5) continue;
      edge += arc(x, y, rx, ry, a0, a1);
      for (const [b0, b1] of clipSpan(a0, a1, -30, 150)) under += arc(x - 0.22, y - 0.28, rx - 0.12, ry - 0.16, b0, b1);
    }
  });
  return levels(billows, r, allow, 1.4, 0.72, [0.22, 0.32, 0.44]) + lines(edge, 0.58, P) + lines(under, 0.45, P);
}

/**
 * Level strokes across the shadowed side of each rounded form, the nearest form in front: the
 * engraver's way with a cloud, a stone, anything round under a light from the upper left.
 */
function levels(forms: readonly Billow[], r: Rand, allow: (p: Pt) => boolean, gap: number, reach: number, widths: readonly number[]): string {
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
        if (run.length > 1 && e - a > 0.8) {
          const bow = (0.15 + f * 0.55) * Math.min(1, (e - a) / rx) * (ry / 6);
          rows[Math.min(widths.length - 1, Math.floor(f * widths.length))] += `M${f1(a)} ${f1(yy)}Q${f1((a + e) / 2)} ${f1(yy + bow * 2)} ${f1(e)} ${f1(yy)}`;
        }
        run = [];
      };
      for (let xx = x - rx; xx <= x + rx; xx += 0.5) {
        const p = pt(xx, yy);
        const d = Math.hypot((xx - cx) / rx, (yy - cy) / ry);
        if (inside([b], p, 0.55) && !inside(front, p, -0.35) && allow(p) && d > reach + jit(r) * 0.03) run.push(xx);
        else flush();
      }
      flush();
    }
  }
  return rows.map((d, i) => lines(d, widths[i], P)).join('');
}

/** Is the point inside any of the billows, shrunk by `pad`? */
function inside(billows: readonly Billow[], p: Pt, pad: number): boolean {
  return billows.some(([x, y, rx, ry]) => ((p.x - x) / (rx - pad)) ** 2 + ((p.y - y) / (ry - pad)) ** 2 < 1);
}

/** The angular stretches of an ellipse, in degrees, whose points pass a test. */
function spans(x: number, y: number, rx: number, ry: number, step: number, ok: (p: Pt) => boolean): [number, number][] {
  const at = (a: number) => pt(x + Math.cos((a * Math.PI) / 180) * rx, y + Math.sin((a * Math.PI) / 180) * ry);
  const out: [number, number][] = [];
  let start = -1;
  // Begin somewhere hidden, so no visible stretch is cut in two at the seam.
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

/** Part of [a0, a1] (degrees, any turn) that falls within [lo, hi] on the dial. */
function clipSpan(a0: number, a1: number, lo: number, hi: number): [number, number][] {
  const out: [number, number][] = [];
  for (const k of [-720, -360, 0, 360, 720]) {
    const s = Math.max(a0, lo + k);
    const e = Math.min(a1, hi + k);
    if (e - s > 2) out.push([s, e]);
  }
  return out;
}

/** An elliptical arc as one SVG command, degrees clockwise from east. */
function arc(x: number, y: number, rx: number, ry: number, a0: number, a1: number): string {
  const p = (a: number) => `${f1(x + Math.cos((a * Math.PI) / 180) * rx)} ${f1(y + Math.sin((a * Math.PI) / 180) * ry)}`;
  return `M${p(a0)}A${f1(rx)} ${f1(ry)} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${p(a1)}`;
}

/* ───────────── the pen, trimmed ───────────── */

/** A ribbon along points, its width following a profile. */
function stroke(pts: readonly Pt[], w: number, profile: (t: number) => number, min: number): string {
  const L = [0];
  for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
  const total = L[L.length - 1] || 1;
  return ribbon(pts, pts.map((_, i) => w * (min + (1 - min) * profile(L[i] / total))));
}

/** A contour heavier where it faces away from the light, lifted at its ends. */
function facing(pts: readonly Pt[], w: number, min: number, cx?: number, cy?: number): string {
  let mx = 0;
  let my = 0;
  for (const p of pts) { mx += p.x; my += p.y; }
  mx = cx ?? mx / pts.length;
  my = cy ?? my / pts.length;
  const la = (LIGHT * Math.PI) / 180;
  const n = pts.length - 1 || 1;
  return ribbon(pts, pts.map((p, i) => {
    const face = ((p.x - mx) * Math.cos(la) + (p.y - my) * Math.sin(la)) / (Math.hypot(p.x - mx, p.y - my) || 1);
    const ends = Math.min(1, (i / n) * 7, (1 - i / n) * 7);
    return w * (min + ((1 - min) * (1 - face)) / 2) * (0.3 + 0.7 * ends);
  }));
}

/** The runs of a polyline that pass a test. */
function runs(pts: readonly Pt[], ok: (p: Pt) => boolean): Pt[][] {
  const out: Pt[][] = [];
  let cur: Pt[] = [];
  for (const p of pts) {
    if (ok(p)) cur.push(p);
    else {
      if (cur.length > 1) out.push(cur);
      cur = [];
    }
  }
  if (cur.length > 1) out.push(cur);
  return out;
}

/** Hatching path data with any stretch failing the test lifted out (M/L/l only). */
function clipRuns(d: string, ok: (p: Pt) => boolean): string {
  let out = '';
  let x = 0;
  let y = 0;
  let pen = false;
  for (const [, cmd, a, b] of d.matchAll(/([MLl])(-?[\d.]+) (-?[\d.]+)/g)) {
    const nx = cmd === 'l' ? x + Number(a) : Number(a);
    const ny = cmd === 'l' ? y + Number(b) : Number(b);
    const good = ok(pt(nx, ny));
    if (cmd === 'M' || !pen) out += good ? `M${f1(nx)} ${f1(ny)}` : '';
    else out += good ? `L${f1(nx)} ${f1(ny)}` : '';
    pen = good;
    x = nx;
    y = ny;
  }
  return out.replace(/M[^ML]+ [^ML]+(?=M|$)/g, '');
}

function resampleBy(pts: readonly Pt[], step: number): Pt[] {
  const out: Pt[] = [pts[0]];
  let carry = 0;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1];
    const b = pts[i];
    const seg = Math.hypot(b.x - a.x, b.y - a.y);
    let t = step - carry;
    while (t <= seg) {
      out.push(pt(a.x + ((b.x - a.x) * t) / seg, a.y + ((b.y - a.y) * t) / seg));
      t += step;
    }
    carry = seg - (t - step);
  }
  return out;
}

/** Gold leaf: the leaf, its brass edge; the ink goes over it afterward. */
function gilt(d: string, edge = 0.35): string {
  return d ? `<path d="${d}" fill="${INK.gilt}" stroke="${INK.brass}" stroke-width="${edge}" stroke-linejoin="round"/>` : '';
}

function rot(p: Pt, deg: number, c: Pt): Pt {
  const a = (deg * Math.PI) / 180;
  return pt(c.x + p.x * Math.cos(a) - p.y * Math.sin(a), c.y + p.x * Math.sin(a) + p.y * Math.cos(a));
}

const f1 = (n: number) => (Math.round(n * 10) / 10).toString();
const poly1 = (pts: readonly Pt[], closed = false) => pts.map((p, i) => `${i ? 'L' : 'M'}${f1(p.x)} ${f1(p.y)}`).join('') + (closed ? 'Z' : '');
const path1 = (pts: readonly Pt[]) => poly1(pts);

/** Path data at one decimal: a tenth of a unit is finer than the page prints at this size. */
function tight(markup: string): string {
  return markup.replace(/ d="([^"]*)"/g, (_, d: string) => ` d="${d.replace(/-?\d*\.\d+/g, (s) => f1(parseFloat(s)))}"`);
}
