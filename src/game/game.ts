import { inventoryPower, limitInventory, limitIncome } from './inventory';
import { RING_DIRECTION, activeBoard, areAdjacent, boardOf, canHostEngraving, carryGrooves, turnedRings, oppositeOf, emptyBoard, emptyEngravings, inversionOf, oppositeMill, isOrdinaryColor, isWildStone, type BoardGeometry } from './board';
import { matchesHandColor, entryBlock, wildAtPoint, type EntryBlock, type EntryContext } from './color';
import {
  CHALLENGE_CONFIG,
  AFFLICTION_DEFS,
  POINT_MARKS,
  MARK_DEGREE,
  canSacrifice,
  wetAsh,
  closedPoints,
  inactivePoints,
  isBound,
  isSevered,
  omenMarked,
  omenReward,
  prepareMeasure,
  revealsAfter,
  settleMeasure,
  streamOf,
  suppressionFor,
  surveyAgain,
  tierAt,
  vanishingSeals,
  type MeasureForce,
} from './challenge';
import {
  BASE_VALUE,
  LAPIDARY_GROWTH,
  WHETSTONE_GROWTH,
  ENGRAVING_DEFS,
  FORMATION_IDS,
  canOwn, copies, uniqueRelics, repeatCut, repeatMark, pairedEngraving,
  BALANCE,
  DISCARD_VALUES,
  HOURGLASS_ACTIONS,
  MIN_BAG,
  PRICES,
  RELIC_IDS,
  PACT_FORMATIONS,
  STUDY_LEVELS,
  relicPrice,
  actionsForRound,
  clearReward,
  emptyFormationLevels,
  enhancementsOf,
  STONE_DEFS,
  formationLevels,
  hasEnhancement,
  hasRelic,
  inheritanceBonus,
  inscriptionPrice,
  isDirectFormation,
  targetExactForRound,
  targetForRound,
} from './defs';
import { collectorStone, eligibleTerms, propositionFor, terms, TERMS } from './propositions';
import { clearMeasure } from './challenge';
import {
  DEPTHS, CLASP, COUNTER_PAYMENTS, LANTERN_THRESHOLD, STAIR_BONUS,
  claspOpen, counterRate, payments, remainingGoal, depthBoard, initialDepth, wagerFor,
  type DepthId, type DepthState, rotate, tumble, cathedral, dark, shadowAt,
} from './depths';
import { awake, drawAuspices, spend } from './auspices';
import { breakThrough, breakthroughReady, emptyProgress, forget, grant, practise, progressOf, snapshot, study } from './mastery';
import { FLIGHT_LIMIT, HIS_RELICS, RECEIPT_RELICS, INTEREST, RELIC_DEFS, relicNatureGift } from './relics';
import { INK_STROKES, emptyInstrument, formationsScored, inkDue, roundInstrument } from './instruments';
import { bank, emptyAffinity, forgetPending, invest, observe, observeDiscard } from './affinity';
import { GEODE, ROD_GIFTS, rodNature, WONDERS, MALACHITE_PRICE, MOON_CHARGES, canGainNature, chimeraNature, geodeNature, intrinsicOf, rarityOf, rollIntrinsic, unmask } from './intrinsic';
import { cmpExact, exactAdd, exactSub, publish, toBig } from './points';
import { branch, deal, drawOpen, nextInt, shuffle } from './rng';
import { lessonAllowsDiscard, lessonPlacements, lessonStep, withLessonTarget } from './lessonSteps';
import { lockOmen } from './omen-draw';
import { amberGrowth, disjointTriple, emptyActionScore, evaluateTransition, isAxle, scoringGeometry, standingColors, standingLines, threadPairs, applyEquilibrium, type ScoreQuery } from './scoring';
import { butcherShares, drawRelic, eligibleRelic, openInventory, restockQuote, rollBays, standStream, stillSells, studyPrice, visitOf, wareAt, wareTags } from './workshop';
import type {
  ActionResult,
  ActionScore,
  BoardId,
  BurinLine,
  ChallengeState,
  Color,
  DiscardOutcome,
  DiscardRecord,
  GameState,
  InkMark,
  InversionPreview,
  KeyTarget,
  MagnetOffer,
  MeasureChallenge,
  MeasureRecord,
  MillColor,
  OmenId,
  OrdinaryColor,
  PhoenixRise,
  InstrumentId,
  EngravingId,
  FormationId,
  MasteryGrant,
  Motion,
  IntrinsicId,
  NatureGift,
  PracticeGain,
  RelicGain,
  RelicId,
  ReservedWare,
  RingTurn,
  ScribeStrip,
  ServiceId,
  Pool,
  Rng,
  RoundMemory,
  Shop,
  ShopRelicOffer,
  ShopStockOffer,
  ShopWareKind,
  Snapshot,
  Stone,
  StonePart,
  StoneType,
  TransmuteOffer,
} from './types';

import { sealSize, validDegree } from './degrees';
import { afterimageOf, figureOf, loanOf, targetNow, type SecretOmen } from './ash';

const COLORS: readonly OrdinaryColor[] = ['red', 'blue', 'green'];

export interface RunOptions {
  degree?: number;
  board?: BoardId;
  instrument?: InstrumentId;
  /** Grant a keepsake when the bag is opened. On unless a fixture turns it off. */
  keepsakes?: boolean;
  /** Omens and Afflictions. On unless a fixture or the debug panel turns them off. */
  challenges?: boolean;
  /** The Shopkeeper offers Reservation in this Attempt. */
  reservation?: boolean;
  /** The Shopkeeper has given up his lamp, and offers Lamplight. */
  lamplight?: boolean;
  /** One of the three uncounted Omens, asked to the Ninth. */
  invited?: SecretOmen;
  /** Deal only from these wares. Everything when left out. */
  pool?: Pool;
}

export function createRun(seed: number, options: RunOptions = {}): GameState {
  const degree = validDegree(options.degree) ? options.degree : 0;
  const normalized = seed >>> 0;
  const boardId = options.board ?? 'classic';
  const instrumentId = options.instrument ?? 'astrolabe';
  const geometry = boardOf(boardId);
  const opened = startingStones({ state: normalized }, options.pool?.natures);
  const challenge: ChallengeState = {
    enabled: options.challenges ?? true,
    schedule: [null, null, null],
    ...(options.invited ? { invited: options.invited } : {}),
    pale: 'gold',
    revealed: [],
    overcome: [],
    combinedFrom: CHALLENGE_CONFIG.combinedFrom,
    measure: prepareMeasure({ seed: normalized, boardId, enabled: false, schedule: [], pale: 'gold', combinedFrom: null }, 1),
    upcoming: null,
    lastReward: 0,
    extraRelics: 0,
  };
  const state: GameState = {
    ...(options.pool ? { pool: options.pool } : {}),
    degree,
    ...(options.reservation ? { reservation: { used: false } } : {}),
    ...(options.lamplight ? { lamplight: { used: false } } : {}),
    seed: normalized,
    rng: opened.rng,
    round: 1,
    endless: false,
    score: 0,
    scoreExact: '0',
    runScore: 0,
    runExact: '0',
    target: targetForRound(1),
    targetExact: targetExactForRound(1),
    openingActions: 0,
    actions: allowance(instrumentId, [], 1),
    money: Math.max(0, BALANCE.startingMoney - Number(degree >= 1)) + (boardId === 'ascetic' ? 2 : 0),
    millUpgrade: 0,
    boardId,
    instrumentId,
    instrument: emptyInstrument(),
    engravings: emptyEngravings(geometry),
    mastery: emptyFormationLevels(1),
    progress: emptyProgress(),
    formationCounts: emptyFormationLevels(0),
    roundFormationCounts: emptyFormationLevels(0),
    spectrumAwarded: false,
    spectrumMills: undefined,
    reflectionAwarded: false,
    reflectionPairs: undefined,
    ringsAwarded: geometry.rings.map(() => false),
    holdRound: false,
    relics: [],
    relicsAcquired: [],
    nextStoneId: opened.stones.length + 1,
    bag: opened.stones,
    hand: [],
    discard: [],
    ashes: [],
    board: emptyBoard(geometry),
    completedMills: [],
    scoredLines: [],
    firstMillScored: false,
    totalMills: 0,
    roundMills: 0,
    totalDoubles: 0,
    roundDoubles: 0,
    highestAction: 0,
    highestExact: '0',
    bestAtRoundStart: 0,
    bestExactAtRoundStart: '0',
    lastReward: 0,
    phase: 'playing',
    shop: null,
    memory: emptyMemory(geometry),
    challenge,
    affinity: emptyAffinity(),
  };
  if (options.keepsakes === false || degree >= 16) return beginRound(state);
  const startingRelic = drawKeepsake(normalized, options.pool);
  if (!startingRelic) return beginRound(state);
  const granted = grantRelic({ ...state, startingRelic }, startingRelic);
  // Put the stone transformed by the relic into the first hand. Keep the bag's RNG stream intact.
  const reserved = granted.bag.filter((stone, i) =>
    stone.color !== state.bag[i].color || intrinsicOf(stone) !== intrinsicOf(state.bag[i])
  ).map(stone => stone.id);
  return beginRound({ ...granted, reserved });
}

/**
 * Salts for the deals and gifts. `GameState.rng` stays where the opening bag left it, and each of these
 * branches from it by the Measure, so nothing done in one Measure or Workshop moves the next one's.
 */
const DEAL_STREAM = 0xdea1;
const PHOENIX_STREAM = 0xf0e1c;
const GIFT_STREAM = 0x61f7;
const PRISM_STREAM = 0x9215a;

/** Salt for the keepsake award’s own stream: the seed alone decides it. */
const KEEPSAKE_STREAM = 0x4b33e;

// Opt in only relics with a first-Measure play, including those that supply their own stone.
// New Workshop relics must earn a place here independently of their rarity. A balance can leave
// some out again (`quietKeepsakes`).
export const KEEPSAKES: readonly RelicId[] = [
  'ouroboros', 'architects-seal', 'isolation', 'threefold-pact', 'the-tripod',
  'second-life', 'gilded-lineage', 'ancient-foundation', 'the-junction', 'the-collector',
  'the-hoarder', 'monochrome', 'the-pendulum', 'the-pawnbroker', 'the-curator',
  'the-undertaker', 'the-censer', 'historian', 'scavenger', 'understudy', 'furnace', 'looking-glass',
  'secret-passage', 'satchel', 'pilgrim', 'painter', 'borrowed-time',
  'springboard', 'backstage', 'yardstick', 'bellows', 'needle',
  'twin-crown', 'empty-throne', 'hourglass', 'amplifier', 'aftershock', 'ouroboric-echo',
  'the-grand-design', 'the-ninth-bell', 'hall-of-mirrors', 'redoubled', 'sleight-of-hand',
  'spirit-lantern', 'the-prodigy', 'chromatic-bridge', 'harmonic-crown', 'crownless-fortune',
  'the-accompanist', 'the-colorless-crown', 'the-kaleidoscope', 'the-limners-brush',
  'the-chromatic-funeral', 'haunted-ground', 'ferryman', 'glass-house', 'gambler', 'revolving-door',
  'perpetuity', 'the-last-word', 'the-returning-note', 'trinity', 'last-rites', 'timekeeper', 'colorblind',
  'the-unfinished-work', 'the-cartographer', 'the-open-book', 'the-broken-circle', 'the-retort',
  'the-second-sun', 'the-chromatic-testament', 'the-lodestone', 'the-palimpsest', 'the-procession',
  'the-sacrificial-altar', 'the-unclosed-door', 'the-invisible-thread', 'the-empty-seat',
  'the-inverted-world', 'the-great-transmutation', 'the-pelican',
];

export function drawKeepsake(seed: number): RelicId;
export function drawKeepsake(seed: number, open?: Pool): RelicId | undefined;
export function drawKeepsake(seed: number, open?: Pool): RelicId | undefined {
  const roll = nextInt(streamOf(seed >>> 0, KEEPSAKE_STREAM), 100);
  const rarity = roll.value < 65 ? 'uncommon' : roll.value < 95 ? 'rare' : 'legendary';
  const quiet = BALANCE.quietKeepsakes ?? [];
  const rows = KEEPSAKES.filter(id => RELIC_DEFS[id].rarity === rarity && !quiet.includes(id))
    .map(id => ({ id, weight: 1, open: Number(!open || open.relics.includes(id)) }));
  if (rows.some(row => row.open)) return drawOpen(roll.rng, rows).item.id;
  // A restricted cabinet can lack a whole tier or even every keepsake.
  const others = KEEPSAKES.filter(id => !quiet.includes(id) && (!open || open.relics.includes(id)));
  return others.length ? others[nextInt(roll.rng, others.length).value] : undefined;
}

/* ───────────── the Measure's challenge ───────────── */

/** The Measure in play, or a clear one for states built before challenges existed. */
export function measureOf(state: GameState): MeasureChallenge | null {
  return state.challenge?.measure ?? null;
}

/** What the Measure's Omens silence. */
export function suppressionOfState(state: GameState) {
  const rules = suppressionFor(measureOf(state));
  // The Borrowed Shelf is as good as The Hollow until the first relic comes back.
  return rules.lent && !state.memory.returned?.length ? { ...rules, relics: true } : rules;
}

/** The rack as it stands: under The Borrowed Shelf, only what has been returned. */
function rackNow(state: GameState): RelicId[] {
  if (!suppressionFor(measureOf(state)).lent || state.phase !== 'playing') return state.relics;
  return state.relics.filter((id) => state.memory.returned?.includes(id));
}

/** The Borrowed Shelf: bring one relic back, once for each formation that has scored this Measure. */
export function returnRelic(state: GameState, id: RelicId): GameState | null {
  const loan = loanOf(state);
  if (state.phase !== 'playing' || !loan?.owed || !state.relics.includes(id) || loan.back.includes(id)) return null;
  const next = { ...state, memory: { ...state.memory, returned: [...loan.back, id] } };
  // A line the relic lets stand (Trinity, The Empty Seat, The Crooked Rule) stands without scoring, and scores when it is next formed.
  return { ...next, completedMills: standing(next, next.board) };
}

export function returnTreasure(state: GameState, id: DepthId): GameState | null {
  const loan = loanOf(state);
  if (state.phase !== 'playing' || !loan?.owed || !state.treasures?.includes(id) || loan.treasures?.includes(id)) return null;
  return { ...state, memory: { ...state.memory, returnedTreasures: [...(loan.treasures ?? []), id] } };
}

/** Continuous board rules stay in force even when a relic has a scoring effect. */
const STANDING_RELIC_RULES = new Set<RelicId>([
  'the-crooked-rule', 'the-empty-seat', 'the-invisible-thread', 'the-dichroscope',
]);

/** Relics that can still answer during this Measure. Ownership is unchanged. */
export function activeRelics(state: GameState): RelicId[] {
  const rules = suppressionOfState(state);
  if (rules.relics) return [];
  const spent = state.memory.relicsSpent;
  const rack = rackNow(state);
  return rules.relicsOnce && spent?.length ? rack.filter((id) => !spent.includes(id)) : rack;
}

function spendRelicTriggers(state: GameState, relics: readonly RelicId[]): GameState {
  if (!relics.length || !suppressionOfState(state).relicsOnce) return state;
  const relicsSpent = [...new Set([...(state.memory.relicsSpent ?? []), ...relics.filter((id) => !STANDING_RELIC_RULES.has(id))])];
  return { ...state, memory: { ...state.memory, relicsSpent } };
}

/** Previously earned permanent bonuses continue to score after their growth trigger is spent. */
function scoringRelics(state: GameState): RelicId[] {
  if (!suppressionOfState(state).relicsOnce) return rackNow(state);
  const available = activeRelics(state);
  return rackNow(state).filter((id) =>
    available.includes(id) || id === 'trinity' || id === 'the-palimpsest' || (state.relicGrowth?.[id] ?? 0) > 0,
  );
}

/** The board as it now stands: The Firmament's rings may have turned. */
export function boardNow(state: Pick<GameState, 'boardId' | 'turns' | 'depths'>): BoardGeometry {
  return state.depths ? depthBoard(state.depths.id) : boardOf(state.boardId, state.turns);
}

const RING_OF: Record<OrdinaryColor, number> = { red: 0, blue: 1, green: 2 };

/**
 * The ring of The Firmament a stone turns when it is placed: red the outer, blue the middle, green the
 * inner. A wild stone turns the ring chosen for it, or the ring it is set on. Null on any other board.
 */
export function ringTurned(state: GameState, stone: Stone, pos: number): number | null {
  if (state.boardId !== 'firmament' || stone.chalk) return null;
  const arrived = arrival(state, stone, pos);
  const wild = arrived.color === 'prismatic' || isWildStone(arrived, false, false, !suppressionOfState(state).inscriptions)
    || temporaryWilds(state).includes(stone.id);
  return wild ? state.turnRing ?? Math.floor(pos / 8) : RING_OF[arrived.color as OrdinaryColor];
}

/** Choose the ring wild stones turn, or null for the ring each is set on. Costs nothing. */
export function chooseRing(state: GameState, ring: number | null): GameState {
  if (state.boardId !== 'firmament' || (ring != null && ![0, 1, 2].includes(ring))) return state;
  return { ...state, turnRing: ring ?? undefined };
}

/** The table once a stone set at `pos` has turned its ring. Everything is read here: mills score after the rings settle. */
export function turnedFor(state: GameState, stone: Stone, pos: number): GameState {
  const ring = ringTurned(state, stone, pos);
  if (ring == null) return state;
  const before = state.turns ?? [0, 0, 0];
  const turns = turnedRings(before, ring);
  const measure = measureOf(state);
  const carry = (edges: [number, number][] | undefined) => carryGrooves(edges ?? [], before, turns);
  return {
    ...state,
    turns,
    ...(measure ? { challenge: { ...state.challenge, measure: { ...measure, severed: carry(measure.severed), discord: carry(measure.discord), ratchet: carry(measure.ratchet) } } } : {}),
  };
}

/** How the rings differ between two states of one Measure. */
function turnBetween(before: GameState, after: GameState): RingTurn | undefined {
  const was = before.turns ?? [0, 0, 0];
  const ring = (after.turns ?? was).findIndex((turn, i) => turn !== was[i]);
  return ring < 0 ? undefined : { ring, direction: RING_DIRECTION[ring] };
}

/* ───────────── The Scribe ───────────── */

/** Salt for the strip that waits in a new Scribe: the seed alone decides it. */
const SCRIBE_STREAM = 0x5c21be;

/** The Scribe writes placements down to draw them again. The Automaton does it for reasons of its own (src/automaton.ts), and plays the same. */
const writesDown = (state: GameState) => state.instrumentId === 'scribe' || state.instrumentId === 'automaton';

/** The strip already in the Scribe when an Attempt begins: one placement of each color, by an earlier hand. */
function firstStrip(state: GameState): InkMark[] {
  const points = shuffle(streamOf(state.seed, SCRIBE_STREAM), state.board.map((_, pos) => pos));
  const colors = shuffle(points.rng, COLORS);
  return colors.items.map((color, i) => ({ pos: points.items[i], color }));
}

function circled(state: GameState): InkMark[] {
  return state.strip ? state.strip.chosen.map((i) => state.strip!.marks[i]) : firstStrip(state);
}

/** Circle a placement on the strip, or rub the circle out. At most three, redrawn in the order they were circled. */
export function circlePlacement(state: GameState, index: number): GameState {
  const strip = state.strip;
  if (state.phase !== 'shop' || !strip?.marks[index]) return state;
  const chosen = strip.chosen.includes(index) ? strip.chosen.filter((i) => i !== index)
    : strip.chosen.length < INK_STROKES.length ? [...strip.chosen, index] : strip.chosen;
  return { ...state, strip: { ...strip, chosen } };
}

/** The ink stone the Scribe draws with this action, if its point is free once the action is taken. */
function inkOn(state: GameState, board: readonly (Stone | null)[]): { pos: number; stone: Stone } | null {
  const mark = activeInstrument(state) === 'scribe' ? inkDue(state.instrument) : null;
  if (!mark || board[mark.pos] || closedPoints(measureOf(state), board).has(mark.pos)) return null;
  const stone: Stone = {
    id: `ink-${mark.pos}`, type: 'ordinary', color: mark.color, baseValue: BASE_VALUE,
    spectral: true, reflection: true, ink: true,
  };
  return spatialBlock(state, mark.pos, stone, false, board, false) || entryBlock(entryContext(state, board), stone, mark.pos) ? null : { pos: mark.pos, stone };
}

/** An action as the scorer reads it, with the Scribe's ink on the board. Only the Measure's own actions are answered. */
function inked(state: GameState, query: ScoreQuery): ScoreQuery {
  const drawn = inkOn(state, query.board);
  if (!drawn) return query;
  const board = query.board.slice();
  board[drawn.pos] = drawn.stone;
  if (measureOf(state)?.vigil?.includes(drawn.pos) && query.challenge) {
    return { ...query, board, challenge: { ...query.challenge, vigil: [...(query.challenge.vigil ?? []), drawn.pos] } };
  }
  return { ...query, board };
}

/** The board's lines as this Measure reads them: The Crooked Rule adds its own while it answers. */
export function playGeometry(state: GameState): BoardGeometry {
  return scoringGeometry({ geometry: boardNow(state), relics: activeRelics(state) });
}

// Keep passive effects (such as seeing the top of the bag) when the active use is spent.
export function relicUsesLeft(state: GameState, id: RelicId): number {
  if (id === 'revolving-door' && state.memory.rotated) return 0; // Saved use of the previous Wheels.
  const owned = copies(activeRelics(state), id);
  const available = id === 'the-wake' ? owned * 2 : owned;
  const limit = uniqueRelics.has(id) || suppressionOfState(state).relicsOnce ? Math.min(1, available) : available;
  if (id === 'the-wake') return Math.max(0, limit - (state.memory.wakeUses ?? 0));
  return Math.max(0, limit - copies(state.memory.used ?? [], id));
}

export function relicReady(state: GameState, id: RelicId): boolean {
  return relicUsesLeft(state, id) > 0;
}

function useRelic(memory: RoundMemory, id: RelicId): RoundMemory {
  return { ...memory, used: [...(memory.used ?? []), id] };
}

/** Whether a reached target waits for the practitioner: Hold Measure, or The Unclosed Door. */
export function holdsMeasure(state: GameState): boolean {
  return state.holdRound || activeRelics(state).includes('the-unclosed-door');
}

/** The instrument that answers this Measure, or null under The Closed Eye. */
export function activeInstrument(state: GameState): InstrumentId | null {
  return suppressionOfState(state).instrument === 'closed' ? null : state.instrumentId;
}

// The Satchel adds permanent slots. The Letter Opener only enlarges the opening draw.
function handLimits(relics: readonly RelicId[], rules: ReturnType<typeof suppressionFor>) {
  const capacity = Math.max(1, BALANCE.handSize + rules.hand + (rules.relics ? 0 : copies(relics, 'satchel')));
  return { capacity, hold: capacity + (rules.relics ? 0 : 2 * copies(relics, 'the-wax-seal')) };
}

export function handSize(state: GameState): number {
  return handLimits(rackNow(state), suppressionOfState(state)).capacity;
}

/** Points that cannot be used right now. */
export function closedNow(state: GameState): Set<number> {
  const closed = closedPoints(measureOf(state),state.board);
  if (state.depths) for (const pos of state.depths.closed) closed.add(pos);
  return closed;
}

function challengeSource(state: GameState) {
  return {
    degree: state.degree,
    stones: (state.degree ?? 0) >= MARK_DEGREE.sacrificial! ? allStones(state) : undefined,
    seed: state.seed,
    boardId: state.boardId,
    enabled: state.challenge.enabled,
    schedule: state.challenge.schedule,
    second: state.challenge.second,
    endlessSchedule: state.challenge.endlessSchedule,
    pale: state.challenge.pale,
    combinedFrom: state.challenge.combinedFrom,
  };
}

/** The challenge a Measure will carry. Reading it changes nothing and draws on no gameplay stream. */
export function challengeFor(state: GameState, round: number): MeasureChallenge {
  return prepareMeasure(challengeSource(state), round);
}

/**
 * What the color rules need to know of the table, as the Measure's Omens leave it: The Unwritten
 * silences engravings (the Prismatic engraving too), The Unread Marks inscriptions.
 */
export function entryContext(state: GameState, board: readonly (Stone | null)[] = state.board): EntryContext {
  const rules = suppressionOfState(state);
  return {
    measure: measureOf(state),
    board: activeBoard(board, inactivePoints(measureOf(state))),
    engravings: rules.engravings ? undefined : state.engravings,
    wildIds: grantedWilds(state),
    wildColor: veilOf(state),
    inscriptions: !rules.inscriptions,
  };
}

function activeCut(state: GameState, pos: number, id: EngravingId): boolean {
  return !!state.engravings[pos]?.includes(id) && !suppressionOfState(state).engravings &&
    !measureOf(state)?.dormant.includes(pos) && !inactivePoints(measureOf(state)).includes(pos);
}

// The Closed Eye spends the trigger without taking away a placement already earned.
export function compassPlacement(state: GameState, handIndex: number): boolean {
  return state.memory.compassStone != null && state.hand[handIndex]?.id === state.memory.compassStone;
}

export function squarePlacement(state: GameState, pos: number): boolean {
  return !!state.memory.squareFree?.includes(boardNow(state).points[pos]?.ring);
}

function freePlacement(state: GameState, hand: number, pos: number): boolean {
  return compassPlacement(state, hand) || squarePlacement(state, pos);
}

// Both directions share a use. A swap at adjacent endpoints is not a traversal.
function freeWormhole(state: GameState, from: number, to: number): boolean {
  return !state.board[to] && wormholeOf(state, from) === to &&
    !state.memory.usedWormholes?.includes(Math.min(from, to));
}

function freeSlide(state: GameState, from: number, to: number): boolean {
  return !state.board[to] && (!!state.memory.freeSlides || freeWormhole(state, from, to));
}

function hub(state: GameState, from: number, to: number) {
  return from !== to && !state.board[to] &&
    (activeCut(state, from, 'crossroads') || activeCut(state, to, 'crossroads'));
}

export function copySources(state: GameState): number[] {
  if (state.phase !== 'playing' || (!relicReady(state, 'the-doppelganger') && !state.engravings.some((_, pos) => activeCut(state, pos, 'doppelganger')))) return [];
  return activeBoard(state.board, inactivePoints(measureOf(state))).flatMap((stone, pos) => stone && !stone.spectral ? [pos] : []);
}

export function chooseCopy(state: GameState, pos: number | undefined): GameState {
  if (pos != null && !copySources(state).includes(pos)) return state;
  return { ...state, memory: { ...state.memory, copyFrom: pos } };
}

// Read both ends of a swap from the same pre-move board. A copied face never
// enters the bag, and only growth earned here follows the underlying stone.
function arrival(state: GameState, stone: Stone, pos: number): Stone {
  if (stone.spectral || state.board[pos]?.id === stone.id) return stone;
  const original = unmask(stone);
  const from = state.memory.copyFrom;
  if (from == null || from === pos || inactivePoints(measureOf(state)).includes(from)) return original;
  const placed = !state.board[pos] && state.hand.some(item => item.id === stone.id);
  const mask = !activeCut(state, pos, 'doppelganger');
  if (mask && !(placed && relicReady(state, 'the-doppelganger'))) return original;
  const target = state.board[from];
  if (!target || target.spectral || target.id === stone.id) return original;
  return { ...target, id: stone.id, borrowed: { original, base: target.baseValue, ...(mask ? { mask: true } : {}) } };
}

function arrivals(state: GameState, board: readonly (Stone | null)[]) {
  if (state.memory.copyFrom == null && !board.some(s => s?.borrowed)) return board;
  return board.map((stone, pos) => stone && arrival(state, stone, pos));
}

function springBlocked(state: GameState, stone: Stone, pos: number) {
  return state.memory.springBlocks?.some(block => block.id === stone.id && block.pos === pos);
}

type SpatialBlock = { kind: 'capstone' | 'undercroft'; text: string };

/** Read the destination board, including the vacated origin and any swapped stone.
 * A standing mill is enough even if an Omen prevents it from paying. Only a placement `turns` a ring of The Firmament. */
function spatialBlock(state: GameState, to: number, stone: Stone, sliding: boolean,
  board: readonly (Stone | null)[] = state.board, turns = !sliding): SpatialBlock | null {
  const measure = measureOf(state);
  if (!sliding && measure?.undercroft?.includes(to)) return { kind: 'undercroft', text: AFFLICTION_DEFS.undercroft.effect };
  if (!measure?.capstone?.includes(to)) return null;
  const landed = board.slice();
  landed[to] = stone;
  const settled = turns ? turnedFor(state, stone, to) : state;
  const lines = playGeometry(settled).millsAt[to];
  if (standing(settled, landed).some(id => lines.includes(id) && !state.completedMills.includes(id))) return null;
  return { kind: 'capstone', text: AFFLICTION_DEFS.capstone.effect };
}

/** Why the stone in hand may not be placed at `pos`, or null. */
export function placeBlock(state: GameState, handIndex: number, pos: number): EntryBlock | SpatialBlock | { kind: 'spring' | 'lesson'; text: string } | null {
  const stone = state.hand[handIndex];
  if (!stone) return null;
  if (state.depths?.id === 'chess' && !dark(state.depths,pos)) return { kind:'spring', text:'Place on a dark point.' };
  if (mirrorBlocked(state,pos)) return { kind:'spring', text:'A reflection needs an empty point.' };
  const marked = lessonPlacements(state, handIndex);
  if (marked && !marked.includes(pos)) {
    const step = lessonStep(state);
    return { kind: 'lesson', text: step?.kind === 'place' && step.stone
      ? 'Place your inscribed stone on a ring first.' : 'Follow the lesson and place blue stones on the rings.' };
  }
  if (springBlocked(state, stone, pos)) return { kind: 'spring', text: 'The Spring · take another action before returning here.' };
  return spatialBlock(state, pos, stone, false) ?? entryBlock(entryContext(state), arrival(state, stone, pos), pos);
}

/** Why the stone at `from` may not move to `to` by the color rules, or null. */
export function moveEntryBlock(state: GameState, from: number, to: number): EntryBlock | SpatialBlock | null {
  const stone = state.board[from];
  if (!stone) return null;
  const other = state.board[to];
  if (!other && !measureOf(state)?.capstone?.includes(to) && !activeNature(state, from, 'phantom')) return entryBlock(entryContext(state), arrival(state, stone, to), to, from);
  // Discord must see both occupants after the move, including a new ghost. A ghost enters nothing:
  // only the stone a Trickster swaps back must be allowed onto the point it returns to.
  const board = arrivals(state, movedBoard(state, from, to));
  const ctx = entryContext(state, board);
  return spatialBlock(state, to, board[to]!, true, board)
    ?? (other ? spatialBlock(state, from, board[from]!, true, board) : null)
    ?? entryBlock(ctx, board[to]!, to) ?? (other ? entryBlock(ctx, board[from]!, from) : null);
}

/** Whether the practitioner has any legal action at all. A board with none falls quiet. */
export function hasLegalAction(state: GameState): boolean {
  if (state.phase !== 'playing') return false;
  if (hasActionWithCurrentModel(state)) return true;
  // Setting or clearing a model costs nothing. A Color Lock can leave a
  // Compass placement legal only after changing the face it will wear.
  if (state.actions <= 0 && !state.memory.compassStone && !state.memory.squareFree?.length &&
      !state.engravings.some((_, pos) => activeCut(state, pos, 'doppelganger'))) return false;
  const selected = state.memory.copyFrom;
  if (selected != null && hasActionWithCurrentModel(chooseCopy(state, undefined))) return true;
  return copySources(state).some(pos => pos !== selected &&
    hasActionWithCurrentModel({ ...state, memory: { ...state.memory, copyFrom: pos } }));
}

function hasActionWithCurrentModel(state: GameState): boolean {
  if (state.actions <= 0) {
    if ((state.memory.compassStone || state.memory.squareFree?.length) &&
        state.hand.some((_, i) => placementTargets(state, i).length > 0)) return true;
    // Chalk needs no stone in hand for the placement The Carpenter's Square has left.
    if (state.memory.squareFree?.length && chalkTargets(state).length) return true;
    if (hasVirtuePlacement(state)) return true;
    if ((state.memory.magnet?.whirlpool || state.memory.magnet?.wake) && pullTargets(state).length) return true;
    return state.board.some((stone, from) => stone && moveTargets(state, from).length > 0);
  }
  // Each stone in hand answers for itself: a Color Lock may take one and refuse another.
  for (let hand = 0; hand < state.hand.length; hand++) if (placementTargets(state, hand).length > 0) return true;
  if (state.hand.length > 0 && state.bag.length > 0) return true;
  if (chalkTargets(state).length) return true;
  for (let from = 0; from < state.board.length; from++) {
    if (state.board[from] && moveTargets(state, from).length > 0) return true;
  }
  // A relic's ability open now is a legal action too, each one reckoned again once it is used: The
  // Lodestone, Llull's Wheels, The Procession, The Retort, The Black Key, The Sacrificial Altar, the offers of The
  // Great Work and a Magnetic stone, The Ninth Planet, and The Smaragdine Tablet. The Burin, the Purse and the
  // Manuscript make no move and close nothing, so they do not keep a quiet board open.
  if (state.hand.some((_, hand) => exchangeTargets(state, hand).length > 0 || altarTargets(state, hand).length > 0)) return true;
  if (wheelTurns(state).length || planetTurns(state).length || processionSteps(state).length > 0 || retortTargets(state).length > 0 || keyTargets(state).length > 0) return true;
  if (pullTargets(state).length || springTargets(state).length || chalcedonyTargets(state).length || reversalSteps(state).length) return true;
  const offers = activeRelics(state).includes('the-great-transmutation') ? state.memory.transmute ?? [] : [];
  if (offers.some((offer) => offer.targets.some((pos) => transmuteTargets(state, offer.millId, offer.color).includes(pos)))) return true;
  if (hasVirtuePlacement(state)) return true;
  // The Tablet last: it reads a whole score.
  return previewInvert(state).score != null;
}

export function allStones(state: GameState): Stone[] {
  return [
    ...state.bag,
    ...state.hand,
    ...state.discard,
    ...state.board.filter((stone): stone is Stone => stone != null && !stone.spectral),
    ...state.ashes,
  ];
}

/**
 * Points a stone may be placed on now. With `handIndex`, the points that stone may enter, by the
 * color rules too; without one, every point that is open at all.
 */
export function placementTargets(state: GameState, handIndex?: number): number[] {
  if (state.phase !== 'playing') return [];
  const freeOnly = state.actions <= 0 && (handIndex == null || !compassPlacement(state, handIndex));
  if (freeOnly && !state.memory.squareFree?.length) return [];
  const closed = closedNow(state);
  const stone = handIndex == null ? null : state.hand[handIndex];
  if (handIndex != null && !stone) return [];
  const ctx = stone ? entryContext(state) : null;
  const marked = lessonPlacements(state, handIndex);
  const open: number[] = [];
  for (let i = 0; i < state.board.length; i++) {
    if (state.depths && (mirrorBlocked(state,i) || (state.depths.id === 'chess' && !dark(state.depths,i)))) continue;
    if (freeOnly && !squarePlacement(state, i)) continue;
    if (state.board[i] || closed.has(i) || (marked && !marked.includes(i))) continue;
    if (stone && ctx && (springBlocked(state, stone, i) || spatialBlock(state, i, stone, false)
        || entryBlock(ctx, arrival(state, stone, i), i))) continue;
    open.push(i);
  }
  return open;
}

/** Keep permanent bonuses separate so that The Hollow can silence them without erasing them. */
function grow(state: GameState, id: RelicId, amount: number): GameState {
  if (!amount || !state.relics.includes(id)) return state;
  return { ...state, relicGrowth: { ...state.relicGrowth, [id]: (state.relicGrowth?.[id] ?? 0) + amount * copies(state.relics, id) } };
}

/** What an action grew for good, relic by relic in the order they are held: for the reckoning to show. */
function relicsGrown(before: GameState, after: GameState): RelicGain[] {
  return [...new Set(after.relics)].flatMap((relic) => {
    const total = after.relicGrowth?.[relic] ?? 0;
    const amount = total - (before.relicGrowth?.[relic] ?? 0);
    return amount ? [{ relic, amount, total }] : [];
  });
}

function interestOn(state: GameState, earned: number): GameState {
  if (!earned || !state.relics.includes('compound-interest')) return state;
  const remainder = (state.interestRemainder ?? 0) + earned % 10;
  const tens = Math.floor(earned / 10) + Math.floor(remainder / 10);
  return grow({ ...state, interestRemainder: remainder % 10 }, 'compound-interest', tens * 5);
}

function opposite(state: GameState, from: number, to: number): boolean {
  const points = boardNow(state).points;
  const a = points[from], b = points[to];
  return a.ring >= 0 && a.ring === b.ring && Math.abs(a.slot - b.slot) === 4;
}

/** Like gliding, flight is passive. The Closed Eye can spend the bonus, but not the reach. */
function canFly(state: GameState): boolean {
  return rackNow(state).includes('the-winged-sandals') && !suppressionOfState(state).relics
    && allStones(state).length <= FLIGHT_LIMIT;
}

/** Flight takes precedence over other ways of reaching the same distant point. */
function isFlight(state: GameState, from: number, to: number): boolean {
  return !state.board[to] && canFly(state) && !areAdjacent(from, to, boardNow(state));
}

// An Emerald connects its open neighbors through its occupied point.
function pivots(state: GameState, from: number): number[] {
  const geometry = boardNow(state);
  const measure = measureOf(state);
  const targets = new Set<number>();
  for (const via of geometry.neighbors[from]) {
    const pivot = state.board[via];
    if (!pivot || inactivePoints(measure).includes(via) || !hasEnhancement(pivot, 'emerald') || isSevered(measure, from, via)) continue;
    if (!hasEnhancement(pivot, 'hematite') && (measure?.dormant.includes(via)
        || (suppressionFor(measure).inscriptions && !activeCut(state, via, 'sanctuary')))) continue;
    for (const to of geometry.neighbors[via]) {
      if (!state.board[to] && !isSevered(measure, via, to) && !isSevered(measure, from, to)) targets.add(to);
    }
  }
  return [...targets];
}

