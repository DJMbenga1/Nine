import { rand, type Pt, type Rand } from '../rough';
import { EVEN, arcPts, curve, dots, fill, inEllipse, inPoly, lines, n2, pen, poly, pt, smooth, solid, stipple, toneLines, unique } from '../ink';
import { sub } from '../motifs';
import { HAND_INK, PIGMENT as PLATE_PIGMENT, PRINT, marginNote } from '../plates/frame';

/**
 * The engraved edition's drawing kit: the vocabulary every engraved screen is drawn in, so the study,
 * the table, the Workshop and the Omens read as leaves of one book. It is the prototype's
 * (concepts/plate-world.ts), made into parts the game's own drawings can share.
 *
 * The rules of the style, which every drawing made with this kit keeps:
 *
 * - The paper is the leaf (LEAF), and the plate's impression a shade deeper (MARK). Nothing is white.
 * - Everything printed is in one ink (PRINT), a warm black. There is no grey: a tone is made of lines,
 *   dots or hatching, whose spacing and weight say how dark it is.
 * - Lines follow form: level for still things (walls, water, a table top), upright for standing ones,
 *   slanting for shadow, which falls down and to the right, away from a light above and to the left.
 * - Color is laid by hand, after printing, in a thin wash under the lines (PIGMENT), and only where play
 *   needs it (a stone's color) or where one touch makes the picture (a crocodile's green, a flame).
 * - A stone's color is also cut in its heraldic hatching, so it can be told without color: red upright
 *   (gules), blue level (azure), green slanting down to the right (vert), gold in dots (or).
 * - Lettering is set type (IM Fell, EB Garamond, Bodoni for figures) in ink; notes in the margin are in
 *   a brown hand (Caveat, HAND), sometimes with a word struck out.
 * - No filters, blurs, gradients, glows or drop shadows. A shadow is hatching.
 *
 * Every drawing the engraved edition makes goes out through `plate()`, which marks it `data-engraved`
 * so the automatic press (../engrave) leaves it as drawn.
 */

export const LEAF = '#efe5ca';
export const MARK = '#e9ddbf';
export { PRINT };
export const HAND = HAND_INK;
export const RUBRIC = '#93321f';
/** The washes a colorist laid on: thin, under the lines. */
export const PIGMENT = PLATE_PIGMENT;
/** The plate mark: the faint brown edge the copper's bevel presses into the paper. */
export const PLATE_EDGE = '#b9a274';

export const FONT = {
  fell: "'IM Fell English', serif",
  fellSc: "'IM Fell English SC', serif",
  garamond: "'EB Garamond', serif",
  bodoni: "'Bodoni Moda', serif",
  hand: "'Caveat', cursive",
  gothic: "'Grenze Gotisch', serif",
} as const;

export { marginNote, sub };

/* ───────────── the drawing ───────────── */

export interface PlateOptions {
  className?: string;
  /** Accessible name; without one the drawing is hidden from assistive technology. */
  label?: string;
  /** Extra attributes, written as given. */
  attrs?: string;
  preserve?: string;
}

/**
 * An engraved drawing: an SVG marked as already engraved, drawn in PRINT unless a part says
 * otherwise, with its `§` ids made unique so two copies on a page never share a clip.
 */
export function plate(w: number, h: number, body: string, o: PlateOptions = {}): string {
  const aria = o.label ? `role="img" aria-label="${esc(o.label)}"` : 'aria-hidden="true"';
  return unique(`<svg${o.className ? ` class="${o.className}"` : ''} viewBox="0 0 ${n2(w)} ${n2(h)}"${o.preserve ? ` preserveAspectRatio="${o.preserve}"` : ''} ${aria} data-engraved="" color="${PRINT}"${o.attrs ? ` ${o.attrs}` : ''}>${body}</svg>`);
}

/* ───────────── type ───────────── */

