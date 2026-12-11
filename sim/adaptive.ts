/*
 * Statistical checks on the Workshop's draw (not a test; run with `npx vite-node sim/adaptive.ts`).
 * Each figure is a share of wares across many seeded rolls of the same state. These describe the
 * mechanism under synthetic practitioners; they are not playtests.
 */
import { bank, buildSignals, behaviour, relevance } from '../src/game/affinity';
import { RELIC_DEFS, RELIC_OFFER_WEIGHTS } from '../src/game/defs';
import { createRun, restockShop, setTarget } from '../src/game/game';
import { ENGRAVING_TAGS, INSCRIPTION_TAGS, RELIC_TAGS, SERVICE_TAGS, STOCK_TAGS, STUDY_TAGS } from '../src/game/tags';
import type { GameState, IntrinsicId, Rarity, RelicId, Shop, ShopWareKind, TagWeights } from '../src/game/types';
import { WORKSHOP_CONFIG, baysOf, rollBays, wareId } from '../src/game/workshop';

const ROLLS = Number(process.env.ROLLS ?? 2000);

function tagsOf(shop: Shop, kind: ShopWareKind, offer: number): TagWeights {
  const id = wareId(shop, kind, offer)!;
  if (kind === 'stock') return STOCK_TAGS[id as IntrinsicId];
  if (kind === 'relic') return RELIC_TAGS[id as RelicId];
  if (kind === 'stone') return INSCRIPTION_TAGS[id as keyof typeof INSCRIPTION_TAGS];
  if (kind === 'service') return SERVICE_TAGS[id as keyof typeof SERVICE_TAGS];
  if (kind === 'engraving') return ENGRAVING_TAGS[id as keyof typeof ENGRAVING_TAGS];
  return STUDY_TAGS[id as keyof typeof STUDY_TAGS];
}

/** The profile's own reading: its record and its build, the stronger of the two per tag. */
function readingOf(state: GameState): TagWeights {
  const out: TagWeights = { ...buildSignals(state) };
  for (const [tag, value] of Object.entries(behaviour(state.affinity))) {
    out[tag as keyof TagWeights] = Math.max(out[tag as keyof TagWeights] ?? 0, value as number);
  }
  return out;
}

function withInfluence<T>(from: number, to: number, run: () => T): T {
  const saved = { ...WORKSHOP_CONFIG.influence };
  WORKSHOP_CONFIG.influence.from = from;
  WORKSHOP_CONFIG.influence.to = to;
  try {
    return run();
  } finally {
    Object.assign(WORKSHOP_CONFIG.influence, saved);
  }
}

/** Share of offered wares (all four bays) that matter to the profile: relevance of 0.5 or more. */
function relevantShare(state: GameState, rolls = ROLLS): { share: number; byKind: Record<string, number> } {
  const reading = readingOf(state);
  let hits = 0;
  let total = 0;
  const kinds: Record<string, [number, number]> = {};
  for (let seed = 1; seed <= rolls; seed++) {
    const { shop } = rollBays(state, { state: seed * 2654435761 }, null);
    for (const bay of baysOf(shop)) {
      const hit = relevance(tagsOf(shop, bay.kind, bay.offer), reading) >= 0.5;
      hits += hit ? 1 : 0;
      total += 1;
      kinds[bay.kind] ??= [0, 0];
      kinds[bay.kind][0] += hit ? 1 : 0;
      kinds[bay.kind][1] += 1;
    }
  }
  const byKind: Record<string, number> = {};
  for (const [kind, [h, t]] of Object.entries(kinds)) byKind[kind] = h / t;
  return { share: hits / total, byKind };
}

function base(seed = 11): GameState {
  return setTarget(createRun(seed), 0);
}

const PROFILES: Record<string, (round: number) => GameState> = {
  double: (round) => {
    const s = base();
    return { ...s, round, relics: ['twin-crown', 'the-junction'], relicsAcquired: ['twin-crown', 'the-junction'], mastery: { ...s.mastery, double: 3 }, affinity: { banked: { double: 30, shared: 14, move: 8 }, pending: {} } };
  },
  spectrum: (round) => {
    const s = base();
    return { ...s, round, relics: ['threefold-pact'] as RelicId[], relicsAcquired: ['threefold-pact'] as RelicId[], mastery: { ...s.mastery, spectrum: 3 }, affinity: { banked: { spectrum: 24, polychrome: 10, 'fresh-line': 6 }, pending: {} } };
  },
  growth: (round) => {
    const s = base();
    const ruby = (stones: GameState['bag']) => stones.map((stone, index) => (index % 3 === 0 ? { ...stone, intrinsic: 'ruby' as const } : stone));
    return { ...s, round, bag: ruby(s.bag), relics: ['redoubled'] as RelicId[], relicsAcquired: ['redoubled'] as RelicId[], affinity: { banked: { growth: 20, 'innate:ruby': 14, 'high-value': 8 }, pending: {} } };
  },
  economy: (round) => {
    const s = base();
    return { ...s, round, relics: ['merchants-coin'] as RelicId[], relicsAcquired: ['merchants-coin'] as RelicId[], engravings: s.engravings.map((marks, i) => (i % 6 === 0 ? ['gilded' as const] : marks)), affinity: { banked: { economy: 22, 'innate:gold': 6 }, pending: {} } };
  },
};

function pct(x: number): string {
  return `${(x * 100).toFixed(1)}%`;
}

console.log(`# Workshop draw: ${ROLLS} seeded rolls of four bays per cell (${ROLLS * 4} wares)\n`);

