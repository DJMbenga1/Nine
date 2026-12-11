/**
 * The balance lab: plays many Attempts headless, in parallel, under a chosen balance, and reports
 * what a practitioner who never shops can reach against what one who shops can.
 *
 *   npm run balance -- --preset playtest-1 --seeds 48
 *   npm run balance -- --set targets=80,120,160,200,260,330,420,520,700 --set actions=11 --mode attempt
 *   npm run balance -- --help
 *
 * Bundled by scripts/balance/run.mjs; the same file runs as the main thread and as each worker.
 */
// The scripts are not part of the type-checked project (no Node types are installed); esbuild bundles them as they are.
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { availableParallelism } from 'node:os';
import { writeFileSync } from 'node:fs';
import { BALANCE_PRESETS, DEFAULT_BALANCE, useBalance, type BalanceConfig, type StartingBag } from '../../src/game/defs';
import type { BoardId, InstrumentId } from '../../src/game/types';
import { POLICIES, runAttempt, runCeiling, type AttemptRecord, type CeilingRecord, type Policy } from './simulate';

const BOARDS: BoardId[] = ['classic', 'weaver', 'nexus', 'labyrinth', 'ascetic', 'fractured'];
const INSTRUMENTS: InstrumentId[] = ['astrolabe', 'carillon', 'balance', 'automaton', 'prism', 'reckoner'];

interface Task {
  id: number;
  kind: 'attempt' | 'ceiling';
  seed: number;
  board: BoardId;
  instrument: InstrumentId;
  policy: Policy;
  balance: BalanceConfig;
}

type Result = { id: number; kind: 'attempt'; record: AttemptRecord } | { id: number; kind: 'ceiling'; record: CeilingRecord };

/* ───────────── worker ───────────── */

function work(task: Task): Result {
  useBalance(task.balance);
  const options = { board: task.board, instrument: task.instrument };
  if (task.kind === 'ceiling') return { id: task.id, kind: 'ceiling', record: runCeiling(task.seed, options, task.policy) };
  return { id: task.id, kind: 'attempt', record: runAttempt(task.seed, options, task.policy) };
}

if (!isMainThread && workerData === 'lab') {
  parentPort!.on('message', (task: Task) => parentPort!.postMessage(work(task)));
}

/* ───────────── options ───────────── */

interface Options {
  preset: string;
  sets: string[];
  mode: 'ceiling' | 'attempt' | 'both';
  policies: string[];
  ceilings: string[];
  seeds: number;
  firstSeed: number;
  boards: BoardId[];
  instruments: InstrumentId[];
  workers: number;
  json: string | null;
  quiet: boolean;
}

const HELP = `Ninefold balance lab

  npm run balance -- [options]

  --preset <id>        balance preset to start from (${Object.keys(BALANCE_PRESETS).join(', ')}); default ${DEFAULT_BALANCE}
  --set <key=value>    change one number of the preset; repeat for more:
                         targets=70,100,...      nine targets (or targetScale=0.9)
                         actions=12,12,...       nine budgets, or one for all (or actionsDelta=-1)
                         handSize=4  startingMoney=6  hollowNinthTarget=400 (or none)
                         bagSize=12              scale every starting bag to this many stones
                         natures=standard|common|tame   nature odds of starting stones
                         clearBase=7  clearCap=3 the money for keeping a Measure
  --mode <m>           ceiling | attempt | both (default both)
  --policies <list>    practitioners who make Attempts; default all five:
                         hoarder         plays well (a search that sees the bag), never shops
                         casual-hoarder  plays one action ahead, never shops
                         newcomer        plays one action ahead, buys relics and inscriptions as they come
                         casual          plays one action ahead, rates each ware by playing ahead with it
                         expert          plays well, rates each ware by playing ahead with it
  --ceilings <list>    practitioners who play every action of every Measure, to see how far the stones go; default hoarder
  --seeds <n>          Attempts per practitioner (default 36), spread over the boards and instruments
                       (36 seeds of all five take about five minutes on four cores)
  --first-seed <n>     first seed (default 1)
  --boards <list>      default all six; e.g. classic
  --instruments <list> default all six
  --workers <n>        threads (default: every core)
  --json <file>        also write every record
  --quiet              no progress line
`;

