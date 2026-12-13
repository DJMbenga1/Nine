import type { AuspiceKind, BoardId, EngravingId, InstrumentId, IntrinsicId, RelicId, ServiceId, StoneType } from './game/types';

/**
 * The world of Ninefold, in the few words the game says about it.
 *
 * Writing rules (see STYLE.md): sincere, plain, never sarcastic. Flavor never
 * states or implies a rule; the mechanical text beside it does that. Not
 * everything needs a story, and the deeper nature of the practice stays open.
 *
 * The world is Wrenhaven's: a harbor town on the New England coast, in the
 * autumn of 1892. docs/lore.md is the canon, and says how much each kind of
 * line may tell: the rarer or deeper the thing, the more of the world it shows.
 */

/** The canonical opening, shown before a first Attempt and printed in the Codex. */
export const OPENING: readonly string[] = [
  'Ninefold is an ancient practice through which man has sought to understand the nature of the world, the properties of matter, and the existence of the spirit.',
  'Its origins are unknown.',
  'For centuries, practitioners have arranged stones into geometrical forms, recording the peculiar phenomena that arise from their arrangements. Many have devoted their lives to the study of a single board or device.',
  'There is much disagreement concerning the proper method of practice. Music, relics, inscriptions, and the composition of the stones themselves have all been the subjects of extensive study.',
  'Much remains undiscovered.',
  'You have taken the ground-floor room of a narrow house on Candle Street, in the harbor town of Wrenhaven. Upstairs is a shop of curiosities. The practice is older than the town.',
  'You have taken up the practice of Ninefold.',
  'Prepare your board, choose your device, and begin your first Attempt.',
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
    text: 'Its students draw careful diagrams. They believe that the forms made on the board follow the same order as the world outside it, and that a line which rings has found a true proportion. Their word is order.',
  },
  {
    name: 'Alchemy',
    concern: 'matter, the properties of stones, growth and transformation',
    text: 'Its students live with their stones for years and note every change in them. They believe that a stone can be cultivated, as a library cultivates its shelves, and that what it is matters as much as where it stands. Their word is shelf.',
  },
  {
    name: 'Spiritual inquiry',
    concern: 'music, instruments, relics, and what lies beyond ordinary perception',
    text: 'Its students listen as closely as they look. They believe that the sound of the stones is not a side effect but the point, and that something, somewhere, is listening back. Their word is breath.',
  },
];

export const TRADITIONS_NOTE = 'These are not schools one must choose between. Most practitioners have borrowed from all three, and none has been shown to be right. The three words are scratched beneath the nine letters, B to K, of a copy of Ramon Llull\'s Art in the Wrenhaven library. Nobody knows whose hand scratched them.';

export const INSTRUMENT_FLAVOR: Record<InstrumentId, string> = {
  astrolabe: 'Its outermost ring is engraved with the positions of nine unfamiliar stars. None of them has ever risen over Wrenhaven harbor.',
  carillon: 'The bells are tuned to correspond with particular arrangements of the stones. On a still night they answer the chapel bell.',
  balance: 'Its maker hoped to weigh things that have no weight. The pans are never entirely still.',
  automaton: 'It counts your placements with great seriousness. No key for it has ever been found.',
  prism: 'Light passed through it falls on the board in colors that were not in the light.',
  reckoner: 'It came from a counting house on Water Street. Its beads have been moved so often that the numerals beneath them are worn smooth.',
};

export const BOARD_FLAVOR: Record<BoardId, string> = {
  classic: 'The old board of merels, or nine men\'s morris, cut into church steps and cloister benches for centuries. In Shakespeare, Titania mourns that "the nine men\'s morris is fill\'d up with mud."',
  weaver: 'Several early manuscripts depict this arrangement with threads drawn between the stones.',
  nexus: 'Practitioners have long disagreed about the point at its center, and about what belongs there.',
  labyrinth: 'Drawn by someone who believed there was always another layer beneath the last.',
  ascetic: 'Many practitioners have devoted their entire studies to this modest arrangement.',
  fractured: 'It broke long ago and was never mended. Some of its owners preferred it that way.',
};

