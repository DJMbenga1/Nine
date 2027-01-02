import { publish, toBig } from './points';
import { DISCARD_RELICS, DISCARD_VALUES, RELIC_DEFS, RELIC_OFFER_WEIGHTS } from './relics';
import type { AuspiceKind, DirectFormation, EngravingId, FormationId, FormationLevels, Rarity, RelicId, ServiceId, Stone, StoneType } from './types';

export type { RelicDef } from './relics';
export { DISCARD_RELICS, DISCARD_VALUES, RELIC_DEFS, RELIC_OFFER_WEIGHTS };

export interface StoneDef {
  type: StoneType;
  name: string;
  /** Shown on hover. This is the rule the scoring code implements. */
  ability: string;
  special: boolean;
  /** What it costs to cut, when it is not the usual inscription price (`PRICES.stone`). */
  price?: number;
}

export const STONE_DEFS: Record<StoneType, StoneDef> = {
  ordinary: {
    type: 'ordinary',
    name: 'Uninscribed',
    ability: 'No inscription. The stone scores its base value.',
    special: false,
  },
  golden: {
    type: 'golden',
    name: 'Gilded',
    ability: 'Earn $1 whenever this stone scores, or $2 when it is placed to form the mill. It scores its points as usual.',
    special: true,
  },
  ruby: {
    type: 'ruby',
    name: 'Growth',
    ability: 'Permanently gains +10 base value whenever it scores.',
    special: true,
  },
  mercury: {
    type: 'mercury',
    name: 'Mercury',
    ability: 'Gains +50 points when its own move forms a mill, or +100 when it restores the line.',
    special: true,
  },
  crown: {
    type: 'crown',
    name: 'Sovereign',
    ability: 'Scores ×4 its own points in a Double Mill, Triple Mill or higher.',
    special: true,
  },
  emerald: {
    type: 'emerald',
    name: 'Emerald',
    ability: 'For one action, move a neighboring stone around this stone to another empty neighboring point along two open grooves.',
    special: true,
  },
  sapphire: {
    type: 'sapphire',
    name: 'Sapphire',
    ability: 'On a line scoring for the first time this Measure, gains +25 points and +10 per formation mastery level above I, up to +75.',
    special: true,
  },
  prism: {
    type: 'prism',
    name: 'Tourmaline',
    ability: 'This stone is wild: it counts as any one color in a mill. Three wild stones alone are not a mill.',
    special: true,
  },
  amethyst: {
    type: 'amethyst',
    name: 'Amethyst',
    ability: 'This stone adds 50 percentage points to the retention of resonance passing through it.',
    special: true,
  },
  onyx: {
    type: 'onyx',
    name: 'Onyx',
    ability: 'Triples its own points in a mill that shares no point with another standing mill.',
    special: true,
  },
  quartz: {
    type: 'quartz',
    name: 'Quartz',
    ability: 'In a direct mill, each partner scores with at least this stone’s base value. Their permanent values do not change.',
    special: true,
  },
  opal: {
    type: 'opal',
    name: 'Opal',
    ability: 'Doubles its own points for each different inscription on its two partners, up to ×8.',
    special: true,
  },
  amber: {
    type: 'amber',
    name: 'Amber',
    ability: 'Permanently gains 2 base value after each action while on the board.',
    special: true,
  },
  jasper: {
    type: 'jasper',
    name: 'Jasper',
    ability: 'Starts each Measure in your opening hand, space permitting.',
    special: true,
  },
  topaz: {
    type: 'topaz',
    name: 'Topaz',
    ability: 'Earn $2 per hop whenever a mill through this stone receives resonance.',
    special: true,
  },
  obsidian: {
    type: 'obsidian',
    name: 'Obsidian',
    ability: 'Triples its own points when its line has already scored this Measure.',
    special: true,
  },
  hematite: {
    type: 'hematite',
    name: 'Hematite',
    ability: 'Omens and Dormancy cannot suppress this stone’s nature, inscriptions, base value or individual multipliers. Movement restrictions still apply.',
    special: true,
  },
  magnetic: {
    type: 'magnetic',
    name: 'Magnetic',
    ability: 'After this stone slides and forms no mill, you may pull one stone from a neighboring point into the point it left, for no action. A mill the pulled stone forms scores as usual. The offer lasts until your next action.',
    special: true,
  },
  unstable: {
    type: 'unstable',
    name: 'Unstable',
    ability: 'Scores ×7 its own points. After the scoring action and all repeats, this stone shatters. It is lost permanently unless The Black Testament saves it.',
    special: true,
  },
  chalcedony: {
    type: 'chalcedony',
    name: 'Chalcedony',
    ability: 'The first time this stone scores in a direct mill each Measure, you may return it to your hand for free after scoring. The choice expires on your next action.',
    special: true,
  },
  lapis: {
    type: 'lapis',
    name: 'Lapis',
    ability: 'Multiplies its own points by 1 plus the number of empty neighboring points.',
    special: true,
  },
};

/** What a stone's own points are multiplied by while it carries Unstable. */
export const UNSTABLE_FACTOR = 7;

// Retired cuts remain readable on stones and offers in saved Attempts.
export const SAVED_STONE_TYPES = Object.keys(STONE_DEFS) as StoneType[];
const retired = new Set<StoneType>(['crown', 'sapphire', 'onyx', 'amber', 'topaz', 'obsidian', 'magnetic']);
export const STONE_TYPES = SAVED_STONE_TYPES.filter(id => !retired.has(id));

/** What cutting this inscription costs in the Workshop. */
export function inscriptionPrice(type: StoneType): number {
  return STONE_DEFS[type].price ?? PRICES.stone;
}

export const SPECIAL_TYPES: StoneType[] = STONE_TYPES.filter((type) => STONE_DEFS[type].special);

export const RELIC_IDS = Object.keys(RELIC_DEFS) as RelicId[];

/* ───────────── balance ───────────── */

export interface StartingBag {
  /** Stones of each of the three colors, largest first. Their sum is the size of the starting bag. */
  counts: readonly [number, number, number];
  weight: number;
}

