/*
 * Exchange, Bridge and Reflection: the three formations that make nine. Classic lines used below:
 *   0 outer north [0,1,2]   3 outer west [6,7,0]   4 middle north [8,9,10]   6 middle south [12,13,14]
 *   7 middle west [14,15,8] 8 inner north [16,17,18] 11 inner west [22,23,16] 12 north file [1,9,17]
 *   15 west file [7,15,23]
 */
import { describe, expect, it } from 'vitest';
import { BOARD_IDS, boardOf, completeMillIds, inversionOf, emptyBoard, type BoardGeometry } from '../src/game/board';
import {
  BALANCE,
  BOARD_FORMATIONS,
  DIRECT_FORMATIONS,
  FORMATION_DEFS,
  FORMATION_IDS,
  FORMATION_ROWS,
  PACT_FORMATIONS,
  RELIC_DEFS,
  RELIC_IDS,
  canOwn,
  relicPrice,
  emptyFormationLevels,
  formationBonus,
  formationLevels,
} from '../src/game/defs';
import {
  activeRelics,
  answeringRelics,
  buyMastery,
  buyRelic,
  createRun,
  debugLayout,
  editMeasure,
  forceChallenge,
  leaveShop,
  moveStone,
  placeStone,
  previewMove,
  previewPlace,
  restartRound,
  setTarget,
} from '../src/game/game';
import { formationsScored } from '../src/game/instruments';
import { completionsOf, progressOf } from '../src/game/mastery';
import { suppressionOf } from '../src/game/omens';
import { disjointTriple, evaluateTransition, linksStanding, type ScoreQuery } from '../src/game/scoring';
import { sealsOpenedBy, SEAL_DEFS } from '../src/game/challenge';
import { RELIC_TAGS, STUDY_TAGS, SYNERGY_TAGS } from '../src/game/tags';
import { RELIC_ART } from '../src/art/relic-art';
import { relicMedallion } from '../src/art';
import { fetchRelicArt } from '../src/art/sigils';
import { RELIC_FLAVOR } from '../src/lore';
import type { ActionScore, BoardId, Color, GameState, OmenId, Stone } from '../src/game/types';
import { stone } from './helpers';
import { reckon, totalOf } from '../src/reckoning';

// The relics' drawings follow the game in a chunk of their own; the game fetches them as it opens.
await fetchRelicArt();

const red = (id: string, extra: Partial<Stone> = {}): Stone => stone({ id, color: 'red', ...extra });
const blue = (id: string): Stone => stone({ id, color: 'blue' });
const green = (id: string): Stone => stone({ id, color: 'green' });

/** One direct action, scored alone. The board is the board after the action. */
function score(
  entries: [number, Stone][],
  patch: Partial<ScoreQuery> = {},
  omens: OmenId[] = [],
  geometry: BoardGeometry = boardOf('classic'),
): ActionScore {
  const board = emptyBoard(geometry);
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
    geometry,
    ...patch,
    ...(omens.length ? { challenge: { suppression: suppressionOf(omens) } } : {}),
  });
}

const reds = (positions: number[], prefix = 'r'): [number, Stone][] => positions.map((pos) => [pos, red(`${prefix}${pos}`)]);
const flat = (result: ActionScore, label: string) => result.mills.flatMap((mill) => mill.flats).filter((entry) => entry.label === label);

/**
 * A real Attempt with a board and hand laid out by hand: every stone ordinary and of the color asked,
 * the Measure's target out of reach so nothing ends it, and the standing lines read from the board.
 * The run's own opening hand goes back to the bottom of the bag, so the whole twelve-stone collection
 * stays in play, and the Measure lays no Auspices.
 */
function table(
  board: Record<number, Color>,
  hand: Color[],
  opts: { seed?: number; boardId?: BoardId; scoredLines?: number[]; actions?: number; patch?: Partial<GameState> } = {},
): GameState {
  const run = createRun(opts.seed ?? 7, { challenges: false, board: opts.boardId ?? 'classic' });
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
    target: 1_000_000,
    targetExact: '1000000',
    actions: opts.actions ?? 12,
    ...opts.patch,
  };
}

