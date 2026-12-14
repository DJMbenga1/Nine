import { describe, expect, it } from 'vitest';
import { boardOf, completeMillIds, emptyBoard } from '../src/game/board';
import {
  createRun, editMeasure, moonCharges, moveStone, processionMove, processionSteps, pullStone, pullTargets,
} from '../src/game/game';
import { suppressionOf } from '../src/game/omens';
import { RELIC_DEFS } from '../src/game/relics';
import { evaluateTransition } from '../src/game/scoring';
import type { GameState, OmenId, RelicId, Stone } from '../src/game/types';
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

describe('The Long Shadow and the stone-multiplier relics', () => {
  /** A new red mill on 0, 1 and 2 whose first stone is `first`, scored under the Omens given. */
  function score(first: Partial<Stone>, relic: RelicId, omens: OmenId[]) {
    const board = emptyBoard();
    board[0] = stone({ id: 'a', ...first });
    board[1] = stone({ id: 'b' });
    board[2] = stone({ id: 'c' });
    return evaluateTransition({
      board, previousCompleted: [], scoredLines: [], relics: [relic], millUpgrade: 0, firstMillScored: true,
      action: 'place', movedStoneId: null, challenge: { suppression: suppressionOf(omens, null) },
    });
  }

  const cases: [RelicId, Partial<Stone>][] = [
    ['the-single-cut', { type: 'onyx' }],
    ['the-prodigy', { baseValue: 20 }],
    ['the-colorless-crown', { color: 'prismatic' }],
  ];

  for (const [relic, first] of cases) {
    it(`${RELIC_DEFS[relic].name} is not counted as acting when its ×3 counts as ×1`, () => {
      const plain = score(first, relic, []);
      expect(plain.relics).toContain(relic);
      const shadowed = score(first, relic, ['eclipse']);
      expect(shadowed.points).toBeLessThan(plain.points);
      const notes = shadowed.mills[0].parts.find((part) => part.stoneId === 'a')!.notes;
      expect(notes).toContain(`${RELIC_DEFS[relic].name} ×1 (The Long Shadow)`);
      expect(shadowed.relics).not.toContain(relic);
    });
  }
});

describe('A Moonstone on a Dormant point', () => {
  /** A red Moonstone on 1, red on 8 and 10, a blue stone on 20 that slides out and back forming nothing. */
  function charged(dormant: number[]) {
    let state = lay(run(), {
      1: stone({ id: 'moon', intrinsic: 'moonstone', rarity: 'rare' }),
      8: stone({ id: 'r8' }), 10: stone({ id: 'r10' }), 20: stone({ id: 'b', color: 'blue' }),
    });
    state = editMeasure(state, (m) => ({ ...m, dormant }));
    for (const [from, to] of [[20, 19], [19, 20]]) {
      const slide = moveStone(state, from, to);
      expect(slide.ok).toBe(true);
      expect(slide.score!.mills).toHaveLength(0);
      state = slide.state;
    }
    return state;
  }

  it('gathers no charge from a slide that forms no mill', () => {
    expect(moonCharges(charged([]), 'moon')).toBe(2);
    expect(moonCharges(charged([1]), 'moon')).toBe(0);
  });

  it('has nothing to spend once it leaves the point', () => {
    const awake = moveStone(charged([]), 1, 9);
    expect(awake.score!.mills[0].multipliers.map((entry) => entry.label)).toContain('Moonstone ×4');
    const slept = moveStone(charged([1]), 1, 9);
    expect(slept.ok).toBe(true);
    expect(slept.score!.mills).toHaveLength(1);
    expect(slept.score!.mills[0].multipliers.some((entry) => entry.label.startsWith('Moonstone'))).toBe(false);
  });

  it('keeps the charges it gathered before it stood there', () => {
    let state = charged([]);
    state = editMeasure(state, (m) => ({ ...m, dormant: [1] }));
    expect(moonCharges(state, 'moon')).toBe(2);
    const slide = moveStone(state, 20, 19);
    expect(slide.ok).toBe(true);
    expect(moonCharges(slide.state, 'moon')).toBe(2);
  });
});

