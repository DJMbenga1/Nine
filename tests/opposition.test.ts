import { describe, expect, it } from 'vitest';
import { BOARD_IDS, boardOf, emptyBoard, oppositeMill } from '../src/game/board';
import { RELIC_DEFS, relicPrice } from '../src/game/defs';
import { activeRelics, createRun, editMeasure, leaveShop, moveStone, placeStone, previewPlace, restartRound, setTarget } from '../src/game/game';
import { suppressionOf } from '../src/game/omens';
import { evaluateTransition, type ScoreQuery } from '../src/game/scoring';
import type { Color, RelicId } from '../src/game/types';
import { reckon, totalOf } from '../src/reckoning';
import { asOrdinary, stone } from './helpers';

function query(colors: Record<number, Color>, ...relics: RelicId[]): ScoreQuery {
  const board = emptyBoard();
  for (const [i, color] of Object.entries(colors)) board[+i] = stone({ id: 's' + i, color });
  return { board, relics, previousCompleted: [], scoredLines: [], millUpgrade: 0,
    firstMillScored: false, action: 'place', movedStoneId: null };
}

function game(...relics: RelicId[]) {
  const g = setTarget(asOrdinary(createRun(23, { challenges: false, keepsakes: false })), 999999);
  g.auspices = [];
  g.relics = relics;
  return g;
}

describe('The Conjunction', () => {
  const cross = () => query({ 0: 'prismatic', 1: 'red', 2: 'red', 6: 'blue', 7: 'blue' }, 'the-conjunction');

  it('plays the shared stone three times total, including a simultaneous Double', () => {
    expect(RELIC_DEFS['the-conjunction'].rarity).toBe('rare');
    const q = cross();
    q.board[0]!.intrinsic = 'gold';
    const score = evaluateTransition(q);
    expect(score.mills.map(m => m.color)).toEqual(['red', 'blue']);
    expect(score.money.filter(g => g.stoneId === 's0')).toHaveLength(3);
    const parts = score.mills.flatMap(m => m.parts);
    expect(parts).toHaveLength(7);
    expect(parts.filter(p => p.position === 0)).toHaveLength(3);
    expect(parts.filter(p => p.notes.includes('The Conjunction'))).toHaveLength(2);
    const later = evaluateTransition({ ...q, previousCompleted: [0] });
    expect(later.mills).toHaveLength(1);
    expect(later.mills[0].parts).toHaveLength(7);
  });

  it('stacks additively with Twin Roads, and respects color and retrigger restrictions', () => {
    const q = cross();
    expect(evaluateTransition({ ...q, relics: [...q.relics, 'crossroads'] }).mills.map(m => m.parts.length)).toEqual([6, 3]);
    for (const omen of ['extinguished', 'hollow'] as const) {
      expect(evaluateTransition({ ...q, challenge: { suppression: suppressionOf([omen]) } }).relics).not.toContain('the-conjunction');
    }
    q.board[6]!.color = q.board[7]!.color = 'red';
    expect(evaluateTransition(q).mills.map(m => m.parts.length)).toEqual([3, 2]);
    q.board[0]!.color = 'red';
    q.board[6]!.color = 'blue';
    q.board[7]!.color = 'green';
    expect(evaluateTransition({ ...q, relics: [...q.relics, 'trinity'] }).relics).not.toContain('the-conjunction');
  });
});

