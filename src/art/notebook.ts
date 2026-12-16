import type { Color, FormationId } from '../game/types';
import { INK, STONE_INK } from './palette';
import { hash, jit, polygon, rand, roughArc, roughCircle, roughLine, roughPoly, type Pt, type Rand } from './rough';

/**
 * Pages from the player's notebook. Everything here is drawn as if with a
 * dip pen and coloured pencils: ink outlines that do not quite close, a
 * pencil scribble that overshoots the stone it is filling, a ring drawn
 * twice round the stone that matters, arrows with hooked heads.
 */

const PEN = INK.lacquer;

/** Coloured-pencil scribble, back and forth across a disc, a bit careless at the edges. */
function scribble(cx: number, cy: number, rad: number, r: Rand): string {
  let d = '';
  const rows = Math.max(4, Math.round(rad * 1.3));
  const lean = 0.35 + jit(r) * 0.1;
  for (let i = 0; i <= rows; i++) {
    const dy = -rad + (2 * rad * i) / rows;
    const half = Math.sqrt(Math.max(0, rad * rad - dy * dy)) * (1.02 + r() * 0.12);
    const x0 = cx - half + jit(r) * 0.6;
    const x1 = cx + half + jit(r) * 0.6;
    const y = cy + dy;
    d += i === 0 ? `M${x0.toFixed(2)} ${(y + lean * 2).toFixed(2)}` : '';
    d += i % 2 === 0 ? `L${x1.toFixed(2)} ${(y - lean * 2).toFixed(2)}` : `L${x0.toFixed(2)} ${(y + lean * 2).toFixed(2)}`;
  }
  return d;
}

export function penStone(x: number, y: number, color: Color, r: Rand, size = 4.6): string {
  let shape: string;
  if (color === 'red') shape = roughCircle(x, y, size, r, 0.35, 12);
  else if (color === 'blue') {
    const h = size * 0.92;
    const c = h * 0.34;
    const pts: Pt[] = [
      { x: x - h + c, y: y - h }, { x: x + h - c, y: y - h }, { x: x + h, y: y - h + c }, { x: x + h, y: y + h - c },
      { x: x + h - c, y: y + h }, { x: x - h + c, y: y + h }, { x: x - h, y: y + h - c }, { x: x - h, y: y - h + c },
    ];
    shape = roughPoly(pts, r, 0.3);
  } else shape = roughPoly(polygon(x, y, size * 1.04, 6, -90), r, 0.3);
  return `<path d="${scribble(x + jit(r) * 0.6, y + jit(r) * 0.6, size * 0.86, r)}" fill="none" stroke="${STONE_INK[color]}" data-tint="${color}" stroke-width="1.15" stroke-linejoin="round" opacity="0.72"/>
    <path d="${shape}" fill="none" stroke="${PEN}" stroke-width="0.85"/>`;
}

export function penLine(x1: number, y1: number, x2: number, y2: number, r: Rand, width = 0.8, dashed = false): string {
  return `<path d="${roughLine(x1, y1, x2, y2, r, 0.45)}" fill="none" stroke="${PEN}" stroke-width="${width}" stroke-linecap="round"${dashed ? ' stroke-dasharray="2.2 2"' : ''}/>`;
}

export function penOpen(x: number, y: number, r: Rand, size = 4.2): string {
  return `<path d="${roughCircle(x, y, size, r, 0.3, 12)}" fill="none" stroke="${PEN}" stroke-width="0.7" stroke-dasharray="1.6 1.4"/>`;
}

/** A ring drawn round something twice, the second pass not quite on the first. */
export function penRing(x: number, y: number, rad: number, r: Rand, color: string = INK.oxblood): string {
  const a = roughArc(x, y, rad, -30, 320, r, 0.6);
  const b = roughArc(x + jit(r) * 0.6, y + jit(r) * 0.6, rad * 1.08, 300, 650, r, 0.7);
  return `<path d="${a}${b}" fill="none" stroke="${color}" stroke-width="0.8" stroke-linecap="round"/>`;
}

