import { nextInt } from './rng';
import { CLASSIC, completeMillIds, isOrdinaryColor, isWildStone, millsSharePosition, wildAtPoint, winningColor, type BoardGeometry } from './board';
import { stainedWilds, tintBoard } from './color';
import { RELIC_DEFS, AUSPICE_DEFS, AUSPICE_VALUES, DIRECT_FORMATIONS, DISCARD_VALUES, FORMATION_DEFS, PACT_FORMATIONS, breakthroughFactor, enhancementsOf, formationBonus, hasEnhancement, hasRelic, sharesInscription, standardRetention, stoneSignature } from './defs';
import { balanceAmount, emptyPulse } from './instruments';
import { INTRINSIC_DEFS, innateAbility, intrinsicOf, readingOrder } from './intrinsic';
import { NO_SUPPRESSION, OMEN_DEFS } from './omens';
import { pack, publish, toBig } from './points';
import type {
  ActionScore,
  Auspice,
  AuspiceBoon,
  BoardAchievement,
  BoardAchievementId,
  Color,
  ColorPoint,
  DirectFormation,
  EngravingHit,
  EngravingId,
  FlatBonus,
  FormationId,
  LineHighlight,
  MillBoost,
  MillBreakdown,
  MillColor,
  MoneyGain,
  Multiplier,
  InstrumentId,
  InstrumentPulse,
  OrdinaryColor,
  RelicId,
  ResonanceAward,
  RubyGain,
  ScoreAftermath,
  Stone,
  StonePart,
  IntrinsicId,
  Suppression,
} from './types';

/** What the Measure's Omens and Afflictions change about scoring. Omitted queries are unrestricted. */
export interface ScoreChallenge {
  suppression: Suppression;
  /** Points under Dormancy: a stone there completes lines but contributes nothing itself. */
  dormant?: readonly number[];
  /** Points under Insulation: resonance cannot pass through them. */
  insulated?: readonly number[];
  /** Stained Glass: a stone standing on one of these points is read in the glass's color. */
  stain?: readonly ColorPoint[];
}

export interface ScoreQuery {
  rollSeed?: number;
  actionsLeft?: number;
  lastSlide?: number;

  relicGrowth?: Partial<Record<RelicId, number>>;
  colorsScored?: Partial<Record<OrdinaryColor, number>>;
  shattered?: boolean;

  board: readonly (Stone | null)[];
  previousCompleted: readonly number[];
  scoredLines: readonly number[];
  relics: readonly RelicId[];
  millUpgrade: number;
  firstMillScored: boolean;
  /** True when this action spends the Measure's last action. */
  finalAction?: boolean;
  action: 'place' | 'move';
  movedStoneId: string | null;
  /**
   * The point a moved stone left. Exchange reads it: the mills that stood through this point broke as
   * the stone slid away. Omitted queries take the broken mills to be those standing before and not after.
   */
  movedFrom?: number | null;
  placedStoneId?: string | null;
  engravings?: readonly (readonly EngravingId[])[];
  mastery?: Partial<Record<FormationId, number>>;
  /** Breakthrough tiers bought, 0 to 3. Omitted queries have none. */
  breakthroughs?: Partial<Record<FormationId, number>>;
  spectrumAwarded?: boolean;
  /** Equilibrium has already paid this Measure. */
  equilibriumAwarded?: boolean;
  ringsAwarded?: readonly boolean[];
  /** Omitted queries use the Classic board, so older fixtures stay on that geometry. */
  geometry?: BoardGeometry;
  /** Omitted queries score as if no instrument were carried. */
  instrument?: {
    id: InstrumentId;
    discovery: number;
    chimes: number;
    knowledge: number;
    wildIds: readonly string[];
  };
  /** Snapshot fields. Omitted queries behave as an empty round memory. */
  money?: number;
  hand?: readonly Stone[];
  collection?: readonly Stone[];
  tenure?: readonly number[];
  reservoir?: readonly number[];
  seal?: readonly (OrdinaryColor | null)[];
  cast?: readonly string[];
  seen?: readonly FormationId[];
  echo?: readonly boolean[];
  amber?: readonly string[];
  jasper?: readonly string[];
  topaz?: readonly string[];
  mint?: readonly OrdinaryColor[];
  lastAction?: 'place' | 'move' | null;
  rings?: readonly number[];
  sanctuary?: readonly boolean[];
  secondLife?: number;
  /** The Ninth Bell has rung this Measure. */
  bell?: boolean;
  /** Stones The Limner's Brush made wild. A relic's doing: The Empty House silences them, The Shuttered Study does not. */
  brushed?: readonly string[];
  /** Stones in the discard pile when the action begins: The Stoker's Shovel. */
  discardCount?: number;
  /** Own colors of this Measure's discards, in order, pile and returned alike: The Mourning Ribbons. */
  discarded?: readonly Color[];
  challenge?: ScoreChallenge;
  /**
   * The board as it stands, before Stained Glass tints it. Set by effectiveQuery, which leaves
   * `board` in effective colors; read it only for a stone's own color (The Cape Light Crystal).
   */
  natural?: readonly (Stone | null)[];
  /** The Narrow Door compares candidate lines by scoring each alone against the same snapshot. */
  only?: number;
  /** This Measure's Auspices that have not acted yet. */
  auspices?: readonly Auspice[];
}

/**
 * One direct action scores in this order:
 * board after the action, new lines, formation, snapshot, stone contributions,
 * individual flats, individual multipliers, explicit retriggers, mill flats,
 * mill multipliers (the formation's breakthrough first, then the rest),
 * mill percentages (The Mourning Ribbons, rounded down),
 * Omen penalties, resonance, independent bonuses, then deferred growth.
 * Retriggers do not enqueue further retriggers. Resonance visits each mill once.
 */
function geo(query: ScoreQuery): BoardGeometry {
  return query.geometry ?? CLASSIC;
}

function sup(query: ScoreQuery): Suppression {
  return query.challenge?.suppression ?? NO_SUPPRESSION;
}

/**
 * The query as the Omens leave it. The Empty House silences every relic, The Worn Step every engraving,
 * and The Shuttered Study the instrument. Nothing the practitioner owns is touched; the scorer simply
 * does not see what is silent.
 */
export function effectiveQuery(query: ScoreQuery): ScoreQuery {
  const rules = query.challenge?.suppression;
  const stain = query.challenge?.stain;
  if (!rules && !stain?.length) return query;
  // Stained Glass tints the board that color is read from. Reading it twice changes nothing.
  const natural = query.natural ?? query.board;
  return {
    ...query,
    relics: rules?.relics ? [] : query.relics,
    engravings: rules?.engravings ? [] : query.engravings,
    instrument: rules?.instrument === 'closed' ? undefined : query.instrument,
    brushed: rules?.relics ? [] : query.brushed,
    board: tintBoard(natural, stain),
    natural,
  };
}

/** A stone's own color, whatever glass it stands on: for what asks whether it is naturally prismatic. */
function ownColor(query: ScoreQuery, position: number, stone: Stone): Stone['color'] {
  const natural = query.natural?.[position];
  return natural && natural.id === stone.id ? natural.color : stone.color;
}

/** Every temporary wild the scorer may see: the Prism's grants and the Brush's, each only while its source answers. */
function wildIdsOf(query: ScoreQuery): readonly string[] {
  // A naturally prismatic stone on glass is read in the glass's color, and is still wild.
  const glass = stainedWilds(query.natural ?? query.board, query.challenge?.stain);
  const prism = glass.length ? [...(query.instrument?.wildIds ?? []), ...glass] : query.instrument?.wildIds ?? [];
  const brushed = query.brushed ?? [];
  if (brushed.length === 0) return prism;
  return [...prism, ...brushed.filter((id) => !prism.includes(id))];
}

/** The Mourning Ribbons' boost: +15% for each distinct ordinary color discarded this Measure. */
function funeralBoost(query: ScoreQuery): MillBoost | null {
  if (!hasRelic(query.relics, 'the-chromatic-funeral')) return null;
  const colors = new Set((query.discarded ?? []).filter(isOrdinaryColor));
  if (colors.size === 0) return null;
  const percent = DISCARD_VALUES.funeral * colors.size;
  return { label: RELIC_DEFS['the-chromatic-funeral'].name, percent, relic: 'the-chromatic-funeral' };
}

/** Floor division for exact totals, so a boost always rounds down. */
function floorDiv(value: bigint, by: bigint): bigint {
  const q = value / by;
  return value < 0n && q * by !== value ? q - 1n : q;
}

/** An inscription that is cut into the stone and not silenced by an Omen. */
function cut(query: ScoreQuery, stone: Stone, type: Parameters<typeof hasEnhancement>[1]): boolean {
  return !sup(query).inscriptions && hasEnhancement(stone, type);
}

function dormantAt(query: ScoreQuery, position: number): boolean {
  return query.challenge?.dormant?.includes(position) ?? false;
}

/**
 * A line's stones as the rest of the mill reads them. A dormant stone still stands there, with its
 * color, nature and identity, but shows no inscription: Dormancy silences what is cut into it.
 */
function peersOf(query: ScoreQuery, line: readonly number[]): Stone[] {
  return line.flatMap((position) => {
    const stone = query.board[position];
    if (!stone) return [];
    return dormantAt(query, position) ? [{ ...stone, type: 'ordinary' as const, enhancements: [] }] : [stone];
  });
}

/** The base value a stone scores with. The Undone Years overrides it; the stored value is untouched. */
function baseOf(query: ScoreQuery, stone: Stone): number {
  return sup(query).base ?? stone.baseValue;
}

/** Base values a line holds for instrument and relic sums. A dormant stone adds nothing. */
function lineBase(query: ScoreQuery, line: readonly number[]): number {
  return line.reduce((total, pos) => {
    const stone = query.board[pos];
    return total + (stone && !dormantAt(query, pos) ? baseOf(query, stone) : 0);
  }, 0);
}

/** The innate ability that fires, after The Black Sun and The Pale Stone. A Mirror cannot copy a silenced nature. */
function abilityOf(
  query: ScoreQuery,
  stone: Stone,
  previous: Stone | null,
  next: Stone | null,
  hall: boolean,
): { ability: IntrinsicId | null; copied: boolean } {
  const rules = sup(query);
  if (rules.innate) return { ability: null, copied: false };
  if (rules.pale && intrinsicOf(stone) === rules.pale) return { ability: null, copied: false };
  const muted = (entry: Stone | null) => (entry && rules.pale && intrinsicOf(entry) === rules.pale ? null : entry);
  return innateAbility(stone, muted(previous), muted(next), hall);
}

/** Lines standing on this board, as the Measure's Omens allow them to be read. */
export function standingLines(raw: ScoreQuery): number[] {
  const query = effectiveQuery(raw);
  return completeMillIds(
    query.board,
    query.engravings,
    geo(query),
    wildIdsOf(query),
    hasRelic(query.relics, 'trinity'),
    !sup(query).inscriptions,
    query.challenge?.dormant,
  );
}

function halve(value: bigint): bigint {
  return value >= 0n ? value / 2n : -((-value + 1n) / 2n);
}

export function emptyActionScore(): ActionScore {
  return {
    mills: [],
    points: 0,
    exact: '0',
    money: [],
    rubyGains: [],
    infusionGains: [],
    relics: [],
    double: false,
    achievements: [],
    highlight: [],
    suppressed: [],
    resonance: [],
    aftershock: 0,
    instrument: emptyPulse(),
    removed: [],
    spared: [],
    returned: [],
    bonuses: [],
    returning: null,
    aftermath: emptyAftermath(0, 0),
    boons: [],
  };
}

