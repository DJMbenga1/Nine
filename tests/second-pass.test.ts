import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AttemptSlot, loadAttempt, saveAttempt, writePoints, type Attempt } from '../src/attempt';
import { bestActions, noteAction, resetBest } from '../src/bestActions';
import {
  chooseNature, createRun, debugLayout, holdLamp, lamplit, leaveShop, pendingNature, placeStone,
  reserveWare, restockShop, setTarget,
} from '../src/game/game';
import { HIS_RELICS } from '../src/game/relics';
import { STARTING_POOL } from '../src/game/unlocks';
import { visitOf } from '../src/game/workshop';
import { emptyBook, readBook, saveBook } from '../src/keeperBook';
import { createPlaylog, observe, wareLabel } from '../src/playlog';
import { reckon } from '../src/reckoning';
import { loadSettings, saveSettings } from '../src/settings';

function workshop() {
  const pool = { ...STARTING_POOL, relics: [...STARTING_POOL.relics, ...HIS_RELICS] };
  const game = setTarget(createRun(80, { pool, reservation: true, lamplight: true, keepsakes: false }), 0);
  game.shop!.relics = [];
  game.shop!.bonus = [];
  game.money = 50;
  return game;
}

it('keeps a relic set apart for the next Workshop out of Lamplight after restocking', () => {
  const game = workshop();
  expect(lamplit(game)).toContain('the-running-mill');
  game.shop!.relics.push({ id: 'the-running-mill', sold: false });
  expect(reserveWare(game, 'relic', '0' as never).ok).toBe(false);
  const held = reserveWare(game, 'relic', 0);
  expect(held.ok).toBe(true);
  const stocked = restockShop(held.state);
  expect(stocked.ok).toBe(true);
  expect(stocked.state.shop!.relics.map(item => item.id)).not.toContain('the-running-mill');
  expect(lamplit(stocked.state)).not.toContain('the-running-mill');
  expect(holdLamp(stocked.state, 'the-running-mill').ok).toBe(false);
});

it('records which relic the lamp found and keeps spending finite for older notes', () => {
  const game = workshop();
  const lit = holdLamp(game, 'the-ninth-lamp');
  expect(wareLabel(lit.state, 'bonus', 0)).toContain('Lamplight');
  const log = createPlaylog();
  observe(log, createRun(80));
  observe(log, game);
  for (const field of ['paid', 'money']) Reflect.deleteProperty(log, field);
  Reflect.deleteProperty(log.measures[0], 'spent');
  game.memory.spent = 5;
  observe(log, game);
  expect(log.measures[0].spent).toBe(5);
});

it('preserves old visit limits across a restock and ignores reserved cards', () => {
  const game = workshop();
  const shop = game.shop!;
  delete shop.visit;
  shop.mastery = [{ id: 'simple', sold: true }];
  shop.services = [{ id: 'cull', sold: false }, { id: 'dye', sold: true }, { id: 'polish', sold: true, reserved: true }];
  const next = restockShop(game).state;
  expect(next.shop!.visit).toMatchObject({ studied: true, served: ['dye'] });
  expect(next.shop!.mastery).toEqual([]);
  shop.mastery[0].reserved = true;
  expect(visitOf(shop).studied).toBe(false);
});

it('grants The Offering after a cull in a Workshop from before visits were saved', () => {
  const game = workshop();
  game.relics.push('offering');
  delete game.shop!.visit;
  game.shop!.services = [{ id: 'cull', sold: false }];
  const ordinary = leaveShop(game);
  game.shop!.services[0].sold = true;
  expect(leaveShop(game).actions).toBe(ordinary.actions + 3);
});

it('skips a spent nature choice without losing or repeating the next gift', () => {
  const game = workshop();
  game.bag = game.bag.map(stone => ({ ...stone, intrinsic: 'stone', color: 'prismatic' }));
  game.pendingNatures = [
    { relic: 'royal-blood', nature: 'ruby', count: 2 },
    { relic: 'undertome', nature: 'gold', count: 1 },
  ];
  expect(pendingNature(game)?.relic).toBe('undertome');
  const after = chooseNature(game, [game.bag[0].id]);
  expect(after.bag[0].intrinsic).toBe('gold');
  expect(pendingNature(after)).toBeUndefined();
});

