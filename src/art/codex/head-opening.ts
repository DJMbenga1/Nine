import { type CodexArt, CX, INK, PIGMENT, letter } from './frame';
import type { Pt, Rand } from '../rough';
import { EVEN, fill, inPoly, lines, n2, pen, poly, pt, solid, spline, wash } from '../ink';

/**
 * I. The Opening: the three wheels. The board's three squares set out as a construction, the way a
 * geometer would set them out: a circle struck about the centre, its diagonals, the corners of the
 * inner squares stepped off at a third and two thirds, the squares ruled and joined at the middles of
 * their sides. Each square is lettered at its corners as Llull lettered his wheels, the same letter on
 * the same diagonal. Small figures in the margin name the three wheels: a globe for the world, a
 * crystal for matter, and a flame for spirit, struck with the compass like everything else. A fly has
 * landed on the drawing.
 */

const P = CX.print;
const L = INK.lapis;
const K = pt(280, 60);
/** The construction circle, through the outer corners. */
const RC = 57;
/** Half the outer square. */
const S = RC / Math.SQRT2;

const rad = (deg: number) => (deg * Math.PI) / 180;
const polar = (c: Pt, r: number, deg: number) => pt(c.x + Math.cos(rad(deg)) * r, c.y + Math.sin(rad(deg)) * r);
const seg = (a: Pt, b: Pt) => `M${n2(a.x)} ${n2(a.y)}L${n2(b.x)} ${n2(b.y)}`;

/** A compass arc, degrees clockwise from east, as the pen swung it. */
function arc(c: Pt, r: number, a0: number, a1: number): string {
  const p0 = polar(c, r, a0);
  const p1 = polar(c, r, a1);
  return `M${n2(p0.x)} ${n2(p0.y)}A${n2(r)} ${n2(r)} 0 ${Math.abs(a1 - a0) > 180 ? 1 : 0} ${a1 > a0 ? 1 : 0} ${n2(p1.x)} ${n2(p1.y)}`;
}

/** Where the compass stood: a pricked hole and the little ring the point wore round it. */
const prick = (c: Pt, color: string = L) =>
  `<circle cx="${n2(c.x)}" cy="${n2(c.y)}" r="1.15" fill="none" stroke="${color}" stroke-width="0.35"/><circle cx="${n2(c.x)}" cy="${n2(c.y)}" r="0.38" fill="${color}"/>`;

/** A ruled line in print, a hair heavier in its middle where the burin bit. */
const rule = (a: Pt, b: Pt, w: number, r: Rand) => pen([a, b], w, { profile: EVEN, min: 0.72, pressure: 0.05, r, steps: 6 });

/** A prime, or two, cut beside a letter. */
function primes(n: number, x: number, y: number, size: number): string {
  let d = '';
  for (let i = 0; i < n; i++) {
    const px = x + i * size * 0.2;
    d += `M${n2(px + size * 0.12)} ${n2(y - size * 0.78)}L${n2(px)} ${n2(y - size * 0.5)}`;
  }
  return lines(d, size * 0.075, L);
}

/** A point's letter, set beside the point at an angle and distance, primed as needed. */
function named(name: string, at: Pt, deg: number, dist: number, size: number, prime = 0): string {
  const p = polar(at, dist, deg);
  const x = p.x - (prime ? size * 0.12 : 0);
  const y = p.y + size * 0.34;
  return letter(name, x, y, size, L) + (prime ? primes(prime, x + size * 0.32, y, size) : '');
}

/* ───────────── the three marginal figures ───────────── */

