import { INK } from '../palette';
import { jit, rand, type Pt, type Rand } from '../rough';
import { EVEN, SWELL, TAPER, inPoly, lines, n1, n2, noise2, pen, poly, pt, rowsBetween, smooth, solid, spline, toneRows } from '../ink';
import { candle, posed, sub } from '../motifs';
import { IMG, IMG_B, IMG_R, type PlateDef } from './frame';

/**
 * The Great Forgetting. A library too tall to see the top of, drawn down its length: cases rising
 * out of sight, a gallery at every storey with iron brackets under it, and the great lamp hanging
 * cold on a chain from somewhere above. Every shelf is empty. Where the books stood the dust has
 * left their outlines, and the names of the figures are still lettered over the bays. At the bottom
 * of it all one hooded reader stands at a lectern with one book, by one candle. Close by, a ladder
 * leans against a bookcase that is not there: only its outline is left, like the books'.
 */

const PAPER = INK.bone;
const LAC = INK.lacquer;

/* ───────────── the eye ───────────── */

// One-point perspective down the hall, the horizon at a standing reader's eye.
const VX = 96;
const VY = 166;
const D = 100;
const E = 1.6;
interface V3 { x: number; y: number; z: number }
const v3 = (x: number, y: number, z: number): V3 => ({ x, y, z });
const P = (x: number, y: number, z: number): Pt => pt(VX + (D * x) / z, VY + (D * (E - y)) / z);
const PV = (v: V3) => P(v.x, v.y, v.z);

/* ───────────── the hall, in metres ───────────── */

const WALL = 4.0; // the backs of the cases
const FRONT = 3.6; // the face of the shelves
const EDGE = 2.7; // the gallery's rail
const TIER = 3.0;
const SLAB = 0.28;
const PLINTH = 0.14;
const FRIEZE = 0.3;
const BAY = 1.75;
const POST = 0.12;
const Z0 = 0.8;
const PITCH = 0.44;
const BOARD = 0.05;
const RAIL = 1.0;
const FAR = 46;
/** Past this depth the shelves are too close together to draw one by one. */
const LOD = 12.5;

// What a ray from the eye can meet.
const FLOOR = 0;
const BACK = 1;
const POSTF = 2;
const POSTS = 3;
const BOARDF = 4;
const UNDER = 5;
const TOPS = 6;
const FASCIA = 7;
const SOFFIT = 8;
const FRIEZEK = 9;
const FARW = 10;
const SHELVES = 11;
const HALL = 12;
/** Past this depth, or above this height, the hall is one darkness, its storeys only ruled in it. */
const MURK = 20;
const HIGH = 9.5;

interface Hit { k: number; x: number; y: number; z: number; nx: number; ny: number; nz: number; s: number }

/** The first surface behind a point of the picture, or the dark it is lost in. */
function cast(sx: number, sy: number): Hit {
  const h = surface(sx, sy);
  if (h.k !== FLOOR && (h.y > HIGH || h.z > MURK)) h.k = HALL;
  return h;
}

function surface(sx: number, sy: number): Hit {
  const a = (sx - VX) / D;
  const b = (sy - VY) / D;
  const s = a < 0 ? -1 : 1;
  const aa = Math.abs(a);
  const at = (k: number, z: number, nx: number, ny: number, nz: number): Hit => ({ k, x: a * z, y: E - b * z, z, nx, ny, nz, s });
  const zFloor = b > 1e-6 ? E / b : Infinity;
  const zEdge = aa > 1e-6 ? EDGE / aa : Infinity;
  const zFront = aa > 1e-6 ? FRONT / aa : Infinity;
  const zWall = aa > 1e-6 ? WALL / aa : Infinity;
  const limit = Math.min(zFloor, FAR);
  // The galleries, seen from below: their fronts, and their undersides back to the shelves.
  if (zEdge < limit && b < 0) {
    const ye = E - b * zEdge;
    const k = Math.floor((ye + SLAB) / TIER);
    if (k >= 1 && ye >= k * TIER - SLAB && ye <= k * TIER) return at(FASCIA, zEdge, -s, 0, 0);
    const yu = (Math.floor(ye / TIER) + 1) * TIER - SLAB;
    if (ye < yu) {
      const zu = (yu - E) / -b;
      if (zu <= zFront && zu < limit) return at(SOFFIT, zu, 0, -1, 0);
    }
  }
  if (zFront < limit) {
    const yw = E - b * zFront;
    const t = Math.floor(yw / TIER);
    const ly = yw - t * TIER;
    const top = TIER - SLAB - FRIEZE;
    const bf = (zFront - Z0) / BAY;
    const bay = Math.floor(bf);
    const lz = (bf - bay) * BAY;
    if (ly >= top || ly < PLINTH) return at(FRIEZEK, zFront, -s, 0, 0);
    if (lz < POST * (zFront > LOD ? 1.6 : 1)) return at(POSTF, zFront, -s, 0, 0);
    if (zFront > LOD) return at(SHELVES, zFront, -s, 0, 0);
    const rf = (ly - PLINTH) / PITCH;
    const row = Math.floor(rf);
    if ((rf - row) * PITCH < BOARD) return at(BOARDF, zFront, -s, 0, 0);
    // Into the compartment: its back, the board above or below, or the next upright's side.
    const yc0 = t * TIER + PLINTH + row * PITCH + BOARD;
    const yc1 = Math.min(yc0 + PITCH - BOARD, t * TIER + top);
    const zc1 = Z0 + (bay + 1) * BAY;
    let z = zWall;
    let k = BACK;
    let n: [number, number, number] = [-s, 0, 0];
    if (zc1 < z) { z = zc1; k = POSTS; n = [0, 0, -1]; }
    if (b < 0) {
      const zt = (yc1 - E) / -b;
      if (zt < z) { z = zt; k = UNDER; n = [0, -1, 0]; }
    } else if (b > 0) {
      const zt = (E - yc0) / b;
      if (zt < z) { z = zt; k = TOPS; n = [0, 1, 0]; }
    }
    return at(k, z, n[0], n[1], n[2]);
  }
  if (zFloor < FAR) return at(FLOOR, zFloor, 0, 1, 0);
  return at(FARW, FAR, 0, 0, -1);
}

