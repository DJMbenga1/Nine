import type { AfflictionKind, OmenId, SealKind } from '../game/types';
import { hash, polygon, rand, roughArc, roughCircle, roughLine, roughPoly, hatch, type Rand } from './rough';

/**
 * The signs of the Omens, drawn as figures copied into an old manuscript: ash lines over lacquer,
 * a little crosshatching, small celestial marks. Each is a 48-unit drawing. The ink classes are
 * `.o-line` (ash), `.o-dark` (a lacquer fill with an ash edge), `.o-faint` (ash, thinner, for the
 * parts that are half there) and `.o-hatch` (fine shading).
 */

const C = 24;

function rays(r: Rand, n: number, inner: number, outer: number, cx = C, cy = C, long = 0): string {
  return Array.from({ length: n }, (_, i) => {
    const a = ((i * 360) / n) * (Math.PI / 180);
    const reach = long && i % 2 ? outer - long : outer;
    return roughLine(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner, cx + Math.cos(a) * reach, cy + Math.sin(a) * reach, r, 0.15, 1);
  }).join('');
}

function star(x: number, y: number, s: number): string {
  return `M${x - s} ${y}L${x + s} ${y}M${x} ${y - s}L${x} ${y + s}`;
}

function stoneShape(r: Rand, cx: number, cy: number, rx: number, ry: number): string {
  return roughPoly(Array.from({ length: 9 }, (_, i) => {
    const a = (i / 9) * Math.PI * 2;
    return { x: cx + Math.cos(a) * rx * (0.92 + r() * 0.1), y: cy + Math.sin(a) * ry * (0.92 + r() * 0.1) };
  }), r, 0.2);
}

/** A small square board of three rings, as in the manuscripts; `skip` points are left out. */
function boardDiagram(r: Rand, skip: number[], size = 17, faint: number[] = []): string {
  const pts: { x: number; y: number }[] = [];
  for (const s of [size, size * 0.64, size * 0.28]) {
    for (const [dx, dy] of [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]]) pts.push({ x: C + dx * s, y: C + dy * s });
  }
  const squares = [size, size * 0.64, size * 0.28].map((s, i) => `<path class="${faint.includes(i) ? 'o-faint' : 'o-line thin'}" d="${roughPoly([{ x: C - s, y: C - s }, { x: C + s, y: C - s }, { x: C + s, y: C + s }, { x: C - s, y: C + s }], r, 0.25)}"/>`).join('');
  const dots = pts.map((p, i) => (skip.includes(i)
    ? `<path class="o-faint" d="${roughCircle(p.x, p.y, 1.6, r, 0.1, 7)}"/>`
    : `<path class="o-dark" d="${roughCircle(p.x, p.y, 1.5, r, 0.1, 7)}"/>`)).join('');
  return squares + dots;
}

