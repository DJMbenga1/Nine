/**
 * How the engraved edition prints a painted color. A plate has no colors to spend: it has paper, ink,
 * and lines whose weight makes tone. So each painted color is read for how dark it is and what hue it
 * is, and printed as one of three things:
 *
 * - paper, if it is pale;
 * - ink, if it is nearly black;
 * - lines, otherwise, as heavy as the color is dark, and laid in the hatching an engraver uses for its
 *   tincture, the old convention for printing heraldry without color: red upright (gules), blue level
 *   (azure), green slanting down to the right (vert), purple slanting down to the left (purpure), gold
 *   in dots (or). Browns and greys have no tincture of their own; browns are cut level like wood and
 *   greys upright like a wall.
 *
 * Pure functions only: the page work is in ./svg.ts and ./css.ts.
 */

/** The leaf, the plate mark's paper, the printing ink, the margin hand, and red for rubrics. */
export const LEAF = '#efe5ca';
export const MARK = '#e9ddbf';
export const PRINT = '#1d1610';
export const HAND = '#5a3d26';
export const RUBRIC = '#93321f';

export type Hatch = 'pale' | 'fess' | 'bend' | 'sinister' | 'dots';
export const HATCHES: readonly Hatch[] = ['pale', 'fess', 'bend', 'sinister', 'dots'];

/** Tone in ten steps, 0 the faintest lines and 9 nearly solid. */
export const TONES = 10;

export interface Rgba { r: number; g: number; b: number; a: number }

/**
 * The stones' colors are what a player reads the game by, so they are the one thing laid in by hand:
 * a wash of pigment under the tincture's hatching, as a colorist laid watercolor over a printed plate.
 */
export type Tint = 'red' | 'blue' | 'green' | 'prismatic';
export const TINTS: readonly Tint[] = ['red', 'blue', 'green', 'prismatic'];
/** The washes, and the deeper pigment the same colorist used for a line or a letter. */
export const PIGMENT: Record<Tint, string> = { red: '#c4492d', blue: '#3f6c9b', green: '#3f8268', prismatic: '#d2aa4d' };
export const PIGMENT_LINE: Record<Tint, string> = { red: '#a8361f', blue: '#2c5585', green: '#2b6a52', prismatic: '#9a7424' };
/** The painted edition's inks for the stones, which a wash replaces. */
export const STONE_PAINT: Record<Tint, string> = { red: '#8e2c22', blue: '#24466f', green: '#2f6b57', prismatic: '#ecd08a' };
const TINT_HATCH: Record<Tint, Hatch> = { red: 'pale', blue: 'fess', green: 'bend', prismatic: 'dots' };

export type Cut =
  | { kind: 'none' }
  | { kind: 'solid'; color: string; alpha: number }
  | { kind: 'lines'; hatch: Hatch; tone: number; clear: boolean; tint?: Tint };

const NAMED: Record<string, string> = {
  black: '#000000', white: '#ffffff', red: '#ff0000', blue: '#0000ff', green: '#008000', gray: '#808080', grey: '#808080',
  gold: '#ffd700', silver: '#c0c0c0', yellow: '#ffff00', orange: '#ffa500', brown: '#a52a2a', purple: '#800080',
};

/** A color as CSS or SVG writes it, or null for none, transparent, currentColor and references. */
export function parseColor(raw: string | null | undefined): Rgba | null {
  if (!raw) return null;
  const s = raw.trim().toLowerCase();
  if (!s || s === 'none' || s === 'transparent' || s === 'currentcolor' || s === 'inherit' || s.startsWith('url(') || s.startsWith('var(')) return null;
  const hex = NAMED[s] ?? s;
  if (hex.startsWith('#')) {
    let h = hex.slice(1);
    if (h.length === 3 || h.length === 4) h = h.split('').map((c) => c + c).join('');
    if (!/^[0-9a-f]{6}([0-9a-f]{2})?$/.test(h)) return null;
    const n = parseInt(h.slice(0, 6), 16);
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255, a: h.length === 8 ? parseInt(h.slice(6), 16) / 255 : 1 };
  }
  const m = /^rgba?\(([^)]*)\)$/.exec(s);
  if (m) {
    const parts = m[1].split(/[\s,/]+/).filter(Boolean);
    if (parts.length < 3) return null;
    const ch = (p: string) => (p.endsWith('%') ? (parseFloat(p) * 255) / 100 : parseFloat(p));
    const al = parts[3] === undefined ? 1 : parts[3].endsWith('%') ? parseFloat(parts[3]) / 100 : parseFloat(parts[3]);
    const out = { r: ch(parts[0]), g: ch(parts[1]), b: ch(parts[2]), a: al };
    return [out.r, out.g, out.b, out.a].some((v) => Number.isNaN(v)) ? null : out;
  }
  return null;
}