/* ───────────── the reader, the lectern and the light ───────────── */

const LECT = { x: -0.5, z: 6.0 };
const READER = { x: 0.17, z: 6.1 };
const STICK = { x: -1.14, z: 5.85 };
const FLAME = v3(STICK.x, 1.55, STICK.z);

/** Whether the reader or the lectern's desk stands between a point and the flame. */
function blocked(x: number, y: number, z: number): boolean {
  const dx = FLAME.x - x;
  const dy = FLAME.y - y;
  const dz = FLAME.z - z;
  const len2 = dx * dx + dz * dz;
  if (len2 > 1e-9) {
    const s = Math.max(0, Math.min(1, ((READER.x - x) * dx + (READER.z - z) * dz) / len2));
    const qy = y + dy * s;
    const dist = Math.hypot(x + dx * s - READER.x, z + dz * s - READER.z);
    const rad = qy < 1.42 ? 0.27 - qy * 0.06 : 0.16;
    if (qy > 0 && qy < 1.74 && dist < rad) return true;
  }
  if (y < 1.1) {
    const s = (1.1 - y) / (FLAME.y - y);
    if (Math.abs(x + dx * s - LECT.x) < 0.42 && Math.abs(z + dz * s - LECT.z) < 0.27) return true;
  }
  return false;
}

function lightAt(x: number, y: number, z: number, nx: number, ny: number, nz: number): number {
  const dx = FLAME.x - x;
  const dy = FLAME.y - y;
  const dz = FLAME.z - z;
  const d = Math.hypot(dx, dy, dz) || 1;
  const lam = (nx * dx + ny * dy + nz * dz) / d;
  if (lam <= 0.02 || blocked(x, y, z)) return 0;
  return lam / (1 + (d / 1.8) ** 2);
}

const BASE: Record<number, number> = {
  [FLOOR]: 0.66, [BACK]: 0.95, [POSTF]: 0.5, [POSTS]: 0.55, [BOARDF]: 0.03, [UNDER]: 0.8, [TOPS]: 0.7,
  [FASCIA]: 0.56, [SOFFIT]: 0.72, [FRIEZEK]: 0.46, [FARW]: 0.72, [SHELVES]: 0.66, [HALL]: 0.8,
};

function toneOf(h: Hit, sy: number): number {
  let base = BASE[h.k];
  // Darker as the hall goes up out of the light, and away down its length.
  const up = smooth(1.2, 13, h.y);
  const away = smooth(5, 32, h.z);
  base += (0.92 - base) * Math.min(1, 0.22 + 0.6 * up + 0.45 * away);
  // And darker toward the top of the plate, where the cases go out of sight, and toward its foot.
  base += (0.88 - base) * 0.42 * (1 - smooth(IMG.y, IMG.y + 90, sy));
  if (h.k === FLOOR) base += (0.9 - base) * 0.45 * smooth(VY + 34, IMG_B, sy);
  // Inside a compartment the boards shade the light: it reaches in only halfway.
  const deep = h.k === BACK || h.k === UNDER || h.k === TOPS || h.k === POSTS ? 0.4 : 1;
  return base * (1 - Math.min(1, lightAt(h.x, h.y, h.z, h.nx, h.ny, h.nz) * 2.0 * deep));
}

/* ───────────── the bookcase that is not there, and its ladder ───────────── */

const GHOST = { x0: 0.82, x1: 2.55, z: 7.0, h: 3.6 };
/** How much of the hall shows through where it stood. */
const GHOSTLY = 0.28;
const LADDER = { x: 1.72, foot: 6.15, top: 3.2, half: 0.23 };
/** The hall's great lamp, a ring of tapers that nobody has lit. */
const LAMP = { x: -0.45, y: 4.4, z: 11.5, r: 0.5 };

/* ───────────── engraving helpers ───────────── */

const CUTS = [0.14, 0.24, 0.36, 0.5, 0.66, 0.84, 1.05, 1.3] as const;
const cutOf = (w: number) => {
  let c = 0;
  while (c < CUTS.length - 1 && (CUTS[c] + CUTS[c + 1]) / 2 < w) c++;
  return c;
};

/** Where a line from (cx, cy) in direction (dx, dy) leaves the picture. */
function exitAt(cx: number, cy: number, dx: number, dy: number): number {
  let t = Infinity;
  if (dx > 1e-9) t = Math.min(t, (IMG_R + 1 - cx) / dx);
  else if (dx < -1e-9) t = Math.min(t, (IMG.x - 1 - cx) / dx);
  if (dy > 1e-9) t = Math.min(t, (IMG_B + 1 - cy) / dy);
  else if (dy < -1e-9) t = Math.min(t, (IMG.y - 1 - cy) / dy);
  return t;
}

/**
 * Tone by lines that all run to one point, the way a hall's walls are engraved in perspective: each
 * line swells with `tone` like `toneLines`, and lines come in one by one as they spread apart, so
 * their spacing stays even across the picture instead of closing up into a blot at the point.
 */
