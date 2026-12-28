import { describe, expect, it } from 'vitest';
import { BOARD_IDS, boardOf, completeMillIds, oppositeMill } from '../src/game/board';
import { createRun, editMeasure, placeStone, playGeometry, previewPlace, setTarget, standingLineColors } from '../src/game/game';
import type { Color, GameState, RelicId } from '../src/game/types';
import { awardLinks, inspectionLinks, relicForecast } from '../src/reliclinks';
import { reckon, winReceipt } from '../src/reckoning';
import { asOrdinary, stone } from './helpers';

function table(relic: RelicId, red: number[], blue: number[] = [], hand: Color = 'red') {
  const game = setTarget(asOrdinary(createRun(23, { challenges: false, keepsakes: false })), 99999);
  game.auspices = [];
  game.relics = [relic];
  for (const pos of [...red, ...blue]) game.board[pos] = stone({ id: 'b' + pos, color: red.includes(pos) ? 'red' : 'blue' });
  game.completedMills = completeMillIds(game.board, game.engravings, playGeometry(game));
  game.hand[0].color = hand;
  return game;
}

const inspect = (game: GameState) => inspectionLinks(game, playGeometry(game), standingLineColors(game));

describe('situational relics at the table', () => {
  it('forecasts Twin Crown on a Double Mill, and not on two lines that score a Reflection', () => {
    const game = table('twin-crown', [1, 2, 4, 5, 6, 7]);
    game.hand[0].color = game.board[6]!.color = 'prismatic';
    game.board[7]!.color = 'blue';
    const preview = previewPlace(game, 0, 0)!;
    expect(preview.mills.map(m => m.formation)).toEqual(['reflection', 'reflection']);
    expect(relicForecast(preview, game).join()).not.toContain('Twin Crown');
    game.reflectionAwarded = true;
    expect(relicForecast(previewPlace(game, 0, 0)!, game).join()).toContain('Twin Crown ×4');
    game.reflectionAwarded = false;
    expect(placeStone(game, 0, 0).score).toEqual(preview);
  });

  it('hides Reflection links only while a same-color mill shares a stone', () => {
    const game = table('the-dichroscope', [0, 1, 2, 9], [4, 5, 6]);
    game.relics.push('the-opposition', 'the-tripod', 'the-silver-diptych');
    expect(inspect(game).map(link => link.kind)).toContain('tripod');
    game.board[17] = stone({ id: 'b17', color: 'red' });
    expect(inspect(game).filter(link => link.from.includes(0)).map(link => link.kind)).toEqual(['opposition']);
    const shut = editMeasure(game, m => ({ ...m, unstable: [9], steps: 3 }));
    expect(inspect(shut).map(link => link.kind)).toContain('tripod');
  });

  it('uses each board’s half turn, skipping self-opposite lines', () => {
    for (const id of BOARD_IDS) {
      const board = boardOf(id);
      const game = createRun(21, { board: id, challenges: false, keepsakes: false });
      game.relics = ['the-opposition'];
      board.mills.forEach((_, millId) => {
        const links = inspectionLinks(game, board, [{ millId, color: 'red' }]);
        const other = oppositeMill(board, millId);
        if (other == null) expect(links).toEqual([]);
        else expect(links).toEqual([{ from: board.mills[millId], to: board.mills[other], color: 'red', kind: 'opposition' }]);
      });
    }
  });

  it('marks an opposite line on inspection, but lights only an actual different-color replay', () => {
    const game = table('the-opposition', [4, 5], [0, 1, 2]);
    const before = JSON.stringify(game);
    expect(inspect(game)).toHaveLength(1);
    const score = previewPlace(game, 0, 6)!;
    expect(awardLinks(score, playGeometry(game))).toMatchObject([{ kind: 'opposition', to: [0, 1, 2], active: true }]);
    expect(JSON.stringify(game)).toBe(before);
    expect(placeStone(game, 0, 6).score).toEqual(score);
    const same = table('the-opposition', [0, 1, 2, 4, 5]);
    expect(awardLinks(previewPlace(same, 0, 6)!, playGeometry(same))).toEqual([]);
    expect(inspect(editMeasure(game, m => ({ ...m, omens: ['hollow'] })))).toEqual([]);
  });

  it('shows The Dichroscope while the opposite line can help Reflection or the Tripod', () => {
    const game = table('the-dichroscope', [4, 5], [0, 1, 2]);
    expect(inspect(game)).toMatchObject([{ kind: 'dichroscope', from: [0, 1, 2], to: [4, 5, 6] }]);
    expect(inspect(editMeasure(game, m => ({ ...m, omens: ['unison'] })))).toEqual([]);
    const held = placeStone(game, 0, 6).state;
    expect(inspect(held)).toEqual([]);
    held.relics.push('the-tripod');
    expect(inspect(held).map(link => link.kind)).toEqual(['dichroscope', 'tripod']);
    expect(inspect(editMeasure(held, m => ({ ...m, omens: ['hollow'] })))).toEqual([]);
  });

  it('points the Diptych back to the older line only while Reflection can score', () => {
    const game = table('the-silver-diptych', [0, 1, 4, 5, 6]);
    expect(inspect(game)).toMatchObject([{ kind: 'silver-diptych', to: [0, 1, 2] }]);
    const score = previewPlace(game, 0, 2)!;
    expect(awardLinks(score, playGeometry(game))).toMatchObject([
      { kind: 'silver-diptych', from: [0, 1, 2], to: [4, 5, 6], active: true },
    ]);
    expect(inspect(placeStone(game, 0, 2).state)).toEqual([]);
    expect(inspect(editMeasure(game, m => ({ ...m, omens: ['unison'] })))).toEqual([]);
  });

  it('keeps the Diptych available for an unused pair after the first Reflection', () => {
    const game = table('the-silver-diptych', [0, 1, 2, 4, 5], [8, 9, 10]);
    const held = placeStone(game, 0, 6).state;
    expect(inspect(held)).toMatchObject([{ kind: 'silver-diptych', from: [8, 9, 10], to: [12, 13, 14] }]);
  });

  it('shows the actual final Thread hop and respects junctions, colors, Insulation and silence', () => {
    const id = 'the-invisible-thread';
    const game = table(id, [0, 1, 2, 12, 13]);
    const score = previewPlace(game, 0, 14)!;
    expect(awardLinks(score, playGeometry(game))).toMatchObject([{ kind: 'thread', from: [12, 13, 14], to: [0, 1, 2] }]);
    const held = placeStone(game, 0, 14).state;
    expect(inspect(held)).toHaveLength(1);
    expect(inspect(table(id, [0, 1, 2, 3, 4]))).toEqual([]);
    expect(inspect(table(id, [0, 1, 2], [4, 5, 6]))).toEqual([]);
    expect(inspect(editMeasure(held, m => ({ ...m, insulated: [1] })))).toEqual([]);
    expect(inspect(editMeasure(held, m => ({ ...m, omens: ['great-silence'] })))).toEqual([]);
  });

  it('names actual line factors without confusing a Reflection with a Double Mill', () => {
    const game = table('the-tripod', [0, 1, 2, 4, 5]);
    expect(inspect(game)[0].kind).toBe('tripod');
    expect(relicForecast(previewPlace(game, 0, 6)!, game)).toEqual(['The Delphic Tripod ×3']);
    const crown = table('twin-crown', [0, 1, 3, 4]);
    expect(relicForecast(previewPlace(crown, 0, 2)!, crown)).toEqual(['Twin Crown ×4 per line']);
    crown.relics.push('twin-crown');
    expect(relicForecast(previewPlace(crown, 0, 2)!, crown)).toEqual(['Twin Crown ×16 per line']);
  });

  it('distinguishes spending the King for no gain from permanent growth, including a win', () => {
    const game = table('the-red-king', [0, 1]);
    const before = previewPlace(game, 0, 2)!;
    expect(relicForecast(before, game).join()).toContain('no gain');
    expect(relicForecast(before, { ...game, memory: { ...game.memory, colorsScored: { red: 1 } } })).toEqual([]);
    game.board[0]!.baseValue = 40;
    const win = placeStone(setTarget(game, 1), 0, 2);
    expect(win.outcome).toBe('win');
    expect(relicForecast(win.score!, game).join()).toContain('+30');
    expect(winReceipt(reckon(win)).details).toContain('Red King +60 base value');
  });
});
