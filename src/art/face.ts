import { CLASSIC, uncoveredLinks, type BoardGeometry } from '../game/board';
import { INK } from './palette';
import { ENGRAVED } from '../edition';
import { egHeart, egSeat } from './engraved/table';
import { hash, jit, rand, roughCircle, roughLine, roughPoly, type Pt, type Rand } from './rough';

/**
 * The dial. An ivory face, its lines cut by hand with a burin: each groove
 * is a dark line with a thin bright edge where the lamp catches the far
 * wall of the cut. At the centre, a medallion of nine rays, one for each
 * round of the table, gilded as they are kept.
 *
 * Every board is the same craft on different geometry. A path you may
 * slide along but that never scores is scratched, not cut. A path that was
 * severed keeps its groove, broken in the middle with a crack across it.
 */

function groove(id: number, x1: number, y1: number, x2: number, y2: number, seed: number): string {
  const r = rand(seed * 101 + id * 7919);
  const cut = roughLine(x1, y1, x2, y2, r, 0.28);
  const edge = roughLine(x1 + 0.22, y1 + 0.24, x2 + 0.22, y2 + 0.24, r, 0.22);
  return `<path class="edge" d="${edge}"/><path class="groove" d="${cut}"/><path class="lamp" d="${cut}"/>`;
}

const onCircle = (radius: number, degrees: number) => {
  const angle = degrees * Math.PI / 180;
  return `${(50 + radius * Math.cos(angle)).toFixed(2)} ${(50 + radius * Math.sin(angle)).toFixed(2)}`;
};

const RING_BAND = 5.7;

/**
 * The Firmament: three rings of blue enamel, each with stars, a toothed edge and one long tooth that shows
 * how far it has turned, and the four meridians cut in the table over them. A ring's arcs are drawn in its group,
 * so the whole ring turns as one piece (see ringview.ts).
 */
function firmamentLines(geometry: BoardGeometry, seed: number, named: boolean): string {
  const r = rand(hash('firmament') + seed);
  const cut = (id: number, d: string, edge: string) => `<g ${named ? `id="mill-${id}" ` : ''}class="mill"><path class="edge" d="${edge}"/><path class="groove" d="${d}"/><path class="lamp" d="${d}"/></g>`;
  const rings = geometry.rings.map((arcs, ring) => {
    const first = geometry.points[ring * 8];
    const radius = Math.hypot(first.x - 50, first.y - 50);
    const circle = (at: number) => `M${50 - at} 50a${at} ${at} 0 1 1 ${2 * at} 0a${at} ${at} 0 1 1 ${-2 * at} 0Z`;
    const band = `<path class="ring-band" fill-rule="evenodd" d="${circle(radius + RING_BAND)}${circle(radius - RING_BAND)}"/><path class="ring-rim" d="${circle(radius + RING_BAND)}${circle(radius - RING_BAND)}"/>`;
    const teeth = Array.from({ length: 48 - ring * 12 }, (_, i) => {
      const at = i / (48 - ring * 12) * 360;
      return `M${onCircle(radius - RING_BAND, at)}L${onCircle(radius - RING_BAND + (i ? .8 : 2.6), at)}`;
    }).join('');
    // Stars lie between the sockets, clear of the groove, and are joined in twos and threes.
    let stars = '';
    let joined = '';
    for (let gap = 0; gap < 8; gap++) {
      const spots = [0, 1, 2].slice(0, 2 + Math.floor(r() * 2)).map((i) => {
        const side = (gap + i) % 2 ? 1 : -1;
        return onCircle(radius + side * (2.3 + r() * 1.6), gap * 45 - 135 + 14 + i * 8 + r() * 3);
      });
      spots.forEach((spot, i) => { const s = i ? .32 : .5; stars += `M${spot}m0 -${s}l${s} ${s}l-${s} ${s}l-${s} -${s}Z`; });
      if (gap % 3 === ring) joined += `M${spots[0]}L${spots[1]}`;
    }
    const lines = arcs.map((id) => {
      const [a, , b] = geometry.mills[id].map((pos) => geometry.points[pos]);
      const arc = (shift: number) => `M${(a.x + shift).toFixed(2)} ${(a.y + shift).toFixed(2)}A${radius} ${radius} 0 0 1 ${(b.x + shift).toFixed(2)} ${(b.y + shift).toFixed(2)}`;
      return cut(id, arc(0), arc(.24));
    }).join('');
    return `<g class="ring-turn" data-ring="${ring}">${band}<path class="ring-teeth" d="${teeth}"/><path class="ring-join" d="${joined}"/><path class="ring-stars" d="${stars}"/>${lines}</g>`;
  }).join('');
  const meridians = geometry.mills.slice(12).map((mill, i) => {
    const a = geometry.points[mill[0]];
    const b = geometry.points[mill[2]];
    return `<g ${named ? `id="mill-${12 + i}" ` : ''}class="mill meridian">${groove(12 + i, a.x, a.y, b.x, b.y, seed)}</g>`;
  }).join('');
  return rings + meridians;
}

