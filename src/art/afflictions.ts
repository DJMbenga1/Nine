import type { OrdinaryColor, SealKind } from '../game/types';
import { TAPER, blob, curve, n2, pen, poly } from './ink';
import { INK } from './palette';
import { hash, rand, type Pt, type Rand } from './rough';

/**
 * The Afflictions, as the unaccountable leaves them on a board: not signs printed over the diagram but
 * things done to it. Wax poured into a point, a cobweb spun across one, a cord tied round it and
 * nailed down, a felt collar that swallows resonance, an iris that shuts on a clock, a pane of glass,
 * a padlock, a little dial, two iron staples across a groove. Each is a small object with its own
 * material, drawn in the face's 100-unit space around a point at (x, y).
 *
 * Whatever the unaccountable brings of its own (thread, cord, felt, iron, lead) is ash, the tenth
 * ink, so a glance finds every Affliction on a crowded board. Wax and glass keep the colors of the
 * mills they ask for, in the same shapes as ever: red round, blue a chamfered square, green a hexagon.
 *
 * A stone stands under this layer, about 4.3 units across its middle, so everything that must stay
 * in view around a stone (the cord, the felt, the glass, the web) lies mostly outside that, and what
 * closes a point (wax, ink, the shut iris) covers the socket, which is 2.8 units across.
 */

const D = Math.PI / 180;
const P = (x: number, y: number): Pt => ({ x, y });
const at = (x: number, y: number, radius: number, deg: number): Pt => P(x + Math.cos(deg * D) * radius, y + Math.sin(deg * D) * radius);
const jit = (r: Rand, amount: number) => (r() - 0.5) * 2 * amount;

/** A filled shape in one ink. */
const F = (d: string, fill: string, more = '') => (d ? `<path d="${d}" style="fill:${fill};stroke:none"${more}/>` : '');
/** A stroke in one ink and width. */
const S = (d: string, stroke: string, width: number, more = '') => (d ? `<path d="${d}" style="fill:none;stroke:${stroke};stroke-width:${width}"${more}/>` : '');
/** A filled shape with an edge. */
const FS = (d: string, fill: string, stroke: string, width: number, more = '') =>
  (d ? `<path d="${d}" style="fill:${fill};stroke:${stroke};stroke-width:${width}"${more}/>` : '');
const op = (opacity: number) => ` opacity="${opacity}"`;

function circle(x: number, y: number, radius: number): string {
  return `M${n2(x - radius)} ${n2(y)}a${n2(radius)} ${n2(radius)} 0 1 0 ${n2(radius * 2)} 0a${n2(radius)} ${n2(radius)} 0 1 0 ${n2(-radius * 2)} 0Z`;
}

/** Points round a centre at a wandering radius: the outline of something poured or spilled. */
function lobes(x: number, y: number, radius: number, count: number, r: Rand, swing: number): Pt[] {
  const turn = r() * 360;
  return Array.from({ length: count }, (_, i) => at(x, y, radius * (1 + jit(r, swing)), turn + (i * 360) / count + jit(r, 8)));
}

/** A color's own shape, as a closed outline: red round, blue a chamfered square, green a hexagon. */
export function shapeOutline(color: OrdinaryColor, x: number, y: number, radius: number): string {
  if (color === 'red') return circle(x, y, radius);
  if (color === 'green') return `${poly(Array.from({ length: 6 }, (_, i) => at(x, y, radius, i * 60)))}Z`;
  const a = radius * 0.86;
  const c = radius * 0.36;
  return `${poly([P(x - a + c, y - a), P(x + a - c, y - a), P(x + a, y - a + c), P(x + a, y + a - c), P(x + a - c, y + a), P(x - a + c, y + a), P(x - a, y + a - c), P(x - a, y - a + c)])}Z`;
}

/** How far a color's shape reaches from its middle in a direction (degrees, clockwise from east). */
function reachOf(color: OrdinaryColor, radius: number, deg: number): number {
  if (color === 'red') return radius;
  const planes: [number, number][] = color === 'green'
    ? [30, 90, 150, 210, 270, 330].map((n) => [n, radius * Math.cos(30 * D)])
    : [...[0, 90, 180, 270].map((n): [number, number] => [n, radius * 0.86]), ...[45, 135, 225, 315].map((n): [number, number] => [n, (radius * 1.36) / Math.SQRT2])];
  return Math.min(...planes.map(([n, h]) => {
    const c = Math.cos((deg - n) * D);
    return c > 0.01 ? h / c : Infinity;
  }));
}

/** Where a shape's corners lie, for the lead cames that run to them. */
function corners(color: OrdinaryColor, seedTurn: number): number[] {
  if (color === 'green') return [0, 60, 120, 180, 240, 300];
  if (color === 'blue') return [45, 135, 225, 315];
  return [0, 72, 144, 216, 288].map((a) => a + seedTurn);
}

const TINT: Record<OrdinaryColor, string> = { red: INK.oxblood, blue: INK.lapis, green: INK.verdigris };

/* ───────────── closing a point ───────────── */

/** A pool of sealing wax: its shadow, the wax, and the glint on its shoulder. */
function waxPool(x: number, y: number, radius: number, r: Rand, color: string, drip = true): { body: string; markup: string } {
  const pts = lobes(x, y, radius, 9, r, 0.08);
  if (drip) {
    // One tongue of wax ran a little before it set.
    const k = Math.floor(r() * pts.length);
    const a = Math.atan2(pts[k].y - y, pts[k].x - x) / D;
    pts[k] = at(x, y, radius * 1.2, a);
  }
  const body = blob(pts);
  const markup = F(body, INK.umber, ` opacity="0.45" transform="translate(0.3 0.45)"`)
    + FS(body, color, INK.lacquer, 0.22)
    + S(curve([at(x, y, radius * 0.78, 196), at(x, y, radius * 0.8, 222), at(x, y, radius * 0.74, 246)]), INK.bone, 0.34, op(0.55));
  return { body, markup };
}

/** Sealed Point: black wax poured over the socket, a cross pressed into it, and a ribbon caught beneath. */
export function sealedMark(x: number, y: number, seed = 1): string {
  const r = rand(hash(`sealed${seed}`));
  // The ribbon goes under the wax, two swallow-tailed ends of the unaccountable's own tape.
  const tail = (deg: number, len: number) => {
    const w = 0.62;
    const a = deg * D;
    const ux = Math.cos(a);
    const uy = Math.sin(a);
    const nx = -uy;
    const ny = ux;
    const p = (along: number, across: number) => P(x + ux * along + nx * across, y + uy * along + ny * across);
    const bend = jit(r, 0.25);
    const shape = poly([p(1.5, -w), p(len - 0.7, -w + bend), p(len, -w + bend - 0.15), p(len - 0.75, bend), p(len, w + bend + 0.15), p(len - 0.7, w + bend), p(1.5, w)]) + 'Z';
    const fold = S(poly([p(len * 0.55, -w + bend * 0.6), p(len * 0.62, w + bend * 0.6)]), INK.lacquer, 0.12, op(0.6));
    return FS(shape, INK.ash, INK.lacquer, 0.16) + fold;
  };
  const ribbon = tail(108 + jit(r, 6), 6.1) + tail(138 + jit(r, 6), 5.3);
  const wax = waxPool(x, y, 3.55, r, INK.lacquer);
  // The impression: a saltire, its grooves dark with a lit lower lip.
  const s = 1.55;
  const cross = `M${n2(x - s)} ${n2(y - s)}L${n2(x + s)} ${n2(y + s)}M${n2(x + s)} ${n2(y - s)}L${n2(x - s)} ${n2(y + s)}`;
  const press = S(curve([at(x, y, 2.35, 15), at(x, y, 2.4, 60), at(x, y, 2.35, 105)]), INK.bone, 0.2, op(0.35));
  const cut = S(cross, INK.ash, 0.62) + S(cross, INK.bone, 0.16, ` opacity="0.55" transform="translate(0.2 0.24)"`);
  return `<g class="aff sealed">${ribbon}${wax.markup}${press}${cut}</g>`;
}

