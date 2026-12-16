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
    ability: 'Discovery starts at 0 each Measure. A new line scores your Discovery bonus, then raises it by 20. Repeating a line earns no bonus and lowers Discovery by 20, down to 0.',
  },
  carillon: {
    id: 'carillon',
    name: 'The Carillon',
    blurb: 'Every third note awakens the whole.',
    ability: 'Every third scoring action, add up the base values of all standing mills and multiply that bonus by the number of standing mills.',
  },
  balance: {
    id: 'balance',
    name: 'The Balance',
    blurb: 'Harmony is its own reward.',
    ability: 'Each direct mill gains +15 per set of one red, one blue and one green stone on the board. If all three counts are equal and positive, double the whole mill.',
  },
  automaton: {
    id: 'automaton',
    name: 'The Automaton',
    blurb: 'Precision creates opportunity.',
    ability: 'Begin each Measure with 1 fewer action. Every third placement gains you 1 action.',
  },
  prism: {
    id: 'prism',
    name: 'The Prism',
    blurb: 'Color is merely a possibility.',
    ability: 'Each direct mill makes one random stone in your hand wild until that stone is placed or discarded, or the Measure ends.',
  },
  reckoner: {
    id: 'reckoner',
    name: 'The Reckoner',
    blurb: 'Every discovery becomes knowledge.',
    ability: RECKONER_CARRY_CAP == null
      ? 'The first time each formation scores in a Measure, every later mill gains +5 points, for the rest of the Attempt.'
      : `The first time each formation scores in a Measure, every later mill gains +5 points. Up to +${RECKONER_CARRY_CAP} of that carries into the next Measure.`,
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

/** The stones the Balance weighs, by color. A ghost or a reflection is no stone: the scales pass over it. */
export function balanceCounts(board: readonly (Stone | null)[]): { red: number; blue: number; green: number } {
  const counts = { red: 0, blue: 0, green: 0 };
  for (const stone of board) {
    if (stone && !stone.spectral && stone.color !== 'prismatic') counts[stone.color] += 1;
  }
  return counts;
}

export function balanceBonus(board: readonly (Stone | null)[]) {
  const counts = balanceCounts(board);
  const sets = Math.min(counts.red, counts.blue, counts.green);
  const perfect = sets > 0 && counts.red === counts.blue && counts.blue === counts.green;
  return { counts, amount: sets * 15, perfect };
}

export function balanceAmount(board: readonly (Stone | null)[]): number {
  return balanceBonus(board).amount;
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
  // Spectrum, Equilibrium and Perfect Ring are each one formation, however many rings close at once.
  for (const award of achievements) {
    const id = award.id as FormationId;
    if (!found.includes(id)) found.push(id);
  }
  return found;
}
