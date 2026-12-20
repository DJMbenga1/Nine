import { describe, expect, it } from 'vitest';
import { boardOf, completeMillIds } from '../src/game/board';
import { ENGRAVING_DEFS, RELIC_DEFS } from '../src/game/defs';
import {
  allStones, buyService, buyStock, createRun, editMeasure, keyTargets, leaveShop, placeStone, previewPlace, restockShop, setTarget,
} from '../src/game/game';
import type { GameState, RelicId, Stone } from '../src/game/types';
import { asOrdinary, stone } from './helpers';

/**
 * Rules the audit found working as designed, but written so that a player could read them otherwise.
 * Each text now says what the rule does, and each test holds the rule and its text together.
 */

/** A plain Attempt on the classic board: no keepsake, no Omens, ordinary stones, a target out of reach. */
function run(...relics: RelicId[]): GameState {
  const state = asOrdinary(createRun(101, { keepsakes: false, challenges: false }));
  // No device, so each figure is the relic's own.
  return { ...state, instrumentId: null as unknown as GameState['instrumentId'], relics, relicsAcquired: relics, auspices: [], target: 99999, targetExact: '99999', actions: 20 };
}

/** Lay these stones on the board by point, and turn the first stone in hand red. */
function lay(state: GameState, board: Record<number, Stone>, first: Partial<Stone> = {}): GameState {
  const next = { ...state, board: state.board.slice(), hand: state.hand.slice() };
  for (const [pos, entry] of Object.entries(board)) next.board[Number(pos)] = entry;
  next.hand[0] = { ...next.hand[0], color: 'red', ...first };
  return { ...next, completedMills: completeMillIds(next.board, next.engravings, boardOf(next.boardId)) };
}

describe('The Returned Tithe and The Piece of Eight count purchases, never a restock', () => {
  const visit = (...relics: RelicId[]) => {
    const state = setTarget(run(...relics), 0);
    expect(state.phase).toBe('shop');
    return state;
  };

  it('says so, as The Miser does', () => {
    expect(RELIC_DEFS['tax-rebate'].effect).toContain('first time it scores');
    expect(RELIC_DEFS['the-dividend'].effect).toContain('restocking do not count');
    expect(RELIC_DEFS.miser.effect).toContain('Restocking does not count as buying.');
  });

  it('records only the price of the bought stone, excluding restocks and culls', () => {
    const opened = visit('tax-rebate');
    // Free, then $2 and $4. No purchases.
    const restocked = restockShop(restockShop(restockShop(opened).state).state).state;
    expect(restocked.money).toBe(opened.money - 6);
    expect(restocked.memory.spent).toBe(0);
    expect(leaveShop(restocked).money).toBe(leaveShop({ ...restocked, relics: [] }).money);
    // A ware and a cull are purchases.
    const stock = buyStock(opened, 0);
    expect(stock.ok).toBe(true);
    const cull = stock.state.shop!.services.findIndex((offer) => offer.id === 'cull');
    const bought = buyService(stock.state, cull, stock.state.bag[0].id, null);
    expect(bought.ok).toBe(true);
    expect(bought.state.memory.spent).toBeGreaterThanOrEqual(6);
    expect(leaveShop(bought.state).money).toBe(bought.state.money);
    expect(bought.state.tithes).toEqual({ [stock.state.reserved![0]]: opened.shop!.stock[0].price });
  });
});

describe('The Rekindling: a rekindled Ember has not burned out', () => {
  const embers = (...relics: RelicId[]) => lay(run(...relics), {
    0: stone({ id: 'r0' }),
    1: stone({ id: 'emb', intrinsic: 'ember' }),
  });

  it('says the return takes the place of burning out', () => {
    expect(RELIC_DEFS['second-life'].effect).toContain('an Ember would burn out, it does not');
  });

  it('so Bellows grows only for an Ember that does burn out', () => {
    const burnt = placeStone(embers('bellows'), 0, 2);
    expect(burnt.score?.burnt).toEqual(['emb']);
    expect(burnt.state.relicGrowth?.bellows).toBe(12);
    const rekindled = placeStone(embers('bellows', 'second-life'), 0, 2);
    expect(rekindled.score?.returned).toEqual(['emb']);
    expect(rekindled.score?.removed).toEqual([]);
    expect(rekindled.state.relicGrowth?.bellows ?? 0).toBe(0);
  });
});

