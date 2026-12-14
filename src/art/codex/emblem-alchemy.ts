import { type CodexArt, CX, INK, PIGMENT } from './frame';
import { arcPts, curve, fill, inEllipse, inPoly, lines, n2, poly, pt, rowsBetween, smooth, solid, spline, toneRows, wash } from '../ink';
import { sub } from '../motifs';
import { type Pt, type Rand } from '../rough';

/**
 * Alchemy's emblem: in its oval, a cucurbit with a red tincture in it, and the Serpent coiled round it
 * once and a half, its head over the mouth, the coil behind seen through the glass. A banderole under it.
 * The Serpent's tail is bandaged.
 */

const INK_ = CX.print;
const PAPER = INK.bone;
const OV = { cx: 80, cy: 51, rx: 42, ry: 48.5 };
const IN = { rx: 38.2, ry: 44.7 };
const FL = { cx: 80, cy: 66, r: 17, neck: 4.6, top: 22 }; // the flask
const GROUND = 86.4;
const TILT = 0.24; // how far the coil's front dips toward us: we look down on it a little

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

/* ───────────── the flask ───────────── */

/** Half the flask's width at a height: a round body, a shoulder, a neck. */
function flaskHalf(y: number): number {
  const dy = y - FL.cy;
  const body = Math.abs(dy) < FL.r ? Math.sqrt(FL.r * FL.r - dy * dy) : 0;
  const neck = y < FL.cy - FL.r + 6 && y > FL.top ? FL.neck + Math.max(0, (y - (FL.cy - FL.r)) * 0.18) : 0;
  return Math.max(body, neck);
}

/** The flask's outline from the lip on the left, down round the bottom and up to the lip on the right. */
function flaskOutline(): { left: Pt[]; right: Pt[] } {
  const left: Pt[] = [];
  const right: Pt[] = [];
  // Where the neck meets the body.
  const join = FL.cy - Math.sqrt(FL.r * FL.r - FL.neck * FL.neck * 2.2);
  left.push(pt(FL.cx - FL.neck, FL.top), pt(FL.cx - FL.neck, join - 4));
  right.push(pt(FL.cx + FL.neck, FL.top), pt(FL.cx + FL.neck, join - 4));
  const a0 = (Math.asin((FL.neck * 1.5) / FL.r) * 180) / Math.PI;
  for (const p of arcPts(FL.cx, FL.cy, FL.r, FL.r, 270 - a0 - 6, 90, 12)) left.push(p);
  for (const p of arcPts(FL.cx, FL.cy, FL.r, FL.r, -90 + a0 + 6, 90, 12)) right.push(p);
  return { left, right };
}

/* ───────────── the serpent ───────────── */

type Seg = { p: Pt; w: number; front: boolean; s: number };

/** The serpent's spine, tail to head: along the ground, once and a half round the flask's body, then up by the neck and over the mouth. */
function serpentSpine(): Seg[] {
  const out: Seg[] = [];
  const coilY = (t: number) => 78 - t * 23;
  const coilR = (y: number, w: number) => flaskHalf(y) + w * 0.45;
  const th0 = 80;
  const sweep = 525;
  const coilAt = (t: number, w: number) => {
    const th = ((th0 - t * sweep) * Math.PI) / 180;
    const y = coilY(t);
    const R = coilR(y, w);
    return { p: pt(FL.cx + R * Math.sin(th), y + R * Math.cos(th) * TILT), front: Math.cos(th) > -0.06 };
  };
  // The tail: its tip on the ground to the left, along the front of the ring, and up into the coil.
  const start = coilAt(0, 4).p;
  const tail = spline([pt(60.6, 77.6), pt(58.8, 82.6), pt(61.2, 88.4), pt(68, 91.6), pt(78, 92.4), pt(89, 91.4), pt(97.4, 87.4), pt(start.x + 1.4, start.y + 4.4)], 3);
  tail.forEach((p, i) => out.push({ p, w: 0.9 + Math.min(1, (i / (tail.length - 1)) * 1.6) * 3.1, front: true, s: 0 }));
  const n = 44;
  for (let i = 1; i <= n; i++) {
    const t = i / n;
    const w = 4 + Math.sin(Math.min(1, t * 1.3) * Math.PI * 0.5) * 1;
    const c = coilAt(t, w);
    out.push({ p: c.p, w, front: c.front, s: t });
  }
  // Up the left of the neck, and over the mouth.
  const end = out[out.length - 1].p;
  const rise = spline([end, pt(end.x - 0.6, 47), pt(68.4, 37), pt(69.2, 27.4), pt(71.4, 19.4), pt(75.4, 14.8), pt(80.2, 13.6)], 3).slice(1);
  rise.forEach((p, i) => out.push({ p, w: 4.8 - (i / rise.length) * 1.3, front: true, s: 1 }));
  return out;
}

