import { RELIC_ART } from './relic-art';
import { RELIC_DEFS } from '../game/defs';
import type { AuspiceKind, EngravingId, IntrinsicId, Rarity, RelicId, ServiceId, StoneType } from '../game/types';
import { ENAMEL, INK, type InkName } from './palette';
import { hash, rand, roughArc, roughCircle, roughLine, roughPoly, type Pt, type Rand } from './rough';
import { LOOK_NEW } from '../look';
import { fetchRelicBook, relicBook, relicBookFailed } from './relics/shelf';

/**
 * Sigils. One geometric grammar, drawn on a 24-unit square:
 * circles and dots for value, steps and chevrons for growth, rays for
 * reward, brackets for space, triangles for the wild. Stones, engravings
 * and the workshop all speak it, each with its own accent:
 *
 *   inscriptions (cut into stones)  bare, centred, no frame
 *   engravings   (cut into points)  sharp and simple, readable at 14px
 *   innate types (born into stones) heavier, the stone's own face
 *   services     (the workshop)     a tool, drawn the way it is held
 *
 * Relics, kept on the case, have drawings of their own (RELIC_ART, in relic-art.ts), set here in a
 * milled medallion.
 */

export type Prim =
  | { k: 'L'; p: [number, number, number, number] }
  | { k: 'O'; p: number[] }
  | { k: 'P'; p: number[] }
  | { k: 'C'; p: [number, number, number] }
  | { k: 'A'; p: [number, number, number, number, number] }
  | { k: 'D'; p: [number, number, number] }
  | { k: 'F'; p: number[]; tone?: InkName };

const L = (x1: number, y1: number, x2: number, y2: number): Prim => ({ k: 'L', p: [x1, y1, x2, y2] });
const O = (...p: number[]): Prim => ({ k: 'O', p });
const P = (...p: number[]): Prim => ({ k: 'P', p });
const C = (cx: number, cy: number, r: number): Prim => ({ k: 'C', p: [cx, cy, r] });
const A = (cx: number, cy: number, r: number, a0: number, a1: number): Prim => ({ k: 'A', p: [cx, cy, r, a0, a1] });
const D = (cx: number, cy: number, r: number): Prim => ({ k: 'D', p: [cx, cy, r] });
const F = (tone: InkName | undefined, ...p: number[]): Prim => ({ k: 'F', p, tone });

function rays(cx: number, cy: number, r0: number, r1: number, count: number, a0 = -90, alt = 0): Prim[] {
  const out: Prim[] = [];
  for (let i = 0; i < count; i++) {
    const a = ((a0 + (360 * i) / count) * Math.PI) / 180;
    const outer = i % 2 === 1 ? r1 - alt : r1;
    out.push(L(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0, cx + Math.cos(a) * outer, cy + Math.sin(a) * outer));
  }
  return out;
}