/**
 * Every number a balance playtest is likely to change, in one place. The game reads BALANCE, the
 * live copy, so a preset can be chosen for an Attempt (?balance=<id> in the address) or swept by
 * the balance lab (npm run balance) without touching the rules.
 */
export interface BalanceConfig {
  /** Workshop rule set. Absent on the original presets. */
  duplication?: 'none' | 'stacks' | 'relics';
  /** A short name for playtesters. */
  label: string;
  /** What the preset is trying, in a sentence. */
  note: string;
  /** Score targets for Measures I to IX. Beyond the Ninth, see targetExactForRound. */
  targets: readonly number[];
  /**
   * Base actions for Measures I to IX, before the instrument, relics and Omens adjust them (the
   * Flamel's Hourglass, the Automaton, The Piece of Eight, The Short Night, The Hollow). Beyond the Ninth, the last.
   */
  actions: readonly number[];
  handSize: number;
  startingMoney: number;
  /** The color makeups a starting bag is drawn from. */
  startingBags: readonly StartingBag[];
  /** How often each rarity of nature rolls on a starting stone, out of 1000. All plain Stone: [{ common: 1000 }]. */
  startingNatures: readonly { rarity: Rarity; weight: number }[];
  /** Paid for completing a Measure: base, plus $1 for every `step` unused actions (two when omitted) up to the cap. */
  clearReward: { base: number; cap: number; step?: number };
  /** What a relic costs in the Workshop, by its rarity. Relics are worth more than stones of the same rarity. */
  relicPrices: Record<Rarity, number>;
  /**
   * How often each rarity is offered among relics, out of 100: `first` in the Workshop after the First
   * Measure, `ninth` after the Ninth and beyond, moving evenly Measure by Measure between them.
   * Omitted: the standard odds, RELIC_OFFER_WEIGHTS, throughout.
   */
  relicOdds?: { first: Record<Rarity, number>; ninth: Record<Rarity, number> };
  /**
   * Measure I's hand is dealt once more, from the seed, when no two of its stones could share a mill:
   * no ordinary color with three or more stones in the bag has two in the hand. The second hand stands,
   * whatever it holds. Omitted: the first hand always stands.
   */
  openingRedraw?: boolean;
  /** Relics left out of the keepsake pool. They are still offered in the Workshop. Omitted: none. */
  quietKeepsakes?: readonly RelicId[];
}

const STANDARD_BAGS: readonly StartingBag[] = [
  { counts: [5, 5, 5], weight: 15 },
  { counts: [7, 5, 3], weight: 25 },
  { counts: [8, 5, 2], weight: 25 },
  { counts: [7, 6, 2], weight: 20 },
  { counts: [9, 4, 2], weight: 15 },
];

/**
 * Twelve stones: a bag small enough that every stone bought is drawn, and every stone set aside
 * thins it. Each makeup leans a different way.
 */
const LEAN_BAGS: readonly StartingBag[] = [
  { counts: [4, 4, 4], weight: 15 },
  { counts: [5, 4, 3], weight: 25 },
  { counts: [6, 4, 2], weight: 25 },
  { counts: [6, 3, 3], weight: 20 },
  { counts: [7, 3, 2], weight: 15 },
];

const STANDARD_NATURES: readonly { rarity: Rarity; weight: number }[] = [
  { rarity: 'common', weight: 750 },
  { rarity: 'uncommon', weight: 190 },
  { rarity: 'rare', weight: 55 },
  { rarity: 'legendary', weight: 5 },
];

/**
 * Keepsakes that rarely change the first two Measures: they wait on a discard, a slide the
 * practitioner seldom makes, resonance, or a lost Measure. Playtest 6 leaves them out of the keepsake
 * pool; every one is still offered in the Workshop.
 */
const QUIET_KEEPSAKES: readonly RelicId[] = [
  // Uncommon: 10 of 37.
  'the-pawnbroker', 'the-curator', 'scavenger', 'painter', 'the-undertaker', 'the-censer', 'understudy', 'springboard',
  'the-unfinished-work', 'the-broken-circle',
  // Rare: 11 of 34.
  'the-pelican',
  'the-kaleidoscope', 'the-limners-brush', 'the-chromatic-funeral', 'ouroboric-echo', 'amplifier', 'revolving-door',
  'the-palimpsest', 'the-unclosed-door', 'the-second-sun', 'the-chromatic-testament',
  // Legendary: 3 of 11.
  'last-rites', 'perpetuity', 'the-invisible-thread',
];

/**
 * Named balance presets, chosen for a playtest with ?balance=<id>. The balance lab (npm run balance;
 * docs/balance-lab.md) is how they were found and how a new one can be checked.
 */
