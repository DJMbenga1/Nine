/**
 * Two presses this close together, in time and in place, are the halves of a double tap or a double click.
 * Windows counts two clicks as one this far apart.
 */
const TWICE_MS = 500;
const TWICE_PX = 32;

/** What opens over the rest of the game, or takes its place. Other keys lie under the finger from then on. */
const PAGES = 'dialog, #pause, #overlay, #omen-intro, #reveal, #measure-record, .den, .table';

/**
 * A relic's keys that are pressed in quick succession: a question's next pages, rings, stones and mills. After one of
 * them a press on the same key, or on its like, is meant. One on any key that has come up in its place is not.
 */
const QUICK = ['[data-arg="prev"]', '[data-arg="next"], [data-arg="reverse"]', '[data-arg^="slot:"]', '[data-arg^="page:"]', '[data-relic="the-living-board"]'];

let last: { at: number; x: number; y: number; page: Element | null; quick?: string; half: boolean } | null = null;
let turned = false;

/** Called when the page that was pressed stays and its keys change: a menu's next page, a fresh stand, a new price. */
export function turnPage(): void {
  turned = true;
}

// A page in a frame counts its time from its own opening. That is told from the two clocks as they run: the time
// of day goes on while a computer sleeps, and they may not, so a frame opened after it would seem hours ahead.
const timeOf = (event: MouseEvent) => event.timeStamp + (event.view ? performance.now() - event.view.performance.now() : 0);
const pageOf = (event: MouseEvent) => (event.target as Element).closest(PAGES);

/** The press that was answered last. What answers as the finger goes up, before any click, tells of its own. */
export function notePress(event: MouseEvent): void {
  last = { at: timeOf(event), x: event.clientX, y: event.clientY, page: pageOf(event), quick: QUICK.find((keys) => (event.target as Element).closest(keys)), half: false };
  turned = false;
}

function stopSecondHalf(event: MouseEvent): boolean {
  // A player may have set a longer time for a double click. The browser counts by it, but one half is all it can have.
  const half = last && (timeOf(event) - last.at < TWICE_MS || event.detail === 2 && !last.half);
  if (!last || !half || Math.hypot(event.clientX - last.x, event.clientY - last.y) > TWICE_PX) return false;
  const meant = !turned || last.quick && (event.target as Element).closest(last.quick);
  if (meant && pageOf(event) === last.page) return false;
  event.preventDefault();
  event.stopImmediatePropagation();
  return true;
}

/**
 * The second half of a double press lands on whatever the first half opened, closed or uncovered, and must
 * not answer it. Every press is asked here before any key hears of it. The time and the place decide, as
 * browsers often count the second tap as a first one when the key under it is new. A click that a key or a
 * controller makes has no count and always passes, and so does a press after a key: Escape may have closed the page.
 * `down` is for a page that answers as the finger comes down.
 */
export function ignoreDoublePresses(on: Document = document, down = false): void {
  on.addEventListener('click', (event) => {
    if (!event.detail) return;
    if (stopSecondHalf(event)) last!.half = true;
    else notePress(event);
  }, true);
  if (down) on.addEventListener('pointerdown', stopSecondHalf, true);
  for (const type of ['keydown', 'cancel']) on.addEventListener(type, () => { last = null; }, true);
}
