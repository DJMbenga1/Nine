import { describe, expect, it } from 'vitest';
import { completeMillIds, emptyBoard } from '../src/game/board';
import { HOURGLASS_ACTIONS, actionsForRound } from '../src/game/defs';
import {
  createRun,
  discardStone,
  grantRelic,
  leaveShop,
  moveStone,
  placeStone,
  previewPlace,
  restartRound,
  setTarget,
} from '../src/game/game';
import { evaluateTransition } from '../src/game/scoring';
import type { GameState, InstrumentId, Stone } from '../src/game/types';
import { arrange, asOrdinary, colorsBySize, stone } from './helpers';

const red = (id: string, type: Stone['type'] = 'ordinary', baseValue = 10): Stone =>
  stone({ id, color: 'red', type, baseValue });

function line(entries: [number, Stone][], patch: Partial<Parameters<typeof evaluateTransition>[0]> = {}) {
  const board = emptyBoard();
  for (const [pos, entry] of entries) board[pos] = entry;
  return evaluateTransition({
    board,
    previousCompleted: [],
    scoredLines: [],
    relics: [],
    millUpgrade: 0,
    firstMillScored: true,
    action: 'place',
    movedStoneId: null,
    ...patch,
  });
}

function primary(state: GameState): string[] {
  return colorsBySize(state)[0].ids;
}

