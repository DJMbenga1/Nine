import { describe, expect, it } from 'vitest';
import { boardOf, completeMillIds } from '../src/game/board';
import {
  altarTargets,
  createRun,
  discardStone,
  editMeasure,
  engraveCopy,
  exchangeStone,
  exchangeTargets,
  grantEngraving,
  hasLegalAction,
  invertWorld,
  keyTargets,
  moveStone,
  placementTargets,
  placeStone,
  previewAltar,
  previewInvert,
  previewPlace,
  previewPull,
  pullStone,
  pullTargets,
  relicReady,
  retortStone,
  sacrificeStone,
  transmuteStone,
  unlockAffliction,
} from '../src/game/game';
import type { ActionScore, Color, GameState, RelicId } from '../src/game/types';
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

function magnetic(state: GameState, pos: number): GameState {
  const board = state.board.slice();
  board[pos] = { ...(board[pos] as NonNullable<GameState['board'][number]>), type: 'magnetic' };
  return { ...state, board };
}

function withTarget(state: GameState, target: number): GameState {
  return { ...state, target, targetExact: String(target) };
}

const bells = (score: ActionScore | undefined) => (score?.mills ?? []).flatMap((mill) => mill.multipliers.filter((m) => m.relic === 'the-ninth-bell'));
const oil = (score: ActionScore | undefined) => (score?.mills ?? []).flatMap((mill) => mill.flats.filter((flat) => flat.relic === 'night-shift'));

/**
 * A board that falls quiet with actions left: every point filled but 2, no line standing but the reds
 * at 0 and 1 waiting for a third, two reds in hand and nothing in the bag. Placing a red on 2 completes
 * the mill and leaves a red in hand with nowhere to go, nothing to draw and nothing to slide.
 */
function quiet(...relics: RelicId[]): GameState {
  const colors: Record<number, Color> = {
    0: 'red', 1: 'red', 3: 'blue', 4: 'red', 5: 'blue', 6: 'green', 7: 'blue',
    8: 'green', 9: 'blue', 10: 'green', 11: 'green', 12: 'blue', 13: 'green', 14: 'blue', 15: 'green',
    16: 'blue', 17: 'green', 18: 'blue', 19: 'blue', 20: 'green', 21: 'blue', 22: 'green', 23: 'blue',
  };
  const state = lay(run(...relics), colors);
  const hand = [stone({ id: 'h0', color: 'red' }), stone({ id: 'h1', color: 'red' })];
  const laid: GameState = { ...state, hand, bag: [], discard: [], actions: 5 };
  // The mill on 2 alone does not reach the target: one point more than it scores.
  const points = previewPlace(laid, 0, 2)?.points ?? 0;
  expect(points).toBeGreaterThan(0);
  return withTarget(laid, points + 1);
}