function passage(state: GameState, from: number, to: number): RelicId | null {
  if (state.board[to] || hub(state, from, to) || areAdjacent(from, to, boardNow(state)) || wormholeOf(state, from) === to || pivots(state, from).includes(to)) return null;
  const relics = activeRelics(state);
  const geometry = boardNow(state);
  if (relics.includes('secret-passage') && opposite(state, from, to)) return 'secret-passage';
  if (relics.includes('springboard') && geometry.millsAt[from].some(id => {
    const [a, middle, b] = geometry.mills[id];
    return !!state.board[middle] && !inactivePoints(measureOf(state)).includes(middle) && ((a === from && b === to) || (b === from && a === to))
      && !isSevered(measureOf(state), from, middle) && !isSevered(measureOf(state), middle, to);
  })) return 'springboard';
  return copies(relics, 'ferryman') > (state.memory.crossingSpentUses ?? Number(!!state.memory.crossingSpent)) ? 'ferryman' : null;
}

/**
 * The point a Wormhole joins this one to, or null. Both ends must be active.
 */
export function wormholeOf(state: Pick<GameState, 'wormholes' | 'engravings' | 'challenge'>, pos: number): number | null {
  const measure = state.challenge?.measure;
  if (!state.wormholes?.length || suppressionFor(measure ?? null).engravings || measure?.dormant.includes(pos)) return null;
  const inactive = inactivePoints(measure);
  if (inactive.includes(pos)) return null;
  for (const [a, b] of state.wormholes) {
    const other = a === pos ? b : b === pos ? a : null;
    if (other == null || measure?.dormant.includes(other) || inactive.includes(other)) continue;
    if (state.engravings[pos]?.includes('wormhole') && state.engravings[other]?.includes('wormhole')) return other;
  }
  return null;
}

/** Points that may take the second end of a paired engraving first cut at `pos`: any other point with no engraving. */
export function wormholeSeats(state: Pick<GameState, 'engravings'>, pos: number): number[] {
  return state.engravings.flatMap((marks, other) => (other !== pos && marks.length === 0 ? [other] : []));
}

/**
 * What each Looking Glass shows on this board: on an empty glass point, the stone on the point opposite
 * it, in its color and base value, with no nature and no inscriptions. A ghost or another reflection is
 * no stone to reflect. Under The Unwritten every glass is dark, and so is a glass on a closed point or
 * under Dormancy: its engraving is inactive, and no line forms through it. A glass whose source stone
 * sleeps still shows it.
 */
export function reflectionsOn(
  state: Pick<GameState, 'engravings' | 'boardId' | 'challenge' | 'depths'>,
  board: readonly (Stone | null)[],
): { pos: number; from: number; stone: Stone }[] {
  if (!state.engravings.some((marks) => marks.includes('looking-glass'))) return [];
  const measure = state.challenge?.measure ?? null;
  if (suppressionFor(measure).engravings) return [];
  const closed = closedPoints(measure, board);
  for (const i of state.depths?.closed ?? []) closed.add(i);
  const dormant = measure?.dormant ?? [];
  const opposite = state.depths ? inversionOf(boardNow(state)) : oppositeOf(state.boardId);
  const shown: { pos: number; from: number; stone: Stone }[] = [];
  state.engravings.forEach((marks, pos) => {
    if (!marks.includes('looking-glass') || board[pos] || closed.has(pos) || dormant.includes(pos)) return;
    const from = opposite[pos];
    const source = from == null || from === pos ? null : board[from];
    if (!source || source.spectral || closed.has(from)) return;
    shown.push({
      pos,
      from,
      stone: { id: `glass-${pos}`, spectral: true, reflection: true, reflects: source.id, type: 'ordinary', color: source.color, baseValue: source.baseValue },
    });
  });
  return shown;
}

/** The board as the scorer reads it: each Looking Glass shows its reflection. */
export function withReflections(state: GameState, board: readonly (Stone | null)[]): (Stone | null)[] {
  const shown = reflectionsOn(state, board);
  if (!shown.length) return board as (Stone | null)[];
  const next = board.slice();
  for (const entry of shown) next[entry.pos] = entry.stone;
  return next;
}

/** All the scorer reads: the reflections, and in The Silver Divide each stone again on the other side. */
function scoredBoard(state: GameState, board: readonly (Stone | null)[]): (Stone | null)[] {
  const shown = withReflections(state, board);
  return state.depths?.id === 'mirror' ? mirrorBoard(state, shown) : shown;
}

// Movement abilities answer at the point the stone leaves, before any new face is borrowed.
function activeNature(state: GameState, pos: number, nature: 'trickster' | 'phantom' | 'void' | 'geode'): boolean {
  const stone = state.board[pos];
  if (!stone || inactivePoints(measureOf(state)).includes(pos) || intrinsicOf(stone) !== nature) return false;
  if (hasEnhancement(stone, 'hematite')) return true;
  if (measureOf(state)?.dormant.includes(pos)) return false;
  const rules = suppressionOfState(state);
  return (!rules.innate && rules.pale !== nature) || activeCut(state, pos, 'sanctuary');
}

function phantomGhost(state: GameState, stone: Stone, from: number): Stone {
  return {
    ghostActions: 1 + 2 * copies(activeRelics(state), 'haunted-ground'),
    id: `ghost-${stone.id}-${from}`, spectral: true,
    color: stone.color, baseValue: stone.baseValue, type: stone.type,
    ...(stone.enhancements ? { enhancements: stone.enhancements.slice() } : {}),
  };
}

function movedBoard(state: GameState, from: number, to: number): GameState['board'] {
  const board = state.board.slice();
  const stone = board[from]!;
  board[from] = board[to];
  board[to] = stone;
  if (!board[from] && activeNature(state, from, 'phantom')) {
    board[from] = phantomGhost(state, stone, from);
  }
  return board;
}

// A later ghost from the same point reuses the ID, but starts with fresh Jasper history.
function forgetGhosts(state: GameState, ids: string[]): GameState {
  if (!ids.length || !state.memory.jasper.length) return state;
  const jasper = state.memory.jasper.filter(key => !ids.some(id => key.startsWith(id + ':')));
  return { ...state, memory: { ...state.memory, jasper } };
}

/** Age only ghosts that were present before this action. A new ghost keeps its full duration. */
function fadeGhosts(previous: GameState, next: GameState): GameState {
  if (!previous.board.some(stone => stone?.spectral)) return next;
  const expired: string[] = [];
  const board = next.board.map((stone, pos) => {
    if (!stone?.spectral || stone.chalk || !previous.board[pos]?.spectral) return stone;
    const remaining = (stone.ghostActions ?? 1) - 1;
    if (remaining > 0) return { ...stone, ghostActions: remaining };
    expired.push(stone.id);
    return null;
  });
  return forgetGhosts({ ...next, board, completedMills: standing(next, board) }, expired);
}

/** A step the table forecasts before it is made: a placement, a slide, The Lodestone's exchange or a step of The Procession. */
export type ForecastStep =
  | { kind: 'virtue'; pick: VirtuePick; to: number }
  | { kind: 'chalk'; to: number }
  | { kind: 'place'; hand: number; to: number }
  | { kind: 'exchange'; hand: number; to: number }
  | { kind: 'move'; from: number; to: number; free?: boolean }
  | { kind: 'procession'; step: ProcessionStep };

/**
 * How many points The Vanishing would seal after a step whose preview scored `score`, read on the board
 * the Measure will be handed: the step's own board once Embers and returning stones have left it and the
 * older ghosts have faded, as `commit` leaves it. Read only, and nothing is drawn.
 */
export function previewVanishing(state: GameState, step: ForecastStep, score: ActionScore): number {
  if (step.kind === 'virtue') {
    if (step.pick.relic === 'still-point') return 0;
    const plan = virtuePlan(state, step.pick, step.to);
    if (!plan) return 0;
    const staged = step.pick.relic === 'picos-chameleon' || step.pick.relic === 'camera-obscura' ?
      { ...plan.game, memory: { ...plan.game.memory, compassStone: step.pick.stoneId } } : plan.game;
    return previewVanishing(staged, { kind: 'place', hand: plan.index, to: step.to }, score);
  }
  if (step.kind === 'place' && state.hand[step.hand]) state = turnedFor(state, state.hand[step.hand], step.to);
  else if (step.kind === 'exchange' && state.hand[step.hand]) state = turnedFor(state, state.hand[step.hand], step.to);
  const measure = measureOf(state);
  if (!suppressionFor(measure).vanishing || score.mills.length === 0) return 0;
  let board: (Stone | null)[];
  if (step.kind === 'chalk') {
    board = state.board.slice();
    board[step.to] = nextChalk(state);
  } else if (step.kind === 'place') {
    board = state.board.slice();
    board[step.to] = state.hand[step.hand] ?? null;
  } else if (step.kind === 'exchange') board = exchanged(state, step.hand, step.to).board;
  else if (step.kind === 'move') board = movedBoard(state, step.from, step.to);
  else board = processionBoard(state, step.step);
  const leaving = new Set([...score.removed, ...score.returned, ...(score.fadedGhosts ?? [])]);
  const left = arrivals(state, board).map((stone, pos) =>
    stone && (leaving.has(stone.id) || chalkScored(state, score, pos, stone)) ? null : stone);
  const free = step.kind === 'chalk' || (step.kind === 'place' && freePlacement(state, step.hand, step.to))
    || (step.kind === 'move' && (step.free || freeSlide(state, step.from, step.to)));
  const final = free ? left : fadeGhosts(state, { ...state, board: left }).board;
  return vanishingSeals(measure, playGeometry(state), final, score);
}

export function moveTargets(state: GameState, from: number): number[] {
  const step = lessonStep(state);
  if (step && (step.kind !== 'move' || step.from !== from)) return [];
  return moveReach(state, from).filter(pos => !mirrorBlocked(state,pos,from) && (!step || pos === step.to) && !moveEntryBlock(state, from, pos));
}

/**
 * Every point the stone at `from` could move to before the color rules are read: its open neighbors
 * (a Trickster's swaps among them), flights, glides, a Wormhole's other end and the passage relics' far
 * points. `moveTargets` keeps those the color rules allow; the board explains the rest.
 */
export function moveReach(state: GameState, from: number): number[] {
  if (state.phase !== 'playing' || state.depths?.closed.includes(from)) return [];
  if (from < 0 || from >= state.board.length || !state.board[from]) return [];
  const measure = measureOf(state);
  if (moveBlock(state, from)) return [];
  const closed = closedNow(state);
  const stone = state.board[from]!;
  if (stone.spectral) return [];
  if (state.actions <= 0 && !state.memory.freeSlides) {
    const other = wormholeOf(state, from);
    return other != null && !closed.has(other) && freeWormhole(state, from, other) ? [other] : [];
  }
  const swaps = state.actions > 0 && (activeNature(state, from, 'trickster') || state.memory.understudies?.includes(stone.id));
  const near = boardNow(state).neighbors[from].filter((pos) => (
    (!state.board[pos] || (swaps && !state.board[pos]?.spectral && !isBound(measure, pos))) &&
    !closed.has(pos) && !isSevered(measure, from, pos)
  ));
  const far = glides(state, from);
  for (const to of pivots(state, from)) if (!closed.has(to) && !far.includes(to)) far.push(to);
  // A Wormhole joins its two points as a groove would, however far apart they are.
  const tunnel = wormholeOf(state, from);
  if (tunnel != null && !state.board[tunnel] && !closed.has(tunnel) && !far.includes(tunnel)) far.push(tunnel);
  const flying = canFly(state);
  for (let pos = 0; pos < state.board.length; pos++) {
    const reachable = flying ? !state.board[pos] : hub(state, from, pos);
    if (reachable && !closed.has(pos) && !far.includes(pos) && !isSevered(measure, from, pos)) far.push(pos);
  }
  const rack = rackNow(state);
  if (rack.includes('springboard') || rack.includes('secret-passage') || (copies(rack, 'ferryman') > (state.memory.crossingSpentUses ?? Number(!!state.memory.crossingSpent)))) {
    for (let pos = 0; pos < state.board.length; pos++) {
      if (!closed.has(pos) && !far.includes(pos) && passage(state, from, pos) && !isSevered(measure, from, pos)) far.push(pos);
    }
  }
  return [...near, ...far.filter((pos) => !near.includes(pos))];
}

/** The points of the stone at `from`'s reach that a color rule refuses, each with the rule's reason: what the board explains. */
export function moveRefusals(state: GameState, from: number): { pos: number; text: string }[] {
  return moveReach(state, from).flatMap((pos) => {
    const block = moveEntryBlock(state, from, pos);
    return block ? [{ pos, text: block.text }] : [];
  });
}

/** A Void glides; with The Wanderer's Staff every stone does. Silenced natures and relics do not. */
export function canGlide(state: GameState, from: number): boolean {
  const stone = state.board[from];
  if (!stone || inactivePoints(measureOf(state)).includes(from)) return false;
  if (!suppressionOfState(state).relics && hasRelic(rackNow(state), 'traveler')) return true;
  return activeNature(state, from, 'void');
}

/**
 * Points a gliding stone reaches beyond its neighbors: straight along a line through it, over empty
 * open points, one connection at a time, never across a severed one. A point's own entry rules
 * (Color Lock, Discord) are not read here: `moveTargets` reads them, and the board explains them.
 */
export function glides(state: GameState, from: number): number[] {
  if (!canGlide(state, from)) return [];
  const geometry = boardNow(state);
  const measure = measureOf(state);
  const closed = closedNow(state);
  const reached: number[] = [];
  for (const id of geometry.millsAt[from] ?? []) {
    const line = geometry.id === 'firmament' ? [...geometry.mills[id]] : [...geometry.mills[id]].sort((a, b) => geometry.points[a].x - geometry.points[b].x || geometry.points[a].y - geometry.points[b].y);
    const at = line.indexOf(from);
    for (const step of [-1, 1]) {
      let previous = from;
      for (let index = at + step, hops = 1; index >= 0 && index < line.length; index += step, hops++) {
        const pos = line[index];
        if (state.board[pos] || closed.has(pos)) break;
        if (!areAdjacent(previous, pos, geometry) || isSevered(measure, previous, pos)) break;
        if (hops >= 2 && !reached.includes(pos)) reached.push(pos);
        previous = pos;
      }
    }
  }
  return reached;
}

/** Why a stone cannot move, for the board's explanations. Null when it can. */
export function moveBlock(state: GameState, from: number): 'fixed' | 'bound' | 'sealed' | null {
  const measure = measureOf(state);
  if (inactivePoints(measure).includes(from)) return 'sealed';
  if (suppressionFor(measure).fixed) return 'fixed';
  if (isBound(measure, from)) return 'bound';
  return null;
}

// A stone returned to the hand temporarily fills an extra slot. Use it up
// before drawing again after a placement or a sacrifice.
function overfullHand(state: GameState): boolean {
  const { springUsed, used } = state.memory;
  return state.hand.length > handSize(state) &&
    !!(springUsed || used?.includes('still-point') || used?.includes('the-retort') || used?.includes('the-pelican') || used?.includes('the-wax-seal') || used?.includes('the-circlet') || used?.includes('the-compass'));
}

export function previewPlace(state: GameState, handIndex: number, pos: number): ActionScore | null {
  if (!canPlace(state, handIndex, pos)) return null;
  const stone = state.hand[handIndex];
  const board = placeWithCopy(state,stone,pos);
  const hand = state.hand.filter((_, index) => index !== handIndex);
  const settled = turnedFor(state, stone, pos);
  const query = scoreQuery(settled, board, 'place', stone.id, hand, pos);
  return evaluateTransition(freePlacement(state, handIndex, pos) ? offTheClock(query) : inked(settled, query));
}

export function previewMove(state: GameState, from: number, to: number): ActionScore | null {
  if (!canMove(state, from, to)) return null;
  const stone = state.board[from];
  if (!stone) return null;
  const board = movedBoard(state, from, to);
  const query = scoreQuery(state, board, 'move', stone.id, state.hand, to, from);
  if (isFlight(state, from, to)) query.flying = true;
  return evaluateTransition(freeSlide(state, from, to) ? offTheClock(query) : inked(state, query));
}

/**
 * The relics that would answer an action beyond its points: with more actions (Backstage,
 * Blue Moon, the Threefold Pact, the relics that answer a step, The Accompanist), or by
 * growing for the rest of the Attempt. Read from `result`, the same action resolved on a copy exactly
 * as it would be played, so the rack never foretells an answer the rules will not give. The draw stays
 * concealed: under the Prism a placement's grant can fall on the stone drawn, so The Accompanist is
 * foretold only when a stone kept in hand could take it.
 */
export function answeringRelics(state: GameState, result: ActionResult): RelicId[] {
  if (!result.ok || !result.score || !result.motion) return [];
  const ids = [...(result.extraActions ?? []).map((bonus) => bonus.relic), ...(result.relicGrowth ?? []).map((gain) => gain.relic)];
  if (result.circlet) ids.push('the-circlet');
  if (result.compass || result.motion.compass) ids.push('the-compass');
  if (result.motion.placementRelic) ids.push(result.motion.placementRelic);
  if (result.geodes?.some(g => g.gift)) ids.push('divining-rod');
  if (result.score.aftermath.equilibriumActive) ids.push('equilibrium');
  if (result.accompanied) {
    const motion = result.motion;
    const kept = motion.kind === 'place' ? state.hand.filter((stone) => stone.id !== motion.stoneId) : null;
    if (!kept || instrumentHelped(state, result.score, settleInstrument(state, result.score, motion, kept))) ids.push('the-accompanist');
  }
  return [...new Set(ids)];
}

export function placeStone(state: GameState, handIndex: number, pos: number): ActionResult {
  return placeFrom(state, handIndex, pos);
}

function placeFrom(state: GameState, handIndex: number, pos: number, source?: VirtueKey, fromBag = false): ActionResult {
  if (state.phase !== 'playing') return fail(state, 'not-playing');
  const gifted = source === 'picos-chameleon' || source === 'camera-obscura';
  const compass = !gifted && !fromBag && compassPlacement(state, handIndex);
  const square = !gifted && !compass && source !== 'trestle' && squarePlacement(state, pos);
  const free = gifted || compass || square;
  if (state.actions <= 0 && !free) return fail(state, 'no-actions');
  if (!Number.isInteger(handIndex) || handIndex < 0 || handIndex >= state.hand.length) return fail(state, 'bad-hand');
  if (!Number.isInteger(pos) || pos < 0 || pos >= state.board.length || state.board[pos]) return fail(state, 'occupied');
  if (closedNow(state).has(pos)) return fail(state, 'sealed');
  const blocked = placeBlock(state, handIndex, pos);
  if (blocked) return fail(state, blocked.kind);

  const stone = state.hand[handIndex];
  const board = placeWithCopy(state,stone,pos);
  const unplayed = state.hand.filter((_, index) => index !== handIndex);
  const hand = state.hand.slice();
  let bag = state.bag;
  if (!fromBag && bag.length > 0 && !overfullHand(state)) {
    hand[handIndex] = bag[0];
    bag = bag.slice(1);
  } else {
    hand.splice(handIndex, 1);
  }
  const settled = turnedFor(state, stone, pos);
  const turned = turnBetween(state, settled);
  let ready = settled;
  if (compass) ready = { ...ready, memory: { ...ready.memory, compassStone: undefined } };
  if (square) {
    const squareFree = ready.memory.squareFree!.slice();
    squareFree.splice(squareFree.indexOf(boardNow(state).points[pos].ring), 1);
    ready = { ...ready, memory: { ...ready.memory, squareFree } };
  }
  const placementRelic = source ?? (square ? 'carpenters-square' : undefined);
  return commit(ready, board, hand, bag, state.discard, unplayed, {
    kind: 'place',
    stoneId: stone.id,
    to: pos,
    ...(turned ? { turned } : {}),
    ...(compass ? { compass: true } : {}),
    ...(placementRelic ? { placementRelic } : {}),
  }, free ? { cost: 0, free: true } : {});
}

export type VirtueKey = 'camera-obscura' | 'still-point' | 'picos-chameleon' | 'trestle' | 'last-tessera';
export interface VirtuePick {
  relic: VirtueKey;
  stoneId?: string;
  color?: OrdinaryColor;
  nature?: IntrinsicId;
}

export function picoUses(state: GameState): number {
  const active = activeRelics(state);
  if (!active.includes('picos-chameleon')) return 0;
  const limit = active.includes('the-bestiary') && !suppressionOfState(state).relicsOnce ? 2 : 1;
  return Math.max(0, limit - (state.memory.picoUsed?.length ?? 0));
}

export function virtueStones(state: GameState, relic: VirtueKey): Stone[] {
  if (state.phase !== 'playing') return [];
  if (relic === 'picos-chameleon') {
    if (!picoUses(state)) return [];
    return [...state.hand, ...state.bag].filter(s => (s.chimera || intrinsicOf(s) === 'chimera') &&
      !s.borrowed && !state.memory.picoUsed?.includes(s.id));
  }
  if (!relicReady(state, relic)) return [];
  if (relic === 'camera-obscura') return state.completedMills.length ? state.bag.filter(s => isOrdinaryColor(s.color)) : [];
  if (relic === 'still-point') return state.completedMills.length ? [...state.hand, ...state.bag].filter(s => intrinsicOf(s) === 'eternal' && !s.borrowed) : [];
  if (relic === 'trestle') return state.actions > 0 && state.completedMills.length >= 2 ? state.bag : [];
  return state.hand.filter(s => isOrdinaryColor(s.color) && !s.borrowed);
}

// A bag placement borrows a hand slot only while checking entry and scoring.
// Its hand bonuses see the original hand, and it never takes a second stone.
function virtuePlan(state: GameState, pick: VirtuePick, pos: number) {
  const { relic, stoneId, color, nature } = pick;
  const stone = virtueStones(state, relic).find(s => s.id === stoneId);
  if (!stone || !Number.isInteger(pos) || !boardNow(state).points[pos] || (relic !== 'still-point' && state.board[pos])) return;
  const fromBag = state.bag.includes(stone);
  const index = fromBag ? state.hand.length : state.hand.indexOf(stone);
  const hand = state.hand.slice();
  const bag = fromBag ? state.bag.filter(s => s !== stone) : state.bag;
  let memory = state.memory;
  const plan = (changed: Stone) => {
    hand[index] = changed;
    let next = memory;
    if (changed.color !== stone.color && !memory.transmuted?.some(e => e.id === stone.id)) {
      next = { ...next, transmuted: [...(memory.transmuted ?? []), { id: stone.id, color: stone.color }] };
    }
    return { game: { ...state, hand, bag, memory: next }, index, fromBag };
  };
  if (relic === 'picos-chameleon') {
    if (!color || !COLORS.includes(color) || !nature || !WONDERS.includes(nature)) return;
    memory = { ...memory, picoUsed: [...(memory.picoUsed ?? []), stone.id] };
    const p = plan({ ...stone, color, intrinsic: nature, rarity: rarityOf('chimera'), chimera: true });
    if (!closedNow(p.game).has(pos) && !placeBlock(p.game, index, pos)) return p;
    return;
  }
  memory = useRelic(memory, relic);
  if (relic === 'camera-obscura') {
    const geometry = playGeometry(state);
    if (!standingLineColors(state).some(line => {
      const opposite = oppositeMill(geometry, line.millId);
      return line.color === stone.color && opposite != null && geometry.mills[opposite].includes(pos);
    })) return;
    const p = plan(stone);
    if (!closedNow(p.game).has(pos) && !placeBlock(p.game, index, pos)) return p;
    return;
  }
  if (relic === 'still-point') {
    const target = state.board[pos];
    if (!target || target.spectral || moveBlock(state, pos) || closedNow(state).has(pos) ||
        !state.completedMills.some(id => playGeometry(state).mills[id]?.includes(pos))) return;
    const incoming = { ...stone, color: target.color };
    const vacated = state.board.slice();
    vacated[pos] = null;
    if (springBlocked(state, incoming, pos) || spatialBlock(state, pos, incoming, false, state.board, false) ||
        entryBlock(entryContext(state, vacated), arrival(state, incoming, pos), pos)) return;
    return plan(incoming);
  }
  if (relic === 'trestle') {
    const p = plan(stone);
    if (previewPlace(p.game, index, pos)?.mills.some(m => m.formation === 'bridge')) return p;
    return;
  }
  const geo = boardNow(state);
  const ring = geo.points[pos].ring;
  const sides = geo.rings[ring];
  if (!sides || state.ringsAwarded[ring] || sides.some(id => geo.mills[id].some(i => i !== pos && !state.board[i]))) return;
  for (const tint of COLORS) {
    if (tint === stone.color) continue;
    const p = plan({ ...stone, color: tint });
    if (previewPlace(p.game, index, pos)?.achievements.some(a => a.id === 'perfect-ring' && a.ring === ring)) return p;
  }
}

export function virtueTargets(state: GameState, pick: VirtuePick): number[] {
  if (!pick.stoneId) return [];
  return state.board.flatMap((_, pos) => virtuePlan(state, pick, pos) ? [pos] : []);
}

export function placeVirtue(state: GameState, pick: VirtuePick, pos: number): ActionResult {
  const p = virtuePlan(state, pick, pos);
  if (!p) return fail(state, 'invalid-placement');
  if (pick.relic === 'still-point') {
    const { next, incoming, outgoing } = substituted(p, pos);
    return { ok: true, ...conclude(next), snapshot: capture(next), score: emptyScore(),
      motion: { kind: 'exchange', stoneId: incoming.id, to: pos, partnerId: outgoing.id, partnerFrom: pos, placementRelic: pick.relic } };
  }
  return placeFrom(p.game, p.index, pos, pick.relic, p.fromBag);
}

/** The Still Point: a substitution, not a placement. Neither the clock nor the rings turn. */
function substituted({ game, index }: NonNullable<ReturnType<typeof virtuePlan>>, pos: number) {
  const { board, hand, incoming, outgoing } = exchanged(game, index, pos);
  // A grant ends when its stone leaves the hand, and before the lines are read again.
  const kept = (id: string) => id !== incoming.id;
  game = {
    ...game,
    memory: { ...game.memory, brushed: game.memory.brushed?.filter(kept) },
    instrument: { ...game.instrument, wilds: game.instrument.wilds.filter(kept) },
  };
  board[pos] = arrival(game, incoming, pos);
  const tenure = game.memory.tenure.slice();
  tenure[pos] = 1;
  const memory = { ...game.memory, tenure };
  // As after any other action, the choice for a copy goes with its model, or once it has been used.
  if (memory.copyFrom === pos || board[pos]?.borrowed) memory.copyFrom = undefined;
  const next = checkAxle(spendRelicTriggers({ ...game, hand, board, memory, completedMills: standing(game, board) }, ['still-point']));
  return { next, incoming, outgoing };
}

function hasVirtuePlacement(state: GameState): boolean {
  if (state.relics.includes('picos-chameleon')) {
    for (const s of virtueStones(state, 'picos-chameleon')) for (const color of COLORS) {
      if (virtueTargets(state, { relic: 'picos-chameleon', stoneId: s.id, color, nature: 'gold' }).length) return true;
    }
  }
  for (const relic of ['last-tessera', 'trestle', 'camera-obscura', 'still-point'] as const) {
    if (!state.relics.includes(relic) || (relic === 'last-tessera' && state.actions <= 0 && !state.memory.squareFree?.length)) continue;
    for (const { id: stoneId } of virtueStones(state, relic)) for (const pos of virtueTargets(state, { relic, stoneId })) {
      if (relic !== 'still-point' || state.actions > 0) return true;
      // The Still Point scores nothing. With no actions left it helps only if a legal action can follow it.
      if (hasLegalAction(substituted(virtuePlan(state, { relic, stoneId }, pos)!, pos).next)) return true;
    }
  }
  return false;
}

export function moveStone(state: GameState, from: number, to: number): ActionResult {
  if (state.phase !== 'playing') return fail(state, 'not-playing');
  const step = lessonStep(state);
  if (step && (step.kind !== 'move' || step.from !== from || step.to !== to)) return fail(state, 'lesson');
  const free = freeSlide(state, from, to);
  if (state.actions <= 0 && !free) return fail(state, 'no-actions');
  if (!Number.isInteger(from) || !Number.isInteger(to) || from < 0 || from >= state.board.length || to < 0 || to >= state.board.length) {
    return fail(state, 'not-adjacent');
  }
  const stone = state.board[from];
  if (!stone) return fail(state, 'empty-origin');
  if (stone.spectral) return fail(state, 'bound');
  if (state.board[to] && !canMove(state, from, to)) return fail(state, 'occupied');
  const flying = isFlight(state, from, to);
  const gliding = glides(state, from).includes(to);
  // A Wormhole takes a stone only to an empty end. A stone on a neighboring end is swapped as any neighbor is.
  const tunnel = wormholeOf(state, from) === to && !state.board[to];
  if (!state.board[to] && !flying && !gliding && !tunnel && !hub(state, from, to)
      && !areAdjacent(from, to, boardNow(state)) && !pivots(state, from).includes(to) && !passage(state, from, to)) return fail(state, 'not-adjacent');
  if (state.depths?.closed.includes(from) || mirrorBlocked(state,to,from)) return fail(state,'occupied');
  const block = moveBlock(state, from);
  if (block) return fail(state, block);
  if (!gliding && !tunnel && isSevered(measureOf(state), from, to)) return fail(state, 'severed');
  if (closedNow(state).has(to)) return fail(state, 'sealed');
  const blocked = moveEntryBlock(state, from, to);
  if (blocked) return fail(state, blocked.kind);

  const board = movedBoard(state, from, to);
  // Spend the pair-specific use before an Undertow slide that can go anywhere.
  let ready = state;
  if (free) {
    const memory = { ...state.memory };
    if (freeWormhole(state, from, to)) {
      memory.usedWormholes = [...(memory.usedWormholes ?? []), Math.min(from, to)];
    } else {
      memory.freeSlides = (memory.freeSlides ?? 0) - 1;
    }
    ready = { ...state, memory };
  }
  return commit(ready, board, state.hand, state.bag, state.discard, state.hand, {
    kind: 'move',
    ...(flying ? { flying: true } : {}),
    stoneId: stone.id,
    from,
    to,
  }, free ? { cost: 0, free: true } : {});
}

export interface DiscardOptions {
  /** With The Curator and two or more stones in the bag: which of the top two to take. */
  pick?: number;
}

/**
 * The stones The Curator offers for a discard right now, top of the bag first: two when it is active
 * and the bag holds two or more, otherwise none. Reading it changes nothing. Only the Curator may
 * show what lies in the bag, and only these two stones.
 */
export function peekReplacements(state: GameState): Stone[] {
  if (state.phase !== 'playing' || state.actions <= 0 || state.bag.length < 2) return [];
  return lessonAllowsDiscard(state) ? curatorPair(state) : [];
}

function curatorPair(state: GameState): Stone[] {
  if (state.bag.length < 2 || !hasRelic(activeRelics(state), 'the-curator')) return [];
  return [state.bag[0], state.bag[1]];
}

function veilOf(state: GameState): OrdinaryColor | undefined {
  return activeRelics(state).includes('colorblind') ? state.memory.wildColor : undefined;
}

function colorWilds(state: GameState, board: readonly (Stone | null)[], hand: readonly Stone[]): string[] {
  const color = veilOf(state);
  return color ? [...board, ...hand].flatMap(stone => stone?.color === color ? [stone.id] : []) : [];
}

function brushWilds(state: GameState): readonly string[] {
  return !suppressionOfState(state).relics && rackNow(state).includes('the-limners-brush') ? state.memory.brushed ?? [] : [];
}

// The Prism and Brush grant wildness by identity. The Veil depends on the current color.
function grantedWilds(state: GameState): string[] {
  const ids = activeInstrument(state) ? state.instrument.wilds : [];
  return [...ids, ...brushWilds(state)];
}

export function temporaryWilds(state: GameState, board: readonly (Stone | null)[] = state.board): string[] {
  return [...new Set([...grantedWilds(state), ...colorWilds(state, board, state.hand)])];
}

/**
 * Discard a stone from the hand. Every discard resolves through `resolveDiscard`, in this order:
 *
 *   1. Legality: playing, an action left, a stone at `handIndex`, a stone in the bag. A refused
 *      discard returns the state untouched and draws no randomness.
 *   2. The replacement: the top of the bag; with The Curator and two or more stones, the one picked
 *      of the top two, the other going to the bottom of the bag.
 *   3. The cost: one action, or none for The Reed Basket's first discard of the Measure.
 *   4. The stone joins the discard pile and the Measure's discard history. Any temporary wildness on
 *      it ends, the Prism's and the Brush's alike.
 *   5. The replacement takes the same hand slot, once its own relics (step 7) have acted on it.
 *   6. The discarded stone's relics: Fool's Gold, The Scavenger, Glass House, The Tinker's Filings,
 *      The Painter (dyes the replacement on the Measure's first discard), The Pawnbroker.
 *   7. The replacement's relics: Foundling (+12 base, the Measure's first discard), The Inkwell
 *      (+5 base, permanent), The Limner's Brush (wild for now, unless it is wild already by its own
 *      nature or The Veil of Isis).
 *   8. Colors and refunds: The Kaleidoscope, once.
 *   9. Money is paid.
 *  10. Tenure ticks and the Measure settles (`steps` + 1: Instability turns), free discards included.
 *  11. The bag is replenished: The Phoenix (`afterDraw`).
 *  12. The Measure is kept or lost (`conclude`), after every refund.
 *
 * Nothing here can loop: The Reed Basket, The Kaleidoscope and The Phoenix fire once a Measure,
 * The Pawnbroker pays at most $4 a Measure, and every discard still needs an action left.
 */
export function discardStone(state: GameState, handIndex: number, options: DiscardOptions = {}): ActionResult {
  return resolveDiscard(state, handIndex, options);
}

/**
 * What a discard would do, resolved on a copy: the outcome, the state after it, and the actions left.
 * The interface reads it for the forecast and never shows the replacement unless The Curator does.
 */
export function previewDiscard(state: GameState, handIndex: number, options: DiscardOptions = {}): ActionResult | null {
  const result = resolveDiscard(state, handIndex, options);
  return result.ok ? result : null;
}

function resolveDiscard(state: GameState, handIndex: number, options: DiscardOptions): ActionResult {
  // 1. Legality.
  if (state.phase !== 'playing') return fail(state, 'not-playing');
  if (state.actions <= 0) return fail(state, 'no-actions');
  if (!lessonAllowsDiscard(state)) return fail(state, 'lesson');
  if (!Number.isInteger(handIndex) || handIndex < 0 || handIndex >= state.hand.length) return fail(state, 'bad-hand');
  if (state.bag.length === 0) return fail(state, 'bag-empty');
  const pick = options.pick ?? 0;
  if (pick !== 0 && pick !== 1) return fail(state, 'bad-pick');

  return discardBatch(state, [handIndex], [pick]);
}

// Each Prismatic can fill one missing color, even when several are selected.
function coversPocketColors(stones: readonly Stone[]): boolean {
  const missing = COLORS.filter(color => !stones.some(stone => stone.color === color));
  return missing.length <= stones.filter(stone => stone.color === 'prismatic').length;
}

export function pocketsReady(state: GameState): boolean {
  return state.phase === 'playing' && state.actions > 0 && state.bag.length >= 3 &&
    !lessonStep(state) && relicReady(state, 'three-pockets') && coversPocketColors(state.hand);
}

/** Each selected slot discards in order. All three share one step, including its final verdict. */
export function discardPockets(state: GameState, slots: readonly number[], picks: readonly number[] = []): ActionResult {
  if (!pocketsReady(state) || slots.length !== 3 || new Set(slots).size !== 3 ||
      slots.some(i => !Number.isInteger(i) || !state.hand[i]) || !coversPocketColors(slots.map(i => state.hand[i])) ||
      picks.length > 3 || picks.some(i => i !== 0 && i !== 1)) return fail(state, 'bad-target');
  return discardBatch(state, slots, picks);
}

/** The next pair offered during Three Pockets, without advancing the game or showing later draws. */
export function pocketOffer(state: GameState, picks: readonly number[]): Stone[] {
  if (!pocketsReady(state) || picks.length >= 3 || !activeRelics(state).includes('the-curator')) return [];
  let bag = state.bag;
  for (const pick of picks) bag = [...bag.slice(2), bag[1 - pick]];
  return bag.slice(0, 2);
}

