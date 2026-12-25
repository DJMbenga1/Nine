import { pairedEngraving, canOwn, copies, enhancementsOf, repeatCut, repeatMark } from './defs';
/*
 * Every display uses the same seeded draws. The Measure sets rarity. Owned stacks reduce
 * the relative weight of repeat offers within the chosen category and tier.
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
 */
import { collection } from './affinity';
import { ENGRAVING_IDS, FORMATION_IDS, MIN_BAG, PRICES, RELIC_DEFS, RELIC_IDS, SERVICE_IDS, SPECIAL_TYPES, STUDY_PRICES, STUDY_WEIGHTS, ENGRAVING_DEFS, hasEnhancement, inscriptionPrice, relicOfferWeights, relicPrice } from './defs';
import { boardOf, canHostEngraving } from './board';
import { breakthroughReady } from './mastery';
import { openNatures, rollStockStone, stockOfferWeights, TYPE_WEIGHTS } from './intrinsic';
import { nextInt, nextRng } from './rng';
import { inPool } from './unlocks';
import { ENGRAVING_TAGS, INSCRIPTION_TAGS, RELIC_TAGS, SERVICE_TAGS, STOCK_TAGS, STUDY_TAGS } from './tags';
import type {
  EngravingId,
  FormationId,
  GameState,
  IntrinsicId,
  Rarity,
  RelicId,
  ReservedWare,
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
  restock: { base: 2, step: 2 },
};

// Only a Favor skips a price step after the complimentary opening restock.
// The Fractured saves $1 on the first paid step only.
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

/** Each Butcher splits the original value independently, with the remainder in bag order. */
export function butcherShares(base: number, remaining: number, relics: readonly RelicId[]): number[] {
  const count = copies(relics, 'butcher');
  if (!count || remaining <= 0) return [];
  const share = Math.floor(base / remaining);
  const remainder = base % remaining;
  return Array.from({ length: remaining }, (_, i) => (share + Number(i < remainder)) * count);
}

interface Candidate {
  /** The ware's id within its kind: a relic id, an inscription type, an innate type… */
  id: string;
  rarity?: Rarity;
  /** Relative weight within the tier for relics, inscriptions and engravings. */
  weight?: number;
  /** A study's kind. */
  study?: StudyKind;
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
  // Allow three Measures for slow growth, two for repeatable discards and formations.
  apprentice: 6,
  pilgrim: 6,
  'ashes-to-ashes': 6,
  miser: 6,
  survivor: 6,
  'compound-interest': 6,
  vault: 6,
  historian: 7,
  scavenger: 7,
  'merchants-coin': 7,
  'the-overflowing-chalice': 7,
  'amber-resin': 7,
  'black-testament': 7,
  'the-mended-vessel': 6,
  'the-sounding-board': 6,
  'the-pontifex': 7,
  'the-iris-glass': 7,
  'the-black-drop': 7,
  'the-assayers-hammer': 8,
};

export function inTimeForRelic(state: GameState, id: RelicId): boolean {
  if (id === 'philosophers-cabinet' && !state.relics.length) return false;
  const last = lastUsefulVisit[id];
  return state.endless || last === undefined || state.round <= last;
}

/** Workshop shelves and random gifts share the same pool, balance and board restrictions. */
export function eligibleRelic(state: GameState, id: RelicId): boolean {
  return inPool(state, 'relics', id) && (id !== 'spindle' || state.boardId !== 'ascetic') && inTimeForRelic(state, id) && canOwn(state.relics, id);
}

// Protection needs a removal threat or active challenges. Keep the seed independent of the purse.
function engravingRefusal(state: GameState, id: EngravingId, stones: Stone[]): string | null {
  if (!engravable(state, id)) return pairedEngraving(id) ? 'no two points to join' : 'every point carries it';
  if (id === 'sanctuary' && !state.challenge.enabled && !stones.some(s => s.intrinsic === 'ember' || s.intrinsic === 'eclipse')) return 'no stone can remove another or burn out';
  if (id === 'amplifying-seal' && !boardOf(state.boardId).millsAt.some((lines, pos) =>
    lines.length > 1 && (repeatMark(id) || !state.engravings[pos].includes(id)))) return 'no open junction';
  return null;
}