/** Vanished: the point inked out of the diagram, with the spatter of the pen that did it. */
export function vanishedMark(x: number, y: number, seed = 1): string {
  const r = rand(hash(`vanished${seed}`));
  const pts = lobes(x, y, 3.45, 11, r, 0.16);
  const body = blob(pts);
  // The ink bled a little into the board before it dried: an ash halo just outside.
  const halo = blob(pts.map((p) => P(x + (p.x - x) * 1.16, y + (p.y - y) * 1.16)));
  const drops = Array.from({ length: 5 }, () => {
    const p = at(x, y, 4.6 + r() * 2.1, r() * 360);
    return circle(p.x, p.y, 0.22 + r() * 0.36);
  }).join('');
  const run = (() => {
    const a = 70 + jit(r, 25);
    const p0 = at(x, y, 3.0, a - 7);
    const p1 = at(x, y, 3.0, a + 7);
    const tip = at(x, y, 5.0, a);
    const bead = at(x, y, 5.15, a);
    return `M${n2(p0.x)} ${n2(p0.y)}Q${n2(tip.x)} ${n2(tip.y)} ${n2(p1.x)} ${n2(p1.y)}Z${circle(bead.x, bead.y, 0.42)}`;
  })();
  // Where the point was, a ghost: the socket's ring, just showing through.
  const ghost = S(circle(x, y, 2.2), INK.vellum, 0.22, ` opacity="0.6" stroke-dasharray="0.5 0.55"`);
  return `<g class="aff vanished">${F(halo, INK.ash, op(0.38))}${F(body + run + drops, INK.lacquer)}${ghost}</g>`;
}

/* ───────────── the marks round a point ───────────── */

/** Dormancy: a cobweb spun across the point, old enough to have a tenant. */
export function dormantMark(x: number, y: number, seed = 1): string {
  const r = rand(hash(`web${seed}`));
  const spokes = 8;
  const turn = r() * 45;
  const angles = Array.from({ length: spokes }, (_, i) => turn + (i * 360) / spokes + jit(r, 9));
  const reach = angles.map(() => 6.1 + r() * 1.1);
  const radial = angles.map((a, i) => poly([at(x, y, 2.6, a), at(x, y, reach[i], a + jit(r, 2))])).join('');
  // Three rounds of the spiral, each thread sagging toward the middle between its spokes. Some have broken.
  let rounds = '';
  [3.7, 4.85, 5.9].forEach((radius, ring) => {
    for (let i = 0; i < spokes; i++) {
      if (r() < 0.14 + ring * 0.05) continue;
      const a0 = angles[i];
      const a1 = angles[(i + 1) % spokes] + (i === spokes - 1 ? 360 : 0);
      const p0 = at(x, y, radius + jit(r, 0.15), a0);
      const p1 = at(x, y, radius + jit(r, 0.15), a1);
      const sag = at(x, y, radius * 0.86, (a0 + a1) / 2);
      rounds += `M${n2(p0.x)} ${n2(p0.y)}Q${n2(sag.x)} ${n2(sag.y)} ${n2(p1.x)} ${n2(p1.y)}`;
    }
  });
  // One long strand blown loose, and the spider at the end of its drop line.
  const loose = angles[2];
  const from = at(x, y, reach[2], loose);
  const strand = curve([from, P(from.x + 1.2, from.y + 0.9), P(from.x + 1.7, from.y + 2.1)]);
  const hang = at(x, y, reach[5] - 0.3, angles[5]);
  const sy = hang.y + 1.9;
  const legs = [-1, 1].flatMap((side) => [-0.55, -0.2, 0.15, 0.5].map((dy, k) => {
    const hip = P(hang.x + side * 0.2, sy + dy * 0.5);
    const knee = P(hang.x + side * 0.72, sy + dy * 0.9 - 0.22);
    const foot = P(hang.x + side * 0.98, sy + dy * 1.5 + (k > 1 ? 0.35 : -0.1));
    return poly([hip, knee, foot]);
  })).join('');
  const spider = S(`M${n2(hang.x)} ${n2(hang.y)}L${n2(hang.x)} ${n2(sy - 0.5)}`, INK.ash, 0.1)
    + S(legs, INK.lacquer, 0.12)
    + F(`${circle(hang.x, sy + 0.25, 0.46)}${circle(hang.x, sy - 0.38, 0.27)}`, INK.lacquer);
  return `<g class="aff dormant">${S(radial, INK.ash, 0.15)}${S(rounds, INK.ash, 0.13, op(0.9))}${S(strand, INK.ash, 0.11, op(0.8))}${spider}</g>`;
}

/** Binding: a cord wound twice round the point, knotted, and the knot nailed into the board. */
export function bindingMark(x: number, y: number, seed = 1): string {
  const r = rand(hash(`cord${seed}`));
  const knotAt = 38 + jit(r, 10);
  const cord = (radius: number, squash: number, lift: number) => {
    const pts: Pt[] = [];
    for (let i = 0; i <= 48; i++) {
      const a = knotAt + 14 + (i / 48) * 332;
      pts.push(P(x + Math.cos(a * D) * radius, y + Math.sin(a * D) * radius * squash + lift));
    }
    return pts;
  };
  const loops = [cord(4.55, 0.97, 0.05), cord(5.05, 1.02, -0.1)];
  // Each turn of cord: a band of ash, its edge in lacquer, and the twist laid across it.
  const band = (pts: Pt[]) => {
    const twist = pts.filter((_, i) => i % 2 === 1).map((p, i, all) => {
      const q = all[Math.min(all.length - 1, i + 1)];
      const dx = q.x - p.x;
      const dy = q.y - p.y;
      const len = Math.hypot(dx, dy) || 1;
      const ux = dx / len;
      const uy = dy / len;
      return `M${n2(p.x - uy * 0.3 - ux * 0.18)} ${n2(p.y + ux * 0.3 - uy * 0.18)}L${n2(p.x + uy * 0.3 + ux * 0.18)} ${n2(p.y - ux * 0.3 + uy * 0.18)}`;
    }).join('');
    return S(curve(pts), INK.lacquer, 0.92) + S(curve(pts), INK.ash, 0.6) + S(twist, INK.lacquer, 0.11, op(0.75));
  };
  const knot = at(x, y, 5.0, knotAt);
  const nail = at(x, y, 7.0, knotAt + 4);
  // Two tails: one to the nail, one left frayed.
  const toNail = curve([knot, at(x, y, 6.1, knotAt - 6), nail]);
  const frayFrom = at(x, y, 6.6, knotAt + 30);
  const loose = curve([knot, at(x, y, 6.0, knotAt + 22), frayFrom]);
  const fray = [-28, 0, 26].map((d) => {
    const p = at(frayFrom.x, frayFrom.y, 0.75, knotAt + 55 + d);
    return `M${n2(frayFrom.x)} ${n2(frayFrom.y)}L${n2(p.x)} ${n2(p.y)}`;
  }).join('');
  const knotShape = blob(lobes(knot.x, knot.y, 0.78, 7, r, 0.2));
  return `<g class="aff binding">${band(loops[0])}${band(loops[1])}`
    + S(toNail + loose, INK.lacquer, 0.82) + S(toNail + loose, INK.ash, 0.52) + S(fray, INK.ash, 0.14)
    + FS(knotShape, INK.ash, INK.lacquer, 0.2) + S(curve([at(knot.x, knot.y, 0.4, 200), at(knot.x, knot.y, 0.42, 250)]), INK.bone, 0.14, op(0.6))
    + FS(circle(nail.x, nail.y, 0.62), INK.lacquer, INK.lacquer, 0.1) + F(circle(nail.x - 0.18, nail.y - 0.2, 0.2), INK.bone, op(0.7))
    + '</g>';
}

