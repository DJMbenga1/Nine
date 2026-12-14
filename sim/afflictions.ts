/*
 * Compare the effects of color Afflictions and the density bonus. Run from a checkout's root:
 *
 *   node sim/run.mjs afflictions [--seeds 1000] [--play-seeds 1000] [--boards classic,weaver] [--workers 4]
 *                                [--configs old,new] [--arms without,with] [--only generation|play] [--json out.json]
 *                                [--values funeral=10,kaleidoscope=3]
 *
 * Arms: `without` and `with` the discard relics (all of DISCARD_RELICS) in the Workshop pool; `hybrid`, the
 * Wastebasket, the Kaleidoscope and the Chromatic Funeral granted before Measure I; `trio`, a common and two
 * rares from outside the discard relics, picked by the seed, granted the same way; `strong`, the Hermit, the
 * Hourglass and the Colorless Crown, the strongest common and rares outside them in the lab's relic trial.
 * The granted arms play with care (the practitioner also weighs how well each stone fits before discarding it).
 * `--values` tries other discard relic values in place of the shipped ones, for the play only.
 *
 * Four configurations of the generator, switched in place for each draw:
 *   old      — no color Afflictions or density bonus
 *   color    — the four color Afflictions, without the density bonus
 *   density  — no color Afflictions, four additional percentage points from Measure II
 *   new      — both (the current game)
 *
 * 1. Generation. Every configuration, every board, `--seeds` seeds, Measures II to XII: the kind of
 *    Measure, the budget, the points and connections touched, the share of lines left usable, the
 *    budgets the validator had to reduce, and how often each color Affliction appears.
 *
 * 2. Play. Ceiling Attempts (every seed reaches every Measure: the Measure is played out with no
 *    target, then the practitioner shops) by a newcomer who plays one action ahead and buys naively,
 *    with the discard relics in the Workshop pool and without them. At the start of Measures II to
 *    IX the same position, the same build and the same draw, is played once under each configuration's
 *    challenge, and kept or not. Then whole Attempts are played under each configuration, to see how far
 *    they get. Each seed is on one board and one instrument in turn, as the balance lab spreads them.
 *
 * These are automated runs, not playtests: the newcomer is a fixed heuristic and sees nothing of the bag.
 */
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { availableParallelism } from 'node:os';
import { writeFileSync } from 'node:fs';
import { CHALLENGE_CONFIG, COLOR_KINDS, drawSchedule, prepareMeasure } from '../src/game/challenge';
import { DISCARD_RELICS, DISCARD_VALUES, RELIC_DEFS, RELIC_IDS } from '../src/game/defs';
import { createRun, forceChallenge, grantRelic, leaveShop, restartRound, setHoldRound, setTarget } from '../src/game/game';
import { boardOf } from '../src/game/board';
import { greedyAct, shopNaively } from '../scripts/balance/bots';
import type { AfflictionKind, BoardId, GameState, InstrumentId, RelicId } from '../src/game/types';

const BOARDS: BoardId[] = ['classic', 'weaver', 'nexus', 'labyrinth', 'ascetic', 'fractured'];
const INSTRUMENTS: InstrumentId[] = ['astrolabe', 'carillon', 'balance', 'automaton', 'prism', 'reckoner'];
const CONFIGS = ['old', 'color', 'density', 'new'] as const;
type ConfigName = (typeof CONFIGS)[number];

/* ───────────── the configurations ───────────── */

const SHIPPED = {
  extraShare: CHALLENGE_CONFIG.extraShare,
  introduced: { ...CHALLENGE_CONFIG.introduced },
  weights: { ...CHALLENGE_CONFIG.weights },
};

