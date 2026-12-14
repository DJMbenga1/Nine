/**
 * The relics' drawings are wanted only once an Attempt is under way (the rack, the Workshop, the case,
 * the Codex's relic pages), so they come as a chunk of their own, fetched as soon as the game is open.
 * Until they arrive a relic's place is kept by an empty mark (`relicMedallion` in `sigils.ts`), and
 * `fetchRelicArt` fills each mark where it stands when they come. Nothing here imports the drawings
 * except the one dynamic import; a page that wants them at once (the art bible) can lay them in first.
 */

type RelicBook = typeof import('./index');

let book: RelicBook | null = null;
let coming: Promise<RelicBook> | null = null;

/** Fetches the relics' drawings once. */
export function fetchRelicBook(): Promise<RelicBook> {
  coming ??= import('./index').then((loaded) => (book = loaded));
  return coming;
}

/** The relics' drawings, once they have arrived; before then null. */
export function relicBook(): RelicBook | null {
  return book;
}

/** Lays in drawings a page has imported itself, so they are there from its first line. */
export function layInRelicBook(loaded: RelicBook): void {
  book = loaded;
  coming ??= Promise.resolve(loaded);
}
