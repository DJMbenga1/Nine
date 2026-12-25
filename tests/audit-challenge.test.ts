import { describe, expect, it } from 'vitest';
import { BOARD_IDS, boardOf, emptyBoard } from '../src/game/board';
import { CHALLENGE_CONFIG, afflictionBudget, drawSchedule, prepareMeasure } from '../src/game/challenge';
import { allStones, createRun, editMeasure, moonCharges, moveStone, placeStone, previewMove, previewPlace } from '../src/game/game';
import { INTRINSIC_IDS, rarityOf } from '../src/game/intrinsic';
import { PALE_TYPES, suppressionOf } from '../src/game/omens';
import { evaluateTransition } from '../src/game/scoring';
import type { BoardId, GameState, IntrinsicId, Stone } from '../src/game/types';
import { arrange, asOrdinary, colorsBySize, stone } from './helpers';

function natured(id: string, intrinsic: IntrinsicId, baseValue = 10): Stone {
  return stone({ id, intrinsic, rarity: rarityOf(intrinsic), baseValue });
}

/** One placement scored on an empty classic board, under The Pale Stone naming `pale`. */
function scorePale(entries: [number, Stone][], pale: IntrinsicId | null, patch: Partial<Parameters<typeof evaluateTransition>[0]> = {}) {
  const board = emptyBoard();
  for (const [pos, entry] of entries) board[pos] = entry;
  return evaluateTransition({
    board,
    previousCompleted: [],
    scoredLines: [],
    relics: [],
    millUpgrade: 0,
    firstMillScored: false,
    action: 'place',
    movedStoneId: null,
    ...patch,
    challenge: { suppression: suppressionOf(pale ? ['pale-stone'] : [], pale) },
  });
}

/** Change one stone of the Attempt, wherever it is. */
function patchStone(state: GameState, id: string, patch: Partial<Stone>): GameState {
  const map = (entry: Stone): Stone => (entry.id === id ? { ...entry, ...patch } : entry);
  return {
    ...state,
    bag: state.bag.map(map),
    hand: state.hand.map(map),
    discard: state.discard.map(map),
    board: state.board.map((entry) => (entry ? map(entry) : null)),
  };
}

function paleMeasure(state: GameState, pale: IntrinsicId): GameState {
  return editMeasure(state, (measure) => ({ ...measure, omens: ['pale-stone'], pale }));
}

function scheduled(seed: number, boardId: BoardId) {
  return { seed, boardId, enabled: true, ...drawSchedule(seed), combinedFrom: null };
}

describe('The Pale Stone can name every nature with an ability (K53)', () => {
  it('draws Moonstone and Eclipse as well as the older natures, and never a plain Stone', () => {
    // A Geode is sealed and a Chimera wears another nature, so neither has a name to silence.
    const abled = INTRINSIC_IDS.filter((id) => !['stone', 'geode', 'chimera'].includes(id)).sort();
    expect([...PALE_TYPES].sort()).toEqual(abled);
    const named = new Set<IntrinsicId>();
    for (let seed = 0; seed <= 2000; seed++) named.add(drawSchedule(seed).pale);
    expect([...named].sort()).toEqual(abled);
  });

  it('falls on Measure III naming Moonstone for some seeds', () => {
    let found: number | null = null;
    for (let seed = 1; seed <= 400 && found === null; seed++) {
      const drawn = drawSchedule(seed);
      if (drawn.schedule[0] === 'pale-stone' && drawn.pale === 'moonstone') found = seed;
    }
    expect(found).not.toBeNull();
    const measure = prepareMeasure(scheduled(found!, 'classic'), 3);
    expect(measure.omens).toEqual(['pale-stone']);
    expect(measure.pale).toBe('moonstone');
  });

  it('stops a charged Moonstone scoring its mill ×2 or ×4', () => {
    const line: [number, Stone][] = [[0, natured('m', 'moonstone')], [1, stone({ id: 'a' })], [2, stone({ id: 'b' })]];
    expect(scorePale(line, 'gold', { moon: { m: 2 } }).points).toBe(120);
    const silenced = scorePale(line, 'moonstone', { moon: { m: 2 } });
    expect(silenced.points).toBe(30);
    expect(silenced.mills[0].multipliers.some((entry) => entry.label.startsWith('Moonstone'))).toBe(false);
  });

  it('stops an Eclipse absorbing the mill it forms', () => {
    const line: [number, Stone][] = [[0, stone({ id: 'a' })], [1, natured('e', 'eclipse')], [2, stone({ id: 'b', baseValue: 21 })]];
    expect(scorePale(line, 'gold', { placedStoneId: 'e' }).absorbed).toEqual(['a', 'b']);
    const silenced = scorePale(line, 'eclipse', { placedStoneId: 'e' });
    expect(silenced.absorbed ?? []).toEqual([]);
    expect(silenced.removed).toEqual([]);
    expect(silenced.rubyGains).toEqual([]);
  });

  it('in play, a silenced Moonstone gathers no charge, and its preview agrees with the slide', () => {
    const run = asOrdinary(createRun(3, { challenges: false }));
    const [primary, other] = colorsBySize(run);
    const [reds, blues] = [primary.ids, other.ids];
    const arranged = patchStone(
      arrange(run, { board: { 9: reds[0], 17: reds[1], 0: reds[2], 12: blues[0] }, actions: 12, target: 100000, relics: [] }),
      reds[0],
      { intrinsic: 'moonstone', rarity: 'rare' },
    );
    // While The Pale Stone names another nature, the same two slides charge it twice and the mill scores ×4.
    let control = paleMeasure(arranged, 'gold');
    for (const [from, to] of [[12, 13], [13, 14]] as const) control = moveStone(control, from, to).state;
    expect(moonCharges(control, reds[0])).toBe(2);
    expect(moveStone(control, 0, 1).score?.mills.find((entry) => entry.millId === 12)?.multipliers.map((entry) => entry.label)).toContain('Moonstone ×4');
    let state = paleMeasure(arranged, 'moonstone');
    for (const [from, to] of [[12, 13], [13, 14]] as const) {
      const moved = moveStone(state, from, to);
      expect(moved.ok).toBe(true);
      expect(moved.score?.mills).toHaveLength(0);
      state = moved.state;
      expect(moonCharges(state, reds[0])).toBe(0);
    }
    // Slide the red at 0 into 1: the line 1·9·17 forms through the Moonstone, with no multiplier of its own.
    const preview = previewMove(state, 0, 1);
    const formed = moveStone(state, 0, 1);
    expect(formed.score).toEqual(preview);
    const mill = formed.score?.mills.find((entry) => entry.millId === 12);
    expect(mill).toBeDefined();
    expect(mill!.multipliers.some((entry) => entry.label.startsWith('Moonstone'))).toBe(false);
  });

  it('in play, a silenced Eclipse leaves the stones of its mill on the board, as its preview says', () => {
    const run = asOrdinary(createRun(7, { challenges: false }));
    const reds = colorsBySize(run)[0].ids;
    const arranged = patchStone(
      arrange(run, { board: { 0: reds[0], 2: reds[1] }, hand: [reds[2]], actions: 5, target: 100000, relics: [] }),
      reds[2],
      { intrinsic: 'eclipse', rarity: 'legendary', baseValue: 10 },
    );
    // While The Pale Stone names another nature, the same placement takes in both stones of its mill.
    expect(placeStone(paleMeasure(arranged, 'gold'), 0, 1).score?.absorbed).toEqual(expect.arrayContaining([reds[0], reds[1]]));
    const state = paleMeasure(arranged, 'eclipse');
    const preview = previewPlace(state, 0, 1);
    const placed = placeStone(state, 0, 1);
    expect(placed.ok).toBe(true);
    expect(placed.score).toEqual(preview);
    expect(placed.score?.mills).toHaveLength(1);
    expect(placed.score?.absorbed ?? []).toEqual([]);
    expect(placed.state.board[0]?.id).toBe(reds[0]);
    expect(placed.state.board[2]?.id).toBe(reds[1]);
    expect(placed.state.board[1]?.baseValue).toBe(10);
    expect(allStones(placed.state)).toHaveLength(allStones(state).length);
  });
});

