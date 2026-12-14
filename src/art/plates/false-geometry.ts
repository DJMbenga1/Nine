import { INK } from '../palette';
import { jit, rand, type Pt, type Rand } from '../rough';
import { EVEN, TAPER, between, circlePts, curve, inPoly, lines, n2, pen, poly, pt, smooth, solid, toneLines } from '../ink';
import { castShadow, posed, sub } from '../motifs';
import { IMG, IMG_B, type PlateDef } from './frame';

/**
 * The False Geometry. A plate of figures from an old Euclid, every one of them cut with care: the
 * first proposition worked twice, an impossible tribar beside the rule that drew it, a circle struck
 * with the compass. Every figure is Fig. I. The two workings of the first proposition are the same
 * figure, letter for letter, and one finds its angle sixty degrees and the other sixty-one. The rule is
 * bent. The compass did not come back to where it started. Somebody has gone over the page in red.
 * And the figures cast shadows on the page, which drawings should not, and no shadow agrees with its
 * figure: the circle's is square, the bent rule's is straight, the twin triangles are lit from two
 * different sides, and the tribar's shadow is the shadow of three bars that do not meet. In the corner
 * the geometer scratches their head with the compass.
 */

const LAC = INK.lacquer;
const PAPER = INK.bone;
const ITALIC = 'font-family="IM Fell English, serif" font-style="italic"';
/** Light from the upper left, and low: every honest shadow on the page is thrown this far. */
const THROW = pt(7.2, 3.8);

const label = (s: string, x: number, y: number, size: number, anchor: 'start' | 'middle' | 'end' = 'middle', color: string = LAC, more = '') =>
  `<text x="${n2(x)}" y="${n2(y)}" text-anchor="${anchor}" ${ITALIC} font-size="${size}" fill="${color}"${more}>${s}</text>`;