/** The cut lines of a board. `named` gives each mill the id the live dial looks it up by. */
export function millLines(geometry: BoardGeometry = CLASSIC, seed = 1, named = true): string {
  if (geometry.id === 'firmament') return firmamentLines(geometry, seed, named);
  const mills = geometry.mills.map((mill, id) => {
    const a = geometry.points[mill[0]];
    const b = geometry.points[mill[2]];
    return `<g ${named ? `id="mill-${id}" ` : ''}class="mill">${groove(id, a.x, a.y, b.x, b.y, seed)}</g>`;
  }).join('');
  const links = uncoveredLinks(geometry).map(([from, to], i) => {
    const r = rand(seed * 37 + i * 613);
    const a = geometry.points[from];
    const b = geometry.points[to];
    return `<path class="link" d="${roughLine(a.x, a.y, b.x, b.y, r, 0.22)}"/>`;
  }).join('');
  const severed = geometry.severed.map(([from, to], i) => {
    const r = rand(seed * 53 + i * 211);
    const a = geometry.points[from];
    const b = geometry.points[to];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    const ux = dx / len;
    const uy = dy / len;
    const gap = Math.min(3.2, len * 0.18);
    const mx = (a.x + b.x) / 2;
    const my = (a.y + b.y) / 2;
    const left = roughLine(a.x, a.y, mx - ux * gap, my - uy * gap, r, 0.25);
    const right = roughLine(mx + ux * gap, my + uy * gap, b.x, b.y, r, 0.25);
    const nx = -uy;
    const ny = ux;
    const crack = roughPoly([
      { x: mx - ux * gap * 0.9 + nx * 2.4, y: my - uy * gap * 0.9 + ny * 2.4 },
      { x: mx + nx * 0.6 - ux * 0.4, y: my + ny * 0.6 - uy * 0.4 },
      { x: mx - nx * 0.4 + ux * 0.6, y: my - ny * 0.4 + uy * 0.6 },
      { x: mx + ux * gap * 0.9 - nx * 2.4, y: my + uy * gap * 0.9 - ny * 2.4 },
    ], r, 0.15, false);
    return `<g class="severed"><path class="groove" d="${left}${right}"/><path class="crack" d="${crack}"/></g>`;
  }).join('');
  return `${links}${severed}${mills}`;
}

function ray(i: number, r0: number, r1: number, width: number, seedRand: () => number): string {
  const a = ((-90 + i * 40) * Math.PI) / 180;
  const ca = Math.cos(a);
  const sa = Math.sin(a);
  const px = -sa;
  const py = ca;
  const mid = r0 + (r1 - r0) * 0.55;
  const step = (r1 - r0) * 0.19;
  const pts: Pt[] = [
    { x: 50 + ca * r0, y: 50 + sa * r0 },
    { x: 50 + ca * mid + px * width, y: 50 + sa * mid + py * width },
    { x: 50 + ca * (mid + step) + px * width * 0.45, y: 50 + sa * (mid + step) + py * width * 0.45 },
    { x: 50 + ca * r1, y: 50 + sa * r1 },
    { x: 50 + ca * (mid + step) - px * width * 0.45, y: 50 + sa * (mid + step) - py * width * 0.45 },
    { x: 50 + ca * mid - px * width, y: 50 + sa * mid - py * width },
  ];
  return roughPoly(pts, seedRand, 0.08);
}

/** How much room the board leaves at its centre, and whether a point sits there. */
function heartRoom(geometry: BoardGeometry): { radius: number; occupied: boolean } {
  let nearest = 99;
  let occupied = false;
  for (const p of geometry.points) {
    const d = Math.hypot(p.x - 50, p.y - 50);
    if (d < 1) occupied = true;
    else nearest = Math.min(nearest, d);
  }
  // Clear of the nearest seat's rim, with room for the notches: a crowded centre (the Labyrinth) gets a small heart.
  return { radius: Math.min(9.2, nearest * 0.62, nearest - 3.6), occupied };
}

