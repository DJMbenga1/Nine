import { describe, expect, it } from 'vitest';
import { boardOf, completeMillIds, emptyBoard } from '../src/game/board';
import { DISCARD_RELICS, DISCARD_VALUES, RELIC_DEFS, RELIC_IDS } from '../src/game/defs';
import {
  allStones,
  createRun,
  discardStone,
  editMeasure,
  hasLegalAction,
  leaveShop,
  moveStone,
  peekReplacements,
  placeStone,
  previewDiscard,
  previewPlace,
  restartRound,
  temporaryWilds,
} from '../src/game/game';
import { RELIC_TAGS } from '../src/game/tags';
import { reckon, totalOf } from '../src/reckoning';
import { curatorOffer, discardSlip, markMarkup, relicMarks } from '../src/discardview';
import { thirtyMarks } from '../src/relictray';
import type { Color, GameState, InstrumentId, OmenId, RelicId, Stone, StoneType } from '../src/game/types';

function s(id: string, color: Color = 'red', patch: Partial<Stone> = {}): Stone {
  return { id, color, type: 'ordinary', baseValue: 10, intrinsic: 'stone', rarity: 'common', ...patch };
}

interface Table {
  hand: Stone[];
  bag: Stone[];
  discard?: Stone[];
  board?: Record<number, Stone>;
  relics?: RelicId[];
  actions?: number;
  challenges?: boolean;
  instrument?: InstrumentId;
  omens?: OmenId[];
  seed?: number;
}

/** A Measure in play with exactly these stones, these relics and a target out of reach. No Auspices. */
function table(opts: Table): GameState {
  const run = createRun(opts.seed ?? 7, { challenges: opts.challenges ?? false, instrument: opts.instrument ?? 'astrolabe' });
  const geometry = boardOf(run.boardId);
  const board = emptyBoard(geometry);
  for (const [pos, stone] of Object.entries(opts.board ?? {})) board[Number(pos)] = stone;
  let state: GameState = {
    ...run,
    hand: opts.hand,
    bag: opts.bag,
    discard: opts.discard ?? [],
    ashes: [],
    board,
    completedMills: completeMillIds(board, run.engravings, geometry),
    relics: opts.relics ?? [],
    relicsAcquired: opts.relics ?? [],
    actions: opts.actions ?? 10,
    target: 1_000_000_000,
    targetExact: '1000000000',
    auspices: [],
  };
  if (opts.omens) state = editMeasure(state, (measure) => ({ ...measure, omens: opts.omens! }));
  return state;
}

function ids(stones: readonly Stone[]): string[] {
  return stones.map((stone) => stone.id);
}

function ok(result: ReturnType<typeof discardStone>) {
  expect(result.ok, result.reason).toBe(true);
  return result;
}

const inscribed = (id: string, color: Color = 'red', type: StoneType = 'golden') => s(id, color, { type });

describe('discarding without discard relics', () => {
  it('works exactly as before: one action, the top of the bag, the same hand slot', () => {
    const state = table({ hand: [s('a'), s('b', 'blue')], bag: [s('c', 'green'), s('d')] });
    const result = ok(discardStone(state, 1));
    expect(ids(result.state.hand)).toEqual(['a', 'c']);
    expect(ids(result.state.bag)).toEqual(['d']);
    expect(ids(result.state.discard)).toEqual(['b']);
    expect(result.state.actions).toBe(9);
    expect(result.state.money).toBe(state.money);
    expect(result.state.rng).toEqual(state.rng);
    expect(result.discard).toMatchObject({ stoneId: 'b', replacementId: 'c', cost: 1, refund: 0, wild: false, relics: [], pile: 1 });
    expect(result.state.memory.discards).toEqual([{ id: 'b', color: 'blue' }]);
  });

  it('advances the Measure clock, as every action does', () => {
    const state = table({ hand: [s('a')], bag: [s('b')], challenges: true });
    const before = state.challenge.measure.steps;
    expect(ok(discardStone(state, 0)).state.challenge.measure.steps).toBe(before + 1);
  });

  it('is refused with an empty bag, no action left or a bad slot, and nothing changes', () => {
    const empty = table({ hand: [s('a')], bag: [] });
    expect(discardStone(empty, 0)).toMatchObject({ ok: false, reason: 'bag-empty' });
    expect(discardStone(empty, 0).state).toBe(empty);
    const spent = table({ hand: [s('a')], bag: [s('b')], actions: 0 });
    expect(discardStone(spent, 0)).toMatchObject({ ok: false, reason: 'no-actions' });
    const state = table({ hand: [s('a')], bag: [s('b')] });
    expect(discardStone(state, 3).ok).toBe(false);
    expect(discardStone(state, 0, { pick: 2 })).toMatchObject({ ok: false, reason: 'bad-pick' });
    expect(discardStone(state, 0, { pick: 2 }).state).toBe(state);
  });

  it('records nothing in the practitioner’s leanings', () => {
    const state = table({ hand: [s('a')], bag: [s('b')] });
    expect(ok(discardStone(state, 0)).state.affinity).toEqual(state.affinity);
  });

  it('the Automaton never counts a discard as a placement', () => {
    let state = table({ hand: [s('a'), s('b')], bag: [s('c'), s('d'), s('e'), s('f')], instrument: 'automaton' });
    for (let i = 0; i < 4; i++) state = ok(discardStone(state, 0)).state;
    expect(state.instrument.placements).toBe(0);
    expect(state.actions).toBe(6);
  });
});