function parse(argv: string[]): Options {
  const options: Options = {
    preset: DEFAULT_BALANCE,
    sets: [],
    mode: 'both',
    policies: ['hoarder', 'casual-hoarder', 'newcomer', 'casual', 'expert'],
    ceilings: ['hoarder'],
    seeds: 36,
    firstSeed: 1,
    boards: BOARDS,
    instruments: INSTRUMENTS,
    workers: Math.max(1, availableParallelism()),
    json: null,
    quiet: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const flag = argv[i];
    const value = () => {
      const next = argv[++i];
      if (next === undefined) throw new Error(`${flag} needs a value`);
      return next;
    };
    if (flag === '--help' || flag === '-h') {
      console.log(HELP);
      process.exit(0);
    } else if (flag === '--preset') options.preset = value();
    else if (flag === '--set') options.sets.push(value());
    else if (flag === '--mode') options.mode = value() as Options['mode'];
    else if (flag === '--policies') options.policies = value().split(',');
    else if (flag === '--ceilings') options.ceilings = value().split(',');
    else if (flag === '--seeds') options.seeds = Number(value());
    else if (flag === '--first-seed') options.firstSeed = Number(value());
    else if (flag === '--boards') options.boards = value().split(',') as BoardId[];
    else if (flag === '--instruments') options.instruments = value().split(',') as InstrumentId[];
    else if (flag === '--workers') options.workers = Number(value());
    else if (flag === '--json') options.json = value();
    else if (flag === '--quiet') options.quiet = true;
    else throw new Error(`Unknown option ${flag}. Try --help.`);
  }
  if (!BALANCE_PRESETS[options.preset]) throw new Error(`Unknown preset ${options.preset}`);
  for (const name of [...options.policies, ...options.ceilings]) if (!POLICIES[name]) throw new Error(`Unknown practitioner ${name}`);
  return options;
}

/** Scale a bag to `size` stones, keeping its shares (largest remainder, every color at least one). */
function scaleBag(bag: StartingBag, size: number): StartingBag {
  const total = bag.counts.reduce((sum, n) => sum + n, 0);
  const raw = bag.counts.map((n) => (n * size) / total);
  const counts = raw.map((n) => Math.max(1, Math.floor(n)));
  let left = size - counts.reduce((sum, n) => sum + n, 0);
  const order = raw.map((n, index) => ({ index, rest: n - Math.floor(n) })).sort((a, b) => b.rest - a.rest);
  for (let k = 0; left > 0; k++, left--) counts[order[k % 3].index] += 1;
  for (let k = 2; left < 0; k = (k + 2) % 3) {
    if (counts[k] > 1) {
      counts[k] -= 1;
      left += 1;
    }
  }
  counts.sort((a, b) => b - a);
  return { counts: counts as unknown as [number, number, number], weight: bag.weight };
}

const NATURES: Record<string, BalanceConfig['startingNatures']> = {
  standard: [
    { rarity: 'common', weight: 750 },
    { rarity: 'uncommon', weight: 190 },
    { rarity: 'rare', weight: 55 },
    { rarity: 'legendary', weight: 5 },
  ],
  /** Fewer free engines: uncommon and rare halved. */
  tame: [
    { rarity: 'common', weight: 875 },
    { rarity: 'uncommon', weight: 95 },
    { rarity: 'rare', weight: 28 },
    { rarity: 'legendary', weight: 2 },
  ],
  common: [{ rarity: 'common', weight: 1000 }],
};

const list = (text: string) => text.split(',').map((entry) => Number(entry.trim()));