const DRAW: Record<OmenId, (r: Rand) => string> = {
  /* ───────────── Lesser ───────────── */
  'short-measure': (r) => `<path class="o-line" d="${roughPoly([{ x: 14, y: 6 }, { x: 34, y: 6 }], r, 0.2, false)}${roughPoly([{ x: 14, y: 42 }, { x: 34, y: 42 }], r, 0.2, false)}"/>
      <path class="o-line" d="M16 6 C16 17 23 20 24 24 C25 20 32 17 32 6 M16 42 C16 31 23 28 24 24 C25 28 32 31 32 42"/>
      <path class="o-dark" d="M18.5 41 C20 37 23 35.5 24 35 C25 35.5 28 37 29.5 41 Z"/>
      <path class="o-faint" d="M24 25 L24 34"/>
      <path class="o-hatch" d="${hatch(17, 8, 14, 3, 45, 1.6, r)}"/>`,
  'missing-points': (r) => boardDiagram(r, [1, 6, 11, 20]),
  'empty-hand': (r) => `<path class="o-line" d="M15 42 C12 34 11 28 12 24 C13 21 16 21 17 24 L18 28 L18 12 C18 9.5 21.5 9.5 21.5 12 L21.5 24 L21.5 9 C21.5 6.5 25 6.5 25 9 L25 24 L25 11 C25 8.5 28.5 8.5 28.5 11 L28.5 25 C29.5 23 31 22.5 32.5 23 C34 26 33.5 30 32 34 C30 39 28 42 27 44"/>
      <path class="o-dark" d="M28.5 26 C31 25 33 27.5 31.5 30 L29 30 C28 29 28 27 28.5 26 Z"/>
      <path class="o-faint" d="M18.5 30 L28 30 M19 35 L29 35"/>`,
  severance: (r) => `<path class="o-line" d="${roughLine(6, 30, 20, 22, r, 0.2, 3)}"/>
      <path class="o-line" d="${roughLine(28, 18, 42, 10, r, 0.2, 3)}"/>
      <path class="o-dark" d="${roughCircle(6, 30, 2.6, r, 0.1, 8)}${roughCircle(42, 10, 2.6, r, 0.1, 8)}"/>
      <path class="o-line" d="M21 17 L25 24 M24 15 L28 22"/>
      <path class="o-faint" d="M20 22 L22 26 L25 21 L27 25 L28 18"/>`,
  fading: (r) => [0, 1, 2, 3, 4].map((i) => `<path class="${i < 2 ? 'o-line' : i < 4 ? 'o-faint' : 'o-faint ghost'}" d="${roughPoly(polygon(9 + i * 7.5, 24, 4.2, 3, -90), r, 0.2)}"/>`).join('')
    + `<path class="o-faint" d="${roughLine(5, 33, 43, 33, r, 0.15, 3)}" stroke-dasharray="1 ${2.2}"/>`,
  stillness: (r) => `<path class="o-line" d="${roughLine(10, 6, 38, 6, r, 0.2, 2)}"/>
      <path class="o-line" d="${roughLine(24, 6, 24, 33, r, 0.15, 2)}"/>
      <path class="o-dark" d="${roughCircle(24, 37, 5, r, 0.2, 12)}"/>
      <path class="o-faint" d="${roughArc(24, 6, 33, 55, 125, r, 0.2)}" stroke-dasharray="1 2"/>
      <path class="o-faint" d="${star(10, 40, 1.4)}${star(38, 40, 1.4)}"/>`,
  waning: (r) => {
    // A wave whose crests shrink as it travels.
    const wave = Array.from({ length: 8 }, (_, i) => {
      const amp = 12 * (1 - i / 8.5) * (i % 2 ? -1 : 1);
      const x = 5 + i * 5;
      return `C${(x + 1.4).toFixed(1)} ${(24 - amp).toFixed(1)} ${(x + 3.6).toFixed(1)} ${(24 - amp).toFixed(1)} ${(x + 5).toFixed(1)} 24`;
    }).join(' ');
    return `<path class="o-line" d="M5 24 ${wave}"/>
      <path class="o-faint" d="${roughLine(5, 24, 45, 24, r, 0.1, 3)}" stroke-dasharray="0.8 2.4"/>`;
  },
  'pale-stone': (r) => `<path class="o-line" d="${stoneShape(r, 24, 25, 15, 12)}"/>
      <path class="o-faint" d="${stoneShape(r, 24, 25, 10.5, 8)}"/>
      <path class="o-hatch" d="${hatch(12, 17, 10, 6, 35, 1.7, r)}"/>
      <path class="o-faint" d="${star(38, 9, 1.6)}"/>`,
  'dimmed-instrument': (r) => `<path class="o-line" d="${roughCircle(24, 24, 15, r, 0.25, 20)}"/>
      <path class="o-line thin" d="${roughCircle(24, 24, 10, r, 0.2, 16)}"/>
      <path class="o-line" d="${roughLine(24, 24, 33, 15, r, 0.1, 1)}"/>
      <path class="o-dark" d="${roughCircle(24, 24, 1.8, r, 0.1, 6)}"/>
      <path class="o-hatch" d="${hatch(9, 24, 30, 16, 60, 1.5, r)}"/>
      <path class="o-faint" d="${rays(r, 12, 15.5, 18)}"/>`,

  /* ───────────── Greater ───────────── */
  'broken-serpent': (r) => `<path class="o-line" d="${roughArc(24, 24, 15, 40, 320, r, 0.25)}"/>
      <path class="o-line thin" d="${roughArc(24, 24, 11.5, 45, 315, r, 0.2)}"/>
      <path class="o-dark" d="M37 15 C41 13 44 16 42 19 C40 21 37 20 35.5 18.5 Z"/>
      <path class="o-line" d="M38 32 L41.5 34.5 M38.5 29 L42 31"/>
      <path class="o-faint" d="${star(42, 7, 1.5)}"/>`,
  'great-silence': (r) => `<path class="o-line" d="M14 34 C14 22 17 11 24 11 C31 11 34 22 34 34 Z"/>
      <path class="o-line" d="${roughLine(11, 34, 37, 34, r, 0.15, 2)}"/>
      <path class="o-dark" d="${roughCircle(24, 37.5, 2.4, r, 0.1, 8)}"/>
      <path class="o-faint" d="${roughArc(24, 24, 19, 200, 340, r, 0.2)}" stroke-dasharray="1.2 2.4"/>
      <path class="o-faint" d="${roughArc(24, 24, 22, 205, 335, r, 0.2)}" stroke-dasharray="0.8 3"/>
      <path class="o-line" d="M24 11 L24 7.5"/>`,
  erasure: (r) => `<path class="o-dark" d="${stoneShape(r, 24, 25, 15, 12)}"/>
      <path class="o-line" d="M15 22 L20 27 L25 20 M27 24 L31 19"/>
      <path class="o-faint" d="M29 28 L33 24 M17 30 L20 31"/>
      <path class="o-hatch" d="${hatch(26, 17, 12, 14, 50, 1.4, r)}"/>`,
  'closed-eye': (r) => {
    const lashes = [-2, -1, 0, 1, 2].map((k) => {
      const x = 24 + k * 4.6;
      const y = 26.6 + Math.abs(k) * -0.8;
      return roughLine(x, y, x + k * 0.8, y + 4 - Math.abs(k) * 0.4, r, 0.15, 1);
    }).join('');
    return `<path class="o-line" d="${roughCircle(24, 24, 19, r, 0.3, 26)}"/>
      <path class="o-faint" d="${roughCircle(24, 24, 16, r, 0.25, 22)}"/>
      <path class="o-line" d="M11 24 C16 16.5 32 16.5 37 24"/>
      <path class="o-line" d="M11 24 C17 29 31 29 37 24"/>
      <path class="o-line" d="${lashes}"/>`;
  },
  'fixed-form': (r) => {
    const lines: string[] = [];
    for (let i = 0; i <= 4; i++) {
      lines.push(roughLine(8 + i * 8, 8, 8 + i * 8, 40, r, 0.12, 2));
      lines.push(roughLine(8, 8 + i * 8, 40, 8 + i * 8, r, 0.12, 2));
    }
    const knots = [[16, 16], [32, 16], [24, 24], [16, 32], [32, 32]].map(([x, y]) => roughPoly(polygon(x, y, 2.2, 4, 45), r, 0.1)).join('');
    return `<path class="o-line thin" d="${lines.join('')}"/><path class="o-dark" d="${knots}"/>`;
  },
  'false-geometry': (r) => `<path class="o-line" d="${roughPoly([{ x: 24, y: 8 }, { x: 40, y: 37 }], r, 0.3, false)}"/>
      <path class="o-line" d="${roughPoly([{ x: 24, y: 8 }, { x: 13, y: 28 }], r, 0.3, false)}"/>
      <path class="o-line" d="${roughPoly([{ x: 10.5, y: 34 }, { x: 7, y: 40.5 }, { x: 33, y: 41.5 }], r, 0.3, false)}"/>
      <path class="o-faint" d="${roughLine(13, 28, 10.5, 34, r, 0.2, 2)}" stroke-dasharray="1.4 2"/>
      <path class="o-faint" d="${roughArc(24, 8, 6, 60, 120, r, 0.1)}${roughArc(40, 37, 6, 190, 240, r, 0.1)}"/>`,
  unison: (r) => `<path class="o-line" d="${roughPoly(polygon(12, 14, 6, 3, -90), r, 0.2)}"/>
      <path class="o-line" d="${roughPoly(polygon(36, 14, 5.5, 4, 45), r, 0.2)}"/>
      <path class="o-line" d="${roughCircle(24, 36, 5.5, r, 0.2, 12)}"/>
      <path class="o-faint" d="M15 19 L22 24 M33 19 L26 24 M24 30 L24 26"/>
      <path class="o-dark" d="${roughCircle(24, 24, 2.6, r, 0.1, 8)}"/>`,
  'broken-circle': (r) => `<path class="o-line" d="${roughPoly([{ x: 8, y: 20 }, { x: 8, y: 8 }, { x: 40, y: 8 }, { x: 40, y: 40 }, { x: 20, y: 40 }], r, 0.3, false)}"/>
      <path class="o-line thin" d="${roughPoly([{ x: 14, y: 22 }, { x: 14, y: 14 }, { x: 34, y: 14 }, { x: 34, y: 34 }, { x: 22, y: 34 }], r, 0.25, false)}"/>
      <path class="o-faint" d="${roughLine(8, 25, 8, 40, r, 0.15, 2)}${roughLine(8, 40, 15, 40, r, 0.1, 1)}" stroke-dasharray="1 2.4"/>
      <path class="o-faint" d="${roughLine(5, 22, 11, 21, r, 0.1, 1)}${roughLine(16, 43, 19, 37, r, 0.1, 1)}"/>`,
  division: (r) => `<path class="o-faint" d="${roughLine(8, 10, 40, 10, r, 0.2, 3)}" stroke-dasharray="3 2.4"/>
      <path class="o-line" d="${roughLine(8, 24, 40, 24, r, 0.2, 3)}"/>
      <path class="o-faint" d="${roughLine(8, 38, 40, 38, r, 0.2, 3)}" stroke-dasharray="3 2.4"/>
      <path class="o-dark" d="${[8, 24, 40].map((x) => roughCircle(x, 24, 2.4, r, 0.1, 8)).join('')}"/>
      <path class="o-faint" d="${roughLine(24, 6, 24, 42, r, 0.1, 2)}" stroke-dasharray="0.8 2.6"/>`,
  extinguished: (r) => [11, 19, 29, 37].map((x, i) => `<path class="o-dark" d="${roughPoly([{ x: x - 2.6, y: 24 }, { x: x + 2.6, y: 24 }, { x: x + 2.8, y: 41 }, { x: x - 2.8, y: 41 }], r, 0.2)}"/>
      <path class="o-line" d="M${x} 24 L${x} 21"/>
      ${i === 2
        ? `<path class="o-line" d="M${x} 20 C${x + 2.6} 16 ${x + 1.2} 13 ${x} 10 C${x - 1.2} 13 ${x - 2.6} 16 ${x} 20 Z"/>`
        : `<path class="o-faint" d="M${x} 19.5 C${x - 2} 16.5 ${x + 2} 14 ${x} 11"/>`}`).join('')
    + `<path class="o-line" d="${roughLine(6, 42, 42, 42, r, 0.2, 3)}"/>`,

  /* ───────────── Final ───────────── */
  'black-sun': (r) => `<path class="o-faint" d="${rays(r, 16, 14.5, 21, C, C, 3)}"/>
      <path class="o-faint" d="${roughCircle(24, 24, 15.5, r, 0.3, 20)}"/>
      <path class="o-dark" d="${roughCircle(24, 24, 12.5, r, 0.25, 18)}"/>
      <path class="o-hatch" d="${hatch(17, 17, 14, 14, 45, 1.8, r)}"/>`,
  hollow: (r) => {
    const dots = Array.from({ length: 16 }, (_, i) => {
      const a = (i * 22.5 * Math.PI) / 180;
      return `M${(24 + Math.cos(a) * 9).toFixed(2)} ${(27 + Math.sin(a) * 9).toFixed(2)}h0.01`;
    }).join('');
    return `<path class="o-line" d="M10 14 C10 34 14 42 24 42 C34 42 38 34 38 14"/>
      <path class="o-line" d="${roughLine(7, 14, 41, 14, r, 0.15, 3)}"/>
      <path class="o-line thin" d="M18 14 L18 8 L30 8 L30 14"/>
      <path class="o-faint dots" d="${dots}"/>`;
  },
  unwritten: (r) => `<path class="o-line" d="${roughPoly([{ x: 9, y: 7 }, { x: 39, y: 7 }, { x: 39, y: 41 }, { x: 9, y: 41 }], r, 0.3)}"/>
      <path class="o-faint" d="${roughPoly([{ x: 13, y: 11 }, { x: 35, y: 11 }, { x: 35, y: 37 }, { x: 13, y: 37 }], r, 0.25)}"/>
      <path class="o-faint ghost" d="${roughCircle(24, 24, 6, r, 0.2, 12)}${roughLine(18, 24, 30, 24, r, 0.1, 1)}"/>
      <path class="o-dark" d="${[[9, 7], [39, 7], [39, 41], [9, 41]].map(([x, y]) => roughCircle(x, y, 1.6, r, 0.1, 6)).join('')}"/>`,
  'great-forgetting': (r) => `<path class="o-line" d="${roughPoly([{ x: 10, y: 5 }, { x: 38, y: 5 }, { x: 38, y: 43 }, { x: 10, y: 43 }], r, 0.25)}"/>
      ${[11, 16, 21, 26, 31, 36].map((y, i) => `<path class="${i < 2 ? 'o-line thin' : i < 4 ? 'o-faint' : 'o-faint ghost'}" d="${roughLine(14, y, i % 3 === 2 ? 26 : 34, y, r, 0.15, 3)}"/>`).join('')}
      <path class="o-faint" d="${roughCircle(30, 33, 3.4, r, 0.15, 10)}"/>`,
  vanishing: (r) => boardDiagram(r, [0, 2, 3, 5, 9, 13, 14, 17, 22], 17, [0]),
  'ninth-seal': (r) => {
    const seals = Array.from({ length: 9 }, (_, i) => {
      const col = i % 3;
      const row = Math.floor(i / 3);
      const x = 12 + col * 12;
      const y = 12 + row * 12;
      return `<path class="${i === 4 ? 'o-dark' : 'o-line thin'}" d="${roughCircle(x, y, 5.6, r, 0.15, 12)}"/>
        <path class="o-faint" d="${roughPoly(polygon(x, y, 3.2, 3 + (i % 4), -90 + i * 13), r, 0.1)}"/>`;
    }).join('');
    return seals;
  },
  unchanging: (r) => `<path class="o-dark" d="${roughPoly(polygon(24, 24, 17, 6, -90), r, 0.3)}"/>
      <path class="o-line" d="${roughPoly(polygon(24, 24, 17, 6, -90), r, 0.3)}"/>
      <path class="o-line thin" d="${polygon(24, 24, 17, 6, -90).map((p) => roughLine(24, 24, p.x, p.y, r, 0.1, 1)).join('')}"/>
      <path class="o-faint" d="${roughPoly(polygon(24, 24, 9, 6, -60), r, 0.2)}"/>`,
  eclipse: (r) => `<path class="o-line" d="${rays(r, 12, 14.5, 20.5, C, C, 2.5)}"/>
      <path class="o-line" d="${roughCircle(24, 24, 11.5, r, 0.3, 18)}"/>
      <path class="o-dark" d="${roughCircle(27, 22.5, 10.5, r, 0.25, 18)}"/>
      <path class="o-faint" d="${roughCircle(21, 26, 9, r, 0.2, 16)}"/>`,
  dissonance: (r) => {
    const staff = [12, 18, 24, 30, 36].map((y) => roughLine(5, y, 43, y, r, 0.15, 3)).join('');
    const notes = [[10, 27], [17, 15], [24, 33], [31, 9.5], [38, 30]].map(([x, y]) => `<path class="o-dark" d="${roughCircle(x, y, 2.3, r, 0.1, 7)}"/><path class="o-line" d="M${x + 2.2} ${y} L${x + 2.2} ${y - 8}"/>`).join('');
    return `<path class="o-faint" d="${staff}"/>${notes}<path class="o-line" d="M20 6 L22 42" stroke-dasharray="2 3"/>`;
  },
  'alchemists-folly': (r) => `<path class="o-line" d="M19 6 L29 6 M20.5 6 L20.5 16 C11 19 8 26 9 32 C10.5 39 16 42 24 42 C32 42 37.5 39 39 32 C40 26 37 19 27.5 16 L27.5 6"/>
      <path class="o-faint" d="M10.5 28 C18 26 30 30 37.5 27"/>
      <path class="o-dark" d="${roughCircle(19, 35, 2.8, r, 0.1, 8)}${roughCircle(26, 36.5, 2.8, r, 0.1, 8)}${roughCircle(31, 33, 2.4, r, 0.1, 8)}"/>
      <path class="o-faint" d="${star(38, 9, 1.6)}${star(9, 12, 1.2)}"/>`,
};