describe("The Philosopher's Stone", () => {
  it('compares the last direct color on this line and stacks with The Scraped Leaf', () => {
    expect(RELIC_DEFS['the-philosophers-stone'].fullName).toBe("The Philosopher's Stone");
    const g = game('the-philosophers-stone', 'the-palimpsest');
    for (const pos of [0, 2]) g.board[pos] = stone({ id: 'wild' + pos, color: 'prismatic' });
    g.hand[0].color = 'red';
    g.hand[1].color = 'blue';
    const red = placeStone(g, 0, 1);
    expect(red.score!.mills[0].factor).toBe(1);
    expect(red.state.memory.lastLineColor).toEqual({ 0: 'red' });
    const broken = moveStone(red.state, 1, 9).state;
    const preview = previewPlace(broken, 1, 1)!;
    expect(preview.mills[0].factor).toBe(10);
    expect(broken.memory.lastLineColor).toEqual({ 0: 'red' });
    const blue = placeStone(broken, 1, 1);
    expect(blue.score).toEqual(preview);
    expect(blue.state.memory.lastLineColor).toEqual({ 0: 'blue' });
    expect(blue.score!.mills[0].multipliers).toContainEqual({ label: "Philosopher's Stone", factor: 5, relic: 'the-philosophers-stone' });
    expect(totalOf(reckon(blue))).toBe(BigInt(blue.score!.exact));
    const free = moveStone(blue.state, 9, 17).state;
    const again = moveStone(moveStone(free, 1, 9).state, 9, 1);
    expect(again.score!.mills[0].factor).toBe(2);
    expect(restartRound(blue.state).memory.lastLineColor).toBeUndefined();
    expect(leaveShop(setTarget(blue.state, 0)).memory.lastLineColor).toBeUndefined();
  });

  it('requires a different ordinary color on the same reformed line', () => {
    const q = query({ 0: 'blue', 1: 'blue', 2: 'blue' }, 'the-philosophers-stone');
    q.scoredLines = [0];
    for (const lastLineColor of [{ 1: 'red' }, { 0: 'trinity' }, { 0: 'blue' }] as const) {
      expect(evaluateTransition({ ...q, lastLineColor }).mills[0].factor).toBe(1);
    }
    q.lastLineColor = { 0: 'red' };
    expect(evaluateTransition(q).mills[0].factor).toBe(5);
    expect(evaluateTransition({ ...q, previousCompleted: [0], forced: [0] }).mills[0].factor).toBe(1);
    expect(evaluateTransition({ ...q, challenge: { suppression: suppressionOf(['hollow']) } }).mills[0].factor).toBe(1);
  });
});

describe('The Opposition', () => {
  const pair = () => query({ 0: 'red', 1: 'red', 2: 'red', 4: 'blue', 5: 'blue', 6: 'prismatic' }, 'the-opposition');

  it('replays the standing mill, including abilities, without another completion or a second activation under The Closed Eye', () => {
    expect(relicPrice('the-opposition')).toBe(7);
    const g = game('the-opposition');
    g.board = pair().board.slice();
    g.board[0]!.intrinsic = 'gold';
    g.board[6] = null;
    g.hand[0].color = 'blue';
    g.completedMills = g.scoredLines = [0];
    const ready = editMeasure(g, m => ({ ...m, omens: ['closed-eye'] }));
    const placed = placeStone(ready, 0, 6);
    const score = placed.score!;
    expect(previewPlace(ready, 0, 6)).toEqual(score);
    expect(score.mills.map(m => m.millId)).toEqual([2]);
    expect(score.opposition?.map(m => m.millId)).toEqual([0]);
    expect(score.highlight.map(m => m.millId)).toEqual([2, 0]);
    expect(score.money.some(m => m.stoneId === 's0')).toBe(true);
    expect(score.achievements).toEqual([]);
    expect(placed.practice?.map(p => p.id)).toEqual(['simple']);
    expect(activeRelics(placed.state)).not.toContain('the-opposition');
    const beats = reckon(placed);
    expect(beats.filter(b => b.kind === 'mill' && b.name === 'The Opposition')).toHaveLength(1);
    expect(totalOf(beats)).toBe(BigInt(score.exact));
  });

  it('awards the Cistern and Brazier only to the direct line', () => {
    const q = pair();
    q.previousCompleted = q.scoredLines = [0];
    q.discards = [stone({ id: 'red' }), stone({ id: 'blue', color: 'blue' })];
    q.reservoir = q.board.map(() => 1);
    const plain = evaluateTransition(q);
    const boosted = evaluateTransition({ ...q, relics: [...q.relics, 'the-reservoir', 'the-pyre'] });
    expect(boosted.mills[0].total).toBe(plain.mills[0].total + 40);
    expect(boosted.opposition?.[0].total).toBe(plain.opposition![0].total);
  });

  it('does not give a standing mill Restoration or first-score effects on replay', () => {
    const q = pair();
    q.previousCompleted = q.scoredLines = [0];
    q.board[0]!.type = 'sapphire';
    q.relics = [...q.relics, 'ouroboros'];
    const s = evaluateTransition({ ...q, engravings: [['discovery']] });
    expect(s.opposition?.[0]).toMatchObject({ formation: 'simple', reformed: false, total: 50, factor: 1 });
    expect(s.money).toEqual([]);
    expect(s.relics).not.toContain('ouroboros');
  });

  it('gives an unscored standing line its first Sapphire bonus once across copies', () => {
    // A Living Board line can stand before it has scored this Measure.
    const q = pair();
    q.previousCompleted = [0];
    q.board[0]!.type = 'sapphire';
    const s = evaluateTransition({ ...q, relics: ['the-opposition', 'the-opposition'] });
    expect(s.opposition?.map(m => m.total)).toEqual([55, 30]);
    expect(q.scoredLines).toEqual([]);
  });

  it('never loops on a simultaneous pair or a forced replay, and respects Omens', () => {
    const q = pair();
    expect(evaluateTransition(q).opposition).toBeUndefined();
    q.previousCompleted = [0, 2];
    expect(evaluateTransition({ ...q, forced: [2] }).opposition).toBeUndefined();
    q.previousCompleted = [0];
    for (const omen of ['extinguished', 'broken-serpent', 'hollow'] as const) {
      expect(evaluateTransition({ ...q, challenge: { suppression: suppressionOf([omen]) } }).opposition).toBeUndefined();
    }
    q.board[4]!.color = q.board[5]!.color = 'red';
    const same = evaluateTransition(q);
    expect(same.opposition).toBeUndefined();
    expect(same.achievements[0].id).toBe('reflection');
  });

  it('coexists with Spectrum and Three Principles without extra practice, recursion or color history', () => {
    const q = pair();
    const board = q.board.slice();
    for (const p of [8, 9, 10]) board[p] = stone({ id: 'g' + p, color: 'green' });
    const s = evaluateTransition({ ...q, board, previousCompleted: [0, 4],
      relics: [...q.relics, 'three-principles', 'the-philosophers-stone'] });
    expect(s.achievements.map(a => a.id)).toEqual(['spectrum']);
    expect(s.principles).toHaveLength(3);
    expect(s.opposition).toHaveLength(1);
    expect(s.aftermath.lastLineColor).toEqual({ 2: 'blue' });
    expect(s.points).toBe(375 + 7 * 30);
  });

  it('works for every distinct opposite pair on all boards', () => {
    for (const id of BOARD_IDS) {
      const geometry = boardOf(id);
      for (const [a, line] of geometry.mills.entries()) {
        const b = oppositeMill(geometry, a);
        if (b == null) continue;
        const board = emptyBoard(geometry);
        for (const pos of line) board[pos] = stone({ id: 'r' + pos });
        for (const pos of geometry.mills[b]) board[pos] = stone({ id: 'b' + pos, color: 'blue' });
        const s = evaluateTransition({ ...pair(), board, geometry, previousCompleted: [a] });
        expect(s.opposition?.map(m => m.millId), id).toEqual([a]);
      }
    }
  });
});

