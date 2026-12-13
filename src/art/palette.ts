import type { Color } from '../game/types';

/**
 * The Nine Inks. Every pixel of Ninefold is one of these, or one of these
 * laid thinly over another. No blends between them: shading is done the way
 * an engraver does it, with lines.
 *
 * A tenth ink, ash, is kept back. It appears only where something cannot be
 * accounted for: Beyond the Ninth, and the Omens when they come. It is never
 * used for a stone, a price or a rule.
 */
export const INK = {
  lacquer: '#17120d',
  umber: '#3b2a1d',
  bone: '#e8dbbd',
  vellum: '#c9b48a',
  brass: '#b38a3e',
  gilt: '#ecd08a',
  oxblood: '#8e2c22',
  lapis: '#24466f',
  verdigris: '#2f6b57',
  ash: '#74677f',
} as const;

export type InkName = keyof typeof INK;

/**
 * The enamels of the devices, and of the study's title that is drawn to stand beside them: brass
 * as it looks under a lamp, enamel as it looks when it is new. Brighter than the nine inks, and kept
 * to things that are made, polished and set with stones: the six devices, the title's medallion and
 * the plates of the main menu. The table, the pages and every rule keep to the nine.
 */
export const ENAMEL = {
  gold: '#ffcf62',
  light: '#fff2bf',
  /** The burnt edge of a brass rim. */
  rim: '#b77428',
  /** The night-blue face of the astrolabe. */
  night: '#122552',
  sky: '#77baf1',
  sapphire: '#339cde',
  ruby: '#e55332',
  jade: '#53d087',
  /** Deep fields for the menu's plates: oxblood and verdigris fired dark, beside the night. */
  garnet: '#5a1914',
  forest: '#123d31',
} as const;

export const INK_NOTES: Record<InkName, string> = {
  lacquer: 'Soot: the case, the needles, every cut line. Warm black, never pure.',
  umber: 'Wood, leather, the shadow side of brass.',
  bone: 'The dial face and every page. Aged ivory, not white.',
  vellum: 'Old paper, worn edges, text that should step back.',
  brass: 'Aged brass: bezels, rivets, frames, the instruments.',
  gilt: 'Candlelight on brass. Used for what matters now.',
  oxblood: 'Red stones. Warm accents. The far end of a gauge.',
  lapis: 'Blue stones. Ruled lines in the notebook.',
  verdigris: 'Green stones. Felt. Brass that has been loved too long.',
  ash: 'The tenth ink, saved for last. Only for what cannot be accounted for.',
};

/** One ink per stone colour. A prismatic stone is all three; where one line must stand for it, gilt does. */
export const STONE_INK: Record<Color, string> = {
  red: INK.oxblood,
  blue: INK.lapis,
  green: INK.verdigris,
  prismatic: INK.gilt,
};

/** CSS custom properties so the stylesheet draws from the same nine pots. */
export function paletteCss(): string {
  return Object.entries(INK).map(([name, value]) => `--${name}:${value};`).join('');
}
