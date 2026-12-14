/*
 * The discard relics in play. Run from a checkout's root:
 *
 *   node sim/run.mjs discard [--seeds 100] [--boards classic,weaver] [--workers 4] [--only archetypes|pool]
 *
 * Two experiments, each on the same seeds for every group (each seed on one board and one instrument
 * in turn, as the balance lab spreads them):
 *
 * 1. Archetypes. Each relic set is granted before Measure I, which is then begun again, and the
 *    Attempt is played to its end without shopping, so only the relics differ from the control:
 *      none          — the control
 *      economy       — the Wastebasket, the Pawnbroker, the Kaleidoscope
 *      scoring       — the Undertaker, the Chromatic Funeral, the Inkwell
 *      manipulation  — the Curator, the Limner's Brush, the Phoenix
 *      hybrid        — the Wastebasket, the Kaleidoscope, the Chromatic Funeral
 *      and each discard relic (DISCARD_RELICS) alone.
 *    Practitioners: greedy (one action ahead; values a discard by what the relics pay), careful (the
 *    same, and weighs how well each stone fits before setting it aside), and beam (a search that sees
 *    the bag: an upper bound on skill).
 *
 * 2. The Workshop pool. Whole Attempts with shopping, with every discard relic in the relic pool and
 *    without them (removed from the draw for this run only), to see what they change for a shopper:
 *      newcomer   — greedy, buys the first relic on the counter, then inscriptions and stones
 *      careful    — careful, buys any discard relic offered first, then shops as the newcomer
 *      tactician  — beam, shops as the newcomer
 *
 * Reported per group: how far Attempts get (share keeping Measure III, V and IX), where they end,
 * discards per Measure, money the discards paid, growth, actions left on keeping a Measure, and
 * Measures that ended with actions left but no legal move. These are automated runs, not playtests.
 */
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { availableParallelism } from 'node:os';
import { writeFileSync } from 'node:fs';
import { DISCARD_RELICS, DISCARD_VALUES, RELIC_DEFS, RELIC_IDS } from '../src/game/defs';
import { createRun, grantRelic, leaveShop, restartRound } from '../src/game/game';
import { greedyAct, playBeam, purchases, shopNaively } from '../scripts/balance/bots';
import type { BoardId, GameState, InstrumentId, RelicId } from '../src/game/types';

const BOARDS: BoardId[] = ['classic', 'weaver', 'nexus', 'labyrinth', 'ascetic', 'fractured'];
const INSTRUMENTS: InstrumentId[] = ['astrolabe', 'carillon', 'balance', 'automaton', 'prism', 'reckoner'];

const ARCHETYPES: Record<string, RelicId[]> = {
  none: [],
  economy: ['the-wastebasket', 'the-pawnbroker', 'the-kaleidoscope'],
  scoring: ['the-undertaker', 'the-chromatic-funeral', 'the-inkwell'],
  manipulation: ['the-curator', 'the-limners-brush', 'the-phoenix'],
  hybrid: ['the-wastebasket', 'the-kaleidoscope', 'the-chromatic-funeral'],
  ...Object.fromEntries(DISCARD_RELICS.map((id) => [id, [id]])),
};

interface Practitioner {
  name: string;
  play: 'greedy' | 'beam';
  /** Weighs how well a stone fits before discarding it. */
  careful: boolean;
  shop: 'none' | 'naive' | 'discard-first';
  width?: number;
}

const PRACTITIONERS: Record<string, Practitioner> = {
  greedy: { name: 'greedy', play: 'greedy', careful: false, shop: 'none' },
  careful: { name: 'careful', play: 'greedy', careful: true, shop: 'none' },
  beam: { name: 'beam', play: 'beam', careful: false, shop: 'none', width: 6 },
  newcomer: { name: 'newcomer', play: 'greedy', careful: false, shop: 'naive' },
  'careful-shopper': { name: 'careful-shopper', play: 'greedy', careful: true, shop: 'discard-first' },
  tactician: { name: 'tactician', play: 'beam', careful: false, shop: 'naive', width: 6 },
};

interface Task {
  id: number;
  experiment: 'archetypes' | 'pool';
  arm: string;
  practitioner: string;
  seed: number;
  board: BoardId;
  instrument: InstrumentId;
}

