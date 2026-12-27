import { readPoints, validRecord, validRings, writePoints } from './attempt';
import { boardOf } from './game/board';
import type { BoardId } from './game/types';
import type { Reckoned } from './reckoning';
import { changedElsewhere, keepStored, storage } from './storage';

/**
 * The practitioner's nine best scoring actions, across every Attempt, each with its whole reckoning.
 * They are kept from the first Attempt on. The book that shows them comes with The Three Copyists.
 */

export interface BestAction extends Reckoned {
  boardId: BoardId;
}

const KEY = 'ninefold-best-actions-v1';
export const BEST_KEPT = 9;
let best: BestAction[] | null = null;
// Entries storage refused belong to this tab. Re-read the rest of the
// table when another tab writes, keeping just these extra entries.
let pending: BestAction[] = [];

const more = (one: BestAction, two: BestAction) => {
  const by = BigInt(two.total) - BigInt(one.total);
  return by > 0n ? 1 : by < 0n ? -1 : 0;
};

function valid(record: BestAction): boolean {
  try {
    return validRecord(record, boardOf(record.boardId).points.length) && (record.turns === undefined || validRings(record))
      && Number.isInteger(record.round) && BigInt(record.total) > 0n;
  } catch {
    return false;
  }
}

function refresh(): boolean {
  let text: string | null;
  try { text = storage().getItem(KEY); } catch { return false; }
  let saved: unknown;
  try { saved = JSON.parse(text ?? 'null', readPoints); } catch { saved = []; }
  const records = Array.isArray(saved) ? saved.filter(valid) : [];
  best = [...records, ...pending].sort(more).slice(0, BEST_KEPT);
  pending = pending.filter(entry => best!.includes(entry));
  return true;
}

export function bestActions(): readonly BestAction[] {
  if (changedElsewhere(KEY) || !best) refresh();
  return best ?? pending;
}

/** Keep an action if it is among the nine best. True when it was kept. */
export function noteAction(record: Reckoned, boardId: BoardId): boolean {
  if (BigInt(record.total) <= 0n) return false;
  const kept = bestActions();
  const qualifies = (list: readonly BestAction[]) => list.length < BEST_KEPT ||
    BigInt(record.total) > BigInt(list[list.length - 1].total);
  if (!pending.length && !qualifies(kept)) return false;

  // Never overwrite a table we couldn't read, even if writes still work.
  const readable = refresh();
  const current = best ?? pending;
  const added = qualifies(current);
  if (added) {
    const entry = { ...record, boardId };
    best = [...current, entry].sort(more).slice(0, BEST_KEPT);
    pending = [...pending, entry].filter(item => best!.includes(item));
  }
  if (readable && pending.length) {
    try {
      keepStored(KEY, JSON.stringify(best, writePoints));
      pending = [];
    } catch { /* Retry alongside a later result. */ }
  }
  return added;
}

/** For tests: read storage again. */
export function resetBest(): void {
  best = null;
}