function rays(cx: number, cy: number, tone: (x: number, y: number) => number, r: Rand, gap = 1.9, step = 0.8): string {
  const R = Math.max(...[[IMG.x, IMG.y], [IMG_R, IMG.y], [IMG.x, IMG_B], [IMG_R, IMG_B]].map(([x, y]) => Math.hypot(x - cx, y - cy)));
  const LEVELS = 7;
  const n = Math.ceil((2 * Math.PI * R) / gap / 2 ** LEVELS) * 2 ** LEVELS;
  const dth = (2 * Math.PI) / n;
  const paths: string[] = CUTS.map(() => '');
  for (let i = 0; i < n; i++) {
    let L = 0;
    while (L < LEVELS && ((i >> L) & 1) === 0) L++;
    const rho0 = Math.max(1.5, R / 2 ** (L + 1));
    const th = (i + jit(r) * 0.12) * dth;
    const dx = Math.cos(th);
    const dy = Math.sin(th);
    const rhoMax = exitAt(cx, cy, dx, dy);
    if (rhoMax <= rho0) continue;
    let cls = -1;
    let sx = 0;
    let sy = 0;
    let ex = 0;
    let ey = 0;
    let lx = NaN;
    let ly = NaN;
    const flush = () => {
      if (cls >= 0 && (ex !== sx || ey !== sy)) paths[cls] += `M${n1(sx)} ${n1(sy)}L${n1(ex)} ${n1(ey)}`;
      cls = -1;
    };
    for (let rho = rho0; rho <= rhoMax; rho += step) {
      const x = cx + dx * rho;
      const y = cy + dy * rho;
      const lev = Math.max(0, Math.ceil(Math.log2(R / (2 * rho))));
      const spacing = rho * dth * 2 ** lev;
      const v = tone(x, y) * smooth(rho0, rho0 * 1.3 + 2, rho);
      const w = Math.min(1.3, spacing * 0.8 * v);
      if (v < 0.04 || w < 0.08) {
        flush();
        lx = NaN;
        continue;
      }
      let c = cutOf(Math.max(0.12, w));
      // A line keeps its cut until the tone has really moved, rather than flickering at the border.
      if (cls >= 0 && c !== cls && Math.abs(w - CUTS[cls]) < 0.8 * Math.abs(CUTS[c] - CUTS[cls])) c = cls;
      if (c !== cls) {
        flush();
        cls = c;
        if (Number.isNaN(lx)) { sx = x; sy = y; } else { sx = lx; sy = ly; }
      }
      ex = x;
      ey = y;
      lx = x;
      ly = y;
    }
    flush();
  }
  const body = paths.map((d, c) => (d ? `<path d="${d}" stroke-width="${CUTS[c]}"/>` : '')).join('');
  return body ? `<g fill="none" stroke="currentColor" stroke-linecap="round">${body}</g>` : '';
}

/** A straight stroke from a to b whose width runs from w0 to w1: a line receding into the hall. */
function wedge(a: Pt, b: Pt, w0: number, w1: number): string {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  return `M${n2(a.x + (nx * w0) / 2)} ${n2(a.y + (ny * w0) / 2)}L${n2(b.x + (nx * w1) / 2)} ${n2(b.y + (ny * w1) / 2)}L${n2(b.x - (nx * w1) / 2)} ${n2(b.y - (ny * w1) / 2)}L${n2(a.x - (nx * w0) / 2)} ${n2(a.y - (ny * w0) / 2)}Z`;
}

/** The width of a line `w` wide at five metres, at depth z. */
const wAt = (w: number, z: number, min = 0.1) => Math.max(min, Math.min(w * 1.4, (w * 5) / z));

/** A 3D segment drawn as a receding wedge. */
const recede = (a: V3, b: V3, w: number, min = 0.1) => wedge(PV(a), PV(b), wAt(w, a.z, min), wAt(w, b.z, min));

/** The nearest depth at which a line along the hall at (x, y) comes into the picture. */
function entry(x: number, y: number): number {
  const zx = x < 0 ? (D * -x) / (VX - IMG.x + 3) : (D * x) / (IMG_R - VX + 3);
  const zy = y > E ? (D * (y - E)) / (VY - IMG.y + 3) : (D * (E - y)) / (IMG_B - VY + 3);
  return Math.max(1.2, zx, zy);
}

/** Points along a 3D segment, evenly spaced on the page. */
function along(a: V3, b: V3, n: number): V3[] {
  const out: V3[] = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    let t = u;
    if (Math.abs(b.z - a.z) > 1e-6) t = (1 / ((1 - u) / a.z + u / b.z) - a.z) / (b.z - a.z);
    out.push(v3(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, a.z + (b.z - a.z) * t));
  }
  return out;
}

/** Split a 3D polyline into the runs the eye can see, testing each point against the hall. */
function seen(pts: V3[], tol = 0.1): { p: Pt; q: V3 }[][] {
  const runs: { p: Pt; q: V3 }[][] = [];
  let run: { p: Pt; q: V3 }[] = [];
  for (const q of pts) {
    const p = PV(q);
    const h = cast(p.x, p.y);
    if (h.z >= q.z - tol) run.push({ p, q });
    else {
      if (run.length > 1) runs.push(run);
      run = [];
    }
  }
  if (run.length > 1) runs.push(run);
  return runs;
}