describe('a board falls quiet only when no relic can act either', () => {
  it('without a relic, the last open point filled with actions left still loses the Measure', () => {
    const result = placeStone(quiet(), 0, 2);
    expect(result.ok).toBe(true);
    expect(result.state.phase).toBe('defeat');
    expect(result.outcome).toBe('lose');
    expect(result.state.actions).toBe(4);
  });

  it('The Sacrificial Altar may still keep it', () => {
    const placed = placeStone(quiet('the-sacrificial-altar'), 0, 2);
    expect(placed.state.phase).toBe('playing');
    expect(hasLegalAction(placed.state)).toBe(true);
    expect(altarTargets(placed.state, 0)).toEqual([0]);
    const kept = sacrificeStone(placed.state, 0, 0);
    expect(kept.ok).toBe(true);
    expect(kept.outcome).toBe('win');
    expect(kept.state.phase).toBe('shop');
  });

  it('The Smaragdine Tablet may still keep it', () => {
    const placed = placeStone(quiet('the-inverted-world'), 0, 2);
    expect(placed.state.phase).toBe('playing');
    expect(previewInvert(placed.state).score).not.toBeNull();
    const kept = invertWorld(placed.state);
    expect(kept.ok).toBe(true);
    expect(kept.outcome).toBe('win');
  });

  it('The Great Work\'s offer may still keep it', () => {
    const placed = placeStone(quiet('the-great-transmutation'), 0, 2);
    expect(placed.state.phase).toBe('playing');
    expect(placed.state.memory.transmute?.[0]).toMatchObject({ millId: 0, color: 'red' });
    // Turning the blue on 3 red completes 2·3·4.
    const kept = transmuteStone(placed.state, 0, 3);
    expect(kept.ok).toBe(true);
    expect(kept.outcome).toBe('win');
  });

  it('The Lodestone may still act, for an action, and the Measure is reckoned again after it', () => {
    const placed = placeStone(quiet('the-lodestone'), 0, 2);
    expect(placed.state.phase).toBe('playing');
    expect(exchangeTargets(placed.state, 0).length).toBeGreaterThan(0);
    const traded = exchangeStone(placed.state, 0, 9);
    expect(traded.ok).toBe(true);
    expect(traded.state.actions).toBe(3);
    // Nothing is left to play: now the board falls quiet.
    expect(traded.state.phase).toBe('defeat');
  });

  it('The Retort may still take a stone back, and the point it leaves may be played', () => {
    const placed = placeStone(quiet('the-retort'), 0, 2);
    expect(placed.state.phase).toBe('playing');
    const taken = retortStone(placed.state, 9);
    expect(taken.ok).toBe(true);
    expect(taken.state.phase).toBe('playing');
    expect(placementTargets(taken.state, 0)).toContain(9);
  });

  it('The Black Key may still lift the Seal that keeps the last stone out', () => {
    // Point 12 is sealed and empty: the red left in hand has nowhere to go.
    const base = quiet('the-black-key');
    const open = { ...base, board: base.board.map((entry, pos) => (pos === 12 ? null : entry)) };
    const sealed = editMeasure(open, (m) => ({ ...m, kind: 'affliction', afflictions: ['sealed'], sealed: [12] }));
    const placed = placeStone(sealed, 0, 2);
    expect(placed.state.phase).toBe('playing');
    expect(keyTargets(placed.state)).toEqual([{ affliction: 'sealed', pos: 12 }]);
    const lifted = unlockAffliction(placed.state, { affliction: 'sealed', pos: 12 });
    expect(lifted.ok).toBe(true);
    expect(lifted.state.phase).toBe('playing');
    expect(placementTargets(lifted.state, 0)).toEqual([12]);
  });

  it('a relic already used, or one that makes no move, does not keep a quiet board open', () => {
    const spent = quiet('the-sacrificial-altar');
    const used = { ...spent, memory: { ...spent.memory, used: ['the-sacrificial-altar' as RelicId] } };
    expect(placeStone(used, 0, 2).state.phase).toBe('defeat');
    // The Self-Cutting Burin's offer stands, but copying an engraving plays nothing.
    const burin = grantEngraving(quiet('the-self-cutting-burin'), 0, 'gilded');
    const placed = placeStone(burin, 0, 2);
    expect(placed.state.memory.burin).toMatchObject({ millId: 0 });
    expect(placed.state.phase).toBe('defeat');
    expect(placed.outcome).toBe('lose');
  });
});

