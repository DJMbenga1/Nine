import { describe, expect, it } from 'vitest';
import { clearReward } from '../src/game/defs';
import { createRun, leaveShop, placeStone } from '../src/game/game';
import type { GameState } from '../src/game/types';
import { arrange, asOrdinary, colorsBySize } from './helpers';

/** Three reds on the top line of the Classic, then the Measure is kept on the third. */
function keepWithMill(seed = 12): { before: GameState; kept: GameState } {
  let state = asOrdinary(createRun(seed, { challenges: false }));
  const reds = colorsBySize(state)[0].ids;
  state = arrange(state, { hand: reds.slice(0, 4), target: 20, actions: 6 });
  state = placeStone(state, state.hand.findIndex((entry) => entry.id === reds[0]), 0).state;
  state = placeStone(state, state.hand.findIndex((entry) => entry.id === reds[1]), 1).state;
  const before = state;
  const kept = placeStone(state, state.hand.findIndex((entry) => entry.id === reds[2]), 2).state;
  return { before, kept };
}

describe('the record of a kept Measure', () => {
  it('keeps the board and hand as they stood, though the stones go back to the bag', () => {
    const { before, kept } = keepWithMill();
    expect(kept.phase).toBe('shop');
    expect(kept.board.every((entry) => entry === null)).toBe(true);
    expect(kept.hand).toHaveLength(0);
    const record = kept.lastMeasure!;
    expect(record).toBeTruthy();
    expect(record.round).toBe(1);
    expect(record.board.filter(Boolean)).toHaveLength(3);
    expect(record.board[0]?.id).toBe(before.board[0]?.id);
    expect(record.board[1]?.id).toBe(before.board[1]?.id);
    const placed = record.board[2]!;
    expect(before.hand.some((entry) => entry.id === placed.id)).toBe(true);
    // The hand as it stood: what was held, less the stone placed, plus whatever was drawn after it.
    for (const entry of before.hand) {
      if (entry.id !== placed.id) expect(record.hand.some((held) => held.id === entry.id)).toBe(true);
    }
  });

  it('carries the figures that kept it', () => {
    const { kept } = keepWithMill();
    const record = kept.lastMeasure!;
    expect(record.score).toBe(kept.scoreExact || String(kept.score));
    expect(record.target).toBe('20');
    expect(record.actionsLeft).toBe(3);
    expect(record.mills).toBe(1);
    expect(record.doubles).toBe(0);
    expect(record.formations.simple).toBe(1);
    expect(record.best).toBe(record.score);
    expect(record.reward).toBe(clearReward(3));
    expect(record.reward).toBe(kept.lastReward);
    expect(record.spare).toBe(clearReward(3) - clearReward(0));
    expect(record.omenMoney).toBe(0);
    expect(record.measure?.round).toBe(1);
  });

  it('starts each Measure with no best action of its own', () => {
    const { kept } = keepWithMill();
    const next = leaveShop(kept);
    expect(next.roundBestExact).toBe('0');
    expect(next.lastMeasure?.round).toBe(1);
  });

  it('is a record only: the same Attempt plays the same with or without it', () => {
    const { kept } = keepWithMill();
    const without = { ...kept, lastMeasure: null };
    const a = leaveShop(kept);
    const b = leaveShop(without);
    expect(a.hand.map((entry) => entry.id)).toEqual(b.hand.map((entry) => entry.id));
    expect(a.target).toBe(b.target);
    expect(a.actions).toBe(b.actions);
  });
});
