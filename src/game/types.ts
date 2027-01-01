import type { SecretOmen } from './ash';

export type OrdinaryColor = 'red' | 'blue' | 'green';
export type Color = OrdinaryColor | 'prismatic';

export type IntrinsicId = 'stone' | 'gold' | 'ruby' | 'ember' | 'mirror' | 'crown' | 'void' | 'eternal' | 'trickster' | 'phantom' | 'moonstone' | 'eclipse' | 'malachite' | 'geode' | 'chimera';

export type Rarity = 'common' | 'uncommon' | 'rare' | 'legendary';

export type BoardId = 'classic' | 'weaver' | 'nexus' | 'labyrinth' | 'ascetic' | 'fractured' | 'firmament';

export type InstrumentId = 'astrolabe' | 'carillon' | 'balance' | 'automaton' | 'prism' | 'reckoner' | 'scribe';

/** Round counters and the Reckoner's permanent score. Wild ids are temporary and never copied onto a stone. */
export interface InstrumentState {
  discovery: number;
  chimes: number;
  placements: number;
  wilds: string[];
  knowledge: number;
  roundKnowledge: number;
  known: FormationId[];
  /** The Scribe: the placements redrawn this Measure, in order. */
  ink?: InkMark[];
  /** The Scribe: every placement made this Measure, as it is written down. */
  written?: InkMark[];
  /** The Scribe: placements and slides taken this Measure. Ink answers some of them. */
  strokes?: number;
}

/** One placement on The Scribe's strip. */
export interface InkMark {
  pos: number;
  color: Color;
}

/** The strip a finished Measure left, and the placements circled on it, in the order they will be redrawn. */
export interface ScribeStrip {
  marks: InkMark[];
  chosen: number[];
}

export interface InstrumentPulse {
  bonus: number;
  exact?: string;
  label: string;
  mills: number[];
  note: string;
  discovery: number;
  chimes: number;
}

export type StoneType =
  | 'ordinary'
  | 'golden'
  | 'ruby'
  | 'mercury'
  | 'crown'
  | 'emerald'
  | 'sapphire'
  | 'prism'
  | 'amethyst'
  | 'onyx'
  | 'quartz'
  | 'opal'
  | 'amber'
  | 'jasper'
  | 'topaz'
  | 'obsidian'
  | 'hematite'
  | 'magnetic'
  | 'chalcedony'
  | 'lapis'
  | 'unstable';

export type EngravingId =
  | 'orchard'
  | 'whirlpool'
  | 'pyre'
  | 'reversal'
  | 'doppelganger'
  | 'bell'
  | 'crossroads'
  | 'spring'
  | 'forge'
  | 'empowered'
  | 'gilded'
  | 'royal'
  | 'prismatic'
  | 'infusion'
  | 'momentum'
  | 'foundation'
  | 'discovery'
  | 'conductor'
  | 'amplifying-seal'
  | 'echo'
  | 'sanctuary'
  | 'convergence'
  | 'reservoir'
  | 'anchor'
  | 'lens'
  | 'chromatic-seal'
  | 'keystone'
  | 'palimpsest'
  | 'crucible'
  | 'aqueduct'
  | 'wormhole'
  | 'looking-glass';

export type RelicId =
  | 'amber-resin'
  | 'the-pyre'
  | 'the-doppelganger'
  | 'the-reversal'
  | 'the-wake'
  | 'the-polymath'
  | 'the-reservoir'
  | 'the-merchant-king'
  | 'the-golden-bough'
  | 'the-blue-hour'
  | 'the-undertow'
  | 'the-red-king'
  | 'bloodline'
  | 'bookends'
  | 'crossroads'
  | 'outer-watch'
  | 'spindle'
  | 'corner-shop'
  | 'night-shift'
  | 'steady-hand'
  | 'courier'
  | 'empty-sleeve'
  | 'three-pockets'
  | 'scarlet-seal'
  | 'indigo-seal'
  | 'jade-seal'
  | 'chalk'
  | 'mortar'
  | 'low-tide'
  | 'penny-pincher'
  | 'foundling'
  | 'scrap-metal'
  | 'tollbook'
  | 'pocket-watch'
  | 'tax-rebate'
  | 'whetstone'
  | 'satchel'
  | 'pilgrim'
  | 'rainbow'
  | 'painter'
  | 'borrowed-time'
  | 'springboard'
  | 'undertome'
  | 'offering'
  | 'appraiser'
  | 'backstage'
  | 'rain-check'
  | 'yardstick'
  | 'bellows'
  | 'counterweight'
  | 'sundial'
  | 'needle'
  | 'vault'
  | 'gambler'
  | 'smuggler'
  | 'revolving-door'
  | 'double-or-nothing'
  | 'architect'
  | 'cabinet'
  | 'timekeeper'
  | 'colorblind'
  | 'devils-contract'
  | 'apprentice'
  | 'historian'
  | 'scavenger'
  | 'ashes-to-ashes'
  | 'butcher'
  | 'miser'
  | 'crimson-harvest'
  | 'blue-moon'
  | 'emerald-ledger'
  | 'understudy'
  | 'haunted-ground'
  | 'furnace'
  | 'royal-blood'
  | 'kings-decree'
  | 'looking-glass'
  | 'common-man'
  | 'ferryman'
  | 'the-winged-sandals'
  | 'secret-passage'
  | 'shopkeepers-favor'
  | 'last-rites'
  | 'glass-house'
  | 'survivor'
  | 'event-horizon'
  | 'fools-gold'
  | 'compound-interest'
  | 'ransom'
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
  | 'master-mason'
  | 'perpetuity'
  | 'amplifier'
  | 'isolation'
  | 'aftershock'
  | 'ouroboric-echo'
  | 'the-hermit'
  | 'first-principles'
  | 'the-grand-design'
  | 'the-ninth-bell'
  | 'the-rosetta-stone'
  | 'the-second-draft'
  | 'crown-of-rings'
  | 'the-circlet'
  | 'the-conjunction'
  | 'the-philosophers-stone'
  | 'the-opposition'
  | 'three-principles'
  | 'threefold-pact'
  | 'the-menagerie'
  | 'the-unremarkable'
  | 'second-life'
  | 'hall-of-mirrors'
  | 'gilded-lineage'
  | 'redoubled'
  | 'sleight-of-hand'
  | 'spirit-lantern'
  | 'the-last-word'
  | 'the-inheritance'
  | 'the-collectors-eye'
  | 'shopkeepers-ledger'
  | 'ninth-notch'
  | 'first-figure'
  | 'wells-due'
  | 'unwound-watch'
  | 'accord'
  | 'the-unadorned'
  | 'the-single-cut'
  | 'the-lapidary'
  | 'the-prodigy'
  | 'sympathetic-cut'
  | 'chromatic-bridge'
  | 'ancient-foundation'
  | 'the-junction'
  | 'the-chisel'
  | 'the-long-road'
  | 'harmonic-crown'
  | 'the-returning-note'
  | 'the-collector'
  | 'crownless-fortune'
  | 'the-bargain'
  | 'small-fortune'
  | 'the-grand-census'
  | 'the-hoarder'
  | 'the-dividend'
  | 'the-mint'
  | 'trinity'
  | 'monochrome'
  | 'the-wild-court'
  | 'the-pendulum'
  | 'the-accompanist'
  | 'the-unplayed'
  | 'the-colorless-crown'
  | 'the-wastebasket'
  | 'the-pawnbroker'
  | 'the-kaleidoscope'
  | 'the-curator'
  | 'the-limners-brush'
  | 'the-phoenix'
  | 'the-inkwell'
  | 'the-pelican'
  | 'moneylenders-stone'
  | 'the-penumbra'
  | 'resonant-wire'
  | 'black-testament'
  | 'funeral-urn'
  | 'the-censer'
  | 'philosophers-cabinet'
  | 'second-creation'
  | 'multiplication'
  | 'master-engraver'
  | 'the-undertaker'
  | 'the-chromatic-funeral'
  | 'the-changeling'
  | 'the-keystone'
  | 'the-turnstile'
  | 'the-abutments'
  | 'the-memory-glass'
  | 'the-silver-diptych'
  | 'the-dichroscope'
  | 'the-peacocks-tail'
  | 'solomons-circle'
  | 'the-golden-chain'
  | 'the-plumb-line'
  | 'the-twin-cupels'
  | 'the-mended-vessel'
  | 'the-moneychanger'
  | 'the-pontifex'
  | 'the-iris-glass'
  | 'the-athanor'
  | 'the-grafting-knife'
  | 'the-rebis'
  | 'the-tetraktys'
  | 'the-stylite'
  | 'the-plain-habit'
  | 'the-illuminated-page'
  | 'the-drained-flask'
  | 'the-tarocchi'
  | 'the-touchstone'
  | 'torricellis-tube'
  | 'the-moon-almanac'
  | 'the-black-drop'
  | 'the-lituus'
  | 'the-sounding-board'
  | 'the-full-lamp'
  | 'the-assayers-hammer'
  | 'the-bestiary'
  | 'the-ninth-lamp'
  | 'the-running-mill'
  | 'the-taken-men'
  | 'carpenters-square'
  | 'last-tessera'
  | 'trestle'
  | 'weavers-shuttle'
  | 'tide-clock'
  | 'regents-seal'
  | 'divining-rod'
  | 'picos-chameleon'
  | 'brass-hinge'
  | 'millwrights-axle'
  | 'ariadnes-spool'
  | 'camera-obscura'
  | 'promissory-note'
  | 'green-lion'
  | 'eurydices-farewell'
  | 'croesus-stater'
  | 'still-point'
  | 'ovids-metamorphoses'
  | 'honest-work'
  | 'the-riverbed'
  | 'the-journeyman'
  | 'the-masons-oath'
  | 'the-first-stone'
  | 'borrowed-minute'
  | 'pressed-flower'
  | 'silvered-edge'
  | 'third-wick'
  | 'unfinished-sum'
  | 'cold-ember'
  | 'brass-punch'
  | 'next-pupil'
  | 'the-compass'
  | 'the-tripod'
  | 'equilibrium'
  | 'the-tallow-candle'
  | 'the-copper-nail'
  | 'the-overflowing-chalice'
  | 'the-ashen-coin'
  | 'the-worn-sandal'
  | 'the-wax-seal'
  | 'the-unfinished-work'
  | 'the-copper-crucible'
  | 'the-cartographer'
  | 'the-open-book'
  | 'the-silver-purse'
  | 'the-broken-circle'
  | 'the-retort'
  | 'the-wandering-sigil'
  | 'the-second-sun'
  | 'the-black-key'
  | 'the-chromatic-testament'
  | 'the-self-cutting-burin'
  | 'the-lodestone'
  | 'the-palimpsest'
  | 'the-procession'
  | 'the-sacrificial-altar'
  | 'the-unclosed-door'
  | 'the-invisible-thread'
  | 'the-living-board'
  | 'the-empty-seat'
  | 'the-alchemical-marriage'
  | 'the-inverted-world'
  | 'the-crooked-rule'
  | 'the-great-transmutation';

