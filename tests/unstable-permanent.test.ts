import { describe, expect, it } from 'vitest';
import {
  allStones, continueEndless, createRun, grantRelic, leaveShop, placeStone, previewPlace, restartRound,
} from '../src/game/game';
import type { RelicId } from '../src/game/types';
import { reckon, totalOf } from '../src/reckoning';
import { arrange, asOrdinary } from './helpers';

describe('Unstable lasts one scoring action', () => {
  it('keeps the 1,134,800-point Double Mill, then loses the Pearl and both its inscriptions', () => {
    const rack: RelicId[] = ['the-collector', 'crossroads', 'crossroads', 'counterweight', 'double-or-nothing',
      'the-menagerie', 'the-unremarkable', 'philosophers-cabinet', 'the-single-cut'];
    const start = asOrdinary(createRun(1, { keepsakes: false, challenges: false, degree: 4, instrument: 'automaton' }));
    const game = rack.reduce((state, id) => grantRelic(state, id), start);
    const [pearl, a, b, c, d, other] = allStones(game);
    for (const stone of [pearl, a, b, c, d]) stone.color = 'green';
    Object.assign(pearl, { intrinsic: 'ruby', baseValue: 140, type: 'unstable', enhancements: ['crown'] });
    b.intrinsic = 'gold';
    other.intrinsic = 'trickster';
    const ready = arrange(game, {
      board: { 1: a.id, 2: b.id, 6: c.id, 7: d.id }, hand: [pearl.id], money: 0, target: 4600,
    });
    ready.round = 8;
    ready.mastery.double = 4;
    ready.engravings[0] = ['royal'];
    const preview = previewPlace(ready, 0, 0);
    const result = placeStone(ready, 0, 0);
    const score = result.score!;
    expect(score).toEqual(preview);
    expect(score.mills.map(m => [m.raw, m.factor, m.total])).toEqual([[28368, 36, 1021248], [28388, 4, 113552]]);
    expect(score.points).toBe(1134800);
    expect(score.shattered).toEqual([pearl.id]);
    expect(score.rubyGains).toContainEqual(expect.objectContaining({ stoneId: pearl.id, amount: 100 }));
    const beats = reckon(result);
    expect(totalOf(beats)).toBe(1134800n);
    expect(beats.some(b => b.kind === 'growth' && b.stones.some(s => s.stoneId === pearl.id))).toBe(false);
    expect(result.state.phase).toBe('shop');
    const survivors = allStones(ready).filter(s => s.id !== pearl.id).map(s => s.id).sort();
    for (const state of [result.state, leaveShop(result.state)]) {
      expect(allStones(state).map(s => s.id).sort()).toEqual(survivors);
    }
  });

  it('waits for a score, spares an identical copy, and never returns on restart or Beyond the Ninth', () => {
    const start = asOrdinary(createRun(6, { keepsakes: false, challenges: false }));
    const [host, copy, a, b] = allStones(start);
    for (const stone of [host, copy, a, b]) stone.color = 'red';
    host.type = copy.type = 'unstable';
    const ready = arrange(start, { board: { 1: a.id }, hand: [host.id, b.id], target: 1 });
    ready.round = 9;
    const quiet = placeStone(ready, 0, 0).state;
    expect(quiet.board[0]?.id).toBe(host.id);
    const win = placeStone(quiet, quiet.hand.findIndex(s => s.id === b.id), 2);
    expect(win.state.phase).toBe('victory');
    const restarted = restartRound(placeStone({ ...quiet, target: 99999, targetExact: '99999' },
      quiet.hand.findIndex(s => s.id === b.id), 2).state);
    for (const state of [win.state, leaveShop(continueEndless(win.state)), restarted]) {
      expect(allStones(state).find(s => s.id === host.id)).toBeUndefined();
      expect(allStones(state).find(s => s.id === copy.id)?.type).toBe('unstable');
    }
  });
});
