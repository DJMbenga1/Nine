import { describe, expect, it } from 'vitest';
import { BOARD_IDS, boardOf, emptyBoard } from '../src/game/board';
import {
  AFFLICTION_KINDS, MARK_DEGREE,
  CHALLENGE_CONFIG,
  COLOR_KINDS,
  colorCapFor,
  introducedBy,
  afflictionBudget,
  budgetCounts,
  closedPoints,
  drawSchedule,
  instability,
  omensAt,
  prepareMeasure,
  sealFeasible,
  sealsOpenedBy,
  settleMeasure,
  surveyOverlay,
  tierAt,
} from '../src/game/challenge';
import {
  activeInstrument,
  buyAction,
  allStones,
  challengeFor,
  chooseLiving,
  continueEndless,
  createRun,
  discardStone,
  editMeasure,
  forceChallenge,
  grantEngraving,
  grantRelic,
  leaveShop,
  moveStone,
  moveTargets,
  placeStone,
  placementTargets,
  previewPlace,
  restockShop,
  restartRound,
  setActions,
  setChallenges,
  setSchedule,
  setTarget,
} from '../src/game/game';
import { drawPaleNature, lockOmen } from '../src/game/omen-draw';
import { COMBINED_OMENS, OMEN_DEFS, OMEN_IDS, OMEN_POOLS, PALE_TYPES, suppressionOf } from '../src/game/omens';
import { evaluateTransition, type ScoreChallenge, type ScoreQuery } from '../src/game/scoring';
import type { BoardId, GameState, IntrinsicId, OmenId, Stone } from '../src/game/types';
import { arrange, asOrdinary, colorsBySize, stone } from './helpers';

const red = (id: string, base = 10, extra: Partial<Stone> = {}): Stone => stone({ id, color: 'red', baseValue: base, ...extra });
const blue = (id: string, base = 10): Stone => stone({ id, color: 'blue', baseValue: base });
const green = (id: string, base = 10): Stone => stone({ id, color: 'green', baseValue: base });

function score(
  entries: [number, Stone][],
  patch: Partial<ScoreQuery> = {},
  omens: OmenId[] = [],
  extra: Partial<ScoreChallenge> & { pale?: IntrinsicId } = {},
) {
  const board = emptyBoard();
  for (const [pos, entry] of entries) board[pos] = entry;
  const { pale, ...rest } = extra;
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
    challenge: { suppression: suppressionOf(omens, pale ?? null), ...rest },
  });
}

/** The resonance chain from the resonance tests: mill 0 is new, 12, 4 and 5 stand. */
function chain(omens: OmenId[] = [], extra: Partial<ScoreChallenge> = {}) {
  return score(
    [
      [0, red('a', 30)],
      [1, red('b', 20)],
      [2, red('c', 20)],
      [9, red('d')],
      [17, red('e')],
      [8, red('f')],
      [10, red('g')],
      [11, red('h')],
      [12, red('i')],
    ],
    { previousCompleted: [12, 4, 5] },
    omens,
    extra,
  );
}

const SIMPLE_LINE: [number, Stone][] = [
  [0, red('a')],
  [1, red('b')],
  [2, red('c')],
];

/** Keep the Workshop open until the given Measure begins, keeping every Measure on the way. */
function reach(state: GameState, round: number): GameState {
  let current = state;
  while (current.round < round || current.phase !== 'playing') {
    if (current.phase === 'playing') current = setTarget(current, 0);
    else if (current.phase === 'shop') current = leaveShop(current);
    else if (current.phase === 'victory') current = continueEndless(current);
    else throw new Error(`Stopped in ${current.phase} at Measure ${current.round}.`);
  }
  return current;
}

function plainRun(seed = 1, board: BoardId = 'classic'): GameState {
  return asOrdinary(createRun(seed, { board }));
}