/** Insulation: a collar of felt round the point, sewn shut, that deadens what would pass through it. */
export function insulatedMark(x: number, y: number, seed = 1): string {
  const r = rand(hash(`felt${seed}`));
  const inner = 4.15;
  const outer = 5.75;
  const ringPts = (radius: number, swing: number) => Array.from({ length: 30 }, (_, i) => at(x, y, radius + jit(r, swing), (i * 360) / 30));
  const outerPts = ringPts(outer, 0.12);
  const innerPts = ringPts(inner, 0.08);
  const felt = `${blob(outerPts)}${blob([...innerPts].reverse())}`;
  // Fibres stand out of both edges, a nap brushed one way.
  let nap = '';
  for (let i = 0; i < 64; i++) {
    const a = (i * 360) / 64 + jit(r, 2);
    const o = at(x, y, outer - 0.15, a);
    const o2 = at(x, y, outer + 0.32 + r() * 0.38, a + 4 + jit(r, 3));
    nap += `M${n2(o.x)} ${n2(o.y)}L${n2(o2.x)} ${n2(o2.y)}`;
    if (i % 2 === 0) {
      const n = at(x, y, inner + 0.1, a);
      const n3 = at(x, y, inner - 0.22 - r() * 0.25, a + 5);
      nap += `M${n2(n.x)} ${n2(n.y)}L${n2(n3.x)} ${n2(n3.y)}`;
    }
  }
  // The pile: short dark flecks, thicker on the side away from the candle.
  let pile = '';
  for (let i = 0; i < 46; i++) {
    const a = r() * 360;
    const radius = inner + 0.3 + r() * (outer - inner - 0.6);
    const shade = Math.cos((a - 45) * D);
    if (r() > 0.45 + shade * 0.4) continue;
    const p = at(x, y, radius, a);
    pile += `M${n2(p.x)} ${n2(p.y)}l${n2(jit(r, 0.2))} ${n2(0.18 + r() * 0.12)}`;
  }
  const seam = curve(Array.from({ length: 25 }, (_, i) => at(x, y, (inner + outer) / 2 + jit(r, 0.06), 210 + i * 12.5)));
  return `<g class="aff insulated">${F(felt, INK.umber, ` opacity="0.35" transform="translate(0.25 0.4)" fill-rule="evenodd"`)}`
    + `<path d="${felt}" style="fill:${INK.ash};stroke:none" fill-rule="evenodd"/>`
    + S(nap, INK.ash, 0.13) + S(pile, INK.lacquer, 0.13, op(0.5))
    + S(seam, INK.bone, 0.2, ` stroke-dasharray="0.42 0.5" opacity="0.85"`)
    + S(curve(Array.from({ length: 10 }, (_, i) => at(x, y, outer - 0.25, 196 + i * 7))), INK.bone, 0.16, op(0.4))
    + '</g>';
}

/**
 * Fracture: a fault in the board running from the point. Before a stone has scored here it is a
 * hairline; after, it has opened, dark, with a lit lip along one edge; once the
 * point is empty again, wax has been run into the socket and the crack goes on through it.
 */
export function fractureMark(x: number, y: number, state: { cracked?: boolean; closed?: boolean; occupied?: boolean }, seed = 1): string {
  const r = rand(hash(`fault${seed}`));
  const start = state.occupied ? 4.4 : 2.5;
  const main = 205 + jit(r, 15);
  const branch = 28 + jit(r, 15);
  /** A crack: short straight runs, each turning a little, as a fault in wood or slate goes. */
  const run = (a: number, from: number, length: number, steps: number) => {
    const pts: Pt[] = [];
    let dir = a;
    let p = at(x, y, from, a);
    pts.push(p);
    for (let i = 0; i < steps; i++) {
      dir += jit(r, 20);
      p = at(p.x, p.y, (length / steps) * (0.75 + r() * 0.5), dir);
      pts.push(p);
    }
    return pts;
  };
  const arms = [run(main, start, 5.4, 7), run(branch, start, 4.2, 6)];
  const fork = (pts: Pt[], k: number, turn: number, length: number) => {
    const base = pts[k];
    const dir = Math.atan2(pts[k + 1].y - base.y, pts[k + 1].x - base.x) / D + turn;
    const out: Pt[] = [base];
    let p = base;
    for (let i = 0; i < 3; i++) {
      p = at(p.x, p.y, length / 3, dir + jit(r, 18));
      out.push(p);
    }
    return out;
  };
  const spurs = [fork(arms[0], 2, 38, 2.2), fork(arms[0], 4, -34, 1.4), fork(arms[1], 3, 40, 1.5)];
  if (!state.cracked && !state.closed) {
    const d = arms.map((pts) => pen(pts, 0.32, { profile: TAPER, straight: true, min: 0.2, r })).join('')
      + spurs.map((pts) => pen(pts, 0.18, { profile: TAPER, straight: true, min: 0.2, r })).join('');
    return `<g class="aff fracture">${F(d, INK.lacquer, `${op(0.8)} class="fault"`)}</g>`;
  }
  // Opened: a heavier taper, and on the side toward the candle the broken edge catches the light.
  const gap = arms.map((pts) => pen(pts, 0.82, { profile: TAPER, straight: true, min: 0.12, r })).join('')
    + spurs.map((pts) => pen(pts, 0.4, { profile: TAPER, straight: true, min: 0.15, r })).join('');
  const lip = arms.map((pts) => poly(pts.slice(0, -2).map((p) => P(p.x + 0.3, p.y + 0.34)))).join('');
  const crack = S(lip, INK.bone, 0.16, op(0.65)) + F(gap, INK.lacquer, ' class="fault"');
  if (state.closed) {
    const wax = waxPool(x, y, 3.0, r, INK.lacquer, false);
    const through = run(main, 0.3, 2.4, 3);
    return `<g class="aff fracture closed">${crack}${wax.markup}${S(poly(through), INK.ash, 0.3)}</g>`;
  }
  return `<g class="aff fracture cracked">${crack}</g>`;
}

/**
 * Instability: an iris shutter set round the point, of the kind a lens is stopped down with. Open,
 * its blades lie back in the ring; shut, they meet over the socket in a whorl; shutting on a stone,
 * they press against it and wait, their edges in red.
 */
