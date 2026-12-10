import type { EngravingId, FormationId, FormationLevels, RelicId, ServiceId, Stone, StoneType } from './types';

export interface StoneDef {
  type: StoneType;
  name: string;
  /** Shown on hover. This is the rule the scoring code implements. */
  ability: string;
  special: boolean;
}

export const STONE_DEFS: Record<StoneType, StoneDef> = {
  ordinary: {
    type: 'ordinary',
    name: 'Ordinary',
    ability: 'Scores its base value of 10.',
    special: false,
  },
  golden: {
    type: 'golden',
    name: 'Gilded',
    ability: 'Earn $1 whenever this stone scores. It still scores its base value.',
    special: true,
  },
  ruby: {
    type: 'ruby',
    name: 'Growth',
    ability: 'Permanently gains +2 base value whenever it scores. The bonus lasts for the Attempt.',
    special: true,
  },
  mercury: {
    type: 'mercury',
    name: 'Mercury',
    ability: 'Scores an additional 30 points if this stone moved to complete the mill.',
    special: true,
  },
  crown: {
    type: 'crown',
    name: 'Sovereign',
    ability: 'Doubles its own scoring contribution when the action completes two or more mills at once.',
    special: true,
  },
  emerald: {
    type: 'emerald',
    name: 'Emerald',
    ability: 'Scores an additional 5 points for each adjacent vacant position.',
    special: true,
  },
  sapphire: {
    type: 'sapphire',
    name: 'Sapphire',
    ability: 'Scores an additional 15 points if this line has not yet scored this Measure.',
    special: true,
  },
  prism: {
    type: 'prism',
    name: 'Prism',
    ability: 'Wild. It completes a mill with any one color. A line of only prisms is not a mill.',
    special: true,
  },
};

export const STONE_TYPES = Object.keys(STONE_DEFS) as StoneType[];

export const SPECIAL_TYPES: StoneType[] = STONE_TYPES.filter((type) => STONE_DEFS[type].special);

export interface RelicDef {
  id: RelicId;
  name: string;
  effect: string;
}

export const RELIC_DEFS: Record<RelicId, RelicDef> = {
  ouroboros: {
    id: 'ouroboros',
    name: 'Ouroboros',
    effect: 'Reformed mills score ×2.',
  },
  'twin-crown': {
    id: 'twin-crown',
    name: 'Twin Crown',
    effect: 'When one action completes two mills, both score ×3.',
  },
  'architects-seal': {
    id: 'architects-seal',
    name: "Architect's Seal",
    effect: 'Every distinct scoring line completed this Measure adds 10 points to each subsequent mill.',
  },
  'opening-move': {
    id: 'opening-move',
    name: 'Opening Move',
    effect: 'The first mill-scoring action of each Measure awards an additional 30 points.',
  },
  traveler: {
    id: 'traveler',
    name: 'Traveler',
    effect: 'Mills completed by a move gain 15 additional points each.',
  },
  brotherhood: {
    id: 'brotherhood',
    name: 'Brotherhood',
    effect: 'Mills of three stones of the same type score ×2.',
  },
  communion: {
    id: 'communion',
    name: 'Communion',
    effect: 'Mills of three different stone types score ×2.',
  },
  'empty-throne': {
    id: 'empty-throne',
    name: 'Empty Throne',
    effect: 'Mills score ×2 while five or fewer stones occupy the board.',
  },
  'merchants-coin': {
    id: 'merchants-coin',
    name: "Merchant's Coin",
    effect: 'Earn $1 the first time each distinct mill scores in a Measure.',
  },
  'alchemists-eye': {
    id: 'alchemists-eye',
    name: "Alchemist's Eye",
    effect: 'Mills containing a Prism gain 20 additional points.',
  },
  hourglass: {
    id: 'hourglass',
    name: 'Hourglass',
    effect: 'Begin every Measure with three additional actions.',
  },
  'master-mason': {
    id: 'master-mason',
    name: 'Master Mason',
    effect: 'Every mill gains 15 additional points.',
  },
  perpetuity: {
    id: 'perpetuity',
    name: 'Perpetuity',
    effect: 'Resonance retention cannot fall below 100%.',
  },
  amplifier: {
    id: 'amplifier',
    name: 'Amplifier',
    effect: 'Resonance retention gains 20 percentage points.',
  },
  isolation: {
    id: 'isolation',
    name: 'Isolation',
    effect: 'A mill with no connection to another completed mill scores ×2.',
  },
  aftershock: {
    id: 'aftershock',
    name: 'Aftershock',
    effect: 'The farthest mill reached by resonance scores its resonance again.',
  },
  'ouroboric-echo': {
    id: 'ouroboric-echo',
    name: 'Ouroboric Echo',
    effect: 'A mill that has already scored this Measure can send resonance at half its score.',
  },
  'the-hermit': {
    id: 'the-hermit',
    name: 'The Hermit',
    effect: 'Every mill gains 3 points for each empty point on the board.',
  },
};