describe('Afflictions Beyond the Ninth carry on from the Ninth (K54)', () => {
  it('never lowers the budget range after the Ninth, and raises it step by step', () => {
    for (const boardId of BOARD_IDS) {
      const points = boardOf(boardId).points.length;
      let last = afflictionBudget(points, CHALLENGE_CONFIG.afflictions[9]!.range!, 9);
      for (const step of CHALLENGE_CONFIG.endless) {
        const range = afflictionBudget(points, step.range, step.from);
        expect(range[0], `${boardId} from ${step.from}`).toBeGreaterThanOrEqual(last[0]);
        expect(range[1], `${boardId} from ${step.from}`).toBeGreaterThanOrEqual(last[1]);
        last = range;
      }
    }
  });

  it('draws heavier Measures from X on than on VIII, and heavier still as the Measures go on', () => {
    for (const boardId of BOARD_IDS) {
      const averages = [8, 10, 16, 22, 28].map((round) => {
        let total = 0;
        let count = 0;
        for (let seed = 1; seed <= 60; seed++) {
          const measure = prepareMeasure(scheduled(seed, boardId), round);
          expect(measure.kind, `${boardId}/${seed} M${round}`).toBe('affliction');
          total += measure.report.budget;
          count += 1;
        }
        return total / count;
      });
      for (let index = 1; index < averages.length; index++) {
        expect(averages[index], `${boardId}: ${averages.map((value) => value.toFixed(2)).join(' ')}`).toBeGreaterThanOrEqual(averages[index - 1]);
      }
    }
  });

  it('draws three kinds Beyond the Ninth about as often as on the Ninth', () => {
    for (const boardId of BOARD_IDS) {
      let triples = 0;
      let measures = 0;
      for (let seed = 1; seed <= 60; seed++) {
        for (const round of [10, 11, 13, 14]) {
          const measure = prepareMeasure(scheduled(seed, boardId), round);
          measures += 1;
          expect(measure.afflictions.length).toBeLessThanOrEqual(3);
          if (measure.afflictions.length === 3) triples += 1;
        }
      }
      expect(triples / measures, boardId).toBeGreaterThan(0.6);
    }
  });
});

describe('Discord and Severance never share a Measure (K55)', () => {
  it('keeps them apart whichever is drawn first, on every board through Measure XXX', () => {
    for (const boardId of BOARD_IDS) {
      for (let seed = 1; seed <= 60; seed++) {
        const source = scheduled(seed, boardId);
        for (let round = 1; round <= 30; round++) {
          const { afflictions } = prepareMeasure(source, round);
          expect(afflictions.includes('discord') && afflictions.includes('severance'), `${boardId}/${seed} M${round}: ${afflictions.join(',')}`).toBe(false);
        }
      }
    }
  }, 30_000);

  it('gives seed 38 a Severance and no Discord on Measure VII, where Severance came second', () => {
    const measure = prepareMeasure(scheduled(38, 'classic'), 7);
    expect(measure.afflictions.slice(0, 2)).toEqual(['seal', 'severance']);
    expect(measure.afflictions).not.toContain('discord');
    expect(measure.discord).toEqual([]);
  });
});
