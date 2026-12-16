import { describe, expect, it } from 'vitest';
import { boardOf, completeMillIds } from '../src/game/board';
import { RELIC_IDS } from '../src/game/defs';
import {
  allStones,
  buyService,
  createRun,
  discardStone,
  drawKeepsake,
  grantEngraving,
  grantRelic,
  leaveShop,
  moveStone,
  placeStone,
  previewMove,
  previewPlace,
  restartRound,
  setTarget,
  upgradeStone,
} from '../src/game/game';
import type { ActionScore, BoardId, Color, GameState, IntrinsicId, RelicId } from '../src/game/types';
import { asOrdinary, stone } from './helpers';

const { readdirSync, readFileSync } = await import('node:fs' as string);

/**
 * The relics no other test named: one focused case each, for the number and the condition printed
 * on it, and the case where the condition fails.
 */

/** A plain Attempt: no keepsake, no Omens, no instrument, ordinary stones, a target out of reach. */
function run(relics: RelicId[] = [], board: BoardId = 'classic'): GameState {
  const state = asOrdinary(createRun(101, { board, keepsakes: false, challenges: false }));
  return { ...state, instrumentId: null as unknown as GameState['instrumentId'], relics, relicsAcquired: relics, auspices: [], target: 99999, targetExact: '99999', actions: 20 };
}

type Spec = Color | { color: Color; intrinsic?: IntrinsicId };

/**
 * Lay new stones on the board by point, and make the hand exactly the colors given, dyed from the
 * stones already held and then the bag. The rest stay in the bag, so no stone owned is lost. The new
 * stones' ids name the Measure, so a later Measure's stones never share an id with those banked.
 */
function lay(state: GameState, board: Record<number, Spec>, hand: Spec[] = []): GameState {
  const next = { ...state, board: state.board.slice() };
  for (const [pos, spec] of Object.entries(board)) {
    const { color, intrinsic } = typeof spec === 'string' ? { color: spec, intrinsic: undefined } : spec;
    next.board[Number(pos)] = stone({ id: `m${state.round}b${pos}`, color, ...(intrinsic ? { intrinsic } : {}) });
  }
  const pool = [...state.hand, ...state.bag];
  next.hand = hand.map((spec, index) => {
    const { color, intrinsic } = typeof spec === 'string' ? { color: spec, intrinsic: undefined } : spec;
    return { ...pool[index], color, ...(intrinsic ? { intrinsic } : {}) };
  });
  next.bag = pool.slice(hand.length);
  return { ...next, completedMills: completeMillIds(next.board, next.engravings, boardOf(next.boardId)) };
}

/** What one relic adds as a flat bonus to a mill of the action. */
function flat(score: ActionScore | null | undefined, relic: RelicId, mill = 0): number {
  return (score?.mills[mill]?.flats ?? []).filter((entry) => entry.relic === relic).reduce((sum, entry) => sum + entry.amount, 0);
}

/** The factor one relic multiplies a mill of the action by, or 1. */
function factor(score: ActionScore | null | undefined, relic: RelicId, mill = 0): number {
  return (score?.mills[mill]?.multipliers ?? []).filter((entry) => entry.relic === relic).reduce((product, entry) => product * entry.factor, 1);
}

/** The money one relic pays in the action, or in a discard's outcome. */
function paid(score: Pick<ActionScore, 'money'> | null | undefined, relic: RelicId): number {
  return (score?.money ?? []).filter((entry) => entry.relic === relic).reduce((sum, entry) => sum + entry.amount, 0);
}

/** The same state without its relics. */
function bare(state: GameState): GameState {
  return { ...state, relics: [], relicsAcquired: [] };
}

/** The hand index of a stone, by id. */
function held(state: GameState, id: string): number {
  return state.hand.findIndex((entry) => entry.id === id);
}

/** A Workshop visit after Measure 1, reached by clearing it. */
function workshop(state: GameState): GameState {
  const shop = setTarget(state, 0);
  expect(shop.phase).toBe('shop');
  return shop;
}