export function unstableMark(x: number, y: number, state: { closed?: boolean; pending?: boolean }, seed = 1): string {
  const outer = 5.45;
  const aperture = state.closed ? 0.5 : state.pending ? 3.5 : 4.9;
  const turn = (state.closed ? 40 : state.pending ? 18 : 0) + (seed % 6) * 10;
  const blades = 6;
  const V = Array.from({ length: blades }, (_, i) => at(x, y, aperture, turn + (i * 360) / blades));
  // Each blade's edge runs from a corner of the aperture out to the ring, curving as a real blade does.
  const edgeOf = (i: number): Pt[] => {
    const a = V[i];
    const b = V[(i + 1) % blades];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    const ux = dx / len;
    const uy = dy / len;
    const fx = b.x - x;
    const fy = b.y - y;
    const along = -(fx * ux + fy * uy) + Math.sqrt(Math.max(0, (fx * ux + fy * uy) ** 2 - (fx * fx + fy * fy - outer * outer)));
    const end = P(b.x + ux * along, b.y + uy * along);
    // Bow the edge outward from the centre by a share of its length.
    const mid = P((b.x + end.x) / 2, (b.y + end.y) / 2);
    const ox = mid.x - x;
    const oy = mid.y - y;
    const ol = Math.hypot(ox, oy) || 1;
    const bow = along * 0.16;
    const ctrl = P(mid.x - (uy) * bow + (ox / ol) * 0.05, mid.y + (ux) * bow + (oy / ol) * 0.05);
    return Array.from({ length: 7 }, (_, k) => {
      const t = k / 6;
      return P((1 - t) ** 2 * b.x + 2 * (1 - t) * t * ctrl.x + t * t * end.x, (1 - t) ** 2 * b.y + 2 * (1 - t) * t * ctrl.y + t * t * end.y);
    });
  };
  const edges = Array.from({ length: blades }, (_, i) => edgeOf(i));
  const angleOf = (p: Pt) => Math.atan2(p.y - y, p.x - x) / D;
  let shapes = '';
  let seams = '';
  for (let i = 0; i < blades; i++) {
    const e0 = edges[i];
    const e1 = edges[(i + 1) % blades];
    const a0 = angleOf(e0[e0.length - 1]);
    let a1 = angleOf(e1[e1.length - 1]);
    while (a1 < a0) a1 += 360;
    const arc = Array.from({ length: 6 }, (_, k) => at(x, y, outer, a0 + ((a1 - a0) * (k + 1)) / 6));
    // The blade: out along its edge, round the ring, and back in along the next edge to the aperture.
    const blade = `${poly([...e0, ...arc, ...[...e1].reverse()])}Z`;
    shapes += F(blade, INK.ash) + (i % 2 ? '' : F(blade, INK.lacquer, op(0.16)));
    seams += curve(e0);
  }
  const edge = state.pending ? INK.oxblood : INK.lacquer;
  const cls = state.closed ? ' closed' : state.pending ? ' pending' : '';
  const rim = S(circle(x, y, outer), INK.lacquer, 0.36) + S(curve(Array.from({ length: 9 }, (_, i) => at(x, y, outer - 0.32, 192 + i * 9))), INK.bone, 0.18, op(0.5));
  const lip = state.closed ? '' : S(`${poly(V)}Z`, edge, state.pending ? 0.32 : 0.22, state.pending ? ` stroke-dasharray="0.7 0.45"` : op(0.8));
  const shine = S(seams, INK.bone, 0.1, ` opacity="0.35" transform="translate(-0.12 -0.12)"`);
  return `<g class="aff unstable${cls}"><g class="iris" style="transform-origin:${n2(x)}px ${n2(y)}px">${shapes}${shine}${S(seams, edge, state.pending ? 0.22 : 0.18)}${lip}</g>${rim}</g>`;
}

/** Stained Glass: a leaded pane in the color's shape set round the point; one of its panes is cracked. */
export function stainedMark(color: OrdinaryColor, x: number, y: number, seed = 1): string {
  const r = rand(hash(`pane${color}${seed}`));
  const outer = shapeOutline(color, x, y, 5.75);
  const inner = circle(x, y, 3.55);
  const turn = Math.round(r() * 36);
  const at4 = corners(color, turn);
  // A came runs from the inner circle out to each corner: the chamfer's middle, on the blue square.
  const cames = at4.map((a) => poly([at(x, y, 3.55, a), at(x, y, reachOf(color, 5.75, a), a)])).join('');
  // A sheen across the panes on the side toward the candle.
  const sheen = [200, 222, 244].map((a, i) => {
    const p = at(x, y, 4.55 + (i - 1) * 0.15, a);
    return `M${n2(p.x - 0.55)} ${n2(p.y + 0.55)}L${n2(p.x + 0.4)} ${n2(p.y - 0.4)}`;
  }).join('');
  const k = Math.floor(r() * at4.length);
  const mid = (at4[k] + (at4[(k + 1) % at4.length] + (k === at4.length - 1 ? 360 : 0))) / 2;
  const c0 = at(x, y, 3.75, mid - 6);
  const c1 = at(x, y, 4.6, mid + 3);
  const c2 = at(x, y, 5.25, mid - 2);
  const crack = `M${n2(c0.x)} ${n2(c0.y)}L${n2(c1.x)} ${n2(c1.y)}L${n2(c2.x)} ${n2(c2.y)}`;
  return `<g class="aff stained ${color}">`
    + `<path d="${outer}${inner}" style="fill:${TINT[color]};stroke:none" fill-rule="evenodd" opacity="0.78"/>`
    + S(sheen, INK.bone, 0.24, op(0.5)) + S(crack, INK.bone, 0.1, op(0.85))
    + S(cames, INK.lacquer, 0.42)
    + S(outer + inner, INK.lacquer, 0.5)
    + S(curve(Array.from({ length: 7 }, (_, i) => at(x, y, 3.3, 200 + i * 10))), INK.bone, 0.14, op(0.45))
    + '</g>';
}

/**
 * Color Lock: an iron hoop in the color's shape round the point, and a padlock lying on the board with
 * its shackle through the hoop. Its keyhole is the same shape, enamelled in the color.
 */
export function lockMark(color: OrdinaryColor, x: number, y: number, seed = 1): string {
  const r = rand(hash(`padlock${color}${seed}`));
  const hoopR = 4.85;
  const hoop = shapeOutline(color, x, y, hoopR);
  // Where the shackle catches the hoop, up and to the right; the body lies outward from there.
  const dir = -45 + jit(r, 6);
  const out = dir * D;
  const hook = at(x, y, reachOf(color, hoopR, dir), dir);
  // Drawn with the shackle up and the body below, then laid so the body points away from the point.
  const shackle = 'M-1.02 0.85L-1.02 -0.35C-1.02 -1.95 1.02 -1.95 1.02 -0.35L1.02 0.85';
  const body = 'M-1.72 0.55L1.72 0.55L1.72 2.15C1.72 3.6 -1.72 3.6 -1.72 2.15Z';
  const turn = dir - 90;
  const lock = `<g transform="translate(${n2(hook.x)} ${n2(hook.y)}) rotate(${n2(turn)})">`
    + S(shackle, INK.lacquer, 0.78) + S(shackle, INK.ash, 0.46)
    + F(body, INK.umber, ` opacity="0.45" transform="translate(0.22 0.32)"`)
    + FS(body, INK.brass, INK.lacquer, 0.26)
    + S('M-1.32 1.0L-1.32 2.2', INK.gilt, 0.24, op(0.8))
    + '</g>';
  // The keyhole plate is kept upright, so its shape reads the same at every point.
  const plateAt = P(hook.x + Math.cos(out) * 1.95, hook.y + Math.sin(out) * 1.95);
  const plate = FS(circle(plateAt.x, plateAt.y, 0.98), INK.bone, INK.lacquer, 0.16)
    + FS(shapeOutline(color, plateAt.x, plateAt.y, 0.6), TINT[color], INK.lacquer, 0.1);
  return `<g class="aff locked ${color}">${S(hoop, INK.lacquer, 0.62)}${S(hoop, TINT[color], 0.3)}${lock}${plate}</g>`;
}