export function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export interface TextOpts {
  size?: number;
  font?: string;
  anchor?: 'start' | 'middle' | 'end';
  italic?: boolean;
  fill?: string;
  /** Letter spacing, in units. */
  ls?: number;
  weight?: number;
  /** A clearing of paper this wide round the letters, where they are set across lines. */
  knock?: number;
  opacity?: number;
  className?: string;
}

/** A line of set type. */
export function txt(x: number, y: number, s: string, o: TextOpts = {}): string {
  const knock = o.knock ? ` stroke="${MARK}" stroke-width="${o.knock}" paint-order="stroke" stroke-linejoin="round"` : '';
  return `<text${o.className ? ` class="${o.className}"` : ''} x="${n2(x)}" y="${n2(y)}" font-family="${o.font ?? FONT.fell}" font-size="${n2(o.size ?? 6)}"${o.anchor ? ` text-anchor="${o.anchor}"` : ''}${o.italic ? ' font-style="italic"' : ''}${o.ls ? ` letter-spacing="${o.ls}"` : ''}${o.weight ? ` font-weight="${o.weight}"` : ''}${o.opacity ? ` opacity="${o.opacity}"` : ''} fill="${o.fill ?? PRINT}"${knock}>${esc(s)}</text>`;
}

/** Several lines of set type, broken at about `chars` letters a line. Returns the markup and the last line's baseline. */
export function para(x: number, y: number, s: string, chars: number, o: TextOpts & { lead?: number } = {}): { svg: string; end: number } {
  const rows: string[] = [];
  let row = '';
  for (const w of s.split(' ')) {
    if ((row + ' ' + w).trim().length > chars) { rows.push(row.trim()); row = w; } else row += ' ' + w;
  }
  if (row.trim()) rows.push(row.trim());
  const lead = o.lead ?? (o.size ?? 6) * 1.32;
  return { svg: rows.map((t, i) => txt(x, y + i * lead, t, o)).join(''), end: y + (rows.length - 1) * lead };
}

/** A small caption by a panel's corner, the way a figure is numbered: "Fig. 3." */
export const figLabel = (x: number, y: number, n: string, size = 4.6, anchor: 'start' | 'middle' | 'end' = 'end') => txt(x, y, `Fig. ${n}.`, { italic: true, size, anchor });

/* ───────────── rules and slips ───────────── */

/** A ruled box: one rule, or a heavy rule with a fine one inside it, the way plates are bordered. */
export function ruled(x: number, y: number, w: number, h: number, o: { double?: boolean; fill?: string; width?: number; inset?: number } = {}): string {
  let out = `<rect x="${n2(x)}" y="${n2(y)}" width="${n2(w)}" height="${n2(h)}" fill="${o.fill ?? 'none'}" stroke="${PRINT}" stroke-width="${o.width ?? 0.7}"/>`;
  const k = o.inset ?? 1.7;
  if (o.double) out += `<rect x="${n2(x + k)}" y="${n2(y + k)}" width="${n2(w - 2 * k)}" height="${n2(h - 2 * k)}" fill="none" stroke="${PRINT}" stroke-width="${n2((o.width ?? 0.7) * 0.42)}"/>`;
  return out;
}

/** A shadow laid in hatching under and to the right of a box, so it stands off the page like a raised slip. */
export function hatchShadow(x: number, y: number, w: number, h: number, r: Rand, off = 1.6, gap = 0.62, weight = 0.28): string {
  const inside = (px: number, py: number) => px > x + off && px < x + w + off && py > y + off && py < y + h + off && !(px < x + w && py < y + h);
  return lines(fill(inside, [x, y, w + off + 1, h + off + 1], 45, gap, { r }), weight, PRINT);
}

/** A diamond, the printer's ornament at either end of a slip. */
export const diamond = (x: number, y: number, s = 1.1) => `<path d="M${n2(x)} ${n2(y - s)}l${n2(s)} ${n2(s)}l${n2(-s)} ${n2(s)}l${n2(-s)} ${n2(-s)}z" fill="${PRINT}"/>`;

