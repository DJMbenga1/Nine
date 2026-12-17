import { canOwn, copies, repeatCut, repeatMark } from './defs';
/*
 * The Workshop's stock: what the curio case holds, how a restock fills it again, and how the
 * practitioner's leanings quietly weigh what is drawn.
 *
 * The case has four ordinary bays, each drawn from fixed categories (`WORKSHOP_CONFIG.bays`):
 *
 *   1. a new stone;
 *   2. a relic;
 *   3. an inscription or a service (never the cull, which stands apart on every visit);
 *   4. a study, an engraving or, about a third of the time, a second relic (one case in four bays
 *      was too few relics to meet the later targets; see docs/balance-lab.md).
 *
 * A study is one of three kinds, rolled first when the bay holds one (`STUDY_WEIGHTS`): a Standard
 * Study (one level), an Advanced Study (three), or a breakthrough, offered only for a formation whose
 * mastery has reached its next breakthrough. With no formation ready, the breakthrough's share goes
 * to the two studies.
 *
 * A bay whose categories have nothing usable left takes a stand-in from its fallback list. Relics
 * an Omen earned, and The Appraiser's, are drawn once when the visit opens and kept apart (`shop.bonus`).
 *
 * Every draw follows the same order: the category; the eligible pool; the rarity, by the game's
 * existing rarity weights, where the ware has one; then whether this draw weighs the practitioner's
 * leanings at all (more often as the Attempt goes on, `influence`); then the pick within the pool,
 * by base weight times a bounded multiplier:
 *
 *   multiplier = min(cap, 1 + strength[kind] * (alpha * behaviour + beta * build))
 *
 * where behaviour and build are the ware's relevance (0 to 1) to the practitioner's record and to
 * the build in hand (`src/game/affinity.ts`). Rarity is never weighed, an unrelated ware keeps its
 * base weight, and nothing is ever guaranteed. On the first reroll a focused color has a minimum
 * multiplier even on an ordinary draw, as can an unfinished board formation.
 * After two missed visits a matching relic or engraving
 * gets a bounded lift within its pool. All draws use the Attempt's seeded stream.
 */
import { behaviour, buildSignals, colorShares, collection, relevance } from './affinity';
import { ENGRAVING_IDS, FORMATION_IDS, MIN_BAG, PRICES, RELIC_DEFS, RELIC_IDS, SERVICE_IDS, SPECIAL_TYPES, STUDY_PRICES, STUDY_WEIGHTS, BASE_VALUE, ENGRAVING_DEFS, hasEnhancement, inscriptionPrice, relicOfferWeights, relicPrice } from './defs';
import { boardOf } from './board';
import { breakthroughReady } from './mastery';
import { SHOP_PRISMATIC_PERCENT, SHOP_RARITY_WEIGHTS, TYPE_WEIGHTS } from './intrinsic';
import { nextInt, nextRng } from './rng';
import { ENGRAVING_TAGS, INSCRIPTION_TAGS, RELIC_TAGS, SERVICE_TAGS, STOCK_TAGS, STUDY_TAGS } from './tags';
import type {
  BoardAchievementId,
  Color,
  EngravingId,
  FormationId,
  GameState,
  IntrinsicId,
  OrdinaryColor,
  Rarity,
  RelicId,
  Rng,
  ServiceId,
  Shop,
  ShopBay,
  ShopRelicOffer,
  ShopVisit,
  ShopWareKind,
  Stone,
  StoneType,
  StudyKind,
  SynergyTag,
  TagWeights,
} from './types';

export const WORKSHOP_CONFIG = {
  /**
   * The case's ordinary bays, in order. A bay picks one of its kinds by weight, among those with
   * something usable; failing all of them, the first of its fallbacks that has.
   */
  bays: [
    { kinds: [{ kind: 'stock', weight: 1 }], fallback: ['stock'] },
    { kinds: [{ kind: 'relic', weight: 1 }], fallback: ['stone', 'engraving', 'service', 'mastery', 'stock'] },
    { kinds: [{ kind: 'stone', weight: 60 }, { kind: 'service', weight: 40 }], fallback: ['engraving', 'mastery', 'relic', 'stock'] },
    { kinds: [{ kind: 'mastery', weight: 40 }, { kind: 'engraving', weight: 27 }, { kind: 'relic', weight: 33 }], fallback: ['stone', 'service', 'relic', 'stock'] },
  ] as readonly { kinds: readonly { kind: ShopWareKind; weight: number }[]; fallback: readonly ShopWareKind[] }[],
  /** After the free restocks, each visit starts at base and rises by step, without a cap. */
  restock: { base: 1, step: 1 },
  /**
   * Chance that a draw weighs the practitioner's leanings: `from` up to Measure `fromMeasure`, rising
   * evenly to `to` at Measure `toMeasure`, and held there beyond, the endless Measures included.
   */
  influence: { from: 0.2, to: 0.6, fromMeasure: 2, toMeasure: 8 },
  /** How far the leanings may move each kind of ware. Relics stay the most surprising. */
  strength: { stock: 0.75, relic: 0.5, stone: 1, service: 1, engraving: 1, mastery: 1 } as Record<ShopWareKind, number>,
  /** Weight of the practitioner's record, and of the build in hand. */
  alpha: 1,
  beta: 2,
  /** No ware is ever weighed above this many times its base weight. */
  cap: 3.5,
  /** Minimum weight for a committed color's accessible wares on the first free reroll. */
  colorRestock: 2.25,
  /** First free reroll only, within the rolled relic rarity or study tier. */
  formationRestock: 2.25,
  /** A modest increase in relative weight, never a guaranteed slot or a change to rarity. */
  afterMisses: 2,
  missedWeight: 1.5,
  /** After a restock, a ware the case held a moment ago is drawn this much less often. */
  repeat: 0.25,
};