/** The color a mill is allowed to claim. Trinity is a mill identity, not a stone color. */
export type MillColor = OrdinaryColor | 'trinity';

/**
 * The nine formations. An action scores one. Three are board achievements and come first: Perfect
 * Ring, Spectrum, Reflection, in that priority. Without one, the action's lines take the first of six
 * standard formations: Double Mill, Restoration, Exchange, Bridge, Linked Mill, Simple Mill.
 */
export type FormationId =
  | 'simple'
  | 'double'
  | 'linked'
  | 'restoration'
  | 'spectrum'
  | 'perfect-ring'
  | 'exchange'
  | 'bridge'
  | 'reflection';

export type ServiceId = 'carve' | 'cull' | 'dye' | 'replicate' | 'polish';

export type DirectFormation = 'simple' | 'double' | 'linked' | 'restoration' | 'exchange' | 'bridge';

/** Formations awarded once for the board pattern, even if several lines complete it. */
export type BoardAchievementId = 'spectrum' | 'reflection' | 'perfect-ring';

export type Phase = 'playing' | 'shop' | 'victory' | 'defeat';

/* ───────────── Omens and Afflictions ───────────── */

export type OmenTier = 'lesser' | 'greater' | 'final';

export type OmenId =
  | 'short-measure'
  | 'missing-points'
  | 'empty-hand'
  | 'severance'
  | 'fading'
  | 'stillness'
  | 'waning'
  | 'pale-stone'
  | 'dimmed-instrument'
  | 'broken-serpent'
  | 'great-silence'
  | 'erasure'
  | 'closed-eye'
  | 'fixed-form'
  | 'false-geometry'
  | 'unison'
  | 'broken-circle'
  | 'division'
  | 'extinguished'
  | 'black-sun'
  | 'afterimage'
  | 'borrowed-shelf'
  | 'unfinished-figure'
  | 'hollow'
  | 'unwritten'
  | 'great-forgetting'
  | 'vanishing'
  | 'ninth-seal'
  | 'unchanging'
  | 'eclipse'
  | 'dissonance'
  | 'alchemists-folly';

/**
 * Auspices: a few quiet points each Measure that favor the practitioner. Each acts once, on the
 * first action that completes a line through it (the Confluence only on two lines at once, the
 * Current only for a stone slid onto it), and then goes quiet for the rest of the Measure.
 */
export type AuspiceKind = 'tide' | 'lamp' | 'purse' | 'seed' | 'current' | 'confluence';

export interface Auspice {
  pos: number;
  kind: AuspiceKind;
  /** It has acted this Measure and is quiet now. */
  spent?: boolean;
  /** The lines that woke it. The Second Sun wakes it once more, for a line not among them. */
  woken?: number[];
  /** The Second Sun has woken it a second time. */
  again?: boolean;
}

/** What one Auspice gave an action. */
export interface AuspiceBoon {
  pos: number;
  kind: AuspiceKind;
  /** The lines through it that the action completed. */
  mills: number[];
  actions: number;
  money: number;
  /** Multiplier on each of those lines; 1 when it multiplies nothing. */
  factor: number;
  /** Permanent base value given to the stone standing on it. */
  growth: number;
  stoneId?: string;
  /** It woke a second time: The Second Sun. */
  again?: boolean;
}

export type AfflictionKind =
  | 'sealed'
  | 'severance'
  | 'dormant'
  | 'binding'
  | 'insulated'
  | 'fracture'
  | 'seal'
  | 'unstable'
  | 'stained'
  | 'locked'
  | 'discord'
  | 'alternating'
  | 'vigil' | 'offering' | 'ash' | 'capstone' | 'undercroft' | 'weir' | 'ratchet' | 'fading';

/** A color mark on one point: Stained Glass's color, or the color a Color Lock admits. */
export interface ColorPoint {
  /** Fading Glass shares all color reads with Stained Glass. */
  fading?: boolean;
  pos: number;
  color: OrdinaryColor;
}

export type SealKind = 'crimson' | 'azure' | 'jade' | 'harmonic' | 'royal' | 'ancient' | 'celestial' | 'resonant' | 'pilgrim' | 'sacrificial';

/** How hard a physical challenge is. `final` is the Final Omen's budget; `endless` grows with the Measure. */
export type Severity = 'minor' | 'moderate' | 'severe' | 'final' | 'endless';

/**
 * What the Omens of a Measure switch off. Every flag suppresses; nothing here is ever deleted from
 * the practitioner's collection, relics, engravings or mastery.
 */
export interface Suppression {
  /** The Black Sun: no innate ability fires. Identity is unchanged. */
  innate: boolean;
  /** The Pale Stone: this one innate type is silent. */
  pale: IntrinsicId | null;
  /** The Unread Marks, The Alchemist's Folly: acquired inscriptions do nothing. Ownership is unchanged. */
  inscriptions: boolean;
  /** The Hollow: every relic is silent. */
  relics: boolean;
  /** The Borrowed Shelf: a relic is silent until it has been returned. */
  lent?: boolean;
  /** The Closed Eye: each relic can answer one triggering action. */
  relicsOnce?: boolean;
  /** The Unwritten: every engraving is silent. */
  engravings: boolean;
  /** The Tarnish and The Dissonance deactivate the device. */
  instrument: 'closed' | null;
  /** The Great Silence, The Dissonance. */
  resonance: boolean;
  /** The Waning Moon: resonance retention is halved after every bonus. */
  waning: boolean;
  /** The Guttering Fire, The Dissonance: no explicit additional stone activation. */
  retriggers: boolean;
  /** The Great Forgetting removes every formation bonus; The False Geometry treats mastery as level 1. */
  formations: 'forgotten' | 'level-one' | null;
  /** The Unison: Spectrum and Reflection are not scoring events. */
  spectrum: boolean;
  /** The Unclosed Ring: a Perfect Ring is not a scoring event. */
  ring: boolean;
  /** The Broken Serpent, The Unchanging: each line scores directly once this Measure. */
  once: boolean;
  /** The Fixed Stars, The Unchanging: no voluntary movement. */
  fixed: boolean;
  /** The Narrow Door: only the best newly completed line of an action scores. */
  division: boolean;
  /** The Long Shadow (Omen id 'eclipse'): individual stone multipliers count as ×1. */
  eclipse: boolean;
  /** The Alchemist's Folly: the base value every stone scores with. Stored values are untouched. */
  base: number | null;
  /** The Thinning Smoke: restored lines score half. */
  fading: boolean;
  /** The Still Air: lines completed by a move score half. */
  stillness: boolean;
  /** The Vanishing: every directly scored line seals a vacant point. */
  vanishing: boolean;
  /** Added to the Measure's starting actions. */
  actions: number;
  /** Added to the hand size. */
  hand: number;
}

