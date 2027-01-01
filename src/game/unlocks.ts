/**
 * What an Attempt may be dealt, and what opens more of it.
 *
 * A player on the ladder starts with the Classic board, the Astrolabe, a hundred relics, seven
 * inscriptions, seven engravings and every nature but two. Deeds open boards, devices and those two
 * natures, one at a time and slowly. Every other ware waits on a feat of its own, and an Attempt finds three of them at most. The opening hints at the Carillon. Other
 * milestones are revealed when a player earns them.
 *
 * An Attempt carries the lists it was dealt from (`GameState.pool`), so opening something changes nothing
 * until the next Attempt, and a retry of the same seed deals the same wares. A game without a pool deals
 * from everything. That is the complete edition on the web, every fixture, and every Attempt saved before
 * the ladder existed.
 */
import { achieved, tallyOf, type FeatKind } from './feats';
import { roman } from '../art/notebook';
import { INTRINSIC_IDS } from './intrinsic';
import { HIDDEN_RELICS, relicNatureGift } from './relics';
import type { BoardId, EngravingId, GameState, InstrumentId, IntrinsicId, Pool, RelicId, StoneType } from './types';

export const DEEDS = [
  'measure-6', 'ninth', 'devices-2', 'devices-3', 'degree-2', 'degree-3', 'degree-5', 'degree-7', 'degree-8', 'degree-9', 'degree-12', 'degree-15', 'black-sun',
] as const;
export type Deed = typeof DEEDS[number];

export interface Asked { measure?: number; degree?: number; devices?: number }
/**
 * What each deed asks. The ids are what the profile keeps, and a deed done stays done, so an id is only a name:
 * several say what the deed asked at first. Change the figures here and never the ids, or what a player has
 * already opened would close and be unlocked a second time.
 */
export const ASKED = {
  'measure-6': { measure: 7 },
  'devices-2': { devices: 2, degree: 1 },
  'devices-3': { devices: 3, degree: 2 },
  'degree-2': { degree: 3 },
  'degree-3': { degree: 4 },
  'degree-5': { degree: 6 },
  'degree-7': { degree: 8 },
  'degree-8': { degree: 9 },
  'degree-9': { degree: 10 },
  'degree-12': { degree: 13 },
  'degree-15': { degree: 16 },
} as const satisfies Partial<Record<Deed, Asked>>;

