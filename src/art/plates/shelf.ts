import type { OmenId } from '../../game/types';

/**
 * The Omens' plates are the heaviest drawings in the game, so they come as a chunk of their own,
 * fetched once the game is open rather than with it. Until they arrive an Omen shows its sign.
 * A fetch that fails (a dropped connection, a chunk gone with a new build) is let go quietly and
 * tried again later, so the signs stand in meanwhile and the plates still come once they can.
 * Nothing here imports the plates themselves except the one dynamic import.
 */

type PlateBook = typeof import('./index');

/** After a failed fetch the shelf waits this long before it asks again: play asks on every move while an Omen is near. */
const RETRY_MS = 10_000;

let book: PlateBook | null = null;
let coming: Promise<PlateBook> | null = null;
let failedAt = -Infinity;
const warmed = new Set<OmenId>();
const arrivals: (() => void)[] = [];
let load: () => Promise<PlateBook> = () => import('./index');

/** Fetches the plates some other way (for tests), as a connection might fail to. */
export function setPlateLoader(fetch: () => Promise<PlateBook>): void {
  load = fetch;
}

/** Runs `then` when the plates arrive, whichever fetch brings them, so what was open without them is set again with them. */
export function whenPlatesArrive(then: () => void): void {
  arrivals.push(then);
}

/** Runs a little work when the page has a moment, or soon if it never says it has. */
function soon(work: () => void): void {
  const idle = (globalThis as { requestIdleCallback?: (fn: () => void, opts?: { timeout: number }) => number }).requestIdleCallback;
  if (idle) idle(work, { timeout: 1500 });
  else setTimeout(work, 30);
}

/**
 * Fetches the plates, and engraves the named Omens' plates ahead of time, one at a time when the page
 * has a moment, so the page an Omen opens on never waits for its picture. It never fails: if the
 * fetch does, the signs stand in until a later call brings the plates.
 */
export function fetchPlates(warm: readonly OmenId[] = []): Promise<void> {
  if (!coming && Date.now() - failedAt < RETRY_MS) return Promise.resolve();
  coming ??= load().then((loaded) => {
    book = loaded;
    // Each on its own, so a fault in one is reported as itself and does not undo the arrival.
    for (const then of arrivals) queueMicrotask(then);
    return loaded;
  }, (error: unknown) => {
    // Not kept: the next call after a pause fetches them afresh.
    coming = null;
    failedAt = Date.now();
    throw error;
  });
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
  }), () => {
    // The signs stand in; these are engraved ahead when a later fetch brings the plates.
    for (const id of fresh) warmed.delete(id);
  });
}

/** Whether the plates have arrived. */
export function platesArrived(): boolean {
  return book !== null;
}

/** The Omen's plate once the plates have arrived; before then (or for a plate not engraved) null, and the sign stands in. */
export function readyPlate(id: OmenId, className?: string): string | null {
  return book ? book.omenPlate(id, className) : null;
}