describe('the Omen schedule', () => {
  it('draws one Omen of each tier, reproducibly, from the seed alone', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const drawn = drawSchedule(seed);
      expect(drawn).toEqual(drawSchedule(seed));
      expect(OMEN_POOLS.lesser).toContain(drawn.schedule[0]);
      expect(OMEN_POOLS.greater).toContain(drawn.schedule[1]);
      expect(OMEN_POOLS.final).toContain(drawn.schedule[2]);
      expect(new Set(drawn.schedule).size).toBe(3);
      expect(PALE_TYPES).toContain(drawn.pale);
    }
  });

  it('reaches every Omen across many seeds', () => {
    const seen = new Set<OmenId>();
    for (let seed = 1; seed <= 400; seed++) for (const id of drawSchedule(seed).schedule) seen.add(id);
    expect(seen.size).toBe(OMEN_IDS.length);
    expect(OMEN_IDS).toHaveLength(29);
    expect(OMEN_POOLS.lesser).toHaveLength(9);
    expect(OMEN_POOLS.greater).toHaveLength(10);
    expect(OMEN_POOLS.final).toHaveLength(10);
  });

  it('reserves one unit for each kind when a pair draws only two units', () => {
    const { budgets, pairChance } = CHALLENGE_CONFIG;
    const saved = budgets.moderate;
    const chance = pairChance.moderate;
    try {
      // The base share and the density bonus together cover exactly two points.
      const share = 2 / 24 - CHALLENGE_CONFIG.extraShare;
      budgets.moderate = [share, share];
      pairChance.moderate = 1;
      const source = { seed: 1, boardId: 'classic' as const, enabled: true, ...drawSchedule(1), combinedFrom: null };
      const measure = prepareMeasure(source, 4, { severity: 'moderate' });
      expect(measure.report.budget).toBe(2);
      expect(new Set(measure.afflictions).size).toBe(2);
    } finally {
      budgets.moderate = saved;
      pairChance.moderate = chance;
    }
  });

  it('places challenges on the Nine-Measure rhythm, on every board', () => {
    for (const boardId of BOARD_IDS) {
      const points = boardOf(boardId).points.length;
      const [, most] = afflictionBudget(points, CHALLENGE_CONFIG.afflictions[2]!.range!, 2);
      for (let seed = 1; seed <= 40; seed++) {
        const source = { seed, boardId, enabled: true, ...drawSchedule(seed), combinedFrom: null };
        const kinds = Array.from({ length: 9 }, (_, index) => prepareMeasure(source, index + 1));
        const where = `${boardId}/${seed}`;
        expect(kinds[0], where).toMatchObject({ kind: 'affliction', severity: 'minor' });
        expect(kinds[0].afflictions.some(kind => !['binding', 'fracture', 'severance', 'insulated'].includes(kind))).toBe(true);
        expect(kinds[0].report.junctions).toBeGreaterThan(0);
        const second = kinds[1];
        expect(second, where).toMatchObject({ kind: 'affliction', severity: 'minor' });
        expect(second.report.budget, where).toBeLessThanOrEqual(most);
        expect(kinds[2], where).toMatchObject({ kind: 'omen', tier: 'lesser', omens: [source.schedule[0]] });
        expect(kinds[3], where).toMatchObject({ kind: 'affliction', severity: 'moderate' });
        expect(kinds[4], where).toMatchObject({ kind: 'affliction', severity: 'moderate' });
        expect(kinds[5], where).toMatchObject({ kind: 'omen', tier: 'greater', omens: [source.schedule[1]] });
        expect(kinds[6], where).toMatchObject({ kind: 'affliction', severity: 'severe' });
        expect(kinds[7], where).toMatchObject({ kind: 'affliction', severity: 'final' });
        expect(kinds[8], where).toMatchObject({ kind: 'omen', tier: 'final', omens: [source.schedule[2]] });
        // Every Affliction passed the board's validation: enough lines usable, Seals all openable.
        for (const measure of kinds) {
          expect(measure.afflictions.length, where).toBeGreaterThan(0);
          const need = Math.max(2, Math.ceil(measure.report.totalMills * CHALLENGE_CONFIG.minUsable[measure.severity!]));
          expect(measure.report.usableMills, `${where} M${measure.round}`).toBeGreaterThanOrEqual(need);
          expect(measure.report.reachableMills, `${where} M${measure.round}`).toBeGreaterThanOrEqual(measure.report.usableMills);
        }
      }
    }
  });

  it('draws each scheduled Affliction to its Measure budget', () => {
    for (const boardId of BOARD_IDS) {
      const points = boardOf(boardId).points.length;
      for (let seed = 1; seed <= 30; seed++) {
        const source = { seed, boardId, enabled: true, ...drawSchedule(seed), combinedFrom: null };
        for (const round of [2, 3, 4, 5, 6, 7, 8, 9]) {
          const measure = prepareMeasure(source, round);
          if (measure.omens.some((id) => OMEN_DEFS[id].board)) continue;
          const [least, most] = afflictionBudget(points, CHALLENGE_CONFIG.afflictions[round]!.range!, round);
          expect(measure.report.budget).toBeGreaterThanOrEqual(least);
          if (!measure.report.reduced && measure.report.budget >= 2) {
            expect(measure.afflictions.length).toBeGreaterThanOrEqual(2);
          }
          expect(measure.afflictions.length).toBeLessThanOrEqual(round >= 4 ? 3 : 2);
          expect(measure.report.budget, `${boardId}/${seed} M${round}`).toBeLessThanOrEqual(most);
          expect(measure.report.positions, `${boardId}/${seed} M${round}`).toBeLessThanOrEqual(most);
        }
      }
    }
  });

  it('calculates scheduled budgets from the same percentages on every board', () => {
    for (const boardId of BOARD_IDS) {
      const points = boardOf(boardId).points.length;
      for (let round = 2; round <= 9; round++) {
        const [low, high] = CHALLENGE_CONFIG.afflictions[round]!.range!;
        expect(afflictionBudget(points, [low, high], round)).toEqual(budgetCounts(points, [low + 0.04, high + 0.04]));
      }
      const [low, high] = CHALLENGE_CONFIG.endless[0].range;
      expect(afflictionBudget(points, [low, high], 11)).toEqual(budgetCounts(points, [low + 0.04, high + 0.04]));
    }
  });

  it('scales physical Omen budgets by points or connections', () => {
    for (const boardId of BOARD_IDS) {
      const geometry = boardOf(boardId);
      const run = { ...createRun(5, { board: boardId }), round: 3 };
      for (const id of OMEN_IDS) {
        const board = OMEN_DEFS[id].board;
        if (!board) continue;
        const measure = forceChallenge(run, { omens: [id] }).challenge.measure!;
        const size = board.kind === 'severance' ? geometry.connections.length : geometry.points.length;
        const share = board.kind === 'ninth-seal' ? board.fraction + 0.04 : 1 / 6;
        expect(measure.report.budget, `${boardId} ${id}`).toBe(Math.max(1, Math.round(size * share)));
        if (board.kind === 'ninth-seal') {
          expect(measure.sealed.length + measure.seals.length).toBe(measure.report.budget);
          expect(measure.sealed.length).toBe(Math.floor(measure.report.budget * 2 / 3));
        }
      }
    }
  });

  it('draws triples from Measure IV and avoids conflicts with Omen rules', () => {
    const triples = new Set<number>();
    for (let seed = 1; seed <= 100; seed++) {
      const source = { seed, boardId: 'classic' as const, enabled: true, ...drawSchedule(seed), combinedFrom: null };
      for (const round of [3, 4, 5, 6, 7, 8, 9]) {
        const m = prepareMeasure(source, round);
        const sup = suppressionOf(m.omens, m.pale);
        if (sup.fixed) expect(m.bound.length + m.severed.length + m.fracture.length).toBe(0);
        if (sup.resonance) expect(m.insulated).toHaveLength(0);
        if (sup.vanishing) expect(m.sealed.length + m.seals.length + m.fracture.length + m.unstable.length).toBe(0);
        if (m.afflictions.length === 3) triples.add(round);
      }
    }
    expect([...triples].sort()).toEqual([4, 5, 6, 7, 8, 9]);
  });

  it('can still roll a scheduled Affliction by chance, as Measures IV and VII once did', () => {
    const saved = CHALLENGE_CONFIG.afflictions[4];
    CHALLENGE_CONFIG.afflictions[4] = { severity: 'minor', chance: 0.35 };
    try {
      let hits = 0;
      const total = 600;
      for (let seed = 1; seed <= total; seed++) {
        const source = { seed, boardId: 'classic' as BoardId, enabled: true, ...drawSchedule(seed), combinedFrom: null };
        const measure = prepareMeasure(source, 4);
        if (measure.kind === 'affliction') {
          hits += 1;
          expect(measure.severity).toBe('minor');
        }
      }
      expect(hits / total).toBeGreaterThan(0.35 - 0.06);
      expect(hits / total).toBeLessThan(0.35 + 0.06);
    } finally {
      CHALLENGE_CONFIG.afflictions[4] = saved;
    }
  });

  it('continues Beyond the Ninth: two Afflictions, then a Final-tier Omen, never repeated twice running', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const source = { seed, boardId: 'classic' as BoardId, enabled: true, ...drawSchedule(seed), combinedFrom: null };
      let previous = source.schedule[2];
      for (let round = 10; round <= 40; round++) {
        const measure = prepareMeasure(source, round);
        const step = (round - 10) % 3;
        if (step < 2) expect(measure).toMatchObject({ kind: 'affliction', severity: 'endless' });
        if (step === 2) {
          expect(measure.kind).toBe('omen');
          expect(tierAt(round)).toBe('final');
          expect(measure.omens).toHaveLength(1);
          expect(OMEN_POOLS.final).toContain(measure.omens[0]);
          expect(measure.omens[0]).not.toBe(previous);
          previous = measure.omens[0];
        }
      }
    }
  });

  it('can pair Omens far Beyond the Ninth when combinations are turned on', () => {
    const seed = 5;
    const source = { seed, boardId: 'classic' as BoardId, enabled: true, ...drawSchedule(seed), combinedFrom: 21 };
    expect(omensAt(source, seed, 18)).toHaveLength(1);
    const paired = omensAt(source, seed, 21);
    expect(paired).toHaveLength(2);
    expect(COMBINED_OMENS.some((pair) => pair[0] === paired[0] && pair[1] === paired[1])).toBe(true);
  });

  it('does not depend on non-scoring actions before an Omen is due', () => {
    const left = plainRun(7);
    let right = plainRun(7);
    const placed = placeStone(right, 0, 5);
    right = placed.state;
    right = discardStone(right, 0).state;
    const a = setTarget(left, 0);
    const b = setTarget(right, 0);
    expect(a.challenge.upcoming).toEqual(b.challenge.upcoming);
    expect(challengeFor(a, 9)).toEqual(challengeFor(b, 9));
    expect(challengeFor(a, 5)).toEqual(challengeFor(b, 5));
    // The next Measure's Auspices come from the seed and the Measure alone, too.
    expect(leaveShop(a).auspices?.length).toBeGreaterThan(0);
    expect(leaveShop(a).auspices).toEqual(leaveShop(b).auspices);
  });

  it('is untouched by previews', () => {
    const state = reach(plainRun(3), 5);
    const before = JSON.stringify(state.challenge);
    const auspices = JSON.stringify(state.auspices);
    for (let pos = 0; pos < state.board.length; pos++) previewPlace(state, 0, pos);
    expect(JSON.stringify(state.challenge)).toBe(before);
    expect(JSON.stringify(state.auspices)).toBe(auspices);
  });
});

