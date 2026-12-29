import { describe, expect, it } from 'vitest';
import { RELIC_DEFS, RELIC_IDS, relicPrice } from '../src/game/defs';
import {
  allStones, buyRelic, buyService, chooseNature, createRun, grantRelic,
  leaveShop, natureTargets, pendingNature, setTarget,
} from '../src/game/game';
import { rarityOf, rodNature } from '../src/game/intrinsic';
import type { GameState, RelicId } from '../src/game/types';
import { naturePickMarkup } from '../src/view';
import { stone } from './helpers';

function workshop(id: RelicId = 'royal-blood'): GameState {
  const shop = setTarget(createRun(42, { keepsakes: false, challenges: false }), 0);
  return {
    ...shop, money: 50, pendingNatures: [],
    bag: [
      stone({ id: 'cheap', baseValue: 1 }),
      stone({ id: 'cut', baseValue: 70, color: 'blue', type: 'quartz', enhancements: ['jasper'] }),
      stone({ id: 'clear', color: 'prismatic' }),
      stone({ id: 'special', intrinsic: 'trickster' }),
      stone({ id: 'green', color: 'green' }),
      ...shop.bag.slice(5).map(t => ({ ...t, intrinsic: 'stone' as const })),
    ],
    shop: { ...shop.shop!, services: [{ id: 'cull', sold: false }], relics: [{ id, sold: false }],
      bonus: [{ id: 'timekeeper', sold: false }] },
  };
}

