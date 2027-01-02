import { afterEach, describe, expect, it, vi } from 'vitest';
import { deeperControls } from '../src/deeper';
import { ignoreDoublePresses, turnPage } from '../src/doubleTap';
import { DEPTHS } from '../src/game/depths';
import { createRun, descend, grantRelic, setTarget } from '../src/game/game';
import { halfKey } from '../src/game/receipts';
import type { ActionResult, GameState, RelicId } from '../src/game/types';
import { chooseInvestment } from '../src/malachite';
import { chooseOffering } from '../src/pyre';
import { relicTray, type RelicMode } from '../src/relictray';
import { noteSecrets } from '../src/secrets';
import { offerSpool } from '../src/spool';
import { stone } from './helpers';
import { tinyPage, type Tiny } from './tinyDom';

const { readFileSync } = await import('node:fs' as string);
const read = (path: string): string => readFileSync(new URL(`../src/${path}`, import.meta.url), 'utf8');

// Each page below begins long after the last one ended.
let now = 0;
function open(markup = ''): Tiny {
  now += 10_000;
  const page = tinyPage(markup);
  vi.stubGlobal('HTMLButtonElement', class {});
  ignoreDoublePresses();
  return page;
}
/** A press with a finger, in the middle of the window unless it says where. Returns whether the key heard it. */
function tap(key: Tiny, after: number, { detail = 1, x = 200, y = 400 } = {}): boolean {
  let heard = false;
  key.addEventListener('click', () => { heard = true; });
  key.fire('click', { detail, timeStamp: now + after, clientX: x, clientY: y });
  return heard;
}
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const FLOORS = `<div class="table"><button id="seat"></button><button id="card"></button></div>
  <div class="den"><button id="leave"></button><button id="buy"></button></div><div id="overlay"><button id="close"></button></div><div id="pause"></div>`;

describe('the second half of a double press', () => {
  it('answers nothing that the first half opened, closed or uncovered', () => {
    const page = open(FLOORS);
    const [close, leave, pause, seat] = ['#close', '#leave', '#pause', '#seat'].map((id) => page.querySelector(id)!);
    expect(tap(close, 0)).toBe(true);
    // The count does not matter: on a key that has just come up, browsers begin again at one.
    expect([50, 150, 250, 499].map((at) => tap(leave, at))).toEqual([false, false, false, false]);
    expect(tap(leave, 150, { detail: 2 })).toBe(false);
    // A finger does not come down on the very same spot.
    expect(tap(leave, 200, { x: 212, y: 391 })).toBe(false);
    // Counted from the press that was answered.
    expect(tap(leave, 500)).toBe(true);
    expect(tap(pause, 1000)).toBe(true);
    expect(tap(seat, 1200)).toBe(false);
    expect(tap(seat, 1500)).toBe(true);
  });

  it('is known by the browser’s count where the player has set a longer time for it', () => {
    const page = open(FLOORS);
    const [buy, backdrop] = ['#buy', '#overlay'].map((id) => page.querySelector(id)!);
    expect(tap(buy, 0)).toBe(true);
    expect(tap(backdrop, 800, { detail: 2 })).toBe(false);
    // The next one is a press of its own, though some browsers begin to count at the key that came up.
    expect(tap(backdrop, 1300, { detail: 2 })).toBe(true);
  });

  it('is never looked for where nothing opened, closed or gave way', () => {
    const page = open(FLOORS);
    const [card, seat, buy] = ['#card', '#seat', '#buy'].map((id) => page.querySelector(id)!);
    // A stone and its point, two wares.
    expect([tap(card, 0), tap(seat, 60), tap(card, 120), tap(seat, 180)]).toEqual([true, true, true, true]);
    expect([tap(buy, 1000), tap(buy, 1080), tap(buy, 1160)]).toEqual([true, true, true]);
  });

  it('is never found in a press somewhere else, or by a key or a controller', () => {
    const page = open(FLOORS);
    const [close, leave, seat] = ['#close', '#leave', '#seat'].map((id) => page.querySelector(id)!);
    tap(close, 0);
    expect(tap(leave, 100, { y: 460 })).toBe(true);
    tap(close, 1000);
    expect(tap(leave, 1100, { detail: 0 })).toBe(true);
    // A page closed with Escape, or with a phone's way back from a dialog.
    for (const [after, way] of [[2000, 'keydown'], [3000, 'cancel']] as const) {
      tap(close, after);
      page.fire(way);
      expect(tap(seat, after + 100), way).toBe(true);
    }
  });

  it('is looked for where the keys change on a page that stays', () => {
    const buy = open(FLOORS).querySelector('#buy')!;
    tap(buy, 0);
    turnPage();
    expect(tap(buy, 200)).toBe(false);
    expect(tap(buy, 500)).toBe(true);
    expect(tap(buy, 700)).toBe(true);
  });
});

