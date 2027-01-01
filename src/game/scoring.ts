import { INVENTORY_LIMIT, inventoryPower, limitGrowth, limitIncome } from './inventory';
import { copies, isDirectFormation } from './defs';
import { nextInt } from './rng';
import { CLASSIC, activeBoard, completeMillIds, reflectionBlocked, oppositeMill, isCrooked, isOrdinaryColor, isWildStone, millsSharePosition, wildAtPoint, winningColor, withCrooked, type BoardGeometry } from './board';
import { matchesHandColor, ORDINARY_COLORS, stainedWilds, tintBoard } from './color';
import { LAMP_COUNT, RUNNING_CAP, censusBonus } from './relics';
import { ENGRAVING_DEFS, RELIC_DEFS, AUSPICE_DEFS, AUSPICE_VALUES, DISCARD_VALUES, FORMATION_DEFS, PACT_FORMATIONS, STONE_DEFS, UNSTABLE_FACTOR, breakthroughFactor, enhancementsOf, exactFormationBonus, hasEnhancement, hasRelic, sharesInscription, standardRetention, stoneSignature, uniqueRelics } from './defs';
import { balanceBonus, emptyPulse } from './instruments';
import { INTRINSIC_DEFS, PEARL_GROWTH, innateAbility, intrinsicOf, moonFactor, readingOrder } from './intrinsic';
import { settleAfterimage } from './ash';
import { NO_SUPPRESSION, OMEN_DEFS } from './omens';
import { pack, publish, toBig } from './points';
import { roman } from '../art/notebook';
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
  LedgerEntry,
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
  RoundMemory,
  RubyGain,
  ScoreAftermath,
  Stone,
  StonePart,
  StoneType,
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
  vigil?: readonly number[];
  weir?: readonly { pos: number; to: number }[];
  /** Stained Glass: a stone standing on one of these points is read in the glass's color. */
  stain?: readonly ColorPoint[];
  /** Closed points have neither an active stone nor a usable vacancy. */
  closed?: readonly number[];
  /** Points and connections an Affliction marks while it lasts: The Ashen Coin. */
  marked?: { points: readonly number[]; edges: readonly (readonly [number, number])[] };
}

import { cathedral, counterRate, depthFactor, DEPTHS } from './depths';
export interface ScoreQuery {
  silverMoves?: Record<string, number>;
  emberReady?: boolean;
  lineSums?: Record<number, number>;
  depths?: import('./types').GameState['depths'];
  treasures?: import('./types').GameState['treasures'];
  power?: import('./types').GameState['power'];
  /** The Afterimage: what is written on each line. Missing when the Omen is not here. */
  afterimage?: Readonly<Record<number, string>>;
  /** Trigger bonuses spent under The Closed Eye. Their continuous rules still count. */
  relicsSpent?: readonly RelicId[];
  rollSeed?: number;
  /** Actions left. Missing for a step that is not one of the Measure's actions. */
  actionsLeft?: number;
  /** Actions still in hand, whatever kind of step this is. */
  actionsHeld?: number;
  sundial?: string;

  tithes?: Readonly<Record<string, number>>;
  relicGrowth?: Partial<Record<RelicId, number>>;
  colorsScored?: Partial<Record<OrdinaryColor, number>>;
  shattered?: boolean;

  board: readonly (Stone | null)[];
  previousCompleted: readonly number[];
  scoredLines: readonly number[];
  relics: readonly RelicId[];
  ledger?: readonly LedgerEntry[];
  notched?: readonly string[];
  resonantLines?: readonly number[];
  orchardPaid?: readonly number[];
  firstFigure?: FormationId;
  /** Built once for large racks and shared by the action's tie-breaks and replays. */
  relicCounts?: ReadonlyMap<RelicId, number>;
  /** The Shopkeeper’s Lamp's count, and how many actions in a row The Running Mill has run. */
  lampMills?: number;
  lastExchange?: boolean;
  axle?: RoundMemory['axle'];
  linkedAlready?: boolean;
  expiring?: number[];
  unwind?: boolean;
  invested?: readonly string[];
  simpleThisMeasure?: number;
  riverbed?: readonly string[];
  running?: number;
  millUpgrade: number;
  firstMillScored: boolean;
  /** True when this action spends the Measure's last action. */
  finalAction?: boolean;
  /**
   * What happened. An event scores without a stone being placed or slid: The Sacrificial Altar, The
   * The Smaragdine Tablet and The Great Work. It is neither a placement nor a slide.
   */
  action: 'place' | 'move' | 'event';
  /** Only a stone deliberately flown to a distant empty point. */
  flying?: boolean;
  /** Free movements and events do not advance ongoing effects like Amber. */
  offClock?: boolean;
  movedStoneId: string | null;
  /**
   * The point a moved stone left. Exchange reads it: the mills that stood through this point broke as
   * the stone slid away. Omitted queries take the broken mills to be those standing before and not after.
   */
  movedFrom?: number | null;
  reversal?: boolean;
  placedStoneId?: string | null;
  engravings?: readonly (readonly EngravingId[])[];
  mastery?: Partial<Record<FormationId, number>>;
  /** Breakthrough tiers bought, 0 to 3. Omitted queries have none. */
  breakthroughs?: Partial<Record<FormationId, number>>;
  spectrumAwarded?: boolean;
  spectrumMills?: readonly number[];
  /** For saves made before the individual pairs were tracked. */
  reflectionAwarded?: boolean;
  reflectionPairs?: readonly number[];
  equilibriumActive?: boolean;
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
  harvested?: readonly number[];
  /** Destination of a free Whirlpool pull, distinct from a Magnetic pull. */
  whirlpool?: number;
  replayedLines?: readonly number[];
  /** An additional scoring of an existing line, outside the direct mills. */
  replay?: boolean;
  pyres?: readonly number[];
  aqueducts?: readonly [number, number][];
  penumbraUsed?: boolean;
  funeralUrn?: number;
  censer?: number | string;
  undertow?: readonly number[];
  lastSpent?: number;
  jasper?: readonly string[];
  topaz?: readonly string[];
  mint?: readonly OrdinaryColor[];
  lastAction?: 'place' | 'move' | null;
  rings?: readonly number[];
  sanctuary?: readonly boolean[];
  secondLife?: number;
  /** The Ninth Bell has rung this Measure. */
  bell?: boolean;
  /** Stones The Limner's Brush made wild. A relic's doing: The Hollow silences them, The Closed Eye does not. */
  brushed?: readonly string[];
  /** Stones in the bag when the action begins: The Drained Flask. */
  bagCount?: number;
  /** Stones in the discard pile when the action begins: The Undertaker. */
  discardCount?: number;
  discards?: readonly Stone[];
  polymath?: readonly string[];
  /** Own colors of this Measure's discards, in order, pile and returned alike: The Chromatic Funeral. */
  discarded?: readonly Color[];
  challenge?: ScoreChallenge;
  /**
   * The board as it stands, before Stained Glass tints it. Set by effectiveQuery, which leaves
   * `board` in effective colors; read it only for a stone's own color (The Colorless Crown).
   */
  natural?: readonly (Stone | null)[];
  /** The Narrow Door compares candidate lines by scoring each alone against the same snapshot. */
  only?: number;
  /** This Measure's Auspices that have not acted yet. */
  auspices?: readonly Auspice[];

  /** The Altar replays one standing line without completing it. */
  altar?: number;
  /** The Tablet scores every line standing after the turn. */
  forced?: readonly number[];
  /** Stones that slid together in one action, each with where it left and arrived: The Procession. */
  convoy?: readonly { id: string; from: number; to: number }[];
  /** Standing lines with an empty point between their stones. Set by the scorer itself: The Empty Seat. */
  seats?: readonly number[];
  /** The Copper Nail: lines each stone has scored in directly this Measure, and the stones it grew. */
  nail?: Readonly<Record<string, readonly number[]>>;
  nailed?: readonly string[];
  /** The Worn Sandal: points each stone carries toward its next direct mill. */
  sandal?: Readonly<Record<string, number>>;
  /** The Ashen Coin has paid this Measure. */
  ashen?: boolean;
  /** The Three Accounts's run so far. */
  testament?: readonly OrdinaryColor[];
  /** Each line's last direct score this Measure, exact, and the lines The Broken Circle has paid for. */
  lastDirect?: readonly string[];
  lastLineColor?: Readonly<Partial<Record<number, MillColor>>>;
  dismantled?: readonly number[];
  /** The Scraped Leaf's colors, by line id. */
  lineColors?: readonly (readonly OrdinaryColor[])[];
  /** Moonstone: the charges each Moonstone has gathered this Measure, by stone id. */
  moon?: Readonly<Record<string, number>>;
}

/**
 * One direct action scores in this order:
 * board after the action, new lines, formation, snapshot, stone contributions,
 * individual flats, individual multipliers, explicit retriggers, mill flats,
 * mill multipliers (the formation's breakthrough first, then the rest),
 * mill percentages (The Chromatic Funeral, rounded down),
 * Omen penalties, resonance, independent bonuses, then deferred growth.
 * Retriggers do not enqueue further retriggers. Resonance visits each mill once.
 */
function geo(query: ScoreQuery): BoardGeometry {
  const base = query.geometry ?? CLASSIC;
  // The Crooked Rule adds its lines to the board's own; under The Hollow the relics are gone and so are they.
  return owns(query, 'the-crooked-rule') ? withCrooked(base) : base;
}

/** The board's lines as this query reads them, The Crooked Rule's included. */
export function scoringGeometry(query: Pick<ScoreQuery, 'geometry' | 'relics'>): BoardGeometry {
  const base = query.geometry ?? CLASSIC;
  return owns(query, 'the-crooked-rule') ? withCrooked(base) : base;
}

function sup(query: ScoreQuery): Suppression {
  return query.challenge?.suppression ?? NO_SUPPRESSION;
}

/**
 * The query as the Omens leave it. The Hollow silences every relic, The Unwritten every engraving,
 * and The Closed Eye the instrument. Nothing the practitioner owns is touched; the scorer simply
 * does not see what is silent.
 */
