import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import game from '../concepts/the-first-game/source/game.js?raw';
import app from '../concepts/the-first-game/source/app.js?raw';
import main from '../src/main.ts?raw';
import type { FirstGameHost } from '../src/firstGameView';

const kept = new Map<string, string>();
vi.stubGlobal('localStorage', {
  getItem: (key: string) => kept.get(key) ?? null,
  setItem: (key: string, value: string) => kept.set(key, value),
  removeItem: (key: string) => kept.delete(key),
});
vi.stubGlobal('window', new EventTarget());

const F = await import('../src/firstGame');
const { wireFirstGame } = await import('../src/firstGameView');
const { showConcession } = await import('../src/coldFloorView');
const { showSchoolEnding, schoolNews } = await import('../src/schoolView');
const S = await import('../src/lastSchool');
const V = await import('../src/view');
const { watchPads } = await import('../src/pad');

// The stylesheets as written: Vitest hands a stylesheet import over empty.
const { readFileSync } = await import('node:fs' as string);
const sheet = (path: string): string => readFileSync(new URL(path, import.meta.url), 'utf8');

const win = (n: number) => { for (let i = 0; i < n; i++) F.countGame(0); };
beforeEach(() => { kept.clear(); F.resetFirstGame(); S.resetSchool(); });

/** As much of an element as these pages ask for. */
class El extends EventTarget {
  attrs: Record<string, string> = {};
  style = {};
  dataset: Record<string, string> = {};
  names = new Set<string>();
  classList = { add: (n: string) => this.names.add(n), remove: (n: string) => this.names.delete(n), contains: (n: string) => this.names.has(n), toggle: (n: string, on: boolean) => { if (on) this.names.add(n); else this.names.delete(n); } };
  textContent = ''; innerHTML = ''; title = ''; value = ''; hidden = false; disabled = false; open = false;
  parts = new Map<string, El>();
  setAttribute(name: string, value: string) { this.attrs[name] = value; }
  getAttribute(name: string) { return this.attrs[name] ?? null; }
  querySelector(selector: string): El | null { if (!this.parts.has(selector)) this.parts.set(selector, new El()); return this.parts.get(selector)!; }
  querySelectorAll(): El[] { return []; }
  get previousElementSibling() { return this.querySelector('<'); }
  get children(): El[] { return Array.from({ length: 24 }, (_, i) => this.querySelector(`> ${i}`)!); }
  focus() { /* Nothing here looks. */ }
  blur() { /* Nothing here looks. */ }
  showModal() { this.open = true; }
  close() { if (this.open) { this.open = false; this.dispatchEvent(new Event('close')); } }
  remove() { /* Nothing here looks. */ }
  append() { /* Nothing here looks. */ }
}

/* ───────────── the game's own page ───────────── */

interface Rules {
  fresh(first?: number): { turn: number }; legal(s: unknown): number[]; apply(s: unknown, m: number): { turn: number };
  result(s: unknown, past: unknown[]): { winner: number } | null; decode(m: number): number[]; OFF: number;
}
const M = new Function(`${game}\nreturn Morris;`)() as Rules;

/** A game one move short of a win for the player, and the winning move. */
function almostWon(): { moves: number[]; last: number } {
  let seed = 7;
  const pick = (n: number) => { seed = (Math.imul(seed, 1103515245) + 12345) >>> 0; return Math.floor(seed / 4294967296 * n); };
  for (;;) {
    let s = M.fresh(0);
    const past: unknown[] = [], moves: number[] = [];
    while (moves.length < 200 && !M.result(s, past)) {
      const legal = M.legal(s);
      const last = s.turn === 0 && legal.find((m) => M.result(M.apply(s, m), [...past, s])?.winner === 0);
      if (last) return { moves, last };
      const takes = legal.filter((m) => m >> 10 !== M.OFF);
      const from = s.turn === 0 && takes.length ? takes : legal;
      const m = from[pick(from.length)];
      past.push(s); moves.push(m); s = M.apply(s, m);
    }
  }
}

