import { practiceFrom } from '../src/game/mastery';
import { describe, expect, it } from 'vitest';
import { boardOf } from '../src/game/board';
import { PACT_FORMATIONS, ENGRAVING_IDS, RELIC_IDS, SPECIAL_TYPES } from '../src/game/defs';
import { INTRINSIC_IDS } from '../src/game/intrinsic';
import {
  allStones,
  createRun,
  discardStone,
  grantEngraving,
  grantRelic,
  leaveShop,
  moveStone,
  moveTargets,
  placeStone,
  placementTargets,
  previewMove,
  previewPlace,
  upgradeStone,
} from '../src/game/game';
import { emptyBoard } from '../src/game/board';
import { toBig } from '../src/game/points';
import { evaluateTransition, type ScoreQuery } from '../src/game/scoring';
import type { ActionResult, BoardId, GameState, InstrumentId, RelicId, Stone } from '../src/game/types';
import { cascadeOf, flatsGist, gather, lengthOf, pointsOf, reckon, totalOf, type Beat } from '../src/reckoning';
import { arrange, colorsBySize } from './helpers';

/** A small seeded generator for the test's own choices, apart from the game's. */
function chooser(seed: number) {
  let s = seed >>> 0;
  return (n: number) => {
    s = (Math.imul(s ^ (s >>> 15), 0x2c1b3c6d) + 0x9e3779b9) >>> 0;
    return n <= 0 ? 0 : s % n;
  };
}

function laden(seed: number, board: BoardId, instrument: InstrumentId, relics: readonly RelicId[], plain = false): GameState {
  let state = createRun(seed, { board, instrument });
  for (const id of relics) state = grantRelic(state, id);
  if (plain) return state;
  const pick = chooser(seed ^ 0x5bd1e995);
  // Natures on most stones, inscriptions stacked deep, engravings on a third of the points.
  const stones = allStones(state);
  const natured = new Map(stones.map((stone, i) => [stone.id, INTRINSIC_IDS[(i + pick(4)) % INTRINSIC_IDS.length]]));
  const remapStone = <T extends { id: string }>(stone: T) => ({ ...stone, intrinsic: natured.get(stone.id) });
  state = { ...state, bag: state.bag.map(remapStone), hand: state.hand.map(remapStone) };
  for (const stone of stones) {
    const cuts = pick(6);
    for (let c = 0; c < cuts; c++) state = upgradeStone(state, stone.id, SPECIAL_TYPES[pick(SPECIAL_TYPES.length)]);
  }
  const points = boardOf(board).points.length;
  for (let pos = 0; pos < points; pos++) {
    if (pick(3) === 0) state = grantEngraving(state, pos, ENGRAVING_IDS[pick(ENGRAVING_IDS.length)]);
  }
  return state;
}

function act(state: GameState, pick: (n: number) => number): ActionResult | null {
  const options: { points: number; play: () => ActionResult }[] = [];
  const points = boardOf(state.boardId).points.length;
  for (let index = 0; index < state.hand.length; index++) {
    for (const pos of placementTargets(state, index)) {
      options.push({ points: previewPlace(state, index, pos)?.points ?? 0, play: () => placeStone(state, index, pos) });
    }
  }
  for (let from = 0; from < points; from++) {
    if (!state.board[from]) continue;
    for (const to of moveTargets(state, from)) {
      options.push({ points: previewMove(state, from, to)?.points ?? 0, play: () => moveStone(state, from, to) });
    }
  }
  if (options.length === 0) {
    if (state.hand.length) return discardStone(state, 0);
    return null;
  }
  options.sort((a, b) => b.points - a.points);
  // Mostly the best scoring action, sometimes anything, so quiet moves and breaks are covered too.
  const choice = pick(4) === 0 ? options[pick(options.length)] : options[0];
  return choice.play();
}

