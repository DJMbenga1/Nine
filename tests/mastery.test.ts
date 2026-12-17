/*
 * Formation mastery: practice from completions, studies, breakthroughs, and the Omens that bend them.
 * The rules are in src/game/mastery.ts; the values in FORMATION_DEFS and BREAKTHROUGHS.
 */
import { describe, expect, it } from 'vitest';
import { BOARD_IDS, boardOf, completeMillIds, emptyBoard } from '../src/game/board';
import {
  BREAKTHROUGHS,
  FORMATION_DEFS,
  FORMATION_IDS,
  STUDY_LEVELS,
  STUDY_PRICES,
  STUDY_WEIGHTS,
  breakthroughFactor,
  formationBonus,
  nextBreakthrough,
  standardRetention,
} from '../src/game/defs';
import {
  buyMastery,
  createRun,
  debugLayout,
  leaveShop,
  moveStone,
  placeStone,
  previewMove,
  previewPlace,
  restartRound,
  restockShop,
  setTarget,
} from '../src/game/game';
import {
  breakThrough,
  breakthroughFactors,
  breakthroughReady,
  breakthroughTier,
  completionsOf,
  emptyProgress,
  forget,
  grant,
  practiceFrom,
  practiceNeeded,
  practise,
  progressOf,
  snapshot,
  study,
  studyBonuses,
} from '../src/game/mastery';
import { buildSignals } from '../src/game/affinity';
import { suppressionOf } from '../src/game/omens';
import { toBig } from '../src/game/points';
import { evaluateTransition, type ScoreQuery } from '../src/game/scoring';
import { inventoryReport, rollBays, studyPrice, warePrice } from '../src/game/workshop';
import { STUDY_TAGS } from '../src/game/tags';
import type { ActionResult, ActionScore, BoardId, Color, EngravingId, FormationId, GameState, OmenId, Stone, StudyKind, SynergyTag } from '../src/game/types';
import { stone } from './helpers';

/* ───────────── fixtures ───────────── */

const piece = (id: string, color: Color = 'red', baseValue = 10): Stone => stone({ id, color, baseValue });

/** Score a Classic board laid out by colour, as an action would see it. */
function scoreOf(layout: Record<number, Color>, patch: Partial<ScoreQuery> = {}, omens: OmenId[] = []): ActionScore {
  const board = emptyBoard();
  for (const [pos, color] of Object.entries(layout)) board[Number(pos)] = piece(`s${pos}`, color);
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
    challenge: { suppression: suppressionOf(omens) },
  });
}

const paint = (positions: number[], color: Color = 'red'): Record<number, Color> =>
  Object.fromEntries(positions.map((pos) => [pos, color]));

/** One fixture per formation on the Classic board. Each completes its formation and nothing grander. */
const FIXTURES: Record<FormationId, { layout: Record<number, Color>; patch: Partial<ScoreQuery> }> = {
  simple: { layout: paint([0, 1, 2]), patch: {} },
  double: { layout: paint([0, 1, 2, 6, 7]), patch: {} },
  linked: { layout: paint([0, 1, 2, 3, 4]), patch: { previousCompleted: [0] } },
  restoration: { layout: paint([0, 1, 2]), patch: { scoredLines: [0] } },
  exchange: { layout: paint([0, 1, 3, 11, 19]), patch: { previousCompleted: [0], action: 'move', movedStoneId: 's3', movedFrom: 2 } },
  bridge: { layout: paint([0, 1, 2, 3, 4, 5, 6]), patch: { previousCompleted: [0, 2] } },
  spectrum: {
    layout: { ...paint([0, 1, 2]), ...paint([8, 9, 10], 'blue'), ...paint([16, 17, 18], 'green') },
    patch: { previousCompleted: [0, 4], equilibriumAwarded: true },
  },
  equilibrium: { layout: { ...paint([0, 1, 2]), ...paint([8, 9, 10], 'blue'), ...paint([16, 17, 18]) }, patch: { previousCompleted: [0, 4] } },
  'perfect-ring': { layout: paint([0, 1, 2, 3, 4, 5, 6, 7]), patch: { previousCompleted: [0, 1, 2] } },
};

/** A table to play on: any board, stones laid by colour, a target out of reach. */
function table(
  board: Record<number, Color>,
  hand: Color[],
  opts: { seed?: number; boardId?: BoardId; scoredLines?: number[]; patch?: Partial<GameState> } = {},
): GameState {
  const run = createRun(opts.seed ?? 7, { challenges: false, keepsakes: false, board: opts.boardId ?? 'classic' });
  const geometry = boardOf(run.boardId);
  const cells = emptyBoard(geometry);
  for (const [pos, color] of Object.entries(board)) cells[Number(pos)] = stone({ id: `b${pos}`, color, intrinsic: 'stone', rarity: 'common' });
  return {
    ...run,
    board: cells,
    hand: hand.map((color, i) => stone({ id: `h${i}`, color, intrinsic: 'stone', rarity: 'common' })),
    bag: [...run.bag, ...run.hand].map((entry) => ({ ...entry, intrinsic: 'stone', rarity: 'common' })),
    completedMills: completeMillIds(cells, run.engravings, geometry),
    auspices: [],
    scoredLines: opts.scoredLines ?? [],
    target: 1_000_000_000,
    targetExact: '1000000000',
    actions: 30,
    ...opts.patch,
  };
}

