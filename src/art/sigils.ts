import { RELIC_ART } from './relic-art';
import { RELIC_DEFS, RELIC_IDS } from '../game/defs';
import type { AuspiceKind, EngravingId, IntrinsicId, Rarity, RelicId, ServiceId, StoneType } from '../game/types';
import { INK, type InkName } from './palette';
import { hash, rand, roughArc, roughCircle, roughLine, roughPoly, type Pt, type Rand } from './rough';
import { LOOK_NEW } from '../look';
import { fetchRelicBook, relicBook, relicBookFailed } from './relics/shelf';

/**
 * Sigils. One geometric grammar, drawn on a 24-unit square:
 * circles and dots for value, steps and chevrons for growth, rays for
 * reward, brackets for space, triangles for the wild. Stones, engravings
 * and relics all speak it, each with its own accent:
 *
 *   inscriptions (cut into stones)  bare, centred, no frame
 *   engravings   (cut into points)  sharp and simple, readable at 14px
 *   relics       (kept on the case) set in a milled medallion
 *   innate types (born into stones) heavier, the stone's own face
 *   services     (the workshop)     a tool, drawn the way it is held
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

function rayAt(cx: number, cy: number, r0: number, r1: number, deg: number): Prim {
  const a = (deg * Math.PI) / 180;
  return L(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0, cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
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
  obsidian: [P(12, 2, 22, 12, 12, 22, 2, 12), P(12, 6.5, 17.5, 12, 12, 17.5, 6.5, 12)],
  // A horseshoe magnet, its poles capped. Pulls a neighbor after it.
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
 * Auspices: the few points that favor the practitioner this Measure. Smaller and lighter than an
 * engraving, drawn in gilt beside the point rather than cut into it, and gone once they have acted.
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

export function auspiceMark(kind: AuspiceKind, seed = 0): string {
  return sigilSvg(AUSPICE_SIGILS[kind], { seed: hash(kind) + seed, weight: 1.8, amp: 0.2 }, 'auspice-art');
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
  wormhole: [C(6, 17.5, 3.5), C(18, 6.5, 3.5), D(6, 17.5, 1.1), D(18, 6.5, 1.1), O(8.6, 15.2, 10.5, 11.5, 13.5, 12.5, 15.4, 8.8)],
  // A hand glass, with a glint across it.
  'looking-glass': [C(12, 9, 6.8), A(12, 9, 4.2, 195, 255), L(12, 15.8, 12, 22), L(9.5, 22, 14.5, 22)],
};

/**
 * A small regular polygon, flat, for drawing the ordinary colors by their own shapes in a sigil:
 * eight sides for the round red, four turned square for blue, six for green.
 */
function ngon(cx: number, cy: number, r: number, sides: number, rot = -90): number[] {
  const out: number[] = [];
  for (let i = 0; i < sides; i++) {
    const a = ((rot + (360 * i) / sides) * Math.PI) / 180;
    out.push(Math.round((cx + Math.cos(a) * r) * 100) / 100, Math.round((cy + Math.sin(a) * r) * 100) / 100);
  }
  return out;
}

/**
 * Every relic has its own drawing. Each says what the relic does in the house grammar: dots for
 * stones, lines for mills, rays and arcs for sound, steps for growth, coins for the purse. Three
 * colors appear only where a relic is about color. They are read at the size of a medallion on
 * the case, so each keeps to a few strokes and a silhouette of its own.
 */
