import type { FormationId, InstrumentId, InstrumentPulse, InstrumentState, Stone } from './types';

/**
 * Playtest trial: the most Reckoner knowledge that carries from one Measure into the next. Within a
 * Measure it still learns in full; when the next Measure begins, anything above this is let go.
 * Set to null to carry everything, as before.
 */
export const RECKONER_CARRY_CAP: number | null = 20;

/** The knowledge that crosses into the next Measure. */
export function carriedKnowledge(knowledge: number, cap: number | null = RECKONER_CARRY_CAP): number {
  return cap == null ? knowledge : Math.min(knowledge, cap);
}

export interface InstrumentDef {
  id: InstrumentId;
  name: string;
  blurb: string;
  ability: string;
}

export const INSTRUMENT_DEFS: Record<InstrumentId, InstrumentDef> = {
  astrolabe: {
    id: 'astrolabe',
    name: 'The Astrolabe',
    blurb: 'Discovery begets discovery.',
    ability: 'Each newly completed mill strengthens the next distinct mill by 10. Repeating a line resets the bonus.',
  },
  carillon: {
    id: 'carillon',
    name: 'The Carillon',
    blurb: 'Every third note awakens the whole.',
    ability: 'Every third scoring action scores half the base value of every completed mill, rounded down.',
  },
  balance: {
    id: 'balance',
    name: 'The Balance',
    blurb: 'Harmony is its own reward.',
    ability: 'Equal counts of red, blue, and green add 10 points per stone of each color to every mill completed by that action.',
  },
  automaton: {
    id: 'automaton',
    name: 'The Automaton',
    blurb: 'Precision creates opportunity.',
    ability: 'Begin each Measure with two fewer actions. Every fourth placement refunds one action.',
  },
  prism: {
    id: 'prism',
    name: 'The Prism',
    blurb: 'Color is merely a possibility.',
    ability: 'Each mill completed directly makes one random stone in hand wild until that stone is played or the Measure ends.',
  },
  reckoner: {
    id: 'reckoner',
    name: 'The Reckoner',
    blurb: 'Every discovery becomes knowledge.',
    ability: RECKONER_CARRY_CAP == null
      ? 'The first time each formation scores in a Measure permanently adds 5 points to every later mill.'
      : `The first time each formation scores in a Measure adds 5 points to every later mill. At most ${RECKONER_CARRY_CAP} of those points carry into the next Measure.`,
  },
};

export const INSTRUMENT_IDS = Object.keys(INSTRUMENT_DEFS) as InstrumentId[];

/** Every defined instrument is available. Unlock rules can later return false for some ids. */
export function isInstrumentAvailable(id: InstrumentId): boolean {
  return INSTRUMENT_IDS.includes(id);
}

export function emptyInstrument(): InstrumentState {
  return {
    discovery: 0,
    chimes: 0,
    placements: 0,
    wilds: [],
    knowledge: 0,
    roundKnowledge: 0,
    known: [],
  };
}

export function emptyPulse(discovery = 0, chimes = 0): InstrumentPulse {
  return { bonus: 0, label: '', mills: [], note: '', discovery, chimes };
}

export function balanceAmount(board: readonly (Stone | null)[]): number {
  const counts = { red: 0, blue: 0, green: 0 };
  for (const stone of board) {
    if (stone && stone.color !== 'prismatic') counts[stone.color] += 1;
  }
  if (counts.red >= 1 && counts.red === counts.blue && counts.blue === counts.green) return counts.red * 10;
  return 0;
}

/** The instrument as a new Measure begins: counters reset, and the Reckoner keeps what it may carry. */
export function roundInstrument(state: InstrumentState): InstrumentState {
  return {
    ...state,
    discovery: 0,
    chimes: 0,
    placements: 0,
    wilds: [],
    known: [],
    knowledge: carriedKnowledge(state.knowledge),
    roundKnowledge: 0,
  };
}

export function formationsScored(mills: readonly { formation: FormationId }[], achievements: readonly { id: string }[]): FormationId[] {
  const found: FormationId[] = [];
  for (const mill of mills) {
    if (!found.includes(mill.formation)) found.push(mill.formation);
  }
  if (achievements.some((award) => award.id === 'spectrum') && !found.includes('spectrum')) found.push('spectrum');
  if (achievements.some((award) => award.id === 'perfect-ring') && !found.includes('perfect-ring')) found.push('perfect-ring');
  return found;
}