/** The action a debug layout is one short of: a placement, or for Restoration and Exchange a slide. */
function finish(state: GameState, id: FormationId): ActionResult {
  const geometry = boardOf(state.boardId);
  for (let pos = 0; pos < geometry.points.length; pos++) {
    const placed = previewPlace(state, 0, pos);
    if (placed && [...placed.mills.map((m) => m.formation), ...placed.achievements.map((a) => a.id)].includes(id)) return placeStone(state, 0, pos);
    for (const to of geometry.neighbors[pos]) {
      const moved = previewMove(state, pos, to);
      if (moved && [...moved.mills.map((m) => m.formation), ...moved.achievements.map((a) => a.id)].includes(id)) return moveStone(state, pos, to);
    }
  }
  throw new Error(`no action completes ${id} on ${state.boardId}`);
}

const withProgress = (state: GameState, change: (progress: ReturnType<typeof emptyProgress>) => void): GameState => {
  const progress = progressOf(state);
  change(progress);
  return { ...state, progress };
};

/** A Workshop visit with one study-bay offer of the given kind. */
function workshop(offers: { id: FormationId; type?: StudyKind }[], patch: Partial<GameState> = {}): GameState {
  const state = setTarget(createRun(4, { keepsakes: false }), 0);
  expect(state.phase).toBe('shop');
  return { ...state, money: 50, ...patch, shop: { ...state.shop!, mastery: offers.map((offer) => ({ ...offer, sold: false })) } };
}

/* ───────────── the values ───────────── */

describe('formation values', () => {
  it('keeps the playtest table: completions per level, the Level I bonus and the bonus per level', () => {
    const table = Object.fromEntries(FORMATION_IDS.map((id) => [id, [FORMATION_DEFS[id].practice, FORMATION_DEFS[id].base, FORMATION_DEFS[id].perLevel]]));
    expect(table).toEqual({
      simple: [5, 0, 30],
      linked: [4, 38, 56],
      restoration: [4, 15, 40],
      double: [3, 68, 68],
      exchange: [3, 105, 119],
      bridge: [2, 150, 165],
      spectrum: [3, 375, 450],
      equilibrium: [3, 225, 338],
      'perfect-ring': [1, 1000, 1000],
    });
  });

  it('pays base + (level − 1) × per level, with no ceiling', () => {
    expect(formationBonus('restoration', 1)).toBe(15);
    expect(formationBonus('restoration', 3)).toBe(95);
    expect(formationBonus('restoration', 9)).toBe(335);
    expect(formationBonus('linked', 2)).toBe(94);
    expect(formationBonus('linked', 3)).toBe(150);
    expect(formationBonus('perfect-ring', 40)).toBe(1000 + 39 * 1000);
    expect(formationBonus('simple', 1000)).toBe(999 * 30);
  });

  it('keeps five percentage points of standard resonance retention a level, to the cap', () => {
    expect(standardRetention(1)).toBe(50);
    expect(standardRetention(2)).toBe(55);
    expect(standardRetention(11)).toBe(100);
    expect(standardRetention(30)).toBe(100);
  });

  it('prices the three breakthroughs in order, each needing a higher mastery', () => {
    expect(BREAKTHROUGHS.map((b) => [b.tier, b.factor, b.price, b.level])).toEqual([
      [1, 2, 8, 3],
      [2, 3, 12, 5],
      [3, 4, 16, 7],
    ]);
    expect([0, 1, 2, 3].map(breakthroughFactor)).toEqual([1, 2, 3, 4]);
    expect(nextBreakthrough(3)).toBeNull();
    expect(STUDY_PRICES).toEqual({ study: 4, advanced: 8 });
    expect(STUDY_LEVELS).toEqual({ study: 1, advanced: 3 });
    expect(STUDY_WEIGHTS).toEqual({ study: 65, advanced: 25, breakthrough: 20 });
  });
});

/* ───────────── what counts as a completion ───────────── */

