export type OrdinaryColor = 'red' | 'blue' | 'green';
export type Color = OrdinaryColor | 'prismatic';

export type IntrinsicId = 'stone' | 'gold' | 'ruby' | 'ember' | 'mirror' | 'crown' | 'void' | 'eternal';

export type Rarity = 'common' | 'uncommon' | 'rare' | 'legendary';

export type BoardId = 'classic' | 'weaver' | 'nexus' | 'labyrinth' | 'ascetic' | 'fractured';

export type InstrumentId = 'astrolabe' | 'carillon' | 'balance' | 'automaton' | 'prism' | 'reckoner';

/** Round counters and the Reckoner's permanent score. Wild ids are temporary and never copied onto a stone. */
export interface InstrumentState {
  discovery: number;
  chimes: number;
  placements: number;
  wilds: string[];
  knowledge: number;
  roundKnowledge: number;
  known: FormationId[];
}

export interface InstrumentPulse {
  bonus: number;
  label: string;
  mills: number[];
  note: string;
  discovery: number;
  chimes: number;
}

export type StoneType =
  | 'ordinary'
  | 'golden'
  | 'ruby'
  | 'mercury'
  | 'crown'
  | 'emerald'
  | 'sapphire'
  | 'prism'
  | 'amethyst'
  | 'onyx'
  | 'quartz'
  | 'opal'
  | 'amber'
  | 'jasper'
  | 'topaz'
  | 'obsidian';

export type EngravingId =
  | 'empowered'
  | 'gilded'
  | 'royal'
  | 'prismatic'
  | 'infusion'
  | 'momentum'
  | 'foundation'
  | 'discovery'
  | 'conductor'
  | 'amplifying-seal'
  | 'echo'
  | 'sanctuary'
  | 'convergence'
  | 'reservoir'
  | 'anchor'
  | 'lens'
  | 'chromatic-seal'
  | 'keystone'
  | 'palimpsest'
  | 'crucible';

export type RelicId =
  | 'ouroboros'
  | 'twin-crown'
  | 'architects-seal'
  | 'opening-move'
  | 'traveler'
  | 'brotherhood'
  | 'communion'
  | 'empty-throne'
  | 'merchants-coin'
  | 'alchemists-eye'
  | 'hourglass'
  | 'master-mason'
  | 'perpetuity'
  | 'amplifier'
  | 'isolation'
  | 'aftershock'
  | 'ouroboric-echo'
  | 'the-hermit'
  | 'first-principles'
  | 'the-grand-design'
  | 'the-ninth-bell'
  | 'the-rosetta-stone'
  | 'the-second-draft'
  | 'crown-of-rings'
  | 'threefold-pact'
  | 'the-menagerie'
  | 'the-unremarkable'
  | 'second-life'
  | 'hall-of-mirrors'
  | 'gilded-lineage'
  | 'redoubled'
  | 'the-last-word'
  | 'the-inheritance'
  | 'the-collectors-eye'
  | 'the-unadorned'
  | 'the-single-cut'
  | 'the-lapidary'
  | 'the-prodigy'
  | 'sympathetic-cut'
  | 'chromatic-bridge'
  | 'ancient-foundation'
  | 'the-junction'
  | 'the-chisel'
  | 'the-long-road'
  | 'harmonic-crown'
  | 'the-returning-note'
  | 'the-collector'
  | 'crownless-fortune'
  | 'the-bargain'
  | 'small-fortune'
  | 'the-hoarder'
  | 'the-dividend'
  | 'the-mint'
  | 'trinity'
  | 'monochrome'
  | 'the-wild-court'
  | 'the-pendulum'
  | 'the-accompanist'
  | 'the-unplayed'
  | 'the-colorless-crown';

/** The color a mill is allowed to claim. Trinity is a mill identity, not a stone color. */
export type MillColor = OrdinaryColor | 'trinity';

export type FormationId =
  | 'simple'
  | 'double'
  | 'linked'
  | 'restoration'
  | 'spectrum'
  | 'perfect-ring';

export type ServiceId = 'carve' | 'cull' | 'dye' | 'replicate' | 'polish';

export type DirectFormation = 'simple' | 'double' | 'linked' | 'restoration';

export type Phase = 'playing' | 'shop' | 'victory' | 'defeat';

/* ───────────── Omens and Afflictions ───────────── */

