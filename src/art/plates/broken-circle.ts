import { INK } from '../palette';
import { jit, type Pt, type Rand } from '../rough';
import { EVEN, TAPER, circlePts, curve, dots, inPoly, lines, n1, n2, noise2, pen, poly, poly1, pt, ribbon, rowsBetween, smooth, solid, stipple, toneLines, toneRows } from '../ink';
import { sub } from '../motifs';
import { IMG, IMG_B, IMG_R, type PlateDef } from './frame';

/**
 * The Unclosed Ring. A cloister drawn the way an architect draws one, from straight above, with a low
 * afternoon laid across it in shadows: three walks one inside another, like the board's three rings,
 * a path in from the middle of each side, and a well where the paths would meet. Every pier of every
 * ring is built but one, the outer ring's last corner. The crane has the stone for it in the air and
 * the mason has his hands on it: it is a little too large, as were the six before it, each a little
 * smaller than the last, laid out in a row and crossed through. Round the outer walk someone has been
 * walking, from the well, three times round and then to the gap, and no farther.
 */

const PAPER = INK.bone;
/** The middle of the cloister. */
const C = pt(81, 89);
/** How far a shadow reaches, across and down, for each unit of height: the light is low, from the upper left. */
const K = 0.7;
/** The three rings, middle to wall-line; their walls' thickness and height. */
const R1 = 60;
const R2 = 40;
const R3 = 20;
const T1 = 6;
const T2 = 2.6;
const T3 = 3.4;
const H1 = 12;
const H2 = 9;
const H3 = 3;
/** Half an outer pier; the outer piers stand higher than the wall and carry pyramids. */
const P1 = 5.2;
const PIER_H = 13.4;
/** Half an arcade pier, half a gate's length along its walk. */
const P2 = 2.6;
const GATE = 3.8;
/** Half a path. */
const PATH = 2.5;
/** The corner that is not built: where the outer ring's eighth pier should stand. */
const GAP = { x0: C.x + R1 - P1, y0: C.y + R1 - P1, x1: C.x + R1 + P1, y1: C.y + R1 + P1 };
/** The stone in the air beside it, a little too large for it. */
const STONE = { x: GAP.x1 + 7.6, y: GAP.y1 + 7.6, h: 6.6, z0: 10.5, z1: 15.9 };
/** The mason's feet, and his height: off the stone's lower left corner, facing it, a hand on each face. */
const MASON = pt(STONE.x - STONE.h - 3.25, STONE.y + STONE.h + 3.25);
const MASON_H = 16;
/** The crane's mast, and the top of it. */
const MAST = pt(175.5, 171);
const MAST_H = 30;
const TIP_Z = 25;
/** The board's eight points on a ring: corners and middles, clockwise from the upper left. */
const NODES: [number, number][] = [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]];
/** The six stones that were too large, largest first: centre, half-size. */
const REJECTS: [number, number, number][] = [[164, 35, 8], [166.4, 54, 7.6], [167.6, 72.2, 7.3], [167.4, 89.8, 7.05], [166, 106.8, 6.85], [163.8, 123.4, 6.7]];
/** The masons' lodge, under its roof: walls, eaves, the ridge's line. */
const LODGE = { x0: 58, y0: 176, x1: 92, y1: 198, ridge: 187, eave: 9, top: 15.5 };
/** The trees in the four corners of the garden: centre, crown. */
const TREES: [number, number, number][] = [[C.x - 30, C.y - 30.2, 5.9], [C.x + 30.2, C.y - 29.8, 5.4], [C.x - 29.8, C.y + 30, 5.6], [C.x + 30, C.y + 30.2, 5.8]];
const TREE_Z = 11;
const WELL_R = 5.6;

/* ───────────── light and shadow ───────────── */

interface Caster { bb: readonly [number, number, number, number]; hit: (x: number, y: number) => boolean }

/** A block on the ground or in the air, from z0 up to z1: its shadow is the block slid down and right. */
function blockC(x0: number, y0: number, x1: number, y1: number, z1: number, z0 = 0): Caster {
  const a = z0 * K;
  const b = z1 * K;
  return { bb: [x0 + a, y0 + a, x1 + b, y1 + b], hit: (x, y) => Math.max(x - x1, y - y1, a) <= Math.min(x - x0, y - y0, b) };
}

/** A thin arcaded wall: open below its arches, so its shadow is a row of arches in the dark. */
function arcadeC(horiz: boolean, f0: number, f1: number, u0: number, u1: number): Caster {
  const reach = H2 * K;
  const bays = Math.round((u1 - u0) / 5.3);
  const bay = (u1 - u0) / bays;
  const half = (bay - 0.95) / 2;
  const spring = 4.6;
  const open = (u: number, z: number) => {
    const d = Math.abs(((u - u0) % bay) - bay / 2);
    return d < half && z < spring + Math.sqrt(half * half - d * d);
  };
  return {
    bb: horiz ? [u0, f0, u1 + reach, f1 + reach] : [f0, u0, f1 + reach, u1 + reach],
    hit: (x, y) => {
      const across = horiz ? y : x;
      const along = horiz ? x : y;
      // The arches read as a screen at the wall's middle plane.
      const t = across - (f0 + f1) / 2;
      if (t < 0) return false;
      const z = t / K;
      if (z > H2) return false;
      const u = along - t;
      if (u < u0 || u > u1) return false;
      return !open(u, z);
    },
  };
}

/** A round crown or ball in the air. */
function sphereC(cx: number, cy: number, cz: number, rad: number): Caster {
  const reach = (cz + rad) * K;
  const A = 2 + 1 / (K * K);
  return {
    bb: [cx - rad - 1, cy - rad - 1, cx + rad + reach + 1, cy + rad + reach + 1],
    hit: (x, y) => {
      const s = (x - cx + (y - cy) + cz / K) / A;
      if (s < 0) return false;
      const dx = x - s - cx;
      const dy = y - s - cy;
      const dz = s / K - cz;
      return dx * dx + dy * dy + dz * dz <= rad * rad;
    },
  };
}

/** An upright drum: the well's curb. */
function drumC(cx: number, cy: number, rad: number, z1: number): Caster {
  const reach = z1 * K;
  return {
    bb: [cx - rad, cy - rad, cx + rad + reach, cy + rad + reach],
    hit: (x, y) => {
      const d = Math.abs(x - cx - (y - cy)) / Math.SQRT2;
      if (d > rad) return false;
      const t = (x - cx + (y - cy)) / 2;
      const w = Math.sqrt(rad * rad - d * d) / Math.SQRT2;
      return t + w >= 0 && t - w <= reach;
    },
  };
}

/** A pitched roof on walls: sampled up the ray toward the light. */
function roofC(): Caster {
  const L = LODGE;
  const reach = L.top * K;
  const height = (qx: number, qy: number) => {
    if (qx < L.x0 || qx > L.x1 || qy < L.y0 || qy > L.y1) return -1;
    const half = Math.max(L.ridge - L.y0, L.y1 - L.ridge);
    return L.eave + (L.top - L.eave) * (1 - Math.abs(qy - L.ridge) / half);
  };
  return {
    bb: [L.x0, L.y0, L.x1 + reach, L.y1 + reach],
    hit: (x, y) => {
      for (let t = 0; t <= reach; t += 0.45) {
        if (height(x - t, y - t) >= t / K) return true;
      }
      return false;
    },
  };
}

/** The mason's own shadow: his outline as the light sees it, laid on the ground down and to the right. */
function masonShadow(): Pt[] {
  const h = MASON_H;
  // He faces up and to the right, across the light, so the light sees him side on: a profile, the
  // top hat, the nose, the coat, and his arms straight out to the stone. Forward is +w.
  const outline: [number, number][] = [
    [-0.03, 0], [-0.036, 0.1], [-0.095, 0.14], [-0.076, 0.45], [-0.088, 0.66], [-0.074, 0.8], [-0.046, 0.85], [-0.052, 0.89],
    [-0.105, 0.898], [-0.105, 0.916], [-0.056, 0.921], [-0.05, 1.03], [0.052, 1.035], [0.057, 0.921], [0.112, 0.915], [0.112, 0.899],
    [0.062, 0.894], [0.08, 0.868], [0.06, 0.856], [0.056, 0.84], [0.04, 0.826], [0.072, 0.805], [0.13, 0.792], [0.2, 0.782], [0.248, 0.776],
    [0.259, 0.748], [0.238, 0.728], [0.16, 0.737], [0.095, 0.722], [0.082, 0.6], [0.078, 0.45], [0.104, 0.14], [0.062, 0.12], [0.096, 0.022], [0.094, 0],
  ];
  const lx = Math.SQRT1_2;
  const ly = -Math.SQRT1_2;
  return outline.map(([w, z]) => pt(MASON.x + w * h * lx + z * h * K, MASON.y + w * h * ly + z * h * K));
}
const MASON_SHADOW = masonShadow();

