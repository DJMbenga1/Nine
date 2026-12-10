import type { Rarity, RelicId } from './types';

export interface RelicDef {
  id: RelicId;
  name: string;
  rarity: Rarity;
  effect: string;
}

/** Relic offers roll rarity first. Weights sum to 100. */
export const RELIC_OFFER_WEIGHTS: readonly { rarity: Rarity; weight: number }[] = [
  { rarity: 'common', weight: 45 },
  { rarity: 'uncommon', weight: 35 },
  { rarity: 'rare', weight: 17 },
  { rarity: 'legendary', weight: 3 },
];

export const RELIC_DEFS: Record<RelicId, RelicDef> = {
  ouroboros: {
    id: 'ouroboros',
    name: 'Ouroboros',
    rarity: 'uncommon',
    effect: 'Restored mills score ×2.',
  },
  'twin-crown': {
    id: 'twin-crown',
    name: 'Twin Crown',
    rarity: 'rare',
    effect: 'When one action completes two or more mills, each scores ×3.',
  },
  'architects-seal': {
    id: 'architects-seal',
    name: "Architect's Seal",
    rarity: 'uncommon',
    effect: 'Every distinct scoring line completed this Measure adds 10 points to each subsequent direct mill.',
  },
  'opening-move': {
    id: 'opening-move',
    name: 'Opening Move',
    rarity: 'common',
    effect: 'The first direct mill of each Measure awards an additional 30 points.',
  },
  traveler: {
    id: 'traveler',
    name: 'Traveler',
    rarity: 'common',
    effect: 'Direct mills completed by a move gain 15 additional points each.',
  },
  brotherhood: {
    id: 'brotherhood',
    name: 'Brotherhood',
    rarity: 'uncommon',
    effect: 'A direct mill scores ×2 when its stones share an inscription, or when none of them has one.',
  },
  communion: {
    id: 'communion',
    name: 'Communion',
    rarity: 'uncommon',
    effect: 'A direct mill of three different inscription profiles scores ×2. A stone with no inscription has an empty profile.',
  },
  'empty-throne': {
    id: 'empty-throne',
    name: 'Empty Throne',
    rarity: 'rare',
    effect: 'Direct mills score ×2 while five or fewer stones occupy the board.',
  },
  'merchants-coin': {
    id: 'merchants-coin',
    name: "Merchant's Coin",
    rarity: 'common',
    effect: 'Earn $1 the first time each distinct line scores in a Measure.',
  },
  'alchemists-eye': {
    id: 'alchemists-eye',
    name: "Alchemist's Eye",
    rarity: 'common',
    effect: 'A direct mill containing a Prism inscription gains 20 points. A naturally prismatic stone does not qualify.',
  },
  hourglass: {
    id: 'hourglass',
    name: 'Hourglass',
    rarity: 'rare',
    effect: 'Begin every Measure with three additional actions.',
  },
  'master-mason': {
    id: 'master-mason',
    name: 'Master Mason',
    rarity: 'common',
    effect: 'Every direct mill gains 15 additional points.',
  },
  perpetuity: {
    id: 'perpetuity',
    name: 'Perpetuity',
    rarity: 'legendary',
    effect: 'Resonance retention cannot fall below 100%.',
  },
  amplifier: {
    id: 'amplifier',
    name: 'Amplifier',
    rarity: 'rare',
    effect: 'Resonance retention gains 20 percentage points.',
  },
  isolation: {
    id: 'isolation',
    name: 'Isolation',
    rarity: 'uncommon',
    effect: 'A direct mill that shares no point with another completed mill scores ×2.',
  },
  aftershock: {
    id: 'aftershock',
    name: 'Aftershock',
    rarity: 'rare',
    effect: 'The farthest mill reached by resonance scores its resonance again. Extra road points are not copied.',
  },
  'ouroboric-echo': {
    id: 'ouroboric-echo',
    name: 'Ouroboric Echo',
    rarity: 'rare',
    effect: 'A restored mill can send resonance at half its direct score.',
  },
  'the-hermit': {
    id: 'the-hermit',
    name: 'The Hermit',
    rarity: 'common',
    effect: 'Every direct mill gains 3 points for each empty point on the board.',
  },
  'first-principles': {
    id: 'first-principles',
    name: 'First Principles',
    rarity: 'common',
    effect: 'Simple Mills score ×2.',
  },
  'the-grand-design': {
    id: 'the-grand-design',
    name: 'The Grand Design',
    rarity: 'rare',
    effect: 'A direct mill gains +10 points for every different formation already scored this Measure.',
  },
  'the-ninth-bell': {
    id: 'the-ninth-bell',
    name: 'The Ninth Bell',
    rarity: 'rare',
    effect: 'Discovering the ninth distinct line in a Measure awards the base value of every completed mill. Those awards do not retrigger or resonate.',
  },
  'the-rosetta-stone': {
    id: 'the-rosetta-stone',
    name: 'The Rosetta Stone',
    rarity: 'rare',
    effect: 'Doubles the scoring gained from mastery above level 1, including Spectrum and Perfect Ring. Resonance retention is unchanged.',
  },
  'the-second-draft': {
    id: 'the-second-draft',
    name: 'The Second Draft',
    rarity: 'uncommon',
    effect: 'A restored mill scores ×3 when at least one participating stone differs from the last time that line scored.',
  },
  'crown-of-rings': {
    id: 'crown-of-rings',
    name: 'Crown of Rings',
    rarity: 'rare',
    effect: 'Each Perfect Ring this Measure is multiplied by how many different rings have been completed, including itself. The first is ×1.',
  },
  'threefold-pact': {
    id: 'threefold-pact',
    name: 'Threefold Pact',
    rarity: 'uncommon',
    effect: 'Completing Spectrum raises the lowest of Simple, Double, Linked, and Restoration mastery by one level after this action.',
  },
  'the-menagerie': {
    id: 'the-menagerie',
    name: 'The Menagerie',
    rarity: 'uncommon',
    effect: 'A direct mill of three different innate stone types scores ×2.',
  },
  'the-unremarkable': {
    id: 'the-unremarkable',
    name: 'The Unremarkable',
    rarity: 'common',
    effect: 'An innate Stone gains +30 points whenever it activates, inscriptions included.',
  },
  'second-life': {
    id: 'second-life',
    name: 'Second Life',
    rarity: 'uncommon',
    effect: 'The first innate Ember that would leave the board each Measure returns to your hand instead, or to the top of the bag if the hand is full.',
  },
  'hall-of-mirrors': {
    id: 'hall-of-mirrors',
    name: 'Hall of Mirrors',
    rarity: 'rare',
    effect: 'A Mirror copies the following stone when the preceding stone has no innate ability to copy. A Mirror is never a copy.',
  },
  'gilded-lineage': {
    id: 'gilded-lineage',
    name: 'Gilded Lineage',
    rarity: 'uncommon',
    effect: 'An innate Gold stone earns an extra $1 whenever its Gold ability pays.',
  },
  redoubled: {
    id: 'redoubled',
    name: 'Redoubled',
    rarity: 'rare',
    effect: 'An innate Ruby gains +10 permanent base value instead of +5. Other growth is unchanged.',
  },
  'the-last-word': {
    id: 'the-last-word',
    name: 'The Last Word',
    rarity: 'legendary',
    effect: 'Each original Eternal activation, including a Mirror copying Eternal, retriggers every other stone twice. Those retriggers do not continue.',
  },
  'the-inheritance': {
    id: 'the-inheritance',
    name: 'The Inheritance',
    rarity: 'rare',
    effect: 'A stone bought or carved gains extra base value equal to 20% of your highest stone, rounded down. Replicate does not.',
  },
  'the-collectors-eye': {
    id: 'the-collectors-eye',
    name: "The Collector's Eye",
    rarity: 'uncommon',
    effect: 'A direct mill gains +10 points for every distinct inscription among its stones.',
  },
  'the-unadorned': {
    id: 'the-unadorned',
    name: 'The Unadorned',
    rarity: 'common',
    effect: 'A stone with no inscriptions gains +15 points whenever it activates.',
  },
  'the-single-cut': {
    id: 'the-single-cut',
    name: 'The Single Cut',
    rarity: 'uncommon',
    effect: 'A stone with exactly one inscription doubles its own contribution.',
  },
  'the-lapidary': {
    id: 'the-lapidary',
    name: 'The Lapidary',
    rarity: 'uncommon',
    effect: 'Buying an inscription also gives that stone +10 permanent base value.',
  },
  'the-prodigy': {
    id: 'the-prodigy',
    name: 'The Prodigy',
    rarity: 'rare',
    effect: 'Your highest-base-value stone doubles its own contribution. Ties all qualify.',
  },
  'sympathetic-cut': {
    id: 'sympathetic-cut',
    name: 'Sympathetic Cut',
    rarity: 'common',
    effect: 'A stone gains +10 points for each inscription it shares with another stone in its direct mill.',
  },
  'chromatic-bridge': {
    id: 'chromatic-bridge',
    name: 'Chromatic Bridge',
    rarity: 'rare',
    effect: 'Resonance keeps an extra 50 percentage points when it crosses between mills of different ordinary colors.',
  },
  'ancient-foundation': {
    id: 'ancient-foundation',
    name: 'Ancient Foundation',
    rarity: 'uncommon',
    effect: 'A stone gains +3 points for every completed action it has stayed on its current point.',
  },
  'the-junction': {
    id: 'the-junction',
    name: 'The Junction',
    rarity: 'uncommon',
    effect: 'A direct mill gains +30 points for every other completed mill that shares one of its points.',
  },
  'the-chisel': {
    id: 'the-chisel',
    name: 'The Chisel',
    rarity: 'uncommon',
    effect: 'A direct mill gains +15 points for every engraving on its three points.',
  },
  'the-long-road': {
    id: 'the-long-road',
    name: 'The Long Road',
    rarity: 'rare',
    effect: 'A resonance recipient gains +20 points for every connection traveled. Those points do not travel onward.',
  },
  'harmonic-crown': {
    id: 'harmonic-crown',
    name: 'Harmonic Crown',
    rarity: 'rare',
    effect: 'Mills completed together in a Double Mill or larger send resonance at twice their starting pulse. Restored mills still need Ouroboric Echo.',
  },
  'the-returning-note': {
    id: 'the-returning-note',
    name: 'The Returning Note',
    rarity: 'legendary',
    effect: 'The first resonance recipient retriggers its highest-base-value stone once. That score stands alone.',
  },
  'the-collector': {
    id: 'the-collector',
    name: 'The Collector',
    rarity: 'uncommon',
    effect: 'A direct mill gains +5 points for every different innate type in your collection.',
  },
  'crownless-fortune': {
    id: 'crownless-fortune',
    name: 'Crownless Fortune',
    rarity: 'rare',
    effect: 'A direct mill gains +2 points for every dollar held when the action begins.',
  },
  'the-bargain': {
    id: 'the-bargain',
    name: 'The Bargain',
    rarity: 'rare',
    effect: 'The first service of each Workshop visit is free. Stones and inscriptions are not services.',
  },
  'small-fortune': {
    id: 'small-fortune',
    name: 'Small Fortune',
    rarity: 'rare',
    effect: 'Direct mills score ×2 while your collection holds nine or fewer stones.',
  },
  'the-hoarder': {
    id: 'the-hoarder',
    name: 'The Hoarder',
    rarity: 'uncommon',
    effect: 'A direct mill gains +5 points for every stone in your collection above 15.',
  },
  'the-dividend': {
    id: 'the-dividend',
    name: 'The Dividend',
    rarity: 'rare',
    effect: 'Every $5 spent in a Workshop visit grants one action next Measure. Free purchases do not count.',
  },
  'the-mint': {
    id: 'the-mint',
    name: 'The Mint',
    rarity: 'common',
    effect: 'Earn $2 the first time each of red, blue, and green scores during a Measure.',
  },
  trinity: {
    id: 'trinity',
    name: 'Trinity',
    rarity: 'legendary',
    effect: 'Three stones of three different ordinary colors form a mill when none of them is wild. That mill is multicolored, not red, blue, and green at once.',
  },
  monochrome: {
    id: 'monochrome',
    name: 'Monochrome',
    rarity: 'uncommon',
    effect: 'A direct mill gains +5 points for every stone in your collection of its ordinary color.',
  },
  'the-wild-court': {
    id: 'the-wild-court',
    name: 'The Wild Court',
    rarity: 'rare',
    effect: 'A direct mill with exactly two wild stones scores ×2.',
  },
  'the-pendulum': {
    id: 'the-pendulum',
    name: 'The Pendulum',
    rarity: 'uncommon',
    effect: 'A direct mill scores ×2 when this scoring action switches between placement and movement.',
  },
  'the-accompanist': {
    id: 'the-accompanist',
    name: 'The Accompanist',
    rarity: 'rare',
    effect: 'The first helpful use of your instrument each Measure grants one action.',
  },
  'the-unplayed': {
    id: 'the-unplayed',
    name: 'The Unplayed',
    rarity: 'common',
    effect: 'A direct mill gains +10 points for every matching ordinary stone still in hand after the play, before the draw.',
  },
  'the-colorless-crown': {
    id: 'the-colorless-crown',
    name: 'The Colorless Crown',
    rarity: 'rare',
    effect: 'A naturally prismatic stone doubles its own contribution. A wild inscription does not.',
  },
};
