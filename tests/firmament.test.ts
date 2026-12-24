import { describe, expect, it } from 'vitest';
import { BOARD_IDS, boardOf, carryGrooves, isBoardAvailable, placeOf, pointAt, withCrooked } from '../src/game/board';
import { boardNow, chooseRing, createRun, exchangeStone, moveStone, placeStone, previewExchange, previewMove, previewPlace, ringTurned } from '../src/game/game';
import type { Color, GameState, OrdinaryColor } from '../src/game/types';
import { arrange, asOrdinary, stone } from './helpers';

const run = () => asOrdinary(createRun(7, { board: 'firmament', instrument: 'astrolabe', challenges: false }));

/** A quiet Measure with exactly these stones. */
function table(hand: Color[], board: Record<number, Color> = {}, turns = [0, 0, 0]): GameState {
  const state = arrange(run(), { auspices: [], target: 1e9 });
  state.targetExact = '1000000000';
  return {
    ...state,
    turns,
    hand: hand.map((color, i) => stone({ id: `h${i}`, color })),
    board: state.board.map((_, pos) => (board[pos] ? stone({ id: `b${pos}`, color: board[pos] }) : null)),
    completedMills: [],
  };
}

describe('The Firmament', () => {
  it('is kept out of the ordinary boards until it is found', () => {
    expect(BOARD_IDS).toHaveLength(6);
    expect(BOARD_IDS).not.toContain('firmament');
    expect(isBoardAvailable('firmament')).toBe(false);
    expect(isBoardAvailable('firmament', true)).toBe(true);
  });

  it('has the Classic structure: 24 points, 16 lines, two through every point, however the rings stand', () => {
    for (const turns of [[0, 0, 0], [1, 0, 0], [3, 7, 5], [2, 4, 6]]) {
      const board = boardOf('firmament', turns);
      expect(board.points).toHaveLength(24);
      expect(board.mills).toHaveLength(16);
      expect(new Set(board.points.map((p) => `${p.x.toFixed(3)},${p.y.toFixed(3)}`)).size).toBe(24);
      const atRest = boardOf('firmament');
      // The arcs go round with their ring; the meridians do not move.
      expect(board.mills.slice(0, 12)).toEqual(atRest.mills.slice(0, 12));
      board.mills.slice(12).forEach((mill, i) => mill.forEach((pos, ring) => {
        const fixed = atRest.points[atRest.mills[12 + i][ring]];
        expect(board.points[pos].x).toBeCloseTo(fixed.x);
        expect(board.points[pos].y).toBeCloseTo(fixed.y);
      }));
    }
  });

  it('turns the outer ring clockwise for red, the middle back for blue, the inner clockwise for green', () => {
    const colors: [OrdinaryColor, number[]][] = [['red', [1, 0, 0]], ['blue', [0, 7, 0]], ['green', [0, 0, 1]]];
    for (const [color, turns] of colors) {
      const result = placeStone(table([color]), 0, 9);
      expect(result.ok).toBe(true);
      expect(result.state.turns).toEqual(turns);
      expect(result.snapshot?.turns).toEqual(turns);
      expect(result.motion?.turned?.ring).toBe(turns.findIndex(Boolean));
    }
  });

  it('does not turn for a slide', () => {
    const state = table([], { 0: 'red' });
    const result = moveStone(state, 0, 1);
    expect(result.ok).toBe(true);
    expect(result.state.turns).toEqual([0, 0, 0]);
    expect(result.motion?.turned).toBeUndefined();
  });

  it('scores a meridian the turn brings together, and the preview says so', () => {
    // Red at outer socket 0 comes under the north meridian (place 1) when red turns the outer ring.
    const state = table(['red'], { 0: 'red', [pointAt(1, 1)]: 'red', [pointAt(2, 1)]: 'red' });
    const preview = previewPlace(state, 0, 4)!;
    const result = placeStone(state, 0, 4);
    expect(result.score?.mills.map((mill) => mill.millId)).toEqual([12]);
    expect(preview.exact).toBe(result.score?.exact);
    expect(preview.mills.map((mill) => mill.formation)).toEqual(result.score?.mills.map((mill) => mill.formation));
  });

  it('breaks a meridian by turning, and scores it again only once it has been broken', () => {
    const line = { [pointAt(0, 1)]: 'red', [pointAt(1, 1)]: 'red', [pointAt(2, 1)]: 'red' } as Record<number, Color>;
    const standing = { ...table(['green', 'blue'], { ...line, [pointAt(2, 0)]: 'red' }), completedMills: [12] };
    // Green turns the inner ring: another red comes under the meridian, which has stood throughout.
    const kept = placeStone(standing, 0, 6);
    expect(kept.state.completedMills).toContain(12);
    expect(kept.score?.mills ?? []).toHaveLength(0);
    // Blue turns the middle ring away.
    const broken = placeStone(standing, 1, 6);
    expect(broken.state.completedMills).not.toContain(12);
  });

  it('turns the chosen ring for a wild stone, or the ring it is set on', () => {
    const state = table(['prismatic']);
    expect(ringTurned(state, state.hand[0], 9)).toBe(1);
    expect(ringTurned(chooseRing(state, 2), state.hand[0], 9)).toBe(2);
    expect(placeStone(chooseRing(state, 0), 0, 9).state.turns).toEqual([1, 0, 0]);
    expect(chooseRing(state, 3)).toBe(state);
  });

  it('connects each point to whatever its groove now meets', () => {
    const state = table([], { [pointAt(0, 1, [1, 0, 0])]: 'red' }, [1, 0, 0]);
    const board = boardNow(state);
    expect(board.neighbors[0]).toContain(9);
    expect(board.neighbors[1]).not.toContain(9);
    expect(moveStone(state, 0, 9).ok).toBe(true);
    expect(previewMove(state, 0, 9)).not.toBeNull();
  });

  it('keeps a severed groove between rings where it is on the table', () => {
    const after = [1, 0, 0];
    expect(carryGrooves([[1, 9], [2, 3]], [0, 0, 0], after)).toEqual([[0, 9], [2, 3]]);
    expect(placeOf(0, after)).toBe(1);
  });

  it('turns for The Lodestone, which counts as a placement', () => {
    const base = table(['blue'], { 3: 'red' });
    const state = { ...base, relics: [...base.relics, 'the-lodestone' as const] };
    const preview = previewExchange(state, 0, 3);
    const result = exchangeStone(state, 0, 3);
    expect(result.ok).toBe(true);
    expect(result.state.turns).toEqual([0, 7, 0]);
    expect(preview?.exact).toBe(result.score?.exact);
  });

  it('gives crooked lines the same ids however the rings stand', () => {
    const rest = withCrooked(boardOf('firmament'));
    const turned = withCrooked(boardOf('firmament', [3, 6, 1]));
    expect(turned.mills).toHaveLength(rest.mills.length);
    turned.mills.forEach((mill, id) => mill.forEach((pos, i) => {
      if (id < 12) return;
      const same = rest.mills[id].every((p) => Math.floor(p / 8) === Math.floor(rest.mills[id][0] / 8));
      if (same) return expect(pos).toBe(rest.mills[id][i]);
      expect(turned.points[pos].x).toBeCloseTo(rest.points[rest.mills[id][i]].x);
    }));
  });

  it('previews exactly what is played, through a whole Measure of seeded play', () => {
    let state: GameState = { ...run(), target: 1e9, targetExact: '1000000000' };
    let checked = 0;
    for (let step = 0; step < 40 && state.phase === 'playing' && state.hand.length; step++) {
      const open = state.board.flatMap((s, pos) => (s ? [] : [pos]));
      const pos = open[(step * 5) % open.length];
      const preview = previewPlace(state, 0, pos);
      const result = placeStone(state, 0, pos);
      if (!result.ok) continue;
      expect(preview?.exact).toBe(result.score?.exact);
      checked++;
      state = result.state;
    }
    expect(checked).toBeGreaterThan(6);
  });
});
