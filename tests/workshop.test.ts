import { describe, expect, it } from 'vitest';
import { emptyBoard } from '../src/game/board';
import { BALANCE, MIN_BAG, PRICES, actionsForRound } from '../src/game/defs';
import {
  endRound,
  allStones,
  buyService,
  buyStone,
  createRun,
  discardStone,
  leaveShop,
  placeStone,
  restockShop,
  setTarget,
} from '../src/game/game';
import type { GameState, ServiceId, Stone } from '../src/game/types';
import { arrange, colorsBySize, idsWhere } from './helpers';

function shopped(seed: number, service: ServiceId, money = 40): GameState {
  const opened = setTarget(createRun(seed, { keepsakes: false }), 0);
  return {
    ...opened,
    money,
    shop: { ...opened.shop!, services: [{ id: service, sold: false }] },
  };
}

/** Stones in a starting bag under the balance in play: every makeup holds the same number. */
const BAG_SIZE = BALANCE.startingBags[0].counts.reduce((sum, count) => sum + count, 0);
/** The id the Workshop gives the first stone it adds: the starting stones are s01 to s<BAG_SIZE>. */
const NEXT_ID = `s${String(BAG_SIZE + 1).padStart(2, '0')}`;

function findStone(state: GameState, id: string): Stone {
  const stone = allStones(state).find((entry) => entry.id === id);
  if (!stone) throw new Error(`missing ${id}`);
  return stone;
}

