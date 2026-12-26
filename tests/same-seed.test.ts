import { describe, expect, it } from 'vitest';
import { buyRelic, buyStock, createRun, discardStone, endRound, leaveShop, placeStone, placementTargets, restartRound, restockShop, setTarget } from '../src/game/game';
import { deal, drawOpen, nextRng } from '../src/game/rng';
import type { GameState, Rng, Shop } from '../src/game/types';
import { baysOf, wareId } from '../src/game/workshop';
import { STARTING_POOL, inPool } from '../src/game/unlocks';

const open = (seed: number, options = {}) => createRun(seed, { keepsakes: false, challenges: false, ...options });
const rich = (state: GameState): GameState => ({ ...state, money: 99, pendingNatures: undefined });

function keep(state: GameState): GameState {
  const reached = setTarget(state, 0);
  return reached.phase === 'playing' ? endRound(reached) : reached;
}

/** The case as it is offered: each bay's ware, with a new stone's color. */
const stand = (shop: Shop) => baysOf(shop).map(({ kind, offer }) =>
  [kind, wareId(shop, kind, offer), kind === 'stock' ? shop.stock[offer].stone.color : null]);

/** The Workshops of a seed, Measure by Measure, and the opening hand of each, for one way of going about it. */
function tour(start: GameState, shopping: (state: GameState) => GameState, playing: (state: GameState) => GameState = (state) => state) {
  const stands = [], hands = [];
  let state = start;
  for (let round = 1; round <= 6; round++) {
    hands.push(state.hand.map((stone) => stone.id));
    state = keep(playing(state));
    expect(state.round).toBe(round);
    stands.push(stand(state.shop!));
    state = leaveShop(rich(shopping(rich(state))));
  }
  return { stands, hands };
}

const nothing = (state: GameState) => state;
const restocked = (times: number) => (state: GameState) => {
  for (let i = 0; i < times; i++) state = restockShop(rich(state)).state;
  return state;
};

/** Two stones set and one thrown away: a different bag, hand and discard pile when the Measure is kept. */
function busy(state: GameState): GameState {
  for (let i = 0; i < 2; i++) state = placeStone(state, 0, placementTargets(state, 0)[0]).state;
  return discardStone(state, 0).state;
}