export function effectiveQuery(query: ScoreQuery): ScoreQuery {
  const rules = query.challenge?.suppression;
  const stain = query.challenge?.stain;
  if (!rules && !stain?.length && !query.challenge?.closed?.length) return query;
  // Stained Glass tints the board that color is read from. Reading it twice changes nothing.
  const original = query.natural ?? query.board;
  const closed = query.challenge?.closed;
  const natural = activeBoard(original, closed);
  // Keep ownership intact, but exclude suspended stones from collection bonuses and shared growth.
  let collection = query.collection;
  if (collection && closed && natural !== original) {
    collection = collection.filter(stone => !closed.some(pos => original[pos]?.id === stone.id));
  }
  return {
    ...query,
    collection,
    relics: rules?.relics ? [] : query.relics,
    relicCounts: rules?.relics ? undefined : query.relicCounts,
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

/** The Chromatic Funeral's boost: +15% for each distinct ordinary color discarded this Measure. */
function funeralBoost(query: ScoreQuery): MillBoost | null {
  if (!owns(query, 'the-chromatic-funeral')) return null;
  const colors = new Set((query.discarded ?? []).filter(isOrdinaryColor));
  if (colors.size === 0) return null;
  const percent = DISCARD_VALUES.funeral * colors.size * relicCount(query, 'the-chromatic-funeral');
  return { label: RELIC_DEFS['the-chromatic-funeral'].name, percent, relic: 'the-chromatic-funeral' };
}

/** Floor division for exact totals, so a boost always rounds down. */
function floorDiv(value: bigint, by: bigint): bigint {
  const q = value / by;
  return value < 0n && q * by !== value ? q - 1n : q;
}

/** An inscription that is cut into the stone and not silenced by an Omen. */
function cut(query: ScoreQuery, stone: Stone, type: Parameters<typeof hasEnhancement>[1]): boolean {
  return hasEnhancement(stone, type) && (!sup(query).inscriptions || sheltered(query, stone));
}

// A Mirror may score with a different object carrying the same identity.
function sheltered(query: ScoreQuery, stone: Stone): boolean {
  // A Phantom ghost occupies its point with its own base and copied inscriptions.
  if (hasEnhancement(stone, 'hematite')) return true;
  if (stone.reflection || stone.chalk || sup(query).engravings) return false;
  const pos = query.board.findIndex(s => s?.id === stone.id);
  return pos >= 0 && activeMarksAt(query, pos).includes('sanctuary');
}

function stoneRules(query: ScoreQuery, stone: Stone): Suppression {
  const rules = sup(query);
  if (!(rules.base != null || rules.innate || rules.pale || rules.eclipse || rules.inscriptions) || !sheltered(query, stone)) return rules;
  return { ...rules, base: null, innate: false, pale: null, eclipse: false, inscriptions: false };
}

function dormantAt(query: ScoreQuery, position: number): boolean {
  if (query.challenge?.vigil?.includes(position)) return true;
  if (!query.challenge?.dormant?.includes(position)) return false;
  const stone = query.board[position];
  return !stone || !hasEnhancement(stone, 'hematite');
}

/**
 * The stone standing on a point. A Phantom's ghost or a Looking Glass's reflection forms mills and
 * scores, but it is no stone: it has no nature, and what counts stones passes over it.
 */
function stoneAt(query: ScoreQuery, position: number): Stone | null {
  const stone = query.board[position];
  return stone && !stone.spectral ? stone : null;
}

/** A reflection's id belongs to its point, so the axle also remembers the stone it showed. */
export function isAxle(stone: Stone | null | undefined, axle: NonNullable<RoundMemory['axle']>): stone is Stone {
  return stone?.id === axle.id && stone.reflects === axle.reflects;
}

/** An empty point. A reflection leaves its glass point empty, and a stone may still be placed there; a ghost holds its point. */
function vacantAt(query: ScoreQuery, position: number): boolean {
  const stone = query.board[position];
  return (!stone || !!stone.reflection) && !query.challenge?.closed?.includes(position);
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

/** The base value a stone scores with. The Alchemist's Folly overrides it; the stored value is untouched. */
function baseOf(query: ScoreQuery, stone: Stone): number {
  return stoneRules(query, stone).base ?? stone.baseValue;
}

/** Base values a line contributes to the Carillon. A dormant stone adds nothing. */
function lineBase(query: ScoreQuery, line: readonly number[]): bigint {
  return line.reduce((total, pos) => {
    const stone = query.board[pos];
    return total + (stone && !dormantAt(query, pos) ? toBig(baseOf(query, stone)) : 0n);
  }, 0n);
}

/** The innate ability that fires, after The Black Sun and The Pale Stone. A Mirror cannot copy a silenced nature. */
function abilityOf(
  query: ScoreQuery,
  stone: Stone,
  previous: Stone | null,
  next: Stone | null,
): ReturnType<typeof innateAbility> {
  const rules = stoneRules(query, stone);
  if (rules.innate) return { ability: null, copied: false };
  if (rules.pale && intrinsicOf(stone) === rules.pale) return { ability: null, copied: false };
  const muted = (entry: Stone | null) => {
    if (!entry) return null;
    const neighbor = stoneRules(query, entry);
    return neighbor.innate || intrinsicOf(entry) === neighbor.pale ? null : entry;
  };
  return innateAbility(stone, muted(previous), muted(next));
}

/** Lines standing on this board, as the Measure's Omens allow them to be read. */
export function standingLines(raw: ScoreQuery): number[] {
  const query = effectiveQuery(raw);
  const geometry = geo(query);
  const full = completeMillIds(
    query.board,
    query.engravings,
    geometry,
    wildIdsOf(query),
    owns(query, 'trinity'),
    !sup(query).inscriptions,
    query.challenge?.dormant,
  );
  if (!owns(query, 'the-empty-seat')) return full;
  // A seat sits on a straight line: a crooked line's corner is no seat.
  const seats = geometry.mills.flatMap((line, id) => (!isCrooked(geometry, id) && seatColor(query, line) ? [id] : []));
  return [...full, ...seats].sort((a, b) => a - b);
}

/** Every standing line with the color it stands in, read as the scorer reads it. */
export function standingColors(raw: ScoreQuery): { millId: number; color: MillColor }[] {
  const plain = effectiveQuery(raw);
  const geometry = geo(plain);
  const formed = standingLines(raw);
  const seats = formed.filter((id) => geometry.mills[id].some((pos) => !plain.board[pos]));
  const query: ScoreQuery = seats.length ? { ...plain, seats } : plain;
  return formed.flatMap((millId) => {
    const color = lineColor(query, millId, geometry);
    return color ? [{ millId, color }] : [];
  });
}

/**
 * The Empty Seat: two stones of one ordinary color at the ends of a line, neither of them wild, with
 * the point between them empty and open. The empty point is not a stone: it has no color, no nature
 * and no inscription. Returns the color, or null when the line is not such a seat.
 */
function seatColor(query: ScoreQuery, line: readonly number[]): OrdinaryColor | null {
  if (!owns(query, 'the-empty-seat')) return null;
  const [first, middle, last] = line;
  if (query.board[middle] || query.challenge?.closed?.includes(middle)) return null;
  const left = query.board[first];
  const right = query.board[last];
  if (!left || !right) return null;
  const wildIds = wildIdsOf(query);
  const wild = (pos: number) => wildAtPoint(query.board[pos], marksAt(query, pos), wildIds, !sup(query).inscriptions, !!query.challenge?.dormant?.includes(pos));
  if (wild(first) || wild(last)) return null;
  if (!isOrdinaryColor(left.color) || left.color !== right.color) return null;
  return left.color;
}

/**
 * Two lines touch when they share a point. An empty seat is no stone, so two lines that meet only
 * there do not touch: The Empty Seat. Without it, every shared point is a stone and this is geometry.
 */
function touches(query: ScoreQuery, a: number, b: number): boolean {
  const geometry = geo(query);
  const seats = query.seats;
  if (!seats?.length) return millsSharePosition(a, b, geometry);
  const right = geometry.mills[b];
  return geometry.mills[a].some((pos) => right.includes(pos)
    && !(query.board[pos] == null && (seats.includes(a) || seats.includes(b))));
}

/** What The Copper Nail drives into a stone, for good. */
export const NAIL_GAIN = 10;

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

// Append the difference as a final bonus. Mill history, replays and retention keep their unscaled amounts.
export const EQUILIBRIUM_FACTOR = 3;
export function applyEquilibrium(score: ActionScore): void {
  const subtotal = toBig(score.exact);
  if (subtotal <= 0n) return;
  const total = subtotal * BigInt(EQUILIBRIUM_FACTOR);
  const extra = pack(total - subtotal);
  score.bonuses.push({ label: RELIC_DEFS.equilibrium.name, amount: extra.n, exact: extra.exact, relic: 'equilibrium' });
  score.relics.push('equilibrium');
  score.exact = String(total);
  score.points = publish(total);
}

// Large racks have already been counted. Use the same index for presence
// checks throughout an action, including every line in the forecast.
function owns(query: Pick<ScoreQuery, 'relics' | 'relicCounts'>, id: RelicId): boolean {
  return query.relicCounts ? (query.relicCounts.get(id) ?? 0) > 0 : hasRelic(query.relics, id);
}

function relicCount(query: ScoreQuery, id: RelicId): number {
  return query.relicCounts ? query.relicCounts.get(id) ?? 0 : copies(query.relics, id);
}

// Every destination in a preview uses the same rack. Check its contents as
// well as its identity, since callers can edit a rack in place between moves.
const counted = new WeakMap<readonly RelicId[], { ids: RelicId[]; counts: ReadonlyMap<RelicId, number> }>();

function countsFor(rack: readonly RelicId[]): ReadonlyMap<RelicId, number> {
  const last = counted.get(rack);
  if (last && last.ids.length === rack.length && rack.every((id, i) => id === last.ids[i])) return last.counts;
  const counts = new Map<RelicId, number>();
  for (const id of rack) counts.set(id, (counts.get(id) ?? 0) + 1);
  counted.set(rack, { ids: [...rack], counts });
  return counts;
}

export function evaluateTransition(raw: ScoreQuery): ActionScore {
  let plain = effectiveQuery(raw);
  if (!plain.relicCounts && plain.relics.length > 12) {
    plain = { ...plain, relicCounts: countsFor(plain.relics) };
  }
  const rules = sup(plain);
  const geometry = geo(plain);
  let formed = standingLines(plain);
  const depth = plain.depths;
  const distance = depth?.id === 'cathedral' ? cathedral(geometry,formed) : null;
  if (distance) formed = formed.filter(i => distance.has(i));
  // The Empty Seat: lines standing with an empty point between their stones.
  const seatIds = formed.filter((id) => geometry.mills[id].some((pos) => !plain.board[pos]));
  const query: ScoreQuery = seatIds.length ? { ...plain, seats: seatIds } : plain;
  const previous = new Set(query.previousCompleted);
  const fresh = query.altar != null ? [] : query.forced
    ? query.forced.filter(id => formed.includes(id))
    : formed.filter(id => !previous.has(id));
  const already = new Set(query.scoredLines);
  // Lines allowed to score directly. The Broken Serpent keeps a line from scoring twice; The
  // The Narrow Door keeps only the strongest of several. The rest still stand on the board.
  let eligible = rules.once ? fresh.filter(id => !already.has(id) && !query.replayedLines?.includes(id)) : fresh;
  // Each Crooked Rule admits one more of the strongest crooked lines.
  let held: number[] = [];
  const crooked = eligible.filter((id) => isCrooked(geometry, id));
  const limit = Math.max(1, relicCount(query, 'the-crooked-rule'));
  if (query.only == null && crooked.length > limit) {
    const kept = rankedLines(query, crooked).slice(0, limit);
    held = crooked.filter(id => !kept.includes(id));
    eligible = eligible.filter((id) => !held.includes(id));
  }
  if (query.only != null) eligible = eligible.filter((id) => id === query.only);
  else if (rules.division && eligible.length >= 2) eligible = rankedLines(query, eligible).slice(0, 1);
  const suppressed = fresh.filter((id) => !eligible.includes(id) && !held.includes(id));
  // A crooked mill never counts toward a Double Mill: it is named as if it formed alone, and the
  // straight mills beside it count only one another.
  const together = eligible.filter((id) => !isCrooked(geometry, id));
  // A pair of returning lines is classified individually. A new line keeps the whole
  // pair a Double Mill, and larger simultaneous formations keep their usual rules.
  const restoredPair = together.length === 2 && together.every(id => already.has(id));
  const double = together.length >= 2 && !restoredPair;
  const occupied = query.board.filter((_, pos) => stoneAt(query, pos)).length;
  const relics = new Set<RelicId>();
  const money: MoneyGain[] = [];
  const rubyMap = new Map<string, number>();
  const innateMap = new Map<string, number>();
  const orchardMap = new Map<string, number>();
  // The two arms of a Double can share a point. Growth counts both, cash counts the point once.
  const orchardPaid = new Set(query.orchardPaid);
  const infusionMap = new Map<string, number>();
  const removed: string[] = [];
  const sparks: Spark[] = [];
  // Echo answers every stone that scores on it, once an action: nothing carries between actions.
  const echoSpent = new Set<number>();
  const jasperGains: RubyGain[] = [];
  const rosetta = owns(query, 'the-rosetta-stone');
  const prodigies = prodigyIds(query);
  const collection = collectionOf(query);

  const astrolabe = astrolabeBonuses(query, eligible, already);
  const harmony = query.instrument?.id === 'balance' ? balanceBonus(query.board) : null;
  const knowledge = query.instrument?.id === 'reckoner' ? query.instrument.knowledge : 0;

  const funeral = funeralBoost(query);
  const millExacts: bigint[] = [];
  /** The Afterimage's half of each direct mill, for the line opposite. */
  const withheld: { millId: number; withheld: bigint }[] = [];
  const shape = shapeOf(query, formed, previous, geometry);
  const touch = (a: number, b: number) => touches(query, a, b);
  // The Tripod reads the standing shape even when the pair earns no board bonus.
  const reflected = owns(query, 'the-tripod') ? reflectionPairs(query, formed, geometry)[0] : null;
  // So do the Peacock's Tail and Solomon's Circle, for the three colors and for a whole ring.
  const arrayed = owns(query, 'the-peacocks-tail')
    && new Set(formed.map(id => lineColor(query, id, geometry)).filter(isOrdinaryColor)).size === 3;
  const encircled = owns(query, 'solomons-circle')
    && formedRings(formed.filter(id => !seatIds.includes(id)), geometry).length > 0;
  const boons = auspiceBoons(query, eligible, geometry);
  const testament = testamentRun(query, eligible, geometry);
  const sandalSpent = new Set<string>();
  // Shared across direct mills only. A preview owns its own copy of both records.
  const notched = owns(query, 'ninth-notch') ? new Set(query.notched) : undefined;
  // A shared stone pays once. Accord can read that score on every direct arm.
  const accordScores = owns(query, 'accord') ? new Map<number, bigint>() : undefined;
  const entries = owns(query, 'shopkeepers-ledger') ? new Map<string, LedgerEntry>() : undefined;
  // Moonstones whose charges this action uses, Eclipses and what they absorb, Unstable stones to destroy after every replay.
  const moonSpent = new Set<string>();
  const fullMoons = new Set<string>();
  const restore = new Map<string, number>();
  const sealGains = new Set<Stone>();
  let crownLines = 0;
  const absorbing: { eclipseId: string; ids: string[] }[] = [];
  const shattering = new Set<string>();
  let ashen = query.ashen ?? false;

  // A whole-line replay counts for Sapphire, Obsidian and Discovery, but it
  // cannot turn a later direct completion into a Restoration. Simultaneous
  // lines still read the same pre-action history, apart from their own repeats.
  const inscriptionLines = query.replayedLines?.length
    ? [...new Set([...query.scoredLines, ...query.replayedLines])]
    : query.scoredLines;
  const scoredThisAction = new Set<number>();
  function stoneQuery(source: ScoreQuery, id: number): ScoreQuery {
    const repeat = scoredThisAction.has(id) && !inscriptionLines.includes(id);
    if (!repeat && source.scoredLines === inscriptionLines && source.firstMillScored === plain.firstMillScored) return source;
    return {
      ...source, firstMillScored: plain.firstMillScored,
      scoredLines: repeat ? [...inscriptionLines, id] : inscriptionLines,
    };
  }

  // Only newly completed lines can earn a board award. Once earned, it replaces the
  // direct formation on every scoring line, including sides retained by the Tablet.
  const completedNow = query.forced ? eligible.filter(id => !previous.has(id)) : eligible;
  const achievements = boardAchievements(query, formed, geometry, rosetta, relics, completedNow);
  const boardFormation = achievements.at(0)?.id;

  // Assign each position before scoring. A newly completed line takes precedence
  // over standing support, with board order breaking ties between closing lines.
  const owner = new Map<number, ScoringSlice>();
  function slice(id: number): ScoringSlice {
    const owned = geometry.mills[id].filter(pos => query.board[pos] && !owner.has(pos));
    const side: ScoringSlice = { id, owned, repeats: [] };
    for (const pos of owned) owner.set(pos, side);
    return side;
  }
  const plans = eligible.map(id => {
    const direct = classifyMill(id, double && !isCrooked(geometry, id), already.has(id), shape);
    const formation = boardFormation ?? direct.formation;
    return { ...direct, formation, primary: slice(id), support: [] as ScoringSlice[] };
  });
  // Simultaneous lines all see the same set of winning formations.
  const formationKinds = owns(query, 'the-grand-design') || owns(query, 'the-tetraktys')
    ? new Set([...(query.seen ?? []), ...plans.map(plan => plan.formation)])
    : undefined;
  const groups = new Map<BoardAchievement | 'double' | number, ScoringSlice[]>();
  for (const plan of plans) {
    const id = plan.primary.id;
    const award = achievements.find(a => a.ring == null ? a.mills?.includes(id) : geometry.rings[a.ring].includes(id));
    const key = award ?? (plan.formation === 'double' ? 'double' : id);
    if (completedNow.includes(id) && !groups.has(key)) {
      const supports = formationSupports(id, plan.formation, plan.joins, award, geometry, shape);
      // The Narrow Door and The Crooked Rule can leave a new side
      // standing without awarding it a direct score.
      plan.support = supports.filter(other => !eligible.includes(other)).map(slice);
    }
    const group = groups.get(key) ?? [];
    group.push(plan.primary, ...plan.support);
    groups.set(key, group);
  }
  if (!rules.retriggers && (plans.length > 1 || plans[0]?.support.length)) {
    planEternalRepeats(query, geometry, [...groups.values()], owner);
  }

  // A junction is the point shared with the same standing line that supplies
  // the Linked Mill's support. Only occupied intersections connect groups.
  const linked = plans.filter(plan => plan.formation === 'linked');
  const junctions = linked.flatMap(plan => {
    const line = plan.primary.id;
    const support = formed.find(other => other !== line && previous.has(other) && touch(line, other));
    if (support === undefined) return [];
    return geometry.mills[line].filter(pos => query.board[pos] && geometry.mills[support].includes(pos)).slice(0, 1);
  });
  const clusters = formed.length >= 4 || linked.length || query.axle
    ? clustersOf(formed, touch) : undefined;
  const groupOf = (id: number) => formed.filter(line => clusters?.get(line) === clusters?.get(id));
  const connectedFour = formed.length >= 4 && [...new Set(clusters!.values())].some(id => groupOf(id).length >= 4);
  const axle = query.axle ? (isAxle(query.board[query.axle.pos], query.axle) ? query.axle.pos : undefined)
    : !query.linkedAlready ? junctions[0] : undefined;
  const hub = axle !== undefined && owns(query, 'millwrights-axle')
    ? formed.find(id => geometry.mills[id].includes(axle)) : undefined;
  const formedSet = new Set(formed);
  let simpleCount = query.simpleThisMeasure ?? 0;
  // A replay shares the action's spent effects and stone aftermath, but it is
  // neither another placement nor a newly formed line.
  const scoreMill = (millId: number, query: ScoreQuery, plan?: typeof plans[number]): MillBreakdown => {
    const replay = !plan;
    const line = geometry.mills[millId];
    const stones = line.map((position) => query.board[position] ?? null);
    const wilds = lineWilds(query, line);
    const color = lineColor(query, millId, geometry);
    if (!color) throw new Error(`Mill ${millId} was marked complete without a winning color.`);
    // A standing line played again by a relic has neither broken nor been restored.
    const reformed = already.has(millId) && !(replay && (query.altar != null || previous.has(millId)));
    const hits: EngravingHit[] = [];
    const { formation: direct, linked, joins, leaves } = plan ?? classifyMill(millId, false, reformed, shape);
    // A passive replay of an older line keeps its own formation.
    const formation = boardFormation && completedNow.includes(millId) ? boardFormation : direct;
    const doubleArm = formation === 'double';
    const isolated = (id: number) => !formed.some(other => other !== id && touch(id, other));
    const alone = isolated(millId);
    const wed = marriageOf(query, line);
    const activationQuery = stoneQuery(query, millId);
    scoredThisAction.add(millId);
    const activated = activateMill(activationQuery, millId, line, stones, color, formation, doubleArm, alone, formedSet, prodigies, hits, echoSpent, sparks, {
      wed, reformed, sandal: sandalSpent, formedNow: !replay && !previous.has(millId),
      ...(plan ? { notched, entries, slice: plan.primary } : {}),
      accordScores: replay && accordScores ? new Map() : accordScores,
      shared: doubleArm && owns(query, 'crossroads')
        ? line.filter(pos => together.some(other => other !== millId && geometry.mills[other].includes(pos)))
        : undefined,
    });
    for (const support of plan?.support ?? []) {
      if (!support.owned.length) continue;
      const side = geometry.mills[support.id];
      const sideColor = lineColor(query, support.id, geometry);
      if (!sideColor) continue;
      // Preserve the original neighbours for Mirror and Void without creating
      // another line bonus, practice gain or resonance source.
      const additional = activateMill(stoneQuery(query, support.id), support.id, side, side.map(pos => query.board[pos]),
        sideColor, formation, false, isolated(support.id), formedSet, prodigies, hits, echoSpent, sparks, {
          reformed: false,
          slice: support, standing: true, formedNow: false,
        });
      combineActivations(activated, additional);
    }
    const peers = peersOf(query, line);
    const flats = flatBonuses(query, peers, line, color, formed, millId, collection);
    if (hub !== undefined && axle !== undefined && clusters!.get(hub) === clusters!.get(millId)) {
      const amount = 3n * BigInt(query.board[axle]!.baseValue);
      flats.push({ label: RELIC_DEFS['millwrights-axle'].name, relic: 'millwrights-axle', amount: publish(amount), exact: String(amount) });
    }
    if (formation === 'exchange' && owns(query, 'weavers-shuttle')) {
      flats.push({ label: RELIC_DEFS['weavers-shuttle'].name, relic: 'weavers-shuttle', amount: 60 });
    }
    if (query.lineSums?.[millId] && owns(query, 'unfinished-sum')) {
      flats.push({ label: RELIC_DEFS['unfinished-sum'].name, relic: 'unfinished-sum', amount: query.lineSums[millId] });
    }
    if (activated.accord > 0n) {
      flats.push({ label: RELIC_DEFS.accord.name, relic: 'accord', amount: publish(activated.accord), exact: String(activated.accord) });
    }
    if (millId === eligible[0] && query.funeralUrn && owns(query, 'funeral-urn')) {
      flats.push({ label: RELIC_DEFS['funeral-urn'].name, relic: 'funeral-urn', amount: query.funeralUrn });
    }
    if (millId === eligible[0] && query.censer && owns(query, 'the-censer')) {
      const bank = toBig(query.censer);
      flats.push({ label: RELIC_DEFS['the-censer'].name, relic: 'the-censer', amount: publish(bank),
        ...(typeof query.censer === 'string' ? { exact: query.censer } : {}) });
    }
    if (!replay && color === 'green') for (const position of line) {
      const count = copies(activeMarksAt(query, position), 'orchard');
      if (!count) continue;
      if (!orchardPaid.has(position)) {
        orchardPaid.add(position);
        money.push({ source: ENGRAVING_DEFS.orchard.name, amount: 3, position });
      }
      for (const pos of line) {
        const partner = query.board[pos];
        if (partner && !partner.spectral) addGain(orchardMap, partner.id, 15 * count);
      }
      hits.push({ position, id: 'orchard' });
    }
    if ((formation === 'simple' || (formation === 'restoration' && alone)) && owns(query, 'first-principles') && rules.formations !== 'forgotten') {
      flats.push({ label: RELIC_DEFS['first-principles'].name, amount: 30 * masteryLevel(query, 'simple'), relic: 'first-principles' });
    }
    if (formationKinds && owns(query, 'the-grand-design')) {
      // A replay can count its own kind without adding it to Measure history.
      const kinds = formationKinds.size + (formationKinds.has(formation) ? 0 : 1);
      flats.push({ label: RELIC_DEFS['the-grand-design'].name, amount: 40 * kinds, relic: 'the-grand-design' });
    }
    if (activated.sandal > 0) flats.push({ label: RELIC_DEFS['the-worn-sandal'].name, amount: activated.sandal, relic: 'the-worn-sandal' });
    const discovered = replay ? 0 : astrolabe.bonus.get(millId) ?? 0;
    if (discovered > 0) flats.push({ label: 'Astrolabe', amount: discovered });
    if (!replay && harmony?.amount) flats.push({ label: 'Balance', amount: harmony.amount });
    if (knowledge > 0) flats.push({ label: 'Reckoner', amount: knowledge });
    // Board bonuses and their breakthroughs are paid once on the award itself.
    if (isDirectFormation(formation)) {
      const bonus = bonusOf(query, formation, rosetta);
      if (bonus !== 0n) flats.push({ label: formationName(formation, together.length), amount: publish(bonus),
        ...(bonus > BigInt(Number.MAX_SAFE_INTEGER) ? { exact: String(bonus) } : {}) });
      if (rosetta && bonus !== bonusOf(query, formation)) relics.add('the-rosetta-stone');
    }
    const multipliers = multiplierList(query, peers, line, occupied, reformed, alone, !!reflected, formation, wilds, collection.length, color);
    if (formation === 'simple') {
      if (!replay) simpleCount++;
      if (simpleCount > 1 && owns(query, 'the-masons-oath')) {
        multipliers.push({ label: RELIC_DEFS['the-masons-oath'].name, factor: Math.min(5, simpleCount), relic: 'the-masons-oath' });
      }
    }
    if (!replay && query.silverMoves && owns(query, 'silvered-edge') &&
        line.some(p => (query.silverMoves?.[query.board[p]?.id ?? ''] ?? 0) >= 2)) {
      multipliers.push({ label: RELIC_DEFS['silvered-edge'].name, factor: 2, relic: 'silvered-edge' });
    }
    if (already.size >= 6 && !already.has(millId) && owns(query, 'brass-punch')) {
      multipliers.push({ label: RELIC_DEFS['brass-punch'].name, factor: 4, relic: 'brass-punch' });
    }
    // Mills formed together are counted in the order they score. A replay is no new mill.
    if (!replay && owns(query, 'the-ninth-lamp') && ((query.lampMills ?? 0) + eligible.indexOf(millId) + 1) % LAMP_COUNT === 0) {
      multipliers.push({ label: RELIC_DEFS['the-ninth-lamp'].name, factor: LAMP_COUNT, relic: 'the-ninth-lamp' });
    }
    if (!replay && owns(query, 'the-running-mill') && exchangeLines(millId, shape).length > 0) {
      multipliers.push({ label: RELIC_DEFS['the-running-mill'].name, factor: Math.min(RUNNING_CAP, 2 + (query.running ?? 0)), relic: 'the-running-mill' });
    }
    if (arrayed) multipliers.push({ label: RELIC_DEFS['the-peacocks-tail'].name, factor: 3, relic: 'the-peacocks-tail' });
    if (encircled) multipliers.push({ label: RELIC_DEFS['solomons-circle'].name, factor: 4, relic: 'solomons-circle' });
    if (owns(query, 'the-tetraktys') && formationKinds && formationKinds.size + Number(!formationKinds.has(formation)) >= 4) {
      multipliers.push({ label: RELIC_DEFS['the-tetraktys'].name, factor: 3, relic: 'the-tetraktys' });
    }
    if (!replay && owns(query, 'the-lituus') && boons.some(boon => boon.mills.includes(millId))) {
      multipliers.push({ label: RELIC_DEFS['the-lituus'].name, factor: 3, relic: 'the-lituus' });
    }
    if (!replay && testament?.fires) multipliers.push({ label: RELIC_DEFS['the-chromatic-testament'].name, factor: 3, relic: 'the-chromatic-testament' });
    if (!replay && harmony?.perfect) multipliers.push({ label: 'Balance ×2', factor: 2 });
    if (query.relics.includes('gambler')) {
      // One time in three, ×3; otherwise ×1. The preview shows the roll before it is played.
      let rng = { state: (query.rollSeed ?? 0) ^ Math.imul(millId + 1, 0x9e3779b1) };
      for (const id of query.relics) if (id === 'gambler') {
        const roll = nextInt(rng, GAMBLER_ODDS);
        rng = roll.rng;
        if (roll.value === 0 || !rules.relicsOnce) multipliers.push({ label: RELIC_DEFS.gambler.name, factor: roll.value === 0 ? 3 : 1, relic: 'gambler' });
      }
    }
    if (query.relics.includes('the-junction') && junctionLinks(query, millId, formed) >= THRESHOLDS.junction) {
      multipliers.push({ label: RELIC_DEFS['the-junction'].name, factor: 2, relic: 'the-junction' });
    }
    if (query.relics.includes('architect')) {
      const count = line.filter(pos => activeMarksAt(query, pos).length > 0).length;
      if (count >= 2) multipliers.push({ label: RELIC_DEFS['architect'].name, factor: count === 3 ? 4 : 2, relic: 'architect' });
    }
    multipliers.push(...activated.crowns.values());
    if (!replay && activated.crowns.size) {
      crownLines++;
      if (owns(query, 'regents-seal')) {
        for (const id of [millId, ...(formation === 'bridge' ? joins ?? [] : [])]) {
          for (const pos of geometry.mills[id]) {
            const stone = query.board[pos];
            if (stone && (formation === 'bridge' || activated.crowns.has(stone.id))) sealGains.add(stone);
          }
        }
      }
    }
    // A Moonstone's charges score its next direct mill whole: every line it forms in this action.
    for (const id of activated.moons) {
      const factor = moonFactor(query.moon?.[id] ?? 0);
      if (factor <= 1) continue;
      multipliers.push({ label: `${INTRINSIC_DEFS.moonstone.name} ×${factor}`, factor });
      moonSpent.add(id);
      if (factor === 4) {
        fullMoons.add(id);
        if (owns(query, 'tide-clock')) {
          restore.set(id, Math.max(restore.get(id) ?? 0, formation === 'exchange' ? 2 : 1));
          relics.add('tide-clock');
        }
      }
    }
    for (const eclipseId of activated.eclipses) {
      // The other stones of the line. A ghost or a reflection is no stone to take in.
      const ids = line.flatMap((pos) => {
        const stone = query.board[pos];
        return stone && !stone.spectral && stone.id !== eclipseId ? [stone.id] : [];
      });
      if (ids.length) absorbing.push({ eclipseId, ids });
    }
    for (const id of activated.unstable) shattering.add(id);
    if (!replay && query.whirlpool != null) {
      hits.push({ position: query.whirlpool, id: 'whirlpool' });
      multipliers.push({ label: ENGRAVING_DEFS.whirlpool.name, factor: 3 });
    }
    if (!replay && color === 'red') {
      const factor = query.pyres?.includes(millId) ? 9 : 3;
      for (const position of line) {
        const count = copies(activeMarksAt(query, position), 'pyre');
        if (!count) continue;
        hits.push({ position, id: 'pyre' });
        for (let i = 0; i < count; i++) multipliers.push({ label: ENGRAVING_DEFS.pyre.name, factor });
      }
    }
    multipliers.push(...engravedMultipliers(query, line, reformed, hits));
    for (const boon of boons) {
      if (!replay && boon.factor > 1 && boon.mills.includes(millId)) {
        multipliers.push({ label: `${AUSPICE_DEFS[boon.kind].name} ×${boon.factor}`, factor: boon.factor, auspice: boon.kind });
      }
    }
    if (!replay && !ashen && owns(query, 'the-ashen-coin') && afflicted(query, line)) {
      multipliers.push({ label: 'The Ashen Coin', factor: 2, relic: 'the-ashen-coin' });
      ashen = true;
    }
    if (!replay && reformed && !previous.has(millId) && owns(query, 'the-philosophers-stone')
        && differentColors(color, query.lastLineColor?.[millId])) {
      multipliers.push({ label: RELIC_DEFS['the-philosophers-stone'].name, factor: 5, relic: 'the-philosophers-stone' });
    }
    const palimpsest = palimpsestFactor(query, millId, color);
    if (palimpsest > 1 && !query.relicsSpent?.includes('the-palimpsest')) multipliers.push({ label: RELIC_DEFS['the-palimpsest'].name, factor: palimpsest, relic: 'the-palimpsest' });
    // The formation's breakthrough multiplies the whole line, stones and bonus alike: once for each
    // line, a Double Mill's included. It is read first, as the formation's own beat.
    const secret = isDirectFormation(formation) ? breakthroughOf(query, formation) : 1;
    if (secret > 1) multipliers.unshift({ label: `${breakthroughLabel(formation, together.length)} ×${secret}`, factor: secret, breakthrough: formation });
    const parts = activated.parts;
    const stoneExact = parts.reduce((sum, part) => sum + toBig(part.exact ?? part.amount), 0n);
    // Each copy contributes a separate line entry. Growth already accumulates across copies
    // and the Gambler rolls separately above. Preserve order for the preview and reckoning.
    for (const flat of flats.slice()) {
      if (!flat.relic || query.relicGrowth?.[flat.relic] || uniqueRelics.has(flat.relic)) continue;
      for (let i = 1; i < relicCount(query, flat.relic); i++) flats.push({ ...flat });
    }
    for (const mult of multipliers.slice()) {
      // A unique rule applies only once. King's Decree is one: the factor belongs to each Crown, once.
      if (!mult.relic || mult.relic === 'gambler' || uniqueRelics.has(mult.relic)) continue;
      for (let i = 1; i < relicCount(query, mult.relic); i++) multipliers.push({ ...mult });
    }
    if (!replay && query.treasures?.includes('stair') && already.size) flats.push({label:DEPTHS.stair.relic, amount:60*already.size});
    if (query.treasures?.includes('counter') && !query.firstMillScored) multipliers.push({label:DEPTHS.counter.relic, factor:4});
    if (query.treasures?.includes('chess') && query.action === 'move') multipliers.push({label:DEPTHS.chess.relic, factor:3});
    if (depth) {
      const path = geometry.mills[millId];
      let bonus = 1;
      if (depth.id === 'hourglass' && path.includes(8)) bonus = 2;
      if (depth.id === 'counter') {
        const rate = counterRate(depth, path);
        bonus = rate === 5 && already.has(millId) ? 1 : rate;
      }
      if (depth.id === 'chess' && query.action === 'move' && query.movedFrom != null && !already.has(millId)) bonus = 3;
      if (depth.id === 'altars' && color === ['red','blue','green'][Math.floor(path[0]/9)]) bonus = 2;
      if (depth.id === 'mirror' && path.some(i => geometry.points[i].x<50) && path.some(i => geometry.points[i].x>50)) bonus = 2;
      if (distance) bonus = distance.get(millId) ?? 1;
      if (bonus>1) multipliers.push({label:DEPTHS[depth.id].name, factor:bonus});
    }
    settleThresholds(flats, multipliers, stoneExact);
    remember(relics, flats, multipliers);

    const flatSum = flats.reduce((sum, flat) => sum + toBig(flat.exact ?? flat.amount), 0n);
    const factorExact = multipliers.reduce((product, mult) => product * BigInt(mult.factor), 1n);
    const factor = publish(factorExact);
    const rawExact = stoneExact + flatSum;
    let totalExact = rawExact * factorExact;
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
    // The rewritten rules pay half for the lines they add: a bent line, a line with a gap in it.
    if (isCrooked(geometry, millId)) {
      totalExact = halve(totalExact);
      penalties.push('The Crooked Rule ×½');
    }
    if (stones.some((stone) => stone == null)) {
      totalExact = halve(totalExact);
      penalties.push('The Empty Seat ×½');
    }
    if (query.afterimage && !query.replay && oppositeMill(geometry, millId) !== undefined) {
      const paid = halve(totalExact);
      withheld.push({ millId, withheld: totalExact - paid });
      totalExact = paid;
      penalties.push(`${OMEN_DEFS.afterimage.name} ×½`);
    } else if (query.afterimage && !query.replay) withheld.push({ millId, withheld: 0n });
    millExacts.push(totalExact);

    money.push(...activated.money);
    for (const [stoneId, amount] of activated.growth) rubyMap.set(stoneId, (rubyMap.get(stoneId) ?? 0) + amount);
    for (const [stoneId, amount] of activated.innate) innateMap.set(stoneId, (innateMap.get(stoneId) ?? 0) + amount);
    // A shared point scores its stone once, but each line through it can
    // earn Discovery money or pass Infusion to that line's own partners.
    const discoveredLine = activationQuery.firstMillScored && !activationQuery.scoredLines.includes(millId);
    if (reformed || discoveredLine) for (const position of line) {
      const stone = query.board[position];
      if (!stone) continue;
      const marks = activeMarksAt(query, position);
      if (discoveredLine && marks.includes('discovery')) {
        money.push({ source: 'Discovery', amount: 2 * copies(marks, 'discovery'), stoneId: stone.id, position });
        if (plan && !plan.primary.owned.includes(position)) hits.push({ position, id: 'discovery' });
      }
      if (!replay && reformed && !stone.spectral && marks.includes('infusion')) {
        if (!activated.infusion.has(stone.id)) hits.push({ position, id: 'infusion' });
        for (const pos of line) {
          const partner = stoneAt(query, pos);
          if (pos !== position && partner && !dormantAt(query, pos)) {
            addGain(infusionMap, partner.id, 7 * copies(marks, 'infusion'));
          }
        }
      }
    }
    for (const [stoneId, amount] of activated.infusion) infusionMap.set(stoneId, (infusionMap.get(stoneId) ?? 0) + amount);
    for (const id of activated.removed) if (!removed.includes(id)) removed.push(id);
    for (const id of activated.relics) relics.add(id);
    const rawPacked = pack(rawExact);
    const totalPacked = pack(totalExact);
    return {
      millId,
      color,
      parts,
      flats,
      multipliers,
      factor,
      ...(factorExact > BigInt(Number.MAX_SAFE_INTEGER) ? { factorExact: String(factorExact) } : {}),
      hits,
      raw: rawPacked.n,
      total: totalPacked.n,
      exact: totalPacked.exact,
      reformed,
      formation,
      linked,
      ...(formation === 'bridge' && joins ? { joins } : {}),
      ...(formation !== 'bridge' && plan?.support.length ? { joins: plan.support.map(side => side.id) } : {}),
      ...(formation === 'exchange' && leaves ? { leaves } : {}),
      ...(penalties.length ? { penalties } : {}),
      ...(boost ? { boost: { ...boost } } : {}),
      ...(isCrooked(geometry, millId) ? { crooked: true } : {}),
      ...(stones[1] == null ? { seat: line[1] } : {}),
      ...(wed ? { married: true } : {}),
    };
  };
  const mills = plans.map(plan => scoreMill(plan.primary.id, query, plan));
  // The Broken Circle, Living Board and Three Principles all read the last direct
  // score. Replays never overwrite it, even on the action that completes Spectrum.
  const hasPrinciples = owns(query, 'three-principles');
  let lastDirect: string[] | undefined;
  if (mills.length && (hasPrinciples || owns(query, 'the-broken-circle') || owns(query, 'the-living-board'))) {
    const last = [...(query.lastDirect ?? [])];
    for (const mill of mills) last[mill.millId] = mill.exact ?? String(mill.total);
    lastDirect = Array.from({ length: last.length }, (_, id) => last[id] ?? '');
  }

  if (reflected?.mixed && relics.has('the-tripod')) relics.add('the-dichroscope');
  const principles: MillBreakdown[] = [];
  const opposition: MillBreakdown[] = [];
  const diptych: MillBreakdown[] = [];
  const firstStone: MillBreakdown[] = [];
  const canReplay = !rules.retriggers && !rules.once;
  const replayMill = (id: number) => scoreMill(id, {
    ...query, replay: true, action: 'event', movedStoneId: null, placedStoneId: null, convoy: undefined,
    firstMillScored: true, finalAction: false, actionsLeft: undefined, censer: 0, funeralUrn: 0, pyres: undefined,
  });
  // The Altar is an explicit event. Its stones use the ordinary replay path even
  // when an Omen prevents automatic retriggers. It never supplies a direct mill.
  const altar = query.altar != null && formedSet.has(query.altar)
    && !(rules.once && (already.has(query.altar) || query.replayedLines?.includes(query.altar)))
    ? [replayMill(query.altar)] : [];
  if (canReplay && hasPrinciples && lastDirect && achievements.some(award => award.id === 'spectrum')) {
    // Rank each color by its last direct score, including the mill just made.
    // A tie goes to the lower line id, as it does for The Narrow Door.
    const last = lastDirect;
    const bestLines = ORDINARY_COLORS.map(color => {
      const candidates = formed.filter(id => lineColor(query, id, geometry) === color);
      return candidates.reduce((a, b) => {
        const x = toBig(last[a]), y = toBig(last[b]);
        return x === y ? Math.min(a, b) : x > y ? a : b;
      });
    });
    for (const award of achievements) {
      if (award.id !== 'spectrum') continue;
      for (const best of bestLines) {
        for (let i = 0; i < relicCount(query, 'three-principles'); i++) principles.push(replayMill(best));
      }
    }
    relics.add('three-principles');
  }
  if (canReplay && owns(query, 'the-opposition')) {
    // Only a newly completed line can answer a mill that was already standing.
    for (const mill of mills) {
      if (previous.has(mill.millId)) continue;
      const other = oppositeMill(geometry, mill.millId);
      if (other == null || !previous.has(other) || !formed.includes(other)) continue;
      if (differentColors(mill.color, lineColor(query, other, geometry))) {
        for (let i = 0; i < relicCount(query, 'the-opposition'); i++) opposition.push(replayMill(other));
      }
    }
    if (opposition.length) relics.add('the-opposition');
  }
  if (canReplay && owns(query, 'the-silver-diptych')) {
    for (const award of achievements) {
      if (award.id !== 'reflection' || !award.mills) continue;
      // Read the awarded pair, even if the action formed several mills. The one
      // standing before the action is older. Simultaneous lines use board order.
      const [a, b] = award.mills;
      const older = previous.has(b) && !previous.has(a) ? b : a;
      for (let i = 0; i < relicCount(query, 'the-silver-diptych'); i++) diptych.push(replayMill(older));
      relics.add('the-silver-diptych');
    }
  }

  const shuttle: MillBreakdown[] = [];
  if (canReplay && query.lastExchange && owns(query, 'weavers-shuttle')) {
    for (const mill of mills) if (mill.formation === 'exchange') {
      for (let i = 0; i < relicCount(query, 'weavers-shuttle'); i++) shuttle.push(replayMill(mill.millId));
      relics.add('weavers-shuttle');
    }
  }

  // Count real stones on the scoring board, before removals, swaps or new inscriptions.
  // Only direct lines qualify. The two repeats share the usual replay restrictions.
  let plainMills = 0, bareSimple = 0;
  for (const mill of mills) {
    const stones = peersOf(query, geometry.mills[mill.millId]);
    if (!plainTrio(stones)) continue;
    plainMills++;
    if (mill.formation !== 'simple' || stones.some(stone => enhancementsOf(stone).length)) continue;
    bareSimple++;
    if (canReplay && owns(query, 'the-first-stone')) {
      firstStone.push(replayMill(mill.millId), replayMill(mill.millId));
      relics.add('the-first-stone');
    }
  }

  const spool: MillBreakdown[] = [], farewell: MillBreakdown[] = [];
  const thread = canReplay && linked.length && owns(query, 'ariadnes-spool') ? groupOf(linked[0].primary.id) : [];
  if (query.unwind && thread.length) {
    for (let pass = 0; pass < (thread.length >= 4 ? 2 : 1); pass++) {
      for (const id of thread) spool.push(replayMill(id));
    }
    relics.add('ariadnes-spool');
  }
  if (canReplay && !query.offClock && query.expiring?.length && owns(query, 'eurydices-farewell')) {
    for (const pos of query.expiring) {
      const ghost = query.board[pos];
      if (!ghost?.spectral || ghost.reflection || ghost.chalk) continue;
      for (const id of formed) if (geometry.mills[id].includes(pos)) farewell.push(replayMill(id));
    }
    if (farewell.length) relics.add('eurydices-farewell');
  }

  const pay = (relic: RelicId, amount: number) => {
    if (amount <= 0 || !query.relics.includes(relic)) return;
    money.push({ source: RELIC_DEFS[relic].name, amount: amount * relicCount(query, relic), relic });
    relics.add(relic);
  };
  if (mills.length && !query.firstMillScored && query.money === 0) pay('double-or-nothing', 5);
  if (query.action === 'move') pay('courier', mills.length);
  if (boons.length) pay('tollbook', 2);
  if (query.relics.includes('corner-shop')) {
    for (const mill of mills) {
      const points = geometry.mills[mill.millId].map(pos => geometry.points[pos]);
      // A crooked line bent round a corner lies on one ring, but along no side of it.
      if (!mill.reformed && !mill.crooked && points.every(p => p.ring === points[0].ring && p.ring >= 0)) {
        pay('corner-shop', points.filter(p => p.slot % 2 === 0).length);
      }
    }
  }
  pay('honest-work', Math.min(simpleCount, 3) - Math.min(query.simpleThisMeasure ?? 0, 3));
  pay('the-moneychanger', 2 * mills.filter(mill => mill.formation === 'exchange').length);
  const directGreen = mills.filter(mill => mill.color === 'green').length;
  pay('emerald-ledger', directGreen);
  if (directGreen && owns(query, 'the-golden-bough')) {
    // Read the completed board once. Two simultaneous green lines count one another.
    const standingGreen = formed.filter(id => lineColor(query, id, geometry) === 'green').length;
    pay('the-golden-bough', directGreen * (standingGreen - 1));
  }
  const minted = new Set(query.mint ?? []);
  for (const mill of mills) {
    if (!isOrdinaryColor(mill.color) || minted.has(mill.color)) continue;
    if (!owns(query, 'the-mint')) continue;
    minted.add(mill.color);
    pay('the-mint', 2);
  }

  const resonance = resolveResonance(query, mills, formed, previous, geometry, relics, money);
  const roadExact = resonance.reduce((sum, award) => sum + toBig(award.roadExact ?? award.road), 0n);
  const aftershockExact = aftershockValue(query, resonance);
  const aftershock = publish(aftershockExact);
  if (resonance.length > 0) {
    const conventional = resonance.some(award => !award.bell);
    if (conventional && owns(query, 'perpetuity')) relics.add('perpetuity');
    if (conventional && formed.length > 1 && owns(query, 'resonant-wire')) relics.add('resonant-wire');
    if (conventional && owns(query, 'amplifier')) relics.add('amplifier');
    if (owns(query, 'ouroboric-echo') && mills.some(mill => mill.reformed && resonance.some(a => !a.bell && a.sourceId === mill.millId))) relics.add('ouroboric-echo');
    if (aftershock > 0) relics.add('aftershock');
    if (roadExact > 0n) relics.add('the-long-road');
  }

  const bonuses: FlatBonus[] = [];
  let ledger: ActionScore['ledger'];
  if (entries?.size) {
    let page = [...(query.ledger ?? [])];
    const closed: LedgerEntry[][] = [];
    for (const entry of entries.values()) {
      if (page.some(row => row.stoneId === entry.stoneId)) continue;
      page.push(entry);
      if (page.length === 9) {
        const total = pack(9n * page.reduce((sum, row) => sum + toBig(row.exact), 0n));
        bonuses.push({ label: RELIC_DEFS['shopkeepers-ledger'].name, amount: total.n, exact: total.exact, relic: 'shopkeepers-ledger' });
        closed.push(page);
        page = [];
      }
    }
    if (closed.length || page.length !== (query.ledger?.length ?? 0)) {
      ledger = { page, closed };
      relics.add('shopkeepers-ledger');
    }
  }
  let resonantLines: number[] | undefined;
  if (resonance.length && owns(query, 'wells-due')) {
    const lines = new Set(query.resonantLines);
    const before = lines.size;
    for (const award of resonance) {
      if (lines.size >= 3) break;
      lines.add(award.millId);
    }
    if (lines.size > before) {
      resonantLines = [...lines];
      pay('wells-due', lines.size - before);
    }
  }
  // With a board award every line carries its name, so there is no direct formation to read.
  let firstFigure: ActionScore['firstFigure'];
  if (!query.firstFigure && owns(query, 'first-figure')) {
    const id = mills.find(mill => !mill.crooked && isDirectFormation(mill.formation))?.formation ?? achievements[0]?.id;
    if (id) {
      firstFigure = { id, extra: relicCount(query, 'first-figure') };
      relics.add('first-figure');
    }
  }
  if (query.sundial && !query.offClock && query.action !== 'event' && owns(query, 'sundial')) {
    bonuses.push({ label: RELIC_DEFS.sundial.name, exact: query.sundial, amount: pack(toBig(query.sundial)).n, relic: 'sundial' });
    relics.add('sundial');
  }
  const dismantled = brokenCircle(query, formed, previous, geometry, bonuses, relics);
  let returning: StonePart | null = null;
  const host = resonance[0];
  const notes = relicCount(query, 'the-returning-note');
  if (host && notes && !rules.retriggers) {
    // A supporting line keeps the formation it scored in. A line reached
    // only by resonance has no new formation to borrow from the sender.
    const support = plans.find(plan => plan.support.some(side => side.id === host.millId));
    const noteQuery = stoneQuery(query, host.millId);
    for (let i = 0; i < notes; i++) {
      returning = returningNote(noteQuery, host, support?.formation ?? 'simple', geometry, formedSet,
        bonuses, relics, money, rubyMap, innateMap, sparks, removed, shattering);
    }
  }
  const repeats = [...principles, ...opposition, ...diptych, ...firstStone, ...shuttle, ...spool, ...farewell, ...altar];
  if (query.invested?.length && owns(query, 'promissory-note')) {
    const paid = (p: StonePart) => p.malachite && query.invested!.includes(p.stoneId);
    if ([...mills, ...repeats].some(m => m.parts.some(paid)) || (returning && paid(returning))) pay('promissory-note', 5);
  }
  // The receipt belongs to the bought stone, even under a borrowed face.
  // A Double, retriggers and replays can all score that stone in one action.
  if (query.tithes && owns(query, 'tax-rebate')) {
    const paid = new Set<string>();
    const parts = [...mills, ...repeats].flatMap(mill => mill.parts);
    if (returning) parts.push(returning);
    for (const { stoneId, position } of parts) {
      const amount = query.tithes[stoneId] * relicCount(query, 'tax-rebate');
      if (dormantAt(query, position) || !(amount > 0) || paid.has(stoneId)) continue;
      money.push({ source: RELIC_DEFS['tax-rebate'].name, amount, stoneId, position, relic: 'tax-rebate' });
      relics.add('tax-rebate');
      paid.add(stoneId);
    }
  }
  if (mills.length && owns(query, 'chromatic-bridge')) {
    const colors = new Set(formed.map(id => lineColor(query, id, geometry)).filter(isOrdinaryColor));
    if (colors.size >= 2) {
      bonuses.push({ label: RELIC_DEFS['chromatic-bridge'].name, amount: 30 * colors.size * relicCount(query, 'chromatic-bridge'), relic: 'chromatic-bridge' });
      relics.add('chromatic-bridge');
    }
  }
  const pact = spectrumPact(query, achievements, relics);
  const image = query.afterimage && withheld.length ? settleAfterimage(query.afterimage, geometry, withheld) : null;
  if (image && image.collected > 0n) {
    const { n, exact } = pack(image.collected);
    bonuses.push({ label: OMEN_DEFS.afterimage.name, amount: n, exact });
  }


  for (const boon of boons) {
    if (boon.money > 0) money.push({ source: AUSPICE_DEFS[boon.kind].name, amount: boon.money, position: boon.pos });
  }
  const rubyGains: RubyGain[] = [
    ...[...rubyMap.entries()].map(([stoneId, amount]) => ({ stoneId, amount })),
    ...[...innateMap.entries()].map(([stoneId, amount]) => ({ stoneId, amount, label: INTRINSIC_DEFS.ruby.name })),
    ...boons.filter((boon) => boon.growth > 0 && boon.stoneId).map((boon) => ({ stoneId: boon.stoneId as string, amount: boon.growth, label: AUSPICE_DEFS[boon.kind].name })),
  ];
  const infusionGains: RubyGain[] = [...infusionMap.entries()].map(([stoneId, amount]) => ({ stoneId, amount }));
  // An Eclipse takes in the rest of each line it formed. One already taken in takes in nothing.
  const absorbed: string[] = [];
  const eaten: { eclipseId: string; ids: string[] }[] = [];
  for (const entry of absorbing) {
    if (absorbed.includes(entry.eclipseId)) continue;
    const ids = entry.ids.filter((id) => !absorbed.includes(id) && !eaten.some((other) => other.eclipseId === id));
    if (!ids.length) continue;
    absorbed.push(...ids);
    eaten.push({ eclipseId: entry.eclipseId, ids });
  }
  // Resolve every line and replay before charging the cost of Unstable once per stone.
  // An Ember can also burn out, and an Eclipse can still take its share of the stone.
  const fadedGhosts: string[] = [];
  const shattered: string[] = [];
  for (const id of shattering) {
    if (query.board.some(stone => stone?.id === id && stone.spectral)) fadedGhosts.push(id);
    else shattered.push(id);
  }
  const burnt = new Set(removed);
  for (const id of [...absorbed, ...shattered]) if (!removed.includes(id)) removed.push(id);
  const split = splitRemoval(query, removed, burnt, shattering);
  if (split.returned.length && rules.relicsOnce) relics.add('second-life');
  if (shattered.length && owns(query, 'black-testament')) relics.add('black-testament');
  // Only the original activations propagate growth. Shared gains never start another chain.
  const share = (stone: Stone, amount: number, relic: RelicId) => {
    if (stone.spectral || amount <= 0) return;
    rubyGains.push({ stoneId: stone.id, amount: amount * relicCount(query, relic), label: RELIC_DEFS[relic].name });
    relics.add(relic);
  };
  const redMills = mills.filter(mill => mill.color === 'red');
  if (redMills.length && owns(query, 'bloodline')) {
    for (const stone of query.hand ?? []) {
      if (matchesHandColor(stone, 'red')) share(stone, 5 * redMills.length, 'bloodline');
    }
  }
  // Resolve the first line in scoring order, before growth or transfers from the same action.
  const crowned = new Map<string, number>();
  if (redMills.length && !query.colorsScored?.red && owns(query, 'the-red-king')) {
    const stones = geometry.mills[redMills[0].millId].flatMap(pos => stoneAt(query, pos) ?? []);
    const highest = Math.max(...stones.map(stone => stone.baseValue));
    for (const stone of stones) {
      // The Treasury can copy even a unique rule. Equalizing bases is idempotent.
      if (stone.baseValue < highest) {
        rubyGains.push({ stoneId: stone.id, amount: highest - stone.baseValue, label: RELIC_DEFS['the-red-king'].name });
        relics.add('the-red-king');
      }
      crowned.set(stone.id, highest);
    }
  }
  // The Forge can take the King's gift. Each donor still ends the transfer with 1.
  const baseBeforeForge = (stone: Stone) => crowned.get(stone.id) ?? stone.baseValue;
  const forge = forgeTransfers(query, mills, geometry, baseBeforeForge);
  const remainingBase = (stone: Stone) => baseBeforeForge(stone) + (forge.find(g => g.stoneId === stone.id)?.amount ?? 0);
  const burntOut = split.removed.filter((id) => burnt.has(id));
  // Eclipse gains the full remaining base of each eligible partner. Sanctuary keeps its
  // own, and an Ember The Rekindling sends back to the hand was never taken in.
  // One Eclipse can score in several lines at once. Protect its entire absorption,
  // without cancelling an independent burnout or shatter.
  const penumbra = new Set<string>();
  let protectedEclipse: string | undefined;
  for (const entry of eaten) {
    const gone = entry.ids.filter((id) => !split.spared.includes(id) && !split.returned.includes(id));
    if (gone.length && !query.penumbraUsed && owns(query, 'the-penumbra')) {
      protectedEclipse ??= entry.eclipseId;
      if (entry.eclipseId === protectedEclipse) {
        gone.forEach(id => penumbra.add(id));
        relics.add('the-penumbra');
      }
    }
    const gain = gone.reduce((sum, id) => sum + remainingBase(query.board.find(stone => stone?.id === id)!), 0);
    if (gain > 0) rubyGains.push({ stoneId: entry.eclipseId, amount: gain, label: INTRINSIC_DEFS.eclipse.name });
  }
  const taken = absorbed.filter(id => !penumbra.has(id) && !split.spared.includes(id) && !split.returned.includes(id));
  split.removed = split.removed.filter(id => !penumbra.has(id) || burnt.has(id) || shattering.has(id));
  const amberGains = amberGrowth(query, split.removed, split.returned);
  // One deposit per Measure. Shattering alone does not qualify, even with The Black Testament.
  const firstLoss = query.funeralUrn == null && owns(query, 'funeral-urn')
    ? split.removed.find(id => burnt.has(id) || taken.includes(id)) : undefined;
  const urnStone = firstLoss == null ? null : query.board.find(stone => stone?.id === firstLoss && !stone.spectral);
  for (const stone of sealGains) share(stone, 10, 'regents-seal');
  const riverbed = owns(query, 'the-riverbed') ? new Set(query.riverbed) : null;
  if (riverbed) {
    const polish = ({ stoneId, position }: StonePart) => {
      const stone = stoneAt(query, position);
      if (!stone || stone.id !== stoneId || intrinsicOf(stone) !== 'stone' || riverbed.has(stoneId) || dormantAt(query, position)) return;
      riverbed.add(stoneId);
      share(stone, 5, 'the-riverbed');
    };
    for (const mill of [...mills, ...repeats]) mill.parts.forEach(polish);
    if (returning) polish(returning);
  }
  const harvested = owns(query, 'crimson-harvest') ? new Set(query.harvested) : null;
  for (const mill of mills) {
    const line = geometry.mills[mill.millId];
    if (owns(query, 'master-mason')) {
      const middle = stoneAt(query, line[1]);
      if (middle) share(middle, 5, 'master-mason');
    }
    if (!harvested || mill.color !== 'red' || harvested.has(mill.millId)) continue;
    harvested.add(mill.millId);
    for (const pos of line) {
      const stone = stoneAt(query, pos);
      if (stone) share(stone, 3, 'crimson-harvest');
    }
  }
  if (owns(query, 'the-grafting-knife')) {
    for (const mill of mills) if (mill.formation === 'linked') {
      for (const pos of geometry.mills[mill.millId]) {
        const stone = stoneAt(query, pos);
        if (stone) share(stone, 5, 'the-grafting-knife');
      }
    }
  }
  if (owns(query, 'the-rebis')) {
    // One gain for each shared stone, however many lines of a Triple Mill cross there.
    const lines = mills.filter(mill => mill.formation === 'double').map(mill => geometry.mills[mill.millId]);
    for (const pos of new Set(lines.flat())) {
      const stone = stoneAt(query, pos);
      if (stone && lines.filter(line => line.includes(pos)).length > 1) share(stone, 15, 'the-rebis');
    }
  }
  if (owns(query, 'the-athanor')) {
    for (const award of achievements) {
      if (award.id !== 'perfect-ring' || award.ring == null) continue;
      for (const pos of new Set(geometry.rings[award.ring].flatMap(id => geometry.mills[id]))) {
        const stone = stoneAt(query, pos);
        if (stone) share(stone, 20, 'the-athanor');
      }
    }
  }
  if (owns(query, 'royal-blood')) {
    const rubies = collection.filter(stone => intrinsicOf(stone) === 'ruby').sort((a, b) => a.id.localeCompare(b.id));
    for (const [id, value] of innateMap) {
      const sibling = rubies.find(stone => stone.id !== id);
      const source = rubies.find(stone => stone.id === id);
      if (!sibling || !source) continue;
      // Only share what the ability actually added, after transfers and other growth.
      const room = INVENTORY_LIMIT - remainingBase(source) - (rubyMap.get(id) ?? 0);
      share(sibling, Math.floor(Math.min(value, room) / 2), 'royal-blood');
    }
  }
  if (owns(query, 'furnace')) {
    for (const id of burntOut) {
      const position = query.board.findIndex(stone => stone?.id === id);
      const ember = query.board[position];
      if (!ember || intrinsicOf(ember) !== 'ember') continue;
      // A supporting Ember is credited to the closing line on the receipt,
      // but its partners are on the line that supplied the stone.
      const millId = owner.get(position)?.id
        ?? repeats.find(m => geometry.mills[m.millId].includes(position))?.millId
        ?? (returning?.stoneId === id ? resonance[0].millId : null);
      if (millId == null) continue;
      const peers = geometry.mills[millId].flatMap(pos => query.board[pos] ?? []).filter(stone => stone.id !== id);
      peers.forEach((stone, i) => share(stone, Math.floor((remainingBase(ember) + (i === 0 ? 1 : 0)) / 2), 'furnace'));
    }
  }
  const nailing = copperNail(query, mills, geometry, rubyGains, relics);
  const receiptMills = altar.length ? altar : mills;
  const highlight = highlightLines(query, opposition.length ? [...receiptMills, ...opposition] : receiptMills, achievements, resonance, geometry);
  const instrument = instrumentPulse(query, eligible, formed, geometry, astrolabe.discovery);

  let exact = millExacts.reduce((sum, total) => sum + total, 0n);
  exact += achievements.reduce((sum, award) => sum + toBig(award.exact ?? award.points), 0n);
  exact += resonance.reduce((sum, award) => sum + toBig(award.exact ?? award.points), 0n);
  exact += roadExact;
  exact += aftershockExact;
  exact += toBig(instrument.exact ?? instrument.bonus);
  exact += bonuses.reduce((sum, bonus) => sum + toBig(bonus.exact ?? bonus.amount), 0n);
  if (query.treasures?.includes('serpent') && !query.power?.echo) {
    const restoration = mills.find(m => m.formation === 'restoration');
    if (restoration) {
      const extra = 3n * toBig(query.power?.first?.[restoration.millId]);
      bonuses.push({ label:DEPTHS.serpent.relic,amount:publish(extra),exact:String(extra) });
      exact += extra;
    }
  }
  const amplify = (label:string, factor:number) => {
    const extra = exact * BigInt(factor*2-2) / 2n;
    if (extra > 0n) {
      bonuses.push({ label,amount:publish(extra),exact:String(extra) });
      exact += extra;
    }
  };
  if (depth) amplify(DEPTHS[depth.id].name, depthFactor(depth));
  if (query.treasures?.includes('flood') && (query.actionsHeld ?? 4) <= 3) amplify(DEPTHS.flood.relic,3);
  if (query.treasures?.includes('furnace') && query.power?.fire) amplify(DEPTHS.furnace.relic,2);
  if (owns(query, 'unfinished-sum') && mills.some(m => m.formation === 'restoration')) relics.add('unfinished-sum');
  if (exact > 0n && query.emberReady && owns(query, 'cold-ember')) {
    bonuses.push({ label: RELIC_DEFS['cold-ember'].name, amount: publish(exact), exact: String(exact), relic: 'cold-ember' });
    relics.add('cold-ember');
    exact *= 2n;
  }
  const packed = pack(exact);
  if (rules.relicsOnce && boons.some((boon) => boon.again)) relics.add('the-second-sun');
  // Track only direct participants, once per stone and formation type.
  const polymath = owns(query, 'the-polymath') ? new Set(query.polymath) : null;
  if (polymath) for (const mill of mills) for (const pos of geometry.mills[mill.millId]) {
    const stone = query.board[pos];
    if (!stone || stone.spectral || dormantAt(query, pos)) continue;
    const key = stone.id + ':' + mill.formation;
    if (polymath.has(key)) continue;
    if ([...polymath].some(entry => entry.startsWith(stone.id + ':'))) {
      rubyGains.push({ stoneId: stone.id, amount: 5 * relicCount(query, 'the-polymath'), label: RELIC_DEFS['the-polymath'].name });
      relics.add('the-polymath');
    }
    polymath.add(key);
  }
  const aftermath = buildAftermath(query, geometry, mills, achievements, echoSpent, sparks, amberGains, jasperGains, money, minted, pact, split);
  // What the relics and engravings remember after this action. Each is written only while its relic answers.
  if (nailing) {
    aftermath.nail = nailing.nail;
    aftermath.nailed = nailing.nailed;
  }
  if (owns(query, 'the-worn-sandal') && sandalSpent.size) {
    const sandal = { ...(query.sandal ?? {}) };
    for (const id of sandalSpent) delete sandal[id];
    aftermath.sandal = sandal;
  }
  if (ashen && !query.ashen) aftermath.ashen = true;
  if (restore.size) aftermath.restoredCharges = Object.fromEntries(restore);
  if (fullMoons.size) aftermath.tides = 1;
  if (crownLines) aftermath.crowns = crownLines;
  if (moonSpent.size) aftermath.moonSpent = [...moonSpent];
  if (testament) aftermath.testament = testament.run;
  if (plainMills) aftermath.plainMills = plainMills;
  if (bareSimple) aftermath.bareSimple = bareSimple;
  if (riverbed?.size) aftermath.riverbed = [...riverbed];
  if (harvested?.size) aftermath.harvested = [...harvested];
  if (owns(query, 'the-undertow')) {
    const lines = mills.filter(mill => mill.color === 'blue' && !query.undertow?.includes(mill.millId));
    if (lines.length) {
      aftermath.undertow = lines.map(mill => mill.millId);
      relics.add('the-undertow');
    }
  }
  if (image) aftermath.afterimage = image.next;
  if (lastDirect) aftermath.lastDirect = lastDirect;
  if (mills.length && owns(query, 'the-philosophers-stone')) {
    const colors = { ...query.lastLineColor };
    for (const mill of mills) colors[mill.millId] = mill.color;
    aftermath.lastLineColor = colors;
  }
  if (owns(query, 'the-broken-circle') && dismantled.length) {
    aftermath.dismantled = [...(query.dismantled ?? []), ...dismantled];
  }
  if (owns(query, 'the-palimpsest') && mills.some((mill) => isOrdinaryColor(mill.color))) {
    const record = (query.lineColors ?? []).map((colors) => [...(colors ?? [])]);
    for (const mill of mills) {
      if (!isOrdinaryColor(mill.color)) continue;
      while (record.length <= mill.millId) record.push([]);
      if (!record[mill.millId].includes(mill.color)) record[mill.millId].push(mill.color);
    }
    aftermath.lineColors = record;
  }

  const score: ActionScore = {
    ...(ledger ? { ledger } : {}),
    ...(firstFigure ? { firstFigure } : {}),
    ...(resonantLines ? { resonantLines } : {}),
    ...(orchardPaid.size > (query.orchardPaid?.length ?? 0) ? { orchardPaid: [...orchardPaid] } : {}),
    ...(polymath ? { polymath: [...polymath] } : {}),
    ...(notched && notched.size > (query.notched?.length ?? 0) ? { notched: [...notched] } : {}),
    mills: receiptMills,
    ...(altar.length ? { altarReplay: true } : {}),
    ...(principles.length ? { principles } : {}),
    ...(opposition.length ? { opposition } : {}),
    ...(diptych.length ? { diptych } : {}),
    ...(shuttle.length ? { shuttle } : {}),
    ...(junctions.length ? { junctions } : {}),
    ...([...groups.values()].some(slices => slices.reduce((n, s) => n + s.owned.length, 0) >= 5
      && slices.some(s => s.owned.some(pos => intrinsicOf(query.board[pos]!) === 'eternal')))
      ? { largeEternal: true } : {}),
    ...(connectedFour ? { connectedFour } : {}),
    ...(thread.length && !query.unwind ? { spoolSize: thread.length } : {}),
    ...(spool.length ? { spool } : {}),
    ...(farewell.length ? { farewell } : {}),
    ...(firstStone.length ? { firstStone } : {}),
    points: packed.n,
    exact: packed.exact,
    money,
    rubyGains,
    infusionGains,
    ...(orchardMap.size ? { orchardGains: [...orchardMap].map(([stoneId, amount]) => ({ stoneId, amount })) } : {}),
    ...(forge.length ? { forge } : {}),
    relics: [...relics],
    double: mills.some(mill => mill.formation === 'double'),
    achievements,
    highlight,
    suppressed,
    resonance,
    aftershock,
    ...(aftershockExact > 0n ? { aftershockExact: aftershockExact.toString() } : {}),
    instrument,
    removed: split.removed,
    spared: split.spared,
    returned: split.returned,
    bonuses,
    returning,
    aftermath,
    boons,
    ...(testament?.fires ? { testament: true } : {}),
    ...(held.length ? { held } : {}),
    ...(taken.length ? { absorbed: taken } : {}),
    ...(urnStone ? { urnBanked: Math.max(120, 2 * remainingBase(urnStone)) } : {}),
    ...(shattered.length ? { shattered } : {}),
    ...(fadedGhosts.length ? { fadedGhosts } : {}),
    ...(burntOut.length ? { burnt: burntOut } : {}),
  };
  // Use the same connected groups as Bridge. Two ends of a chain are still one group.
  if (owns(query, 'the-abutments') && formed.length >= 2 && mills.some(m => !previous.has(m.millId))) {
    aftermath.separateMills = new Set(clustersOf(formed, touch).values()).size > 1;
  }
  if (owns(query, 'equilibrium')) {
    if (query.equilibriumActive) applyEquilibrium(score);
    else if (disjointTriple(formed, geometry, touch)) aftermath.equilibriumActive = true;
  }
  limitIncome(query.money ?? 0, score.money);
  limitGrowth(score, collection);
  return score;
}

/**
 * The Three Accounts. A scoring action of one ordinary color extends the run, dropping the part
 * of it before that color's last appearance; three different colors in a row complete it, and the run
 * starts again. An action that scores two colors at once, or a Trinity, starts it again with nothing.
 * An action that scores nothing leaves it as it was.
 */
function testamentRun(query: ScoreQuery, eligible: readonly number[], geometry: BoardGeometry): { run: OrdinaryColor[]; fires: boolean } | null {
  if (!owns(query, 'the-chromatic-testament') || eligible.length === 0) return null;
  const colors = new Set(eligible.map((id) => lineColor(query, id, geometry)));
  const [color] = [...colors];
  if (colors.size !== 1 || !isOrdinaryColor(color)) return { run: [], fires: false };
  const run = [...(query.testament ?? [])];
  const next = [...run.slice(run.indexOf(color) + 1), color];
  return next.length >= 3 ? { run: [], fires: true } : { run: next, fires: false };
}

/** Borrow the largest stack of each cut, without adding matching stacks from several donors. */
function sharedStacks(stones: readonly Stone[]): StoneType[] {
  const shared: StoneType[] = [];
  for (const stone of stones) {
    const cuts = enhancementsOf(stone);
    for (const id of new Set(cuts)) {
      const missing = copies(cuts, id) - copies(shared, id);
      for (let i = 0; i < missing; i++) shared.push(id);
    }
  }
  return shared;
}

/** Inscriptions whose scoring effects The Chymical Wedding lets the three stones share. */
const WEDDED: readonly StoneType[] = ['mercury', 'sapphire', 'opal', 'crown', 'onyx', 'obsidian', 'lapis', 'golden', 'unstable'];

/**
 * The Chymical Wedding: a line of three stones of three different innate types shares the scoring
 * effects of every inscription on it. Nothing is copied onto a stone, and whether the line forms is
 * read before any of this. The Black Sun silences the natures and The Unread Marks the inscriptions.
 */
function marriageOf(query: ScoreQuery, line: readonly number[]): StoneType[] | null {
  if (!owns(query, 'the-alchemical-marriage')) return null;
  const rules = sup(query);
  if (rules.innate || rules.inscriptions) return null;
  // A ghost or a reflection has no nature to bring to the wedding.
  const stones = line.map((pos) => stoneAt(query, pos));
  if (stones.some((stone) => !stone)) return null;
  if (new Set(stones.map((stone) => intrinsicOf(stone as Stone))).size !== 3) return null;
  const shared = sharedStacks(peersOf(query, line)).filter((id) => WEDDED.includes(id));
  return shared.length ? shared : null;
}

/** A line runs through a point or along a connection an Affliction marks: The Ashen Coin. */
function afflicted(query: ScoreQuery, line: readonly number[]): boolean {
  const marked = query.challenge?.marked;
  if (!marked) return false;
  if (line.some((pos) => marked.points.includes(pos))) return true;
  const steps: [number, number][] = [[line[0], line[1]], [line[1], line[2]]];
  return steps.some(([a, b]) => marked.edges.some(([x, y]) => (x === a && y === b) || (x === b && y === a)));
}

/** The Scraped Leaf: ×2 for a line that remembers two ordinary colors, ×4 for three, this one included. */
export function palimpsestFactor(query: Pick<ScoreQuery, 'relics' | 'lineColors'>, millId: number, color: MillColor | null): number {
  if (!owns(query, 'the-palimpsest')) return 1;
  const known = new Set(query.lineColors?.[millId] ?? []);
  if (color && isOrdinaryColor(color)) known.add(color);
  return known.size >= 3 ? 4 : known.size === 2 ? 2 : 1;
}

/**
 * The Broken Circle: a slide that breaks a standing mill pays half of that mill's last direct score,
 * the first time each mill is broken this Measure. Its stones are not activated. Returns the lines paid.
 */
function brokenCircle(
  query: ScoreQuery,
  formed: readonly number[],
  previous: ReadonlySet<number>,
  geometry: BoardGeometry,
  bonuses: FlatBonus[],
  relics: Set<RelicId>,
): number[] {
  if (!owns(query, 'the-broken-circle') || query.action !== 'move') return [];
  const origins = query.convoy ? query.convoy.map((step) => step.from) : query.movedFrom != null ? [query.movedFrom] : [];
  // A swap moves the stone it changes places with, so the lines through its point can break too.
  if (swapPartner(query) && query.movedStoneId) {
    const at = query.board.findIndex((stone) => stone?.id === query.movedStoneId);
    if (at >= 0) origins.push(at);
  }
  const standing = new Set(formed);
  const paid = new Set(query.dismantled ?? []);
  const lines: number[] = [];
  for (const id of [...previous].sort((a, b) => a - b)) {
    if (standing.has(id) || paid.has(id)) continue;
    if (!geometry.mills[id]?.some((pos) => origins.includes(pos))) continue;
    const last = toBig(query.lastDirect?.[id] || '0');
    if (last <= 0n) continue;
    const half = pack(last / 2n * BigInt(relicCount(query, 'the-broken-circle')));
    bonuses.push({ label: RELIC_DEFS['the-broken-circle'].name, amount: half.n, exact: half.exact, relic: 'the-broken-circle' });
    relics.add('the-broken-circle');
    lines.push(id);
  }
  return lines;
}

/**
 * The Copper Nail: a stone that scores in its second different line this Measure gains NAIL_GAIN base value,
 * once a Measure. Returns the memory to keep, or null when the relic is not answering.
 */
function copperNail(
  query: ScoreQuery,
  mills: readonly MillBreakdown[],
  geometry: BoardGeometry,
  gains: RubyGain[],
  relics: Set<RelicId>,
): { nail: Record<string, number[]>; nailed: string[] } | null {
  if (!owns(query, 'the-copper-nail') || mills.length === 0) return null;
  const nail: Record<string, number[]> = {};
  for (const [id, lines] of Object.entries(query.nail ?? {})) nail[id] = [...lines];
  const nailed = new Set(query.nailed ?? []);
  for (const mill of mills) {
    for (const pos of geometry.mills[mill.millId]) {
      const stone = query.board[pos];
      if (!stone || stone.spectral || dormantAt(query, pos)) continue;
      const lines = nail[stone.id] ?? [];
      if (!lines.includes(mill.millId)) lines.push(mill.millId);
      nail[stone.id] = lines;
      if (lines.length >= 2 && !nailed.has(stone.id)) {
        nailed.add(stone.id);
        gains.push({ stoneId: stone.id, amount: NAIL_GAIN * relicCount(query, 'the-copper-nail'), label: 'The Copper Nail' });
        relics.add('the-copper-nail');
      }
    }
  }
  return { nail, nailed: [...nailed] };
}

/** A swap moves two stones. The ghost left by a Phantom is stationary. */
function swapPartner(query: ScoreQuery): Stone | null {
  if (query.action !== 'move' || query.movedFrom == null) return null;
  const other = query.board[query.movedFrom];
  return other && !other.spectral ? other : null;
}

function moved(query: ScoreQuery, stone: Stone): boolean {
  if (query.action !== 'move') return false;
  if (query.convoy) return query.convoy.some((step) => step.id === stone.id);
  return stone.id === query.movedStoneId || stone.id === swapPartner(query)?.id;
}

/**
 * The Auspices this action wakes: each answers the first action that completes a line through it,
 * with the Confluence waiting for two lines at once and the Current for a stone slid onto it.
 */
function auspiceBoons(query: ScoreQuery, eligible: readonly number[], geometry: BoardGeometry): AuspiceBoon[] {
  const boons: AuspiceBoon[] = [];
  if (eligible.length === 0) return boons;
  const secondSun = owns(query, 'the-second-sun');
  for (const auspice of query.auspices ?? []) {
    // The Second Sun wakes a spent Auspice once more, for a line that has not woken it.
    const again = !!auspice.spent;
    if (again && (auspice.again || !secondSun)) continue;
    const mills = eligible.filter((id) => geometry.mills[id].includes(auspice.pos) && !(again && auspice.woken?.includes(id)));
    if (mills.length === 0) continue;
    const stone = query.board[auspice.pos];
    const boon: AuspiceBoon = { pos: auspice.pos, kind: auspice.kind, mills, actions: 0, money: 0, factor: 1, growth: 0, ...(again ? { again: true } : {}) };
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
        // A ghost or a reflection is no stone to grow: the Seed waits for a real one.
        if (!stone || stone.spectral) continue;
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
function rankedLines(query: ScoreQuery, candidates: readonly number[]): number[] {
  return candidates.map(id => {
    const mill = evaluateTransition({ ...query, only: id }).mills[0];
    return { id, value: toBig(mill?.exact ?? mill?.total) };
  }).sort((a, b) => a.value === b.value ? a.id - b.id : a.value > b.value ? -1 : 1).map(row => row.id);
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

// Vigil silences a stone's scoring, never its color. Read wildness with
// the same Dormancy mask as completeMillIds, including a Prismatic cut.
function lineWilds(query: ScoreQuery, line: readonly number[]): boolean[] {
  const wildIds = wildIdsOf(query);
  return line.map((pos) => wildAtPoint(query.board[pos], marksAt(query, pos), wildIds, !sup(query).inscriptions, !!query.challenge?.dormant?.includes(pos)));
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
      discovery = Math.max(0, discovery - 20);
      bonus.set(millId, 0);
    } else {
      bonus.set(millId, discovery);
      discovery += 20;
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
      const bases = formed.reduce((sum, id) => sum + lineBase(query, geometry.mills[id]), 0n);
      const bonus = pack(bases * BigInt(formed.length));
      pulse.bonus = bonus.n;
      pulse.exact = bonus.exact;
      pulse.mills = [...formed];
    }
  }
  if (query.instrument.id === 'prism' && fresh.length > 0) {
    pulse.note = 'A random stone in hand may turn wild.';
  }
  return pulse;
}

/** The mastery level scoring reads. The False Geometry treats every formation as level I. */
function masteryLevel(query: ScoreQuery, id: FormationId): number {
  if (sup(query).formations) return 1;
  return query.mastery?.[id] ?? 1;
}

/** The level the practitioner has studied, whatever the Omens say. */
function ownedLevel(query: ScoreQuery, id: FormationId): number {
  return query.mastery?.[id] ?? 1;
}

/** A formation's bonus. The Great Forgetting removes it at every level. */
function bonusOf(query: ScoreQuery, id: FormationId, rosetta = false): bigint {
  if (sup(query).formations === 'forgotten') return 0n;
  return exactFormationBonus(id, masteryLevel(query, id), rosetta ? relicCount(query, 'the-rosetta-stone') : 0);
}

/**
 * A formation's breakthrough multiplier as scoring reads it: ×1 unstudied. The False Geometry and The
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

function formationName(id: FormationId, count = 2): string {
  if (id === 'double') return simultaneousName(count);
  return FORMATION_DEFS[id].name;
}

/**
 * A mill's formation as its action names it, and as its bonus is labelled: a Double or Triple Mill is
 * named for the straight mills formed together, and a crooked one beside them is not one of them.
 */
export function actionFormationName(mills: readonly Pick<MillBreakdown, 'formation' | 'crooked'>[], id: FormationId): string {
  return formationName(id, mills.filter((mill) => !mill.crooked).length);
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
  /** Whether two lines share a stone. */
  touch: (a: number, b: number) => boolean;
}

function shapeOf(query: ScoreQuery, formed: readonly number[], previous: ReadonlySet<number>, geometry: BoardGeometry): ActionShape {
  const standing = new Set(formed);
  const departures = new Map<number, number[]>();
  const touch = (a: number, b: number) => touches(query, a, b);
  if (query.action === 'move' && query.convoy) {
    // The Procession: each stone left the lines through the point it slid from.
    const broken = [...previous].filter(id => !standing.has(id));
    for (const step of query.convoy) departures.set(step.to, broken.filter(id => geometry.mills[id].includes(step.from)));
  } else if (query.action === 'move' && query.movedStoneId) {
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
  return { formed, previous, geometry, departures, cluster: clustersOf([...previous], touch), touch };
}

/**
 * Lines grouped by touch: two lines that share a point are in one cluster, and so is any line that
 * touches either. Each line maps to the lowest line id in its cluster. Insulation is not read here;
 * it stops resonance, not the shape of the board.
 */
function clustersOf(lines: readonly number[], touch: (a: number, b: number) => boolean): Map<number, number> {
  const sorted = [...lines].sort((a, b) => a - b);
  const root = new Map<number, number>(sorted.map((id) => [id, id]));
  const find = (id: number): number => {
    let at = id;
    while (root.get(at) !== at) at = root.get(at) as number;
    return at;
  };
  for (let i = 0; i < sorted.length; i++) {
    for (let j = i + 1; j < sorted.length; j++) {
      if (!touch(sorted[i], sorted[j])) continue;
      const a = find(sorted[i]);
      const b = find(sorted[j]);
      if (a !== b) root.set(Math.max(a, b), Math.min(a, b));
    }
  }
  return new Map(sorted.map((id) => [id, find(id)]));
}

/**
 * Determine the direct formation before applying a higher-priority board award.
 * A line is linked whenever it shares a stone with a mill that stood before and after the action.
 */
function classifyMill(
  millId: number,
  simultaneous: boolean,
  reformed: boolean,
  shape: ActionShape,
): { formation: DirectFormation; linked: boolean; joins?: number[]; leaves?: number[] } {
  const { formed, previous } = shape;
  const supports = formed.filter(
    (other) => other !== millId && previous.has(other) && shape.touch(millId, other),
  );
  const linked = supports.length > 0;
  if (simultaneous) return { formation: 'double', linked };
  if (reformed) return { formation: 'restoration', linked };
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
      if (shape.touch(a, b)) continue;
      if (shape.cluster.get(a) !== shape.cluster.get(b)) return [a, b];
    }
  }
  return null;
}

/**
 * Equilibrium: three standing lines that share no stone, nine points in all. Every set of three is
 * tried, so a valid three is found among any number of other lines; the lowest line ids are returned.
 */
export function disjointTriple(
  formed: readonly number[],
  geometry: BoardGeometry,
  touch: (a: number, b: number) => boolean = (a, b) => millsSharePosition(a, b, geometry),
): [number, number, number] | null {
  const lines = [...formed].sort((a, b) => a - b);
  for (let i = 0; i < lines.length; i++) {
    for (let j = i + 1; j < lines.length; j++) {
      if (touch(lines[i], lines[j])) continue;
      for (let k = j + 1; k < lines.length; k++) {
        if (touch(lines[i], lines[k]) || touch(lines[j], lines[k])) continue;
        return [lines[i], lines[j], lines[k]];
      }
    }
  }
  return null;
}

/**
 * A line that joins the standing structure, as The Monochord, the Harmonic Seal and the old Linked
 * Mill read it: a Linked Mill, a Bridge, or an Exchange whose new line touches a mill still standing.
 */
export function linksStanding(mill: Pick<MillBreakdown, 'formation' | 'linked'>): boolean {
  return mill.formation === 'linked' || mill.formation === 'bridge' || (mill.formation === 'exchange' && mill.linked === true);
}

// A Trinity has no single color to compare. Wilds take the color of their line.
function differentColors(a: MillColor, b: MillColor | null | undefined): boolean {
  return isOrdinaryColor(a) && isOrdinaryColor(b) && a !== b;
}

interface ReflectionPair {
  mills: [number, number];
  mixed: boolean;
}

// A half turn gives each line a unique partner, so the smaller id identifies
// the pair from either direction. A legacy flag without ids lasts until reset.
export function reflectionPaid(
  history: Pick<ScoreQuery, 'reflectionPairs' | 'reflectionAwarded'>, a: number, b: number,
): boolean {
  return history.reflectionPairs?.includes(Math.min(a, b)) ?? !!history.reflectionAwarded;
}

function reflectionPairs(
  query: ScoreQuery,
  formed: readonly number[],
  geometry: BoardGeometry,
  accepts?: (a: number, b: number) => boolean,
): ReflectionPair[] {
  const pairs: ReflectionPair[] = [];
  if (formed.length < 2) return pairs;
  const colors = new Map(formed.map(id => [id, lineColor(query, id, geometry)]));
  for (const a of formed) {
    const b = oppositeMill(geometry, a);
    if (b == null || a >= b || !formed.includes(b)) continue;
    if (accepts && !accepts(a, b)) continue;
    // Each mill must already stand in an ordinary color. The Dichroscope
    // changes only the comparison between them, never the stones or their colors.
    const first = colors.get(a);
    const second = colors.get(b);
    if (!isOrdinaryColor(first) || !isOrdinaryColor(second)) continue;
    if (reflectionBlocked(geometry, query.board, colors, a, b)) continue;
    if (first === second || owns(query, 'the-dichroscope')) {
      pairs.push({ mills: [a, b], mixed: first !== second });
    }
  }
  return pairs;
}

function boardAchievements(
  query: ScoreQuery,
  formed: readonly number[],
  geometry: BoardGeometry,
  rosetta: boolean,
  relics: Set<RelicId>,
  completedNow: readonly number[],
) {
  const awards: BoardAchievement[] = [];
  // An action scores one formation: the first of Perfect Ring, Spectrum and Reflection it completes.
  // Every line it closed takes that name, so none adds a bonus of its own. A pattern passed over is
  // not marked as paid, and can still score when it is completed again.
  if (!completedNow.length) return awards;
  const rules = sup(query);
  // A board formation's breakthrough multiplies its own award, after every other change to it.
  const award = (id: BoardAchievementId, base: bigint, extra: Partial<BoardAchievement>) => {
    const factor = breakthroughOf(query, id);
    const total = base * BigInt(factor);
    awards.push({
      id, ...extra, points: publish(total),
      ...(total > BigInt(Number.MAX_SAFE_INTEGER) ? { exact: String(total) } : {}),
      ...(factor > 1 && base !== 0n ? { breakthrough: factor, base: publish(base),
        ...(base > BigInt(Number.MAX_SAFE_INTEGER) ? { baseExact: String(base) } : {}) } : {}),
    });
    return awards;
  };
  const bonus = (id: BoardAchievementId) => {
    const points = bonusOf(query, id, rosetta);
    if (rosetta && points !== bonusOf(query, id)) relics.add('the-rosetta-stone');
    return points;
  };
  // A ring needs a stone at every point and a side completed on this action.
  const seated = new Set(query.seats ?? []);
  const closedRings = formedRings(formed.filter(id => !seated.has(id)), geometry)
    .filter(ring => geometry.rings[ring].some(id => completedNow.includes(id)));

  // Patterns of one kind finished together are worth the same: board order picks the one that scores.
  const ring = rules.ring ? undefined : closedRings.find(id => !query.ringsAwarded?.[id]);
  if (ring != null) {
    const base = bonus('perfect-ring');
    const crowned = owns(query, 'crown-of-rings');
    const place = (query.rings?.length ?? 0) + 2;
    const points = crowned ? base * BigInt(place) ** BigInt(relicCount(query, 'crown-of-rings')) : base;
    // A ring worth nothing (The Great Forgetting) is worth nothing crowned: the relic did not act.
    if (crowned && points !== base) relics.add('crown-of-rings');
    return award('perfect-ring', points, { ring });
  }
  if (rules.spectrum) return awards;

  const mills = spectrumSet(query, formed, geometry, completedNow);
  if (mills) return award('spectrum', bonus('spectrum'), { mills });

  // Even closing an already paid ring, or one The Unclosed Ring keeps from scoring, takes priority over Reflection on its sides.
  const reflected = reflectionPairs(query, formed, geometry, (a, b) =>
    (completedNow.includes(a) || completedNow.includes(b)) && !reflectionPaid(query, a, b) &&
    !closedRings.some(id => geometry.rings[id].includes(a) && geometry.rings[id].includes(b)))[0];
  if (!reflected) return awards;
  if (reflected.mixed) relics.add('the-dichroscope');
  return award('reflection', bonus('reflection'), { mills: reflected.mills, ...(reflected.mixed && { mixed: true }) });
}

/**
 * Match one unused line of each color for a Spectrum. Standing lines take precedence, then board
 * order. Only a set the action completed can score, so one that already stood unpaid does not.
 */
function spectrumSet(
  query: ScoreQuery, formed: readonly number[], geometry: BoardGeometry, completedNow: readonly number[],
): number[] | null {
  if (formed.length < 3 || (query.spectrumAwarded && !query.spectrumMills)) return null;
  const lines: Record<OrdinaryColor, number[]> = { red: [], blue: [], green: [] };
  function add(id: number) {
    if (query.spectrumMills?.includes(id)) return;
    const color = lineColor(query, id, geometry);
    if (isOrdinaryColor(color)) lines[color].push(id);
  }
  const count = () => Math.min(lines.red.length, lines.blue.length, lines.green.length);
  for (const id of formed) if (!completedNow.includes(id)) add(id);
  const before = count();
  for (const id of completedNow) add(id);
  return count() > before ? ORDINARY_COLORS.map(color => lines[color][before]) : null;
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
  if (stones.some((stone) => stone == null)) return seatColor(query, line);
  return winningColor(stones, lineWilds(query, line), owns(query, 'trinity'), false);
}

function highlightLines(
  query: ScoreQuery,
  mills: readonly MillBreakdown[],
  achievements: readonly BoardAchievement[],
  resonance: readonly ResonanceAward[],
  geometry: BoardGeometry,
): LineHighlight[] {
  const lines = new Map<number, LineHighlight>();
  for (const { millId, color } of mills) lines.set(millId, { millId, color });
  const rings = new Set(
    achievements.filter((award) => award.id === 'perfect-ring' && award.ring != null).map((award) => award.ring as number),
  );
  const extra = mills.flatMap(mill => mill.joins ?? []);
  for (const award of achievements) if (award.mills) extra.push(...award.mills);
  for (const ring of rings) extra.push(...geometry.rings[ring]);
  function include(millId: number, resonanceOnly = false) {
    if (lines.has(millId)) return;
    const color = lineColor(query, millId, geometry);
    if (color) lines.set(millId, resonanceOnly ? { millId, color, resonanceOnly } : { millId, color });
  }
  for (const id of extra) include(id);
  for (const award of resonance) include(award.millId, true);
  return [...lines.values()];
}

function marksAt(query: ScoreQuery, position: number): readonly EngravingId[] {
  // Hematite wakes its stone only. The engraving underneath still sleeps.
  return query.challenge?.closed?.includes(position) || query.challenge?.dormant?.includes(position) ? [] : query.engravings?.[position] ?? [];
}

/** The engravings that act at a point. Dormancy silences them; they stay cut into the point. */
function activeMarksAt(query: ScoreQuery, position: number): readonly EngravingId[] {
  return dormantAt(query, position) ? [] : marksAt(query, position);
}

interface Spark {
  stoneId: string;
  position: number;
}

interface MillActivation {
  accord: bigint;
  parts: StonePart[];
  money: MoneyGain[];
  growth: Map<string, number>;
  innate: Map<string, number>;
  infusion: Map<string, number>;
  removed: string[];
  relics: RelicId[];
  /** One factor per qualifying stone on this line, including Mirrors copying Crown. */
  crowns: Map<string, Multiplier>;
  /** Moonstones whose nature acted in this line: each scores it by its charges. */
  moons: string[];
  /** Eclipses (or Mirrors using one) placed or slid to form this line: each absorbs the rest of it. */
  eclipses: string[];
  /** IDs of stones that spent Unstable in this line. */
  unstable: string[];
  /** The Worn Sandal: the points its stones carried here, added to the line as a flat. */
  sandal: number;
}

/** Scores an Ember adds after its own. */
const EMBER_AGAIN = 2;

interface Activation {
  index: number;
  retrigger: boolean;
  source: 'direct' | 'eternal' | 'echo' | 'crossroads' | 'the-collectors-eye' | 'the-conjunction';
  /** Which Eternal (or Mirror borrowing it) scheduled this play. */
  origin?: string;
}

function repeatLabel(source: Activation['source']): string | undefined {
  if (source === 'echo') return 'Echo';
  if (source === 'direct' || source === 'eternal') return undefined;
  return RELIC_DEFS[source].name;
}

function formationSupports(
  id: number, formation: FormationId, joins: number[] | undefined,
  award: BoardAchievement | undefined, geometry: BoardGeometry, shape: ActionShape,
): readonly number[] {
  if (formation === 'bridge') return joins ?? [];
  if (formation === 'linked') {
    // As for Bridge, use board order to break ties within the same cluster.
    const support = shape.formed.find(other => shape.previous.has(other) && shape.touch(id, other));
    return support == null ? [] : [support];
  }
  return award?.mills ?? (award?.ring != null ? geometry.rings[award.ring] : []);
}

interface ScoringSlice {
  id: number;
  owned: number[];
  repeats: { position: number; origin: string }[];
}

function eternalOrigin(query: ScoreQuery, copied: boolean, position: number) {
  return `${copied ? 'Mirror copying Eternal' : 'Eternal'} at point ${roman(position + 1)}`
    + (owns(query, 'the-last-word') ? ` · ${RELIC_DEFS['the-last-word'].name}` : '');
}

// Repeats stay with the target's line so it keeps its own neighbours, color,
// multipliers and ledger entry. Only original activations can schedule repeats.
function planEternalRepeats(
  query: ScoreQuery, geometry: BoardGeometry, groups: ScoringSlice[][], owner: ReadonlyMap<number, ScoringSlice>,
) {
  for (const source of groups.flat()) {
    if (!source.owned.some(pos => {
      const stone = query.board[pos];
      return stone && (intrinsicOf(stone) === 'mirror' || intrinsicOf(stone) === 'eternal');
    })) continue;
    const order = readingOrder(geometry.mills[source.id], geometry.points);
    const read = (index: number) => {
      const pos = order[index];
      return pos == null || dormantAt(query, pos) ? null : query.board[pos];
    };
    for (const pos of source.owned) {
      const index = order.indexOf(pos);
      const stone = read(index);
      if (!stone) continue;
      const ability = abilityOf(query, stone, read(index - 1), read(index + 1));
      if (ability.ability !== 'eternal') continue;
      // Ownership decides where this stone scores, not which formations it
      // belongs to. Reach each target once, even if both corners are shared.
      const targets = new Set<number>();
      for (const group of groups) {
        if (!group.some(side => geometry.mills[side.id].includes(pos))) continue;
        for (const side of group) for (const point of geometry.mills[side.id]) targets.add(point);
      }
      // The local queue handles stones owned by this line.
      const origin = eternalOrigin(query, ability.copied, pos);
      for (const position of targets) {
        const target = owner.get(position);
        if (target && target !== source) target.repeats.push({ position, origin });
      }
    }
  }
}

function combineActivations(target: MillActivation, support: MillActivation) {
  for (const key of ['growth', 'innate', 'infusion'] as const) {
    for (const [id, amount] of support[key]) addGain(target[key], id, amount);
  }
  target.parts.push(...support.parts);
  target.money.push(...support.money);
  target.removed.push(...support.removed);
  target.relics.push(...support.relics);
  target.unstable.push(...support.unstable);
  target.sandal += support.sandal;
}

function activateMill(
  query: ScoreQuery,
  millId: number,
  line: readonly number[],
  stones: readonly (Stone | null)[],
  color: MillColor,
  formation: FormationId,
  double: boolean,
  alone: boolean,
  formed: ReadonlySet<number>,
  prodigies: ReadonlySet<string>,
  hits: EngravingHit[],
  echoSpent: Set<number>,
  sparks: Spark[],
  extra: {
    slice?: ScoringSlice;
    standing?: boolean;
    formedNow: boolean;
    reformed: boolean;
    wed?: readonly StoneType[] | null;
    sandal?: Set<string>;
    shared?: number[];
    notched?: Set<string>;
    entries?: Map<string, LedgerEntry>;
    accordScores?: Map<number, bigint>;
  },
): MillActivation {
  const geometry = geo(query);
  const order = readingOrder(line, geometry.points);
  // An empty seat holds no stone: nothing activates there, and no Mirror reads across it.
  const ordered = order.map((position) => ({
    position,
    stone: stones[line.indexOf(position)] ?? null,
  }));
  const pending: Activation[] = [];
  ordered.forEach(({ stone, position }, index) => {
    if (!stone || (extra.slice && !extra.slice.owned.includes(position))) return;
    pending.push({ index, retrigger: false, source: 'direct' });
  });
  const peers = peersOf(query, line);
  const parts: StonePart[] = [];
  const { accordScores } = extra;
  const money: MoneyGain[] = [];
  const growth = new Map<string, number>();
  const innate = new Map<string, number>();
  const infusion = new Map<string, number>();
  const removed: string[] = [];
  const crowns = new Map<string, Multiplier>();
  const moons: string[] = [];
  const eclipses: string[] = [];
  const unstable: string[] = [];
  let sandal = 0;
  const triggered = new Set<RelicId>();
  const voids = ordered.filter((entry) => entry.stone && intrinsicOf(entry.stone) === 'void').length;
  const repeats = 1 + relicCount(query, 'the-last-word');
  const extinguished = sup(query).retriggers;
  // A Mirror cannot copy a dormant stone: the stone beside it has nothing to offer.
  const readable = (index: number) => {
    const entry = ordered[index];
    return entry && entry.stone && !dormantAt(query, entry.position) ? entry.stone : null;
  };

  // These abilities belong to every line actually formed through the stone,
  // including both arms of a Double, even though the shared stone pays once.
  if (extra.formedNow) ordered.forEach((entry, index) => {
    if (!entry.stone || !readable(index)) return;
    const resolved = abilityOf(query, entry.stone, readable(index - 1), readable(index + 1));
    // Check the scoring stone's own intersection, even when a Mirror borrowed the ability.
    if (resolved.ability === 'crown') {
      const shared = standingMills(query, entry.position, formed) >= 2;
      const decree = !shared && owns(query, 'kings-decree') && geometry.neighbors[entry.position].some(pos =>
        geometry.millsAt[pos].some(id => id !== millId && formed.has(id)));
      if (shared || decree) {
        const name = resolved.copied ? 'Mirror (Crown)' : 'Crown';
        crowns.set(entry.stone.id, decree
          ? { label: `${name} (${RELIC_DEFS['kings-decree'].name}) ×2`, factor: 2, relic: 'kings-decree' }
          : { label: `${name} ×2`, factor: 2 });
      }
    }
    // A Moonstone answers its line once, whatever scores again; its charges are read by the line.
    if (resolved.ability === 'moonstone' && !moons.includes(entry.stone.id)) moons.push(entry.stone.id);
    // An Eclipse absorbs only a line it formed itself: placed from the hand, or slid into it.
    const formedHere = moved(query, entry.stone) || (query.action === 'place' && query.placedStoneId === entry.stone.id);
    if (resolved.ability === 'eclipse' && formedHere && !eclipses.includes(entry.stone.id)) eclipses.push(entry.stone.id);
    // Twin Roads explicitly repeats the intersection on both arms.
    if (!extinguished && extra.shared?.includes(entry.position) && extra.slice && !extra.slice.owned.includes(entry.position)) {
      triggered.add('crossroads');
      for (const relic of query.relics) if (relic === 'crossroads') pending.push({ index, retrigger: true, source: 'crossroads' });
    }
  });
  for (const { position, origin } of extra.slice?.repeats ?? []) {
    const index = order.indexOf(position);
    if (!readable(index)) continue;
    if (repeats > 1) triggered.add('the-last-word');
    for (let copy = 0; copy < repeats; copy++) pending.push({ index, retrigger: true, source: 'eternal', origin });
  }

  for (let cursor = 0; cursor < pending.length; cursor++) {
    const act = pending[cursor];
    const entry = ordered[act.index];
    if (!entry.stone) continue;
    const current = { position: entry.position, stone: entry.stone };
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
          notes: [query.challenge?.vigil?.includes(current.position) ? 'Vigil' : 'Dormant'],
        });
      }
      continue;
    }
    const previous = act.index > 0 ? readable(act.index - 1) : null;
    const next = act.index + 1 < ordered.length ? readable(act.index + 1) : null;
    const resolved = abilityOf(query, current.stone, previous, next);
    const scorer = scoringStone(query, current.stone, previous, next, resolved, triggered);
    const lent = scorer.baseValue !== current.stone.baseValue;
    const direct = contribute(query, scorer, current.position, peers, {
      ability: resolved.ability,
      copied: resolved.copied,
      lent,
      engravings: !act.retrigger,
      double,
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
      reformed: extra.reformed,
      standing: extra.standing,
      wed: extra.wed ?? null,
      sandal: extra.sandal,
      notched: extra.notched,
    }, hits);
    const part = direct.part;
    if (extra.standing) {
      delete part.chalcedony;
      part.notes.push('Standing mill');
    }
    if (extra.entries && !current.stone.spectral && !act.retrigger && !extra.entries.has(part.stoneId) && part.amount > 0) {
      extra.entries.set(part.stoneId, { stoneId: part.stoneId, color: part.color, exact: part.exact ?? String(part.amount) });
    }
    if (act.origin) direct.part.notes.push(act.origin);
    // Eternal can replay a neighbor before its own turn. Only count the
    // actual stone's direct contribution, with its own cuts and engraving.
    if (accordScores && !act.retrigger && !current.stone.spectral && enhancementsOf(current.stone).length
        && !stoneRules(query, current.stone).inscriptions) {
      accordScores.set(current.position, toBig(part.exact ?? part.amount));
    }
    parts.push(direct.part);
    money.push(...direct.money);
    sandal += direct.sandal;
    for (const id of direct.relics) triggered.add(id);
    addGain(growth, current.stone.id, direct.growth);
    addGain(innate, current.stone.id, direct.innate);
    addGain(infusion, current.stone.id, direct.infusion);
    if (act.retrigger) sparks.push({ stoneId: current.stone.id, position: current.position });
    if (resolved.ability === 'ember' && (extinguished || act.source === 'eternal' || act.source === 'echo')) {
      // Neither Echo nor Eternal starts another series of burns.
      if (!removed.includes(current.stone.id)) removed.push(current.stone.id);
    } else if (resolved.ability === 'ember') {
      // An Ember burns three times in all: its own score and two more.
      for (let burn = 0; burn < EMBER_AGAIN; burn++) {
      const again = contribute(query, scorer, current.position, peers, {
        ability: resolved.ability,
        copied: resolved.copied,
        lent,
        engravings: false,
        double,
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
        reformed: extra.reformed,
        standing: extra.standing,
        wed: extra.wed ?? null,
      }, hits);
      const parent = repeatLabel(act.source) ?? act.origin;
      again.part.notes.unshift(parent ? `Ember again from ${parent}` : 'Ember again');
      parts.push(again.part);
      money.push(...again.money);
      for (const id of again.relics) triggered.add(id);
      addGain(growth, current.stone.id, again.growth);
      addGain(innate, current.stone.id, again.innate);
      sparks.push({ stoneId: current.stone.id, position: current.position });
      }
      if (!removed.includes(current.stone.id)) removed.push(current.stone.id);
    }
    if (act.source === 'direct' && !act.retrigger && cut(query, scorer, 'unstable') && !unstable.includes(current.stone.id)) {
      unstable.push(current.stone.id);
    }
    // Only direct activations enqueue repeats. Echo, Eternal and the relics stack additively.
    if (!act.retrigger && !extinguished) {
      if (owns(query, 'the-conjunction') && geometry.millsAt[current.position].some(other =>
        other !== millId && formed.has(other) && differentColors(color, lineColor(query, other, geometry)))) {
        triggered.add('the-conjunction');
        for (let i = 0; i < 2 * relicCount(query, 'the-conjunction'); i++) pending.splice(cursor + 1, 0, { index: act.index, retrigger: true, source: 'the-conjunction' });
      }
      if (extra.shared?.includes(current.position)) {
        triggered.add('crossroads');
        for (const id of query.relics) if (id === 'crossroads') pending.splice(cursor + 1, 0, { index: act.index, retrigger: true, source: 'crossroads' });
      }
      if (owns(query, 'the-collectors-eye') && !stoneRules(query, current.stone).inscriptions) {
        const count = enhancementsOf(current.stone).length;
        for (let i = 0; i < (count - 1) * relicCount(query, 'the-collectors-eye'); i++) {
          triggered.add('the-collectors-eye');
          pending.splice(cursor + 1, 0, { index: act.index, retrigger: true, source: 'the-collectors-eye' });
        }
      }
    }
    if (!act.retrigger && !extinguished && resolved.ability === 'eternal') {
      const origin = eternalOrigin(query, resolved.copied, current.position);
      const others = ordered
        .map((_, index) => index)
        .filter((index) => index !== act.index && ordered[index].stone
          && (!extra.slice || extra.slice.owned.includes(ordered[index].position)))
        .map((index) => ({ index, retrigger: true, source: 'eternal' as const, origin }));
      if (repeats > 1 && others.some(other => readable(other.index))) triggered.add('the-last-word');
      for (let copy = 0; copy < repeats; copy++) pending.splice(cursor + 1, 0, ...others);
    }
    // Only the primary slice of a direct mill can start Echo. A relic replay has no slice.
    if (extra.slice && !extra.standing && !act.retrigger && !extinguished && marksAt(query, current.position).includes('echo') && !echoSpent.has(current.position)) {
      echoSpent.add(current.position);
      const extraScores = 2 * copies(marksAt(query, current.position), 'echo');
      for (let i = 0; i < extraScores; i++) pending.splice(cursor + 1, 0, { index: act.index, retrigger: true, source: 'echo' });
    }
  }

  const accord = accordScores && line.every(pos => accordScores.has(pos))
    ? 3n * line.map(pos => accordScores.get(pos)!).reduce((a, b) => a < b ? a : b)
    : 0n;
  return { accord, parts, money, growth, innate, infusion, removed, relics: [...triggered], crowns, moons, eclipses, unstable, sandal };
}

