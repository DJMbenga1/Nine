/**
 * What an Attempt may be dealt, and what opens more of it.
 *
 * A player on the ladder starts with the Classic board, the Astrolabe, a hundred relics, seven
 * inscriptions, seven engravings and every nature but two. Deeds open boards, devices and those two
 * natures, one at a time and slowly. Every other ware waits on a feat of its own, and an Attempt finds three of them at most. The game never says how a
 * locked thing is opened, only what was done once it is.
 *
 * An Attempt carries the lists it was dealt from (`GameState.pool`), so opening something changes nothing
 * until the next Attempt, and a retry of the same seed deals the same wares. A game without a pool deals
 * from everything. That is the complete edition on the web, every fixture, and every Attempt saved before
 * the ladder existed.
 */
import { achieved, tallyOf, type FeatKind } from './feats';
import { INTRINSIC_IDS } from './intrinsic';
import { HIS_RELICS, relicNatureGift } from './relics';
import type { BoardId, EngravingId, GameState, InstrumentId, IntrinsicId, Pool, RelicId, StoneType } from './types';

export const DEEDS = [
  'measure-6', 'ninth', 'devices-2', 'devices-3', 'degree-2', 'degree-3', 'degree-5', 'degree-7', 'degree-8', 'degree-9', 'degree-12', 'degree-15', 'black-sun',
] as const;
export type Deed = typeof DEEDS[number];

/** The natures of the high Degrees, which the ladder keeps back. */
const LATE_NATURES: readonly IntrinsicId[] = ['geode', 'chimera'];

/** 40 common, 38 uncommon, 18 rare and 4 legendary. The First Lesson's gifts are all among them. */
export const STARTING_POOL: Pool = {
  relics: [
    'opening-move', 'traveler', 'merchants-coin', 'alchemists-eye', 'master-mason', 'the-hermit',
    'first-principles', 'the-unremarkable', 'the-unadorned', 'the-mint', 'the-inkwell', 'apprentice',
    'crimson-harvest', 'blue-moon', 'emerald-ledger', 'shopkeepers-favor', 'fools-gold', 'ransom',
    'crossroads', 'outer-watch', 'spindle', 'night-shift', 'steady-hand', 'courier', 'empty-sleeve',
    'scarlet-seal', 'indigo-seal', 'jade-seal', 'chalk', 'mortar', 'penny-pincher', 'foundling',
    'tollbook', 'pocket-watch', 'whetstone', 'the-overflowing-chalice', 'the-wax-seal', 'ninth-notch',
    'first-figure', 'wells-due',

    'ouroboros', 'architects-seal', 'brotherhood', 'isolation', 'threefold-pact', 'the-tripod',
    'the-menagerie', 'second-life', 'gilded-lineage', 'the-single-cut', 'the-lapidary',
    'ancient-foundation', 'the-junction', 'the-chisel', 'the-collector', 'the-hoarder', 'monochrome',
    'the-pendulum', 'the-pawnbroker', 'the-undertaker', 'historian', 'scavenger', 'ashes-to-ashes',
    'miser', 'furnace', 'royal-blood', 'satchel', 'pilgrim', 'painter', 'borrowed-time', 'springboard',
    'offering', 'rain-check', 'yardstick', 'the-censer', 'backstage', 'the-silver-purse', 'vault',

    'twin-crown', 'empty-throne', 'hourglass', 'amplifier', 'the-grand-design', 'the-ninth-bell',
    'the-conjunction', 'three-principles', 'redoubled', 'the-prodigy', 'the-inheritance',
    'crownless-fortune', 'the-bargain', 'small-fortune', 'the-kaleidoscope', 'glass-house', 'ferryman',
    'the-grand-census',

    'the-blue-hour', 'trinity', 'last-rites', 'timekeeper',
  ],
  inscriptions: ['golden', 'ruby', 'mercury', 'jasper', 'prism', 'quartz', 'amethyst'],
  engravings: ['forge', 'bell', 'spring', 'prismatic', 'pyre', 'whirlpool', 'orchard'],
  natures: INTRINSIC_IDS.filter(id => !LATE_NATURES.includes(id)),
};