// Only a Favor skips a price step after the complimentary opening restock.
// A Fractured discount can also bring the cost to zero, but uses the $1 step.
export function restockQuote(shop: Shop | null | undefined, relics: readonly RelicId[] = [], board?: GameState['boardId'], degree = 0) {
  const visit = visitOf(shop);
  if (!visit.restocks) return { cost: 0 };
  const used = visit.favorUses ?? Number(!!visit.favorUsed);
  if (used < copies(relics, 'shopkeepers-favor')) return { cost: 0, favorUses: used + 1 };
  const index = visit.restocks - 1 - used;
  const { base, step } = WORKSHOP_CONFIG.restock;
  const discount = board === 'fractured' && index === 0 ? 1 : 0;
  return { cost: Math.max(0, base + step * index + Number(degree >= 4) - discount) };
}

export function restockCost(shop: Shop | null | undefined, relics: readonly RelicId[] = [], board?: GameState['boardId'], degree = 0): number {
  return restockQuote(shop, relics, board, degree).cost;
}

export function freshVisit(): ShopVisit {
  return { restocks: 0, studied: false, served: [] };
}

export function visitOf(shop: Shop | null | undefined): ShopVisit {
  return shop?.visit ?? freshVisit();
}

/** Chance that a draw after Measure `round` weighs the practitioner's leanings. */
export function influence(round: number): number {
  const { from, to, fromMeasure, toMeasure } = WORKSHOP_CONFIG.influence;
  if (round <= fromMeasure) return from;
  if (round >= toMeasure) return to;
  return from + ((to - from) * (round - fromMeasure)) / (toMeasure - fromMeasure);
}

/** The multiplier a ware's relevance earns, before it meets its base weight. */
export function affinityMultiplier(kind: ShopWareKind, behaviourMatch: number, buildMatch: number): number {
  const { alpha, beta, cap, strength } = WORKSHOP_CONFIG;
  return Math.min(cap, 1 + strength[kind] * (alpha * behaviourMatch + beta * buildMatch));
}

/* ───────────── what may be offered ───────────── */

interface Candidate {
  /** The ware's id within its kind: a relic id, an inscription type, an innate type… */
  id: string;
  weight: number;
  tags: TagWeights;
  rarity?: Rarity;
  /** A study's kind. */
  study?: StudyKind;
}

interface Readings {
  waiting: SynergyTag[];
  focus?: OrdinaryColor;
  formation?: BoardAchievementId;
  behaviour: TagWeights;
  build: TagWeights;
  /** Either reading says anything at all. */
  any: boolean;
}

// The first free reroll can reward a color the player has assembled and used.
// Keep rarity rolls, stone colors, mixed-color wares and subsequent rolls independent.
function colorFocus(state: GameState): OrdinaryColor | undefined {
  const stones = collection(state);
  const major = ORDINARY.filter(color => stones.filter(s => s.color === color).length * 2 >= stones.length);
  if (major.length === 1 && (state.memory.colorsScored?.[major[0]] ?? 0) >= 2) return major[0];
}

// Start tracking only what the player has built and used. Read the just-finished Measure
// before its evidence is merged with older play and purchases. A pivot drops the old streak.
export function workshopCommitments(state: GameState, played: TagWeights = {}): NonNullable<GameState['workshopMisses']> {
  const build = buildSignals(state);
  const tags: SynergyTag[] = [];
  const color = colorFocus(state);
  if (color) tags.push(color);
  // Require at least one specialized stone or equivalent investment and recent scoring evidence.
  for (const tag of ['move', 'wild', 'inscribed', 'discard'] as const) {
    if ((build[tag] ?? 0) >= 0.4 && (played[tag] ?? 0) >= 0.2) tags.push(tag);
  }
  for (const id of FORMATION_IDS) {
    if ((build[id] ?? 0) >= 0.4 && state.roundFormationCounts[id] > 0) tags.push(id);
  }
  return Object.fromEntries(tags.map(tag => [tag, state.workshopMisses?.[tag] ?? 0]));
}

// A wax pays its scoring color. Its secondary tag is the color held in reserve.
const waxColor: Partial<Record<RelicId, OrdinaryColor>> = {
  'scarlet-seal': 'red', 'indigo-seal': 'blue', 'jade-seal': 'green',
};