export const STONE_SIGILS: Record<StoneType, Prim[]> = {
  // A mill in miniature: three stones on a line. In the new look the line is drawn, so it reads as a mill and not as "more".
  ordinary: LOOK_NEW ? [L(4.2, 12, 19.8, 12), D(6.5, 12, 2), D(12, 12, 2), D(17.5, 12, 2)] : [D(6.5, 12, 1.7), D(12, 12, 1.7), D(17.5, 12, 1.7)],
  // A coin with a stepped sun around it. Pays when it scores.
  golden: [C(12, 12, 4.4), D(12, 12, 1.5), ...rays(12, 12, 6.6, 10.4, 8, -90, 1.8)],
  // Chevrons stacked like a ziggurat. Grows every time.
  ruby: [O(4.5, 20.5, 12, 15.5, 19.5, 20.5), O(6.5, 15.5, 12, 11.5, 17.5, 15.5), O(8.5, 10.8, 12, 8.2, 15.5, 10.8), F(undefined, 12, 2.6, 13.8, 4.8, 12, 7, 10.2, 4.8)],
  // A body with its wake behind it. Pays for moving.
  mercury: [C(16.5, 12, 4), D(16.5, 12, 1.2), L(2.5, 8.2, 11, 8.2), L(5, 12, 11.4, 12), L(7.5, 15.8, 11, 15.8)],
  // A stepped crown over two pips. Doubles on a double.
  crown: [P(4.5, 18, 4.5, 9.5, 8.3, 13, 12, 5, 15.7, 13, 19.5, 9.5, 19.5, 18), L(3.5, 21, 20.5, 21), D(9.5, 15.6, 1.2), D(14.5, 15.6, 1.2)],
  // A seed with open room on every side. Likes empty neighbours.
  emerald: [D(12, 12, 2.2), O(3.5, 8.5, 3.5, 3.5, 8.5, 3.5), O(15.5, 3.5, 20.5, 3.5, 20.5, 8.5), O(20.5, 15.5, 20.5, 20.5, 15.5, 20.5), O(8.5, 20.5, 3.5, 20.5, 3.5, 15.5)],
  // A keyhole: a line not yet opened this round.
  sapphire: [A(12, 8.6, 4.4, 125, 415), O(9.48, 12.2, 8, 20.5, 16, 20.5, 14.52, 12.2), D(12, 8.6, 1.1)],
  // A triangle split three ways. Belongs to every colour.
  prism: [F('oxblood', 12, 3.5, 12, 13.6, 3.2, 19.5), F('lapis', 12, 3.5, 20.8, 19.5, 12, 13.6), F('verdigris', 3.2, 19.5, 12, 13.6, 20.8, 19.5), P(12, 3.5, 20.8, 19.5, 3.2, 19.5), L(12, 3.5, 12, 13.6), L(12, 13.6, 3.2, 19.5), L(12, 13.6, 20.8, 19.5)],
  amethyst: [P(12, 3, 21, 12, 12, 21, 3, 12), L(12, 3, 12, 21), L(3, 12, 21, 12)],
  onyx: [C(12, 12, 8.4), D(12, 12, 3.4)],
  quartz: [P(12, 2, 20, 12, 12, 22, 4, 12), P(12, 7, 16, 12, 12, 17, 8, 12)],
  opal: [C(12, 12, 7.6), A(12, 12, 4.2, 200, 430), D(12, 8.4, 1)],
  amber: [C(12, 13, 7.4), P(8, 6, 16, 6, 12, 2), D(12, 13, 1.4)],
  jasper: [C(12, 12, 8.2), L(4.4, 9, 19.6, 9), L(4.2, 12, 19.8, 12), L(4.4, 15, 19.6, 15)],
  topaz: [P(12, 2.2, 20.4, 8, 20.4, 16, 12, 21.8, 3.6, 16, 3.6, 8), D(12, 12, 1.5)],
  lapis: [C(8.5, 12, 6.6), C(15.5, 12, 6.6), D(12, 12, 1.4)],
  obsidian: [P(12, 2, 22, 12, 12, 22, 2, 12), P(12, 6.5, 17.5, 12, 12, 17.5, 6.5, 12)],
  // A horseshoe magnet, its poles capped. Pulls a neighbor after it.
  chalcedony: [C(12, 14, 3.2), A(12, 12, 8, 180, 465), O(4, 6, 4, 12, 9, 9), A(12, 12, 5.5, 201, 313)],
  hematite: [L(4, 6, 12, 3), L(12, 3, 20, 6), L(20, 6, 18, 16), L(18, 16, 12, 21), L(12, 21, 6, 16), L(6, 16, 4, 6), L(12, 7, 12, 16), L(8, 10, 16, 10)],
  magnetic: [L(6, 3, 6, 13), L(18, 3, 18, 13), A(12, 13, 6, 0, 180), L(3.4, 6.5, 8.6, 6.5), L(15.4, 6.5, 20.6, 6.5)],
  // A jagged star, cracked through the middle. Scores hard, then flies apart.
  unstable: [P(...star(12, 12, 10.5, 5, 8)), O(9.5, 7.5, 12, 11, 10.5, 13, 13.5, 16.5)],
};

/** A star of `points` spikes, alternating between two radii, as a flat list for a closed polygon. */
function star(cx: number, cy: number, outer: number, inner: number, points: number): number[] {
  const out: number[] = [];
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = ((-90 + (180 * i) / points) * Math.PI) / 180;
    out.push(Math.round((cx + Math.cos(a) * r) * 100) / 100, Math.round((cy + Math.sin(a) * r) * 100) / 100);
  }
  return out;
}

/**
 * A crescent opening to the right: the outer rim from one horn round the left to the other, and the
 * inner rim back again, nearer the right. A flat list for a closed polygon.
 */
function crescent(cx: number, cy: number, r: number, bite: number): number[] {
  const out: number[] = [];
  const steps = 12;
  for (let i = 0; i <= steps; i++) {
    const a = ((40 + (280 * i) / steps) * Math.PI) / 180;
    out.push(Math.round((cx + Math.cos(a) * r) * 100) / 100, Math.round((cy + Math.sin(a) * r) * 100) / 100);
  }
  // The inner rim: a smaller circle shifted right, joining the horns.
  const ir = r * 0.82;
  const icx = cx + bite;
  for (let i = steps; i >= 0; i--) {
    const a = ((60 + (240 * i) / steps) * Math.PI) / 180;
    out.push(Math.round((icx + Math.cos(a) * ir) * 100) / 100, Math.round((cy + Math.sin(a) * ir) * 100) / 100);
  }
  return out;
}

/**
 * Auspices: the few points that favor the practitioner this Measure. Inlaid in gold beside
 * the point and gone once they have acted.
 */
export const AUSPICE_SIGILS: Record<AuspiceKind, Prim[]> = {
  // A wave over a still line: the water gives an action back.
  tide: [A(7.5, 13, 4.5, 200, 340), A(16.5, 11, 4.5, 20, 160), L(3, 19, 21, 19)],
  // A small flame over a dish: one line, twice.
  lamp: [P(12, 3, 15.2, 9.5, 12, 14, 8.8, 9.5), O(5, 15, 7, 19, 17, 19, 19, 15)],
  // A tied purse.
  purse: [P(8, 8, 16, 8, 19.5, 17.5, 4.5, 17.5), L(9, 5, 15, 5), D(12, 13, 1.4)],
  // A seed with its first leaf.
  seed: [O(12, 21, 12, 11), A(9, 11, 3, 270, 450), C(12, 18, 3.2)],
  // Three strokes of a current running right.
  current: [O(2.5, 8, 8, 6, 13.5, 8, 19, 6), O(2.5, 13, 8, 11, 13.5, 13, 19, 11), O(16, 15.5, 21.5, 12, 16, 8.5)],
  // Two lines meeting in a ringed point.
  confluence: [L(2, 2, 22, 22), L(22, 2, 2, 22), C(12, 12, 5), D(12, 12, 1.6)],
};