describe('a double press on the point that completes a mill', () => {
  const won = (points: number, more: Partial<ActionResult> = {}) => ({ ok: true, score: { points }, ...more }) as ActionResult;

  it('offers the Pyre no stone, and then only one for each press', () => {
    const page = open(FLOORS);
    const played: ActionResult[] = [];
    const lines = [{ millId: 0, points: [0, 1, 2], factor: '3' }], stones = [stone({ id: 'a' }), stone({ id: 'b' })];
    const last = won(81);
    const second = won(27, { pyre: { lines, stones, sacrifice: () => last } });
    const first = won(9, { pyre: { lines, stones, sacrifice: () => second } });
    tap(page.querySelector('#seat')!, 0);
    chooseOffering({ hand: stones } as GameState, first, (result) => played.push(result));
    const offer = () => page.querySelector('.pyre-choice fieldset button')!;
    tap(offer(), 150);
    expect(page.querySelector('.pyre-choice')!.textContent).toContain('Keep my hand · +9');
    tap(offer(), 900);
    tap(offer(), 1050);
    expect(page.querySelector('.pyre-choice')!.textContent).toContain('Keep my hand · +27');
    expect(played).toEqual([]);
    tap(offer(), 1400);
    expect(played).toEqual([last]);
  });

  it('invests nothing in Malachite', () => {
    const page = open(FLOORS);
    const played: ActionResult[] = [];
    const kept = won(40), bought = won(80);
    tap(page.querySelector('#seat')!, 0);
    chooseInvestment({ factor: 2, price: 5, money: 20, stones: [{ stone: stone({ id: 'm', intrinsic: 'malachite' }), position: 20 }], invest: () => bought }, kept, (result) => played.push(result));
    tap(page.querySelector('.invest')!, 150);
    tap(page.querySelector('.pass')!, 250);
    expect(played).toEqual([]);
    tap(page.querySelector('.invest')!, 600);
    expect(played).toEqual([bought]);
  });

  it('leaves Ariadne’s Spool wound', () => {
    const page = open(FLOORS);
    const played: ActionResult[] = [];
    const replay = won(90, { score: { points: 90, spool: [{}, {}] } as unknown as ActionResult['score'] });
    const step = won(30, { spool: { size: 2, unwind: () => replay } });
    tap(page.querySelector('#seat')!, 0);
    offerSpool(step, (result) => played.push(result));
    tap(page.querySelector('.unwind')!, 150);
    expect(played).toEqual([]);
    tap(page.querySelector('.unwind')!, 600);
    expect(played).toEqual([replay]);
  });
});

describe('a double press before a Deeper Measure', () => {
  it('on another board’s name accepts no wager', () => {
    let g = setTarget(createRun(21, { degree: 5, instrument: 'carillon', keepsakes: false }), 0);
    g = { ...g, round: 3, wager: { round: 3, id: 'hourglass' } };
    noteSecrets(halfKey('hourglass'));
    const page = open('<div class="kept-keys"></div>');
    deeperControls(g, true, (next) => { g = next; });
    page.querySelector('.kept-keys .dp-button')!.fire('click', { stopPropagation() {} });
    const key = (deep: string) => page.querySelector(`.dp-wager [data-deep="${deep}"]`)!;
    tap(key('choose-garden'), 0);
    tap(key('descend'), 150);
    expect([g.descent, page.querySelector('#dp-wager-name')!.textContent]).toEqual([undefined, DEPTHS.garden.name]);
    tap(key('descend'), 700);
    expect(g.descent).toBeTruthy();
  });
});