function matches(tag: SynergyTag, kind: ShopWareKind, id: string): boolean {
  if (kind === 'engraving') return (ENGRAVING_TAGS[id as EngravingId][tag] ?? 0) >= 0.8;
  if (kind !== 'relic') return false;
  const wax = waxColor[id as RelicId];
  return wax ? tag === wax : (RELIC_TAGS[id as RelicId][tag] ?? 0) >= 0.8;
}

// Count displayed offers, including bonus relics, even if skipped. Only the final visible
// case counts when the generator retries an identical restock.
export function recordOffers(state: GameState, shop: Shop): GameState['workshopMisses'] {
  if (!state.workshopMisses) return undefined;
  const remaining = { ...state.workshopMisses };
  for (const tag of Object.keys(remaining) as SynergyTag[]) {
    if (shop.relics.some(x => matches(tag, 'relic', x.id)) ||
        shop.bonus?.some(x => matches(tag, 'relic', x.id)) ||
        shop.engravings.some(x => matches(tag, 'engraving', x.id))) delete remaining[tag];
  }
  return remaining;
}

export function completedVisit(state: GameState): GameState['workshopMisses'] {
  if (!state.workshopMisses) return undefined;
  return Object.fromEntries(Object.entries(state.workshopMisses).map(([tag, n]) =>
    [tag, Math.min(WORKSHOP_CONFIG.afterMisses, n + 1)]));
}

function supportsFormation(tag: BoardAchievementId, kind: ShopWareKind, id: string): boolean {
  return (kind === 'mastery' && id === tag) || (kind === 'relic' && matches(tag, kind, id));
}

function formationFocus(state: GameState, opening: Shop): BoardAchievementId | undefined {
  const pending = state.memory.workshopHints?.filter(id => !state.roundFormationCounts[id]);
  if (pending?.length !== 1) return;
  const [tag] = pending;
  // A skipped or purchased offer counts, including the extra relics beside the case.
  const offered = (offer: ShopRelicOffer) => supportsFormation(tag, 'relic', offer.id);
  if (opening.relics.some(offered) || opening.bonus?.some(offered) || opening.mastery.some(m => m.id === tag)) return;
  return tag;
}

function readingsOf(state: GameState, previous: Shop | null): Readings {
  const record = behaviour(state.affinity);
  const build = buildSignals(state);
  const firstReroll = previous && visitOf(previous).restocks === 0;
  const focus = firstReroll ? colorFocus(state) : undefined;
  const formation = firstReroll ? formationFocus(state, previous) : undefined;
  const misses = state.workshopMisses ?? {};
  const waiting = (Object.keys(misses) as SynergyTag[])
    .filter(tag => (misses[tag] ?? 0) >= WORKSHOP_CONFIG.afterMisses);
  return { waiting, focus, formation, behaviour: record, build, any: Object.keys(record).length > 0 || Object.keys(build).length > 0 };
}

function serviceUsable(state: GameState, stones: readonly Stone[], id: ServiceId): boolean {
  if (id === 'carve') return true;
  if (id === 'cull') return stones.length > MIN_BAG;
  return stones.length > 0;
}

// The Workshop opens after the Measure pays out. The Letters pay every third
// Measure, so buying them after VI leaves no reward before victory.
const lastUsefulVisit: Partial<Record<RelicId, number>> = {
  smuggler: 5,
  'the-living-board': 7,
  appraiser: 7,
  miser: 7,
  survivor: 7,
  vault: 7,
  'merchants-coin': 7,
  'the-overflowing-chalice': 7,
};

export function inTimeForRelic(state: GameState, id: RelicId): boolean {
  if (id === 'philosophers-cabinet' && !state.relics.length) return false;
  const last = lastUsefulVisit[id];
  return state.endless || last === undefined || state.round <= last;
}

/** Workshop shelves and random gifts share the same balance and board restrictions. */
export function eligibleRelic(state: GameState, id: RelicId): boolean {
  return (id !== 'spindle' || state.boardId !== 'ascetic') && inTimeForRelic(state, id) && canOwn(state.relics, id);
}

// Protection needs a removal threat or active challenges. Keep the seed independent of the purse.
function engravingRefusal(state: GameState, id: EngravingId, stones: Stone[]): string | null {
  if (!engravable(state, id)) return id === 'wormhole' ? 'no two points to join' : 'every point carries it';
  if (id === 'sanctuary' && !state.challenge.enabled && !stones.some(s => s.intrinsic === 'ember' || s.intrinsic === 'eclipse' || hasEnhancement(s, 'unstable'))) return 'no stone can remove another or burn out';
  if (id === 'amplifying-seal' && !boardOf(state.boardId).millsAt.some((lines, pos) =>
    lines.length > 1 && (repeatMark(id) || !state.engravings[pos].includes(id)))) return 'no open junction';
  return null;
}