// The board cuts have tapered ends and open counters to keep the drawings legible at
// playing size. Coordinates follow the 24-unit sigils on the Workshop's stencils.
const goldCuts: Record<AuspiceKind, string> = {
  tide: 'M1 14Q5 3 13 10Q18 14 23 6Q20 18 11 13Q6 9 1 14ZM2 18Q12 16 22 18Q12 21 2 18Z',
  lamp: 'M13 1C13 5 17 6 16 10Q15 14 12 14C5 13 8 7 13 1ZM12 7Q9 11 12 12Q14 11 12 7ZM2 14Q12 19 22 14Q20 20 14 20L17 22H7L10 20Q4 20 2 14Z',
  purse: 'M7 2Q12 4 17 2L14 7H10ZM9 8H15C18 12 25 19 18 21Q12 23 6 21C-1 19 6 12 9 8ZM10 11Q2 20 12 19Q22 20 14 11ZM12 12L14 15L12 17L10 15Z',
  seed: 'M12 15C11 9 6 12 3 4Q11 3 12 9Q13 2 22 2Q21 9 15 10L14 15C20 21 11 26 8 20Q6 16 12 15ZM12 17A1.7 1.7 0 1 0 12.1 17Z',
  current: 'M1 9Q5 3 11 6Q15 8 18 5Q16 11 10 9Q5 7 1 9ZM1 16Q5 10 11 13Q14 14 17 13L15 10L23 13L16 20L17 16Q14 17 10 16Q5 14 1 16Z',
  confluence: 'M2 2L9 7Q12 5 15 7L22 2L17 9Q19 12 17 15L22 22L15 17Q12 19 9 17L2 22L7 15Q5 12 7 9ZM12 8.5A3.5 3.5 0 1 0 12.1 8.5ZM12 10L14 12L12 14L10 12Z',
};

export function auspiceMark(kind: AuspiceKind, seed = 0, surface: 'page' | 'board' = 'page'): string {
  if (surface === 'page') return sigilSvg(AUSPICE_SIGILS[kind], { seed: hash(kind) + seed, weight: 1.8, amp: 0.2 }, 'auspice-art');

  // The light catches the lower lip of the recess. Only the cut itself holds gold.
  const d = goldCuts[kind];
  return `<svg class="auspice-art" data-engraved viewBox="-1 -1 26 26" fill-rule="evenodd" stroke-linejoin="round" aria-hidden="true">
    <path d="${d}" transform="translate(.4 1)" fill="${ENAMEL.light}" stroke="${ENAMEL.light}" stroke-width="1.7"/>
    <path d="${d}" stroke="${INK.umber}" stroke-width="1.4" fill="${ENAMEL.rim}"/>
    <g transform="translate(.1 .5)">
      <path d="${d}" fill="${ENAMEL.gold}" opacity=".8"/>
      <path d="${d}" fill="${ENAMEL.light}" opacity=".64" style="clip-path:polygon(0 54%,100% 10%,100% 27%,0 71%)"/>
    </g>
  </svg>`;
}

