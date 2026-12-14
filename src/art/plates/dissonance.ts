import { INK } from '../palette';
import type { Pt, Rand } from '../rough';
import { EVEN, arcPts, between, curve, dots, inPoly, lines, n2, pen, poly, poly1, pt, rowsBetween, smooth, solid, spline, stipple, toneLines, toneRows } from '../ink';
import { posed, sub } from '../motifs';
import { IMG, IMG_B, IMG_R, type PlateDef } from './frame';

/**
 * The Dissonance. A paneled music room. The practitioner is at the harpsichord, hair on end, beating
 * the keys with his fists; its strings are giving way and springing out of the case in coils. The
 * sound goes up in jagged rings, and the wall answers. Twelve masks run along the frieze, the
 * tormentors of the Hermetic books, eleven of them asleep; one has its mouth open, and the
 * answer comes out of it a little sharp, a little louder, and gathers over the far end of the
 * instrument into a second player, bigger than the first, about to strike back. The harmonic ratios
 * on the wall have been knocked crooked on their nail; the tuning fork is on the floor in two pieces.
 */

const PAPER = INK.bone;
const LAC = INK.lacquer;
const VP = pt(100, 110);
const WALL_FOOT = 161;
const DADO = 125;
const FRIEZE_B = 37;
const MASK_Y = 29.2;
const MASK_R = 5;
const MASKS = Array.from({ length: 12 }, (_, i) => IMG.x + IMG.w / 24 + (IMG.w / 12) * i);
const ANGER = 10;
const MOUTH = pt(MASKS[ANGER], MASK_Y + 1.7);

// ── The harpsichord, side on, keys to the left. The far rim is the spine's top edge; the near rim
// follows the bentside, which draws in toward the tail.
const FR = 143;
const KEYS0 = 46;
const CASE0 = 56;
const TAIL = 156;
const CH = 12;
function depth(x: number): number {
  if (x <= 84) return 10;
  const t = Math.min(1, (x - 84) / 68);
  return 2.6 + 7.4 * (1 - t) ** 1.8;
}
const nearRim = (x: number) => FR + depth(x);
const lidEdge = (x: number) => FR - depth(x) * 2.9;
const SRC = pt(108, 146);

// ── The frame on the wall, hung from a nail and knocked crooked.
const FRAME = { x: 25, y: 50, w: 36, h: 27, nail: pt(43, 43.5), tilt: 11 };

/* ───────────── the echo: a figure made of nothing but the answer ───────────── */

interface Cap { a: Pt; b: Pt; ra: number; rb: number }

/** Where the echo sits: over the tail of the instrument, half as big again as the man at the keys. */
const ECHO_HIP = pt(163, 152);
const ECHO = (() => {
  const head = pt(157, 103.5);
  const hr = 6.5;
  // The head in profile, turned toward him: brow, nose, the mouth open, a jaw.
  const face = [pt(160.8, 97.4), pt(157.4, 96.4), pt(154, 97), pt(151.6, 98.8), pt(150.6, 100.8), pt(151, 102), pt(149.8, 103.7), pt(148, 105.7), pt(149.9, 106.2), pt(149.9, 106.9), pt(152.4, 107.8), pt(150.3, 109.3), pt(150.5, 110.7), pt(152.2, 111.8), pt(155.4, 111.3), pt(158, 109.8), pt(161.8, 109.6), pt(163.6, 106), pt(163.6, 101.4), pt(162.6, 98.8)];
  const skull = spline([...face, face[0]], 3);
  const outline = [pt(155.2, 113.4), pt(151.2, 118.6), pt(148.6, 128), pt(149.6, 141), pt(147.6, 153), pt(176.4, 155), pt(176.8, 140), pt(175.2, 127), pt(172.2, 118.4), pt(169.4, 115.4), pt(163.6, 111.8)];
  const body = spline([...outline, outline[0]], 3);
  const C = (ax: number, ay: number, bx: number, by: number, ra: number, rb: number): Cap => ({ a: pt(ax, ay), b: pt(bx, by), ra, rb });
  const limbs: Cap[] = [
    C(158.4, 108.6, 160.6, 115, 2.7, 3.0),
    // The far arm, wound up behind the head.
    C(168.8, 118.6, 177.2, 100.6, 3.5, 3.1),
    C(177.2, 100.6, 170.4, 83.4, 3.1, 2.8),
    C(170.6, 82.6, 169.8, 80.8, 3.8, 3.8),
    // The near arm, coming down on the tail.
    C(152.4, 121, 142.4, 134.4, 3.4, 3.0),
    C(142.4, 134.4, 135, 141.4, 3.0, 2.7),
    C(134.6, 141.9, 133.6, 142.6, 3.6, 3.6),
  ];
  // Hair on end, like his: a shock of it from the brow round to the nape.
  const crown = pt(157.4, 105.2);
  const tips = [12.6, 14.2, 13, 14.6, 12.8, 14, 12.4, 13.4, 11.8, 10.8];
  const swing = [3, -4, 2, -3, 4, -2, 3, -4, 2, 0];
  const hair: Cap[] = tips.map((len, i) => {
    const rad = ((-142 + i * 17 + swing[i]) * Math.PI) / 180;
    return C(crown.x + Math.cos(rad) * 5.8, crown.y + Math.sin(rad) * 5.8, crown.x + Math.cos(rad) * len, crown.y + Math.sin(rad) * len, 1.05, 0.2);
  });
  return { body, skull, limbs, caps: [...limbs, ...hair], head, hr };
})();

/** The echo as a flat shape, for its paper and its wash: head, body, arms, hair. */
function echoShape(color: string, more = ''): string {
  const e = ECHO;
  let thick = '';
  for (const c of e.caps) thick += `<path d="M${n2(c.a.x)} ${n2(c.a.y)}L${n2(c.b.x)} ${n2(c.b.y)}" stroke-width="${n2(c.ra + c.rb)}"/>`;
  return `<g clip-path="url(#§dsecho)"${more}><path d="${poly(e.skull, true)}${poly(e.body, true)}" fill="${color}"/><g fill="none" stroke="${color}" stroke-linecap="round">${thick}</g></g>`;
}