/** The world: a globe on its tilted axis, the equator and the tropics and two meridians, the far halves dotted. */
function globe(c: Pt, R: number, r: Rand): string {
  const tilt = rad(23.44);
  const lean = rad(17);
  const ex = pt(Math.cos(tilt), Math.sin(tilt));
  const up = pt(Math.sin(tilt), -Math.cos(tilt));
  const at = (lat: number, lon: number) => {
    const la = rad(lat);
    const lo = rad(lon);
    const p1 = R * Math.cos(la) * Math.cos(lo);
    const p2 = R * (Math.sin(la) * Math.cos(lean) - Math.cos(la) * Math.sin(lo) * Math.sin(lean));
    const depth = Math.sin(la) * Math.sin(lean) + Math.cos(la) * Math.sin(lo) * Math.cos(lean);
    return { p: pt(c.x + p1 * ex.x + p2 * up.x, c.y + p1 * ex.y + p2 * up.y), front: depth > -0.001 };
  };
  let near = '';
  let far = '';
  const trace = (pts: { p: Pt; front: boolean }[]) => {
    let run: Pt[] = [];
    let front = pts[0].front;
    const flush = () => {
      if (run.length > 1) {
        const d = poly(run);
        if (front) near += d;
        else far += d;
      }
    };
    for (const q of pts) {
      if (q.front !== front) {
        run.push(q.p);
        flush();
        run = [q.p];
        front = q.front;
      } else run.push(q.p);
    }
    flush();
  };
  for (const lat of [0, 23.44, -23.44]) trace(Array.from({ length: 37 }, (_, i) => at(lat, i * 10)));
  for (const lon of [-62, 18, 98]) trace(Array.from({ length: 21 }, (_, i) => at(-90 + i * 9, lon)));
  let out = '';
  out += lines(far, 0.32, P, ' stroke-dasharray="0.4 1.25"');
  out += lines(near, 0.42, P);
  // The axis, run out past both poles, and the pole that faces us pricked.
  const n = pt(c.x + up.x * (R + 4.5), c.y + up.y * (R + 4.5));
  const s = pt(c.x - up.x * (R + 4), c.y - up.y * (R + 4));
  out += solid(rule(s, n, 0.7, r), P);
  out += `<circle cx="${n2(c.x)}" cy="${n2(c.y)}" r="${R}" fill="none" stroke="${P}" stroke-width="0.95"/>`;
  out += solid(pen(Array.from({ length: 13 }, (_, i) => polar(c, R + 0.25, -5 + i * 12)), 1.0, { profile: (t) => Math.sin(Math.PI * t), min: 0.02, pressure: 0.05, r, steps: 2 }), P);
  return out;
}

/** Matter: a quartz crystal, terminated at both ends, its far edges seen through it and dotted. */
function crystal(c: Pt, scale: number): string {
  type V = [number, number, number];
  const a = 6.2;
  const ring = (y: number): V[] => Array.from({ length: 6 }, (_, k) => [a * Math.cos(rad(60 * k + 12)), y, a * Math.sin(rad(60 * k + 12))] as V);
  const top: V = [0.4, 17.5, 0];
  const bot: V = [-0.3, -12.5, 0.2];
  const upper = ring(8.5);
  const lower = ring(-5.5);
  const pitch = rad(14);
  const view = ([x, y, z]: V): V => [x, y * Math.cos(pitch) - z * Math.sin(pitch), y * Math.sin(pitch) + z * Math.cos(pitch)];
  const scr = (v: V) => {
    const [x, y] = view(v);
    return pt(c.x + x * scale, c.y - y * scale);
  };
  // Faces as vertex lists, wound so their normals point outward.
  const faces: V[][] = [];
  for (let k = 0; k < 6; k++) {
    const j = (k + 1) % 6;
    faces.push([upper[k], upper[j], top]);
    faces.push([lower[k], lower[j], upper[j], upper[k]]);
    faces.push([lower[j], lower[k], bot]);
  }
  const normalZ = (f: V[]) => {
    const [p, q, s] = f.map(view);
    const u = [q[0] - p[0], q[1] - p[1], q[2] - p[2]];
    const w = [s[0] - p[0], s[1] - p[1], s[2] - p[2]];
    return u[0] * w[1] - u[1] * w[0];
  };
  const seen = faces.map((f) => normalZ(f) < 0);
  const edges = new Map<string, { a: V; b: V; faces: number[] }>();
  faces.forEach((f, i) => f.forEach((v, k) => {
    const w = f[(k + 1) % f.length];
    const key = [v, w].map((q) => q.join(',')).sort().join('|');
    const e = edges.get(key) ?? { a: v, b: w, faces: [] };
    e.faces.push(i);
    edges.set(key, e);
  }));
  let edge = '';
  let inner = '';
  let hidden = '';
  for (const e of edges.values()) {
    const vis = e.faces.map((i) => seen[i]);
    const d = seg(scr(e.a), scr(e.b));
    if (vis[0] && vis[1]) inner += d;
    else if (vis[0] || vis[1]) edge += d;
    else hidden += d;
  }
  return lines(hidden, 0.34, P, ' stroke-dasharray="0.45 1.2"') + lines(inner, 0.5, P) + lines(edge, 1.05, P);
}