/** The pool for one kind, before rarity: everything that could legally be bought and used now. */
function pool(state: GameState, kind: ShopWareKind, visit: ShopVisit, taken: Set<string>, bonus: readonly RelicId[]): Candidate[] {
  const stones = collection(state);
  const free = (id: string) => !taken.has(`${kind}:${id}`);
  if (kind === 'stock') {
    return (Object.keys(STOCK_TAGS) as IntrinsicId[]).map((id) => ({ id, weight: 1, tags: STOCK_TAGS[id] }));
  }
  if (kind === 'relic') {
    return RELIC_IDS
      .filter((id) => eligibleRelic(state, id) && !bonus.includes(id) && free(id))
      .map((id) => ({ id, weight: 1, tags: RELIC_TAGS[id], rarity: RELIC_DEFS[id].rarity }));
  }
  if (kind === 'stone') {
    // Single-use inscriptions need a stone that does not already carry them.
    return SPECIAL_TYPES
      .filter((type) => free(type) && stones.some((stone) => repeatCut(type) || !hasEnhancement(stone, type)))
      .map((type) => ({ id: type, weight: 1, tags: INSCRIPTION_TAGS[type] }));
  }
  if (kind === 'service') {
    return SERVICE_IDS
      .filter((id) => id !== 'cull' && free(id) && !visit.served.includes(id) && serviceUsable(state, stones, id))
      .map((id) => ({ id, weight: 1, tags: SERVICE_TAGS[id] }));
  }
  if (kind === 'engraving') {
    // Single-use engravings need a point that does not already carry them.
    return ENGRAVING_IDS
      .filter((id) => free(id) && !engravingRefusal(state, id, stones))
      .map((id) => ({ id, weight: 1, tags: ENGRAVING_TAGS[id] }));
  }
  // One study a visit: once one is bought, the case offers none.
  if (visit.studied) return [];
  return FORMATION_IDS.filter((id) => free(id)).flatMap((id): Candidate[] => [
    { id, weight: 1, tags: STUDY_TAGS[id], study: 'study' },
    { id, weight: 1, tags: STUDY_TAGS[id], study: 'advanced' },
    // A breakthrough only for a formation ready for its next one: never one it could not buy.
    ...(breakthroughReady(state, id) ? [{ id, weight: 1 + Math.min(8, state.formationCounts[id] ?? 0) / 4, tags: STUDY_TAGS[id], study: 'breakthrough' as const }] : []),
  ]);
}

/** The study kind first, by its share, among the kinds the pool holds; then the formation. */
function rollStudy(rng: Rng, rows: readonly Candidate[], misses = 0): { rng: Rng; kind: StudyKind } {
  const present = new Set(rows.map((row) => row.study ?? 'study'));
  // The Study bay appears on 40% of normal shelves. Keep the ordinary/advanced ratio.
  const share = STUDY_WEIGHTS.breakthrough + 10 * Math.min(3, misses);
  const ordinary = STUDY_WEIGHTS.study + STUDY_WEIGHTS.advanced;
  const kinds = (Object.keys(STUDY_WEIGHTS) as StudyKind[])
    .filter((kind) => present.has(kind))
    .map((kind) => ({ kind, weight: kind === 'breakthrough' ? share * ordinary : STUDY_WEIGHTS[kind] * (100 - share) }));
  const drawn = pick(rng, kinds);
  return { rng: drawn.rng, kind: drawn.item.kind };
}

function pick<T extends { weight: number }>(rng: Rng, rows: readonly T[]): { rng: Rng; item: T } {
  const total = rows.reduce((sum, row) => sum + row.weight, 0);
  const drawn = nextRng(rng);
  let cursor = 0;
  const at = drawn.value * total;
  for (const row of rows) {
    cursor += row.weight;
    if (at < cursor) return { rng: drawn.rng, item: row };
  }
  return { rng: drawn.rng, item: rows[rows.length - 1] };
}

/** Rarity first, by the game's own weights, among the rarities the pool still holds. */
function rollRarity(
  rng: Rng,
  rows: readonly { rarity: Rarity; weight: number }[],
  present: ReadonlySet<Rarity> | null,
): { rng: Rng; rarity: Rarity } {
  const open = present ? rows.filter((row) => present.has(row.rarity)) : rows;
  const drawn = pick(rng, open);
  return { rng: drawn.rng, rarity: drawn.item.rarity };
}

function colorFloor(kind: ShopWareKind, row: Candidate, focus?: OrdinaryColor): number {
  if (!focus || !row.tags[focus]) return 1;
  if (kind !== 'engraving' && !(kind === 'relic' && (row.rarity === 'common' || row.rarity === 'uncommon'))) return 1;
  if (ORDINARY.some(color => color !== focus && row.tags[color])) return 1;
  return WORKSHOP_CONFIG.colorRestock;
}

function offerMultiplier(kind: ShopWareKind, row: Candidate, readings: Readings, adaptive: boolean): number {
  const affinity = adaptive ? affinityMultiplier(kind, relevance(row.tags, readings.behaviour), relevance(row.tags, readings.build)) : 1;
  const formation = readings.formation && supportsFormation(readings.formation, kind, row.id)
    ? WORKSHOP_CONFIG.formationRestock : 1;
  const base = Math.max(affinity, colorFloor(kind, row, readings.focus), formation);
  if (!readings.waiting.some(tag => matches(tag, kind, row.id))) return base;
  return Math.min(WORKSHOP_CONFIG.cap, base * WORKSHOP_CONFIG.missedWeight);
}