interface MeasureLog {
  round: number;
  kept: boolean;
  score: number;
  target: number;
  given: number;
  left: number;
  discards: number;
  /** Money the discards paid this Measure (the Pawnbroker). */
  paid: number;
  /** Base value the discards gave this Measure (the Inkwell; the Phoenix is counted apart). */
  growth: number;
  kaleidoscope: boolean;
  phoenix: boolean;
  /** Ended with actions left and no legal action. */
  stuck: boolean;
  /** Discard relics owned while it was played. */
  owned: number;
}

interface AttemptLog {
  task: Task;
  measures: MeasureLog[];
  won: boolean;
  /** Discard relics bought in the Workshop. */
  bought: number;
}

/* ───────────── the worker ───────────── */

const FULL_POOL = [...RELIC_IDS];
function usePool(arm: string) {
  RELIC_IDS.length = 0;
  RELIC_IDS.push(...(arm === 'without' ? FULL_POOL.filter((id) => !DISCARD_RELICS.includes(id)) : FULL_POOL));
}

function playMeasure(state: GameState, who: Practitioner): GameState {
  if (who.play === 'beam') return playBeam(state, who.width ?? 6);
  let current = state;
  for (let guard = 0; guard < 80 && current.phase === 'playing'; guard++) {
    const result = greedyAct(current, who.careful);
    if (!result) break;
    current = result.state;
  }
  return current;
}

function shopFor(state: GameState, who: Practitioner): { state: GameState; bought: number } {
  let current = state;
  let bought = 0;
  if (who.shop === 'discard-first') {
    for (let pick = 0; pick < 3; pick++) {
      const ware = purchases(current).find((entry) => entry.kind === 'relic' && DISCARD_RELICS.includes(entry.id as RelicId));
      if (!ware) break;
      const result = ware.buy(current);
      if (!result.ok) break;
      current = result.state;
      bought += 1;
    }
  }
  const before = current.relics.length;
  const shopped = shopNaively(current, 6);
  bought += shopped.state.relics.slice(before).filter((id) => DISCARD_RELICS.includes(id)).length;
  return { state: shopped.state, bought };
}

function run(task: Task): AttemptLog {
  usePool(task.experiment === 'pool' ? task.arm : 'with');
  const who = PRACTITIONERS[task.practitioner];
  let state = createRun(task.seed, { board: task.board, instrument: task.instrument });
  if (task.experiment === 'archetypes') {
    for (const id of ARCHETYPES[task.arm]) state = grantRelic(state, id);
    state = restartRound(state);
  }
  const measures: MeasureLog[] = [];
  let bought = 0;
  for (let guard = 0; guard < 9; guard++) {
    const round = state.round;
    const target = state.target;
    const given = state.actions;
    const owned = state.relics.filter((id) => DISCARD_RELICS.includes(id)).length;
    state = playMeasure(state, who);
    const memory = state.memory;
    const discards = memory.discards?.length ?? 0;
    const kept = state.phase === 'shop' || state.phase === 'victory';
    measures.push({
      round,
      kept,
      score: Number(state.scoreExact || state.score),
      target,
      given,
      left: state.actions,
      discards,
      paid: memory.pawned ?? 0,
      growth: state.relics.includes('the-inkwell') ? discards * DISCARD_VALUES.inkwell : 0,
      kaleidoscope: !!memory.kaleidoscope,
      phoenix: !!memory.phoenix,
      stuck: state.phase === 'defeat' && state.actions > 0,
      owned,
    });
    if (state.phase !== 'shop') break;
    if (who.shop !== 'none') {
      const shopped = shopFor(state, who);
      state = shopped.state;
      bought += shopped.bought;
    }
    state = leaveShop(state);
  }
  return { task, measures, won: state.phase === 'victory', bought };
}

if (!isMainThread && workerData === 'discard') {
  parentPort!.on('message', (task: Task) => parentPort!.postMessage(run(task)));
}

/* ───────────── the report ───────────── */

const pct = (value: number) => (Number.isFinite(value) ? `${(value * 100).toFixed(1)}%` : '–');
const num = (value: number, digits = 2) => (Number.isFinite(value) ? value.toFixed(digits) : '–');
const mean = (values: number[]) => (values.length ? values.reduce((sum, v) => sum + v, 0) / values.length : NaN);

interface Row {
  group: string;
  n: number;
  kept3: number;
  kept5: number;
  won: number;
  meanKept: number;
  endEarly: number;
  endMiddle: number;
  endLate: number;
  discards: number;
  paid: number;
  growth: number;
  left: number;
  stuck: number;
  kaleidoscope: number;
  phoenix: number;
  bought: number;
}