function sitDown(room: Partial<FirstGameHost> = {}) {
  const page = new El() as El & { documentElement: El; activeElement: { dataset: { i: string } } | null };
  page.documentElement = new El();
  page.activeElement = null;
  const over = vi.fn(() => 'Three in a row.');
  const host = { saved: null, save: vi.fn(), over, leave: vi.fn(), below: () => false, volume: () => 1, muted: () => false, toggleSound: vi.fn(), still: () => true, ...room };
  const URLs = { createObjectURL: () => '' };
  new Function('window', 'document', 'URL', 'Blob', 'Worker', 'AudioContext', `${game}\n${app}`)(
    { parent: { ninefoldFirstGame: host } }, page, URLs, class {}, class { postMessage() { /* He thinks for ever. */ } terminate() { /* Done. */ } }, undefined);
  const part = (selector: string) => page.querySelector(selector)!;
  const press = (action: string) => {
    const button = part(`[data-action="${action}"]`);
    button.dataset.action = action;
    const click = new Event('click');
    Object.defineProperty(click, 'target', { value: { closest: () => button } });
    page.dispatchEvent(click);
  };
  const site = (i: number, event: Event, on: El) => {
    Object.defineProperty(event, 'target', { value: { tagName: 'g', closest: () => ({ dataset: { i: String(i) } }), setAttribute() { /* The tab stop. */ } } });
    on.dispatchEvent(event);
    return event;
  };
  return {
    page, over, leave: host.leave, part, press,
    listKey: (name: string) => {
      const event = Object.assign(new Event('keydown', { cancelable: true }), { key: name });
      Object.defineProperty(event, 'target', { value: { tagName: 'SELECT', closest: () => null } });
      page.dispatchEvent(event);
    },
    touch: (i: number) => site(i, new Event('click'), part('#board')),
    hold: (i: number) => site(i, Object.assign(new Event('pointerdown', { cancelable: true }), { isPrimary: true, pointerId: 1, button: 0 }), part('#board')),
    key: (i: number, name: string) => site(i, Object.assign(new Event('keydown', { cancelable: true }), { key: name }), page),
  };
}

describe('the First Game, at the table', () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });

  it('says on its sound button whether the game is muted, however loud the effects are', () => {
    let muted = false;
    const { part, press } = sitDown({ volume: () => 0, muted: () => muted, toggleSound: () => { muted = !muted; } });
    const button = part('[data-action="sound"]');
    expect(button.title).toBe('Mute sound');
    expect(part('#volume').attrs.href).toBe('#bell');
    press('sound');
    expect(button.title).toBe('Enable sound');
    expect(part('#volume').attrs.href).toBe('#silent');
    press('sound');
    expect(button.title).toBe('Mute sound');
  });

  it('does not repeat the remark on a row for a game won again after it was taken back', () => {
    const { moves, last } = almostWon();
    const { over, part, press, touch } = sitDown({ saved: JSON.stringify({ moves, first: 0, level: 0, told: false, pending: null }) });
    const finish = () => { for (const i of M.decode(last)) if (i !== M.OFF) touch(i); };
    finish();
    expect(part('#turn').textContent).toBe('Victory');
    expect(part('#line').textContent).toContain('Three in a row.');
    press('undo');
    expect(part('#turn').textContent).toBe('Your turn');
    finish();
    expect(part('#turn').textContent).toBe('Victory');
    expect(part('#line').textContent).toContain('in the ledger already');
    expect(over).toHaveBeenCalledTimes(1);
  });

  it('marks no word with the second press of a double click that opened its sheet', () => {
    const { page } = sitDown();
    const down = (target: object, detail: number) => {
      const event = Object.assign(new Event('mousedown', { cancelable: true }), { detail });
      Object.defineProperty(event, 'target', { value: target });
      page.dispatchEvent(event);
      return event.defaultPrevented;
    };
    const rules = { closest: () => ({}) }, title = { closest: () => null }, words = { closest: () => null };
    // From the study, the first press never reached this page.
    expect(down(title, 2)).toBe(true);
    expect(down(rules, 1)).toBe(false);
    expect(down(title, 2)).toBe(true);
    // A word of the rules can still be picked out on purpose.
    expect(down(words, 1)).toBe(false);
    expect(down(words, 2)).toBe(false);
  });

  it('names the room that its way out leads to', () => {
    for (const [below, word, title] of [[false, 'Study', 'Return to the study'], [true, 'Floor', 'Return to the Cold Floor']] as const) {
      const leave = sitDown({ below: () => below }).part('[data-action="leave"]');
      expect(leave.hidden).toBe(false);
      expect(leave.querySelector('span')!.textContent).toBe(word);
      expect([leave.title, leave.attrs['aria-label']]).toEqual([title, title]);
    }
  });

  it('keeps the arrow keys on the board, and lets them go at its edge', () => {
    const { key } = sitDown();
    expect(key(0, 'ArrowRight').defaultPrevented).toBe(true);
    expect(key(0, 'ArrowLeft').defaultPrevented).toBe(false);
    expect(key(0, 'Enter').defaultPrevented).toBe(true);
  });

  it('lets a controller out from the list of opponents too', () => {
    const { leave, listKey } = sitDown();
    listKey('ArrowDown');
    expect(leave).not.toHaveBeenCalled();
    listKey('Escape');
    expect(leave).toHaveBeenCalledTimes(1);
  });

  it('takes the keys back from the list of opponents at a press on the board', () => {
    const { part, hold } = sitDown();
    const blur = part('#level').blur = vi.fn();
    Object.assign(part('#board'), { getScreenCTM: () => ({ inverse: () => null }), setPointerCapture() { /* Nothing moves. */ } });
    vi.stubGlobal('DOMPoint', class { matrixTransform() { return { x: 0, y: 0 }; } });
    // The press plays a stone and keeps the focus where it is, so the list has to let go of it.
    expect(hold(0).defaultPrevented).toBe(true);
    expect(blur).toHaveBeenCalledTimes(1);
  });

  it('keeps the focus on a stone that slides, which is brought to the front as it does', () => {
    const { moves, last } = almostWon();
    const [from, to] = M.decode(last);
    expect(from).not.toBe(M.OFF);
    const { page, part, touch } = sitDown({ saved: JSON.stringify({ moves, first: 0, level: 0, told: false, pending: null }), still: () => false });
    const dots = part('#dots'), done: string[] = [];
    dots.append = () => { done.push('front'); };
    dots.children[to].focus = () => { done.push('focus'); };
    Object.assign(dots.children[to].querySelector('.piece')!, { animate: () => {} });
    touch(from);
    page.activeElement = { dataset: { i: String(to) } };
    touch(to);
    expect(done.slice(0, 2)).toEqual(['front', 'focus']);
  });

  it('sets his name over his words in the narrow layout', () => {
    expect(sheet('../concepts/the-first-game/source/style.css')).toMatch(/\.opponent \.ribbon\{[^}]*justify-items:start/);
  });
});