export type OmenTier = 'lesser' | 'greater' | 'final';

export type OmenId =
  | 'short-measure'
  | 'missing-points'
  | 'empty-hand'
  | 'severance'
  | 'fading'
  | 'stillness'
  | 'waning'
  | 'pale-stone'
  | 'dimmed-instrument'
  | 'broken-serpent'
  | 'great-silence'
  | 'erasure'
  | 'closed-eye'
  | 'fixed-form'
  | 'false-geometry'
  | 'unison'
  | 'broken-circle'
  | 'division'
  | 'extinguished'
  | 'black-sun'
  | 'hollow'
  | 'unwritten'
  | 'great-forgetting'
  | 'vanishing'
  | 'ninth-seal'
  | 'unchanging'
  | 'eclipse'
  | 'dissonance'
  | 'alchemists-folly';

export type AfflictionKind = 'sealed' | 'severance' | 'dormant' | 'binding' | 'insulated' | 'fracture' | 'seal' | 'unstable';

export type SealKind = 'crimson' | 'azure' | 'jade' | 'harmonic' | 'royal' | 'ancient' | 'celestial' | 'resonant';

/** How hard a physical challenge is. `final` is the Final Omen's budget; `endless` grows with the Measure. */
export type Severity = 'minor' | 'moderate' | 'severe' | 'final' | 'endless';

/**
 * What the Omens of a Measure switch off. Every flag suppresses; nothing here is ever deleted from
 * the practitioner's collection, relics, engravings or mastery.
 */
export interface Suppression {
  /** The Black Sun: no innate ability fires. Identity is unchanged. */
  innate: boolean;
  /** The Pale Stone: this one innate type is silent. */
  pale: IntrinsicId | null;
  /** The Erasure, The Alchemist's Folly: acquired inscriptions do nothing. Ownership is unchanged. */
  inscriptions: boolean;
  /** The Hollow: every relic is silent. */
  relics: boolean;
  /** The Unwritten: every engraving is silent. */
  engravings: boolean;
  /** The Closed Eye and The Dissonance close the instrument; The Dimmed Instrument halves it. */
  instrument: 'closed' | 'dimmed' | null;
  /** The Great Silence, The Dissonance. */
  resonance: boolean;
  /** The Waning: resonance retention is halved after every bonus. */
  waning: boolean;
  /** The Extinguished, The Dissonance: no explicit additional stone activation. */
  retriggers: boolean;
  /** The Great Forgetting removes every formation bonus; The False Geometry treats mastery as level 1. */
  formations: 'forgotten' | 'level-one' | null;
  /** The Unison: Spectrum is not a scoring event. */
  spectrum: boolean;
  /** The Broken Circle: a Perfect Ring is not a scoring event. */
  ring: boolean;
  /** The Broken Serpent, The Unchanging: each line scores directly once this Measure. */
  once: boolean;
  /** The Fixed Form, The Unchanging: no voluntary movement. */
  fixed: boolean;
  /** The Division: only the best newly completed line of an action scores. */
  division: boolean;
  /** The Eclipse: individual stone multipliers count as ×1. */
  eclipse: boolean;
  /** The Alchemist's Folly: the base value every stone scores with. Stored values are untouched. */
  base: number | null;
  /** The Fading: restored lines score half. */
  fading: boolean;
  /** The Stillness: lines completed by a move score half. */
  stillness: boolean;
  /** The Vanishing: every directly scored line seals a vacant point. */
  vanishing: boolean;
  /** Added to the Measure's starting actions. */
  actions: number;
  /** Added to the hand size. */
  hand: number;
}

/** A Conditional Seal on one point. It opens by itself when its condition is met. */
export interface SealPoint {
  pos: number;
  kind: SealKind;
  open: boolean;
}

/** What the generator measured about a physical configuration. Recorded for testing and the debug panel. */
export interface ChallengeReport {
  /** Points the budget asked for. */
  budget: number;
  /** Points actually affected at the start of the Measure. */
  positions: number;
  connections: number;
  totalMills: number;
  /** Lines whose three points are all open at the start. */
  usableMills: number;
  /** Lines that can be opened by meeting every Seal's condition. */
  reachableMills: number;
  /** Squares whose four sides are usable at the start. */
  rings: number;
  openPositions: number;
  /** The largest group of open points joined by unsevered connections. */
  largestRegion: number;
  /** Affected points that sit on two or more lines. */
  junctions: number;
  /** Draws tried before one passed validation. */
  attempts: number;
  /** The budget had to be reduced to find a valid configuration. */
  reduced: boolean;
}