/** A Conditional Seal on one point. It opens by itself when its condition is met. */
export interface SealPoint {
  pos: number;
  kind: SealKind;
  open: boolean;
}

/** What the generator measured about a physical configuration. Recorded for testing and the debug panel. */
export interface ChallengeReport {
  /** Points the budget asked for. */
  budget: number;
  /** Points actually affected at the start of the Measure. */
  positions: number;
  connections: number;
  totalMills: number;
  /** Lines whose three points are all open at the start. */
  usableMills: number;
  /** Lines that can be opened by meeting every Seal's condition. */
  reachableMills: number;
  /** Squares whose four sides are usable at the start. */
  rings: number;
  openPositions: number;
  /** The largest group of open points joined by unsevered connections. */
  largestRegion: number;
  /** Affected points that sit on two or more lines. */
  junctions: number;
  /** Lines each color could complete without a wild stone, from the first action. */
  colorMills?: Record<OrdinaryColor, number>;
  /** The least share of open points one color may enter, over the colors and Alternation's phases. */
  opening?: number;
  /** Draws tried before one passed validation. */
  attempts: number;
  /** The budget had to be reduced to find a valid configuration. */
  reduced: boolean;
}

/**
 * The temporary overlay for one Measure. It never changes the board's own geometry, its engravings,
 * or any stored value: position, connection and line ids stay as they are, and the whole overlay is
 * thrown away when the Measure ends.
 */
/** Added after the original overlays. Absent arrays in older saves mean no marks. */
export interface DegreeMarks {
  vigil?: number[];
  offering?: number[];
  ash?: number[];
  capstone?: number[];
  undercroft?: number[];
  /** At a crossing, only the indicated line may receive a pulse across this point. */
  weir?: { pos: number; to: number }[];
  /** Ordered from permitted origin to permitted destination. */
  ratchet?: [number, number][];
}

export interface MeasureChallenge extends DegreeMarks {
  wet?: number[];
  pilgrims?: string[];
  offered?: boolean;
  bargain?: import('./propositions').Term;
  round: number;
  kind: 'clear' | 'affliction' | 'omen';
  tier: OmenTier | null;
  severity: Severity | null;
  omens: OmenId[];
  /** The innate type The Pale Stone silences, when it is active. */
  pale: IntrinsicId | null;
  /** The Affliction kinds present, in the order they were generated. */
  afflictions: AfflictionKind[];
  sealed: number[];
  severed: [number, number][];
  dormant: number[];
  bound: number[];
  insulated: number[];
  fracture: number[];
  seals: SealPoint[];
  unstable: number[];
  /** Stained Glass: a stone standing here takes the glass's color while it stands. */
  stained: ColorPoint[];
  /** Color Lock: only a stone of this color, or a wild one, may enter. */
  locked: ColorPoint[];
  /** Discord: neither end may take a stone of the same ordinary color as the stone at the other end. */
  discord: [number, number][];
  /** Alternation: only a stone of the color the turn asks for, or a wild one, may enter. */
  alternating: number[];
  /** Fracture points a stone has scored on. Each seals once it is vacant. */
  cracked: number[];
  /** Points The Vanishing has sealed, in order. */
  vanished: number[];
  /** The Unfinished Figure's lines, chosen to suit these marks as they were laid. Absent in older saves. */
  figure?: number[];
  /** Completed player actions this Measure. Instability turns on every third. */
  steps: number;
  /** The Measure's own stream for dynamic events. Previews never draw on it. */
  rng: Rng;
  report: ChallengeReport;
}

/** Everything an Attempt knows about its Omens. */
export interface ChallengeState {
  /** Off only for fixtures and the debug panel's plain Attempts. */
  enabled: boolean;
  /** The Lesser, Greater and Final Omens, filled in as they are revealed. */
  schedule: (OmenId | null)[];
  /** Final-tier Omens locked in for their Measures Beyond the Ninth. */
  endlessSchedule?: Partial<Record<number, OmenId[]>>;
  /** The nature named by The Pale Stone. */
  pale: IntrinsicId;
  /** Omen Measures the practitioner has been shown. */
  revealed: number[];
  /** Omen Measures the practitioner has kept. */
  overcome: number[];
  /** Two Omens at once from this Measure onward. Null while the feature is held back. */
  combinedFrom: number | null;
  /** Degree XVIII: the Omen that falls on the Ninth beside the scheduled one. */
  second?: OmenId;
  /** One of the three uncounted Omens, asked to the Ninth when the Attempt began. */
  invited?: SecretOmen;
  /** The Measure in play, or the one just kept while the Workshop is open. */
  measure: MeasureChallenge;
  /** The original challenge for restarting the current Measure, before any marks have changed. */
  opening?: MeasureChallenge;
  /** The next Measure, prepared when the Workshop opens so it can be inspected. */
  upcoming: MeasureChallenge | null;
  /** The Omen reward paid when the last Measure was kept. */
  lastReward: number;
  /** Extra relic offers in the Workshop now open. */
  extraRelics: number;
}

/**
 * Facts remembered across actions. Scoring reads this snapshot and returns the next one.
 * Counters describe completed actions, so the action being resolved is not included yet.
 */
export interface LedgerEntry {
  stoneId: string;
  exact: string;
  color: Color;
}

/** Direct mills of three plain Stones. Replays never advance these counts. */
export interface PlainWork {
  mills: number;
  bareSimple: number;
  journey: number;
}

export interface VirtueRecord {
  junctions?: number;
  network?: boolean;
  /** First two distinct Measures with a paid investment, keyed by stone. */
  investments?: Record<string, number[]>;
  malachiteBase?: number;
  ghostMills?: number;
  richGold?: boolean;
  largeEternal?: boolean;
  corner?: boolean;
  seven?: boolean;
  exchanges?: number;
  crowns?: number;
  tides?: number;
  geodes?: number;
  faces?: Record<string, IntrinsicId[]>;
}

export interface RoundMemory {
  junctions?: number[];
  axle?: { pos: number; id: string; reflects?: string };
  squareRings?: number[];
  squareFree?: number[];
  picoUsed?: string[];
  lastExchange?: boolean;
  workAtStart?: PlainWork;
  riverbed?: string[];
  minuteUsed?: boolean;
  emberReady?: boolean;
  silverMoves?: Record<string, number>;
  sumGains?: Record<number, number>;
  wakeUses?: number;
  /** Smaller endpoint of each Wormhole whose free slide has been used. */
  usedWormholes?: number[];
  ledgerAtStart?: LedgerEntry[];
  notched?: string[];
  resonantLines?: number[];
  polymath?: string[];
  orchardPaid?: number[];
  firstFigure?: FormationId;
  quietActions?: number;
  /** The Running Mill: actions in a row that broke one mill and formed another. */
  running?: number;
  /** The Shopkeeper’s Lamp: mills it has counted this Measure, given back if the Measure begins again. */
  lampMills?: number;
  /** Investments belong to stone identities, including a Mirror borrowing Malachite. */
  invested?: string[];
  /** First scoring is spent even when the return is declined. Offers follow identities. */
  chalcedonySeen?: string[];
  chalcedony?: string[];
  penumbraUsed?: boolean;
  /** Absent before the first loss, positive while banked, zero once paid. */
  funeralUrn?: number;
  spring?: number[];
  springUsed?: boolean;
  springBlocks?: { id: string; pos: number }[];
  reversed?: boolean;
  reversalUses?: number;
  copyFrom?: number;
  /** Relics returned under The Borrowed Shelf, in the order chosen. */
  returned?: RelicId[];
  /** The same for the relics of the Deeper Measures. */
  returnedTreasures?: import('./depths').DepthId[];
  /** Points The Afterimage has written on a line and not yet paid, in full. */
  afterimage?: Record<number, string>;
  /** Relics that have already answered an action under The Closed Eye. */
  relicsSpent?: RelicId[];
  treasuresSpent?: import('./depths').DepthId[];
  rotated?: boolean;
  backstage?: boolean;
  /** Exact first mill and the action count when it scored. */
  sundial?: { exact: string; start: number };
  wildColor?: OrdinaryColor;
  actionNumber?: number;
  carry?: number;
  /** Stones set aside in the Workshop, and by Anchors, for the opening hand. Kept for a Measure restart. */
  reserved?: string[];
  anchored?: string[];

