import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DOOR, PEAL, bellFinds, doorSet, goDown, resetBell, ringBell, tryDoor } from '../src/fourthBell';
import { studyBells, tagBack, figureArt } from '../src/art/bellwork';
import { downstairsScene } from '../src/art/downstairs';
import { downstairsMarkup, studyHands } from '../src/bellView';
import { MILLS } from '../src/game/board';
import { buyRelic, buyStock, canReserve, createRun, endRound, leaveShop, reserveWare, restockShop, setTarget } from '../src/game/game';
import { openInventory, wareAt } from '../src/game/workshop';
import { loadAttempt, saveAttempt } from '../src/attempt';
import { createPlaylog } from '../src/playlog';
import { lostThings, noteGone, noteLeft } from '../src/lostThings';
import type { Color, GameState, ShopWareKind } from '../src/game/types';

const store = new Map<string, string>();
beforeEach(() => {
  store.clear();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => { store.set(key, value); },
    removeItem: (key: string) => { store.delete(key); },
  });
  resetBell();
});

const answer = () => DOOR.flatMap(({ color, points }) => points.map((point) => [point, color] as [number, Color]));

function visit(seed: number, reservation = true): GameState {
  const reached = setTarget(createRun(seed, { reservation }), 0);
  return reached.phase === 'playing' ? endRound(reached) : reached;
}
/** The next Workshop, stocked as a visit is. */
function nextVisit(state: GameState): GameState {
  const reached = setTarget(leaveShop(state), 0);
  return reached.phase === 'playing' ? endRound(reached) : reached;
}

describe('the puzzle', () => {
  it('answers the peal on the tag, however much was rung before it', () => {
    expect([8, 6, 12].map((weight) => ringBell(weight as 6))).toEqual([false, false, false]);
    expect(PEAL.map((weight) => ringBell(weight))).toEqual([false, false, false, false, true]);
    expect(bellFinds().rung).toBe(true);
  });

  it('opens for the figure on the panel, and only once the bell has answered', () => {
    expect(tryDoor(answer())).toBe(false);
    PEAL.forEach((weight) => ringBell(weight));
    expect(tryDoor(answer().slice(1))).toBe(false);
    expect(doorSet([...answer(), [9, 'green']])).toBe(true);
    expect(tryDoor(answer())).toBe(true);
    expect(tryDoor(answer())).toBe(false);
    expect(goDown()).toBe(1);
    expect(goDown()).toBe(2);
  });

  it('asks for three stones of a color on two real mills', () => {
    for (const { points } of DOOR) {
      expect(MILLS.some((mill) => points.every((point) => mill.includes(point)))).toBe(true);
    }
  });
});

