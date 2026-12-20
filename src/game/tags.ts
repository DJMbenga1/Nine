/*
 * What each ware works with, for the Omen draw and the record of purchases.
 *
 * Every ware carries a few tags, each weighted from 0 to 1: how much the ware gains when the
 * practitioner's play or build leans that way. The same words describe three things:
 *
 *   - a ware on offer: what it works with (`STOCK_TAGS`, `INSCRIPTION_TAGS`, `RELIC_TAGS`, …);
 *   - the build in hand: what the owned relics, engravings, inscriptions, innate types, mastery
 *     and bag already lean on (`src/game/affinity.ts`, `buildSignals`);
 *   - the practitioner's record: what has actually scored (`observe`).
 *
 * The tags describe the rules as the scoring code implements them, never the wording of a card.
 * A ware may carry several tags; a broadly useful ware may carry none.
 * A weight near 1 means the ware is built around that thing. Near 0.3 it helps.
 *
 * Adding content: give every new relic, inscription, engraving, service, innate type or formation
 * an entry here. The records are typed as complete, so a missing entry fails to compile. Prefer the
 * existing tags; add a tag only for a mechanic the game really has, and give it a reading in
 * `buildSignals` (what in the build shows it) and, if play can show it, in `observe`.
 *
 * Tags:
 *   simple, double, linked, restoration, exchange, bridge, spectrum, reflection, perfect-ring — the formations.
 *   move, place     — mills completed by moving a stone, or by placing one from the hand.
 *   isolated        — a mill that shares no point with another standing mill.
 *   shared          — mills that share points: junctions, overlapping and simultaneous mills.
 *   sparse, crowded — few stones on the board and vacant neighbours, or occupied neighbours.
 *   tenure          — stones that stay on their point for many actions.
 *   fresh-line      — a line scoring for the first time in a Measure.
 *   repeat-line     — a line scoring again in the same Measure.
 *   resonance       — mills that send or receive resonance.
 *   high-value      — value concentrated in single stones with a high base value.
 *   growth          — permanent base value gained in play.
 *   inscribed       — stones carrying inscriptions, several or shared.
 *   uninscribed     — stones carrying none.
 *   retrigger       — extra activations of a stone.
 *   engraved        — stones scoring on engraved points.
 *   mastery         — formation mastery above level 1.
 *   bag-small, bag-large — a thin, refined collection, or a large one.
 *   variety         — many different innate types.
 *   red, blue, green, mono — one ordinary colour concentrated in the collection.
 *   polychrome      — all three ordinary colours scoring, side by side or in turn.
 *   wild            — prismatic stones, Tourmaline inscriptions, The Prism Cut.
 *   economy         — money earned in play, or held.
 *   actions         — more actions in a Measure.
 *   instrument      — the instrument's own help.
 *   discard         — discarding on purpose: relics that pay, refund or grow on a discard. Hand
 *                     manipulation reads as this; bag management reads as bag-small.
 *   innate:<type>   — stones of that innate type.
 */
import type { EngravingId, FormationId, IntrinsicId, RelicId, ServiceId, StoneType, SynergyTag, TagWeights } from './types';

export const SYNERGY_TAGS: readonly SynergyTag[] = [
  'simple', 'double', 'linked', 'restoration', 'spectrum', 'perfect-ring', 'exchange', 'bridge', 'reflection',
  'move', 'place', 'isolated', 'shared', 'sparse', 'crowded', 'tenure', 'fresh-line', 'repeat-line',
  'resonance', 'high-value', 'growth', 'inscribed', 'uninscribed', 'retrigger', 'engraved', 'mastery',
  'bag-small', 'bag-large', 'variety', 'red', 'blue', 'green', 'mono', 'polychrome', 'wild',
  'economy', 'actions', 'instrument', 'discard',
  'innate:stone', 'innate:gold', 'innate:ruby', 'innate:ember', 'innate:mirror', 'innate:crown', 'innate:void', 'innate:eternal', 'innate:trickster', 'innate:phantom',
  'innate:moonstone', 'innate:eclipse', 'innate:malachite',
];