describe('flat bonuses on a direct mill', () => {
  it('Bookends: +45 when the two ends share a nature and the middle has another', () => {
    const plainEnds = lay(run(['bookends']), { 0: 'red', 2: 'red' }, [{ color: 'red', intrinsic: 'gold' }]);
    const score = placeStone(plainEnds, 0, 1).score;
    expect(flat(score, 'bookends')).toBe(45);
    expect(score?.points).toBe(placeStone(bare(plainEnds), 0, 1).score!.points + 45);
    // Any shared nature: two Gold ends round a plain middle.
    expect(flat(previewPlace(lay(run(['bookends']), { 0: { color: 'red', intrinsic: 'gold' }, 2: { color: 'red', intrinsic: 'gold' } }, ['red']), 0, 1), 'bookends')).toBe(45);
    // Three of one nature, or ends that differ, gain nothing.
    expect(flat(previewPlace(lay(run(['bookends']), { 0: 'red', 2: 'red' }, ['red']), 0, 1), 'bookends')).toBe(0);
    expect(flat(previewPlace(lay(run(['bookends']), { 0: { color: 'red', intrinsic: 'gold' }, 2: 'red' }, [{ color: 'red', intrinsic: 'ember' }]), 0, 1), 'bookends')).toBe(0);
  });

  it('Crossroads: +35 for the first four-way junction, +10 per additional junction', () => {
    // Point 9 meets four grooves; 8 and 10 meet two.
    const one = lay(run(['crossroads']), { 8: 'red', 10: 'red' }, ['red']);
    const score = placeStone(one, 0, 9).score;
    expect(flat(score, 'crossroads')).toBe(35);
    expect(score?.points).toBe(placeStone(bare(one), 0, 9).score!.points + 35);
    // No point of the outer side meets four.
    expect(flat(previewPlace(lay(run(['crossroads']), { 0: 'red', 2: 'red' }, ['red']), 0, 1), 'crossroads')).toBe(0);
    // On the Weaver's board a middle-ring side meets four at all three points.
    const weaver = boardOf('weaver');
    const line = weaver.mills.find((mill) => mill.every((pos) => weaver.neighbors[pos].length === 4))!;
    const three = lay(run(['crossroads'], 'weaver'), { [line[0]]: 'red', [line[2]]: 'red' }, ['red']);
    expect(flat(previewPlace(three, 0, line[1]), 'crossroads')).toBe(55);
  });

  it('The Spindle: +80 for a mill that crosses all three rings', () => {
    const across = lay(run(['spindle']), { 1: 'red', 17: 'red' }, ['red']);
    const score = placeStone(across, 0, 9).score;
    expect(score?.mills[0].millId).toBe(12);
    expect(flat(score, 'spindle')).toBe(80);
    expect(score?.points).toBe(placeStone(bare(across), 0, 9).score!.points + 80);
    // The same middle point, along one ring.
    expect(flat(previewPlace(lay(run(['spindle']), { 8: 'red', 10: 'red' }, ['red']), 0, 9), 'spindle')).toBe(0);
  });

  it('Steady Hand: +45 for a placement when the previous scoring action was a placement', () => {
    let state = lay(run(['steady-hand']), { 0: 'red', 2: 'red', 4: 'blue', 6: 'blue', 20: 'green' }, ['red', 'blue']);
    const [red, blue] = state.hand.map((entry) => entry.id);
    // The first scoring action of the Measure has no placement before it.
    const first = placeStone(state, held(state, red), 1);
    expect(flat(first.score, 'steady-hand')).toBe(0);
    state = first.state;
    // A slide that scores nothing between them is no scoring action, and changes nothing.
    const idle = moveStone(state, 20, 21);
    expect(idle.ok).toBe(true);
    expect(idle.score?.mills ?? []).toHaveLength(0);
    state = idle.state;
    const second = placeStone(state, held(state, blue), 5);
    expect(second.score?.mills).toHaveLength(1);
    expect(flat(second.score, 'steady-hand')).toBe(45);
    expect(second.score?.points).toBe(placeStone(bare(state), held(state, blue), 5).score!.points + 45);
    // A scoring slide is no placement, even straight after a scoring placement, and a placement
    // after a scoring slide gains nothing.
    const placed = placeStone(lay(run(['steady-hand']), { 0: 'red', 2: 'red', 9: 'red', 4: 'blue', 6: 'blue' }, ['blue']), 0, 5);
    expect(placed.score?.mills).toHaveLength(1);
    const slid = moveStone(placed.state, 9, 1);
    expect(slid.score?.mills).toHaveLength(1);
    expect(flat(slid.score, 'steady-hand')).toBe(0);
    let after = { ...slid.state, board: slid.state.board.slice() };
    after.board[12] = stone({ id: 'x12', color: 'green' });
    after.board[14] = stone({ id: 'x14', color: 'green' });
    after = { ...after, hand: [{ ...after.hand[0], color: 'green' }, ...after.hand.slice(1)] };
    const placedAfter = previewPlace(after, 0, 13);
    expect(placedAfter?.mills).toHaveLength(1);
    expect(flat(placedAfter, 'steady-hand')).toBe(0);
  });

  it('Empty Sleeve: +50 when no stone left in the hand has the mill\'s color', () => {
    const empty = lay(run(['empty-sleeve']), { 0: 'red', 2: 'red' }, ['red', 'blue', 'green']);
    const score = placeStone(empty, 0, 1).score;
    expect(flat(score, 'empty-sleeve')).toBe(50);
    expect(score?.points).toBe(placeStone(bare(empty), 0, 1).score!.points + 50);
    // The stone just played is not left in the hand; another red is.
    expect(flat(previewPlace(lay(run(['empty-sleeve']), { 0: 'red', 2: 'red' }, ['red', 'red', 'blue']), 0, 1), 'empty-sleeve')).toBe(0);
  });

  it('Three Pockets: +65 while the hand left holds red, blue and green', () => {
    const full = lay(run(['three-pockets']), { 0: 'red', 2: 'red' }, ['red', 'red', 'blue', 'green']);
    const score = placeStone(full, 0, 1).score;
    expect(flat(score, 'three-pockets')).toBe(65);
    expect(score?.points).toBe(placeStone(bare(full), 0, 1).score!.points + 65);
    // The red that was played no longer counts toward the three, and any color missing is enough.
    expect(flat(previewPlace(lay(run(['three-pockets']), { 0: 'red', 2: 'red' }, ['red', 'blue', 'green', 'blue']), 0, 1), 'three-pockets')).toBe(0);
    expect(flat(previewPlace(lay(run(['three-pockets']), { 0: 'red', 2: 'red' }, ['red', 'red', 'green', 'green']), 0, 1), 'three-pockets')).toBe(0);
    expect(flat(previewPlace(lay(run(['three-pockets']), { 0: 'red', 2: 'red' }, ['red', 'red', 'blue', 'blue']), 0, 1), 'three-pockets')).toBe(0);
  });

  it('Scarlet, Indigo and Jade Wax: +35 for each stone of the next color left in the hand', () => {
    const cases: [RelicId, Color, Color, Color][] = [
      ['scarlet-seal', 'red', 'blue', 'green'],
      ['indigo-seal', 'blue', 'green', 'red'],
      ['jade-seal', 'green', 'red', 'blue'],
    ];
    for (const [relic, mill, wanted, other] of cases) {
      const state = lay(run([relic]), { 0: mill, 2: mill }, [mill, wanted, wanted, other]);
      const score = placeStone(state, 0, 1).score;
      expect(flat(score, relic)).toBe(70);
      expect(score?.points).toBe(placeStone(bare(state), 0, 1).score!.points + 70);
      expect(flat(previewPlace(lay(run([relic]), { 0: mill, 2: mill }, [mill, wanted, wanted, wanted]), 0, 1), relic)).toBe(105);
      // None of that color left, or a mill of either other color: nothing.
      expect(flat(previewPlace(lay(run([relic]), { 0: mill, 2: mill }, [mill, other, other, mill]), 0, 1), relic)).toBe(0);
      for (const elsewhere of [wanted, other]) {
        const line = previewPlace(lay(run([relic]), { 0: elsewhere, 2: elsewhere }, [elsewhere, wanted, wanted, wanted]), 0, 1);
        expect(line?.mills).toHaveLength(1);
        expect(flat(line, relic)).toBe(0);
      }
    }
  });

  it('Mortar: +20 for each stone next to the middle point, the two ends included', () => {
    // Point 1 neighbors 0, 2 and 9.
    const ends = lay(run(['mortar']), { 0: 'red', 2: 'red' }, ['red']);
    const score = placeStone(ends, 0, 1).score;
    expect(flat(score, 'mortar')).toBe(40);
    expect(score?.points).toBe(placeStone(bare(ends), 0, 1).score!.points + 40);
    expect(flat(previewPlace(lay(run(['mortar']), { 0: 'red', 2: 'red', 9: 'blue' }, ['red']), 0, 1), 'mortar')).toBe(60);
    // Point 9 neighbors 1, 8, 10 and 17; a stone two points away does not count.
    expect(flat(previewPlace(lay(run(['mortar']), { 1: 'red', 17: 'red', 8: 'blue', 10: 'green', 16: 'blue' }, ['red']), 0, 9), 'mortar')).toBe(80);
  });

  it('Low Tide: +65 while exactly one other mill is standing', () => {
    const one = lay(run(['low-tide']), { 0: 'red', 2: 'red', 8: 'blue', 9: 'blue', 10: 'blue' }, ['red']);
    expect(one.completedMills).toEqual([4]);
    const score = placeStone(one, 0, 1).score;
    expect(flat(score, 'low-tide')).toBe(65);
    expect(score?.points).toBe(placeStone(bare(one), 0, 1).score!.points + 65);
    // None standing, or two.
    expect(flat(previewPlace(lay(run(['low-tide']), { 0: 'red', 2: 'red' }, ['red']), 0, 1), 'low-tide')).toBe(0);
    const two = lay(run(['low-tide']), { 0: 'red', 2: 'red', 8: 'blue', 9: 'blue', 10: 'blue', 16: 'green', 17: 'green', 18: 'green' }, ['red']);
    expect(two.completedMills).toHaveLength(2);
    expect(flat(previewPlace(two, 0, 1), 'low-tide')).toBe(0);
    // Two mills formed together with none before: each is the other's one other mill.
    const pair = previewPlace(lay(run(['low-tide']), { 0: 'red', 2: 'red', 9: 'red', 17: 'red' }, ['red']), 0, 1);
    expect(pair?.mills).toHaveLength(2);
    expect([flat(pair, 'low-tide', 0), flat(pair, 'low-tide', 1)]).toEqual([65, 65]);
  });

  it('The Beggar\'s Bowl: +55 while the purse holds $3 or less', () => {
    const state = lay(run(['penny-pincher']), { 0: 'red', 2: 'red' }, ['red']);
    const score = placeStone({ ...state, money: 3 }, 0, 1).score;
    expect(flat(score, 'penny-pincher')).toBe(55);
    expect(score?.points).toBe(placeStone(bare({ ...state, money: 3 }), 0, 1).score!.points + 55);
    expect(flat(previewPlace({ ...state, money: 0 }, 0, 1), 'penny-pincher')).toBe(55);
    expect(flat(previewPlace({ ...state, money: 4 }, 0, 1), 'penny-pincher')).toBe(0);
  });

  it('Sundial: +25 for each engraved point on the board, in the first scoring action of each Measure only', () => {
    // Two engraved points away from the mill; two marks on one point count it once.
    let state = lay(run(['sundial']), { 0: 'red', 2: 'red', 4: 'blue', 6: 'blue' }, ['red', 'blue']);
    state = grantEngraving(grantEngraving(grantEngraving(state, 20, 'empowered'), 22, 'empowered'), 22, 'gilded');
    const first = placeStone(state, 0, 1);
    expect(flat(first.score, 'sundial')).toBe(50);
    expect(first.score?.points).toBe(placeStone(bare(state), 0, 1).score!.points + 50);
    // The second scoring action of the Measure gains nothing.
    const later = first.state;
    const second = previewPlace(later, held(later, state.hand[1].id), 5);
    expect(second?.mills).toHaveLength(1);
    expect(flat(second, 'sundial')).toBe(0);
    // Each Measure: the first scoring action of the next Measure gains it again.
    const measure2 = lay(leaveShop(workshop(later)), { 0: 'red', 2: 'red' }, ['red']);
    expect(measure2.round).toBe(2);
    expect(flat(placeStone(measure2, 0, 1).score, 'sundial')).toBe(50);
    // No engraving, no bonus.
    expect(flat(previewPlace(lay(run(['sundial']), { 0: 'red', 2: 'red' }, ['red']), 0, 1), 'sundial')).toBe(0);
  });
});

