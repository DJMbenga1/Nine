import { type CodexArt, CX, INK, PIGMENT } from './frame';
import {
  EVEN, SWELL, TAPER, arcPts, between, curve, dots, fill, inEllipse, inPoly, lines, n2, pen, poly, pt, rowsBetween, smooth, solid,
  spline, stipple, toneLines, toneRows, wash,
} from '../ink';
import { posed, sub } from '../motifs';
import { type Pt, type Rand } from '../rough';

/**
 * VI. Stones and Their Natures: the stone that grows. An emblem in its oval, the way the alchemists
 * drew them: an athanor in open country, a philosophers' egg sealed into the sand bath on top of it,
 * and in the egg, out of a little black earth, a green stalk that has borne a red stone like a fruit.
 * The practitioner sits with his back to the furnace and reads.
 * The stone has put out a bud.
 */

const INK_ = CX.print;
const PAPER = INK.bone;
const OV = { cx: 280, cy: 60, rx: 122, ry: 56 };
const IN = { rx: 117.4, ry: 51.6 };
const HZ = 74; // the horizon, at the eye
const GY = 99.5; // the ground under the furnace
const AX = 297; // the furnace's axis
const YB = 91; // the tower's foot
const YT = 66; // the tower's top, under the cornice
const EGG = { cx: AX, cy: 41, rx: 15.4, top: 17.2, bot: 16.8 };
const DOOR = { x0: AX - 7.2, x1: AX + 7.2, top: 79, sill: YB };
const FX = 318; // the flue
const STONE = { x: AX + 5.4, y: 38, r: 6.5 };