function check(result: ActionResult, seen: Map<string, number>) {
  const beats = reckon(result);
  for (const beat of beats) seen.set(beat.kind, (seen.get(beat.kind) ?? 0) + 1);
  const score = result.score;
  // The counter's whole journey is the action's exact total: no correction at the end.
  expect(totalOf(beats)).toBe(toBig(score?.exact ?? '0'));
  // Growth shown is the growth applied.
  for (const beat of beats) {
    if (beat.kind !== 'growth') continue;
    for (const grown of beat.stones) {
      const after = allStones(result.state).find((stone) => stone.id === grown.stoneId)
        ?? result.state.board.find((stone) => stone?.id === grown.stoneId);
      // A Geode opens after the growth is shown, and its beat names what it adds.
      const opened = result.geodes?.find(geode => geode.stoneId === grown.stoneId)?.amount ?? 0;
      if (after) expect(after.baseValue).toBe(grown.after + opened);
      expect(grown.after - grown.before).toBe(grown.sources.reduce((sum, source) => sum + source.amount, 0));
    }
  }
  // Every relic the rules say took part lights at least once.
  const lit = new Set(beats.flatMap((beat) => beat.relics));
  for (const id of score?.relics ?? []) expect(lit.has(id)).toBe(true);
  // Gathering a long run keeps each mill's stone total exact.
  for (const beat of beats) {
    if (beat.kind !== 'mill') continue;
    const whole = beat.touches.reduce((sum, touch) => sum + touch.amount, 0n);
    const gathered = gather(beat.touches, 3).reduce((sum, touch) => sum + touch.amount, 0n);
    expect(gathered).toBe(whole);
  }
  // A line's cascade is the scorer's own arithmetic: it starts from the subtotal and ends on the line's
  // exact total, every step a true product. A cascade it could not reproduce falls back to the plain figure.
  for (const beat of beats) {
    if (beat.kind !== 'mill') continue;
    const steps = cascadeOf(beat);
    expect(steps[steps.length - 1].value).toBe(beat.points);
    if (steps.length > 1) {
      cascades.full += 1;
      expect(steps[0].value).toBe(beat.raw);
      for (let i = 1; i < steps.length; i++) {
        if (steps[i].kind === 'factor') expect(steps[i].value).toBe(steps[i - 1].value * BigInt(Math.round(steps[i].factor)));
      }
    } else if (beat.multipliers.some((mult) => mult.factor !== 1) || beat.boost) cascades.fallback += 1;
    // The flats shown on the table and the one figure for the rest sum to every flat the line had.
    const gist = flatsGist(beat.flats);
    const visible = beat.flats.filter((flat) => flat.label !== 'Movement').reduce((sum, flat) => sum + flat.amount, 0);
    expect(gist.shown.reduce((sum, flat) => sum + flat.amount, 0) + gist.rest).toBe(visible);
  }
  // Money beats add up to the purse's change.
  const money = beats.find((beat): beat is Extract<Beat, { kind: 'money' }> => beat.kind === 'money');
  expect(money?.total ?? 0).toBe(score?.money.reduce((sum, gain) => sum + gain.amount, 0) ?? 0);
  if (result.accompanied) expect(beats.some((beat) => beat.kind === 'action' && beat.source === 'accompanist')).toBe(true);
  expect(lengthOf(beats)).toBeGreaterThanOrEqual(beats.length);
}

/** How many lines played their multipliers step by step, and how many fell back to the plain figure. */
const cascades = { full: 0, fallback: 0 };

function play(state: GameState, seed: number, actions: number, seen: Map<string, number>) {
  const pick = chooser(seed);
  let current = state;
  for (let i = 0; i < actions; i++) {
    if (current.phase === 'shop') current = leaveShop(current);
    if (current.phase !== 'playing') break;
    const result = act(current, pick);
    if (!result || !result.ok) break;
    check(result, seen);
    current = result.state;
  }
}