export function omenSign(id: OmenId, className = 'omen-sign'): string {
  return `<svg class="${className}" viewBox="0 0 48 48" aria-hidden="true">${DRAW[id](rand(hash(`omen${id}`)))}</svg>`;
}

/** The mark of an Omen not yet revealed: a ring of ash around a dot that will not quite settle. */
export function unknownSign(className = 'omen-sign unknown'): string {
  const r = rand(hash('omen-unknown'));
  return `<svg class="${className}" viewBox="0 0 48 48" aria-hidden="true">
    <path class="o-faint" d="${roughCircle(24, 24, 15, r, 0.4, 18)}" stroke-dasharray="2 2.6"/>
    <path class="o-line" d="M18.5 18 C18.5 12 29.5 12 29.5 18.5 C29.5 23 24 23 24 28"/>
    <path class="o-dark" d="${roughCircle(24, 34, 1.8, r, 0.1, 6)}"/>
  </svg>`;
}

/* ───────────── marks laid on the board ───────────── */

/** The eight Seals: each a distinct outline, so they read without color. */
const SEAL_SHAPE: Record<SealKind, (r: Rand) => string> = {
  crimson: (r) => roughPoly(polygon(0, 0, 4.2, 3, -90), r, 0.1),
  azure: (r) => roughPoly(polygon(0, 0, 4, 4, 45), r, 0.1),
  jade: (r) => roughPoly(polygon(0, 0, 4, 5, -90), r, 0.1),
  harmonic: (r) => `${roughCircle(-1.4, 0, 2.6, r, 0.08, 8)}${roughCircle(1.4, 0, 2.6, r, 0.08, 8)}`,
  royal: () => 'M-4 2.6 L-4 -1 L-2 1 L0 -3 L2 1 L4 -1 L4 2.6 Z',
  ancient: (r) => `${roughArc(0, 0, 3.6, 20, 340, r, 0.08)}M3.4 -1.2 L4.6 0.6 L2.4 0.8`,
  celestial: () => 'M0 -4.4 L1.1 -1.1 L4.4 0 L1.1 1.1 L0 4.4 L-1.1 1.1 L-4.4 0 L-1.1 -1.1 Z',
  resonant: (r) => `${roughCircle(0, 0, 1.3, r, 0.05, 6)}${roughArc(0, 0, 3, 210, 330, r, 0.05)}${roughArc(0, 0, 3, 30, 150, r, 0.05)}${roughArc(0, 0, 4.6, 220, 320, r, 0.05)}${roughArc(0, 0, 4.6, 40, 140, r, 0.05)}`,
};