/** A stone for sale, by its innate type. Its colour is weighed apart, when the stone is drawn. */
export const STOCK_TAGS: Record<IntrinsicId, TagWeights> = {
  // An innate Stone only answers to what is built for plain stones; it is the common case.
  stone: { 'innate:stone': 1 },
  gold: { 'innate:gold': 1, economy: 0.8 },
  ruby: { 'innate:ruby': 1, growth: 0.8, 'high-value': 0.4 },
  ember: { 'innate:ember': 1, retrigger: 0.3 },
  mirror: { 'innate:mirror': 1, variety: 0.4, retrigger: 0.4 },
  crown: { 'innate:crown': 1, shared: 1, double: 0.6, linked: 0.6 },
  void: { 'innate:void': 1, 'high-value': 0.3 },
  trickster: { 'innate:trickster': 1, move: 1, exchange: 0.5 },
  phantom: { 'innate:phantom': 1, move: 1, linked: 0.5 },
  eternal: { 'innate:eternal': 1, retrigger: 1, 'high-value': 0.4 },
  malachite: { 'innate:malachite': 1, economy: 1, growth: 1, 'high-value': 0.7 },
  moonstone: { 'innate:moonstone': 1, move: 1, 'high-value': 0.3 },
  eclipse: { 'innate:eclipse': 1, growth: 1, 'high-value': 0.6, 'bag-large': 0.3 },
};

/**
 * Inscriptions. Every inscription also answers a little to builds made of inscriptions, so a
 * collection built around them (Opal, The Collector's Eye, The Lapidary) finds more of them; a
 * practitioner who has merely bought some does not.
 */
export const INSCRIPTION_TAGS: Record<StoneType, TagWeights> = {
  ordinary: {},
  golden: { economy: 1, inscribed: 0.3 },
  ruby: { growth: 1, 'high-value': 0.5, inscribed: 0.3 },
  mercury: { move: 1, exchange: 0.4, inscribed: 0.3 },
  crown: { double: 1, shared: 0.6, inscribed: 0.3 },
  emerald: { move: 1, inscribed: 0.3 },
  sapphire: { 'fresh-line': 1, inscribed: 0.3 },
  prism: { wild: 1, polychrome: 0.3, inscribed: 0.3 },
  amethyst: { resonance: 1, inscribed: 0.3 },
  onyx: { isolated: 1, simple: 0.7, inscribed: 0.3 },
  quartz: { 'high-value': 1, inscribed: 0.3 },
  opal: { inscribed: 1 },
  amber: { tenure: 1, growth: 0.6, inscribed: 0.3 },
  jasper: { place: 1, inscribed: 0.3 },
  topaz: { resonance: 0.7, economy: 0.8, inscribed: 0.3 },
  lapis: { sparse: 1, inscribed: 0.3 },
  obsidian: { 'repeat-line': 1, restoration: 0.6, inscribed: 0.3 },
  hematite: { inscribed: 1 },
  magnetic: { move: 1, exchange: 0.5, inscribed: 0.3 },
  chalcedony: { place: 1, restoration: 0.7, inscribed: 0.3 },
  unstable: { 'high-value': 1, sparse: 0.5, inscribed: 0.3 },
};

export const SERVICE_TAGS: Record<ServiceId, TagWeights> = {
  carve: { 'bag-large': 0.7, mono: 0.5, 'innate:stone': 0.5 },
  cull: { 'bag-small': 1, mono: 0.5 },
  dye: { mono: 0.8, polychrome: 0.6 },
  replicate: { 'high-value': 1, inscribed: 0.8, growth: 0.4, 'bag-large': 0.3 },
  polish: { 'high-value': 0.8, growth: 0.3 },
};

