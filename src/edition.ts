/**
 * Which edition of Ninefold this page is. The game is published twice from the same code: the painted
 * edition (index.html) and the engraved edition (engraved.html), which draws everything the way the
 * Omens' plates are drawn. Both share rules, words and saves. The Workshop also has edition-specific music and sounds.
 *
 * The page says which it is on its root element (`data-edition="engraved"`), so the answer is known
 * before any script runs and nothing has to be asked of the address. Outside a browser (the tests,
 * the simulator) it is the painted edition.
 */
export type Edition = 'painted' | 'engraved';

function read(): Edition {
  if (typeof document === 'undefined') return 'painted';
  return document.documentElement.dataset.edition === 'engraved' ? 'engraved' : 'painted';
}

export const EDITION: Edition = read();
export const ENGRAVED = EDITION === 'engraved';

/** Where the other edition is, relative to this page, for the switch in Settings. */
export function otherEdition(edition: Edition = EDITION): { href: string; name: string } {
  return edition === 'engraved'
    ? { href: './index.html', name: 'the painted edition' }
    : { href: './engraved.html', name: 'the engraved edition' };
}