export function evaluateTransition(raw: ScoreQuery): ActionScore {
  const query = effectiveQuery(raw);
  const rules = sup(query);
  const geometry = geo(query);
  const trinity = hasRelic(query.relics, 'trinity');
  const formed = standingLines(query);
  const previous = new Set(query.previousCompleted);
  const fresh = formed.filter((id) => !previous.has(id));
  const already = new Set(query.scoredLines);
  // Lines allowed to score directly. The Broken Serpent keeps a line from scoring twice; The
  // The Narrow Door keeps only the strongest of several. The rest still stand on the board.
  let eligible = rules.once ? fresh.filter((id) => !already.has(id)) : fresh;
  if (query.only != null) eligible = eligible.filter((id) => id === query.only);
  else if (rules.division && eligible.length >= 2) eligible = [strongest(query, eligible)];
  const suppressed = fresh.filter((id) => !eligible.includes(id));
  const double = eligible.length >= 2;
  const occupied = query.board.reduce((count, stone) => count + (stone ? 1 : 0), 0);
  const relics = new Set<RelicId>();
  const money: MoneyGain[] = [];
  const rubyMap = new Map<string, number>();
  const innateMap = new Map<string, number>();
  const infusionMap = new Map<string, number>();
  const removed: string[] = [];
  const sparks: Spark[] = [];
  // Echo answers every stone that scores on it, once an action: nothing carries between actions.
  const echoSpent = new Set<number>();
  const amberUsed = new Set(query.amber ?? []);
  const jasperUsed = new Set(query.jasper ?? []);
  const amberGains: RubyGain[] = [];
  const jasperGains: RubyGain[] = [];
  const rosetta = hasRelic(query.relics, 'the-rosetta-stone');
  const prodigies = prodigyIds(query);
  const collection = collectionOf(query);

  const dimmed = rules.instrument === 'dimmed';
  const dim = (amount: number) => (dimmed ? Math.floor(amount / 2) : amount);
  const astrolabe = astrolabeBonuses(query, eligible, already);
  const harmony = dim(query.instrument?.id === 'balance' ? balanceAmount(query.board) : 0);
  const knowledge = dim(query.instrument?.id === 'reckoner' ? query.instrument.knowledge : 0);

  const funeral = funeralBoost(query);
  const millExacts: bigint[] = [];
  const shape = shapeOf(query, formed, previous, geometry);
  const poised = !hasRelic(query.relics, 'the-tripod') ? 0
    : disjointTriple(formed, geometry) ? 4
    : formed.some((id, i) => formed.slice(i + 1).some(other => !millsSharePosition(id, other, geometry))) ? 2 : 0;
  const boons = auspiceBoons(query, eligible, geometry);
  const mills: MillBreakdown[] = eligible.map((millId) => {
    const line = geometry.mills[millId];
    const stones = line.map((position) => query.board[position]) as Stone[];
    const wilds = lineWilds(query, line);
    const color = winningColor(stones, wilds, trinity, false);
    if (!color) throw new Error(`Mill ${millId} was marked complete without a winning color.`);
    const reformed = already.has(millId);
    const hits: EngravingHit[] = [];
    const { formation, linked, joins, leaves } = classifyMill(millId, eligible, already, shape);
    const alone = !formed.some((other) => other !== millId && millsSharePosition(millId, other, geometry));
    const activated = activateMill(query, millId, line, stones, color, formation, double, reformed, alone, new Set(formed), prodigies, hits, echoSpent, sparks);
    const peers = peersOf(query, line);
    const flats = flatBonuses(query, peers, line, color, occupied, formed, millId, collection);
    if (formation === 'simple' && hasRelic(query.relics, 'first-principles') && rules.formations !== 'forgotten') {
      flats.push({ label: RELIC_DEFS['first-principles'].name, amount: 20 * masteryLevel(query, 'simple'), relic: 'first-principles' });
    }
    const discovered = dim(astrolabe.bonus.get(millId) ?? 0);
    if (discovered > 0) flats.push({ label: 'Astrolabe', amount: discovered });
    if (harmony > 0) flats.push({ label: 'Balance', amount: harmony });
    if (knowledge > 0) flats.push({ label: 'Reckoner', amount: knowledge });
    const bonus = bonusOf(query, formation, rosetta);
    if (bonus !== 0) flats.push({ label: formationName(formation, eligible.length), amount: bonus });
    if (rosetta && bonus !== bonusOf(query, formation)) relics.add('the-rosetta-stone');
    const multipliers = multiplierList(query, peers, line, occupied, double, reformed, alone, poised, formation, wilds, collection.length, color);
    if (query.relics.includes('gambler')) {
      // One time in three, ×3; otherwise ×1. The preview shows the roll before it is played.
      const roll = nextInt({ state: (query.rollSeed ?? 0) ^ Math.imul(millId + 1, 0x9e3779b1) }, GAMBLER_ODDS);
      multipliers.push({ label: RELIC_DEFS['gambler'].name, factor: roll.value === 0 ? 3 : 1, relic: 'gambler' });
    }
    if (query.relics.includes('the-junction') && junctionLinks(millId, formed, geometry) >= THRESHOLDS.junction) {
      multipliers.push({ label: RELIC_DEFS['the-junction'].name, factor: 2, relic: 'the-junction' });
    }
    if (query.relics.includes('architect')) {
      const count = line.filter(pos => marksAt(query, pos).length > 0).length;
      if (count >= 2) multipliers.push({ label: RELIC_DEFS['architect'].name, factor: count === 3 ? 4 : 2, relic: 'architect' });
    }
    for (const _crown of activated.crowns) multipliers.push({ label: 'Crown ×2', factor: 2 });
    multipliers.push(...engravedMultipliers(query, line, reformed, hits));
    for (const boon of boons) {
      if (boon.factor > 1 && boon.mills.includes(millId)) {
        multipliers.push({ label: `${AUSPICE_DEFS[boon.kind].name} ×${boon.factor}`, factor: boon.factor, auspice: boon.kind });
      }
    }
    // The formation's breakthrough multiplies the whole line, stones and bonus alike: once for each
    // line, a Double Mill's included. It is read first, as the formation's own beat.
    const secret = breakthroughOf(query, formation);
    if (secret > 1) multipliers.unshift({ label: `${breakthroughLabel(formation, eligible.length)} ×${secret}`, factor: secret, breakthrough: formation });
    const parts = activated.parts;
    const stoneExact = parts.reduce((sum, part) => sum + toBig(part.exact ?? part.amount), 0n);
    settleThresholds(flats, multipliers, stoneExact);
    remember(relics, flats, multipliers);

    const flatSum = flats.reduce((sum, flat) => sum + flat.amount, 0);
    const factor = multipliers.reduce((product, mult) => product * mult.factor, 1);
    const rawExact = stoneExact + BigInt(flatSum);
    let totalExact = rawExact * BigInt(factor);
    // Percentages come after every whole-mill multiplier and before Omen penalties.
    const boost = funeral;
    if (boost) {
      totalExact = floorDiv(totalExact * BigInt(100 + boost.percent), 100n);
      relics.add(boost.relic);
    }
    const penalties: string[] = [];
    if (rules.fading && reformed) {
      totalExact = halve(totalExact);
      penalties.push(`${OMEN_DEFS.fading.name} ×½`);
    }
    if (rules.stillness && query.action === 'move') {
      totalExact = halve(totalExact);
      penalties.push(`${OMEN_DEFS.stillness.name} ×½`);
    }
    millExacts.push(totalExact);

    money.push(...activated.money);
    for (const [stoneId, amount] of activated.growth) rubyMap.set(stoneId, (rubyMap.get(stoneId) ?? 0) + amount);
    for (const [stoneId, amount] of activated.innate) innateMap.set(stoneId, (innateMap.get(stoneId) ?? 0) + amount);
    for (const [stoneId, amount] of activated.infusion) infusionMap.set(stoneId, (infusionMap.get(stoneId) ?? 0) + amount);
    for (const id of activated.removed) if (!removed.includes(id)) removed.push(id);
    for (const id of activated.relics) relics.add(id);
    noteGrowth(query, line, formation, amberUsed, jasperUsed, amberGains, jasperGains);

    const rawPacked = pack(rawExact);
    const totalPacked = pack(totalExact);
    return {
      millId,
      color,
      parts,
      flats,
      multipliers,
      factor,
      hits,
      raw: rawPacked.n,
      total: totalPacked.n,
      exact: totalPacked.exact,
      reformed,
      formation,
      linked,
      ...(joins ? { joins } : {}),
      ...(leaves ? { leaves } : {}),
      ...(penalties.length ? { penalties } : {}),
      ...(boost ? { boost: { ...boost } } : {}),
    };
  });


  const pay = (relic: RelicId, amount: number) => {
    if (amount <= 0 || !query.relics.includes(relic)) return;
    money.push({ source: RELIC_DEFS[relic].name, amount, relic });
    relics.add(relic);
  };
  if (mills.length && !query.firstMillScored) {
    pay('first-light', 2);
    if (query.money === 0) pay('double-or-nothing', 5);
  }
  if (query.action === 'move') pay('courier', mills.length);
  if (boons.length) pay('tollbook', 2);
  if (query.relics.includes('corner-shop')) {
    for (const mill of mills) {
      const points = geometry.mills[mill.millId].map(pos => geometry.points[pos]);
      if (!mill.reformed && points.every(p => p.ring === points[0].ring && p.ring >= 0)) {
        pay('corner-shop', points.filter(p => p.slot % 2 === 0).length);
      }
    }
  }
  if (hasRelic(query.relics, 'emerald-ledger')) {
    const count = Math.min(2 - (query.colorsScored?.green ?? 0), mills.filter(m => m.color === 'green').length);
    if (count > 0) {
      money.push({ source: RELIC_DEFS['emerald-ledger'].name, amount: count * 2, relic: 'emerald-ledger' });
      relics.add('emerald-ledger');
    }
  }
  const minted = new Set(query.mint ?? []);
  for (const mill of mills) {
    if (!isOrdinaryColor(mill.color) || minted.has(mill.color)) continue;
    if (!hasRelic(query.relics, 'the-mint')) continue;
    const first = minted.size === 0;
    minted.add(mill.color);
    if (first) continue;
    relics.add('the-mint');
    money.push({ source: RELIC_DEFS['the-mint'].name, amount: 2, relic: 'the-mint' });
  }

  const achievements = eligible.length > 0 ? boardAchievements(query, formed, geometry, rosetta, relics) : [];
  const resonance = resolveResonance(query, mills, formed, previous, geometry, double, relics, money);
  const roadExact = resonance.reduce((sum, award) => sum + BigInt(award.road), 0n);
  const aftershockExact = aftershockValue(query, resonance);
  const aftershock = publish(aftershockExact);
  if (resonance.length > 0) {
    if (hasRelic(query.relics, 'perpetuity')) relics.add('perpetuity');
    if (hasRelic(query.relics, 'amplifier')) relics.add('amplifier');
    if (hasRelic(query.relics, 'ouroboric-echo') && mills.some((mill) => mill.reformed)) relics.add('ouroboric-echo');
    if (aftershock > 0) relics.add('aftershock');
    if (roadExact > 0n) relics.add('the-long-road');
  }

  const bonuses: FlatBonus[] = [];
  const returning = returningNote(query, resonance, geometry, new Set(formed), bonuses, relics, money, rubyMap, innateMap, sparks);
  if (mills.length && hasRelic(query.relics, 'chromatic-bridge')) {
    const colors = new Set(formed.map(id => lineColor(query, id, geometry)).filter(isOrdinaryColor));
    if (colors.size >= 2) {
      bonuses.push({ label: RELIC_DEFS['chromatic-bridge'].name, amount: 30, relic: 'chromatic-bridge' });
      relics.add('chromatic-bridge');
    }
  }
  const pact = spectrumPact(query, achievements, relics);


  for (const boon of boons) {
    if (boon.money > 0) money.push({ source: AUSPICE_DEFS[boon.kind].name, amount: boon.money, position: boon.pos });
  }
  const rubyGains: RubyGain[] = [
    ...[...rubyMap.entries()].map(([stoneId, amount]) => ({ stoneId, amount })),
    ...[...innateMap.entries()].map(([stoneId, amount]) => ({ stoneId, amount, label: 'Ruby' })),
    ...boons.filter((boon) => boon.growth > 0 && boon.stoneId).map((boon) => ({ stoneId: boon.stoneId as string, amount: boon.growth, label: AUSPICE_DEFS[boon.kind].name })),
  ];
  const infusionGains: RubyGain[] = [...infusionMap.entries()].map(([stoneId, amount]) => ({ stoneId, amount }));
  const split = splitRemoval(query, removed);
  // Only the original activations propagate growth. Shared gains never start another chain.
  const share = (stone: Stone, amount: number, relic: RelicId) => {
    if (stone.spectral || amount <= 0) return;
    rubyGains.push({ stoneId: stone.id, amount, label: RELIC_DEFS[relic].name });
    relics.add(relic);
  };
  if (hasRelic(query.relics, 'crimson-harvest') && !query.colorsScored?.red) {
    const first = mills.find(m => m.color === 'red');
    if (first) for (const pos of geometry.mills[first.millId]) share(query.board[pos]!, 3, 'crimson-harvest');
  }
  if (hasRelic(query.relics, 'royal-blood')) {
    const rubies = collection.filter(stone => intrinsicOf(stone) === 'ruby').sort((a, b) => a.id.localeCompare(b.id));
    for (const [id, value] of innateMap) {
      const sibling = rubies.find(stone => stone.id !== id);
      if (sibling && rubies.some(stone => stone.id === id)) share(sibling, Math.floor(value / 2), 'royal-blood');
    }
  }
  if (hasRelic(query.relics, 'furnace')) {
    for (const id of split.ashes) {
      const ember = query.board.find(stone => stone?.id === id);
      if (!ember || intrinsicOf(ember) !== 'ember') continue;
      const mill = mills.find(m => geometry.mills[m.millId].some(pos => query.board[pos]?.id === id));
      if (!mill) continue;
      const peers = geometry.mills[mill.millId].map(pos => query.board[pos]!).filter(stone => stone.id !== id);
      peers.forEach((stone, i) => share(stone, Math.floor((ember.baseValue + (i === 0 ? 1 : 0)) / 2), 'furnace'));
    }
  }
  const highlight = highlightLines(query, formed, mills, achievements, resonance, geometry);
  const instrument = instrumentPulse(query, eligible, formed, geometry, astrolabe.discovery);

  let exact = millExacts.reduce((sum, total) => sum + total, 0n);
  exact += BigInt(achievements.reduce((sum, award) => sum + award.points, 0));
  exact += resonance.reduce((sum, award) => sum + toBig(award.exact ?? award.points), 0n);
  exact += roadExact;
  exact += aftershockExact;
  exact += BigInt(instrument.bonus);
  exact += bonuses.reduce((sum, bonus) => sum + toBig(bonus.exact ?? bonus.amount), 0n);
  const packed = pack(exact);
  const aftermath = buildAftermath(query, geometry, mills, achievements, echoSpent, sparks, amberGains, jasperGains, money, minted, pact, split);

  return {
    mills,
    points: packed.n,
    exact: packed.exact,
    money,
    rubyGains,
    infusionGains,
    relics: [...relics],
    double,
    achievements,
    highlight,
    suppressed,
    resonance,
    aftershock,
    ...(aftershockExact > 0n ? { aftershockExact: aftershockExact.toString() } : {}),
    instrument,
    removed: split.ashes,
    spared: split.spared,
    returned: split.returned,
    bonuses,
    returning,
    aftermath,
    boons,
  };
}