describe('The Reed Basket', () => {
  it('makes the first discard of a Measure free, and only the first', () => {
    const state = table({ hand: [s('a'), s('b')], bag: [s('c'), s('d'), s('e')], relics: ['the-wastebasket'], challenges: true });
    const first = ok(discardStone(state, 0));
    expect(first.state.actions).toBe(10);
    expect(first.discard).toMatchObject({ cost: 0, relics: ['the-wastebasket'] });
    expect(first.state.challenge.measure.steps).toBe(state.challenge.measure.steps + 1);
    const second = ok(discardStone(first.state, 0));
    expect(second.state.actions).toBe(9);
    expect(second.discard?.cost).toBe(1);
  });

  it('changes the cost, never the legality: a discard still needs an action left', () => {
    const state = table({ hand: [s('a')], bag: [s('b')], relics: ['the-wastebasket'], actions: 0 });
    expect(discardStone(state, 0).ok).toBe(false);
    const last = table({ hand: [s('a')], bag: [s('b'), s('c')], relics: ['the-wastebasket'], actions: 1 });
    const free = ok(discardStone(last, 0));
    expect(free.state.actions).toBe(1);
    expect(free.state.phase).toBe('playing');
  });

  it('is fresh again when the Measure is begun again', () => {
    const state = table({ hand: [s('a')], bag: [s('b'), s('c')], relics: ['the-wastebasket'] });
    const spent = ok(discardStone(state, 0)).state;
    expect(spent.memory.wastebasket).toBe(true);
    expect(restartRound(spent).memory.wastebasket).toBe(false);
  });
});

describe('The Pawnbroker', () => {
  it('pays $2 for an inscribed stone and $1 for a plain one', () => {
    const state = table({ hand: [inscribed('a'), s('b')], bag: [s('c'), s('d')], relics: ['the-pawnbroker'] });
    const paid = ok(discardStone(state, 0));
    expect(paid.state.money).toBe(state.money + 2);
    expect(paid.discard?.money).toEqual([{ source: 'The Pawnbroker', amount: 2, relic: 'the-pawnbroker', stoneId: 'a' }]);
    const plain = ok(discardStone(paid.state, 1));
    expect(plain.state.money).toBe(state.money + 3);
    expect(plain.discard?.money).toEqual([{ source: 'The Pawnbroker', amount: 1, relic: 'the-pawnbroker', stoneId: 'b' }]);
    expect(plain.discard?.relics).toEqual(['the-pawnbroker']);
  });

  it('pays at most $4 a Measure, clipping the payment that reaches the cap', () => {
    // Each discard takes slot 0, so the stones go in turn: a, then the bag from the top.
    let state = table({
      hand: [s('a'), inscribed('b'), inscribed('c'), inscribed('d')],
      bag: [inscribed('e'), inscribed('f'), inscribed('g'), s('h'), s('i')],
      relics: ['the-pawnbroker'],
    });
    const start = state.money;
    const paid: number[] = [];
    for (let i = 0; i < 5; i++) {
      const result = ok(discardStone(state, 0));
      paid.push(result.discard?.money.reduce((sum, gain) => sum + gain.amount, 0) ?? 0);
      state = result.state;
    }
    // a plain $1, e inscribed $2, f inscribed but only $1 is left under the cap, then nothing.
    expect(paid).toEqual([1, 2, 1, 0, 0]);
    expect(state.money).toBe(start + DISCARD_VALUES.pawnCap);
    expect(state.memory.pawned).toBe(4);
  });

  it('reads ownership, so it still pays under The Unread Marks, and is silent under The Hollow', () => {
    // The inscription is silenced but still owned: the inscribed rate, $2, not the plain $1.
    const erased = table({ hand: [inscribed('a')], bag: [s('b')], relics: ['the-pawnbroker'], omens: ['erasure'], challenges: true });
    expect(ok(discardStone(erased, 0)).state.money).toBe(erased.money + 2);
    const hollow = table({ hand: [inscribed('a')], bag: [s('b')], relics: ['the-pawnbroker'], omens: ['hollow'], challenges: true });
    expect(ok(discardStone(hollow, 0)).state.money).toBe(hollow.money);
  });
});