/* ───────────── each board's character ───────────── */

type Segment = readonly [Pt, Pt];

/** Every line the board draws: mills, slide paths and severed paths. */
function drawnSegments(geometry: BoardGeometry): Segment[] {
  const at = (i: number) => geometry.points[i];
  if (geometry.id === 'firmament') {
    // A ring's grooves are arcs: take each in short straight pieces.
    return geometry.connections.flatMap(([a, b]): Segment[] => {
      if (at(a).ring !== at(b).ring) return [[at(a), at(b)]];
      const radius = Math.hypot(at(a).x - 50, at(a).y - 50);
      const start = Math.atan2(at(a).y - 50, at(a).x - 50);
      const spot = (i: number) => ({ x: 50 + radius * Math.cos(start + i * Math.PI / 16), y: 50 + radius * Math.sin(start + i * Math.PI / 16) });
      return [0, 1, 2, 3].map((i) => [spot(i), spot(i + 1)] as const);
    });
  }
  return [
    ...geometry.mills.map((mill) => [at(mill[0]), at(mill[2])] as const),
    ...geometry.connections.map(([a, b]) => [at(a), at(b)] as const),
    ...geometry.severed.map(([a, b]) => [at(a), at(b)] as const),
  ];
}

function pointToSegment(p: Pt, [a, b]: Segment): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len2 = dx * dx + dy * dy || 1;
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2));
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}

/**
 * Is a decorative stroke well clear of every groove and every point? Ornament must never be
 * mistaken for a rule: a crack that touched a groove would look like a severed path.
 */
function clear(points: Pt[], geometry: BoardGeometry, segments: Segment[], gap: number): boolean {
  for (let i = 0; i < points.length; i++) {
    const p = points[i];
    if (p.x < 2.6 || p.x > 97.4 || p.y < 2.6 || p.y > 97.4) return false;
    if (geometry.points.some((q) => Math.hypot(q.x - p.x, q.y - p.y) < gap + 3)) return false;
    if (segments.some((seg) => pointToSegment(p, seg) < gap)) return false;
    // Check the middle of each stretch too, so a stroke cannot hop over a groove.
    if (i > 0) {
      const m = { x: (p.x + points[i - 1].x) / 2, y: (p.y + points[i - 1].y) / 2 };
      if (segments.some((seg) => pointToSegment(m, seg) < gap)) return false;
    }
  }
  return true;
}

/** A wandering hairline, tried from many starts until one lies clear of the board's lines. */
function wander(geometry: BoardGeometry, segments: Segment[], r: Rand, from: () => Pt, steps: number, stride: number, gap: number): Pt[] | null {
  for (let attempt = 0; attempt < 40; attempt++) {
    const start = from();
    let heading = r() * Math.PI * 2;
    const pts: Pt[] = [start];
    for (let i = 0; i < steps; i++) {
      heading += jit(r) * 1.1;
      const last = pts[pts.length - 1];
      pts.push({ x: last.x + Math.cos(heading) * stride * (0.6 + r() * 0.6), y: last.y + Math.sin(heading) * stride * (0.6 + r() * 0.6) });
    }
    if (clear(pts, geometry, segments, gap)) return pts;
  }
  return null;
}