/** A swap moves two stones. The ghost left by a Phantom is stationary. */
function swapPartner(query: ScoreQuery): Stone | null {
  if (query.action !== 'move' || query.movedFrom == null) return null;
  const other = query.board[query.movedFrom];
  return other && !other.spectral ? other : null;
}

function moved(query: ScoreQuery, stone: Stone): boolean {
  return query.action === 'move' && (stone.id === query.movedStoneId || stone.id === swapPartner(query)?.id);
}

/**
 * The Auspices this action wakes: each answers the first action that completes a line through it,
 * with the Confluence waiting for two lines at once and the Current for a stone slid onto it.
 */
function auspiceBoons(query: ScoreQuery, eligible: readonly number[], geometry: BoardGeometry): AuspiceBoon[] {
  const boons: AuspiceBoon[] = [];
  if (eligible.length === 0) return boons;
  for (const auspice of query.auspices ?? []) {
    if (auspice.spent) continue;
    const mills = eligible.filter((id) => geometry.mills[id].includes(auspice.pos));
    if (mills.length === 0) continue;
    const stone = query.board[auspice.pos];
    const boon: AuspiceBoon = { pos: auspice.pos, kind: auspice.kind, mills, actions: 0, money: 0, factor: 1, growth: 0 };
    switch (auspice.kind) {
      case 'confluence':
        if (mills.length < 2) continue;
        boon.factor = AUSPICE_VALUES.confluence;
        break;
      case 'current':
        if (!stone || !moved(query, stone)) continue;
        boon.factor = AUSPICE_VALUES.current;
        break;
      case 'lamp':
        boon.factor = AUSPICE_VALUES.lamp;
        break;
      case 'tide':
        boon.actions = AUSPICE_VALUES.tide;
        break;
      case 'purse':
        boon.money = AUSPICE_VALUES.purse;
        break;
      case 'seed':
        if (!stone) continue;
        boon.growth = AUSPICE_VALUES.seed;
        boon.stoneId = stone.id;
        break;
    }
    boons.push(boon);
  }
  return boons;
}

/**
 * The Narrow Door: of several lines completed together, the one with the highest direct score, each
 * scored alone against the same snapshot. Ties go to the lower line id.
 */
function strongest(query: ScoreQuery, candidates: readonly number[]): number {
  let best = candidates[0];
  let bestValue: bigint | null = null;
  for (const millId of [...candidates].sort((a, b) => a - b)) {
    const alone = evaluateTransition({ ...query, only: millId });
    const value = toBig(alone.mills[0]?.exact ?? alone.mills[0]?.total ?? 0);
    if (bestValue == null || value > bestValue) {
      best = millId;
      bestValue = value;
    }
  }
  return best;
}

function remember(relics: Set<RelicId>, flats: readonly FlatBonus[], multipliers: readonly Multiplier[]): void {
  for (const flat of flats) if (flat.relic) relics.add(flat.relic);
  for (const mult of multipliers) if (mult.relic) relics.add(mult.relic);
}

function emptyAftermath(points: number, mills: number): ScoreAftermath {
  return {
    echo: [],
    crucible: [],
    amber: [],
    jasper: [],
    topaz: [],
    mint: [],
    pact: null,
    rings: [],
    seen: [],
    cast: Array.from({ length: mills }, () => ''),
    scoringAction: null,
    reservoir: Array.from({ length: points }, () => 0),
    seal: Array.from({ length: points }, () => null),
    sanctuary: Array.from({ length: points }, () => false),
    secondLife: 0,
    bell: false,
  };
}

function lineWilds(query: ScoreQuery, line: readonly number[]): boolean[] {
  const wildIds = wildIdsOf(query);
  return line.map((pos) => wildAtPoint(query.board[pos], marksAt(query, pos), wildIds, !sup(query).inscriptions, dormantAt(query, pos)));
}

function astrolabeBonuses(
  query: ScoreQuery,
  fresh: readonly number[],
  already: ReadonlySet<number>,
): { bonus: Map<number, number>; discovery: number } {
  const bonus = new Map<number, number>();
  let discovery = query.instrument?.discovery ?? 0;
  if (query.instrument?.id !== 'astrolabe') return { bonus, discovery };
  for (const millId of fresh) {
    if (already.has(millId)) {
      discovery = 0;
      bonus.set(millId, 0);
    } else {
      bonus.set(millId, discovery);
      discovery += 10;
    }
  }
  return { bonus, discovery };
}

function instrumentPulse(
  query: ScoreQuery,
  fresh: readonly number[],
  formed: readonly number[],
  geometry: BoardGeometry,
  discovery: number,
): InstrumentPulse {
  const pulse = emptyPulse(query.instrument?.discovery ?? 0, query.instrument?.chimes ?? 0);
  if (!query.instrument) return pulse;
  if (query.instrument.id === 'astrolabe') pulse.discovery = discovery;
  if (query.instrument.id === 'carillon' && fresh.length > 0) {
    pulse.chimes = query.instrument.chimes + 1;
    if (pulse.chimes >= 3) {
      pulse.chimes = 0;
      pulse.label = 'Carillon';
      for (const millId of formed) {
        const line = geometry.mills[millId];
        pulse.bonus += Math.floor(lineBase(query, line) / 2);
        pulse.mills.push(millId);
      }
      if (sup(query).instrument === 'dimmed') pulse.bonus = Math.floor(pulse.bonus / 2);
    }
  }
  if (query.instrument.id === 'prism' && fresh.length > 0) {
    pulse.note = 'A random stone in hand may turn wild.';
  }
  return pulse;
}

/** The mastery level scoring reads. The Slipped Wheels treats every formation as level I. */
function masteryLevel(query: ScoreQuery, id: FormationId): number {
  if (sup(query).formations) return 1;
  return query.mastery?.[id] ?? 1;
}

/** The level the practitioner has studied, whatever the Omens say. */
function ownedLevel(query: ScoreQuery, id: FormationId): number {
  return query.mastery?.[id] ?? 1;
}

/** A formation's bonus. The Great Forgetting removes it at every level. */
function bonusOf(query: ScoreQuery, id: FormationId, rosetta = false): number {
  if (sup(query).formations === 'forgotten') return 0;
  return formationBonus(id, masteryLevel(query, id), rosetta);
}

/**
 * A formation's breakthrough multiplier as scoring reads it: ×1 unstudied. The Slipped Wheels and The
 * Great Forgetting suppress it for the Measure; the breakthrough itself is kept.
 */
function breakthroughOf(query: ScoreQuery, id: FormationId): number {
  if (sup(query).formations) return 1;
  return breakthroughFactor(query.breakthroughs?.[id] ?? 0);
}

function breakthroughLabel(id: FormationId, count: number): string {
  return `${id === 'double' ? simultaneousName(Math.max(2, count)) : FORMATION_DEFS[id].name} Breakthrough`;
}

export function simultaneousName(count: number): string {
  const names = ['', '', 'Double Mill', 'Triple Mill', 'Quadruple Mill', 'Quintuple Mill', 'Sextuple Mill', 'Septuple Mill', 'Octuple Mill'];
  return names[count] ?? `${count}-Mill`;
}

export function simultaneousShout(count: number): string {
  return simultaneousName(count).toUpperCase();
}

function formationName(id: DirectFormation, count = 2): string {
  if (id === 'double') return simultaneousName(count);
  return FORMATION_DEFS[id].name;
}

/**
 * What the board looked like around an action, as the formations of the lines it completes read it:
 * the standing lines before and after, which of the earlier ones the action broke, the point a moved
 * stone arrived on, and the clusters the earlier lines made.
 */
interface ActionShape {
  formed: readonly number[];
  previous: ReadonlySet<number>;
  geometry: BoardGeometry;
  /** Lines each moving stone broke, keyed by its destination. */
  departures: ReadonlyMap<number, number[]>;
  /** For each line that stood before the action, the cluster of touching lines it belonged to. */
  cluster: ReadonlyMap<number, number>;
}

function shapeOf(query: ScoreQuery, formed: readonly number[], previous: ReadonlySet<number>, geometry: BoardGeometry): ActionShape {
  const standing = new Set(formed);
  const departures = new Map<number, number[]>();
  if (query.action === 'move' && query.movedStoneId) {
    const at = query.board.findIndex(stone => stone?.id === query.movedStoneId);
    const from = query.movedFrom;
    const broken = [...previous].filter(id => !standing.has(id));
    if (at >= 0) {
      departures.set(at, broken.filter(id => from == null || geometry.mills[id].includes(from)));
      if (from != null && swapPartner(query)) {
        departures.set(from, broken.filter(id => geometry.mills[id].includes(at)));
      }
    }
  }
  return { formed, previous, geometry, departures, cluster: clustersOf([...previous], geometry) };
}

/**
 * Lines grouped by touch: two lines that share a point are in one cluster, and so is any line that
 * touches either. Each line maps to the lowest line id in its cluster. Insulation is not read here;
 * it stops resonance, not the shape of the board.
 */
function clustersOf(lines: readonly number[], geometry: BoardGeometry): Map<number, number> {
  const sorted = [...lines].sort((a, b) => a - b);
  const root = new Map<number, number>(sorted.map((id) => [id, id]));
  const find = (id: number): number => {
    let at = id;
    while (root.get(at) !== at) at = root.get(at) as number;
    return at;
  };
  for (let i = 0; i < sorted.length; i++) {
    for (let j = i + 1; j < sorted.length; j++) {
      if (!millsSharePosition(sorted[i], sorted[j], geometry)) continue;
      const a = find(sorted[i]);
      const b = find(sorted[j]);
      if (a !== b) root.set(Math.max(a, b), Math.min(a, b));
    }
  }
  return new Map(sorted.map((id) => [id, find(id)]));
}

/**
 * A line's formation, by priority: Double Mill, Restoration, Exchange, Bridge, Linked Mill, Simple
 * Mill. One formation names each line; they never stack. The line is linked, whatever it is named,
 * when it shares a stone with a mill that stood before the action and stands after it.
 */