describe('The Kaleidoscope', () => {
  const colors = () => [s('r', 'red'), s('b', 'blue'), s('g', 'green')];

  it('stays rare and advertises the actual refund', () => {
    const relic = RELIC_DEFS['the-kaleidoscope'];
    expect(relic.rarity).toBe('rare');
    expect(relic.effect).toContain(`gain ${DISCARD_VALUES.kaleidoscope} actions`);
  });

  it.each([1, 2])('refunds five actions per copy once a Measure (copies held: %i)', count => {
    const relics = Array<RelicId>(count).fill('the-kaleidoscope');
    const bag = [s('x'), s('y', 'blue'), s('z', 'green'), s('u'), s('v'), s('w')];
    let state = table({ hand: colors(), bag, relics });
    state = ok(discardStone(state, 0)).state;
    state = ok(discardStone(state, 1)).state;
    expect(state.actions).toBe(8);
    const third = ok(discardStone(state, 2));
    expect(third.discard).toMatchObject({ refund: 5 * count, relics: ['the-kaleidoscope'], colors: ['red', 'blue', 'green'] });
    expect(third.state.actions).toBe(7 + 5 * count);
    // A second set of all three colors in the same Measure pays nothing.
    let after = third.state;
    for (let i = 0; i < 3; i++) after = ok(discardStone(after, i)).state;
    expect(after.actions).toBe(third.state.actions - 3);
  });

  it('a prismatic stone counts for no color', () => {
    let state = table({ hand: [s('p', 'prismatic'), s('r', 'red'), s('b', 'blue')], bag: [s('x'), s('y'), s('z')], relics: ['the-kaleidoscope'] });
    for (let i = 0; i < 3; i++) state = ok(discardStone(state, 0)).state;
    expect(state.memory.kaleidoscope).toBe(false);
  });

  it('keeps the Measure alive when the last action completes the three colors', () => {
    const start = table({ hand: colors(), bag: [s('x'), s('y'), s('z')], relics: ['the-kaleidoscope'], actions: 3 });
    let state = ok(discardStone(start, 0)).state;
    state = ok(discardStone(state, 1)).state;
    expect(state.actions).toBe(1);
    const last = ok(discardStone(state, 2));
    expect(last.outcome).toBeUndefined();
    expect(last.state.phase).toBe('playing');
    expect(last.state.actions).toBe(5);
    const without = { ...state, relics: [] as RelicId[] };
    const fallen = ok(discardStone(without, 2));
    expect(fallen.outcome).toBe('lose');
    expect(fallen.state.phase).toBe('defeat');
  });

  it('refunds five actions even when The Reed Basket made the first discard free', () => {
    let state = table({ hand: colors(), bag: [s('x'), s('y'), s('z')], relics: ['the-kaleidoscope', 'the-wastebasket'] });
    state = ok(discardStone(state, 0)).state; // free
    expect(state.actions).toBe(10);
    state = ok(discardStone(state, 1)).state;
    const third = ok(discardStone(state, 2));
    expect(third.state.actions).toBe(9 - 1 + 5);
  });

  it('counts the history, so stones the Phoenix returned still count', () => {
    let state = table({ hand: [s('r', 'red'), s('b', 'blue'), s('g', 'green')], bag: [s('x'), s('y')], relics: ['the-kaleidoscope', 'the-phoenix'] });
    state = ok(discardStone(state, 0)).state;
    const risen = ok(discardStone(state, 1));
    expect(risen.phoenix?.returned.sort()).toEqual(['b', 'r']);
    expect(risen.state.discard).toEqual([]);
    const third = ok(discardStone(risen.state, 2));
    expect(third.discard?.refund).toBe(5);
  });
});

describe('The Curator', () => {
  it('offers the top two stones only while it is active and the bag holds two', () => {
    const plain = table({ hand: [s('a')], bag: [s('b'), s('c'), s('d')] });
    expect(peekReplacements(plain)).toEqual([]);
    const curated = { ...plain, relics: ['the-curator'] as RelicId[] };
    expect(ids(peekReplacements(curated))).toEqual(['b', 'c']);
    const one = table({ hand: [s('a')], bag: [s('b')], relics: ['the-curator'] });
    expect(peekReplacements(one)).toEqual([]);
    const hollow = table({ hand: [s('a')], bag: [s('b'), s('c')], relics: ['the-curator'], omens: ['hollow'], challenges: true });
    expect(peekReplacements(hollow)).toEqual([]);
  });

  it('takes the chosen stone and sends the other to the bottom of the bag', () => {
    const state = table({ hand: [s('a'), s('z')], bag: [s('b'), s('c'), s('d')], relics: ['the-curator'] });
    const second = ok(discardStone(state, 0, { pick: 1 }));
    expect(ids(second.state.hand)).toEqual(['c', 'z']);
    expect(ids(second.state.bag)).toEqual(['d', 'b']);
    expect(second.discard).toMatchObject({ offer: ['b', 'c'], chosen: 1, replacementId: 'c', relics: ['the-curator'] });
    const first = ok(discardStone(state, 0, { pick: 0 }));
    expect(ids(first.state.hand)).toEqual(['b', 'z']);
    expect(ids(first.state.bag)).toEqual(['d', 'c']);
    expect(first.state.rng).toEqual(state.rng);
  });

  it('with one stone left, draws it as usual', () => {
    const state = table({ hand: [s('a')], bag: [s('b')], relics: ['the-curator'] });
    const result = ok(discardStone(state, 0, { pick: 1 }));
    expect(ids(result.state.hand)).toEqual(['b']);
    expect(result.discard?.offer).toBeUndefined();
  });

  it('looking changes nothing: peeking and previewing leave the state as it was', () => {
    const state = table({ hand: [s('a')], bag: [s('b'), s('c')], relics: ['the-curator'] });
    const copy = structuredClone(state);
    peekReplacements(state);
    previewDiscard(state, 0, { pick: 1 });
    expect(state).toEqual(copy);
  });
});

