import { describe, expect, it } from 'vitest';
import { ENGRAVING_DEFS } from '../src/game/defs';
import {
  allStones, copySources, createRun, editMeasure, grantEngraving, moveStone, moveTargets,
  placeStone, previewMove, previewPlace, pullTargets, reflectionsOn, reversalSteps, setTarget, springTargets,
} from '../src/game/game';
import type { EngravingId, GameState } from '../src/game/types';
import { reckon, totalOf } from '../src/reckoning';
import { asOrdinary, stone } from './helpers';

function setup(id: EngravingId, from = 1) {
  const run = asOrdinary(createRun(17, { challenges: false, keepsakes: false }));
  const game = grantEngraving(setTarget(run, 1000000), from, id);
  game.relics = ['haunted-ground'];
  game.auspices = [];
  game.hand[0] = stone({ id: game.hand[0].id });
  game.board[from] = stone({
    id: 'p', intrinsic: 'phantom', rarity: 'legendary', baseValue: 30,
    type: 'sapphire', enhancements: ['golden'],
  });
  game.board[from === 1 ? 0 : 6] = stone({ id: 'a' });
  return game;
}

function slide(game: GameState, from = 1, to = 2) {
  const result = moveStone(game, from, to);
  expect(result.ok).toBe(true);
  expect(result.score).toEqual(previewMove(game, from, to));
  expect(totalOf(reckon(result))).toBe(BigInt(result.score!.exact));
  expect(allStones(result.state).some(s => s.spectral)).toBe(false);
  return result;
}

function finish(game: GameState, to: number) {
  const result = placeStone(game, 0, to);
  expect(result.ok).toBe(true);
  expect(result.score).toEqual(previewPlace(game, 0, to));
  expect(totalOf(reckon(result))).toBe(BigInt(result.score!.exact));
  return result;
}

const ghost = 'ghost-p-1';

