import { type CodexArt, CX, INK, letter, hand } from './frame';
import type { Pt, Rand } from '../rough';
import { jit } from '../rough';
import { EVEN, curve, lines, n2, pen, pt, solid } from '../ink';

/**
 * X. Formations: propositions. Three figures set out as a geometer sets out propositions, each
 * formation lettered at its points. Prop. I: two mills that share a stone, one corner of an L, the
 * two lines shown equal with the compass. Prop. II: a stone slid off its line and back, the path
 * dotted. Prop. III: a stone that joins two mills, sharing a different stone with each. A later hand
 * has struck the third through in pencil and drawn it again beside it, smaller, joined at the
 * middles instead, and written "No."
 */

const P = CX.print;
const L = INK.lapis;

const seg = (a: Pt, b: Pt) => `M${n2(a.x)} ${n2(a.y)}L${n2(b.x)} ${n2(b.y)}`;
const rule = (a: Pt, b: Pt, w: number, r: Rand) => pen([a, b], w, { profile: EVEN, min: 0.72, pressure: 0.05, r, steps: 6 });
const rad = (deg: number) => (deg * Math.PI) / 180;
const polar = (c: Pt, r: number, deg: number) => pt(c.x + Math.cos(rad(deg)) * r, c.y + Math.sin(rad(deg)) * r);
function arc(c: Pt, r: number, a0: number, a1: number): string {
  const p0 = polar(c, r, a0);
  const p1 = polar(c, r, a1);
  return `M${n2(p0.x)} ${n2(p0.y)}A${n2(r)} ${n2(r)} 0 ${Math.abs(a1 - a0) > 180 ? 1 : 0} ${a1 > a0 ? 1 : 0} ${n2(p1.x)} ${n2(p1.y)}`;
}
const prick = (c: Pt) =>
  `<circle cx="${n2(c.x)}" cy="${n2(c.y)}" r="1.15" fill="none" stroke="${L}" stroke-width="0.35"/><circle cx="${n2(c.x)}" cy="${n2(c.y)}" r="0.38" fill="${L}"/>`;
function arrow(tip: Pt, dx: number, dy: number, len = 3.4, half = 1.0): string {
  const l = Math.hypot(dx, dy) || 1;
  const ux = dx / l;
  const uy = dy / l;
  const bx = tip.x - ux * len;
  const by = tip.y - uy * len;
  return `M${n2(tip.x)} ${n2(tip.y)}L${n2(bx - uy * half)} ${n2(by + ux * half)}L${n2(bx + uy * half)} ${n2(by - ux * half)}Z`;
}

/** A stone standing on a point: a disc of ink, a thread of paper round it where it sits on the line. */
const stone = (p: Pt, rr = 4) => `<circle cx="${n2(p.x)}" cy="${n2(p.y)}" r="${rr}" fill="${P}" stroke="${INK.bone}" stroke-width="1"/>`;
/** An empty point. */
const empty = (p: Pt) => `<circle cx="${n2(p.x)}" cy="${n2(p.y)}" r="2.3" fill="${INK.bone}" stroke="${P}" stroke-width="0.85"/>`;
/** A point's letter, set off from it at an angle. */
const named = (name: string, p: Pt, deg: number, dist = 9, size = 9.4) => {
  const q = polar(p, dist, deg);
  return letter(name, q.x, q.y + size * 0.34, size, L);
};

/** A pencil line: a little unsteady, gone over twice, the second pass lighter and not quite on the first. */
function pencil(pts: Pt[], r: Rand, w = 0.7): string {
  const wob = (q: Pt[], amp: number) => q.map((p) => pt(p.x + jit(r) * amp, p.y + jit(r) * amp));
  const dense: Pt[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    const n = Math.max(2, Math.round(Math.hypot(b.x - a.x, b.y - a.y) / 9));
    for (let k = 0; k < n; k++) dense.push(pt(a.x + ((b.x - a.x) * k) / n, a.y + ((b.y - a.y) * k) / n));
  }
  dense.push(pts[pts.length - 1]);
  return lines(curve(wob(dense, 0.35)), w, CX.hand, ' opacity="0.85"') + lines(curve(wob(dense, 0.55)), w * 0.6, CX.hand, ' opacity="0.45"');
}

/** A stone put down in pencil: a dot rubbed round until it is dark. */
function pencilStone(p: Pt, r: Rand, rr = 2.6): string {
  let d = '';
  for (let i = 0; i < 3; i++) {
    const k = rr * (0.92 - i * 0.28);
    d += `M${n2(p.x + k)} ${n2(p.y + jit(r) * 0.3)}a${n2(k)} ${n2(k * (0.9 + r() * 0.15))} ${Math.round(jit(r) * 40)} 1 0 ${n2(-k * 2)} 0a${n2(k)} ${n2(k)} 0 1 0 ${n2(k * 2)} 0`;
  }
  return `<circle cx="${n2(p.x)}" cy="${n2(p.y)}" r="${n2(rr)}" fill="${CX.hand}" opacity="0.62"/>` + lines(d, 0.5, CX.hand, ' opacity="0.85"');
}