const ORDER: readonly OrdinaryColor[] = ['red', 'blue', 'green'];

/**
 * Alternation: a little dial in a brass bezel on the point's rim, a segment of enamel for each color.
 * The hand points to the color asked for now and a tick marks the next; the ring round the point is
 * in the shape and color of the one asked for now.
 */
export function alternationMark(x: number, y: number, steps: number, seed = 1): string {
  const now = ((steps % 3) + 3) % 3;
  const dx = x + 4.45;
  const dy = y + 4.45;
  const radius = 2.15;
  const segments = ORDER.map((color, i) => {
    const a0 = -90 + i * 120 - 60;
    const a1 = a0 + 120;
    const p0 = at(dx, dy, radius, a0);
    const p1 = at(dx, dy, radius, a1);
    const g = at(dx, dy, radius * 0.56, a0 + 60);
    return `<path class="segment ${color}${i === now ? ' now' : ''}" d="M${n2(dx)} ${n2(dy)}L${n2(p0.x)} ${n2(p0.y)}A${radius} ${radius} 0 0 1 ${n2(p1.x)} ${n2(p1.y)}Z" style="fill:${TINT[color]};stroke:${INK.lacquer};stroke-width:0.14" opacity="${i === now ? 1 : 0.42}"/>`
      + F(shapeOutline(color, g.x, g.y, 0.45), INK.bone, op(i === now ? 1 : 0.6));
  }).join('');
  const bezel = S(circle(dx, dy, radius + 0.3), INK.lacquer, 0.85) + S(circle(dx, dy, radius + 0.3), INK.brass, 0.5)
    + S(curve(Array.from({ length: 6 }, (_, i) => at(dx, dy, radius + 0.3, 200 + i * 12))), INK.gilt, 0.18, op(0.8));
  const next = (now + 1) % 3;
  const na = -90 + next * 120;
  const t0 = at(dx, dy, radius + 0.75, na);
  const t1 = at(dx, dy, radius + 1.45, na - 9);
  const t2 = at(dx, dy, radius + 1.45, na + 9);
  const notch = `<path class="notch" d="${poly([t0, t1, t2])}Z" style="fill:${INK.brass};stroke:${INK.lacquer};stroke-width:0.14"/>`;
  // The hand is drawn pointing up and turned a third for each color, so it moves in steps.
  const hand = `M${n2(dx - 0.22)} ${n2(dy + 0.9)}L${n2(dx - 0.16)} ${n2(dy - radius + 0.75)}L${n2(dx)} ${n2(dy - radius - 0.2)}L${n2(dx + 0.16)} ${n2(dy - radius + 0.75)}L${n2(dx + 0.22)} ${n2(dy + 0.9)}Z`;
  const pointer = `<g class="pointer" style="transform-origin:${n2(dx)}px ${n2(dy)}px;transform:rotate(${now * 120}deg)">${FS(hand, INK.lacquer, INK.lacquer, 0.08)}${F(circle(dx, dy + 1.05, 0.38), INK.lacquer)}</g>`;
  const ring = S(shapeOutline(ORDER[now], x, y, 4.7), TINT[ORDER[now]], 0.34, ` stroke-dasharray="1.1 0.55"`);
  return `<g class="aff alternating now-${ORDER[now]}">${ring}<g class="dial">${F(circle(dx + 0.25, dy + 0.35, radius + 0.55), INK.umber, op(0.4))}${bezel}${segments}${notch}${pointer}${FS(circle(dx, dy, 0.32), INK.brass, INK.lacquer, 0.1)}</g></g>`;
}

/**
 * Discord: at a groove's midpoint, a little bone cartouche in which two crescent moons have turned
 * their backs on each other. The groove itself stays whole: stones still slide and resonance passes.
 */
export function discordMark(ax: number, ay: number, bx: number, by: number, seed = 1): string {
  const r = rand(hash(`quarrel${seed}`));
  const mx = (ax + bx) / 2;
  const my = (ay + by) / 2;
  const len = Math.hypot(bx - ax, by - ay) || 1;
  const ux = (bx - ax) / len;
  const uy = (by - ay) / len;
  const nx = -uy;
  const ny = ux;
  const p = (along: number, across: number) => P(mx + ux * along + nx * across, my + uy * along + ny * across);
  const plaque = `${poly([p(-2.75, 0), p(-1.7, -1.75), p(1.7, -1.75), p(2.75, 0), p(1.7, 1.75), p(-1.7, 1.75)])}Z`;
  // A crescent whose back is toward the middle and whose hollow, with a shut eye in it, looks away.
  const moon = (side: number) => {
    const top = p(side * 1.35, -1.2);
    const bottom = p(side * 1.35, 1.2);
    const sweepBack = side > 0 ? 0 : 1;
    const eye = p(side * 1.12, -0.25);
    return {
      shape: `M${n2(top.x)} ${n2(top.y)}A1.35 1.35 0 0 ${sweepBack} ${n2(bottom.x)} ${n2(bottom.y)}A1.75 1.75 0 0 ${1 - sweepBack} ${n2(top.x)} ${n2(top.y)}Z`,
      eye: `M${n2(eye.x - ux * 0.22)} ${n2(eye.y - uy * 0.22)}L${n2(eye.x + ux * 0.22)} ${n2(eye.y + uy * 0.22)}`,
    };
  };
  const left = moon(-1);
  const right = moon(1);
  void r;
  return `<g class="aff discord">${F(plaque, INK.umber, ` opacity="0.4" transform="translate(0.22 0.32)"`)}${FS(plaque, INK.bone, INK.ash, 0.38)}`
    + S(`${poly([p(-2.25, 0), p(-1.45, -1.3), p(1.45, -1.3), p(2.25, 0), p(1.45, 1.3), p(-1.45, 1.3)])}Z`, INK.ash, 0.1, op(0.6))
    + F(left.shape + right.shape, INK.ash) + S(left.eye + right.eye, INK.bone, 0.12)
    + '</g>';
}

/** Severance: the groove sawn through, and two iron staples driven across the cut so nothing slides over it. */
export function severanceMark(ax: number, ay: number, bx: number, by: number, seed = 1): string {
  const r = rand(hash(`staple${seed}`));
  const mx = (ax + bx) / 2;
  const my = (ay + by) / 2;
  const len = Math.hypot(bx - ax, by - ay) || 1;
  const ux = (bx - ax) / len;
  const uy = (by - ay) / len;
  const nx = -uy;
  const ny = ux;
  const p = (along: number, across: number) => P(mx + ux * along + nx * across, my + uy * along + ny * across);
  const gap = `M${n2(p(-1.25, 0).x)} ${n2(p(-1.25, 0).y)}L${n2(p(1.25, 0).x)} ${n2(p(1.25, 0).y)}`;
  // The sawn ends of the groove, each a little ragged.
  const ends = [-1, 1].map((side) => poly([p(side * 1.2, -0.62), p(side * (1.32 + jit(r, 0.08)), -0.15), p(side * 1.18, 0.2), p(side * 1.3, 0.62)])).join('');
  const staple = (along: number) => {
    const skew = jit(r, 0.3);
    const a = p(along - skew, -2.35);
    const b = p(along + skew, 2.35);
    const bar = `M${n2(a.x)} ${n2(a.y)}L${n2(b.x)} ${n2(b.y)}`;
    return {
      bar,
      heads: `${circle(a.x, a.y, 0.42)}${circle(b.x, b.y, 0.42)}`,
      glint: `${circle(a.x - 0.12, a.y - 0.14, 0.13)}${circle(b.x - 0.12, b.y - 0.14, 0.13)}`,
    };
  };
  const s = [staple(-1.55), staple(1.55)];
  const bars = s.map((k) => k.bar).join('');
  return `<g class="aff severance"><path d="${gap}" style="fill:none;stroke:${INK.bone};stroke-width:1.25;stroke-linecap:butt"/>`
    + S(ends, INK.lacquer, 0.2)
    + S(bars, INK.umber, 0.9, ` opacity="0.45" transform="translate(0.2 0.3)"`)
    + S(bars, INK.lacquer, 0.85) + S(bars, INK.ash, 0.5, ' class="staple"')
    + F(s.map((k) => k.heads).join(''), INK.lacquer) + F(s.map((k) => k.glint).join(''), INK.bone, op(0.7))
    + '</g>';
}