describe('multipliers on a direct mill', () => {
  it('The Architect: ×4 when all three points are engraved, ×2 with two, nothing with one', () => {
    const base = lay(run(['architect']), { 0: 'red', 2: 'red' }, ['red']);
    const engraved = (state: GameState, points: number[]) => points.reduce((next, pos) => grantEngraving(next, pos, 'empowered'), state);
    for (const [points, expected] of [[[0, 1, 2], 4], [[0, 2], 2], [[1], 1]] as const) {
      const state = engraved(base, [...points]);
      const score = placeStone(state, 0, 1).score;
      expect(factor(score, 'architect')).toBe(expected);
      expect(score?.points).toBe(placeStone(bare(state), 0, 1).score!.points * expected);
    }
    // Engraved points off the line do not count.
    expect(factor(previewPlace(engraved(base, [0, 3, 4]), 0, 1), 'architect')).toBe(1);
  });

  it('Crowley\'s Wager: with an empty purse, the first scoring action of each Measure scores ×2 and pays $5', () => {
    const state = lay(run(['double-or-nothing']), { 0: 'red', 2: 'red', 4: 'blue', 6: 'blue' }, ['red', 'blue']);
    const blue = state.hand[1].id;
    const first = placeStone({ ...state, money: 0 }, 0, 1);
    expect(factor(first.score, 'double-or-nothing')).toBe(2);
    expect(first.score?.points).toBe(placeStone(bare({ ...state, money: 0 }), 0, 1).score!.points * 2);
    expect(paid(first.score, 'double-or-nothing')).toBe(5);
    expect(first.state.money).toBe(5);
    // The second scoring action, though the purse is emptied again, wagers nothing.
    const second = previewPlace({ ...first.state, money: 0 }, held(first.state, blue), 5);
    expect(second?.mills).toHaveLength(1);
    expect(factor(second, 'double-or-nothing')).toBe(1);
    expect(paid(second, 'double-or-nothing')).toBe(0);
    // A single dollar in the purse: nothing.
    const rich = placeStone({ ...state, money: 1 }, 0, 1);
    expect(factor(rich.score, 'double-or-nothing')).toBe(1);
    expect(paid(rich.score, 'double-or-nothing')).toBe(0);
    expect(rich.state.money).toBe(1);
    // Each Measure: with the purse empty again, the next Measure's first scoring action wagers again.
    const measure2 = lay(leaveShop(workshop(first.state)), { 0: 'red', 2: 'red' }, ['red']);
    expect(measure2.round).toBe(2);
    const again = placeStone({ ...measure2, money: 0 }, 0, 1);
    expect(factor(again.score, 'double-or-nothing')).toBe(2);
    expect(paid(again.score, 'double-or-nothing')).toBe(5);
  });
});