export const art: CodexArt | null = {
  kind: 'head',
  manner: 'philosophy',
  label: 'Three propositions: the Double Mill, the Restoration and the Bridge, the third struck through and drawn again',
  draw: (r) => {
    let out = '';
    const W = 1.35;
    const S = 33;
    const top = 20;
    const labelY = 112;

    // ── Prop. I. The Double Mill: a corner, two lines through it, the stone at the corner in both.
    {
      const D = pt(118, top);
      const B = pt(D.x - S * 2, top);
      const C = pt(D.x - S, top);
      const E = pt(D.x, top + S);
      const F = pt(D.x, top + S * 2);
      out += lines(arc(D, S, 180, 90) + arc(D, S * 2, 180, 90), 0.4, L);
      out += prick(D);
      out += solid(rule(pt(B.x - 0.6, top), pt(D.x + 0.6, top), W, r) + rule(pt(D.x, top - 0.6), pt(D.x, F.y + 0.6), W, r), P);
      out += [B, C, D, E, F].map((p) => stone(p)).join('');
      out += `<circle cx="${D.x}" cy="${D.y}" r="7" fill="none" stroke="${L}" stroke-width="0.5"/>`;
      out += named('B', B, 250) + named('C', C, 270) + named('D', D, 318, 12.5) + named('E', E, 0) + named('F', F, 0);
      out += letter('Prop. I.', D.x - S, labelY, 10.5, L);
    }

    // ── Prop. II. The Restoration: the middle stone slid off along its groove and back, dotted.
    {
      const C = pt(218, top + 12);
      const B = pt(C.x - S, C.y);
      const D = pt(C.x + S, C.y);
      const E = pt(C.x, C.y + S * 2 - 12);
      out += solid(rule(pt(B.x - 0.6, C.y), pt(D.x + 0.6, C.y), W, r) + rule(C, E, W * 0.85, r), P);
      // The path: out on one side of the groove, back on the other.
      const go = curve([pt(C.x - 4.8, C.y + 6), pt(C.x - 9.5, (C.y + E.y) / 2), pt(C.x - 5.4, E.y - 5.5)]);
      const back = curve([pt(C.x + 5.4, E.y - 5.5), pt(C.x + 9.5, (C.y + E.y) / 2), pt(C.x + 4.8, C.y + 6)]);
      out += lines(go + back, 0.55, L, ' stroke-dasharray="0.4 1.9"');
      out += solid(arrow(pt(C.x - 5.2, E.y - 4.6), 0.35, 1) + arrow(pt(C.x + 4.6, C.y + 5.2), -0.3, -1), L);
      out += empty(E);
      out += [B, C, D].map((p) => stone(p)).join('');
      out += named('B', B, 270) + named('C', C, 235, 10) + named('D', D, 270) + named('E', E, 0, 8);
      out += letter('Prop. II.', C.x, labelY, 10.5, L);
    }

    // ── Prop. III. The Bridge: two mills apart, and a line between them that takes a different stone from each.
    const fig3 = { x0: 318, x1: 318 + S * 2 };
    {
      const B = pt(fig3.x0, top);
      const E = pt(fig3.x0 + S, top);
      const F = pt(fig3.x1, top);
      const C = pt(fig3.x0, top + S);
      const D = pt(fig3.x0, top + S * 2);
      const G = pt(fig3.x1, top + S);
      const H = pt(fig3.x1, top + S * 2);
      out += solid(rule(pt(B.x, top - 0.6), pt(D.x, D.y + 0.6), W, r) + rule(pt(F.x, top - 0.6), pt(H.x, H.y + 0.6), W, r) + rule(B, F, W, r), P);
      out += [B, C, D, E, F, G, H].map((p) => stone(p)).join('');
      out += named('B', B, 225) + named('E', E, 270) + named('F', F, 315) + named('C', C, 180) + named('D', D, 180) + named('G', G, 0) + named('H', H, 0);
      out += letter('Prop. III.', E.x, labelY, 10.5, L);
    }

    // ── A later hand: the third struck through, and drawn again, smaller and joined at the middles.
    out += pencil([pt(fig3.x0 - 15, top + S * 2 - 3), pt(fig3.x0 + 30, top + 30), pt(fig3.x1 + 17, top + 6)], r, 0.9);
    out += pencil([pt(fig3.x0 + 4, top - 10), pt(fig3.x0 + 37, top + 31), pt(fig3.x1 + 2, top + S * 2 + 13)], r, 0.9);
    {
      const s = 19;
      const x0 = 462;
      const x1 = x0 + s * 2;
      const y0 = 34;
      out += pencil([pt(x0, y0 - 0.5), pt(x0 + 0.4, y0 + s * 2)], r) + pencil([pt(x1, y0), pt(x1 - 0.3, y0 + s * 2 + 0.5)], r) + pencil([pt(x0, y0 + s), pt(x1, y0 + s + 0.6)], r);
      for (const p of [pt(x0, y0), pt(x0, y0 + s), pt(x0, y0 + s * 2), pt(x1, y0), pt(x1, y0 + s), pt(x1, y0 + s * 2), pt(x0 + s, y0 + s + 0.3)]) out += pencilStone(p, r);
      out += hand('No.', x0 - 8, y0 - 12, r, { rotate: -8, size: 13.5 });
    }
    return out;
  },
};
