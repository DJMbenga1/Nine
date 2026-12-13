import type { AuspiceKind, BoardId, EngravingId, InstrumentId, IntrinsicId, RelicId, ServiceId, StoneType } from './game/types';

/**
 * The world of Ninefold, in the few words the game says about it.
 *
 * Writing rules (see STYLE.md): sincere, plain, never sarcastic. Flavor never
 * states or implies a rule; the mechanical text beside it does that. Not
 * everything needs a story, and the deeper nature of the practice stays open.
 *
 * The practice began with the Magi of the Nine Fires and passed from one
 * esoteric school to the next: the School of the Serpent, the House of Lamps,
 * the Order of the Ninth Gate, the Lodge of Wheels. docs/lore.md is the canon,
 * and says how much each kind of line may tell: the rarer or deeper the thing,
 * the more of the history it shows.
 */

/** The canonical opening, shown before a first Attempt and printed in the Codex. */
export const OPENING: readonly string[] = [
  'Ninefold is an ancient practice through which man has sought to understand the nature of the world, the properties of matter, and the existence of the spirit.',
  'It began with the Magi, who tended nine fires on a mountain in the old East and cut the first board into the floor of their temple.',
  'From them it passed from school to school: to the alchemists of the Serpent, the translators of the House of Lamps, the silent Order of the Ninth Gate and the instrument-makers of the Lodge of Wheels. Each school added something to the practice, and each left something behind.',
  'For centuries, practitioners have arranged stones into geometrical forms, recording the peculiar phenomena that arise from their arrangements. Many have devoted their lives to the study of a single board or device.',
  'There is much disagreement concerning the proper method of practice. Music, relics, inscriptions, and the composition of the stones themselves have all been the subjects of extensive study.',
  'Much remains undiscovered.',
  'The last school has closed. Its manuscripts have come to you, with a board, and a stair that leads up to a Workshop, where a shopkeeper was already expecting you.',
  'You have taken up the practice of Ninefold.',
  'Prepare your board, choose your device, and begin your first Attempt.',
];

export interface School {
  name: string;
  /** Where and when, in a few words. */
  when: string;
  text: string;
}

/** The Codex's history of the practice, teacher to student, as the manuscripts give it. */
export const LINEAGE: readonly School[] = [
  {
    name: 'The Magi of the Nine Fires',
    when: 'on the High Hearth, before writing',
    text: 'Priests and star-watchers who tended nine fires in a temple on a mountain in the old East. They taught that the world turns on three wheels, one inside another, and that when a wheel slips, the fires gutter and strange signs appear. Roshan the Eldest cut three squares into the temple floor, one for each wheel, and found that a true line of three stones made the board ring and the fires stand up straight. The rite lasted nine nights. She had nine students, one to tend each fire.',
  },
  {
    name: 'The Night of the Black Sun',
    when: 'the ninth night of a rite',
    text: 'A black sun rose over the High Hearth, and the line that would have finished the rite was never laid. The Nine Fires went out one by one, and the wheels have turned a little out of true ever since. The Magi went down the mountain in nine directions, each with a handful of stones. The youngest of Roshan\'s students carried the rest of the temple\'s things on his back. Nobody wrote down where he went.',
  },
  {
    name: 'The School of the Serpent',
    when: 'Alexandria, in the age of the alchemists',
    text: 'Ostanes, eldest of the nine, walked west and taught the rite in a temple at Memphis. His students in Alexandria drew a serpent biting its tail around the board and turned to matter: what a stone is, and what it may become. They cut the first inscriptions and named the natures. Hesper the Red fed her pearls until they grew. Demetria the Gilder found that gold runs in families. Kleon the Glassman made the first Mirror.',
  },
  {
    name: 'The House of Lamps',
    when: 'a great city of the middle centuries',
    text: 'Translators and astronomers who worked through the night by lamplight. They took the Serpent\'s papers and the remembered songs of the Magi and wrote the practice down for the first time, in nine manuscripts, one to each night. They named the formations, began the record of mastery and built the Astrolabe. Samira the Scribe drew every formation on one sheet. Navid the Lampwright made a glass bell that rang for an hour. Bahar of the Tongues wrote each rule in three languages.',
  },
  {
    name: 'The Great Forgetting',
    when: 'one winter in the House of Lamps',
    text: 'Every lamp in the House went out at once. When they were lit again, the scribes could read every page and understand none of it. The figures and their names survived; why they mattered did not. Practitioners have disagreed about method ever since.',
  },
  {
    name: 'The Order of the Ninth Gate',
    when: 'a cloister in the mountains of the West, in the age of cathedrals',
    text: 'A silent order who cut the board into their benches and steps, cut the first engravings into its points and cast the bells of the Carillon. Sworn to silence, they listened, and heard a mill\'s ringing pass from line to line. They named themselves for the gate past the ninth night, which no one had gone through. Sister Agathe listened to the board through a brass ear horn. The Anchorite played alone in a cell beside the chapel for nineteen years. Brother Ivo cast the bells.',
  },
  {
    name: 'The Lodge of Wheels',
    when: 'a city of canals, in the age of instruments',
    text: 'Clockmakers, lens-grinders and instrument-makers who believed the three wheels of the Magi were gears, and built devices to turn them: the Automaton, the Prism, and the Balance as it is made now. Joost the Clockmaker built the Automaton and lost its key. Ottilie Brandt ground the Prism, and a kaleidoscope from its offcuts.',
  },
  {
    name: 'The Last School',
    when: 'until lately',
    text: 'A handful of students who wrote to one another and seldom met. Their last letters came to you with the manuscripts. In the accounts of every school, back to the Serpent, there is a line for the same expense: the shopkeeper.',
  },
];