export interface Rung {
  deed: Deed;
  /** What was done, for the medal. */
  words: string;
  board?: BoardId;
  device?: InstrumentId;
  nature?: IntrinsicId;
  /** The painted edition. */
  painted?: true;
  /** Left out of the cabinet and the Codex until it is open. */
  unlisted?: true;
}

export const LADDER: readonly Rung[] = [
  { deed: 'measure-6', words: 'completing Measure VI', device: 'carillon' },
  { deed: 'ninth', words: 'completing the Ninth', board: 'weaver' },
  { deed: 'devices-2', words: 'winning with two devices', device: 'balance' },
  { deed: 'degree-2', words: 'winning at Degree II', board: 'nexus' },
  { deed: 'degree-3', words: 'winning at Degree III', device: 'automaton' },
  { deed: 'devices-3', words: 'winning with three devices', device: 'prism' },
  { deed: 'degree-5', words: 'winning at Degree V', board: 'labyrinth' },
  { deed: 'degree-7', words: 'winning at Degree VII', board: 'ascetic' },
  { deed: 'degree-8', words: 'winning at Degree VIII', device: 'reckoner' },
  { deed: 'degree-9', words: 'winning at Degree IX', painted: true },
  { deed: 'degree-12', words: 'winning at Degree XII', nature: 'geode' },
  { deed: 'degree-15', words: 'winning at Degree XV', nature: 'chimera' },
  { deed: 'black-sun', words: 'letting the ninth fire go out', board: 'fractured', unlisted: true },
];

type WareKind = 'relics' | 'inscriptions' | 'engravings';
/** Relics, inscriptions and engravings share some ids, so a find is kept under both its kind and its id. */
export type FindKey = `${WareKind}:${string}`;

/**
 * The feat each hidden ware waits on, easiest first in each row. An id alone is a relic. The figures come from
 * bot Attempts on the starting hundred (docs/unlocks.md).
 */