describe('completions', () => {
  it('names every formation from its fixture, one practice each', () => {
    for (const id of FORMATION_IDS) {
      const { layout, patch } = FIXTURES[id];
      const scored = scoreOf(layout, patch);
      const earned = completionsOf(scored);
      expect(earned.find((entry) => entry.id === id), id).toEqual({ id, count: 1 });
    }
  });

  it('gives a Double Mill one practice, not one a line, and keeps its bonus per line', () => {
    const scored = scoreOf(FIXTURES.double.layout);
    expect(scored.mills.map((mill) => mill.formation)).toEqual(['double', 'double']);
    expect(completionsOf(scored)).toEqual([{ id: 'double', count: 1 }]);
    // 30 in stones and the Level I Double bonus of 68 on each line.
    expect(scored.mills.map((mill) => mill.total)).toEqual([98, 98]);
  });

  it('gives two Perfect Rings closed at once two practice', () => {
    const scored = scoreOf(paint([...Array(16).keys()]), { previousCompleted: [0, 1, 2, 4, 5, 6], equilibriumAwarded: true });
    expect(scored.achievements.filter((award) => award.id === 'perfect-ring')).toHaveLength(2);
    expect(completionsOf(scored).find((entry) => entry.id === 'perfect-ring')?.count).toBe(2);
  });

  it('earns nothing for resonance, which completes no line', () => {
    // A new mill beside three standing ones: their resonance scores, and only the new line is practised.
    const scored = scoreOf(FIXTURES['perfect-ring'].layout, FIXTURES['perfect-ring'].patch);
    expect(scored.resonance.length).toBeGreaterThan(0);
    expect(completionsOf(scored)).toEqual([
      { id: 'linked', count: 1 },
      { id: 'perfect-ring', count: 1 },
    ]);
  });

  it('earns nothing for retriggers or a rescored stone: only formations count', () => {
    const board = emptyBoard();
    board[0] = stone({ id: 'e', intrinsic: 'eternal', rarity: 'rare' });
    board[1] = stone({ id: 'b' });
    board[2] = stone({ id: 'c' });
    const scored = evaluateTransition({
      board,
      previousCompleted: [],
      scoredLines: [],
      relics: ['the-tripod'],
      millUpgrade: 0,
      firstMillScored: false,
      action: 'place',
      movedStoneId: null,
    });
    expect(scored.mills).toHaveLength(1);
    expect(completionsOf(scored)).toEqual([{ id: 'simple', count: 1 }]);
  });

  it('reads nothing from an action that scored nothing', () => {
    expect(completionsOf(null)).toEqual([]);
    expect(completionsOf(scoreOf(paint([0, 1])))).toEqual([]);
  });
});

/* ───────────── practice and levels ───────────── */

