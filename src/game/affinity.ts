/*
 * The Omen draw uses these signals. The Workshop ignores them.
 *
 * Two readings are kept apart:
 *
 *   - behaviour: what has actually scored this Attempt (`observe`), banked when a Measure is kept
 *     and fading with a half-life of a few Measures, so a change of direction is soon recognised;
 *   - build: what the practitioner holds now (`buildSignals`), read afresh at each Omen draw, so a
 *     culled stone or a sold-off plan stops counting at once.
 *
 * Both come out as numbers from 0 to 1 per tag (see `src/game/tags.ts`), and a ware's relevance is
 * its strongest single match against each. Only successful scoring counts as play: a placement
 * that scores nothing, a forced Omen effect, a restock or a visit to the Workshop does not. Common
 * things (a Simple Mill, a stone placed from the hand) count for less than rarer, deliberate ones.
 */
import { enhancementsOf, hasRelic, isDirectFormation } from './defs';
import { intrinsicOf } from './intrinsic';
import { progressOf } from './mastery';
import { linksStanding } from './scoring';
import { ENGRAVING_TAGS, INSCRIPTION_TAGS, RELIC_TAGS, STOCK_TAGS, STUDY_TAGS } from './tags';
import type {
  ActionScore,
  Affinity,
  FormationId,
  GameState,
  OrdinaryColor,
  RelicId,
  Stone,
  SynergyTag,
  TagWeights,
} from './types';

export const AFFINITY_CONFIG = {
  /** Banked evidence halves over this many kept Measures. */
  halfLife: 2.5,
  /** Below this much banked evidence the record says nothing. */
  minEvidence: 4,
  /** Confidence in the record grows as evidence / (evidence + this). */
  confidence: 18,
  /** Evidence for each formation a direct mill scores in. Simple Mills are everywhere, so count less. */
  formation: {
    simple: 0.35,
    double: 1,
    linked: 0.8,
    restoration: 1,
    exchange: 1,
    bridge: 1,
    spectrum: 1.2,
    reflection: 1,
    'perfect-ring': 1.2,
  } as Record<FormationId, number>,
  /** Completing a mill by a move is a choice; by placing from the hand, the ordinary way. */
  move: 1,
  place: 0.2,
  /** Tags of a scoring stone's inscriptions and innate type, of an engraving or relic that took part. */
  inscription: 0.35,
  innate: 0.45,
  engraving: 0.45,
  relic: 0.5,
  resonance: 0.8,
  economy: 0.4,
  growth: 0.4,
  color: 0.25,
  wild: 0.6,
  geometry: 0.3,
  line: 0.25,
  /** A discard that one of the discard relics answered. */
  discard: 0.6,
  /** A ware bought: deliberate investment, but one purchase never settles anything. */
  purchase: 0.4,
};

export function emptyAffinity(): Affinity {
  return { banked: {}, pending: {} };
}

function add(into: TagWeights, tags: TagWeights, scale: number): void {
  if (scale <= 0) return;
  for (const [tag, weight] of Object.entries(tags) as [SynergyTag, number][]) {
    if (!weight) continue;
    into[tag] = (into[tag] ?? 0) + weight * scale;
  }
}

function round(value: number): number {
  return Math.round(value * 10000) / 10000;
}

function tidy(weights: TagWeights): TagWeights {
  const out: TagWeights = {};
  for (const [tag, weight] of Object.entries(weights) as [SynergyTag, number][]) {
    const kept = round(weight);
    if (kept > 0.0005) out[tag] = kept;
  }
  return out;
}

/**
 * What one scoring action says about the practitioner. `board` is the board the action left,
 * before Embers leave; `scoredBefore` the lines that had already scored this Measure.
 */
