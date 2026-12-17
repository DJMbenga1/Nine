import { describe, expect, it } from 'vitest';
import { bank, behaviour, buildSignals, emptyAffinity, forgetPending, invest, observe } from '../src/game/affinity';
import { ENGRAVING_IDS, FORMATION_IDS, PRICES, RELIC_DEFS, RELIC_IDS, SPECIAL_TYPES, relicPrice } from '../src/game/defs';
import {
  endRound,
  allStones,
  buyMastery,
  buyRelic,
  buyService,
  buyStock,
  createRun,
  leaveShop,
  placeStone,
  restartRound,
  restockShop,
  setTarget,
} from '../src/game/game';
import { SYNERGY_TAGS, ENGRAVING_TAGS, INSCRIPTION_TAGS, RELIC_TAGS, SERVICE_TAGS, STOCK_TAGS, STUDY_TAGS } from '../src/game/tags';
import type { FormationId, GameState, Rarity, RelicId, Shop, ShopWareKind } from '../src/game/types';
import {
  WORKSHOP_CONFIG,
  affinityMultiplier,
  baysOf,
  influence,
  inventoryReport,
  openInventory,
  restockCost,
  rollBays,
  wareId,
} from '../src/game/workshop';
import { legacyPool } from './legacyPool';
import { arrange, asOrdinary, colorsBySize } from './helpers';

/** A Workshop visit, opened the plain way: the Measure is kept at once. */
function visit(seed: number, patch: Partial<GameState> = {}): GameState {
  // A keepsake such as The Unclosed Door holds a reached Measure open until it is ended.
  const reached = setTarget({ ...createRun(seed), ...patch }, 0);
  const opened = reached.phase === 'playing' ? endRound(reached) : reached;
  expect(opened.phase).toBe('shop');
  return opened;
}

/** A visit as a Greater Omen leaves it: the case, and one relic of the Omen's own. */
function omenVisit(seed: number, patch: Partial<GameState> = {}): GameState {
  const opened = visit(seed, patch);
  const rolled = openInventory({ ...opened, challenge: { ...opened.challenge, extraRelics: 1 } });
  return { ...opened, rng: rolled.rng, shop: rolled.shop };
}

function face(shop: Shop): string[] {
  return baysOf(shop).map((bay) => `${bay.kind}:${wareId(shop, bay.kind, bay.offer)}`);
}

/** Every bay's ware, as `kind:id`, across many seeded rolls of the same state. */
function draws(state: GameState, rolls: number, kind: ShopWareKind): string[] {
  const out: string[] = [];
  for (let seed = 1; seed <= rolls; seed++) {
    const { shop } = rollBays(state, { state: seed * 7919 }, null);
    for (const bay of baysOf(shop)) if (bay.kind === kind) out.push(wareId(shop, bay.kind, bay.offer)!);
  }
  return out;
}

/** A late Measure whose practitioner has leaned hard on Double Mills. */
function doubleBuild(seed = 3): GameState {
  const base = visit(seed);
  return {
    ...base,
    round: 9,
    relics: ['twin-crown', 'the-junction'],
    relicsAcquired: ['twin-crown', 'the-junction'],
    mastery: { ...base.mastery, double: 4 },
    affinity: { banked: { double: 40, shared: 18, move: 12 }, pending: {} },
  };
}

