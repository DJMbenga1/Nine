import { type CodexArt, CX, INK, PIGMENT, letter } from './frame';
import type { Pt, Rand } from '../rough';
import { EVEN, lines, n2, pen, pt, solid, wash } from '../ink';

/**
 * Natural philosophy's emblem: a pair of dividers standing open on the board's outer square, the
 * wheel of the world, stepping it off. The square lies flat, drawn in the old military perspective,
 * its eight points marked and the two inner squares dotted in as hidden lines. The dividers stand on
 * its far side, one point pricked into the middle of it, the other about to be carried round over the
 * square to the far corner; the swing is dotted in on the ground. That other leg ends in a foot.
 */

const P = CX.print;
const L = INK.lapis;

/** The square in plan: its side, and the step the dividers are set to. */
const SIDE = 92;
const STEP = SIDE / 2;
/** The receding side: drawn at this angle, shortened by this much. */
const DEPTH = 0.55;
const ANG = (34 * Math.PI) / 180;
const DX = Math.cos(ANG) * DEPTH;
const DY = Math.sin(ANG) * DEPTH;
/** Where the near left corner falls. */
const OX = (160 - SIDE - SIDE * DX) / 2;
const OY = 113;
/** A point of the plan (u across, v away from the eye) as it falls on the page. */
const pl = (u: number, v: number) => pt(OX + u + v * DX, OY - v * DY);

const seg = (a: Pt, b: Pt) => `M${n2(a.x)} ${n2(a.y)}L${n2(b.x)} ${n2(b.y)}`;
const rule = (a: Pt, b: Pt, w: number, r: Rand) => pen([a, b], w, { profile: EVEN, min: 0.75, pressure: 0.04, r, steps: 6 });
const path = (q: Pt[], close = false) => `M${q.map((p) => `${n2(p.x)} ${n2(p.y)}`).join('L')}${close ? 'Z' : ''}`;
/** A circle drawn on the ground about plan point (cu, cv), from angle a0 to a1 (degrees, in plan). */
function groundArc(cu: number, cv: number, rr: number, a0: number, a1: number, n: number): Pt[] {
  const q: Pt[] = [];
  for (let i = 0; i <= n; i++) {
    const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180;
    q.push(pl(cu + Math.cos(a) * rr, cv + Math.sin(a) * rr));
  }
  return q;
}
function arrow(tip: Pt, dx: number, dy: number, len = 4.2, half = 1.3): string {
  const l = Math.hypot(dx, dy) || 1;
  const ux = dx / l;
  const uy = dy / l;
  const bx = tip.x - ux * len;
  const by = tip.y - uy * len;
  return `M${n2(tip.x)} ${n2(tip.y)}L${n2(bx - uy * half)} ${n2(by + ux * half)}L${n2(bx + uy * half)} ${n2(by - ux * half)}Z`;
}
const dot = (p: Pt, rr: number, color: string) => `<circle cx="${n2(p.x)}" cy="${n2(p.y)}" r="${n2(rr)}" fill="${color}"/>`;
const ring = (p: Pt, rr: number, color: string, w: number) => `<circle cx="${n2(p.x)}" cy="${n2(p.y)}" r="${n2(rr)}" fill="none" stroke="${color}" stroke-width="${w}"/>`;

/** A straight blade from `a` to `b`, `half(t)` wide either side of its axis, between t0 and t1. */
function blade(a: Pt, b: Pt, half: (t: number) => number, t0 = 0, t1 = 1, n = 8): string {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const left: string[] = [];
  const right: string[] = [];
  for (let i = 0; i <= n; i++) {
    const t = t0 + ((t1 - t0) * i) / n;
    const w = half(t);
    const x = a.x + dx * t;
    const y = a.y + dy * t;
    left.push(`${n2(x + nx * w)} ${n2(y + ny * w)}`);
    right.push(`${n2(x - nx * w)} ${n2(y - ny * w)}`);
  }
  return `M${left.join('L')}L${right.reverse().join('L')}Z`;
}
const along = (a: Pt, b: Pt, t: number) => pt(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t);

/** A small right foot standing on its sole, toes forward, drawn about the ankle. */
const FOOT =
  'M-1 -5.2C-1 -4 -1.6 -3.1 -2.5 -2.5C-3.5 -1.9 -3.6 -0.3 -2.5 0C-1.4 0.15 -0.6 -0.95 1.4 -0.95C2.9 -0.95 4 0.05 5.2 0C6.1 -0.05 6.7 -0.35 7.3 -0.75C7.8 -1.1 7.7 -1.75 7 -1.85C6.6 -1.9 6.1 -1.8 5.8 -1.7C5.5 -1.6 5.3 -1.65 5 -1.85C3.8 -2.35 2 -3.05 1.2 -4.1C1 -4.5 1 -4.9 1 -5.2Z';
/** Its nail and its ankle bone, in paper. */
const FOOT_LIGHT = 'M6.75 -1.78q0.6 0.02 0.75 0.55M-0.65 -3.65q0.45 -0.4 0.9 0.05';
const FOOT_K = 1.4;

