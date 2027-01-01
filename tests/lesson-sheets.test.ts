import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { firstLesson, workshopLesson, workshopStep } from '../src/lesson';
import type { GameState } from '../src/game/types';
import { tinyPage, type Tiny } from './tinyDom';

let page: Tiny;
let game: GameState;
beforeEach(() => {
  page = tinyPage();
  game = { ...firstLesson(), phase: 'shop' };
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

type Closing = Tiny & { onclose(): void };
const sheet = () => page.querySelector('dialog') as Closing;
const key = () => sheet().querySelector('.gift-back')!;
/** The browser closes the sheet itself, as it does at the third Escape. */
function shut() {
  const dialog = sheet();
  dialog.close();
  dialog.onclose();
}
/** Opens the next sheet as the game does: from the answer to the last one. */
const ask = () => workshopLesson(game, (next) => { game = next; });
function choose(button: number) {
  const radio = sheet().querySelectorAll('input[name="mark"]')[0] as Tiny & { onchange(): void };
  radio.onchange();
  sheet().querySelectorAll('button[aria-pressed]')[button].press();
}
function confirm() {
  const dialog = sheet();
  key().fire('click', { detail: 1, timeStamp: performance.now() + 2000 });
  dialog.onclose();
}

it('cuts nothing when the browser closes a sheet, and opens it again as it was', () => {
  for (const step of ['stone', 'point'] as const) {
    ask();
    expect(workshopStep(game)).toBe(step);
    const dialog = sheet();
    choose(1);
    const before = game;
    for (let i = 0; i < 3; i++) shut();
    expect(game).toBe(before);
    expect(sheet()).toBe(dialog);
    expect(dialog.open).toBe(true);
    expect(dialog.querySelectorAll('[aria-pressed="true"]')).toHaveLength(1);
    expect(key().disabled).toBe(false);
    confirm();
    expect(sheet()).toBeNull();
  }
  expect(game.lesson?.workshop).toMatchObject({ inscription: 'ruby', point: 1, engraving: 'gilded' });
  // The last page asks nothing: closing it is reading it.
  ask();
  shut();
  expect(game.lesson?.workshopSeen).toBe(true);
});

it('keeps the page about both marks open through the second tap on Engrave point', () => {
  for (let i = 0; i < 2; i++) {
    ask();
    choose(0);
    confirm();
  }
  ask();
  expect(workshopStep(game)).toBe('recap');
  key().fire('click', { detail: 1, timeStamp: performance.now() + 150 });
  expect(sheet().open).toBe(true);
  key().fire('click', { detail: 1, timeStamp: performance.now() + 900 });
  expect(sheet().open).toBe(false);
});
