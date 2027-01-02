/**
 * A dialog that waits for an answer carries data-locked. Browsers close a dialog on a repeated Escape even
 * when its cancel event is refused, and Safari tells of it so late that the next key reaches the table behind.
 * So while such a dialog lies on top, Escape is kept from the browser and from the game.
 */
export function refusesEscape(event: KeyboardEvent, page: ParentNode = document): boolean {
  if (event.key !== 'Escape') return false;
  const dialogs = page.querySelectorAll<HTMLElement>('dialog[open], dialog[data-locked]');
  return dialogs[dialogs.length - 1]?.dataset.locked !== undefined;
}