/** The pool for one kind, before rarity: everything that could legally be bought and used now. */
function pool(state: GameState, kind: ShopWareKind, visit: ShopVisit, taken: Set<string>, bonus: readonly RelicId[]): Candidate[] {
  const stones = collection(state);
  const free = (id: string) => !taken.has(`${kind}:${id}`);
  if (kind === 'stock') {
    return (Object.keys(TYPE_WEIGHTS) as Rarity[]).flatMap(rarity =>
      openNatures(rarity, state.pool?.natures).map(({ id }) => ({ id, rarity })));
  }
  if (kind === 'relic') {
    if (taken.has(RELIC_BAY_FULL)) return [];
    return RELIC_IDS
      .filter((id) => eligibleRelic(state, id) && !bonus.includes(id) && free(id))
      .map((id) => ({ id, rarity: RELIC_DEFS[id].rarity }));
  }
  if (kind === 'stone') {
    // Single-use inscriptions need a stone that does not already carry them.
    return SPECIAL_TYPES
      .filter((type) => inPool(state, 'inscriptions', type) && free(type) && stones.some((stone) => repeatCut(type) || !hasEnhancement(stone, type)))
      .map((type) => ({ id: type }));
  }
  if (kind === 'service') {
    return SERVICE_IDS
      .filter((id) => id !== 'cull' && free(id) && !visit.served.includes(id) && serviceUsable(state, stones, id))
      .map((id) => ({ id }));
  }
  if (kind === 'engraving') {
    // Single-use engravings need a point that does not already carry them.
    return ENGRAVING_IDS
      .filter((id) => inPool(state, 'engravings', id) && free(id) && !engravingRefusal(state, id, stones))
      .map((id) => ({ id }));
  }
  // One study a visit: once one is bought, the case offers none.
  if (visit.studied) return [];
  return FORMATION_IDS.filter((id) => free(id)).flatMap((id): Candidate[] => [
    { id, study: 'study' },
    { id, study: 'advanced' },
    // A breakthrough only for a formation ready for its next one: never one it could not buy.
    ...(breakthroughReady(state, id) ? [{ id, study: 'breakthrough' as const }] : []),
  ]);
}

/** The study kind first, by its share, among the kinds the pool holds; then the formation. */
function rollStudy(rng: Rng, rows: readonly Candidate[]): { rng: Rng; kind: StudyKind } {
  const present = new Set(rows.map((row) => row.study ?? 'study'));
  // The Study bay appears on 40% of normal shelves. Keep the ordinary/advanced ratio.
  const share = STUDY_WEIGHTS.breakthrough;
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
  present: ReadonlySet<Rarity>,
): { rng: Rng; rarity: Rarity } {
  const open = rows.filter((row) => present.has(row.rarity));
  const drawn = pick(rng, open);
  return { rng: drawn.rng, rarity: drawn.item.rarity };
}

const COPY_WEIGHTS = [100, 75, 40, 25, 15] as const;

/** Count the largest stack on any one stone or point. All owned relics share one stack. */
function weightedOffers<Id extends string>(
  state: GameState,
  kind: 'relic' | 'stone' | 'engraving',
  rows: readonly { id: Id; rarity?: Rarity }[],
) {
  const stacks = kind === 'relic' ? [state.relics]
    : kind === 'stone' ? collection(state).map(enhancementsOf)
    : state.engravings;
  return rows.map(row => {
    let largest = 0;
    for (const stack of stacks) {
      if (stack.length > largest) largest = Math.max(largest, copies<string>(stack, row.id));
    }
    return { id: row.id, rarity: row.rarity, weight: COPY_WEIGHTS[Math.min(largest, COPY_WEIGHTS.length - 1)] };
  });
}

function drawWare(
  rng: Rng,
  kind: ShopWareKind,
  rows: Candidate[],
  state: GameState,
  stoneId: string,
): { rng: Rng; id: string; study?: StudyKind; stone?: { stone: Stone; price: number } } {
  if (kind === 'stock') {
    const stock = rollStockStone(rng, stoneId, state.round, state.pool?.natures);
    return { rng: stock.rng, id: stock.stone.intrinsic!, stone: stock };
  }
  let cursor = rng;
  let candidates = rows;
  if (kind === 'relic') {
    const rolled = rollRarity(cursor, relicOfferWeights(state.round), new Set(rows.map(row => row.rarity!)));
    cursor = rolled.rng;
    candidates = rows.filter(row => row.rarity === rolled.rarity);
  } else if (kind === 'mastery') {
    const rolled = rollStudy(cursor, rows);
    cursor = rolled.rng;
    candidates = rows.filter(row => row.study === rolled.kind);
  }
  // Keep the retired affinity draw's place in the seed, as rollStockStone does.
  cursor = nextRng(cursor).rng;
  if (kind === 'relic' || kind === 'stone' || kind === 'engraving') {
    const chosen = pick(cursor, weightedOffers(state, kind, candidates));
    return { rng: chosen.rng, id: chosen.item.id };
  }
  const chosen = nextInt(cursor, candidates.length);
  return { rng: chosen.rng, ...candidates[chosen.value] };
}

/* ───────────── the case ───────────── */