describe('workshop', () => {
  it('carves a new ordinary stone without growing the hand or the action count', () => {
    const opened = shopped(1, 'carve', 6);
    const declined = buyService(opened, 0, null, null);
    expect(declined.ok).toBe(false);
    expect(declined.state.money).toBe(6);
    expect(declined.state.shop?.services[0]?.sold).toBe(false);

    const carved = buyService(opened, 0, null, 'red');
    expect(carved.ok).toBe(true);
    expect(carved.state.money).toBe(3);
    expect(carved.state.shop?.services[0]?.sold).toBe(true);
    expect(allStones(carved.state)).toHaveLength(BAG_SIZE + 1);
    const added = findStone(carved.state, NEXT_ID);
    expect(added).toMatchObject({ color: 'red', type: 'ordinary', baseValue: 10 });
    expect(added.enhancements).toBeUndefined();
    expect(carved.state.reserved).toEqual([NEXT_ID]);
    const next = leaveShop(carved.state);
    expect(next.hand).toHaveLength(BALANCE.handSize);
    // The stone carved last in the visit opens the next Measure in hand.
    expect(next.hand.map((stone) => stone.id)).toContain(NEXT_ID);
    expect(next.round).toBe(2);
    expect(next.actions).toBe(actionsForRound(2));
    expect(next.bag).toHaveLength(BAG_SIZE + 1 - BALANCE.handSize);
    expect(allStones(next).map((stone) => stone.id)).toContain(NEXT_ID);
    expect(buyService(carved.state, 0, null, 'blue').reason).toBe('sold');
  });

  it('culls down to six stones, then keeps the cull on the counter but refuses it', () => {
    let state = shopped(2, 'cull', 200);
    const primary = colorsBySize(state)[0].color;
    // Each cut and cull here stands for its own visit: one visit allows each service once.
    const offer = (id: 'carve' | 'cull') => ({
      ...state,
      shop: { ...state.shop!, services: [{ id, sold: false as const }], visit: undefined },
    });
    while (allStones(state).filter((stone) => stone.color === primary).length < MIN_BAG) {
      state = buyService(offer('carve'), 0, null, primary).state;
    }
    while (allStones(state).length > MIN_BAG) {
      const victim = allStones(state).find((stone) => stone.color !== primary) ?? allStones(state)[0];
      state = buyService(offer('cull'), 0, victim.id, null).state;
    }
    expect(allStones(state).every((stone) => stone.color === primary)).toBe(true);
    expect(allStones(state)).toHaveLength(MIN_BAG);
    expect(buyService(offer('cull'), 0, allStones(state)[0].id, null).reason).toBe('bag-minimum');
    const left = leaveShop(state);
    expect(allStones(left)).toHaveLength(MIN_BAG);
    expect(left.hand).toHaveLength(BALANCE.handSize);
    expect(left.bag).toHaveLength(2);

    for (let seed = 1; seed <= 12; seed += 1) {
      const run = createRun(seed);
      const six = allStones(run).slice(0, MIN_BAG);
      const offered = setTarget({ ...run, bag: six, hand: [], discard: [], board: emptyBoard() }, 0);
      expect(offered.shop?.services[0]).toEqual({ id: 'cull', sold: false });
      expect(buyService({ ...offered, money: 40 }, 0, six[0].id, null).reason).toBe('bag-minimum');
    }
  });

  it('sells a cull and the other service in the same visit, each once', () => {
    // A visit whose third bay holds a service.
    const seed = Array.from({ length: 60 }, (_, index) => index + 1)
      .find((entry) => (setTarget(createRun(entry), 0).shop?.services.length ?? 0) === 2)!;
    expect(seed).toBeDefined();
    const opened = { ...setTarget(createRun(seed), 0), money: 40 };
    const [cull, other] = opened.shop!.services;
    expect(cull).toEqual({ id: 'cull', sold: false });
    expect(other.id).not.toBe('cull');
    const victim = allStones(opened)[0].id;
    const culled = buyService(opened, 0, victim, null);
    expect(culled.ok).toBe(true);
    expect(allStones(culled.state).map((stone) => stone.id)).not.toContain(victim);
    expect(culled.state.money).toBe(40 - PRICES.cull);
    expect(buyService(culled.state, 0, allStones(culled.state)[0].id, null).reason).toBe('sold');
    const target = allStones(culled.state)[0];
    const color = other.id === 'carve' || other.id === 'dye' ? (target.color === 'red' ? 'blue' : 'red') : null;
    const second = buyService(culled.state, 1, other.id === 'carve' ? null : target.id, color);
    expect(second.ok).toBe(true);
    expect(second.state.shop?.services.map((offer) => offer.sold)).toEqual([true, true]);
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
    expect(buyService(state, 0, id, 'red').reason).toBe('same-color');
    expect(state.shop?.services[0]?.sold).toBe(false);
    const dyed = buyService(state, 0, id, 'blue');
    const stone = findStone(dyed.state, id);
    expect(stone).toMatchObject({ color: 'blue', type: 'ruby', baseValue: 24, enhancements: ['prism'] });
    const next = leaveShop(dyed.state);
    expect(findStone(next, id).color).toBe('blue');
    expect(createRun(3).nextStoneId).toBe(BAG_SIZE + 1);
    expect(allStones(createRun(3))).toHaveLength(BAG_SIZE);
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
    const copied = buyService(state, 0, id, null);
    expect(copied.state.money).toBe(33);
    const duplicate = findStone(copied.state, NEXT_ID);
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
      shop: { ...copied.state.shop!, services: [{ id: 'polish', sold: false }] },
    }, 0, NEXT_ID, null);
    expect(findStone(polished.state, NEXT_ID).baseValue).toBe(96);
    expect(findStone(polished.state, id).baseValue).toBe(86);

    const inscribed = buyStone({
      ...polished.state,
      shop: { ...polished.state.shop!, stones: [{ type: 'golden', sold: false }] },
    }, 0, id);
    expect(findStone(inscribed.state, id).enhancements).toContain('golden');
    expect(findStone(inscribed.state, NEXT_ID).enhancements).toEqual(['mercury', 'prism']);
    expect(allStones(leaveShop(inscribed.state)).map((stone) => stone.id).sort()).toContain(NEXT_ID);
  });

  it('polishes repeatedly and lets the new value score', () => {
    let state = shopped(5, 'polish', 9);
    const reds = colorsBySize(state)[0].ids;
    state = buyService(state, 0, reds[0], null).state;
    expect(state.money).toBe(6);
    // Once a visit: the same visit refuses a second polish, and a later one allows it.
    expect(buyService({
      ...state,
      shop: { ...state.shop!, services: [{ id: 'polish', sold: false }] },
    }, 0, reds[0], null).reason).toBe('sold');
    state = buyService({
      ...state,
      shop: { ...state.shop!, services: [{ id: 'polish', sold: false }], visit: undefined },
    }, 0, reds[0], null).state;
    expect(findStone(state, reds[0]).baseValue).toBe(30);
    expect(buyService({
      ...state,
      money: 2,
      shop: { ...state.shop!, services: [{ id: 'polish', sold: false }], visit: undefined },
    }, 0, reds[1], null).reason).toBe('funds');

    const round = leaveShop(state);
    const blues = colorsBySize(round)[1].ids;
    const played = arrange(round, {
      hand: [reds[1], reds[4], blues[0], blues[1]],
      board: { 0: reds[0], 1: reds[2], 6: reds[3] },
      target: 200,
    });
    const placed = placeStone(played, 0, 2);
    expect(placed.score?.mills[0]?.total).toBe(50);
    expect(placed.state.phase).toBe('playing');
    const linked = placeStone(placed.state, placed.state.hand.findIndex((stone) => stone.id === reds[4]), 7);
    expect(linked.score?.mills[0]?.flats).toContainEqual({ label: 'Astrolabe', amount: 20 });
    expect(linked.score?.mills[0]?.total).toBe(108);
    expect(linked.score?.resonance[0]?.points).toBe(54);
    expect(linked.score?.points).toBe(162);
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

  it('always offers a cull, and draws the other service from the rest', () => {
    const seen = new Set<ServiceId>();
    for (let seed = 1; seed <= 40; seed += 1) {
      let opened = setTarget(createRun(seed), 0);
      if (opened.phase === 'playing') opened = endRound(opened);
      for (let restock = 0; restock < 3; restock += 1) {
        const shop = opened.shop!;
        expect(shop.services[0]).toEqual({ id: 'cull', sold: false });
        expect(shop.bays?.map((bay) => bay.kind)).toEqual([
          'stock',
          'relic',
          shop.bays?.[2].kind === 'service' ? 'service' : 'stone',
          shop.bays?.[3].kind === 'engraving' || shop.bays?.[3].kind === 'relic' ? shop.bays[3].kind : 'mastery',
        ]);
        // One ware a bay: the cull and at most one other service, one inscription, one study.
        expect(shop.services.length).toBeLessThanOrEqual(2);
        expect(shop.stones.length + shop.services.length - 1).toBe(1);
        expect(shop.mastery.length + shop.engravings.length).toBe(shop.bays?.[3].kind === 'relic' ? 0 : 1);
        for (const offer of shop.services.slice(1)) {
          expect(offer.id).not.toBe('cull');
          seen.add(offer.id);
        }
        opened = restockShop({ ...opened, money: 99 }).state;
      }
    }
    expect([...seen].sort()).toEqual(['carve', 'dye', 'polish', 'replicate']);
  });
});