/* ───────────── Seals ───────────── */

/** The wax or lead a Seal is struck in: wax in a mill's color for the three colors, lead for the rest. */
const SEAL_WAX: Partial<Record<SealKind, string>> = { crimson: INK.oxblood, azure: INK.lapis, jade: INK.verdigris };

/**
 * A Seal: wax struck with its sign, or for the conditions that ask for no color a lead bulla, round and
 * crisp where wax is poured. Opened, it lies broken in two at the rim of the point.
 */
export function sealMark(kind: SealKind, x: number, y: number, open: boolean, seed: number, glyph: string, pilgrims = 0): string {
  const r = rand(hash(`seal-${kind}${seed}`));
  const wax = SEAL_WAX[kind];
  if (open) {
    const cx = x + 4.15;
    const cy = y + 4.0;
    const rad = 1.7;
    const tilt = jit(r, 20) + 30;
    const crack = Array.from({ length: 5 }, (_, i) => at(cx, cy, -rad * 1.1 + (i * rad * 2.2) / 4, tilt)).map((q, i) => (i % 2 ? at(q.x, q.y, 0.3, tilt + 90) : q));
    const half = (side: number) => {
      const shift = at(0, 0, 0.42 * side, tilt + 90);
      const arc = Array.from({ length: 7 }, (_, i) => at(cx, cy, rad, tilt + (side > 0 ? 0 : 180) + (i * 180) / 6));
      const pts = side > 0 ? [...arc, ...crack] : [...arc, ...[...crack].reverse()];
      return `<g transform="translate(${n2(shift.x)} ${n2(shift.y)})">${FS(`${poly(pts)}Z`, wax ?? INK.ash, INK.lacquer, 0.16)}</g>`;
    };
    const sign = kind === 'pilgrim' || kind === 'sacrificial'
      ? F(glyph, INK.lacquer, ' fill-rule="evenodd"') : S(glyph, INK.bone, 0.9, op(0.85));
    return `<g class="aff seal ${kind} open">${half(1)}${half(-1)}<g transform="translate(${n2(cx)} ${n2(cy)}) scale(0.3)">${sign}</g></g>`;
  }
  if (kind === 'pilgrim' || kind === 'sacrificial') return impressedSeal(kind, x, y, glyph, pilgrims);
  let body: string;
  let markup: string;
  if (wax) {
    const pool = waxPool(x, y, 3.65, r, wax);
    body = pool.body;
    markup = pool.markup;
  } else {
    // Lead is struck, not poured: a near circle, a little flattened where the die bit.
    body = blob(Array.from({ length: 10 }, (_, i) => at(x, y, 3.45 * (1 + jit(r, 0.025)) * (i % 5 === 2 ? 0.97 : 1), i * 36)));
    markup = F(body, INK.umber, ` opacity="0.45" transform="translate(0.3 0.45)"`) + FS(body, INK.ash, INK.lacquer, 0.24)
      + S(curve(Array.from({ length: 7 }, (_, i) => at(x, y, 2.95, 195 + i * 10))), INK.bone, 0.24, op(0.55));
  }
  void body;
  // The die's own rim, pressed in, and the sign standing up from the field: its shadow, then its face.
  const rim = S(circle(x, y, 2.75), INK.lacquer, 0.16, op(0.55)) + S(curve(Array.from({ length: 8 }, (_, i) => at(x, y, 2.75, 10 + i * 12))), INK.bone, 0.16, op(0.4));
  const sign = `<g transform="translate(${n2(x + 0.18)} ${n2(y + 0.22)}) scale(0.56)">${S(glyph, INK.lacquer, 0.95, op(0.7))}</g>`
    + `<g transform="translate(${n2(x)} ${n2(y)}) scale(0.56)">${S(glyph, INK.bone, 0.85)}</g>`;
  return `<g class="aff seal ${kind}">${markup}${rim}${sign}</g>`;
}

/* ───────────── fittings on the higher Degrees ───────────── */

// Work in local board units. A lit socket should still show through the drawing,
// and a stone in it needs the middle four units of radius for its own engraving.
function fitting(name: string, x: number, y: number, art: string, turn = 0, scale = 1): string {
  const transform = `translate(${n2(x)} ${n2(y)})` + (turn ? ` rotate(${n2(turn)})` : '') + (scale === 1 ? '' : ` scale(${n2(scale)})`);
  return `<g class="aff ${name}" data-fitting="" transform="${transform}" stroke-linejoin="round" stroke-linecap="round">${art}</g>`;
}

const shadow = (d: string) => F(d, INK.umber, ' opacity="0.42" transform="translate(0.18 0.28)"');
const lead = (d: string, width = 0.24) => FS(d, INK.ash, INK.lacquer, width);
const pin = (x: number, y: number) => F(circle(x, y, 0.36), INK.lacquer) + F(circle(x - 0.08, y - 0.1, 0.13), INK.bone);

/** A deeper strike in lead leaves the design in relief. The pilgrim has three
 * counters on a cord, the brazier a pair of singed streamers. */
function impressedSeal(kind: 'pilgrim' | 'sacrificial', x: number, y: number, glyph: string, pilgrims: number): string {
  const disc = circle(0, 0, 3.92);
  const edge = S(circle(0, 0, 3.45), INK.lacquer, .25, ' stroke-dasharray=".13 .56"')
    + S('M-3.56-.82A3.65 3.65 0 0 1 -.62-3.61', INK.bone, .2);
  let ties = '';
  if (kind === 'pilgrim') {
    const cord = 'M-3.85 .13C-6.33 6.81 6.07 6.81 3.85 .13';
    ties = S(cord, INK.lacquer, .52) + S(cord, INK.bone, .17, ' stroke-dasharray=".35 .2"');
    for (let i = 0; i < 3; i++) {
      const cx = (i - 1) * 2.42;
      const cy = i === 1 ? 5.11 : 4.54;
      ties += FS(circle(cx, cy, .89), INK.bone, INK.lacquer, .27);
      if (i < pilgrims) ties += F(circle(cx, cy, .61), INK.lacquer);
    }
  } else {
    const tape = 'M.94 2.7L2.11 5.95L2.5 5.27L2.83 5.49L2.92 4.91L4.52 5.24L3.11 1.44Z';
    const tail = lead(tape) + S('M2.05 3.07L2.47 4.43M2.51 2.93L3.17 4.55M2.91 2.57L3.25 3.35', INK.lacquer, .16);
    ties = tail + `<g transform="scale(-1 1)">${tail}</g>`;
  }
  return fitting(`seal ${kind}`, x, y, ties + shadow(disc) + lead(disc, .3) + edge
    + F(circle(0, 0, 3.04), INK.lacquer)
    + `<g transform="translate(0 .21) scale(.65)">${F(glyph, INK.bone, ' class="relief" fill-rule="evenodd"')}</g>`);
}