  crossingSpent?: boolean;
  crossingSpentUses?: number;
  /** Stones taught to swap by The Understudy. */
  understudies?: string[];
  shattered?: boolean;
  purchased?: boolean;
  colorsScored?: Partial<Record<OrdinaryColor, number>>;
  /** Purchases in the preceding Workshop, excluding restocks. */
  lastSpent?: number;
  /** Lines which granted a free slide this Measure, and the slides still available. */
  undertow?: number[];
  freeSlides?: number;
  /** Only the next placement of this stone is free, even when its hand slot changes. */
  compassStone?: string;

  /** Completed actions the current occupant has already spent on this point. */
  tenure: number[];
  /** Direct mill activations already resolved at this point during the round. */
  reservoir: number[];
  /** Previous ordinary mill color scored through this point. */
  seal: (OrdinaryColor | null)[];
  /** Stone ids, sorted, from the previous time each line scored. */
  cast: string[];
  /** Formation types scored by earlier actions this round. */
  seen: FormationId[];
  secondLife: number;
  /** The Ninth Bell has rung this Measure. */
  bell: boolean;
  sanctuary: boolean[];
  echo: boolean[];
  /** `${stoneId}:${formation}` keys already paid this round. */
  jasper: string[];
  topaz: string[];
  mint: OrdinaryColor[];
  lastAction: 'place' | 'move' | null;
  accompanist: boolean;
  /** Perfect Rings completed this round, in completion order. */
  rings: number[];
  /** Actions earned in the preceding Workshop, retained on a Measure restart. */
  dividend: number;
  /** Money actually paid during the current shop visit. */
  spent: number;
  bargain: boolean;
  bargainUses?: number;
  /**
   * This Measure's discards, in order: the stone and its own color when it was discarded. A history,
   * not the pile: nothing removes an entry, so stones the Phoenix returned are still remembered.
   * Missing on older states: none yet.
   */
  discards?: DiscardRecord[];
  /** The Reed Basket's free discard is spent this Measure. */
  wastebasket?: boolean;
  wastebasketUses?: number;
  /** Dollars The Pawnbroker has paid this Measure. */
  pawned?: number;
  /** The Kaleidoscope has paid this Measure. */
  kaleidoscope?: boolean;
  /** The Phoenix has risen this Measure. */
  phoenix?: boolean;
  phoenixUses?: number;
  /**
   * Stones The Limner's Brush made wild, until each is played, discarded or the Measure ends. Kept
   * apart from the Prism's wilds, so each Omen silences only its own source. Never copied onto a stone.
   */
  brushed?: string[];

  /**
   * Relics whose once-a-Measure rule has been used this Measure: The Tallow Candle, The Ashen Coin,
   * The Letter Opener, The Unfinished Work, The Cipher Manuscript, The Retort, The Black Key, The Lodestone,
   * The Procession, The Sacrificial Altar, The Smaragdine Tablet and The Self-Cutting Burin.
   */
  used?: RelicId[];
  /** The Copper Nail: the lines each stone has scored in directly this Measure. */
  nail?: Record<string, number[]>;
  /** Stones The Copper Nail has already grown this Measure. */
  nailed?: string[];
  /** The Worn Sandal: points each stone carries toward its next direct mill. */
  sandal?: Record<string, number>;
  /** The Unfinished Work: lines the last action broke without scoring. */
  unfinished?: number[];
  /** Actions The Cartographer has given this Measure. */
  charted?: number;
  /** Actions bought with The Silver Purse this Measure. */
  bought?: number;
  /** Each line's last direct score this Measure, exact: The Broken Circle and The Living Board read it. */
  lastDirect?: string[];
  /** The Philosopher's Stone compares consecutive direct scores within this Measure. */
  lastLineColor?: Partial<Record<number, MillColor>>;
  /** Lines The Broken Circle has already paid for this Measure. */
  dismantled?: number[];
  /** The Three Accounts: the colors of the current run of scoring actions. */
  testament?: OrdinaryColor[];
  /** Lines already rewarded for a red direct mill this Measure. */
  harvested?: number[];
  /** Points banked by The Censer since its last payout. */
  censer?: number | string;
  /** Lines scored by a whole-mill replay this Measure, for inscriptions and Discovery. */
  replayedLines?: number[];
  /** Equilibrium has been reached. Later scores are tripled until the Measure ends. */
  equilibriumActive?: boolean;
  /** The Self-Cutting Burin's offer, open until the next action. */
  burin?: BurinOffer | null;
  /** The Great Work's offers, open until the next action. */
  transmute?: TransmuteOffer[];
  /**
   * Stones The Great Work changed this Measure, with the color each returns to. A stone given a new
   * color for good since (turned prismatic, or dyed by The Painter) is dropped, and keeps that color.
   */
  transmuted?: { id: string; color: Color }[];
  /** Moonstone: the charges each Moonstone has gathered this Measure, by stone id. At most 2 each. */
  moon?: Record<string, number>;
  /** Magnetic: the pull a Magnetic stone's slide offers, open until the next action. */
  magnet?: MagnetOffer | null;
}

/** The point vacated by a slide can receive one free pull. */
export interface MagnetOffer {
  wake?: boolean;
  whirlpool?: boolean;
  /** The stone that slid cannot pull itself back. */
  stoneId: string;
  /** The point it left, which the pulled stone enters. */
  to: number;
  /** Points holding a stone that may be pulled into it. */
  from: number[];
}

/** The Self-Cutting Burin: a mill just completed, its engravings and the points that could take one. */
export interface BurinLine {
  millId: number;
  /** Engraved points of the mill. */
  from: number[];
  /** Unengraved points of the mill. */
  to: number[];
}

// Keep the first line at the top level so existing saved offers remain usable.
export interface BurinOffer extends BurinLine {
  additional?: BurinLine[];
}

/** The Great Work: one completed mill's color and the stones beside it that may take it. */
export interface TransmuteOffer {
  millId: number;
  color: OrdinaryColor;
  /** Points holding an ordinary stone beside the mill and outside it. */
  targets: number[];
}

/** The Living Board: the standing mills a kept Measure left, and the one chosen to stay. */
export interface LivingBoard {
  /** The Measure that left them. */
  round: number;
  /** Each mill that may be kept. `color` is the color it stood in, as the scorer read it. */
  options: { millId: number; positions: number[]; stoneIds: string[]; last: string; color?: MillColor }[];
  /** Index into options, or null to keep none. */
  chosen: number | null;
}

/** One discard, as the Measure remembers it. */
export interface DiscardRecord {
  /** The Pelican returned this discard directly to the hand. */
  returnedToHand?: boolean;
  dye?: { from: OrdinaryColor; to: OrdinaryColor };
  id: string;
  /** The stone's own color when it was discarded. */
  color: Color;
}

export interface Stone {
  /** A Doppelgänger keeps its own identity under the borrowed face. */
  borrowed?: { original: Stone; base: number; mask?: boolean };
  /** Temporary board occupant left by a Phantom, or shown in a Looking Glass. */
  spectral?: boolean;
  chalk?: boolean;
  /**
   * A Looking Glass's reflection: the point opposite it, shown here in its color and base value. It is
   * never stored on the board; the scorer and the table read it from the stone it reflects.
   */
  reflection?: boolean;
  /** The stone a reflection shows. Its own id belongs to the point, whichever stone that is. */
  reflects?: string;
  /** Drawn by The Scribe for one action. Scored as a reflection is, and never stored on the board. */
  ink?: boolean;
  ghostActions?: number;
  id: string;
  color: Color;
  /** Innate type. Stones from older fixtures omit it and are ordinary Stones. */
  intrinsic?: IntrinsicId;
  /** A Geode still sealed: the actions in which it has scored in a direct mill. */
  cracks?: number;
  /** A Chimera wearing another nature until the Measure ends. `intrinsic` is the nature it wears. */
  chimera?: boolean;
  /** Omitted fixtures are common. Only a nature given to the stone, or an opened Geode, changes it. */
  rarity?: Rarity;
  /** Primary inscription. Ordinary, or the first enhancement cut into the stone. */
  type: StoneType;
  /** Further enhancements stacked on a stone that is already inscribed. */
  enhancements?: StoneType[];
  /** Current base value. Growth, the Pearl, the Eclipse and Infusion raise this for the rest of the run. */
  baseValue: number;
}

