import { type CodexArt, CX, INK, PIGMENT, hand, letter } from './frame';
import { arcPts, curve, lines, poly, pt, solid, wash } from '../ink';
import { sub } from '../motifs';
import { type Pt, type Rand } from '../rough';

/**
 * Pasted in "III. The Practice": an alchemist's other idea of the mill. On a torn slip, a round flask in a
 * straw ring, corked and the cork waxed over, three parts full of the red tincture, and hanging in it three
 * stones in a line; "fig. 2", and the note "a mill is a vessel"; under it, in a later hand and a blue
 * pencil, "(it is not)". Pasted down by its top edge.
 * Whoever pasted it left a thumbprint in the paste.
 */

const INK_ = CX.print;
const W = 168; // the slip, before it is turned
const H = 112;
const AT = pt(16, 18); // where its top left corner lies on the page, before it is turned
const TURN = -2.6;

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

/* ───────────── the slip ───────────── */

/**
 * A torn edge from a to b: the paper gives a little at every fiber and a lot now and then. `into` is the
 * side the slip is on; the fibers the tear pulls out are drawn just inside it.
 */
function torn(a: Pt, b: Pt, r: Rand, amp: number): Pt[] {
  const len = Math.hypot(b.x - a.x, b.y - a.y);
  const n = Math.max(2, Math.round(len / 2.2));
  const nx = -(b.y - a.y) / len;
  const ny = (b.x - a.x) / len;
  const ph = r() * 6.28;
  const out: Pt[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const ends = Math.sin(Math.PI * t);
    const o = (Math.sin(ph + t * 9.4) * 0.55 + Math.sin(ph * 2 + t * 23) * 0.3 + (r() - 0.5) * 0.9) * amp * (0.35 + 0.65 * ends);
    out.push(pt(a.x + (b.x - a.x) * t + nx * o, a.y + (b.y - a.y) * t + ny * o));
  }
  return out;
}

/** The slip's outline: its top edge cut straight (that is where it was pasted), the other three torn. */
function slipOutline(r: Rand): { all: Pt[]; tears: Pt[][] } {
  const tl = pt(0, 0);
  const tr = pt(W, 0.6);
  const br = pt(W - 1.4, H);
  const bl = pt(1.2, H - 0.8);
  const right = torn(tr, br, r, 1.6);
  const bottom = torn(br, bl, r, 1.8);
  const left = torn(bl, tl, r, 1.3);
  return { all: [tl, ...right, ...bottom.slice(1), ...left.slice(1, -1)], tears: [right, bottom, left] };
}

/** Points just inside a torn edge, where the tear has pulled the fibers out pale. */
function inside(edge: Pt[], by: number): Pt[] {
  return edge.map((p, i) => {
    const a = edge[Math.max(0, i - 1)];
    const b = edge[Math.min(edge.length - 1, i + 1)];
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    // The slip lies to the right of the direction the outline runs (it runs clockwise).
    return pt(p.x - ((b.y - a.y) / len) * by, p.y + ((b.x - a.x) / len) * by);
  });
}

/* ───────────── the picture ───────────── */

