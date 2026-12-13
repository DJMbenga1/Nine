import type { BoardId, InstrumentId, IntrinsicId, RelicId } from './game/types';

/**
 * The world of Ninefold, in the few words the game says about it.
 *
 * Writing rules (see STYLE.md): sincere, plain, never sarcastic. Flavor never
 * states or implies a rule; the mechanical text beside it does that. Not
 * everything needs a story, and the deeper nature of the practice stays open.
 */

/** The canonical opening, shown before a first Attempt and kept in the Codex. */
export const OPENING: readonly string[] = [
  'Ninefold is an ancient practice through which man has sought to understand the nature of the world, the properties of matter, and the existence of the spirit.',
  'Its origins are unknown.',
  'For centuries, practitioners have arranged stones into geometrical forms, recording the peculiar phenomena that arise from their arrangements. Many have devoted their lives to the study of a single board or instrument.',
  'There is much disagreement concerning the proper method of practice. Music, relics, inscriptions, and the composition of the stones themselves have all been the subjects of extensive study.',
  'Much remains undiscovered.',
  'You have taken up the practice of Ninefold.',
  'Prepare your board, choose your instrument, and begin your first Attempt.',
];

export interface Tradition {
  name: string;
  concern: string;
  text: string;
}

/** Three broad interests that run through the old records. Themes, not factions: nothing in play depends on them. */
export const TRADITIONS: readonly Tradition[] = [
  {
    name: 'Natural philosophy',
    concern: 'geometry, natural law, symmetry and resonance',
    text: 'Its students keep careful diagrams. They hold that the forms made on the board follow the same order as the world outside it, and that a line which rings has found a true proportion.',
  },
  {
    name: 'Alchemy',
    concern: 'matter, the properties of stones, growth and transformation',
    text: 'Its students keep their stones for years and note every change in them. They hold that a stone can be cultivated, and that what it is matters as much as where it stands.',
  },
  {
    name: 'Spiritual inquiry',
    concern: 'music, instruments, relics, and what lies beyond ordinary perception',
    text: 'Its students listen as closely as they look. They hold that the sound of the stones is not a side effect but the point, and that something, somewhere, is listening back.',
  },
];

export const TRADITIONS_NOTE = 'These are not schools one must choose between. Most practitioners have borrowed from all three, and none has been shown to be right.';

export const INSTRUMENT_FLAVOR: Record<InstrumentId, string> = {
  astrolabe: 'Its outermost ring is engraved with the positions of nine unfamiliar stars.',
  carillon: 'The bells are tuned to correspond with particular arrangements of the stones.',
  balance: 'Its maker hoped to weigh things that have no weight. The pans are never entirely still.',
  automaton: 'It keeps count of your placements with great seriousness. No key for it has ever been found.',
  prism: 'Light passed through it falls on the board in colors that were not in the light.',
  reckoner: 'Its beads have been moved so often that the numerals beneath them are worn smooth.',
};

export const BOARD_FLAVOR: Record<BoardId, string> = {
  classic: 'Its lines are found scratched into old steps and benches, though no one can say who put them there.',
  weaver: 'Several early manuscripts depict this arrangement with threads drawn between the stones.',
  nexus: 'Practitioners have long disagreed about the point at its centre, and about what belongs there.',
  labyrinth: 'Drawn by someone who believed there was always another layer beneath the last.',
  ascetic: 'Many practitioners have devoted their entire studies to this modest arrangement.',
  fractured: 'It broke long ago and was never mended. Some of its owners preferred it that way.',
};

export const NATURE_FLAVOR: Record<IntrinsicId, string> = {
  stone: 'Ordinary, and none the worse for it. Most of the old discoveries were made with stones like this one.',
  gold: 'A small medallion of gold sits in it like a seed. No one has managed to remove one.',
  ruby: 'Its color appears to deepen with prolonged use.',
  ember: 'Even after its light has faded, a little warmth may be felt within it.',
  mirror: 'Practitioners disagree as to whether it reflects the properties of matter or merely imitates them.',
  crown: 'It sits a little higher on the board than the others, or seems to.',
  void: 'No account of its manufacture has been found.',
  trickster: 'Two serpents are cut into the enamel. The one on the left was on the right a moment ago.',
  phantom: 'The felt remembers its weight for one more turn.',
  eternal: 'Several surviving illustrations depict the same stone at different points in history.',
};