/** Vigil. Two tapers in their own pools of wax, one burning lower than the other. */
export function vigilMark(x: number, y: number, seed = 1): string {
  const r = rand(hash(`vigil${seed}`));
  function taper(left: boolean): string {
    const height = (left ? 1.86 : 0.65) + jit(r, 0.12);
    const foot = blob(lobes(0, 0, 1, 10, r, 0.16).map(p => P(p.x * 1.25, 3 + height + p.y * 0.5)));
    const wax = `M-.84 0Q0 .48 .84 0V${n2(height + 2.57)}Q.93 ${n2(height + 3.1)} 1.2 ${n2(height + 3.1)}Q.2 ${n2(height + 3.53)} -.84 ${n2(height + 3)}Z`;
    const flame = 'M0-.43C-1.75-.8-.67-2.22.38-3.83C.12-2.29 1.33-2.04 1-1.08Q.77-.45 0-.43Z';
    const drip = 'M-.85 0Q-.25-.25 .84 0L.91 1.27Q.68 1.76 .48 1L.4 .79Q.14 .38 .04 1.22V2.02C.05 2.65-.48 2.5-.47 2.03L-.53 .93Q-1 .87-.85 0Z';
    return `<g transform="translate(${left ? -4.62 : 4.62} ${n2(-height)}) scale(${left ? 1 : -1} 1)">`
      + shadow(foot) + lead(foot, 0.16) + lead(wax)
      + S(`M.56 1.1V${n2(height + 2.95)}M.31 2.2V${n2(height + 3)}`, INK.lacquer, 0.12)
      + FS(drip, INK.bone, INK.lacquer, 0.16) + S('M0 0Q-.24-.45 0-1', INK.lacquer, 0.25)
      + F(flame, INK.lacquer) + F('M0-.71Q-.81-1.03 .11-2.39Q.95-1.12 0-.71Z', INK.gilt)
      + S('M-.97-2.1l-.31-.38M1.18-2.47l.49-.51M1.43-1.67l.53-.14', INK.lacquer, 0.16)
      + '</g>';
  }
  return fitting('vigil', x, y, taper(true) + taper(false));
}

/** The Offering Bowl. A struck coin falls between the two ears of a fluted cup. */
export function offeringMark(x: number, y: number): string {
  const ears = 'M-3.6 1.93C-6.83 .77-6.02-2.46-4.78-1.39Q-4.4-1.07-4.89-.58M3.6 1.93C6.83 .77 6.02-2.46 4.78-1.39Q4.4-1.07 4.89-.58';
  const foot = 'M-.69 2H.69Q.29 3.6 2.45 3.97L2.7 4.57H-2.7L-2.45 3.97Q-.29 3.6-.69 2Z';
  const bowl = 'M-4.48-.93C-4.17 1.6-2.23 2.69 0 2.69S4.17 1.6 4.48-.93Z';
  const cuts = [-3.65, -2.5, -1.28, 0, 1.28, 2.5, 3.65].map(a =>
    `M${a} .18Q${a * .88} 1.32 ${a * .46} 2.18`).join('');
  const lip = 'M-4.54-.83C-4.54-1.91 4.54-1.91 4.54-.83C4.54 .29-4.54 .29-4.54-.83Z';
  const coin = circle(0, 0, 1.56);
  return fitting('offering', x, y, shadow(foot + bowl)
    + S(ears, INK.lacquer, 0.78) + S(ears, INK.bone, 0.27)
    + lead(foot) + S('M-2.3 4H2.3M-.72 3H.72', INK.lacquer, 0.23)
    + lead(bowl, 0.32) + S(cuts, INK.lacquer, 0.19) + S(cuts, INK.bone, 0.13, ' transform="translate(-.25 0)"')
    + FS(lip, INK.lacquer, INK.bone, 0.2) + S('M-4.5-.8C-4.55-1.97 4.55-1.97 4.5-.8', INK.lacquer, 0.3)
    + '<g transform="translate(.25 -3.1) rotate(23) scale(.85 1)">'
    + FS(coin, INK.brass, INK.lacquer, 0.28, ' transform="translate(.33 .14)"')
    + FS(coin, INK.gilt, INK.lacquer, 0.25) + S(circle(0, 0, 1.19), INK.umber, 0.13, ' stroke-dasharray=".12 .32"')
    + F('M0-1L.27-.26L.97 0L.27 .26L0 1L-.27 .26L-.97 0L-.27-.26Z', INK.lacquer)
    + '</g>' + S('M-1.83-4.69L-1.61-3.39M2.48-4.85L2-3.8M2.8-3.56L2.41-3.02', INK.lacquer, 0.18));
}

/** Wet Ash. Charcoal washed out in a ragged tide, with a bead still hanging from the rim.
 * When the stone leaves, the slurry floods the hole and catches the reflection of the lamp. */
export function ashMark(x: number, y: number, closed: boolean, seed = 1): string {
  const r = rand(hash(`ash${seed}`));
  const bank = lobes(0, 0, 4.94, 19, r, 0.16);
  const puddle = blob(bank);
  const socket = circle(0, 0, 3.55);
  let grit = '';
  let chips = '';
  for (let i = 0; i < 32; i++) {
    const p = at(0, 0, 4.55 + r() * 1.25, i * 137);
    if (i % 4 === 0) chips += poly([p, P(p.x - .47, p.y - .16), P(p.x - .26, p.y + .38)], true);
    else grit += circle(p.x, p.y, .07 + r() * .19);
  }
  const bead = 'M-.19 6.04C-2 5.83-.86 4.3 .06 3.17C.31 4.03 1.33 4.61 1.12 5.35Q.88 6.22-.19 6.04Z';
  const tide = 'M-4.48 1.47Q-3.94 3.36-1.54 3.94M1.42 3.96Q3.2 3.56 3.99 2.01M-3.71-2.64Q-2.82-4.08-1.13-4.29';
  const flooded = closed ? F(blob(lobes(0, 0, 3.82, 15, r, .06)), INK.lacquer)
    + S('M-2.64 .28C-2.41-1.27 2.8-1.25 2.6 .21S-2.81 1.85-2.64 .28ZM-1.76 1.97Q0 2.6 1.86 1.9', INK.bone, .22)
    + F('M.01-3.3C-.44-1.98-1.27-1.35-1-.62C-.58 .54 .81 .42 1.03-.64Q1.14-1.26 .01-3.3Z', INK.bone)
    + S('M-.64-1.06Q-.73-.59-.32-.41', INK.ash, .23) : '';
  return fitting(closed ? 'ash closed' : 'ash', x, y,
    F(puddle + socket, INK.ash, ' fill-rule="evenodd"') + S(puddle, INK.lacquer, .17)
    + F(chips + grit, INK.lacquer) + S(socket, INK.lacquer, .26) + S(tide, INK.bone, .24)
    + flooded + FS(bead, INK.lacquer, INK.bone, .18) + S('M-.59 5.07Q-.68 5.6-.15 5.69', INK.bone, .31));
}

/** Capstone. Tapered blocks bedded against one another. The last stone still
 * stands proud of the arch, with a diamond cut into its face. */