describe('one seed, played in different ways', () => {
  it('stocks the same Workshops and deals the same hands whatever was played or restocked before', () => {
    for (let seed = 1; seed <= 25; seed++) {
      const plain = tour(open(seed), nothing);
      expect(tour(open(seed), nothing, busy)).toEqual(plain);
      expect(tour(open(seed), restocked(1))).toEqual(plain);
      expect(tour(open(seed), restocked(3), busy)).toEqual(plain);
    }
  });

  it('stocks the same Workshops after stones are bought, and moves only the bought stone in the deal', () => {
    for (let seed = 1; seed <= 25; seed++) {
      const buyer = (state: GameState) => buyStock(state, 0).state;
      const plain = tour(open(seed), nothing).stands;
      tour(open(seed), buyer).stands.forEach((bays, visit) => bays.forEach((ware, bay) => {
        // The Sanctuary is only for someone with an Ember or an Eclipse to keep: nobody else is offered it.
        if (ware[1] !== 'sanctuary') expect(ware).toEqual(plain[visit][bay]);
      }));

      const visit = rich(keep(open(seed)));
      const order = ({ hand, bag }: GameState, without = '') => [...hand, ...bag].map(({ id }) => id).filter((id) => id !== without);
      const bought = buyStock(visit, 0).state;
      expect(order(leaveShop(bought), bought.reserved![0])).toEqual(order(leaveShop(visit)));
    }
  });

  it('changes a bay after a relic is bought only where that relic would have stood', () => {
    let compared = 0;
    for (let seed = 1; seed <= 60; seed++) {
      const visit = rich(keep(open(seed)));
      const id = visit.shop!.relics[0].id;
      // These change what the Workshop holds or how a Measure ends, by their own rules.
      if (['appraiser', 'cabinet', 'philosophers-cabinet'].includes(id)) continue;
      const next = keep(leaveShop(visit));
      const after = keep(leaveShop(rich(buyRelic(visit, 0).state)));
      const [before, now] = [stand(next.shop!), stand(after.shop!)];
      before.forEach((ware, bay) => { if (ware[1] !== id) expect(now[bay]).toEqual(ware); });
      compared++;
    }
    expect(compared).toBeGreaterThan(40);
  });

  it('shows the same cases in the same order at each restock, however late the first one is taken', () => {
    for (let seed = 1; seed <= 25; seed++) {
      const cases = (state: GameState) => [1, 2, 3].map(() => stand((state = restockShop(rich(state)).state).shop!));
      const direct = keep(leaveShop(rich(keep(open(seed)))));
      const other = keep(busy(leaveShop(rich(restocked(4)(rich(keep(open(seed))))))));
      expect(cases(other)).toEqual(cases(direct));
    }
  });

  it('offers the same relics and new stones on every board and with every device', () => {
    for (let seed = 1; seed <= 25; seed++) {
      const wares = (options: object) => {
        const { shop } = keep(open(seed, options));
        return [shop!.stock, shop!.relics[0]];
      };
      expect(wares({ board: 'labyrinth', instrument: 'prism' })).toEqual(wares({}));
    }
  });

  it('offers a poorer cabinet the same wares wherever it has opened them', () => {
    let same = 0;
    for (let seed = 1; seed <= 150; seed++) {
      const full = open(seed);
      const some = open(seed, { pool: STARTING_POOL });
      const natures = STARTING_POOL.natures!;
      for (const stone of [...full.hand, ...full.bag]) {
        const twin = [...some.hand, ...some.bag].find(({ id }) => id === stone.id)!;
        if (!stone.chimera && natures.includes(stone.intrinsic!)) expect(twin).toEqual(stone);
      }
      const relic = keep(full).shop!.relics[0].id;
      if (!inPool(some, 'relics', relic)) continue;
      expect(keep(some).shop!.relics[0].id).toBe(relic);
      same++;
    }
    expect(same).toBeGreaterThan(20);
  });

  it('deals a Measure begun again by Last Rites anew, and the same way each time', () => {
    const start = open(4);
    const again = restartRound({ ...start, ritesSpentUses: 1 });
    const ids = (state: GameState) => [...state.hand, ...state.bag].map(({ id }) => id);
    expect(ids(again)).not.toEqual(ids(start));
    expect(ids(restartRound({ ...busy(start), ritesSpentUses: 1 }))).toEqual(ids(again));
  });
});

describe('the draws behind it', () => {
  const streams = (n: number): Rng[] => Array.from({ length: n }, (_, i) => ({ state: Math.imul(i + 1, 2654435761) >>> 0 }));

  it('passes over what is shut, keeps the odds of the rest and advances the stream once', () => {
    const rows = [{ id: 'a', weight: 50 }, { id: 'b', weight: 30, open: 0 }, { id: 'c', weight: 100, open: 25 }, { id: 'd', weight: 25 }];
    const count: Record<string, number> = { a: 0, b: 0, c: 0, d: 0 };
    for (const rng of streams(20000)) {
      const drawn = drawOpen(rng, rows);
      count[drawn.item.id]++;
      expect(drawn.rng).toEqual(nextRng(rng).rng);
    }
    expect(count.b).toBe(0);
    expect(count.a / 20000).toBeCloseTo(0.5, 1);
    expect(count.c / 20000).toBeCloseTo(0.25, 1);
    expect(count.d / 20000).toBeCloseTo(0.25, 1);
    expect(() => drawOpen({ state: 1 }, [{ weight: 1, open: 0 }])).toThrow('Nothing open');
  });

  it('deals each stone to each place about as often, whatever order they come in', () => {
    const stones = Array.from({ length: 12 }, (_, i) => ({ id: `s${String(i + 1).padStart(2, '0')}` }));
    const seen = stones.map(() => stones.map(() => 0));
    for (const rng of streams(12000)) {
      const order = deal(rng, stones);
      order.forEach((stone, place) => { seen[stones.indexOf(stone)][place]++; });
    }
    for (const row of seen) for (const n of row) expect(Math.abs(n - 1000)).toBeLessThan(150);
    expect(deal({ state: 9 }, [...stones].reverse())).toEqual(deal({ state: 9 }, stones));
  });
});