describe('practice', () => {
  const blank = (): GameState => ({ ...createRun(1, { keepsakes: false }), progress: emptyProgress() });

  it('starts every formation at mastery I with no practice', () => {
    const state = createRun(1);
    for (const id of FORMATION_IDS) {
      expect(state.mastery[id]).toBe(1);
      expect(state.progress?.practice[id]).toBe(0);
      expect(state.progress?.breakthroughs[id]).toBe(0);
    }
  });

  it('raises a level after the formation\'s own number of completions, the same at every level', () => {
    for (const id of FORMATION_IDS) {
      const need = practiceNeeded(id);
      const { layout, patch } = FIXTURES[id];
      const scored = scoreOf(layout, patch);
      let state = blank();
      for (let level = 1; level <= 4; level++) {
        for (let n = 1; n <= need; n++) {
          const gains = practise(state, scored);
          const gain = gains.gains.find((entry) => entry.id === id)!;
          expect(gain.from, `${id} ${level}/${n}`).toBe(level);
          expect(gain.to).toBe(n === need ? level + 1 : level);
          state = gains.state;
        }
      }
      expect(state.mastery[id], id).toBe(5);
      expect(progressOf(state).practised[id]).toBe(4);
    }
  });

  it('pays both awards at the current level for three Measures before raising them together', () => {
    let state = blank();
    for (const expected of [600, 600, 600, 1388, 1388, 1388, 2176, 2176, 2176]) {
      const score = scoreOf(FIXTURES.spectrum.layout, { previousCompleted: [0, 4], mastery: state.mastery });
      expect(score.achievements.map(award => award.id)).toEqual(['spectrum', 'equilibrium']);
      expect(score.achievements.reduce((sum, award) => sum + award.points, 0)).toBe(expected);
      state = practise(state, score).state;
    }
    expect(state.mastery).toMatchObject({ spectrum: 4, equilibrium: 4 });
  });

  it('carries practice past a threshold toward the next level', () => {
    // Perfect Ring needs one: two rings at once at 0/1 go up two levels.
    const scored = scoreOf(paint([...Array(16).keys()]), { previousCompleted: [0, 1, 2, 4, 5, 6], equilibriumAwarded: true });
    const gain = practiceFrom(blank(), scored).find((entry) => entry.id === 'perfect-ring')!;
    expect(gain).toEqual({ id: 'perfect-ring', earned: 2, practice: 0, need: 1, from: 1, to: 3 });
    // Simulate a batch of two completions with two of three practice already earned.
    const state = withProgress(blank(), (p) => { p.practice.spectrum = 2; });
    const twice = { ...scored, achievements: [{ id: 'spectrum' as const, points: 150 }, { id: 'spectrum' as const, points: 150 }], mills: [] };
    expect(practiceFrom(state, twice)).toEqual([{ id: 'spectrum', earned: 2, practice: 1, need: 3, from: 1, to: 2 }]);
  });

  it('applies a level reached to the next action, not to the one that reached it', () => {
    let state = table(paint([0, 1, 8, 9]), ['red', 'red']);
    state = withProgress(state, (p) => { p.practice.simple = 4; });
    const first = placeStone(state, 0, 2);
    expect(first.score?.mills[0].formation).toBe('simple');
    // Simple I pays nothing; the level is reached as the action resolves.
    expect(first.score?.mills[0].flats.some((flat) => flat.label === 'Simple Mill')).toBe(false);
    expect(first.practice).toEqual([{ id: 'simple', earned: 1, practice: 0, need: 5, from: 1, to: 2 }]);
    expect(first.state.mastery.simple).toBe(2);
    const second = placeStone(first.state, first.state.hand.findIndex((entry) => entry.id === 'h1'), 10);
    expect(second.score?.mills[0].flats.find((flat) => flat.label === 'Simple Mill')?.amount).toBe(30);
    expect(second.practice).toEqual([{ id: 'simple', earned: 1, practice: 1, need: 5, from: 2, to: 2 }]);
  });

  it('counts completions apart from practice, and keeps both through the Workshop', () => {
    let state = table(paint([0, 1]), ['red']);
    state = placeStone(state, 0, 2).state;
    expect(state.formationCounts.simple).toBe(1);
    expect(state.progress?.practice.simple).toBe(1);
  });

  it('earns practice for every formation, on every board, by playing the action', () => {
    for (const boardId of BOARD_IDS) {
      for (const id of FORMATION_IDS) {
        const laid = debugLayout(table({}, [], { boardId }), id);
        const result = finish(laid, id);
        expect(result.ok, `${boardId} ${id}`).toBe(true);
        const gain = result.practice?.find((entry) => entry.id === id);
        expect(gain?.earned, `${boardId} ${id}`).toBeGreaterThanOrEqual(1);
        expect(result.state.progress?.practice[id] ?? 0, `${boardId} ${id}`).toBe(gain!.practice);
        // Nothing earns practice that the score did not complete.
        const named = new Set([...result.score!.mills.map((m) => m.formation), ...result.score!.achievements.map((a) => a.id)]);
        for (const entry of result.practice ?? []) expect(named.has(entry.id), `${boardId} ${entry.id}`).toBe(true);
      }
    }
  });

  it('reads the progress of a state from before practice existed as studied levels', () => {
    const old: GameState = { ...createRun(2), mastery: { ...createRun(2).mastery, linked: 3, bridge: 2 } };
    delete old.progress;
    const progress = progressOf(old);
    expect(progress.studied.linked).toBe(2);
    expect(progress.studied.bridge).toBe(1);
    expect(progress.practice.linked).toBe(0);
    expect(progress.breakthroughs.linked).toBe(0);
    // An older state plays on: practice is added to it as to any other.
    const learned = practise(old, scoreOf(FIXTURES.linked.layout, FIXTURES.linked.patch)).state;
    expect(learned.progress?.practice.linked).toBe(1);
    expect(learned.mastery.linked).toBe(3);
    // Partial progress, as a hand-edited save might hold, is filled in.
    const partial = { ...createRun(2), progress: { practice: { simple: 2 } } as unknown as GameState['progress'] };
    expect(progressOf(partial).practice).toMatchObject({ simple: 2, linked: 0, 'perfect-ring': 0 });
    expect(breakthroughTier(partial, 'simple')).toBe(0);
  });

  it('previews what an action teaches without changing the state', () => {
    let state = table(paint([0, 1]), ['red']);
    state = withProgress(state, (p) => { p.practice.simple = 4; });
    const before = JSON.stringify(state);
    const preview = previewPlace(state, 0, 2);
    const gains = practiceFrom(state, preview);
    expect(gains).toEqual([{ id: 'simple', earned: 1, practice: 0, need: 5, from: 1, to: 2 }]);
    expect(JSON.stringify(state)).toBe(before);
    expect(placeStone(state, 0, 2).practice).toEqual(gains);
  });

  it('plays the same from the same seed, practice included', () => {
    const play = () => {
      let state = table(paint([0, 1, 8, 9, 16]), ['red', 'red', 'red'], { seed: 31 });
      state = placeStone(state, 0, 2).state;
      state = placeStone(state, 0, 10).state;
      return placeStone(state, 0, 17);
    };
    expect(JSON.stringify(play())).toBe(JSON.stringify(play()));
  });
});

/* ───────────── the Omens ───────────── */