/** A key on the page: a printed slip, ruled twice, raised off the leaf by a hatched shadow. */
export function slip(x: number, y: number, w: number, h: number, label: string, r: Rand, o: { size?: number; price?: string; primary?: boolean; fist?: boolean } = {}): string {
  const size = o.size ?? h * 0.42;
  let out = hatchShadow(x, y, w, h, r);
  out += ruled(x, y, w, h, { double: true, fill: MARK, width: o.primary ? 1.1 : 0.7 });
  const cy = y + h / 2 + size * 0.34;
  out += diamond(x + 4.2, y + h / 2) + diamond(x + w - 4.2, y + h / 2);
  if (o.price) {
    out += txt(x + 8, cy, label, { font: FONT.fellSc, size, ls: 0.4 });
    out += txt(x + w - 8, cy + size * 0.06, o.price, { font: FONT.bodoni, size: size * 1.25, anchor: 'end', weight: 500 });
  } else out += txt(x + w / 2, cy, label, { font: FONT.fellSc, size, anchor: 'middle', ls: 0.4 });
  if (o.fist) out += manicule(x - 3, y + h / 2, h * 0.62, r);
  return out;
}

/** A printer's fist (manicule), pointing right (or left, flipped), `s` long, its fingertip at (x, y). */
export function manicule(x: number, y: number, s: number, r: Rand, flip = false): string {
  const P = (u: number, v: number) => pt(x + (flip ? -u : u) * s, y + v * s);
  const hand = [P(-0.95, -0.3), P(-0.5, -0.36), P(-0.22, -0.24), P(0.74, -0.22), P(0.84, -0.13), P(0.74, -0.04), P(-0.12, -0.04), P(-0.1, 0.06), P(-0.2, 0.14), P(-0.3, 0.17), P(-0.34, 0.25), P(-0.52, 0.3), P(-0.95, 0.3)];
  const cuff = [P(-1.28, -0.38), P(-0.97, -0.38), P(-0.97, 0.38), P(-1.28, 0.38)];
  let out = `<path d="${poly(hand, true)}" fill="${MARK}"/>`;
  out += lines(fill(inPoly(hand), [x - s * 1.3, y - s * 0.5, s * 2.6, s], 30, Math.max(0.45, s * 0.12), { r, keep: (_px, py) => py > y - s * 0.05 }), Math.max(0.18, s * 0.025), PRINT);
  out += solid(pen([...hand, hand[0]], Math.max(0.35, s * 0.06), { profile: EVEN, straight: true, min: 0.7, r }), PRINT);
  out += solid(poly(cuff, true), PRINT);
  out += lines(curve([P(-0.6, -0.33), P(-0.42, -0.18), P(-0.22, -0.08)]), Math.max(0.22, s * 0.035), PRINT);
  out += lines(`M${n2(P(-0.3, 0.06).x)} ${n2(P(-0.3, 0.06).y)}L${n2(P(-0.55, 0.08).x)} ${n2(P(-0.55, 0.08).y)}M${n2(P(-0.45, 0.19).x)} ${n2(P(-0.45, 0.19).y)}L${n2(P(-0.7, 0.2).x)} ${n2(P(-0.7, 0.2).y)}`, Math.max(0.2, s * 0.03), PRINT);
  return out;
}

/** Brown spots where the paper has aged: a few only, mostly near the edges of a `w` × `h` leaf. */
export function foxing(r: Rand, w: number, h: number, count = 6): string {
  let d = '';
  for (let i = 0; i < count; i++) {
    const edge = r() < 0.7;
    const x = edge ? (r() < 0.5 ? 2 + r() * 9 : w - 2 - r() * 9) : 20 + r() * (w - 40);
    const y = 6 + r() * (h - 12);
    d += stipple(x, y, 1.4 + r() * 2.4, 1.2 + r() * 2.4, 6 + Math.floor(r() * 9), r, 1.8);
  }
  return dots(d, 0.6, '#a9824f', ' opacity="0.35"');
}

