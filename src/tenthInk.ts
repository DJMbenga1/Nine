import { tellMystery } from './achievements';
import { bellFinds } from './fourthBell';
import { SECRET_OMENS, isSecretOmen, type SecretOmen } from './game/ash';
import { changedElsewhere, keepStored, storage } from './storage';

/**
 * The Tenth Ink, the sixth of the Great Mysteries. After an Attempt goes Beyond the Ninth the study's moth
 * settles on empty paper. By the candle there are drawings where it sits. They lead to three Omen plates,
 * the plates to a picture of the study, the picture to a bottle, and the bottle to ash.
 */

const KEY = 'ninefold-tenth-ink-v1';

/** Where the moth sits, and what was drawn there. */
export const PERCHES = ['codex', 'window', 'portrait'] as const;
export type Perch = typeof PERCHES[number];

/** What is not the same in the picture. The bottle can only be seen once the other eight are right. */
export const DIFFERENCES = ['glass', 'book', 'stones', 'candle', 'portrait', 'bell', 'star', 'rings', 'bottle'] as const;
export type Difference = typeof DIFFERENCES[number];

export const THINGS = ['ash', 'water', 'feather'] as const;
export type Thing = typeof THINGS[number];

/** The three blue stones in the picture, from The First Lesson: a whole side, its middle stone free to come in. */
export const PICTURE_LINE = [2, 3, 4] as const;

export interface TenthFinds {
  /** An Attempt has been carried on Beyond the Ninth. */
  beyond: boolean;
  /** Which perch the moth is on. */
  moth: number;
  marks: Perch[];
  /** The three plates have been laid together, and the picture has come up. */
  proof: boolean;
  right: Difference[];
  things: Thing[];
  ink: boolean;
  /** Ash sight is on. */
  sight: boolean;
  /** The Omens found on the backs of the plates. */
  backs: SecretOmen[];
  invited: SecretOmen | null;
}

const fresh = (): TenthFinds => ({ beyond: false, moth: 0, marks: [], proof: false, right: [], things: [], ink: false, sight: false, backs: [], invited: null });
let finds: TenthFinds | null = null;

const among = <T extends string>(all: readonly T[], value: unknown): T[] => (Array.isArray(value) ? all.filter((id) => value.includes(id)) : []);

export function tenthFinds(): Readonly<TenthFinds> {
  if (!changedElsewhere(KEY) && finds) return finds;
  finds = fresh();
  try {
    const saved = JSON.parse(storage().getItem(KEY) ?? 'null');
    if (saved && typeof saved === 'object') {
      const marks = among(PERCHES, saved.marks);
      const proof = marks.length === PERCHES.length && saved.proof === true;
      const eight = proof ? among(DIFFERENCES, saved.right) : [];
      const right = eight.length < DIFFERENCES.length ? eight.filter((id) => id !== 'bottle') : eight;
      const bottle = right.length === DIFFERENCES.length;
      const things = bottle ? among(THINGS, saved.things) : [];
      const ink = things.length === THINGS.length && saved.ink === true;
      const backs = ink ? among(SECRET_OMENS, saved.backs) : [];
      finds = {
        beyond: saved.beyond === true,
        moth: Number.isInteger(saved.moth) && saved.moth >= 0 ? saved.moth % PERCHES.length : 0,
        marks, proof, right, things, ink,
        sight: ink && saved.sight === true,
        backs,
        invited: isSecretOmen(saved.invited) && backs.includes(saved.invited) ? saved.invited : null,
      };
    }
  } catch { /* Without storage it lasts while the game is open. */ }
  return finds;
}

function keep(change: Partial<TenthFinds>): void {
  finds = { ...tenthFinds(), ...change };
  try { keepStored(KEY, JSON.stringify(finds)); } catch { /* As above. */ }
}

export function noteBeyond(): void {
  if (!tenthFinds().beyond) keep({ beyond: true });
}