/* ───────────── the room it is played in ───────────── */

describe('the frame it is played in', () => {
  const room = { leave: vi.fn(), below: () => false, volume: () => 1, muted: () => false, toggleSound: () => {}, still: () => true };
  const set = (contentDocument: unknown) => {
    const parent = new El();
    const frame = Object.assign(new El(), { contentDocument, contentWindow: { focus: vi.fn() }, parentElement: parent });
    const screen = { querySelector: (selector: string) => (selector.startsWith('iframe') ? frame : parent.querySelector(selector)) };
    wireFirstGame(screen as unknown as HTMLElement, room);
    return { frame, parent };
  };

  it('is always handed the table as it stands now', () => {
    set(null);
    F.keepTable('{"moves":[1]}');
    expect(window.ninefoldFirstGame!.saved).toBe('{"moves":[1]}');
    F.keepTable('{"moves":[1,2]}');
    expect(window.ninefoldFirstGame!.saved).toBe('{"moves":[1,2]}');
  });

  it('asks for the table before it hears a press: the guard against double presses goes in with the answer', () => {
    expect(app).toContain('host.saved');
    expect(app.indexOf('host.saved')).toBeLessThan(app.indexOf('addEventListener'));
  });

  it('gives a way back when its page does not come', () => {
    for (const page of [null, { querySelector: () => null }]) {
      const { frame, parent } = set(page);
      room.leave.mockClear();
      frame.dispatchEvent(new Event('load'));
      expect(parent.innerHTML).toContain('Return to the study');
      parent.querySelector('button')!.dispatchEvent(new Event('click'));
      expect(room.leave).toHaveBeenCalledTimes(1);
    }
    const { frame, parent } = set(Object.assign(new EventTarget(), { querySelector: () => ({}) }));
    frame.dispatchEvent(new Event('load'));
    expect(parent.innerHTML).toBe('');
    expect(frame.contentWindow.focus).toHaveBeenCalled();
  });

  it('is left by Escape when the focus is outside it', () => {
    expect(main).toMatch(/event\.key === 'Escape' && session\.screen === 'first-game'\) \{\s*leaveFirstGame\(\);\s*return;/);
    expect(main).toContain('leave: leaveFirstGame');
  });
});

/* ───────────── what he has to say ───────────── */