const inField = inEllipse(OV.cx, OV.cy, IN.rx, IN.ry);
/** A ruled stroke of even weight: a plain line, at a tenth of the cost of a pen stroke. */
const rule = (a: Pt, b: Pt, w: number) => lines(`M${n2(a.x)} ${n2(a.y)}L${n2(b.x)} ${n2(b.y)}`, w, INK_);
const stroke = (d: string, w: number) => `<path d="${d}" fill="none" stroke="${INK_}" stroke-width="${w}" stroke-linejoin="round"/>`;
/**
 * Path data written short: relative commands (a step is a small number where a position is a long one),
 * one decimal (a tenth of a unit is past what the eye can find at this size; each step is taken from
 * the rounded point before it, so nothing drifts), no leading zeros, no space where a sign or a second
 * point already divides two numbers, and no command letter that the last one already implies.
 */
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
    if (n === undefined) return d; // something this does not write short: leave it as it was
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
      const rel = p.map((q, k) => fmt(q - (k % 2 ? cy : cx)));
      emit(cmd.toLowerCase(), rel);
      cx = p[p.length - 2];
      cy = p[p.length - 1];
    } else if (cmd === 'H') { const x = r1(v[0]); emit('h', [fmt(x - cx)]); cx = x; }
    else if (cmd === 'V') { const y = r1(v[0]); emit('v', [fmt(y - cy)]); cy = y; }
    else if (cmd === 'h' || cmd === 'v') {
      // A dot's short stroke is kept as it was, however small.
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

/** Half the tower's width at a height: it narrows a little as it rises. */
const towerHalf = (y: number) => 14 - ((YB - y) / (YB - YT)) * 1.4;

/** A point on the egg at an angle, degrees clockwise from east: a little narrower toward the neck. */
function eggAt(a: number, k = 1): Pt {
  const rad = (a * Math.PI) / 180;
  const s = Math.sin(rad);
  return pt(EGG.cx + Math.cos(rad) * EGG.rx * (s < 0 ? 1 - 0.1 * -s : 1) * k, EGG.cy + s * (s < 0 ? EGG.top : EGG.bot) * k);
}

/** Where the furnace's smoke is at a height. */
function smokeX(y: number): number {
  const t = Math.max(0, (31 - y) / 20);
  return FX + Math.sin(t * 5.2) * 1.5 + t * t * 15;
}

export const art: CodexArt | null = {
  kind: 'head',
  manner: 'alchemy',
  label: 'An athanor with a stone growing in the egg on top of it, and its practitioner reading',
  draw: (r) => {
    let under = ''; // washes, laid under the ink
    let out = '';

    // ── The field, cut to the oval: sky, far country, ground.
    let field = '';
    const clear = (x: number, y: number) => {
      // The sky stays off the egg, its neck and the smoke.
      const e = ((x - AX) / (EGG.rx + 1.6)) ** 2 + ((y - EGG.cy) / (y < EGG.cy ? EGG.top + 1.6 : EGG.bot + 1.6)) ** 2;
      const neck = Math.abs(x - AX) < 4.6 && y > 10 && y < 26 ? 0 : 9;
      const smoke = y < 31.5 && Math.abs(x - smokeX(y)) < 1.8 + (31.5 - y) * 0.06 ? 0 : 9;
      return Math.min(e, neck, smoke);
    };
    const skyTone = (x: number, y: number) => {
      if (!inField(x, y) || y > HZ - 0.4) return 0;
      const t = (y - (OV.cy - IN.ry)) / (HZ - (OV.cy - IN.ry));
      return (0.06 + 0.4 * (1 - smooth(0, 0.92, t))) * smooth(1, 1.25, clear(x, y));
    };
    field += toneRows(rowsBetween(OV.cy - IN.ry + 0.7, HZ - 1, 1.5, 2.5, sub(r)), OV.cx - IN.rx, OV.cx + IN.rx, skyTone, { r: sub(r), step: 1.2 });

    // Far country: a long low hill on either side, a round tree on the left one.
    const hillL = [pt(160, HZ + 1), pt(176, HZ - 4.2), pt(196, HZ - 7.6), pt(216, HZ - 5.4), pt(236, HZ - 0.8), pt(246, HZ + 0.6)];
    const hillR = [pt(330, HZ + 0.6), pt(346, HZ - 3.4), pt(366, HZ - 6.2), pt(386, HZ - 4), pt(400, HZ + 0.6)];
    for (const hill of [hillL, hillR]) {
      const base = hill.map((p) => pt(p.x, HZ + 0.8));
      under += wash(poly([...spline(hill, 3), pt(hill[hill.length - 1].x, HZ + 1), pt(hill[0].x, HZ + 1)], true), PIGMENT.verdigris, 0.36, sub(r));
      field += lines(between(hill, base, 4, { r: sub(r), bias: 0.7, wobble: 0.12 }), 0.32, INK_);
      field += stroke(curve(hill), 0.8);
    }
    field += smallTree(197, HZ - 7.4, 13, sub(r));

    // The ground: level furrows, close at the horizon and opening toward us, bare where the fire's
    // light falls in front of the door.
    const groundTone = (x: number, y: number) => {
      if (!inField(x, y) || y < HZ) return 0;
      let v = 0.13 + 0.45 * smooth(HZ, OV.cy + IN.ry - 3, y);
      const g = ((x - AX) / 19) ** 2 + ((y - 102.4) / 4.4) ** 2;
      if (g < 1.4) v *= 0.15 + 0.85 * smooth(0.3, 1.4, g);
      return v;
    };
    field += toneRows(rowsBetween(HZ + 0.6, OV.cy + IN.ry, 1.0, 2.2, sub(r), 1.1), OV.cx - IN.rx, OV.cx + IN.rx, groundTone, { r: sub(r), step: 1.3 });
    under += wash(poly(arcPts(AX, 102.6, 16, 3.4, 0, 360, 16), true), PIGMENT.ochre, 0.24, sub(r));

    // Cast shadows, away from the light: solid, as the printer leaves them.
    field += solid(poly(spline([pt(316.6, 99.1), pt(331, 100.4), pt(349, 102.2), pt(358, 103.8), pt(346, 105), pt(324, 104), pt(310, 102.4), pt(316, 100.6)], 3), true), INK_);
    field += solid(poly(spline([pt(254, 99.8), pt(263, 100.8), pt(271, 102.2), pt(263, 103.2), pt(251, 102), pt(248, 100.8)], 3), true), INK_);
    for (const [x, y, s] of [[226, 106.5, 4], [331, 109, 4.2], [368, 99.6, 3.4]] as const) field += tuft(x, y, s, sub(r));

    out += `<defs><clipPath id="§oval"><ellipse cx="${OV.cx}" cy="${OV.cy}" rx="${IN.rx}" ry="${IN.ry}"/></clipPath></defs>`;
    out += `<g clip-path="url(#§oval)">${field}</g>`;

    // ── The athanor, the egg in its sand bath, and the practitioner.
    const ath = athanor(sub(r));
    under += ath.under;
    out += ath.ink;
    const egg = philosophersEgg(sub(r));
    under += egg.under;
    out += egg.ink + sandBath(sub(r));
    out += stool();
    const who = posed({ x: 244.5, y: 99.4, h: 58, face: -1, stance: 'sit', lean: 9, hat: 'cap', light: -1, near: [pt(0.035, 0.15), pt(0.15, 0.075)], far: [pt(0.02, 0.155), pt(0.13, 0.085)] }, sub(r));
    out += who.markup + openBook(who.near, who.far);

    // ── The oval: a heavy rule, and a fine one inside it.
    out += `<ellipse cx="${OV.cx}" cy="${OV.cy}" rx="${OV.rx - 1}" ry="${OV.ry - 1}" fill="none" stroke="${INK_}" stroke-width="2.4"/>`;
    out += `<ellipse cx="${OV.cx}" cy="${OV.cy}" rx="${IN.rx + 0.3}" ry="${IN.ry + 0.3}" fill="none" stroke="${INK_}" stroke-width="0.6"/>`;

    // ── The banderole, out from behind the oval on either side.
    out += banderole(sub(r));

    return trim(`<g color="${INK_}">${under}${out}</g>`);
  },
};

/** A tuft of grass in a few tapered blades. */
function tuft(x: number, y: number, s: number, r: Rand): string {
  let d = '';
  for (let i = 0; i < 4; i++) {
    const a = ((-90 + (i - 1.5) * 24 + (r() - 0.5) * 14) * Math.PI) / 180;
    const len = s * (0.6 + r() * 0.5);
    const tip = pt(x + Math.cos(a) * len, y + Math.sin(a) * len);
    d += pen([pt(x, y), pt((x + tip.x) / 2 + (r() - 0.5) * 0.4, (y + tip.y) / 2), tip], s * 0.13, { profile: TAPER, min: 0.05, r, steps: 2 });
  }
  return solid(d, INK_);
}

/** A small round tree on the far hill. */
function smallTree(x: number, y: number, h: number, r: Rand): string {
  const crown: Pt[] = [];
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const k = 0.86 + r() * 0.2;
    crown.push(pt(x + Math.cos(a) * h * 0.34 * k, y - h * 0.62 + Math.sin(a) * h * 0.3 * k));
  }
  const outline = spline([...crown, crown[0]], 3);
  const inside = inPoly(outline);
  let s = rule(pt(x, y), pt(x + 0.3, y - h * 0.45), 0.9);
  s += lines(fill((px, py) => inside(px, py) && px - x + (py - (y - h * 0.62)) * 0.8 > -h * 0.05, [x - h * 0.4, y - h, h * 0.8, h * 0.8], 35, 0.8, { r, jag: 0.1 }), 0.32, INK_);
  s += stroke(poly(outline, true), 0.6);
  return s;
}