function discardOne(state: GameState, handIndex: number, pick: number, first: boolean) {
  const relics = activeRelics(state);
  const rules = suppressionOfState(state);
  const discarded = state.hand[handIndex];
  const triggered: RelicId[] = [];
  // A discard is one of the Measure's actions: the offers the last step made (Magnetic, The
  // Self-Cutting Burin, The Great Work) end with it, as they do with any other action.
  let memory: RoundMemory = { ...state.memory, magnet: null, burin: null, transmute: [] };

  // 2. The replacement.
  const offer = curatorPair(state);
  let bag: Stone[];
  let replacement: Stone;
  if (offer.length === 2) {
    replacement = offer[pick];
    bag = [...state.bag.slice(2), offer[1 - pick]];
    triggered.push('the-curator');
  } else {
    replacement = state.bag[0];
    bag = state.bag.slice(1);
  }

  // 3. The cost.
  let cost = first ? 1 : 0;
  const waived = memory.wastebasketUses ?? Number(!!memory.wastebasket);
  if (first && copies(relics, 'the-wastebasket') > waived) {
    memory.wastebasketUses = waived + 1;
    cost = 0;
    memory.wastebasket = true;
    triggered.push('the-wastebasket');
  }
  let actions = state.actions - cost;

  // 4. The stone joins the pile and the history; temporary wildness on it ends.
  const discard = [...state.discard, discarded];
  const record: DiscardRecord = { id: discarded.id, color: discarded.color };
  const history = [...(memory.discards ?? []), record];
  memory.discards = history;
  // Record the value now, even if The Phoenix immediately empties the pile.
  // Only the payout counts as an activation under The Closed Eye.
  if (relics.includes('the-censer')) {
    // The bank is a future score, so it may exceed the inventory limit.
    const bank = toBig(memory.censer) + toBig(discarded.baseValue) + BigInt(DISCARD_VALUES.censer);
    memory.censer = bank > BigInt(Number.MAX_SAFE_INTEGER) ? String(bank) : Number(bank);
  }
  memory.reversed = false;
  memory.reversalUses = 0;
  memory.chalcedony = undefined;
  memory.spring = undefined;
  memory.springBlocks = undefined;
  // The Unfinished Work waits for the next action only: a discard forms no mill, so its chance passes.
  if (memory.unfinished?.length) memory.unfinished = [];
  memory.brushed = (memory.brushed ?? []).filter((id) => id !== discarded.id);
  const instrument = { ...state.instrument, wilds: state.instrument.wilds.filter((id) => id !== discarded.id) };

  // 6. The discarded stone: The Pawnbroker reads ownership, so silenced inscriptions still count.
  const money: ActionScore['money'] = [];
  if (relics.includes('fools-gold') && intrinsicOf(discarded) === 'gold') {
    money.push({ source: RELIC_DEFS['fools-gold'].name, amount: 3 * copies(relics, 'fools-gold'), relic: 'fools-gold', stoneId: discarded.id });
    triggered.push('fools-gold');
  }
  if (relics.includes('scavenger')) triggered.push('scavenger');
  if (state.firstMillScored && relics.includes('glass-house')) memory.shattered = true;
  if (relics.includes('scrap-metal') && enhancementsOf(discarded).length) {
    money.push({ source: RELIC_DEFS['scrap-metal'].name, amount: 2 * copies(relics, 'scrap-metal'), relic: 'scrap-metal', stoneId: discarded.id });
    triggered.push('scrap-metal');
  }
  if (relics.includes('painter') && history.length === 1 && discarded.color !== 'prismatic' && replacement.color !== 'prismatic') {
    record.dye = { from: replacement.color, to: discarded.color };
    replacement = { ...replacement, color: discarded.color };
    // A dye is for good: a stone The Great Work turned this Measure no longer goes back to its own color.
    if (memory.transmuted) memory.transmuted = memory.transmuted.filter((entry) => entry.id !== replacement.id);
    triggered.push('painter');
  }
  const pawned = memory.pawned ?? 0;
  if (hasRelic(relics, 'the-pawnbroker') && pawned < DISCARD_VALUES.pawnCap * copies(relics, 'the-pawnbroker')) {
    const worth = enhancementsOf(discarded).length > 0 ? DISCARD_VALUES.pawn : DISCARD_VALUES.pawnPlain;
    const amount = Math.min(worth * copies(relics, 'the-pawnbroker'), DISCARD_VALUES.pawnCap * copies(relics, 'the-pawnbroker') - pawned);
    memory.pawned = pawned + amount;
    money.push({ source: RELIC_DEFS['the-pawnbroker'].name, amount, relic: 'the-pawnbroker', stoneId: discarded.id });
    triggered.push('the-pawnbroker');
  }

  limitIncome(state.money, money);

  // 7. Grow the discarded stone before the Pelican can return it, then the replacement.
  const growth: ActionScore['rubyGains'] = [];
  if (history.length === 1 && relics.includes('pressed-flower')) {
    const amount = limitInventory(discarded.baseValue + 15 * copies(relics, 'pressed-flower')) - discarded.baseValue;
    discard[discard.length - 1] = { ...discarded, baseValue: discarded.baseValue + amount };
    growth.push({ stoneId: discarded.id, amount, label: RELIC_DEFS['pressed-flower'].name });
    triggered.push('pressed-flower');
  }
  if (relics.includes('foundling') && history.length === 1) {
    const amount = limitInventory(replacement.baseValue + 12 * copies(relics, 'foundling')) - replacement.baseValue;
    replacement = { ...replacement, baseValue: replacement.baseValue + amount };
    growth.push({ stoneId: replacement.id, amount, label: RELIC_DEFS.foundling.name });
    triggered.push('foundling');
  }
  if (hasRelic(relics, 'the-inkwell')) {
    const amount = limitInventory(replacement.baseValue + DISCARD_VALUES.inkwell * copies(relics, 'the-inkwell')) - replacement.baseValue;
    replacement = { ...replacement, baseValue: replacement.baseValue + amount };
    growth.push({ stoneId: replacement.id, amount, label: RELIC_DEFS['the-inkwell'].name });
    triggered.push('the-inkwell');
  }
  let wild = false;
  // A stone of The Veil of Isis's color is wild already, as a prismatic one is: the Brush adds nothing.
  const veiled = relics.includes('colorblind') && !!memory.wildColor && replacement.color === memory.wildColor;
  if (hasRelic(relics, 'the-limners-brush') && !veiled && !isWildStone(replacement, false, false, !rules.inscriptions)) {
    memory.brushed = [...memory.brushed, replacement.id];
    wild = true;
    triggered.push('the-limners-brush');
  }

  // 5. The replacement takes the discarded stone's slot (after its own relics, so the hand holds the grown stone).
  const hand = state.hand.slice();
  hand[handIndex] = replacement;
  // The discarded stone pays its original value before it comes back. It is
  // no longer in the pile when The Phoenix checks for stones to return.
  let pelican: DiscardOutcome['pelican'];
  const returnedBase = history.length === 1 && relics.includes('the-pelican')
    ? limitInventory(discard[discard.length - 1].baseValue * inventoryPower(2, copies(relics, 'the-pelican'))) : undefined;
  if (returnedBase != null) {
    discard.pop();
    record.returnedToHand = true;
    pelican = { before: discarded.baseValue, after: returnedBase };
    memory = useRelic(memory, 'the-pelican');
    hand.push({ ...discarded, baseValue: returnedBase });
    triggered.push('the-pelican');
  }

  // 8. Colors and refunds.
  const colors = COLORS.filter((color) => history.some((entry) => entry.color === color));
  let refund = 0;
  if (hasRelic(relics, 'the-kaleidoscope') && !memory.kaleidoscope && colors.length === 3) {
    refund = DISCARD_VALUES.kaleidoscope * copies(relics, 'the-kaleidoscope');
    actions += refund;
    memory.kaleidoscope = true;
    triggered.push('the-kaleidoscope');
  }

  // Resolve payment and growth per stone, leaving the clock and the Phoenix for the whole action.
  let next: GameState = {
    ...state,
    hand,
    bag,
    discard,
    actions,
    money: state.money + money.reduce((sum, gain) => sum + gain.amount, 0),
    instrument,
    memory,
  };
  if (relics.includes('scavenger')) next = grow(next, 'scavenger', 5);
  if (relics.includes('compound-interest')) next = interestOn(next, next.money - state.money);
  if (triggered.length) next = { ...next, affinity: observeDiscard(next.affinity, triggered) };
  const outcome: DiscardOutcome = {
    ...(pelican ? { pelican } : {}),
    stoneId: discarded.id,
    color: discarded.color,
    slot: handIndex,
    replacementId: replacement.id,
    ...(record.dye ? { dye: record.dye } : {}),
    cost,
    refund,
    money,
    base: discarded.baseValue,
    growth,
    wild,
    ...(offer.length === 2 ? { offer: offer.map((stone) => stone.id), chosen: pick } : {}),
    relics: triggered,
    colors,
    pile: discard.length,
  };
  return { next, outcome };
}

/** Count paid and refunded actions alike, including a whole batch of discards as one. */
function countQuietActions(memory: RoundMemory, score: ActionScore, relics: readonly RelicId[], extra: NonNullable<ActionResult['extraActions']>): RoundMemory {
  const count = copies(relics, 'unwound-watch');
  if (!count || memory.quietActions === 3) return memory;
  const quietActions = score.points > 0 ? 0 : (memory.quietActions ?? 0) + 1;
  if (quietActions === 3) extra.push({ relic: 'unwound-watch', count });
  return { ...memory, quietActions };
}

function discardBatch(state: GameState, slots: readonly number[], picks: readonly number[]): ActionResult {
  let next = state;
  const outcomes: DiscardOutcome[] = [];
  for (const [index, slot] of slots.entries()) {
    const step = discardOne(next, slot, picks[index] ?? 0, index === 0);
    next = step.next;
    outcomes.push(step.outcome);
  }
  const [outcome, ...additional] = outcomes;
  if (additional.length) {
    next.memory = useRelic(next.memory, 'three-pockets');
    outcome.relics.push('three-pockets');
  }
  next.memory = bumpTenure(state, { ...next.memory, actionNumber: (state.memory.actionNumber ?? 0) + 1 }, state.board, null);
  const measure = measureOf(state);
  if (measure) {
    const settled = settleMeasure(measure, playGeometry(state), next.board, null, true, { before: state.board, landed: state.board, discard: true });
    next.challenge = { ...state.challenge, measure: settled.challenge };
    if (closureShifted(measure, settled.challenge, next.board)) next = { ...next, completedMills: standing(next, next.board) };
  }
  const snapshot = capture(next);

  // Discards advance the Measure even when the Reed Basket refunds the cost.
  // A discard can be the action on which a ghost fades. Let the ordinary
  // replay scorer handle its partners, cuts, income and Sundial together.
  const canFade = activeRelics(state).includes('eurydices-farewell') &&
    state.board.some(s => s?.ghostActions === 1);
  const fading = canFade ? evaluateTransition({
    ...scoreQuery(state, state.board, 'place', null, next.hand, null),
    forced: [], money: state.money,
  }) : null;
  const score = fading?.farewell ? fading : emptyScore();
  if (score.farewell) {
    next = applyScore(next, score);
    next = settleDepartures(next, score);
    if (score.relics.includes('promissory-note')) next.memory = useRelic(next.memory, 'promissory-note');
    snapshot.score = next.score;
    next = rewardSurvivor(state, next);
  } else if (state.board.some(stone => stone && hasEnhancement(stone, 'amber'))) {
    score.aftermath.amber = amberGrowth(scoreQuery(state, state.board, 'place', null, next.hand, null));
    next = applyStoneGrowth(next, score);
  }

  const due = sundialDue(state);
  if (due && !score.farewell) {
    score.exact = due;
    score.points = publish(toBig(due));
    score.bonuses.push({ label: RELIC_DEFS.sundial.name, amount: score.points, exact: due, relic: 'sundial' });
    score.relics.push('sundial');
    if (state.memory.emberReady && activeRelics(state).includes('cold-ember')) {
      score.bonuses.push({ label: RELIC_DEFS['cold-ember'].name, amount: score.points, exact: due, relic: 'cold-ember' });
      score.exact = String(2n * toBig(due));
      score.points = publish(toBig(score.exact));
      score.relics.push('cold-ember');
    }
    if (state.memory.equilibriumActive && activeRelics(state).includes('equilibrium')) applyEquilibrium(score);
    // A discard leaves the board's scoring history intact. Amber already grew above.
    next = applyScore(next, score, true);
    snapshot.score = next.score;
    next = rewardSurvivor(state, next);
  }
  if (!state.memory.discards?.length && activeRelics(state).includes('cold-ember')) {
    next.memory = { ...next.memory, emberReady: true };
  }
  const relicGrowth = relicsGrown(state, next);

  const extraActions: NonNullable<ActionResult['extraActions']> = [];
  if (score.relics.includes('promissory-note')) extraActions.push({ relic: 'promissory-note', count: 1 });
  next.memory = countQuietActions(next.memory, score, activeRelics(state), extraActions);
  if (next.memory.running) next.memory = { ...next.memory, running: 0 };
  for (const bonus of extraActions) next.actions += bonus.count;
  snapshot.actions = next.actions;
  // 11. The bag is replenished.
  const risen = afterDraw(next, state.hand.length);
  next = risen.state;
  if (risen.phoenix) {
    outcome.relics = [...outcome.relics, 'the-phoenix'];
    next = { ...next, affinity: observeDiscard(next.affinity, ['the-phoenix']) };
  }

  // 12. Kept or lost, after every refund.
  next = spendRelicTriggers(next, [...outcomes.flatMap(item => item.relics), ...extraActions.map(b => b.relic), ...score.relics, ...relicGrowth.map(({ relic }) => relic)]);
  next = checkAxle(fadeGhosts(state, next));
  if (measure?.ash?.length) {
    const current = next.challenge.measure;
    next = { ...next, challenge: { ...next.challenge, measure: wetAsh(current, next.board, state.board, state.board, true) } };
  }
  next = afterDepthAction(state, next, score, true, false);
  const finished = conclude(next);
  const result: ActionResult = {
    ok: true,
    state: finished.state,
    outcome: finished.outcome,
    ...(finished.replayed ? { replayed: true } : {}),
    snapshot,
    motion: { kind: 'discard', stoneId: outcome.stoneId },
    score,
    discard: outcome,
    ...(extraActions.length ? { extraActions } : {}),
    ...(additional.length ? { additionalDiscards: additional } : {}),
    ...(risen.phoenix ? { phoenix: risen.phoenix } : {}),
    ...(relicGrowth.length ? { relicGrowth } : {}),
  };
  if (score.farewell && !finished.replayed && finished.outcome !== 'lose') {
    const offer = malachiteOffer(next, score, result, activeRelics(state));
    if (offer) result.investment = offer;
  }
  return result;
}

/**
 * The end of an action's draw. The Phoenix rises the first time in a Measure that the bag is empty
 * while the discard pile holds a stone: the pile is shuffled on a seeded stream of its own and
 * becomes the bag, each stone keeping its identity and gaining +5 base value for good. A hand the
 * action's own draw left short, finding the bag empty (The Sacrificial Altar's), then draws from it
 * as usual: back to the `held` stones it had before the action, never past its size.
 */
function afterDraw(state: GameState, held: number): { state: GameState; phoenix?: PhoenixRise } {
  if (state.bag.length > 0 || state.discard.length === 0) return { state };
  const used = state.memory.phoenixUses ?? Number(!!state.memory.phoenix);
  if (used >= copies(activeRelics(state), 'the-phoenix')) return { state };
  const amount = DISCARD_VALUES.phoenix;
  const grown = state.discard.map((stone) => ({ ...stone, baseValue: limitInventory(stone.baseValue + amount) }));
  const hand = state.hand.slice();
  const bag = deal(branch(state.rng, PHOENIX_STREAM, state.round, used), grown);
  while (hand.length < Math.min(held, handSize(state)) && bag.length > 0) hand.push(bag.shift() as Stone);
  return {
    state: {
      ...state,
      hand,
      bag,
      discard: [],
      memory: { ...state.memory, phoenixUses: used + 1, phoenix: true },
    },
    phoenix: { returned: grown.map((stone) => stone.id), amount },
  };
}

export function buyStock(state: GameState, offerIndex: number): ActionResult {
  if (state.phase !== 'shop' || !state.shop) return fail(state, 'bad-shop');
  const offer = state.shop.stock[offerIndex];
  if (!offer) return fail(state, 'bad-shop');
  if (offer.sold) return fail(state, 'sold');
  if (state.money < offer.price) return fail(state, 'funds');
  const minted = mintStone(state);
  const shop = cloneShop(state.shop);
  shop.stock[offerIndex] = { ...offer, sold: true };
  const paid = pay(state, offer.price);
  const affinity = invest(state.affinity, wareTags(state.shop, 'stock', offerIndex));
  const stone = inherit(state, {
    ...offer.stone,
    id: minted.id,
    baseValue: offer.stone.baseValue + (copies(state.relics, 'whetstone') * WHETSTONE_GROWTH),
    enhancements: offer.stone.enhancements ? [...offer.stone.enhancements] : undefined,
  });
  return {
    ok: true,
    state: {
      ...minted.state,
      money: paid.money,
      memory: paid.memory,
      shop,
      affinity,
      bag: [...minted.state.bag, stone],
      reserved: [stone.id],
    ...(state.relics.includes('tax-rebate') ? { tithes: { ...state.tithes, [stone.id]: offer.price } } : {}),
    },
  };
}

export function buyStone(state: GameState, offerIndex: number, stoneId: string): ActionResult {
  if (state.phase !== 'shop' || !state.shop) return fail(state, 'bad-shop');
  const offer = state.shop.stones[offerIndex];
  if (!offer) return fail(state, 'bad-shop');
  if (offer.sold) return fail(state, 'sold');
  const price = inscriptionPrice(offer.type);
  if (state.money < price) return fail(state, 'funds');
  const target = state.bag.find((stone) => stone.id === stoneId);
  if (!target) return fail(state, 'bad-hand');
  if (!repeatCut(offer.type) && hasEnhancement(target, offer.type)) return fail(state, 'already');

  const shop = cloneShop(state.shop);
  shop.stones[offerIndex] = { ...offer, sold: true };
  const paid = pay(state, price);
  const affinity = invest(state.affinity, wareTags(state.shop, 'stone', offerIndex));
  return {
    ok: true,
    state: remap(
      state,
      (stone) => (stone.id === stoneId ? cutStone(stone, offer.type, state.relics) : stone),
      { money: paid.money, memory: paid.memory, shop, affinity, reserved: [stoneId] },
    ),
  };
}

/**
 * Wormholes and Aqueducts both require a second, bare point. Only Wormholes allow movement.
 */
export function buyEngraving(state: GameState, offerIndex: number, pos: number, pair?: number): ActionResult {
  if (state.phase !== 'shop' || !state.shop) return fail(state, 'bad-shop');
  const offer = state.shop.engravings[offerIndex];
  if (!offer) return fail(state, 'bad-shop');
  if (offer.sold) return fail(state, 'sold');
  const price = ENGRAVING_DEFS[offer.id].price;
  if (state.money < price) return fail(state, 'funds');
  if (!Number.isInteger(pos) || pos < 0 || pos >= state.engravings.length) return fail(state, 'bad-pos');
  if (!canHostEngraving(state.boardId, pos, offer.id)) return fail(state, 'bad-pos');
  if (!repeatMark(offer.id) && state.engravings[pos].includes(offer.id)) return fail(state, 'engraved');
  const paired = pairedEngraving(offer.id);
  if (paired && (pair == null || !Number.isInteger(pair) || !wormholeSeats(state, pos).includes(pair))) return fail(state, 'bad-pos');

  const shop = cloneShop(state.shop);
  shop.engravings[offerIndex] = { ...offer, sold: true };
  const engravings = state.engravings.map((marks) => marks.slice());
  engravings[pos].push(offer.id);
  if (repeatMark(offer.id)) for (const id of state.relics) if (id === 'master-engraver') engravings[pos].push(offer.id);
  if (paired) engravings[pair as number] = [offer.id];
  const paid = pay(state, price);
  const affinity = invest(state.affinity, wareTags(state.shop, 'engraving', offerIndex));
  return {
    ok: true,
    state: {
      ...state, money: paid.money, memory: paid.memory, engravings, shop, affinity,
      ...(offer.id === 'aqueduct' ? { aqueducts: [...(state.aqueducts ?? []), [pos, pair as number] as [number, number]] } : {}),
      ...(offer.id === 'wormhole' ? { wormholes: [...(state.wormholes ?? []), [pos, pair as number] as [number, number]] } : {}),
    },
  };
}

/**
 * Buy the case's relic, or with `bonus` one of the relics an Omen earned, which stand apart from the
 * case and stay through restocks.
 */
function gift(state: GameState, rarity: 'common' | 'rare'): GameState {
  const displayed = workshopRelics(state);
  const rows = RELIC_IDS.filter(id => RELIC_DEFS[id].rarity === rarity &&
    (!RECEIPT_RELICS.includes(id) || state.pool?.relics.includes(id))).map(id => ({
    id, weight: 1, open: Number(!state.relics.includes(id) && !displayed.includes(id) && eligibleRelic(state, id)),
  }));
  if (!rows.some(row => row.open)) return state;
  return grantRelic(state, drawRelic(branch(state.rng, GIFT_STREAM, state.round), rows));
}

export function buyRelic(state: GameState, offerIndex: number, bonus = false): ActionResult {
  if (state.phase !== 'shop' || !state.shop) return fail(state, 'bad-shop');
  const offer = bonus ? state.shop.bonus?.[offerIndex] : state.shop.relics[offerIndex];
  if (!offer) return fail(state, 'bad-shop');
  if (offer.sold) return fail(state, 'sold');
  const price = relicPrice(offer.id, state.degree);
  if (state.money < price) return fail(state, 'funds');
  if (!canOwn(state.relics, offer.id)) return fail(state, 'relic-owned');

  const shop = cloneShop(state.shop);
  if (bonus) shop.bonus = (shop.bonus ?? []).map((entry, index) => (index === offerIndex ? { ...entry, sold: true } : entry));
  else shop.relics[offerIndex] = { ...offer, sold: true };
  const paid = pay(state, price);
  const affinity = invest(state.affinity, wareTags(state.shop, bonus ? 'bonus' : 'relic', offerIndex));
  let bought = grantRelic({
    ...state, money: paid.money, memory: paid.memory, shop, affinity,
  }, offer.id);
  if (RELIC_DEFS[offer.id].rarity === 'common') {
    for (const id of state.relics) if (id === 'cabinet') bought = gift(bought, 'common');
  }
  return { ok: true, state: bought };
}

/** The Copper Alembic's choice at a cull: which inscription of the culled stone to keep, and the stone it goes to. */
export interface CrucibleTransfer {
  inscription: StoneType;
  to: string;
}

/** Stones that may take the inscription The Copper Alembic saves from a cull: any other stone that lacks it. */
export function crucibleTargets(state: GameState, culledId: string, inscription: StoneType): string[] {
  if (!state.relics.includes('the-copper-crucible')) return [];
  const culled = allStones(state).find((stone) => stone.id === culledId);
  if (!culled || !enhancementsOf(culled).includes(inscription)) return [];
  return allStones(state).filter((stone) => stone.id !== culledId && !hasEnhancement(stone, inscription)).map((stone) => stone.id);
}

/**
 * The Copper Alembic's choice on the cull tray after a press. An inscription pressed becomes the one to
 * move, and the heir already chosen stays only while it can still take it, so the tray never promises a
 * transfer `buyService` would refuse. A stone pressed becomes the heir, or, pressed again, lets it go.
 */
export function chooseCrucible(
  state: GameState,
  culledId: string | null,
  choice: { inscription: StoneType | null; to: string | null },
  kind: 'type' | 'heir',
  value: string,
): { inscription: StoneType | null; to: string | null } {
  if (kind === 'heir') return { ...choice, to: choice.to === value ? null : value };
  const inscription = value as StoneType;
  const keeps = !!choice.to && !!culledId && crucibleTargets(state, culledId, inscription).includes(choice.to);
  return { inscription, to: keeps ? choice.to : null };
}

export function buyService(state: GameState, offerIndex: number, stoneId: string | null, color: Color | null, crucible?: CrucibleTransfer): ActionResult {
  if (state.phase !== 'shop' || !state.shop) return fail(state, 'bad-shop');
  const offer = state.shop.services[offerIndex];
  if (!offer) return fail(state, 'bad-shop');
  // Each service once a visit, however often the case is restocked.
  if (offer.sold || visitOf(state.shop).served.includes(offer.id)) return fail(state, 'sold');
  const price = servicePrice(state, offer.id);
  if (state.money < price) return fail(state, 'funds');
  const target = stoneId ? allStones(state).find((stone) => stone.id === stoneId) ?? null : null;
  if (offer.id !== 'carve' && !target) return fail(state, 'bad-hand');
  if (state.round === 1 && target && target.id === state.lesson?.workshop?.stone &&
      (offer.id === 'cull' || offer.id === 'dye')) return fail(state, 'lesson');
  if (offer.id === 'cull' && allStones(state).length <= MIN_BAG) return fail(state, 'bag-minimum');
  if ((offer.id === 'dye' || offer.id === 'carve') && color === 'prismatic') return fail(state, 'bad-hand');
  if (offer.id === 'dye' && (!color || color === target?.color)) return fail(state, 'same-color');
  if (offer.id === 'carve' && !color) return fail(state, 'bad-hand');
  if (crucible && (offer.id !== 'cull' || !target || !crucibleTargets(state, target.id, crucible.inscription).includes(crucible.to))) return fail(state, 'bad-target');

  const shop = cloneShop(state.shop);
  shop.services[offerIndex] = { ...offer, sold: true };
  const visit = visitOf(state.shop);
  shop.visit = { ...visit, served: [...visit.served, offer.id] };
  const freeCull = offer.id === 'cull' && state.relics.includes('devils-contract');
  const paid = pay(state, freeCull ? 0 : PRICES[offer.id], !freeCull);
  const affinity = invest(state.affinity, wareTags(state.shop, 'service', offerIndex));
  let next: GameState = { ...state, money: paid.money, memory: paid.memory, shop, affinity };
  if (offer.id === 'carve' && color) {
    const minted = mintStone(next);
    next = { ...minted.state, bag: [...minted.state.bag, inherit(state, ordinaryStone(minted.id, color))], reserved: [minted.id] };
  } else if (offer.id === 'cull' && target) {
    next = dropStone(next, target.id);
    next = livingWithout(next, target.id);
    // The Copper Alembic: one inscription of the culled stone passes to a stone that lacks it.
    if (crucible) {
      const heir = allStones(next).find((stone) => stone.id === crucible.to);
      if (heir) next = replaceStone(next, inscribe(heir, crucible.inscription));
    }
    const nature = intrinsicOf(target);
    const heirs = copies(state.relics, 'undertome');
    if (heirs && nature !== 'stone') next = giveNature(next, { relic: 'undertome', nature, count: heirs });
    next = grow(next, 'ashes-to-ashes', 15);
    const ransom = limitInventory(next.money + 7 * copies(state.relics, 'ransom')) - next.money;
    if (ransom) next = interestOn({ ...next, money: next.money + ransom }, ransom);
    const shares = butcherShares(target.baseValue, next.bag.length, state.relics);
    if (shares.length) {
      shop.services[offerIndex].butcher = next.bag.map((stone, i) => ({ stoneId: stone.id, amount: shares[i] }));
      next.bag = next.bag.map((stone, i) => ({ ...stone, baseValue: limitInventory(stone.baseValue + shares[i]) }));
    }
    if (state.relics.includes('event-horizon')) {
      const sink = next.bag.find(stone => intrinsicOf(stone) === 'void');
      if (sink) next = replaceStone(next, { ...sink, baseValue: limitInventory(sink.baseValue + target.baseValue * copies(state.relics, 'event-horizon')) });
    }
    next = { ...next, reserved: (next.reserved ?? []).filter((id) => id !== target.id) };
  } else if (offer.id === 'dye' && target && color) {
    next = { ...replaceStone(next, { ...target, color }), reserved: [target.id] };
  } else if (offer.id === 'replicate' && target) {
    const minted = mintStone(next);
    next = { ...minted.state, bag: [...minted.state.bag, copyStone(target, minted.id)], reserved: [minted.id] };
  } else if (offer.id === 'polish' && target) {
    next = { ...replaceStone(next, { ...target, baseValue: limitInventory(target.baseValue + 10) }), reserved: [target.id] };
  }
  return { ok: true, state: next };
}

/**
 * Buy the study bay's offer: one level (a Standard Study), three (an Advanced Study), or the formation's
 * next breakthrough. Practice already earned is kept; completions are not touched. One a visit, however
 * often the case is restocked.
 */
export function buyMastery(state: GameState, offerIndex: number): ActionResult {
  if (state.phase !== 'shop' || !state.shop) return fail(state, 'bad-shop');
  const offer = state.shop.mastery[offerIndex];
  if (!offer) return fail(state, 'bad-shop');
  if (offer.sold || visitOf(state.shop).studied || state.shop.mastery.some((entry) => entry.sold && !entry.reserved)) return fail(state, 'sold');
  const kind = offer.type ?? 'study';
  const price = studyPrice(state, offer);
  // A breakthrough is offered only when it can be bought; this guards a state built by hand.
  if (price == null) return fail(state, 'not-ready');
  if (state.money < price) return fail(state, 'funds');
  const shop = cloneShop(state.shop);
  // The sold card is drawn from the level it was bought at, not the one the purchase raises it to.
  const at = { level: state.mastery[offer.id], tier: progressOf(state).breakthroughs[offer.id] };
  shop.mastery[offerIndex] = { ...offer, sold: true, at };
  shop.visit = { ...visitOf(shop), studied: true };
  const paid = pay(state, price);
  const bought: GameState = {
    ...state,
    money: paid.money,
    memory: paid.memory,
    shop,
    affinity: invest(state.affinity, wareTags(state.shop, 'mastery', offerIndex)),
  };
  const learned = kind === 'breakthrough' ? breakThrough(bought, offer.id) : study(bought, offer.id, STUDY_LEVELS[kind]);
  return { ok: true, state: learned };
}

/** Whether Reservation can be used on a ware as things stand. The cull is on the counter every visit. */
export function canReserve(state: Pick<GameState, 'phase' | 'shop' | 'reservation'>, kind: ShopWareKind | 'bonus', offer: number): boolean {
  if (state.phase !== 'shop' || !state.shop || !state.reservation || state.reservation.used) return false;
  if (!Number.isInteger(offer) || offer < 0) return false;
  const item = kind === 'bonus' ? state.shop.bonus?.[offer] : wareAt(state.shop, kind, offer)?.offer;
  return !!item && !item.sold && !(kind === 'service' && (item as { id: ServiceId }).id === 'cull');
}

/**
 * Reservation: set one unsold ware apart, once an Attempt. It leaves this stand and waits in the next
 * Workshop beside the ordinary four, at the price it had.
 */
export function reserveWare(state: GameState, kind: ShopWareKind | 'bonus', offer: number): ActionResult {
  if (!canReserve(state, kind, offer)) return fail(state, 'bad-shop');
  const shop = cloneShop(state.shop as Shop);
  const item = kind === 'bonus' ? (shop.bonus as ShopRelicOffer[])[offer] : wareAt(shop, kind, offer)!.offer;
  const held: ReservedWare = kind === 'bonus' ? { kind: 'relic', offer: { id: (item as ShopRelicOffer).id, sold: false } } : { kind, offer: { ...item } };
  // The stand names its stones by bay, so a stone set apart takes a name of its own.
  if (kind === 'stock') held.offer = { ...(item as ShopStockOffer), stone: { ...(item as ShopStockOffer).stone, id: 'offer-reserved' } };
  const mark = <T extends { sold: boolean }>(list: T[]) => { list[offer] = { ...list[offer], sold: true, reserved: true }; };
  if (kind === 'bonus') mark(shop.bonus!);
  else if (kind === 'stock') mark(shop.stock);
  else if (kind === 'relic') mark(shop.relics);
  else if (kind === 'stone') mark(shop.stones);
  else if (kind === 'service') mark(shop.services);
  else if (kind === 'engraving') mark(shop.engravings);
  else mark(shop.mastery);
  return { ok: true, state: { ...state, shop, reservation: { used: true, held } } };
}

/** A restock removes a reserved card from the stand, but the Shopkeeper
 * still has it put aside. Neither the Lamp nor the Cabinet may draw it again.
 * Outside the Workshop a gift can still release a reservation as usual. */
function workshopRelics(state: GameState): RelicId[] {
  const held = state.reservation?.held;
  const displayed = [...(state.shop?.relics ?? []), ...(state.shop?.bonus ?? [])].map(o => o.id);
  if (state.phase === 'shop' && held?.kind === 'relic') displayed.push((held.offer as ShopRelicOffer).id);
  return displayed;
}

/** His relics that the lamp would find in this Workshop: not owned, not on the stand, and still of use. */
export function lamplit(state: GameState): RelicId[] {
  if (state.phase !== 'shop' || !state.shop || !state.lamplight || state.lamplight.used) return [];
  const shown = workshopRelics(state);
  return HIS_RELICS.filter(id => !state.relics.includes(id) && !shown.includes(id) && eligibleRelic(state, id));
}

/** Lamplight: once an Attempt, one of his own relics is stood beside the others, at its price. */
export function holdLamp(state: GameState, id: RelicId): ActionResult {
  if (!lamplit(state).includes(id)) return fail(state, 'bad-shop');
  const shop = cloneShop(state.shop as Shop);
  shop.bonus = [...(shop.bonus ?? []), { id, sold: false, lamplit: true }];
  return { ok: true, state: { ...state, shop, lamplight: { used: true } } };
}

/**
 * Restock the case: its four bays are drawn again, sold ones included. The cull, the relics an Omen
 * earned and everything the visit has already allowed stay as they are. Restocks never count
 * as purchases for The Piece of Eight, The Bargain or the Workshop’s reading of the build.
 */
export function restockShop(state: GameState): ActionResult {
  if (state.phase !== 'shop' || !state.shop) return fail(state, 'bad-shop');
  const { cost, favorUses } = restockQuote(state.shop, state.relics, state.boardId, state.degree);
  if (state.money < cost) return fail(state, 'funds');
  const paid: GameState = { ...state, money: state.money - cost };
  const prior = visitOf(state.shop).restocks;
  const shop = rollBays(paid, standStream(paid, prior + 1), state.shop);
  const visit = { ...visitOf(shop), restocks: prior + 1 };
  if (favorUses !== undefined) {
    visit.favorUses = favorUses;
    visit.favorUsed = true;
  }
  return { ok: true, state: { ...paid, shop: { ...shop, visit } } };
}

/** A later purchase can reserve a second stone alongside the lesson's first pick. */
function workshopReservations(state: GameState): string[] {
  const marked = state.round === 1 ? state.lesson?.workshop?.stone : undefined;
  const ids = state.reserved ?? [];
  return marked && !ids.includes(marked) ? [marked, ...ids] : ids;
}

export function leaveShop(state: GameState): GameState {
  if (state.phase !== 'shop' || state.descent || pendingNature(state)) return state;
  if (!state.memory.purchased) state = grow(state, 'miser', 20);
  const round = state.round + 1;
  if (state.lesson && round > 3) {
    state = { ...state };
    delete state.lesson;
  }
  // beginRound sets the target, once the Measure's Omens are known.
  return beginRound({
    ...state,
    reserved: workshopReservations(state), proposition:undefined, wager:undefined,
    round,
    endless: state.endless || round > 9,
  });
}

export function continueEndless(state: GameState): GameState {
  if (state.phase !== 'victory') return state;
  return openShop({ ...state, endless: true });
}

export function restartRound(state: GameState): GameState {
  const formationCounts = emptyFormationLevels(0);
  const counts = formationLevels(state.formationCounts, 0);
  const round = formationLevels(state.roundFormationCounts, 0);
  for (const id of FORMATION_IDS) {
    formationCounts[id] = counts[id] - round[id];
  }
  const prepared = state.challenge.upcoming?.round === state.round
    ? state.challenge.upcoming
    : state.challenge.opening;
  const restored: GameState = {
    // What the Measure taught is given back with its completions.
    ...forget(bankStones(state)),
    ledger: state.memory.ledgerAtStart,
    plainWork: state.memory.workAtStart,
    ...(state.lampMills ? { lampMills: state.lampMills - (state.memory.lampMills ?? 0) } : {}),
    runScore: exactSub(state.runExact || state.runScore, state.scoreExact || state.score).n,
    runExact: exactSub(state.runExact || state.runScore, state.scoreExact || state.score).exact,
    totalMills: state.totalMills - state.roundMills,
    totalDoubles: state.totalDoubles - state.roundDoubles,
    highestAction: state.bestAtRoundStart,
    highestExact: state.bestExactAtRoundStart,
    formationCounts,
    score: 0,
    shop: null,
    // The stones set aside for the hand open it again.
    reserved: state.memory.reserved ?? [],
    anchored: state.memory.anchored ?? [],
    affinity: forgetPending(state.affinity),
    challenge: {
      ...state.challenge,
      upcoming: prepared?.round === state.round ? prepared : null,
    },
    instrument: {
      ...state.instrument,
      knowledge: state.instrument.knowledge - state.instrument.roundKnowledge,
      roundKnowledge: 0,
    },
  };
  return withLessonTarget(beginRound(restored, state.memory.dividend, state.ritesSpentUses));
}

export function setHoldRound(state: GameState, hold: boolean): GameState {
  const next = { ...state, holdRound: hold };
  if (next.phase !== 'playing') return next;
  return conclude(next).state;
}

export function endRound(state: GameState): GameState {
  if (state.phase !== 'playing' || !targetReached(state)) return state;
  return payRound(state).state;
}

export function grantMoney(state: GameState, amount: number): GameState {
  return { ...state, money: limitInventory(state.money + Math.trunc(amount)) };
}

export function grantRelic(state: GameState, id: RelicId): GameState {
  if (!RELIC_IDS.includes(id)) return state;
  if (!canOwn(state.relics, id)) return state;
  const next = { ...state, relics: [...state.relics, id], relicsAcquired: acquire(state.relicsAcquired, id) };
  // Snapshot the old inventory. A copy is never another purchase or acquisition.
  if (id === 'philosophers-cabinet') {
    next.relics.push(...state.relics);
    if (state.relicGrowth) {
      next.relicGrowth = { ...state.relicGrowth };
      for (const key of Object.keys(next.relicGrowth) as RelicId[]) next.relicGrowth[key] = 2 * (next.relicGrowth[key] ?? 0);
    }
    return next;
  }
  if (id === 'second-creation') {
    let minted: GameState = next;
    const twins = allStones(state).map(stone => {
      const fresh = mintStone(minted);
      minted = fresh.state;
      return copyStone(unmask(stone), fresh.id);
    });
    return { ...minted, bag: [...state.bag, ...twins] };
  }
  if (id === 'ovids-metamorphoses') return bringNature(ovidBonus(next), id);
  return bringNature(next, id);
}

