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
    effect: 'When one action completes two or more mills, each scores ×4.',
  },
  'architects-seal': {
    id: 'architects-seal',
    name: "Architect's Seal",
    rarity: 'uncommon',
    effect: 'Every distinct scoring line completed this Measure adds 15 points to each subsequent direct mill.',
  },
  'opening-move': {
    id: 'opening-move',
    name: 'Opening Move',
    rarity: 'common',
    effect: 'The first direct mill of each Measure scores ×3.',
  },
  traveler: {
    id: 'traveler',
    name: 'Traveler',
    rarity: 'common',
    effect: 'Every stone glides: it may slide straight along a line over empty points. Direct mills completed by a move gain 30 points each.',
  },
  brotherhood: {
    id: 'brotherhood',
    name: 'Brotherhood',
    rarity: 'uncommon',
    effect: 'A direct mill scores ×3 when all three of its stones share an inscription.',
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
    effect: 'Direct mills score ×3 while five or fewer stones occupy the board.',
  },
  'merchants-coin': {
    id: 'merchants-coin',
    name: "Merchant's Coin",
    rarity: 'common',
    effect: 'When you keep a Measure, earn $1 for every $5 you hold, up to $4.',
  },
  'alchemists-eye': {
    id: 'alchemists-eye',
    name: "Alchemist's Eye",
    rarity: 'common',
    effect: 'A direct mill with a wild stone in it scores ×2.',
  },
  hourglass: {
    id: 'hourglass',
    name: 'Hourglass',
    rarity: 'rare',
    effect: 'Begin every Measure with two additional actions.',
  },
  'master-mason': {
    id: 'master-mason',
    name: 'Master Mason',
    rarity: 'common',
    effect: 'Every direct mill gains 30 additional points.',
  },
  perpetuity: {
    id: 'perpetuity',
    name: 'Perpetuity',
    rarity: 'legendary',
    effect: 'Resonance retention cannot fall below 125%.',
  },
  amplifier: {
    id: 'amplifier',
    name: 'Amplifier',
    rarity: 'rare',
    effect: 'Resonance retention gains 40 percentage points.',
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
    effect: 'The farthest mill reached by resonance scores its resonance twice more. Extra road points are not copied.',
  },
  'ouroboric-echo': {
    id: 'ouroboric-echo',
    name: 'Ouroboric Echo',
    rarity: 'rare',
    effect: 'A restored mill can send resonance at its full direct score.',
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
    effect: 'Simple Mills gain 20 points for each level of Simple mastery.',
  },
  'the-grand-design': {
    id: 'the-grand-design',
    name: 'The Grand Design',
    rarity: 'rare',
    effect: 'A direct mill gains +40 points for every different formation already scored this Measure.',
  },
  'the-ninth-bell': {
    id: 'the-ninth-bell',
    name: 'The Ninth Bell',
    rarity: 'rare',
    effect: 'Direct mills completed while one action remains score ×4, once a Measure.',
  },
  'the-rosetta-stone': {
    id: 'the-rosetta-stone',
    name: 'The Rosetta Stone',
    rarity: 'rare',
    effect: 'Doubles every formation bonus from mastery, at every level, including Spectrum, Equilibrium and Perfect Ring. Penalties and resonance retention are unchanged.',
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
    effect: 'Each Perfect Ring this Measure is multiplied by one more than the number of different rings completed, including itself. The first is ×2.',
  },
  'threefold-pact': {
    id: 'threefold-pact',
    name: 'Threefold Pact',
    rarity: 'uncommon',
    effect: 'Completing Spectrum raises Simple, Double, Linked, and Restoration mastery by one level each after this action.',
  },
  'the-changeling': {
    id: 'the-changeling',
    name: 'The Changeling',
    rarity: 'uncommon',
    effect: 'An Exchange scores ×3.',
  },
  'the-keystone': {
    id: 'the-keystone',
    name: 'The Keystone',
    rarity: 'rare',
    effect: 'A Bridge scores ×4 and permanently raises Bridge mastery by one level after scoring.',
  },
  'the-tripod': {
    id: 'the-tripod',
    name: 'The Tripod',
    rarity: 'uncommon',
    effect: 'Direct mills score ×2 while two mills stand apart with no shared stones, or ×4 with three such mills.',
  },
  'the-menagerie': {
    id: 'the-menagerie',
    name: 'The Menagerie',
    rarity: 'uncommon',
    effect: 'A direct mill of three different innate types, none of them a plain Stone, scores ×3.',
  },
  'the-unremarkable': {
    id: 'the-unremarkable',
    name: 'The Unremarkable',
    rarity: 'common',
    effect: 'An innate Stone gains its own base value again whenever it activates, inscribed or not.',
  },
  'second-life': {
    id: 'second-life',
    name: 'Second Life',
    rarity: 'uncommon',
    effect: 'The first two innate Ember departures each Measure return to hand or the top of the bag. Turn a plain Stone into an Ember on arrival.',
  },
  'hall-of-mirrors': {
    id: 'hall-of-mirrors',
    name: 'Hall of Mirrors',
    rarity: 'rare',
    effect: 'A Mirror also reads the inscriptions of the stone it copies, beside its own. On arrival, your plainest innate Stone becomes a Mirror.',
  },
  'gilded-lineage': {
    id: 'gilded-lineage',
    name: 'Gilded Lineage',
    rarity: 'uncommon',
    effect: 'An innate Gold stone earns twice what its Gold ability pays. Turn a plain Stone into Gold on arrival.',
  },
  redoubled: {
    id: 'redoubled',
    name: 'Redoubled',
    rarity: 'rare',
    effect: 'An innate Ruby grows three times as much: +15 when it scores, +45 in a Restoration. Turn a plain Stone into a Ruby on arrival.',
  },
  'sleight-of-hand': {
    id: 'sleight-of-hand',
    name: 'Sleight of Hand',
    rarity: 'rare',
    effect: 'Each direct mill completed by a swap gains 60 points. On arrival, your plainest innate Stone becomes a Trickster.',
  },
  'spirit-lantern': {
    id: 'spirit-lantern',
    name: 'Spirit Lantern',
    rarity: 'rare',
    effect: 'Each direct mill containing a ghost gains 80 points. On arrival, your plainest innate Stone becomes a Phantom.',
  },
  'the-last-word': {
    id: 'the-last-word',
    name: 'The Last Word',
    rarity: 'legendary',
    effect: 'Each original Eternal activation, including a Mirror copying Eternal, retriggers every other stone twice. Those retriggers do not continue. On arrival, your plainest innate Stone becomes an Eternal.',
  },
  'the-inheritance': {
    id: 'the-inheritance',
    name: 'The Inheritance',
    rarity: 'rare',
    effect: 'A stone bought or carved gains extra base value equal to half your highest stone, rounded down. Replicate does not.',
  },
  'the-collectors-eye': {
    id: 'the-collectors-eye',
    name: "The Collector's Eye",
    rarity: 'uncommon',
    effect: 'A direct mill gains +25 points for every distinct inscription among its stones.',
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
    effect: 'A stone with exactly one inscription triples its own contribution.',
  },
  'the-lapidary': {
    id: 'the-lapidary',
    name: 'The Lapidary',
    rarity: 'uncommon',
    effect: 'Buying an inscription also gives that stone +15 permanent base value.',
  },
  'the-prodigy': {
    id: 'the-prodigy',
    name: 'The Prodigy',
    rarity: 'rare',
    effect: 'Your highest-base-value stone triples its own contribution. Ties all qualify.',
  },
  'sympathetic-cut': {
    id: 'sympathetic-cut',
    name: 'Sympathetic Cut',
    rarity: 'common',
    effect: 'A stone gains +25 points for each inscription it shares with another stone in its direct mill.',
  },
  'chromatic-bridge': {
    id: 'chromatic-bridge',
    name: 'Chromatic Bridge',
    rarity: 'rare',
    effect: 'Resonance retention gains 30 percentage points for each different ordinary color among completed mills.',
  },
  'ancient-foundation': {
    id: 'ancient-foundation',
    name: 'Ancient Foundation',
    rarity: 'uncommon',
    effect: 'A stone gains +6 points for every completed action it has stayed on its current point.',
  },
  'the-junction': {
    id: 'the-junction',
    name: 'The Junction',
    rarity: 'uncommon',
    effect: 'A direct mill gains +50 points for every other completed mill that shares one of its points.',
  },
  'the-chisel': {
    id: 'the-chisel',
    name: 'The Chisel',
    rarity: 'uncommon',
    effect: 'A direct mill gains +40 points for every engraving on its three points.',
  },
  'the-long-road': {
    id: 'the-long-road',
    name: 'The Long Road',
    rarity: 'rare',
    effect: 'A resonance recipient gains +60 points for every connection traveled. Those points do not travel onward.',
  },
  'harmonic-crown': {
    id: 'harmonic-crown',
    name: 'Harmonic Crown',
    rarity: 'rare',
    effect: 'Double Mills, Linked Mills and Bridges send resonance at three times their starting pulse, and so does an Exchange onto a standing mill. Restored mills still need Ouroboric Echo.',
  },
  'the-returning-note': {
    id: 'the-returning-note',
    name: 'The Returning Note',
    rarity: 'legendary',
    effect: 'The first resonance recipient retriggers its highest-base-value stone once, for five times its score. That score stands alone.',
  },
  'the-collector': {
    id: 'the-collector',
    name: 'The Collector',
    rarity: 'uncommon',
    effect: 'A direct mill gains +10 points for every different innate type in your collection.',
  },
  'crownless-fortune': {
    id: 'crownless-fortune',
    name: 'Crownless Fortune',
    rarity: 'rare',
    effect: 'A direct mill gains +5 points for every dollar held when the action begins.',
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
    effect: 'Direct mills score ×2 while your collection holds ten or fewer stones.',
  },
  'the-hoarder': {
    id: 'the-hoarder',
    name: 'The Hoarder',
    rarity: 'uncommon',
    effect: 'A direct mill gains +3 points for every stone in your collection.',
  },
  'the-dividend': {
    id: 'the-dividend',
    name: 'The Dividend',
    rarity: 'rare',
    effect: 'Every $8 spent in a Workshop visit grants one action next Measure. Free purchases do not count.',
  },
  'the-mint': {
    id: 'the-mint',
    name: 'The Mint',
    rarity: 'common',
    effect: 'Earn $2 for each ordinary color that scores in a Measure after the first.',
  },
  trinity: {
    id: 'trinity',
    name: 'Trinity',
    rarity: 'legendary',
    effect: 'Three stones of three different ordinary colors form a mill when none of them is wild, and that mill scores ×3. It is multicolored, not red, blue, and green at once.',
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
    effect: 'A direct mill with one wild stone scores ×2; with two, ×4.',
  },
  'the-pendulum': {
    id: 'the-pendulum',
    name: 'The Pendulum',
    rarity: 'uncommon',
    effect: 'A direct mill scores ×3 when this scoring action switches between placement and movement.',
  },
  'the-accompanist': {
    id: 'the-accompanist',
    name: 'The Accompanist',
    rarity: 'rare',
    effect: 'The first helpful use of your instrument each Measure grants three actions.',
  },
  'the-unplayed': {
    id: 'the-unplayed',
    name: 'The Unplayed',
    rarity: 'common',
    effect: 'A direct mill gains +30 points for every matching ordinary stone still in hand after the play, before the draw.',
  },
  'the-colorless-crown': {
    id: 'the-colorless-crown',
    name: 'The Colorless Crown',
    rarity: 'rare',
    effect: 'A naturally prismatic stone triples its own contribution. A wild inscription does not. On arrival, your plainest stone becomes prismatic.',
  },
  // ── Discarding ──
  // Every discard resolves in one order, documented at resolveDiscard in src/game/game.ts.
  'the-wastebasket': {
    id: 'the-wastebasket',
    name: 'The Wastebasket',
    rarity: 'common',
    effect: 'The first discard of each Measure costs no action. It still counts as an action for everything that counts actions, such as Instability.',
  },
  'the-pawnbroker': {
    id: 'the-pawnbroker',
    name: 'The Pawnbroker',
    rarity: 'uncommon',
    effect: 'Earn $1 whenever you discard a stone, $2 for one with an inscription. At most $4 a Measure.',
  },
  'the-kaleidoscope': {
    id: 'the-kaleidoscope',
    name: 'The Kaleidoscope',
    rarity: 'rare',
    effect: 'Once a red, a blue and a green stone have been discarded in a Measure, gain four actions. Once a Measure.',
  },
  'the-curator': {
    id: 'the-curator',
    name: 'The Curator',
    rarity: 'uncommon',
    effect: 'When you discard, look at the next two stones in the bag and take one as the replacement. The other goes to the bottom of the bag. With one stone left, you draw it.',
  },
  'the-limners-brush': {
    id: 'the-limners-brush',
    name: "The Limner's Brush",
    rarity: 'rare',
    effect: 'A stone drawn to replace a discard is wild until it is played, discarded or the Measure ends.',
  },
  'the-phoenix': {
    id: 'the-phoenix',
    name: 'The Phoenix',
    rarity: 'legendary',
    effect: 'The first time in a Measure that an action ends with the bag empty and a stone in the discard pile, the pile is shuffled back into the bag and each of its stones permanently gains +5 base value.',
  },
  'the-inkwell': {
    id: 'the-inkwell',
    name: 'The Inkwell',
    rarity: 'common',
    effect: 'A stone drawn to replace a discard permanently gains +5 base value.',
  },
  'the-undertaker': {
    id: 'the-undertaker',
    name: 'The Undertaker',
    rarity: 'uncommon',
    effect: 'Every direct mill gains +15 points for each stone in the discard pile.',
  },
  'the-chromatic-funeral': {
    id: 'the-chromatic-funeral',
    name: 'The Chromatic Funeral',
    rarity: 'rare',
    effect: 'Each ordinary color discarded this Measure adds +15% to every later direct mill (+45% at most), after its multipliers, rounded down.',
  },
  'apprentice': {
    id: 'apprentice',
    name: 'The Apprentice',
    rarity: 'common',
    effect: 'Each Simple Mill permanently adds 2 points to future direct mills.',
  },
  'historian': {
    id: 'historian',
    name: 'The Historian',
    rarity: 'uncommon',
    effect: 'Each distinct direct formation scored per Measure permanently adds 5 points to future direct mills.',
  },
  'scavenger': {
    id: 'scavenger',
    name: 'The Scavenger',
    rarity: 'uncommon',
    effect: 'Each discard permanently adds 3 points to direct mills.',
  },
  'ashes-to-ashes': {
    id: 'ashes-to-ashes',
    name: 'Ashes to Ashes',
    rarity: 'uncommon',
    effect: 'Each stone culled in the Workshop permanently adds 15 points to direct mills.',
  },
  'butcher': {
    id: 'butcher',
    name: 'The Butcher',
    rarity: 'uncommon',
    effect: 'Culling a stone shares its entire base value as permanent growth among the remaining stones, in bag order.',
  },
  'miser': {
    id: 'miser',
    name: 'The Miser',
    rarity: 'uncommon',
    effect: 'Leave the Workshop without a purchase to permanently add 20 points to direct mills. Restocks are allowed.',
  },
  'crimson-harvest': {
    id: 'crimson-harvest',
    name: 'Crimson Harvest',
    rarity: 'common',
    effect: 'The first direct red mill each Measure gives its stones +3 permanent base value.',
  },
  'blue-moon': {
    id: 'blue-moon',
    name: 'Blue Moon',
    rarity: 'uncommon',
    effect: 'Every third direct blue mill in a Measure grants an action.',
  },
  'emerald-ledger': {
    id: 'emerald-ledger',
    name: 'Emerald Ledger',
    rarity: 'common',
    effect: 'Earn $2 for each of the first two direct green mills each Measure.',
  },
  'understudy': {
    id: 'understudy',
    name: 'The Understudy',
    rarity: 'uncommon',
    effect: 'Your first Trickster swap each Measure refunds an action. On arrival, turn a plain Stone into a Trickster.',
  },
  'haunted-ground': {
    id: 'haunted-ground',
    name: 'Haunted Ground',
    rarity: 'rare',
    effect: 'Phantom ghosts last three more actions after the slide instead of one. Turn a plain Stone into a Phantom on arrival.',
  },
  'furnace': {
    id: 'furnace',
    name: 'The Furnace',
    rarity: 'uncommon',
    effect: 'When an Ember burns out, split its base value as permanent growth between its two companions in the first mill it scored. Turn a plain Stone into an Ember on arrival.',
  },
  'royal-blood': {
    id: 'royal-blood',
    name: 'Royal Blood',
    rarity: 'uncommon',
    effect: 'When an innate Ruby grows from its ability, another Ruby gains half that growth, rounded down. Turn up to two plain Stones into Rubies on arrival.',
  },
  'kings-decree': {
    id: 'kings-decree',
    name: 'King’s Decree',
    rarity: 'rare',
    effect: 'A Crown also doubles its mill if another completed mill stands beside it. Turn a plain Stone into a Crown on arrival.',
  },
  'looking-glass': {
    id: 'looking-glass',
    name: 'Looking Glass',
    rarity: 'uncommon',
    effect: 'A Mirror uses the higher of its base value and that of the stone it copies. Turn a plain Stone into a Mirror on arrival.',
  },
  'common-man': {
    id: 'common-man',
    name: 'The Common Man',
    rarity: 'common',
    effect: 'Begin each Measure with one extra action per five innate plain Stones in your collection.',
  },
  'ferryman': {
    id: 'ferryman',
    name: 'The Ferryman',
    rarity: 'rare',
    effect: 'Once per Measure, move to any open, nonadjacent point. A normal glide does not spend the crossing. Color rules still apply.',
  },
  'secret-passage': {
    id: 'secret-passage',
    name: 'Secret Passage',
    rarity: 'uncommon',
    effect: 'You may slide between opposite points on the same ring. Color and binding rules still apply.',
  },
  'shopkeepers-favor': {
    id: 'shopkeepers-favor',
    name: 'Shopkeeper’s Favor',
    rarity: 'common',
    effect: 'The first restock of each Workshop visit is free.',
  },
  'last-rites': {
    id: 'last-rites',
    name: 'Last Rites',
    rarity: 'legendary',
    effect: 'Once per Attempt, replay a failed Measure with five extra actions. The Hollow silences this relic.',
  },
  'glass-house': {
    id: 'glass-house',
    name: 'Glass House',
    rarity: 'rare',
    effect: 'Direct mills score ×3 until a non-scoring action, including a discard, follows your first mill this Measure.',
  },
  'survivor': {
    id: 'survivor',
    name: 'The Survivor',
    rarity: 'uncommon',
    effect: 'Reach the target on your last action to permanently add 50 points to future direct mills.',
  },
  'event-horizon': {
    id: 'event-horizon',
    name: 'Event Horizon',
    rarity: 'rare',
    effect: 'When you cull a stone, one Void absorbs its base value permanently. Turn a plain Stone into a Void on arrival.',
  },
  'fools-gold': {
    id: 'fools-gold',
    name: 'Fool’s Gold',
    rarity: 'common',
    effect: 'Earn $3 when discarding a Gold stone. Turn a plain Stone into Gold on arrival.',
  },
  'compound-interest': {
    id: 'compound-interest',
    name: 'Compound Interest',
    rarity: 'uncommon',
    effect: 'Every $10 earned after acquisition permanently adds 5 points to direct mills. Spending never reduces it.',
  },
  'ransom': {
    id: 'ransom',
    name: 'The Ransom',
    rarity: 'common',
    effect: 'Receive $7 after culling a stone in the Workshop.',
  },
};

