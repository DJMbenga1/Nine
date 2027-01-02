/**
 * Two presses this close together, in time and in place, are the halves of a double tap or a double click.
 * Windows counts two clicks as one this far apart.
 */
const TWICE_MS = 500;
const TWICE_PX = 32;

/** What opens over the rest of the game, or takes its place. Other keys lie under the finger from then on. */
const PAGES = 'dialog, #pause, #overlay, #omen-intro, #reveal, #measure-record, .den, .table';

let last: { at: number; x: number; y: number; page: Element | null; half: boolean } | null = null;
let turned = false;

/** Called when the page that was pressed stays and its keys change: a menu's next page, a fresh stand, a new price. */
export function turnPage(): void {
  turned = true;
}

/**
 * The second half of a double press lands on whatever the first half opened, closed or uncovered, and must
 * not answer it. Every press is asked here before any key hears of it. The time and the place decide, as
 * browsers often count the second tap as a first one when the key under it is new. A click that a key or a
 * controller makes has no count and always passes, and so does a press after a key: Escape may have closed the page.
 */
export function ignoreDoublePresses(on: Document = document): void {
  on.addEventListener('click', (event) => {
    if (!event.detail) return;
    const { timeStamp: at, clientX: x, clientY: y } = event;
    const page = (event.target as Element).closest(PAGES);
    // A player may have set a longer time for a double click. The browser counts by it, but one half is all it can have.
    const half = last && (at - last.at < TWICE_MS || event.detail === 2 && !last.half);
    if (last && half && Math.hypot(x - last.x, y - last.y) <= TWICE_PX && (turned || page !== last.page)) {
      last.half = true;
      event.preventDefault();
      event.stopImmediatePropagation();
      return;
    }
    last = { at, x, y, page, half: false };
    turned = false;
  }, true);
  for (const type of ['keydown', 'cancel']) on.addEventListener(type, () => { last = null; }, true);
}
