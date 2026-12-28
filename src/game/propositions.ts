import { suppressionOf } from './omens';
import { enhancementsOf, MIN_BAG, RELIC_DEFS } from './defs';
import { nextInt, streamOf } from './rng';
import type { GameState, RelicId, Stone } from './types';

export const TERMS = {
  time: { name: 'Time for Sale', reward: { money: 6 }, cost: '3 actions', duration: 'Next Measure' },
  blind: { name: 'The Blind Purchase', reward: { money: 9 }, cost: '1 random relic', duration: 'Permanently' },
  hand: { name: 'A Smaller Hand', reward: { actions: 3 }, cost: '1 hand slot', duration: 'Next Measure only' },
  research: { name: 'A Little Research', reward: { slots: 2 }, cost: 'Your device', duration: 'Next Measure only' },
  apprentice: { name: 'The Apprentice’s Fee', reward: { base: 15 }, cost: '1 random inscription', duration: 'Rest of this Attempt' },
  collector: { name: 'The Highest Bid', reward: { money: 8 }, cost: 'Your best stone', duration: 'Permanently' },
  shelf: { name: 'An Empty Shelf', reward: { money: 3 }, cost: '1 free restock', duration: 'Next Workshop' },
  quiet: { name: 'A Quiet Evening', reward: { auspices: 3 }, cost: 'Resonance', duration: 'Next Measure only' },
  loan: { name: 'The Long Loan', reward: { money: 12 }, cost: '1 action', duration: 'Every remaining Measure' },
  everything: { name: 'Everything Must Go', reward: { money: 20 }, cost: 'All your relics', duration: 'Permanently' },
  named: { name: 'An Old Acquaintance', reward: { money: 14 }, cost: '1 relic', duration: 'Permanently' },
} as const;
export type Term = keyof typeof TERMS;
type RewardKind = { [K in Term]: keyof typeof TERMS[K]['reward'] }[Term];
export interface Proposition {
  kind: Term;
  wanted?: RelicId;
  accepted?: string;
  declined?: boolean;
  polished?: { from: number; to: number };
}

export function terms(p: Proposition) {
  const { name, reward, cost, duration } = TERMS[p.kind];
  const [icon,label]: [RewardKind,string] = 'money' in reward ? ['money','+$' + reward.money]
    : 'actions' in reward ? ['actions','+' + reward.actions + ' actions']
    : 'slots' in reward ? ['slots','+' + reward.slots + ' hand slots']
    : 'base' in reward ? ['base','+' + reward.base + ' base value']
    : ['auspices','+' + reward.auspices + ' Auspices'];
  return { name, reward, icon, label, duration, cost: p.wanted ? '1 × ' + RELIC_DEFS[p.wanted].name : cost };
}

export function eligibleTerms(g: GameState, stones: Stone[]): Term[] {
  // Eligibility depends on the Omen before the player has made a bargain.
  const upcoming = g.challenge.upcoming;
  const rules = suppressionOf(upcoming?.omens ?? [], upcoming?.pale);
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