export function capstoneMark(x: number, y: number, seed = 1): string {
  const r = rand(hash(`voussoir${seed}`));
  let arch = '';
  for (let i = -3; i <= 3; i++) {
    const crown = i === 0;
    const angle = 270 + i * 26;
    const height = crown ? 6.54 : 5.56 + jit(r, .16);
    const a = at(0, 0, height, angle - 13);
    const b = at(0, 0, height, angle + 13);
    const c = at(0, 0, 3.78, angle + 13);
    const d = at(0, 0, 3.78, angle - 13);
    const block = poly([a, b, c, d], true);
    const bevel = poly([at(0, 0, height - .27, angle - 10), at(0, 0, height - .27, angle + 10)]);
    const cuts = [-8, -3, 2, 7].map(t => poly([at(0, 0, 3.82, angle + t), at(0, 0, 4 + r() * .6, angle + t + 2)])).join('');
    arch += FS(block, crown ? INK.lacquer : INK.ash, INK.lacquer, .28)
      + S(bevel, INK.bone, .16) + (crown ? F('M0-5.96L.71-5.16L0-4.31L-.71-5.16Z', INK.gilt) : S(cuts, INK.lacquer, .14));
  }
  const feet = 'M-6.02 0H-3.38V.7H-3.72V1.8H-5.67V.7H-6.02ZM6.02 0H3.38V.7H3.72V1.8H5.67V.7H6.02Z';
  return fitting('capstone', x, y, arch + shadow(feet) + lead(feet)
    + S('M-5.6 .69H-3.7M3.7 .69H5.6', INK.lacquer, .21)
    + S('M-5.72 .26H-3.63M3.63 .26H5.72', INK.bone, .16));
}

/** Undercroft. A stair cut into the side of a cellar. Only the leading
 * edges of the steps and the two hinges catch the light. */
export function undercroftMark(x: number, y: number): string {
  const pit = 'M-5.1 1.01H-3.32A3.48 3.48 0 0 0 3.32 1.01H5.1V5.83H-5.1Z';
  const stairs = 'M-5.02 1.6H-3.81V2.68H-2.71V3.77H-1.51V4.68H-.23V5.41H1.2';
  const rib = 'M3.54 5.47V4.06A.71 .71 0 0 0 2.12 4.06V5.47M4.57 1.72V5.43H3.93';
  const hinge = 'M3.88 .57H5.59V1.64H3.88Z';
  return fitting('undercroft', x, y, shadow(pit) + FS(pit, INK.lacquer, INK.lacquer, .23)
    + F(stairs + 'V5.77H-5.02Z', INK.ash) + S(stairs, INK.bone, .4) + S(rib, INK.bone, .17)
    + S('M-4.57 3.07L-4.92 3.53M-3.97 3.56L-4.95 4.82M-3.4 4.1L-4.51 5.51M-2.87 4.8L-3.46 5.51', INK.lacquer, .14)
    + lead(hinge) + pin(4.73, 1.12));
}

/** The Weir. Two riveted sluice gates funnel the current into the receiving line.
 * Keep the vanes outside the stone, with the lip pointing down the open channel. */
export function weirMark(x: number, y: number, angle = 0): string {
  const gate = 'M-3.83-4.68L2.46-3.83L4.86-2.58L4.4-1.68L2.09-2.98L-3.97-3.46Z';
  const stakes = 'M-2.34-4.24L-2.19-5.48L-1.18-5.66L-1.35-4.17ZM-1.23-4.17L-1.08-5.36L.03-5.22L-.12-4.05ZM0-4.05L.16-5.62L1.32-5.24L1.1-3.89ZM1.2-3.89L1.48-5.16L2.56-4.75L2.28-3.68Z';
  const water = 'M-5.49-1.16Q-5.77-2.52-4.74-2.5C-3.91-2.45-4.3-1.49-4.82-1.89M-5.36-.71Q-4.08-.76-3.34-1.85';
  const half = lead(stakes, .19) + shadow(gate) + lead(gate) + S('M-3.17-4.34L2.22-3.6L4.48-2.4', INK.bone, .18)
    + F('M1.75-4.36L2.75-4.12L2.19-2.52L1.33-2.71Z', INK.lacquer)
    + lead(circle(-3.1, -4.03, .79)) + pin(-3.1, -4.03) + pin(4.19, -2.33)
    + S(water, INK.lacquer, .22) + F(circle(-5.34, -3.1, .24) + circle(3.94, -4.06, .21), INK.ash);
  const lip = 'M3.79-.64H4.47V-1.83L6.77 0L4.47 1.83V.64H3.79Z';
  return fitting('weir', x, y, half + `<g transform="scale(1 -1)">${half}</g>`
    + FS(lip, INK.lacquer, INK.bone, .23) + F('M4.87-.69L5.91 0L4.87 .69Z', INK.bone), angle);
}

/** The Ratchet. Raked teeth, a sprung pawl and a white arrow cut through
 * the hub. They all reverse together when the groove scores. */
export function ratchetMark(ax: number, ay: number, bx: number, by: number): string {
  // On the Labyrinth's inner ring the sockets are only seven units apart.
  const scale = Math.min(1, Math.hypot(bx - ax, by - ay) / 14);
  const angle = Math.atan2(by - ay, bx - ax) / D;
  const teeth = poly(Array.from({ length: 10 }, (_, i) => {
    const a = 36 * i;
    return [at(0, 0, 2.42, a), at(0, 0, 3.08, a + 6), at(0, 0, 3.08, a + 19)];
  }).flat(), true);
  const pawl = 'M-2.73-1.28L-2.93-3.13L.54-3.26L.11-2.47L-.78-2.75Q-2.05-2.73-2.73-1.28Z';
  const arrow = 'M-1.74-.44H.07V-1.5L1.97 0L.07 1.5V.45H-1.74L-1.38 0Z';
  return fitting('ratchet', (ax + bx) / 2, (ay + by) / 2, shadow(teeth) + lead(teeth, .22)
    + F(circle(0, 0, 2.2), INK.lacquer) + S(circle(0, 0, 2.26), INK.bone, .14)
    + lead(pawl, .2) + pin(-2.51, -2.7) + F(arrow, INK.bone, ' class="relief"'), angle, scale);
}

/** Fading Glass. A sandglass clamped to the pane. The upper bulb holds
 * the present color, the sand underneath foretells the next pane. */
export function fadingMark(color: OrdinaryColor, x: number, y: number, seed = 1): string {
  const next = ORDER[(ORDER.indexOf(color) + 1) % ORDER.length];
  const bulbs = 'M-1.49-2.04H1.49C1.57-.63 .26-.52 .26 0S1.57 .63 1.49 2.04H-1.49C-1.57 .63-.26 .52-.26 0S-1.57-.63-1.49-2.04Z';
  const frame = 'M-2.01-2.53H2.01V-1.94H-2.01ZM-2.01 1.94H2.01V2.53H-2.01Z';
  const sand = (d: string, tint: OrdinaryColor) => F(d, TINT[tint], ` data-tint="${tint}"`);
  const vial = shadow(frame + bulbs) + S('M-1.78-2V2M1.78-2V2', INK.lacquer, .32) + FS(bulbs, INK.bone, INK.lacquer, .21)
    + sand('M-1.27-1.42H1.27L0-.24Z', color) + sand('M-1.4 1.92Q0 .18 1.4 1.92Z', next)
    + S('M0-.42V.92', INK.lacquer, .17, ' stroke-dasharray=".18 .31"')
    + lead(frame, .26) + S('M-1.74-2.27H1.26M-1.74 2.19H1.26', INK.bone, .14);
  return fitting(`fading ${color}`, x, y, stainedMark(color, 0, 0, seed)
    + `<g transform="translate(4.32 -3.89) rotate(15)">${vial}</g>`);
}