/** How light a color looks, 0 to 1. */
export function lightness(c: Rgba): number {
  return (0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b) / 255;
}

/** Hue in degrees and saturation, 0 to 1. */
export function hueSat(c: Rgba): { h: number; s: number; l: number } {
  const r = c.r / 255;
  const g = c.g / 255;
  const b = c.b / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  if (d < 1e-6) return { h: 0, s: 0, l };
  const s = d / (1 - Math.abs(2 * l - 1));
  let h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h *= 60;
  if (h < 0) h += 360;
  return { h, s: Math.min(1, s), l };
}

/** The hatching a color is cut in. */
export function tinctureOf(c: Rgba): Hatch {
  const { h, s, l } = hueSat(c);
  if (s < 0.16 || (l < 0.16 && s < 0.4)) return 'pale';
  if (h < 14 || h >= 335) return 'pale';
  if (h < 44) return l > 0.42 && s > 0.42 ? 'dots' : 'fess';
  if (h < 70) return 'dots';
  if (h < 190) return 'bend';
  if (h < 258) return 'fess';
  return 'sinister';
}

/** A color's tone as lines: 0 (bare paper) to 1 (solid), from how dark it is. */
export function toneOf(c: Rgba): number {
  // Eased, so the middle tones of the painting print lighter than they were painted: a plate is mostly
  // paper, and its darks are kept for what is meant to be dark.
  const t = Math.max(0, Math.min(1, (0.74 - lightness(c)) / 0.62));
  return 0.8 * t ** 1.5;
}

/**
 * How dark a painted color must be to be printed as solid ink: as dark as the printing ink itself
 * (PRINT is 0.090). A part already drawn in ink, or in currentColor on a page whose lettering is set in
 * ink, prints solid, as the painted lacquer does.
 */
const INK_DARK = 0.095;

const step = (t: number) => Math.max(0, Math.min(TONES - 1, Math.round(t * TONES - 0.5)));

/** A painted fill, printed. `alpha` is any opacity laid on it besides its own. */
export function cutFill(c: Rgba, alpha = 1): Cut {
  const a = c.a * alpha;
  if (a < 0.06) return { kind: 'none' };
  const y = lightness(c);
  if (a < 0.94) {
    // A wash laid over something: a dark one is a shadow, printed as clear lines over what is beneath;
    // a pale one is a veil of paper.
    if (y >= 0.5) return { kind: 'solid', color: LEAF, alpha: Math.min(0.9, a) };
    const t = a * (1 - y);
    if (t < 0.08) return { kind: 'none' };
    return { kind: 'lines', hatch: y < 0.12 ? 'sinister' : tinctureOf(c), tone: step(t), clear: true };
  }
  if (y > 0.73) return { kind: 'solid', color: LEAF, alpha: 1 };
  if (y < INK_DARK) return { kind: 'solid', color: PRINT, alpha: 1 };
  return { kind: 'lines', hatch: tinctureOf(c), tone: step(toneOf(c)), clear: false };
}

/** A stone's color, printed: its wash, under light lines of its tincture. */
export function cutTint(tint: Tint): Cut {
  return { kind: 'lines', hatch: TINT_HATCH[tint], tone: tint === 'prismatic' ? 3 : 2, clear: false, tint };
}

/** The stones' painted inks, read once. */
let stonePaints: [Tint, Rgba][] | null = null;

/** Which stone's color this painted color is, if it is one of them. */
export function stoneTintOf(c: Rgba): Tint | null {
  stonePaints ??= TINTS.map((t) => [t, parseColor(STONE_PAINT[t])!]);
  for (const [t, p] of stonePaints) {
    if (Math.abs(p.r - c.r) + Math.abs(p.g - c.g) + Math.abs(p.b - c.b) < 18) return t;
  }
  return null;
}