function useConfig(name: ConfigName) {
  const color = name === 'color' || name === 'new';
  const density = name === 'density' || name === 'new';
  CHALLENGE_CONFIG.extraShare = density ? SHIPPED.extraShare : 0;
  for (const kind of COLOR_KINDS) {
    // Off: exclude the color kinds from scheduled draws.
    CHALLENGE_CONFIG.introduced[kind] = color ? SHIPPED.introduced[kind] : Infinity;
    CHALLENGE_CONFIG.weights[kind] = color ? SHIPPED.weights[kind] : 0;
  }
}

/* ───────────── generation ───────────── */

interface GenCell {
  n: number;
  clear: number;
  omen: number;
  budget: number;
  positions: number;
  connections: number;
  usableShare: number;
  reduced: number;
  attempts: number;
  color: Record<string, number>;
  /** Least share of a board's lines open to one color. */
  colorShare: number;
  opening: number;
}

function emptyCell(): GenCell {
  return { n: 0, clear: 0, omen: 0, budget: 0, positions: 0, connections: 0, usableShare: 0, reduced: 0, attempts: 0, color: Object.fromEntries(COLOR_KINDS.map((k) => [k, 0])), colorShare: 0, opening: 0 };
}

function generation(seeds: number, boards: BoardId[], from: number): Record<string, GenCell> {
  const cells: Record<string, GenCell> = {};
  const cell = (key: string) => (cells[key] ??= emptyCell());
  for (const config of CONFIGS) {
    useConfig(config);
    for (const boardId of boards) {
      for (let seed = from; seed < from + seeds; seed++) {
        const source = { seed, boardId, enabled: true, ...drawSchedule(seed), combinedFrom: null };
        for (let round = 2; round <= 12; round++) {
          const m = prepareMeasure(source, round);
          const r = m.report!;
          for (const key of [`${config}|all|${round}`, `${config}|${boardId}|${round}`]) {
            const c = cell(key);
            c.n += 1;
            if (m.kind === 'clear') c.clear += 1;
            if (m.kind === 'omen') c.omen += 1;
            c.budget += r.budget;
            c.positions += r.positions;
            c.connections += r.connections;
            c.usableShare += r.totalMills ? r.usableMills / r.totalMills : 1;
            c.reduced += r.reduced ? 1 : 0;
            c.attempts += r.attempts;
            for (const kind of COLOR_KINDS) if (m.afflictions.includes(kind as AfflictionKind)) c.color[kind] += 1;
            const least = r.colorMills ? Math.min(r.colorMills.red, r.colorMills.blue, r.colorMills.green) : r.usableMills;
            c.colorShare += r.totalMills ? least / r.totalMills : 1;
            c.opening += r.opening ?? 1;
          }
        }
      }
    }
  }
  useConfig('new');
  return cells;
}

/* ───────────── play ───────────── */

interface Task {
  id: number;
  seed: number;
  board: BoardId;
  instrument: InstrumentId;
  arm: string;
  configs: ConfigName[];
  /** Discard relic values to try in place of the shipped ones, e.g. { funeral: 10 }. */
  values?: Record<string, number>;
}

interface Branch {
  round: number;
  config: ConfigName;
  kept: boolean;
  /** Score over target, capped at 3. */
  ratio: number;
  /** Ended with actions left and no legal move. */
  stuck: boolean;
  colors: boolean;
}

interface Whole {
  config: ConfigName;
  /** Measures kept in a row from the first. */
  kept: number;
  won: boolean;
  endedOn: number;
}

interface PlayLog {
  task: Task;
  branches: Branch[];
  wholes: Whole[];
}

const FULL_POOL = [...RELIC_IDS];
const HYBRID: RelicId[] = ['the-wastebasket', 'the-kaleidoscope', 'the-chromatic-funeral'];
/** The strongest common and two rares outside the discard relics, each alone, in the lab's relic trial. */
const STRONG: RelicId[] = ['the-hermit', 'hourglass', 'the-colorless-crown'];

/**
 * The control for the hybrid build: three relics of the same rarities (a common and two rares), none of
 * them a discard relic, picked by the seed. Granted the same way and played the same way.
 */
