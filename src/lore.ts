import { RELIC_DEFS, RELIC_IDS } from './game/defs';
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
  eternal: 'Several surviving illustrations depict the same stone at different points in history.',
};

const HAND: Partial<Record<RelicId, string>> = {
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
};

export const RELIC_FLAVOR = Object.fromEntries(
  RELIC_IDS.map((id) => [id, HAND[id] ?? `${RELIC_DEFS[id].name} appears in a later hand, with no account of who made it.`]),
) as Record<RelicId, string>;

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