export const BALANCE_PRESETS: Record<string, BalanceConfig> = {
  'playtest-5': {
    label: 'Playtest 5',
    note: 'The depth overhaul: twelve-stone bags, Auspices on the board, a leaner purse ($4 to start, $6 a Measure and $1 for each action left, up to $3) and targets set so that placing matching stones alone fades by the Fourth, while a practitioner who plans and builds can see the Ninth.',
    targets: [100, 200, 350, 620, 1000, 1600, 2600, 3600, 4200],
    actions: [11, 11, 11, 11, 11, 11, 11, 10, 10],
    handSize: 4,
    startingMoney: 4,
    startingBags: LEAN_BAGS,
    startingNatures: STANDARD_NATURES,
    clearReward: { base: 6, cap: 3, step: 1 },
    relicPrices: { common: 5, uncommon: 7, rare: 10, legendary: 15 },
    relicOdds: {
      first: { common: 50, uncommon: 30, rare: 15, legendary: 5 },
      ninth: { common: 35, uncommon: 30, rare: 25, legendary: 10 },
    },
  },
  'playtest-6': {
    label: 'Playtest 6',
    note: 'Playtest 5 with a livelier start: Measure I\'s hand is dealt once more when no two of its stones could share a mill, and keepsakes that do little in the first Measures stay in the Workshop instead of opening an Attempt.',
    targets: [100, 200, 350, 620, 1000, 1600, 2600, 3600, 4200],
    actions: [11, 11, 11, 11, 11, 11, 11, 10, 10],
    handSize: 4,
    startingMoney: 4,
    startingBags: LEAN_BAGS,
    startingNatures: STANDARD_NATURES,
    clearReward: { base: 6, cap: 3, step: 1 },
    relicPrices: { common: 5, uncommon: 7, rare: 10, legendary: 15 },
    relicOdds: {
      first: { common: 50, uncommon: 30, rare: 15, legendary: 5 },
      ninth: { common: 35, uncommon: 30, rare: 25, legendary: 10 },
    },
    openingRedraw: true,
    quietKeepsakes: QUIET_KEEPSAKES,
  },
  'playtest-7': {
    label: 'Playtest 7',
    note: 'Playtest 6 with Measures VI to IX a fifth higher, for formation mastery that now grows from practice and pays more a level (docs/formation-mastery.md).',
    targets: [100, 200, 350, 620, 1000, 1900, 3100, 4300, 5000],
    actions: [11, 11, 11, 11, 11, 11, 11, 10, 10],
    handSize: 4,
    startingMoney: 4,
    startingBags: LEAN_BAGS,
    startingNatures: STANDARD_NATURES,
    clearReward: { base: 6, cap: 3, step: 1 },
    relicPrices: { common: 5, uncommon: 7, rare: 10, legendary: 15 },
    relicOdds: {
      first: { common: 50, uncommon: 30, rare: 15, legendary: 5 },
      ninth: { common: 35, uncommon: 30, rare: 25, legendary: 10 },
    },
    openingRedraw: true,
    quietKeepsakes: QUIET_KEEPSAKES,
  },
  'playtest-2': {
    label: 'Playtest 2',
    note: 'Each target half again the last, from 100: a practitioner who never shops is out by about the Fifth, one who shops has a real Ninth to face.',
    targets: [100, 150, 230, 350, 520, 780, 1150, 1700, 2500],
    actions: [12, 12, 13, 13, 13, 14, 14, 14, 14],
    handSize: 4,
    startingMoney: 6,
    startingBags: STANDARD_BAGS,
    startingNatures: STANDARD_NATURES,
    clearReward: { base: 7, cap: 3 },
    relicPrices: { common: 5, uncommon: 5, rare: 5, legendary: 5 },
  },
  'playtest-2-steep': {
    label: 'Playtest 2, steep',
    note: 'Playtest 2 with a harder Eighth and Ninth, for practitioners who find it easy.',
    targets: [100, 150, 240, 360, 540, 800, 1200, 2000, 3300],
    actions: [12, 12, 13, 13, 13, 14, 14, 14, 14],
    handSize: 4,
    startingMoney: 6,
    startingBags: STANDARD_BAGS,
    startingNatures: STANDARD_NATURES,
    clearReward: { base: 7, cap: 3 },
    relicPrices: { common: 5, uncommon: 5, rare: 5, legendary: 5 },
  },
  'playtest-4': {
    label: 'Playtest 4',
    note: 'Relics priced by rarity ($5, $7, $10, $15) and offered rarer as the Attempt goes on, fewer actions late (twelve down to ten) and targets that climb fast from the Fourth: a build, not a pile of relics, has to carry the last Measures.',
    targets: [100, 160, 240, 390, 610, 900, 1150, 1280, 1550],
    actions: [12, 12, 12, 12, 11, 11, 11, 10, 10],
    handSize: 4,
    startingMoney: 6,
    startingBags: STANDARD_BAGS,
    startingNatures: STANDARD_NATURES,
    clearReward: { base: 7, cap: 3 },
    relicPrices: { common: 5, uncommon: 7, rare: 10, legendary: 15 },
    relicOdds: {
      first: { common: 50, uncommon: 30, rare: 15, legendary: 5 },
      ninth: { common: 35, uncommon: 30, rare: 25, legendary: 10 },
    },
  },
  'playtest-3': {
    label: 'Playtest 3',
    note: 'Playtest 2 with a harder middle and dearer relics: losses spread over the Fifth to the Ninth instead of gathering at the Ninth, and buying every relic no longer wins on its own.',
    targets: [100, 160, 260, 420, 650, 975, 1440, 2000, 2500],
    actions: [12, 12, 13, 13, 13, 14, 14, 14, 14],
    handSize: 4,
    startingMoney: 6,
    startingBags: STANDARD_BAGS,
    startingNatures: STANDARD_NATURES,
    clearReward: { base: 7, cap: 3 },
    relicPrices: { common: 6, uncommon: 6, rare: 6, legendary: 6 },
  },
  'playtest-1': {
    label: 'Playtest 1',
    note: 'The first balance playtest build: lower early action budgets and a steeper climb.',
    targets: [70, 100, 125, 150, 210, 275, 375, 450, 660],
    actions: [12, 12, 13, 13, 13, 14, 14, 14, 14],
    handSize: 4,
    startingMoney: 6,
    startingBags: STANDARD_BAGS,
    startingNatures: STANDARD_NATURES,
    clearReward: { base: 7, cap: 3 },
    relicPrices: { common: 5, uncommon: 5, rare: 5, legendary: 5 },
  },
  original: {
    label: 'Original',
    note: 'The targets and action budgets before the balance playtests, for comparison. Afflictions and the Reckoner stay as in this build.',
    targets: [60, 90, 120, 150, 200, 260, 340, 440, 600],
    actions: [14, 14, 14, 14, 14, 14, 14, 14, 14],
    handSize: 4,
    startingMoney: 6,
    startingBags: STANDARD_BAGS,
    startingNatures: STANDARD_NATURES,
    clearReward: { base: 7, cap: 3 },
    relicPrices: { common: 5, uncommon: 5, rare: 5, legendary: 5 },
  },
};

BALANCE_PRESETS['playtest-8'] = {
  ...BALANCE_PRESETS['playtest-7'],
  label: 'Playtest 8',
  note: 'A gentler climb through the Greater Omen to the Ninth.',
  targets: [100, 200, 350, 620, 1000, 1700, 2850, 4000, 5000],
};