/** A run of spine as a filled band: the left edge out, the right edge back. */
function band(run: Seg[], k = 1): { d: string; top: Pt[]; bot: Pt[] } {
  const top: Pt[] = [];
  const bot: Pt[] = [];
  for (let i = 0; i < run.length; i++) {
    const a = run[Math.max(0, i - 1)].p;
    const b = run[Math.min(run.length - 1, i + 1)].p;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    const h = (run[i].w / 2) * k;
    top.push(pt(run[i].p.x + nx * h, run[i].p.y + ny * h));
    bot.push(pt(run[i].p.x - nx * h, run[i].p.y - ny * h));
  }
  return { d: poly([...top, ...[...bot].reverse()], true), top, bot };
}

/** Splits the spine into runs that are wholly in front of the flask or wholly behind it. */
function runs(spine: Seg[]): Seg[][] {
  const out: Seg[][] = [];
  let cur: Seg[] = [];
  for (let i = 0; i < spine.length; i++) {
    if (cur.length && spine[i].front !== cur[0].front) {
      cur.push(spine[i]);
      out.push(cur);
      cur = [spine[i - 1]];
    }
    cur.push(spine[i]);
  }
  if (cur.length > 1) out.push(cur);
  return out;
}

/** Steps along a polyline at an even spacing, calling `at` with the segment and how far along it. */
function walk(P: Pt[], step: number, at: (i: number, f: number) => void): void {
  let carry = step / 2;
  for (let i = 0; i < P.length - 1; i++) {
    const len = Math.hypot(P[i + 1].x - P[i].x, P[i + 1].y - P[i].y);
    let d = carry;
    while (d < len) { at(i, d / len); d += step; }
    carry = d - len;
  }
}

/** A run of the serpent in front of the glass: green, scaled on its shaded side, its belly pale. */
function frontRun(run: Seg[], r: Rand): string {
  const b = band(run);
  let ink = solid(b.d, PAPER) + wash(b.d, PIGMENT.verdigris, 0.85, r, 0);
  // Scales: little arcs across the shaded half, nose to tail.
  // The shaded half hatched on the slant, as scales take the light; a line where the belly begins.
  let scales = '';
  const mid = run.map((q, i) => pt((q.p.x + b.bot[i].x) / 2, (q.p.y + b.bot[i].y) / 2));
  walk(run.map((q) => q.p), 1.6, (i, f) => {
    const at = (A: Pt[]) => pt(A[i].x + (A[i + 1].x - A[i].x) * f, A[i].y + (A[i + 1].y - A[i].y) * f);
    const c = at(run.map((q) => q.p));
    const e = at(b.bot);
    const t = pt(run[i + 1].p.x - run[i].p.x, run[i + 1].p.y - run[i].p.y);
    const tl = Math.hypot(t.x, t.y) || 1;
    scales += `M${n2(c.x - (t.x / tl) * 0.7)} ${n2(c.y - (t.y / tl) * 0.7)}L${n2(e.x + (t.x / tl) * 0.7)} ${n2(e.y + (t.y / tl) * 0.7)}`;
  });
  ink += lines(scales, 0.3, INK_) + lines(poly(mid), 0.3, INK_);
  ink += stroke(poly(b.top), 0.7) + stroke(poly(b.bot), 1.05);
  return ink;
}

/* ───────────── the picture ───────────── */