const polyline = (pts: Pt[]) => pts.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(2)} ${p.y.toFixed(2)}`).join('');

/**
 * What makes each board itself, drawn under the grooves. The Classic is worn smooth by use; the
 * Weaver is bound in coloured thread; the Nexus gathers toward its centre; the Labyrinth is cut in
 * stepped tiers; the Ascetic has almost nothing; the Fractured face is crazed with hairline cracks.
 * None of it touches a groove or a point, so none of it can be read as a rule.
 */
export function boardDecor(geometry: BoardGeometry, seed = 3): string {
  const r = rand(hash(`decor-${geometry.id}`) + seed);
  const segments = drawnSegments(geometry);
  const anywhere = () => ({ x: 4 + r() * 92, y: 4 + r() * 92 });
  switch (geometry.id) {
    case 'classic': {
      // Years of hands: short scuffs and a few rubbed patches where fingers rest.
      let scuffs = '';
      for (let i = 0; i < 14; i++) {
        const line = wander(geometry, segments, r, anywhere, 2, 1.6, 1.4);
        if (line) scuffs += polyline(line);
      }
      const rubs = [0, 1, 2, 3].map(() => {
        const at = wander(geometry, segments, r, anywhere, 0, 0, 3.6)?.[0];
        return at ? `<path class="decor-rub" d="${roughCircle(at.x, at.y, 2.4 + r() * 1.6, r, 0.5, 10)}"/>` : '';
      }).join('');
      return `<g class="decor decor-worn">${rubs}<path class="decor-scuff" d="${scuffs}"/></g>`;
    }
    case 'weaver': {
      // Three threads bound round the margin, crossing over and under, knotted at the corners.
      const colours = ['thread-red', 'thread-blue', 'thread-green'];
      const threads = colours.map((tone, k) => {
        const inset = 4.4 + k * 0.7;
        const phase = k * 2.1;
        const side = (x1: number, y1: number, x2: number, y2: number) => {
          const n = 14;
          let d = '';
          for (let i = 0; i <= n; i++) {
            const t = i / n;
            const wave = Math.sin(t * Math.PI * 6 + phase) * 0.55;
            const x = x1 + (x2 - x1) * t + (y1 === y2 ? 0 : wave);
            const y = y1 + (y2 - y1) * t + (y1 === y2 ? wave : 0);
            d += `${i ? 'L' : 'M'}${x.toFixed(2)} ${y.toFixed(2)}`;
          }
          return d;
        };
        const a = inset;
        const b = 100 - inset;
        return `<path class="decor-thread ${tone}" d="${side(a, a, b, a)}${side(b, a, b, b)}${side(b, b, a, b)}${side(a, b, a, a)}"/>`;
      }).join('');
      const knots = [[4.4, 4.4], [95.6, 4.4], [95.6, 95.6], [4.4, 95.6]].map(([x, y]) => `<path class="decor-knot" d="${roughCircle(x + (x < 50 ? 0.7 : -0.7), y + (y < 50 ? 0.7 : -0.7), 1.1, r, 0.2, 8)}"/>`).join('');
      return `<g class="decor decor-threads">${threads}${knots}</g>`;
    }
    case 'nexus': {
      // Rings of fine dashes gather toward the centre, broken wherever a groove passes.
      let dashes = '';
      [14, 19, 25].forEach((radius, ring) => {
        const count = Math.round(radius * 3.2);
        for (let i = 0; i < count; i++) {
          const a0 = (i / count) * Math.PI * 2 + ring * 0.2;
          const a1 = a0 + (Math.PI * 2) / count * 0.5;
          const p0 = { x: 50 + Math.cos(a0) * radius, y: 50 + Math.sin(a0) * radius };
          const p1 = { x: 50 + Math.cos(a1) * radius, y: 50 + Math.sin(a1) * radius };
          if (clear([p0, p1], geometry, segments, 1.3)) dashes += `M${p0.x.toFixed(2)} ${p0.y.toFixed(2)}L${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`;
        }
      });
      return `<g class="decor decor-nexus"><path class="decor-ring" d="${dashes}"/></g>`;
    }
    case 'labyrinth': {
      // Each square sits on its own tier: a shadow below and right of it, a lit edge above and left.
      const rings = [...new Set(geometry.points.map((p) => p.ring))].filter((ring) => ring >= 0);
      const tiers = rings.map((ring) => {
        const pts = geometry.points.filter((p) => p.ring === ring);
        const x0 = Math.min(...pts.map((p) => p.x));
        const x1 = Math.max(...pts.map((p) => p.x));
        const y0 = Math.min(...pts.map((p) => p.y));
        const y1 = Math.max(...pts.map((p) => p.y));
        const box = (o: number, g: number) => roughPoly([{ x: x0 + o - g, y: y0 + o - g }, { x: x1 + o + g, y: y0 + o - g }, { x: x1 + o + g, y: y1 + o + g }, { x: x0 + o - g, y: y1 + o + g }], r, 0.12);
        return `<path class="decor-tier-shadow" d="${box(1, 1.2)}"/><path class="decor-tier-edge" d="${box(-0.5, 1.6)}"/>`;
      }).join('');
      return `<g class="decor decor-tiers">${tiers}</g>`;
    }
    case 'fractured': {
      // Hairline crazing in the face itself, in umber, never reaching a groove: the real breaks
      // are the oxblood ones, and only those mean anything.
      let cracks = '';
      for (let i = 0; i < 9; i++) {
        const line = wander(geometry, segments, r, anywhere, 4, 2.2, 1.5);
        if (!line) continue;
        cracks += polyline(line);
        // A short branch off the middle.
        const mid = line[2];
        const branch = [mid, { x: mid.x + jit(r) * 3, y: mid.y + jit(r) * 3 }];
        if (clear(branch, geometry, segments, 1.5)) cracks += polyline(branch);
      }
      return `<g class="decor decor-crazed"><path class="decor-crack" d="${cracks}"/></g>`;
    }
    default:
      // The Ascetic: nothing added. Its plainness is its character.
      return '';
  }
}

/** A spot that is clear of every groove and point by `gap`, for something `radius` across: tried from many starts. */
function clearSpot(geometry: BoardGeometry, segments: Segment[], r: Rand, box: [number, number, number, number], radius: number, gap: number): Pt | null {
  const [x0, y0, x1, y1] = box;
  // The heart at the centre is the board's own medallion: nothing has happened to it.
  const heart = heartRoom(geometry).radius + 2.5 + radius;
  for (let attempt = 0; attempt < 60; attempt++) {
    const c = { x: x0 + r() * (x1 - x0), y: y0 + r() * (y1 - y0) };
    if (Math.hypot(c.x - 50, c.y - 50) < heart) continue;
    const ring = Array.from({ length: 12 }, (_, i) => ({ x: c.x + Math.cos((i / 12) * Math.PI * 2) * radius, y: c.y + Math.sin((i / 12) * Math.PI * 2) * radius }));
    if (clear([c, ...ring, ring[0]], geometry, segments, gap)) return c;
  }
  return null;
}

/** An irregular closed shape about a centre: a stain, a drop, a scorch. */
function splotch(c: Pt, radius: number, r: Rand, lumps = 9, rough = 0.28): string {
  const pts = Array.from({ length: lumps }, (_, i) => {
    const a = (i / lumps) * Math.PI * 2;
    const k = radius * (1 - rough / 2 + r() * rough);
    return { x: c.x + Math.cos(a) * k, y: c.y + Math.sin(a) * k };
  });
  let d = `M${pts[0].x.toFixed(2)} ${pts[0].y.toFixed(2)}`;
  for (let i = 0; i < pts.length; i++) {
    const p1 = pts[(i + 1) % pts.length];
    const m = { x: (pts[i].x + p1.x) / 2, y: (pts[i].y + p1.y) / 2 };
    d += `Q${pts[i].x.toFixed(2)} ${pts[i].y.toFixed(2)} ${m.x.toFixed(2)} ${m.y.toFixed(2)}`;
  }
  return `${d}Z`;
}

/**
 * What has happened to each board on this table, as against what it was made to be (boardDecor):
 * wax from the candle, which stands to the left of the case; a drop of ink from the quill, which lies
 * to its right; spilt wine on the Classic; a scorch on the Nexus; a tide mark on the
 * Labyrinth; a loose thread on the Weaver; the brass staples of an old repair across the Fractured
 * face. Faint and small, and like the ornament clear of every groove and point, so none of it is a
 * line, a mark at a point or anything a rule could mean. The Ascetic has been looked after.
 */
export function boardHistory(geometry: BoardGeometry, seed = 3): string {
  if (geometry.id === 'ascetic') return '';
  const r = rand(hash(`history-${geometry.id}`) + seed);
  const segments = drawnSegments(geometry);
  let out = '';
  // Candle wax: drops shed by a candle carried across the board, the first the largest. Each is raised:
  // its shadow falls to the lower right and its near edge catches the light.
  const wax = clearSpot(geometry, segments, r, [4, 16, 34, 90], 2.2, 1.3);
  if (wax) {
    const heading = (r() - 0.5) * 1.2 + (r() < 0.5 ? 0 : Math.PI);
    let drops = splotch(wax, 1.35, r, 9, 0.3);
    let gleams = `M${(wax.x - 0.8).toFixed(2)} ${(wax.y + 0.1).toFixed(2)}q0.2 -0.75 0.95 -0.85`;
    let at = wax;
    for (let i = 0; i < 3; i++) {
      const next = { x: at.x + Math.cos(heading) * (2 + i * 0.7) + jit(r) * 0.4, y: at.y + Math.sin(heading) * (2 + i * 0.7) + jit(r) * 0.4 };
      const size = 0.62 - i * 0.14;
      if (!clear([next], geometry, segments, 1.3 + size)) break;
      drops += splotch(next, size, r, 7, 0.3);
      gleams += `M${(next.x - size * 0.6).toFixed(2)} ${(next.y).toFixed(2)}q0.1 -${(size * 0.5).toFixed(2)} ${(size * 0.6).toFixed(2)} -${(size * 0.6).toFixed(2)}`;
      at = next;
    }
    out += `<path class="h-wax-shade" d="${drops}" transform="translate(0.24 0.3)"/><path class="h-wax" d="${drops}"/><path class="h-wax-gleam" d="${gleams}"/>`;
  }
  // Ink from the quill, dried brown: a blot, and the spatter it threw one way.
  const ink = clearSpot(geometry, segments, r, [66, 62, 96, 96], 2, 1.3);
  if (ink) {
    let spatter = splotch(ink, 0.78, r, 8, 0.45);
    const heading = r() * Math.PI * 2;
    for (let i = 0; i < 5; i++) {
      const a = heading + jit(r) * 0.5;
      const d = 1.1 + r() * 0.8;
      const p = { x: ink.x + Math.cos(a) * d, y: ink.y + Math.sin(a) * d };
      if (clear([p], geometry, segments, 1.6)) spatter += splotch(p, 0.09 + r() * 0.13, r, 5, 0.2);
    }
    out += `<path class="h-ink" d="${spatter}"/>`;
  }
  switch (geometry.id) {
    case 'classic': {
      // A glass of wine went over at some point: a pale stain with a darker rim where it dried, and the
      // drops it threw. Never a ring, which could be taken for a lost point.
      const at = clearSpot(geometry, segments, r, [8, 8, 92, 92], 3.4, 1.3);
      if (at) {
        let spill = splotch(at, 2.5, r, 11, 0.5);
        for (let i = 0; i < 3; i++) {
          const a = r() * Math.PI * 2;
          const p = { x: at.x + Math.cos(a) * (3.4 + r()), y: at.y + Math.sin(a) * (3.4 + r()) };
          if (clear([p], geometry, segments, 1.7)) spill += splotch(p, 0.22 + r() * 0.2, r, 6, 0.3);
        }
        out += `<path class="h-wine" d="${spill}"/>`;
      }
      break;
    }
    case 'nexus': {
      // Somebody held a lens over it.
      const at = clearSpot(geometry, segments, r, [6, 6, 94, 94], 2.4, 1.4);
      if (at) out += `<path class="h-scorch" d="${splotch(at, 1.9, r, 10, 0.4)}"/><path class="h-scorch-core" d="${splotch(at, 0.75, r, 7, 0.4)}"/>`;
      break;
    }
    case 'labyrinth': {
      // Water stood in one of its tiers and dried: a pale tide mark with a darker edge.
      const at = clearSpot(geometry, segments, r, [6, 6, 94, 94], 3.2, 1.3);
      if (at) out += `<path class="h-stain" d="${splotch(at, 2.6, r, 11, 0.32)}"/>`;
      break;
    }
    case 'weaver': {
      // A thread come loose from the binding, left lying where it fell.
      for (let attempt = 0; attempt < 30; attempt++) {
        const line = wander(geometry, segments, r, () => ({ x: 8 + r() * 84, y: 8 + r() * 84 }), 6, 1.5, 1.3);
        if (!line) break;
        let d = `M${line[0].x.toFixed(2)} ${line[0].y.toFixed(2)}`;
        for (let i = 1; i < line.length - 1; i++) {
          const m = { x: (line[i].x + line[i + 1].x) / 2, y: (line[i].y + line[i + 1].y) / 2 };
          d += `Q${line[i].x.toFixed(2)} ${line[i].y.toFixed(2)} ${m.x.toFixed(2)} ${m.y.toFixed(2)}`;
        }
        out += `<path class="h-thread" d="${d}"/>`;
        break;
      }
      break;
    }
    case 'fractured': {
      // An old repair: two brass staples, each set across a crack in the glaze, their ends sunk in.
      let staples = '';
      let found = 0;
      for (let attempt = 0; attempt < 60 && found < 2; attempt++) {
        const at = clearSpot(geometry, segments, r, [6, 6, 94, 94], 1.9, 1.3);
        if (!at) break;
        const a = r() * Math.PI;
        const ux = Math.cos(a);
        const uy = Math.sin(a);
        const half = 1.35;
        const ends = [{ x: at.x - ux * half, y: at.y - uy * half }, { x: at.x + ux * half, y: at.y + uy * half }];
        if (!clear(ends, geometry, segments, 1.3)) continue;
        const crack = [{ x: at.x - uy * 1.6, y: at.y + ux * 1.6 }, { x: at.x + jit(r) * 0.2, y: at.y + jit(r) * 0.2 }, { x: at.x + uy * 1.7, y: at.y - ux * 1.7 }];
        if (!clear(crack, geometry, segments, 1.3)) continue;
        staples += `<path class="h-staple-crack" d="M${crack.map((p) => `${p.x.toFixed(2)} ${p.y.toFixed(2)}`).join('L')}"/>`
          + `<path class="h-staple" d="M${ends[0].x.toFixed(2)} ${ends[0].y.toFixed(2)}L${ends[1].x.toFixed(2)} ${ends[1].y.toFixed(2)}"/>`
          + ends.map((p) => `<path class="h-staple-end" d="${roughCircle(p.x, p.y, 0.32, r, 0.02, 6)}"/>`).join('');
        found++;
      }
      out += staples;
      break;
    }
    default:
      break;
  }
  return out ? `<g class="history">${out}</g>` : '';
}

/** The static engraving behind everything: its border, the board's character and history, the nine-ray heart. */
export function faceArt(geometry: BoardGeometry = CLASSIC, seed = 3): string {
  if (ENGRAVED) return egHeart(geometry, heartRoom(geometry), boardDecor(geometry, seed), boardHistory(geometry, seed));
  const r = rand(seed);
  const room = heartRoom(geometry);
  // With a point at the centre, the medallion becomes a collar around that point.
  const halo = room.occupied ? Math.min(11.5, room.radius) : room.radius;
  const scale = halo / 9.2;
  // The face once had a sunburst of ninety-six rays cut across it; the face is plain ivory now, so
  // its history and its grooves are what the eye finds. The draws it made are kept, so every seeded
  // line after it falls exactly where it did.
  const austere = geometry.id === 'ascetic';
  for (let i = 0; i < (austere ? 0 : 96); i++) {
    jit(r);
    r();
    roughLine(0, 0, 1, 1, r, 0.12, 6);
  }
  const rule = (inset: number) => roughPoly([
    { x: inset, y: inset }, { x: 100 - inset, y: inset }, { x: 100 - inset, y: 100 - inset }, { x: inset, y: 100 - inset },
  ], r, 0.18);
  let steps = '';
  for (const [cx, cy, sx, sy] of austere ? [] : [[3.2, 3.2, 1, 1], [96.8, 3.2, -1, 1], [96.8, 96.8, -1, -1], [3.2, 96.8, 1, -1]]) {
    steps += roughLine(cx + sx * 1.6, cy + sy * 0.0, cx + sx * 1.6, cy + sy * 1.6, r, 0.05, 2);
    steps += roughLine(cx, cy + sy * 1.6, cx + sx * 1.6, cy + sy * 1.6, r, 0.05, 2);
  }
  const r0 = room.occupied ? halo * 0.56 : 3.4 * scale;
  const r1 = room.occupied ? halo * 0.93 : 8.2 * scale;
  const rays = Array.from({ length: 9 }, (_, i) => `<path class="ray" data-ray="${i}" d="${ray(i, r0, r1, 1.15 * Math.max(0.55, scale), r)}"/>`).join('');
  const ring = roughCircle(50, 50, halo, r, 0.12, 40);
  const notches = Array.from({ length: 36 }, (_, i) => {
    const a = (i / 36) * Math.PI * 2;
    const l = (i % 4 === 0 ? 1.2 : 0.6) * Math.max(0.6, scale);
    return roughLine(50 + Math.cos(a) * halo, 50 + Math.sin(a) * halo, 50 + Math.cos(a) * (halo + l), 50 + Math.sin(a) * (halo + l), r, 0.03, 1);
  }).join('');
  const gem = room.occupied ? '' : `<path class="gem" d="${roughCircle(50, 50, 2.5 * Math.max(0.6, scale), r, 0.1, 14)}"/>
      <path class="gem-glint" d="M${50 - 1.1 * scale} ${49 - 0.1 * scale} Q${50 - 0.6 * scale} ${48.3} ${50 + 0.2 * scale} ${48.2}"/>`;
  return `
    <path class="rule" d="${rule(2.1)}"/>
    <path class="rule thin" d="${steps}"/>
    ${boardDecor(geometry, seed)}
    ${boardHistory(geometry, seed)}
    <g class="heart${room.occupied ? ' collar' : ''}">
      <path class="halo" d="${ring}"/>
      <path class="halo-notch" d="${notches}"/>
      <g class="rays">${rays}</g>
      ${gem}
    </g>`;
}

/** A countersunk socket: brass grommet, dark hole, the lamp on the far wall. */
export function seatArt(pos: number): string {
  if (ENGRAVED) return egSeat(pos);
  const r = rand(hash(`seat${pos}`));
  const rim = roughCircle(10, 10, 8.6, r, 0.35, 18);
  const hole = roughCircle(10, 10, 6.1, r, 0.3, 16);
  const wall = `M${(10 + 5.6 * Math.cos(0.35)).toFixed(2)} ${(10 + 5.6 * Math.sin(0.35)).toFixed(2)} A5.6 5.6 0 0 1 ${(10 + 5.6 * Math.cos(2.0)).toFixed(2)} ${(10 + 5.6 * Math.sin(2.0)).toFixed(2)}`;
  return `<svg class="seat-art" viewBox="0 0 20 20" aria-hidden="true">
    <path class="seat-rim" d="${rim}"/>
    <path d="M2 11A8 8 0 0 0 18 10" fill="none" stroke="#784015" stroke-width="1.6"/>
    <path class="seat-hole" d="${hole}"/>
    <path d="M5.2 12Q10 15.7 15.6 8.9A5.6 5.6 0 0 1 5.2 12" fill="#a56b32"/>
    <path class="seat-wall" d="${wall}"/>
    <path class="seat-glint" d="M4.4 7.2 Q5.6 4.6 8.4 3.6"/>
  </svg>`;
}

/** The miniature face used when choosing a point to engrave. */
export function miniFace(geometry: BoardGeometry = CLASSIC, seed = 3): string {
  return `<svg class="mini-face" viewBox="0 0 100 100" aria-hidden="true">${faceArt(geometry, seed)}${millLines(geometry, seed, false)}</svg>`;
}

/**
 * A board drawn small, as a brass plate in the cabinet: the grooves and the
 * points, nothing else. Points are dots so the geometry reads at a glance.
 */
export function boardPlate(geometry: BoardGeometry, seed = 5): string {
  const r = rand(hash(`plate${geometry.id}`) + seed);
  const lines = millLines(geometry, seed, false);
  const dots = geometry.points.map((p) => `<path class="dot" d="${roughCircle(p.x, p.y, p.ring < 0 ? 3.4 : 2.6, r, 0.2, 10)}"/>`).join('');
  return `<svg class="board-plate" viewBox="-4 -4 108 108" aria-hidden="true">
    <path class="plate-rule" d="${roughPoly([{ x: 1, y: 1 }, { x: 99, y: 1 }, { x: 99, y: 99 }, { x: 1, y: 99 }], r, 0.3)}"/>
    ${boardDecor(geometry, seed)}
    ${lines}
    ${dots}
  </svg>`;
}

export const FACE_INK = INK;

// Thin corner inlays sit in the unused margin, outside the playing paths.
export function cornerInlay(): string {
  const corner = `<path d="M3.2 15V3.2H15 M3.7 11V3.7H11" stroke-width=".15" fill="none"/>
    <path d="M3.25 3.25Q4.8 7.8 6.2 6.2Q7.8 4.8 3.25 3.25ZM4.1 6Q6.1 8 4.1 11Q4.7 8 4.1 6ZM6 4.1Q8 6.1 11 4.1Q8 4.7 6 4.1Z" stroke-width=".12"/>
    <circle cx="5.3" cy="5.3" r=".48" stroke-width=".12" fill="#fff2cb"/>
    <path d="M3.2 14L3.6 15.3L3.2 16.8L2.8 15.3ZM14 3.2L15.3 3.6L16.8 3.2L15.3 2.8Z" stroke-width=".12"/>`;
  return `<g class="corner-inlay" fill="${ENGRAVED ? '#af7935' : '#c89744'}" stroke="${ENGRAVED ? '#241911' : '#704216'}">${[0,90,180,270].map(a => `<g transform="rotate(${a} 50 50)">${corner}</g>`).join('')}</g>`;
}
