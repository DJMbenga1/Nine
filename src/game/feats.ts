/**
 * What an Attempt has done, as plain figures. The ladder (unlocks.ts) sets each hidden ware against one of
 * them. Most figures come from the final state. Plain trios are counted when they score, before the stones can change.
 */
import { collection } from './affinity';
import { FORMATION_DEFS, RELIC_DEFS, enhancementsOf } from './defs';
import { roman } from '../art/notebook';
import { INTRINSIC_DEFS, intrinsicOf, unmask } from './intrinsic';
import type { FormationId, GameState, IntrinsicId, Stone } from './types';

export type FeatKind = FormationId | 'corner' | 'seven' | 'exchangeChain' | 'tides' | 'crowns' | 'openedGeodes' | 'faces' | 'oneChimera'
  | 'junctions' | 'network' | 'investments' | 'malachiteBase' | 'ghostMills' | 'richGold' | 'largeEternal'
  | 'plainMills' | 'bareSimple' | 'kept' | 'mills' | 'lines' | 'best' | 'money' | 'relics' | 'rares'
  | 'cuts' | 'stack' | 'marks' | 'stones' | 'fewest' | 'natures' | 'base' | 'omens' | 'mastery' | 'degree' | 'name'
  | `own-${Exclude<IntrinsicId, 'stone'>}`;

export type Tally = Partial<Record<FeatKind, number>>;

/** A Chimera is a Chimera whatever it wears. A Measure that is lost ends with its disguise still on. */
const natureOf = (stone: Stone): IntrinsicId => (stone.chimera ? 'chimera' : intrinsicOf(stone));

/** How many Measures an Attempt has completed. A lost wager follows one that was. */
export function measuresKept(game: Pick<GameState, 'phase' | 'round' | 'wager'>): number {
  return game.phase === 'shop' || game.phase === 'victory' || game.wager?.outcome === 'lost' ? game.round : game.round - 1;
}

export function tallyOf(game: GameState): Tally {
  // A lost Measure ends with copied faces still on as well.
  const stones = collection(game).map(unmask);
  const cuts = stones.map(stone => enhancementsOf(stone).length);
  const kept = measuresKept(game);
  const own: Tally = {};
  for (const id of stones.map(natureOf)) if (id !== 'stone') own[`own-${id}`] = (own[`own-${id}`] ?? 0) + 1;
  return {
    ...own,
    ...game.formationCounts,
    kept,
    mills: game.totalMills,
    junctions: game.virtues?.junctions ?? 0,
    network: Number(!!game.virtues?.network),
    investments: Math.max(0, ...Object.values(game.virtues?.investments ?? {}).map(rounds => rounds.length)),
    malachiteBase: game.virtues?.malachiteBase ?? 0,
    ghostMills: game.virtues?.ghostMills ?? 0,
    richGold: Number(!!game.virtues?.richGold),
    largeEternal: Number(!!game.virtues?.largeEternal),
    corner: Number(!!game.virtues?.corner),
    seven: Number(!!game.virtues?.seven),
    exchangeChain: game.virtues?.exchanges ?? 0,
    tides: game.virtues?.tides ?? 0,
    crowns: game.virtues?.crowns ?? 0,
    openedGeodes: game.virtues?.geodes ?? 0,
    faces: new Set(Object.values(game.virtues?.faces ?? {}).flat()).size,
    oneChimera: Math.max(0, ...Object.values(game.virtues?.faces ?? {}).map(f => f.length)),
    plainMills: game.plainWork?.mills ?? 0,
    bareSimple: game.plainWork?.bareSimple ?? 0,
    lines: game.pilgrimLines?.length ?? 0,
    best: Number(game.highestExact),
    money: game.money,
    relics: game.relics.length,
    rares: game.relics.filter(id => ['rare', 'legendary'].includes(RELIC_DEFS[id].rarity)).length,
    cuts: cuts.reduce((sum, count) => sum + count, 0),
    stack: Math.max(0, ...cuts),
    marks: game.engravings.reduce((sum, point) => sum + point.length, 0),
    stones: stones.length,
    // A small bag only counts once some Measures have been kept with it.
    fewest: kept >= 5 ? stones.length : 99,
    natures: new Set(stones.map(natureOf).filter(id => id !== 'stone')).size,
    base: Math.max(0, ...stones.map(stone => stone.baseValue)),
    omens: game.challenge.overcome.length,
    mastery: Math.max(...Object.values(game.mastery)),
    degree: game.phase === 'victory' ? game.degree ?? 0 : -1,
  };
}