export const art: CodexArt | null = {
  kind: 'emblem',
  manner: 'alchemy',
  label: 'The Serpent coiled round a cucurbit, in an oval, over a banderole',
  draw: (r) => {
    let out = '';
    const inField = inEllipse(OV.cx, OV.cy, IN.rx, IN.ry);
    const spine = serpentSpine();
    const parts = runs(spine);

    // ── The field: a sky of level lines darkening upward, clear round the vessel; the ground under it.
    const near = (x: number, y: number) => {
      if (y < FL.top - 1 || y > GROUND) return 9;
      return Math.abs(x - FL.cx) / (flaskHalf(y) + 2.6);
    };
    const sky = (x: number, y: number) => {
      if (!inField(x, y) || y > GROUND - 0.6) return 0;
      const t = (y - (OV.cy - IN.ry)) / (GROUND - (OV.cy - IN.ry));
      return (0.08 + 0.46 * (1 - smooth(0, 0.95, t))) * smooth(1, 1.25, near(x, y));
    };
    let field = toneRows(rowsBetween(OV.cy - IN.ry + 0.8, GROUND - 1, 1.85, 2.7, sub(r)), OV.cx - IN.rx, OV.cx + IN.rx, sky, { r: sub(r), step: 1.8, wave: 0 });
    const ground = (x: number, y: number) => (inField(x, y) && y > GROUND ? 0.3 + 0.35 * smooth(GROUND, OV.cy + IN.ry, y) : 0);
    field += toneRows(rowsBetween(GROUND + 0.6, OV.cy + IN.ry, 1, 1.5), OV.cx - IN.rx, OV.cx + IN.rx, ground, { r: sub(r), step: 2, wave: 0 });
    // The vessel's shadow, away from the light.
    field += solid(poly(spline([pt(88, 86.4), pt(104, 87.4), pt(118, 89.6), pt(106, 90.8), pt(88, 89.6)], 3), true), INK_);
    out += `<defs><clipPath id="§o"><ellipse cx="${OV.cx}" cy="${OV.cy}" rx="${IN.rx}" ry="${IN.ry}"/></clipPath></defs>`;
    out += `<g clip-path="url(#§o)">${field}</g>`;

    // ── Behind the glass: the coil's far half, seen through it, in fine line.
    for (const run of parts.filter((q) => !q[1].front)) {
      const b = band(run, 0.92);
      out += wash(b.d, PIGMENT.verdigris, 0.35, sub(r), 0) + stroke(poly(b.top) + poly(b.bot), 0.4);
    }

    // ── The cucurbit: the tincture in it, the glass drawn light on the lit side and heavy on the other.
    const { left, right } = flaskOutline();
    const body = [...left.slice(2), ...[...right.slice(2)].reverse()];
    const level = FL.cy + 3;
    const liquid = poly([...arcPts(FL.cx, FL.cy, FL.r - 0.8, FL.r - 0.8, Math.asin(3 / (FL.r - 0.8)) * 57.3, 180 - Math.asin(3 / (FL.r - 0.8)) * 57.3, 14)], true);
    out += wash(liquid, PIGMENT.oxblood, 0.72, sub(r), 0.2);
    out += stroke(curve(arcPts(FL.cx, level, Math.sqrt((FL.r - 0.8) ** 2 - 9), 1.6, 0, 180, 8)) + curve(arcPts(FL.cx, level, Math.sqrt((FL.r - 0.8) ** 2 - 9), 1.6, 180, 360, 8)), 0.45);
    // The glass's shading, round the far side; a bare highlight on the near shoulder.
    out += lines(fill(inPoly(body), [FL.cx - FL.r, FL.cy - FL.r, FL.r * 2, FL.r * 2], 64, 1.1, { r: sub(r), jag: 0.1, keep: (x, y) => Math.hypot(x - FL.cx - 3, y - FL.cy) > FL.r - 4.6 && x > FL.cx + 2 && y < level - 1 }), 0.3, INK_);
    out += stroke(curve(arcPts(FL.cx, FL.cy, FL.r - 3.4, FL.r - 3.4, 196, 238, 5)), 0.55);
    out += stroke(curve(left), 0.75) + stroke(curve(right), 1.35);
    // The lip.
    out += `<ellipse cx="${FL.cx}" cy="${FL.top}" rx="${FL.neck + 1.6}" ry="1.5" fill="${PAPER}" stroke="${INK_}" stroke-width="0.8"/>`;
    out += stroke(`M${FL.cx + FL.neck - 1} ${FL.top + 2}V${FL.top + 20}`, 0.35);

    // The straw ring it sits in.
    const ringOut = arcPts(FL.cx, GROUND - 1.6, 12.6, 3.6, 0, 360, 16);
    const ringIn = arcPts(FL.cx, GROUND - 2.4, 8.2, 2, 0, 360, 12);
    const ringD = poly(ringOut, true) + poly(ringIn, true);
    out += `<path fill-rule="evenodd" d="${ringD}" fill="${PAPER}"/>` + `<path fill-rule="evenodd" d="${ringD}" fill="${PIGMENT.ochre}" opacity="0.62" style="mix-blend-mode:multiply"/>`;
    let straw = '';
    for (let i = 0; i < 15; i++) {
      const a = (i / 15) * Math.PI * 2;
      if (Math.sin(a) < -0.2) continue;
      const p = pt(FL.cx + Math.cos(a) * 10.4, GROUND - 2 + Math.sin(a) * 2.8);
      straw += `M${n2(p.x - 1)} ${n2(p.y - 0.9)}l2 1.8`;
    }
    out += lines(straw, 0.35, INK_) + stroke(poly(ringOut, true), 0.85) + stroke(curve(arcPts(FL.cx, GROUND - 2.4, 8.2, 2, 180, 360, 8)), 0.5);

    // ── In front: the coil's near half, then the tail along the ground.
    for (const run of parts.filter((q) => q[1].front)) out += frontRun(run, sub(r));

    // The bandage on the tail, a little way from its tip, tied off.
    const b0 = spine[3].p;
    const b1 = spine[7].p;
    const L = Math.hypot(b1.x - b0.x, b1.y - b0.y);
    const ux = (b1.x - b0.x) / L;
    const uy = (b1.y - b0.y) / L;
    const wrap = (s: number, hw: number) => [pt(b0.x + ux * s - uy * hw, b0.y + uy * s + ux * hw), pt(b0.x + ux * s + uy * hw, b0.y + uy * s - ux * hw)];
    const [p0, p1] = wrap(-0.2, 2.1);
    const [q0, q1] = wrap(L + 0.2, 2.7);
    // Its two loose ends, out to the side and down.
    const kn = wrap(L * 0.45, 2.3)[0];
    const tabs = [[kn, pt(kn.x - 2.6, kn.y + 0.6), pt(kn.x - 2.9, kn.y + 1.7), pt(kn.x - 0.2, kn.y + 1.1)], [kn, pt(kn.x - 2.2, kn.y - 1.8), pt(kn.x - 3, kn.y - 1), pt(kn.x - 0.4, kn.y + 0.4)]];
    for (const t of tabs) out += solid(poly(t, true), PAPER) + stroke(poly(t, true), 0.45);
    out += solid(poly([p0, q0, q1, p1], true), PAPER) + stroke(poly([p0, q0, q1, p1], true), 0.55);
    let turns = '';
    for (const s of [0.26, 0.52, 0.78]) {
      const [a, c] = wrap(L * s, 2.3);
      turns += `M${n2(a.x - ux * 0.6)} ${n2(a.y - uy * 0.6)}L${n2(c.x + ux * 0.6)} ${n2(c.y + uy * 0.6)}`;
    }
    out += lines(turns, 0.32, INK_);

    // ── The head, over the mouth of the flask, looking in.
    const last = spine[spine.length - 1].p;
    const u = pt(0.5, 0.866);
    const v = pt(u.y, -u.x); // toward the top of the head
    const hc = pt(last.x + u.x * 2.4, last.y + u.y * 2.4);
    const Hd = (a: number, b: number) => pt(hc.x + u.x * a + v.x * b, hc.y + u.y * a + v.y * b);
    const headPts = [Hd(-2.8, 1.6), Hd(-1.4, 2.7), Hd(1.4, 2.8), Hd(3.8, 2.1), Hd(5.6, 1), Hd(6.2, -0.2), Hd(5.4, -1.2), Hd(2.6, -2.4), Hd(-0.8, -2.6), Hd(-2.6, -1.6)];
    const headLoop = spline([...headPts, headPts[0]], 3);
    const headD = poly(headLoop, true);
    out += solid(headD, PAPER) + wash(headD, PIGMENT.verdigris, 0.85, sub(r), 0);
    out += lines(fill(inPoly(headLoop), [hc.x - 7, hc.y - 7, 14, 14], 30, 0.75, { r: sub(r), jag: 0.05, keep: (x, y) => (x - hc.x) * v.x + (y - hc.y) * v.y < -0.6 }), 0.3, INK_);
    out += lines(poly([Hd(6, -0.4), Hd(2.8, -1.1), Hd(0.2, -1.4)]), 0.4, INK_);
    out += stroke(headD, 0.85);
    const eye = Hd(2.2, 1.1);
    out += `<circle cx="${n2(eye.x)}" cy="${n2(eye.y)}" r="0.72" fill="${INK_}"/>`;
    // A tongue, tasting what is in the flask.
    const t0 = Hd(6.2, -0.3);
    const t1 = Hd(8.8, -0.3);
    out += stroke(poly([t0, t1]) + poly([t1, Hd(9.8, 0.6)]) + poly([t1, Hd(9.9, -1.1)]), 0.42, INK.oxblood);

    // ── The oval: a heavy rule and a fine one inside it.
    out += `<ellipse cx="${OV.cx}" cy="${OV.cy}" rx="${OV.rx - 0.9}" ry="${OV.ry - 0.9}" fill="none" stroke="${INK_}" stroke-width="2.1"/>`;
    out += `<ellipse cx="${OV.cx}" cy="${OV.cy}" rx="${IN.rx + 0.3}" ry="${IN.ry + 0.3}" fill="none" stroke="${INK_}" stroke-width="0.55"/>`;

    // ── The banderole, across the foot of the oval, its ends turned back.
    out += banderole(sub(r));
    return trim(`<g color="${INK_}">${out}</g>`);
  },
};

