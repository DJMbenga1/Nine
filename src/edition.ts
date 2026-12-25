/**
 * Which edition of Ninefold this page is. The engraved edition is the default (index.html), and
 * painted.html opens the painted edition. engraved.html remains an alternate address for Engraved.
 * Both share rules, words and saves. The Workshop also has edition-specific music and sounds.
 *
 * The page says which it is on its root element (`data-edition="engraved"`), so the answer is known
 * before any script runs and nothing has to be asked of the address. A worker the page starts to draw
 * for it (src/art/drawer.ts) has no page to ask, and is named for the edition instead. Outside a browser
 * (the tests, the simulator) it is the painted edition.
 */
export type Edition = 'painted' | 'engraved';

function read(): Edition {
  if (typeof document !== 'undefined') return document.documentElement.dataset.edition === 'engraved' ? 'engraved' : 'painted';
  if (typeof self !== 'undefined' && (self as { name?: string }).name === 'engraved') return 'engraved';
  return 'painted';
}

export const EDITION: Edition = read();
export const ENGRAVED = EDITION === 'engraved';

/** Where the other edition is, relative to this page, for the switch in Settings. */
export function otherEdition(edition: Edition = EDITION): { href: string; name: string } {
  return edition === 'engraved'
    ? { href: './painted.html', name: 'the painted edition' }
    : { href: './index.html', name: 'the engraved edition' };
}
