import { describe, expect, it } from 'vitest';
import { boardOf, completeMillIds } from '../src/game/board';
import { allStones, answerProposition, buyService, chooseLiving, createRun, leaveShop, placeStone, restartRound, setTarget } from '../src/game/game';
import { chimeraNature } from '../src/game/intrinsic';
import type { GameState, RelicId, SealKind, Stone } from '../src/game/types';
import { denTray } from '../src/relictray';
import { bagMarkup, type Model } from '../src/view';
import { asOrdinary, stone } from './helpers';

/** A plain Attempt on the classic board: no keepsake, no Omens, ordinary stones, a target out of reach. */
function run(...relics: RelicId[]): GameState {
  return bare(createRun(101, { keepsakes: false, challenges: false }), ...relics);
}

function bare(game: GameState, ...relics: RelicId[]): GameState {
  const state = asOrdinary(game);
  return { ...state, instrumentId: null as unknown as GameState['instrumentId'], relics, relicsAcquired: relics, auspices: [], target: 99999, targetExact: '99999', actions: 20 };
}

/** Lay stones on the board by point, and color the hand in order. */
function lay(state: GameState, board: Record<number, Stone>, hand: Partial<Stone>[] = []): GameState {
  const next = { ...state, board: state.board.slice(), hand: state.hand.slice() };
  for (const [pos, entry] of Object.entries(board)) next.board[Number(pos)] = entry;
  hand.forEach((patch, index) => { next.hand[index] = { ...next.hand[index], ...patch }; });
  return { ...next, completedMills: completeMillIds(next.board, next.engravings, boardOf(next.boardId)) };
}

/** The Measure kept with The Living Board and two mills standing: blue 5·6·7, the stronger, and red 1·2·3. */
function twoMills(seed?: number): GameState {
  const blue = (id: string) => stone({ id, color: 'blue', baseValue: 100 });
  const clear = run('the-living-board');
  const drawn = seed ? bare(createRun(seed, { keepsakes: false }), 'the-living-board') : clear;
  const opening = { ...drawn, challenge: { ...drawn.challenge, measure: clear.challenge.measure } };
  let state = lay(opening, { 0: stone({ id: 'b0' }), 1: stone({ id: 'b1' }), 4: blue('b4'), 5: blue('b5') }, [{ color: 'red' }, { color: 'blue', baseValue: 100 }]);
  const blueId = state.hand[1].id;
  state = placeStone(state, 0, 2).state;
  state = placeStone(setTarget(state, 200), state.hand.findIndex((entry) => entry.id === blueId), 6).state;
  expect(state.phase).toBe('shop');
  expect(state.living?.options.map((option) => option.millId)).toEqual([2, 0]);
  return { ...state, money: 50 };
}

/** The Measure kept with The Living Board and one mill standing on 1·2·3, its first stone the one given. */
function oneMill(first: Stone, ...relics: RelicId[]): GameState {
  const state = lay(run('the-living-board', ...relics), { 0: first, 1: stone({ id: 'b1' }) }, [{ color: 'red' }]);
  const kept = placeStone(setTarget(state, 10), 0, 2).state;
  expect(kept.phase).toBe('shop');
  return { ...kept, money: 50 };
}

function cull(state: GameState, id: string): GameState {
  const offer = state.shop!.services.findIndex((entry) => entry.id === 'cull');
  expect(offer).toBeGreaterThanOrEqual(0);
  const result = buyService(state, offer, id, null);
  expect(result.ok).toBe(true);
  expect(allStones(result.state).some((entry) => entry.id === id)).toBe(false);
  return result.state;
}

const offered = (state: GameState) => denTray(state, null)?.living ?? [];

