import { HIDDEN_RELICS } from '../src/game/relics';
import { describe, expect, it } from 'vitest';
import { boardOf } from '../src/game/board';
import { BALANCE, ENGRAVING_DEFS, PRICES, RELIC_IDS, actionsForRound, clearReward, relicPrice, targetForRound } from '../src/game/defs';
import {
  allStones,
  buyEngraving,
  buyRelic,
  buyStone,
  continueEndless,
  createRun,
  discardStone,
  endRound,
  grantRelic,
  grantEngraving,
  previewPlace,
  setCombinedFrom,
  leaveShop,
  moveStone,
  placeStone,
  restartRound,
  setActions,
  setTarget,
  upgradeStone,
} from '../src/game/game';
import type { GameState } from '../src/game/types';
import { legacyPool } from './legacyPool';
import { arrange, asOrdinary, colorsBySize, idsWhere } from './helpers';

/** Every starting bag holds twelve stones (LEAN_BAGS: 4/4/4, 5/4/3, 6/4/2, 6/3/3, 7/3/2). */
const BAG_SIZE = 12;

function census(state: GameState): string[] {
  const ids = allStones(state).map((stone) => stone.id);
  expect(new Set(ids).size).toBe(ids.length);
  expect(ids).toHaveLength(BAG_SIZE);
  return ids.sort();
}