export function sealGlyph(kind: SealKind, x: number, y: number, open = false, className = 'seal-glyph'): string {
  const r = rand(hash(`seal${kind}`));
  return `<g class="${className} ${kind}${open ? ' open' : ''}" transform="translate(${x.toFixed(2)} ${y.toFixed(2)})"><path d="${SEAL_SHAPE[kind](r)}"/></g>`;
}

/** A Seal glyph on its own, for tooltips and the Workshop notice. */
export function sealIcon(kind: SealKind): string {
  return `<svg class="seal-icon" viewBox="-6 -6 12 12" aria-hidden="true">${sealGlyph(kind, 0, 0)}</svg>`;
}

/** One point's Affliction, drawn in the face's 100-unit space. */
export function afflictionMark(kind: AfflictionKind | 'vanished', x: number, y: number, state: { open?: boolean; cracked?: boolean; closed?: boolean; pending?: boolean } = {}, seed = 1): string {
  const r = rand(hash(`aff${kind}${seed}`));
  if (kind === 'sealed' || kind === 'vanished') {
    return `<g class="aff ${kind}"><path class="wax" d="${roughCircle(x, y, 3.3, r, 0.25, 11)}"/><path class="cut" d="M${x - 1.8} ${y - 1.8} L${x + 1.8} ${y + 1.8} M${x + 1.8} ${y - 1.8} L${x - 1.8} ${y + 1.8}"/></g>`;
  }
  if (kind === 'dormant') {
    return `<g class="aff dormant"><path class="ring" d="${roughCircle(x, y, 4.6, r, 0.15, 14)}" stroke-dasharray="0.6 1.4"/></g>`;
  }
  if (kind === 'binding') {
    const loops = [0, 90, 180, 270].map((deg) => {
      const a = ((deg + 45) * Math.PI) / 180;
      return roughCircle(x + Math.cos(a) * 4.4, y + Math.sin(a) * 4.4, 1, r, 0.05, 6);
    }).join('');
    return `<g class="aff binding"><path class="ring" d="${roughCircle(x, y, 4.4, r, 0.12, 14)}"/><path class="knot" d="${loops}"/></g>`;
  }
  if (kind === 'insulated') {
    return `<g class="aff insulated"><path class="ring" d="${roughArc(x, y, 4.4, 20, 160, r, 0.08)}${roughArc(x, y, 4.4, 200, 340, r, 0.08)}"/><path class="ring faint" d="${roughArc(x, y, 5.6, 30, 150, r, 0.08)}${roughArc(x, y, 5.6, 210, 330, r, 0.08)}"/></g>`;
  }
  if (kind === 'fracture') {
    const crack = `M${x - 3.8} ${y - 2.6} L${x - 1.6} ${y - 0.6} L${x - 2.4} ${y + 1.4} L${x + 0.6} ${y + 2.2} L${x + 3.6} ${y + 3.4} M${x - 1.6} ${y - 0.6} L${x + 1.4} ${y - 2.8}`;
    if (state.closed) return `<g class="aff fracture closed"><path class="wax" d="${roughCircle(x, y, 3.3, r, 0.25, 11)}"/><path class="crack" d="${crack}"/></g>`;
    return `<g class="aff fracture${state.cracked ? ' cracked' : ''}"><path class="crack" d="${crack}"/></g>`;
  }
  if (kind === 'unstable') {
    const tri = (deg: number) => roughPoly(polygon(x, y, 4.4, 3, deg), r, 0.08);
    const cls = state.closed ? ' closed' : state.pending ? ' pending' : '';
    return `<g class="aff unstable${cls}"><path class="tri a" d="${tri(-90)}"/><path class="tri b" d="${tri(90)}"/>${state.closed ? `<path class="wax" d="${roughCircle(x, y, 2.6, r, 0.2, 9)}"/>` : ''}</g>`;
  }
  return '';
}

/** A severed connection: the groove interrupted by two ash bars, unlike the Fractured board's old breaks. */
export function severanceMark(ax: number, ay: number, bx: number, by: number, seed = 1): string {
  const r = rand(hash(`sev${seed}`));
  const mx = (ax + bx) / 2;
  const my = (ay + by) / 2;
  const len = Math.hypot(bx - ax, by - ay) || 1;
  const ux = (bx - ax) / len;
  const uy = (by - ay) / len;
  const nx = -uy;
  const ny = ux;
  const bar = (offset: number) => {
    const cx = mx + ux * offset;
    const cy = my + uy * offset;
    return roughLine(cx - nx * 2.4, cy - ny * 2.4, cx + nx * 2.4, cy + ny * 2.4, r, 0.08, 1);
  };
  const gap = `M${(mx - ux * 1.2).toFixed(2)} ${(my - uy * 1.2).toFixed(2)} L${(mx + ux * 1.2).toFixed(2)} ${(my + uy * 1.2).toFixed(2)}`;
  return `<g class="aff severance"><path class="gap" d="${gap}"/><path class="bars" d="${bar(-1.3)}${bar(1.3)}"/></g>`;
}
