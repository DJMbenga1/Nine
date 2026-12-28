import { suppressionFor } from './challenge';
import { enhancementsOf, MIN_BAG, RELIC_DEFS } from './defs';
import { nextInt, streamOf } from './rng';
import type { GameState, RelicId, Stone } from './types';

export const TERMS = {
  time: ['Borrowed Time', 6, 'Begin the next Measure with 3 fewer actions.'],
  blind: ['The Blind Purchase', 9, 'Give up one random relic permanently. Each copy has an equal chance.'],
  hand: ['A Smaller Hand', 5, 'Lose one hand slot for the next Measure.'],
  research: ['A Little Research', 6, 'Leave your device with me for the next Measure.'],
  apprentice: ['The Apprentice’s Fee', 4, 'Erase one random inscription permanently.'],
  collector: ['The Collector', 8, 'Give up your most valuable stone permanently.'],
  shelf: ['An Empty Shelf', 3, 'Give up the first free restock at the next Workshop.'],
  quiet: ['A Quiet Evening', 7, 'Silence resonance for the next Measure.'],
  loan: ['The Long Loan', 12, 'Begin every remaining Measure with one fewer action.'],
  everything: ['Everything Must Go', 20, 'Give up every relic in your case permanently.'],
  named: ['An Old Acquaintance', 14, ''],
} as const;
export type Term = keyof typeof TERMS;
export interface Proposition { kind: Term; wanted?: RelicId; accepted?: string; declined?: boolean }

export function terms(p: Proposition) {
  const [name, pay, rule] = TERMS[p.kind];
  return { name, pay, rule: p.wanted ? 'Sell one copy of ' + RELIC_DEFS[p.wanted].name + ' permanently.' : rule };
}

export function eligibleTerms(g: GameState, stones: Stone[]): Term[] {
  const rules = suppressionFor(g.challenge.upcoming);
  const kinds: Term[] = ['time', 'hand'];
  if (rules.instrument !== 'closed') kinds.push('research');
  if (!rules.resonance) kinds.push('quiet');
  if (g.round !== 8) kinds.push('shelf');
  if (g.relics.length || g.treasures?.length) kinds.push('blind');
  if (g.relics.length) kinds.push('named');
  if (stones.some(s => enhancementsOf(s).length)) kinds.push('apprentice');
  if (stones.length > MIN_BAG) kinds.push('collector');
  return kinds;
}

export function propositionFor(g: GameState, stones: Stone[]): Proposition | undefined {
  if ((g.degree ?? 0) < 1 || g.lesson || g.phase !== 'shop') return;
  const roll = nextInt(streamOf(g.seed, 0x70726f70, g.round), 100);
  if (roll.value >= 40) return;
  const kinds = eligibleTerms(g, stones);
  if (roll.value < 4) {
    if ((g.treasures?.length ?? 0) + g.relics.length >= 2) kinds.splice(0, kinds.length, 'everything');
    else if (g.round < 8 && !g.longLoan) kinds.splice(0, kinds.length, 'loan');
  }
  const pick = nextInt(roll.rng, kinds.length);
  const kind = kinds[pick.value];
  return kind === 'named' ? { kind, wanted: g.relics[nextInt(pick.rng, g.relics.length).value] } : { kind };
}

export function collectorStone(stones: Stone[]) {
  return stones.slice().sort((a,b) => (b.baseValue ?? 10) - (a.baseValue ?? 10) || a.id.localeCompare(b.id))[0];
}