/**
 * A Mirror can borrow from plain neighbors too. Never mutate the collection or copy another Mirror.
 * The Pale Stone takes a neighbor's ability, not its base value or inscriptions, so it still lends those.
 */
function scoringStone(
  query: ScoreQuery, stone: Stone, previous: Stone | null, next: Stone | null,
  resolved: ReturnType<typeof innateAbility>, triggered: Set<RelicId>,
): Stone {
  if (intrinsicOf(stone) !== 'mirror') return stone;
  const hall = owns(query, 'hall-of-mirrors');
  const rules = stoneRules(query, stone);
  const neighbors = [previous, next].filter((s): s is Stone => !!s && intrinsicOf(s) !== 'mirror');
  let scorer = stone;
  // A silenced Mirror cannot borrow a base. Hall of Mirrors still lends inscriptions.
  if (resolved.copied && rules.base == null) {
    const borrowed = resolved.source ? baseOf(query, resolved.source)
      : Math.max(stone.baseValue, ...neighbors.map(s => baseOf(query, s)));
    if (borrowed > stone.baseValue) {
      const doubles = rules.eclipse ? 0 : relicCount(query, 'looking-glass');
      scorer = { ...stone, baseValue: borrowed * 2 ** doubles };
      if (doubles) triggered.add('looking-glass');
    }
  }
  if (hall && !rules.inscriptions) {
    const own = enhancementsOf(stone);
    const cuts = sharedStacks([stone, ...neighbors]);
    if (cuts.length > own.length) {
      scorer = { ...scorer, enhancements: cuts.slice(1), type: cuts[0] };
      triggered.add('hall-of-mirrors');
    }
  }
  return scorer;
}

