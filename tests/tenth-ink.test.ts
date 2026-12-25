import { describe, expect, it } from 'vitest';
import { figureLines, figureOf, figureTarget, loanOf, settleAfterimage, targetNow } from '../src/game/ash';
import { BOARD_IDS, HIDDEN_BOARD_IDS, boardOf, CLASSIC, emptyBoard, oppositeMill } from '../src/game/board';
import { openingTarget } from '../src/game/degrees';
import { lockOmen } from '../src/game/omen-draw';
import { challengeFor, createRun, editMeasure, grantRelic, placeStone, returnRelic } from '../src/game/game';
import { OMEN_IDS, suppressionOf } from '../src/game/omens';
import { evaluateTransition } from '../src/game/scoring';
import type { GameState, OmenId, Stone } from '../src/game/types';
import { stone } from './helpers';

const under = (state: GameState, ...omens: OmenId[]): GameState => editMeasure(state, (measure) => ({ ...measure, kind: 'omen', omens }));

const locked = (state: GameState) => [3, 6, 9].reduce((next, round) => lockOmen(next, round), state);

describe('the three uncounted Omens', () => {
  it('are in no pool, and only come to the Ninth when asked', () => {
    expect(OMEN_IDS).toHaveLength(29);
    for (let seed = 1; seed < 60; seed++) {
      const plain = locked(createRun(seed, {}));
      const asked = locked(createRun(seed, { invited: 'afterimage' }));
      for (const round of [3, 6, 9]) expect(challengeFor(plain, round).omens.some((id) => !(OMEN_IDS as readonly OmenId[]).includes(id))).toBe(false);
      expect(challengeFor(asked, 9).omens).toEqual(['afterimage']);
      expect(challengeFor(asked, 6).omens).toEqual(challengeFor(plain, 6).omens);
    }
    const last = locked(createRun(5, { invited: 'borrowed-shelf', degree: 18 }));
    const both = challengeFor(last, 9).omens;
    expect(both[0]).toBe('borrowed-shelf');
    expect(both).toHaveLength(2);
    expect(OMEN_IDS).toContain(both[1]);
  });

  it('The Afterimage pays half and writes half across', () => {
    const line = CLASSIC.mills[0];
    const across = oppositeMill(CLASSIC, 0)!;
    const score = (afterimage?: Record<number, string>) => {
      const board = emptyBoard();
      line.forEach((pos, i) => { board[pos] = stone({ id: `r${i}`, color: 'red', baseValue: 10 }); });
      return evaluateTransition({ board, previousCompleted: [], scoredLines: [], relics: [], millUpgrade: 0, firstMillScored: false, action: 'place', movedStoneId: null,
        challenge: { suppression: suppressionOf(afterimage ? ['afterimage'] : [], null) }, ...(afterimage ? { afterimage } : {}) });
    };
    const whole = BigInt(score().exact);
    const first = score({});
    expect(BigInt(first.exact)).toBe(whole / 2n);
    expect(first.aftermath.afterimage).toEqual({ [across]: String(whole - whole / 2n) });
    const second = score({ 0: '77', 5: '3' });
    expect(BigInt(second.exact)).toBe(whole / 2n + 77n);
    expect(second.aftermath.afterimage).toEqual({ 5: '3', [across]: String(whole - whole / 2n) });
  });

  it('collects before it writes when both sides are made at once', () => {
    const across = oppositeMill(CLASSIC, 0)!;
    const { collected, next } = settleAfterimage({ 0: '10', [across]: '20' }, CLASSIC, [{ millId: 0, withheld: 5n }, { millId: across, withheld: 7n }]);
    expect(collected).toBe(30n);
    expect(next).toEqual({ 0: '7', [across]: '5' });
  });

  it('The Unfinished Figure has three lines and one across them on every board', () => {
    for (const board of [...BOARD_IDS, ...HIDDEN_BOARD_IDS]) for (let seed = 0; seed < 40; seed++) {
      const lines = figureLines(board, seed);
      const { mills } = boardOf(board);
      expect(new Set(lines).size).toBe(4);
      const met = lines.slice(0, 3).filter((line) => mills[line].filter((point) => mills[lines[3]].includes(point)).length === 1);
      expect(met).toHaveLength(board === 'ascetic' ? 2 : 3);
      for (const line of lines) expect(mills[line]).toBeDefined();
    }
  });

  it('The Unfinished Figure takes a sixth off for each line, and the last only after three', () => {
    expect([0, 1, 2, 3, 4].map((n) => figureTarget('1200', n))).toEqual(['1800', '1500', '1200', '900', '600']);
    const state = under(createRun(3, {}), 'unfinished-figure');
    const lines = figureLines(state.boardId, state.seed + state.round);
    expect(figureOf(state, [lines[3]])!.count).toBe(0);
    expect(figureOf(state, lines.slice(0, 3))!.count).toBe(3);
    expect(figureOf(state, lines)!.count).toBe(4);
    const base = BigInt(openingTarget(state.round, state.degree, 4));
    expect(BigInt(targetNow(state, lines))).toBe((base * 2n + 3n) / 4n);
  });

  it('lowers the target when a line of the figure scores', () => {
    let state = under(createRun(3, {}), 'unfinished-figure');
    const [line] = figureLines(state.boardId, state.seed + state.round);
    const [a, b, c] = boardOf(state.boardId).mills[line];
    const red = (id: string): Stone => stone({ id, color: 'red', baseValue: 1 });
    state = {
      ...state, board: state.board.map((_, pos) => (pos === a ? red('x') : pos === b ? red('y') : null)), hand: [red('z')],
      targetExact: targetNow(state, []), auspices: [], actions: 5,
    } as GameState;
    const { state: next } = placeStone(state, 0, c)!;
    expect(next.targetExact).toBe(targetNow(state, [line]));
    expect(BigInt(next.targetExact!)).toBeLessThan(BigInt(state.targetExact!));
  });

  it('The Borrowed Shelf returns a relic for each formation, and only then does it work', () => {
    let state = grantRelic(grantRelic(createRun(3, { keepsakes: false }), 'trinity'), 'ouroboros');
    state = under(state, 'borrowed-shelf');
    expect(loanOf(state)).toEqual({ back: [], owed: 0 });
    expect(returnRelic(state, 'trinity')).toBeNull();
    const owed = { ...state, roundFormationCounts: { ...state.roundFormationCounts, simple: 2, restoration: 1 } } as GameState;
    expect(loanOf(owed)!.owed).toBe(Math.min(2, new Set(state.relics).size));
    const one = returnRelic(owed, 'trinity')!;
    expect(loanOf(one)!.back).toEqual(['trinity']);
    expect(returnRelic(one, 'trinity')).toBeNull();
    // A save holds it.
    expect(loanOf(JSON.parse(JSON.stringify(one)))).toEqual(loanOf(one));
  });
});