export const LINEAGE_NOTE = 'The practice has passed from teacher to student for about three thousand years. This is the line as the manuscripts give it, and the manuscripts were copied by people who did not always agree.';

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
    text: 'The Magi called the outer square of the board the wheel of the world. Its students draw careful diagrams, as the House of Lamps did. They believe that the forms made on the board follow the same order as the world outside it, and that a line which rings has found a true proportion.',
  },
  {
    name: 'Alchemy',
    concern: 'matter, the properties of stones, growth and transformation',
    text: 'The Magi called the middle square the wheel of matter. Its students live with their stones for years and note every change in them, as the School of the Serpent did. They believe that a stone can be cultivated, and that what it is matters as much as where it stands.',
  },
  {
    name: 'Spiritual inquiry',
    concern: 'music, instruments, relics, and what lies beyond ordinary perception',
    text: 'The Magi called the inner square the wheel of spirit. Its students listen as closely as they look, as the Order of the Ninth Gate did. They believe that the sound of the stones is not a side effect but the point, and that something, somewhere, is listening back.',
  },
];

export const TRADITIONS_NOTE = 'These are not schools one must choose between. The Magi taught all three as one, and most practitioners since have borrowed from all three. None has been shown to be right.';

export const INSTRUMENT_FLAVOR: Record<InstrumentId, string> = {
  astrolabe: 'Built for the board in the House of Lamps. Its outermost ring is engraved with the positions of nine unfamiliar stars.',
  carillon: 'Cast by the Order of the Ninth Gate. The bells are tuned to correspond with particular arrangements of the stones.',
  balance: 'The Serpent made the first, hoping to weigh things that have no weight, and the Lodge of Wheels made it again. The pans are never entirely still.',
  automaton: 'Built at the Lodge of Wheels. It counts your placements with great seriousness. No key for it has ever been found.',
  prism: 'Ground at the Lodge of Wheels. Light passed through it falls on the board in colors that were not in the light.',
  reckoner: 'The Magi counted the nights of the rite on it. Its beads have been moved so often that the numerals beneath them are worn smooth.',
};

export const BOARD_FLAVOR: Record<BoardId, string> = {
  classic: 'The board of the Magi: three squares joined at the middles of their sides. It is also the old board of merels, or nine men\'s morris, cut into cloister benches for centuries. In Shakespeare, Titania mourns that "the nine men\'s morris is fill\'d up with mud."',
  weaver: 'Several early manuscripts of the House of Lamps depict this arrangement with threads drawn between the stones.',
  nexus: 'Practitioners have long disagreed about the point at its center, and about what belongs there. The Order of the Ninth Gate left it empty.',
  labyrinth: 'Drawn at the Lodge of Wheels by someone who believed there was always another layer beneath the last.',
  ascetic: 'Many practitioners have devoted their entire studies to this modest arrangement. The Anchorite had nothing else.',
  fractured: 'It came down the mountain in two pieces and was never mended. Some of its owners preferred it that way.',
};

