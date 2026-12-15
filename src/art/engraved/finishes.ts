import type { Rarity } from '../../game/types';
import { INK } from '../palette';

export type Material = 'brass' | 'silver' | 'glass' | 'wood' | 'bone' | 'ruby' | 'sapphire' | 'emerald';

/** Each cached drawing owns its patterns. The relic kit scopes their ids per instance. */
export function pigmentBlocks(seed: number) {
  // Use the seed for small variations within each pigment family. Reuse a single
  // printing block for all the parts of one material, even across moving groups.
  const tint = (seed % 360000) / 360000;
  const blocks = new Map<Material, string>();
  function finish(material: Material): string {
    const id = `§finish-${material}`;
    if (!blocks.has(material)) {
      const hue = { brass: 33, silver: 200, glass: 174, wood: 17, bone: 34, ruby: 350, sapphire: 205, emerald: 146 }[material];
      const h = (hue + tint * 12).toFixed(6);
      let base: string;
      let cuts: string;
      if (material === 'wood') {
        base = `hsl(${h} 47% 33%)`;
        cuts = '<path d="M0 2Q5 0 10 2T20 2M0 5Q6 4 9 6T20 5M0 9Q7 7 12 9T20 9M0 14Q6 10 14 13T20 14M0 17Q8 15 20 17" fill="none" stroke="#361d14" stroke-width=".65"/><path d="M3 12Q8 9 13 11M2 3L8 3" fill="none" stroke="#d79d61" stroke-width=".55"/>';
      } else if (material === 'bone') {
        base = `hsl(${h} 57% 85%)`;
        cuts = '<path d="M2 3h.1M5 5h.1M12 2h.1M6 14h.1M15 17h.1M18 9h.1" stroke="#865f37" stroke-width=".8" stroke-linecap="round" opacity=".6"/>';
      } else if (material === 'glass') {
        base = `hsl(${h} 42% 69%)`;
        cuts = '<path d="M0 11L11 0H16L0 16ZM11 20L20 11V14L14 20Z" fill="#faffef"/><path d="M0 5L5 0M5 20L20 5" stroke="#387078" opacity=".55"/>';
      } else if (material === 'brass' || material === 'silver') {
        base = material === 'brass' ? `hsl(${h} 62% 53%)` : `hsl(${h} 16% 73%)`;
        const glint = material === 'brass' ? '#ffe7a1' : '#f8ffff';
        cuts = `<path d="M0 0H20V4H0Z" fill="#211b18" opacity=".28"/><path d="M0 5H20V8H0ZM0 10H20V11H0Z" fill="${glint}"/>`;
      } else {
        base = `hsl(${h} 62% 38%)`;
        cuts = '<path d="M0 0H20L6 7Z" fill="#fff" opacity=".46"/><path d="M20 0V20L6 7Z" fill="#101223" opacity=".36"/><path d="M0 20L6 7L20 20Z" fill="#fff" opacity=".15"/><path d="M3 4L6 7L11 5" fill="none" stroke="#fff4d2" stroke-width="1.2"/>';
      }
      blocks.set(material, `<pattern id="${id}" data-material="${material}" width="20" height="20" patternUnits="userSpaceOnUse" patternTransform="rotate(-25)"><rect width="20" height="20" fill="${base}"/>${cuts}</pattern>`);
    }
    return `url(#${id})`;
  }
  const wash = (ink: string) => {
    switch (ink) {
      case INK.brass: return finish('brass');
      case INK.bone: return finish('bone');
      case INK.umber: return `hsl(${17 + tint * 13} 39% 25%)`;
      case INK.vellum: return `hsl(${30 + tint * 13} 44% 72%)`;
      case INK.lapis: return `hsl(${208 + tint * 16} 52% 36%)`;
      default: return ink;
    }
  };
  return {
    finish,
    wash,
    opacity: (ink: string, value: number) => ink === 'url(#§finish-glass)' ? Math.max(.48, value) : value,
    defs: () => blocks.size ? `<defs>${[...blocks.values()].join('')}</defs>` : '',
  };
}

// A small bookmark in the upper left of a 64-unit drawing. Keep it upright
// when the object turns. Diamond, star and crown remain distinct without color.
export function rarityBookmark(rarity: Rarity): string {
  if (rarity === 'common') return '';
  const cloth = { uncommon: '#21614e', rare: '#214880', legendary: '#942c22' }[rarity];
  const sign = {
    uncommon: '<path d="M2 6.2L4.6 3.5H9.4L12 6.2L7 12.2Z" fill="#fff4cf"/><path d="M2.6 6.3H11.4M4.8 3.7L5.6 6.3L7 11.5L8.4 6.3L9.2 3.7M5.6 6.3L7 3.8L8.4 6.3" fill="none" stroke="#165240" stroke-width=".55"/>',
    rare: '<path d="M7 2.7L8.3 6L11.7 7.4L8.3 8.7L7 12.5L5.7 8.7L2.3 7.4L5.7 6Z" fill="#fff8dc"/><path d="M7 5L7 9.5" stroke="#91bee3" stroke-width=".7"/>',
    legendary: '<path d="M2 5L5 7L7 3L9 7L12 5L10.5 10H3.5Z" fill="#ffda68" stroke="#4a2311" stroke-width=".45"/><path d="M3.5 11H10.5" stroke="#ffe494" stroke-width="1.2"/>',
  }[rarity];
  const trim = rarity === 'legendary' ? '#ffd05a' : '#f1dfb0';
  return `<g class="rarity-bookmark" data-rank="${rarity}" stroke-linejoin="round" pointer-events="none">
    <path d="M1 1H13V17L7 14L1 17Z" fill="${cloth}" stroke="#2c2016" stroke-width=".8"/>
    <path d="M2 2V15.2L7 12.9L12 15.2V2" stroke="${trim}" stroke-width=".5" fill="none"/>
    ${sign}
    <path d="M.5 .5H13.5V2H.5Z" fill="${trim}" stroke="#342315" stroke-width=".65"/>
  </g>`;
}

// The shelf owns its bookmark so the cushion, tilt and glint of the ware
// cannot move it. Other views keep the bookmark on the drawing itself.
export function shelfBookmark(rarity: Rarity | null): string {
  if (!rarity || rarity === 'common') return '';
  return `<svg class="shelf-bookmark" data-engraved="" viewBox="0 0 14 18" aria-hidden="true">${rarityBookmark(rarity)}</svg>`;
}