/** The athanor: a round tower of dressed stone on a square plinth, its fire door open, a flue up the side. */
function athanor(r: Rand): { ink: string; under: string } {
  let ink = '';
  let under = '';
  const L = (y: number) => AX - towerHalf(y);
  const R = (y: number) => AX + towerHalf(y);

  // The plinth: two steps, their tops lit, their faces in plain courses, darker toward the right.
  const steps = [{ x0: AX - 20, x1: AX + 20, y0: 95.4, y1: GY }, { x0: AX - 16.6, x1: AX + 16.6, y0: YB, y1: 95.4 }];
  for (const s of steps) {
    const face = [pt(s.x0, s.y0 + 1), pt(s.x1, s.y0 + 1), pt(s.x1, s.y1), pt(s.x0, s.y1)];
    ink += lines(fill(inPoly(face), [s.x0, s.y0, s.x1 - s.x0, s.y1 - s.y0], 0, 0.85, { r, jag: 0.12, keep: (x) => x > s.x0 + (s.x1 - s.x0) * 0.4 }), 0.34, INK_);
    let joints = `M${n2(s.x0 + 0.6)} ${n2(s.y0 + 1)}H${n2(s.x1 - 0.4)}`;
    for (let x = s.x0 + 6 + r() * 3; x < s.x1 - 4; x += 10 + r() * 3) joints += `M${n2(x)} ${n2(s.y0 + 1.3)}V${n2(s.y1 - 0.3)}`;
    ink += lines(joints, 0.38, INK_);
    ink += `<rect x="${n2(s.x0)}" y="${n2(s.y0)}" width="${n2(s.x1 - s.x0)}" height="${n2(s.y1 - s.y0)}" fill="none" stroke="${INK_}" stroke-width="0.95"/>`;
  }
  ink += solid(poly([pt(R(YB) - 0.5, YB), pt(AX + 16.6, YB), pt(AX + 16.6, YB + 1), pt(R(YB) + 2.6, YB + 1)], true), INK_);

  // The tower: a cylinder lit from the upper left, bare on its lit shoulder and darkest just short of
  // its right edge, where a little light comes back off the ground.
  const inDoor = (x: number, y: number) => x > DOOR.x0 - 3.4 && x < DOOR.x1 + 3.4 && y > DOOR.top - 10.6 && (y > DOOR.top || Math.hypot(x - AX, y - DOOR.top) < 10.6);
  const towerTone = (x: number, y: number) => {
    if (y < YT || y > YB) return 0;
    const l = L(y);
    const rr = R(y);
    if (x < l || x > rr || inDoor(x, y)) return 0;
    const u = (x - l) / (rr - l);
    const v = u < 0.14 ? 0.18 : u < 0.3 ? 0.02 : 0.08 + 0.8 * smooth(0.3, 0.86, u);
    return u > 0.94 ? v * 0.7 : v;
  };
  ink += toneLines([L(YB) - 1, YT, R(YB) - L(YB) + 2, YB - YT], 90, 1.05, towerTone, { r, wave: 0.12, max: 0.92, step: 1 });
  // Courses of stone, bowed by the eye; the vertical joints crowd toward the edges as the wall turns away.
  let courses = '';
  let joints = '';
  const rows = [86.1, 81.2, 76.3, 71.2];
  rows.forEach((y, i) => {
    const bow = (y - HZ) * 0.035;
    const xl = L(y);
    const xr = R(y);
    const segs: [number, number][] = y > DOOR.top - 10.6 ? [[xl, DOOR.x0 - 3.4], [DOOR.x1 + 3.4, xr]] : [[xl, xr]];
    // Each course is a parabola, so one quadratic curve draws it exactly: the control point is where
    // the tangents at its two ends meet.
    const h = towerHalf(y);
    const yAt = (x: number) => y + bow * (1 - ((x - AX) / h) ** 2);
    for (const [a, b] of segs) {
      const m = (a + b) / 2;
      const yc = yAt(a) + ((-2 * bow * (a - AX)) / (h * h)) * (m - a);
      courses += `M${n2(a)} ${n2(yAt(a))}Q${n2(m)} ${n2(yc)} ${n2(b)} ${n2(yAt(b))}`;
    }
    const yNext = i === 0 ? YB : rows[i - 1];
    for (let k = 0; k < 6; k++) {
      const a = -75 + k * 30 + (i % 2) * 15;
      if (a > 84) continue;
      const x = AX + Math.sin((a * Math.PI) / 180) * towerHalf(y);
      if (x > DOOR.x0 - 3.6 && x < DOOR.x1 + 3.6) continue;
      joints += `M${n2(x)} ${n2(y + 0.4)}V${n2(yNext - 0.4)}`;
    }
  });
  ink += lines(courses, 0.42, INK_) + lines(joints, 0.36, INK_);

  // The cornice, and the shadow it throws on the tower under it.
  ink += solid(poly([pt(L(YT) + 0.2, YT), pt(R(YT) - 0.2, YT), pt(R(YT + 2.8) - 0.3, YT + 2.8), pt(L(YT + 1.6) + 2.4, YT + 1.6)], true), INK_);
  const cor = [pt(AX - 15.8, 62), pt(AX + 15.8, 62), pt(AX + 15.8, YT), pt(AX - 15.8, YT)];
  ink += lines(fill(inPoly(cor), [AX - 16, 61.8, 32, 4.4], 90, 0.9, { r, keep: (x) => x > AX + 6 }), 0.36, INK_);
  ink += lines(`M${AX - 15.2} 63.8H${AX + 15.2}`, 0.38, INK_);
  ink += `<rect x="${AX - 15.8}" y="62" width="31.6" height="4" fill="none" stroke="${INK_}" stroke-width="1"/>`;

  // The flue: out of the right side, up past the egg, under a little cap; its smoke wanders up and off.
  ink += rule(pt(R(70) - 0.4, 69.8), pt(FX + 1.4, 69.8), 2.8);
  const flue = [pt(FX - 1.5, 71.2), pt(FX - 1.3, 35.4), pt(FX + 1.3, 35.4), pt(FX + 1.5, 71.2)];
  ink += lines(fill(inPoly(flue), [FX - 2, 35, 4, 37], 90, 0.75, { r, keep: (x) => x > FX + 0.1 }), 0.34, INK_);
  ink += rule(flue[0], flue[1], 0.6) + rule(flue[2], flue[3], 1.1) + rule(pt(FX - 2, 35.4), pt(FX + 2, 35.4), 0.9);
  ink += solid(poly([pt(FX - 3.8, 33.6), pt(FX, 30.6), pt(FX + 3.8, 33.6), pt(FX + 3.2, 34.2), pt(FX - 3.2, 34.2)], true), INK_);
  const s1: Pt[] = [];
  const s2: Pt[] = [];
  for (let y = 30.2; y >= 10.4; y -= 3) {
    s1.push(pt(smokeX(y) - 0.4, y));
    s2.push(pt(smokeX(y) + 0.8 + Math.sin(y * 0.55) * 1.1, y - 1.4));
  }
  ink += solid(pen(s1, 1.0, { profile: TAPER, min: 0.12, r, steps: 2 }) + pen(s2.slice(1), 0.6, { profile: SWELL, min: 0.1, r, steps: 2 }), INK_);

  // The fire door: an arch into the dark, three flames on a bed of coals, the iron door swung open.
  const arch = [pt(DOOR.x0, DOOR.sill), pt(DOOR.x0, DOOR.top), ...arcPts(AX, DOOR.top, 7.2, 7.2, 180, 360, 10).slice(1, -1), pt(DOOR.x1, DOOR.top), pt(DOOR.x1, DOOR.sill)];
  const flames = [
    [pt(AX - 5.2, 90.2), pt(AX - 6, 86), pt(AX - 3.8, 81.2), pt(AX - 2.8, 85.4), pt(AX - 1.8, 90.2)],
    [pt(AX - 2.6, 90.2), pt(AX - 2.4, 83.4), pt(AX + 0.6, 75.4), pt(AX + 2.4, 82.8), pt(AX + 3.2, 90.2)],
    [pt(AX + 1.8, 90.2), pt(AX + 3, 85), pt(AX + 4.8, 80.4), pt(AX + 5.6, 85.2), pt(AX + 5.2, 90.2)],
  ];
  const flameD = flames.map((f) => poly(spline([...f, f[0]], 3), true)).join('');
  under += wash(flameD, PIGMENT.ochre, 0.85, r, 0.4) + wash(poly([pt(AX - 6, 90.6), pt(AX - 5.2, 86), pt(AX + 5.8, 86), pt(AX + 6.4, 90.6)], true), PIGMENT.oxblood, 0.5, r, 0.3);
  ink += `<path d="${poly(arch, true)}${flameD}" fill="${INK_}" fill-rule="evenodd"/>`;
  let coals = '';
  for (let i = 0; i < 6; i++) coals += poly(arcPts(AX - 5.8 + i * 2.3, 90.3 - (i % 2) * 0.5, 0.95, 0.6, 0, 360, 6), true);
  ink += solid(coals, PAPER, ' opacity="0.9"');
  let vous = '';
  for (let k = 0; k <= 6; k++) {
    const a = ((180 + k * 30) * Math.PI) / 180;
    vous += `M${n2(AX + Math.cos(a) * 7.5)} ${n2(DOOR.top + Math.sin(a) * 7.5)}L${n2(AX + Math.cos(a) * 10.4)} ${n2(DOOR.top + Math.sin(a) * 10.4)}`;
  }
  ink += lines(vous + curve(arcPts(AX, DOOR.top, 10.4, 10.4, 180, 360, 8)), 0.42, INK_);
  ink += stroke(poly(arch.slice(1, -1)), 0.95);
  const leaf = [pt(DOOR.x0 - 0.3, DOOR.top - 5.6), pt(DOOR.x0 - 6.4, DOOR.top - 3.2), pt(DOOR.x0 - 6.4, YB + 2.2), pt(DOOR.x0 - 0.3, YB - 0.4)];
  ink += `<path d="${poly(leaf, true)}" fill="${PAPER}"/>`;
  ink += lines(fill(inPoly(leaf), [DOOR.x0 - 7, DOOR.top - 6, 8, 20], 90, 0.62, { r, jag: 0.08 }), 0.36, INK_);
  ink += stroke(poly(leaf, true), 0.75);
  ink += `<circle cx="${n2(DOOR.x0 - 5.1)}" cy="${n2(DOOR.top + 5)}" r="0.75" fill="${PAPER}" stroke="${INK_}" stroke-width="0.4"/>`;

  // The tower's own outline: heavy on the shadow side.
  ink += rule(pt(L(YB), YB), pt(L(YT), YT), 1.0) + rule(pt(R(YB), YB), pt(R(YT), YT), 2.0);
  return { ink, under };
}