BALANCE_PRESETS['playtest-9'] = {
  ...BALANCE_PRESETS['playtest-8'],
  label: 'Playtest 9',
  duplication: 'stacks',
  note: 'Repeat relics, inscriptions on one stone and engravings on one point.',
};
BALANCE_PRESETS['playtest-10'] = {
  ...BALANCE_PRESETS['playtest-9'],
  label: 'Playtest 10',
  duplication: 'relics',
  note: 'Four duplication relics, higher targets and one more base action at Measures IV and VII.',
  actions: [11, 11, 11, 12, 12, 12, 13, 13, 13],
  targets: [125, 300, 650, 1250, 2200, 3800, 6500, 9500, 12500],
};

BALANCE_PRESETS['playtest-11'] = {
  ...BALANCE_PRESETS['playtest-10'],
  label: 'Playtest 11',
  note: 'Lower targets at the Lesser and Greater Omens, with the same climb to the Ninth.',
  targets: [125, 300, 600, 1250, 2200, 3400, 6500, 9500, 12500],
};
export const DEFAULT_BALANCE = 'playtest-11';

function copyBalance(config: BalanceConfig): BalanceConfig {
  return {
    ...config,
    targets: [...config.targets],
    actions: [...config.actions],
    startingBags: config.startingBags.map((bag) => ({ counts: [...bag.counts] as [number, number, number], weight: bag.weight })),
    startingNatures: config.startingNatures.map((row) => ({ ...row })),
    clearReward: { ...config.clearReward },
    relicPrices: { ...config.relicPrices },
    ...(config.relicOdds ? { relicOdds: { first: { ...config.relicOdds.first }, ninth: { ...config.relicOdds.ninth } } } : {}),
    ...(config.quietKeepsakes ? { quietKeepsakes: [...config.quietKeepsakes] } : {}),
  };
}

/** The balance in play. Change it with useBalance, never field by field, so a whole preset applies at once. */
export const BALANCE: BalanceConfig = copyBalance(BALANCE_PRESETS[DEFAULT_BALANCE]);

/** What this relic costs in the Workshop under the balance in play. */
export function relicPrice(id: RelicId, degree = 0): number {
  return BALANCE.relicPrices[RELIC_DEFS[id].rarity] + Number(degree >= 11);
}

/** Ordinary and bonus offers use the Measure just completed. Endless keeps the ninth weights. */
export function workshopProgress(round: number): number {
  return Math.min(1, Math.max(0, (round - 1) / 8));
}

/** How often each rarity is offered among relics in the Workshop after Measure `round`, under the balance in play. */
export function relicOfferWeights(round = 1): readonly { rarity: Rarity; weight: number }[] {
  const odds = BALANCE.relicOdds;
  if (!odds) return RELIC_OFFER_WEIGHTS;
  const along = workshopProgress(round);
  return RELIC_OFFER_WEIGHTS.map(({ rarity }) => ({
    rarity,
    weight: odds.first[rarity] + (odds.ninth[rarity] - odds.first[rarity]) * along,
  }));
}

/** The id of the preset in play, or 'custom' after an override. */
export let balanceId = DEFAULT_BALANCE;

/**
 * Put a preset (by id) or a whole configuration in play for every Attempt begun after this. A
 * partial configuration is laid over the default preset. Returns false for an unknown id.
 */
export function useBalance(choice: string | Partial<BalanceConfig>): boolean {
  if (typeof choice === 'string') {
    // Only a preset of its own: 'constructor' or '__proto__' in the address is unknown, not a preset.
    const preset = Object.hasOwn(BALANCE_PRESETS, choice) ? BALANCE_PRESETS[choice] : undefined;
    if (!preset) return false;
    replaceBalance(copyBalance(preset));
    balanceId = choice;
    return true;
  }
  replaceBalance(copyBalance({ ...BALANCE_PRESETS[DEFAULT_BALANCE], ...choice }));
  balanceId = 'custom';
  return true;
}

/** Swap every field, so an optional one the new balance leaves out (relicOdds) does not linger from the last. */
function replaceBalance(next: BalanceConfig): void {
  for (const key of Object.keys(BALANCE) as (keyof BalanceConfig)[]) delete BALANCE[key];
  Object.assign(BALANCE, next);
}

export const PRICES = {
  stone: 3,
  mastery: 4,
  carve: 3,
  cull: 4,
  dye: 5,
  replicate: 7,
  polish: 3,
} as const;

export const MIN_BAG = 6;

export interface ServiceDef {
  id: ServiceId;
  name: string;
  effect: string;
  price: number;
}

export const SERVICE_DEFS: Record<ServiceId, ServiceDef> = {
  carve: {
    id: 'carve',
    name: 'Carve',
    effect: 'Add a new plain Stone to your bag: red, blue or green as you choose, uninscribed, with base value 10.',
    price: PRICES.carve,
  },
  cull: {
    id: 'cull',
    name: 'Cull',
    effect: 'Remove a stone from your bag for the rest of the Attempt, with everything cut into it.',
    price: PRICES.cull,
  },
  dye: {
    id: 'dye',
    name: 'Dye',
    effect: 'Change a stone\'s color. Its base value, nature and inscriptions do not change.',
    price: PRICES.dye,
  },
  replicate: {
    id: 'replicate',
    name: 'Replicate',
    effect: 'Add an exact copy of a stone to your bag: its color, nature, base value and inscriptions.',
    price: PRICES.replicate,
  },
  polish: {
    id: 'polish',
    name: 'Polish',
    effect: 'A stone gains +10 base value. Nothing else about it changes.',
    price: PRICES.polish,
  },
};

export const SERVICE_IDS = Object.keys(SERVICE_DEFS) as ServiceId[];

export const HOURGLASS_ACTIONS = 2;
export const BASE_VALUE = 10;

/** Base value The Lapidary adds to a stone each time you buy it an inscription. */
export const LAPIDARY_GROWTH = 15;

/** Base value Whetstone adds to each new stone in the Workshop's case. */
export const WHETSTONE_GROWTH = 8;

export interface EngravingDef {
  id: EngravingId;
  name: string;
  effect: string;
  price: number;
}

export interface AuspiceDef {
  id: AuspiceKind;
  name: string;
  /** Shown on hover. This is the rule the scoring code implements. */
  effect: string;
  /** A few words for the reckoning. */
  short: string;
}