describe('board-aware generation', () => {
  it('passes structural validation on all six boards across many seeds and Measures', () => {
    let measures = 0;
    let reduced = 0;
    const started = Date.now();
    for (const boardId of BOARD_IDS) {
      const geometry = boardOf(boardId);
      for (let seed = 1; seed <= 40; seed++) {
        const source = { seed, boardId, enabled: true, ...drawSchedule(seed), combinedFrom: null };
        for (let round = 1; round <= 30; round++) {
          const measure = prepareMeasure(source, round);
          measures += 1;
          if (measure.report.reduced) reduced += 1;
          const sup = suppressionOf(measure.omens, measure.pale);
          const survey = surveyOverlay(geometry, measure, sup);
          expect(survey.sealsFeasible).toBe(true);
          if (measure.severity) {
            const need = Math.max(2, Math.ceil(geometry.mills.length * CHALLENGE_CONFIG.minUsable[measure.severity]));
            expect(survey.usableMills).toBeGreaterThanOrEqual(need);
            // Every color keeps the floor, and may enter half the open points at every phase.
            for (const color of ['red', 'blue', 'green'] as const) expect(survey.colorMills![color]).toBeGreaterThanOrEqual(need);
            expect(survey.opening).toBeGreaterThanOrEqual(CHALLENGE_CONFIG.minOpening);
            if (measure.unstable.length) {
              const closed = surveyOverlay(geometry, {
                ...measure, sealed: [...measure.sealed, ...measure.unstable], unstable: [],
              }, sup);
              expect(closed.usableMills).toBeGreaterThanOrEqual(need);
              expect(closed.sealsFeasible).toBe(true);
              expect(closed.largestRegion).toBeGreaterThanOrEqual(closed.openPositions * CHALLENGE_CONFIG.minRegion);
            }
          }
          const points = [
            ...measure.sealed,
            ...measure.dormant,
            ...measure.bound,
            ...measure.insulated,
            ...measure.fracture,
            ...measure.unstable,
            ...measure.seals.map((seal) => seal.pos),
            ...measure.stained.map((point) => point.pos),
            ...measure.locked.map((point) => point.pos),
            ...measure.alternating,
          ];
          expect(new Set(points).size).toBe(points.length);
          for (const pos of points) expect(pos).toBeLessThan(geometry.points.length);
          for (const [a, b] of measure.severed) expect(geometry.neighbors[a]).toContain(b);
          // Color marks: never two color kinds together, never more than the cap of one color, and a
          // Discord on a real connection, never severed, never at a closed or colored point.
          const colorKinds = measure.afflictions.filter((kind) => COLOR_KINDS.includes(kind));
          expect(colorKinds.length).toBeLessThanOrEqual(1);
          const colored = [...measure.stained, ...measure.locked];
          for (const color of ['red', 'blue', 'green'] as const) {
            expect(colored.filter((point) => point.color === color).length).toBeLessThanOrEqual(colorCapFor(colored.length));
          }
          const severedKeys = new Set(measure.severed.map(([a, b]) => `${Math.min(a, b)}:${Math.max(a, b)}`));
          const avoid = new Set([...measure.sealed, ...measure.seals.map((seal) => seal.pos), ...measure.stained.map((point) => point.pos), ...measure.locked.map((point) => point.pos), ...measure.alternating]);
          for (const [a, b] of measure.discord) {
            expect(geometry.neighbors[a]).toContain(b);
            expect(severedKeys.has(`${Math.min(a, b)}:${Math.max(a, b)}`)).toBe(false);
            expect(avoid.has(a) || avoid.has(b)).toBe(false);
          }
          for (const kind of measure.afflictions) if (round <= 9) expect(introducedBy(kind, round)).toBe(true);
          for (const pos of measure.insulated) expect(geometry.millsAt[pos].length).toBeGreaterThanOrEqual(2);
          if (measure.kind === 'omen') {
            const board = measure.omens.map((id) => OMEN_DEFS[id].board?.kind).find(Boolean);
            if (board) expect(measure.afflictions).toEqual(board === 'ninth-seal' ? ['sealed', 'seal'] : [board]);
            else expect(points.length + measure.severed.length + measure.discord.length).toBeGreaterThan(0);
          }
          if (measure.kind === 'affliction' && !measure.report.reduced && measure.severity && measure.severity !== 'endless') {
            const [lo, hi] = afflictionBudget(geometry.points.length, CHALLENGE_CONFIG.afflictions[round]!.range!, round);
            expect(measure.report.budget).toBeGreaterThanOrEqual(lo);
            expect(measure.report.budget).toBeLessThanOrEqual(hi);
          }
        }
      }
    }
    const elapsed = Date.now() - started;
    console.log(`generation: ${measures} Measures on ${BOARD_IDS.length} boards in ${elapsed} ms, ${reduced} with a reduced budget`);
    expect(reduced / measures).toBeLessThan(0.05);
  }, 30_000);

  it('draws varied Measure II combinations from the full pool on every board', () => {
    for (const boardId of BOARD_IDS) {
      const seen = new Set<string>();
      const mixes = new Set<string>();
      for (let seed = 1; seed <= 250; seed++) {
        const source = { seed, boardId, enabled: true, ...drawSchedule(seed), combinedFrom: null };
        const { afflictions } = prepareMeasure(source, 2);
        expect(afflictions).toHaveLength(2);
        for (const kind of afflictions) seen.add(kind);
        mixes.add([...afflictions].sort().join(','));
      }
      expect([...seen].sort()).toEqual(AFFLICTION_KINDS.filter(kind => !MARK_DEGREE[kind]).sort());
      expect(mixes.size).toBeGreaterThan(30);
      expect(mixes).toContain('binding,dormant');
    }
  });

  it('sizes the Omens that act on the board', () => {
    const run = plainRun(1);
    const sealed = forceChallenge(run, { omens: ['missing-points'] }).challenge.measure;
    expect(sealed.sealed).toHaveLength(4);
    const severed = forceChallenge(run, { omens: ['severance'] }).challenge.measure;
    expect(severed.severed).toHaveLength(5);
    const ninth = forceChallenge(run, { omens: ['ninth-seal'] }).challenge.measure;
    expect(ninth.sealed.length + ninth.seals.length).toBe(6);
    expect(ninth.sealed).toHaveLength(4);
    expect(ninth.seals).toHaveLength(2);
  });

  it('never assigns a Seal its Omens make impossible', () => {
    const open = new Set(boardOf('classic').points.map((point) => point.id));
    const overlay = { severed: [], bound: [], insulated: [], fracture: [] };
    const geometry = boardOf('classic');
    expect(sealFeasible('royal', open, geometry, overlay, suppressionOf(['division']))).toBe(false);
    expect(sealFeasible('ancient', open, geometry, overlay, suppressionOf(['broken-serpent']))).toBe(false);
    expect(sealFeasible('ancient', open, geometry, overlay, suppressionOf(['fixed-form']))).toBe(false);
    expect(sealFeasible('celestial', open, geometry, overlay, suppressionOf(['broken-circle']))).toBe(false);
    expect(sealFeasible('resonant', open, geometry, overlay, suppressionOf(['great-silence']))).toBe(false);
    expect(sealFeasible('resonant', open, geometry, overlay, suppressionOf([]))).toBe(true);
    expect(sealFeasible('celestial', open, geometry, overlay, suppressionOf([]))).toBe(true);
  });

  it('judges a Seal of several lines color by color: lines that share a stone share its color', () => {
    const geometry = boardOf('classic');
    const none = suppressionOf([]);
    const base = { severed: [], bound: [], insulated: [], fracture: [] };
    const all = new Set(geometry.points.map((point) => point.id));
    const ownPoint = (mill: number, others: number[]) => geometry.mills[mill].find((pos) => others.every((id) => !geometry.mills[id].includes(pos)))!;
    // Every square with glass of two colors on opposite sides: no ring is one color.
    const split = geometry.rings.flatMap((sides) => [
      { pos: geometry.mills[sides[0]][1], color: 'red' as const },
      { pos: geometry.mills[sides[2]][1], color: 'blue' as const },
    ]);
    expect(sealFeasible('celestial', all, geometry, { ...base, stained: split }, none)).toBe(false);
    const same = split.map((glass) => ({ ...glass, color: 'red' as const }));
    expect(sealFeasible('celestial', all, geometry, { ...base, stained: same }, none)).toBe(true);
    // Two lines through one point, each held to a different color by its own glass.
    const [a, b] = geometry.millsAt.find((ids) => ids.length >= 2)!;
    const pair = new Set([...geometry.mills[a], ...geometry.mills[b]]);
    const apart = [{ pos: ownPoint(a, [b]), color: 'red' as const }, { pos: ownPoint(b, [a]), color: 'green' as const }];
    for (const kind of ['harmonic', 'royal'] as const) {
      expect(sealFeasible(kind, pair, geometry, { ...base, stained: apart }, none)).toBe(false);
      expect(sealFeasible(kind, pair, geometry, { ...base, stained: apart.map((g) => ({ ...g, color: 'red' as const })) }, none)).toBe(true);
      expect(sealFeasible(kind, pair, geometry, { ...base, locked: apart }, none)).toBe(false);
    }
    // A chain of three lines whose ends take different colors cannot resonate to two mills.
    let chain: number[] | null = null;
    for (let x = 0; x < geometry.mills.length && !chain; x++) {
      for (let y = 0; y < geometry.mills.length && !chain; y++) {
        for (let z = 0; z < geometry.mills.length && !chain; z++) {
          const shares = (p: number, q: number) => geometry.mills[p].some((pos) => geometry.mills[q].includes(pos));
          if (new Set([x, y, z]).size === 3 && shares(x, y) && shares(y, z) && !shares(x, z)) chain = [x, y, z];
        }
      }
    }
    const [x, y, z] = chain!;
    const points = new Set([x, y, z].flatMap((id) => geometry.mills[id]));
    expect(geometry.mills.filter((mill) => mill.every((pos) => points.has(pos)))).toHaveLength(3);
    const ends = [{ pos: ownPoint(x, [y, z]), color: 'red' as const }, { pos: ownPoint(z, [x, y]), color: 'blue' as const }];
    expect(sealFeasible('resonant', points, geometry, { ...base, stained: ends }, none)).toBe(false);
    expect(sealFeasible('resonant', points, geometry, { ...base, stained: ends.map((g) => ({ ...g, color: 'blue' as const })) }, none)).toBe(true);
  });

  it('only draws Seals that can be opened without a wild stone, colors included', () => {
    // Seed 57's Ninth once drew a Celestial Seal with every square glazed in two colors.
    for (const board of ['classic', 'weaver', 'fractured'] as const) {
      const run = { ...createRun(57, { board }), round: 9 };
      const measure = forceChallenge(run, {}).challenge.measure;
      const geometry = boardOf(board);
      const open = new Set(geometry.points.map((point) => point.id).filter((pos) => !measure.sealed.includes(pos) && !measure.seals.some((seal) => seal.pos === pos)));
      for (const seal of measure.seals) {
        open.add(seal.pos);
      }
      for (const seal of measure.seals) {
        expect(sealFeasible(seal.kind, open, geometry, measure, suppressionOf(measure.omens))).toBe(true);
      }
    }
  });
});