export const RELIC_FLAVOR: Record<RelicId, string> = {
  ouroboros: 'The symbol occurs repeatedly in early writings concerning the restoration of broken forms.',
  'twin-crown': 'Cast in a single piece, though the two crowns were plainly made by different hands.',
  'architects-seal': 'The reverse bears a small diagram of a board that is no longer commonly used.',
  'opening-move': 'Given to students on the day they set down their first stone.',
  traveler: 'Carried from board to board for a long time. The road on its face has no end drawn.',
  brotherhood: 'Three figures, arm in arm. The names beneath them have worn away.',
  communion: 'Three unlike shapes joined at a single point. It is often found among the belongings of those who listen.',
  'empty-throne': 'The throne is carved in fine detail. Whoever sat in it has been carefully removed.',
  'merchants-coin': 'Worn smooth on both faces. It has been spent many times and always seems to come back.',
  'alchemists-eye': 'A glass eye from an alchemist\'s workroom. It is said to have watched a stone become something else.',
  hourglass: 'The sand within it moves with remarkable slowness.',
  'master-mason': 'A mason\'s mark, the same one found on the oldest boards.',
  perpetuity: 'The manuscript accompanying it describes a tone that continues without diminishing.',
  amplifier: 'A small brass horn. Held near the board, the stones sound a little nearer.',
  isolation: 'An empty square with a single point inside. Its maker left no explanation.',
  aftershock: 'Hold it to your ear after a long cascade, and it is still ringing.',
  'ouroboric-echo': 'A second serpent, smaller than the first. It is never found far from it.',
  'the-hermit': 'A lantern, and no one carrying it.',
  'first-principles': 'A pair of compasses and three points: the first thing every student is taught to draw.',
  'the-grand-design': 'Every known formation on a single sheet, drawn small so that they would all fit.',
  'the-ninth-bell': 'Cast to ring once, at the end of a long evening. It has never been heard to ring twice in one night.',
  'the-rosetta-stone': 'The same instruction, written three ways. Students who read all three are said to learn twice as quickly.',
  'the-second-draft': 'A page with one line struck through and written again beneath it. The second line is better.',
  'crown-of-rings': 'Each ring was added by a different owner. None of them ever removed one.',
  'threefold-pact': 'Three colors set at the corners of one triangle. Each corner holds the other two in place.',
  'the-changeling': "It was found in one family's cabinet in place of another piece. Neither family has asked for theirs back.",
  'the-keystone': 'Neither half of the arch was built to meet the other. It was cut afterward, to fit them both.',
  'the-tripod': 'It stands level on any floor. A fourth leg was made for it once, and it rocked.',
  'the-menagerie': 'A small enclosure for stones of every kind. They are said to get along.',
  'the-unremarkable': 'A plain grey stone, kept in a velvet box. Its owners have always insisted it was the best of them.',
  'second-life': 'An ember carried home in cupped hands. It was not finished yet.',
  'hall-of-mirrors': 'Look into it long enough and you will see something that was never in front of it.',
  'gilded-lineage': 'Each generation of gold remembers the one before. The family resemblance is strong.',
  redoubled: 'The ruby inside has grown twice since it was set, and the setting has been let out twice.',
  'apprentice': 'The first lesson is a straight line. So is the last.',
  'historian': 'Six ledgers, each beginning with the same date.',
  'scavenger': 'The little bird has lined its nest with lost receipts.',
  'ashes-to-ashes': 'Each name is crossed out in charcoal.',
  'butcher': 'No scrap goes to waste at this counter.',
  'miser': 'The clasp is worn smooth. The lining is untouched.',
  'crimson-harvest': 'The orchard yields three garnets each autumn.',
  'blue-moon': 'A tide chart with three high waters and no ebb.',
  'emerald-ledger': 'The book balances in spring.',
  'understudy': 'Two masks hang from a single hook.',
  'haunted-ground': 'Three footsteps sounded after the door closed.',
  'furnace': 'The kiln gives back what the fire took.',
  'royal-blood': 'They were once a single jewel.',
  'kings-decree': 'His authority extends one seat beyond the throne.',
  'looking-glass': 'One face has aged. The other has grown.',
  'common-man': 'Five neighbours brought a chair for the sixth.',
  'ferryman': 'A copper penny buys passage to the far shore.',
  'secret-passage': 'The map was folded exactly in half.',
  'shopkeepers-favor': 'A bent key. He never asks for it back.',
  'last-rites': 'The final page is stitched to the first.',
  'glass-house': 'A hairline fracture runs from the roof to the latch.',
  'survivor': 'A single notch, cut deep.',
  'event-horizon': 'No one has yet found the bottom of the drawer.',
  'fools-gold': 'The pawnbroker likes the sound it makes.',
  'compound-interest': 'Even the ink draws interest.',
  'ransom': 'The empty seat was worth a small fortune.',
  'bookends': 'A matched pair keeps the unruly volume upright.',
  'crossroads': 'Four paths meet under the worn brass stud.',
  'outer-watch': 'A sentry walks the perimeter at dusk.',
  'spindle': 'The thread goes straight through three layers of felt.',
  'corner-shop': 'An awning hangs over each bend in the road.',
  'night-shift': 'A lantern burns past closing time.',
  'first-light': 'Two coins shine through the shutters.',
  'steady-hand': 'The mason lays one brick upon another.',
  'courier': 'The message arrives folded into a bird.',
  'empty-sleeve': 'He turns out his cuffs for the audience.',
  'three-pockets': 'One pocket for each dye.',
  'scarlet-seal': 'The seal is red. The letter is written in blue.',
  'indigo-seal': 'A blue wax seal on a leaf of green paper.',
  'jade-seal': 'A green seal hides a red signature.',
  'chalk': 'The dust settles in shallow scratches.',
  'mortar': 'Even a small wall needs a good joint.',
  'low-tide': 'Two boats lie on the sand.',
  'penny-pincher': 'A coin pressed thin enough to see through.',
  'foundling': 'A stranger takes the vacant chair.',
  'scrap-metal': 'The filings are weighed on their own scale.',
  'tollbook': 'Each gilt mark has a numbered receipt.',
  'pocket-watch': 'It runs faster on an empty purse.',
  'tax-rebate': 'Stamped twice by the same clerk.',
  'whetstone': 'A smooth groove runs the length of it.',
  'satchel': 'A hidden seam yields another pocket.',
  'pilgrim': 'Each mile is counted only once.',
  'rainbow': 'A drop of glass holds every hue.',
  'painter': 'There is always paint left on the brush.',
  'borrowed-time': 'Tomorrow has sent its bill.',
  'springboard': 'A bowed plank remembers the weight of a foot.',
  'undertome': 'A missing name appears in the margin.',
  'offering': 'The empty plinth gives back time.',
  'appraiser': 'He keeps a tray under the counter.',
  'backstage': 'A narrow stair leads behind the curtain.',
  'rain-check': 'A ticket valid until morning.',
  'yardstick': 'He measures from the shorter end.',
  'bellows': 'The ashes breathe again.',
  'counterweight': 'The scale tips toward the smallest weight.',
  'sundial': 'The cuts on the dial catch the morning sun.',
  'needle': 'It points to where you were.',
  'vault': 'A second lock guards the interest.',
  'gambler': 'A loaded die still has six faces.',
  'smuggler': 'A parcel arrives without a return address.',
  'revolving-door': 'A brass turnstile admits one traveller.',
  'double-or-nothing': 'The house accepts an empty purse.',
  'architect': 'The last joint completes the arch.',
  'cabinet': 'Every drawer has a false bottom.',
  'timekeeper': 'One hand marks the centuries.',
  'colorblind': 'One pigment vanishes in the lamplight.',
  'devils-contract': 'Three names have been scratched from the roll.',
  'sleight-of-hand': 'A pair of gloves, both left. The dealer insists they were a matched pair.',
  'spirit-lantern': 'By its pale flame the empty seats are seldom empty.',
  'the-last-word': 'A quill kept for endings. When it writes, the whole page is read aloud again.',
  'the-inheritance': 'A key handed down from the finest stone in the house to the newest one.',
  'the-collectors-eye': 'A glass for counting the marks on a stone. It has never lost count.',
  'the-unadorned': 'A plain frame with nothing in it. It was made that way on purpose.',
  'the-single-cut': 'One clean stroke, made with great care, and then the chisel was put away.',
  'the-lapidary': "A cutter's loupe. Stones that pass beneath it come away a little heavier than they went in.",
  'the-prodigy': 'Every collection has one stone the others are measured against. This was its prize.',
  'sympathetic-cut': 'Two marks cut to the same pattern. When one is struck, the other answers.',
  'chromatic-bridge': 'A small bridge, painted one color on each bank. Sound carries across it better than it should.',
  'ancient-foundation': 'A foundation stone from an older board. Stones that rest on it gather something over time.',
  'the-junction': 'Where several roads meet, anyone arriving is greeted by everyone already there.',
  'the-chisel': "A mason's chisel, resharpened many times. Every board it has touched still bears its marks.",
  'the-long-road': 'A map of a single road, on a strip long enough to be rolled. No one has unrolled all of it.',
  'harmonic-crown': 'A crown that hums when two lines are finished at once. It is quiet the rest of the time.',
  'the-returning-note': 'A note sent down the line comes back a little later and is heard once more.',
  'the-collector': 'A cabinet with a drawer for each kind of stone. The empty drawers are labeled too.',
  'crownless-fortune': 'A full purse with no crest on it. Whoever owned it preferred not to say.',
  'the-bargain': "A shopkeeper's tag, good for one small kindness each visit.",
  'small-fortune': 'A small coin stamped with nine points. Its owners kept their collections to match.',
  'the-hoarder': 'A heap of stones arranged with great care. Its keeper knew each of them by name.',
  'the-dividend': 'A coin cut into portions. One portion is always set aside for later.',
  'the-mint': 'A die for striking coins, with three small colored stars on its face.',
  trinity: 'Three rings, each a different color, joined so that none of them can be taken away.',
  monochrome: 'A stone painted in a single color, with great patience, many times over.',
  'the-wild-court': 'Two jesters at court, each dressed as the other. The court has never minded.',
  'the-pendulum': 'It swings one way, then the other, and seems happiest at the turn.',
  'the-accompanist': 'A little lyre, always in tune. Its owner would play along with anyone.',
  'the-unplayed': 'Some stones are worth more while they are still held.',
  'the-colorless-crown': 'A crown set with a clear prism. It belonged to no house and suited all of them.',
  'the-wastebasket': 'Woven from reed. Whatever is thrown into it lands more gently than expected.',
  'the-pawnbroker': 'Three spheres that once hung above a shop. It bought carved stones and asked few questions.',
  'the-kaleidoscope': 'Turned slowly, it shows the same three colors in an order no one has seen before.',
  'the-curator': 'A cataloguer\'s frame. Its owner held two pieces to the light before keeping either.',
  'the-limners-brush': 'An illuminator\'s brush. The color on its tip has never been named.',
  'the-phoenix': 'Cast in a gilt that warms in the hand. Its maker\'s notes call it only "the returning".',
  'the-inkwell': 'It has never been refilled, and it has never run dry.',
  'the-undertaker': 'A small iron spade. The records say it was used to lay stones to rest, never to bury them.',
  'the-chromatic-funeral': 'Mourners wore three colors, one for each thing that had passed. The urn keeps all three.',
};

/** The close of an Attempt that reached the end of the Ninth Measure. */
export const VICTORY = {
  title: 'The Ninth Is Complete',
  lines: [
    'You have completed an Attempt of Ninefold.',
    'The old manuscripts describe nine Measures. Of what follows, very little has been written.',
    'Your studies need not end here.',
  ],
};

/** The close of an Attempt that ran out of actions. One supporting line is chosen at random, for presentation only. */
export const DEFEAT = {
  title: 'The Board Falls Quiet',
  lines: [
    'Your studies will continue another day.',
    'There remains much to learn.',
    'The stones are still yours to study.',
    'The Attempt has come to an end.',
    'You may begin again.',
  ],
};

/** Said once, when an Attempt goes on past the Ninth Measure. */
export const BEYOND = {
  title: 'Beyond the Ninth',
  line: 'The manuscripts end here. Your studies need not.',
};
