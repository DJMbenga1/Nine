import { describe, expect, it } from 'vitest';
import { createRun, moveStone, placeStone } from '../src/game/game';
import type { GameState } from '../src/game/types';
import { arrange, asOrdinary, stone } from './helpers';

/** The five blue stones of docs/great-mysteries.md, Prop. VI: the outer north line, and the middle ring's two corners. */
function table(outer: number[], hand: string[]): GameState {
  const state = arrange(asOrdinary(createRun(7, { board: 'classic', instrument: 'astrolabe', challenges: false })), { auspices: [], target: 1e9 });
  state.targetExact = '1000000000';
  return {
    ...state,
    hand: hand.map((id) => stone({ id, color: 'blue' })),
    board: state.board.map((_, pos) => ([...outer, 8, 10].includes(pos) ? stone({ id: `b${pos}`, color: 'blue' }) : null)),
    completedMills: [],
  };
}

/** Slides the middle stone in, back and in again, and names what each slide scored. */
function slides(state: GameState): string[] {
  return [[1, 9], [9, 1], [1, 9]].map(([from, to]) => {
    const result = moveStone(state, from, to);
    state = result.state;
    return result.score!.mills.map((mill) => mill.formation).join('+');
  });
}

describe('one picture, two histories', () => {
  it('scores an Exchange and then Restorations once the outer mill was formed this Measure', () => {
    expect(slides(placeStone(table([0, 1], ['third']), 0, 2).state)).toEqual(['exchange', 'restoration', 'restoration']);
  });

  it('scores a Simple Mill, then an Exchange, when the stones were only set out', () => {
    expect(slides(table([0, 1, 2], []))).toEqual(['simple', 'exchange', 'restoration']);
  });
});
