import { type CodexArt, CX, INK, PIGMENT, letter } from './frame';
import type { Pt, Rand } from '../rough';
import { EVEN, fill, inPoly, lines, n2, pen, poly, pt, solid, wash } from '../ink';

/**
 * IX. Boards and Devices: of the boards. The old board drawn as a joiner would draw it: in plan,
 * with the line of a cut across it; in elevation beneath; and the cut itself, drawn larger, the wood
 * hatched where the saw went and the grooves showing as notches in its face. A pair of dividers is
 * stepping off the distance from groove to groove along the face, and has come to the middle of the
 * board, where there is no point. The section shows what is there: a hollow, closed from beneath with
 * a plug, and one stone in it.
 */

const P = CX.print;
const L = INK.lapis;
/** The plan: the board's middle, half its breadth, and the half-widths of its three squares. */
const PC = pt(94, 46);
const HB = 41;
const SQ = [32, 21.33, 10.67];
/** Where the cut is taken: between the middle row and the inner square's lower side. */
const CUT_Y = PC.y + 5.3;
/** The board's thickness, and the section's scale. */
const TH = 8;
const K = 3.2;
/** The section: its middle, the face, the underside. */
const SX = 364;
const FACE = 74;
const UNDER = FACE + TH * K;

const seg = (a: Pt, b: Pt) => `M${n2(a.x)} ${n2(a.y)}L${n2(b.x)} ${n2(b.y)}`;
const rule = (a: Pt, b: Pt, w: number, r: Rand) => pen([a, b], w, { profile: EVEN, min: 0.72, pressure: 0.05, r, steps: 6 });
const rad = (deg: number) => (deg * Math.PI) / 180;
const polar = (c: Pt, r: number, deg: number) => pt(c.x + Math.cos(rad(deg)) * r, c.y + Math.sin(rad(deg)) * r);
function arc(c: Pt, r: number, a0: number, a1: number): string {
  const p0 = polar(c, r, a0);
  const p1 = polar(c, r, a1);
  return `M${n2(p0.x)} ${n2(p0.y)}A${n2(r)} ${n2(r)} 0 ${Math.abs(a1 - a0) > 180 ? 1 : 0} ${a1 > a0 ? 1 : 0} ${n2(p1.x)} ${n2(p1.y)}`;
}
function arrow(tip: Pt, dx: number, dy: number, len = 3.6, half = 1.1): string {
  const l = Math.hypot(dx, dy) || 1;
  const ux = dx / l;
  const uy = dy / l;
  const bx = tip.x - ux * len;
  const by = tip.y - uy * len;
  return `M${n2(tip.x)} ${n2(tip.y)}L${n2(bx - uy * half)} ${n2(by + ux * half)}L${n2(bx + uy * half)} ${n2(by - ux * half)}Z`;
}

/** The plan: the board's edge, its grooves as channels with both edges drawn, the points as cups. */
function plan(r: Rand): string {
  let out = '';
  out += `<rect x="${PC.x - HB}" y="${PC.y - HB}" width="${HB * 2}" height="${HB * 2}" rx="2.6" fill="none" stroke="${P}" stroke-width="1.5"/>`;
  out += `<rect x="${PC.x - HB + 2.2}" y="${PC.y - HB + 2.2}" width="${HB * 2 - 4.4}" height="${HB * 2 - 4.4}" rx="1.2" fill="none" stroke="${P}" stroke-width="0.4"/>`;
  // The channels: each square, and the joins at the middles, both edges of the cut.
  const g = 0.95;
  let d = '';
  for (const h of SQ) {
    for (const o of [-g, g]) d += `M${n2(PC.x - h - o)} ${n2(PC.y - h - o)}h${n2((h + o) * 2)}v${n2((h + o) * 2)}h${n2(-(h + o) * 2)}Z`;
  }
  for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
    for (const o of [-g, g]) {
      const ox = dy !== 0 ? o : 0;
      const oy = dx !== 0 ? o : 0;
      d += seg(pt(PC.x + dx * (SQ[0] - g) + ox, PC.y + dy * (SQ[0] - g) + oy), pt(PC.x + dx * (SQ[2] + g) + ox, PC.y + dy * (SQ[2] + g) + oy));
    }
  }
  out += lines(d, 0.5, P);
  let cups = '';
  for (const h of SQ) for (const [dx, dy] of [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]]) {
    cups += `<circle cx="${n2(PC.x + dx * h)}" cy="${n2(PC.y + dy * h)}" r="2.1"/>`;
  }
  out += `<g fill="${INK.bone}" stroke="${P}" stroke-width="0.75">${cups}</g>`;
  void r;
  return out;
}