function emptyLists(): Pick<Shop, 'stones' | 'stock' | 'relics' | 'engravings' | 'mastery'> & { services: Shop['services'] } {
  return { stones: [], stock: [], relics: [], engravings: [], mastery: [], services: [] };
}

export function wareId(shop: Shop, kind: ShopWareKind, offer: number): string | null {
  if (kind === 'stock') return shop.stock[offer]?.stone.intrinsic ?? null;
  if (kind === 'relic') return shop.relics[offer]?.id ?? null;
  if (kind === 'stone') return shop.stones[offer]?.type ?? null;
  if (kind === 'service') return shop.services[offer]?.id ?? null;
  if (kind === 'engraving') return shop.engravings[offer]?.id ?? null;
  return shop.mastery[offer]?.id ?? null;
}

/** The ware at a place in the shop, with a copy of its offer. */
export function wareAt(shop: Shop, kind: ShopWareKind, offer: number): ReservedWare | null {
  const lists = { stock: shop.stock, relic: shop.relics, stone: shop.stones, service: shop.services, engraving: shop.engravings, mastery: shop.mastery };
  const item = lists[kind][offer];
  return item ? { kind, offer: { ...item } } : null;
}

function offerId({ offer }: ReservedWare): string {
  return 'stone' in offer ? offer.stone.id : 'type' in offer && !('id' in offer) ? offer.type : (offer as { id: string }).id;
}

/** Put a reserved ware in its own list, past the stand's, and note where it is. */
function layOut(shop: Shop, { kind, offer }: ReservedWare): Shop {
  const lists = { stock: 'stock', relic: 'relics', stone: 'stones', service: 'services', engraving: 'engravings', mastery: 'mastery' } as const;
  const list = lists[kind];
  return { ...shop, [list]: [...shop[list], offer], laid: { kind, offer: shop[list].length } };
}

/** Whether a reserved ware could still be sold: everything but a relic that is owned by now. */
export function stillSells(state: GameState, { kind, offer }: ReservedWare): boolean {
  return kind !== 'relic' || canOwn(state.relics, (offer as ShopRelicOffer).id);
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

/** From Degree X the stand holds one relic at most. One reserved, or from an Omen, stands apart. */
const RELIC_BAY_FULL = 'relic-bay-full';

function fillBays(state: GameState, rng: Rng, previous: Shop | null): { rng: Rng; shop: Shop } {
  const visit = previous ? { ...visitOf(previous), served: [...visitOf(previous).served] } : freshVisit();
  const bonus = (previous?.bonus ?? []).map((offer) => ({ ...offer }));
  const cull = previous?.services[0]?.id === 'cull'
    ? { ...previous.services[0] }
    : { id: 'cull' as const, sold: visit.served.includes('cull') };
  const lists = emptyLists();
  lists.services.push(cull);
  const bays: ShopBay[] = [];
  const taken = new Set<string>();
  const bonusIds = bonus.map((offer) => offer.id);
  let cursor = rng;

  // A ware set apart, for this visit or the next, never stands on the stand a second time.
  const apart = previous?.laid ? wareAt(previous, previous.laid.kind, previous.laid.offer) : null;
  for (const ware of [apart, state.reservation?.held]) {
    if (ware) taken.add(`${ware.kind}:${offerId(ware)}`);
  }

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
    const drawn = drawWare(cursor, kind, rows, state, `offer-${index}`);
    cursor = drawn.rng;
    taken.add(`${kind}:${drawn.id}`);
    if (kind === 'relic' && (state.degree ?? 0) >= 10) taken.add(RELIC_BAY_FULL);
    let offer: number;
    if (kind === 'stock') offer = lists.stock.push({ stone: drawn.stone!.stone, price: drawn.stone!.price, sold: false }) - 1;
    else if (kind === 'relic') offer = lists.relics.push({ id: drawn.id as RelicId, sold: false }) - 1;
    else if (kind === 'stone') offer = lists.stones.push({ type: drawn.id as StoneType, sold: false }) - 1;
    else if (kind === 'service') offer = lists.services.push({ id: drawn.id as ServiceId, sold: false }) - 1;
    else if (kind === 'engraving') offer = lists.engravings.push({ id: drawn.id as EngravingId, sold: false }) - 1;
    else offer = lists.mastery.push({ id: drawn.id as FormationId, sold: false, type: drawn.study ?? 'study' }) - 1;
    bays.push({ kind, offer, how: 'ordinary', ...(standIn ? { standIn: true } : {}) });
  }
  const shop: Shop = { ...lists, bays, bonus, visit };
  return { rng: cursor, shop: apart ? layOut(shop, apart) : shop };
}