/** Engravings. Each also answers a little to a board already cut, as The Chisel does. */
export const ENGRAVING_TAGS: Record<EngravingId, TagWeights> = {
  'orchard': { green: 1, economy: 1, growth: 1, engraved: 0.3 },
  'whirlpool': { blue: 1, move: 1, engraved: 0.3 },
  'pyre': { red: 1, engraved: 0.3 },
  empowered: { engraved: 0.3 },
  gilded: { economy: 1, engraved: 0.3 },
  royal: { 'high-value': 0.8, engraved: 0.3 },
  prismatic: { wild: 1, engraved: 0.3 },
  infusion: { growth: 1, engraved: 0.3 },
  momentum: { move: 1, engraved: 0.3 },
  foundation: { place: 1, engraved: 0.3 },
  discovery: { 'fresh-line': 1, engraved: 0.3 },
  conductor: { resonance: 1, engraved: 0.3 },
  'amplifying-seal': { resonance: 1, engraved: 0.3 },
  echo: { retrigger: 1, 'high-value': 0.6, engraved: 0.3 },
  sanctuary: { 'innate:ember': 0.8, tenure: 0.5, engraved: 0.3 },
  convergence: { shared: 1, double: 0.5, linked: 0.5, bridge: 0.5, engraved: 0.3 },
  reservoir: { 'repeat-line': 0.8, restoration: 0.6, engraved: 0.3 },
  anchor: { tenure: 1, engraved: 0.3 },
  lens: { 'high-value': 1, engraved: 0.3 },
  'chromatic-seal': { polychrome: 1, engraved: 0.3 },
  keystone: { crowded: 1, engraved: 0.3 },
  palimpsest: { 'repeat-line': 1, restoration: 0.6, engraved: 0.3 },
  crucible: { retrigger: 0.8, growth: 0.8, engraved: 0.3 },
  forge: { growth: 1, 'high-value': 1, engraved: 0.3 },
  spring: { place: 1, restoration: 0.7, engraved: 0.3 },
  crossroads: { move: 1, double: 0.5, engraved: 0.3 },
  bell: { resonance: 1, crowded: 0.7, engraved: 0.3 },
  doppelganger: { 'high-value': 1, inscribed: 0.6, engraved: 0.3 },
  reversal: { move: 1, double: 0.7, engraved: 0.3 },
  aqueduct: { resonance: 1, engraved: 0.3 },
  wormhole: { move: 1, engraved: 0.3 },
  'looking-glass': { place: 0.6, crowded: 0.6, engraved: 0.3 },
};

/** Studies, by formation. */
export const STUDY_TAGS: Record<FormationId, TagWeights> = {
  simple: { simple: 1, isolated: 0.5, mastery: 0.15 },
  double: { double: 1, shared: 0.5, mastery: 0.15 },
  linked: { linked: 1, shared: 0.5, mastery: 0.15 },
  restoration: { restoration: 1, 'repeat-line': 0.4, mastery: 0.15 },
  spectrum: { spectrum: 1, polychrome: 0.6, mastery: 0.15 },
  'perfect-ring': { 'perfect-ring': 1, crowded: 0.3, mastery: 0.15 },
  exchange: { exchange: 1, move: 0.6, mastery: 0.15 },
  bridge: { bridge: 1, shared: 0.5, linked: 0.3, mastery: 0.15 },
  reflection: { reflection: 1, mono: 0.5, mastery: 0.15 },
};

