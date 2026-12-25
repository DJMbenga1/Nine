import { BOARD_IDS, HIDDEN_BOARD_IDS } from './game/boards';
import { HIDDEN_INSTRUMENT_IDS, INSTRUMENT_IDS } from './game/instruments';
import { LAST_DEGREE, validDegree } from './game/degrees';
import { loadProfile, saveProfile, type Marks } from './profile';
import type { BoardId, InstrumentId } from './game/types';

export interface DegreeBook {
  unlocked: number;
  marks: Marks;
}

export function loadDegrees(keptNinth: boolean): DegreeBook {
  // The old Séance room proves a win, but does not say which pair earned it.
  const { marks } = loadProfile();
  const best = Math.max(keptNinth ? 0 : -1, ...Object.values(marks));
  return { unlocked: Math.min(LAST_DEGREE, best + 1), marks };
}

export function keepNinth(book: DegreeBook, board: BoardId, device: InstrumentId, degree: number): boolean {
  if (!validDegree(degree) || degree > book.unlocked) return false;
  const pair = `${board}/${device}` as const;
  book.marks[pair] = Math.max(degree, book.marks[pair] ?? 0);
  const advance = degree === book.unlocked && degree < LAST_DEGREE;
  if (advance) book.unlocked++;
  return advance;
}

export function saveDegrees(book: DegreeBook): boolean {
  if (!saveProfile({ marks: book.marks })) return false;
  syncDegrees(book);
  return true;
}

/** Take up better marks from other tabs. Any this one could not save are kept. */
export function syncDegrees(book: DegreeBook): void {
  const saved = loadDegrees(false);
  for (const [pair, degree] of Object.entries(saved.marks) as [keyof Marks, number][]) {
    book.marks[pair] = Math.max(degree, book.marks[pair] ?? 0);
  }
  book.unlocked = Math.max(book.unlocked, saved.unlocked);
}

export function bestMark(book: DegreeBook, board?: BoardId, device?: InstrumentId): number {
  let best = -1;
  for (const b of board ? [board] : [...BOARD_IDS, ...HIDDEN_BOARD_IDS]) for (const i of device ? [device] : [...INSTRUMENT_IDS, ...HIDDEN_INSTRUMENT_IDS]) {
    best = Math.max(best, book.marks[`${b}/${i}`] ?? -1);
  }
  return best;
}