export function observe(
  affinity: Affinity | undefined,
  score: ActionScore,
  board: readonly (Stone | null)[],
  scoredBefore: readonly number[],
): Affinity {
  const current = affinity ?? emptyAffinity();
  if (score.mills.length === 0 && score.achievements.length === 0) return current;
  const config = AFFINITY_CONFIG;
  const seen: TagWeights = {};
  const byId = new Map<string, Stone>();
  for (const stone of board) if (stone) byId.set(stone.id, stone);

  for (const mill of score.mills) {
    if (isDirectFormation(mill.formation)) add(seen, { [mill.formation]: 1 }, config.formation[mill.formation]);
    // A Bridge is linked in shape, and an Exchange is whichever its new line is.
    if (mill.formation === 'simple' || (mill.formation === 'exchange' && !mill.linked)) add(seen, { isolated: 1 }, config.geometry);
    else if (mill.formation === 'double' || linksStanding(mill)) add(seen, { shared: 1 }, config.geometry);
    if (mill.color === 'red' || mill.color === 'blue' || mill.color === 'green') add(seen, { [mill.color]: 1 }, config.color);
    add(seen, { [scoredBefore.includes(mill.millId) ? 'repeat-line' : 'fresh-line']: 1 }, config.line);
    let wild = false;
    for (const part of mill.parts) {
      const stone = byId.get(part.stoneId);
      if (!stone) continue;
      if (stone.color === 'prismatic' || enhancementsOf(stone).includes('prism')) wild = true;
      for (const type of enhancementsOf(stone)) add(seen, INSCRIPTION_TAGS[type], config.inscription);
      const innate = intrinsicOf(stone);
      if (innate !== 'stone') add(seen, STOCK_TAGS[innate], config.innate);
    }
    if (wild) add(seen, { wild: 1 }, config.wild);
    for (const hit of mill.hits) add(seen, ENGRAVING_TAGS[hit.id], config.engraving);
  }
  for (const achievement of score.achievements) {
    add(seen, { [achievement.id]: 1 }, config.formation[achievement.id]);
  }
  const action = score.aftermath.scoringAction;
  if (action === 'move') add(seen, { move: 1 }, config.move);
  else if (action === 'place') add(seen, { place: 1 }, config.place);
  for (const id of score.relics) add(seen, RELIC_TAGS[id], config.relic);
  if (score.resonance.length > 0) add(seen, { resonance: 1 }, config.resonance);
  if (score.money.some((gain) => gain.amount > 0)) add(seen, { economy: 1 }, config.economy);
  if (score.rubyGains.length || (score.orchardGains?.length ?? 0) > 0 || score.infusionGains.length || score.aftermath.amber.length || score.aftermath.jasper.length || score.aftermath.crucible.length) {
    add(seen, { growth: 1 }, config.growth);
  }
  const occupied = board.filter(Boolean).length;
  if (occupied <= Math.floor(board.length / 4)) add(seen, { sparse: 1 }, config.geometry);
  else if (occupied >= Math.ceil(board.length / 2)) add(seen, { crowded: 1 }, config.geometry);

  const pending: TagWeights = { ...current.pending };
  add(pending, seen, 1);
  return { banked: current.banked, pending: tidy(pending) };
}

/**
 * What a discard says about the practitioner. Only a discard that a relic answered counts, as only
 * play that paid off does elsewhere: a plain discard records nothing.
 */
export function observeDiscard(affinity: Affinity | undefined, relics: readonly RelicId[]): Affinity {
  const current = affinity ?? emptyAffinity();
  if (relics.length === 0) return current;
  const config = AFFINITY_CONFIG;
  const seen: TagWeights = {};
  add(seen, { discard: 1 }, config.discard);
  for (const id of relics) add(seen, RELIC_TAGS[id], config.relic);
  const pending: TagWeights = { ...current.pending };
  add(pending, seen, 1);
  return { banked: current.banked, pending: tidy(pending) };
}

/** The Measure was kept: older evidence fades, and this Measure's joins it. */
export function bank(affinity: Affinity | undefined): Affinity {
  const current = affinity ?? emptyAffinity();
  const fade = Math.pow(0.5, 1 / AFFINITY_CONFIG.halfLife);
  const banked: TagWeights = {};
  add(banked, current.banked, fade);
  add(banked, current.pending, 1);
  return { banked: tidy(banked), pending: {} };
}

/** The Measure was begun again: what was seen in it is forgotten with it. */
export function forgetPending(affinity: Affinity | undefined): Affinity {
  const current = affinity ?? emptyAffinity();
  return { banked: current.banked, pending: {} };
}

/** A ware was bought. Investment counts, a little: tags, never the kind of ware. */
export function invest(affinity: Affinity | undefined, tags: TagWeights): Affinity {
  const current = affinity ?? emptyAffinity();
  const banked: TagWeights = { ...current.banked };
  add(banked, tags, AFFINITY_CONFIG.purchase);
  return { banked: tidy(banked), pending: current.pending };
}

/**
 * The behavioural record, 0 to 1 per tag: each tag's evidence against the strongest, scaled by how
 * much evidence there is at all. Empty below the minimum.
 */
export function behaviour(affinity: Affinity | undefined): TagWeights {
  const banked = affinity?.banked ?? {};
  const entries = Object.entries(banked) as [SynergyTag, number][];
  const total = entries.reduce((sum, [, value]) => sum + value, 0);
  if (total < AFFINITY_CONFIG.minEvidence) return {};
  const strongest = Math.max(...entries.map(([, value]) => value));
  const confidence = total / (total + AFFINITY_CONFIG.confidence);
  const out: TagWeights = {};
  for (const [tag, value] of entries) out[tag] = round((value / strongest) * confidence);
  return out;
}

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