describe('the curio case', () => {
  it('holds four bays by category, the cull apart, one ware a bay and no repeats', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const shop = visit(seed).shop!;
      const bays = baysOf(shop);
      expect(bays).toHaveLength(4);
      expect(bays[0].kind).toBe('stock');
      expect(bays[1].kind).toBe('relic');
      expect(['stone', 'service']).toContain(bays[2].kind);
      expect(['mastery', 'engraving', 'relic']).toContain(bays[3].kind);
      expect(shop.services[0]).toEqual({ id: 'cull', sold: false });
      expect(new Set(face(shop)).size).toBe(4);
      expect(shop.stock).toHaveLength(1);
      // The relic bay's, and now and then a second in the fourth bay.
      const second = bays[3].kind === 'relic';
      expect(shop.relics).toHaveLength(second ? 2 : 1);
      expect(shop.stones.length + shop.services.length + shop.engravings.length + shop.mastery.length).toBe(second ? 2 : 3);
      expect(shop.visit).toEqual({ restocks: 0, studied: false, served: [] });
    }
  });

  it('offers studies somewhat more often than engravings, now and then a second relic, and inscriptions more than services', () => {
    let study = 0;
    let engraving = 0;
    let relic = 0;
    let inscription = 0;
    let service = 0;
    for (let seed = 1; seed <= 300; seed++) {
      const bays = baysOf(visit(seed).shop!);
      if (bays[3].kind === 'mastery') study++;
      else if (bays[3].kind === 'engraving') engraving++;
      else relic++;
      if (bays[2].kind === 'stone') inscription++;
      else service++;
    }
    expect(study).toBeGreaterThan(engraving);
    expect(engraving).toBeGreaterThan(50);
    // About a third of the fourth bays.
    expect(relic).toBeGreaterThan(70);
    expect(relic).toBeLessThan(130);
    expect(inscription).toBeGreaterThan(service);
    expect(service).toBeGreaterThan(60);
  });

  it('Playtest 8 · never offers an owned relic, nor a relic an Omen already set out', () => {
    legacyPool();
    const owned = RELIC_IDS.slice(0, 40);
    for (let seed = 1; seed <= 40; seed++) {
      const shop = omenVisit(seed, { relics: owned, relicsAcquired: owned }).shop!;
      expect(shop.bonus).toHaveLength(1);
      const ids = [...shop.relics, ...(shop.bonus ?? [])].map((offer) => offer.id);
      for (const id of ids) expect(owned).not.toContain(id);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });

  it('keeps delayed rewards available through their last useful visit and brings them back in Endless', () => {
    const state = visit(4, { relics: [] });
    const pool = (round: number, endless = false) =>
      inventoryReport({ ...state, round, endless }).pools.relic.map(row => row.id);
    const afterFive = pool(5);
    const afterSix = pool(6);
    const afterSeven = pool(7);
    const afterEight = pool(8);
    expect(afterFive.filter(id => !afterSix.includes(id))).toEqual(['smuggler']);
    expect(afterSeven).toEqual(afterSix);
    expect(afterSeven.filter(id => !afterEight.includes(id)).sort()).toEqual([
      'the-living-board', 'appraiser', 'miser', 'vault', 'survivor', 'merchants-coin', 'the-overflowing-chalice',
    ].sort());
    expect(afterEight).toContain('rain-check');
    expect(pool(9, true)).toEqual(afterFive);
  });

  it('Playtest 8 · applies the same deadline to new bays, restocks, Omen rewards and Appraiser offers', () => {
    legacyPool();
    const state = visit(4);
    const relics = RELIC_IDS.filter(id => !['vault', 'smuggler', 'the-living-board'].includes(id));
    const last = { ...state, relics, round: 8, challenge: { ...state.challenge, extraRelics: 1 } };
    const { shop } = openInventory(last);
    expect(shop.relics).toEqual([]);
    expect(shop.bonus).toEqual([]);
    expect(baysOf(shop)).toHaveLength(4);
    const rolled = restockShop({ ...last, shop });
    expect(rolled.ok).toBe(true);
    expect(rolled.state.shop!.relics).toEqual([]);
  });

  it('does not give an expired income relic as a Cabinet gift', () => {
    const state = visit(4);
    const relics = RELIC_IDS.filter(id => !['the-mint', 'merchants-coin'].includes(id));
    const shop = { ...state.shop!, relics: [{ id: 'the-mint' as const, sold: false }] };
    const buy = (round: number) => buyRelic({ ...state, relics, round, shop, money: 10 }, 0);
    expect(buy(7).state.relics).toContain('merchants-coin');
    const last = buy(8);
    expect(last.ok).toBe(true);
    expect(last.state.relics).not.toContain('merchants-coin');
  });

  it('Playtest 8 · fills a bay with nothing usable from its fallbacks, and marks the stand-in', () => {
    legacyPool();
    const shop = visit(4, { relics: [...RELIC_IDS], relicsAcquired: [...RELIC_IDS] }).shop!;
    const bays = baysOf(shop);
    expect(bays).toHaveLength(4);
    expect(bays[1].standIn).toBe(true);
    expect(WORKSHOP_CONFIG.bays[1].fallback).toContain(bays[1].kind);
    expect(new Set(face(shop)).size).toBe(4);
  });

  it('Playtest 8 · offers an inscription only where some stone lacks it, and an engraving only where a point is open', () => {
    legacyPool();
    const base = visit(5);
    // Every stone carries every inscription but sapphire.
    const carried = SPECIAL_TYPES.filter((type) => type !== 'sapphire');
    const inscribed = {
      ...base,
      bag: base.bag.map((stone) => ({ ...stone, type: carried[0], enhancements: carried.slice(1) })),
      hand: base.hand.map((stone) => ({ ...stone, type: carried[0], enhancements: carried.slice(1) })),
      discard: [],
    };
    const types = new Set(draws(inscribed, 80, 'stone'));
    expect([...types]).toEqual(['sapphire']);

    // Every point carries every engraving: no engraving, and the fourth bay holds a study or a relic.
    const engraved = { ...base, engravings: base.engravings.map(() => [...ENGRAVING_IDS]) };
    expect(draws(engraved, 80, 'engraving')).toHaveLength(0);
    for (let seed = 1; seed <= 80; seed++) {
      const fourth = baysOf(rollBays(engraved, { state: seed * 7919 }, null).shop)[3];
      expect(['mastery', 'relic']).toContain(fourth.kind);
    }
  });

  it('draws the same case whether or not the practitioner can afford it', () => {
    const base = visit(6);
    const rng = { state: 4242 };
    expect(rollBays({ ...base, money: 0 }, rng, null)).toEqual(rollBays({ ...base, money: 999 }, rng, null));
  });

  it('keeps a bought ware sold in its bay until the case is restocked', () => {
    const opened = { ...visit(7), money: 40 };
    const bought = buyStock(opened, baysOf(opened.shop!)[0].offer);
    expect(bought.ok).toBe(true);
    expect(bought.state.shop?.stock[0].sold).toBe(true);
    expect(baysOf(bought.state.shop!)).toEqual(baysOf(opened.shop!));
    const restocked = restockShop(bought.state).state;
    expect(restocked.shop?.stock[0].sold).toBe(false);
  });
});