export const NATURE_FLAVOR: Record<IntrinsicId, string> = {
  stone: 'Ordinary, and none the worse for it. Most of the old discoveries were made with stones like this one, picked from a riverbed.',
  gold: 'A small medallion of gold sits in it like a seed. The School of the Serpent spent a lifetime trying to remove one, and another trying to make one.',
  ruby: 'Its luster deepens with use, a layer at a time. The Serpent said a pearl remembers every time it was fed.',
  ember: 'Even after its light has faded, a little warmth may be felt within it. The Magi said every ember is a crumb of the Nine Fires.',
  trickster: 'Two serpents are cut into the enamel. The one on the left was on the right a moment ago.',
  mirror: 'Practitioners disagree as to whether it reflects the properties of matter or merely imitates them. Kleon the Glassman, who made the first, would never say.',
  crown: 'It sits a little higher on the board than the others, or seems to. The Magi gave one to whoever led the rite that night.',
  void: 'No account of its manufacture has been found. The Lodge of Wheels weighed one and wrote down a number less than nothing.',
  eternal: 'Several surviving illustrations depict the same stone at different points in history. It is drawn in the margin of a page from every school, back to the Magi.',
  phantom: 'The felt remembers its weight for one more turn. Sister Agathe said she could hear it there.',
  moonstone: 'A pale light moves under its surface, like the moon behind thin cloud. Sister Agathe set one on her windowsill and said it was the only stone that listened back.',
  eclipse: 'Its face is dark, with a thin ring of light at the edge. The Magi saw the sun go dark like this on the last night of the rite, and the Shopkeeper sets it well away from his lamp.',
};

/** Inscriptions, cut with the Shopkeeper's punch dies. The School of the Serpent cut the first. */
export const INSCRIPTION_FLAVOR: Partial<Record<StoneType, string>> = {
  golden: 'The first mark the School of the Serpent cut. They called it the sun.',
  ruby: 'Its die is shaped like a seed. The Shopkeeper oils it once a week and will not say why.',
  mercury: 'A quick little mark. The Serpent called mercury the messenger, and its die is never where it was last put down.',
  crown: 'A crowned mark. The same sign was cut over the door of the temple on the High Hearth.',
  emerald: 'Green as the first leaves after a long winter. The Serpent cut it into stones they meant to grow.',
  sapphire: 'The blue of the sky over the mountain, just before the first star.',
  prism: 'Cut through to the light. The stone counts itself a little of everything.',
  amethyst: 'The Order of the Ninth Gate wore amethyst at the night office, against drowsiness and against forgetting.',
  onyx: 'A black mark in two strokes, from the Serpent\'s die for night.',
  quartz: 'A clear mark. Through it, the grain of the stone looks like a map of somewhere.',
  opal: 'Its colors change with the weather. It is brightest before a storm.',
  amber: 'A warm mark, like a lamp in a window late at night. The House of Lamps cut it into every stone it owned.',
  jasper: 'A red-brown mark. The masons of the High Hearth cut it into the first stone of the temple floor.',
  topaz: 'A golden mark. The Shopkeeper says it was the hardest of his dies to come by, and smiles.',
  obsidian: 'Volcanic glass, from the mountain of the Nine Fires. The die is older than the Serpent.',
  magnetic: 'Its die was cut from lodestone. The pins on the Shopkeeper\'s counter turn to face it when he takes it out.',
  unstable: 'A jagged mark, cut quickly. The Lodge of Wheels cut it into stones that were meant to be used once and swept away.',
};

/** Engravings, cut into the board's points with the Shopkeeper's stencils. The Order of the Ninth Gate cut the first. */
export const ENGRAVING_FLAVOR: Record<EngravingId, string> = {
  empowered: 'A plain deep cut. The Shopkeeper says it is the first stencil every practitioner wears out.',
  gilded: 'A little strongbox, cut into the point. The Serpent cut the same shape over the door of its treasury.',
  royal: 'A crown, cut shallow. The Order of the Ninth Gate cut it at the abbess\'s seat.',
  prismatic: 'Cut at an angle, so that the lamplight splits on the edge.',
  infusion: 'A cup, cut into the point. Something seeps into whatever stands in it.',
  momentum: 'A chevron, pointing the way the last stone came in.',
  foundation: 'A square cut, the shape of a cornerstone. The masons of the High Hearth laid the first.',
  discovery: 'An open eye, cut wherever a practitioner first saw something new.',
  conductor: 'A bell, cut small. The Order cut the same mark beneath its bell ropes, so that the sound would carry.',
  'amplifying-seal': 'A wave in three rising strokes, like a voice lifted in a stone chapel.',
  echo: 'Two rings, one inside the other. Speak over it and it answers a moment late, like the cloister of the Ninth Gate.',
  sanctuary: 'A little roof over the point. Whatever shelters under it is not taken away.',
  convergence: 'Lines cut toward the point from every side, like roads on a map drawn toward one city.',
  reservoir: 'A basin. Each mill leaves a little behind in it.',
  anchor: 'An anchor. Stones that stand on it are reluctant to leave.',
  lens: 'A ground-glass circle from the Lodge of Wheels. Heavy stones look heavier through it.',
  'chromatic-seal': 'Half the circle is cut deeper than the other half.',
  keystone: 'A ring of small cuts, like students drawn up around a fire.',
  palimpsest: 'Cut over an older engraving, which shows through. The House of Lamps scraped and reused its vellum the same way.',
  crucible: 'A little crucible, cut deep and darkened as if by heat. It is the Serpent\'s mark.',
  wormhole: 'Two small holes, cut on the same night. The Order of the Ninth Gate said a word spoken over one could be heard at the other.',
  'looking-glass': 'A disk of silvered glass, set flush with the point. In the Serpent\'s glass room, every point of the board had one.',
};

