import { INK } from '../palette';
import type { Pt, Rand } from '../rough';
import { EVEN, SWELL, TAPER, arcPts, curve, inPoly, lines, n1, n2, noise2, pen, poly, pt, rowsBetween, smooth, solid, spline, toneLines, toneRows } from '../ink';
import { sub } from '../motifs';
import { IMG, IMG_B, IMG_R, PRINT, type PlateDef } from './frame';

/**
 * The Tarnish. An armillary sphere on its turned stand, polished for company and drawn with love:
 * every ring in its place, the scales cut fine, the hour circle at the pole with its pointer. The left
 * half still shines. Across the right half a dark crosshatch has spread like a mould, its edge ragged
 * and still advancing, and the graduations under it can no longer be read. The polishing cloth has been
 * let fall over the edge of the table, clean: nothing came off on it. The spectacles on the table show
 * the instrument small and far away. And the tarnish has gone off the brass onto the table, where it has
 * made the print of a hand, reaching for the foot of the stand.
 */

const DEG = Math.PI / 180;
/** The view: looked down on from 27°, the instrument turned 30° on its stand. */
const EL = 27 * DEG;
const SE = Math.sin(EL);
const CE = Math.cos(EL);
const AZ = 30 * DEG;
/** Where the centre of the sphere falls on the plate. */
const CX = 92;
const CY = 76;
const PAPER = INK.bone;

type V3 = [number, number, number];
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: V3): V3 => mul(a, 1 / Math.hypot(a[0], a[1], a[2]));
/** World: x right, y up, z toward the viewer. VIEW points at the viewer, UP is the plate's up. */
const VIEW: V3 = [0, SE, CE];
const UP: V3 = [0, CE, -SE];
const LIGHT: V3 = unit([-0.55, 0.72, 0.42]);
const HALF: V3 = unit(add(LIGHT, VIEW));
/** The instrument's own frame, turned on its stand. */
const dev = (x: number, y: number, z: number): V3 => [x * Math.cos(AZ) + z * Math.sin(AZ), y, -x * Math.sin(AZ) + z * Math.cos(AZ)];
const scr = (p: V3): Pt => ({ x: CX + p[0], y: CY - (p[1] * CE - p[2] * SE) });
const depth = (p: V3) => dot(p, VIEW);

/* ───────────── the instrument ───────────── */

/** flat: an annulus in its plane; hoop: a strip bent round, its width across the plane; wire: a thin ring; disc; ball. */
type Kind = 'flat' | 'hoop' | 'wire' | 'disc' | 'ball';
interface Ring { kind: Kind; c: V3; n: V3; u: V3; w: V3; r: number; hw: number; occ: boolean; scale?: 'meridian' | 'horizon' | 'ecliptic' | 'equator' | 'dial' }

const LAT = 51.5 * DEG;
const OBL = 23.44 * DEG;
const SPIN = 38 * DEG;
const AXIS = unit(dev(-Math.cos(LAT), Math.sin(LAT), 0));
const MER_N = dev(0, 0, 1);
const B2 = cross(AXIS, MER_N);
const E1 = unit(add(mul(MER_N, Math.cos(SPIN)), mul(B2, Math.sin(SPIN))));
const E2 = cross(AXIS, E1);
const ECL_N = unit(add(mul(AXIS, Math.cos(OBL)), mul(E2, -Math.sin(OBL))));
const ECL_W = cross(ECL_N, E1);
const O: V3 = [0, 0, 0];
const RS = 37.6; // the inner sphere's radius
const DIAL_U = unit(cross(AXIS, [0, 1, 0]));
const DIAL_W = cross(AXIS, DIAL_U);

const RINGS: Ring[] = [
  { kind: 'flat', c: O, n: [0, 1, 0], u: dev(1, 0, 0), w: dev(0, 0, 1), r: 50.6, hw: 3.7, occ: true, scale: 'horizon' },
  { kind: 'flat', c: O, n: MER_N, u: dev(1, 0, 0), w: dev(0, 1, 0), r: 42.5, hw: 2.0, occ: true, scale: 'meridian' },
  { kind: 'hoop', c: O, n: ECL_N, u: E1, w: ECL_W, r: RS + 0.7, hw: 3.1, occ: true, scale: 'ecliptic' },
  { kind: 'hoop', c: O, n: AXIS, u: E1, w: E2, r: RS, hw: 1.7, occ: true, scale: 'equator' },
  { kind: 'hoop', c: O, n: E1, u: AXIS, w: E2, r: RS - 0.7, hw: 0.85, occ: true },
  { kind: 'hoop', c: O, n: E2, u: AXIS, w: E1, r: RS - 0.7, hw: 0.85, occ: true },
  { kind: 'wire', c: mul(AXIS, RS * Math.sin(OBL)), n: AXIS, u: E1, w: E2, r: RS * Math.cos(OBL), hw: 0.4, occ: false },
  { kind: 'wire', c: mul(AXIS, -RS * Math.sin(OBL)), n: AXIS, u: E1, w: E2, r: RS * Math.cos(OBL), hw: 0.4, occ: false },
  { kind: 'wire', c: mul(AXIS, RS * Math.cos(OBL)), n: AXIS, u: E1, w: E2, r: RS * Math.sin(OBL), hw: 0.4, occ: false },
  { kind: 'wire', c: mul(AXIS, -RS * Math.cos(OBL)), n: AXIS, u: E1, w: E2, r: RS * Math.sin(OBL), hw: 0.4, occ: false },
  { kind: 'disc', c: mul(AXIS, 47.4), n: AXIS, u: DIAL_U, w: DIAL_W, r: 5.4, hw: 0, occ: true, scale: 'dial' },
  { kind: 'ball', c: O, n: AXIS, u: E1, w: E2, r: 7.2, hw: 0, occ: true },
];
const BODIES = RINGS.filter((g) => g.occ);

/** Does a ray from (o) along (d) meet ring g beyond tmin? `inset` shrinks the ring a hair, so its own edges survive. */
function meets(g: Ring, ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, tmin: number, inset: number): boolean {
  const [cx, cy, cz] = g.c;
  const [nx, ny, nz] = g.n;
  if (g.kind === 'flat' || g.kind === 'disc') {
    const dn = dx * nx + dy * ny + dz * nz;
    if (Math.abs(dn) < 1e-3) return false;
    const t = ((cx - ox) * nx + (cy - oy) * ny + (cz - oz) * nz) / dn;
    if (t <= tmin) return false;
    const qx = ox + dx * t - cx;
    const qy = oy + dy * t - cy;
    const qz = oz + dz * t - cz;
    const rr = qx * qx + qy * qy + qz * qz;
    const hi = g.r + g.hw - inset;
    if (rr > hi * hi) return false;
    if (g.kind === 'disc') return true;
    const lo = g.r - g.hw + inset;
    return rr >= lo * lo;
  }
  if (g.kind === 'hoop') {
    const Dx = ox - cx;
    const Dy = oy - cy;
    const Dz = oz - cz;
    const Dn = Dx * nx + Dy * ny + Dz * nz;
    const dn = dx * nx + dy * ny + dz * nz;
    const px = Dx - Dn * nx;
    const py = Dy - Dn * ny;
    const pz = Dz - Dn * nz;
    const qx = dx - dn * nx;
    const qy = dy - dn * ny;
    const qz = dz - dn * nz;
    const a = qx * qx + qy * qy + qz * qz;
    if (a < 1e-9) return false;
    const b = 2 * (px * qx + py * qy + pz * qz);
    const c = px * px + py * py + pz * pz - g.r * g.r;
    const disc = b * b - 4 * a * c;
    if (disc < 0) return false;
    const sq = Math.sqrt(disc);
    const lim = g.hw - inset;
    const t1 = (-b - sq) / (2 * a);
    const t2 = (-b + sq) / (2 * a);
    return (t1 > tmin && Math.abs(Dn + t1 * dn) <= lim) || (t2 > tmin && Math.abs(Dn + t2 * dn) <= lim);
  }
  // the ball
  const Dx = ox - cx;
  const Dy = oy - cy;
  const Dz = oz - cz;
  const b = Dx * dx + Dy * dy + Dz * dz;
  const c = Dx * Dx + Dy * Dy + Dz * Dz - (g.r - inset) * (g.r - inset);
  const disc = b * b - c;
  if (disc < 0) return false;
  return -b + Math.sqrt(disc) > tmin;
}