function addGain(map: Map<string, number>, id: string, amount: number): void {
  if (amount > 0) map.set(id, (map.get(id) ?? 0) + amount);
}

interface Contribution {
  reformed?: boolean;
  ability: IntrinsicId | null;
  copied: boolean;
  /** This Mirror borrowed a higher base value for this activation. */
  lent?: boolean;
  engravings: boolean;
  standing?: boolean;
  double: boolean;
  formed: ReadonlySet<number>;
  voids: number;
  retrigger: boolean;
  source: Activation['source'];
  lethal: boolean;
  millId: number;
  color: MillColor;
  formation: FormationId;
  alone: boolean;
  prodigies: ReadonlySet<string>;
  /** Inscriptions The Chymical Wedding lets this stone use as its own. */
  wed?: readonly StoneType[] | null;
  /** Stones whose Worn Sandal points this action has spent. Absent on activations that cannot spend them. */
  sandal?: Set<string>;
  notched?: Set<string>;
}

function contribute(
  query: ScoreQuery,
  stone: Stone,
  position: number,
  stones: readonly Stone[],
  context: Contribution,
  hits: EngravingHit[],
): { part: StonePart; money: MoneyGain[]; growth: number; innate: number; infusion: number; sandal: number; relics: RelicId[] } {
  const rules = stoneRules(query, stone);
  // Read actual partners before borrowing or multiplying. Quartz never feeds itself.
  const own = rules.base ?? stone.baseValue;
  let base = own;
  if (!query.replay && !context.standing && rules.base == null) {
    for (const partner of stones) {
      if (partner.id !== stone.id && cut(query, partner, 'quartz')) base = Math.max(base, baseOf(query, partner));
    }
  }
  let exact = BigInt(base);
  let baseSource: string | undefined;
  if (base > own) baseSource = 'Quartz';
  else if (rules.base != null && base !== stone.baseValue) baseSource = OMEN_DEFS['alchemists-folly'].name;
  else if (context.lent) {
    baseSource = !rules.eclipse && owns(query, 'looking-glass')
      ? RELIC_DEFS['looking-glass'].name : INTRINSIC_DEFS.mirror.name;
  }
  const notes = [baseSource ? `Base ${base} (${baseSource})` : `Base ${base}`];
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
  if (context.retrigger && context.source !== 'direct') notes.push(repeatLabel(context.source) ?? 'Scores again');
  // The Chymical Wedding: an inscription the stone does not carry, used as its own in this mill.
  const inscriptions = enhancementsOf(stone);
  const count = (type: StoneType) => {
    if (rules.inscriptions) return 0;
    return Math.max(copies(inscriptions, type), context.wed ? copies(context.wed, type) : 0);
  };
  const has = (type: StoneType) => count(type) > 0;
  const named = (type: StoneType, note: string) => {
    if (!context.wed || count(type) <= copies(inscriptions, type)) return note;
    if (!triggered.includes('the-alchemical-marriage')) triggered.push('the-alchemical-marriage');
    return `${note} (${RELIC_DEFS['the-alchemical-marriage'].name})`;
  };

  const add = (amount: number, note: string, times = 1) => {
    if (amount === 0) return;
    exact += BigInt(amount) * BigInt(times);
    notes.push(times > 1 ? `${note} (×${times})` : note);
  };
  // Whether the multiplier applied: under The Long Shadow it counts as ×1, and a relic it came from has done nothing.
  let scales: StonePart['scales'];
  const scale = (factor: number, note: string, times = 1): boolean => {
    if (factor === 1) return false;
    if (rules.eclipse) {
      // The factor may sit before a borrowed inscription's source: 'Onyx ×3 (The Chymical Wedding)'.
      notes.push(`${note.replace(/×\d+/, '×1')} (${OMEN_DEFS.eclipse.name})`);
      return false;
    }
    const multiple = BigInt(factor) ** BigInt(times);
    exact *= multiple;
    const label = times > 1 ? note.replace(/×\d+/, '×' + multiple) : note;
    notes.push(label);
    (scales ??= []).push({ label, factor: multiple.toString() });
    return true;
  };

  // Keep the contributions with their stone so the preview can explain
  // its value without parsing the notes or treating these as line bonuses.
  let relicAdds: StonePart['relicAdds'];
  const addRelic = (relic: RelicId, amount: number, label = RELIC_DEFS[relic].name) => {
    const times = relicCount(query, relic);
    add(amount, `${label} +${amount}`, times);
    (relicAdds ??= []).push({ relic, amount: amount * times });
    triggered.push(relic);
  };

  if (!stone.spectral && owns(query, 'the-grand-census')) {
    const bonus = censusBonus(collectionOf(query).length);
    if (bonus) {
      addRelic('the-grand-census', bonus);
    }
  }
  if (has('mercury') && movedHere) {
    const bonus = context.reformed ? 100 : 50;
    add(bonus, named('mercury', `Moved +${bonus}`), count('mercury'));
  }
  if (has('sapphire') && !query.scoredLines.includes(context.millId)) {
    const bonus = Math.min(75, 25 + 10 * (masteryLevel(query, context.formation) - 1));
    add(bonus, named('sapphire', `New line +${bonus}`), count('sapphire'));
  }
  if (context.ability === 'gold' && owns(query, 'croesus-stater') && query.money) {
    addRelic('croesus-stater', 10 * Math.min(20, query.money));
  }
  // A ghost or a reflection has no nature: it is no plain Stone.
  if (!stone.spectral && intrinsicOf(stone) === 'stone' && owns(query, 'the-unremarkable') && base > 0) {
    // Its own base value again: an untouched Stone gains 10, a polished one more.
    addRelic('the-unremarkable', base);
  }
  if (!query.replay && !context.standing && !context.retrigger && owns(query, 'the-reservoir')) {
    const prior = query.reservoir?.[position] ?? 0;
    if (prior) addRelic('the-reservoir', 10 * Math.min(3, prior));
  }
  if (context.notched && !stone.spectral && !context.retrigger && !context.notched.has(stone.id)) {
    context.notched.add(stone.id);
    addRelic('ninth-notch', 20);
  }
  if (!stone.spectral && enhancementsOf(stone).length === 0 && owns(query, 'the-unadorned')) {
    const value = 12 + 6 * (masteryLevel(query, context.formation) - 1);
    addRelic('the-unadorned', value);
  }
  if (!context.standing && owns(query, 'sympathetic-cut')) {
    const shared = sharedCuts(stone, stones);
    if (shared > 0) {
      addRelic('sympathetic-cut', 25 * shared, 'Shared');
    }
  }
  if (!stone.spectral && stay > 0 && owns(query, 'ancient-foundation')) {
    addRelic('ancient-foundation', 6 * stay);
  }
  // The Worn Sandal: the points a stone carried from its slides, spent on its next direct mill. They
  // are the mill's to add, beside its other flats, so nothing that multiplies the stone touches them.
  let sandal = 0;
  if (!context.retrigger && context.sandal && !context.sandal.has(stone.id) && owns(query, 'the-worn-sandal')) {
    const carried = query.sandal?.[stone.id] ?? 0;
    if (carried > 0) {
      context.sandal.add(stone.id);
      sandal = carried;
    }
  }

  if (context.engravings) {
    if (!query.replay && !context.standing && marks.includes('empowered')) {
      const bonus = context.double ? 90 : 30;
      add(bonus, 'Empowered +' + bonus, copies(marks, 'empowered'));
      hits.push({ position, id: 'empowered' });
    }
    if (marks.includes('foundation') && placedHere) {
      add(50, 'Foundation +50');
      hits.push({ position, id: 'foundation' });
    }
    if (marks.includes('discovery')) {
      // Every different line scored this Measure, this one included.
      const lines = new Set([...query.scoredLines, context.millId]).size;
      add(20 * lines, `Discovery +${20 * lines}`, copies(marks, 'discovery'));
      hits.push({ position, id: 'discovery' });
    }
    if (marks.includes('anchor') && stay > 0) {
      add(10 * stay, `Anchor +${10 * stay}`, copies(marks, 'anchor'));
      hits.push({ position, id: 'anchor' });
    }
    if (marks.includes('convergence')) {
      const others = Math.max(0, standingMills(query, position, context.formed) - 1);
      if (others > 0) {
        add(50 * others, `Convergence +${50 * others}`);
        hits.push({ position, id: 'convergence' });
      }
    }
    if (marks.includes('reservoir')) {
      const prior = query.reservoir?.[position] ?? 0;
      const bonus = 20 + 25 * prior;
      add(bonus, `Reservoir +${bonus}`, copies(marks, 'reservoir'));
      hits.push({ position, id: 'reservoir' });
    }
    if (marks.includes('chromatic-seal') && isOrdinaryColor(context.color)) {
      const prior = query.seal?.[position] ?? null;
      if (prior && prior !== context.color) {
        add(60, 'Contrast +60');
        hits.push({ position, id: 'chromatic-seal' });
      }
    }
    if (marks.includes('keystone')) {
      const neighbors = (geo(query).neighbors[position] ?? []).filter((neighbor) => stoneAt(query, neighbor)).length;
      if (neighbors > 0) {
        add(20 * neighbors, `Gathering +${20 * neighbors}`, copies(marks, 'keystone'));
        hits.push({ position, id: 'keystone' });
      }
    }
    if (marks.includes('gilded')) hits.push({ position, id: 'gilded' });
    if (!query.replay && !context.standing && marks.includes('infusion')) hits.push({ position, id: 'infusion' });
  }

  if (has('opal')) {
    const factor = 2 ** Math.min(3, otherCuts(stone, stones));
    scale(factor, named('opal', `Opal ×${factor}`), count('opal'));
  }
  if (context.ability === 'void' && voidAlone(stone, context.voids)) scale(3, 'Void ×3');
  if (has('crown') && context.double) scale(4, named('crown', 'Sovereign ×4'), count('crown'));
  if (has('lapis')) {
    const factor = 1 + geo(query).neighbors[position].filter(pos => vacantAt(query, pos)).length;
    scale(factor, named('lapis', `Lapis ×${factor}`), count('lapis'));
  }
  if (has('onyx') && context.alone) scale(3, named('onyx', 'Onyx ×3'), count('onyx'));
  if (has('obsidian') && query.scoredLines.includes(context.millId)) scale(3, named('obsidian', 'Obsidian ×3'), count('obsidian'));
  // The Wedding lends the multiplier. Only the scorer's own cuts schedule a shatter in activateMill.
  if (has('unstable')) scale(UNSTABLE_FACTOR, named('unstable', `${STONE_DEFS.unstable.name} ×${UNSTABLE_FACTOR}`), count('unstable'));
  if (enhancementsOf(stone).length === 1 && owns(query, 'the-single-cut')) {
    if (scale(3, `${RELIC_DEFS['the-single-cut'].name} ×3`, relicCount(query, 'the-single-cut'))) triggered.push('the-single-cut');
  }
  if (context.prodigies.has(stone.id) && owns(query, 'the-prodigy')) {
    if (scale(3, `${RELIC_DEFS['the-prodigy'].name} ×3`, relicCount(query, 'the-prodigy'))) triggered.push('the-prodigy');
  }
  if (ownColor(query, position, stone) === 'prismatic' && owns(query, 'the-colorless-crown')) {
    if (scale(3, `${RELIC_DEFS['the-colorless-crown'].name} ×3`, relicCount(query, 'the-colorless-crown'))) triggered.push('the-colorless-crown');
  }
  if (marks.includes('prismatic')) {
    scale(3, `${ENGRAVING_DEFS.prismatic.name} ×3`);
    if (!context.retrigger) hits.push({ position, id: 'prismatic' });
  }
  if (context.engravings && marks.includes('royal')) {
    const factor = stone.baseValue >= 60 ? 3 : 2;
    scale(factor, 'Royal ×' + factor, copies(marks, 'royal'));
    hits.push({ position, id: 'royal' });
  }
  // The permanent base value: The Alchemist's Folly changes what a stone counts as, not what it is.
  if (context.engravings && marks.includes('lens') && stone.baseValue >= LENS.low) {
    const factor = stone.baseValue >= LENS.high ? 3 : 2;
    scale(factor, `Lens ×${factor}`);
    hits.push({ position, id: 'lens' });
  }

  const redoubled = context.ability === 'ruby' && owns(query, 'redoubled') && intrinsicOf(stone) === 'ruby';
  if (redoubled && sup(query).relicsOnce) triggered.push('redoubled');
  const gained = pack(exact);
  const purse: MoneyGain[] = [];
  // Placed from the hand to complete the line, Gold pays more; any other score pays $1.
  const struck = placedHere && !context.retrigger;
  if (context.ability === 'gold') {
    const pay = struck ? 3 : 1;
    purse.push({ source: 'Gold', amount: pay, stoneId: stone.id, position });
    if (intrinsicOf(stone) === 'gold' && owns(query, 'gilded-lineage')) {
      purse.push({ source: RELIC_DEFS['gilded-lineage'].name, amount: pay * (inventoryPower(2, relicCount(query, 'gilded-lineage')) - 1), stoneId: stone.id, position, relic: 'gilded-lineage' });
      triggered.push('gilded-lineage');
    }
  }
  if (has('golden')) purse.push({ source: named('golden', 'Gilded'), amount: count('golden') * (struck ? 2 : 1), stoneId: stone.id, position });
  let infusion = 0;
  if (marks.includes('gilded')) purse.push({ source: 'Coffer', amount: 2 * copies(marks, 'gilded'), stoneId: stone.id, position });
  if (!query.replay && !context.standing && context.engravings && marks.includes('infusion')) infusion = 7 * copies(marks, 'infusion');

  return {
    part: {
      ...(!context.retrigger && !stone.spectral && has('chalcedony') ? { chalcedony: true } : {}),
      ...(context.ability === 'gold' ? { gold: true } : {}),
      ...(context.ability === 'malachite' ? { malachite: true } : {}),
      stoneId: stone.id,
      position,
      type: stone.type,
      color: stone.color,
      amount: gained.n,
      exact: gained.exact,
      ...(scales ? { scales } : {}),
      ...(relicAdds ? { relicAdds } : {}),
      notes,
    },
    money: purse,
    relics: triggered,
    growth: count('ruby') * 10,
    // The Rubedo triples only an innate Pearl's growth. A Mirror gets the ordinary gain.
    innate: context.ability === 'ruby'
      ? PEARL_GROWTH * (redoubled ? inventoryPower(3, relicCount(query, 'redoubled')) : 1)
      : 0,
    infusion,
    sandal,
  };
}

