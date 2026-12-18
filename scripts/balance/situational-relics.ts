// Run with npx vite-node scripts/balance/situational-relics.ts.
// The purchase audit's 12 shops, with one deliberate pattern per Measure.
// No hidden draw order, search, retries, other purchases or forced activations.
import { buyRelic, buyService, createRun, discardStone, leaveShop, placeStone, setHoldRound, setTarget } from '../../src/game/game';
import { RELIC_DEFS } from '../../src/game/defs';
import type { ActionResult, GameState, Stone } from '../../src/game/types';
import { playGreedy, setRecorder } from './bots';

const ids = ['the-red-king', 'the-opposition', 'the-invisible-thread', 'twin-crown', 'the-tripod', 'the-silver-diptych'] as const;
type Focus = typeof ids[number];
const full = (game: GameState) => setTarget(setHoldRound(game, true), 0);
const colors = ['red', 'blue', 'green'] as const;

// The Classic's top and bottom are opposite. Its top and right meet at 2.
function pattern(game: GameState, id: Focus) {
  const stones = [...game.hand, ...game.bag];
  const count = (color: Stone['color']) => stones.filter(s => s.color === color).length;
  const [first, second] = [...colors].sort((a, b) => count(b) - count(a));
  const a = id === 'the-red-king' ? 'red' : first;
  const b = id === 'the-opposition' ? second : a;
  const points = id === 'the-red-king' ? [0, 1, 2] : id === 'twin-crown' ? [0, 1, 3, 4, 2] : [0, 1, 2, 4, 5, 6];
  const plan = points.map((pos, i) => ({ pos, color: i < 3 ? a : b }));
  // A tied red line still uses the King. Record actual growth separately.
  const red = stones.filter(s => s.color === 'red');
  const unequal = red.length >= 3 && new Set(red.map(s => s.baseValue)).size > 1;
  const enough = colors.every(c => count(c) >= plan.filter(p => p.color === c).length);
  return { plan, enough, unequal };
}

function play(game: GameState, id: Focus, deliberate: boolean) {
  const { plan, enough, unequal } = pattern(game, id);
  let hits = 0, firstHit = 0, payoff = 0, moves = 0;
  const record = ({ score }: ActionResult) => {
    moves++;
    if (!score?.relics.includes(id)) return;
    hits++;
    if (!firstHit) firstHit = moves;
    if (id === 'the-red-king') {
      payoff += score.rubyGains.filter(g => g.label === RELIC_DEFS[id].name).reduce((s, g) => s + g.amount, 0);
    } else if (id === 'the-opposition') {
      payoff += (score.opposition ?? []).reduce((s, m) => s + m.total, 0);
    } else if (id === 'the-silver-diptych') {
      payoff += (score.diptych ?? []).reduce((s, m) => s + m.total, 0);
    } else if (id === 'the-invisible-thread') {
      payoff += score.resonance.filter(r => r.thread).reduce((s, r) => s + r.points, 0);
    } else {
      for (const m of score.mills) {
        const mult = m.multipliers.find(m => m.relic === id);
        if (mult) payoff += m.total - m.total / mult.factor;
      }
    }
  };
  let state = game;
  if (deliberate && enough) {
    while (state.phase === 'playing' && plan.length) {
      const { pos, color } = plan[0];
      const available = state.hand.filter(s => s.color === color).sort((a, b) => b.baseValue - a.baseValue);
      const discard = state.hand.findIndex(s => !plan.some(p => p.color === s.color));
      if (!available.length && (discard < 0 || !state.bag.length)) break;
      const result = available.length ? placeStone(state, state.hand.indexOf(available[0]), pos) : discardStone(state, discard);
      if (!result.ok) break;
      if (available.length) plan.shift();
      record(result);
      state = result.state;
    }
  }
  setRecorder(record);
  state = playGreedy(state, undefined, true);
  setRecorder(null);
  return { state, hits, firstHit, payoff, enough, unequal };
}