describe("The Limner's Brush", () => {
  it('makes the replacement wild until it is played', () => {
    const state = table({
      hand: [s('a', 'green'), s('h', 'blue')],
      bag: [s('w', 'green'), s('x', 'green')],
      board: { 0: s('r1'), 1: s('r2') },
      relics: ['the-limners-brush'],
    });
    const brushed = ok(discardStone(state, 0));
    expect(brushed.discard).toMatchObject({ wild: true, replacementId: 'w', relics: ['the-limners-brush'] });
    expect(temporaryWilds(brushed.state)).toEqual(['w']);
    expect(allStones(brushed.state).find((stone) => stone.id === 'w')?.color).toBe('green');
    const preview = previewPlace(brushed.state, 0, 2);
    expect(preview?.mills.map((mill) => mill.color)).toEqual(['red']);
    const placed = placeStone(brushed.state, 0, 2);
    expect(placed.score?.mills.map((mill) => mill.color)).toEqual(['red']);
    expect(placed.score?.points).toBe(preview?.points);
    expect(placed.state.memory.brushed).toEqual([]);
    expect(temporaryWilds(placed.state)).toEqual([]);
  });

  it('ends when the stone is discarded, and when the Measure ends', () => {
    const state = table({ hand: [s('a')], bag: [s('w'), s('x'), s('y')], relics: ['the-limners-brush'] });
    const once = ok(discardStone(state, 0)).state;
    expect(once.memory.brushed).toEqual(['w']);
    const twice = ok(discardStone(once, 0)).state;
    expect(twice.memory.brushed).toEqual(['x']);
    expect(restartRound(twice).memory.brushed).toEqual([]);
    expect(allStones(twice).every((stone) => stone.color === 'red')).toBe(true);
  });

  it('a naturally wild replacement needs no brush', () => {
    const state = table({ hand: [s('a')], bag: [s('p', 'prismatic')], relics: ['the-limners-brush'] });
    const result = ok(discardStone(state, 0));
    expect(result.discard?.wild).toBe(false);
    expect(result.state.memory.brushed).toEqual([]);
  });

  it('The Hollow silences the Brush and The Closed Eye lets it trigger once', () => {
    const base = { hand: [s('a')], bag: [s('w'), s('x')], relics: ['the-limners-brush'] as RelicId[], challenges: true };
    const eye = ok(discardStone(table({ ...base, omens: ['closed-eye'] }), 0)).state;
    expect(temporaryWilds(eye)).toEqual(['w']);
    expect(ok(discardStone(eye, 0)).discard?.wild).toBe(false);
    const hollow = ok(discardStone(table({ ...base, omens: ['hollow'] }), 0)).state;
    expect(temporaryWilds(hollow)).toEqual([]);
  });

  it('lives beside the Prism: the Prism never spends a grant on a brushed stone', () => {
    let state = table({
      hand: [s('a', 'green'), s('r3')],
      bag: [s('w', 'blue'), s('b2', 'blue'), s('b3', 'blue')],
      board: { 0: s('r1'), 1: s('r2') },
      relics: ['the-limners-brush'],
      instrument: 'prism',
    });
    state = ok(discardStone(state, 0)).state;
    expect(ids(state.hand)).toEqual(['w', 'r3']);
    const placed = placeStone(state, 1, 2);
    expect(placed.ok).toBe(true);
    // The Prism granted its wild to a stone the Brush had not touched.
    expect(placed.state.instrument.wilds).not.toContain('w');
    expect(placed.state.instrument.wilds.length).toBe(1);
    expect(placed.state.memory.brushed).toEqual(['w']);
  });
});

describe('The Inkwell', () => {
  it('grows the replacement by five for good', () => {
    const state = table({ hand: [s('a')], bag: [s('b'), s('c')], relics: ['the-inkwell'] });
    const result = ok(discardStone(state, 0));
    expect(result.state.hand[0]).toMatchObject({ id: 'b', baseValue: 15 });
    expect(result.discard?.growth).toEqual([{ stoneId: 'b', amount: 5, label: 'The Inkwell' }]);
    expect(restartRound(result.state).bag.concat(restartRound(result.state).hand).find((stone) => stone.id === 'b')?.baseValue).toBe(15);
  });
});