/* ───────────── leaves ───────────── */

/** The paper a whole plate is printed on, `w` × `h`: the leaf and its spots, the plate's impression with its mark, and the light along the bevel. */
export function leafPaper(r: Rand, w = 480, h = 300): string {
  return `<rect width="${w}" height="${h}" fill="${LEAF}"/>${foxing(r, w, h)}`
    + `<rect x="4.5" y="4.5" width="${w - 9}" height="${h - 9}" rx="3" fill="${MARK}" stroke="${PLATE_EDGE}" stroke-width="0.55"/>`
    + `<path d="M5.7 ${h - 6}V7.4Q5.7 5.7 7.4 5.7H${w - 6}" fill="none" stroke="#f8f1de" stroke-width="0.7" opacity="0.9"/>`;
}

/** A plate's number, at the head of the leaf on the right: "Pl. II." */
export const plateNumber = (n: string, w = 480) => txt(w - 14, 13.4, n, { italic: true, size: 6.2, anchor: 'end' });

/** A whole plate on its leaf, as one drawing: the paper (spotted from `r`), the picture, the plate's number and the note at its foot. */
export function plateLeaf(className: string, number: string, body: string, foot: string, r: Rand, w = 480, h = 300): string {
  return plate(w, h, `${leafPaper(r, w, h)}<g color="${PRINT}">${body}</g>${plateNumber(number, w)}${foot}`, { className, preserve: 'none' });
}

/**
 * A loose leaf laid on a plate, `w` × `h` at (x, y): its shadow cut in hatching (from `r`), the paper,
 * `count` spots of age (from `spots`), and a heavy rule with a fine one inside it.
 */
export function looseLeaf(x: number, y: number, w: number, h: number, r: Rand, spots: Rand, count = 5): string {
  const at = x || y ? ` x="${x}" y="${y}"` : '';
  const age = foxing(spots, w, h, count);
  return hatchShadow(x, y, w, h, r, 2.2)
    + `<rect${at} width="${w}" height="${h}" fill="${MARK}"/>`
    + (at ? `<g transform="translate(${x} ${y})">${age}</g>` : age)
    + ruled(x, y, w, h, { width: 0.8 })
    + ruled(x + 3, y + 3, w - 6, h - 6, { width: 0.3 });
}

/** A book open across a leaf `h` high: the gutter down the middle at `g`, darkening into the fold. */
export function openBook(g: number, r: Rand, h = 300): string {
  return toneLines([g - 22, 8, 44, h - 16], 90, 1.3, (x) => 0.38 * (1 - smooth(0, 20, Math.abs(x - g))), { r: sub(r) })
    + lines(`M${g} 8V${h - 8}`, 0.6, PRINT);
}

/**
 * The tissue guard bound in beside a plate tipped into a book, lying over the `side` of the plate the
 * gutter is on: thin paper, its free edge at `at` of the plate's width, bowed `bow` and lifted, curling
 * back along the top, and the edge's shadow on the plate in a few short lines.
 */