interface Trial {
  id: Focus;
  seed: number;
  deliberate: boolean;
  natural: boolean;
  active: boolean;
  possible: boolean;
  unequal: boolean;
  payoff: number;
  keptBoth: boolean;
  skippedBoth?: boolean;
  hits: number;
  first: number;
}
const data: Trial[] = [];
const polished: number[] = [];
for (let i = 0; i < 12; i++) {
  const seed = (1239861387 + Math.imul(i, 2654435761)) >>> 0;
  const base = playGreedy(full(createRun(seed, { challenges: false, keepsakes: false })), undefined, true);
  for (const id of ids) {
    const offer = { ...base, money: 16, shop: { ...base.shop!, relics: [{ id, sold: false }] } };
    const purchase = buyRelic(offer, 0);
    if (!purchase.ok) throw Error(id);
    // Separate sensitivity check. Supply enough for both purchases, then
    // actually buy Polish, including its normal reservation for the next hand.
    if (id === 'the-red-king') {
      const after = purchase.state;
      const stone = after.bag.find(s => s.color === 'red')!;
      const polish = buyService({ ...after, money: 10, shop: { ...after.shop!, services: [{ id: 'polish', sold: false }] } }, 0, stone.id, null);
      if (!polish.ok) throw Error('Polish');
      const two = play(setHoldRound(leaveShop(polish.state), false), id, true);
      polished.push(two.payoff);
    }
    for (const natural of [false, true]) for (const deliberate of [false, true]) {
      const start = (shop: GameState) => natural ? setHoldRound(leaveShop(shop), false) : full(leaveShop(shop));
      const two = play(start(purchase.state), id, deliberate);
      const rounds = [two];
      if (two.state.phase === 'shop') rounds.push(play(start(two.state), id, deliberate));
      if (!natural && rounds.some(r => r.state.phase !== 'shop')) throw Error('Incomplete Measure');
      // Run the same positioning policy after passing on the relic. Later
      // moves can diverge when a score ends a Measure early or changes a draw.
      let skippedBoth: boolean | undefined;
      if (natural && deliberate) {
        const skip = play(start(offer), id, true);
        skippedBoth = skip.state.phase === 'shop' && play(start(skip.state), id, true).state.phase === 'shop';
      }
      data.push({ id, seed, skippedBoth, deliberate, natural, active: rounds.some(r => r.hits), possible: rounds.some(r => r.enough),
        unequal: rounds.some(r => r.unequal), payoff: rounds.reduce((sum, r) => sum + r.payoff, 0),
        keptBoth: rounds.length === 2 && rounds[1].state.phase === 'shop',
        hits: rounds.reduce((sum, r) => sum + r.hits, 0), first: two.firstHit || rounds[1]?.firstHit || 0 });
    }
  }
}
for (const id of ids) for (const natural of [false, true]) for (const deliberate of [false, true]) {
  const rows = data.filter(d => d.id === id && d.deliberate === deliberate && d.natural === natural);
  const active = rows.filter(d => d.active);
  const distribution = (values: number[]) => values.sort((a, b) => a - b).join(',');
  console.log(id, natural ? 'normal' : 'held', deliberate ? 'pattern' : 'general', JSON.stringify({
    active: active.length, enough: rows.filter(d => d.possible).length,
    ...(id === 'the-red-king' ? { unequal: rows.filter(d => d.unequal).length } : {}),
    ...(natural ? { keptBoth: rows.filter(d => d.keptBoth).length } : {}),
    ...(natural && deliberate ? {
      passedAndKeptBoth: rows.filter(d => d.skippedBoth).length,
      onlyWithRelic: rows.filter(d => d.keptBoth && !d.skippedBoth).length,
      onlyWithoutRelic: rows.filter(d => !d.keptBoth && d.skippedBoth).length,
    } : {}),
    hits: rows.reduce((s, r) => s + r.hits, 0),
    first: distribution(active.map(d => d.first)), payoff: distribution(active.map(d => d.payoff)),
  }));
}
console.log('Red King with a polished red stone, Measure II only, total base gains', polished);