function sdCap(x: number, y: number, c: Cap): number {
  const vx = c.b.x - c.a.x;
  const vy = c.b.y - c.a.y;
  const t = Math.max(0, Math.min(1, ((x - c.a.x) * vx + (y - c.a.y) * vy) / (vx * vx + vy * vy || 1)));
  return Math.hypot(x - (c.a.x + vx * t), y - (c.a.y + vy * t)) - (c.ra + (c.rb - c.ra) * t);
}
const inBody = inPoly(ECHO.body);
function sdPoly(x: number, y: number, pts: Pt[], inside: boolean): number {
  let d = Infinity;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) d = Math.min(d, sdCap(x, y, { a: pts[j], b: pts[i], ra: 0, rb: 0 }));
  return inside ? -d : d;
}
const inSkull = inPoly(ECHO.skull);
const sdHead = (x: number, y: number) => (Math.abs(x - ECHO.head.x) > 12 || Math.abs(y - ECHO.head.y) > 12 ? 9 : sdPoly(x, y, ECHO.skull, inSkull(x, y)));
/** Signed distance to the echo's silhouette: below zero inside. */
function echoSD(x: number, y: number): number {
  if (x < 122 || y < 64 || y > 180) return 99;
  let d = Math.min(sdPoly(x, y, ECHO.body, inBody(x, y)), sdHead(x, y));
  for (const c of ECHO.caps) d = Math.min(d, sdCap(x, y, c));
  return d;
}
/** How much it dissolves: whole down to the waist, gone a little below the instrument's rim. */
const echoFade = (y: number) => 1 - smooth(ECHO_HIP.y - 8, ECHO_HIP.y + 9, y);
/** How much of the echo is at a point. */
const ECHO_EYE = pt(153.2, 102.1);
const inHole = (x: number, y: number) => Math.hypot((x - ECHO_EYE.x) / 1.5, (y - ECHO_EYE.y) / 0.95) < 1;
const echoAt = (x: number, y: number) => (inHole(x, y) ? 0 : smooth(0.9, -1.2, echoSD(x, y)) * echoFade(y));

/** The echo's outline: only where it meets the air, as a jagged thread. */
function echoContour(r: Rand): string {
  const runs: Pt[][] = [];
  const take = (pts: Pt[]) => {
    let run: Pt[] = [];
    let k = 0;
    for (const p of pts) {
      const edge = echoSD(p.x, p.y) > -0.45 && echoFade(p.y) > 0.35;
      if (edge) {
        const n = (k++ % 2 ? 0.38 : -0.38) * (0.7 + r() * 0.6);
        run.push(pt(p.x + n, p.y - n * 0.6));
      } else {
        if (run.length > 2) runs.push(run);
        run = [];
      }
    }
    if (run.length > 2) runs.push(run);
  };
  const ring = (cx: number, cy: number, rx: number, ry: number) => arcPts(cx, cy, rx, ry, 0, 360, Math.round((rx + ry) * 2.4));
  const dense = (pts: Pt[], step: number) => {
    const out: Pt[] = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      const n = Math.max(1, Math.round(Math.hypot(b.x - a.x, b.y - a.y) / step));
      for (let j = 0; j < n; j++) out.push(pt(a.x + ((b.x - a.x) * j) / n, a.y + ((b.y - a.y) * j) / n));
    }
    out.push(pts[pts.length - 1]);
    return out;
  };
  take(dense([...ECHO.skull, ECHO.skull[0]], 1.2));
  take(dense([...ECHO.body, ECHO.body[0]], 1.4));
  for (const c of ECHO.limbs) {
    const vx = c.b.x - c.a.x;
    const vy = c.b.y - c.a.y;
    const len = Math.hypot(vx, vy) || 1;
    const nx = -vy / len;
    const ny = vx / len;
    take(dense([pt(c.a.x + nx * c.ra, c.a.y + ny * c.ra), pt(c.b.x + nx * c.rb, c.b.y + ny * c.rb)], 1.4));
    take(dense([pt(c.a.x - nx * c.ra, c.a.y - ny * c.ra), pt(c.b.x - nx * c.rb, c.b.y - ny * c.rb)], 1.4));
    if (len < 3) take(ring((c.a.x + c.b.x) / 2, (c.a.y + c.b.y) / 2, c.ra, c.ra));
  }
  return runs.map((run) => poly(run)).join('');
}

/* ───────────── strokes whose weight follows a tone ───────────── */

const LEVELS = [0.16, 0.22, 0.3, 0.39, 0.5, 0.62, 0.76, 0.92, 1.1, 1.35, 1.7, 2.1, 2.7];
const n1 = (v: number) => (Math.round(v * 10) / 10).toString();

/** Lines whose width changes along them, gathered into one path per width. */
class Quill {
  private paths: string[] = LEVELS.map(() => '');
  private lvl = -1;
  private run: Pt[] = [];
  private last: Pt | null = null;
  constructor(private readonly min = 0.12) {}
  /** The stroke reaches p, where it should be w wide. */
  to(p: Pt, w: number) {
    if (w < this.min) { this.lift(); this.last = p; return; }
    let l = 0;
    while (l < LEVELS.length - 1 && (LEVELS[l] + LEVELS[l + 1]) / 2 < w) l++;
    if (l !== this.lvl) {
      this.flush();
      this.lvl = l;
      if (this.last) this.run.push(this.last);
    }
    this.run.push(p);
    this.last = p;
  }
  lift() { this.flush(); this.lvl = -1; this.last = null; }
  private flush() {
    if (this.lvl >= 0 && this.run.length > 1) {
      let d = `M${n1(this.run[0].x)} ${n1(this.run[0].y)}`;
      let px = Math.round(this.run[0].x * 10);
      let py = Math.round(this.run[0].y * 10);
      for (let i = 1; i < this.run.length; i++) {
        const qx = Math.round(this.run[i].x * 10);
        const qy = Math.round(this.run[i].y * 10);
        if (qx === px && qy === py) continue;
        d += `l${(qx - px) / 10} ${(qy - py) / 10}`;
        px = qx;
        py = qy;
      }
      this.paths[this.lvl] += d;
    }
    this.run = [];
  }
  print(color: string = LAC, more = ''): string {
    this.lift();
    const body = this.paths.map((d, i) => (d ? `<path d="${d}" stroke-width="${LEVELS[i]}"/>` : '')).join('');
    return body ? `<g fill="none" stroke="${color}" stroke-linecap="round" stroke-linejoin="round"${more}>${body}</g>` : '';
  }
}

