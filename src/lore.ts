import type { AfflictionKind, AuspiceKind, BoardId, EngravingId, InstrumentId, IntrinsicId, OmenId, RelicId, ServiceId, StoneType } from './game/types';

/**
 * The world of Ninefold, in the few words the game says about it.
 *
 * Writing rules (see STYLE.md): sincere, plain, never sarcastic. Flavor never
 * states or implies a rule; the mechanical text beside it does that. Not
 * everything needs a story, and the deeper nature of the practice stays open.
 *
 * The practice is told as a secret thread through real esoteric history: the
 * Magi of ancient Persia, Ostanes and Pythagoras, the alchemists and
 * Hermeticists of Egypt, Baghdad's House of Wisdom, the cloisters and Llull,
 * the magi of Renaissance Florence, John Dee, the Rosicrucians, the
 * Theosophical Society, the Golden Dawn, Aleister Crowley and Gurdjieff. Real
 * facts are stated truly; Ninefold's own part is told as what "the schools
 * say". The board does not want to be read, and every Omen and Affliction
 * finds its way in through something the practitioner wants. docs/lore.md is
 * the canon, and says how much each kind of line may tell.
 */

/** The canonical opening, shown before a first Attempt and printed in the Codex. */
export const OPENING: readonly string[] = [
  'Ninefold is an ancient practice through which man has sought to understand the nature of the world, the properties of matter, and the existence of the spirit.',
  'It is said to have begun with the Magi, the fire priests and star-watchers of ancient Persia, from whose name the word magic comes. They cut three squares into the floor of a fire temple, and found that a true line of three stones made the board ring.',
  'From them it passed from hand to hand for twenty-five centuries: to Ostanes, who brought magic to the Greeks, and to Pythagoras; to the alchemists of Alexandria and the Hermeticists who wrote in the name of Thrice-Great Hermes; to the scholars of Baghdad and the monks of the cloisters; to the magi of Florence and Dr. John Dee; to the Rosicrucians, the Theosophists and the Golden Dawn; and to Aleister Crowley, among the last of them.',
  'For centuries, practitioners have arranged stones into geometrical forms, recording the peculiar phenomena that arise from their arrangements. Many have devoted their lives to the study of a single board or device.',
  'In the margins they recorded the Omens. One student began the night three actions short. Another found that none of his relics worked until the next Measure.',
  'Two students tried the same line. One spent his money on a new stone. The other engraved the middle point and slid the same stone out and back.',
  'One question appears in every notebook. Can you finish all nine Measures?',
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

/** The Codex's history of the practice, teacher to student. Real history, with the schools' own part told as theirs. */
export const LINEAGE: readonly School[] = [
  {
    name: 'The Magi',
    when: 'ancient Persia, as the Greeks knew them',
    text: 'Herodotus counts the Magi as one of the six tribes of the Medes. They were the priests of ancient Persia: they tended sacred fires, read dreams and watched the stars, and the Greeks thought them so learned that the word magic comes from their name. The schools say that some of them also tended a board: three squares cut into the floor of a fire temple, one for each of three wheels on which they believed the world turns. A true line of three stones made the board ring. They lit nine fires for the nine nights of the rite.',
  },
  {
    name: 'The Night of the Black Sun',
    when: 'as the schools tell it',
    text: 'The schools say a rite once failed on its ninth night. Two priests reached for the last stone. Neither would let the other place it. The sun rose black, the last line was never laid, and the nine fires went out. The Magi went their ways, each with a handful of stones. The youngest carried the rest on his back, west, behind Ostanes. Whatever the truth of it, the alchemists later painted the first stage of their work as a black sun, and called it the blackening.',
  },
  {
    name: 'Ostanes',
    when: 'with the army of Xerxes, 480 BC',
    text: 'Pliny the Elder writes that Ostanes came into Greece with Xerxes and was the first to write about magic. The alchemists said he taught at Memphis, in Egypt, and died before his lessons were done, and that his student found the rest written inside a pillar of the temple: nature delights in nature, nature conquers nature, nature masters nature. The schools say the youngest of the Magi came west with him, carrying the case and an ember of the ninth fire, and never went home.',
  },
  {
    name: 'Pythagoras',
    when: 'Croton, in southern Italy, the sixth century BC',
    text: 'Iamblichus writes that Pythagoras spent twelve years among the Magi in Babylon. He taught that number is the root of all things, that the planets sound as they move, and that the octave, the fifth and the fourth are the simple ratios two to one, three to two and four to three. His students passed five years in silence before they could speak in his school, and lived by rules meant to quiet the appetites so the mind could hear. The schools say he heard the board ring, and proved that a line which rings has found a true proportion.',
  },
  {
    name: 'The Alchemists of Alexandria',
    when: 'Egypt, the first to the fourth centuries',
    text: 'Here the practice turned to matter: what a stone is, and what it may become. Maria the Jewess built stills and water baths, and her name survives in the bain-marie. Zosimos of Panopolis wrote down her work, and told his student Theosebeia to stay at home, quiet her body and her passions, and stop paying the priests who sold quick tinctures. A single sheet called the Chrysopoeia of Cleopatra shows a serpent biting its tail around the words the All is One. The schools drew it around their boards ever after, and called this part of the line the Serpent.',
  },
  {
    name: 'The Hermeticists',
    when: 'Egypt, the first centuries AD',
    text: 'Greek-speaking Egyptians wrote down teachings in the name of Hermes Trismegistus, Thrice-Great Hermes. In the first of the books, the Poimandres, the soul rises through the seven spheres of the planets and gives back at each what it took on coming down: growing and waning, guile, the deceit of desire, the arrogance of rule, rash daring, the greed for wealth and the lie. Freed of them, it reaches the Eighth and sings, and goes on. A dialogue found at Nag Hammadi in 1945 is called The Discourse on the Eighth and Ninth. The schools say the board is ninefold for the same reason.',
  },
  {
    name: 'The House of Wisdom',
    when: 'Baghdad, the ninth century',
    text: 'In Baghdad the House of Wisdom put Greek learning into Arabic: Euclid, Ptolemy and Aristotle. Arabic scholars honored Hermes as the father of the sciences, and many books were written in his name. The Emerald Tablet, the shortest text of the tradition, first appears in Arabic in these years: that which is below is like that which is above. The books under the name of Jabir ibn Hayyan made alchemy a science of the balance. In Aleppo, Mariam al-Ijliya made astrolabes for the court of Sayf al-Dawla, and the schools say the first Astrolabe built for the board came from her workshop.',
  },
  {
    name: 'The Great Forgetting',
    when: 'the Latin West, for a thousand years',
    text: 'After Rome fell, the Latin West lost its Greek. For centuries it had one dialogue of Plato, the Timaeus, and knew Hermes by a great name and a single Latin book. The figures of the practice survived, cut into benches and drawn on gaming tables; why they mattered did not. The schools say the board did it. It does not want to be read, and a long distraction suits it very well. Practitioners have disagreed about method ever since.',
  },
  {
    name: 'The Cloisters',
    when: 'the monasteries of the West, and Majorca, the thirteenth century',
    text: 'Monks cut boards for merels, or nine men\'s morris, into the stone benches of their cloisters, and some can still be seen. The monks also had the oldest list of what comes between a mind and its work: Evagrius of Pontus named eight thoughts, gluttony, lust, avarice, sadness, anger, listlessness, vainglory and pride, and John Cassian carried them west. On Majorca, Ramon Llull built an Art of nine letters, B to K, on wheels of paper that turned one inside another, to show the truth to anyone who would turn them.',
  },
  {
    name: 'The Magi of Florence',
    when: 'Florence and beyond, from 1463',
    text: 'In about 1460 a monk brought the Greek books of Hermes to Florence. Cosimo de\' Medici, old and ill, told Marsilio Ficino to set Plato aside and translate them first, and Ficino finished in 1463. Pico della Mirandola offered to defend nine hundred theses drawn from every school he could find. Cornelius Agrippa gathered the whole art into Three Books of Occult Philosophy, printed in 1533: natural, celestial and ceremonial. Paracelsus took alchemy into medicine. The schools say Agrippa\'s three books are the board\'s three squares.',
  },
  {
    name: 'Dr. John Dee',
    when: 'Mortlake, near London, the sixteenth century',
    text: 'Mathematician and adviser to Elizabeth I, John Dee chose the day of her coronation by the stars, and built the largest library in England at his house in Mortlake. From 1582 he and Edward Kelley spent years trying to speak with angels through a crystal shew-stone and a mirror of black obsidian, which is now in the British Museum. He visited the Emperor Rudolf II in Prague. The schools say he played on a board of his own design, and wrote down every Omen he met.',
  },
  {
    name: 'The Rosicrucians',
    when: 'Germany, 1614 to 1616',
    text: 'Three pamphlets announced a secret brotherhood of the Rose Cross. The first told how the tomb of its founder, Christian Rosenkreutz, was opened a hundred and twenty years after his death and found lit by a sun of its own. The third, The Chymical Wedding, is an alchemical romance in seven days. Its author, Johann Valentin Andreae, later called the whole affair a jest. Hundreds wrote asking to join. No one has proved the brotherhood existed, and the schools say the practice passed through its readers all the same.',
  },
  {
    name: 'The Theosophical Society',
    when: 'New York, 1875, and Adyar, in India, from 1882',
    text: 'Helena Petrovna Blavatsky, Henry Steel Olcott and William Quan Judge founded the Theosophical Society in New York in 1875, and moved it to Adyar in 1882. Its motto is There is no religion higher than truth. Blavatsky\'s Isis Unveiled and The Secret Doctrine set out to find one ancient wisdom beneath every faith. The Society still exists. The schools say the board came to Adyar in a crate of books, and that Blavatsky never let it out of her sight.',
  },
  {
    name: 'The Golden Dawn',
    when: 'London, from 1888',
    text: 'William Wynn Westcott, Samuel Liddell MacGregor Mathers and William Robert Woodman founded the Hermetic Order of the Golden Dawn on a bundle of cipher manuscripts of uncertain origin. It taught its members grade by grade, each grade a step up a ladder of spheres, much as the Hermetic books describe the soul\'s ascent. W. B. Yeats belonged to it for many years. It broke apart in 1900, as nearly every school does, over who should lead it.',
  },
  {
    name: 'Aleister Crowley',
    when: '1875 to 1947',
    text: 'Crowley joined the Golden Dawn in 1898. He was on the first serious attempt on K2, in 1902, and led one on Kangchenjunga in 1905. In Cairo in 1904 he wrote The Book of the Law, which says that pure will, "delivered from the lust of result, is every way perfect." As a young man he meant to become a chess master, and gave it up at Cambridge. Late in life he designed the Thoth tarot with Lady Frieda Harris, who painted it. The schools say he played fast, and talked the whole time.',
  },
  {
    name: 'Gurdjieff',
    when: 'Fontainebleau, from 1922',
    text: 'George Ivanovich Gurdjieff opened his Institute for the Harmonious Development of Man at Fontainebleau in 1922. He taught that most people pass their whole lives asleep, moved by habit and appetite, and that waking up takes work. His sign was the enneagram: nine points on a circle, joined by a triangle and a six-pointed line. The schools say he drew it on a board first.',
  },
  {
    name: 'The Last School',
    when: 'until lately',
    text: 'A handful of students who wrote to one another and seldom met. Their last letters came to you with the manuscripts. In the accounts of every school, back to Alexandria, there is a line for the same expense: the shopkeeper.',
  },
];

export const LINEAGE_NOTE = 'The practice has passed from teacher to student for some twenty-five centuries. This is the line as the schools give it. The history in it is true. The board\'s part in that history is the schools\' own account, and the schools have not always agreed.';

/**
 * Why the Omens and Afflictions come: the board's own defenses, and what they are made of.
 * Printed at the head of the Codex's page on Omens and Afflictions.
 */
export const RESISTANCE: readonly string[] = [
  'The schools named Omens after familiar mistakes. A student who spent too long planning the first move drew The Short Night.',
  'The Hermetic books say that the soul rising toward the Eighth and the Ninth must give back, at each of the seven spheres, what it took on coming down: growing and waning, guile, the deceit of desire, the arrogance of rule, rash daring, the greed for wealth and the lie. Another of the books names twelve tormentors of matter that stand between a mind and knowledge: ignorance, grief, intemperance, lust, injustice, greed, deceit, envy, treachery, anger, recklessness and malice. The alchemists said the work fails for the hasty and the greedy. The monks called them temptations. The Book of the Law warns against the lust of result. Gurdjieff called the whole condition sleep.',
  'The exercise was to play without the thing you relied on most. Under The Hollow, for instance, none of your relics work for one Measure.',
];

/** A line for each Affliction: the appetite it plays on. Flavor only; never a rule. */
export const AFFLICTION_FLAVOR: Record<AfflictionKind, string> = {
  sealed: 'A dab of sealing wax fills the socket. No stone fits until the wax is removed.',
  severance: 'A groove cut through. It is always the road you were in a hurry to take.',
  dormant: 'The stone sleeps. Gurdjieff taught that most people pass their lives asleep and believe themselves awake.',
  binding: 'What stands here cannot leave. The old books call it attachment, and say the hand that grips hardest is the first one bound.',
  insulated: 'Nothing passes through. The monks said a mind full of its own noise hears nothing else.',
  fracture: 'Look for a hairline crack across the socket before you place a stone.',
  seal: 'A lock with a condition. The schools say every Seal is a small discipline, and opens for whoever meets it.',
  unstable: 'Three actions open, three closed. One student marked the intervals with dots of ink.',
  stained: 'Colored glass over the point. A stone on it is seen as the glass sees it, and not as it is: the oldest trick of the senses.',
  locked: 'Only one color may enter. Partiality, the schools say, is a lock the practitioner cuts for the board.',
  discord: 'Two of a kind will not share it. Envy, the Hermetic books say, is one of the twelve tormentors of matter, and it starts between likes.',
  vigil: 'The apprentice sat all night beside the stone. At dawn it spoke its first number.',
  offering: 'The bowl is shallow. Whatever falls into it sounds a long way down.',
  ash: 'A little water came through the roof last night. Every stone leaves a print.',
  capstone: 'One stone lay in the mason’s apron until the arch could bear its weight.',
  undercroft: 'There is a passage beneath the table. The fingers cannot reach it.',
  weir: 'One school learned to build little dams in the paths of sound.',
  ratchet: 'At the close of a mill I heard the click of a very small wheel.',
  fading: 'Each triumph leaves the window a different color. The glazier swears he has never been back.',
  alternating: 'The dial turns after every action, like a mind that wants whatever it has not had yet.',
};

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
    text: 'The schools call the outer square of the board the wheel of the world. Its students draw careful diagrams, as Pythagoras and Llull did. They believe that the forms made on the board follow the same order as the world outside it, as the Emerald Tablet says that what is below is like what is above, and that a line which rings has found a true proportion.',
  },
  {
    name: 'Alchemy',
    concern: 'matter, the properties of stones, growth and transformation',
    text: 'The schools call the middle square the wheel of matter. Its students live with their stones for years and note every change in them, as Maria the Jewess and Zosimos did. They believe that a stone can be cultivated, and that what it is matters as much as where it stands. The best of them have always said the real matter of the work is the one doing it.',
  },
  {
    name: 'Spiritual inquiry',
    concern: 'music, instruments, relics, and what lies beyond ordinary perception',
    text: 'The schools call the inner square the wheel of spirit. Its students listen as closely as they look, as the Pythagoreans did, who believed the planets sound as they move. They believe that the sound of the stones is not a side effect but the point, and that something, somewhere, is listening back.',
  },
];