export interface Rng {
  state: number;
}

export interface ShopStoneOffer {
  type: StoneType;
  sold: boolean;
  /** Set apart for the next Workshop: off this stand, though nobody bought it. */
  reserved?: true;
}

export interface ShopRelicOffer {
  id: RelicId;
  sold: boolean;
  /** Set apart for the next Workshop: off this stand, though nobody bought it. */
  reserved?: true;
  /** An extra relic set apart for The Appraiser, not earned by an Omen. */
  appraiser?: true;
  /** One of the Shopkeeper's own relics, found by Lamplight. */
  lamplit?: true;
}

export interface ShopEngravingOffer {
  id: EngravingId;
  sold: boolean;
  /** Set apart for the next Workshop: off this stand, though nobody bought it. */
  reserved?: true;
}

/**
 * What a study-bay offer teaches: one level (a Standard Study), three levels (an Advanced Study), or the
 * formation's next breakthrough. Offers from before the kinds existed omit it: a Standard Study.
 */
export type StudyKind = 'study' | 'advanced' | 'breakthrough';

export interface ShopMasteryOffer {
  id: FormationId;
  sold: boolean;
  /** Set apart for the next Workshop: off this stand, though nobody bought it. */
  reserved?: true;
  type?: StudyKind;
  /**
   * Once sold, the formation's mastery and breakthroughs as they stood when it was bought, so the card
   * left on the stand still shows what was bought rather than the level the purchase raised it to.
   */
  at?: { level: number; tier: number };
}

export interface ShopServiceOffer {
  /** Base gains at the time of the cull, before Event Horizon or later purchases. */
  butcher?: { stoneId: string; amount: number }[];
  id: ServiceId;
  sold: boolean;
  /** Set apart for the next Workshop: off this stand, though nobody bought it. */
  reserved?: true;
}

export interface ShopStockOffer {
  stone: Stone;
  price: number;
  sold: boolean;
  /** Set apart for the next Workshop: off this stand, though nobody bought it. */
  reserved?: true;
}

/** The lists a ware can stand in. The case shows them together; they stay apart for buying and rules. */
export type ShopWareKind = 'stock' | 'relic' | 'stone' | 'service' | 'engraving' | 'mastery';

/** Reservation, once the Shopkeeper offers it: one unsold ware an Attempt, set apart for the next Workshop. */
export interface Reservation {
  used: boolean;
  /** The ware set apart this visit, waiting for the next. */
  held?: ReservedWare;
}

export interface ReservedWare {
  kind: ShopWareKind;
  offer: ShopStockOffer | ShopRelicOffer | ShopStoneOffer | ShopServiceOffer | ShopEngravingOffer | ShopMasteryOffer;
}

/** One of the case's ordinary bays: the list its ware stands in, and where in that list. */
export interface ShopBay {
  kind: ShopWareKind;
  offer: number;
  /** Older saved displays may carry the former adaptive draw label. */
  how: 'ordinary' | 'adaptive';
  standIn?: boolean;
}

/** What a Workshop visit has already allowed. A restock replaces wares, never these. */
export interface ShopVisit {
  soldRestock?: boolean;
  /** All restocks this visit, including the free ones. */
  restocks: number;
  /** The extra free restock can be earned partway through a visit. */
  favorUsed?: boolean;
  favorUses?: number;
  /** A study was bought this visit. One study a visit, whatever the case holds after a restock. */
  studied: boolean;
  /** Services done this visit, the cull included. Each service is done once a visit. */
  served: ServiceId[];
  /** The Wandering Sigil has moved an engraving this visit. */
  sigil?: boolean;
  sigilUses?: number;
}

export interface Shop {
  /** Inscriptions in the case. */
  stones: ShopStoneOffer[];
  /** Stones for sale. They are not inscriptions. */
  stock: ShopStockOffer[];
  /** The case's ordinary relic. Relics an Omen earned are kept apart, in `bonus`. */
  relics: ShopRelicOffer[];
  engravings: ShopEngravingOffer[];
  mastery: ShopMasteryOffer[];
  /**
   * The cull is always first and is kept apart from the case, so a stone can be removed on any
   * visit; after it comes the case's service, when one of its bays holds a service.
   */
  services: ShopServiceOffer[];
  /**
   * The case's ordinary bays, in order, each pointing into one of the lists above. A restock draws
   * them all again. Shops built before bays existed have none and show every list instead.
   */
  bays?: ShopBay[];
  /**
   * Relics earned by an Omen overcome, then The Appraiser's (marked `appraiser`). They stay through every
   * restock until bought or the visit ends.
   */
  bonus?: ShopRelicOffer[];
  /** The ware reserved at the last Workshop, by its list and its place there. It stays through every restock. */
  laid?: { kind: ShopWareKind; offer: number };
  /** Missing on shops built before visits were tracked: nothing has been allowed yet. */
  visit?: ShopVisit;
}

/**
 * Words for what a ware works with, shared by the practitioner's record, the build in hand and every
 * ware the Workshop can offer. `src/game/tags.ts` documents each one and gives every ware its tags.
 */
export type SynergyTag =
  | FormationId
  | 'move'
  | 'place'
  | 'isolated'
  | 'shared'
  | 'sparse'
  | 'crowded'
  | 'tenure'
  | 'fresh-line'
  | 'repeat-line'
  | 'resonance'
  | 'high-value'
  | 'growth'
  | 'inscribed'
  | 'uninscribed'
  | 'retrigger'
  | 'engraved'
  | 'mastery'
  | 'bag-small'
  | 'bag-large'
  | 'variety'
  | OrdinaryColor
  | 'mono'
  | 'polychrome'
  | 'wild'
  | 'economy'
  | 'actions'
  | 'instrument'
  | 'discard'
  | `innate:${IntrinsicId}`;

export type TagWeights = Partial<Record<SynergyTag, number>>;

/**
 * What the practitioner has been doing successfully this Attempt, as evidence per tag. It is never
 * shown. Evidence from the Measure in play waits in `pending`: it is banked when the Measure is kept
 * and dropped if the Measure is begun again. Banked evidence fades as Measures pass.
 */
export interface Affinity {
  banked: TagWeights;
  pending: TagWeights;
}

export type FormationLevels = Record<FormationId, number>;

/**
 * How each formation's mastery was come by this Attempt, beside the level itself (`GameState.mastery`,
 * which is always the sum: 1 + practised + studied + granted). Completions are counted apart, in
 * `formationCounts`: a study never adds to them.
 */
export interface FormationProgress {
  /** Completions toward the next level. Always below the formation's own threshold. */
  practice: FormationLevels;
  /** Levels reached by practice: completing the formation. */
  practised: FormationLevels;
  /** Levels bought in the Workshop, Standard and Advanced Studies alike. */
  studied: FormationLevels;
  /** Levels a relic granted: Threefold Pact, The Keystone. */
  granted: FormationLevels;
  /** Breakthroughs bought, 0 to 3. Each replaces the last: the third scores ×4, not ×24. */
  breakthroughs: FormationLevels;
}

/** One formation's progress from one action: practice earned, and any level it reached. */
export interface PracticeGain {
  id: FormationId;
  /** Practice earned for this formation on the action, including simultaneous board awards. */
  earned: number;
  /** Practice toward the next level afterwards, and the completions each level asks. */
  practice: number;
  need: number;
  /** The level before and after. Equal when no level was reached. */
  from: number;
  to: number;
}

/** Levels a relic granted after an action. Practice already earned is kept. */
export interface MasteryGrant {
  id: FormationId;
  from: number;
  to: number;
  relic: RelicId;
}

export interface NatureGift {
  relic: RelicId;
  nature: Exclude<IntrinsicId, 'stone'>;
  count: number;
}