describe('Magnetic pulls', () => {
  const phantom = (id: string) => stone({ id, intrinsic: 'phantom', rarity: 'legendary' });

  it('pull a Phantom along a Discord groove: a pull leaves no ghost across it', () => {
    for (const pulled of [phantom('x'), stone({ id: 'x' })]) {
      let state = lay(run(), { 9: stone({ id: 'm', color: 'blue', type: 'magnetic' }), 17: pulled });
      state = editMeasure(state, (m) => ({ ...m, discord: [[9, 17]] }));
      const slide = moveStone(state, 9, 8);
      expect(slide.ok).toBe(true);
      expect(slide.state.memory.magnet).toEqual({ stoneId: 'm', to: 9, from: [17] });
      expect(pullTargets(slide.state)).toEqual([17]);
      const pull = pullStone(slide.state, 17);
      expect(pull.ok).toBe(true);
      expect(pull.state.board[9]?.id).toBe('x');
      expect(pull.state.board[17]).toBeNull();
    }
  });

  it('still refuse a Phantom that a stone of its color stands across from', () => {
    let state = lay(run(), {
      9: stone({ id: 'm', color: 'blue', type: 'magnetic' }), 17: phantom('x'), 1: stone({ id: 'r1' }),
    });
    state = editMeasure(state, (m) => ({ ...m, discord: [[1, 9]] }));
    const slide = moveStone(state, 9, 8);
    expect(slide.ok).toBe(true);
    // The red stone on 1 may come along the groove itself; the red Phantom on 17 would stand across from it.
    expect(slide.state.memory.magnet).toEqual({ stoneId: 'm', to: 9, from: [1] });
    expect(pullTargets(slide.state)).toEqual([1]);
    expect(pullStone(slide.state, 17).ok).toBe(false);
  });

  describe('after The Procession', () => {
    const step = { lead: 5, follow: 4, to: 6 };

    /** A follower on 4, a blue leader on 5 stepping to 6, and a green stone on 3 beside the follower. */
    function procession(follower: Stone, leader: Stone = stone({ id: 'lead', color: 'blue' }), more: Record<number, Stone> = {}) {
      const state = lay(run(['the-procession']), { 4: follower, 5: leader, 3: stone({ id: 'n3', color: 'green' }), ...more });
      expect(processionSteps(state)).toContainEqual(step);
      const result = processionMove(state, step);
      expect(result.ok).toBe(true);
      return result;
    }

    it('offer the pull to a Magnetic follower that leaves its point and forms no mill', () => {
      const result = procession(stone({ id: 'mag', type: 'magnetic' }));
      expect(result.score!.mills).toHaveLength(0);
      expect(result.state.board[4]).toBeNull();
      expect(result.state.memory.magnet).toEqual({ stoneId: 'mag', to: 4, from: [3] });
      expect(pullTargets(result.state)).toEqual([3]);
      const actions = result.state.actions;
      const pull = pullStone(result.state, 3);
      expect(pull.ok).toBe(true);
      expect(pull.state.board[4]?.id).toBe('n3');
      expect(pull.state.board[3]).toBeNull();
      expect(pull.state.actions).toBe(actions);
    });

    it('offer nothing to a Magnetic leader, whose point the follower fills', () => {
      const result = procession(stone({ id: 'f' }), stone({ id: 'mag', color: 'blue', type: 'magnetic' }));
      expect(result.state.memory.magnet).toBeNull();
    });

    it('offer nothing when the Procession forms a mill', () => {
      // The leader closes [6, 7, 0] in blue.
      const result = procession(stone({ id: 'mag', type: 'magnetic' }), undefined, {
        7: stone({ id: 'b7', color: 'blue' }), 0: stone({ id: 'b0', color: 'blue' }),
      });
      expect(result.score!.mills.length).toBeGreaterThan(0);
      expect(result.state.memory.magnet).toBeNull();
    });

    it("offer nothing to a Magnetic Phantom follower, whose ghost fills the point it left", () => {
      const result = procession({ ...phantom('mag'), type: 'magnetic' });
      expect(result.state.board[4]?.spectral).toBe(true);
      expect(result.state.memory.magnet).toBeNull();
    });
  });
});