export function buildBalance(preset: string, sets: string[]): BalanceConfig {
  const base = BALANCE_PRESETS[preset];
  const config: BalanceConfig = {
    ...base,
    targets: [...base.targets],
    actions: [...base.actions],
    startingBags: base.startingBags.map((bag) => ({ counts: [...bag.counts] as [number, number, number], weight: bag.weight })),
    startingNatures: base.startingNatures.map((row) => ({ ...row })),
    clearReward: { ...base.clearReward },
  };
  for (const set of sets) {
    const [key, value] = set.split('=');
    if (value === undefined) throw new Error(`--set ${set}: expected key=value`);
    if (key === 'targets') config.targets = list(value);
    else if (key === 'targetScale') config.targets = config.targets.map((n) => Math.round((n * Number(value)) / 5) * 5);
    else if (key === 'actions') {
      const budgets = list(value);
      config.actions = budgets.length === 1 ? Array(9).fill(budgets[0]) : budgets;
    } else if (key === 'actionsDelta') config.actions = config.actions.map((n) => n + Number(value));
    else if (key === 'handSize') config.handSize = Number(value);
    else if (key === 'startingMoney') config.startingMoney = Number(value);
    else if (key === 'hollowNinthTarget') config.hollowNinthTarget = value === 'none' ? null : Number(value);
    else if (key === 'bagSize') config.startingBags = config.startingBags.map((bag) => scaleBag(bag, Number(value)));
    else if (key === 'natures') {
      if (!NATURES[value]) throw new Error(`natures=${value}: choose ${Object.keys(NATURES).join(', ')}`);
      config.startingNatures = NATURES[value];
    } else if (key === 'clearBase') config.clearReward = { ...config.clearReward, base: Number(value) };
    else if (key === 'clearCap') config.clearReward = { ...config.clearReward, cap: Number(value) };
    else throw new Error(`--set ${key}: unknown key. Try --help.`);
  }
  if (config.targets.length !== 9 || config.actions.length !== 9) throw new Error('targets and actions need nine entries each');
  if (sets.length) {
    config.label = `${base.label} + ${sets.join(' ')}`;
    config.note = 'A lab variation.';
  }
  return config;
}

/* ───────────── statistics ───────────── */

function quantile(values: number[], q: number): number {
  if (!values.length) return NaN;
  const sorted = [...values].sort((a, b) => a - b);
  const at = (sorted.length - 1) * q;
  const low = Math.floor(at);
  const high = Math.ceil(at);
  return Math.round(sorted[low] + (sorted[high] - sorted[low]) * (at - low));
}

const pct = (n: number, of: number) => (of ? `${Math.round((100 * n) / of)}%` : '–');
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX'];

function table(rows: (string | number)[][]): string {
  const widths = rows[0].map((_, col) => Math.max(...rows.map((row) => String(row[col]).length)));
  return rows.map((row) => row.map((cell, col) => String(cell).padStart(widths[col])).join('  ')).join('\n');
}

export interface Summary {
  balance: BalanceConfig;
  /** Per practitioner, per Measure: p10, median, p90 and best score playing every action, and the share of seeds that reach that target, and every target so far. */
  ceilings: Record<string, { round: number; target: number; p10: number; p50: number; p90: number; max: number; reach: number; through: number; spent: number }[]>;
  attempts: Record<
    string,
    {
      n: number;
      won: number;
      /** Attempts ended at each Measure (index 0 = I). */
      ended: number[];
      /** Per Measure: median score / target among kept Measures, median actions left. */
      margin: number[];
      actionsLeft: number[];
      spent: number;
      purchases: Record<string, number>;
      /** Win rate by board and by instrument. */
      byBoard: Record<string, [number, number]>;
      byInstrument: Record<string, [number, number]>;
    }
  >;
}

