/** A press this soon after a page opens is the second of a double tap. Windows counts two clicks as one this far apart. */
const TWICE = 500;

/**
 * The second tap of a double tap lands on whatever the first one opened, and must not answer it. Called as a
 * page opens, this returns what tells such a tap from a choice. The time decides, as browsers often count the
 * second tap as a first one when the key under it is new. A click that a key makes has no count, and always passes.
 */
export function justOpened(): (event: MouseEvent) => boolean {
  const opened = performance.now();
  return (event) => event.detail > 0 && event.timeStamp - opened < TWICE;
}
