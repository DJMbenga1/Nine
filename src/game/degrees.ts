import { targetExactForRound } from './defs';

export const DEGREES = [
  ['Ordinary', 'Complete the Ninth with any board and device to open Degree I.'],
  ['The Light Purse', 'Begin with $1 less. Targets from Measure II to IX rise by 5%. The Shopkeeper may offer a proposition. Adds Vigil.'],
  ['The Gathering Dark', 'Three kinds of Affliction are more likely in IV (35%) and V (50%). Adds The Offering Bowl.'],
  ['The First Seal', 'Measure III opens at twice the target. Three distinct lines break the Seal.'],
  ["The Shopkeeper’s Due", 'Paid restocks cost $1 more. They start at $3 before discounts and rise by $2 each time. Adds Wet Ash.'],
  ['The Fading Light', 'Two Auspices instead of three in Measures V and VII. Deeper Measures open after Omens III and VI.'],
  ['The Second Seal', 'Measure VI opens at twice the target. Four distinct lines break the Seal. Adds Capstone.'],
  ['The Diminishing Reward', 'Spare actions pay at most $2 per Measure.'],
  ['The Shortening Hour', 'Begin Measure VII with one fewer action. Adds Pilgrim’s Seal.'],
  ['The Third Seal', 'Measure IX opens at twice the target. Five distinct lines break the Seal.'],
  ['The Bare Shelf', 'The Workshop never sets out a second relic. Omen rewards stand apart. Adds Undercroft.'],
  ['The New Price Tags', 'Relics cost $1 more.'],
  ['The Stopped Clock', 'Begin Measure VIII with one fewer action. Adds The Weir.'],
  ['The Early Dark', 'Each Measure before the Ninth carries the Afflictions of the one after it.'],
  ['The Thin Blessing', 'Overcoming an Omen pays $2 less. Adds the Sacrificial Seal.'],
  ['The Thicker Wax', 'Each Seal takes one more distinct line to break.'],
  ['The Closed Drawer', 'Begin without a starting relic. Adds The Ratchet.'],
  ['The Steeper Stair', 'Targets from Measure IV to IX rise by a further 10%.'],
  ['The Double Ninth', 'Two Omens fall on Measure IX. Adds Fading Glass.'],
] as const;

export const LAST_DEGREE = DEGREES.length - 1;

export function validDegree(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value < DEGREES.length;
}

export function sealSize(round: number, degree = 0): number {
  return round <= degree && (round === 3 || round === 6 || round === 9) ? 2 + round / 3 + Number(degree >= 15) : 0;
}

/**
 * How far the Degrees raise a target, in percent. 5% at I and 1% more every third Degree, to 10% at XVI.
 * The Steeper Stair adds its 10% to that, so XVIII asks 20% more of IV to IX.
 * Measure I keeps its target: there is no Workshop before it, so a poor deal has no answer.
 */
export function targetRise(round: number, degree = 0): number {
  if (degree < 1 || round < 2 || round > 9) return 0;
  return 5 + Math.floor((degree - 1) / 3) + (degree >= 17 && round >= 4 ? 10 : 0);
}

/** Round once from the base so thirds never accumulate rounding error. */
export function openingTarget(round: number, degree = 0, lines = 0): string {
  const exact = targetExactForRound(round);
  const rise = targetRise(round, degree);
  // Whole numbers until the last step, so an exact half always rounds up.
  const base = rise ? String(Math.round(Number(exact) * (100 + rise) / 100)) : exact;
  const size = sealSize(round, degree);
  return size && lines < size ? String(Math.round(Number(base) * (2 * size - lines) / size)) : base;
}

/** The target once its Seal, if it has one, is broken. */
export function brokenTarget(round: number, degree = 0): string {
  return openingTarget(round, degree, sealSize(round, degree));
}