function trioFor(seed: number): RelicId[] {
  const others = FULL_POOL.filter((id) => !DISCARD_RELICS.includes(id));
  const of = (rarity: string) => others.filter((id) => RELIC_DEFS[id].rarity === rarity);
  let h = (seed * 2654435761) >>> 0;
  const pick = (list: RelicId[], taken: RelicId[]) => {
    const open = list.filter((id) => !taken.includes(id));
    h = (Math.imul(h ^ (h >>> 15), 2246822519) + 1) >>> 0;
    return open[h % open.length];
  };
  const picked: RelicId[] = [];
  picked.push(pick(of('common'), picked));
  picked.push(pick(of('rare'), picked));
  picked.push(pick(of('rare'), picked));
  return picked;
}

function usePool(arm: string) {
  RELIC_IDS.length = 0;
  RELIC_IDS.push(...(arm === 'without' ? FULL_POOL.filter((id) => !DISCARD_RELICS.includes(id)) : FULL_POOL));
}

function playMeasure(state: GameState, careful: boolean): GameState {
  let current = state;
  for (let guard = 0; guard < 80 && current.phase === 'playing'; guard++) {
    const result = greedyAct(current, careful);
    if (!result) break;
    current = result.state;
  }
  return current;
}

function scoreOf(state: GameState): number {
  return Number(state.scoreExact || state.score);
}

function begin(task: Task): GameState {
  let state = createRun(task.seed, { board: task.board, instrument: task.instrument });
  if (task.arm === 'hybrid' || task.arm === 'trio' || task.arm === 'strong') {
    for (const id of task.arm === 'hybrid' ? HYBRID : task.arm === 'strong' ? STRONG : trioFor(task.seed)) state = grantRelic(state, id);
    state = restartRound(state);
  }
  return state;
}

const SHIPPED_VALUES = { ...DISCARD_VALUES } as Record<string, number>;

function runPlay(task: Task): PlayLog {
  Object.assign(DISCARD_VALUES as unknown as Record<string, number>, SHIPPED_VALUES, task.values ?? {});
  usePool(task.arm === 'without' ? 'without' : 'with');
  const careful = task.arm === 'hybrid' || task.arm === 'trio' || task.arm === 'strong';
  const branches: Branch[] = [];
  // The ceiling line is always played under the shipped generator, so every configuration branches from the same build.
  useConfig('new');
  let state = begin(task);
  for (let round = 1; round <= 9; round++) {
    if (round >= 2) {
      for (const config of task.configs) {
        useConfig(config);
        const branch = forceChallenge(state, {});
        useConfig('new');
        const target = branch.target;
        const played = playMeasure(branch, careful);
        const kept = played.phase === 'shop' || played.phase === 'victory';
        const measure = branch.challenge.measure;
        branches.push({
          round,
          config,
          kept,
          ratio: Math.min(3, target > 0 ? scoreOf(played) / target : 3),
          stuck: played.phase === 'defeat' && played.actions > 0,
          colors: !!measure && COLOR_KINDS.some((kind) => measure.afflictions.includes(kind as AfflictionKind)),
        });
      }
    }
    state = setTarget(setHoldRound(state, true), 0);
    state = playMeasure(state, careful);
    if (state.phase !== 'shop') break;
    state = shopNaively(state, 6).state;
    state = leaveShop(state);
  }
  // Whole Attempts, each under one configuration from Measure I.
  const wholes: Whole[] = [];
  for (const config of task.configs) {
    useConfig(config);
    let whole = begin(task);
    let kept = 0;
    let endedOn = 1;
    for (let guard = 0; guard < 9; guard++) {
      endedOn = whole.round;
      whole = playMeasure(whole, careful);
      if (whole.phase !== 'shop' && whole.phase !== 'victory') break;
      kept += 1;
      if (whole.phase === 'victory') break;
      whole = shopNaively(whole, 6).state;
      whole = leaveShop(whole);
    }
    wholes.push({ config, kept, won: whole.phase === 'victory', endedOn });
  }
  useConfig('new');
  return { task, branches, wholes };
}

