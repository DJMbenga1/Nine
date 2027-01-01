import { describe, expect, it } from 'vitest';
import { BALANCE_PRESETS, DEFAULT_BALANCE, DISCARD_VALUES, PRICES, RELIC_DEFS, WHETSTONE_GROWTH, clearReward, inscriptionPrice, useBalance } from '../src/game/defs';
import { allStones, buyRelic, buyService, buyStock, buyStone, chooseCrucible, createRun, crucibleTargets, forceChallenge, setTarget } from '../src/game/game';
import type { GameState, RelicId, Stone } from '../src/game/types';
import { detailFor, keptMarkup, servicePickMarkup, stonePickMarkup, tipHtml, type Model } from '../src/view';
import { asOrdinary } from './helpers';

/** A plain Attempt, its first Measure kept at once, standing in the Workshop. */
function workshop(relics: RelicId[] = [], money = 50): GameState {
  const state = asOrdinary(createRun(101, { keepsakes: false, challenges: false }));
  const kept = setTarget({ ...state, relics, relicsAcquired: relics, auspices: [] }, 0);
  expect(kept.phase).toBe('shop');
  return { ...kept, money };
}

/** The little of the view's model that the Workshop's panels read, taken from the game as the controller takes it. */
function modelOf(game: GameState, extra: Partial<Model> = {}): Model {
  return {
    shop: game.shop, money: game.money, round: game.round, relics: game.relics, stones: allStones(game),
    freeService: false, picking: null, eligible: game.bag, ...extra,
  } as unknown as Model;
}

describe('K30: an inscription is shown at the price it is sold for', () => {
  const hematite = (money: number) => {
    const game = workshop([], money);
    return { ...game, shop: { ...game.shop!, stones: [{ type: 'hematite' as const, sold: false }] } };
  };

  it('prices Hematite at $3 on the stand, and says $2 is $1 short', () => {
    expect(inscriptionPrice('hematite')).toBe(PRICES.stone);
    const price = inscriptionPrice('hematite');
    const poor = hematite(price - 1);
    const detail = detailFor(modelOf(poor), { kind: 'stone', offer: 0 });
    expect(detail).toContain(`<b>$${price}</b></button>`);
    expect(detail).toContain('aria-disabled="true" data-why="short $1"');
    // The engine agrees: $2 does not buy it.
    expect(buyStone(poor, 0, poor.bag[0].id)).toMatchObject({ ok: false, reason: 'funds' });
  });

  it('tells the purse after as the engine leaves it, and the tray names the same price', () => {
    const game = hematite(10);
    const detail = detailFor(modelOf(game), { kind: 'stone', offer: 0 });
    const bought = buyStone(game, 0, game.bag[0].id);
    expect(bought.ok).toBe(true);
    expect(detail).toContain(`will have $${bought.state.money} after`);
    const tray = stonePickMarkup(modelOf(game, { picking: { kind: 'stone', offer: 0 } }));
    expect(tray).toContain(`Inscription · Hematite · $${inscriptionPrice('hematite')}</p>`);
  });

  it('keeps the usual inscriptions at the usual price', () => {
    const game = workshop([], 10);
    const shop = { ...game.shop!, stones: [{ type: 'golden' as const, sold: false }] };
    const detail = detailFor(modelOf({ ...game, shop }), { kind: 'stone', offer: 0 });
    expect(detail).toContain(`<b>$${PRICES.stone}</b></button>`);
    expect(detail).toContain(`will have $${10 - PRICES.stone} after`);
  });
});

describe('a relic on the stand that is already owned', () => {
  // The Divining Rod can bring a relic that was on the stand beside it.
  const offered = (id: RelicId, relics: RelicId[], money = 50) => {
    const game = workshop(relics, money);
    return { ...game, shop: { ...game.shop!, relics: [{ id, sold: false }] } };
  };
  const detail = (game: GameState) => detailFor(modelOf(game), { kind: 'relic', offer: 0 });

  it('cannot be bought, and says why', () => {
    for (const money of [50, 0]) {
      const game = offered('kings-decree', ['divining-rod', 'kings-decree'], money);
      expect(buyRelic(game, 0).ok).toBe(false);
      expect(detail(game)).toContain('aria-disabled="true" data-why="already owned"');
      expect(detail(game)).toContain('You already own this relic.');
      expect(detail(game)).not.toContain('Copy 2');
    }
  });

  it('is sold again where another copy works, and when it is not owned', () => {
    for (const game of [offered('whetstone', ['whetstone']), offered('kings-decree', ['divining-rod'])]) {
      expect(buyRelic(game, 0).ok).toBe(true);
      expect(detail(game)).not.toContain('aria-disabled');
      expect(detail(game)).toContain('Your purse');
    }
  });

  it('is only sold once it has been bought', () => {
    const game = offered('kings-decree', ['kings-decree']);
    const sold = { ...game, shop: { ...game.shop, relics: [{ id: 'kings-decree' as const, sold: true }] } };
    expect(detail(sold)).toContain('Sold. Restock to see new items.');
  });
});

