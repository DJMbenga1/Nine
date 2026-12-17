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
] as const;

export function validDegree(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value < DEGREES.length;
}

export function sealSize(round: number, degree = 0): number {
  return round <= degree && (round === 3 || round === 6 || round === 9) ? 2 + round / 3 : 0;
}

/** Round once from the base so thirds never accumulate rounding error. */
export function openingTarget(round: number, degree = 0, lines = 0): string {
  const base = targetExactForRound(round);
  const size = sealSize(round, degree);
  return size && lines < size ? String(Math.round(Number(base) * (2 * size - lines) / size)) : base;
}
