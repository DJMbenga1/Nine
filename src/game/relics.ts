import type { NatureGift, Rarity, RelicId } from './types';

export function ninthBellRule(count = 1): string {
  return `Once a Measure, each direct mill on your last action scores ×${4n ** BigInt(count)}, including its line bonus. Board awards are unchanged.`;
}

export interface RelicDef {
  id: RelicId;
  name: string;
  /** Expanded title for the Codex and the inspection tooltip. */
  fullName?: string;
  rarity: Rarity;
  effect: string;
  /** Nature conferred on acquisition, before the starting deal or by choice in the Workshop. */
  natureGift?: NatureGift['nature'];
}

export function relicNatureGift(relic: RelicId): NatureGift | undefined {
  const nature = RELIC_DEFS[relic].natureGift;
  if (nature) return { relic, nature, count: relic === 'royal-blood' ? 2 : 1 };
}

/** Relic offers roll rarity first. Weights sum to 100. */
export const RELIC_OFFER_WEIGHTS: readonly { rarity: Rarity; weight: number }[] = [
  { rarity: 'common', weight: 45 },
  { rarity: 'uncommon', weight: 35 },
  { rarity: 'rare', weight: 17 },
  { rarity: 'legendary', weight: 3 },
];

export const FLIGHT_LIMIT = 6;

/**
 * The three relics the Shopkeeper gives up with his lamp, out of the old game (src/firstGame.ts). An
 * Attempt that carries no pool deals from everything else: only a pool that names them can deal them.
 */
export const HIS_RELICS: readonly RelicId[] = ['the-ninth-lamp', 'the-running-mill', 'the-taken-men'];

/** Receipt order is the order of the six torn edges, then the punch and the signed page. */
export const RECEIPT_RELICS: readonly RelicId[] = [
  'borrowed-minute', 'pressed-flower', 'silvered-edge', 'third-wick',
  'unfinished-sum', 'cold-ember', 'brass-punch', 'next-pupil',
];
export const HIDDEN_RELICS: readonly RelicId[] = [...HIS_RELICS, ...RECEIPT_RELICS];

export const LION_RELICS = [
  'brass-hinge',
  'millwrights-axle',
  'ariadnes-spool',
  'camera-obscura',
  'promissory-note',
  'green-lion',
  'eurydices-farewell',
  'croesus-stater',
  'still-point',
] as const satisfies readonly RelicId[];
export type LionId = typeof LION_RELICS[number];

export const VIRTUE_RELICS = [
  'carpenters-square',
  'last-tessera',
  'trestle',
  'weavers-shuttle',
  'tide-clock',
  'regents-seal',
  'divining-rod',
  'picos-chameleon',
  'ovids-metamorphoses',
] as const satisfies readonly RelicId[];
export type VirtueId = typeof VIRTUE_RELICS[number];

export const STONEWORK_RELICS = [
  'honest-work', 'the-riverbed', 'the-journeyman', 'the-masons-oath', 'the-first-stone',
] as const satisfies readonly RelicId[];

/** The Shopkeeper’s Lamp counts to this, and multiplies by it. */
export const LAMP_COUNT = 9;
/** The most The Running Mill multiplies by. */
export const RUNNING_CAP = 5;