describe('K31: a new stone in the case shows Whetstone\'s edge', () => {
  const offered = (relics: RelicId[]) => {
    const game = workshop(relics, 50);
    const stone: Stone = { id: 'case-stone', color: 'red', type: 'ordinary', intrinsic: 'stone', baseValue: 10 };
    return { ...game, shop: { ...game.shop!, stock: [{ stone, price: 3, sold: false }] } };
  };

  it('explains Prismatic stones in stock and on inspection without hiding intrinsic effects', () => {
    const game = offered([]);
    const stone = game.shop.stock[0].stone;
    const detail = () => detailFor(modelOf(game), { kind: 'stock', offer: 0 });
    const tip = () => tipHtml({ dataset: { ...stone, tip: 'stone', base: '10' }, closest: () => null } as unknown as HTMLElement, null);
    expect(tip()).toContain('No ability');
    stone.color = 'prismatic';
    for (const html of [detail(), tip()]) {
      expect(html).toContain('Counts as any color.');
      expect(html).not.toContain('No ability');
    }
    stone.intrinsic = 'ember';
    for (const html of [detail(), tip()]) {
      expect(html).toContain('Counts as any color.');
      expect(html).toContain('scores three times');
    }
  });

  it('says the base the stone will have once bought', () => {
    const game = offered(['whetstone']);
    const detail = detailFor(modelOf(game), { kind: 'stock', offer: 0 });
    const bought = buyStock(game, 0);
    const stone = allStones(bought.state).find((entry) => entry.id === bought.state.reserved?.[0]);
    expect(stone?.baseValue).toBe(10 + WHETSTONE_GROWTH);
    expect(detail).toContain(`base ${10 + WHETSTONE_GROWTH} (10 and ${WHETSTONE_GROWTH} from ${RELIC_DEFS.whetstone.name})`);
  });

  it('adds Whetstone and The Inheritance alike, as buyStock does', () => {
    const game = offered(['whetstone', 'the-inheritance']);
    const detail = detailFor(modelOf(game), { kind: 'stock', offer: 0 });
    const bought = buyStock(game, 0);
    const stone = allStones(bought.state).find((entry) => entry.id === bought.state.reserved?.[0]);
    expect(stone!.baseValue).toBeGreaterThan(10 + WHETSTONE_GROWTH);
    expect(detail).toContain(`base ${stone!.baseValue} (10, ${WHETSTONE_GROWTH} from ${RELIC_DEFS.whetstone.name} and `);
  });

  it('says nothing more without it', () => {
    const detail = detailFor(modelOf(offered([])), { kind: 'stock', offer: 0 });
    expect(detail).toMatch(/base 10\. /);
  });
});

describe('K32: The Copper Alembic never promises a transfer the cull refuses', () => {
  it('names no heir that already carries the inscription chosen', () => {
    const game = workshop(['the-copper-crucible'], 50);
    const [victim, heir] = game.bag;
    const bag = game.bag.map((entry) => (entry.id === victim.id ? { ...entry, type: 'ruby' as const, enhancements: ['golden' as const] }
      : entry.id === heir.id ? { ...entry, type: 'golden' as const } : entry));
    const marked: GameState = { ...game, bag };
    const cull = marked.shop!.services.findIndex((offer) => offer.id === 'cull');
    expect(cull).toBeGreaterThanOrEqual(0);
    // The heir may take Growth, but not the Gilded it already carries.
    expect(crucibleTargets(marked, victim.id, 'ruby')).toContain(heir.id);
    expect(crucibleTargets(marked, victim.id, 'golden')).not.toContain(heir.id);
    expect(buyService(marked, cull, victim.id, null, { inscription: 'golden', to: heir.id })).toMatchObject({ ok: false, reason: 'bad-target' });
    const tray = (inscription: 'ruby' | 'golden') => servicePickMarkup(modelOf(marked, {
      picking: { kind: 'service', offer: cull, stoneId: victim.id, color: null, crucible: { inscription, to: heir.id } },
    }));
    expect(tray('ruby')).toContain('Its Growth passes to');
    expect(tray('golden')).not.toContain('passes to');
    // A cull with no heir goes through, the Gilded going with the stone.
    expect(buyService(marked, cull, victim.id, null).ok).toBe(true);
  });

  it('lets the heir go when the tray switches to an inscription it already carries, and keeps one that lacks it', () => {
    const game = workshop(['the-copper-crucible'], 50);
    const [victim, heir, plain] = game.bag;
    const bag = game.bag.map((entry) => (entry.id === victim.id ? { ...entry, type: 'ruby' as const, enhancements: ['golden' as const] }
      : entry.id === heir.id ? { ...entry, type: 'golden' as const } : entry));
    const marked: GameState = { ...game, bag };
    const cull = marked.shop!.services.findIndex((offer) => offer.id === 'cull');
    // The tray opens on the culled stone's first inscription, with no heir; the Gilded stone is chosen for Growth.
    const forGrowth = chooseCrucible(marked, victim.id, { inscription: 'ruby', to: null }, 'heir', heir.id);
    expect(forGrowth).toEqual({ inscription: 'ruby', to: heir.id });
    // Switching to Gilded lets it go, and the job then goes through.
    const forGilded = chooseCrucible(marked, victim.id, forGrowth, 'type', 'golden');
    expect(forGilded).toEqual({ inscription: 'golden', to: null });
    expect(buyService(marked, cull, victim.id, null).ok).toBe(true);
    // A plain heir can take either, and stays through the switch; pressed again, it is let go.
    const plainHeir = chooseCrucible(marked, victim.id, { inscription: 'ruby', to: plain.id }, 'type', 'golden');
    expect(plainHeir).toEqual({ inscription: 'golden', to: plain.id });
    expect(buyService(marked, cull, victim.id, null, { inscription: 'golden', to: plain.id }).ok).toBe(true);
    expect(chooseCrucible(marked, victim.id, plainHeir, 'heir', plain.id)).toEqual({ inscription: 'golden', to: null });
  });
});