export const art: CodexArt | null = {
  kind: 'emblem',
  manner: 'philosophy',
  label: 'A pair of dividers standing open on the outer square, stepping it off',
  draw: (r) => {
    let out = '';
    const S = SIDE;
    const B = pl(0, S);
    const C = pl(STEP, S);
    const D = pl(S, S);

    // ── The two inner squares and the lines that join them at their middles, dotted: hidden.
    let hidden = '';
    for (const k of [1 / 6, 1 / 3]) hidden += path([pl(S * k, S * k), pl(S * (1 - k), S * k), pl(S * (1 - k), S * (1 - k)), pl(S * k, S * (1 - k))], true);
    hidden += seg(pl(STEP, 0), pl(STEP, S / 3)) + seg(pl(STEP, S), pl(STEP, (S * 2) / 3)) + seg(pl(0, STEP), pl(S / 3, STEP)) + seg(pl(S, STEP), pl((S * 2) / 3, STEP));
    out += lines(hidden, 0.55, P, ' stroke-dasharray="0.6 1.7" opacity="0.8"');

    // ── The outer square, ruled, and its eight points.
    const c4 = [pl(0, 0), pl(S, 0), pl(S, S), pl(0, S)];
    let sq = '';
    for (let i = 0; i < 4; i++) sq += rule(c4[i], c4[(i + 1) % 4], 1.85, r);
    out += solid(sq, P);
    const points = [pl(0, 0), pl(STEP, 0), pl(S, 0), pl(S, STEP), D, C, pl(0, STEP)];
    for (const p of points) out += dot(p, 2.45, P);

    // ── The stepping: the mark struck at C from B, and the swing to come, from B round to D about C.
    out += lines(path(groundArc(0, S, STEP, -13, 13, 6)), 0.5, L);
    // Angles are measured in plan with v away from the eye, so 180 to 360 runs forward over the square.
    const swing = groundArc(STEP, S, STEP, 182, 358, 28);
    out += lines(path(swing), 0.75, L, ' stroke-dasharray="2.4 1.7"');
    const end = swing[swing.length - 1];
    const before = swing[swing.length - 3];
    out += solid(arrow(pt(D.x - (D.x - end.x) * 0.2, D.y - (D.y - end.y) * 0.2), end.x - before.x, end.y - before.y), L);
    out += ring(C, 1.8, L, 0.5);

    // ── The dividers: brass legs with steel points, a joint, a handle. The pricked leg ends in a
    // needle; the other in a foot.
    const H = pt((B.x + C.x) / 2, 23);
    const sole = B.y - 0.9;
    const ankle = pt(0, sole - 4.9 * FOOT_K);
    const ankleT = (ankle.y - H.y) / (B.y - H.y);
    ankle.x = H.x + (B.x - H.x) * ankleT;
    const t0 = 6.2 / Math.hypot(B.x - H.x, B.y - H.y);
    const brass = (t: number) => 2.6 - 0.75 * t;
    const needle = (t: number) => 1.45 * ((1 - t) / 0.28) ** 0.85 + 0.04;
    const shin = (t: number) => 1.45 - ((t - 0.72) / (ankleT - 0.72)) * 0.3;
    const legs = blade(H, B, brass, t0, 0.72, 6) + blade(H, C, brass, t0, 0.72, 6);
    out += wash(legs, PIGMENT.ochre, 0.62, r, 0.3);
    out += lines(legs, 1, P);
    out += lines(seg(along(H, B, 0.2), along(H, B, 0.66)) + seg(along(H, C, 0.2), along(H, C, 0.66)), 0.35, P, ' opacity="0.55"');
    out += solid(blade(H, C, needle, 0.722, 1, 6) + blade(H, B, shin, 0.722, ankleT + 0.012, 3), P);
    out += `<g transform="translate(${n2(ankle.x)} ${n2(sole)}) scale(${FOOT_K})"><path d="${FOOT}" fill="${P}"/><path d="${FOOT_LIGHT}" fill="none" stroke="${INK.bone}" stroke-width="0.24"/></g>`;

    // The dividers' axis, dropped from the joint to the ground and square to it.
    const foot0 = pt(H.x, B.y);
    out += lines(seg(pt(H.x, H.y + 9), foot0), 0.45, L, ' stroke-dasharray="0.5 1.6"') + lines(`M${n2(foot0.x + 3.2)} ${n2(foot0.y)}v-3.2h-3.2`, 0.4, L);

    // The joint, its screw, the handle above it and its knob.
    const JR = 6.6;
    const handle = blade(pt(H.x, H.y - JR + 0.8), pt(H.x, H.y - JR - 8.4), (t) => 1.8 - 0.35 * t + 0.3 * Math.sin(Math.PI * t), 0, 1, 6);
    out += wash(`M${n2(H.x - JR)} ${n2(H.y)}a${JR} ${JR} 0 1 0 ${JR * 2} 0a${JR} ${JR} 0 1 0 ${-JR * 2} 0Z${handle}`, PIGMENT.ochre, 0.62, r, 0.3);
    out += lines(handle, 0.9, P) + ring(H, JR, P, 1.1) + ring(H, JR * 0.66, P, 0.45);
    out += dot(H, 1.7, P) + lines(seg(pt(H.x - 1.2, H.y + 0.65), pt(H.x + 1.2, H.y - 0.65)), 0.45, INK.bone);
    let knurl = '';
    for (let i = 0; i < 3; i++) knurl += `M${n2(H.x - 1.75)} ${n2(H.y - JR - 2.6 - i * 1.9)}h3.5`;
    out += lines(knurl, 0.42, P);
    out += dot(pt(H.x, H.y - JR - 10.6), 2.5, P);

    out += letter('B', B.x - 9.5, B.y - 3, 10.5, L) + letter('C', C.x + 7, C.y - 3.2, 10.5, L) + letter('D', D.x + 6, D.y - 4, 10.5, L);
    return out;
  },
};