/** Something of the instrument stands between this point and the viewer. */
const hidden = (p: V3) => BODIES.some((g) => meets(g, p[0], p[1], p[2], VIEW[0], VIEW[1], VIEW[2], 0.3, 0.16));
/** Something of the instrument stands between this point and the light. */
const shaded = (p: V3) => BODIES.some((g) => meets(g, p[0], p[1], p[2], LIGHT[0], LIGHT[1], LIGHT[2], 0.6, 0));
/** The farthest along the ray (nearest the viewer) that it meets ring g, or -Infinity. */
function lastHit(g: Ring, ox: number, oy: number, oz: number, dx: number, dy: number, dz: number): number {
  const [cx, cy, cz] = g.c;
  const [nx, ny, nz] = g.n;
  if (g.kind === 'flat' || g.kind === 'disc') {
    const dn = dx * nx + dy * ny + dz * nz;
    if (Math.abs(dn) < 1e-3) return -Infinity;
    const t = ((cx - ox) * nx + (cy - oy) * ny + (cz - oz) * nz) / dn;
    const qx = ox + dx * t - cx;
    const qy = oy + dy * t - cy;
    const qz = oz + dz * t - cz;
    const rr = qx * qx + qy * qy + qz * qz;
    const lo = g.kind === 'disc' ? 0 : g.r - g.hw;
    return rr <= (g.r + g.hw) ** 2 && rr >= lo * lo ? t : -Infinity;
  }
  const Dx = ox - cx;
  const Dy = oy - cy;
  const Dz = oz - cz;
  if (g.kind === 'ball') {
    const b = Dx * dx + Dy * dy + Dz * dz;
    const disc = b * b - (Dx * Dx + Dy * Dy + Dz * Dz - g.r * g.r);
    return disc < 0 ? -Infinity : -b + Math.sqrt(disc);
  }
  const Dn = Dx * nx + Dy * ny + Dz * nz;
  const dn = dx * nx + dy * ny + dz * nz;
  const px = Dx - Dn * nx;
  const py = Dy - Dn * ny;
  const pz = Dz - Dn * nz;
  const qx = dx - dn * nx;
  const qy = dy - dn * ny;
  const qz = dz - dn * nz;
  const a = qx * qx + qy * qy + qz * qz;
  if (a < 1e-9) return -Infinity;
  const b = 2 * (px * qx + py * qy + pz * qz);
  const disc = b * b - 4 * a * (px * px + py * py + pz * pz - g.r * g.r);
  if (disc < 0) return -Infinity;
  const sq = Math.sqrt(disc);
  const t2 = (-b + sq) / (2 * a);
  if (Math.abs(Dn + t2 * dn) <= g.hw) return t2;
  const t1 = (-b - sq) / (2 * a);
  return Math.abs(Dn + t1 * dn) <= g.hw ? t1 : -Infinity;
}

/** The ring whose brass is nearest the viewer at a plate point, or -1 where there is none. */
function brassRing(sx: number, sy: number): number {
  const b = CY - sy;
  const ox = sx - CX;
  const oy = UP[1] * b - VIEW[1] * 300;
  const oz = UP[2] * b - VIEW[2] * 300;
  let best = -1;
  let bestT = -Infinity;
  for (let i = 0; i < RINGS.length; i++) {
    const g = RINGS[i];
    if (!g.occ) continue;
    const t = lastHit(g, ox, oy, oz, VIEW[0], VIEW[1], VIEW[2]);
    if (t > bestT) { bestT = t; best = i; }
  }
  return best;
}

function dirAt(g: Ring, th: number): V3 {
  const c = Math.cos(th);
  const s = Math.sin(th);
  return [g.u[0] * c + g.w[0] * s, g.u[1] * c + g.w[1] * s, g.u[2] * c + g.w[2] * s];
}
/** A point of ring g at angle th, s from -1 to 1 across its width. */
function at(g: Ring, th: number, s: number): V3 {
  const d = dirAt(g, th);
  if (g.kind === 'hoop') return add(add(g.c, mul(d, g.r)), mul(g.n, s * g.hw));
  return add(g.c, mul(d, g.r + s * g.hw));
}
/** The face of ring g that the viewer sees, at angle th. */
function faceAt(g: Ring, th: number): V3 {
  const n = g.kind === 'hoop' || g.kind === 'wire' ? dirAt(g, th) : g.n;
  return dot(n, VIEW) < 0 ? mul(n, -1) : n;
}

/* ───────────── the stand ───────────── */

const YT = -80; // the table top, below the sphere's centre
/** The turned stand's radius at height y: socket, collar, knop, bead, vase, collar, stepped foot. */
function rho(y: number): number {
  if (y > -42.6 || y < YT) return 0;
  if (y > -46) return 3.0;
  if (y > -48.6) return 4.7;
  if (y > -51.2) return 2.3;
  if (y > -57.6) return 2.3 + 2.9 * Math.sin(Math.PI * ((-51.2 - y) / 6.4)) ** 0.8;
  if (y > -59.6) return 2.3;
  if (y > -61.2) return 2.4 + 1.5 * Math.sin(Math.PI * ((-59.6 - y) / 1.6));
  if (y > -71.2) { const t = (-61.2 - y) / 10; return 2.9 + 3.9 * Math.sin(Math.PI * t ** 1.6) ** 0.9; }
  if (y > -73) return 7.4;
  if (y > -74.6) return 9.6;
  if (y > -78) return 10 + 6.6 * ((-74.6 - y) / 3.4) ** 0.55;
  return 16.8;
}
/** The stand's outline, row by row on the plate: half its width at each screen y. */
const STAND_ROWS: { y0: number; step: number; half: number[] } = (() => {
  const y0 = CY + 41 * CE;
  const step = 0.2;
  const half: number[] = [];
  for (let sy = y0; sy < CY - YT * CE + 17 * SE + 1; sy += step) {
    let best = 0;
    for (let y = -42.6; y >= YT; y -= 0.2) {
      const rr = rho(y);
      if (!rr) continue;
      const yc = CY - y * CE;
      const dy = (sy - yc) / (rr * SE);
      if (Math.abs(dy) <= 1) best = Math.max(best, rr * Math.sqrt(1 - dy * dy));
    }
    half.push(best);
  }
  return { y0, step, half };
})();
const standHalf = (sy: number) => {
  const i = Math.round((sy - STAND_ROWS.y0) / STAND_ROWS.step);
  return i < 0 || i >= STAND_ROWS.half.length ? 0 : STAND_ROWS.half[i];
};
const inStand = (sx: number, sy: number) => Math.abs(sx - CX) < standHalf(sy);

/* ───────────── strokes of many weights, printed as few paths ───────────── */