/** Everything that stands up and throws a shadow on the ground. */
function buildCasters(): Caster[] {
  const out: Caster[] = [];
  const a = R1 + T1 / 2;
  const b = R1 - T1 / 2;
  // The outer walls, the south and east stopping at the gap.
  out.push(blockC(C.x - a, C.y - a, C.x + a, C.y - b, H1));
  out.push(blockC(C.x - a, C.y - a, C.x - b, C.y + a, H1));
  out.push(blockC(C.x - a, C.y + b, GAP.x0, C.y + a, H1));
  out.push(blockC(C.x + b, C.y - a, C.x + a, GAP.y0, H1));
  for (const [i, j] of NODES) {
    if (i === 1 && j === 1) continue;
    out.push(blockC(C.x + i * R1 - P1, C.y + j * R1 - P1, C.x + i * R1 + P1, C.y + j * R1 + P1, PIER_H + 0.8));
  }
  // The arcade, in eight runs between its piers and gates.
  const f0 = R2 - T2 / 2;
  const f1 = R2 + T2 / 2;
  for (const s of [-1, 1]) {
    const lo = s < 0 ? -f1 : f0;
    const hi = s < 0 ? -f0 : f1;
    for (const [u0, u1] of [[-R2 + P2, -GATE], [GATE, R2 - P2]] as const) {
      out.push(arcadeC(true, C.y + lo, C.y + hi, C.x + u0, C.x + u1));
      out.push(arcadeC(false, C.x + lo, C.x + hi, C.y + u0, C.y + u1));
    }
  }
  for (const [i, j] of NODES) {
    const cx = C.x + i * R2;
    const cy = C.y + j * R2;
    if (i !== 0 && j !== 0) out.push(blockC(cx - P2, cy - P2, cx + P2, cy + P2, H2 + 1));
    else {
      // A gate: two posts and a lintel the path goes under.
      const hx = i === 0 ? GATE : P2;
      const hy = i === 0 ? P2 : GATE;
      out.push(blockC(cx - hx, cy - hy, cx + hx, cy + hy, H2 + 1, 5.6));
      if (i === 0) {
        out.push(blockC(cx - GATE, cy - P2, cx - GATE + 1.1, cy + P2, H2 + 1));
        out.push(blockC(cx + GATE - 1.1, cy - P2, cx + GATE, cy + P2, H2 + 1));
      } else {
        out.push(blockC(cx - P2, cy - GATE, cx + P2, cy - GATE + 1.1, H2 + 1));
        out.push(blockC(cx - P2, cy + GATE - 1.1, cx + P2, cy + GATE, H2 + 1));
      }
    }
  }
  // The hedge round the court, open where the paths come in, a clipped ball at each corner.
  const g0 = R3 - T3 / 2;
  const g1 = R3 + T3 / 2;
  for (const s of [-1, 1]) {
    for (const [u0, u1] of [[-g1, -PATH - 0.2], [PATH + 0.2, g1]]) {
      const lo = s < 0 ? -g1 : g0;
      const hi = s < 0 ? -g0 : g1;
      out.push(blockC(C.x + u0, C.y + lo, C.x + u1, C.y + hi, H3));
      out.push(blockC(C.x + lo, C.y + u0, C.x + hi, C.y + u1, H3));
    }
  }
  for (const [i, j] of NODES) if (i !== 0 && j !== 0) out.push(sphereC(C.x + i * R3, C.y + j * R3, H3 + 1.8, 2.5));
  out.push(drumC(C.x, C.y, WELL_R, 2.6));
  for (const [tx, ty, cr] of TREES) out.push(sphereC(tx, ty, TREE_Z, cr));
  // The yard.
  out.push(blockC(STONE.x - STONE.h, STONE.y - STONE.h, STONE.x + STONE.h, STONE.y + STONE.h, STONE.z1, STONE.z0));
  for (const [sx, sy, sh] of REJECTS) out.push(blockC(sx - sh, sy - sh, sx + sh, sy + sh, 6));
  out.push(roofC());
  out.push(blockC(LODGE.x1 - 7, LODGE.y0 + 3.5, LODGE.x1 - 3.5, LODGE.y0 + 7, 18));
  // The scaffold's boards, standing on their poles.
  for (const s of SCAFFOLD) out.push(blockC(s[0], s[1], s[2], s[3], 7.3, 6.7));
  return out;
}

/** The scaffold's boards: along the south wall west of the gap, and the east wall above it. */
const SCAFFOLD: [number, number, number, number][] = [[109, C.y + R1 + T1 / 2 + 0.6, GAP.x0 - 1.4, C.y + R1 + T1 / 2 + 5.4], [C.x + R1 + T1 / 2 + 0.6, 113, C.x + R1 + T1 / 2 + 5.4, GAP.y0 - 1.4]];

const CASTERS = buildCasters();

/** The casters sorted into cells of the picture, so a point asks only the few that could reach it. */
const CELL = 8;
const GX0 = IMG.x - 4;
const GY0 = IMG.y - 4;
const GW = Math.ceil((IMG.w + 8) / CELL);
const GH = Math.ceil((IMG.h + 8) / CELL);
const cellOf = (v: number, v0: number, n: number) => Math.max(0, Math.min(n - 1, Math.floor((v - v0) / CELL)));
const BUCKETS: Caster[][] = (() => {
  const grid: Caster[][] = Array.from({ length: GW * GH }, () => []);
  for (const c of CASTERS) {
    const [x0, y0, x1, y1] = c.bb;
    for (let gy = cellOf(y0, GY0, GH); gy <= cellOf(y1, GY0, GH); gy++) for (let gx = cellOf(x0, GX0, GW); gx <= cellOf(x1, GX0, GW); gx++) grid[gy * GW + gx].push(c);
  }
  return grid;
})();

function inShadow(x: number, y: number): boolean {
  for (const c of BUCKETS[cellOf(y, GY0, GH) * GW + cellOf(x, GX0, GW)]) {
    const b = c.bb;
    if (x < b[0] || x > b[2] || y < b[1] || y > b[3]) continue;
    if (c.hit(x, y)) return true;
  }
  return false;
}

/* ───────────── what the ground is made of ───────────── */

const cheb = (x: number, y: number) => Math.max(Math.abs(x - C.x), Math.abs(y - C.y));
const inRect = (x: number, y: number, x0: number, y0: number, x1: number, y1: number) => x >= x0 && x <= x1 && y >= y0 && y <= y1;