export const ENGRAVING_SIGILS: Record<EngravingId, Prim[]> = {
  // A stepped bolt.
  empowered: [O(15, 1.5, 7.5, 12, 13.5, 12, 8.5, 22.5), L(13.5, 12, 16.5, 12)],
  // A milled coin edge around a pip.
  gilded: [C(12, 12, 8.2), D(12, 12, 2.8), ...rays(12, 12, 4.6, 6.4, 4, -45)],
  // A lozenge inside a lozenge: twice the stone.
  royal: [P(12, 1.8, 22.2, 12, 12, 22.2, 1.8, 12), P(12, 7, 17, 12, 12, 17, 7, 12)],
  // A triangle shining from every corner.
  prismatic: [P(12, 5, 19.5, 18, 4.5, 18), D(12, 13.6, 1.8), L(12, 5, 12, 1), L(19.5, 18, 22.8, 20.4), L(4.5, 18, 1.2, 20.4)],
  // An urn with a drop above it. Feeds the stone that stands here.
  infusion: [D(12, 2.8, 1.6), O(8, 6.5, 16, 6.5), P(9, 6.5, 15, 6.5, 17.5, 12.5, 14.5, 19, 9.5, 19, 6.5, 12.5), L(8.6, 12.5, 15.4, 12.5), L(7.5, 21.5, 16.5, 21.5)],
  // Stairs climbing to an arrow. Pays for arriving.
  momentum: [O(1.5, 19, 6.5, 19, 6.5, 14, 11.5, 14, 11.5, 9, 20, 9), O(16, 4.8, 20.5, 9, 16, 13.2)],
  // A stone set on a plinth.
  foundation: [C(12, 5.2, 3), L(7.5, 11, 16.5, 11), L(5, 15.5, 19, 15.5), L(2.5, 20, 21.5, 20)],
  // A compass star.
  discovery: [P(12, 1.8, 14, 10, 22.2, 12, 14, 14, 12, 22.2, 10, 14, 1.8, 12, 10, 10), D(12, 12, 1.2)],
  // A tuning fork: resonance passes through and keeps its voice.
  conductor: [O(7.5, 2, 7.5, 11, 12, 15.5, 16.5, 11, 16.5, 2), L(12, 15.5, 12, 22.5), A(12, 9, 11, 200, 235), A(12, 9, 11, 305, 340)],
  // A wax seal with a plus pressed into it, and the sound leaving it.
  'amplifying-seal': [C(9.5, 12, 6.6), L(9.5, 8.6, 9.5, 15.4), L(6.1, 12, 12.9, 12), A(10.5, 12, 9.6, -38, 38), A(10.5, 12, 12.8, -30, 30)],
  echo: [A(12, 12, 4, 200, 520), A(12, 12, 7.2, 200, 520), A(12, 12, 10.2, 210, 500)],
  sanctuary: [P(12, 2.4, 20.5, 8.5, 17, 20.5, 7, 20.5, 3.5, 8.5), L(7, 20.5, 17, 20.5)],
  convergence: [L(2, 12, 22, 12), L(12, 2, 12, 22), C(12, 12, 4.2), D(12, 12, 1.1)],
  reservoir: [P(4, 6, 20, 6, 17.5, 20, 6.5, 20), L(6.5, 13, 17.5, 13), L(7.4, 16.5, 16.6, 16.5)],
  anchor: [C(12, 5.2, 3), L(12, 8.2, 12, 18), L(6.5, 14, 17.5, 14), A(12, 18, 5.2, 20, 160)],
  lens: [O(3, 12, 12, 4.2, 21, 12), O(3, 12, 12, 19.8, 21, 12), L(12, 4.2, 12, 19.8)],
  'chromatic-seal': [C(12, 12, 8), F('oxblood', 12, 4.2, 16.6, 16.4, 12, 12), F('lapis', 12, 4.2, 12, 12, 7.4, 16.4), F('verdigris', 7.4, 16.4, 12, 12, 16.6, 16.4)],
  keystone: [P(6, 18, 12, 4, 18, 18), P(8.2, 18, 12, 9, 15.8, 18), L(4, 21, 20, 21)],
  palimpsest: [L(4, 6, 20, 6), L(4, 12, 20, 12), L(4, 18, 20, 18), L(6, 4, 16, 20)],
  crucible: [P(6, 5, 18, 5, 16, 12, 18.5, 20, 5.5, 20, 8, 12), L(9, 12, 15, 12)],
  // Two holes, and the way between them.
  forge: [P(2,6,22,6,17,12,14,12,14,17,19,20,5,20,10,17,10,12,7,12), L(12,1,12,4)],
  spring: [O(5,21,19,18,5,15,19,12,5,9,12,6), D(12,3,2)],
  pyre: [L(3,21,21,16), L(3,16,21,21), P(7,14,5,9,9,11,12,2,17,9,16,14), F('oxblood',10,14,12,9,14,14)],
  whirlpool: [A(12,12,9.5,30,190), A(12,12,9.5,210,370), A(12,12,6,120,280), A(12,12,6,300,460), D(12,12,2)],
  orchard: [O(6,21,12,18,18,21), L(12,4,12,18), O(4,10,12,15,20,10), C(5,7,3), C(19,7,3), D(12,4,2.5)],
  crossroads: [L(2,12,22,12), L(12,2,12,22), P(12,6,18,12,12,18,6,12), D(12,12,1.4)],
  bell: [P(3,17,6,12,6,8,9,5,15,5,18,8,18,12,21,17), C(12,3,1.5), D(12,20,1.6)],
  doppelganger: [C(9,12,7.5), C(15,12,7.5), D(6,12,1.2), D(18,12,1.2)],
  reversal: [O(3,7,21,7,16,2), O(21,17,3,17,8,22), L(21,7,16,12), L(3,17,8,12)],
  aqueduct: [L(2, 7, 22, 7), L(2, 10, 22, 10), A(7.5, 17, 4.5, 180, 360), A(16.5, 17, 4.5, 180, 360), L(3, 17, 3, 20), L(12, 17, 12, 20), L(21, 17, 21, 20), O(3, 3, 7, 4, 12, 3, 17, 4, 21, 3)],
  wormhole: [C(6, 17.5, 3.5), C(18, 6.5, 3.5), D(6, 17.5, 1.1), D(18, 6.5, 1.1), O(8.6, 15.2, 10.5, 11.5, 13.5, 12.5, 15.4, 8.8)],
  // A hand glass, with a glint across it.
  'looking-glass': [C(12, 9, 6.8), A(12, 9, 4.2, 195, 255), L(12, 15.8, 12, 22), L(9.5, 22, 14.5, 22)],
};

/** A small regular polygon, as a flat list for a closed polygon: the Eclipse's dark disk is one. */
function ngon(cx: number, cy: number, r: number, sides: number, rot = -90): number[] {
  const out: number[] = [];
  for (let i = 0; i < sides; i++) {
    const a = ((rot + (360 * i) / sides) * Math.PI) / 180;
    out.push(Math.round((cx + Math.cos(a) * r) * 100) / 100, Math.round((cy + Math.sin(a) * r) * 100) / 100);
  }
  return out;
}

/**
 * The innate types. These are the stone's own face, so they are heavier than an
 * inscription: an ingot for gold, a layered pearl for the Pearl (code: ruby), a
 * stepped flame for ember, two serpents for the trickster, a shape and its
 * reflection for mirror, a coronet of orbs for crown, a dark recess for void, two
 * rings that cannot be parted for eternal, a ghost with a second outline for the
 * phantom, a crescent for moonstone and a dark disk in its corona for the Eclipse.
 */