describe('his concession', () => {
  /** A document that opens one page, and will not focus what is not shown yet, as a browser will not. */
  const stage = () => {
    let shown: El, focused = '';
    const leaf = new El();
    const key = (name: string) => Object.assign(new El(), { focus: () => { if (shown.open) focused = name; } });
    leaf.querySelector = (selector) => key(selector);
    const make = () => {
      shown = new El();
      shown.showModal = () => { shown.open = true; focused = '×'; };
      shown.querySelector = (selector) => (selector === '.ending-leaf' ? leaf : leaf.querySelector(selector));
      return shown;
    };
    const study = new El(), news = new El();
    const said: string[] = [];
    Object.assign(news, { insertAdjacentHTML: (_: string, html: string) => said.push(html) });
    news.classList.add('of-stone');
    study.parts.set('.study-news', news);
    vi.stubGlobal('document', { createElement: make, body: new El(), querySelector: (selector: string) => (selector === '.screen.study' ? study : null) });
    return {
      news, said,
      focused: () => focused,
      close: () => shown.close(),
      goOn: () => {
        const click = new Event('click');
        Object.defineProperty(click, 'target', { value: { closest: (selector: string) => (selector === '[data-on]' ? {} : null) } });
        leaf.dispatchEvent(click);
      },
    };
  };
  const LINES = ['h0>0 h0>1 h0>2 h0>4 h0>6 h0>5 h0>3 h0>7', '18>19 19>20 11>12 13>5 21>13 13>21 21>13', 'h3>3 h1>16 h1>22 7>9 h0>10 3>2',
    'h0>11 h3>19 h0>10 h0>8 h0>12 11>12 12>11', 'h6>17 h0>16 h0>18 h0>21 h0>20 h0>22 h0>19 h0>23 17>24', 'h0>14 0>7 h2>15 h2>4 13>5 h0>6 h0>6',
    'h0>11 20>19 19>27 27>19 h0>15 h0>0', 'h0>8 h0>15 h0>10 h0>11 5>13 8>9 9>8', 'h1>3 h1>7 h1>11 h1>13 h1>1 13>5 h0>17 1>9 h0>1']
    .map((words) => words.split(' ').map((word) => {
      const [from, to] = word.split('>');
      return from[0] === 'h' ? { place: Number(from.slice(1)), to: Number(to) } : { from: Number(from), to: Number(to) };
    }));
  const allLamps = () => {
    kept.set('ninefold-last-school-v1', JSON.stringify({ lifted: true, aligned: true, written: true, open: true, fires: LINES }));
    S.resetSchool();
  };
  afterEach(() => { vi.stubGlobal('document', undefined); });

  it('opens with the keys on Go on, and so does the last page of The Last School', () => {
    win(5);
    const page = stage();
    showConcession(() => {}, () => {}, () => {});
    expect(page.focused()).toBe('[data-on]');
    allLamps();
    const last = stage();
    showSchoolEnding(() => {});
    expect(last.focused()).toBe('[data-on]');
  });

  it('leaves the study as soon as he has been heard, and not before', () => {
    allLamps();
    F.sitDown();
    win(5);
    const { news, said, goOn, close } = stage();
    news.textContent = V.studyNews();
    expect(news.textContent).toContain('He would like a word');
    V.sitWithHim(() => {}, () => {});
    goOn();
    close();
    expect(said).toEqual([]);
    V.sitWithHim(() => {}, () => {});
    for (let i = 0; i < 4; i++) goOn();
    expect(F.hasLamp()).toBe(true);
    close();
    expect(said).toHaveLength(1);
    expect(said[0]).toContain('The Last School');
    expect(news.textContent).not.toContain('He would like a word');
    expect(news.classList.contains('of-stone')).toBe(false);
  });

  it('is announced clear of his stone, as the stone itself is', () => {
    expect(V.ofStone('')).toBe(false);
    allLamps();
    expect(V.ofStone(V.studyNews())).toBe(V.studyNews() === F.firstGameNews());
    expect(V.ofStone(F.firstGameNews())).toBe(true);
    expect(V.ofStone(schoolNews() || 'Something else.')).toBe(false);
    win(5);
    expect(V.studyNews()).toContain('He would like a word');
    expect(V.ofStone(V.studyNews())).toBe(true);
  });
});

/* ───────────── his stone, held still ───────────── */

