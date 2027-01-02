import type { FormationId, InkMark, InstrumentId, InstrumentPulse, InstrumentState, Stone } from './types';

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
    blurb: 'Adds points for new lines.',
    ability: 'Discovery starts at 0 each Measure. The first direct mill on each line scores your Discovery bonus, then raises it by 20. Later direct mills on that line earn no bonus and lower Discovery by 20, down to 0.',
  },
  carillon: {
    id: 'carillon',
    name: 'The Carillon',
    blurb: 'Chimes on every third scoring action.',
    ability: 'Every third scoring action, add up the base values of all standing mills and multiply that bonus by the number of standing mills.',
  },
  balance: {
    id: 'balance',
    name: 'The Balance',
    blurb: 'Adds points for sets of red, blue and green.',
    ability: 'Each direct mill gains +15 per set of one red, one blue and one green stone on the board. If all three counts are equal and positive, double the whole mill.',
  },
  automaton: {
    id: 'automaton',
    name: 'The Automaton',
    blurb: 'Gives an action for every third placement.',
    ability: 'Begin each Measure with 1 fewer action. Every third placement gains you 1 action.',
  },
  prism: {
    id: 'prism',
    name: 'The Prism',
    blurb: 'Turns stones in your hand wild.',
    ability: 'Each direct mill makes one random stone in your hand wild until that stone is placed or discarded, or the Measure ends.',
  },
  reckoner: {
    id: 'reckoner',
    name: 'The Reckoner',
    blurb: 'Adds points for each new formation.',
    ability: RECKONER_CARRY_CAP == null
      ? 'The first time each formation scores in a Measure, every later mill gains +5 points, for the rest of the Attempt.'
      : `The first time each formation scores in a Measure, every later mill gains +5 points. Up to +${RECKONER_CARRY_CAP} of that carries into the next Measure.`,
  },
  scribe: {
    id: 'scribe',
    name: 'The Scribe',
    blurb: 'Brings last Measure’s placements back in ink.',
    ability: 'After each Measure, circle up to 3 of your placements. In the next, they return as ink stones with your second, fourth and sixth placement or slide. An ink stone has its color and 10 base value, can form mills with that action, then fades.',
  },
};

/** Devices kept out of the cabinet, the Codex and the record of Degrees until they are found. */
export const HIDDEN_INSTRUMENT_IDS: readonly InstrumentId[] = ['scribe'];

export const INSTRUMENT_IDS = (Object.keys(INSTRUMENT_DEFS) as InstrumentId[]).filter((id) => !HIDDEN_INSTRUMENT_IDS.includes(id));

/** Every ordinary instrument is available. A hidden one is only when it has been found. */
export function isInstrumentAvailable(id: InstrumentId, found = false): boolean {
  return INSTRUMENT_IDS.includes(id) || (found && HIDDEN_INSTRUMENT_IDS.includes(id));
}

/** The placements and slides The Scribe's ink answers. Early ones, because a Measure ends at its target. */
export const INK_STROKES: readonly number[] = [2, 4, 6];

/** The ink drawn with the next placement or slide, if any. */
export function inkDue(instrument: InstrumentState): InkMark | null {
  const index = INK_STROKES.indexOf((instrument.strokes ?? 0) + 1);
  return index < 0 ? null : instrument.ink?.[index] ?? null;
}

/**
 * The ink still to come, each with the number of placements and slides until it is drawn: 1 is the next.
 * A Deeper Measure saved by an earlier version can hold an empty mark, and the others keep their turn.
 */
export function inkAhead(instrument: InstrumentState): (InkMark & { in: number })[] {
  return (instrument.ink ?? []).flatMap((mark, i) => {
    const left = INK_STROKES[i] - (instrument.strokes ?? 0);
    return mark && left > 0 ? [{ ...mark, in: left }] : [];
  });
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
    ink: undefined,
    written: undefined,
    strokes: undefined,
  };
}

export function formationsScored(mills: readonly { formation: FormationId }[], achievements: readonly { id: string }[]): FormationId[] {
  const found: FormationId[] = [];
  for (const mill of mills) {
    if (!found.includes(mill.formation)) found.push(mill.formation);
  }
  // A board award names its lines too: count it once.
  for (const award of achievements) {
    const id = award.id as FormationId;
    if (!found.includes(id)) found.push(id);
  }
  return found;
}