/**
 * A pointed flame: two arcs of radius `rho`, each centred across the flame from the side it draws,
 * crossing at the point, on a half circle of radius `w` whose middle is at `y0`.
 */
function ogive(x: number, y0: number, w: number, rho: number, n = 10): { pts: Pt[]; left: Pt; right: Pt; apex: Pt; aL: number; aR: number } {
  const off = rho - w;
  const h = Math.sqrt(rho * rho - off * off);
  const left = pt(x - off, y0);
  const right = pt(x + off, y0);
  const apex = pt(x, y0 - h);
  // The side drawn from the right-hand centre runs from the point (up and to its left) round to the
  // flame's left edge at 180 degrees; the other mirrors it.
  const aL = 360 + (Math.atan2(apex.y - y0, apex.x - right.x) * 180) / Math.PI;
  const aR = (Math.atan2(apex.y - y0, apex.x - left.x) * 180) / Math.PI;
  const pts: Pt[] = [];
  for (let i = 0; i <= n; i++) pts.push(polar(right, rho, aL + ((180 - aL) * i) / n));
  for (let i = 1; i < 12; i++) pts.push(polar(pt(x, y0), w, 180 - (180 * i) / 12));
  for (let i = 0; i <= n; i++) pts.push(polar(left, rho, (aR * i) / n));
  return { pts, left, right, apex, aL, aR };
}

/**
 * Spirit: a flame struck with the compass from two centres, its core struck again inside it, on a
 * candle drawn in half-section, the near half cut away and hatched so that the wick shows through.
 */
function flame(base: Pt, r: Rand): { ink: string; body: string } {
  const cw = 5.6;
  const ch = 25;
  const top = base.y - ch;
  const wick = pt(base.x, top - 2.6);
  const y0 = wick.y - 5.4;
  const rho = 34;
  const outer = ogive(base.x, y0, 5.4, rho, 12);
  const core = ogive(base.x, y0 + 1.6, 2.3, 15, 8);
  let ink = '';
  // The construction: both centres pricked on their line, and each arc swung on past the point.
  ink += lines(seg(pt(outer.left.x - 4, y0), pt(outer.right.x + 4, y0)) + arc(outer.right, rho, outer.aL - 4, outer.aL + 7) + arc(outer.left, rho, outer.aR - 7, outer.aR + 4) + arc(outer.right, rho, 170, 186) + arc(outer.left, rho, -6, 10), 0.32, L);
  ink += prick(outer.left) + prick(outer.right);
  ink += solid(pen([...outer.pts], 1.0, { profile: EVEN, min: 0.55, pressure: 0.1, r, steps: 1 }), P);
  ink += lines(poly(core.pts), 0.42, P);
  // The candle: the far half in elevation, the near half in section, hatched where the knife went.
  const cut = [pt(base.x, top + 0.9), pt(base.x + cw, top + 0.4), pt(base.x + cw, base.y), pt(base.x, base.y)];
  ink += lines(fill(inPoly(cut), [base.x - 1, top - 1, cw + 2, ch + 2], 45, 1.25, { r, jag: 0.05 }), 0.36, P);
  ink += solid(rule(pt(base.x - cw, top + 0.6), pt(base.x - cw, base.y + 0.5), 1.0, r) + rule(pt(base.x + cw, top + 0.2), pt(base.x + cw, base.y + 0.5), 1.0, r) + rule(pt(base.x - cw - 0.5, base.y), pt(base.x + cw + 0.5, base.y), 1.0, r), P);
  ink += lines(poly([pt(base.x - cw, top + 0.6), pt(base.x - cw * 0.5, top + 1.8), pt(base.x, top + 1.9)]) + seg(pt(base.x, top + 1.9), pt(base.x + cw, top + 0.2)), 0.6, P);
  // The wick, standing in the cut, and the thin line of it down through the wax.
  ink += lines(seg(pt(base.x, top + 1.9), pt(base.x, base.y - 1)), 0.55, P);
  ink += solid(pen([pt(base.x, top + 2), pt(base.x + 0.3, top - 0.8), wick], 0.95, { profile: EVEN, min: 0.5, r }), P);
  return { ink, body: poly(outer.pts, true) };
}