/**
 * Omen and Appraiser relics use the same rarity and copy weights as ordinary offers.
 * Draw them once when the visit opens, excluding relics already in the case.
 */
export function rollBonus(state: GameState, rng: Rng, count: number, shop: Shop): { rng: Rng; bonus: ShopRelicOffer[] } {
  let cursor = rng;
  const bonus: ShopRelicOffer[] = [];
  let eligible = RELIC_IDS.filter((id) => eligibleRelic(state, id) && !shop.relics.some((offer) => offer.id === id));
  for (let slot = 0; slot < count && eligible.length > 0; slot++) {
    const rolled = rollRarity(cursor, relicOfferWeights(state.round), new Set(eligible.map((id) => RELIC_DEFS[id].rarity)));
    const within = eligible.filter((id) => RELIC_DEFS[id].rarity === rolled.rarity);
    const chosen = pick(rolled.rng, weightedOffers(state, 'relic', within.map(id => ({ id }))));
    cursor = chosen.rng;
    const id = chosen.item.id;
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
  const held = state.reservation?.held;
  if (held && stillSells(state, held)) rolled.shop = layOut(rolled.shop, held);
  // Keep the scripted blue refill for the Mason’s lesson independent of catalogue size.
  if (state.lesson?.gift === 'master-mason' && state.round === 2 && eligibleRelic(state, 'the-blue-hour') &&
      !rolled.shop.relics.some(offer => offer.id === 'the-blue-hour')) {
    const slot = rolled.shop.relics.find(offer => RELIC_DEFS[offer.id].rarity === 'legendary');
    if (slot) slot.id = 'the-blue-hour';
  }
  const earned = Math.max(0, state.challenge.extraRelics);
  const extra = rollBonus(state, rolled.rng, earned + copies(state.relics, 'appraiser'), rolled.shop);
  const bonus = extra.bonus.map((offer, slot) => (slot < earned ? offer : { ...offer, appraiser: true as const }));
  return { rng: extra.rng, shop: { ...rolled.shop, bonus } };
}

/* ───────────── the developer's report ───────────── */

export interface InventoryReport {
  measure: number;
  relicOdds: readonly { rarity: Rarity; weight: number }[];
  stockOdds: readonly { rarity: Rarity; weight: number }[];
  /** The last roll's bays, with how each was drawn. */
  bays: { kind: ShopWareKind; id: string | null; how: string; standIn: boolean; sold: boolean }[];
  bonus: { id: RelicId; sold: boolean }[];
  visit: ShopVisit;
  nextRestock: number;
  /** Every kind's pool as a restock would see it now, by tier. */
  pools: Record<ShopWareKind, Candidate[]>;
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
  const bonusIds = (shop?.bonus ?? []).map((offer) => offer.id);
  const pools = {} as Record<ShopWareKind, Candidate[]>;
  const kinds: ShopWareKind[] = ['stock', 'relic', 'stone', 'service', 'engraving', 'mastery'];
  for (const kind of kinds) {
    const rows = pool(state, kind, visit, new Set(), bonusIds);
    pools[kind] = kind === 'relic' || kind === 'stone' || kind === 'engraving'
      ? weightedOffers(state, kind, rows)
      : rows.map(row => row.study ? { ...row, id: row.study + ' ' + row.id } : row);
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
    relicOdds: relicOfferWeights(state.round),
    stockOdds: stockOfferWeights(state.round),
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
 * Whether some point can take this engraving. A paired cut also
 * needs a second point with no engraving at all, for its other end.
 */
export function engravable(state: Pick<GameState, 'boardId' | 'engravings'>, id: EngravingId): boolean {
  return state.engravings.some((_, pos) => canStartEngraving(state, id, pos));
}

export function canStartEngraving(state: Pick<GameState, 'boardId' | 'engravings'>, id: EngravingId, pos: number): boolean {
  if (!canHostEngraving(state.boardId, pos, id)) return false;
  if (!repeatMark(id) && state.engravings[pos]?.includes(id)) return false;
  return !pairedEngraving(id) || state.engravings.some((marks, at) => at !== pos && marks.length === 0);
}

/** Every price a ware in the case can carry. A breakthrough's needs the state; without it, a study's. */
export function warePrice(shop: Shop, kind: ShopWareKind | 'bonus', offer: number, state?: Pick<GameState, 'progress' | 'mastery' | 'degree'>): number | null {
  if (kind === 'bonus') { const id = shop.bonus?.[offer]?.id; return id ? relicPrice(id, state?.degree) : null; }
  if (kind === 'stock') return shop.stock[offer]?.price ?? null;
  if (kind === 'relic') { const id = shop.relics[offer]?.id; return id ? relicPrice(id, state?.degree) : null; }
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