export const INTRINSIC_SIGILS: Record<IntrinsicId, Prim[]> = {
  stone: [D(6.5, 12, 1.8), D(12, 12, 1.8), D(17.5, 12, 1.8)],
  gold: [P(5, 17.5, 19, 17.5, 16.5, 12.5, 7.5, 12.5), P(8, 12.5, 16, 12.5, 14.2, 8, 9.8, 8), L(9.5, 15, 14.5, 15)],
  // The Pearl: a round body laid down a layer at a time, its luster on the shoulder.
  ruby: [C(12, 12, 8.6), C(13.1, 13.1, 5.6), C(14, 14, 2.7), D(8.3, 8.3, 1.4)],
  ember: [P(12, 2.5, 15.5, 9, 18, 7, 18.5, 14, 15, 20.5, 9, 20.5, 5.5, 14, 6, 7, 8.5, 9), O(12, 20.5, 12, 13, 10, 15.5), O(12, 13, 14, 15.5)],
  mirror: [L(12, 2.5, 12, 21.5), F(undefined, 10, 6, 10, 18, 3, 12), P(14, 6, 21, 12, 14, 18)],
  crown: [O(3.5, 18, 4.5, 8.5, 9, 13.5, 12, 6, 15, 13.5, 19.5, 8.5, 20.5, 18), L(3.5, 18, 20.5, 18), L(4.5, 21, 19.5, 21), D(4.5, 6.8, 1.5), D(12, 4.2, 1.5), D(19.5, 6.8, 1.5)],
  void: [F('lacquer', 12, 3.5, 17.5, 5.5, 20.5, 12, 17.5, 18.5, 12, 20.5, 6.5, 18.5, 3.5, 12, 6.5, 5.5), A(13.6, 10.6, 9.4, 200, 300)],
  trickster: [
    O(6, 18, 4, 14, 5, 11, 8, 9, 16, 15, 19, 13, 20, 10, 18, 6),
    O(6, 6, 9, 5, 12, 7, 13, 9), O(18, 18, 15, 19, 12, 17, 11, 15),
    F(undefined, 2, 6, 6, 3, 9, 5, 7, 8), F(undefined, 22, 18, 18, 21, 15, 19, 17, 16),
    F('lacquer', 5, 5, 6.5, 4.8, 6, 6.4), F('lacquer', 19, 19, 17.5, 19.2, 18, 17.6),
  ],
  phantom: [
    O(5, 18, 5, 9, 7, 5, 11, 3, 15, 5, 17, 9, 17, 19, 13, 16, 10, 20, 8, 16, 5, 18),
    D(9, 10, 1.25), D(13, 10, 1.25), O(18, 5, 20, 9, 20, 16),
  ],
  eternal: [C(8.2, 12, 5.2), C(15.8, 12, 5.2), D(12, 12, 1)],
  malachite: [P(12, 2, 21, 10, 12, 22, 3, 10), P(12, 7, 16, 11, 12, 16, 8, 11), D(12, 11, 1)],
  // A nodule with its top knocked off, and three crystals standing in it.
  geode: [P(2.5, 14, 7.5, 15.5, 12, 14, 16.5, 15.5, 21.5, 14, 19, 20.5, 12, 22, 5, 20.5), O(8.5, 14, 8.5, 6.5, 12, 2, 15.5, 6.5, 15.5, 14), L(12, 2, 12, 14), O(6, 14.5, 3.5, 9, 5, 6, 8.5, 9), O(18, 14.5, 20.5, 9, 19, 6, 15.5, 9)],
  // One face for three beasts: a lion's, with a goat's horns and a serpent under the chin.
  chimera: [P(8, 8, 16, 8, 17.5, 12, 15, 17, 9, 17, 6.5, 12), O(8, 8, 6.5, 4, 2, 3.5, 2.5, 7), O(16, 8, 17.5, 4, 22, 3.5, 21.5, 7), D(9.8, 11.4, 1), D(14.2, 11.4, 1), L(10.8, 14.4, 13.2, 14.4), O(4, 17, 7, 21, 15, 21.5, 18.5, 18, 21, 16)],
  // A crescent moon, and the two marks it gathers.
  moonstone: [P(...crescent(10.5, 12, 8.4, 4.2)), D(19.5, 8, 1.3), D(19.5, 16, 1.3)],
  // A dark disk with its corona: the light around what it has taken in.
  eclipse: [F('lacquer', ...ngon(12, 12, 6.2, 16)), C(12, 12, 6.6), ...rays(12, 12, 8.6, 11.2, 12, -90, 1.2)],
};

/** The workshop's five jobs, each drawn as the tool that does it. */
export const SERVICE_SIGILS: Record<ServiceId, Prim[]> = {
  // A chisel coming down on a block.
  carve: [P(14.5, 2, 17.5, 3.5, 12.5, 12.5, 10, 11), P(10, 11, 12.5, 12.5, 10.8, 15.2, 8.6, 14), P(3, 17, 21, 17, 21, 21.5, 3, 21.5), L(6.5, 19.2, 9, 19.2)],
  // A stone, struck out.
  cull: [C(12, 12, 7.6), L(3.5, 20.5, 20.5, 3.5), L(5, 4, 8, 7)],
  // A dye pot, a drop falling in.
  dye: [O(3.5, 11, 4.5, 19, 7, 21.5, 17, 21.5, 19.5, 19, 20.5, 11), L(2.5, 11, 21.5, 11), O(6, 14.5, 18, 14.5), P(12, 1.5, 14, 5.5, 12, 7.5, 10, 5.5)],
  // A stone and its copy, offset.
  replicate: [C(9, 10, 6), C(15, 14, 6), D(9, 10, 1.3), D(15, 14, 1.3)],
  // A burnisher on a stone, a glint coming off it.
  polish: [C(10, 14, 6.6), O(15, 2, 22, 9), L(13, 4, 20, 11), L(15, 2, 13, 4), L(22, 9, 20, 11), L(4.5, 4.5, 6.5, 6.5), L(3, 9, 5.5, 9)],
};

