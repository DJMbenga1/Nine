// Bundle for Node, then run shard 0 through 3. Each JSON line is one complete Attempt.
import { readFileSync } from 'node:fs';
import { argv } from 'node:process';
import { BOARD_IDS } from '../../src/game/boards';
import { INSTRUMENT_IDS } from '../../src/game/instruments';
import { createRun, endRound, holdsMeasure, leaveShop, setChallenges, setHoldRound } from '../../src/game/game';
import { ENGRAVING_TAGS, INSCRIPTION_TAGS, RELIC_TAGS, STOCK_TAGS } from '../../src/game/tags';
import type { GameState, TagWeights } from '../../src/game/types';
import { playGreedy, setRecorder, purchases, shopByOutlook } from './bots';

const styles = ['mastery', 'engraving', 'stones', 'relic', 'economy', 'hybrid'] as const;
type Style = typeof styles[number];
const tags: Record<string, Partial<Record<string, TagWeights>>> = {
  relic: RELIC_TAGS, stone: STOCK_TAGS, inscription: INSCRIPTION_TAGS, engraving: ENGRAVING_TAGS,
};

type Policy = Style | 'improve' | 'compact' | 'cull';

function shop(state: GameState, style: Policy, bought: string[]) {
  // Hybrid spends its first pick on the best projected gain per dollar over a shuffled deal.
  if (style === 'hybrid') {
    const choice = shopByOutlook(state, { rollouts: 1, picks: 1, threshold: 0.02 });
    state = choice.state;
    bought.push(...choice.log.bought.map(x => x.label));
  }
  const rank = ({kind, id}: ReturnType<typeof purchases>[number]) => {
    const weights = tags[kind]?.[id];
    if (style === 'economy' && weights?.economy) return 20 + weights.economy;
    if (style === 'cull' && id === 'cull') return 19;
    if (style === 'stones' || style === 'improve' || style === 'compact' || style === 'cull') {
      if (kind === 'inscription' || id === 'polish') return 21 + (weights?.growth ?? 0);
      if (kind === 'stone' && style === 'stones' && id !== 'stone') return 20;
      if (kind === 'stone' && (style === 'compact' || style === 'cull')) return -1;
    }
    if (style === 'mastery' && kind === 'study') return 20;
    if (style === kind) return 20;
    // All styles use the same fallback when the preferred bay is missing or unaffordable.
    return ['stone', 'study', 'inscription', 'engraving', 'relic'].indexOf(kind);
  };
  while (bought.length < 6) {
    const options = purchases(state).filter(x => rank(x) >= 0).sort((a,b) => rank(b) - rank(a));
    const before = state;
    for (const option of options) {
      const result = option.buy(state);
      if (!result.ok) continue;
      bought.push(option.label);
      state = result.state;
      break;
    }
    if (before === state) break;
  }
  return state;
}

function attempt(i: number, style: Style) {
  const seed = 9101 + i;
  const board = BOARD_IDS[i % BOARD_IDS.length];
  const instrument = INSTRUMENT_IDS[Math.floor(i / BOARD_IDS.length) % INSTRUMENT_IDS.length];
  let state = createRun(seed, { board, instrument });
  const start = state.relics;
  let sixthWithoutOmen: number | undefined;
  const measures: {
    round: number; target: number; omens?: string[]; score: number;
    kept: boolean; left: number; full: number; bought: string[];
  }[] = [];
  while (state.phase === 'playing') {
    const opening = state;
    state = playGreedy(opening);
    if (state.phase === 'playing' && holdsMeasure(state)) state = endRound(state);
    if (state.phase === 'playing') throw Error('Unfinished Attempt ' + seed);
    const kept = state.phase === 'shop' || state.phase === 'victory';
    const bought: string[] = [];
    // Replay late clears separately. Never spend the extra points or money in the live run.
    const full = kept && opening.round >= 5 && state.actions > 0
      ? playGreedy(setHoldRound(opening, true)) : state;
    if (full.phase === 'playing') throw Error('Unfinished replay ' + seed);
    measures.push({ round: opening.round, target: opening.target, omens: opening.challenge.measure?.omens,
      score: state.score, kept, left: state.actions, full: full.score, bought });
    if (state.phase !== 'shop') break;
    const paid = shop(state, style, bought);
    state = leaveShop(paid);
    if (state.round === 6) {
      // Branch before dealing so changes to the hand and action budget also disappear.
      const control = leaveShop(setChallenges(paid, false));
      if (control.target !== state.target || control.challenge.measure?.omens.length) throw Error('Invalid control');
      const result = playGreedy(control);
      if (result.phase === 'playing' && !holdsMeasure(result)) throw Error('Incomplete control');
      sixthWithoutOmen = result.score;
    }
  }
  console.log(JSON.stringify({ seed, board, instrument, style, start, sixthWithoutOmen, won: state.phase === 'victory', measures }));
}