function classifyMill(
  millId: number,
  fresh: readonly number[],
  scored: ReadonlySet<number>,
  shape: ActionShape,
): { formation: DirectFormation; linked: boolean; joins?: number[]; leaves?: number[] } {
  const { formed, previous, geometry } = shape;
  const supports = formed.filter(
    (other) => other !== millId && previous.has(other) && millsSharePosition(millId, other, geometry),
  );
  const linked = supports.length > 0;
  if (fresh.length >= 2) return { formation: 'double', linked };
  if (scored.has(millId)) return { formation: 'restoration', linked };
  const leaves = exchangeLines(millId, shape);
  if (leaves.length) return { formation: 'exchange', linked, leaves };
  const joins = bridges(supports, shape);
  if (joins) return { formation: 'bridge', linked, joins };
  return { formation: linked ? 'linked' : 'simple', linked };
}

/**
 * Exchange: a stone slid out of a standing mill, breaking it, and completed this line. The line is
 * new this Measure (Restoration is read first) and is not the one it left, which no longer stands.
 */
function exchangeLines(millId: number, shape: ActionShape): number[] {
  const leaves = shape.geometry.mills[millId].flatMap(pos => shape.departures.get(pos) ?? []);
  return [...new Set(leaves)].sort((a, b) => a - b);
}

/**
 * Bridge: two of the lines this one touches stood before the action and still stand, share no stone
 * with each other, and belonged to separate clusters until this line joined them. Each shares a
 * different stone with the new line, as two lines that share none of their own must. However many
 * such pairs there are, the line is one Bridge; the pair with the lowest line ids is the one named.
 */
function bridges(supports: readonly number[], shape: ActionShape): number[] | null {
  const sorted = [...supports].sort((a, b) => a - b);
  for (let i = 0; i < sorted.length; i++) {
    for (let j = i + 1; j < sorted.length; j++) {
      const a = sorted[i];
      const b = sorted[j];
      if (millsSharePosition(a, b, shape.geometry)) continue;
      if (shape.cluster.get(a) !== shape.cluster.get(b)) return [a, b];
    }
  }
  return null;
}

/**
 * Equilibrium: three standing lines that share no stone, nine points in all. Every set of three is
 * tried, so a valid three is found among any number of other lines; the lowest line ids are returned.
 */
export function disjointTriple(formed: readonly number[], geometry: BoardGeometry): [number, number, number] | null {
  const lines = [...formed].sort((a, b) => a - b);
  for (let i = 0; i < lines.length; i++) {
    for (let j = i + 1; j < lines.length; j++) {
      if (millsSharePosition(lines[i], lines[j], geometry)) continue;
      for (let k = j + 1; k < lines.length; k++) {
        if (millsSharePosition(lines[i], lines[k], geometry) || millsSharePosition(lines[j], lines[k], geometry)) continue;
        return [lines[i], lines[j], lines[k]];
      }
    }
  }
  return null;
}

/**
 * A line that joins the standing structure, as The Glass Harmonica, the Harmonic Seal and the old Linked
 * Mill read it: a Linked Mill, a Bridge, or an Exchange whose new line touches a mill still standing.
 */
export function linksStanding(mill: Pick<MillBreakdown, 'formation' | 'linked'>): boolean {
  return mill.formation === 'linked' || mill.formation === 'bridge' || (mill.formation === 'exchange' && mill.linked === true);
}

function boardAchievements(
  query: ScoreQuery,
  formed: readonly number[],
  geometry: BoardGeometry,
  rosetta: boolean,
  relics: Set<RelicId>,
): BoardAchievement[] {
  const awards: BoardAchievement[] = [];
  const rules = sup(query);
  // A board formation's breakthrough multiplies its own award, after every other change to it.
  const award = (id: BoardAchievementId, base: number, extra: Partial<BoardAchievement> = {}): BoardAchievement => {
    const factor = breakthroughOf(query, id);
    return factor > 1 && base !== 0
      ? { id, ...extra, points: base * factor, breakthrough: factor, base }
      : { id, ...extra, points: base };
  };
  if (!rules.spectrum && !query.spectrumAwarded && spectrumColors(query, formed, geometry)) {
    const points = bonusOf(query, 'spectrum', rosetta);
    if (rosetta && points !== bonusOf(query, 'spectrum')) relics.add('the-rosetta-stone');
    awards.push(award('spectrum', points));
  }
  const balanced = query.equilibriumAwarded ? null : disjointTriple(formed, geometry);
  if (balanced) {
    const points = bonusOf(query, 'equilibrium', rosetta);
    if (rosetta && points !== bonusOf(query, 'equilibrium')) relics.add('the-rosetta-stone');
    awards.push(award('equilibrium', points, { mills: balanced }));
  }
  if (rules.ring) return awards;
  const order = [...(query.rings ?? [])];
  const freshRings = formedRings(formed, geometry)
    .filter((ring) => !query.ringsAwarded?.[ring])
    .sort((a, b) => a - b);
  const base = bonusOf(query, 'perfect-ring', rosetta);
  if (rosetta && freshRings.length > 0 && base !== bonusOf(query, 'perfect-ring')) relics.add('the-rosetta-stone');
  const crowned = hasRelic(query.relics, 'crown-of-rings');
  for (const ring of freshRings) {
    const place = order.length + 2;
    order.push(ring);
    const points = crowned ? base * place : base;
    if (crowned) relics.add('crown-of-rings');
    awards.push(award('perfect-ring', points, { ring }));
  }
  return awards;
}

function spectrumColors(query: ScoreQuery, formed: readonly number[], geometry: BoardGeometry): boolean {
  const colors = new Set<MillColor>();
  for (const millId of formed) {
    const color = lineColor(query, millId, geometry);
    if (color) colors.add(color);
  }
  return colors.has('red') && colors.has('blue') && colors.has('green');
}

function formedRings(formed: readonly number[], geometry: BoardGeometry): number[] {
  const standing = new Set(formed);
  const rings: number[] = [];
  geometry.rings.forEach((sides, ring) => {
    if (sides.every((id) => standing.has(id))) rings.push(ring);
  });
  return rings;
}

function lineColor(query: ScoreQuery, millId: number, geometry: BoardGeometry): MillColor | null {
  const line = geometry.mills[millId];
  const stones = line.map((position) => query.board[position]);
  return winningColor(stones, lineWilds(query, line), hasRelic(query.relics, 'trinity'), false);
}

function highlightLines(
  query: ScoreQuery,
  formed: readonly number[],
  mills: readonly MillBreakdown[],
  achievements: readonly BoardAchievement[],
  resonance: readonly ResonanceAward[],
  geometry: BoardGeometry,
): LineHighlight[] {
  const lines = new Map<number, MillColor>();
  for (const mill of mills) lines.set(mill.millId, mill.color);
  const spectrum = achievements.some((award) => award.id === 'spectrum');
  const rings = new Set(
    achievements.filter((award) => award.id === 'perfect-ring' && award.ring != null).map((award) => award.ring as number),
  );
  const extra: number[] = [];
  if (spectrum) extra.push(...formed);
  for (const award of achievements) if (award.id === 'equilibrium') extra.push(...(award.mills ?? []));
  for (const ring of rings) extra.push(...geometry.rings[ring]);
  for (const award of resonance) extra.push(award.millId);
  for (const millId of extra) {
    if (lines.has(millId)) continue;
    const color = lineColor(query, millId, geometry);
    if (color) lines.set(millId, color);
  }
  return [...lines.entries()].map(([millId, color]) => ({ millId, color }));
}

function marksAt(query: ScoreQuery, position: number): readonly EngravingId[] {
  return query.engravings?.[position] ?? [];
}

interface Spark {
  stoneId: string;
  position: number;
}

interface MillActivation {
  parts: StonePart[];
  money: MoneyGain[];
  growth: Map<string, number>;
  innate: Map<string, number>;
  infusion: Map<string, number>;
  removed: string[];
  relics: RelicId[];
  /** Crowns in this line that stand in two completed lines: each scores the line ×2. */
  crowns: string[];
}

/** Scores an Ember adds after its own. */
const EMBER_AGAIN = 2;

interface Activation {
  index: number;
  retrigger: boolean;
  source: 'direct' | 'eternal' | 'echo';
}

function activateMill(
  query: ScoreQuery,
  millId: number,
  line: readonly number[],
  stones: readonly Stone[],
  color: MillColor,
  formation: DirectFormation,
  double: boolean,
  reformed: boolean,
  alone: boolean,
  formed: ReadonlySet<number>,
  prodigies: ReadonlySet<string>,
  hits: EngravingHit[],
  echoSpent: Set<number>,
  sparks: Spark[],
): MillActivation {
  const geometry = geo(query);
  const order = readingOrder(line, geometry.points);
  const ordered = order.map((position) => ({
    position,
    stone: stones[line.indexOf(position)],
  }));
  const pending: Activation[] = ordered.map((_, index) => ({ index, retrigger: false, source: 'direct' }));
  const peers = peersOf(query, line);
  const parts: StonePart[] = [];
  const money: MoneyGain[] = [];
  const growth = new Map<string, number>();
  const innate = new Map<string, number>();
  const infusion = new Map<string, number>();
  const removed: string[] = [];
  const crowns: string[] = [];
  const triggered = new Set<RelicId>();
  const voids = ordered.filter((entry) => intrinsicOf(entry.stone) === 'void').length;
  const copies = hasRelic(query.relics, 'the-last-word') ? 2 : 1;
  const hall = hasRelic(query.relics, 'hall-of-mirrors');
  const extinguished = sup(query).retriggers;
  // A Mirror cannot copy a dormant stone: the stone beside it has nothing to offer.
  const readable = (index: number) => {
    const entry = ordered[index];
    return entry && !dormantAt(query, entry.position) ? entry.stone : null;
  };

  for (let cursor = 0; cursor < pending.length; cursor++) {
    const act = pending[cursor];
    const current = ordered[act.index];
    if (dormantAt(query, current.position)) {
      // Dormancy: the stone completes the line and contributes nothing of its own.
      if (!act.retrigger) {
        parts.push({
          stoneId: current.stone.id,
          position: current.position,
          type: current.stone.type,
          color: current.stone.color,
          amount: 0,
          exact: '0',
          notes: ['Dormant'],
        });
      }
      continue;
    }
    const previous = act.index > 0 ? readable(act.index - 1) : null;
    const next = act.index + 1 < ordered.length ? readable(act.index + 1) : null;
    const resolved = abilityOf(query, current.stone, previous, next, hall);
    const scorer = resolved.copied
      ? mirrorScorer(query, current.stone, previous, next, triggered)
      : current.stone;
    const direct = contribute(query, scorer, current.position, peers, {
      ability: resolved.ability,
      copied: resolved.copied,
      engravings: !act.retrigger,
      double,
      reformed,
      formed,
      voids,
      retrigger: act.retrigger,
      source: act.source,
      lethal: true,
      millId,
      color,
      formation,
      alone,
      prodigies,
    }, hits);
    parts.push(direct.part);
    money.push(...direct.money);
    for (const id of direct.relics) triggered.add(id);
    addGain(growth, current.stone.id, direct.growth);
    addGain(innate, current.stone.id, direct.innate);
    addGain(infusion, current.stone.id, direct.infusion);
    if (act.retrigger) sparks.push({ stoneId: current.stone.id, position: current.position });
    if (resolved.ability === 'ember' && extinguished) {
      // The Last Candle: the Ember does not burn twice, but it still leaves the board.
      if (!removed.includes(current.stone.id)) removed.push(current.stone.id);
    } else if (resolved.ability === 'ember') {
      // An Ember burns three times in all: its own score and two more.
      for (let burn = 0; burn < EMBER_AGAIN; burn++) {
      const again = contribute(query, scorer, current.position, peers, {
        ability: resolved.ability,
        copied: resolved.copied,
        engravings: false,
        double,
        reformed,
        formed,
        voids,
        retrigger: true,
        source: 'direct',
        lethal: true,
        millId,
        color,
        formation,
        alone,
        prodigies,
      }, hits);
      again.part.notes.unshift('Ember again');
      parts.push(again.part);
      money.push(...again.money);
      for (const id of again.relics) triggered.add(id);
      addGain(growth, current.stone.id, again.growth);
      addGain(innate, current.stone.id, again.innate);
      sparks.push({ stoneId: current.stone.id, position: current.position });
      }
      if (!removed.includes(current.stone.id)) removed.push(current.stone.id);
    }
    // A Crown standing in two completed lines raises each of them whole.
    if (!act.retrigger && resolved.ability === 'crown' && !crowns.includes(current.stone.id)) {
      const standing = standingMills(query, current.position, formed);
      const beside = hasRelic(query.relics, 'kings-decree') && geo(query).neighbors[current.position].some(pos =>
        geo(query).millsAt[pos].some(id => id !== millId && formed.has(id)));
      if (standing >= 2 || beside) crowns.push(current.stone.id);
      if (standing < 2 && beside) triggered.add('kings-decree');
    }
    if (!act.retrigger && !extinguished && resolved.ability === 'eternal') {
      const extra = ordered
        .map((_, index) => index)
        .filter((index) => index !== act.index)
        .map((index) => ({ index, retrigger: true, source: 'eternal' as const }));
      for (let copy = 0; copy < copies; copy++) pending.splice(cursor + 1, 0, ...extra);
    }
    if (!act.retrigger && !extinguished && marksAt(query, current.position).includes('echo') && !echoSpent.has(current.position)) {
      echoSpent.add(current.position);
      pending.splice(cursor + 1, 0, { index: act.index, retrigger: true, source: 'echo' });
    }
  }

  return { parts, money, growth, innate, infusion, removed, relics: [...triggered], crowns };
}

