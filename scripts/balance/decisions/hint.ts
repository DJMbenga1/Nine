/*
 * A trial of one line on each ware: what it would have added to the Measure just played. The Measure is
 * replayed from its deal, action by action, with the ware in place. Five shoppers share the seeds and the
 * same one-action player. "hint" reads the line; "mixed" is its control, with the same
 * habits and the same figures handed to the wrong wares. See docs/decision-audit.md.
 * Arguments: shard, shards, seconds, output file, first seed.
 */
import { writeFileSync } from 'node:fs';
import { allStones, createRun, discardStone, leaveShop, moveStone, placeStone, restockShop, setHoldRound } from '../../../src/game/game';
import { shuffle } from '../../../src/game/rng';
import { greedyAct, purchases, shopNaively, shopRandomly } from '../bots';
import type { ActionResult, FormationId, GameState, Stone } from '../../../src/game/types';

const [shard, shards, seconds, out, first] = process.argv.slice(2);
const BOARDS = ['classic', 'weaver', 'nexus', 'labyrinth', 'ascetic', 'fractured'] as const;
const DEVICES = ['astrolabe', 'carillon', 'balance', 'automaton', 'prism', 'reckoner'] as const;
const HABIT = { most: 4, reserve: 3 };
const SHOPPERS = ['none', 'random', 'order', 'mixed', 'hint'] as const;

type Step = { kind: 'place'; stone: string; to: number } | { kind: 'move'; from: number; to: number } | { kind: 'discard'; stone: string };
const points = (state: GameState) => Number(state.scoreExact || state.score);

/** An ordinary action, to be played again. The few that only a relic allows are left out. */
function stepOf({ motion }: ActionResult): Step | null {
  if (motion?.kind === 'move' && motion.from != null && motion.to != null) return { kind: 'move', from: motion.from, to: motion.to };
  if (motion?.kind === 'place' && motion.to != null) return { kind: 'place', stone: motion.stoneId, to: motion.to };
  return motion?.kind === 'discard' ? { kind: 'discard', stone: motion.stoneId } : null;
}

/** The deal of the last Measure with everything bought since laid over it. */
function dressed(deal: GameState, arrived: GameState, now: GameState): GameState {
  const was = new Map(allStones(arrived).map((stone) => [stone.id, stone]));
  const is = new Map(allStones(now).map((stone) => [stone.id, stone]));
  const wear = (stone: Stone): Stone => {
    const old = was.get(stone.id);
    const own = is.get(stone.id);
    if (!old || !own || old === own) return stone;
    // Only what the visit changed: the inscription, color or nature, and any points it added.
    const changed = Object.fromEntries(Object.entries(own).filter(([key, value]) => value !== old[key as keyof Stone]));
    return { ...stone, ...changed, baseValue: stone.baseValue + own.baseValue - old.baseValue };
  };
  const mastery = { ...deal.mastery };
  for (const id of Object.keys(mastery) as FormationId[]) mastery[id] += now.mastery[id] - arrived.mastery[id];
  return { ...deal, relics: [...deal.relics, ...now.relics.slice(arrived.relics.length)], engravings: now.engravings, wormholes: now.wormholes,
    mastery, hand: deal.hand.map(wear), bag: deal.bag.map(wear) };
}

/** The same actions again. One the change has made impossible is passed over. */
function replay(deal: GameState, steps: readonly Step[]): number {
  let state = setHoldRound(deal, true);
  for (const step of steps) {
    if (state.phase !== 'playing') break;
    const slot = step.kind === 'move' ? -1 : state.hand.findIndex((stone) => stone.id === step.stone);
    if (step.kind !== 'move' && slot < 0) continue;
    const result = step.kind === 'place' ? placeStone(state, slot, step.to) : step.kind === 'move' ? moveStone(state, step.from, step.to) : discardStone(state, slot);
    if (result.ok) state = result.state;
  }
  return points(state);
}

/** Wares seen on arrival, by kind, and those with nothing to show. */
const shown: Record<string, [number, number]> = {};
let played = 0;
let faithful = 0;
function shopByHint(arrived: GameState, deal: GameState, steps: readonly Step[], mixed: boolean): GameState {
  let state = arrived;
  if (!mixed) { played += 1; faithful += Number(replay(deal, steps) === Number(arrived.lastMeasure?.score)); }
  for (let turn = 0; turn < 10; turn++) {
    const base = replay(dressed(deal, arrived, state), steps);
    const wares = purchases(state).flatMap((ware) => {
      const bought = ware.buy(state);
      return bought.ok ? [{ kind: ware.kind, price: ware.price, state: bought.state, gain: replay(dressed(deal, arrived, bought.state), steps) - base }] : [];
    });
    if (turn === 0 && !mixed) for (const ware of wares) { const tally = (shown[ware.kind] ??= [0, 0]); tally[0] += 1; tally[1] += Number(ware.gain === 0); }
    const gains = wares.map((ware) => ware.gain);
    const read = mixed ? shuffle({ state: (state.seed * 31 + state.round * 977 + turn) >>> 0 }, gains).items : gains;
    let best: { state: GameState; rate: number } | null = null;
    wares.forEach((ware, i) => {
      const rate = read[i] / Math.max(1, ware.price);
      if (read[i] > 0 && (!best || rate > best.rate)) best = { state: ware.state, rate };
    });
    if (best) { state = (best as { state: GameState }).state; continue; }
    const fresh = restockShop(state);
    if (!fresh.ok || fresh.state.money < HABIT.reserve || (fresh.state.shop?.visit?.restocks ?? 0) > HABIT.most) break;
    state = fresh.state;
  }
  return state;
}

function attempt(seed: number, shopper: (typeof SHOPPERS)[number]): number {
  let state = createRun(seed, { board: BOARDS[seed % 6], instrument: DEVICES[Math.floor(seed / 6) % 6] });
  for (let round = 1; round <= 9; round++) {
    const deal = state;
    const steps: Step[] = [];
    for (let guard = 0; guard < 80 && state.phase === 'playing'; guard++) {
      const result = greedyAct(state);
      if (!result) break;
      const step = stepOf(result);
      if (step) steps.push(step);
      state = result.state;
    }
    if (state.phase === 'victory') return 9;
    if (state.phase !== 'shop') return round - 1;
    if (shopper === 'random') state = shopRandomly(state, 6, HABIT).state;
    if (shopper === 'order') state = shopNaively(state, 6, HABIT).state;
    if (shopper === 'hint' || shopper === 'mixed') state = shopByHint(state, deal, steps, shopper === 'mixed');
    state = leaveShop(state);
  }
  return 9;
}

const rows: Record<string, number>[] = [];
const deadline = Date.now() + Number(seconds) * 1000;
for (let seed = Number(first) + Number(shard); Date.now() < deadline; seed += Number(shards)) {
  rows.push(Object.fromEntries(SHOPPERS.map((shopper) => [shopper, attempt(seed, shopper)])));
}
writeFileSync(out, JSON.stringify({ rows, shown, played, faithful }));