/**
 * The temporary overlay for one Measure. It never changes the board's own geometry, its engravings,
 * or any stored value: position, connection and line ids stay as they are, and the whole overlay is
 * thrown away when the Measure ends.
 */
export interface MeasureChallenge {
  round: number;
  kind: 'clear' | 'affliction' | 'omen';
  tier: OmenTier | null;
  severity: Severity | null;
  omens: OmenId[];
  /** The innate type The Pale Stone silences, when it is active. */
  pale: IntrinsicId | null;
  /** The Affliction kinds present, in the order they were generated. */
  afflictions: AfflictionKind[];
  sealed: number[];
  severed: [number, number][];
  dormant: number[];
  bound: number[];
  insulated: number[];
  fracture: number[];
  seals: SealPoint[];
  unstable: number[];
  /** Fracture points a stone has scored on. Each seals once it is vacant. */
  cracked: number[];
  /** Points The Vanishing has sealed, in order. */
  vanished: number[];
  /** Completed player actions this Measure. Instability turns on every third. */
  steps: number;
  /** The Measure's own stream for dynamic events. Previews never draw on it. */
  rng: Rng;
  report: ChallengeReport;
}

/** Everything an Attempt knows about its Omens. */
export interface ChallengeState {
  /** Off only for fixtures and the debug panel's plain Attempts. */
  enabled: boolean;
  /** The Lesser, Greater and Final Omens, drawn when the Attempt is created. */
  schedule: OmenId[];
  /** The innate type The Pale Stone would silence, drawn with the schedule. */
  pale: IntrinsicId;
  /** Omen Measures the practitioner has been shown. */
  revealed: number[];
  /** Omen Measures the practitioner has kept. */
  overcome: number[];
  /** Two Omens at once from this Measure onward. Null while the feature is held back. */
  combinedFrom: number | null;
  /** The Measure in play, or the one just kept while the Workshop is open. */
  measure: MeasureChallenge;
  /** The next Measure, prepared when the Workshop opens so it can be inspected. */
  upcoming: MeasureChallenge | null;
  /** The Omen reward paid when the last Measure was kept. */
  lastReward: number;
  /** Extra relic offers in the Workshop now open. */
  extraRelics: number;
}

/**
 * Facts remembered across actions. Scoring reads this snapshot and returns the next one.
 * Counters describe completed actions, so the action being resolved is not included yet.
 */
export interface RoundMemory {
  /** Completed actions the current occupant has already spent on this point. */
  tenure: number[];
  /** Direct mill activations already resolved at this point during the round. */
  reservoir: number[];
  /** Previous ordinary mill color scored through this point. */
  seal: (OrdinaryColor | null)[];
  /** Stone ids, sorted, from the previous time each line scored. */
  cast: string[];
  /** Formation types scored by earlier actions this round. */
  seen: FormationId[];
  secondLife: boolean;
  /** The Ninth Bell has rung this Measure. */
  bell: boolean;
  sanctuary: boolean[];
  echo: boolean[];
  amber: string[];
  /** `${stoneId}:${formation}` keys already paid this round. */
  jasper: string[];
  topaz: string[];
  mint: OrdinaryColor[];
  lastAction: 'place' | 'move' | null;
  accompanist: boolean;
  /** Perfect Rings completed this round, in completion order. */
  rings: number[];
  /** Money actually paid during the current shop visit. */
  spent: number;
  bargain: boolean;
}

export interface Stone {
  id: string;
  color: Color;
  /** Innate type. Stones from older fixtures omit it and are ordinary Stones. */
  intrinsic?: IntrinsicId;
  /** Omitted fixtures are common. Rarity never changes. */
  rarity?: Rarity;
  /** Primary inscription. Ordinary, or the first enhancement cut into the stone. */
  type: StoneType;
  /** Further enhancements stacked on a stone that is already inscribed. */
  enhancements?: StoneType[];
  /** Current base value. Growth, Ruby, and Infusion raise this for the rest of the run. */
  baseValue: number;
}

export interface Rng {
  state: number;
}

export interface ShopStoneOffer {
  type: StoneType;
  sold: boolean;
}

