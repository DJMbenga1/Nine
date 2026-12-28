import { afterEach, describe, expect, it } from 'vitest';
import { BOARD_IDS, boardOf, completeMillIds, emptyBoard } from '../src/game/board';
import { BALANCE, BALANCE_PRESETS, DEFAULT_BALANCE, DISCARD_VALUES, balanceId, useBalance } from '../src/game/defs';
import { createRun, discardStone, setHoldRound } from '../src/game/game';
import type { GameState, RelicId } from '../src/game/types';
import { discardSlip } from '../src/discardview';
import { classify, type ActionShape } from '../src/intensity';
import { LINES, TOUCH_LINES, arrivalOccasion, createVoice, type Occasion, type Touch, type Visit } from '../src/shopkeeper';
import { stone } from './helpers';

/** A small deterministic stand-in for Math.random. */
function seeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

describe('familiarity lowers a reading by one step at most', () => {
  const linked: ActionShape = { points: 500n, mills: 1, formations: ['linked'], board: [], factor: 3, depth: 3, relics: 4, boons: 0, kept: false };

  it('takes a habitual level-5 action to 4, never to 3', () => {
    expect(classify(linked, { target: 1000n, recent: [] }).level).toBe(5);
    expect(classify(linked, { target: 1000n, recent: [0.5, 0.5, 0.5] }).level).toBe(4);
  });

  it('never drops any reading by more than one step, whatever the history', () => {
    for (const points of [100n, 300n, 450n, 500n, 900n, 1100n, 1600n, 2600n, 4000n]) {
      for (const factor of [1, 3, 4, 12]) {
        for (const depth of [0, 2, 3]) {
          for (const relics of [0, 4, 8]) {
            const shape: ActionShape = { ...linked, points, factor, depth, relics };
            const fresh = classify(shape, { target: 1000n, recent: [] }).level;
            for (const usual of [0.2, 0.5, 1, 2, 4]) {
              const damped = classify(shape, { target: 1000n, recent: [usual, usual, usual] }).level;
              expect(damped, `${points} x${factor} depth ${depth} relics ${relics} usual ${usual}`).toBeGreaterThanOrEqual(fresh - 1);
            }
          }
        }
      }
    }
  });
});

describe('the Shopkeeper never says the same line twice running', () => {
  it('in any pool, the smallest included', () => {
    const repeats: string[] = [];
    for (const occasion of Object.keys(LINES) as Occasion[]) {
      if (LINES[occasion].length < 2) continue;
      for (let seed = 1; seed <= 200; seed++) {
        const voice = createVoice(seeded(seed));
        let last = '';
        for (let i = 0; i < 60; i++) {
          const line = voice.line(occasion);
          if (line === last) repeats.push(`${occasion}, seed ${seed}, line ${i}`);
          last = line;
        }
      }
    }
    expect(repeats).toEqual([]);
  });

  it('nor twice running about the same thing of his', () => {
    const repeats: string[] = [];
    for (const thing of Object.keys(TOUCH_LINES) as Touch[]) {
      if (TOUCH_LINES[thing].length < 2) continue;
      for (let seed = 1; seed <= 100; seed++) {
        const voice = createVoice(seeded(seed));
        let last = '';
        for (let i = 0; i < 30; i++) {
          const line = voice.about(thing);
          if (line === last) repeats.push(`${thing}, seed ${seed}, line ${i}`);
          last = line;
        }
      }
    }
    expect(repeats).toEqual([]);
  });

  it('nor when the ninth night and the Final Omen, which share lines, follow one another', () => {
    // The visit before the Ninth can greet with the ninth's lines and then speak of the Final Omen.
    expect(LINES['final-omen'].some((line) => LINES.ninth.includes(line))).toBe(true);
    const repeats: string[] = [];
    for (let seed = 1; seed <= 300; seed++) {
      const voice = createVoice(seeded(seed));
      const pick = seeded(seed + 7919);
      let last = '';
      for (let i = 0; i < 40; i++) {
        const occasion: Occasion = pick() < 0.4 ? 'ninth' : 'final-omen';
        const line = voice.line(occasion);
        if (line === last) repeats.push(`${occasion}, seed ${seed}, line ${i}`);
        last = line;
      }
    }
    expect(repeats).toEqual([]);
  });

  it('still works through a whole pool before a line comes round again', () => {
    const voice = createVoice(seeded(3));
    for (let round = 0; round < 6; round++) {
      const said = LINES['greater-omen'].map(() => voice.line('greater-omen'));
      expect(new Set(said).size).toBe(LINES['greater-omen'].length);
    }
  });
});

