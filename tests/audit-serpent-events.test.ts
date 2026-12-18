import { describe, expect, it } from 'vitest';
import { boardOf, completeMillIds } from '../src/game/board';
import {
  createRun,
  editMeasure,
  hasLegalAction,
  invertWorld,
  moveStone,
  placeStone,
  previewInvert,
  previewPull,
  pullStone,
  retortStone,
} from '../src/game/game';
import type { ActionResult, Color, GameState, OmenId, RelicId } from '../src/game/types';
import { relicTray } from '../src/relictray';
import { asOrdinary, stone } from './helpers';

/** A plain Attempt on the classic board: no keepsake, no Omens, ordinary stones, a target out of reach. */
function run(...relics: RelicId[]): GameState {
  const state = asOrdinary(createRun(101, { keepsakes: false, challenges: false }));
  // No instrument, so each figure is the relic's own.
  return { ...state, instrumentId: null as unknown as GameState['instrumentId'], relics, relicsAcquired: relics, auspices: [], target: 99999, targetExact: '99999', actions: 20 };
}

/** Lay stones on the board by point, and the hand by color. Every stone keeps its own identity. */
function lay(state: GameState, board: Record<number, Color>, hand: Color[] = []): GameState {
  const next = { ...state, board: state.board.slice(), hand: state.hand.slice() };
  for (const [pos, color] of Object.entries(board)) next.board[Number(pos)] = stone({ id: `b${pos}`, color });
  hand.forEach((color, index) => { next.hand[index] = { ...next.hand[index], color }; });
  return { ...next, completedMills: completeMillIds(next.board, next.engravings, boardOf(next.boardId)) };
}

function under(state: GameState, ...omens: OmenId[]): GameState {
  return omens.length ? editMeasure(state, (m) => ({ ...m, kind: 'omen', omens })) : state;
}

function magnetic(state: GameState, pos: number): GameState {
  const board = state.board.slice();
  board[pos] = { ...(board[pos] as NonNullable<GameState['board'][number]>), type: 'magnetic' };
  return { ...state, board };
}

const red = (state: GameState) => state.hand.findIndex((s) => s.color === 'red');
const blue = (state: GameState) => state.hand.findIndex((s) => s.color === 'blue');
const glassed = (result: ActionResult) => (result.score?.mills ?? []).some((mill) => mill.multipliers.some((m) => m.relic === 'glass-house'));

