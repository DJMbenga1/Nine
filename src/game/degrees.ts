import { targetExactForRound } from './defs';

export const DEGREES = [
  ['Ordinary', 'Keep the Ninth with any board and device to open Degree I.'],
  ['The Light Purse', 'Begin with $1 less.'],
  ['The Gathering Dark', 'Three kinds of Affliction are more likely in IV (35%) and V (50%).'],
  ['The First Seal', 'Measure III opens at twice the target. Three distinct lines break the Seal.'],
  ["The Shopkeeper’s Due", 'Paid restocks cost $1 more. They start at $3 before discounts and rise by $2 each time.'],
  ['The Fading Light', 'Two Auspices instead of three in Measures V and VII.'],
  ['The Second Seal', 'Measure VI opens at twice the target. Four distinct lines break the Seal.'],
  ['The Diminishing Reward', 'Spare actions pay at most $2 per Measure.'],
  ['The Shortening Hour', 'Begin Measure VII with one fewer action.'],
  ['The Third Seal', 'Measure IX opens at twice the target. Five distinct lines break the Seal.'],
  ['The Bare Shelf', 'The Workshop never sets out a second relic. Omen rewards stand apart.'],
  ['The New Price Tags', 'Relics cost $1 more.'],
  ['The Stopped Clock', 'Begin Measure VIII with one fewer action.'],
  ['The Early Dark', 'Each Measure before the Ninth carries the Afflictions of the one after it.'],
  ['The Thin Blessing', 'Overcoming an Omen pays $2 less.'],
  ['The Thicker Wax', 'Each Seal takes one more distinct line to break.'],
  ['The Closed Drawer', 'Begin without a starting relic.'],
  ['The Steeper Stair', 'Targets from Measure IV to IX rise by 10%.'],
  ['The Double Ninth', 'Two Omens fall on Measure IX.'],
] as const;

export const LAST_DEGREE = DEGREES.length - 1;

export function validDegree(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value < DEGREES.length;
}

export function sealSize(round: number, degree = 0): number {
  return round <= degree && (round === 3 || round === 6 || round === 9) ? 2 + round / 3 + Number(degree >= 15) : 0;
}

/** Round once from the base so thirds never accumulate rounding error. */
export function openingTarget(round: number, degree = 0, lines = 0): string {
  const exact = targetExactForRound(round);
  const base = degree >= 17 && round >= 4 && round <= 9 ? String(Math.round(Number(exact) * 1.1)) : exact;
  const size = sealSize(round, degree);
  return size && lines < size ? String(Math.round(Number(base) * (2 * size - lines) / size)) : base;
}

/** The target once its Seal, if it has one, is broken. */
export function brokenTarget(round: number, degree = 0): string {
  return openingTarget(round, degree, sealSize(round, degree));
}
