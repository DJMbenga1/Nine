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

// These marks sit behind the silhouette. Blue compass points distinguish a
// rare find. Legendary pieces have an extra ring of gilded foliate rays.
export function illumination(rarity: Rarity): string {
  if (rarity !== 'rare' && rarity !== 'legendary') return '';
  const gold = rarity === 'legendary';
  const pigment = gold ? '#922c20' : '#27527d';
  const rays = Array.from({ length: gold ? 16 : 8 }, (_, i) => {
    const leaf = gold && i % 2;
    const cut = leaf ? 'M32 10Q25 6 32 2Q39 6 32 10Z' : 'M29 10L32 1L35 10L32 8Z';
    return `<path transform="rotate(${i * (gold ? 22.5 : 45)} 32 32)" d="${cut}" fill="${leaf ? '#efbc50' : pigment}"/>`;
  }).join('');
  return `<g class="illumination" stroke="#362214" stroke-width=".55">
    <circle cx="32" cy="32" r="24" fill="none" stroke="${pigment}" stroke-width=".85"/>
    ${gold ? '<circle cx="32" cy="32" r="26" fill="none" stroke="#a77016" stroke-width="1.4" stroke-dasharray="1 2"/>' : ''}
    ${rays}
  </g>`;
}
