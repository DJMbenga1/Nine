import { boardOf } from './game/board';
import type { Model } from './view';

export const directions = ['up', 'right', 'down', 'left'] as const;
export type Direction = typeof directions[number];
export type TableCommand = Direction | 'confirm' | 'back' | 'hand' | 'discard' | { slot: number };

export function tableCommand(key: string): TableCommand | null {
  if (/^[1-9]$/.test(key)) return { slot: Number(key) - 1 };
  switch (key) {
    case 'ArrowLeft': return 'left';
    case 'ArrowRight': return 'right';
    case 'ArrowUp': return 'up';
    case 'ArrowDown': return 'down';
    case 'Enter': case ' ': return 'confirm';
    case 'Escape': return 'back';
    case 'h': case 'H': return 'hand';
    case 'd': case 'D': return 'discard';
    default: return null;
  }
}

interface Location { x: number; y: number }

/** Prefer the current row or column, even if another ring's corner is closer.
 * Navigation can cross broken grooves. Only the game's normal buttons execute moves. */
export function directionalIndex(points: readonly Location[], at: number, direction: Direction): number | null {
  const origin = points[at];
  if (!origin) return null;
  let best = Infinity, index: number | null = null;
  points.forEach(({ x, y }, i) => {
    const dx = x - origin.x, dy = y - origin.y;
    const forward = direction === 'left' ? -dx : direction === 'right' ? dx : direction === 'up' ? -dy : dy;
    const sideways = Math.abs(direction === 'left' || direction === 'right' ? dy : dx);
    if (forward < .01 || sideways > forward + .01) return;
    const cost = forward + 4 * sideways;
    if (cost < best) { best = cost; index = i; }
  });
  return index;
}

/** One tab stop per group. The cursor follows a point even when a stone replaces its button. */
export function tableControls(root: HTMLElement, cancel: () => void, preview: (pos: number | null) => void) {
  let slot = 0, point = 0;
  let keyboard = false, active = false;
  let model: Model;
  const hand = () => [...root.querySelectorAll<HTMLButtonElement>('#hand .card')];
  const at = (pos: number) => root.querySelector<HTMLButtonElement>(`.face .piece[data-pos="${pos}"]`)
    ?? root.querySelector<HTMLButtonElement>(`.face .seat[data-pos="${pos}"]`);
  const focus = (button?: HTMLButtonElement | null) => {
    if (!button) return;
    button.focus({ preventScroll: true });
    const rect = button.getBoundingClientRect();
    if (rect.top < 0 || rect.bottom > innerHeight) button.scrollIntoView({ block: 'nearest' });
  };
  function tabStop(button: HTMLElement) {
    const group = button.matches('.card') ? '#hand .card' : '.face .seat, .face .piece';
    for (const other of root.querySelectorAll<HTMLElement>(group)) {
      const tab = other === button ? 0 : -1;
      if (other.tabIndex !== tab) other.tabIndex = tab;
    }
  }
  window.addEventListener('pointerdown', () => {
    keyboard = false;
    root.classList.remove('using-keys');
  }, true);
  window.addEventListener('keydown', event => {
    if (event.ctrlKey || event.altKey || event.metaKey) return;
    keyboard = true;
    root.classList.add('using-keys');
  }, true);
  root.addEventListener('focusin', event => {
    const el = event.target as HTMLElement;
    if (!active || !el.matches('#hand .card, .face .seat, .face .piece')) return;
    tabStop(el);
    if (el.matches('.card')) slot = Number(el.dataset.index);
    else point = Number(el.dataset.pos);
    if (keyboard) preview(el.matches('.card') ? null : point);
  });

  // When a keyboard selection continues with the mouse, Enter, Inspect
  // and the focus ring must follow the destination being previewed.
  root.addEventListener('pointermove', event => {
    if (!keyboard || !active || event.buttons || event.pointerType !== 'mouse' ||
        !document.activeElement?.matches('.face .seat, .face .piece')) return;
    const seat = (event.target as Element).closest<HTMLButtonElement>('.face .seat, .face .piece.swap-target');
    if (seat && seat !== document.activeElement) seat.focus({ preventScroll: true });
  });

  function toHand() {
    const cards = hand();
    slot = Math.min(slot, Math.max(0, cards.length - 1));
    focus(cards[slot] ?? at(point));
  }
  function toBoard() {
    const marked = model.legal.find(pos => root.querySelector(`.point-cues .lesson-point[data-pos="${pos}"]`));
    focus(at(marked ?? (model.legal.includes(point) ? point : model.legal[0] ?? point)));
  }
  function choose(index: number) {
    const card = hand()[index];
    if (!card) return;
    slot = index;
    if (model.selectedHand !== index) card.click();
    if (model.selectedHand === index) toBoard();
  }
  function command(input: TableCommand): boolean {
    if (!active) return false;
    const current = document.activeElement;
    const onBoard = current?.matches('.face .seat, .face .piece');
    const inHand = current?.matches('#hand .card');
    if (typeof input === 'object') { choose(input.slot); return true; }
    if (input === 'hand') { toHand(); return true; }
    if (input === 'discard') {
      if (model.selectedHand != null) root.querySelector<HTMLButtonElement>('#discard')?.click();
      return true;
    }
    if (input === 'back') {
      const from = model.selectedPos;
      if (from == null && model.selectedHand == null) return false;
      cancel();
      if (from != null) focus(at(from));
      else toHand();
      return true;
    }
    if (!onBoard && !inHand && current !== document.body && current !== null) return false;
    if (input === 'confirm') {
      if (inHand) choose(slot);
      else if (onBoard) {
        at(point)?.click();
        if (active && model.selectedPos != null) toBoard();
      } else toHand();
    } else if (onBoard) {
      const next = directionalIndex(boardOf(model.boardId, model.turns).points, point, input);
      if (next != null) focus(at(next));
      else if (input === 'down') toHand();
    } else if (inHand) {
      const cards = hand();
      const next = directionalIndex(cards.map(card => card.getBoundingClientRect()), slot, input);
      if (next != null) focus(cards[next]);
      else if (input === 'up') toBoard();
      else if (input === 'left' || input === 'right') focus(cards[(slot + (input === 'left' ? -1 : 1) + cards.length) % cards.length]);
    } else toHand();
    return true;
  }
  function sync(next: Model, enabled: boolean) {
    const wasPlaying = active;
    const restore = model?.animating && next.phase === 'playing';
    if (next.screen !== 'play' || next.round !== model?.round) slot = point = 0;
    model = next;
    active = enabled;
    if (!active || wasPlaying) return;
    const cursor = at(point);
    if (cursor) tabStop(cursor);
    const cards = hand();
    if (cards.length) tabStop(cards[slot] ?? cards[0]);
    if (keyboard && (restore || document.activeElement === document.body)) toHand();
  }
  return { command, sync };
}
