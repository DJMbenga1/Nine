import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { deeperControls } from '../src/deeper';
import { DEPTHS, type DepthId } from '../src/game/depths';
import { completeMillIds } from '../src/game/board';
import { createRun, descend, leaveShop, moveStone, moveTargets, placeStone, previewMove, previewPlace, setTarget } from '../src/game/game';
import { formatPoints } from '../src/game/points';
import type { ActionScore, Color, GameState } from '../src/game/types';
import { relicForecast } from '../src/reliclinks';
import { asOrdinary, stone } from './helpers';
import { tinyPage, type Tiny } from './tinyDom';

const { readFileSync } = await import('node:fs' as string);
const source = (path: string): string => readFileSync(new URL(`../src/${path}`, import.meta.url), 'utf8');

/** A Deeper Measure with these stones on its board, and the wager it stands under. */
function below(id: DepthId, board: Record<number, Color>, change: Partial<GameState> = {}): GameState {
  let g = createRun(147, { degree: 5, keepsakes: false });
  while (g.round < 3) g = leaveShop(setTarget(g, 0));
  g = descend({ ...setTarget(g, 0), pendingNatures: [], wager: { round: 3, id } });
  const descent = asOrdinary(g.descent!);
  descent.board = descent.board.map((_, pos) => (board[pos] ? stone({ id: `b${pos}`, color: board[pos] }) : null));
  return { ...g, descent: { ...descent, auspices: [], ...change } };
}

describe('the table of a Deeper Measure', () => {
  let page: Tiny;
  let now: GameState;
  const text = (selector: string) => page.querySelector(selector)?.textContent.trim();
  const press = (name: string) => page.querySelector(`[data-deep="${name}"]`)!.fire('click');
  const keys = () => page.querySelectorAll('.dp-actions button').map((key) => key.textContent);
  const lit = () => page.querySelectorAll('.dp-spot.legal').map((spot) => spot.dataset.deep);
  const show = (game: GameState) => deeperControls(now = game, false, (next) => { now = next; });
  beforeEach(() => {
    page = tinyPage();
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
  });
  afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

  it('names the pull of The Wake, marks its stones, and ends when the last action’s pull is skipped', () => {
    const start = below('hourglass', { 3: 'red', 5: 'blue', 8: 'green' }, { relics: ['the-wake'], actions: 1 });
    show(start);
    press('seat-8');
    expect(keys()).toEqual([]);
    press('seat-9');
    expect(now.descent).toMatchObject({ phase: 'playing', actions: 0, memory: { magnet: { wake: true, to: 8, from: [5] } } });
    expect(text('.dp-note')).toBe('The Wake · Choose a stone to pull into point 9 for free.');
    expect(lit()).toEqual(['seat-5']);
    press('seat-5');
    expect(keys()).toEqual(['Pull', 'Skip pull']);
    press('hand-0');
    expect(keys()).toEqual(['Skip pull']);
    press('use-0');
    expect(now).toMatchObject({ phase: 'defeat', wager: { loss: { reason: 'actions' } } });
  });

  it('keeps what an action scored in view while the mouse rests on the point', () => {
    show(below('hourglass', { 0: 'red', 1: 'red' }, { hand: [stone({ id: 'h', color: 'red' })] }));
    const host = page.querySelector('dialog.dp-table')! as Tiny & Partial<Record<'onpointermove' | 'onpointerover', (event: object) => void>>;
    const mouse = (type: 'onpointermove' | 'onpointerover', name: string, clientX: number) =>
      host[type]?.({ target: page.querySelector(`[data-deep="${name}"]`), pointerType: 'mouse', clientX, clientY: 40.5 });
    mouse('onpointermove', 'seat-2', 30.5);
    press('hand-0');
    mouse('onpointerover', 'seat-2', 30.5);
    const foretold = /^\+[1-9][\d,]* points/.exec(text('#dp-forecast')!)![0];
    press('seat-2');
    expect(text('#dp-forecast')).toBe(foretold);
    // The browser tells the resting mouse of the point that was drawn under it.
    mouse('onpointerover', 'seat-2', 30.5);
    expect(text('#dp-forecast')).toBe(foretold);
    mouse('onpointerover', 'seat-3', 41);
    expect(text('#dp-forecast')).toBe('Point 4');
  });
});

