/**
 * A controller, for the Steam Deck and the sofa. It speaks to the game in the keys the game already
 * answers to; where a key has nothing to say it moves the focus and presses what is focused.
 *
 *   D-pad, left stick   move            A  choose          LB, RB  previous and next control, or page
 *   right stick         scroll          B  back            LT      the hand
 *   Menu                pause           X  discard or buy  Y       inspect
 */
import { gameTable } from './firstGameView';
import { directionalIndex, type Direction } from './tableKeys';

const A = 0, B = 1, X = 2, Y = 3, LB = 4, RB = 5, LT = 6, MENU = 9;
const ARROWS: Record<Direction, string> = { up: 'ArrowUp', right: 'ArrowRight', down: 'ArrowDown', left: 'ArrowLeft' };
/** Things with arrow keys of their own (tableKeys.ts, the Workshop's stand, the examination table). */
const KEYED = '#hand .card, .face .seat, .face .piece, .ware-pick, .ware-buy, .curate-pick, .exam-piece, .site';
const CONTROLS = 'button, a[href], input, select, textarea, summary, [tabindex="0"], [role="button"]';

/** The way the D-pad or left stick is held. The stick must be pushed well over, so it does not drift. */
export function heading(pad: Pick<Gamepad, 'axes' | 'buttons'>): Direction | null {
  for (const [i, way] of (['up', 'down', 'left', 'right'] as const).entries()) if (pad.buttons[12 + i]?.pressed) return way;
  const [x = 0, y = 0] = pad.axes;
  if (Math.max(Math.abs(x), Math.abs(y)) < 0.55) return null;
  return Math.abs(x) > Math.abs(y) ? (x < 0 ? 'left' : 'right') : y < 0 ? 'up' : 'down';
}

/** When a held direction acts: at once, after a pause, then steadily. */
export function repeats(heldFor: number, acted: number): boolean {
  return acted === 0 || heldFor >= 380 + (acted - 1) * 120;
}

/**
 * The page in play: The First Game's own while it is on the table, and otherwise the game's. What is in the
 * frame belongs to another window, so it is known by its tag: nothing there is this window's HTMLElement.
 */
const page = (): Document => gameTable() ?? document;
const focused = () => {
  const at = page().activeElement as HTMLElement | null;
  return at && at !== page().body ? at : null;
};
const isTag = <T extends keyof HTMLElementTagNameMap>(el: Element | null, tag: T): el is HTMLElementTagNameMap[T] => el?.localName === tag;

/** True if the game took the key. */
function key(name: string): boolean {
  return !(focused() ?? page().body).dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true }));
}

function controls(): HTMLElement[] {
  const dialogs = page().querySelectorAll<HTMLElement>('dialog[open]');
  return [...(dialogs[dialogs.length - 1] ?? page()).querySelectorAll<HTMLElement>(CONTROLS)].filter((el) =>
    // The First Game's board is one stop, with arrow keys of its own.
    !el.matches(':disabled, .site[tabindex="-1"]') && !el.closest('[inert], [hidden], [aria-hidden="true"], .debug')
    && el.checkVisibility({ visibilityProperty: true }) && el.getClientRects().length > 0);
}

type Box = Pick<DOMRect, 'left' | 'right' | 'top' | 'bottom'>;
/**
 * The control to move to. One that the middle of the other faces lies straight ahead, however far off its own middle
 * is: a wide key and the two half as wide beneath it. Only the gap between such boxes counts as the way to it.
 * Where there is none, one that lies ahead by a part of its width will do. Up or down a page, none such is passed over.
 */
export function controlAhead(boxes: readonly Box[], at: number, way: Direction): number | null {
  const from = boxes[at];
  const x = (box: Box) => (box.left + box.right) / 2, y = (box: Box) => (box.top + box.bottom) / 2;
  const level = way === 'left' || way === 'right';
  const faces = (one: Box, other: Box) => (level ? y(one) > other.top && y(one) < other.bottom : x(one) > other.left && x(one) < other.right);
  const meets = (box: Box) => (level ? box.top < from.bottom && box.bottom > from.top : box.left < from.right && box.right > from.left);
  const gap = (one: Box, other: Box) => (way === 'left' ? one.left - other.right : way === 'right' ? other.left - one.right : way === 'up' ? one.top - other.bottom : other.top - one.bottom);
  // Keys that touch may overlap by a fraction of a pixel, as Firefox lays them out.
  const clear = (one: Box, other: Box) => gap(one, other) > -1;
  const find = (ahead: (box: Box) => boolean) => directionalIndex(boxes.map((box) => {
    if (!clear(from, box) || !ahead(box)) return { x: x(box), y: y(box) };
    const to = Math.max(1, gap(from, box)) * (way === 'left' || way === 'up' ? -1 : 1);
    return { x: x(from) + (level ? to : 0), y: y(from) + (level ? 0 : to) };
  }), at, way);
  let next = find((box) => faces(box, from) || faces(from, box)) ?? find(meets);
  if (!level) boxes.forEach((box, i) => {
    if (next != null && i !== at && meets(box) && clear(from, box) && clear(box, boxes[next])) next = i;
  });
  return next;
}

let last: { x: number; y: number; page: Document } | null = null;
const middle = (el: HTMLElement) => {
  const box = el.getBoundingClientRect();
  return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
};

function focus(el: HTMLElement | undefined): void {
  if (!el) return;
  el.focus({ preventScroll: true });
  el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  last = { ...middle(el), page: page() };
}