const CUTS = [0.14, 0.19, 0.25, 0.32, 0.4, 0.5, 0.62, 0.76, 0.92, 1.1, 1.32] as const;
class Burin {
  private d: string[] = CUTS.map(() => '');
  private run: Pt[] = [];
  private cls = -1;
  to(p: Pt, w: number) {
    if (w < 0.11) { this.lift(); return; }
    let c = 0;
    while (c < CUTS.length - 1 && (CUTS[c] + CUTS[c + 1]) / 2 < w) c++;
    if (c !== this.cls) {
      const last = this.run[this.run.length - 1];
      this.flush();
      if (last) this.run.push(last);
      this.cls = c;
    }
    this.run.push(p);
  }
  lift() { this.flush(); this.cls = -1; }
  seg(a: Pt, b: Pt, w: number) { this.lift(); this.to(a, w); this.to(b, w); this.lift(); }
  private flush() {
    if (this.cls >= 0 && this.run.length > 1) this.d[this.cls] += thinPoly(this.run);
    this.run = [];
  }
  print(color = 'currentColor'): string {
    this.lift();
    const body = this.d.map((d, c) => (d ? `<path d="${d}" stroke-width="${CUTS[c]}"/>` : '')).join('');
    return body ? `<g fill="none" stroke="${color}" stroke-linecap="round" stroke-linejoin="round">${body}</g>` : '';
  }
}

/** A polyline at one decimal, dropping the points a straight run does not need. */
function thinPoly(pts: Pt[], tol = 0.07): string {
  let d = '';
  let last = '';
  thinPts(pts, tol).forEach((p, i) => {
    const s = `${n1(p.x)} ${n1(p.y)}`;
    if (s === last) return;
    d += `${i ? 'L' : 'M'}${s}`;
    last = s;
  });
  return d;
}

/** The points of a polyline that a straight run between its neighbours would not pass within `tol` of. */
function thinPts(pts: Pt[], tol: number): Pt[] {
  if (pts.length < 3) return pts;
  const keep: Pt[] = [pts[0]];
  let k = 0; // the index of the last point kept
  for (let i = 1; i < pts.length - 1; i++) {
    const a = pts[k];
    const b = pts[i + 1];
    // the run from the last kept point to the next must pass near every point skipped since
    const vx = b.x - a.x;
    const vy = b.y - a.y;
    const len = Math.hypot(vx, vy) || 1;
    let worst = 0;
    for (let j = k + 1; j <= i; j++) worst = Math.max(worst, Math.abs((pts[j].x - a.x) * vy - (pts[j].y - a.y) * vx) / len);
    if (worst > tol) { keep.push(pts[i]); k = i; }
  }
  keep.push(pts[pts.length - 1]);
  return keep;
}

/** A closed outline at one decimal: for washes, which are laid loosely anyway. */
const ring1 = (pts: Pt[]) => `M${pts.map((p) => `${n1(p.x)} ${n1(p.y)}`).join('L')}Z`;

/* ───────────── the plate ───────────── */