/** The philosophers' egg, sealed at the neck; inside it, black earth, a green stalk and a red stone. */
function philosophersEgg(r: Rand): { ink: string; under: string } {
  let ink = '';
  let under = '';
  const neckL = AX - 2.5;
  const neckR = AX + 2.5;
  // Earth at the bottom: a black heap, the beginning of everything.
  const heap = [eggAt(162), pt(AX - 8, 51.6), pt(AX - 3.4, 49.8), pt(AX + 1, 49.4), pt(AX + 5.4, 50.2), pt(AX + 10, 52), eggAt(18), ...arcPts(EGG.cx, EGG.cy, EGG.rx - 0.7, EGG.bot - 0.7, 18, 162, 7)];
  ink += solid(poly(spline(heap, 3), true), INK_);
  ink += dots(stipple(AX + 1, 49, 8, 1.4, 12, r, 1.2), 0.42, INK_);
  // The stalk: up out of the earth, two leaves to the left, bowed over at the top to carry the fruit.
  const stalk = [pt(AX + 1, 49.8), pt(AX - 0.4, 44), pt(AX - 1.4, 37.6), pt(AX - 0.4, 31.6), pt(AX + 2.4, 28.6), pt(AX + 4.8, 29.2), pt(AX + 5.5, 31.4)];
  ink += solid(pen(stalk, 1.45, { profile: (t) => 1 - t * 0.55, min: 0.5, r, steps: 2 }), INK_);
  const leafShape = (base: Pt, tip: Pt, bulge: number) => {
    const mx = (base.x + tip.x) / 2;
    const my = (base.y + tip.y) / 2;
    const dx = tip.x - base.x;
    const dy = tip.y - base.y;
    const len = Math.hypot(dx, dy);
    const nx = -dy / len;
    const ny = dx / len;
    return { shape: [base, pt(mx + nx * bulge, my + ny * bulge), tip, pt(mx - nx * bulge * 0.6, my - ny * bulge * 0.6)], rib: [base, pt(mx + nx * bulge * 0.15, my + ny * bulge * 0.15), tip] };
  };
  const leaves = [leafShape(pt(AX - 0.5, 44), pt(AX - 10.4, 38.8), 2.8), leafShape(pt(AX - 1.2, 35.6), pt(AX - 8.6, 29.4), -2.2)];
  let leafD = '';
  for (const l of leaves) {
    const s = spline([...l.shape, l.shape[0]], 3);
    leafD += poly(s, true);
    ink += stroke(poly(s, true), 0.7);
    ink += lines(curve(l.rib), 0.32, INK_);
    // The half of each leaf turned from the light, shaded.
    ink += lines(fill(inPoly(s), [Math.min(l.rib[0].x, l.rib[2].x) - 3, Math.min(l.rib[0].y, l.rib[2].y) - 3, Math.abs(l.rib[2].x - l.rib[0].x) + 6, Math.abs(l.rib[2].y - l.rib[0].y) + 6], 60, 0.7, { r, jag: 0.05, keep: (x, y) => (y - l.rib[0].y) * (l.rib[2].x - l.rib[0].x) - (x - l.rib[0].x) * (l.rib[2].y - l.rib[0].y) < 0 }), 0.26, INK_);
  }
  under += wash(leafD + pen(stalk, 1.8, { profile: EVEN, min: 0.8, r, steps: 2 }), PIGMENT.verdigris, 0.8, r, 0.3);

  // The stone, hanging from the bowed stalk like a fruit, and plainly a stone: a red one, round, in its
  // bezel, its edge showing below; the enamel polished, its highlight hard.
  const S = STONE;
  const sr = S.r;
  const face = sr * 0.8;
  ink += rule(pt(S.x, 31.2), pt(S.x + 0.1, S.y - sr + 0.2), 0.9);
  const edge = [...arcPts(S.x, S.y, sr, sr, -25, 160, 12), ...arcPts(S.x + 0.8, S.y + 1.3, sr, sr, 160, -25, 12)];
  ink += solid(poly(edge, true), INK_);
  under += wash(poly(arcPts(S.x, S.y, sr, sr, 0, 360, 18), true), PIGMENT.ochre, 0.55, r, 0.2);
  under += wash(poly(arcPts(S.x, S.y, face, face, 0, 360, 16), true), PIGMENT.oxblood, 0.95, r, 0.15);
  ink += toneLines([S.x - face, S.y - face, face * 2, face * 2], 35, 0.62, (x, y) => {
    const d = Math.hypot(x - S.x, y - S.y);
    if (d > face - 0.3) return 0;
    return smooth(0.35, 1.25, Math.hypot((x - (S.x - 1.8)) / face, (y - (S.y - 2.1)) / face)) * 0.85;
  }, { r, max: 0.5 });
  ink += lines(fill((x, y) => Math.hypot(x - S.x, y - S.y) < sr - 0.2 && Math.hypot(x - S.x, y - S.y) > face + 0.3, [S.x - sr, S.y - sr, sr * 2, sr * 2], 125, 0.75, { r, jag: 0.05, keep: (x, y) => x - S.x + (y - S.y) * 0.8 > -1 }), 0.3, INK_);
  ink += `<path d="${poly(spline([pt(S.x - 3.2, S.y - 1.6), pt(S.x - 2.4, S.y - 3.3), pt(S.x - 0.8, S.y - 3.9), pt(S.x - 1.6, S.y - 2.6), pt(S.x - 2.6, S.y - 1.2), pt(S.x - 3.2, S.y - 1.6)], 2), true)}" fill="${PAPER}"/>`;
  ink += stroke(poly(arcPts(S.x, S.y, face, face, 0, 360, 16), true), 0.5);
  ink += solid(pen(arcPts(S.x, S.y, sr, sr, 150, 420, 12), 1.0, { profile: SWELL, min: 0.4, r, steps: 3 }), INK_);
  // The bud: a second, smaller stone put out from the first, the way a cell buds, pinched at the waist.
  const B = pt(S.x + 6.6, S.y + 6.1);
  const br = 2.6;
  const bf = br * 0.72;
  ink += solid(poly([...arcPts(B.x, B.y, br, br, -30, 150, 8), ...arcPts(B.x + 0.4, B.y + 0.7, br, br, 150, -30, 8)], true), INK_);
  under += wash(poly(arcPts(B.x, B.y, br, br, 0, 360, 10), true), PIGMENT.ochre, 0.55, r, 0.1);
  under += wash(poly(arcPts(B.x, B.y, bf, bf, 0, 360, 10), true), PIGMENT.oxblood, 0.95, r, 0.1);
  ink += lines(fill(inEllipse(B.x, B.y, bf - 0.2, bf - 0.2), [B.x - bf, B.y - bf, bf * 2, bf * 2], 35, 0.55, { r, keep: (x, y) => x - B.x + (y - B.y) > 0.2 }), 0.28, INK_);
  ink += stroke(poly(arcPts(B.x, B.y, bf, bf, 0, 360, 10), true), 0.35);
  ink += stroke(curve(arcPts(B.x, B.y, br, br, 200, 480, 10)), 0.6);
  // The waist where it joins, two short curves.
  ink += stroke(curve([pt(S.x + 3.1, S.y + 5.3), pt(S.x + 3.9, S.y + 5.5), pt(B.x - 2.2, B.y - 1.2)]) + curve([pt(S.x + 5.2, S.y + 3.2), pt(S.x + 5.4, S.y + 4.1), pt(B.x - 1, B.y - 2.4)]), 0.5);

  // The glass: the far side shaded with lines that follow it round, a highlight left bare on the near
  // shoulder, the wall's thickness along the bottom.
  const shadeA = Array.from({ length: 8 }, (_, i) => eggAt(-50 + i * 9));
  const shadeB = Array.from({ length: 8 }, (_, i) => eggAt(-50 + i * 9, 0.84));
  ink += lines(between(shadeA, shadeB, 4, { r, bias: 0.7, wobble: 0.08, span: (u) => [0.06 + u * 0.12, 0.6 - u * 0.12] }), 0.32, INK_);
  ink += lines(curve(Array.from({ length: 6 }, (_, i) => eggAt(203 + i * 7, 0.8))), 0.55, INK_);
  ink += lines(curve(Array.from({ length: 4 }, (_, i) => eggAt(226 + i * 7, 0.66))), 0.34, INK_);
  ink += lines(curve(Array.from({ length: 7 }, (_, i) => eggAt(32 + i * 18, 0.93))), 0.3, INK_);
  // The body, open at the neck, in two strokes: the lit side light, the far side heavy.
  const leftSide = [pt(neckL, 26), ...Array.from({ length: 7 }, (_, i) => eggAt(252 - i * 16)), eggAt(142)];
  const rightSide = [eggAt(142), ...Array.from({ length: 8 }, (_, i) => eggAt(128 - i * 18)), eggAt(-72), pt(neckR, 26)];
  ink += solid(pen(leftSide, 0.8, { profile: (t) => 0.6 + t * 0.4, min: 0.5, r, steps: 2 }) + pen(rightSide, 1.6, { profile: (t) => 0.7 + Math.sin(Math.PI * t) * 0.3, min: 0.5, r, steps: 2 }), INK_);
  // The neck, and the seal of wax over it.
  ink += rule(pt(neckL, 26), pt(neckL + 0.2, 15.8), 0.6) + rule(pt(neckR, 26), pt(neckR - 0.1, 15.8), 0.95);
  ink += lines(`M${n2(neckL + 1.2)} 24.4V16.6`, 0.3, INK_);
  const seal = spline([pt(AX - 4.2, 15.4), pt(AX - 3.8, 13), pt(AX - 1.6, 11.8), pt(AX + 1.8, 11.8), pt(AX + 4, 13.2), pt(AX + 4.2, 15.4), pt(AX + 1.8, 16.4), pt(AX - 1.8, 16.4), pt(AX - 4.2, 15.4)], 2);
  under += wash(poly(seal, true), PIGMENT.oxblood, 0.88, r, 0.2);
  ink += lines(fill(inPoly(seal), [AX - 4.4, 11.6, 9, 5], 0, 0.62, { r, keep: (x, y) => x - AX + y * 0.45 > 9.4 }), 0.34, INK_);
  ink += stroke(poly(seal, true), 0.75);
  ink += lines(`M${AX - 1} 14.1h2`, 0.42, INK_);
  return { ink, under };
}