describe('the drawings', () => {
  it('hangs three bells and a bare hook, and opens the panel only when it is found', () => {
    for (const state of ['shut', 'ajar', 'open'] as const) {
      const art = studyBells(state);
      expect(art.match(/data-toy="bell"/g)).toHaveLength(3);
      expect(art.match(/data-toy="hook"/g)).toHaveLength(1);
      expect(art.includes('data-act="bell-figure"')).toBe(state === 'ajar');
      expect(art.includes('data-act="downstairs"')).toBe(state === 'open');
      expect(art).not.toMatch(/NaN|undefined/);
    }
  });

  it('draws the tag, the figure and the room whole', () => {
    for (const art of [tagBack(PEAL), figureArt(), downstairsScene(1), downstairsScene(40)]) expect(art).not.toMatch(/NaN|undefined/);
    const room = downstairsMarkup(1);
    for (const act of ['lost-things', 'examination', 'other-counter', 'ninth-bell', 'title']) expect(room).toMatch(new RegExp(`<button[^>]*data-act="${act}"`));
    expect(room).toContain('Reservation');
  });

  it('gives the keyboard everything the pointer has', () => {
    const hands = studyHands(answer());
    expect(hands.match(/data-hand-bell="/g)).toHaveLength(3);
    expect(hands).toContain('data-hand-from');
    expect(hands).toContain('data-hand-to');
  });
});

describe('Reservation', () => {
  it('is not offered before the stair is found', () => {
    expect(canReserve(visit(7, false), 'relic', 0)).toBe(false);
  });

  it('keeps any ware but the cull for the next Workshop, once, at its price', () => {
    const kinds = new Set<string>();
    for (let seed = 1; seed < 40; seed++) {
      const shop = visit(seed);
      for (const { kind, offer } of shop.shop!.bays!) {
        if (kinds.has(kind)) continue;
        kinds.add(kind);
        const ware = wareAt(shop.shop!, kind, offer)!.offer as { price?: number };
        const result = reserveWare(shop, kind, offer);
        expect(result.ok).toBe(true);
        expect(result.state.money).toBe(shop.money);
        expect(canReserve(result.state, kind, offer)).toBe(false);
        expect(result.state.shop!.bays!.some((bay) => canReserve(result.state, bay.kind, bay.offer))).toBe(false);
        const restocked = restockShop({ ...result.state, money: 99 });
        expect(restocked.state.reservation!.held).toBeDefined();
        const later = nextVisit(result.state);
        const laid = later.shop!.laid;
        expect(laid, kind).toBeDefined();
        expect(laid!.kind).toBe(kind);
        const there = wareAt(later.shop!, laid!.kind, laid!.offer)!.offer as { price?: number; sold: boolean };
        expect(there.sold).toBe(false);
        expect(there.price).toBe(ware.price);
        expect(later.shop!.bays).toHaveLength(4);
        expect(later.reservation).toEqual({ used: true });
        // It stays through a restock, and is gone at the visit after.
        const again = restockShop({ ...later, money: 99 }).state;
        expect(again.shop!.laid?.kind).toBe(kind);
        expect(nextVisit(later).shop!.laid).toBeUndefined();
      }
    }
    expect([...kinds].sort()).toEqual((['engraving', 'mastery', 'relic', 'service', 'stock', 'stone'] as ShopWareKind[]).sort());
    const shop = visit(3);
    expect(canReserve(shop, 'service', shop.shop!.services.findIndex((item) => item.id === 'cull'))).toBe(false);
  });

  it('can be bought, and survives being saved', () => {
    for (const kind of ['relic', 'stock'] as const) {
      let seed = 1;
      let shop = visit(seed);
      while (!shop.shop!.bays!.some((bay) => bay.kind === kind)) shop = visit(++seed);
      const bay = shop.shop!.bays!.find((entry) => entry.kind === kind)!;
      const kept = reserveWare(shop, bay.kind, bay.offer).state;
      saveAttempt({ game: kept, playlog: createPlaylog(), chain: 0, chainHeld: false, bestChain: 0, actionCount: 0, purchases: 0 });
      expect(loadAttempt()?.game.reservation).toEqual(kept.reservation);
      const later = { ...nextVisit(kept), money: 99 };
      saveAttempt({ game: later, playlog: createPlaylog(), chain: 0, chainHeld: false, bestChain: 0, actionCount: 0, purchases: 0 });
      expect(loadAttempt()?.game.shop?.laid).toEqual(later.shop!.laid);
      const { offer } = later.shop!.laid!;
      const bought = kind === 'relic' ? buyRelic(later, offer) : buyStock(later, offer);
      expect(bought.ok).toBe(true);
    }
  });

  it('does not change what the Workshop draws for anyone who has not used it', () => {
    const plain = visit(12, false);
    const found = visit(12);
    expect(openInventory(found).shop.bays).toEqual(openInventory(plain).shop.bays);
  });
});

describe('the Cabinet of Lost Things', () => {
  it('records what was left on the stand and what was culled', () => {
    let seed = 1;
    let shop = visit(seed);
    while (!shop.shop!.relics.some((item) => !item.sold)) shop = visit(++seed);
    noteLeft(shop.shop);
    expect(Object.keys(lostThings().offered)).toContain(shop.shop!.relics[0].id);
    const before = lostThings().stones.length;
    noteGone(shop, { ...shop, bag: shop.bag.slice(1) }, true);
    expect(lostThings().stones.length).toBe(before + 1);
  });
});
