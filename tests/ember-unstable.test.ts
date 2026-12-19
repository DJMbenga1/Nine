import { describe, expect, it } from 'vitest';
import { enhancementsOf } from '../src/game/defs';
import { allStones, buyStone, createRun, editMeasure, grantRelic, leaveShop, placeStone, previewPlace, setTarget } from '../src/game/game';
import type { RelicId } from '../src/game/types';
import { reckon, totalOf } from '../src/reckoning';
import { arrange, asOrdinary } from './helpers';

// Place the Ember at 1 to complete 0–1–2. Point 9 is adjacent, outside the mill.
function setup(...relics: RelicId[]) {
  const game = asOrdinary(createRun(137, { challenges: false, keepsakes: false }));
  const [left, ember, right, near] = allStones(game);
  for (const stone of [left, ember, right]) Object.assign(stone, { color: 'red', baseValue: 10 });
  Object.assign(ember, { intrinsic: 'ember', type: 'unstable', enhancements: ['unstable'] });
  near.color = 'blue';
  return arrange(game, { board: { 0: left.id, 2: right.id, 9: near.id }, hand: [ember.id], relics, target: 999999 });
}

describe('Ember with Unstable', () => {
  it('multiplies each burn, stacks Echo and Collector repeats, and settles each physical stone once', () => {
    const game = setup('the-collectors-eye', 'the-collectors-eye', 'bellows', 'bellows', 'furnace', 'furnace');
    game.engravings[1] = ['echo', 'echo'];
    const id = game.hand[0].id;
    const near = game.board[9]!;
    near.intrinsic = 'ember';
    const preview = previewPlace(game, 0, 1);
    const result = placeStone(game, 0, 1);
    const score = result.score!;
    expect(score).toEqual(preview);
    // Original, two Echoes and two Collector repeats. Each plays three times at ×49.
    const parts = score.mills[0].parts.filter(p => p.stoneId === id);
    expect(parts.map(p => p.amount)).toEqual(Array(15).fill(490));
    expect(totalOf(reckon(result))).toBe(BigInt(score.exact));
    expect(score.burnt).toEqual([id]);
    expect(score.shattered).toEqual([id]);
    expect(result.state.ashes).toEqual([]);
    expect(result.state.board[9]).toEqual(near);
    expect(result.state.relicGrowth?.bellows).toBe(24);
    expect([0, 2].map(pos => result.state.board[pos]?.baseValue)).toEqual([20, 20]);
    const next = leaveShop(setTarget(result.state, 0));
    expect(allStones(next).map(s => s.id).sort()).toEqual(allStones(game).map(s => s.id).filter(other => other !== id).sort());
  });

  it('protects both lines of a Double and spends duplicated Echo only on the first', () => {
    const game = setup('bellows');
    game.board[9]!.color = 'red';
    game.board[17] = { ...game.bag.shift()!, color: 'red' };
    game.engravings[1] = ['echo', 'echo'];
    const result = placeStone(game, 0, 1);
    const score = result.score!;
    const hits = score.mills.map(m => m.parts.filter(p => p.position === 1));
    expect(hits.map(parts => parts.length)).toEqual([9, 0]);
    expect(hits.flat().every(p => p.amount === 490)).toBe(true);
    expect(result.state.relicGrowth?.bellows).toBe(12);
    expect(score.removed).toEqual([game.hand[0].id]);
  });

  it('shares the strongest Unstable multiplier through The Chymical Wedding without sharing the shatter', () => {
    const game = setup('the-alchemical-marriage');
    game.board[0]!.intrinsic = 'gold';
    const result = placeStone(game, 0, 1);
    const score = result.score!;
    expect(score.mills[0].parts.map(p => p.amount)).toEqual(Array(5).fill(490));
    expect(score.mills[0].parts[0].notes).toContain('Unstable ×49 (The Chymical Wedding)');
    expect(score.removed).toEqual([game.hand[0].id]);
    expect(result.state.board[0]?.type).toBe('ordinary');
    expect(result.state.board[2]?.type).toBe('ordinary');
  });

  it('applies a borrowed stack to all three Ember scores without shattering its neighbors', () => {
    const game = setup('the-alchemical-marriage');
    Object.assign(game.board[0]!, { intrinsic: 'gold', type: 'unstable', enhancements: ['unstable'] });
    Object.assign(game.hand[0], { type: 'ordinary', enhancements: [] });
    const result = placeStone(game, 0, 1);
    const score = result.score!;
    expect(score.mills[0].parts.filter(p => p.position === 1).map(p => p.amount)).toEqual([490, 490, 490]);
    expect(score.shattered).toEqual([game.board[0]!.id]);
    expect(score.burnt).toEqual([game.hand[0].id]);
    expect(result.state.board[9]?.id).toBe(game.board[9]!.id);
  });

  it('destroys the Ember without spending The Rekindling or losing burn triggers', () => {
    const game = setup('second-life', 'second-life', 'bellows', 'furnace');
    game.engravings[1] = ['echo', 'echo'];
    const result = placeStone(game, 0, 1);
    const id = game.hand[0].id;
    expect(result.score?.returned).toEqual([]);
    expect(result.score?.aftermath.secondLife).toBe(0);
    expect(result.score?.burnt).toEqual([id]);
    expect(allStones(result.state).some(s => s.id === id)).toBe(false);
    expect(result.state.ashes).toEqual([]);
    expect(result.state.relicGrowth?.bellows).toBe(12);
    expect(result.state.board[0]?.baseValue).toBe(15);
  });

  it('permanently removes an Unstable Ember even on Sanctuary', () => {
    const game = setup('second-life', 'bellows');
    game.engravings[1] = ['sanctuary'];
    const result = placeStone(game, 0, 1);
    expect(result.score?.spared).toEqual([]);
    expect(result.score?.aftermath.secondLife).toBe(0);
    expect(result.state.board[1]).toBeNull();
    expect(result.score?.removed).toEqual([game.hand[0].id]);
    expect(result.state.relicGrowth?.bellows).toBe(12);
  });

  it.each([
    ['extinguished', [490], true, true],
    ['erasure', [10, 10, 10], true, false],
    ['black-sun', [490], false, true],
    ['eclipse', [10, 10, 10], true, true],
  ] as const)('resolves the two effects independently under %s', (omen, expected, burns, shatters) => {
    const game = editMeasure(setup(), m => ({ ...m, omens: [omen] }));
    const score = placeStone(game, 0, 1).score!;
    expect(score.mills[0].parts.filter(p => p.position === 1).map(p => p.amount)).toEqual(expected);
    expect(score.burnt ?? []).toEqual(burns ? [game.hand[0].id] : []);
    expect(score.shattered ?? []).toEqual(shatters ? [game.hand[0].id] : []);
  });

  it('keeps duplicated Workshop cuts on both Second Creation twins and resolves both burns independently', () => {
    const shop = setTarget(setup('multiplication', 'multiplication'), 0);
    shop.money = 20;
    shop.shop!.stones = [{ type: 'unstable', sold: false }];
    const ember = shop.bag.find(s => s.intrinsic === 'ember')!;
    ember.type = 'ordinary';
    ember.enhancements = [];
    const cut = buyStone(shop, 0, ember.id).state;
    expect(cut.money).toBe(15);
    const doubled = leaveShop(grantRelic(cut, 'second-creation'));
    const twins = allStones(doubled).filter(s => s.intrinsic === 'ember');
    expect(twins).toHaveLength(2);
    for (const twin of twins) expect(enhancementsOf(twin)).toEqual(Array(3).fill('unstable'));
    const third = allStones(doubled).find(s => s.intrinsic !== 'ember')!;
    third.color = 'red';
    const game = arrange(doubled, { board: { 0: twins[0].id, 2: third.id }, hand: [twins[1].id], target: 999999, relics: ['bellows'] });
    const result = placeStone(game, 0, 1);
    const score = result.score!;
    for (const twin of twins) {
      expect(score.mills[0].parts.filter(p => p.stoneId === twin.id).map(p => p.amount)).toEqual(Array(3).fill(3430));
    }
    expect(score.shattered?.slice().sort()).toEqual(twins.map(s => s.id).sort());
    expect(result.state.ashes).toEqual([]);
    for (const twin of twins) expect(allStones(result.state).some(s => s.id === twin.id)).toBe(false);
    expect(result.state.relicGrowth?.bellows).toBe(24);
  });
});