/** Weigh a pool: the repeat rule always, the practitioner's leanings when this draw uses them. */
function weigh(kind: ShopWareKind, rows: Candidate[], readings: Readings, adaptive: boolean, recent: ReadonlySet<string>): Candidate[] {
  return rows.map((row) => {
    let weight = row.weight;
    if (recent.has(`${kind}:${row.id}`)) weight *= WORKSHOP_CONFIG.repeat;
    weight *= offerMultiplier(kind, row, readings, adaptive);
    return { ...row, weight };
  });
}

interface Drawn {
  rng: Rng;
  id: string;
  how: 'ordinary' | 'adaptive';
  /** For a study: its kind. */
  study?: StudyKind;
  /** For a stone: everything about it. */
  stone?: { stone: Stone; price: number };
}

const ORDINARY: readonly OrdinaryColor[] = ['red', 'blue', 'green'];

/** A stone's colour: prismatic now and then, as before; otherwise weighed like any ware. */
function drawColor(
  rng: Rng,
  state: GameState,
  readings: Readings,
  adaptive: boolean,
  avoid: Color | null,
): { rng: Rng; color: Color } {
  const band = nextInt(rng, 100);
  if (band.value < SHOP_PRISMATIC_PERCENT) return { rng: band.rng, color: 'prismatic' };
  const shares = colorShares(collection(state));
  const least = ORDINARY.reduce((low, color) => (shares[color] < shares[low] ? color : low), ORDINARY[0]);
  const rows = ORDINARY.map((color) => {
    // A colour answers to its own concentration, and the scarcest one to a build of many colours.
    const tags: TagWeights = { [color]: 0.6, ...(color === least ? { polychrome: 0.6 } : {}) };
    let weight = 1;
    if (color === avoid) weight *= WORKSHOP_CONFIG.repeat;
    if (adaptive) weight *= affinityMultiplier('stock', relevance(tags, readings.behaviour), relevance(tags, readings.build));
    return { color, weight };
  });
  const drawn = pick(band.rng, rows);
  return { rng: drawn.rng, color: drawn.item.color };
}

function drawWare(
  rng: Rng,
  state: GameState,
  kind: ShopWareKind,
  rows: Candidate[],
  readings: Readings,
  round: number,
  recent: ReadonlySet<string>,
  previousStock: Stone | null,
  stoneId: string,
): Drawn {
  let cursor = rng;
  let candidates = rows;
  let rarity: Rarity | null = null;
  if (kind === 'relic') {
    const rolled = rollRarity(cursor, relicOfferWeights(round), new Set(rows.map((row) => row.rarity!)));
    cursor = rolled.rng;
    rarity = rolled.rarity;
    candidates = rows.filter((row) => row.rarity === rarity);
  } else if (kind === 'stock') {
    const rolled = rollRarity(cursor, SHOP_RARITY_WEIGHTS, null);
    cursor = rolled.rng;
    const tier = rolled.rarity;
    rarity = tier;
    candidates = TYPE_WEIGHTS[tier].map((row) => ({ id: row.id, weight: row.weight, tags: STOCK_TAGS[row.id], rarity: tier }));
  } else if (kind === 'mastery') {
    const rolled = rollStudy(cursor, rows, state.breakthroughMisses);
    cursor = rolled.rng;
    candidates = rows.filter((row) => (row.study ?? 'study') === rolled.kind);
  }
  // Whether this draw weighs the leanings is always rolled, so the stream is the same either way.
  const mode = nextRng(cursor);
  cursor = mode.rng;
  const adaptive = readings.any && mode.value < influence(round);
  const how = adaptive ? 'adaptive' : 'ordinary';
  // Stones do not take the repeat rule on their type, which would bend its rarity: their colour does.
  const weighed = weigh(kind, candidates, readings, adaptive, kind === 'stock' ? new Set() : recent);
  const chosen = pick(cursor, weighed);
  cursor = chosen.rng;
  if (kind !== 'stock') return { rng: cursor, id: chosen.item.id, how, ...(chosen.item.study ? { study: chosen.item.study } : {}) };

  const innate = chosen.item.id as IntrinsicId;
  const avoid = previousStock && previousStock.intrinsic === innate ? previousStock.color : null;
  const colored = drawColor(cursor, state, readings, adaptive, avoid);
  const tier = SHOP_RARITY_WEIGHTS.find((row) => row.rarity === rarity)!;
  return {
    rng: colored.rng,
    id: innate,
    how,
    stone: {
      price: tier.price,
      stone: { id: stoneId, color: colored.color, intrinsic: innate, rarity: tier.rarity, type: 'ordinary', baseValue: BASE_VALUE },
    },
  };
}

/* ───────────── the case ───────────── */

function emptyLists(): Pick<Shop, 'stones' | 'stock' | 'relics' | 'engravings' | 'mastery'> & { services: Shop['services'] } {
  return { stones: [], stock: [], relics: [], engravings: [], mastery: [], services: [] };
}

/** The wares a shop's bays hold, as `kind:id`, for the repeat rule and for reports. */
export function bayKeys(shop: Shop): string[] {
  return baysOf(shop).map((bay) => `${bay.kind}:${wareId(shop, bay.kind, bay.offer) ?? ''}`);
}

