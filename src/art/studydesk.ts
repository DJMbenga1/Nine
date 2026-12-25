import type { Color } from '../game/types';
import { SWELL, TAPER, arcPts, blob, curve, dots, fill, inPoly, lines, n1, n2, pen, poly, pt, stipple } from './ink';
import { INK, STONE_INK } from './palette';
import { jit, roughLine, roughPoly, type Pt, type Rand } from './rough';
import { GEM_OF, H, P, TABLE, W, away, box, gemPath, lightAt, printed, shadeIn, shape, sheet, turn } from './studyroom';

/**
 * The desk of the study in the new look (src/look.ts), and everything left on it.
 *
 * Walnut, four boards wide, worn by years of nights: rings where cups stood, a burn where the candle
 * once fell, ink flicked from the pen, a tally of nights cut into the back edge with a knife and a
 * knife's slip in the front. The notebook lies open at a working page: the board drawn carefully with
 * a mill ringed, a theory crossed out, a second diagram of moves with arrows, a stone drawn in three
 * views the way a draughtsman would, a pressed violet taped in, and a coffee ring. The old board stands
 * on its blotter with the stones where the last study left them; the candle has run down its side onto
 * a brass chamberstick, with a moth come to it; coins, the bag of stones, a letter with its seal broken.
 *
 * Everything in the nine inks; the stones in their own. Light from the candle, shadows printed away
 * from it, so the right of the desk is warm and crisp and its left falls toward the dark.
 */

const K = INK.lacquer;

/** An ellipse as a path. */
export const ell = (cx: number, cy: number, rx: number, ry: number) =>
  `M${n1(cx - rx)} ${n1(cy)}a${n1(rx)} ${n1(ry)} 0 1 0 ${n1(rx * 2)} 0a${n1(rx)} ${n1(ry)} 0 1 0 ${n1(-rx * 2)} 0Z`;