/** The Lens: ×2 from this base value, ×3 from the higher. */
export const LENS = { low: 30, high: 60 } as const;

/** Cardano's Dice rolls ×3 one time in this many. */
export const GAMBLER_ODDS = 3;

/**
 * Where four relics may double a mill instead of adding: dollars held for Crownless Fortune, stones in
 * the collection for The Hoarder, stones of the mill's color for Monochrome, other completed mills
 * sharing a point for The Meeting Stone. The first three stop adding more past their thresholds.
 */
export const THRESHOLDS = { crownless: 15, hoarder: 16, monochrome: 9, junction: 2 } as const;

const THRESHOLD_RELICS: readonly RelicId[] = ['crownless-fortune', 'the-hoarder', 'monochrome', 'the-junction'];

/**
 * From its threshold, each of these relics doubles the mill instead of adding, when that scores more;
 * otherwise it keeps adding. The choice is made for all of them together, so reaching a threshold never
 * scores a mill less. Other multipliers act on every choice alike, so only the points before them decide.
 */
function settleThresholds(flats: FlatBonus[], multipliers: Multiplier[], stones: bigint): void {
  // For any number of doublings, trading away the smallest flats always wins.
  // Try every prefix, even for stacks larger than a bit mask.
  const candidates = flats.filter(flat => flat.relic && THRESHOLD_RELICS.includes(flat.relic)
    && multipliers.some(mult => mult.relic === flat.relic)).sort((a, b) => a.amount - b.amount);
  if (!candidates.length) return;
  let remaining = stones + flats.reduce((sum, flat) => sum + toBig(flat.exact ?? flat.amount), 0n);
  let best = remaining;
  let chosen = 0;
  candidates.forEach((flat, i) => {
    remaining -= BigInt(flat.amount);
    const total = remaining << BigInt(i + 1);
    if (total >= best) {
      chosen = i + 1;
      best = total;
    }
  });
  candidates.forEach((flat, i) => {
    if (i < chosen) flats.splice(flats.indexOf(flat), 1);
    else multipliers.splice(multipliers.findIndex(mult => mult.relic === flat.relic), 1);
  });
}