describe('Omens and mastery', () => {
  const owned = { mastery: { double: 5, 'perfect-ring': 4 }, breakthroughs: { double: 2, 'perfect-ring': 1 } };

  it('pays owned mastery and its breakthrough without an Omen', () => {
    const scored = scoreOf(FIXTURES.double.layout, owned);
    // (30 + Double V 340) × 3 on each line.
    expect(scored.mills.map((mill) => mill.total)).toEqual([1110, 1110]);
  });

  it('treats every formation as mastery I under The False Geometry, and silences its breakthrough', () => {
    const scored = scoreOf(FIXTURES.double.layout, owned, ['false-geometry']);
    expect(scored.mills.map((mill) => mill.total)).toEqual([98, 98]);
    expect(scored.mills.every((mill) => !mill.multipliers.some((m) => m.breakthrough))).toBe(true);
    // The Double Mill was still made: it earns its practice.
    expect(completionsOf(scored)).toEqual([{ id: 'double', count: 1 }]);
  });

  it('removes every bonus and breakthrough under The Great Forgetting, and still teaches', () => {
    const scored = scoreOf(FIXTURES.double.layout, owned, ['great-forgetting']);
    expect(scored.mills.map((mill) => mill.total)).toEqual([30, 30]);
    const ring = scoreOf(FIXTURES['perfect-ring'].layout, { ...FIXTURES['perfect-ring'].patch, ...owned }, ['great-forgetting']);
    const award = ring.achievements.find((entry) => entry.id === 'perfect-ring');
    expect(award?.points).toBe(0);
    expect(award?.breakthrough).toBeUndefined();
    expect(completionsOf(ring).map((entry) => entry.id)).toEqual(['linked', 'perfect-ring']);
  });

  it('gives nothing for a formation an Omen prevents', () => {
    const unison = scoreOf(FIXTURES.spectrum.layout, FIXTURES.spectrum.patch, ['unison']);
    expect(completionsOf(unison).map((entry) => entry.id)).toEqual(['simple']);
    const broken = scoreOf(FIXTURES['perfect-ring'].layout, FIXTURES['perfect-ring'].patch, ['broken-circle']);
    expect(completionsOf(broken).map((entry) => entry.id)).toEqual(['linked']);
    // The Narrow Door lets one line of the Double Mill score: a Simple Mill, and no Double.
    const division = scoreOf(FIXTURES.double.layout, {}, ['division']);
    expect(completionsOf(division)).toEqual([{ id: 'simple', count: 1 }]);
    // The Broken Serpent keeps a line from scoring twice: no Restoration is made.
    const serpent = scoreOf(FIXTURES.restoration.layout, FIXTURES.restoration.patch, ['broken-serpent']);
    expect(completionsOf(serpent)).toEqual([]);
  });

  it('never deletes progress: the owned levels return when the Omen passes', () => {
    let state = table(paint([1, 2, 6, 7]), ['red'], {
      patch: { mastery: { ...createRun(1).mastery, double: 5 } },
    });
    state = withProgress(state, (p) => { p.breakthroughs.double = 2; p.practice.double = 2; });
    const omened = { ...state, challenge: { ...state.challenge, measure: { ...state.challenge.measure!, omens: ['false-geometry' as OmenId] } } };
    const played = placeStone(omened, 0, 0);
    // Double I on each line, and no breakthrough, under the Omen.
    for (const mill of played.score!.mills) {
      expect(mill.flats.find((flat) => flat.label === 'Double Mill')?.amount).toBe(68);
      expect(mill.multipliers.some((m) => m.breakthrough)).toBe(false);
    }
    expect(played.state.mastery.double).toBe(6);
    expect(played.state.progress?.breakthroughs.double).toBe(2);
    expect(played.practice).toEqual([{ id: 'double', earned: 1, practice: 0, need: 3, from: 5, to: 6 }]);
  });
});

/* ───────────── breakthroughs in scoring ───────────── */