export const RELIC_IDS = Object.keys(RELIC_DEFS) as RelicId[];

export const ROUND_TARGETS: readonly number[] = [60, 90, 120, 150, 200, 260, 340, 440, 600];

export const PRICES = {
  stone: 3,
  relic: 5,
  mastery: 4,
  carve: 3,
  cull: 4,
  dye: 3,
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
    effect: 'Add an ordinary Stone of a color you choose. It starts at 10.',
    price: PRICES.carve,
  },
  cull: {
    id: 'cull',
    name: 'Cull',
    effect: 'Remove a stone, and everything cut into it, for the rest of the Attempt.',
    price: PRICES.cull,
  },
  dye: {
    id: 'dye',
    name: 'Dye',
    effect: 'Change a stone\'s color. Its value and inscriptions stay.',
    price: PRICES.dye,
  },
  replicate: {
    id: 'replicate',
    name: 'Replicate',
    effect: 'Copy a stone, including its value and every inscription.',
    price: PRICES.replicate,
  },
  polish: {
    id: 'polish',
    name: 'Polish',
    effect: 'Add 10 to a stone\'s base value. Its color and inscriptions stay.',
    price: PRICES.polish,
  },
};

export const SERVICE_IDS = Object.keys(SERVICE_DEFS) as ServiceId[];

export const STARTING_MONEY = 6;
export const STARTING_ACTIONS = 14;
export const HOURGLASS_ACTIONS = 3;
export const HAND_SIZE = 4;
export const BASE_VALUE = 10;

/** Starting color counts. Weights are relative and currently sum to 100. */
export const STARTING_BAGS: readonly { counts: readonly [number, number, number]; weight: number }[] = [
  { counts: [5, 5, 5], weight: 15 },
  { counts: [7, 5, 3], weight: 25 },
  { counts: [8, 5, 2], weight: 25 },
  { counts: [7, 6, 2], weight: 20 },
  { counts: [9, 4, 2], weight: 15 },
];

export interface EngravingDef {
  id: EngravingId;
  name: string;
  effect: string;
  price: number;
}

export const ENGRAVING_DEFS: Record<EngravingId, EngravingDef> = {
  empowered: {
    id: 'empowered',
    name: 'Empowered',
    effect: 'The occupying stone gains +20 points whenever it scores.',
    price: 4,
  },
  gilded: {
    id: 'gilded',
    name: 'Gilded',
    effect: 'Earn $1 whenever the occupying stone scores. The stone still scores its points.',
    price: 4,
  },
  royal: {
    id: 'royal',
    name: 'Royal',
    effect: "Doubles the occupying stone's own scoring contribution. It does not multiply the whole mill.",
    price: 5,
  },
  prismatic: {
    id: 'prismatic',
    name: 'Prismatic',
    effect: 'The occupying stone is wild while it stands here. It keeps its color and inscriptions when it leaves.',
    price: 5,
  },
  infusion: {
    id: 'infusion',
    name: 'Infusion',
    effect: 'The occupying stone permanently gains +2 base value whenever it scores here.',
    price: 5,
  },
  momentum: {
    id: 'momentum',
    name: 'Momentum',
    effect: 'The occupying stone gains +30 points when it is moved into this point to complete a mill.',
    price: 4,
  },
  foundation: {
    id: 'foundation',
    name: 'Foundation',
    effect: 'The occupying stone gains +40 points when it is placed from the hand onto this point to complete a mill.',
    price: 4,
  },
  discovery: {
    id: 'discovery',
    name: 'Discovery',
    effect: 'The occupying stone gains +30 points when its scoring line has not yet scored this Measure.',
    price: 4,
  },
  conductor: {
    id: 'conductor',
    name: 'Conductor',
    effect: 'Resonance passing through this point keeps an extra 15 percentage points.',
    price: 5,
  },
  'amplifying-seal': {
    id: 'amplifying-seal',
    name: 'Amplifying Seal',
    effect: 'Resonance passing through this point gains 30 points after retention.',
    price: 5,
  },
};