export function wareId(shop: Shop, kind: ShopWareKind, offer: number): string | null {
  if (kind === 'stock') return shop.stock[offer]?.stone.intrinsic ?? null;
  if (kind === 'relic') return shop.relics[offer]?.id ?? null;
  if (kind === 'stone') return shop.stones[offer]?.type ?? null;
  if (kind === 'service') return shop.services[offer]?.id ?? null;
  if (kind === 'engraving') return shop.engravings[offer]?.id ?? null;
  return shop.mastery[offer]?.id ?? null;
}

/**
 * A shop's bays. A shop made before the case had bays lays its wares out in the old order, so an
 * older state still opens.
 */
export function baysOf(shop: Shop): ShopBay[] {
  if (shop.bays) return shop.bays;
  const bays: ShopBay[] = [];
  const add = (kind: ShopWareKind, count: number, from = 0) => {
    for (let offer = from; offer < count; offer++) bays.push({ kind, offer, how: 'ordinary' });
  };
  add('stock', shop.stock.length);
  add('relic', shop.relics.length);
  add('stone', shop.stones.length);
  add('service', shop.services.length, shop.services[0]?.id === 'cull' ? 1 : 0);
  add('mastery', shop.mastery.length);
  add('engraving', shop.engravings.length);
  return bays;
}

/** What a case shows, to tell one roll from the next: each bay's ware, and a new stone's colour. */
function caseFace(shop: Shop): string {
  return baysOf(shop)
    .map((bay) => `${bay.kind}:${wareId(shop, bay.kind, bay.offer) ?? ''}${bay.kind === 'stock' ? `/${shop.stock[bay.offer]?.stone.color ?? ''}` : ''}`)
    .join(' ');
}

/** A restock draws again, a few times at most, rather than lay out the very case it replaces. */
const REDRAWS = 4;

/**
 * Fill the case's four bays. `previous` is the shop being restocked, or null for a fresh visit;
 * its visit, its cull and the Omen's relics carry over untouched.
 */
export function rollBays(state: GameState, rng: Rng, previous: Shop | null): { rng: Rng; shop: Shop } {
  let rolled = fillBays(state, rng, previous);
  if (!previous) return rolled;
  const before = caseFace(previous);
  for (let tries = 1; tries < REDRAWS && caseFace(rolled.shop) === before; tries++) {
    rolled = fillBays(state, rolled.rng, previous);
  }
  return rolled;
}

function fillBays(state: GameState, rng: Rng, previous: Shop | null): { rng: Rng; shop: Shop } {
  const visit = previous ? { ...visitOf(previous), served: [...visitOf(previous).served] } : freshVisit();
  const bonus = (previous?.bonus ?? []).map((offer) => ({ ...offer }));
  const cull = previous?.services[0]?.id === 'cull'
    ? { ...previous.services[0] }
    : { id: 'cull' as const, sold: visit.served.includes('cull') };
  const readings = readingsOf(state, previous);
  const recent = new Set(previous ? bayKeys(previous) : []);
  const previousStock = previous ? baysOf(previous).find((bay) => bay.kind === 'stock') : undefined;
  const lastStone = previousStock ? previous!.stock[previousStock.offer]?.stone ?? null : null;
  const lists = emptyLists();
  lists.services.push(cull);
  const bays: ShopBay[] = [];
  const taken = new Set<string>();
  const bonusIds = bonus.map((offer) => offer.id);
  let cursor = rng;

  for (const [index, bay] of WORKSHOP_CONFIG.bays.entries()) {
    const usable = bay.kinds.filter((entry) => pool(state, entry.kind, visit, taken, bonusIds).length > 0);
    let kind: ShopWareKind;
    let standIn = false;
    if (usable.length === 1) kind = usable[0].kind;
    else if (usable.length > 1) {
      const chosen = pick(cursor, usable);
      cursor = chosen.rng;
      kind = chosen.item.kind;
    } else {
      const spare = bay.fallback.find((entry) => pool(state, entry, visit, taken, bonusIds).length > 0);
      if (!spare) continue;
      kind = spare;
      standIn = true;
    }
    const rows = pool(state, kind, visit, taken, bonusIds);
    const drawn = drawWare(cursor, state, kind, rows, readings, state.round, recent, lastStone, `offer-${index}`);
    cursor = drawn.rng;
    // A hit in an earlier bay already satisfies that strategy on this display.
    readings.waiting = readings.waiting.filter(tag => !matches(tag, kind, drawn.id));
    if (readings.formation && supportsFormation(readings.formation, kind, drawn.id)) readings.formation = undefined;
    taken.add(`${kind}:${drawn.id}`);
    let offer: number;
    if (kind === 'stock') offer = lists.stock.push({ stone: drawn.stone!.stone, price: drawn.stone!.price, sold: false }) - 1;
    else if (kind === 'relic') offer = lists.relics.push({ id: drawn.id as RelicId, sold: false }) - 1;
    else if (kind === 'stone') offer = lists.stones.push({ type: drawn.id as StoneType, sold: false }) - 1;
    else if (kind === 'service') offer = lists.services.push({ id: drawn.id as ServiceId, sold: false }) - 1;
    else if (kind === 'engraving') offer = lists.engravings.push({ id: drawn.id as EngravingId, sold: false }) - 1;
    else offer = lists.mastery.push({ id: drawn.id as FormationId, sold: false, type: drawn.study ?? 'study' }) - 1;
    bays.push({ kind, offer, how: drawn.how, ...(standIn ? { standIn: true } : {}) });
  }
  if (!previous && FORMATION_IDS.some(id => breakthroughReady(state, id))) visit.missedBreakthrough = true;
  if (lists.mastery.some(offer => offer.type === 'breakthrough')) delete visit.missedBreakthrough;
  return { rng: cursor, shop: { ...lists, bays, bonus, visit } };
}

