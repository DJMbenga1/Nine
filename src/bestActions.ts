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

export function bestActions(): readonly BestAction[] {
  if (!changedElsewhere(KEY) && best) return best;
  best = [];
  try {
    const saved = JSON.parse(storage().getItem(KEY) ?? 'null', readPoints);
    if (Array.isArray(saved)) best = saved.filter(valid).sort(more).slice(0, BEST_KEPT);
  } catch { /* Without storage they last while the game is open. */ }
  return best;
}

/** Keep an action if it is among the nine best. True when it was kept. */
export function noteAction(record: Reckoned, boardId: BoardId): boolean {
  const kept = bestActions();
  if (BigInt(record.total) <= 0n) return false;
  if (kept.length >= BEST_KEPT && BigInt(record.total) <= BigInt(kept[kept.length - 1].total)) return false;
  best = [...kept, { ...record, boardId }].sort(more).slice(0, BEST_KEPT);
  try {
    keepStored(KEY, JSON.stringify(best, writePoints));
  } catch { /* As above. */ }
  return true;
}

/** For tests: read storage again. */
export function resetBest(): void {
  best = null;
}