export const ENGRAVING_IDS = Object.keys(ENGRAVING_DEFS) as EngravingId[];

/** Every special cut into the stone, ignoring Ordinary. */
export function enhancementsOf(stone: Pick<Stone, 'type' | 'enhancements'>): StoneType[] {
  const list: StoneType[] = [];
  if (stone.type !== 'ordinary') list.push(stone.type);
  for (const extra of stone.enhancements ?? []) {
    if (extra !== 'ordinary' && !list.includes(extra)) list.push(extra);
  }
  return list;
}

export function hasEnhancement(stone: Pick<Stone, 'type' | 'enhancements'>, type: StoneType): boolean {
  if (type === 'ordinary') return enhancementsOf(stone).length === 0;
  return enhancementsOf(stone).includes(type);
}

/** Brotherhood and Communion compare this signature. Ordinary is its own signature. */
export function stoneSignature(stone: Pick<Stone, 'type' | 'enhancements'>): string {
  const extras = enhancementsOf(stone);
  return extras.length ? extras.slice().sort().join('+') : 'ordinary';
}

export function stoneTitle(stone: Pick<Stone, 'type' | 'enhancements'>): string {
  const extras = enhancementsOf(stone);
  if (!extras.length) return 'Ordinary';
  return extras.map((type) => STONE_DEFS[type].name).join(' · ');
}

export function targetForRound(round: number): number {
  if (round <= 9) return ROUND_TARGETS[Math.max(0, round - 1)];
  let target = ROUND_TARGETS[8];
  for (let current = 10; current <= round; current++) {
    target = Math.round(target * 1.5);
  }
  return target;
}

/** $7, plus $1 for every two unused actions, capped at $3. */
export function clearReward(actionsLeft: number): number {
  return 7 + Math.min(3, Math.floor(Math.max(0, actionsLeft) / 2));
}

export function hasRelic(relics: readonly RelicId[], id: RelicId): boolean {
  return relics.includes(id);
}

export interface FormationDef {
  id: FormationId;
  name: string;
  shout: string;
  requirement: string;
  /** Level 1 bonus. Double Mill is per scoring line. Spectrum and Perfect Ring are flat awards. */
  base: number;
  /** Added for each mastery level above 1. */
  perLevel: number;
}

export const FORMATION_DEFS: Record<FormationId, FormationDef> = {
  simple: {
    id: 'simple',
    name: 'Simple Mill',
    shout: 'SIMPLE MILL',
    requirement: 'Complete one new mill that stands alone.',
    base: 0,
    perLevel: 10,
  },
  double: {
    id: 'double',
    name: 'Double Mill',
    shout: 'DOUBLE MILL',
    requirement: 'Complete two mills with one action.',
    base: 20,
    perLevel: 15,
  },
  linked: {
    id: 'linked',
    name: 'Linked Mill',
    shout: 'LINKED MILL',
    requirement: 'Complete a new mill that shares a stone with a mill still standing.',
    base: 30,
    perLevel: 15,
  },
  restoration: {
    id: 'restoration',
    name: 'Restoration',
    shout: 'RESTORATION',
    requirement: 'Break a mill that has already scored, then form it again.',
    base: -5,
    perLevel: 10,
  },
  spectrum: {
    id: 'spectrum',
    name: 'Spectrum',
    shout: 'SPECTRUM',
    requirement: 'Have a red mill, a blue mill, and a green mill standing at once.',
    base: 150,
    perLevel: 50,
  },
  'perfect-ring': {
    id: 'perfect-ring',
    name: 'Perfect Ring',
    shout: 'PERFECT RING',
    requirement: 'Complete all four sides of one square.',
    base: 300,
    perLevel: 100,
  },
};

export const FORMATION_IDS = Object.keys(FORMATION_DEFS) as FormationId[];

export function formationBonus(id: FormationId, level: number): number {
  const def = FORMATION_DEFS[id];
  return def.base + Math.max(0, Math.floor(level) - 1) * def.perLevel;
}

export function emptyFormationLevels(level: number): FormationLevels {
  return {
    simple: level,
    double: level,
    linked: level,
    restoration: level,
    spectrum: level,
    'perfect-ring': level,
  };
}
