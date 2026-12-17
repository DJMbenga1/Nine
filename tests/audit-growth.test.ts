import { describe, expect, it } from 'vitest';
import { boardOf, completeMillIds } from '../src/game/board';
import {
  allStones, createRun, editMeasure, handSize, moveStone, placeStone, previewPlace, sacrificeStone,
} from '../src/game/game';
import type { GameState, RelicId, Stone } from '../src/game/types';
import { asOrdinary, stone } from './helpers';

/** A plain Attempt on the classic board: no keepsake, no Omens, ordinary stones, a target out of reach. */
function run(...relics: RelicId[]): GameState {
  const state = asOrdinary(createRun(101, { keepsakes: false, challenges: false }));
  return { ...state, relics, relicsAcquired: relics, auspices: [], target: 99999, targetExact: '99999', actions: 20 };
}

/** Lay these stones on the board by point. */
function lay(state: GameState, board: Record<number, Stone>): GameState {
  const next = { ...state, board: state.board.slice() };
  for (const [pos, entry] of Object.entries(board)) next.board[Number(pos)] = entry;
  return { ...next, completedMills: completeMillIds(next.board, next.engravings, boardOf(next.boardId)) };
}

function red(state: GameState, ...slots: number[]): GameState {
  const hand = state.hand.slice();
  for (const slot of slots) hand[slot] = { ...hand[slot], color: 'red' };
  return { ...state, hand };
}

describe('Bellows and The Furnace answer only an Ember that burns out', () => {
  it('Bellows ignores an Ember beside a shattering stone', () => {
    const state = red(lay(run('bellows'), {
      0: stone({ id: 'r0' }),
      1: stone({ id: 'r1', type: 'unstable' }),
      // Beside the Unstable stone, in no mill.
      9: stone({ id: 'emb', color: 'blue', intrinsic: 'ember', baseValue: 40 }),
    }), 0);
    const result = placeStone(state, 0, 2);
    expect(result.score?.shattered).toEqual(['r1']);
    expect(result.score?.removed).toEqual(['r1']);
    expect(result.state.board[9]?.id).toBe('emb');
    expect(result.score?.burnt).toBeUndefined();
    expect(result.state.relicGrowth?.bellows ?? 0).toBe(0);
  });

  it('Bellows still counts an Ember that scored and burned, when Unstable spares it', () => {
    const state = red(lay(run('bellows'), {
      0: stone({ id: 'emb', intrinsic: 'ember', baseValue: 40 }),
      1: stone({ id: 'r1', type: 'unstable' }),
    }), 0);
    const result = placeStone(state, 0, 2);
    expect(result.score?.shattered).not.toContain('emb');
    expect(result.score?.burnt).toEqual(['emb']);
    expect(result.state.relicGrowth?.bellows).toBe(12);
  });

  it('The Furnace shares nothing of a silenced Ember an Eclipse takes in', () => {
    const base = lay(run('furnace'), {
      1: stone({ id: 'emb', intrinsic: 'ember', baseValue: 40 }),
      2: stone({ id: 'plain', baseValue: 20 }),
    });
    const hand = base.hand.slice();
    hand[0] = { ...hand[0], id: 'ecl', color: 'red', intrinsic: 'eclipse', baseValue: 10 };
    const state = editMeasure({ ...base, hand }, (m) => ({ ...m, omens: ['pale-stone'], pale: 'ember' }));
    const preview = previewPlace(state, 0, 0);
    const result = placeStone(state, 0, 0);
    expect(result.score).toEqual(preview);
    expect(result.score?.absorbed?.slice().sort()).toEqual(['emb', 'plain']);
    expect(result.score?.rubyGains.filter((gain) => gain.label === 'The Furnace')).toEqual([]);
    // The Eclipse's own gain stands: three quarters of 40 and 20.
    expect(result.score?.rubyGains).toContainEqual({ stoneId: 'ecl', amount: 45, label: 'Eclipse' });
  });
});