if (!isMainThread && workerData === 'afflictions') {
  parentPort!.on('message', (task: Task) => parentPort!.postMessage(runPlay(task)));
}

/* ───────────── the report ───────────── */

const pct = (value: number, digits = 1) => (Number.isFinite(value) ? `${(value * 100).toFixed(digits)}%` : '–');
const num = (value: number, digits = 2) => (Number.isFinite(value) ? value.toFixed(digits) : '–');
const roman = (n: number) => ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'][n] ?? String(n);
const table = (head: string[], rows: string[][]) => [`| ${head.join(' | ')} |`, `|${head.map(() => '---').join('|')}|`, ...rows.map((row) => `| ${row.join(' | ')} |`)].join('\n');

function generationReport(cells: Record<string, GenCell>, seeds: number, boards: BoardId[]): string {
  const out: string[] = [];
  out.push(`## Generation\n\n${seeds} seeds on each of ${boards.join(', ')}; Measures II to XII under each configuration (${seeds * boards.length} draws a cell).`);
  const head = ['Measure', ...CONFIGS.map((c) => `budget ${c}`), 'touched old', 'touched new', 'lines usable old', 'lines usable new', 'least color share new', 'reduced old', 'reduced new'];
  const rows: string[][] = [];
  for (let round = 2; round <= 12; round++) {
    const get = (config: string) => cells[`${config}|all|${round}`];
    const avg = (c: GenCell, v: number) => v / c.n;
    rows.push([
      roman(round),
      ...CONFIGS.map((config) => num(avg(get(config), get(config).budget), 2)),
      num(avg(get('old'), get('old').positions + get('old').connections), 2),
      num(avg(get('new'), get('new').positions + get('new').connections), 2),
      pct(avg(get('old'), get('old').usableShare)),
      pct(avg(get('new'), get('new').usableShare)),
      pct(avg(get('new'), get('new').colorShare)),
      pct(avg(get('old'), get('old').reduced), 2),
      pct(avg(get('new'), get('new').reduced), 2),
    ]);
  }
  out.push('Mean budget per configuration, points and connections touched, share of lines usable from the first action, the least share open to any one color, and budgets the validator had to reduce:\n');
  out.push(table(head, rows));

  out.push('\nHow often each color Affliction appears (share of Measures carrying it), new configuration:\n');
  out.push(table(['Measure', ...COLOR_KINDS], Array.from({ length: 11 }, (_, i) => i + 2).map((round) => {
    const c = cells[`new|all|${round}`];
    return [roman(round), ...COLOR_KINDS.map((kind) => pct(c.color[kind] / c.n))];
  })));
  const total = (kind: string) => {
    let hit = 0;
    let n = 0;
    for (let round = 2; round <= 9; round++) { hit += cells[`new|all|${round}`].color[kind]; n += cells[`new|all|${round}`].n; }
    return hit / n;
  };
  out.push(`\nOver Measures II to IX: ${COLOR_KINDS.map((kind) => `${kind} ${pct(total(kind))}`).join(', ')}.`);

  out.push('\nMean budget by board, new configuration, Measures II–IX:\n');
  out.push(table(['board', ...[2, 3, 4, 5, 6, 7, 8, 9].map(roman)], boards.map((board) => [board, ...[2, 3, 4, 5, 6, 7, 8, 9].map((round) => {
    const c = cells[`new|${board}|${round}`];
    return num(c.budget / c.n, 2);
  })])));
  return out.join('\n');
}