/** A painted line, printed: ink, or paper where it was a highlight. */
export function cutStroke(c: Rgba, alpha = 1): Cut {
  const a = c.a * alpha;
  if (a < 0.06) return { kind: 'none' };
  return { kind: 'solid', color: lightness(c) >= 0.64 ? MARK : PRINT, alpha: a };
}

/** Painted lettering, printed: ink, or paper where it was pale lettering on something dark. */
export function cutText(c: Rgba, alpha = 1): Cut {
  const a = c.a * alpha;
  if (a < 0.06) return { kind: 'none' };
  return { kind: 'solid', color: lightness(c) >= 0.62 ? MARK : PRINT, alpha: a };
}

/** Lettering set on a page in CSS: always ink, with red kept for rubrics. */
export function cutCssText(c: Rgba): string {
  const { h, s } = hueSat(c);
  const red = (h < 18 || h > 340) && s > 0.45 && lightness(c) < 0.55;
  return withAlpha(red ? RUBRIC : PRINT, c.a);
}

export function withAlpha(hex: string, a: number): string {
  if (a >= 0.999) return hex;
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${Math.round(a * 1000) / 1000})`;
}

/** The name a set of lines goes by, for patterns and the custom properties that point at them. */
export function token(cut: Extract<Cut, { kind: 'lines' }>): string {
  return `${cut.hatch}-${cut.tone}${cut.clear ? '-c' : ''}${cut.tint ? `-${cut.tint}` : ''}`;
}

/** The angle the lines are cut at, as a rotation of upright lines. */
export const ROTATE: Record<Hatch, number> = { pale: 0, fess: 90, bend: -45, sinister: 45, dots: 0 };

/** The step between lines, in the drawing's own units, for a drawing shown at `scale` pixels a unit. */
export function gapIndex(scale: number, px = 3.2): number {
  const g = px / Math.max(1e-3, scale);
  return Math.max(-12, Math.min(40, Math.round(Math.log2(g) * 4)));
}
export const gapOf = (index: number) => 2 ** (index / 4);

/**
 * A pattern for a set of lines at a given step: paper behind (unless the lines are clear, laid over
 * something), a wash over the paper for a stone's color, then the lines, as wide as the tone asks.
 */
export function patternMarkup(id: string, hatch: Hatch, tone: number, clear: boolean, gi: number, tint?: Tint): string {
  const gap = gapOf(gi);
  const t = (tone + 1) / TONES;
  const f = (n: number) => (Math.round(n * 1000) / 1000).toString();
  const wash = (size: number) => (tint ? `<rect x="-1" y="-1" width="${f(size + 2)}" height="${f(size + 2)}" fill="${PIGMENT[tint]}" fill-opacity="0.78"/>` : '');
  if (hatch === 'dots') {
    const cell = gap * 1.15;
    const rad = cell * 0.36 * Math.sqrt(t);
    return `<pattern id="${id}" patternUnits="userSpaceOnUse" width="${f(cell)}" height="${f(cell)}">${clear ? '' : `<rect width="${f(cell)}" height="${f(cell)}" fill="${MARK}"/>`}${wash(cell)}<circle cx="${f(cell * 0.25)}" cy="${f(cell * 0.25)}" r="${f(rad)}" fill="${PRINT}"/><circle cx="${f(cell * 0.75)}" cy="${f(cell * 0.75)}" r="${f(rad)}" fill="${PRINT}"/></pattern>`;
  }
  // Lines from a hair to a little over half the step: the darkest lines still leave paper between them.
  const w = gap * (0.08 + 0.56 * t);
  const rot = ROTATE[hatch];
  return `<pattern id="${id}" patternUnits="userSpaceOnUse" width="${f(gap)}" height="${f(gap)}"${rot ? ` patternTransform="rotate(${rot})"` : ''}>${clear ? '' : `<rect x="-1" y="-1" width="${f(gap + 2)}" height="${f(gap + 2)}" fill="${MARK}"/>`}${wash(gap)}<rect x="${f((gap - w) / 2)}" y="-1" width="${f(w)}" height="${f(gap + 2)}" fill="${PRINT}"/></pattern>`;
}

export const patternId = (cut: Extract<Cut, { kind: 'lines' }>, gi: number) => `eg-${token(cut)}-g${gi < 0 ? `m${-gi}` : gi}`;