export function summarize(balance: BalanceConfig, ceilings: CeilingRecord[], attempts: AttemptRecord[]): Summary {
  const summary: Summary = { balance, ceilings: {}, attempts: {} };
  const byPolicy = new Map<string, CeilingRecord[]>();
  for (const record of ceilings) byPolicy.set(record.policy, [...(byPolicy.get(record.policy) ?? []), record]);
  for (const [policy, records] of byPolicy) {
    const rows = [];
    for (let round = 1; round <= 9; round++) {
      const scores = records.map((record) => record.scores[round - 1]).filter((n) => n !== undefined);
      const target = balance.targets[round - 1];
      const reach = records.filter((record) => (record.scores[round - 1] ?? 0) >= record.targets[round - 1]).length;
      const through = records.filter((record) => record.scores.length >= round && record.scores.slice(0, round).every((n, k) => n >= record.targets[k])).length;
      const spent = records.reduce((sum, record) => sum + (record.spent[round - 1] ?? 0), 0) / records.length;
      rows.push({ round, target, p10: quantile(scores, 0.1), p50: quantile(scores, 0.5), p90: quantile(scores, 0.9), max: Math.max(...scores), reach: reach / records.length, through: through / records.length, spent });
    }
    summary.ceilings[policy] = rows;
  }
  const groups = new Map<string, AttemptRecord[]>();
  for (const record of attempts) groups.set(record.policy, [...(groups.get(record.policy) ?? []), record]);
  for (const [policy, records] of groups) {
    const ended = Array(9).fill(0);
    const purchases: Record<string, number> = {};
    const byBoard: Record<string, [number, number]> = {};
    const byInstrument: Record<string, [number, number]> = {};
    let spent = 0;
    for (const record of records) {
      if (!record.won) ended[Math.min(8, record.measures.length - 1)] += 1;
      for (const measure of record.measures) {
        spent += measure.spent;
        for (const label of measure.bought) {
          const kind = label.replace(/ @\d+$/, '').replace(/ (red|blue|green|prismatic)( (red|blue|green))?$/, '').replace(/ a$/, '');
          purchases[kind] = (purchases[kind] ?? 0) + 1;
        }
      }
      byBoard[record.board] ??= [0, 0];
      byBoard[record.board][0] += record.won ? 1 : 0;
      byBoard[record.board][1] += 1;
      byInstrument[record.instrument] ??= [0, 0];
      byInstrument[record.instrument][0] += record.won ? 1 : 0;
      byInstrument[record.instrument][1] += 1;
    }
    const margin: number[] = [];
    const actionsLeft: number[] = [];
    for (let round = 1; round <= 9; round++) {
      const kept = records.flatMap((record) => record.measures.filter((measure) => measure.round === round && measure.kept));
      margin.push(kept.length ? quantile(kept.map((measure) => Math.round((100 * measure.score) / Math.max(1, measure.target))), 0.5) / 100 : NaN);
      actionsLeft.push(kept.length ? quantile(kept.map((measure) => measure.actionsLeft), 0.5) : NaN);
    }
    summary.attempts[policy] = {
      n: records.length,
      won: records.filter((record) => record.won).length,
      ended,
      margin,
      actionsLeft,
      spent: records.length ? spent / records.length : 0,
      purchases,
      byBoard,
      byInstrument,
    };
  }
  return summary;
}

export function report(summary: Summary): string {
  const lines: string[] = [];
  const balance = summary.balance;
  lines.push(`Balance: ${balance.label}`);
  lines.push(`  targets ${balance.targets.join(' ')} · actions ${balance.actions.join(' ')} · Hollow IX ${balance.hollowNinthTarget ?? 'standard'}`);
  lines.push(
    `  hand ${balance.handSize} · money $${balance.startingMoney} · bag ${balance.startingBags.map((bag) => bag.counts.join('/')).join(' ')} · natures ${balance.startingNatures.map((row) => `${row.rarity} ${row.weight}`).join(', ')} · keep $${balance.clearReward.base}+${balance.clearReward.cap}`,
  );
  for (const [policy, ceiling] of Object.entries(summary.ceilings)) {
    lines.push('', `${policy}, playing every action of every Measure (how far the stones go):`);
    const rows: (string | number)[][] = [['Measure', 'target', 'p10', 'median', 'p90', 'best', 'reach', 'all so far', 'spent']];
    for (const row of ceiling) rows.push([ROMAN[row.round - 1], row.target, row.p10, row.p50, row.p90, row.max, pct(row.reach, 1), pct(row.through, 1), `$${row.spent.toFixed(1)}`]);
    lines.push(table(rows));
  }
  for (const [policy, data] of Object.entries(summary.attempts)) {
    lines.push('', `${policy}: won ${data.won}/${data.n} (${pct(data.won, data.n)}) · spent $${data.spent.toFixed(1)} an Attempt`);
    lines.push(`  ended at  ${data.ended.map((n, k) => `${ROMAN[k]}:${n}`).join(' ')}`);
    lines.push(`  margin    ${data.margin.map((n, k) => `${ROMAN[k]}:${Number.isNaN(n) ? '–' : n.toFixed(2)}`).join(' ')}`);
    lines.push(`  left      ${data.actionsLeft.map((n, k) => `${ROMAN[k]}:${Number.isNaN(n) ? '–' : n}`).join(' ')}`);
    const bought = Object.entries(data.purchases).sort((a, b) => b[1] - a[1]).slice(0, 8);
    if (bought.length) lines.push(`  bought    ${bought.map(([kind, n]) => `${kind} ×${n}`).join(', ')}`);
    lines.push(`  boards    ${Object.entries(data.byBoard).map(([id, [won, n]]) => `${id} ${won}/${n}`).join(' · ')}`);
    lines.push(`  instr.    ${Object.entries(data.byInstrument).map(([id, [won, n]]) => `${id} ${won}/${n}`).join(' · ')}`);
  }
  // The question the lab was built for: can the Ninth be kept without the Workshop?
  const entries = Object.entries(summary.attempts);
  const without = entries.filter(([policy]) => POLICIES[policy]?.shop === 'none');
  const withShop = entries.filter(([policy]) => POLICIES[policy] && POLICIES[policy].shop !== 'none');
  if (entries.length) {
    lines.push('', 'In short:');
    if (without.length) {
      const won = without.reduce((sum, [, data]) => sum + data.won, 0);
      const n = without.reduce((sum, [, data]) => sum + data.n, 0);
      lines.push(`  without the Workshop: ${won} of ${n} Attempts kept the Ninth${won === 0 ? ' (as it should be)' : ' (it should be none)'}`);
    }
    if (withShop.length) lines.push(`  with the Workshop:    ${withShop.map(([policy, data]) => `${policy} ${pct(data.won, data.n)}`).join(', ')}`);
  }
  return lines.join('\n');
}

