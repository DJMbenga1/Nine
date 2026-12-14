import { unique } from '../ink';
import { codexSvg } from './frame';
import { art as headArrival } from './head-arrival';
import type { CodexArtId } from './index';

/**
 * The pictures in the practitioner's books are only wanted once a book is opened (the Codex, Settings,
 * the record of an Attempt), so they come as a chunk of their own, fetched once the game is open
 * rather than with it. Until they arrive each picture's place is kept by an empty mark, and the marks
 * are filled where they stand when the pictures come, so nothing on the page is drawn again and
 * nothing loses its place or its focus. The opening's picture is the first a new player sees, so it
 * comes with the game. Nothing here imports the other pictures except the one dynamic import.
 */

type CodexBook = typeof import('./index');

let book: CodexBook | null = null;
let coming: Promise<CodexBook> | null = null;

/** Fetches the pictures, and fills in any place kept for one on the page. */
export function fetchCodexArt(): Promise<void> {
  coming ??= import('./index').then((loaded) => {
    book = loaded;
    if (typeof document !== 'undefined') {
      for (const mark of document.querySelectorAll<HTMLElement>('[data-codex-art]')) {
        mark.outerHTML = loaded.codexArt(mark.dataset.codexArt as CodexArtId, mark.dataset.codexClass ?? '');
      }
    }
    return loaded;
  });
  return coming.then(() => undefined);
}

/** Whether the pictures have arrived. */
export function codexArtArrived(): boolean {
  return book !== null;
}

/** A picture from the books once the pictures have arrived; before then, an empty mark keeping its place. */
export function readyCodexArt(id: CodexArtId, className = ''): string {
  if (id === 'head-arrival') return unique(codexSvg(id, headArrival, className));
  if (book) return book.codexArt(id, className);
  return `<i data-codex-art="${id}" data-codex-class="${className}" hidden></i>`;
}