describe('a mill The Broken Serpent keeps from scoring is still formed', () => {
  it('Glass House stays whole when an action forms a mill only again', () => {
    const base = under(lay(run('glass-house'), { 0: 'red', 1: 'red', 8: 'red', 10: 'red', 16: 'red', 17: 'red' }, ['red', 'red']), 'broken-serpent');
    const first = placeStone(base, red(base), 2); // 0·1·2
    expect(first.score?.mills.map((m) => m.millId)).toEqual([0]);
    expect(glassed(first)).toBe(true);
    const across = moveStone(first.state, 1, 9); // 8·9·10, and 0·1·2 breaks
    expect(across.score?.mills.map((m) => m.millId)).toEqual([4]);
    expect(across.state.memory.shattered ?? false).toBe(false);
    const back = moveStone(across.state, 9, 1); // 0·1·2 again: formed, scores nothing
    expect(back.score?.mills).toEqual([]);
    expect(back.score?.suppressed).toEqual([0]);
    expect(back.state.memory.shattered ?? false).toBe(false);
    // The glass still holds for the next fresh mill.
    const fresh = placeStone(back.state, red(back.state), 18); // 16·17·18
    expect(fresh.score?.mills.map((m) => m.millId)).toEqual([8]);
    expect(glassed(fresh)).toBe(true);
    // A slide that forms nothing at all still breaks it.
    const quiet = moveStone(first.state, 10, 11);
    expect(quiet.score?.mills).toEqual([]);
    expect(quiet.score?.suppressed).toEqual([]);
    expect(quiet.state.memory.shattered).toBe(true);
  });

  it('The Stage Door answers the first move that forms a mill, though the Serpent keeps it from scoring', () => {
    for (const omens of [['broken-serpent'], []] as OmenId[][]) {
      const base = under(lay(run('backstage'), { 0: 'red', 1: 'red' }, ['red']), ...omens);
      const placed = placeStone(base, red(base), 2);
      expect(placed.score?.mills.map((m) => m.millId)).toEqual([0]);
      const away = moveStone(placed.state, 2, 3);
      expect(away.extraActions ?? []).not.toContainEqual({ relic: 'backstage', count: 1 });
      const back = moveStone(away.state, 3, 2);
      expect(back.score?.suppressed).toEqual(omens.length ? [0] : []);
      expect(back.extraActions ?? []).toContainEqual({ relic: 'backstage', count: 1 });
      expect(back.state.actions).toBe(away.state.actions);
    }
  });

  it('The Unfinished Work pays when the next action forms a different mill only again', () => {
    for (const omens of [['broken-serpent'], []] as OmenId[][]) {
      let state = under(lay(run('the-unfinished-work'), { 0: 'red', 1: 'red', 8: 'red', 9: 'red' }, ['red', 'red']), ...omens);
      state = placeStone(state, red(state), 2).state; // 0·1·2 scores
      state = placeStone(state, red(state), 10).state; // 8·9·10 scores
      state = moveStone(state, 10, 11).state; // breaks 8·9·10
      expect(state.memory.unfinished).toEqual([4]);
      state = moveStone(state, 2, 3).state; // breaks 0·1·2
      expect(state.memory.unfinished).toEqual([0]);
      // Forming the broken mill itself again pays nothing, with or without the Omen.
      const same = moveStone(state, 3, 2);
      expect(same.extraActions ?? []).not.toContainEqual({ relic: 'the-unfinished-work', count: 2 });
      const before = state.actions;
      const result = moveStone(state, 11, 10); // 8·9·10 again: a different mill
      expect(result.score?.suppressed).toEqual(omens.length ? [4] : []);
      expect(result.score?.mills.map((m) => m.millId)).toEqual(omens.length ? [] : [4]);
      expect(result.extraActions ?? []).toContainEqual({ relic: 'the-unfinished-work', count: 2 });
      expect(result.state.actions).toBe(before - 1 + 2);
    }
  });

  it('The Tallow Candle and The Worn Sandal read a mill formed again as scoring nothing', () => {
    // A placement on an Auspice that forms 0·1·2 again scores nothing: the Candle gives its action back.
    let tallow = under(lay(run('the-tallow-candle'), { 0: 'red', 1: 'red' }, ['red', 'red']), 'broken-serpent');
    tallow = placeStone(tallow, red(tallow), 2).state;
    tallow = moveStone(tallow, 2, 3).state;
    tallow = { ...tallow, auspices: [{ pos: 2, kind: 'lamp' }] };
    const lit = placeStone(tallow, red(tallow), 2);
    expect(lit.score?.mills).toEqual([]);
    expect(lit.score?.suppressed).toEqual([0]);
    expect(lit.extraActions ?? []).toContainEqual({ relic: 'the-tallow-candle', count: 1 });
    // A slide that forms 0·1·2 again scores nothing: the Sandal lends the slider its +80.
    let sandal = under(lay(run('the-worn-sandal'), { 0: 'red', 1: 'red' }, ['red']), 'broken-serpent');
    sandal = placeStone(sandal, red(sandal), 2).state;
    const slider = sandal.board[2]!.id;
    sandal = moveStone(sandal, 2, 3).state;
    expect(sandal.memory.sandal?.[slider]).toBe(80);
    const again = moveStone(sandal, 3, 2);
    expect(again.score?.suppressed).toEqual([0]);
    expect(again.state.memory.sandal?.[slider]).toBe(160);
  });
});