export type Stage = 'asleep' | 'moth' | 'plates' | 'picture' | 'bottle' | 'ink';
/** It waits for the room downstairs: the plates are laid together on the table there. */
export function tenthStage(): Stage {
  const { beyond, marks, proof, right, ink } = tenthFinds();
  if (ink) return 'ink';
  if (right.length === DIFFERENCES.length) return 'bottle';
  if (proof) return 'picture';
  if (!beyond || !bellFinds().open) return 'asleep';
  return marks.length === PERCHES.length ? 'plates' : 'moth';
}

/* ───────────── the moth ───────────── */

export const perch = (): Perch => PERCHES[tenthFinds().moth];

/** It goes to the next empty place, and round again. */
export function disturbMoth(): Perch {
  keep({ moth: (tenthFinds().moth + 1) % PERCHES.length });
  return perch();
}

/** The drawing where it sits has been seen by the candle. True if it is new. */
export function seeMark(at: Perch): boolean {
  const { marks } = tenthFinds();
  if (tenthStage() !== 'moth' || marks.includes(at)) return false;
  keep({ marks: PERCHES.filter((id) => id === at || marks.includes(id)) });
  return true;
}

/* ───────────── the three plates ───────────── */

/** Eighths of a turn clockwise at which The Black Sun lights the case behind the ladder. */
export const SUN_TURN = 7;

/** Lay the blank plate over the other two. */
export function layPlates(turn: number): boolean {
  if (tenthStage() !== 'plates' || ((turn % 8) + 8) % 8 !== SUN_TURN) return false;
  keep({ proof: true });
  return true;
}

/* ───────────── the picture ───────────── */

export const needs = (id: Difference): boolean => tenthStage() === 'picture' && !tenthFinds().right.includes(id)
  && (id !== 'bottle' || tenthFinds().right.length === DIFFERENCES.length - 1);

export function putRight(id: Difference): boolean {
  if (!needs(id)) return false;
  keep({ right: DIFFERENCES.filter((one) => one === id || tenthFinds().right.includes(one)) });
  return true;
}

/** The three blue stones stand where they stand in the picture. */
export const stonesRight = (stones: ReadonlyMap<number, string>): boolean => PICTURE_LINE.every((point) => stones.get(point) === 'blue');

/* ───────────── the ink ───────────── */

export function takeThing(id: Thing): boolean {
  const { things } = tenthFinds();
  if (tenthStage() !== 'bottle' || things.includes(id)) return false;
  keep({ things: THINGS.filter((one) => one === id || things.includes(one)) });
  return true;
}

/** Charge the still. It has to be burned, then drowned, then given something to write with. */
export function distill(order: readonly Thing[]): boolean {
  if (tenthStage() !== 'bottle' || tenthFinds().things.length < THINGS.length || order.join() !== THINGS.join()) return false;
  keep({ ink: true, sight: true });
  tellMystery('TENTH_INK');
  return true;
}

export const ashSight = (): boolean => tenthFinds().sight;
export function setSight(on: boolean): void {
  if (tenthFinds().ink) keep({ sight: on });
}

/* ───────────── the three that are not counted ───────────── */

/** The plate each of them was drawn on the back of. */
export const BACK_OF = { 'black-sun': 'afterimage', 'great-forgetting': 'borrowed-shelf', unwritten: 'unfinished-figure' } as const satisfies Record<string, SecretOmen>;
export type FrontPlate = keyof typeof BACK_OF;

export function seeBack(front: FrontPlate): boolean {
  const { backs } = tenthFinds();
  if (!ashSight() || backs.includes(BACK_OF[front])) return false;
  keep({ backs: SECRET_OMENS.filter((id) => id === BACK_OF[front] || backs.includes(id)) });
  return true;
}

/** Ask one to the Ninth of every Attempt begun from now on, or none. */
export function invite(id: SecretOmen | null): void {
  if (id === null || tenthFinds().backs.includes(id)) keep({ invited: id });
}

/** For tests: read storage again, or forget everything. */
export function resetTenthInk(all = false): void {
  finds = null;
  if (all) try { storage().removeItem(KEY); } catch { /* Nothing was kept. */ }
}
