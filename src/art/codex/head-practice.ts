import { type CodexArt, CX, INK, PIGMENT, letter } from './frame';
import type { Pt, Rand } from '../rough';
import { EVEN, lines, n2, pen, poly, pt, solid, wash } from '../ink';

/**
 * III. The Practice: on the mill. Three stones on one line, drawn in plan above and in elevation
 * below, their centres carried from one view to the other. Over the line in elevation its ring is
 * set out as the string's own measures: one arch over the whole line, then two, three and four, each
 * family sounding against the last as two to one, three to two and four to three, so that the middle
 * stone stands where the octave is still. A scale beneath gives the old numbers, six, eight, nine and
 * twelve. Beside the stones, for scale, as a figure would stand beside a building, a tuning fork.
 */

const P = CX.print;
const L = INK.lapis;
/** The line in elevation: the board's face, on which the stones stand. */
const FACE = 92;
/** The line in plan. */
const PLAN = 24;
/** The three stones, and a measure of a twelfth of the line between the outer two. */
const XS = [130, 250, 370];
const U = (XS[2] - XS[0]) / 12;
const SR = U / 2;
const SH = 8;
/** The tuning fork, beside the line. */
const FX = 432;
const FY = 33;

const seg = (a: Pt, b: Pt) => `M${n2(a.x)} ${n2(a.y)}L${n2(b.x)} ${n2(b.y)}`;
const rule = (a: Pt, b: Pt, w: number, r: Rand) => pen([a, b], w, { profile: EVEN, min: 0.72, pressure: 0.05, r, steps: 6 });

/** A filled arrowhead with its point at `tip`, pointing along (dx, dy). */
function arrow(tip: Pt, dx: number, dy: number, len = 3.4, half = 0.85): string {
  const l = Math.hypot(dx, dy) || 1;
  const ux = dx / l;
  const uy = dy / l;
  const bx = tip.x - ux * len;
  const by = tip.y - uy * len;
  return `M${n2(tip.x)} ${n2(tip.y)}L${n2(bx - uy * half)} ${n2(by + ux * half)}L${n2(bx + uy * half)} ${n2(by - ux * half)}Z`;
}

/** An arch over the line from x0 to x1, rising h: a compass arc, centred somewhere below the page. */
function arch(x0: number, x1: number, h: number): string {
  const s = x1 - x0;
  const R = (s * s) / 4 / (2 * h) + h / 2;
  return `M${n2(x0)} ${FACE}A${n2(R)} ${n2(R)} 0 0 1 ${n2(x1)} ${FACE}`;
}

/** A stone in elevation: a low dome on its flat foot. */
function dome(cx: number): Pt[] {
  const R = (SR * SR + SH * SH) / (2 * SH);
  const cy = FACE - SH + R;
  const a = (Math.asin(SR / R) * 180) / Math.PI;
  const pts: Pt[] = [];
  for (let i = 0; i <= 16; i++) {
    const t = ((-90 - a + (2 * a * i) / 16) * Math.PI) / 180;
    pts.push(pt(cx + Math.cos(t) * R, cy + Math.sin(t) * R));
  }
  return pts;
}

/** A centre line, long dash and short, run a little past what it centres. */
const centre = (a: Pt, b: Pt) => lines(seg(a, b), 0.32, L, ' stroke-dasharray="7 1.6 1.2 1.6"');

