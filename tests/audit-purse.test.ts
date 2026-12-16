import { describe, expect, it } from 'vitest';
import { PRICES } from '../src/game/defs';
import { buyService, createRun, restockShop, setTarget } from '../src/game/game';
import type { GameState, RelicId } from '../src/game/types';
import { restockCost } from '../src/game/workshop';
import { createPlaylog, notePurchase, observe, playlogText, wareLabel, type Playlog } from '../src/playlog';
import { restockMarkup, type Model } from '../src/view';
import { asOrdinary } from './helpers';

/** A plain Attempt with these relics, its first Measure kept at once, seen by the notes on the way into the Workshop. */
function workshop(log: Playlog, relics: RelicId[], money = 20): GameState {
  let state = asOrdinary(createRun(101, { keepsakes: false, challenges: false }));
  state = { ...state, relics, relicsAcquired: relics, auspices: [] };
  observe(log, state);
  state = setTarget(state, 0);
  expect(state.phase).toBe('shop');
  observe(log, state);
  state = { ...state, money };
  observe(log, state);
  return state;
}

function cull(log: Playlog, state: GameState): GameState {
  const offer = state.shop!.services.findIndex((entry) => entry.id === 'cull');
  const result = buyService(state, offer, state.bag[0].id, null);
  expect(result.ok).toBe(true);
  notePurchase(log, wareLabel(result.state, 'service', offer));
  observe(log, result.state);
  return result.state;
}

describe('K230: the playtest notes count a cull bought with The Ransom at its price', () => {
  it('counts the $4 though the purse ends higher, and the restock fee after it', () => {
    const log = createPlaylog();
    let state = workshop(log, ['ransom']);
    state = cull(log, state);
    // $4 paid and $7 earned in the one step: the purse rises by $3.
    expect(state.money).toBe(20 - PRICES.cull + 7);
    expect(log.measures.at(-1)!.spent).toBe(PRICES.cull);

    state = restockShop(state).state;
    const fee = restockCost(state.shop, state.relics);
    expect(fee).toBe(2);
    const restocked = restockShop(state);
    expect(restocked.ok).toBe(true);
    observe(log, restocked.state);
    expect(log.measures.at(-1)!.spent).toBe(PRICES.cull + fee);
    expect(playlogText(log, { board: 'Classic', instrument: 'the Astrolabe' })).toContain(`| $${PRICES.cull + fee} | Cull |`);
  });

  it('counts nothing for a cull that costs nothing', () => {
    const log = createPlaylog();
    let state = workshop(log, ['ransom', 'devils-contract']);
    state = cull(log, state);
    expect(state.money).toBe(27);
    expect(log.measures.at(-1)!.spent).toBe(0);
  });

  it('still counts a cull without The Ransom at its price', () => {
    const log = createPlaylog();
    let state = workshop(log, []);
    state = cull(log, state);
    expect(state.money).toBe(20 - PRICES.cull);
    expect(log.measures.at(-1)!.spent).toBe(PRICES.cull);
  });
});

describe("K232: the free restock under Shopkeeper's Favor reads Free, as every other free price does", () => {
  const modelOf = (game: GameState) => ({
    shop: game.shop, money: game.money, round: game.round, relics: game.relics, workshop: 'lab', restocking: false,
  }) as unknown as Model;

  it('reads Free on the key and in its label, then the fee once the free one is used', () => {
    let state = workshop(createPlaylog(), []);
    const free = restockMarkup(modelOf(state));
    expect(free).toContain('<b class="restock-fee free">Free</b>');
    expect(free).toContain('aria-label="Restock the stand, free"');
    expect(free).not.toContain('$0');

    const restocked = restockShop(state);
    expect(restocked.ok).toBe(true);
    expect(restocked.state.money).toBe(state.money);
    state = restocked.state;
    const fee = restockCost(state.shop, state.relics);
    expect(fee).toBeGreaterThan(0);
    const paid = restockMarkup(modelOf(state));
    expect(paid).toContain(`<b class="restock-fee">$${fee}</b>`);
    expect(paid).toContain(`aria-label="Restock the stand, $${fee}"`);
  });

  it('lets the Start key take a row of its own on a phone while the wider Free stands beside it', async () => {
    // 'Free' is some 17px wider than a fee: on a 360-375px phone the Lab's Start key ran off the screen.
    // The stylesheet as written: Vitest hands a stylesheet import over empty, and the project carries no Node types.
    const { readFileSync } = await import('node:fs' as string);
    const css: string = readFileSync(new URL('../src/style.css', import.meta.url), 'utf8');
    const phone = css.slice(css.indexOf('@media (max-width: 560px)'));
    expect(phone.slice(0, phone.indexOf('\n}'))).toMatch(/\.till-keys:has\(\.restock-fee\.free\) \{ flex-wrap: wrap; \}/);
  });
});