const WORDS: Partial<Record<FeatKind, (n: number) => string>> = {
  kept: n => n === 9 ? 'completing the Ninth' : `completing Measure ${roman(n)}`,
  junctions: n => `scoring Linked Mills through ${n} different shared points in one Measure`,
  network: () => 'having 4 connected mills standing at once',
  investments: n => `investing in the same Malachite in ${n} different Measures`,
  malachiteBase: n => `raising a Malachite to at least ${n} base value by investing`,
  ghostMills: n => `scoring ${n} direct mills through a Phantom’s ghost in one Attempt`,
  richGold: () => 'scoring Gold with at least $20 already in your purse',
  largeEternal: () => 'scoring a formation of 5 or more stones with an Eternal',
  corner: () => 'completing two adjacent sides of one ring in a Measure',
  seven: () => 'leaving one point empty on a ring with seven stones of one ordinary color',
  exchangeChain: n => `scoring ${n} Exchanges in one Measure`,
  tides: n => `spending both Moonstone charges on ${n} separate actions in one Attempt`,
  crowns: n => `doubling ${n} mills with Crowns in one Attempt`,
  openedGeodes: n => `opening ${n} Geodes in one Attempt`,
  faces: n => `scoring with Chimeras as ${n} different natures in one Attempt`,
  oneChimera: n => `scoring with the same Chimera as ${n} different natures in one Attempt`,
  plainMills: n => `scoring ${n} direct mills of three plain Stones in one Attempt`,
  bareSimple: n => `scoring ${n} Simple Mills of three uninscribed plain Stones in one Attempt`,
  mills: n => `${n} mills in one Attempt`,
  lines: n => `scoring ${n} different lines`,
  best: n => `${n.toLocaleString('en-US')} points in one action`,
  money: n => `ending with $${n}`,
  relics: n => `owning ${n} relics`,
  rares: n => `owning ${n} rare or legendary relics`,
  cuts: n => `cutting ${n} inscriptions`,
  stack: n => `${n} inscriptions on one stone`,
  marks: n => n === 1 ? 'an engraving on the board' : `${n} engravings on the board`,
  stones: n => `owning ${n} stones`,
  fewest: n => `completing Measure V with ${n} stones or fewer`,
  natures: n => `${n} different natures in one bag`,
  base: n => `a stone of base value ${n}`,
  omens: n => n === 1 ? 'overcoming an Omen' : `overcoming ${n} Omens`,
  mastery: n => `reaching mastery ${roman(n)}`,
  // Never in the tally: he has to be told it (src/secrets.ts).
  name: () => 'giving him back his name',
  degree: n => `winning at Degree ${roman(n)}`,
};

/** What was done, for the medal. Nothing says it before then. */
export function featWords(feat: FeatKind, n: number): string {
  const words = WORDS[feat];
  if (words) return words(n);
  const one = (name: string) => `${/^[AEIOU]/.test(name) ? 'an' : 'a'} ${name}`;
  if (feat.startsWith('own-')) {
    const { name } = INTRINSIC_DEFS[feat.slice(4) as IntrinsicId];
    return n === 1 ? `owning ${one(name)}` : `owning ${n} stones of nature ${name}`;
  }
  const { name } = FORMATION_DEFS[feat as FormationId];
  return n === 1 ? `scoring ${one(name)}` : `scoring ${n} ${name}s`;
}

/** A small bag is the one feat that asks for less. */
export function achieved(tally: Tally, feat: FeatKind, n: number): boolean {
  const value = tally[feat];
  return value !== undefined && (feat === 'fewest' ? value <= n : value >= n);
}
