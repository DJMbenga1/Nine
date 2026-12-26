/*
 * Trials of a voluntary risk before the first action of a Measure (docs/decision-audit.md). Neither is a
 * rule of the game. Four habits play the same seeds: never, always, a rule of thumb, and judging the hand.
 *   target   play on for twice the target (one and a half times from IV); $8, or lose the Measure's pay
 *   candle   give up some actions before starting, for a prize if the Measure is kept
 * Arguments: trial, shard, shards, seconds, output file, first seed, actions given up, prize.
 */
import { writeFileSync } from 'node:fs';
import { endRound, createRun, grantMoney, leaveShop, setActions, setHoldRound } from '../../../src/game/game';
import { shuffle } from '../../../src/game/rng';
import { greedyAct, playGreedy, shopNaively } from '../bots';
import type { GameState } from '../../../src/game/types';

const [trial, shard, shards, seconds, out, first = '2000001', cost = '3', prize = '8'] = process.argv.slice(2);
const PRIZE = Number(prize);
const COST = Number(cost);
const HABITS = ['never', 'always', 'rule', 'judge'] as const;
const BOARDS = ['classic', 'weaver', 'nexus', 'labyrinth', 'ascetic', 'fractured'] as const;
const DEVICES = ['astrolabe', 'carillon', 'balance', 'automaton', 'prism', 'reckoner'] as const;

const points = (state: GameState) => Number(state.scoreExact || state.score);
const raised = (state: GameState) => (state.round <= 3 ? 2 : 1.5) * state.target;
const shorten = (state: GameState) => setActions(state, Math.max(1, state.actions - COST));

/** Eight orders of the bag, played one action at a time from the hand in view. */
function chances(state: GameState): number {
  let hits = 0;
  for (let k = 0; k < 8; k++) {
    const bag = shuffle({ state: (state.seed * 31 + k * 7919 + state.round * 101) >>> 0 }, state.bag).items;
    const start = { ...state, bag };
    const end = playGreedy(setHoldRound(trial === 'candle' ? shorten(start) : start, true));
    hits += Number(points(end) >= (trial === 'candle' ? state.target : raised(state)));
  }
  return hits;
}

function attempt(seed: number, habit: (typeof HABITS)[number]) {
  let state = createRun(seed, { board: BOARDS[seed % 6], instrument: DEVICES[Math.floor(seed / 6) % 6] });
  let kept = 0, staked = 0, won = 0, spare = 0;
  for (let round = 1; round <= 9; round++) {
    // Never on Measure I, which has no Workshop before it, nor on the Ninth, which pays nothing.
    const offered = round > 1 && round < 9;
    const on = offered && (habit === 'always'
      || (habit === 'rule' && spare >= (trial === 'candle' ? COST : 3) && round % 3 !== 0)
      || (habit === 'judge' && chances(state) >= (trial === 'candle' ? 7 : 5)));
    const goal = raised(state);
    let hit = false;
    let now = !on ? state : trial === 'candle' ? shorten(state) : setHoldRound(state, true);
    for (let guard = 0; guard < 80 && now.phase === 'playing'; guard++) {
      const result = greedyAct(now);
      if (!result) break;
      now = result.state;
      if (on && trial === 'target' && now.phase === 'playing' && points(now) >= goal) { hit = true; now = endRound(now); }
    }
    const keeps = now.phase === 'shop' || now.phase === 'victory';
    if (on) {
      staked += 1;
      if (keeps) hit ||= trial === 'candle' || Number(now.lastMeasure?.score ?? 0) >= goal;
      if (hit) won += 1;
      if (now.phase === 'shop') now = grantMoney(now, hit ? PRIZE : -now.lastReward);
    }
    if (!keeps) break;
    kept += 1;
    if (now.phase === 'victory') break;
    const left = now.lastMeasure?.actionsLeft ?? 0;
    // What it would have had to spare without the stake.
    spare = !on ? left : trial === 'candle' ? left + COST : hit ? 3 : 0;
    state = leaveShop({ ...shopNaively(now, 6, { most: 4, reserve: 3 }).state, holdRound: false });
  }
  return { kept, staked, won };
}

const rows: Record<string, ReturnType<typeof attempt>>[] = [];
const deadline = Date.now() + Number(seconds) * 1000;
for (let seed = Number(first) + Number(shard); Date.now() < deadline; seed += Number(shards)) {
  rows.push(Object.fromEntries(HABITS.map((habit) => [habit, attempt(seed, habit)])));
}
writeFileSync(out, JSON.stringify(rows));