export function penArrow(points: Pt[], r: Rand, color: string = PEN): string {
  let d = '';
  for (let i = 0; i < points.length - 1; i++) {
    const seg = roughLine(points[i].x, points[i].y, points[i + 1].x, points[i + 1].y, r, 0.35, 4);
    d += i === 0 ? seg : seg.replace(/^M/, 'L');
  }
  const end = points[points.length - 1];
  const prev = points[points.length - 2];
  const a = Math.atan2(end.y - prev.y, end.x - prev.x);
  const head = (da: number) => `M${end.x.toFixed(2)} ${end.y.toFixed(2)}L${(end.x - Math.cos(a + da) * 3.4).toFixed(2)} ${(end.y - Math.sin(a + da) * 3.4).toFixed(2)}`;
  return `<path d="${d}${head(0.5)}${head(-0.45)}" fill="none" stroke="${color}" stroke-width="0.8" stroke-linecap="round" stroke-linejoin="round"/>`;
}

function curve(x1: number, y1: number, cx: number, cy: number, x2: number, y2: number, r: Rand): Pt[] {
  const pts: Pt[] = [];
  for (let i = 0; i <= 8; i++) {
    const t = i / 8;
    const x = (1 - t) ** 2 * x1 + 2 * (1 - t) * t * cx + t * t * x2;
    const y = (1 - t) ** 2 * y1 + 2 * (1 - t) * t * cy + t * t * y2;
    pts.push({ x: x + jit(r) * 0.25, y: y + jit(r) * 0.25 });
  }
  return pts;
}