/** The sand bath the egg sits in, on the cornice: a shallow iron dish seen side on. */
function sandBath(r: Rand): string {
  let ink = '';
  const dish = [pt(AX - 15, 58.6), pt(AX + 15, 58.6), pt(AX + 13.4, 61), pt(AX + 10.6, 62), pt(AX - 10.6, 62), pt(AX - 13.4, 61)];
  ink += `<path d="${poly(dish, true)}" fill="${PAPER}"/>`;
  ink += lines(fill(inPoly(dish), [AX - 16, 58.2, 32, 4], 0, 0.62, { r, jag: 0.06, keep: (x, y) => y > 59.6 || x > AX + 8 }), 0.34, INK_);
  ink += stroke(poly(dish, true), 0.95);
  ink += lines(curve([pt(AX - 11.6, 58.5), pt(AX - 7.6, 57.5), pt(AX - 4.6, 58)]) + curve([pt(AX + 4.8, 58), pt(AX + 8, 57.4), pt(AX + 11.8, 58.5)]), 0.42, INK_);
  ink += dots(stipple(AX, 58, 11, 0.6, 14, r, 1), 0.36, INK_);
  return ink;
}

/** A three-legged stool. */
function stool(): string {
  let ink = rule(pt(240, 85), pt(236.6, 99.6), 1.1) + rule(pt(251.2, 85), pt(254.8, 99.6), 1.3) + rule(pt(245.6, 85), pt(246.4, 98.4), 0.9);
  ink += rule(pt(238.4, 93.2), pt(253.4, 93.4), 0.5);
  ink += solid(poly([pt(238.4, 83.2), pt(252.6, 83.2), pt(252.6, 85.3), pt(238.4, 85.3)], true), INK_);
  return ink;
}