export const TRADITIONS_NOTE = 'These are not schools one must choose between. The Magi are said to have taught all three as one, and most practitioners since have borrowed from all three. None has been shown to be right.';

/** The Automaton's note once it has been opened. */
export const AUTOMATON_OPEN = 'Legend gave Roger Bacon a head of brass that could speak, and said it spoke only while he slept. This one had been writing things down as well. The key was behind a portrait.';

export const INSTRUMENT_FLAVOR: Record<InstrumentId, string> = {
  astrolabe: 'The schools say the first one made for the board came from Mariam al-Ijliya\'s workshop in Aleppo. Its outermost ring is engraved with the positions of nine unfamiliar stars.',
  carillon: 'Its bells are tuned to the ratios Pythagoras found: the octave, the fifth and the fourth. Each one answers a particular arrangement of the stones.',
  balance: 'The followers of Jabir called their alchemy the science of the balance, and weighed the natures of things in it. The pans are never entirely still.',
  automaton: 'Legend gave Roger Bacon a head of brass that could speak, and said it spoke only while he slept. This one counts your placements with great seriousness. No key for it has ever been found.',
  prism: 'Isaac Newton bought a prism at Stourbridge Fair, and wrote more about alchemy than he ever wrote about light. Light passed through this one falls on the board in colors that were not in the light.',
  scribe: 'It writes down where each stone was set, and in what color. The strip in this one was begun by an earlier hand, and nobody has worked out whose.',
  reckoner: 'The schools say the Magi counted the nights of the rite on it. Its beads have been moved so often that the numerals beneath them are worn smooth.',
};

