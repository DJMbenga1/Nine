import { beforeEach, describe, expect, it, vi } from 'vitest';
import { loadAttempt, saveAttempt } from '../src/attempt';
import { relicMarks } from '../src/discardview';
import { canOwn } from '../src/game/defs';
import { tallyOf } from '../src/game/feats';
import { allStones, buyRelic, createRun, forceChallenge, leaveShop, placeStone, previewPlace, restartRound, setTarget } from '../src/game/game';
import { STONEWORK_RELICS } from '../src/game/relics';
import { drawOpen } from '../src/game/rng';
import type { GameState, RelicId, Stone } from '../src/game/types';
import { FINDS, findsIn, openedBy, STARTING_POOL } from '../src/game/unlocks';
import { drawRelic } from '../src/game/workshop';
import { createPlaylog } from '../src/playlog';
import { reckon, totalOf } from '../src/reckoning';
import { asOrdinary, stone } from './helpers';

beforeEach(() => {
  const saved = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => saved.get(key) ?? null,
    setItem: (key: string, value: string) => saved.set(key, value),
    removeItem: (key: string) => saved.delete(key),
  });
  return () => { vi.unstubAllGlobals(); };
});

function ready(relics: readonly RelicId[], first: Partial<Stone> = {}, double = false): GameState {
  const run = asOrdinary(createRun(7, { challenges: false, keepsakes: false }));
  const board = run.board.slice();
  for (const pos of double ? [0, 1, 3, 4] : [0, 1]) board[pos] = stone({ id: 'b' + pos, ...(!pos ? first : {}) });
  return {
    ...run, board, hand: [stone({ id: 'closer' }), ...run.hand.slice(1)], relics: [...relics],
    auspices: [], actions: 12, target: 1000000, targetExact: '1000000',
  };
}

function close(g: GameState) {
  const preview = previewPlace(g, 0, 2);
  const result = placeStone(g, 0, 2);
  expect(result.ok).toBe(true);
  expect(result.score).toEqual(preview);
  expect(totalOf(reckon(result))).toBe(BigInt(result.score!.exact));
  return result;
}

function resume(game: GameState) {
  expect(saveAttempt({ game, playlog: createPlaylog(), actionCount: 1, chain: 0, chainHeld: false, bestChain: 0, purchases: 1 })).toBe(true);
  return loadAttempt()?.game;
}

describe('the mason’s tools', () => {
  it('scores three times and pays, polishes, teaches and counts the line once', () => {
    const g = ready(STONEWORK_RELICS);
    const { state, score } = close(g);
    expect(score!.mills).toHaveLength(1);
    expect(score!.firstStone?.map(mill => mill.total)).toEqual([30, 30]);
    expect(score!.points).toBe(90);
    expect(state.money).toBe(g.money + 1);
    expect(state.totalMills).toBe(1);
    expect(state.roundFormationCounts.simple).toBe(1);
    expect(state.plainWork).toEqual({ mills: 1, bareSimple: 1, journey: 1 });
    expect(state.board.slice(0, 3).map(s => s!.baseValue)).toEqual([15, 15, 15]);
    expect(relicMarks(state)['the-journeyman']?.figure).toBe('1/3');
    expect(relicMarks(state)['the-masons-oath']?.figure).toBe('×2');
    expect(relicMarks(state)['honest-work']?.coins).toEqual({ paid: 1, cap: 3 });
    const loaded = resume(state)!;
    expect(loaded.plainWork).toEqual(state.plainWork);
    expect(loaded.memory.riverbed).toEqual(state.memory.riverbed);
    const next = leaveShop(setTarget(loaded, 0));
    expect(next.plainWork).toEqual(state.plainWork);
    expect(next.roundFormationCounts.simple).toBe(0);
    expect(next.memory.riverbed).toBeUndefined();
    expect(allStones(next).find(s => s.id === 'closer')!.baseValue).toBe(15);
    expect(restartRound(state).plainWork).toBeUndefined();
    expect(restartRound(next).plainWork).toEqual(state.plainWork);
  });

  it('caps Honest Work at three payments and The Mason’s Oath at ×5, with no extra steps for replays', () => {
    const g = ready(['honest-work', 'honest-work', 'the-masons-oath', 'the-first-stone'], {});
    for (const [simple, multiplier] of [1, 2, 3, 4, 5, 5, 5].entries()) {
      const { state, score } = close({ ...g, roundFormationCounts: { ...g.roundFormationCounts, simple } });
      expect(score!.points).toBe(90 * multiplier);
      expect(state.money - g.money).toBe(simple < 3 ? 2 : 0);
      expect(state.roundFormationCounts.simple).toBe(simple + 1);
    }
  });

  it('counts both arms of an inscribed Double for the Journeyman and polishes the shared Stone once', () => {
    const g = ready([...STONEWORK_RELICS, 'the-journeyman', 'the-riverbed'], { type: 'jasper' }, true);
    const { state, score, extraActions } = close({ ...g, plainWork: { mills: 2, journey: 2, bareSimple: 0 } });
    expect(score!.double).toBe(true);
    expect(score!.firstStone).toBeUndefined();
    expect(score!.money.some(m => m.relic === 'honest-work')).toBe(false);
    expect(state.board[2]!.baseValue).toBe(20);
    expect(state.memory.riverbed).toHaveLength(5);
    expect(state.plainWork).toEqual({ mills: 4, journey: 1, bareSimple: 0 });
    expect(extraActions).toContainEqual({ relic: 'the-journeyman', count: 2 });
    expect(state.actions).toBe(g.actions + 1);
  });

  it('admits inscriptions for the two uncommons, while the legendary requires bare Stones', () => {
    const g = ready(STONEWORK_RELICS, { type: 'jasper' });
    const { state, score } = close({ ...g, memory: { ...g.memory, riverbed: ['b1'] } });
    expect(score!.firstStone).toBeUndefined();
    expect(tallyOf(state)).toMatchObject({ simple: 1, bareSimple: 0, plainMills: 1 });
    expect(state.plainWork!.journey).toBe(1);
    expect(state.board[0]!.baseValue).toBe(15);
    expect(state.board[1]!.baseValue).toBe(10);
  });

  it('polishes individual plain Stones in mixed lines and excludes ghosts and other natures from trios', () => {
    for (const first of [{ intrinsic: 'gold' }, { spectral: true }] as const) {
      const { state, score } = close(ready(STONEWORK_RELICS, first));
      expect(score!.firstStone).toBeUndefined();
      expect(tallyOf(state)).toMatchObject({ simple: 1, plainMills: 0, bareSimple: 0 });
      expect(state.memory.riverbed?.sort()).toEqual(['b1', 'closer']);
    }
  });

  it('honors both Omen replay bans without losing the unlock counts', () => {
    for (const omen of ['broken-serpent', 'extinguished'] as const) {
      const g = ready(['the-first-stone']);
      const { state, score } = close({ ...g, challenge: forceChallenge(g, { omens: [omen] }).challenge });
      expect(score!.firstStone).toBeUndefined();
      expect(state.plainWork).toEqual({ mills: 1, bareSimple: 1, journey: 0 });
    }
  });
});