function playReport(logs: PlayLog[], arms: string[], configs: ConfigName[], boards: BoardId[]): string {
  const out: string[] = [];
  const perArm = (arm: string) => logs.filter((log) => log.task.arm === arm);
  const discards = `the ${DISCARD_RELICS.length} discard relics`;
  const label: Record<string, string> = { without: `pool without ${discards}`, with: `pool with ${discards}`, hybrid: 'hybrid discard build granted', trio: 'three other relics granted (common, rare, rare)', strong: 'Hermit, Hourglass and Colorless Crown granted' };
  out.push(`## Play\n\nNewcomer practitioners (one action ahead, naive shopping); ${logs.length / Math.max(1, arms.length)} Attempts per arm on ${boards.join(', ')}.`);

  out.push('\n### Each Measure from the same position\n\nShare of Measures kept when the same build and draw meet each configuration\'s challenge (ceiling Attempts, so every seed reaches every Measure):\n');
  const head = ['arm', 'config', ...[2, 3, 4, 5, 6, 7, 8, 9].map(roman), 'II–IX', 'stuck'];
  const rows: string[][] = [];
  for (const arm of arms) {
    for (const config of configs) {
      const branches = perArm(arm).flatMap((log) => log.branches.filter((b) => b.config === config));
      const at = (round: number) => {
        const list = branches.filter((b) => b.round === round);
        return list.filter((b) => b.kept).length / list.length;
      };
      rows.push([label[arm] ?? arm, config, ...[2, 3, 4, 5, 6, 7, 8, 9].map((round) => pct(at(round))), pct(branches.filter((b) => b.kept).length / branches.length), pct(branches.filter((b) => b.stuck).length / branches.length, 2)]);
    }
  }
  out.push(table(head, rows));

  // The paired difference, new against old.
  if (configs.includes('old') && configs.includes('new')) {
    out.push('\nPaired change, new against old (same seed, Measure and build): Measures kept under old but lost under new, and the reverse:\n');
    const pairRows: string[][] = [];
    for (const arm of arms) {
      for (const round of [2, 3, 4, 5, 6, 7, 8, 9]) {
        let lost = 0;
        let gained = 0;
        let n = 0;
        for (const log of perArm(arm)) {
          const old = log.branches.find((b) => b.round === round && b.config === 'old');
          const next = log.branches.find((b) => b.round === round && b.config === 'new');
          if (!old || !next) continue;
          n += 1;
          if (old.kept && !next.kept) lost += 1;
          if (!old.kept && next.kept) gained += 1;
        }
        pairRows.push([label[arm] ?? arm, roman(round), String(n), pct(lost / n), pct(gained / n), pct((gained - lost) / n)]);
      }
    }
    out.push(table(['arm', 'Measure', 'pairs', 'lost', 'gained', 'net'], pairRows));
  }

  out.push(`\nBy board, Measures II–IX kept, pool with ${discards} (the game as it ships):\n`);
  const shipped = arms.includes('with') ? 'with' : arms[0];
  out.push(table(['board', ...configs], boards.map((board) => [board, ...configs.map((config) => {
    const list = perArm(shipped).filter((log) => log.task.board === board).flatMap((log) => log.branches.filter((b) => b.config === config));
    return pct(list.filter((b) => b.kept).length / list.length);
  })])));

  out.push('\nMean score over target (capped at 3), Measures II–IX:\n');
  out.push(table(['arm', ...configs], arms.map((arm) => [label[arm] ?? arm, ...configs.map((config) => {
    const list = perArm(arm).flatMap((log) => log.branches.filter((b) => b.config === config));
    return num(list.reduce((sum, b) => sum + b.ratio, 0) / list.length);
  })])));

  out.push('\n### Whole Attempts\n\nAttempts played from Measure I under one configuration throughout, shopping as the newcomer does:\n');
  const wholeRows: string[][] = [];
  for (const arm of arms) {
    for (const config of configs) {
      const list = perArm(arm).flatMap((log) => log.wholes.filter((w) => w.config === config));
      const keptAt = (round: number) => list.filter((w) => w.kept >= round).length / list.length;
      wholeRows.push([label[arm] ?? arm, config, String(list.length), pct(keptAt(3)), pct(keptAt(5)), pct(keptAt(7)), pct(list.filter((w) => w.won).length / list.length), num(list.reduce((sum, w) => sum + w.kept, 0) / list.length)]);
    }
  }
  out.push(table(['arm', 'config', 'Attempts', 'kept III', 'kept V', 'kept VII', 'won', 'Measures kept'], wholeRows));
  return out.join('\n');
}