describe('the reckoning', () => {
  // The Cabinet doubles an already complete rack. Give each group of boards its own
  // worker heartbeat and time budget while still exercising every original seed.
  it.each([0, 1, 2, 3, 4, 5])('adds up to every action’s exact total across boards and heavy collections, group %i', async group => {
    cascades.full = cascades.fallback = 0;
    const seen = new Map<string, number>();
    const boards: BoardId[] = ['classic', 'weaver', 'nexus', 'labyrinth', 'ascetic', 'fractured'];
    const instruments: InstrumentId[] = ['astrolabe', 'carillon', 'balance', 'automaton', 'prism', 'reckoner'];
    for (let run = group * 6; run < group * 6 + 6; run++) {
      await new Promise(resolve => setTimeout(resolve, 0));
      const seed = 0x1000 + run * 7919;
      const pick = chooser(seed);
      // Every relic, in a few large overlapping hands, so each one is met somewhere.
      const shuffled = [...RELIC_IDS].sort(() => pick(3) - 1);
      const hand = run % 3 === 0 ? RELIC_IDS : shuffled.slice(0, 12 + pick(24));
      const state = laden(seed, boards[run % boards.length], instruments[(run + Math.floor(run / 6)) % instruments.length], hand);
      play({ ...state, actions: 60 }, seed, 60, seen);
    }
    // Plain bags close lines more often: Spectrum, Perfect Ring, the instruments and the Pact.
    for (let run = group * 5; run < group * 5 + 5; run++) {
      await new Promise(resolve => setTimeout(resolve, 0));
      const seed = 0x9000 + run * 104729;
      const pick = chooser(seed);
      const hand = run % 2 === 0 ? RELIC_IDS : [...RELIC_IDS].sort(() => pick(3) - 1).slice(0, 20);
      const state = laden(seed, boards[run % boards.length], instruments[run % instruments.length], hand, true);
      play({ ...state, actions: 90 }, seed, 90, seen);
    }
    // The Measure's last action closes mill 1 against mill 0, which already stands: The Ninth Bell
    // multiplies the new mill, and The Returning Note plays its bonus beat on mill 0.
    let bell = laden(0x6006, 'classic', 'astrolabe', ['the-ninth-bell', 'the-returning-note'], true);
    const [first, second, third, fourth, fifth] = colorsBySize(bell)[0].ids;
    bell = arrange(bell, { board: { 0: first, 1: second, 2: third, 3: fourth }, hand: [fifth], actions: 1 });
    const rung = placeStone(bell, 0, 4);
    expect(rung.score?.mills.map((mill) => mill.millId)).toEqual([1]);
    expect(rung.score?.mills[0]?.multipliers.map((mult) => mult.label)).toContain('The Ninth Bell');
    expect(rung.score?.bonuses.map((bonus) => bonus.label)).toEqual(['The Returning Note']);
    expect(reckon(rung).filter((beat) => beat.kind === 'bonus')).toHaveLength(1);
    check(rung, seen);
    // The sampled runs cover a mix of beats. The next test exercises Mesmer's Harmonica directly.
    for (const kind of ['mill', 'resonance', 'bonus', 'growth', 'money', 'fate', 'action']) {
      expect(seen.get(kind) ?? 0, kind).toBeGreaterThan(0);
    }
    // Multiplied lines are common in these collections, and nearly every one can be shown step by step.
    console.info(`Cascades: ${cascades.full} lines step by step, ${cascades.fallback} shown as the plain figure`);
    expect(cascades.full).toBeGreaterThan(50);
    expect(cascades.fallback).toBeLessThanOrEqual(Math.ceil(cascades.full * 0.02));
  }, 60_000);

  it('plays out Spectrum, the Pact, the Ninth Bell, The Long Road, Mesmer\'s Harmonica, the Returning Note and the Carillon', () => {
    const piece = (id: string, patch: Partial<Stone> = {}): Stone => ({
      id, color: 'red', type: 'ordinary', baseValue: 10, intrinsic: 'stone', rarity: 'common', ...patch,
    });
    const shell = createRun(5);
    const result = (entries: [number, Stone][], patch: Partial<ScoreQuery>): ActionResult => {
      const board = emptyBoard(patch.geometry);
      for (const [pos, stone] of entries) board[pos] = stone;
      const score = evaluateTransition({
        board, previousCompleted: [], scoredLines: [], relics: [], millUpgrade: 0, firstMillScored: true,
        action: 'place', movedStoneId: null, ...patch,
      });
      return {
        ok: true, state: { ...shell, board }, score,
        snapshot: { board, hand: [], bagCount: 0, discardCount: 0, score: 0, actions: 1, money: 0 },
        motion: { kind: 'place', stoneId: entries[0][1].id, to: entries[0][0] },
      };
    };
    // The Pact's action as the rules report it: practice for what it completed, then the Pact's grants.
    const pacted = (() => {
      const played = result([
        [0, piece('r1')], [1, piece('r2')], [2, piece('r3')],
        [8, piece('b1', { color: 'blue' })], [9, piece('b2', { color: 'blue' })], [10, piece('b3', { color: 'blue' })],
        [16, piece('g1', { color: 'green' })], [17, piece('g2', { color: 'green' })], [18, piece('g3', { color: 'green' })],
      ], { relics: ['threefold-pact'], previousCompleted: [0, 4], mastery: { simple: 4, double: 2, linked: 2, restoration: 3 } });
      const levels = { simple: 4, double: 2, linked: 2, restoration: 3 } as const;
      return {
        ...played,
        practice: practiceFrom(shell, played.score),
        granted: PACT_FORMATIONS.map((id) => ({ id, from: levels[id as keyof typeof levels], to: levels[id as keyof typeof levels] + 1, relic: 'threefold-pact' as const })),
      };
    })();
    const cases: { result: ActionResult; kinds: Beat['kind'][] }[] = [
      { result: pacted, kinds: ['formation', 'mastery'] },
      {
        result: result([[0, piece('a')], [1, piece('b')], [2, piece('c')]], { relics: ['the-ninth-bell'], finalAction: true }),
        kinds: ['mill'],
      },
      {
        result: result([[0, piece('a')], [1, piece('b')], [2, piece('c')], [3, piece('d')], [4, piece('e')], [6, piece('f')], [7, piece('g')]],
          { previousCompleted: [3], relics: ['aftershock', 'the-long-road', 'harmonic-crown'] }),
        kinds: ['resonance', 'aftershock'],
      },
      {
        result: result([[0, piece('a', { baseValue: 40, intrinsic: 'ruby', rarity: 'rare' })], [1, piece('b', { baseValue: 12 })], [2, piece('c')], [3, piece('d')], [4, piece('e')]],
          { previousCompleted: [0], relics: ['the-returning-note'] }),
        kinds: ['resonance', 'bonus', 'growth'],
      },
      {
        result: result([[0, piece('a')], [1, piece('b')], [2, piece('c')]],
          { instrument: { id: 'carillon', discovery: 0, chimes: 2, knowledge: 0, wildIds: [] } }),
        kinds: ['instrument'],
      },
    ];
    for (const { result: played, kinds } of cases) {
      const beats = reckon(played);
      for (const kind of kinds) expect(beats.map((beat) => beat.kind), kind).toContain(kind);
      expect(totalOf(beats)).toBe(toBig(played.score?.exact));
      const lit = new Set(beats.flatMap((beat) => beat.relics));
      for (const id of played.score?.relics ?? []) expect(lit.has(id), id).toBe(true);
    }
    // The Long Road's points are shown, kept apart from the resonance they ride on.
    const road = reckon(cases[2].result).find((beat) => beat.kind === 'resonance');
    expect(road && road.kind === 'resonance' ? road.road : 0n).toBe(60n);
    // What the action taught comes last: the practice it earned, then the four levels the Threefold
    // Pact raises (Simple, Double, Linked, Restoration), with the Pact lit.
    const taught = reckon(cases[0].result);
    const pact = taught[taught.length - 1];
    expect(pact.kind).toBe('mastery');
    expect(pact.kind === 'mastery' ? pact.granted.map((entry) => entry.id) : []).toEqual([...PACT_FORMATIONS]);
    expect(pact.kind === 'mastery' ? pact.practice.map((gain) => gain.id) : []).toEqual(['spectrum']);
    expect(pact.relics).toEqual(['threefold-pact']);
    expect(pointsOf(pact)).toBe(0n);
    // The Ninth Bell has no beat of its own: it is the ×4 on the mill it rang for, 30 × 4.
    const bell = reckon(cases[1].result);
    expect(bell.map((beat) => beat.kind)).toEqual(['mill']);
    const rang = bell[0];
    expect(rang.kind === 'mill' ? rang.multipliers : []).toEqual([{ label: 'The Ninth Bell', factor: 4, relic: 'the-ninth-bell' }]);
    expect(rang.relics).toContain('the-ninth-bell');
    expect(pointsOf(rang)).toBe(120n);
    // The Returning Note's beat is five times the retriggered stone's 40, at that stone's point.
    const note = reckon(cases[3].result).find((beat) => beat.kind === 'bonus');
    expect(note).toEqual({ kind: 'bonus', label: 'The Returning Note', returningBase: 40n, points: 200n, count: 1, position: 0, relics: ['the-returning-note'] });
  });

  it('plays the same beats for the same seed and moves', () => {
    const state = laden(77, 'classic', 'carillon', RELIC_IDS);
    const first = placeStone(state, 0, 0);
    const second = placeStone(state, 0, 0);
    expect(reckon(second)).toEqual(reckon(first));
  });

  it('counts only points beats towards the score', () => {
    const growth: Beat = { kind: 'growth', stones: [], relics: [] };
    expect(pointsOf(growth)).toBe(0n);
    const road: Beat = {
      kind: 'resonance', millId: 0, sourceId: 1, path: [1, 0], color: 'red', distance: 1, retention: 50,
      position: 0, points: 40n, road: 15n, rising: false, relics: ['the-long-road'],
    };
    expect(pointsOf(road)).toBe(55n);
  });

  it('gathers a long run to one touch per stone without losing a point', () => {
    const touches = Array.from({ length: 12 }, (_, i) => ({
      stoneId: `s0${i % 3}`, position: i % 3, amount: BigInt(10 + i), count: 1, mark: i > 2 ? 'Scores again' : null,
      royal: false, color: 'red' as const, quiet: false, notes: [],
    }));
    const gathered = gather(touches, 6);
    expect(gathered).toHaveLength(3);
    expect(gathered.map((touch) => touch.count)).toEqual([4, 4, 4]);
    expect(gathered[0].mark).toBe('4 plays');
    expect(gathered.reduce((sum, touch) => sum + touch.amount, 0n)).toBe(touches.reduce((sum, touch) => sum + touch.amount, 0n));
    expect(gather(touches, 20)).toHaveLength(12);
  });
});