/** A Mirror can borrow from plain neighbors too. Never mutate the collection or copy another Mirror. */
function mirrorScorer(
  query: ScoreQuery, mirror: Stone, previous: Stone | null, next: Stone | null, triggered: Set<RelicId>,
): Stone {
  const hall = hasRelic(query.relics, 'hall-of-mirrors');
  const glass = hasRelic(query.relics, 'looking-glass');
  if (!hall && !glass) return mirror;
  const rules = sup(query);
  const neighbors = [previous, next].filter((s): s is Stone =>
    !!s && intrinsicOf(s) !== 'mirror' && intrinsicOf(s) !== rules.pale);
  let scorer = mirror;
  if (glass && rules.base == null) {
    const best = Math.max(mirror.baseValue + 20, ...neighbors.map(s => s.baseValue));
    scorer = { ...scorer, baseValue: best };
    triggered.add('looking-glass');
  }
  if (hall && !rules.inscriptions) {
    const own = enhancementsOf(mirror);
    const cuts = [...new Set([...own, ...neighbors.flatMap(enhancementsOf)])];
    if (cuts.length > own.length) {
      scorer = { ...scorer, enhancements: cuts, type: cuts[0] };
      triggered.add('hall-of-mirrors');
    }
  }
  return scorer;
}

function addGain(map: Map<string, number>, id: string, amount: number): void {
  if (amount > 0) map.set(id, (map.get(id) ?? 0) + amount);
}

interface Contribution {
  ability: IntrinsicId | null;
  copied: boolean;
  engravings: boolean;
  double: boolean;
  reformed: boolean;
  formed: ReadonlySet<number>;
  voids: number;
  retrigger: boolean;
  source: Activation['source'];
  lethal: boolean;
  millId: number;
  color: MillColor;
  formation: DirectFormation;
  alone: boolean;
  prodigies: ReadonlySet<string>;
}

function contribute(
  query: ScoreQuery,
  stone: Stone,
  position: number,
  stones: readonly Stone[],
  context: Contribution,
  hits: EngravingHit[],
): { part: StonePart; money: MoneyGain[]; growth: number; innate: number; infusion: number; relics: RelicId[] } {
  const rules = sup(query);
  const base = baseOf(query, stone);
  let exact = BigInt(base);
  const notes: string[] = [rules.base != null && base !== stone.baseValue ? `Base ${base} (${OMEN_DEFS['alchemists-folly'].name})` : `Base ${base}`];
  const triggered: RelicId[] = [];
  if (!context.retrigger && intrinsicOf(stone) !== 'stone') {
    if (rules.innate) notes.push(`Nature inactive (${OMEN_DEFS['black-sun'].name})`);
    else if (rules.pale && intrinsicOf(stone) === rules.pale) notes.push(`Nature inactive (${OMEN_DEFS['pale-stone'].name})`);
  }
  const marks = marksAt(query, position);
  const movedHere = moved(query, stone);
  const placedHere = query.action === 'place' && query.placedStoneId === stone.id;
  const stay = query.tenure?.[position] ?? 0;
  if (context.copied && context.ability) notes.push(`Mirrors ${INTRINSIC_DEFS[context.ability].name}`);
  if (context.source === 'echo') notes.push('Echo');
  else if (context.retrigger && context.source !== 'direct') notes.push('Scores again');

  const add = (amount: number, note: string) => {
    if (amount === 0) return;
    exact += BigInt(amount);
    notes.push(note);
  };
  const scale = (factor: number, note: string) => {
    if (factor === 1) return;
    if (rules.eclipse) {
      notes.push(`${note.replace(/×\d+$/, '×1')} (${OMEN_DEFS.eclipse.name})`);
      return;
    }
    exact *= BigInt(factor);
    notes.push(note);
  };

  if (cut(query, stone, 'mercury') && movedHere) add(40, 'Moved +40');
  if (cut(query, stone, 'emerald')) {
    const vacant = (geo(query).neighbors[position] ?? []).filter((neighbor) => query.board[neighbor] == null).length;
    if (vacant > 0) add(12 * vacant, `Open sides +${12 * vacant}`);
  }
  if (cut(query, stone, 'sapphire') && !context.reformed) add(25, 'New line +25');
  if (intrinsicOf(stone) === 'stone' && hasRelic(query.relics, 'the-unremarkable') && base > 0) {
    // Its own base value again: an untouched Stone gains 10, a polished one more.
    add(base, `${RELIC_DEFS['the-unremarkable'].name} +${base}`);
    triggered.push('the-unremarkable');
  }
  if (enhancementsOf(stone).length === 0 && hasRelic(query.relics, 'the-unadorned')) {
    add(12, `${RELIC_DEFS['the-unadorned'].name} +12`);
    triggered.push('the-unadorned');
  }
  if (hasRelic(query.relics, 'sympathetic-cut')) {
    const shared = sharedCuts(stone, stones);
    if (shared > 0) {
      add(25 * shared, `Shared +${25 * shared}`);
      triggered.push('sympathetic-cut');
    }
  }
  if (cut(query, stone, 'quartz') && rules.formations !== 'forgotten') {
    const quartz = 15 * masteryLevel(query, context.formation);
    add(quartz, `Quartz +${quartz}`);
  }
  if (cut(query, stone, 'opal')) {
    const others = otherCuts(stone, stones);
    if (others > 0) add(20 * others, `Opal +${20 * others}`);
  }
  if (stay > 0 && hasRelic(query.relics, 'ancient-foundation')) {
    add(6 * stay, `Foundation +${6 * stay}`);
    triggered.push('ancient-foundation');
  }

  if (context.engravings) {
    if (marks.includes('empowered')) {
      add(30, 'Empowered +30');
      hits.push({ position, id: 'empowered' });
    }
    if (marks.includes('foundation') && placedHere) {
      add(50, 'Foundation +50');
      hits.push({ position, id: 'foundation' });
    }
    if (marks.includes('discovery')) {
      // Every different line scored this Measure, this one included.
      const lines = new Set([...query.scoredLines, context.millId]).size;
      add(15 * lines, `Discovery +${15 * lines}`);
      hits.push({ position, id: 'discovery' });
    }
    if (marks.includes('anchor') && stay > 0) {
      add(8 * stay, `Anchor +${8 * stay}`);
      hits.push({ position, id: 'anchor' });
    }
    if (marks.includes('convergence')) {
      const others = Math.max(0, standingMills(query, position, context.formed) - 1);
      if (others > 0) {
        add(40 * others, `Convergence +${40 * others}`);
        hits.push({ position, id: 'convergence' });
      }
    }
    if (marks.includes('reservoir')) {
      const prior = query.reservoir?.[position] ?? 0;
      if (prior > 0) {
        add(20 * prior, `Reservoir +${20 * prior}`);
        hits.push({ position, id: 'reservoir' });
      }
    }
    if (marks.includes('chromatic-seal') && isOrdinaryColor(context.color)) {
      const prior = query.seal?.[position] ?? null;
      if (prior && prior !== context.color) {
        add(60, 'Contrast +60');
        hits.push({ position, id: 'chromatic-seal' });
      }
    }
    if (marks.includes('keystone')) {
      const neighbors = (geo(query).neighbors[position] ?? []).filter((neighbor) => query.board[neighbor] != null).length;
      if (neighbors > 0) {
        add(20 * neighbors, `Gathering +${20 * neighbors}`);
        hits.push({ position, id: 'keystone' });
      }
    }
    if (marks.includes('gilded')) hits.push({ position, id: 'gilded' });
    if (marks.includes('infusion')) hits.push({ position, id: 'infusion' });
    if (marks.includes('prismatic') && !cut(query, stone, 'prism') && ownColor(query, position, stone) !== 'prismatic') {
      hits.push({ position, id: 'prismatic' });
    }
  }

  if (context.ability === 'void' && voidAlone(stone, context.voids)) scale(3, 'Void ×3');
  if (cut(query, stone, 'crown') && context.double) scale(3, 'Sovereign ×3');
  if (cut(query, stone, 'onyx') && context.alone) scale(3, 'Onyx ×3');
  if (cut(query, stone, 'obsidian') && context.reformed) scale(3, 'Obsidian ×3');
  if (enhancementsOf(stone).length === 1 && hasRelic(query.relics, 'the-single-cut')) {
    scale(3, `${RELIC_DEFS['the-single-cut'].name} ×3`);
    triggered.push('the-single-cut');
  }
  if (context.prodigies.has(stone.id) && hasRelic(query.relics, 'the-prodigy')) {
    scale(3, `${RELIC_DEFS['the-prodigy'].name} ×3`);
    triggered.push('the-prodigy');
  }
  if (ownColor(query, position, stone) === 'prismatic' && hasRelic(query.relics, 'the-colorless-crown')) {
    scale(3, `${RELIC_DEFS['the-colorless-crown'].name} ×3`);
    triggered.push('the-colorless-crown');
  }
  if (context.engravings && marks.includes('royal')) {
    scale(2, 'Royal ×2');
    hits.push({ position, id: 'royal' });
  }
  // The permanent base value: The Undone Years changes what a stone counts as, not what it is.
  if (context.engravings && marks.includes('lens') && stone.baseValue >= LENS.low) {
    const factor = stone.baseValue >= LENS.high ? 3 : 2;
    scale(factor, `Lens ×${factor}`);
    hits.push({ position, id: 'lens' });
  }

  const gained = pack(exact);
  const purse: MoneyGain[] = [];
  // Placed from the hand to complete the line, Gold pays more; any other score pays $1.
  const struck = placedHere && !context.retrigger;
  if (context.ability === 'gold') {
    const pay = struck ? 3 : 1;
    purse.push({ source: 'Gold', amount: pay, stoneId: stone.id, position });
    if (intrinsicOf(stone) === 'gold' && hasRelic(query.relics, 'gilded-lineage')) {
      purse.push({ source: RELIC_DEFS['gilded-lineage'].name, amount: pay, stoneId: stone.id, position, relic: 'gilded-lineage' });
      triggered.push('gilded-lineage');
    }
  }
  if (cut(query, stone, 'golden')) purse.push({ source: 'Gilded', amount: struck ? 2 : 1, stoneId: stone.id, position });
  let infusion = 0;
  if (context.engravings && marks.includes('gilded')) purse.push({ source: 'Coffer', amount: 2, stoneId: stone.id, position });
  if (context.engravings && marks.includes('infusion')) infusion = 5;

  return {
    part: {
      stoneId: stone.id,
      position,
      type: stone.type,
      color: stone.color,
      amount: gained.n,
      exact: gained.exact,
      notes,
    },
    money: purse,
    relics: triggered,
    growth: cut(query, stone, 'ruby') ? 3 : 0,
    // A Ruby grows most in a Restoration. Ada Marrow's Ruby triples an innate Ruby's growth; a Mirror copying one grows as it always does.
    innate: context.ability === 'ruby'
      ? (context.formation === 'restoration' ? 15 : 5) * (hasRelic(query.relics, 'redoubled') && intrinsicOf(stone) === 'ruby' ? 3 : 1)
      : 0,
    infusion,
  };
}

/** The Lens: ×2 from this base value, ×3 from the higher. */
const LENS = { low: 30, high: 60 } as const;

/** The Loaded Die rolls ×3 one time in this many. */
export const GAMBLER_ODDS = 3;