const seg = (a: Pt, b: Pt) => `M${n2(a.x)} ${n2(a.y)}L${n2(b.x)} ${n2(b.y)}`;
const bbox = (ps: readonly Pt[], pad = 1): [number, number, number, number] => {
  const xs = ps.map((p) => p.x);
  const ys = ps.map((p) => p.y);
  return [Math.min(...xs) - pad, Math.min(...ys) - pad, Math.max(...xs) - Math.min(...xs) + pad * 2, Math.max(...ys) - Math.min(...ys) + pad * 2];
};
/** How far along a→b the point lies, 0 at a and 1 at b. */
const along = (a: Pt, b: Pt, p: Pt) => ((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / ((b.x - a.x) ** 2 + (b.y - a.y) ** 2);

/* ───────────── the tribar ───────────── */

/** Bars N cubes long, each cube K wide on the page. */
const N = 6;
const K = 11.4;
const TRI_O = pt(37, 152);
type V3 = readonly [number, number, number];
/** Isometric, turned a quarter so the figure stands on a level bar: X runs up and right, Y down and right, Z left. */
const isoV = (v: V3): Pt => {
  const sx = 0.866 * (v[0] - v[1]);
  const sy = 0.5 * (v[0] + v[1]) - v[2];
  return pt(TRI_O.x + K * sy, TRI_O.y - K * sx);
};
/** The three faces that can be seen, each one flat plane of the impossible solid: three L-shaped hexagons. */
const FACE_LIT: V3[] = [[0, 0, 1], [N, 0, 1], [N, N - 1, 1], [N - 1, N - 2, 1], [N - 1, 1, 1], [0, 1, 1]];
const FACE_MID: V3[] = [[N, 0, 0], [N, N, 0], [N, N, N - 1], [N, N - 1, N - 2], [N, N - 1, 1], [N, 0, 1]];
const FACE_DARK: V3[] = [[0, 1, 1], [N - 1, 1, 1], [N - 2, 1, 0], [N, N, N - 1], [N, N, 0], [N - 1, N, 0]];
/** A point in the turned isometric plane, in cube units from the origin. */
const at = (rx: number, ry: number) => pt(TRI_O.x + K * rx, TRI_O.y + K * ry);
/** The triangle it was set out in, and the hole in its middle. */
const TRI_A = at(2.5, -6.062);
const TRI_B = at(-1.5, 0.866);
const TRI_C = at(6.5, 0.866);
const HOLE_A = at(2.5, -2.598);
const HOLE_B = at(1.5, -0.866);
const HOLE_C = at(3.5, -0.866);
const OUTER = [at(-1, 0), at(2, -5.196), at(3, -5.196), at(6, 0), at(5.5, 0.866), at(-0.5, 0.866)];

/**
 * The edges of faces that share sides: the outside edges, and the edges between two faces, each
 * drawn once.
 */
function edges(polys: Pt[][]): { outer: Pt[][]; inner: Pt[][] } {
  const tests = polys.map((p) => inPoly(p));
  const where = (x: number, y: number) => tests.findIndex((t) => t(x, y));
  const outer: Pt[][] = [];
  const inner: Pt[][] = [];
  polys.forEach((P, i) => {
    for (let e = 0; e < P.length; e++) {
      const a = P[e];
      const b = P[(e + 1) % P.length];
      const len = Math.hypot(b.x - a.x, b.y - a.y);
      const nx = -(b.y - a.y) / len;
      const ny = (b.x - a.x) / len;
      const steps = Math.max(1, Math.round(len / 0.7));
      let run: Pt[] = [];
      let kind = -2;
      const flush = () => {
        if (run.length > 1) (kind === -1 ? outer : inner).push(run);
        run = [];
      };
      for (let k = 0; k < steps; k++) {
        const t = (k + 0.5) / steps;
        const mx = a.x + (b.x - a.x) * t;
        const my = a.y + (b.y - a.y) * t;
        const s1 = where(mx + nx * 0.5, my + ny * 0.5);
        const s2 = where(mx - nx * 0.5, my - ny * 0.5);
        const other = s1 === i ? s2 : s1;
        // -1: an outside edge; -3: shared, and drawn by the other face; 0: drawn here.
        const k2 = other === -1 ? -1 : other > i ? 0 : -3;
        const p0 = pt(a.x + ((b.x - a.x) * k) / steps, a.y + ((b.y - a.y) * k) / steps);
        const p1 = pt(a.x + ((b.x - a.x) * (k + 1)) / steps, a.y + ((b.y - a.y) * (k + 1)) / steps);
        if (k2 !== kind) {
          flush();
          kind = k2;
          if (kind !== -3) run.push(p0);
        }
        if (kind !== -3) run.push(p1);
      }
      flush();
    }
  });
  return { outer, inner };
}

/** A sheet of notes screwed up and dropped: creased, shaded away from the light, with an honest shadow. */
function crumpled(c: Pt, rad: number, r: Rand): string {
  const pts: Pt[] = [];
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + jit(r) * 0.25;
    const k = 0.78 + r() * 0.34;
    pts.push(pt(c.x + Math.cos(a) * rad * k, c.y + Math.sin(a) * rad * k * 0.86));
  }
  const inside = inPoly(pts);
  let out = '';
  out += toneLines([c.x - rad, c.y - rad, rad * 2 + THROW.x, rad * 2 + 2], 0, 0.66, (x, y) => (!inside(x, y) && y > c.y - rad * 0.2 && inside(x - THROW.x * 0.5, y - THROW.y * 0.22) ? 0.58 : 0), { r, step: 0.4 });
  out += `<path d="${poly(pts, true)}" fill="${PAPER}"/>`;
  out += toneLines([c.x - rad, c.y - rad, rad * 2, rad * 2], 35, 0.6, (x, y) => (inside(x, y) ? 0.6 * smooth(-0.3, 1, (x - c.x + y - c.y) / rad) : 0), { r });
  let creases = '';
  for (let i = 0; i < 4; i++) {
    const a = r() * Math.PI * 2;
    const p0 = pt(c.x + Math.cos(a) * rad * 0.15, c.y + Math.sin(a) * rad * 0.15);
    const p1 = pt(c.x + Math.cos(a + 0.6) * rad * 0.55, c.y + Math.sin(a + 0.6) * rad * 0.5);
    const p2 = pt(c.x + Math.cos(a + 0.2) * rad * 0.85, c.y + Math.sin(a + 0.2) * rad * 0.75);
    creases += poly([p0, p1, p2]);
  }
  out += lines(creases, 0.24);
  out += solid(pen([...pts, pts[0], pts[1]], 0.5, { profile: EVEN, min: 0.5, straight: true, r }));
  return out;
}

/* ───────────── the other figures ───────────── */

/** Euclid I.1, worked twice: an equilateral triangle on a given line, by two circles. */
const TWIN_S = 19.5;
const TWIN_Y = 47;
const TWINS = [{ ax: 40.5, deg: '60°', light: 1 }, { ax: 119.5, deg: '61°', light: -1 }] as const;

/** The circle, struck with the compass, and the square it throws. */
const RING = pt(152, 109);
const RING_R = 19;

/** The rule, bent, lying under the tribar. */
const RULE_A = pt(18, 194);
const RULE_B = pt(129, 177);
const RULE_W = 6.2;
const RULE_BOW = 4.4;

/** The geometer. */
const GEO = pt(168, 213);
const GEO_H = 52;

export const plate: PlateDef | null = {
  accent: 'oxblood',
  note: { x: IMG.x + 3, y: IMG_B + 14, rotate: -1.4 },
  draftNote: '~~Q.E.D.~~ Which was to be argued.',
  draw(r: Rand, accent: string) {
    let out = '';

    /* ── Where everything lies, for the shadows. */
    const lit = FACE_LIT.map(isoV);
    const mid = FACE_MID.map(isoV);
    const dark = FACE_DARK.map(isoV);
    const inLit = inPoly(lit);
    const inMid = inPoly(mid);
    const inDark = inPoly(dark);
    const inTri = (x: number, y: number) => inLit(x, y) || inMid(x, y) || inDark(x, y);

    // The tribar's shadow is the shadow of three plain bars, and at the lower right corner they do
    // not meet: the bottom bar's shadow stops short, and so does the right bar's.
    const inOuter = inPoly(OUTER);
    const arms = [
      { inside: inPoly([TRI_B, TRI_C, HOLE_C, HOLE_B]), keep: (p: Pt) => p.x < at(4.05, 0).x },
      { inside: inPoly([TRI_C, TRI_A, HOLE_A, HOLE_C]), keep: (p: Pt) => along(TRI_A, TRI_C, p) < 0.8 },
      { inside: inPoly([TRI_A, TRI_B, HOLE_B, HOLE_A]), keep: () => true },
    ];
    const inBarShadow = (x: number, y: number) => {
      const p = pt(x - THROW.x, y - THROW.y);
      return inOuter(p.x, p.y) && arms.some((a) => a.inside(p.x, p.y) && a.keep(p));
    };

    // The twin triangles are lit from opposite sides.
    const twinTri = (ax: number) => [pt(ax, TWIN_Y), pt(ax + TWIN_S, TWIN_Y), pt(ax + TWIN_S / 2, TWIN_Y - TWIN_S * 0.866)];
    const twinLetters = TWINS.flatMap((t) => [pt(t.ax - 2.6, TWIN_Y + 3.6), pt(t.ax + TWIN_S + 2.6, TWIN_Y + 3.6)]);
    const twinShadows = TWINS.map((t) => {
      const tri = twinTri(t.ax);
      return { inShadow: inPoly(tri.map((p) => pt(p.x + 4.6 * t.light, p.y + 2.4))), inFig: inPoly(tri) };
    });

    // The circle's shadow is a square of the same area, which nobody has ever managed with a compass.
    const side = RING_R * Math.sqrt(Math.PI);
    const sq = pt(RING.x + THROW.x - side / 2, RING.y + THROW.y - side / 2);
    const inSquare = (x: number, y: number) => x > sq.x && x < sq.x + side && y > sq.y && y < sq.y + side;
    const inDisc = (x: number, y: number) => Math.hypot(x - RING.x, y - RING.y) < RING_R + 0.3;

    // The rule bows; its shadow does not.
    const ruleLen = Math.hypot(RULE_B.x - RULE_A.x, RULE_B.y - RULE_A.y);
    const ux = (RULE_B.x - RULE_A.x) / ruleLen;
    const uy = (RULE_B.y - RULE_A.y) / ruleLen;
    const vx = -uy; // across the rule, down the page
    const vy = ux;
    const ruleU = (x: number, y: number) => (x - RULE_A.x) * ux + (y - RULE_A.y) * uy;
    const ruleV = (x: number, y: number) => (x - RULE_A.x) * vx + (y - RULE_A.y) * vy;
    const bow = (u: number) => -RULE_BOW * 4 * (u / ruleLen) * (1 - u / ruleLen);
    const ruleAt = (u: number, v: number) => pt(RULE_A.x + ux * u + vx * (v + bow(u)), RULE_A.y + uy * u + vy * (v + bow(u)));
    const THICK = 1.0;
    const inRule = (x: number, y: number) => {
      const u = ruleU(x, y);
      if (u < 0 || u > ruleLen) return false;
      const v = ruleV(x, y) - bow(u);
      return v > -RULE_W / 2 && v < RULE_W / 2 + THICK;
    };
    const throwU = THROW.x * ux + THROW.y * uy;
    const throwV = THROW.x * vx + THROW.y * vy;
    const inRuleShadow = (x: number, y: number) => {
      const u = ruleU(x, y) - throwU * 0.5;
      const v = ruleV(x, y);
      return u > 0 && u < ruleLen && v > RULE_W / 2 + THICK - 0.6 && v < RULE_W / 2 + THICK + throwV * 0.62;
    };

    /* ── The colour, before the ink: a thin red laid over the tribar by hand, a little off its lines,
     * and then gone over again along each bar with the brush, so it lies unevenly. */
    out += `<path d="${poly(lit, true)}${poly(mid, true)}${poly(dark, true)}" fill="${accent}" opacity="0.3" transform="translate(${n2(0.5 + jit(r) * 0.3)} ${n2(-0.4 + jit(r) * 0.3)})"/>`;
    {
      let brush = '';
      const bars: [Pt, Pt, Pt, Pt][] = [[TRI_B, TRI_C, HOLE_B, HOLE_C], [TRI_C, TRI_A, HOLE_C, HOLE_A], [TRI_A, TRI_B, HOLE_A, HOLE_B]];
      for (const [o0, o1, i0, i1] of bars) {
        for (let k = 0; k < 3; k++) {
          const f = 0.2 + k * 0.3 + jit(r) * 0.06; // across the bar, outside to inside
          const a = pt(o0.x + (i0.x - o0.x) * f, o0.y + (i0.y - o0.y) * f);
          const b = pt(o1.x + (i1.x - o1.x) * f, o1.y + (i1.y - o1.y) * f);
          const s0 = 0.08 + r() * 0.08;
          const s1 = 0.92 - r() * 0.1;
          brush += pen([pt(a.x + (b.x - a.x) * s0, a.y + (b.y - a.y) * s0), pt(a.x + (b.x - a.x) * 0.5 + jit(r) * 0.6, a.y + (b.y - a.y) * 0.5 + jit(r) * 0.6), pt(a.x + (b.x - a.x) * s1, a.y + (b.y - a.y) * s1)], K * (0.62 + r() * 0.2), { profile: (t) => Math.min(1, t * 5, (1 - t) * 3), min: 0.3, pressure: 0.25, r });
        }
      }
      out += `<clipPath id="§fgwash"><path d="${poly(lit, true)}${poly(mid, true)}${poly(dark, true)}"/></clipPath>`;
      out += `<path d="${brush}" fill="${accent}" opacity="0.15" clip-path="url(#§fgwash)"/>`;
    }

    /* ── Shadows on the page, in level lines, as a printer cuts a cast shadow. */
    // Darkest where a shadow meets the thing that throws it, paler toward its far edge.
    const near = (x: number, y: number, owner: (x: number, y: number) => boolean, dir = THROW) => {
      let n = 0;
      for (const k of [0.22, 0.45, 0.7]) if (owner(x - dir.x * k, y - dir.y * k)) n++;
      return n / 3;
    };
    const shadowTone = (x: number, y: number) => {
      if (inTri(x, y)) return 0;
      if (inBarShadow(x, y)) return 0.4 + 0.26 * near(x, y, inTri);
      for (const t of twinShadows) if (t.inShadow(x, y) && !t.inFig(x, y)) return twinLetters.some((c) => Math.hypot(x - c.x, (y - c.y) * 1.2) < 3.1) ? 0 : 0.54;
      if (inSquare(x, y) && !inDisc(x, y)) return 0.42 + 0.22 * near(x, y, inDisc);
      if (inRuleShadow(x, y) && !inRule(x, y)) return 0.42 + 0.22 * near(x, y, inRule);
      return 0;
    };
    // Only where there is shadow to cut: the tribar and the rule below it, the twins, the circle.
    out += toneLines([IMG.x, 26, 120, IMG_B - 26], 0, 0.76, shadowTone, { r: sub(r), step: 0.45, wave: 0.05 });
    out += toneLines([134, 26, IMG.x + IMG.w - 134, 120], 0, 0.76, shadowTone, { r: sub(r), step: 0.45, wave: 0.05 });

    /* ── The tribar. Each face is one plane, so each is hatched in one direction: the lit face nearly
     * bare, the face turned up and right in lines along its bars, the face turned down in close lines,
     * crossed. */
    out += toneLines(bbox(lit), -60, 1.25, (x, y) => (inLit(x, y) ? 0.06 + 0.1 * smooth(TRI_O.x, TRI_O.x + 70, x + (y - TRI_O.y) * -0.3) : 0), { r: sub(r) });
    out += toneLines(bbox(mid), 60, 0.92, (x, y) => (inMid(x, y) ? 0.4 + 0.14 * smooth(TRI_O.y - 62, TRI_O.y + 8, y) : 0), { r: sub(r) });
    out += toneLines(bbox(dark), -60, 0.78, (x, y) => (inDark(x, y) ? 0.72 : 0), { r: sub(r) });
    out += toneLines(bbox(dark), 0, 1.25, (x, y) => (inDark(x, y) ? 0.42 : 0), { r: sub(r) });
    const { outer, inner } = edges([lit, mid, dark]);
    let rim = '';
    for (const run of outer) rim += pen(run, 1.05, { profile: EVEN, min: 0.75, straight: true, r });
    for (const run of inner) rim += pen(run, 0.6, { profile: EVEN, min: 0.7, straight: true, r });
    out += solid(rim);

    // How it was set out: the triangle found by Euclid's two arcs crossing at its apex, its sides
    // marked equal, its corners lettered, the lines it was ruled from left in dots.
    const sideLen = Math.hypot(TRI_C.x - TRI_B.x, TRI_C.y - TRI_B.y);
    let setOut = curve(circlePts(TRI_B.x, TRI_B.y, sideLen, -66, -54, 4)) + curve(circlePts(TRI_C.x, TRI_C.y, sideLen, -126, -114, 4));
    for (const [p, q] of [[TRI_B, TRI_A], [TRI_A, TRI_C]] as const) {
      const m = pt((p.x + q.x) / 2, (p.y + q.y) / 2);
      const dx = (q.x - p.x) / sideLen;
      const dy = (q.y - p.y) / sideLen;
      const o = pt(m.x + dy * 5.4, m.y - dx * 5.4);
      for (const s of [-0.55, 0.55]) setOut += seg(pt(o.x - dy * 1.5 + dx * s, o.y + dx * 1.5 + dy * s), pt(o.x + dy * 1.5 + dx * s, o.y - dx * 1.5 + dy * s));
    }
    out += lines(setOut, 0.3);
    out += lines(`${seg(TRI_B, TRI_A)}${seg(TRI_A, TRI_C)}${seg(TRI_C, TRI_B)}`, 0.24, LAC, ' stroke-dasharray="0.5 1.3" opacity="0.75"');
    out += label('A', TRI_A.x, TRI_A.y - 3, 5.4) + label('B', TRI_B.x - 2.8, TRI_B.y + 4.4, 5.4) + label('C', TRI_C.x + 2.8, TRI_C.y + 4.4, 5.4);

    /* ── The twin workings of the first proposition, letter for letter the same. */
    for (const t of TWINS) {
      const A = pt(t.ax, TWIN_Y);
      const B = pt(t.ax + TWIN_S, TWIN_Y);
      const C = pt(t.ax + TWIN_S / 2, TWIN_Y - TWIN_S * 0.866);
      const D = pt(t.ax - TWIN_S, TWIN_Y);
      const E = pt(t.ax + 2 * TWIN_S, TWIN_Y);
      const rr = sub(r);
      // The two circles, each struck once round from where the compass was set down.
      out += solid(pen(circlePts(A.x, A.y, TWIN_S, 200, 560, 40), 0.55, { profile: EVEN, min: 0.45, pressure: 0.1, r: rr }) + pen(circlePts(B.x, B.y, TWIN_S, -20, 340, 40), 0.55, { profile: EVEN, min: 0.45, pressure: 0.1, r: rr }));
      out += lines(seg(D, E), 0.34);
      out += solid(pen([A, B, C, A], 0.9, { profile: EVEN, min: 0.85, straight: true, r: rr }));
      // The angle at C, and what it came to.
      out += lines(curve(circlePts(C.x, C.y, 4.6, 63, 117, 5)), 0.32);
      out += `<text x="${n2(C.x - 0.6)}" y="${n2(C.y + 10.4)}" text-anchor="middle" ${ITALIC} font-size="4.4" fill="${LAC}">${t.deg.slice(0, 2)}<tspan dx="-0.35" dy="-0.2">°</tspan></text>`;
      let dotsAt = '';
      for (const p of [A, B, C, D, E]) dotsAt += `M${n2(p.x)} ${n2(p.y)}h0.01`;
      out += `<path d="${dotsAt}" stroke="${LAC}" stroke-width="1.35" stroke-linecap="round"/>`;
      out += label('A', A.x - 2.6, A.y + 5.2, 4.8) + label('B', B.x + 2.6, B.y + 5.2, 4.8) + label('C', C.x, C.y - 2.7, 4.8) + label('D', D.x - 3, D.y + 1.7, 4.8) + label('E', E.x + 3.1, E.y + 1.7, 4.8);
      out += label('Fig. I.', A.x + TWIN_S / 2, TWIN_Y + TWIN_S + 7.4, 5.4);
    }

    /* ── The circle, struck with the compass. It did not come back to where it began. */
    const a0 = -40;
    const ringStart = pt(RING.x + Math.cos((a0 * Math.PI) / 180) * RING_R, RING.y + Math.sin((a0 * Math.PI) / 180) * RING_R);
    {
      const rr = sub(r);
      const turn: Pt[] = [];
      for (let i = 0; i <= 66; i++) {
        const a = a0 + (i / 66) * 378;
        const rad = RING_R + smooth(0.55, 1, i / 66) * 2.7;
        turn.push(pt(RING.x + Math.cos((a * Math.PI) / 180) * rad, RING.y + Math.sin((a * Math.PI) / 180) * rad));
      }
      out += solid(pen(turn, 1.05, { profile: (t) => Math.min(1, t * 14, (1 - t) * 6), min: 0.25, pressure: 0.08, r: rr }));
      out += lines(seg(RING, ringStart), 0.3, LAC, ' stroke-dasharray="0.6 1.1"');
      out += `<circle cx="${n2(RING.x)}" cy="${n2(RING.y)}" r="0.8" fill="${LAC}"/>`;
      out += label('O', RING.x - 3.4, RING.y + 1.8, 4.8) + label('A', ringStart.x - 4.2, ringStart.y + 1.2, 4.8);
      out += label('Fig. I.', RING.x + 2.5, RING.y + RING_R + 14.5, 5.4);
    }

    /* ── The rule, boxwood with brass ends, bent like a bow. The tribar's sides were ruled on it. */
    {
      const rr = sub(r);
      const edge = (v: number) => Array.from({ length: 15 }, (_, i) => ruleAt((i / 14) * ruleLen, v));
      const top = edge(-RULE_W / 2);
      const bot = edge(RULE_W / 2);
      const thick = edge(RULE_W / 2 + THICK);
      const body = [...top, ...[...thick].reverse()];
      const angle = (Math.atan2(uy, ux) * 180) / Math.PI;
      out += `<path d="${poly(body, true)}" fill="${PAPER}"/>`;
      // The grain runs its length and bends with it; its edge, turned from the light, is dark.
      const grain = between(edge(-RULE_W / 2 + 2.9), bot, 6, { r: rr, wobble: 0.12, span: (q, k) => (k % 3 === 1 ? [0.05 + q * 0.2, 0.62 + q * 0.1] : k % 3 === 2 ? [0.3, 0.97] : [0.02, 0.98]) });
      out += lines(grain, 0.2);
      out += solid(poly([...bot, ...[...thick].reverse()], true));
      let ticks = '';
      for (let i = 1; i < 46; i++) {
        const u = 4 + i * 2.5;
        if (u > ruleLen - 5) break;
        const len = i % 4 === 0 ? 2.6 : i % 2 === 0 ? 1.7 : 1.05;
        ticks += seg(ruleAt(u, -RULE_W / 2), ruleAt(u, -RULE_W / 2 + len));
      }
      out += lines(ticks, 0.26);
      // Brass at each end.
      for (const [u0, u1] of [[0, 3.4], [ruleLen - 3.4, ruleLen]]) {
        const cap = [ruleAt(u0, -RULE_W / 2), ruleAt(u1, -RULE_W / 2), ruleAt(u1, RULE_W / 2 + THICK), ruleAt(u0, RULE_W / 2 + THICK)];
        const inCap = inPoly(cap);
        out += toneLines(bbox(cap), angle + 90, 0.6, (x, y) => (inCap(x, y) ? 0.5 : 0), { r: rr });
        out += solid(pen([...cap, cap[0]], 0.45, { profile: EVEN, min: 0.8, straight: true, r: rr }));
      }
      out += solid(pen(top, 0.8, { profile: EVEN, min: 0.6, r: rr }) + pen(bot, 0.5, { profile: EVEN, min: 0.6, r: rr }) + pen(thick, 0.95, { profile: EVEN, min: 0.6, r: rr }));
    }
    out += label('Fig. I.', 64, 203, 5.4);

    /* ── The geometer, looking up at it all and scratching their head with the compass. */
    {
      const rr = sub(r);
      out += castShadow(GEO.x + 1.5, GEO.y, 19, 3.4, sub(r), 1, 0.7);
      // The earlier workings, screwed up and dropped.
      for (const [bx, by, br] of [[139.5, 210.4, 2.3], [148.5, 213, 2.7], [155.6, 209.2, 1.9]] as const) out += crumpled(pt(bx, by), br, sub(r));
      const spec = { x: GEO.x, y: GEO.y, h: GEO_H, face: -1 as const, lean: -4, hat: 'bald' as const, light: -1 as const, far: [pt(0.03, 0.15), pt(0.12, 0.21)] };
      // Where the shoulder and head fall, found by posing the figure once with the arm at rest.
      const probe = posed({ ...spec, near: [pt(0, 0.001), pt(0, 0.002)] }, rand(7));
      const hr = GEO_H * 0.052;
      const hd = probe.head;
      // The compass stands on the crown, tilted back, its points in what is left of the hair; the hand
      // has it a little way up the legs, the arm arched over the head.
      const tipA = pt(hd.x + hr * 0.4, hd.y - hr * 1.05);
      const tipB = pt(hd.x + hr * 1.35, hd.y - hr * 0.45);
      const hinge = pt(hd.x + hr * 1.4 + 3.6, hd.y - hr - 7);
      const tipM = pt((tipA.x + tipB.x) / 2, (tipA.y + tipB.y) / 2);
      const grip = pt(tipM.x + (hinge.x - tipM.x) * 0.5, tipM.y + (hinge.y - tipM.y) * 0.5);
      const from = probe.near;
      const who = posed({ ...spec, near: [pt(0.13, -0.075), pt((from.x - grip.x) / GEO_H, (grip.y - from.y) / GEO_H)] }, rr);
      out += who.markup;
      const legs = pen([hinge, tipA], 0.8, { profile: (t) => 1 - t * 0.85, min: 0.12, straight: true, r: rr }) + pen([hinge, tipB], 0.8, { profile: (t) => 1 - t * 0.85, min: 0.12, straight: true, r: rr });
      out += `<path d="${legs}" fill="${LAC}" stroke="${PAPER}" stroke-width="0.4" paint-order="stroke"/>`;
      out += `<circle cx="${n2(hinge.x)}" cy="${n2(hinge.y)}" r="0.9" fill="${LAC}"/>` + solid(pen([hinge, pt(hinge.x + 0.9, hinge.y - 2.3)], 0.7, { profile: EVEN, straight: true, r: rr }));
      // Their notes, open in the other hand.
      const nb = who.far;
      const book = [pt(nb.x - 3.8, nb.y - 2.6), pt(nb.x + 1.6, nb.y - 3.4), pt(nb.x + 2.2, nb.y + 1.6), pt(nb.x - 3.2, nb.y + 2.4)];
      out += `<path d="${poly(book, true)}" fill="${PAPER}" stroke="${LAC}" stroke-width="0.45" stroke-linejoin="round"/>`;
      out += lines(`${seg(pt(nb.x - 0.9, nb.y - 3), pt(nb.x - 0.5, nb.y + 2))}M${n2(nb.x - 3)} ${n2(nb.y - 1.2)}l1.6 -0.25M${n2(nb.x - 2.8)} ${n2(nb.y + 0.3)}l1.6 -0.25M${n2(nb.x + 0.2)} ${n2(nb.y - 1.7)}l1.4 -0.2M${n2(nb.x + 0.4)} ${n2(nb.y - 0.2)}l1.4 -0.2`, 0.22);
    }

    /* ── Corrections, in red ink, in another hand: the sixty-one ringed and queried, the corner of the
     * tribar's shadow ringed where its bars fail to meet. */
    {
      const c61 = pt(TWINS[1].ax + TWIN_S / 2 + 0.4, TWIN_Y - TWIN_S * 0.866 + 9);
      const ring = (c: Pt, rx: number, ry: number, a: number) => curve(Array.from({ length: 13 }, (_, i) => {
        const t = a + (i / 12) * 375;
        const k = 1 + (i / 12) * 0.12;
        return pt(c.x + Math.cos((t * Math.PI) / 180) * rx * k, c.y + Math.sin((t * Math.PI) / 180) * ry * k);
      }));
      const gap = pt(at(5.35, 0.866).x + THROW.x * 0.9, at(5.35, 0.866).y + THROW.y * 0.9 - 2);
      out += lines(ring(c61, 5.4, 4.2, 200) + ring(gap, 8.4, 6.4, 150), 0.45, accent, ' opacity="0.9"');
      out += label('?', c61.x + 8.4, c61.y + 1.4, 6.2, 'middle', accent);
    }

    void TAPER;
    return out;
  },
};