export const RELIC_DEFS: Record<RelicId, RelicDef> = {
  ouroboros: {
    id: 'ouroboros',
    name: 'Ouroboros',
    rarity: 'uncommon',
    effect: 'A mill formed again scores ×2.',
  },
  'twin-crown': {
    id: 'twin-crown',
    name: 'Twin Crown',
    rarity: 'rare',
    effect: 'Each line awarded Double Mill, Triple Mill or higher scores ×4.',
  },
  'architects-seal': {
    id: 'architects-seal',
    name: 'The Natal Chart',
    rarity: 'uncommon',
    effect: 'Each different line that scores directly this Measure adds +45 points to every later mill and replay this Measure.',
  },
  'opening-move': {
    id: 'opening-move',
    name: 'The First Ember',
    rarity: 'common',
    effect: 'The direct mills of your first scoring action each Measure score ×3.',
  },
  traveler: {
    id: 'traveler',
    name: 'The Wanderer\'s Staff',
    rarity: 'common',
    effect: 'Every stone can glide. Each direct mill formed by a move gains +30 points.',
  },
  brotherhood: {
    id: 'brotherhood',
    name: 'Brotherhood',
    rarity: 'uncommon',
    effect: 'A mill or replay scores ×3 when its three stones share an inscription.',
  },
  communion: {
    id: 'communion',
    name: 'Communion',
    rarity: 'uncommon',
    effect: 'A mill or replay scores ×2 when its three stones have three different sets of inscriptions. Having no inscription counts as a set.',
  },
  'empty-throne': {
    id: 'empty-throne',
    name: 'Empty Throne',
    rarity: 'rare',
    effect: 'Mills and replays score ×3 while there are 5 or fewer stones on the board.',
  },
  'merchants-coin': {
    id: 'merchants-coin',
    name: "The Faithful Obol",
    rarity: 'common',
    effect: 'When you complete a Measure, earn $1 for every $5 in your purse, up to $4.',
  },
  'alchemists-eye': {
    id: 'alchemists-eye',
    name: "Alchemist's Eye",
    rarity: 'common',
    effect: 'A mill or replay with a wild stone in it scores ×2.',
  },
  hourglass: {
    id: 'hourglass',
    name: 'Flamel\'s Hourglass',
    rarity: 'rare',
    effect: 'Begin each Measure with 2 extra actions.',
  },
  'master-mason': {
    id: 'master-mason',
    name: 'The Mason\'s Mark',
    rarity: 'common',
    effect: 'Each direct mill permanently increases the base value of its middle stone by 5.',
  },
  perpetuity: {
    id: 'perpetuity',
    name: 'Rosenkreutz\'s Lamp',
    rarity: 'legendary',
    effect: 'Retention never falls below 125%.',
  },
  amplifier: {
    id: 'amplifier',
    name: 'Kircher\'s Trumpet',
    rarity: 'rare',
    effect: 'Add 40 percentage points to retention. For example, 50% becomes 90%.',
  },
  isolation: {
    id: 'isolation',
    name: 'The Anchorite\'s Cell',
    rarity: 'uncommon',
    effect: 'A mill or replay that shares no point with another standing mill scores ×2.',
  },
  aftershock: {
    id: 'aftershock',
    name: 'Mesmer\'s Harmonica',
    rarity: 'rare',
    effect: 'The farthest mill that receives resonance scores its share twice more. Points from The Long Road are not repeated.',
  },
  'ouroboric-echo': {
    id: 'ouroboric-echo',
    name: 'The Second Serpent',
    rarity: 'rare',
    effect: 'Mills formed again send resonance at twice their score.',
  },
  'the-hermit': {
    id: 'the-hermit',
    name: 'The Hermit',
    rarity: 'common',
    effect: 'Each mill or replay gains +2 points for each empty point on the board.',
  },
  'first-principles': {
    id: 'first-principles',
    name: 'The Compasses',
    rarity: 'common',
    effect: 'Simple Mills and Restorations that share no stone with another standing mill gain +30 points per Simple Mill mastery level.',
  },
  'the-grand-design': {
    id: 'the-grand-design',
    name: 'The Grand Design',
    rarity: 'rare',
    effect: 'Each mill or replay gains +40 points per different formation scored this Measure. A replay counts its own formation without adding it to the record.',
  },
  'the-ninth-bell': {
    id: 'the-ninth-bell',
    name: 'The Ninth Bell',
    rarity: 'rare',
    effect: ninthBellRule(),
  },
  'the-rosetta-stone': {
    id: 'the-rosetta-stone',
    name: 'The Corpus Hermeticum',
    rarity: 'rare',
    effect: 'Double every formation bonus before Breakthroughs, including board awards. Penalties and retention are unchanged.',
  },
  'the-second-draft': {
    id: 'the-second-draft',
    name: 'The Second Draft',
    rarity: 'uncommon',
    effect: 'A mill formed again scores ×3 when at least one of its stones is not a stone that stood there the last time that line scored.',
  },
  'crown-of-rings': {
    id: 'crown-of-rings',
    name: 'Crown of Rings',
    rarity: 'rare',
    effect: 'Multiply each Perfect Ring award by 1 plus the number of rings scored this Measure, including this one. The first award scores ×2, the second ×3.',
  },
  'the-circlet': {
    id: 'the-circlet',
    name: 'The Circlet',
    rarity: 'common',
    effect: 'The first time you complete two sides of a ring each Measure, draw a stone of the second mill’s color from your bag.',
  },
  'the-conjunction': {
    id: 'the-conjunction',
    name: 'The Conjunction',
    rarity: 'rare',
    effect: 'A stone shared by mills of different colors scores three times.',
  },
  'the-philosophers-stone': {
    id: 'the-philosophers-stone',
    name: "Philosopher's Stone",
    fullName: "The Philosopher's Stone",
    rarity: 'rare',
    effect: 'A line scores ×5 when reformed in a different color this Measure.',
  },
  'the-opposition': {
    id: 'the-opposition',
    name: 'The Opposition',
    rarity: 'uncommon',
    effect: 'Form a new mill across the center from a standing mill of a different ordinary color. Replay the standing mill.',
  },
  'three-principles': {
    id: 'three-principles',
    name: 'The Three Principles',
    fullName: 'Paracelsus’s Three Principles',
    rarity: 'rare',
    effect: 'When you score Spectrum, replay one standing mill of each ordinary color. Compare their last direct scores. The highest in each color wins.',
  },
  'threefold-pact': {
    id: 'threefold-pact',
    name: 'Threefold Pact',
    rarity: 'uncommon',
    effect: 'Gain 1 action the first time mills of a second ordinary color score in a Measure, and 1 action when you score a Spectrum. A Spectrum also raises the mastery of Simple Mill, Double Mill, Linked Mill and Restoration by one level each, after the action. Practice already earned is not lost.',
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
    effect: 'A Bridge scores ×4, then raises Bridge mastery by one level. Practice already earned is not lost.',
  },
  'the-tripod': {
    id: 'the-tripod',
    name: 'The Delphic Tripod',
    rarity: 'uncommon',
    effect: 'While a Reflection stands, mills and replays score ×3, including the mill that forms it. The award is unchanged.',
  },
  equilibrium: {
    id: 'equilibrium',
    name: 'Equilibrium',
    rarity: 'rare',
    effect: 'Once three standing mills share no stones with one another, every later action scores ×3 for the rest of the Measure.',
  },
  'the-menagerie': {
    id: 'the-menagerie',
    name: 'The Menagerie',
    rarity: 'uncommon',
    effect: 'A mill or replay scores ×3 for three different natures, including plain Stone.',
  },
  'the-unremarkable': {
    id: 'the-unremarkable',
    name: 'The Unremarkable',
    rarity: 'common',
    effect: 'Whenever a plain Stone scores, it adds its base value once more, inscribed or not.',
  },
  'second-life': {
    id: 'second-life',
    natureGift: 'ember',
    name: 'The Rekindling',
    rarity: 'uncommon',
    effect: 'The first two times each Measure that an Ember would burn out, it does not: it goes back to your hand instead, or to the top of the bag when your hand is full. Unstable still destroys it. When you gain this relic, choose a plain Stone to become an Ember.',
  },
  'hall-of-mirrors': {
    id: 'hall-of-mirrors',
    natureGift: 'mirror',
    name: 'Hall of Mirrors',
    rarity: 'rare',
    effect: 'Each mill or replay with a Mirror in it gains +20 points. A Mirror also scores with every inscription of the non-Mirror stones beside it in its mill, as well as its own. When you gain this relic, choose a plain Stone to become a Mirror.',
  },
  'gilded-lineage': {
    id: 'gilded-lineage',
    natureGift: 'gold',
    name: 'The Chrysopoeia',
    rarity: 'uncommon',
    effect: 'A Gold stone earns twice as much from its ability. When you gain this relic, choose a plain Stone to become Gold.',
  },
  redoubled: {
    id: 'redoubled',
    natureGift: 'ruby',
    name: 'The Rubedo',
    rarity: 'rare',
    effect: 'Triples the base value a Pearl gains from its ability. When you gain this relic, choose a plain Stone to become a Pearl.',
  },
  'sleight-of-hand': {
    id: 'sleight-of-hand',
    natureGift: 'trickster',
    name: 'Sleight of Hand',
    rarity: 'rare',
    effect: 'A mill or replay with a Trickster gains +30 points. A direct mill formed by a Trickster\'s swap gains +60 instead. When you gain this relic, choose a plain Stone to become a Trickster.',
  },
  'spirit-lantern': {
    id: 'spirit-lantern',
    natureGift: 'phantom',
    name: 'Spirit Lantern',
    rarity: 'rare',
    effect: 'Each mill or replay with a Phantom\'s ghost in it gains +80 points. When you gain this relic, choose a plain Stone to become a Phantom.',
  },
  'the-last-word': {
    id: 'the-last-word',
    natureGift: 'eternal',
    name: 'The Last Word',
    rarity: 'legendary',
    effect: 'When an Eternal scores, or a Mirror copying Eternal, every other stone in its formation scores again twice instead of once. Those extra scorings make no stone score again. When you gain this relic, choose a plain Stone to become an Eternal.',
  },
  'the-inheritance': {
    id: 'the-inheritance',
    name: 'The Inheritance',
    rarity: 'rare',
    effect: 'A stone you buy or carve gains base value equal to half the highest base value among your stones, rounded down. A Replicate copy does not.',
  },
  'the-collectors-eye': {
    id: 'the-collectors-eye',
    name: "The Collector's Eye",
    rarity: 'uncommon',
    effect: 'Stones with multiple inscriptions score once for each inscription they bear.',
  },
  'the-unadorned': {
    id: 'the-unadorned',
    name: 'The Unadorned',
    rarity: 'common',
    effect: 'An uninscribed stone scores +12, plus 6 for each mastery level above I of its formation.',
  },
  'the-single-cut': {
    id: 'the-single-cut',
    name: 'The Single Cut',
    rarity: 'uncommon',
    effect: 'A stone with exactly one inscription triples its own points.',
  },
  'the-lapidary': {
    id: 'the-lapidary',
    name: 'The Lapidary',
    rarity: 'uncommon',
    effect: 'A stone you buy an inscription for also gains +15 base value.',
  },
  'the-prodigy': {
    id: 'the-prodigy',
    name: 'The Prodigy',
    rarity: 'rare',
    effect: 'Of all your stones, the one with the highest base value triples its own points. While two or more tie for highest, none does.',
  },
  'sympathetic-cut': {
    id: 'sympathetic-cut',
    name: 'Sympathetic Cut',
    rarity: 'common',
    effect: 'In a mill or replay, each stone gains +25 points for each inscription it shares with another stone in that mill.',
  },
  'chromatic-bridge': {
    id: 'chromatic-bridge',
    name: 'The Painted Span',
    rarity: 'rare',
    effect: 'Each ordinary color among standing mills adds 30 percentage points to retention. With 2 or more colors, each scoring action also gains +30 points per color.',
  },
  'ancient-foundation': {
    id: 'ancient-foundation',
    name: 'The Temple Step',
    rarity: 'uncommon',
    effect: 'Each stone gains +6 points for each earlier action it has stood on its current point.',
  },
  'the-junction': {
    id: 'the-junction',
    name: 'The Meeting Stone',
    rarity: 'uncommon',
    effect: 'Each mill or replay gains +50 points for each other standing mill that shares a point with it. With 2 or more such mills, it scores ×2 instead, if that is more.',
  },
  'the-chisel': {
    id: 'the-chisel',
    name: 'The Chisel',
    rarity: 'uncommon',
    effect: 'Each mill or replay gains +60 points for each engraving on its three points.',
  },
  'the-long-road': {
    id: 'the-long-road',
    name: 'The Long Road',
    rarity: 'rare',
    effect: 'A mill gains 30% of the resonance it receives per hop, up to 90%. It gains at least +60 points per hop. This bonus does not travel on.',
  },
  'harmonic-crown': {
    id: 'harmonic-crown',
    name: 'The Monochord',
    rarity: 'rare',
    effect: 'Double Mills, Linked Mills and Bridges send resonance at ×3 strength, and so does an Exchange that joins a standing mill. A mill formed again still sends none without The Second Serpent.',
  },
  'the-returning-note': {
    id: 'the-returning-note',
    name: 'The Returning Note',
    rarity: 'legendary',
    effect: 'In the nearest mill to receive resonance, the stone with the highest base value scores again, and that score counts ×5. It is added on its own, outside every multiplier.',
  },
  'the-collector': {
    id: 'the-collector',
    name: 'The Collector',
    rarity: 'uncommon',
    effect: 'Each mill or replay gains +18 points for each different nature among your stones.',
  },
  'crownless-fortune': {
    id: 'crownless-fortune',
    name: 'Crownless Fortune',
    rarity: 'rare',
    effect: 'Each mill or replay gains +5 points for every $1 in your purse when the action begins, up to $15. With $15 or more, it scores ×2 instead, if that is more.',
  },
  'the-bargain': {
    id: 'the-bargain',
    name: 'The Bargain',
    rarity: 'rare',
    effect: 'The first service of each Workshop visit is free. Stones and inscriptions are not services.',
  },
  'small-fortune': {
    id: 'small-fortune',
    name: 'The Enneagram',
    rarity: 'rare',
    effect: 'Mills and replays score ×2 while you own 10 or fewer stones.',
  },
  'the-hoarder': {
    id: 'the-hoarder',
    name: 'The Hoarder',
    rarity: 'uncommon',
    effect: 'Each mill or replay gains +5 points for each stone you own, counting up to 16. With 16 or more, it scores ×2 instead, if that is more.',
  },
  'the-dividend': {
    id: 'the-dividend',
    name: 'The Piece of Eight',
    rarity: 'rare',
    effect: 'For every $8 you spend in one Workshop visit, gain 1 action in the next Measure. Free wares and restocking do not count.',
  },
  'the-mint': {
    id: 'the-mint',
    name: 'The Mint',
    rarity: 'common',
    effect: 'Earn $2 the first time each ordinary color scores in a Measure.',
  },
  trinity: {
    id: 'trinity',
    name: 'Trinity',
    rarity: 'legendary',
    effect: 'A red, a blue and a green stone on one line form a mill when none of them is wild, and that mill scores ×3. It counts as multicolored, not as red, blue or green.',
  },
  monochrome: {
    id: 'monochrome',
    name: 'Monochrome',
    rarity: 'uncommon',
    effect: 'Each mill or replay gains +5 points for each stone you own of its ordinary color, counting up to 9. With 9 or more, it scores ×2 instead, if that is more.',
  },
  'the-wild-court': {
    id: 'the-wild-court',
    name: 'The Wild Court',
    rarity: 'rare',
    effect: 'A mill or replay with one wild stone in it scores ×2. With two, it scores ×4.',
  },
  'the-pendulum': {
    id: 'the-pendulum',
    name: 'The Pendulum',
    rarity: 'uncommon',
    effect: 'A direct mill scores ×3 when its action is a placement and your previous scoring action was a move, or the other way round.',
  },
  'the-accompanist': {
    id: 'the-accompanist',
    name: 'The Accompanist',
    rarity: 'rare',
    effect: 'Gain 3 actions the first time each Measure that your device does something: the Astrolabe or the Balance adds points, the Carillon chimes, the Automaton gives an action, a stone in your hand turns wild, or the Reckoner learns.',
  },
  'the-unplayed': {
    id: 'the-unplayed',
    name: 'The Unplayed',
    rarity: 'common',
    effect: 'Each mill or replay gains +30 points for each stone of its color left in your hand after the action, before you draw.',
  },
  'the-colorless-crown': {
    id: 'the-colorless-crown',
    name: 'The Colorless Crown',
    rarity: 'rare',
    effect: 'A prismatic stone triples its own points. A stone made wild any other way does not. When you gain this relic, your stone of an ordinary color with the lowest base value becomes prismatic.',
  },
  // ── Discarding ──
  // Every discard resolves in one order, documented at resolveDiscard in src/game/game.ts.
  'the-wastebasket': {
    id: 'the-wastebasket',
    name: 'The Reed Basket',
    rarity: 'common',
    effect: 'Your first discard each Measure costs no action. It still counts as an action for everything that counts actions, such as Instability.',
  },
  'the-pawnbroker': {
    id: 'the-pawnbroker',
    name: 'The Pawnbroker',
    rarity: 'uncommon',
    effect: 'Earn $1 whenever you discard a stone, or $2 for an inscribed one. Up to $4 a Measure.',
  },
  'the-kaleidoscope': {
    id: 'the-kaleidoscope',
    name: 'The Kaleidoscope',
    rarity: 'rare',
    effect: 'Once you have discarded a red, a blue and a green stone in one Measure, gain 5 actions. Once a Measure.',
  },
  'the-curator': {
    id: 'the-curator',
    name: 'The Curator',
    rarity: 'uncommon',
    effect: 'When you discard, look at the top two stones of the bag and take one of them into your hand. The other goes to the bottom of the bag. With one stone left in the bag, you draw it.',
  },
  'the-limners-brush': {
    id: 'the-limners-brush',
    name: "The Limner's Brush",
    rarity: 'rare',
    effect: 'A stone drawn to replace a discard is wild until it is placed or discarded, or the Measure ends.',
  },
  'the-phoenix': {
    id: 'the-phoenix',
    name: 'The Phoenix',
    rarity: 'legendary',
    effect: 'The first time in a Measure that an action ends with the bag empty and a stone in the discard pile, the discard pile is shuffled back into the bag and each of its stones gains +5 base value.',
  },
  'the-inkwell': {
    id: 'the-inkwell',
    name: 'The Inkwell',
    rarity: 'common',
    effect: 'A stone drawn to replace a discard gains +5 base value.',
  },
  'the-undertaker': {
    id: 'the-undertaker',
    name: 'The Undertaker',
    rarity: 'uncommon',
    effect: 'Each mill or replay gains +25 points for each stone in the discard pile.',
  },
  'the-chromatic-funeral': {
    id: 'the-chromatic-funeral',
    name: 'The Chromatic Funeral',
    rarity: 'rare',
    effect: 'Each ordinary color you discard this Measure adds +15% to every later mill and replay this Measure, up to +45%, after its multipliers, rounded down.',
  },
  'apprentice': {
    id: 'apprentice',
    name: 'The Apprentice',
    rarity: 'common',
    effect: 'Each direct Simple Mill adds +8 points to every later mill and replay for the rest of the Attempt.',
  },
  'historian': {
    id: 'historian',
    name: 'The Historian',
    rarity: 'uncommon',
    effect: 'Each different formation you score with a direct mill in a Measure adds +8 points to every later mill and replay for the rest of the Attempt.',
  },
  'scavenger': {
    id: 'scavenger',
    name: 'The Scavenger',
    rarity: 'uncommon',
    effect: 'Each discard adds +5 points to every later mill and replay for the rest of the Attempt.',
  },
  'ashes-to-ashes': {
    id: 'ashes-to-ashes',
    name: 'Ashes to Ashes',
    rarity: 'uncommon',
    effect: 'Each stone you cull adds +15 points to every later mill and replay for the rest of the Attempt.',
  },
  'butcher': {
    id: 'butcher',
    name: 'The Butcher',
    rarity: 'uncommon',
    effect: 'When you cull a stone, its base value is shared out as base value among the stones left in your bag: evenly, with any remainder going 1 each to the first stones in the bag.',
  },
  'miser': {
    id: 'miser',
    name: 'The Miser',
    rarity: 'uncommon',
    effect: 'Leave the Workshop without buying anything to add +20 points to every later mill and replay for the rest of the Attempt. Restocking does not count as buying.',
  },
  'crimson-harvest': {
    id: 'crimson-harvest',
    name: 'Crimson Harvest',
    rarity: 'common',
    effect: 'The first red mill on each line every Measure increases each of its stones’ base values by 3.',
  },
  'blue-moon': {
    id: 'blue-moon',
    name: 'Blue Moon',
    rarity: 'common',
    effect: 'Gain 1 action for every third direct blue mill in a Measure.',
  },
  'emerald-ledger': {
    id: 'emerald-ledger',
    name: 'The Green Ledger',
    rarity: 'common',
    effect: 'Earn $1 for each direct green mill.',
  },
  'understudy': {
    id: 'understudy',
    natureGift: 'trickster',
    name: 'The Understudy',
    rarity: 'uncommon',
    effect: 'A stone swapped by a Trickster can swap like one for the rest of the Measure. When you gain this relic, choose a plain Stone to become a Trickster.',
  },
  'haunted-ground': {
    id: 'haunted-ground',
    natureGift: 'phantom',
    name: 'Haunted Ground',
    rarity: 'rare',
    effect: 'A Phantom\'s ghost stays on its point for 3 actions after the slide, instead of 1. When you gain this relic, choose a plain Stone to become a Phantom.',
  },
  'furnace': {
    id: 'furnace',
    natureGift: 'ember',
    name: 'The Furnace',
    rarity: 'uncommon',
    effect: 'When an Ember burns out, its base value is split as base value between the other two stones of the first mill it scored in. When you gain this relic, choose a plain Stone to become an Ember.',
  },
  'royal-blood': {
    id: 'royal-blood',
    natureGift: 'ruby',
    name: 'The Split Pearl',
    rarity: 'uncommon',
    effect: 'When a Pearl gains base value from its ability, another Pearl gains half as much, rounded down. When you gain this relic, choose two plain Stones to become Pearls.',
  },
  'kings-decree': {
    id: 'kings-decree',
    natureGift: 'crown',
    name: 'King\'s Decree',
    rarity: 'rare',
    effect: 'A Crown also doubles a mill formed through it when a point next to the Crown belongs to another standing mill. When you gain this relic, choose a plain Stone to become a Crown.',
  },
  'looking-glass': {
    id: 'looking-glass',
    natureGift: 'mirror',
    name: 'Dee\'s Black Mirror',
    rarity: 'uncommon',
    effect: 'When a Mirror borrows a base value, it doubles that value for scoring. When you gain this relic, choose a plain Stone to become a Mirror.',
  },
  'common-man': {
    id: 'common-man',
    name: 'The Common Man',
    rarity: 'common',
    effect: 'Begin each Measure with 1 extra action for every 5 plain Stones you own.',
  },
  'ferryman': {
    id: 'ferryman',
    name: 'The Ferryman',
    rarity: 'rare',
    effect: 'Once a Measure, a stone may cross to any empty point that is not its neighbor. A glide does not use up the crossing. Color rules still apply.',
  },
  'secret-passage': {
    id: 'secret-passage',
    name: 'Secret Passage',
    rarity: 'uncommon',
    effect: 'A stone may slide between the two opposite points of the same ring. Color rules and Binding still apply.',
  },
  'shopkeepers-favor': {
    id: 'shopkeepers-favor',
    name: 'Shopkeeper\'s Favor',
    rarity: 'common',
    effect: 'One extra free restock per Workshop visit, including this one. It does not raise the next price.',
  },
  'last-rites': {
    id: 'last-rites',
    name: 'Last Rites',
    rarity: 'legendary',
    effect: 'Once an Attempt, when a Measure fails, it begins again from the start with 5 extra actions. Its score and the practice and mastery levels it brought are taken back. The money, base value and permanent relic bonuses you gained remain. Inactive during The Hollow.',
  },
  'glass-house': {
    id: 'glass-house',
    name: 'Glass House',
    rarity: 'rare',
    effect: 'Mills and replays score ×3 until an action that forms no mill, a discard included, follows your first mill of the Measure.',
  },
  'survivor': {
    id: 'survivor',
    name: 'The Survivor',
    rarity: 'uncommon',
    effect: 'Reach the target with your last action of a Measure to add +50 points to every later mill and replay for the rest of the Attempt.',
  },
  'event-horizon': {
    id: 'event-horizon',
    natureGift: 'void',
    name: 'The Bottomless Drawer',
    rarity: 'rare',
    effect: 'When you cull a stone, a Void in your bag gains its base value. When you gain this relic, choose a plain Stone to become a Void.',
  },
  'fools-gold': {
    id: 'fools-gold',
    natureGift: 'gold',
    name: 'Fool\'s Gold',
    rarity: 'common',
    effect: 'Earn $3 when you discard a Gold stone. When you gain this relic, choose a plain Stone to become Gold.',
  },
  'compound-interest': {
    id: 'compound-interest',
    name: 'The Patient Purse',
    rarity: 'uncommon',
    effect: 'For every $10 you earn after gaining this relic, add +5 points to every later mill and replay for the rest of the Attempt. Spending never lowers it.',
  },
  'ransom': {
    id: 'ransom',
    name: 'The Ransom',
    rarity: 'common',
    effect: 'Earn $7 when you cull a stone.',
  },
  'bookends': {
    id: 'bookends',
    name: 'Bookends',
    rarity: 'common',
    effect: 'A mill or replay gains +30 points if both end stones share a nature, or +90 if the middle stone also differs from them.',
  },
  'crossroads': {
    id: 'crossroads',
    name: 'The Twin Roads',
    rarity: 'common',
    effect: 'The shared stone scores once more on each line awarded Double Mill. With two such lines it scores three times in all.',
  },
  'outer-watch': {
    id: 'outer-watch',
    name: 'Outer Watch',
    rarity: 'common',
    effect: 'A mill or replay entirely on the outer ring gains +100 points.',
  },
  'spindle': {
    id: 'spindle',
    name: 'The Spindle',
    rarity: 'common',
    effect: 'A mill or replay that crosses all three rings gains +80 points.',
  },
  'corner-shop': {
    id: 'corner-shop',
    name: 'The Corner Stall',
    rarity: 'common',
    effect: 'Earn $1 for each ring corner in a direct mill along the side of a ring, unless that mill was formed again.',
  },
  'night-shift': {
    id: 'night-shift',
    name: 'The Midnight Oil',
    rarity: 'common',
    effect: 'Direct mills gain +120 points with 2 actions left and +250 with 1 action left.',
  },
  'steady-hand': {
    id: 'steady-hand',
    name: 'Steady Hand',
    rarity: 'common',
    effect: 'Each direct mill formed by placement gains +30 points, or +90 if your previous scoring action was also a placement.',
  },
  'courier': {
    id: 'courier',
    name: 'The Courier',
    rarity: 'common',
    effect: 'Earn $1 for each direct mill formed by a move.',
  },
  'empty-sleeve': {
    id: 'empty-sleeve',
    name: 'Empty Sleeve',
    rarity: 'common',
    effect: 'A mill or replay gains +90 points when no stone left in your hand has its color.',
  },
  'three-pockets': {
    id: 'three-pockets',
    name: 'Three Pockets',
    rarity: 'common',
    effect: 'Once a Measure, discard a red, a blue and a green stone together for 1 action.',
  },
  'scarlet-seal': {
    id: 'scarlet-seal',
    name: 'Scarlet Wax',
    rarity: 'common',
    effect: 'A red mill or replay gains +60 points for each blue stone left in your hand.',
  },
  'indigo-seal': {
    id: 'indigo-seal',
    name: 'Indigo Wax',
    rarity: 'common',
    effect: 'A blue mill or replay gains +60 points for each green stone left in your hand.',
  },
  'jade-seal': {
    id: 'jade-seal',
    name: 'Jade Wax',
    rarity: 'common',
    effect: 'A green mill or replay gains +60 points for each red stone left in your hand.',
  },
  'chalk': {
    id: 'chalk',
    name: 'Chalk',
    rarity: 'common',
    effect: 'Once a Measure, draw a wild stone on an empty point for free. It vanishes after scoring.',
  },
  'mortar': {
    id: 'mortar',
    name: 'Mortar',
    rarity: 'common',
    effect: 'Each mill or replay gains +20 points for each stone on a point next to its middle point. The mill\'s own two end stones count.',
  },
  'low-tide': {
    id: 'low-tide',
    name: 'Low Tide',
    rarity: 'common',
    effect: 'Each mill or replay gains +65 points while exactly one other mill is standing.',
  },
  'penny-pincher': {
    id: 'penny-pincher',
    name: 'The Beggar\'s Bowl',
    rarity: 'common',
    effect: 'Mills and replays gain +55 points while your purse has $3 or less.',
  },
  'foundling': {
    id: 'foundling',
    name: 'Foundling',
    rarity: 'common',
    effect: 'The stone drawn for your first discard each Measure gains +12 base value.',
  },
  'scrap-metal': {
    id: 'scrap-metal',
    name: 'The Tinker\'s Filings',
    rarity: 'common',
    effect: 'Earn $2 when you discard an inscribed stone.',
  },
  'tollbook': {
    id: 'tollbook',
    name: 'Tollbook',
    rarity: 'common',
    effect: 'Earn $2 when a scoring action uses an Auspice.',
  },
  'pocket-watch': {
    id: 'pocket-watch',
    name: 'Pocket Watch',
    rarity: 'common',
    effect: 'Begin each Measure with 1 extra action if your purse has $5 or less.',
  },
  'tax-rebate': {
    id: 'tax-rebate',
    name: 'The Returned Tithe',
    rarity: 'rare',
    effect: 'Each stone you buy earns back its full price the first time it scores.',
  },
  'whetstone': {
    id: 'whetstone',
    name: 'Whetstone',
    rarity: 'common',
    effect: 'Each stone in the Workshop\'s case has +8 base value.',
  },
  'satchel': {
    id: 'satchel',
    name: 'The Satchel',
    rarity: 'uncommon',
    effect: 'Your hand has room for 1 more stone.',
  },
  'pilgrim': {
    id: 'pilgrim',
    name: 'The Pilgrim',
    rarity: 'uncommon',
    effect: 'Each line that scores directly for the first time this Attempt adds +6 points to every later mill and replay for the rest of the Attempt.',
  },
  'rainbow': {
    id: 'rainbow',
    name: 'The Rainbow',
    rarity: 'uncommon',
    effect: 'Your first Spectrum each Measure turns your stone of an ordinary color with the lowest base value prismatic.',
  },
  'painter': {
    id: 'painter',
    name: 'The Painter',
    rarity: 'uncommon',
    effect: 'On your first discard each Measure, the stone you draw permanently takes the discarded stone’s color. If either stone is prismatic, the chance is spent without dyeing it.',
  },
  'borrowed-time': {
    id: 'borrowed-time',
    name: 'Borrowed Time',
    rarity: 'uncommon',
    effect: 'Odd Measures begin with 4 extra actions. Even Measures begin with 2 fewer.',
  },
  'springboard': {
    id: 'springboard',
    name: 'The Vaulting Pole',
    rarity: 'uncommon',
    effect: 'A stone may jump over the stone on the middle point of its line to the empty far end.',
  },
  'undertome': {
    id: 'undertome',
    name: 'The Undertome',
    rarity: 'uncommon',
    effect: 'When you cull a stone with a special nature, choose a plain Stone in your bag to inherit it, if available.',
  },
  'offering': {
    id: 'offering',
    name: 'The Offering',
    rarity: 'uncommon',
    effect: 'Each stone you cull gives you 3 extra actions in the next Measure.',
  },
  'appraiser': {
    id: 'appraiser',
    name: 'The Appraiser',
    rarity: 'uncommon',
    effect: 'The Workshop\'s case offers 1 more relic at each later visit.',
  },
  'backstage': {
    id: 'backstage',
    name: 'The Stage Door',
    rarity: 'uncommon',
    effect: 'Gain 1 action after your first move each Measure that forms a mill.',
  },
  'rain-check': {
    id: 'rain-check',
    name: 'The Morning Token',
    rarity: 'uncommon',
    effect: 'Carry up to 2 unused actions into the next Measure.',
  },
  'yardstick': {
    id: 'yardstick',
    name: 'Yardstick',
    rarity: 'uncommon',
    effect: 'Each mill or replay gains the combined base value of all stones left in hand.',
  },
  'bellows': {
    id: 'bellows',
    natureGift: 'ember',
    name: 'Bellows',
    rarity: 'uncommon',
    effect: 'Each Ember that burns out adds +12 points to every later mill and replay for the rest of the Attempt. When you gain this relic, choose a plain Stone to become an Ember.',
  },
  'counterweight': {
    id: 'counterweight',
    name: 'Counterweight',
    rarity: 'uncommon',
    effect: 'Each mill or replay gains twice the difference between the highest and the lowest base values among your stones.',
  },
  'sundial': {
    id: 'sundial',
    name: 'Sundial',
    rarity: 'uncommon',
    effect: 'Every 3 actions after your first direct mill each Measure, copy its points. Its stones do not score again.',
  },
  'needle': {
    id: 'needle',
    name: 'Compass Needle',
    rarity: 'uncommon',
    effect: 'Once a Measure, choose the next stone you draw from the bag.',
  },
  'vault': {
    id: 'vault',
    name: 'The Vault',
    rarity: 'uncommon',
    effect: 'When you complete a Measure, every $10 in your purse adds +8 points to every later mill and replay for the rest of the Attempt.',
  },
  'gambler': {
    id: 'gambler',
    name: 'Cardano\'s Dice',
    rarity: 'rare',
    effect: 'Each mill or replay has a 1 in 3 chance to score ×3. Each copy rolls separately. The roll is set by the Attempt\'s seed, the action and the line, and the preview shows it.',
  },
  'smuggler': {
    id: 'smuggler',
    name: 'The Mahatma Letters',
    rarity: 'rare',
    effect: 'Every third Measure you complete gives you a random rare relic you do not own, before the Workshop opens.',
  },
  'revolving-door': {
    id: 'revolving-door',
    name: 'Llull\'s Wheels',
    rarity: 'rare',
    effect: 'Once a Measure, spend 1 action to turn a ring one point in either direction.',
  },
  'double-or-nothing': {
    id: 'double-or-nothing',
    name: 'Crowley\'s Wager',
    rarity: 'rare',
    effect: 'Your first scoring action each Measure, when your purse is empty: its direct mills score ×2, and you earn $5.',
  },
  'architect': {
    id: 'architect',
    name: 'The Architect',
    rarity: 'rare',
    effect: 'A mill or replay scores ×4 with three engraved points or ×2 with two.',
  },
  'cabinet': {
    id: 'cabinet',
    name: 'The Magi\'s Cabinet',
    rarity: 'legendary',
    effect: 'Each common relic you buy also gives you a random common relic you do not own, one not in the case.',
  },
  'timekeeper': {
    id: 'timekeeper',
    natureGift: 'eternal',
    name: 'Timekeeper',
    rarity: 'legendary',
    effect: 'Each direct mill with an Eternal in it adds +25 points to every later mill and replay for the rest of the Attempt. When you gain this relic, choose a plain Stone to become an Eternal.',
  },
  'colorblind': {
    id: 'colorblind',
    name: 'The Veil of Isis',
    rarity: 'legendary',
    effect: 'At the start of each Measure, every stone of the ordinary color you own fewest of is wild for that Measure. A color you own none of is passed over.',
  },
  'devils-contract': {
    id: 'devils-contract',
    name: 'Faust\'s Contract',
    rarity: 'legendary',
    effect: 'Mills and replays score ×3 while you own 9 or fewer stones. Every cull is free.',
  },
  'the-tallow-candle': {
    id: 'the-tallow-candle',
    name: 'The Tallow Candle',
    rarity: 'common',
    effect: 'Gain 1 action when a placement on an Auspice that is not yet used up scores nothing. Once a Measure.',
  },
  'the-copper-nail': {
    id: 'the-copper-nail',
    name: 'The Copper Nail',
    rarity: 'common',
    effect: 'A stone that scores in a second different line in one Measure gains +10 base value. Once a Measure for each stone.',
  },
  'the-overflowing-chalice': {
    id: 'the-overflowing-chalice',
    name: 'The Brimming Cup',
    rarity: 'common',
    effect: 'When you complete a Measure, earn $1 for every 25% by which its score passes the target, up to $4.',
  },
  'the-ashen-coin': {
    id: 'the-ashen-coin',
    name: 'The Ashen Coin',
    rarity: 'common',
    effect: 'The first direct mill each Measure that runs through an afflicted point or groove scores ×2.',
  },
  'the-worn-sandal': {
    id: 'the-worn-sandal',
    name: 'The Worn Sandal',
    rarity: 'common',
    effect: 'When a stone slides and scores nothing, it carries +80 points into the next mill or replay it scores in, up to +240. The bonus is used when the stone scores and lost when the Measure ends.',
  },
  'the-wax-seal': {
    id: 'the-wax-seal',
    name: 'The Letter Opener',
    rarity: 'common',
    effect: 'Begin each Measure with 2 extra stones in hand.',
  },
  'the-unfinished-work': {
    id: 'the-unfinished-work',
    name: 'The Unfinished Work',
    rarity: 'uncommon',
    effect: 'Once a Measure, when an action breaks a standing mill and scores nothing, gain 2 actions if your next action forms a different mill.',
  },
  'the-copper-crucible': {
    id: 'the-copper-crucible',
    name: 'The Copper Alembic',
    rarity: 'uncommon',
    effect: 'When you cull an inscribed stone in the Workshop, move one of its inscriptions to another of your stones that lacks it.',
  },
  'the-cartographer': {
    id: 'the-cartographer',
    name: 'The Cartographer',
    rarity: 'uncommon',
    effect: 'Gain 1 action when you form a mill whose two end points have not been in a scoring mill this Measure. Twice a Measure.',
  },
  'the-open-book': {
    id: 'the-open-book',
    name: 'The Cipher Manuscript',
    rarity: 'uncommon',
    effect: 'The next 3 stones in your bag are always shown. Once a Measure, put them in any order.',
  },
  'the-silver-purse': {
    id: 'the-silver-purse',
    name: 'The Silver Purse',
    rarity: 'uncommon',
    effect: 'Twice a Measure, buy 1 action during the Measure: the first for $3, the second for $6.',
  },
  'the-broken-circle': {
    id: 'the-broken-circle',
    name: 'The Broken Circle',
    rarity: 'uncommon',
    effect: 'When a slide breaks a standing mill, score half of what that mill last scored as a direct mill. Its stones do not score. Once a Measure for each mill.',
  },
  'the-retort': {
    id: 'the-retort',
    name: 'The Retort',
    rarity: 'uncommon',
    effect: 'Once a Measure, take a movable stone from the board back into your hand, even past your hand size. This uses no action.',
  },
  'the-wandering-sigil': {
    id: 'the-wandering-sigil',
    name: 'The Wandering Sigil',
    rarity: 'uncommon',
    effect: 'Once each visit to the Workshop, move one of your engravings to a point without one.',
  },
  'the-second-sun': {
    id: 'the-second-sun',
    name: 'The Second Sun',
    rarity: 'rare',
    effect: 'Each Auspice can act a second time, for a different line through its point that meets its requirement.',
  },
  'the-black-key': {
    id: 'the-black-key',
    name: 'The Black Key',
    rarity: 'rare',
    effect: 'Once a Measure, lift one Affliction from a point or groove. This uses no action. An Omen’s own rule cannot be lifted.',
  },
  'the-chromatic-testament': {
    id: 'the-chromatic-testament',
    name: 'The Three Accounts',
    rarity: 'rare',
    effect: 'Score three different ordinary colors in three consecutive scoring actions to triple the third action’s direct mills.',
  },
  'the-self-cutting-burin': {
    id: 'the-self-cutting-burin',
    name: 'The Self-Cutting Burin',
    rarity: 'rare',
    effect: 'Once a Measure, when you form a mill with an engraved point, you may copy one of its engravings onto an unengraved point of that mill for the rest of the Attempt.',
  },
  'the-lodestone': {
    id: 'the-lodestone',
    name: 'The Lodestone',
    rarity: 'rare',
    effect: 'Once a Measure, for 1 action, exchange a stone in your hand with a movable stone on the board. The stone from your hand must be allowed on that point.',
  },
  'the-palimpsest': {
    id: 'the-palimpsest',
    name: 'The Scraped Leaf',
    rarity: 'rare',
    effect: 'Each line remembers every ordinary color it has scored since you gained this relic. A mill on a line that remembers 2 colors scores ×2; 3 colors, ×4.',
  },
  'the-procession': {
    id: 'the-procession',
    name: 'The Procession',
    rarity: 'rare',
    effect: 'Once a Measure, for 1 action, slide two neighboring stones one step together along their line. Mills are counted after both have moved.',
  },
  'the-sacrificial-altar': {
    id: 'the-sacrificial-altar',
    name: 'The Sacrificial Altar',
    rarity: 'rare',
    effect: 'Once a Measure, give up a stone from your hand to replay a standing mill of its color, stones and all. This earns no Restoration or practice. The stone goes to the discard pile but does not count as a discard.',
  },
  'the-unclosed-door': {
    id: 'the-unclosed-door',
    name: 'The Unclosed Door',
    rarity: 'rare',
    effect: 'Reaching the target completes the Measure but no longer ends it. Play on until you end it or your actions run out.',
  },
  'the-invisible-thread': {
    id: 'the-invisible-thread',
    name: 'The Invisible Thread',
    rarity: 'legendary',
    effect: 'Separate mills of the same ordinary color carry resonance as if they shared a stone. An insulated point on either line breaks the thread.',
  },
  'the-living-board': {
    id: 'the-living-board',
    name: 'The Living Board',
    rarity: 'legendary',
    effect: 'When you complete a Measure, choose a standing mill. Its 3 stones begin the next Measure on their points instead of in the bag.',
  },
  'the-empty-seat': {
    id: 'the-empty-seat',
    name: 'The Empty Seat',
    rarity: 'legendary',
    effect: 'Two stones of the same ordinary color at the ends of a line form a mill while the point between them is empty and open. Such a mill scores half, by resonance too.',
  },
  'the-alchemical-marriage': {
    id: 'the-alchemical-marriage',
    name: 'The Chymical Wedding',
    rarity: 'legendary',
    effect: 'In a mill or replay of 3 different natures, each stone also uses the scoring effects of every inscription in that mill.',
  },
  'the-inverted-world': {
    id: 'the-inverted-world',
    name: 'The Smaragdine Tablet',
    rarity: 'legendary',
    effect: 'Once a Measure, turn the whole arrangement half a circle. This uses no action. Every mill standing afterward scores directly. Only newly formed mills can earn a board award.',
  },
  'the-crooked-rule': {
    id: 'the-crooked-rule',
    name: 'The Crooked Rule',
    rarity: 'legendary',
    effect: 'Three stones of one color on points joined by two grooves that meet at an angle form a crooked mill. Only 1 new crooked mill scores directly each action. A crooked mill scores half, by resonance too, earns no practice and is never part of a Double Mill.',
  },
  'the-great-transmutation': {
    id: 'the-great-transmutation',
    name: 'The Great Work',
    rarity: 'legendary',
    effect: 'When you form a mill of an ordinary color, you may turn 1 neighboring stone of another ordinary color to the mill’s color until the Measure ends.',
  },
  'the-grand-census': {
    id: 'the-grand-census',
    name: 'The Grand Census',
    rarity: 'rare',
    effect: 'Each stone gains +2 points for every other stone you own, before multipliers.',
  },
  'bloodline': {
    id: 'bloodline',
    name: 'Bloodline',
    rarity: 'uncommon',
    effect: 'Each red stone left in your hand gains +5 base value per direct red mill.',
  },
  'the-red-king': {
    id: 'the-red-king',
    name: "Maier's Red King",
    rarity: 'legendary',
    effect: 'The first direct red mill each Measure permanently raises its lower bases to the highest in that line. Equal bases use it up without a gain.',
  },
  'the-undertow': {
    id: 'the-undertow',
    name: 'The Undertow',
    rarity: 'uncommon',
    effect: 'Gain 1 free slide to an empty point for the first direct blue mill on each line each Measure.',
  },
  'the-blue-hour': {
    id: 'the-blue-hour',
    name: "Agrippa's Blue Hour",
    rarity: 'legendary',
    effect: 'Your first blue Double Mill each Measure restores your opening number of actions.',
  },
  'the-golden-bough': {
    id: 'the-golden-bough',
    name: 'The Golden Bough',
    rarity: 'uncommon',
    effect: 'Each direct green mill earns $1 for every other standing green mill.',
  },
  'the-merchant-king': {
    id: 'the-merchant-king',
    name: "Newton's Guinea",
    rarity: 'legendary',
    effect: 'For each $5 spent on wares in the last Workshop, raise the multiplier of each green mill or replay by 1.',
  },
  'the-pelican': {
    id: 'the-pelican',
    name: 'The Pelican',
    rarity: 'rare',
    effect: 'The first stone you discard each Measure returns to your hand with double its base value.',
  },
  'philosophers-cabinet': {
    id: 'philosophers-cabinet',
    name: "Della Porta's Treasury",
    rarity: 'legendary',
    effect: 'On purchase, copy every relic you already own, including repeats. Copies never repeat an acquisition. Unique rules still apply only once.',
  },
  'second-creation': {
    id: 'second-creation',
    name: "Huygens's Iceland Spar",
    rarity: 'legendary',
    effect: 'On purchase, add one exact copy of every stone you own to the bag, including its base value, nature, color and inscriptions.',
  },
  multiplication: {
    id: 'multiplication',
    name: 'Multiplication',
    fullName: 'The Multiplication of Matter',
    rarity: 'rare',
    effect: 'Each repeatable inscription you purchase is cut one additional time into the same stone.',
  },
  'master-engraver': {
    id: 'master-engraver',
    name: 'The Master Engraver',
    rarity: 'rare',
    effect: 'Each repeatable engraving you purchase is cut one additional time into the same point.',
  },
  'the-censer': {
    id: 'the-censer',
    name: 'The Censer',
    rarity: 'uncommon',
    effect: 'Each stone you discard adds its base value plus 60 points to your next direct mill this Measure.',
  },
  accord: {
    id: 'accord',
    name: 'Accord',
    rarity: 'uncommon',
    effect: 'If all three stones in a mill or replay carry active inscriptions, add three times the lowest stone score before mill multipliers. Count each stone once.',
  },
  'shopkeepers-ledger': {
    id: 'shopkeepers-ledger',
    name: 'Shopkeeper’s Ledger',
    fullName: 'The Shopkeeper’s Ledger',
    rarity: 'legendary',
    effect: 'Record each stone’s first score in a direct mill. At nine different stones, score nine times the recorded total and start a new page. Entries carry across Measures.',
  },
  'ninth-notch': {
    id: 'ninth-notch',
    name: 'The Ninth Notch',
    rarity: 'common',
    effect: 'Each stone scores +20 points the first time it scores in a direct mill each Measure.',
  },
  'first-figure': {
    id: 'first-figure',
    name: 'The First Figure',
    rarity: 'common',
    effect: 'The first formation you complete each Measure earns 1 extra practice.',
  },
  'wells-due': {
    id: 'wells-due',
    name: 'The Well’s Due',
    rarity: 'common',
    effect: 'Earn $1 the first time each mill receives resonance each Measure, up to $3 per Measure.',
  },
  'unwound-watch': {
    id: 'unwound-watch',
    name: 'The Unwound Watch',
    rarity: 'common',
    effect: 'Once per Measure, gain 1 action after three consecutive actions without scoring.',
  },
  'moneylenders-stone': {
    id: 'moneylenders-stone',
    natureGift: 'malachite',
    name: "Moneylender's Stone",
    fullName: "The Moneylender's Stone",
    rarity: 'rare',
    effect: 'Malachite investments cost $3 per stone. When you gain this relic, choose a plain Stone to become Malachite.',
  },
  'the-penumbra': {
    id: 'the-penumbra',
    name: 'The Penumbra',
    rarity: 'rare',
    effect: 'Once each Measure, the first Eclipse that would absorb its partners gains 100% of their combined base value while leaving them on the board at full value.',
  },
  'resonant-wire': {
    id: 'resonant-wire',
    name: 'The Resonant Wire',
    rarity: 'common',
    effect: 'Each standing mill beyond the first adds 15 percentage points to resonance retention, up to 30.',
  },
  'black-testament': {
    id: 'black-testament',
    name: 'The Black Testament',
    rarity: 'rare',
    effect: 'Shattered stones return next Measure with their base value, nature and all inscriptions, including Unstable.',
  },
  'funeral-urn': {
    id: 'funeral-urn',
    name: 'The Funeral Urn',
    rarity: 'uncommon',
    effect: 'The first real stone that burns out or is absorbed each Measure adds twice its base value to your next direct mill that Measure, with a minimum bonus of 120 points.',
  },
  'the-winged-sandals': {
    id: 'the-winged-sandals',
    name: 'The Winged Sandals',
    rarity: 'rare',
    effect: `While you own ${FLIGHT_LIMIT} or fewer stones, your stones may fly to any empty point beyond their neighbors. Each direct mill formed by flying scores ×2.`,
  },
  'the-turnstile': {
    id: 'the-turnstile',
    name: 'The Turnstile',
    rarity: 'uncommon',
    effect: 'Gain 2 actions on your first Exchange each Measure.',
  },
  'the-abutments': {
    id: 'the-abutments',
    name: 'The Abutments',
    rarity: 'uncommon',
    effect: 'Gain 2 actions the first time each Measure you form two separate groups of standing mills. Mills sharing a stone belong to the same group.',
  },
  'the-memory-glass': {
    id: 'the-memory-glass',
    name: 'The Memory Glass',
    rarity: 'uncommon',
    effect: 'Each Reflection adds +40 points to every later mill and replay for the rest of the Attempt.',
  },
  'the-silver-diptych': {
    id: 'the-silver-diptych',
    name: 'The Silver Diptych',
    rarity: 'uncommon',
    effect: 'When you score a Reflection, the older of the two mills scores again. This replay earns no practice.',
  },
  'the-dichroscope': {
    id: 'the-dichroscope',
    name: 'The Dichroscope',
    rarity: 'rare',
    effect: 'Two opposite mills can form a Reflection even when their ordinary colors differ.',
  },
  'the-compass': {
    id: 'the-compass',
    name: 'The Compass',
    rarity: 'uncommon',
    effect: 'The first time you complete three sides of a ring each Measure, draw a stone of the third mill’s color from your bag. Its next placement this Measure is free.',
  },
  'the-reservoir': {
    id: 'the-reservoir',
    name: 'The Cistern',
    rarity: 'uncommon',
    effect: 'Each stone scoring directly gains +10 points per earlier direct mill through its point this Measure, up to +30. Extra scorings do not repeat this bonus.',
  },
  'the-polymath': {
    id: 'the-polymath',
    name: 'The Polymath',
    rarity: 'common',
    effect: 'Each stone remembers the formation types it scores in directly this Measure. Each new type after its first permanently gives it +5 base value.',
  },
  'the-wake': {
    id: 'the-wake',
    name: 'The Wake',
    rarity: 'uncommon',
    effect: 'Twice a Measure, after a paid slide forms no mill, you may pull a neighboring stone into the vacated point for free before your next action.',
  },
  'the-reversal': {
    id: 'the-reversal',
    name: 'The Turning Key',
    rarity: 'rare',
    effect: 'Once a Measure, swap any two movable stones on the board for free. New mills score normally.',
  },
  'the-doppelganger': {
    id: 'the-doppelganger',
    name: 'Kircher’s Mask',
    rarity: 'legendary',
    effect: 'Once a Measure, choose a real stone on the board. The next stone you place copies its color, base value, nature and inscriptions until it leaves its point.',
  },
  'the-pyre': {
    id: 'the-pyre',
    name: 'The Brazier',
    rarity: 'common',
    effect: 'Each direct mill of an ordinary color gains the combined base value of all stones of that color in your discard pile.',
  },
  'amber-resin': {
    id: 'amber-resin',
    name: 'Fossil Resin',
    rarity: 'common',
    effect: 'At the end of each completed Measure, the real stone that stood longest on its point permanently gains +10 base value. Ties favor the lowest point number.',
  },
  'the-peacocks-tail': {
    id: 'the-peacocks-tail',
    name: 'The Peacock\'s Tail',
    rarity: 'rare',
    effect: 'While a red, a blue and a green mill stand together, mills and replays score ×3, including the mill that forms the set. The Spectrum award is unchanged.',
  },
  'solomons-circle': {
    id: 'solomons-circle',
    name: 'Solomon\'s Circle',
    rarity: 'rare',
    effect: 'While a Perfect Ring stands, mills and replays score ×4, including the mill that closes it. The award is unchanged.',
  },
  'the-golden-chain': {
    id: 'the-golden-chain',
    name: 'Homer\'s Golden Chain',
    rarity: 'uncommon',
    effect: 'A Linked Mill scores ×3.',
  },
  'the-plumb-line': {
    id: 'the-plumb-line',
    name: 'The Plumb Line',
    rarity: 'uncommon',
    effect: 'A Simple Mill scores ×2.',
  },
  'the-twin-cupels': {
    id: 'the-twin-cupels',
    name: 'The Twin Cupels',
    rarity: 'uncommon',
    effect: 'Gain 2 actions on your first Double Mill each Measure.',
  },
  'the-mended-vessel': {
    id: 'the-mended-vessel',
    name: 'The Mended Vessel',
    rarity: 'common',
    effect: 'Each Restoration adds +12 points to every later mill and replay for the rest of the Attempt.',
  },
  'the-moneychanger': {
    id: 'the-moneychanger',
    name: 'The Moneychanger',
    rarity: 'common',
    effect: 'Earn $2 for each Exchange.',
  },
  'the-pontifex': {
    id: 'the-pontifex',
    name: 'The Pontifex',
    rarity: 'uncommon',
    effect: 'Each Bridge adds +30 points to every later mill and replay for the rest of the Attempt.',
  },
  'the-iris-glass': {
    id: 'the-iris-glass',
    name: 'The Iris Glass',
    rarity: 'uncommon',
    effect: 'Each Spectrum adds +50 points to every later mill and replay for the rest of the Attempt.',
  },
  'the-athanor': {
    id: 'the-athanor',
    name: 'The Athanor',
    rarity: 'rare',
    effect: 'When you score a Perfect Ring, each stone on that ring permanently gains +20 base value.',
  },
  'the-grafting-knife': {
    id: 'the-grafting-knife',
    name: 'The Grafting Knife',
    rarity: 'uncommon',
    effect: 'Each stone in the line that forms a Linked Mill permanently gains +5 base value.',
  },
  'the-rebis': {
    id: 'the-rebis',
    name: 'The Rebis',
    rarity: 'uncommon',
    effect: 'A stone shared by two lines of a Double Mill permanently gains +15 base value.',
  },
  'the-tetraktys': {
    id: 'the-tetraktys',
    name: 'The Tetraktys',
    rarity: 'rare',
    effect: 'A mill or replay scores ×3 once you have scored 4 different formations this Measure, including its own.',
  },
  'the-stylite': {
    id: 'the-stylite',
    name: 'The Stylite\'s Pillar',
    rarity: 'uncommon',
    effect: 'A mill or replay scores ×2 if one of its stones has stood on its point for 4 or more earlier actions.',
  },
  'the-plain-habit': {
    id: 'the-plain-habit',
    name: 'The Plain Habit',
    rarity: 'uncommon',
    effect: 'A mill or replay scores ×2 if its three stones are uninscribed plain Stones.',
  },
  'the-illuminated-page': {
    id: 'the-illuminated-page',
    name: 'The Illuminated Page',
    rarity: 'rare',
    effect: 'A mill or replay scores ×3 if its stones have 6 or more inscriptions in all.',
  },
  'the-drained-flask': {
    id: 'the-drained-flask',
    name: 'The Drained Flask',
    rarity: 'rare',
    effect: 'Mills and replays score ×3 while your bag is empty when the action begins.',
  },
  'the-tarocchi': {
    id: 'the-tarocchi',
    name: 'The Tarocchi',
    rarity: 'uncommon',
    effect: 'A mill or replay scores ×2 while the stones left in your hand include red, blue and green. A prismatic stone counts as all three.',
  },
  'the-touchstone': {
    id: 'the-touchstone',
    name: 'The Touchstone',
    rarity: 'uncommon',
    effect: 'A mill or replay scores ×2 if one of its stones has a base value of 50 or more.',
  },
  'torricellis-tube': {
    id: 'torricellis-tube',
    name: 'Torricelli\'s Tube',
    rarity: 'uncommon',
    effect: 'Each mill or replay with a Void in it gains +6 points for each empty point on the board. When you gain this relic, choose a plain Stone to become a Void.',
    natureGift: 'void',
  },
  'the-moon-almanac': {
    id: 'the-moon-almanac',
    name: 'The Moon Almanac',
    rarity: 'uncommon',
    effect: 'Each Moonstone begins the Measure with 1 charge. When you gain this relic, choose a plain Stone to become a Moonstone.',
    natureGift: 'moonstone',
  },
  'the-black-drop': {
    id: 'the-black-drop',
    name: 'The Black Drop',
    rarity: 'rare',
    effect: 'Each stone an Eclipse absorbs adds +20 points to every later mill and replay for the rest of the Attempt. When you gain this relic, choose a plain Stone to become an Eclipse.',
    natureGift: 'eclipse',
  },
  'the-lituus': {
    id: 'the-lituus',
    name: 'The Lituus',
    rarity: 'uncommon',
    effect: 'A direct mill that uses an Auspice scores ×3.',
  },
  'the-sounding-board': {
    id: 'the-sounding-board',
    name: 'The Sounding Board',
    rarity: 'common',
    effect: 'Each mill that receives resonance adds +4 points to every later mill and replay for the rest of the Attempt.',
  },
  'the-full-lamp': {
    id: 'the-full-lamp',
    name: 'The Full Lamp',
    rarity: 'common',
    effect: 'Each mill or replay gains +8 points for each action you have left, counting the one you are taking.',
  },
  'the-assayers-hammer': {
    id: 'the-assayers-hammer',
    name: 'The Assayer\'s Hammer',
    rarity: 'uncommon',
    effect: 'A Geode opens the first time it scores in a direct mill and gains +40 base value instead of +20. When you gain this relic, choose a plain Stone to become a Geode.',
    natureGift: 'geode',
  },
  'the-bestiary': {
    id: 'the-bestiary',
    name: 'The Bestiary',
    rarity: 'rare',
    effect: 'A Chimera takes only rare and legendary natures. When you gain this relic, choose a plain Stone to become a Chimera.',
    natureGift: 'chimera',
  },
  'the-ninth-lamp': {
    id: 'the-ninth-lamp',
    name: 'The Shopkeeper\'s Lamp',
    rarity: 'legendary',
    effect: 'Counts your direct mills from the moment you gain it, through every Measure. Each ninth one scores ×9.',
  },
  'the-running-mill': {
    id: 'the-running-mill',
    name: 'The Running Mill',
    rarity: 'rare',
    effect: 'When a move breaks one mill and forms another, the new mill scores ×2. Each time in a row raises this by 1, up to ×5.',
  },
  'the-taken-men': {
    id: 'the-taken-men',
    name: 'The Taken Men',
    rarity: 'uncommon',
    effect: 'Each mill or replay gains twice the combined base value of the stones on the board that stand in no mill.',
  },
  'borrowed-minute': {
    id: 'borrowed-minute', name: 'The Borrowed Minute', rarity: 'uncommon',
    effect: 'Your first slide each Measure gives its action back if it scores a mill.',
  },
  'pressed-flower': {
    id: 'pressed-flower', name: 'The Pressed Flower', rarity: 'uncommon',
    effect: 'The first stone discarded each Measure permanently gains 15 base value.',
  },
  'silvered-edge': {
    id: 'silvered-edge', name: 'The Silvered Edge', rarity: 'rare',
    effect: 'Each direct mill with a stone that has moved at least twice this Measure scores ×2.',
  },
  'third-wick': {
    id: 'third-wick', name: 'The Third Wick', rarity: 'rare',
    effect: 'Gain 1 action for every third distinct line you score each Measure.',
  },
  'unfinished-sum': {
    id: 'unfinished-sum', name: 'The Unfinished Sum', rarity: 'rare',
    effect: 'Each Restoration adds 10 points to that line for later Measures of this Attempt.',
  },
  'cold-ember': {
    id: 'cold-ember', name: 'The Cold Ember', rarity: 'rare',
    effect: 'After your first discard each Measure, the next scoring action scores ×2.',
  },
  'brass-punch': {
    id: 'brass-punch', name: 'Shopkeeper’s Punch', fullName: 'The Shopkeeper’s Brass Punch', rarity: 'legendary',
    effect: 'After six distinct lines this Measure, each new line scores ×4.',
  },
  'next-pupil': {
    id: 'next-pupil', name: 'Shopkeeper’s Pupil', fullName: 'The Shopkeeper’s Next Pupil', rarity: 'legendary',
    effect: 'At the start of each Measure, your weakest stone permanently gains half the base value of your strongest, rounded down.',
  },
  'honest-work': {
    id: 'honest-work', name: 'Honest Work', rarity: 'common',
    effect: 'Earn $1 for each of your first 3 Simple Mills each Measure.',
  },
  'the-riverbed': {
    id: 'the-riverbed', name: 'The Riverbed', rarity: 'uncommon',
    effect: 'The first time each plain Stone scores each Measure, it permanently gains 5 base value. Inscriptions are allowed.',
  },
  'the-journeyman': {
    id: 'the-journeyman', name: 'The Journeyman', rarity: 'uncommon',
    effect: 'Gain 1 action for every 3 direct mills of three plain Stones, inscribed or not. Your count carries between Measures.',
  },
  'the-masons-oath': {
    id: 'the-masons-oath', name: 'The Mason’s Oath', rarity: 'rare',
    effect: 'Each Measure, Simple Mills score ×1, ×2, ×3, ×4, then ×5. Replays do not advance the count.',
  },
  'the-first-stone': {
    id: 'the-first-stone', name: 'Imhotep’s First Stone', fullName: 'The First Stone of Imhotep', rarity: 'legendary',
    effect: 'When three uninscribed plain Stones form a Simple Mill, replay it twice.',
  },
  'carpenters-square': {
    id: 'carpenters-square', name: 'The Carpenter’s Square', rarity: 'common',
    effect: 'The first time you complete a side of each ring per Measure, your next placement on that ring is free.',
  },
  'last-tessera': {
    id: 'last-tessera', name: 'The Last Tessera', rarity: 'rare',
    effect: 'Once a Measure, place a stone of any ordinary color to close a Perfect Ring. It matches the ring’s color until the Measure ends.',
  },
  'trestle': {
    id: 'trestle', name: 'The Trestle', rarity: 'rare',
    effect: 'Once a Measure, choose a stone from your bag and place it to complete a Bridge. Costs 1 action.',
  },
  'weavers-shuttle': {
    id: 'weavers-shuttle', name: 'The Weaver’s Shuttle', rarity: 'uncommon',
    effect: 'Each Exchange gains +60 points. If your previous scoring action this Measure was also an Exchange, replay the new mill once.',
  },
  'tide-clock': {
    id: 'tide-clock', name: 'The Tide Clock', rarity: 'uncommon', natureGift: 'moonstone',
    effect: 'When a Moonstone spends both charges, it recovers 1 charge. On an Exchange it recovers both. When you gain this relic, choose a plain Stone to become a Moonstone.',
  },
  'regents-seal': {
    id: 'regents-seal', name: 'The Regent’s Seal', rarity: 'rare', natureGift: 'crown',
    effect: 'When a Crown doubles a mill, it permanently gains 10 base value. On a Bridge, all seven stones gain 10 instead. Once per stone per action. When you gain this relic, choose a plain Stone to become a Crown.',
  },
  'divining-rod': {
    id: 'divining-rod', name: 'The Divining Rod', rarity: 'rare', natureGift: 'geode',
    effect: 'Each Geode you open also gives a matching relic, without its usual stone gift. Your first Geode from the Rod opens immediately. When you gain this relic, choose a plain Stone to become a Geode.',
  },
  'picos-chameleon': {
    id: 'picos-chameleon', name: 'Pico’s Chameleon', rarity: 'legendary', natureGift: 'chimera',
    effect: 'Once a Measure, place a Chimera from hand or bag for free. Choose its color and nature for this Measure. With The Bestiary, use a second Chimera too. When you gain this relic, choose a plain Stone to become a Chimera.',
  },
  'ovids-metamorphoses': {
    id: 'ovids-metamorphoses', name: 'Ovid’s Metamorphoses', rarity: 'rare', natureGift: 'chimera',
    effect: 'Each different nature your Chimeras have scored as this Attempt adds +25 points to every later mill and replay. Earlier Measures count too. When you gain this relic, choose a plain Stone to become a Chimera.',
  },
  'brass-hinge': {
    id: 'brass-hinge', name: 'The Brass Hinge', rarity: 'common',
    effect: 'Gain 1 action when you score a Linked Mill through a new shared point. Twice a Measure.',
  },
  'millwrights-axle': {
    id: 'millwrights-axle', name: 'The Millwright’s Axle', rarity: 'uncommon',
    effect: 'The shared stone of your first Linked Mill each Measure becomes the axle. Until it moves or leaves, each mill and replay in its connected group gains three times its base value.',
  },
  'ariadnes-spool': {
    id: 'ariadnes-spool', name: 'Ariadne’s Spool', rarity: 'legendary',
    effect: 'Once a Measure, after scoring a Linked Mill, you may replay its entire connected group. Replay each mill twice if the group has at least 4 mills.',
  },
  'camera-obscura': {
    id: 'camera-obscura', name: 'The Camera Obscura', rarity: 'uncommon',
    effect: 'Once a Measure, place a stone from your bag for free on the line opposite a standing mill of the same ordinary color.',
  },
  'promissory-note': {
    id: 'promissory-note', name: 'The Promissory Note', rarity: 'uncommon', natureGift: 'malachite',
    effect: 'Invest in a Malachite, then score it on a later action in the same Measure to earn $5 and gain 1 action. Once a Measure. When you gain this relic, choose a plain Stone to become Malachite.',
  },
  'green-lion': {
    id: 'green-lion', name: 'The Green Lion', rarity: 'rare', natureGift: 'malachite',
    effect: 'Investing in a Malachite permanently triples its base value instead of doubling it. When you gain this relic, choose a plain Stone to become Malachite.',
  },
  'eurydices-farewell': {
    id: 'eurydices-farewell', name: 'Eurydice’s Farewell', rarity: 'rare', natureGift: 'phantom',
    effect: 'Just before a Phantom’s ghost fades, replay each standing mill through it once. When you gain this relic, choose a plain Stone to become a Phantom.',
  },
  'croesus-stater': {
    id: 'croesus-stater', name: 'Croesus’ Stater', rarity: 'rare', natureGift: 'gold',
    effect: 'Gold scores +10 points per $1 in your purse at the start of the action, up to +200. Spend nothing. When you gain this relic, choose a plain Stone to become Gold.',
  },
  'still-point': {
    id: 'still-point', name: 'The Still Point', rarity: 'rare', natureGift: 'eternal',
    effect: 'Once a Measure, replace a movable stone in a standing mill with an Eternal from hand or bag for free. It takes that color for the Measure. Return the other stone to hand. The swap scores nothing. When you gain this relic, choose a plain Stone to become an Eternal.',
  },
};

