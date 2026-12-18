import { expect, it } from 'vitest';
import { allStones, buyRelic, buyService, createRun, placeStone, previewPlace, setTarget } from '../src/game/game';
import { RELIC_DEFS, relicPrice } from '../src/game/defs';
import { caseMarkup, type Model } from '../src/view';
import { asOrdinary, stone } from './helpers';

const id = 'the-grand-census';
const start = () => asOrdinary(createRun(101, { keepsakes: false, challenges: false }));

it('sells the Rare Census for $10 and updates the case after Replicate and Cull', () => {
  expect(RELIC_DEFS[id].rarity).toBe('rare');
  expect(relicPrice(id)).toBe(10);
  const visit = setTarget(start(), 0);
  const owned = allStones(visit);
  const bought = buyRelic({ ...visit, money: 60, shop: {
    ...visit.shop!, relics: [{ id, sold: false }],
    services: [{ id: 'replicate', sold: false }, { id: 'cull', sold: false }],
  } }, 0).state;
  expect(bought.money).toBe(50);
  expect(allStones(bought)).toEqual(owned);
  const copied = buyService(bought, 0, owned[0].id, null).state;
  const culled = buyService(copied, 1, owned[0].id, null).state;
  for (const [state, change] of [[bought, 0], [copied, 1], [culled, 0]] as const) {
    const model = { phase: 'shop', relics: state.relics, stones: allStones(state) } as Model;
    expect(caseMarkup(model)).toContain(`+${2 * (owned.length + change - 1)} per stone`);
  }
});

it('counts all owned stones once, without a cap, before Onyx in preview and play', () => {
  const state = start();
  state.relics = [id];
  state.auspices = [];
  state.board[0] = stone({ id: 'a', type: 'onyx' });
  state.board[1] = stone({ id: 'b' });
  state.hand[0] = stone({ id: 'c' });
  state.discard = [stone({ id: 'discard' })];
  state.ashes = [stone({ id: 'ash' })];
  state.bag = Array.from({ length: 40 - state.hand.length - 4 }, (_, i) => stone({ id: 'bag' + i }));
  expect(allStones(state)).toHaveLength(40);
  for (const result of [previewPlace(state, 0, 2), placeStone(state, 0, 2).score]) {
    const parts = result!.mills[0].parts;
    expect(parts.find(p => p.stoneId === 'a')?.amount).toBe(88 * 3);
    expect(parts.filter(p => p.amount === 88)).toHaveLength(2);
  }
});