/** What each Auspice gives. Values here are the ones scoring reads. */
export const AUSPICE_VALUES = {
  tide: 1,
  lamp: 2,
  purse: 3,
  seed: 15,
  current: 3,
  confluence: 3,
} as const;

export const AUSPICE_DEFS: Record<AuspiceKind, AuspiceDef> = {
  tide: {
    id: 'tide',
    name: 'Tide',
    effect: 'The first mill formed through this point gains you 1 action.',
    short: '+1 action',
  },
  lamp: {
    id: 'lamp',
    name: 'Lamp',
    effect: 'The first mill formed through this point scores ×2.',
    short: '×2',
  },
  purse: {
    id: 'purse',
    name: 'Windfall',
    effect: 'The first mill formed through this point earns you $3.',
    short: '+$3',
  },
  seed: {
    id: 'seed',
    name: 'Seed',
    effect: 'The first mill formed through this point while a stone stands on it gives that stone +15 base value. A ghost or a reflection is not a stone.',
    short: '+15 base value',
  },
  current: {
    id: 'current',
    name: 'Current',
    effect: 'A mill formed by moving a stone onto this point scores ×3.',
    short: '×3 by a move',
  },
  confluence: {
    id: 'confluence',
    name: 'Confluence',
    effect: 'When one action forms two mills through this point, each scores ×3.',
    short: '×3 on two mills',
  },
};

export const AUSPICE_KINDS = Object.keys(AUSPICE_DEFS) as AuspiceKind[];

export const ENGRAVING_PRICE = 3;

export const ENGRAVING_DEFS: Record<EngravingId, EngravingDef> = {
  empowered: {
    id: 'empowered',
    name: 'Empowered',
    effect: 'The stone here gains +30 points in a direct mill, or +90 in a Double. A shared stone gains this bonus once.',
    price: 4,
  },
  gilded: {
    id: 'gilded',
    name: 'Coffer',
    effect: 'Earn $2 each time the stone here scores, including repeats.',
    price: 4,
  },
  royal: {
    id: 'royal',
    name: 'Royal',
    effect: 'The stone here doubles its own points. At a base value of 60 or more it triples them instead.',
    price: 4,
  },
  prismatic: {
    id: 'prismatic',
    name: 'The Prism Cut',
    effect: 'The stone here is wild and triples its own points while it stands here.',
    price: ENGRAVING_PRICE,
  },
  infusion: {
    id: 'infusion',
    name: 'Infusion',
    effect: 'The stone here gains +7 base value when it scores directly, once even if shared. When the mill forms again, both partners gain +7 base value too.',
    price: 5,
  },
  momentum: {
    id: 'momentum',
    name: 'Momentum',
    effect: 'A mill formed by moving a stone onto this point scores ×2.',
    price: 4,
  },
  foundation: {
    id: 'foundation',
    name: 'Foundation',
    effect: 'A stone placed from your hand onto this point gains +50 points when that placement forms a mill.',
    price: 4,
  },
  discovery: {
    id: 'discovery',
    name: 'Discovery',
    effect: 'Gain +20 points here per distinct line scored this Measure, this one included. After the first scoring action, earn $2 for each new line scored here, including both lines of a Double.',
    price: 4,
  },
  conductor: {
    id: 'conductor',
    name: 'Conductor',
    effect: 'This point adds 30 percentage points to the retention of resonance passing through it.',
    price: 5,
  },
  'amplifying-seal': {
    id: 'amplifying-seal',
    name: 'Swell',
    effect: 'After retention, this junction adds 10% of the retained points, rounded down. It also adds +60 points, or +120 if at least three mills stand.',
    price: 4,
  },
  echo: {
    id: 'echo',
    name: 'The Echo',
    effect: 'The stone here scores twice more on its first direct mill each action, even if shared. These extra scorings cannot trigger more.',
    price: ENGRAVING_PRICE,
  },
  sanctuary: {
    id: 'sanctuary',
    name: 'Sanctuary',
    effect: 'Prevents removal by stone effects except Unstable. Omens cannot silence its nature or inscriptions, change its base value or cancel its own multipliers. Dormancy and The Unwritten disable Sanctuary.',
    price: ENGRAVING_PRICE,
  },
  convergence: {
    id: 'convergence',
    name: 'Convergence',
    effect: 'The stone on this point gains +50 points for each other standing mill through this point.',
    price: 5,
  },
  reservoir: {
    id: 'reservoir',
    name: 'Reservoir',
    effect: 'The stone on this point gains +20 points, plus +25 for each earlier direct mill through this point this Measure.',
    price: 5,
  },
  anchor: {
    id: 'anchor',
    name: 'Anchor',
    effect: 'Gain +10 points per action spent here. Finish the Measure with a stone here to draw it in your next opening hand, space permitting.',
    price: 4,
  },
  lens: {
    id: 'lens',
    name: 'Lens',
    effect: 'The stone on this point doubles its own points when its base value is 30 or more, and triples them at 60 or more.',
    price: 5,
  },
  'chromatic-seal': {
    id: 'chromatic-seal',
    name: 'Contrast',
    effect: 'The stone on this point gains +60 points when its mill is not the color of the last mill that scored through this point. Only ordinary colors count.',
    price: 4,
  },
  keystone: {
    id: 'keystone',
    name: 'Gathering',
    effect: 'The stone on this point gains +20 points for each neighboring point with a stone on it.',
    price: 4,
  },
  palimpsest: {
    id: 'palimpsest',
    name: 'Palimpsest',
    effect: 'A mill formed again through this point scores ×2.',
    price: ENGRAVING_PRICE,
  },
  crucible: {
    id: 'crucible',
    name: 'Crucible',
    effect: 'The stone on this point gains +8 base value for each extra scoring from an effect such as Echo. Forming another mill does not count.',
    price: 5,
  },
  forge: {
    id: 'forge',
    name: 'The Forge',
    price: ENGRAVING_PRICE,
    effect: 'After a mill scores directly here, this stone permanently takes all but 1 point of each partner’s base value. Real stones only. Copies cannot transfer value. Forges share the proceeds.',
  },
  spring: {
    id: 'spring',
    name: 'The Spring',
    price: ENGRAVING_PRICE,
    effect: 'After a mill scores here, you may return one of its stones to hand for free. It cannot be placed back on the same point on your next action.',
  },
  crossroads: {
    id: 'crossroads',
    name: 'The Crossroads',
    price: ENGRAVING_PRICE,
    effect: 'Slide from here to any empty point, or from anywhere to this empty point. Each slide costs an action.',
  },
  bell: {
    id: 'bell',
    name: 'The Bell',
    price: ENGRAVING_PRICE,
    effect: 'A mill formed here sends its full score to other standing mills, even when formed again. A direct mill cannot also receive resonance. Only the strongest resonance reaches each mill.',
  },
  doppelganger: {
    id: 'doppelganger',
    name: 'The Doppelgänger',
    price: 6,
    effect: 'Choose a stone on the board before placing or sliding here. The arriving stone copies its color, base value, nature and inscriptions until it leaves. The Forge cannot draw from a copy.',
  },
  reversal: {
    id: 'reversal',
    name: 'The Reversal',
    price: 5,
    effect: 'Swap the stone here with another stone anywhere for free. New mills score. Take a normal action to ready the swap again.',
  },
  wormhole: {
    id: 'wormhole',
    name: 'Wormhole',
    effect: 'Choose a second point with no engraving. Slide between the two points in either direction. The first slide through this pair each Measure is free.',
    price: ENGRAVING_PRICE,
  },
  'looking-glass': {
    id: 'looking-glass',
    name: 'Looking Glass',
    effect: 'While no stone stands here, it reflects the stone on the point opposite it across the board\'s center: the reflection has that stone\'s color and base value, but no nature or inscriptions. It can form mills and scores as a stone does. It fades as soon as that stone leaves its point, and a stone may still be placed or slid here. While this point is sealed, closed or under Dormancy, it shows nothing.',
    price: ENGRAVING_PRICE,
  },
  'pyre': {
    id: 'pyre',
    name: 'The Pyre',
    price: ENGRAVING_PRICE,
    effect: 'Direct red mills here score ×3. Offer a red stone from your hand to raise that to ×9 for one mill. The stone returns next Measure.',
  },
  'whirlpool': {
    id: 'whirlpool',
    name: 'The Whirlpool',
    price: ENGRAVING_PRICE,
    effect: 'When a blue stone slides away from here, you may pull another movable stone into its place for free. Mills formed by the pull score ×3.',
  },
  'orchard': {
    id: 'orchard',
    name: 'The Orchard',
    price: ENGRAVING_PRICE,
    effect: 'Each direct green mill here permanently gives its real stones +15 base value. Earn $3 the first time a green mill scores here each Measure.',
  },
  aqueduct: {
    id: 'aqueduct',
    name: 'The Aqueduct',
    price: 6,
    effect: 'Link this point to a second unengraved point. Mills through the two ends pass resonance in either direction as neighbors, even across colors. Stones cannot slide along the link.',
  },
};

