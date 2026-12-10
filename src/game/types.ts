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
  ninth: boolean;
  secondLife: boolean;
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
  /** One workshop service, or none when every service lacks a valid target. */
  service: ShopServiceOffer | null;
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
  ninth: boolean;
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
  openingMove: number;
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
}