describe('The Phoenix', () => {
  it('returns the discard pile to the bag when a discard empties it, each stone +5, once', () => {
    const state = table({
      hand: [inscribed('a', 'blue', 'ruby'), s('b')],
      bag: [s('c')],
      discard: [s('d', 'green', { baseValue: 14 })],
      relics: ['the-phoenix'],
    });
    const result = ok(discardStone(state, 0));
    expect(result.phoenix?.returned.slice().sort()).toEqual(['a', 'd']);
    expect(result.discard?.relics).toContain('the-phoenix');
    expect(result.state.discard).toEqual([]);
    expect(result.state.memory.phoenix).toBe(true);
    const back = new Map(result.state.bag.map((stone) => [stone.id, stone]));
    expect(back.get('a')).toMatchObject({ color: 'blue', type: 'ruby', baseValue: 15 });
    expect(back.get('d')).toMatchObject({ color: 'green', baseValue: 19 });
    // Never twice: drain the bag again.
    let after = result.state;
    while (after.bag.length > 0) after = ok(discardStone(after, 0)).state;
    expect(after.bag).toEqual([]);
    expect(after.discard.length).toBeGreaterThan(0);
  });

  it('waits while the discard pile is empty', () => {
    const state = table({ hand: [s('a'), s('b')], bag: [s('c')], board: {}, relics: ['the-phoenix'] });
    const placed = placeStone(state, 0, 5);
    expect(placed.ok).toBe(true);
    expect(placed.phoenix).toBeUndefined();
    expect(placed.state.memory.phoenix).toBe(false);
  });

  it('rises after a placement that draws the last stone', () => {
    const state = table({ hand: [s('a'), s('b')], bag: [s('c')], discard: [s('d'), s('e')], relics: ['the-phoenix'] });
    const placed = placeStone(state, 0, 5);
    expect(placed.phoenix?.returned.slice().sort()).toEqual(['d', 'e']);
    expect(placed.state.bag.map((stone) => stone.baseValue)).toEqual([15, 15]);
  });

  it('shuffles on the seeded stream: the same seed and choices give the same bag', () => {
    const make = () => table({ hand: [s('a')], bag: [s('b')], discard: ['c', 'd', 'e', 'f', 'g'].map((id) => s(id)), relics: ['the-phoenix'] });
    const one = ok(discardStone(make(), 0));
    const two = ok(discardStone(make(), 0));
    expect(ids(one.state.bag)).toEqual(ids(two.state.bag));
    // On a stream of its own: the Attempt's stays where it was, so later deals and Workshops do too.
    expect(one.state.rng).toEqual(make().rng);
  });

  it('is silent under The Hollow', () => {
    const state = table({ hand: [s('a')], bag: [s('b')], discard: [s('c')], relics: ['the-phoenix'], omens: ['hollow'], challenges: true });
    expect(ok(discardStone(state, 0)).phoenix).toBeUndefined();
  });
});

describe('The Undertaker', () => {
  it('adds +25 to each direct mill for every stone in the discard pile', () => {
    const board = { 0: s('r1'), 1: s('r2') };
    const plain = table({ hand: [s('r3')], bag: [s('x')], board, discard: [s('d1'), s('d2'), s('d3')] });
    const buried = { ...plain, relics: ['the-undertaker'] as RelicId[] };
    const before = previewPlace(plain, 0, 2)!;
    const after = previewPlace(buried, 0, 2)!;
    // Three stones in the pile, +25 each.
    expect(after.mills[0].flats).toContainEqual({ label: 'The Undertaker', amount: 75, relic: 'the-undertaker' });
    expect(after.points - before.points).toBe(75);
    const placed = placeStone(buried, 0, 2);
    expect(placed.score?.points).toBe(after.points);
    expect(placed.score?.relics).toContain('the-undertaker');
  });

  it('reads the pile, so the bonus drops when the Phoenix empties it', () => {
    const state = table({ hand: [s('a'), s('r3')], bag: [s('x')], board: { 0: s('r1'), 1: s('r2') }, discard: [s('d1')], relics: ['the-undertaker', 'the-phoenix'] });
    const risen = ok(discardStone(state, 0));
    expect(risen.state.discard).toEqual([]);
    expect(previewPlace(risen.state, 1, 2)?.mills[0].flats.some((flat) => flat.label === 'The Undertaker')).toBe(false);
  });
});

describe('The Chromatic Funeral', () => {
  it('adds +15% a color after every multiplier, rounded down, and before Omen penalties', () => {
    const board = { 0: s('r1'), 1: s('r2') };
    const base = table({ hand: [s('r3'), s('b', 'blue'), s('g', 'green')], bag: [s('x'), s('y')], board, relics: ['opening-move', 'the-chromatic-funeral'] });
    const plain = previewPlace({ ...base, relics: ['opening-move'] }, 0, 2)!;
    let state = ok(discardStone(base, 1)).state;
    state = ok(discardStone(state, 2)).state;
    const boosted = previewPlace(state, 0, 2)!;
    const mill = boosted.mills[0];
    expect(mill.boost).toEqual({ label: 'The Chromatic Funeral', percent: 30, relic: 'the-chromatic-funeral' });
    expect(mill.total).toBe(Math.floor((plain.mills[0].total * 130) / 100));
    // The First Ember's ×3 is the only multiplier; the boost comes after it.
    expect(mill.factor).toBe(3);
    const placed = placeStone(state, 0, 2);
    expect(placed.score?.points).toBe(boosted.points);
  });

  it('caps at +45%, ignores prismatic discards, and the Still Air halves the boosted total', () => {
    const board = { 0: s('r1'), 1: s('r2') };
    let state = table({
      hand: [s('r3'), s('a'), s('b', 'blue'), s('g', 'green')],
      bag: [s('p', 'prismatic'), s('x'), s('y'), s('z')],
      board,
      relics: ['the-chromatic-funeral'],
    });
    state = ok(discardStone(state, 1)).state; // red, p drawn
    state = ok(discardStone(state, 1)).state; // prismatic
    expect(previewPlace(state, 0, 2)?.mills[0].boost?.percent).toBe(15);
    state = ok(discardStone(state, 2)).state;
    state = ok(discardStone(state, 3)).state;
    expect(previewPlace(state, 0, 2)?.mills[0].boost?.percent).toBe(45);
  });

  it('The Still Air halves the boosted total, never the other way round', () => {
    // r3 slides from point 3 to point 2 and completes the north side.
    const still = table({
      hand: [s('h')],
      bag: [s('x')],
      board: { 0: s('r1', 'red', { baseValue: 11 }), 1: s('r2'), 3: s('r3') },
      relics: ['the-chromatic-funeral'],
      omens: ['stillness'],
      challenges: true,
    });
    const mourned = { ...still, memory: { ...still.memory, discards: [{ id: 'q', color: 'blue' as Color }] } };
    const result = moveStone(mourned, 3, 2);
    expect(result.ok, result.reason).toBe(true);
    const mill = result.score!.mills[0];
    expect(mill.penalties).toEqual(['The Still Air ×½']);
    expect(mill.total).toBe(Math.floor(Math.floor((mill.raw * mill.factor * 115) / 100) / 2));
  });

  it('is silent under The Hollow and untouched by The Eclipse', () => {
    const board = { 0: s('r1'), 1: s('r2') };
    const hollow = table({ hand: [s('r3')], bag: [s('x')], board, relics: ['the-chromatic-funeral'], omens: ['hollow'], challenges: true });
    const mourned = { ...hollow, memory: { ...hollow.memory, discards: [{ id: 'q', color: 'blue' as Color }] } };
    expect(previewPlace(mourned, 0, 2)?.mills[0].boost).toBeUndefined();
    const eclipse = table({ hand: [s('r3')], bag: [s('x')], board, relics: ['the-chromatic-funeral'], omens: ['eclipse'], challenges: true });
    const dark = { ...eclipse, memory: { ...eclipse.memory, discards: [{ id: 'q', color: 'blue' as Color }] } };
    expect(previewPlace(dark, 0, 2)?.mills[0].boost?.percent).toBe(15);
  });
});