describe('restocking', () => {
  it('starts each visit free and increases the price by $2 without a cap', () => {
    let state = { ...visit(8), money: 100 };
    const costs: number[] = [];
    for (let restock = 0; restock < 5; restock++) {
      const before = state.money;
      expect(restockCost(state.shop)).toBe(restock * 2);
      state = restockShop(state).state;
      costs.push(before - state.money);
    }
    expect(costs).toEqual([0, 2, 4, 6, 8]);
    expect(state.shop?.visit?.restocks).toBe(5);
    expect(restockCost(state.shop)).toBe(10);
    // No cap: a sixth restock is simply dearer.
    expect(restockShop(state).state.money).toBe(state.money - 10);

    const next = setTarget(leaveShop(state), 0);
    expect(next.phase).toBe('shop');
    expect(next.shop?.visit?.restocks).toBe(0);
    expect(restockCost(next.shop)).toBe(0);
  });

  it('adds a free restock when Favor is bought late without resetting the paid price', () => {
    const start = visit(3, { money: 50, relics: [] });
    const paid = restockShop(restockShop(start).state).state;
    expect(restockCost(paid.shop)).toBe(4);
    const bought = buyRelic({
      ...paid,
      shop: { ...paid.shop!, relics: [{ id: 'shopkeepers-favor', sold: false }] },
    }, 0);
    expect(bought.ok).toBe(true);
    const extra = restockShop(bought.state);
    expect(extra.ok).toBe(true);
    expect(extra.state.money).toBe(bought.state.money);
    expect(restockCost(extra.state.shop, extra.state.relics)).toBe(4);
    const fresh = setTarget(leaveShop(extra.state), 0);
    expect(restockShop(restockShop(fresh).state).state.money).toBe(fresh.money);
  });

  it('refuses without the fee or outside the Workshop, and charges nothing then', () => {
    const first = restockShop({ ...visit(9), money: 0 });
    expect(first.ok).toBe(true);
    expect(first.state.money).toBe(0);
    const opened = first.state;
    const refused = restockShop(opened);
    expect(refused.ok).toBe(false);
    expect(refused.reason).toBe('funds');
    expect(refused.state).toBe(opened);
    const playing = createRun(9);
    expect(restockShop({ ...playing, money: 50 }).reason).toBe('bad-shop');
    // Exactly enough is enough.
    expect(restockShop({ ...opened, money: 1 }).reason).toBe('funds');
    expect(restockShop({ ...opened, money: 2 }).state.money).toBe(0);
  });

  it('replaces all four bays and keeps the cull, the Omen relics and the visit', () => {
    let state: GameState = { ...omenVisit(10), money: 200 };
    expect(state.shop?.bonus).toHaveLength(1);
    const bonus = state.shop!.bonus!.map((offer) => ({ ...offer }));
    // Cull a stone, buy a study (if offered) and a service (if offered).
    state = buyService(state, 0, allStones(state)[0].id, null).state;
    state = { ...state, shop: { ...state.shop!, mastery: [{ id: 'linked', sold: false }] } };
    state = buyMastery(state, 0).state;
    const visitBefore = state.shop!.visit!;
    expect(visitBefore.served).toEqual(['cull']);
    expect(visitBefore.studied).toBe(true);

    const restocked = restockShop(state).state;
    const shop = restocked.shop!;
    expect(shop.services[0]).toEqual({ id: 'cull', sold: true });
    expect(shop.bonus).toEqual(bonus);
    expect(shop.visit).toEqual({ ...visitBefore, restocks: 1 });
    expect(shop.mastery).toHaveLength(0);
    expect(baysOf(shop)).toHaveLength(4);
    expect(baysOf(shop).every((bay) => bay.offer >= 0)).toBe(true);
    for (const bay of baysOf(shop)) expect(bay.kind).not.toBe('mastery');
    // The cull stays refused for the visit, however often the case is restocked.
    expect(buyService(restocked, 0, allStones(restocked)[0].id, null).reason).toBe('sold');
  });

  it('never offers a service already done this visit, after any number of restocks', () => {
    let state: GameState = { ...visit(11), money: 500 };
    state = {
      ...state,
      shop: { ...state.shop!, services: [state.shop!.services[0], { id: 'polish', sold: false }] },
    };
    state = buyService(state, 1, allStones(state)[0].id, null).state;
    expect(state.shop?.visit?.served).toEqual(['polish']);
    for (let restock = 0; restock < 12; restock++) {
      state = restockShop({ ...state, money: 500 }).state;
      expect(state.shop!.services.slice(1).map((offer) => offer.id)).not.toContain('polish');
    }
  });

  it('keeps the Omen relic buyable as its own ware, at the usual price, through restocks', () => {
    let state: GameState = { ...omenVisit(12), money: 30 };
    state = restockShop(state).state;
    const id = state.shop!.bonus![0].id;
    const bought = buyRelic(state, 0, true);
    expect(bought.ok).toBe(true);
    expect(bought.state.relics).toContain(id);
    expect(bought.state.money).toBe(state.money - relicPrice(id));
    expect(bought.state.shop?.bonus?.[0].sold).toBe(true);
    expect(buyRelic(bought.state, 0, true).reason).toBe('sold');
    let after = bought.state;
    for (let restock = 0; restock < 6; restock++) {
      after = restockShop({ ...after, money: 99 }).state;
      expect(after.shop?.bonus).toEqual([{ id, sold: true }]);
      expect(after.shop?.relics.map((offer) => offer.id)).not.toContain(id);
    }
  });

  it('leaves The Bargain unspent and The Piece of Eight uncounted', () => {
    const opened = { ...visit(13), money: 30, relics: ['the-bargain', 'the-dividend'] as RelicId[] };
    const restocked = restockShop(restockShop(opened).state).state;
    expect(restocked.money).toBe(28);
    expect(restocked.memory.bargain).toBe(false);
    expect(restocked.memory.spent).toBe(opened.memory.spent);
    // The first service is still free after a restock.
    const served = buyService(
      { ...restocked, shop: { ...restocked.shop!, services: [restocked.shop!.services[0]] } },
      0,
      allStones(restocked)[0].id,
      null,
    );
    expect(served.ok).toBe(true);
    expect(served.state.money).toBe(restocked.money);
    expect(served.state.memory.bargain).toBe(true);
    // And a restock after The Bargain is spent does not bring it back.
    expect(restockShop(served.state).state.memory.bargain).toBe(true);
  });

  it('says nothing about the practitioner, and never lays out the same case twice running', () => {
    let state: GameState = { ...doubleBuild(14), money: 9999 };
    for (let restock = 0; restock < 60; restock++) {
      const next = restockShop(state).state;
      expect(next.affinity).toEqual(state.affinity);
      expect(face(next.shop!)).not.toEqual(face(state.shop!));
      state = { ...next, money: 9999 };
    }
  });

  it('is deterministic, and survives a round trip through JSON', () => {
    const opened = { ...visit(15), money: 40 };
    const copy = JSON.parse(JSON.stringify(opened)) as GameState;
    expect(copy).toEqual(opened);
    expect(restockShop(copy)).toEqual(restockShop(opened));
    const twice = restockShop(restockShop(opened).state).state;
    const twiceCopy = JSON.parse(JSON.stringify(restockShop(opened).state)) as GameState;
    expect(restockShop(twiceCopy).state).toEqual(twice);
  });

  it('opens an older shop that has no bays', () => {
    const shop: Shop = {
      stones: [{ type: 'amber', sold: false }],
      stock: [],
      relics: [{ id: 'twin-crown', sold: false }],
      engravings: [],
      mastery: [{ id: 'double', sold: false }],
      services: [{ id: 'cull', sold: false }, { id: 'dye', sold: false }],
    };
    expect(baysOf(shop).map((bay) => bay.kind)).toEqual(['relic', 'stone', 'service', 'mastery']);
    const state = { ...visit(16), money: 20, shop };
    const restocked = restockShop(state);
    expect(restocked.ok).toBe(true);
    expect(baysOf(restocked.state.shop!)).toHaveLength(4);
    expect(restocked.state.shop?.visit?.restocks).toBe(1);
  });
});