/** Whatever stands up from the ground and hides it: walls, piers, the hedge, the well, crowns, stones, roofs. */
const BALL2 = 2.7 * 2.7;
const WELL2 = (WELL_R + 0.3) * (WELL_R + 0.3);
function raised(x: number, y: number): boolean {
  const dx = x - C.x;
  const dy = y - C.y;
  const ax = dx < 0 ? -dx : dx;
  const ay = dy < 0 ? -dy : dy;
  const m = ax > ay ? ax : ay;
  const u = ax > ay ? ay : ax;
  if (m <= R1 + P1 + 0.3) {
    if (m >= R1 - P1 - 0.3) {
      // The outer wall and its piers, but not the corner that is not built.
      if (m >= R1 - T1 / 2 - 0.3 && m <= R1 + T1 / 2 + 0.3 && !(x >= GAP.x0 && y >= GAP.y0)) return true;
      if ((u <= P1 + 0.3 || u >= R1 - P1 - 0.3) && !(x >= GAP.x0 - 0.3 && y >= GAP.y0 - 0.3)) return true;
    } else if (m >= R2 - P2 - 0.2 && m <= R2 + P2 + 0.2) {
      // The arcade, its piers and gates.
      if (m >= R2 - T2 / 2 - 0.2 && m <= R2 + T2 / 2 + 0.2) return true;
      if (u <= GATE + 0.2 || u >= R2 - P2 - 0.2) return true;
    } else if (m > R3 + 3) {
      for (let i = 0; i < TREES.length; i++) {
        const t = TREES[i];
        const ex = x - t[0];
        const ey = y - t[1];
        const rr = t[2] + 0.6;
        if (ex * ex + ey * ey < rr * rr) return true;
      }
    } else {
      // The hedge, its balls, the well.
      if (m >= R3 - T3 / 2 - 0.2 && m <= R3 + T3 / 2 + 0.2 && u > PATH + 0.2) return true;
      const bx = ax - R3;
      const by = ay - R3;
      if (bx * bx + by * by < BALL2) return true;
      if (dx * dx + dy * dy < WELL2) return true;
    }
  }
  if (m < R1 + T1 / 2 + 0.3) return false;
  // The yard: the stone, the six, the lodge, the scaffold.
  if (inRect(x, y, STONE.x - STONE.h - 0.4, STONE.y - STONE.h - 0.4, STONE.x + STONE.h + 0.4, STONE.y + STONE.h + 0.4)) return true;
  if (x > 155) {
    for (let i = 0; i < REJECTS.length; i++) {
      const [sx, sy, sh] = REJECTS[i];
      if (inRect(x, y, sx - sh - 0.3, sy - sh - 0.3, sx + sh + 0.3, sy + sh + 0.3)) return true;
    }
  }
  if (inRect(x, y, LODGE.x0 - 0.3, LODGE.y0 - 0.3, LODGE.x1 + 0.3, LODGE.y1 + 0.3)) return true;
  for (let i = 0; i < SCAFFOLD.length; i++) {
    const s = SCAFFOLD[i];
    if (inRect(x, y, s[0] - 0.3, s[1] - 0.3, s[2] + 0.3, s[3] + 0.3)) return true;
  }
  return false;
}

const lawnN = noise2(11, 9);
const meadN = noise2(23, 19);

/** Trodden ground about the work: the gap, the crane, the lodge, the row of stones. */
const YARD: [number, number, number][] = [[GAP.x1 + 6, GAP.y1 + 8, 30], [MAST.x, MAST.y, 20], [76, 187, 27], [166, 86, 20], [166, 48, 16], [128, 178, 14], [104, 191, 13]];
function yard(x: number, y: number): number {
  let v = 0;
  for (let i = 0; i < YARD.length; i++) {
    const [cx, cy, rr] = YARD[i];
    const ex = x - cx;
    const ey = y - cy;
    const d2 = ex * ex + ey * ey;
    if (d2 >= rr * rr) continue;
    v = Math.max(v, 1 - smooth(rr * 0.45, rr, Math.sqrt(d2)));
  }
  return v;
}

/**
 * The ground's own tone, before any shadow: bare walks and gravel, the garden's grass in two cuts, the
 * meadow in two with broad darker patches, thinning to bare where the yard is trodden.
 */
function ground(x: number, y: number): number {
  const m = cheb(x, y);
  if (m < R3) return 0;
  if (m < R2) {
    if (Math.min(Math.abs(x - C.x), Math.abs(y - C.y)) < PATH) return 0;
    return lawnN(x, y) > 0.58 ? 0.36 : 0.27;
  }
  if (m < R1) return 0;
  const yd = yard(x, y);
  if (yd > 0.55) return 0;
  if (yd > 0.3) return 0.13;
  return meadN(x, y) > 0.63 ? 0.31 : 0.19;
}

/* ───────────── small things drawn from above ───────────── */

const rectD = (x0: number, y0: number, x1: number, y1: number) => `M${n2(x0)} ${n2(y0)}H${n2(x1)}V${n2(y1)}H${n2(x0)}Z`;
/** One decimal, without a leading zero: for the many small marks. */
const f1 = (v: number) => n1(v).replace(/^(-?)0\./, '$1.');
const SWELL_LOW = (t: number) => Math.sin(Math.PI * t) ** 0.8;

/** A box's edges seen from above: the two sides toward the light go in `lit`, the two away from it in `dark`. */
interface Edges { lit: string; dark: string }
const edges = (): Edges => ({ lit: '', dark: '' });
function boxEdges(e: Edges, x0: number, y0: number, x1: number, y1: number) {
  e.lit += `M${n1(x0)} ${n1(y1)}V${n1(y0)}H${n1(x1)}`;
  e.dark += `M${n1(x1)} ${n1(y0)}V${n1(y1)}H${n1(x0)}`;
}
/** Ruled edges with square corners, fine toward the light and heavy away from it. */
const crisp = (e: Edges, thin: number, heavy: number) =>
  `<path d="${e.lit}" fill="none" stroke="${INK.lacquer}" stroke-width="${thin}" stroke-linecap="square"/><path d="${e.dark}" fill="none" stroke="${INK.lacquer}" stroke-width="${heavy}" stroke-linecap="square"/>`;

/** A ruled edge: a straight stroke of nearly even weight that swells a little along its length, its ends lifted. */
function rule(a: Pt, b: Pt, w: number, r: Rand): string {
  const len = Math.hypot(b.x - a.x, b.y - a.y);
  const n = Math.max(2, Math.ceil(len / 10));
  const pts: Pt[] = [];
  const ws: number[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    pts.push(pt(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t));
    ws.push(w * (i === 0 || i === n ? 0.62 : 0.88 + r() * 0.24));
  }
  return ribbon(pts, ws);
}

/** The parts of the piers, gathered so that all of them print as a handful of paths. */
interface Piers { fill: string; south: string; east: string; diag: string; edge: Edges }
const piers = (): Piers => ({ fill: '', south: '', east: '', diag: '', edge: edges() });
function printPiers(p: Piers): string {
  return `<path d="${p.fill}" fill="${PAPER}"/>` + lines(p.south, 0.3) + lines(p.east, 0.4) + lines(p.diag, 0.32) + crisp(p.edge, 0.45, 1.05);
}

/** A pier with a pyramid cap, from above: its two faces toward the light bare, the other two lined. */
function pierTop(p: Piers, cx: number, cy: number, a: number) {
  p.fill += rectD(cx - a, cy - a, cx + a, cy + a);
  for (let d = 0.55; d < a - 0.2; d += 0.62) {
    const hw = d - 0.25;
    p.south += `M${n2(cx - hw)} ${n2(cy + d)}H${n2(cx + hw)}`;
    p.east += `M${n2(cx + d)} ${n2(cy - hw)}V${n2(cy + hw)}`;
  }
  p.diag += `M${n2(cx - a)} ${n2(cy - a)}L${n2(cx + a)} ${n2(cy + a)}M${n2(cx + a)} ${n2(cy - a)}L${n2(cx - a)} ${n2(cy + a)}`;
  boxEdges(p.edge, cx - a, cy - a, cx + a, cy + a);
}

/**
 * A crown of leaves from above: an edge of small scallops, lined closer toward the shadowed side, a
 * few clumps of leaves picked out where the light is, the edge cut heavier away from it.
 */
function crownTop(cx: number, cy: number, rad: number, r: Rand): string {
  const n = Math.max(9, Math.round(rad * 3.1));
  const pts: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const a = ((i + r() * 0.35) / n) * Math.PI * 2;
    const k = 0.84 + r() * 0.12;
    pts.push(pt(cx + Math.cos(a) * rad * k, cy + Math.sin(a) * rad * k));
  }
  let edge = `M${f1(pts[0].x)} ${f1(pts[0].y)}`;
  let dark = '';
  for (let i = 0; i < n; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % n];
    const rr = f1(Math.hypot(b.x - a.x, b.y - a.y) * (0.56 + r() * 0.12));
    const seg = `A${rr} ${rr} 0 0 1 ${f1(b.x)} ${f1(b.y)}`;
    edge += seg;
    const facing = ((a.x + b.x) / 2 - cx + ((a.y + b.y) / 2 - cy)) / (rad * Math.SQRT2);
    if (facing > -0.15) dark += `M${f1(a.x)} ${f1(a.y)}${seg}`;
  }
  const inside = inPoly(pts);
  let out = `<path d="${edge}Z" fill="${PAPER}" stroke="${INK.lacquer}" stroke-width="0.42"/>`;
  out += toneLines([cx - rad - 1, cy - rad - 1, rad * 2 + 2, rad * 2 + 2], 62, 0.8, (x, y) => {
    if (!inside(x, y)) return 0;
    const t = (x - cx + (y - cy)) / (rad * Math.SQRT2);
    return t < -0.3 ? 0.13 : t < 0.32 ? 0.46 : 0.8;
  }, { r: sub(r), wave: 0.2 });
  // Clumps of leaves on the lit side: small scallops of their own.
  let clumps = '';
  for (let i = 0; i < Math.round(rad * 0.8); i++) {
    const a = (175 + r() * 130) * (Math.PI / 180);
    const d = rad * (0.2 + r() * 0.5);
    const lx = cx + Math.cos(a) * d;
    const ly = cy + Math.sin(a) * d;
    const w = 0.9 + r() * 0.5;
    const s = f1(w * 0.55);
    clumps += `M${f1(lx - w)} ${f1(ly)}A${s} ${s} 0 0 1 ${f1(lx)} ${f1(ly - 0.1)}A${s} ${s} 0 0 1 ${f1(lx + w)} ${f1(ly + 0.1)}`;
  }
  out += lines(clumps, 0.26) + lines(dark, 0.85);
  return out;
}