export interface SigilStyle {
  /** Line weight in sigil units (the sigil is 24 wide). */
  weight?: number;
  /** Hand wobble in sigil units. */
  amp?: number;
  /** Seed for the wobble. */
  seed?: number;
  /** Stroke and solid fill. Use currentColor to let CSS decide. */
  ink?: string;
  /** Engraved: a dark cut sits under the bright line. */
  cut?: string | null;
  /** How far the cut shows below the line. */
  depth?: number;
}

function pairs(p: number[]): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i + 1 < p.length; i += 2) out.push({ x: p[i], y: p[i + 1] });
  return out;
}

function polyline(points: Pt[], r: Rand, amp: number): string {
  let d = '';
  for (let i = 0; i < points.length - 1; i++) {
    const seg = roughLine(points[i].x, points[i].y, points[i + 1].x, points[i + 1].y, r, amp, 3);
    d += i === 0 ? seg : seg.replace(/^M/, 'L');
  }
  return d;
}

function primPaths(prims: Prim[], r: Rand, amp: number): { stroke: string; fills: { d: string; tone?: InkName }[] } {
  let stroke = '';
  const fills: { d: string; tone?: InkName }[] = [];
  for (const prim of prims) {
    if (prim.k === 'L') stroke += roughLine(prim.p[0], prim.p[1], prim.p[2], prim.p[3], r, amp, 3);
    else if (prim.k === 'O') stroke += polyline(pairs(prim.p), r, amp);
    else if (prim.k === 'P') stroke += roughPoly(pairs(prim.p), r, amp * 0.9);
    else if (prim.k === 'C') {
      if (prim.p[2] > 0.1) stroke += roughCircle(prim.p[0], prim.p[1], prim.p[2], r, amp * 0.7, 14);
    } else if (prim.k === 'A') stroke += roughArc(prim.p[0], prim.p[1], prim.p[2], prim.p[3], prim.p[4], r, amp * 0.7);
    else if (prim.k === 'D') fills.push({ d: roughCircle(prim.p[0], prim.p[1], prim.p[2], r, amp * 0.3, 8) });
    else if (prim.k === 'F') fills.push({ d: roughPoly(pairs(prim.p), r, amp * 0.5), tone: prim.tone });
  }
  return { stroke, fills };
}

/**
 * The inner markup of a sigil in 24-unit space. Wrap it in an <svg viewBox="0 0 24 24">
 * or a <g transform>. With a cut colour it reads as engraved: the groove, then the
 * bright edge of the cut slightly above it.
 */
export function drawSigil(prims: Prim[], style: SigilStyle = {}): string {
  const weight = style.weight ?? 1.7;
  const amp = style.amp ?? 0.22;
  const ink = style.ink ?? 'currentColor';
  const depth = style.depth ?? 0.7;
  const { stroke, fills } = primPaths(prims, rand(style.seed ?? 7), amp);
  const layer = (color: string, dy: number, width: number, opacity: number, toned: boolean) => {
    const filled = fills.map((fill) => {
      const fc = toned && fill.tone ? INK[fill.tone] : color;
      return `<path d="${fill.d}" fill="${fc}" stroke="none"/>`;
    }).join('');
    return `<g transform="translate(0 ${dy})" opacity="${opacity}">${filled}<path d="${stroke}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/></g>`;
  };
  const cut = style.cut ? layer(style.cut, depth, weight * 1.35, 0.6, false) : '';
  return `${cut}${layer(ink, 0, weight, 1, true)}`;
}

export function sigilSvg(prims: Prim[], style: SigilStyle = {}, className = 'sigil'): string {
  return `<svg class="${className}" viewBox="-1 -1 26 26" aria-hidden="true">${drawSigil(prims, style)}</svg>`;
}

export function stoneSigil(type: StoneType, style: SigilStyle = {}, className?: string): string {
  return sigilSvg(STONE_SIGILS[type], { seed: hash(type), ...style }, className);
}