/** Text lettered flat on a wall of the hall, from (y, z0) to (y, z1) in the plane x. */
function letter(text: string, x: number, y: number, z0: number, z1: number, size: number, color: string): string {
  // Lettering reads left to right on the page: from near to far on the left wall, far to near on the right.
  const [za, zb] = x < 0 ? [z0, z1] : [z1, z0];
  const a = P(x, y, za);
  const b = P(x, y, zb);
  const len = Math.abs(z1 - z0);
  const ux = (b.x - a.x) / len;
  const uy = (b.y - a.y) / len;
  const zm = (z0 + z1) / 2;
  const vy = D / zm;
  return `<text transform="matrix(${n2(ux)} ${n2(uy)} 0 ${n2(vy)} ${n2(a.x)} ${n2(a.y)})" x="${n2(len / 2)}" y="0" text-anchor="middle" font-family="IM Fell English, serif" font-size="${size}" letter-spacing="0.025" fill="${color}">${text}</text>`;
}

export const plate: PlateDef | null = {
  accent: 'oxblood',
  draftNote: 'All out on loan. Due back 1463.',
  note: { x: IMG.x + 2, y: IMG_B + 14, rotate: -0.8 },
  draw(r: Rand, accent: string) {
    let out = '';
    const fl = PV(FLAME);
    const G = GHOST;
    const gm = (G.x0 + G.x1) / 2;
    const gp = (x: number, y: number) => P(x, y, G.z);
    // Its silhouette: plinth, carcass, cornice and a pediment with a ball on it.
    const gSil = [gp(G.x0 - 0.05, 0), gp(G.x1 + 0.05, 0), gp(G.x1 + 0.05, 0.24), gp(G.x1, 0.24), gp(G.x1, G.h), gp(G.x1 + 0.12, G.h), gp(G.x1 + 0.12, G.h + 0.22), gp(gm, G.h + 0.55), gp(G.x0 - 0.12, G.h + 0.22), gp(G.x0 - 0.12, G.h), gp(G.x0, G.h), gp(G.x0, 0.24), gp(G.x0 - 0.05, 0.24)];
    const inSil = inPoly(gSil);
    const gBox = [Math.min(...gSil.map((p) => p.x)), Math.max(...gSil.map((p) => p.x)), Math.min(...gSil.map((p) => p.y)), Math.max(...gSil.map((p) => p.y))];
    const inGhost = (x: number, y: number) => x > gBox[0] && x < gBox[1] && y > gBox[2] && y < gBox[3] && inSil(x, y);
    const gf = [P(G.x0 - 0.05, 0, G.z - 0.42), P(G.x1 + 0.05, 0, G.z - 0.42), P(G.x1 + 0.05, 0, G.z + 0.02), P(G.x0 - 0.05, 0, G.z + 0.02)];
    const inFoot = (x: number, y: number) => y > gf[2].y && y < gf[0].y && x > gf[3].x + ((y - gf[3].y) / (gf[0].y - gf[3].y)) * (gf[0].x - gf[3].x) && x < gf[2].x + ((y - gf[2].y) / (gf[1].y - gf[2].y)) * (gf[1].x - gf[2].x);
    // A glory of bare paper about the flame, the way a candle is always engraved.
    const glow = (x: number, y: number) => smooth(4.5, 40, Math.hypot((x - fl.x) * 0.85, (y - fl.y) * 1.05)) ** 1.15;
    const mottle = noise2(17, 7);

    // ── The floor, the far wall and every underside: level lines.
    const level = (x: number, y: number) => {
      const h = cast(x, y);
      if (h.k !== FLOOR && h.k !== SOFFIT && h.k !== FARW && h.k !== HALL) return 0;
      let v = toneOf(h, y) * glow(x, y);
      if (h.k === FLOOR) {
        v *= 0.88 + 0.24 * mottle(x, y);
        if (inFoot(x, y)) v *= 0.35; // where the case stood, the floor is clean
      }
      return inGhost(x, y) ? v * GHOSTLY : v;
    };
    const rows = [...rowsBetween(IMG.y - 1, VY - 0.5, 1.45, 0.8, sub(r)), ...rowsBetween(VY + 0.5, IMG_B + 1, 0.7, 1.85, sub(r))];
    out += toneRows(rows, IMG.x - 1, IMG_R + 1, level, { r: sub(r), step: 1.0 });

    // ── The walls: lines that run down the hall to the point, as the shelves do.
    const along3 = (x: number, y: number) => {
      const h = cast(x, y);
      if (h.k === FLOOR || h.k === SOFFIT || h.k === FARW || h.k === HALL) return 0;
      const v = toneOf(h, y) * glow(x, y);
      return inGhost(x, y) ? v * GHOSTLY : v;
    };
    out += rays(VX, VY, along3, sub(r), 2.1, 0.85);


    // Everything ruled from here to the dust is behind the bookcase that is not there, and stops at it.
    const ruled = out.length;

    // ── The floor's joints, running down the hall and across it.
    let joints = '';
    for (let i = -3; i < 3; i++) {
      const x = (i + 0.5) * 1.2;
      const a = P(x, 0, entry(x, 0));
      const b = P(x, 0, 26);
      joints += `M${n2(a.x)} ${n2(a.y)}L${n2(b.x)} ${n2(b.y)}`;
    }
    for (let z = 3.4; z < 16; z *= 1.16) {
      const a = P(-FRONT, 0, z);
      const b = P(FRONT, 0, z);
      joints += `M${n2(a.x)} ${n2(a.y + jit(r) * 0.2)}L${n2(b.x)} ${n2(b.y + jit(r) * 0.2)}`;
    }
    out += lines(joints, 0.22, LAC, ' opacity="0.75"');

    // ── The shelves' edges, reserved as paper, and the uprights.
    let edges = '';
    let lips = '';
    let posts = '';
    for (const s of [-1, 1]) {
      for (let t = 0; t < 3; t++) {
        for (let i = 0; i <= 5; i++) {
          const y = t * TIER + PLINTH + i * PITCH + BOARD * 0.5;
          if (y > t * TIER + TIER - SLAB - FRIEZE) break;
          const zs = entry(s * FRONT, y);
          for (const run of seen(along(v3(s * FRONT, y, zs), v3(s * FRONT, y, LOD), 22))) {
            const a = run[0];
            const b = run[run.length - 1];
            // Up in the dark the boards catch less of the light.
            const bw = 0.8 * [1, 0.72, 0.5][t];
            edges += wedge(a.p, b.p, wAt(bw, a.q.z), wAt(bw, b.q.z));
            // Its lower edge, cut dark, so the board stands off the dark behind it.
            const da = PV(v3(a.q.x, y - BOARD * 0.8, a.q.z));
            const db = PV(v3(b.q.x, y - BOARD * 0.8, b.q.z));
            lips += wedge(da, db, wAt(0.4, a.q.z), wAt(0.4, b.q.z));
          }
        }
        for (let j = 0; j < 16; j++) {
          const z = Z0 + j * BAY;
          if (z < 2.4 || z > 22) continue;
          const y0 = t * TIER + PLINTH;
          const y1 = t * TIER + TIER - SLAB;
          for (const run of seen(along(v3(s * FRONT, y0, z), v3(s * FRONT, y1, z), 12))) posts += wedge(run[0].p, run[run.length - 1].p, wAt(0.65, z), wAt(0.65, z));
        }
      }
    }
    out += solid(lips) + solid(edges, PAPER);
    out += solid(posts);

    // ── The galleries: the front of each, its rail, its ironwork, and the brackets that bear it.
    let heavy = '';
    let mid = '';
    let pale = '';
    let iron = '';
    const braces = ['', '', ''];
    for (const s of [-1, 1]) {
      for (let k = 1; k <= 24; k++) {
        const y = k * TIER;
        const zs = entry(s * EDGE, y - SLAB);
        if (zs >= FAR) break;
        // In the light a gallery's edges are cut dark; up in the dark they are ruled pale.
        const rule = (yy: number, z0: number, w: number, dark: (d: string) => void) => {
          if (z0 >= FAR) return;
          const zm = yy - SLAB > HIGH ? z0 : Math.max(z0, MURK);
          if (zm > z0) dark(recede(v3(s * EDGE, yy, z0), v3(s * EDGE, yy, zm), w, 0.12));
          if (zm < FAR && yy < HIGH + 1) pale += recede(v3(s * EDGE, yy, zm), v3(s * EDGE, yy, FAR), w * 0.42, 0.08);
        };
        rule(y - SLAB, zs, 1.0, (d) => { heavy += d; });
        rule(y, Math.max(zs, entry(s * EDGE, y)), 0.4, (d) => { mid += d; });
        const zr = entry(s * EDGE, y + RAIL);
        rule(y + RAIL, zr, 0.55, (d) => { mid += d; });
        // The ironwork: a post to every panel, and a saltire in it while the panels are wide enough to see.
        const panel = 1.2;
        if (k <= 3) {
          for (let z = Math.floor(zr / panel) * panel; z < 12; z += panel) {
            if (z + panel < zr) continue;
            const a = P(s * EDGE, y, z);
            const b = P(s * EDGE, y + RAIL, z);
            const c = P(s * EDGE, y, z + panel);
            const d = P(s * EDGE, y + RAIL, z + panel);
            iron += `M${n1(a.x)} ${n1(a.y)}L${n1(b.x)} ${n1(b.y)}`;
            if (k <= 3 && z < 9) iron += `M${n1(a.x)} ${n1(a.y)}L${n1(d.x)} ${n1(d.y)}M${n1(b.x)} ${n1(b.y)}L${n1(c.x)} ${n1(c.y)}`;
          }
        }
        // An iron brace under the gallery at every upright, curved into the corner, with a scroll.
        if (k <= 3) {
          for (let j = 0; j < 20; j++) {
            const z = Z0 + j * BAY + POST * 0.5;
            if (z < zs || z > MURK - 2) continue;
            const yb = y - SLAB;
            const a = P(s * FRONT, yb - 0.62, z);
            const c = P(s * FRONT, yb, z);
            const b = P(s * (EDGE + 0.06), yb, z);
            const m = P(s * (FRONT - 0.2), yb - 0.2, z);
            const rr = (0.07 * D) / z;
            let d = `M${n1(a.x)} ${n1(a.y)}Q${n1(c.x)} ${n1(c.y)} ${n1(b.x)} ${n1(b.y)}`;
            if (z < 14) d += `M${n1(m.x + rr)} ${n1(m.y)}a${n1(rr)} ${n1(rr)} 0 1 0 ${n1(-rr * 0.2)} ${n1(-rr * 0.9)}`;
            braces[z < 7 ? 0 : z < 12 ? 1 : 2] += d;
          }
        }
      }
    }
    out += lines(braces[0], 0.75) + lines(braces[1], 0.5) + lines(braces[2], 0.32);
    out += lines(iron, 0.28);
    out += solid(heavy) + solid(mid) + solid(pale, PAPER);

    // ── The names over the bays, in gilt once: the figures, still in order.
    const names: [number, string[]][] = [[-1, ['SIMPLE', 'DOUBLE', 'LINKED', 'BRIDGE']], [1, ['EXCHANGE', 'RESTORATION', 'SPECTRUM', 'EQUILIBRIUM']]];
    let plates = '';
    let words = '';
    for (const [s, list] of names) {
      list.forEach((name, i) => {
        const za = Z0 + (2 + i) * BAY + POST + 0.18;
        const zb = Z0 + (3 + i) * BAY - 0.18;
        const y0 = TIER - SLAB - FRIEZE + 0.06;
        const y1 = TIER - SLAB - 0.06;
        const q = [P(s * FRONT, y0, za), P(s * FRONT, y1, za), P(s * FRONT, y1, zb), P(s * FRONT, y0, zb)];
        plates += poly(q, true);
        // Lettered to fit its plate: the long names a little smaller.
        const size = Math.min(0.15, (zb - za - 0.12) / (name.length * 0.68 + (name.length - 1) * 0.17));
        if (i < 3) words += letter(name, s * FRONT, y0 + 0.045 + (0.15 - size) * 0.3, za, zb, size, LAC);
      });
    }
    out += `<path d="${plates}" fill="${PAPER}" stroke="${LAC}" stroke-width="0.3"/>` + words;

    // ── Where the books stood: the dust has drawn round each, and there is nothing inside.
    let dust = '';
    for (const s of [-1, 1]) {
      for (let t = 0; t < 2; t++) {
        for (let j = 0; j < 8; j++) {
          const zc0 = Z0 + j * BAY + POST + 0.04;
          const zc1 = Z0 + (j + 1) * BAY - 0.04;
          if (zc1 < entry(s * WALL, t * TIER + 1) || zc0 > 11.5) continue;
          for (let i = 0; i < 6; i++) {
            const y0 = t * TIER + PLINTH + i * PITCH + BOARD;
            const y1 = Math.min(y0 + PITCH - BOARD, t * TIER + TIER - SLAB - FRIEZE);
            if (y1 - y0 < 0.2) continue;
            const rr = rand(s * 7919 + t * 613 + j * 97 + i * 13 + 5);
            const X = s * WALL;
            let sky: V3[] = [];
            let z = zc0;
            const end = () => {
              if (sky.length) {
                sky.push(v3(X, y0, z));
                // Only what the eye can see past the board above and the upright beside.
                for (const run of seen(sky, 0.06)) dust += run.map((e, n) => `${n ? 'L' : 'M'}${n1(e.p.x)} ${n1(e.p.y)}`).join('');
              }
              sky = [];
            };
            while (z < zc1 - 0.05) {
              if (sky.length && rr() < 0.14) {
                // A gap: nothing stood here even then.
                end();
                z += 0.06 + rr() * 0.22;
                continue;
              }
              const w = Math.min(zc1 - z, 0.06 + rr() * 0.3);
              const h = y0 + (y1 - y0) * (0.5 + rr() * 0.42);
              if (!sky.length) sky.push(v3(X, y0, z));
              sky.push(v3(X, h, z), v3(X, h, z + w));
              z += w;
              if (rr() < 0.12 && z < zc1 - 0.3) {
                // The last one had leant on the others.
                sky.push(v3(X, h - 0.03, z + 0.04));
                z += 0.16 + rr() * 0.1;
                end();
                z += 0.05;
              }
            }
            end();
          }
        }
      }
    }
    out += lines(dust, 0.55, PAPER, ' stroke-dasharray="0.05 0.75"');

    const hole = `M${IMG.x - 2} ${IMG.y - 2}H${IMG_R + 2}V${IMG_B + 2}H${IMG.x - 2}Z${poly(gSil, true)}`;
    out = `${out.slice(0, ruled)}<clipPath id="§gfg"><path clip-rule="evenodd" d="${hole}"/></clipPath><g clip-path="url(#§gfg)">${out.slice(ruled)}</g>`;

    // ── The great lamp down the hall, cold, on a chain that goes up out of sight.
    {
      const Lm = LAMP;
      const hang = P(Lm.x, Lm.y + 0.75, Lm.z);
      const at = (th: number, y: number) => P(Lm.x + Lm.r * Math.cos(th), y, Lm.z + Lm.r * Math.sin(th));
      const deg = Math.PI / 180;
      const chain = `M${n2(hang.x)} ${IMG.y - 1}L${n2(hang.x)} ${n2(hang.y)}`;
      let slings = '';
      for (const th of [90, 210, 330]) {
        const q = at(th * deg, Lm.y);
        slings += `M${n2(hang.x)} ${n2(hang.y)}L${n2(q.x)} ${n2(q.y)}`;
      }
      const ring: Pt[] = [];
      for (let th = 0; th <= 360; th += 15) ring.push(at(th * deg, Lm.y));
      const tapers = (back: boolean) => {
        let d = '';
        for (let i = 0; i < 6; i++) {
          const th = (30 + i * 60) * deg;
          if (Math.sin(th) > 0 !== back) continue;
          const a = at(th, Lm.y + 0.02);
          const b = at(th, Lm.y + 0.21);
          d += `M${n2(a.x)} ${n2(a.y)}L${n2(b.x)} ${n2(b.y)}`;
        }
        return d;
      };
      const ringD = poly(ring);
      const drop = PV(v3(Lm.x, Lm.y - 0.05, Lm.z));
      const tip = PV(v3(Lm.x, Lm.y - 0.32, Lm.z));
      // Each piece is laid on a line of bare paper a little wider than itself, so the iron shows on the dark.
      const halo = (d: string, w: number, extra = '') => lines(d, w + 0.55, PAPER) + lines(d, w, LAC, extra);
      out += halo(chain, 0.34, ' stroke-dasharray="0.5 0.22"');
      out += halo(slings, 0.2);
      out += halo(tapers(true), 0.55);
      out += halo(ringD, 0.6);
      out += halo(tapers(false), 0.55);
      out += `<path d="${pen([drop, pt(drop.x, (drop.y + tip.y) / 2), tip], 1.1, { profile: SWELL, min: 0.2, r })}" fill="${LAC}" stroke="${PAPER}" stroke-width="0.3" paint-order="stroke"/>`;
    }

    // ── The bookcase that is not there: its footprint, and its outline in dots.
    let ghost = '';
    let inner = '';
    const gl = (a: V3, b: V3, into = false) => {
      const p = PV(a);
      const q = PV(b);
      const d = `M${n2(p.x)} ${n2(p.y)}L${n2(q.x)} ${n2(q.y)}`;
      if (into) inner += d;
      else ghost += d;
    };
    ghost += poly([...gSil, gSil[0]]);
    gl(v3(G.x0, G.h - 0.3, G.z), v3(G.x1, G.h - 0.3, G.z), true);
    gl(v3(gm, 0.24, G.z), v3(gm, G.h - 0.3, G.z), true);
    for (let y = 0.24 + PITCH * 1.2; y < G.h - 0.6; y += PITCH * 1.2) gl(v3(G.x0, y, G.z), v3(G.x1, y, G.z), true);
    // The rail its ladder hangs from.
    gl(v3(G.x0 - 0.06, LADDER.top + 0.1, G.z - 0.08), v3(G.x1 + 0.06, LADDER.top + 0.1, G.z - 0.08));
    const ball = gp(gm, G.h + 0.64);
    out += `<circle cx="${n2(ball.x)}" cy="${n2(ball.y)}" r="${n2((0.1 * D) / G.z)}" fill="none" stroke="${LAC}" stroke-width="0.5" stroke-dasharray="0.05 0.95" stroke-linecap="round"/>`;
    out += lines(ghost, 0.65, LAC, ' stroke-dasharray="0.05 1.0"');
    out += lines(inner, 0.42, LAC, ' stroke-dasharray="0.05 1.25"');
    out += lines(poly([...gf, gf[0]]), 0.45, LAC, ' stroke-dasharray="0.05 1.05"');

    // ── The ladder, which leans on it, and its shadow on the floor and up the cases.
    const L = LADDER;
    const topZ = G.z - 0.1;
    const railAt = (sx: number, t: number) => v3(L.x + sx * L.half, L.top * t, L.foot + (topZ - L.foot) * t);
    const shadowOf = (q: V3): V3 | null => {
      const dx = q.x - FLAME.x;
      const dy = q.y - FLAME.y;
      const dz = q.z - FLAME.z;
      if (dy < -1e-6) {
        const t = -FLAME.y / dy;
        const f = v3(FLAME.x + dx * t, 0, FLAME.z + dz * t);
        if (Math.abs(f.x) <= FRONT) return f;
      }
      return null;
    };
    let shade = '';
    for (const sx of [-1, 1]) {
      const pts: Pt[] = [];
      for (let i = 0; i <= 24; i++) {
        const q = shadowOf(railAt(sx, i / 24));
        if (!q) break;
        pts.push(PV(q));
      }
      if (pts.length > 1) shade += pen(pts, 0.8, { profile: TAPER, min: 0.1, straight: true, r });
    }
    for (let y = 0.3; y < 1.4; y += 0.3) {
      const t = y / L.top;
      const a = shadowOf(railAt(-1, t));
      const b = shadowOf(railAt(1, t));
      if (a && b) shade += pen([PV(a), PV(b)], 0.5, { profile: EVEN, straight: true, r });
    }
    out += solid(shade);

    let ladder = '';
    for (const sx of [-1, 1]) ladder += recede(railAt(sx, 0), railAt(sx, 1), 0.85, 0.5);
    let rungsD = '';
    for (let y = 0.3; y < L.top - 0.1; y += 0.3) {
      const t = y / L.top;
      const a = PV(railAt(-1, t));
      const b = PV(railAt(1, t));
      rungsD += `M${n2(a.x)} ${n2(a.y)}L${n2(b.x)} ${n2(b.y)}`;
    }
    // The hooks at the top, over a rail that is only dots; the castors at the foot.
    let hooks = '';
    for (const sx of [-1, 1]) {
      const a = PV(railAt(sx, 1));
      const hk = PV(v3(L.x + sx * L.half, L.top + 0.16, G.z - 0.05));
      hooks += pen([a, pt(a.x, hk.y), pt(hk.x + 0.9, hk.y - 0.3), pt(hk.x + 1.2, hk.y + 0.9)], 0.6, { profile: (t) => 1 - t * 0.5, min: 0.4, r });
      const f = PV(railAt(sx, 0));
      out += `<circle cx="${n2(f.x)}" cy="${n2(f.y - 0.5)}" r="0.75" fill="${PAPER}" stroke="${LAC}" stroke-width="0.4"/>`;
    }
    out += `<path d="${ladder + hooks}" fill="${LAC}" stroke="${PAPER}" stroke-width="0.3" paint-order="stroke"/>`;
    out += lines(rungsD, 0.5, LAC, ` stroke="${LAC}"`);

    // ── The candlestick, standing on the floor beside the lectern.
    const sf = P(STICK.x, 0, STICK.z);
    const sk = D / STICK.z; // page units to the metre, here
    let stick = '';
    stick += pen([pt(sf.x, sf.y - 0.06 * sk), pt(sf.x - 0.2 * sk, sf.y + 0.3)], 0.7, { profile: EVEN, straight: true, r });
    stick += pen([pt(sf.x, sf.y - 0.06 * sk), pt(sf.x + 0.18 * sk, sf.y + 0.2)], 0.7, { profile: EVEN, straight: true, r });
    stick += pen([pt(sf.x, sf.y - 0.06 * sk), pt(sf.x + 0.02 * sk, sf.y + 0.9)], 0.6, { profile: EVEN, straight: true, r });
    stick += pen([pt(sf.x, sf.y - 0.05 * sk), pt(sf.x - 0.12, sf.y - 0.7 * sk), pt(sf.x, sf.y - 1.34 * sk)], 0.95, { profile: (t) => 0.75 + Math.abs(Math.sin(t * Math.PI * 5)) * 0.35, r });
    stick += pen([pt(sf.x - 0.1 * sk, sf.y - 1.35 * sk), pt(sf.x + 0.1 * sk, sf.y - 1.35 * sk)], 0.9, { profile: EVEN, straight: true, r });
    out += solid(stick);
    const cnd = candle(sf.x, sf.y - 1.36 * sk, 0.17 * sk, 0.11 * sk, sub(r), { flame: true, drips: 2 });
    out += cnd.ink;

    // ── The lectern, and the book.
    const lf = P(LECT.x, 0, LECT.z);
    const lk = D / LECT.z;
    let lect = '';
    lect += pen([pt(lf.x, lf.y - 0.08 * lk), pt(lf.x - 0.3 * lk, lf.y + 0.4)], 0.85, { profile: EVEN, straight: true, r });
    lect += pen([pt(lf.x, lf.y - 0.08 * lk), pt(lf.x + 0.28 * lk, lf.y + 0.3)], 0.85, { profile: EVEN, straight: true, r });
    lect += pen([pt(lf.x, lf.y - 0.08 * lk), pt(lf.x + 0.03 * lk, lf.y + 1.1)], 0.75, { profile: EVEN, straight: true, r });
    lect += pen([pt(lf.x, lf.y - 0.06 * lk), pt(lf.x + 0.1, lf.y - 0.5 * lk), pt(lf.x, lf.y - 0.92 * lk)], 1.45, { profile: (t) => 0.7 + Math.abs(Math.sin(t * Math.PI * 4)) * 0.4, r });
    out += solid(lect);
    // The desk: a slanted board on a cleat, tipped toward the reader and toward us.
    const dc = pt(lf.x, lf.y - 1.0 * lk);
    const hw = 0.46 * lk;
    const desk = [pt(dc.x - hw, dc.y + 1.6), pt(dc.x + hw, dc.y + 1.6), pt(dc.x + hw - 0.8, dc.y - 2.6), pt(dc.x - hw + 0.8, dc.y - 2.6)];
    out += solid(poly([pt(dc.x - hw, dc.y + 1.6), pt(dc.x + hw, dc.y + 1.6), pt(dc.x + hw, dc.y + 2.6), pt(dc.x - hw, dc.y + 2.6)], true));
    out += `<path d="${poly(desk, true)}" fill="${PAPER}" stroke="${LAC}" stroke-width="0.5"/>`;
    // The book: its boards first, coloured, then the pages, open and bellied at the spine.
    const bw = 0.4 * lk;
    const bm = pt(dc.x, dc.y - 0.4);
    const boards = [pt(bm.x - bw - 0.5, bm.y + 1.4), pt(bm.x, bm.y + 2.0), pt(bm.x + bw + 0.5, bm.y + 1.4), pt(bm.x + bw + 0.1, bm.y - 2.3), pt(bm.x, bm.y - 1.9), pt(bm.x - bw - 0.1, bm.y - 2.3)];
    out += `<path d="${poly(boards, true)}" fill="${accent}" opacity="0.62"/>`;
    out += solid(pen([...boards, boards[0]], 0.45, { profile: EVEN, straight: true, min: 0.8, r }));
    const leaf = (dir: number) => [pt(bm.x, bm.y + 1.3), pt(bm.x + dir * bw * 0.5, bm.y + 0.7), pt(bm.x + dir * bw, bm.y + 1.0), pt(bm.x + dir * (bw - 0.3), bm.y - 2.2), pt(bm.x + dir * bw * 0.5, bm.y - 2.6), pt(bm.x, bm.y - 1.6)];
    for (const dir of [-1, 1]) {
      const pg = leaf(dir);
      out += `<path d="${poly(spline([...pg, pg[0]], 3), true)}" fill="${PAPER}" stroke="${LAC}" stroke-width="0.32"/>`;
      let text = '';
      for (let k = 0; k < 4; k++) {
        const yy = bm.y - 1.5 + k * 0.62;
        text += `M${n2(bm.x + dir * 0.7)} ${n2(yy + 0.25)}L${n2(bm.x + dir * (bw - 0.8))} ${n2(yy + (dir > 0 ? 0 : 0.05))}`;
      }
      out += lines(text, 0.2, LAC, ' opacity="0.7"');
    }
    // A ribbon left in it, hanging over the edge of the desk.
    out += `<path d="${pen([pt(bm.x + 0.6, bm.y + 1.6), pt(bm.x + 1.0, dc.y + 3.6), pt(bm.x + 0.7, dc.y + 5.2)], 0.7, { profile: (t) => 1 - t * 0.3, min: 0.6, r })}" fill="${accent}"/>`;

    // ── The reader.
    const rf = P(READER.x, 0, READER.z);
    const who = posed({ x: rf.x, y: rf.y, h: (D * 1.72) / READER.z, face: -1, lean: 12, hat: 'hood', coat: 'robe', light: -1, near: [pt(0.09, 0.13), pt(0.17, 0.17)], far: [pt(0.05, 0.16), pt(0.12, 0.22)] }, sub(r));
    out += who.markup;

    return out;
  },
};
