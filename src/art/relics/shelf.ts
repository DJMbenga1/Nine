/**
 * The relics' drawings are wanted only once an Attempt is under way (the rack, the Workshop, the case,
 * the Codex's relic pages), so they come as a chunk of their own, fetched as soon as the game is open.
 * Until they arrive a relic's place is kept by an empty mark (`relicMedallion` in `sigils.ts`), and
 * `fetchRelicArt` fills each mark where it stands when they come. If they cannot be fetched at all,
 * the relics are shown in their old medallions rather than not at all. Nothing here imports the
 * drawings except the one dynamic import; a page that wants them at once (the art bible) can lay
 * them in first.
 */

type RelicBook = typeof import('./index');

let book: RelicBook | null = null;
let failed = false;
let coming: Promise<RelicBook | null> | null = null;

/** Fetches the relics' drawings once; null if they could not be fetched. */
export function fetchRelicBook(): Promise<RelicBook | null> {
  coming ??= import('./index').then(
    (loaded) => (book = loaded),
    () => {
      failed = true;
      return null;
    },
  );
  return coming;
}

/** The relics' drawings, once they have arrived; before then null. */
export function relicBook(): RelicBook | null {
  return book;
}

/** Whether the drawings could not be fetched, so the old medallions stand in for them. */
export function relicBookFailed(): boolean {
  return failed;
}

/** Lays in drawings a page has imported itself, so they are there from its first line. */
export function layInRelicBook(loaded: RelicBook): void {
  book = loaded;
  coming ??= Promise.resolve(loaded);
}