describe('K209: a culled stone takes its Living Board mill with it', () => {
  it('drops the chosen mill and keeps the other, which then opens the next Measure', () => {
    const state = cull(twoMills(), 'b4');
    expect(state.living?.options.map((option) => option.millId)).toEqual([0]);
    expect(state.living?.chosen).toBe(0);
    expect(offered(state)).toEqual([
      { label: 'The red mill I·II·III', arg: '0', on: true },
      { label: 'None', arg: 'none', on: false },
    ]);
    const next = leaveShop(state);
    expect([0, 1, 2].map((pos) => next.board[pos]?.color)).toEqual(['red', 'red', 'red']);
    expect([4, 5, 6].map((pos) => next.board[pos])).toEqual([null, null, null]);
  });

  it('follows a choice that stands, and keeps None', () => {
    const red = cull(chooseLiving(twoMills(), 1), 'b4');
    expect(red.living?.options.map((option) => option.millId)).toEqual([0]);
    expect(red.living?.chosen).toBe(0);
    const blue = cull(twoMills(), 'b0');
    expect(blue.living?.options.map((option) => option.millId)).toEqual([2]);
    expect(blue.living?.chosen).toBe(0);
    const none = cull(chooseLiving(twoMills(), null), 'b4');
    expect(none.living?.chosen).toBeNull();
    expect(leaveShop(none).board.every((entry) => entry == null)).toBe(true);
  });

  it('offers nothing once its only mill is broken', () => {
    const state = cull(oneMill(stone({ id: 'b0' })), 'b1');
    expect(state.living).toMatchObject({ options: [], chosen: null });
    expect(offered(state)).toEqual([]);
    const next = leaveShop(state);
    expect(next.board.every((entry) => entry == null)).toBe(true);
    expect(allStones(next).some((entry) => entry.id === 'b0')).toBe(true);
  });

  it('leaves the plan alone when the culled stone is in no mill kept', () => {
    const state = twoMills();
    const loose = state.bag.find((entry) => !state.living?.options.some((option) => option.stoneIds.includes(entry.id)))!;
    expect(cull(state, loose.id).living).toBe(state.living);
  });
});

describe('a stone sold through The Highest Bid takes its Living Board mill with it', () => {
  const sold = (state: GameState) => answerProposition({ ...state, degree: 1, proposition: { kind: 'collector' } }, true);

  it('drops the chosen mill and opens the next Measure with the other', () => {
    const before = twoMills();
    const state = sold(before);
    expect(allStones(state)).toHaveLength(allStones(before).length - 1);
    expect(offered(state)).toEqual([
      { label: 'The red mill I·II·III', arg: '0', on: true },
      { label: 'None', arg: 'none', on: false },
    ]);
    expect(leaveShop(state).board.slice(0, 7).map((entry) => entry?.color)).toEqual(['red', 'red', 'red', undefined, undefined, undefined, undefined]);
  });

  it('keeps None, and offers nothing once its only mill is broken', () => {
    expect(sold(chooseLiving(twoMills(), null)).living?.chosen).toBeNull();
    expect(offered(sold(oneMill(stone({ id: 'b0', baseValue: 100 }))))).toEqual([]);
  });
});