function scoringAttempt() {
  const result = placeStone(debugLayout(createRun(42, { challenges: false }), 'simple'), 0, 2);
  const record = {
    beats: reckon(result), board: result.snapshot!.board, before: '0', after: result.state.scoreExact,
    total: result.score!.exact, round: 1, action: 1, motion: result.motion!, mastery: result.state.mastery,
  };
  const attempt: Attempt = {
    game: result.state, playlog: createPlaylog(), chain: 1, chainHeld: true, bestChain: 2,
    actionCount: 1, purchases: 0, bestActions: [record], lastAction: record,
  };
  return { attempt, record };
}

describe('recovery after interrupted writes and damaged checkpoints', () => {
  const data = new Map<string, string>();
  beforeEach(() => {
    data.clear();
    resetBest();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => data.get(key) ?? null,
      setItem: (key: string, value: string) => data.set(key, value),
      removeItem: (key: string) => data.delete(key),
    });
  });
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    resetBest();
  });

  it('discards a replay with missing drawing details while keeping its Attempt', () => {
    const { attempt, record } = scoringAttempt();
    expect(saveAttempt(attempt)).toBe(true);
    expect(loadAttempt()?.lastAction).toBeDefined();
    const mill = record.beats.find(beat => beat.kind === 'mill')!;
    Reflect.deleteProperty(mill, 'multipliers');
    expect(saveAttempt(attempt)).toBe(true);
    const recovered = loadAttempt()!;
    expect(recovered.game.scoreExact).toBe(record.after);
    expect(recovered.lastAction).toBeUndefined();
    expect(recovered.bestActions).toEqual([]);
  });

  it('recognizes an unreadable checkpoint as occupied even without Continue', () => {
    const { attempt } = scoringAttempt();
    attempt.game.challenge.measure.locked.push({ pos: attempt.game.board.length, color: 'red' });
    expect(saveAttempt(attempt)).toBe(true);
    const slot = new AttemptSlot();
    expect(slot.open()).toBeNull();
    expect(slot.hasCheckpoint()).toBe(true);
    expect(slot.abandon()).toBe(true);
    expect(slot.hasCheckpoint()).toBe(false);
  });

  it('keeps a failed best-action write through another tab updating the book', () => {
    const { record } = scoringAttempt();
    vi.spyOn(localStorage, 'setItem').mockImplementationOnce(() => { throw Error('quota'); });
    expect(noteAction(record, 'classic')).toBe(true);
    data.set('ninefold-best-actions-v1', JSON.stringify([{ ...record, boardId: 'classic', action: 2 }], writePoints));
    resetBest();
    expect(noteAction({ ...record, action: 3 }, 'classic')).toBe(true);
    resetBest();
    expect(bestActions().map(entry => entry.action).sort()).toEqual([1, 2, 3]);
  });

  it('keeps the ledger intact after a read failure and merges on the next write', () => {
    expect(saveBook({ ...emptyBook(), wins: 5 })).toBe(true);
    const stale = { ...emptyBook(), ledgerSigned: true };
    vi.spyOn(localStorage, 'getItem').mockImplementationOnce(() => { throw Error('unavailable'); });
    expect(saveBook(stale)).toBe(false);
    expect(readBook().wins).toBe(5);
    expect(saveBook(stale)).toBe(true);
    expect(readBook()).toMatchObject({ wins: 5, ledgerSigned: true });
  });

  it('does not overwrite unrelated preferences if reading settings fails', () => {
    expect(saveSettings({ music: 0.12, still: true })).toBe(true);
    vi.spyOn(localStorage, 'getItem').mockImplementationOnce(() => { throw Error('unavailable'); });
    expect(saveSettings({ tempo: 'measured' })).toBe(false);
    expect(loadSettings()).toMatchObject({ music: 0.12, still: true });
  });
});