/** The Meeting Stone's count: other standing mills that share a stone with this one. An empty seat is no stone (The Empty Seat). */
function junctionLinks(query: ScoreQuery, millId: number, formed: readonly number[]): number {
  return formed.filter((id) => id !== millId && touches(query, millId, id)).length;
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
      for (const mark of marks) if (mark === 'momentum') multipliers.push({ label: 'Momentum ×2', factor: 2 });
      hits.push({ position, id: 'momentum' });
    }
    if (marks.includes('palimpsest') && reformed) {
      for (const mark of marks) if (mark === 'palimpsest') multipliers.push({ label: 'Palimpsest ×2', factor: 2 });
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

/** The Prodigy's stone: the one stone with the highest base value. A tie for highest gives none. */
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

// A ghost scores its copied inscriptions, but cannot supply a third real stone
// for relics that compare the three stones' natures or inscription sets.
function threeStones(stones: readonly Stone[]): boolean {
  return stones.length === 3 && stones.every(stone => !stone.spectral);
}

function plainTrio(stones: readonly Stone[]): boolean {
  return threeStones(stones) && stones.every(stone => intrinsicOf(stone) === 'stone');
}

function flatBonuses(
  query: ScoreQuery,
  stones: Stone[],
  line: readonly number[],
  color: MillColor,
  formed: readonly number[],
  millId: number,
  collection: readonly Stone[],
): FlatBonus[] {
  const flats: FlatBonus[] = [];
  const geometry = geo(query);
  const hand = query.hand ?? [];
  const middle = line[1];
  for (const relic of query.relicCounts?.keys() ?? new Set(query.relics)) {
    let amount = 0;
    switch (relic) {
      case 'bookends':
        if (threeStones(stones) && intrinsicOf(stones[0]) === intrinsicOf(stones[2])) {
          amount = intrinsicOf(stones[0]) === intrinsicOf(stones[1]) ? 30 : 90;
        }
        break;
      case 'outer-watch': if (line.every(pos => geometry.points[pos].ring === 0)) amount = 100; break;
      case 'spindle': {
        const rings = new Set(line.map(pos => geometry.points[pos].ring));
        if (!rings.has(-1) && rings.size === 3) amount = 80;
        break;
      }
      case 'hall-of-mirrors': if (stones.some(s => intrinsicOf(s) === 'mirror')) amount = 20; break;
      case 'night-shift': amount = query.actionsLeft === 1 ? 250 : query.actionsLeft === 2 ? 120 : 0; break;
      case 'steady-hand': if (query.action === 'place') amount = query.lastAction === 'place' ? 90 : 30; break;
      case 'empty-sleeve': if (isOrdinaryColor(color) && !hand.some(stone => matchesHandColor(stone, color))) amount = 90; break;
      case 'scarlet-seal': if (color === 'red') amount = 60 * hand.filter(stone => matchesHandColor(stone, 'blue')).length; break;
      case 'indigo-seal': if (color === 'blue') amount = 60 * hand.filter(stone => matchesHandColor(stone, 'green')).length; break;
      case 'jade-seal': if (color === 'green') amount = 60 * hand.filter(stone => matchesHandColor(stone, 'red')).length; break;
      case 'mortar': amount = 20 * geometry.neighbors[middle].filter(pos => stoneAt(query, pos)).length; break;
      case 'the-full-lamp': amount = 8 * Math.max(0, query.actionsHeld ?? 0); break;
      case 'torricellis-tube':
        if (stones.some(s => !s.spectral && intrinsicOf(s) === 'void')) amount = 6 * query.board.filter((_, pos) => vacantAt(query, pos)).length;
        break;
      case 'low-tide': if (formed.length === 2) amount = 65; break;
      case 'penny-pincher': if ((query.money ?? Infinity) <= 3) amount = 55; break;
      case 'yardstick': {
        const total = hand.reduce((sum, stone) => sum + toBig(stone.baseValue), 0n);
        if (total > 0n) flats.push({ label: RELIC_DEFS[relic].name, amount: publish(total), exact: String(total), relic });
        break;
      }
      case 'the-taken-men': {
        const held = new Set(formed.flatMap(id => geometry.mills[id]));
        const total = 2n * query.board.reduce((sum, stone, pos) => stone && !stone.spectral && !held.has(pos) ? sum + toBig(stone.baseValue) : sum, 0n);
        if (total > 0n) flats.push({ label: RELIC_DEFS[relic].name, amount: publish(total), exact: String(total), relic });
        break;
      }
      case 'counterweight': {
        const values = collection.map(stone => stone.baseValue);
        if (values.length) amount = 2 * (Math.max(...values) - Math.min(...values));
        break;
      }
    }
    if (amount > 0) flats.push({ label: RELIC_DEFS[relic].name, amount, relic });
  }
  if (query.relicGrowth) {
    for (const relic of Object.keys(query.relicGrowth) as RelicId[]) {
      const amount = query.relicGrowth[relic] ?? 0;
      if (amount > 0 && owns(query, relic)) flats.push({ label: RELIC_DEFS[relic].name, amount, relic });
    }
  }
  if (query.millUpgrade > 0) flats.push({ label: 'Mill cut', amount: query.millUpgrade });
  if (owns(query, 'sleight-of-hand')) {
    const amount = !query.reversal && swapPartner(query) ? 60 : stones.some(s => intrinsicOf(s) === 'trickster') ? 30 : 0;
    if (amount) flats.push({ label: RELIC_DEFS['sleight-of-hand'].name, amount, relic: 'sleight-of-hand' });
  }
  // A Looking Glass's reflection is spectral too, but it is no Phantom's ghost.
  if (owns(query, 'spirit-lantern') && stones.some(stone => stone.spectral && !stone.reflection && !stone.chalk)) {
    flats.push({ label: RELIC_DEFS['spirit-lantern'].name, amount: 80, relic: 'spirit-lantern' });
  }
  if (owns(query, 'traveler') && query.action === 'move') flats.push({ label: RELIC_DEFS['traveler'].name, amount: 30, relic: 'traveler' });
  if (owns(query, 'architects-seal') && query.scoredLines.length > 0) {
    flats.push({ label: RELIC_DEFS['architects-seal'].name, amount: 45 * query.scoredLines.length, relic: 'architects-seal' });
  }
  if (owns(query, 'the-hermit')) {
    const vacant = query.board.filter((_, pos) => vacantAt(query, pos)).length;
    if (vacant > 0) flats.push({ label: RELIC_DEFS['the-hermit'].name, amount: vacant * 2, relic: 'the-hermit' });
  }
  if (owns(query, 'the-junction')) {
    const links = junctionLinks(query, millId, formed);
    if (links > 0) flats.push({ label: RELIC_DEFS['the-junction'].name, amount: 50 * links, relic: 'the-junction' });
  }
  if (owns(query, 'the-chisel')) {
    const marks = line.reduce((sum, pos) => sum + activeMarksAt(query, pos).length, 0);
    if (marks > 0) flats.push({ label: RELIC_DEFS['the-chisel'].name, amount: 60 * marks, relic: 'the-chisel' });
  }
  if (owns(query, 'the-collector')) {
    const kinds = new Set(collection.map((stone) => intrinsicOf(stone)));
    if (kinds.size > 0) flats.push({ label: RELIC_DEFS['the-collector'].name, amount: 18 * kinds.size, relic: 'the-collector' });
  }
  // These three add points up to their thresholds and stop growing there. From a threshold they double
  // the mill instead when that scores more (multiplierList, settleThresholds); The Meeting Stone's ×2 is
  // added in evaluateTransition.
  if (owns(query, 'crownless-fortune') && (query.money ?? 0) > 0) {
    flats.push({ label: RELIC_DEFS['crownless-fortune'].name, amount: 5 * Math.min(query.money ?? 0, THRESHOLDS.crownless), relic: 'crownless-fortune' });
  }
  if (owns(query, 'the-hoarder') && collection.length > 0) {
    flats.push({ label: RELIC_DEFS['the-hoarder'].name, amount: 5 * Math.min(collection.length, THRESHOLDS.hoarder), relic: 'the-hoarder' });
  }
  if (owns(query, 'monochrome') && isOrdinaryColor(color)) {
    const matched = collection.filter((stone) => stone.color === color).length;
    if (matched > 0) flats.push({ label: RELIC_DEFS['monochrome'].name, amount: 5 * Math.min(matched, THRESHOLDS.monochrome), relic: 'monochrome' });
  }
  if (owns(query, 'the-unplayed') && isOrdinaryColor(color)) {
    const waiting = (query.hand ?? []).filter((stone) => matchesHandColor(stone, color)).length;
    if (waiting > 0) flats.push({ label: RELIC_DEFS['the-unplayed'].name, amount: 30 * waiting, relic: 'the-unplayed' });
  }
  if (!query.replay && isOrdinaryColor(color) && owns(query, 'the-pyre')) {
    const total = query.discards?.reduce((sum, stone) => stone.color === color ? sum + toBig(stone.baseValue) : sum, 0n);
    if (total) flats.push({ label: RELIC_DEFS['the-pyre'].name, amount: publish(total), relic: 'the-pyre',
      ...(total > BigInt(Number.MAX_SAFE_INTEGER) ? { exact: String(total) } : {}) });
  }
  if (owns(query, 'the-undertaker') && (query.discardCount ?? 0) > 0) {
    flats.push({ label: RELIC_DEFS['the-undertaker'].name, amount: DISCARD_VALUES.undertaker * (query.discardCount ?? 0), relic: 'the-undertaker' });
  }
  return flats;
}

/** What The Stylite's Pillar, The Illuminated Page and The Touchstone each ask of a mill. */
const STYLITE_ACTIONS = 4;
const ILLUMINATED_CUTS = 6;
const TOUCHSTONE_BASE = 50;

export function merchantFactor(spent = 0): number {
  return 1 + Math.floor(spent / 5);
}

function multiplierList(
  query: ScoreQuery,
  stones: Stone[],
  line: readonly number[],
  occupied: number,
  reformed: boolean,
  solitary: boolean,
  reflected: boolean,
  formation: FormationId,
  wilds: readonly boolean[],
  collectionSize: number,
  color: string,
): Multiplier[] {
  const multipliers: Multiplier[] = [];
  if (color === 'green' && owns(query, 'the-merchant-king')) {
    const factor = merchantFactor(query.lastSpent);
    if (factor > 1) multipliers.push({ label: RELIC_DEFS['the-merchant-king'].name, factor, relic: 'the-merchant-king' });
  }
  if (collectionSize <= 9 && query.relics.includes('devils-contract')) {
    multipliers.push({ label: RELIC_DEFS['devils-contract'].name, factor: 3, relic: 'devils-contract' });
  }
  if (query.money === 0 && !query.firstMillScored && query.relics.includes('double-or-nothing')) {
    multipliers.push({ label: RELIC_DEFS['double-or-nothing'].name, factor: 2, relic: 'double-or-nothing' });
  }
  if (!query.shattered && owns(query, 'glass-house')) {
    multipliers.push({ label: RELIC_DEFS['glass-house'].name, factor: 3, relic: 'glass-house' });
  }
  if (query.finalAction && !query.bell && owns(query, 'the-ninth-bell')) multipliers.push({ label: RELIC_DEFS['the-ninth-bell'].name, factor: 4, relic: 'the-ninth-bell' });
  if (!query.firstMillScored && owns(query, 'opening-move')) multipliers.push({ label: RELIC_DEFS['opening-move'].name, factor: 3, relic: 'opening-move' });
  if (color === 'trinity' && owns(query, 'trinity') && !query.relicsSpent?.includes('trinity')) multipliers.push({ label: RELIC_DEFS['trinity'].name, factor: 3, relic: 'trinity' });
  if (reformed && owns(query, 'ouroboros')) multipliers.push({ label: RELIC_DEFS['ouroboros'].name, factor: 2, relic: 'ouroboros' });
  if (formation === 'double' && owns(query, 'twin-crown')) multipliers.push({ label: RELIC_DEFS['twin-crown'].name, factor: 4, relic: 'twin-crown' });
  if (formation === 'exchange' && owns(query, 'the-changeling')) multipliers.push({ label: RELIC_DEFS['the-changeling'].name, factor: 3, relic: 'the-changeling' });
  if (formation === 'bridge' && owns(query, 'the-keystone')) multipliers.push({ label: RELIC_DEFS['the-keystone'].name, factor: 4, relic: 'the-keystone' });
  if (formation === 'linked' && owns(query, 'the-golden-chain')) multipliers.push({ label: RELIC_DEFS['the-golden-chain'].name, factor: 3, relic: 'the-golden-chain' });
  if (formation === 'simple' && owns(query, 'the-plumb-line')) multipliers.push({ label: RELIC_DEFS['the-plumb-line'].name, factor: 2, relic: 'the-plumb-line' });
  if (owns(query, 'the-stylite') && line.some(pos => {
    const stone = stoneAt(query, pos);
    return stone && !stone.spectral && (query.tenure?.[pos] ?? 0) >= STYLITE_ACTIONS;
  })) multipliers.push({ label: RELIC_DEFS['the-stylite'].name, factor: 2, relic: 'the-stylite' });
  // A ghost or a reflection has no nature: it is no plain Stone.
  if (owns(query, 'the-plain-habit') && plainTrio(stones)
      && stones.every(stone => !enhancementsOf(stone).length)) {
    multipliers.push({ label: RELIC_DEFS['the-plain-habit'].name, factor: 2, relic: 'the-plain-habit' });
  }
  if (owns(query, 'the-illuminated-page')
      && stones.reduce((sum, stone) => sum + enhancementsOf(stone).length, 0) >= ILLUMINATED_CUTS) {
    multipliers.push({ label: RELIC_DEFS['the-illuminated-page'].name, factor: 3, relic: 'the-illuminated-page' });
  }
  if (query.bagCount === 0 && owns(query, 'the-drained-flask')) {
    multipliers.push({ label: RELIC_DEFS['the-drained-flask'].name, factor: 3, relic: 'the-drained-flask' });
  }
  if (owns(query, 'the-tarocchi') && ORDINARY_COLORS.every(hue => query.hand?.some(stone => matchesHandColor(stone, hue)))) {
    multipliers.push({ label: RELIC_DEFS['the-tarocchi'].name, factor: 2, relic: 'the-tarocchi' });
  }
  if (owns(query, 'the-touchstone') && stones.some(stone => baseOf(query, stone) >= TOUCHSTONE_BASE)) {
    multipliers.push({ label: RELIC_DEFS['the-touchstone'].name, factor: 2, relic: 'the-touchstone' });
  }
  if (reflected && owns(query, 'the-tripod')) multipliers.push({ label: RELIC_DEFS['the-tripod'].name, factor: 3, relic: 'the-tripod' });
  if (owns(query, 'brotherhood') && threeStones(stones) && stones.some((stone) => enhancementsOf(stone).length > 0) && sharesInscription(stones)) {
    multipliers.push({ label: RELIC_DEFS['brotherhood'].name, factor: 3, relic: 'brotherhood' });
  }
  if (owns(query, 'communion') && threeStones(stones)
      && new Set(stones.map(stone => stoneSignature(stone, true))).size === 3) {
    multipliers.push({ label: RELIC_DEFS.communion.name, factor: 2, relic: 'communion' });
  }
  if (occupied <= 5 && owns(query, 'empty-throne')) multipliers.push({ label: RELIC_DEFS['empty-throne'].name, factor: 3, relic: 'empty-throne' });
  if (solitary && owns(query, 'isolation')) multipliers.push({ label: RELIC_DEFS['isolation'].name, factor: 2, relic: 'isolation' });
  if (reformed && owns(query, 'the-second-draft')) {
    const previousCast = query.cast?.[lineCastIndex(query, line)] ?? '';
    // A stone that did not stand there last time: an empty seat with two of the old stones has none.
    const before = new Set(previousCast.split(','));
    if (previousCast && stones.some((stone) => !before.has(stone.id))) multipliers.push({ label: RELIC_DEFS['the-second-draft'].name, factor: 3, relic: 'the-second-draft' });
  }
  // Ghosts and reflections have no nature, even though intrinsicOf defaults to Stone.
  if (owns(query, 'the-menagerie') && threeStones(stones) &&
      new Set(stones.map(stone => intrinsicOf(stone))).size === 3) {
    multipliers.push({ label: RELIC_DEFS['the-menagerie'].name, factor: 3, relic: 'the-menagerie' });
  }
  const wildCount = wilds.filter(Boolean).length;
  if (wildCount > 0 && owns(query, 'alchemists-eye')) multipliers.push({ label: RELIC_DEFS['alchemists-eye'].name, factor: 2, relic: 'alchemists-eye' });
  if (wildCount > 0 && owns(query, 'the-wild-court')) {
    const factor = wildCount >= 2 ? 4 : 2;
    multipliers.push({ label: RELIC_DEFS['the-wild-court'].name, factor, relic: 'the-wild-court' });
  }
  if (query.lastAction && query.action !== 'event' && query.lastAction !== query.action && owns(query, 'the-pendulum')) {
    multipliers.push({ label: RELIC_DEFS['the-pendulum'].name, factor: 3, relic: 'the-pendulum' });
  }
  if (collectionSize <= 10 && owns(query, 'small-fortune')) multipliers.push({ label: RELIC_DEFS['small-fortune'].name, factor: 2, relic: 'small-fortune' });
  if (query.action === 'move' && query.flying && owns(query, 'the-winged-sandals')) {
    multipliers.push({ label: RELIC_DEFS['the-winged-sandals'].name, factor: 2, relic: 'the-winged-sandals' });
  }
  if ((query.money ?? 0) >= THRESHOLDS.crownless && owns(query, 'crownless-fortune')) {
    multipliers.push({ label: RELIC_DEFS['crownless-fortune'].name, factor: 2, relic: 'crownless-fortune' });
  }
  if (collectionSize >= THRESHOLDS.hoarder && owns(query, 'the-hoarder')) {
    multipliers.push({ label: RELIC_DEFS['the-hoarder'].name, factor: 2, relic: 'the-hoarder' });
  }
  if (isOrdinaryColor(color) && owns(query, 'monochrome') && collectionOf(query).filter((stone) => stone.color === color).length >= THRESHOLDS.monochrome) {
    multipliers.push({ label: RELIC_DEFS['monochrome'].name, factor: 2, relic: 'monochrome' });
  }
  return multipliers;
}

function lineCastIndex(query: ScoreQuery, line: readonly number[]): number {
  const geometry = geo(query);
  return geometry.mills.findIndex((mill) => mill.length === line.length && mill.every((pos, index) => pos === line[index]));
}

/** Collect before paying so a shared donor is spent once, independent of line order. */
function forgeTransfers(query: ScoreQuery, mills: MillBreakdown[], geometry: BoardGeometry, base: (stone: Stone) => number) {
  const donors = new Map<number, Set<number>>();
  for (const mill of mills) {
    if (query.previousCompleted.includes(mill.millId)) continue;
    const real = geometry.mills[mill.millId].filter(pos => {
      const stone = query.board[pos];
      return stone && !stone.spectral && !stone.borrowed && !dormantAt(query, pos);
    });
    const anvils = real.filter(pos => activeMarksAt(query, pos).includes('forge'));
    if (!anvils.length) continue;
    for (const pos of real) {
      if (anvils.includes(pos) || base(query.board[pos]!) <= 1) continue;
      const receivers = donors.get(pos) ?? new Set<number>();
      for (const receiver of anvils) receivers.add(receiver);
      donors.set(pos, receivers);
    }
  }
  const changes = new Map<number, number>();
  for (const [pos, receivers] of donors) {
    const value = base(query.board[pos]!) - 1;
    changes.set(pos, -value);
    [...receivers].sort((a,b) => a-b).forEach((receiver, i) => {
      const share = Math.floor(value / receivers.size) + Number(i < value % receivers.size);
      if (share) changes.set(receiver, (changes.get(receiver) ?? 0) + share);
    });
  }
  return [...changes].map(([position, amount]) => ({ position, amount, stoneId: query.board[position]!.id }));
}

/** Only a pulse from one of these lines receives The Monochord's multiplier. */
export function monochordApplies(mill: MillBreakdown): boolean {
  return mill.formation === 'double' || linksStanding(mill);
}

function resolveResonance(
  query: ScoreQuery,
  mills: readonly MillBreakdown[],
  formed: readonly number[],
  previous: ReadonlySet<number>,
  geometry: BoardGeometry,
  relics: Set<RelicId>,
  money: MoneyGain[],
): ResonanceAward[] {
  if (sup(query).resonance) return [];
  const echo = owns(query, 'ouroboric-echo');
  const harmonic = owns(query, 'harmonic-crown');
  // The Painted Span: retention rises with the ordinary colors among the board's completed mills.
  const colors = new Set(formed.map((id) => lineColor(query, id, geometry)).filter(isOrdinaryColor));
  const bridge = owns(query, 'chromatic-bridge') ? 30 * colors.size * relicCount(query, 'chromatic-bridge') : 0;
  const wire = wireRetention(formed.length, relicCount(query, 'resonant-wire'));
  // A line that stood before may score again directly when an event names it. Having scored once in
  // this action, it receives no resonance as well; the pulse still passes through it.
  const direct = new Set(mills.map((mill) => mill.millId));
  const receivers = new Set([...previous].filter((id) => !direct.has(id)));
  const recipients = new Map<number, ResonanceAward>();
  for (const source of mills) {
    // A Bridge always joins the standing structure, and an Exchange may: both crown as a Linked Mill did.
    const crown = harmonic && monochordApplies(source);
    const pulse = sourcePulse(source, echo ? relicCount(query, 'ouroboric-echo') : 0, crown ? relicCount(query, 'harmonic-crown') : 0);
    const retention = globalRetention(query, source.formation) + bridge + wire;
    const reached = pulse ? propagate(query, source.millId, pulse, retention, formed, receivers, geometry) : [];
    // A Bell sends one independent pulse. It never feeds the graph back into itself.
    const bell = geometry.mills[source.millId].find(pos => activeMarksAt(query, pos).includes('bell') && !query.challenge?.insulated?.includes(pos));
    if (bell != null && !previous.has(source.millId)) {
      const full = toBig(source.exact ?? source.total) / (sup(query).waning ? 2n : 1n);
      for (const millId of formed) {
        if (!receivers.has(millId) || full <= 0n) continue;
        const half = isCrooked(geometry, millId) ? 'the-crooked-rule' : query.seats?.includes(millId) ? 'the-empty-seat' : undefined;
        const value = pack(half ? halve(full) : full);
        reached.push({
          millId, sourceId: source.millId, distance: 1, path: [source.millId, millId],
          points: value.n, exact: value.exact, position: bell, retention: sup(query).waning ? 50 : 100, bell: true,
          color: lineColor(query, millId, geometry) ?? 'red', half, conductor: false,
          seal: false, amethyst: false, road: 0,
        });
      }
    }
    for (const award of reached) {
      const current = recipients.get(award.millId);
      const incoming = toBig(award.exact ?? award.points);
      const held = current ? toBig(current.exact ?? current.points) : -1n;
      if (!current || incoming > held || (incoming === held && award.sourceId < current.sourceId)) recipients.set(award.millId, award);
    }
  }
  const awards = [...recipients.values()].sort((a, b) => a.distance - b.distance || a.millId - b.millId);
  // Only winning graph pulses use retention relics under The Closed Eye.
  const graph = awards.filter(award => !award.bell);
  if (graph.some(award => award.thread)) relics.add('the-invisible-thread');
  if (graph.length && bridge > 0) relics.add('chromatic-bridge');
  if (harmonic && graph.some(award => mills.some(m => m.millId === award.sourceId && monochordApplies(m)))) {
    relics.add('harmonic-crown');
  }
  // Only the winning pulse pays. The Long Road uses the actual received share,
  // after any halving, without increasing the outgoing pulse or the Harmonica.
  const roads = relicCount(query, 'the-long-road');
  for (const award of awards) {
    if (roads) {
      const minimum = 60n * BigInt(award.distance);
      const scaled = toBig(award.exact ?? award.points) * BigInt(30 * Math.min(3, award.distance)) / 100n;
      const bonus = (scaled > minimum ? scaled : minimum) * BigInt(roads);
      award.road = publish(bonus);
      if (bonus > BigInt(Number.MAX_SAFE_INTEGER)) award.roadExact = String(bonus);
    }
    for (const position of geometry.mills[award.millId]) {
      const stone = query.board[position];
      if (!stone || dormantAt(query, position) || !cut(query, stone, 'topaz')) continue;
      money.push({ source: 'Topaz', amount: 2 * award.distance * copies(enhancementsOf(stone), 'topaz'), stoneId: stone.id, position });
    }
  }
  return awards;
}

function sourcePulse(source: MillBreakdown, echo: number, crown: number): bigint | null {
  if (source.reformed && !echo) return null;
  let pulse = toBig(source.exact ?? source.total);
  if (source.reformed) pulse *= 2n ** BigInt(echo);
  if (crown && pulse > 0n) pulse *= 3n ** BigInt(crown);
  return pulse > 0n ? pulse : null;
}

export function wireRetention(standing: number, count: number): number {
  return Math.min(30, 15 * Math.max(0, standing - 1)) * count;
}

function globalRetention(query: ScoreQuery, formation: FormationId): number {
  // Each level of the formation's effective mastery keeps five more points of the pulse.
  const level = sup(query).formations === 'forgotten' ? 1 : masteryLevel(query, formation);
  let retention = standardRetention(level);
  if (query.treasures?.includes('cathedral')) retention = Math.max(100,retention);
  if (owns(query, 'perpetuity')) retention = Math.max(retention, 125);
  if (owns(query, 'amplifier')) retention += 40 * relicCount(query, 'amplifier');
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
  const neighbors = millNeighbors(query, formed, geometry);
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
    aqueduct?: boolean;
    thread: boolean;
  }
  const arrival = new Map<number, Arrival>();
  const nodes = [...distance.keys()]
    .filter((id) => id !== sourceId)
    .sort((a, b) => (distance.get(a) ?? 0) - (distance.get(b) ?? 0) || a - b);
  for (const node of nodes) {
    const depth = distance.get(node) ?? 0;
    let best: Arrival | null = null;
    // A Weir makes the graph directed. Walk incoming edges when comparing paths.
    const previousNodes = formed.filter(id => distance.get(id) === depth - 1 && neighbors.get(id)?.includes(node));
    for (const from of previousNodes) {
      const incoming = from === sourceId ? pulse : arrival.get(from)?.points;
      if (incoming == null || incoming <= 0n) continue;
      const hop = transmit(query, incoming, from, node, retention, geometry, formed.length);
      if (hop.points <= 0n) continue;
      if (!best || hop.points > best.points || (hop.points === best.points && from < best.from)) best = { ...hop, from };
    }
    if (best) arrival.set(node, best);
  }

  const awards: ResonanceAward[] = [];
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
    // A crooked or empty-seat mill scores half, and that includes what it scores by resonance. The pulse
    // it passes on is not halved: only its own award.
    const half = isCrooked(geometry, millId) ? 'the-crooked-rule' as const : (query.seats ?? []).includes(millId) ? 'the-empty-seat' as const : null;
    const packed = pack(half ? halve(hop.points) : hop.points);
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
      road: 0,
      color,
      ...(hop.aqueduct ? { aqueduct: true } : {}),
      ...(hop.thread ? { thread: true } : {}),
      ...(half ? { half } : {}),
    });
  }
  return awards;
}