describe('finding the five', () => {
  it.each([
    ['honest-work', 'simple', 6, true], ['the-riverbed', 'plainMills', 4, true],
    ['the-journeyman', 'plainMills', 9, true], ['the-masons-oath', 'simple', 16, false],
    ['the-first-stone', 'bareSimple', 8, false],
  ] as const)('unlocks %s in one Attempt, then offers, sells and saves it', (id, feat, n, stackable) => {
    expect(STARTING_POOL.relics).not.toContain(id);
    expect(canOwn([id], id)).toBe(stackable);
    expect(FINDS.filter(f => f.id === id)).toMatchObject([{ feat, n }]);
    const g = ready([]);
    const earns = (count: number) => findsIn({
      ...g, formationCounts: { ...g.formationCounts, simple: count },
      plainWork: { mills: count, bareSimple: count, journey: 0 },
    }, new Set(), Infinity);
    const key = 'relics:' + id;
    expect(earns(n - 1)).not.toContain(key);
    expect(earns(n)).toContain(key);
    expect(openedBy(new Set(), new Set(earns(n))).pool.relics).toContain(id);
    const pool = { relics: [id], inscriptions: [], engravings: [] };
    const shop = setTarget(createRun(1, { keepsakes: false, pool }), 0);
    expect(shop.shop?.relics[0]?.id).toBe(id);
    const purchase = buyRelic({ ...shop, money: 100 }, 0);
    expect(purchase.ok).toBe(true);
    expect(resume(leaveShop(purchase.state))?.relics).toContain(id);
  });

  it('loads older saves and rejects a corrupt action counter or polish list', () => {
    const g = ready([]);
    expect(resume(g)?.plainWork).toBeUndefined();
    expect(resume({ ...g, plainWork: { mills: 4, bareSimple: 0, journey: 3 } })).toBeUndefined();
    expect(resume({ ...g, memory: { ...g.memory, riverbed: [42 as unknown as string] } })).toBeUndefined();
  });

  it('preserves prior draws whenever an added relic does not take the slot', () => {
    const old = STARTING_POOL.relics.slice(0, 3).map(id => ({ id, weight: 3, open: 2 }));
    const fresh = { id: 'honest-work' as const, weight: 3, open: 2 };
    let offered = 0;
    for (let state = 0; state < 1000; state++) {
      const rng = { state };
      const original = drawOpen(rng, old).item.id;
      expect(drawRelic(rng, [...old, { ...fresh, open: 0 }])).toBe(original);
      const result = drawRelic(rng, [...old, fresh]);
      if (result === fresh.id) offered++;
      else expect(result).toBe(original);
    }
    expect(offered).toBeGreaterThan(200);
    expect(offered).toBeLessThan(300);
  });
});