describe('a slide The Broken Circle pays does not score nothing', () => {
  it('readies no Unfinished Work and lends no Sandal points; a second, unpaid break does', () => {
    let state = lay(run('the-broken-circle', 'the-unfinished-work', 'the-worn-sandal'), { 0: 'red', 1: 'red', 12: 'blue', 13: 'blue' }, ['red', 'blue']);
    state = placeStone(state, red(state), 2).state; // 30
    const slider = state.board[2]!.id;
    const paid = moveStone(state, 2, 3);
    expect(paid.score?.mills).toEqual([]);
    expect(paid.score?.points).toBe(15);
    expect(paid.state.memory.unfinished ?? []).toEqual([]);
    expect(paid.state.memory.sandal?.[slider]).toBeUndefined();
    const next = placeStone(paid.state, blue(paid.state), 14); // 12·13·14
    expect(next.score?.mills.map((m) => m.millId)).toEqual([6]);
    expect(next.extraActions ?? []).not.toContainEqual({ relic: 'the-unfinished-work', count: 2 });
    // The Circle pays once for each mill: breaking 0·1·2 a second time scores nothing.
    const reformed = moveStone(paid.state, 3, 2);
    expect(reformed.score?.mills.map((m) => m.millId)).toEqual([0]);
    const unpaid = moveStone(reformed.state, 2, 3);
    expect(unpaid.score?.points ?? 0).toBe(0);
    expect(unpaid.state.memory.unfinished).toEqual([0]);
    expect(unpaid.state.memory.sandal?.[slider]).toBe(80);
  });
});

describe('The Cartographer answers only the practitioner\'s own steps', () => {
  it('pays nothing for the mills The Smaragdine Tablet scores', () => {
    let state = lay(run('the-cartographer', 'the-inverted-world'), { 0: 'red', 1: 'red' }, ['red']);
    const placed = placeStone(state, red(state), 2);
    expect(placed.extraActions ?? []).toContainEqual({ relic: 'the-cartographer', count: 1 });
    state = placed.state;
    expect(state.memory.charted).toBe(1);
    const turned = invertWorld(state);
    expect(turned.ok).toBe(true);
    expect(turned.score?.mills.map((m) => m.millId)).toEqual([2]);
    expect(turned.extraActions ?? []).not.toContainEqual({ relic: 'the-cartographer', count: 1 });
    expect(turned.state.actions).toBe(state.actions);
    expect(turned.state.memory.charted).toBe(1);
  });

  it('pays nothing for a Magnetic pull, and still pays the next mill on uncharted ends', () => {
    // The Magnetic blue slides 1→0; the red on 2, pulled into 1, forms 1·9·17 on uncharted ends.
    let state = lay(run('the-cartographer'), { 1: 'blue', 2: 'red', 9: 'red', 17: 'red', 20: 'green', 21: 'green' }, ['green']);
    state = magnetic(state, 1);
    const slid = moveStone(state, 1, 0);
    expect(slid.score?.mills).toEqual([]);
    const preview = previewPull(slid.state, 2);
    const pulled = pullStone(slid.state, 2);
    expect(pulled.score).toEqual(preview);
    expect(pulled.score?.mills.map((m) => m.millId)).toEqual([12]);
    expect(pulled.extraActions ?? []).not.toContainEqual({ relic: 'the-cartographer', count: 1 });
    expect(pulled.state.actions).toBe(slid.state.actions);
    expect(pulled.state.memory.charted ?? 0).toBe(0);
    const placed = placeStone(pulled.state, 0, 22); // 20·21·22
    expect(placed.score?.mills.map((m) => m.millId)).toEqual([10]);
    expect(placed.extraActions ?? []).toContainEqual({ relic: 'the-cartographer', count: 1 });
  });
});

