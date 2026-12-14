import { unique } from '../ink';
import { codexSvg } from './frame';
import { art as headArrival } from './head-arrival';
import type { CodexArtId } from './index';

/**
 * The pictures in the practitioner's books are only wanted once a book is opened (the Codex, Settings,
 * the record of an Attempt), so they come as a chunk of their own, fetched once the game is open
 * rather than with it. Until they arrive each picture's place is kept by an empty mark, and the marks
 * are filled where they stand when the pictures come, so nothing on the page is drawn again and
 * nothing loses its place or its focus. A fetch that fails (a dropped connection, a chunk gone with a
 * new build) is let go quietly and tried again when a book is next opened, as the plates are. The
 * opening's picture is the first a new player sees, so it comes with the game. Nothing here imports
 * the other pictures except the one dynamic import.
 */

type CodexBook = typeof import('./index');

/** After a failed fetch the shelf waits this long before it asks again: every book opened asks. */
const RETRY_MS = 10_000;

let book: CodexBook | null = null;
let coming: Promise<CodexBook> | null = null;
let failedAt = -Infinity;

/**
 * Fetches the pictures, and fills in any place kept for one on the page. It never fails: if the fetch
 * does, the places stay kept until a later call brings the pictures.
 */
export function fetchCodexArt(): Promise<void> {
  if (!coming && Date.now() - failedAt < RETRY_MS) return Promise.resolve();
  coming ??= import('./index').then((loaded) => {
    book = loaded;
    if (typeof document !== 'undefined') {
      for (const mark of document.querySelectorAll<HTMLElement>('[data-codex-art]')) {
        mark.outerHTML = loaded.codexArt(mark.dataset.codexArt as CodexArtId, mark.dataset.codexClass ?? '');
      }
    }
    return loaded;
  }, (error: unknown) => {
    // Not kept: the next book opened after a pause fetches them afresh.
    coming = null;
    failedAt = Date.now();
    throw error;
  });
  return coming.then(() => undefined, () => undefined);
}

/** Whether the pictures have arrived. */
export function codexArtArrived(): boolean {
  return book !== null;
}

/**
 * A picture from the books once the pictures have arrived; before then, an empty mark keeping its place.
 * A book opened after a fetch failed asks for them again, and its marks are filled when they come.
 */
export function readyCodexArt(id: CodexArtId, className = ''): string {
  if (id === 'head-arrival') return unique(codexSvg(id, headArrival, className));
  if (book) return book.codexArt(id, className);
  if (failedAt > -Infinity) void fetchCodexArt();
  return `<i data-codex-art="${id}" data-codex-class="${className}" hidden></i>`;
}
