import type { TextureName } from '../textures';
import { rand, type Rand } from '../rough';
import { LEAF, MARK, PRINT } from './tincture';

/**
 * The engraved edition's surfaces. The painted edition paints its wood, felt, lacquer and brass onto
 * small tiles; here each is engraved instead, on the same names, so every rule that lays a surface
 * lays the engraved one. Paper stays paper. Wood is cut in long level lines that wander a little, as
 * the table is cut on the plates; the body of the room behind everything in closer, darker ones; felt
 * and velvet, where things are set down and read, in faint slanting lines that leave the page legible.
 *
 * Each tile is an SVG, seeded, seamless across its width and height.
 */

type Tile = { w: number; h: number; body: (r: Rand, w: number, h: number) => string };

const f = (n: number) => (Math.round(n * 100) / 100).toString();

/** Level lines that wander and swell a little, each wrapping across the tile so the tile is seamless. */
function grain(r: Rand, w: number, h: number, gap: number, weight: number, wander: number): string {
  let d = '';
  const rows = Math.round(h / gap);
  for (let i = 0; i < rows; i++) {
    const y = (i + 0.5) * (h / rows);
    const k = 1 + Math.floor(r() * 2);
    const ph = r() * Math.PI * 2;
    const amp = wander * (0.4 + r() * 0.8);
    const wv = weight * (0.75 + r() * 0.5);
    const pts: string[] = [];
    const steps = 24;
    for (let s = 0; s <= steps; s++) {
      const x = (s / steps) * w;
      pts.push(`${f(x)} ${f(y + Math.sin(ph + (s / steps) * Math.PI * 2 * k) * amp)}`);
    }
    // Now and then a line is lifted for a stretch, as a graver's line runs out and starts again.
    if (r() < 0.35) {
      const cut = 4 + Math.floor(r() * (steps - 8));
      d += `<path d="M${pts.slice(0, cut).join('L')}" stroke-width="${f(wv)}"/><path d="M${pts.slice(cut + 1 + Math.floor(r() * 2)).join('L')}" stroke-width="${f(wv)}"/>`;
    } else d += `<path d="M${pts.join('L')}" stroke-width="${f(wv)}"/>`;
    // A knot or a darker figure now and then, broken off so the line looks cut.
    if (r() < 0.12) {
      const x0 = r() * w * 0.7;
      d += `<path d="M${f(x0)} ${f(y + gap * 0.5)}q${f(w * 0.08)} ${f(-gap * 0.4)} ${f(w * 0.16)} 0" stroke-width="${f(wv * 0.7)}"/>`;
    }
  }
  return `<g fill="none" stroke="${PRINT}" stroke-linecap="round">${d}</g>`;
}

/** Straight lines at an angle, seamless: the tile is square and a whole number of gaps across. */
function hatch(w: number, gap: number, weight: number, angle: 45 | 90 | 0): string {
  let d = '';
  if (angle === 90) for (let x = gap / 2; x < w; x += gap) d += `M${f(x)} 0V${w}`;
  else if (angle === 0) for (let y = gap / 2; y < w; y += gap) d += `M0 ${f(y)}H${w}`;
  else for (let k = -w; k < w * 2; k += gap) d += `M${f(k)} 0L${f(k + w)} ${w}`;
  return `<path d="${d}" stroke="${PRINT}" stroke-width="${f(weight)}" fill="none"/>`;
}

/** A few foxing spots, never many. */
function spots(r: Rand, w: number, h: number, count: number): string {
  let out = '';
  for (let i = 0; i < count; i++) out += `<circle cx="${f(r() * w)}" cy="${f(r() * h)}" r="${f(0.4 + r() * 0.9)}" fill="#a9824f" opacity="${f(0.12 + r() * 0.16)}"/>`;
  return out;
}

const TILES: Record<TextureName, Tile> = {
  bone: { w: 160, h: 160, body: (r, w, h) => `<rect width="${w}" height="${h}" fill="${LEAF}"/>${spots(r, w, h, 3)}` },
  ivory: { w: 160, h: 160, body: (r, w, h) => `<rect width="${w}" height="${h}" fill="${LEAF}"/>${spots(r, w, h, 2)}` },
  label: { w: 120, h: 120, body: (r, w, h) => `<rect width="${w}" height="${h}" fill="${LEAF}"/>${spots(r, w, h, 2)}` },
  lacquer: { w: 160, h: 160, body: (r, w, h) => `<rect width="${w}" height="${h}" fill="${MARK}"/>${spots(r, w, h, 2)}` },
  brass: { w: 120, h: 120, body: (r, w, h) => `<rect width="${w}" height="${h}" fill="${MARK}"/>${spots(r, w, h, 1)}` },
  gilt: { w: 120, h: 120, body: (r, w, h) => `<rect width="${w}" height="${h}" fill="${LEAF}"/>${spots(r, w, h, 1)}` },
  tarnish: { w: 120, h: 120, body: (_r, w) => `<rect width="${w}" height="${w}" fill="${MARK}"/>${hatch(w, 4, 0.5, 90)}` },
  grid: {
    w: 96,
    h: 96,
    body: (_r, w) => {
      let d = '';
      for (let x = 0; x <= w; x += 12) d += `M${x} 0V${w}M0 ${x}H${w}`;
      return `<rect width="${w}" height="${w}" fill="${LEAF}"/><path d="${d}" stroke="${PRINT}" stroke-width="0.4" opacity="0.28" fill="none"/>`;
    },
  },
  felt: { w: 120, h: 120, body: (_r, w) => `<rect width="${w}" height="${w}" fill="${MARK}"/><g opacity="0.4">${hatch(w, 6, 0.45, 45)}</g>` },
  velvet: { w: 120, h: 120, body: (_r, w) => `<rect width="${w}" height="${w}" fill="${MARK}"/><g opacity="0.5">${hatch(w, 5, 0.55, 45)}</g>` },
  // The room behind everything: closer level lines, a little darker than the table.
  umber: { w: 480, h: 96, body: (r, w, h) => `<rect width="${w}" height="${h}" fill="${MARK}"/>${grain(r, w, h, 4, 0.9, 0.9)}` },
  wood: { w: 600, h: 120, body: (r, w, h) => `<rect width="${w}" height="${h}" fill="${MARK}"/>${grain(r, w, h, 5, 0.7, 1.6)}` },
  walnut: { w: 600, h: 120, body: (r, w, h) => `<rect width="${w}" height="${h}" fill="${MARK}"/>${grain(r, w, h, 4.6, 0.85, 1.4)}` },
};

const cache = new Map<TextureName, string>();

/** The engraved tile for a surface, as a data URL. */
export function engravedTexture(name: TextureName): string {
  let url = cache.get(name);
  if (!url) {
    const t = TILES[name];
    const r = rand(7919 + name.length * 131 + name.charCodeAt(0));
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${t.w}" height="${t.h}" viewBox="0 0 ${t.w} ${t.h}">${t.body(r, t.w, t.h)}</svg>`;
    url = `data:image/svg+xml,${encodeURIComponent(svg)}`;
    cache.set(name, url);
  }
  return url;
}

export const ENGRAVED_TILES = Object.keys(TILES) as TextureName[];