describe('The Living Board reads the Measure ahead', () => {
  const ahead = (state: GameState, closed: number[]): GameState => ({
    ...state, challenge: { ...state.challenge, upcoming: { ...state.challenge.upcoming!, undercroft: closed } },
  });

  it('says which mill cannot stand, and changes no choice already made', () => {
    const state = ahead(twoMills(), [4]);
    expect(offered(state)).toEqual([
      { label: 'The blue mill V·VI·VII · Cannot stand next Measure', arg: '0', on: true },
      { label: 'The red mill I·II·III', arg: '1', on: false },
      { label: 'None', arg: 'none', on: false },
    ]);
    expect(offered(ahead(state, []))[0].label).toBe('The blue mill V·VI·VII');
  });

  describe('and the Seals on it that will start open', () => {
    const seal = (state: GameState, kind: SealKind): GameState => ({
      ...state, challenge: { ...state.challenge, upcoming: { ...state.challenge.upcoming!, seals: [{ pos: 5, kind, open: false }] } },
    });
    const refused = (state: GameState) => offered(state)[0].label.endsWith('Cannot stand next Measure');
    const standing = (state: GameState) => leaveShop(state).board.flatMap((entry, pos) => (entry ? [pos] : []));

    it('a Resonant Seal after A Quiet Evening', () => {
      const shop: GameState = { ...seal(twoMills(), 'resonant'), proposition: { kind: 'quiet' } };
      const declined = answerProposition(shop, false);
      expect(refused(declined)).toBe(true);
      expect(standing(declined)).toEqual([]);
      const quiet = answerProposition(shop, true);
      expect(refused(quiet)).toBe(false);
      expect(standing(quiet)).toEqual([4, 5, 6]);
      const open = leaveShop(quiet);
      expect(open.challenge.measure!.seals).toEqual([{ pos: 5, kind: 'resonant', open: true }]);
      expect(open.completedMills).toEqual([2]);
      expect(restartRound(open).board).toEqual(open.board);
    });

    it('a Sacrificial Seal once the last stone that could open it is culled', () => {
      const kept = seal(twoMills(), 'sacrificial');
      const shop = { ...kept, bag: [...kept.bag, stone({ id: 'u', type: 'unstable' })] };
      expect(refused(shop)).toBe(true);
      expect(standing(shop)).toEqual([]);
      const without = cull(shop, 'u');
      expect(refused(without)).toBe(false);
      expect(standing(without)).toEqual([4, 5, 6]);
      // A Chimera cannot open the Seal in the Workshop, so it stays open when the Chimera becomes an Ember.
      const id = Array.from({ length: 99 }, (_, i) => `c${i}`).find((name) => chimeraNature(without.seed, name, 2) === 'ember')!;
      const beast = { ...without, bag: [...without.bag, stone({ id, intrinsic: 'chimera' })] };
      expect(refused(beast)).toBe(false);
      expect(standing(beast)).toEqual([4, 5, 6]);
    });
  });

  it('chooses the strongest mill that may stand as the Workshop opens', () => {
    let passed = 0;
    for (let seed = 1; seed <= 60; seed++) {
      const state = twoMills(seed);
      const keys = offered(state).slice(0, 2);
      const stands = keys.map(({ label }) => !label.endsWith('Cannot stand next Measure'));
      expect(keys.findIndex(({ on }) => on)).toBe(Math.max(0, stands.indexOf(true)));
      if (!stands[0] && stands[1]) passed++;
      expect(leaveShop(state).board.some(Boolean)).toBe(stands.includes(true));
    }
    expect(passed).toBeGreaterThan(0);
  });
});

describe('K210: a Living Board mill is named by the color it stood in', () => {
  it('reads red for a red mill whose first stone is prismatic', () => {
    const state = oneMill(stone({ id: 'b0', color: 'prismatic' }));
    expect(state.living?.options[0]).toMatchObject({ millId: 0, color: 'red' });
    expect(offered(state)[0].label).toBe('The red mill I·II·III');
  });

  it('names a Trinity mill for Trinity, not for its first stone', () => {
    const state = lay(run('the-living-board', 'trinity'), { 0: stone({ id: 'b0', color: 'red' }), 1: stone({ id: 'b1', color: 'blue' }) }, [{ color: 'green' }]);
    const kept = placeStone(setTarget(state, 10), 0, 2).state;
    expect(kept.phase).toBe('shop');
    expect(offered(kept)[0].label).toBe('The Trinity mill I·II·III');
  });
});

describe('K212: the opened bag does not call absorbed stones burnt out', () => {
  it('puts the stones an Eclipse took in under a heading that fits them', () => {
    const base = lay(run(), { 1: stone({ id: 'p1', baseValue: 20 }), 2: stone({ id: 'p2', baseValue: 20 }) });
    const hand = base.hand.slice();
    hand[0] = { ...hand[0], id: 'ecl', color: 'red', intrinsic: 'eclipse', baseValue: 10 };
    const result = placeStone({ ...base, hand }, 0, 0);
    expect(result.score?.absorbed?.slice().sort()).toEqual(['p1', 'p2']);
    const game = result.state;
    expect(game.ashes.map((entry) => entry.id).sort()).toEqual(['p1', 'p2']);
    const model = {
      phase: game.phase, stones: allStones(game), bag: game.bag, hand: game.hand, board: game.board,
      discard: game.discard, ashes: game.ashes, discards: [], relicMarks: {},
    } as unknown as Model;
    const sheet = bagMarkup(model);
    expect(sheet).not.toContain('Burnt out');
    expect(sheet).toContain('Out of play <b>2</b>');
  });
});