/**
 * Where four relics may double a mill instead of adding: dollars held for The Crestless Purse, stones in
 * the collection for The Beachcomber's Sack, stones of the mill's color for The Dye Vat, other completed mills
 * sharing a point for The Town Pump. The first three stop adding more past their thresholds.
 */
export const THRESHOLDS = { crownless: 15, hoarder: 18, monochrome: 9, junction: 2 } as const;

const THRESHOLD_RELICS: readonly RelicId[] = ['crownless-fortune', 'the-hoarder', 'monochrome', 'the-junction'];

/**
 * From its threshold, each of these relics doubles the mill instead of adding, when that scores more;
 * otherwise it keeps adding. The choice is made for all of them together, so reaching a threshold never
 * scores a mill less. Other multipliers act on every choice alike, so only the points before them decide.
 */
function settleThresholds(flats: FlatBonus[], multipliers: Multiplier[], stones: bigint): void {
  const open = THRESHOLD_RELICS.filter((relic) => (
    multipliers.some((mult) => mult.relic === relic) && flats.some((flat) => flat.relic === relic)
  ));
  if (!open.length) return;
  const base = stones + BigInt(flats.reduce((sum, flat) => sum + flat.amount, 0));
  const amount = (relic: RelicId) => BigInt(flats.find((flat) => flat.relic === relic)!.amount);
  // Each subset of the open relics doubles; the rest keep adding. The best wins, and on a tie, more doubling.
  let best = -1n;
  let chosen = 0;
  for (let mask = 0; mask < 1 << open.length; mask++) {
    let points = base;
    let factor = 1n;
    open.forEach((relic, index) => {
      if (mask & (1 << index)) {
        points -= amount(relic);
        factor *= 2n;
      }
    });
    const total = points * factor;
    if (total > best || (total === best && popcount(mask) > popcount(chosen))) {
      best = total;
      chosen = mask;
    }
  }
  open.forEach((relic, index) => {
    if (chosen & (1 << index)) flats.splice(flats.findIndex((flat) => flat.relic === relic), 1);
    else multipliers.splice(multipliers.findIndex((mult) => mult.relic === relic), 1);
  });
}

function popcount(mask: number): number {
  let count = 0;
  for (let rest = mask; rest; rest &= rest - 1) count += 1;
  return count;
}

/** The Town Pump's count: other completed mills that share a point with this one. */
function junctionLinks(millId: number, formed: readonly number[], geometry: BoardGeometry): number {
  return formed.filter((id) => id !== millId && millsSharePosition(millId, id, geometry)).length;
}

/**
 * Engravings that raise a whole line through their point: Momentum for a stone slid onto it to
 * complete the line, Palimpsest for a line formed again.
 */
function engravedMultipliers(query: ScoreQuery, line: readonly number[], reformed: boolean, hits: EngravingHit[]): Multiplier[] {
  const multipliers: Multiplier[] = [];
  for (const position of line) {
    if (dormantAt(query, position)) continue;
    const marks = marksAt(query, position);
    if (marks.length === 0) continue;
    const stone = query.board[position];
    if (marks.includes('momentum') && stone && moved(query, stone)) {
      multipliers.push({ label: 'Momentum ×2', factor: 2 });
      hits.push({ position, id: 'momentum' });
    }
    if (marks.includes('palimpsest') && reformed) {
      multipliers.push({ label: 'Palimpsest ×2', factor: 2 });
      hits.push({ position, id: 'palimpsest' });
    }
  }
  return multipliers;
}

function sharedCuts(stone: Stone, stones: readonly Stone[]): number {
  return enhancementsOf(stone).filter((id) => stones.some((other) => other.id !== stone.id && hasEnhancement(other, id))).length;
}

function otherCuts(stone: Stone, stones: readonly Stone[]): number {
  const ids = new Set<string>();
  for (const other of stones) {
    if (other.id === stone.id) continue;
    for (const id of enhancementsOf(other)) ids.add(id);
  }
  return ids.size;
}

function standingMills(query: ScoreQuery, position: number, formed: ReadonlySet<number>): number {
  return (geo(query).millsAt[position] ?? []).filter((id) => formed.has(id)).length;
}

function voidAlone(stone: Stone, voids: number): boolean {
  return intrinsicOf(stone) === 'void' ? voids === 1 : voids === 0;
}

/** Every stone the practitioner owns, or the stones on the board when a query does not say. */
function collectionOf(query: ScoreQuery): readonly Stone[] {
  return query.collection ?? query.board.filter((stone): stone is Stone => stone != null && !stone.spectral);
}

/** Clementine's Favorite's stone: the one stone with the highest base value. A tie for highest gives none. */
function prodigyIds(query: ScoreQuery): Set<string> {
  const stones = collectionOf(query);
  let max = -1;
  for (const stone of stones) max = Math.max(max, stone.baseValue);
  const ids = new Set<string>();
  if (max < 0) return ids;
  const top = stones.filter((stone) => stone.baseValue === max);
  if (top.length === 1) ids.add(top[0].id);
  return ids;
}

function flatBonuses(
  query: ScoreQuery,
  stones: Stone[],
  line: readonly number[],
  color: MillColor,
  occupied: number,
  formed: readonly number[],
  millId: number,
  collection: readonly Stone[],
): FlatBonus[] {
  const flats: FlatBonus[] = [];
  const geometry = geo(query);
  const hand = query.hand ?? [];
  const middle = line[1];
  for (const relic of query.relics) {
    let amount = 0;
    switch (relic) {
      case 'bookends':
        if (intrinsicOf(stones[0]) === intrinsicOf(stones[2]) && intrinsicOf(stones[0]) !== intrinsicOf(stones[1])) amount = 45;
        break;
      case 'crossroads': amount = 15 * line.filter(pos => geometry.neighbors[pos].length === 4).length; break;
      case 'outer-watch': if (line.every(pos => geometry.points[pos].ring === 0)) amount = 50; break;
      case 'spindle': {
        const rings = new Set(line.map(pos => geometry.points[pos].ring));
        if (!rings.has(-1) && rings.size === 3) amount = 80;
        break;
      }
      case 'hall-of-mirrors': if (stones.some(s => intrinsicOf(s) === 'mirror')) amount = 20; break;
      case 'night-shift': if ((query.actionsLeft ?? Infinity) <= 2) amount = 60; break;
      case 'steady-hand': if (query.action === 'place' && query.lastAction === 'place') amount = 45; break;
      case 'empty-sleeve': if (isOrdinaryColor(color) && !hand.some(stone => stone.color === color)) amount = 50; break;
      case 'three-pockets': if (['red', 'blue', 'green'].every(c => hand.some(stone => stone.color === c))) amount = 40; break;
      case 'scarlet-seal': if (color === 'red') amount = 20 * hand.filter(stone => stone.color === 'blue').length; break;
      case 'indigo-seal': if (color === 'blue') amount = 20 * hand.filter(stone => stone.color === 'green').length; break;
      case 'jade-seal': if (color === 'green') amount = 20 * hand.filter(stone => stone.color === 'red').length; break;
      case 'chalk': amount = 8 * line.filter(pos => !marksAt(query, pos).length).length; break;
      case 'mortar': amount = 10 * geometry.neighbors[middle].filter(pos => query.board[pos]).length; break;
      case 'low-tide': if (formed.length === 2) amount = 35; break;
      case 'penny-pincher': if ((query.money ?? Infinity) <= 3) amount = 55; break;
      case 'yardstick': amount = 10 * Math.min(...DIRECT_FORMATIONS.map(id => masteryLevel(query, id))); break;
      case 'counterweight': {
        const values = collection.map(stone => stone.baseValue);
        if (values.length) amount = 2 * (Math.max(...values) - Math.min(...values));
        break;
      }
      case 'sundial': if (!query.firstMillScored) amount = 12 * (query.engravings ?? []).filter(row => row.length).length; break;
      case 'needle': if (query.lastSlide != null && line.includes(query.lastSlide)) amount = 75; break;
    }
    if (amount > 0) flats.push({ label: RELIC_DEFS[relic].name, amount, relic });
  }
  if (query.relicGrowth) {
    for (const relic of Object.keys(query.relicGrowth) as RelicId[]) {
      const amount = query.relicGrowth[relic] ?? 0;
      if (amount > 0 && hasRelic(query.relics, relic)) flats.push({ label: RELIC_DEFS[relic].name, amount, relic });
    }
  }
  if (query.millUpgrade > 0) flats.push({ label: 'Mill cut', amount: query.millUpgrade });
  if (hasRelic(query.relics, 'master-mason')) flats.push({ label: RELIC_DEFS['master-mason'].name, amount: 30, relic: 'master-mason' });
  if (hasRelic(query.relics, 'sleight-of-hand')) {
    const amount = swapPartner(query) ? 60 : stones.some(s => intrinsicOf(s) === 'trickster') ? 30 : 0;
    if (amount) flats.push({ label: RELIC_DEFS['sleight-of-hand'].name, amount, relic: 'sleight-of-hand' });
  }
  if (hasRelic(query.relics, 'spirit-lantern') && stones.some(stone => stone.spectral)) {
    flats.push({ label: RELIC_DEFS['spirit-lantern'].name, amount: 80, relic: 'spirit-lantern' });
  }
  if (hasRelic(query.relics, 'traveler') && query.action === 'move') flats.push({ label: RELIC_DEFS['traveler'].name, amount: 30, relic: 'traveler' });
  if (hasRelic(query.relics, 'architects-seal') && query.scoredLines.length > 0) {
    flats.push({ label: RELIC_DEFS['architects-seal'].name, amount: 15 * query.scoredLines.length, relic: 'architects-seal' });
  }
  if (hasRelic(query.relics, 'the-hermit')) {
    const vacant = query.board.length - occupied;
    if (vacant > 0) flats.push({ label: RELIC_DEFS['the-hermit'].name, amount: vacant * 2, relic: 'the-hermit' });
  }
  if (hasRelic(query.relics, 'the-grand-design') && (query.seen?.length ?? 0) > 0) {
    flats.push({ label: RELIC_DEFS['the-grand-design'].name, amount: 40 * (query.seen?.length ?? 0), relic: 'the-grand-design' });
  }
  if (hasRelic(query.relics, 'the-collectors-eye')) {
    const cuts = new Set<string>();
    for (const stone of stones) for (const id of enhancementsOf(stone)) cuts.add(id);
    if (cuts.size > 0) flats.push({ label: RELIC_DEFS['the-collectors-eye'].name, amount: 25 * cuts.size, relic: 'the-collectors-eye' });
  }
  if (hasRelic(query.relics, 'the-junction')) {
    const links = junctionLinks(millId, formed, geometry);
    if (links > 0) flats.push({ label: RELIC_DEFS['the-junction'].name, amount: 50 * links, relic: 'the-junction' });
  }
  if (hasRelic(query.relics, 'the-chisel')) {
    const marks = line.reduce((sum, pos) => sum + marksAt(query, pos).length, 0);
    if (marks > 0) flats.push({ label: RELIC_DEFS['the-chisel'].name, amount: 40 * marks, relic: 'the-chisel' });
  }
  if (hasRelic(query.relics, 'the-collector')) {
    const kinds = new Set(collection.map((stone) => intrinsicOf(stone)));
    if (kinds.size > 0) flats.push({ label: RELIC_DEFS['the-collector'].name, amount: 10 * kinds.size, relic: 'the-collector' });
  }
  // These three add points up to their thresholds and stop growing there. From a threshold they double
  // the mill instead when that scores more (multiplierList, settleThresholds); The Town Pump's ×2 is
  // added in evaluateTransition.
  if (hasRelic(query.relics, 'crownless-fortune') && (query.money ?? 0) > 0) {
    flats.push({ label: RELIC_DEFS['crownless-fortune'].name, amount: 5 * Math.min(query.money ?? 0, THRESHOLDS.crownless), relic: 'crownless-fortune' });
  }
  if (hasRelic(query.relics, 'the-hoarder') && collection.length > 0) {
    flats.push({ label: RELIC_DEFS['the-hoarder'].name, amount: 3 * Math.min(collection.length, THRESHOLDS.hoarder), relic: 'the-hoarder' });
  }
  if (hasRelic(query.relics, 'monochrome') && isOrdinaryColor(color)) {
    const matched = collection.filter((stone) => stone.color === color).length;
    if (matched > 0) flats.push({ label: RELIC_DEFS['monochrome'].name, amount: 5 * Math.min(matched, THRESHOLDS.monochrome), relic: 'monochrome' });
  }
  if (hasRelic(query.relics, 'the-unplayed') && isOrdinaryColor(color)) {
    const wildIds = wildIdsOf(query);
    const waiting = (query.hand ?? []).filter((stone) => (
      stone.color === color && !isWildStone(stone, false, wildIds.includes(stone.id), !sup(query).inscriptions)
    )).length;
    if (waiting > 0) flats.push({ label: RELIC_DEFS['the-unplayed'].name, amount: 30 * waiting, relic: 'the-unplayed' });
  }
  if (hasRelic(query.relics, 'the-undertaker') && (query.discardCount ?? 0) > 0) {
    flats.push({ label: RELIC_DEFS['the-undertaker'].name, amount: DISCARD_VALUES.undertaker * (query.discardCount ?? 0), relic: 'the-undertaker' });
  }
  return flats;
}