/** Auspices: small gilt marks that come and go by themselves, and are welcome. */
export const AUSPICE_FLAVOR: Record<AuspiceKind, string> = {
  tide: 'A gilt wave. It comes in with the evening and goes out with the morning.',
  lamp: 'A gilt flame. The Magi said these little marks are sparks of the Nine Fires that never quite went out.',
  purse: 'A gilt coin. Nobody puts it there, and nobody minds.',
  seed: 'A gilt seed, like the ones found between the floorboards in autumn.',
  current: 'A gilt arrow, pointing the way the river flows.',
  confluence: 'Two gilt streams that meet at the point and go on as one.',
};

/** The Shopkeeper's services, done at the counter while you wait. */
export const SERVICE_FLAVOR: Record<ServiceId, string> = {
  carve: 'He cuts a fresh stone at the counter and enamels it in the color you ask for. His hands know the work better than his eyes do.',
  cull: 'He wraps the stone in brown paper and puts it on the high shelf. By your next visit it is gone.',
  dye: 'Three pots of enamel stand on the counter: oxblood, lapis and verdigris.',
  replicate: 'He takes a cast in fine sand and pours the copy while you wait. Even the scratches come out.',
  polish: 'A felt wheel and a little rouge. The stone comes back warm.',
};

/**
 * One line for each relic, and never a rule. Common relics are things of the practice; uncommon ones
 * belong to a school; rare ones to a named practitioner; legendary ones to the Magi.
 */