function summarize(group: string, logs: AttemptLog[]): Row {
  const keptOf = (log: AttemptLog) => log.measures.filter((m) => m.kept).length;
  const measures = logs.flatMap((log) => log.measures);
  const keptMeasures = measures.filter((m) => m.kept);
  const ended = logs.filter((log) => !log.won);
  const endIn = (from: number, to: number) => ended.filter((log) => {
    const last = log.measures[log.measures.length - 1].round;
    return last >= from && last <= to;
  }).length / logs.length;
  return {
    group,
    n: logs.length,
    kept3: logs.filter((log) => keptOf(log) >= 3).length / logs.length,
    kept5: logs.filter((log) => keptOf(log) >= 5).length / logs.length,
    won: logs.filter((log) => log.won).length / logs.length,
    meanKept: mean(logs.map(keptOf)),
    endEarly: endIn(1, 3),
    endMiddle: endIn(4, 6),
    endLate: endIn(7, 9),
    discards: mean(measures.map((m) => m.discards)),
    paid: mean(measures.map((m) => m.paid)),
    growth: mean(measures.map((m) => m.growth)),
    left: mean(keptMeasures.map((m) => m.left)),
    stuck: measures.filter((m) => m.stuck).length / Math.max(1, measures.length),
    kaleidoscope: measures.filter((m) => m.kaleidoscope).length / Math.max(1, measures.length),
    phoenix: measures.filter((m) => m.phoenix).length / Math.max(1, measures.length),
    bought: mean(logs.map((log) => log.bought)),
  };
}

function table(rows: Row[], pool: boolean): string {
  const head = ['group', 'Attempts', 'kept III', 'kept V', 'won', 'Measures kept', 'end I–III', 'end IV–VI', 'end VII–IX', 'discards/Measure', '$ paid/Measure', 'growth/Measure', 'actions left on keeping', 'no legal move', 'Kaleidoscope', 'Phoenix'];
  if (pool) head.push('discard relics bought');
  const lines = [`| ${head.join(' | ')} |`, `|${head.map(() => '---').join('|')}|`];
  for (const row of rows) {
    const cells = [row.group, String(row.n), pct(row.kept3), pct(row.kept5), pct(row.won), num(row.meanKept), pct(row.endEarly), pct(row.endMiddle), pct(row.endLate), num(row.discards), num(row.paid), num(row.growth), num(row.left), pct(row.stuck), pct(row.kaleidoscope), pct(row.phoenix)];
    if (pool) cells.push(num(row.bought));
    lines.push(`| ${cells.join(' | ')} |`);
  }
  return lines.join('\n');
}

/** Per Measure, how often each group kept it, of the Attempts that reached it. */
function byMeasure(groups: [string, AttemptLog[]][]): string {
  const head = ['group', ...['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX']];
  const lines = [`| ${head.join(' | ')} |`, `|${head.map(() => '---').join('|')}|`];
  for (const [group, logs] of groups) {
    const cells = [group];
    for (let round = 1; round <= 9; round++) {
      const at = logs.flatMap((log) => log.measures.filter((m) => m.round === round));
      cells.push(at.length ? `${pct(at.filter((m) => m.kept).length / at.length)} (${at.length})` : '–');
    }
    lines.push(`| ${cells.join(' | ')} |`);
  }
  return lines.join('\n');
}

function parse(argv: string[]) {
  const options = { seeds: 100, boards: BOARDS, workers: availableParallelism(), only: '' as '' | 'archetypes' | 'pool', json: '', firstSeed: 1, beam: true };
  for (let i = 0; i < argv.length; i++) {
    const flag = argv[i];
    const value = () => argv[++i];
    if (flag === '--seeds') options.seeds = Number(value());
    else if (flag === '--first-seed') options.firstSeed = Number(value());
    else if (flag === '--boards') options.boards = value().split(',') as BoardId[];
    else if (flag === '--workers') options.workers = Number(value());
    else if (flag === '--only') options.only = value() as 'archetypes' | 'pool';
    else if (flag === '--json') options.json = value();
    else if (flag === '--no-beam') options.beam = false;
    else throw new Error(`Unknown option ${flag}`);
  }
  return options;
}