// Full silhouettes for the Workshop cuts. Older saves use the same recessed edge
// around the original line drawings, including the Chromatic Seal's three inks.
const boardCuts: Partial<Record<EngravingId, string>> = {
  forge: 'M1 6H23Q21 12 15 13Q14 18 20 19V21H4V19Q10 18 9 13Q3 12 1 6ZM5 8Q12 15 19 8ZM12 0L14 3L12 5L10 3Z',
  crossroads: 'M12 0L14 6L18 10L24 12L18 14L14 18L12 24L10 18L6 14L0 12L6 10L10 6ZM12 7L7 12L12 17L17 12ZM12 10L14 12L12 14L10 12Z',
  bell: 'M10 4C8 0 16 0 14 4C21 6 17 12 22 17Q12 20 2 17C7 12 3 6 10 4ZM6 16H18C15 13 18 6 12 6S9 13 6 16ZM9 20H15Q12 25 9 20Z',
  wormhole: 'M9 14Q10 10 13 10C11 -1 27 0 22 10Q20 14 15 11Q12 12 11 15C15 26 -3 24 2 15Q4 11 9 14ZM18 4A3 3 0 1 0 18.1 4ZM6.5 14.7A3 3 0 1 0 6.6 14.7Z',
  'looking-glass': 'M10 17A8 8 0 1 1 14 17L16 23H8ZM12 3.5A5.7 5.7 0 1 0 12.1 3.5ZM8 11Q7 5 14 5Q10 6 8 11Z',
  spring: 'M12 1Q17 7 12 7Q7 7 12 1ZM7 8Q31 10 12 14Q4 15 13 16C28 19 12 22 4 22L16 19Q-7 15 11 12Q19 11 7 8Z',
  palimpsest: 'M1 6Q7 3 23 5Q17 8 1 6ZM1 12Q7 9 23 11Q17 14 1 12ZM1 18Q7 15 23 17Q17 20 1 18Z',
  pyre: 'M3 22L12 20L21 22L22 20L17 19L22 17L21 15L12 18L3 15L2 17L7 19L2 20ZM7 14Q2 11 6 5Q6 9 9 9Q8 5 13 0Q13 5 17 7L18 4Q22 11 16 14Q17 11 12 7Q8 12 10 15Z',
  whirlpool: 'M1 15C-1 3 14 -4 21 7C13 1 3 6 1 15ZM23 9C25 21 10 28 3 17C11 23 21 18 23 9ZM6 15Q6 4 17 8Q9 8 6 15ZM18 9Q18 20 7 16Q15 16 18 9ZM12 10A2 2 0 1 0 12.1 10Z',
  orchard: 'M11 11L12 5L13 11L22 9L14 14Q13 19 21 21L12 20L3 21Q11 19 10 14L2 9ZM5 3A3 3 0 1 0 5.1 3ZM19 3A3 3 0 1 0 19.1 3ZM12 0A2 2 0 1 0 12.1 0Z',
  prismatic: 'M12 0L13.5 5L20 17L24 21L18 19H6L0 21L4 17L10.5 5ZM12 7L7 17H17ZM12 11L14 14L12 16L10 14Z',
  sanctuary: 'M12 1L22 8L18 21H6L2 8ZM12 4L5 9L8 19H10V15Q12 11 14 15V19H16L19 9Z',
  echo: 'M2 8A11 11 0 1 1 2 16L4 16A9 9 0 1 0 4 8ZM5.6 9A7 7 0 1 1 5.6 15L8 15A5 5 0 1 0 8 9ZM10 10A3 3 0 1 1 10 14Q14 12 10 10Z',
};

/** An engraving mark. Coloured by CSS (currentColor), so it can light up. */
export function engravingMark(id: EngravingId, seed = 0, surface: 'page' | 'board' = 'page'): string {
  const style = { seed: hash(id) + seed, amp: 0.25 };
  if (surface === 'page') return sigilSvg(ENGRAVING_SIGILS[id], { ...style, weight: 2.1 }, 'engrave-art');

  const d = boardCuts[id];
  const slash = id === 'palimpsest' ? '<path d="M5 1Q13 9 18 23Q10 15 5 1Z"/>' : '';
  const shape = d ? `<path d="${d}"/>${slash}` : null;
  const cut = shape
    ? `<g fill="${ENAMEL.light}" transform="translate(.5 1.2)">${shape}</g>
       <g fill="currentColor">${shape}</g>
       <g fill="${INK.brass}" opacity=".34" transform="translate(.25 .8)">${shape}</g>`
    : drawSigil(ENGRAVING_SIGILS[id], { ...style, weight: 2.3, depth: 1, cut: ENAMEL.light });
  return `<svg class="engrave-art" data-engraved viewBox="-1 -1 26 26" fill-rule="evenodd" aria-hidden="true">${cut}</svg>`;
}

/** Enamel colors follow the Workshop labels. The silhouette also identifies each tier. */
const settings = {
  common:    { metal: '#d99b61', shine: '#ffdfab', shadow: '#81472c', face: '#533126', glow: '#894e34', ink: '#ffebc7' },
  uncommon:  { metal: '#91cba4', shine: '#ebffda', shadow: '#347664', face: '#0b423d', glow: '#167263', ink: '#fff2be' },
  rare:      { metal: '#9cbfe5', shine: '#f1fbff', shadow: '#4567a0', face: '#192e60', glow: '#3059a0', ink: '#fff1be' },
  legendary: { metal: '#ffc353', shine: '#fff5ac', shadow: '#a95717', face: '#67182c', glow: '#ad3341', ink: '#ffe686' },
};