/**
 * A ring of sound about `c`, as a jagged line: a triangle wave when it is true, a sawtooth when it
 * is not. Returns the jagged points and the smooth ones they run along.
 */
function jagRing(c: Pt, rad: number, a0: number, a1: number, amp: number | ((p: Pt) => number), wave: number, saw: boolean, r: Rand): { jag: Pt[]; mid: Pt[] } {
  const jag: Pt[] = [];
  const mid: Pt[] = [];
  const dA = (wave / rad) * (180 / Math.PI);
  const at = (deg: number, off: number) => {
    const a = (deg * Math.PI) / 180;
    return pt(c.x + Math.cos(a) * (rad + off), c.y + Math.sin(a) * (rad + off));
  };
  for (let a = a0; a <= a1; a += dA * (0.9 + r() * 0.2)) {
    const k = (typeof amp === 'number' ? amp : amp(at(a, 0))) * (0.75 + r() * 0.5);
    if (saw) {
      jag.push(at(a, -k), at(a + dA * 0.8, k));
    } else {
      jag.push(at(a, -k), at(a + dA * 0.5, k));
    }
    mid.push(at(a, 0), at(a + dA * (saw ? 0.8 : 0.5), 0));
  }
  return { jag, mid };
}

/* ───────────── small things ───────────── */

/** A string that has let go: it springs out of the case along a curve and winds itself up at the end. */
function sprung(s0: Pt, via: Pt, c: Pt, turns: number, rad: number, spin: 1 | -1): Pt[] {
  const pts: Pt[] = [s0, pt((s0.x + via.x) / 2 + (via.y - s0.y) * 0.08 * spin, (s0.y + via.y) / 2), via];
  const a0 = Math.atan2(via.y - c.y, via.x - c.x);
  const steps = Math.ceil(turns * 12);
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const a = a0 + spin * t * turns * Math.PI * 2;
    const rr = rad * (1 - 0.55 * t);
    pts.push(pt(c.x + Math.cos(a) * rr + t * 1.4 * spin, c.y + Math.sin(a) * rr * 0.86 - t * 1.2));
  }
  return pts;
}

/** A turned leg: a baluster, swelling and pinching, shaded on the side away from the window. */
function turnedLeg(x: number, top: number, bottom: number, w: number, r: Rand): string {
  const h = bottom - top;
  const prof: [number, number][] = [[0, 0.62], [0.06, 0.62], [0.08, 0.36], [0.16, 0.42], [0.2, 0.3], [0.42, 0.62], [0.58, 0.34], [0.66, 0.3], [0.7, 0.44], [0.74, 0.26], [0.92, 0.24], [0.96, 0.38], [1, 0.32]];
  const left = prof.map(([t, k]) => pt(x - k * w, top + t * h));
  const right = prof.map(([t, k]) => pt(x + k * w, top + t * h));
  let out = `<path d="${poly([...left, ...[...right].reverse()], true)}" fill="${PAPER}"/>`;
  // Shading that runs down the leg and bunches toward its shadowed side.
  let d = '';
  for (const k of [0.15, 0.45, 0.7]) d += poly(prof.map(([t, kk]) => pt(x + kk * w * k, top + t * h)));
  out += lines(d, 0.3);
  out += lines(poly1(left), 0.42) + lines(poly1(right), 0.9);
  void r;
  return out;
}

