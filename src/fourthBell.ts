import { tellMystery } from './achievements';
import type { Color } from './game/types';
import { changedElsewhere, keepStored, storage } from './storage';

/**
 * The Fourth Bell, first of the Great Mysteries (docs/great-mysteries.md). Pythagoras is said to have
 * found the intervals in four weights, 12, 9, 8 and 6. Three bells of those weights hang in the study
 * and in The Carillon, and the hook between the first two is empty. The tag tied to the wrapped bell
 * gives a peal for the three; rung in the study, it is answered from below by the ninth weight, and a
 * panel comes ajar. The figure inside it is set with the stones on the study's own board.
 *
 * What has been found is kept for good, apart from any Attempt. Nothing here waits or can be missed.
 */

export interface Bell {
  weight: 12 | 8 | 6;
  numeral: 'XII' | 'VIII' | 'VI';
  /** Semitones above the heaviest bell: a fifth, and an octave. */
  step: number;
  name: string;
}

export const BELLS: readonly Bell[] = [
  { weight: 12, numeral: 'XII', step: 0, name: 'large' },
  { weight: 8, numeral: 'VIII', step: 7, name: 'middle' },
  { weight: 6, numeral: 'VI', step: 12, name: 'small' },
];

/** The bell that is not there: a fourth above the heaviest. */
export const NINTH_STEP = 5;

/** The peal on the back of the tag. */
export const PEAL: readonly Bell['weight'][] = [12, 6, 8, 6, 12];

/** The panel's figure: a post of red down the west side of the outer square, a post of blue down the east. */
export const DOOR: readonly { color: 'red' | 'blue'; points: readonly number[] }[] = [
  { color: 'red', points: [0, 7, 6] },
  { color: 'blue', points: [2, 3, 4] },
];

export function doorSet(stones: Iterable<readonly [number, Color]>): boolean {
  const on = new Map(stones);
  return DOOR.every(({ color, points }) => points.every((point) => on.get(point) === color));
}

export interface BellFinds {
  /** The tag has been turned over. */
  turned: boolean;
  /** The peal was rung, and the panel is ajar. */
  rung: boolean;
  /** The stair is open. */
  open: boolean;
  /** Times the practitioner has gone down. */
  visits: number;
}

const KEY = 'ninefold-fourth-bell-v1';
const NONE: BellFinds = { turned: false, rung: false, open: false, visits: 0 };

let finds: BellFinds | null = null;
let pealed: number[] = [];

export function bellFinds(): Readonly<BellFinds> {
  if (!changedElsewhere(KEY) && finds) return finds;
  finds = { ...NONE };
  try {
    const saved = JSON.parse(storage().getItem(KEY) ?? 'null');
    if (saved && typeof saved === 'object') {
      const visits = Number.isSafeInteger(saved.visits) && saved.visits > 0 ? saved.visits : 0;
      const open = saved.open === true;
      finds = { turned: saved.turned === true, rung: open || saved.rung === true, open, visits };
    }
  } catch { /* Without storage the finds last while the game is open. */ }
  return finds;
}

function keep(change: Partial<BellFinds>): void {
  finds = { ...bellFinds(), ...change };
  try {
    keepStored(KEY, JSON.stringify(finds));
  } catch { /* As above. */ }
}

export function turnTag(): void {
  if (!bellFinds().turned) keep({ turned: true });
}

/** Ring a bell. True when it ends the tag's peal: any earlier strokes, and any pauses, are forgiven. */
export function ringBell(weight: Bell['weight']): boolean {
  pealed = [...pealed, weight].slice(-PEAL.length);
  if (pealed.length < PEAL.length || !PEAL.every((stroke, i) => stroke === pealed[i])) return false;
  pealed = [];
  if (!bellFinds().rung) keep({ rung: true });
  return true;
}

/** Look at the study's board. True only as the stair opens. */
export function tryDoor(stones: Iterable<readonly [number, Color]>): boolean {
  const { rung, open } = bellFinds();
  if (!rung || open || !doorSet(stones)) return false;
  keep({ open: true });
  tellMystery('FOURTH_BELL');
  return true;
}

export function goDown(): number {
  keep({ visits: bellFinds().visits + 1 });
  return bellFinds().visits;
}

/** Forget what is held in memory, so the next look reads storage again (for tests). */
export function resetBell(): void {
  finds = null;
  pealed = [];
}
