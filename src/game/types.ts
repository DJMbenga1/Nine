export type Color = 'red' | 'blue' | 'green';

export type StoneType =
  | 'ordinary'
  | 'golden'
  | 'ruby'
  | 'mercury'
  | 'crown'
  | 'emerald'
  | 'sapphire'
  | 'prism';

export type EngravingId =
  | 'empowered'
  | 'gilded'
  | 'royal'
  | 'prismatic'
  | 'infusion'
  | 'momentum'
  | 'foundation'
  | 'discovery';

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
  | 'master-mason';

export type Phase = 'playing' | 'shop' | 'victory' | 'defeat';

export interface Stone {
  id: string;
  color: Color;
  /** Primary face. Ordinary, or the first enhancement cut into the stone. */
  type: StoneType;
  /** Further enhancements stacked on a stone that is already special. */
  enhancements?: StoneType[];
  /** Current base value. Ruby and Infusion raise this for the rest of the run. */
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

export interface Shop {
  stones: ShopStoneOffer[];
  relics: ShopRelicOffer[];
  engravings: ShopEngravingOffer[];
}

export interface GameState {
  seed: number;
  rng: Rng;
  round: number;
  endless: boolean;
  /** Score for the current round. Kept on the shop screen as the round's result. */
  score: number;
  /** Sum of every point scored this run. */
  runScore: number;
  target: number;
  actions: number;
  money: number;
  /** Flat points added to every mill. Kept for a run that already bought the old mill cut. */
  millUpgrade: number;
  /** Engravings installed on each of the 24 positions. They belong to the board, not the stone. */
  engravings: EngravingId[][];
  relics: RelicId[];
  relicsAcquired: RelicId[];
  bag: Stone[];
  hand: Stone[];
  discard: Stone[];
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
  bestAtRoundStart: number;
  lastReward: number;
  phase: Phase;
  shop: Shop | null;
}

export interface StonePart {
  stoneId: string;
  position: number;
  type: StoneType;
  color: Color;
  amount: number;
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
  color: Color;
  parts: StonePart[];
  flats: FlatBonus[];
  multipliers: Multiplier[];
  /** Engravings on the scoring stones that changed this mill. */
  hits: EngravingHit[];
  factor: number;
  raw: number;
  total: number;
  reformed: boolean;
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
}