async function main() {
  const options = parse(process.argv.slice(2));
  const slots: { seed: number; board: BoardId; instrument: InstrumentId }[] = [];
  // Each board gets `seeds` Attempts, the instruments taken in turn.
  for (const board of options.boards) {
    for (let k = 0; k < options.seeds; k++) slots.push({ seed: options.firstSeed + k, board, instrument: INSTRUMENTS[k % INSTRUMENTS.length] });
  }
  const tasks: Task[] = [];
  const add = (experiment: Task['experiment'], arm: string, practitioner: string) => {
    for (const slot of slots) tasks.push({ id: tasks.length, experiment, arm, practitioner, ...slot });
  };
  if (options.only !== 'pool') {
    for (const arm of Object.keys(ARCHETYPES)) {
      add('archetypes', arm, 'greedy');
      add('archetypes', arm, 'careful');
      if (options.beam && !DISCARD_RELICS.includes(arm as RelicId)) add('archetypes', arm, 'beam');
    }
  }
  if (options.only !== 'archetypes') {
    for (const arm of ['with', 'without']) {
      add('pool', arm, 'newcomer');
      add('pool', arm, 'careful-shopper');
      if (options.beam) add('pool', arm, 'tactician');
    }
  }
  const queue = [...tasks].sort((a, b) => Number(PRACTITIONERS[b.practitioner].play === 'beam') - Number(PRACTITIONERS[a.practitioner].play === 'beam'));
  const logs: AttemptLog[] = [];
  const started = Date.now();
  await new Promise<void>((resolve, reject) => {
    const count = Math.min(options.workers, queue.length);
    let active = count;
    if (!count) resolve();
    for (let w = 0; w < count; w++) {
      const worker = new Worker(process.argv[1], { workerData: 'discard' });
      const feed = () => {
        const task = queue.shift();
        if (task) worker.postMessage(task);
        else {
          void worker.terminate();
          if (--active === 0) resolve();
        }
      };
      worker.on('message', (log: AttemptLog) => {
        logs.push(log);
        if (logs.length % 50 === 0) process.stderr.write(`\r  ${logs.length}/${tasks.length} · ${Math.round((Date.now() - started) / 1000)}s`);
        feed();
      });
      worker.on('error', reject);
      feed();
    }
  });
  process.stderr.write('\n');
  logs.sort((a, b) => a.task.id - b.task.id);
  if (options.json) writeFileSync(options.json, JSON.stringify(logs));

  const out: string[] = [];
  out.push(`# Discard relics in play`, '', `${options.seeds} seeds on each of ${options.boards.join(', ')}, instruments in turn; ${Math.round((Date.now() - started) / 1000)}s.`, '');
  const grouped = (experiment: string, practitioner: string, arm: string) => logs.filter((log) => log.task.experiment === experiment && log.task.practitioner === practitioner && log.task.arm === arm);
  if (options.only !== 'pool') {
    for (const practitioner of ['greedy', 'careful', 'beam']) {
      const arms = Object.keys(ARCHETYPES).filter((arm) => grouped('archetypes', practitioner, arm).length);
      if (!arms.length) continue;
      out.push(`## Archetypes, ${practitioner}, no shopping`, '');
      out.push(table(arms.map((arm) => summarize(arm === 'none' ? 'none (control)' : arm in RELIC_DEFS ? RELIC_DEFS[arm as RelicId].name : arm, grouped('archetypes', practitioner, arm))), false), '');
      out.push('Kept, of the Attempts that reached each Measure:', '');
      out.push(byMeasure(arms.map((arm) => [arm, grouped('archetypes', practitioner, arm)])), '');
    }
  }
  if (options.only !== 'archetypes') {
    for (const practitioner of ['newcomer', 'careful-shopper', 'tactician']) {
      const arms = ['with', 'without'].filter((arm) => grouped('pool', practitioner, arm).length);
      if (!arms.length) continue;
      out.push(`## The Workshop pool, ${practitioner}`, '');
      out.push(table(arms.map((arm) => summarize(arm === 'with' ? `with the ${DISCARD_RELICS.length} discard relics` : 'without them', grouped('pool', practitioner, arm))), true), '');
      out.push(byMeasure(arms.map((arm) => [arm, grouped('pool', practitioner, arm)])), '');
    }
  }
  console.log(out.join('\n'));
}

if (isMainThread) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.stack : error);
    process.exit(1);
  });
}
