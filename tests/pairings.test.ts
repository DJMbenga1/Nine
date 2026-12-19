import { describe, expect, it } from 'vitest';
import { BOARD_IDS, boardOf, emptyBoard } from '../src/game/board';
import { actionsForRound } from '../src/game/defs';
import { createRun, moveStone, placeStone, restartRound } from '../src/game/game';
import { INSTRUMENT_IDS } from '../src/game/instruments';
import { evaluateTransition } from '../src/game/scoring';
import type { BoardId, InstrumentId } from '../src/game/types';
import { arrange, stone } from './helpers';

describe('board and instrument pairings', () => {
  it('names three simultaneous mills as a triple and keeps double-mill mastery', () => {
    const geometry = boardOf('nexus');
    const board = emptyBoard(geometry);
    for (const pos of [16, 18, 1, 9, 24, 21, 17]) board[pos] = stone({ id: `n${pos}`, color: 'red' });
    const scored = evaluateTransition({
      board,
      geometry,
      previousCompleted: [],
      scoredLines: [],
      relics: [],
      millUpgrade: 0,
      firstMillScored: true,
      action: 'place',
      movedStoneId: null,
    });
    expect(scored.mills).toHaveLength(3);
    expect(scored.mills.every((mill) => mill.formation === 'double')).toBe(true);
    // Double Mill pays 55 at level I, to each of the lines, under the Triple Mill's name.
    expect(scored.mills[0]?.flats).toContainEqual({ label: 'Triple Mill', amount: 55 });
  });

  it('opens all 36 pairings and keeps each rule on its own board', () => {
    for (const board of BOARD_IDS) {
      for (const instrument of INSTRUMENT_IDS) {
        const run = createRun(21, { board, instrument });
        const geometry = boardOf(board);
        expect(run.board, `${board}/${instrument}`).toHaveLength(geometry.points.length);
        expect(run.engravings).toHaveLength(geometry.points.length);
        expect(run.ringsAwarded).toHaveLength(geometry.rings.length);
        expect(run.actions).toBe(actionsForRound(1) - (instrument === 'automaton' ? 1 : 0));
        const placed = placeStone(run, 0, 0);
        expect(placed.ok, `${board}/${instrument}`).toBe(true);
        const neighbor = geometry.neighbors[0][0];
        const moved = moveStone(placed.state, 0, neighbor);
        expect(moved.ok, `${board}/${instrument}`).toBe(true);
        const restarted = restartRound(moved.state);
        expect(restarted.boardId).toBe(board);
        expect(restarted.instrumentId).toBe(instrument);
        expect(restarted.instrument.discovery).toBe(0);
        expect(restarted.instrument.chimes).toBe(0);
        expect(restarted.instrument.placements).toBe(0);
        expect(restarted.instrument.wilds).toEqual([]);
        expect(restarted.instrument.known).toEqual([]);
      }
    }
  });

  it('refuses a severed Fractured step and a missing Ascetic spoke mill', () => {
    const fractured = arrange(createRun(3, { board: 'fractured', instrument: 'balance' }), {
      board: { 1: 's01' },
      actions: 3,
      target: 500,
    });
    expect(moveStone(fractured, 1, 9).ok).toBe(false);
    const ascetic = boardOf('ascetic' as BoardId);
    expect(ascetic.mills.some((mill) => mill.includes(1) && mill.includes(9))).toBe(false);
    const kept: InstrumentId = 'reckoner';
    const again = restartRound(createRun(3, { board: 'labyrinth', instrument: kept }));
    expect(again.board).toHaveLength(32);
    expect(again.instrument.knowledge).toBe(0);
  });
});
