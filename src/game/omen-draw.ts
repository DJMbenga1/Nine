import { behaviour, buildSignals, collection, relevance } from './affinity';
import { omensAt, STREAM, streamOf, tierAt } from './challenge';
import { enhancementsOf } from './defs';
import { intrinsicOf } from './intrinsic';
import { COMBINED_OMENS, OMEN_DEFS, OMEN_POOLS, PALE_TYPES } from './omens';
import { nextRng } from './rng';
import type { GameState, IntrinsicId, OmenId, Rng, Stone, TagWeights } from './types';

/** Which established scoring patterns each rule actually interrupts. */
const COUNTERS: Partial<Record<OmenId, TagWeights>> = {
  'short-measure': { actions: 0.5 },
  severance: { move: 0.7 },
  fading: { 'repeat-line': 1, restoration: 0.7 },
  stillness: { move: 1 },
  waning: { resonance: 1 },
  'dimmed-instrument': { instrument: 1 },
  'broken-serpent': { 'repeat-line': 1, restoration: 1 },
  'great-silence': { resonance: 1 },
  erasure: { inscribed: 1 },
  'closed-eye': { discard: 0.9, retrigger: 0.85, 'repeat-line': 0.6 },
  'fixed-form': { move: 1, exchange: 1 },
  'false-geometry': { mastery: 1 },
  unison: { spectrum: 1, reflection: 1 },
  'broken-circle': { 'perfect-ring': 1 },
  division: { double: 1 },
  extinguished: { retrigger: 1 },
  unwritten: { engraved: 1 },
  'great-forgetting': { mastery: 1, double: 0.5, restoration: 0.5, linked: 0.5 },
  unchanging: { move: 1, 'repeat-line': 1, restoration: 1 },
  dissonance: { instrument: 1, resonance: 1, retrigger: 1 },
  'alchemists-folly': { inscribed: 1, 'high-value': 1, growth: 0.7 },
};

function choose<T>(pool: readonly T[], weight: (item: T) => number, rng: Rng): T {
  const weights = pool.map(weight);
  let roll = nextRng(rng).value * weights.reduce((sum, value) => sum + value, 0);
  for (const [index, value] of weights.entries()) {
    roll -= value;
    if (roll < 0) return pool[index];
  }
  return pool[pool.length - 1];
}

function paleCandidates(stones: readonly Stone[]): IntrinsicId[] {
  const ownedNatures = new Set(stones.map(intrinsicOf));
  return PALE_TYPES.filter((nature) => ownedNatures.has(nature));
}

function natureFit(nature: IntrinsicId, play: TagWeights, build: TagWeights): number {
  const tag = `innate:${nature}` as const;
  return 0.7 * (play[tag] ?? 0) + 0.3 * (build[tag] ?? 0);
}

/** The Pale Stone names a nature from the collection, in play and in controlled trials. */
export function drawPaleNature(state: GameState, round: number): IntrinsicId | null {
  const pool = paleCandidates(collection(state));
  if (pool.length === 0) return null;
  const play = behaviour(state.affinity);
  const build = buildSignals(state);
  const rng = nextRng(streamOf(state.seed, STREAM.schedule, round)).rng;
  return choose(pool, (nature) => 1 + 4 * natureFit(nature, play, build), rng);
}

/** Draw once, before the player can inspect the challenge or choose a mill to carry into it. */
export function lockOmen(state: GameState, round: number): GameState {
  const { challenge, seed } = state;
  const tier = tierAt(round);
  if (!tier || !challenge.enabled) return state;

  const slot = round / 3 - 1;
  if (round <= 9 ? challenge.schedule[slot] : challenge.endlessSchedule?.[round]) return state;

  const play = behaviour(state.affinity);
  const build = buildSignals(state);
  const stones = collection(state);
  const palePool = paleCandidates(stones);
  const innateFit = Math.max(0, ...palePool.map((nature) => natureFit(nature, play, build)));
  const fit = (omen: OmenId) => {
    if (omen === 'pale-stone' || omen === 'black-sun') return innateFit;
    const tags = COUNTERS[omen] ?? {};
    return 0.7 * relevance(tags, play) + 0.3 * relevance(tags, build);
  };

  const previous = round > 9 ? omensAt(challenge, seed, round - 3) : [];
  const hasInscriptions = stones.some((stone) => enhancementsOf(stone).length > 0);
  const hasEngravings = state.engravings.some((point) => point.length > 0);
  const eligible = (id: OmenId) =>
    !previous.includes(id)
    && ((id !== 'pale-stone' && id !== 'black-sun') || palePool.length > 0)
    && (id !== 'erasure' || hasInscriptions)
    && (id !== 'unwritten' || hasEngravings);
  const invited = round === 9 ? challenge.invited : undefined;
  const pool = OMEN_POOLS[tier].filter(eligible);
  const strength = tier === 'lesser' ? 0.75 : tier === 'greater' ? 3 : 6;
  // Single-achievement counters can matter greatly, but need evidence of that achievement.
  const weight = (id: OmenId) => (id === 'unison' || id === 'broken-circle' ? 0.25 : 1) + strength * fit(id);
  const rng = streamOf(seed, STREAM.schedule, round);
  const paired = round === 9 ? (state.degree ?? 0) >= 18
    : challenge.combinedFrom != null && round > 9 && round >= challenge.combinedFrom;
  const pairs = paired && !invited
    ? COMBINED_OMENS.filter((pair) => pair.every(eligible))
    : [];
  const omens = invited ? [invited, ...(paired ? [choose(pool.filter((id) => invited !== 'borrowed-shelf' || !OMEN_DEFS[id].rules.relics), weight, rng)] : [])]
    : pairs.length
    ? [...choose(pairs, (pair) => 1 + strength * Math.max(...pair.map(fit)), rng)]
    : [choose(pool, weight, rng)];

  if (round > 9) return {
    ...state,
    challenge: { ...challenge, endlessSchedule: { ...challenge.endlessSchedule, [round]: omens } },
  };

  const schedule = [...challenge.schedule];
  schedule[slot] = omens[0];
  const pale = omens[0] === 'pale-stone' ? drawPaleNature(state, round) ?? challenge.pale : challenge.pale;
  return { ...state, challenge: { ...challenge, schedule, pale, ...(omens[1] ? { second: omens[1] } : {}) } };
}