/** The points two lines share that hold a stone, or any shared point when no empty seat stands. */
function sharedPoints(query: ScoreQuery, a: number, b: number, geometry: BoardGeometry): number[] {
  const seats = query.seats ?? [];
  const seat = seats.includes(a) || seats.includes(b);
  return geometry.mills[a].filter((pos) => geometry.mills[b].includes(pos) && !(seat && query.board[pos] == null));
}

// A channel connects two occupied, active endpoints. It changes only the pulse graph.
function aqueductEnd(query: ScoreQuery, from: number, to: number, geometry: BoardGeometry): number | undefined {
  if (!query.aqueducts?.length) return;
  const live = (pos: number) => query.board[pos] && !query.challenge?.insulated?.includes(pos)
    && activeMarksAt(query, pos).includes('aqueduct');
  for (const [a, b] of query.aqueducts) {
    if (!live(a) || !live(b)) continue;
    if (geometry.mills[from].includes(a) && geometry.mills[to].includes(b)) return b;
    if (geometry.mills[from].includes(b) && geometry.mills[to].includes(a)) return a;
  }
}

function conducts(query: ScoreQuery, pos: number, to: number): boolean {
  return !query.challenge?.insulated?.includes(pos)
    && !query.challenge?.weir?.some(w => w.pos === pos && w.to !== to);
}