export const plate: PlateDef | null = {
  accent: 'oxblood',
  note: { x: IMG_R - 2, y: IMG_B + 14, anchor: 'end', rotate: 1.2 },
  draftNote: '~~An echo.~~ It started it.',
  draw(r: Rand, accent: string) {
    let out = '';

    // ── The answer, worked out first: rings of sound out of the waking mask's mouth, swelling where
    // they make the second player and thinning to nothing elsewhere. Its wash goes down before any ink.
    const answer = new Quill(0.14);
    const answerWash = new Quill(0.5);
    let k = 0;
    for (let rad = 7.2; rad < 150; rad += 2.6, k++) {
      // Out of the mouth every other ring carries, thinning as it spreads; the rest sound only
      // where they make the figure.
      const near = k % 2 === 0 ? 0.34 * (1 - smooth(9, 50, rad)) : 0;
      if (near < 0.05 && rad < 40) continue;
      const ring = jagRing(MOUTH, rad, 8, 172, (q) => (echoAt(q.x, q.y) > 0.15 ? 0.5 : 0.95), 2.2, true, r);
      ring.jag.forEach((p, i) => {
        if (p.y < FRIEZE_B - 1.2 || p.x < IMG.x - 2 || p.x > IMG_R + 2) { answer.lift(); answerWash.lift(); return; }
        const e = echoAt(p.x, p.y);
        const v = Math.max(e, near);
        answer.to(p, v < 0.06 ? 0 : e > near ? 0.14 + e * 1.05 : 0.12 + v * 0.9);
        answerWash.to(ring.mid[i], near > 0.12 && e < 0.1 ? 1.3 : 0);
      });
      answer.lift();
      answerWash.lift();
    }
    out += answerWash.print(accent, ' opacity="0.42"');

    // ── The wall: upright lines, paler toward the window on the left, darker under the frieze and
    // into the right-hand corner. Where the frame hung square the paper is still clean; behind
    // the answer the wall is left pale for it.
    const f = FRAME;
    const inPatch = (x: number, y: number) => x > f.x && x < f.x + f.w && y > f.y && y < f.y + f.h;
    const tiltRad = (f.tilt * Math.PI) / 180;
    const toFrame = (x: number, y: number) => {
      const dx = x - f.nail.x;
      const dy = y - f.nail.y;
      return pt(f.nail.x + dx * Math.cos(-tiltRad) - dy * Math.sin(-tiltRad), f.nail.y + dx * Math.sin(-tiltRad) + dy * Math.cos(-tiltRad));
    };
    const inFrameShadow = (x: number, y: number) => {
      const q = toFrame(x - 1.3, y - 1.7);
      return q.x > f.x && q.x < f.x + f.w && q.y > f.y && q.y < f.y + f.h;
    };
    const lidPoly = [pt(64, FR + 0.5), ...Array.from({ length: 12 }, (_, i) => { const x = 64 + (i / 11) * 88; return pt(x, lidEdge(x)); }), pt(TAIL, FR - 1), pt(TAIL, FR + 0.5)];
    const underLid = inPoly(lidPoly);
    const wallTone = (x: number, y: number) => {
      if (underLid(x, y)) return 0;
      if (echoSD(x, y) < -0.6 && echoFade(y) > 0.99) return 0;
      let v = 0.08 + 0.12 * smooth(20, 186, x) + 0.13 * (1 - smooth(FRIEZE_B, FRIEZE_B + 20, y));
      // Years of lamp smoke round the frame; none at all where it used to hang square.
      v += 0.24 * (1 - smooth(0.5, 11, Math.max(f.x - x, x - f.x - f.w, f.y - y, y - f.y - f.h)));
      if (inPatch(x, y)) v = 0;
      if (inFrameShadow(x, y)) v = Math.max(v, 0.5);
      return v;
    };
    out += toneLines([IMG.x - 1, FRIEZE_B, IMG.w + 2, DADO - FRIEZE_B], 90, 1.7, wallTone, { r: sub(r), wave: 0.09, step: 1.5 });

    // ── The frieze: a cornice, a band in shadow, and twelve masks in roundels. Eleven sleep.
    const friezeTone = (x: number, y: number) => {
      const k = MASKS.reduce((m, cx) => Math.min(m, Math.hypot(x - cx, y - MASK_Y)), 99);
      return k < MASK_R + 0.6 ? 0 : 0.34 + 0.1 * smooth(20, 186, x);
    };
    out += toneRows(rowsBetween(24.6, 34, 1.0, 1.0), IMG.x - 1, IMG_R + 1, friezeTone, { r: sub(r), step: 0.8, wave: 0 });
    out += solid(`M${IMG.x - 1} ${IMG.y}H${IMG_R + 1}V22.6H${IMG.x - 1}Z`);
    out += lines(`M${IMG.x - 1} 23.8H${IMG_R + 1}`, 0.5) + lines(`M${IMG.x - 1} 35H${IMG_R + 1}`, 1.1) + lines(`M${IMG.x - 1} 36.6H${IMG_R + 1}`, 0.4);
    let rings = '';
    let ringFine = '';
    let faces = '';
    let features = '';
    let darks = '';
    MASKS.forEach((cx, i) => {
      const cy = MASK_Y;
      const x = n2(cx);
      rings += `<circle cx="${x}" cy="${cy}" r="${MASK_R}"/>`;
      ringFine += `<circle cx="${x}" cy="${cy}" r="${MASK_R - 0.9}"/>`;
      // The ring's molding, shaded toward the lower right.
      features += `M${n2(cx + (MASK_R - 0.45) * 0.94)} ${n2(cy - (MASK_R - 0.45) * 0.34)}A${MASK_R - 0.45} ${MASK_R - 0.45} 0 0 1 ${n2(cx - (MASK_R - 0.45) * 0.34)} ${n2(cy + (MASK_R - 0.45) * 0.94)}`;
      faces += `<ellipse cx="${x}" cy="${cy + 0.2}" rx="2.5" ry="3.1"/>`;
      if (i === ANGER) {
        // The one awake: brows down, eyes open, the mouth wide.
        features += `M${n2(cx - 1.7)} ${n2(cy - 1.5)}L${n2(cx - 0.35)} ${n2(cy - 0.75)}M${n2(cx + 1.7)} ${n2(cy - 1.5)}L${n2(cx + 0.35)} ${n2(cy - 0.75)}`;
        darks += `M${n2(cx - 0.95)} ${n2(cy - 0.3)}h0.01M${n2(cx + 0.95)} ${n2(cy - 0.3)}h0.01`;
        features += `M${n2(cx - 1.6)} ${n2(cy + 0.4)}q-0.5 1 -0.1 2.2M${n2(cx + 1.6)} ${n2(cy + 0.4)}q0.5 1 0.1 2.2`;
      } else {
        // Closed eyes, a nose, a mouth that has an opinion it is not sharing.
        const m = [0.5, -0.3, 0.1, -0.6, 0.3, 0, -0.4, 0.6, -0.2, 0.2, 0, -0.5][i];
        features += `M${n2(cx - 1.55)} ${n2(cy - 0.45)}q0.6 0.55 1.15 0M${n2(cx + 0.4)} ${n2(cy - 0.45)}q0.6 0.55 1.15 0`;
        features += `M${n2(cx + 0.1)} ${n2(cy - 0.2)}l0.25 1.2l-0.4 0.15`;
        features += `M${n2(cx - 0.75)} ${n2(cy + 1.75)}q0.75 ${n2(m)} 1.5 0`;
      }
    });
    out += `<g fill="${PAPER}">${rings}</g>`;
    out += `<g fill="none" stroke="${LAC}" stroke-width="0.6">${rings}</g><g fill="none" stroke="${LAC}" stroke-width="0.26">${ringFine}</g><g fill="${PAPER}" stroke="${LAC}" stroke-width="0.32">${faces}</g>`;
    out += `<ellipse cx="${n2(MOUTH.x)}" cy="${n2(MOUTH.y)}" rx="0.95" ry="1.15" fill="${LAC}"/>`;
    out += lines(features, 0.3) + dots(darks, 0.55);

    // ── The wainscot: a dado rail, raised panels shaded on the side away from the window, a skirting.
    const stiles = [12, 46, 80, 114, 148, 182];
    const inField = (x: number, y: number) => stiles.some((s, i) => i < stiles.length - 1 && x > s + 4 && x < stiles[i + 1] - 4) && y > 130 && y < 154;
    const caseCover = inPoly([pt(46, FR - 1), pt(TAIL + 0.5, FR - 1), pt(TAIL + 0.5, FR + CH + 0.3), pt(152, nearRim(152) + CH - 0.5), pt(100, nearRim(100) + CH - 0.5), pt(46, nearRim(56) + CH - 0.5)]);
    const wainTone = (x: number, y: number) => {
      if (y < DADO + 2 || y > WALL_FOOT || underLid(x, y) || caseCover(x, y) || (y < 147 && echoSD(x, y) < -0.6)) return 0;
      let v = 0.3 + 0.18 * smooth(20, 186, x);
      if (inField(x, y)) v -= 0.12;
      return v;
    };
    out += toneLines([IMG.x - 1, DADO + 1.5, IMG.w + 2, WALL_FOOT - DADO - 1.5], 90, 1.3, wainTone, { r: sub(r), wave: 0, step: 1 });
    let panels = '';
    let bevelD = '';
    for (const i of [0, 1, 4]) {
      const x0 = stiles[i] + 4;
      const x1 = stiles[i + 1] - 4;
      panels += `M${x0} 130H${x1}V154H${x0}Z`;
      // The bevels: lit along the top and left, in shadow along the bottom and right.
      bevelD += `M${x1 - 2.2} 132.2L${x1} 130M${x0 + 2.2} 151.8L${x0} 154M${x1 - 2.2} 151.8L${x1} 154M${x0 + 2.2} 132.2L${x0} 130`;
      bevelD += `M${x0 + 2.2} 132.2H${x1 - 2.2}V151.8H${x0 + 2.2}Z`;
      for (let y = 132.8; y < 151.6; y += 0.9) bevelD += `M${x1 - 2} ${n2(y)}h1.6`;
      for (let x = x0 + 2.8; x < x1 - 1.6; x += 0.9) bevelD += `M${n2(x)} 152.2v1.4`;
    }
    out += lines(panels, 0.55) + lines(bevelD, 0.26);
    out += lines(`M${IMG.x - 1} ${DADO}H${IMG_R + 1}`, 1.5) + lines(`M${IMG.x - 1} ${DADO + 1.8}H${IMG_R + 1}`, 0.4);
    out += lines(`M${IMG.x - 1} 156.2H${IMG_R + 1}`, 0.6);
    out += lines(`M${IMG.x - 1} ${WALL_FOOT}H${IMG_R + 1}`, 1.2);

    // ── The floor: boards running back to the wall, darker toward the viewer and under things.
    const caseShadow = inPoly([pt(70, 186), pt(150, 184), pt(178, 190), pt(176, 197), pt(90, 197), pt(64, 193)]);
    const benchShadow = inPoly([pt(22, 186), pt(48, 185), pt(62, 192), pt(56, 197), pt(26, 196)]);
    const floorTone = (x: number, y: number) => {
      let v = 0.07 + 0.2 * smooth(WALL_FOOT + 14, IMG_B, y);
      if (caseShadow(x, y)) v = Math.max(v, 0.42 - 0.14 * smooth(150, 178, x));
      if (benchShadow(x, y)) v = Math.max(v, 0.4);
      return v;
    };
    out += toneRows(rowsBetween(WALL_FOOT + 1.2, IMG_B + 1, 1.05, 2.3, sub(r)), IMG.x - 1, IMG_R + 1, floorTone, { r: sub(r), step: 0.8 });
    let boards = '';
    for (let i = -9; i <= 9; i++) {
      const top = VP.x + i * 10;
      const k = (IMG_B + 1 - VP.y) / (WALL_FOOT - VP.y);
      boards += `M${n2(top)} ${WALL_FOOT}L${n2(VP.x + (top - VP.x) * k)} ${IMG_B + 1}`;
    }
    out += lines(boards, 0.3);

    // ── What he played: jagged rings going up out of the instrument, broken, thinning as they go.
    const struck = new Quill(0.12);
    for (let k = 0; k < 9; k++) {
      const rad = 42 + k * 8.6;
      const ring = jagRing(SRC, rad, -112, -26, 0.8, 2.8, false, r);
      let gap = 0;
      ring.jag.forEach((p, i) => {
        if (gap > 0) { gap--; struck.lift(); return; }
        if (r() < 0.04) { gap = 2 + Math.floor(r() * 4); struck.lift(); return; }
        const t = i / ring.jag.length;
        const end = smooth(0, 0.14, t) * (1 - smooth(0.82, 1, t));
        const ok = p.y > FRIEZE_B + 1.5 && echoAt(p.x, p.y) < 0.04;
        struck.to(p, ok ? (0.52 - k * 0.03) * (0.4 + 0.6 * end) : 0);
      });
      struck.lift();
    }
    out += struck.print();

    // ── The diagram of the harmonic numbers, six, eight, nine and twelve, knocked crooked on its nail.
    let fr = '';
    fr += `<path d="M${f.x} ${f.y}h${f.w}v${f.h}h${-f.w}Z" fill="${PAPER}"/>`;
    const ix = f.x + 3.6;
    const iw = f.w - 7.2;
    const base = f.y + f.h - 6.2;
    const nums = [6, 8, 9, 12];
    const at = nums.map((n) => ix + 2 + ((n - 6) / 6) * (iw - 4));
    let arcs = '';
    const arc = (a: number, b: number, hgt: number) => { arcs += `M${n2(at[a])} ${n2(base - 2.2)}A${n2((at[b] - at[a]) / 2)} ${hgt} 0 0 1 ${n2(at[b])} ${n2(base - 2.2)}`; };
    arc(0, 3, 13.5);
    arc(0, 2, 9.2);
    arc(1, 3, 9.2);
    arc(0, 1, 4.6);
    arc(2, 3, 4.6);
    arc(1, 2, 2.4);
    fr += lines(arcs, 0.32);
    fr += nums.map((n, i) => `<text x="${n2(at[i])}" y="${n2(base + 1.4)}" text-anchor="middle" font-family="IM Fell English, serif" font-size="3.4" fill="${LAC}">${n}</text>`).join('');
    // The monochord under them, its string and a bridge at two thirds.
    fr += lines(`M${n2(ix + 1)} ${n2(base + 3.2)}H${n2(ix + iw - 1)}`, 0.35);
    fr += lines(`M${n2(ix + 0.5)} ${n2(base + 4.4)}H${n2(ix + iw - 0.5)}M${n2(ix + 0.5)} ${n2(base + 2.6)}V${n2(base + 4.4)}M${n2(ix + iw - 0.5)} ${n2(base + 2.6)}V${n2(base + 4.4)}`, 0.5);
    fr += solid(poly([pt(at[2] - 0.9, base + 3.2), pt(at[2], base + 1.9), pt(at[2] + 0.9, base + 3.2)], true));
    // The frame itself: a molding, dark on its lower and right sides.
    fr += `<path d="M${f.x - 1.4} ${f.y - 1.4}h${f.w + 2.8}v${f.h + 2.8}h${-f.w - 2.8}ZM${f.x + 1.6} ${f.y + 1.6}v${f.h - 3.2}h${f.w - 3.2}v${-(f.h - 3.2)}Z" fill="${LAC}" fill-rule="evenodd"/>`;
    fr += lines(`M${f.x - 0.2} ${f.y - 0.2}h${f.w + 0.4}v${f.h + 0.4}h${-f.w - 0.4}Z`, 0.3, PAPER);
    out += lines(`M${f.nail.x} ${f.nail.y}L${n2(f.x + 3)} ${f.y - 1.2}`, 0.35) + `<g transform="rotate(${f.tilt} ${f.nail.x} ${f.nail.y})">${lines(`M${f.nail.x} ${f.nail.y}L${f.x + f.w - 3} ${f.y - 1.2}`, 0.35)}${fr}</g>`;
    out += `<circle cx="${f.nail.x}" cy="${f.nail.y}" r="0.75" fill="${LAC}"/>`;

    // ── The harpsichord. The stand first: legs at the back, then the lid, then the case and its keys.
    for (const lx of [69, 108, 149]) out += turnedLeg(lx, FR + CH - 1, 185, 2.2, sub(r));
    out += lines('M68 180H150', 1.0);

    // The lid, propped open: its inside face toward us, a band round its border, a thin tone.
    out += `<path d="${poly(lidPoly, true)}" fill="${PAPER}"/>`;
    // Its shading follows its shape from the hinge out to the free edge, closer near the hinge and
    // toward the tail, where the window reaches it least.
    const hinge = Array.from({ length: 12 }, (_, i) => pt(65 + (i / 11) * 89, FR - 0.7));
    const edge = Array.from({ length: 12 }, (_, i) => { const x = 65 + (i / 11) * 89; return pt(x, lidEdge(x) + 1.6); });
    out += lines(between(hinge, edge, 13, { r: sub(r), bias: 0.72, wobble: 0.12, span: (u) => [0.08 + u * 0.55, 1] }), 0.3);
    const border = Array.from({ length: 12 }, (_, i) => { const x = 68 + (i / 11) * 82; return pt(x, lidEdge(x) + 2.2); });
    out += lines(curve(border) + `M68 ${FR - 1.2}L${n2(border[0].x)} ${n2(border[0].y)}`, 0.3);
    out += solid(pen(lidPoly.slice(1, 13), 1.1, { profile: EVEN, min: 0.6, r }));
    out += lines(curve(lidPoly.slice(1, 13).map((p) => pt(p.x + 0.3, p.y - 1.1))), 0.5);
    out += solid(pen([pt(64, FR), pt(64, lidEdge(64))], 0.9, { profile: EVEN, straight: true, r }));

    // The top of the case: the spine's inner face in shadow, the soundboard, the strings.
    const top = [pt(CASE0, FR), pt(TAIL, FR), ...Array.from({ length: 21 }, (_, i) => { const x = 152 - (i / 20) * (152 - CASE0); return pt(x, nearRim(x)); })];
    out += `<path d="${poly(top, true)}" fill="${PAPER}"/>`;
    const inTop = inPoly(top);
    out += toneLines([CASE0, FR, TAIL - CASE0, 11], 0, 0.75, (x, y) => (inTop(x, y) ? (y < FR + 3.2 ? 0.7 : 0.1 + 0.12 * smooth(60, 150, x)) : 0), { r: sub(r), wave: 0 });
    // The wrestplank and its pins, the nut, then the strings to a bridge that follows the bentside.
    let pins = '';
    let strings = '';
    const bridge: Pt[] = [];
    const snapped = new Set([2, 5, 7]);
    for (let j = 0; j < 11; j++) {
      const y = FR + 1 + j * 0.82;
      const px = 59.4 + (j % 2) * 2.7;
      pins += `M${n2(px)} ${n2(y)}h0.01`;
      let xe = 66;
      while (xe < 152 && depth(xe) > y - FR + 0.9) xe += 1;
      xe -= 2.2;
      bridge.push(pt(xe, y));
      // A snapped string leaves only the stub from its pin to the nut.
      strings += `M${n2(px)} ${n2(y)}L${snapped.has(j) ? 66 : n2(xe + 1.2)} ${n2(y)}`;
    }
    out += lines(strings, 0.2) + dots(pins, 0.55);
    out += lines(`M66 ${FR + 0.6}V${FR + 9.8}`, 0.6);
    out += lines(curve(bridge), 0.7);
    // The rose, gilt once.
    out += `<ellipse cx="118" cy="${FR + 4.6}" rx="3" ry="1.25" fill="none" stroke="${LAC}" stroke-width="0.4"/>` + lines(`M115.6 ${FR + 4.6}h4.8M118 ${FR + 3.5}v2.2M116.4 ${FR + 3.8}l3.2 1.6M116.4 ${FR + 5.4}l3.2 -1.6`, 0.22);

    // The case's near side, the bentside, in black paint with a molding along its top and foot.
    const caseFace = [
      ...Array.from({ length: 21 }, (_, i) => { const x = CASE0 + (i / 20) * (152 - CASE0); return pt(x, nearRim(x)); }),
      pt(TAIL, FR + 0.3), pt(TAIL, FR + 0.3 + CH),
      ...Array.from({ length: 21 }, (_, i) => { const x = 152 - (i / 20) * (152 - CASE0); return pt(x, nearRim(x) + CH); }),
    ];
    out += `<path d="${poly(caseFace, true)}" fill="${PAPER}"/>`;
    const inCase = inPoly(caseFace);
    out += toneLines([CASE0 - 1, FR, TAIL - CASE0 + 2, CH + 11], 90, 1.1, (x, y) => {
      if (!inCase(x, y)) return 0;
      const fromTop = y - nearRim(Math.min(x, 152));
      if (fromTop < 1.9) return 0;
      if (x > 152) return 0.85;
      return 0.52 + 0.3 * smooth(100, 152, x);
    }, { r: sub(r), wave: 0, step: 1.2 });
    out += lines(curve(caseFace.slice(0, 21).map((p) => pt(p.x, p.y + 1.9))), 0.35);
    out += lines(poly1([...caseFace, caseFace[0]]), 0.9);
    out += lines(`M${CASE0} ${FR}H${TAIL}V${FR + 0.3}`, 1.0);

    // The keys, sticking out before the cheek.
    const keyWell = [pt(KEYS0, FR + 6.4), pt(CASE0, FR + 5.6), pt(CASE0, FR + 15.4), pt(KEYS0, FR + 15.4)];
    out += `<path d="${poly(keyWell, true)}" fill="${PAPER}"/>`;
    let keys = '';
    for (let y = FR + 7.2; y < FR + 15.2; y += 0.85) keys += `M${KEYS0 + 0.4} ${n2(y)}H${CASE0 - 0.4}`;
    out += lines(keys, 0.2);
    let sharps = '';
    for (let j = 0; j < 9; j++) if ([0, 1, 3, 4, 5, 7, 8].includes(j)) sharps += `M${KEYS0 + 4.2} ${n2(FR + 7.25 + j * 0.85)}H${CASE0}v0.62H${KEYS0 + 4.2}Z`;
    out += solid(sharps) + lines(`M${KEYS0} ${FR + 6.6}V${FR + 15.2}`, 0.7);
    out += lines(poly1([...keyWell, keyWell[0]]), 0.6);
    // The cheek block under the keys and the key fronts' rail.
    out += solid(poly([pt(KEYS0 - 0.6, FR + 15.2), pt(CASE0, FR + 15.2), pt(CASE0, nearRim(CASE0) + CH), pt(KEYS0 - 0.6, nearRim(CASE0) + CH)], true));

    // The legs before us, and the stretcher.
    for (const lx of [62, 105, 146]) out += turnedLeg(lx, nearRim(lx) + CH - 0.5, 195, 2.5, sub(r));
    out += lines('M62 189H146', 1.2);

    // The prop stick, under the lid for as long as it lasts.
    out += solid(pen([pt(120, nearRim(120) - 0.6), pt(114, lidEdge(114) + 1.4)], 1.0, { profile: EVEN, straight: true, r }));

    // ── The broken strings: out of the case in coils, two hanging over the side.
    let wire = '';
    const strays: [Pt, Pt, Pt, number, number, 1 | -1][] = [
      [pt(136.4, FR + 2.4), pt(126.4, 127.4), pt(120.6, 119.2), 3.0, 5.0, -1],
      [pt(131, FR + 3), pt(133.4, 126.6), pt(138.4, 118.8), 2.4, 3.8, 1],
      [pt(112, FR + 3.6), pt(105.4, 125.6), pt(99.4, 115.6), 3.2, 5.2, -1],
      [pt(97, FR + 5.4), pt(87.6, 132.2), pt(81.4, 124.4), 2.6, 4.2, 1],
      [pt(121.6, FR + 2.8), pt(117, 132), pt(111.4, 126), 2.2, 3.4, 1],
      [pt(84, FR + 7.4), pt(76.4, 135.6), pt(72, 130), 1.8, 2.8, -1],
    ];
    for (const [s0, via, c, turns, rad, spin] of strays) wire += poly1(spline(sprung(s0, via, c, turns, rad, spin), 2));
    wire += curve([pt(90, FR + 7.6), pt(92, nearRim(92) - 0.4), pt(93.4, nearRim(92) + 4), pt(92.6, nearRim(92) + 8.4), pt(94, nearRim(92) + 10.2)]);
    wire += curve([pt(102, FR + 6.6), pt(103.6, nearRim(103) - 0.2), pt(104.4, nearRim(103) + 3.6), pt(106.4, nearRim(103) + 5.2), pt(105.2, nearRim(103) + 3.4)]);
    out += lines(wire, 0.38);

    // ── The bench, and the practitioner on it, beating the keys.
    const seatY = 166.4;
    out += turnedLeg(22, seatY + 1, 186, 1.6, sub(r)) + turnedLeg(45, seatY - 4, 186, 1.6, sub(r));
    out += solid(poly([pt(16, seatY), pt(19, seatY - 6), pt(48, seatY - 6), pt(47, seatY), pt(47, seatY + 2.4), pt(16, seatY + 2.4)], true));
    out += lines(`M19.4 ${seatY - 5.3}H47.4`, 0.35, PAPER);
    out += turnedLeg(19, seatY + 2, 193, 1.8, sub(r)) + turnedLeg(43, seatY + 2, 193, 1.8, sub(r));
    const P = { x: 31, y: 191, h: 84, lean: -18 };
    const who = posed({ x: P.x, y: P.y, h: P.h, face: 1, stance: 'sit', lean: P.lean, hat: 'wild', light: -1, near: [pt(0.17, -0.04), pt(0.15, -0.24)], far: [pt(0.11, 0.04), pt(0.19, 0.14)] }, sub(r));
    out += who.markup;
    // His face: the brow down, the mouth open.
    const hr = P.h * 0.052;
    const tilt = (P.lean * 0.5 * Math.PI) / 180;
    const H = (px: number, py: number) => pt(who.head.x + px * hr * Math.cos(tilt) - py * hr * Math.sin(tilt), who.head.y + px * hr * Math.sin(tilt) + py * hr * Math.cos(tilt));
    out += solid(pen([H(0.12, -0.5), H(0.45, -0.38), H(0.78, -0.18)], 0.95, { profile: (t) => 0.4 + t * 0.6, min: 0.5, r }));
    const mo = H(0.86, 0.6);
    out += `<ellipse cx="${n2(mo.x)}" cy="${n2(mo.y)}" rx="${n2(hr * 0.2)}" ry="${n2(hr * 0.26)}" fill="${LAC}" transform="rotate(${n2(P.lean * 0.5)} ${n2(mo.x)} ${n2(mo.y)})"/>`;
    // The fist, clenched, coming down again; the keys it has just left.
    const fist = who.near;
    const el = pt(fist.x + 1.7, fist.y + 16.8);
    out += lines(curve(arcPts(el.x, el.y, 19.6, 19.6, -124, -104, 6)) + curve(arcPts(el.x, el.y, 22.2, 22.2, -120, -106, 5)), 0.3);
    out += `<ellipse cx="${n2(fist.x)}" cy="${n2(fist.y - 0.3)}" rx="2.35" ry="2.05" fill="${PAPER}" stroke="${LAC}" stroke-width="0.42"/>`;
    out += lines(`M${n2(fist.x - 1.6)} ${n2(fist.y - 1.2)}q0.5 -0.9 1.1 -0.2M${n2(fist.x - 0.5)} ${n2(fist.y - 1.6)}q0.55 -0.8 1.1 0M${n2(fist.x + 0.6)} ${n2(fist.y - 1.5)}q0.5 -0.6 0.9 0.2M${n2(fist.x - 1.9)} ${n2(fist.y + 0.2)}q1.4 0.5 2.6 -0.5`, 0.3);
    const hit = who.far;
    let burst = '';
    for (const a of [-160, -125, -55, -20]) {
      const rad = (a * Math.PI) / 180;
      burst += `M${n2(hit.x + Math.cos(rad) * 2.6)} ${n2(hit.y + Math.sin(rad) * 2.6)}l${n2(Math.cos(rad) * 2.4)} ${n2(Math.sin(rad) * 2.4)}`;
    }
    out += lines(burst, 0.32);

    // ── The answer stands in front of everything: first the room is cut out where it is, then its
    // color, then its ink. It is not there below the rim.
    let cut = 'M110 40H190';
    for (let x = 190; x >= 110; x -= 4) cut += `L${x} ${n2(147.6 + Math.sin(x * 0.45) * 1.4 + Math.sin(x * 0.17) * 1.1)}`;
    out += `<clipPath id="§dsecho"><path d="${cut}Z"/></clipPath>`;
    out += echoShape(PAPER);
    out += echoShape(accent, ' opacity="0.46" transform="translate(0.6 -0.5)"');
    out += answer.print();
    // Its eye is bare paper, with nothing in it, under a brow brought down like his.
    out += `<ellipse cx="${ECHO_EYE.x}" cy="${ECHO_EYE.y}" rx="1.5" ry="0.95" fill="${PAPER}" stroke="${LAC}" stroke-width="0.34" transform="rotate(-12 ${ECHO_EYE.x} ${ECHO_EYE.y})"/>`;
    out += solid(pen([pt(156.4, 99.6), pt(154, 100.2), pt(151.4, 101.2)], 1.05, { profile: (t) => 0.45 + t * 0.55, min: 0.5, r }));
    out += `<g clip-path="url(#§dsecho)">${lines(echoContour(sub(r)), 0.42)}</g>`;

    // ── On the floor: the tuning fork, in two pieces.
    const fb = pt(64, 207.6);
    const fa = (-14 * Math.PI) / 180;
    const F = (along: number, across: number) => pt(fb.x + Math.cos(fa) * along - Math.sin(fa) * across, fb.y + Math.sin(fa) * along + Math.cos(fa) * across);
    const pa = (11 * Math.PI) / 180;
    const pb = pt(fb.x + 31, fb.y + 4.2);
    const Q = (along: number, across: number) => pt(pb.x + Math.cos(pa) * along - Math.sin(pa) * across, pb.y + Math.sin(pa) * along + Math.cos(pa) * across);
    const seg = (a: Pt, b: Pt) => `M${n2(a.x)} ${n2(a.y)}L${n2(b.x)} ${n2(b.y)}`;
    // Their shadows first, thrown away from the window.
    out += lines(seg(F(-10, 1.4), F(-1, 1.6)) + seg(F(1, 3.0), F(22, 2.9)) + seg(F(1, 0.2), F(9.4, 0.2)) + seg(Q(0.6, 1.5), Q(12.4, 1.5)), 1.2, LAC, ' opacity="0.3"');
    let fork = '';
    fork += pen([F(-10, 0), F(-1.4, 0)], 1.5, { profile: EVEN, straight: true, r });
    fork += pen([F(0.8, -1.6), F(-1.0, -1.0), F(-1.6, 0), F(-1.0, 1.0), F(0.8, 1.6)], 1.4, { profile: EVEN, min: 0.8, r });
    fork += pen([F(0.6, -1.6), F(22, -1.55)], 1.35, { profile: EVEN, min: 0.85, straight: true, r });
    fork += pen([F(0.6, 1.6), F(9.2, 1.6)], 1.35, { profile: EVEN, min: 0.9, straight: true, r });
    fork += poly([F(8.9, 0.95), F(9.9, 1.2), F(9.3, 1.6), F(10.2, 1.95), F(8.9, 2.25)], true);
    fork += pen([Q(0.4, 0), Q(12.6, 0)], 1.35, { profile: EVEN, min: 0.85, straight: true, r });
    fork += poly([Q(0.9, -0.65), Q(-0.2, -0.35), Q(0.5, 0), Q(-0.3, 0.3), Q(0.9, 0.65)], true);
    out += solid(fork) + `<circle cx="${n2(F(-10.6, 0).x)}" cy="${n2(F(-10.6, 0).y)}" r="1.25" fill="${LAC}"/>`;
    // The light along the steel.
    out += lines(seg(F(2.4, -1.85), F(20.6, -1.8)) + seg(F(2.4, 1.3), F(8, 1.3)) + seg(Q(2, -0.3), Q(11.6, -0.3)) + seg(F(-8.6, -0.35), F(-2.4, -0.35)), 0.28, PAPER);
    out += dots(stipple(pb.x - 4, pb.y - 1, 3.4, 1.2, 9, sub(r), 1.2), 0.3);

    return out;
  },
};