describe('a double press in a Deeper Measure', () => {
  function table(...relics: RelicId[]) {
    let g = setTarget(createRun(21, { degree: 5, instrument: 'carillon', keepsakes: false }), 0);
    for (const id of relics) g = grantRelic(g, id);
    g = descend({ ...grantRelic(g, 'the-silver-purse'), pendingNatures: [], money: 30, wager: { round: 1, id: 'hourglass' } });
    const page = open();
    deeperControls(g, false, (next) => { g = next; });
    const key = (words: string) => page.querySelectorAll('.dp-table button').find((button) => button.textContent.includes(words))!;
    return { page, key, purse: () => [g.descent!.money, g.descent!.actions], playing: () => !!g.descent };
  }

  it('buys one action of The Silver Purse, and two presses half a second apart buy two', () => {
    const { key, purse } = table();
    const [money, actions] = purse();
    tap(key('Buy action $3'), 0);
    tap(key('Buy action $6'), 150);
    expect(purse()).toEqual([money - 3, actions + 1]);
    tap(key('Buy action $6'), 500);
    expect(purse()).toEqual([money - 9, actions + 2]);
  });

  it('on Discard buys no action, though that key comes up in its place', () => {
    const { page, key, purse } = table();
    const [money, actions] = purse();
    tap(page.querySelector('.dp-hand button')!, 0);
    tap(key('Discard'), 1000);
    expect(key('Discard')).toBeUndefined();
    tap(key('Buy action $3'), 1150);
    expect(purse()).toEqual([money, actions - 1]);
    tap(key('Buy action $3'), 1600);
    expect(purse()).toEqual([money - 3, actions]);
  });

  it('on a relic’s key, or on its Cancel, buys no action', () => {
    const { page, key, purse } = table('last-tessera');
    const before = purse();
    tap(key('The Last Tessera'), 0);
    tap(key('Buy action $3'), 150);
    expect(key('The Last Tessera')).toBeUndefined();
    tap(key('Cancel'), 1000);
    tap(key('Buy action $3'), 1150);
    expect(purse()).toEqual(before);
    // Stones are still chosen as quickly as they are pressed.
    const stones = page.querySelectorAll('.dp-hand button');
    expect([tap(stones[0], 2000), tap(page.querySelectorAll('.dp-hand button')[1], 2100)]).toEqual([true, true]);
  });

  it('on Keep playing opens no second question', () => {
    const { key } = table();
    tap(key('Concede…'), 0);
    tap(key('Keep playing'), 1000);
    tap(key('Concede…'), 1150);
    expect(key('Concede…')).toBeTruthy();
  });

  it('never concedes', () => {
    const { key, playing } = table();
    tap(key('Concede…'), 0);
    tap(key('Concede and end Attempt'), 150);
    tap(key('Concede and end Attempt'), 450);
    expect(playing()).toBe(true);
    tap(key('Concede and end Attempt'), 700);
    expect(playing()).toBe(false);
  });
});

describe('a second press on a relic’s keys at the table', () => {
  /** The keys of a relic's question, drawn anew by every key that is heard. */
  function table(relic: RelicId, more: Partial<GameState> = {}) {
    const g = { ...grantRelic(setTarget(createRun(21, { degree: 0, keepsakes: false }), 9e6), relic), pendingNatures: [], ...more };
    const host = open('<div class="table"></div>').querySelector('.table')!;
    const ask = (mode: RelicMode) => {
      const { keys, choices, pages } = relicTray(g, mode, null)!;
      const args = [...keys, ...choices].filter((key) => key.relic === relic).map((key) => key.arg);
      host.innerHTML = [...args, ...pages.map((_, i) => `page:${i}`)].map((arg) => `<button data-relic="${relic}" data-arg="${arg}"></button>`).join('');
    };
    /** Presses the key whose argument begins so, and then has the question asked that it leads to. */
    const press = (arg: string, after: number, next?: RelicMode) => {
      const heard = tap(host.querySelector(`[data-arg^="${arg}"]`)!, after);
      if (heard) turnPage();
      if (heard && next) ask(next);
      return heard;
    };
    return { g, ask, press };
  }
  const five = (color: 'red' | 'blue' | 'green', i: number) => stone({ id: color + i, color });

  it('takes no stone that a turned page brought there, and turns the pages as quickly as they are pressed', () => {
    const { ask, press } = table('needle', { bag: Array.from({ length: 17 }, (_, i) => five('red', i)) });
    const page = (n: number): RelicMode => ({ kind: 'needle', page: n });
    ask(page(4));
    expect([press('prev', 0, page(3)), press('draw:', 150), press('next', 200), press('draw:', 600)]).toEqual([true, false, false, true]);
    expect([press('prev', 2000, page(2)), press('prev', 2150, page(1)), press('next', 3000, page(2)), press('next', 3150, page(3))]).toEqual([true, true, true, true]);
  });

  it('chooses another stone for Three Pockets, and discards none', () => {
    const { ask, press } = table('three-pockets', { hand: [five('red', 0), five('blue', 1), five('green', 2)] });
    const slots = (...all: number[]): RelicMode => ({ kind: 'pockets', slots: all, picks: [] });
    ask(slots());
    expect([press('slot:0', 0, slots(0)), press('slot:2', 200, slots(0, 2)), press('slot:1', 400, slots(0, 2, 1))]).toEqual([true, true, true]);
    expect([press('confirm', 550), press('reset', 700), press('confirm', 950)]).toEqual([false, false, true]);
  });

  it('chooses the next page of The Cipher Manuscript', () => {
    const { ask, press } = table('the-open-book');
    ask({ kind: 'book', order: [] });
    expect([press('page:1', 0, { kind: 'book', order: [1] }), press('page:0', 250)]).toEqual([true, true]);
  });

  it('tries the rings of Llull’s Wheels, and turns none', () => {
    const board = createRun(21).board.map((_, i) => (i < 3 || i === 9 ? five('red', i) : null));
    const { ask, press } = table('revolving-door', { board });
    ask({ kind: 'wheel', turn: { ring: 0, direction: 1 } });
    expect([press('next', 0), press('next', 150), press('reverse', 300), press('go', 450), press('go', 850)]).toEqual([true, true, true, false, true]);
  });

  it('chooses another mill for The Living Board', () => {
    const den = open('<div class="den"><button data-relic="the-living-board" data-arg="0"></button><button data-relic="the-living-board" data-arg="none"></button></div>');
    const [mill, none] = den.querySelectorAll('button');
    tap(mill, 0);
    turnPage();
    expect(tap(none, 250)).toBe(true);
  });
});