const ORDINARY: readonly OrdinaryColor[] = ['red', 'blue', 'green'];

/** Every stone the practitioner holds, wherever it is. */
export function collection(state: GameState): Stone[] {
  return [
    ...state.bag,
    ...state.hand,
    ...state.discard,
    ...state.ashes,
    ...state.board.filter((stone): stone is Stone => !!stone && !stone.spectral),
  ];
}

/** Share of each ordinary colour in the collection; prismatic stones count for none. */
export function colorShares(stones: readonly Stone[]): Record<OrdinaryColor, number> {
  const counts = { red: 0, blue: 0, green: 0 };
  for (const stone of stones) if (stone.color !== 'prismatic') counts[stone.color] += 1;
  const total = counts.red + counts.blue + counts.green;
  if (total === 0) return { red: 0, blue: 0, green: 0 };
  return { red: counts.red / total, blue: counts.blue / total, green: counts.green / total };
}

/**
 * What the build in hand leans on, 0 to 1 per tag. Owned relics count in full, engravings and
 * mastery strongly, each inscription and innate ability a little; the collection's own shape
 * (colours, bag size, its best stone) is read directly. Plain innate Stones and uninscribed stones
 * are everywhere, so only a relic built for them makes them count.
 */
export function buildSignals(state: GameState): TagWeights {
  const signals: TagWeights = {};
  const stones = collection(state);
  for (const id of state.relics) add(signals, RELIC_TAGS[id], 1);
  for (const marks of state.engravings) for (const id of marks) add(signals, ENGRAVING_TAGS[id], 0.5);
  // A formation the practitioner has developed: its mastery, however it came, the levels bought for it,
  // and above all its breakthroughs. Mastery now rises with practice, so a level counts for less than a
  // bought one did, and the reading still tells a specialty from a formation merely used.
  const progress = progressOf(state);
  for (const [id, level] of Object.entries(state.mastery) as [FormationId, number][]) {
    const developed = 0.12 * Math.max(0, level - 1) + 0.1 * progress.studied[id] + 0.3 * progress.breakthroughs[id];
    if (developed > 0) add(signals, STUDY_TAGS[id], Math.min(1, developed));
  }
  for (const stone of stones) {
    for (const type of enhancementsOf(stone)) add(signals, INSCRIPTION_TAGS[type], 0.3);
    const innate = intrinsicOf(stone);
    if (innate !== 'stone') add(signals, STOCK_TAGS[innate], 0.4);
    if (stone.color === 'prismatic') add(signals, { wild: 1 }, 0.5);
  }
  // Mastery as a whole, for wares that use any mastery (Quartz, The Corpus Hermeticum).
  const levels = Object.values(state.mastery).reduce((sum, level) => sum + Math.max(0, level - 1), 0);
  add(signals, { mastery: 1 }, levels / 10);
  // The collection's shape.
  const shares = colorShares(stones);
  const top = Math.max(shares.red, shares.blue, shares.green);
  const mono = clamp01((top - 0.42) / 0.3);
  add(signals, { mono: 1 }, mono);
  for (const color of ORDINARY) add(signals, { [color]: 1 }, shares[color] * mono);
  const highest = stones.reduce((max, stone) => Math.max(max, stone.baseValue), 0);
  add(signals, { 'high-value': 1 }, clamp01((highest - 15) / 35));
  add(signals, { 'bag-small': 1 }, clamp01((15 - stones.length) / 6));
  add(signals, { 'bag-large': 1 }, clamp01((stones.length - 16) / 6));
  const innateTypes = new Set(stones.map((stone) => intrinsicOf(stone)));
  add(signals, { variety: 1 }, clamp01((innateTypes.size - 2) / 4));
  const inscriptions = stones.reduce((sum, stone) => sum + enhancementsOf(stone).length, 0);
  add(signals, { inscribed: 1 }, Math.min(0.5, inscriptions / 8));
  if (hasRelic(state.relics, 'the-accompanist')) add(signals, { instrument: 1 }, 1);
  const out: TagWeights = {};
  for (const [tag, value] of Object.entries(signals) as [SynergyTag, number][]) {
    const kept = round(clamp01(value));
    if (kept > 0) out[tag] = kept;
  }
  return out;
}

/** A ware's strongest single match: the most any one of its tags finds in the reading. */
export function relevance(tags: TagWeights, reading: TagWeights): number {
  let best = 0;
  for (const [tag, weight] of Object.entries(tags) as [SynergyTag, number][]) {
    const found = reading[tag] ?? 0;
    if (weight * found > best) best = weight * found;
  }
  return round(clamp01(best));
}