function multiplierList(
  query: ScoreQuery,
  stones: Stone[],
  line: readonly number[],
  occupied: number,
  double: boolean,
  reformed: boolean,
  solitary: boolean,
  poised: number,
  formation: DirectFormation,
  wilds: readonly boolean[],
  collectionSize: number,
  color: string,
): Multiplier[] {
  const multipliers: Multiplier[] = [];
  if (collectionSize <= 9 && query.relics.includes('devils-contract')) {
    multipliers.push({ label: RELIC_DEFS['devils-contract'].name, factor: 3, relic: 'devils-contract' });
  }
  if (query.money === 0 && !query.firstMillScored && query.relics.includes('double-or-nothing')) {
    multipliers.push({ label: RELIC_DEFS['double-or-nothing'].name, factor: 2, relic: 'double-or-nothing' });
  }
  if (!query.shattered && hasRelic(query.relics, 'glass-house')) {
    multipliers.push({ label: RELIC_DEFS['glass-house'].name, factor: 3, relic: 'glass-house' });
  }
  if (query.finalAction && !query.bell && hasRelic(query.relics, 'the-ninth-bell')) multipliers.push({ label: RELIC_DEFS['the-ninth-bell'].name, factor: 4, relic: 'the-ninth-bell' });
  if (!query.firstMillScored && hasRelic(query.relics, 'opening-move')) multipliers.push({ label: RELIC_DEFS['opening-move'].name, factor: 3, relic: 'opening-move' });
  if (color === 'trinity' && hasRelic(query.relics, 'trinity')) multipliers.push({ label: RELIC_DEFS['trinity'].name, factor: 3, relic: 'trinity' });
  if (reformed && hasRelic(query.relics, 'ouroboros')) multipliers.push({ label: RELIC_DEFS['ouroboros'].name, factor: 2, relic: 'ouroboros' });
  if (double && hasRelic(query.relics, 'twin-crown')) multipliers.push({ label: RELIC_DEFS['twin-crown'].name, factor: 4, relic: 'twin-crown' });
  if (formation === 'exchange' && hasRelic(query.relics, 'the-changeling')) multipliers.push({ label: RELIC_DEFS['the-changeling'].name, factor: 3, relic: 'the-changeling' });
  if (formation === 'bridge' && hasRelic(query.relics, 'the-keystone')) multipliers.push({ label: RELIC_DEFS['the-keystone'].name, factor: 4, relic: 'the-keystone' });
  if (poised && hasRelic(query.relics, 'the-tripod')) multipliers.push({ label: RELIC_DEFS['the-tripod'].name, factor: poised, relic: 'the-tripod' });
  if (hasRelic(query.relics, 'brotherhood') && stones.some((stone) => enhancementsOf(stone).length > 0) && sharesInscription(stones)) {
    multipliers.push({ label: RELIC_DEFS['brotherhood'].name, factor: 3, relic: 'brotherhood' });
  }
  const kinds = new Set(stones.map((stone) => stoneSignature(stone)));
  if (kinds.size === 3 && hasRelic(query.relics, 'communion')) multipliers.push({ label: RELIC_DEFS['communion'].name, factor: 2, relic: 'communion' });
  if (occupied <= 5 && hasRelic(query.relics, 'empty-throne')) multipliers.push({ label: RELIC_DEFS['empty-throne'].name, factor: 3, relic: 'empty-throne' });
  if (solitary && hasRelic(query.relics, 'isolation')) multipliers.push({ label: RELIC_DEFS['isolation'].name, factor: 2, relic: 'isolation' });
  if (reformed && hasRelic(query.relics, 'the-second-draft')) {
    const previousCast = query.cast?.[lineCastIndex(query, line)] ?? '';
    const current = stones.map((stone) => stone.id).sort().join(',');
    if (previousCast && previousCast !== current) multipliers.push({ label: RELIC_DEFS['the-second-draft'].name, factor: 3, relic: 'the-second-draft' });
  }
  const innate = stones.map((stone) => intrinsicOf(stone));
  if (hasRelic(query.relics, 'the-menagerie') && new Set(innate).size === 3 && !innate.includes('stone')) {
    multipliers.push({ label: RELIC_DEFS['the-menagerie'].name, factor: 3, relic: 'the-menagerie' });
  }
  const wildCount = wilds.filter(Boolean).length;
  if (wildCount > 0 && hasRelic(query.relics, 'alchemists-eye')) multipliers.push({ label: RELIC_DEFS['alchemists-eye'].name, factor: 2, relic: 'alchemists-eye' });
  if (wildCount > 0 && hasRelic(query.relics, 'the-wild-court')) {
    const factor = wildCount >= 2 ? 4 : 2;
    multipliers.push({ label: RELIC_DEFS['the-wild-court'].name, factor, relic: 'the-wild-court' });
  }
  if (query.lastAction && query.lastAction !== query.action && hasRelic(query.relics, 'the-pendulum')) {
    multipliers.push({ label: RELIC_DEFS['the-pendulum'].name, factor: 3, relic: 'the-pendulum' });
  }
  if (collectionSize <= 10 && hasRelic(query.relics, 'small-fortune')) multipliers.push({ label: RELIC_DEFS['small-fortune'].name, factor: 2, relic: 'small-fortune' });
  if ((query.money ?? 0) >= THRESHOLDS.crownless && hasRelic(query.relics, 'crownless-fortune')) {
    multipliers.push({ label: RELIC_DEFS['crownless-fortune'].name, factor: 2, relic: 'crownless-fortune' });
  }
  if (collectionSize >= THRESHOLDS.hoarder && hasRelic(query.relics, 'the-hoarder')) {
    multipliers.push({ label: RELIC_DEFS['the-hoarder'].name, factor: 2, relic: 'the-hoarder' });
  }
  if (isOrdinaryColor(color) && hasRelic(query.relics, 'monochrome') && collectionOf(query).filter((stone) => stone.color === color).length >= THRESHOLDS.monochrome) {
    multipliers.push({ label: RELIC_DEFS['monochrome'].name, factor: 2, relic: 'monochrome' });
  }
  return multipliers;
}

function lineCastIndex(query: ScoreQuery, line: readonly number[]): number {
  const geometry = geo(query);
  return geometry.mills.findIndex((mill) => mill.length === line.length && mill.every((pos, index) => pos === line[index]));
}

function resolveResonance(
  query: ScoreQuery,
  mills: readonly MillBreakdown[],
  formed: readonly number[],
  previous: ReadonlySet<number>,
  geometry: BoardGeometry,
  double: boolean,
  relics: Set<RelicId>,
  money: MoneyGain[],
): ResonanceAward[] {
  if (sup(query).resonance) return [];
  const echo = hasRelic(query.relics, 'ouroboric-echo');
  const harmonic = hasRelic(query.relics, 'harmonic-crown');
  // The Painted Footbridge: retention rises with the ordinary colors among the board's completed mills.
  const colors = new Set(formed.map((id) => lineColor(query, id, geometry)).filter(isOrdinaryColor));
  const bridge = hasRelic(query.relics, 'chromatic-bridge') ? 30 * colors.size : 0;
  const recipients = new Map<number, ResonanceAward>();
  for (const source of mills) {
    // A Bridge always joins the standing structure, and an Exchange may: both crown as a Linked Mill did.
    const crown = harmonic && (double || linksStanding(source));
    const pulse = sourcePulse(source, echo, crown);
    if (pulse == null || pulse <= 0n) continue;
    const retention = globalRetention(query, source.formation) + bridge;
    const reached = propagate(query, source.millId, pulse, retention, formed, previous, geometry);
    if (reached.length > 0 && crown) relics.add('harmonic-crown');
    if (reached.length > 0 && bridge > 0) relics.add('chromatic-bridge');
    for (const award of reached) {
      const current = recipients.get(award.millId);
      const incoming = toBig(award.exact ?? award.points);
      const held = current ? toBig(current.exact ?? current.points) : -1n;
      if (!current || incoming > held || (incoming === held && award.sourceId < current.sourceId)) recipients.set(award.millId, award);
    }
  }
  const awards = [...recipients.values()].sort((a, b) => a.distance - b.distance || a.millId - b.millId);
  // Topaz pays $1 for each of its lines that receives resonance.
  for (const award of awards) {
    for (const position of geometry.mills[award.millId]) {
      const stone = query.board[position];
      if (!stone || dormantAt(query, position) || !cut(query, stone, 'topaz')) continue;
      money.push({ source: 'Topaz', amount: 1, stoneId: stone.id, position });
    }
  }
  return awards;
}

function sourcePulse(source: MillBreakdown, echo: boolean, crown: boolean): bigint | null {
  if (source.reformed && !echo) return null;
  let pulse = toBig(source.exact ?? source.total);
  if (crown && pulse > 0n) pulse *= 3n;
  return pulse > 0n ? pulse : null;
}

function globalRetention(query: ScoreQuery, formation: DirectFormation): number {
  // Each level of the formation's effective mastery keeps five more points of the pulse.
  const level = sup(query).formations === 'forgotten' ? 1 : masteryLevel(query, formation);
  let retention = standardRetention(level);
  if (hasRelic(query.relics, 'perpetuity')) retention = Math.max(retention, 125);
  if (hasRelic(query.relics, 'amplifier')) retention += 40;
  return retention;
}

function propagate(
  query: ScoreQuery,
  sourceId: number,
  pulse: bigint,
  retention: number,
  formed: readonly number[],
  previous: ReadonlySet<number>,
  geometry: BoardGeometry,
): ResonanceAward[] {
  const neighbors = millNeighbors(formed, geometry, query.challenge?.insulated ?? []);
  const distance = new Map<number, number>([[sourceId, 0]]);
  const queue = [sourceId];
  while (queue.length > 0) {
    const current = queue.shift()!;
    const next = (neighbors.get(current) ?? []).filter((id) => !distance.has(id));
    for (const id of next) {
      distance.set(id, (distance.get(current) ?? 0) + 1);
      queue.push(id);
    }
  }

  interface Arrival {
    points: bigint;
    from: number;
    retention: number;
    position: number;
    conductor: boolean;
    seal: boolean;
    amethyst: boolean;
  }
  const arrival = new Map<number, Arrival>();
  const nodes = [...distance.keys()]
    .filter((id) => id !== sourceId)
    .sort((a, b) => (distance.get(a) ?? 0) - (distance.get(b) ?? 0) || a - b);
  for (const node of nodes) {
    const depth = distance.get(node) ?? 0;
    let best: Arrival | null = null;
    const previousNodes = (neighbors.get(node) ?? []).filter((id) => distance.get(id) === depth - 1);
    for (const from of previousNodes) {
      const incoming = from === sourceId ? pulse : arrival.get(from)?.points;
      if (incoming == null || incoming <= 0n) continue;
      const hop = transmit(query, incoming, from, node, retention, geometry);
      if (hop.points <= 0n) continue;
      if (!best || hop.points > best.points || (hop.points === best.points && from < best.from)) best = { ...hop, from };
    }
    if (best) arrival.set(node, best);
  }

  const awards: ResonanceAward[] = [];
  const road = hasRelic(query.relics, 'the-long-road');
  for (const [millId, hop] of arrival) {
    if (!previous.has(millId) || hop.points <= 0n) continue;
    const path = [millId];
    let cursor = millId;
    while (cursor !== sourceId) {
      const step = arrival.get(cursor);
      if (!step) break;
      cursor = step.from;
      path.push(cursor);
    }
    path.reverse();
    const color = lineColor(query, millId, geometry) ?? 'red';
    const packed = pack(hop.points);
    const depth = distance.get(millId) ?? path.length - 1;
    awards.push({
      millId,
      sourceId,
      distance: depth,
      points: packed.n,
      exact: packed.exact,
      path,
      retention: hop.retention,
      position: hop.position,
      conductor: hop.conductor,
      seal: hop.seal,
      amethyst: hop.amethyst,
      road: road ? depth * 60 : 0,
      color,
    });
  }
  return awards;
}

