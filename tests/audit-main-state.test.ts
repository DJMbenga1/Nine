import { describe, expect, it } from 'vitest';
import { boardOf, completeMillIds } from '../src/game/board';
import { createRun, editMeasure, grantEngraving, moveEntryBlock, moveReach, moveTargets } from '../src/game/game';
import type { GameState, RelicId, Stone } from '../src/game/types';
import { asOrdinary, stone } from './helpers';

/** A plain Attempt on the classic board: no keepsake, no Omens, ordinary stones, a target out of reach. */
function run(relics: RelicId[] = []): GameState {
  const state = asOrdinary(createRun(101, { keepsakes: false, challenges: false }));
  return { ...state, instrumentId: null as unknown as GameState['instrumentId'], relics, relicsAcquired: relics, auspices: [], target: 99999, targetExact: '99999', actions: 20 };
}

/** Lay these stones on an empty board. */
function lay(state: GameState, stones: Record<number, Stone>): GameState {
  const board = state.board.map(() => null as Stone | null);
  for (const [pos, entry] of Object.entries(stones)) board[Number(pos)] = entry;
  return { ...state, board, completedMills: completeMillIds(board, state.engravings, boardOf(state.boardId)) };
}

/** A blue Color Lock on each of these points. */
function locked(state: GameState, points: number[]): GameState {
  return editMeasure(state, (m) => ({ ...m, locked: points.map((pos) => ({ pos, color: 'blue' as const })) }));
}

/** What the board explains for the stone at `from`: its reach that a color rule refuses (main.ts, blockedTargets). */
function refused(state: GameState, from: number): { pos: number; text: string }[] {
  return moveReach(state, from).flatMap((pos) => {
    const block = moveEntryBlock(state, from, pos);
    return block ? [{ pos, text: block.text }] : [];
  });
}

describe('a stone\'s reach, read before the color rules, so the board can say why a point is refused', () => {
  it('takes in a Wormhole\'s other end, and explains the Color Lock that refuses it', () => {
    const tunnel = (state: GameState) => ({ ...grantEngraving(grantEngraving(state, 0, 'wormhole'), 20, 'wormhole'), wormholes: [[0, 20]] as [number, number][] });
    const state = locked(tunnel(lay(run(), { 0: stone({ id: 'r' }) })), [20]);
    expect(moveReach(state, 0)).toContain(20);
    expect(moveTargets(state, 0)).not.toContain(20);
    expect(refused(state, 0)).toEqual([{ pos: 20, text: 'Color Lock: blue or wild only' }]);
    // Unlocked, the far end is a target as before.
    expect(moveTargets(tunnel(lay(run(), { 0: stone({ id: 'r' }) })), 0)).toContain(20);
  });

  it('takes in the Ferryman\'s crossing, and explains the Color Lock that refuses it', () => {
    const state = locked(lay(run(['ferryman']), { 0: stone({ id: 'r' }) }), [15]);
    expect(moveReach(state, 0)).toContain(15);
    expect(moveTargets(state, 0)).not.toContain(15);
    expect(refused(state, 0)).toEqual([{ pos: 15, text: 'Color Lock: blue or wild only' }]);
  });

  it('takes in a Trickster\'s swap, and explains the Color Lock that refuses it', () => {
    const state = locked(lay(run(), {
      0: stone({ id: 't', intrinsic: 'trickster', rarity: 'uncommon' }), 1: stone({ id: 'b', color: 'blue' }),
    }), [1]);
    expect(moveReach(state, 0)).toContain(1);
    expect(moveTargets(state, 0)).not.toContain(1);
    expect(refused(state, 0).map((entry) => entry.pos)).toEqual([1]);
  });

  it('leaves out a locked point the stone could never reach, so a click there is not refused aloud', () => {
    const state = locked(lay(run(), { 0: stone({ id: 'r' }) }), [15]);
    expect(moveReach(state, 0)).not.toContain(15);
    expect(refused(state, 0)).toEqual([]);
  });

  it('is exactly the targets once the color rules have had their say', () => {
    const state = locked(lay(run(['ferryman', 'secret-passage']), {
      0: stone({ id: 'r' }), 9: stone({ id: 'b', color: 'blue' }), 4: stone({ id: 'g', color: 'green' }),
    }), [1, 7, 15, 20]);
    for (const from of [0, 4, 9]) {
      expect(moveTargets(state, from)).toEqual(moveReach(state, from).filter((pos) => !moveEntryBlock(state, from, pos)));
    }
  });
});