describe('Afflictions', () => {
  it('Sealed Point: cannot be occupied', () => {
    const state = editMeasure(plainRun(1), (m) => ({ ...m, sealed: [5] }));
    expect(placementTargets(state)).not.toContain(5);
    expect(placeStone(state, 0, 5)).toMatchObject({ ok: false, reason: 'sealed' });
    expect(closedPoints(state.challenge.measure, state.board).has(5)).toBe(true);
  });

  it('Severance: blocks a slide but not the line through it', () => {
    let state = asOrdinary(createRun(1, { challenges: false, keepsakes: false }));
    const ids = colorsBySize(state)[0].ids;
    state = arrange(state, { board: { 0: ids[0], 1: ids[1] }, hand: [ids[2]] });
    state = editMeasure(state, (m) => ({ ...m, severed: [[0, 1], [1, 2]] }));
    expect(moveTargets(state, 0)).toEqual([7]);
    expect(moveStone(state, 1, 2)).toMatchObject({ ok: false, reason: 'severed' });
    const placed = placeStone(state, 0, 2);
    expect(placed.ok).toBe(true);
    expect(placed.score?.mills.map((mill) => mill.millId)).toEqual([0]);
  });

  it('Dormancy: the stone completes the line and contributes nothing', () => {
    expect(score(SIMPLE_LINE).mills[0].total).toBe(30);
    expect(score(SIMPLE_LINE, {}, [], { dormant: [1] }).mills[0].total).toBe(20);
    const gold = score([[0, red('a', 10, { intrinsic: 'gold' })], [1, red('b')], [2, red('c')]], {}, [], { dormant: [0] });
    expect(gold.money).toEqual([]);
    const ruby = score([[0, red('a', 10, { type: 'ruby' })], [1, red('b')], [2, red('c')]], {}, [], { dormant: [0] });
    expect(ruby.rubyGains).toEqual([]);
    // A Mirror cannot copy a dormant Gold stone beside it.
    const mirrored = score([[0, red('a', 10, { intrinsic: 'gold' })], [1, red('m', 10, { intrinsic: 'mirror' })], [2, red('c')]], {}, [], { dormant: [0] });
    expect(mirrored.money).toEqual([]);
    // Mill-level bonuses still apply: The Mason's Mark grows the middle stone after scoring.
    const mason = score(SIMPLE_LINE, { relics: ['master-mason'] }, [], { dormant: [0, 1, 2] });
    expect(mason.mills[0].total).toBe(0);
    expect(mason.rubyGains).toContainEqual({stoneId: SIMPLE_LINE[1][1].id, amount: 5, label: "The Mason's Mark"});
  });

  it('Dormancy: the rest of the mill reads no inscription on a dormant stone', () => {
    const asleep = { dormant: [0] };
    const fired = (result: ReturnType<typeof score>, relic: string) =>
      [...result.mills[0].flats, ...result.mills[0].multipliers].some((entry) => entry.relic === relic);
    const prism: [number, Stone][] = [[0, red('a', 10, { type: 'prism' })], [1, red('b')], [2, red('c')]];
    expect(fired(score(prism, { relics: ['alchemists-eye'] }), 'alchemists-eye')).toBe(true);
    expect(fired(score(prism, { relics: ['alchemists-eye'] }, [], asleep), 'alchemists-eye')).toBe(false);
    const gilded: [number, Stone][] = [[0, red('a', 10, { type: 'golden', enhancements: ['ruby'] })], [1, red('b')], [2, red('c')]];
    expect(score(gilded, { relics: ['the-collectors-eye'] }).relics).toContain('the-collectors-eye');
    expect(score(gilded, { relics: ['the-collectors-eye'] }, [], asleep).relics).not.toContain('the-collectors-eye');
    // An Opal beside a dormant inscribed stone finds no other cut.
    const opal: [number, Stone][] = [[0, red('a', 10, { type: 'golden' })], [1, red('o', 10, { type: 'opal' })], [2, red('c')]];
    const notes = (result: ReturnType<typeof score>) => result.mills[0].parts.flatMap((part) => part.notes);
    expect(notes(score(opal))).toContain('Opal ×2');
    expect(notes(score(opal, {}, [], asleep))).not.toContain('Opal ×2');
    // Three stones sharing a cut stop sharing it when one of them sleeps.
    const brothers: [number, Stone][] = [0, 1, 2].map((pos) => [pos, red(`g${pos}`, 10, { type: 'golden' })]);
    expect(fired(score(brothers, { relics: ['brotherhood'] }), 'brotherhood')).toBe(true);
    expect(fired(score(brothers, { relics: ['brotherhood'] }, [], asleep), 'brotherhood')).toBe(false);
  });

  it('Binding: a bound stone cannot move, and can still be destroyed', () => {
    let state = plainRun(1);
    const reds = colorsBySize(state)[0].ids;
    state = arrange(state, { board: { 0: reds[0], 1: reds[1] }, hand: [reds[2]], target: 100000 });
    state = editMeasure(state, (m) => ({ ...m, bound: [0] }));
    expect(moveTargets(state, 0)).toEqual([]);
    expect(moveStone(state, 0, 7)).toMatchObject({ ok: false, reason: 'bound' });
    const ember = allStones(state).find((entry) => entry.id === reds[0])!;
    state = { ...state, board: state.board.map((entry) => (entry?.id === ember.id ? { ...entry, intrinsic: 'ember' as const } : entry)) };
    const placed = placeStone(state, 0, 2);
    expect(placed.ok).toBe(true);
    expect(placed.state.ashes.map((entry) => entry.id)).toContain(ember.id);
  });

  it('Insulation: resonance does not pass through an insulated point', () => {
    expect(chain().resonance.map((award) => award.millId)).toEqual([12, 4, 5]);
    expect(chain([], { insulated: [9] }).resonance.map((award) => [award.millId, award.points])).toEqual([[12, 65]]);
    expect(chain([], { insulated: [1] }).resonance).toEqual([]);
  });

  it('Fracture: a point that has scored seals once vacated', () => {
    let state = plainRun(1);
    const reds = colorsBySize(state)[0].ids;
    state = arrange(state, { board: { 0: reds[0], 1: reds[1] }, hand: [reds[2]], target: 100000 });
    state = editMeasure(state, (m) => ({ ...m, fracture: [0] }));
    const placed = placeStone(state, 0, 2);
    expect(placed.cracked).toEqual([0]);
    expect(placementTargets(placed.state)).not.toContain(0);
    const moved = moveStone(placed.state, 0, 7);
    expect(moved.ok).toBe(true);
    expect(placementTargets(moved.state)).not.toContain(0);
    expect(moveTargets(moved.state, 7)).not.toContain(0);
  });

  it('Seals: open after scoring when their condition is met, and score nothing', () => {
    let state = plainRun(1);
    const group = colorsBySize(state)[0];
    const reds = group.ids;
    const own = ({ red: 'crimson', blue: 'azure', green: 'jade' } as const)[group.color as 'red' | 'blue' | 'green'];
    const other = own === 'azure' ? 'jade' : 'azure';
    state = arrange(state, { board: { 0: reds[0], 1: reds[1] }, hand: [reds[2]], target: 100000 });
    state = editMeasure(state, (m) => ({
      ...m,
      seals: [{ pos: 20, kind: own, open: false }, { pos: 21, kind: other, open: false }, { pos: 22, kind: 'royal', open: false }],
    }));
    expect(placementTargets(state)).not.toContain(20);
    const before = previewPlace(state, 0, 2)!.points;
    const placed = placeStone(state, 0, 2);
    expect(placed.score?.points).toBe(before);
    expect(placed.opened?.map((seal) => seal.kind)).toEqual([own]);
    expect(placementTargets(placed.state)).toContain(20);
    expect(placementTargets(placed.state)).not.toContain(21);
  });

  it('Instability holds an occupant in place for all three closed actions', () => {
    let state = plainRun(1);
    state = editMeasure(state, (m) => ({ ...m, unstable: [5, 20] }));
    expect(instability(state.challenge.measure)).toEqual({ closed: false, left: 3 });
    state = placeStone(state, 0, 5).state;
    state = discardStone(state, 0).state;
    expect(instability(state.challenge.measure).left).toBe(1);
    state = discardStone(state, 0).state;
    expect(instability(state.challenge.measure).closed).toBe(true);
    expect(placementTargets(state)).not.toContain(20);
    const held = state.board[5]!;
    for (let step = 3; step < 6; step++) {
      expect(state.challenge.measure.steps).toBe(step);
      expect(closedPoints(state.challenge.measure, state.board).has(5)).toBe(true);
      expect(moveTargets(state, 5)).toEqual([]);
      expect(moveStone(state, 5, 4).ok).toBe(false);
      state = discardStone(state, 0).state;
    }
    expect(instability(state.challenge.measure).closed).toBe(false);
    expect(state.board[5]).toEqual(held);
    expect(moveStone(state, 5, 4).ok).toBe(true);
    expect(placementTargets(state)).toContain(20);
  });

  it('counts only completed actions toward Instability', () => {
    const state = editMeasure(plainRun(1), (m) => ({ ...m, unstable: [20] }));
    const failed = placeStone(state, 0, -1);
    expect(failed.ok).toBe(false);
    expect(failed.state.challenge.measure.steps).toBe(0);
    previewPlace(state, 0, 3);
    expect(state.challenge.measure.steps).toBe(0);
  });
});

