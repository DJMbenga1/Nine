/*
 * Whole Attempts played by a scripted practitioner against the Workshop, to compare the old shop
 * with the new case. Run from a checkout's root: `npx vite-node sim/balance.ts`. The same file runs
 * against either engine; restocking is used only where the engine has it.
 *
 * Shopping policies:
 *   plain    — a relic when it can, one study, an engraving on the busiest point, a new stone and an
 *              inscription on the best stone when there is money to spare. Never restocks.
 *   restock  — the same, then restocks while the purse holds the fee plus a reserve (at most twice a
 *              visit), shopping again after each.
 *
 * These are automated runs, not playtests: the practitioner is greedy and plain.
 */
import * as G from '../src/game/game';
import { boardOf, type BoardGeometry } from '../src/game/board';
import * as D from '../src/game/defs';
import { ENGRAVING_DEFS, PRICES, hasEnhancement, repeatMark, repeatCut } from '../src/game/defs';
import type { ActionResult, BoardId, GameState, RelicId, Stone } from '../src/game/types';

const SEEDS = Number(process.env.SEEDS ?? 60);
const BOARDS = (process.env.BOARDS ?? 'classic').split(',') as BoardId[];
const POLICY = (process.env.POLICY ?? 'plain') as 'plain' | 'restock';
const RESERVE = Number(process.env.RESERVE ?? 10);
const MAX_RESTOCKS = Number(process.env.MAXR ?? 2);
const restockShop = (G as unknown as { restockShop?: (state: GameState) => ActionResult }).restockShop;
// Relics are priced by rarity; an older engine asks one price for every relic.
const relicPrice = (D as unknown as { relicPrice?: (id: RelicId) => number }).relicPrice
  ?? (() => (PRICES as unknown as { relic: number }).relic);

function millsAt(geometry: BoardGeometry): number[][] {
  const at: number[][] = geometry.points.map(() => []);
  geometry.mills.forEach((mill, id) => mill.forEach((pos) => at[pos].push(id)));
  return at;
}

function compatible(group: Stone[]): boolean {
  const anchors = group.filter((stone) => stone.color !== 'prismatic');
  return anchors.length === 0 || anchors.every((stone) => stone.color === anchors[0].color);
}

function develop(state: GameState, geometry: BoardGeometry, at: number[][], stone: Stone, pos: number): number {
  let score = 0;
  for (const millId of at[pos]) {
    const others = geometry.mills[millId].filter((point) => point !== pos).map((point) => state.board[point]).filter((entry): entry is Stone => !!entry);
    if (others.length && !compatible([stone, ...others])) score -= 2;
    else score += others.length === 0 ? 1 : 8;
  }
  return score;
}

function choose(state: GameState, geometry: BoardGeometry, at: number[][]): ActionResult | null {
  let best: { points: number; play: () => ActionResult } | null = null;
  for (let index = 0; index < state.hand.length; index++) {
    for (const pos of G.placementTargets(state, index)) {
      const points = G.previewPlace(state, index, pos)?.points ?? 0;
      if (!best || points > best.points) best = { points, play: () => G.placeStone(state, index, pos) };
    }
  }
  for (let from = 0; from < state.board.length; from++) {
    if (!state.board[from]) continue;
    for (const to of G.moveTargets(state, from)) {
      const points = G.previewMove(state, from, to)?.points ?? 0;
      if (!best || points > best.points) best = { points, play: () => G.moveStone(state, from, to) };
    }
  }
  if (best && best.points > 0) return best.play();
  let placement: { score: number; play: () => ActionResult } | null = null;
  for (let index = 0; index < state.hand.length; index++) {
    for (const pos of G.placementTargets(state, index)) {
      const score = develop(state, geometry, at, state.hand[index], pos);
      if (!placement || score > placement.score) placement = { score, play: () => G.placeStone(state, index, pos) };
    }
  }
  if (placement && placement.score > 0) return placement.play();
  if (state.bag.length > 0 && state.hand.length > 0) return G.discardStone(state, 0);
  if (placement) return placement.play();
  if (best) return best.play();
  return null;
}

interface Tally {
  visits: number;
  purchases: number;
  relics: number;
  stones: number;
  inscriptions: number;
  studies: number;
  engravings: number;
  restocks: number;
  restockSpend: number;
  moneyLeft: number;
  /** Visits where something was bought. */
  boughtAny: number;
}

function emptyTally(): Tally {
  return { visits: 0, purchases: 0, relics: 0, stones: 0, inscriptions: 0, studies: 0, engravings: 0, restocks: 0, restockSpend: 0, moneyLeft: 0, boughtAny: 0 };
}