/** The wares an Attempt can be dealt (src/game/unlocks.ts). */
export interface Pool {
  relics: readonly RelicId[];
  inscriptions: readonly StoneType[];
  engravings: readonly EngravingId[];
  /** Absent in an Attempt saved before natures were on the ladder: it is dealt them all. */
  natures?: readonly IntrinsicId[];
}

/** The first Double Mill's actual gains, kept until the player reads them. */
export interface LessonEffects {
  growth?: { point: number; before: number; after: number; amount: number; other: { label: string; amount: number }[] };
  coffer?: { point: number; amount: number };
  gilded?: { point: number; amount: number };
  infusion?: { point: number; amount: number };
  relic?:
    | { id: 'twin-crown' | 'opening-move'; lines: { millId: number; before: number; factor: number; after: number }[] }
    | { id: 'master-mason'; stones: { point: number; amount: number; after: number }[] }
    | { id: 'ancient-foundation' | 'mortar' | 'the-unremarkable'; amount: number };
}

export interface GameState {
  /** Restoration bonuses carried between Measures on this board. */
  lineSums?: Record<number, number>;
  proposition?: import('./propositions').Proposition;
  longLoan?: boolean;
  due?: { round: number; kind: import('./propositions').Term };
  treasures?: import('./depths').DepthId[];
  descent?: GameState;
  depths?: import('./depths').DepthState;
  wager?: {
    round: number;
    id: import('./depths').DepthId;
    outcome?: 'won' | 'lost' | 'passed';
    loss?: { reason: 'conceded' | 'actions' | 'stuck'; score: string; target: string; missing?: string };
  };
  power?: { first?: Record<number,string>; placed?: boolean; turn?: boolean; fire?: boolean; echo?: boolean; gold?: boolean };
  /** What was open when the Attempt began. Absent when everything is. */
  pool?: Pool;
  ledger?: LedgerEntry[];
  lesson?: {
    gift?: RelicId;
    studied?: 'simple' | 'double';
    workshop?: {
      stone: string;
      point?: number;
      // Older lessons always used Growth and Coffer.
      inscription?: 'ruby' | 'golden';
      engraving?: 'gilded' | 'infusion';
    };
    workshopSeen?: boolean;
    effects?: LessonEffects;
  };
  degree?: number;
  /** Missing until the Shopkeeper offers the service. */
  reservation?: Reservation;
  /** Lamplight: missing until he has given up his lamp. */
  lamplight?: { used: boolean };
  plainWork?: PlainWork;
  virtues?: VirtueRecord;
  /** The Shopkeeper’s Lamp: direct mills formed since it was gained. */
  lampMills?: number;
  /** Outstanding Returned Tithe refunds, keyed by the purchased stone's identity. */
  tithes?: Record<string, number>;
  /** Every line that has scored this Attempt, whatever relics were owned: The Pilgrim reads it. */
  pilgrimLines?: number[];
  /** Permanent direct mill bonuses and the unconverted balance of The Patient Purse. */
  relicGrowth?: Partial<Record<RelicId, number>>;
  interestRemainder?: number;
  ritesSpent?: boolean;
  ritesSpentUses?: number;

  seed: number;
  rng: Rng;
  round: number;
  endless: boolean;
  /** Score for the current round. Kept on the shop screen as the round's result. */
  score: number;
  /** Exact round score, including totals past the safe integer range. */
  scoreExact: string;
  /** Sum of every point scored this run. */
  runScore: number;
  runExact: string;
  target: number;
  targetExact: string;
  openingActions: number;
  actions: number;
  money: number;
  /** Flat points added to every mill. Kept for a run that already bought the old mill cut. */
  millUpgrade: number;
  /** Engravings installed on each of the 24 positions. They belong to the board, not the stone. */
  engravings: EngravingId[][];
  /**
   * Wormholes: pairs of points joined for movement, whatever lies between them. Each point of a pair
   * carries the Wormhole engraving. Missing on older states: none.
   */
  wormholes?: [number, number][];
  /** Each pair connects mills for resonance only. */
  aqueducts?: [number, number][];
  /**
   * Mastery level of each formation as owned: every formation starts at 1, and rises by practice,
   * studies and relics. An Omen may score with less (the effective level), never change this.
   */
  mastery: FormationLevels;
  /** Practice, and where each level came from, and breakthroughs. Missing on older states: none yet. */
  progress?: FormationProgress;
  /**
   * Progress as the Measure in play began, so a Measure begun again (Last Rites) gives back what it
   * taught. Missing on older states: nothing to give back.
   */
  measureStart?: { progress: FormationProgress };
  /** Times each formation has been completed this run. */
  formationCounts: FormationLevels;
  /** Completions during the current round, so a restarted round can give them back. */
  roundFormationCounts: FormationLevels;
  /** The first Spectrum triggers Rainbow, even when more sets follow. */
  spectrumAwarded: boolean;
  /** Lines already used in a Spectrum this Measure, in groups of red, blue and green. */
  spectrumMills?: number[];
  /** Older saves only recorded whether any Reflection had paid. */
  reflectionAwarded?: boolean;
  /** The lower line id of each opposite pair paid this Measure. */
  reflectionPairs?: number[];
  /** Which board this run is played on. */
  boardId: BoardId;
  /** The instrument carried for the whole run. It is not a relic. */
  instrumentId: InstrumentId;
  instrument: InstrumentState;
  /** Perfect Ring has already paid for each of this board's squares, outside in. */
  ringsAwarded: boolean[];
  /** Developer option. A reached target waits for the player to end the round. */
  holdRound: boolean;
  relics: RelicId[];
  startingRelic?: RelicId;
  /** Interactive Attempts queue nature choices here. Headless play uses the deterministic defaults. */
  pendingNatures?: NatureGift[];
  relicsAcquired: RelicId[];
  /** Next persistent id number. Starting stones use s01 through s15. */
  nextStoneId: number;
  bag: Stone[];
  hand: Stone[];
  discard: Stone[];
  /**
   * Stones out of play for the rest of this round: burnt-out Embers and stones an Eclipse absorbed.
   * Shattered stones never join this pile.
   */
  ashes: Stone[];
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
  highestExact: string;
  bestAtRoundStart: number;
  bestExactAtRoundStart: string;
  lastReward: number;
  phase: Phase;
  shop: Shop | null;
  /** Round counters. Reset when a round begins, except shop spending which is settled then. */
  memory: RoundMemory;
  /** Omens, Afflictions and the schedule that places them. */
  challenge: ChallengeState;
  /** The practitioner's leanings this Attempt, read by the Omen draw. Missing on older states: none yet. */
  affinity?: Affinity;
  /** The largest single action of the Measure being played. Missing on older states: none yet. */
  roundBestExact?: string;
  /** The last Measure kept, as it closed: shown over the table, and again from the Workshop. */
  lastMeasure?: MeasureRecord | null;
  /** This Measure's Auspices, drawn from the seed when it begins. */
  auspices?: Auspice[];
  /**
   * Stones set aside in the Workshop to open the next Measure in hand: the newest stone bought,
   * inscribed or polished there. Cleared when the Measure begins.
   */
  reserved?: string[];
  anchored?: string[];
  /** The Scraped Leaf: the ordinary colors each line has scored with since it was gained, by line id. */
  lineColors?: OrdinaryColor[][];
  /** The Living Board's choice, made when a Measure is kept and read when the next begins. */
  living?: LivingBoard | null;
  /** How far each ring of The Firmament has turned clockwise this Measure, in eighths. */
  turns?: readonly number[];
  /** The ring a wild stone will turn on The Firmament. Unset, it turns the ring it is set on. */
  turnRing?: number;
  /** The Scribe's last strip, circled in the Workshop and redrawn in the next Measure. */
  strip?: ScribeStrip;
}

/**
 * A kept Measure as it stood when it closed: the board and hand before the stones went back to the bag,
 * and the figures that kept it. It is a record only; nothing reads it to play.
 */
export interface MeasureRecord {
  round: number;
  endless: boolean;
  board: (Stone | null)[];
  /** How The Firmament's rings stood. */
  turns?: readonly number[];
  hand: Stone[];
  /** The Measure's score and target, exact. */
  score: string;
  target: string;
  actionsLeft: number;
  mills: number;
  doubles: number;
  /** Formations completed in this Measure. */
  formations: FormationLevels;
  /** The largest single action of the Measure, exact. */
  best: string;
  /** Paid for keeping the Measure, including `spare`, the part paid for actions left. */
  reward: number;
  spare: number;
  /** Paid by an Omen overcome, and the relic offers it added to the case. */
  omenMoney: number;
  omenRelics: number;
  /** The Faithful Obol's interest, paid with the reward. */
  interest?: number;
  /** The Brimming Cup's dollars, paid with the reward. */
  chalice?: number;
  /** The Measure's challenge as it ended: its Omens, Afflictions and opened Seals. */
  measure: MeasureChallenge | null;
}