describe('K34: the record of a kept Measure counts The Faithful Obol', () => {
  it('lists the interest and adds it to what went to the purse', () => {
    const state = asOrdinary(createRun(101, { keepsakes: false, challenges: false }));
    const before = { ...state, relics: ['merchants-coin' as RelicId], relicsAcquired: ['merchants-coin' as RelicId], auspices: [], money: 15 };
    const kept = setTarget(before, 0);
    const record = kept.lastMeasure!;
    expect(record.interest).toBeGreaterThan(0);
    const html = keptMarkup({ measure: record, folded: false, onward: 'workshop', purse: kept.money }, 'Classic');
    const paid = kept.money - before.money;
    expect(html).toContain(`Money earned<b>$${paid}</b>`);
    expect(html).toContain(`<span>From ${RELIC_DEFS['merchants-coin'].name}</span><b>+$${record.interest}</b>`);
  });

  it('reads a record kept without it as before', () => {
    const state = asOrdinary(createRun(101, { keepsakes: false, challenges: false }));
    const kept = setTarget({ ...state, relics: [], relicsAcquired: [], auspices: [], money: 15 }, 0);
    const html = keptMarkup({ measure: kept.lastMeasure!, folded: false, onward: 'workshop', purse: kept.money }, 'Classic');
    expect(html).not.toContain(RELIC_DEFS['merchants-coin'].name);
  });
});

describe('K35: the documented payouts are the ones paid', () => {
  it('pays $6 and $1 for each action left, up to $3, under the default balance', () => {
    useBalance(DEFAULT_BALANCE);
    expect(BALANCE_PRESETS[DEFAULT_BALANCE].clearReward).toMatchObject({ base: 6, cap: 3, step: 1 });
    expect([0, 1, 2, 3, 4].map(clearReward)).toEqual([6, 7, 8, 9, 9]);
  });

  it('grows a replacement by the Inkwell\'s own figure', () => {
    expect(RELIC_DEFS['the-inkwell'].effect).toContain(`+${DISCARD_VALUES.inkwell} base value`);
  });
});

it('reports the actual margin when the score is between multiples of the target', () => {
  const cleared = setTarget(createRun(101, { keepsakes: false, challenges: false }), 0);
  const measure = { ...cleared.lastMeasure!, score: '379', target: '100' };
  const html = keptMarkup({ measure, folded: false, onward: 'workshop', purse: cleared.money }, 'Classic');
  expect(html).toContain('279');
  expect(html).toContain('points above target');
  expect(html).not.toContain('three times the target');
});

it('keeps the Greater Omen relic reward in the purse list above the record buttons', () => {
  const run = forceChallenge(createRun(101), { omens: ['broken-serpent'] });
  const cleared = setTarget(run, 0);
  const html = keptMarkup({ measure: cleared.lastMeasure!, folded: false, onward: 'workshop', purse: cleared.money }, 'Classic');
  // The floating musical notes are absolutely positioned at the foot of their parent.
  expect(html).not.toMatch(/<li class="[^"]*\bnote\b/);
  expect(html).toMatch(/From the Omen.*Omen reward · one more relic.*Purse total.*Study the board/s);
});