export const RELIC_FLAVOR: Record<RelicId, string> = {
  ouroboros: 'The School of the Serpent drew this serpent around every board it owned. Its papers return to it whenever they speak of broken forms made whole.',
  'twin-crown': 'Cast in a single piece, though the two crowns were plainly made by different hands. Two masters of the Lodge of Wheels made it from either end and never spoke while they worked.',
  'architects-seal': 'A chart of the board from the House of Lamps, on which every line that rang was inked in as it rang. By morning the chart was mostly ink.',
  'opening-move': 'The first fire of each night was lit from it. The Magi said the first is the one the others remember.',
  traveler: 'A walking staff worn smooth at the grip. Its owner carried it from board to board, and the road carved along it has no end drawn.',
  brotherhood: 'Three figures of the Order of the Ninth Gate, arm in arm. The names beneath them have worn away.',
  communion: 'Three unlike shapes joined at a single point. The Order passed it from hand to hand at the night office, in silence.',
  'empty-throne': 'A carved seat from the High Hearth. Whoever sat in it has been carefully removed.',
  'merchants-coin': 'A small coin of the Serpent\'s city, worn smooth on both faces. It has been spent many times and always seems to come back.',
  'alchemists-eye': 'A glass eye from an alchemist\'s workroom. It is said to have watched a stone become something else.',
  hourglass: 'Joost the Clockmaker blew the glass himself, and the sand moves through it with remarkable slowness. He said it gave him a second evening every night.',
  'master-mason': 'A mason\'s mark, the same one found on the oldest boards. The masons of the High Hearth cut it first.',
  perpetuity: 'One of the lamps of the High Hearth. The Magi filled it once, and it has burned ever since without being tended.',
  amplifier: 'A small brass horn. Sister Agathe of the Ninth Gate could not hear her own voice, but through this she heard the stones a little nearer than anyone else did.',
  isolation: 'A square with a single point inside, drawn on the wall of a cell beside the Order\'s chapel. Whoever lived there played alone.',
  aftershock: 'Navid the Lampwright blew it for the House of Lamps. Struck once at dusk, it was still ringing when the lamps were lit.',
  'ouroboric-echo': 'A second serpent, smaller than the first. Hesper of the Serpent drew it inside the great one, and the School never drew one without the other again.',
  'the-hermit': 'A lantern, and no one carrying it.',
  'first-principles': 'A pair of compasses and three points: the first thing every student is taught to draw, in every school there has been.',
  'the-grand-design': 'Every known formation on a single sheet, drawn small so that they would all fit. Samira the Scribe drew it in the House of Lamps, by one lamp, in one night.',
  'the-ninth-bell': 'Brother Ivo cast it for the Order of the Ninth Gate, to ring once at the end of the night office. It has never been heard to ring twice in one night.',
  'the-rosetta-stone': 'The same instruction, written three ways. Bahar of the Tongues cut it for the House of Lamps, and students who read all three are said to learn twice as quickly.',
  'the-second-draft': 'A page from the House of Lamps with one line struck through and written again beneath it. The second line is better.',
  'crown-of-rings': 'Each ring was added by a different owner, one in every school since Ostanes. None of them ever removed one.',
  'threefold-pact': 'Three colors set at the corners of one triangle, each corner bracing the other two. The Serpent sealed its agreements with it.',
  'the-changeling': 'It was found in one school\'s cabinet in place of another piece. Neither school asked for theirs back.',
  'the-keystone': 'Neither half of the arch was built to meet the other. A mason of the Ninth Gate cut it afterward, to fit them both.',
  'the-tripod': 'The Serpent set its crucibles on it. It stands level on any floor. A fourth leg was made for it once, and it rocked.',
  'the-menagerie': 'A small enclosure for stones of every nature, from the Serpent\'s workroom. They are said to get along.',
  'the-unremarkable': 'A plain gray stone in a velvet box. Its owners have always insisted it was the best of them.',
  'second-life': 'An ember carried home in cupped hands. It was not finished yet.',
  'hall-of-mirrors': 'Kleon the Glassman lined a room of the Serpent\'s house with mirrors. Look into it long enough and you will see something that was never in front of it.',
  'gilded-lineage': 'Gold from the Serpent\'s workrooms. Each generation of it remembers the one before, and the family resemblance is strong.',
  redoubled: 'Hesper the Red fed this pearl on scraps of the rite for forty years. It has grown twice since it was set, and the setting has been let out twice.',
  apprentice: 'The first lesson is a straight line. So is the last.',
  historian: 'Six daybooks from the House of Lamps, each beginning with the same date.',
  scavenger: 'A bird\'s nest from the eaves of the House of Lamps, lined with torn drafts.',
  'ashes-to-ashes': 'Each name is crossed out in charcoal, made from the ashes of an old fire.',
  butcher: 'A cleaver from the Serpent\'s kitchens, where no scrap of anything went to waste.',
  miser: 'A purse with its clasp worn smooth and its lining untouched. It belonged to a student of the Ninth Gate who took the vow of poverty and found it easy.',
  'crimson-harvest': 'The orchard yields three garnets each autumn.',
  'blue-moon': 'A star chart from the House of Lamps, with a second full moon inked into one month.',
  'emerald-ledger': 'A ledger bound in green leather. The book balances in spring.',
  understudy: 'Two masks hang from a single hook. The Lodge of Wheels put on a play every midwinter.',
  'haunted-ground': 'Three footsteps sounded after the door closed. Sister Agathe heard them through her horn and wrote down where they stopped.',
  furnace: 'The Serpent fired its stones in this kiln. It gives back what the fire took.',
  'royal-blood': 'Two halves of a pearl, cut apart in the Serpent\'s workroom. They were once a single jewel, and they have not forgotten.',
  'kings-decree': 'A king climbed the mountain to ask the Magi a question, and left this behind. His authority extends one seat beyond the throne.',
  'looking-glass': 'One face has aged. The other has grown. It hung in the Serpent\'s glass room.',
  'common-man': 'Five neighbors brought a chair for the sixth.',
  ferryman: 'A copper coin buys passage to the far shore. Ostanes paid it to cross the river into Egypt, and the ferryman never spent it.',
  'secret-passage': 'A map of the Order\'s cloister, folded exactly in half. Where the folds meet there is a door no one drew.',
  'shopkeepers-favor': 'A bent key from the Shopkeeper\'s counter. He never asks for it back.',
  'last-rites': 'The final page of the Magi\'s rite is stitched to the first. They meant to begin again the next night, and the next night never came.',
  'glass-house': 'Ottilie Brandt ground every pane of it at the Lodge of Wheels. A hairline fracture runs from the roof to the latch.',
  survivor: 'A tally stick with a single notch, cut deep on the last night of a hard rite.',
  'event-horizon': 'A drawer from the Lodge of Wheels. No one has yet found the bottom of it, and Joost lost three rulers trying.',
  'fools-gold': 'Every apprentice of the Serpent was fooled by it once. It still rings like the real thing.',
  'compound-interest': 'A purse from the Lodge of Wheels, where even the ink drew interest.',
  ransom: 'The empty seat was worth a small fortune.',
  bookends: 'A matched pair from the House of Lamps. They stand at either end of the unruly volume.',
  crossroads: 'Four paths meet under the worn brass stud.',
  'outer-watch': 'A sentry walks the outer square at dusk.',
  spindle: 'The thread goes straight through three layers of felt.',
  'corner-shop': 'A stall on the corner of a market street, with an awning over each bend in the road.',
  'night-shift': 'Oil from the House of Lamps, where the best work was done after midnight.',
  'first-light': 'Two coins shine through the shutters.',
  'steady-hand': 'The mason lays one brick upon another.',
  courier: 'The message arrives folded into a bird.',
  'empty-sleeve': 'He turns out his cuffs for the audience.',
  'three-pockets': 'One pocket for each dye.',
  'scarlet-seal': 'The wax is red. The letter is written in blue.',
  'indigo-seal': 'Blue wax on a leaf of green paper.',
  'jade-seal': 'Green wax over a red signature.',
  chalk: 'The dust settles in shallow scratches.',
  mortar: 'Even a small wall needs a good joint.',
  'low-tide': 'Two boats lie on the sand.',
  'penny-pincher': 'The Order of the Ninth Gate owned nothing else, and played no worse for it.',
  foundling: 'A stranger takes the vacant chair.',
  'scrap-metal': 'The filings are weighed on their own scale.',
  tollbook: 'Each gilt mark has a numbered receipt.',
  'pocket-watch': 'A watch from the Lodge of Wheels. It runs faster on an empty purse.',
  'tax-rebate': 'The Order gave a tenth of everything to the poor, and the poor, now and then, gave some of it back.',
  whetstone: 'A smooth groove runs the length of it.',
  satchel: 'A student\'s satchel from the House of Lamps. A hidden seam yields another pocket.',
  pilgrim: 'A badge from the road to the Ninth Gate. Each mile is counted only once.',
  rainbow: 'A drop of glass from the Lodge of Wheels. It shows every hue.',
  painter: 'A brush from the painting room of the House of Lamps. There is always paint left on it.',
  'borrowed-time': 'Tomorrow has sent its bill.',
  springboard: 'A long pole, bowed at the middle. It remembers the weight of a jump.',
  undertome: 'A book from the lowest shelf of the House of Lamps. A missing name appears in its margin.',
  offering: 'An empty plinth from the Order\'s chapel. It gives back time.',
  appraiser: 'A velvet tray from under the Shopkeeper\'s counter. He brings it out for the best pieces.',
  backstage: 'A narrow stair leads behind the curtain of the Lodge\'s midwinter play.',
  'rain-check': 'A brass token, good until morning. The House of Lamps gave them to scribes who finished early.',
  yardstick: 'He measures from the shorter end.',
  bellows: 'Bellows from the Serpent\'s furnace. The ashes breathe again.',
  counterweight: 'A weight from the Serpent\'s balance. The scale tips toward the smallest.',
  sundial: 'A sundial from the cloister of the Ninth Gate. The cuts on its face catch the morning sun.',
  needle: 'A needle on a silk thread. It points to where you were.',
  vault: 'A strongbox from the Lodge of Wheels. A second lock guards the interest.',
  gambler: 'A loaded die still has six faces. Kallias of the Serpent won a house with it, and lost the house the same night.',
  smuggler: 'A parcel arrives without a return address. Inside is something from a school that closed long ago.',
  'revolving-door': 'The gate of the Lodge of Wheels turned on a pin and let one traveler through at a time, in whichever direction they liked.',
  'double-or-nothing': 'A wager written on the back of a page from the House of Lamps. The house accepts an empty purse.',
  architect: 'The last joint completes the arch. The architect of the Ninth Gate\'s cloister cut every point of it herself.',
  cabinet: 'The cabinet of curios from the High Hearth. Every drawer has a false bottom. The youngest of the Magi carried it down the mountain on his back.',
  timekeeper: 'A clock with one hand, which marks the centuries. It was already ticking when the Magi found it.',
  colorblind: 'In her last years Roshan the Eldest went blind, and played by touch through this veil. One color vanishes behind it.',
  'devils-contract': 'Each of the Magi swore to carry no more than nine stones and to give the rest away. Three broke the vow, and their names are scratched from the roll.',
  'sleight-of-hand': 'A pair of gloves, both left. Kallias of the Serpent insisted they were a matched pair.',
  'spirit-lantern': 'By its pale flame the empty seats are seldom empty. Sister Agathe lit it on the nights she could not sleep.',
  'the-last-word': 'A quill reserved for endings. Roshan wrote the last words of the rite with it, and when it writes, the whole page is read aloud again.',
  'the-inheritance': 'A key handed down from the finest stone in the house to the newest one. Demetria the Gilder left it to an apprentice she never met.',
  'the-collectors-eye': 'A glass for counting the marks on a stone, from the Serpent\'s workroom. It has never lost count.',
  'the-unadorned': 'A plain frame with nothing in it. It was made that way on purpose.',
  'the-single-cut': 'One clean stroke, made with great care, and then the chisel was put away.',
  'the-lapidary': 'A cutter\'s loupe from the Serpent\'s workroom. Stones that pass beneath it come away a little heavier than they went in.',
  'the-prodigy': 'Every workroom has one stone the others are measured against. Hesper\'s was this one, and she would not sell it.',
  'sympathetic-cut': 'Two marks cut to the same pattern. When one is struck, the other answers.',
  'chromatic-bridge': 'A footbridge in the garden of the House of Lamps, painted one color on each bank. Navid swore that sound carried across it better than it should.',
  'ancient-foundation': 'A step from the temple on the High Hearth, worn hollow by the Magi. Stones that rest on it gather something over time.',
  'the-junction': 'A stone where several roads meet. Anyone arriving is greeted by everyone already there.',
  'the-chisel': 'A mason\'s chisel from the Ninth Gate, resharpened many times. Every board it has touched still bears its marks.',
  'the-long-road': 'A map of the road Ostanes walked west, on a strip long enough to be rolled. No one has unrolled all of it.',
  'harmonic-crown': 'Brother Ivo cast this crown from bell metal. It hums when two lines are finished at once, and it is quiet the rest of the time.',
  'the-returning-note': 'A note sent down the line comes back a little later and is heard once more. The Magi sang it from the High Hearth, and some say it is still coming back.',
  'the-collector': 'A cabinet with a drawer for each nature of stone, from the Serpent\'s workroom. The empty drawers are labeled too.',
  'crownless-fortune': 'A full purse with no crest on it. Demetria the Gilder carried it, and preferred not to say whose it had been.',
  'the-bargain': 'A tag in the Shopkeeper\'s hand, good for one small kindness each visit. He wrote the first of them for Ostanes.',
  'small-fortune': 'A small coin stamped with nine points. Each of the Magi carried one, and owned little else.',
  'the-hoarder': 'A heap of stones arranged with great care. Their owner knew each of them by name.',
  'the-dividend': 'A silver coin cut into eight pieces, as the Lodge of Wheels paid its apprentices. Joost always set one piece aside for later.',
  'the-mint': 'A die for striking coins, with three small colored stars on its face.',
  trinity: 'Three rings, each a different color, joined so that none of them can be taken away. The Magi wore them for the three wheels.',
  monochrome: 'A stone painted in a single color, with great patience, many times over.',
  'the-wild-court': 'Two jesters at court, each dressed as the other. Kallias of the Serpent painted them, and the court never minded.',
  'the-pendulum': 'It swings one way, then the other, and seems happiest at the turn. It hung in the stairwell of the Lodge of Wheels.',
  'the-accompanist': 'A little lyre, always in tune. Brother Ivo would play along with anyone, and with any device.',
  'the-unplayed': 'Some stones are worth more while they are still in the hand.',
  'the-colorless-crown': 'A crown set with a clear prism that Ottilie Brandt ground. It belonged to no house and suited all of them.',
  'the-wastebasket': 'Woven from reed. Whatever is thrown into it lands more gently than expected.',
  'the-pawnbroker': 'Three spheres that once hung above a stall in the Serpent\'s city. It bought carved stones and asked few questions.',
  'the-kaleidoscope': 'Ottilie Brandt made it from the offcuts of the Prism. Turned slowly, it shows the same three colors in an order no one has seen before.',
  'the-curator': 'A librarian\'s frame from the House of Lamps. Its owner looked at two pieces in the light before choosing either.',
  'the-limners-brush': 'An illuminator\'s brush from the House of Lamps. The color on its tip has never been named. Samira painted the initials with it.',
  'the-phoenix': 'Cast in a gilt that warms in the hand. The Magi called it "the returning", and said it was the one thing the Nine Fires could not burn.',
  'the-inkwell': 'It has never been refilled, and it has never run dry.',
  'the-undertaker': 'A small iron spade from the Order of the Ninth Gate. It was used to lay stones to rest, never to bury them.',
  'the-chromatic-funeral': 'When the House of Lamps closed, its last scribes wore three colors, one for each thing that had passed. The urn bears all three.',
  'the-tallow-candle': 'A short candle of tallow from the House of Lamps, for nights when the oil ran out. It smokes a little, and it has never once gone out early.',
  'the-copper-nail': 'A copper nail from the Lodge of Wheels, driven through two beams at once. It is still bright where the hammer struck.',
  'the-overflowing-chalice': 'A pewter cup from the Serpent\'s table, filled to the brim for each student who finished the rite. The table it stood on has been stained ever since.',
  'the-ashen-coin': 'A coin raked from the ashes of an old fire. The face on it is gone, and the coin is warmer for it.',
  'the-worn-sandal': 'The sole is thin where the heel struck. Its owner walked the cloister of the Ninth Gate every evening for years.',
  'the-wax-seal': 'A thin bone knife from the House of Lamps, for opening letters without breaking the wax. The scribes opened a great many.',
  'the-unfinished-work': 'A carving left half out of its block in the mason yard of the Ninth Gate. Its maker went to fetch a finer chisel and did not come back.',
  'the-copper-crucible': 'From a shelf in the Serpent\'s workroom. Copper turns green in it, then gold, then copper again, and nobody is sure which came first.',
  'the-cartographer': 'A map of the road west, drawn for the House of Lamps, its edges still blank. The mapmaker said the rest of the world would not sit still for him.',
  'the-open-book': 'A register from the House of Lamps, open at the same page for years. The page has changed more than once.',
  'the-silver-purse': 'Fine silver thread and a clasp that never sticks. A student of the Ninth Gate carried it to the night office every evening and never spent from it.',
  'the-broken-circle': 'A ring of bronze with one link missing. The missing link has turned up in three different schools.',
  'the-retort': 'A glass vessel with a long bent neck, from the Serpent\'s workroom. Whatever goes into it comes back out a little changed.',
  'the-wandering-sigil': 'A mark first cut into a bench in the cloister of the Ninth Gate. Each student since has found it somewhere else.',
  'the-second-sun': 'Navid the Lampwright wrote that he saw the sun rise twice over the House of Lamps on one morning. He wrote nothing else that week.',
  'the-black-key': 'Iron, blackened by handling. Brother Ivo wore it on his belt, and it fit every lock at the Ninth Gate but one.',
  'the-chromatic-testament': 'Three accounts of one evening in three inks, signed by Bahar of the Tongues. They differ in every particular, and she swore to all three.',
  'the-self-cutting-burin': 'An engraver\'s tool from the bench where the Order of the Ninth Gate cut its first engravings. It is always sharp, and each morning it lies somewhere else on the bench.',
  'the-lodestone': 'A dark stone that Ostanes carried west in his sleeve. It turns slowly to the north, and small things on the table drift toward it.',
  'the-palimpsest': 'A leaf from one of the nine manuscripts of the House of Lamps, scraped and written over many times. Every old line still shows faintly beneath the new.',
  'the-procession': 'Two small figures carved one behind the other. The Anchorite counted them every morning for a year and wrote each time that they had moved.',
  'the-sacrificial-altar': 'A low slab of granite from the Serpent\'s workroom, with a shallow groove worn across it. Hesper cut her name into one corner.',
  'the-unclosed-door': 'The last door of the Order of the Ninth Gate, hung to swing both ways. They named themselves for the gate past the ninth night, and this is as near as they came.',
  'the-invisible-thread': 'The Magi believed each of the Nine Fires could see every other, however far apart they burned. Roshan said the board hears all its lines at once.',
  'the-living-board': 'A board of green wood that has put out shoots along its lines. It was cut from a tree that grew in the ashes of the High Hearth, and it still leans toward the east.',
  'the-empty-seat': 'At the High Hearth one seat was always left empty, for the student who had not arrived yet. Every school since has done the same.',
  'the-alchemical-marriage': 'Three metals, wed in one vessel by the Magi before the Serpent was born. Each came out carrying something of the other two, as three notes do in one chord.',
  'the-inverted-world': 'A drawing of the High Hearth that shows the same mountain whichever way up you turn it. Roshan said that is how the stars see it.',
  'the-crooked-rule': 'A rule bent at the middle. Roshan measured the corners of the first board with it, and found them true.',
  'the-great-transmutation': 'The oldest aim of the practice, set down by the Magi in a single sentence no two readers translate alike. The Serpent took it to mean that a stone can become whatever it stands beside.',
};

/** The close of an Attempt that reached the end of the Ninth Measure. */
export const VICTORY = {
  title: 'The Ninth Is Complete',
  lines: [
    'You have completed an Attempt of Ninefold.',
    'Somewhere very old, a fire that has burned low for three thousand years stands up a little straighter. Up the stair, the Shopkeeper\'s lamp burns brighter.',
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
    'The fires will be lit again tomorrow.',
  ],
};

/** Said once, when an Attempt goes on past the Ninth Measure. */
export const BEYOND = {
  title: 'Beyond the Ninth',
  line: 'The manuscripts end here. Your studies need not.',
};