describe('Lesser Omens', () => {
  it('The Short Night and The Empty Hand change the Measure, not the collection', () => {
    const run = plainRun(1);
    expect(forceChallenge(run, { omens: ['short-measure'] }).actions).toBe(run.actions - 3);
    const empty = forceChallenge(run, { omens: ['empty-hand'] });
    expect(empty.hand).toHaveLength(3);
    expect(allStones(empty)).toHaveLength(allStones(run).length);
  });

  it('The Thinning Smoke halves a restored line after its multipliers', () => {
    // 30 from the stones, Restoration +15.
    expect(score(SIMPLE_LINE, { scoredLines: [0] }).mills[0].total).toBe(45);
    const faded = score(SIMPLE_LINE, { scoredLines: [0] }, ['fading']);
    // Half of 45, rounded down.
    expect(faded.mills[0].total).toBe(22);
    expect(faded.mills[0].penalties).toEqual(['The Thinning Smoke ×½']);
    expect(score(SIMPLE_LINE, {}, ['fading']).mills[0].total).toBe(30);
  });

  it('The Still Air halves a line completed by moving', () => {
    expect(score(SIMPLE_LINE, { action: 'move', movedStoneId: 'a' }, ['stillness']).mills[0].total).toBe(15);
    expect(score(SIMPLE_LINE, {}, ['stillness']).mills[0].total).toBe(30);
  });

  it('The Waning Moon halves retention after every bonus, Rosenkreutz\'s Lamp included', () => {
    expect(chain(['waning']).resonance.map((award) => [award.millId, award.points, award.retention])).toEqual([
      [12, 32, 25],
      [4, 8, 25],
      [5, 2, 25],
    ]);
    const perpetual = score(
      [[0, red('a', 30)], [1, red('b', 20)], [2, red('c', 20)], [9, red('d')], [17, red('e')]],
      { previousCompleted: [12], relics: ['perpetuity'] },
      ['waning'],
    );
    expect(perpetual.resonance[0].points).toBe(81);
  });

  it('The Pale Stone silences one nature, and a Mirror cannot copy it', () => {
    const gold: [number, Stone][] = [[0, red('a', 10, { intrinsic: 'gold' })], [1, red('m', 10, { intrinsic: 'mirror' })], [2, red('c')]];
    expect(score(gold).money).toHaveLength(2);
    expect(score(gold, {}, ['pale-stone'], { pale: 'gold' }).money).toEqual([]);
    expect(score(gold, {}, ['pale-stone'], { pale: 'void' }).money).toHaveLength(2);
  });

  it('The Tarnish shuts down devices and removes the Automaton penalty', () => {
    const astrolabe = { id: 'astrolabe' as const, discovery: 20, chimes: 0, knowledge: 0, wildIds: [] };
    const flat = (result: ReturnType<typeof score>) => result.mills[0].flats.find((entry) => entry.label === 'Astrolabe')?.amount ?? 0;
    expect(flat(score(SIMPLE_LINE, { instrument: astrolabe }))).toBe(20);
    expect(flat(score(SIMPLE_LINE, { instrument: astrolabe }, ['dimmed-instrument']))).toBe(0);
    const reckoner = { id: 'reckoner' as const, discovery: 0, chimes: 0, knowledge: 15, wildIds: [] };
    expect(score(SIMPLE_LINE, { instrument: reckoner }, ['dimmed-instrument']).mills[0].flats.find((entry) => entry.label === 'Reckoner')?.amount).toBeUndefined();
    const automaton = asOrdinary(createRun(1, { instrument: 'automaton' }));
    expect(forceChallenge(automaton, { omens: ['dimmed-instrument'] }).actions).toBe(automaton.actions + 1);
    const prism = createRun(1, { instrument: 'prism' });
    expect(activeInstrument(forceChallenge(prism, { omens: ['dimmed-instrument'] }))).toBeNull();
  });
});

describe('Greater Omens', () => {
  it('The Broken Serpent lets a line score directly only once', () => {
    const again = score(SIMPLE_LINE, { scoredLines: [0] }, ['broken-serpent']);
    expect(again.mills).toEqual([]);
    expect(again.suppressed).toEqual([0]);
    expect(again.points).toBe(0);
    expect(score(SIMPLE_LINE, {}, ['broken-serpent']).mills).toHaveLength(1);
  });

  it('The Great Silence disables resonance', () => {
    expect(chain(['great-silence']).resonance).toEqual([]);
  });

  it('The Unread Marks silences inscriptions without changing what is owned', () => {
    const cut: [number, Stone][] = [[0, red('a', 10, { type: 'sapphire' })], [1, red('b', 10, { type: 'sapphire' })], [2, red('c', 10, { type: 'sapphire' })]];
    // (10 + Sapphire 25) × 3, then Brotherhood ×3 for the shared Sapphire.
    expect(score(cut, { relics: ['brotherhood'] }).mills[0].total).toBe(315);
    // Silenced, the Sapphires add nothing, but they are still owned: Brotherhood still sees them.
    expect(score(cut, { relics: ['brotherhood'] }, ['erasure']).mills[0].total).toBe(90);
    const prism: [number, Stone][] = [[0, red('a')], [1, red('b')], [2, blue('p')]];
    prism[2][1] = { ...prism[2][1], type: 'prism' };
    expect(score(prism).mills).toHaveLength(1);
    expect(score(prism, {}, ['erasure']).mills).toHaveLength(0);
  });

  it('The Unread Marks with Trinity scores a Prism-cut line of three colors as a Trinity line (0.11 fix: this threw)', () => {
    // With inscriptions silent the Prism stone keeps its own color, so red, blue and green stand as a
    // Trinity line. The scorer used to read the Prism cut as wild again and find no winning color.
    const line: [number, Stone][] = [[0, { ...red('a'), type: 'prism' }], [1, blue('b')], [2, { ...red('c'), color: 'green' }]];
    const scored = score(line, { relics: ['trinity'] }, ['erasure']);
    expect(scored.mills).toHaveLength(1);
    expect(scored.mills[0].color).toBe('trinity');
  });

  it('The Closed Eye leaves devices on, spends triggers once, and keeps passive hand size', () => {
    const state = forceChallenge(grantRelic(grantRelic(plainRun(1), 'the-silver-purse'), 'satchel'), { omens: ['closed-eye'] });
    expect(activeInstrument(state)).toBe('astrolabe');
    expect(state.hand).toHaveLength(5);
    const bought = buyAction({ ...state, money: 20 });
    expect(bought.ok).toBe(true);
    expect(bought.state.actions).toBe(state.actions + 1);
    expect(buyAction(bought.state)).toMatchObject({ ok: false, reason: 'spent' });
    expect(buyAction(restartRound(bought.state)).ok).toBe(true);
  });

  it('The Closed Eye grants a scoring relic to every mill of its first triggering action', () => {
    const state = forceChallenge(grantRelic(plainRun(4), 'twin-crown'), { omens: ['closed-eye'] });
    const [a, b, c, d, e] = allStones(state).slice(0, 5).map(({ id }) => id);
    state.hand = state.hand.map((entry) => ({ ...entry, color: 'red' }));
    state.bag = state.bag.map((entry) => ({ ...entry, color: 'red' }));
    const laid = arrange(state, { board: { 0: a, 2: b, 9: c, 17: d }, hand: [e], target: 10000 });
    const preview = previewPlace(laid, 0, 1);
    const result = placeStone(laid, 0, 1);
    expect(result.score).toEqual(preview);
    expect(result.score?.mills).toHaveLength(2);
    expect(result.score?.mills.every((mill) => mill.multipliers.some(({ relic }) => relic === 'twin-crown'))).toBe(true);
    expect(result.state.memory.relicsSpent).toContain('twin-crown');
    const again = placeStone(arrange(result.state, { board: { 0: a, 2: b, 9: c, 17: d }, hand: [e], target: 10000 }), 0, 1);
    expect(again.score?.mills).toHaveLength(2);
    expect(again.score?.relics).not.toContain('twin-crown');
  });

  it('The Closed Eye limits discard payouts and growth while keeping earned bonuses', () => {
    let state = plainRun(1);
    for (const relic of ['the-pawnbroker', 'scavenger'] as const) state = grantRelic(state, relic);
    state = forceChallenge(state, { omens: ['closed-eye'] });
    const first = discardStone(state, 0);
    const second = discardStone(first.state, 0);
    expect(first.discard?.relics).toEqual(['scavenger', 'the-pawnbroker']);
    expect(second.discard?.relics).toEqual([]);
    expect(second.state.money).toBe(first.state.money);
    expect(second.state.relicGrowth?.scavenger).toBe(5);
    const [colors] = colorsBySize(second.state);
    const [a, b, c] = colors.ids;
    const laid = arrange(second.state, { board: { 0: a, 1: b }, hand: [c], target: 10000 });
    const scored = placeStone(laid, 0, 2).score;
    expect(scored?.mills[0].flats).toContainEqual(expect.objectContaining({ amount: 5, relic: 'scavenger' }));
  });

  it('The Fixed Stars forbids every move', () => {
    let state = forceChallenge(plainRun(1), { omens: ['fixed-form'] });
    expect(state.hand).toHaveLength(5);
    state = placeStone(state, 0, 0).state;
    expect(moveTargets(state, 0)).toEqual([]);
    expect(moveStone(state, 0, 1)).toMatchObject({ ok: false, reason: 'fixed' });
  });

  it('The False Geometry reads every formation at level I', () => {
    const mastery = { simple: 3 };
    // Simple at level III: 0 + 2 × 30.
    expect(score(SIMPLE_LINE, { mastery }).mills[0].total).toBe(90);
    expect(score(SIMPLE_LINE, { mastery }, ['false-geometry']).mills[0].total).toBe(30);
  });

  it('The Unison and The Unclosed Ring remove their achievements but not the lines', () => {
    const spectrum = score(
      [[0, red('a')], [1, red('b')], [2, red('c')], [8, blue('d')], [9, blue('e')], [10, blue('f')], [16, green('g')], [17, green('h')], [18, green('i')]],
      { previousCompleted: [4, 8] },
    );
    expect(spectrum.achievements.map((award) => award.id)).toContain('spectrum');
    const unison = score(
      [[0, red('a')], [1, red('b')], [2, red('c')], [8, blue('d')], [9, blue('e')], [10, blue('f')], [16, green('g')], [17, green('h')], [18, green('i')]],
      { previousCompleted: [4, 8] },
      ['unison'],
    );
    // The Unison suppresses Spectrum. The ring below already has two opposite sides.
    expect(unison.achievements.map((award) => award.id)).toEqual([]);
    expect(unison.mills).toHaveLength(1);
    const ring: [number, Stone][] = [0, 1, 2, 3, 4, 5, 6, 7].map((pos) => [pos, red(`r${pos}`)]);
    expect(score(ring, { previousCompleted: [1, 2, 3], reflectionAwarded: true }).achievements.map((award) => award.id)).toEqual(['perfect-ring']);
    expect(score(ring, { previousCompleted: [1, 2, 3], reflectionAwarded: true }, ['broken-circle']).achievements).toEqual([]);
  });

  it('The Narrow Door scores only the strongest new line, ties to the lower line', () => {
    const corner: [number, Stone][] = [[0, red('x')], [1, red('a')], [2, red('b')], [6, red('c', 20)], [7, red('d', 20)]];
    const normal = score(corner);
    expect(normal.mills.map((mill) => mill.millId)).toEqual([0, 3]);
    expect(normal.double).toBe(true);
    const divided = score(corner, {}, ['division']);
    expect(divided.mills.map((mill) => mill.millId)).toEqual([3]);
    expect(divided.suppressed).toEqual([0]);
    expect(divided.double).toBe(false);
    expect(divided.mills[0].formation).toBe('simple');
    const even: [number, Stone][] = [[0, red('x')], [1, red('a')], [2, red('b')], [6, red('c')], [7, red('d')]];
    expect(score(even, {}, ['division']).mills.map((mill) => mill.millId)).toEqual([0]);
  });

  it('The Guttering Fire allows no extra activation, and the Ember still leaves', () => {
    const ember: [number, Stone][] = [[0, red('e', 10, { intrinsic: 'ember' })], [1, red('b')], [2, red('c')]];
    const normal = score(ember);
    // The Ember scores three times: 10 × 3, beside 20 from the others.
    expect(normal.mills[0].total).toBe(50);
    const out = score(ember, {}, ['extinguished']);
    expect(out.mills[0].total).toBe(30);
    expect(out.removed).toEqual(['e']);
    const eternal: [number, Stone][] = [[0, red('t', 10, { intrinsic: 'eternal' })], [1, red('b')], [2, red('c')]];
    expect(score(eternal).mills[0].total).toBe(50);
    expect(score(eternal, {}, ['extinguished']).mills[0].total).toBe(30);
  });
});