describe('the practitioner’s leanings', () => {
  it('starts every Attempt neutral, and reads nothing from thin evidence', () => {
    expect(createRun(1).affinity).toEqual(emptyAffinity());
    expect(behaviour(emptyAffinity())).toEqual({});
    expect(behaviour({ banked: { double: 3 }, pending: {} })).toEqual({});
    expect(Object.keys(behaviour({ banked: { double: 30 }, pending: {} }))).toEqual(['double']);
  });

  it('rises in influence from a fifth to three-fifths, smoothly, and holds beyond the Ninth', () => {
    expect(influence(1)).toBeCloseTo(0.2);
    expect(influence(2)).toBeCloseTo(0.2);
    expect(influence(5)).toBeCloseTo(0.4);
    expect(influence(8)).toBeCloseTo(0.6);
    expect(influence(9)).toBeCloseTo(0.6);
    expect(influence(30)).toBeCloseTo(0.6);
    for (let round = 1; round < 12; round++) {
      expect(influence(round + 1)).toBeGreaterThanOrEqual(influence(round));
      expect(influence(round + 1) - influence(round)).toBeLessThan(0.1);
    }
  });

  it('bounds every multiplier, never below 1, and keeps relics the least swayed', () => {
    for (const kind of ['stock', 'relic', 'stone', 'service', 'engraving', 'mastery'] as const) {
      expect(affinityMultiplier(kind, 0, 0)).toBe(1);
      expect(affinityMultiplier(kind, 1, 1)).toBeLessThanOrEqual(WORKSHOP_CONFIG.cap);
      expect(affinityMultiplier(kind, 0.5, 0.2)).toBeGreaterThan(1);
    }
    expect(affinityMultiplier('relic', 0.5, 0.3)).toBeLessThan(affinityMultiplier('stock', 0.5, 0.3));
    expect(affinityMultiplier('stock', 0.5, 0.3)).toBeLessThan(affinityMultiplier('mastery', 0.5, 0.3));
  });

  it('favours what the practitioner uses, without ever shutting anything out', () => {
    const leaning = doubleBuild();
    // The same collection with no innate abilities, no relics, no mastery and no record.
    const plainStones = (stones: GameState['bag']) => stones.map((stone) => ({ ...stone, intrinsic: 'stone' as const }));
    const plain = {
      ...leaning,
      bag: plainStones(leaning.bag),
      hand: plainStones(leaning.hand),
      relics: [],
      relicsAcquired: [],
      mastery: visit(3).mastery,
      affinity: emptyAffinity(),
    };
    const rolls = 1500;
    const share = (state: GameState) => {
      const studies = draws(state, rolls, 'mastery');
      return { double: studies.filter((id) => id === 'double').length / studies.length, studies };
    };
    const leaned = share(leaning);
    const neutral = share(plain);
    // Nine studies, drawn evenly when nothing leans: about one in nine.
    expect(neutral.double).toBeGreaterThan(0.075);
    expect(neutral.double).toBeLessThan(0.15);
    expect(leaned.double).toBeGreaterThan(neutral.double * 1.35);
    // Never anything like a guarantee.
    expect(leaned.double).toBeLessThan(0.45);
    const report = inventoryReport(leaning).pools.mastery;
    const strongest = report.reduce((best, row) => (row.multiplier > best.multiplier ? row : best));
    // Rows name the study's kind first: "study double", "advanced double", "breakthrough double".
    expect(strongest.id.split(' ')[1]).toBe('double');
    // Even leaning hard, every study still turns up.
    for (const id of FORMATION_IDS) expect(leaned.studies).toContain(id);
  });

  it('never moves rarity: the same stream rolls the same rarities, leaning or not', () => {
    const leaning = doubleBuild(17);
    const plain = { ...leaning, affinity: emptyAffinity(), relics: [], relicsAcquired: [], mastery: visit(17).mastery };
    // Same Measure for both: the odds of each rarity move with the Measure, never with the leanings.
    const tally = (state: GameState) => {
      const relics: Rarity[] = [];
      const stones: Rarity[] = [];
      for (let seed = 1; seed <= 300; seed++) {
        const { shop } = rollBays(state, { state: seed * 104729 }, null);
        relics.push(...shop.relics.map((offer) => RELIC_DEFS[offer.id].rarity));
        stones.push(...shop.stock.map((offer) => offer.stone.rarity!));
      }
      return { relics, stones };
    };
    const a = tally(leaning);
    const b = tally(plain);
    // The two hold different relics (the leaning one owns two), so compare rarities, draw by draw.
    expect(a.stones).toEqual(b.stones);
    expect(a.relics).toEqual(b.relics);
  });

  it('fades with a half-life of a few Measures, so a change of direction is soon read', () => {
    let affinity = emptyAffinity();
    for (let measure = 0; measure < 4; measure++) {
      affinity = bank({ ...affinity, pending: { double: 10 } });
    }
    expect(behaviour(affinity).double).toBeGreaterThan(0.5);
    const before = affinity.banked.double!;
    const faded = bank(bank(affinity));
    expect(faded.banked.double! / before).toBeCloseTo(Math.pow(0.5, 2 / 2.5), 3);
    for (let measure = 0; measure < 4; measure++) {
      affinity = bank({ ...affinity, pending: { spectrum: 12 } });
    }
    const reading = behaviour(affinity);
    expect(reading.spectrum).toBeGreaterThan(reading.double!);
  });

  it('counts only scoring, forgets a Measure begun again, and lets a purchase count a little', () => {
    const run = asOrdinary(createRun(18));
    const ids = colorsBySize(run)[0].ids;
    const ready = arrange(run, { hand: [ids[2], ids[3]], board: { 0: ids[0], 1: ids[1] }, target: 9999 });
    const quiet = placeStone(ready, 1, 12);
    expect(quiet.ok).toBe(true);
    expect(quiet.state.affinity).toEqual(ready.affinity);
    const scored = placeStone(ready, 0, 2);
    expect(scored.score?.mills.length).toBeGreaterThan(0);
    expect(scored.state.affinity?.pending.simple).toBeGreaterThan(0);
    expect(scored.state.affinity?.pending.place).toBeGreaterThan(0);
    expect(scored.state.affinity?.banked).toEqual(ready.affinity?.banked);
    expect(restartRound(scored.state).affinity?.pending).toEqual({});
    expect(forgetPending(scored.state.affinity).banked).toEqual(scored.state.affinity?.banked);

    const bought = invest(emptyAffinity(), { double: 1, shared: 0.5 });
    expect(bought.banked).toEqual({ double: 0.4, shared: 0.2 });
    expect(behaviour(bought)).toEqual({});
  });

  it('reads the build afresh, so a culled stone stops counting at once', () => {
    const base = visit(19);
    const plain = (stones: GameState['bag']) => stones.map((stone) => ({ ...stone, intrinsic: 'stone' as const }));
    const ember = { ...base.bag[0], intrinsic: 'ember' as const };
    const holding = { ...base, bag: [ember, ...plain(base.bag.slice(1))], hand: plain(base.hand), discard: plain(base.discard) };
    expect(buildSignals(holding)['innate:ember']).toBeGreaterThan(0);
    const culled = buyService({ ...holding, money: 20 }, 0, ember.id, null);
    expect(culled.ok).toBe(true);
    expect(buildSignals(culled.state)['innate:ember'] ?? 0).toBe(0);
  });

  it('keeps nothing between Attempts', () => {
    const first = visit(20);
    // Play a long, leaning Attempt with another seed in between.
    let other: GameState = { ...doubleBuild(21), money: 999 };
    for (let restock = 0; restock < 10; restock++) other = restockShop(other).state;
    const again = visit(20);
    expect(again.shop).toEqual(first.shop);
    expect(again.affinity).toEqual(first.affinity);
    expect(createRun(20).affinity).toEqual(emptyAffinity());
  });

  it('tags every ware in the game, and only with known tags', () => {
    const known = new Set<string>(SYNERGY_TAGS);
    const tables = [STOCK_TAGS, INSCRIPTION_TAGS, SERVICE_TAGS, ENGRAVING_TAGS, STUDY_TAGS, RELIC_TAGS] as Record<string, Record<string, number>>[];
    for (const table of tables) {
      for (const tags of Object.values(table)) {
        for (const [tag, weight] of Object.entries(tags)) {
          expect(known.has(tag) || tag.startsWith('innate:')).toBe(true);
          expect(weight).toBeGreaterThan(0);
          expect(weight).toBeLessThanOrEqual(1);
        }
      }
    }
    for (const id of RELIC_IDS) expect(RELIC_TAGS[id]).toBeDefined();
    for (const id of ENGRAVING_IDS) expect(ENGRAVING_TAGS[id]).toBeDefined();
    for (const id of FORMATION_IDS as FormationId[]) expect(STUDY_TAGS[id]).toBeDefined();
    for (const type of SPECIAL_TYPES) expect(INSCRIPTION_TAGS[type]).toBeDefined();
  });
});

describe('the developer’s report', () => {
  it('Playtest 8 · reads without drawing or changing anything', () => {
    legacyPool();
    const state = { ...doubleBuild(22), money: 30 };
    const frozen = JSON.stringify(state);
    const report = inventoryReport(state);
    expect(JSON.stringify(state)).toBe(frozen);
    expect(report.measure).toBe(9);
    expect(report.influence).toBeCloseTo(0.6);
    expect(report.nextRestock).toBe(0);
    expect(report.bays).toHaveLength(4);
    expect(report.pools.mastery.find((row) => row.id === 'study double')!.multiplier).toBeGreaterThan(1);
    // Double Mill IV is ready for its First Breakthrough; Linked Mill I is not.
    expect(report.pools.mastery.some((row) => row.id === 'breakthrough double')).toBe(true);
    expect(report.pools.mastery.some((row) => row.id === 'breakthrough linked')).toBe(false);
    expect(report.rejected).toContain('relic twin-crown: owned');
    // The same state still rolls the same case afterwards.
    expect(openInventory(state)).toEqual(openInventory(JSON.parse(frozen) as GameState));
  });
});