/* ───────────── main ───────────── */

export async function runLab(options: Options, balance: BalanceConfig, entry: string): Promise<Summary> {
  const tasks: Task[] = [];
  const slot = (k: number) => ({
    seed: options.firstSeed + k,
    board: options.boards[k % options.boards.length],
    instrument: options.instruments[Math.floor(k / options.boards.length) % options.instruments.length],
  });
  if (options.mode !== 'attempt') {
    for (const name of options.ceilings) {
      for (let k = 0; k < options.seeds; k++) tasks.push({ id: tasks.length, kind: 'ceiling', ...slot(k), policy: POLICIES[name], balance });
    }
  }
  if (options.mode !== 'ceiling') {
    for (const name of options.policies) {
      for (let k = 0; k < options.seeds; k++) tasks.push({ id: tasks.length, kind: 'attempt', ...slot(k), policy: POLICIES[name], balance });
    }
  }
  // Slowest first, so the threads finish together.
  const cost = (task: Task) => (task.policy.shop === 'outlook' ? 3 : 0) + (task.policy.play === 'beam' ? 1 : 0) + (task.kind === 'ceiling' ? 1 : 0);
  const queue = [...tasks].sort((a, b) => cost(b) - cost(a));
  const results: Result[] = [];
  const started = Date.now();
  await new Promise<void>((resolve, reject) => {
    const count = Math.min(options.workers, queue.length);
    let active = count;
    if (!count) resolve();
    for (let w = 0; w < count; w++) {
      const worker = new Worker(entry, { workerData: 'lab' });
      const feed = () => {
        const task = queue.shift();
        if (task) worker.postMessage(task);
        else {
          void worker.terminate();
          if (--active === 0) resolve();
        }
      };
      worker.on('message', (result: Result) => {
        results.push(result);
        if (!options.quiet) {
          const seconds = Math.round((Date.now() - started) / 1000);
          process.stderr.write(`\r  ${results.length}/${tasks.length} done · ${seconds}s`);
        }
        feed();
      });
      worker.on('error', reject);
      feed();
    }
  });
  if (!options.quiet) process.stderr.write('\n');
  results.sort((a, b) => a.id - b.id);
  const ceilings = results.filter((result) => result.kind === 'ceiling').map((result) => result.record as CeilingRecord);
  const attempts = results.filter((result) => result.kind === 'attempt').map((result) => result.record as AttemptRecord);
  if (options.json) writeFileSync(options.json, JSON.stringify({ balance, ceilings, attempts }, null, 1));
  return summarize(balance, ceilings, attempts);
}

if (isMainThread) {
  const entry = process.argv[1];
  try {
    const options = parse(process.argv.slice(2));
    const balance = buildBalance(options.preset, options.sets);
    const summary = await runLab(options, balance, entry);
    console.log(report(summary));
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  }
}