describe('The Smaragdine Tablet does not turn a Phantom\'s ghost', () => {
  /** A Phantom on 1 that has slid to 9, leaving its ghost on 1, and a blue stone on 10. */
  function haunted(extra: Record<number, Color> = {}): GameState {
    const state = lay(run('the-inverted-world'), { 10: 'blue', ...extra });
    state.board[1] = stone({ id: 'ph', color: 'red', intrinsic: 'phantom', rarity: 'legendary' });
    const slid = moveStone(state, 1, 9);
    expect(slid.ok).toBe(true);
    expect(slid.state.board[1]?.spectral).toBe(true);
    return slid.state;
  }

  it('leaves the ghost on its point while the stones turn, and it fades as before', () => {
    const state = haunted();
    const ghost = state.board[1]!;
    const preview = previewInvert(state);
    expect(preview.reason).toBeNull();
    expect(preview.board[1]).toEqual(ghost);
    expect(preview.board[5]).toBeNull();
    expect(preview.board[13]?.id).toBe('ph');
    expect(preview.board[14]?.id).toBe('b10');
    const turned = invertWorld(state);
    expect(turned.ok).toBe(true);
    expect(turned.score).toEqual(preview.score);
    expect(turned.state.board[1]).toEqual(ghost);
    expect(turned.state.board[5]).toBeNull();
    expect(turned.state.board[13]?.id).toBe('ph');
    expect(turned.state.memory.tenure[1]).toBe(state.memory.tenure[1]);
    expect(turned.state.memory.tenure[13]).toBe(1);
    // The ghost still lasts until the end of the next action.
    const after = placeStone(turned.state, 0, 20);
    expect(after.state.board[1]).toBeNull();
  });

  it('is not refused for a closed point opposite a ghost', () => {
    const sealed = editMeasure(haunted(), (m) => ({ ...m, sealed: [5] }));
    const preview = previewInvert(sealed);
    expect(preview.reason).toBeNull();
    expect(preview.illegal).toEqual([]);
    const turned = invertWorld(sealed);
    expect(turned.ok).toBe(true);
    expect(turned.state.board[1]?.spectral).toBe(true);
    expect(turned.state.board[13]?.id).toBe('ph');
  });

  it('lets a ghost fade when a turned stone takes its point', () => {
    const state = haunted({ 5: 'blue' });
    const preview = previewInvert(state);
    expect(preview.reason).toBeNull();
    expect(preview.board[1]?.id).toBe('b5');
    const turned = invertWorld(state);
    expect(turned.ok).toBe(true);
    expect(turned.state.board[1]?.id).toBe('b5');
    expect(turned.state.board.some((entry) => entry?.spectral)).toBe(false);
  });

  it('finds nothing to turn when only a ghost is on the board', () => {
    const state = haunted();
    const lone = { ...state, board: state.board.map((entry) => (entry?.spectral ? entry : null)), completedMills: [] };
    expect(previewInvert(lone).reason).toBe('empty');
    expect(invertWorld(lone).ok).toBe(false);
    // The Retort can leave a ghost alone on the board: the Tablet does not keep it open.
    const taken = retortStone({ ...lay(run('the-retort', 'the-inverted-world'), {}), board: lone.board.map((entry, pos) => (pos === 9 ? stone({ id: 'ph', intrinsic: 'phantom' }) : entry)) }, 9);
    expect(taken.ok).toBe(true);
    expect(previewInvert(taken.state).reason).toBe('empty');
    expect(hasLegalAction({ ...taken.state, hand: [], bag: [] })).toBe(false);
    // The tray offers the Tablet's key only while a stone can turn, as on an empty board.
    const tablet = (tray: ReturnType<typeof relicTray>) => (tray?.keys ?? []).some((key) => key.relic === 'the-inverted-world');
    expect(tablet(relicTray(state, null, null))).toBe(true);
    expect(tablet(relicTray(lone, null, null))).toBe(false);
    expect(tablet(relicTray(taken.state, null, null))).toBe(false);
  });
});