const SKETCH: Record<FormationId, (r: Rand) => string> = {
  simple: (r) => [
    penLine(14, 40, 106, 40, r),
    penStone(14, 40, 'red', r), penStone(60, 40, 'red', r), penStone(106, 40, 'red', r),
    penArrow(curve(60, 16, 60, 22, 60, 31, r), r, INK.oxblood),
  ].join(''),
  double: (r) => [
    penLine(14, 16, 98, 16, r), penLine(56, 16, 56, 64, r),
    penStone(14, 16, 'blue', r), penStone(98, 16, 'blue', r), penStone(56, 40, 'blue', r), penStone(56, 64, 'blue', r),
    penStone(56, 16, 'blue', r), penRing(56, 16, 8, r),
    penArrow(curve(84, 40, 74, 32, 64, 22, r), r, INK.oxblood),
  ].join(''),
  linked: (r) => [
    penLine(12, 16, 92, 16, r, 1.3), penLine(92, 16, 92, 64, r, 0.8, true),
    penStone(12, 16, 'green', r), penStone(52, 16, 'green', r), penStone(92, 16, 'green', r), penRing(92, 16, 8, r),
    penStone(92, 40, 'green', r), penStone(92, 64, 'green', r),
    penArrow(curve(62, 64, 74, 66, 84, 64, r), r, INK.oxblood),
  ].join(''),
  restoration: (r) => [
    penLine(14, 50, 106, 50, r),
    penStone(14, 50, 'red', r), penStone(106, 50, 'red', r), penOpen(60, 50, r), penStone(60, 22, 'red', r),
    penArrow(curve(52, 44, 40, 28, 53, 22, r), r),
    penArrow(curve(68, 22, 80, 28, 67, 44, r), r, INK.oxblood),
  ].join(''),
  spectrum: (r) => [
    penLine(14, 14, 106, 14, r), penLine(14, 38, 106, 38, r), penLine(14, 62, 106, 62, r),
    ...[14, 60, 106].map((x) => penStone(x, 14, 'red', r)),
    ...[14, 60, 106].map((x) => penStone(x, 38, 'blue', r)),
    ...[14, 60, 106].map((x) => penStone(x, 62, 'green', r)),
  ].join(''),
  'perfect-ring': (r) => {
    const pts: [number, number][] = [[22, 8], [60, 8], [98, 8], [98, 36], [98, 64], [60, 64], [22, 64], [22, 36]];
    return [
      penLine(22, 8, 98, 8, r), penLine(98, 8, 98, 64, r), penLine(98, 64, 22, 64, r), penLine(22, 64, 22, 8, r),
      ...pts.map(([x, y]) => penStone(x, y, 'blue', r)),
      `<path d="${roughCircle(60, 36, 13, r, 0.8, 16)}" fill="none" stroke="${INK.oxblood}" stroke-width="0.7" stroke-dasharray="1 2.2"/>`,
    ].join('');
  },
  // A stone lifts out of the standing line above and slides down to finish the one below: the old
  // line is left with a gap, the new one closes round the stone that came.
  exchange: (r) => [
    penLine(14, 12, 106, 12, r, 1.3),
    penLine(30, 54, 90, 54, r, 0.8, true),
    penLine(60, 17, 60, 49, r, 0.5, true),
    penStone(14, 12, 'green', r), penOpen(60, 12, r), penStone(106, 12, 'green', r),
    penStone(30, 54, 'green', r), penStone(60, 54, 'green', r), penStone(90, 54, 'green', r), penRing(60, 54, 8, r),
    penArrow(curve(67, 15, 78, 32, 67, 47, r), r, INK.oxblood),
  ].join(''),
  // Two mills that never touched, and the line that joins them, a different stone shared at either end.
  bridge: (r) => [
    penLine(16, 8, 16, 64, r, 1.3), penLine(104, 8, 104, 64, r, 1.3),
    penLine(16, 36, 104, 36, r, 0.8, true),
    ...[8, 36, 64].map((y) => penStone(16, y, 'red', r)),
    ...[8, 36, 64].map((y) => penStone(104, y, 'red', r)),
    penStone(60, 36, 'red', r),
    penRing(16, 36, 8, r), penRing(104, 36, 8, r),
    penArrow(curve(60, 12, 57, 20, 60, 28, r), r, INK.oxblood),
  ].join(''),
  // Three lines, each its own, set apart so that no stone is shared; the dotted weighing marks the balance.
  equilibrium: (r) => {
    const lines: { from: Pt; to: Pt; color: Color }[] = [
      { from: { x: 34, y: 10 }, to: { x: 86, y: 10 }, color: 'blue' },
      { from: { x: 12, y: 28 }, to: { x: 12, y: 64 }, color: 'red' },
      { from: { x: 108, y: 28 }, to: { x: 108, y: 64 }, color: 'red' },
    ];
    const centers = lines.map(({ from, to }) => ({ x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 }));
    const balance = roughPoly([
      { x: centers[0].x, y: centers[0].y + 11 },
      { x: centers[2].x - 12, y: centers[2].y + 6 },
      { x: centers[1].x + 12, y: centers[1].y + 6 },
    ], r, 0.6);
    return [
      `<path d="${balance}" fill="none" stroke="${INK.oxblood}" stroke-width="0.7" stroke-dasharray="1 2.2"/>`,
      ...lines.map(({ from, to }) => penLine(from.x, from.y, to.x, to.y, r)),
      ...lines.flatMap(({ from, to, color }) => [0, 0.5, 1].map((t) => penStone(from.x + (to.x - from.x) * t, from.y + (to.y - from.y) * t, color, r))),
    ].join('');
  },
};

export function formationDiagram(id: FormationId, seed: number): string {
  return SKETCH[id](rand(hash(id) + seed));
}

/** Center the ink on a loose Study leaf. The notebook originals leave space for marginal notes. */
export function studySketch(id: FormationId, seed: number): string {
  const offsets: Partial<Record<FormationId, string>> = {
    simple: '0 -7', linked: '-7 4', double: '-4 3', exchange: '0 -2', spectrum: '0 2', equilibrium: '0 1',
  };
  return `<svg class="sketch" viewBox="${offsets[id] ?? '0 0'} 120 72" aria-hidden="true">${formationDiagram(id, seed)}</svg>`;
}

export function formationSketch(id: FormationId, seed = 0, className = 'sketch'): string {
  return `<svg class="${className}" viewBox="0 0 120 72" aria-hidden="true">${formationDiagram(id, seed)}</svg>`;
}

