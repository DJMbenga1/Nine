import { describe, expect, it } from 'vitest';
import { RELIC_DEFS } from '../src/game/defs';
import { buyService, createRun, discardStone, leaveShop, moveStone, moveTargets, placeStone, previewPlace, setTarget, temporaryWilds } from '../src/game/game';
import type { Color, GameState, RelicId } from '../src/game/types';
import { evaluateTransition } from '../src/game/scoring';
import { asOrdinary, stone } from './helpers';

function run(...relics: RelicId[]): GameState {
  const state = asOrdinary(createRun(101, { keepsakes: false, challenges: false }));
  return { ...state, relics, auspices: [], target: 99999, targetExact: '99999' };
}

function setup(color: Color, ...relics: RelicId[]) {
  const state = run(...relics);
  for (const pos of [0, 1]) state.board[pos] = stone({ id: 'p' + pos, color });
  state.hand[0] = { ...state.hand[0], color };
  return state;
}

describe('the expanded relic pool', () => {
  it('previews the seeded wager alongside position, income and growth effects', () => {
    const state = setup('red', 'outer-watch', 'chalk', 'pilgrim', 'gambler', 'corner-shop', 'first-light');
    const result = placeStone(state, 0, 2);
    expect(result.score).toEqual(previewPlace(state, 0, 2));
    expect([116, 348]).toContain(result.score?.points);
    expect(result.state.money).toBe(state.money + 4);
    expect(result.state.relicGrowth?.pilgrim).toBe(6);
  });

  it('rolls Cardano\'s Dice\'s ×3 about one time in three, the same way every time', () => {
    const roll = (rollSeed: number) => evaluateTransition({
      board: [stone({ id: 'a' }), stone({ id: 'b' }), stone({ id: 'c' }), ...Array(21).fill(null)],
      previousCompleted: [], scoredLines: [], relics: ['gambler'], millUpgrade: 0, firstMillScored: true,
      action: 'place', movedStoneId: null, rollSeed,
    }).mills[0]?.factor;
    const rolls = Array.from({ length: 600 }, (_, seed) => roll(seed + 1));
    expect(new Set(rolls)).toEqual(new Set([1, 3]));
    const triples = rolls.filter((factor) => factor === 3).length / rolls.length;
    expect(triples).toBeGreaterThan(0.27);
    expect(triples).toBeLessThan(0.4);
    expect(rolls.map((_, seed) => roll(seed + 1))).toEqual(rolls);
  });

  it('spends a jump only on a special slide and never uses Wheels as a passage', () => {
    const state = setup('blue', 'springboard');
    expect(moveTargets(state, 0)).toContain(2);
    const after = moveStone(state, 0, 2).state;
    expect(moveTargets(after, 2)).not.toContain(0);
    const rotate = setup('red', 'revolving-door');
    expect(moveTargets(rotate, 0)).not.toContain(4);
    expect(moveStone(rotate, 0, 4).ok).toBe(false);
  });

  it('only paints and improves the first replacement', () => {
    const state = run('painter', 'foundling');
    state.hand[0].color = 'red';
    state.bag[0].color = 'blue';
    const after = discardStone(state, 0).state;
    expect(after.hand[0]).toMatchObject({ color: 'red', baseValue: 22 });
    expect(discardStone(after, 0).state.hand[0].baseValue).toBe(10);
  });

  it('carries a free cull into the next deal exactly once', () => {
    const shop = setTarget(run('devils-contract', 'offering', 'satchel'), 0);
    const index = shop.shop!.services.findIndex(s => s.id === 'cull');
    const cut = buyService(shop, index, shop.bag[0].id, null);
    expect(cut.ok).toBe(true);
    expect(cut.state.money).toBe(shop.money);
    const next = leaveShop(cut.state);
    expect(next.hand).toHaveLength(5);
    expect(next.actions).toBe(leaveShop(shop).actions + 3);
    expect(next.shop).toBeNull();
    expect(leaveShop(setTarget(next, 0)).actions).toBe(leaveShop(setTarget(leaveShop(shop), 0)).actions);
  });

  it('treats the chosen color as wild on the board', () => {
    const state = setup('red', 'colorblind');
    state.memory.wildColor = 'green';
    state.hand[0].color = 'green';
    expect(temporaryWilds(state)).toContain(state.hand[0].id);
    expect(placeStone(state, 0, 2).score?.points).toBe(30);
  });

  it('grants a rare relic before the third Workshop', () => {
    const state = run('smuggler');
    state.round = 3;
    const kept = setTarget(state, 0);
    expect(kept.relics).toHaveLength(2);
    expect(RELIC_DEFS[kept.relics[1]].rarity).toBe('rare');
  });
});