export const NATURE_FLAVOR: Record<IntrinsicId, string> = {
  stone: 'Ordinary, and none the worse for it. Most of the old discoveries were made with stones like this one, picked up on the shingle below the sea-wall.',
  gold: 'A small medallion of gold sits in it like a seed. No one has managed to remove one, though the Marrows once paid a jeweler to try.',
  ruby: 'Its color deepens with use, and a little more each time the tide comes in.',
  ember: 'Even after its light has faded, a little warmth may be felt within it. The keepers carried them in their pockets on winter nights at the well.',
  trickster: 'Two serpents are cut into the enamel. The one on the left was on the right a moment ago.',
  mirror: 'Practitioners disagree as to whether it reflects the properties of matter or merely imitates them. Tobias Vane wrote, in 1823, that it shows the wrong side of things.',
  crown: 'It sits a little higher on the board than the others, or seems to. Josiah Wrenn, who founded the town in 1733, owned one and never played it.',
  void: 'No account of its manufacture has been found. Obadiah Marrow listed it in his catalogue under the word NETH, and wrote nothing beside it.',
  eternal: 'Several surviving illustrations depict the same stone at different points in history. It was already old in 1632, when Simeon Ash first sang to the Sleeper.',
  phantom: 'The felt remembers its weight for one more turn. The keepers said the Sleeper dreams Wrenhaven the same way, a moment after it is gone.',
};

/** Inscriptions, cut with the Shopkeeper's punch dies. */
export const INSCRIPTION_FLAVOR: Partial<Record<StoneType, string>> = {
  golden: 'The die came up from the harbor in a diver\'s net, still bright.',
  ruby: 'Its die is shaped like a seed. The Shopkeeper oils it once a week and will not say why.',
  mercury: 'A quick little mark, struck from the face of a ship\'s compass that never pointed the same way twice.',
  crown: 'A crowned mark, from a die that once marked the Marrow house silver.',
  emerald: 'Green as the ice on the Ice Company\'s pond in January.',
  sapphire: 'The blue of deep water off the point, where the cannery boats will not anchor.',
  prism: 'Cut through to the light. The stone counts itself a little of everything.',
  amethyst: 'The keepers wore amethyst at the well, against drowsiness and against forgetting.',
  onyx: 'A black mark in two strokes. The mourning jewelers on Mercy Street use the same die.',
  quartz: 'A clear mark. Through it, the grain of the stone looks like a chart of the harbor.',
  opal: 'Its colors change with the weather. It is brightest before a storm.',
  amber: 'A warm mark, like a lamp in a window on Candle Street after dark.',
  jasper: 'A red-brown mark. The masons on the cape cut it into the first stone of every wall.',
  topaz: 'A golden mark. The Shopkeeper says it was the hardest of his dies to come by, and smiles.',
  obsidian: 'Volcanic glass, which has no business on the New England coast. Nobody knows how the die came to Wrenhaven.',
};

/** Engravings, cut into the board's points with the Shopkeeper's stencils. */
export const ENGRAVING_FLAVOR: Record<EngravingId, string> = {
  empowered: 'A plain deep cut. The Shopkeeper says it is the first stencil every practitioner wears out.',
  gilded: 'A little strongbox, cut into the point. The Marrows had the same shape carved over the library\'s counting room.',
  royal: 'A crown, cut shallow. The keepers set a chair like this beside the well, for whoever was listening that night.',
  prismatic: 'Cut at an angle, so that the lamplight splits on the edge.',
  infusion: 'A cup, cut into the point. Something seeps into whatever stands in it.',
  momentum: 'A chevron, pointing the way the last stone came in.',
  foundation: 'A square cut, the shape of a cornerstone.',
  discovery: 'An open eye, cut wherever a practitioner first saw something new.',
  conductor: 'A bell, cut small. The keepers cut the same mark into the curb of the well, so that the sound would carry.',
  'amplifying-seal': 'A wave in three rising strokes. The tide comes in like this.',
  echo: 'Two rings, one inside the other. Speak over it and it answers a moment late, like the well behind the chapel.',
  sanctuary: 'A little roof over the point. Whatever shelters under it is not taken away.',
  convergence: 'Lines cut toward the point from every side, like footpaths worn across the green.',
  reservoir: 'A basin. Each mill leaves a little behind in it.',
  anchor: 'An anchor from the quay. Stones that stand on it are reluctant to leave.',
  lens: 'A ground-glass circle. Heavy stones look heavier through it.',
  'chromatic-seal': 'Half the circle is cut deeper than the other half.',
  keystone: 'A ring of small cuts, like chairs drawn up around a stove.',
  palimpsest: 'Cut over an older engraving, which shows through. The library\'s Bindery scraped and reused its vellum the same way.',
  crucible: 'A little crucible, cut deep and darkened as if by heat.',
};