/** Relics built around the discard. */
export const DISCARD_RELICS: readonly RelicId[] = [
  'scavenger',
  'fools-gold',
  'the-wastebasket',
  'the-pawnbroker',
  'the-kaleidoscope',
  'the-curator',
  'the-limners-brush',
  'the-phoenix',
  'the-inkwell',
  'the-undertaker',
  'the-chromatic-funeral',
];

/** Values the discard relics use, kept together so balance work changes one place. */

/** Merchant's Coin: $1 for every this many dollars held when a Measure is kept, up to the cap. */
export const INTEREST = { per: 5, cap: 4 } as const;

export const DISCARD_VALUES = {
  /** The Pawnbroker: dollars per discarded stone, more for an inscribed one, and its cap per Measure. */
  pawnPlain: 1,
  pawn: 2,
  pawnCap: 4,
  /** The Kaleidoscope: actions once all three ordinary colors are discarded. */
  kaleidoscope: 4,
  /** The Phoenix: base value each returned stone gains. */
  phoenix: 5,
  /** The Inkwell: base value the replacement gains. */
  inkwell: 5,
  /** The Undertaker: points per stone in the discard pile, per direct mill. */
  undertaker: 15,
  /** The Chromatic Funeral: percent per distinct ordinary color discarded. */
  funeral: 15,
} as const;