export function pairedEngraving(id: EngravingId): boolean {
  return id === 'wormhole' || id === 'aqueduct';
}

// Retired cuts still resolve in existing saves, but never appear in new stock.
export const ENGRAVING_IDS: EngravingId[] = [
  'forge', 'crossroads', 'bell', 'wormhole', 'looking-glass', 'spring', 'palimpsest',
  'pyre', 'whirlpool', 'orchard', 'prismatic', 'sanctuary', 'echo',
];

/** Every special cut into the stone, ignoring Ordinary. */
export function enhancementsOf(stone: Pick<Stone, 'type' | 'enhancements'>): StoneType[] {
  const list: StoneType[] = [];
  if (stone.type !== 'ordinary') list.push(stone.type);
  for (const extra of stone.enhancements ?? []) {
    if (extra !== 'ordinary') list.push(extra);
  }
  return list;
}

export function hasEnhancement(stone: Pick<Stone, 'type' | 'enhancements'>, type: StoneType): boolean {
  if (type === 'ordinary') return enhancementsOf(stone).length === 0;
  return enhancementsOf(stone).includes(type);
}

/** Communion compares sets of types. The balance simulator also distinguishes stack sizes. */
export function stoneSignature(stone: Pick<Stone, 'type' | 'enhancements'>, distinct = false): string {
  const extras = enhancementsOf(stone);
  return extras.length ? (distinct ? [...new Set(extras)] : extras).sort().join('+') : 'ordinary';
}

/** Shared inscription, or three stones with none. Order does not matter. Brotherhood counts only the first. */
export function sharesInscription(stones: readonly Pick<Stone, 'type' | 'enhancements'>[]): boolean {
  const profiles = stones.map((stone) => enhancementsOf(stone));
  if (profiles.every((list) => list.length === 0)) return true;
  if (profiles.some((list) => list.length === 0)) return false;
  return profiles[0].some((id) => profiles.every((list) => list.includes(id)));
}

export function stoneTitle(stone: Pick<Stone, 'type' | 'enhancements'>): string {
  const extras = enhancementsOf(stone);
  if (!extras.length) return 'Uninscribed';
  return [...new Set(extras)].map(type => stackName(STONE_DEFS[type].name, copies(extras, type))).join(' · ');
}

/**
 * Exact endless target, rounded half up at each Measure. X to XII are half again the last. After
 * that the multiplier itself climbs by 0.05 a Measure (XIII ×1.55, XXII ×2, XXXV ×2.65), so a
 * stone that doubles every Measure can run ahead for a while but not for ever.
 */
export function targetExactForRound(round: number): string {
  const targets = BALANCE.targets;
  if (round <= 9) return String(targets[Math.max(0, round - 1)] ?? targets[0]);
  let target = BigInt(targets[8]);
  for (let current = 10; current <= round; current++) {
    const twentieths = BigInt(30 + Math.max(0, current - 12));
    target = (target * twentieths + 10n) / 20n;
  }
  return target.toString();
}

export function targetForRound(round: number): number {
  return publish(toBig(targetExactForRound(round)));
}

