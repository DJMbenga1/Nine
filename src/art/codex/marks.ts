import { INK } from '../palette';
import { rand } from '../rough';
import { blob, circlePts, n1, pt } from '../ink';
import type { Manner } from './frame';

/**
 * The small marks of the Codex. Each section's title carries the sign of the tradition that copied it
 * out: the board's three squares, with the one that tradition calls its own inked in (the outer square
 * is the wheel of the world, the middle the wheel of matter, the inner the wheel of spirit). The
 * Shopkeeper signs his cards with his lamp. And one page has a scorch on it.
 */

const SQUARE: Record<Manner, number> = { philosophy: 0, alchemy: 1, spirit: 2 };
const MANNER_INK: Record<Manner, string> = { philosophy: INK.lapis, alchemy: INK.oxblood, spirit: INK.brass };

/** The tradition's sign: three nested squares joined at their middles, its own square inked. */
export function traditionMark(manner: Manner, className = 'cx-mark'): string {
  const own = SQUARE[manner];
  const ink = MANNER_INK[manner];
  let out = '';
  [10.5, 7, 3.5].forEach((half, i) => {
    const mine = i === own;
    out += `<rect x="${12 - half}" y="${12 - half}" width="${half * 2}" height="${half * 2}" fill="${mine && manner === 'spirit' ? INK.gilt : 'none'}" stroke="${mine ? ink : INK.umber}" stroke-width="${mine ? 1.7 : 0.7}"${mine ? '' : ' opacity="0.7"'}/>`;
  });
  out += `<path d="M12 1.5V8.5M12 15.5V22.5M1.5 12H8.5M15.5 12H22.5" stroke="${INK.umber}" stroke-width="0.7" opacity="0.7"/>`;
  return `<svg class="${className} cx-mark-${manner}" viewBox="0 0 24 24" aria-hidden="true">${out}</svg>`;
}

/** The Shopkeeper's mark on his cards: the clay lamp from his counter, with its ember alight. */
export function keeperLamp(className = 'keeper-lamp'): string {
  const body = 'M2.5 9.6C2.6 7.4 6.4 6.6 10.6 6.9L15.6 6.2C17.4 6 18.4 6.8 17.6 7.6L15 9.4C13.6 11.6 4.4 12.4 2.5 9.6Z';
  const flame = 'M16.9 5.6C16 4.3 16.6 2.6 17.6 1.2C17.6 2.6 19.2 3.4 18.7 4.8C18.4 5.7 17.5 6 16.9 5.6Z';
  return `<svg class="${className}" viewBox="0 0 20 13" aria-hidden="true">
    <path d="${body}" fill="${INK.umber}" stroke="${INK.lacquer}" stroke-width="0.8"/>
    <path d="M6 7.3C6.4 6.4 8.4 6.1 9.4 6.9" fill="none" stroke="${INK.lacquer}" stroke-width="0.7"/>
    <path d="M2.8 10.4C1.3 9.9 1 8.4 2.2 7.9" fill="none" stroke="${INK.lacquer}" stroke-width="0.8"/>
    <path d="${flame}" fill="${INK.gilt}" stroke="${INK.oxblood}" stroke-width="0.5"/>
  </svg>`;
}

/** A scorch on the parchment where a cigarette was once set down: a browned ring with a darker lip. */
export function scorch(className = 'cx-scorch'): string {
  const r = rand(1875);
  const ring = (radius: number, wobble: number) => circlePts(20, 20, radius, 0, 360, 22).map((p, i) => {
    const k = 1 + (r() - 0.5) * wobble + (i % 5 === 0 ? 0.06 : 0);
    return pt(20 + (p.x - 20) * k, 20 + (p.y - 20) * k * 0.82);
  });
  const halo = blob(ring(16, 0.22));
  const burn = blob(ring(10.5, 0.3));
  const hole = blob(ring(3.4, 0.5));
  return `<svg class="${className}" viewBox="0 0 40 40" aria-hidden="true">
    <path d="${halo}" fill="${INK.umber}" opacity="0.16"/>
    <path d="${burn}" fill="${INK.umber}" opacity="0.32"/>
    <path d="${burn}" fill="none" stroke="${INK.lacquer}" stroke-width="0.9" opacity="0.55"/>
    <path d="${hole}" fill="${INK.lacquer}" opacity="0.7"/>
    <path d="M${n1(23)} ${n1(17)}l3.4 -2.2" stroke="${INK.lacquer}" stroke-width="0.6" opacity="0.4"/>
  </svg>`;
}
