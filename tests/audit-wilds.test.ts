import { describe, expect, it } from 'vitest';
import { boardOf, completeMillIds, emptyBoard } from '../src/game/board';
import {
  allStones,
  altarTargets,
  chooseCopy, chooseLiving, createRun, editMeasure, grantEngraving, invertWorld, leaveShop, moveStone,
  openingReserved, placementTargets, previewInvert, previewPlace, previewProcession, previewWheel,
  processionMove, setTarget, standingLineColors, turnWheel,
  discardStone,
  placeStone,
  placeVirtue,
  sacrificeStone,
  temporaryWilds,
  transmuteStone,
} from '../src/game/game';
import type { ActionResult, Color, GameState, InstrumentId, OrdinaryColor, RelicId, Stone } from '../src/game/types';

function s(id: string, color: Color = 'red', patch: Partial<Stone> = {}): Stone {
  return { id, color, type: 'ordinary', baseValue: 10, intrinsic: 'stone', rarity: 'common', ...patch };
}

interface Table {
  hand: Stone[];
  bag: Stone[];
  board?: Record<number, Stone>;
  relics?: RelicId[];
  instrument?: InstrumentId;
  /** The color The Veil of Isis chose at the start of the Measure. */
  wildColor?: OrdinaryColor;
  seed?: number;
}

/** A Measure in play with exactly these stones, these relics and a target out of reach. No Auspices. */
function table(opts: Table): GameState {
  const run = createRun(opts.seed ?? 7, { challenges: false, instrument: opts.instrument ?? 'astrolabe', keepsakes: false });
  const geometry = boardOf(run.boardId);
  const board = emptyBoard(geometry);
  for (const [pos, stone] of Object.entries(opts.board ?? {})) board[Number(pos)] = stone;
  const completed = completeMillIds(board, run.engravings, geometry);
  return {
    ...run,
    hand: opts.hand,
    bag: opts.bag,
    discard: [],
    ashes: [],
    board,
    completedMills: completed,
    scoredLines: completed,
    relics: opts.relics ?? [],
    relicsAcquired: opts.relics ?? [],
    actions: 10,
    target: 1_000_000_000,
    targetExact: '1000000000',
    auspices: [],
    memory: { ...run.memory, wildColor: opts.wildColor },
  };
}

function ok(result: ActionResult): ActionResult {
  expect(result.ok, result.reason).toBe(true);
  return result;
}

const seeds = Array.from({ length: 40 }, (_, index) => index + 1);

describe('The Prism beside The Veil of Isis', () => {
  it('never spends a grant on a stone of the Veil’s color, one just drawn included', () => {
    for (const seed of seeds) {
      const state = table({
        seed,
        instrument: 'prism',
        relics: ['colorblind'],
        wildColor: 'green',
        hand: [s('r3'), s('g1', 'green'), s('b1', 'blue')],
        bag: [s('g2', 'green')],
        board: { 0: s('r1'), 1: s('r2') },
      });
      const placed = ok(placeStone(state, 0, 2));
      expect(placed.score?.mills.length).toBe(1);
      expect(placed.state.hand.map((stone) => stone.id)).toEqual(['g2', 'g1', 'b1']);
      expect(placed.state.instrument.wilds).toEqual(['b1']);
    }
  });

  it('a grant with nowhere to go changes nothing, so The Accompanist does not answer it', () => {
    for (const seed of seeds) {
      const state = table({
        seed,
        instrument: 'prism',
        relics: ['colorblind', 'the-accompanist'],
        wildColor: 'green',
        hand: [s('r3'), s('g1', 'green')],
        bag: [],
        board: { 0: s('r1'), 1: s('r2') },
      });
      const placed = ok(placeStone(state, 0, 2));
      expect(placed.state.instrument.wilds).toEqual([]);
      expect(placed.accompanied).toBeFalsy();
      expect(placed.state.memory.accompanist).toBeFalsy();
      expect(placed.state.actions).toBe(9);
      expect(temporaryWilds(placed.state)).toContain('g1');
    }
  });

  it('a replacement of the Veil’s color is neither brushed nor granted', () => {
    for (const seed of seeds) {
      let state = table({
        seed,
        instrument: 'prism',
        relics: ['colorblind', 'the-limners-brush'],
        wildColor: 'green',
        hand: [s('a', 'blue'), s('r3')],
        bag: [s('g', 'green'), s('b2', 'blue')],
        board: { 0: s('r1'), 1: s('r2') },
      });
      state = ok(discardStone(state, 0)).state;
      expect(state.memory.brushed).toEqual([]);
      const placed = ok(placeStone(state, 1, 2));
      expect(placed.state.hand.map((stone) => stone.id)).toEqual(['g', 'b2']);
      expect(placed.state.instrument.wilds).toEqual(['b2']);
    }
  });
});

