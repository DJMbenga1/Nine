import type { Rarity } from '../../game/types';
import { unique } from '../ink';
import { ENGRAVED } from '../../edition';
import { INK } from '../palette';
import { hatch, rand, type Rand } from '../rough';

/**
 * A relic is a thing, not a badge: an object from a collector's drawer, drawn the way a catalogue
 * plate draws it. Each one is its own silhouette in its own materials, with one peculiarity that
 * makes it this object and not another of its kind.
 *
 * The drawing of each relic is a small function of this kit, in a 64 × 64 box with the object
 * standing in roughly 6 to 58. The kit gives every object the same printing: one hard shadow for
 * the whole object, outlines in lacquer, hatching clipped to its parts, a bone glint where the
 * lamp lands. It also cuts the velvet hollow the object lies in when it is in the drawer, and puts
 * the collector's pin through it, whose head tells the rarity: a brass ball, a verdigris ball in a
 * collar, a faceted lapis, a gilt star with an oxblood heart.
 */
export interface RelicKit {
  /** Seeded by the relic's id: the same object every time. */
  readonly r: Rand;
  /** A solid part: fill and lacquer outline. Its outline also casts the shadow and cuts the hollow. */
  part(d: string, fill: string, w?: number): string;
  /** A part laid on another, with no shadow of its own and no hollow. */
  inlay(d: string, fill: string, w?: number): string;
  /** Hatching clipped to a shape: angle in degrees, gap in units. */
  shade(d: string, angle?: number, gap?: number, opacity?: number): string;
  /** An open stroke, lacquer unless told otherwise. */
  line(d: string, w?: number, ink?: string, opacity?: number): string;
  /** A flat tint inside a shape, no outline: a stain, a patina, a shadow side. */
  tone(d: string, ink: string, opacity?: number): string;
  /** A highlight in bone where the lamp lands. */
  glint(d: string, w?: number): string;
  /** Detail that is dropped when the object is drawn very small. */
  fine(svg: string): string;
  /** The object's one peculiarity. Every relic has exactly one. */
  odd(svg: string): string;
  /** The part that stirs when the relic acts, turning about (x, y). */
  moves(svg: string, x: number, y: number): string;
  /** Where the collector's pin goes through the object. Once; without it the pin goes in at the top. */
  pin(x: number, y: number): string;
}

export type RelicDraw = (k: RelicKit) => string;

const f = (n: number) => (Math.round(n * 100) / 100).toString();

/** The head of the collector's pin, which tells the rarity by its shape as well as its color. */
export function pinHead(rarity: Rarity, x: number, y: number): string {
  const shaft = `<path d="M${f(x + 0.6)} ${f(y + 0.8)}L${f(x + 3.4)} ${f(y + 6.2)}" stroke="${INK.lacquer}" stroke-width="1.5" stroke-linecap="round"/><path d="M${f(x + 0.6)} ${f(y + 0.8)}L${f(x + 3.2)} ${f(y + 5.8)}" stroke="${INK.vellum}" stroke-width="0.55" stroke-linecap="round"/>`;
  const shine = (dx: number, dy: number, s = 0.9) => `<circle cx="${f(x + dx)}" cy="${f(y + dy)}" r="${s}" fill="${INK.bone}"/>`;
  let head: string;
  if (rarity === 'legendary') {
    let d = '';
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
      const rr = i % 2 ? 2.2 : 4.3;
      d += `${i ? 'L' : 'M'}${f(x + Math.cos(a) * rr)} ${f(y + Math.sin(a) * rr)}`;
    }
    head = `<path d="${d}Z" fill="${INK.gilt}" stroke="${INK.lacquer}" stroke-width="0.8" stroke-linejoin="round"/><circle cx="${f(x)}" cy="${f(y)}" r="1.5" fill="${INK.oxblood}" stroke="${INK.lacquer}" stroke-width="0.5"/>${shine(-1.6, -1.6, 0.6)}`;
  } else if (rarity === 'rare') {
    head = `<path d="M${f(x)} ${f(y - 3.9)}L${f(x + 3.4)} ${f(y)}L${f(x)} ${f(y + 3.9)}L${f(x - 3.4)} ${f(y)}Z" fill="${INK.lapis}" stroke="${INK.lacquer}" stroke-width="0.8" stroke-linejoin="round"/><path d="M${f(x - 3.4)} ${f(y)}L${f(x + 3.4)} ${f(y)}M${f(x)} ${f(y - 3.9)}L${f(x)} ${f(y + 3.9)}" stroke="${INK.lacquer}" stroke-width="0.4" opacity="0.6"/><path d="M${f(x - 1.9)} ${f(y - 1.2)}L${f(x - 0.4)} ${f(y - 2.8)}" stroke="${INK.bone}" stroke-width="0.8" stroke-linecap="round"/>`;
  } else if (rarity === 'uncommon') {
    head = `<circle cx="${f(x)}" cy="${f(y)}" r="3.4" fill="${INK.brass}" stroke="${INK.lacquer}" stroke-width="0.8"/><circle cx="${f(x)}" cy="${f(y)}" r="2.3" fill="${INK.verdigris}" stroke="${INK.lacquer}" stroke-width="0.5"/>${shine(-0.8, -0.9, 0.7)}`;
  } else {
    head = `<circle cx="${f(x)}" cy="${f(y)}" r="2.9" fill="${INK.brass}" stroke="${INK.lacquer}" stroke-width="0.8"/>${shine(-0.9, -1, 0.8)}`;
  }
  return `<g class="relic-pin">${shaft}${head}</g>`;
}