describe('inscriptions on standing lines replayed by The Opposition', () => {
  it('uses Obsidian on every previously scored replay without awarding Restoration', () => {
    const q = query({ 0: 'red', 1: 'red', 2: 'red', 4: 'blue', 5: 'blue', 6: 'blue' },
      'the-opposition', 'the-opposition', 'ouroboros');
    q.previousCompleted = q.scoredLines = [0];
    Object.assign(q.board[0]!, { type: 'obsidian', enhancements: ['obsidian'] });
    const score = evaluateTransition(q);
    expect(score.opposition?.map(m => [m.parts[0].amount, m.reformed, m.factor])).toEqual([[90, false, 1], [90, false, 1]]);
  });

  it('remembers a first replay across actions without granting another direct completion', () => {
    const g = game('the-opposition', 'the-opposition');
    for (const pos of [0, 1, 2, 4, 5]) g.board[pos] = stone({ id: 'p' + pos, color: pos < 3 ? 'red' : 'blue' });
    Object.assign(g.board[0]!, { type: 'sapphire', enhancements: ['sapphire', 'obsidian', 'obsidian'] });
    g.engravings[0] = ['discovery', 'discovery'];
    g.hand[0].color = 'blue';
    g.completedMills = [0];
    const first = placeStone(g, 0, 6);
    // Already standing through The Living Board. No Discovery cash on the first scoring action.
    expect(first.score?.money.filter(m => m.source === 'Discovery')).toEqual([]);
    expect(first.score?.opposition?.map(m => m.parts[0].amount)).toEqual([100, 450]);
    expect(first.state.scoredLines).toEqual([2]);
    const broken = moveStone(first.state, 6, 7);
    expect(broken.ok).toBe(true);
    const replay = moveStone(broken.state, 7, 6);
    expect(replay.score?.opposition?.map(m => m.parts[0].amount)).toEqual([810, 810]);
    expect(replay.score?.money.filter(m => m.source === 'Discovery')).toEqual([]);
    expect(replay.state.scoredLines).toEqual([2]);
    expect(replay.state.memory.replayedLines).toEqual([0]);
    expect(restartRound(replay.state).memory.replayedLines).toBeUndefined();
    expect(leaveShop(setTarget(replay.state, 0)).memory.replayedLines).toBeUndefined();
    expect(totalOf(reckon(replay))).toBe(BigInt(replay.score!.exact));
  });
});