describe('money from actions', () => {
  it('The Courier: $1 for each direct mill formed by a move, none for a placement', () => {
    const slide = lay(run(['courier']), { 0: 'red', 2: 'red', 9: 'red' }, ['red']);
    const moved = moveStone(slide, 9, 1);
    expect(moved.score?.mills).toHaveLength(1);
    expect(paid(moved.score, 'courier')).toBe(1);
    expect(moved.state.money).toBe(slide.money + 1);
    expect(paid(previewMove(slide, 9, 1), 'courier')).toBe(1);
    // A swap that forms two mills at once pays for each.
    const swap = lay(run(['courier']), {
      0: { color: 'red', intrinsic: 'trickster' }, 1: 'blue', 6: 'blue', 7: 'blue', 9: 'red', 17: 'red',
    });
    const both = moveStone(swap, 0, 1);
    expect(both.score?.mills).toHaveLength(2);
    expect(paid(both.score, 'courier')).toBe(2);
    // A placement forms the same mill for nothing, and a slide that forms none pays nothing.
    const placed = lay(run(['courier']), { 0: 'red', 2: 'red' }, ['red']);
    expect(paid(placeStone(placed, 0, 1).score, 'courier')).toBe(0);
    expect(placeStone(placed, 0, 1).state.money).toBe(placed.money);
    expect(paid(moveStone(slide, 9, 10).score, 'courier')).toBe(0);
  });

  it('Tollbook: $2 when a scoring action uses an Auspice, once however many it uses', () => {
    const state = lay(run(['tollbook']), { 0: 'red', 2: 'red' }, ['red']);
    const lamp = placeStone({ ...state, auspices: [{ pos: 1, kind: 'lamp' }] }, 0, 1);
    expect(lamp.score?.boons).toHaveLength(1);
    expect(paid(lamp.score, 'tollbook')).toBe(2);
    expect(lamp.state.money).toBe(placeStone(bare({ ...state, auspices: [{ pos: 1, kind: 'lamp' }] }), 0, 1).state.money + 2);
    const pair = previewPlace({ ...state, auspices: [{ pos: 0, kind: 'lamp' }, { pos: 2, kind: 'lamp' }] }, 0, 1);
    expect(pair?.boons).toHaveLength(2);
    expect(paid(pair, 'tollbook')).toBe(2);
    // An Auspice off the line is not used.
    const off = previewPlace({ ...state, auspices: [{ pos: 13, kind: 'lamp' }] }, 0, 1);
    expect(off?.mills).toHaveLength(1);
    expect(paid(off, 'tollbook')).toBe(0);
  });

  it('The Tinker\'s Filings: $2 for discarding an inscribed stone, none for a plain one', () => {
    const state = run(['scrap-metal']);
    const inscribed = upgradeStone(state, state.hand[0].id, 'golden');
    const filed = discardStone(inscribed, 0);
    expect(filed.ok).toBe(true);
    expect(paid(filed.discard, 'scrap-metal')).toBe(2);
    expect(filed.state.money).toBe(discardStone(bare(inscribed), 0).state.money + 2);
    const plain = discardStone(state, 0);
    expect(plain.ok).toBe(true);
    expect(paid(plain.discard, 'scrap-metal')).toBe(0);
    expect(plain.state.money).toBe(state.money);
  });
});