export interface ShopRelicOffer {
  id: RelicId;
  sold: boolean;
}

export interface ShopEngravingOffer {
  id: EngravingId;
  sold: boolean;
}

export interface ShopMasteryOffer {
  id: FormationId;
  sold: boolean;
}

export interface ShopServiceOffer {
  id: ServiceId;
  sold: boolean;
}

export interface ShopStockOffer {
  stone: Stone;
  price: number;
  sold: boolean;
}

export interface Shop {
  stones: ShopStoneOffer[];
  /** Two stones for sale. They are not inscriptions. */
  stock: ShopStockOffer[];
  relics: ShopRelicOffer[];
  engravings: ShopEngravingOffer[];
  mastery: ShopMasteryOffer[];
  /**
   * The workshop's services. A cull is always first, so a stone can be removed on any visit; after
   * it comes one other service, when any has a valid target. Each is done once a visit.
   */
  services: ShopServiceOffer[];
}

export type FormationLevels = Record<FormationId, number>;

export interface GameState {
  seed: number;
  rng: Rng;
  round: number;
  endless: boolean;
  /** Score for the current round. Kept on the shop screen as the round's result. */
  score: number;
  /** Exact round score, including totals past the safe integer range. */
  scoreExact: string;
  /** Sum of every point scored this run. */
  runScore: number;
  runExact: string;
  target: number;
  targetExact: string;
  actions: number;
  money: number;
  /** Flat points added to every mill. Kept for a run that already bought the old mill cut. */
  millUpgrade: number;
  /** Engravings installed on each of the 24 positions. They belong to the board, not the stone. */
  engravings: EngravingId[][];
  /** Mastery level of each formation. Every formation starts at 1. */
  mastery: FormationLevels;
  /** Times each formation has been completed this run. */
  formationCounts: FormationLevels;
  /** Completions during the current round, so a restarted round can give them back. */
  roundFormationCounts: FormationLevels;
  /** Spectrum has already paid its completion bonus this round. */
  spectrumAwarded: boolean;
  /** Which board this run is played on. */
  boardId: BoardId;
  /** The instrument carried for the whole run. It is not a relic. */
  instrumentId: InstrumentId;
  instrument: InstrumentState;
  /** Perfect Ring has already paid for each of this board's squares, outside in. */
  ringsAwarded: boolean[];
  /** Developer option. A reached target waits for the player to end the round. */
  holdRound: boolean;
  relics: RelicId[];
  relicsAcquired: RelicId[];
  /** Next persistent id number. Starting stones use s01 through s15. */
  nextStoneId: number;
  bag: Stone[];
  hand: Stone[];
  discard: Stone[];
  /** Ember stones removed for the rest of this round. They return when the round ends. */
  ashes: Stone[];
  board: (Stone | null)[];
  /** Mills currently formed on the board. */
  completedMills: number[];
  /** Distinct mills that have scored at least once this round. */
  scoredLines: number[];
  firstMillScored: boolean;
  totalMills: number;
  roundMills: number;
  totalDoubles: number;
  roundDoubles: number;
  highestAction: number;
  highestExact: string;
  bestAtRoundStart: number;
  bestExactAtRoundStart: string;
  lastReward: number;
  phase: Phase;
  shop: Shop | null;
  /** Round counters. Reset when a round begins, except shop spending which is settled then. */
  memory: RoundMemory;
  /** Omens, Afflictions and the schedule that places them. */
  challenge: ChallengeState;
}

export interface StonePart {
  stoneId: string;
  position: number;
  type: StoneType;
  color: Color;
  amount: number;
  /** Exact contribution when amount is capped at the safe integer edge. */
  exact?: string;
  notes: string[];
}

export interface FlatBonus {
  label: string;
  amount: number;
  relic?: RelicId;
}

export interface Multiplier {
  label: string;
  factor: number;
  relic: RelicId;
}

export interface EngravingHit {
  position: number;
  id: EngravingId;
}

export interface MillBreakdown {
  millId: number;
  color: MillColor;
  parts: StonePart[];
  flats: FlatBonus[];
  multipliers: Multiplier[];
  /** Engravings on the scoring stones that changed this mill. */
  hits: EngravingHit[];
  factor: number;
  raw: number;
  total: number;
  exact?: string;
  reformed: boolean;
  formation: DirectFormation;
  /** Omen penalties applied after every mill multiplier, such as The Fading's half. */
  penalties?: string[];
}

