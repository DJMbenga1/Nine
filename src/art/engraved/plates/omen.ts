import { rand, hash } from '../../rough';
import { n2, unique } from '../../ink';
import { sub } from '../../motifs';
import type { OmenId } from '../../../game/types';
import { OMEN_DEFS } from '../../../game/omens';
import { FONT, manicule, marginNote, openBook, para, plateLeaf } from '../kit';
import { hatchShadow } from './proto';

/**
 * Plate IV. Draw the open book beneath the Omen artwork, leaving the right page unobstructed.
 * Keep the prototype's drawing order and seed so the gutter and hatched shadows stay the same.
 */

const SW = 480;
const SH = 300;
/** The gutter, and where the left page's type starts. */
const G = 238;
const X0 = 30;

/** Where an Omen's plate is tipped in on the right page, in plate units: one alone as the prototype set it, two side by side. */
export function omenPlateBoxes(count: number): { x: number; y: number; w: number; h: number }[] {
  if (count <= 1) {
    const w = 196;
    const h = (w * 262) / 200;
    return [{ x: G + (SW - G - w) / 2 + 2, y: (SH - h) / 2 + 2, w, h }];
  }
  const gap = 10;
  const w = Math.min(196, (SW - G - 24 - gap * (count - 1)) / count);
  const h = (w * 262) / 200;
  return Array.from({ length: count }, (_, i) => ({ x: G + 14 + i * (w + gap), y: (SH - h) / 2 + 2, w, h }));
}

interface Spread { under: string; fist: string }
const cache = new Map<string, Spread>();

export function egOmenSpread(ids: readonly OmenId[]): Spread {
  const key = ids.join('+');
  const known = cache.get(key);
  if (known) return known;
  const r = rand(hash('pw-omen'));
  let under = '';
  // The book open across the leaf: the gutter down the middle.
  under += openBook(G, r);
  // The left page's type, its box and its key are the page's. The key's shadow and the fist are cut
  // where the prototype cut them for the Black Sun, whose observation sets how far down they fall.
  const obs = para(X0, 101, OMEN_DEFS['black-sun'].observation, 64, { font: FONT.garamond, italic: true, size: 6.6, lead: 9 });
  const ky = obs.end + 14 + 62;
  hatchShadow(X0 + 28, ky, 136, 20, r);
  const fx = X0 + 14;
  const fy = ky + 10;
  const fist = `<svg class="omen-fist" viewBox="${n2(fx - 16)} ${n2(fy - 5)} 28 10" aria-hidden="true" data-engraved="">${manicule(fx, fy, 12, sub(r))}</svg>`;

  // Each plate casts its own shadow on the right page.
  const boxes = omenPlateBoxes(ids.length);
  boxes.forEach((b, i) => { under += hatchShadow(b.x, b.y, b.w, b.h, i === 0 ? r : sub(r), 1.4); });
  const foot = marginNote('Study the plate ~~closely~~ at a distance.', X0, SH - 18, rand(31), { size: 7, rotate: -1 });
  const spread = {
    under: plateLeaf('omen-under', 'Pl. IV.', under, foot, rand(9)),
    fist: unique(fist),
  };
  cache.set(key, spread);
  return spread;
}