/** Some relics bring the nature they need. The Colorless Crown changes color instead. */
function bringNature(state: GameState, id: RelicId): GameState {
  if (id === 'the-colorless-crown') {
    // The plainest stone of an ordinary color turns clear.
    const plain = allStones(state).map(unmask)
      .filter((stone) => stone.color !== 'prismatic')
      .sort((a, b) => a.baseValue - b.baseValue || a.id.localeCompare(b.id))[0];
    if (!plain) return state;
    // For good: a stone The Great Work turned this Measure no longer goes back to its own color.
    const transmuted = state.memory.transmuted?.filter((entry) => entry.id !== plain.id);
    const next = remap(state, (stone) => {
      if (stone.id !== plain.id) return stone;
      const mask = stone.borrowed;
      if (!mask) return { ...stone, color: 'prismatic' };
      return { ...stone, borrowed: { ...mask, original: { ...mask.original, color: 'prismatic' } } };
    }, transmuted ? { memory: { ...state.memory, transmuted } } : {});
    // A second Smuggler gift can turn the last eligible stone prismatic.
    if (next.pendingNatures?.length) next.pendingNatures = remainingGifts(next, next.pendingNatures);
    return next;
  }
  const gift = relicNatureGift(id);
  return gift ? giveNature(state, gift) : state;
}

/** The Undertome inherits into any plain stone in the bag, including prismatic stones. */
export function natureTargets(state: GameState, relic: RelicId): Stone[] {
  const inherited = relic === 'undertome';
  return (inherited ? state.bag : allStones(state)).filter(stone => canGainNature(stone, inherited));
}

function remainingGifts(state: GameState, gifts: NatureGift[]): NatureGift[] {
  return gifts.filter(item => natureTargets(state, item.relic).length > 0);
}

// A Geode awards the object only. A second nature gift would open a new
// choice in the middle of a Measure and change another, unrelated stone.
function geodeGift(state: GameState, nature: IntrinsicId): GameState {
  const id = ROD_GIFTS[nature];
  if (!id) return state;
  if (!canOwn(state.relics, id)) return grantMoney(state, relicPrice(id, state.degree));
  return { ...state, relics: [...state.relics, id], relicsAcquired: acquire(state.relicsAcquired, id) };
}

function bestow(state: GameState, gift: NatureGift, stones: Stone[]): GameState {
  if (gift.relic !== 'divining-rod') return transformStones(state, gift.nature, stones);
  const nature = rodNature(state.seed);
  const opened = remap(state, stone => stones.includes(stone) ? {
    ...stone, intrinsic: nature, rarity: rarityOf(nature), baseValue: limitInventory(stone.baseValue + GEODE.growth),
  } : stone);
  const rewarded = geodeGift({ ...opened, virtues: { ...state.virtues, geodes: (state.virtues?.geodes ?? 0) + 1 } }, nature);
  return interestOn(rewarded, rewarded.money - state.money);
}

function transformStones(state: GameState, nature: NatureGift['nature'], stones: Stone[]): GameState {
  return remap(state, stone => stones.includes(stone) ? { ...stone, intrinsic: nature, rarity: rarityOf(nature) } : stone);
}

function giveNature(state: GameState, gift: NatureGift): GameState {
  const plain = natureTargets(state, gift.relic);
  if (!plain.length) return state;
  if (state.pendingNatures) return { ...state, pendingNatures: [...state.pendingNatures, gift] };

  if (gift.relic !== 'undertome') {
    const opening = state.startingRelic === gift.relic && !state.hand.length && state.round === 1;
    // Keep the seeded opening playable even when a color has only two stones.
    const collection = allStones(state);
    const shortColor = (stone: Stone) => opening && collection.filter(s => s.color === stone.color).length < 3;
    plain.sort((a, b) => Number(shortColor(a)) - Number(shortColor(b)) || a.baseValue - b.baseValue || a.id.localeCompare(b.id));
  }
  return bestow(state, gift, plain.slice(0, gift.count));
}

/** Recheck after each choice. Several relics can arrive at once and share the same pool. */
export function pendingNature(state: GameState): NatureGift | undefined {
  for (const gift of state.pendingNatures ?? []) {
    const count = Math.min(gift.count, natureTargets(state, gift.relic).length);
    if (count) return { ...gift, count };
  }
}

export function chooseNature(state: GameState, ids: readonly string[]): GameState {
  const gift = pendingNature(state);
  if (!gift || ids.length !== gift.count || new Set(ids).size !== gift.count) return state;
  const chosen = natureTargets(state, gift.relic).filter(stone => ids.includes(stone.id));
  if (chosen.length !== gift.count) return state;
  const next = bestow(state, gift, chosen);
  // An older save can have an exhausted gift before the one just claimed.
  const waiting = remainingGifts(state, state.pendingNatures!);
  next.pendingNatures = remainingGifts(next, waiting.slice(1));
  return next;
}

export function upgradeStone(state: GameState, stoneId: string, type: StoneType): GameState {
  if (!allStones(state).some((stone) => stone.id === stoneId)) return state;
  return remap(state, (stone) => (stone.id === stoneId ? inscribe(stone, type) : stone));
}

export function grantEngraving(state: GameState, pos: number, id: EngravingId): GameState {
  if (!Object.hasOwn(ENGRAVING_DEFS, id) || !Number.isInteger(pos) || pos < 0 || pos >= state.engravings.length) return state;
  if (!canHostEngraving(state.boardId, pos, id) || (!repeatMark(id) && state.engravings[pos].includes(id))) return state;
  const engravings = state.engravings.map((marks) => marks.slice());
  engravings[pos] = [...engravings[pos], id];
  return { ...state, engravings };
}

export function setTarget(state: GameState, target: number): GameState {
  if (!Number.isSafeInteger(Math.floor(target))) return state;
  const exact = Math.max(0, Math.floor(target));
  const next = { ...state, target: exact, targetExact: String(exact) };
  if (next.phase !== 'playing') return next;
  return conclude(next).state;
}

export function setActions(state: GameState, actions: number): GameState {
  if (!Number.isSafeInteger(Math.floor(actions))) return state;
  const next = { ...state, actions: Math.max(0, Math.floor(actions)) };
  if (next.phase !== 'playing') return next;
  return conclude(next).state;
}

/** A board laid out one action short of a formation: stones by point, and the stones to hold. */
interface Layout {
  board: Record<number, Color>;
  hand: Color[];
  scored?: number[];
}

/**
 * Debug: lay the board out one action short of a formation, on whatever board is in play, so a
 * playtester can make it at once. The stones are borrowed from the collection and dyed to suit; the
 * rest of the collection goes back to the bag. Restoration and Exchange are left for a slide to finish.
 */
export function debugLayout(state: GameState, id: FormationId): GameState {
  if (state.phase !== 'playing') return state;
  const geometry = boardNow(state);
  const layout = layoutFor(id, geometry);
  if (!layout) return state;
  const pool = [...state.board.filter((stone): stone is Stone => stone != null && !stone.spectral), ...state.hand, ...state.bag, ...state.discard];
  const needed = Object.keys(layout.board).length + layout.hand.length;
  if (pool.length < needed) return state;
  const borrow = (color: Color): Stone => ({ ...(pool.shift() as Stone), color });
  const board = emptyBoard(geometry);
  for (const [pos, color] of Object.entries(layout.board)) board[Number(pos)] = borrow(color);
  const hand = layout.hand.map(borrow);
  while (hand.length < handSize(state) && pool.length > 0) hand.push(pool.shift() as Stone);
  const next: GameState = { ...state, board, hand, bag: pool, discard: [], scoredLines: layout.scored ?? [] };
  return { ...next, completedMills: standing(next, board) };
}

function layoutFor(id: FormationId, geometry: BoardGeometry): Layout | null {
  const lines = geometry.mills.map((_, index) => index);
  const points = (line: number) => geometry.mills[line];
  const shared = (a: number, b: number) => points(a).filter((pos) => points(b).includes(pos));
  const fill = (positions: readonly number[], color: Color = 'red') => Object.fromEntries(positions.map((pos) => [pos, color])) as Record<number, Color>;
  const crossing = () => {
    for (const a of lines) for (const b of lines) if (a < b && shared(a, b).length === 1) return { a, b, at: shared(a, b)[0] };
    return null;
  };
  switch (id) {
    case 'simple':
      return { board: fill(points(0).slice(0, 2)), hand: ['red'] };
    case 'restoration':
      // A line that has scored, its stone slid one point away: sliding it back forms the line again.
      for (const line of lines) {
        for (const pos of points(line)) {
          const aside = geometry.neighbors[pos].find((to) => !points(line).includes(to));
          if (aside == null) continue;
          return { board: fill([...points(line).filter((entry) => entry !== pos), aside]), hand: ['red'], scored: [line] };
        }
      }
      return null;
    case 'linked': {
      const cross = crossing();
      if (!cross) return null;
      const rest = points(cross.b).filter((pos) => pos !== cross.at);
      return { board: fill([...points(cross.a), rest[0]]), hand: ['red'] };
    }
    case 'double': {
      const cross = crossing();
      if (!cross) return null;
      return { board: fill([...points(cross.a), ...points(cross.b)].filter((pos) => pos !== cross.at)), hand: ['red'] };
    }
    case 'exchange':
      // A standing mill, and a second line one slide away that the slide would finish.
      for (const from of lines) {
        for (const pos of points(from)) {
          for (const to of geometry.neighbors[pos]) {
            if (points(from).includes(to)) continue;
            const target = lines.find((line) => points(line).includes(to) && !points(line).includes(pos) && shared(line, from).length === 0);
            if (target == null) continue;
            return { board: fill([...points(from), ...points(target).filter((entry) => entry !== to)]), hand: ['red'], scored: [from] };
          }
        }
      }
      return null;
    case 'bridge':
      // Two mills apart, and a line that meets each at a different point, its third point open.
      for (const line of lines) {
        for (const open of points(line)) {
          const [x, z] = points(line).filter((pos) => pos !== open);
          for (const a of lines) {
            if (a === line || !points(a).includes(x) || points(a).includes(open) || points(a).includes(z)) continue;
            for (const b of lines) {
              if (b === line || b === a || !points(b).includes(z) || points(b).includes(open) || points(b).includes(x)) continue;
              if (shared(a, b).length > 0) continue;
              return { board: fill([...points(a), ...points(b)]), hand: ['red'] };
            }
          }
        }
      }
      return null;
    case 'reflection': {
      for (const a of lines) {
        const b = oppositeMill(geometry, a);
        if (b == null || !lines.includes(b)) continue;
        return { board: fill([...points(a), ...points(b).slice(0, 2)]), hand: ['red'] };
      }
      return null;
    }
    case 'spectrum': {
      const triple = disjointTriple(lines, geometry);
      if (!triple) return null;
      const colors: Color[] = ['red', 'blue', 'green'];
      const board: Record<number, Color> = {};
      triple.forEach((line, i) => points(line).forEach((pos) => { board[pos] = colors[i]; }));
      const last = points(triple[2])[2];
      delete board[last];
      return { board, hand: [colors[2]] };
    }
    case 'perfect-ring': {
      const sides = geometry.rings[0];
      if (!sides) return null;
      const ring = [...new Set(sides.flatMap(points))];
      return { board: fill(ring.slice(0, -1), 'blue'), hand: ['blue'] };
    }
    default:
      return null;
  }
}

/**
 * Debug: begin the current Measure again with a chosen challenge. Omens, Affliction kinds and a
 * severity can each be forced; anything not forced is drawn as usual.
 */
export function forceChallenge(state: GameState, force: MeasureForce): GameState {
  const forced = prepareMeasure({ ...challengeSource(state), enabled: true }, state.round, force);
  const challenge = { ...state.challenge, upcoming: forced };
  // A prepared Measure skips the usual draw. Record its sign before the
  // restart reveals it, even when a debug scene skipped the Workshop.
  if (force.omens?.length && tierAt(state.round)) {
    if (state.round <= 9) {
      challenge.schedule = [...challenge.schedule];
      challenge.schedule[state.round / 3 - 1] = force.omens[0];
      if (state.round === 9) challenge.second = force.omens[1];
    } else {
      challenge.endlessSchedule = { ...challenge.endlessSchedule, [state.round]: [...force.omens] };
    }
  }
  return restartRound({ ...state, challenge });
}

/** Debug: change the current Measure's overlay directly, for testing one point or one connection. */
export function editMeasure(state: GameState, edit: (measure: MeasureChallenge) => MeasureChallenge): GameState {
  const measure = measureOf(state);
  if (!measure) return state;
  const next = { ...state, challenge: { ...state.challenge, measure: edit(measure) } };
  if (next.phase !== 'playing') return next;
  if (closureShifted(measure, next.challenge.measure, next.board)) next.completedMills = standing(next, next.board);
  return conclude(next).state;
}

/** Debug: replace the Attempt's three Omens. Only Measures not yet begun are affected. */
export function setSchedule(state: GameState, schedule: OmenId[]): GameState {
  const future = [3, 6, 9].map((round, index) =>
    round <= state.round ? state.challenge.schedule[index] ?? null : schedule[index] ?? null,
  );
  return updateSchedule(state, { schedule: future, ...(state.round < 9 ? { second: undefined } : {}) });
}

/** Debug: turn Omens and Afflictions on or off for the Measures still to come. */
export function setChallenges(state: GameState, enabled: boolean): GameState {
  return updateSchedule(state, { enabled });
}

export function setCombinedFrom(state: GameState, combinedFrom: number | null): GameState {
  return updateSchedule(state, { combinedFrom });
}

// The Workshop preview is also the board consumed by beginRound.
function updateSchedule(state: GameState, change: Partial<Pick<ChallengeState, 'schedule' | 'enabled' | 'combinedFrom' | 'second'>>): GameState {
  const next = { ...state, challenge: { ...state.challenge, ...change } };
  if ('schedule' in change || 'combinedFrom' in change) {
    next.challenge.endlessSchedule = Object.fromEntries(
      Object.entries(state.challenge.endlessSchedule ?? {}).filter(([round]) => Number(round) <= state.round),
    );
  }
  if (next.phase === 'shop') {
    next.challenge = prepareWorkshopOmens(next);
    next.challenge.upcoming = challengeFor(next, next.round + 1);
  }
  return next;
}

function startingStones(rng: Rng, natures?: readonly IntrinsicId[]): { rng: Rng; stones: Stone[] } {
  const picked = weightedIndex(rng, BALANCE.startingBags.map((row) => row.weight));
  const row = BALANCE.startingBags[picked.index];
  const colors = shuffle(picked.rng, [...COLORS]);
  const countOf: Record<OrdinaryColor, number> = { red: 0, blue: 0, green: 0 };
  colors.items.forEach((color, index) => {
    countOf[color] = row.counts[index];
  });
  const stones: Stone[] = [];
  let n = 1;
  let cursor = colors.rng;
  for (const color of COLORS) {
    for (let i = 0; i < countOf[color]; i++) {
      const rolled = rollIntrinsic(cursor, natures);
      cursor = rolled.rng;
      stones.push({
        id: `s${String(n).padStart(2, '0')}`,
        color,
        intrinsic: rolled.intrinsic,
        rarity: rolled.rarity,
        type: 'ordinary',
        baseValue: BASE_VALUE,
      });
      n += 1;
    }
  }
  const ordered = shuffle(cursor, stones);
  return { rng: ordered.rng, stones: ordered.items };
}

function weightedIndex(rng: Rng, weights: readonly number[]): { rng: Rng; index: number } {
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  const drawn = nextInt(rng, total);
  let cursor = 0;
  for (let index = 0; index < weights.length; index++) {
    cursor += weights[index];
    if (drawn.value < cursor) return { rng: drawn.rng, index };
  }
  return { rng: drawn.rng, index: weights.length - 1 };
}

/** Salt for the opening redraw's own stream: the seed alone decides it, and later shuffles are untouched. */
const OPENING_STREAM = 0x0be4d;

/**
 * True when no two stones of the hand could stand in one mill: no ordinary color with three or more
 * stones in the bag has two in the hand. A wild stone joins any color.
 */
export function meagreHand(hand: readonly Stone[], pool: readonly Stone[]): boolean {
  const wild = hand.filter((stone) => stone.color === 'prismatic').length;
  return COLORS.every((color) => {
    if (pool.filter((stone) => stone.color === color || stone.color === 'prismatic').length < 3) return true;
    return hand.filter((stone) => stone.color === color).length + wild < 2;
  });
}

/**
 * Measure I's hand, dealt once more from its own stream when the first one is meagre. A stone set
 * aside for the hand (a keepsake's) stays in it. The second deal stands, whatever it holds.
 */
function redrawOpening(seed: number, order: readonly Stone[], kept: readonly string[], hold: number): Stone[] {
  if (!meagreHand(order.slice(0, hold), order)) return [...order];
  const fixed = order.filter((stone) => kept.includes(stone.id));
  return [...fixed, ...deal(streamOf(seed >>> 0, OPENING_STREAM), order.filter((stone) => !kept.includes(stone.id)))];
}

function openingVeil(relics: readonly RelicId[], everything: readonly Stone[]): OrdinaryColor | undefined {
  if (!relics.includes('colorblind')) return undefined;
  const counts = COLORS.map(color => ({ color, n: everything.filter(stone => stone.color === color).length }));
  return counts.filter(row => row.n).sort((a, b) => a.n - b.n)[0]?.color;
}

/** The Measure drawn for this round as it will open: with its bargain, and with the Seals that start open. */
function openingMeasure(state: GameState): MeasureChallenge {
  let prepared = state.challenge.upcoming?.round === state.round
    ? state.challenge.upcoming
    : challengeFor(state, state.round);
  // If the last eligible stone was culled in the Workshop, release the
  // promised point rather than replacing the preview with a different draw.
  if (prepared.seals.some(s => s.kind === 'sacrificial') && !canSacrifice(allStones(state), suppressionFor(prepared))) {
    prepared = { ...prepared, seals: prepared.seals.map(s => s.kind === 'sacrificial' ? { ...s, open: true } : s) };
  }
  if (!state.depths && state.due?.round === state.round) prepared = { ...prepared, bargain: state.due.kind };
  // A Quiet Evening taken after the draw would leave a Resonant Seal no way to open.
  if (prepared.seals.some(s => s.kind === 'resonant') && suppressionFor(prepared).resonance) {
    prepared = { ...prepared, seals: prepared.seals.map(s => s.kind === 'resonant' ? { ...s, open: true } : s) };
  }
  return prepared;
}

function beginRound(state: GameState, dividend = dividendActions(state), again = 0): GameState {
  if (state.challenge.upcoming?.round !== state.round) state = lockOmen(state, state.round);
  let prepared = openingMeasure(state);
  // A second deal of the same Measure (Last Rites or a restart) owes no second lesson.
  if (state.phase === 'shop' && state.relics.includes('next-pupil') && !openingRules(prepared).relics) {
    const stones = allStones(state);
    if (stones.length) {
      const pupil = stones.reduce((a,b) => a.baseValue <= b.baseValue ? a : b);
      const gift = Math.floor(Math.max(...stones.map(s => s.baseValue)) / 2);
      state = remap(state, s => s.id === pupil.id ? { ...s, baseValue: limitInventory(s.baseValue + gift) } : s);
    }
  }
  state = disguise(state, !openingRules(prepared).relics);
  const geometry = boardNow(state);
  const everything = allStones(state);
  const living = livingStart(state, everything, prepared);
  // The Living Board's stones open the Measure on their points, not in the bag.
  const pool = living ? everything.filter((stone) => !living.ids.includes(stone.id)) : everything;
  // Last Rites begins the Measure again with a deal of its own.
  const mixed = deal(branch(state.rng, DEAL_STREAM, state.round, again), pool);
  // A stone set aside in the Workshop opens the Measure in hand.
  const faithful = jasperIds(pool, suppressionFor(prepared));
  const kept = [...new Set([...(state.reserved ?? []), ...(state.anchored ?? []), ...faithful])].filter((id) => pool.some((stone) => stone.id === id));
  // Preserve seeded order unless spaces are claimed in priority order: purchase, Anchor, Jasper.
  const priority = state.anchored?.length || faithful.length
    ? kept.map(id => pool.find(s => s.id === id)!)
    : mixed.filter(stone => kept.includes(stone.id));
  const order = kept.length ? [...priority, ...mixed.filter(stone => !kept.includes(stone.id))] : mixed;
  const rules = openingRules(prepared);
  const { capacity, hold } = handLimits(state.relics, rules);
  // A small bag can fit entirely in hand. There would be no legal discard.
  if (prepared.offering?.length && order.length <= hold) prepared = { ...prepared, offered: true };
  if (prepared.offered || prepared.seals.some((seal) => seal.open)) prepared = surveyAgain(prepared, state.boardId);
  const challenge: ChallengeState = {
    ...state.challenge,
    measure: prepared,
    opening: prepared,
    upcoming: null,
    revealed: prepared.kind === 'omen' && !state.challenge.revealed.includes(state.round)
      ? [...state.challenge.revealed, state.round].sort((a, b) => a - b)
      : state.challenge.revealed,
    extraRelics: 0,
  };
  const relics = rules.relics ? [] : state.relics;
  const instrumentId = rules.instrument === 'closed' ? null : state.instrumentId;
  const dealt = state.round === 1 && !state.endless && BALANCE.openingRedraw
    ? redrawOpening(state.seed, order, kept, hold)
    : order;
  const plainActions = relics.includes('common-man') ? copies(relics, 'common-man') * Math.floor(everything.filter(stone => intrinsicOf(stone) === 'stone').length / 5) : 0;
  const carry = state.phase === 'shop'
    ? (state.relics.includes('offering') && visitOf(state.shop).served.includes('cull') ? 3 * copies(state.relics, 'offering') : 0)
      + (state.relics.includes('rain-check') ? Math.min(2 * copies(state.relics, 'rain-check'), Math.max(0, state.actions)) : 0)
    : state.memory.carry ?? 0;
  const extra = (rules.relics ? 0 : carry)
    + (state.money <= 5 ? copies(relics, 'pocket-watch') : 0)
    + (copies(relics, 'borrowed-time') * (state.round % 2 ? 4 : -2));
  const wildColor = openingVeil(relics, everything);
  const almanac = Math.min(MOON_CHARGES, copies(relics, 'the-moon-almanac'));
  const moon = almanac ? Object.fromEntries(everything.filter(stone => intrinsicOf(stone) === 'moonstone').map(stone => [stone.id, almanac])) : undefined;
  const actions = Math.max(1, (state.depths ? DEPTHS[state.depths.id].actions - actionsForRound(state.round) : 0) + extra + plainActions + allowance(instrumentId, relics, state.round) - Number((state.degree ?? 0) >= 8 && state.round === 7) - Number((state.degree ?? 0) >= 12 && state.round === 8) + (rules.relics ? 0 : dividend) + rules.actions - Number(!!state.longLoan));
  const targetExact = state.depths ? String(DEPTHS[state.depths.id].target) : targetNow({ ...state, challenge }, []);
  const auspices = drawAuspices({
    extra: (!rules.relics && state.treasures?.includes('lantern') ? 3 : 0)
      + (prepared.bargain === 'quiet' ? TERMS.quiet.reward.auspices : 0),
    degree: state.degree,
    seed: state.seed,
    round: state.round,
    geometry,
    measure: prepared,
    engravings: state.engravings,
    fixed: rules.fixed,
    division: rules.division,
    // The Living Board's mill stands on its points from the start: no sign under it.
    occupied: living?.option.positions ?? [],
  });
  const begun: GameState = {
    ...state, power:undefined,
    challenge,
    auspices,
    reserved: [],
    anchored: [],
    target: publish(toBig(targetExact)),
    targetExact,
    bag: dealt.slice(hold),
    hand: dealt.slice(0, hold),
    discard: [],
    ashes: [],
    board: emptyBoard(geometry),
    score: 0,
    scoreExact: '0',
    actions,
    openingActions: actions,
    memory: {
      ...emptyMemory(geometry), workAtStart: state.plainWork, dividend, carry, wildColor, ...(moon ? { moon } : {}), ledgerAtStart: state.ledger,
      ...(state.reserved?.length ? { reserved: state.reserved } : {}), ...(state.anchored?.length ? { anchored: state.anchored } : {}),
      lastSpent: state.phase === 'shop' ? state.memory.spent : state.memory.lastSpent,
    },
    instrument: { ...roundInstrument(state.instrument), ...(state.instrumentId === 'scribe' ? { ink: circled(state) } : {}), ...(writesDown(state) ? { written: [], strokes: 0 } : {}) },
    ...(state.boardId === 'firmament' ? { turns: [0, 0, 0], turnRing: undefined } : {}),
    completedMills: [],
    scoredLines: [],
    firstMillScored: false,
    spectrumAwarded: false,
    spectrumMills: undefined,
    reflectionAwarded: false,
    reflectionPairs: undefined,
    ringsAwarded: geometry.rings.map(() => false),
    roundFormationCounts: emptyFormationLevels(0),
    measureStart: snapshot(state),
    roundMills: 0,
    roundDoubles: 0,
    bestAtRoundStart: state.highestAction,
    bestExactAtRoundStart: state.highestExact,
    roundBestExact: '0',
    lastReward: 0,
    phase: 'playing',
    shop: null,
  };
  if (hold > capacity && begun.hand.length > capacity) {
    begun.memory = useRelic(begun.memory, 'the-wax-seal');
    if (rules.relicsOnce) begun.memory.relicsSpent = ['the-wax-seal'];
  }
  if (!living) return begun;
  // The kept mill stands from the start and does not score until it is broken and formed again.
  const board = begun.board.slice();
  living.option.positions.forEach((pos, index) => { board[pos] = living.stones[index]; });
  const lastDirect = [...(begun.memory.lastDirect ?? [])];
  lastDirect[living.option.millId] = living.option.last;
  const placed: GameState = { ...begun, board, memory: { ...begun.memory, lastDirect: Array.from({ length: lastDirect.length }, (_, id) => lastDirect[id] ?? '') } };
  return { ...placed, completedMills: standing(placed, board) };
}

/**
 * The Living Board's mill for the Measure beginning, if it may stand: chosen when the last Measure was
 * kept, its three stones still in the collection, its points open and its stones allowed on them under
 * this Measure's Afflictions. Under The Hollow it answers nothing and the stones stay in the bag.
 */
function livingStart(state: GameState, everything: readonly Stone[], prepared: MeasureChallenge): { option: NonNullable<GameState['living']>['options'][number]; stones: Stone[]; ids: string[] } | null {
  const plan = state.living;
  if (!plan || plan.chosen == null || plan.round !== state.round - 1 || !state.relics.includes('the-living-board')) return null;
  const option = plan.options[plan.chosen];
  if (!option) return null;
  const rules = openingRules(prepared);
  if (rules.relics) return null;
  const stones = option.stoneIds.map((id) => everything.find((stone) => stone.id === id));
  if (stones.some((stone) => !stone)) return null;
  const present = stones as Stone[];
  const wildColor = openingVeil(state.relics, everything);
  const board: (Stone | null)[] = emptyBoard(boardNow(state));
  option.positions.forEach((pos, index) => { board[pos] = present[index]; });
  const closed = closedPoints(prepared, board);
  if (option.positions.some((pos) => closed.has(pos) || prepared.undercroft?.includes(pos))) return null;
  for (let index = 0; index < present.length; index++) {
    const pos = option.positions[index];
    const vacated = board.slice();
    vacated[pos] = null;
    const ctx: EntryContext = { measure: prepared, board: vacated, engravings: rules.engravings ? undefined : state.engravings, wildIds: [], wildColor, inscriptions: !rules.inscriptions };
    if (entryBlock(ctx, present[index], pos)) return null;
  }
  return { option, stones: present, ids: option.stoneIds };
}

/** Whether a mill The Living Board offers may stand in the next Measure, as the Workshop has drawn it. */
export function livingStands(state: GameState, index: number): boolean {
  if (!state.living) return false;
  const next = { ...state, round: state.round + 1, living: { ...state.living, chosen: index } };
  return !!livingStart(next, allStones(state), openingMeasure(next));
}

/** The mill chosen until the practitioner chooses: the strongest that may stand, or the strongest if none may. */
function livingDefault(state: GameState): number | null {
  const options = state.living?.options ?? [];
  return options.length ? Math.max(0, options.findIndex((_, index) => livingStands(state, index))) : null;
}

/**
 * The Living Board once a stone is culled or sold: a mill that needs it can no longer be kept, so it is
 * offered no more. A choice that goes with it falls to another mill, as at the start.
 */
function livingWithout(state: GameState, id: string): GameState {
  const plan = state.living;
  if (!plan?.options.some((option) => option.stoneIds.includes(id))) return state;
  const options = plan.options.filter((option) => !option.stoneIds.includes(id));
  const left = { ...state, living: { ...plan, options } };
  const kept = plan.chosen == null ? -1 : options.indexOf(plan.options[plan.chosen]);
  const chosen = plan.chosen == null ? null : kept >= 0 ? kept : livingDefault(left);
  return { ...left, living: { ...left.living, chosen } };
}

/** What the Omens silence as a Measure opens, when nothing has yet come back to The Borrowed Shelf. */
function openingRules(prepared: MeasureChallenge) {
  const rules = suppressionFor(prepared);
  return rules.lent ? { ...rules, relics: true } : rules;
}

function jasperIds(pool: readonly Stone[], rules: ReturnType<typeof suppressionFor>): string[] {
  return pool.filter(s => hasEnhancement(s, 'jasper') && (!rules.inscriptions || hasEnhancement(s, 'hematite'))).map(s => s.id);
}

/**
 * The stones set aside in the Workshop that will open the next Measure in hand, as it will begin. A stone
 * of the mill chosen for The Living Board opens on its point instead, so it is not among them; it stays
 * set aside, and opens in hand again if the choice is changed.
 */
export function openingReserved(state: GameState): Stone[] {
  const reserved = [...workshopReservations(state), ...(state.anchored ?? [])];
  const everything = allStones(state);
  if (!reserved.length && !everything.some(s => hasEnhancement(s, 'jasper'))) return [];
  const round = state.round + 1;
  const next = { ...state, round, endless: state.endless || round > 9 };
  const prepared = openingMeasure(next);
  const living = state.phase === 'shop' ? livingStart(next, everything, prepared) : null;
  const rules = openingRules(prepared);
  reserved.push(...jasperIds(everything, rules));
  const available = everything.filter(s => reserved.includes(s.id) && !living?.ids.includes(s.id));
  const { hold } = handLimits(state.relics, rules);
  return available.sort((a,b) => reserved.indexOf(a.id) - reserved.indexOf(b.id)).slice(0, hold);
}

/** Choose which standing mill The Living Board keeps for the next Measure, or none. In the Workshop only. */
export function chooseLiving(state: GameState, index: number | null): GameState {
  if (state.phase !== 'shop' || !state.living) return state;
  if (index != null && !state.living.options[index]) return state;
  return { ...state, living: { ...state.living, chosen: index } };
}

/** Every line standing now with its color, as the scorer reads it: crooked and empty-seat lines included. */
export function standingLineColors(state: GameState): { millId: number; color: MillColor }[] {
  return standingColors(scoreQuery(state, state.board, 'place', null, state.hand, null));
}

export function standingThreads(state: GameState, formed: readonly number[]): [number, number][] {
  return threadPairs(scoreQuery(state, state.board, 'place', null, state.hand, null), formed);
}

/* ───────────── relic abilities: what the practitioner may do with a relic ───────────── */

/** What The Silver Purse asks for the next action this Measure: $3, then $6. Null when no more may be bought. */
export function actionPrice(state: GameState): number | null {
  if (state.phase !== 'playing' || !activeRelics(state).includes('the-silver-purse')) return null;
  const bought = state.memory.bought ?? 0;
  return bought >= 2 * copies(activeRelics(state), 'the-silver-purse') ? null : bought % 2 === 0 ? 3 : 6;
}

/** The Silver Purse: buy one action. Twice a Measure at most. */
export function buyAction(state: GameState): ActionResult {
  if (state.phase !== 'playing') return fail(state, 'not-playing');
  const price = actionPrice(state);
  if (price == null) return fail(state, 'spent');
  if (state.money < price) return fail(state, 'funds');
  return {
    ok: true,
    state: spendRelicTriggers(
      { ...state, money: state.money - price, actions: state.actions + 1, memory: { ...state.memory, bought: (state.memory.bought ?? 0) + 1 } },
      ['the-silver-purse'],
    ),
    extraActions: [{ relic: 'the-silver-purse', count: 1 }],
  };
}

/** The stones The Cipher Manuscript shows: the next three in the bag, top first. Empty without it. */
export function openPages(state: GameState): Stone[] {
  if (state.phase !== 'playing' || !activeRelics(state).includes('the-open-book')) return [];
  return state.bag.slice(0, 3);
}

/**
 * The Cipher Manuscript: put the next stones of the bag in a new order, once a Measure. `order` lists the
 * shown stones by their current place, top first, e.g. [2, 0, 1]. No draw, no action.
 */
export function arrangeBag(state: GameState, order: readonly number[]): ActionResult {
  if (state.phase !== 'playing') return fail(state, 'not-playing');
  if (!relicReady(state, 'the-open-book')) return fail(state, 'spent');
  const shown = openPages(state);
  if (order.length !== shown.length || new Set(order).size !== shown.length || order.some((i) => !Number.isInteger(i) || i < 0 || i >= shown.length)) {
    return fail(state, 'bad-order');
  }
  const bag = [...order.map((i) => shown[i]), ...state.bag.slice(shown.length)];
  return { ok: true, state: { ...state, bag, memory: useRelic(state.memory, 'the-open-book') } };
}

// Select a particular stone without revealing the shuffled order of the others.
export function pointNeedle(state: GameState, id: string): ActionResult {
  if (state.phase !== 'playing' || !relicReady(state, 'needle')) return fail(state, 'spent');
  const stone = state.bag.find(entry => entry.id === id);
  if (!stone) return fail(state, 'bad-target');
  const bag = [stone, ...state.bag.filter(entry => entry.id !== id)];
  return { ok: true, state: { ...state, bag, memory: useRelic(state.memory, 'needle') } };
}

// Chalk is a temporary occupant, never a member of the collection or a Phantom’s ghost.
function nextChalk(state: GameState): Stone {
  const use = copies(state.memory.used ?? [], 'chalk');
  return { id: `chalk-${state.round}-${use}`, type: 'ordinary', color: 'prismatic', baseValue: 10, spectral: true, chalk: true };
}

// These play the stones and their abilities, without another direct formation.
function replayedMills(score: ActionScore) {
  return [...(score.principles ?? []), ...(score.opposition ?? []), ...(score.diptych ?? []), ...(score.firstStone ?? []), ...(score.shuttle ?? []), ...(score.spool ?? []), ...(score.farewell ?? [])];
}

// Check the position too. Older saves gave all drawings the same identity.
function chalkScored(state: GameState, score: ActionScore, pos: number, stone: Stone): boolean {
  if (!stone.chalk || measureOf(state)?.dormant.includes(pos)) return false;
  const played = (part: StonePart) => part.position === pos && part.stoneId === stone.id;
  return [...score.mills, ...replayedMills(score)].some(mill => mill.parts.some(played))
    || !!(score.returning && played(score.returning));
}

export function chalkTargets(state: GameState): number[] {
  if (!relicReady(state, 'chalk')) return [];
  const ctx = entryContext(state);
  const chalk = nextChalk(state);
  return placementTargets(state).filter(pos => !spatialBlock(state, pos, chalk, false) && !entryBlock(ctx, chalk, pos));
}

export function drawChalk(state: GameState, pos: number): ActionResult {
  if (!chalkTargets(state).includes(pos)) return fail(state, 'bad-target');
  const board = state.board.slice();
  const chalk = nextChalk(state);
  board[pos] = chalk;
  const ready = { ...state, memory: useRelic(state.memory, 'chalk') };
  return commit(ready, board, state.hand, state.bag, state.discard, state.hand,
    { kind: 'place', stoneId: chalk.id, to: pos }, { cost: 0, free: true });
}

export function chalcedonyTargets(state: GameState): number[] {
  if (state.phase !== 'playing' || state.actions <= 0 || !state.memory.chalcedony?.length) return [];
  return state.board.flatMap((stone, pos) =>
    stone && !stone.spectral && state.memory.chalcedony?.includes(stone.id) && !moveBlock(state, pos) ? [pos] : []);
}

export function chalcedonyStone(state: GameState, pos: number): ActionResult {
  if (!chalcedonyTargets(state).includes(pos)) return fail(state, 'spent');
  return takeBack(state, pos, 'chalcedony');
}

export function springTargets(state: GameState): number[] {
  if (state.phase !== 'playing' || state.actions <= 0) return [];
  return (state.memory.spring ?? []).filter(pos => state.board[pos] && !state.board[pos]?.spectral && !moveBlock(state, pos));
}

export function springStone(state: GameState, pos: number): ActionResult {
  if (!springTargets(state).includes(pos)) return fail(state, 'spent');
  return takeBack(state, pos, 'spring');
}

function engravedSwap(state: GameState, from: number): boolean {
  const used = state.memory.reversalUses ?? Number(!!state.memory.reversed);
  return copies(state.engravings[from], 'reversal') > used && activeCut(state, from, 'reversal');
}

function swapPoint(state: GameState, pos: number, closed: ReadonlySet<number>): boolean {
  const stone = state.board[pos];
  return Number.isInteger(pos) && !!stone && !stone.spectral && !closed.has(pos) && !moveBlock(state, pos);
}

function swapSource(state: GameState, from: number, ready: boolean): boolean {
  return state.phase === 'playing' && state.actions > 0 && (ready || engravedSwap(state, from));
}

export function reversalSteps(state: GameState): { from: number; to: number }[] {
  if (state.phase !== 'playing' || state.actions <= 0) return [];
  const ready = relicReady(state, 'the-reversal');
  if (!ready && !state.engravings.some(cuts => cuts.includes('reversal'))) return [];
  const closed = closedNow(state);
  const movable = state.board.flatMap((_, pos) => swapPoint(state, pos, closed) ? [pos] : []);
  const steps: { from: number; to: number }[] = [];
  for (const from of movable) {
    if (!swapSource(state, from, ready)) continue;
    for (const to of movable) {
      if (from !== to && !moveEntryBlock(state, from, to)) steps.push({ from, to });
    }
  }
  return steps;
}