const keptWords = (id: 'measure-6') => `completing Measure ${roman(ASKED[id].measure)}`;
const degreeWords = (id: Extract<keyof typeof ASKED, `degree-${number}`>) => `winning at Degree ${roman(ASKED[id].degree)}`;
const devicesWords = (id: 'devices-2' | 'devices-3') =>
  `winning with ${id === 'devices-2' ? 'two' : 'three'} devices at Degree ${roman(ASKED[id].degree)} or higher`;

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
  { deed: 'measure-6', words: keptWords('measure-6'), device: 'carillon' },
  { deed: 'ninth', words: 'completing the Ninth', board: 'weaver' },
  { deed: 'devices-2', words: devicesWords('devices-2'), device: 'balance' },
  { deed: 'degree-2', words: degreeWords('degree-2'), board: 'nexus' },
  { deed: 'degree-3', words: degreeWords('degree-3'), device: 'automaton' },
  { deed: 'devices-3', words: devicesWords('devices-3'), device: 'prism' },
  { deed: 'degree-5', words: degreeWords('degree-5'), board: 'labyrinth' },
  { deed: 'degree-7', words: degreeWords('degree-7'), board: 'ascetic' },
  { deed: 'degree-8', words: degreeWords('degree-8'), device: 'reckoner' },
  { deed: 'degree-9', words: degreeWords('degree-9'), painted: true },
  { deed: 'degree-12', words: degreeWords('degree-12'), nature: 'geode' },
  { deed: 'degree-15', words: degreeWords('degree-15'), nature: 'chimera' },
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
  simple: [[6, 'honest-work'], [9, 'the-plumb-line'], [12, 'bookends'], [15, 'the-plain-habit'],
    [16, 'the-masons-oath'], [19, 'understudy']],
  junctions: [[2, 'millwrights-axle']],
  network: [[1, 'ariadnes-spool']],
  investments: [[2, 'promissory-note']],
  malachiteBase: [[80, 'green-lion']],
  ghostMills: [[2, 'eurydices-farewell']],
  richGold: [[1, 'croesus-stater']],
  largeEternal: [[1, 'still-point']],
  corner: [[1, 'carpenters-square']],
  seven: [[1, 'last-tessera']],
  exchangeChain: [[2, 'weavers-shuttle']],
  tides: [[3, 'tide-clock']],
  crowns: [[3, 'regents-seal']],
  openedGeodes: [[2, 'divining-rod']],
  faces: [[2, 'ovids-metamorphoses']],
  oneChimera: [[3, 'picos-chameleon']],
  plainMills: [[4, 'the-riverbed'], [9, 'the-journeyman']],
  bareSimple: [[8, 'the-first-stone']],
  linked: [[2, 'brass-hinge'], [3, 'the-golden-chain'], [6, 'resonant-wire'], [8, 'the-grafting-knife'], [10, 'aftershock'],
    [12, 'engravings:crossroads'], [15, 'harmonic-crown'], [18, 'the-long-road'], [22, 'the-invisible-thread']],
  restoration: [[5, 'the-mended-vessel'], [8, 'the-wake'], [10, 'the-second-draft'], [13, 'ouroboric-echo'],
    [16, 'engravings:echo'], [18, 'the-broken-circle'], [22, 'the-returning-note'], [28, 'the-empty-seat']],
  double: [[1, 'the-twin-cupels'], [3, 'the-rebis'], [4, 'equilibrium']],
  exchange: [[1, 'the-moneychanger'], [3, 'the-turnstile'], [4, 'engravings:wormhole'], [5, 'the-changeling'],
    [7, 'revolving-door']],
  bridge: [[1, 'the-pontifex'], [2, 'trestle'], [3, 'the-keystone'], [5, 'the-procession']],
  spectrum: [[1, 'rainbow'], [2, 'the-iris-glass'], [4, 'the-peacocks-tail'], [5, 'the-colorless-crown'],
    [6, 'the-chromatic-testament'], [8, 'chromatic-bridge']],
  reflection: [[1, 'the-memory-glass'], [2, 'camera-obscura'], [3, 'the-silver-diptych'], [4, 'the-dichroscope'],
    [5, 'engravings:looking-glass'], [6, 'the-opposition']],
  'perfect-ring': [[1, 'the-circlet'], [2, 'the-compass'], [4, 'solomons-circle'], [5, 'crown-of-rings'],
    [6, 'the-athanor']],
  kept: [[3, 'amber-resin'], [6, 'the-tallow-candle'], [7, 'the-living-board'], [8, 'sundial'],
    [9, 'engravings:sanctuary']],
  mills: [[15, 'low-tide'], [22, 'the-sounding-board'], [29, 'the-reservoir'], [36, 'the-stylite'],
    [43, 'the-limners-brush'], [51, 'perpetuity'], [62, 'the-rosetta-stone']],
  lines: [[10, 'the-worn-sandal'], [11, 'the-cartographer'], [12, 'the-palimpsest'], [13, 'secret-passage'],
    [14, 'engravings:palimpsest'], [15, 'the-abutments'], [16, 'the-winged-sandals']],
  best: [[700, 'the-copper-nail'], [1200, 'the-unplayed'], [2400, 'the-polymath'], [4000, 'sympathetic-cut'],
    [6000, 'gambler'], [9500, 'the-wild-court'], [14000, 'the-tetraktys'], [24000, 'the-accompanist'],
    [42000, 'double-or-nothing']],
  money: [[9, 'scrap-metal'], [12, 'corner-shop'], [15, 'compound-interest'], [19, 'tax-rebate'],
    [22, 'the-dividend'], [27, 'the-golden-bough'], [34, 'the-merchant-king']],
  relics: [[6, 'three-pockets'], [9, 'appraiser'], [11, 'the-curator'], [13, 'smuggler'], [15, 'cabinet'],
    [18, 'philosophers-cabinet']],
  rares: [[2, 'the-open-book'], [4, 'needle'], [5, 'the-lodestone'], [6, 'the-black-key'], [7, 'the-reversal'],
    [9, 'the-great-transmutation']],
  cuts: [[4, 'communion'], [7, 'the-collectors-eye'], [8, 'inscriptions:lapis'], [9, 'accord'],
    [11, 'the-copper-crucible'], [13, 'inscriptions:chalcedony'], [17, 'multiplication']],
  stack: [[3, 'inscriptions:opal'], [4, 'the-illuminated-page'], [6, 'inscriptions:emerald'],
    [8, 'inscriptions:unstable']],
  marks: [[1, 'the-ashen-coin'], [2, 'the-wandering-sigil'], [4, 'the-self-cutting-burin'], [5, 'architect'],
    [7, 'master-engraver']],
  stones: [[16, 'common-man'], [18, 'the-undertow'], [20, 'undertome'], [24, 'second-creation']],
  fewest: [[13, 'the-wastebasket'], [10, 'butcher'], [8, 'devils-contract'], [7, 'the-drained-flask']],
  natures: [[5, 'the-tarocchi'], [6, 'the-doppelganger'], [8, 'the-alchemical-marriage'], [9, 'black-testament']],
  base: [[75, 'the-touchstone'], [130, 'counterweight'], [200, 'the-pelican'], [280, 'bloodline'],
    [340, 'inscriptions:hematite'], [450, 'the-pyre'], [680, 'the-red-king']],
  omens: [[1, 'funeral-urn'], [2, 'the-lituus'], [3, 'the-second-sun']],
  mastery: [[3, 'the-full-lamp'], [5, 'the-retort'], [6, 'the-unfinished-work'], [7, 'the-philosophers-stone'],
    [9, 'the-crooked-rule']],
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
  degree: [[2, 'survivor'], [3, 'the-sacrificial-altar'], [4, 'colorblind'], [5, 'unwound-watch'],
    [6, 'the-phoenix'], [7, 'the-chromatic-funeral'], [8, 'the-unclosed-door'], [9, 'the-inverted-world']],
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
  return [...(kept >= ASKED['measure-6'].measure ? ['measure-6' as const] : []), ...(won ? ['ninth' as const] : []), ...(dark ? ['black-sun' as const] : [])];
}

export const inPool = (state: Pick<GameState, 'pool'>, kind: WareKind, id: string): boolean =>
  state.pool ? (state.pool[kind] as readonly string[]).includes(id) : kind !== 'relics' || !(HIDDEN_RELICS as readonly string[]).includes(id);