describe('his green stone', () => {
  it('keeps a glow in both editions when nothing may move', () => {
    expect(sheet('../src/firstGame.css')).toMatch(/:root\[data-motion="still"\] \.study-stone\.his \{[^}]*filter: drop-shadow/);
    const engraved = sheet('../src/engraved/study.css');
    // The press takes every drop-shadow out of a rule outside this block.
    const own = engraved.indexOf('@supports (--engraved: 1)');
    const held = engraved.search(/\n {2}:root\.edition-engraved \.study-scene \.study-stone\.his \{ filter: drop-shadow/);
    expect(own).toBeGreaterThan(-1);
    expect(held).toBeGreaterThan(own);
  });
});

/* ───────────── a controller ───────────── */

describe('a controller at the First Game', () => {
  const CONTROLS = 'button, a[href]';
  /** A page with its controls in it, each known by the selectors that it answers to. */
  function pageOf(controls: { name: string; is: string; x: number; takes?: string[] }[]) {
    const heard: string[] = [], pressed: string[] = [];
    const body = new El();
    const page = Object.assign(new El(), { body, documentElement: new El(), activeElement: body as unknown, dialogs: [] as El[] });
    const hear = (on: string, takes: string[] = []) => (event: Event) => {
      const { key } = event as KeyboardEvent;
      heard.push(`${on} ${key}`);
      if (takes.includes(key)) event.preventDefault();
    };
    body.addEventListener('keydown', hear('body'));
    const all = controls.map(({ name, is, x, takes }) => {
      const el = Object.assign(new El(), {
        matches: (selector: string) => selector.split(', ').includes(is), closest: () => null, checkVisibility: () => true, getClientRects: () => [1],
        getBoundingClientRect: () => ({ left: x, right: x, top: 0, bottom: 0, width: 0, height: 0 }), focus: () => { page.activeElement = el; }, scrollIntoView: () => {},
        // A point on the board is a drawing, and has no click of its own.
        ...(is === '.site' ? {} : { click: () => pressed.push(name) }),
      });
      el.addEventListener('keydown', hear(name, takes));
      return el;
    });
    page.querySelectorAll = ((selector: string) => (selector === 'dialog[open]' ? page.dialogs : selector.startsWith(CONTROLS) ? all : [])) as never;
    page.querySelector = (selector) => (selector === 'dialog[open]' ? page.dialogs[0] ?? null : null);
    for (const el of all) el.querySelectorAll = () => [];
    return { page, heard, pressed, all };
  }

  function hold() {
    const outer = pageOf([]);
    const inner = pageOf([{ name: 'leave', is: 'button', x: 0 }, { name: 'point', is: '.site', x: 50, takes: ['Enter', 'ArrowRight'] }]);
    const frame = { contentDocument: inner.page as unknown };
    inner.page.querySelector = (selector) => (selector === '#dots .site' ? inner.all[1] : selector === 'dialog[open]' ? inner.page.dialogs[0] ?? null : null);
    outer.page.querySelector = (selector) => (selector.startsWith('iframe') ? frame as unknown as El : null);
    vi.stubGlobal('document', Object.assign(outer.page, { hasFocus: () => true }));
    const buttons = Array.from({ length: 17 }, () => ({ pressed: false }));
    vi.stubGlobal('navigator', { getGamepads: () => [{ connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons }] });
    vi.stubGlobal('KeyboardEvent', class extends Event { key: string; constructor(type: string, init: KeyboardEventInit) { super(type, init); this.key = init.key!; } });
    let next: (now: number) => void = () => {}, now = 0;
    vi.stubGlobal('requestAnimationFrame', (run: typeof next) => { next = run; });
    watchPads();
    const press = (button: number) => { for (const pressed of [true, false]) { buttons[button].pressed = pressed; next(now += 1000); } };
    return { outer, inner, frame, press };
  }
  afterEach(() => { vi.stubGlobal('navigator', undefined); vi.stubGlobal('document', undefined); });

  it('plays on the board in the frame, and leaves with B', () => {
    const { outer, inner, press } = hold();
    press(0);
    expect(inner.page.activeElement).toBe(inner.all[1]);
    inner.heard.length = 0;
    press(0);
    press(15);
    press(1);
    expect(inner.heard).toEqual(['point Enter', 'point ArrowRight', 'point Escape']);
    expect(outer.heard).toEqual([]);
    expect(inner.page.documentElement.classList.contains('using-pad')).toBe(true);
  });

  it('goes on from the edge of the board to the buttons, and presses them', () => {
    const { inner, press } = hold();
    press(0);
    press(14);
    expect(inner.page.activeElement).toBe(inner.all[0]);
    press(0);
    expect(inner.pressed).toEqual(['leave']);
  });

  it('closes an open page of the game before it leaves', () => {
    const { inner, press } = hold();
    const sheetOpen = new El();
    sheetOpen.open = true;
    inner.page.dialogs = [sheetOpen];
    press(1);
    expect(sheetOpen.open).toBe(false);
    expect(inner.heard).toEqual([]);
  });

  it('tells the room itself when the game has not come', () => {
    const { outer, frame, press } = hold();
    frame.contentDocument = null;
    press(1);
    expect(outer.heard).toEqual(['body Escape']);
  });
});
