/*
 * Is a choice read from the build in hand, or is one answer simply better? See docs/decision-audit.md.
 *   omen   Attempts that reach the Workshop before VI or IX meet every Omen of that tier
 *   keep   one deal opens with each of three keepsakes
 * Arguments: trial, shard, shards, seconds, output file, first seed.
 */
import { writeFileSync } from 'node:fs';
import { createRun, drawKeepsake, grantRelic, leaveShop, restartRound, setHoldRound, setSchedule } from '../../../src/game/game';
import { isSecretOmen } from '../../../src/game/ash';
import { OMEN_POOLS } from '../../../src/game/omens';
import { shuffle } from '../../../src/game/rng';
import { greedyAct, playGreedy, shopNaively } from '../bots';
import type { GameState, OmenId } from '../../../src/game/types';

const [trial, shard, shards, seconds, out, first] = process.argv.slice(2);
const BOARDS = ['classic', 'weaver', 'nexus', 'labyrinth', 'ascetic', 'fractured'] as const;
const DEVICES = ['astrolabe', 'carillon', 'balance', 'automaton', 'prism', 'reckoner'] as const;
const SHUFFLES = 8;
const rows: unknown[] = [];

/** The Measure's score as a share of its target, every action played, in one order of the bag. */
function share(state: GameState, k: number): number {
  const all = shuffle({ state: (state.seed * 131 + k * 7717) >>> 0 }, [...state.hand, ...state.bag]).items;
  const end = playGreedy(setHoldRound({ ...state, hand: all.slice(0, state.hand.length), bag: all.slice(state.hand.length) }, true));
  return Number(end.scoreExact || end.score) / Math.max(1, state.target);
}
const trialsOf = (state: GameState) => Array.from({ length: SHUFFLES }, (_, k) => share(state, k));

function keepsakes(seed: number, options: Parameters<typeof createRun>[1]): void {
  const bare = createRun(seed, { ...options, keepsakes: false });
  const three = [0, 1, 2].map((k) => drawKeepsake((seed * 7919 + k * 104729) >>> 0));
  if (new Set(three).size < 3) return;
  rows.push({ at: 1, res: Object.fromEntries(three.map((id) => [id, trialsOf(restartRound(grantRelic(bare, id)))])) });
}

function omens(seed: number, options: Parameters<typeof createRun>[1]): void {
  let state = createRun(seed, options);
  for (let round = 1; round < 9; round++) {
    for (let guard = 0; guard < 80 && state.phase === 'playing'; guard++) {
      const result = greedyAct(state);
      if (!result) break;
      state = result.state;
    }
    if (state.phase !== 'shop') return;
    state = shopNaively(state, 6, { most: 4, reserve: 3 }).state;
    if (round === 5 || round === 8) {
      const slot = (round + 1) / 3 - 1;
      const res: Record<string, number[]> = {};
      for (const id of OMEN_POOLS[round === 5 ? 'greater' : 'final'].filter((omen) => !isSecretOmen(omen))) {
        const schedule = [...state.challenge.schedule] as OmenId[];
        schedule[slot] = id;
        res[id] = trialsOf(leaveShop(setSchedule(state, schedule)));
      }
      rows.push({ at: round + 1, res });
    }
    state = leaveShop(state);
  }
}

const deadline = Date.now() + Number(seconds) * 1000;
for (let seed = Number(first) + Number(shard); Date.now() < deadline; seed += Number(shards)) {
  const options = { board: BOARDS[seed % 6], instrument: DEVICES[Math.floor(seed / 6) % 6] };
  if (trial === 'keep') keepsakes(seed, options);
  else omens(seed, options);
}
writeFileSync(out, JSON.stringify(rows));