export const art: CodexArt | null = {
  kind: 'head',
  manner: 'philosophy',
  label: 'A board in plan, elevation and section, with dividers stepping off its face and a hollow in it',
  draw: (r) => {
    let out = '';

    // ── The plan, and the line of the cut across it, run out past the board and arrowed to look down.
    out += plan(r);
    const cx0 = PC.x - HB - 12;
    const cx1 = PC.x + HB + 12;
    out += lines(seg(pt(cx0, CUT_Y), pt(cx1, CUT_Y)), 0.6, L, ' stroke-dasharray="9 2 1.5 2"');
    out += solid(rule(pt(cx0, CUT_Y), pt(cx0 + 6, CUT_Y), 1.6, r) + rule(pt(cx1 - 6, CUT_Y), pt(cx1, CUT_Y), 1.6, r), L);
    out += solid(arrow(pt(cx0 + 0.4, CUT_Y + 8), 0, 1) + arrow(pt(cx1 - 0.4, CUT_Y + 8), 0, 1), L);
    out += lines(seg(pt(cx0 + 0.4, CUT_Y), pt(cx0 + 0.4, CUT_Y + 5)) + seg(pt(cx1 - 0.4, CUT_Y), pt(cx1 - 0.4, CUT_Y + 5)), 0.6, L);
    out += letter('G', cx0 - 1, CUT_Y - 3.2, 10, L) + letter('G', cx1 + 1, CUT_Y - 3.2, 10, L);

    // The plan's centre lines, run out past the board's edge.
    const cl = (a: Pt, b: Pt) => lines(seg(a, b), 0.32, L, ' stroke-dasharray="7 1.6 1.2 1.6"');
    out += cl(pt(PC.x, PC.y - HB - 4), pt(PC.x, PC.y - SQ[2] + 2.5)) + cl(pt(PC.x, PC.y + SQ[2] - 2.5), pt(PC.x, PC.y + HB + 4));
    out += cl(pt(PC.x - HB - 4, PC.y), pt(PC.x - SQ[0] - 2.5, PC.y)) + cl(pt(PC.x + SQ[0] + 2.5, PC.y), pt(PC.x + HB + 4, PC.y));
    out += cl(pt(PC.x - SQ[2] + 2.5, PC.y), pt(PC.x + SQ[2] - 2.5, PC.y));

    // ── The elevation, beneath the plan at the same scale, its edges carried down from the plan.
    const ey = PC.y + HB + 8;
    const el = [pt(PC.x - HB, ey + TH), pt(PC.x - HB, ey + 1.2), pt(PC.x - HB + 1.2, ey), pt(PC.x + HB - 1.2, ey), pt(PC.x + HB, ey + 1.2), pt(PC.x + HB, ey + TH)];
    out += solid(pen([...el, el[0]], 1.2, { profile: EVEN, min: 0.8, pressure: 0.04, r, steps: 1 }), P);
    out += lines(seg(pt(PC.x - HB + 1.2, ey + 1.6), pt(PC.x + HB - 1.2, ey + 1.6)), 0.35, P);
    out += lines(seg(pt(PC.x - HB, PC.y + HB + 1.5), pt(PC.x - HB, ey - 1.5)) + seg(pt(PC.x + HB, PC.y + HB + 1.5), pt(PC.x + HB, ey - 1.5)), 0.3, L);

    // ── The section on the line G G, drawn larger. Grooves cut across become notches in the face.
    const L0 = SX - HB * K;
    const L1 = SX + HB * K;
    const notchX = [-SQ[0], -SQ[1], -SQ[2], SQ[2], SQ[1], SQ[0]].map((x) => SX + x * K);
    const nw = 0.95 * K;
    const nd = 2.3 * K;
    const outline: Pt[] = [pt(L0, UNDER), pt(L0, FACE + 2.4), pt(L0 + 2.4, FACE)];
    for (const x of notchX) {
      outline.push(pt(x - nw, FACE));
      for (let i = 0; i <= 8; i++) outline.push(polar(pt(x, FACE + nd - nw), nw, 180 - (180 * i) / 8));
      outline.push(pt(x + nw, FACE));
    }
    outline.push(pt(L1 - 2.4, FACE), pt(L1, FACE + 2.4), pt(L1, UNDER));
    // The hollow, and the plug that closes it from beneath.
    const hw = 12.5;
    const hTop = FACE + 7.8;
    const hBot = FACE + 19.6;
    const hollow = [pt(SX - hw, hBot), pt(SX - hw, hTop + 2), pt(SX - hw + 2, hTop), pt(SX + hw - 2, hTop), pt(SX + hw, hTop + 2), pt(SX + hw, hBot)];
    const plug = [pt(SX - hw, hBot), pt(SX + hw, hBot), pt(SX + hw, UNDER), pt(SX - hw, UNDER)];
    const inWood = inPoly(outline);
    const inHollow = inPoly(hollow);
    const inPlug = inPoly(plug);
    const box: [number, number, number, number] = [L0 - 2, FACE - 2, L1 - L0 + 4, UNDER - FACE + 4];
    out += lines(fill((x, y) => inWood(x, y) && !inHollow(x, y) && !inPlug(x, y), box, 45, 1.85, { r, jag: 0.04 }), 0.42, P);
    out += lines(fill((x, y) => inPlug(x, y), [SX - hw - 1, hBot - 1, hw * 2 + 2, UNDER - hBot + 2], 135, 1.5, { r, jag: 0.04 }), 0.42, P);
    out += solid(pen([...outline, outline[0]], 1.35, { profile: EVEN, min: 0.85, pressure: 0.03, r, straight: true }), P);
    out += lines(poly(hollow) + seg(pt(SX - hw, hBot), pt(SX + hw, hBot)), 0.85, P);
    out += lines(seg(pt(SX - hw, hBot), pt(SX - hw, UNDER)) + seg(pt(SX + hw, hBot), pt(SX + hw, UNDER)), 0.6, P);
    // The stone in the hollow, standing on the plug.
    const sw = 7.4;
    const sh = 6;
    const sR = (sw * sw + sh * sh) / (2 * sh);
    const sa = (Math.asin(sw / sR) * 180) / Math.PI;
    const stone: Pt[] = [];
    for (let i = 0; i <= 12; i++) stone.push(polar(pt(SX - 1.2, hBot - sh + sR), sR, -90 - sa + (2 * sa * i) / 12));
    out += wash(poly(stone, true), PIGMENT.verdigris, 0.55, r, 0.4);
    out += solid(pen(stone, 0.95, { profile: EVEN, min: 0.7, r, steps: 1 }), P);
    out += lines(seg(pt(SX - 1.2 - sw + 1.6, hBot - 1.6), pt(SX - 1.2 + sw - 1.6, hBot - 1.6)), 0.3, P);
    out += letter('G', L0 - 6, FACE + 9, 10, L) + letter('G', L1 + 6, FACE + 9, 10, L);
    out += cl(pt(SX, FACE - 6), pt(SX, hTop - 1.5)) + cl(pt(SX, UNDER + 1.5), pt(SX, UNDER + 7));

    // ── The dividers: one point in the third groove, the other on the face at the board's middle.
    const A = pt(notchX[2], FACE + nd - 0.6);
    const B = pt(SX, FACE - 0.2);
    const legLen = 66;
    const M = pt((A.x + B.x) / 2, (A.y + B.y) / 2);
    const ab = Math.hypot(B.x - A.x, B.y - A.y);
    const ux = (B.x - A.x) / ab;
    const uy = (B.y - A.y) / ab;
    const up = Math.sqrt(legLen * legLen - (ab / 2) ** 2);
    const H = pt(M.x + uy * up, M.y - ux * up);
    // Where the points came down before, a short scratch of the arc at each landing, each struck from
    // the landing before it; and the swing just made, the free point carried over from the second
    // groove to the middle of the board.
    let steps = '';
    const step = notchX[1] - notchX[0];
    for (let i = 1; i <= 2; i++) steps += arc(pt(notchX[0] + (i - 1) * step, FACE), step, -15, 3);
    out += lines(steps, 0.4, L);
    out += lines(arc(pt(notchX[2], FACE), step, 182, 358), 0.42, L, ' stroke-dasharray="2.2 1.6"');
    out += solid(arrow(pt(B.x - 0.2, FACE - 1.4), 0.12, 1, 3.4, 1.0), L);
    let legs = '';
    const leg: (t: number) => number = (t) => (t < 0.7 ? 1 - 0.3 * t : 0.79 * ((1 - t) / 0.3) ** 0.8);
    for (const foot of [A, B]) legs += pen([H, foot], 3.2, { profile: leg, min: 0.06, pressure: 0.02, r, straight: true });
    out += solid(legs, P);
    out += lines(seg(pt(H.x - 1.4, H.y + 6), pt(A.x + (H.x - A.x) * 0.32 - 0.5, A.y + (H.y - A.y) * 0.32)) + seg(pt(H.x + 0.2, H.y + 6), pt(B.x + (H.x - B.x) * 0.32 - 0.6, B.y + (H.y - B.y) * 0.32)), 0.32, INK.bone, ' opacity="0.85"');
    out += `<circle cx="${n2(H.x)}" cy="${n2(H.y)}" r="5" fill="${P}"/><circle cx="${n2(H.x)}" cy="${n2(H.y)}" r="3.2" fill="none" stroke="${INK.bone}" stroke-width="0.5"/><circle cx="${n2(H.x)}" cy="${n2(H.y)}" r="1" fill="${INK.bone}"/>`;
    out += solid(pen([pt(H.x, H.y - 4.2), pt(H.x + 0.1, H.y - 10.5)], 3, { profile: (t) => 0.75 + 0.25 * Math.sin(Math.PI * t * 3), min: 0.7, r, straight: true }), P);
    out += `<circle cx="${n2(H.x + 0.1)}" cy="${n2(H.y - 11.6)}" r="1.9" fill="${P}"/>`;

    out += letter('Fig. 3.', 196, 112, 11, L);
    return out;
  },
};
