/**
 * The relics' drawings are wanted only once an Attempt is under way (the rack, the Workshop, the case,
 * the Codex's relic pages), so they come as a chunk of their own, fetched as soon as the game is open.
 * Until they arrive a relic's place is kept by an empty mark (`relicMedallion` in `sigils.ts`), and
 * `fetchRelicArt` fills each mark where it stands when they come. If they cannot be fetched, the
 * relics are shown in their old medallions rather than not at all; a fetch that fails (a dropped
 * connection, a chunk gone with a new build) is let go quietly and tried again later, as the plates
 * are, and the medallions give way to the drawings where they stand once they come. Nothing here
 * imports the drawings except the one dynamic import; a page that wants them at once (the art bible)
 * can lay them in first.
 */

type RelicBook = typeof import('./index');

/** After a failed fetch the shelf waits this long before it asks again: every paint asks while the medallions stand in. */
const RETRY_MS = 10_000;

let book: RelicBook | null = null;
let failed = false;
let failedAt = -Infinity;
let coming: Promise<RelicBook | null> | null = null;

/**
 * Fetches the relics' drawings, and keeps them once they come; null while they could not be fetched.
 * It never fails: after a failed fetch a later call, after a pause, asks again.
 */
export function fetchRelicBook(): Promise<RelicBook | null> {
  if (!coming && Date.now() - failedAt < RETRY_MS) return Promise.resolve(null);
  coming ??= import('./index').then(
    (loaded) => {
      failed = false;
      return (book = loaded);
    },
    () => {
      // Not kept: the medallions stand in, and the next call after a pause fetches them afresh.
      failed = true;
      failedAt = Date.now();
      coming = null;
      return null;
    },
  );
  return coming;
}

/** The relics' drawings, once they have arrived; before then null. */
export function relicBook(): RelicBook | null {
  return book;
}

/** Whether the drawings could not be fetched (yet), so the old medallions stand in for them. */
export function relicBookFailed(): boolean {
  return failed;
}

/** Lays in drawings a page has imported itself, so they are there from its first line. */
export function layInRelicBook(loaded: RelicBook): void {
  book = loaded;
  failed = false;
  coming ??= Promise.resolve(loaded);
}