/** An open book in two hands. */
function openBook(near: Pt, far: Pt): string {
  const c = pt((near.x + far.x) / 2 - 1.6, (near.y + far.y) / 2 - 2.3);
  const a = (-24 * Math.PI) / 180;
  const T = (x: number, y: number) => pt(c.x + x * Math.cos(a) - y * Math.sin(a), c.y + x * Math.sin(a) + y * Math.cos(a));
  const pageL = [T(0, -3.8), T(-6, -4.6), T(-6.4, 2.5), T(0, 3.3)];
  const pageR = [T(0, -3.8), T(5.4, -4.8), T(5.6, 2.3), T(0, 3.3)];
  let ink = `<path d="${poly(pageL, true)}${poly(pageR, true)}" fill="${PAPER}" stroke="${INK_}" stroke-width="0.6" stroke-linejoin="round"/>`;
  let text = '';
  for (let i = 0; i < 4; i++) {
    const y = -2.7 + i * 1.35;
    const p = T(-5.2, y - 0.2);
    const q = T(-1, y);
    const p2 = T(1, y);
    const q2 = T(4.6, y - 0.25);
    text += `M${n2(p.x)} ${n2(p.y)}L${n2(q.x)} ${n2(q.y)}M${n2(p2.x)} ${n2(p2.y)}L${n2(q2.x)} ${n2(q2.y)}`;
  }
  ink += lines(text, 0.26, INK_);
  ink += rule(T(0, -3.8), T(0, 3.3), 0.45);
  return ink;
}

