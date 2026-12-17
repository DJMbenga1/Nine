import type { Rarity } from '../../game/types';
import { INK } from '../palette';
import { HAND, LEAF, MARK, PRINT } from './kit';

const MATERIALS = ['brass', 'silver', 'glass', 'wood', 'bone', 'ruby', 'sapphire', 'emerald'] as const;
export type Material = typeof MATERIALS[number];
const materials = new Set<string>(MATERIALS);

// The same copperplate marks at two scales: a 64-unit specimen and a 22-unit device.
// Keep stock colors separate from named materials. The Workshop listens for the
// latter to decide whether it set down wood, metal or crystal.
type Field = Material | 'umber' | 'vellum' | 'gilt' | 'red' | 'blue' | 'green' | 'shadow';

const cut = (d: string, width: number, opacity: number) =>
  `<path d="${d}" fill="none" stroke="${PRINT}" stroke-width="${width}" opacity="${opacity}" stroke-linecap="round"/>`;

// Heraldic tinctures, as on the stones on the Study's board. The slight bow and
// occasional break in the strokes keep the lines from reading as a screen tint.
const ruled = cut('M0 1Q5 1.25 12 1M0 3.1H7.2M8.2 3.2L12 3.1M0 5Q6 4.75 12 5M0 7L12 7M0 8.9Q8 9.2 12 8.9M0 11H12', .44, .77);
const stipple = cut('M1 1h.1M5 1.2h.1M9 1h.1M3 3h.1M7.2 3h.1M11 3.2h.1M1 5h.1M5 5.2h.1M9 5h.1M3 7h.1M7 7.2h.1M11 7h.1M1 9h.1M5 9h.1M9 9.1h.1M3 11h.1M7 11h.1M11 11h.1', .62, .72);
const grain = cut('M0 1Q4 0 9 1T12 1M0 4Q2 3 5 4T12 4M0 6C6 6 4 9 12 6M0 10Q7 8 12 10M3 2.5L8 3M7 11L10 11', .48, .85);

// Hue, saturation and lightness of a thin wash under the cuts, then its direction
// and linework. The paper between the marks supplies the light on a curved face.
const fields: Record<Field, readonly [number, number, number, number, string]> = {
  brass:    [38, 41, 66,   0, stipple],
  gilt:     [40, 44, 78,   0, ''],
  silver:   [202, 7, 76, -38, ruled],
  glass:    [182, 9, 80, -58, cut('M0 1H12M0 2.3H12M0 7H12M3 9H10', .4, .65)],
  wood:     [26, 23, 49,   0, grain],
  umber:    [28, 17, 41,  75, ruled],
  bone:     [41, 39, 84,   0, cut('M1 5h.1M3 6l.6 .2M9 2h.1M7 10h.1', .54, .5)],
  vellum:   [36, 30, 73,   0, ''],
  red:      [11, 36, 57,  90, ruled],
  blue:     [206, 23, 57,  0, ruled],
  green:    [148, 20, 57, 45, ruled],
  ruby:     [10, 35, 54,  90, ruled],
  sapphire: [209, 22, 55,  0, ruled],
  emerald:  [151, 19, 54, 45, ruled],
  shadow:   [0, 0, 0, -48, cut('M0 1H12M0 3H12M0 5H12M0 7H12M0 9H12M0 11H12', .55, .87)],
};

const stock: Record<string, Field> = {
  [INK.brass]: 'brass', [INK.bone]: 'bone', [INK.umber]: 'umber',
  [INK.vellum]: 'vellum', [INK.gilt]: 'gilt', [INK.oxblood]: 'red',
  [INK.lapis]: 'blue', [INK.verdigris]: 'green',
};

// Fine rules need uninterrupted ink. Reserve the darker pigments for these
// and for the little heads of the collector's pins.
export const objectInk = {
  ...INK, lacquer: PRINT, umber: HAND, bone: LEAF, gilt: MARK,
  brass: '#927044', oxblood: '#843c2e', lapis: '#3b536a', verdigris: '#395c4d',
};
const rules = new Map<string, string>(Object.entries(INK).map(([name, ink]) => [ink, objectInk[name as keyof typeof INK]]));

