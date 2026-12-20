import { describe, expect, it } from 'vitest';
import { emptyBoard } from '../src/game/board';
import { completionsOf } from '../src/game/mastery';
import { suppressionOf } from '../src/game/omens';
import { evaluateTransition, type ScoreQuery } from '../src/game/scoring';
import type { ActionScore, IntrinsicId } from '../src/game/types';
import { allStones, createRun, placeStone, previewPlace } from '../src/game/game';
import { contributions } from '../src/keeperBook';
import { reckon, totalOf } from '../src/reckoning';
import { arrange, asOrdinary, stone } from './helpers';

const ring = [0, 1, 2, 3, 4, 5, 6, 7];

function play(points: number[], previousCompleted: number[], natures: Record<number, IntrinsicId>, patch: Partial<ScoreQuery> = {}) {
  const board = emptyBoard();
  for (const p of points) board[p] = stone({ id: String(p), intrinsic: natures[p] ?? 'stone' });
  return evaluateTransition({
    board, previousCompleted, scoredLines: previousCompleted, action: 'place', relics: [],
    movedStoneId: null, firstMillScored: true, millUpgrade: 0, ...patch,
  });
}

function counts(score: ActionScore, points: number[]) {
  const parts = score.mills.flatMap(m => m.parts);
  return points.map(pos => parts.filter(p => p.position === pos).length);
}