/**
 * The banderole: a ribbon that comes out from behind the oval on either side, folds back once and
 * ends in a swallowtail, its turned-over tail shaded. SOLVE ET on the left, COAGULA on the right.
 */
function banderole(r: Rand): string {
  const side = (dir: 1 | -1, word: string) => {
    const X = (x: number) => OV.cx + dir * (x - OV.cx);
    // The tail, behind: from under the end of the band, out and a little down, forked at its end.
    const tailTop = spline([pt(X(436), 99.8), pt(X(466), 101.6), pt(X(500), 98.8)], 2);
    const tailBot = spline([pt(X(436), 111.4), pt(X(468), 113), pt(X(504), 110.4)], 2);
    const notch = pt(X(493), 104.8);
    const tip1 = tailTop[tailTop.length - 1];
    const tip2 = tailBot[tailBot.length - 1];
    let s = `<path d="${poly([...tailTop, notch, ...[...tailBot].reverse()], true)}" fill="${PAPER}"/>`;
    s += lines(between(tailTop, tailBot, 6, { r, wobble: 0.1, span: [0.12, 0.9] }), 0.36, INK_);
    s += stroke(poly(tailTop), 0.75) + stroke(poly(tailBot), 1.05) + stroke(poly([tip1, notch, tip2]), 0.85);
    // The band in front, and the dark little turn where it folds under.
    const top = spline([pt(X(362), 94.8), pt(X(400), 96.8), pt(X(446), 93.8)], 4);
    const bot = spline([pt(X(362), 106.8), pt(X(400), 108.8), pt(X(443.4), 105.6)], 4);
    s += `<path d="${poly([...top, ...[...bot].reverse()], true)}" fill="${PAPER}"/>`;
    s += solid(poly([pt(X(443.4), 105.6), pt(X(446), 93.8), pt(X(450.6), 101.4)], true), INK_);
    s += stroke(poly(top), 0.85) + stroke(poly(bot), 1.25) + stroke(`M${n2(X(446))} 93.8L${n2(X(443.4))} 105.6`, 0.85);
    // A few lines along the band where it curves away from the light.
    s += lines(between(top.slice(0, 8), bot.slice(0, 8), 5, { r, wobble: 0.06, span: (u) => [0, u > 0.6 ? 0.55 : 0] }), 0.28, INK_);
    // The words, in capitals, following the band.
    const cx = X(403);
    s += `<text x="${n2(cx)}" y="104.8" text-anchor="middle" font-family="IM Fell English SC, IM Fell English, serif" font-size="10.4" letter-spacing="1.6" fill="${INK_}" transform="rotate(${n2(dir * 0.4)} ${n2(cx)} 104.8)">${word}</text>`;
    return s;
  };
  return side(-1, 'SOLVE ET') + side(1, 'COAGULA');
}