describe('Echo scores a stone twice more once each action', () => {
  it('says so, as scoring does (tests/synergy.test.ts holds the rule)', () => {
    expect(ENGRAVING_DEFS.echo.effect).toContain('twice more on its first direct mill each action');
  });
});

describe('The Ashen Coin reads an Omen\'s cut groove as afflicted', () => {
  // The Snapped Threads cuts grooves as Severance; the board draws and names them so.
  const threads = (...relics: RelicId[]) => editMeasure(
    lay(run(...relics), { 0: stone({ id: 'r0' }), 1: stone({ id: 'r1' }) }),
    (m) => ({ ...m, kind: 'omen', omens: ['severance'], afflictions: ['severance'], severed: [[0, 1]] }),
  );

  it('doubles the first mill along it, though The Black Key cannot lift it', () => {
    expect(previewPlace(threads(), 0, 2)?.points).toBe(30);
    const state = threads('the-ashen-coin');
    const result = placeStone(state, 0, 2);
    expect(result.score?.points).toBe(60);
    expect(result.score).toEqual(previewPlace(state, 0, 2));
    expect(result.state.memory.used).toContain('the-ashen-coin');
    expect(keyTargets(threads('the-black-key'))).toEqual([]);
  });
});

describe('Last Rites begins the Measure again, and what the failed try brought stays', () => {
  const failing = (...relics: RelicId[]) => ({
    ...lay(run(...relics), { 0: stone({ id: 'r0' }), 1: stone({ id: 'r1' }) }, { type: 'golden' }),
    actions: 1,
  });

  it('says what is taken back and what is not', () => {
    expect(RELIC_DEFS['last-rites'].effect).toContain('Its score and the practice and mastery levels it brought are taken back. The money and base value it brought are not, nor is what relics added to every later direct mill.');
  });

  it('takes back the score but not the purse or a relic\'s growth', () => {
    const lost = placeStone(failing('historian'), 0, 2);
    expect(lost.state.phase).toBe('defeat');
    const state = failing('historian', 'last-rites');
    const replayed = placeStone(state, 0, 2);
    expect(replayed.replayed).toBe(true);
    expect(replayed.state.score).toBe(0);
    expect(replayed.state.actions).toBe(state.openingActions + 5);
    // The Gilded stone's pay and The Historian's +8 for a first Simple Mill are not lost.
    expect(replayed.state.money).toBeGreaterThan(state.money);
    expect(replayed.state.money).toBe(lost.state.money);
    expect(replayed.state.relicGrowth?.historian).toBe(8);
    expect(lost.state.relicGrowth?.historian).toBe(8);
    // And the replay is a fresh Measure: its once-a-Measure memory starts again.
    expect(replayed.state.memory.seen).toEqual([]);
    expect(allStones(replayed.state).length).toBe(allStones(state).length);
  });

  it('takes back a mastery level a relic gave in the failed try, as it takes back practice', () => {
    // The Keystone raises Bridge mastery after the Bridge scores: a relic's level, not a relic's growth.
    const bridge = (...relics: RelicId[]) => ({
      ...lay(run(...relics), Object.fromEntries([0, 1, 2, 4, 5, 6].map((pos) => [pos, stone({ id: `b${pos}` })]))),
      actions: 1,
    });
    const lost = placeStone(bridge('the-keystone'), 0, 3);
    expect(lost.score?.mills[0].formation).toBe('bridge');
    expect(lost.granted).toEqual([{ id: 'bridge', from: 1, to: 2, relic: 'the-keystone' }]);
    expect(lost.state.phase).toBe('defeat');
    expect(lost.state.mastery.bridge).toBe(2);
    const replayed = placeStone(bridge('the-keystone', 'last-rites'), 0, 3);
    expect(replayed.replayed).toBe(true);
    expect(replayed.state.mastery.bridge).toBe(1);
    expect(replayed.state.progress?.granted.bridge ?? 0).toBe(0);
  });
});