export const plate: PlateDef | null = {
  accent: 'gilt',
  draftNote: 'Not my hand. I compared.',
  note: { x: IMG.x + 3, y: IMG_B + 14, rotate: -1.2 },
  over() {
    // A pencil arrow from the margin note up across the table's edge to the print, added afterward.
    const via = [pt(IMG.x + 72.8, IMG_B + 9.2), pt(103.5, 222.6), pt(117.4, 199.6), pt(126.4, 167.8)];
    const b = via[3];
    const back = unit([via[2].x - b.x, via[2].y - b.y, 0]);
    const barb = (a: number) => pt(b.x + 2.8 * (back[0] * Math.cos(a) - back[1] * Math.sin(a)), b.y + 2.8 * (back[0] * Math.sin(a) + back[1] * Math.cos(a)));
    const h0 = barb(0.66);
    const h1 = barb(-0.66);
    const head = `M${n2(h0.x)} ${n2(h0.y)}L${n2(b.x)} ${n2(b.y)}L${n2(h1.x)} ${n2(h1.y)}`;
    return `<g opacity="0.8">${lines(curve(via) + head, 0.5, '#5a3d26')}</g>`;
  },
  draw(r: Rand, accent: string) {
    let out = '';
    const nzA = noise2(Math.floor(r() * 1e6), 15);
    const nzB = noise2(Math.floor(r() * 1e6), 5.5);
    const nzC = noise2(Math.floor(r() * 1e6), 2.4);
    const grain = noise2(Math.floor(r() * 1e6), 7);

    // The tarnish, across the plate: 0 where the brass is bright, 1 where it is lost. Its front is
    // ragged and lobed, and spores of it have gone on ahead.
    // It is further on low down, where it came up from the table, and it has crept further along some
    // rings than others.
    const front = (y: number) => 99 + (CY - y) * 0.1 + 6 * Math.sin(y * 0.055 + 0.6) + 12 * (nzA(3, y) - 0.5);
    const frontAt = (x: number, y: number) => front(y) + 15 * (nzA(x, y) - 0.5) + 6 * (nzB(x, y) - 0.5);
    const OFFS = [-7, 5, -11, 1, 7, -4, 3, -6, 4, 0, 0, 0];
    const OFF = new Map<Ring, number>(RINGS.map((g, i) => [g, OFFS[i]]));
    const tarn = (x: number, y: number, off = 0, spores = true) => {
      const f = frontAt(x, y) + off;
      let t = smooth(f - 2, f + 9, x);
      if (spores && x < f && x > f - 26) {
        const s = nzC(x, y);
        if (s > 0.7) t = Math.max(t, smooth(0.7, 0.8, s) * 0.9 * smooth(f - 26, f - 6, x));
      }
      return t;
    };
    // Pits: little places where the mould has not yet closed over the metal.
    const pit = (x: number, y: number) => nzC(x * 1.7 + 40, y * 1.7) > 0.76;

    // ── The wall: upright lines, bare about the instrument, closing toward the corners and darker on
    // the right, away from the window.
    const yBack = CY - (YT * CE - -46 * SE);
    const yFront = CY - (YT * CE - 52 * SE);
    // The polishing cloth's heap on the table, at the right, drawn last; the table needs its outline.
    const yF = yFront;
    const lying = [pt(144, yF - 1.6), pt(148.5, yF - 5), pt(154.5, yF - 6.6), pt(160, yF - 4.4), pt(165.5, yF - 7.2), pt(172, yF - 5.2), pt(178.5, yF - 6.8), pt(185, yF - 4.2), pt(195, yF - 3.4)];
    const lyingLine = spline(lying, 3);
    const lyingTop = (x: number) => {
      let i = 1;
      while (i < lyingLine.length - 1 && lyingLine[i].x < x) i++;
      const a = lyingLine[i - 1];
      const b = lyingLine[i];
      return a.y + ((b.y - a.y) * (x - a.x)) / (b.x - a.x || 1);
    };
    // Each line keeps one width and simply stops short of the instrument, the stops staggered, as an
    // engraver lets a vignette fade.
    const wall = new Burin();
    for (let x = IMG.x + 0.5; x < IMG_R; x += 1.8 * (0.94 + r() * 0.12)) {
      const w = 1.4 * (0.22 + 0.16 * smooth(90, 186, x)) * (1 - 0.25 * smooth(64, 24, x));
      const cut = 1.04 + (r() - 0.5) * 0.12;
      let y0 = -1;
      for (let y = IMG.y - 1; y <= yBack + 0.5; y += 0.5) {
        // the bright side throws its light farther than the tarnished side
        const rx = x < CX ? 64 : 56;
        const d = Math.hypot((x - CX + 2) / rx, (y - CY + 3) / 52) + 0.07 * (nzA(x * 2.5, y * 2.5) - 0.5);
        const outside = d > cut && y < yBack;
        if (outside && y0 < 0) y0 = y;
        if (!outside && y0 >= 0) {
          if (y - y0 > 1) wall.seg(pt(x, y0), pt(x, Math.min(y, yBack)), w);
          y0 = -1;
        }
      }
    }
    out += wall.print();

    // ── The table: its top in level rows opening toward the viewer, a moulded edge, the apron, and the
    // dark under it. The stand's shadow falls back and to the right.
    const tableAt = (sx: number, sy: number): V3 => [sx - CX, YT, (YT * CE - (CY - sy)) / SE];
    const standShadow = (p: V3) => {
      for (let t = 1; t < 60; t += 1.4) {
        const y = p[1] + LIGHT[1] * t;
        if (y > -42) break;
        const rr = rho(y);
        if (rr && Math.hypot(p[0] + LIGHT[0] * t, p[2] + LIGHT[2] * t) < rr) return true;
      }
      return false;
    };

    // The hand, in its own frame on the table: u runs along the fingers, v across, the thumb at -v. It
    // lies at a slant, reaching back and to the left, so neither its length nor its breadth is lost to
    // the table's foreshortening.
    const HC = [41, 25];
    const HS = 1.55;
    const hu = unit([-0.74, 0, -0.67]);
    const hv: [number, number] = [-hu[2], hu[0]];
    const handLocal = (sx: number, sy: number) => {
      const p = tableAt(sx, sy);
      const dx = p[0] - HC[0];
      const dz = p[2] - HC[1];
      return { u: (dx * hu[0] + dz * hu[2]) / HS, v: (dx * hv[0] + dz * hv[1]) / HS, p };
    };
    const capsule = (u: number, v: number, u0: number, v0: number, ang: number, len: number, rad0: number) => {
      const du = Math.cos(ang * DEG);
      const dv = Math.sin(ang * DEG);
      const t = Math.max(0, Math.min(len, (u - u0) * du + (v - v0) * dv));
      return { d: Math.hypot(u - u0 - du * t, v - v0 - dv * t) - rad0, t: t / len };
    };
    const fingers: [number, number, number, number, number][] = [[5, -5.5, -11, 9.2, 1.82], [5.8, -1.85, -3.5, 11.2, 1.9], [5.6, 1.8, 4, 10.4, 1.86], [4.4, 5.2, 13, 8.2, 1.68]];
    /** The tendril of tarnish from the foot of the stand to the longest finger's tip. */
    const tendril = (u: number, v: number, sx: number, sy: number) => {
      const c = capsule(u, v, 16.2, -2.3 + Math.sin(u * 1.1) * 0.35, -6, 5.2, 0.38 + 0.4 * nzB(sx * 2.4, sy * 2.4));
      return c.d < 0;
    };
    /** The print's darkness at a plate point: the pads darkest, the palm's hollow paler, a darker rim. */
    const handTone = (sx: number, sy: number) => {
      const { u, v, p } = handLocal(sx, sy);
      if (u < -11 || u > 23 || Math.abs(v) > 15 || Math.hypot(p[0], p[2]) < 17.1) return 0;
      const wob = 0.28 * (nzC(sx * 2.2, sy * 2.2) - 0.5);
      let best = 0;
      const pd = ((u + 1.2) / 7.6) ** 2 + (Math.abs(v) / 7.4) ** 3.2;
      if (pd < 1 + wob) best = pd > 0.82 + wob ? 0.95 : 0.84 - 0.34 * smooth(0.6, 0.05, pd) * smooth(-6.5, 0, u);
      for (const [u0, v0, ang, len, w] of fingers) {
        const c = capsule(u, v, u0, v0, ang, len, w);
        if (c.d < wob) best = Math.max(best, c.d > wob - 0.55 ? 0.95 : c.t > 0.66 ? 0.92 : 0.72);
      }
      const th = capsule(u, v, -3.2, -6.6, -54, 8.6, 1.95);
      if (th.d < wob) best = Math.max(best, th.d > wob - 0.55 ? 0.95 : th.t > 0.5 ? 0.9 : 0.74);
      if (!best && tendril(u, v, sx, sy)) best = 0.7;
      return best ? Math.round(best * (0.93 + 0.1 * (nzB(sx * 1.6, sy * 1.6) - 0.5)) * 8) / 8 : 0;
    };

    const topTone = (x: number, y: number) => {
      if (y < yBack || y > yFront) return 0;
      if (inStand(x, y)) return 0;
      const p = tableAt(x, y);
      let v = 0.13 + 0.12 * smooth(20, 186, x) + 0.12 * (1 - smooth(yBack, yBack + 12, y));
      v *= 0.9 + 0.2 * grain(x * 0.35, y * 2.2);
      if (x > CX - 20 && x < CX + 52 && standShadow(p)) v = Math.max(v, 0.6);
      // the cloth heap throws a little shadow back onto the wood behind it
      if (x > 147) {
        const top = lyingTop(x);
        if (y < top + 0.4 && y > top - 5.2) v = Math.max(v, 0.56 * smooth(top - 5.2, top - 0.9, y) * smooth(147, 158, x));
      }
      // the print lies on the wood, and the wood's lines give way to it
      if (x > 100 && x < 160 && y > 140 && handTone(x, y) > 0.05) v *= 0.2;
      return v;
    };
    out += toneRows(rowsBetween(yBack + 0.6, yFront - 0.4, 1.12, 1.95, sub(r)), IMG.x - 1, IMG_R + 1, topTone, { r: sub(r), step: 0.9, wave: 0.12 });
    // The stand's shadow, deepened with a second set of strokes laid along it.
    out += toneLines([CX - 12, yBack, 62, yFront - yBack - 8], -17, 0.92, (x, y) => (y > yBack + 0.8 && !inStand(x, y) && standShadow(tableAt(x, y)) ? 0.62 : 0), { r: sub(r), step: 0.6, max: 0.5, wave: 0.05 });
    // The back edge where the top meets the wall, and the front edge, moulded.
    out += lines(`M${IMG.x - 1} ${n2(yBack)}H${IMG_R + 1}`, 0.5);
    out += lines(`M${IMG.x - 1} ${n2(yFront)}H${IMG_R + 1}`, 1.25, PRINT);
    out += toneRows(rowsBetween(yFront + 1.4, yFront + 5.2, 0.62, 0.62), IMG.x - 1, IMG_R + 1, (x, y) => 0.25 + 0.6 * smooth(yFront + 1.5, yFront + 5, y), { r: sub(r), step: 0.9 });
    out += lines(`M${IMG.x - 1} ${n2(yFront + 5.6)}H${IMG_R + 1}`, 0.9, PRINT);
    const apronB = yFront + 20;
    out += toneLines([IMG.x - 1, yFront + 6, IMG.w + 2, apronB - yFront - 6], 90, 1.6, (x) => 0.42 + 0.16 * smooth(30, 186, x), { r: sub(r), wave: 0.04 });
    out += lines(`M${IMG.x - 1} ${n2(apronB)}H${IMG_R + 1}`, 1.1, PRINT);
    out += toneRows(rowsBetween(apronB + 1, IMG_B + 1, 1.12, 1.12), IMG.x - 1, IMG_R + 1, (x, y) => 0.74 + 0.12 * smooth(apronB, IMG_B, y), { r: sub(r), step: 1.6 });
    // A turned leg at the left, coming down out of the dark.
    const legX = 27;
    const leg = [pt(legX - 4.6, apronB), pt(legX - 3.2, apronB + 6), pt(legX - 4.4, apronB + 11), pt(legX - 2.6, apronB + 18), pt(legX - 2.2, IMG_B + 1), pt(legX + 2.2, IMG_B + 1), pt(legX + 2.6, apronB + 18), pt(legX + 4.4, apronB + 11), pt(legX + 3.2, apronB + 6), pt(legX + 4.6, apronB)];
    out += `<path d="${poly(leg, true)}" fill="${PAPER}"/>`;
    out += toneLines([legX - 6, apronB, 12, IMG_B - apronB + 1], 90, 0.7, (x, y) => (inPoly(leg)(x, y) ? 0.25 + 0.6 * smooth(legX - 2, legX + 4, x) : 0), { r: sub(r) });
    out += solid(pen(leg.slice(0, 5), 0.5, { profile: EVEN, r }) + pen(leg.slice(5), 0.9, { profile: EVEN, r }));

    // ── The gilt, laid first under the ink: thin, on the brass that still shines. It stops where the
    // tarnish has come.
    const edge: Pt[] = [];
    for (let y = IMG.y - 1; y <= yFront + 1; y += 1.5) {
      let x = 36;
      while (x < IMG_R + 2 && smooth(frontAt(x, y) - 2, frontAt(x, y) + 9, x) < 0.25) x += 0.6;
      edge.push(pt(x, y));
    }
    out += `<clipPath id="§diwash"><path d="${ring1([pt(IMG.x, IMG.y - 1), ...edge, pt(IMG.x, yFront + 1)])}"/></clipPath>`;
    let wash = '';
    for (const g of RINGS) {
      if (g.kind === 'ball' || g.kind === 'wire') continue;
      const n = Math.max(16, Math.round((g.r * Math.PI * 2) / 4.4));
      if (g.kind === 'disc') {
        wash += `<path d="${ring1(Array.from({ length: n }, (_, i) => scr(at(g, (i / n) * Math.PI * 2, 1))))}"/>`;
        continue;
      }
      // only the arcs that come near the bright side: the clip takes care of the edge
      const reach = Math.max(...edge.map((p) => p.x)) + 4;
      let runA: Pt[] = [];
      let runB: Pt[] = [];
      const flushWash = () => {
        if (runA.length > 1) wash += `<path d="${ring1([...runA, ...runB.reverse()])}"/>`;
        runA = [];
        runB = [];
      };
      for (let i = 0; i <= n; i++) {
        const th = (i / n) * Math.PI * 2;
        const a = scr(at(g, th, -1.1));
        const b = scr(at(g, th, 1.1));
        if (Math.min(a.x, b.x) < reach) { runA.push(a); runB.push(b); }
        else flushWash();
      }
      flushWash();
    }
    out += `<g clip-path="url(#§diwash)" fill="${accent}" opacity="0.5">${wash}</g>`;

    // Glints: where a hoop turns its face to the light, the brass is left bare paper.
    let glint = '';
    for (const g of RINGS) {
      if (g.kind !== 'hoop') continue;
      const n = Math.round((g.r * Math.PI * 2) / 1.2);
      let run: Pt[] = [];
      const flush = () => { if (run.length > 2) glint += curve(thinPts(run, 0.08)); run = []; };
      for (let i = 0; i <= n; i++) {
        const th = (i / n) * Math.PI * 2;
        const p = at(g, th, 0);
        const q = scr(p);
        const spec = Math.max(0, dot(faceAt(g, th), HALF)) ** 18;
        if (spec > 0.45 && tarn(q.x, q.y, OFF.get(g)) < 0.05 && !hidden(p)) run.push(q);
        else flush();
      }
      flush();
    }
    // and on the flat faces, the window's reflection, laid across them as bare streaks
    for (const [g, a0, a1] of [[RINGS[1], 146, 163], [RINGS[1], 168, 174], [RINGS[0], 196, 214], [RINGS[0], 218, 223]] as const) {
      glint += curve(Array.from({ length: 6 }, (_, i) => scr(at(g, (a0 + ((a1 - a0) * i) / 5) * DEG, 0.05))));
    }
    out += lines(glint, 1.5, PAPER, ' opacity="0.95"');

    // ── The rings in ink: their edges, the shading that runs along them, and their scales.
    const ink = new Burin();
    const hatch = new Burin();
    const ticks = new Burin();
    const centre = depth(O);
    const toneAt = (g: Ring, th: number, p: V3): number => {
      const q = scr(p);
      const t = tarn(q.x, q.y, OFF.get(g));
      let v = 0;
      if (g.kind === 'hoop') {
        const f = faceAt(g, th);
        const lam = Math.max(0, dot(f, LIGHT));
        const spec = Math.max(0, dot(f, HALF)) ** 18;
        v = 0.1 + 0.62 * (1 - lam) ** 1.3;
        if (spec > 0.3) v *= 0.2;
      }
      // Under the tarnish the lines along the band darken, but never close up: the crosshatch does that.
      return Math.max(v * (1 - t * 0.5), t * (pit(q.x, q.y) ? 0.1 : 0.56));
    };
    for (const g of RINGS) {
      if (g.kind === 'ball') continue;
      const n = Math.max(30, Math.round((g.r * Math.PI * 2) / 1.5));
      const sides = g.kind === 'wire' ? [0] : g.kind === 'disc' ? [1] : [-1, 1];
      // Edges: heavier on the near half and away from the light, light and thin through the sphere.
      for (const s of sides) {
        for (let i = 0; i <= n; i++) {
          const th = (i / n) * Math.PI * 2;
          const p = at(g, th, s);
          if (hidden(p)) { ink.lift(); continue; }
          const q = scr(p);
          const near = depth(p) > centre;
          const lam = Math.max(0, dot(faceAt(g, th), LIGHT));
          let w = (near ? 0.5 : 0.3) * (0.8 + 0.7 * (1 - lam));
          if (g.kind === 'wire') w *= 1.1;
          w *= 1 + 0.12 * tarn(q.x, q.y, OFF.get(g));
          ink.to(q, w);
        }
        ink.lift();
      }
      if (g.kind === 'wire' || g.kind === 'disc') continue;
      // Lines along the band: shading on the hoops, and on every band the tarnish.
      const across = Math.max(1, Math.round((g.hw * 2) / (g.kind === 'flat' ? 1.4 : 1.05)) - 1);
      for (let k = 1; k <= across; k++) {
        const s = -1 + (2 * k) / (across + 1);
        for (let i = 0; i <= n; i++) {
          const th = (i / n) * Math.PI * 2;
          const p = at(g, th, s);
          if (hidden(p)) { hatch.lift(); continue; }
          const v = toneAt(g, th, p);
          hatch.to(scr(p), v > 0.17 ? v * 0.8 : 0);
        }
        hatch.lift();
      }
    }
    // The scales. Each graduation is cut only where the brass still shines; under the tarnish they
    // thin, break and are gone.
    const cut = (g: Ring, th: number, s0: number, s1: number, w: number) => {
      const m = at(g, th, (s0 + s1) / 2);
      if (hidden(m)) return;
      const qm = scr(m);
      const t = tarn(qm.x, qm.y, OFF.get(g));
      if (t > 0.42 || (t > 0.1 && nzC(qm.x * 3, qm.y * 3) < (t - 0.1) * 2.6)) return;
      ticks.seg(scr(at(g, th, s0)), scr(at(g, th, s1)), w * (1 - t * 0.5));
    };
    const rad = (d: number) => d * DEG;
    const [horizon, meridian, ecliptic, equator] = RINGS;
    for (let d = 0; d < 360; d += 2) cut(meridian, rad(d), 1, d % 10 === 0 ? 0.1 : 0.55, d % 10 === 0 ? 0.32 : 0.22);
    for (let d = 0; d < 360; d += 5) {
      cut(horizon, rad(d), 1, d % 10 === 0 ? 0.42 : 0.66, d % 10 === 0 ? 0.32 : 0.24);
      if (d % 30 === 0) cut(horizon, rad(d), 0.3, -1, 0.34);
      else if (d % 10 === 0) cut(horizon, rad(d), -0.55, -1, 0.22);
      cut(ecliptic, rad(d), d % 30 === 0 ? -1 : 0.42, 1, d % 30 === 0 ? 0.36 : 0.22);
      if (d % 15 === 0) cut(equator, rad(d), -1, 1, 0.3);
    }
    for (const [g, s] of [[horizon, 0.3], [horizon, -0.3], [ecliptic, 0.42]] as const) {
      const n = Math.round((g.r * Math.PI * 2) / 1.5);
      for (let i = 0; i <= n; i++) {
        const th = (i / n) * Math.PI * 2;
        const p = at(g, th, s);
        const q = scr(p);
        if (hidden(p) || tarn(q.x, q.y, OFF.get(g)) > 0.45) { ticks.lift(); continue; }
        ticks.to(q, 0.24);
      }
      ticks.lift();
    }
    const dial = RINGS[10];
    for (let h = 0; h < 24; h++) cut(dial, (h / 24) * Math.PI * 2, 1, h % 6 === 0 ? 0.55 : 0.78, h % 6 === 0 ? 0.3 : 0.2);
    // The axis through the poles.
    for (let k = -46.5; k <= 49.2; k += 0.8) {
      const p = mul(AXIS, k);
      if (hidden(p)) { ink.lift(); continue; }
      const q = scr(p);
      ink.to(q, (k > 0 ? 0.7 : 0.6) * (1 + 0.5 * tarn(q.x, q.y)));
    }
    ink.lift();
    out += hatch.print();
    out += ticks.print();
    out += ink.print();

    // The pointer on the hour circle, the knob on the axis and the pins at the poles.
    const dialC = scr(dial.c);
    const pointTo = scr(at(dial, 205 * DEG, 0.6));
    out += solid(pen([dialC, pointTo], 0.75, { profile: (t) => 1 - t * 0.7, min: 0.25, straight: true, r }));
    out += `<circle cx="${n2(dialC.x)}" cy="${n2(dialC.y)}" r="0.85" fill="${PRINT}"/>`;
    const tip = scr(mul(AXIS, 49.4));
    out += `<circle cx="${n2(tip.x)}" cy="${n2(tip.y)}" r="0.95" fill="${PRINT}"/>`;
    for (const k of [RS + 2.9, -(RS + 2.9)]) {
      const q = scr(mul(AXIS, k));
      out += `<circle cx="${n2(q.x)}" cy="${n2(q.y)}" r="0.9" fill="${PRINT}"/>`;
    }

    // The globe at the centre, shaded round, with its own equator.
    const globe = RINGS[11];
    const gTone = (x: number, y: number) => {
      const dx = (x - CX) / globe.r;
      const dy = (y - CY) / globe.r;
      const rr = dx * dx + dy * dy;
      if (rr > 1) return 0;
      const zf = Math.sqrt(1 - rr);
      const p: V3 = add(add([dx * globe.r, 0, 0], mul(UP, -dy * globe.r)), mul(VIEW, zf * globe.r));
      if (hidden(p)) return 0;
      const lam = Math.max(0, dot(unit(p), LIGHT));
      return Math.max(0.08 + 0.7 * (1 - lam) ** 1.4, tarn(x, y) * 0.85);
    };
    out += toneLines([CX - 8, CY - 8, 16, 16], 32, 0.62, gTone, { r: sub(r) });
    const gl = new Burin();
    for (let i = 0; i <= 72; i++) {
      const th = (i / 72) * Math.PI * 2;
      const rx0 = CX + Math.cos(th) * globe.r;
      const ry0 = CY + Math.sin(th) * globe.r;
      if (hidden(add([rx0 - CX, 0, 0], mul(UP, CY - ry0)))) { gl.lift(); continue; }
      gl.to(pt(rx0, ry0), 0.4 + 0.5 * (1 - Math.max(0, Math.cos(th - 225 * DEG))));
    }
    gl.lift();
    for (let i = 0; i <= 40; i++) {
      const th = (i / 40) * Math.PI * 2;
      const p = add(mul(E1, Math.cos(th) * globe.r), mul(E2, Math.sin(th) * globe.r));
      if (depth(p) < 0 || hidden(p)) { gl.lift(); continue; }
      gl.to(scr(p), 0.22);
    }
    gl.lift();
    out += gl.print();

    // The numbers of the meridian, from the pole down toward the equator, on the side still bright.
    const pole = 180 - 51.5;
    let nums = '';
    for (let k = 1; k <= 8; k++) {
      const th = rad(pole + k * 10);
      const p = at(meridian, th, -0.42);
      const q = scr(p);
      if (hidden(p) || tarn(q.x, q.y, OFF.get(meridian)) > 0.1) continue;
      const q2 = scr(at(meridian, th + 0.02, -0.42));
      const ang = (Math.atan2(q2.y - q.y, q2.x - q.x) * 180) / Math.PI + 180;
      nums += `<text transform="translate(${n2(q.x)} ${n2(q.y)}) rotate(${n2(ang)})" text-anchor="middle" dy="0.75">${90 - k * 10}</text>`;
    }
    out += `<g font-family="IM Fell English, serif" font-size="2.3" fill="${PRINT}">${nums}</g>`;

    // ── The tarnish itself, on the brass: the lines along each ring have already darkened with it; a
    // second set crosses them and a third crosses again where it is worst, mottled like a mould, with
    // pits where the metal still shows.
    const tTone = (k: number) => (x: number, y: number) => {
      if (tarn(x, y, -12) < 0.04 || pit(x, y)) return 0;
      const ring = brassRing(x, y);
      if (ring < 0) return 0;
      const t = tarn(x, y, OFFS[ring]);
      if (t < 0.04) return 0;
      const m = 0.74 + 0.5 * (nzB(x + k * 19, y - k * 7) - 0.5);
      return k === 0 ? Math.min(1, t * 1.15) * m : smooth(0.3, 0.95, t) * m;
    };
    const tb: [number, number, number, number] = [CX - 14, CY - 58, 76, 118];
    out += toneLines(tb, 40, 1.03, tTone(0), { r: sub(r), step: 0.75, max: 0.7 });
    out += toneLines(tb, -50, 1.22, tTone(1), { r: sub(r), step: 0.75, max: 0.62 });

    // ── The arms that carry the horizon, the stand, and the foot.
    const arm = (az: number, weight = 1.65) => {
      const c = Math.cos(az * DEG);
      const s = Math.sin(az * DEG);
      const P = [[4.6, -47.6], [24, -53], [48, -40], [50.6, -1.2]];
      let d = '';
      let run: Pt[] = [];
      let lit = '';
      const flush = () => {
        if (run.length > 1) {
          d += curve(run);
          if (tarn(run[0].x, run[0].y) < 0.3) lit += curve(run.map((p) => pt(p.x - 0.4, p.y - 0.25)));
        }
        run = [];
      };
      for (let i = 0; i <= 14; i++) {
        const t = i / 14;
        const m = 1 - t;
        const rr = m * m * m * P[0][0] + 3 * m * m * t * P[1][0] + 3 * m * t * t * P[2][0] + t * t * t * P[3][0];
        const yy = m * m * m * P[0][1] + 3 * m * m * t * P[1][1] + 3 * m * t * t * P[2][1] + t * t * t * P[3][1];
        const p: V3 = [rr * c, yy, rr * s];
        if (hidden(p)) flush();
        else run.push(scr(p));
      }
      flush();
      return lines(d, weight, PRINT) + lines(lit, 0.32, PAPER, ' opacity="0.9"');
    };
    out += arm(225, 1.2) + arm(315, 1.2);

    // The stand: paper first, so nothing behind shows through, then the gilt on its bright side, the
    // shading down its length and its outline.
    const left: Pt[] = [];
    const right: Pt[] = [];
    const rows: Pt[] = [];
    STAND_ROWS.half.forEach((h, i) => { if (h) rows.push(pt(h, STAND_ROWS.y0 + i * STAND_ROWS.step)); });
    for (const p of thinPts(rows, 0.06)) {
      left.push(pt(CX - p.x, p.y));
      right.push(pt(CX + p.x, p.y));
    }
    const standShape = [...left, ...right.reverse()];
    out += `<path d="${ring1(standShape)}" fill="${PAPER}"/>`;
    out += `<g clip-path="url(#§diwash)"><path d="${ring1(standShape)}" fill="${accent}" opacity="0.5"/></g>`;
    // Lines of longitude down the turned work, swelling on the side away from the window.
    const sh = new Burin();
    for (let phi = -74; phi <= 86; phi += 11) {
      const sp = Math.sin(phi * DEG);
      const cp = Math.cos(phi * DEG);
      for (let y = -42.8; y >= YT; y -= 0.9) {
        const rr = rho(y);
        if (!rr) { sh.lift(); continue; }
        const slope = (rho(y + 0.3) - rho(y - 0.3)) / 0.6;
        const lam = Math.max(0, dot(unit([sp, -slope, cp]), LIGHT));
        const q = pt(CX + rr * sp, CY - (y * CE - rr * cp * SE));
        const t = tarn(q.x, q.y, 0, false);
        let v = 0.06 + 0.8 * (1 - lam) ** 1.6;
        if (phi > 62) v *= 0.75;
        v = Math.max(v * (1 - t * 0.4), t * (pit(q.x, q.y) ? 0.1 : 0.55));
        sh.to(q, v > 0.18 ? v * 0.62 : 0);
      }
      sh.lift();
    }
    out += sh.print();
    const sTone = (k: number) => (x: number, y: number) => {
      if (!inStand(x, y) || pit(x, y)) return 0;
      const t = tarn(x, y, 0, false);
      const m = 0.66 + 0.6 * (nzB(x + k * 19, y - k * 7) - 0.5);
      return k === 0 ? t * m : smooth(0.55, 1, t) * m;
    };
    const sb: [number, number, number, number] = [CX - 18, CY + 36, 36, 46];
    out += toneLines(sb, 40, 1.0, sTone(0), { r: sub(r), step: 0.5, max: 0.6 });
    out += toneLines(sb, -50, 1.15, sTone(1), { r: sub(r), step: 0.5, max: 0.52 });
    let rims = '';
    for (const y of [-42.6, -46, -48.6, -61.2, -71.2, -73, -74.6, -78]) {
      const rr = Math.max(rho(y + 0.05), rho(y - 0.05));
      rims += curve(arcPts(CX, CY - y * CE, rr, rr * SE, 0, 180, 8));
    }
    out += lines(rims, 0.4);
    out += lines(thinPoly(left, 0.05), 0.55, PRINT) + lines(thinPoly(right, 0.05), 1.0, PRINT);
    out += lines(curve(arcPts(CX, CY - YT * CE, 16.8, 16.8 * SE, 0, 180, 12)), 1.0, PRINT);
    out += arm(45) + arm(135);

    // ── The print of a hand on the table, reaching for the foot, in the tarnish's own crosshatch.
    const hb: [number, number, number, number] = [104, 142, 52, 28];
    out += toneLines(hb, 112, 0.76, handTone, { r: sub(r), step: 0.65, max: 0.54 });
    out += toneLines(hb, 28, 0.95, (x, y) => smooth(0.7, 0.95, handTone(x, y)) * 0.9, { r: sub(r), step: 0.7, max: 0.46 });

    // ── The spectacles, folded on the table. Through the right lens the instrument stands small and a
    // long way off; through the left there is only the wall and the table's edge.
    const SPEC = pt(40, 155);
    const lrx = 8.2;
    const lry = 7.6;
    const lensL = pt(SPEC.x - 9.6, SPEC.y);
    const lensR = pt(SPEC.x + 9.6, SPEC.y);
    // Their shadow, thrown back across the table: the rims as thin rings, squashed flat.
    let sshadow = '';
    for (const c of [lensL, lensR]) sshadow += curve(arcPts(c.x + 6, c.y + 2.4, lrx * 0.95, lry * 0.4, 0, 360, 10));
    out += lines(sshadow, 0.7, PRINT, ' opacity="0.5"');
    // The temples, folded behind: seen over the rims and between them, and their curled ends.
    const outsideLenses = (p: Pt) => ((p.x - lensL.x) / lrx) ** 2 + ((p.y - lensL.y) / lry) ** 2 > 1.04 && ((p.x - lensR.x) / lrx) ** 2 + ((p.y - lensR.y) / lry) ** 2 > 1.04;
    const temple = (pts: Pt[]) => {
      let d = '';
      let run: Pt[] = [];
      for (const p of spline(pts, 5)) {
        if (outsideLenses(p)) run.push(p);
        else { if (run.length > 1) d += curve(thinPts(run, 0.06)); run = []; }
      }
      if (run.length > 1) d += curve(thinPts(run, 0.06));
      return d;
    };
    out += lines(temple([pt(lensL.x - lrx + 0.6, SPEC.y - 2.6), pt(SPEC.x, SPEC.y - 7.9), pt(lensR.x + lrx + 2.6, SPEC.y - 6.4), pt(lensR.x + lrx + 4.2, SPEC.y - 3.4), pt(lensR.x + lrx + 2.8, SPEC.y - 0.8)]) + temple([pt(lensR.x + lrx - 0.6, SPEC.y - 2.6), pt(SPEC.x - 1, SPEC.y - 8.6), pt(lensL.x - lrx - 2.4, SPEC.y - 6.2), pt(lensL.x - lrx - 4.0, SPEC.y - 3.2), pt(lensL.x - lrx - 2.6, SPEC.y - 0.6)]), 0.55);
    for (const c of [lensL, lensR]) out += `<ellipse cx="${n2(c.x)}" cy="${n2(c.y)}" rx="${lrx}" ry="${lry}" fill="${PAPER}"/>`;
    // What the glass shows: the room a long way off, and in the right glass, the instrument.
    const view = (c: Pt, id: string, withDevice: boolean) => {
      let s = '';
      const far = c.y + 1.8; // the far table's back edge
      let wallL = '';
      for (let x = c.x - lrx; x <= c.x + lrx; x += 1.1) wallL += `M${n1(x)} ${n1(c.y - lry)}V${n1(far)}`;
      let topL = '';
      for (let y = far + 0.9; y < c.y + lry; y += 1.0 + (y - far) * 0.12) topL += `M${n1(c.x - lrx)} ${n1(y)}H${n1(c.x + lrx)}`;
      s += lines(wallL, 0.13, PRINT, ' opacity="0.55"') + lines(topL, 0.15, PRINT, ' opacity="0.8"') + lines(`M${n1(c.x - lrx)} ${n1(far)}H${n1(c.x + lrx)}`, 0.24);
      if (withDevice) {
        // The same instrument, at a fourteenth of the size.
        const k = 0.072;
        const base = pt(c.x + 1.2, far + 0.1); // where its foot meets the far table
        const m = (p: V3) => pt(base.x + p[0] * k, base.y - k * ((p[1] - YT) * CE - p[2] * SE));
        let ringD = '';
        for (const g of RINGS.slice(0, 4)) ringD += poly(Array.from({ length: 23 }, (_, i) => m(at(g, (i / 22) * Math.PI * 2, 0))));
        const sc0 = m(O);
        // the stand
        let st = '';
        for (let y = -44; y >= YT; y -= 2) st += `M${n1(sc0.x - rho(y) * k)} ${n1(m([0, y, 0]).y)}H${n1(sc0.x + rho(y) * k)}`;
        s += `<circle cx="${n2(sc0.x)}" cy="${n2(sc0.y)}" r="${n2(44 * k)}" fill="${PAPER}"/>`;
        s += lines(ringD, 0.16) + lines(st, 0.22);
        // its tarnished half, a few strokes
        let tt = '';
        for (let i = 0; i < 4; i++) {
          const x0 = sc0.x + 1.2 + i * 0.55;
          tt += `M${n1(x0)} ${n1(sc0.y - 2.4 + i * 0.3)}l${n1(-0.7)} ${n1(1.0)}M${n1(x0 + 0.1)} ${n1(sc0.y + 0.9 - i * 0.15)}l${n1(-0.7)} ${n1(1.0)}`;
        }
        s += lines(tt, 0.17);
      }
      return `<clipPath id="§${id}"><ellipse cx="${n2(c.x)}" cy="${n2(c.y)}" rx="${lrx - 0.3}" ry="${lry - 0.3}"/></clipPath><g clip-path="url(#§${id})">${s}</g>`;
    };
    out += view(lensL, 'dilensl', false) + view(lensR, 'dilensr', true);
    // A glint across each glass.
    for (const c of [lensL, lensR]) out += lines(`M${n2(c.x - 5.2)} ${n2(c.y - 0.8)}L${n2(c.x - 2.2)} ${n2(c.y - 4.6)}`, 1.0, PAPER);
    for (const c of [lensL, lensR]) out += `<ellipse cx="${n2(c.x)}" cy="${n2(c.y)}" rx="${lrx}" ry="${lry}" fill="none" stroke="${PRINT}" stroke-width="0.85"/>`;
    let rims2 = '';
    rims2 += pen([pt(lensL.x + lrx - 0.5, SPEC.y - 2.6), pt(SPEC.x, SPEC.y - 4.6), pt(lensR.x - lrx + 0.5, SPEC.y - 2.6)], 0.75, { profile: EVEN, min: 0.6, r });
    out += solid(rims2);
    out += lines(curve(arcPts(lensL.x, lensL.y, lrx - 0.9, lry - 0.9, 20, 160, 10)) + curve(arcPts(lensR.x, lensR.y, lrx - 0.9, lry - 0.9, 20, 160, 10)), 0.25);

    // ── The polishing cloth, let fall over the edge of the table by one corner. It is perfectly clean.
    // On the table it lies in a loose heap; over the edge it hangs by one corner, longer on the right,
    // its folds all running down to that corner.
    const hem = [pt(146.5, yF + 3), pt(149, yF + 11.5), pt(152.5, yF + 20.5), pt(157, yF + 29.5), pt(161, yF + 37.5), pt(163.6, yF + 44.6), pt(167.4, yF + 41.2), pt(172.5, yF + 38.4), pt(178, yF + 37.2), pt(183.5, yF + 32.6), pt(189, yF + 29), pt(196, yF + 27)];
    const clothOutline = [...lyingLine, pt(197, yF + 1), ...spline([...hem].reverse(), 3), pt(145, yF + 0.6)];
    out += `<path d="${poly(clothOutline, true)}" fill="${PAPER}"/>`;
    // The hanging part: lines from the table's edge down to the hem, dark in the hollows between the
    // folds, with the overhang's shadow under the edge.
    const hemPts = spline(hem, 4);
    const hemLen: number[] = [0];
    for (let i = 1; i < hemPts.length; i++) hemLen.push(hemLen[i - 1] + Math.hypot(hemPts[i].x - hemPts[i - 1].x, hemPts[i].y - hemPts[i - 1].y));
    const hemAt = (s: number) => {
      const at0 = s * hemLen[hemLen.length - 1];
      let i = 1;
      while (i < hemLen.length - 1 && hemLen[i] < at0) i++;
      const t = (at0 - hemLen[i - 1]) / (hemLen[i] - hemLen[i - 1] || 1);
      return pt(hemPts[i - 1].x + (hemPts[i].x - hemPts[i - 1].x) * t, hemPts[i - 1].y + (hemPts[i].y - hemPts[i - 1].y) * t);
    };
    // where along the hem the corner falls, so the folds can gather to it
    let cornerS = 0;
    for (let i = 0, best = -1; i < hemPts.length; i++) if (hemPts[i].y > best) { best = hemPts[i].y; cornerS = hemLen[i] / hemLen[hemLen.length - 1]; }
    const ridges = [0.07, 0.2, 0.33, 0.43, 0.56, 0.71, 0.86];
    const cl = new Burin();
    const nLines = 40;
    for (let k = 0; k <= nLines; k++) {
      const s = k / nLines;
      const top = pt(146.5 + (196 - 146.5) * s, yF + 1.2);
      // the lines are drawn to the hem, but bunched toward the corner, as the folds are
      const sh = s < 0.5 ? cornerS * (s / 0.5) ** 0.8 : cornerS + (1 - cornerS) * ((s - 0.5) / 0.5) ** 1.25;
      const bot = hemAt(sh);
      const ridge = Math.min(...ridges.map((q) => Math.abs(s - q)));
      const valley = smooth(0.012, 0.06, ridge);
      for (let i = 0; i <= 10; i++) {
        const t = i / 10;
        const bow = Math.sin(Math.PI * t) * (s - 0.45) * 3.4;
        const p = pt(top.x + (bot.x - top.x) * t + bow, top.y + (bot.y - top.y) * t);
        let v = 0.08 + 0.52 * valley * smooth(0.04, 0.3, t) + 0.24 * smooth(0.55, 0.95, s);
        v = Math.max(v, 0.6 * (1 - smooth(0.02, 0.13, t)));
        cl.to(p, v > 0.15 ? v * 0.58 : 0);
      }
      cl.lift();
    }
    out += cl.print();
    // The part still on the table: bunched, a few creases, shaded on its far side.
    let creases = '';
    creases += curve([pt(149.5, yF - 4.2), pt(154, yF - 2.6), pt(157, yF - 0.4)]);
    creases += curve([pt(164.5, yF - 6.4), pt(166.5, yF - 3.4), pt(165.5, yF - 0.6)]);
    creases += curve([pt(172.5, yF - 4.6), pt(176, yF - 2.8), pt(181, yF - 0.9)]);
    creases += curve([pt(185.5, yF - 3.6), pt(188, yF - 2), pt(193, yF - 1.2)]);
    out += lines(creases, 0.4);
    const inLying = inPoly(clothOutline);
    out += toneLines([143, yF - 9, 52, 9.5], 70, 0.85, (x, y) => (y < yF && inLying(x, y) ? 0.1 + 0.42 * smooth(174, 194, x) * smooth(yF - 6, yF, y) : 0), { r: sub(r) });
    out += solid(pen(clothOutline, 0.75, { profile: EVEN, min: 0.55, r, straight: true }));
    out += lines(curve([pt(145.5, yF + 0.6), pt(168, yF + 1.8), pt(196, yF + 1)]), 0.45);

    void SWELL; void TAPER;
    return out;
  },
};