export interface StonePart {
  /** Additive relic contributions inside this stone, before its own multipliers. */
  relicAdds?: { relic: RelicId; amount: number }[];
  /** Applied after additions, in scoring order. Decimal strings preserve repeated cuts. */
  scales?: { label: string; factor: string }[];
  /** This stone actually scored with the Malachite ability. */
  malachite?: boolean;
  gold?: boolean;
  chalcedony?: boolean;
  stoneId: string;
  position: number;
  type: StoneType;
  color: Color;
  amount: number;
  /** Exact contribution when amount is capped at the safe integer edge. */
  exact?: string;
  notes: string[];
}

export interface FlatBonus {
  label: string;
  amount: number;
  /** The amount in full, for totals past the safe integer edge. */
  exact?: string;
  relic?: RelicId;
}

export interface Multiplier {
  label: string;
  factor: number;
  /** A formation's breakthrough: the whole line scored again for the formation's own secret. */
  breakthrough?: FormationId;
  /** The relic behind it. Omitted for an Auspice's multiplier. */
  relic?: RelicId;
  /** The Auspice behind it, when a point on the board gave it. */
  auspice?: AuspiceKind;
}

export interface EngravingHit {
  position: number;
  id: EngravingId;
}

export interface MillBreakdown {
  millId: number;
  color: MillColor;
  parts: StonePart[];
  flats: FlatBonus[];
  multipliers: Multiplier[];
  /** Engravings on the scoring stones that changed this mill. */
  hits: EngravingHit[];
  factor: number;
  factorExact?: string;
  raw: number;
  total: number;
  exact?: string;
  /** Whether this line scored earlier this Measure, regardless of its current formation. */
  reformed: boolean;
  /** A board formation names every line its action closed. Its bonus and practice live on the award. */
  formation: FormationId;
  /**
   * The line's shape, whatever its formation: it shares a stone with a mill that stood before the
   * action and still stands. Every Linked Mill and Bridge is linked; an Exchange may be. Omitted on
   * breakdowns built before it was recorded.
   */
  linked?: boolean;
  /** Supporting lines scored with this mill, including those of a board formation. */
  joins?: number[];
  /** An Exchange: the standing mills the moved stone left, broken by the move. */
  leaves?: number[];
  /** A crooked line: The Crooked Rule. */
  crooked?: boolean;
  /** The empty point between its two stones: The Empty Seat. */
  seat?: number;
  /** Three innate types wed their inscriptions: The Chymical Wedding. */
  married?: boolean;
  /** Omen penalties applied after every mill multiplier, such as The Thinning Smoke's half. */
  penalties?: string[];
  /**
   * A percentage added after every whole-mill multiplier and before Omen penalties, rounded down:
   * The Chromatic Funeral. `total = floor(raw × factor × (100 + percent) / 100)`.
   */
  boost?: MillBoost;
}

export interface MillBoost {
  label: string;
  percent: number;
  relic: RelicId;
}

export interface LineHighlight {
  /** Receives a pulse without contributing stones to the formation. */
  resonanceOnly?: boolean;
  millId: number;
  color: MillColor;
}

export interface BoardAchievement {
  id: BoardAchievementId;
  ring?: number;
  /** The two opposite lines of a Reflection or the red, blue and green lines of a Spectrum. */
  mills?: number[];
  /** This specific pair needed The Dichroscope. */
  mixed?: boolean;
  /** The award in full, after any breakthrough. */
  points: number;
  exact?: string;
  baseExact?: string;
  /** The formation's breakthrough multiplier on this award, when it has one: `points = base × breakthrough`. */
  breakthrough?: number;
  /** The award before its breakthrough. Present with `breakthrough`. */
  base?: number;
}

export interface ResonanceAward {
  bell?: boolean;
  millId: number;
  sourceId: number;
  distance: number;
  points: number;
  /** Mill ids from the source to this recipient. */
  path: number[];
  /** The last hop crossed The Invisible Thread, between mills that share no stone. */
  thread?: boolean;
  aqueduct?: boolean;
  /** The recipient is a crooked or empty-seat mill, which scores half: the award is halved. */
  half?: 'the-crooked-rule' | 'the-empty-seat';
  /** Retention used on the last hop, in percentage points. */
  retention: number;
  position: number;
  conductor: boolean;
  seal: boolean;
  /** Amethyst on the junction stone added retention. */
  amethyst: boolean;
  /** The Long Road's extra points. They do not propagate or feed Mesmer's Harmonica. */
  road: number;
  roadExact?: string;
  color: MillColor;
  exact?: string;
}

/** State changes a scoring action asks the round to remember. Applied after the snapshot. */
export interface ScoreAftermath {
  crowns?: number;
  tides?: number;
  restoredCharges?: Record<string, number>;
  plainMills?: number;
  bareSimple?: number;
  riverbed?: string[];
  /** A newly completed mill stands in a separate group from another mill. */
  separateMills?: boolean;
  echo: number[];
  crucible: RubyGain[];
  amber: RubyGain[];
  jasper: RubyGain[];
  topaz: string[];
  mint: OrdinaryColor[];
  pact: DirectFormation | null;
  rings: number[];
  seen: FormationId[];
  cast: string[];
  scoringAction: 'place' | 'move' | null;
  reservoir: number[];
  seal: (OrdinaryColor | null)[];
  sanctuary: boolean[];
  secondLife: number;
  bell: boolean;
  /** Round-memory changes for relics and engravings. Omitted fields leave memory as it was. */
  nail?: Record<string, number[]>;
  nailed?: string[];
  sandal?: Record<string, number>;
  ashen?: boolean;
  testament?: OrdinaryColor[];
  /** Lines already rewarded for a red direct mill this Measure. */
  harvested?: number[];
  /** What The Afterimage has written once this action is done. */
  afterimage?: Record<number, string>;
  lastDirect?: string[];
  /** The Philosopher's Stone compares consecutive direct scores within this Measure. */
  lastLineColor?: Partial<Record<number, MillColor>>;
  /** Equilibrium has been reached. Later scores are tripled until the Measure ends. */
  equilibriumActive?: boolean;
  undertow?: number[];
  dismantled?: number[];
  /** The Scraped Leaf's record after this action, for the whole Attempt. */
  lineColors?: OrdinaryColor[][];
  /** Moonstones whose charges this action used up. */
  moonSpent?: string[];
}

export interface MoneyGain {
  source: string;
  amount: number;
  relic?: RelicId;
  stoneId?: string;
  position?: number;
}

export interface RubyGain {
  stoneId: string;
  amount: number;
  /** Shown over the stone. Omitted growth is the acquired inscription. */
  label?: string;
  /** Round-memory key, used by Jasper. */
  key?: string;
}