/** A smooth open curve through the points at one decimal: `curve` for long lines where size counts. */
function curve1(pts: readonly Pt[]): string {
  if (pts.length < 2) return '';
  let d = `M${n1(pts[0].x)} ${n1(pts[0].y)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    d += `C${n1(p1.x + (p2.x - p0.x) / 6)} ${n1(p1.y + (p2.y - p0.y) / 6)} ${n1(p2.x - (p3.x - p1.x) / 6)} ${n1(p2.y - (p3.y - p1.y) / 6)} ${n1(p2.x)} ${n1(p2.y)}`;
  }
  return d;
}

/** Points of a page's own coordinates (0 to 1 across and down) laid onto the page. */
type Page = (u: number, v: number) => Pt;
const onPage = (at: Page, uv: readonly number[]): Pt[] => {
  const out: Pt[] = [];
  for (let i = 0; i < uv.length; i += 2) out.push(at(uv[i], uv[i + 1]));
  return out;
};
const seg = (at: Page, u0: number, v0: number, u1: number, v1: number) => poly(onPage(at, [u0, v0, u1, v1]));

/**
 * A line of hand that cannot be read, along a ruled line of a page: words of small waves, each word a
 * different length, the pen lifted between them.
 */
function hand(at: Page, u0: number, u1: number, v: number, r: Rand, size = 1): string {
  let d = '';
  let u = u0 + r() * 0.01;
  while (u < u1 - 0.02) {
    const e = Math.min(u1, u + 0.025 + r() * 0.085);
    const a = at(u, v);
    const b = at(e, v);
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    const steps = Math.max(1, Math.round(len / (1.7 * size)));
    const hx = (b.x - a.x) / steps;
    const hy = (b.y - a.y) / steps;
    // The perpendicular, up the page: the height of the letters.
    const nx = (hy / Math.hypot(hx, hy)) * 1.1 * size;
    const ny = (-hx / Math.hypot(hx, hy)) * 1.1 * size;
    d += `M${n1(a.x)} ${n1(a.y)}q${n1(hx / 2 + nx)} ${n1(hy / 2 + ny)} ${n1(hx)} ${n1(hy)}`;
    for (let k = 1; k < steps; k++) {
      // Now and then a tall letter, or one that drops below the line.
      const roll = r();
      if (roll < 0.14) d += `q${n1(hx / 2 + nx * 2.6)} ${n1(hy / 2 + ny * 2.6)} ${n1(hx)} ${n1(hy)}`;
      else if (roll < 0.2) d += `q${n1(hx / 2 - nx * 1.8)} ${n1(hy / 2 - ny * 1.8)} ${n1(hx)} ${n1(hy)}`;
      else d += `t${n1(hx)} ${n1(hy)}`;
    }
    u = e + 0.016 + r() * 0.016;
  }
  return d;
}

/** An arrowhead at `tip`, come from `from`. */
function arrowhead(from: Pt, tip: Pt, size = 3.4): string {
  const a = Math.atan2(tip.y - from.y, tip.x - from.x);
  const l = pt(tip.x - Math.cos(a - 0.45) * size, tip.y - Math.sin(a - 0.45) * size);
  const rr = pt(tip.x - Math.cos(a + 0.45) * size, tip.y - Math.sin(a + 0.45) * size);
  return `M${n2(l.x)} ${n2(l.y)}L${n2(tip.x)} ${n2(tip.y)}L${n2(rr.x)} ${n2(rr.y)}`;
}

/* ───────────── the walnut ───────────── */

/** The seams between the desk's four boards, wider toward the chair. */
const SEAMS = [624, 712, 826] as const;

/**
 * A wandering grain line across a board, from x0 to x1 near height y, written compactly: one smooth
 * quadratic and then a chain of smooth ones, each a step to the right.
 */
function grainLine(x0: number, x1: number, y: number, phase: number, r: Rand): string {
  const at = (x: number) => y + Math.sin(x * 0.0042 + phase) * 3.2 + Math.sin(x * 0.013 + phase * 2.1) * 1.4 + jit(r) * 0.5;
  const step = 52;
  let d = `M${n1(x0)} ${n1(at(x0))}`;
  let last = at(x0);
  let x = x0;
  let first = true;
  while (x < x1) {
    const nx = Math.min(x1, x + step);
    const ny = at(nx);
    d += first ? `q${n1((nx - x) / 2)} ${n1((ny - last) / 2 + jit(r))} ${n1(nx - x)} ${n1(ny - last)}` : `t${n1(nx - x)} ${n1(ny - last)}`;
    first = false;
    last = ny;
    x = nx;
  }
  return d;
}

/** A ring a cup left: darker at its rim, as coffee dries, never quite closed. */
function cupRing(cx: number, cy: number, rx: number, ry: number, a0: number, r: Rand, opacity = 0.5, ink: string = K): string {
  const outer = arcPts(cx, cy, rx, ry, a0, a0 + 300 + r() * 50, 18);
  const inner = arcPts(cx + 0.6, cy + 0.3, rx * 0.93, ry * 0.9, a0 + 40, a0 + 200, 10);
  return `<path d="${ell(cx, cy, rx, ry)}" fill="${ink}" opacity="${n2(opacity * 0.14)}"/>`
    + `<path d="${pen(outer, 2, { profile: SWELL, min: 0.3, r, steps: 2 })}" fill="${ink}" opacity="${n2(opacity)}"/>`
    + lines(curve1(inner), 0.6, ink, ` opacity="${n2(opacity * 0.6)}"`);
}

/**
 * The desk: walnut boards with their grain, the cathedral figure where a board was sawn through the
 * heart, two knots; the rings, the burn, the ink, the scratches, the tally of nights, the knife's slip.
 */
export function deskTop(r: Rand): string {
  const top = roughPoly(P(0, TABLE, W, TABLE - 4, W, H, 0, H), r, 1);
  const bands = [TABLE, ...SEAMS, H];
  let grain = '';
  let grainLit = '';
  for (let b = 0; b < bands.length - 1; b++) {
    const y0 = bands[b] + 5;
    const y1 = bands[b + 1] - 4;
    const phase = r() * 6.28;
    const n = Math.max(4, Math.round((y1 - y0) / (6.4 + b * 1.6)));
    for (let i = 0; i < n; i++) {
      const y = y0 + ((i + 0.5) * (y1 - y0)) / n;
      // Grain lines start and stop: two or three runs across the width.
      let x = -20 + r() * 120;
      while (x < W) {
        const len = 260 + r() * 700;
        const x1 = Math.min(W + 20, x + len);
        grain += grainLine(x, x1, y, phase, r);
        // Where the candle reaches, the grain catches it.
        if (lightAt((x + x1) / 2, y) > 0.55 && r() < 0.5) grainLit += grainLine(x + 30, x1 - 30, y + 1.3, phase, r);
        x += len + 20 + r() * 90;
      }
    }
  }
  // The cathedral figure, nested arches pointing along the board, and two knots.
  let figure = '';
  for (const [cx, cy, dir, hh] of [[1300, 764, -1, 18], [236, 597, 1, 9], [1450, 640, 1, 11]] as const) {
    for (let k = 0; k < 5; k++) {
      const h = hh * (1 - k * 0.17);
      const tip = cx + dir * (60 - k * 13);
      const back = cx - dir * (190 - k * 12);
      figure += curve1(P(back, cy - h, cx - dir * 40, cy - h * 0.86, tip - dir * 14, cy - h * 0.34, tip, cy, tip - dir * 14, cy + h * 0.34, cx - dir * 40, cy + h * 0.86, back, cy + h));
    }
  }
  let knots = '';
  for (const [kx, ky, kr] of [[118, 868, 7], [1548, 664, 6]] as const) {
    knots += `<path d="${ell(kx, ky, kr, kr * 0.45)}" fill="${K}" opacity="0.7"/>`;
    knots += lines(curve(arcPts(kx, ky, kr * 1.8, kr * 0.8, 0, 360, 16)) + curve(arcPts(kx - 1, ky, kr * 2.8, kr * 1.15, 10, 350, 18)), 0.8, K, ' opacity="0.45"');
  }
  // Seams, each with the lit edge of the board beyond it.
  let seams = '';
  let seamLit = '';
  for (const y of SEAMS) {
    seams += roughLine(0, y, W, y - 4, r, 0.6, 30);
    seamLit += roughLine(0, y + 2, W, y - 2, r, 0.5, 30);
  }
  // Cup rings: two on the left where the notebook is not, one over another, and one on the right.
  const rings = cupRing(70, 664, 30, 9, 200, r, 0.5) + cupRing(96, 676, 29, 8.6, 20, r, 0.38) + cupRing(1500, 706, 28, 8.4, 120, r, 0.45);
  // The burn, where the candle went over once: a scorched oval with a charred rim, the wood checked.
  const burn = `<path d="${blob(P(1200, 597, 1230, 589, 1270, 591, 1280, 600, 1244, 608, 1206, 606))}" fill="${K}" opacity="0.22"/>`
    + `<path d="${blob(P(1210, 597, 1236, 591, 1264, 594, 1270, 600, 1240, 605, 1214, 603))}" fill="${K}" opacity="0.45"/>`
    + `<path d="${blob(P(1220, 597.4, 1240, 594, 1258, 596.4, 1258, 600, 1238, 602.6, 1222, 601))}" fill="${K}" opacity="0.9"/>`
    + lines('M1226 598.2L1236 597.4L1250 597.8M1230 600.4L1246 600M1240 595.6L1238 601.6', 0.45, INK.vellum, ' opacity="0.4"');
  // Ink flicked from the pen, round the inkwell.
  const flecks = stipple(520, 612, 54, 12, 26, r, 1.2);
  const drops = [[548, 606, 2.4], [466, 616, 1.8], [584, 620, 1.6], [538, 622, 3]] as const;
  const ink = dots(flecks, 1.4, K, ' opacity="0.8"')
    + drops.map(([x, y, s]) => `<path d="${ell(x, y, s, s * 0.5)}" fill="${K}"/><path d="${ell(x + s * 0.3, y - s * 0.16, s * 0.3, s * 0.14)}" fill="${INK.bone}" opacity="0.4"/>`).join('')
    + `<path d="${blob(P(500, 594, 508, 592, 512, 596, 530, 598, 512, 600, 504, 600))}" fill="${K}" opacity="0.9"/>`;
  // Scratches, most of them toward the chair, where the hands are.
  let scratches = '';
  for (let i = 0; i < 34; i++) {
    const x = r() * W;
    const y = 600 + r() ** 0.6 * 296;
    const len = 6 + r() * 26;
    const a = (-10 + jit(r) * 30) * (Math.PI / 180);
    scratches += `M${n2(x)} ${n2(y)}l${n2(Math.cos(a) * len)} ${n2(Math.sin(a) * len)}`;
  }
  // The tally of nights cut into the back edge: fives, struck through.
  let tally = '';
  let tallyLit = '';
  let x = 128;
  for (let g = 0; g < 7; g++) {
    const marks = g === 6 ? 3 : 4;
    for (let m = 0; m < marks; m++) {
      const mx = x + m * 4.6 + jit(r) * 0.6;
      const y0 = 590 + jit(r) * 0.8;
      tally += `M${n2(mx)} ${n2(y0)}L${n2(mx - 0.8 + jit(r) * 0.5)} ${n2(y0 + 11)}`;
      tallyLit += `M${n2(mx + 0.9)} ${n2(y0 + 0.6)}L${n2(mx + 0.2)} ${n2(y0 + 11.4)}`;
    }
    if (marks === 4) {
      tally += `M${n2(x - 3)} ${n2(598 + jit(r))}L${n2(x + 17)} ${n2(593 + jit(r))}`;
      tallyLit += `M${n2(x - 3)} ${n2(599.2)}L${n2(x + 17)} ${n2(594.2)}`;
    }
    x += 28 + jit(r) * 2;
  }
  // The knife's slip: a long cut, a sliver of the wood lifted along it.
  const cut = pen(P(372, 868, 420, 877, 474, 889), 3.2, { profile: SWELL, min: 0.1, r });
  return `<g class="study-table">
    <path d="${top}" fill="${INK.umber}"/>
    ${lines(grain, 0.9, K, ' opacity="0.42"')}
    ${lines(figure, 0.9, K, ' opacity="0.4"')}
    ${lines(grainLit, 0.7, INK.gilt, ' opacity="0.14"')}
    ${knots}
    ${lines(seams, 1.8, K, ' opacity="0.75"')}${lines(seamLit, 0.8, INK.vellum, ' opacity="0.16"')}
    ${lines(roughLine(0, TABLE + 1, W, TABLE - 3, r, 0.6, 24), 2, INK.gilt, ' opacity="0.3"')}
    ${lines(roughLine(0, TABLE + 5, W, TABLE + 1, r, 0.6, 24), 2.4, K, ' opacity="0.55"')}
    ${rings}${burn}${ink}
    ${lines(scratches, 0.6, INK.vellum, ' opacity="0.22"')}
    ${lines(tally, 1.5, K, ' opacity="0.85"')}${lines(tallyLit, 0.6, INK.vellum, ' opacity="0.5"')}
    <path d="${cut}" fill="${K}" opacity="0.85"/>${lines('M374 869.6L420 879L472 890', 0.6, INK.vellum, ' opacity="0.45"')}
  </g>`;
}

/** The blotter under the board: green leather gone pale where hands rest, tooled with a brass rule. */
export function deskBlotter(r: Rand): string {
  const corners = P(512, 588, 1088, 588, 1144, 908, 456, 908);
  const leather = roughPoly(corners, r, 0.8);
  const at = sheet(corners[0], corners[1], corners[2], corners[3]);
  const rule = poly(onPage(at, [0.03, 0.05, 0.97, 0.05, 0.975, 1, 0.025, 1]), true);
  const rule2 = poly(onPage(at, [0.042, 0.075, 0.958, 0.075, 0.963, 1, 0.037, 1]), true);
  return `<g class="study-blotter">
    ${printed(leather, pt(800, 740), 12, 0.42)}
    ${shape(leather, INK.verdigris, 2.2)}
    ${lines(shadeIn(corners, 62, 3.4, r, (x) => x < 640 || x > 1010), 0.6, K, ' opacity="0.45"')}
    <path d="${blob(P(470, 900, 500, 846, 560, 830, 590, 880, 560, 908))}" fill="${INK.vellum}" opacity="0.1"/>
    <path d="${blob(P(1030, 870, 1080, 836, 1124, 860, 1136, 906, 1060, 908))}" fill="${INK.vellum}" opacity="0.1"/>
    <path d="${rule}" fill="none" stroke="${INK.brass}" stroke-width="1.2" opacity="0.6"/>
    <path d="${rule2}" fill="none" stroke="${INK.brass}" stroke-width="0.6" opacity="0.45"/>
    ${lines(roughLine(1090, 592, 1142, 900, r, 0.4, 10), 1.4, INK.gilt, ' opacity="0.3"')}
  </g>`;
}

/* ───────────── the notebook ───────────── */

const LEFT = sheet(pt(180, 640), pt(352, 628), pt(356, 818), pt(150, 830));
const RIGHT = sheet(pt(352, 628), pt(524, 642), pt(556, 834), pt(356, 818));

/** A page's outline, its top edge bowing up into the gutter. */
function pageOutline(at: Page, gutter: 'left' | 'right'): Pt[] {
  const bow = (u: number) => (gutter === 'right' ? u : 1 - u) ** 3 * 0.018;
  const top: Pt[] = [];
  const bottom: Pt[] = [];
  for (let k = 0; k <= 8; k++) {
    const u = k / 8;
    top.push(at(u, -bow(u)));
    bottom.push(at(u, 1 - bow(u) * 0.4));
  }
  return [...top, ...bottom.reverse()];
}

/** The board drawn carefully in the notebook, three stones of one color on a line ringed. */
function boardSketch(at: Page, r: Rand): string {
  const cu = 0.37;
  const cv = 0.25;
  const hu = 0.24;
  const hv = 0.2;
  const p = (ring: number, i: number, j: number) => at(cu + i * hu * (1 - ring / 3), cv + j * hv * (1 - ring / 3));
  let d = '';
  for (let ring = 0; ring < 3; ring++) {
    d += poly([p(ring, -1, -1), p(ring, 1, -1), p(ring, 1, 1), p(ring, -1, 1)], true);
  }
  d += poly([p(0, 0, -1), p(2, 0, -1)]) + poly([p(0, 0, 1), p(2, 0, 1)]) + poly([p(0, -1, 0), p(2, -1, 0)]) + poly([p(0, 1, 0), p(2, 1, 0)]);
  let pts = '';
  const all: Pt[] = [];
  for (let ring = 0; ring < 3; ring++) {
    for (const [i, j] of [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]] as const) all.push(p(ring, i, j));
  }
  for (const q of all) pts += `M${n2(q.x)} ${n2(q.y)}h0.01`;
  // Stones pencilled in: reds along the top, a blue or two, a green.
  const stones: Array<[number, number, number, string]> = [[0, -1, -1, INK.oxblood], [0, 0, -1, INK.oxblood], [0, 1, -1, INK.oxblood], [1, 1, 0, INK.lapis], [2, -1, 1, INK.lapis], [1, 0, 1, INK.verdigris], [2, 1, -1, INK.lapis]];
  const marks = stones.map(([ring, i, j, c]) => {
    const q = p(ring, i, j);
    return `<path d="${ell(q.x, q.y, 2.6, 2.3)}" fill="${c}" stroke="${INK.umber}" stroke-width="0.5"/>`;
  }).join('');
  // The ring round the mill: a loop drawn fast, overshooting where it closes.
  const loop: Pt[] = [];
  for (let k = 0; k <= 16; k++) {
    const a = (-200 + (k / 16) * 390) * (Math.PI / 180);
    loop.push(at(cu + Math.cos(a) * (hu + 0.05), cv - hv + Math.sin(a) * 0.05 + k * 0.001));
  }
  void r;
  return lines(d, 0.75, INK.umber, ' opacity="0.9"') + dots(pts, 1.8, INK.umber) + marks
    + `<path d="${pen(loop, 1.5, { profile: SWELL, min: 0.35, r, steps: 2 })}" fill="${INK.oxblood}"/>`;
}

/** A theory, worked and then struck out: a figure with its arrows, three lines of hand, a cross through all. */
function crossedTheory(at: Page, r: Rand): string {
  const a = at(0.2, 0.55);
  const b = at(0.36, 0.53);
  const c = at(0.28, 0.66);
  const fig = poly([a, b, c], true) + `M${n2(a.x)} ${n2(a.y)}h0.01`;
  const curl = curve([at(0.38, 0.6), at(0.44, 0.56), at(0.47, 0.62)]) + arrowhead(at(0.44, 0.56), at(0.47, 0.62), 2.6);
  let words = '';
  for (let k = 0; k < 3; k++) words += hand(at, 0.52, 0.94, 0.556 + k * 0.042, r, 0.9);
  const strike = pen([at(0.14, 0.5), at(0.5, 0.6), at(0.95, 0.68)], 1.6, { profile: SWELL, min: 0.4, r })
    + pen([at(0.16, 0.7), at(0.55, 0.6), at(0.94, 0.52)], 1.5, { profile: SWELL, min: 0.4, r });
  // One word scratched out hard, a tight scribble.
  const s0 = at(0.6, 0.64);
  let scrub = `M${n2(s0.x)} ${n2(s0.y)}`;
  for (let k = 0; k < 9; k++) scrub += `l${k % 2 ? 4.6 : -3.4} ${k % 2 ? -2.6 : 2.2}`;
  return lines(fig + curl, 0.7, INK.umber, ' opacity="0.85"') + lines(words, 0.6, INK.umber, ' opacity="0.8"')
    + lines(scrub, 0.8, INK.umber) + `<path d="${strike}" fill="${INK.umber}" opacity="0.85"/>`;
}

/** A second diagram: a corner of the board, two stones, the moves between them in arrows. */
function movesSketch(at: Page, r: Rand): string {
  const g = (i: number, j: number) => at(0.14 + i * 0.16, 0.08 + j * 0.13);
  let d = poly([g(0, 0), g(2, 0)]) + poly([g(0, 1), g(2, 1)]) + poly([g(0, 2), g(2, 2)]) + poly([g(0, 0), g(0, 2)]) + poly([g(1, 0), g(1, 2)]) + poly([g(2, 0), g(2, 2)]);
  let pts = '';
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) pts += `M${n2(g(i, j).x)} ${n2(g(i, j).y)}h0.01`;
  const s1 = g(0, 2);
  const s2 = g(2, 0);
  const stones = `<path d="${ell(s1.x, s1.y, 3, 2.6)}" fill="none" stroke="${INK.umber}" stroke-width="0.8"/><path d="${ell(s2.x, s2.y, 3, 2.6)}" fill="${INK.umber}"/>`;
  // The moves: a long sweep from one stone toward the center, a second on to the corner, one dashed.
  const m1 = [pt(s1.x + 3, s1.y - 4), pt((s1.x + g(1, 1).x) / 2 - 6, (s1.y + g(1, 1).y) / 2 - 4), pt(g(1, 1).x - 3, g(1, 1).y + 2)];
  const m2 = [pt(g(1, 1).x + 3, g(1, 1).y - 3), pt((g(1, 1).x + s2.x) / 2 + 5, (g(1, 1).y + s2.y) / 2 + 3), pt(s2.x - 3.4, s2.y + 2.6)];
  const m3 = [pt(s2.x + 2, s2.y + 4), pt(g(2, 1).x + 10, g(2, 1).y - 2), pt(g(2, 2).x + 3, g(2, 2).y - 3)];
  d += curve(m1) + arrowhead(m1[1], m1[2]) + curve(m2) + arrowhead(m2[1], m2[2]);
  // A cross at the point to be avoided.
  const x0 = g(1, 2);
  const cross = `M${n2(x0.x - 2.6)} ${n2(x0.y - 2.2)}l5.2 4.4M${n2(x0.x + 2.6)} ${n2(x0.y - 2.2)}l-5.2 4.4`;
  void r;
  return lines(d, 0.75, INK.umber, ' opacity="0.9"') + dots(pts, 1.6, INK.umber)
    + lines(curve(m3), 0.8, INK.oxblood, ' stroke-dasharray="2.4 2"') + lines(arrowhead(m3[1], m3[2]), 0.8, INK.oxblood)
    + lines(cross, 0.9, INK.oxblood) + stones;
}

/** A stone drawn in three views, as a draughtsman draws a part: plan, elevation and a hatched section. */
function threeViews(at: Page, r: Rand): string {
  const plan = at(0.22, 0.8);
  const elev = at(0.46, 0.8);
  const sect = at(0.68, 0.8);
  const rad = 6.4;
  const lens = (c: Pt) => `M${n2(c.x - rad)} ${n2(c.y)}Q${n2(c.x)} ${n2(c.y - 7)} ${n2(c.x + rad)} ${n2(c.y)}Q${n2(c.x)} ${n2(c.y + 5)} ${n2(c.x - rad)} ${n2(c.y)}Z`;
  const planD = ell(plan.x, plan.y, rad, rad) + ell(plan.x, plan.y, rad * 0.55, rad * 0.55);
  const hatchD = fill((x, y) => {
    const dx = (x - sect.x) / rad;
    if (Math.abs(dx) > 0.96) return false;
    const yt = sect.y - 3.5 * (1 - dx * dx);
    const yb = sect.y + 2.5 * (1 - dx * dx);
    return y > yt && y < yb;
  }, [sect.x - rad, sect.y - 4, rad * 2, 7], 45, 1.3, { r, jag: 0 });
  // The center line through the two side views, and the projection lines from the plan.
  const center = `M${n2(elev.x - rad - 5)} ${n2(elev.y)}H${n2(sect.x + rad + 5)}`;
  const proj = `M${n2(plan.x + rad)} ${n2(plan.y - 3.5)}H${n2(elev.x - rad)}M${n2(plan.x + rad)} ${n2(plan.y + 2.6)}H${n2(elev.x - rad)}`;
  // A dimension under the elevation, its two arrows.
  const dimY = elev.y + 10;
  const dim = `M${n2(elev.x - rad)} ${n2(dimY)}H${n2(elev.x + rad)}M${n2(elev.x - rad)} ${n2(elev.y + 3)}V${n2(dimY + 2)}M${n2(elev.x + rad)} ${n2(elev.y + 3)}V${n2(dimY + 2)}`
    + arrowhead(pt(elev.x, dimY), pt(elev.x - rad, dimY), 2) + arrowhead(pt(elev.x, dimY), pt(elev.x + rad, dimY), 2);
  return `<path d="${ell(plan.x, plan.y, rad, rad)}" fill="${INK.oxblood}" opacity="0.28"/>`
    + lines(planD + lens(elev) + lens(sect), 0.75, INK.umber)
    + lines(hatchD, 0.45, INK.umber)
    + lines(center, 0.5, INK.umber, ' stroke-dasharray="4 1.4 0.6 1.4"')
    + lines(proj + dim, 0.4, INK.umber, ' opacity="0.7" stroke-dasharray="1.6 1.4"');
}

/** A violet pressed between the pages, faded, held in with a strip of paper. */
function pressedViolet(at: Page, r: Rand): string {
  const c = at(0.8, 0.62);
  let petals = '';
  let veins = '';
  for (let k = 0; k < 5; k++) {
    const a = ((k * 72 - 90 + jit(r) * 10) * Math.PI) / 180;
    const len = k === 2 || k === 3 ? 8 : 6.4;
    const tip = pt(c.x + Math.cos(a) * len, c.y + Math.sin(a) * len * 0.86);
    const side = pt(-Math.sin(a) * len * 0.42, Math.cos(a) * len * 0.42);
    const mid = pt((c.x + tip.x) / 2, (c.y + tip.y) / 2);
    petals += blob([pt(c.x, c.y), pt(mid.x + side.x, mid.y + side.y), tip, pt(mid.x - side.x, mid.y - side.y)]);
    veins += `M${n2(c.x)} ${n2(c.y)}L${n2(c.x + (tip.x - c.x) * 0.6)} ${n2(c.y + (tip.y - c.y) * 0.6)}`;
  }
  const stem = [pt(c.x, c.y + 2), at(0.78, 0.72), at(0.73, 0.82), at(0.7, 0.93)];
  const leaf = (base: Pt, dir: number) => blob([base, pt(base.x + dir * 6, base.y - 4), pt(base.x + dir * 12, base.y - 2), pt(base.x + dir * 6, base.y + 1.4)]);
  const l1 = at(0.76, 0.76);
  const l2 = at(0.72, 0.86);
  const tape = turn(P(c.x - 13, c.y + 22, c.x + 7, c.y + 22, c.x + 7, c.y + 28, c.x - 13, c.y + 28), c.x - 3, c.y + 25, -14);
  return lines(curve(stem), 1, INK.verdigris, ' opacity="0.8"')
    + `<path d="${leaf(l1, 1)}${leaf(l2, -1)}" fill="${INK.verdigris}" opacity="0.7" stroke="${K}" stroke-width="0.4"/>`
    + `<path d="${petals}" fill="${INK.lapis}" opacity="0.72" stroke="${K}" stroke-width="0.4"/>`
    + lines(veins, 0.4, INK.bone, ' opacity="0.5"')
    + `<circle cx="${n2(c.x)}" cy="${n2(c.y)}" r="1.6" fill="${INK.gilt}" stroke="${K}" stroke-width="0.4"/>`
    + `<path d="${poly(tape, true)}" fill="${INK.vellum}" opacity="0.75"/>`;
}

/**
 * The notebook, open at a working page: a worn oxblood cover, its page edges, the ruled pages bowing
 * into the gutter with every line of them in use, a ribbon, a corner turned down, a coffee ring.
 */
export function notebook(r: Rand): string {
  const coverPts = P(168, 630, 538, 632, 574, 852, 134, 848);
  const cover = roughPoly(coverPts, r, 0.8);
  const leftPts = pageOutline(LEFT, 'right');
  const rightPts = pageOutline(RIGHT, 'left');
  const left = poly(leftPts, true);
  const right = poly(rightPts, true);
  // The page edges, a block of leaves under each page.
  let edges = '';
  for (let i = 1; i <= 4; i++) edges += `M${152 - i * 0.6} ${830 + i * 3.4}L356 ${818 + i * 3.4}L${556 + i * 0.8} ${834 + i * 3.4}`;
  // Ruled lines, a margin, and the gutter's shade.
  let ruled = '';
  let margins = '';
  for (const at of [LEFT, RIGHT]) {
    for (let v = 0.1; v < 0.97; v += 0.042) ruled += seg(at, 0.04, v, 0.97, v);
    margins += seg(at, 0.1, 0.02, 0.1, 0.98);
  }
  const gutterL = fill(inPoly(leftPts), box(leftPts), 90, 1.6, { r, keep: (x, y) => x > 330 - (y - 628) * 0.02, jag: 0.6 });
  const gutterR = fill(inPoly(rightPts), box(rightPts), 90, 1.8, { r, keep: (x, y) => x < 368 + (y - 628) * 0.01, jag: 0.6 });
  // Writing, where the drawings leave room.
  let words = '';
  for (let k = 0; k < 8; k++) words += hand(LEFT, 0.66, 0.95, 0.098 + k * 0.042, r);
  for (let k = 0; k < 4; k++) words += hand(LEFT, 0.12, k === 3 ? 0.6 : 0.94, 0.77 + k * 0.042, r);
  for (let k = 0; k < 7; k++) words += hand(RIGHT, 0.58, 0.95, 0.098 + k * 0.042, r);
  for (let k = 0; k < 5; k++) words += hand(RIGHT, 0.12, k === 4 ? 0.5 : 0.66, 0.476 + k * 0.042, r);
  // A blot by the gutter, where the pen rested too long.
  const blotAt = RIGHT(0.1, 0.42);
  const blot = blob(P(blotAt.x - 3, blotAt.y - 1, blotAt.x + 1, blotAt.y - 3, blotAt.x + 4, blotAt.y, blotAt.x + 1, blotAt.y + 2.4, blotAt.x - 2.6, blotAt.y + 1.6));
  const blotDots = `M${n2(blotAt.x + 7)} ${n2(blotAt.y - 2)}h0.01M${n2(blotAt.x + 9)} ${n2(blotAt.y + 1)}h0.01M${n2(blotAt.x - 6)} ${n2(blotAt.y + 3)}h0.01`;
  // The coffee ring, half on the page and half on the cover.
  const cr = LEFT(0.2, 0.9);
  const ring = cupRing(cr.x - 6, cr.y + 4, 26, 9, 160, r, 0.6, INK.umber);
  // Foxing, the brown spots of old paper, and a grubby corner where the pages are turned.
  const fox = stipple(LEFT(0.08, 0.1).x, LEFT(0.08, 0.1).y, 16, 10, 7, r) + stipple(RIGHT(0.9, 0.12).x, RIGHT(0.9, 0.12).y, 14, 9, 6, r) + stipple(RIGHT(0.5, 0.94).x, RIGHT(0.5, 0.94).y, 18, 4, 5, r);
  const thumb = blob([RIGHT(0.84, 0.9), RIGHT(0.94, 0.84), RIGHT(1, 0.9), RIGHT(0.98, 0.99), RIGHT(0.88, 0.99)]);
  // A corner of the right page turned down.
  const c0 = RIGHT(1, 1);
  const fold = P(c0.x - 18, c0.y - 1.6, c0.x - 2, c0.y - 14, c0.x - 9, c0.y - 3);
  // The ribbon: from the head of the gutter, over the right page and out at its foot.
  const ribbon = [pt(356, 630), pt(359, 700), pt(358, 770), pt(352, 838), pt(338, 872)];
  const tailD = poly(P(333, 868, 334, 884, 339, 875, 344, 884, 343, 868), true);
  return `<g class="study-manuscript">
    ${printed(cover, pt(350, 740), 12, 0.45)}
    ${shape(cover, INK.oxblood, 2.2)}
    ${lines(shadeIn(coverPts, 60, 3.2, r, (x, y) => x < 190 || y > 838), 0.8, K, ' opacity="0.55"')}
    ${lines('M170 634L136 846M538 634L572 850', 1.6, INK.vellum, ' opacity="0.3"')}
    ${lines(edges, 0.8, INK.umber, ' opacity="0.7"')}
    <path d="M150 830L356 818L556 834L560 846L356 832L146 843Z" fill="${INK.vellum}" opacity="0.85"/>
    ${lines(edges, 0.6, INK.umber, ' opacity="0.55"')}
    ${shape(left, INK.bone, 1.6)}${shape(right, INK.bone, 1.6)}
    ${lines(gutterL + gutterR, 0.55, INK.vellum)}
    ${lines(ruled, 0.5, INK.lapis, ' opacity="0.4"')}${lines(margins, 0.5, INK.oxblood, ' opacity="0.4"')}
    ${ring}
    ${dots(fox, 1.4, INK.vellum)}<path d="${thumb}" fill="${INK.vellum}" opacity="0.35"/>
    ${boardSketch(LEFT, r)}
    ${crossedTheory(LEFT, r)}
    ${movesSketch(RIGHT, r)}
    ${threeViews(RIGHT, r)}
    ${lines(words, 0.6, INK.umber, ' opacity="0.78"')}
    ${pressedViolet(RIGHT, r)}
    <path d="${blot}" fill="${K}" opacity="0.85"/>${dots(blotDots, 1.2, K, ' opacity="0.8"')}
    ${printed(poly(fold, true), c0, 2, 0.3)}${shape(poly(fold, true), INK.vellum, 0.8)}
    <path d="${pen(ribbon, 6.4, { profile: (t) => 1, min: 1, r })}" fill="${K}" opacity="0.4" transform="translate(-2 1.6)"/>
    <path d="${pen(ribbon, 5, { profile: (t) => 1, min: 1, r })}" fill="${INK.lapis}" stroke="${K}" stroke-width="0.8"/>
    ${lines(curve(ribbon.map((p) => pt(p.x + 1.2, p.y))), 0.6, INK.bone, ' opacity="0.35"')}
    ${shape(tailD, INK.lapis, 0.8)}
  </g>`;
}

/* ───────────── the inkwell and the pen ───────────── */

/** A squat glass inkwell, its brass lid thrown back, and the quill left standing in it. */
export function inkwell(r: Rand): string {
  const cx = 494;
  const base = 626;
  const body = P(cx - 20, base - 24, cx + 20, base - 24, cx + 23, base, cx - 23, base);
  const shoulder = P(cx - 20, base - 24, cx - 13, base - 30, cx + 13, base - 30, cx + 20, base - 24);
  // The quill: from the neck, leaning back over the wall.
  const shaft = [pt(cx - 2, base - 30), pt(cx - 36, base - 72), pt(cx - 80, base - 118), pt(cx - 116, base - 152)];
  const vaneL = [pt(cx - 30, base - 66), pt(cx - 60, base - 108), pt(cx - 92, base - 142), pt(cx - 120, base - 158), pt(cx - 104, base - 132), pt(cx - 72, base - 98), pt(cx - 40, base - 66)];
  const vaneR = [pt(cx - 36, base - 72), pt(cx - 66, base - 112), pt(cx - 96, base - 146), pt(cx - 116, base - 154), pt(cx - 88, base - 126), pt(cx - 56, base - 86), pt(cx - 30, base - 62)];
  let barbs = '';
  for (let k = 0; k < 16; k++) {
    const t = 0.12 + k * 0.055;
    const p = pt(cx - 36 - (80 * t), base - 72 - (80 * t) * 1.05);
    barbs += `M${n2(p.x)} ${n2(p.y)}l${n2(-10 - t * 6)} ${n2(4 + t * 3)}M${n2(p.x)} ${n2(p.y)}l${n2(8 - t * 3)} ${n2(-3 - t * 4)}`;
  }
  // Two splits in the vane, where the barbs have come apart.
  const splits = 'M440 528l-9 6M418 506l9 -5';
  return `<g class="study-quill">
    ${printed(poly(body, true), pt(cx, base - 12), 8, 0.45)}
    <path d="${blob(vaneL)}${blob(vaneR)}" fill="${INK.bone}" stroke="${K}" stroke-width="1.2"/>
    ${lines(barbs, 0.45, INK.vellum)}
    ${lines(splits, 1.2, INK.umber)}
    ${lines(curve(shaft), 2.4, K)}${lines(curve(shaft), 1.1, INK.vellum)}
    ${shape(poly(body, true), K, 1.6)}<path d="${poly(body, true)}" fill="${INK.lapis}" opacity="0.4"/>
    ${shape(poly(shoulder, true), K, 1.2)}<path d="${poly(shoulder, true)}" fill="${INK.lapis}" opacity="0.55"/>
    ${lines(`M${cx + 15} ${base - 21}L${cx + 18} ${base - 3}M${cx + 9} ${base - 28}L${cx + 14} ${base - 25}`, 1.4, INK.bone, ' opacity="0.55"')}
    ${lines(`M${cx - 15} ${base - 20}L${cx - 17} ${base - 4}`, 0.8, INK.lapis)}
    <path d="${ell(cx, base - 31, 8, 2.4)}" fill="${INK.brass}" stroke="${K}" stroke-width="1"/>
    <path d="${ell(cx + 8, base - 40, 7.6, 2.6)}" transform="rotate(-62 ${cx + 8} ${base - 40})" fill="${INK.brass}" stroke="${K}" stroke-width="1"/>
    ${lines(`M${cx + 5} ${base - 33}L${cx + 8} ${base - 36}`, 1.2, K)}
    ${lines(`M${cx + 5} ${base - 31.6}H${cx + 7.6}`, 0.8, INK.gilt, ' opacity="0.8"')}
  </g>`;
}

/* ───────────── the board ───────────── */

/** The board's points on the stage and its mills as lines from point to point, from study.ts. */
export interface BoardGeometry {
  at: (u: number, v: number) => Pt;
  points: readonly Pt[];
  lines: ReadonlyArray<readonly [Pt, Pt]>;
}

/**
 * The old board on the desk: a walnut frame mitred at the corners and capped in brass, a bone face
 * worn pale where hands have moved stones across it and mended across a crack with two brass keys,
 * its lines cut dark and its points seated in brass. `mills` and `stones` go in the groups the page
 * redraws as the stones are moved.
 */
export function deskBoard(r: Rand, g: BoardGeometry, mills: string, stones: string): string {
  const { at } = g;
  const outer = [at(-0.08, -0.08), at(1.08, -0.08), at(1.08, 1.06), at(-0.08, 1.06)];
  const inner = [at(-0.03, -0.03), at(1.03, -0.03), at(1.03, 1.02), at(-0.03, 1.02)];
  const frame = roughPoly(outer, r, 0.8);
  const face = poly(inner, true);
  // The frame's four sides, each with its grain along it; the left and near sides in shade.
  const sides = [0, 1, 2, 3].map((k) => [outer[k], outer[(k + 1) % 4], inner[(k + 1) % 4], inner[k]]);
  let grain = '';
  sides.forEach((s, k) => {
    for (let i = 1; i < 4; i++) {
      const t = i / 4;
      const a = pt(s[0].x + (s[3].x - s[0].x) * t, s[0].y + (s[3].y - s[0].y) * t);
      const b = pt(s[1].x + (s[2].x - s[1].x) * t, s[1].y + (s[2].y - s[1].y) * t);
      grain += roughLine(a.x, a.y, b.x, b.y, r, 0.5, k % 2 ? 6 : 12);
    }
  });
  const mitres = outer.map((p, k) => `M${n2(p.x)} ${n2(p.y)}L${n2(inner[k].x)} ${n2(inner[k].y)}`).join('');
  const shadeSides = shadeIn(sides[3], 60, 2.2, r) + shadeIn(sides[2], 60, 2.6, r, (x) => x < 820);
  // The brass inlay round the face, and the corner caps with their rivets.
  const inlay = poly([at(-0.055, -0.055), at(1.055, -0.055), at(1.055, 1.04), at(-0.055, 1.04)], true);
  const caps = ([[-0.08, -0.08, 1, 1], [1.08, -0.08, -1, 1], [1.08, 1.06, -1, -1], [-0.08, 1.06, 1, -1]] as const).map(([u, v, du, dv]) => {
    const a = at(u, v);
    const b = at(u + du * 0.12, v);
    const bi = at(u + du * 0.12, v + dv * 0.035);
    const ci = at(u + du * 0.035, v + dv * 0.12);
    const c = at(u, v + dv * 0.12);
    const rivet = at(u + du * 0.03, v + dv * 0.03);
    const lit = du < 0;
    return `${shape(poly([a, b, bi, at(u + du * 0.035, v + dv * 0.035), ci, c], true), INK.brass, 1.4)}`
      + lines(`M${n2(a.x)} ${n2(a.y)}L${n2(b.x)} ${n2(b.y)}`, 0.9, lit ? INK.gilt : INK.vellum, ` opacity="${lit ? 0.85 : 0.4}"`)
      + `<path d="${ell(rivet.x, rivet.y, 2.4, 1.8)}" fill="${INK.umber}" stroke="${K}" stroke-width="0.6"/><path d="${ell(rivet.x + 0.6, rivet.y - 0.5, 0.8, 0.6)}" fill="${INK.gilt}"/>`;
  }).join('');
  // Wear on the face: paler in the middle where stones are slid, a few scratches, an old stain.
  let wear = '';
  for (let i = 0; i < 22; i++) {
    const p = at(0.1 + r() * 0.8, 0.1 + r() * 0.8);
    wear += `M${n2(p.x)} ${n2(p.y)}l${n2(jit(r) * 14)} ${n2(jit(r) * 4)}`;
  }
  const middle = blob([at(0.25, 0.3), at(0.5, 0.2), at(0.78, 0.3), at(0.82, 0.55), at(0.7, 0.8), at(0.45, 0.84), at(0.22, 0.72), at(0.17, 0.48)]);
  // The crack, from the left edge in toward the middle, mended with two brass keys let in across it.
  const crackPts = [at(-0.03, 0.578), at(0.025, 0.6), at(0.055, 0.586), at(0.1, 0.608), at(0.135, 0.592), at(0.18, 0.616), at(0.22, 0.602), at(0.27, 0.618)];
  const crack = pen(crackPts, 3, { profile: TAPER, min: 0.15, straight: true, r });
  const key = (u: number, v: number) => {
    const c = at(u, v);
    return poly(P(c.x - 4.2, c.y - 5, c.x + 4.2, c.y - 5, c.x + 1.5, c.y, c.x + 4.2, c.y + 5, c.x - 4.2, c.y + 5, c.x - 1.5, c.y), true);
  };
  const keys = key(0.077, 0.597) + key(0.2, 0.609);
  // The lines of the board, cut: a dark groove, its far wall lit.
  const grooves = g.lines.map(([p, q]) => `M${n2(p.x)} ${n2(p.y)}L${n2(q.x)} ${n2(q.y)}`).join('');
  const depth = (y: number) => 0.78 + ((y - 618) / 244) * 0.34;
  const e1 = (cx: number, cy: number, rx: number, ry: number) => `M${n1(cx - rx)} ${n1(cy)}a${n1(rx)} ${n1(ry)} 0 1 0 ${n1(rx * 2)} 0a${n1(rx)} ${n1(ry)} 0 1 0 ${n1(-rx * 2)} 0Z`;
  let rings = '';
  let holes = '';
  let glints = '';
  for (const p of g.points) {
    const s = depth(p.y);
    rings += e1(p.x, p.y, 6.6 * s, 4.6 * s);
    holes += e1(p.x - 0.5 * s, p.y + 0.4 * s, 3.8 * s, 2.5 * s);
    const a = pt(p.x + Math.cos(-1.2) * 5.4 * s, p.y + Math.sin(-1.2) * 3.6 * s);
    const b = pt(p.x + Math.cos(0.5) * 5.4 * s, p.y + Math.sin(0.5) * 3.6 * s);
    glints += `M${n1(a.x)} ${n1(a.y)}A${n1(5.4 * s)} ${n1(3.6 * s)} 0 0 1 ${n1(b.x)} ${n1(b.y)}`;
  }
  const seats = `<path d="${rings}" fill="${INK.brass}" stroke="${K}" stroke-width="1.1"/><path d="${holes}" fill="${K}"/>${lines(glints, 0.9, INK.gilt, ' opacity="0.75"')}`;
  // The candle reaches the board's right side: the face warms toward it.
  const warm = [at(0.6, -0.03), at(1.03, -0.03), at(1.03, 1.02), at(0.72, 1.02), at(0.64, 0.72), at(0.68, 0.42), at(0.58, 0.16)];
  const warmer = [at(0.82, -0.03), at(1.03, -0.03), at(1.03, 1.02), at(0.9, 1.02), at(0.84, 0.66), at(0.87, 0.3)];
  return `<g class="study-board" data-toy="board">
    ${printed(frame, pt(800, 740), 14, 0.48)}
    ${shape(frame, INK.umber, 2.6)}
    ${lines(grain, 0.7, K, ' opacity="0.4"')}
    ${lines(shadeSides, 0.6, K, ' opacity="0.55"')}
    ${lines(mitres, 0.9, K, ' opacity="0.8"')}
    ${lines(`M${n2(outer[1].x - 2)} ${n2(outer[1].y + 2)}L${n2(outer[2].x - 2)} ${n2(outer[2].y - 2)}`, 1.4, INK.gilt, ' opacity="0.45"')}
    <path d="${inlay}" fill="none" stroke="${INK.brass}" stroke-width="1.4" opacity="0.85"/>
    ${shape(face, INK.bone, 1.8)}
    <path d="${face}" fill="${INK.vellum}" opacity="0.3"/>
    <path d="${middle}" fill="${INK.bone}" opacity="0.4"/>
    <path d="${poly(warm, true)}" fill="${INK.gilt}" opacity="0.08"/><path d="${poly(warmer, true)}" fill="${INK.gilt}" opacity="0.1"/>
    ${lines(shadeIn(inner, 64, 3.6, r, (x, y) => x < 640 - (y - 618) * 0.2), 0.5, INK.umber, ' opacity="0.35"')}
    ${lines(wear, 0.6, INK.vellum, ' opacity="0.8"')}
    <path d="${crack}" fill="${K}" opacity="0.85"/>${lines(poly(crackPts.map((p) => pt(p.x + 0.4, p.y + 1.3))), 0.5, INK.vellum)}
    ${shape(keys, INK.brass, 0.7)}${lines(poly([at(0.068, 0.585), at(0.086, 0.585)]) + poly([at(0.191, 0.597), at(0.209, 0.597)]), 0.6, INK.gilt, ' opacity="0.8"')}
    ${lines(grooves, 3, K)}
    ${lines(grooves, 0.7, INK.vellum, ' opacity="0.8" transform="translate(0.4 1.7)"')}
    ${seats}
    ${caps}
    <g class="study-mills">${mills}</g>
    <g class="study-stones">${stones}</g>
  </g>`;
}

/* ───────────── stones on the desk ───────────── */

/**
 * A stone lying on the desk or standing on the board, seen from the chair: its cut squashed by the
 * angle, its own ink, shade on the side away from the candle and a fleck of light on the side toward
 * it; on the board, set in a brass seat.
 */
export function deskStone(color: Color, x: number, y: number, s: number, bezel = true): string {
  const cut = GEM_OF[color];
  const o = away(x, y, 7 * s);
  const tf = `translate(${n2(x)} ${n2(y - 3 * s)}) scale(${n2(s)} ${n2(s * 0.7)})`;
  return `<path d="${ell(x + o.x, y + 2 * s + o.y * 0.4, 14 * s, 6.6 * s)}" fill="${K}" opacity="0.42"/>`
    + (bezel ? `<path d="${ell(x, y - 1.5 * s, 14.6 * s, 9.6 * s)}" fill="${INK.brass}" stroke="${K}" stroke-width="1.3"/>`
      + `<path d="${curve(arcPts(x, y - 1.5 * s, 13 * s, 8.4 * s, -60, 40, 8))}" fill="none" stroke="${INK.gilt}" stroke-width="${n2(1.2 * s)}" opacity="0.8"/>` : '')
    + `<g transform="${tf}">`
    + `<path d="${gemPath(cut, 0, 0, 11)}" fill="${STONE_INK[color]}" data-tint="${color}" stroke="${K}" stroke-width="2.3" stroke-linejoin="round"/>`
    + `<path d="${gemPath(cut, -1.6, 2.2, 8.6)}" fill="${K}" opacity="0.3"/>`
    + `<path d="${gemPath(cut, 1, -1.2, 7.4)}" fill="${STONE_INK[color]}" data-tint="${color}"/>`
    + `<path d="${gemPath(cut, 1.4, -2.6, 4.6)}" fill="${INK.bone}" opacity="0.16"/>`
    + `<path d="${ell(3.8, -4.6, 2.8, 2.2)}" fill="${INK.bone}" opacity="0.85"/>`
    + `</g>`;
}

/** A standing mill on the board: its groove lit in gilt under its stones, each stone in a ring of light. */
export function deskMill(points: readonly Pt[], fresh: boolean): string {
  const p = points[0];
  const q = points[2];
  const d = `M${n2(p.x)} ${n2(p.y)}L${n2(q.x)} ${n2(q.y)}`;
  const rings = points.map((c) => {
    const s = 0.92 + ((c.y - 618) / 244) * 0.46;
    return `<path d="${ell(c.x, c.y - 1.5 * s, 25 * s, 17 * s)}" fill="${INK.gilt}" opacity="0.25"/><path d="${ell(c.x, c.y - 1.5 * s, 20 * s, 13.5 * s)}" fill="${INK.gilt}" opacity="0.4"/>`;
  }).join('');
  return `<g class="study-mill${fresh ? ' fresh' : ''}" stroke-linecap="round">${rings}<path d="${d}" stroke="${INK.gilt}" stroke-width="12" opacity="0.22"/><path d="${d}" stroke="${INK.gilt}" stroke-width="4.6"/><path d="${d}" stroke="${INK.bone}" stroke-width="1.6"/></g>`;
}

/* ───────────── the candle ───────────── */

/** A moth, wings spread, about 18 across. */
function moth(x: number, y: number, deg: number): string {
  const fore = P(1, -2.6, 4, -5.4, 9.4, -6.6, 9, -3.6, 7, -1, 1.2, 0.8);
  const hind = P(1, 0.8, 4.8, 1.2, 6.8, 3.4, 5, 5.6, 2.4, 5, 0.8, 2.8);
  const m = (pts: Pt[]) => pts.map((p) => pt(-p.x, p.y));
  const wings = [fore, m(fore), hind, m(hind)].map((w) => blob(w)).join('');
  const veins = 'M1.4 -1.6L8 -4.6M1.8 -0.2L6.6 -1.6M-1.4 -1.6L-8 -4.6M-1.8 -0.2L-6.6 -1.6M1.4 1.6L5 3.8M-1.4 1.6L-5 3.8';
  const feelers = 'M0.4 -3.8Q1.6 -7 3.6 -8M-0.4 -3.8Q-1.6 -7 -3.6 -8';
  return `<g transform="translate(${x} ${y}) rotate(${deg})">
    <path d="${wings}" fill="${INK.vellum}" stroke="${K}" stroke-width="0.7"/>
    <path d="${veins}" fill="none" stroke="${INK.umber}" stroke-width="0.4"/>
    <path d="${feelers}" fill="none" stroke="${K}" stroke-width="0.5"/>
    <path d="M0 -3.6L0 4.6" stroke="${INK.umber}" stroke-width="2" stroke-linecap="round"/>
    <path d="M6.4 -5.8L8.8 -5.2" stroke="${INK.gilt}" stroke-width="0.8" opacity="0.8"/></g>`;
}

/**
 * The candle, burnt down a third and run over its side, in a brass chamberstick with a ring to carry
 * it by; its wax lit through at the top, the dish lit gilt where the flame is nearest, a moth come to it.
 */
export function deskCandle(r: Rand): string {
  const wax = P(1302, 608, 1338, 606, 1339.4, 702, 1300.6, 703);
  const waxD = roughPoly(wax, r, 0.4);
  // Drips down the side: each starts as a trickle at the rim, swells as it runs and ends in a bead;
  // the longest has reached the dish and spread.
  const drip = (x: number, top: number, len: number, w: number) =>
    `M${n1(x - w * 0.35)} ${n1(top)}C${n1(x - w * 0.5)} ${n1(top + len * 0.35)} ${n1(x - w)} ${n1(top + len * 0.6)} ${n1(x - w)} ${n1(top + len - w)}`
    + `A${n1(w)} ${n1(w)} 0 0 0 ${n1(x + w)} ${n1(top + len - w)}C${n1(x + w)} ${n1(top + len * 0.62)} ${n1(x + w * 0.45)} ${n1(top + len * 0.3)} ${n1(x + w * 0.35)} ${n1(top)}Z`;
  const drips = drip(1305.4, 607, 22, 2.6) + drip(1313, 607.6, 9, 1.8) + drip(1329, 606.4, 38, 3) + drip(1336.6, 607, 58, 2.4);
  // The rim, uneven where the wax has spilled over it.
  const rim = blob(P(1302, 607, 1310, 603.6, 1322, 603, 1334, 603.8, 1338.4, 606.6, 1330, 610.6, 1316, 611, 1304, 609.6));
  const run = `M1300.8 640C1298.6 660 1298.4 684 1299.6 702L1305 702C1304 684 1303.6 662 1304.4 646Z`;
  const pool = blob(P(1290, 704, 1300, 699, 1340, 699, 1356, 703, 1366, 708, 1344, 711, 1300, 711));
  // The chamberstick: its dish, its socket and the ring.
  const dish = `M1258 712C1258 704 1386 704 1386 712C1386 724 1258 724 1258 712Z`;
  const dishTop = ell(1322, 711, 58, 8.6);
  const socket = P(1296, 700, 1344, 700, 1346, 712, 1294, 712);
  const ringOut = `M1384 708C1404 700 1414 718 1398 728C1392 732 1386 728 1384 722`;
  return `<g class="study-candle" data-toy="candle">
    <path d="${ell(1300, 726, 82, 13)}" fill="${K}" opacity="0.4"/>
    ${lines(ringOut, 6.4, K)}${lines(ringOut, 3.4, INK.brass)}${lines('M1392 704C1404 704 1408 714 1402 722', 1, INK.gilt, ' opacity="0.7"')}
    ${shape(dish, INK.brass, 1.8)}
    <path d="${dishTop}" fill="${INK.brass}" stroke="${K}" stroke-width="1"/>
    <path d="${ell(1322, 712.6, 48, 6.2)}" fill="${INK.umber}" opacity="0.35"/>
    ${lines(curve(arcPts(1322, 711, 56, 8, 200, 340, 14)), 1.6, INK.gilt, ' opacity="0.9"')}
    ${lines(curve(arcPts(1322, 716, 60, 9.6, 20, 160, 14)), 1.2, INK.umber, ' opacity="0.7"')}
    ${shape(pool, INK.bone, 0.9)}
    ${shape(poly(socket, true), INK.brass, 1.3)}
    ${lines(shadeIn(socket, 70, 1.6, r, (x) => x < 1308), 0.5, K, ' opacity="0.6"')}
    ${lines('M1298 701.4H1342', 1.1, INK.gilt, ' opacity="0.85"')}
    ${shape(waxD, INK.bone, 1.6)}
    ${lines(shadeIn(wax, 90, 1.7, r, (x) => x < 1309 || x > 1334), 0.5, INK.vellum)}
    <path d="M1302.6 610h34.8v16c-12 3 -23 3 -34.8 0Z" fill="${INK.gilt}" opacity="0.22"/>
    ${shape(rim, INK.bone, 1)}<path d="${ell(1320, 607, 13, 2.6)}" fill="${INK.gilt}" opacity="0.7"/>
    ${shape(drips + run, INK.bone, 0.9)}
    <path d="M1304.2 606h2.4v4.4h-2.4ZM1327.6 605.6h2.8v4.6h-2.8ZM1335.4 606h2.4v4.6h-2.4Z" fill="${INK.bone}"/>
    ${lines('M1338 618C1339 630 1338.6 648 1338.4 660M1331.6 616C1332.4 626 1332 634 1331.8 640', 0.6, INK.vellum)}
    ${lines('M1322 616L1323.4 698', 2, INK.bone, ' opacity="0.8"')}
    ${lines('M1320 607Q1319 600 1321 593', 2, K)}
    <g class="candle-moth">${moth(1392, 566, -24)}</g>
    <rect x="1290" y="536" width="60" height="70" fill="transparent"/>
  </g>`;
}

/* ───────────── coins, the bag, papers ───────────── */

/** A coin lying flat: its edge, its face, struck with the board's three squares. */
function coin(x: number, y: number, rx: number, struck: boolean, r: Rand): string {
  const ry = rx * 0.36;
  let face = '';
  if (struck) {
    for (const k of [0.62, 0.42, 0.22]) face += poly(P(x - rx * k, y - ry * k, x + rx * k, y - ry * k, x + rx * k, y + ry * k, x - rx * k, y + ry * k), true);
    face += `M${n2(x)} ${n2(y - ry * 0.62)}V${n2(y - ry * 0.22)}M${n2(x)} ${n2(y + ry * 0.22)}V${n2(y + ry * 0.62)}M${n2(x - rx * 0.62)} ${n2(y)}H${n2(x - rx * 0.22)}M${n2(x + rx * 0.22)} ${n2(y)}H${n2(x + rx * 0.62)}`;
  }
  void r;
  return `<path d="${ell(x, y + 3.4, rx, ry)}" fill="${INK.umber}" stroke="${K}" stroke-width="1.3"/>`
    + `<path d="M${n2(x + rx * 0.5)} ${n2(y + ry * 0.86 + 3.4)}A${n2(rx)} ${n2(ry)} 0 0 0 ${n2(x + rx)} ${n2(y + 3.4)}V${n2(y)}" fill="none" stroke="${INK.brass}" stroke-width="1.6" opacity="0.8"/>`
    + `<path d="${ell(x, y, rx, ry)}" fill="${INK.brass}" stroke="${K}" stroke-width="1.3"/>`
    + `<path d="${ell(x, y, rx * 0.84, ry * 0.8)}" fill="none" stroke="${INK.umber}" stroke-width="0.7" opacity="0.7"/>`
    + (face ? lines(face, 0.6, INK.umber, ' opacity="0.85"') : '')
    + lines(curve(arcPts(x, y, rx * 0.9, ry * 0.86, 250, 340, 8)), 1.6, INK.gilt, ' opacity="0.9"');
}

/** A stack of coins from the bag, and two lying loose. */
export function deskCoins(r: Rand): string {
  let stack = '';
  for (let i = 0; i < 6; i++) stack += coin(1234 + jit(r) * 2.4, 836 - i * 7, 24, i === 5, r);
  return `<g class="study-coins">
    <path d="${ell(1220, 844, 36, 10)}" fill="${K}" opacity="0.42"/>
    <path d="${ell(1180, 873, 22, 7)}" fill="${K}" opacity="0.4"/><path d="${ell(1278, 880, 21, 7)}" fill="${K}" opacity="0.4"/>
    ${coin(1190, 866, 21, true, r)}${coin(1288, 874, 20, false, r)}
    ${stack}
  </g>`;
}

/**
 * The bag of stones, slumped on its side on the letter: oxblood velvet with a square of lapis let in
 * where it wore through, its neck gathered by a cord, its mouth fallen open and three stones spilt.
 */
export function deskPouch(r: Rand): string {
  const cx = 1440;
  const cy = 808;
  const q = (...xy: number[]) => P(...xy.map((v, i) => v + (i % 2 ? cy : cx)));
  const bodyPts = q(-34, 14, -12, -14, 22, -24, 50, -14, 64, 10, 60, 38, 38, 54, 4, 58, -22, 52, -34, 40);
  const body = blob(bodyPts);
  // The neck, gathered, and the frill of the mouth beyond it with the dark inside showing.
  const neck = blob(q(-30, 18, -40, 22, -50, 32, -48, 46, -38, 50, -28, 44));
  const frill = q(-48, 26, -56, 24, -62, 30, -68, 32, -70, 40, -72, 48, -66, 54, -62, 60, -54, 58, -46, 56, -42, 48);
  const mouth = blob(q(-60, 34, -66, 40, -64, 50, -56, 54, -50, 46, -52, 38));
  // A square of lapis let in where the velvet wore through, stitched round in bone.
  const patch = turn(q(14, -8, 38, -10, 40, 12, 16, 14), cx + 27, cy + 2, -10);
  let stitches = '';
  for (let k = 0; k < 4; k++) {
    const a = patch[k];
    const b = patch[(k + 1) % 4];
    for (let i = 1; i < 6; i++) {
      const t = i / 6;
      const p = pt(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t);
      stitches += `M${n1(p.x - 1.2)} ${n1(p.y - 1.6)}l2.4 3.2`;
    }
  }
  // Folds running from the gathered neck out across the body.
  const folds = `M${cx - 30} ${cy + 22}C${cx - 10} ${cy + 6} ${cx + 18} ${cy - 2} ${cx + 44} ${cy - 4}`
    + `M${cx - 28} ${cy + 32}C${cx - 4} ${cy + 26} ${cx + 26} ${cy + 26} ${cx + 52} ${cy + 22}`
    + `M${cx - 28} ${cy + 42}C${cx - 6} ${cy + 46} ${cx + 18} ${cy + 50} ${cx + 36} ${cy + 50}`;
  // The velvet's nap catching the light along the top, toward the candle.
  const nap = `M${cx - 22} ${cy + 2}C${cx - 10} ${cy - 10} ${cx + 6} ${cy - 18} ${cx + 22} ${cy - 20}M${cx + 30} ${cy - 20}C${cx + 38} ${cy - 18} ${cx + 44} ${cy - 15} ${cx + 48} ${cy - 12}`;
  // The cord: twice round the neck, its ends trailing over the letter, knotted.
  const cord = `M${cx - 35} ${cy + 16}C${cx - 42} ${cy + 26} ${cx - 44} ${cy + 40} ${cx - 40} ${cy + 50}M${cx - 39} ${cy + 18}C${cx - 46} ${cy + 28} ${cx - 48} ${cy + 40} ${cx - 44} ${cy + 50}`;
  const ends = `M${cx - 40} ${cy + 50}C${cx - 36} ${cy + 62} ${cx - 20} ${cy + 66} ${cx - 6} ${cy + 74}M${cx - 42} ${cy + 50}C${cx - 48} ${cy + 64} ${cx - 44} ${cy + 76} ${cx - 30} ${cy + 86}`;
  return `<g class="study-pouch">
    ${printed(body + neck, pt(cx, cy + 20), 12, 0.45)}
    ${shape(body, INK.oxblood, 2)}
    ${lines(shadeIn(bodyPts, 64, 2.6, r, (x, y) => y > cy + 18 + (x - cx) * 0.1), 0.6, K, ' opacity="0.55"')}
    ${lines(folds, 1.1, K, ' opacity="0.5"')}
    ${lines(nap, 1.6, INK.vellum, ' opacity="0.35"')}
    ${shape(poly(patch, true), INK.lapis, 1)}${lines(stitches, 0.6, INK.bone, ' opacity="0.85"')}
    ${shape(neck, INK.oxblood, 1.6)}
    ${lines(`M${cx - 32} ${cy + 22}L${cx - 46} ${cy + 30}M${cx - 32} ${cy + 32}L${cx - 48} ${cy + 38}M${cx - 32} ${cy + 42}L${cx - 44} ${cy + 46}`, 0.8, K, ' opacity="0.6"')}
    ${shape(blob(frill), INK.oxblood, 1.4)}
    <path d="${mouth}" fill="${K}"/>
    ${deskStoneFlat('red', cx - 58, cy + 46, 0.5)}
    ${lines(`M${cx - 66} ${cy + 33}C${cx - 70} ${cy + 40} ${cx - 70} ${cy + 48} ${cx - 66} ${cy + 54}`, 1, INK.vellum, ' opacity="0.4"')}
    ${lines(cord + ends, 4.4, K)}${lines(cord + ends, 2.2, INK.vellum)}
    <circle cx="${cx - 6}" cy="${cy + 74}" r="2.6" fill="${INK.vellum}" stroke="${K}" stroke-width="1"/><circle cx="${cx - 30}" cy="${cy + 86}" r="2.6" fill="${INK.vellum}" stroke="${K}" stroke-width="1"/>
    ${deskStone('blue', cx - 70, cy + 64, 0.9, false)}
    ${deskStone('green', cx - 98, cy + 72, 0.85, false)}
    ${deskStone('red', cx - 46, cy + 80, 0.9, false)}
  </g>`;
}

/** A stone peeping out of the bag's mouth: only its top showing. */
function deskStoneFlat(color: Color, x: number, y: number, s: number): string {
  return `<g transform="translate(${n2(x)} ${n2(y)}) scale(${n2(s)} ${n2(s * 0.7)})"><path d="${gemPath(GEM_OF[color], 0, 0, 11)}" fill="${STONE_INK[color]}" data-tint="${color}" stroke="${K}" stroke-width="3"/><path d="${ell(3.8, -4.6, 2.8, 2.2)}" fill="${INK.bone}" opacity="0.8"/></g>`;
}

/** Papers: a letter under the bag, folded in three, its seal broken; a loose sheet at the far left. */
export function deskPapers(r: Rand): string {
  const letter = P(1326, 772, 1540, 748, 1558, 902, 1344, 912);
  const at = sheet(letter[0], letter[1], letter[2], letter[3]);
  const d = roughPoly(letter, r, 0.6);
  let words = '';
  for (let k = 0; k < 6; k++) words += hand(at, 0.1, k === 5 ? 0.5 : 0.86, 0.14 + k * 0.11, r, 1.3);
  const folds = seg(at, 0, 0.33, 1, 0.33) + seg(at, 0, 0.66, 1, 0.66);
  const seal = at(0.16, 0.35);
  const sealD = blob(P(seal.x - 9, seal.y - 2, seal.x - 4, seal.y - 7, seal.x + 3, seal.y - 6, seal.x + 1, seal.y + 1, seal.x - 5, seal.y + 5));
  const sealD2 = blob(P(seal.x + 3, seal.y - 4, seal.x + 9, seal.y - 5, seal.x + 11, seal.y + 1, seal.x + 6, seal.y + 6, seal.x + 2, seal.y + 3));
  const sheet2 = P(-20, 760, 120, 770, 110, 900, -30, 905);
  const at2 = sheet(sheet2[0], sheet2[1], sheet2[2], sheet2[3]);
  let words2 = '';
  for (let k = 0; k < 4; k++) words2 += hand(at2, 0.2, 0.9, 0.14 + k * 0.13, r, 1.2);
  return `<g class="study-papers">
    ${printed(d, pt(1440, 830), 8, 0.4)}
    ${shape(d, INK.bone, 1.4)}
    ${lines(shadeIn(letter, 70, 2.4, r, (x, y) => y > 872 - (x - 1344) * 0.05), 0.5, INK.vellum)}
    ${lines(folds, 0.9, INK.vellum)}
    ${lines(words, 0.7, INK.umber, ' opacity="0.7"')}
    ${shape(sealD, INK.oxblood, 0.9)}${shape(sealD2, INK.oxblood, 0.9)}
    ${lines(`M${n2(seal.x - 4)} ${n2(seal.y - 2)}l3 2`, 0.8, INK.gilt, ' opacity="0.7"')}
    ${printed(roughPoly(sheet2, r, 0.6), pt(40, 830), 8, 0.4)}
    ${shape(roughPoly(sheet2, r, 0.6), INK.bone, 1.4)}
    ${lines(words2, 0.7, INK.umber, ' opacity="0.6"')}
  </g>`;
}

