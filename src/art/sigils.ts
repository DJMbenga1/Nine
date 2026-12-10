import { RELIC_IDS } from '../game/defs';
import type { EngravingId, IntrinsicId, RelicId, ServiceId, StoneType } from '../game/types';
import { INK, type InkName } from './palette';
import { hash, rand, roughArc, roughCircle, roughLine, roughPoly, type Pt, type Rand } from './rough';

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
  // A mill in miniature: three stones on a line.
  ordinary: [D(6.5, 12, 1.7), D(12, 12, 1.7), D(17.5, 12, 1.7)],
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
};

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
};

const HAND_RELICS: Partial<Record<RelicId, Prim[]>> = {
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
};

/** Later relics share one milled grammar, each with its own spoke count and seed. */
function mintedRelic(id: string): Prim[] {
  const r = rand(hash(`relic:${id}`));
  const spokes = 3 + Math.floor(r() * 5);
  const ring = 6.2 + r() * 2.6;
  const prims: Prim[] = [C(12, 12, ring)];
  for (let i = 0; i < spokes; i++) {
    const deg = -90 + (360 * i) / spokes + (r() - 0.5) * 10;
    prims.push(rayAt(12, 12, 2.4, ring - 0.3, deg));
  }
  prims.push(r() > 0.5 ? D(12, 12, 1.2 + r() * 1.2) : C(12, 12, 2.4 + r()));
  return prims;
}

export const RELIC_SIGILS = Object.fromEntries(
  RELIC_IDS.map((id) => [id, HAND_RELICS[id] ?? mintedRelic(id)]),
) as Record<RelicId, Prim[]>;

/**
 * The innate types. These are the stone's own face, so they are heavier than an
 * inscription: an ingot for gold, a cut gem for ruby, a stepped flame for ember,
 * a shape and its reflection for mirror, a coronet of orbs for crown, an eclipse
 * for void, two rings that cannot be parted for eternal.
 */
export const INTRINSIC_SIGILS: Record<IntrinsicId, Prim[]> = {
  stone: [D(6.5, 12, 1.8), D(12, 12, 1.8), D(17.5, 12, 1.8)],
  gold: [P(5, 17.5, 19, 17.5, 16.5, 12.5, 7.5, 12.5), P(8, 12.5, 16, 12.5, 14.2, 8, 9.8, 8), L(9.5, 15, 14.5, 15)],
  ruby: [P(8, 5, 16, 5, 20.5, 10, 12, 20.5, 3.5, 10), L(3.5, 10, 20.5, 10), O(8, 5, 10, 10, 12, 20.5), O(16, 5, 14, 10, 12, 20.5), L(10, 10, 12, 5), L(14, 10, 12, 5)],
  ember: [P(12, 2.5, 15.5, 9, 18, 7, 18.5, 14, 15, 20.5, 9, 20.5, 5.5, 14, 6, 7, 8.5, 9), O(12, 20.5, 12, 13, 10, 15.5), O(12, 13, 14, 15.5)],
  mirror: [L(12, 2.5, 12, 21.5), F(undefined, 10, 6, 10, 18, 3, 12), P(14, 6, 21, 12, 14, 18)],
  crown: [O(3.5, 18, 4.5, 8.5, 9, 13.5, 12, 6, 15, 13.5, 19.5, 8.5, 20.5, 18), L(3.5, 18, 20.5, 18), L(4.5, 21, 19.5, 21), D(4.5, 6.8, 1.5), D(12, 4.2, 1.5), D(19.5, 6.8, 1.5)],
  void: [F('lacquer', 12, 3.5, 17.5, 5.5, 20.5, 12, 17.5, 18.5, 12, 20.5, 6.5, 18.5, 3.5, 12, 6.5, 5.5), A(13.6, 10.6, 9.4, 200, 300)],
  eternal: [C(8.2, 12, 5.2), C(15.8, 12, 5.2), D(12, 12, 1)],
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

/** A relic set in a milled brass medallion. */
export function relicMedallion(id: RelicId, seed = 0): string {
  const r = rand(hash(id) + seed);
  const rim = roughCircle(16, 16, 14.6, r, 0.35, 28);
  const inner = roughCircle(16, 16, 11.6, r, 0.3, 24);
  let mill = '';
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2 + r() * 0.04;
    mill += roughLine(16 + Math.cos(a) * 12.6, 16 + Math.sin(a) * 12.6, 16 + Math.cos(a) * 14.2, 16 + Math.sin(a) * 14.2, r, 0.08, 1);
  }
  const glyph = drawSigil(RELIC_SIGILS[id], { seed: hash(id), weight: 1.55, amp: 0.2, ink: INK.lacquer, cut: null });
  return `<svg class="medallion" viewBox="0 0 32 33.5" aria-hidden="true">
    <path d="${rim}" transform="translate(0.6 1.6)" fill="${INK.lacquer}" opacity="0.55"/>
    <path d="${rim}" fill="${INK.brass}" stroke="${INK.lacquer}" stroke-width="0.7"/>
    <path d="${mill}" stroke="${INK.umber}" stroke-width="0.55" fill="none"/>
    <path d="${inner}" fill="${INK.gilt}" stroke="${INK.umber}" stroke-width="0.6"/>
    <path d="M9 9.4 Q12 6.8 16 6.6" stroke="${INK.bone}" stroke-width="0.9" fill="none" opacity="0.7" stroke-linecap="round"/>
    <g transform="translate(6.4 6.4) scale(0.8)">${glyph}</g>
  </svg>`;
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