describe('every discard relic together', () => {
  const all = [...DISCARD_RELICS];

  it('never loses or duplicates a stone, and never loops, over thousands of random actions', () => {
    for (let seed = 1; seed <= 40; seed++) {
      let state = createRun(seed, { challenges: seed % 2 === 0 });
      state = { ...state, relics: all, relicsAcquired: all, target: 1_000_000_000, targetExact: '1000000000', actions: 60 };
      const start = ids(allStones(state)).sort();
      let rng = seed * 7919;
      const roll = (n: number) => {
        rng = (rng * 1103515245 + 12345) >>> 0;
        return rng % n;
      };
      for (let step = 0; step < 80 && state.phase === 'playing'; step++) {
        const before = state.actions;
        let result;
        if (roll(3) > 0 && state.hand.length && state.bag.length) {
          result = discardStone(state, roll(state.hand.length), { pick: roll(2) });
        } else {
          const open = state.board.map((stone, pos) => (stone ? -1 : pos)).filter((pos) => pos >= 0);
          if (!open.length || !state.hand.length) break;
          result = placeStone(state, roll(state.hand.length), open[roll(open.length)]);
        }
        if (!result.ok) continue;
        state = result.state;
        const now = ids(allStones(state)).sort();
        expect(now).toEqual(start);
        expect(new Set(now).size).toBe(now.length);
        if (result.discard) expect(state.actions).toBeLessThanOrEqual(before + DISCARD_VALUES.kaleidoscope);
        expect(state.memory.pawned ?? 0).toBeLessThanOrEqual(DISCARD_VALUES.pawnCap);
      }
    }
  });

  it('the same seed and choices give the same Attempt', () => {
    const run = (seed: number) => {
      let state = createRun(seed);
      state = { ...state, relics: all, relicsAcquired: all };
      const log: string[] = [];
      for (let i = 0; i < 12 && state.phase === 'playing'; i++) {
        const result = state.bag.length && i % 2 === 0 ? discardStone(state, i % state.hand.length, { pick: i % 3 === 0 ? 1 : 0 }) : placeStone(state, 0, state.board.findIndex((stone) => !stone));
        if (!result.ok) break;
        state = result.state;
        log.push(JSON.stringify([ids(state.hand), ids(state.bag), state.actions, state.money, state.scoreExact]));
      }
      return log;
    };
    expect(run(31)).toEqual(run(31));
  });

  it('a forecast is the discard: preview and result agree exactly', () => {
    const state = table({
      hand: [inscribed('a'), s('b', 'blue'), s('g', 'green')],
      bag: [s('x'), s('y'), s('z')],
      discard: [s('d')],
      relics: all,
    });
    for (let slot = 0; slot < 3; slot++) {
      for (const pick of [0, 1]) {
        const preview = previewDiscard(state, slot, { pick });
        const result = discardStone(state, slot, { pick });
        expect(preview?.state).toEqual(result.state);
        expect(preview?.discard).toEqual(result.discard);
      }
    }
  });

  it('every relic, its tags and its once-a-Measure memory start fresh in a new Measure', () => {
    let state = table({ hand: [s('a'), s('b', 'blue'), s('g', 'green')], bag: [s('x'), s('y'), s('z')], relics: all });
    for (let i = 0; i < 3; i++) state = ok(discardStone(state, 0)).state;
    expect(state.memory.discards?.length).toBe(3);
    const again = restartRound(state);
    expect(again.memory).toMatchObject({ discards: [], wastebasket: false, pawned: 0, kaleidoscope: false, phoenix: false, brushed: [] });
    for (const id of all) expect(RELIC_TAGS[id].discard).toBeGreaterThan(0);
  });

  it('a discard a relic answered is remembered as discard play; a Measure begun again forgets it', () => {
    const state = table({ hand: [s('a')], bag: [s('b'), s('c')], relics: ['the-wastebasket'] });
    const result = ok(discardStone(state, 0));
    expect(result.state.affinity?.pending.discard).toBeGreaterThan(0);
    expect(restartRound(result.state).affinity?.pending.discard).toBeUndefined();
  });

  it('a kept Measure leaves no discard memory in the next', () => {
    let state = table({ hand: [s('a'), s('r2')], bag: [s('b'), s('c'), s('d')], board: { 0: s('r0'), 1: s('r1') }, relics: all });
    state = ok(discardStone(state, 0)).state;
    state = { ...state, target: 1, targetExact: '1' };
    const kept = placeStone(state, 1, 2);
    expect(kept.outcome).toBe('win');
    expect(kept.state.phase).toBe('shop');
    const next = leaveShop(kept.state);
    expect(next.memory.discards).toEqual([]);
    expect(next.memory.brushed).toEqual([]);
    expect(next.discard).toEqual([]);
    expect(hasLegalAction(next)).toBe(true);
  });
});

