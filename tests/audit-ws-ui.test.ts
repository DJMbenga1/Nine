import { describe, expect, it } from 'vitest';
import { BOARD_FORMATIONS, FORMATION_IDS, RELIC_DEFS, SERVICE_DEFS } from '../src/game/defs';
import { allStones, buyMastery, buyService, createRun, restockShop, setTarget } from '../src/game/game';
import { progressOf } from '../src/game/mastery';
import type { GameState, RelicId, ServiceId, ShopMasteryOffer, Stone } from '../src/game/types';
import { bagMarkup, caseMarkup, tipHtml, detailFor, servicePickMarkup, stonePickMarkup, type Model } from '../src/view';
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
    mastery: game.mastery, progress: progressOf(game),
    challenge: { measure: null }, freeService: false, picking: null, eligible: game.bag, ...extra,
  } as unknown as Model;
}

/** The study offered alone in the study bay. */
function studying(game: GameState, offer: ShopMasteryOffer): GameState {
  return { ...game, shop: { ...game.shop!, mastery: [offer], visit: { ...game.shop!.visit!, studied: false } } };
}

/** The rule a study card says, as the panel under the stand shows it. */
const ruleOf = (detail: string): string => detail.match(/<div class="detail-rule">([\s\S]*?)<\/div>/)?.[1] ?? '';

describe('Workshop descriptions leave combinations to the player', () => {
  it('shows the combined Census bonus once on the rack and includes the pending copy in the shop', () => {
    const id = 'the-grand-census';
    const game = workshop([id, id]);
    const model = modelOf(game, {
      phase: 'shop', relicMarks: {},
      shop: { ...game.shop!, relics: [{ id, sold: false }] },
    });
    const perCopy = 2 * (model.stones.length - 1);
    const host = { dataset: { tip: 'relic', relic: id }, closest: () => ({}) } as unknown as HTMLElement;
    const tip = tipHtml(host, model);
    expect(tip).toContain('+4 points for every other stone');
    expect(tip.match(/per stone/g)).toHaveLength(1);
    expect(tip).toContain(`+${2 * perCopy} per stone`);
    expect(caseMarkup(model)).toContain(`+${2 * perCopy} per stone`);
    expect(ruleOf(detailFor(model, { kind: 'relic', offer: 0 }))).toContain(`+${3 * perCopy} per stone`);
  });

  it('counts both the multiplier and the mastery levels for stacked Keystones', () => {
    const rule = caseMarkup(modelOf(workshop(['the-keystone', 'the-keystone'])));
    expect(rule).toContain('×16');
    expect(rule).toContain('raises Bridge mastery by 2 levels');
  });

  it('shows The Compasses without suggesting Threefold Pact or other owned relics', () => {
    const game = workshop(['threefold-pact']);
    const model = modelOf(game, {
      shop: { ...game.shop!, relics: [{ id: 'first-principles', sold: false }] },
    });
    const detail = detailFor(model, { kind: 'relic', offer: 0 });
    expect(ruleOf(detail)).toBe(RELIC_DEFS['first-principles'].effect);
    expect(detail).toContain('data-act="buy-ware"');
    expect(detail).not.toMatch(/Threefold Pact|threefold-pact|ware-kin|Works with/);
  });

  it('omits matching stone counts but keeps counts that determine the purchase effect', () => {
    const game = workshop();
    const model = modelOf(game, {
      stones: [{ ...game.bag[0], intrinsic: 'ember' }],
      shop: { ...game.shop!, relics: [{ id: 'furnace', sold: false }, { id: 'second-creation', sold: false }] },
    });
    const furnace = detailFor(model, { kind: 'relic', offer: 0 });
    expect(ruleOf(furnace)).toContain('No eligible plain Stone in your bag.');
    const eligible = detailFor({ ...model, stones: [game.bag[0]] }, { kind: 'relic', offer: 0 });
    expect(ruleOf(eligible)).toContain('Choose a plain Stone to become an Ember.');
    expect(furnace).not.toMatch(/kin-bag|Works with/);
    expect(ruleOf(detailFor(model, { kind: 'relic', offer: 1 }))).toContain('Adds 1 stone.');
  });
});

