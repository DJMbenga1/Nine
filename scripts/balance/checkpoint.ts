// Bundle with esbuild --platform=node --bundle and run shards 0, 1, 2. One JSON line per Attempt.
import { argv } from 'node:process';
import { BOARD_IDS } from '../../src/game/boards';
import { INSTRUMENT_IDS } from '../../src/game/instruments';
import { createRun, leaveShop, restockShop, endRound, holdsMeasure } from '../../src/game/game';
import { restockCost } from '../../src/game/workshop';
import { ENGRAVING_TAGS, INSCRIPTION_TAGS, RELIC_TAGS } from '../../src/game/tags';
import type { GameState, TagWeights } from '../../src/game/types';
import { playGreedy, purchases } from './bots';

const shard = Number(argv[2]);
if (![0,1,2].includes(shard)) throw Error('Expected shard 0, 1 or 2');
const tags: Record<string, Partial<Record<string, TagWeights>>> = {
  engraving: ENGRAVING_TAGS, inscription: INSCRIPTION_TAGS, relic: RELIC_TAGS,
};
function visit(state: GameState, adapt: boolean, log: string[], spread: boolean) {
  const greater = adapt && [4,5].includes(state.round) ? state.challenge.schedule[1] : null;
  function rank({ kind, id }: ReturnType<typeof purchases>[number]) {
    const w = tags[kind]?.[id] ?? {};
    const priority = ['study','engraving','relic','inscription'].indexOf(kind);
    if (greater === 'erasure' && kind === 'inscription') return -1;
    if (greater === 'false-geometry' && kind === 'study') return -1;
    if (greater === 'fixed-form' || greater === 'broken-serpent') {
      if (w.restoration || w['repeat-line'] || (greater === 'fixed-form' && w.move)) return -1;
      if (w.place || w['fresh-line'] || w.double) return priority + 4;
    }
    if (greater === 'great-silence' && w.resonance) return -1;
    return priority;
  }
  for (let picks = 0; picks < 6;) {
    const choices = purchases(state, undefined, spread).filter(x => rank(x) >= 0 && x.price <= state.money).sort((a,b) => rank(b)-rank(a));
    if (adapt && state.money >= 3 && (!choices.length || rank(choices[0]) < 2)
        && restockCost(state.shop, state.relics, state.boardId, state.degree) === 0) {
      const roll = restockShop(state);
      if (!roll.ok || roll.state.money !== state.money) throw Error('Invalid free restock');
      log.push('restock');
      state = roll.state;
      continue;
    }
    const before = state;
    for (const option of choices) {
      const result = option.buy(state);
      if (!result.ok) continue;
      log.push(option.label);
      state = result.state;
      picks++;
      break;
    }
    if (state === before) break;
  }
  return state;
}
// "fresh" spreads 360 different deals evenly over the 36 combinations.
// 'paired' replays both inscription buyers on the same 360 deals.
const paired = argv[3] === 'paired';
const fresh = paired || argv[3] === 'fresh';
const firstSeed = paired ? Number(argv[4] ?? 30101) : 20101;
for (let i = shard; i < (fresh ? 10 : 12); i += 3) {
  for (const board of BOARD_IDS) for (const instrument of INSTRUMENT_IDS) for (const adapt of fresh ? [true] : [false, true]) {
    const seed = fresh ? firstSeed + i * 36 + BOARD_IDS.indexOf(board) * 6 + INSTRUMENT_IDS.indexOf(instrument) : 10101 + i;
    for (const spread of paired ? [false, true] : [false]) {
      let state = createRun(seed, { board, instrument });
      const measures: Array<{ round: number; target: number; score: number; omen?: string; shop: string[]; clear: boolean }> = [];
      while (state.phase === 'playing') {
        const {round, target, challenge} = state;
        state = playGreedy(state);
        if (state.phase === 'playing' && holdsMeasure(state)) state = endRound(state);
        if (state.phase === 'playing') throw Error('Unfinished Measure');
        const shop: string[] = [];
        measures.push({round, target, score: state.score, omen: challenge.measure?.omens[0], shop,
          clear: state.phase === 'shop' || state.phase === 'victory'});
        if (state.phase !== 'shop') break;
        const paid = visit(state, adapt, shop, spread);
        const next = leaveShop(paid);
        if (round === 4 && !paid.challenge.schedule[1]) throw Error('Missing preview');
        if (round === 5 && next.challenge.measure?.omens[0] !== paid.challenge.schedule[1]) throw Error('Preview drift');
        state = next;
      }
      console.log(JSON.stringify({seed, board, instrument, adapt, ...(paired ? { spread } : {}), measures}));
    }
  }
}