describe("The Limner's Brush beside The Veil of Isis", () => {
  it('adds nothing to a replacement of the Veil’s color, which is wild already', () => {
    const state = table({
      relics: ['colorblind', 'the-limners-brush'],
      wildColor: 'green',
      hand: [s('a', 'blue'), s('b', 'blue')],
      bag: [s('g', 'green'), s('z', 'blue')],
    });
    const result = ok(discardStone(state, 0));
    expect(result.discard?.wild).toBe(false);
    expect(result.discard?.relics).not.toContain('the-limners-brush');
    expect(result.state.memory.brushed).toEqual([]);
    expect(temporaryWilds(result.state)).toContain('g');
  });

  it('still brushes a replacement of another color', () => {
    const state = table({
      relics: ['colorblind', 'the-limners-brush'],
      wildColor: 'green',
      hand: [s('a', 'blue'), s('b', 'blue')],
      bag: [s('z', 'blue'), s('g', 'green')],
    });
    const result = ok(discardStone(state, 0));
    expect(result.discard?.wild).toBe(true);
    expect(result.discard?.relics).toContain('the-limners-brush');
    expect(result.state.memory.brushed).toEqual(['z']);
  });
});

describe('A stone given up at The Sacrificial Altar', () => {
  it('loses the Prism’s grant, and does not come back wild when The Phoenix returns it', () => {
    let state = table({
      instrument: 'prism',
      relics: ['the-sacrificial-altar', 'the-phoenix'],
      hand: [s('r3'), s('x', 'blue'), s('y', 'blue')],
      bag: [],
      board: { 0: s('r1'), 1: s('r2') },
    });
    state = ok(placeStone(state, 0, 2)).state;
    expect(state.instrument.wilds.length).toBe(1);
    const granted = state.instrument.wilds[0];
    const index = state.hand.findIndex((stone) => stone.id === granted);
    expect(altarTargets(state, index)).toContain(0);
    const given = ok(sacrificeStone(state, index, 0));
    expect(given.state.instrument.wilds).not.toContain(granted);
    expect(temporaryWilds(given.state)).not.toContain(granted);
    // The pile was the only place it could be: The Phoenix has put it back in the bag.
    expect(given.phoenix?.returned).toEqual([granted]);
    const rest = given.state.hand.findIndex((stone) => stone.id !== granted);
    const drawn = ok(placeStone(given.state, rest, 20));
    expect(drawn.state.hand.map((stone) => stone.id)).toEqual([granted]);
    expect(temporaryWilds(drawn.state)).not.toContain(granted);
  });

  it('loses the Brush’s wildness', () => {
    let state = table({
      relics: ['the-sacrificial-altar', 'the-limners-brush'],
      hand: [s('d', 'green'), s('y', 'blue')],
      bag: [s('x', 'blue'), s('z', 'green')],
      board: { 0: s('r1'), 1: s('r2'), 2: s('r3') },
    });
    state = ok(discardStone(state, 0)).state;
    expect(state.memory.brushed).toEqual(['x']);
    const index = state.hand.findIndex((stone) => stone.id === 'x');
    expect(altarTargets(state, index)).toContain(0);
    const given = ok(sacrificeStone(state, index, 0));
    expect(given.state.discard.map((stone) => stone.id)).toContain('x');
    expect(given.state.memory.brushed).toEqual([]);
    expect(temporaryWilds(given.state)).not.toContain('x');
  });
});