console.log('## 1. Profiles by stage: share of offered wares relevant to the profile (relevance >= 0.5)');
console.log('profile   | stage        | ordinary | adaptive | lift');
for (const [name, make] of Object.entries(PROFILES)) {
  for (const [stage, round] of [['early (I)', 1], ['mid (V)', 5], ['late (IX)', 9]] as const) {
    const state = make(round);
    const plain = withInfluence(0, 0, () => relevantShare(state));
    const leaned = relevantShare(state);
    console.log(`${name.padEnd(9)} | ${stage.padEnd(12)} | ${pct(plain.share).padStart(8)} | ${pct(leaned.share).padStart(8)} | ×${(leaned.share / plain.share).toFixed(2)}`);
  }
}
{
  const state = PROFILES.double(9);
  const plain = withInfluence(0, 0, () => relevantShare(state));
  const leaned = relevantShare(state);
  console.log('\ndouble, late, by kind (ordinary → adaptive): ' + Object.keys(leaned.byKind).map((k) => `${k} ${pct(plain.byKind[k] ?? 0)} → ${pct(leaned.byKind[k])}`).join(' · '));
}

console.log('\n## 2. Rarity is never moved: relic and new-stone rarities, neutral vs leaning (late)');
function rarities(state: GameState): { relic: Record<Rarity, number>; stock: Record<Rarity, number>; n: number } {
  const relic = { common: 0, uncommon: 0, rare: 0, legendary: 0 };
  const stock = { common: 0, uncommon: 0, rare: 0, legendary: 0 };
  for (let seed = 1; seed <= ROLLS * 2; seed++) {
    const { shop } = rollBays(state, { state: seed * 40503 }, null);
    for (const offer of shop.relics) relic[RELIC_DEFS[offer.id].rarity] += 1;
    for (const offer of shop.stock) stock[offer.stone.rarity!] += 1;
  }
  return { relic, stock, n: ROLLS * 2 };
}
const show = (r: Record<Rarity, number>, n: number) => (['common', 'uncommon', 'rare', 'legendary'] as Rarity[]).map((k) => `${k} ${pct(r[k] / n)}`).join(' · ');
for (const [label, state] of [['neutral', { ...base(), round: 9, affinity: { banked: {}, pending: {} } }], ['double', PROFILES.double(9)], ['growth', PROFILES.growth(9)]] as const) {
  const r = rarities(state as GameState);
  console.log(`${label.padEnd(8)} relics: ${show(r.relic, r.n)}`);
  console.log(`${''.padEnd(8)} stones: ${show(r.stock, r.n)}`);
}
console.log(`expected relics (none owned): ${RELIC_OFFER_WEIGHTS.map((row) => `${row.rarity} ${row.weight}%`).join(' · ')}; stones 45/35/17/3`);

console.log('\n## 3. Repeated restocks: ten in a row from one visit, over many visits');
{
  let identical = 0;
  let repeatedWares = 0;
  let wares = 0;
  let spend = 0;
  const visits = Math.max(100, Math.floor(ROLLS / 10));
  for (let seed = 1; seed <= visits; seed++) {
    let state: GameState = { ...setTarget(createRun(seed), 0), money: 999 };
    for (let r = 0; r < 10; r++) {
      const before = state.shop!;
      const keysBefore = baysOf(before).map((bay) => `${bay.kind}:${wareId(before, bay.kind, bay.offer)}`);
      const next = restockShop(state).state;
      spend += state.money - next.money;
      const after = next.shop!;
      const keysAfter = baysOf(after).map((bay) => `${bay.kind}:${wareId(after, bay.kind, bay.offer)}`);
      if (keysAfter.join() === keysBefore.join()) identical += 1;
      repeatedWares += keysAfter.filter((key) => keysBefore.includes(key) && !key.startsWith('stock:')).length;
      wares += keysAfter.filter((key) => !key.startsWith('stock:')).length;
      state = { ...next, money: 999 };
    }
  }
  console.log(`${visits} visits × 10 restocks: identical consecutive cases ${identical}; a non-stone ware repeated from the case before ${pct(repeatedWares / wares)}; fees per visit $${(spend / visits).toFixed(0)} (2+4+…+20 = 110)`);
}

console.log('\n## 4. A change of direction: Double Mills for four Measures, then Spectrum');
{
  let affinity = { banked: {}, pending: {} } as GameState['affinity'];
  const s = base();
  for (let measure = 1; measure <= 10; measure++) {
    const pending = measure <= 4 ? { double: 8, shared: 3, move: 2 } : { spectrum: 8, polychrome: 3, 'fresh-line': 2 };
    affinity = bank({ ...affinity!, pending });
    const state: GameState = { ...s, round: measure, affinity };
    const studies: string[] = [];
    for (let seed = 1; seed <= ROLLS; seed++) {
      const { shop } = rollBays(state, { state: seed * 2246822519 }, null);
      for (const offer of shop.mastery) studies.push(offer.id);
    }
    const share = (id: string) => studies.filter((entry) => entry === id).length / Math.max(1, studies.length);
    const reading = behaviour(affinity);
    console.log(`after Measure ${String(measure).padStart(2)}: record double ${(reading.double ?? 0).toFixed(2)} spectrum ${(reading.spectrum ?? 0).toFixed(2)} · studies offered: double ${pct(share('double'))} spectrum ${pct(share('spectrum'))} (n=${studies.length}; plain 16.7% each)`);
  }
}