export function reverseStones(state: GameState, from: number, to: number): ActionResult {
  // The tray previews every destination. Validate just this pair instead of
  // rebuilding the entire list of swaps for every preview.
  const closed = closedNow(state);
  if (from === to || !swapPoint(state, from, closed) || !swapPoint(state, to, closed)
      || !swapSource(state, from, relicReady(state, 'the-reversal')) || moveEntryBlock(state, from, to)) {
    return fail(state, 'blocked');
  }
  const used = state.memory.reversalUses ?? Number(!!state.memory.reversed);
  const engraved = engravedSwap(state, from);
  const ready = { ...state, memory: engraved
    ? { ...state.memory, reversalUses: used + 1, reversed: true }
    : useRelic(state.memory, 'the-reversal') };
  return commit(ready, movedBoard(state, from, to), state.hand, state.bag, state.discard, state.hand,
    { kind: 'move', engraving: 'reversal', from, to, stoneId: state.board[from]!.id },
    { cost: 0, free: true, movementRelic: engraved ? undefined : 'the-reversal' });
}

/** Stones The Retort may take back into the hand now. */
export function retortTargets(state: GameState): number[] {
  if (state.phase !== 'playing' || state.actions <= 0 || !relicReady(state, 'the-retort')) return [];
  return state.board.flatMap((stone, pos) => (stone && !stone.spectral && !moveBlock(state, pos) ? [pos] : []));
}

/**
 * The Retort: a stone that may move goes back to the hand, once a Measure, for no action. The hand
 * may hold one more than its size until it is played down; it draws nothing until then. A mill the
 * stone leaves is broken without scoring, which readies The Unfinished Work.
 */
export function retortStone(state: GameState, pos: number): ActionResult {
  if (state.phase !== 'playing') return fail(state, 'not-playing');
  if (!relicReady(state, 'the-retort')) return fail(state, 'spent');
  if (!retortTargets(state).includes(pos)) return fail(state, moveBlock(state, pos) ?? 'empty-origin');
  return takeBack(state, pos, 'the-retort');
}

function takeBack(state: GameState, pos: number, source: 'spring' | 'chalcedony' | 'the-retort'): ActionResult {
  const stone = unmask(state.board[pos]!);
  const board = state.board.slice();
  board[pos] = null;
  const tenure = state.memory.tenure.slice();
  tenure[pos] = 0;
  const memory: RoundMemory = {
    ...(source === 'the-retort' ? useRelic(state.memory, source) : state.memory), tenure,
    chalcedony: state.memory.chalcedony?.filter(id => id !== stone.id),
    spring: state.memory.spring?.filter(point => point !== pos),
  };
  if (source === 'spring') {
    memory.spring = undefined;
    memory.springUsed = true;
    memory.springBlocks = [...(state.memory.springBlocks ?? []), { id: stone.id, pos }];
  }
  if (memory.copyFrom === pos) memory.copyFrom = undefined;
  const after = standing(state, board);
  const broken = state.completedMills.filter((id) => !after.includes(id));
  if (broken.length && relicReady(state, 'the-unfinished-work')) memory.unfinished = broken;
  const snapshot = capture(state);
  const measure = measureOf(state);
  const challenge = measure?.ash?.includes(pos)
    ? { ...state.challenge, measure: wetAsh(measure, board, state.board, state.board, false) }
    : state.challenge;
  const finished = conclude(checkAxle({ ...state, challenge, board, hand: [...state.hand, stone], memory, completedMills: after }));
  return {
    ok: true,
    ...finished,
    snapshot,
    motion: { kind: 'retort', stoneId: stone.id, from: pos, ...(source === 'spring' ? { engraving: source } : source === 'chalcedony' ? { inscription: source } : {}) },
    score: emptyScore(),
  };
}

/**
 * The Afflictions The Black Key may lift now: each mark on a point or a connection. It cannot lift an
 * Omen's own marks (Missing Points, Severance, The Ninth Seal), as its rule says, though they are still
 * afflicted points and grooves for The Ashen Coin (markedBy). The points The Vanishing took are not marks.
 */
export function keyTargets(state: GameState): KeyTarget[] {
  if (state.phase !== 'playing' || !relicReady(state, 'the-black-key')) return [];
  const measure = measureOf(state);
  if (!measure || omenMarked(measure)) return [];
  return keyTargetsOf(measure);
}

function keyTargetsOf(measure: MeasureChallenge): KeyTarget[] {
  const targets: KeyTarget[] = [];
  const points = (affliction: KeyTarget['affliction'], list: readonly number[]) => {
    for (const pos of list) targets.push({ affliction, pos });
  };
  points('sealed', measure.sealed);
  points('seal', measure.seals.filter((seal) => !seal.open).map((seal) => seal.pos));
  points('dormant', measure.dormant);
  points('binding', measure.bound);
  points('insulated', measure.insulated);
  points('fracture', measure.fracture);
  points('unstable', measure.unstable);
  for (const kind of POINT_MARKS) if (kind !== 'offering' || !measure.offered) points(kind, measure[kind] ?? []);
  points('weir', (measure.weir ?? []).map(w => w.pos));
  for (const edge of measure.ratchet ?? []) targets.push({ affliction: 'ratchet', edge });
  for (const mark of measure.stained ?? []) points(mark.fading ? 'fading' : 'stained', [mark.pos]);
  points('locked', (measure.locked ?? []).map((point) => point.pos));
  points('alternating', measure.alternating ?? []);
  for (const edge of measure.severed) targets.push({ affliction: 'severance', edge: [edge[0], edge[1]] });
  for (const edge of measure.discord ?? []) targets.push({ affliction: 'discord', edge: [edge[0], edge[1]] });
  return targets;
}

function sameTarget(a: KeyTarget, b: KeyTarget): boolean {
  if (a.affliction !== b.affliction) return false;
  if (a.pos != null || b.pos != null) return a.pos === b.pos;
  const [x, y] = a.edge ?? [-1, -1];
  const [u, v] = b.edge ?? [-2, -2];
  return (x === u && y === v) || (x === v && y === u);
}

/**
 * The Black Key: lift one Affliction from a point or a connection, once a Measure, for no action.
 * Nothing scores; a line the lifted mark was keeping apart stands from now on, and scores when it is
 * next formed.
 */
export function unlockAffliction(state: GameState, target: KeyTarget): ActionResult {
  if (state.phase !== 'playing') return fail(state, 'not-playing');
  if (!relicReady(state, 'the-black-key')) return fail(state, 'spent');
  const measure = measureOf(state);
  if (!measure || !keyTargets(state).some((entry) => sameTarget(entry, target))) return fail(state, 'bad-target');
  const pos = target.pos ?? -1;
  const edge = (list: readonly [number, number][]) => list.filter((entry) => !sameTarget({ affliction: target.affliction, edge: entry }, target));
  let next: MeasureChallenge = { ...measure };
  switch (target.affliction) {
    case 'sealed': next.sealed = measure.sealed.filter((p) => p !== pos); break;
    case 'seal': next.seals = measure.seals.filter((seal) => seal.pos !== pos); break;
    case 'dormant': next.dormant = measure.dormant.filter((p) => p !== pos); break;
    case 'binding': next.bound = measure.bound.filter((p) => p !== pos); break;
    case 'insulated': next.insulated = measure.insulated.filter((p) => p !== pos); break;
    case 'fracture':
      next.fracture = measure.fracture.filter((p) => p !== pos);
      next.cracked = measure.cracked.filter((p) => p !== pos);
      break;
    case 'unstable': next.unstable = measure.unstable.filter((p) => p !== pos); break;
    case 'weir': next.weir = measure.weir?.filter(w => w.pos !== pos); break;
    case 'ratchet': next.ratchet = edge(measure.ratchet ?? []); break;
    case 'ash':
      next.wet = measure.wet?.filter(p => p !== pos);
      next.ash = measure.ash?.filter(p => p !== pos);
      break;
    case 'vigil': case 'offering': case 'capstone': case 'undercroft':
      next[target.affliction] = measure[target.affliction]?.filter(p => p !== pos);
      break;
    case 'fading':
    case 'stained': next.stained = (measure.stained ?? []).filter((point) => point.pos !== pos); break;
    case 'locked': next.locked = (measure.locked ?? []).filter((point) => point.pos !== pos); break;
    case 'alternating': next.alternating = (measure.alternating ?? []).filter((p) => p !== pos); break;
    case 'severance': next.severed = edge(measure.severed); break;
    case 'discord': next.discord = edge(measure.discord ?? []); break;
  }
  // A kind with no mark left is gone from the Measure's list.
  const left = (kind: KeyTarget['affliction']) => keyTargetsOf(next).some((entry) => entry.affliction === kind);
  next = { ...next, afflictions: measure.afflictions.filter((kind) => kind !== target.affliction || left(kind)) };
  const challenge = { ...state.challenge, measure: next };
  const unlocked: GameState = { ...state, challenge, memory: useRelic(state.memory, 'the-black-key') };
  const finished = conclude({ ...unlocked, completedMills: standing(unlocked, unlocked.board) });
  return { ok: true, ...finished, score: emptyScore() };
}

/** Points where The Lodestone may set the stone in hand, trading it for the stone there. */
export function exchangeTargets(state: GameState, handIndex: number): number[] {
  if (state.phase !== 'playing' || state.actions <= 0 || !relicReady(state, 'the-lodestone')) return [];
  const incoming = state.hand[handIndex];
  if (!incoming) return [];
  return state.board.flatMap((stone, pos) => {
    if (!stone || stone.spectral || moveBlock(state, pos) || springBlocked(state, incoming, pos)) return [];
    const vacated = state.board.slice();
    vacated[pos] = null;
    return spatialBlock(state, pos, incoming, false) || entryBlock(entryContext(state, vacated), arrival(state, incoming, pos), pos) ? [] : [pos];
  });
}

function exchanged(state: GameState, handIndex: number, pos: number): { board: (Stone | null)[]; hand: Stone[]; incoming: Stone; outgoing: Stone } {
  const incoming = state.hand[handIndex];
  const outgoing = state.board[pos] as Stone;
  const board = state.board.slice();
  board[pos] = incoming;
  const hand = state.hand.slice();
  hand[handIndex] = unmask(outgoing);
  return { board, hand, incoming, outgoing };
}

/** What The Lodestone's exchange would score: read as a placement. */
export function previewExchange(state: GameState, handIndex: number, pos: number): ActionScore | null {
  if (!exchangeTargets(state, handIndex).includes(pos)) return null;
  const { board, hand, incoming } = exchanged(state, handIndex, pos);
  const settled = turnedFor(state, incoming, pos);
  return evaluateTransition(inked(settled, scoreQuery(settled, board, 'place', incoming.id, hand, pos)));
}

/**
 * The Lodestone: for one action, once a Measure, the stone in hand takes the place of a stone on the
 * board that may move, and that stone takes its slot in the hand. Scored as a placement; nothing is drawn.
 */
export function exchangeStone(state: GameState, handIndex: number, pos: number): ActionResult {
  if (state.phase !== 'playing') return fail(state, 'not-playing');
  if (state.actions <= 0) return fail(state, 'no-actions');
  if (!relicReady(state, 'the-lodestone')) return fail(state, 'spent');
  if (!state.hand[handIndex]) return fail(state, 'bad-hand');
  if (!exchangeTargets(state, handIndex).includes(pos)) return fail(state, state.board[pos] ? moveBlock(state, pos) ?? 'blocked' : 'empty-origin');
  const { board, hand, incoming, outgoing } = exchanged(state, handIndex, pos);
  const used = { ...turnedFor(state, incoming, pos), memory: useRelic(state.memory, 'the-lodestone') };
  return commit(used, board, hand, state.bag, state.discard, hand, {
    kind: 'exchange', stoneId: incoming.id, to: pos, partnerId: outgoing.id, partnerFrom: pos, turned: turnBetween(state, used),
  });
}

export interface WheelTurn {
  ring: number;
  direction: 1 | -1;
}

// Llull's Wheels shift all eight slots at once. The fixed centre of the Nexus
// belongs to no ring. Read entry rules against the complete destination board.
function wheelPosition(state: GameState, turn: WheelTurn, planet = false) {
  if (state.phase !== 'playing' || state.actions <= 0 || (!planet && !relicReady(state, 'revolving-door'))) return null;
  const { ring, direction } = turn;
  const geometry = boardNow(state);
  if (!Number.isInteger(ring) || ring < 0 || ring >= geometry.rings.length ||
      (direction !== 1 && direction !== -1)) return null;
  const measure = measureOf(state);
  const board = state.board.slice();
  const convoy: NonNullable<CommitOptions['convoy']> = [];
  const start = ring * 8;
  for (let slot = 0; slot < 8; slot++) {
    const from = start + slot;
    const to = start + (slot + direction + 8) % 8;
    const stone = state.board[from];
    // As with the Tablet, a ghost stays on its point until displaced or faded.
    board[to] = stone && !stone.spectral ? stone : state.board[to]?.spectral ? state.board[to] : null;
    if (!stone || stone.spectral) continue;
    if (moveBlock(state, from) || isSevered(measure, from, to)) return null;
    convoy.push({ id: stone.id, from, to });
  }
  if (!convoy.length) return null;
  const landed = arrivals(state, board);
  const closed = closedNow(state);
  for (const { to } of convoy) {
    const other = landed.slice();
    other[to] = null;
    if (closed.has(to) || spatialBlock(state, to, landed[to]!, true, landed) || entryBlock(entryContext(state, other), landed[to]!, to)) return null;
  }
  return { board, convoy };
}

export function wheelTurns(state: GameState): WheelTurn[] {
  if (!relicReady(state, 'revolving-door')) return [];
  return boardNow(state).rings.flatMap((_, ring) =>
    ([1, -1] as const).map(direction => ({ ring, direction })).filter(turn => wheelPosition(state, turn)));
}

export function previewWheel(state: GameState, turn: WheelTurn) {
  const next = wheelPosition(state, turn);
  if (!next) return null;
  const query = inked(state, scoreQuery(state, next.board, 'move', null, state.hand, null));
  return { board: arrivals(state, next.board).slice(), score: evaluateTransition({ ...query, ...convoyQuery(query, next.convoy) }) };
}

export function turnWheel(state: GameState, turn: WheelTurn): ActionResult {
  const next = wheelPosition(state, turn);
  if (!next) return fail(state, 'blocked');
  const used = { ...state, memory: useRelic(state.memory, 'revolving-door') };
  return commit(used, next.board, state.hand, state.bag, state.discard, state.hand, {
    kind: 'wheel', stoneId: '', wheel: { ...turn, ids: next.convoy.map(step => step.id) },
  }, { convoy: next.convoy });
}

/** A step of The Procession: the leading stone, the one behind it, and the point ahead. */
export interface ProcessionStep {
  lead: number;
  follow: number;
  to: number;
}

/**
 * Processions open now: two stones side by side on a straight run of three connected points, the
 * point ahead of the leader empty and open, both stones free to move, neither connection severed,
 * and each stone allowed onto its new point.
 */
export function processionSteps(state: GameState): ProcessionStep[] {
  if (state.phase !== 'playing' || state.actions <= 0 || !relicReady(state, 'the-procession')) return [];
  const geometry = boardNow(state);
  const measure = measureOf(state);
  const closed = closedNow(state);
  const steps: ProcessionStep[] = [];
  for (let lead = 0; lead < state.board.length; lead++) {
    const leader = state.board[lead];
    if (!leader || leader.spectral || moveBlock(state, lead)) continue;
    for (const follow of geometry.neighbors[lead]) {
      const follower = state.board[follow];
      if (!follower || follower.spectral || moveBlock(state, follow) || isSevered(measure, follow, lead)) continue;
      for (const to of geometry.neighbors[lead]) {
        if (to === follow || state.board[to] || closed.has(to) || isSevered(measure, lead, to)) continue;
        if (!straightRun(geometry, follow, lead, to)) continue;
        const board = arrivals(state, processionBoard(state, { lead, follow, to }));
        const without = (pos: number) => { const copy = board.slice(); copy[pos] = null; return entryContext(state, copy); };
        if (spatialBlock(state, to, board[to]!, true, board) || spatialBlock(state, lead, board[lead]!, true, board)) continue;
        if (entryBlock(without(to), board[to]!, to) || entryBlock(without(lead), board[lead]!, lead)) continue;
        steps.push({ lead, follow, to });
      }
    }
  }
  return steps;
}

/** Three points on one straight line, `middle` between the others. */
function straightRun(geometry: BoardGeometry, a: number, middle: number, b: number): boolean {
  // On The Firmament an arc of a ring runs as straight as a line does elsewhere.
  if (geometry.id === 'firmament') return geometry.mills.some((line) => line[1] === middle && line.includes(a) && line.includes(b));
  const p = geometry.points[a], m = geometry.points[middle], q = geometry.points[b];
  const cross = (m.x - p.x) * (q.y - p.y) - (m.y - p.y) * (q.x - p.x);
  if (Math.abs(cross) > 1e-6) return false;
  return (m.x - p.x) * (q.x - m.x) + (m.y - p.y) * (q.y - m.y) > 0;
}

/** The board after a procession: the leader steps ahead, the follower into its place, and a Phantom follower leaves a ghost. */
function processionBoard(state: GameState, step: ProcessionStep): (Stone | null)[] {
  const board = state.board.slice();
  const leader = board[step.lead] as Stone;
  const follower = board[step.follow] as Stone;
  board[step.to] = leader;
  board[step.lead] = follower;
  board[step.follow] = null;
  if (activeNature(state, step.follow, 'phantom')) {
    board[step.follow] = phantomGhost(state, follower, step.follow);
  }
  return board;
}

function convoyOf(state: GameState, step: ProcessionStep) {
  return [
    { id: (state.board[step.lead] as Stone).id, from: step.lead, to: step.to },
    { id: (state.board[step.follow] as Stone).id, from: step.follow, to: step.lead },
  ];
}

/**
 * How stones that slid together read to the scorer. Each has stood no earlier action on the point it
 * entered, the follower on the leader's old point too, and a Phantom follower's ghost is new on its own.
 */
function convoyQuery(query: ScoreQuery, convoy: NonNullable<CommitOptions['convoy']>): Partial<ScoreQuery> {
  const touched = new Set(convoy.flatMap((step) => [step.from, step.to]));
  return { convoy, movedFrom: null, tenure: query.tenure?.map((stay, pos) => (touched.has(pos) ? 0 : stay)) };
}

/** What The Procession would score: both stones have moved before any line is read. */
export function previewProcession(state: GameState, step: ProcessionStep): ActionScore | null {
  if (!processionSteps(state).some((entry) => entry.lead === step.lead && entry.follow === step.follow && entry.to === step.to)) return null;
  const board = processionBoard(state, step);
  const query = inked(state, scoreQuery(state, board, 'move', (state.board[step.lead] as Stone).id, state.hand, step.to));
  return evaluateTransition({ ...query, ...convoyQuery(query, convoyOf(state, step)) });
}

/**
 * The Procession: for one action, once a Measure, two stones side by side slide one point together
 * along their line. Mills are read once both have moved.
 */
export function processionMove(state: GameState, step: ProcessionStep): ActionResult {
  if (state.phase !== 'playing') return fail(state, 'not-playing');
  if (state.actions <= 0) return fail(state, 'no-actions');
  if (!relicReady(state, 'the-procession')) return fail(state, 'spent');
  if (!processionSteps(state).some((entry) => entry.lead === step.lead && entry.follow === step.follow && entry.to === step.to)) return fail(state, 'blocked');
  const board = processionBoard(state, step);
  const leader = state.board[step.lead] as Stone;
  const follower = state.board[step.follow] as Stone;
  const used = { ...state, memory: useRelic(state.memory, 'the-procession') };
  return commit(used, board, state.hand, state.bag, state.discard, state.hand, {
    kind: 'procession', stoneId: leader.id, from: step.lead, to: step.to,
    partnerId: follower.id, partnerFrom: step.follow, partnerTo: step.lead,
  }, { convoy: convoyOf(state, step) });
}

/**
 * Standing lines the stone in hand may be given up for at The Sacrificial Altar: lines of its color,
 * or any ordinary line for a wild stone. The Broken Serpent and The Unchanging let a line score
 * directly only once a Measure, so a line that has scored is not offered while they rule.
 */
export function altarTargets(state: GameState, handIndex: number): number[] {
  if (state.phase !== 'playing' || state.actions <= 0 || !relicReady(state, 'the-sacrificial-altar')) return [];
  const stone = state.hand[handIndex];
  if (!stone) return [];
  const rules = suppressionOfState(state);
  const wild = isWildStone(stone, false, false, !rules.inscriptions) || temporaryWilds(state).includes(stone.id);
  const scored = new Set(rules.once ? [...state.scoredLines, ...(state.memory.replayedLines ?? [])] : []);
  const lines = standingColors(scoreQuery(state, state.board, 'place', null, state.hand, null));
  return lines
    .filter((line) => isOrdinaryColor(line.color) && (wild || stone.color === line.color) && !scored.has(line.millId))
    .map((line) => line.millId);
}

function sacrificed(state: GameState, handIndex: number): { hand: Stone[]; bag: Stone[]; discard: Stone[]; stone: Stone } {
  const stone = state.hand[handIndex];
  const hand = state.hand.slice();
  let bag = state.bag;
  if (bag.length > 0 && !overfullHand(state)) {
    hand[handIndex] = bag[0];
    bag = bag.slice(1);
  } else {
    hand.splice(handIndex, 1);
  }
  return { hand, bag, discard: [...state.discard, stone], stone };
}

/**
 * What The Sacrificial Altar would score: the line again, its stones' abilities included. The hand is
 * read as a placement's is, without the stone given up and before the draw, so the bag stays unread.
 */
export function previewAltar(state: GameState, handIndex: number, millId: number): ActionScore | null {
  if (!altarTargets(state, handIndex).includes(millId)) return null;
  const unplayed = state.hand.filter((_, index) => index !== handIndex);
  const query = offTheClock(scoreQuery(state, state.board, 'place', null, unplayed, null));
  return evaluateTransition({ ...query, action: 'event', altar: millId });
}

/**
 * The Sacrificial Altar: once a Measure, for no action, give up a stone in hand of a standing line's
 * color; that line scores again at once, its stones' abilities included. The stone goes to the
 * discard pile and the hand draws as usual. It is not a Discard: discard relics do not answer it.
 */
export function sacrificeStone(state: GameState, handIndex: number, millId: number): ActionResult {
  if (state.phase !== 'playing') return fail(state, 'not-playing');
  if (state.actions <= 0) return fail(state, 'no-actions');
  if (!relicReady(state, 'the-sacrificial-altar')) return fail(state, 'spent');
  if (!state.hand[handIndex]) return fail(state, 'bad-hand');
  if (!altarTargets(state, handIndex).includes(millId)) return fail(state, 'bad-target');
  const { hand, bag, discard, stone } = sacrificed(state, handIndex);
  const unplayed = state.hand.filter((_, index) => index !== handIndex);
  const used = { ...state, memory: useRelic(state.memory, 'the-sacrificial-altar') };
  return commit(used, state.board.slice(), hand, bag, discard, unplayed, { kind: 'altar', stoneId: stone.id, line: millId }, {
    event: true, cost: 0,
  });
}

/**
 * The Smaragdine Tablet, read without changing anything: every stone turned half a circle about the
 * board's center, what that would score, and why it may not be done. Engravings, Auspices and
 * Afflictions stay where they are, and so does a Phantom's ghost, which cannot move: it fades if a
 * turned stone takes its point.
 */
export function previewInvert(state: GameState): InversionPreview {
  const geometry = boardNow(state);
  const map = inversionOf(geometry);
  const board: (Stone | null)[] = emptyBoard(geometry);
  state.board.forEach((stone, pos) => { if (stone && !stone.spectral) board[map[pos]] = arrival(state, stone, map[pos]); });
  state.board.forEach((stone, pos) => { if (stone?.spectral && !board[pos]) board[pos] = stone; });
  const refuse = (reason: InversionPreview['reason'], illegal: number[] = []): InversionPreview => ({ map, board, score: null, illegal, reason });
  if (state.phase !== 'playing' || state.actions <= 0 || !relicReady(state, 'the-inverted-world')) return refuse('spent');
  if (!state.board.some((stone) => stone && !stone.spectral)) return refuse('empty');
  const measure = measureOf(state);
  if (suppressionFor(measure).fixed) return refuse('fixed');
  const moving = state.board.flatMap((stone, pos) => (stone && !stone.spectral && map[pos] !== pos ? [pos] : []));
  const bound = moving.filter((pos) => isBound(measure, pos));
  if (bound.length) return refuse('bound', bound);
  // As the board stands now: a stone cannot keep a point open for itself by arriving on it.
  const closed = closedNow(state);
  const shut = [...closed].filter(pos => moving.includes(pos) || moving.includes(map[pos]));
  if (shut.length) return refuse('closed', shut);
  const colors = moving.map((pos) => map[pos]).filter((to) => {
    const vacated = board.slice();
    vacated[to] = null;
    return !!spatialBlock(state, to, board[to]!, false, board, false) || !!entryBlock(entryContext(state, vacated), board[to] as Stone, to);
  });
  if (colors.length) return refuse('color', colors);
  const query = offTheClock(scoreQuery(state, board, 'place', null, state.hand, null));
  const forced = standingLines(query);
  const score = evaluateTransition({ ...query, action: 'event', forced, tenure: inverseTenure(state, map, board) });
  return { map, board, score, illegal: [], reason: null };
}

/** Tenure after the turn: a stone that moved has just arrived; one on the center, or a ghost, stays as it was. */
function inverseTenure(state: GameState, map: readonly number[], board: readonly (Stone | null)[]): number[] {
  return board.map((stone, to) => {
    if (!stone) return 0;
    if (stone.spectral) return state.memory.tenure[to] ?? 0;
    const from = map.indexOf(to);
    return from === to ? state.memory.tenure[to] ?? 0 : 0;
  });
}

/**
 * The Smaragdine Tablet: once a Measure, for no action, every stone turns half a circle about the
 * board's center. Every line standing afterward scores once, in its new place, as one event.
 */
export function invertWorld(state: GameState): ActionResult {
  const preview = previewInvert(state);
  if (!preview.score) return fail(state, preview.reason ?? 'blocked');
  const { map, board } = preview;
  const query = scoreQuery(state, board, 'place', null, state.hand, null);
  const forced = standingLines(query);
  const tenure = inverseTenure(state, map, board);
  const used: GameState = { ...state, memory: { ...useRelic(state.memory, 'the-inverted-world'), tenure } };
  return commit(used, board, state.hand, state.bag, state.discard, state.hand, { kind: 'invert', stoneId: '' }, {
    event: true, forced, cost: 0,
  });
}

export function burinLines(state: GameState): BurinLine[] {
  const offer = state.memory.burin;
  if (state.phase !== 'playing' || !offer || !relicReady(state, 'the-self-cutting-burin')) return [];
  return [offer, ...(offer.additional ?? [])];
}

/**
 * The Self-Cutting Burin: copy an engraving from one point of the mill just completed onto an
 * unengraved point of the same mill, for good. Once a Measure, while the offer stands.
 */
export function engraveCopy(state: GameState, from: number, to: number, engraving?: EngravingId): ActionResult {
  if (state.phase !== 'playing') return fail(state, 'not-playing');
  const lines = burinLines(state);
  if (!lines.length) return fail(state, 'spent');
  if (!lines.some(line => line.from.includes(from) && line.to.includes(to))) return fail(state, 'bad-target');
  if ((state.engravings[to]?.length ?? 0) > 0) return fail(state, 'engraved');
  const source = state.engravings[from] ?? [];
  const id = engraving ?? source.find((entry) => !pairedEngraving(entry) && canHostEngraving(state.boardId, to, entry));
  if (!id || !source.includes(id) || pairedEngraving(id) || !canHostEngraving(state.boardId, to, id)) return fail(state, 'bad-target');
  const engravings = state.engravings.map((list, pos) => (pos === to ? [id] : list));
  const memory = { ...useRelic(state.memory, 'the-self-cutting-burin'), burin: null };
  // Nothing scores: a line the copy lets stand (a Prismatic making its stone wild) scores when it is next formed.
  const next: GameState = { ...state, engravings, memory };
  return { ok: true, state: { ...next, completedMills: standing(next, next.board) } };
}

/**
 * The Great Work: turn one stone beside the mill just completed to the mill's color for the
 * rest of the Measure. A mill this completes scores at once, as an event that offers no transmutation.
 */
export function transmuteStone(state: GameState, offerIndex: number, pos: number): ActionResult {
  if (state.phase !== 'playing') return fail(state, 'not-playing');
  if (state.actions <= 0) return fail(state, 'no-actions');
  if (!activeRelics(state).includes('the-great-transmutation')) return fail(state, 'spent');
  const offers = state.memory.transmute ?? [];
  const offer = offers[offerIndex];
  if (!offer || !offer.targets.includes(pos)) return fail(state, 'bad-target');
  // The board may have changed since the offer was made: read the stone again.
  if (!transmuteTargets(state, offer.millId, offer.color).includes(pos)) return fail(state, 'blocked');
  const stone = state.board[pos] as Stone;
  const board = state.board.slice();
  board[pos] = { ...stone, color: offer.color };
  // A borrowed face already expires on departure. Never bank its temporary color.
  const original = stone.borrowed || (state.memory.transmuted ?? []).some((entry) => entry.id === stone.id)
    ? state.memory.transmuted ?? []
    : [...(state.memory.transmuted ?? []), { id: stone.id, color: stone.color as OrdinaryColor }];
  const remaining = suppressionOfState(state).relicsOnce ? [] : offers.filter((_, index) => index !== offerIndex);
  const memory: RoundMemory = { ...state.memory, transmuted: original, transmute: remaining };
  return commit({ ...state, memory }, board, state.hand, state.bag, state.discard, state.hand, {
    kind: 'transmute', stoneId: stone.id, to: pos, line: offer.millId,
  }, { event: true, cost: 0, previous: state.completedMills });
}

/** What turning the stone would score, read without changing anything. */
export function previewTransmute(state: GameState, offerIndex: number, pos: number): ActionScore | null {
  if (state.phase !== 'playing' || state.actions <= 0 || !activeRelics(state).includes('the-great-transmutation')) return null;
  const offer = state.memory.transmute?.[offerIndex];
  if (!offer || !offer.targets.includes(pos) || !transmuteTargets(state, offer.millId, offer.color).includes(pos)) return null;
  const board = state.board.slice();
  board[pos] = { ...(board[pos] as Stone), color: offer.color };
  const query = offTheClock(scoreQuery(state, board, 'place', null, state.hand, null));
  return evaluateTransition({ ...query, action: 'event' });
}

/**
 * The Wandering Sigil: in the Workshop, once a visit, move one engraving from a point to a point
 * with none. It keeps its kind; nothing is paid.
 */
export function relocateEngraving(state: GameState, from: number, to: number, engraving?: EngravingId): ActionResult {
  if (state.phase !== 'shop' || !state.shop) return fail(state, 'bad-shop');
  if (!state.relics.includes('the-wandering-sigil')) return fail(state, 'spent');
  const visit = visitOf(state.shop);
  const used = visit.sigilUses ?? Number(!!visit.sigil);
  if (used >= copies(state.relics, 'the-wandering-sigil')) return fail(state, 'sold');
  const source = state.engravings[from] ?? [];
  const id = engraving ?? source[0];
  if (!Number.isInteger(from) || !Number.isInteger(to) || from === to || !id || !source.includes(id) || !canHostEngraving(state.boardId, to, id)) return fail(state, 'bad-target');
  if (to < 0 || to >= state.engravings.length || (state.engravings[to]?.length ?? 0) > 0) return fail(state, 'engraved');
  const engravings = state.engravings.map((list, pos) => {
    if (pos === from) return list.filter((entry, index) => index !== list.indexOf(id) || entry !== id);
    if (pos === to) return [id];
    return list;
  });
  const shop = cloneShop(state.shop);
  shop.visit = { ...visitOf(shop), sigilUses: used + 1, sigil: true };
  const relocate = ([a, b]: [number, number]): [number, number] => [a === from ? to : a, b === from ? to : b];
  return { ok: true, state: {
    ...state, engravings, shop,
    ...(id === 'wormhole' && state.wormholes ? { wormholes: state.wormholes.map(relocate) } : {}),
    ...(id === 'aqueduct' && state.aqueducts ? { aqueducts: state.aqueducts.map(relocate) } : {}),
  } };
}

/** How a step reads to the scorer and the Measure, when it is not a plain placement, slide or discard. */
interface CommitOptions {
  unwind?: boolean;
  whirlpool?: number;
  movementRelic?: 'the-wake' | 'the-reversal';
  /** One offering per chosen direct mill. Re-evaluate from the same pre-action state. */
  pyres?: { millId: number; stone: Stone }[];
  /** An event scores without a stone being placed or slid: The Sacrificial Altar, The Smaragdine Tablet, The Great Work. */
  event?: boolean;
  /** Lines an event scores again whatever stood before it. */
  forced?: number[];
  /** Stones that slid together in The Procession or Llull's Wheels. */
  convoy?: { id: string; from: number; to: number }[];
  /** Actions the step spends. Events spend none. */
  cost?: number;
  /** The lines standing before the step, when not `state.completedMills`. */
  previous?: number[];
  /** A move that scores without advancing the Measure's clock. */
  free?: boolean;
}

// Record the actual shape, regardless of which formation won scoring priority.
// A single corner is enough to start finding the ring tools on the ladder.
function noteRings(before: GameState, state: GameState): GameState {
  const n = state.relics.includes('carpenters-square') ? copies(activeRelics(state), 'carpenters-square') : 0;
  let { corner, seven } = state.virtues ?? {};
  if (!n && corner && seven) return state;
  // Until a first side stands or seven stones are down, there is nothing to award.
  if (!state.completedMills.length && (seven || state.board.filter(Boolean).length < 7)) return state;
  const geo = boardNow(state);
  let memory = state.memory;
  geo.rings.forEach((sides, ring) => {
    const lines = sides.filter(id => state.completedMills.includes(id) && geo.mills[id].every(i => state.board[i]));
    if (n && !memory.squareRings?.includes(ring) && lines.some(id => !before.completedMills.includes(id))) {
      memory = { ...memory, squareRings: [...(memory.squareRings ?? []), ring],
        squareFree: [...(memory.squareFree ?? []), ...Array<number>(n).fill(ring)] };
    }
    if (!corner && lines.length >= 2 && lines.some(a => lines.some(b =>
        a !== b && geo.mills[a].some(i => geo.mills[b].includes(i))))) corner = true;
    if (!seven) {
      const points = new Set(sides.flatMap(id => geo.mills[id]));
      const stones = [...points].flatMap(i => state.board[i] ?? []);
      if (points.size === 8 && stones.length === 7 && isOrdinaryColor(stones[0].color) &&
          stones.every(s => !s.spectral && s.color === stones[0].color)) seven = true;
    }
  });
  if (corner === state.virtues?.corner && seven === state.virtues?.seven && memory === state.memory) return state;
  return { ...state, memory, virtues: { ...state.virtues, corner, seven } };
}

// Count occupied sides just as Perfect Ring does. Standing lines include mills silenced by an
// Omen, but never count a replay as a new side. Simultaneous sides follow the board's line order.
function ringSideColor(state: GameState, query: ScoreQuery, threshold: 2 | 3): OrdinaryColor | undefined {
  const geometry = playGeometry(state);
  const full = (board: ScoreQuery['board'], id: number) =>
    geometry.mills[id].every(pos => board[pos]);
  const before = new Set(state.completedMills.filter(id => full(state.board, id)));
  const lines = standingColors(query).filter(line => full(query.board, line.millId));
  for (const sides of geometry.rings) {
    if (sides.filter(id => before.has(id)).length >= threshold) continue;
    const standing = lines.filter(line => sides.includes(line.millId));
    const kept = standing.filter(line => before.has(line.millId)).length;
    const reached = standing.filter(line => !before.has(line.millId))[threshold - 1 - kept];
    if (reached && isOrdinaryColor(reached.color)) return reached.color;
  }
}

/** Relics that remember one kind of formation for the rest of the Attempt, and what each one adds. */
const FORMATION_GROWTH: readonly (readonly [RelicId, FormationId, number])[] = [
  ['the-mended-vessel', 'restoration', 12],
  ['the-pontifex', 'bridge', 30],
  ['the-iris-glass', 'spectrum', 50],
];

function completions(score: ActionScore, id: FormationId): number {
  return isDirectFormation(id)
    ? score.mills.filter(mill => mill.formation === id).length
    : score.achievements.filter(award => award.id === id).length;
}

/**
 * Geode. Each action in which one scores in a direct mill cracks it a little; the third opens it for good.
 * A silent nature does not crack, and neither does a ghost or a borrowed face, which is no Geode.
 * A stone that shatters is gone before it can open, unless The Black Testament brings it back.
 */
