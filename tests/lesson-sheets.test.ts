import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { ignoreDoublePresses } from '../src/doubleTap';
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
/** A press with a finger. Every key pressed here lies in the same place. */
const tap = (timeStamp: number) => key().fire('click', { detail: 1, timeStamp, clientX: 180, clientY: 600 });
function confirm(at = 0) {
  const dialog = sheet();
  tap(at);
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
  ignoreDoublePresses();
  for (const at of [1000, 2000]) {
    ask();
    choose(0);
    confirm(at);
  }
  ask();
  expect(workshopStep(game)).toBe('recap');
  tap(2150);
  expect(sheet().open).toBe(true);
  tap(2900);
  expect(sheet().open).toBe(false);
});