describe('instruments', () => {
  it('lets the Astrolabe grow on new lines and lose one step on a repeated one', () => {
    const instrument = { id: 'astrolabe' as const, discovery: 0, chimes: 0, knowledge: 0, wildIds: [] as string[] };
    const first = line([[0, red('a')], [1, red('b')], [2, red('c')]], { instrument });
    expect(first.mills[0]?.total).toBe(30);
    expect(first.instrument.discovery).toBe(20);

    const second = line([[8, red('d')], [9, red('e')], [10, red('f')]], {
      previousCompleted: [0],
      scoredLines: [0],
      instrument: { ...instrument, discovery: 20 },
    });
    expect(second.mills[0]?.flats).toContainEqual({ label: 'Astrolabe', amount: 20 });
    expect(second.mills[0]?.total).toBe(50);
    expect(second.instrument.discovery).toBe(40);

    const repeated = line([[0, red('a')], [1, red('b')], [2, red('c')]], {
      scoredLines: [0, 4],
      instrument: { ...instrument, discovery: 40 },
    });
    // A Restoration: 30 + 15, and no Astrolabe bonus for a repeated line.
    expect(repeated.mills[0]?.total).toBe(45);
    expect(repeated.instrument.discovery).toBe(20);
    const depleted = line([[0, red('a')], [1, red('b')], [2, red('c')]], {
      scoredLines: [0], instrument: { ...instrument, discovery: 10 },
    });
    expect(depleted.instrument.discovery).toBe(0);
  });

  it('resolves a simultaneous Astrolabe bonus in mill-id order', () => {
    const scored = line([
      [0, red('a')], [1, red('b')], [2, red('c')], [6, red('d')], [7, red('e')],
    ], {
      instrument: { id: 'astrolabe', discovery: 20, chimes: 0, knowledge: 0, wildIds: [] },
    });
    expect(scored.mills.map((mill) => mill.millId)).toEqual([0, 3]);
    // 30 + Double Mill 55 + Astrolabe 20, then 30 + 55 + 40.
    expect(scored.mills[0]?.total).toBe(105);
    expect(scored.mills[1]?.total).toBe(125);
    expect(scored.instrument.discovery).toBe(60);
  });

  it('does not let resonance move the Astrolabe', () => {
    const opened = createRun(2, { instrument: 'astrolabe' });
    const ids = primary(opened);
    const run = arrange(opened, {
      hand: [ids[4]],
      board: { 0: ids[0], 1: ids[1], 2: ids[2], 6: ids[3] },
      scoredLines: [0],
      actions: 4,
      target: 500,
    });
    run.instrument.discovery = 10;
    const placed = placeStone(run, 0, 7);
    expect(placed.score?.resonance.length).toBeGreaterThan(0);
    expect(placed.state.instrument.discovery).toBe(30);
    expect(placed.state.actions).toBe(run.actions - 1);
  });

  it('rings the Carillon on the third scoring action and not on a miss', () => {
    // Plain stones: an Ember would burn off the line this test slides back and forth.
    const opened = asOrdinary(createRun(6, { keepsakes: false, instrument: 'carillon' }));
    const ids = primary(opened);
    let state = arrange(opened, {
      hand: [ids[2], ids[3], ids[0], ids[1]],
      actions: 8,
      target: 500,
    });
    expect(placeStone(state, 2, 0).state.instrument.chimes).toBe(0);

    state = arrange(state, {
      hand: [ids[2]],
      board: { 0: ids[0], 1: ids[1] },
      actions: 8,
      target: 500,
    });
    state = placeStone(state, 0, 2).state;
    expect(state.instrument.chimes).toBe(1);
    state = moveStone(state, 2, 3).state;
    expect(state.instrument.chimes).toBe(1);
    state = moveStone(state, 3, 2).state;
    expect(state.instrument.chimes).toBe(2);
    state = moveStone(state, 2, 3).state;
    const third = moveStone(state, 3, 2);
    expect(third.state.instrument.chimes).toBe(0);
    expect(third.score?.instrument.label).toBe('Carillon');
    expect(third.score?.instrument.bonus).toBe(30);
    expect(third.score?.money).toEqual([]);
    expect(third.score?.resonance).toEqual([]);
    // The line re-formed is a Restoration: 30 + 15, and the Carillon adds its base, 30.
    expect(third.score?.points).toBe(75);
  });

  it('counts shared stones once per standing mill and rings only once for a double', () => {
    const scored = line([0, 1, 2, 6, 7, 8, 9, 10].map(pos => [pos, red(String(pos))]), {
      previousCompleted: [4], scoredLines: [4],
      instrument: { id: 'carillon', discovery: 0, chimes: 2, knowledge: 0, wildIds: [] },
    });
    expect(scored.mills).toHaveLength(2);
    expect(scored.instrument.mills).toEqual([0, 3, 4]);
    expect(scored.instrument.bonus).toBe(270);
    expect(scored.instrument.chimes).toBe(0);
  });

  it('pays the Balance for complete sets and doubles direct mills at perfect balance', () => {
    const board = emptyBoard();
    board[0] = stone({ id: 'r', color: 'red' });
    board[1] = stone({ id: 'r2', color: 'red' });
    board[2] = stone({ id: 'r3', color: 'red' });
    board[8] = stone({ id: 'b', color: 'blue' });
    board[11] = stone({ id: 'b2', color: 'blue' });
    board[14] = stone({ id: 'b3', color: 'blue' });
    board[16] = stone({ id: 'g', color: 'green' });
    board[19] = stone({ id: 'g2', color: 'green' });
    board[22] = stone({ id: 'g3', color: 'green' });
    const instrument = { id: 'balance' as const, discovery: 0, chimes: 0, knowledge: 0, wildIds: [] as string[] };
    const even = line([], { board, instrument });
    expect(even.mills[0]?.flats).toContainEqual({ label: 'Balance', amount: 45 });
    expect(even.mills).toHaveLength(1);
    expect(even.mills[0]?.total).toBe(150);

    board[4] = stone({ id: 'r4', color: 'red' });
    const uneven = line([], { board, instrument });
    expect(uneven.mills[0]?.total).toBe(75);

    board[22] = null;
    expect(line([], { board, instrument }).mills[0]?.total).toBe(60);
    const missing = line([[0, red('a')], [1, red('b')], [2, red('c')]], { instrument });
    expect(missing.points).toBe(30);
    const ghosts = [0, 1, 2].map((pos): [number, Stone] => [pos, { ...red(String(pos)), spectral: true }]);
    expect(line(ghosts, { instrument }).points).toBe(30);

    const counted = line([
      [0, stone({ id: 'r', color: 'red' })],
      [1, stone({ id: 'b', color: 'blue' })],
      [2, stone({ id: 'w', color: 'green', type: 'prism' })],
    ], { instrument });
    expect(counted.points).toBe(0);
  });

  it('refunds the Automaton on every third placement and starts one action short', () => {
    const opened = createRun(1, { instrument: 'automaton', keepsakes: false });
    expect(opened.actions).toBe(actionsForRound(1) - 1);
    expect(restartRound(grantRelic(opened, 'hourglass')).actions).toBe(actionsForRound(1) - 1 + HOURGLASS_ACTIONS);

    let state = arrange(createRun(9, { instrument: 'automaton', keepsakes: false }), {
      hand: ['s01', 's02', 's03', 's04'],
      actions: 3,
      target: 500,
    });
    state = placeStone(state, 0, 0).state;
    state = placeStone(state, 0, 3).state;
    expect(state.instrument.placements).toBe(2);
    expect(state.actions).toBe(1);
    const refunded = placeStone(state, 0, 8);
    expect(refunded.refunded).toBe(true);
    expect(refunded.state.instrument.placements).toBe(0);
    expect(refunded.state.actions).toBe(1);
    expect(refunded.state.phase).toBe('playing');

    const shifted = moveStone(refunded.state, 0, 1);
    expect(shifted.state.instrument.placements).toBe(0);
    const discarded = discardStone(arrange(shifted.state, { hand: ['s05', 's06'], actions: 3, target: 500 }), 0);
    expect(discarded.state.instrument.placements).toBe(0);
    expect(restartRound(refunded.state).instrument.placements).toBe(0);
  });

  it('gives the Prism one temporary wild per direct mill and keeps previews pure', () => {
    const opened = createRun(4, { instrument: 'prism' });
    const ids = primary(opened);
    const other = colorsBySize(opened)[1].ids[0];
    const run = arrange(opened, {
      hand: [ids[2], other, ids[3], ids[4]],
      board: { 0: ids[0], 1: ids[1] },
      actions: 6,
      target: 500,
    });
    const before = run.rng.state;
    expect(previewPlace(run, 2, 2)?.instrument.note).toMatch(/wild/);
    expect(run.rng.state).toBe(before);

    const placed = placeStone(run, 0, 2);
    expect(placed.state.instrument.wilds).toHaveLength(1);
    const wildId = placed.state.instrument.wilds[0];
    expect(placed.state.hand.some((entry) => entry.id === wildId)).toBe(true);
    expect(placed.state.hand.find((entry) => entry.id === wildId)?.type).not.toBe('prism');

    const twin = arrange(createRun(4, { instrument: 'prism' }), {
      hand: [ids[2], other, ids[3], ids[4]],
      board: { 0: ids[0], 1: ids[1] },
      actions: 6,
      target: 500,
    });
    expect(placeStone(twin, 0, 2).state.instrument.wilds).toEqual([wildId]);

    const both = line([
      [0, red('a')], [1, red('b')], [2, red('c')], [6, red('d')], [7, red('e')],
    ], {
      instrument: { id: 'prism', discovery: 0, chimes: 0, knowledge: 0, wildIds: [] },
    });
    expect(both.mills).toHaveLength(2);
    expect(both.instrument.note).toMatch(/wild/);

    const spare = placed.state.hand.find((entry) => entry.id !== wildId);
    const dropped = discardStone(arrange(placed.state, {
      hand: [wildId, spare?.id ?? other],
      actions: 3,
      target: 500,
    }), 0);
    expect(dropped.state.instrument.wilds).not.toContain(wildId);
    expect(restartRound(placed.state).instrument.wilds).toEqual([]);
  });

  it('lets a temporary wild score for one placement and then leave the line', () => {
    const board = emptyBoard();
    board[0] = stone({ id: 'r1', color: 'red' });
    board[1] = stone({ id: 'r2', color: 'red' });
    board[2] = stone({ id: 'g', color: 'green' });
    const scored = line([], {
      board,
      instrument: { id: 'prism', discovery: 0, chimes: 0, knowledge: 0, wildIds: ['g'] },
    });
    expect(scored.mills.map((mill) => mill.millId)).toEqual([0]);
    expect(scored.mills[0]?.color).toBe('red');
    expect(completeMillIds(board)).toEqual([]);
  });

  it('grows the Reckoner after the action and keeps the total into the next round', () => {
    const opened = createRun(21, { keepsakes: false, instrument: 'reckoner' });
    const ids = primary(opened);
    let state = arrange(opened, {
      hand: [ids[2], ids[3]],
      board: { 0: ids[0], 1: ids[1] },
      actions: 6,
      target: 500,
    });
    const first = placeStone(state, 0, 2);
    expect(first.score?.mills[0]?.total).toBe(30);
    expect(first.state.instrument.knowledge).toBe(5);
    state = arrange(first.state, {
      hand: [ids[5]],
      board: { 0: ids[0], 1: ids[1], 2: ids[2], 8: ids[3], 9: ids[4] },
      actions: 6,
      target: 500,
    });
    const second = placeStone(state, 0, 10);
    expect(second.score?.mills[0]?.flats).toContainEqual({ label: 'Reckoner', amount: 5 });
    expect(second.state.instrument.knowledge).toBe(5);
    const next = leaveShop(setTarget(second.state, 0));
    expect(next.instrument.knowledge).toBe(5);
    expect(next.instrument.known).toEqual([]);
    expect(restartRound(second.state).instrument.knowledge).toBe(0);
  });

  it('accepts every instrument on a fresh run', () => {
    const instruments: InstrumentId[] = ['astrolabe', 'carillon', 'balance', 'automaton', 'prism', 'reckoner'];
    for (const instrument of instruments) {
      const run = createRun(11, { instrument });
      expect(run.instrumentId).toBe(instrument);
      expect(placeStone(run, 0, 0).ok).toBe(true);
    }
  });
});