/** Lines that pass resonance to each other: they share a point that is not insulated. */
function millNeighbors(formed: readonly number[], geometry: BoardGeometry, insulated: readonly number[] = []): Map<number, number[]> {
  const neighbors = new Map<number, number[]>();
  for (const id of formed) neighbors.set(id, []);
  for (let i = 0; i < formed.length; i++) {
    for (let j = i + 1; j < formed.length; j++) {
      const a = formed[i];
      const b = formed[j];
      if (!geometry.mills[a].some((pos) => !insulated.includes(pos) && geometry.mills[b].includes(pos))) continue;
      neighbors.get(a)?.push(b);
      neighbors.get(b)?.push(a);
    }
  }
  for (const list of neighbors.values()) list.sort((a, b) => a - b);
  return neighbors;
}

function transmit(
  query: ScoreQuery,
  incoming: bigint,
  from: number,
  to: number,
  retention: number,
  geometry: BoardGeometry,
): { points: bigint; retention: number; position: number; conductor: boolean; seal: boolean; amethyst: boolean } {
  const insulated = query.challenge?.insulated ?? [];
  const position = geometry.mills[from].find((pos) => !insulated.includes(pos) && geometry.mills[to].includes(pos)) ?? 0;
  const marks = marksAt(query, position);
  const conductor = !dormantAt(query, position) && marks.includes('conductor');
  const seal = !dormantAt(query, position) && marks.includes('amplifying-seal');
  const stone = query.board[position];
  const amethyst = !!stone && !dormantAt(query, position) && cut(query, stone, 'amethyst');
  let used = retention + (conductor ? 30 : 0) + (amethyst ? 30 : 0);
  // The Ebb halves retention after every bonus to it, The Endless Lullaby included. Flat additions stay.
  const waning = sup(query).waning;
  const retained = (incoming * BigInt(used)) / (waning ? 200n : 100n);
  return {
    points: retained + (seal ? 60n : 0n),
    retention: waning ? Math.floor(used / 2) : used,
    position,
    conductor,
    seal,
    amethyst,
  };
}

function aftershockValue(query: ScoreQuery, resonance: readonly ResonanceAward[]): bigint {
  if (!hasRelic(query.relics, 'aftershock') || resonance.length === 0) return 0n;
  const farthest = resonance.reduce((best, award) => {
    if (award.distance > best.distance) return award;
    if (award.distance === best.distance && award.millId < best.millId) return award;
    return best;
  });
  return toBig(farthest.exact ?? farthest.points) * 2n;
}

function returningNote(
  query: ScoreQuery,
  resonance: readonly ResonanceAward[],
  geometry: BoardGeometry,
  formed: ReadonlySet<number>,
  bonuses: FlatBonus[],
  relics: Set<RelicId>,
  money: MoneyGain[],
  rubyMap: Map<string, number>,
  innateMap: Map<string, number>,
  sparks: Spark[],
): StonePart | null {
  if (!hasRelic(query.relics, 'the-returning-note') || resonance.length === 0 || sup(query).retriggers) return null;
  const host = resonance[0];
  const seated = geometry.mills[host.millId]
    .map((position) => ({ position, stone: query.board[position] }))
    .filter((entry): entry is { position: number; stone: Stone } => entry.stone != null);
  seated.sort((a, b) => b.stone.baseValue - a.stone.baseValue || a.stone.id.localeCompare(b.stone.id));
  const chosen = seated[0];
  // A dormant stone gives nothing, even when an independent effect plays it again.
  if (!chosen || dormantAt(query, chosen.position)) return null;
  const line = geometry.mills[host.millId];
  const stones = peersOf(query, line);
  const order = readingOrder(line, geometry.points);
  const index = order.indexOf(chosen.position);
  // As in the mill itself, a Mirror cannot copy a dormant stone.
  const readable = (at: number) => (at >= 0 && at < order.length && !dormantAt(query, order[at]) ? query.board[order[at]] : null);
  const previous = readable(index - 1);
  const next = readable(index + 1);
  const resolved = abilityOf(query, chosen.stone, previous, next, hasRelic(query.relics, 'hall-of-mirrors'));
  const scorer = resolved.copied ? mirrorScorer(query, chosen.stone, previous, next, relics) : chosen.stone;
  const color = host.color;
  const played = contribute(query, scorer, chosen.position, stones, {
    ability: resolved.ability,
    copied: resolved.copied,
    engravings: false,
    double: false,
    reformed: false,
    formed,
    voids: stones.filter((stone) => intrinsicOf(stone) === 'void').length,
    retrigger: true,
    source: 'direct',
    lethal: false,
    millId: host.millId,
    color,
    formation: 'simple',
    alone: false,
    prodigies: prodigyIds(query),
  }, []);
  if (!played.part.notes.includes('Scores again')) played.part.notes.push('Scores again');
  const note = pack(5n * toBig(played.part.exact));
  bonuses.push({ label: RELIC_DEFS['the-returning-note'].name, amount: note.n, exact: note.exact, relic: 'the-returning-note' });
  relics.add('the-returning-note');
  for (const id of played.relics) relics.add(id);
  money.push(...played.money);
  addGain(rubyMap, chosen.stone.id, played.growth);
  addGain(innateMap, chosen.stone.id, played.innate);
  sparks.push({ stoneId: chosen.stone.id, position: chosen.position });
  if (resolved.ability === 'ember') {
    const again = contribute(query, scorer, chosen.position, stones, {
      ability: resolved.ability,
      copied: resolved.copied,
      engravings: false,
      double: false,
      reformed: false,
      formed,
      voids: stones.filter((stone) => intrinsicOf(stone) === 'void').length,
      retrigger: true,
      source: 'direct',
      lethal: false,
      millId: host.millId,
      color,
      formation: 'simple',
      alone: false,
      prodigies: prodigyIds(query),
    }, []);
    again.part.notes.unshift('Ember again');
    const both = pack(toBig(bonuses[bonuses.length - 1].exact) + 5n * toBig(again.part.exact));
    bonuses[bonuses.length - 1] = { ...bonuses[bonuses.length - 1], amount: both.n, exact: both.exact };
    for (const id of again.relics) relics.add(id);
    money.push(...again.money);
    addGain(rubyMap, chosen.stone.id, again.growth);
    addGain(innateMap, chosen.stone.id, again.innate);
    sparks.push({ stoneId: chosen.stone.id, position: chosen.position });
    return { ...played.part, amount: played.part.amount + again.part.amount, exact: pack(toBig(played.part.exact ?? played.part.amount) + toBig(again.part.exact ?? again.part.amount)).exact, notes: [...played.part.notes, ...again.part.notes] };
  }
  return played.part;
}

function spectrumPact(query: ScoreQuery, achievements: readonly BoardAchievement[], relics: Set<RelicId>): DirectFormation | null {
  if (!hasRelic(query.relics, 'threefold-pact') || !achievements.some((award) => award.id === 'spectrum')) return null;
  let best: DirectFormation = PACT_FORMATIONS[0];
  for (const id of PACT_FORMATIONS) {
    if (ownedLevel(query, id) < ownedLevel(query, best)) best = id;
  }
  relics.add('threefold-pact');
  return best;
}

function noteGrowth(
  query: ScoreQuery,
  line: readonly number[],
  formation: DirectFormation,
  amberUsed: Set<string>,
  jasperUsed: Set<string>,
  amberGains: RubyGain[],
  jasperGains: RubyGain[],
): void {
  for (const position of line) {
    const stone = query.board[position];
    if (!stone || dormantAt(query, position)) continue;
    if (cut(query, stone, 'amber') && !amberUsed.has(stone.id)) {
      amberUsed.add(stone.id);
      const stay = query.tenure?.[position] ?? 0;
      amberGains.push({ stoneId: stone.id, amount: stay * 2, label: 'Amber' });
    }
    if (cut(query, stone, 'jasper')) {
      const key = `${stone.id}:${formation}`;
      if (!jasperUsed.has(key)) {
        jasperUsed.add(key);
        jasperGains.push({ stoneId: stone.id, amount: 5, label: 'Jasper', key });
      }
    }
  }
}

function splitRemoval(query: ScoreQuery, removed: readonly string[]): { ashes: string[]; spared: string[]; returned: string[]; sanctuary: boolean[]; secondLife: number } {
  const sanctuary = (query.sanctuary ?? query.board.map(() => false)).slice();
  let secondLife = query.secondLife ?? 0;
  const ashes: string[] = [];
  const spared: string[] = [];
  const returned: string[] = [];
  for (const id of removed) {
    const position = query.board.findIndex((stone) => stone?.id === id);
    const stone = position >= 0 ? query.board[position] : null;
    if (position >= 0 && marksAt(query, position).includes('sanctuary')) {
      sanctuary[position] = true;
      spared.push(id);
      continue;
    }
    if (secondLife < 2 && hasRelic(query.relics, 'second-life') && stone && intrinsicOf(stone) === 'ember') {
      secondLife++;
      returned.push(id);
      continue;
    }
    ashes.push(id);
  }
  return { ashes, spared, returned, sanctuary, secondLife };
}

function buildAftermath(
  query: ScoreQuery,
  geometry: BoardGeometry,
  mills: readonly MillBreakdown[],
  achievements: readonly BoardAchievement[],
  echoSpent: Set<number>,
  sparks: readonly Spark[],
  amberGains: readonly RubyGain[],
  jasperGains: readonly RubyGain[],
  money: readonly MoneyGain[],
  minted: ReadonlySet<OrdinaryColor>,
  pact: DirectFormation | null,
  split: { sanctuary: boolean[]; secondLife: number },
): ScoreAftermath {
  const bell = (query.bell ?? false) || mills.some((mill) => mill.multipliers.some((multiplier) => multiplier.relic === 'the-ninth-bell'));
  const reservoir = (query.reservoir ?? query.board.map(() => 0)).slice();
  for (const mill of mills) {
    for (const position of geometry.mills[mill.millId]) reservoir[position] = (reservoir[position] ?? 0) + 1;
  }
  const seal = (query.seal ?? query.board.map(() => null)).slice();
  for (const mill of [...mills].sort((a, b) => a.millId - b.millId)) {
    if (!isOrdinaryColor(mill.color)) continue;
    for (const position of geometry.mills[mill.millId]) seal[position] = mill.color;
  }
  const cast = (query.cast ?? geometry.mills.map(() => '')).slice();
  for (const mill of mills) {
    const ids = geometry.mills[mill.millId].map((position) => query.board[position]?.id).filter((id): id is string => !!id);
    cast[mill.millId] = ids.sort().join(',');
  }
  const seen = [...(query.seen ?? [])];
  for (const mill of mills) if (!seen.includes(mill.formation)) seen.push(mill.formation);
  for (const award of achievements) if (!seen.includes(award.id)) seen.push(award.id);
  const rings = [...(query.rings ?? [])];
  for (const award of achievements) {
    if (award.id === 'perfect-ring' && award.ring != null && !rings.includes(award.ring)) rings.push(award.ring);
  }
  const echo = [...echoSpent].filter((position) => !query.echo?.[position]);
  const crucibleMap = new Map<string, number>();
  for (const spark of sparks) {
    if (!marksAt(query, spark.position).includes('crucible')) continue;
    crucibleMap.set(spark.stoneId, (crucibleMap.get(spark.stoneId) ?? 0) + 5);
  }
  return {
    echo,
    crucible: [...crucibleMap.entries()].map(([stoneId, amount]) => ({ stoneId, amount, label: 'Crucible' })),
    amber: [...amberGains],
    jasper: [...jasperGains],
    topaz: [...new Set([...(query.topaz ?? []), ...money.filter((gain) => gain.source === 'Topaz' && gain.stoneId).map((gain) => gain.stoneId as string)])],
    mint: [...minted],
    pact,
    rings,
    seen,
    cast,
    scoringAction: mills.length > 0 ? query.action : (query.lastAction ?? null),
    reservoir,
    seal,
    sanctuary: split.sanctuary,
    secondLife: split.secondLife,
    bell,
  };
}