const HAND_RELICS: Record<RelicId, Prim[]> = {
  ouroboros: [A(12, 12.5, 7.6, -40, 262), F(undefined, 19.6, 5.4, 18.4, 10.6, 14.6, 6.4), D(17.6, 7.2, 0.6)],
  'twin-crown': [P(2, 16.5, 2, 9.5, 4.6, 12, 6.5, 7, 8.4, 12, 11, 9.5, 11, 16.5), P(13, 16.5, 13, 9.5, 15.6, 12, 17.5, 7, 19.4, 12, 22, 9.5, 22, 16.5), L(1, 19.5, 23, 19.5)],
  'architects-seal': [P(4, 20.5, 4, 3.5, 20.5, 20.5), A(4, 20.5, 10, -90, 0), P(7.5, 17, 7.5, 12.5, 11.8, 17)],
  'opening-move': [L(1.5, 16, 22.5, 16), A(12, 16, 5.2, 180, 360), ...[-90, -55, -125, -22, -158].map((a) => rayAt(12, 16, 7.3, a === -90 ? 11.6 : 10, a)), L(6, 19.5, 18, 19.5)],
  traveler: [L(5, 21.5, 10.5, 2.5), L(19, 21.5, 13.5, 2.5), L(12, 20, 12, 17.2), L(12, 13.6, 12, 11.6), L(12, 8.4, 12, 7.2)],
  brotherhood: [C(5, 12, 3.4), C(12, 12, 3.4), C(19, 12, 3.4), L(1.5, 6.6, 22.5, 6.6), L(1.5, 17.4, 22.5, 17.4)],
  communion: [C(12, 6, 3.3), P(3, 14.5, 9.4, 14.5, 9.4, 20.9, 3, 20.9), P(17.8, 14, 21.6, 20.9, 14, 20.9), L(9.4, 8, 6.2, 14.5), L(14.6, 8, 17.6, 14)],
  'empty-throne': [O(5.5, 21, 5.5, 3, 10, 3, 10, 11.5, 18.5, 11.5, 18.5, 21), L(10, 15.5, 18.5, 15.5), L(3, 21.5, 21, 21.5), D(14.2, 7.6, 1)],
  'merchants-coin': [P(4.5, 17.5, 18.5, 17.5, 18.5, 21, 4.5, 21), P(6.2, 13, 20, 13, 20, 16.5, 6.2, 16.5), P(4, 8.5, 17.8, 8.5, 17.8, 12, 4, 12), C(11.5, 4.4, 2.6)],
  'alchemists-eye': [O(1.5, 12, 12, 4.5, 22.5, 12), O(1.5, 12, 12, 19.5, 22.5, 12), P(12, 8.4, 15.8, 15, 8.2, 15), D(12, 12.8, 1)],
  hourglass: [L(4, 2.2, 20, 2.2), L(4, 21.8, 20, 21.8), P(6.2, 2.2, 17.8, 2.2, 12, 12, 6.2, 21.8, 17.8, 21.8, 12, 12), F(undefined, 9.2, 18.2, 14.8, 18.2, 16.6, 21.2, 7.4, 21.2)],
  'master-mason': [P(2.5, 16.5, 11.3, 16.5, 11.3, 21, 2.5, 21), P(12.7, 16.5, 21.5, 16.5, 21.5, 21, 12.7, 21), P(7.2, 11, 16.8, 11, 16.8, 15.4, 7.2, 15.4), P(9.4, 9.8, 12, 4.4, 14.6, 9.8)],
  // An overbalanced wheel: weights that never stop falling.
  perpetuity: [C(12, 12, 8.6), D(12, 12, 1.4), ...rays(12, 12, 1.6, 8.6, 5, -90), ...[0, 1, 2, 3, 4].map((i) => {
    const a = ((-90 + i * 72 + 18) * Math.PI) / 180;
    return D(12 + Math.cos(a) * 6.4, 12 + Math.sin(a) * 6.4, 1.15);
  })],
  // A bell horn: what goes in comes out louder.
  amplifier: [P(2, 9.5, 7, 9.5, 15.5, 3.5, 15.5, 20.5, 7, 14.5, 2, 14.5), A(15.5, 12, 3.6, -60, 60), A(15.5, 12, 6.6, -50, 50)],
  // One stone in a moat, the bridges drawn up.
  isolation: [D(12, 12, 2.6), O(3, 7, 3, 3, 7, 3), O(17, 3, 21, 3, 21, 7), O(21, 17, 21, 21, 17, 21), O(7, 21, 3, 21, 3, 17), L(9.5, 3, 14.5, 3), L(9.5, 21, 14.5, 21)],
  // The ground answers late: a seismograph line, then the rings.
  aftershock: [O(1.5, 17, 5, 17, 7, 12.5, 9, 20.5, 11.5, 9, 13.5, 17, 15.5, 17), A(19.5, 17, 2.6, 180, 360), A(19.5, 17, 4.8, 190, 350), A(19.5, 17, 7.2, 200, 340)],
  // A serpent, and the echo of the serpent inside it.
  'ouroboric-echo': [A(12, 12, 9, -30, 270), F(undefined, 19.8, 6.8, 18.8, 11.6, 15, 7.6), A(12, 12, 4.8, 20, 120), A(12, 12, 4.8, 160, 260), A(12, 12, 4.8, 300, 340)],
  // A hermit's lantern: one light, a lot of empty room around it.
  'the-hermit': [L(12, 1.5, 12, 4), P(8, 4, 16, 4, 17.5, 7, 6.5, 7), P(7, 7, 17, 7, 16, 19, 8, 19), F(undefined, 12, 9.5, 13.8, 13, 12, 16.5, 10.2, 13), L(6.5, 21.5, 17.5, 21.5)],
  // ── Formations and lines ──
  // A compass over three stones on one line: the mill from first principles.
  'first-principles': [L(3, 18, 21, 18), D(5, 18, 1.9), D(12, 18, 1.9), D(19, 18, 1.9), L(12, 3, 7, 13.5), L(12, 3, 17, 13.5), D(12, 3, 1.3), A(12, 3, 7.4, 63, 117)],
  // The plan: a square, the circle it holds, the lozenge inside that.
  'the-grand-design': [P(3, 3, 21, 3, 21, 21, 3, 21), C(12, 12, 6.6), P(12, 5.4, 18.6, 12, 12, 18.6, 5.4, 12), D(12, 12, 1.1)],
  // A bell, its clapper, and the air ringing either side.
  'the-ninth-bell': [P(7.2, 17.5, 7.4, 10.5, 9, 6.6, 12, 5, 15, 6.6, 16.6, 10.5, 16.8, 17.5), L(4.5, 18, 19.5, 18), D(12, 20.6, 1.6), C(12, 3.4, 1.3), L(1.6, 9.5, 4.4, 11), L(1.4, 13.8, 4.2, 13.8), L(22.4, 9.5, 19.6, 11), L(22.6, 13.8, 19.8, 13.8)],
  // A stele with the same text in three scripts.
  'the-rosetta-stone': [P(4.5, 21.5, 4.5, 6, 7, 2.8, 17, 2.8, 19.5, 6, 19.5, 21.5), L(7.5, 8, 16.5, 8), O(7.5, 12.8, 9, 11.4, 10.5, 12.8, 12, 11.4, 13.5, 12.8, 15, 11.4, 16.5, 12.8), D(8.5, 17, 1), D(11, 17, 1), D(13.5, 17, 1), D(16, 17, 1)],
  // A page: one line struck out, the line written again beneath it.
  'the-second-draft': [P(5, 2.5, 16, 2.5, 19, 5.5, 19, 21.5, 5, 21.5), O(16, 2.5, 16, 5.5, 19, 5.5), L(7.5, 9, 15.5, 9), L(7, 11, 16.5, 7.2), L(7.5, 14, 16.5, 14), L(7.5, 18, 13, 18)],
  // The board's rings, one inside another, crowned.
  'crown-of-rings': [O(4, 9, 5.5, 3, 9, 6.6, 12, 2, 15, 6.6, 18.5, 3, 20, 9), P(4, 9, 20, 9, 20, 22, 4, 22), P(8, 12.6, 16, 12.6, 16, 18.4, 8, 18.4), D(12, 15.5, 1.3)],
  // Three colors at the corners of one pact, and a step up in the middle.
  'threefold-pact': [P(12, 2.5, 21.5, 19.5, 2.5, 19.5), F('oxblood', 12, 5.2, 14, 8.2, 12, 11.2, 10, 8.2), F('lapis', 16.4, 13.4, 19, 15.2, 18, 18, 15, 16.6), F('verdigris', 7.6, 13.4, 9, 16.6, 6, 18, 5, 15.2), O(9.4, 16.8, 12, 14, 14.6, 16.8)],
  // A stone leaving the gap it made in one line for the line beneath, which it completes.
  'the-changeling': [L(3, 4.4, 9.6, 4.4), L(14.4, 4.4, 21, 4.4), D(4.6, 4.4, 1.6), C(12, 4.4, 2), D(19.4, 4.4, 1.6), A(12, 12, 5, -76, 64), F(undefined, 12.76, 17.09, 17.33, 17.72, 15.61, 13.45), L(3, 19.6, 21, 19.6), D(4.6, 19.6, 1.6), D(12, 19.6, 2.1), D(19.4, 19.6, 1.6)],
  // An arch on two piers that never met, and the wedge cut to hold them both.
  'the-keystone': [A(12, 18, 9, 180, 360), A(12, 18, 5, 180, 360), rayAt(12, 18, 5, 9, 210), rayAt(12, 18, 5, 9, 240), rayAt(12, 18, 5, 9, 300), rayAt(12, 18, 5, 9, 330), F(undefined, 9.39, 7.52, 14.61, 7.52, 13.06, 13.73, 10.94, 13.73), P(3, 18, 7, 18, 7, 22, 3, 22), P(17, 18, 21, 18, 21, 22, 17, 22)],
  // A bowl on three legs, no two of them touching: level on any floor.
  'the-tripod': [L(5.5, 5.5, 18.5, 5.5), A(12, 5.5, 5.5, 0, 180), L(8.11, 9.39, 4.2, 21), L(12, 11, 12, 21.4), L(15.89, 9.39, 19.8, 21), D(4.2, 21, 1.3), D(12, 21.4, 1.3), D(19.8, 21, 1.3)],
  // A birdcage: a collection of creatures no two alike.
  'the-menagerie': [C(12, 2.4, 1.3), A(12, 12, 8.2, 180, 360), L(3.8, 12, 3.8, 21), L(20.2, 12, 20.2, 21), L(2.8, 21, 21.2, 21), L(9, 4.4, 9, 21), L(15, 4.4, 15, 21), L(3.8, 15.5, 20.2, 15.5)],
  // ── Stones and their natures ──
  // A plain pebble, and the light on it.
  'the-unremarkable': [P(3.8, 14.5, 5.8, 8.2, 11, 5.4, 17.2, 6.4, 20.6, 11, 19.2, 17.2, 13, 19.6, 7, 18.6), A(11, 10.8, 3.4, 200, 265)],
  // An ember held in a cupped hand: it came back.
  'second-life': [P(12, 2.6, 15.6, 8, 15.4, 11.6, 12, 14, 8.6, 11.6, 8.4, 8), F(undefined, 12, 7, 13.6, 10, 12, 12, 10.4, 10), A(12, 12, 9.2, 25, 155), L(2.8, 14.6, 4.6, 12.4), L(21.2, 14.6, 19.4, 12.4)],
  // A frame inside a frame inside a frame: a corridor of mirrors.
  'hall-of-mirrors': [P(2.5, 2.5, 21.5, 2.5, 21.5, 21.5, 2.5, 21.5), P(8.5, 8.5, 15.5, 8.5, 15.5, 15.5, 8.5, 15.5), L(2.5, 2.5, 8.5, 8.5), L(21.5, 2.5, 15.5, 8.5), L(2.5, 21.5, 8.5, 15.5), L(21.5, 21.5, 15.5, 15.5), D(12, 12, 1.2)],
  // A family tree whose fruit is coins.
  'gilded-lineage': [L(12, 21, 12, 10), L(12, 14, 6, 9.2), L(12, 14, 18, 9.2), C(5.4, 7, 2.6), C(18.6, 7, 2.6), C(12, 5, 2.6), L(7, 21.2, 17, 21.2)],
  // A cut gem over two rising chevrons: growth, twice.
  redoubled: [P(9, 2.5, 15, 2.5, 17, 5, 12, 10, 7, 5), L(7, 5, 17, 5), O(4.5, 15.5, 12, 11, 19.5, 15.5), O(4.5, 21, 12, 16.5, 19.5, 21)],
  // A quill, and the full stop it has just made.
  'apprentice': [O(4,20,7,13,16,4,20,8,11,17,4,20),L(7,13,11,17),L(14,20,21,20)],
  'historian': [P(3,5,9,5,12,8,15,5,21,5,21,19,15,19,12,21,9,19,3,19),L(12,8,12,20),L(6,10,9,10),L(15,13,18,13)],
  'scavenger': [P(2,13,8,10,12,4,15,9,22,11,17,14,12,18,6,17),D(12,9,1),L(11,18,11,21)],
  'ashes-to-ashes': [O(4,14,8,20,16,20,20,14,4,14),O(8,11,6,8,9,4),O(14,11,12,7,15,3),D(18,8,1)],
  'butcher': [P(4,4,15,4,15,13,4,11),O(15,5,21,5,21,8,15,8),D(7,7,1),L(4,18,20,18)],
  'miser': [P(8,4,16,4,14,8,20,15,17,21,7,21,4,15,10,8),L(7,8,17,8),C(12,15,2.6)],
  'crimson-harvest': [F('oxblood',3,11,9,9,12,14,7,20),F('oxblood',12,14,16,9,21,11,17,20),O(12,13,12,6,18,3),P(12,9,5,8,4,4,9,5)],
  'blue-moon': [O(15,3,8,5,4,11,6,17,12,21,19,18,12,16,10,10,15,3),F('lapis',17,6,20,10,17,14,14,10)],
  'emerald-ledger': [P(5,3,19,3,19,21,5,21),L(8,4,8,20),F('verdigris',14,6,17,12,14,18,11,12)],
  'understudy': [O(3,6,13,6,12,13,8,16,4,13,3,6),O(14,10,21,10,20,17,16,20,12,17),D(6,10,1),D(10,10,1),D(17,14,1)],
  'haunted-ground': [O(6,18,6,8,9,4,15,4,18,8,18,18),L(3,19,21,19),L(12,8,12,15),L(9,11,15,11)],
  'furnace': [P(3,20,3,11,8,6,8,3,16,3,16,6,21,11,21,20),F('oxblood',8,18,7,13,11,15,13,9,17,15,15,18)],
  'royal-blood': [P(3,9,7,4,11,9,7,15),P(13,9,17,4,21,9,17,15),O(7,16,12,20,17,16)],
  'kings-decree': [P(4,7,8,10,12,4,16,10,20,7,18,15,6,15),L(6,19,18,19),D(12,12,1)],
  'looking-glass': [C(10,10,7),L(15,15,21,21),L(6,11,11,6),L(10,13,13,10)],
  'common-man': [D(6,7,2),D(12,7,2),D(18,7,2),D(9,13,2),D(15,13,2),L(4,19,20,19)],
  'ferryman': [P(2,14,22,14,17,19,7,19),L(12,14,12,3),P(14,5,20,11,14,11),L(7,22,17,22)],
  'secret-passage': [C(12,12,9),D(5.6,5.6,2),D(18.4,18.4,2),L(6,6,18,18),L(10,14,14,10)],
  'shopkeepers-favor': [C(8,8,5),L(12,12,21,21),L(17,17,14,20),L(20,20,18,22),D(8,8,1)],
  'last-rites': [P(9,20,9,10,15,10,15,20),L(5,20,19,20),F(undefined,12,8,9,6,13,1,15,6),L(5,6,3,4),L(18,6,20,4)],
  'glass-house': [P(3,11,12,3,21,11,19,11,19,21,5,21,5,11),O(13,6,10,13,14,13,10,20)],
  'survivor': [C(12,12,9),O(12,5,12,12,17,15),D(12,12,1.6),L(4,3,7,5)],
  'event-horizon': [C(12,12,7),F('lacquer',...ngon(12,12,4,8,0)),O(2,16,5,17,20,9,22,6),D(4,6,1.5)],
  'fools-gold': [P(3,10,6,5,18,5,21,10,12,20),L(3,10,21,10),O(8,6,12,18,16,6)],
  'compound-interest': [O(3,20,3,15,9,15,9,10,15,10,15,5,21,5),L(3,20,21,20),C(6,7,3)],
  'ransom': [P(4,9,20,9,20,20,4,20),O(8,9,8,5,12,3,16,5,16,9),D(12,14,2),L(12,14,12,17)],
  'bookends': [O(8,4,4,4,4,20,8,20),O(16,4,20,4,20,20,16,20),D(12,12,3)],
  'crossroads': [L(12,2,12,22),L(2,12,22,12),C(12,12,5)],
  'outer-watch': [P(3,3,21,3,21,21,3,21),C(12,12,4),D(12,3,2)],
  'spindle': [P(12,2,17,12,12,22,7,12),L(4,9,20,9),L(4,15,20,15)],
  'corner-shop': [O(4,4,4,20,20,20),P(8,4,20,4,20,16,8,16),D(14,10,2)],
  'night-shift': [C(12,12,9),L(12,12,12,5),L(12,12,6,15),D(17,16,2)],
  'first-light': [L(2,16,22,16),A(12,16,6,180,360),L(12,3,12,7),L(4,6,7,9),L(20,6,17,9)],
  'steady-hand': [P(3,5,14,5,14,10,3,10),P(10,13,21,13,21,18,10,18),L(3,21,21,21)],
  'courier': [P(2,5,22,5,22,19,2,19),O(3,6,12,13,21,6)],
  'empty-sleeve': [P(5,3,19,3,16,20,8,20),L(8,16,16,16),D(13,18,1)],
  'three-pockets': [C(7,8,4),C(17,8,4),C(12,17,4)],
  'scarlet-seal': [F('oxblood',...ngon(12,9,7,8,0)),O(8,15,6,22,12,18,18,22,16,15)],
  'indigo-seal': [F('lapis',...ngon(12,9,7,4,0)),O(8,13,7,22,12,18,17,22,16,13)],
  'jade-seal': [F('verdigris',...ngon(12,9,7,6,0)),O(8,15,6,22,12,18,18,22,16,15)],
  'chalk': [P(4,16,15,5,20,10,9,21),L(12,8,17,13),D(5,7,1.5)],
  'mortar': [P(3,9,21,9,18,18,6,18),L(12,9,18,3),L(6,21,18,21)],
  'low-tide': [O(3,9,7,14,11,9),O(13,9,17,14,21,9),L(3,18,21,18)],
  'penny-pincher': [C(12,12,5),O(4,3,8,6,4,12,8,18,4,21),O(20,3,16,6,20,12,16,18,20,21)],
  'foundling': [C(12,7,4),O(4,20,5,15,12,12,19,15,20,20),L(8,19,16,19)],
  'scrap-metal': [P(3,6,10,3,12,11,5,13),P(13,14,18,9,21,18,14,21)],
  'tollbook': [P(5,3,19,3,19,21,5,21),C(12,9,3),L(9,16,15,16)],
  'pocket-watch': [C(12,14,8),C(12,4,2),O(12,9,12,14,16,14)],
  'tax-rebate': [P(4,4,20,4,20,20,15,17,12,20,9,17,4,20),L(8,9,16,9),L(8,13,13,13)],
  'whetstone': [P(2,14,15,5,22,10,9,19),L(7,14,16,8)],
  'satchel': [P(3,8,21,8,20,21,4,21),O(8,8,9,4,15,4,16,8),O(3,10,12,15,21,10)],
  'pilgrim': [O(6,21,13,5,18,3,20,7,17,10),L(4,18,11,21),D(6,7,2)],
  'rainbow': [A(12,17,10,180,360),A(12,17,6,180,360),A(12,17,2,180,360)],
  'painter': [P(4,16,17,3,21,7,8,20,3,21),L(9,11,13,15),D(17,18,2)],
  'borrowed-time': [O(4,3,20,3,6,21,18,21,4,3),D(12,16,2),L(8,6,16,6)],
  'springboard': [D(4,17,2),D(12,17,2),D(20,17,2),A(12,14,8,180,360)],
  'undertome': [P(3,5,17,5,17,20,3,20),L(7,5,7,20),O(10,11,21,11,18,8),L(21,11,18,14)],
  'offering': [P(3,10,21,10,16,15,8,15),L(12,15,12,21),D(12,5,3)],
  'appraiser': [P(4,9,12,3,20,9,12,16),L(3,20,21,20),L(4,9,20,9)],
  'backstage': [P(4,3,20,3,20,21,4,21),O(7,18,16,9,16,15),L(10,9,16,9)],
  'rain-check': [P(3,8,18,3,21,16,6,21),O(7,12,11,15,16,8)],
  'yardstick': [P(3,16,16,3,21,8,8,21),L(7,12,10,15),L(12,7,15,10)],
  'bellows': [P(4,4,16,7,20,18,9,15),L(5,9,15,12),L(20,18,22,21)],
  'counterweight': [L(12,3,12,21),L(3,8,21,5),C(5,13,3),C(18,10,2)],
  'sundial': [C(12,12,9),P(12,5,9,16,16,16),L(12,12,20,8)],
  'needle': [C(12,12,9),P(17,5,14,14,7,19,10,10),D(12,12,1)],
  'vault': [P(3,3,21,3,21,21,3,21),C(12,12,5),L(12,6,12,18),L(6,12,18,12)],
  'gambler': [P(3,6,17,3,21,17,7,21),D(8,9,1.5),D(12,12,1.5),D(16,15,1.5)],
  'smuggler': [P(3,8,12,3,21,8,21,17,12,22,3,17),O(3,8,12,13,21,8),L(12,13,12,22)],
  'revolving-door': [C(12,12,9),L(12,3,12,21),L(3,12,21,12),D(16,8,2)],
  'double-or-nothing': [C(8,12,6),C(16,12,6),L(12,3,12,21)],
  'architect': [O(3,21,3,10,7,5,12,3,17,5,21,10,21,21),O(8,21,8,12,12,9,16,12,16,21)],
  'cabinet': [P(4,3,20,3,20,21,4,21),L(4,12,20,12),D(12,8,2),D(12,16,2)],
  'timekeeper': [C(12,12,9),O(5,12,9,8,15,16,19,12,15,8,9,16,5,12)],
  'colorblind': [P(2,12,7,6,17,6,22,12,17,18,7,18),C(12,12,4),L(5,21,19,3)],
  'devils-contract': [O(3,3,4,10,12,20,20,10,21,3,15,8,9,8,3,3),D(9,12,1),D(15,12,1)],
  'sleight-of-hand': [O(3, 9, 16, 9, 16, 5, 21, 9, 16, 13), O(21, 15, 8, 15, 8, 19, 3, 15, 8, 11)],
  'spirit-lantern': [C(12, 4, 2), P(5, 8, 12, 5, 19, 8, 17, 19, 7, 19), L(5, 8, 19, 8), L(6, 21, 18, 21), F(undefined, 12, 9, 15, 15, 12, 18, 9, 15)],
  'the-last-word': [P(20.5, 1.8, 16, 3.4, 11, 8.6, 8.4, 14.6, 12.2, 11.6, 17, 7.6), L(8.4, 14.6, 5.8, 20), L(16.5, 5, 9.6, 12.6), D(17, 18.6, 2.6)],
  // A key, handed down.
  'the-inheritance': [C(7.5, 7.5, 4.4), D(7.5, 7.5, 1.1), L(10.6, 10.6, 21, 21), L(16, 16, 18.8, 13.2), L(18.6, 18.6, 21.2, 16)],
  // A loupe over a cut stone.
  'the-collectors-eye': [C(10, 10, 6.8), L(14.8, 14.8, 21.5, 21.5), P(10, 6.4, 13.6, 10, 10, 13.6, 6.4, 10), L(6.4, 10, 13.6, 10)],
  // A clean slate, and the glint of nothing written on it.
  'the-unadorned': [P(5, 6, 16.5, 6, 16.5, 21.5, 5, 21.5), L(19.5, 1.8, 19.5, 7.6), L(16.6, 4.7, 22.4, 4.7)],
  // A stone with one cut across it.
  'the-single-cut': [C(12, 12, 8.6), L(3, 17.6, 21, 6.4), F(undefined, 3, 17.6, 6.4, 15.4, 5.6, 18.6)],
  // A grinding wheel, the gem against it, and the sparks.
  'the-lapidary': [C(8.5, 14.5, 6.6), D(8.5, 14.5, 1.3), L(8.5, 8, 8.5, 21), P(15.5, 6.5, 18.5, 3.5, 21.5, 6.5, 18.5, 9.5), L(14.6, 2, 15.6, 3.6), L(12.6, 4.2, 14.2, 5)],
  // One stone on a column, the rest on the ground.
  'the-prodigy': [D(12, 5.2, 3.2), P(9, 10, 15, 10, 15, 21, 9, 21), D(4.4, 19.4, 1.6), D(19.6, 19.4, 1.6), L(2, 21.5, 22, 21.5)],
  // Two stones carrying the same mark, joined.
  'sympathetic-cut': [C(6.2, 12, 4.8), C(17.8, 12, 4.8), O(4, 13.4, 6.2, 10.2, 8.4, 13.4), O(15.6, 13.4, 17.8, 10.2, 20, 13.4), L(11, 12, 13, 12)],
  // An arch between a red pier and a blue one.
  'chromatic-bridge': [L(1.5, 17, 22.5, 17), A(12, 17, 8.6, 180, 360), L(7, 10.2, 7, 17), L(12, 8.4, 12, 17), L(17, 10.2, 17, 17), F('oxblood', 2, 17, 5.6, 17, 5.6, 22, 2, 22), F('lapis', 18.4, 17, 22, 17, 22, 22, 18.4, 22)],
  // An old stone sunk in the strata, the tally of its years on it.
  'ancient-foundation': [A(12, 13, 6.4, 180, 360), L(2, 13, 22, 13), L(4, 16.6, 20, 16.6), L(6.5, 20.2, 17.5, 20.2), L(9.5, 8, 9.5, 11.4), L(12, 7.2, 12, 11.4), L(14.5, 8, 14.5, 11.4)],
  // Three roads meeting at one point.
  'the-junction': [L(12, 13, 12, 4.8), L(12, 13, 19.1, 17.1), L(12, 13, 4.9, 17.1), D(12, 13, 2.4), C(12, 3, 1.9), C(20.6, 18, 1.9), C(3.4, 18, 1.9)],
  // A chisel held upright, and the marks it has cut.
  'the-chisel': [P(10.4, 2, 13.6, 2, 13.6, 10.5, 12, 14.2, 10.4, 10.5), L(10.4, 6.5, 13.6, 6.5), L(4.5, 19.5, 8, 17.2), L(12, 17.6, 12, 21.8), L(19.5, 19.5, 16, 17.2)],
  // ── Resonance ──
  // A winding road, with milestones.
  'the-long-road': [O(3, 21.5, 9, 18, 5.5, 14, 13.5, 11, 9.5, 7.5, 16.5, 4.5, 21, 3.2), D(9, 18, 1.4), D(13.5, 11, 1.4), D(16.5, 4.5, 1.4)],
  // A crown singing: the double sends twice the sound.
  'harmonic-crown': [O(5, 20, 5, 12.5, 8.5, 15.5, 12, 10.5, 15.5, 15.5, 19, 12.5, 19, 20), L(4, 20, 20, 20), A(12, 9.5, 4, 205, 335), A(12, 9.5, 7.4, 215, 325)],
  // A note whose tail curls back to where it began.
  'the-returning-note': [D(7.6, 18.6, 3), L(10.4, 18, 10.4, 3.6), O(10.4, 3.6, 15, 5, 18.6, 8.6, 18, 13), O(15.6, 11, 18, 13.4, 20.4, 11.2)],
  // ── Purse and collection ──
  // A cabinet of shelves, a different thing on each.
  'the-collector': [P(4, 2.5, 20, 2.5, 20, 21.5, 4, 21.5), L(4, 9, 20, 9), L(4, 15.2, 20, 15.2), D(12, 5.8, 1.8), P(12, 10.6, 14.6, 13.8, 9.4, 13.8), P(10.2, 16.8, 13.8, 16.8, 13.8, 20, 10.2, 20)],
  // A full purse with no crown above it.
  'crownless-fortune': [P(8, 7.5, 16, 7.5, 19.8, 14, 18.4, 20.5, 5.6, 20.5, 4.2, 14), O(8.5, 3, 12, 7.5, 15.5, 3), L(8, 7.5, 16, 7.5), D(12, 14.5, 1.6)],
  // A price tag, its price struck out.
  'the-bargain': [P(2.5, 12, 8.5, 4, 21.5, 4, 21.5, 20, 8.5, 20), C(8.2, 12, 1.5), L(12.5, 8, 19, 16), L(12.5, 16, 19, 8)],
  // Nine stones and no more.
  'small-fortune': [C(12, 12, 10.2), D(7.5, 7.5, 1.5), D(12, 7.5, 1.5), D(16.5, 7.5, 1.5), D(7.5, 12, 1.5), D(12, 12, 1.5), D(16.5, 12, 1.5), D(7.5, 16.5, 1.5), D(12, 16.5, 1.5), D(16.5, 16.5, 1.5)],
  // A heap that keeps growing.
  'the-hoarder': [D(12, 5.4, 1.5), D(9.8, 9.2, 1.5), D(14.2, 9.2, 1.5), D(7.6, 13, 1.5), D(12, 13, 1.5), D(16.4, 13, 1.5), D(5.4, 16.8, 1.5), D(9.8, 16.8, 1.5), D(14.2, 16.8, 1.5), D(18.6, 16.8, 1.5), L(2, 20.5, 22, 20.5)],
  // A coin divided, one share taken out.
  'the-dividend': [C(12, 12, 8.8), L(12, 12, 12, 3.2), L(12, 12, 19.6, 16.4), F(undefined, 12, 12, 12, 4, 15.4, 4.8, 18.4, 7.2, 20, 10.6, 19.6, 14.6)],
  // A die above a blank, and three colors struck into the coin.
  'the-mint': [P(8, 1.8, 16, 1.8, 16, 5.6, 8, 5.6), L(12, 5.6, 12, 8), C(12, 15.2, 7), F('oxblood', 7.4, 14, 9.6, 14, 9.6, 16.4, 7.4, 16.4), F('lapis', 10.9, 14, 13.1, 14, 13.1, 16.4, 10.9, 16.4), F('verdigris', 14.4, 14, 16.6, 14, 16.6, 16.4, 14.4, 16.4)],
  // ── Color and the wild ──
  // Three rings bound together, one color in each.
  trinity: [C(12, 8.2, 5.4), C(7.6, 15.4, 5.4), C(16.4, 15.4, 5.4), F('oxblood', 12, 3.8, 13.6, 5.8, 12, 7.8, 10.4, 5.8), F('lapis', 5, 15.4, 6.6, 13.4, 8.2, 15.4, 6.6, 17.4), F('verdigris', 15.8, 15.4, 17.4, 13.4, 19, 15.4, 17.4, 17.4)],
  // A palette with a single color on it.
  monochrome: [P(3, 13, 4.6, 6.4, 11.4, 3, 18.8, 4.4, 21.2, 10.4, 18.4, 15.4, 13.6, 15.4, 11.6, 20, 5.6, 20.4), C(15.4, 9.6, 1.7), D(8.2, 9.4, 2.6)],
  // Two wild triangles beneath a court's drapery.
  'the-wild-court': [O(2, 7.2, 7, 3.6, 12, 7.2, 17, 3.6, 22, 7.2), P(3, 20.5, 7.5, 10.5, 12, 20.5), P(12, 20.5, 16.5, 10.5, 21, 20.5), D(7.5, 17, 1.1), D(16.5, 17, 1.1)],
  // A pendulum, and the arc it swings.
  'the-pendulum': [D(12, 2.6, 1.5), L(12, 2.6, 17, 16.6), C(17.8, 18.6, 3), A(12, 2.6, 18.2, 62, 118)],
  // A lyre.
  'the-accompanist': [O(6.2, 20.5, 4.4, 13.5, 5.8, 6.5, 9, 3.6), O(17.8, 20.5, 19.6, 13.5, 18.2, 6.5, 15, 3.6), L(6.4, 7.4, 17.6, 7.4), L(5.6, 20.5, 18.4, 20.5), L(9.6, 7.4, 9.6, 20.5), L(12, 7.4, 12, 20.5), L(14.4, 7.4, 14.4, 20.5)],
  // Three stones held back in an open hand.
  'the-unplayed': [C(6.8, 9.2, 3), C(12, 7, 3), C(17.2, 9.2, 3), A(12, 9.5, 9.8, 25, 155), L(3.2, 13.6, 5.2, 16.4), L(20.8, 13.6, 18.8, 16.4)],
  // A crown with an empty prism set in it.
  'the-colorless-crown': [P(3, 18, 3.6, 8, 8, 12.4, 12, 4.6, 16, 12.4, 20.4, 8, 21, 18), L(2.4, 21, 21.6, 21), P(12, 10.4, 15.2, 16, 8.8, 16)],
  // ── The discard ──
  // A reed basket, a stone dropping into it.
  'the-wastebasket': [P(4.6, 10, 19.4, 10, 17.2, 21.6, 6.8, 21.6), L(8.8, 10, 9.8, 21.6), L(12, 10, 12, 21.6), L(15.2, 10, 14.2, 21.6), L(5.6, 15.4, 18.4, 15.4), D(12, 4.4, 2.1), L(8.2, 2.2, 8.2, 5.4), L(15.8, 2.2, 15.8, 5.4)],
  // The pawnbroker's three spheres on their bar, one carrying a cut.
  'the-pawnbroker': [L(3.5, 3, 20.5, 3), L(12, 3, 12, 6.6), L(7.6, 3, 7.6, 7.6), L(16.4, 3, 16.4, 7.6), C(7.6, 11, 3.4), C(16.4, 11, 3.4), C(12, 18.2, 3.4), L(10, 19.4, 14, 17)],
  // A tube held to the eye, and three colors turning at its end.
  'the-kaleidoscope': [P(2, 18.6, 11.2, 11.4, 13.6, 14.4, 4.4, 21.6), L(4.2, 16.8, 6.6, 19.8), C(16.4, 8.4, 6.4), F('oxblood', ...ngon(16.4, 5.2, 1.9, 8, -67.5)), F('lapis', ...ngon(13.6, 10.2, 1.9, 4, -45)), F('verdigris', ...ngon(19.2, 10.2, 1.9, 6, 0))],
  // Two stones held up to the light: one framed and kept, the other sent to the bottom.
  'the-curator': [C(7, 9.4, 3.4), P(2.2, 4.6, 11.8, 4.6, 11.8, 14.2, 2.2, 14.2), C(17, 9.4, 3.4), L(17, 14.6, 17, 21), O(14.4, 18.4, 17, 21, 19.6, 18.4), L(2, 21.8, 12, 21.8)],
  // An illuminator's brush, and the wild it has painted.
  'the-limners-brush': [L(21.4, 2.6, 13.6, 10.4), P(13.6, 10.4, 15.6, 12.4, 13.4, 14.6, 11.4, 12.6), F(undefined, 11.4, 12.6, 13.4, 14.6, 9.2, 17.4, 8.6, 15.2), P(2.6, 21.6, 6.4, 14.8, 10.2, 21.6), D(6.4, 19.4, 0.9)],
  // A bird rising out of its own embers.
  'the-phoenix': [O(1.8, 7.4, 5.4, 10.6, 8.4, 8.6, 12, 12.4, 15.6, 8.6, 18.6, 10.6, 22.2, 7.4), D(12, 7.6, 1.6), L(12, 9.4, 12, 14.4), P(12, 14.4, 15, 18, 12, 22, 9, 18), D(4.6, 19, 1), D(19.4, 19, 1), D(7, 15.8, 0.8), D(17, 15.8, 0.8)],
  // A squat inkwell, and a step rising out of it.
  'the-inkwell': [P(4.6, 21.6, 4.6, 15.4, 7.6, 12.6, 16.4, 12.6, 19.4, 15.4, 19.4, 21.6), P(9.2, 12.6, 9.2, 9.4, 14.8, 9.4, 14.8, 12.6), L(4.6, 17.6, 19.4, 17.6), O(8.4, 6.6, 12, 3, 15.6, 6.6)],
  // A small spade beside a heap of laid-down stones.
  'the-undertaker': [L(16.8, 2, 16.8, 12.6), L(14.6, 2, 19, 2), P(14.2, 12.6, 19.4, 12.6, 19.4, 16.6, 16.8, 19.6, 14.2, 16.6), D(4.6, 19.6, 1.7), D(8.8, 19.6, 1.7), D(6.7, 16, 1.7), L(1.8, 21.8, 22.2, 21.8)],
  // An urn, three colors in its belly.
  'the-chromatic-funeral': [O(7.6, 8.8, 12, 4.8, 16.4, 8.8), P(7.2, 8.8, 16.8, 8.8, 19, 13.8, 16.2, 19.8, 7.8, 19.8, 5, 13.8), L(9.2, 21.8, 14.8, 21.8), L(12, 19.8, 12, 21.8), F('oxblood', ...ngon(8.6, 13.8, 1.7, 8, -67.5)), F('lapis', ...ngon(12, 13.8, 1.7, 4, -45)), F('verdigris', ...ngon(15.4, 13.8, 1.7, 6, 0))],
  // A tallow candle, its flame drawn up from the wick.
  'the-tallow-candle': [P(9, 21.5, 9, 10.5, 15, 10.5, 15, 21.5), L(6, 21.5, 18, 21.5), L(12, 10.5, 12, 8.6), F(undefined, 12, 2.4, 14.2, 6, 12, 8.4, 9.8, 6), O(9, 13, 10, 15, 11, 13)],
  // A nail driven through, and steps beside it for the growth it gives.
  'the-copper-nail': [L(6, 3.5, 18, 3.5), P(10, 3.5, 10, 5.5, 14, 5.5, 14, 3.5), L(12, 5.5, 12, 18), O(10.6, 18, 12, 21.5, 13.4, 18), O(2.5, 21, 5.5, 21, 5.5, 18, 8.5, 18, 8.5, 15)],
  // A cup running over its rim.
  'the-overflowing-chalice': [O(5.5, 5, 6, 10, 12, 13, 18, 10, 18.5, 5), L(5.5, 5, 18.5, 5), L(12, 13, 12, 19), L(8, 19.5, 16, 19.5), D(4, 11, 1), D(20, 13, 1), D(19.2, 17.5, 0.9)],
  // A cracked coin and its ash.
  'the-ashen-coin': [C(12, 13, 7), O(12, 6, 10, 10.5, 13, 13.5, 11, 20), D(5.5, 3.5, 0.8), D(17.5, 2.8, 0.8), D(20, 6.4, 0.8)],
  // A worn sole and the steps it left.
  'the-worn-sandal': [P(8, 3, 12, 3.6, 13, 8, 12, 15, 10, 21, 6.4, 20.6, 5.4, 15, 6, 7), L(6, 9.4, 12.6, 9.4), O(5.6, 14.4, 9, 12.6, 12.4, 14.6), D(17, 7, 1), D(19.5, 12, 1), D(17, 17, 1)],
  // A seal of wax pressed with a door, its ribbon below.
  'the-wax-seal': [P(12, 3, 17.5, 4, 20, 9, 18.5, 14.5, 13, 17, 7, 15.5, 4, 10, 6.5, 5), P(10, 13, 10, 8.4, 14, 8.4, 14, 13), D(12.9, 10.8, 0.6), O(9, 16, 7, 21.5, 9.6, 19.6, 11, 21.6, 12, 17)],
  // Three stones, the mill between them left part cut.
  'the-unfinished-work': [D(5, 19, 1.8), D(12, 5, 1.8), D(19, 19, 1.8), L(6, 17, 11, 7), L(13, 7, 15, 11), L(7, 19, 11, 19), L(17.4, 15.6, 16.6, 14)],
  // A crucible held in tongs.
  'the-copper-crucible': [P(5, 9, 19, 9, 17, 19, 7, 19), L(6.2, 13, 17.8, 13), L(3, 5.8, 8, 9), L(21, 5.8, 16, 9), O(10, 5, 12, 3, 14, 5)],
  // A folded map, a route of points across it.
  'the-cartographer': [P(3, 6, 9, 4, 15, 6, 21, 4, 21, 18, 15, 20, 9, 18, 3, 20), L(9, 4, 9, 18), L(15, 6, 15, 20), D(5.5, 15, 0.9), D(12, 11, 0.9), D(18.5, 8, 0.9)],
  // An open book with three stones above its pages.
  'the-open-book': [O(2, 8, 7, 6, 12, 9, 17, 6, 22, 8, 22, 19, 17, 17, 12, 20, 7, 17, 2, 19, 2, 8), L(12, 9, 12, 20), D(7, 3, 1), D(12, 3, 1), D(17, 3, 1)],
  // A drawstring purse marked with one more.
  'the-silver-purse': [P(8, 7, 4.8, 11, 5, 16, 8, 20.5, 16, 20.5, 19, 16, 19.2, 11, 16, 7), L(9, 7, 7, 3), L(15, 7, 17, 3), L(12, 11.5, 12, 17.5), L(9, 14.5, 15, 14.5)],
  // A ring with a link broken out of it.
  'the-broken-circle': [A(12, 12, 8, -30, 250), L(18, 2, 21, 5), L(17, 5.5, 19.5, 7.5), D(12, 12, 1.2), D(4, 12, 0.9)],
  // A retort on its stand.
  'the-retort': [C(9, 15, 5), L(12.5, 11.5, 21, 4), L(14.2, 13.4, 21.5, 7), L(5, 21.5, 13, 21.5), D(9, 13.5, 0.9)],
  // A stencil mark, and its new place.
  'the-wandering-sigil': [P(3, 3, 10, 3, 10, 10, 3, 10), P(14, 14, 21, 14, 21, 21, 14, 21), L(6.5, 5, 6.5, 8), L(5, 6.5, 8, 6.5), L(11, 11, 14, 14), O(14, 10.8, 14, 14, 10.8, 14)],
  // Two suns over one horizon.
  'the-second-sun': [C(9, 13, 4), C(17, 8.5, 2.5), L(2, 19.5, 22, 19.5), L(9, 6, 9, 4), L(3, 13, 1.6, 13), L(4.4, 8.4, 3, 7), L(13.6, 8.4, 15, 7), L(17, 4.6, 17, 3)],
  // A black iron key.
  'the-black-key': [C(7, 7, 4), L(10, 10, 21, 21), L(17, 17, 15, 19), L(19.5, 19.5, 17.5, 21.5), D(7, 7, 1.2)],
  // A testament under three seals, one of each color.
  'the-chromatic-testament': [P(5, 3, 19, 3, 19, 15, 5, 15), L(8, 7, 16, 7), L(8, 10, 14, 10), L(8, 15, 8, 18.4), L(12, 15, 12, 19), L(16, 15, 16, 18.4), F('oxblood', ...ngon(8, 20, 1.6, 8)), F('lapis', ...ngon(12, 20.6, 1.6, 4, -45)), F('verdigris', ...ngon(16, 20, 1.6, 6, 0))],
  // A burin cutting its own groove.
  'the-self-cutting-burin': [P(17, 3, 20.5, 4, 21, 7, 18, 9, 15, 6), L(15, 6, 6, 15), L(18, 9, 9, 18), O(6, 15, 3, 20, 4, 21, 9, 18), L(11, 21.4, 20, 21.4)],
  // A lodestone drawing small things toward it.
  'the-lodestone': [P(5, 14, 8, 9, 14, 8, 18, 12, 16, 17, 9, 18), A(12, 13, 10.5, 200, 245), A(12, 13, 10.5, 295, 340), D(12, 2.2, 0.9), D(2, 19, 0.9), D(22, 19, 0.9)],
  // A page written over, the colors it remembers along its edge.
  'the-palimpsest': [P(5, 2, 15, 2, 19, 6, 19, 22, 5, 22), O(15, 2, 15, 6, 19, 6), L(8, 9, 16, 9), L(8, 12, 16, 12), L(8, 15, 13, 15), L(8, 18, 16, 18), F('oxblood', ...ngon(2.6, 9, 1.1, 4, -45)), F('lapis', ...ngon(2.6, 12.5, 1.1, 4, -45)), F('verdigris', ...ngon(2.6, 16, 1.1, 4, -45))],
  // Two stones moving together along one line.
  'the-procession': [L(2, 12, 22, 12), O(18, 9, 21, 12, 18, 15), C(6, 12, 2.5), C(12, 12, 2.5), L(4, 17.5, 14, 17.5), L(4, 6.5, 14, 6.5)],
  // An altar, a flame above it.
  'the-sacrificial-altar': [P(3, 13, 21, 13, 21, 16, 3, 16), L(6, 16, 6, 21), L(18, 16, 18, 21), L(4, 21.5, 20, 21.5), F(undefined, 12, 3, 15, 7.5, 12, 10.5, 9, 7.5)],
  // A door standing open, light beyond it.
  'the-unclosed-door': [O(5, 21, 5, 3, 15, 3, 15, 21), P(15, 3, 10, 5, 10, 22, 15, 21), D(11.6, 13, 0.8), L(3, 21.5, 21, 21.5), L(17, 8, 20, 6), L(17, 12, 21, 12), L(17, 16, 20, 18)],
  // Two mills apart, a thread of sound between them.
  'the-invisible-thread': [D(4, 6, 1.5), D(4, 12, 1.5), D(4, 18, 1.5), L(4, 6, 4, 18), D(20, 6, 1.5), D(20, 12, 1.5), D(20, 18, 1.5), L(20, 6, 20, 18), O(6.5, 12, 8, 10.5, 9.5, 12), O(11, 12, 12.5, 13.5, 14, 12), O(15.5, 12, 16.5, 11, 17.5, 12)],
  // A board, a shoot growing from it.
  'the-living-board': [P(3, 13, 21, 13, 21, 21.5, 3, 21.5), L(12, 13, 12, 17), L(3, 17, 21, 17), L(12, 13, 12, 8), F(undefined, 12, 8, 13, 4.4, 17.4, 3, 16.4, 6.6), F(undefined, 12, 10, 11, 7, 6.6, 6, 7.6, 9)],
  // A line with two stones and an empty place between, a chair below.
  'the-empty-seat': [L(2, 12, 2.4, 12), D(5, 12, 2.6), D(19, 12, 2.6), C(12, 12, 2.6), O(9.5, 22, 9.5, 18, 14.5, 18, 14.5, 22), L(9.5, 18, 9.5, 15.6)],
  // Three rings, each through the other two.
  'the-alchemical-marriage': [C(9, 9, 5), C(15, 9, 5), C(12, 14.5, 5), D(9, 9, 0.9), D(15, 9, 0.9), D(12, 14.5, 0.9)],
  // A half turn, a stone above and a mark below.
  'the-inverted-world': [A(12, 12, 8, 0, 150), A(12, 12, 8, 180, 330), O(5.5, 20, 5.1, 16, 9, 15.5), O(18.5, 4, 18.9, 8, 15, 8.5), D(12, 8, 1.3), L(11, 16, 13, 16)],
  // A bent rule, three stones meeting at its angle.
  'the-crooked-rule': [P(3, 21, 3, 6, 7, 6, 7, 17, 21, 17, 21, 21), L(3, 9, 5, 9), L(3, 12, 5, 12), L(3, 15, 5, 15), L(10, 21, 10, 19), L(13, 21, 13, 19), L(16, 21, 16, 19), O(12, 5, 17, 5, 17, 10), D(12, 5, 1.4), D(17, 5, 1.4), D(17, 10, 1.4)],
  // The circle, the triangle, the square and the circle again.
  'the-great-transmutation': [C(12, 12, 10), P(12, 2.5, 20.5, 17, 3.5, 17), P(8.5, 10.5, 15.5, 10.5, 15.5, 17, 8.5, 17), C(12, 13.75, 2.2)],
};

