import type { OmenId } from '../../game/types';

/**
 * The Omens' plates are the heaviest drawings in the game, so they come as a chunk of their own,
 * fetched once the game is open rather than with it. Until they arrive an Omen shows its sign.
 * Nothing here imports the plates themselves except the one dynamic import.
 */

type PlateBook = typeof import('./index');

let book: PlateBook | null = null;
let coming: Promise<PlateBook> | null = null;
const warmed = new Set<OmenId>();

/** Runs a little work when the page has a moment, or soon if it never says it has. */
function soon(work: () => void): void {
  const idle = (globalThis as { requestIdleCallback?: (fn: () => void, opts?: { timeout: number }) => number }).requestIdleCallback;
  if (idle) idle(work, { timeout: 1500 });
  else setTimeout(work, 30);
}

/**
 * Fetches the plates, and engraves the named Omens' plates ahead of time, one at a time when the page
 * has a moment, so the page an Omen opens on never waits for its picture.
 */
export function fetchPlates(warm: readonly OmenId[] = []): Promise<void> {
  coming ??= import('./index').then((loaded) => (book = loaded));
  const fresh = warm.filter((id) => !warmed.has(id));
  for (const id of fresh) warmed.add(id);
  return coming.then((loaded) => new Promise<void>((done) => {
    const next = (i: number) => {
      if (i >= fresh.length) return done();
      soon(() => {
        loaded.omenPlate(fresh[i]);
        next(i + 1);
      });
    };
    next(0);
  }));
}

/** Whether the plates have arrived. */
export function platesArrived(): boolean {
  return book !== null;
}

/** The Omen's plate once the plates have arrived; before then (or for a plate not engraved) null, and the sign stands in. */
export function readyPlate(id: OmenId, className?: string): string | null {
  return book ? book.omenPlate(id, className) : null;
}
