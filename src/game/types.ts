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
  type: StoneType;
  /** Current base value. Ruby raises this for the rest of the run. */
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

export interface Shop {
  stones: [ShopStoneOffer, ShopStoneOffer];
  relics: ShopRelicOffer[];
  millSold: boolean;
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
  /** Flat points added to every mill from purchased mill cuts. */
  millUpgrade: number;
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

export interface MillBreakdown {
  millId: number;
  color: Color;
  parts: StonePart[];
  flats: FlatBonus[];
  multipliers: Multiplier[];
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