/** With nothing focused, the control nearest to where the focus last was. The first is the page's own first choice. */
function land(all: HTMLElement[]): void {
  const from = last?.page === page() ? last : middle(all.find((el) => el.matches('[data-act="continue-attempt"], [data-act="new-run"], .site')) ?? all[0] ?? page().body);
  const far = (el: HTMLElement) => { const at = middle(el); return Math.hypot(at.x - from.x, at.y - from.y); };
  focus(all.reduce<HTMLElement | undefined>((near, el) => (!near || far(el) < far(near) ? el : near), undefined));
}

function move(way: Direction): void {
  const at = focused();
  if ((!at || at.matches(KEYED)) && key(ARROWS[way])) return;
  const all = controls();
  if (!at || !all.includes(at)) return land(all);
  const step = way === 'left' ? -1 : 1;
  if (isTag(at, 'input') && at.type === 'range' && (way === 'left' || way === 'right')) {
    if (step > 0) at.stepUp(); else at.stepDown();
    at.dispatchEvent(new Event('input', { bubbles: true }));
    at.dispatchEvent(new Event('change', { bubbles: true }));
    return;
  }
  if (isTag(at, 'select') && (way === 'left' || way === 'right')) {
    const next = at.selectedIndex + step;
    if (next < 0 || next >= at.options.length) return;
    at.selectedIndex = next;
    at.dispatchEvent(new Event('change', { bubbles: true }));
    return;
  }
  const next = controlAhead(all.map((el) => el.getBoundingClientRect()), all.indexOf(at), way);
  if (next != null) focus(all[next]);
}

/** Step through the controls in reading order, or turn the page of an open book. */
function step(by: -1 | 1): void {
  const all = controls();
  const page = all.find((el) => el.dataset.turn === String(by));
  if (page) return page.click();
  if (!all.length) return;
  const at = all.indexOf(focused()!);
  if (at < 0) return land(all);
  focus(all[(at + by + all.length) % all.length]);
}

function choose(): void {
  const modal = page().querySelector('dialog[open]');
  if (!modal && key('Enter')) return;
  const at = focused();
  if (at && controls().includes(at)) at.click?.();
  else land(controls());
}

function back(): void {
  const dialogs = page().querySelectorAll<HTMLDialogElement>('dialog[open]');
  const top = dialogs[dialogs.length - 1];
  if (!top) key('Escape');
  // As the browser does for the real key: whoever minds the dialog may refuse.
  else if (top.dispatchEvent(new Event('cancel', { cancelable: true }))) top.close();
}

function scroll(by: number): void {
  const scrolls = (el: Element) => el.scrollHeight > el.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(el).overflowY);
  const dialogs = page().querySelectorAll('dialog[open]');
  const top = dialogs[dialogs.length - 1];
  for (let el: Element | null = focused(); el; el = el.parentElement) if (scrolls(el)) return el.scrollBy(0, by);
  const frame = [...(top ? [top, ...top.querySelectorAll('*')] : page().querySelectorAll('#overlay:not([hidden]), #overlay:not([hidden]) *, #screen *'))].find(scrolls);
  (frame ?? page().scrollingElement)?.scrollBy(0, by);
}

function press(button: number): void {
  if (button === A) choose();
  else if (button === B || button === MENU) back();
  else if (button === X) key(document.querySelector('.den:not([inert])') ? 'b' : 'd');
  else if (button === Y) key('i');
  else if (button === LT) key('h');
  else if (button === LB) step(-1);
  else if (button === RB) step(1);
}

export function watchPads(): void {
  if (typeof navigator === 'undefined' || !navigator.getGamepads) return;
  const down = new Set<number>();
  let way: Direction | null = null;
  let since = 0, acted = 0, before = 0, running = false;
  const leave = () => { for (const at of new Set([document, page()])) at.documentElement.classList.remove('using-pad'); };
  /** A hand on the mouse or the keys puts the controller down. */
  const watch = (on: Window | Document) => {
    on.addEventListener('pointerdown', leave, true);
    on.addEventListener('pointermove', (event) => { const { movementX, movementY } = event as PointerEvent; if (movementX || movementY) leave(); }, true);
    on.addEventListener('keydown', (event) => { if (event.isTrusted) leave(); }, true);
  };
  const watched = new WeakSet<Document>([document]);
  const using = () => {
    const at = page();
    if (!watched.has(at)) { watched.add(at); watch(at); }
    for (const each of new Set([document, at])) each.documentElement.classList.add('using-pad');
  };
  const frame = (now: number) => {
    const pads = navigator.getGamepads().filter((pad): pad is Gamepad => !!pad?.connected && pad.mapping === 'standard');
    if (!pads.length) { running = false; down.clear(); way = null; return; }
    requestAnimationFrame(frame);
    const elapsed = Math.min(50, now - before);
    before = now;
    // Another window's presses are not the game's.
    if (!document.hasFocus()) { way = null; return; }
    // Steam can show one controller as two: any of them will do.
    for (const button of [A, B, X, Y, LB, RB, LT, MENU]) {
      const pressed = pads.some((pad) => pad.buttons[button]?.pressed);
      if (pressed && !down.has(button)) { using(); press(button); }
      if (pressed) down.add(button); else down.delete(button);
    }
    const held = pads.map(heading).find(Boolean) ?? null;
    if (held !== way) { way = held; since = now; acted = 0; }
    if (way && repeats(now - since, acted)) { acted++; using(); move(way); }
    const lean = pads.map((pad) => pad.axes[3] ?? 0).find((y) => Math.abs(y) > 0.25);
    if (lean) { using(); scroll(lean * elapsed * 1.2); }
  };
  const start = () => {
    if (running) return;
    running = true;
    before = performance.now();
    requestAnimationFrame(frame);
  };
  window.addEventListener('gamepadconnected', start);
  watch(window);
  if (navigator.getGamepads().some(Boolean)) start();
}