describe('Final Omens', () => {
  const voidLine: [number, Stone][] = [[0, red('v', 10, { intrinsic: 'void' })], [1, red('b')], [2, red('c')]];

  it('The Black Sun silences every nature', () => {
    expect(score(voidLine).mills[0].total).toBe(50);
    expect(score(voidLine, {}, ['black-sun']).mills[0].total).toBe(30);
  });

  it('The Hollow silences every relic, action bonuses included', () => {
    expect(score(SIMPLE_LINE, { relics: ['master-mason'] }, ['hollow']).mills[0].total).toBe(30);
    const run = grantRelic(plainRun(1), 'hourglass');
    const restarted = forceChallenge(run, { severity: null });
    const hollow = forceChallenge(run, { omens: ['hollow'] });
    expect(hollow.actions).toBe(restarted.actions - 2);
  });

  it('The Unwritten silences every engraving', () => {
    const engravings = emptyBoard().map(() => [] as never[]) as unknown as ScoreQuery['engravings'];
    const marked = (engravings as string[][]).map((marks, pos) => (pos === 0 ? ['empowered'] : marks)) as ScoreQuery['engravings'];
    // Empowered +30.
    expect(score(SIMPLE_LINE, { engravings: marked }).mills[0].total).toBe(60);
    expect(score(SIMPLE_LINE, { engravings: marked }, ['unwritten']).mills[0].total).toBe(30);
  });

  it('The Great Forgetting removes formation bonuses at every level', () => {
    expect(score(SIMPLE_LINE, { scoredLines: [0] }, ['great-forgetting']).mills[0].total).toBe(30);
    expect(score(SIMPLE_LINE, { mastery: { simple: 4 } }, ['great-forgetting']).mills[0].total).toBe(30);
    const ring: [number, Stone][] = [0, 1, 2, 3, 4, 5, 6, 7].map((pos) => [pos, red(`r${pos}`)]);
    const forgotten = score(ring, { previousCompleted: [1, 2, 3], reflectionAwarded: true }, ['great-forgetting']);
    expect(forgotten.achievements).toEqual([{ id: 'perfect-ring', ring: 0, points: 0 }]);
    // The Compasses grows with Simple mastery, so it is silent too.
    // Stones 30, Simple III 0 + 2 × 30, The Compasses 30 × 3.
    expect(score(SIMPLE_LINE, { relics: ['first-principles'], mastery: { simple: 3 } }).mills[0].total).toBe(30 + 60 + 90);
    expect(score(SIMPLE_LINE, { relics: ['first-principles'], mastery: { simple: 3 } }, ['great-forgetting']).mills[0].total).toBe(30);
  });

  it('The Vanishing seals one vacant point for each line that scores', () => {
    let state = plainRun(1);
    const reds = colorsBySize(state)[0].ids;
    state = arrange(state, { board: { 0: reds[0], 1: reds[1] }, hand: [reds[2]], target: 100000 });
    state = editMeasure(state, (m) => ({ ...m, omens: ['vanishing'] }));
    const placed = placeStone(state, 0, 2);
    expect(placed.vanished).toHaveLength(1);
    const gone = placed.vanished![0];
    expect(placed.state.board[gone]).toBeNull();
    expect(placementTargets(placed.state)).not.toContain(gone);
    const again = placeStone(state, 0, 2);
    expect(again.vanished).toEqual(placed.vanished);
  });

  it('The Vanishing favors unfinished lines while keeping remote points in the draw', () => {
    const geometry = boardOf('classic');
    const board = emptyBoard(geometry);
    for (const [pos, stone] of [...SIMPLE_LINE, [4, blue('x')], [5, blue('y')]] as [number, Stone][]) board[pos] = stone;
    const scored = score(SIMPLE_LINE);
    const counts = new Map<number, number>();
    for (let seed = 1; seed <= 400; seed++) {
      const challenge = prepareMeasure({
        seed, boardId: 'classic', enabled: true, schedule: [], pale: 'gold', combinedFrom: null,
      }, 9, { omens: ['vanishing'] });
      const [pos] = settleMeasure(challenge, geometry, board, scored).vanished;
      counts.set(pos, (counts.get(pos) ?? 0) + 1);
    }
    expect(counts.get(6)).toBeGreaterThan(60);
    expect(counts.get(20)).toBeGreaterThan(0);
    expect(counts.get(6) ?? 0).toBeGreaterThan((counts.get(20) ?? 0) * 3);
  });

  it('The Unchanging and The Dissonance combine their parts', () => {
    expect(suppressionOf(['unchanging'])).toMatchObject({ fixed: true, once: true });
    expect(suppressionOf(['dissonance'])).toMatchObject({ resonance: true, instrument: 'closed', retriggers: true });
    expect(chain(['dissonance']).resonance).toEqual([]);
  });

  it('The Eclipse sets stone multipliers to ×1 and keeps mill multipliers', () => {
    // (Void 10 × 3 + 20) × Empty Throne 3; eclipsed, the Void's own ×3 is ×1 and the Throne's stays.
    expect(score(voidLine, { relics: ['empty-throne'] }).mills[0].total).toBe(150);
    expect(score(voidLine, { relics: ['empty-throne'] }, ['eclipse']).mills[0].total).toBe(90);
  });

  it("The Alchemist's Folly scores every stone at base 10 and keeps stored values", () => {
    const heavy: [number, Stone][] = [[0, red('a', 50, { type: 'sapphire' })], [1, red('b', 80)], [2, red('c', 10, { intrinsic: 'ruby' })]];
    const folly = score(heavy, {}, ['alchemists-folly']);
    expect(folly.mills[0].total).toBe(30);
    expect(folly.rubyGains).toEqual([{ stoneId: 'c', amount: 10, label: 'Pearl' }]);
  });
});

/** Relics in the case's own bays: the relic bay's, and the fourth bay's when it holds one. */
function caseRelics(state: GameState): number {
  return (state.shop?.bays ?? []).filter((bay) => bay.kind === 'relic').length;
}