function crackGeodes(state: GameState, score: ActionScore): { state: GameState; opened: NonNullable<ActionResult['geodes']> } {
  const opened: NonNullable<ActionResult['geodes']> = [];
  const geometry = playGeometry(state);
  const scored = new Map<string, number>();
  for (const mill of score.mills) for (const pos of geometry.mills[mill.millId]) {
    const stone = state.board[pos];
    if (stone && score.shattered?.includes(stone.id) && !score.relics.includes('black-testament')) continue;
    if (stone && !stone.spectral && !stone.borrowed && activeNature(state, pos, 'geode')) scored.set(stone.id, pos);
  }
  if (!scored.size) return { state, opened };
  const rule = activeRelics(state).includes('the-assayers-hammer') ? GEODE.hammered : GEODE;
  const next = remap(state, (stone) => {
    const position = scored.get(stone.id);
    if (position == null) return stone;
    const cracks = (stone.cracks ?? 0) + 1;
    if (cracks < rule.cracks) return { ...stone, cracks };
    const nature = geodeNature(state.seed, stone.id);
    opened.push({ stoneId: stone.id, position, nature, amount: rule.growth });
    const { cracks: _, ...rest } = stone;
    return { ...rest, intrinsic: nature, rarity: rarityOf(nature), baseValue: limitInventory(stone.baseValue + rule.growth) };
  });
  if (!opened.length) return { state: next, opened };
  let earned: GameState = { ...next, virtues: { ...next.virtues, geodes: (next.virtues?.geodes ?? 0) + opened.length } };
  if (activeRelics(state).includes('divining-rod')) for (const gem of opened) {
    gem.gift = ROD_GIFTS[gem.nature];
    const rewarded = geodeGift(earned, gem.nature);
    if (gem.gift && rewarded.relics === earned.relics) gem.cash = rewarded.money - earned.money;
    earned = rewarded;
  }
  return { state: earned, opened };
}

/** Chimera. Each one takes its nature as the Measure begins, and sheds it when the stones go back to the bag. */
function disguise(state: GameState, relics: boolean): GameState {
  if (!allStones(state).some(stone => stone.chimera || intrinsicOf(stone) === 'chimera')) return state;
  const bestiary = relics && state.relics.includes('the-bestiary');
  return remap(state, stone => stone.chimera || intrinsicOf(stone) === 'chimera'
    ? { ...stone, chimera: true, intrinsic: chimeraNature(state.seed, stone.id, state.round, bestiary) } : stone);
}

function shed(stone: Stone): Stone {
  if (!stone.chimera) return stone;
  const { chimera: _, ...rest } = stone;
  return { ...rest, intrinsic: 'chimera' };
}

/**
 * What a score earns beside its points, whether an action or a turning board made it: extra actions,
 * and the marks that keep each of them from paying twice. `left` is the count of actions still to spend.
 */
function scoreRewards(state: GameState, score: ActionScore, board: ScoreQuery['board'], memory: RoundMemory, left: number) {
  const relics = activeRelics(state);
  const extra: NonNullable<ActionResult['extraActions']> = [];
  if (score.relics.includes('promissory-note')) {
    memory = useRelic(memory, 'promissory-note');
    extra.push({ relic: 'promissory-note', count: 1 });
  }
  if (score.junctions?.length) {
    const seen = memory.junctions ?? [];
    const junctions = [...new Set([...seen, ...score.junctions])];
    const count = Math.min(2, junctions.length) - Math.min(2, seen.length);
    if (count && relics.includes('brass-hinge')) extra.push({ relic: 'brass-hinge', count });
    memory = { ...memory, junctions };
    if (!seen.length && relics.includes('millwrights-axle')) {
      const pos = junctions[0];
      const { id, reflects } = board[pos]!;
      memory.axle = { pos, id, ...(reflects ? { reflects } : {}) };
    }
  }
  const work = countPlainMills(state, score, relics);
  if (work?.actions) extra.push({ relic: 'the-journeyman', count: work.actions });
  const wicks = wickActions(state, score);
  if (wicks) extra.push({ relic: 'third-wick', count: wicks });
  if (relics.includes('the-turnstile') && !state.roundFormationCounts.exchange && score.mills.some(m => m.formation === 'exchange')) {
    extra.push({ relic: 'the-turnstile', count: 2 * copies(relics, 'the-turnstile') });
  }
  if (relics.includes('the-twin-cupels') && !state.roundFormationCounts.double && score.double) {
    extra.push({ relic: 'the-twin-cupels', count: 2 * copies(relics, 'the-twin-cupels') });
  }
  if (score.aftermath.separateMills && !memory.used?.includes('the-abutments') && relics.includes('the-abutments')) {
    memory = useRelic(memory, 'the-abutments');
    extra.push({ relic: 'the-abutments', count: 2 * copies(relics, 'the-abutments') });
  }
  // Restore the opening allowance before adding independent rewards such as Blue Moon.
  if (relics.includes('the-blue-hour') && relicReady(state, 'the-blue-hour') &&
      score.mills.filter(mill => mill.formation === 'double' && mill.color === 'blue').length >= 2) {
    memory = useRelic(memory, 'the-blue-hour');
    const count = state.openingActions - left;
    if (count > 0) extra.push({ relic: 'the-blue-hour', count });
  }
  const colorsScored = { ...memory.colorsScored };
  for (const mill of score.mills) {
    if (mill.color === 'trinity') continue;
    const n = colorsScored[mill.color] = (colorsScored[mill.color] ?? 0) + 1;
    if (mill.color === 'blue' && n % 3 === 0 && relics.includes('blue-moon')) {
      extra.push({ relic: 'blue-moon', count: copies(relics, 'blue-moon') });
    }
  }
  if (relics.includes('threefold-pact')) {
    const distinct = (counts: typeof colorsScored) => COLORS.filter(color => counts[color]).length;
    const secondColor = distinct(memory.colorsScored ?? {}) < 2 && distinct(colorsScored) >= 2;
    const count = Number(secondColor) + score.achievements.filter(a => a.id === 'spectrum').length;
    if (count) extra.push({ relic: 'threefold-pact', count: count * copies(relics, 'threefold-pact') });
  }
  return { memory: { ...memory, colorsScored }, extra, work: work?.progress };
}

/** A Tide gives its action back once the line through it is complete. */
const tideActions = (score: ActionScore) => score.boons.reduce((sum, boon) => sum + boon.actions, 0);

/** Uses up the Auspices a score woke. The lines that woke each are kept only for The Second Sun, which reads them. */
function auspicesAfter(state: GameState, { boons }: ActionScore) {
  return boons.length ? spend(state.auspices, activeRelics(state).includes('the-second-sun') ? boons : boons.map((boon) => boon.pos)) : state.auspices;
}

function commit(
  state: GameState,
  board: (Stone | null)[],
  refilledHand: Stone[],
  remainingBag: Stone[],
  discard: Stone[],
  unplayed: readonly Stone[],
  motion: Motion,
  options: CommitOptions = {},
): ActionResult {
  const initialBoard = board;
  const incoming = arrivals(state, board);
  if (incoming !== board) board = incoming.slice();
  const arrived = motion.to ?? null;
  const placed = motion.kind === 'place' || motion.kind === 'exchange';
  const chalked = motion.kind === 'place' && motion.to != null && !!board[motion.to]?.chalk;
  const slid = motion.kind === 'wheel' || motion.kind === 'move' || motion.kind === 'procession' || motion.kind === 'pull';
  const action: ScoreQuery['action'] = options.event ? 'event' : slid ? 'move' : 'place';
  // A free step (a Magnetic pull, Reversal or Undertow slide) scores as the move it is, but it is not one of the Measure's
  // actions: no clock turns, no ghost fades, and the relics that answer a step do not hear it.
  const clock = action !== 'event' && !options.free;
  const plain = scoreQuery(
    state,
    board,
    action === 'event' ? 'place' : action,
    action === 'event' || motion.kind === 'discard' || motion.kind === 'wheel' ? null : motion.stoneId,
    unplayed,
    action === 'event' ? null : arrived,
    motion.kind === 'move' || motion.kind === 'pull' ? motion.from ?? null : null,
  );
  const query = clock ? inked(state, plain) : plain;
  const ink = query === plain ? null : inkOn(state, plain.board);
  if (ink) motion = { ...motion, ink: { pos: ink.pos, color: ink.stone.color } };
  const receipt = evaluateTransition({
    ...(clock ? query : offTheClock(query)),
    unwind: options.unwind,
    action,
    ...(motion.flying ? { flying: true } : {}),
    ...(action === 'event' ? { movedStoneId: null, movedFrom: null, placedStoneId: null } : {}),
    ...(motion.engraving === 'reversal' ? { reversal: true } : {}),
    ...(options.whirlpool != null ? { whirlpool: options.whirlpool } : {}),
    ...(options.pyres ? { pyres: options.pyres.map(offer => offer.millId) } : {}),
    ...(motion.kind === 'altar' ? { altar: motion.line } : {}),
    ...(options.forced ? { forced: options.forced } : {}),
    ...(options.convoy ? convoyQuery(query, options.convoy) : {}),
    ...(options.previous ? { previousCompleted: options.previous } : {}),
  });
  // Keep the replay on the receipt for stone effects and presentation. Settlement
  // rules that count newly scored mills must see no direct lines on an Altar event.
  const score = receipt.altarReplay ? { ...receipt, mills: [] } : receipt;
  // No draw is eligible to be sacrificed. Replaying the action also recomputes
  // hand bonuses, payouts, growth, resonance and the verdict with the chosen stone gone.
  const pyres = options.pyres ?? [];
  const pyreStones = score.mills.length ? unplayed.filter(stone => matchesHandColor(stone, 'red')) : [];
  // If a scoring restriction now rules out a line, never take its offering.
  if (pyres.some(p => !score.mills.some(m => m.millId === p.millId && m.hits.some(hit => hit.id === 'pyre')))) {
    return fail(state, 'bad-target');
  }
  const pyreLines = pyreStones.length ? score.mills.flatMap(mill => {
    if (mill.color !== 'red' || pyres.some(p => p.millId === mill.millId)) return [];
    const points = playGeometry(state).mills[mill.millId];
    const cuts = points.reduce((sum, pos) => sum + (activeCut(state, pos, 'pyre') ? copies(state.engravings[pos], 'pyre') : 0), 0);
    return cuts ? [{ millId: mill.millId, points, factor: String(3n ** BigInt(cuts)) }] : [];
  }) : [];
  const pyre = pyreLines.length ? {
    lines: pyreLines,
    stones: pyreStones,
    sacrifice(millId: number, stoneId: string): ActionResult {
      const stone = pyreStones.find(s => s.id === stoneId);
      if (!stone || !pyreLines.some(line => line.millId === millId)) return fail(state, 'bad-target');
      // Compare every offering from the same refill. The ring relics draw later
      // and must never become part of the next alternative's starting hand.
      const remaining = refilledHand.slice();
      const slot = remaining.findIndex(s => s.id === stoneId);
      if (slot < 0) return fail(state, 'bad-hand');
      const draw = remainingBag.length > 0 && remaining.length <= handSize(state);
      if (draw) remaining[slot] = remainingBag[0];
      else remaining.splice(slot, 1);
      return commit(state, initialBoard, remaining, draw ? remainingBag.slice(1) : remainingBag, discard,
        unplayed.filter(s => s.id !== stoneId), motion, { ...options, pyres: [...pyres, { millId, stone }] });
    },
  } : undefined;
  let hand = refilledHand;
  let bag = remainingBag;
  const cost = options.cost ?? 1;
  const settled = settleInstrument(state, score, motion, hand);
  if (clock && writesDown(state) && activeInstrument(state)) settled.instrument.strokes = (state.instrument.strokes ?? 0) + 1;
  let actions = settled.actions + (1 - cost) + tideActions(score);
  let memory = plain.silverMoves ? { ...state.memory, silverMoves: plain.silverMoves } : state.memory;
  const relics = activeRelics(state);
  // Draw after the ordinary refill, in side order if both thresholds were crossed at once.
  // Neither draw changes the hand used to score this action. A miss spends the use too.
  function ringDraw(id: 'the-circlet' | 'the-compass') {
    if (!relicReady(state, id)) return;
    const color = ringSideColor(state, query, id === 'the-circlet' ? 2 : 3);
    if (!color) return;
    memory = useRelic(memory, id);
    const index = bag.findIndex(stone => stone.color === color);
    if (index >= 0) {
      const stone = bag[index];
      if (id === 'the-compass') memory = { ...memory, compassStone: stone.id };
      hand = [...hand, stone];
      bag = bag.filter((_, i) => i !== index);
    }
    return { color, drawn: index >= 0 };
  }
  const circlet = ringDraw('the-circlet');
  const compass = ringDraw('the-compass');
  // Movement and placement permissions can fire on a quiet step without a scoring beat.
  const permissions: RelicId[] = chalked ? ['chalk'] : [];
  if (options.movementRelic) permissions.push(options.movementRelic);
  if (motion.placementRelic) permissions.push(motion.placementRelic);
  if (score.relics.includes('the-penumbra')) memory = { ...memory, penumbraUsed: true };
  if (score.urnBanked != null) memory = { ...memory, funeralUrn: score.urnBanked };
  else if (score.relics.includes('funeral-urn')) memory = { ...memory, funeralUrn: 0 };
  if (score.relics.includes('the-censer')) memory = { ...memory, censer: 0 };
  const extraActions: NonNullable<ActionResult['extraActions']> = [];
  // The Undertow waives the action cost, but a one-use crossing is still spent.
  if (motion.kind === 'move' && motion.from != null && motion.to != null) {
    const partner = state.board[motion.to];
    if (clock && partner && relics.includes('understudy') && !memory.understudies?.includes(partner.id)
        && !activeNature(state, motion.to, 'trickster')) {
      memory = { ...memory, understudies: [...(memory.understudies ?? []), partner.id] };
      permissions.push('understudy');
    }
    const via = motion.flying ? null : passage(state, motion.from, motion.to);
    if (via && !glides(state, motion.from).includes(motion.to)) {
      if (via === 'ferryman') memory = { ...memory, crossingSpentUses: (memory.crossingSpentUses ?? Number(!!memory.crossingSpent)) + 1, crossingSpent: true };
      if (via === 'springboard' || via === 'ferryman') permissions.push(via);
    }
  }
  if (score.spool) memory = useRelic(memory, 'ariadnes-spool');
  const rewards = scoreRewards(state, score, query.board, memory, state.actions - cost);
  memory = rewards.memory;
  extraActions.push(...rewards.extra);
  // A mill The Broken Serpent keeps from scoring is formed all the same: The Stage Door and Glass
  // House, which ask whether an action forms a mill, count it.
  const formed = formedLines(score).length > 0;
  if (clock && motion.kind === 'move' && !memory.minuteUsed && relics.includes('borrowed-minute')) {
    memory = { ...memory, minuteUsed: true };
    if (cost && score.mills.length) extraActions.push({ relic: 'borrowed-minute', count: 1 });
  }
  if (clock && slid && formed && relics.includes('backstage') && !memory.backstage) {
    memory = { ...memory, backstage: true };
    extraActions.push({ relic: 'backstage', count: copies(relics, 'backstage') });
  }
  // The relics that answer the step itself, before its score is kept.
  const step = stepRelics(state, board, score, motion, clock ? action : 'event', memory);
  memory = step.memory;
  extraActions.push(...step.extra);
  if (clock) memory = countQuietActions(memory, score, relics, extraActions);
  if (clock && relics.includes('the-running-mill')) {
    memory = { ...memory, running: score.relics.includes('the-running-mill') ? (memory.running ?? 0) + 1 : 0 };
  }
  for (const bonus of extraActions) actions += bonus.count;
  if (clock) {
    memory = { ...memory, reversed: false, reversalUses: 0, springBlocks: undefined, actionNumber: (memory.actionNumber ?? 0) + 1 };
  }
  if (!memory.sundial && score.mills.length && relics.includes('sundial')) {
    const first = score.mills[0];
    memory = { ...memory, sundial: { exact: first.exact ?? String(first.total), start: memory.actionNumber ?? 0 } };
  }
  if (pyres.length) {
    const offered = new Set(pyres.map(p => p.stone.id));
    settled.instrument.wilds = settled.instrument.wilds.filter(id => !offered.has(id));
    memory = { ...memory, brushed: memory.brushed?.filter(id => !offered.has(id)) };
  }
  if (relics.includes('glass-house') && state.firstMillScored && !formed && clock) memory.shattered = true;
  memory = moonAfter(state, memory, board, score, clock && action === 'move');
  let accompanied = false;
  if (hasRelic(activeRelics(state), 'the-accompanist') && !memory.accompanist && instrumentHelped(state, score, settled)) {
    actions += 3 * copies(relics, 'the-accompanist');
    memory = { ...memory, accompanist: true };
    accompanied = true;
  }
  // A stone the Brush made wild stays wild for its own placement's scoring, and no longer. One given
  // up at The Sacrificial Altar goes to the pile, and its wildness ends there as a discard's does.
  if ((placed || motion.kind === 'altar') && memory.brushed?.includes(motion.stoneId)) {
    memory = { ...memory, brushed: memory.brushed.filter((id) => id !== motion.stoneId) };
  }
  const completedMills = standingLines(query);
  let next: GameState = {
    ...state,
    board,
    hand,
    bag,
    discard,
    ...(pyres.length ? { ashes: [...state.ashes, ...pyres.map(p => p.stone)] } : {}),
    actions,
    instrument: settled.instrument,
    memory,
    completedMills,
    auspices: auspicesAfter(state, score),
  };
  if (memory.copyFrom != null) {
    const copied = board.some((s, pos) => s?.borrowed && s.id !== state.board[pos]?.id);
    const model = state.board[memory.copyFrom];
    if (copied) {
      if (motion.kind === 'place' && motion.to != null && board[motion.to]?.borrowed?.mask) {
        memory = useRelic(memory, 'the-doppelganger');
        permissions.push('the-doppelganger');
      }
      next.memory = { ...memory, copyFrom: undefined };
    } else if (model && board[memory.copyFrom]?.id !== model.id) {
      // The Mask follows the chosen stone, even when a swap replaces it on the old point.
      const to = relicReady(state, 'the-doppelganger') ? board.findIndex(s => s?.id === model.id) : -1;
      next.memory = { ...memory, copyFrom: to < 0 ? undefined : to };
    }
  }
  next = noteRings(state, next);
  if (next.memory.squareRings !== state.memory.squareRings) permissions.push('carpenters-square');
  const boardBeforeUpgrades = next.board.map((entry) => (entry ? { ...entry } : null));
  if (ink) boardBeforeUpgrades[ink.pos] = ink.stone;
  next = { ...next, affinity: observe(state.affinity, score, board, state.scoredLines) };
  next = applyScore(next, receipt);
  if (rewards.work) next.plainWork = rewards.work;
  if (relics.includes('the-ninth-lamp') && score.mills.length) {
    const counted = score.mills.length;
    next = { ...next, lampMills: (state.lampMills ?? 0) + counted, memory: { ...next.memory, lampMills: (next.memory.lampMills ?? 0) + counted } };
  }
  if (score.aftermath.lineColors) next = { ...next, lineColors: score.aftermath.lineColors };
  const learned = learn(next, score);
  next = learned.state;
  // Every line that scores is kept in the Attempt's record, whatever is owned or silenced, so The
  // Pilgrim bought later, or answering again after The Hollow, knows which lines have scored before.
  if (score.mills.length) {
    const lines = new Set(state.pilgrimLines);
    const prior = lines.size;
    for (const mill of score.mills) lines.add(mill.millId);
    if (lines.size > prior) next = { ...next, pilgrimLines: [...lines] };
    if (relics.includes('pilgrim')) next = grow(next, 'pilgrim', (lines.size - prior) * 6);
  }
  if (relics.includes('bellows')) {
    // Only Embers that burned out count, including those that also shattered.
    const spent = board.filter(stone => stone && intrinsicOf(stone) === 'ember' && (score.burnt ?? []).includes(stone.id));
    next = grow(next, 'bellows', spent.length * 12);
  }
  if (relics.includes('timekeeper')) {
    const geometry = playGeometry(state);
    const lines = score.mills.filter(m => geometry.mills[m.millId].some(pos => board[pos]?.intrinsic === 'eternal'));
    next = grow(next, 'timekeeper', lines.length * 25);
  }
  if (!state.spectrumAwarded && score.achievements.some(a => a.id === 'spectrum')) {
    for (const id of relics) if (id === 'rainbow') next = bringNature(next, 'the-colorless-crown');
  }
  if (relics.includes('the-memory-glass')) {
    const pairs = score.achievements.filter(a => a.id === 'reflection').length;
    next = grow(next, 'the-memory-glass', 40 * pairs);
  }
  for (const [id, formation, points] of FORMATION_GROWTH) {
    if (relics.includes(id)) next = grow(next, id, points * completions(score, formation));
  }
  if (relics.includes('the-sounding-board')) {
    next = grow(next, 'the-sounding-board', 4 * new Set(score.resonance.map(award => award.millId)).size);
  }
  if (relics.includes('the-black-drop')) next = grow(next, 'the-black-drop', 20 * (score.absorbed?.length ?? 0));
  if (relics.includes('apprentice')) next = grow(next, 'apprentice', 8 * score.mills.filter(m => m.formation === 'simple').length);
  if (relics.includes('historian')) {
    const fresh = new Set(score.mills.map(m => m.formation).filter(id => !state.memory.seen.includes(id)));
    next = grow(next, 'historian', fresh.size * 8);
  }
  const geodes = crackGeodes(next, score);
  next = geodes.state;
  // The Trinity of Gold pays at the end of the action, and its money counts with the rest.
  if (relics.includes('compound-interest')) next = interestOn(next, limitInventory(next.money + trinityGold(state, score)) - state.money);
  if (clock) next = rewardSurvivor(state, next);
  const relicGrowth = relicsGrown(state, next);
  const snapshot = capture(next);
  snapshot.board = boardBeforeUpgrades;
  next = settleDepartures(next, receipt);
  // Wheels and the Tablet can displace a ghost before scoring, even on a free turn.
  if (motion.kind === 'wheel' || motion.kind === 'invert') {
    const displaced = state.board.flatMap((stone, pos) =>
      stone?.spectral && board[pos]?.id !== stone.id ? [stone.id] : []);
    next = forgetGhosts(next, displaced);
  }
  if (score.fadedGhosts) next = forgetGhosts(next, score.fadedGhosts);
  if (next.memory.copyFrom != null && !next.board[next.memory.copyFrom]) {
    next = { ...next, memory: { ...next.memory, copyFrom: undefined } };
  }
  if (clock) next = fadeGhosts(state, next);
  // The bag is replenished once Embers have gone back: a Rekindling return keeps The Phoenix waiting.
  const risen = afterDraw(next, state.hand.length);
  next = risen.state;
  if (risen.phoenix) next = { ...next, affinity: observeDiscard(next.affinity, ['the-phoenix']) };
  if (motion.kind === 'invert') {
    // Turned stones score on arrival, then start their first stay before
    // Fossil Resin chooses a winner. The Nexus center and ghosts stay put.
    const tenure = next.board.map((stone, pos) => {
      if (!stone) return 0;
      return stone.id === state.board[pos]?.id ? next.memory.tenure[pos] : 1;
    });
    next = { ...next, memory: { ...next.memory, tenure } };
  } else if (motion.wheel && options.convoy) {
    const memory = bumpTenure(state, next.memory, next.board, null);
    for (const { to } of options.convoy) if (next.board[to]) memory.tenure[to] = 1;
    next = { ...next, memory };
  } else if (clock) next = { ...next, memory: bumpTenure(state, next.memory, next.board, arrived, motion.from, motion.partnerFrom) };
  else if (motion.kind === 'place' && (motion.compass || motion.placementRelic) && arrived != null) {
    // A free placement starts a stay just as a free slide does, without aging the rest of the board.
    const tenure = next.memory.tenure.slice();
    tenure[arrived] = next.board[arrived] ? 1 : 0;
    next = { ...next, memory: { ...next.memory, tenure } };
  } else if ((motion.kind === 'pull' || motion.kind === 'move') && motion.from != null && arrived != null) {
    const tenure = pulledTenure(next.memory, motion.from, arrived);
    tenure.tenure[motion.from] = next.board[motion.from] ? 1 : 0;
    if (!next.board[arrived]) tenure.tenure[arrived] = 0;
    next = { ...next, memory: tenure };
  }
  // Seals open, Fractures crack and The Vanishing closes points only after everything else resolved.
  let opened: ActionResult['opened'];
  let vanished: ActionResult['vanished'];
  let cracked: ActionResult['cracked'];
  let shifted = false;
  const measure = measureOf(next);
  if (measure) {
    // An event turns no clock: it is not one of the Measure's actions.
    const slides = slid && measure.seals.some(s => s.kind === 'pilgrim' && !s.open)
      ? state.board.flatMap((s, p) => s && !s.spectral && board[p]?.id !== s.id && board.some(t => t?.id === s.id) ? [s.id] : [])
      : undefined;
    const settledMeasure = settleMeasure(measure, playGeometry(state), next.board, score, clock,
      { before: state.board, landed: board, slides });
    next = { ...next, challenge: { ...next.challenge, measure: settledMeasure.challenge } };
    if (settledMeasure.opened.length) opened = settledMeasure.opened;
    if (settledMeasure.vanished.length) vanished = settledMeasure.vanished;
    if (settledMeasure.cracked.length) cracked = settledMeasure.cracked;
    shifted = closureShifted(measure, settledMeasure.challenge, next.board);
  }
  if (opened || vanished || cracked || shifted) next = { ...next, completedMills: standing(next, next.board) };
  if (suppressionOfState(state).relicsOnce) next = spendRelicTriggers(next, [
    // Permanent flats are passive. Only an actual gain below spends a growth trigger.
    ...score.relics.filter(id => !state.relicGrowth?.[id]),
    ...(geodes.opened.some(g => g.gift) ? ['divining-rod' as const] : []),
    ...permissions,
    ...(circlet ? ['the-circlet' as const] : []),
    ...(compass ? ['the-compass' as const] : []),
    ...extraActions.map(({ relic }) => relic),
    ...relicGrowth.map(({ relic }) => relic),
    ...(accompanied ? ['the-accompanist' as const] : []),
    ...(risen.phoenix ? ['the-phoenix' as const] : []),
    ...(motion.kind === 'transmute' ? ['the-great-transmutation' as const] : []),
  ]);
  next = { ...next, memory: offersAfter(state, next, score, action, motion, !!options.free) };
  next = checkAxle(next);
  next = afterDepthAction(state,next,receipt,clock,motion.kind === 'place' && !chalked,motion);
  const finished = conclude(next);
  const result: ActionResult = {
    ok: true,
    ...(pyre ? { pyre } : {}),
    state: finished.state,
    outcome: finished.outcome,
    ...(finished.replayed ? { replayed: true } : {}),
    score: receipt,
    snapshot,
    motion,
    refunded: settled.refunded,
    ...(accompanied ? { accompanied } : {}),
    ...(circlet ? { circlet } : {}),
    ...(compass ? { compass } : {}),
    ...(extraActions.length ? { extraActions } : {}),
    ...(opened ? { opened } : {}),
    ...(vanished ? { vanished } : {}),
    ...(cracked ? { cracked } : {}),
    ...(geodes.opened.length ? { geodes: geodes.opened } : {}),
    ...(risen.phoenix ? { phoenix: risen.phoenix } : {}),
    ...(learned.practice.length ? { practice: learned.practice } : {}),
    ...(learned.granted.length ? { granted: learned.granted } : {}),
    ...(relicGrowth.length ? { relicGrowth } : {}),
  };
  if (receipt.spoolSize && relicReady(state, 'ariadnes-spool')) {
    result.spool = { size: receipt.spoolSize, unwind: () =>
      commit(state, initialBoard, refilledHand, remainingBag, discard, unplayed, motion, { ...options, unwind: true }) };
  }
  if (!finished.replayed && finished.outcome !== 'lose') {
    const offer = malachiteOffer(next, receipt, result, relics);
    if (offer) result.investment = offer;
  }
  return result;
}

/** The stone that is still the Millwright's Axle, read where the scorer reads it. */
export function axleStone(state: GameState): Stone | null {
  const axle = state.memory.axle;
  const stone = axle && scoredBoard(state, state.board)[axle.pos];
  return axle && isAxle(stone, axle) ? stone : null;
}

function checkAxle(state: GameState): GameState {
  return state.memory.axle && !axleStone(state)
    ? { ...state, memory: { ...state.memory, axle: undefined } } : state;
}

// Resolve after all scoring growth and income, before clear rewards and interest.
// A Double, Echo or Returning Note can score one stone several times in a step.
function malachiteOffer(next: GameState, score: ActionScore, result: ActionResult, relics: readonly RelicId[]): ActionResult['investment'] {
  const price = relics.includes('moneylenders-stone') ? 3 : MALACHITE_PRICE;
  if (next.money < price) return;
  const factor = relics.includes('green-lion') ? 3 : 2;
  const positions = new Map<string, number>();
  for (const mill of [...score.mills, ...replayedMills(score)]) for (const part of mill.parts) {
    if (part.malachite) positions.set(part.stoneId, part.position);
  }
  if (score.returning?.malachite) positions.set(score.returning.stoneId, score.returning.position);
  if (!positions.size) return;
  const invested = next.memory.invested ?? [];
  const stones = allStones(next).flatMap(stone => {
    const position = positions.get(stone.id);
    if (position == null || stone.spectral || invested.includes(stone.id) || !Number.isSafeInteger(stone.baseValue * factor)) return [];
    return [{ stone, position }];
  }).sort((a, b) => a.position - b.position);
  if (!stones.length) return;
  return {
    money: next.money, stones, price, factor,
    invest(ids) {
      const chosen = new Set(ids);
      const cost = price * ids.length;
      if (!ids.length || chosen.size !== ids.length || cost > next.money ||
          ids.some(id => !stones.some(entry => entry.stone.id === id))) return null;
      const investments = { ...next.virtues?.investments };
      let malachiteBase = next.virtues?.malachiteBase ?? 0;
      for (const { stone } of stones) if (chosen.has(stone.id)) {
        const rounds = investments[stone.id] ?? [];
        if (rounds.length < 2 && !rounds.includes(next.round)) investments[stone.id] = [...rounds, next.round];
        malachiteBase = Math.max(malachiteBase, stone.baseValue * factor);
      }
      const paid = remap(next, stone => chosen.has(stone.id)
        ? { ...stone, baseValue: stone.baseValue * factor } : stone, {
        virtues: { ...next.virtues, investments, malachiteBase },
        money: next.money - cost,
        memory: { ...next.memory, invested: [...invested, ...ids] },
      });
      const gains = stones.filter(({ stone }) => chosen.has(stone.id))
        .map(({ stone }) => ({ stoneId: stone.id, amount: stone.baseValue * (factor - 1), label: 'Malachite' }));
      const settled = conclude(paid);
      return {
        ...result, investment: undefined, pyre: undefined, spool: undefined,
        investmentPaid: { count: ids.length, cost, before: next.money, after: paid.money },
        state: settled.state, outcome: settled.outcome,
        snapshot: result.snapshot && { ...result.snapshot, money: result.snapshot.money - cost },
        score: { ...score, rubyGains: [...score.rubyGains, ...gains] },
      };
    },
  };
}

/**
 * The relics that answer a step as it is taken, in this order: The Tallow Candle, The Worn Sandal,
 * The Unfinished Work and The Cartographer. Each reads the state before the step and the step's score.
 */
function stepRelics(
  state: GameState,
  board: readonly (Stone | null)[],
  score: ActionScore,
  motion: Motion,
  action: ScoreQuery['action'],
  start: RoundMemory,
): { memory: RoundMemory; extra: { relic: RelicId; count: number }[] } {
  const relics = activeRelics(state);
  const extra: { relic: RelicId; count: number }[] = [];
  let memory = start;
  // A step scores nothing when it scores no mill and no points beside one, such as The Broken Circle's.
  // A mill The Broken Serpent keeps from scoring scores nothing, though it is formed.
  const scored = score.mills.length > 0 || toBig(score.exact || score.points) > 0n;
  // The Tallow Candle: a placement on an Auspice not yet used up that scores nothing gives its action
  // back. Under The Second Sun, one that has acted once can still act again, as the scorer reads it.
  if (action === 'place' && motion.kind === 'place' && !scored && motion.to != null && relicReady(state, 'the-tallow-candle')
    && awake(state.auspices, relics.includes('the-second-sun')).some((auspice) => auspice.pos === motion.to)) {
    memory = useRelic(memory, 'the-tallow-candle');
    extra.push({ relic: 'the-tallow-candle', count: 1 });
  }
  // The Worn Sandal: a slide that scores nothing lends each sliding stone 80 points, up to 240.
  if (relics.includes('the-worn-sandal') && action === 'move' && !scored) {
    const sandal = { ...(memory.sandal ?? {}) };
    const sliders = motion.wheel ? motion.wheel.ids : motion.kind === 'procession'
      ? [motion.stoneId, motion.partnerId]
      : [motion.stoneId, motion.from != null ? state.board[motion.to ?? -1]?.id : undefined];
    for (const id of sliders) {
      const stone = id ? board.find((entry) => entry?.id === id) : null;
      if (!stone || stone.spectral) continue;
      sandal[stone.id] = Math.min(240, (sandal[stone.id] ?? 0) + 80);
    }
    memory = { ...memory, sandal };
  }
  // The Unfinished Work: a step that breaks a standing mill without scoring readies it; the next step
  // that forms a different mill, whether or not it scores, gives two actions. An event is not a step
  // of the practitioner's.
  if (relics.includes('the-unfinished-work') && action !== 'event' && relicReady(state, 'the-unfinished-work')) {
    const waiting = memory.unfinished ?? [];
    if (waiting.length && formedLines(score).some((id) => !waiting.includes(id))) {
      memory = useRelic({ ...memory, unfinished: [] }, 'the-unfinished-work');
      extra.push({ relic: 'the-unfinished-work', count: 2 });
    } else {
      const after = new Set(standing(state, board));
      const broken = scored ? [] : state.completedMills.filter((id) => !after.has(id));
      memory = { ...memory, unfinished: broken };
    }
  }
  // The Cartographer: a mill whose two end points have not been part of a scoring mill this Measure.
  // An event's mills, and a pull's, are not the practitioner's to chart.
  if (relics.includes('the-cartographer') && action !== 'event' && scored) {
    const geometry = playGeometry(state);
    let charted = memory.charted ?? 0;
    for (const mill of score.mills) {
      if (charted >= 2 * copies(relics, 'the-cartographer')) break;
      const line = geometry.mills[mill.millId];
      const ends = [line[0], line[2]];
      if (ends.every((pos) => (state.memory.reservoir[pos] ?? 0) === 0)) {
        charted += 1;
        extra.push({ relic: 'the-cartographer', count: 1 });
      }
    }
    memory = { ...memory, charted };
  }
  return { memory, extra };
}

/**
 * The lines a step formed: those it scored, those an Omen kept from scoring (The Broken Serpent and
 * The Unchanging keep back a line that has scored already), and the crooked ones The Crooked Rule held.
 */
function formedLines(score: ActionScore): number[] {
  return [...score.mills.map((mill) => mill.millId), ...score.suppressed, ...(score.held ?? [])];
}

/**
 * What the Self-Cutting Burin and The Great Work offer after a step. An offer lasts until the
 * next step; an event's own mills offer nothing, so a transmutation never earns another.
 */
function offersAfter(before: GameState, state: GameState, score: ActionScore, action: ScoreQuery['action'], motion: Motion, free: boolean): RoundMemory {
  const geometry = playGeometry(state);
  const targets = score.mills.flatMap(mill => {
    const line = geometry.mills[mill.millId];
    return line.some(pos => activeCut(state, pos, 'spring')) ? line : [];
  });
  // Only direct parts qualify. Spend the opportunity once per identity even on a Double,
  // and keep any other eligible stones available when the player returns one.
  const seen = new Set(state.memory.chalcedonySeen);
  const offered = new Set<string>(action === 'event' ? state.memory.chalcedony : undefined);
  for (const mill of score.mills) for (const part of mill.parts) {
    if (!part.chalcedony || seen.has(part.stoneId)) continue;
    seen.add(part.stoneId);
    if (state.board[part.position]?.id === part.stoneId) offered.add(part.stoneId);
  }
  const returns = seen.size
    ? { ...state.memory, chalcedonySeen: [...seen], chalcedony: offered.size ? [...offered] : undefined }
    : state.memory;
  // A scoring event can trigger Spring without renewing any relic offers.
  if (action === 'event') {
    if (targets.length) return { ...returns, spring: [...new Set(targets)] };
    if (motion.kind === 'invert') return { ...returns, spring: undefined };
    return returns;
  }
  let memory: RoundMemory = { ...returns, burin: null, transmute: [], magnet: null };
  if (state.phase !== 'playing') return memory;
  // Magnetic: a slide that forms no mill leaves its point open to a neighbor. A pull offers no pull.
  // In The Procession the follower is the one that leaves its point open: the leader's is filled.
  const slider = motion.kind === 'procession'
    ? { ...motion, stoneId: motion.partnerId ?? '', from: motion.partnerFrom, to: motion.partnerTo }
    : motion.kind === 'move' ? motion : null;
  if (slider && slider.from != null && slider.to != null && motion.engraving !== 'reversal') {
    // A Whirlpool reads the departing color, even if the stone changes color or
    // burns out on arrival. Undertow slides qualify. A pull itself never does.
    const origin = slider.from;
    const color = measureOf(before)?.stained?.find(mark => mark.pos === origin)?.color ?? before.board[origin]?.color;
    if (color === 'blue' && activeCut(before, origin, 'whirlpool') &&
        (motion.kind === 'procession' || !before.board[slider.to]) && !closedNow(before).has(origin)) {
      const from = pullSources(state, origin, slider.stoneId, true);
      if (from.length) memory.magnet = { whirlpool: true, stoneId: slider.stoneId, to: origin, from };
    }
    if (!memory.magnet && !free && !score.mills.length && !score.suppressed.length && !score.held?.length) {
      memory.magnet = magnetOffer(state, slider);
    }
  }
  memory.spring = targets.length ? [...new Set(targets)] : undefined;
  if (score.mills.length === 0) return memory;
  const rules = suppressionOfState(state);
  if (relicReady(state, 'the-self-cutting-burin') && !rules.engravings) {
    const lines: BurinLine[] = [];
    const inactive = inactivePoints(measureOf(state));
    for (const mill of score.mills) {
      const line = geometry.mills[mill.millId].filter(pos => !inactive.includes(pos));
      // The Burin cannot copy half of a pair.
      const from = line.filter((pos) => (state.engravings[pos] ?? []).some((id) => !pairedEngraving(id)));
      const to = line.filter((pos) => (state.engravings[pos]?.length ?? 0) === 0);
      if (from.some(pos => state.engravings[pos].some(id => !pairedEngraving(id) && to.some(dest => canHostEngraving(state.boardId, dest, id))))) {
        lines.push({ millId: mill.millId, from, to });
      }
    }
    const [first, ...additional] = lines;
    if (first) memory.burin = additional.length ? { ...first, additional } : first;
  }
  if (activeRelics(state).includes('the-great-transmutation')) {
    const offers: TransmuteOffer[] = [];
    for (const mill of score.mills) {
      if (!isOrdinaryColor(mill.color)) continue;
      const targets = transmuteTargets(state, mill.millId, mill.color);
      if (targets.length) offers.push({ millId: mill.millId, color: mill.color, targets });
    }
    memory = { ...memory, transmute: offers };
  }
  return memory;
}