describe('choosing a stone for a relic', () => {
  const relics = RELIC_IDS.filter(id => RELIC_DEFS[id].natureGift);
  it.each(relics)('offers eligible stones for %s and changes only the chosen identities', (id) => {
    const before = workshop(id);
    const bought = buyRelic(before, 0).state;
    const nature = RELIC_DEFS[id].natureGift!;
    const targets = id === 'royal-blood' ? ['green', 'cut'] : ['cut'];
    expect(pendingNature(bought)).toEqual({ relic: id, nature, count: targets.length });
    expect(bought.money).toBe(before.money - relicPrice(id));
    expect(bought.bag).toEqual(before.bag);
    expect(natureTargets(bought, id).map(s => s.id)).not.toContain('special');
    expect(natureTargets(bought, id).map(s => s.id)).not.toContain('clear');
    expect(leaveShop(bought)).toBe(bought);
    const after = chooseNature(bought, targets);
    expect(after.pendingNatures).toEqual([]);
    const opened = id === 'divining-rod';
    const result = opened ? rodNature(before.seed) : nature;
    expect(after.bag).toEqual(before.bag.map(s => targets.includes(s.id)
      ? { ...s, intrinsic: result, rarity: rarityOf(result), baseValue: s.baseValue + (opened ? 20 : 0) } : s));
    expect(chooseNature(after, targets)).toBe(after);
    expect(leaveShop(after).round).toBe(before.round + 1);
  });

  it('rejects missing, duplicate and ineligible choices and handles a short bag', () => {
    const game = workshop();
    const bought = buyRelic(game, 0).state;
    for (const ids of [[], ['cheap'], ['cut', 'cut'], ['cheap', 'clear'], ['cut', 'special'], ['cut', 'absent']]) {
      expect(chooseNature(bought, ids)).toBe(bought);
    }
    const one = buyRelic({ ...game, bag: game.bag.slice(1, 4) }, 0).state;
    expect(pendingNature(one)?.count).toBe(1);
    expect(chooseNature(one, ['cut']).bag[0].intrinsic).toBe('ruby');
    const none = buyRelic({ ...game, bag: game.bag.slice(2, 4) }, 0).state;
    expect(none.relics).toContain('royal-blood');
    expect(pendingNature(none)).toBeUndefined();
  });

  it('handles bonus offers and multiple gifts in order, without reusing a changed stone', () => {
    const game = workshop();
    const bought = buyRelic(game, 0, true).state;
    expect(bought.shop?.bonus?.[0].sold).toBe(true);
    expect(bought.shop?.relics[0].sold).toBe(false);
    const both = grantRelic(bought, 'royal-blood');
    const first = chooseNature(both, ['cut']);
    expect(first.bag[1].intrinsic).toBe('eternal');
    expect(pendingNature(first)?.relic).toBe('royal-blood');
    expect(chooseNature(first, ['cut', 'green'])).toBe(first);
    expect(chooseNature(first, ['cheap', 'green']).pendingNatures).toEqual([]);
  });

  it('queues the free relics from the Cabinet and Smuggler after the transaction', () => {
    const run = (seed: number, relic: RelicId) => ({
      ...createRun(seed, { keepsakes: false, challenges: false }), money: 50, pendingNatures: [], relics: [relic],
    });
    const cabinet = setTarget(run(19, 'cabinet'), 0);
    const bought = buyRelic({ ...cabinet, shop: { ...cabinet.shop!, relics: [{ id: 'first-principles', sold: false }] } }, 0).state;
    expect(bought.money).toBe(cabinet.money - relicPrice('first-principles'));
    expect(pendingNature(bought)?.relic).toBe('fools-gold');
    const smuggler = setTarget({ ...run(36, 'smuggler'), round: 3 }, 0);
    expect(smuggler.phase).toBe('shop');
    expect(pendingNature(smuggler)?.relic).toBe('regents-seal');
    const chosen = natureTargets(smuggler, 'regents-seal').at(-1)!;
    expect(chooseNature(smuggler, [chosen.id]).bag.find(s => s.id === chosen.id)?.intrinsic).toBe('crown');
  });

  it('clears redundant gifts when the last eligible stone is taken or turns prismatic', () => {
    const game = workshop();
    const first = grantRelic({ ...game, bag: game.bag.slice(0, 1) }, 'timekeeper');
    const both = grantRelic(first, 'redoubled');
    expect(chooseNature(both, ['cheap']).pendingNatures).toEqual([]);
    const crown = grantRelic(first, 'the-colorless-crown');
    expect(crown.pendingNatures).toEqual([]);
    expect(crown.bag[0].color).toBe('prismatic');
  });

  it('keeps the seeded keepsake automatic and still allows a later relic choice', () => {
    const opening = Array.from({ length: 80 }, (_, i) => createRun(i))
      .find(s => s.startingRelic && RELIC_DEFS[s.startingRelic].natureGift)!;
    const nature = RELIC_DEFS[opening.startingRelic!].natureGift;
    expect(opening.hand.some(x => x.intrinsic === nature)).toBe(true);
    expect(pendingNature(opening)).toBeUndefined();
    expect(createRun(opening.seed)).toEqual(opening);
    expect(pendingNature(grantRelic({ ...opening, pendingNatures: [] }, 'royal-blood'))?.nature).toBe('ruby');
  });

  it('lets the Undertome pass a culled nature to a chosen plain stone, even a prismatic one', () => {
    const state = workshop();
    state.relics = ['undertome', 'undertome'];
    const next = buyService(state, 0, 'special', null).state;
    expect(pendingNature(next)).toEqual({ relic: 'undertome', nature: 'trickster', count: 2 });
    const end = chooseNature(next, ['clear', 'cut']);
    expect(end.bag.filter(x => x.intrinsic === 'trickster').map(x => x.id)).toEqual(['cut', 'clear']);
    expect(end.bag[2].color).toBe('prismatic');
    expect(allStones(end)).toHaveLength(state.bag.length - 1);
    expect(pendingNature(buyService(state, 0, 'cheap', null).state)).toBeUndefined();
  });

  it('previews both Pearls, requires two selections and allows canceling before payment', () => {
    const state = buyRelic(workshop(), 0).state;
    const gift = pendingNature(state)!;
    const tray = (selected: string[]) => naturePickMarkup({
      picking: { ...gift, kind: 'nature', selected, purchase: { offer: 0, bonus: false } },
      eligible: natureTargets(state, gift.relic),
    });
    expect(tray(['cut'])).toContain('data-act="confirm-nature" disabled');
    const full = tray(['cut', 'green']);
    expect(full).toContain('2 of 2 selected');
    expect(full).toContain('data-act="cancel-pick"');
    expect(full).not.toContain('data-act="confirm-nature" disabled');
    expect(full).not.toContain('data-id="special"');
    expect(full).toContain('Pearl');
  });
});
