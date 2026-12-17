import { describe, expect, it } from 'vitest';
import {
  allStones, createRun, editMeasure, grantEngraving, leaveShop, moveStone, placeStone, previewPlace, setTarget,
} from '../src/game/game';
import type { GameState, OrdinaryColor } from '../src/game/types';
import { asOrdinary, stone } from './helpers';

function line(color: OrdinaryColor = 'green') {
  const s = setTarget(asOrdinary(createRun(81, { challenges: false, keepsakes: false })), 999999);
  s.auspices = [];
  s.money = 11;
  s.hand = s.hand.map(({ id }) => stone({ id, color }));
  s.board[0] = stone({ id: 'p0', intrinsic: 'malachite', color, baseValue: 40 });
  s.board[2] = stone({ id: 'p2', color });
  return s;
}
function repeat(s: GameState) {
  return moveStone(moveStone(s, 2, 3).state, 3, 2);
}

describe('Malachite', () => {
  it('leaves the scored mill intact, can defer, and carries only the growth into the next Measure', () => {
    const s = line();
    const before = previewPlace(s, 0, 1);
    const first = placeStone(s, 0, 1);
    expect(first.score).toEqual(before);
    expect(repeat(first.state).investment).toBeDefined();
    const paid = first.investment!.invest(['p0'])!;
    expect(paid.investment).toBeUndefined();
    expect(paid.state.money).toBe(6);
    expect(paid.score?.points).toBe(60);
    expect(paid.state.board[0]?.baseValue).toBe(80);
    expect(first.state.board[0]?.baseValue).toBe(40);
    expect(first.state.money).toBe(11);
    const again = repeat(paid.state);
    expect(again.score!.points - repeat(first.state).score!.points).toBe(40);
    expect(again.investment).toBeUndefined();
    const next = leaveShop(setTarget(paid.state, 0));
    expect(allStones(next).find(x => x.id === 'p0')?.baseValue).toBe(80);
    expect(next.memory.invested).toBeUndefined();
  });

  it('offers a shared stone once on a Double and rejects invalid or unaffordable selections', () => {
    const s = line();
    for (const pos of [9, 17]) s.board[pos] = stone({ id: 'p' + pos, color: 'green' });
    s.hand[0].intrinsic = 'malachite';
    const id = s.hand[0].id;
    expect(placeStone({ ...s, money: 4 }, 0, 1).investment).toBeUndefined();
    const result = placeStone({ ...s, money: 5 }, 0, 1);
    expect(result.score?.mills).toHaveLength(2);
    const offer = result.investment!;
    expect(offer.stones.map(x => x.stone.id)).toEqual(['p0', id]);
    for (const ids of [[], ['p2'], [id, 'p0'], [id, id]]) expect(offer.invest(ids)).toBeNull();
    const paid = offer.invest([id])!;
    expect(paid.state.money).toBe(0);
    expect(paid.state.board[1]?.baseValue).toBe(20);
    expect(paid.state.board[0]?.baseValue).toBe(40);
    expect(placeStone(s, 0, 1).investment!.invest([id, id])).toBeNull();
    expect(placeStone({ ...s, money: 9 }, 0, 1).investment!.invest([id, 'p0'])).toBeNull();
    const both = placeStone({ ...s, money: 10 }, 0, 1).investment!.invest([id, 'p0'])!;
    expect(both.state.money).toBe(0);
    expect(both.state.board.slice(0, 2).map(x => x?.baseValue)).toEqual([80, 20]);
  });

  it('allows a Mirror to invest separately and respects dormant points', () => {
    const s = line();
    s.hand[0].intrinsic = 'mirror';
    const paid = placeStone(s, 0, 1).investment!.invest(['p0', s.hand[0].id])!;
    expect(paid.state.money).toBe(1);
    expect(paid.state.board.slice(0, 3).map(x => x?.baseValue)).toEqual([80, 20, 10]);
    expect(paid.state.board[1]?.intrinsic).toBe('mirror');
    const pale = editMeasure(s, m => ({ ...m, omens: ['pale-stone'], pale: 'malachite' }));
    expect(placeStone(pale, 0, 1).investment).toBeUndefined();
    expect(placeStone(editMeasure(line(), m => ({ ...m, dormant: [0] })), 0, 1).investment).toBeUndefined();
  });

  it('uses mill income and the value after Forge, but cannot spend clear rewards early', () => {
    const s = grantEngraving(line(), 0, 'forge');
    s.money = 4;
    s.target = 30;
    const clear = placeStone(s, 0, 1);
    expect(clear.state.phase).toBe('shop');
    expect(clear.investment).toBeUndefined();
    s.relics = ['emerald-ledger'];
    const earned = placeStone(s, 0, 1);
    expect(earned.investment?.money).toBe(5);
    const base = allStones(earned.state).find(x => x.id === 'p0')!.baseValue;
    expect(base).toBe(58);
    const paid = earned.investment!.invest(['p0'])!;
    expect(allStones(paid.state).find(x => x.id === 'p0')?.baseValue).toBe(base * 2);
    expect(paid.state.money).toBe(earned.state.money - 5);
    expect(paid.state.phase).toBe('shop');
  });

  it('keeps a Pyre sacrifice when investing on the same step', () => {
    const s = grantEngraving(line('red'), 1, 'pyre');
    const pyre = placeStone(s, 0, 1).pyre!;
    const offered = pyre.sacrifice(pyre.lines[0].millId, s.hand[1].id);
    const paid = offered.investment!.invest(['p0'])!;
    expect(paid.score?.points).toBe(180);
    expect(paid.state.ashes.map(x => x.id)).toContain(s.hand[1].id);
    expect(paid.state.board[0]?.baseValue).toBe(80);
  });
});