export function censusBonus(owned: number): number {
  return 2 * Math.max(0, owned - 1);
}

/** Relics built around the discard. */
export const DISCARD_RELICS: readonly RelicId[] = [
  'scavenger', 'foundling', 'scrap-metal', 'painter',
  'fools-gold',
  'the-wastebasket',
  'the-pawnbroker',
  'the-kaleidoscope',
  'the-curator',
  'the-limners-brush',
  'the-phoenix',
  'the-inkwell',
  'the-censer', 'the-pelican',
  'the-undertaker',
  'the-chromatic-funeral',
];

/** Values the discard relics use, kept together so balance work changes one place. */

/** The Faithful Obol: $1 for every this many dollars held when a Measure is kept, up to the cap. */
export const INTEREST = { per: 5, cap: 4 } as const;

export const DISCARD_VALUES = {
  /** The Censer adds this much on top of each discarded stone’s base value. */
  censer: 60,
  /** The Pawnbroker: dollars per discarded stone, more for an inscribed one, and its cap per Measure. */
  pawnPlain: 1,
  pawn: 2,
  pawnCap: 4,
  /** The Kaleidoscope: actions once all three ordinary colors are discarded. */
  kaleidoscope: 5,
  /** The Phoenix: base value each returned stone gains. */
  phoenix: 5,
  /** The Inkwell: base value the replacement gains. */
  inkwell: 5,
  /** The Undertaker: points per stone in the discard pile, per mill or replay. */
  undertaker: 25,
  /** The Chromatic Funeral: percent per distinct ordinary color discarded. */
  funeral: 15,
} as const;