/**
 * Draw one relic. Returns the inside of its <svg>: the hollow (shown only in the drawer), the
 * shadow, the object and the pin. Ids are left as § so each copy on the page can be made unique.
 */
export function drawRelic(draw: RelicDraw, seed: number, rarity: Rarity): string {
  const r = rand(seed);
  const solids: string[] = [];
  let clips = 0;
  let odd = 0;
  let pinAt: { x: number; y: number } | null = null;
  // Wash the object's materials before hatching. The drawing seed belongs
  // to the relic, independent of its position, tilt or rarity setting.
  const hue = (seed % 360000) / 1000;
  const wash = (ink: string) => {
    if (!ENGRAVED) return ink;
    switch (ink) {
      case INK.lapis: return `hsl(${205 + hue / 12} 52% 36%)`;
      case INK.umber: return `hsl(${hue} 34% 27%)`;
      case INK.brass: return `hsl(${hue} 50% 48%)`;
      case INK.vellum: return `hsl(${hue} 44% 72%)`;
      case INK.bone: return `hsl(${hue} 50% 85%)`;
      default: return ink;
    }
  };
  const k: RelicKit = {
    r,
    part(d, fill, w = 1.3) {
      solids.push(d);
      return `<path d="${d}" fill="${wash(fill)}" stroke="${INK.lacquer}" stroke-width="${w}" stroke-linejoin="round"/>`;
    },
    inlay(d, fill, w = 0.9) {
      return `<path d="${d}" fill="${wash(fill)}" stroke="${INK.lacquer}" stroke-width="${w}" stroke-linejoin="round"/>`;
    },
    shade(d, angle = 45, gap = 1.8, opacity = 0.5) {
      const id = `§h${clips++}`;
      return `<clipPath id="${id}"><path d="${d}"/></clipPath><path clip-path="url(#${id})" d="${hatch(0, 0, 64, 64, angle, gap, r, 0.2)}" fill="none" stroke="${INK.lacquer}" stroke-width="0.5" opacity="${opacity}"/>`;
    },
    line(d, w = 0.9, ink = INK.lacquer, opacity = 1) {
      return `<path d="${d}" fill="none" stroke="${ink}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${opacity < 1 ? ` opacity="${opacity}"` : ''}/>`;
    },
    tone(d, ink, opacity = 0.35) {
      return `<path d="${d}" fill="${wash(ink)}" opacity="${opacity}"/>`;
    },
    glint(d, w = 1.1) {
      return `<path d="${d}" fill="none" stroke="${INK.bone}" stroke-width="${w}" stroke-linecap="round" opacity="0.85"/>`;
    },
    fine(svg) {
      return `<g class="fine">${svg}</g>`;
    },
    odd(svg) {
      odd++;
      return `<g class="odd">${svg}</g>`;
    },
    moves(svg, x, y) {
      return `<g class="moves" style="transform-origin:${f(x)}px ${f(y)}px">${svg}</g>`;
    },
    pin(x, y) {
      pinAt = { x, y };
      return '';
    },
  };
  const body = draw(k);
  const at = pinAt ?? { x: 32, y: 10 };
  const all = solids.join('');
  // In the drawer the object lies in a hollow cut to its shape; the lamp catches the hollow's far lip,
  // which is what lets a dark thing show against dark velvet.
  const hollow = `<g class="hollow"><path d="${all}" transform="translate(-0.7 -0.9)" fill="none" stroke="${INK.brass}" stroke-width="5.6" stroke-linejoin="round" opacity="0.4"/><path d="${all}" transform="translate(0.5 0.8)" fill="${INK.lacquer}" stroke="${INK.lacquer}" stroke-width="4.4" stroke-linejoin="round"/></g>`;
  const shadow = `<path class="relic-shadow" d="${all}" transform="translate(1.6 2.4)" fill="${INK.lacquer}" opacity="0.5"/>`;
  return `${hollow}${shadow}<g class="obj"${odd === 1 ? '' : ` data-odd="${odd}"`}>${body}</g>${pinHead(rarity, at.x, at.y)}`;
}

/** A finished relic's markup, with fresh ids for this copy. */
export function relicMarkup(inner: string, rarity: Rarity, tilt: number, id: string): string {
  return unique(`<svg class="medallion relic-object rarity-${rarity}" viewBox="0 0 64 64" data-relic-art="${id}"${ENGRAVED ? ' data-engraved=""' : ''} aria-hidden="true"><g transform="rotate(${f(tilt)} 32 32)">${inner}</g></svg>`);
}