/** Tally marks for completions, gated in fives, as a pen would make them. */
export function tallySvg(count: number, seed = 0): string {
  const r = rand(seed + 77);
  const shown = Math.min(count, 40);
  let d = '';
  let x = 2;
  for (let i = 0; i < shown; i++) {
    if (i % 5 === 4) {
      d += roughLine(x - 13.4, 11.5, x - 0.6, 3, r, 0.5, 4);
      x += 6;
    } else {
      d += roughLine(x + jit(r) * 0.6, 2 + jit(r) * 0.5, x + jit(r) * 0.6, 13 + jit(r) * 0.5, r, 0.35, 3);
      x += 3.4;
    }
  }
  const width = Math.max(8, x + 2);
  return `<svg class="tally" viewBox="0 0 ${width.toFixed(1)} 15" style="width:${(width * 1.4).toFixed(1)}px" aria-hidden="true"><path d="${d}" fill="none" stroke="${PEN}" stroke-width="1" stroke-linecap="round"/></svg>`;
}

/** A wobbly underline, sized in em by the caller. */
export function underline(seed = 0, double = false): string {
  const r = rand(seed + 5);
  const a = roughLine(1, 3, 99, 2.4, r, 0.9, 10);
  const b = double ? roughLine(6, 6, 94, 5.6, r, 0.9, 10) : '';
  return `<svg class="underline" viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true"><path d="${a}${b}" fill="none" stroke="currentColor" stroke-width="1.1" vector-effect="non-scaling-stroke" stroke-linecap="round"/></svg>`;
}

export function roman(n: number): string {
  const table: [number, string][] = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
  let out = '';
  let left = Math.max(1, Math.floor(n));
  for (const [value, mark] of table) {
    while (left >= value) { out += mark; left -= value; }
  }
  return out;
}

/**
 * A breakthrough's wax seal, one of three in the Ledger: fire's triangle for the first, air's barred
 * triangle for the second, gold's circled point for the third. A seal held is pressed in oxblood wax
 * with a gilt glyph; one not yet reached is only pencilled in.
 */
export function breakthroughSeal(tier: number, held: boolean, seed = 0): string {
  const r = rand(seed * 31 + tier * 7);
  const lobes = 11;
  let edge = '';
  for (let i = 0; i <= lobes * 2; i++) {
    const angle = (i / (lobes * 2)) * Math.PI * 2 + jit(r) * 0.04;
    const radius = (i % 2 === 0 ? 11.2 : 9.9) + jit(r) * 0.35;
    edge += `${i === 0 ? 'M' : 'L'}${(12 + Math.cos(angle) * radius).toFixed(2)} ${(12 + Math.sin(angle) * radius).toFixed(2)}`;
  }
  edge += 'Z';
  const glyph = tier === 1
    ? 'M12 6.6 L17 15.6 L7 15.6 Z'
    : tier === 2
      ? 'M12 6.6 L17 15.6 L7 15.6 Z M8.6 12.6 L15.4 12.6'
      : 'M12 6.4 A5.6 5.6 0 1 1 11.99 6.4 Z';
  const dot = tier === 3 ? `<circle cx="12" cy="12" r="1.2" fill="${held ? '#ecd08a' : 'none'}" stroke="${held ? 'none' : PEN}" stroke-width="0.7"/>` : '';
  return held
    ? `<svg class="seal held" viewBox="0 0 24 24" aria-hidden="true"><path d="${edge}" fill="#7a2a22" stroke="#3b2a1d" stroke-width="0.6"/><circle cx="12" cy="12" r="8.1" fill="none" stroke="#ecd08a" stroke-width="0.45" opacity="0.7"/><path d="${glyph}" fill="none" stroke="#ecd08a" stroke-width="1.1" stroke-linejoin="round" stroke-linecap="round"/>${dot}</svg>`
    : `<svg class="seal" viewBox="0 0 24 24" aria-hidden="true"><path d="${edge}" fill="none" stroke="${PEN}" stroke-width="0.55" stroke-dasharray="1.2 1.4" opacity="0.55"/><path d="${glyph}" fill="none" stroke="${PEN}" stroke-width="0.7" stroke-linejoin="round" opacity="0.4"/>${dot}</svg>`;
}