/** A Measure's base actions, before the instrument, relics and Omens. */
export function actionsForRound(round: number): number {
  const actions = BALANCE.actions;
  return actions[Math.min(actions.length, Math.max(1, Math.floor(round))) - 1];
}

/** The reward for completing a Measure: `base`, plus $1 for every `step` unused actions (two when unset), that extra at most `cap` ($6, plus $1 for each action left up to $3, in the default balance). */
export function clearReward(actionsLeft: number, degree = 0): number {
  const { base, cap, step = 2 } = BALANCE.clearReward;
  return base + Math.min(degree >= 7 ? Math.min(cap, 2) : cap, Math.floor(Math.max(0, actionsLeft) / Math.max(1, step)));
}

/** The Inheritance's gift to a stone bought or carved: half the highest base value held, rounded down. */
export function inheritanceBonus(relics: readonly RelicId[], stones: readonly { baseValue: number }[]): number {
  if (!hasRelic(relics, 'the-inheritance')) return 0;
  return Math.floor(stones.reduce((max, stone) => Math.max(max, stone.baseValue), 0) * 0.5) * copies(relics, 'the-inheritance');
}

export function copies<T>(items: readonly T[], id: T): number {
  let count = 0;
  for (const item of items) if (item === id) count++;
  return count;
}

export function stackName(name: string, count: number): string {
  return count > 1 ? `${name} ×${count}` : name;
}

export function stacking(): boolean {
  return BALANCE.duplication === 'stacks' || BALANCE.duplication === 'relics';
}

const duplicationRelics = new Set<RelicId>(['philosophers-cabinet', 'second-creation', 'multiplication', 'master-engraver']);
export function availableRelic(id: RelicId): boolean {
  return !duplicationRelics.has(id) || BALANCE.duplication === 'relics';
}

// A switch or a single choice cannot fire twice. Don't sell a second copy with no benefit.
export const uniqueRelics = new Set<RelicId>([
  'camera-obscura', 'still-point', 'green-lion', 'ariadnes-spool', 'promissory-note', 'brass-hinge', 'millwrights-axle', 'eurydices-farewell',
  'last-tessera', 'trestle', 'divining-rod', 'picos-chameleon', 'tide-clock',
  'the-masons-oath', 'the-first-stone',
  'borrowed-minute', 'third-wick', 'unfinished-sum', 'cold-ember', 'brass-punch', 'next-pupil',
  'the-reversal', 'the-doppelganger', 'perpetuity', 'equilibrium', 'shopkeepers-ledger',
  'the-curator', 'the-limners-brush',
  'understudy', 'kings-decree', 'secret-passage',
  'painter', 'springboard', 'colorblind', 'the-copper-crucible',
  'the-second-sun', 'the-unclosed-door', 'the-invisible-thread',
  'the-living-board', 'the-empty-seat', 'the-alchemical-marriage', 'the-great-transmutation',
  'moneylenders-stone', 'the-penumbra', 'black-testament',
  'the-red-king', 'the-dichroscope', 'the-compass',
  'the-assayers-hammer', 'the-bestiary', 'the-ninth-lamp',
]);

export function canOwn(ids: readonly RelicId[], id: RelicId): boolean {
  return availableRelic(id) && (!ids.includes(id) || (stacking() && !uniqueRelics.has(id)));
}

export function repeatCut(id: StoneType): boolean {
  return stacking() && !['ordinary', 'prism', 'magnetic', 'chalcedony', 'emerald', 'quartz', 'jasper', 'hematite'].includes(id);
}

const repeatedMarks = new Set<EngravingId>([
  'empowered', 'gilded', 'royal', 'infusion', 'momentum', 'discovery', 'amplifying-seal',
  'echo', 'reservoir', 'anchor', 'keystone', 'palimpsest', 'pyre', 'orchard', 'reversal',
]);
export function repeatMark(id: EngravingId): boolean {
  return stacking() && repeatedMarks.has(id);
}

export function hasRelic(relics: readonly RelicId[], id: RelicId): boolean {
  return relics.includes(id);
}

export interface FormationDef {
  id: FormationId;
  name: string;
  shout: string;
  requirement: string;
  /** Level I bonus. Double Mill is per scoring line. Spectrum, Reflection and Perfect Ring are separate awards. */
  base: number;
  /** Added for each mastery level above I. */
  perLevel: number;
  /** Completions that raise mastery one level. The same at every level: mastery has no ceiling. */
  practice: number;
}

/**
 * The nine formations. Both the starting bonus and the gain per level are multiples of five.
 * The Ledger and Codex arrange them for display with FORMATION_ROWS.
 */
export const FORMATION_DEFS: Record<FormationId, FormationDef> = {
  simple: {
    id: 'simple',
    name: 'Simple Mill',
    shout: 'SIMPLE MILL',
    requirement: 'Form a mill that shares no stone with another standing mill.',
    base: 0,
    perLevel: 30,
    practice: 5,
  },
  linked: {
    id: 'linked',
    name: 'Linked Mill',
    shout: 'LINKED MILL',
    requirement: 'Form a mill touching a standing mill. Score both lines, five stones in all. If several qualify, use the first in board order.',
    base: 40,
    perLevel: 55,
    practice: 3,
  },
  restoration: {
    id: 'restoration',
    name: 'Restoration',
    shout: 'RESTORATION',
    requirement: 'Break a mill and form it again on a line that scored directly this Measure. A new board formation takes priority.',
    base: 15,
    perLevel: 40,
    practice: 4,
  },
  double: {
    id: 'double',
    name: 'Double Mill',
    shout: 'DOUBLE MILL',
    requirement: 'Form two mills at once. At least one line must be new this Measure. Count shared stones once. Each line earns the bonus unless the action scores a board formation.',
    base: 55,
    perLevel: 55,
    practice: 3,
  },
  exchange: {
    id: 'exchange',
    name: 'Exchange',
    shout: 'EXCHANGE',
    requirement: 'Move a stone out of a standing mill to form a mill on a line that has yet to score directly this Measure.',
    base: 105,
    perLevel: 120,
    practice: 3,
  },
  bridge: {
    id: 'bridge',
    name: 'Bridge',
    shout: 'BRIDGE',
    requirement: 'Join two separate standing mills with a new mill. Score all seven stones.',
    base: 150,
    perLevel: 165,
    practice: 3,
  },
  spectrum: {
    id: 'spectrum',
    name: 'Spectrum',
    shout: 'SPECTRUM',
    requirement: 'Have one standing mill of each ordinary color. Score up to nine distinct stones and one award per set. Each line can belong to one set per Measure.',
    base: 375,
    perLevel: 450,
    practice: 2,
  },
  reflection: {
    id: 'reflection',
    name: 'Reflection',
    shout: 'REFLECTION',
    requirement: 'Form two opposite mills of the same ordinary color. Neither may share a stone with another mill of its own color. Score all six stones and one award per pair per Measure.',
    base: 300,
    perLevel: 450,
    practice: 3,
  },
  'perfect-ring': {
    id: 'perfect-ring',
    name: 'Perfect Ring',
    shout: 'PERFECT RING',
    requirement: 'Complete all four sides of a ring. Score all eight stones and one award per ring per Measure. A new Perfect Ring takes priority over every other formation.',
    base: 1000,
    perLevel: 1000,
    practice: 1,
  },
};