describe('the Third, the Sixth and the Ninth are heard in an Attempt with its Omens', () => {
  const visit = (over: Partial<Visit>): Visit => ({ measure: 4, beyond: false, scored: 300, target: 250, met: true, newLegendary: false, ...over });

  it('shares the visits after the Omen Measures with the milestone lines', () => {
    expect(arrivalOccasion(visit({ measure: 3, overcame: true }), () => 0.1)).toBe('third');
    expect(arrivalOccasion(visit({ measure: 3, overcame: true }), () => 0.9)).toBe('overcome');
    expect(arrivalOccasion(visit({ measure: 6, overcame: true }), () => 0.1)).toBe('sixth');
    expect(arrivalOccasion(visit({ measure: 6, overcame: true, scored: 9999 }), () => 0.9)).toBe('overcome');
    expect(arrivalOccasion(visit({ measure: 8, omen: 'final-omen' }), () => 0.1)).toBe('ninth');
    expect(arrivalOccasion(visit({ measure: 8, omen: 'final-omen' }), () => 0.9)).toBe('final-omen');
  });

  it('keeps the Omen lines where no milestone falls', () => {
    expect(arrivalOccasion(visit({ measure: 2, omen: 'lesser-omen' }), () => 0.1)).toBe('lesser-omen');
    expect(arrivalOccasion(visit({ measure: 5, omen: 'greater-omen' }), () => 0.1)).toBe('greater-omen');
    expect(arrivalOccasion(visit({ measure: 4, overcame: true }), () => 0.1)).toBe('overcome');
    // A first meeting and a new legendary stone still come first.
    expect(arrivalOccasion(visit({ measure: 3, overcame: true, met: false }), () => 0.1)).toBe('first');
    expect(arrivalOccasion(visit({ measure: 8, omen: 'final-omen', newLegendary: true }), () => 0.1)).toBe('legendary');
  });
});

describe('the Undertaker forecast counts the pile the discard leaves', () => {
  const s = (id: string) => stone({ id });
  const per = DISCARD_VALUES.undertaker;

  /** A Measure on its last action, three stones in the pile, the target passed or not. */
  function lastAction(relics: RelicId[], passed: boolean): GameState {
    const run = createRun(7, { challenges: false, instrument: 'astrolabe' });
    const board = emptyBoard(boardOf(run.boardId));
    return {
      ...run,
      hand: [s('a'), s('b')],
      bag: [s('x'), s('y'), s('z')],
      discard: [s('d1'), s('d2'), s('d3')],
      ashes: [],
      board,
      completedMills: completeMillIds(board, run.engravings, boardOf(run.boardId)),
      relics,
      relicsAcquired: relics,
      actions: 1,
      auspices: [],
      score: passed ? 200 : 0,
      scoreExact: passed ? '200' : '0',
      target: 100,
      targetExact: '100',
    };
  }
  const slipOf = (state: GameState) => discardSlip(state, 0)!.lines.map((line) => line.text).join(' | ');

  it('reads the same whether the last action ends the Measure kept, lost or replayed', () => {
    const expected = `The Undertaker: +${per * 3} → +${per * 4} per mill or replay`;
    const cases: [string, GameState][] = [
      ['The Unclosed Door, target passed', lastAction(['the-undertaker', 'the-unclosed-door'], true)],
      ['Hold Measure, target passed', setHoldRound(lastAction(['the-undertaker'], true), true)],
      ['Last Rites, target not reached', lastAction(['the-undertaker', 'last-rites'], false)],
      ['plain, target not reached', lastAction(['the-undertaker'], false)],
    ];
    for (const [label, state] of cases) {
      expect(state.phase, label).toBe('playing');
      const text = slipOf(state);
      expect(text, label).toContain(expected);
      expect(text, label).toContain('Your last action: the Measure ends');
      // The discard itself leaves four stones in the pile, whatever the Measure's end does with them.
      expect(discardStone(state, 0).discard?.pile, label).toBe(4);
    }
  });
});

describe('an unknown ?balance= preset falls back to the default', () => {
  afterEach(() => {
    useBalance(DEFAULT_BALANCE);
  });

  it('refuses the names every object inherits, and keeps the balance in play', () => {
    const before = JSON.stringify({ ...BALANCE, targets: BALANCE.targets });
    for (const name of ['constructor', 'toString', '__proto__', 'hasOwnProperty', 'valueOf', 'isPrototypeOf']) {
      expect(() => useBalance(name), name).not.toThrow();
      expect(useBalance(name), name).toBe(false);
      expect(balanceId, name).toBe(DEFAULT_BALANCE);
      expect(JSON.stringify({ ...BALANCE, targets: BALANCE.targets }), name).toBe(before);
    }
  });

  it('still puts every real preset in play', () => {
    for (const id of Object.keys(BALANCE_PRESETS)) {
      expect(useBalance(id), id).toBe(true);
      expect(balanceId).toBe(id);
    }
  });
});

describe('every board stores its connections low id first', () => {
  it('ring-closing edges and the Nexus spokes included, with no pair twice', () => {
    for (const id of BOARD_IDS) {
      const geometry = boardOf(id);
      const seen = new Set<string>();
      for (const [a, b] of geometry.connections) {
        expect(a, `${id} ${a}-${b}`).toBeLessThan(b);
        expect(seen.has(`${a}:${b}`), `${id} ${a}-${b} twice`).toBe(false);
        seen.add(`${a}:${b}`);
      }
    }
    expect(boardOf('classic').connections).toContainEqual([0, 7]);
    expect(boardOf('nexus').connections).toContainEqual([17, 24]);
  });

  it('keeps every point\'s neighbours as they were', () => {
    const classic = boardOf('classic');
    expect(classic.neighbors[0]).toEqual([1, 7]);
    expect(classic.neighbors[7]).toEqual([0, 6, 15]);
    expect(boardOf('nexus').neighbors[24]).toEqual([17, 19, 21, 23]);
  });
});