describe('the discard, as the table plays and shows it', () => {
  it('every relic effect of a discard is a beat, in the order it resolved, and scores nothing', () => {
    const state = table({
      hand: [inscribed('a', 'green'), s('b', 'blue')],
      bag: [s('x', 'red', { type: 'ruby' })],
      discard: [s('r', 'red'), s('q', 'blue')],
      relics: [...DISCARD_RELICS],
    });
    const remembered = { ...state, memory: { ...state.memory, discards: [{ id: 'r', color: 'red' as Color }, { id: 'q', color: 'blue' as Color }] } };
    const result = ok(discardStone(remembered, 0));
    const beats = reckon(result);
    expect(beats.map((beat) => beat.kind)).toEqual(['free', 'money', 'growth', 'brushed', 'action', 'phoenix']);
    expect(totalOf(beats)).toBe(0n);
    const growth = beats.find((beat) => beat.kind === 'growth');
    expect(growth && growth.kind === 'growth' ? growth.stones[0] : null).toMatchObject({ before: 10, after: 15, slot: 0 });
  });

  it('a plain discard has no beats', () => {
    const state = table({ hand: [s('a')], bag: [s('b')] });
    expect(reckon(ok(discardStone(state, 0)))).toEqual([]);
  });

  it('a boosted mill’s beats still add up to the exact score', () => {
    const board = { 0: s('r1'), 1: s('r2') };
    const state = table({ hand: [s('r3')], bag: [s('x')], board, discard: [s('d')], relics: ['the-chromatic-funeral', 'the-undertaker', 'twin-crown'] });
    const mourned = { ...state, memory: { ...state.memory, discards: [{ id: 'd', color: 'blue' as Color }, { id: 'e', color: 'green' as Color }] } };
    const placed = placeStone(mourned, 0, 2);
    const beats = reckon(placed);
    expect(totalOf(beats)).toBe(BigInt(placed.score!.exact));
    const mill = beats.find((beat) => beat.kind === 'mill');
    expect(mill && mill.kind === 'mill' ? mill.boost?.percent : null).toBe(30);
    expect(mill && mill.kind === 'mill' ? mill.relics : []).toContain('the-chromatic-funeral');
  });

  it('the forecast slip tells everything the discard will do and never names the drawn stone', () => {
    const state = table({
      hand: [inscribed('a', 'green'), s('b', 'blue')],
      bag: [s('x', 'red', { type: 'ruby', baseValue: 33 }), s('y')],
      discard: [s('r', 'red')],
      relics: [...DISCARD_RELICS],
    });
    const slip = discardSlip({ ...state, memory: { ...state.memory, discards: [{ id: 'r', color: 'red' as Color }] } }, 0)!;
    const text = slip.lines.map((line) => line.text).join(' | ');
    expect(text).toContain('Costs no action: The Reed Basket');
    expect(text).toContain('The Curator');
    // An inscribed stone pawns for $2.
    expect(text).toContain('The Pawnbroker: +$2');
    expect(text).toContain('The Inkwell: the drawn stone +5 base');
    expect(text).toContain("The Limner's Brush");
    expect(text).toContain('The Chromatic Funeral: +15% → +30%');
    // One stone in the pile, two after the discard, +25 each.
    expect(text).toContain('The Undertaker: +25 → +50 per mill or replay');
    expect(text).toContain('blue still to discard');
    expect(text).not.toMatch(/ruby|33|\bx\b/i);
    expect(discardSlip(table({ hand: [s('a')], bag: [] }), 0)).toBeNull();
  });

  it('the forecast reads the same whatever stone is on top of the bag', () => {
    const tops = [s('x'), s('x', 'prismatic'), inscribed('x', 'blue'), s('x', 'green', { type: 'ruby', baseValue: 40 })];
    const relicSets: RelicId[][] = [[...DISCARD_RELICS], ['the-limners-brush'], ['the-limners-brush', 'the-inkwell'], ['the-undertaker', 'the-phoenix']];
    for (const relics of relicSets) {
      for (const actions of [1, 3]) {
        for (const rest of [[], [s('y')]]) {
          const texts = tops.map((top) => {
            const state = table({ hand: [s('a'), s('b', 'blue')], bag: [top, ...rest], discard: [s('d')], relics, actions });
            return discardSlip(state, 0)?.lines.map((line) => line.text).join(' | ');
          });
          expect(new Set(texts).size, `${relics.join(',')} with ${actions} actions, bag ${1 + rest.length}`).toBe(1);
        }
      }
    }
  });

  it('the Undertaker forecast counts the pile the Phoenix leaves', () => {
    const state = table({ hand: [s('a'), s('b')], bag: [s('x')], discard: [s('d1'), s('d2'), s('d3')], relics: ['the-undertaker', 'the-phoenix'] });
    const text = discardSlip(state, 0)!.lines.map((line) => line.text).join(' | ');
    expect(text).toContain('The Phoenix');
    // Three stones at +15, then none once the Phoenix takes the pile back.
    expect(text).toContain('The Undertaker: +75 → +0 per mill or replay');
    expect(ok(discardStone(state, 0)).state.discard).toHaveLength(0);
  });

  it('the medallions show progress, and say why', () => {
    let state = table({ hand: [inscribed('a', 'green'), s('b', 'blue'), s('c')], bag: [s('x'), s('y'), s('z')], relics: [...DISCARD_RELICS] });
    state = ok(discardStone(state, 0)).state;
    const marks = relicMarks(state);
    expect(marks['the-wastebasket']).toMatchObject({ state: 'spent' });
    // An inscribed stone was pawned: $2 of the $4 cap.
    expect(marks['the-pawnbroker']?.coins).toEqual({ paid: 2, cap: 4 });
    expect(marks['the-kaleidoscope']?.pips?.filter((pip) => pip.done).map((pip) => pip.color)).toEqual(['green']);
    expect(marks['the-chromatic-funeral']?.figure).toBe('+15%');
    expect(marks['the-pelican']).toMatchObject({ state: 'spent' });
    expect(marks['the-undertaker']?.note).toBe('The discard pile is empty.');
    expect(marks['the-phoenix']).toMatchObject({ state: 'ready' });
    expect(marks['the-curator']).toBeUndefined();
  });

  it('hangs no empty plate under a medallion that has only a note', () => {
    const state = table({ hand: [s('a')], bag: [s('b')], relics: RELIC_IDS });
    const marks = Object.entries({ ...relicMarks(state), ...thirtyMarks(state) });
    expect(marks.map(([id]) => id)).toEqual(expect.arrayContaining(['weavers-shuttle', 'the-riverbed', 'ninth-notch']));
    for (const [id, mark] of marks) expect(markMarkup(mark), id).not.toContain('aria-hidden="true"></span>');
    expect(markMarkup({ note: 'No stone nailed yet this Measure.' })).toBe('');
    expect(markMarkup({ figure: '1', note: '' })).toContain('<b>1</b>');
  });

  it('the Curator’s tray offers the two stones only with the relic, and only while it has two', () => {
    const state = table({ hand: [s('a')], bag: [s('b'), s('c')], relics: ['the-curator'] });
    expect(curatorOffer(state, 0)?.offer.map((stone) => stone.id)).toEqual(['b', 'c']);
    expect(curatorOffer({ ...state, relics: [] }, 0)).toBeNull();
    expect(curatorOffer(state, null)).toBeNull();
  });
});