describe('breakthroughs', () => {
  it('multiplies the whole direct mill, stones and formation bonus, before other multipliers', () => {
    const marks: EngravingId[][] = Array.from({ length: 24 }, () => []);
    marks[2] = ['palimpsest'];
    const board = emptyBoard();
    board[0] = piece('a', 'red', 150);
    board[1] = piece('b', 'red', 120);
    board[2] = piece('c', 'red', 100);
    const scored = evaluateTransition({
      board,
      previousCompleted: [],
      scoredLines: [0],
      relics: ['the-rosetta-stone'],
      millUpgrade: 0,
      firstMillScored: false,
      action: 'place',
      movedStoneId: null,
      engravings: marks,
      mastery: { restoration: 9 },
      breakthroughs: { restoration: 2 },
    });
    const mill = scored.mills[0];
    expect(mill.formation).toBe('restoration');
    // Restoration IX is 15 + 8 × 40 = 335; the Corpus Hermeticum doubles it to 670.
    expect(mill.flats.find((flat) => flat.label === 'Restoration')?.amount).toBe(670);
    expect(mill.multipliers.map((m) => m.label)).toEqual(['Restoration Breakthrough ×3', 'Palimpsest ×2']);
    // (370 + 670) × 3 × 2.
    expect(mill.total).toBe(6240);
    expect(scored.points).toBe(6240);
  });

  it('applies once to each line of a Double Mill', () => {
    const scored = scoreOf(FIXTURES.double.layout, { breakthroughs: { double: 1 } });
    expect(scored.mills.map((mill) => mill.total)).toEqual([196, 196]);
    for (const mill of scored.mills) expect(mill.multipliers.filter((m) => m.breakthrough === 'double')).toHaveLength(1);
    expect(scored.mills[0].multipliers[0].label).toBe('Double Mill Breakthrough ×2');
  });

  it('replaces the previous breakthrough rather than stacking it', () => {
    for (const [tier, factor] of [[1, 2], [2, 3], [3, 4]] as const) {
      const scored = scoreOf(FIXTURES.simple.layout, { breakthroughs: { simple: tier } });
      expect(scored.mills[0].multipliers.map((m) => m.factor)).toEqual([factor]);
      expect(scored.mills[0].total).toBe(30 * factor);
    }
  });

  it('multiplies a board-wide award, never the lines beneath it', () => {
    const scored = scoreOf(FIXTURES['perfect-ring'].layout, { ...FIXTURES['perfect-ring'].patch, breakthroughs: { 'perfect-ring': 3 } });
    const ring = scored.achievements.find((award) => award.id === 'perfect-ring')!;
    expect(ring).toMatchObject({ points: 4000, base: 1000, breakthrough: 4 });
    expect(scored.mills[0].total).toBe(68);
    const spectrum = scoreOf(FIXTURES.spectrum.layout, { ...FIXTURES.spectrum.patch, breakthroughs: { spectrum: 1 } });
    expect(spectrum.achievements[0]).toMatchObject({ id: 'spectrum', points: 750, base: 375, breakthrough: 2 });
    const equilibrium = scoreOf(FIXTURES.equilibrium.layout, { ...FIXTURES.equilibrium.patch, breakthroughs: { equilibrium: 2 } });
    expect(equilibrium.achievements.find((award) => award.id === 'equilibrium')).toMatchObject({ points: 675, base: 225, breakthrough: 3 });
  });

  it('multiplies a Crown of Rings award after the crown, once', () => {
    const scored = scoreOf(FIXTURES['perfect-ring'].layout, {
      ...FIXTURES['perfect-ring'].patch,
      relics: ['crown-of-rings'],
      rings: [1],
      breakthroughs: { 'perfect-ring': 1 },
    });
    // The third ring closed: 1000 × 3, then the breakthrough's ×2.
    expect(scored.achievements.find((award) => award.id === 'perfect-ring')).toMatchObject({ points: 6000, base: 3000, breakthrough: 2 });
  });

  it('lets resonance carry the larger direct score without applying the breakthrough again', () => {
    const plain = scoreOf(FIXTURES['perfect-ring'].layout, { ...FIXTURES['perfect-ring'].patch, ringsAwarded: [true, false, false] });
    const broken = scoreOf(FIXTURES['perfect-ring'].layout, { ...FIXTURES['perfect-ring'].patch, ringsAwarded: [true, false, false], breakthroughs: { linked: 1, simple: 3 } });
    expect(broken.mills[0].total).toBe(plain.mills[0].total * 2);
    expect(broken.resonance.length).toBe(plain.resonance.length);
    // Each recipient keeps a share of the source mill, now twice as large; a Simple breakthrough on
    // the standing lines is not applied to what they receive.
    for (const [i, award] of broken.resonance.entries()) {
      expect(award.points).toBeGreaterThanOrEqual(plain.resonance[i].points * 2 - 1);
      expect(award.points).toBeLessThanOrEqual(plain.resonance[i].points * 2 + 1);
    }
  });

  it('works with exact totals past the safe-integer edge', () => {
    const board = emptyBoard();
    board[0] = piece('a', 'red', 2 ** 52);
    board[1] = piece('b', 'red', 2 ** 52);
    board[2] = piece('c', 'red', 2 ** 52);
    const scored = evaluateTransition({
      board,
      previousCompleted: [],
      scoredLines: [],
      relics: [],
      millUpgrade: 0,
      firstMillScored: false,
      action: 'place',
      movedStoneId: null,
      mastery: { simple: 3 },
      breakthroughs: { simple: 3 },
    });
    const expected = (3n * 2n ** 52n + 60n) * 4n;
    expect(toBig(scored.exact)).toBe(expected);
  });

  it('is never silenced by The Hollow, since it is not a relic', () => {
    const scored = scoreOf(FIXTURES.simple.layout, { breakthroughs: { simple: 1 } }, ['hollow']);
    expect(scored.mills[0].total).toBe(60);
  });
});

/* ───────────── studies and breakthroughs in the Workshop ───────────── */