describe('the forecast', () => {
  const ordinary = (change: Partial<GameState>): GameState => {
    const game = setTarget(asOrdinary(createRun(23, { board: 'classic', challenges: false, keepsakes: false })), 99999);
    const board = game.board.map((_, pos) => (pos < 2 ? stone({ id: `b${pos}`, color: 'red' as Color }) : null));
    return { ...game, auspices: [], relics: [], board, completedMills: completeMillIds(board), hand: [stone({ id: 'h', color: 'red' })], ...change };
  };
  const lines = (score: ActionScore) => score.mills.reduce((sum, mill) => sum + Number(mill.exact ?? mill.total), 0);

  it('says what The Rising Tide and The Eternal Furnace add to the lines', () => {
    for (const [change, notes] of [
      [{ treasures: ['flood'], actions: 4 }, []],
      [{ treasures: ['flood'], actions: 3 }, [['flood', 60]]],
      [{ treasures: ['furnace'], power: { fire: true } }, [['furnace', 30]]],
      [{ treasures: ['flood', 'furnace'], actions: 3, power: { fire: true } }, [['flood', 60], ['furnace', 90]]],
    ] as [Partial<GameState>, [DepthId, number][]][]) {
      const game = ordinary(change);
      const score = previewPlace(game, 0, 2)!;
      expect(relicForecast(score, game)).toEqual(notes.map(([id, points]) => `${DEPTHS[id].relic} · +${formatPoints(points)}`));
      expect(lines(score) + notes.reduce((sum, [, points]) => sum + points, 0)).toBe(score.points);
      expect(placeStone(game, 0, 2).score!.points).toBe(score.points);
    }
  });

  it('says what The Serpent’s Tail adds to a Restoration', () => {
    let game = placeStone(ordinary({ treasures: ['serpent'], actions: 9 }), 0, 2).state;
    const [away] = moveTargets(game, 2);
    game = moveStone(game, 2, away).state;
    const score = previewMove(game, away, 2)!;
    expect(score.mills.map((mill) => mill.formation)).toEqual(['restoration']);
    expect(relicForecast(score, game)).toEqual([`${DEPTHS.serpent.relic} · +90`]);
    expect(lines(score) + 90).toBe(score.points);
  });
});

describe('The Wandering Sigil under a finger', () => {
  const css = source('style.css');
  it('has a map as wide as the tray, and points that never lie across each other', () => {
    const touch = css.slice(css.indexOf('@media (hover: none) {\n  .sigil-map.board-labyrinth'), css.indexOf('.den-relic .tray-row'));
    expect(touch.match(/width: min\(100%, 368px, 80svh\)/g)).toHaveLength(2);
    expect(touch).toContain('button.sigil-point { width: max(14px, 6.5%); height: max(14px, 6.5%); }');
    // With a mouse, and in The Scribe's strip, the map stays as it is.
    expect(css).toMatch(/^\.sigil-map \{[^}]*width: min\(100%, 168px\)/m);
    expect(css.indexOf('.strip-row .sigil-map {')).toBeGreaterThan(css.indexOf('.sigil-map.board-labyrinth'));
  });
});

it('keeps each word on the keys of The Eternal Furnace beside its stone', () => {
  const css = source('deeper.css');
  expect(css).toMatch(/button\[data-deep\^="fire-"\] \{display:inline-flex;align-items:center/);
  expect(css).toMatch(/button\[data-deep\^="fire-"\] svg \{width:40px;height:40px\}/);
});