describe('formation stones', () => {
  it.each([
    { points: [0, 1, 2, 3, 4], before: [0], id: 'linked' },
    { points: [0, 1, 2, 3, 4], before: [], id: 'double' },
    { points: [0, 1, 2, 4, 5, 6], before: [0], id: 'reflection' },
    { points: [6, 7, 0, 22, 23, 16, 15], before: [3, 11], id: 'bridge' },
    { points: ring, before: [0, 1, 2], id: 'perfect-ring' },
    { points: ring, before: [1, 2], id: 'perfect-ring' },
  ])('one Eternal at any point in $id repeats every other stone once', ({ points, before, id }) => {
    for (const pos of points) {
      const scored = play(points, before, { [pos]: 'eternal' });
      expect(completionsOf(scored)).toEqual([{ id, count: 1 }]);
      expect(counts(scored, points)).toEqual(points.map(p => p === pos ? 1 : 2));
    }
  });

  it('keeps Double Mill relics off a Perfect Ring completed at a corner', () => {
    const plain = play(ring, [1, 2], {});
    expect(plain.double).toBe(false);
    for (const relic of ['twin-crown', 'crossroads', 'harmonic-crown'] as const) {
      const score = play(ring, [1, 2], {}, { relics: [relic] });
      expect.soft(score.points, relic).toBe(plain.points);
      expect.soft(score.relics).not.toContain(relic);
      expect.soft(counts(score, ring)).toEqual(ring.map(() => 1));
      expect.soft(score.resonance).toEqual(plain.resonance);
    }
  });

  it('uses the ordinary Empowered bonus and no Sovereign multiplier on a ring corner', () => {
    const board = emptyBoard();
    for (const p of ring) board[p] = stone({ id: String(p), type: p === 0 ? 'crown' : 'ordinary' });
    const score = play([], [1, 2], {}, { board, engravings: [['empowered']] });
    const corner = score.mills.flatMap(m => m.parts).filter(part => part.position === 0);
    expect(corner.map(part => part.amount)).toEqual([40]);
  });

  it('limits Double Mill relics to the remaining arm when Reflection claims the other', () => {
    const result = play([0, 1, 2, 4, 5, 6, 7], [2], {}, { relics: ['twin-crown', 'crossroads'] });
    const [reflection, double] = result.mills;
    expect([reflection.formation, double.formation]).toEqual(['reflection', 'double']);
    expect(reflection.joins).toEqual([2]);
    expect(double.joins).toBeUndefined();
    expect(reflection.multipliers.some(m => m.relic === 'twin-crown')).toBe(false);
    expect(double.multipliers.some(m => m.relic === 'twin-crown')).toBe(true);
    expect([reflection, double].map(m => m.parts.filter(p => p.notes.includes('The Twin Roads')).length)).toEqual([0, 1]);
  });

  it('counts eight ring stones and seven repeats, then sends one pulse from the closing line', () => {
    const result = play(ring, [0, 1, 2], { 2: 'eternal' });
    expect(result.mills.map(m => m.total)).toEqual([150]);
    expect(result.resonance.map(r => r.points).sort((a, b) => a - b)).toEqual([37, 75, 75]);
    expect(result.points).toBe(1337);
  });

  it('scores every ring stone when The Narrow Door allows only one closing line', () => {
    const result = play(ring, [1, 2], { 3: 'eternal' }, { challenge: { suppression: suppressionOf(['division']) } });
    expect(result.mills).toHaveLength(1);
    expect(counts(result, ring)).toEqual(ring.map(p => p === 3 ? 1 : 2));
    expect(completionsOf(result)).toEqual([{ id: 'perfect-ring', count: 1 }]);
  });

  it('previews and settles older stones, growth, money and investment exactly once', () => {
    const run = asOrdinary(createRun(113, { challenges: false, keepsakes: false }));
    const stones = allStones(run);
    for (const stone of stones) stone.color = 'red';
    stones[1].intrinsic = 'gold';
    stones[2].intrinsic = 'eternal';
    stones[3].intrinsic = 'ruby';
    stones[4].intrinsic = 'malachite';
    const state = arrange(run, {
      board: Object.fromEntries(ring.slice(0, 7).map(p => [p, stones[p].id])),
      hand: [stones[7].id], scoredLines: [0, 1, 2], money: 10, target: 99999, relics: [],
    });
    const preview = previewPlace(state, 0, 7);
    const result = placeStone(state, 0, 7);
    expect(result.score).toEqual(preview);
    expect(totalOf(reckon(result))).toBe(BigInt(result.score!.exact!));
    expect(result.practice?.map(g => g.id)).toEqual(['perfect-ring']);
    expect(result.state.money).toBe(12);
    expect(result.state.board[3]?.baseValue).toBe(stones[3].baseValue + 20);
    expect(result.investment?.stones.map(s => s.stone.id)).toEqual([stones[4].id]);
  });

  it('banks Jasper once for an older ring stone even at a corner repeated by Eternal', () => {
    const run = asOrdinary(createRun(114, { challenges: false, keepsakes: false }));
    const stones = allStones(run);
    for (const stone of stones) stone.color = 'red';
    stones[2].type = 'jasper';
    stones[7].intrinsic = 'eternal';
    const state = arrange(run, {
      board: Object.fromEntries(ring.slice(0, 7).map(p => [p, stones[p].id])),
      hand: [stones[7].id], scoredLines: [0, 1, 2], target: 99999, relics: [],
    });
    const key = stones[2].id + ':perfect-ring';
    const preview = previewPlace(state, 0, 7);
    expect(preview?.aftermath.jasper).toEqual([{ stoneId: stones[2].id, label: 'Jasper', amount: 15, key }]);
    expect(state.memory.jasper).not.toContain(key);
    const result = placeStone(state, 0, 7);
    expect(result.score).toEqual(preview);
    expect(contributions({
      beats: reckon(result), board: result.snapshot!.board, motion: result.motion!, mastery: state.mastery,
      action: 8, before: '0', after: result.state.scoreExact, total: result.score!.exact, round: 1,
    })).toEqual([['Stone Score', 150n], ['Perfect Ring bonus', 1000n], ['Resonance', 187n]]);
    expect(result.state.memory.jasper).toContain(key);
    expect(result.state.board[2]?.baseValue).toBe(stones[2].baseValue + 15);
  });

  it('respects prior Jasper growth on a supporting line and stacks fresh copies', () => {
    const board = emptyBoard();
    for (const p of [0, 1, 2, 3, 4]) board[p] = stone({
      id: String(p), type: p < 2 ? 'jasper' : 'ordinary', enhancements: p === 1 ? ['jasper'] : [],
    });
    const result = play([], [0], {}, { board, jasper: ['0:linked', '1:simple'] });
    expect(result.aftermath.jasper).toEqual([{ stoneId: '1', label: 'Jasper', amount: 30, key: '1:linked' }]);
  });

  it('highlights only the Linked Mill partner used for scoring when resonance is silent', () => {
    const result = play([6, 7, 0, 1, 2, 9, 17, 16, 18, 22, 23, 15], [0, 3, 8, 11, 12], {}, {
      challenge: { suppression: suppressionOf(['great-silence']) },
    });
    expect(result.mills[0].formation).toBe('linked');
    expect(result.mills[0].joins).toEqual([3]);
    expect(result.highlight.map(line => line.millId)).toEqual([15, 3]);
    expect(counts(result, [6, 0, 22, 16])).toEqual([1, 1, 0, 0]);
  });

  it('distinguishes the scoring partner from neighbors receiving resonance alone', () => {
    const result = play([6, 7, 0, 1, 2, 9, 17, 16, 18, 22, 23, 15], [0, 3, 8, 11, 12], {});
    expect(result.highlight.filter(line => !line.resonanceOnly).map(line => line.millId)).toEqual([15, 3]);
    expect(result.highlight.find(line => line.millId === 11)?.resonanceOnly).toBe(true);
    expect(result.resonance.some(award => award.millId === 3)).toBe(true);
  });

  it('highlights both Bridge partners even without resonance', () => {
    const result = play([6, 7, 0, 22, 23, 16, 15], [3, 11], {}, {
      challenge: { suppression: suppressionOf(['great-silence']) },
    });
    expect(result.resonance).toHaveLength(0);
    expect(result.highlight.map(line => line.millId)).toEqual([15, 3, 11]);
  });

  it('scores all nine stones of a Spectrum including the two standing mills', () => {
    const points = [0, 1, 2, 8, 9, 10, 16, 17, 18];
    const board = emptyBoard();
    for (const p of points) board[p] = stone({ id: String(p), color: p < 8 ? 'red' : p < 16 ? 'blue' : 'green' });
    const result = play([], [0, 4], {}, { board });
    expect(counts(result, points)).toEqual(points.map(() => 1));
    expect(result.mills[0].total).toBe(90);
    expect(result.points).toBe(90 + 375);
  });

  it('uses all three colors in Spectrum, keeping unrelated mills outside the repeats', () => {
    const points = [0, 1, 2, 8, 9, 10, 16, 17, 18];
    const board = emptyBoard();
    for (const p of [...points, 4, 5, 6]) board[p] = stone({
      id: String(p), color: p < 8 ? 'red' : p < 16 ? 'blue' : 'green', intrinsic: p === 9 ? 'eternal' : 'stone',
    });
    const result = play([], [0, 2, 4], {}, { board });
    expect(counts(result, points)).toEqual(points.map(p => p === 9 ? 1 : 2));
    expect(counts(result, [4, 5, 6])).toEqual([0, 0, 0]);
    expect(result.points).toBe(170 + 375);
  });

  it('repeats a shared corner credited to Reflection without repeating its unrelated stones', () => {
    const board = emptyBoard();
    for (const p of [0, 1, 2, 4, 5, 6, 7, 8, 9, 10, 16, 17, 18]) board[p] = stone({
      id: String(p), color: p < 8 ? 'green' : p < 16 ? 'red' : 'blue', intrinsic: p === 7 ? 'eternal' : 'stone',
    });
    const result = play([], [2, 4, 8], {}, { board, spectrumAwarded: true, spectrumMills: [6, 10, 2] });
    expect(result.mills.map(m => m.formation)).toEqual(['reflection', 'spectrum']);
    expect(result.mills.map(m => m.joins)).toEqual([[2], [4, 8]]);
    expect(counts(result, [0, 6, 7])).toEqual([2, 2, 1]);
    expect(counts(result, [1, 2, 4, 5])).toEqual([1, 1, 1, 1]);
    expect(counts(result, [8, 9, 10, 16, 17, 18])).toEqual([2, 2, 2, 2, 2, 2]);
  });

  it.each([0, 6])('a shared Eternal at %i reaches both formations once per target', pos => {
    const board = emptyBoard();
    const points = [0, 1, 2, 4, 5, 6, 7, 8, 9, 10, 16, 17, 18];
    for (const p of points) board[p] = stone({
      id: String(p), color: p < 8 ? 'green' : p < 16 ? 'red' : 'blue', intrinsic: p === pos ? 'eternal' : 'stone',
    });
    const result = play([], [2, 4, 8], {}, { board, spectrumAwarded: true, spectrumMills: [6, 10, 2] });
    expect(result.mills.map(m => m.formation)).toEqual(['reflection', 'spectrum']);
    expect(counts(result, points)).toEqual(points.map(p => p === pos ? 1 : 2));
  });

  it('keeps Mirror on its original line and prevents recursive repeats', () => {
    const result = play(ring, [0, 1, 2], { 1: 'eternal', 2: 'mirror', 4: 'ruby', 5: 'gold' });
    expect(counts(result, ring)).toEqual([3, 2, 2, 3, 3, 3, 3, 3]);
    expect(result.money.map(g => g.amount)).toEqual([1, 1, 1]);
    expect(result.rubyGains).toEqual([{ stoneId: '4', label: 'Pearl', amount: 30 }]);
  });

  it('an Eternal repeat of Ember adds one play, with one burnout', () => {
    const result = play(ring, [0, 1, 2], { 7: 'eternal', 3: 'ember' });
    expect(counts(result, [3])).toEqual([4]);
    expect(result.burnt).toEqual(['3']);
  });

  it('applies The Last Word across lines and respects The Guttering Fire', () => {
    const result = play(ring, [0, 1, 2], { 1: 'eternal' }, { relics: ['the-last-word'] });
    expect(counts(result, ring)).toEqual([3, 1, 3, 3, 3, 3, 3, 3]);
    const muted = play(ring, [0, 1, 2], { 1: 'eternal' }, { challenge: { suppression: suppressionOf(['extinguished']) } });
    expect(counts(muted, ring)).toEqual(ring.map(() => 1));
  });

  it('reserves direct mill rewards and charges for the closing line of a ring', () => {
    const result = play(ring, [0, 1, 2], { 2: 'eternal' }, {
      relics: ['ninth-notch', 'shopkeepers-ledger', 'the-worn-sandal'],
      sandal: { '1': 80, '7': 160 },
    });
    expect(result.notched?.sort()).toEqual(['0', '6', '7']);
    expect(result.ledger?.page.map(entry => entry.stoneId).sort()).toEqual(['0', '6', '7']);
    expect(result.aftermath.sandal).toEqual({ '1': 80 });
  });

  it('applies Empowered and Infusion only to stones on the closing line', () => {
    const result = play(ring, [0, 1, 2], {}, {
      engravings: [['empowered', 'infusion'], ['empowered', 'infusion']],
    });
    expect(result.mills[0].total).toBe(110);
    expect(result.infusionGains).toEqual([{ stoneId: '0', amount: 7 }]);
  });

  it('keeps shared inscription bonuses off standing stones and their repeats', () => {
    const board = emptyBoard();
    for (const p of ring) board[p] = stone({
      id: String(p), type: p === 1 || p === 2 ? 'quartz' : 'ordinary', enhancements: p === 1 ? ['emerald'] : [],
      intrinsic: p === 1 ? 'gold' : p === 2 ? 'eternal' : 'stone',
    });
    const baseline = play([], [0, 1, 2], {}, { board });
    const result = play([], [0, 1, 2], {}, {
      board, relics: ['sympathetic-cut', 'the-alchemical-marriage'],
    });
    expect(result.mills[0].parts).toEqual(baseline.mills[0].parts);
  });

  it('checks Onyx isolation on the original reflected line, including Eternal repeats', () => {
    const board = emptyBoard();
    for (const p of [0, 1, 2, 4, 5, 6]) board[p] = stone({
      id: String(p), type: p === 0 ? 'onyx' : 'ordinary', intrinsic: p === 5 ? 'eternal' : 'stone',
    });
    const result = play([], [0], {}, { board });
    expect(result.mills[0].parts.filter(part => part.position === 0).map(part => part.amount)).toEqual([30, 30]);
  });

  it('absorbs only the closing line once when Eternal repeats Eclipse in a Perfect Ring', () => {
    const result = play(ring, [0, 1, 2], { 2: 'eternal', 7: 'eclipse' }, { placedStoneId: '7' });
    expect(counts(result, [7])).toEqual([2]);
    expect(result.absorbed?.slice().sort()).toEqual(['0', '6']);
    expect(result.rubyGains).toEqual([{ stoneId: '7', amount: 20, label: 'Eclipse' }]);
  });

  it('keeps a standing Crown, charged Moonstone and Eclipse out of direct line effects', () => {
    const result = play(ring, [0, 1, 2], { 2: 'crown', 3: 'moonstone', 4: 'eclipse' },
      { moon: { '3': 2 }, placedStoneId: '7' });
    expect(result.mills[0].total).toBe(80);
    expect(result.aftermath.moonSpent).toBeUndefined();
    expect(result.absorbed).toBeUndefined();
  });
});