describe('the Workshop and the start of a Measure', () => {
  it('Pocket Watch: one extra action at the start of a Measure while the purse holds $5 or less', () => {
    const shop = workshop(run(['pocket-watch']));
    for (const [money, extra] of [[0, 1], [5, 1], [6, 0]] as const) {
      const next = leaveShop({ ...shop, money });
      expect(next.phase).toBe('playing');
      expect(next.actions).toBe(leaveShop(bare({ ...shop, money })).actions + extra);
    }
  });

  it('Borrowed Time: odd Measures begin with 4 extra actions, even Measures with 2 fewer', () => {
    const shop = workshop(run(['borrowed-time']));
    const second = leaveShop(shop);
    expect(second.round).toBe(2);
    expect(second.actions).toBe(leaveShop(bare(shop)).actions - 2);
    const again = workshop(second);
    const third = leaveShop(again);
    expect(third.round).toBe(3);
    expect(third.actions).toBe(leaveShop(bare(again)).actions + 4);
    // The first Measure is odd: as a keepsake it opens the Attempt with 4 more.
    let seed = 0;
    while (drawKeepsake(seed) !== 'borrowed-time' && seed < 5000) seed++;
    const kept = createRun(seed, { challenges: false });
    expect(kept.relics).toEqual(['borrowed-time']);
    expect(kept.actions).toBe(createRun(seed, { keepsakes: false, challenges: false }).actions + 4);
  });

  it('The Morning Token carries unused actions once, capped at two even on a replay', () => {
    for (const [left, extra] of [[0, 0], [1, 1], [2, 2], [3, 2], [7, 2]] as const) {
      const shop = workshop({ ...run(['rain-check']), actions: left });
      expect(shop.actions).toBe(left);
      const next = leaveShop(shop);
      expect(next.actions).toBe(leaveShop(bare(shop)).actions + extra);
      expect(restartRound({ ...next, actions: 0 }).actions).toBe(next.actions);
    }
  });

  it('The Returned Tithe grants no exit money for Workshop spending', () => {
    const stocked = (state: GameState): GameState => ({
      ...state,
      money: 30,
      shop: { ...state.shop!, services: [{ id: 'polish', sold: false }, { id: 'carve', sold: false }, { id: 'dye', sold: false }] },
    });
    const shop = stocked(workshop(run(['tax-rebate'])));
    const target = shop.bag[0].id;
    // Polish and carve: $3 and $3.
    const six = buyService(buyService(shop, 0, target, null).state, 1, null, 'green').state;
    expect(six.memory.spent).toBe(6);
    expect(leaveShop(six).money).toBe(six.money);
    expect(leaveShop(bare(six)).money).toBe(six.money);
    // One visit: the next visit, which spends nothing, earns nothing.
    const next = workshop(leaveShop(six));
    expect(next.memory.spent).toBe(0);
    expect(leaveShop(next).money).toBe(next.money);
    // A dye alone is $5.
    const five = buyService(shop, 2, shop.bag.find((entry) => entry.color !== 'blue')!.id, 'blue').state;
    expect(five.memory.spent).toBe(5);
    expect(leaveShop(five).money).toBe(five.money);
  });

  it('The Undertome: culling a stone with a nature gives that nature to a plain Stone in the bag', () => {
    const shop = workshop(run(['undertome']));
    const gold = { ...shop.bag[0], intrinsic: 'gold' as const, rarity: 'uncommon' as const };
    const state: GameState = { ...shop, money: 30, bag: [gold, ...shop.bag.slice(1)], shop: { ...shop.shop!, services: [{ id: 'cull', sold: false }] } };
    const golds = (next: GameState) => allStones(next).filter((entry) => entry.intrinsic === 'gold');
    const culled = buyService(state, 0, gold.id, null);
    expect(culled.ok).toBe(true);
    expect(allStones(culled.state)).toHaveLength(allStones(state).length - 1);
    expect(golds(culled.state)).toHaveLength(1);
    expect(golds(culled.state)[0].id).not.toBe(gold.id);
    expect(golds(buyService(bare(state), 0, gold.id, null).state)).toHaveLength(0);
    // A plain Stone culled passes nothing on.
    const plain = buyService(state, 0, state.bag[1].id, null);
    expect(plain.ok).toBe(true);
    expect(golds(plain.state).map((entry) => entry.id)).toEqual([gold.id]);
    expect(allStones(plain.state).filter((entry) => (entry.intrinsic ?? 'stone') !== 'stone')).toHaveLength(1);
    // With no plain Stone left in the bag, the nature is lost.
    const rare = { ...state, bag: state.bag.map((entry, index) => (index === 0 ? entry : { ...entry, intrinsic: 'ember' as const })) };
    expect(golds(buyService(rare, 0, gold.id, null).state)).toHaveLength(0);
  });
});