export function tissueGuard(box: { x: number; y: number; w: number; h: number }, side: 'left' | 'right', r: Rand, o: { at: number; bow: number }): string {
  const { x, y, w, h } = box;
  const k = side === 'left' ? 1 : -1;
  const free = x + w * o.at;
  const edge = (t: number) => pt(k > 0 ? free + Math.sin(t * Math.PI) * o.bow + t * 4 : free - Math.sin(t * Math.PI) * o.bow - t * 4, y - 2 + t * (h + 4));
  const bound = side === 'left' ? x - 3 : x + w + 3;
  const tissue: Pt[] = [pt(bound, y - 2), ...Array.from({ length: 13 }, (_, i) => edge(i / 12)), pt(bound, y + h + 2)];
  let out = `<path d="${poly(tissue, true)}" fill="#f6efdc" opacity="0.74"/>`;
  // Its free edge, turned back on itself along the top: the underside shows, a little darker.
  const curl: Pt[] = [edge(0), pt(edge(0).x + k * 14, y - 2), edge(0.16)];
  out += `<path d="${poly(curl, true)}" fill="#f8f2e2"/>` + toneLines([edge(0).x - (k > 0 ? 2 : 18), y - 3, 20, h * 0.2], 90 - k * 30, 1, (px, py) => (inPoly(curl)(px, py) ? 0.22 : 0), { r: sub(r) });
  out += lines(poly([...curl, curl[0]]), 0.4, PRINT, ' opacity="0.7"');
  out += lines(poly(Array.from({ length: 13 }, (_, i) => edge(i / 12))), 0.4, PRINT, ' opacity="0.5"');
  // The edge's shadow on the plate, on the side away from the gutter.
  const shade = (px: number, py: number) => { const e = edge((py - y + 2) / (h + 4)); return k > 0 ? px > e.x && px < e.x + 2.2 : px < e.x && px > e.x - 2.2; };
  out += lines(fill(shade, [k > 0 ? free : free - 16, y, 16, h], 90 - k * 10, 0.9, { r }), 0.3, PRINT, ' opacity="0.5"');
  return out;
}

/* ───────────── stones ───────────── */

/** The four stones' tinctures. Gold is the prismatic stone's own (or): it counts as every color. */
export type Tint = 'red' | 'blue' | 'green' | 'gold';
export const TINT_WASH: Record<Tint, string> = { red: PIGMENT.vermilion, blue: PIGMENT.lapis, green: PIGMENT.verdigris, gold: PIGMENT.gilt };
/** The hatching each tincture is cut in: degrees for lines, or dots. */
export const TINT_HATCH: Record<Tint, number | 'dots'> = { red: 90, blue: 0, green: 45, gold: 'dots' };

/**
 * A stone's outline: red is round, blue a square with its corners cut, green a hexagon, and the
 * prismatic stone a curved triangle, so the shape alone tells the color. `flat` squashes it for a
 * stone seen at a slant.
 */
export function stoneOutline(tint: Tint, cx: number, cy: number, rad: number, flat = 1): Pt[] {
  const P = (x: number, y: number) => pt(cx + x * rad, cy + y * rad * flat);
  if (tint === 'blue') {
    const c = 0.36;
    return [P(-1 + c, -1), P(1 - c, -1), P(1, -1 + c), P(1, 1 - c), P(1 - c, 1), P(-1 + c, 1), P(-1, 1 - c), P(-1, -1 + c)].map((p) => pt(cx + (p.x - cx) * 0.9, cy + (p.y - cy) * 0.9));
  }
  if (tint === 'green') return Array.from({ length: 6 }, (_, i) => P(Math.cos(((i * 60 - 90) * Math.PI) / 180), Math.sin(((i * 60 - 90) * Math.PI) / 180)));
  if (tint === 'gold') {
    // A Reuleaux triangle: three arcs, each centered on the far corner.
    const corners = [0, 1, 2].map((i) => P(Math.cos(((i * 120 - 90) * Math.PI) / 180) * 0.96, Math.sin(((i * 120 - 90) * Math.PI) / 180) * 0.96 + 0.08));
    const side = Math.hypot(corners[1].x - corners[0].x, corners[1].y - corners[0].y);
    const out: Pt[] = [];
    for (let i = 0; i < 3; i++) {
      const a = corners[i];
      const b = corners[(i + 1) % 3];
      const c = corners[(i + 2) % 3];
      const a0 = Math.atan2(a.y - c.y, a.x - c.x);
      let a1 = Math.atan2(b.y - c.y, b.x - c.x);
      if (a1 < a0) a1 += Math.PI * 2;
      for (let k = 0; k < 12; k++) {
        const t = a0 + ((a1 - a0) * k) / 12;
        out.push(pt(c.x + Math.cos(t) * side, c.y + Math.sin(t) * side));
      }
    }
    return out;
  }
  return arcPts(cx, cy, rad, rad * flat, 0, 360, 40).slice(0, -1);
}