const FEATS: Partial<Record<FeatKind, readonly (readonly [number, RelicId | `inscriptions:${StoneType}` | `engravings:${EngravingId}`])[]>> = {
  simple: [[8, 'the-plumb-line'], [11, 'bookends'], [14, 'the-plain-habit'], [17, 'understudy']],
  linked: [[3, 'the-golden-chain'], [5, 'resonant-wire'], [7, 'the-grafting-knife'], [9, 'aftershock'],
    [10, 'engravings:crossroads'], [13, 'harmonic-crown'], [16, 'the-long-road'], [20, 'the-invisible-thread']],
  restoration: [[5, 'the-mended-vessel'], [7, 'the-wake'], [9, 'the-second-draft'], [12, 'ouroboric-echo'],
    [14, 'engravings:echo'], [16, 'the-broken-circle'], [20, 'the-returning-note'], [25, 'the-empty-seat']],
  double: [[1, 'the-twin-cupels'], [2, 'the-rebis'], [3, 'equilibrium']],
  exchange: [[1, 'the-moneychanger'], [2, 'the-turnstile'], [3, 'engravings:wormhole'], [4, 'the-changeling'],
    [6, 'revolving-door']],
  bridge: [[1, 'the-pontifex'], [2, 'the-keystone'], [4, 'the-procession']],
  spectrum: [[1, 'rainbow'], [2, 'the-iris-glass'], [3, 'the-peacocks-tail'], [4, 'the-colorless-crown'],
    [5, 'the-chromatic-testament'], [7, 'chromatic-bridge']],
  reflection: [[1, 'the-memory-glass'], [2, 'the-silver-diptych'], [3, 'the-dichroscope'],
    [4, 'engravings:looking-glass'], [5, 'the-opposition']],
  'perfect-ring': [[1, 'the-circlet'], [2, 'the-compass'], [3, 'solomons-circle'], [4, 'crown-of-rings'],
    [5, 'the-athanor']],
  kept: [[3, 'amber-resin'], [5, 'the-tallow-candle'], [7, 'the-living-board'], [8, 'sundial'],
    [9, 'engravings:sanctuary']],
  mills: [[14, 'low-tide'], [20, 'the-sounding-board'], [26, 'the-reservoir'], [32, 'the-stylite'],
    [38, 'the-limners-brush'], [45, 'perpetuity'], [55, 'the-rosetta-stone']],
  lines: [[9, 'the-worn-sandal'], [11, 'the-cartographer'], [12, 'the-palimpsest'], [13, 'secret-passage'],
    [14, 'engravings:palimpsest'], [15, 'the-abutments'], [16, 'the-winged-sandals']],
  best: [[600, 'the-copper-nail'], [1000, 'the-unplayed'], [2000, 'the-polymath'], [3500, 'sympathetic-cut'],
    [5000, 'gambler'], [8000, 'the-wild-court'], [12000, 'the-tetraktys'], [20000, 'the-accompanist'],
    [35000, 'double-or-nothing']],
  money: [[8, 'scrap-metal'], [11, 'corner-shop'], [14, 'compound-interest'], [17, 'tax-rebate'],
    [20, 'the-dividend'], [24, 'the-golden-bough'], [30, 'the-merchant-king']],
  relics: [[6, 'three-pockets'], [8, 'appraiser'], [10, 'the-curator'], [12, 'smuggler'], [14, 'cabinet'],
    [17, 'philosophers-cabinet']],
  rares: [[2, 'the-open-book'], [3, 'needle'], [4, 'the-lodestone'], [5, 'the-black-key'], [6, 'the-reversal'],
    [8, 'the-great-transmutation']],
  cuts: [[4, 'communion'], [6, 'the-collectors-eye'], [7, 'inscriptions:lapis'], [8, 'accord'],
    [10, 'the-copper-crucible'], [12, 'inscriptions:chalcedony'], [15, 'multiplication']],
  stack: [[3, 'inscriptions:opal'], [4, 'the-illuminated-page'], [5, 'inscriptions:emerald'],
    [7, 'inscriptions:unstable']],
  marks: [[1, 'the-ashen-coin'], [2, 'the-wandering-sigil'], [3, 'the-self-cutting-burin'], [4, 'architect'],
    [6, 'master-engraver']],
  stones: [[15, 'common-man'], [17, 'the-undertow'], [19, 'undertome'], [22, 'second-creation']],
  fewest: [[13, 'the-wastebasket'], [11, 'butcher'], [9, 'devils-contract'], [8, 'the-drained-flask']],
  natures: [[5, 'the-tarocchi'], [6, 'the-doppelganger'], [7, 'the-alchemical-marriage'], [8, 'black-testament']],
  base: [[70, 'the-touchstone'], [120, 'counterweight'], [180, 'the-pelican'], [250, 'bloodline'],
    [300, 'inscriptions:hematite'], [400, 'the-pyre'], [600, 'the-red-king']],
  omens: [[1, 'funeral-urn'], [2, 'the-lituus'], [3, 'the-second-sun']],
  mastery: [[3, 'the-full-lamp'], [4, 'the-retort'], [5, 'the-unfinished-work'], [6, 'the-philosophers-stone'],
    [8, 'the-crooked-rule']],
  'own-ember': [[3, 'bellows']],
  'own-mirror': [[2, 'hall-of-mirrors'], [3, 'looking-glass']],
  'own-trickster': [[2, 'sleight-of-hand']],
  'own-void': [[2, 'torricellis-tube'], [3, 'event-horizon']],
  'own-moonstone': [[2, 'the-moon-almanac']],
  'own-crown': [[2, 'kings-decree']],
  'own-phantom': [[2, 'spirit-lantern'], [3, 'haunted-ground']],
  'own-eclipse': [[1, 'the-black-drop'], [2, 'the-penumbra']],
  'own-malachite': [[2, 'moneylenders-stone']],
  'own-eternal': [[2, 'the-last-word']],
  'own-geode': [[1, 'the-assayers-hammer']],
  'own-chimera': [[1, 'the-bestiary']],
  name: [[1, 'shopkeepers-ledger']],
  degree: [[1, 'survivor'], [2, 'the-sacrificial-altar'], [3, 'colorblind'], [4, 'unwound-watch'],
    [5, 'the-phoenix'], [6, 'the-chromatic-funeral'], [7, 'the-unclosed-door'], [8, 'the-inverted-world']],
};

