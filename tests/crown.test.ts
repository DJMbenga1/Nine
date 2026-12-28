import { describe, expect, it } from 'vitest';
import { BOARDS, emptyBoard } from '../src/game/board';
import { suppressionOf } from '../src/game/omens';
import { evaluateTransition, type ScoreQuery } from '../src/game/scoring';
import type { Color, FormationId, IntrinsicId } from '../src/game/types';
import { stone } from './helpers';

interface Pattern {
  points: number[];
  before: number[];
  colors?: Record<number, Color>;
  query?: Partial<ScoreQuery>;
}

function score({ points, before, colors, query }: Pattern, natures: Record<number, IntrinsicId> = {}) {
  const board = emptyBoard(query?.geometry);
  for (const p of points) board[p] = stone({
    id: String(p), color: colors?.[p] ?? 'red', intrinsic: natures[p] ?? 'stone',
  });
  return evaluateTransition({
    board, previousCompleted: before, scoredLines: before, action: 'place', movedStoneId: null,
    firstMillScored: true, millUpgrade: 0, relics: [], ...query,
  });
}

const linked = { points: [0, 1, 2, 3, 4], before: [0] };
const bridge = { points: [6, 7, 0, 22, 23, 16, 15], before: [3, 11] };
const spectrum: Pattern = {
  points: [0, 1, 2, 3, 4, 8, 9, 10], before: [0, 4],
  colors: { 2: 'prismatic', 3: 'blue', 4: 'blue', 8: 'green', 9: 'green', 10: 'green' },
};

// Move one Crown around the entire pattern, including its older sides.
// Each inner array lists the seats that should double one direct line, in board order.
const patterns: Record<FormationId, Pattern & { crossings: number[][] }> = {
  simple: { points: [0, 1, 2], before: [], crossings: [[]] },
  linked: { ...linked, crossings: [[2]] },
  double: { ...linked, before: [], crossings: [[2], [2]] },
  restoration: { ...linked, query: { scoredLines: [0, 1] }, crossings: [[2]] },
  exchange: {
    points: [0, 2, 8, 9, 10, 11, 12], before: [0, 5], crossings: [[10]],
    query: { action: 'move', movedStoneId: '9', movedFrom: 1 },
  },
  bridge: { ...bridge, crossings: [[7, 23]] },
  reflection: { points: [0, 1, 2, 3, 4, 5, 6], before: [0, 1], crossings: [[4]],
    colors: { 2: 'prismatic', 3: 'blue', 4: 'prismatic' } },
  spectrum: { ...spectrum, crossings: [[2]] },
  'perfect-ring': { points: [0, 1, 2, 3, 4, 5, 6, 7], before: [1, 2], crossings: [[0, 2], [0, 6]] },
};

describe('Crown nature', () => {
  it.each(Object.entries(patterns))('doubles only the new lines through the intersection in %s', (id, pattern) => {
    const plain = score(pattern);
    expect(plain.mills.map(m => m.formation)).toEqual(pattern.crossings.map(() => id));
    for (const pos of pattern.points) {
      const result = score(pattern, { [pos]: 'crown' });
      expect(result.achievements).toEqual(plain.achievements);
      expect(result.mills.map(m => m.parts)).toEqual(plain.mills.map(m => m.parts));
      const factors = pattern.crossings.map(line => line.includes(pos) ? 2 : 1);
      expect(result.mills.map(m => m.factor), `Crown at ${pos}`).toEqual(factors);
      expect(result.mills.map(m => m.total)).toEqual(plain.mills.map((m, i) => m.total * factors[i]));
    }
  });

  it('counts each Crown once even with repeats, and sends resonance from the doubled subtotal', () => {
    const result = score(linked, { 2: 'crown', 4: 'eternal' });
    expect(result.mills[0].factor).toBe(2);
    expect(result.resonance.map(r => r.points)).toEqual([result.mills[0].total / 2]);
    expect(score(bridge, { 7: 'crown', 23: 'crown' }).mills[0].factor).toBe(4);
  });

  it('doubles each of three lines once when they meet at the same Crown', () => {
    const result = score({ points: [0, 1, 2, 6, 7, 8, 16], before: [], query: { geometry: BOARDS.weaver } }, { 0: 'crown' });
    expect(result.mills.map(m => m.factor)).toEqual([2, 2, 2]);
  });

  it('counts a standing line even when The Narrow Door withholds its direct score', () => {
    const result = score({ ...linked, before: [], query: { challenge: { suppression: suppressionOf(['division']) } } }, { 2: 'crown' });
    expect(result.mills.map(m => m.factor)).toEqual([2]);
  });

  it('never doubles a forced score of a standing line or a whole-line replay', () => {
    const forced = score({ ...linked, before: [0, 1], query: { action: 'event', forced: [1] } }, { 2: 'crown' });
    expect(forced.mills.map(m => m.factor)).toEqual([1]);
    const result = score({ ...spectrum, query: { relics: ['three-principles'] } }, { 2: 'crown' });
    expect(result.mills[0].factor).toBe(2);
    expect(result.principles?.map(m => m.factor)).toEqual([1, 1, 1]);
  });

  it('checks a Mirror at its own position and names the copy', () => {
    const copied = score(linked, { 2: 'mirror', 3: 'crown' });
    expect(copied.mills[0].multipliers).toEqual([{ label: 'Mirror (Crown) ×2', factor: 2 }]);
    expect(score(linked, { 2: 'crown', 3: 'mirror' }).mills[0].factor).toBe(2);
  });

  it('credits King’s Decree only when needed, once even with two copies', () => {
    const pattern: Pattern = { ...linked, query: { relics: ['kings-decree', 'kings-decree'] } };
    const neighbor = score(pattern, { 3: 'crown' });
    expect(neighbor.mills[0].multipliers).toEqual([{ label: "Crown (King's Decree) ×2", factor: 2, relic: 'kings-decree' }]);
    expect(neighbor.relics).toContain('kings-decree');
    const shared = score(pattern, { 2: 'crown' });
    expect(shared.mills[0].factor).toBe(2);
    expect(shared.relics).not.toContain('kings-decree');
    expect(score(pattern, { 4: 'crown' }).mills[0].factor).toBe(1);
  });

  it('respects Dormancy, The Black Sun and The Pale Stone, including copied Crowns', () => {
    for (const challenge of [
      { suppression: suppressionOf([]), dormant: [2] },
      { suppression: suppressionOf(['black-sun']) },
      { suppression: suppressionOf(['pale-stone'], 'crown') },
    ]) {
      const pattern = { ...linked, query: { challenge } };
      expect(score(pattern, { 2: 'crown' }).mills[0].factor).toBe(1);
      expect(score(pattern, { 2: 'mirror', 3: 'crown' }).mills[0].factor).toBe(1);
    }
  });
});
