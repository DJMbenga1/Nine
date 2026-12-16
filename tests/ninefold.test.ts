/*
 * Exchange, Bridge and Equilibrium: the three formations that make nine. Classic lines used below:
 *   0 outer north [0,1,2]   3 outer west [6,7,0]   4 middle north [8,9,10]   6 middle south [12,13,14]
 *   7 middle west [14,15,8] 8 inner north [16,17,18] 11 inner west [22,23,16] 12 north file [1,9,17]
 *   15 west file [7,15,23]
 */
import { describe, expect, it } from 'vitest';
import { BOARD_IDS, boardOf, completeMillIds, emptyBoard, type BoardGeometry } from '../src/game/board';
import {
  BALANCE,
  DIRECT_FORMATIONS,
  FORMATION_DEFS,
  FORMATION_IDS,
  FORMATION_ROWS,
  PACT_FORMATIONS,
  RELIC_DEFS,
  RELIC_IDS,
  emptyFormationLevels,
  formationBonus,
  formationLevels,
} from '../src/game/defs';
import {
  buyMastery,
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
      ['simple', 'linked', 'restoration'],
      ['double', 'exchange', 'bridge'],
      ['spectrum', 'equilibrium', 'perfect-ring'],
    ]);
    expect([...DIRECT_FORMATIONS].sort()).toEqual(['bridge', 'double', 'exchange', 'linked', 'restoration', 'simple']);
    // Threefold Pact still raises the four its text names, and no others.
    expect(PACT_FORMATIONS).toEqual(['simple', 'double', 'linked', 'restoration']);
    for (const id of FORMATION_IDS) {
      expect(STUDY_TAGS[id]).toBeDefined();
      expect(SYNERGY_TAGS).toContain(id);
      expect(FORMATION_DEFS[id].requirement.length).toBeGreaterThan(10);
    }
    expect(formationBonus('exchange', 1)).toBe(75);
    expect(formationBonus('bridge', 1)).toBe(100);
    expect(formationBonus('equilibrium', 1)).toBe(150);
    // (75 + 2 × 85), doubled by the Corpus Hermeticum.
    expect(formationBonus('exchange', 3, true)).toBe(490);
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
    expect(flat(result, 'Exchange')).toEqual([{ label: 'Exchange', amount: 75 }]);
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
    expect(score(slid, { ...move, mastery: { exchange: 4 } }, ['false-geometry']).mills[0].flats.find((entry) => entry.label === 'Exchange')?.amount).toBe(75);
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
    expect(flat(result, 'Bridge')).toEqual([{ label: 'Bridge', amount: 100 }]);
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