/**
 * Relics an Omen earned (and The Appraiser's), drawn once when the visit opens, plainly and by the
 * game's own rarity weights for this Measure, excluding unique relics already held and everything in the case.
 */
export function rollBonus(state: GameState, rng: Rng, count: number, shop: Shop): { rng: Rng; bonus: ShopRelicOffer[] } {
  let cursor = rng;
  const bonus: ShopRelicOffer[] = [];
  let eligible = RELIC_IDS.filter((id) => eligibleRelic(state, id) && !shop.relics.some((offer) => offer.id === id));
  for (let slot = 0; slot < count && eligible.length > 0; slot++) {
    const rolled = rollRarity(cursor, relicOfferWeights(state.round), new Set(eligible.map((id) => RELIC_DEFS[id].rarity)));
    const within = eligible.filter((id) => RELIC_DEFS[id].rarity === rolled.rarity);
    const chosen = nextInt(rolled.rng, within.length);
    cursor = chosen.rng;
    const id = within[chosen.value];
    bonus.push({ id, sold: false });
    eligible = eligible.filter((entry) => entry !== id);
  }
  return { rng: cursor, bonus };
}

/**
 * A new visit's case: the four bays, then whatever an Omen earned, then The Appraiser's relic. Every
 * slot is drawn alike, so marking the Appraiser's (the last) changes no draw.
 */
export function openInventory(state: GameState): { rng: Rng; shop: Shop } {
  const rolled = rollBays(state, state.rng, null);
  const earned = Math.max(0, state.challenge.extraRelics);
  const extra = rollBonus(state, rolled.rng, earned + copies(state.relics, 'appraiser'), rolled.shop);
  const bonus = extra.bonus.map((offer, slot) => (slot < earned ? offer : { ...offer, appraiser: true as const }));
  return { rng: extra.rng, shop: { ...rolled.shop, bonus } };
}

/* ───────────── the developer's report ───────────── */

export interface WareReport {
  id: string;
  rarity?: Rarity;
  base: number;
  behaviour: number;
  build: number;
  multiplier: number;
}

export interface InventoryReport {
  measure: number;
  influence: number;
  behaviour: TagWeights;
  build: TagWeights;
  /** The last roll's bays, with how each was drawn. */
  bays: { kind: ShopWareKind; id: string | null; how: string; standIn: boolean; sold: boolean }[];
  bonus: { id: RelicId; sold: boolean }[];
  visit: ShopVisit;
  nextRestock: number;
  /** Every kind's pool as a restock would see it now, with each ware's weighing. */
  pools: Record<ShopWareKind, WareReport[]>;
  /** Wares left out of a pool, and why. */
  rejected: string[];
}

/**
 * What the Workshop would weigh right now, and how the case was drawn. Pure: it reads the state,
 * draws nothing and changes nothing. For the debug panel only.
 */