/** Auspices: small gilt marks that come and go by themselves, and are welcome. */
export const AUSPICE_FLAVOR: Record<AuspiceKind, string> = {
  tide: 'A gilt wave. It comes in with the evening and goes out with the morning.',
  lamp: 'A gilt flame, like a lamp left in a window for someone expected home.',
  purse: 'A gilt coin. Nobody puts it there, and nobody minds.',
  seed: 'A gilt seed, like the ones found between the floorboards in autumn.',
  current: 'A gilt arrow, pointing the way the current sets past the harbor mouth.',
  confluence: 'Two gilt streams that meet at the point and go on as one.',
};

/** The Shopkeeper's services, done at the counter while you wait. */
export const SERVICE_FLAVOR: Record<ServiceId, string> = {
  carve: 'He cuts a fresh stone at the counter and enamels it in the color you ask for.',
  cull: 'He wraps the stone in brown paper and puts it on the high shelf. By your next visit it is gone.',
  dye: 'Three pots of enamel stand on the counter: oxblood, lapis and verdigris.',
  replicate: 'He takes a cast in fine sand and pours the copy while you wait. Even the scratches come out.',
  polish: 'A felt wheel and a little rouge. The stone comes back warm.',
};

export const RELIC_FLAVOR: Record<RelicId, string> = {
  ouroboros: 'A serpent swallowing its tail. The same serpent is stamped on the spines of the library\'s oldest ledgers, the ones that are never finished.',
  'twin-crown': 'A tuning fork from the chapel organ loft, scratched 1733 on the stem. Strike one prong and the other sounds.',
  'architects-seal': 'The plan of the town library, signed by its builder. One small circle is drawn under the floor and labeled "well".',
  'opening-move': 'From the schoolhouse on Water Street. The schoolmistress rang it once each morning, and the first lesson began on the stroke.',
  traveler: 'A pedlar\'s staff from the Boston road, worn pale where the hand goes. The road carved on its handle has no end.',
  brotherhood: 'Three keepers, arm in arm, on a medal struck for the chapel. The names beneath them have worn away.',
  communion: 'Three unlike shapes joined at a single point. The keepers of the Quiet Tide wore it on a cord, under the collar.',
  'empty-throne': 'Josiah Wrenn\'s chair from the chapel, carved in fine detail. The figure on its back has been carefully cut away, and under the seat the word OMMAR is cut.',
  'merchants-coin': 'A chandler\'s token, worn smooth on both faces. It has been spent all over Wrenhaven and always finds its way back to the counter.',
  'alchemists-eye': 'The odd card from a euchre deck in the back room of the cannery. Nobody at the table agrees which suit it belongs to.',
  hourglass: 'Its sand falls with remarkable slowness. Obadiah Marrow timed a whole volume by it: Eleven Years, the Diary of One Breath.',
  'master-mason': 'A mason\'s mark from the granite works on the cape. The same mark is cut into the oldest boards in town.',
  perpetuity: 'A lullaby written out with no last bar, so that it can be sung until the Sleeper no longer stirs.',
  amplifier: 'A brass ear trumpet that belonged to Tobias Vane, keeper in 1823. Near the board, the stones sound a little nearer.',
  isolation: 'An empty square with a single point inside. The keepers drew the well this way: a place to stand apart and listen.',
  aftershock: 'A conch with HESTER COLE 1777 cut into the lip. Put to your ear after a long cascade, it is still ringing.',
  'ouroboric-echo': 'A second serpent, smaller than the first. It is never found far from it.',
  'the-hermit': 'A lantern on the sea-wall, and no one carrying it.',
  'first-principles': 'A child\'s copybook from the school on Water Street. Every page is three dots joined by a straight line, each page a little steadier.',
  'the-grand-design': 'Every known formation on one sheet, drawn small so that they would all fit. It was torn from one of the forty-one volumes, and no one can say which.',
  'the-ninth-bell': 'Cast for the chapel in 1733, to ring once at the end of a long evening. It has never been heard to ring twice in one night.',
  'the-rosetta-stone': 'A slate with the same instruction written three ways. Two are English and Latin. The third is the Undertongue, and no one has read it.',
  'the-second-draft': 'A proof sheet from the library\'s Bindery, with one line struck through and set again beneath it. The second line is better.',
  'crown-of-rings': 'A ring of rings. Each keeper added one, and none of them ever removed one. The oldest is engraved M. TOLL 1694.',
  'threefold-pact': 'Three colors at the corners of one triangle, each bracing the other two. It was found in the chapel\'s poor box, wrapped in a hymn sheet.',
  'the-changeling': 'It was found in the Marrow house in place of another piece. Neither family has asked for theirs back.',
  'the-keystone': 'From the arch over the library door, 1801. Neither half was built to meet the other. The keystone was cut afterward, to fit them both.',
  'the-tripod': 'The surveyor\'s tripod that laid out the library grounds. It stands level on any floor. A fourth leg was made for it once, and it rocked.',
  'the-menagerie': 'A handbill for a traveling menagerie that pitched on the green one summer. Every creature on it is different, and none of them is a horse.',
  'the-unremarkable': 'A plain gray stone in a velvet box. Its owners have always insisted it was the best of them.',
  'second-life': 'A copper warming pan from the Marrow house. The coals go in at bedtime and are still alight at breakfast.',
  'hall-of-mirrors': 'A tall pier glass from a house on Mercy Street. Look into it long enough and you will see a light that was never in front of it. The frame is cut with the word QOR.',
  'gilded-lineage': 'A gilt locket handed down in the Marrow family. Each generation of gold remembers the one before.',
  redoubled: 'Ada Marrow\'s ring. The ruby has grown twice since it was set, and the setting was let out twice: once in 1870, once in 1881.',
  apprentice: 'A boxwood straightedge from a joiner\'s shop on Ropewalk Lane. The first lesson is a straight line. So is the last.',
  historian: 'Six daybooks from the library, each beginning with the same date.',
  scavenger: 'A gull\'s nest from Gull Row, lined with lost receipts.',
  'ashes-to-ashes': 'A stub of charcoal from the library\'s lower stacks, used to strike names from a list. It is worn almost to nothing.',
  butcher: 'From the cutting tables at the cannery on the point. Nothing that comes in on the boats goes to waste.',
  miser: 'The clasp is worn smooth. The lining is untouched.',
  'crimson-harvest': 'A wooden scoop from the cranberry bogs behind the harbor. Each autumn it comes up red.',
  'blue-moon': 'A tide chart of the harbor with three high waters and no ebb. Someone has written "in, in, in" down the margin.',
  'emerald-ledger': 'A greengrocer\'s account book from Water Street. The book balances in spring.',
  understudy: 'Two masks from the hall on Water Street, hung from a single hook.',
  'haunted-ground': 'The third stair from a house on Candle Street, taken up when the stair was mended in 1859. It still creaks a while after anyone has passed.',
  furnace: 'A firebrick from the kiln at the brickyard. The kiln gives back what the fire took.',
  'royal-blood': 'A pair of ruby earrings from the Marrow house. They were once a single jewel.',
  'kings-decree': 'The town\'s charter of 1733, under the seal of King George. His authority extends one seat beyond the throne.',
  'looking-glass': 'One face has aged. The other has grown.',
  'common-man': 'Five neighbors on Tallow Court brought a chair for the sixth.',
  ferryman: 'An oar from the Kingsport ferry. A copper penny buys passage to the far shore.',
  'secret-passage': 'A map of Wrenhaven folded exactly in half. Along the fold, two streets a mile apart touch.',
  'shopkeepers-favor': 'A bent key. He never asks for it back.',
  'last-rites': 'The final leaf of the song, stitched to the first and marked D.C. When its ninth measure ends, the Sleeper hears it begin again.',
  'glass-house': 'A glass dome from a parlor on Mercy Street, over a spray of wax flowers. A hairline crack runs from the knob to the rim.',
  survivor: 'A tally stick with a single notch, cut deep.',
  'event-horizon': 'A bucket from the well behind the chapel. The rope was let out to its end, and no one heard it touch water. The word NETH is cut on the handle.',
  'fools-gold': 'A lump of pyrite from the window of the pawnshop on Water Street. The pawnbroker likes the sound it makes.',
  'compound-interest': 'A passbook from the savings bank on Water Street. Even the ink draws interest.',
  ransom: 'The rag-picker\'s brass scale from Gull Row. He pays fairly for whatever people have finished with.',
  bookends: 'A matched pair in granite from the cape. Between them the unruly volume stands upright.',
  crossroads: 'The signpost where four roads meet at the top of the green. Each arm points somewhere different, and all of them are right.',
  'outer-watch': 'The night watchman\'s rattle. He walks the sea-wall at dusk and counts the moorings twice.',
  spindle: 'From the works on Ropewalk Lane. The thread goes straight through three layers of felt.',
  'corner-shop': 'The cash drawer from the shop where Gull Row bends toward the harbor. There is an awning over each bend in that road.',
  'night-shift': 'A lantern from the cannery on the point. It burns long past closing time.',
  'first-light': 'The first coin a shop on Water Street takes each morning is its handsel, and it is never spent. This one has been taken first for forty years.',
  'steady-hand': 'A bricklayer\'s trowel, its edge worn true. The mason lays one brick upon another.',
  courier: 'The horn of the Boston mail coach, blown at the top of the hill so that Wrenhaven has its letters ready to answer.',
  'empty-sleeve': 'From a conjurer who played the hall on Water Street. He turns out his cuffs for the audience.',
  'three-pockets': 'A dyer\'s apron, with one pocket for each dye.',
  'scarlet-seal': 'The wax is red. The letter is written in blue.',
  'indigo-seal': 'Blue wax on a leaf of green paper.',
  'jade-seal': 'Green wax over a red signature.',
  chalk: 'A stub of carver\'s chalk. The dust settles in shallow scratches.',
  mortar: 'A hod from the men mending the sea-wall. Even a small wall needs a good joint.',
  'low-tide': 'At low water two boats lie on the sand below the quay.',
  'penny-pincher': 'A coin clipped thin enough to see through.',
  foundling: 'A brass token stamped with half a heart. Someone, somewhere in Wrenhaven, has the other half.',
  'scrap-metal': 'A tinker\'s tin of filings. They are weighed on their own scale.',
  tollbook: 'Each gilt mark has a numbered receipt.',
  'pocket-watch': 'A pocket watch from the pawnshop window. It runs faster on an empty purse.',
  'tax-rebate': 'From the custom house on the quay. Stamped twice by the same clerk.',
  whetstone: 'The knife-grinder\'s wheel, pushed up Candle Street every second Tuesday. A smooth groove runs around its rim.',
  satchel: 'The diver\'s canvas satchel. It comes up from the harbor floor heavier than it went down, and a hidden seam yields another pocket.',
  pilgrim: 'A scallop shell from the chapel, of the kind pilgrims wear. Each mile on the way to it is counted only once.',
  rainbow: 'A drop of glass with a long tail, from a curiosity shop in Salem. Every hue is inside it.',
  painter: 'A signwriter\'s pot from the shops on Water Street. There is always paint left on the brush.',
  'borrowed-time': 'A tide clock from a captain\'s parlor on the quay. Tomorrow has sent its bill.',
  springboard: 'A gangplank from the quay, bowed in the middle. It remembers the weight of a foot.',
  undertome: 'A ledger from the library\'s lower stacks. A missing name appears in its margin.',
  offering: 'A brass alms dish from the chapel. What is given is given back, in time.',
  appraiser: 'There is always a tray under his counter that he has not shown you.',
  backstage: 'The key to the stage door of the hall on Water Street. A narrow stair leads behind the curtain.',
  'rain-check': 'A return ticket for the Boston train, good until morning.',
  yardstick: 'From the draper\'s on Water Street. He measures from the shorter end.',
  bellows: 'From the smithy by the quay. The ashes breathe again.',
  counterweight: 'A steelyard from the fish market on the quay. It tips toward the smallest weight.',
  sundial: 'From the chapel yard. The cuts on the dial catch the morning sun.',
  needle: 'The compass from a Wrenhaven dory. It points to where you were.',
  vault: 'A second lock guards the interest. The Marrows have always preferred a lock.',
  gambler: 'A loaded die still has six faces.',
  smuggler: 'Parcels come up from the library\'s lower stacks with no return address.',
  'revolving-door': 'A brass turnstile from the library\'s front hall. It admits one traveler at a time.',
  'double-or-nothing': 'A penny with a head on both faces, from a sailor\'s pocket. The house accepts an empty purse.',
  architect: 'Obadiah Marrow\'s own set square, dated 1801. The last joint completes the arch.',
  cabinet: 'Every drawer has a false bottom. Under the last is a lead box, empty and dry, the size of a folded sealskin.',
  timekeeper: 'One hand marks the centuries. The other has moved once in eleven years, with the Sleeper\'s breath.',
  colorblind: 'A painter\'s palette with one pigment that vanishes in the lamplight. The Sleeper dreams Wrenhaven, but never in every color at once.',
  'devils-contract': 'Three names have been scratched from the roll of keepers. The song went on without them, and the Sleeper did not wake.',
  'sleight-of-hand': 'A pair of gloves, both left. The dealer insists they were a matched pair.',
  'spirit-lantern': 'By its pale flame the empty pews of the chapel are seldom empty. Its base is cut with the word SAMMAR.',
  'the-last-word': 'A quill saved for endings. When it writes the last line of the song, the whole page is read aloud again, so that the Sleeper hears it twice.',
  'the-inheritance': 'A key handed down in the Marrow house since 1801, from the finest stone to the newest one.',
  'the-collectors-eye': 'An abacus from the Marrow house, its beads worn flat. In that family someone is always counting.',
  'the-unadorned': 'A signboard from Water Street that was never painted. The shop did good trade all the same.',
  'the-single-cut': 'A punch die used once, with great care, and then put away in its box.',
  'the-lapidary': 'A cutter\'s loupe. Stones that pass beneath it come away a little heavier than they went in.',
  'the-prodigy': 'Every cabinet has one stone the others are measured against. This was Clementine Marrow\'s.',
  'sympathetic-cut': 'Two punch dies cut to the same pattern. When one is struck, the other answers.',
  'chromatic-bridge': 'A small footbridge over the mill-race, painted one color on each bank. Sound carries across it better than it should.',
  'ancient-foundation': 'A step from the stair under the library, laid before there was a town to lay it. Stones that rest on it gather something over time.',
  'the-junction': 'The pump on the green, where everyone in Wrenhaven meets sooner or later. Anyone arriving is greeted by everyone already there.',
  'the-chisel': 'A mason\'s chisel, resharpened many times. The board on the step of the well behind the chapel is said to be its work.',
  'the-long-road': 'A map of a single road, on a strip long enough to be rolled. It begins at Josiah Wrenn\'s door in 1733. No one has unrolled all of it.',
  'harmonic-crown': 'A glass harmonica from a parlor on Mercy Street, of the kind Dr. Franklin devised in 1761. Played two bowls at once, it hums for a long while after.',
  'the-returning-note': 'A note sent down the line comes back a little later. Under Wrenhaven, the Sleeper breathes it out again with the tide.',
  'the-collector': 'A cabinet with a drawer for each kind of stone. The empty drawers are labeled too.',
  'crownless-fortune': 'A full purse with no crest on it. Whoever owned it preferred not to say.',
  'the-bargain': 'A chit in the Shopkeeper\'s own hand, good for one small kindness each visit. The oldest he has written is made out to a Mrs. Toll.',
  'small-fortune': 'A small shilling stamped with nine points, struck in 1733 for the founding of the town. Its owners have always traveled light.',
  'the-hoarder': 'A beachcomber\'s sack from the shingle below the quay, heavy with stones. Its owner knew each of them by name.',
  'the-dividend': 'A Spanish dollar cut into bits, as the colonies cut them, with one portion always put by for later. The word AAZH is scratched across the cut.',
  'the-mint': 'A die for striking coins, with three small colored stars on its face.',
  trinity: 'Three rings, each a different color, joined so that none of them can be taken away. Simeon Ash pricked the same three rings into the corner of his sealskin.',
  monochrome: 'A dyer\'s vat stained so deep in one color that nothing comes out of it any other.',
  'the-wild-court': 'Two jesters at court, each dressed as the other. The court has never minded.',
  'the-pendulum': 'From the clock in the library\'s reading room. It swings one way, then the other, and seems happiest at the turn.',
  'the-accompanist': 'A little lyre, always in tune, that played for the Congregation of the Quiet Tide. It would play along with anyone.',
  'the-unplayed': 'The sign of the Bird in Hand, a tavern on Water Street. The landlord liked to say that some stones are worth more in the hand than on the board.',
  'the-colorless-crown': 'A prism from the lamp of the light on the cape, taken out when the lamp was refitted in 1857. It belonged to no color and suited all of them.',
  'the-wastebasket': 'Woven from salt-marsh reed on Gull Row. Whatever is thrown into it lands more gently than expected.',
  'the-pawnbroker': 'A ticket from the pawnshop on Water Street, under the three brass spheres. The shop bought carved stones and asked few questions.',
  'the-kaleidoscope': 'Mercy Marrow\'s kaleidoscope. Turned slowly, it shows the same three colors in an order no one has seen before, and she counted every one.',
  'the-curator': 'A cataloguer\'s frame from the library. The curator would look at two pieces against the lamp before choosing either. He has not sent for it in some weeks.',
  'the-limners-brush': 'An illuminator\'s brush from Prudence Marrow\'s bench in the Bindery. The color on its tip has never been named.',
  'the-phoenix': 'Cast in a gilt that warms in the hand. Its maker called it "the returning", for the song that went into the sea in a lead box and was sung again all the same.',
  'the-inkwell': 'From a clerk\'s desk at the custom house. It has never been refilled, and it has never run dry.',
  'the-undertaker': 'A stoker\'s shovel with a name punched into the blade, too worn to read. Whatever it moved, it moved gently.',
  'the-chromatic-funeral': 'Three ribbons from a mourning brooch, one color for each thing that had passed. They were put away together in 1840.',
  'the-tallow-candle': 'A short candle from a chandler\'s on Tallow Court. It smokes a little, and it has never once gone out early.',
  'the-copper-nail': 'A ship\'s nail of copper, drawn from a hull broken up on the quay. It is still bright where the sea did not reach.',
  'the-overflowing-chalice': 'A pewter cup from a tavern on Water Street, filled to the brim once. The table it stood on has been stained ever since.',
  'the-ashen-coin': 'A coin raked from a hearth after a long winter. The face on it is gone, and the coin is warmer for it.',
  'the-worn-sandal': 'The sole is thin where the heel struck. Its owner walked the sea-wall every evening for years.',
  'the-wax-seal': 'The impression shows a door. The letter it closed was never found.',
  'the-unfinished-work': 'A carving left half out of its block at the granite works on the cape. Its maker went to fetch a finer chisel and did not come back.',
  'the-copper-crucible': 'From a shelf in the library\'s lower stacks. Copper turns green in it, then gold, then copper again, and nobody is sure which came first.',
  'the-cartographer': 'A survey of Wrenhaven drawn for the Marrows, its edges still blank. The surveyor said the rest of the town would not sit still for him.',
  'the-open-book': 'A register from the library, open at the same page for years. The page has changed more than once.',
  'the-silver-purse': 'Fine silver thread and a clasp that never sticks. A keeper carried it to the well behind the chapel every evening and never spent from it.',
  'the-broken-circle': 'A ring of bronze with one link missing. The missing link has turned up in three different houses on Mercy Street.',
  'the-retort': 'A glass vessel with a long bent neck, from the Marrow house. Whatever goes into it comes back out a little changed.',
  'the-wandering-sigil': 'A mark first cut into the step of the well behind the chapel. Each keeper since has found it somewhere else.',
  'the-second-sun': 'Tobias Vane wrote in 1823 that he saw the sun rise twice over the harbor on one morning. He wrote nothing else that week.',
  'the-black-key': 'Iron, blackened by handling, with the word HOLL cut into its bow. Nobody can read it, and it fits a great many locks.',
  'the-chromatic-testament': 'Three accounts of one evening in three inks, signed by Ada Marrow in 1881. They differ in every particular, and she swore to all three.',
  'the-self-cutting-burin': 'An engraver\'s tool from Prudence Marrow\'s bench in the Bindery. It is always sharp, and each morning it lies somewhere else on the bench.',
  'the-lodestone': 'A dark stone a diver brought up from the harbor in 1848. It turns slowly to the north, and small things on the table drift toward it.',
  'the-palimpsest': 'A leaf from one of Obadiah Marrow\'s forty-one volumes, scraped and written over many times. Every old line still shows faintly beneath the new.',
  'the-procession': 'Two small figures carved one behind the other. Mercy Marrow counted them every Sunday for a year and wrote each time that they had moved.',
  'the-sacrificial-altar': 'A low slab of granite from the cape with a shallow groove worn across it. Hester Cole cut her name into one corner.',
  'the-unclosed-door': 'Margery Toll watched a door in 1694 and wrote nothing about it. This one was hung to swing both ways, and nobody has closed it since.',
  'the-invisible-thread': 'The keepers believed every note of the song could hear every other, however far apart they were set. The Sleeper, they said, hears them all at once.',
  'the-living-board': 'A board of green wood that has put out shoots along its lines. It was carried up from the well behind the chapel, and it still leans toward the sea.',
  'the-empty-seat': 'At every table where the song was played, one chair was left for a listener who never came up the stair. The keepers called it the Sleeper\'s chair.',
  'the-alchemical-marriage': 'Three metals, wed in one vessel. Each came out carrying something of the other two, as three notes do in one chord of the song.',
  'the-inverted-world': 'A drawing of Wrenhaven that shows the same town whichever way up you turn it. Its maker said that is how the Sleeper sees it.',
  'the-crooked-rule': 'A rule bent at the middle. Simeon Ash measured the corners of the sealskin with it, and found them true.',
  'the-great-transmutation': 'The oldest aim of the practice, set down in a single sentence no two readers translate alike. The keepers took it to mean the song could change whatever hears it.',
};

/** The close of an Attempt that reached the end of the Ninth Measure. */
export const VICTORY = {
  title: 'The Ninth Is Complete',
  lines: [
    'You have completed an Attempt of Ninefold.',
    'Somewhere under Wrenhaven, something that was restless all evening settles, and the tide goes out quietly.',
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
    'The tide will come in again tomorrow.',
  ],
};

/** Said once, when an Attempt goes on past the Ninth Measure. */
export const BEYOND = {
  title: 'Beyond the Ninth',
  line: 'The manuscripts end here. Your studies need not.',
};
