/**
 * The Omen framework. Omens fall on the third, sixth and ninth Measures of an Attempt; the one on
 * the Ninth is the Final Omen. This file says only where they fall and how each is signed. No Omen
 * changes play yet: when one does, its restriction will be stated plainly beside its sign, and
 * nothing here will draw on the game's seed.
 */

export type OmenId =
  | 'eclipse'
  | 'closed-eye'
  | 'broken-form'
  | 'severed-ring'
  | 'empty-circle'
  | 'extinguished'
  | 'interrupted'
  | 'marginal';

export interface OmenDef {
  id: OmenId;
  name: string;
  /** What the sign shows, for the art reference and for screen readers. */
  sign: string;
}

export const OMENS: Record<OmenId, OmenDef> = {
  eclipse: { id: 'eclipse', name: 'The Eclipsed Sun', sign: 'A sun with a dark disc across it.' },
  'closed-eye': { id: 'closed-eye', name: 'The Closed Eye', sign: 'An eye, shut.' },
  'broken-form': { id: 'broken-form', name: 'The Broken Form', sign: 'A triangle with one side out of place.' },
  'severed-ring': { id: 'severed-ring', name: 'The Severed Ring', sign: 'A ring cut through, its ends apart.' },
  'empty-circle': { id: 'empty-circle', name: 'The Empty Circle', sign: 'A circle around nothing.' },
  extinguished: { id: 'extinguished', name: 'The Extinguished Candle', sign: 'A candle with smoke where the flame was.' },
  interrupted: { id: 'interrupted', name: 'The Interrupted Phrase', sign: 'Lines of writing that stop mid-line.' },
  marginal: { id: 'marginal', name: 'The Figure in the Margin', sign: 'A small figure at the edge of a page.' },
};

export const OMEN_IDS = Object.keys(OMENS) as OmenId[];

/** The Measures on which an Omen falls. */
export const OMEN_MEASURES: readonly number[] = [3, 6, 9];

export type OmenKind = 'omen' | 'final';

/** Whether an Omen falls on this Measure. Beyond the Ninth the manuscripts are silent, and so is this. */
export function omenAt(round: number): OmenKind | null {
  if (!OMEN_MEASURES.includes(round)) return null;
  return round === 9 ? 'final' : 'omen';
}