describe('the study bay', () => {
  it('shows the owned breakthrough in the award and the change from studying', () => {
    const bonus = studyBonuses('spectrum', 3, 4, 1, false);
    expect(bonus).toEqual({ from: 2550, to: 3450, factor: 2 });
    expect(bonus.to - bonus.from).toBe(900);
    expect(studyBonuses('spectrum', 3, 4, 0, false)).toEqual({ from: 1275, to: 1725, factor: 1 });
  });

  it('counts an Advanced Study per Double Mill line, including the Corpus and the current tier once', () => {
    const bonus = studyBonuses('double', 5, 8, 2, true);
    expect(bonus).toEqual({ from: 2040, to: 3264, factor: 3 });
  });

  it('sells a Standard Study for one level at $4, keeping practice and completions', () => {
    let state = workshop([{ id: 'linked', type: 'study' }]);
    state = withProgress(state, (p) => { p.practice.linked = 3; });
    const bought = buyMastery(state, 0);
    expect(bought.ok).toBe(true);
    expect(bought.state.money).toBe(46);
    expect(bought.state.mastery.linked).toBe(2);
    expect(bought.state.progress?.practice.linked).toBe(3);
    expect(bought.state.progress?.studied.linked).toBe(1);
    expect(bought.state.formationCounts.linked).toBe(state.formationCounts.linked);
  });

  it('sells an Advanced Study for three levels at $8', () => {
    const state = withProgress(workshop([{ id: 'restoration', type: 'advanced' }], { mastery: { ...createRun(1).mastery, restoration: 3 } }), (p) => {
      p.practice.restoration = 2;
    });
    const bought = buyMastery(state, 0);
    expect(bought.ok).toBe(true);
    expect(bought.state.money).toBe(42);
    expect(bought.state.mastery.restoration).toBe(6);
    expect(bought.state.progress?.practice.restoration).toBe(2);
    expect(formationBonus('restoration', 6)).toBe(215);
  });

  it('treats an older offer with no kind as a Standard Study', () => {
    const bought = buyMastery(workshop([{ id: 'simple' }]), 0);
    expect(bought.state.mastery.simple).toBe(2);
    expect(bought.state.money).toBe(46);
  });

  it('sells breakthroughs in order, each once its mastery is reached', () => {
    const offer = (mastery: number, tier: number) =>
      withProgress(workshop([{ id: 'restoration', type: 'breakthrough' }], { mastery: { ...createRun(1).mastery, restoration: mastery } }), (p) => {
        p.breakthroughs.restoration = tier;
      });
    expect(buyMastery(offer(2, 0), 0).reason).toBe('not-ready');
    const first = buyMastery(offer(3, 0), 0);
    expect(first.ok).toBe(true);
    expect(first.state.money).toBe(42);
    expect(first.state.progress?.breakthroughs.restoration).toBe(1);
    expect(first.state.mastery.restoration).toBe(3);
    expect(buyMastery(offer(4, 1), 0).reason).toBe('not-ready');
    expect(buyMastery(offer(5, 1), 0).state.money).toBe(38);
    expect(buyMastery(offer(6, 2), 0).reason).toBe('not-ready');
    const third = buyMastery(offer(7, 2), 0);
    expect(third.state.money).toBe(34);
    expect(breakthroughFactors(third.state).restoration).toBe(4);
    // A fourth does not exist.
    expect(buyMastery(offer(20, 3), 0).reason).toBe('not-ready');
  });

  it('judges a breakthrough by owned mastery, however it was reached', () => {
    const studied = study(createRun(1), 'bridge', 2);
    expect(breakthroughReady(studied, 'bridge')?.tier).toBe(1);
    const granted = grant(createRun(1), { bridge: 2 }, 'the-keystone').state;
    expect(breakthroughReady(granted, 'bridge')?.tier).toBe(1);
    const taken = breakThrough(granted, 'bridge');
    expect(breakthroughReady(taken, 'bridge')).toBeNull();
    expect(studyPrice(taken, { id: 'bridge', type: 'breakthrough' })).toBeNull();
    expect(studyPrice(taken, { id: 'bridge', type: 'advanced' })).toBe(8);
  });

  it('allows one study or breakthrough a visit, whatever a restock brings', () => {
    const state = workshop([{ id: 'simple', type: 'study' }, { id: 'linked', type: 'advanced' }]);
    const bought = buyMastery(state, 0);
    expect(buyMastery(bought.state, 1).reason).toBe('sold');
    const restocked = restockShop({ ...bought.state, money: 40 }).state;
    expect(restocked.shop?.mastery).toHaveLength(0);
    const forced = { ...restocked, shop: { ...restocked.shop!, mastery: [{ id: 'simple' as const, sold: false, type: 'breakthrough' as const }] } };
    expect(buyMastery(forced, 0).reason).toBe('sold');
    // The next visit sells again; the level stays.
    expect(leaveShop(bought.state).mastery.simple).toBe(2);
  });

  it('draws the three kinds at about 58 / 22 / 20, and only legal breakthroughs', () => {
    const ready = workshop([], { mastery: { ...createRun(1).mastery, restoration: 3 } });
    const tally = (state: GameState) => {
      const count: Record<StudyKind, number> = { study: 0, advanced: 0, breakthrough: 0 };
      // About a thousand offers each: rolling the whole Workshop is slow on a shared CI machine.
      for (let seed = 1; seed <= 2500; seed++) {
        for (const offer of rollBays(state, { state: seed * 2654435761 >>> 0 }, null).shop.mastery) {
          count[offer.type ?? 'study'] += 1;
          if (offer.type === 'breakthrough') expect(offer.id).toBe('restoration');
        }
      }
      const total = count.study + count.advanced + count.breakthrough;
      return { total, study: count.study / total, advanced: count.advanced / total, breakthrough: count.breakthrough / total };
    };
    const shares = tally(ready);
    expect(shares.total).toBeGreaterThan(500);
    expect(shares.study).toBeCloseTo(0.8 * 65 / 90, 1);
    expect(shares.advanced).toBeCloseTo(0.8 * 25 / 90, 1);
    expect(shares.breakthrough).toBeCloseTo(0.2, 1);
    // With nothing ready the breakthrough's share goes to the studies, in their own proportion.
    const none = tally(workshop([]));
    expect(none.breakthrough).toBe(0);
    expect(none.study).toBeCloseTo(65 / 90, 1);
    expect(none.advanced).toBeCloseTo(25 / 90, 1);
  }, 20_000);

  it('keeps ordinary Studies in the draw after missed breakthroughs, even at the cap', () => {
    const ready = workshop([], { mastery: { ...createRun(1).mastery, simple: 3 } });
    for (const breakthroughMisses of [1, 2, 3]) {
      const state = { ...ready, breakthroughMisses };
      const kinds = new Set<StudyKind>();
      for (let seed = 1; seed <= 128; seed++) {
        const { shop } = rollBays(state, { state: Math.imul(seed, 2654435761) >>> 0 }, null);
        for (const offer of shop.mastery) kinds.add(offer.type ?? 'study');
      }
      expect(kinds).toEqual(new Set(['study', 'advanced', 'breakthrough']));
    }
  });

  it('draws the same case from the same stream', () => {
    const state = workshop([], { mastery: { ...createRun(1).mastery, double: 5 } });
    const a = rollBays(state, { state: 99 }, null);
    const b = rollBays(state, { state: 99 }, null);
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
  });

  it('prices every offer as the case shows it', () => {
    const state = withProgress(workshop([
      { id: 'simple', type: 'study' },
      { id: 'linked', type: 'advanced' },
      { id: 'double', type: 'breakthrough' },
    ], { mastery: { ...createRun(1).mastery, double: 5 } }), (p) => { p.breakthroughs.double = 1; });
    expect([0, 1, 2].map((i) => warePrice(state.shop!, 'mastery', i, state))).toEqual([4, 8, 12]);
    const report = inventoryReport(state);
    expect(report.pools.mastery.some((row) => row.id === 'breakthrough double')).toBe(true);
    expect(report.pools.mastery.some((row) => row.id === 'breakthrough simple')).toBe(false);
  });

  it('leans the practitioner\'s build toward a developed formation', () => {
    const plain = buildSignals(createRun(1));
    const developed = withProgress({ ...createRun(1), mastery: { ...createRun(1).mastery, bridge: 5 } }, (p) => {
      p.studied.bridge = 2;
      p.breakthroughs.bridge = 1;
    });
    const tag = Object.keys(STUDY_TAGS.bridge)[0] as SynergyTag;
    expect(buildSignals(developed)[tag] ?? 0).toBeGreaterThan(plain[tag] ?? 0);
  });
});