describe('An Eternal put on the board by The Still Point', () => {
  const swap = (state: GameState, pos = 2) => ok(placeVirtue(state, { relic: 'still-point', stoneId: 'e' }, pos)).state;
  /** The swapped stone stands red on point 2, so the blue line 2, 3, 4 must not count it. */
  const standsRed = (state: GameState) => {
    expect(state.board[2]).toMatchObject({ id: 'e', color: 'red' });
    expect(temporaryWilds(state)).not.toContain('e');
    expect(state.completedMills).toEqual([0]);
    expect(standingLineColors(state)).toEqual([{ millId: 0, color: 'red' }]);
  };

  it('loses the Prism’s grant, and no blue mill forms with it', () => {
    let state = table({
      instrument: 'prism',
      relics: ['still-point'],
      hand: [s('r3'), s('e', 'blue', { intrinsic: 'eternal' })],
      bag: [s('b1', 'blue'), s('b2', 'blue'), s('b3', 'blue')],
      board: { 0: s('r1'), 1: s('r2') },
    });
    state = ok(placeStone(state, 0, 2)).state;
    for (const wilds of [['e'], ['e', 'b1']]) {
      const swapped = swap({ ...state, instrument: { ...state.instrument, wilds } });
      standsRed(swapped);
      expect(swapped.instrument.wilds).toEqual(wilds.slice(1));
    }
    state = swap({ ...state, instrument: { ...state.instrument, wilds: ['e'] } });
    for (const pos of [3, 4]) {
      const placed = ok(placeStone(state, state.hand.findIndex((stone) => stone.color === 'blue'), pos));
      expect(placed.score!.mills).toEqual([]);
      state = placed.state;
    }
  });

  it('loses the Brush’s wildness before the lines are read again', () => {
    const state = ok(discardStone(table({
      relics: ['still-point', 'the-limners-brush'],
      hand: [s('d', 'green'), s('y', 'green')],
      bag: [s('e', 'blue', { intrinsic: 'eternal' }), s('z', 'green')],
      board: { 0: s('r1'), 1: s('r2'), 2: s('r3'), 3: s('b1', 'blue'), 4: s('b2', 'blue') },
    }), 0)).state;
    expect(state.memory.brushed).toEqual(['e']);
    const swapped = swap(state);
    standsRed(swapped);
    expect(swapped.memory.brushed).toEqual([]);
  });
});

describe('The Rainbow beside The Great Work', () => {
  it('keeps the stone it turned prismatic, though The Great Work had turned it too', () => {
    const relics: RelicId[] = ['rainbow', 'the-great-transmutation'];
    let state = table({
      relics,
      // X is the plainest stone; Y is turned too, and goes back to its own color as it should.
      board: {
        0: s('r1'), 1: s('r2'), 9: s('X', 'green', { baseValue: 1 }),
        12: s('b1', 'blue'), 13: s('b2', 'blue'), 15: s('Y'),
        20: s('g1', 'green'), 21: s('g2', 'green'),
      },
      hand: [s('b3', 'blue'), s('r3'), s('g3', 'green')],
      bag: [s('k1', 'blue'), s('k2', 'red'), s('k3', 'green')],
    });
    // A blue mill: turn Y blue beside it.
    state = ok(placeStone(state, 0, 14)).state;
    expect(state.memory.transmute?.[0]?.targets).toContain(15);
    state = ok(transmuteStone(state, 0, 15)).state;
    // A red mill: turn X red beside it.
    state = ok(placeStone(state, state.hand.findIndex((stone) => stone.id === 'r3'), 2)).state;
    const offer = (state.memory.transmute ?? []).findIndex((entry) => entry.targets.includes(9));
    state = ok(transmuteStone(state, offer, 9)).state;
    expect(state.memory.transmuted).toEqual([{ id: 'Y', color: 'red' }, { id: 'X', color: 'green' }]);
    expect(state.board[9]?.color).toBe('red');
    // A green mill makes the Spectrum and keeps the Measure.
    state = { ...state, target: state.score + 1, targetExact: String(state.score + 1) };
    const kept = ok(placeStone(state, state.hand.findIndex((stone) => stone.id === 'g3'), 22));
    expect(kept.score?.achievements.map((award) => award.id)).toContain('spectrum');
    expect(kept.state.phase).toBe('shop');
    const color = (id: string) => allStones(kept.state).find((stone) => stone.id === id)?.color;
    expect(color('X')).toBe('prismatic');
    expect(color('Y')).toBe('red');
  });
});

describe('The Painter beside The Great Work', () => {
  it('keeps the dye on a stone The Great Work had turned', () => {
    let state = table({
      relics: ['the-great-transmutation', 'second-life', 'painter'],
      // E, an Ember, is turned red beside the red mill and completes a second one at once.
      board: { 0: s('r1'), 1: s('r2'), 9: s('E', 'green', { intrinsic: 'ember' }), 17: s('r4') },
      hand: [s('r3'), s('d', 'blue'), s('h', 'blue'), s('j', 'blue')],
      bag: [s('k1', 'blue'), s('k2', 'red'), s('k3', 'green')],
    });
    state = ok(placeStone(state, 0, 2)).state;
    const offer = (state.memory.transmute ?? []).findIndex((entry) => entry.targets.includes(9));
    state = ok(transmuteStone(state, offer, 9)).state;
    // E would have burned out; The Rekindling put it on top of the bag instead, the hand being full.
    expect(state.memory.transmuted).toEqual([{ id: 'E', color: 'green' }]);
    expect(state.bag[0]).toMatchObject({ id: 'E', color: 'red' });
    // The first discard of the Measure draws E, and The Painter dyes it blue. The Measure is kept.
    state = { ...state, target: state.score, targetExact: String(state.score) };
    const dyed = ok(discardStone(state, state.hand.findIndex((stone) => stone.id === 'd')));
    expect(dyed.discard?.replacementId).toBe('E');
    expect(dyed.discard?.relics).toContain('painter');
    expect(dyed.state.phase).toBe('shop');
    expect(allStones(dyed.state).find((stone) => stone.id === 'E')?.color).toBe('blue');
  });
});