/* ───────────── the fly ───────────── */

/**
 * A house fly, engraved from life at the size of life, and its shadow on the page. Drawn in its own
 * frame (head up the page, a unit about a fifth of its length) and set down turned and scaled.
 */
function fly(at: Pt, deg: number, k: number, r: Rand): string {
  const e = (cx: number, cy: number, rx: number, ry: number, more = '') => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}"${more}/>`;
  const wingL: Pt[] = [pt(-0.5, -1.7), pt(-1.7, -1.2), pt(-2.9, 1.0), pt(-3.5, 3.6), pt(-3.0, 5.7), pt(-2.0, 5.6), pt(-1.1, 3.2), pt(-0.6, 0.2)];
  const wingR = wingL.map((p) => pt(-p.x, p.y));
  const wingD = (w: Pt[]) => poly(spline([...w, w[0]], 3), true);
  // The shadow: thrown down and to the right on the page, by a light at the upper left, so in the
  // fly's own frame it lies turned back by the fly's turn.
  const back = rad(-deg);
  const ox = (2.1 * Math.cos(back) - 2.5 * Math.sin(back)) / k;
  const oy = (2.1 * Math.sin(back) + 2.5 * Math.cos(back)) / k;
  const inBody = (x: number, y: number) => ((x - ox) / 1.75) ** 2 + ((y - oy - 0.2) / 4.9) ** 2 <= 1;
  const inWings = [wingL, wingR].map((w) => inPoly(spline([...w, w[0]], 3).map((p) => pt(p.x + ox, p.y + oy))));
  const hatch = 128 - deg;
  let out = '';
  out += lines(fill(inBody, [-6, -8, 12, 16], hatch, 0.42, { r, jag: 0.08 }), 0.2, P);
  out += lines(fill((x, y) => inWings.some((f) => f(x, y)) && !inBody(x, y), [-7, -6, 14, 16], hatch, 0.85, { r, jag: 0.08 }), 0.15, P);
  // Six legs, jointed: thigh, shin and a foot that grips the paper.
  const legs: number[][] = [
    [-1.0, -2.3, -2.3, -3.4, -2.7, -5.1, -3.2, -5.8], [1.0, -2.3, 2.4, -3.3, 2.6, -5.0, 3.1, -5.7],
    [-1.3, -1.3, -3.1, -1.9, -4.4, -0.3, -5.0, 0.1], [1.3, -1.3, 3.2, -1.8, 4.3, -0.1, 4.9, 0.4],
    [-1.0, -0.5, -2.5, 0.7, -3.3, 3.1, -3.7, 3.8], [1.0, -0.5, 2.6, 0.8, 3.2, 3.2, 3.6, 3.9],
  ];
  let thighs = '';
  let feet = '';
  for (const [a, b, c, d, f, g, h, i] of legs) {
    thighs += `M${a} ${b}L${c} ${d}L${f} ${g}`;
    feet += `M${f} ${g}L${h} ${i}`;
  }
  out += lines(thighs, 0.3, P) + lines(feet, 0.2, P);
  // The body: head, thorax and abdomen, in ink, and what the light finds on them.
  out += `<g fill="${P}">${e(0, 2.0, 1.72, 2.45)}${e(0, -1.45, 1.62, 1.72)}${e(0, -3.9, 1.6, 1.0)}</g>`;
  out += lines('M-0.5 -2.75L-0.42 -0.4M0.5 -2.75L0.42 -0.4M0 0.15L0 3.6', 0.12, INK.bone, ' opacity="0.55"');
  out += lines('M-0.9 -2.6Q-1.35 -1.6 -1.05 -0.55M-1.15 0.6Q-1.55 1.9 -1.0 3.5', 0.17, INK.bone, ' opacity="0.85"');
  out += lines('M-1.3 1.2Q0 1.6 1.3 1.2M-1.45 2.3Q0 2.75 1.45 2.3M-1.1 3.35Q0 3.75 1.1 3.35', 0.1, INK.bone, ' opacity="0.45"');
  out += `<g fill="none" stroke="${INK.bone}" stroke-width="0.11" opacity="0.6">${e(-0.82, -3.95, 0.72, 0.86)}${e(0.82, -3.95, 0.72, 0.86)}</g>`;
  out += `<circle cx="-1.0" cy="-4.2" r="0.2" fill="${INK.bone}"/><circle cx="0.75" cy="-4.25" r="0.13" fill="${INK.bone}" opacity="0.7"/>`;
  out += lines('M-1.25 -2.55l-0.5 -0.5M1.25 -2.55l0.5 -0.5M-1.6 -1.3l-0.6 -0.05M1.6 -1.3l0.6 -0.05M-1.2 0l-0.5 0.3M1.2 0l0.5 0.3M-1.55 1.4l-0.45 0.2M1.55 1.4l0.45 0.2', 0.11, P);
  // The wings, laid back in a V over the abdomen, clear enough that the drawing shows through, and veined.
  out += `<path d="${wingD(wingL)}${wingD(wingR)}" fill="${INK.bone}" fill-opacity="0.5" stroke="${P}" stroke-width="0.17"/>`;
  let veins = '';
  for (const sg of [-1, 1]) {
    veins += `M${sg * 0.7} -1.5Q${sg * 2.2} 0.5 ${sg * 3.05} 4.6`;
    veins += `M${sg * 0.8} -1.2Q${sg * 1.5} 1.6 ${sg * 2.1} 5.4`;
    veins += `M${sg * 0.75} -0.6Q${sg * 1.0} 1.6 ${sg * 1.25} 3.6`;
    veins += `M${sg * 1.75} 0.5L${sg * 2.55} 1.2M${sg * 1.75} 2.9L${sg * 2.75} 3.3`;
  }
  out += lines(veins, 0.1, P);
  return `<g transform="translate(${n2(at.x)} ${n2(at.y)}) rotate(${deg}) scale(${k})">${out}</g>`;
}