/* ───────────── relics that grant mastery ───────────── */

describe('relic-granted mastery', () => {
  it('raises Bridge mastery for The Keystone and keeps the practice already earned', () => {
    let state = table(paint([0, 1, 2, 4, 5, 6]), ['red'], { patch: { relics: ['the-keystone'] } });
    state = withProgress(state, (p) => { p.practice.bridge = 1; });
    const result = placeStone(state, 0, 3);
    expect(result.score?.mills[0].formation).toBe('bridge');
    // One practice reached Bridge II; The Keystone adds a level after it.
    expect(result.practice).toEqual([{ id: 'bridge', earned: 1, practice: 0, need: 2, from: 1, to: 2 }]);
    expect(result.granted).toEqual([{ id: 'bridge', from: 2, to: 3, relic: 'the-keystone' }]);
    expect(result.state.mastery.bridge).toBe(3);
    expect(result.state.progress?.granted.bridge).toBe(1);
    expect(result.state.progress?.practised.bridge).toBe(1);
    // The level a relic gave counts toward a breakthrough like any other.
    expect(breakthroughReady(result.state, 'bridge')?.tier).toBe(1);
  });

  it('raises the four direct masteries for Threefold Pact after Spectrum, practice kept', () => {
    let state = table({ ...paint([0, 1, 2]), ...paint([8, 9, 10], 'blue'), ...paint([16, 17], 'green') }, ['green'], {
      patch: { relics: ['threefold-pact'], equilibriumAwarded: true },
    });
    state = withProgress(state, (p) => { p.practice.linked = 2; });
    const result = placeStone(state, 0, 18);
    expect(result.score?.achievements.some((award) => award.id === 'spectrum')).toBe(true);
    expect(result.granted?.map((entry) => entry.id).sort()).toEqual(['double', 'linked', 'restoration', 'simple']);
    expect(result.state.mastery.linked).toBe(2);
    expect(result.state.progress?.practice.linked).toBe(2);
    expect(result.state.mastery.simple).toBe(2);
  });

  it('gives a Measure begun again back what it taught, and keeps what was bought', () => {
    let state = table(paint([0, 1, 2, 4, 5, 6]), ['red'], { patch: { relics: ['the-keystone'] } });
    state = study(state, 'linked', 1);
    state = withProgress(state, (p) => { p.breakthroughs.linked = 1; p.practice.bridge = 1; });
    state = { ...state, measureStart: snapshot(state) };
    const played = placeStone(state, 0, 3).state;
    expect(played.mastery.bridge).toBe(3);
    const undone = forget(played);
    expect(undone.mastery.bridge).toBe(1);
    expect(undone.progress?.practice.bridge).toBe(1);
    expect(undone.mastery.linked).toBe(2);
    expect(undone.progress?.breakthroughs.linked).toBe(1);
    // A Measure begun again through the game gives the same back.
    const restarted = restartRound(played);
    expect(restarted.mastery.bridge).toBe(1);
    expect(restarted.mastery.linked).toBe(2);
  });
});
