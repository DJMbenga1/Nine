import { storage } from './storage';
import { BOARD_IDS } from './game/boards';
import { INSTRUMENT_IDS } from './game/instruments';
import { validDegree } from './game/degrees';
import type { BoardId, InstrumentId } from './game/types';

export type Marks = Partial<Record<`${BoardId}/${InstrumentId}`, number>>;
export interface DegreeBook {
  unlocked: number;
  marks: Marks;
}

const key = 'ninefold-degrees-v1';

export function loadDegrees(keptNinth: boolean): DegreeBook {
  // The old Séance room proves a win, but does not say which pair earned it.
  const book: DegreeBook = { unlocked: keptNinth ? 1 : 0, marks: {} };
  try {
    const saved = JSON.parse(storage().getItem(key) ?? '{}');
    for (const board of BOARD_IDS) for (const device of INSTRUMENT_IDS) {
      const pair = `${board}/${device}` as const;
      const best = saved?.[pair];
      if (validDegree(best)) {
        book.marks[pair] = best;
        book.unlocked = Math.max(book.unlocked, Math.min(9, best + 1));
      }
    }
  } catch { /* A session can still progress without storage. */ }
  return book;
}

export function keepNinth(book: DegreeBook, board: BoardId, device: InstrumentId, degree: number): boolean {
  if (!validDegree(degree) || degree > book.unlocked) return false;
  const pair = `${board}/${device}` as const;
  book.marks[pair] = Math.max(degree, book.marks[pair] ?? 0);
  const advance = degree === book.unlocked && degree < 9;
  if (advance) book.unlocked++;
  return advance;
}

export function saveDegrees(book: DegreeBook): boolean {
  // Preserve better marks from other tabs.
  const saved = loadDegrees(false);
  for (const board of BOARD_IDS) for (const device of INSTRUMENT_IDS) {
    const pair = `${board}/${device}` as const;
    const best = saved.marks[pair];
    if (best != null) book.marks[pair] = Math.max(best, book.marks[pair] ?? 0);
  }
  book.unlocked = Math.max(book.unlocked, saved.unlocked);
  try {
    storage().setItem(key, JSON.stringify(book.marks));
    return true;
  } catch { return false; }
}

export function bestMark(book: DegreeBook, board?: BoardId, device?: InstrumentId): number {
  let best = -1;
  for (const b of board ? [board] : BOARD_IDS) for (const i of device ? [device] : INSTRUMENT_IDS) {
    best = Math.max(best, book.marks[`${b}/${i}`] ?? -1);
  }
  return best;
}
