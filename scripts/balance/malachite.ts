// Paired campaign and Workshop audit. See docs/malachite.md for commands and seed policy.
import { BOARD_IDS } from '../../src/game/boards';
import { INSTRUMENT_IDS } from '../../src/game/instruments';
import { allStones, createRun, endRound, holdsMeasure, leaveShop, restockShop, setChallenges, pullStone, pullTargets, moveStone, moveTargets } from '../../src/game/game';
import { rollBays } from '../../src/game/workshop';
import { greedyAct, purchases, useRelics } from './bots';
import * as intrinsic from '../../src/game/intrinsic';
import type { ActionResult, GameState } from '../../src/game/types';

const families = {
  red: ['crimson-harvest', 'bloodline', 'the-red-king', 'scarlet-seal', 'pyre'],
  green: ['emerald-ledger', 'the-golden-bough', 'the-merchant-king', 'jade-seal', 'orchard'],
  blue: ['blue-moon', 'the-undertow', 'the-blue-hour', 'indigo-seal', 'whirlpool'],
};
const colors = Object.keys(families) as (keyof typeof families)[];
function offers(s: GameState) {
  const bag = allStones(s);
  const counts = colors.map(color => bag.filter(x => x.color === color).length);
  const high = Math.max(...counts);
  const color = colors[counts.indexOf(high)];
  const match = (shop: NonNullable<GameState['shop']>) =>
    [...shop.relics, ...shop.engravings].some(x => families[color].includes(x.id));
  const a = s.shop!;
  const b = rollBays(s, s.rng, a).shop;
  // More independent rerolls of the same visit, without changing purchases or live RNG.
  let matches = 0, normal = 0;
  const qualified = high * 2 >= bag.length && counts.filter(x => x === high).length === 1 && (s.memory.colorsScored?.[color] ?? 0) >= 2;
  const control = { ...s, memory: { ...s.memory, colorsScored: {} } };
  for (let k = 1; k <= 16; k++) {
    const rng = { state: (s.rng.state + Math.imul(2654435761,k)) >>> 0 };
    if (match(rollBays(s, rng, a).shop)) matches++;
    if (qualified && match(rollBays(control, rng, a).shop)) normal++;
  }
  return { matches, normal, qualified, color, high, size: bag.length, tied: counts.filter(x => x === high).length > 1,
    first: match(a), reroll: match(b), stock: a.stock.map(x => x.stone.intrinsic) };
}
const styles = ['relic', 'engraving', 'inscription', 'study', 'economy', 'stone'];
function visit(state: GameState, style: string, bought: string[]) {
  let rerolled = false;
  while (bought.length < 6) {
    const rank = (x: ReturnType<typeof purchases>[number]) => {
      if (style === 'economy' && ['gold','gilded','golden','emerald-ledger','the-golden-bough','malachite','compound-interest','vault','the-merchant-king'].includes(x.id)) return 22;
      if (x.kind === style && (style !== 'stone' || x.id !== 'stone')) return 20;
      return ['stone', 'study', 'inscription', 'engraving', 'relic'].indexOf(x.kind);
    };
    const options = purchases(state).filter(x => rank(x) >= 0 && x.price <= state.money).sort((a,b) => rank(b)-rank(a));
    if (!rerolled && (!options.length || rank(options[0]) < 20)) {
      const result = restockShop(state);
      rerolled = true;
      if (result.ok && result.state.money === state.money) { state = result.state; continue; }
    }
    const before = state;
    for (const x of options) {
      const tried = x.buy(state);
      if (!tried.ok) continue;
      bought.push(x.label);
      state = tried.state;
      break;
    }
    if (before === state) break;
  }
  return state;
}

function finish(state: GameState, fired = new Set<string>(), investments: number[] = []) {
  for (let step = 0; state.phase === 'playing' && step < 150; step++) {
    state = useRelics(state);
    if (state.phase !== 'playing') break;
    const pull = pullTargets(state).map(from => pullStone(state, from))
      .sort((a,b) => (b.score?.points ?? 0) - (a.score?.points ?? 0))[0];
    let candidate = pull && (pull.score?.points || state.actions <= 0) ? pull : greedyAct(state, true);
    if (!candidate && !state.actions) {
      candidate = state.board.flatMap((_,from) => moveTargets(state,from).map(to => moveStone(state,from,to)))[0];
    }
    if (!candidate?.ok) break;
    let act: ActionResult = candidate;
    while (act.pyre) {
      const choice = act.pyre;
      const cheapest = [...choice.stones].sort((a,b) => a.baseValue - b.baseValue)[0];
      const paid = choice.sacrifice(choice.lines[0].millId, cheapest.id);
      if (!paid.ok || (paid.score?.points ?? 0) <= (act.score?.points ?? 0)) break;
      act = paid;
    }
    const offer = act.investment;
    if (offer && process.argv[4] !== 'pass') {
      const slots = [...offer.stones].sort((a,b) => b.stone.baseValue - a.stone.baseValue)
        .slice(0, Math.floor(offer.money / intrinsic.MALACHITE_PRICE));
      act = offer.invest(slots.map(x => x.stone.id))!;
      investments.push(...slots.map(x => x.stone.baseValue));
    }
    for (const id of act.score?.relics ?? []) fired.add(id);
    state = act.state;
  }
  if (state.phase === 'playing' && holdsMeasure(state)) state = endRound(state);
  return state;
}
const shard = Number(process.argv[2] ?? 0);
if (![0, 1, 2].includes(shard)) throw Error('Choose shard 0, 1 or 2.');
const count = Number(process.argv[3] ?? 108);
for (let i = shard; i < count; i += 3) {
  const board = BOARD_IDS[i % BOARD_IDS.length];
  const instrument = INSTRUMENT_IDS[Math.floor(i / BOARD_IDS.length) % INSTRUMENT_IDS.length];
  const seed = 17201 + i;
  for (const style of styles) {
    let state = createRun(seed, { board, instrument });
    const rows: Record<string, unknown>[] = [];
    while (state.phase === 'playing') {
      const opening = state;
      const omens = opening.challenge.measure?.omens ?? [];
      const stones = allStones(opening);
      const bought: string[] = [];
      const fired = new Set<string>();
      const investments: number[] = [];
      state = finish(state, fired, investments);
      const kept = state.phase === 'shop' || state.phase === 'victory';
      const shop = state.phase === 'shop' ? offers(state) : null;
      if (state.phase === 'playing') throw Error('Unfinished Attempt ' + seed + ' ' + style);
      rows.push({ investments, round: opening.round, omens, kept, score: state.score, target: opening.target,
        bases: stones.filter(x => x.intrinsic === 'malachite').map(x => x.baseValue),
        shop, bought, fired: [...fired], cash: state.money, actions: state.actions });
      if (!shop) break;
      const paid = visit(state, style, bought);
      state = leaveShop(paid);
      if (state.challenge.measure?.omens?.length && state.phase === 'playing') {
        const control = finish(leaveShop(setChallenges(paid, false)));
        if (control.phase !== 'playing') Object.assign(rows[rows.length - 1], { control: control.phase === 'shop' || control.phase === 'victory' });
      }
    }
    console.log(JSON.stringify({ style, seed, board, instrument, won: state.phase === 'victory', rows }));
  }
}