/** A clipped ball of box from above: a round of paper, the side away from the light a dark crescent. */
function ballTop(cx: number, cy: number, rad: number): string {
  const q = rad * Math.SQRT1_2;
  const ne = `${f1(cx + q)} ${f1(cy - q)}`;
  const sw = `${f1(cx - q)} ${f1(cy + q)}`;
  const big = f1(rad * 1.45);
  return `<circle cx="${n2(cx)}" cy="${n2(cy)}" r="${rad}" fill="${PAPER}" stroke="${INK.lacquer}" stroke-width="0.45"/>` +
    `<path d="M${ne}A${rad} ${rad} 0 0 1 ${sw}A${big} ${big} 0 0 0 ${ne}Z" fill="${INK.lacquer}" opacity="0.82"/>`;
}

/** A clump of rough grass seen from above: a few short blades, leaning every way. */
function tuftTop(st: Steps, x: number, y: number, s: number, r: Rand) {
  const n = 3 + Math.floor(r() * 2);
  for (let i = 0; i < n; i++) {
    const a = r() * Math.PI * 2;
    const len = s * (0.5 + r() * 0.6);
    st.to(x + jit(r) * s * 0.5, y + jit(r) * s * 0.4);
    st.by(Math.cos(a) * len, Math.sin(a) * len * 0.7);
  }
}

/** A loose stone in the grass from above: a lump, its edge heavier away from the light. */
function pebble(x: number, y: number, s: number, r: Rand): { body: string; dark: string } {
  const pts: Pt[] = [];
  // Round from the upper right, so the first five points are the side away from the light.
  for (let i = 0; i < 7; i++) {
    const a = ((i / 7) * 360 - 60 + r() * 20) * (Math.PI / 180);
    const k = s * (0.78 + r() * 0.3);
    pts.push(pt(x + Math.cos(a) * k, y + Math.sin(a) * k * 0.8));
  }
  return { body: poly(pts, true), dark: poly1(pts.slice(0, 5)) };
}

/* ───────────── the walker ───────────── */

/** The trail: out from the well, along the east path, three times round the outer walk, widening, and into the gap. */
function trailPath(): Pt[] {
  const pts: Pt[] = [];
  for (let x = C.x + WELL_R + 1.6; x < C.x + R2 + 2; x += 2) pts.push(pt(x, C.y + 0.9));
  const laps = 3;
  const total = laps * Math.PI * 2;
  const end = total + 0.62;
  for (let th = 0; th <= end; th += 0.015) {
    const a = R2 + 4.4 + 8.6 * Math.min(1, th / total) + 0.7 * Math.sin(th * 2.3 + 1);
    const c = Math.cos(th);
    const s = Math.sin(th);
    const sx = Math.sign(c) * Math.abs(c) ** (2 / 9);
    const sy = Math.sign(s) * Math.abs(s) ** (2 / 9);
    const q = pt(C.x + a * sx, C.y + a * sy);
    if (pts.length && Math.hypot(q.x - pts[pts.length - 1].x, q.y - pts[pts.length - 1].y) < 0.6) continue;
    pts.push(q);
  }
  // The last steps, into the corner where the pier is not, to the middle of its footing.
  const last = pts[pts.length - 1];
  const stop = pt(C.x + R1, C.y + R1);
  for (let i = 1; i <= 5; i++) pts.push(pt(last.x + ((stop.x - last.x) * i) / 5, last.y + ((stop.y - last.y) * i) / 5));
  return pts;
}

/**
 * A path of many small marks written in short relative steps rounded to a tenth, the pen's place tracked
 * exactly so that the rounding never drifts.
 */
class Steps {
  d = '';
  private x = NaN;
  private y = NaN;
  private static q = (v: number) => Math.round(v * 10) / 10;
  private static pair = (a: number, b: number) => { const s = f1(b); return f1(a) + (s[0] === '-' ? '' : ' ') + s; };
  /** Lift the pen and set it down at (px, py). */
  to(px: number, py: number) {
    if (Number.isNaN(this.x)) {
      this.x = Steps.q(px);
      this.y = Steps.q(py);
      this.d += `M${Steps.pair(this.x, this.y)}`;
      return;
    }
    const dx = Steps.q(px - this.x);
    const dy = Steps.q(py - this.y);
    this.x = Steps.q(this.x + dx);
    this.y = Steps.q(this.y + dy);
    this.d += `m${Steps.pair(dx, dy)}`;
  }
  /** A short stroke from where the pen is. */
  by(dx: number, dy: number) {
    const a = Steps.q(dx);
    const b = Steps.q(dy);
    this.x = Steps.q(this.x + a);
    this.y = Steps.q(this.y + b);
    this.d += `l${Steps.pair(a, b)}`;
  }
  /** A dot where the pen is. */
  dot() { this.d += 'h.01'; }
}

function footprints(r: Rand): { sole: string; heel: string; soleDark: string; heelDark: string; lastSole: string; lastHeel: string } {
  const path = trailPath();
  const lengths = [0];
  for (let i = 1; i < path.length; i++) lengths.push(lengths[i - 1] + Math.hypot(path[i].x - path[i - 1].x, path[i].y - path[i - 1].y));
  const total = lengths[lengths.length - 1];
  const at = (s: number): [Pt, number, number] => {
    let i = 1;
    while (i < lengths.length - 1 && lengths[i] < s) i++;
    const a = path[i - 1];
    const b = path[i];
    const seg = lengths[i] - lengths[i - 1] || 1;
    const t = Math.max(0, Math.min(1, (s - lengths[i - 1]) / seg));
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    return [pt(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t), (b.x - a.x) / len, (b.y - a.y) / len];
  };
  const sole = new Steps();
  const heel = new Steps();
  const soleDark = new Steps();
  const heelDark = new Steps();
  const lastSole = new Steps();
  const lastHeel = new Steps();
  // A shoe's print, sole and heel, the toes turned a little out.
  const print = (c: Pt, ang: number, last = false) => {
    if (raised(c.x, c.y)) return;
    const dx = Math.cos(ang);
    const dy = Math.sin(ang);
    const dark = inShadow(c.x, c.y);
    const s = last ? lastSole : dark ? soleDark : sole;
    const h = last ? lastHeel : dark ? heelDark : heel;
    s.to(c.x - dx * 0.1, c.y - dy * 0.1);
    s.by(dx * 0.85, dy * 0.85);
    h.to(c.x - dx * 1.12, c.y - dy * 1.12);
    h.dot();
  };
  let k = 0;
  for (let s = 1.2; s < total - 3; s += 3.55 * (0.92 + r() * 0.16)) {
    const [p, tx, ty] = at(s);
    const side = k % 2 ? 1 : -1;
    const base = Math.atan2(ty, tx);
    print(pt(p.x - ty * side * 0.68 + jit(r) * 0.15, p.y + tx * side * 0.68 + jit(r) * 0.15), base + side * (0.16 + jit(r) * 0.05));
    k++;
  }
  // Both feet together at the end, where the pier should stand, toes out toward the stone.
  const [p] = at(total);
  const face = Math.PI / 4;
  print(pt(p.x + Math.sin(face) * 0.8, p.y - Math.cos(face) * 0.8), face - 0.14, true);
  print(pt(p.x - Math.sin(face) * 0.8, p.y + Math.cos(face) * 0.8), face + 0.14, true);
  return { sole: sole.d, heel: heel.d, soleDark: soleDark.d, heelDark: heelDark.d, lastSole: lastSole.d, lastHeel: lastHeel.d };
}

