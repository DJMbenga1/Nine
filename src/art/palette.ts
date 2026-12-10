import type { Color } from '../game/types';

/**
 * The Nine Inks. Every pixel of Ninefold is one of these, or one of these
 * laid thinly over another. No tenth colour, no blends between them:
 * shading is done the way an engraver does it, with lines.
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
} as const;

export type InkName = keyof typeof INK;

export const INK_NOTES: Record<InkName, string> = {
  lacquer: 'The casing, the needles, every cut line. Warm black, never pure.',
  umber: 'Wood, leather, the shadow side of brass.',
  bone: 'The dial face and every page. Aged ivory, not white.',
  vellum: 'Old paper, worn edges, text that should step back.',
  brass: 'Bezels, rivets, frames. The instrument itself.',
  gilt: 'Polished brass where the light lands. Used for what matters now.',
  oxblood: 'Red stones. Warnings. The overload zone.',
  lapis: 'Blue stones. Ruled lines in the notebook.',
  verdigris: 'Green stones. Felt. Brass that has been loved too long.',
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