/** Each cached drawing owns its blocks. unique() scopes the ids per impression. */
export function pigmentBlocks(seed: number, scale = 1) {
  const tint = (seed % 360000) / 90000 - 2;
  const blocks = new Map<Field, string>();
  function finish(field: Field): string {
    const [h, s, l, angle, cuts] = fields[field];
    const base = `hsl(${(h + tint).toFixed(6)} ${s}% ${l}%)`;
    if (!cuts) return base;
    const id = `§finish-${field}`;
    if (!blocks.has(field)) {
      const paper = field === 'shadow' ? '' : `<rect width="12" height="12" fill="${base}"/>`;
      const tag = materials.has(field) ? ` data-material="${field}"` : '';
      blocks.set(field, `<pattern id="${id}"${tag} width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(${angle}) scale(${scale})">${paper}${cuts}</pattern>`);
    }
    return `url(#${id})`;
  }
  return {
    finish,
    wash: (ink: string) => stock[ink] ? finish(stock[ink]) : ink === INK.lacquer ? PRINT : ink,
    line: (ink: string) => rules.get(ink) ?? ink,
    defs: () => blocks.size ? `<defs>${[...blocks.values()].join('')}</defs>` : '',
  };
}

// A small bookmark in the upper left of a 64-unit drawing. Keep it upright
// when the object turns. Diamond, star and crown remain distinct without color.
export function rarityBookmark(rarity: Rarity): string {
  if (rarity === 'common') return '';
  const cloth = { uncommon: '#21614e', rare: '#214880', legendary: '#942c22' }[rarity];
  const sign = {
    uncommon: '<path d="M2 6.2L4.6 3.5H9.4L12 6.2L7 12.2Z" fill="var(--tab-sign, #fff4cf)"/><path d="M2.6 6.3H11.4M4.8 3.7L5.6 6.3L7 11.5L8.4 6.3L9.2 3.7M5.6 6.3L7 3.8L8.4 6.3" fill="none" stroke="#165240" stroke-width=".55"/>',
    rare: '<path d="M7 2.7L8.3 6L11.7 7.4L8.3 8.7L7 12.5L5.7 8.7L2.3 7.4L5.7 6Z" fill="var(--tab-sign, #fff8dc)"/><path d="M7 5L7 9.5" stroke="var(--tab-sign, #91bee3)" stroke-width=".7"/>',
    legendary: '<path d="M2 5L5 7L7 3L9 7L12 5L10.5 10H3.5Z" fill="var(--tab-sign, #ffda68)" stroke="#4a2311" stroke-width=".45"/><path d="M3.5 11H10.5" stroke="var(--tab-sign, #ffe494)" stroke-width="1.2"/>',
  }[rarity];
  const trim = rarity === 'legendary' ? '#ffd05a' : '#f1dfb0';
  return `<g class="rarity-bookmark" data-rank="${rarity}" stroke-linejoin="round" pointer-events="none">
    <path d="M1 1H13V17L7 14L1 17Z" fill="var(--tab-cloth, ${cloth})" stroke="#2c2016" stroke-width=".8"/>
    <path d="M2 2V15.2L7 12.9L12 15.2V2" stroke="var(--tab-trim, ${trim})" stroke-width=".5" fill="none"/>
    ${sign}
    <path d="M.5 .5H13.5V2H.5Z" fill="var(--tab-trim, ${trim})" stroke="#342315" stroke-width=".65"/>
  </g>`;
}

// The shelf owns its bookmark so the cushion, tilt and glint of the ware
// cannot move it. Other views keep the bookmark on the drawing itself.
export function shelfBookmark(rarity: Rarity | null): string {
  if (!rarity || rarity === 'common') return '';
  return `<svg class="shelf-bookmark" data-engraved="" viewBox="0 0 14 18" aria-hidden="true">${rarityBookmark(rarity)}</svg>`;
}