/* ───────────── the plate ───────────── */

export const plate: PlateDef | null = {
  accent: 'oxblood',
  draftNote: 'Measured twice.',
  note: { x: IMG.x + 3, y: IMG_B + 14, rotate: -1.2 },
  draw(r: Rand, accent: string) {
    let out = '';
    const S = STONE;

    // The stone's colour first, under everything, laid a little off its edges.
    out += `<path d="${rectD(S.x - S.h - 0.5, S.y - S.h + 0.2, S.x + S.h + 0.3, S.y + S.h + 0.6)}" fill="${accent}" opacity="0.56"/>`;

    // ── The ground. Level lines for the grass of the garden and the meadow outside; in the garden's
    // east and west runs they stand upright, so the mowing goes round with the walks. The walks, the
    // paths and the court are bare.
    const ewLawn = (x: number, y: number) => {
      const m = cheb(x, y);
      return m > R3 && m < R2 && Math.abs(x - C.x) > Math.abs(y - C.y);
    };
    const outer = R1 + T1 / 2;
    out += toneRows(rowsBetween(IMG.y + 0.6, IMG_B + 0.5, 1.55, 1.55, sub(r)), IMG.x - 1, IMG_R + 1, (x, y) => (cheb(x, y) < outer || raised(x, y) ? 0 : ground(x, y)), { r: sub(r), step: 0.9, min: 0.12, wave: 0.1 });
    out += toneRows(rowsBetween(C.y - R2, C.y + R2, 1.08, 1.08, sub(r)), C.x - R2, C.x + R2, (x, y) => (raised(x, y) || ewLawn(x, y) ? 0 : ground(x, y)), { r: sub(r), step: 0.8, min: 0.12, wave: 0.08 });
    out += toneLines([C.x - R2, C.y - R2, R2 * 2, R2 * 2], 90, 1.08, (x, y) => (ewLawn(x, y) && !raised(x, y) ? ground(x, y) : 0), { r: sub(r), wave: 0.08, step: 0.8 });
    // Every shadow, laid over whatever it falls on in lines running the way the light runs.
    const shadowTone = (x: number, y: number) => (!inShadow(x, y) || raised(x, y) ? 0 : 0.84);
    out += toneLines([IMG.x - 1, IMG.y - 1, IMG.w + 2, IMG.h + 2], 45, 1.06, shadowTone, { r: sub(r), wave: 0.05, step: 0.7 });
    // A man's shadow is too narrow for lines that run along it: laid as one dark shape, like the crane's.
    out += `<path d="${poly(MASON_SHADOW, true)}" fill="${INK.lacquer}" opacity="0.78"/>`;

    // ── The outer walls: coping stones across their tops, the faces cut fine toward the light and
    // heavy away from it, each wall stopped short of the corner with its stones left toothed.
    const a = R1 + T1 / 2;
    const b = R1 - T1 / 2;
    let joints = '';
    const jointRun = (horiz: boolean, fixed0: number, fixed1: number, from: number, to: number, step: number) => {
      for (let u = from + step * (0.5 + r() * 0.3); u < to - 0.8; u += step * (0.85 + r() * 0.3)) {
        const skip = NODES.some(([i, j]) => {
          const px = C.x + i * R1;
          const py = C.y + j * R1;
          return horiz ? Math.abs(u - px) < P1 + 0.4 && Math.abs((fixed0 + fixed1) / 2 - py) < P1 + 2 : Math.abs(u - py) < P1 + 0.4 && Math.abs((fixed0 + fixed1) / 2 - px) < P1 + 2;
        });
        if (skip) continue;
        joints += horiz ? `M${n2(u)} ${n2(fixed0 + 0.2)}L${n2(u + jit(r) * 0.2)} ${n2(fixed1 - 0.2)}` : `M${n2(fixed0 + 0.2)} ${n2(u)}L${n2(fixed1 - 0.2)} ${n2(u + jit(r) * 0.2)}`;
      }
    };
    jointRun(true, C.y - a, C.y - b, C.x - a, C.x + a, 3.6);
    jointRun(true, C.y + b, C.y + a, C.x - a, GAP.x0, 3.6);
    jointRun(false, C.x - a, C.x - b, C.y - a, C.y + a, 3.6);
    jointRun(false, C.x + b, C.x + a, C.y - a, GAP.y0, 3.6);
    out += lines(joints, 0.3);
    let walls = '';
    const edge = (x0: number, y0: number, x1: number, y1: number, w: number) => { walls += rule(pt(x0, y0), pt(x1, y1), w, r); };
    edge(C.x - a, C.y - a, C.x + a, C.y - a, 0.55);
    edge(C.x - b, C.y - b, C.x + b, C.y - b, 1.25);
    edge(C.x - a, C.y - a, C.x - a, C.y + a, 0.55);
    edge(C.x - b, C.y - b, C.x - b, C.y + b, 1.25);
    edge(C.x - b, C.y + b, GAP.x0, C.y + b, 0.55);
    edge(C.x - a, C.y + a, GAP.x0, C.y + a, 1.25);
    edge(C.x + b, C.y - b, C.x + b, GAP.y0, 0.55);
    edge(C.x + a, C.y - a, C.x + a, GAP.y0, 1.25);
    // Toothed ends: the top course stepped back, the course below it showing.
    const tooth = 1.9;
    out += solid(walls);
    out += lines(poly([pt(GAP.x0, C.y + b), pt(GAP.x0, C.y + R1), pt(GAP.x0 - tooth, C.y + R1), pt(GAP.x0 - tooth, C.y + a)]) + poly([pt(C.x + b, GAP.y0), pt(C.x + R1, GAP.y0), pt(C.x + R1, GAP.y0 - tooth), pt(C.x + a, GAP.y0 - tooth)]), 0.95);
    out += toneLines([GAP.x0 - tooth, C.y + R1, tooth, T1 / 2], 90, 0.55, () => 0.45, { r: sub(r) });
    out += toneLines([C.x + R1, GAP.y0 - tooth, T1 / 2, tooth], 0, 0.55, () => 0.45, { r: sub(r) });
    const outerPiers = piers();
    for (const [i, j] of NODES) {
      if (i === 1 && j === 1) continue;
      pierTop(outerPiers, C.x + i * R1, C.y + j * R1, P1);
    }
    out += printPiers(outerPiers);
    // Where the eighth pier should stand: its footing laid and waiting, the square it must fill.
    out += lines(rectD(GAP.x0 + 0.3, GAP.y0 + 0.3, GAP.x1 - 0.3, GAP.y1 - 0.3), 0.5) + lines(rectD(GAP.x0 + 1.1, GAP.y0 + 1.1, GAP.x1 - 1.1, GAP.y1 - 1.1), 0.25, INK.lacquer, ' stroke-dasharray="0.9 0.7"');

    // ── The arcade: a thin wall on its arches, its coping in short stones, square piers at its corners
    // and a gate in the middle of each side where the path goes under.
    const c0 = R2 - T2 / 2;
    const c1 = R2 + T2 / 2;
    let arc = '';
    let arcJ = '';
    for (const s of [-1, 1]) {
      const yOut = C.y + s * c1;
      const yIn = C.y + s * c0;
      arc += rule(pt(C.x - c1, yOut), pt(C.x + c1, yOut), s < 0 ? 0.45 : 0.95, r);
      arc += rule(pt(C.x - c0, yIn), pt(C.x + c0, yIn), s < 0 ? 0.95 : 0.45, r);
      const xOut = C.x + s * c1;
      const xIn = C.x + s * c0;
      arc += rule(pt(xOut, C.y - c1), pt(xOut, C.y + c1), s < 0 ? 0.45 : 0.95, r);
      arc += rule(pt(xIn, C.y - c0), pt(xIn, C.y + c0), s < 0 ? 0.95 : 0.45, r);
      for (let u = -R2 + P2 + 1.4; u < R2 - P2 - 0.5; u += 2.8) {
        if (Math.abs(u) < GATE + 0.5) continue;
        arcJ += `M${n2(C.x + u)} ${n2(Math.min(yOut, yIn) + 0.15)}V${n2(Math.max(yOut, yIn) - 0.15)}`;
        arcJ += `M${n2(Math.min(xOut, xIn) + 0.15)} ${n2(C.y + u)}H${n2(Math.max(xOut, xIn) - 0.15)}`;
      }
    }
    out += lines(arcJ, 0.24) + solid(arc);
    let gFill = '';
    let gInset = '';
    const gEdge = edges();
    for (const [i, j] of NODES) {
      const cx = C.x + i * R2;
      const cy = C.y + j * R2;
      const corner = i !== 0 && j !== 0;
      const hx = corner ? P2 : i === 0 ? GATE : P2;
      const hy = corner ? P2 : i === 0 ? P2 : GATE;
      gFill += rectD(cx - hx, cy - hy, cx + hx, cy + hy);
      gInset += rectD(cx - hx + 0.9, cy - hy + 0.9, cx + hx - 0.9, cy + hy - 0.9);
      boxEdges(gEdge, cx - hx, cy - hy, cx + hx, cy + hy);
    }
    out += `<path d="${gFill}" fill="${PAPER}"/>` + lines(gInset, 0.28) + crisp(gEdge, 0.4, 0.95);

    // ── The garden's paths, edged, flagged across the walk, and the court's gravel.
    let edging = '';
    for (const [i, j] of NODES) {
      if (i !== 0 && j !== 0) continue;
      for (const side of [-1, 1]) {
        if (i === 0) {
          const x = C.x + side * PATH;
          edging += `M${n2(x)} ${n2(C.y + j * (R3 + T3 / 2))}L${n2(x)} ${n2(C.y + j * (R2 - P2))}`;
          edging += `M${n2(x)} ${n2(C.y + j * (R2 + P2))}L${n2(x)} ${n2(C.y + j * (R1 - P1))}`;
        } else {
          const y = C.y + side * PATH;
          edging += `M${n2(C.x + i * (R3 + T3 / 2))} ${n2(y)}L${n2(C.x + i * (R2 - P2))} ${n2(y)}`;
          edging += `M${n2(C.x + i * (R2 + P2))} ${n2(y)}L${n2(C.x + i * (R1 - P1))} ${n2(y)}`;
        }
      }
      for (const d of [R2 + P2 + 3.4, R2 + P2 + 7.6, R2 + P2 + 11.5]) {
        edging += i === 0 ? `M${n2(C.x - PATH)} ${n2(C.y + j * d)}H${n2(C.x + PATH)}` : `M${n2(C.x + i * d)} ${n2(C.y - PATH)}V${n2(C.y + PATH)}`;
      }
    }
    out += lines(edging, 0.3);
    let gravel = '';
    const gr = sub(r);
    for (let i = 0; i < 110; i++) {
      const x = C.x + (gr() * 2 - 1) * (R3 - T3 / 2 - 0.6);
      const y = C.y + (gr() * 2 - 1) * (R3 - T3 / 2 - 0.6);
      if (Math.hypot(x - C.x, y - C.y) < WELL_R + 1) continue;
      gravel += `M${f1(x)} ${f1(y)}h.01`;
    }
    for (const [i, j] of NODES) {
      if (i !== 0 && j !== 0) continue;
      for (let k = 0; k < 18; k++) {
        const along = R3 + T3 / 2 + gr() * (R2 - P2 - R3 - T3 / 2);
        const across = (gr() * 2 - 1) * (PATH - 0.5);
        gravel += i === 0 ? `M${f1(C.x + across)} ${f1(C.y + j * along)}h.01` : `M${f1(C.x + i * along)} ${f1(C.y + across)}h.01`;
      }
    }
    out += dots(gravel, 0.42, INK.lacquer, ' opacity="0.7"');

    // ── The hedge round the court: close dark leaves, its outline in small scallops; a clipped ball
    // at each corner.
    const h0 = R3 - T3 / 2;
    const h1 = R3 + T3 / 2;
    const inHedge = (x: number, y: number) => {
      const m = cheb(x, y);
      return m >= h0 && m <= h1 && Math.min(Math.abs(x - C.x), Math.abs(y - C.y)) > PATH + 0.2;
    };
    // Cut across the light, so the hedge stays apart from its own shadow.
    out += toneLines([C.x - h1, C.y - h1, h1 * 2, h1 * 2], 135, 0.78, (x, y) => {
      if (!inHedge(x, y)) return 0;
      const dx = x - C.x;
      const dy = y - C.y;
      const m = Math.max(Math.abs(dx), Math.abs(dy));
      const away = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? m - R3 : R3 - m) : dy > 0 ? m - R3 : R3 - m;
      return away > 0.1 ? 0.82 : 0.45;
    }, { r: sub(r), wave: 0.1, step: 0.6 });
    let scallop = '';
    let scallopLit = '';
    for (const s of [-1, 1]) {
      for (const [u0, u1] of [[-h1, -PATH - 0.2], [PATH + 0.2, h1]] as const) {
        for (const f of [h0, h1]) {
          const lit = (f === h0) === (s > 0);
          const pts: Pt[] = [];
          for (let u = u0; u <= u1 + 0.01; u += 1.1) pts.push(pt(C.x + u, C.y + s * f + Math.sin(u * 2.7) * 0.25));
          const pts2 = pts.map((q) => pt(C.x + s * f + Math.sin((q.x - C.x) * 2.7) * 0.25, C.y + (q.x - C.x)));
          if (lit) { scallopLit += poly1(pts) + poly1(pts2); } else { scallop += poly1(pts) + poly1(pts2); }
        }
      }
    }
    out += lines(scallop, 0.8) + lines(scallopLit, 0.4);
    for (const [i, j] of NODES) if (i !== 0 && j !== 0) out += ballTop(C.x + i * R3, C.y + j * R3, 2.5);

    // ── The well: a curb of stones, black water, the windlass across it and the bucket down.
    const wellOut = circlePts(C.x, C.y, WELL_R, 0, 360, 36);
    out += `<path d="${poly(wellOut, true)}" fill="${PAPER}"/>`;
    out += solid(poly(circlePts(C.x, C.y, WELL_R - 1.7, 0, 360, 28), true));
    let curb = '';
    for (let i = 0; i < 11; i++) {
      const ang = ((i / 11) * 360 + 8) * (Math.PI / 180);
      curb += `M${n2(C.x + Math.cos(ang) * (WELL_R - 1.7))} ${n2(C.y + Math.sin(ang) * (WELL_R - 1.7))}L${n2(C.x + Math.cos(ang) * WELL_R)} ${n2(C.y + Math.sin(ang) * WELL_R)}`;
    }
    out += lines(curb, 0.3);
    out += `<circle cx="${n2(C.x)}" cy="${n2(C.y)}" r="${WELL_R}" fill="none" stroke="${INK.lacquer}" stroke-width="0.45"/>`;
    out += solid(pen(circlePts(C.x, C.y, WELL_R, -30, 130, 9), 0.9, { profile: SWELL_LOW, min: 0.3, steps: 3, r }));
    // The windlass: its posts either side, the axle across, the crank, the rope down to the bucket;
    // and where the light throws the axle and posts down on the gravel.
    const az = 6.2;
    out += solid(pen([pt(C.x - WELL_R - 0.4 + az * K, C.y + az * K), pt(C.x + WELL_R + 0.4 + az * K, C.y + az * K)], 0.7, { profile: EVEN, straight: true, r }) +
      pen([pt(C.x - WELL_R - 0.4, C.y), pt(C.x - WELL_R - 0.4 + az * K, C.y + az * K)], 1.0, { profile: TAPER, straight: true, r }) +
      pen([pt(C.x + WELL_R + 0.4, C.y), pt(C.x + WELL_R + 0.4 + az * K, C.y + az * K)], 1.0, { profile: TAPER, straight: true, r }), INK.lacquer, ' opacity="0.8"');
    out += solid(rectD(C.x - WELL_R - 1.2, C.y - 0.8, C.x - WELL_R + 0.4, C.y + 0.8) + rectD(C.x + WELL_R - 0.4, C.y - 0.8, C.x + WELL_R + 1.2, C.y + 0.8));
    out += solid(pen([pt(C.x - WELL_R - 0.6, C.y), pt(C.x + WELL_R + 2.6, C.y)], 0.9, { profile: EVEN, straight: true, r }) + pen([pt(C.x + WELL_R + 2.6, C.y), pt(C.x + WELL_R + 2.6, C.y + 2.2)], 0.6, { profile: EVEN, straight: true, r }));
    out += `<circle cx="${n2(C.x + 0.8)}" cy="${n2(C.y + 0.9)}" r="1.15" fill="${PAPER}" stroke="${INK.lacquer}" stroke-width="0.35"/>`;

    // ── The garden's four trees.
    for (const [tx, ty, cr] of TREES) out += crownTop(tx, ty, cr, sub(r));

    // ── The walker's prints: ink where the sun is on the walk, bare paper where they cross a shadow.
    const fp = footprints(sub(r));
    out += lines(fp.sole, 0.98) + dots(fp.heel, 0.8) + lines(fp.soleDark, 0.92, PAPER) + dots(fp.heelDark, 0.76, PAPER);
    // The last two, side by side, a little deeper: he stood there.
    out += lines(fp.lastSole, 1.12) + dots(fp.lastHeel, 0.92);

    // ── The scaffold at the corner: boards on their poles, the poles' long shadows on the ground.
    let boards = '';
    let grain = '';
    let poles = '';
    let poleShadows = '';
    for (const [x0, y0, x1, y1] of SCAFFOLD) {
      const horiz = x1 - x0 > y1 - y0;
      const len = horiz ? x1 - x0 : y1 - y0;
      const n = Math.round(len / 9);
      for (let k = 0; k < n; k++) {
        const s0 = (horiz ? x0 : y0) + (len * k) / n + 0.2;
        const s1 = (horiz ? x0 : y0) + (len * (k + 1)) / n - 0.2;
        const bx0 = horiz ? s0 : x0;
        const bx1 = horiz ? s1 : x1;
        const by0 = horiz ? y0 : s0;
        const by1 = horiz ? y1 : s1;
        boards += rectD(bx0, by0, bx1, by1);
        grain += horiz ? `M${n2(bx0 + 0.8)} ${n2((by0 + by1) / 2 + jit(r) * 0.6)}H${n2(bx1 - 0.8)}` : `M${n2((bx0 + bx1) / 2 + jit(r) * 0.6)} ${n2(by0 + 0.8)}V${n2(by1 - 0.8)}`;
      }
      for (let k = 0; k <= n; k++) {
        const s = (horiz ? x0 : y0) + (len * k) / n;
        const px = horiz ? s : x1 + 0.9;
        const py = horiz ? y1 + 0.9 : s;
        poles += `M${n2(px)} ${n2(py)}h0.01`;
        poleShadows += `M${n2(px)} ${n2(py)}l${n2(15 * K)} ${n2(15 * K)}`;
      }
      poleShadows += horiz ? `M${n2(x0 + 14.5 * K)} ${n2(y1 + 0.9 + 14.5 * K)}H${n2(x1 + 14.5 * K)}` : `M${n2(x1 + 0.9 + 14.5 * K)} ${n2(y0 + 14.5 * K)}V${n2(y1 + 14.5 * K)}`;
    }
    out += lines(poleShadows, 0.5, INK.lacquer, ' opacity="0.75"');
    out += `<path d="${boards}" fill="${PAPER}" stroke="${INK.lacquer}" stroke-width="0.4"/>`;
    out += lines(grain, 0.22);
    out += dots(poles, 1.5);

    // ── The six stones that would not do, in a row by size, each crossed through.
    let chalk = '';
    let rFill = '';
    const rEdge = edges();
    for (const [sx, sy, sh] of REJECTS) {
      rFill += rectD(sx - sh, sy - sh, sx + sh, sy + sh);
      boxEdges(rEdge, sx - sh, sy - sh, sx + sh, sy + sh);
      chalk += `M${n2(sx - sh * 0.62)} ${n2(sy - sh * 0.6)}L${n2(sx + sh * 0.6 + jit(r) * 0.3)} ${n2(sy + sh * 0.62)}M${n2(sx + sh * 0.6)} ${n2(sy - sh * 0.62)}L${n2(sx - sh * 0.62 + jit(r) * 0.3)} ${n2(sy + sh * 0.6)}`;
    }
    const onReject = (x: number, y: number) => REJECTS.some(([sx, sy, sh]) => Math.abs(x - sx) < sh - 0.4 && Math.abs(y - sy) < sh - 0.4);
    out += `<path d="${rFill}" fill="${PAPER}"/>`;
    out += toneLines([155, 26, 21, 105], 28, 0.9, (x, y) => (onReject(x, y) ? 0.12 : 0), { r: sub(r), wave: 0.1 });
    out += crisp(rEdge, 0.45, 0.95) + lines(chalk, 0.45);

    // ── The lodge: its roof from above, the slope toward the light pale, the other dark; a chimney.
    const L = LODGE;
    out += toneLines([L.x0, L.y0, L.x1 - L.x0, L.ridge - L.y0], 90, 0.95, () => 0.2, { r: sub(r), wave: 0.08 });
    out += toneLines([L.x0, L.ridge, L.x1 - L.x0, L.y1 - L.ridge], 90, 0.8, () => 0.72, { r: sub(r), wave: 0.08 });
    let courses = '';
    for (let y = L.y0 + 2; y < L.ridge - 0.5; y += 2.1) courses += `M${n2(L.x0 + 0.3)} ${n2(y)}H${n2(L.x1 - 0.3)}`;
    out += lines(courses, 0.25);
    const lEdge = edges();
    boxEdges(lEdge, L.x0, L.y0, L.x1, L.y1);
    out += crisp(lEdge, 0.5, 1.3) + solid(pen([pt(L.x0, L.ridge), pt(L.x1, L.ridge)], 1.1, { profile: EVEN, straight: true, r }));
    out += `<path d="${rectD(L.x1 - 7, L.y0 + 3.5, L.x1 - 3.5, L.y0 + 7)}" fill="${PAPER}" stroke="${INK.lacquer}" stroke-width="0.6"/>`;
    out += solid(rectD(L.x1 - 6, L.y0 + 4.5, L.x1 - 4.5, L.y0 + 6));

    // ── The crane: its cross of sleepers, the windlass, the mast; the boom out to the stone, the
    // stone on its rope; their shadows long on the ground.
    const tipShadow = pt(S.x + TIP_Z * K, S.y + TIP_Z * K);
    const topShadow = pt(MAST.x + (MAST_H - 1) * K, MAST.y + (MAST_H - 1) * K);
    let craneShadow = pen([pt(MAST.x, MAST.y), pt(MAST.x + MAST_H * K, MAST.y + MAST_H * K)], 1.3, { profile: (t) => 1 - t * 0.3, min: 0.5, straight: true, r });
    craneShadow += pen([tipShadow, topShadow], 1.0, { profile: EVEN, straight: true, min: 0.6, r });
    out += solid(craneShadow, INK.lacquer, ' opacity="0.75"');
    // The rope's shadow, from the stone's up to the boom's.
    out += lines(`M${n2(S.x + S.z1 * K)} ${n2(S.y + S.z1 * K)}L${n2(tipShadow.x)} ${n2(tipShadow.y)}`, 0.4, INK.lacquer, ' opacity="0.75"');
    let sleepers = '';
    let sleeperGrain = '';
    for (const horiz of [true, false]) {
      const x0 = horiz ? MAST.x - 9 : MAST.x - 0.85;
      const x1 = horiz ? MAST.x + 9 : MAST.x + 0.85;
      const y0 = horiz ? MAST.y - 0.85 : MAST.y - 9;
      const y1 = horiz ? MAST.y + 0.85 : MAST.y + 9;
      sleepers += rectD(x0, y0, x1, y1);
      sleeperGrain += horiz ? `M${n2(x0 + 0.6)} ${n2(MAST.y + 0.1)}H${n2(x1 - 0.6)}` : `M${n2(MAST.x + 0.1)} ${n2(y0 + 0.6)}V${n2(y1 - 0.6)}`;
    }
    out += `<path d="${sleepers}" fill="${PAPER}" stroke="${INK.lacquer}" stroke-width="0.55"/>`;
    out += lines(sleeperGrain, 0.25);
    // Windlass, beside the mast, its drum across and its two cranks.
    const wx = MAST.x - 4.6;
    const wy = MAST.y - 4.4;
    out += `<path d="${rectD(wx - 1.3, wy - 3.2, wx + 1.3, wy + 3.2)}" fill="${PAPER}" stroke="${INK.lacquer}" stroke-width="0.55"/>`;
    out += lines(`M${n2(wx - 1.3)} ${n2(wy - 1.6)}H${n2(wx + 1.3)}M${n2(wx - 1.3)} ${n2(wy)}H${n2(wx + 1.3)}M${n2(wx - 1.3)} ${n2(wy + 1.6)}H${n2(wx + 1.3)}`, 0.25);
    out += solid(pen([pt(wx, wy - 3.2), pt(wx, wy - 4.8), pt(wx - 1.8, wy - 4.8)], 0.6, { profile: EVEN, straight: true, r }) + pen([pt(wx, wy + 3.2), pt(wx, wy + 4.8), pt(wx + 1.8, wy + 4.8)], 0.6, { profile: EVEN, straight: true, r }));

    // The stone itself: dressed, its edges hard. It is wider than the footing it was cut for.
    const sx0 = S.x - S.h;
    const sy0 = S.y - S.h;
    out += toneLines([sx0 + 1.3, sy0 + 1.3, S.h * 2 - 2.6, S.h * 2 - 2.6], 32, 0.8, () => 0.2, { r: sub(r), wave: 0.08 });
    out += lines(rectD(sx0 + 1.2, sy0 + 1.2, S.x + S.h - 1.2, S.y + S.h - 1.2), 0.28);
    const sEdge = edges();
    boxEdges(sEdge, sx0, sy0, S.x + S.h, S.y + S.h);
    out += crisp(sEdge, 0.6, 1.4);

    // The boom, and the block at its tip over the stone.
    const top = pt(MAST.x, MAST.y);
    const bx = S.x - top.x;
    const by = S.y - top.y;
    const bl = Math.hypot(bx, by);
    const nx = -by / bl;
    const ny = bx / bl;
    const boom = [pt(top.x + nx * 1.1, top.y + ny * 1.1), pt(S.x + nx * 0.6, S.y + ny * 0.6), pt(S.x - nx * 0.6, S.y - ny * 0.6), pt(top.x - nx * 1.1, top.y - ny * 1.1)];
    const inBoom = inPoly(boom);
    out += `<path d="${poly(boom, true)}" fill="${PAPER}"/>`;
    out += toneLines([Math.min(top.x, S.x) - 2, Math.min(top.y, S.y) - 2, Math.abs(bx) + 4, Math.abs(by) + 4], (Math.atan2(by, bx) * 180) / Math.PI, 0.55, (x, y) => (inBoom(x, y) ? 0.3 + 0.5 * smooth(-0.3, 1, (x - top.x) * nx + (y - top.y) * ny) : 0), { r: sub(r) });
    out += solid(pen([...boom, boom[0]], 0.5, { profile: EVEN, straight: true, min: 0.75, r }));
    let lash = '';
    for (const t of [0.2, 0.45, 0.7]) lash += `M${n2(top.x + bx * t + nx * 1.1)} ${n2(top.y + by * t + ny * 1.1)}L${n2(top.x + bx * t - nx * 1.1)} ${n2(top.y + by * t - ny * 1.1)}`;
    out += lines(lash, 0.35);
    out += solid(`M${n2(S.x - 1.1)} ${n2(S.y)}a1.1 1.1 0 1 0 2.2 0a1.1 1.1 0 1 0 -2.2 0Z`);
    out += solid(rectD(top.x - 1.3, top.y - 1.3, top.x + 1.3, top.y + 1.3));
    // Guys from the masthead to their pegs.
    const pegs = [pt(184.6, 150), pt(184.4, 191.5), pt(163, 187.5)];
    out += lines(pegs.map((g) => `M${n2(top.x)} ${n2(top.y)}L${g.x} ${g.y}`).join(''), 0.25) + dots(pegs.map((g) => `M${g.x} ${g.y}h.01`).join(''), 0.95);

    // ── The mason, from straight above: hat, shoulders, his arms out to the stone's corner, a hand on
    // each face of it.
    const M = MASON;
    const corner = pt(sx0, S.y + S.h);
    const hands = [pt(corner.x - 0.6, corner.y - 1.5), pt(corner.x + 1.5, corner.y + 0.6)];
    const fx = Math.SQRT1_2;
    const fy = -Math.SQRT1_2;
    const shL = pt(M.x - fy * 1.9 - fx * 0.2, M.y + fx * 1.9 - fy * 0.2);
    const shR = pt(M.x + fy * 1.9 - fx * 0.2, M.y - fx * 1.9 - fy * 0.2);
    const rot = `transform="rotate(-45 ${n2(M.x)} ${n2(M.y)})"`;
    let arms = pen([shR, pt((shR.x + hands[0].x) / 2 - 0.6, (shR.y + hands[0].y) / 2 - 0.5), hands[0]], 1.35, { profile: (t) => 1 - t * 0.25, min: 0.7, r });
    arms += pen([shL, pt((shL.x + hands[1].x) / 2 + 0.5, (shL.y + hands[1].y) / 2 + 0.6), hands[1]], 1.35, { profile: (t) => 1 - t * 0.25, min: 0.7, r });
    out += `<g fill="${INK.lacquer}" stroke="${PAPER}" stroke-width="0.35" paint-order="stroke"><ellipse cx="${n2(M.x - 0.5)}" cy="${n2(M.y)}" rx="2.4" ry="2.9" ${rot}/><path d="${arms}"/><ellipse cx="${n2(M.x)}" cy="${n2(M.y)}" rx="1.75" ry="3.55" ${rot}/></g>`;
    for (const hnd of hands) out += `<ellipse cx="${n2(hnd.x)}" cy="${n2(hnd.y)}" rx="0.9" ry="0.68" ${rot.replace(`${n2(M.x)} ${n2(M.y)}`, `${n2(hnd.x)} ${n2(hnd.y)}`)} fill="${PAPER}" stroke="${INK.lacquer}" stroke-width="0.26"/>`;
    // His hat: a dark brim, a dark crown on it, the light catching the crown's edge toward it.
    const hx = M.x - 0.15;
    const hy = M.y + 0.15;
    out += `<circle cx="${n2(hx)}" cy="${n2(hy)}" r="2.1" fill="${INK.lacquer}" stroke="${PAPER}" stroke-width="0.32"/>`;
    out += lines(curve(circlePts(hx, hy, 1.3, 165, 305, 7)), 0.34, PAPER);

    // ── The meadow: rough grass here and there, none on the trodden yard; a cart's ruts in.
    const tufts = new Steps();
    const tr = sub(r);
    for (let i = 0; i < 44; i++) {
      const x = IMG.x + 2 + tr() * (IMG.w - 4);
      const y = IMG.y + 2 + tr() * (IMG.h - 4);
      if (cheb(x, y) < R1 + T1 / 2 + 2 || raised(x, y) || yard(x, y) > 0.25 || inShadow(x, y)) continue;
      tuftTop(tufts, x, y, 1.3 + tr() * 0.9, tr);
    }
    out += lines(tufts.d, 0.3);
    const rutA = [pt(110, IMG_B + 2), pt(115, 207), pt(123, 194), pt(133, 184), pt(141, 180)];
    const rutB = rutA.map((p) => pt(p.x + 2.1, p.y + 2.1));
    out += lines(curve(rutA) + curve(rutB), 0.45);
    out += lines(curve(rutA.map((p) => pt(p.x + 0.5, p.y + 0.5))) + curve(rutB.map((p) => pt(p.x + 0.5, p.y + 0.5))), 0.22);
    let pBody = '';
    let pDark = '';
    for (const [px, py, ps] of [[131, 168, 1.5], [160, 153, 1.1], [103, 199, 1.2], [137, 171, 0.8]] as const) {
      const p = pebble(px, py, ps, r);
      pBody += p.body;
      pDark += p.dark;
    }
    out += `<path d="${pBody}" fill="${PAPER}" stroke="${INK.lacquer}" stroke-width="0.35"/>` + lines(pDark, 0.7);
    out += dots(stipple(150, 176, 14, 8, 26, sub(r), 1.2) + stipple(100, 190, 9, 6, 22, sub(r), 1.2), 0.35, INK.lacquer, ' opacity="0.75"');

    // ── A scale, as an architect leaves one under a plan.
    let scale = '';
    const scx = 24;
    const scy = 211;
    for (let i = 0; i < 5; i++) if (i % 2 === 0) scale += rectD(scx + i * 8, scy, scx + (i + 1) * 8, scy + 1.6);
    out += solid(scale);
    out += lines(rectD(scx, scy, scx + 40, scy + 1.6) + `M${scx} ${scy - 1.2}V${scy + 2.8}M${scx + 40} ${scy - 1.2}V${scy + 2.8}`, 0.4);
    return out;
  },
};