// Include retired engravings that can still be found in saved attempts.
describe('inscribed Phantom ghosts on engraved points', () => {
  it.each(Object.keys(ENGRAVING_DEFS) as EngravingId[])('%s', id => {
    let game = setup(id);
    if (id === 'sanctuary') {
      Object.assign(game.board[1]!, { color: 'blue', type: 'prism', enhancements: ['golden', 'onyx'] });
      game = editMeasure(game, m => ({ ...m, omens: ['erasure', 'alchemists-folly', 'eclipse'] }));
      const waiting = slide(game, 1, 9).state;
      const score = finish(waiting, 2).score!;
      expect(score.mills[0].parts.find(p => p.stoneId === ghost)?.amount).toBe(90);
      expect(score.money).toContainEqual(expect.objectContaining({ stoneId: ghost, amount: 1 }));
      for (const off of [
        editMeasure(waiting, m => ({ ...m, dormant: [1] })),
        editMeasure(waiting, m => ({ ...m, omens: [...m.omens, 'unwritten'] })),
      ]) expect(previewPlace(off, 0, 2)?.mills).toHaveLength(0);
      return;
    }
    if (id === 'conductor' || id === 'amplifying-seal' || id === 'convergence') {
      game = setup(id, 0);
      game.board[0]!.enhancements = ['amethyst'];
      game.board[1] = stone({ id: 'middle' });
      const waiting = slide(game, 0, 7).state;
      const score = finish(waiting, 2).score!;
      expect(score.resonance[0]).toMatchObject({
        amethyst: true, retention: id === 'conductor' ? 130 : 100, seal: id === 'amplifying-seal',
      });
      if (id === 'convergence') expect(score.mills[0].parts.find(p => p.position === 0)?.amount).toBe(105);
      return;
    }
    if (id === 'aqueduct' || id === 'bell') {
      game.board[8] = stone({ id: 'b' });
      game.board[9] = stone({ id: 'c' });
      game.board[1]!.enhancements = ['topaz'];
      if (id === 'aqueduct') {
        game.engravings[9] = [id];
        game.aqueducts = [[1, 9]];
        const result = finish(slide(game).state, 10);
        expect(result.score!.resonance[0].aqueduct).toBe(true);
        expect(result.score!.money).toContainEqual(expect.objectContaining({ stoneId: ghost, amount: 2 }));
      } else {
        const ready = finish(game, 10).state;
        const score = slide(ready).score!;
        expect(score.resonance[0]).toMatchObject({ bell: true, points: score.mills[0].total });
      }
      return;
    }
    if (id === 'crossroads' || id === 'wormhole') {
      if (id === 'wormhole') {
        game.engravings[13] = [id];
        game.wormholes = [[1, 13]];
      }
      const waiting = slide(game, 1, 13).state;
      expect(moveTargets(waiting, 1)).toEqual([]);
      expect(finish(waiting, 2).score!.mills[0].parts.find(p => p.stoneId === ghost)?.amount).toBe(55);
      return;
    }
    if (id === 'anchor' || id === 'whirlpool' || id === 'prismatic') {
      if (id !== 'anchor') game.board[1]!.color = 'blue';
      game.memory.tenure[1] = 5;
      const waiting = slide(game, 1, 9).state;
      if (id === 'whirlpool') {
        expect(pullTargets(waiting)).toEqual([]);
        return;
      }
      const result = finish(waiting, 2);
      const part = result.score!.mills[0].parts.find(p => p.stoneId === ghost)!;
      if (id === 'anchor') {
        expect(part.amount).toBe(65);
        expect(setTarget(result.state, 0).anchored ?? []).not.toContain(ghost);
      } else expect(part.amount).toBe(165);
      return;
    }

    if (id === 'palimpsest') game.scoredLines = [0];
    if (id === 'discovery') game.firstMillScored = true;
    if (id === 'reservoir') game.memory.reservoir[1] = 2;
    if (id === 'chromatic-seal') game.memory.seal[1] = 'blue';
    if (id === 'crucible') game.engravings[1].push('echo');
    if (id === 'looking-glass') game.board[5] = stone({ id: 'opposite', color: 'blue' });
    if (id === 'orchard') game.board[0]!.color = game.board[1]!.color = 'green';
    const result = slide(game);
    const score = result.score!;
    const hits = score.mills[0].parts.filter(p => p.stoneId === ghost);
    const amounts: Partial<Record<EngravingId, number>> = {
      empowered: 85, royal: 110, lens: 110, discovery: 75, reservoir: 125,
      'chromatic-seal': 115, keystone: 95, palimpsest: 30,
    };
    const expected = amounts[id] ?? 55;
    const repeats = id === 'echo' || id === 'crucible';
    expect(hits.map(p => p.amount)).toEqual(repeats ? [expected, 55, 55] : [expected]);
    expect(score.money.filter(g => g.stoneId === ghost && g.source === 'Gilded')).toHaveLength(repeats ? 3 : 1);
    const next = result.state;
    switch (id) {
      case 'gilded': expect(score.money).toContainEqual(expect.objectContaining({ source: 'Coffer', amount: 2 })); break;
      case 'discovery': expect(score.money).toContainEqual(expect.objectContaining({ source: 'Discovery', amount: 2 })); break;
      case 'infusion': expect(next.board[1]?.baseValue).toBe(37); break;
      case 'crucible': expect(next.board[1]?.baseValue).toBe(46); break;
      case 'momentum': expect(score.mills[0].factor).toBe(1); break;
      case 'palimpsest': expect(score.mills[0].factor).toBe(2); break;
      case 'forge': expect(next.board.slice(0, 3).map(s => s?.baseValue)).toEqual([10, 30, 30]); break;
      case 'spring': expect(springTargets(next)).toEqual([0, 2]); break;
      case 'doppelganger': expect(copySources(next)).toEqual([0, 2]); break;
      case 'reversal': expect(reversalSteps(next)).toEqual([]); break;
      case 'looking-glass': expect(reflectionsOn(next, next.board)).toEqual([]); break;
      case 'orchard': expect(score.money).toContainEqual(expect.objectContaining({ source: 'The Orchard', amount: 3 })); break;
      case 'pyre': {
        const paid = result.pyre!.sacrifice(0, game.hand[0].id);
        expect(paid.score!.mills[0].total).toBe(3 * score.mills[0].total);
        expect(paid.state.board[1]?.ghostActions).toBe(3);
        break;
      }
    }
  });
});

it('Sanctuary restores Unstable through erasure but cannot prevent the ghost shattering after Echo', () => {
  const game = setup('sanctuary');
  game.engravings[1].push('echo', 'gilded');
  game.board[1]!.type = 'unstable';
  const active = editMeasure(game, m => ({ ...m, omens: ['erasure'] }));
  const result = slide(active);
  const score = result.score!;
  expect(score.mills[0].parts.filter(p => p.stoneId === ghost).map(p => p.amount)).toEqual([210, 210, 210]);
  expect(score.money.filter(g => g.stoneId === ghost).map(g => g.amount)).toEqual([1, 2, 1, 2, 1, 2]);
  expect(score.fadedGhosts).toEqual([ghost]);
  expect(result.state.board[1]).toBeNull();
  expect(result.state.board[2]?.id).toBe('p');
  expect(result.state.ashes).toEqual([]);
});