export interface StoneOptions {
  flat?: number;
  /** Its shadow on whatever it stands on; off for a stone in a tray or a slot. */
  shadow?: boolean;
  /** How strong the wash is. */
  wash?: number;
}

/**
 * A stone: knocked out of whatever is behind it, washed thin with its color, then cut in its
 * tincture's hatching, which swells toward the shadowed side and leaves a lit crescent bare. Its
 * shadow falls down and to the right in close slanting lines. What is cut into its face (a nature's
 * sign) is drawn over this by the caller.
 */
export function stoneFace(cx: number, cy: number, rad: number, tint: Tint, r: Rand, o: StoneOptions = {}): string {
  const flat = o.flat ?? 1;
  const shape = stoneOutline(tint, cx, cy, rad, flat);
  const inside = inPoly(shape);
  const box: [number, number, number, number] = [cx - rad - 1, cy - rad * flat - 1, rad * 2 + 2, rad * 2 * flat + 2];
  let out = '';
  if (o.shadow !== false) {
    const sh = inEllipse(cx + rad * 0.32, cy + rad * flat * 0.42 + rad * 0.12, rad * 1.02, rad * flat * 0.86);
    out += lines(fill((x, y) => sh(x, y) && !inside(x, y), [cx - rad, cy - rad, rad * 2.6, rad * 2.4], 135, Math.max(0.5, rad * 0.075), { r }), Math.max(0.2, rad * 0.025), PRINT);
  }
  out += `<path d="${poly(shape, true)}" fill="${MARK}"/>`;
  out += `<path d="${poly(shape, true)}" fill="${TINT_WASH[tint]}" opacity="${o.wash ?? 0.62}"/>`;
  const lit = inEllipse(cx - rad * 0.42, cy - rad * flat * 0.42, rad * 0.32, rad * flat * 0.24);
  const tone = (x: number, y: number) => {
    if (!inside(x, y) || lit(x, y)) return 0;
    const d = ((x - cx) / rad + (y - cy) / (rad * flat)) * 0.5;
    return 0.32 + 0.5 * smooth(-0.8, 0.9, d);
  };
  const gap = Math.max(0.62, rad * 0.16);
  const hatch = TINT_HATCH[tint];
  if (hatch === 'dots') {
    out += dots(stipple(cx + rad * 0.2, cy + rad * flat * 0.2, rad * 0.85, rad * flat * 0.85, Math.round(rad * rad * 1.4), r, 1.1), Math.max(0.35, rad * 0.06), PRINT);
  } else out += toneLines(box, hatch, gap, tone, { r: sub(r), max: gap * 0.62, min: 0.16, wave: 0.04 });
  if (tint === 'blue' || tint === 'green') {
    const inner = shape.map((p) => pt(cx + (p.x - cx) * 0.7, cy + (p.y - cy) * 0.7));
    out += lines(poly([...inner, inner[0]]), Math.max(0.22, rad * 0.035), PRINT);
  }
  out += solid(pen([...shape, shape[0], shape[1]], Math.max(0.6, rad * 0.13), { profile: EVEN, straight: tint === 'blue' || tint === 'green', min: 0.6, r }), PRINT);
  return out;
}

/** A seeded random source for a drawing, from a name and a number. */
export function seeded(name: string, n = 0): Rand {
  let h = 2166136261 ^ n;
  for (let i = 0; i < name.length; i++) h = Math.imul(h ^ name.charCodeAt(i), 16777619);
  return rand(h >>> 0);
}