export const FORMATION_IDS = Object.keys(FORMATION_DEFS) as FormationId[];

// Keep the Ledger and Codex in fixed reading order, independent of the seeded Workshop pool.
export const FORMATION_ROWS: FormationId[][] = [
  ['simple', 'restoration', 'linked'],
  ['double', 'exchange', 'bridge'],
  ['reflection', 'spectrum', 'perfect-ring'],
];

/** The six formations whose bonuses are paid directly on scoring lines. */
export const DIRECT_FORMATIONS: readonly DirectFormation[] = ['simple', 'double', 'linked', 'restoration', 'exchange', 'bridge'];

/** The four formations Threefold Pact raises, as its text names them. */
export const PACT_FORMATIONS: readonly DirectFormation[] = ['simple', 'double', 'linked', 'restoration'];

/** Level 1 pays the base. The Corpus Hermeticum doubles the whole bonus at every level; a penalty stays as it is. */
export function formationBonus(id: FormationId, level: number, rosetta: boolean | number = false): number {
  return publish(exactFormationBonus(id, level, rosetta));
}

export function exactFormationBonus(id: FormationId, level: number, rosetta: boolean | number = false): bigint {
  const def = FORMATION_DEFS[id];
  const steps = Math.max(0, Math.floor(level) - 1);
  const bonus = BigInt(def.base) + BigInt(steps) * BigInt(def.perLevel);
  // The Corpus Hermeticum doubles a formation's bonus at every level. A penalty stays as it is.
  return rosetta && bonus > 0n ? bonus << BigInt(rosetta) : bonus;
}

/** The board-wide formations: their bonus is a separate award, never a line's flat. */
export const BOARD_FORMATIONS: readonly FormationId[] = ['spectrum', 'reflection', 'perfect-ring'];

export function isDirectFormation(id: FormationId): id is DirectFormation {
  return !BOARD_FORMATIONS.includes(id);
}

/**
 * Standard resonance retention for a line of this formation's mastery, before relics and engravings:
 * 50%, and five points more for each level above I, up to 100%.
 */
export function standardRetention(level: number): number {
  return Math.min(100, 50 + Math.max(0, Math.floor(level) - 1) * 5);
}

/** Levels a study-bay offer teaches. A breakthrough teaches none: it multiplies. */
export const STUDY_LEVELS: Record<'study' | 'advanced', number> = { study: 1, advanced: 3 };

/** What each kind of study costs. A breakthrough's price is its tier's (`BREAKTHROUGHS`). */
export const STUDY_PRICES: Record<'study' | 'advanced', number> = { study: 4, advanced: 8 };

/**
 * Standard and advanced relative weights, and the fixed Breakthrough percentage within a Study bay.
 * Without an eligible formation, only the two ordinary weights participate.
 */
export const STUDY_WEIGHTS: Record<'study' | 'advanced' | 'breakthrough', number> = { study: 65, advanced: 25, breakthrough: 20 };

export interface BreakthroughDef {
  /** 1, 2 or 3. */
  tier: number;
  name: string;
  /** Whole-mill multiplier for the formation, replacing the tier below. */
  factor: number;
  price: number;
  /** Owned mastery the formation must have reached. */
  level: number;
}

/** The three breakthroughs every formation can reach, in order. Unstudied, a formation scores ×1. */
export const BREAKTHROUGHS: readonly BreakthroughDef[] = [
  { tier: 1, name: 'First Breakthrough', factor: 2, price: 8, level: 3 },
  { tier: 2, name: 'Second Breakthrough', factor: 3, price: 12, level: 5 },
  { tier: 3, name: 'Third Breakthrough', factor: 4, price: 16, level: 7 },
];

/** A breakthrough tier's multiplier: ×1 unstudied, then ×2, ×3, ×4. */
export function breakthroughFactor(tier: number): number {
  if (!Number.isFinite(tier) || tier < 1) return 1;
  return BREAKTHROUGHS[Math.min(BREAKTHROUGHS.length, Math.floor(tier)) - 1].factor;
}

/** The breakthrough a formation would buy next, or null once it holds the third. Says nothing of whether it is ready. */
export function nextBreakthrough(tier: number): BreakthroughDef | null {
  const held = Math.max(0, Math.floor(tier || 0));
  return BREAKTHROUGHS[held] ?? null;
}

export function emptyFormationLevels(level: number): FormationLevels {
  const levels = {} as FormationLevels;
  for (const id of FORMATION_IDS) levels[id] = level;
  return levels;
}

/**
 * Every formation's level, filling any the record lacks. A state built before Exchange, Bridge and
 * Reflection existed has no entry for them: they start where an unstudied formation starts.
 */
export function formationLevels(levels: Partial<FormationLevels> | null | undefined, fallback: number): FormationLevels {
  const filled = emptyFormationLevels(fallback);
  for (const id of FORMATION_IDS) {
    const level = levels?.[id];
    if (typeof level === 'number' && Number.isFinite(level)) filled[id] = level;
  }
  return filled;
}