describe('The Butcher in the Workshop', () => {
  it('previews the split and keeps each actual gain by stone through restocks', () => {
    const game = workshop(['butcher', 'butcher', 'event-horizon']);
    const [victim, sink] = game.bag;
    victim.baseValue = 17;
    sink.intrinsic = 'void';
    const offer = game.shop!.services.findIndex(entry => entry.id === 'cull');
    const preview = servicePickMarkup(modelOf(game, {
      picking: { kind: 'service', offer, stoneId: victim.id, color: null },
    }));
    expect(preview).toContain('The Butcher');
    expect(preview).toContain('+34 base points');
    expect(preview).toContain('6 stones +4 each');
    expect(preview).toContain('5 stones +2 each');
    const sale = buyService(game, offer, victim.id, null);
    expect(sale.ok).toBe(true);
    expect(sale.state.bag[0].baseValue).toBe(sink.baseValue + 4 + 17);
    const restocked = restockShop(sale.state);
    expect(restocked.ok).toBe(true);
    const stones = [...restocked.state.bag].reverse();
    const bag = bagMarkup(modelOf(restocked.state, { phase: 'shop', stones }));
    expect(bag).toContain('+34 base points');
    expect([...bag.matchAll(/The Butcher \+(\d+)"/g)].map(m => +m[1])).toEqual([2, 2, 2, 2, 2, 4, 4, 4, 4, 4, 4]);
  });

  it('shows unchanged stones for a small cull and stays silent without the relic', () => {
    for (const relics of [[], ['butcher']] as RelicId[][]) {
      const game = workshop(relics);
      game.bag[0].baseValue = 1;
      const sale = buyService(game, 0, game.bag[0].id, null);
      expect(sale.ok).toBe(true);
      const bag = bagMarkup(modelOf(sale.state, { phase: 'shop' }));
      if (!relics.length) expect(bag).not.toContain('The Butcher');
      else {
        expect(bag).toContain('+1 base point');
        expect(bag).toContain('1 stone +1');
        expect(bag).toContain('10 unchanged');
      }
    }
  });
});

describe('K205: a sold study keeps saying what was bought', () => {
  it('shows the levels a Standard Study was bought at, not the ones it raised the formation to', () => {
    const game = studying(workshop(), { id: 'linked', type: 'study', sold: false });
    expect(game.mastery.linked).toBe(1);
    const before = detailFor(modelOf(game), { kind: 'mastery', offer: 0 });
    expect(ruleOf(before)).toContain('Mastery I → II');
    const bought = buyMastery(game, 0);
    expect(bought.ok).toBe(true);
    expect(bought.state.mastery.linked).toBe(2);
    const after = detailFor(modelOf(bought.state), { kind: 'mastery', offer: 0 });
    expect(after).toContain('Sold');
    expect(ruleOf(after)).toBe(ruleOf(before));
    expect(after).not.toContain('Mastery II → III');
    expect(bought.state.shop!.mastery[0]).toMatchObject({ sold: true, at: { level: 1, tier: 0 } });
  });

  it('shows the breakthrough that was bought, not the next one', () => {
    const base = workshop();
    const game = studying({ ...base, mastery: { ...base.mastery, simple: 3 } }, { id: 'simple', type: 'breakthrough', sold: false });
    const before = detailFor(modelOf(game), { kind: 'mastery', offer: 0 });
    expect(ruleOf(before)).toContain('First Breakthrough');
    expect(ruleOf(before)).toContain('×1 → ×2');
    const bought = buyMastery(game, 0);
    expect(bought.ok).toBe(true);
    expect(progressOf(bought.state).breakthroughs.simple).toBe(1);
    const after = detailFor(modelOf(bought.state), { kind: 'mastery', offer: 0 });
    expect(ruleOf(after)).toBe(ruleOf(before));
    expect(after).not.toContain('Second Breakthrough');
    expect(after).not.toContain('Mastery V required');
  });

  it('shows retention for every formation and identifies what its Breakthrough multiplies', () => {
    for (const id of FORMATION_IDS) {
      const game = workshop();
      game.mastery[id] = 3;
      const offer = (type: 'study' | 'breakthrough') => ruleOf(detailFor(
        modelOf(studying(game, { id, type, sold: false })), { kind: 'mastery', offer: 0 }));
      expect(offer('study'), id).toContain('+5 percentage points of standard resonance retention');
      expect(offer('breakthrough'), id).toContain(BOARD_FORMATIONS.includes(id)
        ? 'Mill scores stay the same.' : 'stones and line bonus together.');
    }
  });

  it('shows the full increase for an oversized Perfect Ring study before and after purchase', () => {
    const game = studying(workshop(Array(42).fill('the-rosetta-stone')), { id: 'perfect-ring', type: 'study', sold: false });
    game.mastery['perfect-ring'] = 3;
    game.progress = progressOf(game);
    game.progress.breakthroughs['perfect-ring'] = 1;
    const card = (state: GameState) => ruleOf(detailFor(modelOf(state), { kind: 'mastery', offer: 0 }));
    const before = card(game);
    expect(before).toContain('+26388279066624000 → +35184372088832000');
    expect(before).toContain('+8796093022208000 points per Perfect Ring award');
    const bought = buyMastery(game, 0);
    expect(bought.ok).toBe(true);
    expect(card(bought.state)).toBe(before);
  });

  it('draws an unsold study from the formation as it stands', () => {
    const base = workshop();
    const game = studying({ ...base, mastery: { ...base.mastery, linked: 2 } }, { id: 'linked', type: 'study', sold: false, at: { level: 1, tier: 0 } });
    expect(ruleOf(detailFor(modelOf(game), { kind: 'mastery', offer: 0 }))).toContain('Mastery II → III');
  });
});

/** Every key of a tray that does `act`, as its opening tag. */
const keysOf = (tray: string, act: string): string[] => tray.match(new RegExp(`<button[^>]*data-act="${act}"[^>]*>`, 'g')) ?? [];

/** The color a key's stone carries, and the name it is given. */
const named = (key: string) => ({ color: key.match(/data-color="(\w+)"/)?.[1], label: key.match(/aria-label="([^"]*)"/)?.[1] ?? '' });

describe('K213: a key that chooses a stone says its color', () => {
  const colored = (game: GameState): GameState => {
    const colors = ['red', 'blue', 'green', 'prismatic'] as const;
    return { ...game, bag: game.bag.map((stone, i): Stone => ({ ...stone, color: colors[i % colors.length] })) };
  };

  it('names the color on every stone of a service tray', () => {
    const game = colored(workshop());
    const cull = game.shop!.services.findIndex((offer) => offer.id === 'cull');
    expect(cull).toBeGreaterThanOrEqual(0);
    const tray = servicePickMarkup(modelOf(game, { picking: { kind: 'service', offer: cull, stoneId: null, color: null } }));
    const keys = keysOf(tray, 'service-stone').map(named);
    expect(keys.length).toBe(allStones(game).length);
    expect(new Set(keys.map((key) => key.color)).size).toBe(4);
    for (const key of keys) expect(key.label).toMatch(new RegExp(`, ${key.color}, base \\d+$`));
  });

  it('offers one transfer per distinct inscription on a culled stone', () => {
    const game = workshop(['the-copper-crucible']);
    const victim = game.bag[0];
    victim.type = 'ruby';
    victim.enhancements = ['ruby', 'onyx'];
    const cull = game.shop!.services.findIndex(offer => offer.id === 'cull');
    const initial = servicePickMarkup(modelOf(game, {
      picking: { kind: 'service', offer: cull, stoneId: victim.id, color: null },
    }));
    expect(initial).not.toContain('No other stone can receive');
    const tray = servicePickMarkup(modelOf(game, {
      picking: { kind: 'service', offer: cull, stoneId: victim.id, color: null, crucible: { inscription: 'ruby', to: null } },
    }));
    const keys = keysOf(tray, 'crucible-type');
    expect(keys).toHaveLength(2);
    expect(keys.filter(key => key.includes('aria-pressed="true"'))).toHaveLength(1);
  });

  it('names the color on the heirs The Copper Alembic offers', () => {
    const game = colored(workshop(['the-copper-crucible']));
    const [victim, heir] = game.bag;
    const marked: GameState = { ...game, bag: game.bag.map((stone) => (stone.id === victim.id ? { ...stone, type: 'ruby' as const } : stone)) };
    const cull = marked.shop!.services.findIndex((offer) => offer.id === 'cull');
    const tray = servicePickMarkup(modelOf(marked, {
      picking: { kind: 'service', offer: cull, stoneId: victim.id, color: null, crucible: { inscription: 'ruby', to: heir.id } },
    }));
    const heirs = keysOf(tray, 'crucible-heir').map(named);
    expect(heirs.length).toBeGreaterThan(1);
    for (const key of heirs) expect(key.label).toMatch(new RegExp(`, ${key.color}, base \\d+$`));
  });

  it('names the color on every stone an inscription may be cut into', () => {
    const game = colored(workshop());
    const shop = { ...game.shop!, stones: [{ type: 'golden' as const, sold: false }] };
    const tray = stonePickMarkup(modelOf({ ...game, shop }, { picking: { kind: 'stone', offer: 0 } }));
    const keys = keysOf(tray, 'choose-stone').map(named);
    expect(keys.length).toBe(game.bag.length);
    for (const key of keys) expect(key.label).toMatch(new RegExp(`, ${key.color}, base \\d+$`));
  });
});

describe('Workshop service choices', () => {
  function tray(id: ServiceId, stoneId: string | null, color: Stone['color'] | null = null, extra: Partial<Model> = {}) {
    const game = workshop();
    const stone: Stone = { ...game.bag[0], id: 'marked', intrinsic: 'moonstone', color: 'red', baseValue: 45, type: 'ruby', enhancements: ['golden'] };
    return servicePickMarkup(modelOf(game, {
      stones: [stone, ...game.bag.slice(1)],
      shop: { ...game.shop!, services: [{ id, sold: false }] },
      picking: { kind: 'service', offer: 0, stoneId, color },
      ...extra,
    }));
  }

  it('starts Dye with only the bag, then offers just the other colors for the chosen stone', () => {
    const bag = tray('dye', null);
    expect(bag).toContain('Choose a stone to dye');
    expect(keysOf(bag, 'service-stone').length).toBeGreaterThan(1);
    expect(keysOf(bag, 'service-color')).toHaveLength(0);
    expect(keysOf(bag, 'confirm-service')).toHaveLength(0);
    const review = tray('dye', 'marked');
    expect(review).toContain('Choose a new color');
    expect(review).toContain('Moonstone · Growth · Gilded · Base 45');
    expect(keysOf(review, 'service-stone')).toHaveLength(0);
    expect(keysOf(review, 'service-back')).toHaveLength(1);
    expect(keysOf(review, 'service-color').map(key => named(key).color)).toEqual(['blue', 'green']);
    expect(keysOf(review, 'confirm-service')[0]).toContain('disabled');
    const chosen = tray('dye', 'marked', 'blue');
    expect(keysOf(chosen, 'service-color')[0]).toContain('aria-pressed="true"');
    expect(keysOf(chosen, 'confirm-service')[0]).not.toContain('disabled');
    expect(chosen).toContain(`Dye blue · $${SERVICE_DEFS.dye.price}`);
  });

  it('offers three colors for a prismatic stone and honors a free service', () => {
    const stones: Stone[] = [{ ...workshop().bag[0], id: 'wild', color: 'prismatic' }];
    const review = tray('dye', 'wild', 'red', { stones, freeService: true });
    expect(keysOf(review, 'service-color')).toHaveLength(3);
    expect(review).toContain('Dye red · free');
  });

  it('starts Carve at the color choice with the inherited base value', () => {
    const review = tray('carve', null, null, { relics: ['the-inheritance'] });
    expect(review).toContain('base value 32');
    expect(keysOf(review, 'service-color')).toHaveLength(3);
    expect(keysOf(review, 'service-back')).toHaveLength(0);
    expect(keysOf(review, 'confirm-service')[0]).toContain('disabled');
  });

  it('reviews the value change, the copy or the removal before charging', () => {
    const polish = tray('polish', 'marked');
    expect(polish).toContain('Base 45');
    expect(polish).toContain('Base 55');
    expect(tray('replicate', 'marked')).toContain('Make an exact copy');
    const cull = tray('cull', 'marked', null, { relics: ['devils-contract'] });
    expect(cull).toContain('Gone for the rest of this Attempt');
    expect(cull).toContain('Remove stone · free');
    expect(keysOf(cull, 'service-back')).toHaveLength(1);
  });
});
