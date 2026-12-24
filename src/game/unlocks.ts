/**
 * What an Attempt may be dealt, and which deeds open more of it.
 *
 * A player on the ladder starts with the Classic board, the Astrolabe, a hundred relics, seven
 * inscriptions and seven engravings. Deeds open the rest. Only the deeds are kept (src/profile.ts):
 * what each one opens is read from the table below, so the ladder can be retuned without touching a
 * save. An Attempt carries the lists it was dealt from (`GameState.pool`), so opening something halfway
 * through changes nothing until the next Attempt, and a retry of the same seed deals the same wares.
 *
 * A game without a pool deals from everything. That is the complete edition on the web, every fixture,
 * and every Attempt saved before the ladder existed.
 */
import type { BoardId, EngravingId, GameState, InstrumentId, Pool, RelicId, StoneType } from './types';

export const DEEDS = [
  'attempt', 'measure-3', 'measure-6', 'ninth', 'ninth-other',
  'degree-2', 'degree-4', 'degree-6', 'degree-9', 'hidden',
] as const;
export type Deed = typeof DEEDS[number];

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
};

/** A drawer of relics, named for a school in the Codex's Lineage. */
export interface Drawer {
  school: string;
  relics: readonly RelicId[];
}

export interface Rung {
  deed: Deed;
  /** How it is done, short enough to stand under a silhouette. Absent for what is not listed until it is found. */
  hint?: string;
  board?: BoardId;
  device?: InstrumentId;
  drawers?: readonly Drawer[];
  inscriptions?: readonly StoneType[];
  engravings?: readonly EngravingId[];
  /** The painted edition. */
  painted?: true;
}

export const LADDER: readonly Rung[] = [
  {
    deed: 'attempt',
    hint: 'Finish an Attempt',
    device: 'carillon',
    drawers: [{
      school: 'Pythagoras',
      relics: ['resonant-wire', 'the-polymath', 'sundial', 'the-cartographer', 'the-compass', 'the-reservoir',
        'aftershock', 'the-long-road', 'ouroboric-echo', 'chromatic-bridge', 'perpetuity',
        'the-tetraktys', 'the-sounding-board', 'the-golden-chain'],
    }],
  },
  { deed: 'measure-3', hint: 'Keep Measure III', board: 'weaver', inscriptions: ['opal', 'lapis'] },
  { deed: 'measure-6', hint: 'Keep Measure VI', device: 'balance', engravings: ['crossroads', 'palimpsest'] },
  {
    deed: 'ninth',
    hint: 'Keep the Ninth',
    board: 'nexus',
    device: 'automaton',
    drawers: [{
      school: 'Ostanes',
      relics: ['bookends', 'common-man', 'understudy', 'looking-glass', 'bellows', 'undertome',
        'hall-of-mirrors', 'sleight-of-hand', 'event-horizon', 'the-alchemical-marriage', 'the-phoenix',
        'solomons-circle', 'the-twin-cupels', 'the-drained-flask'],
    }, {
      school: 'The Alchemists of Alexandria',
      relics: ['the-pyre', 'the-copper-nail', 'the-copper-crucible', 'the-retort', 'rainbow',
        'the-philosophers-stone', 'the-palimpsest', 'the-colorless-crown', 'the-pelican',
        'the-great-transmutation', 'the-red-king',
        'the-peacocks-tail', 'the-athanor', 'the-rebis', 'the-black-drop'],
    }],
  },
  {
    deed: 'ninth-other',
    hint: 'Win with two devices',
    device: 'prism',
    inscriptions: ['emerald', 'chalcedony'],
    engravings: ['looking-glass', 'echo'],
  },
  {
    deed: 'degree-2',
    hint: 'Win at Degree II',
    board: 'labyrinth',
    drawers: [{
      school: 'The House of Wisdom',
      relics: ['scrap-metal', 'corner-shop', 'compound-interest', 'counterweight', 'appraiser',
        'the-golden-bough', 'tax-rebate', 'the-dividend', 'smuggler', 'the-merchant-king', 'shopkeepers-ledger',
        'the-moneychanger', 'the-touchstone', 'the-moon-almanac', 'the-assayers-hammer'],
    }, {
      school: 'The Cloisters',
      relics: ['the-circlet', 'unwound-watch', 'the-open-book', 'the-abutments', 'communion',
        'crown-of-rings', 'revolving-door', 'equilibrium', 'the-procession', 'the-living-board', 'the-empty-seat',
        'the-stylite', 'the-plain-habit', 'the-illuminated-page', 'the-bestiary'],
    }],
  },
  {
    deed: 'degree-4',
    hint: 'Win at Degree IV',
    device: 'reckoner',
    drawers: [{
      school: 'The Magi of Florence',
      relics: ['three-pockets', 'sympathetic-cut', 'the-collectors-eye', 'accord', 'secret-passage', 'bloodline',
        'the-keystone', 'harmonic-crown', 'kings-decree', 'architect', 'colorblind', 'cabinet',
        'the-tarocchi', 'torricellis-tube', 'the-iris-glass', 'the-pontifex'],
    }, {
      school: 'Dr. John Dee',
      relics: ['the-unplayed', 'the-opposition', 'the-memory-glass', 'the-silver-diptych', 'needle',
        'the-dichroscope', 'the-rosetta-stone', 'spirit-lantern', 'the-accompanist', 'the-doppelganger',
        'the-invisible-thread',
        'the-lituus', 'the-plumb-line'],
    }],
  },
  {
    deed: 'degree-6',
    hint: 'Win at Degree VI',
    board: 'ascetic',
    // The Black Testament answers Unstable, so the two open together.
    inscriptions: ['hematite', 'unstable'],
    engravings: ['wormhole', 'sanctuary'],
    drawers: [{
      school: 'The Rosicrucians',
      relics: ['amber-resin', 'the-tallow-candle', 'funeral-urn', 'the-second-draft', 'the-wandering-sigil',
        'black-testament', 'haunted-ground', 'the-self-cutting-burin', 'the-second-sun', 'master-engraver',
        'second-creation', 'the-returning-note',
        'the-mended-vessel', 'the-grafting-knife'],
    }, {
      school: 'The Golden Dawn',
      relics: ['the-ashen-coin', 'the-curator', 'the-undertow', 'the-unfinished-work', 'the-limners-brush',
        'the-chromatic-testament', 'the-sacrificial-altar', 'the-wild-court', 'the-black-key',
        'the-crooked-rule', 'the-inverted-world',
        'the-full-lamp'],
    }],
  },
  { deed: 'degree-9', hint: 'Win at Degree IX', painted: true },
  {
    // Nothing earns this yet, and nothing in the game lists it.
    deed: 'hidden',
    board: 'fractured',
    drawers: [{
      school: 'Aleister Crowley',
      relics: ['the-worn-sandal', 'butcher', 'the-broken-circle', 'survivor', 'the-turnstile',
        'double-or-nothing', 'gambler', 'moneylenders-stone', 'the-penumbra', 'devils-contract', 'the-last-word'],
    }, {
      school: 'Gurdjieff',
      relics: ['the-wastebasket', 'low-tide', 'the-changeling', 'the-wake', 'multiplication',
        'the-chromatic-funeral', 'the-lodestone', 'the-unclosed-door', 'the-winged-sandals', 'the-reversal',
        'philosophers-cabinet'],
    }],
  },
];

