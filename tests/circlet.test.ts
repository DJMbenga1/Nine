import { describe, expect, it } from 'vitest';
import { BOARD_IDS, boardOf } from '../src/game/board';
import { RELIC_DEFS, relicPrice } from '../src/game/defs';
import { activeRelics, answeringRelics, createRun, editMeasure, moveStone, placeStone, previewPlace, relicReady, restartRound, setTarget } from '../src/game/game';
import { reckon, totalOf } from '../src/reckoning';
import { asOrdinary, stone } from './helpers';

const id = 'the-circlet';
function table(board: typeof BOARD_IDS[number] = 'classic') {
  const game = setTarget(asOrdinary(createRun(23, { board, challenges: false, keepsakes: false })), 999999);
  game.auspices = [];
  game.relics = [id];
  game.hand[0].color = 'blue';
  game.bag = (['green', 'prismatic', 'blue', 'red', 'blue'] as const).map((color, i) =>
    stone({ id: 'bag' + i, color }));
  return game;
}

function opposite() {
  const g = table();
  for (const i of [0, 1, 2, 4, 5]) g.board[i] = stone({ id: 'a' + i, color: i < 3 ? 'red' : 'blue' });
  g.completedMills = [0];
  return g;
}

describe('The Circlet', () => {
  it('draws the first matching stone after the normal refill, preserving bag order and hand bonuses', () => {
    expect(RELIC_DEFS[id].rarity).toBe('common');
    expect(relicPrice(id)).toBe(5);
    const g = opposite();
    const result = placeStone(g, 0, 6);
    expect(result.score).toEqual(previewPlace(g, 0, 6));
    expect(result.circlet).toEqual({ color: 'blue', drawn: true });
    expect(answeringRelics(g, result)).toContain(id);
    expect(result.state.hand).toEqual([g.bag[0], ...g.hand.slice(1), g.bag[2]]);
    expect(result.state.bag).toEqual([g.bag[1], ...g.bag.slice(3)]);
    expect(g.bag).toHaveLength(5);
    const beats = reckon(result);
    expect(beats).toContainEqual({ kind: 'circlet', drawn: true, message: 'Drew an extra blue stone', relics: [id] });
    expect(totalOf(beats)).toBe(BigInt(result.score!.exact));
    const playedDown = placeStone(result.state, 0, 8).state;
    expect(playedDown.hand).toHaveLength(g.hand.length);
    expect(playedDown.bag).toEqual(result.state.bag);
    expect(placeStone(playedDown, 0, 9).state.bag).toEqual(playedDown.bag.slice(1));
  });

  it('resolves a Double in line order even when the corner is wild', () => {
    const g = table();
    for (const i of [0, 1, 3, 4]) g.board[i] = stone({ id: 'a' + i, color: i < 2 ? 'red' : 'blue' });
    g.hand[0].color = 'prismatic';
    const result = placeStone(g, 0, 2);
    expect(result.score?.mills.map(m => m.color)).toEqual(['red', 'blue']);
    expect(result.circlet).toEqual({ color: 'blue', drawn: true });
    expect(result.state.hand.length).toBe(g.hand.length + 1);
    expect(relicReady(result.state, id)).toBe(false);
    expect(relicReady(restartRound(result.state), id)).toBe(true);
  });

  it('counts filled sides of each ring on every board', () => {
    for (const board of BOARD_IDS) {
      const geometry = boardOf(board);
      for (const [first, second] of geometry.rings) {
        const g = table(board);
        const pos = geometry.mills[second][1];
        for (const i of [...geometry.mills[first], ...geometry.mills[second]]) {
          if (i !== pos) g.board[i] = stone({ id: 'a' + i, color: 'blue' });
        }
        g.completedMills = [first];
        expect(placeStone(g, 0, pos).circlet).toEqual({ color: 'blue', drawn: true });
      }
    }
  });

  it('ignores separate rings and the unfilled side of The Empty Seat', () => {
    const g = opposite();
    g.board[4] = g.board[5] = null;
    g.board[8] = stone({ id: 'b8', color: 'blue' });
    g.board[9] = stone({ id: 'b9', color: 'blue' });
    expect(placeStone(g, 0, 10).circlet).toBeUndefined();
    const seat = opposite();
    seat.relics.push('the-empty-seat');
    seat.board[1] = null;
    expect(placeStone(seat, 0, 6).circlet).toBeUndefined();
  });

  it('works on a slide and spends its use even on a miss', () => {
    const g = opposite();
    g.board[7] = stone({ id: 'b7', color: 'blue' });
    g.bag = g.bag.filter(s => s.color !== 'blue');
    const result = moveStone(g, 7, 6);
    expect(result.circlet).toEqual({ color: 'blue', drawn: false });
    expect(result.state.bag).toEqual(g.bag);
    expect(relicReady(result.state, id)).toBe(false);
    expect(reckon(result)).toContainEqual(expect.objectContaining({ message: 'No blue stone left in the bag' }));
    const broken = moveStone(result.state, 6, 7).state;
    expect(moveStone(broken, 7, 6).circlet).toBeUndefined();
  });

  it('respects relic suppression and spends under The Closed Eye', () => {
    const g = opposite();
    const closed = editMeasure(g, m => ({ ...m, omens: ['closed-eye'] }));
    const result = placeStone(closed, 0, 6);
    expect(result.circlet?.drawn).toBe(true);
    expect(activeRelics(result.state)).not.toContain(id);
    const hollow = editMeasure(g, m => ({ ...m, omens: ['hollow'] }));
    expect(placeStone(hollow, 0, 6).circlet).toBeUndefined();
  });
});
