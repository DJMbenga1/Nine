import { describe, expect, it } from 'vitest';
import { emptyBoard, emptyEngravings } from '../src/game/board';
import { buyEngraving, createRun, grantEngraving, leaveShop, moveStone, previewMove, setTarget, upgradeStone } from '../src/game/game';
import { evaluateTransition } from '../src/game/scoring';
import type { EngravingId, Stone } from '../src/game/types';
import { arrange, colorsBySize, stone } from './helpers';

function score(
  entries: [number, Stone][],
  marks: Partial<Record<number, EngravingId[]>> = {},
  patch: Partial<Parameters<typeof evaluateTransition>[0]> = {},
) {
  const board = emptyBoard();
  for (const [pos, entry] of entries) board[pos] = entry;
  const engravings = emptyEngravings();
  for (const [pos, list] of Object.entries(marks)) engravings[Number(pos)] = list ?? [];
  return evaluateTransition({
    board,
    previousCompleted: [],
    scoredLines: [],
    relics: [],
    millUpgrade: 0,
    firstMillScored: false,
    action: 'place',
    movedStoneId: null,
    engravings,
    ...patch,
  });
}

describe('board engravings', () => {
  it('adds empowered points and doubles only the royal stone', () => {
    const ordinary = score(
      [
        [0, stone({ id: 'a' })],
        [1, stone({ id: 'b' })],
        [2, stone({ id: 'c' })],
      ],
      { 1: ['empowered', 'royal'] },
    );
    expect(ordinary.mills[0]?.parts.find((part) => part.stoneId === 'b')?.amount).toBe(60);
    expect(ordinary.points).toBe(80);
  });

  it('builds the ruby-mercury example on momentum and royal', () => {
    const scored = score(
      [
        [0, stone({ id: 'm', type: 'ruby', enhancements: ['mercury'], baseValue: 40 })],
        [1, stone({ id: 'a' })],
        [2, stone({ id: 'b' })],
      ],
      { 0: ['momentum', 'royal'] },
      { action: 'move', movedStoneId: 'm' },
    );
    expect(scored.mills[0]?.parts.find((part) => part.stoneId === 'm')?.amount).toBe(200);
    expect(scored.points).toBe(220);
    expect(scored.rubyGains).toEqual([{ stoneId: 'm', amount: 2 }]);
    expect(scored.infusionGains).toEqual([]);
  });

  it('pays foundation only for the placed stone and momentum only for the stone that arrived', () => {
    const placed = score(
      [
        [0, stone({ id: 'a' })],
        [1, stone({ id: 'b' })],
        [2, stone({ id: 'c' })],
      ],
      { 2: ['foundation'], 0: ['momentum'] },
      { action: 'place', placedStoneId: 'c' },
    );
    expect(placed.mills[0]?.parts.find((part) => part.stoneId === 'c')?.amount).toBe(50);
    expect(placed.mills[0]?.parts.find((part) => part.stoneId === 'a')?.amount).toBe(10);

    const moved = score(
      [
        [0, stone({ id: 'a' })],
        [1, stone({ id: 'b' })],
        [2, stone({ id: 'c' })],
      ],
      { 2: ['momentum', 'foundation'] },
      { action: 'move', movedStoneId: 'c' },
    );
    expect(moved.mills[0]?.parts.find((part) => part.stoneId === 'b')?.amount).toBe(10);
    expect(moved.mills[0]?.parts.find((part) => part.stoneId === 'c')?.amount).toBe(40);
  });

  it('pays discovery once per line and gilded money without replacing the score', () => {
    const first = score(
      [
        [0, stone({ id: 'a' })],
        [1, stone({ id: 'b' })],
        [2, stone({ id: 'c' })],
      ],
      { 1: ['discovery', 'gilded'] },
    );
    expect(first.mills[0]?.parts.find((part) => part.stoneId === 'b')?.amount).toBe(40);
    expect(first.money).toEqual([{ source: 'Gilded', amount: 1, stoneId: 'b', position: 1 }]);
    const again = score(
      [
        [0, stone({ id: 'a' })],
        [1, stone({ id: 'b' })],
        [2, stone({ id: 'c' })],
      ],
      { 1: ['discovery'] },
      { scoredLines: [0], action: 'move', movedStoneId: 'a' },
    );
    expect(again.mills[0]?.parts.find((part) => part.stoneId === 'b')?.amount).toBe(10);
  });

  it('stacks infusion with ruby and applies both after simultaneous mills', () => {
    const scored = score(
      [
        [0, stone({ id: 'gem', type: 'ruby', baseValue: 10 })],
        [1, stone({ id: 'a' })],
        [2, stone({ id: 'b' })],
        [6, stone({ id: 'c' })],
        [7, stone({ id: 'd' })],
      ],
      { 0: ['infusion'] },
    );
    expect(scored.mills).toHaveLength(2);
    expect(scored.mills.every((mill) => mill.parts.find((part) => part.stoneId === 'gem')?.amount === 10)).toBe(true);
    expect(scored.rubyGains).toEqual([{ stoneId: 'gem', amount: 4 }]);
    expect(scored.infusionGains).toEqual([{ stoneId: 'gem', amount: 4 }]);
  });

  it('treats a prismatic point as a temporary wild and keeps the stone color', () => {
    const scored = score(
      [
        [0, stone({ id: 'w', color: 'blue' })],
        [1, stone({ id: 'r1', color: 'red' })],
        [2, stone({ id: 'r2', color: 'red' })],
      ],
      { 0: ['prismatic'] },
    );
    expect(scored.mills).toHaveLength(1);
    expect(scored.mills[0]?.color).toBe('red');
    const allWild = score(
      [
        [0, stone({ id: 'a', type: 'prism' })],
        [1, stone({ id: 'b' })],
        [2, stone({ id: 'c' })],
      ],
      { 1: ['prismatic'], 2: ['prismatic'] },
    );
    expect(allWild.mills).toHaveLength(0);
  });

  it('keeps engravings across rounds, refuses a duplicate cut, and clears them on a new run', () => {
    let state = setTarget(createRun(4), 0);
    state = { ...state, money: 20 };
    const id = state.shop!.engravings[0].id;
    expect(buyEngraving(state, 0, 9).ok).toBe(true);
    state = buyEngraving(state, 0, 9).state;
    expect(state.engravings[9]).toEqual([id]);
    const second = state.shop!.engravings[1];
    if (second && second.id !== id) {
      state = buyEngraving(state, 1, 9).state;
      expect(state.engravings[9]).toContain(id);
      expect(new Set(state.engravings[9]).size).toBe(state.engravings[9].length);
    }
    const next = leaveShop(state);
    expect(next.engravings[9]).toEqual(state.engravings[9]);
    expect(next.board.every((point) => point == null)).toBe(true);
    expect(createRun(4).engravings.every((marks) => marks.length === 0)).toBe(true);
    expect(grantEngraving(grantEngraving(createRun(1), 3, 'royal'), 3, 'royal').engravings[3]).toEqual(['royal']);
  });

  it('matches a prismatic movement preview to the action', () => {
    const [primary, other] = colorsBySize(createRun(2));
    const reds = primary.ids;
    const blues = other.ids;
    const state = arrange(grantEngraving(createRun(2), 1, 'prismatic'), {
      hand: [reds[2], reds[3], reds[4], blues[1]],
      board: { 0: reds[0], 2: reds[1], 9: blues[0] },
      target: 500,
    });
    const preview = previewMove(state, 9, 1);
    const moved = moveStone(state, 9, 1);
    expect(preview?.points).toBe(moved.score?.points);
    expect(moved.score?.points).toBe(30);
    expect(moved.state.board[1]?.color).toBe(other.color);
    expect(moved.state.board[1]?.type).not.toBe('prism');
    expect(moved.state.completedMills).toEqual([0]);
  });

  it('lets a second enhancement stack on a stone', () => {
    const state = upgradeStone(upgradeStone(createRun(6), 's01', 'ruby'), 's01', 'mercury');
    const found = [...state.bag, ...state.hand].find((entry) => entry.id === 's01');
    expect(found?.type).toBe('ruby');
    expect(found?.enhancements).toEqual(['mercury']);
    const again = upgradeStone(state, 's01', 'mercury');
    expect([...again.bag, ...again.hand].find((entry) => entry.id === 's01')?.enhancements).toEqual(['mercury']);
  });
});