describe('a legendary that keeps time', () => {
  it('Timekeeper turns the weakest plain Stone Eternal when it is gained', () => {
    const state = run();
    const weakest = state.bag[3].id;
    // A weaker stone that is not plain is passed over.
    const ember = state.bag[4].id;
    const weighed = {
      ...state,
      bag: state.bag.map((entry) => (entry.id === weakest ? { ...entry, baseValue: 5 } : entry.id === ember ? { ...entry, baseValue: 1, intrinsic: 'ember' as const } : entry)),
    };
    const gained = grantRelic(weighed, 'timekeeper');
    const eternal = allStones(gained).filter((entry) => entry.intrinsic === 'eternal');
    expect(eternal.map((entry) => entry.id)).toEqual([weakest]);
    expect(allStones(gained).find((entry) => entry.id === ember)?.intrinsic).toBe('ember');
    expect(allStones(gained)).toHaveLength(allStones(state).length);
  });

  it('Timekeeper: each direct mill with an Eternal adds +25 to every later direct mill', () => {
    let state = lay(run(['timekeeper']), { 0: 'red', 2: 'red', 4: 'blue', 6: 'blue', 8: 'green', 10: 'green' }, [{ color: 'red', intrinsic: 'eternal' }, 'blue', 'green']);
    const blue = state.hand[1].id;
    const first = placeStone(state, 0, 1);
    // The mill that holds the Eternal gains nothing itself.
    expect(flat(first.score, 'timekeeper')).toBe(0);
    expect(first.state.relicGrowth?.timekeeper).toBe(25);
    state = first.state;
    // A later mill without an Eternal gains +25 and adds nothing.
    const second = placeStone(state, held(state, blue), 5);
    expect(flat(second.score, 'timekeeper')).toBe(25);
    expect(second.state.relicGrowth?.timekeeper).toBe(25);
    // For the rest of the Attempt: the growth is still there in the next Measure.
    const next = leaveShop(workshop(second.state));
    expect(next.relicGrowth?.timekeeper).toBe(25);
    // Two lines through one Eternal are two mills with an Eternal in them: +50.
    const twice = placeStone(lay(run(['timekeeper']), { 0: 'red', 2: 'red', 9: 'red', 17: 'red' }, [{ color: 'red', intrinsic: 'eternal' }]), 0, 1);
    expect(twice.score?.mills).toHaveLength(2);
    expect(twice.state.relicGrowth?.timekeeper).toBe(50);
  });
});

describe('every relic is named by a test', () => {
  it('quotes each relic id in some test file', () => {
    const dir = new URL('.', import.meta.url);
    const text = readdirSync(dir)
      .filter((name: string) => name.endsWith('.ts'))
      .map((name: string) => readFileSync(new URL(name, dir), 'utf8'))
      .join('\n');
    const unnamed = RELIC_IDS.filter((id) => !["'", '"', '`'].some((quote) => text.includes(`${quote}${id}${quote}`)));
    expect(unnamed).toEqual([]);
  });
});