export const BOARD_FLAVOR: Record<BoardId, string> = {
  classic: 'The board of the Magi, the schools say: three squares joined at the middles of their sides. It is also the old board of merels, or nine men\'s morris, cut into cloister benches for centuries. In Shakespeare, Titania mourns that "the nine men\'s morris is fill\'d up with mud."',
  weaver: 'A copy among the papers of the Golden Dawn shows this arrangement with threads drawn between the stones.',
  nexus: 'Practitioners have long disagreed about the point at its center, and about what belongs there. The Pythagoreans put a central fire at the middle of the world.',
  labyrinth: 'Drawn by someone who believed there was always another layer beneath the last. Every school has had one such student.',
  ascetic: 'Many practitioners have devoted their entire studies to this modest arrangement. The desert monks would have approved of it.',
  firmament: 'Three rings cut like the wheels of an old clock of the heavens, with four lines on the table beneath them that never move. Only one account of it is known, and that account says it was already old.',
  fractured: 'It came west in two pieces and was never mended. Some of its owners preferred it that way.',
};

export const NATURE_FLAVOR: Record<IntrinsicId, string> = {
  stone: 'Ordinary, and none the worse for it. Most of the old discoveries were made with stones like this one, picked from a riverbed.',
  gold: 'A small medallion of gold sits in it like a seed. The alchemists spent a lifetime trying to make one, and the wisest of them another lifetime learning not to want it.',
  ruby: 'Its luster deepens with use, a layer at a time, as a pearl lays nacre over whatever found its way into the shell. The alchemists said a pearl remembers every time it was fed.',
  ember: 'Even after its light has faded, a little warmth may be felt within it. The schools say every ember is a crumb of the Magi\'s nine fires.',
  trickster: 'Two serpents are cut into the enamel, as on the staff of Hermes. The one on the left was on the right a moment ago.',
  mirror: 'Practitioners disagree as to whether it reflects the properties of matter or merely imitates them. The schools say the first one was ground in Alexandria.',
  crown: 'It sits a little higher on the board than the others, or seems to. The Magi are said to have given one to whoever led the rite that night.',
  void: 'No account of its manufacture has been found. A student of Paracelsus weighed one and wrote down a number less than nothing.',
  eternal: 'Several surviving illustrations depict the same stone at different points in history. It is drawn in the margin of a page from every school, back to the Magi.',
  phantom: 'The felt remembers its weight for one more turn, like a guest who has left and not quite gone.',
  malachite: 'In ancient Egypt, artists ground malachite into green pigment for eye paint and tomb paintings.',
  geode: 'A dull brown lump that rattles when you shake it. The name is Greek for earthlike, and whoever chose it had not yet seen the inside.',
  chimera: 'Homer gave it the front of a lion, the middle of a goat and a serpent behind. The schools never agreed on a drawing, since no two of them had ever met the same one.',
  moonstone: 'A pale light moves under its surface, like the moon behind thin cloud. Mineralogists call the shimmer adularescence. The schools say it gathers what a quiet night gives it, and spends it all at once.',
  eclipse: 'Its face is dark, with a thin ring of light at the edge. Herodotus says the day turned to night in the middle of a battle between the Medes and the Lydians, and both armies put down their weapons. The Shopkeeper sets it well away from his lamp.',
};

/** Inscriptions, cut with the Shopkeeper's punch dies. The alchemists of Alexandria cut the first. */
export const INSCRIPTION_FLAVOR: Partial<Record<StoneType, string>> = {
  golden: 'The first mark the alchemists cut. Their sign for gold was the sun: a circle with a point in the middle.',
  ruby: 'Its die is shaped like a seed. The Shopkeeper oils it once a week and will not say why.',
  mercury: 'A quick little mark. Mercury was the messenger of the gods and the most restless of the alchemists\' metals, and its die is never where it was last put down.',
  crown: 'A crowned mark. The schools say the same sign was cut over the door of the Magi\'s fire temple.',
  emerald: 'Green as the first leaves after a long winter. The tablet of Hermes was said to be cut from a single emerald.',
  sapphire: 'The blue of the sky over the mountains, just before the first star.',
  prism: 'Cut through to the light. The stone counts itself a little of everything.',
  amethyst: 'The Greek name means not drunk. It was worn against drunkenness and every other kind of fog, and bishops still wear it in their rings.',
  onyx: 'A black mark in two strokes, from the alchemists\' die for night.',
  quartz: 'A clear mark. Dr. Dee\'s shew-stone was a ball of the same crystal. Through it, the grain of the stone looks like a map of somewhere.',
  opal: 'Its colors change with the weather. It is brightest before a storm.',
  amber: 'A warm mark, like a lamp in a window late at night. The Greek for amber is elektron, and rubbed amber was the first thing anyone saw draw a feather to it.',
  jasper: 'A red-brown mark. The schools say the Magi\'s masons cut it into the first stone of the temple floor.',
  topaz: 'A golden mark. The Shopkeeper says it was the hardest of his dies to come by, and smiles.',
  lapis: 'The painter ground two fragments from the same vein. The blue ran back together across his palette.',
  obsidian: 'Volcanic glass, like Dr. Dee\'s black mirror. The die is older than Alexandria.',
  chalcedony: 'A pale stone with a thumbprint in it. Turn it over and the print is on the other side.',
  hematite: 'The other marks faded in the night. Under this little shield, even the smallest strokes remained.',
  magnetic: 'Its die was cut from lodestone. The word magnet comes from Magnesia, in Greece, where the stone was found. The pins on the Shopkeeper\'s counter turn to face it when he takes it out.',
  unstable: 'A jagged mark, cut quickly. Every alchemist\'s workroom had a vessel that burst in the furnace, and the stones went with it.',
};

/** Engravings, cut into the board's points with the Shopkeeper's stencils. The cloister masons cut the first. */
export const ENGRAVING_FLAVOR: Record<EngravingId, string> = {
  'orchard': 'Each bough remembers the first fruit it bore.',
  'whirlpool': 'One leaf drifts away. Another crosses the lake to take its place.',
  'pyre': 'One coal from the hand feeds three tongues of flame.',
  empowered: 'A plain deep cut. The Shopkeeper says it is the first stencil every practitioner wears out.',
  gilded: 'A little strongbox, cut into the point. The alchemists cut the same shape over the doors of their treasuries.',
  royal: 'A crown, cut shallow. The cathedral masons cut it at the bishop\'s seat.',
  prismatic: 'Cut at an angle, so that the lamplight splits on the edge.',
  infusion: 'A cup, cut into the point. Something seeps into whatever stands in it.',
  momentum: 'A chevron, pointing the way the last stone came in.',
  foundation: 'A square cut, the shape of a cornerstone. The schools say the Magi\'s masons laid the first.',
  discovery: 'An open eye, cut wherever a practitioner first saw something new.',
  conductor: 'A bell, cut small. The monks cut the same mark beneath their bell ropes, so that the sound would carry.',
  'amplifying-seal': 'A wave in three rising strokes, like a voice lifted in a stone chapel.',
  echo: 'Two rings, one inside the other. Speak over it and it answers a moment late, like a cloister.',
  sanctuary: 'A little roof over the point. Whatever shelters under it is not taken away.',
  convergence: 'Lines cut toward the point from every side, like roads on a map drawn toward one city.',
  reservoir: 'A basin. Each mill leaves a little behind in it.',
  anchor: 'An anchor. Stones that stand on it are reluctant to leave.',
  lens: 'A ground-glass circle from a lens-grinder\'s bench. Heavy stones look heavier through it.',
  'chromatic-seal': 'Half the circle is cut deeper than the other half.',
  keystone: 'A ring of small cuts, like students drawn up around a fire.',
  palimpsest: 'Cut over an older engraving, which shows through. The monks scraped and reused their vellum the same way.',
  crucible: 'A little crucible, cut deep and darkened as if by heat. It is the alchemists\' mark.',
  forge: 'Two hammers meet over a single glowing coal.',
  spring: 'A pebble leaps from the mouth of a fountain.',
  crossroads: 'Four roads enter the square from beyond the edge of the map.',
  bell: 'The farthest tower shakes before the near one.',
  doppelganger: 'A second face hangs behind the first, waiting for a turn.',
  reversal: 'The tide goes out and takes the moon with it.',
  aqueduct: 'The old arches have been dry for a hundred years. Strike one with a spoon and the cups rattle in the town below.',
  wormhole: 'Two small holes, cut on the same night at either end of a long cloister. The monks said a word whispered over one could be heard at the other.',
  'looking-glass': 'A disc of silvered glass, set flush with the point. The glassmakers of Murano backed their mirrors with tin and mercury, and the schools say the cloister masons set one into the board soon after.',
};