function mount(rarity: Rarity): string {
  const { metal, shine, shadow, face, glow } = settings[rarity];
  const legendary = rarity === 'legendary';
  const radius = legendary ? 12.9 : 14.5;
  const inside = radius - 2.25;
  const facets = rarity === 'rare' ? 8 : legendary ? 12 : rarity === 'uncommon' ? 6 : 0;
  const detail = Array.from({ length: facets }, (_, i) => {
    const rotate = `rotate(${i * 360 / facets} 16 16)`;
    if (legendary) return `<g transform="${rotate}"><path d="M12.8 4L16 .2 19.2 4Z" fill="${metal}" stroke="#35151a" stroke-width=".5"/><path d="M16 .6L18.6 3.8H16Z" fill="${shadow}"/></g>`;
    if (rarity === 'rare') return `<path transform="${rotate}" d="M16 .4L18.1 2.5L16 4.6L13.9 2.5Z" fill="${i % 2 ? face : shine}" stroke="${shadow}" stroke-width=".65"/>`;
    return `<circle transform="${rotate}" cx="16" cy="2.5" r="1.5" fill="${shine}" stroke="${shadow}" stroke-width=".75"/>`;
  }).join('');
  const shape = rarity === 'rare'
    ? '<path d="M10 1H22L31 10V22L22 31H10L1 22V10Z"/>'
    : `<circle cx="16" cy="16" r="${radius}"/>`;
  return `<g stroke="#211413" stroke-width=".75">
    <g fill="${shadow}" transform="translate(0 1.1)">${shape}</g>
    <g fill="${metal}">${shape}</g>
    <circle cx="16" cy="16" r="${radius - 1.2}" fill="none" stroke="${shine}" stroke-width=".9" stroke-dasharray="${rarity === 'common' ? '.65 1.55' : '20 8'}"/>
    <circle cx="16" cy="16" r="${inside}" fill="${face}"/>
    <circle cx="16" cy="16" r="${inside - 1}" fill="none" stroke="${glow}" stroke-width="1.2"/>
    <path d="M8 10 Q14 1 24 10 Q16 7 8 10" fill="${shine}" stroke="none" opacity=".13"/>
    ${detail}
  </g>`;
}

export function relicMedallion(id: RelicId, seed = 0): string {
  // The new look draws each relic as the object it is; the medallion stays for the old look. The
  // drawings follow the game in a chunk of their own (relics/shelf.ts): until they arrive an empty
  // mark keeps the relic's place, and fetchRelicArt fills it where it stands. Should they fail to
  // arrive, the medallion stands in, marked so that it gives way to the object if a later fetch brings it.
  let standIn = '';
  if (LOOK_NEW) {
    const drawings = relicBook();
    if (drawings?.hasRelicObject(id)) return drawings.relicObject(id, seed);
    if (!drawings && !relicBookFailed()) return `<i data-relic-wait="${id}" data-relic-seed="${seed}" hidden></i>`;
    if (!drawings) standIn = ` data-relic-stand="${id}" data-relic-seed="${seed}"`;
  }
  const rarity = RELIC_DEFS[id].rarity;
  const scale = rarity === 'legendary' ? .81 : .9;
  const tint = id === 'scarlet-seal' || id === 'crimson-harvest' || id === 'bloodline' || id === 'the-red-king' ? '#ff987e'
    : id === 'indigo-seal' || id === 'blue-moon' || id === 'the-undertow' || id === 'the-blue-hour' ? '#9edbff'
    : id === 'jade-seal' || id === 'emerald-ledger' || id === 'the-golden-bough' || id === 'the-merchant-king' ? '#a0f1a7' : settings[rarity].ink;
  const illustration = RELIC_ART[id];
  const offset = (rand(hash(id) + seed)() * .25 + .75).toFixed(2);
  return `<svg class="medallion rarity-${rarity}" viewBox="0 0 32 33.5" aria-hidden="true"${standIn}>
    ${mount(rarity)}
    <g transform="translate(16 16) scale(${scale}) translate(-12 -12)" stroke-linejoin="round" stroke-linecap="round">
      <g transform="translate(0 ${offset})" stroke="#150f13" stroke-width="2.45" fill="none" opacity=".75">${illustration}</g>
      <g fill="none" stroke="${tint}" stroke-width="1.95">${illustration}</g>
    </g>
  </svg>`;
}

/**
 * Fetches the relics' drawings, and fills in any place kept for one on the page. Once they come, the
 * medallions that stood in for them while a fetch had failed give way to them where they stand.
 */
export function fetchRelicArt(): Promise<void> {
  return fetchRelicBook().then((drawings) => {
    if (typeof document === 'undefined') return;
    for (const mark of document.querySelectorAll<HTMLElement | SVGElement>(drawings ? '[data-relic-wait], [data-relic-stand]' : '[data-relic-wait]')) {
      const id = (mark.dataset.relicWait ?? mark.dataset.relicStand) as RelicId;
      mark.outerHTML = relicMedallion(id, Number(mark.dataset.relicSeed) || 0);
    }
  });
}

/** A miniature of the same setting on Workshop price labels. */
export function rarityMark(rarity: Rarity, _seed = 0): string {
  return `<svg class="rarity-mark" viewBox="0 0 32 33.5" aria-hidden="true">${mount(rarity)}<circle cx="16" cy="16" r="5" fill="${settings[rarity].ink}"/></svg>`;
}

/** The medallion the Workshop and the tests both draw. */
export function relicSvg(id: RelicId): string {
  return relicMedallion(id);
}

export function intrinsicSigil(id: IntrinsicId, style: SigilStyle = {}, className?: string): string {
  return sigilSvg(INTRINSIC_SIGILS[id], { seed: hash(`innate${id}`), ...style }, className);
}

export function serviceSigil(id: ServiceId, style: SigilStyle = {}, className?: string): string {
  return sigilSvg(SERVICE_SIGILS[id], { seed: hash(`job${id}`), ...style }, className);
}
