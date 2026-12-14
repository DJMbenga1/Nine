import { type CodexArt, CX, INK, PIGMENT, hand, letter } from './frame';
import { lines, poly, pt, solid, wash } from '../ink';
import { sub } from '../motifs';
import { type Pt, type Rand } from '../rough';

/**
 * Pasted in "VI. Stones and Their Natures": a stone cut through. On a cut slip taped down by its top edge,
 * one green stone, six-sided as the green ones are, drawn as the geometers draw: in plan, in elevation with
 * the line of the cut across it, and in section, larger. The section shows growth rings like a tree's,
 * round at the heart and taking the stone's six sides as they go out, and a pencil note counts them.
 * At the heart, where a tree has its pith, the stone has a pip.
 */

const INK_ = CX.print;
const W = 164; // the slip, before it is turned
const H = 118;
const AT = pt(18, 15); // where its top left corner lies on the page, before it is turned
const TURN = 1.8;

/* ───────────── short path data (as in the other Adept pictures) ───────────── */

function shortPath(d: string): string {
  const tokens = d.match(/[A-Za-z]|-?(?:\d+\.?\d*|\.\d+)(?:e-?\d+)?/g) ?? [];
  const r1 = (v: number) => Math.round(v * 10) / 10;
  const fmt = (v: number) => {
    let n = String(r1(v));
    if (n === '-0') n = '0';
    if (n.startsWith('0.')) n = n.slice(1);
    else if (n.startsWith('-0.')) n = `-${n.slice(2)}`;
    return n;
  };
  const ARITY: Record<string, number> = { M: 2, L: 2, C: 6, Q: 4, H: 1, V: 1, Z: 0, h: 1, v: 1, l: 2, m: 2 };
  let out = '';
  let lastCmd = '';
  let lastNum = '';
  const emit = (letter: string, nums: string[]) => {
    const implied = letter !== 'm' && letter !== 'z' && (letter === lastCmd || (letter === 'l' && lastCmd === 'm'));
    if (!implied) { out += letter; lastNum = ''; }
    for (const n of nums) {
      out += lastNum === '' || n.startsWith('-') || (n.startsWith('.') && lastNum.includes('.')) ? n : ` ${n}`;
      lastNum = n;
    }
    lastCmd = letter;
  };
  let cx = 0;
  let cy = 0;
  let sx = 0;
  let sy = 0;
  let i = 0;
  let cmd = '';
  while (i < tokens.length) {
    if (/[A-Za-z]/.test(tokens[i])) cmd = tokens[i++];
    else if (cmd === 'M') cmd = 'L';
    else if (cmd === 'm') cmd = 'l';
    const n = ARITY[cmd];
    if (n === undefined) return d;
    const v = tokens.slice(i, i + n).map(Number);
    i += n;
    if (cmd === 'Z' || cmd === 'z') { emit('z', []); cx = sx; cy = sy; continue; }
    if (cmd === 'M' || cmd === 'L') {
      const x = r1(v[0]);
      const y = r1(v[1]);
      emit(cmd === 'M' ? 'm' : 'l', [fmt(x - cx), fmt(y - cy)]);
      cx = x;
      cy = y;
      if (cmd === 'M') { sx = x; sy = y; }
    } else if (cmd === 'C' || cmd === 'Q') {
      const p = v.map(r1);
      emit(cmd.toLowerCase(), p.map((q, k) => fmt(q - (k % 2 ? cy : cx))));
      cx = p[p.length - 2];
      cy = p[p.length - 1];
    } else if (cmd === 'H') { const x = r1(v[0]); emit('h', [fmt(x - cx)]); cx = x; }
    else if (cmd === 'V') { const y = r1(v[0]); emit('v', [fmt(y - cy)]); cy = y; }
    else if (cmd === 'h' || cmd === 'v') {
      const raw = Math.abs(v[0]) < 0.05 ? (v[0] < 0 ? '-.01' : '.01') : fmt(v[0]);
      emit(cmd, [raw]);
      if (Math.abs(v[0]) >= 0.05) { if (cmd === 'h') cx = r1(cx + v[0]); else cy = r1(cy + v[0]); }
    } else if (cmd === 'l' || cmd === 'm') {
      const x = r1(cx + v[0]);
      const y = r1(cy + v[1]);
      emit(cmd, [fmt(x - cx), fmt(y - cy)]);
      cx = x;
      cy = y;
      if (cmd === 'm') { sx = x; sy = y; }
    }
  }
  return out;
}
const trim = (s: string) => s.replace(/ d="([^"]*)"/g, (_, d: string) => ` d="${shortPath(d)}"`);
const stroke = (d: string, w: number, color: string = INK_) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`;
const dashed = (d: string, w: number, dash: string, color: string = INK_) => stroke(d, w, color).replace('<path ', `<path stroke-dasharray="${dash}" `);

/* ───────────── the stone ───────────── */

const rad = (a: number) => (a * Math.PI) / 180;
const lerp = (a: Pt, b: Pt, t: number) => pt(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t);
const shift = (ps: Pt[], d: number) => ps.map((p) => pt(p.x + d, p.y + d));
/** A six-sided stone seen from above, a corner to either side: its corners, clockwise from the right. */
const hexPts = (c: Pt, R: number) => [0, 60, 120, 180, 240, 300].map((a) => pt(c.x + R * Math.cos(rad(a)), c.y + R * Math.sin(rad(a))));
/** How far the six-sided outline lies from its middle, at angle a. */
const hexR = (a: number, R: number) => (R * Math.cos(Math.PI / 6)) / Math.cos(rad((((a % 60) + 60) % 60) - 30));
/** The same, its corners worn round, as a ring's are. */
const hexSoft = (a: number, R: number) => (hexR(a - 7, R) + hexR(a, R) + hexR(a + 7, R)) / 3;
/** A pip, its point up and to the right. */
function pip(c: Pt, k: number): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i < 14; i++) {
    const q = (i / 14) * Math.PI * 2;
    const x = Math.cos(q) * 1.8 * k;
    const y = Math.sin(q) * Math.sin(q / 2) * 1.2 * k;
    out.push(pt(c.x + x * Math.cos(rad(-40)) - y * Math.sin(rad(-40)), c.y + x * Math.sin(rad(-40)) + y * Math.cos(rad(-40))));
  }
  return out;
}

/** The slip's outline, cut with scissors: each edge straight but not quite square to the next, one corner snipped off. */
const CUT = [pt(0, 0.6), pt(70, 0), pt(W, 0.5), pt(W + 0.3, 52), pt(W - 0.5, H), pt(5.2, H - 0.3), pt(0.2, H - 5.6), pt(-0.2, 60)];

/** A strip of gummed paper tape: its long edges cut straight, its ends torn. */
function tape(c: Pt, len: number, wid: number, ang: number, r: Rand): Pt[] {
  const ca = Math.cos(rad(ang));
  const sa = Math.sin(rad(ang));
  const P = (u: number, v: number) => pt(c.x + u * ca - v * sa, c.y + u * sa + v * ca);
  const end = (u: number, down: boolean) => [1, 2, 3, 4].map((i) => P(u + (r() - 0.5) * 2.4, (down ? -1 : 1) * (wid / 2 - (wid * i) / 5)));
  return [P(-len / 2, -wid / 2), P(len / 2, -wid / 2), ...end(len / 2, true), P(len / 2, wid / 2), P(-len / 2, wid / 2), ...end(-len / 2, false)];
}

/* ───────────── the picture ───────────── */

export const art: CodexArt | null = {
  kind: 'slip',
  manner: 'alchemy',
  label: 'A cut slip: one stone in plan, elevation and section, the section ringed like a tree, "nine rings"',
  draw: (r) => {
    const page = (p: Pt) => pt(p.x + AT.x, p.y + AT.y);
    const P = (x: number, y: number) => pt(x + AT.x, y + AT.y);
    const outline = poly(CUT.map(page), true);
    const turn = `rotate(${TURN} 100 75)`;
    let out = '';

    // ── Its shadow, hard, as the printer gives it, and the slip.
    out += `<path d="${outline}" fill="${INK.lacquer}" opacity="0.35" transform="translate(2.6 2.4) ${turn}"/>`;
    let s = `<path d="${outline}" fill="${CX.slipPaper}" stroke="${INK.umber}" stroke-opacity="0.5" stroke-width="0.5"/>`;
    const body = (ps: Pt[]) => `<path d="${poly(ps, true)}" fill="${CX.slipPaper}"/>` + wash(poly(ps, true), PIGMENT.verdigris, 0.8, sub(r), 0.4);

    // ── The plan: the stone from above, its top ground flat and its edge bevelled all round.
    const PC = P(40, 42);
    const outer = hexPts(PC, 16);
    const inner = hexPts(PC, 12.4);
    s += solid(poly(shift(outer, 2.6), true), INK_) + body(outer);
    // The bevels that face away from the light, shaded along their length; the ones toward it left bare.
    let hatch = '';
    const facetLines: number[][] = [[0.33, 0.67], [0.5], [], [], [], []];
    facetLines.forEach((ts, i) => {
      const j = (i + 1) % 6;
      for (const t of ts) hatch += poly([lerp(outer[i], inner[i], t), lerp(outer[j], inner[j], t)]);
    });
    let edges = poly(inner, true);
    for (let i = 0; i < 6; i++) edges += poly([outer[i], inner[i]]);
    s += lines(hatch, 0.35, INK_) + lines(poly([lerp(inner[3], PC, 0.12), lerp(inner[4], PC, 0.12)]), 1, CX.slipPaper) + stroke(edges, 0.45);
    s += stroke(poly(outer, true), 0.6) + stroke(poly([outer[5], outer[0], outer[1], outer[2]]), 1.1);

    // ── The elevation, under it, and the line it is cut along.
    const xs = outer.map((p) => p.x); // 56 48 32 24 32 48
    const ix = inner.map((p) => p.x);
    const yb = P(0, 96).y;
    const yc = yb - 8;
    const yt = yc - 2.6;
    const sil = [pt(xs[3], yb), pt(xs[0], yb), pt(xs[0], yc), pt(ix[0], yt), pt(ix[3], yt), pt(xs[3], yc)];
    s += solid(poly(shift(sil, 2.6), true), INK_) + body(sil);
    const right = [pt(xs[1], yb), pt(xs[0], yb), pt(xs[0], yc), pt(xs[1], yc)];
    s += wash(poly(right, true), PIGMENT.verdigris, 0.4, sub(r), 0.2) + wash(poly([pt(xs[1], yc), pt(xs[0], yc), pt(ix[0], yt), pt(ix[1], yt)], true), PIGMENT.verdigris, 0.3, sub(r), 0.2);
    let vh = '';
    for (const t of [0.25, 0.5, 0.75]) vh += `M${xs[1] + (xs[0] - xs[1]) * t} ${yc + 0.4}V${yb - 0.3}`;
    s += lines(vh, 0.3, INK_);
    s += stroke(`M${xs[2]} ${yc}V${yb}M${xs[1]} ${yc}V${yb}M${xs[3]} ${yc}H${xs[0]}M${xs[2]} ${yc}L${ix[2]} ${yt}M${xs[1]} ${yc}L${ix[1]} ${yt}`, 0.45);
    s += stroke(poly(sil, true), 0.9) + stroke(`M${xs[3]} ${yb}H${xs[0]}`, 1.3);
    // Carried down from the plan.
    s += dashed(`M${xs[3]} ${PC.y + 1.4}V${yc - 1.4}M${xs[0]} ${PC.y + 1.4}V${yc - 1.4}M${xs[2]} ${outer[2].y + 1.4}V${yt - 1.2}M${xs[1]} ${outer[1].y + 1.4}V${yt - 1.2}`, 0.3, '1.4 1.2');
    // The cut, looking down.
    const yk = (yc + yb) / 2;
    const k0 = xs[3] - 6;
    const k1 = xs[0] + 6;
    s += dashed(`M${k0 + 3} ${yk}H${k1 - 3}`, 0.4, '5 1.2 1 1.2') + stroke(`M${k0} ${yk}h3M${k1} ${yk}h-3M${k0 + 1.5} ${yk}v3.4M${k1 - 1.5} ${yk}v3.4`, 0.9);
    s += solid(`M${k0} ${yk + 3.2}h3l-1.5 2.6zM${k1 - 3} ${yk + 3.2}h3l-1.5 2.6z`, INK_);
    s += letter('B', k0 - 1.6, yk + 1.2, 6.5, INK_, 'end') + letter('B', k1 + 1.6, yk + 1.2, 6.5, INK_, 'start');

    // ── The section, drawn larger: the cut face, its skin, and its rings, which start round and take the
    // stone's six sides as they grow.
    const SC = P(112, 52);
    const RS = 26;
    const face = hexPts(SC, RS);
    const pith = pt(SC.x - 3.4, SC.y + 2.6);
    const widths = [1.25, 1.05, 1.4, 0.65, 1.15, 1.3, 0.6, 1, 0.95];
    const total = widths.reduce((a, b) => a + b, 0);
    const rr = sub(r);
    const ph = rr() * 6.28;
    let acc = 0;
    let rings = '';
    let lean = ''; // the narrow years, darker
    let last: Pt[] = [];
    const count: Pt[] = [];
    for (const w of widths) {
      acc += w;
      const g = acc / total;
      const t = g * 0.9;
      const c = lerp(pith, SC, g);
      const n = Math.max(16, Math.round(100 * t));
      const ph2 = rr() * 6.28;
      last = [];
      for (let i = 0; i < n; i++) {
        const a = (i / n) * 360;
        const base = (1 - g * g) * RS * 0.92 + g * g * hexSoft(a, RS);
        const wob = 1 + 0.03 * Math.sin(2 * rad(a) + ph) + 0.012 * Math.sin(3 * rad(a) + ph2);
        last.push(pt(c.x + t * base * wob * Math.cos(rad(a)), c.y + t * base * wob * Math.sin(rad(a))));
      }
      if (w < 0.7) lean += poly(last, true);
      else rings += poly(last, true);
      count.push(last[Math.round(n * 0.36)]);
    }
    s += solid(poly(shift(face, 2.6), true), INK_) + `<path d="${poly(face, true)}" fill="${CX.slipPaper}"/>`;
    s += wash(poly(face, true), PIGMENT.verdigris, 0.5, sub(r), 0.3);
    s += wash(poly(face, true) + poly(last.slice().reverse(), true), PIGMENT.verdigris, 0.6, sub(r), 0.2).replace('<path ', '<path fill-rule="evenodd" ');
    s += stroke(rings, 0.38) + stroke(lean, 0.62);
    // The pip; and, as the geometers would have it, the same pip unseen in the plan and the elevation.
    s += `<path d="${poly(pip(pith, 1), true)}" fill="${INK.umber}" stroke="${INK_}" stroke-width="0.3"/>` + stroke(`M${pith.x - 0.9} ${pith.y + 0.1}h.01`, 0.5, CX.slipPaper);
    const k = 16 / RS;
    const hid = pt(PC.x + (pith.x - SC.x) * k, PC.y + (pith.y - SC.y) * k);
    const side = [0, 60, 120, 180, 240, 300].map((a) => pt(hid.x + 1.1 * Math.cos(rad(a)), yk + 0.6 * Math.sin(rad(a))));
    s += dashed(poly(pip(hid, k), true) + poly(side, true), 0.3, '.6 .5');
    s += stroke(poly(face, true), 1);

    // ── The notes.
    s += letter('fig. 4', P(9, 15).x, P(9, 15).y, 9, INK_, 'start');
    s += hand('nine rings', P(90, 97).x, P(90, 97).y, sub(r), { size: 12, rotate: -2.5 });
    // Counted in pencil, a tick on each ring, and the count led to the note.
    let ticks = '';
    for (const q of count) ticks += `M${q.x - 1.1} ${q.y - 1}l2.2 1.9`;
    s += lines(ticks + `M${P(89, 90).x} ${P(89, 90).y}Q${P(88, 79).x} ${P(88, 79).y} ${count[8].x - 1.6} ${count[8].y + 2.4}`, 0.45, CX.hand);

    // ── The tape it was put down with, over its top edge.
    const strip = poly(tape(P(122, 0.6), 40, 10.5, -5, sub(r)), true);
    s += `<path d="${strip}" fill="${INK.vellum}" opacity="0.82"/>`;
    s += stroke(strip, 0.3, INK.umber).replace('<path ', '<path opacity="0.6" ');
    s += lines(`M${P(104, 0.4).x} ${P(104, 0.4).y}l34 -3M${P(103, 3.6).x} ${P(103, 3.6).y}l30 -2.6`, 0.25, INK.umber, ' opacity="0.35"');

    out += `<g transform="${turn}">${s}</g>`;
    return trim(`<g color="${INK_}">${out}</g>`);
  },
};