/** Auspices: small gilt marks that come and go by themselves, and are welcome. */
export const AUSPICE_FLAVOR: Record<AuspiceKind, string> = {
  tide: 'A gilt wave. It comes in with the evening and goes out with the morning.',
  lamp: 'A gilt flame. The schools say these little marks are sparks of the Magi\'s nine fires that never quite went out.',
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
 * One line for each relic, and never a rule. Common relics are plain things of the practice;
 * uncommon ones belong to a school's customs; rare ones may name a real practitioner or text;
 * legendary ones touch the Magi and the oldest things.
 */
export const RELIC_FLAVOR: Record<RelicId, string> = {
  'the-merchant-king': 'Isaac Newton’s report of 1717 helped set the gold guinea at 21 shillings. His alchemical notes describe how to prepare “philosophical mercury” with the aid of “Diana’s Doves.”',
  'the-golden-bough': 'A single branch bears leaves. Where two branches meet, the gardener gathers coins.',
  'the-blue-hour': 'In his Three Books of Occult Philosophy, Cornelius Agrippa describes how astrologers divided daylight into twelve planetary hours. In summer an hour could stretch well past sixty minutes.',
  'the-undertow': 'The boatman puts a shell to his ear before he names the fare. Sometimes the river has already paid.',
  'the-red-king': 'In the twenty-fourth emblem of Michael Maier’s Atalanta Fugiens, a wolf swallows a dead king. When the alchemist burns the wolf, the king steps out young and strong.',
  'bloodline': 'The vein runs through the whole family. Raise one garnet to the light and its cousins glow.',
  ouroboros: 'The serpent that bites its tail, drawn on the Chrysopoeia of Cleopatra around the words the All is One. Every school since has drawn it around a board.',
  'twin-crown': 'Cast in a single piece, though the two crowns were plainly made by different hands. The schools say two goldsmiths made it from either end and never spoke while they worked.',
  'architects-seal': 'A chart of the heavens for the hour a practitioner first sat down to the board. Every line that rang that night was inked onto it as it rang, and by morning the chart was mostly ink.',
  'opening-move': 'The first fire of each night was lit from it. The schools say the Magi called the first fire the one the others remember.',
  traveler: 'A walking staff worn smooth at the grip. Its owner carried it from board to board, and the road carved along it has no end drawn.',
  'shopkeepers-ledger': 'Hundreds of pages. Thousands of names, all in the Shopkeeper’s hand. And in the margins, again and again, the number nine.',
  'ninth-notch': 'Eight notches were cut with a knife. The ninth appears on its own.',
  'first-figure': 'The same page is folded in every copy.',
  'wells-due': 'It rings before it strikes the water.',
  'moneylenders-stone': 'A green counter worn thin at the rim. The moneylender swore he had only ever lent it once.',
  'the-penumbra': 'At the edge of the shadow the astronomer traced three stones on the page. When the sun came back he counted them again.',
  'resonant-wire': 'Each time a new bell was hung, the founder took a little slack out of the wire.',
  'black-testament': 'An inventory of every splinter, signed in a hand as fine as the cracks.',
  'funeral-urn': 'The potter left a small hole in the foot. By morning the ashes had settled in the grooves of the board.',
  'unwound-watch': 'The watch has no hands. The Shopkeeper winds it once a year, with an hour he has put aside.',
  accord: 'Three bells on a single yoke. The Shopkeeper filed the loudest two until he could hear the third.',
  brotherhood: 'Three figures in the robes of a brotherhood, arm in arm. Which brotherhood, the worn names beneath them no longer say.',
  communion: 'Three unlike shapes joined at a single point. The monks passed it from hand to hand at the night office, in silence.',
  'empty-throne': 'A carved seat from a ruined fire temple. Whoever sat in it has been carefully removed.',
  'merchants-coin': 'A small silver obol, worn smooth on both faces. It has been spent many times, and it always seems to come back.',
  'alchemists-eye': 'A glass eye from an alchemist\'s workroom. It is said to have watched a stone become something else.',
  hourglass: 'Nicolas Flamel was a scrivener of Paris who died in 1418. Two centuries later, legend made him the alchemist who found the Stone and would never die. The sand in his glass moves with remarkable slowness.',
  'master-mason': 'A mason\'s mark, the same one found on the oldest boards. The cathedral masons cut their marks on every stone they dressed, so that they would be paid for it.',
  perpetuity: 'The Fama Fraternitatis says the tomb of Christian Rosenkreutz was opened a hundred and twenty years after his death and found lit by a sun of its own. The schools say this lamp was that light, and that no one has ever needed to tend it.',
  amplifier: 'Athanasius Kircher, a Jesuit of Rome who wrote on everything from hieroglyphs to magnets, designed speaking trumpets to carry a voice across a city. This small one carries the ring of the stones a little farther than it would go alone.',
  isolation: 'A square with a single point inside, drawn on the wall of an anchorite\'s cell. The anchorites lived walled in beside their churches, with one window onto the altar and one onto the street.',
  aftershock: 'Franz Anton Mesmer played the glass armonica that Benjamin Franklin invented, and filled his healing rooms in Paris with its sound. A note struck on it lingers after the glass is still.',
  'ouroboric-echo': 'A second serpent, smaller than the first, drawn inside the great one. The alchemical books often draw two, one winged and one not, for what flies off in the fire and what stays.',
  'the-hermit': 'A lantern, and no one carrying it. The Hermit of the tarot carries the same lantern.',
  'first-principles': 'A pair of compasses and three points: the first thing every student is taught to draw, in every school there has been.',
  'the-grand-design': 'Every known formation on a single sheet, drawn small so that they would all fit. Ramon Llull drew his whole Art the same way, in a few figures, so that one page could show everything.',
  'the-ninth-bell': 'Cast to ring once at the end of the night office. It has never been heard to ring twice in one night.',
  'the-rosetta-stone': 'The Greek books of Hermes Trismegistus. Cosimo de\' Medici, old and ill, told Marsilio Ficino to set Plato aside and translate these first, and Ficino finished in 1463, a year before Cosimo died.',
  'the-second-draft': 'A page with one line struck through and written again beneath it. The second line is better.',
  'crown-of-rings': 'Each ring was added by a different owner, one in every school since Alexandria. None of them ever removed one.',
  'threefold-pact': 'Each master pressed a seal into the same warm wax. Break one impression and the other two crack with it.',
  'the-reservoir': 'The water marks the height of every flood, even after the river changes course.',
  'the-polymath': 'The same hand drew the stars, set the type and bound the book.',
  'the-wake': 'The boat was gone by morning. Its wake was still drawing leaves upstream.',
  'the-reversal': 'Two kings traded places in the night. Neither army noticed.',
  'the-doppelganger': 'Kircher’s mask learned its eye color from the first face that looked into it.',
  'the-pyre': 'Each coal burns in the color of the wood it remembers.',
  'amber-resin': 'The bee has waited inside the drop for thirty million summers.',
  'the-compass': 'The needle never pointed north. On the third night at sea it turned to the one blank square on the chart.',
  'the-circlet': 'The goldsmith set two stones in the band and left the third socket empty. By morning it had found its own jewel.',
  'the-conjunction': 'In the Rosarium Philosophorum, printed in 1550, a king and queen stand for the sun and moon. Their wedding is the alchemical union of opposites.',
  'the-philosophers-stone': 'Alchemists called the reddening of their work rubedo. In the red stone they sought the power to turn base metals into gold.',
  'the-opposition': 'At the full moon, the two lights stand opposite each other in the zodiac. As one sets in the west, the other rises in the east.',
  'three-principles': 'Paracelsus saw his three principles in a burning log. What burned was sulfur, what rose as smoke was mercury, and what remained as ash was salt.',
  'the-changeling': 'It was found in one school\'s cabinet in place of another piece. Neither school asked for theirs back.',
  'the-turnstile': 'For every traveler who passed into the city, the keeper let two hours out.',
  'the-abutments': 'The masons worked from opposite banks. Each morning they found a warm loaf on the unfinished end.',
  'the-dichroscope': 'The jeweler turned a sapphire under the little brass tube. In one window the stone was blue as dusk, in the other as green as the sea.',
  'the-silver-diptych': 'The silversmith engraved a cypress on the left leaf and folded the two together. In the morning a second tree had taken root on the right.',
  'the-memory-glass': 'The silver has worn away. At dusk you can still see every face that ever leaned over it.',
  'the-peacocks-tail': 'Late in the work the vessel shone with every color at once. Alchemists called it the peacock\'s tail, and knew by it that the white was near.',
  'solomons-circle': 'The Key of Solomon tells the magician to draw the circle with a knife and to stand inside it. The chalk on this floor has never been swept away.',
  'the-golden-chain': 'In the Iliad, Zeus boasts that all the gods together could not drag him down by a golden chain. The alchemists took it for the bond between heaven and earth.',
  'the-plumb-line': 'A string, a weight and patience. The oldest tool in the mason\'s bag is also the only one that has never been wrong.',
  'the-twin-cupels': 'The assayer pressed them from bone ash, two from one mold. The lead sank into the cups, and a bead of silver was left shining in each.',
  'the-mended-vessel': 'The potter filled the cracks with lacquer and powdered gold. Visitors ask to see the break before they ask to see the bowl.',
  'the-moneychanger': 'A folding bench, a pair of scales and a drawer of foreign silver. The words bank and bench began as the same word.',
  'the-pontifex': 'The high priests of Rome were called pontifices. Varro thought the name meant builders of bridges, and that they had raised the first one over the Tiber.',
  'the-iris-glass': 'Iris carried the messages of the gods down the rainbow. In this lens the colors never quite come together, and never quite part.',
  'the-athanor': 'The slow furnace of the alchemists fed itself from a tower of charcoal, so the fire need never go out. Its name comes from the Arabic word for an oven.',
  'the-grafting-knife': 'The gardener set a cutting from one tree into the bark of another. By the third spring, no one could find the seam.',
  'the-rebis': 'Res bina, the double thing. The old plates show one body with two heads, a crown on each, and the sun and moon looking on.',
  'the-tetraktys': 'Ten pebbles in four rows. The followers of Pythagoras swore their oaths by it, and by the one who had shown it to them.',
  'the-stylite': 'Simeon the Stylite lived on top of a pillar near Aleppo for more than thirty years. The birds had stopped noticing.',
  'the-plain-habit': 'Undyed wool, patched at both elbows. The abbot was offered silk every winter and sent it down to the almshouse.',
  'the-illuminated-page': 'The scribe left the margins empty. Seven winters later the painter was still filling them with vines, snails and small armored rabbits.',
  'the-drained-flask': 'Nothing is left in it but the smell of violets. The label asks that it not be filled again.',
  'the-tarocchi': 'In the courts of northern Italy it was a game for winter evenings. Three centuries went by before anyone thought to ask the cards a question.',
  'the-touchstone': 'Draw gold across it and read the streak. A dark, smooth pebble has ended more arguments than any judge.',
  'torricellis-tube': 'In 1643 Torricelli turned a tube of mercury upside down in a dish. The metal fell a little way and stopped, and philosophers argued for years over the space it left at the top.',
  'the-moon-almanac': 'Each night has a small moon printed beside it. Someone has gone through the year in pencil, correcting them.',
  'the-black-drop': 'When Venus crossed the Sun in 1769, a dark thread seemed to tie the planet to the Sun\'s edge. No two astronomers could agree on the moment it broke.',
  'the-lituus': 'The augur raised a crooked staff and divided the sky into regions. Then everyone waited for a bird.',
  'the-sounding-board': 'The luthier tapped each plank of spruce and listened. She bought one in forty, and never explained the other thirty-nine.',
  'the-full-lamp': 'Filled to the brim at dusk and trimmed by a careful hand. The night looks shorter from beside it.',
  'the-assayers-hammer': 'One tap, never two. The assayer said the stone always knew where it wanted to open.',
  'the-bestiary': 'A lion that sleeps with its eyes open, a pelican, a beast with three heads. The monk who drew them had never seen any of them, except the cat.',
  'the-ninth-lamp': 'A clay lamp, thumb-marked at the handle by somebody quite young. The Shopkeeper carried it out of a temple twenty-five centuries ago, and trimmed it every night until he gave it to you.',
  'the-running-mill': 'A man slides one way and closes a mill, slides back and closes another. Players of the old game knew that it could not be answered, and played it anyway.',
  'the-taken-men': 'A drawstring bag of pieces lifted from other boards. The Shopkeeper always meant to give them back.',
  'carpenters-square': 'One arm is an inch short. The carpenter always allowed for the missing inch.',
  'last-tessera': 'Every mosaic in Ravenna is one piece short. The missing piece is always this one.',
  'trestle': 'The carpenter built it from both banks. The last plank came down from above.',
  'weavers-shuttle': 'One red thread runs through the entire carpet. Neither end has ever been found.',
  'tide-clock': 'The harbor silted up centuries ago. Twice a day, the tide still climbs the lighthouse steps.',
  'regents-seal': 'By the time the king returned, every village across the river bore his seal.',
  'divining-rod': 'It dipped toward the quarry. Then it dipped again, toward the Shopkeeper’s pocket.',
  'picos-chameleon': 'Pico della Mirandola called man a chameleon. The little creature in his study took this as a compliment.',
  'brass-hinge': 'The joiner tested it ten thousand times. The door gave out first.',
  'millwrights-axle': 'The miller could hear a grain of sand in the bearing from his bed on the other side of the river.',
  'ariadnes-spool': 'Ariadne wound up the thread. Theseus, who had the easier end, told the story.',
  'camera-obscura': 'In the dark box the little city hangs upside down. At dusk the lamps come on under the river.',
  'promissory-note': 'Payable to the bearer on the stone’s second appearance. The signature is a green thumbprint.',
  'green-lion': 'In the Rosarium Philosophorum the green lion eats the sun. Here he has nearly finished it.',
  'eurydices-farewell': 'When he turned she was already out of reach. The last note of the song was still in her hand.',
  'croesus-stater': 'On the king’s coins of Lydia the lion faces the bull. Neither has given an inch in twenty-five centuries.',
  'still-point': 'The brass circles have been turning for years. The speck of dust on the black sphere has yet to fall.',
  'ovids-metamorphoses': 'Ovid wrote of bodies changing into other bodies. By morning the illuminations had traded places.',
  'honest-work': 'Three coins at sundown. He paid the mason before he paid the architect.',
  'the-riverbed': 'It took the river a hundred years to polish the first stone. The others learned by watching.',
  'the-journeyman': 'The soles have been replaced seven times. The buckle still bears the mark of the first town.',
  'the-masons-oath': 'I will set the fifth course as true as the first, though no one on the ground can see it.',
  'the-first-stone': 'At Saqqara, Imhotep raised a pyramid in steps. He tapped the first stone once. Two knocks answered from below.',
  'borrowed-minute': 'The minute hand is on loan. The hour hand has asked for a receipt.',
  'pressed-flower': 'She pressed it between two bills. In the spring the sums came up in blue.',
  'silvered-edge': 'Only the edge of the glass still remembers the room.',
  'third-wick': 'Two flames bend towards the window. The third bends towards the book.',
  'unfinished-sum': 'The last bead has worn a groove straight through the frame.',
  'cold-ember': 'The ash stains your fingers. The heat turns up on the next page.',
  'brass-punch': 'The Shopkeeper punches six holes. He leaves the other three for your name.',
  'next-pupil': '“Someone did it for you,” the Shopkeeper says. He puts a fresh nib in the pen.',
  'the-keystone': 'Neither half of the arch was built to meet the other. A cathedral mason cut it afterward, to fit them both.',
  equilibrium: 'Three plumb lines hang from the same beam. When the last comes to rest, the dial turns of its own accord.',
  'the-tripod': 'The Pythia sat on a bronze tripod at Delphi to speak for Apollo. Its three legs never touch, and it stands level on any floor. A fourth leg was made for it once, and it rocked.',
  'the-menagerie': 'A small enclosure for stones of every nature, from an alchemist\'s workroom. They are said to get along.',
  'the-unremarkable': 'A plain gray stone in a velvet box. Its owners have always insisted it was the best of them.',
  'second-life': 'An ember carried home in cupped hands. It was not finished yet.',
  'hall-of-mirrors': 'A room lined with mirrors, from the house of a Renaissance magus. Look into it long enough and you will see something that was never in front of it.',
  'gilded-lineage': 'Chrysopoeia is the Greek for gold-making. The alchemists of Alexandria wrote volumes on it, and the best of them warned their students that gold was not the point.',
  redoubled: 'The reddening, the last color of the alchemists\' work. After the black and the white came the red, and the work was done. This red pearl has grown twice since it was set, and the setting has been let out twice.',
  apprentice: 'The first lesson is a straight line. So is the last.',
  historian: 'Six daybooks, each beginning with the same date.',
  scavenger: 'A bird\'s nest from the eaves of a library, lined with torn drafts.',
  'ashes-to-ashes': 'Each name is crossed out in charcoal, made from the ashes of an old fire.',
  butcher: 'A cleaver from a monastery kitchen, where no scrap of anything went to waste.',
  miser: 'A purse with its clasp worn smooth and its lining untouched. It belonged to a friar who took the vow of poverty and found it easy.',
  'crimson-harvest': 'The orchard yields three garnets each autumn.',
  'blue-moon': 'A star chart with a second full moon inked into one month.',
  'emerald-ledger': 'A ledger bound in green leather. The book balances in spring.',
  understudy: 'Two masks hang from a single hook. The guilds put on a play every midwinter.',
  'haunted-ground': 'Three footsteps sounded after the door closed. Someone heard them, and wrote down where they stopped.',
  furnace: 'The athanor, the alchemists\' slow furnace, could burn for weeks on one filling. It gives back what the fire took.',
  'royal-blood': 'Two halves of a pearl, cut apart in an alchemist\'s workroom. They were once a single jewel, and they have not forgotten.',
  'kings-decree': 'The Emperor Rudolf II filled his court at Prague with alchemists and astrologers, and Dr. Dee came to it in 1584. His authority extends one seat beyond the throne.',
  'looking-glass': 'A disc of polished obsidian from Aztec Mexico. Horace Walpole, who owned it later, labeled it the black stone into which Dr. Dee used to call his spirits. It is now in the British Museum.',
  'common-man': 'Five neighbors brought a chair for the sixth.',
  ferryman: 'A copper coin for passage to the far shore. The Greeks put one in the mouth of the dead for Charon, and this ferryman never spent his.',
  'secret-passage': 'A map of a cloister, folded exactly in half. Where the folds meet there is a door no one drew.',
  'shopkeepers-favor': 'A bent key from the Shopkeeper\'s counter. He never asks for it back.',
  'last-rites': 'The final page of the rite is stitched to the first. The schools say the Magi meant to begin again the next night, and the next night never came.',
  'glass-house': 'Every pane was ground by one lens-maker. A hairline fracture runs from the roof to the latch.',
  survivor: 'A tally stick with a single notch, cut deep on the last night of a hard rite.',
  'event-horizon': 'A drawer from an instrument-maker\'s cabinet. No one has yet found the bottom of it, and three rulers have been lost trying.',
  'fools-gold': 'Pyrite. Every apprentice alchemist was fooled by it once, and it still rings like the real thing.',
  'compound-interest': 'A purse from a counting house where even the ink drew interest.',
  ransom: 'The empty seat was worth a small fortune.',
  bookends: 'A matched pair from a library. They stand at either end of the unruly volume.',
  crossroads: 'Two roads cross beneath a brass stud worn smooth on both sides.',
  'outer-watch': 'A sentry walks the outer square at dusk.',
  spindle: 'The thread goes straight through three layers of felt.',
  'corner-shop': 'A stall on the corner of a market street, with an awning over each bend in the road.',
  'night-shift': 'Lamp oil, for the work after midnight. Ficino wrote a whole book on the health of scholars who sit up this late.',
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
  'penny-pincher': 'The begging friars owned nothing else, and studied no worse for it.',
  foundling: 'A stranger takes the vacant chair.',
  'scrap-metal': 'The filings are weighed on their own scale.',
  tollbook: 'Each gilt mark has a numbered receipt.',
  'pocket-watch': 'A watch from a clockmaker\'s bench. It runs faster on an empty purse.',
  'tax-rebate': 'The monks gave a tenth of everything to the poor, and the poor, now and then, gave some of it back.',
  whetstone: 'A smooth groove runs the length of it.',
  satchel: 'A student\'s satchel. A hidden seam yields another pocket.',
  pilgrim: 'A scallop badge from the road to Santiago. Each mile is counted only once.',
  rainbow: 'A drop of glass. It shows every hue, as Newton showed that white light does.',
  painter: 'A brush from a painter\'s workroom. There is always paint left on it.',
  'borrowed-time': 'Tomorrow has sent its bill.',
  springboard: 'A long pole, bowed at the middle. It remembers the weight of a jump.',
  undertome: 'A book from the lowest shelf of a library. A missing name appears in its margin.',
  offering: 'An empty plinth from a chapel. It gives back time.',
  appraiser: 'A velvet tray from under the Shopkeeper\'s counter. He brings it out for the best pieces.',
  backstage: 'A narrow stair leads behind the curtain of the midwinter play.',
  'rain-check': 'A brass token, good until morning. The scriptorium gave them to scribes who finished early.',
  yardstick: 'The master measures the work by the stone still in his sleeve.',
  bellows: 'The alchemists who worked only for gold were called puffers, for the bellows they never put down. These belonged to one who learned better.',
  counterweight: 'A weight from an alchemist\'s balance. The scale tips toward the smallest.',
  sundial: 'A sundial from a cloister garden. The cuts on its face catch the morning sun.',
  needle: 'A needle on a silk thread. It points to the stone you seek.',
  vault: 'A strongbox from a goldsmith\'s shop. A second lock guards the interest.',
  gambler: 'Gerolamo Cardano, physician, astrologer and lifelong gambler, wrote the first book on the mathematics of chance, The Book on Games of Chance. It was printed nearly a century after his death.',
  smuggler: 'Letters that A. P. Sinnett received in the 1880s, by way of Madame Blavatsky, from Masters he never met. They arrived in unusual ways, and they are now in the British Library.',
  'revolving-door': 'Ramon Llull wrote nine letters, B to K, on circles of paper and turned them one inside another, so that every letter could meet every other. Each ring turns on its own.',
  'double-or-nothing': 'Aleister Crowley came into a fortune at twenty-one and had spent it on mountains, books and magic by middle age. The schools say he played best with empty pockets.',
  architect: 'The last joint completes the arch. The architect cut every point of the cloister by hand.',
  cabinet: 'A cabinet of curiosities with a false bottom in every drawer. The schools say the youngest of the Magi carried it west on his back, and that he has not set it down since.',
  timekeeper: 'A clock with one hand, which marks the centuries. The schools say it was already ticking when the Magi found it.',
  colorblind: 'Plutarch says the statue of the goddess at Sais bore the words: I am all that has been and is and shall be, and no mortal has lifted my veil. Blavatsky called her first book Isis Unveiled. One color vanishes behind it.',
  'devils-contract': 'In the old chapbook of 1587, Faust signs himself away in his own blood for twenty-four years of knowledge and pleasure. He learns, too late, that the second cost him the first.',
  'sleight-of-hand': 'A pair of gloves, both left. The street conjurers of every age have insisted they were a matched pair.',
  'spirit-lantern': 'By its pale flame the empty seats are seldom empty. The spiritualist circles of the last century sat in the dark for far less.',
  'the-last-word': 'A quill reserved for endings. When it writes, the whole page is read aloud again. The schools say the Magi wrote the last words of the rite with it.',
  'the-inheritance': 'A key handed down from the finest stone in the house to the newest one. Its last owner left it to an apprentice she never met.',
  'the-collectors-eye': 'A glass for counting the marks on a stone, from an alchemist\'s workroom. It has never lost count.',
  'the-unadorned': 'A plain frame with nothing in it. It was made that way on purpose.',
  'the-single-cut': 'One clean stroke, made with great care, and then the chisel was put away.',
  'the-lapidary': 'A cutter\'s loupe. The old lapidaries, the books of stones, give a virtue for every gem, and stones that pass beneath this glass come away a little heavier than they went in.',
  'the-prodigy': 'Every workroom has one stone the others are measured against. Its owner would not sell this one at any price.',
  'sympathetic-cut': 'Two marks cut to the same pattern. When one is struck, the other answers.',
  'chromatic-bridge': 'A footbridge in a scholar\'s garden, painted one color on each bank. Sound carries across it better than it should.',
  'ancient-foundation': 'A step from a fire temple, worn hollow by the feet of priests. Stones that rest on it gather something over time.',
  'the-junction': 'A stone where several roads meet. Anyone arriving is greeted by everyone already there.',
  'the-chisel': 'A mason\'s chisel from a cathedral yard, resharpened many times. Every board it has touched still bears its marks.',
  'the-long-road': 'A map of the road from Persia into Greece, on a strip long enough to be rolled. Pliny says Ostanes walked it with the army of Xerxes. No one has unrolled all of it.',
  'harmonic-crown': 'One string over a long box, with a bridge that slides. Pythagoras is said to have found the ratios of music on it, and Robert Fludd drew the whole universe as a single monochord, tuned by a hand from the clouds.',
  'the-returning-note': 'A note sent down the line comes back a little later and is heard once more. The schools say the Magi sang it at the fire temple, and that it is still coming back.',
  'the-collector': 'A cabinet with a drawer for each nature of stone, from an alchemist\'s workroom. The empty drawers are labeled too.',
  'crownless-fortune': 'A full purse with no crest on it. Its owner preferred not to say whose it had been.',
  'the-bargain': 'A tag in the Shopkeeper\'s hand, good for one small kindness each visit. He wrote the first of them for Ostanes.',
  'small-fortune': 'Nine points on a circle, joined by a triangle and a six-pointed line. Gurdjieff taught with it at Fontainebleau and called it a universal symbol, for anyone who could read it.',
  'the-grand-census': 'One stone, then two, then three, then four. The Pythagoreans called this triangle of ten the tetractys. In the Golden Verses, they swear by the one who gave it to them.',
  'the-hoarder': 'A heap of stones arranged with great care. Their owner knew each of them by name.',
  'the-dividend': 'A Spanish silver dollar, made to be cut into eight bits for change. Its owner always set one piece aside for later.',
  'the-mint': 'A die for striking coins, with three small colored stars on its face.',
  trinity: 'Three rings, each a different color, joined so that none of them can be taken away. The Emerald Tablet says Hermes is called Thrice-Great for having the three parts of the wisdom of the whole world.',
  monochrome: 'A stone painted in a single color, with great patience, many times over.',
  'the-wild-court': 'Two jesters at court, each dressed as the other. The Fool of the tarot is numbered zero, and belongs to no suit.',
  'the-pendulum': 'It swings one way, then the other, and seems happiest at the turn. The story goes that Galileo timed a swinging lamp against his pulse in the cathedral at Pisa.',
  'the-accompanist': 'A little lyre, always in tune. Michael Maier set each of the fifty emblems of his Atalanta Fugiens to music, so that the alchemy could be heard as well as seen.',
  'the-unplayed': 'Some stones are worth more while they are still in the hand.',
  'the-colorless-crown': 'A crown set with a clear prism. It belonged to no house and suited all of them.',
  'the-wastebasket': 'Woven from reed. Whatever is thrown into it lands more gently than expected.',
  'the-pawnbroker': 'Three gilt spheres that once hung above a stall in Lombard Street. It bought carved stones and asked few questions.',
  'the-kaleidoscope': 'David Brewster patented the kaleidoscope in 1817 and made almost nothing from it, because copies were sold everywhere at once. Turned slowly, this one shows the same three colors in an order no one has seen before.',
  'the-curator': 'A librarian\'s frame, for looking at two pages in the light before choosing either. Dr. Dee had some four thousand books and manuscripts at Mortlake to choose from.',
  'the-limners-brush': 'An illuminator\'s brush. Lady Frieda Harris painted the seventy-eight cards of Crowley\'s Thoth tarot with brushes like it, over five years.',
  'the-phoenix': 'Cast in a gilt that warms in the hand. The bird that burns and rises from its own ashes is one of the oldest emblems of the Stone, and the schools say the Magi called it the one thing their fires could not burn.',
  'the-inkwell': 'It has never been refilled, and it has never run dry.',
  'the-pelican': 'Alchemists called this vessel a pelican. Its two curved arms carried the rising vapour back into its own belly, drop by drop.',
  'philosophers-cabinet': 'In Natural Magic, Giambattista della Porta describes a chest lined with mirrors. When the pearls hanging from its arches stir, a whole treasury stirs with them.',
  'second-creation': 'Christiaan Huygens laid a piece of Iceland spar over a black line and saw two. As he turned the crystal, one line stayed still and the other traveled around it.',
  multiplication: 'The second stroke sounded before the chisel fell.',
  'master-engraver': 'His apprentice followed every groove a hair’s breadth to the left.',
  'the-censer': 'The brass bowl is cold. The smoke still carries the weight of every offering.',
  'the-undertaker': 'A small iron spade. It was used to lay stones to rest, never to bury them.',
  'the-chromatic-funeral': 'When the last school before yours closed, its students wore three colors, one for each thing that had passed. The urn bears all three.',
  'the-tallow-candle': 'A short candle of tallow, for nights when the oil ran out. It smokes a little, and it has never once gone out early.',
  'the-copper-nail': 'A copper nail driven through two beams at once. It is still bright where the hammer struck.',
  'the-overflowing-chalice': 'A pewter cup, filled to the brim for each student who finished the rite. The table it stood on has been stained ever since.',
  'the-ashen-coin': 'A coin raked from the ashes of an old fire. The face on it is gone, and the coin is warmer for it.',
  'the-worn-sandal': 'The sole is thin where the heel struck. Its owner walked a cloister every evening for years.',
  'the-winged-sandals': 'The cobbler copied the sandals of Mercury from an old engraving. He put them on the scales and watched the brass pan rise.',
  'the-wax-seal': 'A thin bone knife, for opening letters without breaking the wax. Hundreds wrote to the Rosicrucians asking to join, and no answer to any of them has ever been found.',
  'the-unfinished-work': 'A carving left half out of its block in a cathedral yard. Its maker went to fetch a finer chisel and did not come back.',
  'the-copper-crucible': 'The alembic is the head of a still, and its name comes through Arabic, al-anbiq. Copper turns green in this one, then gold, then copper again, and nobody is sure which came first.',
  'the-cartographer': 'A map of the road west, its edges still blank. The mapmaker said the rest of the world would not sit still for him.',
  'the-open-book': 'The Golden Dawn was founded on sixty leaves of rituals in a simple cipher, of uncertain origin. Whoever wrote them, they showed their readers what was coming, one grade at a time.',
  'the-silver-purse': 'Fine silver thread and a clasp that never sticks. A monk carried it to the night office every evening and never spent from it.',
  'the-broken-circle': 'A ring of bronze with one link missing. The missing link has turned up in three different schools.',
  'the-retort': 'A glass vessel with a long bent neck, from an alchemist\'s workroom. Whatever goes into it comes back out a little changed.',
  'the-wandering-sigil': 'Austin Osman Spare made a sigil by writing down a wish, striking out the repeated letters, folding the rest into one mark and then setting himself to forget it. This mark turns up somewhere new for every student.',
  'the-second-sun': 'A student once wrote that the sun rose twice on one morning. They wrote nothing else that week.',
  'the-black-key': 'Iron, blackened by handling. The schools say every Affliction is a lock cut to the shape of something the practitioner wants, and that this key turns in any of them once the want is seen for what it is.',
  'the-chromatic-testament': 'Three accounts of one evening, in three inks, in one hand. They differ in every particular, and their author swore to all three.',
  'the-self-cutting-burin': 'An engraver\'s tool from a cathedral workshop. It is always sharp, and each morning it lies somewhere else on the bench.',
  'the-lodestone': 'A dark stone that turns slowly to the north. William Gilbert\'s De Magnete, in 1600, called the whole earth a great lodestone, and small things on the table drift toward this one.',
  'the-palimpsest': 'A leaf scraped and written over many times. The Archimedes Palimpsest is a prayer book written over the only known copy of his Method, and every old line still shows faintly beneath the new.',
  'the-procession': 'Two small figures carved one behind the other. An anchorite counted them every morning for a year and wrote each time that they had moved.',
  'the-sacrificial-altar': 'A low slab of granite from a ruined temple, with a shallow groove worn across it. Someone began to cut a name into one corner, and thought better of it.',
  'the-unclosed-door': 'A door hung to swing both ways. The Hermetic books put the Eighth past the seven spheres, and the Ninth past the Eighth. Nobody has written what lies past the Ninth.',
  'the-invisible-thread': 'In the diagram, a single red silk thread passes through two red mills on opposite sides of the board.',
  'the-living-board': 'A board of green wood that has put out shoots along its lines. It was cut from a tree that grew in the ashes of a fire temple, and it still leans toward the east.',
  'the-empty-seat': 'At the rite one seat was always left empty, for the student who had not arrived yet. Every school since has done the same.',
  'the-alchemical-marriage': 'The third Rosicrucian pamphlet, printed at Strasbourg in 1616: seven days of a royal wedding in a castle, where a king and queen die and are brought back by alchemy. Its author, Johann Valentin Andreae, later called the whole affair a jest.',
  'the-inverted-world': 'Smaragdine means of emerald. The Emerald Tablet, first found in Arabic, says that what is below is like what is above, and Isaac Newton made his own translation of it.',
  'the-crooked-rule': 'A rule bent at the middle. The schools say the Magi measured the corners of the first board with it, and found them true.',
  'the-great-transmutation': 'The Magnum Opus, the alchemists\' name for the whole of their art, from the black to the red. Later Hermeticists read it as the remaking of the practitioner, with the furnace only a picture of it.',
};

/** The close of an Attempt that reached the end of the Ninth Measure. */
export const VICTORY = {
  title: 'The Ninth Is Complete',
  lines: [
    'You completed all nine Measures. Conclude your Attempt here or continue with your current stones, relics and upgrades.',
  ],
};

export const DEFEAT = {
  title: 'Attempt Over',
  lines: ['Choose New Attempt to select a board and device and start again at Measure I.'],
};

/** Said once, when an Attempt goes on past the Ninth Measure. */
export const BEYOND = {
  title: 'Beyond the Ninth',
  line: 'Your next stop is the Workshop. Prepare for Measure X.',
};

/**
 * What somebody wrote in the margin of each Omen's plate, in a brown hand. `~~words~~` were struck
 * out afterward; `|` starts a new line.
 */
export const PLATE_NOTES: Partial<Record<OmenId, string>> = {
  'short-measure': 'It struck eight, and then twelve.',
  'missing-points': 'Some would not light. I counted the others.',
  'empty-hand': 'Hand size ~~full~~ minus one.',
  'severance': 'Broken groove. The mill still scores.',
  'fading': 'Repeat a line for half points.',
  'stillness': 'Slide for half. Place for full.',
  'waning': '~~Full~~ Half retention.',
  'pale-stone': 'One nature lost its ability.',
  'dimmed-instrument': 'Device inactive.',
  'broken-serpent': 'Will not eat the same tail twice.',
  'great-silence': 'No resonance between mills.',
  'erasure': '~~Erased.~~ Visible, but inactive.',
  'closed-eye': '~~Broken.~~ Relics answer once.',
  'fixed-form': 'One extra stone in hand. No slides.',
  'false-geometry': '~~Mastery V.~~ Counts as I.',
  'unison': 'No Spectrum or Reflection.',
  'broken-circle': 'Four sides, no ring bonus.',
  'division': 'Only the higher score counted.',
  'extinguished': '~~Three times.~~ Once.',
  'black-sun': '~~An eclipse.~~ The moon was elsewhere.',
  'hollow': 'No relic bonuses.',
  'unwritten': 'All engravings inactive.',
  'great-forgetting': 'No formation bonuses.',
  'vanishing': '~~Open.~~ Sealed by a mill.',
  'ninth-seal': '~~All shut.~~ Check each Seal.',
  'unchanging': '~~Slide back.~~ Stone fixed.',
  'eclipse': '~~Triple.~~ Onyx gives no bonus.',
  'dissonance': '~~Echo.~~ No second score.',
  'alchemists-folly': '~~Gold by morning.~~ Very hot pebbles.',
  'afterimage': 'Half now. Half across.',
  'borrowed-shelf': '~~Lost.~~ Lent.',
  'unfinished-figure': 'Three lines, and one through them.',
};

/** Whose hand a note in the Codex's margin is in. Three unsigned copyists, each in an ink of their own, and the Shopkeeper. */
export type MarginHand = 'a' | 'b' | 'c' | 'keeper';

export interface MarginNote {
  /** Where in the Codex it is written: a place the Codex names (see `codexMarkup`). */
  at: string;
  hand: MarginHand;
  /** The words. `~~words~~` were struck out afterward. */
  text: string;
  /** Written underneath later, in another hand. */
  reply?: { hand: MarginHand; text: string };
}

/**
 * What the copyists wrote in the Codex's margins, and what the Shopkeeper added. Hand a is careful
 * and brown, a geometer's; hand b is quick and red, an alchemist's; hand c is a later reader in blue
 * pencil who cannot leave the others alone. The Shopkeeper writes on little cards and pins them in.
 * None of it is needed to play, and none of it says a rule.
 */
export const CODEX_MARGINS: readonly MarginNote[] = [
  { at: 'opening-6', hand: 'a', text: 'I made it to the eighth.', reply: { hand: 'c', text: 'Try moving the middle stone back.' } },
  { at: 'opening-7', hand: 'keeper', text: 'I was. The kettle had only just boiled.' },
  { at: 'lineage-pythagoras', hand: 'a', text: 'He heard it ring. Proved is too strong.', reply: { hand: 'b', text: 'Hearing it is proof enough.' } },
  { at: 'lineage-dee', hand: 'c', text: '~~His board had ten points.~~ Nine. Always nine.' },
  { at: 'lineage-theosophists', hand: 'keeper', text: 'The scorch on this page is Madame Blavatsky\'s. She read standing up.' },
  { at: 'practice-mill', hand: 'a', text: 'Two stones only agree. Three make a statement.' },
  { at: 'practice-resonance', hand: 'c', text: 'It sounds higher because it is pleased.', reply: { hand: 'a', text: 'Strings are not pleased.' } },
  { at: 'tradition-0', hand: 'a', text: 'Draw it carefully and it will tell you.' },
  { at: 'tradition-1', hand: 'b', text: 'Live with it and it will tell you.' },
  { at: 'tradition-2', hand: 'c', text: 'Hush.' },
  { at: 'stones', hand: 'b', text: '~~A stone can be taught.~~ A stone can be cultivated. It cannot be taught.' },
  { at: 'stones-natures', hand: 'keeper', text: 'I have a Pearl older than the sea it came out of. I have stopped asking it how.' },
  { at: 'engravings', hand: 'a', text: 'The first one was cut upside down. It worked anyway.' },
  { at: 'services', hand: 'keeper', text: 'While you wait, yes. There is tea, if the kettle is in a good mood.' },
  { at: 'relics', hand: 'keeper', text: 'Most of these have been sold before, some of them twice. They find their way back.' },
  { at: 'relics-entries', hand: 'b', text: 'Never polish the Hall of Mirrors.', reply: { hand: 'c', text: 'Why not?' } },
  { at: 'boards', hand: 'a', text: 'Forty years on the Ascetic. Not long enough.' },
  { at: 'devices', hand: 'b', text: 'The Balance is ~~never~~ seldom wrong.' },
  { at: 'formations-breakthrough', hand: 'a', text: 'Prop. III is wrong.', reply: { hand: 'c', text: 'It is right. You drew it wrong.' } },
  { at: 'omens', hand: 'a', text: 'Every one of mine came in through a door I had left open.', reply: { hand: 'b', text: 'Mine too.' } },
  { at: 'omens-tiers', hand: 'keeper', text: 'It doesn\'t want to be read, you know. Don\'t take it personally.' },
];
