import { describe, expect, it } from 'vitest';
import { RELIC_DEFS } from '../src/game/defs';
import { allStones, buyMastery, createRun, setTarget } from '../src/game/game';
import { progressOf } from '../src/game/mastery';
import type { GameState, RelicId, ShopMasteryOffer, Stone } from '../src/game/types';
import { detailFor, servicePickMarkup, stonePickMarkup, type Model } from '../src/view';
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
    freeService: false, picking: null, eligible: game.bag, ...extra,
  } as unknown as Model;
}

/** The study offered alone in the study bay. */
function studying(game: GameState, offer: ShopMasteryOffer): GameState {
  return { ...game, shop: { ...game.shop!, mastery: [offer], visit: { ...game.shop!.visit!, studied: false } } };
}

/** The rule a study card says, as the panel under the stand shows it. */
const ruleOf = (detail: string): string => detail.match(/<div class="detail-rule">([\s\S]*?)<\/div>/)?.[1] ?? '';

describe('Workshop descriptions leave combinations to the player', () => {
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
    expect(ruleOf(furnace)).toBe(RELIC_DEFS.furnace.effect);
    expect(furnace).not.toMatch(/kin-bag|Works with/);
    expect(ruleOf(detailFor(model, { kind: 'relic', offer: 1 }))).toContain('Adds 1 stone.');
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