describe('a discard is an action: the last step\'s offers end with it', () => {
  it('a Magnetic pull is no longer offered after a discard, a free one too', () => {
    for (const relics of [[], ['the-wastebasket']] as RelicId[][]) {
      const state = magnetic(lay(run(...relics), { 9: 'red', 17: 'blue' }), 9);
      const slid = moveStone(state, 9, 10);
      expect(pullTargets(slid.state)).toEqual([17]);
      const discarded = discardStone(slid.state, 0);
      expect(discarded.ok).toBe(true);
      expect(discarded.discard?.cost).toBe(relics.length ? 0 : 1);
      expect(discarded.state.memory.magnet ?? null).toBeNull();
      expect(pullTargets(discarded.state)).toEqual([]);
      expect(pullStone(discarded.state, 17).ok).toBe(false);
    }
  });

  it('The Self-Cutting Burin\'s offer ends with a discard, and the relic is not spent', () => {
    let state = grantEngraving(lay(run('the-self-cutting-burin'), { 0: 'red', 1: 'red' }, ['red']), 0, 'gilded');
    state = placeStone(state, 0, 2).state;
    expect(state.memory.burin).toMatchObject({ millId: 0, from: [0], to: [1, 2] });
    const discarded = discardStone(state, 0).state;
    expect(discarded.memory.burin ?? null).toBeNull();
    expect(engraveCopy(discarded, 0, 1).ok).toBe(false);
    expect(relicReady(discarded, 'the-self-cutting-burin')).toBe(true);
  });

  it('The Great Work\'s offer ends with a discard', () => {
    let state = lay(run('the-great-transmutation'), { 0: 'red', 1: 'red', 3: 'blue', 4: 'red', 9: 'green' }, ['red']);
    state = placeStone(state, 0, 2).state;
    expect(state.memory.transmute).toHaveLength(1);
    const discarded = discardStone(state, 0).state;
    expect(discarded.memory.transmute ?? []).toEqual([]);
    expect(transmuteStone(discarded, 0, 3).ok).toBe(false);
  });

  it('The Unfinished Work waits for the very next action: a discard lets its chance pass', () => {
    for (const relics of [['the-unfinished-work'], ['the-unfinished-work', 'the-wastebasket']] as RelicId[][]) {
      let state = lay(run(...relics), { 0: 'red', 1: 'red', 2: 'red', 4: 'blue', 5: 'blue' }, ['blue', 'green']);
      state = moveStone(state, 2, 3).state; // breaks [0,1,2], scores nothing
      expect(state.memory.unfinished).toEqual([0]);
      state = discardStone(state, 1).state;
      expect(state.memory.unfinished).toEqual([]);
      const before = state.actions;
      const result = placeStone(state, state.hand.findIndex((s) => s.color === 'blue'), 6);
      expect(result.score?.mills.map((m) => m.millId)).toEqual([2]);
      expect(result.extraActions ?? []).not.toContainEqual({ relic: 'the-unfinished-work', count: 2 });
      expect(result.state.actions).toBe(before - 1);
    }
  });
});