const shard = Number(argv[2]);
if (!Number.isInteger(shard) || shard < 0 || shard > 3) throw Error('Expected shard 0 through 3');
function finish(opening: GameState) {
  let state = playGreedy(opening);
  if (state.phase === 'playing' && holdsMeasure(state)) state = endRound(state);
  if (state.phase === 'playing') throw Error('Incomplete Measure');
  return state;
}

// Branch from the last Workshop before VI. These are diagnostic replays only.
// Force one alternative first purchase, then resume the baseline priority.
function alternatives(visit: GameState, actual: string[]) {
  const omen = visit.challenge.upcoming?.omens[0];
  if (!omen || !visit.challenge.revealed.includes(6)) throw Error('Missing Greater Omen reveal');
  function replay(paid: GameState) {
    const opening = leaveShop(paid);
    if (opening.challenge.measure?.omens[0] !== omen) throw Error('Changed Omen');
    return finish(opening).score;
  }
  const scores: Record<string, number> = { save: replay(visit) };
  for (const option of purchases(visit)) {
    if (option.label === actual[0]) continue;
    const result = option.buy(visit);
    if (!result.ok) continue;
    scores[option.label] = replay(shop(result.state, 'relic', [option.label]));
  }
  return scores;
}

function followUp(seed: number, board: typeof BOARD_IDS[number], instrument: typeof INSTRUMENT_IDS[number], policy: Policy) {
  let state = createRun(seed, { board, instrument });
  const measures: Array<{round:number; score:number; left:number; actions:number; size:number;
    mills:number; restores:number; doubles:number; bought:string[]; omen?:string}> = [];
  let options: Record<string, number> | undefined;
  while (state.phase === 'playing') {
    const opening = state;
    let mills = 0, restores = 0, doubles = 0;
    setRecorder(({score}) => {
      for (const line of score?.mills ?? []) {
        mills++;
        if (line.formation === 'restoration') restores++;
        if (line.formation === 'double') doubles++;
      }
    });
    try { state = finish(opening); } finally { setRecorder(null); }
    const bought: string[] = [];
    measures.push({ round: opening.round, score: state.score, left: state.actions, actions: opening.actions,
      size: opening.hand.length + opening.bag.length + opening.board.filter(x => x && !x.spectral).length,
      mills, restores, doubles, bought, omen: opening.challenge.measure?.omens[0] });
    if (state.phase !== 'shop') break;
    const paid = shop(state, policy, bought);
    if (state.round === 5 && policy === 'relic') options = alternatives(state, bought);
    state = leaveShop(paid);
  }
  console.log(JSON.stringify({seed, board, instrument, policy, measures, options, won: state.phase === 'victory'}));
}

// Recreate the original audit's two most damaging Greater Omen groups. Match every
// opening score and purchase before comparing the alternatives with the original VI.
function replayFile(path: string) {
  const input: string = readFileSync(path, 'utf8');
  for (const line of input.trim().split('\n')) {
    const row = JSON.parse(line) as {
      seed: number; board: GameState['boardId']; instrument: GameState['instrumentId']; style: Style;
      measures: {score: number; bought: string[]; omens: string[]}[];
    };
    const sixth = row.measures[5];
    if (!sixth || !['broken-serpent','fixed-form'].includes(sixth.omens[0])) continue;
    let state = createRun(row.seed, { board: row.board, instrument: row.instrument });
    for (const expected of row.measures.slice(0, 5)) {
      const visit = finish(state);
      const bought: string[] = [];
      const paid = shop(visit, row.style, bought);
      if (visit.score !== expected.score || JSON.stringify(bought) !== JSON.stringify(expected.bought)) throw Error('Replay mismatch');
      state = leaveShop(paid);
      if (visit.round === 5) {
        if (state.challenge.measure?.omens[0] !== sixth.omens[0] || finish(state).score !== sixth.score) throw Error('VI mismatch');
        console.log(JSON.stringify({ ...row, options: alternatives(visit, bought) }));
      }
    }
  }
}

if (argv[3] === '--replay') {
  replayFile(argv[4]);
} else if (argv.includes('--follow-up')) {
  for (let i = shard; i < 72; i += 4) {
    const board = BOARD_IDS[i % 6], device = INSTRUMENT_IDS[Math.floor(i / 6) % 6];
    for (const policy of ['stones', 'improve', 'compact', 'cull'] as const) followUp(9101 + i, board, device, policy);
    for (const instrument of INSTRUMENT_IDS) followUp(10101 + Math.floor(i / 6), board, instrument, 'relic');
  }
} else {
  for (let i = shard; i < 72; i += 4) for (const style of styles) attempt(i, style);
}