describe('An Eclipse and The Rekindling', () => {
  function eclipseLine(...relics: RelicId[]): GameState {
    const base = lay(run(...relics), {
      1: stone({ id: 'emb', intrinsic: 'ember', baseValue: 40 }),
      2: stone({ id: 'plain', baseValue: 20 }),
    });
    const hand = base.hand.slice();
    hand[0] = { ...hand[0], id: 'ecl', color: 'red', intrinsic: 'eclipse', baseValue: 10 };
    return { ...base, hand };
  }

  it('gains nothing from an Ember sent back to the hand', () => {
    const state = eclipseLine('second-life');
    const preview = previewPlace(state, 0, 0);
    const result = placeStone(state, 0, 0);
    expect(result.score).toEqual(preview);
    expect(result.score?.returned).toEqual(['emb']);
    expect(result.score?.removed).toEqual(['plain']);
    expect(result.score?.rubyGains.filter((gain) => gain.label === 'Eclipse')).toEqual([{ stoneId: 'ecl', amount: 15, label: 'Eclipse' }]);
    expect(allStones(result.state).find((entry) => entry.id === 'ecl')?.baseValue).toBe(25);
    // The hand is full, so the Ember waits on top of the bag.
    expect(result.state.bag[0]?.id).toBe('emb');
  });

  it('still gains three quarters of both stones without it', () => {
    const result = placeStone(eclipseLine(), 0, 0);
    expect(result.score?.rubyGains.filter((gain) => gain.label === 'Eclipse')).toEqual([{ stoneId: 'ecl', amount: 45, label: 'Eclipse' }]);
  });
});

describe('A Seed grows only a stone', () => {
  it('waits through a line completed over a Phantom\'s ghost, then grows the stone that stands there', () => {
    let state: GameState = red({
      ...lay(run(), {
        0: stone({ id: 'r0' }),
        1: stone({ id: 'ph', intrinsic: 'phantom', rarity: 'legendary' }),
      }),
      auspices: [{ pos: 1, kind: 'seed' }],
    }, 0, 1);
    // The Phantom slides away without forming a mill and leaves its ghost on the Seed.
    const slid = moveStone(state, 1, 9);
    expect(slid.ok).toBe(true);
    expect(slid.state.board[1]?.spectral).toBe(true);
    state = slid.state;
    const ghostly = placeStone(state, 0, 2);
    expect(ghostly.score?.mills.map((mill) => mill.millId)).toEqual([0]);
    expect(ghostly.score?.boons).toEqual([]);
    expect(ghostly.score?.rubyGains.some((gain) => gain.label === 'Seed')).toBe(false);
    expect(ghostly.state.auspices).toEqual([{ pos: 1, kind: 'seed' }]);
    // The ghost has faded. A real stone completing the line through the point takes the +15.
    expect(ghostly.state.board[1]).toBeNull();
    const placed = ghostly.state.hand[1];
    expect(placed.color).toBe('red');
    const real = placeStone(ghostly.state, 1, 1);
    expect(real.score?.boons).toMatchObject([{ kind: 'seed', growth: 15, stoneId: placed.id }]);
    expect(allStones(real.state).find((entry) => entry.id === placed.id)?.baseValue).toBe(placed.baseValue + 15);
    expect(real.state.auspices?.[0]?.spent).toBe(true);
  });
});

describe('The Phoenix after The Sacrificial Altar', () => {
  function altar(hand: Stone[]): GameState {
    return {
      ...lay(run('the-sacrificial-altar', 'the-phoenix'), {
        0: stone({ id: 'm0' }), 1: stone({ id: 'm1' }), 2: stone({ id: 'm2' }),
      }),
      hand,
      bag: [],
      discard: [],
      ashes: [],
    };
  }

  it('refills a full hand from the bag it fills', () => {
    const size = handSize(run());
    const hand = Array.from({ length: size }, (_, i) => stone({ id: `h${i}`, color: i === 0 ? 'red' : 'blue' }));
    const result = sacrificeStone(altar(hand), 0, 0);
    expect(result.ok).toBe(true);
    expect(result.phoenix).toEqual({ returned: ['h0'], amount: 5 });
    expect(result.state.hand).toHaveLength(size);
    expect(result.state.hand.find((entry) => entry.id === 'h0')?.baseValue).toBe(15);
    expect(result.state.bag).toEqual([]);
    expect(result.state.discard).toEqual([]);
  });

  it('never strands the only stone of the hand in the bag', () => {
    const result = sacrificeStone(altar([stone({ id: 'h0' })]), 0, 0);
    expect(result.ok).toBe(true);
    expect(result.phoenix?.returned).toEqual(['h0']);
    expect(result.state.hand.map((entry) => entry.id)).toEqual(['h0']);
    expect(result.state.bag).toEqual([]);
    expect(result.state.phase).toBe('playing');
  });
});