/** The view is drawn into a page this suite cannot hold: where it tells of a turned page is read from the source. */
describe('the table and the Workshop', () => {
  const view = read('view.ts');
  function block(head: string): string {
    const start = view.indexOf(head);
    expect(start, head).toBeGreaterThanOrEqual(0);
    return view.slice(start, view.indexOf('\n  }\n', start));
  }

  it('hear a press only after the guard, which knows every page that opens over them', () => {
    expect(view.indexOf('  ignoreDoublePresses();')).toBeGreaterThan(0);
    expect(view.indexOf('  ignoreDoublePresses();')).toBeLessThan(view.indexOf("root.addEventListener('click'"));
    const pages = /const PAGES = '([^']+)'/.exec(read('doubleTap.ts'))![1].split(', ');
    expect(pages).toContain('dialog');
    for (const page of pages) if (page !== 'dialog') expect(view, page).toContain(page[0] === '#' ? `id="${page.slice(1)}"` : `class="${page.slice(1)}`);
  });

  it('tell it when the keys change on a page that stays', () => {
    // A page of the Escape menu, among them the one that ends the Attempt.
    expect(block('function updatePause(next: Model) {')).toMatch(/if \(samePage\)[^\n]*\n\s*else turnPage\(\);/);
    const overlay = block('function updateOverlay(next: Model) {');
    expect(overlay).toContain('if (overlay.className !== `overlay ${kind}`) turnPage();');
    expect(overlay).toContain('if ((previous ?? null) !== next.picking.stoneId) turnPage();');
    expect(block('function updateRecord(next: Model) {')).toContain('if (wasFolded !== !!record?.folded) turnPage();');
    expect(block('function paint(next: Model) {')).toContain('if (fresh) turnPage();');
    // A relic's key that asks a question: The Smaragdine Tablet answers it by turning the stones.
    expect(block('function updateTray(next: Model) {')).toContain('if (!!tray?.prompt !== !!previousPrompt) turnPage();');
  });

  it('tell it of a fresh stand, which costs more the next time', () => {
    expect(read('main.ts')).toMatch(/session\.restocking = true;\s*turnPage\(\);/);
  });

  it('tell it of a relic brought back from loan, as the case stays open for the next', () => {
    expect(read('main.ts')).toMatch(/function bringBack\([^}]*\n  turnPage\(\);/);
  });

  it('tell it of every key of a relic, whose next question or the keys beside it come up there', () => {
    // With another relic's question open there is no other sign.
    expect(read('main.ts')).toMatch(/\n    turnPage\(\);\s*if \(game\.phase === 'shop'\)[^\n]*\n\s*else if \(playing\(\)\) relicKey\(game, relic, arg\);/);
  });
});