export interface LineHighlight {
  millId: number;
  color: MillColor;
}

export interface BoardAchievement {
  id: 'spectrum' | 'perfect-ring';
  ring?: number;
  points: number;
}

export interface ResonanceAward {
  millId: number;
  sourceId: number;
  distance: number;
  points: number;
  /** Mill ids from the source to this recipient. */
  path: number[];
  /** Retention used on the last hop, in percentage points. */
  retention: number;
  position: number;
  conductor: boolean;
  seal: boolean;
  /** Amethyst on the junction stone added retention. */
  amethyst: boolean;
  /** The Long Road's extra points. They do not propagate or feed Aftershock. */
  road: number;
  color: MillColor;
  exact?: string;
}

/** State changes a scoring action asks the round to remember. Applied after the snapshot. */
export interface ScoreAftermath {
  echo: number[];
  crucible: RubyGain[];
  amber: RubyGain[];
  jasper: RubyGain[];
  topaz: string[];
  mint: OrdinaryColor[];
  pact: DirectFormation | null;
  rings: number[];
  seen: FormationId[];
  cast: string[];
  scoringAction: 'place' | 'move' | null;
  reservoir: number[];
  seal: (OrdinaryColor | null)[];
  sanctuary: boolean[];
  secondLife: boolean;
  bell: boolean;
}

export interface MoneyGain {
  source: string;
  amount: number;
  relic?: RelicId;
  stoneId?: string;
  position?: number;
}

export interface RubyGain {
  stoneId: string;
  amount: number;
  /** Shown over the stone. Omitted growth is the acquired inscription. */
  label?: string;
  /** Round-memory key, used by Jasper. */
  key?: string;
}

/** Full scoring result for one action. Empty mills mean the action scored nothing. */
export interface ActionScore {
  mills: MillBreakdown[];
  points: number;
  money: MoneyGain[];
  rubyGains: RubyGain[];
  infusionGains: RubyGain[];
  relics: RelicId[];
  double: boolean;
  achievements: BoardAchievement[];
  resonance: ResonanceAward[];
  /** Extra copy of the farthest recipient's resonance, from Aftershock. */
  aftershock: number;
  /** Aftershock in full when it is more than zero, for totals past the safe integer edge. */
  aftershockExact?: string;
  /** Instrument contribution that is not folded into a mill total. */
  instrument: InstrumentPulse;
  /** Ember, and mirrors that copied Ember, that actually leave the board. */
  removed: string[];
  /** Destruction prevented by Sanctuary. The stone stays, and Second Life is not spent. */
  spared: string[];
  /** Intrinsic Embers Second Life returned to the hand or the top of the bag. */
  returned: string[];
  /** Points outside direct mill totals: Ninth Bell, Returning Note, and the Long Road. */
  bonuses: FlatBonus[];
  /** The Returning Note's single extra stone activation. It is not part of a mill total. */
  returning: StonePart | null;
  /** Exact action total. `points` is this value, or the safe-integer edge when it does not fit. */
  exact: string;
  aftermath: ScoreAftermath;
  /** Lines to light in a preview, including a Spectrum or Perfect Ring that this action completes. */
  highlight: LineHighlight[];
  /** Lines this action completed that an Omen kept from scoring. They still stand on the board. */
  suppressed: number[];
}

export interface Snapshot {
  board: (Stone | null)[];
  hand: Stone[];
  bagCount: number;
  discardCount: number;
  score: number;
  actions: number;
  money: number;
}

export interface Motion {
  kind: 'place' | 'move' | 'discard';
  stoneId: string;
  from?: number;
  to?: number;
}

export interface ActionResult {
  ok: boolean;
  state: GameState;
  reason?: string;
  score?: ActionScore;
  outcome?: 'win' | 'lose';
  snapshot?: Snapshot;
  motion?: Motion;
  /** The Automaton gave this action back. */
  refunded?: boolean;
  /** The Accompanist added an action after the instrument helped. Shown only; already counted. */
  accompanied?: boolean;
  /** Seals this action opened. */
  opened?: SealPoint[];
  /** Points The Vanishing sealed after this action. */
  vanished?: number[];
  /** Fracture points this action cracked. */
  cracked?: number[];
}
