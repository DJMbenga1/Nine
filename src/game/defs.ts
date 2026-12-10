import type { RelicId, StoneType } from './types';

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
    name: 'Golden',
    ability: 'Earn $1 whenever this stone scores. It still scores its base value.',
    special: true,
  },
  ruby: {
    type: 'ruby',
    name: 'Ruby',
    ability: 'Permanently gains +2 base value whenever it scores. The bonus lasts for the run.',
    special: true,
  },
  mercury: {
    type: 'mercury',
    name: 'Mercury',
    ability: 'Scores an additional 40 points if this stone moved to complete the mill.',
    special: true,
  },
  crown: {
    type: 'crown',
    name: 'Crown',
    ability: 'Doubles its own scoring contribution when the action completes two mills at once.',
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
    ability: 'Scores an additional 15 points if this line has not yet scored this round.',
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
    effect: 'Every distinct scoring line completed this round adds 10 points to each subsequent mill.',
  },
  'opening-move': {
    id: 'opening-move',
    name: 'Opening Move',
    effect: 'The first mill-scoring action of each round awards an additional 30 points.',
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
    effect: 'Mills score ×3 while five or fewer stones occupy the board.',
  },
  'merchants-coin': {
    id: 'merchants-coin',
    name: "Merchant's Coin",
    effect: 'Earn $1 the first time each distinct mill scores in a round.',
  },
  'alchemists-eye': {
    id: 'alchemists-eye',
    name: "Alchemist's Eye",
    effect: 'Mills containing a Prism gain 20 additional points.',
  },
  hourglass: {
    id: 'hourglass',
    name: 'Hourglass',
    effect: 'Begin every round with three additional actions.',
  },
  'master-mason': {
    id: 'master-mason',
    name: 'Master Mason',
    effect: 'Every mill gains 15 additional points.',
  },
};

export const RELIC_IDS = Object.keys(RELIC_DEFS) as RelicId[];

export const ROUND_TARGETS: readonly number[] = [60, 90, 120, 150, 200, 260, 340, 440, 600];

export const PRICES = {
  stone: 3,
  relic: 5,
  mill: 4,
} as const;

export const STARTING_MONEY = 6;
export const STARTING_ACTIONS = 14;
export const HOURGLASS_ACTIONS = 3;
/** Flat points added to every mill a move completes, before multipliers. */
export const MOVEMENT_BONUS = 10;
export const HAND_SIZE = 4;
export const BASE_VALUE = 10;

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