/** Full scoring result for one action. Empty mills mean the action scored nothing. */
export interface ActionScore {
  junctions?: number[];
  connectedFour?: boolean;
  largeEternal?: boolean;
  spoolSize?: number;
  spool?: MillBreakdown[];
  farewell?: MillBreakdown[];
  ledger?: { page: LedgerEntry[]; closed: LedgerEntry[][] };
  notched?: string[];
  resonantLines?: number[];
  polymath?: string[];
  orchardPaid?: number[];
  firstFigure?: { id: FormationId; extra: number };
  forge?: { stoneId: string; position: number; amount: number }[];
  mills: MillBreakdown[];
  /** The Altar presents a single replay as its receipt. No direct mill was completed. */
  altarReplay?: boolean;
  /** The three replays after Spectrum. They do not form new lines or earn practice. */
  principles?: MillBreakdown[];
  /** The Opposition replays the standing mill across the board, without completing it again. */
  opposition?: MillBreakdown[];
  /** The Silver Diptych replays the older mill of the awarded Reflection. */
  diptych?: MillBreakdown[];
  firstStone?: MillBreakdown[];
  shuttle?: MillBreakdown[];
  points: number;
  money: MoneyGain[];
  rubyGains: RubyGain[];
  infusionGains: RubyGain[];
  orchardGains?: RubyGain[];
  relics: RelicId[];
  double: boolean;
  achievements: BoardAchievement[];
  resonance: ResonanceAward[];
  /** Extra copy of the farthest recipient's resonance, from Mesmer's Harmonica. */
  aftershock: number;
  /** Mesmer's Harmonica in full when it is more than zero, for totals past the safe integer edge. */
  aftershockExact?: string;
  /** Instrument contribution that is not folded into a mill total. */
  instrument: InstrumentPulse;
  /** Stones that actually leave the board: Embers that burned out (`burnt`), and stones absorbed or shattered. */
  removed: string[];
  /** Destruction prevented by Sanctuary. The stone stays, and The Rekindling is not spent. */
  spared: string[];
  /** Intrinsic Embers The Rekindling returned to the hand or the top of the bag. */
  returned: string[];
  /** Points outside direct mill totals: Ninth Bell, Returning Note, and The Long Road. */
  bonuses: FlatBonus[];
  /** The Returning Note's single extra stone activation. It is not part of a mill total. */
  returning: StonePart | null;
  /** Exact action total. `points` is this value, or the safe-integer edge when it does not fit. */
  exact: string;
  aftermath: ScoreAftermath;
  /** Lines to light in a preview, including a Spectrum, Reflection or Perfect Ring that this action completes. */
  highlight: LineHighlight[];
  /** Lines this action completed that an Omen kept from scoring. They still stand on the board. */
  suppressed: number[];
  /** Auspices this action woke, in board order. Each is spent once the action resolves. */
  boons: AuspiceBoon[];
  /** The Three Accounts completed its run with this action: its direct mills scored triple. */
  testament?: boolean;
  /** Crooked lines completed beside the one The Crooked Rule let score. They stand without scoring. */
  held?: number[];
  /** Stones an Eclipse absorbed, among those leaving the board (`removed`, `spared`, `returned`). */
  absorbed?: string[];
  /** Newly banked by The Funeral Urn, for a later scoring action. */
  urnBanked?: number;
  /** Stones shattered by Unstable after this action, each listed once. */
  shattered?: string[];
  /** Unstable ghosts vanish without counting as lost collection stones. */
  fadedGhosts?: string[];
  /** Embers, and Mirrors that copied Ember, that burned out and left the board (among `removed`). */
  burnt?: string[];
}

export interface Snapshot {
  board: (Stone | null)[];
  hand: Stone[];
  bagCount: number;
  discardCount: number;
  score: number;
  actions: number;
  money: number;
  /** How The Firmament's rings stand. */
  turns?: readonly number[];
}

export interface RingTurn {
  ring: number;
  direction: 1 | -1;
}

export interface Motion {
  /** The Compass paid for this placement. */
  compass?: boolean;
  placementRelic?: RelicId;
  /** The ring of The Firmament this placement turned, and which way. */
  turned?: RingTurn;
  /** The ink stone The Scribe drew for this action. */
  ink?: InkMark;
  /** A nonadjacent move to an empty point with The Winged Sandals. */
  flying?: boolean;
  inscription?: 'chalcedony';
  engraving?: 'spring' | 'reversal';
  wheel?: { ring: number; direction: 1 | -1; ids: string[] };
  kind: 'place' | 'move' | 'discard' | 'exchange' | 'wheel' | 'procession' | 'altar' | 'invert' | 'transmute' | 'retort' | 'pull';
  stoneId: string;
  from?: number;
  to?: number;
  /** The second stone: the one The Lodestone sends to the hand, or the one following in The Procession. */
  partnerId?: string;
  partnerFrom?: number;
  partnerTo?: number;
  /** The line The Sacrificial Altar scores again. */
  line?: number;
}

/** One Affliction The Black Key may lift: a mark on a point, or on a connection. */
export interface KeyTarget {
  affliction: AfflictionKind;
  pos?: number;
  edge?: [number, number];
}

/** What The Smaragdine Tablet would do now: the turned board, its score, and why it may not be done. */
export interface InversionPreview {
  /** Each point's opposite: the stone at `pos` goes to `map[pos]`. */
  map: number[];
  board: (Stone | null)[];
  score: ActionScore | null;
  /** Points a stone could not legally enter, or stones that could not leave theirs. */
  illegal: number[];
  reason: 'fixed' | 'bound' | 'closed' | 'color' | 'spent' | 'empty' | null;
}

export interface InvestmentOffer {
  factor: 2 | 3;
  price: number;
  money: number;
  stones: { stone: Stone; position: number }[];
  /** Select a subset of the offered stones. Declining simply plays the original result. */
  invest(ids: readonly string[]): ActionResult | null;
}

export interface ActionResult {
  spool?: { size: number; unwind: () => ActionResult };
  investment?: InvestmentOffer;
  /** Paid after growth and mill income, before any Measure rewards. */
  investmentPaid?: { count: number; cost: number; before: number; after: number };
  /** Optional alternatives to the default action. Never stored in a run or snapshot. */
  pyre?: {
    lines: { millId: number; points: readonly number[]; factor: string }[];
    stones: readonly Stone[];
    sacrifice: (millId: number, stoneId: string) => ActionResult;
  };
  extraActions?: { relic: RelicId; count: number }[];
  replayed?: boolean;

  ok: boolean;
  state: GameState;
  reason?: string;
  score?: ActionScore;
  outcome?: 'win' | 'lose';
  snapshot?: Snapshot;
  motion?: Motion;
  /** The Automaton gave this action back. */
  refunded?: boolean;
  /** The Accompanist added three actions after the instrument helped. Shown only; already counted. */
  accompanied?: boolean;
  /** Seals this action opened. */
  opened?: SealPoint[];
  /** Points The Vanishing sealed after this action. */
  vanished?: number[];
  /** Fracture points this action cracked. */
  cracked?: number[];
  /** Geodes this action opened, and the nature each one held. */
  geodes?: { gift?: RelicId; cash?: number; stoneId: string; position: number | null; nature: IntrinsicId; amount: number }[];
  /** What a discard did, in the order it resolved. Present on every successful discard. */
  discard?: DiscardOutcome;
  additionalDiscards?: DiscardOutcome[];
  /** The Phoenix rose at the end of this action. */
  phoenix?: PhoenixRise;
  /** The second side's color and whether a matching stone remained after the ordinary draw. */
  circlet?: { color: OrdinaryColor; drawn: boolean };
  compass?: { color: OrdinaryColor; drawn: boolean };
  /** Practice the action's formations earned, and any level reached. Applies from the next action. */
  practice?: PracticeGain[];
  /** Levels a relic granted after the action. */
  granted?: MasteryGrant[];
  /** Relics the action grew for the rest of the Attempt, in the order they are held. Shown only; already applied. */
  relicGrowth?: RelicGain[];
}

/** A relic's bonus to every later mill and replay, grown by one action: by how much, and what it is now. */
export interface RelicGain {
  relic: RelicId;
  amount: number;
  total: number;
}

/**
 * One discard, resolved. `src/game/game.ts` (`resolveDiscard`) documents the order. Replacement
 * identity is here for the result and for tests; the discard forecast never shows it.
 */
export interface DiscardOutcome {
  /** Original and returned bases, including every copy of The Pelican. */
  pelican?: { before: number; after: number };
  dye?: DiscardRecord['dye'];
  stoneId: string;
  /** The discarded stone's own color. */
  color: Color;
  /** The hand slot the replacement took. */
  slot: number;
  replacementId: string;
  /** Actions the discard cost: 0 when The Reed Basket paid for it. */
  cost: number;
  /** Actions given back after the discard: The Kaleidoscope. */
  refund: number;
  money: MoneyGain[];
  /** The discarded stone's base value before The Pressed Flower and The Pelican. */
  base: number;
  /** Permanent growth, on the discarded stone (The Pressed Flower) or on the replacement (The Foundling, The Inkwell). */
  growth: RubyGain[];
  /** The Limner's Brush made the replacement wild. */
  wild: boolean;
  /** The Curator's offer, top of the bag first, and the one taken. */
  offer?: string[];
  chosen?: number;
  /** Relics that changed this discard, in resolution order. */
  relics: RelicId[];
  /** Distinct ordinary colors discarded this Measure, this one included. */
  colors: OrdinaryColor[];
  /** Stones in the discard pile once the discard resolved, before any Phoenix. */
  pile: number;
}

/** The Phoenix: the discard pile returned to the bag, shuffled, each stone growing. */
export interface PhoenixRise {
  returned: string[];
  /** Base value each returned stone gained. */
  amount: number;
}