describe('The Veil reads the arriving face', () => {
  function locked(game: GameState, pos: number) {
    return editMeasure(game, m => ({ ...m, locked: [{ pos, color: 'green' }] }));
  }

  const turn = { ring: 0, direction: 1 as const };
  const step = { follow: 0, lead: 1, to: 2 };

  it.each(['wheel', 'procession', 'inversion'])('keeps the Veil during %s movement at a Color Lock', kind => {
    const game = table({
      hand: [s('held')], bag: [], board: { 0: s('wild', 'blue'), 1: s('lead') },
      relics: ['colorblind', 'revolving-door', 'the-procession', 'the-inverted-world'], wildColor: 'blue',
    });
    const to = kind === 'inversion' ? previewInvert(game).map[0] : 1;
    const state = locked(game, to);
    const preview = (g: GameState) => kind === 'wheel' ? previewWheel(g, turn)?.score ?? null
      : kind === 'procession' ? previewProcession(g, step) : previewInvert(g).score;
    expect(preview({ ...state, memory: { ...state.memory, wildColor: undefined } })).toBeNull();
    const score = preview(state);
    expect(score).not.toBeNull();
    const result = ok(kind === 'wheel' ? turnWheel(state, turn)
      : kind === 'procession' ? processionMove(state, step) : invertWorld(state));
    expect(result.score).toEqual(score);
    expect(result.state.board[to]?.id).toBe('wild');
  });

  it('accepts a borrowed wild face and checks the original color again on departure', () => {
    const game = table({
      hand: [s('played')], bag: [], board: { 0: s('source', 'blue') },
      relics: ['colorblind'], wildColor: 'blue',
    });
    const state = chooseCopy(grantEngraving(locked(game, 1), 1, 'doppelganger'), 0);
    expect(placementTargets(state, 0)).toContain(1);
    const placed = ok(placeStone(state, 0, 1)).state;
    expect(temporaryWilds(placed)).toContain('played');
    expect(moveStone(locked(placed, 2), 1, 2).reason).toBe('locked');
  });

  it('does not keep the hand color as a second wild face after copying', () => {
    const game = table({
      hand: [s('played', 'blue')], bag: [], board: { 0: s('a'), 2: s('b'), 4: s('source', 'green') },
      relics: ['colorblind'], wildColor: 'blue',
    });
    const state = chooseCopy(grantEngraving(game, 1, 'doppelganger'), 4);
    const preview = previewPlace(state, 0, 1);
    const result = ok(placeStone(state, 0, 1));
    expect(result.score).toEqual(preview);
    expect(result.score!.mills).toHaveLength(0);
    expect(result.state.completedMills).toEqual(standingLineColors(result.state).map(line => line.millId));
    const redLock = editMeasure(state, m => ({ ...m, locked: [{ pos: 1, color: 'red' }] }));
    expect(placeStone(redLock, 0, 1).reason).toBe('locked');
  });

  it('uses the next Measure’s Veil for a Living Board reservation and deal', () => {
    const game = table({
      hand: [s('third')], bag: [s('x'), s('y'), s('z')], board: { 0: s('a'), 1: s('b') },
      relics: ['the-living-board', 'colorblind'], wildColor: 'green',
    });
    const shop = chooseLiving(placeStone(setTarget(game, 1), 0, 2).state, 0);
    expect(shop.living?.chosen).toBe(0);
    shop.bag = shop.bag.map(stone => stone.id === 'a' ? { ...stone, color: 'blue' } : stone);
    shop.reserved = ['a'];
    shop.challenge.upcoming = { ...locked(game, 0).challenge.measure!, round: 2 };
    expect(openingReserved(shop)).toEqual([]);
    const next = leaveShop(shop);
    expect(next.memory.wildColor).toBe('blue');
    expect(next.board[0]?.id).toBe('a');
    expect(next.completedMills).toContain(0);
  });
});