/** Everything a player's deeds have opened. */
export interface Opened {
  boards: readonly BoardId[];
  devices: readonly InstrumentId[];
  pool: Pool;
  painted: boolean;
}

export function openedBy(deeds: ReadonlySet<Deed>): Opened {
  const rungs = LADDER.filter(rung => deeds.has(rung.deed));
  return {
    boards: ['classic', ...rungs.flatMap(rung => rung.board ?? [])],
    devices: ['astrolabe', ...rungs.flatMap(rung => rung.device ?? [])],
    pool: {
      relics: [...STARTING_POOL.relics, ...rungs.flatMap(rung => rung.drawers ?? []).flatMap(drawer => drawer.relics)],
      inscriptions: [...STARTING_POOL.inscriptions, ...rungs.flatMap(rung => rung.inscriptions ?? [])],
      engravings: [...STARTING_POOL.engravings, ...rungs.flatMap(rung => rung.engravings ?? [])],
    },
    painted: rungs.some(rung => rung.painted),
  };
}

/** The deeds an Attempt has done as it stands, apart from those that depend on earlier victories. */
export function deedsIn(game: Pick<GameState, 'phase' | 'round' | 'endless'>): Deed[] {
  const over = game.phase === 'defeat' || game.phase === 'victory';
  const kept = game.phase === 'shop' || game.phase === 'victory' ? game.round : game.round - 1;
  const won = game.phase === 'victory' || game.endless;
  return [
    ...(over || won ? ['attempt' as const] : []),
    ...(kept >= 3 ? ['measure-3' as const] : []),
    ...(kept >= 6 ? ['measure-6' as const] : []),
    ...(won ? ['ninth' as const] : []),
  ];
}

export const inPool = (state: Pick<GameState, 'pool'>, kind: keyof Pool, id: string): boolean =>
  !state.pool || (state.pool[kind] as readonly string[]).includes(id);