export const RELIC_TAGS: Record<RelicId, TagWeights> = {
  'the-merchant-king': { green: 1, economy: 1 },
  'the-golden-bough': { green: 1, economy: 1, crowded: 0.6 },
  'the-blue-hour': { blue: 1, double: 1, actions: 0.6 },
  'the-undertow': { blue: 1, move: 1 },
  'the-red-king': { red: 1, 'high-value': 1, growth: 0.6 },
  'bloodline': { red: 1, growth: 1 },
  ouroboros: { restoration: 1 },
  'twin-crown': { double: 1, shared: 0.5 },
  'architects-seal': { 'fresh-line': 1 },
  'opening-move': {},
  traveler: { move: 1, exchange: 0.4 },
  'shopkeepers-ledger': { 'bag-large': 0.7, 'high-value': 0.7 },
  'ninth-notch': { 'bag-large': 0.6, place: 0.5 },
  'first-figure': { mastery: 1 },
  'wells-due': { economy: 0.8, resonance: 1 },
  'unwound-watch': { actions: 1, discard: 0.5 },
  accord: { inscribed: 1 },
  brotherhood: { inscribed: 0.7 },
  communion: { inscribed: 1 },
  'empty-throne': { sparse: 1 },
  'merchants-coin': { economy: 1, 'fresh-line': 0.6 },
  'alchemists-eye': { wild: 1 },
  hourglass: { actions: 1 },
  'master-mason': { growth: 1 },
  perpetuity: { resonance: 1 },
  amplifier: { resonance: 1 },
  isolation: { isolated: 1, simple: 0.6 },
  aftershock: { resonance: 1 },
  'ouroboric-echo': { restoration: 1, resonance: 0.7 },
  'the-hermit': { sparse: 1 },
  'first-principles': { simple: 1, isolated: 0.5 },
  'the-grand-design': { double: 0.5, linked: 0.5, restoration: 0.5, exchange: 0.5, bridge: 0.5, spectrum: 0.3, reflection: 0.3 },
  'the-ninth-bell': { 'fresh-line': 1 },
  'the-rosetta-stone': { mastery: 1 },
  'the-second-draft': { restoration: 1 },
  'crown-of-rings': { 'perfect-ring': 1 },
  'the-circlet': { 'perfect-ring': 1, crowded: 0.3 },
  'the-reservoir': { shared: 1, 'repeat-line': 1 },
  'the-polymath': { growth: 1, mastery: 0.5 },
  'the-wake': { move: 1, actions: 0.5 },
  'the-reversal': { move: 1, double: 0.6 },
  'the-doppelganger': { place: 1, 'high-value': 0.6 },
  'the-pyre': { discard: 1, mono: 0.5 },
  'amber-resin': { tenure: 1, growth: 0.6 },
  'the-compass': { 'perfect-ring': 1, place: 0.5, actions: 0.5 },
  'the-conjunction': { shared: 1, wild: 1, polychrome: 0.6, retrigger: 0.6 },
  'the-philosophers-stone': { restoration: 1, 'repeat-line': 0.8, polychrome: 0.8, wild: 0.6 },
  'the-opposition': { polychrome: 1, retrigger: 0.7, spectrum: 0.5 },
  'three-principles': { spectrum: 1, polychrome: 1, retrigger: 0.6 },
  'threefold-pact': { spectrum: 1, mastery: 0.6, polychrome: 0.5 },
  'the-changeling': { exchange: 1, move: 0.6 },
  'the-turnstile': { exchange: 1, move: 0.6, actions: 0.5 },
  'the-abutments': { bridge: 1, isolated: 0.6, actions: 0.5 },
  'the-memory-glass': { reflection: 1, growth: 0.6 },
  'the-silver-diptych': { reflection: 1, retrigger: 0.7, mono: 0.5 },
  'the-dichroscope': { reflection: 1, polychrome: 1, spectrum: 0.6 },
  'the-keystone': { bridge: 1, shared: 0.5, linked: 0.3 },
  'the-tripod': { reflection: 1, mono: 0.5 },
  equilibrium: { crowded: 1, actions: 0.6, spectrum: 0.5, reflection: 0.5 },
  'the-menagerie': { variety: 1 },
  'the-unremarkable': { 'innate:stone': 1 },
  'second-life': { 'innate:ember': 1 },
  'hall-of-mirrors': { 'innate:mirror': 1 },
  'gilded-lineage': { 'innate:gold': 1, economy: 0.6 },
  redoubled: { 'innate:ruby': 1, growth: 0.6 },
  'apprentice': { 'simple': 1, 'growth': 1 },
  'historian': { 'variety': 1, 'growth': 1 },
  'scavenger': { 'discard': 1, 'growth': 1 },
  'ashes-to-ashes': { 'bag-small': 1, 'growth': 1 },
  'butcher': { 'bag-small': 1, 'growth': 1 },
  'miser': { 'economy': 1, 'growth': 1 },
  'crimson-harvest': { 'red': 1, 'growth': 1 },
  'blue-moon': { 'blue': 1, 'actions': 1 },
  'emerald-ledger': { 'green': 1, 'economy': 1 },
  'understudy': { 'innate:trickster': 1, 'move': 1 },
  'haunted-ground': { 'innate:phantom': 1, 'move': 1 },
  'furnace': { 'innate:ember': 1, 'growth': 1 },
  'royal-blood': { 'innate:ruby': 1, 'growth': 1 },
  'kings-decree': { 'innate:crown': 1, 'linked': 1 },
  'looking-glass': { 'innate:mirror': 1, 'high-value': 1 },
  'common-man': { 'innate:stone': 1, 'actions': 1 },
  'ferryman': { 'move': 1, 'exchange': 1 },
  'the-winged-sandals': { 'bag-small': 1, move: 1, exchange: 0.5, restoration: 0.5 },
  'secret-passage': { 'move': 1, 'restoration': 1 },
  'shopkeepers-favor': { 'economy': 1, 'variety': 1 },
  'last-rites': { 'actions': 1, 'restoration': 1 },
  'glass-house': { 'fresh-line': 1, 'repeat-line': 1 },
  'survivor': { 'growth': 1, 'actions': 1 },
  'event-horizon': { 'innate:void': 1, 'bag-small': 1 },
  'fools-gold': { 'innate:gold': 1, 'discard': 1 },
  'compound-interest': { 'economy': 1, 'growth': 1 },
  'ransom': { 'economy': 1, 'bag-small': 1 },
  'bookends': { 'variety': 1 },
  'crossroads': { double: 1, retrigger: 0.7 },
  'outer-watch': { 'isolated': 1 },
  'spindle': { 'bridge': 1 },
  'corner-shop': { 'economy': 1 },
  'night-shift': { 'actions': 1 },
  'steady-hand': { 'place': 1 },
  'courier': { 'move': 1, 'economy': 1 },
  'empty-sleeve': { 'place': 1 },
  'three-pockets': { discard: 1, polychrome: 0.8 },
  'scarlet-seal': { 'red': 1, 'blue': 1 },
  'indigo-seal': { 'blue': 1, 'green': 1 },
  'jade-seal': { 'green': 1, 'red': 1 },
  'chalk': { wild: 1, double: 0.6 },
  'mortar': { 'crowded': 1 },
  'low-tide': { 'linked': 1 },
  'penny-pincher': { 'economy': 1 },
  'foundling': { 'discard': 1, 'growth': 1 },
  'scrap-metal': { 'discard': 1, 'inscribed': 1 },
  'tollbook': { 'economy': 1 },
  'pocket-watch': { 'actions': 1, 'economy': 1 },
  'tax-rebate': { 'economy': 1 },
  'whetstone': { 'growth': 1 },
  'satchel': { 'variety': 1 },
  'pilgrim': { 'fresh-line': 1, 'growth': 1 },
  'rainbow': { 'spectrum': 1, 'wild': 1 },
  'painter': { 'discard': 1, 'mono': 1 },
  'borrowed-time': { 'actions': 1 },
  'springboard': { 'move': 1 },
  'undertome': { 'bag-small': 1, 'variety': 1 },
  'offering': { 'actions': 1, 'bag-small': 1 },
  'appraiser': { 'economy': 1 },
  'backstage': { 'move': 1, 'actions': 1 },
  'rain-check': { 'actions': 1 },
  'yardstick': { 'high-value': 1 },
  'bellows': { 'innate:ember': 1, 'growth': 1 },
  'counterweight': { 'high-value': 1 },
  'sundial': { actions: 0.8, 'high-value': 0.6 },
  'needle': { 'high-value': 0.6, inscribed: 0.5 },
  'vault': { 'economy': 1, 'growth': 1 },
  'gambler': { 'repeat-line': 1 },
  'smuggler': { 'economy': 1 },
  'revolving-door': { 'move': 1 },
  'double-or-nothing': { 'economy': 1 },
  'architect': { 'engraved': 1 },
  'cabinet': { 'economy': 1 },
  'timekeeper': { 'innate:eternal': 1, 'growth': 1 },
  'colorblind': { 'wild': 1 },
  'devils-contract': { 'bag-small': 1 },
  'sleight-of-hand': { 'innate:trickster': 1, move: 1 },
  'spirit-lantern': { 'innate:phantom': 1, move: 1 },
  'the-last-word': { 'innate:eternal': 1, retrigger: 1 },
  'the-inheritance': { 'high-value': 1 },
  'the-collectors-eye': { inscribed: 1, retrigger: 1 },
  'the-unadorned': { uninscribed: 1 },
  'the-single-cut': { inscribed: 0.6 },
  'the-lapidary': { inscribed: 1, 'high-value': 0.4 },
  'the-prodigy': { 'high-value': 1, growth: 0.6 },
  'sympathetic-cut': { inscribed: 1 },
  'chromatic-bridge': { polychrome: 1, resonance: 0.8 },
  'ancient-foundation': { tenure: 1 },
  'the-junction': { shared: 1, double: 0.5, linked: 0.5 },
  'the-chisel': { engraved: 1 },
  'the-long-road': { resonance: 1 },
  'harmonic-crown': { double: 1, resonance: 1 },
  'the-returning-note': { resonance: 0.8, 'high-value': 0.8, retrigger: 0.5 },
  'the-collector': { variety: 1 },
  'crownless-fortune': { economy: 1 },
  'the-bargain': { economy: 0.5 },
  'small-fortune': { 'bag-small': 1 },
  'the-grand-census': { 'bag-large': 1 },
  'the-hoarder': { 'bag-large': 1 },
  'the-dividend': { actions: 0.8, economy: 0.6 },
  'the-mint': { polychrome: 1, economy: 0.8 },
  trinity: { polychrome: 1 },
  monochrome: { mono: 1 },
  'the-wild-court': { wild: 1 },
  'the-pendulum': { move: 0.8, place: 0.8 },
  'the-accompanist': { instrument: 1, actions: 0.7 },
  'the-unplayed': { mono: 0.8, place: 0.5 },
  'the-colorless-crown': { wild: 0.8 },
  'the-wastebasket': { discard: 1, actions: 0.6 },
  'the-pawnbroker': { discard: 0.8, economy: 1, inscribed: 0.5 },
  'the-kaleidoscope': { discard: 1, actions: 0.8, polychrome: 0.7 },
  'the-curator': { discard: 1, 'bag-small': 0.3 },
  'the-limners-brush': { discard: 0.8, wild: 1 },
  'the-phoenix': { discard: 1, growth: 0.7, 'bag-small': 0.5 },
  'the-inkwell': { discard: 0.9, growth: 0.8 },
  'the-pelican': { discard: 1, growth: 1, 'high-value': 0.8 },
  'philosophers-cabinet': {},
  'second-creation': { 'high-value': 0.5 },
  multiplication: { 'high-value': 0.5 },
  'master-engraver': {},
  'moneylenders-stone': { 'innate:malachite': 1, growth: 0.6, economy: 0.5 },
  'the-penumbra': { 'innate:eclipse': 1, growth: 0.7 },
  'resonant-wire': { resonance: 1, crowded: 0.5 },
  'black-testament': { inscribed: 0.7, 'high-value': 0.6 },
  'funeral-urn': { 'innate:ember': 1, 'innate:eclipse': 1, 'high-value': 0.4 },
  'the-censer': { discard: 1, 'high-value': 0.7 },
  'the-undertaker': { discard: 1 },
  'the-chromatic-funeral': { discard: 1, polychrome: 0.8 },  'the-tallow-candle': { place: 1, actions: 0.6 },
  'the-copper-nail': { growth: 1, shared: 0.6 },
  'the-overflowing-chalice': { economy: 1 },
  'the-ashen-coin': {},
  'the-worn-sandal': { move: 1 },
  'the-wax-seal': { discard: 0.5, place: 0.5 },
  'the-unfinished-work': { move: 0.8, actions: 1, restoration: 0.4 },
  'the-copper-crucible': { inscribed: 1, 'bag-small': 0.6 },
  'the-cartographer': { 'fresh-line': 1, actions: 0.8, sparse: 0.4 },
  'the-open-book': { place: 0.6, discard: 0.3 },
  'the-silver-purse': { economy: 0.8, actions: 1 },
  'the-broken-circle': { move: 1, 'repeat-line': 0.6, restoration: 0.5 },
  'the-retort': { place: 0.6, move: 0.5, restoration: 0.5 },
  'the-wandering-sigil': { engraved: 1 },
  'the-second-sun': { actions: 0.4, economy: 0.4 },
  'the-black-key': {},
  'the-chromatic-testament': { polychrome: 1 },
  'the-self-cutting-burin': { engraved: 1 },
  'the-lodestone': { place: 0.8, move: 0.6, exchange: 0.4 },
  'the-palimpsest': { polychrome: 1, 'repeat-line': 0.6, wild: 0.5 },
  'the-procession': { move: 1, crowded: 0.5 },
  'the-sacrificial-altar': { discard: 1, 'repeat-line': 0.8, mono: 0.4 },
  'the-unclosed-door': { actions: 0.8, growth: 0.5, economy: 0.3 },
  'the-invisible-thread': { resonance: 1, mono: 0.8, isolated: 0.5 },
  'the-living-board': { tenure: 0.8, 'high-value': 0.5 },
  'the-empty-seat': { sparse: 1, mono: 0.6 },
  'the-alchemical-marriage': { inscribed: 1, variety: 1 },
  'the-inverted-world': { 'repeat-line': 1, crowded: 0.6 },
  'the-crooked-rule': { shared: 0.6, mono: 0.5, crowded: 0.5 },
  'the-great-transmutation': { mono: 0.8, crowded: 0.6, polychrome: 0.3 },
};