describe('rewards, reveals and the Attempt', () => {
  it('leaves Omens pending until reveal and locks the challenge through Workshop choices', () => {
    let state = createRun(11, { keepsakes: false });
    expect(state.challenge.schedule).toEqual([null, null, null]);
    state = setTarget(reach(state, 2), 0);
    expect(state.challenge.schedule).toEqual([expect.any(String), null, null]);
    const upcoming = state.challenge.upcoming;
    const stocked = restockShop(state);
    expect(stocked.ok).toBe(true);
    expect(stocked.state.challenge.upcoming).toEqual(upcoming);
    expect(leaveShop(stocked.state).challenge.measure).toEqual(upcoming);

    state = setTarget(reach(stocked.state, 6), 0);
    const final = challengeFor(state, 9);
    expect(final.kind).toBe('omen');
    state = reach({ ...state, affinity: { banked: { move: 90, 'repeat-line': 50 }, pending: {} } }, 9);
    expect(state.challenge.measure).toEqual(final);
  });

  it('favours later counters to repeat scoring and skips rules with nothing to suppress', () => {
    let usual = 0;
    let repeat = 0;
    let tarnishedPrism = false;
    for (let seed = 1; seed <= 120; seed++) {
      const state = plainRun(seed);
      const specialist = { ...state, affinity: { banked: { move: 40, 'repeat-line': 60, restoration: 30 }, pending: {} } };
      if (lockOmen(state, 9).challenge.schedule[2] === 'unchanging') usual++;
      if (lockOmen(specialist, 9).challenge.schedule[2] === 'unchanging') repeat++;
      const prism = { ...state, instrumentId: 'prism' as const };
      const omen = lockOmen(prism, 3).challenge.schedule[0];
      expect(omen).not.toBe('pale-stone');
      if (omen === 'dimmed-instrument') tarnishedPrism = true;
    }
    expect(repeat).toBeGreaterThan(usual * 2);
    expect(tarnishedPrism).toBe(true);
  });

  it('draws paired Endless Omens only when both rules are eligible', () => {
    const collectionCounters: OmenId[] = ['black-sun', 'erasure', 'unwritten'];
    const drawnWithTargets = new Set<OmenId>();
    for (let seed = 1; seed <= 60; seed++) {
      const run = plainRun(seed);
      const state = { ...run, challenge: { ...run.challenge, combinedFrom: 12 } };
      const revealed = lockOmen(lockOmen(state, 9), 12);
      const pair = omensAt(revealed.challenge, seed, 12);
      expect(pair).toHaveLength(2);
      expect(pair.some((id) => collectionCounters.includes(id))).toBe(false);
      const next = lockOmen(revealed, 15);
      expect(omensAt(next.challenge, seed, 15).some((id) => pair.includes(id))).toBe(false);

      const equipped = grantEngraving({
        ...state,
        hand: [{ ...state.hand[0], intrinsic: 'gold', type: 'emerald' }, ...state.hand.slice(1)],
      }, 0, 'foundation');
      const withTargets = lockOmen(lockOmen(equipped, 9), 12);
      for (const id of omensAt(withTargets.challenge, seed, 12)) drawnWithTargets.add(id);
    }
    for (const id of collectionCounters) expect(drawnWithTargets.has(id)).toBe(true);
  });

  it('catches up the Final reveal when challenges are enabled after the Sixth', () => {
    const shop = setTarget(reach(createRun(11, { challenges: false }), 7), 0);
    expect(shop.challenge.schedule[2]).toBeNull();
    const enabled = setChallenges(shop, true);
    expect(enabled.challenge.revealed).toContain(9);
    const final = challengeFor(enabled, 9);
    expect(final.kind).toBe('omen');
    expect(reach(enabled, 9).challenge.measure).toEqual(final);
  });

  it('records the forced Omen on the disc when the press scene skips straight to IX', () => {
    const run = createRun(57, { board: 'labyrinth', instrument: 'reckoner' });
    const forced = forceChallenge({ ...run, round: 9 }, { omens: ['black-sun'] });
    expect(forced.challenge.revealed).toEqual([9]);
    expect(omensAt(forced.challenge, run.seed, 9)).toEqual(['black-sun']);
    expect(forced.challenge.schedule).toEqual([null, null, 'black-sun']);
    expect(run.challenge.schedule).toEqual([null, null, null]);

    const changed = forceChallenge(forced, { omens: ['hollow'] });
    expect(omensAt(changed.challenge, run.seed, 9)).toEqual(['hollow']);
    expect(omensAt(forced.challenge, run.seed, 9)).toEqual(['black-sun']);
  });

  it('records both forced Omens Beyond the Ninth without creating a slot on ordinary Measures', () => {
    const run = plainRun(11);
    const first = forceChallenge(run, { omens: ['fading'] });
    expect(first.challenge.schedule).toEqual(run.challenge.schedule);
    const pair = [...COMBINED_OMENS[0]];
    const forced = forceChallenge({ ...run, endless: true, round: 12 }, { omens: pair });
    expect(omensAt(forced.challenge, run.seed, 12)).toEqual(pair);
    expect(forced.challenge.schedule).toEqual(run.challenge.schedule);
  });

  it('keeps the started Omen on restart when the debug schedule changes', () => {
    const state = reach(setSchedule(plainRun(11), ['stillness', 'division', 'hollow']), 3);
    const updated = setSchedule(state, ['fading', 'fixed-form', 'unchanging']);
    expect(updated.challenge.schedule).toEqual(['stillness', 'fixed-form', 'unchanging']);
    expect(restartRound(updated).challenge.measure).toEqual(state.challenge.measure);
    const disabled = setChallenges(updated, false);
    const changedBoard = editMeasure(disabled, (measure) => ({ ...measure, steps: 3 }));
    const restarted = restartRound(changedBoard);
    expect(restarted.challenge.measure).toEqual(state.challenge.measure);
    expect(restarted.challenge.enabled).toBe(false);
    expect(setTarget(restarted, 0).challenge.upcoming?.kind).toBe('clear');
  });

  it('keeps the current challenge when Last Rites automatically restarts a Measure', () => {
    const scheduled = reach(setSchedule(plainRun(11), ['fading', 'division', 'hollow']), 3);
    const forced = forceChallenge(grantRelic(scheduled, 'last-rites'), { omens: ['stillness'] });
    const replayed = setActions(forced, 0);
    expect(replayed.phase).toBe('playing');
    expect(replayed.ritesSpent).toBe(true);
    expect(replayed.challenge.measure).toEqual(forced.challenge.measure);
    expect(replayed.actions).toBe(forced.actions + 5);
  });

  it('uses the same eligible Pale Stone nature in play and in forced trials', () => {
    const ordinary = plainRun(11);
    expect(drawPaleNature(ordinary, 3)).toBeNull();
    let found = false;
    for (let seed = 1; seed <= 40; seed++) {
      const state = {
        ...ordinary,
        seed,
        hand: ordinary.hand.map((entry, index) => index === 0 ? { ...entry, intrinsic: 'moonstone' as const } : entry),
      };
      expect(drawPaleNature(state, 3)).toBe('moonstone');
      const { challenge } = lockOmen(state, 3);
      if (challenge.schedule[0] === 'pale-stone') {
        found = true;
        expect(challenge.pale).toBe('moonstone');
      }
    }
    expect(found).toBe(true);
  });

  it('uses the revealed Omen when The Living Board carries a chosen mill', () => {
    let state = grantRelic(reach(plainRun(11), 2), 'the-living-board');
    const [primary] = colorsBySize(state);
    const [first, second, third] = primary.ids;
    state = arrange(state, { board: { 0: first, 1: second }, hand: [third], target: 1 });
    const kept = placeStone(state, 0, 2).state;
    expect(kept.phase).toBe('shop');
    expect(kept.challenge.upcoming?.kind).toBe('omen');
    expect(kept.living?.options).toHaveLength(1);
    const chosen = chooseLiving(kept, 0);
    const next = leaveShop(chosen);
    expect(next.challenge.measure).toEqual(kept.challenge.upcoming);
    expect(next.board.slice(0, 3).map((stone) => stone?.id)).toEqual([first, second, third]);
  });

  it('reveals each Omen ahead of time and pays for keeping it', () => {
    let state = plainRun(11);
    state = reach(state, 2);
    state = setTarget(state, 0);
    expect(state.phase).toBe('shop');
    expect(state.challenge.revealed).toEqual([3]);
    expect(state.challenge.upcoming?.kind).toBe('omen');
    state = leaveShop(state);
    const money = state.money;
    const paid = setTarget(state, 0);
    expect(paid.challenge.overcome).toEqual([3]);
    expect(paid.challenge.lastReward).toBe(CHALLENGE_CONFIG.rewards.lesser);
    expect(paid.money).toBe(money + paid.lastReward + CHALLENGE_CONFIG.rewards.lesser);
    // The case holds its own relics (one, or two when the fourth bay holds one); a Lesser Omen earns none.
    expect(paid.shop?.relics).toHaveLength(caseRelics(paid));
    expect(paid.shop?.bonus).toHaveLength(0);

    expect(paid.challenge.schedule[1]).toBeNull();
    const fourth = setTarget(reach(paid, 4), 0);
    expect(fourth.challenge.revealed).toEqual([3, 6]);
    expect(fourth.challenge.upcoming?.round).toBe(5);
    const greater = fourth.challenge.schedule[1];
    expect(greater).toBeTruthy();
    const fifth = leaveShop(restockShop(fourth).state);
    expect(fifth.challenge.measure?.omens).toEqual([]);
    state = setTarget({ ...fifth, affinity: { banked: { move: 100 }, pending: {} } }, 0);
    expect(state.challenge.upcoming?.omens).toEqual([greater]);
    expect(state.challenge.revealed).toEqual([3, 6]);
    state = leaveShop(state);
    state = setTarget(state, 0);
    expect(state.challenge.overcome).toEqual([3, 6]);
    expect(state.challenge.lastReward).toBe(CHALLENGE_CONFIG.rewards.greater);
    // A Greater Omen earns a relic that stands apart from the case.
    expect(state.shop?.relics).toHaveLength(caseRelics(state));
    expect(state.shop?.bonus).toHaveLength(1);
    expect(state.shop?.relics.map((offer) => offer.id)).not.toContain(state.shop?.bonus?.[0].id);
    expect(state.challenge.revealed).toEqual([3, 6, 9]);

    state = reach(state, 9);
    state = setTarget(state, 0);
    expect(state.phase).toBe('victory');
    expect(state.challenge.overcome).toEqual([3, 6, 9]);
    const final = state.challenge.measure.omens;
    state = continueEndless(state);
    expect(state.challenge.revealed).toEqual([3, 6, 9, 12]);
    const endless = state.challenge.endlessSchedule?.[12];
    expect(endless).toHaveLength(1);
    expect(final).not.toContain(endless?.[0]);
    state = reach(state, 12);
    expect(state.challenge.measure.kind).toBe('omen');
    expect(state.challenge.measure.omens).toEqual(endless);
    const before = state.money;
    state = setTarget(state, 0);
    expect(state.money).toBe(before + state.lastReward + CHALLENGE_CONFIG.rewards.endless);
    expect(state.shop?.relics).toHaveLength(caseRelics(state));
    expect(state.shop?.bonus).toHaveLength(1);
  });

  it('survives a round trip through JSON, mid-Measure', () => {
    let state = reach(plainRun(4), 8);
    state = placeStone(state, 0, placementTargets(state, 0)[0]).state;
    const copy = JSON.parse(JSON.stringify(state)) as GameState;
    expect(copy).toEqual(state);
    const target = placementTargets(state, 0)[0];
    expect(placeStone(copy, 0, target)).toEqual(placeStone(state, 0, target));
  });

  it('restores the same challenge when a Measure begins again', () => {
    const state = reach(plainRun(9), 8);
    const fresh = forceChallenge(state, {});
    expect(fresh.challenge.measure).toEqual(state.challenge.measure);
  });

  it('keeps what a device has learned through an Omen that closes it', () => {
    let state = asOrdinary(createRun(5, { instrument: 'reckoner' }));
    // Below the Reckoner's carry cap, so every point of it crosses into the next Measure.
    state = { ...state, instrument: { ...state.instrument, knowledge: 15 } };
    for (const omen of ['dimmed-instrument', 'dissonance'] as const) {
      let closed = forceChallenge(state, { omens: [omen] });
      closed = placeStone(closed, 0, placementTargets(closed, 0)[0]).state;
      expect(closed.instrument.knowledge).toBe(15);
      const after = reach(setTarget(closed, 0), closed.round + 1);
      expect(after.instrument.knowledge).toBeGreaterThanOrEqual(15);
    }
  });

  it('lifts every mark at the next Measure and leaves the engravings as they were', () => {
    let state = grantEngraving(plainRun(6), 4, 'foundation');
    state = forceChallenge(state, { severity: 'severe', kinds: ['sealed', 'binding', 'seal', 'fracture'] });
    const engravings = JSON.stringify(state.engravings);
    expect(state.challenge.measure.kind).toBe('affliction');
    const round = state.round;
    const next = reach(setTarget(state, 0), round + 1);
    expect(next.challenge.measure.round).toBe(round + 1);
    expect(JSON.stringify(next.engravings)).toBe(engravings);
    const old = state.challenge.measure;
    const fresh = next.challenge.measure;
    // The new Measure's marks are its own, drawn afresh, never the old ones carried over.
    expect(fresh).toEqual(challengeFor(next, round + 1));
    expect(fresh.cracked).toEqual([]);
    expect(fresh.seals.every((seal) => !seal.open)).toBe(true);
    expect(old.round).toBe(round);
  });

  it('ends a Measure that has no legal action left', () => {
    let state = plainRun(2);
    state = editMeasure(state, (m) => ({ ...m, sealed: state.board.map((_, pos) => pos) }));
    state = { ...state, bag: [] };
    const out = editMeasure(state, (m) => m);
    expect(out.phase).toBe('defeat');
  });
});