export interface Find {
  key: FindKey;
  kind: WareKind;
  id: string;
  feat: FeatKind;
  n: number;
  /** Its place in its row: the later, the harder. */
  rank: number;
}

export const FINDS: readonly Find[] = Object.entries(FEATS).flatMap(([feat, row]) => row.map(([n, name], rank): Find => {
  const [kind, id] = (name.includes(':') ? name.split(':') : ['relics', name]) as [WareKind, string];
  return { key: `${kind}:${id}`, kind, id, feat: feat as FeatKind, n, rank };
})).sort((a, b) => a.rank - b.rank);

/** The most an Attempt can find. */
export const FINDS_PER_ATTEMPT = 3;

/** A relic that answers another locked ware waits for it. */
const NEEDS: Partial<Record<FindKey, FindKey>> = { 'relics:black-testament': 'inscriptions:unstable' };

/** What an Attempt that has ended finds: the hardest it managed, so the easy ones are left for a poorer day. */
export function findsIn(game: GameState, found: ReadonlySet<string>, limit = FINDS_PER_ATTEMPT): FindKey[] {
  if (limit <= 0) return [];
  const tally = tallyOf(game);
  return FINDS.filter(({ key, feat, n }) => !found.has(key) && achieved(tally, feat, n) && (!NEEDS[key] || found.has(NEEDS[key]!)))
    .slice(-limit).map(({ key }) => key);
}

/** Everything a player has opened. */
export interface Opened {
  boards: readonly BoardId[];
  devices: readonly InstrumentId[];
  pool: Pool;
  painted: boolean;
}

export function openedBy(deeds: ReadonlySet<Deed>, found: ReadonlySet<string> = new Set()): Opened {
  const rungs = LADDER.filter(rung => deeds.has(rung.deed));
  const natures = [...STARTING_POOL.natures!, ...rungs.flatMap(rung => rung.nature ?? [])];
  /** A relic that comes with a stone of a nature still locked waits for it, found or not. */
  const waits = (id: RelicId) => { const gift = relicNatureGift(id); return !!gift && !natures.includes(gift.nature); };
  const wares = <K extends WareKind>(kind: K) =>
    [...STARTING_POOL[kind], ...FINDS.filter(find => find.kind === kind && found.has(find.key)).map(find => find.id)] as unknown as Pool[K];
  return {
    boards: ['classic', ...rungs.flatMap(rung => rung.board ?? [])],
    devices: ['astrolabe', ...rungs.flatMap(rung => rung.device ?? [])],
    pool: { relics: wares('relics').filter(id => !waits(id)), inscriptions: wares('inscriptions'), engravings: wares('engravings'), natures },
    painted: rungs.some(rung => rung.painted),
  };
}

/** The deeds an Attempt has done as it stands, apart from those the Degree marks prove. */
export function deedsIn(game: Pick<GameState, 'phase' | 'round' | 'endless' | 'board'>): Deed[] {
  const kept = game.phase === 'shop' || game.phase === 'victory' ? game.round : game.round - 1;
  const won = game.phase === 'victory' || game.endless;
  // The ninth night: lost with nine stones standing.
  const dark = game.phase === 'defeat' && game.round === 9 && !game.endless && game.board.filter(stone => stone && !stone.spectral).length === 9;
  return [...(kept >= 6 ? ['measure-6' as const] : []), ...(won ? ['ninth' as const] : []), ...(dark ? ['black-sun' as const] : [])];
}

export const inPool = (state: Pick<GameState, 'pool'>, kind: WareKind, id: string): boolean =>
  state.pool ? (state.pool[kind] as readonly string[]).includes(id) : kind !== 'relics' || !(HIS_RELICS as readonly string[]).includes(id);