describe('The Painter at the table', () => {
  it('announces the chosen replacement before growth and wildness, and remembers the result', () => {
    const state = table({ hand: [s('a')], bag: [s('b', 'green'), s('c', 'blue'), s('d')],
      relics: ['painter', 'the-curator', 'foundling', 'the-limners-brush'] });
    expect(relicMarks(state).painter?.state).toBe('ready');
    const result = ok(discardStone(state, 0, { pick: 1 }));
    const beats = reckon(result);
    expect(beats.map(b => b.kind)).toEqual(['painted', 'growth', 'brushed']);
    expect(beats[0]).toMatchObject({ stoneId: 'c', dye: { from: 'blue', to: 'red' }, relics: ['painter'] });
    expect(totalOf(beats)).toBe(0n);
    const mark = relicMarks(result.state).painter;
    expect(mark?.state).toBe('spent');
    expect(mark?.note).toContain('blue → red');
    const again = ok(discardStone(result.state, 0));
    expect(reckon(again).some(b => b.kind === 'painted')).toBe(false);
    expect(relicMarks(again.state).painter).toEqual(mark);
  });

  it('keeps the draw hidden and explains a matching color without claiming a change', () => {
    const deal = (color: Color) => table({ hand: [s('a')], bag: [s('b',color), s('c')], relics: ['painter'] });
    expect(discardSlip(deal('blue'),0)).toEqual(discardSlip(deal('prismatic'),0));
    const result = ok(discardStone(deal('red'),0));
    expect(relicMarks(result.state).painter?.note).toContain('already red');
  });

  it.each([['prismatic','red'],['red','prismatic']] as const)('spends the first discard without a dye for %s and %s', (a,b) => {
    const state = table({ hand: [s('a',a)], bag: [s('b',b),s('c')], relics: ['painter'] });
    const result = ok(discardStone(state,0));
    expect(reckon(result).some(beat => beat.kind === 'painted')).toBe(false);
    expect(relicMarks(result.state).painter?.state).toBe('spent');
  });
});