/**
 * Moonstone. A slide that forms no mill gives every Moonstone on the board a charge, up to two; a direct
 * mill through a Moonstone uses all of its charges. A silent nature gathers nothing, and neither does
 * one on a Dormant point: the charges it already has stay with it.
 */
function moonAfter(state: GameState, memory: RoundMemory, board: readonly (Stone | null)[], score: ActionScore, slid: boolean): RoundMemory {
  const spent = score.aftermath.moonSpent ?? [];
  const formed = score.mills.length > 0 || score.suppressed.length > 0 || (score.held?.length ?? 0) > 0;
  const rules = suppressionOfState(state);
  const charging = slid && !formed;
  if (!spent.length && !charging) return memory;
  const moon: Record<string, number> = { ...(memory.moon ?? {}) };
  for (const id of spent) delete moon[id];
  Object.assign(moon, score.aftermath.restoredCharges);
  if (charging) {
    const dormant = measureOf(state)?.dormant ?? [];
    const inactive = inactivePoints(measureOf(state));
    board.forEach((stone, pos) => {
      if (!stone || stone.spectral || inactive.includes(pos) || intrinsicOf(stone) !== 'moonstone') return;
      if (dormant.includes(pos) && !hasEnhancement(stone, 'hematite')) return;
      if ((rules.innate || rules.pale === 'moonstone') && !hasEnhancement(stone, 'hematite') && !activeCut(state, pos, 'sanctuary')) return;
      moon[stone.id] = Math.min(MOON_CHARGES, (moon[stone.id] ?? 0) + 1);
    });
  }
  return { ...memory, moon };
}

/** The charges a Moonstone has gathered this Measure, 0 to 2. */
export function moonCharges(state: GameState, stoneId: string): number {
  return state.memory.moon?.[stoneId] ?? 0;
}

/** A pull is no action: only the two points it touched change their tenure. */
function pulledTenure(memory: RoundMemory, from: number, to: number): RoundMemory {
  const tenure = memory.tenure.slice();
  tenure[from] = 0;
  tenure[to] = 1;
  return { ...memory, tenure };
}

// A live Magnetic inscription usually saves a Wake use. Only the Wake can
// keep the Measure open for an adjacent pull after the last paid action.
function magnetOffer(state: GameState, motion: Motion): MagnetOffer | null {
  if (motion.from == null || motion.to == null) return null;
  const stone = state.board[motion.to];
  if (!stone || stone.id !== motion.stoneId) return null;
  const measure = measureOf(state);
  const magnetic = !inactivePoints(measure).includes(motion.to) && hasEnhancement(stone, 'magnetic') && (hasEnhancement(stone, 'hematite') ||
    (!measure?.dormant.includes(motion.to) && (!suppressionFor(measure).inscriptions || activeCut(state, motion.to, 'sanctuary'))));
  const wake = (!magnetic || state.actions <= 0) && relicReady(state, 'the-wake');
  if (!magnetic && !wake) return null;
  const from = pullSources(state, motion.from, stone.id);
  return from.length ? { stoneId: stone.id, to: motion.from, from, ...(wake ? { wake: true } : {}) } : null;
}

// Magnetic reaches adjacent stones. The Whirlpool can reach across the board.
function pullSources(state: GameState, to: number, magnetId: string, whirlpool = false): number[] {
  if (state.board[to] || closedNow(state).has(to)) return [];
  const measure = measureOf(state);
  if (suppressionFor(measure).fixed) return [];
  const candidates = whirlpool ? state.board.map((_, pos) => pos) : boardNow(state).neighbors[to] ?? [];
  return candidates.filter((pos) => {
    const stone = state.board[pos];
    if (!stone || stone.spectral || stone.id === magnetId) return false;
    if (moveBlock(state, pos) || isSevered(measure, pos, to)) return false;
    // A pull leaves no ghost, so a Phantom is judged as it is pulled: by the point it enters alone.
    const landed = state.board.slice();
    landed[pos] = null;
    return !spatialBlock(state, to, stone, true, landed) && !entryBlock(entryContext(state), arrival(state, stone, to), to, pos);
  }).sort((a, b) => a - b);
}

/** Recheck legality before honoring a free pull. */
export function pullTargets(state: GameState): number[] {
  const offer = state.memory.magnet;
  if (!offer || state.phase !== 'playing') return [];
  if (offer.wake && !relicReady(state, 'the-wake')) return [];
  if (offer.whirlpool && !activeCut(state, offer.to, 'whirlpool')) return [];
  return pullSources(state, offer.to, offer.stoneId, offer.whirlpool).filter((pos) => offer.from.includes(pos));
}

export function declineWhirlpool(state: GameState): GameState {
  if (!state.memory.magnet || state.phase !== 'playing') return state;
  return conclude({ ...state, memory: { ...state.memory, magnet: null } }).state;
}

function pulledBoard(state: GameState, from: number, to: number): (Stone | null)[] {
  const board = state.board.slice();
  board[to] = board[from];
  board[from] = null;
  return board;
}

/** What pulling the stone at `from` would score, read without changing anything. */
export function previewPull(state: GameState, from: number): ActionScore | null {
  const offer = state.memory.magnet;
  if (!offer || !pullTargets(state).includes(from)) return null;
  const stone = state.board[from] as Stone;
  const query = offTheClock(scoreQuery(state, pulledBoard(state, from, offer.to), 'move', stone.id, state.hand, offer.to, from));
  return evaluateTransition(offer.whirlpool ? { ...query, whirlpool: offer.to } : query);
}

/**
 * Pull the stone at `from` into the vacated point for free. The mills
 * it forms score as a move's would; the pull is not one of the Measure's actions and offers no pull.
 */
export function pullStone(state: GameState, from: number): ActionResult {
  if (state.phase !== 'playing') return fail(state, 'not-playing');
  const offer = state.memory.magnet;
  if (!offer) return fail(state, 'spent');
  if (!pullTargets(state).includes(from)) return fail(state, 'blocked');
  const stone = state.board[from] as Stone;
  const board = pulledBoard(state, from, offer.to);
  const memory: RoundMemory = { ...state.memory, magnet: null };
  if (offer.wake) memory.wakeUses = (memory.wakeUses ?? 0) + 1;
  return commit({ ...state, memory }, board, state.hand, state.bag, state.discard, state.hand, {
    kind: 'pull', stoneId: stone.id, from, to: offer.to,
  }, { cost: 0, free: true, movementRelic: offer.wake ? 'the-wake' : undefined, whirlpool: offer.whirlpool ? offer.to : undefined });
}

/**
 * Stones The Great Work may turn: ordinary stones of another ordinary color, beside the mill
 * and outside it, not wild, not on Stained Glass, and allowed on their point in the new color.
 */
export function transmuteTargets(state: GameState, millId: number, color: OrdinaryColor): number[] {
  const geometry = playGeometry(state);
  const line = geometry.mills[millId];
  if (!line) return [];
  const measure = measureOf(state);
  const stained = new Set((measure?.stained ?? []).map((point) => point.pos));
  const wildIds = temporaryWilds(state);
  const rules = suppressionOfState(state);
  const near = new Set(line.flatMap((pos) => geometry.neighbors[pos] ?? []));
  const targets: number[] = [];
  const inactive = inactivePoints(measure);
  for (const pos of [...near].sort((a, b) => a - b)) {
    if (line.includes(pos) || stained.has(pos) || inactive.includes(pos)) continue;
    const stone = state.board[pos];
    if (!stone || stone.spectral || !isOrdinaryColor(stone.color) || stone.color === color) continue;
    if (wildAtPoint(stone, rules.engravings ? undefined : state.engravings[pos], wildIds, !rules.inscriptions, measure?.dormant.includes(pos) ?? false)) continue;
    const vacated = state.board.slice();
    vacated[pos] = null;
    if (entryBlock(entryContext(state, vacated), { ...stone, color }, pos)) continue;
    targets.push(pos);
  }
  return targets;
}

/** Lines standing on a board, read the way this Measure's Omens allow. */
function standing(state: GameState, board: readonly (Stone | null)[]): number[] {
  return standingLines(scoreQuery(state, board, 'place', null, state.hand, null));
}

/**
 * Whether settling the Measure opened or closed a point: the instability clock turning, a Seal
 * opening, a point vanishing or cracking. A line it lets stand stands without scoring, and scores
 * when it is next formed; a line it closes stands no more.
 */
function closureShifted(before: MeasureChallenge, after: MeasureChallenge, board: readonly (Stone | null)[]): boolean {
  if (before.stained !== after.stained) return true;
  const was = closedPoints(before, board);
  const now = closedPoints(after, board);
  return was.size !== now.size || [...now].some((pos) => !was.has(pos));
}

/**
 * What an action taught, once its points are counted: practice for each formation it completed, then
 * the levels a relic grants. Both apply from the next action (src/game/mastery.ts).
 */
function learn(state: GameState, score: ActionScore): { state: GameState; practice: PracticeGain[]; granted: MasteryGrant[] } {
  if (score.mills.length === 0) return { state, practice: [], granted: [] };
  const practised = practise(state, score);
  let next = practised.state;
  const granted: MasteryGrant[] = [];
  if (score.aftermath.pact) {
    const levels = score.achievements.filter(a => a.id === 'spectrum').length * copies(activeRelics(state), 'threefold-pact');
    const pact = grant(next, Object.fromEntries(PACT_FORMATIONS.map((id) => [id, levels])), 'threefold-pact');
    next = pact.state;
    granted.push(...pact.grants);
  }
  const bridges = score.mills.filter((mill) => mill.formation === 'bridge').length;
  if (bridges && activeRelics(state).includes('the-keystone')) {
    const keystone = grant(next, { bridge: bridges * copies(activeRelics(state), 'the-keystone') }, 'the-keystone');
    next = keystone.state;
    granted.push(...keystone.grants);
  }
  return { state: next, practice: practised.gains, granted };
}

function applyStoneGrowth(state: GameState, score: ActionScore): GameState {
  const gains = new Map<string, number>();
  for (const transfer of score.forge ?? []) gains.set(transfer.stoneId, transfer.amount);
  for (const gain of [
    ...score.rubyGains,
    ...score.infusionGains,
    ...(score.orchardGains ?? []),
    ...score.aftermath.amber,
    ...score.aftermath.jasper,
    ...score.aftermath.crucible,
  ]) {
    if (gain.amount > 0) gains.set(gain.stoneId, (gains.get(gain.stoneId) ?? 0) + gain.amount);
  }
  if (!gains.size) return state;
  return remap(state, (stone) => {
    const gain = gains.get(stone.id);
    return gain ? { ...stone, baseValue: limitInventory(stone.baseValue + gain) } : stone;
  });
}

function ovidBonus(state: GameState): GameState {
  const count = copies(state.relics, 'ovids-metamorphoses');
  if (!count) return state;
  const faces = new Set(Object.values(state.virtues?.faces ?? {}).flat());
  const value = faces.size * 25 * count;
  return value === (state.relicGrowth?.['ovids-metamorphoses'] ?? 0) ? state :
    { ...state, relicGrowth: { ...state.relicGrowth, 'ovids-metamorphoses': value } };
}

// Remember the original Chimera, even after it is culled or takes another
// nature. Only its own scoring parts count. A copied face is never a discovery.
function noteVirtues(state: GameState, score: ActionScore): GameState {
  const old = state.virtues;
  const { crowns, tides } = score.aftermath;
  const exchanges = state.roundFormationCounts.exchange + Number(score.mills.some(m => m.formation === 'exchange') && !score.altarReplay);
  let faces = old?.faces;
  const note = ({ position, stoneId }: StonePart) => {
    const stone = state.board[position];
    if (!stone?.chimera || stone.spectral || stone.borrowed || stone.id !== stoneId) return;
    const nature = intrinsicOf(stone);
    const seen = faces?.[stoneId] ?? [];
    if (!WONDERS.includes(nature) || seen.includes(nature)) return;
    faces = { ...faces, [stoneId]: [...seen, nature] };
  };
  for (const mill of [...score.mills, ...replayedMills(score)]) mill.parts.forEach(note);
  if (!crowns && !tides && faces === old?.faces && exchanges <= (old?.exchanges ?? 0)) return state;
  return ovidBonus({ ...state, virtues: {
    ...old, ...(faces ? { faces } : {}),
    ...(crowns ? { crowns: (old?.crowns ?? 0) + crowns } : {}),
    ...(tides ? { tides: (old?.tides ?? 0) + tides } : {}),
    exchanges: Math.max(old?.exchanges ?? 0, exchanges),
  } });
}

// Replays never enter these counters.
function countPlainMills(state: GameState, score: ActionScore, relics: readonly RelicId[]) {
  const count = score.aftermath.plainMills;
  if (!count) return;
  const work = state.plainWork ?? { mills: 0, bareSimple: 0, journey: 0 };
  const n = copies(relics, 'the-journeyman');
  const journey = work.journey + (n ? count : 0);
  return {
    progress: { mills: work.mills + count, bareSimple: work.bareSimple + (score.aftermath.bareSimple ?? 0), journey: journey % 3 },
    actions: Math.floor(journey / 3) * n,
  };
}

function wickActions(state: GameState, score: ActionScore) {
  if (!score.mills.length || !activeRelics(state).includes('third-wick')) return 0;
  const lines = new Set([...state.scoredLines, ...score.mills.map(m => m.millId)]);
  return Math.floor(lines.size / 3) - Math.floor(state.scoredLines.length / 3);
}

function applyScore(state: GameState, score: ActionScore, discard = false): GameState {
  if (score.connectedFour || score.largeEternal || score.junctions || score.mills.length || score.farewell?.length) {
    const old = state.virtues;
    const geometry = playGeometry(state);
    const ghosts = score.altarReplay ? 0 : score.mills.filter(m => geometry.mills[m.millId].some(pos => {
      const stone = state.board[pos];
      return stone?.spectral && !stone.chalk && !stone.reflection;
    })).length;
    const richGold = state.money >= 20 && ([...score.mills, ...replayedMills(score)].some(m => m.parts.some(p => p.gold)) || score.returning?.gold);
    if (ghosts || richGold || score.connectedFour || score.largeEternal || score.junctions) {
      state = { ...state, virtues: {
        ...old,
        ...(score.junctions ? { junctions: Math.max(old?.junctions ?? 0, state.memory.junctions?.length ?? 0) } : {}),
        ...(score.connectedFour ? { network: true } : {}),
        ...(score.largeEternal ? { largeEternal: true } : {}),
        ...(richGold ? { richGold: true } : {}),
        ...(ghosts ? { ghostMills: (old?.ghostMills ?? 0) + ghosts } : {}),
      } };
    }
  }
  if (score.mills.length) state = noteVirtues(state, score);
  if (state.tithes && score.relics.includes('tax-rebate')) {
    const tithes = { ...state.tithes };
    for (const gain of score.money) if (gain.relic === 'tax-rebate' && gain.stoneId) delete tithes[gain.stoneId];
    state = { ...state, tithes };
  }
  if (score.ledger) state = { ...state, ledger: score.ledger.page };
  let remembered = discard ? state.memory : rememberScore(state.memory, score, activeRelics(state));
  if (score.points > 0 || score.mills.length) remembered = {
    ...remembered, lastExchange: !score.altarReplay && score.mills.some(m => m.formation === 'exchange'),
  };
  if (score.relics.includes('cold-ember')) remembered = { ...remembered, emberReady: false };
  if (!score.altarReplay && score.mills.some(m => m.formation === 'restoration') && activeRelics(state).includes('unfinished-sum')) {
    const sumGains = { ...remembered.sumGains };
    for (const m of score.mills) if (m.formation === 'restoration') sumGains[m.millId] = (sumGains[m.millId] ?? 0) + 10;
    remembered = { ...remembered, sumGains };
  }
  // The largest single action, of the Attempt and of the Measure, whether or not a mill scored in it.
  const best = cmpExact(score.exact || score.points, state.highestExact || state.highestAction) > 0
    ? { n: score.points, exact: score.exact }
    : { n: state.highestAction, exact: state.highestExact };
  const roundBest = state.roundBestExact ?? '0';
  const roundBestExact = cmpExact(score.exact || score.points, roundBest) > 0 ? String(score.exact || score.points) : roundBest;
  if (score.altarReplay || score.mills.length === 0) {
    if (!discard && (score.altarReplay || score.farewell?.length || score.aftermath.amber.length)) state = applyStoneGrowth(state, score);
    // Points with no mill scored, such as The Broken Circle's: the score and the largest action rise,
    // and nothing else is counted.
    const loose = toBig(score.exact || score.points);
    const purse = score.money.reduce((sum, entry) => sum + entry.amount, 0);
    if (loose <= 0n && purse === 0) return { ...state, memory: remembered };
    const scored = exactAdd(state.scoreExact || state.score, score.exact || score.points);
    const run = exactAdd(state.runExact || state.runScore, score.exact || score.points);
    return {
      ...state,
      memory: remembered,
      score: scored.n,
      scoreExact: scored.exact,
      runScore: run.n,
      runExact: run.exact,
      money: state.money + purse,
      roundBestExact,
      highestAction: best.n,
      highestExact: best.exact,
    };
  }
  const next = applyStoneGrowth(state, score);
  const lines = new Set(state.scoredLines);
  for (const mill of score.mills) lines.add(mill.millId);
  const gained = score.money.reduce((sum, entry) => sum + entry.amount, 0);
  const formationCounts = formationLevels(state.formationCounts, 0);
  const roundFormationCounts = formationLevels(state.roundFormationCounts, 0);
  const counted = new Set<FormationId>();
  for (const mill of score.mills) {
    const id = mill.formation;
    if (!isDirectFormation(id) || (id === 'double' && counted.has(id))) continue;
    counted.add(id);
    formationCounts[id] += 1;
    roundFormationCounts[id] += 1;
  }
  const ringsAwarded = state.ringsAwarded.slice() as GameState['ringsAwarded'];
  let spectrumMills = state.spectrumMills;
  let reflectionPairs = state.reflectionPairs;
  for (const award of score.achievements) {
    if (award.id === 'spectrum') {
      if (award.mills) spectrumMills = [...(spectrumMills ?? []), ...award.mills];
      formationCounts.spectrum += 1;
      roundFormationCounts.spectrum += 1;
    }
    if (award.id === 'reflection') {
      if (award.mills) reflectionPairs = [...(reflectionPairs ?? []), Math.min(...award.mills)];
      formationCounts.reflection += 1;
      roundFormationCounts.reflection += 1;
    }
    if (award.id === 'perfect-ring' && award.ring != null) {
      ringsAwarded[award.ring] = true;
      formationCounts['perfect-ring'] += 1;
      roundFormationCounts['perfect-ring'] += 1;
    }
  }
  const scored = exactAdd(state.scoreExact || state.score, score.exact || score.points);
  const run = exactAdd(state.runExact || state.runScore, score.exact || score.points);
  // Only a Seal or The Unfinished Figure lowers a target once the Measure is open.
  const falls = sealSize(state.round, state.degree) || figureOf(state, []);
  const now = falls && lines.size > state.scoredLines.length ? targetNow(state, [...lines]) : null;
  const lowered = now && toBig(now) < toBig(state.targetExact || state.target) ? now : null;
  return {
    ...next,
    memory: remembered,
    score: scored.n,
    scoreExact: scored.exact,
    runScore: run.n,
    runExact: run.exact,
    money: state.money + gained,
    scoredLines: [...lines].sort((a, b) => a - b),
    ...(lowered && { targetExact: lowered, target: Number(lowered) }),
    firstMillScored: true,
    spectrumAwarded: !!spectrumMills?.length || state.spectrumAwarded,
    spectrumMills,
    reflectionAwarded: !!reflectionPairs?.length || !!state.reflectionAwarded,
    reflectionPairs,
    ringsAwarded,
    formationCounts,
    roundFormationCounts,
    roundBestExact,
    totalMills: state.totalMills + score.mills.length,
    roundMills: state.roundMills + score.mills.length,
    totalDoubles: state.totalDoubles + (score.double ? 1 : 0),
    roundDoubles: state.roundDoubles + (score.double ? 1 : 0),
    highestAction: best.n,
    highestExact: best.exact,
  };
}

export function targetReached(state: GameState): boolean {
  if (state.depths && remainingGoal(state.depths)) return false;
  return cmpExact(state.scoreExact || state.score, goalOf(state)) >= 0;
}

// Both ordinary steps and a Sundial discard can cross the target on the last action.
function rewardSurvivor(before: GameState, after: GameState): GameState {
  if (before.actions !== 1 || !activeRelics(before).includes('survivor') || targetReached(before) || !targetReached(after)) return after;
  return grow(after, 'survivor', 50);
}

function goalOf(state: GameState): string {
  if (!state.targetExact) return String(state.target);
  if (publish(toBig(state.targetExact)) !== state.target) return String(state.target);
  return state.targetExact;
}

function conclude(state: GameState): { state: GameState; outcome?: 'win' | 'lose'; replayed?: boolean } {
  const reached = targetReached(state);
  if (state.depths) {
    if (reached) return {state:{...state,phase:'victory'},outcome:'win'};
    if (!hasLegalAction(state)) return {state:{...state,phase:'defeat'},outcome:'lose'};
    return {state};
  }
  if (reached && (!holdsMeasure(state) || !hasLegalAction(state))) return payRound(state);
  if (!reached && !hasLegalAction(state)) {
    const used = state.ritesSpentUses ?? Number(!!state.ritesSpent);
    if (used < copies(activeRelics(state), 'last-rites')) {
      const replay = restartRound({ ...state, ritesSpentUses: used + 1, ritesSpent: true });
      return { state: { ...replay, actions: replay.actions + 5, openingActions: replay.openingActions + 5 }, replayed: true };
    }
    return { state: { ...state, phase: 'defeat' }, outcome: 'lose' };
  }
  return { state };
}

function payRound(state: GameState): { state: GameState; outcome: 'win' } {
  if (state.memory.sumGains) {
    const lineSums = { ...state.lineSums };
    for (const [line, gain] of Object.entries(state.memory.sumGains)) lineSums[+line] = (lineSums[+line] ?? 0) + gain;
    state = { ...state, lineSums };
  }
  const amber = copies(activeRelics(state), 'amber-resin');
  if (amber) {
    let oldest = -1;
    activeBoard(state.board, inactivePoints(measureOf(state))).forEach((stone, pos) => {
      if (stone && !stone.spectral && (oldest < 0 || state.memory.tenure[pos] > state.memory.tenure[oldest])) oldest = pos;
    });
    if (oldest >= 0) {
      const id = state.board[oldest]!.id;
      state = remap(state, stone => stone.id === id ? { ...stone, baseValue: limitInventory(stone.baseValue + 10 * amber) } : stone);
    }
  }
  const reward = clearReward(state.actions, state.degree);
  const interest = copies(activeRelics(state), 'merchants-coin') * Math.min(INTEREST.cap, Math.floor(Math.max(0, state.money) / INTEREST.per));
  const chalice = copies(activeRelics(state), 'the-overflowing-chalice') * overflow(state);
  const living = activeRelics(state).includes('the-living-board') ? livingOptions(state) : null;
  const measure = measureOf(state);
  const omen = measure ? omenReward(measure, state.degree) : { money: 0, relics: 0 };
  const challenge: ChallengeState = {
    ...state.challenge,
    overcome: measure?.kind === 'omen' && !state.challenge.overcome.includes(state.round)
      ? [...state.challenge.overcome, state.round]
      : state.challenge.overcome,
    lastReward: omen.money,
    extraRelics: omen.relics,
  };
  const paid: GameState = {
    ...state,
    money: limitInventory(state.money + reward + omen.money + interest + chalice),
    anchored: state.board.flatMap((stone, pos) => stone && !stone.spectral && activeCut(state, pos, 'anchor') ? [stone.id] : []),
    lastReward: reward,
    challenge,
    affinity: bank(state.affinity),
    lastMeasure: { ...recordMeasure(state, measure, reward, omen), ...(interest ? { interest } : {}), ...(chalice ? { chalice } : {}) },
    living,
    // Under The Closed Eye nothing was written: the strip already in the Scribe is kept.
    ...(activeInstrument(state) === 'scribe' ? { strip: newStrip(state) } : {}),
  };
  let banked = bankStones(activeRelics(state).includes('compound-interest')
    ? interestOn(paid, paid.money - state.money) : paid);
  if (activeRelics(state).includes('vault')) banked = grow(banked, 'vault', 8 * Math.floor(state.money / 10));
  if (state.round % 3 === 0) for (const id of activeRelics(state)) if (id === 'smuggler') banked = gift(banked, 'rare');
  if (paid.round === 9 && !paid.endless) {
    return { state: { ...banked, phase: 'victory', shop: null }, outcome: 'win' };
  }
  return { state: openShop(banked), outcome: 'win' };
}

/** The strip as the Measure leaves it, its first placements circled until others are chosen. */
function newStrip(state: GameState): ScribeStrip {
  const marks = state.instrument.written ?? [];
  return { marks, chosen: marks.map((_, i) => i).slice(0, INK_STROKES.length) };
}

/** The Brimming Cup: $1 for every 25% by which the Measure's score passes its target, up to $4. */
export function overflow(state: GameState): number {
  const target = toBig(goalOf(state));
  if (target <= 0n) return 0;
  const excess = toBig(state.scoreExact || state.score) - target;
  if (excess <= 0n) return 0;
  const steps = (excess * 4n) / target;
  return Number(steps > 4n ? 4n : steps);
}

/**
 * The Living Board: the mills standing when a Measure is kept, each of three stones of the collection,
 * the strongest first by its last direct score. The Workshop chooses one until the practitioner chooses.
 */
function livingOptions(state: GameState): GameState['living'] {
  const geometry = playGeometry(state);
  const withoutTurns = playGeometry({ ...state, turns: undefined });
  // The Workshop names each mill by the color it stands in, which a wild stone of the three need not share.
  const colors = new Map(standingLineColors(state).map((line) => [line.millId, line.color]));
  const options = state.completedMills.flatMap((millId) => {
    const positions = [...geometry.mills[millId]];
    const stones = positions.map((pos) => state.board[pos]);
    // A stone The Great Work turned goes back to its own color: its mill would not stand.
    const turned = new Set((state.memory.transmuted ?? []).map((entry) => entry.id));
    if (stones.some((stone) => !stone || stone.spectral || turned.has(stone.id))) return [];
    // A borrowed face expires before the next deal. Only offer the mill
    // if the original occupants would still complete it.
    if (stones.some(s => s?.borrowed) &&
        !standing(state, state.board.map(s => s && unmask(s))).includes(millId)) return [];
    // An empty seat is no stone to keep.
    if (positions.some((pos) => !state.board[pos])) return [];
    const color = colors.get(millId);
    // The Firmament's rings come back to rest between Measures: a meridian's mill opens where the meridian then lies.
    const opening = [...withoutTurns.mills[millId]];
    return [{ millId, positions: opening, stoneIds: stones.map((stone) => (stone as Stone).id), last: state.memory.lastDirect?.[millId] || '0', ...(color ? { color } : {}) }];
  });
  options.sort((a, b) => {
    const diff = toBig(b.last) - toBig(a.last);
    return diff > 0n ? 1 : diff < 0n ? -1 : a.millId - b.millId;
  });
  return { round: state.round, options, chosen: options.length ? 0 : null };
}

/** The Measure as it closes, before its stones go back to the bag: a record for the table and the Workshop. */
function recordMeasure(
  state: GameState,
  measure: MeasureChallenge | null | undefined,
  reward: number,
  omen: { money: number; relics: number },
): MeasureRecord {
  return {
    round: state.round,
    endless: state.endless,
    board: [...state.board],
    ...(state.turns ? { turns: state.turns } : {}),
    hand: [...state.hand],
    score: state.scoreExact || String(state.score),
    target: goalOf(state),
    actionsLeft: state.actions,
    mills: state.roundMills,
    doubles: state.roundDoubles,
    formations: { ...state.roundFormationCounts },
    best: state.roundBestExact ?? '0',
    reward,
    spare: Math.max(0, reward - clearReward(0)),
    omenMoney: omen.money,
    omenRelics: omen.relics,
    measure: measure ?? null,
  };
}

function bankStones(state: GameState): GameState {
  // The Great Work lasts until the Measure ends: each stone it turned returns to its own color.
  const turned = new Map((state.memory.transmuted ?? []).map((entry) => [entry.id, entry.color]));
  const stones = allStones(state).map(unmask).map(shed).map((stone) => (turned.has(stone.id) ? { ...stone, color: turned.get(stone.id) as Color } : stone));
  return {
    ...state,
    bag: stones,
    hand: [],
    discard: [],
    ashes: [],
    board: emptyBoard(boardNow(state)),
    ...(state.turns ? { turns: [0, 0, 0] } : {}),
    completedMills: [],
  };
}

function prepareWorkshopOmens(state: GameState): ChallengeState {
  const upcoming = revealsAfter(state.round);
  for (const round of upcoming) state = lockOmen(state, round);
  const revealed = state.challenge.enabled
    ? [...new Set([...state.challenge.revealed, ...upcoming])].sort((a, b) => a - b)
    : state.challenge.revealed;
  return { ...state.challenge, revealed };
}

function openShop(state: GameState): GameState {
  state = { ...state, challenge: prepareWorkshopOmens(state) };
  const shop = openInventory(state);
  const challenge = { ...state.challenge, upcoming: challengeFor(state, state.round + 1) };
  const held = state.reservation?.held;
  // A relic found elsewhere in the meantime cannot be sold, so its reservation is given back.
  const reservation = held && { used: stillSells(state, held) };
  if (state.due?.kind === 'shelf' && state.due.round === state.round) {
    shop.visit = { ...visitOf(shop), soldRestock: true };
  }
  const visit: GameState = { ...state, shop, phase: 'shop', challenge, ...(reservation ? { reservation } : {}) };
  if (visit.living) visit.living = { ...visit.living, chosen: livingDefault(visit) };
  return { ...visit, proposition: propositionFor(visit, allStones(visit)), wager: wagerFor(visit) };
}

function mintStone(state: GameState): { state: GameState; id: string } {
  const id = `s${String(state.nextStoneId).padStart(2, '0')}`;
  return { state: { ...state, nextStoneId: state.nextStoneId + 1 }, id };
}

function ordinaryStone(id: string, color: Color): Stone {
  return { id, color, intrinsic: 'stone', rarity: 'common', type: 'ordinary', baseValue: BASE_VALUE };
}

function copyStone(stone: Stone, id: string): Stone {
  return {
    id,
    color: stone.color,
    intrinsic: stone.intrinsic ?? 'stone',
    rarity: stone.rarity ?? 'common',
    type: stone.type,
    baseValue: stone.baseValue,
    enhancements: stone.enhancements ? [...stone.enhancements] : undefined,
    ...(stone.cracks ? { cracks: stone.cracks } : {}),
    ...(stone.chimera ? { chimera: true } : {}),
  };
}

function replaceStone(state: GameState, stone: Stone): GameState {
  return remap(state, (current) => (current.id === stone.id ? stone : current));
}

function dropStone(state: GameState, id: string): GameState {
  const tithes = state.tithes && { ...state.tithes };
  if (tithes) delete tithes[id];
  return {
    ...state,
    ...(tithes ? { tithes } : {}),
    bag: state.bag.filter((stone) => stone.id !== id),
    hand: state.hand.filter((stone) => stone.id !== id),
    discard: state.discard.filter((stone) => stone.id !== id),
    ashes: state.ashes.filter((stone) => stone.id !== id),
    board: state.board.map((stone) => (stone?.id === id ? null : stone)),
  };
}

function settleDepartures(state: GameState, score: ActionScore): GameState {
  const leaving = new Set([...score.removed, ...score.returned, ...(score.fadedGhosts ?? [])]);
  if (leaving.size === 0 && !state.board.some(stone => stone?.chalk)) {
    return {
      ...state,
      completedMills: standing(state, state.board),
    };
  }
  const taken = new Map<string, Stone>();
  const board = state.board.map((stone, pos) => {
    if (stone && chalkScored(state, score, pos, stone)) return null;
    if (stone && leaving.has(stone.id)) {
      if (!stone.spectral) taken.set(stone.id, unmask(stone));
      return null;
    }
    return stone;
  });
  let hand = state.hand.slice();
  let bag = state.bag.slice();
  const ashes = state.ashes.slice();
  for (const id of score.returned) {
    const stone = taken.get(id);
    if (!stone) continue;
    if (hand.length < handSize(state)) hand.push(stone);
    else bag = [stone, ...bag];
  }
  // Ashes rejoin the bag at the next Workshop. Only The Black Testament keeps shatters in the collection.
  for (const id of score.removed) {
    if (score.shattered?.includes(id) && !score.relics.includes('black-testament')) continue;
    const stone = taken.get(id);
    if (stone) ashes.push(stone);
  }
  return {
    ...state,
    board,
    hand,
    bag,
    ashes,
    completedMills: standing(state, board),
  };
}

// Score the first mill's recorded points every three clock steps, even if its line is gone.
function sundialDue(state: GameState): string | undefined {
  if (!state.memory.sundial || sundialCountdown(state) !== 1) return;
  return String(BigInt(state.memory.sundial.exact) * BigInt(copies(activeRelics(state), 'sundial')));
}

export function sundialCountdown(state: GameState): number | undefined {
  const saved = state.memory.sundial;
  if (!saved) return;
  const rules = suppressionOfState(state);
  if (rules.once || rules.retriggers || !activeRelics(state).includes('sundial')) return;
  return 3 - ((state.memory.actionNumber ?? 0) - saved.start) % 3;
}

// Track the real stones before applying any mirrored faces. Swaps and wheels count for
// every stone displaced, including on the action for which we are forecasting the score.
function movedStones(state: GameState, board: readonly (Stone | null)[]) {
  if (!state.relics.includes('silvered-edge')) return;
  const counts = { ...state.memory.silverMoves };
  const previous = new Map(state.board.flatMap((s, i) => s ? [[s.id, i] as const] : []));
  board.forEach((s, i) => {
    if (s && previous.has(s.id) && previous.get(s.id) !== i) counts[s.id] = (counts[s.id] ?? 0) + 1;
  });
  return counts;
}

function scoreQuery(
  state: GameState,
  board: readonly (Stone | null)[],
  action: 'place' | 'move',
  actorId: string | null,
  hand: readonly Stone[],
  arrived: number | null,
  from: number | null = null,
): ScoreQuery {
  const memory = state.memory;
  const measure = measureOf(state);
  board = arrivals(state, board);
  const natural = board;
  // A borrowed face can create or break a tie for The Prodigy on this very move.
  const collection = allStones(state);
  if (state.memory.copyFrom != null || collection.some(s => s.borrowed)) {
    const faces = new Map(natural.flatMap(s => s?.borrowed ? [[s.id, s] as const] : []));
    collection.forEach((s, i) => { collection[i] = faces.get(s.id) ?? unmask(s); });
  }
  board = scoredBoard(state, board);
  if (state.depths?.id === 'lantern') board = board.map((s,i) => state.depths!.closed.includes(i) ? null : s);
  return {
    board, depths:state.depths,
    silverMoves: movedStones(state, natural),
    emberReady: memory.emberReady,
    lineSums: state.lineSums,
    treasures: state.treasures?.length ? activeTreasures(state) : undefined,
    power:state.power,
    sundial: sundialDue(state),
    ledger: state.ledger,
    notched: memory.notched,
    firstFigure: memory.firstFigure,
    resonantLines: memory.resonantLines,
    orchardPaid: memory.orchardPaid,
    actionsLeft: state.actions,
    actionsHeld: state.actions,
    rollSeed: state.seed ^ Math.imul(state.round, 100003) ^ Math.imul(memory.actionNumber ?? 0, 7919),
    relicGrowth: state.relicGrowth,
    tithes: state.tithes,
    colorsScored: memory.colorsScored,
    shattered: memory.shattered,
    previousCompleted: state.completedMills,
    scoredLines: state.scoredLines,
    replayedLines: memory.replayedLines,
    relics: scoringRelics(state),
    afterimage: afterimageOf(state),
    relicsSpent: suppressionOfState(state).relicsOnce ? memory.relicsSpent : undefined,
    millUpgrade: state.millUpgrade,
    firstMillScored: state.firstMillScored,
    finalAction: state.actions <= 1,
    action,
    movedStoneId: action === 'move' ? actorId : null,
    movedFrom: action === 'move' ? from : null,
    placedStoneId: action === 'place' ? actorId : null,
    engravings: state.engravings,
    mastery: state.mastery,
    breakthroughs: formationLevels(state.progress?.breakthroughs, 0),
    spectrumAwarded: state.spectrumAwarded,
    spectrumMills: state.spectrumMills,
    reflectionAwarded: state.reflectionAwarded,
    reflectionPairs: state.reflectionPairs,
    ringsAwarded: state.ringsAwarded,
    geometry: boardNow(state),
    instrument: {
      id: state.instrumentId,
      discovery: state.instrument.discovery,
      chimes: state.instrument.chimes,
      knowledge: state.instrument.knowledge,
      wildIds: state.instrument.wilds,
    },
    money: state.money,
    hand,
    collection,
    tenure: board.map((stone, index) => (stone && index !== arrived && index !== from ? memory.tenure[index] ?? 0 : 0)),
    reservoir: memory.reservoir,
    seal: memory.seal,
    cast: memory.cast,
    seen: memory.seen,
    echo: memory.echo,
    harvested: memory.harvested,
    lastExchange: memory.lastExchange,
    axle: memory.axle,
    linkedAlready: !!memory.junctions?.length,
    invested: memory.used?.includes('promissory-note') ? undefined : memory.invested,
    expiring: state.relics.includes('eurydices-farewell') ? state.board.flatMap((s, p) =>
      s?.spectral && !s.chalk && !s.reflection && (s.ghostActions ?? 1) <= 1 && board[p]?.id === s.id ? [p] : []) : undefined,
    simpleThisMeasure: state.roundFormationCounts.simple,
    riverbed: memory.riverbed,
    equilibriumActive: memory.equilibriumActive,
    undertow: memory.undertow,
    lastSpent: memory.lastSpent,
    aqueducts: state.aqueducts,
    penumbraUsed: memory.penumbraUsed,
    funeralUrn: memory.funeralUrn,
    censer: memory.censer,
    jasper: memory.jasper,
    topaz: memory.topaz,
    mint: memory.mint,
    lastAction: memory.lastAction,
    rings: memory.rings,
    sanctuary: memory.sanctuary,
    secondLife: memory.secondLife,
    bell: memory.bell,
    brushed: [...colorWilds(state, natural, hand), ...brushWilds(state)],
    discards: state.discard,
    polymath: memory.polymath,
    discardCount: state.discard.length,
    bagCount: state.bag.length,
    discarded: (memory.discards ?? []).map((entry) => entry.color),
    challenge: measure
      ? {
        suppression: suppressionFor(measure),
        dormant: measure.dormant,
        insulated: measure.insulated,
        weir: measure.weir,
        vigil: measure.vigil?.filter(p => natural[p] && natural[p]?.id !== state.board[p]?.id),
        stain: measure.stained ?? [],
        closed: [...closedPoints(measure, natural)],
        ...(rackNow(state).includes('the-ashen-coin') ? { marked: markedBy(measure) } : {}),
      }
      : undefined,
    auspices: awake(state.auspices, activeRelics(state).includes('the-second-sun')),
    nail: memory.nail,
    nailed: memory.nailed,
    sandal: memory.sandal,
    ashen: (memory.used ?? []).includes('the-ashen-coin'),
    testament: memory.testament,
    lastDirect: memory.lastDirect,
    lastLineColor: memory.lastLineColor,
    dismantled: memory.dismantled,
    lineColors: state.lineColors,
    lampMills: state.lampMills,
    running: memory.running,
    moon: memory.moon,
  };
}