/** Numbers from 0 to 1, the same every run. */
function seeded(seed: number): () => number {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const allRed = (positions: number[]): Record<number, Color> => Object.fromEntries(positions.map((pos) => [pos, 'red' as Color]));

/** The parts of a score that must not differ between the forecast and the action itself. */
function essence(result: ActionScore | null | undefined) {
  if (!result) return null;
  return {
    points: result.exact ?? String(result.points),
    mills: result.mills.map((mill) => ({ id: mill.millId, formation: mill.formation, linked: mill.linked, joins: mill.joins, leaves: mill.leaves, total: mill.exact ?? mill.total })),
    achievements: result.achievements,
    resonance: result.resonance.map((award) => [award.millId, award.points]),
  };
}

describe('nine formations', () => {
  it('lists nine formations in three rows, and names a line by six of them', () => {
    expect(FORMATION_IDS).toHaveLength(9);
    expect(FORMATION_ROWS).toEqual([
      ['simple', 'restoration', 'linked'],
      ['double', 'exchange', 'bridge'],
      ['reflection', 'spectrum', 'perfect-ring'],
    ]);
    expect([...DIRECT_FORMATIONS].sort()).toEqual(['bridge', 'double', 'exchange', 'linked', 'restoration', 'simple']);
    // Threefold Pact still raises the four its text names, and no others.
    expect(PACT_FORMATIONS).toEqual(['simple', 'double', 'linked', 'restoration']);
    for (const id of FORMATION_IDS) {
      expect(STUDY_TAGS[id]).toBeDefined();
      expect(SYNERGY_TAGS).toContain(id);
      expect(FORMATION_DEFS[id].requirement.length).toBeGreaterThan(10);
    }
    expect(formationBonus('exchange', 1)).toBe(105);
    expect(formationBonus('bridge', 1)).toBe(150);
    expect(formationBonus('reflection', 1)).toBe(300);
    expect(formationBonus('reflection', 2)).toBe(750);
    expect(formationBonus('reflection', 3)).toBe(1200);
    // (105 + 2 × 120), doubled by the Corpus Hermeticum.
    expect(formationBonus('exchange', 3, true)).toBe(690);
  });
});

describe('Exchange', () => {
  // Outer north stood; its middle stone slides down the north file to finish middle north.
  const slid: [number, Stone][] = [[0, red('a')], [2, red('c')], [8, red('d')], [9, red('m')], [10, red('e')]];
  const move = { action: 'move' as const, movedStoneId: 'm', movedFrom: 1, previousCompleted: [0], scoredLines: [0] };

  it('is a stone slid out of a standing mill that completes a different, new mill', () => {
    const result = score(slid, move);
    expect(result.mills.map((mill) => [mill.millId, mill.formation])).toEqual([[4, 'exchange']]);
    expect(result.mills[0].leaves).toEqual([0]);
    expect(result.mills[0].linked).toBe(false);
    expect(flat(result, 'Exchange')).toEqual([{ label: 'Exchange', amount: 105 }]);
    // Without the origin, the mills that stood and no longer stand are the ones it left.
    expect(score(slid, { ...move, movedFrom: undefined }).mills[0].formation).toBe('exchange');
  });

  it('is never made by placing a stone', () => {
    const placed = score([[0, red('a')], [1, red('b')], [2, red('c')], [8, red('d')], [9, red('p')], [10, red('e')]], {
      previousCompleted: [0],
      placedStoneId: 'p',
    });
    expect(placed.mills[0].formation).toBe('simple');
  });

  it('needs the moved stone to have stood in a mill', () => {
    // Outer north never stood (no stone at 0): the slide is an ordinary move that completes a Simple Mill.
    const loose = score([[2, red('c')], [8, red('d')], [9, red('m')], [10, red('e')]], { ...move, previousCompleted: [], scoredLines: [] });
    expect(loose.mills[0].formation).toBe('simple');
  });

  it('cannot be farmed: sliding back and forth is Restoration both ways', () => {
    let state = table(allRed([0, 1, 2, 8, 10]), [], { scoredLines: [0] });
    const there = moveStone(state, 1, 9);
    expect(there.ok).toBe(true);
    expect(there.score?.mills.map((mill) => mill.formation)).toEqual(['exchange']);
    state = there.state;
    const back = moveStone(state, 9, 1);
    expect(back.score?.mills.map((mill) => [mill.millId, mill.formation])).toEqual([[0, 'restoration']]);
    const again = moveStone(back.state, 1, 9);
    expect(again.score?.mills.map((mill) => [mill.millId, mill.formation])).toEqual([[4, 'restoration']]);
    expect(again.state.formationCounts.exchange).toBe(1);
    expect(again.state.formationCounts.restoration).toBe(2);
  });

  it('scores two Restorations but earns one practice when a Weaver stone slides back into both lines', () => {
    const state = table(allRed([0, 1, 3, 4]), ['red'], { boardId: 'weaver', patch: { relics: [] } });
    const first = placeStone(state, 0, 2);
    expect(first.score?.double).toBe(true);
    const away = moveStone(first.state, 2, 10);
    expect(away.state.completedMills).toEqual([]);
    const preview = previewMove(away.state, 10, 2);
    const back = moveStone(away.state, 10, 2);
    expect(preview?.double).toBe(false);
    expect(essence(preview)).toEqual(essence(back.score));
    expect(back.score?.double).toBe(false);
    expect(back.score?.mills.map(m => [m.formation, m.reformed, m.total])).toEqual([
      ['restoration', true, 45],
      ['restoration', true, 35],
    ]);
    expect(back.practice).toMatchObject([{ id: 'restoration', earned: 1, practice: 1, need: 4 }]);
    expect(progressOf(back.state).practice).toMatchObject({ double: 1, restoration: 1 });
    expect(back.state.formationCounts).toMatchObject({ double: 1, restoration: 2 });
    expect(back.state.roundFormationCounts).toMatchObject({ double: 1, restoration: 2 });
    expect(back.state).toMatchObject({ totalDoubles: 1, roundDoubles: 1 });
  });

  it('uses Restoration mastery for both lines before granting the next level', () => {
    const state = table(allRed([1, 2, 6, 7]), ['red'], { scoredLines: [0, 3], patch: { relics: [] } });
    state.mastery.restoration = 3;
    state.progress = progressOf(state);
    state.progress.practice.restoration = 3;
    state.progress.breakthroughs.restoration = 1;
    const played = placeStone(state, 0, 0);
    // Restoration III adds 95 to each line. The shared stone pays on the first.
    expect(played.score?.mills.map(m => m.total)).toEqual([250, 230]);
    expect(played.practice).toMatchObject([{ id: 'restoration', earned: 1, from: 3, to: 4, practice: 0 }]);
    expect(progressOf(played.state).practice.double).toBe(0);
  });

  it.each([0, 3])('keeps one Double Mill practice when only line %i has scored this Measure', (old) => {
    const state = table(allRed([1, 2, 6, 7]), ['red'], { scoredLines: [old], patch: { relics: [] } });
    const preview = previewPlace(state, 0, 0);
    const played = placeStone(state, 0, 0);
    expect(essence(preview)).toEqual(essence(played.score));
    expect(played.score?.double).toBe(true);
    expect(played.score?.mills.map(m => [m.millId, m.formation, m.reformed])).toEqual([
      [0, 'double', old === 0],
      [3, 'double', old === 3],
    ]);
    expect(played.practice).toMatchObject([{ id: 'double', earned: 1, need: 3 }]);
    expect(played.state.formationCounts).toMatchObject({ double: 1, restoration: 0 });
  });

  it('keeps Double Mill when the slide completes two lines at once', () => {
    // Weaver: the north file stood; its stone at 1 slides to the corner 0 and closes outer west and the
    // northwest diagonal together.
    const weaver = boardOf('weaver');
    const result = score(
      [[9, red('f9')], [17, red('f17')], [0, red('m')], [6, red('w6')], [7, red('w7')], [8, red('d8')], [16, red('d16')]],
      { action: 'move', movedStoneId: 'm', movedFrom: 1, previousCompleted: [12] },
      [],
      weaver,
    );
    expect(result.mills.map((mill) => mill.formation)).toEqual(['double', 'double']);
    expect(result.double).toBe(true);
    expect(flat(result, 'Exchange')).toEqual([]);
  });

  it('outranks Bridge, and an Exchange onto a standing mill crowns as a Linked Mill did', () => {
    // Middle north stood beside middle west (sharing 8). The stone at 9 leaves for 15 and completes the
    // west file between outer west and inner west: a Bridge in shape, an Exchange by name.
    const result = score(
      [...reds([6, 7, 0, 22, 23, 16, 8, 10, 14]), [15, red('m')]],
      { action: 'move', movedStoneId: 'm', movedFrom: 9, previousCompleted: [3, 4, 7, 11], scoredLines: [4] },
    );
    const west = result.mills.find((mill) => mill.millId === 15);
    expect(result.mills.map((mill) => mill.millId).sort((a, b) => a - b)).toEqual([15]);
    expect(west?.formation).toBe('exchange');
    expect(west?.linked).toBe(true);
    expect(linksStanding(west!)).toBe(true);
  });

  it('respects every movement restriction', () => {
    const base = () => table(allRed([0, 1, 2, 8, 10]), [], { scoredLines: [0] });
    const fixed = forceChallenge(table({}, []), { omens: ['fixed-form'] });
    const laid = { ...base(), challenge: fixed.challenge };
    expect(moveStone(laid, 1, 9)).toMatchObject({ ok: false, reason: 'fixed' });
    expect(previewMove(laid, 1, 9)).toBeNull();
    const plain = forceChallenge(table({}, []), { omens: [] });
    const bound = editMeasure({ ...base(), challenge: plain.challenge }, (measure) => ({ ...measure, bound: [1] }));
    expect(moveStone(bound, 1, 9)).toMatchObject({ ok: false, reason: 'bound' });
    const severed = editMeasure({ ...base(), challenge: plain.challenge }, (measure) => ({ ...measure, severed: [[1, 9]] }));
    expect(moveStone(severed, 1, 9)).toMatchObject({ ok: false, reason: 'severed' });
  });

  it('respects scoring suppression: The Still Air halves it, The Great Forgetting removes its bonus', () => {
    const still = score(slid, move, ['stillness']);
    expect(still.mills[0].formation).toBe('exchange');
    expect(still.mills[0].penalties).toContain('The Still Air ×½');
    const forgotten = score(slid, move, ['great-forgetting']);
    expect(forgotten.mills[0].formation).toBe('exchange');
    expect(flat(forgotten, 'Exchange')).toEqual([]);
    expect(score(slid, { ...move, mastery: { exchange: 4 } }, ['false-geometry']).mills[0].flats.find((entry) => entry.label === 'Exchange')?.amount).toBe(105);
  });
});

describe('Bridge', () => {
  // Outer west and inner west stand apart; the west file between them is completed at 15.
  const span: [number, Stone][] = [...reds([6, 7, 0, 22, 23, 16]), [15, red('p')]];

  it('joins two separate standing mills, sharing a different stone with each', () => {
    const result = score(span, { previousCompleted: [3, 11], placedStoneId: 'p' });
    expect(result.mills.map((mill) => [mill.millId, mill.formation])).toEqual([[15, 'bridge']]);
    expect(result.mills[0].joins).toEqual([3, 11]);
    expect(result.mills[0].linked).toBe(true);
    expect(flat(result, 'Bridge')).toEqual([{ label: 'Bridge', amount: 150 }]);
  });

  it('can be made by a move as well as a placement', () => {
    // A loose stone at 8 slides into 15: no mill stood through 8, so nothing is exchanged.
    const result = score(span, { action: 'move', movedStoneId: 'p', movedFrom: 8, previousCompleted: [3, 11] });
    expect(result.mills[0].formation).toBe('bridge');
  });

  it('is only a Linked Mill when it touches one standing mill', () => {
    const one = score([...reds([6, 7, 0, 23]), [15, red('p')]], { previousCompleted: [3] });
    expect(one.mills[0].formation).toBe('linked');
  });

  it('needs two mills that share no stone, met at different stones', () => {
    // Weaver: outer north and outer west share the corner 0. The northwest diagonal touches both at 0.
    const weaver = boardOf('weaver');
    const result = score([...reds([0, 1, 2, 6, 7, 16]), [8, red('p')]], { previousCompleted: [0, 3] }, [], weaver);
    expect(result.mills.map((mill) => [mill.millId, mill.formation])).toEqual([[16, 'linked']]);
  });

  it('is a Linked Mill when the two mills were already joined through others', () => {
    // Outer west reaches inner west round the north: outer north, the north file, inner north.
    const linked = score(
      [...reds([6, 7, 0, 1, 2, 9, 17, 16, 18, 22, 23]), [15, red('p')]],
      { previousCompleted: [0, 3, 8, 11, 12] },
    );
    expect(linked.mills.map((mill) => [mill.millId, mill.formation])).toEqual([[15, 'linked']]);
    // Weaver: the two diagonals are joined through outer north, until it is gone.
    const weaver = boardOf('weaver');
    const diagonals = [...reds([0, 8, 16, 2, 10, 18]), [17, red('p')]] as [number, Stone][];
    expect(score([...diagonals, [1, red('n')]], { previousCompleted: [0, 16, 17] }, [], weaver).mills[0].formation).toBe('linked');
    expect(score(diagonals, { previousCompleted: [16, 17] }, [], weaver).mills[0].formation).toBe('bridge');
  });

  it('needs both mills standing before and after the action', () => {
    // Inner west stood before but not after (a stone is gone from 22): only outer west supports.
    const broken = score([...reds([6, 7, 0, 23, 16]), [15, red('p')]], { previousCompleted: [3, 11] });
    expect(broken.mills[0].formation).toBe('linked');
    // Completed by the same action, inner west is a second new line: a Double Mill, not a Bridge.
    const together = score(span, { previousCompleted: [3] });
    expect(together.mills.map((mill) => mill.formation)).toEqual(['double', 'double']);
  });

  it('is one Bridge however many pairs it joins', () => {
    // Weaver: inner north meets inner west and the northwest diagonal at 16, inner east and the
    // northeast diagonal at 18. Four pairs qualify; one Bridge is scored and named by its lowest pair.
    const weaver = boardOf('weaver');
    const result = score([...reds([22, 23, 16, 0, 8, 18, 19, 20, 2, 10]), [17, red('p')]], { previousCompleted: [9, 11, 16, 17] }, [], weaver);
    expect(result.mills).toHaveLength(1);
    expect(result.mills[0].formation).toBe('bridge');
    expect(result.mills[0].joins).toEqual([9, 11]);
    expect(flat(result, 'Bridge')).toHaveLength(1);
    // Resonance reaches each of the four once.
    expect(result.resonance.map((award) => award.millId).sort((a, b) => a - b)).toEqual([9, 11, 16, 17]);
  });

  it('is a Restoration when the connecting line has scored this Measure', () => {
    const restored = score(span, { previousCompleted: [3, 11], scoredLines: [15] });
    expect(restored.mills[0].formation).toBe('restoration');
  });

  it('sends resonance through both mills it joins, once each, at its own retention', () => {
    const plain = score(span, { previousCompleted: [3, 11] });
    expect(plain.resonance.map((award) => [award.millId, award.retention])).toEqual([[3, 50], [11, 50]]);
    const studied = score(span, { previousCompleted: [3, 11], mastery: { bridge: 3, linked: 1 } });
    expect(studied.resonance.map((award) => award.retention)).toEqual([60, 60]);
    // The Monochord reads a Bridge as linked: three times the pulse.
    const crowned = score(span, { previousCompleted: [3, 11], relics: ['harmonic-crown'] });
    expect(crowned.relics).toContain('harmonic-crown');
    expect(crowned.resonance[0].points).toBe(plain.resonance[0].points * 3);
    // The Great Silence: no resonance, but still a Bridge.
    const silent = score(span, { previousCompleted: [3, 11] }, ['great-silence']);
    expect(silent.mills[0].formation).toBe('bridge');
    expect(silent.resonance).toEqual([]);
  });

  it('opens the Harmonic Seal, as a Linked Mill does', () => {
    expect(SEAL_DEFS.harmonic.condition).toContain('Bridge');
    const result = score(span, { previousCompleted: [3, 11] });
    const opened = sealsOpenedBy({ seals: [{ kind: 'harmonic', pos: 5, open: false }] } as never, result);
    expect(opened).toHaveLength(1);
  });
});

describe('Reflection', () => {
  const pair = reds([0, 1, 2, 4, 5, 6]);

  it('pays for two distinct opposing mills of one color and highlights both', () => {
    const result = score(pair, { previousCompleted: [0] });
    expect(result.achievements).toEqual([{ id: 'reflection', mills: [0, 2], points: 300 }]);
    expect(result.points).toBe(60 + 300);
    expect(result.highlight.map(line => line.millId).sort()).toEqual([0, 2]);
    expect(score(reds([0, 1, 2, 12, 13, 14]), { previousCompleted: [0] }).achievements).toEqual([]);
    expect(score([...reds([0, 1, 2]), [4, blue('a')], [5, blue('b')], [6, blue('c')]]).achievements).toEqual([]);
    expect(score(reds([0, 1, 2, 12, 13, 14, 22, 23, 16])).achievements).toEqual([]);
  });

  it('scores a Linked Mill when a red file meets the new red side opposite a red mill', () => {
    const start = table(allRed([0, 1, 2, 4, 5, 13, 21]), ['red'], {
      patch: { relics: ['the-tripod', 'the-silver-diptych', 'the-memory-glass'] },
    });
    const result = placeStone(start, 0, 6);
    expect(result.score).toEqual(previewPlace(start, 0, 6));
    expect(result.score?.mills).toMatchObject([{ formation: 'linked', joins: [14] }]);
    expect(result.score?.achievements).toEqual([]);
    expect(result.score?.diptych).toBeUndefined();
    expect(result.score?.relics).not.toContain('the-tripod');
    expect(result.practice?.map(g => g.id)).toEqual(['linked']);
    expect(result.state.roundFormationCounts).toMatchObject({ linked: 1, reflection: 0 });
    expect(result.state.reflectionPairs).toBeUndefined();
  });

  it.each([9, 13])('allows a lone neighbor of either color at %i beside either mill', pos => {
    const query = { previousCompleted: [0] };
    expect(score([...pair, [pos, red('extra')]], query).mills[0].formation).toBe('reflection');
    expect(score([...pair, [pos, blue('extra')]], query).mills[0].formation).toBe('reflection');
  });

  it('scores Double Mill when the bottom center completes the side and its matching file together', () => {
    const start = table(allRed([0, 1, 2, 4, 6, 13, 21]), ['red']);
    const result = placeStone(start, 0, 5);
    expect(result.score).toEqual(previewPlace(start, 0, 5));
    expect(result.score?.mills.map(m => m.formation)).toEqual(['double', 'double']);
    expect(result.score?.achievements).toEqual([]);
  });

  it('blocks Reflection if the older mill shares a stone with another mill of its color', () => {
    const result = score([...pair, ...reds([9, 17])], { previousCompleted: [0, 12] });
    expect(result.mills[0].formation).toBe('simple');
  });

  it('uses the resolved color of wild mills, and excludes two colorless Trinities', () => {
    const wild = score([...reds([0, 1, 2, 4, 6]), [5, stone({ id: 'wild', color: 'prismatic' })]]);
    expect(wild.achievements[0]?.mills).toEqual([0, 2]);
    const mixed = score([[0, red('a')], [1, blue('b')], [2, green('c')], [4, red('d')], [5, blue('e')], [6, green('f')]], { relics: ['trinity'] });
    expect(mixed.mills).toHaveLength(2);
    expect(mixed.achievements).toEqual([]);
  });

  it.each(BOARD_IDS)('scores a red pair and a green pair with separate practice and relics on %s', boardId => {
    const start = table({
      ...allRed([0, 1, 2, 4, 5]), 8: 'green', 9: 'green', 10: 'green', 12: 'green', 13: 'green',
    }, ['red', 'green'], {
      boardId, scoredLines: [0, 4], patch: { relics: ['the-silver-diptych', 'the-memory-glass'] },
    });
    const redPair = placeStone(start, 0, 6);
    expect(redPair.score?.achievements).toEqual([{ id: 'reflection', mills: [0, 2], points: 300 }]);
    const before = JSON.stringify(redPair.state);
    const preview = previewPlace(redPair.state, 1, 14);
    expect(JSON.stringify(redPair.state)).toBe(before);
    const greenPair = placeStone(JSON.parse(before), 1, 14);
    expect(greenPair.score).toEqual(preview);
    expect(greenPair.score?.achievements).toEqual([{ id: 'reflection', mills: [4, 6], points: 300 }]);
    expect(greenPair.score?.diptych?.map(line => line.millId)).toEqual([4]);
    expect(greenPair.state.relicGrowth?.['the-memory-glass']).toBe(80);
    expect(greenPair.state.roundFormationCounts.reflection).toBe(2);
    expect(greenPair.state.formationCounts.reflection).toBe(2);
    expect(greenPair.state.reflectionPairs).toEqual([0, 4]);
    expect(greenPair.practice?.find(g => g.id === 'reflection')).toMatchObject({ earned: 1, practice: 2 });
    expect(totalOf(reckon(greenPair))).toBe(BigInt(greenPair.score!.exact));
    const restored = moveStone(moveStone(greenPair.state, 0, 7).state, 7, 0);
    expect(restored.score?.achievements).toEqual([]);
    expect(restored.score?.mills[0].formation).toBe('restoration');
    expect(restored.score?.diptych).toBeUndefined();
    expect(restored.state.relicGrowth?.['the-memory-glass']).toBe(80);
    expect(restartRound(greenPair.state).formationCounts.reflection).toBe(0);
  });

  it('pays one of two opposite pairs completed together, and leaves the other to be completed again', () => {
    // Point 1 closes the outer north side and the north file opposite two standing mills.
    const start = table({
      ...allRed([0, 2, 4, 6]), 5: 'prismatic', 9: 'blue', 13: 'blue', 17: 'blue', 21: 'blue',
    }, ['prismatic'], {
      scoredLines: [2, 14], patch: { relics: ['the-silver-diptych', 'the-memory-glass'] },
    });
    const paid = placeStone(start, 0, 1);
    expect(paid.score).toEqual(previewPlace(start, 0, 1));
    expect(paid.score?.achievements).toEqual([
      { id: 'reflection', mills: [0, 2], points: 300 },
    ]);
    expect(paid.score?.mills.map(m => m.formation)).toEqual(['reflection', 'reflection']);
    expect(paid.score?.diptych?.map(line => line.millId)).toEqual([2]);
    expect(paid.practice?.map(g => [g.id, g.earned])).toEqual([['reflection', 1]]);
    expect(paid.state.roundFormationCounts).toMatchObject({ reflection: 1, double: 0 });
    expect(paid.state.reflectionPairs).toEqual([0]);
    expect(paid.state.relicGrowth?.['the-memory-glass']).toBe(40);
    expect(totalOf(reckon(paid))).toBe(BigInt(paid.score!.exact));
    // Only the file is broken here, so its pair can score when the stone comes back.
    const again = moveStone(moveStone(paid.state, 9, 8).state, 8, 9);
    expect(again.score?.achievements).toEqual([{ id: 'reflection', mills: [12, 14], points: 300 }]);
  });

  it('pays once across a break and restoration, and resets at the next Measure', () => {
    const initial = table(allRed([0, 1, 2, 4, 5]), ['red']);
    const placed = placeStone(initial, 0, 6);
    expect(essence(previewPlace(initial, 0, 6))).toEqual(essence(placed.score));
    expect(placed.state.reflectionAwarded).toBe(true);
    const broken = moveStone(placed.state, 5, 13);
    expect(broken.ok).toBe(true);
    const restored = moveStone(broken.state, 13, 5);
    expect(restored.score?.mills[0].formation).toBe('restoration');
    expect(restored.score?.achievements).toEqual([]);
    expect(restored.state.formationCounts.reflection).toBe(1);
    expect(restored.state.roundFormationCounts.reflection).toBe(1);
    expect(restartRound(restored.state).formationCounts.reflection).toBe(0);
    const next = leaveShop(setTarget(restored.state, 0));
    expect(next.reflectionAwarded).toBe(false);
    expect(next.formationCounts.reflection).toBe(1);
  });

  it('awards the first Reflection in place of Restoration and still triggers repeat-line relics', () => {
    const start = table(allRed([0, 1, 2, 4, 5]), ['red'], {
      scoredLines: [0, 2], patch: { relics: ['ouroboros', 'the-silver-diptych', 'the-memory-glass'] },
    });
    const paid = placeStone(start, 0, 6);
    expect(paid.score).toEqual(previewPlace(start, 0, 6));
    expect(paid.score?.mills).toMatchObject([{ formation: 'reflection', reformed: true, total: 120 }]);
    expect(paid.score?.achievements).toEqual([{ id: 'reflection', mills: [0, 2], points: 300 }]);
    expect(paid.score?.diptych?.map(m => m.millId)).toEqual([0]);
    expect(paid.state.relicGrowth?.['the-memory-glass']).toBe(40);
    expect(paid.practice?.map(g => [g.id, g.earned])).toEqual([['reflection', 1]]);
    expect(paid.state.roundFormationCounts).toMatchObject({ restoration: 0, reflection: 1 });
    expect(paid.state.reflectionAwarded).toBe(true);
    expect(totalOf(reckon(paid))).toBe(450n);
    const again = moveStone(moveStone(paid.state, 5, 13).state, 13, 5);
    expect(again.score?.achievements).toEqual([]);
    expect(again.score?.diptych).toBeUndefined();
    expect(again.state.relicGrowth?.['the-memory-glass']).toBe(40);
    expect(again.practice?.map(g => g.id)).toEqual(['restoration']);
  });

  it('uses only the new award for mastery, breakthroughs, history and the Ancient Seal', () => {
    const query: Partial<ScoreQuery> = {
      previousCompleted: [0], scoredLines: [0, 2],
      mastery: { restoration: 7, reflection: 3 }, breakthroughs: { restoration: 3, reflection: 1 },
      relics: ['first-figure', 'first-principles'],
    };
    const paid = score(pair, query);
    expect(paid.mills).toMatchObject([{ formation: 'reflection', total: 60, flats: [], multipliers: [] }]);
    expect(paid.points).toBe(2460);
    expect(paid.firstFigure?.id).toBe('reflection');
    expect(paid.aftermath.seen).toEqual(['reflection']);
    const seal = { seals: [{ kind: 'ancient', pos: 5, open: false }] } as never;
    expect(sealsOpenedBy(seal, paid)).toEqual([]);
    const blocked = score(pair, query, ['unison']);
    expect(blocked.mills[0].formation).toBe('restoration');
    expect(sealsOpenedBy(seal, blocked)).toHaveLength(1);
    const forgotten = score(pair, query, ['great-forgetting']);
    expect(forgotten.points).toBe(60);
    expect(completionsOf(forgotten)).toEqual([{ id: 'reflection', count: 1 }]);
  });

  it('lends the Quartz base to a weaker partner in Reflection', () => {
    const withQuartz: [number, Stone][] = [...pair, [5, red('quartz', { type: 'quartz', baseValue: 30 })]];
    const paid = score(withQuartz, { previousCompleted: [0], scoredLines: [0, 2], mastery: { reflection: 2, restoration: 7 } });
    expect(paid.mills[0].total).toBe(120); // 40 + 40 + 40
    expect(paid.points).toBe(870);
  });

  it('pays no Restoration on an unrelated line that closes alongside a new Reflection', () => {
    const paid = score([...pair, ...reds([16, 17, 18])], { previousCompleted: [0], scoredLines: [0, 2, 8] });
    expect(paid.mills).toMatchObject([
      { millId: 2, formation: 'reflection', total: 60 },
      { millId: 8, formation: 'reflection', total: 30, reformed: true },
    ]);
    expect(paid.points).toBe(390);
    expect(completionsOf(paid)).toEqual([{ id: 'reflection', count: 1 }]);
  });

  it('does not award an existing Reflection on a replay or unrelated mill', () => {
    const replay = score(pair, { previousCompleted: [0, 2], scoredLines: [0, 2], forced: [2], action: 'event' });
    expect(replay.achievements).toEqual([]);
    const later = score([...pair, ...reds([8, 9, 10])], { previousCompleted: [0, 2], scoredLines: [0, 2] });
    expect(later.achievements).toEqual([]);
    const newPair = score([...pair, ...reds([16, 17, 18, 20, 21, 22])], { previousCompleted: [0, 2, 8], scoredLines: [0, 2, 8] });
    expect(newPair.achievements).toEqual([{ id: 'reflection', mills: [8, 10], points: 300 }]);
  });

  it('lets a new mill complete a Reflection opposite a previously restored mill', () => {
    const start = table(allRed([0, 1, 4, 5]), ['red', 'red'], { scoredLines: [0], patch: { relics: [] } });
    const restored = placeStone(start, 0, 2);
    expect(restored.score?.mills[0].formation).toBe('restoration');
    const fresh = placeStone(restored.state, 1, 6);
    expect(fresh.score?.achievements).toEqual([{ id: 'reflection', mills: [0, 2], points: 300 }]);
    expect(fresh.state.formationCounts).toMatchObject({ restoration: 1, reflection: 1 });
  });

  it('replaces Restoration with Spectrum when a returning mill supplies the missing color', () => {
    const colors: [number, Stone][] = [...reds([0, 1, 2]), [8, blue('a')], [9, blue('b')], [10, blue('c')], [16, green('d')], [17, green('e')], [18, green('f')]];
    const query: Partial<ScoreQuery> = { previousCompleted: [0, 4], scoredLines: [0, 4, 8], relics: ['three-principles', 'threefold-pact'] };
    const restored = score(colors, query);
    expect(restored.mills[0]).toMatchObject({ formation: 'spectrum', total: 90 });
    expect(completionsOf(restored)).toEqual([{ id: 'spectrum', count: 1 }]);
    expect(restored.principles?.find(m => m.color === 'green')?.total).toBe(30);
    expect(restored.achievements).toEqual([{ id: 'spectrum', mills: [0, 4, 8], points: 375 }]);
    expect(restored.principles?.map(m => m.color)).toEqual(['red', 'blue', 'green']);
    expect(restored.aftermath.pact).toBe('simple');
    const extra = score([...colors, ...reds([12, 13, 14])], {
      previousCompleted: [0, 4], scoredLines: [0, 4, 6, 8],
    });
    expect(extra.mills).toMatchObject([
      { millId: 6, formation: 'spectrum', total: 30 },
      { millId: 8, formation: 'spectrum', total: 90 },
    ]);
    expect(completionsOf(extra)).toEqual([{ id: 'spectrum', count: 1 }]);
    const again = score(colors, { ...query, spectrumAwarded: true });
    expect(again.achievements).toEqual([]);
    expect(again.mills[0]).toMatchObject({ formation: 'restoration', total: 45 });
    expect(again.principles).toBeUndefined();
    expect(again.aftermath.pact).toBeNull();
    expect(score(colors, query, ['broken-serpent']).achievements).toEqual([]);
    const later = score([...colors, ...reds([3, 4])], { previousCompleted: [0, 4, 8], scoredLines: [0, 4, 8] });
    expect(later.achievements).toEqual([]);
    expect(score(colors, { previousCompleted: [0, 4], scoredLines: [0, 4] }).achievements).toEqual([{ id: 'spectrum', mills: [0, 4, 8], points: 375 }]);
  });

  it('needs three unused lines for each Spectrum, even when the original trio still stands', () => {
    const start = table({
      ...allRed([0, 1, 2, 4, 5]), 8: 'blue', 9: 'blue', 10: 'blue', 12: 'blue', 13: 'blue',
      16: 'green', 17: 'green', 20: 'green',
    }, ['green', 'red', 'blue', 'green'], {
      scoredLines: [0, 4, 9], patch: { relics: ['rainbow', 'three-principles'], bag: [] },
    });
    const first = placeStone(start, 0, 18);
    expect(first.score?.achievements).toEqual([{ id: 'spectrum', mills: [0, 4, 8], points: 375 }]);
    const redPair = placeStone(first.state, 0, 6);
    const bluePair = placeStone(redPair.state, 0, 14);
    for (const pair of [redPair, bluePair]) {
      expect(pair.score?.achievements.map(a => a.id)).toEqual(['reflection']);
      expect(pair.state.roundFormationCounts.spectrum).toBe(1);
    }
    const preview = previewPlace(bluePair.state, 0, 19);
    const second = placeStone(bluePair.state, 0, 19);
    expect(second.score).toEqual(preview);
    expect(second.score?.achievements).toEqual([
      { id: 'spectrum', mills: [2, 6, 9], points: 375 },
    ]);
    expect(second.score?.principles).toHaveLength(3);
    expect(second.practice?.map(g => g.id)).toEqual(['spectrum']);
    expect(second.state.roundFormationCounts).toMatchObject({ spectrum: 2, reflection: 2, restoration: 0 });
    expect(second.state.mastery).toMatchObject({ reflection: 1, spectrum: 2 });
    expect(second.state.board.filter(s => s?.color === 'prismatic')).toHaveLength(1);
    expect(second.state.spectrumMills).toEqual([0, 4, 8, 2, 6, 9]);
    const next = leaveShop(setTarget(second.state, 0));
    expect(next.spectrumMills).toBeUndefined();
    expect(next.reflectionPairs).toBeUndefined();
  });

  it('scores Spectrum and not the Reflection the same action completes', () => {
    const start = table({
      ...allRed([8, 9, 10]), 16: 'blue', 17: 'blue', 18: 'blue',
      1: 'green', 2: 'green', 4: 'green', 5: 'green', 6: 'green', 7: 'green',
    }, ['green'], {
      scoredLines: [2, 4, 8], patch: { spectrumAwarded: true, spectrumMills: [6, 10, 2] },
    });
    const paid = placeStone(start, 0, 0);
    expect(paid.score).toEqual(previewPlace(start, 0, 0));
    expect(paid.score?.mills.map(m => m.formation)).toEqual(['spectrum', 'spectrum']);
    expect(paid.score?.achievements).toEqual([{ id: 'spectrum', mills: [4, 8, 0], points: 375 }]);
    expect(paid.practice?.map(g => g.id)).toEqual(['spectrum']);
    expect(paid.state.reflectionPairs ?? []).toEqual([]);
  });

  it('scores one of two Spectrums finished together and triggers Threefold Pact and Three Principles once', () => {
    const start = table({
      ...allRed([8, 9, 10, 12, 13, 14]), 1: 'green', 2: 'green', 6: 'green', 7: 'green',
      16: 'blue', 17: 'blue', 18: 'blue', 20: 'blue', 21: 'blue', 22: 'blue',
    }, ['green'], {
      scoredLines: [4, 6, 8, 10], patch: { relics: ['threefold-pact', 'three-principles'] },
    });
    const paid = placeStone(start, 0, 0);
    expect(paid.score?.achievements).toEqual([
      { id: 'spectrum', mills: [4, 8, 0], points: 375 },
    ]);
    const beats = reckon(paid);
    expect(beats.filter(beat => beat.kind === 'formation')).toMatchObject([
      { id: 'spectrum', mills: [4, 8, 0] },
    ]);
    expect(paid.score?.principles).toHaveLength(3);
    expect(paid.practice?.find(g => g.id === 'spectrum')).toMatchObject({ earned: 1, practice: 1, need: 2, from: 1, to: 1 });
    expect(paid.state.actions).toBe(start.actions - 1 + 1);
    expect(paid.state.mastery).toMatchObject({ simple: 2, linked: 2, restoration: 2, double: 2 });
    expect(totalOf(beats)).toBe(BigInt(paid.score!.exact));
  });

  it('closes a first Perfect Ring by returning the original middle stone, then pays only Restoration', () => {
    const bag = Array.from({ length: 5 }, (_, i) => red('draw' + i));
    let state = table({}, ['red', 'red', 'red'], { patch: { relics: [], bag } });
    for (const pos of [0, 1, 2]) state = placeStone(state, 0, pos).state;
    expect(state.roundFormationCounts.simple).toBe(1);
    const middle = state.board[1]!.id;
    state = moveStone(state, 1, 9).state;
    for (const pos of [3, 4, 5, 6, 7]) state = placeStone(state, 0, pos).state;
    expect(state.reflectionAwarded).toBe(false);
    expect(state.ringsAwarded[0]).toBe(false);

    const close = moveStone(state, 9, 1);
    expect(close.state.board[1]?.id).toBe(middle);
    expect(close.score).toEqual(previewMove(state, 9, 1));
    expect(close.score?.mills).toMatchObject([{ formation: 'perfect-ring', total: 80 }]);
    expect(close.score?.achievements).toEqual([{ id: 'perfect-ring', ring: 0, points: 1000 }]);
    expect(totalOf(reckon(close))).toBe(1080n);
    expect(close.practice?.map(g => [g.id, g.earned])).toEqual([['perfect-ring', 1]]);
    expect(close.state.roundFormationCounts).toMatchObject({ restoration: 0, 'perfect-ring': 1 });
    expect(close.state.ringsAwarded[0]).toBe(true);
    const repeat = moveStone(moveStone(close.state, 1, 9).state, 9, 1);
    expect(repeat.score?.achievements).toEqual([]);
    expect(repeat.score?.points).toBe(45);
    expect(repeat.practice?.map(g => g.id)).toEqual(['restoration']);
    expect(repeat.state.roundFormationCounts).toMatchObject({ restoration: 1, 'perfect-ring': 1, reflection: 0 });
  });

  it('awards the ring once for two returning sides without also paying Reflection', () => {
    const ring = reds([0, 1, 2, 3, 4, 5, 6, 7]);
    const start = table(allRed([1, 2, 3, 4, 5, 6, 7]), ['red'], {
      scoredLines: [0, 1, 2, 3], patch: { relics: ['crown-of-rings', 'the-silver-diptych'] },
    });
    const paid = placeStone(start, 0, 0);
    expect(paid.score).toEqual(previewPlace(start, 0, 0));
    expect(paid.score?.achievements).toEqual([{ id: 'perfect-ring', ring: 0, points: 2000 }]);
    expect(paid.score?.mills.map(m => m.formation)).toEqual(['perfect-ring', 'perfect-ring']);
    expect(paid.practice?.map(g => [g.id, g.earned])).toEqual([['perfect-ring', 1]]);
    expect(paid.state.ringsAwarded[0]).toBe(true);
    expect(paid.state.formationCounts).toMatchObject({ restoration: 0, 'perfect-ring': 1, reflection: 0 });
    expect(totalOf(reckon(paid))).toBe(2080n);
    const again = score(ring, { previousCompleted: [1, 2], scoredLines: [0, 1, 2, 3], ringsAwarded: paid.state.ringsAwarded });
    expect(again.points).toBe(80);
    expect(again.achievements).toEqual([]);
    const later = score([...ring, ...reds([8, 9, 10])], { previousCompleted: [0, 1, 2, 3], scoredLines: [0, 1, 2, 3] });
    expect(later.achievements).toEqual([]);
  });

  it('gives Perfect Ring priority over its own reflected sides, an independent pair and a Spectrum', () => {
    const ring = reds([0, 1, 2, 3, 4, 5, 6, 7]);
    for (const scoredLines of [[1, 2], [0, 1, 2]]) {
      const paid = score(ring, { previousCompleted: [1, 2], scoredLines, relics: ['the-silver-diptych'] });
      expect(paid.mills.map(m => m.formation)).toEqual(['perfect-ring', 'perfect-ring']);
      expect(paid.achievements).toEqual([{ id: 'perfect-ring', ring: 0, points: 1000 }]);
      expect(paid.diptych).toBeUndefined();
    }
    const both = score([...ring, ...reds([8, 9, 10, 12, 13, 14])], { previousCompleted: [1, 2, 4] });
    expect(both.achievements).toEqual([{ id: 'perfect-ring', ring: 0, points: 1000 }]);
    expect(both.mills.map(m => m.formation)).toEqual(['perfect-ring', 'perfect-ring', 'perfect-ring']);
    expect(completionsOf(both)).toEqual([{ id: 'perfect-ring', count: 1 }]);
    // Ring 80, and the stones of the unrelated line. Its pair adds nothing.
    expect(both.mills.reduce((sum, mill) => sum + mill.total, 0)).toBe(80 + 30);
    const colors: [number, Stone][] = [8, 9, 10].map(p => [p, blue('b' + p)]);
    for (const p of [16, 17, 18]) colors.push([p, green('g' + p)]);
    expect(score([...ring, ...colors], { previousCompleted: [2, 3, 4, 8], spectrumMills: [2, 3], spectrumAwarded: true }).achievements)
      .toEqual([{ id: 'perfect-ring', ring: 0, points: 1000 }]);
  });

  it('does not reuse a Spectrum line after a break, even if its color changes', () => {
    const colors: [number, Stone][] = [
      ...reds([4, 5, 6]), [12, blue('b1')], [13, blue('b2')], [14, blue('b3')],
      [0, green('g1')], [1, green('g2')], [2, green('g3')],
    ];
    const paid = score(colors, {
      previousCompleted: [2, 6], scoredLines: [0, 2, 4, 6, 8], spectrumMills: [0, 4, 8], spectrumAwarded: true,
    });
    expect(paid.achievements).toEqual([]);
    expect(paid.mills[0].formation).toBe('restoration');
  });

  it('respects Omens and keeps mastery separate from breakthroughs', () => {
    const q = { previousCompleted: [0], mastery: { reflection: 3 } };
    expect(score(pair, q, ['unison']).achievements).toEqual([]);
    expect(score(pair, q, ['great-forgetting']).achievements[0].points).toBe(0);
    expect(score(pair, q, ['false-geometry']).achievements[0].points).toBe(300);
    expect(score(pair, q).achievements[0].points).toBe(1200);
    expect(score(pair, { ...q, scoredLines: [2] }, ['broken-serpent']).achievements).toEqual([]);
    for (const tier of [1, 2, 3]) {
      expect(score(pair, { ...q, breakthroughs: { reflection: tier } }).achievements[0])
        .toMatchObject({ points: 1200 * (tier + 1), base: 1200, breakthrough: tier + 1 });
    }
  });

  it('matches exactly the pairs a half turn exchanges on every board, including files and diagonals', () => {
    for (const id of BOARD_IDS) {
      const g = boardOf(id);
      const inverse = inversionOf(g);
      for (const [a, first] of g.mills.entries()) {
        const opposite = g.mills.findIndex(line => line.every(p => first.includes(inverse[p])));
        if (opposite === a) {
          expect(score(reds([...first]), {}, [], g).achievements).toEqual([]);
          continue;
        }
        const points = [...first, ...g.mills[opposite]];
        expect(new Set(points).size, id).toBe(6);
        const state = table(allRed(points.slice(0, -1)), ['red'], { boardId: id });
        const placed = placeStone(state, 0, points[5]);
        expect(placed.score?.achievements.find(x => x.id === 'reflection')?.mills, id)
          .toEqual([a, opposite].sort((x, y) => x - y));
        const replay = previewPlace({ ...state, relics: ['the-silver-diptych'] }, 0, points[5]);
        expect(replay?.diptych?.map(m => m.millId), id).toEqual([a]);
        const mixed = table({ ...allRed([...first]), [points[3]]: 'blue', [points[4]]: 'blue' }, ['blue'], {
          boardId: id, patch: { relics: ['the-dichroscope'] },
        });
        expect(previewPlace(mixed, 0, points[5])?.achievements.find(x => x.id === 'reflection')?.mills, id)
          .toEqual([a, opposite].sort((x, y) => x - y));
      }
    }
  });
});

describe('one formation to an action', () => {
  // Relics may make exceptions, so this plays without any. Mostly red boards close many lines at once.
  it.each(BOARD_IDS)('scores and practises one formation however many lines a stone closes on %s', boardId => {
    const geometry = boardOf(boardId);
    const next = seeded(9);
    const colors: Color[] = ['red', 'blue', 'green'];
    let several = 0;
    for (let n = 0; n < 1500; n++) {
      const mostly = next();
      const board = emptyBoard(geometry).map((_, pos) => next() < 0.85
        ? stone({ id: 's' + pos, color: next() < mostly ? 'red' : colors[Math.floor(next() * 3)] }) : null);
      const at = Math.floor(next() * board.length);
      if (!board[at]) continue;
      const before = completeMillIds(board.map((entry, pos) => pos === at ? null : entry), undefined, geometry);
      const entries = board.flatMap((entry, pos): [number, Stone][] => entry ? [[pos, entry]] : []);
      const result = score(entries, { previousCompleted: before, scoredLines: before }, [], geometry);
      if (!result.mills.length) continue;
      if (result.mills.length > 1) several++;
      expect(new Set(result.mills.map(mill => mill.formation)).size).toBe(1);
      expect(result.achievements.length).toBeLessThanOrEqual(1);
      expect(completionsOf(result)).toEqual([{ id: result.mills[0].formation, count: 1 }]);
    }
    expect(several).toBeGreaterThan(50);
  });
});

describe('The Dichroscope', () => {
  const id = 'the-dichroscope';
  const pair: [number, Stone][] = [...reds([0, 1, 2]), [4, blue('x')], [5, blue('y')], [6, stone({ id: 'w', color: 'prismatic' })]];
  const query: Partial<ScoreQuery> = { previousCompleted: [0], relics: [id] };

  it('appears as a unique $10 Rare in the Workshop', () => {
    const shop = setTarget(createRun(374, { keepsakes: false, challenges: false }), 0);
    const index = shop.shop!.relics.findIndex(offer => offer.id === id);
    expect(index).toBeGreaterThanOrEqual(0);
    expect(RELIC_DEFS[id].rarity).toBe('rare');
    expect(relicPrice(id)).toBe(10);
    expect(buyRelic({ ...shop, money: 9 }, index).ok).toBe(false);
    const bought = buyRelic({ ...shop, money: 10 }, index);
    expect(bought.ok).toBe(true);
    expect(bought.state.money).toBe(0);
    expect(bought.state.relics).toContain(id);
    expect(canOwn(bought.state.relics, id)).toBe(false);
  });

  it('gives way to Spectrum, then preserves colors for The Opposition once the green mill is spent', () => {
    const start = table({ ...allRed([0, 1, 2]), 4: 'blue', 5: 'blue', 8: 'green', 9: 'green', 10: 'green' }, ['blue'], {
      scoredLines: [0, 4], patch: {
        relics: [id, 'the-opposition', 'the-silver-diptych', 'the-memory-glass'], firstMillScored: true,
        spectrumAwarded: true, spectrumMills: [4],
      },
    });
    expect(previewPlace({ ...start, spectrumAwarded: false, spectrumMills: undefined }, 0, 6)?.achievements)
      .toEqual([{ id: 'spectrum', mills: [0, 2, 4], points: 375 }]);
    const forecast = previewPlace(start, 0, 6);
    const paid = placeStone(start, 0, 6);
    expect(paid.score).toEqual(forecast);
    expect(paid.score?.achievements.map(a => a.id)).toEqual(['reflection']);
    expect(paid.score?.highlight).toEqual(expect.arrayContaining([
      { millId: 0, color: 'red' }, { millId: 2, color: 'blue' },
    ]));
    expect(paid.score?.opposition?.map(m => m.millId)).toEqual([0]);
    expect(paid.score?.diptych?.map(m => m.millId)).toEqual([0]);
    expect(paid.score?.points).toBe(60 + 300 + 30 + 30);
    expect(paid.relicGrowth).toEqual([{ relic: 'the-memory-glass', amount: 40, total: 40 }]);
    expect(paid.practice?.map(g => g.id)).toEqual(['reflection']);
    const beats = reckon(paid);
    expect(beats.find(b => b.kind === 'formation' && b.id === 'reflection')).toMatchObject({ relics: [id] });
    expect(totalOf(beats)).toBe(420n);
  });

  it('accepts resolved wilds but still requires opposite mills in ordinary colors', () => {
    expect(score(pair, { previousCompleted: [0] }).achievements).toEqual([]);
    expect(score(pair, query).achievements).toEqual([{ id: 'reflection', mills: [0, 2], mixed: true, points: 300 }]);
    const trinity: [number, Stone][] = [[0, red('a')], [1, green('b')], [2, blue('c')], ...reds([4, 5, 6])];
    expect(score(trinity, { ...query, relics: [id, 'trinity'] }).achievements).toEqual([]);
    expect(score([...reds([0, 1, 2]), [12, blue('a')], [13, blue('b')], [14, blue('c')]], query).achievements).toEqual([]);
    const same = score(reds([0, 1, 2, 4, 5, 6]), query);
    expect(same.points).toBe(360);
    expect(same.relics).not.toContain(id);
    for (const omen of ['hollow', 'unison'] as const) expect(score(pair, query, [omen]).achievements, omen).toEqual([]);
  });

  it('keeps the standing pair after the award and only spends the Tripod under The Closed Eye', () => {
    const start = table({ ...allRed([0, 1, 2]), 4: 'blue', 5: 'blue', 16: 'red', 17: 'red' }, ['blue', 'red'], {
      scoredLines: [0], patch: { relics: [id, 'the-tripod'] },
    });
    const closed = editMeasure(start, m => ({ ...m, omens: ['closed-eye'] }));
    const underEye = placeStone(closed, 0, 6);
    expect(underEye.score?.points).toBe(60 * 3 + 300);
    expect(activeRelics(underEye.state)).toEqual([id]);
    expect(placeStone(underEye.state, 1, 18).score?.mills[0].factor).toBe(1);
    const first = placeStone(start, 0, 6);
    const later = placeStone(first.state, 1, 18);
    expect(later.score?.achievements).toEqual([]);
    expect(later.state.formationCounts.reflection).toBe(1);
    expect(later.score?.mills[0].factor).toBe(3);
    expect(later.score?.relics).toContain(id);
  });
});

describe('The Silver Diptych', () => {
  const id = 'the-silver-diptych';
  const pair = reds([0, 1, 2, 4, 5, 6]);

  it('plays the older mill with its stone abilities, then leaves the Bridge available', () => {
    const start = table(allRed([0, 1, 4, 5, 6]), ['red', 'red'], {
      scoredLines: [2], patch: { relics: [id, 'ouroboros'], firstMillScored: true },
    });
    start.board[4]!.intrinsic = 'gold';
    start.board[5]!.baseValue = 50;
    start.mastery.reflection = 2;
    const forecast = previewPlace(start, 0, 2);
    const paid = placeStone(start, 0, 2);
    expect(paid.score).toEqual(forecast);
    expect(paid.score?.mills.map(m => m.millId)).toEqual([0]);
    expect(paid.score?.achievements).toContainEqual({ id: 'reflection', points: 750, mills: [0, 2] });
    expect(paid.score?.diptych).toMatchObject([{ millId: 2, total: 70, reformed: false }]);
    expect(paid.score?.money.some(g => g.stoneId === 'b4')).toBe(true);
    expect(paid.score?.points).toBe(100 + 750 + 70);
    expect(paid.state.memory.replayedLines).toEqual([2]);
    expect(paid.state.formationCounts).toMatchObject({ simple: 0, reflection: 1, restoration: 0 });
    expect(paid.practice?.map(g => g.id)).toEqual(['reflection']);
    const beats = reckon(paid);
    expect(beats.filter(b => b.kind === 'mill').map(b => b.name)).toEqual(['Stone Score', 'The Silver Diptych']);
    expect(totalOf(beats)).toBe(BigInt(paid.score!.exact));
    const span = placeStone(paid.state, 1, 3);
    expect(span.score?.mills[0].formation).toBe('bridge');
    expect(span.score?.diptych).toBeUndefined();
    expect(span.state.formationCounts).toMatchObject({ reflection: 1, bridge: 1 });
  });

  it('plays once per copy on the first Reflection and spends the stack together under The Closed Eye', () => {
    const start = table(allRed([0, 1, 2, 4, 5]), ['red'], { patch: { relics: [id, id] } });
    const closed = editMeasure(start, m => ({ ...m, omens: ['closed-eye'] }));
    const paid = placeStone(closed, 0, 6);
    expect(paid.score?.diptych?.map(m => m.millId)).toEqual([0, 0]);
    expect(paid.score?.points).toBe(420);
    expect(activeRelics(paid.state)).not.toContain(id);
    expect(score(pair, { relics: [id], previousCompleted: [0], reflectionAwarded: true }).diptych).toBeUndefined();
    expect(score(pair, { relics: [id] }).diptych?.map(m => m.millId)).toEqual([0]);
  });

  it('respects blocked replays, suppressed awards and different colors', () => {
    const query: Partial<ScoreQuery> = { previousCompleted: [0], relics: [id, 'the-opposition'] };
    for (const omen of ['unison', 'broken-serpent', 'extinguished', 'hollow'] as const) {
      const result = score(pair, query, [omen]);
      expect(result.diptych, omen).toBeUndefined();
      expect(result.relics, omen).not.toContain(id);
    }
    const other = score([...reds([0, 1, 2]), [4, blue('a')], [5, blue('b')], [6, blue('c')]], query);
    expect(other.opposition?.map(m => m.millId)).toEqual([0]);
    expect(other.diptych).toBeUndefined();
  });
});

describe('Equilibrium, the rare relic', () => {
  it('requires three mutually separate lines, regardless of color or the order searched', () => {
    expect(RELIC_DEFS.equilibrium.rarity).toBe('rare');
    expect(disjointTriple([0, 2, 3, 12, 14], boardOf('classic'))).toEqual([3, 12, 14]);
    const query: Partial<ScoreQuery> = { relics: ['equilibrium'] };
    const overlapping = score(reds([0, 1, 2, 3, 4, 5, 6]), query);
    expect(overlapping.aftermath.equilibriumActive).toBeFalsy();
    const separate = reds([0, 1, 2, 12, 13, 14, 22, 23, 16]);
    expect(score(separate, query, ['unison']).aftermath.equilibriumActive).toBe(true);
    expect(score(separate, query, ['hollow']).aftermath.equilibriumActive).toBeFalsy();
  });

  it('starts after the third mill and lasts through a break until the Measure ends', () => {
    const g = table({ ...allRed([0, 1, 2, 4, 5, 6]), 8: 'blue', 9: 'blue' }, ['blue', 'red'], {
      patch: { relics: ['equilibrium'], reflectionAwarded: true },
    });
    const ready = placeStone(g, 0, 10);
    expect(ready.score!.points).toBe(previewPlace({ ...g, relics: [] }, 0, 10)!.points);
    expect(previewPlace(g, 0, 10)!.aftermath.equilibriumActive).toBe(true);
    expect(ready.score!.relics).not.toContain('equilibrium');
    expect(ready.state.memory.equilibriumActive).toBe(true);
    const broken = moveStone(ready.state, 9, 17);
    expect(broken.ok).toBe(true);
    expect(broken.state.completedMills).toEqual([0, 2]);
    const before = broken.state;
    const normal = previewPlace({ ...before, relics: [] }, 1, 3)!;
    expect(normal.resonance.length).toBeGreaterThan(0);
    const paid = placeStone(before, 1, 3);
    expect(essence(previewPlace(before, 1, 3))).toEqual(essence(paid.score));
    expect(paid.score!.points).toBe(normal.points * 3);
    expect(paid.score!.relics).toContain('equilibrium');
    expect(paid.state.memory.equilibriumActive).toBe(true);
    expect(restartRound(paid.state).memory.equilibriumActive).toBeFalsy();
    expect(leaveShop(setTarget(paid.state, 0)).memory.equilibriumActive).toBeFalsy();
  });

  it('spends its single Closed Eye activation on the first tripled action', () => {
    const g = table({ ...allRed([0, 1, 2, 4, 5, 6]), 8: 'blue', 9: 'blue' }, ['blue', 'red', 'red'], {
      patch: { relics: ['equilibrium'], reflectionAwarded: true },
    });
    const ready = placeStone(editMeasure(g, m => ({ ...m, omens: ['closed-eye'] })), 0, 10);
    expect(answeringRelics(g, ready)).toContain('equilibrium');
    expect(activeRelics(ready.state)).toContain('equilibrium');
    const paid = placeStone(ready.state, 1, 3);
    expect(paid.score?.relics).toContain('equilibrium');
    expect(activeRelics(paid.state)).not.toContain('equilibrium');
    const ring = placeStone(paid.state, 2, 7);
    expect(ring.score?.achievements.map(a => a.id)).toEqual(['perfect-ring']);
    expect(ring.score?.relics).not.toContain('equilibrium');
  });

  it('multiplies the entire action once after Tripod and a Reflection breakthrough', () => {
    const pair = reds([0, 1, 2, 4, 5, 6]);
    const paid = score(pair, { previousCompleted: [0], breakthroughs: { reflection: 1 },
      equilibriumActive: true, relics: ['equilibrium', 'the-tripod'] });
    expect(paid.mills[0].total).toBe(180);
    expect(paid.achievements[0].points).toBe(600);
    expect(paid.points).toBe((180 + 600) * 3);
  });
});

describe('a relic for each new formation', () => {
  const tripled = (result: ActionScore, label: string) => result.mills.flatMap((mill) => mill.multipliers).filter((mult) => mult.label === label);
  const slid: [number, Stone][] = [[0, red('a')], [2, red('c')], [8, red('d')], [9, red('m')], [10, red('e')]];
  const slide = { action: 'move' as const, movedStoneId: 'm', movedFrom: 1, previousCompleted: [0], scoredLines: [0] };
  const span: [number, Stone][] = [...reds([6, 7, 0, 22, 23, 16]), [15, red('p')]];
  const apart: [number, Stone][] = [...reds([0, 1, 2, 12, 13, 14, 22, 23]), [16, red('p')]];

  it('stands beside the other formation relics, drawn and described like them', () => {
    expect(RELIC_DEFS['the-changeling']).toMatchObject({ name: 'The Changeling', rarity: 'uncommon', effect: 'An Exchange scores ×3.' });
    expect(RELIC_DEFS['the-keystone']).toMatchObject({ name: 'The Keystone', rarity: 'rare', effect: 'A Bridge scores ×4, then raises Bridge mastery by one level. Practice already earned is not lost.' });
    expect(RELIC_DEFS['the-tripod']).toMatchObject({ name: 'The Delphic Tripod', rarity: 'uncommon' });
    for (const id of ['the-changeling', 'the-keystone', 'the-tripod'] as const) {
      expect(RELIC_IDS).toContain(id);
      expect(RELIC_ART[id], id).toMatch(/<(path|circle|rect|line) /);
      expect(RELIC_FLAVOR[id], id).toBeTruthy();
      expect(relicMedallion(id)).toContain(`rarity-${RELIC_DEFS[id].rarity}`);
    }
    // The Workshop's leanings point each one at its formation.
    expect(RELIC_TAGS['the-changeling'].exchange).toBe(1);
    expect(RELIC_TAGS['the-keystone'].bridge).toBe(1);
    expect(RELIC_TAGS['the-tripod'].reflection).toBe(1);
  });

  it('The Changeling: an Exchange scores ×3, and nothing else does', () => {
    const plain = score(slid, slide);
    const changed = score(slid, { ...slide, relics: ['the-changeling'] });
    expect(tripled(changed, 'The Changeling')).toEqual([{ label: 'The Changeling', factor: 3, relic: 'the-changeling' }]);
    expect(changed.mills[0].total).toBe(plain.mills[0].total * 3);
    expect(changed.relics).toContain('the-changeling');
    // The same slide onto a line that already scored is a Restoration: no The Changeling.
    const back = score(slid, { ...slide, scoredLines: [0, 4], relics: ['the-changeling'] });
    expect(back.mills[0].formation).toBe('restoration');
    expect(tripled(back, 'The Changeling')).toEqual([]);
    // A placement, or a Bridge, is no Exchange.
    expect(tripled(score(span, { previousCompleted: [3, 11], placedStoneId: 'p', relics: ['the-changeling'] }), 'The Changeling')).toEqual([]);
  });

  it('The Keystone: a Bridge scores ×4; a Linked Mill does not', () => {
    const plain = score(span, { previousCompleted: [3, 11], placedStoneId: 'p' });
    const keyed = score(span, { previousCompleted: [3, 11], placedStoneId: 'p', relics: ['the-keystone'] });
    expect(keyed.mills[0].formation).toBe('bridge');
    expect(tripled(keyed, 'The Keystone')).toEqual([{ label: 'The Keystone', factor: 4, relic: 'the-keystone' }]);
    expect(keyed.mills[0].total).toBe(plain.mills[0].total * 4);
    const linked = score([...reds([6, 7, 0, 23]), [15, red('p')]], { previousCompleted: [3], relics: ['the-keystone'] });
    expect(linked.mills[0].formation).toBe('linked');
    expect(tripled(linked, 'The Keystone')).toEqual([]);
  });

  it('The Delphic Tripod triples direct mills only while a matching pair stands', () => {
    const pair = reds([0, 1, 2, 4, 5, 6]);
    const steady = score(pair, { previousCompleted: [0], relics: ['the-tripod'] });
    expect(tripled(steady, 'The Delphic Tripod')).toEqual([{ label: 'The Delphic Tripod', factor: 3, relic: 'the-tripod' }]);
    expect(steady.points).toBe(180 + 300);
    const later = score([...pair, ...reds([8, 9, 10])], { previousCompleted: [0, 2], relics: ['the-tripod'], reflectionAwarded: true });
    expect(tripled(later, 'The Delphic Tripod')).toHaveLength(1);
    const far = score([...pair, ...reds([16, 17, 18])], { previousCompleted: [0, 2], relics: ['the-tripod'], reflectionAwarded: true });
    expect(tripled(far, 'The Delphic Tripod')).toHaveLength(1);
    expect(tripled(score(apart, { relics: ['the-tripod'], reflectionAwarded: true }), 'The Delphic Tripod')).toEqual([]);
    expect(tripled(score(pair, { relics: ['the-tripod'] }, ['hollow']), 'The Delphic Tripod')).toEqual([]);
  });

  it('forecasts with each relic exactly what the action does', () => {
    const exchange = table(allRed([0, 1, 2, 8, 10, 14, 15]), [], { scoredLines: [0], patch: { relics: ['the-changeling'] } });
    expect(essence(previewMove(exchange, 1, 9))).toEqual(essence(moveStone(exchange, 1, 9).score));
    expect(moveStone(exchange, 1, 9).score?.mills[0].multipliers.map((mult) => mult.label)).toContain('The Changeling');
    const bridge = table(allRed([6, 7, 0, 22, 23, 16]), ['red'], { patch: { relics: ['the-keystone'] } });
    expect(essence(previewPlace(bridge, 0, 15))).toEqual(essence(placeStone(bridge, 0, 15).score));
    expect(placeStone(bridge, 0, 15).score?.mills[0].multipliers.map((mult) => mult.label)).toContain('The Keystone');
    const balanced = table(allRed([0, 1, 2, 4, 5]), ['red'], { patch: { relics: ['the-tripod'] } });
    expect(essence(previewPlace(balanced, 0, 6))).toEqual(essence(placeStone(balanced, 0, 6).score));
    expect(placeStone(balanced, 0, 6).score?.mills[0].multipliers.map((mult) => mult.label)).toContain('The Delphic Tripod');
  });
});

describe('the nine formations together', () => {
  it('forecasts exactly what the action does', () => {
    const exchange = table(allRed([0, 1, 2, 8, 10, 14, 15]), [], { scoredLines: [0] });
    expect(essence(previewMove(exchange, 1, 9))).toEqual(essence(moveStone(exchange, 1, 9).score));
    expect(moveStone(exchange, 1, 9).score?.mills.map((mill) => mill.formation)).toEqual(['exchange']);
    const bridge = table(allRed([6, 7, 0, 22, 23, 16]), ['red']);
    expect(essence(previewPlace(bridge, 0, 15))).toEqual(essence(placeStone(bridge, 0, 15).score));
    expect(placeStone(bridge, 0, 15).score?.mills.map((mill) => mill.formation)).toEqual(['bridge']);
  });

  it('counts each formation once, and the Double once an action', () => {
    const bridge = placeStone(table(allRed([6, 7, 0, 22, 23, 16]), ['red']), 0, 15).state;
    expect(bridge.formationCounts.bridge).toBe(1);
    expect(bridge.formationCounts.linked).toBe(0);
    const double = placeStone(table(allRed([6, 7, 0, 22, 23, 16, 8, 14]), ['red']), 0, 15).state;
    expect(double.formationCounts.double).toBe(1);
    expect(double.formationCounts.bridge).toBe(0);
  });

  it('sells Exchange, Bridge and Reflection studies like any other', () => {
    for (const id of ['exchange', 'bridge', 'reflection'] as const) {
      let state = setTarget(table({}, []), 0);
      state = { ...state, money: 10, shop: { ...state.shop!, mastery: [{ id, sold: false }] } };
      const bought = buyMastery(state, 0);
      expect(bought.ok, id).toBe(true);
      expect(bought.state.mastery[id]).toBe(2);
      expect(formationBonus(id, bought.state.mastery[id])).toBe(FORMATION_DEFS[id].base + FORMATION_DEFS[id].perLevel);
    }
  });

  it('feeds every formation-reading relic and instrument', () => {
    // The Reckoner learns each new formation once.
    expect(formationsScored([{ formation: 'exchange' }, { formation: 'bridge' }], [{ id: 'reflection' }, { id: 'perfect-ring' }, { id: 'perfect-ring' }]))
      .toEqual(['exchange', 'bridge', 'reflection', 'perfect-ring']);
    // The Grand Design counts every distinct formation seen this Measure, the new ones among them.
    const designed = score([...reds([6, 7, 0, 22, 23, 16]), [15, red('p')]], { previousCompleted: [3, 11], relics: ['the-grand-design'], seen: ['exchange', 'reflection'] });
    // +40 for each of the three formations including the new Bridge.
    expect(flat(designed, 'The Grand Design')[0]?.amount).toBe(120);
    expect(designed.aftermath.seen).toEqual(['exchange', 'reflection', 'bridge']);
    // The Corpus Hermeticum doubles Reflection with the other achievements.
    const rosetta = score(reds([0, 1, 2, 4, 5, 6]), { previousCompleted: [0], relics: ['the-rosetta-stone'] });
    expect(rosetta.achievements[0].points).toBe(600);
    // The Compasses does not apply to an Exchange.
    const slid = score([[0, red('a')], [2, red('c')], [8, red('d')], [9, red('m')], [10, red('e')]], {
      action: 'move', movedStoneId: 'm', movedFrom: 1, previousCompleted: [0], scoredLines: [0], relics: ['first-principles'],
    });
    expect(slid.mills[0].formation).toBe('exchange');
    expect(flat(slid, 'The Compasses')).toEqual([]);
    // Quartz lends its base independently of formation mastery.
    const quartz = score([[0, red('a')], [2, red('c')], [8, red('d')], [9, red('m', { type: 'quartz' })], [10, red('e')]], {
      action: 'move', movedStoneId: 'm', movedFrom: 1, previousCompleted: [0], scoredLines: [0], mastery: { exchange: 3 },
    });
    expect(quartz.mills[0].parts.find((part) => part.stoneId === 'm')?.amount).toBe(10);
  });

  it('reads an older Attempt that never knew the new formations', () => {
    const six = { simple: 2, double: 1, linked: 3, restoration: 1, spectrum: 1, 'perfect-ring': 1 };
    expect(formationLevels(six as never, 1)).toEqual({ ...emptyFormationLevels(1), simple: 2, linked: 3 });
    const counts = { simple: 4, double: 0, linked: 2, restoration: 0, spectrum: 0, 'perfect-ring': 0 };
    const old = table(allRed([6, 7, 0, 22, 23, 16]), ['red'], {
      patch: { mastery: six as never, formationCounts: counts as never, roundFormationCounts: counts as never, reflectionAwarded: undefined },
    });
    const placed = placeStone(old, 0, 15);
    expect(placed.ok).toBe(true);
    expect(placed.state.formationCounts.bridge).toBe(1);
    expect(placed.state.formationCounts.simple).toBe(4);
    expect(placed.state.mastery.bridge).toBe(1);
    expect(Object.values(placed.state.formationCounts).every(Number.isFinite)).toBe(true);
    expect(Object.values(restartRound(placed.state).formationCounts).every(Number.isFinite)).toBe(true);
  });

  it('plays the same from the same seed', () => {
    const play = () => {
      let state = table(allRed([0, 1, 2, 8, 10, 12, 13, 22, 23]), ['red', 'red'], { seed: 99, scoredLines: [0] });
      state = moveStone(state, 1, 9).state;
      state = placeStone(state, 0, 14).state;
      state = placeStone(state, 0, 16).state;
      return state;
    };
    const a = play();
    const b = play();
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
    expect(a.formationCounts.exchange).toBe(1);
    expect(a.reflectionAwarded).toBe(true);
  });

  it.each(BOARD_IDS)('scores each debug formation exclusively on %s', boardId => {
    const geometry = boardOf(boardId);
    for (const id of FORMATION_IDS) {
      // Give even Simple Mill a visible bonus and every possible runner-up a breakthrough.
      const start = table({}, [], { boardId });
      const state = debugLayout({
        ...start, mastery: emptyFormationLevels(3),
        progress: { ...progressOf(start), breakthroughs: emptyFormationLevels(1) },
      }, id);
      const play = () => {
        for (let pos = 0; pos < geometry.points.length; pos++) {
          const preview = previewPlace(state, 0, pos);
          if (preview?.mills.some(m => m.formation === id)) return { preview, result: placeStone(state, 0, pos) };
          for (const to of geometry.neighbors[pos]) {
            const moved = previewMove(state, pos, to);
            if (moved?.mills.some(m => m.formation === id)) return { preview: moved, result: moveStone(state, pos, to) };
          }
        }
        throw new Error(`No completion for ${id} on ${boardId}`);
      };
      const { preview, result } = play();
      expect(result.score, id).toEqual(preview);
      const boardAward = BOARD_FORMATIONS.includes(id);
      const bonus = formationBonus(id, 3);
      expect(preview.mills.map(m => m.formation), id).toEqual(id === 'double' ? [id, id] : [id]);
      for (const mill of preview.mills) {
        // Discovery can pay on the second side of a Double Mill.
        const bonuses = mill.flats.filter(f => f.label !== 'Astrolabe');
        const breakthroughs = mill.multipliers.filter(m => m.breakthrough);
        expect(bonuses.map(f => [f.label, f.amount]), id).toEqual(boardAward ? [] : [[FORMATION_DEFS[id].name, bonus]]);
        expect(breakthroughs.map(m => [m.breakthrough, m.factor]), id).toEqual(boardAward ? [] : [[id, 2]]);
      }
      expect(preview.achievements.map(a => [a.id, a.points]), id).toEqual(boardAward ? [[id, 2 * bonus]] : []);
      expect(result.practice?.map(g => [g.id, g.earned]), id).toEqual([[id, 1]]);
      const counts = { ...emptyFormationLevels(0), [id]: 1 };
      expect(result.state.formationCounts, id).toEqual(counts);
      expect(result.state.roundFormationCounts, id).toEqual(counts);
    }
  });
});

describe('Formation support', () => {
  it('keeps upgraded formations in their starting Ledger slots without changing the Workshop pool', () => {
    const pool = FORMATION_IDS.slice();
    const bonus = (id: keyof typeof FORMATION_DEFS) => formationBonus(id, id === 'simple' ? 7 : id === 'linked' ? 3 : 1);
    const order = FORMATION_ROWS.flat();
    expect(order.map(bonus)).toEqual([180, 15, 150, 55, 105, 150, 300, 375, 1000]);
    expect(order.slice(0, 3)).toEqual(['simple', 'restoration', 'linked']);
    expect(FORMATION_IDS).toEqual(pool);
  });

  it('a surrounded Lapis has no empty neighbor, even in a Linked Mill', () => {
    const entries: [number, Stone][] = [...reds([0, 1, 3, 4]), [2, red('shared', { type: 'lapis' })]];
    const linked = { previousCompleted: [0], scoredLines: [0] };
    const paid = score(entries, linked);
    expect(paid.mills[0].total).toBe(90);
    expect(paid.resonance[0].points).toBe(45);
    expect(score(entries, linked, ['eclipse']).mills[0].total).toBe(90);
    expect(score(entries, { ...linked, scoredLines: [0, 1] }).mills[0].total).toBe(45);
    expect(score(entries).mills.map(m => m.total)).toEqual([85, 75]);
    entries[4][1].enhancements = ['lapis'];
    expect(score(entries, linked).mills[0].total).toBe(90);
  });

  it('Lapis ignores an Exchange even when the new line touches a standing mill', () => {
    const result = score([...reds([6, 7, 0, 22, 23, 16, 8, 10, 14]), [15, red('m', { type: 'lapis' })]],
      { action: 'move', movedStoneId: 'm', movedFrom: 9, previousCompleted: [3, 4, 7, 11], scoredLines: [4] });
    expect(result.mills[0]).toMatchObject({ formation: 'exchange', linked: true, total: 135 });
  });

  it('The Turnstile returns two actions per copy only on the first Exchange of a Measure', () => {
    const state = table(allRed([0, 1, 2, 11, 19]), [], { scoredLines: [0], patch: { relics: ['the-turnstile', 'the-turnstile'] } });
    const first = moveStone(state, 2, 3);
    expect(first.extraActions).toEqual([{ relic: 'the-turnstile', count: 4 }]);
    expect(first.state.actions).toBe(state.actions + 3);
    const later = moveStone({ ...state, roundFormationCounts: first.state.roundFormationCounts }, 2, 3);
    expect(later.score?.mills[0].formation).toBe('exchange');
    expect(later.state.actions).toBe(state.actions - 1);
  });

  it('The Abutments pay once for a pair of separate groups, before the Bridge is made', () => {
    const state = table(allRed([0, 1, 2, 4, 5, 8, 9]), ['red', 'red', 'red'], { patch: { relics: ['the-abutments'] } });
    const pair = placeStone(state, 0, 6);
    expect(pair.extraActions).toEqual([{ relic: 'the-abutments', count: 2 }]);
    expect(pair.state.actions).toBe(state.actions + 1);
    const third = placeStone(pair.state, 1, 10);
    expect(third.score?.mills[0].formation).toBe('simple');
    expect(third.state.actions).toBe(pair.state.actions - 1);
    const span = placeStone(third.state, 2, 3);
    expect(span.score?.mills[0].formation).toBe('bridge');
    expect(span.state.actions).toBe(third.state.actions - 1);
    expect(restartRound(span.state).memory.used ?? []).not.toContain('the-abutments');
  });

  it('The Abutments ignore disjoint ends of a single connected chain', () => {
    const chain = table(allRed([0, 1, 2, 3, 4, 5]), ['red'], { patch: { reflectionAwarded: true, relics: ['the-abutments'] } });
    const paid = placeStone(chain, 0, 6);
    expect(paid.score?.mills[0].formation).toBe('linked');
    expect(paid.state.actions).toBe(chain.actions - 1);
  });

  it('The Memory Glass grows after a Reflection and carries its bonus to later direct mills', () => {
    const state = table(allRed([0, 1, 2, 4, 5]), ['red', 'red'], { patch: { relics: ['the-memory-glass'] } });
    const pair = placeStone(state, 0, 6);
    expect(pair.score?.points).toBe(360);
    expect(pair.relicGrowth).toEqual([{ relic: 'the-memory-glass', amount: 40, total: 40 }]);
    const span = placeStone(pair.state, 1, 3);
    expect(flat(span.score!, 'The Memory Glass')).toEqual([{ label: 'The Memory Glass', amount: 40, relic: 'the-memory-glass' }]);
    expect(span.state.relicGrowth?.['the-memory-glass']).toBe(40);
    const later = placeStone({ ...state, relicGrowth: restartRound(span.state).relicGrowth }, 0, 6);
    expect(later.score?.points).toBe(400);
    expect(later.state.relicGrowth?.['the-memory-glass']).toBe(80);
  });
});