export const art: CodexArt | null = {
  kind: 'slip',
  manner: 'alchemy',
  label: 'A torn slip: three stones sealed in a flask, "a mill is a vessel", and under it "(it is not)"',
  draw: (r) => {
    const rr = sub(r);
    const shape = slipOutline(rr);
    const page = (p: Pt) => pt(p.x + AT.x, p.y + AT.y);
    const outline = poly(shape.all.map(page), true);
    const turn = `rotate(${TURN} 100 75)`;
    let out = '';

    // ── Its shadow, hard, as the printer gives it, and the slip.
    out += `<path d="${outline}" fill="${INK.lacquer}" opacity="0.35" transform="translate(2.6 2.4) ${turn}"/>`;
    let s = `<path d="${outline}" fill="${CX.slipPaperWarm}" stroke="${INK.umber}" stroke-opacity="0.55" stroke-width="0.5"/>`;
    // The tears, pale where the fibers have pulled out.
    s += shape.tears.map((t) => lines(poly(inside(t, 0.7).map(page)), 1.1, CX.slipPaper)).join('');

    // ── The drawing: a round flask stood in a straw ring, corked and the cork waxed over, three parts full
    // of the red tincture, and in it three stones in a line.
    const X = (x: number) => x + AT.x;
    const Y = (y: number) => y + AT.y;
    const P = (x: number, y: number) => pt(X(x), Y(y));
    const B = { x: 56, y: 66, R: 25 }; // the belly
    const NW = 4.4; // half the neck where it leaves the belly
    const MOUTH = 18;
    const j = (Math.asin(NW / B.R) * 180) / Math.PI;
    const yj = B.y - Math.sqrt(B.R ** 2 - NW ** 2);
    const belly = arcPts(X(B.x), Y(B.y), B.R, B.R, 270 + j, 630 - j, 40);
    const neckR = [P(B.x + NW, yj), P(B.x + NW - 0.5, yj - 7), P(B.x + NW - 0.6, MOUTH + 2)];
    const flask = [...belly, P(B.x - NW, yj), P(B.x - NW + 0.5, yj - 7), P(B.x - NW + 0.6, MOUTH + 2), ...neckR.slice().reverse()];
    const ring = (a0: number, a1: number) => [...arcPts(X(B.x), Y(92), 14.5, 4.6, a0, a1, 14), ...arcPts(X(B.x), Y(91.4), 9.4, 2.4, a1, a0, 10)];
    const straws = (a0: number, a1: number, step: number) => {
      let d = '';
      for (let a = a0; a <= a1; a += step) d += poly([...arcPts(X(B.x), Y(91.4), 9.4, 2.4, a, a, 1), ...arcPts(X(B.x), Y(92), 14.5, 4.6, a + 9, a + 9, 1)]);
      return d;
    };

    // Its shadow on the table, away from the light, and the table's edge of a line or two.
    s += solid(poly(arcPts(X(B.x + 20), Y(93.8), 22, 3, 0, 360, 22), true), INK_);
    s += stroke(`M${X(20)} ${Y(96.8)}H${X(38)}M${X(27)} ${Y(99.2)}H${X(40)}M${X(100)} ${Y(96.8)}H${X(117)}`, 0.4);
    // The far half of the ring, seen through the glass.
    s += wash(poly(ring(180, 360), true), PIGMENT.ochre, 0.5, sub(r), 0.3) + stroke(poly(ring(180, 360), true), 0.5) + stroke(straws(196, 344, 16), 0.35);

    // The tincture, its surface seen a little from above.
    const L = 52;
    const la = (Math.asin((L - B.y) / (B.R - 1)) * 180) / Math.PI;
    const lx = Math.sqrt((B.R - 1) ** 2 - (L - B.y) ** 2);
    s += wash(poly([...arcPts(X(B.x), Y(B.y), B.R - 1, B.R - 1, la, 180 - la, 30), ...arcPts(X(B.x), Y(L), lx, 2.6, 180, 360, 9)], true), PIGMENT.oxblood, 0.58, sub(r), 0.5);
    s += stroke(poly(arcPts(X(B.x), Y(L), lx, 2.6, 0, 360, 18), true), 0.4);
    // The stones, three in a line, flat and round as the game's are, hanging in it; a few bubbles going up.
    const sr = 5.6; // half a stone across
    const se = 2; // its face, foreshortened
    const sh = 2.5; // its thickness
    const sy = 65;
    let stoneD = '';
    let sideD = '';
    let faceD = '';
    let shine = '';
    let grain = '';
    for (const dx of [-14, 0, 14]) {
      const cx = X(B.x + dx);
      const cy = Y(sy);
      stoneD += poly([...arcPts(cx, cy, sr, se, 180, 360, 8), ...arcPts(cx, cy + sh, sr, se, 0, 180, 8)], true);
      sideD += poly([...arcPts(cx, cy, sr, se, 0, 180, 8), ...arcPts(cx, cy + sh, sr, se, 180, 0, 8)], true);
      faceD += poly(arcPts(cx, cy, sr, se, 0, 180, 8));
      shine += poly(arcPts(cx, cy, sr * 0.62, se * 0.45, 196, 256, 3));
      for (const t of [0.42, 0.66, 0.86]) grain += `M${cx + sr * t} ${cy + se * Math.sqrt(1 - t * t)}v${sh}`;
    }
    s += wash(stoneD, PIGMENT.oxblood, 0.4, sub(r), 0.3) + wash(sideD, PIGMENT.oxblood, 0.9, sub(r), 0.2);
    s += lines(grain, 0.4, INK_) + lines(shine, 0.7, CX.slipPaper) + stroke(faceD, 0.5) + stroke(stoneD, 0.8);
    s += stroke(`M${X(B.x - 7.2)} ${Y(59.6)}h.01M${X(B.x + 9.4)} ${Y(57.8)}h.01M${X(B.x + 4.2)} ${Y(56.2)}h.01`, 1);

    // The glass: shaded round its shadowed side, its shine where the light is, its thickness, its outline
    // light on the lit side and heavy on the other.
    let hatch = '';
    for (const [d, a0, a1] of [[1.4, -8, 96], [2.7, 2, 88], [4, 12, 80], [5.3, 22, 70]]) hatch += curve(arcPts(X(B.x), Y(B.y), B.R - d, B.R - d, a0, a1, 9));
    hatch += `M${X(B.x + NW - 1.3)} ${Y(yj - 1)}V${Y(MOUTH + 4)}M${X(B.x + NW - 2.4)} ${Y(yj - 2)}V${Y(MOUTH + 7)}`;
    s += lines(hatch, 0.35, INK_);
    s += lines(curve(arcPts(X(B.x), Y(B.y), B.R - 4.4, B.R - 4.4, 198, 246, 7)) + `M${X(B.x - NW + 1.6)} ${Y(yj - 1.5)}V${Y(MOUTH + 4)}`, 1.2, CX.slipPaper);
    s += stroke(curve(arcPts(X(B.x), Y(B.y), B.R - 1.5, B.R - 1.5, 165, 258, 8)), 0.35);
    s += stroke(poly(flask, true), 0.7) + stroke(curve(arcPts(X(B.x), Y(B.y), B.R, B.R, -35, 145, 18)), 1.4) + stroke(poly(neckR), 1);

    // The near half of the ring, in front of the glass.
    s += `<path d="${poly(ring(0, 180), true)}" fill="${CX.slipPaperWarm}"/>`;
    s += wash(poly(ring(0, 180), true), PIGMENT.ochre, 0.55, sub(r), 0.3) + stroke(straws(8, 168, 12), 0.4) + stroke(poly(ring(0, 180), true), 0.8);

    // The cork, the glass lip round it, and the wax run over both.
    const cork = [P(B.x - NW + 0.7, MOUTH + 4.6), P(B.x - NW - 0.3, MOUTH - 4.4), P(B.x + NW + 0.3, MOUTH - 4.4), P(B.x + NW - 0.7, MOUTH + 4.6)];
    s += `<path d="${poly(cork, true)}" fill="${CX.slipPaperWarm}"/>` + wash(poly(cork, true), PIGMENT.ochre, 0.6, sub(r), 0.2) + stroke(poly(cork, true), 0.6);
    s += `<path d="M${X(B.x - NW - 0.9)} ${Y(MOUTH)}H${X(B.x + NW + 0.9)}V${Y(MOUTH + 2)}H${X(B.x - NW - 0.9)}Z" fill="${CX.slipPaper}" stroke="${INK_}" stroke-width="0.6" stroke-linejoin="round"/>`;
    const wax = [P(B.x - NW - 1.1, MOUTH - 2), P(B.x - NW - 0.9, MOUTH - 5.2), P(B.x - 1.6, MOUTH - 7), P(B.x + 1.6, MOUTH - 7), P(B.x + NW + 0.9, MOUTH - 5.2), P(B.x + NW + 1.2, MOUTH - 1.6), P(B.x + NW + 1.3, MOUTH + 3), P(B.x + NW + 0.6, MOUTH + 4.4), P(B.x + NW - 0.1, MOUTH + 3), P(B.x + NW - 0.4, MOUTH - 1.2), P(B.x + 1, MOUTH - 2.4), P(B.x - 1.4, MOUTH - 1.6)];
    s += solid(poly(wax, true), INK_) + lines(curve(arcPts(X(B.x - 0.6), Y(MOUTH - 3.6), 3.6, 2.2, 200, 250, 4)), 0.6, CX.slipPaper);
    s += letter('fig. 2', X(10), Y(17), 9, INK_, 'start');

    // ── The notes; the second in another hand, later, in a blue pencil.
    s += hand('a mill is a vessel', X(92), Y(47), sub(r), { size: 12, rotate: -2 });
    const nx = X(104);
    const ny = Y(66);
    s += `<g transform="translate(${nx} ${ny}) skewX(-14) translate(${-nx} ${-ny})">${hand('(it is not)', nx, ny, sub(r), { size: 11, rotate: -5, color: INK.lapis })}</g>`;

    // ── The paste it was put down with, smeared over its top edge, and a thumb's print in it.
    const pr = sub(r);
    const smear: Pt[] = [];
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const k = 1 + (pr() - 0.5) * 0.3;
      smear.push(pt(X(124) + Math.cos(a) * 20 * k, Y(1.4) + Math.sin(a) * 6.2 * k));
    }
    s += wash(poly(smear, true), PIGMENT.ochre, 0.3, pr, 0) + stroke(poly(smear, true), 0.3, INK.umber).replace('<path ', '<path opacity="0.4" ');
    let whorl = '';
    const f1 = (v: number) => String(Math.round(v * 10) / 10);
    for (let i = 0; i < 6; i++) {
      const k = 1.2 + i * 0.95;
      const at = (deg: number) => `${f1(X(129) + i * 0.15 + k * 1.25 * Math.cos((deg * Math.PI) / 180))} ${f1(Y(2.6) + k * 0.8 * Math.sin((deg * Math.PI) / 180))}`;
      whorl += `M${at(200 + i * 12)}A${f1(k * 1.25)} ${f1(k * 0.8)} 0 1 1 ${at(520 - i * 8)}`;
    }
    s += stroke(whorl, 0.3, INK.umber).replace('<path ', '<path opacity="0.42" ');

    out += `<g transform="${turn}">${s}</g>`;
    return trim(`<g color="${INK_}">${out}</g>`);
  },
};