/**
 * A step that is not one of the Measure's actions (an event, the Magnetic pull) is never one of its
 * last: The Ninth Bell and The Midnight Oil wait for the action that is.
 */
function offTheClock(query: ScoreQuery): ScoreQuery {
  return { ...query, offClock: true, finalAction: false, actionsLeft: undefined };
}

/**
 * Points and grooves an Affliction marks while it lasts. An Omen's own marks count too: the board draws
 * and names them as Afflictions. An opened Seal or The Vanishing marks none.
 */
export function markedBy(measure: MeasureChallenge): { points: number[]; edges: [number, number][] } {
  const points = new Set([
    ...measure.sealed,
    ...measure.seals.filter((seal) => !seal.open).map((seal) => seal.pos),
    ...measure.dormant,
    ...measure.bound,
    ...measure.insulated,
    ...POINT_MARKS.flatMap(kind => kind === 'offering' && measure.offered ? [] : measure[kind] ?? []),
    ...(measure.weir ?? []).map(w => w.pos),
    ...measure.fracture,
    ...measure.unstable,
    ...(measure.stained ?? []).map((point) => point.pos),
    ...(measure.locked ?? []).map((point) => point.pos),
    ...(measure.alternating ?? []),
  ]);
  return { points: [...points].sort((a, b) => a - b), edges: [...measure.severed, ...(measure.discord ?? []), ...(measure.ratchet ?? [])] };
}

/** The Measure's base actions, with Flamel's Hourglass and the Automaton. Omens and The Piece of Eight are added by beginRound. */
function allowance(instrumentId: InstrumentId | null, relics: readonly RelicId[], round: number): number {
  const bonus = copies(relics, 'hourglass') * HOURGLASS_ACTIONS;
  return actionsForRound(round) + bonus - (instrumentId === 'automaton' ? 1 : 0);
}

function settleInstrument(
  state: GameState,
  score: ActionScore,
  motion: Motion,
  hand: readonly Stone[],
): { instrument: GameState['instrument']; actions: number; refunded: boolean } {
  const instrument: GameState['instrument'] = {
    ...state.instrument,
    wilds: [...state.instrument.wilds],
    known: [...state.instrument.known],
  };
  let actions = state.actions - 1;
  let refunded = false;
  const rules = suppressionOfState(state);
  const mode = rules.instrument;
  // A grant ends when its stone leaves the hand: played, discarded, or given up at The Sacrificial Altar.
  if (motion.kind === 'place' || motion.kind === 'discard' || motion.kind === 'exchange' || motion.kind === 'altar') {
    instrument.wilds = instrument.wilds.filter((id) => id !== motion.stoneId);
  }
  // The Closed Eye: the instrument neither helps nor learns. What it already knows is kept.
  if (mode === 'closed') return { instrument, actions, refunded };
  // A chalk mark is nobody's placement: it is not in the hand, so it is neither written down nor counted.
  const placed = motion.kind === 'place' ? state.hand.find((stone) => stone.id === motion.stoneId) : undefined;
  if (placed && motion.to != null && writesDown(state)) {
    instrument.written = [...(instrument.written ?? []), { pos: motion.to, color: placed.color }];
  }
  if (placed && state.instrumentId === 'automaton') {
    instrument.placements += 1;
    if (instrument.placements >= 3) {
      instrument.placements = 0;
      actions += 1;
      refunded = true;
    }
  }
  if (state.instrumentId === 'astrolabe') instrument.discovery = score.instrument.discovery;
  if (state.instrumentId === 'carillon' && score.mills.length > 0) instrument.chimes = score.instrument.chimes;
  if (state.instrumentId === 'prism' && score.mills.length > 0) {
    const relics = activeRelics(state);
    const brushed = brushWilds(state);
    // The Veil of Isis is read on the hand after the action, so a stone just drawn counts too.
    const veil = relics.includes('colorblind') ? state.memory.wildColor : undefined;
    const veiled = veil ? hand.filter((stone) => stone.color === veil).map((stone) => stone.id) : [];
    const stream = branch(state.rng, PRISM_STREAM, state.round, state.memory.actionNumber ?? 0);
    instrument.wilds = grantWilds(stream, hand, instrument.wilds, score.mills.length, !rules.inscriptions, [...brushed, ...veiled]);
  }
  if (state.instrumentId === 'reckoner' && score.mills.length > 0) {
    const learned = 5;
    for (const id of formationsScored(score.mills, score.achievements)) {
      if (instrument.known.includes(id)) continue;
      instrument.known.push(id);
      instrument.knowledge += learned;
      instrument.roundKnowledge += learned;
    }
  }
  return { instrument, actions, refunded };
}

/**
 * The Prism's grants. A stone already wild by the Brush or The Veil of Isis is passed over, so no
 * grant is spent twice.
 */
function grantWilds(rng: Rng, hand: readonly Stone[], wilds: readonly string[], attempts: number, inscriptions: boolean, alreadyWild: readonly string[] = []) {
  let current = rng;
  const held = [...wilds];
  for (let attempt = 0; attempt < attempts; attempt++) {
    const eligible = hand.filter((stone) => !isWildStone(stone, false, held.includes(stone.id) || alreadyWild.includes(stone.id), inscriptions));
    if (eligible.length === 0) break;
    const drawn = nextInt(current, eligible.length);
    current = drawn.rng;
    held.push(eligible[drawn.value].id);
  }
  return held;
}

function inscribe(stone: Stone, type: StoneType): Stone {
  if (type === 'ordinary') return { ...stone, type: 'ordinary', enhancements: [] };
  if (!repeatCut(type) && hasEnhancement(stone, type)) return stone;
  if (stone.type === 'ordinary') return { ...stone, type };
  return { ...stone, enhancements: [...(stone.enhancements ?? []), type] };
}

function capture(state: GameState): Snapshot {
  return {
    board: state.board.map((stone) => (stone ? { ...stone } : null)),
    hand: state.hand.map((stone) => ({ ...stone })),
    bagCount: state.bag.length,
    discardCount: state.discard.length,
    score: state.score,
    actions: state.actions,
    money: state.money,
    ...(state.turns ? { turns: state.turns } : {}),
  };
}

function remap(
  state: GameState,
  fn: (stone: Stone) => Stone,
  patch: Partial<GameState> = {},
): GameState {
  return {
    ...state,
    ...patch,
    bag: state.bag.map(fn),
    hand: state.hand.map(fn),
    discard: state.discard.map(fn),
    ashes: state.ashes.map(fn),
    board: state.board.map((stone) => (stone ? fn(stone) : null)),
  };
}

function cloneShop(shop: Shop): Shop {
  return {
    stones: shop.stones.map((offer) => ({ ...offer })),
    stock: (shop.stock ?? []).map((offer) => ({
      ...offer,
      stone: { ...offer.stone, enhancements: offer.stone.enhancements ? [...offer.stone.enhancements] : undefined },
    })),
    relics: shop.relics.map((offer) => ({ ...offer })),
    engravings: shop.engravings.map((offer) => ({ ...offer })),
    mastery: shop.mastery.map((offer) => ({ ...offer })),
    services: shop.services.map((offer) => ({ ...offer })),
    ...(shop.bays ? { bays: shop.bays.map((bay) => ({ ...bay })) } : {}),
    ...(shop.bonus ? { bonus: shop.bonus.map((offer) => ({ ...offer })) } : {}),
    ...(shop.laid ? { laid: { ...shop.laid } } : {}),
    ...(shop.visit ? { visit: { ...shop.visit, served: [...shop.visit.served] } } : {}),
  };
}

function acquire(current: RelicId[], id: RelicId): RelicId[] {
  return current.includes(id) ? current : [...current, id];
}

function canPlace(state: GameState, handIndex: number, pos: number): boolean {
  return (
    state.phase === 'playing' &&
    (state.actions > 0 || freePlacement(state, handIndex, pos)) &&
    Number.isInteger(handIndex) && Number.isInteger(pos) &&
    handIndex >= 0 &&
    handIndex < state.hand.length &&
    pos >= 0 &&
    pos < state.board.length &&
    !state.board[pos] &&
    !closedNow(state).has(pos) &&
    !placeBlock(state, handIndex, pos)
  );
}

function canMove(state: GameState, from: number, to: number): boolean {
  return (
    state.phase === 'playing' &&
    (state.actions > 0 || freeSlide(state, from, to)) &&
    !!state.board[from] &&
    moveTargets(state, from).includes(to)
  );
}

function emptyMemory(geometry: { points: readonly unknown[]; mills: readonly unknown[] }): RoundMemory {
  const points = geometry.points.length;
  const mills = geometry.mills.length;
  return {
    tenure: Array.from({ length: points }, () => 0),
    reservoir: Array.from({ length: points }, () => 0),
    seal: Array.from({ length: points }, () => null),
    cast: Array.from({ length: mills }, () => ''),
    seen: [],
    secondLife: 0,
    bell: false,
    sanctuary: Array.from({ length: points }, () => false),
    echo: Array.from({ length: points }, () => false),
    jasper: [],
    topaz: [],
    mint: [],
    lastAction: null,
    accompanist: false,
    rings: [],
    dividend: 0,
    spent: 0,
    bargain: false,
    discards: [],
    wastebasket: false,
    pawned: 0,
    kaleidoscope: false,
    phoenix: false,
    brushed: [],
  };
}

/** Each stone stays one action more, but one on a point the step entered or left has stood one: an arrival, a stone swapped back, a new ghost. */
function bumpTenure(state: GameState, memory: RoundMemory, board: readonly (Stone | null)[], arrived: number | null, from?: number, partnerFrom?: number): RoundMemory {
  const tenure = memory.tenure.slice();
  const inactive = inactivePoints(measureOf(state));
  while (tenure.length < board.length) tenure.push(0);
  for (let index = 0; index < board.length; index++) {
    if (!board[index]) tenure[index] = 0;
    else if (index === arrived || index === from || index === partnerFrom) tenure[index] = 1;
    else if (!inactive.includes(index)) tenure[index] += 1;
  }
  return { ...memory, tenure };
}

function rememberScore(memory: RoundMemory, score: ActionScore, relics: readonly RelicId[]): RoundMemory {
  const after = score.aftermath;
  // What the relics remember: each field is written only when its relic answered the action.
  const replays = score.altarReplay ? [...score.mills, ...replayedMills(score)] : replayedMills(score);
  const kept: Partial<RoundMemory> = {
    ...(replays.length ? { replayedLines: [...new Set([...(memory.replayedLines ?? []), ...replays.map(m => m.millId)])] } : {}),
    ...(score.polymath ? { polymath: score.polymath } : {}),
    ...(score.notched ? { notched: score.notched } : {}),
    ...(score.firstFigure ? { firstFigure: score.firstFigure.id } : {}),
    ...(score.resonantLines ? { resonantLines: score.resonantLines } : {}),
    ...(score.orchardPaid ? { orchardPaid: score.orchardPaid } : {}),
    ...(after.nail ? { nail: after.nail } : {}),
    ...(after.nailed ? { nailed: after.nailed } : {}),
    ...(after.sandal ? { sandal: after.sandal } : {}),
    ...(after.harvested ? { harvested: after.harvested } : {}),
    ...(after.riverbed ? { riverbed: after.riverbed } : {}),
    ...(after.equilibriumActive ? { equilibriumActive: true } : {}),
    ...(after.undertow ? {
      undertow: [...(memory.undertow ?? []), ...after.undertow],
      freeSlides: (memory.freeSlides ?? 0) + after.undertow.length * copies(relics, 'the-undertow'),
    } : {}),
    ...(after.testament ? { testament: after.testament } : {}),
    ...(after.lastDirect ? { lastDirect: after.lastDirect } : {}),
    ...(after.afterimage ? { afterimage: after.afterimage } : {}),
    ...(after.lastLineColor ? { lastLineColor: after.lastLineColor } : {}),
    ...(after.dismantled ? { dismantled: after.dismantled } : {}),
    ...(after.ashen ? { used: [...(memory.used ?? []), 'the-ashen-coin' as const] } : {}),
  };
  memory = { ...memory, ...kept };
  const echo = memory.echo.slice();
  for (const pos of score.aftermath.echo) echo[pos] = true;
  const jasper = [...memory.jasper];
  for (const gain of score.aftermath.jasper) if (gain.key && !jasper.includes(gain.key)) jasper.push(gain.key);
  return {
    ...memory,
    reservoir: score.aftermath.reservoir,
    seal: score.aftermath.seal,
    cast: score.aftermath.cast,
    seen: score.aftermath.seen,
    secondLife: score.aftermath.secondLife,
    bell: score.aftermath.bell,
    sanctuary: score.aftermath.sanctuary,
    echo,
    jasper,
    topaz: score.aftermath.topaz,
    mint: score.aftermath.mint,
    lastAction: score.aftermath.scoringAction,
    rings: score.aftermath.rings,
  };
}

function dividendActions(state: GameState): number {
  if (!hasRelic(state.relics, 'the-dividend')) return 0;
  return Math.floor((state.memory?.spent ?? 0) / 8) * copies(state.relics, 'the-dividend');
}

/** What a service costs in the Workshop now: every cull is free under Faust's Contract, and the first service of a visit under The Bargain. */
export function servicePrice(state: GameState, id: ServiceId): number {
  if (id === 'cull' && state.relics.includes('devils-contract')) return 0;
  if (bargainReady(state)) return 0;
  return PRICES[id];
}

export function bargainReady(state: GameState): boolean {
  return copies(state.relics, 'the-bargain') > (state.memory.bargainUses ?? Number(state.memory.bargain));
}

function pay(state: GameState, amount: number, service = false): { money: number; memory: RoundMemory } {
  let price = amount;
  let memory = state.memory;
  if (service && bargainReady(state)) {
    price = 0;
    memory = { ...memory, bargainUses: (memory.bargainUses ?? Number(memory.bargain)) + 1, bargain: true };
  }
  return { money: state.money - price, memory: { ...memory, purchased: true, spent: memory.spent + price } };
}

function inherit(state: GameState, stone: Stone): Stone {
  const bonus = inheritanceBonus(state.relics, allStones(state));
  return bonus ? { ...stone, baseValue: limitInventory(stone.baseValue + bonus) } : stone;
}

/** The Lapidary: base value an inscribed stone gains. */

function cutStone(stone: Stone, type: StoneType, relics: RelicId[]): Stone {
  let cut = inscribe(stone, type);
  if (repeatCut(type)) for (const relic of relics) if (relic === 'multiplication') cut = inscribe(cut, type);
  return { ...cut, baseValue: limitInventory(cut.baseValue + LAPIDARY_GROWTH * copies(relics, 'the-lapidary')) };
}

function instrumentHelped(
  state: GameState,
  score: ActionScore,
  settled: { instrument: GameState['instrument']; refunded: boolean },
): boolean {
  const id = activeInstrument(state);
  if (id === 'astrolabe') return score.mills.some((mill) => mill.flats.some((flat) => flat.label === 'Astrolabe' && flat.amount > 0));
  if (id === 'carillon') return score.instrument.bonus > 0;
  if (id === 'balance') return score.mills.some((mill) => mill.flats.some((flat) => flat.label === 'Balance' && flat.amount > 0));
  if (id === 'automaton') return settled.refunded;
  if (id === 'scribe') return score.mills.some((mill) => mill.parts.some((part) => part.stoneId.startsWith('ink-')));
  if (id === 'prism') return settled.instrument.wilds.some((wild) => !state.instrument.wilds.includes(wild));
  if (id === 'reckoner') return settled.instrument.knowledge > state.instrument.knowledge;
  return false;
}

function fail(state: GameState, reason: string): ActionResult {
  return { ok: false, state, reason };
}

function emptyScore(): ActionScore {
  return emptyActionScore();
}

// The counter has its own draw. Looking at a slip or changing the stock never rolls it again.
export function answerProposition(state: GameState, accept: boolean): GameState {
  const p = state.proposition;
  if (state.phase !== 'shop' || state.descent || !p || p.accepted || p.declined) return state;
  if (!accept) return { ...state, proposition: { ...p, declined: true } };
  const stones = allStones(state);
  if (!['everything','loan'].includes(p.kind) && !eligibleTerms(state,stones).includes(p.kind)) return state;
  const pick = (n: number) => nextInt(streamOf(state.seed, 0x74726164, state.round), n).value;
  let next = state;
  const { cost, reward } = terms(p);
  let accepted = cost;
  let polished: typeof p.polished;
  const relics = [...state.relics], treasures = [...(state.treasures ?? [])];
  switch (p.kind) {
    case 'everything':
    case 'blind':
    case 'named': {
      if (!relics.length && !treasures.length) return state;
      if (p.kind === 'everything') {
        relics.length = treasures.length = 0;
      } else {
        const index = p.wanted ? relics.indexOf(p.wanted) : pick(relics.length + treasures.length);
        if (index < 0) return state;
        const name = index < relics.length ? RELIC_DEFS[relics.splice(index,1)[0]].name
          : DEPTHS[treasures.splice(index-relics.length,1)[0]].relic;
        accepted = name;
      }
      const relicGrowth = { ...state.relicGrowth };
      for (const id of state.relics) if (!relics.includes(id)) delete relicGrowth[id];
      next = { ...state, relics, treasures, relicGrowth,
        plainWork: state.plainWork && !relics.includes('the-journeyman') ? { ...state.plainWork, journey: 0 } : state.plainWork,
        lineSums: relics.includes('unfinished-sum') ? state.lineSums : undefined,
        lineColors: relics.includes('the-palimpsest') ? state.lineColors : undefined,
        lampMills: relics.includes('the-ninth-lamp') ? state.lampMills : undefined,
        interestRemainder: relics.includes('compound-interest') ? state.interestRemainder : undefined,
        startingRelic: state.startingRelic && relics.includes(state.startingRelic) ? state.startingRelic : undefined,
        living: relics.includes('the-living-board') ? state.living : undefined };
      if (relics.includes('ovids-metamorphoses')) next = ovidBonus(next);
      break;
    }
    case 'collector': {
      const s = collectorStone(stones);
      next = livingWithout({ ...dropStone(state,s.id), reserved: state.reserved?.filter(id => id !== s.id),
        anchored: state.anchored?.filter(id => id !== s.id) }, s.id);
      accepted = s.color + ' stone · base ' + s.baseValue;
      break;
    }
    case 'apprentice': {
      const cuts = stones.flatMap(s => enhancementsOf(s).map((_,i) => ({s,i})));
      const {s,i} = cuts[pick(cuts.length)];
      const marks = enhancementsOf(s);
      const baseValue = limitInventory(s.baseValue + TERMS.apprentice.reward.base);
      accepted = STONE_DEFS[marks.splice(i,1)[0]].name + ' on the ' + s.color + ' stone';
      polished = { from: s.baseValue, to: baseValue };
      next = replaceStone(state,{ ...s, baseValue, type: marks.shift() ?? 'ordinary', enhancements: marks });
      break;
    }
    case 'loan': next = { ...state, longLoan: true }; break;
    default: next = { ...state, due: { round: state.round+1, kind:p.kind } };
  }
  if (next.due?.round === state.round+1 && next.challenge.upcoming) {
    next = {...next,challenge:{...next.challenge,upcoming:{...next.challenge.upcoming,bargain:next.due.kind}}};
  }
  const money = limitInventory(state.money + ('money' in reward ? reward.money : 0));
  return interestOn({ ...next, money, proposition: { ...p, accepted, polished } }, money - state.money);
}

export function descend(g: GameState): GameState {
  if (g.phase !== 'shop' || !g.wager || g.wager.outcome || g.descent || g.wager.round !== g.round) return g;
  const id = g.wager.id;
  const geo = depthBoard(id);
  // The paid parent owns the entire Workshop. No mutable inventory or deal is shared.
  const sub = structuredClone(g);
  const marks = circled(sub).filter(mark => mark.pos < geo.points.length);
  const descent = beginRound({
    ...sub, lineSums: undefined, lesson: undefined, wager: undefined, proposition: undefined, due: undefined,
    depths: initialDepth(id), degree: 0, boardId:'classic', living: undefined, turns:undefined,
    rng: streamOf(g.seed,0x6465616c,g.round), reserved:[], anchored:[], holdRound:false,
    challenge: { ...sub.challenge, upcoming:clearMeasure(g.round) },
    strip: sub.strip && { marks, chosen:marks.map((_,i) => i) },
    wormholes: sub.wormholes?.filter(pair => pair.every(p => p < geo.points.length)),
    engravings: geo.points.map((_,i) => sub.engravings[i] ?? []),
  },0);
  return { ...g, descent };
}

export function finishDescent(g: GameState, forfeit = false): GameState {
  const { wager, descent: run } = g;
  if (!run || !wager || wager.outcome || !g.shop || (!forfeit && run.phase === 'playing')) return g;
  if (run.phase === 'victory') return { ...g, descent:undefined, wager:{ ...wager, outcome:'won' },
    treasures:[...(g.treasures ?? []),wager.id] };
  // The numbered Omen was kept. Record the fatal board separately so the ledger
  // can show both results without importing temporary changes from the descent.
  return {
    ...g, phase: 'defeat', shop: null, proposition: undefined, descent: undefined,
    wager: { ...wager, outcome: 'lost', loss: {
      reason: run.phase === 'playing' ? 'conceded' : run.actions <= 0 ? 'actions' : 'stuck',
      score: run.scoreExact, target: run.targetExact, missing: run.depths && remainingGoal(run.depths),
    } },
  };
}

/** Relics of the Deeper Measures that can still answer during this Measure. */
export function activeTreasures(g: GameState): DepthId[] {
  const rules = suppressionFor(measureOf(g));
  if (rules.relics || !g.treasures) return [];
  const {returnedTreasures,treasuresSpent} = g.memory;
  return g.treasures.filter(id => (!rules.lent || returnedTreasures?.includes(id)) && !(rules.relicsOnce && treasuresSpent?.includes(id)));
}

export function hasTreasure(g: GameState, id: DepthId) {
  return activeTreasures(g).includes(id);
}

export function feedFurnace(g: GameState, index: number): GameState {
  if (g.phase !== 'playing' || !hasTreasure(g,'furnace') || g.power?.fire || !g.hand[index]) return g;
  const hand = g.hand.slice(), bag = g.bag.slice();
  const [burnt] = hand.splice(index,1,...bag.splice(0,1));
  return conclude({ ...g, hand, bag, ashes:[...g.ashes,burnt], power:{ ...g.power,fire:true } }).state;
}

export function planetTurns(g: GameState) {
  if (!hasTreasure(g,'observatory') || g.power?.turn) return [];
  return boardNow(g).rings.flatMap((_,ring) => ([1,-1] as const).map(direction => ({ring,direction})).filter(t => wheelPosition(g,t,true)));
}

export function turnPlanet(g: GameState, turn: WheelTurn): ActionResult {
  if (!hasTreasure(g,'observatory') || g.power?.turn) return fail(g,'blocked');
  const shift = wheelPosition(g,turn,true);
  if (!shift) return fail(g,'blocked');
  return commit({ ...g,power:{ ...g.power,turn:true } },shift.board,g.hand,g.bag,g.discard,g.hand,
    {kind:'wheel',stoneId:'',wheel:{ ...turn,ids:shift.convoy.map(s=>s.id) }}, { convoy:shift.convoy, free:true, cost:0 });
}

function placeWithCopy(g: GameState, stone: Stone, pos: number) {
  const board = g.board.slice();
  board[pos] = stone;
  if (!g.power?.placed && hasTreasure(g,'mirror')) {
    const other = inversionOf(boardNow(g))[pos];
    if (!board[other] && !closedNow(g).has(other) && !placeBlock(g,g.hand.indexOf(stone),other)) {
      board[other] = { id:'depth-shadow',type:'ordinary',color:stone.color,baseValue:stone.baseValue,spectral:true,ghostActions:9999 };
    }
  }
  return board;
}

function mirrorBlocked(g: GameState, pos: number, from?: number) {
  if (g.depths?.id !== 'mirror') return false;
  const twin = shadowAt(boardNow(g),pos);
  return twin !== pos && twin !== from && !!g.board[twin];
}

export function mirrorBoard(g: GameState, board: readonly (Stone|null)[] = g.board) {
  const geo = boardNow(g);
  return board.map((s,i): Stone|null => {
    const copy = board[shadowAt(geo,i)];
    if (s || !copy) return s;
    return { id:'depth-'+i, type:'ordinary', color:copy.color,baseValue:copy.baseValue,reflection:true,reflects:copy.reflects ?? copy.id,spectral:true };
  });
}

/** What The Trinity of Gold pays for this score: the first Spectrum of the Measure. */
function trinityGold(state: GameState, score: ActionScore): number {
  return hasTreasure(state,'altars') && !state.power?.gold && score.achievements.some(a => a.id === 'spectrum') ? 8 : 0;
}

function treasureEffects(before: GameState, next: GameState, score: ActionScore, clock: boolean, placed: boolean) {
  if (!before.treasures?.length) return next;
  const active = activeTreasures(before);
  const power = { ...next.power };
  let {actions,money} = next;
  const turn = next.memory.actionNumber ?? 0;
  if (placed && active.includes('mirror')) power.placed = true;
  const glass = clock && active.includes('hourglass') && (turn === 4 || turn === 8);
  const grown = active.includes('garden') && score.mills.length > 0;
  if (glass) actions++;
  if (grown) {
    const ids = new Set(score.mills.flatMap(m => m.parts.map(p => p.stoneId)));
    next = remap(next, s => ids.has(s.id) ? { ...s, baseValue:limitInventory(s.baseValue + 8) } : s);
  }
  const gold = trinityGold(before,score);
  if (gold) {
    power.gold = true;
    actions += 2;
    money = limitInventory(money + gold);
  }
  if (before.treasures.includes('serpent')) {
    const first = { ...power.first };
    for (const m of score.mills) {
      first[m.millId] ??= m.exact ?? String(m.total);
      if (m.formation === 'restoration' && active.includes('serpent')) power.echo = true;
    }
    power.first = first;
  }
  if (suppressionOfState(before).relicsOnce) {
    const paid = new Set([...score.mills.flatMap(m => [...m.flats,...m.multipliers]),...score.bonuses].map(part => part.label));
    const spent = active.filter(id => id === 'hourglass' ? glass : id === 'garden' ? grown :
      ['stair','chess','flood'].includes(id) && paid.has(DEPTHS[id].relic));
    if (spent.length) next = { ...next, memory:{ ...next.memory, treasuresSpent:[...(next.memory.treasuresSpent ?? []),...spent] } };
  }
  return { ...next, actions, money, power };
}

export function thorns(g: GameState) {
  const d = g.depths;
  if (d?.id !== 'garden') return [];
  const empty = g.board.flatMap((s,i) => !s && !d.closed.includes(i) ? [i] : []);
  return shuffle(streamOf(g.seed,0x76696e65,d.turn),empty).items;
}

// The first twelve lines are spokes. A Trinity also completes the wager,
// but only the three individual colors count toward the extra payment.
function scoreSpokes(d: DepthState, score: ActionScore) {
  let bonus = 0;
  for (const m of score.mills) {
    if (m.millId >= 12) continue;
    const colors = d.spokes[m.millId] ??= [];
    if (m.color === 'trinity' || colors.includes(m.color)) continue;
    colors.push(m.color);
    if (colors.length === 3) bonus += 2000;
  }
  return bonus;
}

// Offers name points. When the board shifts they go with their stones, and the point a Magnetic stone
// left goes with its ring. A Whirlpool is cut into its point and stays there.
function carryOffers(before: GameState, g: GameState, rings: readonly number[]): RoundMemory {
  const at = new Map(g.board.flatMap((stone, pos) => stone ? [[stone.id, pos] as const] : []));
  const carried = (points: readonly number[]) => points.flatMap(pos => at.get(before.board[pos]?.id ?? '') ?? []);
  const memory = { ...g.memory };
  const { spring, transmute, magnet, copyFrom } = memory;
  if (spring) memory.spring = carried(spring);
  if (copyFrom != null) {
    // As after any other action, the Mask follows a model that has moved and an engraving lets it go.
    const [to] = carried([copyFrom]);
    if (to !== copyFrom) memory.copyFrom = relicReady(g, 'the-doppelganger') ? to : undefined;
  }
  if (transmute?.length) memory.transmute = transmute.flatMap(offer => {
    const open = transmuteTargets(g, offer.millId, offer.color);
    const targets = carried(offer.targets).filter(pos => open.includes(pos));
    return targets.length ? [{ ...offer, targets }] : [];
  });
  if (magnet) {
    memory.magnet = { ...magnet, to: magnet.whirlpool ? magnet.to : rings.indexOf(magnet.to), from: carried(magnet.from) };
    if (!pullTargets({ ...g, memory }).length) memory.magnet = null;
  }
  return memory;
}

// An automatic shift is resolved once, even when the shift scores several new lines.
function afterDepthAction(before: GameState, next: GameState, score: ActionScore, clock: boolean, placed: boolean, motion?: Motion) {
  next = treasureEffects(before,next,score,clock,placed);
  if (!next.depths) return next;
  const geo = playGeometry(next);
  const d = structuredClone(next.depths);
  const board = next.board.slice(), discard = next.discard.slice();
  const rings = board.map((_, pos) => pos);
  const closed = new Set(d.closed), messages: string[] = [];
  const paths = score.mills.map(m => geo.mills[m.millId]);
  const points = new Set(paths.flat());
  const nearby = new Set([...points].flatMap(i => geo.neighbors[i]));
  const turn = d.turn += Number(clock);
  let bonus = 0, shifted = false;
  const spin = (start: number, size: number, delta: number) => {
    rotate(board,start,size,delta);
    rotate(rings,start,size,delta);
    shifted = true;
  };
  const remove = (i:number, burn = false) => {
    const stone = board[i];
    if (!stone) return;
    if (!stone.spectral) discard.push(stone);
    board[i] = null;
    if (burn) d.consumed++;
  };
  switch (d.id) {
    case 'counter':
      // All mills use the page and clasp as they stood before this action.
      // A double mill can make only one payment. Signing takes a later action.
      if (claspOpen(d) && points.has(CLASP)) d.signed = true;
      if (paths.some(path => counterRate(d,path) === 3)) {
        d.paid = Math.min(COUNTER_PAYMENTS, payments(d) + 1);
        d.rightPage = !d.rightPage;
      }
      break;
    case 'chess':
      if ((motion?.kind === 'move' || motion?.kind === 'pull') && paths.length) d.slideMill = true;
      d.pale = [d.pale ?? []].flat().filter(id => id !== motion?.stoneId && id !== motion?.partnerId);
      if (motion?.kind === 'move' && motion.to != null && motion.to % 2) d.pale.push(motion.stoneId);
      break;
    case 'garden': {
      for (const i of closed) if (nearby.has(i) || points.has(13)) {
        closed.delete(i); bonus+=50;
      }
      if (clock) for (const i of thorns(before).filter(i => !board[i]).slice(0,2)) closed.add(i);
      break;
    }
    case 'stair':
      for (let i=0;i<paths.length;i++) bonus += (before.scoredLines.length+i)*STAIR_BONUS;
      for (const i of points) { remove(i); closed.add(i); }
      break;
    case 'lantern':
      for (const i of nearby) if (closed.delete(i)) d.lit.push(i);
      if (!d.kindled && !d.illuminated && board.length-closed.size >= LANTERN_THRESHOLD) {
        bonus += 250;
        d.kindled = true;
      }
      if (!d.illuminated && !closed.size) { bonus+=500; d.illuminated=true; }
      if (clock && turn%3===0) for (const i of d.lit.splice(0,2)) closed.add(i);
      break;
    case 'furnace':
      if (motion?.to === 11 && board[11]) d.fed = true;
      remove(11,true);
      if (clock && turn%3===0) {
        let oldest = -1;
        board.forEach((s,i) => {
          if (s && (oldest<0 || next.memory.tenure[i]>next.memory.tenure[oldest])) oldest=i;
        });
        if (oldest>=0) remove(oldest,true);
      }
      if (d.consumed !== before.depths?.consumed) messages.push('Consumed '+(d.consumed-(before.depths?.consumed ?? 0)));
      break;
    case 'flood':
      if (clock && turn%4===0 && turn<=12) {
        if (turn === 4) d.imprint = board.slice(0,8).some(Boolean) && board.slice(8).some(Boolean);
        for (let i=0;i<turn*2;i++) { closed.add(i); remove(i); }
        messages.push('A ring sank');
      }
      break;
    case 'altars':
      score.mills.forEach((m,i) => d.altars[Math.floor(paths[i][0]/9)] += m.total);
      break;
    case 'serpent':
      if (clock && turn === 1) d.rider = board.slice(0,12).find(Boolean)?.id;
      if (d.rider && !board.slice(0,12).some(s => s?.id === d.rider)) delete d.rider;
      bonus += scoreSpokes(d,score);
      if (clock) {
        spin(0,12,1);
        if (turn%2===0) spin(24,12,-1);
      }
      break;
    case 'observatory':
      if (score.points>0) {
        spin(0,8,1);
        spin(8,8,-1);
      }
      break;
    case 'hourglass':
      if (clock && turn%4===0) {
        if (turn === 4) d.imprint = !!board[8];
        tumble(board,geo,turn%8===4);
        shifted=true;
      }
      break;
  }
  d.closed = [...closed];
  let g: GameState = { ...next, board, discard, depths:d };
  if (shifted) {
    const silverMoves = movedStones(next, board);
    if (silverMoves) g.memory = { ...g.memory, silverMoves };
    // A stone the board has moved scores on arrival, then starts a new stay, as with Llull's Wheels.
    const stay = (actions: number) => {
      g.memory = { ...g.memory, tenure: g.board.map((stone, pos) => !stone ? 0
        : stone.id === next.board[pos]?.id ? g.memory.tenure[pos] : actions) };
    };
    stay(0);
    g = checkAxle(g);
    const query = offTheClock(scoreQuery(g,board,'move',null,g.hand,null));
    const automatic = evaluateTransition({ ...query, action:'event' });
    messages.push((d.id==='hourglass' ? 'Glass turned' : 'Rings turned') + ' · +' + automatic.points);
    if (automatic.mills.length) {
      if (d.id === 'serpent') bonus += scoreSpokes(d,automatic);
      const rewards = scoreRewards(g, automatic, query.board, g.memory, g.actions);
      let paid = applyScore(noteRings(next, { ...g, memory: rewards.memory, completedMills: standingLines(query) }),automatic);
      paid.auspices = auspicesAfter(g,automatic);
      paid.actions += tideActions(automatic);
      if (rewards.work) paid.plainWork = rewards.work;
      for (const { count } of rewards.extra) paid.actions += count;
      paid = learn(paid,automatic).state;
      paid = settleDepartures(paid,automatic);
      paid = treasureEffects(g,paid,automatic,false,false);
      Object.assign(g,interestOn(paid,paid.money - g.money));
    }
    stay(1);
    g.memory = carryOffers(next, g, rings);
  }
  // The board may have taken the stone chosen for a copy.
  if (g.memory.copyFrom != null && !g.board[g.memory.copyFrom]) g.memory = { ...g.memory, copyFrom: undefined };
  if (bonus) {
    const total = exactAdd(g.scoreExact,bonus);
    g.score=total.n; g.scoreExact=total.exact;
    messages.push('Board bonus +'+bonus);
  }
  d.message = messages.join(' · ');
  const lines = standing(g,g.board);
  g.completedMills = d.id === 'cathedral' ? [...cathedral(geo,lines).keys()] : lines;
  return g;
}