describe('Equilibrium', () => {
  // Outer north, middle south and inner west share no stone. The last stone lands at 16.
  const apart: [number, Stone][] = [...reds([0, 1, 2, 12, 13, 14, 22, 23]), [16, red('p')]];

  it('is three standing mills that share no stone', () => {
    const result = score(apart, { previousCompleted: [0, 6] });
    expect(result.achievements).toEqual([{ id: 'equilibrium', mills: [0, 6, 11], points: 150 }]);
    expect(result.points).toBe(30 + 150);
    expect(result.highlight.map((line) => line.millId).sort((a, b) => a - b)).toEqual([0, 6, 11]);
  });

  it('needs three: two mills apart are not enough', () => {
    expect(score([...reds([0, 1, 2, 12, 13]), [14, red('p')]], { previousCompleted: [0] }).achievements).toEqual([]);
  });

  it('needs them apart: three mills that touch are not enough', () => {
    // Outer north, east and south: north and south are apart, but east touches both.
    expect(score([...reds([0, 1, 2, 3, 4, 5]), [6, red('p')]], { previousCompleted: [0, 1] }).achievements).toEqual([]);
  });

  it('finds three apart among any number of lines, not only the first it meets', () => {
    // Lines 0, 2, 3, 12 and 14 stand. Taking outer north and outer south first leaves nothing apart
    // from both; outer west, the north file and the south file are the three.
    expect(disjointTriple([0, 2, 3, 12, 14], boardOf('classic'))).toEqual([3, 12, 14]);
    const result = score([...reds([0, 1, 2, 4, 5, 6, 7, 9, 17, 13]), [21, red('p')]], { previousCompleted: [0, 2, 3, 12] });
    expect(result.achievements).toEqual([{ id: 'equilibrium', mills: [3, 12, 14], points: 150 }]);
  });

  it('asks nothing of color', () => {
    const mixed = score([[0, red('a')], [1, red('b')], [2, red('c')], [12, blue('d')], [13, blue('e')], [14, blue('f')], [22, red('g')], [23, red('h')], [16, red('p')]], { previousCompleted: [0, 6] });
    expect(mixed.achievements.map((award) => award.id)).toEqual(['equilibrium']);
    const green3 = score([...apart.map(([pos, entry]) => [pos, green(entry.id)] as [number, Stone])], { previousCompleted: [0, 6] });
    expect(green3.achievements.map((award) => award.id)).toEqual(['equilibrium']);
  });

  it('pays once a Measure', () => {
    expect(score(apart, { previousCompleted: [0, 6], equilibriumAwarded: true }).achievements).toEqual([]);
  });

  it('is kept through the Measure, whatever becomes of the lines, and offered again in the next', () => {
    // Outer north and middle south scored earlier this Measure; inner west is about to close.
    let state = table(allRed([0, 1, 2, 12, 13, 14, 22, 23]), ['red'], { scoredLines: [0, 6] });
    const preview = previewPlace(state, 0, 16);
    const placed = placeStone(state, 0, 16);
    expect(essence(preview)).toEqual(essence(placed.score));
    expect(placed.score?.achievements.map((award) => award.id)).toEqual(['equilibrium']);
    state = placed.state;
    expect(state.equilibriumAwarded).toBe(true);
    // Break middle south, then form it again: Equilibrium stands again, but is not paid twice.
    const broken = moveStone(state, 13, 21);
    expect(broken.ok).toBe(true);
    const formed = moveStone(broken.state, 21, 13);
    expect(formed.score?.mills.map((mill) => mill.formation)).toEqual(['restoration']);
    expect(formed.score?.achievements).toEqual([]);
    expect(formed.state.formationCounts.equilibrium).toBe(1);
    expect(formed.state.roundFormationCounts.equilibrium).toBe(1);
    // Restarting the Measure takes the count back; a new Measure offers it again.
    expect(restartRound(formed.state).formationCounts.equilibrium).toBe(0);
    const shop = setTarget(formed.state, 0);
    expect(shop.phase).toBe('shop');
    const next = leaveShop(shop);
    expect(next.round).toBe(2);
    expect(next.equilibriumAwarded).toBe(false);
    expect(next.formationCounts.equilibrium).toBe(1);
  });

  it('pays beside Spectrum and Perfect Ring, in the order of the Ledger', () => {
    const spectrum = score(
      [[0, red('a')], [1, red('b')], [2, red('c')], [8, blue('d')], [9, blue('e')], [10, blue('f')], [16, green('g')], [17, green('h')], [18, green('i')]],
      { previousCompleted: [0, 4] },
    );
    expect(spectrum.achievements.map((award) => award.id)).toEqual(['spectrum', 'equilibrium']);
    expect(spectrum.points).toBe(30 + 250 + 150);
    // The outer ring closes, and outer north, outer south and inner north stand apart.
    const ring = score([...reds([0, 1, 2, 3, 4, 5, 6, 16, 17, 18]), [7, red('p')]], { previousCompleted: [0, 1, 2, 8] });
    expect(ring.achievements.map((award) => award.id)).toEqual(['equilibrium', 'perfect-ring']);
    expect(ring.achievements[0].mills).toEqual([0, 2, 8]);
  });

  it('keeps its own lifecycle under the Omens', () => {
    // The Unison and The Unclosed Ring name other achievements; Equilibrium is untouched.
    expect(score(apart, { previousCompleted: [0, 6] }, ['unison', 'broken-circle']).achievements.map((award) => award.id)).toEqual(['equilibrium']);
    // The Great Forgetting: earned, and spent, for nothing.
    expect(score(apart, { previousCompleted: [0, 6] }, ['great-forgetting']).achievements).toEqual([{ id: 'equilibrium', mills: [0, 6, 11], points: 0 }]);
    // The False Geometry reads level I whatever was studied.
    expect(score(apart, { previousCompleted: [0, 6], mastery: { equilibrium: 3 } }, ['false-geometry']).achievements[0].points).toBe(150);
    // 150 + 2 × 225.
    expect(score(apart, { previousCompleted: [0, 6], mastery: { equilibrium: 3 } }).achievements[0].points).toBe(600);
    // The Broken Serpent: a line formed again scores nothing, so nothing is awarded on it.
    expect(score(apart, { previousCompleted: [0, 6], scoredLines: [11] }, ['broken-serpent']).achievements).toEqual([]);
  });

  it('can be made on every board, in fewer actions than any Measure gives', () => {
    for (const id of BOARD_IDS) {
      const geometry = boardOf(id);
      const triple = disjointTriple(geometry.mills.map((_, mill) => mill), geometry);
      expect(triple, id).not.toBeNull();
      const points = triple!.flatMap((mill) => geometry.mills[mill]);
      expect(new Set(points).size, id).toBe(9);
      expect(points.length, id).toBeLessThanOrEqual(Math.min(...BALANCE.actions));
      // Played out: eight stones down, the ninth placed from the hand.
      const last = points[points.length - 1];
      const state = table(allRed(points.slice(0, -1)), ['red'], { boardId: id });
      const placed = placeStone(state, 0, last);
      expect(placed.ok, id).toBe(true);
      expect(placed.score?.achievements.map((award) => award.id), id).toContain('equilibrium');
    }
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
    expect(RELIC_TAGS['the-tripod'].equilibrium).toBe(1);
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

  it('The Delphic Tripod: direct mills score ×4 while three lines that share no stone stand', () => {
    const plain = score(apart, { previousCompleted: [0, 6] });
    const steady = score(apart, { previousCompleted: [0, 6], relics: ['the-tripod'] });
    expect(tripled(steady, 'The Delphic Tripod')).toEqual([{ label: 'The Delphic Tripod', factor: 4, relic: 'the-tripod' }]);
    expect(steady.mills[0].total).toBe(plain.mills[0].total * 4);
    // The Equilibrium award itself is not a direct mill, and is not doubled.
    expect(steady.achievements).toEqual(plain.achievements);
    // Two lines apart double the mill.
    expect(tripled(score([...reds([0, 1, 2, 12, 13]), [14, red('p')]], { previousCompleted: [0], relics: ['the-tripod'] }), 'The Delphic Tripod')).toMatchObject([{ factor: 2 }]);
    // Once three stand apart, any later line is quadrupled, Equilibrium paid or not, even one that touches them.
    const later = score([...reds([0, 1, 2, 12, 13, 14, 22, 23, 16, 7]), [15, red('p')]], {
      previousCompleted: [0, 6, 11],
      relics: ['the-tripod'],
      equilibriumAwarded: true,
    });
    expect(later.mills.map((mill) => [mill.millId, mill.formation])).toEqual([[15, 'linked']]);
    expect(tripled(later, 'The Delphic Tripod')).toHaveLength(1);
    // The Hollow silences it with every other relic.
    expect(tripled(score(apart, { previousCompleted: [0, 6], relics: ['the-tripod'] }, ['hollow']), 'The Delphic Tripod')).toEqual([]);
  });

  it('forecasts with each relic exactly what the action does', () => {
    const exchange = table(allRed([0, 1, 2, 8, 10, 14, 15]), [], { scoredLines: [0], patch: { relics: ['the-changeling'] } });
    expect(essence(previewMove(exchange, 1, 9))).toEqual(essence(moveStone(exchange, 1, 9).score));
    expect(moveStone(exchange, 1, 9).score?.mills[0].multipliers.map((mult) => mult.label)).toContain('The Changeling');
    const bridge = table(allRed([6, 7, 0, 22, 23, 16]), ['red'], { patch: { relics: ['the-keystone'] } });
    expect(essence(previewPlace(bridge, 0, 15))).toEqual(essence(placeStone(bridge, 0, 15).score));
    expect(placeStone(bridge, 0, 15).score?.mills[0].multipliers.map((mult) => mult.label)).toContain('The Keystone');
    const balanced = table(allRed([0, 1, 2, 12, 13, 14, 22, 23]), ['red'], { patch: { relics: ['the-tripod'] } });
    expect(essence(previewPlace(balanced, 0, 16))).toEqual(essence(placeStone(balanced, 0, 16).score));
    expect(placeStone(balanced, 0, 16).score?.mills[0].multipliers.map((mult) => mult.label)).toContain('The Delphic Tripod');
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

  it('sells Exchange, Bridge and Equilibrium studies like any other', () => {
    for (const id of ['exchange', 'bridge', 'equilibrium'] as const) {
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
    expect(formationsScored([{ formation: 'exchange' }, { formation: 'bridge' }], [{ id: 'equilibrium' }, { id: 'perfect-ring' }, { id: 'perfect-ring' }]))
      .toEqual(['exchange', 'bridge', 'equilibrium', 'perfect-ring']);
    // The Grand Design counts every distinct formation seen this Measure, the new ones among them.
    const designed = score([...reds([6, 7, 0, 22, 23, 16]), [15, red('p')]], { previousCompleted: [3, 11], relics: ['the-grand-design'], seen: ['exchange', 'equilibrium'] });
    // +40 for each of the two formations already seen this Measure.
    expect(flat(designed, 'The Grand Design')[0]?.amount).toBe(80);
    expect(designed.aftermath.seen).toEqual(['exchange', 'equilibrium', 'bridge']);
    // The Corpus Hermeticum doubles Equilibrium with the other achievements.
    const rosetta = score([...reds([0, 1, 2, 12, 13, 14, 22, 23]), [16, red('p')]], { previousCompleted: [0, 6], relics: ['the-rosetta-stone'] });
    expect(rosetta.achievements[0].points).toBe(300);
    // The Compasses stays with Simple Mills.
    const slid = score([[0, red('a')], [2, red('c')], [8, red('d')], [9, red('m')], [10, red('e')]], {
      action: 'move', movedStoneId: 'm', movedFrom: 1, previousCompleted: [0], scoredLines: [0], relics: ['first-principles'],
    });
    expect(slid.mills[0].formation).toBe('exchange');
    expect(flat(slid, 'The Compasses')).toEqual([]);
    // Quartz reads the mill's own formation: Exchange studied to III adds 15 × 3.
    const quartz = score([[0, red('a')], [2, red('c')], [8, red('d')], [9, red('m', { type: 'quartz' })], [10, red('e')]], {
      action: 'move', movedStoneId: 'm', movedFrom: 1, previousCompleted: [0], scoredLines: [0], mastery: { exchange: 3 },
    });
    expect(quartz.mills[0].parts.find((part) => part.stoneId === 'm')?.amount).toBe(10 + 45);
  });

  it('reads an older Attempt that never knew the new formations', () => {
    const six = { simple: 2, double: 1, linked: 3, restoration: 1, spectrum: 1, 'perfect-ring': 1 };
    expect(formationLevels(six as never, 1)).toEqual({ ...emptyFormationLevels(1), simple: 2, linked: 3 });
    const counts = { simple: 4, double: 0, linked: 2, restoration: 0, spectrum: 0, 'perfect-ring': 0 };
    const old = table(allRed([6, 7, 0, 22, 23, 16]), ['red'], {
      patch: { mastery: six as never, formationCounts: counts as never, roundFormationCounts: counts as never, equilibriumAwarded: undefined },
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
    expect(a.equilibriumAwarded).toBe(true);
  });

  it('lays out any formation one action short, on every board, for the debug panel', () => {
    for (const boardId of BOARD_IDS) {
      for (const id of FORMATION_IDS) {
        const state = debugLayout(table({}, [], { boardId }), id);
        const geometry = boardOf(boardId);
        const found: string[] = [];
        for (let pos = 0; pos < geometry.points.length; pos++) {
          const preview = previewPlace(state, 0, pos);
          if (preview) found.push(...preview.mills.map((mill) => mill.formation), ...preview.achievements.map((award) => award.id));
          for (const to of geometry.neighbors[pos]) {
            const moved = previewMove(state, pos, to);
            if (moved) found.push(...moved.mills.map((mill) => mill.formation), ...moved.achievements.map((award) => award.id));
          }
        }
        expect(found, `${boardId} ${id}`).toContain(id);
      }
    }
  });
});
