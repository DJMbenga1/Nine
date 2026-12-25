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
// tests/audit-tooling.test.ts still checks them, and sim/, against the game's own types.
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { availableParallelism } from 'node:os';
import { realpathSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { AFFLICTION_KINDS, type MeasureForce } from '../../src/game/challenge';
import { BALANCE_PRESETS, DEFAULT_BALANCE, RELIC_DEFS, RELIC_IDS, RELIC_OFFER_WEIGHTS, useBalance, type BalanceConfig, type StartingBag } from '../../src/game/defs';
import { grantRelic, restartRound } from '../../src/game/game';
import { STARTING_POOL } from '../../src/game/unlocks';
import { OMEN_POOLS } from '../../src/game/omens';
import type { BoardId, InstrumentId, Rarity, RelicId } from '../../src/game/types';
import {
  POLICIES,
  emptyStats,
  runAttempt,
  runCeiling,
  runChallengeTrial,
  runSkillTrial,
  type AttemptRecord,
  type CeilingRecord,
  type ChallengeTrialRecord,
  type PlayStats,
  type Policy,
  type SkillTrialRecord,
} from './simulate';

const BOARDS: BoardId[] = ['classic', 'weaver', 'nexus', 'labyrinth', 'ascetic', 'fractured'];
const INSTRUMENTS: InstrumentId[] = ['astrolabe', 'carillon', 'balance', 'automaton', 'prism', 'reckoner'];

interface Task {
  id: number;
  kind: 'attempt' | 'ceiling' | 'relic' | 'challenge' | 'skill';
  seed: number;
  board: BoardId;
  instrument: InstrumentId;
  policy: Policy;
  balance: BalanceConfig;
  /** Deal from the starting hundred relics, seven inscriptions and seven engravings. */
  starting?: boolean;
  /** A relic trial: the relic granted before Measure I, or 'none'. */
  relic?: string;
}

type Result =
  | { id: number; kind: 'attempt'; record: AttemptRecord }
  | { id: number; kind: 'ceiling' | 'relic'; record: CeilingRecord }
  | { id: number; kind: 'challenge'; record: ChallengeTrialRecord }
  | { id: number; kind: 'skill'; record: SkillTrialRecord };

/**
 * The challenge trial's branches: each Omen of a tier on its Measure, each Affliction kind at the
 * severity of its Measure, the challenge as drawn, and a clear board to compare them all with.
 */
export const CHALLENGE_ARMS: Record<number, { arm: string; force: MeasureForce }[]> = (() => {
  const clear = { arm: 'clear', force: { omens: [], severity: null } as MeasureForce };
  const drawn = { arm: 'as drawn', force: {} as MeasureForce };
  const neutral = { arm: 'neutral draw', force: {} as MeasureForce };
  const kinds = (severity: 'moderate' | 'severe' | 'final') =>
    AFFLICTION_KINDS.map((kind) => ({ arm: `${severity} ${kind}`, force: { severity, kinds: [kind] } as MeasureForce }));
  const omens = (tier: 'lesser' | 'greater' | 'final') => OMEN_POOLS[tier].map((id) => ({ arm: id, force: { omens: [id] } as MeasureForce }));
  return {
    2: [clear, drawn],
    3: [clear, drawn, neutral, ...omens('lesser')],
    4: [clear, drawn, ...kinds('moderate')],
    6: [clear, drawn, neutral, ...omens('greater')],
    7: [clear, drawn, ...kinds('severe')],
    8: [clear, drawn, ...kinds('final')],
    9: [clear, drawn, neutral, ...omens('final')],
  };
})();

/* ───────────── worker ───────────── */

function work(task: Task): Result {
  useBalance(task.balance);
  const options = { board: task.board, instrument: task.instrument, ...(task.starting ? { pool: STARTING_POOL } : {}) };
  if (task.kind === 'ceiling') return { id: task.id, kind: 'ceiling', record: runCeiling(task.seed, options, task.policy) };
  if (task.kind === 'relic') {
    const relic = task.relic ?? 'none';
    // Granted before Measure I, which is then begun again so the relic counts from its first action (the Hourglass's included).
    const apply = (state: Parameters<typeof restartRound>[0]) => restartRound(relic === 'none' ? state : grantRelic(state, relic as RelicId));
    return { id: task.id, kind: 'relic', record: runCeiling(task.seed, options, task.policy, { arm: relic, apply }) };
  }
  if (task.kind === 'challenge') return { id: task.id, kind: 'challenge', record: runChallengeTrial(task.seed, options, task.policy, CHALLENGE_ARMS) };
  if (task.kind === 'skill') return { id: task.id, kind: 'skill', record: runSkillTrial(task.seed, options, task.policy) };
  return { id: task.id, kind: 'attempt', record: runAttempt(task.seed, options, task.policy) };
}

if (!isMainThread && workerData === 'lab') {
  parentPort!.on('message', (task: Task) => parentPort!.postMessage(work(task)));
}

/* ───────────── options ───────────── */

interface Options {
  preset: string;
  sets: string[];
  mode: 'ceiling' | 'attempt' | 'both' | 'relics' | 'challenges' | 'skill';
  policies: string[];
  ceilings: string[];
  /** The practitioner of a relic or challenge trial. */
  trial: string;
  relics: string[];
  pool: 'full' | 'starting';
  /** Every board with every instrument, for each seed. */
  grid: boolean;
  /** Also print the Workshop's appraisals and each challenge met in the Attempts. */
  detail: boolean;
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
                         handSize=4  startingMoney=6  relicPrice=5 (every rarity)  relicPrices=5,7,10,15  relicOdds=50,30,15,5 (all Measures) or 50,30,15,5/35,32,25,8 (after the First / after the Ninth)
                         bagSize=12              scale every starting bag to this many stones
                         natures=standard|common|tame   nature odds of starting stones
                         clearBase=7  clearCap=3 the money for keeping a Measure
  --mode <m>           attempt | ceiling | both (default both), or a controlled trial:
                         relics      each relic granted before Measure I, against none, on the same seeds
                         challenges  each Omen on its Measure, each Affliction kind at its severity, against a
                                     clear board, from the same build and draw
                         skill       each Measure of the practitioner's build played by the search, the one-action
                                     player and at random, from the same position
  --trial <name>       the practitioner of a trial (default newcomer)
  --relics <list>      the relics of a relic trial (default all)
  --grid               every board with every instrument for each seed (seeds × 36 Attempts)
  --detail             also print how the rollout shoppers rated each ware, and how each challenge met went
  --policies <list>    practitioners who make Attempts; default all five:
                         hoarder         plays well (a search that sees the bag), never shops
                         casual-hoarder  plays one action ahead, never shops
                         engraver        plays like newcomer, buys an engraving first when offered
                         newcomer        plays one action ahead, buys relics and inscriptions as they come
                         casual          plays one action ahead, rates each ware by playing ahead with it
                         expert          plays well, rates each ware by playing ahead with it
                         tactician       plays well, buys relics and inscriptions as they come (not in the default five)
                         drifter         plays well, shops at random (not in the default five)
                         collector       plays well, buys random relics and nothing else (not in the default five)
                         casual-collector plays one action ahead, buys random relics and nothing else (not in the default five)
                         builder         plays well, weighs every ware against the build and spends freely (not in the default five)
                         planner         plans two actions ahead with what a person sees, rates each ware by playing
                                         ahead with it (not in the default five)
                         discarder       plays one action ahead and discards with care: weighs each stone's fit and what
                                         the discard relics pay; never shops (not in the default five)
                         random          does anything: random actions, random wares (not in the default five)
  --ceilings <list>    practitioners who play every action of every Measure, to see how far the stones go; default hoarder
  --seeds <n>          Attempts per practitioner (default 36), spread over the boards and instruments
                       (36 seeds of all five take about five minutes on four cores)
  --first-seed <n>     first seed (default 1)
  --pool <name>        full (default), or starting: only what a new player on the ladder is dealt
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
    trial: 'newcomer',
    relics: [...RELIC_IDS],
    pool: 'full',
    grid: false,
    detail: false,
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
    else if (flag === '--trial') options.trial = value();
    else if (flag === '--relics') options.relics = value().split(',');
    else if (flag === '--pool') {
      const pool = value();
      if (pool !== 'full' && pool !== 'starting') throw new Error(`Unknown pool ${pool}`);
      options.pool = pool;
    } else if (flag === '--grid') options.grid = true;
    else if (flag === '--detail') options.detail = true;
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
  for (const name of [...options.policies, ...options.ceilings, options.trial]) if (!POLICIES[name]) throw new Error(`Unknown practitioner ${name}`);
  for (const id of options.relics) if (!RELIC_IDS.includes(id as RelicId)) throw new Error(`Unknown relic ${id}`);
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

const standardOdds = () => Object.fromEntries(RELIC_OFFER_WEIGHTS.map(({ rarity, weight }) => [rarity, weight])) as Record<Rarity, number>;
const oddsText = (odds: Record<Rarity, number>) => `${odds.common}/${odds.uncommon}/${odds.rare}/${odds.legendary}`;

export function buildBalance(preset: string, sets: string[]): BalanceConfig {
  const base = BALANCE_PRESETS[preset];
  const config: BalanceConfig = {
    ...base,
    targets: [...base.targets],
    actions: [...base.actions],
    startingBags: base.startingBags.map((bag) => ({ counts: [...bag.counts] as [number, number, number], weight: bag.weight })),
    startingNatures: base.startingNatures.map((row) => ({ ...row })),
    clearReward: { ...base.clearReward },
    relicPrices: { ...base.relicPrices },
    // Every optional field is spelled out, even for a preset that leaves it out: the worker lays this over
    // the default preset, whose own odds, opening redraw and quiet keepsakes would otherwise stand in.
    relicOdds: base.relicOdds
      ? { first: { ...base.relicOdds.first }, ninth: { ...base.relicOdds.ninth } }
      : { first: standardOdds(), ninth: standardOdds() },
    duplication: base.duplication ?? 'none',
    openingRedraw: base.openingRedraw ?? false,
    quietKeepsakes: [...(base.quietKeepsakes ?? [])],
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
    else if (key === 'relicPrice') config.relicPrices = { common: Number(value), uncommon: Number(value), rare: Number(value), legendary: Number(value) };
    else if (key === 'relicPrices') {
      const [common, uncommon, rare, legendary] = list(value);
      config.relicPrices = { common, uncommon, rare, legendary };
    } else if (key === 'relicOdds') {
      const [first, ninth = first] = value.split('/').map((part) => {
        const [common, uncommon, rare, legendary] = list(part);
        return { common, uncommon, rare, legendary };
      });
      config.relicOdds = { first, ninth };
    }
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

/** A relic against no relic, on the same seeds: how much more the Attempt scored with it. */
export interface RelicRow {
  relic: string;
  rarity: string;
  n: number;
  /** Median, over seeds, of the geometric mean of score with ÷ score without, Measures I–III and V–IX. */
  early: number;
  late: number;
  /** Share of seeds that reached every target playing every action, with the relic and without. */
  reach: number;
  baseReach: number;
}

/** One forced challenge on one Measure, against a clear board from the same build and draw. */
export interface ChallengeRow {
  round: number;
  arm: string;
  n: number;
  /** Share that reached the target playing every action. */
  pass: number;
  /** Median of score ÷ the clear board's score. */
  ratio: number;
}

/** How the rollout shoppers rated a ware when it was on the counter. */
export interface WareRow {
  kind: string;
  id: string;
  offered: number;
  bought: number;
  /** Median gain to the next Measure, as a share of what it would score without, and that per dollar. */
  gain: number;
  perDollar: number;
}

/** One Measure of the skill trial, over every seed. */
export interface SkillRow {
  round: number;
  n: number;
  given: number;
  /** Medians of the one-action player's and the random player's score ÷ the search's, on the same position. */
  greedy: number;
  random: number;
  /** Share of positions where each reached the target playing every action. */
  beamPass: number;
  greedyPass: number;
  randomPass: number;
  /** Median share of the actions given that the search and the one-action player spent to reach the target. */
  beamUsed: number;
  greedyUsed: number;
}

/** A challenge met in the Attempts: how often it was reached and how often it ended the Attempt. */
export interface MetRow {
  round: number;
  challenge: string;
  policy: string;
  n: number;
  lost: number;
}

export interface Summary {
  balance: BalanceConfig;
  relics?: RelicRow[];
  challenges?: ChallengeRow[];
  wares?: WareRow[];
  met?: MetRow[];
  skill?: SkillRow[];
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
      /** Every Attempt's play, added together. */
      play: PlayStats;
      /** Measures played, for rates per Measure. */
      measures: number;
      /** Points scored in all, for the share mastery and breakthroughs bring. */
      points: number;
      /**
       * Per Measure, after its Workshop: the mean mastery level over the nine formations, the mean of
       * each Attempt's highest, the highest anywhere, and the mean breakthroughs held.
       */
      mastery: { round: number; n: number; mean: number; highest: number; best: number; breakthroughs: number }[];
      /** Median share of the levels an Attempt gained above I that its foremost formation holds. */
      focus: number;
    }
  >;
}

/** Add one Attempt's play into a running total. */
function addStats(into: PlayStats, from: PlayStats | undefined): void {
  if (!from) return;
  for (const key of ['place', 'move', 'discard'] as const) into.actions[key] += from.actions[key];
  for (const key of ['place', 'move'] as const) into.scoring[key] += from.scoring[key];
  for (const [id, entry] of Object.entries(from.formations)) {
    const held = (into.formations[id] ??= { count: 0, bonus: 0, points: 0, breakthrough: 0 });
    held.count += entry.count;
    held.bonus += entry.bonus;
    held.points += entry.points;
    held.breakthrough += entry.breakthrough ?? 0;
  }
  for (const [id, n] of Object.entries(from.peak)) into.peak[id] = Math.max(into.peak[id] ?? 0, n);
  for (const [id, n] of Object.entries(from.studiesOffered)) into.studiesOffered[id] = (into.studiesOffered[id] ?? 0) + n;
  for (const [id, n] of Object.entries(from.studiesBought)) into.studiesBought[id] = (into.studiesBought[id] ?? 0) + n;
  into.visits += from.visits;
  into.visitsWithStudy += from.visitsWithStudy;
  const add = (to: Record<string, number>, more: Record<string, number> | undefined) => {
    for (const [id, n] of Object.entries(more ?? {})) to[id] = (to[id] ?? 0) + n;
  };
  add(into.practice, from.practice);
  add(into.practised, from.practised);
  add(into.granted, from.granted);
  for (const key of ['study', 'advanced', 'breakthrough'] as const) into.bought[key] += from.bought?.[key] ?? 0;
  into.studiedLevels += from.studiedLevels ?? 0;
  into.masterySpend += from.masterySpend ?? 0;
  into.breakthroughsAt.push(...(from.breakthroughsAt ?? []));
}

/** How mastery stood after each Measure, and how far an Attempt's levels gathered on one formation. */
function masteryRows(records: AttemptRecord[]): { rows: Summary['attempts'][string]['mastery']; focus: number } {
  const rows: Summary['attempts'][string]['mastery'] = [];
  for (let round = 1; round <= 9; round++) {
    const at = records.flatMap((record) => record.measures.filter((measure) => measure.round === round && measure.mastery));
    if (!at.length) continue;
    const levels = at.map((measure) => Object.values(measure.mastery));
    rows.push({
      round,
      n: at.length,
      mean: levels.reduce((sum, row) => sum + row.reduce((a, b) => a + b, 0) / row.length, 0) / at.length,
      highest: levels.reduce((sum, row) => sum + Math.max(...row), 0) / at.length,
      best: Math.max(...levels.map((row) => Math.max(...row))),
      breakthroughs: at.reduce((sum, measure) => sum + Object.values(measure.breakthroughs ?? {}).reduce((a, b) => a + b, 0), 0) / at.length,
    });
  }
  const shares = records
    .map((record) => record.measures[record.measures.length - 1]?.mastery)
    .filter((mastery): mastery is Record<string, number> => !!mastery)
    .map((mastery) => {
      const gained = Object.values(mastery).map((level) => level - 1);
      const total = gained.reduce((a, b) => a + b, 0);
      return total > 0 ? Math.max(...gained) / total : NaN;
    })
    .filter((share) => !Number.isNaN(share));
  // The plain median: quantile() rounds to whole numbers, and these are shares between 0 and 1.
  const sorted = [...shares].sort((x, y) => x - y);
  const mid = sorted.length >> 1;
  const focus = !sorted.length ? NaN : sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
  return { rows, focus };
}

export function summarize(balance: BalanceConfig, ceilings: CeilingRecord[], attempts: AttemptRecord[]): Summary {
  const summary: Summary = { balance, ceilings: {}, attempts: {} };
  const byPolicy = new Map<string, CeilingRecord[]>();
  for (const record of ceilings) byPolicy.set(record.policy, [...(byPolicy.get(record.policy) ?? []), record]);
  for (const [policy, records] of byPolicy) {
    const rows: Summary['ceilings'][string] = [];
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
    const play = emptyStats();
    let measures = 0;
    let spent = 0;
    let points = 0;
    for (const record of records) {
      addStats(play, record.play);
      measures += record.measures.length;
      points += record.measures.reduce((sum, measure) => sum + measure.score, 0);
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
      play,
      measures,
      points,
      ...(({ rows, focus }) => ({ mastery: rows, focus }))(masteryRows(records)),
    };
  }
  return summary;
}

const median = (values: number[]) => {
  if (!values.length) return NaN;
  const sorted = [...values].sort((x, y) => x - y);
  const mid = sorted.length >> 1;
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
};

const geometric = (values: number[]) => (values.length ? Math.exp(values.reduce((sum, v) => sum + Math.log(v), 0) / values.length) : NaN);

const reachedAll = (record: CeilingRecord) => record.scores.length === 9 && record.scores.every((score, k) => score >= record.targets[k]);

export function summarizeRelics(records: CeilingRecord[]): RelicRow[] {
  const key = (record: CeilingRecord) => `${record.seed}|${record.board}|${record.instrument}`;
  const base = new Map(records.filter((record) => record.arm === 'none').map((record) => [key(record), record]));
  const arms = new Map<string, CeilingRecord[]>();
  for (const record of records) if (record.arm && record.arm !== 'none') arms.set(record.arm, [...(arms.get(record.arm) ?? []), record]);
  const rows: RelicRow[] = [];
  for (const [relic, list] of arms) {
    const early: number[] = [];
    const late: number[] = [];
    let reach = 0;
    let baseReach = 0;
    let n = 0;
    for (const record of list) {
      const without = base.get(key(record));
      if (!without) continue;
      n += 1;
      const ratios = (from: number, to: number) => {
        const out: number[] = [];
        for (let k = from; k <= to; k++) {
          const a = record.scores[k];
          const b = without.scores[k];
          if (a > 0 && b > 0) out.push(a / b);
        }
        return out;
      };
      early.push(geometric(ratios(0, 2)));
      late.push(geometric(ratios(4, 8)));
      if (reachedAll(record)) reach += 1;
      if (reachedAll(without)) baseReach += 1;
    }
    const def = RELIC_DEFS[relic as RelicId];
    rows.push({
      relic,
      rarity: def?.rarity ?? '?',
      n,
      early: median(early.filter((v) => Number.isFinite(v))),
      late: median(late.filter((v) => Number.isFinite(v))),
      reach: n ? reach / n : NaN,
      baseReach: n ? baseReach / n : NaN,
    });
  }
  return rows.sort((a, b) => b.late - a.late);
}

export function summarizeChallenges(records: ChallengeTrialRecord[]): ChallengeRow[] {
  const groups = new Map<string, { round: number; arm: string; pass: number; n: number; ratios: number[] }>();
  for (const record of records) {
    const clear = new Map(record.arms.filter((entry) => entry.arm === 'clear').map((entry) => [entry.round, entry.score]));
    for (const entry of record.arms) {
      const id = `${entry.round}|${entry.arm}`;
      const group = groups.get(id) ?? { round: entry.round, arm: entry.arm, pass: 0, n: 0, ratios: [] };
      group.n += 1;
      if (entry.score >= entry.target) group.pass += 1;
      const base = clear.get(entry.round);
      if (base && base > 0) group.ratios.push(entry.score / base);
      groups.set(id, group);
    }
  }
  return [...groups.values()]
    .map((group) => ({ round: group.round, arm: group.arm, n: group.n, pass: group.pass / group.n, ratio: median(group.ratios) }))
    .sort((a, b) => a.round - b.round || (a.arm === 'clear' ? -1 : b.arm === 'clear' ? 1 : a.ratio - b.ratio));
}

export function summarizeWares(attempts: AttemptRecord[]): WareRow[] {
  const groups = new Map<string, { kind: string; id: string; offered: number; bought: number; gains: number[]; perDollar: number[] }>();
  for (const record of attempts) {
    for (const measure of record.measures) {
      if (!measure.appraisals || !measure.outlook) continue;
      const seen = new Set<string>();
      for (const appraisal of measure.appraisals) {
        const id = `${appraisal.kind}|${appraisal.id}`;
        // A ware offered at two points (an engraving) is one offer.
        if (seen.has(id)) {
          const group = groups.get(id)!;
          const share = appraisal.gain / measure.outlook;
          if (share > group.gains[group.gains.length - 1]) {
            group.gains[group.gains.length - 1] = share;
            group.perDollar[group.perDollar.length - 1] = share / Math.max(1, appraisal.price);
          }
          continue;
        }
        seen.add(id);
        const group = groups.get(id) ?? { kind: appraisal.kind, id: appraisal.id, offered: 0, bought: 0, gains: [], perDollar: [] };
        group.offered += 1;
        if (measure.boughtIds.some((entry) => entry.kind === appraisal.kind && entry.id === appraisal.id)) group.bought += 1;
        const share = appraisal.gain / measure.outlook;
        group.gains.push(share);
        group.perDollar.push(share / Math.max(1, appraisal.price));
        groups.set(id, group);
      }
    }
  }
  return [...groups.values()]
    .map((group) => ({ kind: group.kind, id: group.id, offered: group.offered, bought: group.bought, gain: median(group.gains), perDollar: median(group.perDollar) }))
    .sort((a, b) => a.kind.localeCompare(b.kind) || b.bought / b.offered - a.bought / a.offered);
}

export function summarizeSkill(records: SkillTrialRecord[]): SkillRow[] {
  const rows: SkillRow[] = [];
  for (let round = 1; round <= 9; round++) {
    const at = records.flatMap((record) => record.rounds.filter((entry) => entry.round === round));
    if (!at.length) continue;
    const share = (used: number | null, given: number) => (used === null ? 1.01 : used / Math.max(1, given));
    rows.push({
      round,
      n: at.length,
      given: median(at.map((entry) => entry.given)),
      greedy: median(at.filter((entry) => entry.beam > 0).map((entry) => entry.greedy / entry.beam)),
      random: median(at.filter((entry) => entry.beam > 0).map((entry) => entry.random / entry.beam)),
      beamPass: at.filter((entry) => entry.beam >= entry.target).length / at.length,
      greedyPass: at.filter((entry) => entry.greedy >= entry.target).length / at.length,
      randomPass: at.filter((entry) => entry.random >= entry.target).length / at.length,
      beamUsed: median(at.map((entry) => share(entry.beamUsed, entry.given))),
      greedyUsed: median(at.map((entry) => share(entry.greedyUsed, entry.given))),
    });
  }
  return rows;
}

export function summarizeMet(attempts: AttemptRecord[]): MetRow[] {
  const groups = new Map<string, MetRow>();
  for (const record of attempts) {
    for (const measure of record.measures) {
      const labels = measure.omens.length ? measure.omens : measure.severity ? [`${measure.severity} affliction`, ...measure.afflictions.map((kind) => `${measure.severity} ${kind}`)] : ['clear'];
      for (const challenge of labels) {
        const id = `${record.policy}|${measure.round}|${challenge}`;
        const row = groups.get(id) ?? { round: measure.round, challenge, policy: record.policy, n: 0, lost: 0 };
        row.n += 1;
        if (!measure.kept) row.lost += 1;
        groups.set(id, row);
      }
    }
  }
  return [...groups.values()].sort((a, b) => a.policy.localeCompare(b.policy) || a.round - b.round || b.lost / b.n - a.lost / a.n);
}

/** How mastery grew: by practice, by study and by relic; what was bought; what it scored. */
function masteryReport(data: Summary['attempts'][string]): string[] {
  const out: string[] = [];
  const play = data.play;
  if (!play.practice || !data.mastery?.length) return out;
  const fixed = (n: number, digits = 2) => (Number.isFinite(n) ? n.toFixed(digits) : '–');
  out.push(`  mastery   after each Measure, mean level · mean highest · best · breakthroughs held:`);
  out.push(`            ${data.mastery.map((row) => `${ROMAN[row.round - 1]} ${fixed(row.mean)}·${fixed(row.highest, 1)}·${row.best}·${fixed(row.breakthroughs)}`).join('  ')}`);
  const sum = (record: Record<string, number>) => Object.values(record).reduce((a, b) => a + b, 0);
  const practised = sum(play.practised);
  const granted = sum(play.granted);
  const levels = practised + play.studiedLevels + granted;
  out.push(`  levels    ${(levels / Math.max(1, data.n)).toFixed(1)} an Attempt: practice ${pct(practised, levels)} · studies ${pct(play.studiedLevels, levels)} · relics ${pct(granted, levels)}; foremost formation holds a median ${Number.isFinite(data.focus) ? pct(data.focus, 1) : '–'} of them`);
  const practice = Object.entries(play.practice).sort((a, b) => b[1] - a[1]).map(([id, n]) => `${id} ${(n / Math.max(1, data.measures)).toFixed(2)}`).join(', ');
  out.push(`  practice  completions a Measure: ${practice || 'none'}`);
  const bought = play.bought;
  const perAttempt = (n: number) => (n / Math.max(1, data.n)).toFixed(2);
  out.push(`  bought    studies ${perAttempt(bought.study)} · advanced ${perAttempt(bought.advanced)} · breakthroughs ${perAttempt(bought.breakthrough)} an Attempt (${pct(bought.study + bought.advanced + bought.breakthrough, Math.max(1, play.visits))} of Workshops) · $${perAttempt(play.masterySpend)} on mastery, ${pct(play.masterySpend, Math.max(1, data.spent * data.n))} of spending`);
  if (play.breakthroughsAt.length) {
    const tiers = [1, 2, 3].map((tier) => {
      const at = play.breakthroughsAt.filter((entry) => entry.tier === tier).map((entry) => entry.round);
      return at.length ? `${['first', 'second', 'third'][tier - 1]} ${at.length} (median after ${ROMAN[Math.round(quantile(at, 0.5)) - 1]})` : null;
    }).filter(Boolean);
    const where = Object.entries(play.breakthroughsAt.reduce<Record<string, number>>((acc, entry) => ({ ...acc, [entry.id]: (acc[entry.id] ?? 0) + 1 }), {}))
      .sort((a, b) => b[1] - a[1]).map(([id, n]) => `${id} ${n}`).join(', ');
    out.push(`  breakth.  ${tiers.join(' · ')}; on ${where}`);
  }
  const entries = Object.values(play.formations);
  const bonus = entries.reduce((total, entry) => total + entry.bonus, 0);
  const secret = entries.reduce((total, entry) => total + (entry.breakthrough ?? 0), 0);
  out.push(`  worth     formation bonuses ${pct(bonus, Math.max(1, data.points))} of all points scored, breakthroughs ${pct(secret, Math.max(1, data.points))}`);
  return out;
}

/** How the Attempts were played: actions, formations and studies. */
function playReport(play: PlayStats, measures: number, attempts: number): string[] {
  const out: string[] = [];
  const acts = play.actions.place + play.actions.move + play.actions.discard;
  if (!acts) return out;
  const scored = play.scoring.place + play.scoring.move;
  out.push(`  actions   place ${pct(play.actions.place, acts)} · move ${pct(play.actions.move, acts)} · discard ${pct(play.actions.discard, acts)} · scoring actions by move ${pct(play.scoring.move, scored)} (${(play.scoring.move / Math.max(1, measures)).toFixed(2)} a Measure)`);
  const rows: (string | number)[][] = [['    formation', 'per Measure', 'share', 'bonus each', 'bonus a Measure', 'line points each', 'most in a Measure']];
  const lines = Object.values(play.formations).reduce((sum, entry) => sum + entry.count, 0);
  for (const [id, entry] of Object.entries(play.formations).sort((a, b) => b[1].count - a[1].count)) {
    rows.push([`    ${id}`, (entry.count / Math.max(1, measures)).toFixed(2), pct(entry.count, lines), (entry.bonus / entry.count).toFixed(1), (entry.bonus / Math.max(1, measures)).toFixed(1), Math.round(entry.points / entry.count), play.peak[id] ?? 0]);
  }
  if (rows.length > 1) out.push(table(rows));
  if (play.visits) {
    const offered = Object.entries(play.studiesOffered).sort((a, b) => b[1] - a[1]).map(([id, n]) => `${id} ${n}${play.studiesBought[id] ? `/${play.studiesBought[id]}` : ''}`).join(', ');
    out.push(`  studies   a study in ${pct(play.visitsWithStudy, play.visits)} of ${play.visits} Workshops (${(play.visits / Math.max(1, attempts)).toFixed(1)} an Attempt); offered/bought: ${offered || 'none'}`);
  }
  return out;
}

const signed = (ratio: number) => (Number.isFinite(ratio) ? `${ratio >= 1 ? '+' : ''}${Math.round((ratio - 1) * 100)}%` : '–');

export function report(summary: Summary): string {
  const lines: string[] = [];
  const balance = summary.balance;
  lines.push(`Balance: ${balance.label}`);
  lines.push(
    `  targets ${balance.targets.join(' ')} · actions ${balance.actions.join(' ')} · opening redraw ${balance.openingRedraw ? 'on' : 'off'} · quiet keepsakes ${balance.quietKeepsakes?.length ?? 0}`,
  );
  lines.push(
    `  hand ${balance.handSize} · money $${balance.startingMoney} · bag ${balance.startingBags.map((bag) => bag.counts.join('/')).join(' ')} · natures ${balance.startingNatures.map((row) => `${row.rarity} ${row.weight}`).join(', ')} · keep $${balance.clearReward.base}+${balance.clearReward.cap} · relics ${new Set(Object.values(balance.relicPrices)).size === 1 ? `$${balance.relicPrices.common}` : `$${balance.relicPrices.common}/${balance.relicPrices.uncommon}/${balance.relicPrices.rare}/${balance.relicPrices.legendary} by rarity`}${balance.relicOdds ? ` · offered ${oddsText(balance.relicOdds.first)}${oddsText(balance.relicOdds.ninth) === oddsText(balance.relicOdds.first) ? '' : ` → ${oddsText(balance.relicOdds.ninth)} by the Ninth`}` : ''}`,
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
    lines.push(...playReport(data.play, data.measures, data.n));
    lines.push(...masteryReport(data));
  }
  if (summary.relics?.length) {
    lines.push('', 'Each relic granted before Measure I, against none, on the same seeds (score with ÷ without; reach = every target, playing every action):');
    const rows: (string | number)[][] = [['relic', 'rarity', 'seeds', 'I–III', 'V–IX', 'reach', 'without']];
    for (const row of summary.relics) rows.push([row.relic, row.rarity, row.n, signed(row.early), signed(row.late), pct(row.reach, 1), pct(row.baseReach, 1)]);
    lines.push(table(rows));
  }
  if (summary.challenges?.length) {
    lines.push('', 'Each challenge forced on its Measure, from the same build and draw (score ÷ the clear board\'s; pass = reached the target playing every action):');
    let round = 0;
    const rows: (string | number)[][] = [['Measure', 'challenge', 'n', 'score', 'pass']];
    for (const row of summary.challenges) {
      rows.push([row.round === round ? '' : ROMAN[row.round - 1], row.arm, row.n, row.arm === 'clear' ? '' : signed(row.ratio), pct(row.pass, 1)]);
      round = row.round;
    }
    lines.push(table(rows));
  }
  if (summary.skill?.length) {
    lines.push('', 'The same position played three ways, Measure by Measure (score ÷ the search\'s; pass = reached the target playing every action; used = median share of the actions spent to reach it, over 100% when it was not):');
    const rows: (string | number)[][] = [['Measure', 'n', 'actions', 'one-action', 'random', 'pass: search', 'one-action', 'random', 'used: search', 'one-action']];
    const share = (n: number) => (n > 1 ? 'not' : `${Math.round(n * 100)}%`);
    for (const row of summary.skill) {
      rows.push([ROMAN[row.round - 1], row.n, row.given, `${Math.round(row.greedy * 100)}%`, `${Math.round(row.random * 100)}%`, pct(row.beamPass, 1), pct(row.greedyPass, 1), pct(row.randomPass, 1), share(row.beamUsed), share(row.greedyUsed)]);
    }
    lines.push(table(rows));
  }
  if (summary.wares?.length) {
    lines.push('', 'How the rollout shoppers rated each ware on the counter (gain = the next Measure\'s score, with ÷ without):');
    const rows: (string | number)[][] = [['kind', 'ware', 'offered', 'bought', 'gain', 'gain per $']];
    for (const row of summary.wares) {
      rows.push([row.kind, row.id, row.offered, pct(row.bought, row.offered), `${Math.round(row.gain * 100)}%`, `${(row.perDollar * 100).toFixed(1)}%`]);
    }
    lines.push(table(rows));
  }
  if (summary.met?.length) {
    lines.push('', 'Challenges met in the Attempts: how often each ended one:');
    const rows: (string | number)[][] = [['practitioner', 'Measure', 'challenge', 'met', 'ended']];
    for (const row of summary.met) if (row.round <= 9 && row.challenge !== 'clear') rows.push([row.policy, ROMAN[row.round - 1], row.challenge, row.n, pct(row.lost, row.n)]);
    lines.push(table(rows));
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
  // Each seed on one board and instrument in turn, or (--grid) on every pairing.
  const slots: { seed: number; board: BoardId; instrument: InstrumentId }[] = [];
  for (let k = 0; k < options.seeds; k++) {
    if (options.grid) {
      for (const board of options.boards) for (const instrument of options.instruments) slots.push({ seed: options.firstSeed + k, board, instrument });
    } else {
      slots.push({
        seed: options.firstSeed + k,
        board: options.boards[k % options.boards.length],
        instrument: options.instruments[Math.floor(k / options.boards.length) % options.instruments.length],
      });
    }
  }
  if (options.mode === 'relics') {
    for (const slot of slots) {
      for (const relic of ['none', ...options.relics]) tasks.push({ id: tasks.length, kind: 'relic', ...slot, policy: POLICIES[options.trial], balance, relic });
    }
  } else if (options.mode === 'challenges') {
    for (const slot of slots) tasks.push({ id: tasks.length, kind: 'challenge', ...slot, policy: POLICIES[options.trial], balance });
  } else if (options.mode === 'skill') {
    for (const slot of slots) tasks.push({ id: tasks.length, kind: 'skill', ...slot, policy: POLICIES[options.trial], balance });
  } else {
    if (options.mode !== 'attempt') {
      for (const name of options.ceilings) for (const slot of slots) tasks.push({ id: tasks.length, kind: 'ceiling', ...slot, policy: POLICIES[name], balance });
    }
    if (options.mode !== 'ceiling') {
      for (const name of options.policies) for (const slot of slots) tasks.push({ id: tasks.length, kind: 'attempt', ...slot, policy: POLICIES[name], balance });
    }
  }
  if (options.pool === 'starting') for (const task of tasks) task.starting = true;
  // Slowest first, so the threads finish together.
  const cost = (task: Task) => (task.policy.shop === 'outlook' ? 3 : 0) + (task.policy.play === 'beam' ? 1 : 0) + (task.kind === 'ceiling' ? 1 : 0) + (task.kind === 'skill' ? 4 : 0);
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
  const relicTrials = results.filter((result) => result.kind === 'relic').map((result) => result.record as CeilingRecord);
  const challengeTrials = results.filter((result) => result.kind === 'challenge').map((result) => result.record as ChallengeTrialRecord);
  const skillTrials = results.filter((result) => result.kind === 'skill').map((result) => result.record as SkillTrialRecord);
  if (options.json) writeFileSync(options.json, JSON.stringify({ balance, ceilings, attempts, relicTrials, challengeTrials, skillTrials }, null, 1));
  const summary = summarize(balance, ceilings, attempts);
  if (relicTrials.length) summary.relics = summarizeRelics(relicTrials);
  if (challengeTrials.length) summary.challenges = summarizeChallenges(challengeTrials);
  if (skillTrials.length) summary.skill = summarizeSkill(skillTrials);
  if (options.detail) {
    summary.wares = summarizeWares(attempts);
    summary.met = summarizeMet(attempts);
  }
  return summary;
}

// Run only as the program itself (scripts/balance/run.mjs runs the bundle), not when a test imports buildBalance.
if (isMainThread && process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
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