describe('rounds, economy, and determinism', () => {
  it('rejects malformed hand and board positions without consuming a stone', () => {
    const state = createRun(3);
    for (const index of [NaN, 1.5, Infinity]) {
      expect(previewPlace(state, index, 0)).toBeNull();
      expect(previewPlace(state, 0, index)).toBeNull();
      expect(placeStone(state, index, 0).ok).toBe(false);
      expect(placeStone(state, 0, index).ok).toBe(false);
      expect(discardStone(state, index).ok).toBe(false);
      expect(grantEngraving(state, index, 'echo')).toBe(state);
    }
    census(state);
  });

  it('refreshes the pending Endless board when combined Omens change in the Workshop', () => {
    const shop = setTarget({ ...createRun(4), round: 11, endless: true }, 0);
    expect(shop.challenge.upcoming?.omens).toHaveLength(1);
    const paired = setCombinedFrom(shop, 12);
    expect(paired.challenge.upcoming?.omens).toHaveLength(2);
    expect(leaveShop(paired).challenge.measure).toEqual(paired.challenge.upcoming);
    expect(setCombinedFrom(paired, null).challenge.upcoming).toEqual(shop.challenge.upcoming);
  });

  it('deals 12 ordinary stones, a seeded opening hand and a keepsake', () => {
    const run = createRun(42);
    expect(run.money).toBe(4);
    expect(run.money).toBe(BALANCE.startingMoney);
    expect(run.actions).toBe(actionsForRound(1));
    expect(run.target).toBe(targetForRound(1));
    expect(run.hand).toHaveLength(4);
    expect(run.bag).toHaveLength(BAG_SIZE - 4);
    expect(run.board.every((point) => point == null)).toBe(true);
    expect(allStones(run).every((stone) => stone.type === 'ordinary' && stone.baseValue === 10)).toBe(true);
    const colors = allStones(run).map((stone) => stone.color);
    expect(colors).toHaveLength(BAG_SIZE);
    for (const color of ['red', 'blue', 'green'] as const) {
      expect(colors.filter((entry) => entry === color).length).toBeGreaterThanOrEqual(2);
    }
    expect(run.relics).toHaveLength(1);

    const again = createRun(42);
    expect(again.hand.map((stone) => stone.id)).toEqual(run.hand.map((stone) => stone.id));
    expect(again.bag.map((stone) => stone.id)).toEqual(run.bag.map((stone) => stone.id));
    // The same seed lays the same Auspices and grants the same keepsakes.
    expect(run.auspices?.length).toBeGreaterThan(0);
    expect(again.auspices).toEqual(run.auspices);
    expect(again.relics).toEqual(run.relics);
  });

  it('refuses illegal placements and moves without spending an action', () => {
    let state = createRun(5);
    const placed = placeStone(state, 0, 0);
    expect(placed.ok).toBe(true);
    state = placed.state;
    const occupied = placeStone(state, 0, 0);
    expect(occupied.ok).toBe(false);
    expect(occupied.reason).toBe('occupied');
    expect(occupied.state).toBe(state);
    expect(state.actions).toBe(actionsForRound(1) - 1);

    const diagonal = moveStone(state, 0, 8);
    expect(diagonal.ok).toBe(false);
    expect(diagonal.reason).toBe('not-adjacent');
    expect(diagonal.state).toBe(state);

    const off = placeStone(state, 0, 40);
    expect(off.ok).toBe(false);
    expect(off.state).toBe(state);
  });

  it('keeps a discarded stone out of the bag until the next round', () => {
    let state = createRun(9);
    const thrown = state.hand[0].id;
    const discarded = discardStone(state, 0);
    expect(discarded.ok).toBe(true);
    state = discarded.state;
    expect(state.discard.map((stone) => stone.id)).toEqual([thrown]);
    expect(state.bag.some((stone) => stone.id === thrown)).toBe(false);
    expect(state.hand.some((stone) => stone.id === thrown)).toBe(false);
    expect(state.actions).toBe(actionsForRound(1) - 1);

    while (state.bag.length > 0 && state.phase === 'playing') {
      const next = discardStone(state, 0);
      expect(next.ok).toBe(true);
      state = next.state;
    }
    expect(discardStone(state, 0).ok).toBe(false);
    expect(discardStone(state, 0).state.actions).toBe(state.actions);
    expect(state.discard.some((stone) => stone.id === thrown)).toBe(true);

    const restarted = restartRound(state);
    expect(restarted.discard).toHaveLength(0);
    expect(restarted.score).toBe(0);
    expect(census(restarted)).toContain(thrown);
    expect([...restarted.hand, ...restarted.bag].some((stone) => stone.id === thrown)).toBe(true);
  });

  it('resolves the last action before defeat, and a scoring last action can still win', () => {
    let state = asOrdinary(createRun(11, { challenges: false, keepsakes: false }));
    const [primary, other] = colorsBySize(state);
    const reds = primary.ids;
    const blue = other.ids[0];
    state = arrange(state, {
      hand: [reds[2], reds[3], reds[4], blue],
      board: { 0: reds[0], 1: reds[1] },
      actions: 1,
      target: 1000,
    });
    const lost = placeStone(state, state.hand.findIndex((stone) => stone.id === reds[2]), 2);
    expect(lost.outcome).toBe('lose');
    expect(lost.state.phase).toBe('defeat');
    expect(lost.state.score).toBe(30);
    expect(lost.snapshot?.board[2]?.id).toBe(reds[2]);
    expect(lost.state.money).toBe(state.money);

    let winning = arrange(asOrdinary(createRun(11, { challenges: false, keepsakes: false })), {
      hand: [reds[2], reds[3], reds[4], blue],
      board: { 0: reds[0], 1: reds[1] },
      actions: 1,
      target: 30,
    });
    const before = winning.money;
    const won = placeStone(winning, winning.hand.findIndex((stone) => stone.id === reds[2]), 2);
    expect(won.outcome).toBe('win');
    expect(won.state.phase).toBe('shop');
    expect(won.state.score).toBe(30);
    expect(won.state.money).toBe(before + clearReward(0));
    expect(won.snapshot?.actions).toBe(0);
  });

  it('pays the round, sells each offer once, and carries upgrades forward', () => {
    let state = createRun(21, { keepsakes: false, challenges: false });
    const ordinary = allStones(state).find((stone) => stone.type === 'ordinary');
    expect(ordinary).toBeTruthy();
    state = setTarget(state, 0);
    expect(state.phase).toBe('shop');
    // Kept with every action left: the starting purse plus $6 and $1 for each unused action, up to $3.
    const kept = BALANCE.startingMoney + clearReward(BALANCE.actions[0]);
    expect(state.money).toBe(kept);
    // Four bays: a stone, a relic, an inscription or service, a study, engraving or second relic; the cull apart.
    expect(state.shop?.bays).toHaveLength(4);
    const second = state.shop!.bays![3].kind === 'relic';
    expect(state.shop?.stock).toHaveLength(1);
    expect(state.shop?.relics).toHaveLength(second ? 2 : 1);
    expect(state.shop!.stones.length + state.shop!.services.length).toBe(2);
    expect(state.shop!.engravings.length + state.shop!.mastery.length).toBe(second ? 0 : 1);
    expect(state.bag).toHaveLength(BAG_SIZE);

    const again = setTarget(createRun(21, { keepsakes: false, challenges: false }), 0);
    expect(again.shop).toEqual(state.shop);
    expect(again.rng).toEqual(state.rng);

    // The rest of this works the wares themselves, so it sets them rather than trust the draw.
    state = {
      ...state,
      shop: {
        ...state.shop!,
        stones: [{ type: 'amethyst', sold: false }],
        relics: [{ id: 'merchants-coin', sold: false }],
        engravings: [{ id: 'lens', sold: false }],
      },
    };

    const stoneOffer = state.shop!.stones[0].type;
    const broke = buyStone({ ...state, money: 2 }, 0, ordinary!.id);
    expect(broke.ok).toBe(false);
    expect(broke.reason).toBe('funds');

    const bought = buyStone(state, 0, ordinary!.id);
    expect(bought.ok).toBe(true);
    state = bought.state;
    const upgraded = allStones(state).find((stone) => stone.id === ordinary!.id);
    expect(upgraded?.type).toBe(stoneOffer);
    expect(upgraded?.color).toBe(ordinary!.color);
    expect(upgraded?.baseValue).toBe(10);
    expect(state.money).toBe(kept - PRICES.stone);
    expect(buyStone(state, 0, ordinary!.id).ok).toBe(false);

    const relicId = state.shop!.relics[0].id;
    state = buyRelic(state, 0).state;
    expect(state.relics).toEqual([relicId]);
    expect(state.money).toBe(kept - PRICES.stone - relicPrice(relicId));

    state = { ...state, money: 20 };
    const mark = state.shop!.engravings[0].id;
    state = buyEngraving(state, 0, 1).state;
    expect(state.engravings[1]).toEqual([mark]);
    expect(state.money).toBe(20 - ENGRAVING_DEFS[mark].price);
    expect(buyEngraving(state, 0, 9).reason).toBe('sold');
    const retry = buyEngraving(
      { ...state, money: 20, shop: { ...state.shop!, engravings: [{ id: mark, sold: false }] } },
      0,
      1,
    );
    expect(retry.reason).toBe('engraved');

    const rubyId = colorsBySize(state)[0].ids[0];
    state = upgradeStone(state, rubyId, 'ruby');
    let played = leaveShop(state);
    expect(played.round).toBe(2);
    expect(played.target).toBe(targetForRound(2));
    expect(played.score).toBe(0);
    expect(played.actions).toBe(actionsForRound(2));
    expect(played.relics).toEqual([relicId]);
    expect(played.millUpgrade).toBe(0);
    expect(played.engravings[1]).toEqual([mark]);
    expect(played.board.every((point) => point == null)).toBe(true);
    expect(allStones(played).find((stone) => stone.id === rubyId)?.baseValue).toBe(10);
    expect(census(played)).toEqual(census(state));

    const millColor = allStones(played).find((stone) => stone.id === rubyId)?.color ?? 'red';
    const otherBlues = idsWhere(played, millColor).filter((id) => id !== rubyId);
    const filler = allStones(played).find((stone) => stone.color !== millColor)?.id ?? otherBlues[0];
    played = arrange(played, {
      hand: [rubyId, otherBlues[0], otherBlues[1], filler],
      target: 1,
    });
    const [line] = boardOf(played.boardId).mills;
    let step = placeStone(played, 0, line[0]).state;
    step = placeStone(step, step.hand.findIndex((stone) => stone.id === otherBlues[0]), line[1]).state;
    step = placeStone(step, step.hand.findIndex((stone) => stone.id === otherBlues[1]), line[2]).state;
    expect(step.phase).toBe('shop');
    // Growth: +3 base each time it scores.
    expect(allStones(step).find((stone) => stone.id === rubyId)?.baseValue).toBe(20);
    const carried = leaveShop(step);
    expect(carried.round).toBe(3);
    expect(allStones(carried).find((stone) => stone.id === rubyId)?.baseValue).toBe(20);
    expect(census(carried)).toHaveLength(BAG_SIZE);
  });

  it('keeps every relic and starts later rounds with the hourglass', () => {
    let state = setTarget(createRun(3), 0);
    state = {
      ...state,
      money: 30,
      relics: ['ouroboros', 'traveler', 'brotherhood', 'communion', 'hourglass'],
      relicsAcquired: ['ouroboros', 'traveler', 'brotherhood', 'communion', 'hourglass'],
      shop: {
        stones: state.shop!.stones,
        relics: [
          { id: 'twin-crown', sold: false },
          { id: 'master-mason', sold: false },
        ],
        engravings: [],
        mastery: [],
        services: [],
        stock: [],
      },
    };
    state = buyRelic(state, 0).state;
    expect(state.relics).toContain('traveler');
    expect(state.relics).toContain('twin-crown');
    expect(state.relics).toContain('hourglass');
    expect(state.relics).toHaveLength(6);
    expect(state.relicsAcquired).toContain('traveler');
    expect(state.relicsAcquired).toContain('twin-crown');
    expect(buyRelic({ ...state, money: 20, shop: { ...state.shop!, relics: [{ id: 'twin-crown', sold: false }] } }, 0).ok).toBe(true);

    const next = leaveShop(state);
    expect(next.round).toBe(2);
    expect(next.actions).toBe(BALANCE.actions[1] + 2);
    const granted = grantRelic(restartRound(createRun(1)), 'hourglass');
    expect(granted.actions).toBe(BALANCE.actions[0]);
    expect(restartRound(granted).actions).toBe(BALANCE.actions[0] + 2);
    expect(restartRound(grantRelic(granted, 'hourglass')).actions).toBe(BALANCE.actions[0] + 4);
    legacyPool();
    expect(grantRelic(granted, 'hourglass')).toBe(granted);

    // Without his lamp an Attempt can own all but the Shopkeeper's three.
    const all = RELIC_IDS.filter(id => !HIDDEN_RELICS.includes(id));
    const owned = all.slice(0, -1);
    // The Unclosed Door is among them, so the reached Measure waits to be ended.
    const almost = endRound(setTarget({ ...createRun(4), relics: owned, relicsAcquired: owned }, 0));
    expect(almost.shop?.relics).toHaveLength(1);
    expect(almost.shop?.relics[0]?.id).toBe(all.at(-1));
    // With every relic owned, the relic bay takes a stand-in and the case still holds four wares.
    const full = endRound(setTarget({ ...createRun(4), relics: [...RELIC_IDS], relicsAcquired: [...RELIC_IDS] }, 0));
    expect(full.shop?.relics).toHaveLength(0);
    expect(full.shop?.bays).toHaveLength(4);
    expect(full.shop?.bays?.[1]).toMatchObject({ standIn: true });
    expect(full.shop?.bays?.[1].kind).not.toBe('relic');
  });

  it('opens victory on round nine and endless targets rise by half', () => {
    expect(targetForRound(9)).toBe(BALANCE.targets[8]);
    // Beyond the Ninth each target is half again the last, rounded half up.
    let expected = BALANCE.targets[8];
    for (const round of [10, 11, 12]) {
      expected = Math.round(expected * 1.5);
      expect(targetForRound(round)).toBe(expected);
    }

    let state = createRun(8);
    state = { ...state, round: 9, target: 50 };
    state = setTarget(state, 0);
    expect(state.phase).toBe('victory');
    expect(state.endless).toBe(false);
    state = continueEndless(state);
    expect(state.phase).toBe('shop');
    expect(state.endless).toBe(true);
    state = leaveShop(state);
    expect(state.round).toBe(10);
    expect(state.target).toBe(targetForRound(10));
    expect(state.target).toBe(Math.round(BALANCE.targets[8] * 1.5));
    expect(state.phase).toBe('playing');
    expect(state.actions).toBe(actionsForRound(10));
  });

  it('can keep a Measure by forming and reforming one mill', () => {
    // Plain stones: seed 15's bag holds a Void, whose own ×3 is not what this test is about.
    let state = asOrdinary(createRun(15, { challenges: false, keepsakes: false }));
    const reds = colorsBySize(state)[0].ids;
    state = arrange(state, { hand: reds.slice(0, 4), target: 80 });
    state = placeStone(state, 0, 0).state;
    state = placeStone(state, state.hand.findIndex((stone) => stone.id === reds[1]), 1).state;
    state = placeStone(state, state.hand.findIndex((stone) => stone.id === reds[2]), 2).state;
    expect(state.score).toBe(30);
    expect(state.phase).toBe('playing');
    state = moveStone(state, 2, 3).state;
    expect(state.score).toBe(30);
    const back = moveStone(state, 3, 2);
    // A Restoration: 30 from the stones, +15 at level I.
    expect(back.score?.mills[0].formation).toBe('restoration');
    expect(back.state.score).toBe(30 + 45);
    expect(back.state.phase).toBe('playing');
    state = moveStone(back.state, 2, 3).state;
    const won = moveStone(state, 3, 2);
    expect(won.state.score).toBe(30 + 45 + 45);
    expect(won.outcome).toBe('win');
    expect(won.state.phase).toBe('shop');
    expect(won.state.totalMills).toBe(3);
    expect(census(won.state)).toHaveLength(BAG_SIZE);
  });

  it('spends no reward when a debug action count ends the round short', () => {
    const state = createRun(4);
    const ended = setActions(state, 0);
    expect(ended.phase).toBe('defeat');
    expect(ended.money).toBe(BALANCE.startingMoney);
    expect(ended.score).toBe(0);
  });
});