describe('a step that is not one of the Measure\'s actions is not its last', () => {
  it('The Ninth Bell does not ring for The Sacrificial Altar at one action left, and waits for the last action', () => {
    const state = { ...lay(run('the-ninth-bell', 'the-sacrificial-altar'), { 0: 'red', 1: 'red', 2: 'red', 8: 'blue', 9: 'blue' }, ['red', 'blue']), actions: 1 };
    const preview = previewAltar(state, 0, 0);
    const altar = sacrificeStone(state, 0, 0);
    expect(altar.ok).toBe(true);
    expect(altar.score).toEqual(preview);
    expect(bells(altar.score)).toEqual([]);
    expect(altar.state.memory.bell ?? false).toBe(false);
    expect(altar.state.actions).toBe(1);
    const last = placeStone(altar.state, altar.state.hand.findIndex((s) => s.color === 'blue'), 10);
    expect(last.score?.mills.map((m) => m.millId)).toEqual([4]);
    expect(bells(last.score)).toHaveLength(1);
  });

  it('nor for The Smaragdine Tablet', () => {
    const state = { ...lay(run('the-ninth-bell', 'the-inverted-world'), { 0: 'red', 1: 'red', 2: 'red' }), actions: 1 };
    const preview = previewInvert(state).score;
    const turned = invertWorld(state);
    expect(turned.ok).toBe(true);
    expect(turned.score).toEqual(preview);
    expect(turned.score?.mills.length).toBeGreaterThan(0);
    expect(bells(turned.score)).toEqual([]);
    expect(turned.state.memory.bell ?? false).toBe(false);
  });

  it('nor for a Magnetic pull made with one action left', () => {
    // The Magnetic blue slides 1→0 (2 actions → 1); the red on 2, pulled into 1, forms 1·9·17.
    let state = lay(run('the-ninth-bell'), { 1: 'blue', 2: 'red', 9: 'red', 17: 'red', 20: 'green', 21: 'green' }, ['green']);
    state = magnetic({ ...state, actions: 2 }, 1);
    const slid = moveStone(state, 1, 0);
    expect(slid.score?.mills).toHaveLength(0);
    expect(slid.state.actions).toBe(1);
    const preview = previewPull(slid.state, 2);
    const pulled = pullStone(slid.state, 2);
    expect(pulled.ok).toBe(true);
    expect(pulled.score).toEqual(preview);
    expect(pulled.score?.mills.map((m) => m.millId)).toEqual([12]);
    expect(bells(pulled.score)).toEqual([]);
    expect(pulled.state.actions).toBe(1);
    const last = placeStone(pulled.state, 0, 22);
    expect(last.score?.mills.map((m) => m.millId)).toEqual([10]);
    expect(bells(last.score)).toHaveLength(1);
  });

  it('The Midnight Oil does not burn for an event, only for one of the last actions', () => {
    const state = { ...lay(run('night-shift', 'the-sacrificial-altar'), { 0: 'red', 1: 'red', 2: 'red', 8: 'blue', 9: 'blue' }, ['red', 'blue']), actions: 2 };
    const altar = sacrificeStone(state, 0, 0);
    expect(altar.score?.mills).toHaveLength(1);
    expect(oil(altar.score)).toEqual([]);
    expect(oil(previewAltar(state, 0, 0) ?? undefined)).toEqual([]);
    const placed = placeStone(altar.state, altar.state.hand.findIndex((s) => s.color === 'blue'), 10);
    expect(oil(placed.score)).toHaveLength(1);
  });

  it('The Stage Door does not answer a Magnetic pull, and still answers the next slide that forms a mill', () => {
    const state = magnetic(lay(run('backstage'), { 1: 'blue', 2: 'red', 9: 'red', 17: 'red', 12: 'blue', 13: 'blue', 15: 'blue' }), 1);
    const slid = moveStone(state, 1, 0);
    expect(slid.score?.mills).toHaveLength(0);
    const pulled = pullStone(slid.state, 2);
    expect(pulled.score?.mills.map((m) => m.millId)).toEqual([12]);
    expect(pulled.extraActions ?? []).not.toContainEqual({ relic: 'backstage', count: 1 });
    expect(pulled.state.actions).toBe(slid.state.actions);
    expect(pulled.state.memory.backstage ?? false).toBe(false);
    // The blue on 15 slides to 14 and completes 12·13·14: the first move that forms a mill.
    const formed = moveStone(pulled.state, 15, 14);
    expect(formed.score?.mills.map((m) => m.millId)).toEqual([6]);
    expect(formed.extraActions ?? []).toContainEqual({ relic: 'backstage', count: 1 });
    expect(formed.state.actions).toBe(pulled.state.actions);
  });

  it('The Survivor answers only a last action, not an Altar or a pull that reaches the target', () => {
    const altarState = withTarget({ ...lay(run('survivor', 'the-sacrificial-altar'), { 0: 'red', 1: 'red', 2: 'red' }, ['red']), actions: 1 }, 30);
    const altar = sacrificeStone(altarState, 0, 0);
    expect(altar.outcome).toBe('win');
    expect(altar.state.relicGrowth?.survivor).toBeUndefined();

    let pullState = lay(run('survivor'), { 1: 'blue', 2: 'red', 9: 'red', 17: 'red' });
    pullState = withTarget(magnetic({ ...pullState, actions: 2 }, 1), 30);
    const slid = moveStone(pullState, 1, 0);
    expect(slid.state.actions).toBe(1);
    const pulled = pullStone(slid.state, 2);
    expect(pulled.outcome).toBe('win');
    expect(pulled.state.relicGrowth?.survivor).toBeUndefined();
  });
});
