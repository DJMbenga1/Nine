import { describe, expect, it } from 'vitest';
import { BOARD_IDS, boardOf, completeMillIds } from '../src/game/board';
import { RELIC_DEFS, canOwn, relicPrice } from '../src/game/defs';
import {
  activeRelics, answeringRelics, buyRelic, createRun, editMeasure, moveStone, placementTargets,
  placeStone, previewPlace, relicReady, restartRound, retortStone, setTarget,
} from '../src/game/game';
import { reckon, totalOf } from '../src/reckoning';
import { relicTray, thirtyMarks } from '../src/relictray';
import { asOrdinary, stone } from './helpers';

const id = 'the-compass';
function table(points = [0, 1, 2, 4, 5, 6], board: typeof BOARD_IDS[number] = 'classic') {
  const g = setTarget(asOrdinary(createRun(23, { board, challenges: false, keepsakes: false })), 999999);
  g.auspices = [];
  g.relics = [id];
  g.hand[0].color = 'red';
  g.bag = (['green', 'blue', 'red', 'red'] as const).map((color, i) => stone({ id: 'bag' + i, color }));
  for (const pos of points) g.board[pos] = stone({ id: 'b' + pos });
  g.completedMills = completeMillIds(g.board, g.engravings, boardOf(board));
  g.scoredLines = [...g.completedMills];
  return g;
}

describe('The Compass', () => {
  it('is a unique $7 Uncommon offered in the Workshop', () => {
    expect(RELIC_DEFS[id].rarity).toBe('uncommon');
    expect(relicPrice(id)).toBe(7);
    expect(canOwn([id], id)).toBe(false);
    const shop = setTarget(createRun(621, { keepsakes: false, challenges: false }), 0);
    expect(shop.shop!.relics[0].id).toBe(id);
    const bought = buyRelic({ ...shop, money: 7 }, 0);
    expect(bought.state.money).toBe(0);
    expect(bought.state.relics).toContain(id);
  });

  it('can finish the ring after the last paid action, with matching preview and receipt', () => {
    const g = table();
    g.actions = 1;
    const third = placeStone(g, 0, 3);
    const s = third.state;
    expect(third.compass).toEqual({ color: 'red', drawn: true });
    expect(answeringRelics(g, third)).toContain(id);
    expect(reckon(third)).toContainEqual(expect.objectContaining({ kind: 'compass', drawn: true, relics: [id] }));
    expect(s.hand).toEqual([g.bag[0], ...g.hand.slice(1), g.bag[2]]);
    expect(s.bag).toEqual([g.bag[1], g.bag[3]]);
    expect(s.actions).toBe(0);
    expect(s.phase).toBe('playing');
    expect(placementTargets(s, 0)).toEqual([]);
    expect(previewPlace(s, 0, 7)).toBeNull();
    expect(placeStone(s, 0, 7).ok).toBe(false);
    const slot = s.hand.length - 1;
    expect(placementTargets(s, slot)).toContain(7);
    expect(relicTray(s, null, null)?.prompt).toContain('free');
    expect(thirtyMarks(s)[id]?.note).toContain('free');
    const finish = placeStone(s, slot, 7);
    expect(finish.score).toEqual(previewPlace(s, slot, 7));
    expect(finish.score?.achievements.some(a => a.id === 'perfect-ring')).toBe(true);
    expect(finish.motion?.compass).toBe(true);
    expect(answeringRelics(s, finish)).toContain(id);
    expect(totalOf(reckon(finish))).toBe(BigInt(finish.score!.exact));
    expect(finish.state.actions).toBe(0);
    expect(finish.state.memory.actionNumber).toBe(s.memory.actionNumber);
    expect(finish.state.challenge.measure.steps).toBe(s.challenge.measure.steps);
    expect(finish.state.phase).toBe('defeat');
  });

  it('tracks the drawn stone through hand changes and only pays for its first placement', () => {
    const g = table();
    g.relics.push('the-retort');
    const s = placeStone(g, 0, 3).state;
    const paid = placeStone(s, 0, 8).state;
    expect(paid.actions).toBe(s.actions - 1);
    expect(paid.hand).toEqual(s.hand.slice(1));
    expect(paid.bag).toEqual(s.bag);
    const free = placeStone(paid, paid.hand.length - 1, 9).state;
    expect(free.actions).toBe(paid.actions);
    expect(free.memory.compassStone).toBeUndefined();
    const back = retortStone(free, 9).state;
    const slot = back.hand.findIndex(stone => stone.id === s.memory.compassStone);
    expect(slot).toBeGreaterThanOrEqual(0);
    expect(placeStone(back, slot, 7).state.actions).toBe(back.actions - 1);
  });

  it('draws after The Circlet in board order when one wild corner completes two sides', () => {
    const g = table([0, 1, 3, 4, 5, 6]);
    g.relics.push('the-circlet');
    g.board[0]!.color = g.board[1]!.color = 'blue';
    g.hand[0].color = 'prismatic';
    const result = placeStone(g, 0, 2);
    expect(result.circlet).toEqual({ color: 'blue', drawn: true });
    expect(result.compass).toEqual({ color: 'red', drawn: true });
    expect(result.state.hand.slice(-2)).toEqual([g.bag[1], g.bag[2]]);
    expect(result.state.memory.compassStone).toBe(g.bag[2].id);
    expect(result.state.bag).toEqual([g.bag[3]]);
  });

  it('counts full sides of one ring on every board', () => {
    for (const board of BOARD_IDS) {
      const geo = boardOf(board);
      for (const [a, b, c] of geo.rings) {
        const g = table([...geo.mills[a], ...geo.mills[c]], board);
        expect(placeStone(g, 0, geo.mills[b][1]).compass).toEqual({ color: 'red', drawn: true });
      }
    }
    const separate = table([0, 1, 2, 4, 5, 6, 8, 9]);
    expect(placeStone(separate, 0, 10).compass).toBeUndefined();
    const seat = table();
    seat.board[1] = null;
    seat.relics.push('the-empty-seat');
    expect(placeStone(seat, 0, 3).compass).toBeUndefined();
  });

  it('spends its use even on a slide with no matching stone left', () => {
    const g = table();
    g.board[11] = stone({ id: 'east' });
    g.bag = g.bag.slice(0, 2);
    const result = moveStone(g, 11, 3);
    expect(result.compass).toEqual({ color: 'red', drawn: false });
    expect(result.state.memory.compassStone).toBeUndefined();
    expect(relicReady(result.state, id)).toBe(false);
    const broken = moveStone(result.state, 3, 11).state;
    expect(moveStone(broken, 11, 3).compass).toBeUndefined();
  });

  it('respects suppression, keeps earned placements under The Closed Eye and resets each Measure', () => {
    const g = table();
    const hollow = editMeasure(g, m => ({ ...m, omens: ['hollow'] }));
    expect(placeStone(hollow, 0, 3).compass).toBeUndefined();
    const closed = editMeasure(g, m => ({ ...m, omens: ['closed-eye'] }));
    const s = placeStone(closed, 0, 3).state;
    expect(activeRelics(s)).not.toContain(id);
    expect(placeStone(s, s.hand.length - 1, 7).motion?.compass).toBe(true);
    const fresh = restartRound(s);
    expect(fresh.memory.compassStone).toBeUndefined();
    expect(relicReady(fresh, id)).toBe(true);
  });
});