describe('relics on supporting lines', () => {
  it('splits a supporting Ember between its original partners once despite Eternal and resonance', () => {
    const run = asOrdinary(createRun(117, { challenges: false, keepsakes: false }));
    const stones = allStones(run);
    for (const stone of stones) Object.assign(stone, { color: 'red', baseValue: 10 });
    Object.assign(stones[1], { intrinsic: 'ember', baseValue: 21 });
    stones[7].intrinsic = 'eternal';
    const game = arrange(run, {
      board: Object.fromEntries(ring.slice(0, 7).map(p => [p, stones[p].id])),
      hand: [stones[7].id], scoredLines: [0, 1, 2], target: 99999, relics: ['furnace', 'bellows'],
    });
    const preview = previewPlace(game, 0, 7);
    const result = placeStone(game, 0, 7);
    expect(result.score).toEqual(preview);
    expect(result.score?.burnt).toEqual([stones[1].id]);
    expect(result.state.relicGrowth?.bellows).toBe(12);
    expect(ring.map(p => result.state.board[p]?.baseValue)).toEqual([21, undefined, 20, 10, 10, 10, 10, 10]);
    expect(result.score?.relics).toContain('furnace');
    game.relics.push('second-life');
    const saved = placeStone(game, 0, 7);
    expect(saved.score?.relics).not.toContain('furnace');
    expect(saved.state.board[0]?.baseValue).toBe(10);
  });

  it('uses the first supporting line for a corner Ember, including stacked Furnace copies', () => {
    const score = play(ring, [0, 1, 2], { 2: 'ember' }, { relics: ['furnace', 'furnace'] });
    expect(score.rubyGains.filter(g => g.label === 'The Furnace')).toEqual([
      { stoneId: '0', amount: 10, label: 'The Furnace' },
      { stoneId: '1', amount: 10, label: 'The Furnace' },
    ]);
  });

  it('checks Single Cut per supporting stone and Counterweight once per direct mill', () => {
    const board = emptyBoard();
    for (const p of ring) board[p] = stone({
      id: String(p), type: p === 1 || p === 2 ? 'jasper' : 'ordinary',
      enhancements: p === 2 ? ['jasper'] : [], baseValue: p === 1 ? 20 : 10,
    });
    const score = play([], [0, 1, 2], {}, { board, relics: ['the-single-cut', 'counterweight'] });
    const [mill] = score.mills;
    expect(mill.parts.find(p => p.position === 1)?.amount).toBe(60);
    expect(mill.parts.find(p => p.position === 2)?.amount).toBe(10);
    expect(mill.flats.filter(f => f.relic === 'counterweight').map(f => f.amount)).toEqual([20]);
    expect(mill.total).toBe(150);
  });
});

