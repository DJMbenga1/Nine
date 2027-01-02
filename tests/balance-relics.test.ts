import { describe, expect, it } from 'vitest';
import { chooseCopy, createRun, editMeasure, placementTargets, setTarget } from '../src/game/game';
import type { GameState, RelicId } from '../src/game/types';
import { greedyAct, playGreedy, purchases, useRelics } from '../scripts/balance/bots';
import { asOrdinary, stone } from './helpers';

function opening(...relics: RelicId[]): GameState {
  const state = asOrdinary(createRun(81, { challenges: false, keepsakes: false }));
  return { ...state, relics, relicsAcquired: relics, auspices: [], money: 40, target: 100, targetExact: '100' };
}

describe('Balance practitioners', () => {
  it.each([true, false])('plays the last Color Lock with a matching copy available: %s', matching => {
    const s = opening('the-doppelganger');
    s.actions = 1;
    s.hand = [stone({ id: 'hand', color: matching ? 'green' : 'blue' })];
    s.bag = [];
    s.board[0] = stone({ id: 'largest', color: 'red', baseValue: 118 });
    s.board[2] = stone({ id: 'smaller', color: matching ? 'blue' : 'red', baseValue: 33 });
    const locked = editMeasure(chooseCopy(s, 0), m => ({
      ...m, kind: 'omen', omens: ['unchanging'], locked: [{ pos: 1, color: 'blue' }],
      sealed: s.board.map((_, i) => i).slice(3),
    }));
    expect(locked.phase).toBe('playing');
    expect(placementTargets(locked, 0)).toEqual([]);
    const ready = useRelics(locked);
    expect(ready.memory.copyFrom).toBe(matching ? 2 : undefined);
    expect(placementTargets(ready, 0)).toEqual([1]);
    expect(playGreedy(locked)).toMatchObject({ phase: 'defeat', actions: 0 });
  });

  it('saves Chalk for a scoring line and pays no action', () => {
    const s = opening('chalk');
    expect(useRelics(s)).toBe(s);
    s.board[0] = stone({ id: 'a' });
    s.board[2] = stone({ id: 'b' });
    const after = useRelics(s);
    expect(after.score).toBeGreaterThan(0);
    expect(after.actions).toBe(s.actions);
    expect(after.memory.used).toContain('chalk');
    expect(after.board[1]).toBeNull();
  });

  it('selects a visible Needle target independently of the hidden order', () => {
    const s = opening('needle');
    s.board[0] = stone({ id: 'a' });
    s.board[2] = stone({ id: 'b' });
    s.bag = [stone({ id: 'blue', color: 'blue' }), stone({ id: 'z' }), stone({ id: 'c' })];
    for (const bag of [s.bag, [...s.bag].reverse()]) {
      const next = useRelics({ ...s, bag });
      expect(next.bag[0].id).toBe('c');
      expect(next.memory.used).toContain('needle');
      expect(useRelics(next)).toBe(next);
    }
  });

  it('turns the Wheels to finish two radial mills in one move', () => {
    const s = opening('revolving-door');
    for (const pos of [0, 2, 9, 11, 17, 19]) s.board[pos] = stone({ id: 'p' + pos });
    s.hand = [stone({ id: 'blue', color: 'blue' })];
    const act = greedyAct(s);
    expect(act?.motion?.kind).toBe('wheel');
    expect(act?.score?.mills).toHaveLength(2);
    expect(act?.state.actions).toBe(s.actions - 1);
  });

  it('counts all three discards, including the last refund and the first return', () => {
    const s = opening('three-pockets', 'the-kaleidoscope', 'the-censer', 'the-pelican', 'the-curator');
    s.hand = [stone({ id: 'r' }), stone({ id: 'b', color: 'blue', baseValue: 26 }), stone({ id: 'g', color: 'green' })];
    s.bag = s.bag.slice(0, 3); // The Curator offers no choice on the last draw.
    const result = greedyAct(s, true)!;
    expect(result.additionalDiscards).toHaveLength(2);
    expect(result.state.memory.censer).toBe(46 + 3 * 60);
    expect(result.state.actions).toBe(s.actions - 1 + 5);
    expect(result.state.hand.find(x => x.id === 'b')?.baseValue).toBe(52);
    expect(result.state.memory.used).toContain('three-pockets');
  });

  it('respects a Measure that silences relics', () => {
    const s = editMeasure(opening('needle','chalk','revolving-door'), m => ({ ...m, omens: ['hollow'] }));
    s.board[0] = stone({ id: 'a' });
    s.board[2] = stone({ id: 'b' });
    expect(useRelics(s)).toBe(s);
    expect(greedyAct(s)?.motion?.kind).not.toBe('wheel');
  });

  it('targets a favored color without changing the Workshop stock', () => {
    const s = setTarget(opening(), 0);
    const shop = { ...s.shop!, stones: [{ type: 'ruby' as const, sold: false }] };
    const before = { ...s, shop };
    const offer = purchases(before, 'green').find(x => x.kind === 'inscription')!;
    const next = offer.buy(before);
    expect(next.ok).toBe(true);
    expect(next.state.bag.find(x => x.type === 'ruby')?.color).toBe('green');
    expect(before.shop.stones[0].sold).toBe(false);
  });
});