/**
 * Lines pass resonance through a shared uninsulated stone or an active Aqueduct. The
 * Invisible Thread also joins standing mills of the same ordinary color that share none, unless either
 * runs through an insulated point. It joins them for resonance only.
 */
function millNeighbors(query: ScoreQuery, formed: readonly number[], geometry: BoardGeometry): Map<number, number[]> {
  const insulated = query.challenge?.insulated ?? [];
  const thread = owns(query, 'the-invisible-thread');
  const colors = new Map(thread ? formed.map((id) => [id, lineColor(query, id, geometry)] as const) : []);
  const threaded = (id: number) => isOrdinaryColor(colors.get(id) ?? null) && !geometry.mills[id].some((pos) => insulated.includes(pos));
  const neighbors = new Map<number, number[]>();
  for (const id of formed) neighbors.set(id, []);
  for (let i = 0; i < formed.length; i++) {
    for (let j = i + 1; j < formed.length; j++) {
      const a = formed[i];
      const b = formed[j];
      const shared = sharedPoints(query, a, b, geometry);
      const bypass = aqueductEnd(query, a, b, geometry) != null
        || (thread && shared.length === 0 && threaded(a) && threaded(b) && colors.get(a) === colors.get(b));
      if (bypass || shared.some(p => conducts(query, p, b))) neighbors.get(a)?.push(b);
      if (bypass || shared.some(p => conducts(query, p, a))) neighbors.get(b)?.push(a);
    }
  }
  for (const list of neighbors.values()) list.sort((a, b) => a - b);
  return neighbors;
}

// For inspection, use the very same graph as a pulse. A shared stone is
// an ordinary junction, even when the two mills have the same color.
export function threadPairs(raw: ScoreQuery, formed: readonly number[]): [number, number][] {
  const plain = effectiveQuery(raw);
  if (sup(plain).resonance || !owns(plain, 'the-invisible-thread')) return [];
  const geometry = geo(plain);
  const seats = formed.filter(id => geometry.mills[id].some(pos => !plain.board[pos]));
  const query = seats.length ? { ...plain, seats } : plain;
  const pairs: [number, number][] = [];
  for (const [a, neighbors] of millNeighbors(query, formed, geometry)) {
    for (const b of neighbors) {
      if (a < b && !sharedPoints(query, a, b, geometry).length && aqueductEnd(query, a, b, geometry) == null) pairs.push([a, b]);
    }
  }
  return pairs;
}

function transmit(
  query: ScoreQuery,
  incoming: bigint,
  from: number,
  to: number,
  retention: number,
  geometry: BoardGeometry,
  standing: number,
): { points: bigint; retention: number; position: number; conductor: boolean; seal: boolean; amethyst: boolean; thread: boolean; aqueduct?: boolean } {
  const junctions = sharedPoints(query, from, to, geometry).filter(pos => conducts(query, pos, to)).sort((a, b) => a - b);
  // Neither a channel nor a thread has a shared stone for a junction bonus.
  if (junctions.length === 0) {
    const end = aqueductEnd(query, from, to, geometry);
    const waning = sup(query).waning;
    return {
      points: (incoming * BigInt(retention)) / (waning ? 200n : 100n),
      retention: waning ? Math.floor(retention / 2) : retention,
      position: end ?? geometry.mills[to].find((pos) => query.board[pos]) ?? geometry.mills[to][0],
      conductor: false,
      seal: false,
      amethyst: false,
      thread: end == null,
      ...(end != null ? { aqueduct: true } : {}),
    };
  }
  // Two crooked lines may share two points. The pulse crosses at the one that carries it furthest, the
  // lower point when both carry it alike, so it does not matter which of the two lines sends it.
  let best: ReturnType<typeof transmit> | null = null;
  for (const position of junctions) {
    const marks = marksAt(query, position);
    const conductor = !dormantAt(query, position) && marks.includes('conductor');
    const seal = !dormantAt(query, position) && marks.includes('amplifying-seal');
    const stone = query.board[position];
    const amethyst = !!stone && !dormantAt(query, position) && cut(query, stone, 'amethyst');
    const used = retention + (conductor ? 30 : 0) + (amethyst ? 50 * copies(enhancementsOf(stone), 'amethyst') : 0);
    // The Waning Moon halves retention after every bonus to it, Rosenkreutz's Lamp included. Flat additions stay.
    const waning = sup(query).waning;
    const retained = (incoming * BigInt(used)) / (waning ? 200n : 100n);
    const swell = seal ? ((standing >= 3 ? 120n : 60n) + retained / 10n) * BigInt(copies(marks, 'amplifying-seal')) : 0n;
    const points = retained + swell;
    if (best && points <= best.points) continue;
    best = {
      points,
      retention: waning ? Math.floor(used / 2) : used,
      position,
      conductor,
      seal,
      amethyst,
      thread: false,
    };
  }
  return best!;
}

function aftershockValue(query: ScoreQuery, resonance: readonly ResonanceAward[]): bigint {
  if (!owns(query, 'aftershock') || resonance.length === 0) return 0n;
  const farthest = resonance.reduce((best, award) => {
    if (award.distance > best.distance) return award;
    if (award.distance === best.distance && award.millId < best.millId) return award;
    return best;
  });
  return toBig(farthest.exact ?? farthest.points) * 2n * BigInt(relicCount(query, 'aftershock'));
}

export const RETURNING_NOTE_FACTOR = 5;

function returningNote(
  query: ScoreQuery,
  host: ResonanceAward,
  formation: FormationId,
  geometry: BoardGeometry,
  formed: ReadonlySet<number>,
  bonuses: FlatBonus[],
  relics: Set<RelicId>,
  money: MoneyGain[],
  rubyMap: Map<string, number>,
  innateMap: Map<string, number>,
  sparks: Spark[],
  removed: string[],
  shattering: Set<string>,
): StonePart | null {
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
  const resolved = abilityOf(query, chosen.stone, previous, next);
  const scorer = scoringStone(query, chosen.stone, previous, next, resolved, relics);
  // A Note can be the only scoring of this stone. Share the pending shatter
  // with direct mills and other replays, including cuts lent by Hall of Mirrors.
  if (cut(query, scorer, 'unstable')) shattering.add(scorer.id);
  const lent = scorer.baseValue !== chosen.stone.baseValue;
  const context: Contribution = {
    ability: resolved.ability,
    copied: resolved.copied,
    lent,
    engravings: false,
    standing: true,
    double: false,
    formed,
    voids: stones.filter((stone) => intrinsicOf(stone) === 'void').length,
    retrigger: true,
    source: 'direct',
    lethal: false,
    millId: host.millId,
    color: host.color,
    formation,
    alone: ![...formed].some(id => id !== host.millId && touches(query, host.millId, id)),
    prodigies: prodigyIds(query),
  };
  const played = contribute(query, scorer, chosen.position, stones, context, []);
  if (!played.part.notes.includes('Scores again')) played.part.notes.push('Scores again');
  const note = pack(BigInt(RETURNING_NOTE_FACTOR) * toBig(played.part.exact));
  bonuses.push({ label: RELIC_DEFS['the-returning-note'].name, amount: note.n, exact: note.exact, relic: 'the-returning-note' });
  relics.add('the-returning-note');
  for (const id of played.relics) relics.add(id);
  money.push(...played.money);
  addGain(rubyMap, chosen.stone.id, played.growth);
  addGain(innateMap, chosen.stone.id, played.innate);
  sparks.push({ stoneId: chosen.stone.id, position: chosen.position });
  if (resolved.ability === 'ember') {
    // An Ember burns three times in all, here as in a mill, and then burns out.
    let part = played.part;
    for (let burn = 0; burn < EMBER_AGAIN; burn++) {
      const again = contribute(query, scorer, chosen.position, stones, context, []);
      again.part.notes.unshift('Ember again');
      const both = pack(toBig(bonuses[bonuses.length - 1].exact) + BigInt(RETURNING_NOTE_FACTOR) * toBig(again.part.exact));
      bonuses[bonuses.length - 1] = { ...bonuses[bonuses.length - 1], amount: both.n, exact: both.exact };
      for (const id of again.relics) relics.add(id);
      money.push(...again.money);
      addGain(rubyMap, chosen.stone.id, again.growth);
      addGain(innateMap, chosen.stone.id, again.innate);
      sparks.push({ stoneId: chosen.stone.id, position: chosen.position });
      const sum = pack(toBig(part.exact ?? part.amount) + toBig(again.part.exact ?? again.part.amount));
      part = { ...part, amount: sum.n, exact: sum.exact, notes: [...part.notes, ...again.part.notes] };
    }
    if (!removed.includes(chosen.stone.id)) removed.push(chosen.stone.id);
    return part;
  }
  return played.part;
}

function spectrumPact(query: ScoreQuery, achievements: readonly BoardAchievement[], relics: Set<RelicId>): DirectFormation | null {
  if (!owns(query, 'threefold-pact') || !achievements.some((award) => award.id === 'spectrum')) return null;
  let best: DirectFormation = PACT_FORMATIONS[0];
  for (const id of PACT_FORMATIONS) {
    if (ownedLevel(query, id) < ownedLevel(query, best)) best = id;
  }
  relics.add('threefold-pact');
  return best;
}

/** Each real Amber still on the board grows once after a Measure action, even on a miss. */
export function amberGrowth(query: ScoreQuery, ashes: readonly string[] = [], returned: readonly string[] = []): RubyGain[] {
  if (query.offClock || query.action === 'event') return [];
  const gains: RubyGain[] = [];
  for (let pos = 0; pos < query.board.length; pos++) {
    const stone = query.board[pos];
    if (!stone || query.challenge?.closed?.includes(pos) || !cut(query, stone, 'amber') || dormantAt(query, pos)) continue;
    if (ashes.includes(stone.id) || returned.includes(stone.id)) continue;
    gains.push({ stoneId: stone.id, amount: 2 * copies(enhancementsOf(stone), 'amber'), label: STONE_DEFS.amber.name });
  }
  return gains;
}

function splitRemoval(
  query: ScoreQuery,
  pending: readonly string[],
  burnt: ReadonlySet<string>,
  shattering: ReadonlySet<string>,
) {
  const sanctuary = (query.sanctuary ?? query.board.map(() => false)).slice();
  let secondLife = query.secondLife ?? 0;
  const removed: string[] = [];
  const spared: string[] = [];
  const returned: string[] = [];
  for (const id of pending) {
    // Sanctuary and The Rekindling protect against temporary removal only.
    if (shattering.has(id)) {
      removed.push(id);
      continue;
    }
    const position = query.board.findIndex((stone) => stone?.id === id);
    const stone = position >= 0 ? query.board[position] : null;
    if (position >= 0 && activeMarksAt(query, position).includes('sanctuary')) {
      sanctuary[position] = true;
      spared.push(id);
      continue;
    }
    if (secondLife < 2 * relicCount(query, 'second-life') && burnt.has(id) && owns(query, 'second-life') && stone && intrinsicOf(stone) === 'ember') {
      secondLife++;
      returned.push(id);
      continue;
    }
    removed.push(id);
  }
  return { removed, spared, returned, sanctuary, secondLife };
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
    for (const position of geometry.mills[mill.millId]) {
      if (query.board[position]) reservoir[position] = (reservoir[position] ?? 0) + 1;
    }
  }
  const seal = (query.seal ?? query.board.map(() => null)).slice();
  for (const mill of [...mills].sort((a, b) => a.millId - b.millId)) {
    if (!isOrdinaryColor(mill.color)) continue;
    for (const position of geometry.mills[mill.millId]) if (query.board[position]) seal[position] = mill.color;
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
    crucibleMap.set(spark.stoneId, (crucibleMap.get(spark.stoneId) ?? 0) + 8);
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
    // An event is neither a placement nor a slide: the last kind of scoring action stands.
    scoringAction: mills.length > 0 && query.action !== 'event' ? query.action : (query.lastAction ?? null),
    reservoir,
    seal,
    sanctuary: split.sanctuary,
    secondLife: split.secondLife,
    bell,
  };
}