describe('The Grand Design on simultaneous formations', () => {
  it('counts Reflection and Spectrum on both lines, without counting a previously seen kind twice', () => {
    const board = emptyBoard();
    for (const p of [0, 1, 2, 4, 5, 6, 7, 8, 9, 10, 16, 17, 18]) board[p] = stone({
      id: String(p), color: p < 8 ? 'green' : p < 16 ? 'red' : 'blue',
    });
    const result = play([], [2, 4, 8], {}, {
      board, spectrumAwarded: true, spectrumMills: [6, 10, 2],
      relics: ['the-grand-design'], seen: ['simple', 'spectrum'],
    });
    expect(result.mills.map(m => m.formation)).toEqual(['reflection', 'spectrum']);
    expect(result.mills.map(m => m.flats.find(f => f.relic === 'the-grand-design')?.amount)).toEqual([120, 120]);
  });

  it('counts Double Mill once on each arm', () => {
    const result = play([0, 1, 2, 3, 4], [], {}, { relics: ['the-grand-design'] });
    expect(result.mills.map(m => m.flats.find(f => f.relic === 'the-grand-design')?.amount)).toEqual([40, 40]);
  });
});

describe('engraving payouts across formations', () => {
  it('pays Coffer for all three supporting Ember scores and the one Eternal repeat', () => {
    const result = play(ring, [0, 1, 2], { 1: 'ember', 7: 'eternal' }, {
      engravings: [[], ['gilded', 'gilded', 'echo']],
    });
    expect(counts(result, [1])).toEqual([4]);
    expect(result.money.filter(g => g.source === 'Coffer').map(g => g.amount)).toEqual([4, 4, 4, 4]);
    expect(result.removed).toEqual(['1']);
  });

  it('pays Discovery on both new lines through a shared stone but scores that stone once', () => {
    const patch = { engravings: [['discovery' as const]], scoredLines: [5] };
    const points = [0, 1, 2, 6, 7];
    const result = play(points, [], {}, patch);
    expect(counts(result, [0])).toEqual([1]);
    expect(result.money.map(g => g.amount)).toEqual([2, 2]);
    expect(play(points, [], {}, { ...patch, scoredLines: [0] }).money.map(g => g.amount)).toEqual([2]);
    expect(play(points, [], {}, { ...patch, firstMillScored: false }).money).toEqual([]);
  });

  it('keeps Discovery cash off a previously unscored standing support', () => {
    const result = play(ring, [0, 1, 2], {}, { scoredLines: [1, 2], engravings: [[], ['discovery']] });
    expect(result.money).toEqual([]);
  });

  it('spreads Infusion to the partners on a rebuilt second arm without growing the corner twice', () => {
    const result = play([0, 1, 2, 6, 7], [], {}, { scoredLines: [3], engravings: [['infusion']] });
    expect(result.infusionGains.map(g => [g.stoneId, g.amount]).sort()).toEqual([['0', 7], ['6', 7], ['7', 7]]);
  });
});