export const art: CodexArt | null = {
  kind: 'head',
  manner: 'philosophy',
  label: 'Three stones on a line in plan and elevation, the ring of the line measured over them, and a tuning fork for scale',
  draw: (r) => {
    let out = '';

    // ── The ring, first, under everything: one arch over the whole line, then two, three and four.
    const heights = [50, 33, 22, 14.5];
    let arcs = '';
    heights.forEach((h, k) => {
      const n = k + 1;
      for (let i = 0; i < n; i++) arcs += arch(XS[0] + (12 / n) * i * U, XS[0] + (12 / n) * (i + 1) * U, h);
    });
    out += lines(arcs, 0.48, L);
    // Each family against the last, written under the crown of its right-hand arch.
    out += letter('2:1', XS[0] + 9 * U, FACE - heights[1] + 8.6, 8.4, L);
    out += letter('3:2', XS[0] + 10 * U, FACE - heights[2] + 7.6, 7.8, L);
    out += letter('4:3', XS[0] + 10.5 * U, FACE - heights[3] + 7.2, 7.2, L);

    // ── The centre lines, carried from the plan down through the ring to the elevation.
    for (const x of XS) out += centre(pt(x, PLAN - SR - 4), pt(x, FACE - SH - 3.5));
    out += centre(pt(FX, FY - 7), pt(FX, FACE - 53));
    for (const x of XS) out += centre(pt(x - SR - 4, PLAN), pt(x + SR + 4, PLAN));

    // ── The plan: the groove, its two edges, hidden where the stones cover it; the stones; the fork.
    const g0 = XS[0] - 26;
    const g1 = XS[2] + 26;
    let groove = '';
    let hidden = '';
    // Along the line, stone to stone, hidden where the stones cover it.
    for (const y of [PLAN - 1.6, PLAN + 1.6]) {
      for (let i = 0; i < 2; i++) groove += seg(pt(XS[i] + SR, y), pt(XS[i + 1] - SR, y));
      for (const sx of XS) hidden += seg(pt(sx - SR + 1.2, y), pt(sx + SR - 1.2, y));
    }
    // The line runs on past the end stones, and the drawing breaks off where the rest of the board would begin.
    let breaks = '';
    for (const [a, b] of [[g0, XS[0] - SR], [XS[2] + SR, g1]]) for (const y of [PLAN - 1.6, PLAN + 1.6]) groove += seg(pt(a, y), pt(b, y));
    for (const x of [g0, g1]) breaks += `M${n2(x + 0.6)} ${n2(PLAN - 4)}q-1.6 1 0 2t0 2.2t0 2.2t-0.4 1.6`;
    out += lines(groove, 0.7, P) + lines(hidden, 0.42, P, ' stroke-dasharray="1.1 1.3"') + lines(breaks, 0.45, P);
    for (const x of XS) {
      out += wash(`M${x - SR} ${PLAN}a${SR} ${SR} 0 1 0 ${SR * 2} 0a${SR} ${SR} 0 1 0 ${-SR * 2} 0Z`, PIGMENT.oxblood, 0.42, r, 0.7);
      out += `<circle cx="${x}" cy="${PLAN}" r="${SR}" fill="none" stroke="${P}" stroke-width="1.3"/>`;
    }
    // The fork seen from above: the ends of its two tines, and the yoke hidden beneath them.
    out += `<g fill="${P}"><rect x="${FX - 4.4}" y="${FY - 1.1}" width="2.2" height="2.2"/><rect x="${FX + 2.2}" y="${FY - 1.1}" width="2.2" height="2.2"/></g>`;
    out += `<rect x="${FX - 5.6}" y="${FY - 2.3}" width="11.2" height="4.6" rx="2.3" fill="none" stroke="${P}" stroke-width="0.4" stroke-dasharray="0.8 0.9"/>`;
    // Its letters, and the stones'.
    out += letter('B', XS[0] - SR - 5.5, PLAN - SR + 2, 9.6, L) + letter('C', XS[1] - SR - 5.5, PLAN - SR + 2, 9.6, L) + letter('D', XS[2] - SR - 5.5, PLAN - SR + 2, 9.6, L);

    // ── The plan's measures: the stones a measure apart, the dimension broken for its figure.
    const dy = 6.4;
    let dim = '';
    let heads = '';
    for (let i = 0; i < 2; i++) {
      const a = XS[i];
      const b = XS[i + 1];
      const m = (a + b) / 2;
      dim += seg(pt(a, dy), pt(m - 6, dy)) + seg(pt(m + 6, dy), pt(b, dy));
      heads += arrow(pt(a + 0.4, dy), -1, 0) + arrow(pt(b - 0.4, dy), 1, 0);
      out += letter('6', m, dy + 2.9, 8.2, L);
    }
    for (const x of XS) dim += seg(pt(x, dy - 2.5), pt(x, PLAN - SR - 1.5));
    // And a stone's breadth, under the last of them: one measure exactly.
    const by = PLAN + SR + 5.4;
    const bx0 = XS[2] - SR;
    const bx1 = XS[2] + SR;
    dim += seg(pt(bx0, PLAN + 2), pt(bx0, by + 2)) + seg(pt(bx1, PLAN + 2), pt(bx1, by + 2)) + seg(pt(bx0, by), pt(bx1, by)) + seg(pt(bx1, by), pt(bx1 + 6, by));
    heads += arrow(pt(bx0 + 0.3, by), -1, 0, 2.8, 0.75) + arrow(pt(bx1 - 0.3, by), 1, 0, 2.8, 0.75);
    out += letter('1', bx1 + 9, by + 2.8, 8.2, L);
    out += lines(dim, 0.36, L) + solid(heads, L);

    // ── The elevation: the board's face and its edge, the groove hidden in it, the stones on it.
    let face = rule(pt(XS[0] - 34, FACE), pt(FX + 28, FACE), 1.5, r);
    out += solid(face, P);
    out += lines(seg(pt(XS[0] - 34, FACE + 5.5), pt(FX + 28, FACE + 5.5)) + seg(pt(XS[0] - 34, FACE), pt(XS[0] - 34, FACE + 5.5)) + seg(pt(FX + 28, FACE), pt(FX + 28, FACE + 5.5)), 0.7, P);
    out += lines(seg(pt(g0, FACE + 2.2), pt(g1, FACE + 2.2)), 0.38, P, ' stroke-dasharray="1.1 1.3"');
    for (const x of XS) {
      const d = dome(x);
      out += `<path d="${poly(d, true)}" fill="${INK.bone}"/>` + wash(poly(d, true), PIGMENT.oxblood, 0.42, r, 0.6);
      out += solid(pen(d, 1.3, { profile: EVEN, min: 0.7, pressure: 0.06, r, steps: 1 }), P);
      out += lines(seg(pt(x - SR + 2.5, FACE - 2.4), pt(x + SR - 2.5, FACE - 2.4)), 0.32, P);
    }

    // ── The fork, standing beside the line for scale: a ball foot, the stem, the yoke and two tines.
    const stemTop = FACE - 15;
    const yoke = stemTop - 3.2;
    const tineTop = FACE - 50;
    let fork = '';
    fork += rule(pt(FX, FACE - 2), pt(FX, stemTop), 1.7, r);
    fork += pen([pt(FX - 3.3, tineTop), pt(FX - 3.3, yoke), pt(FX - 2, stemTop + 0.7), pt(FX, stemTop + 1.2), pt(FX + 2, stemTop + 0.7), pt(FX + 3.3, yoke), pt(FX + 3.3, tineTop)], 2.1, { profile: EVEN, min: 0.85, pressure: 0.04, r, steps: 3 });
    out += solid(fork, P);
    out += `<circle cx="${FX}" cy="${FACE - 2}" r="2" fill="${P}"/>`;
    out += lines(seg(pt(FX - 3.7, tineTop + 2.5), pt(FX - 3.7, yoke - 1)) + seg(pt(FX + 2.9, tineTop + 2.5), pt(FX + 2.9, yoke - 1)), 0.26, INK.bone, ' opacity="0.9"');

    // ── The scale beneath: a twelfth of the line to the division, the old numbers at the nodes.
    const sy = 104;
    let scale = seg(pt(XS[0], sy), pt(XS[2], sy));
    for (const n of [0, 3, 4, 6, 8, 9, 12]) {
      const x = XS[0] + n * U;
      const long = n % 3 === 0 && n !== 3;
      scale += seg(pt(x, sy - (long ? 2.4 : 1.5)), pt(x, sy + (long ? 2.4 : 1.5)));
      if ([0, 6, 8, 9, 12].includes(n)) out += letter(String(n), x, sy + 10, 8.2, L);
    }
    for (let n = 0; n < 12; n++) scale += seg(pt(XS[0] + n * U + U / 2, sy - 0.9), pt(XS[0] + n * U + U / 2, sy));
    out += lines(scale, 0.42, L);

    out += letter('Fig. 2.', 34, 112, 11, L, 'start');
    return out;
  },
};
