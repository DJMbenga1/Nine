import { describe, expect, it } from 'vitest';
import { emptyBoard } from '../src/game/board';
import { HAND_SIZE, MIN_BAG, STARTING_ACTIONS } from '../src/game/defs';
import {
  allStones,
  buyService,
  buyStone,
  createRun,
  discardStone,
  leaveShop,
  placeStone,
  setTarget,
} from '../src/game/game';
import type { GameState, ServiceId, Stone } from '../src/game/types';
import { arrange, idsWhere } from './helpers';

function shopped(seed: number, service: ServiceId, money = 40): GameState {
  const opened = setTarget(createRun(seed), 0);
  return {
    ...opened,
    money,
    shop: { ...opened.shop!, service: { id: service, sold: false } },
  };
}

function findStone(state: GameState, id: string): Stone {
  const stone = allStones(state).find((entry) => entry.id === id);
  if (!stone) throw new Error(`missing ${id}`);
  return stone;
}

describe('workshop', () => {
  it('carves a new ordinary stone without growing the hand or the action count', () => {
    const opened = shopped(1, 'carve', 6);
    const declined = buyService(opened, null, null);
    expect(declined.ok).toBe(false);
    expect(declined.state.money).toBe(6);
    expect(declined.state.shop?.service?.sold).toBe(false);

    const carved = buyService(opened, null, 'red');
    expect(carved.ok).toBe(true);
    expect(carved.state.money).toBe(3);
    expect(carved.state.shop?.service?.sold).toBe(true);
    expect(allStones(carved.state)).toHaveLength(16);
    const added = findStone(carved.state, 's16');
    expect(added).toMatchObject({ color: 'red', type: 'ordinary', baseValue: 10 });
    expect(added.enhancements).toBeUndefined();
    const next = leaveShop(carved.state);
    expect(next.hand).toHaveLength(HAND_SIZE);
    expect(next.actions).toBe(STARTING_ACTIONS);
    expect(next.bag).toHaveLength(12);
    expect(allStones(next).map((stone) => stone.id)).toContain('s16');
    expect(buyService(carved.state, null, 'blue').reason).toBe('sold');
  });

  it('culls down to six stones and then stops offering removal', () => {
    let state = shopped(2, 'cull', 80);
    const doomed = allStones(state).filter((stone) => stone.color !== 'red').map((stone) => stone.id);
    for (const id of doomed.slice(0, 4)) {
      state = {
        ...buyService(state, id, null).state,
        shop: { ...state.shop!, service: { id: 'cull', sold: false } },
      };
    }
    expect(allStones(state)).toHaveLength(11);
    const carved = buyService({
      ...state,
      shop: { ...state.shop!, service: { id: 'carve', sold: false } },
    }, null, 'red');
    state = {
      ...carved.state,
      shop: { ...carved.state.shop!, service: { id: 'cull', sold: false } },
    };
    for (const id of allStones(state).filter((stone) => stone.color !== 'red').map((stone) => stone.id)) {
      state = {
        ...buyService(state, id, null).state,
        shop: { ...state.shop!, service: { id: 'cull', sold: false } },
      };
    }
    expect(allStones(state).every((stone) => stone.color === 'red')).toBe(true);
    expect(allStones(state)).toHaveLength(MIN_BAG);
    expect(buyService(state, allStones(state)[0].id, null).reason).toBe('bag-minimum');
    const left = leaveShop(state);
    expect(allStones(left)).toHaveLength(MIN_BAG);
    expect(left.hand).toHaveLength(HAND_SIZE);
    expect(left.bag).toHaveLength(2);

    for (let seed = 1; seed <= 12; seed += 1) {
      const run = createRun(seed);
      const six = allStones(run).slice(0, MIN_BAG);
      const offered = setTarget({ ...run, bag: six, hand: [], discard: [], board: emptyBoard() }, 0);
      expect(offered.shop?.service?.id).not.toBe('cull');
    }
  });

  it('dyes a stone without resetting its value or enhancements', () => {
    let state = shopped(3, 'dye');
    const id = idsWhere(state, 'red')[0];
    state = {
      ...state,
      bag: state.bag.map((stone) => stone.id === id
        ? { ...stone, type: 'ruby' as const, enhancements: ['prism' as const], baseValue: 24 }
        : stone),
    };
    expect(buyService(state, id, 'red').reason).toBe('same-color');
    expect(state.shop?.service?.sold).toBe(false);
    const dyed = buyService(state, id, 'blue');
    const stone = findStone(dyed.state, id);
    expect(stone).toMatchObject({ color: 'blue', type: 'ruby', baseValue: 24, enhancements: ['prism'] });
    const next = leaveShop(dyed.state);
    expect(findStone(next, id).color).toBe('blue');
    expect(createRun(3).nextStoneId).toBe(16);
    expect(allStones(createRun(3))).toHaveLength(15);
  });

  it('replicates a developed stone as an independent copy', () => {
    let state = shopped(4, 'replicate');
    const id = idsWhere(state, 'green')[0];
    state = {
      ...state,
      engravings: state.engravings.map((marks, index) => (index === 3 ? ['gilded' as const] : marks)),
      bag: state.bag.map((stone) => stone.id === id
        ? { ...stone, type: 'ruby' as const, enhancements: ['mercury' as const, 'prism' as const], baseValue: 86 }
        : stone),
    };
    const copied = buyService(state, id, null);
    expect(copied.state.money).toBe(33);
    const duplicate = findStone(copied.state, 's16');
    expect(duplicate).toMatchObject({
      color: 'green',
      type: 'ruby',
      baseValue: 86,
      enhancements: ['mercury', 'prism'],
    });
    expect(duplicate.enhancements).not.toBe(findStone(copied.state, id).enhancements);
    expect(copied.state.engravings[3]).toEqual(['gilded']);

    const polished = buyService({
      ...copied.state,
      shop: { ...copied.state.shop!, service: { id: 'polish', sold: false } },
    }, 's16', null);
    expect(findStone(polished.state, 's16').baseValue).toBe(96);
    expect(findStone(polished.state, id).baseValue).toBe(86);

    const inscribed = buyStone({
      ...polished.state,
      shop: { ...polished.state.shop!, stones: [{ type: 'golden', sold: false }] },
    }, 0, id);
    expect(findStone(inscribed.state, id).enhancements).toContain('golden');
    expect(findStone(inscribed.state, 's16').enhancements).toEqual(['mercury', 'prism']);
    expect(allStones(leaveShop(inscribed.state)).map((stone) => stone.id).sort()).toContain('s16');
  });

  it('polishes repeatedly and lets the new value score', () => {
    let state = shopped(5, 'polish', 9);
    const reds = idsWhere(state, 'red');
    state = buyService(state, reds[0], null).state;
    expect(state.money).toBe(6);
    state = buyService({
      ...state,
      shop: { ...state.shop!, service: { id: 'polish', sold: false } },
    }, reds[0], null).state;
    expect(findStone(state, reds[0]).baseValue).toBe(30);
    expect(buyService({
      ...state,
      money: 2,
      shop: { ...state.shop!, service: { id: 'polish', sold: false } },
    }, reds[1], null).reason).toBe('funds');

    const round = leaveShop(state);
    const blues = idsWhere(round, 'blue');
    const played = arrange(round, {
      hand: [reds[1], reds[4], blues[0], blues[1]],
      board: { 0: reds[0], 1: reds[2], 6: reds[3] },
      target: 200,
    });
    const placed = placeStone(played, 0, 2);
    expect(placed.score?.mills[0]?.total).toBe(50);
    expect(placed.state.phase).toBe('playing');
    const linked = placeStone(placed.state, placed.state.hand.findIndex((stone) => stone.id === reds[4]), 7);
    expect(linked.score?.mills[0]?.total).toBe(80);
    expect(linked.score?.resonance[0]?.points).toBe(40);
    expect(linked.score?.points).toBe(120);
  });

  it('draws a shorter bag and refuses a discard when nothing is waiting', () => {
    const run = createRun(8);
    const thin = { ...run, bag: [], hand: run.hand.slice(0, 2) };
    expect(discardStone(thin, 0).reason).toBe('bag-empty');
    const placed = placeStone(thin, 0, 4);
    expect(placed.ok).toBe(true);
    expect(placed.state.hand).toHaveLength(1);
    expect(placed.state.bag).toHaveLength(0);
    expect(placed.state.actions).toBe(run.actions - 1);
  });

  it('offers each service from a full collection', () => {
    const seen = new Set<ServiceId>();
    for (let seed = 1; seed <= 40; seed += 1) {
      const opened = setTarget(createRun(seed), 0);
      const id = opened.shop?.service?.id;
      if (id) seen.add(id);
      expect(opened.shop?.stones).toHaveLength(3);
      expect(opened.shop?.mastery).toHaveLength(2);
    }
    expect([...seen].sort()).toEqual(['carve', 'cull', 'dye', 'polish', 'replicate']);
  });
});
