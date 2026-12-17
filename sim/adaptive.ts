/*
 * Check that the Workshop ignores the player's history and report its current odds.
 * Run with npx vite-node sim/adaptive.ts. These are seeded draws, not playtests.
 */
import { RELIC_DEFS } from '../src/game/defs';
import { createRun, restockShop } from '../src/game/game';
import type { GameState, Rarity } from '../src/game/types';
import { openInventory } from '../src/game/workshop';

const ROLLS = Number(process.env.ROLLS ?? 2000);
const base = createRun(11, { keepsakes: false });

function samples(state: GameState) {
  const first = openInventory(state);
  const free = restockShop({ ...state, phase: 'shop', ...first });
  const paid = restockShop(free.state);
  if (!free.ok || !paid.ok) throw Error('Cannot restock');
  return [first, free.state, paid.state].map(({ shop, rng }) => ({ shop: shop!, rng }));
}

function tiers(): Record<Rarity, number> {
  return { common: 0, uncommon: 0, rare: 0, legendary: 0 };
}

function shares(counts: Record<Rarity, number>) {
  const total = Object.values(counts).reduce((a, b) => a + b);
  return Object.values(counts).map(count => (count * 100 / total).toFixed(1) + '%').join(' / ');
}

console.log(`${ROLLS} visits per Measure. Common / uncommon / rare / legendary`);
for (const round of [1, 5, 9]) {
  const stages = ['opening', 'free', 'paid'].map(name => ({ name, relic: tiers(), stock: tiers() }));
  for (let i = 1; i <= ROLLS; i++) {
    const state = { ...base, round, money: 100, rng: { state: Math.imul(i, 2654435761) >>> 0 } };
    const plain = samples(state);
    const focused = samples({
      ...state, formationCounts: { ...base.formationCounts, double: 30 },
      affinity: { banked: { double: 40, shared: 20, red: 15 }, pending: {} },
    });
    if (JSON.stringify(plain) !== JSON.stringify(focused)) {
      throw Error(`Offer changed with play history for Measure ${round}, draw ${i}`);
    }
    plain.forEach(({ shop }, index) => {
      for (const offer of shop.relics) stages[index].relic[RELIC_DEFS[offer.id].rarity]++;
      for (const offer of shop.stock) stages[index].stock[offer.stone.rarity!]++;
    });
  }
  for (const stage of stages) {
    console.log(`Measure ${round} ${stage.name.padEnd(7)} | relics ${shares(stage.relic)} | stones ${shares(stage.stock)}`);
  }
}