export const RELIC_SIGILS: Record<RelicId, Prim[]> = Object.fromEntries(
  RELIC_IDS.map((id) => [id, HAND_RELICS[id]]),
) as Record<RelicId, Prim[]>;

/**
 * The innate types. These are the stone's own face, so they are heavier than an
 * inscription: an ingot for gold, a layered pearl for the Pearl (code: ruby), a
 * stepped flame for ember, a shape and its reflection for mirror, a coronet of orbs
 * for crown, an eclipse for void, two rings that cannot be parted for eternal, a
 * crescent for moonstone and a dark disk in its corona for the Eclipse.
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

/** An engraving mark. Coloured by CSS (currentColor), so it can light up. */
export function engravingMark(id: EngravingId, seed = 0): string {
  return sigilSvg(ENGRAVING_SIGILS[id], { seed: hash(id) + seed, weight: 2.1, amp: 0.25 }, 'engrave-art');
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
  // mark keeps the relic's place, and fetchRelicArt fills it where it stands. Should they never
  // arrive, the medallion stands in.
  if (LOOK_NEW) {
    const drawings = relicBook();
    if (drawings?.hasRelicObject(id)) return drawings.relicObject(id, seed);
    if (!drawings && !relicBookFailed()) return `<i data-relic-wait="${id}" data-relic-seed="${seed}" hidden></i>`;
  }
  const rarity = RELIC_DEFS[id].rarity;
  const scale = rarity === 'legendary' ? .81 : .9;
  const tint = id === 'scarlet-seal' || id === 'crimson-harvest' ? '#ff987e'
    : id === 'indigo-seal' || id === 'blue-moon' ? '#9edbff'
    : id === 'jade-seal' || id === 'emerald-ledger' ? '#a0f1a7' : settings[rarity].ink;
  const illustration = RELIC_ART[id];
  const offset = (rand(hash(id) + seed)() * .25 + .75).toFixed(2);
  return `<svg class="medallion rarity-${rarity}" viewBox="0 0 32 33.5" aria-hidden="true">
    ${mount(rarity)}
    <g transform="translate(16 16) scale(${scale}) translate(-12 -12)" stroke-linejoin="round" stroke-linecap="round">
      <g transform="translate(0 ${offset})" stroke="#150f13" stroke-width="2.45" fill="none" opacity=".75">${illustration}</g>
      <g fill="none" stroke="${tint}" stroke-width="1.95">${illustration}</g>
    </g>
  </svg>`;
}

/** Fetches the relics' drawings, and fills in any place kept for one on the page. */
export function fetchRelicArt(): Promise<void> {
  return fetchRelicBook().then(() => {
    if (typeof document === 'undefined') return;
    for (const mark of document.querySelectorAll<HTMLElement>('[data-relic-wait]')) {
      mark.outerHTML = relicMedallion(mark.dataset.relicWait as RelicId, Number(mark.dataset.relicSeed) || 0);
    }
  });
}

/** A miniature of the same setting on Workshop price labels. */
export function rarityMark(rarity: Rarity, _seed = 0): string {
  return `<svg class="rarity-mark" viewBox="0 0 32 33.5" aria-hidden="true">${mount(rarity)}<circle cx="16" cy="16" r="5" fill="${settings[rarity].ink}"/></svg>`;
}

export function relicGlyph(id: RelicId, style: SigilStyle = {}): string {
  return sigilSvg(RELIC_SIGILS[id], { seed: hash(id), ...style });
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