export function inventoryReport(state: GameState): InventoryReport {
  const shop = state.shop;
  const visit = visitOf(shop);
  const readings = readingsOf(state, shop);
  const bonusIds = (shop?.bonus ?? []).map((offer) => offer.id);
  const pools = {} as Record<ShopWareKind, WareReport[]>;
  const kinds: ShopWareKind[] = ['stock', 'relic', 'stone', 'service', 'engraving', 'mastery'];
  for (const kind of kinds) {
    const rows = kind === 'stock'
      ? (Object.keys(TYPE_WEIGHTS) as Rarity[]).flatMap((rarity) => TYPE_WEIGHTS[rarity].map((row) => ({ id: row.id, weight: row.weight, tags: STOCK_TAGS[row.id], rarity })))
      : pool(state, kind, visit, new Set(), bonusIds);
    pools[kind] = rows.map((row) => {
      const b = relevance(row.tags, readings.behaviour);
      const s = relevance(row.tags, readings.build);
      const study = 'study' in row ? row.study : undefined;
      const id = study ? `${study} ${row.id}` : row.id;
      return { id, rarity: row.rarity, base: row.weight, behaviour: b, build: s, multiplier: Math.round(offerMultiplier(kind, row, readings, true) * 100) / 100 };
    });
  }
  const stones = collection(state);
  const rejected: string[] = [];
  for (const type of SPECIAL_TYPES) if (!repeatCut(type) && !stones.some((stone) => !hasEnhancement(stone, type))) rejected.push(`inscription ${type}: every stone carries it`);
  for (const id of ENGRAVING_IDS) {
    const reason = engravingRefusal(state, id, stones);
    if (reason) rejected.push(`engraving ${id}: ${reason}`);
  }
  for (const id of visit.served) rejected.push(`service ${id}: done this visit`);
  if (visit.studied) rejected.push('studies: one a visit, already bought');
  for (const id of FORMATION_IDS) if (!breakthroughReady(state, id)) rejected.push(`breakthrough ${id}: not ready, or all three held`);
  for (const id of state.relics) if (!canOwn(state.relics, id)) rejected.push(`relic ${id}: owned`);
  for (const id of RELIC_IDS) {
    if (!state.relics.includes(id) && !inTimeForRelic(state, id)) rejected.push(`relic ${id}: too late to help before victory`);
  }
  if (stones.length <= MIN_BAG) rejected.push(`cull: the bag is at ${MIN_BAG}`);
  return {
    measure: state.round,
    influence: Math.round(influence(state.round) * 100) / 100,
    behaviour: readings.behaviour,
    build: readings.build,
    bays: (shop ? baysOf(shop) : []).map((bay) => ({
      kind: bay.kind,
      id: shop ? wareId(shop, bay.kind, bay.offer) : null,
      how: bay.how,
      standIn: !!bay.standIn,
      sold: !!shop && isSold(shop, bay.kind, bay.offer),
    })),
    bonus: (shop?.bonus ?? []).map((offer) => ({ ...offer })),
    visit,
    nextRestock: restockCost(shop, state.relics, state.boardId, state.degree),
    pools,
    rejected,
  };
}

export function isSold(shop: Shop, kind: ShopWareKind, offer: number): boolean {
  if (kind === 'stock') return !!shop.stock[offer]?.sold;
  if (kind === 'relic') return !!shop.relics[offer]?.sold;
  if (kind === 'stone') return !!shop.stones[offer]?.sold;
  if (kind === 'service') return !!shop.services[offer]?.sold;
  if (kind === 'engraving') return !!shop.engravings[offer]?.sold;
  return !!shop.mastery[offer]?.sold;
}

/** The tags of a ware as it stands in the shop, for the practitioner's record when it is bought. */
export function wareTags(shop: Shop, kind: ShopWareKind | 'bonus', offer: number): TagWeights {
  if (kind === 'bonus') {
    const id = shop.bonus?.[offer]?.id;
    return id ? RELIC_TAGS[id] : {};
  }
  const id = wareId(shop, kind, offer);
  if (!id) return {};
  if (kind === 'stock') return STOCK_TAGS[id as IntrinsicId];
  if (kind === 'relic') return RELIC_TAGS[id as RelicId];
  if (kind === 'stone') return INSCRIPTION_TAGS[id as StoneType];
  if (kind === 'service') return SERVICE_TAGS[id as ServiceId];
  if (kind === 'engraving') return ENGRAVING_TAGS[id as EngravingId];
  return STUDY_TAGS[id as FormationId];
}

/**
 * Whether some point can take this engraving. A Wormhole also
 * needs a second point with no engraving at all, for its other end.
 */
function engravable(state: Pick<GameState, 'engravings'>, id: EngravingId): boolean {
  if (id !== 'wormhole') return state.engravings.some((marks) => repeatMark(id) || !marks.includes(id));
  return state.engravings.some((marks, pos) => !marks.includes(id) && state.engravings.some((other, at) => at !== pos && other.length === 0));
}

/** Every price a ware in the case can carry. A breakthrough's needs the state; without it, a study's. */
export function warePrice(shop: Shop, kind: ShopWareKind | 'bonus', offer: number, state?: Pick<GameState, 'progress' | 'mastery'>): number | null {
  if (kind === 'bonus') { const id = shop.bonus?.[offer]?.id; return id ? relicPrice(id) : null; }
  if (kind === 'stock') return shop.stock[offer]?.price ?? null;
  if (kind === 'relic') { const id = shop.relics[offer]?.id; return id ? relicPrice(id) : null; }
  if (kind === 'stone') { const type = shop.stones[offer]?.type; return type ? inscriptionPrice(type) : null; }
  if (kind === 'service') { const id = shop.services[offer]?.id; return id ? PRICES[id] : null; }
  if (kind === 'engraving') { const id = shop.engravings[offer]?.id; return id ? ENGRAVING_DEFS[id].price : null; }
  const study = shop.mastery[offer];
  return study ? (state ? studyPrice(state, study) : STUDY_PRICES[study.type === 'advanced' ? 'advanced' : 'study']) : null;
}

/**
 * What a study-bay offer costs now: its kind's price, or for a breakthrough the next tier's. Null for a
 * breakthrough the formation is not ready for.
 */
export function studyPrice(state: Pick<GameState, 'progress' | 'mastery'>, offer: { id: FormationId; type?: StudyKind }): number | null {
  const kind = offer.type ?? 'study';
  if (kind !== 'breakthrough') return STUDY_PRICES[kind];
  return breakthroughReady(state, offer.id)?.price ?? null;
}