describe('Affliction and Omen interactions', () => {
  const dormant = { dormant: [2] };
  const mixed: [number, Stone][] = [[0, red('a')], [1, red('b')], [2, blue('c')]];

  it('silences Prismatic engravings on dormant points', () => {
    const marks: ScoreQuery['engravings'] = [[], [], ['prismatic']];
    expect(score(mixed, { engravings: marks }, [], dormant).mills).toHaveLength(0);
    expect(score(mixed, { engravings: marks }).mills).toHaveLength(1);
  });

  it('silences Prism cuts on dormant points without erasing natural wild colors', () => {
    const cut: [number, Stone][] = [[0, red('a')], [1, red('b')], [2, { ...blue('c'), type: 'prism' }]];
    expect(score(cut, {}, [], dormant).mills).toHaveLength(0);
    expect(score(cut).mills).toHaveLength(1);
    cut[2][1].color = 'prismatic';
    expect(score(cut, {}, [], dormant).mills).toHaveLength(1);
  });

  it('does not amplify resonance through dormant engravings', () => {
    const entries: [number, Stone][] = [0, 1, 2, 9, 17].map((pos) => [pos, red(String(pos))]);
    const base = { previousCompleted: [12] };
    const dim = { dormant: [1] };
    const plain = score(entries, base, [], dim).resonance;
    expect(plain).toHaveLength(1);
    expect(score(entries, { ...base, engravings: [[], ['amplifying-seal', 'conductor']] }, [], dim).resonance).toEqual(plain);
  });

  it('allows the Prism instrument to grant wildness when Erasure silences all Prism cuts', () => {
    const start = asOrdinary(createRun(4, { instrument: 'prism' }));
    const ids = colorsBySize(start)[0].ids;
    const state = arrange(start, { board: { 0: ids[0], 1: ids[1] }, hand: [ids[2], ids[3]], actions: 6, target: 500 });
    state.hand = state.hand.map(s => ({ ...s, type: 'prism' }));
    state.bag = state.bag.map(s => ({ ...s, type: 'prism' }));
    const run = editMeasure(state, m => ({ ...m, kind: 'omen', omens: ['erasure'] }));
    expect(previewPlace(run, 0, 2)?.mills).toHaveLength(1);
    expect(placeStone(run, 0, 2).state.instrument.wilds).toHaveLength(1);
  });
});

describe('Ancient Seal', () => {
  it('requires a Restoration award even when a Double Mill repeats a line', () => {
    const measure = plainRun().challenge.measure;
    const seal = { pos: 12, kind: 'ancient' as const, open: false };
    const challenge = { ...measure, seals: [seal] };
    const double = score([...SIMPLE_LINE, [6, red('d')], [7, red('e')]], { scoredLines: [0] });
    expect(double.double).toBe(true);
    expect(sealsOpenedBy(challenge, double)).toEqual([]);
    expect(sealsOpenedBy(challenge, score(SIMPLE_LINE, { scoredLines: [0] }))).toEqual([seal]);
  });

  it('does not count a slide off a cracked point as a way to restore the line', () => {
    const geometry = boardOf('classic');
    const open = new Set([0, 1, 2, 9]);
    const overlay = { severed: [], bound: [], insulated: [], fracture: [1] };
    expect(sealFeasible('ancient', open, geometry, overlay, suppressionOf([]))).toBe(false);
    expect(sealFeasible('ancient', open, geometry, { ...overlay, fracture: [] }, suppressionOf([]))).toBe(true);
  });

  it('requires a Color Lock on the only exit to admit the mill color', () => {
    const geometry = boardOf('classic');
    const open = new Set([0, 1, 2, 9]);
    const overlay = {
      severed: [], bound: [], insulated: [], fracture: [],
      locked: [{ pos: 0, color: 'red' as const }, { pos: 9, color: 'blue' as const }],
    };
    expect(sealFeasible('ancient', open, geometry, overlay, suppressionOf([]))).toBe(false);
    expect(sealFeasible('ancient', open, geometry, {
      ...overlay, locked: [{ pos: 0, color: 'red' }, { pos: 9, color: 'red' }],
    }, suppressionOf([]))).toBe(true);
  });
});

it('varies opening puzzles across seeds while preserving the same board on replay', () => {
  for (const boardId of BOARD_IDS) {
    const pairs = new Set<string>();
    for (let seed = 1; seed <= 80; seed++) {
      const source = { seed, boardId, enabled: true, ...drawSchedule(seed), combinedFrom: null };
      const opening = prepareMeasure(source, 1);
      expect(opening).toEqual(prepareMeasure(source, 1));
      pairs.add(opening.afflictions.slice().sort().join('/'));
      expect(opening.report.junctions).toBeGreaterThan(0);
    }
    expect(pairs.size).toBeGreaterThan(15);
  }
});