function banderole(r: Rand): string {
  let s = '';
  const y = 104.6;
  const top = spline([pt(34, y - 6.2), pt(80, y - 3.6), pt(126, y - 6.2)], 5);
  const bot = spline([pt(34.6, y + 5), pt(80, y + 7.6), pt(125.4, y + 5)], 5);
  // The ends, turned back and forked.
  for (const dir of [-1, 1] as const) {
    const X = (x: number) => 80 + dir * (x - 80);
    const tTop = [pt(X(124.4), y - 3.6), pt(X(138), y - 1.6), pt(X(151), y - 4.4)];
    const tBot = [pt(X(124.4), y + 7.6), pt(X(139), y + 9.8), pt(X(153), y + 7)];
    const notch = pt(X(146.4), y + 1.6);
    const shape = [...tTop, notch, ...[...tBot].reverse()];
    s += solid(poly(shape, true), PAPER);
    s += lines(poly([pt(X(127), y - 1.4), pt(X(146), y - 0.8)]) + poly([pt(X(127), y + 1.4), pt(X(144), y + 2)]) + poly([pt(X(127), y + 4.2), pt(X(146), y + 5.2)]), 0.32, INK_);
    s += stroke(poly(shape, true), 0.75);
    s += solid(poly([pt(X(125.4), y + 5), pt(X(126), y - 6.2), pt(X(129.6), y + 1.4)], true), INK_);
  }
  const front = [...top, ...[...bot].reverse()];
  s += solid(poly(front, true), PAPER);
  s += stroke(curve(top), 0.8) + stroke(curve(bot), 1.15) + stroke(`M34 ${y - 6.2}L34.6 ${y + 5}M126 ${y - 6.2}L125.4 ${y + 5}`, 0.7);
  s += `<text x="80" y="${y + 3.3}" text-anchor="middle" font-family="IM Fell English SC, IM Fell English, serif" font-size="6.6" letter-spacing="0.7" fill="${INK_}">SOLVE ET COAGULA</text>`;
  void r;
  return s;
}
