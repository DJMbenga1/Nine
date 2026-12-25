import { describe, expect, it } from 'vitest';
import { RELIC_DEFS } from '../src/game/defs';
import {
  allStones, buyRelic, buyService, createRun, editMeasure, KEEPSAKES, leaveShop,
  moveReach, moveStone, moveTargets, placeStone, previewMove, setTarget,
} from '../src/game/game';
import type { RelicId } from '../src/game/types';
import { thirtyMarks } from '../src/relictray';
import { stone } from './helpers';

const sandals = 'the-winged-sandals';

/** Six plain red stones in all, including the ones already on the board. */
function table(points: number[], ...extra: RelicId[]) {
  const s = createRun(14, { keepsakes: false, challenges: false });
  s.relics = [sandals, ...extra];
  s.auspices = [];
  s.hand = Array.from({ length: 6 - points.length }, (_, i) => stone({ id: 'h' + i }));
  s.bag = [];
  for (const pos of points) s.board[pos] = stone({ id: 'p' + pos });
  return setTarget(s, 999999);
}

describe('The Winged Sandals', () => {
  it('is a rare Workshop relic that wakes on the cull from seven to six', () => {
    expect(RELIC_DEFS[sandals].rarity).toBe('rare');
    expect(KEEPSAKES).not.toContain(sandals);
    const s = table([0, 1, 6]);
    s.relics = [];
    s.bag.push(stone({ id: 'seventh' }));
    const shop = setTarget(s, 0);
    shop.money = 50;
    shop.shop!.relics[0] = { id: sandals, sold: false };
    const bought = buyRelic(shop, 0).state;
    expect(bought.relics).toContain(sandals);
    const culled = buyService(bought, 0, 'seventh', null);
    expect(culled.ok).toBe(true);
    const next = leaveShop(culled.state);
    expect(allStones(next)).toHaveLength(6);
    expect(thirtyMarks(next)[sandals]?.state).toBe('ready');
    expect(moveTargets(placeStone(next, 0, 0).state, 0)).toContain(19);
  });

  it('counts the full collection, including discarded stones and ashes, but excludes ghosts', () => {
    const s = table([0, 1, 6]);
    s.board[3] = stone({ id: 'ghost', spectral: true });
    expect(moveTargets(s, 0)).toContain(19);
    for (const zone of ['bag', 'hand', 'discard', 'ashes'] as const) {
      const added = { ...s, [zone]: [...s[zone], stone({ id: 'seventh' })] };
      expect(thirtyMarks(added)[sandals]?.figure).toBe('7');
      expect(moveTargets(added, 0)).not.toContain(19);
      expect(previewMove(added, 0, 19)).toBeNull();
      expect(moveStone(added, 0, 19).ok).toBe(false);
    }
  });

  it('flies repeatedly for one action each, doubling even a Restoration and preserving The Ferryman', () => {
    let s = table([0, 1, 6, 12], 'ferryman', 'small-fortune');
    for (const [from, to] of [[12, 2], [2, 7], [7, 2]]) {
      const result = moveStone(s, from, to);
      expect(result.motion?.flying).toBe(true);
      expect(result.state.actions).toBe(s.actions - 1);
      expect(result.state.memory.crossingSpent).toBeFalsy();
      expect(result.score).toEqual(previewMove(s, from, to));
      expect(result.score!.mills[0].factor).toBe(4);
      expect(result.score!.mills[0].reformed).toBe(from === 7);
      expect(result.score!.relics).toContain(sandals);
      s = result.state;
    }
  });

  it('doubles every direct mill of a Double and stacks copies, without doubling a replay', () => {
    const s = table([1, 2, 6, 7, 12], sandals);
    const result = moveStone(s, 12, 0);
    expect(result.score).toEqual(previewMove(s, 12, 0));
    expect(result.score!.mills.map(m => m.factor)).toEqual([4, 4]);

    const replay = table([0, 1, 4, 5, 6, 12], 'the-opposition');
    for (const pos of [4, 5, 6]) replay.board[pos]!.color = 'blue';
    replay.completedMills = [2];
    replay.scoredLines = [2];
    const score = moveStone(replay, 12, 2).score!;
    expect(score.mills[0].factor).toBe(2);
    expect(score.opposition?.[0].factor).toBe(1);
  });

  it('leaves neighboring slides, swaps and placements alone', () => {
    const s = table([0, 1, 3]);
    const slide = moveStone(s, 3, 2);
    expect(slide.motion?.flying).toBeFalsy();
    expect(slide.score!.mills[0].factor).toBe(1);
    expect(placeStone(s, 0, 2).score!.mills[0].factor).toBe(1);
    expect(moveStone(s, 0, 3).ok).toBe(false);
    s.board[0]!.intrinsic = 'trickster';
    expect(moveStone(s, 0, 3).ok).toBe(false);
    const swap = moveStone(s, 0, 1);
    expect(swap.ok).toBe(true);
    expect(swap.motion?.flying).toBeFalsy();
  });

  it('counts a distant move even when a glide could reach it and The Undertow pays for it', () => {
    const s = table([0, 3, 4], 'the-undertow');
    s.board[0]!.intrinsic = 'void';
    s.memory.freeSlides = 1;
    const result = moveStone(s, 0, 2);
    expect(result.motion?.flying).toBe(true);
    expect(result.state.actions).toBe(s.actions);
    expect(result.state.memory.freeSlides).toBe(0);
    expect(result.score).toEqual(previewMove(s, 0, 2));
    expect(result.score!.mills[0].factor).toBe(2);
  });

  it('still obeys point restrictions and movement bans', () => {
    const s = editMeasure(table([0, 1, 6]), m => ({
      ...m, sealed: [12], bound: [1], locked: [{ pos: 19, color: 'blue' }],
    }));
    expect(moveReach(s, 0)).toContain(19);
    expect(moveTargets(s, 0)).not.toContain(19);
    for (const [from, to] of [[0, 12], [0, 19], [1, 12], [1, 15]]) {
      expect(previewMove(s, from, to)).toBeNull();
      expect(moveStone(s, from, to).ok).toBe(false);
    }
    for (const omen of ['unchanging', 'hollow'] as const) {
      const silenced = editMeasure(s, m => ({ ...m, omens: [omen] }));
      expect(thirtyMarks(silenced)[sandals]?.state).not.toBe('ready');
      expect(moveTargets(silenced, 0)).not.toContain(16);
      expect(moveStone(silenced, 0, 16).ok).toBe(false);
    }
  });

  it('keeps passive flight under The Closed Eye once the multiplier has fired', () => {
    const s = editMeasure(table([0, 1, 6, 12]), m => ({ ...m, omens: ['closed-eye'] }));
    const first = moveStone(s, 12, 2);
    expect(first.score!.mills[0].factor).toBe(2);
    const second = moveStone(first.state, 2, 7);
    expect(second.motion?.flying).toBe(true);
    expect(second.score!.mills[0].factor).toBe(1);
  });
});