/* ───────────── the plate ───────────── */

export const art: CodexArt | null = {
  kind: 'head',
  manner: 'philosophy',
  label: 'The three wheels, set out with rule and compass, and a fly',
  draw: (r) => {
    let out = '';
    const half = [S, (S * 2) / 3, S / 3];
    const corner = (k: number, i: number) => polar(K, RC * (1 - k / 3), 225 + i * 90);
    const mid = (k: number, i: number) => polar(K, half[k], 270 + i * 90);

    // ── The construction, in blue: the circle round the whole, its centre pricked, the diagonals and
    // the axes run out past it, and the corners of the inner squares stepped off along the diagonals.
    let con = '';
    con += `M${n2(K.x + RC)} ${K.y}A${RC} ${RC} 0 1 1 ${n2(K.x - RC)} ${K.y}A${RC} ${RC} 0 1 1 ${n2(K.x + RC)} ${K.y}`;
    con += seg(polar(K, RC + 8, 225), polar(K, RC + 6, 45)) + seg(polar(K, RC + 5, 135), polar(K, RC + 7.5, 315));
    con += seg(pt(K.x - RC - 11, K.y), pt(K.x + RC + 9, K.y)) + seg(pt(K.x, K.y - RC - 3.5), pt(K.x, K.y + RC + 3));
    let ticks = '';
    for (let i = 0; i < 4; i++) {
      const a = 225 + i * 90;
      ticks += arc(K, (RC * 2) / 3, a - 7, a + 6) + arc(K, RC / 3, a - 11, a + 10);
    }
    out += lines(con, 0.42, L);
    out += lines(ticks, 0.36, L);
    out += prick(K);

    // ── The squares, ruled in print, and the lines that join them at the middles of their sides.
    let ink = '';
    const weight = [1.45, 1.3, 1.15];
    for (let k = 0; k < 3; k++) {
      for (let i = 0; i < 4; i++) {
        const a = corner(k, i);
        const b = corner(k, (i + 1) % 4);
        const dx = (b.x - a.x) / Math.hypot(b.x - a.x, b.y - a.y);
        const dy = (b.y - a.y) / Math.hypot(b.x - a.x, b.y - a.y);
        const o = weight[k] * 0.45;
        ink += rule(pt(a.x - dx * o, a.y - dy * o), pt(b.x + dx * o, b.y + dy * o), weight[k], r);
      }
    }
    for (let i = 0; i < 4; i++) ink += rule(mid(0, i), mid(2, i), 1.2, r);
    out += solid(ink, P);
    let pts = '';
    for (let k = 0; k < 3; k++) for (let i = 0; i < 4; i++) {
      const c = corner(k, i);
      const m = mid(k, i);
      pts += `M${n2(c.x)} ${n2(c.y)}h0.01M${n2(m.x)} ${n2(m.y)}h0.01`;
    }
    out += `<path d="${pts}" stroke="${P}" stroke-width="3.1" stroke-linecap="round" fill="none"/>`;

    // ── The letters: B C D E round the outer wheel, primed once for the middle and twice for the inner.
    const names = ['B', 'C', 'D', 'E'];
    for (let i = 0; i < 4; i++) {
      const a = 225 + i * 90;
      out += named(names[i], corner(0, i), a, 8, 10.5);
      out += named(names[i], corner(1, i), a - 50, 7.2, 8.8, 1);
      out += named(names[i], corner(2, i), a + 50, 6.8, 7.8, 2);
    }
    out += named('K', K, 67.5, 6.8, 8.4);

    // ── The margin: the world, matter and spirit, each with its line to its own square.
    const lead = (a: Pt, b: Pt) => lines(seg(a, b), 0.38, L) + `<circle cx="${n2(b.x)}" cy="${n2(b.y)}" r="1.3" fill="none" stroke="${L}" stroke-width="0.45"/>`;
    const G = pt(150, 44);
    const GR = 19.5;
    out += globe(G, GR, r);
    out += lead(pt(G.x + GR + 7, G.y - 7), pt(K.x - S, K.y - S * 0.62));
    const C = pt(404, 36);
    out += crystal(C, 1.5);
    out += lead(pt(C.x - 14, C.y + 1), corner(1, 1));
    const F = pt(488, 113);
    const fl = flame(F, r);
    out += wash(fl.body, PIGMENT.ochre, 0.42, r, 0.5);
    out += fl.ink;
    out += lead(pt(F.x - 16, F.y - 36), corner(2, 2));

    // The plate's number, and a scale, in no unit that is given.
    out += letter('Fig. 1.', 34, 98, 11, L, 'start');
    let bar = '';
    let filled = '';
    for (let i = 0; i < 3; i++) {
      const x = 36 + i * 18;
      if (i % 2 === 0) filled += `M${x} 104.2h18v2.2h-18Z`;
      bar += `M${x} 102.8v5`;
      out += letter(String(i), x, 114.6, 7.4, L);
    }
    out += letter('3', 90, 114.6, 7.4, L);
    out += solid(filled, P) + lines(`M36 104.2H90M36 106.4H90M90 102.8v5${bar}`, 0.5, P);

    // ── The fly, which has landed on the end of the axis.
    out += fly(pt(K.x - RC - 10.5, K.y + 0.4), -62, 1.6, r);
    return out;
  },
};