/* ───────────── the main thread ───────────── */

async function main() {
  const args = process.argv.slice(2);
  const opt = (name: string, fallback: string) => {
    const at = args.indexOf(`--${name}`);
    return at >= 0 ? args[at + 1] : fallback;
  };
  const seeds = Number(opt('seeds', '1000'));
  const playSeeds = Number(opt('play-seeds', String(seeds)));
  const first = Number(opt('first-seed', '1'));
  const boards = opt('boards', BOARDS.join(',')).split(',') as BoardId[];
  const workers = Number(opt('workers', String(Math.max(1, availableParallelism()))));
  const configs = opt('configs', CONFIGS.join(',')).split(',') as ConfigName[];
  const arms = opt('arms', 'without,with').split(',');
  const only = opt('only', '');
  const json = opt('json', '');
  const values = opt('values', '') ? Object.fromEntries(opt('values', '').split(',').map((pair) => { const [k, v] = pair.split('='); return [k, Number(v)]; })) : undefined;
  const started = Date.now();
  const sections: string[] = ['# Color Afflictions and Affliction density, against the system before them'];
  const dump: Record<string, unknown> = {};

  if (only !== 'play') {
    const cells = generation(seeds, boards, first);
    sections.push(generationReport(cells, seeds, boards));
    dump.generation = cells;
    console.error(`generation done in ${((Date.now() - started) / 1000).toFixed(0)}s`);
  }

  if (only !== 'generation') {
    const tasks: Task[] = [];
    let id = 0;
    for (const arm of arms) {
      for (let seed = first; seed < first + playSeeds; seed++) {
        for (let b = 0; b < boards.length; b++) {
          tasks.push({ id: id++, seed, board: boards[b], instrument: INSTRUMENTS[(seed + b) % INSTRUMENTS.length], arm, configs, values });
        }
      }
    }
    const logs: PlayLog[] = [];
    await new Promise<void>((resolve, reject) => {
      let next = 0;
      let done = 0;
      const self = new URL(import.meta.url);
      const pool = Array.from({ length: Math.min(workers, tasks.length) }, () => new Worker(self, { workerData: 'afflictions' }));
      const feed = (worker: Worker) => {
        if (next < tasks.length) worker.postMessage(tasks[next++]);
      };
      for (const worker of pool) {
        worker.on('message', (log: PlayLog) => {
          logs.push(log);
          done += 1;
          if (done % 100 === 0) process.stderr.write(`\r  ${done}/${tasks.length} · ${((Date.now() - started) / 1000).toFixed(0)}s`);
          if (done === tasks.length) {
            for (const w of pool) void w.terminate();
            resolve();
          } else feed(worker);
        });
        worker.on('error', reject);
        feed(worker);
      }
    });
    process.stderr.write('\n');
    sections.push(playReport(logs, arms, configs, boards));
    dump.play = logs.map((log) => ({ ...log.task, branches: log.branches, wholes: log.wholes }));
  }

  if (values) sections.push(`Discard relic values tried: ${JSON.stringify(values)}.`);
  sections.push(`\n_${((Date.now() - started) / 1000).toFixed(0)}s on ${workers} workers._`);
  console.log(sections.join('\n\n'));
  if (json) writeFileSync(json, JSON.stringify(dump));
}

if (isMainThread) void main();

// Keep the board module in the bundle for the worker's geometry lookups.
void boardOf;