function shopOnce(state: GameState, at: number[][], tally: Tally): GameState {
  const take = (result: ActionResult, key: keyof Tally): boolean => {
    if (!result.ok) return false;
    state = result.state;
    tally.purchases += 1;
    tally[key] += 1;
    return true;
  };
  for (let index = 0; index < state.shop!.relics.length; index++) {
    if (state.shop!.relics[index].sold || state.money < relicPrice(state.shop!.relics[index].id)) continue;
    take(G.buyRelic(state, index), 'relics');
  }
  for (let index = 0; index < (state.shop!.bonus?.length ?? 0); index++) {
    if (state.shop!.bonus![index].sold || state.money < relicPrice(state.shop!.bonus![index].id)) continue;
    take((G.buyRelic as (s: GameState, i: number, b?: boolean) => ActionResult)(state, index, true), 'relics');
  }
  const study = state.shop!.mastery.findIndex((offer) => !offer.sold);
  if (study >= 0 && state.money >= PRICES.mastery + 6) take(G.buyMastery(state, study), 'studies');
  const busiest = at.map((lines, pos) => ({ pos, lines: lines.length })).sort((a, b) => b.lines - a.lines || a.pos - b.pos);
  for (let index = 0; index < state.shop!.engravings.length; index++) {
    const offer = state.shop!.engravings[index];
    if (!offer || offer.sold || state.money < ENGRAVING_DEFS[offer.id].price + 4) continue;
    const spot = busiest.find(({ pos }) => repeatMark(offer.id) || !state.engravings[pos].includes(offer.id));
    if (spot) take(G.buyEngraving(state, index, spot.pos), 'engravings');
  }
  for (let index = 0; index < (state.shop!.stock?.length ?? 0); index++) {
    const offer = state.shop!.stock[index];
    if (offer.sold || state.money < offer.price + 8) continue;
    take(G.buyStock(state, index), 'stones');
  }
  for (let index = 0; index < state.shop!.stones.length; index++) {
    const offer = state.shop!.stones[index];
    if (offer.sold || state.money < PRICES.stone + 8) continue;
    const target = G.allStones(state).filter((stone) => (repeatCut(offer.type) || !hasEnhancement(stone, offer.type))).sort((a, b) => b.baseValue - a.baseValue)[0];
    if (target) take(G.buyStone(state, index, target.id), 'inscriptions');
  }
  return state;
}

function shop(state: GameState, at: number[][], tally: Tally): GameState {
  if (state.phase !== 'shop' || !state.shop) return state;
  const before = tally.purchases;
  tally.visits += 1;
  state = shopOnce(state, at, tally);
  if (POLICY === 'restock' && restockShop) {
    for (let r = 0; r < MAX_RESTOCKS; r++) {
      const fee = 2 + 2 * (state.shop!.visit?.restocks ?? 0);
      if (state.money < fee + RESERVE) break;
      const result = restockShop(state);
      if (!result.ok) break;
      tally.restocks += 1;
      tally.restockSpend += state.money - result.state.money;
      state = shopOnce(result.state, at, tally);
    }
  }
  if (tally.purchases > before) tally.boughtAny += 1;
  tally.moneyLeft += state.money;
  return G.leaveShop(state);
}

interface Outcome { victory: boolean; reached: number; relicsAt9: number; bagAt9: number }

function attempt(board: BoardId, seed: number, tally: Tally): Outcome {
  const geometry = boardOf(board);
  const at = millsAt(geometry);
  let state = G.createRun(seed, { board, instrument: 'astrolabe', challenges: true });
  for (let guard = 0; guard < 4000; guard++) {
    if (state.phase === 'victory' || state.phase === 'defeat') break;
    if (state.phase === 'shop') {
      state = shop(state, at, tally);
      continue;
    }
    const result = choose(state, geometry, at);
    if (!result || !result.ok) break;
    state = result.state;
  }
  return { victory: state.phase === 'victory', reached: state.phase === 'victory' ? 9 : state.round, relicsAt9: state.relics.length, bagAt9: G.allStones(state).length };
}

const tally = emptyTally();
const outcomes: Outcome[] = [];
const started = Date.now();
for (const board of BOARDS) for (let seed = 1; seed <= SEEDS; seed++) outcomes.push(attempt(board, seed, tally));
const n = outcomes.length;
const avg = (f: (o: Outcome) => number) => (outcomes.reduce((s, o) => s + f(o), 0) / n).toFixed(2);
const per = (x: number) => (x / tally.visits).toFixed(2);
console.log(JSON.stringify({
  engine: restockShop ? 'new' : 'old',
  policy: POLICY === 'restock' ? `restock (reserve $${RESERVE}, at most ${MAX_RESTOCKS})` : POLICY,
  attempts: n,
  boards: BOARDS,
  wins: outcomes.filter((o) => o.victory).length,
  winRate: (outcomes.filter((o) => o.victory).length / n).toFixed(3),
  measureReached: avg((o) => o.reached),
  relicsOwnedAtEnd: avg((o) => o.relicsAt9),
  bagAtEnd: avg((o) => o.bagAt9),
  visits: tally.visits,
  perVisit: {
    purchases: per(tally.purchases),
    relics: per(tally.relics),
    newStones: per(tally.stones),
    inscriptions: per(tally.inscriptions),
    studies: per(tally.studies),
    engravings: per(tally.engravings),
    restocks: per(tally.restocks),
    restockSpend: per(tally.restockSpend),
    moneyLeftAtLeave: per(tally.moneyLeft),
    visitsWithAPurchase: (tally.boughtAny / tally.visits).toFixed(3),
  },
  seconds: Math.round((Date.now() - started) / 1000),
}, null, 1));
