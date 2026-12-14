/*
 * Strategic engagement: how a whole Attempt is played, and whether the choices in it matter.
 * Run from a checkout's root:
 *
 *   node sim/run.mjs engagement [--seeds 200] [--boards classic] [--instruments astrolabe]
 *                               [--players matcher,greedy] [--impact 60] [--workers 4] [--json out.json]
 *
 * Practitioners (how a Measure is played; every one plays through the real rules in src/game):
 *   matcher   places a matching stone where it extends the most same-colored stones, never moves, never
 *             discards, never shops; ties are broken at random. The "casual" floor the overhaul must beat.
 *   random    any legal action at random.
 *   greedy    the lab's one-action player (scripts/balance/bots.ts): the preview's points, plus the shape
 *             the board is left in. It moves when a move previews well.
 *   beam      the lab's search (width 6). It sees the order of the bag, which no person can: an upper
 *             bound on skill, not a person.
 * Each can be paired with a shopper: none, naive (the lab's newcomer), or random.
 *
 * Reported: Measures kept, where Attempts end, the actions taken (placements, slides, discards), the
 * formations and simultaneous mills completed, what the purse holds at the first Workshop, how often
 * relics, engravings, inscriptions and the board's own marks changed a score, and how many first-Measure
 * choices the matcher found equally good.
 *
 * With --impact N, a separate experiment on N seeds: at each of the first three Workshops of a newcomer's
 * Attempt, every ware in the case is bought on a copy and the next Measure is played in full (every
 * action, target held) by the one-action player on the same shuffles, with it and without it. A ware
 * whose rollouts score exactly the same made no immediate difference. A new stone is also followed:
 * was it drawn, and did it stand in a scoring mill?
 *
 * These are automated players, not people. A ware that changes nothing for them may still pay later,
 * or pay a player who plans around it.
 */
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { availableParallelism } from 'node:os';
import { realpathSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { boardOf } from '../src/game/board';
import { enhancementsOf } from '../src/game/defs';
import {
  allStones,
  createRun,
  leaveShop,
  placeStone,
  placementTargets,
  previewPlace,
  setHoldRound,
  setTarget,
} from '../src/game/game';
import { greedyAct, planAct, playBeam, playRandom, purchases, setRecorder, shopNaively, shopRandomly } from '../scripts/balance/bots';
import type { ActionResult, BoardId, GameState, InstrumentId, Stone } from '../src/game/types';

const ALL_BOARDS: BoardId[] = ['classic', 'weaver', 'nexus', 'labyrinth', 'ascetic', 'fractured'];
const ALL_INSTRUMENTS: InstrumentId[] = ['astrolabe', 'carillon', 'balance', 'automaton', 'prism', 'reckoner'];

type Play = 'matcher' | 'random' | 'greedy' | 'planner' | 'beam';
type ShopMode = 'none' | 'naive' | 'random';

interface Task {
  id: number;
  kind: 'attempt' | 'impact';
  play: Play;
  shop: ShopMode;
  seed: number;
  board: BoardId;
  instrument: InstrumentId;
}

interface MeasureLog {
  round: number;
  target: number;
  score: number;
  kept: boolean;
  given: number;
  left: number;
  places: number;
  moves: number;
  discards: number;
  scoring: number;
  /** Scoring actions that completed two or more lines. */
  simultaneous: number;
  mills: number;
  formations: Record<string, number>;
  /** Actions in which a relic, an engraving or an inscription changed the score. */
  relicActs: number;
  engravingActs: number;
  inscriptionActs: number;
  /** Times one of the Measure's own marks on the board (temporary points) paid. */
  boons: number;
  /** Points from formations other than a Simple Mill, of all points. */
  formationShare: number;
  /** Matcher only: decisions, and those with two or more equally valued choices. */
  decisions: number;
  ties: number;
  money: number;
  bought: string[];
}

interface AttemptLog {
  task: Task;
  measures: MeasureLog[];
  won: boolean;
  /** Purse on reaching the first Workshop, and whether it could buy the case's stone and its relic both. */
  firstPurse: number | null;
  bothAffordable: boolean | null;
}

interface WareImpact {
  round: number;
  kind: string;
  id: string;
  price: number;
  /** Mean change in the next Measure's full score. */
  gain: number;
  /** Every rollout scored exactly the same. */
  same: boolean;
  /** A new stone: rollouts in which it was drawn, and in which it stood in a scoring mill. */
  drawn?: number;
  scored?: number;
}

interface ImpactLog {
  task: Task;
  wares: WareImpact[];
}

/* ───────────── playing ───────────── */

function randomSource(seed: number): () => number {
  let r = seed >>> 0 || 1;
  return () => {
    r = (Math.imul(r, 1664525) + 1013904223) >>> 0;
    return r / 4294967296;
  };
}

/** The matcher's whole judgement of a placement: does it complete a line, and how many matching stones it joins. */
function matchValue(state: GameState, hand: number, pos: number): number {
  const geometry = boardOf(state.boardId);
  const stone = state.hand[hand];
  let value = 0;
  for (const millId of geometry.millsAt[pos] ?? []) {
    let match = 0;
    let clash = false;
    for (const at of geometry.mills[millId]) {
      if (at === pos) continue;
      const there = state.board[at];
      if (!there) continue;
      if (there.color === 'prismatic' || stone.color === 'prismatic' || there.color === stone.color) match += 1;
      else clash = true;
    }
    if (clash) continue;
    value += match === 2 ? 10 : match;
  }
  return value;
}

/** One matcher action: the best-valued placement, ties at random. Returns the result and how many choices tied. */
function matcherAct(state: GameState, next: () => number): { result: ActionResult | null; options: number; tied: number } {
  let best = -Infinity;
  let pool: { hand: number; pos: number }[] = [];
  const seen = new Set<string>();
  let options = 0;
  state.hand.forEach((stone, hand) => {
    const key = `${stone.color}|${stone.intrinsic ?? 'stone'}|${stone.baseValue}|${enhancementsOf(stone).join('+')}`;
    if (seen.has(key)) return;
    seen.add(key);
    for (const pos of placementTargets(state, hand)) {
      options += 1;
      const value = matchValue(state, hand, pos);
      if (value > best) {
        best = value;
        pool = [{ hand, pos }];
      } else if (value === best) pool.push({ hand, pos });
    }
  });
  if (!pool.length) return { result: null, options, tied: 0 };
  const chosen = pool[Math.floor(next() * pool.length)];
  const result = placeStone(state, chosen.hand, chosen.pos);
  return { result: result.ok ? result : null, options, tied: pool.length };
}

const INSCRIPTION_NOTE = /^(Moved|Open sides|New line|Quartz|Opal|Sovereign|Onyx|Obsidian|Shared|Gilded|Growth)/;

function emptyMeasure(state: GameState): MeasureLog {
  return {
    round: state.round,
    target: state.target,
    score: 0,
    kept: false,
    given: state.actions,
    left: state.actions,
    places: 0,
    moves: 0,
    discards: 0,
    scoring: 0,
    simultaneous: 0,
    mills: 0,
    formations: {},
    relicActs: 0,
    engravingActs: 0,
    inscriptionActs: 0,
    boons: 0,
    formationShare: 0,
    decisions: 0,
    ties: 0,
    money: state.money,
    bought: [],
  };
}

function record(log: MeasureLog, result: ActionResult, totals: { points: number; formation: number }): void {
  const motion = result.motion?.kind;
  if (motion === 'place') log.places += 1;
  else if (motion === 'move') log.moves += 1;
  else if (motion === 'discard') log.discards += 1;
  const score = result.score;
  if (!score || score.mills.length === 0) return;
  log.scoring += 1;
  if (score.mills.length >= 2) log.simultaneous += 1;
  log.mills += score.mills.length;
  for (const mill of score.mills) log.formations[mill.formation] = (log.formations[mill.formation] ?? 0) + 1;
  for (const award of score.achievements) log.formations[award.id] = (log.formations[award.id] ?? 0) + 1;
  if (score.relics.length) log.relicActs += 1;
  if (score.mills.some((mill) => mill.hits.length > 0)) log.engravingActs += 1;
  const inscribed = score.mills.some((mill) => mill.parts.some((part) => part.notes.some((note) => INSCRIPTION_NOTE.test(note))))
    || score.money.some((gain) => gain.source === 'Gilded' || gain.source === 'Topaz')
    || score.rubyGains.some((gain) => !gain.label);
  if (inscribed) log.inscriptionActs += 1;
  const boons = (score as { boons?: unknown[] }).boons;
  if (Array.isArray(boons)) log.boons += boons.length;
  totals.points += score.points;
  for (const mill of score.mills) {
    const flat = mill.flats.find((entry) => !entry.relic && entry.label !== 'Astrolabe' && entry.label !== 'Balance' && entry.label !== 'Reckoner' && entry.label !== 'Mill cut');
    if (mill.formation !== 'simple' && flat) totals.formation += flat.amount * mill.factor;
  }
  for (const award of score.achievements) totals.formation += award.points;
}

/** Play the Measure in hand to its end. Returns the state after it and its log. */
function playMeasure(state: GameState, play: Play, salt: number): { state: GameState; log: MeasureLog } {
  const log = emptyMeasure(state);
  const totals = { points: 0, formation: 0 };
  const next = randomSource((state.seed * 2654435761) ^ (state.round * 40503) ^ salt);
  let current = state;
  if (play === 'beam') {
    const results: ActionResult[] = [];
    // The beam reports the line it chose through the lab's recorder.
    setRecorder((result) => results.push(result));
    try {
      current = playBeam(current, 6);
    } finally {
      setRecorder(null);
    }
    for (const result of results) record(log, result, totals);
  } else if (play === 'random') {
    const results: ActionResult[] = [];
    setRecorder((result) => results.push(result));
    try {
      current = playRandom(current, salt);
    } finally {
      setRecorder(null);
    }
    for (const result of results) record(log, result, totals);
  } else {
    for (let guard = 0; guard < 80 && current.phase === 'playing'; guard++) {
      let result: ActionResult | null;
      if (play === 'matcher') {
        const acted = matcherAct(current, next);
        result = acted.result;
        if (current.round === 1 && acted.options > 0) {
          log.decisions += 1;
          if (acted.tied >= 2) log.ties += 1;
        }
      } else if (play === 'planner') {
        result = planAct(current);
      } else {
        result = greedyAct(current);
      }
      if (!result) break;
      record(log, result, totals);
      current = result.state;
    }
  }
  log.kept = current.phase === 'shop' || current.phase === 'victory';
  log.score = log.kept ? Number(current.lastMeasure?.score ?? current.scoreExact) : Number(current.scoreExact);
  log.left = log.kept ? current.lastMeasure?.actionsLeft ?? current.actions : current.actions;
  log.formationShare = totals.points > 0 ? totals.formation / totals.points : 0;
  return { state: current, log };
}

function runAttempt(task: Task): AttemptLog {
  let state = createRun(task.seed, { board: task.board, instrument: task.instrument });
  const measures: MeasureLog[] = [];
  let firstPurse: number | null = null;
  let bothAffordable: boolean | null = null;
  for (let guard = 0; guard < 9; guard++) {
    const played = playMeasure(state, task.play, task.id + 1);
    measures.push(played.log);
    state = played.state;
    if (state.phase !== 'shop') break;
    played.log.money = state.money;
    if (firstPurse == null) {
      firstPurse = state.money;
      const shop = state.shop!;
      const stock = shop.stock.find((offer) => !offer.sold);
      const relic = purchases(state).filter((ware) => ware.kind === 'relic').sort((a, b) => a.price - b.price)[0];
      const relicPrice = relic?.price ?? Infinity;
      bothAffordable = !!stock && Number.isFinite(relicPrice) && state.money >= stock.price + relicPrice;
    }
    if (task.shop === 'naive') {
      const shopped = shopNaively(state, 6, { most: 4, reserve: 3 });
      state = shopped.state;
      played.log.bought = shopped.log.bought.map((entry) => `${entry.kind}:${entry.id}`);
    } else if (task.shop === 'random') {
      const shopped = shopRandomly(state, 6, { most: 4, reserve: 3 });
      state = shopped.state;
      played.log.bought = shopped.log.bought.map((entry) => `${entry.kind}:${entry.id}`);
    }
    state = leaveShop(state);
  }
  return { task, measures, won: state.phase === 'victory', firstPurse, bothAffordable };
}

/* ───────────── purchase impact ───────────── */

const ROLLOUTS = 3;

/** The next Measure, every action played by the one-action player, on a fixed shuffle. */
function rollout(state: GameState, k: number, salt: number, follow: string | null): { score: number; drawn: boolean; scored: boolean } {
  let next = leaveShop({ ...state, rng: { state: (salt * 7919 + k * 104729 + 17) >>> 0 } });
  next = setTarget(setHoldRound(next, true), 0);
  let drawn = false;
  let scored = false;
  const seenIn = (s: GameState) => !!follow && s.hand.some((stone) => stone.id === follow);
  if (seenIn(next)) drawn = true;
  for (let guard = 0; guard < 80 && next.phase === 'playing'; guard++) {
    const result = greedyAct(next);
    if (!result) break;
    if (follow && result.score?.mills.some((mill) => mill.parts.some((part) => part.stoneId === follow))) scored = true;
    next = result.state;
    if (seenIn(next)) drawn = true;
  }
  return { score: Number(next.scoreExact), drawn, scored };
}

function newStoneId(before: GameState, after: GameState): string | null {
  const known = new Set(allStones(before).map((stone: Stone) => stone.id));
  return allStones(after).find((stone: Stone) => !known.has(stone.id))?.id ?? null;
}

function runImpact(task: Task): ImpactLog {
  let state = createRun(task.seed, { board: task.board, instrument: task.instrument });
  const wares: WareImpact[] = [];
  for (let visit = 0; visit < 3; visit++) {
    let current = state;
    for (let guard = 0; guard < 80 && current.phase === 'playing'; guard++) {
      const result = greedyAct(current);
      if (!result) break;
      current = result.state;
    }
    if (current.phase !== 'shop') break;
    state = current;
    const salt = (state.seed ^ (state.round * 2654435761)) >>> 0;
    const base = Array.from({ length: ROLLOUTS }, (_, k) => rollout(state, k, salt, null).score);
    for (const ware of purchases(state)) {
      const bought = ware.buy(state);
      if (!bought.ok) continue;
      const follow = ware.kind === 'stone' || (ware.kind === 'service' && (ware.id === 'carve' || ware.id === 'replicate')) ? newStoneId(state, bought.state) : null;
      const runs = Array.from({ length: ROLLOUTS }, (_, k) => rollout(bought.state, k, salt, follow));
      const gain = runs.reduce((sum, run, k) => sum + run.score - base[k], 0) / ROLLOUTS;
      wares.push({
        round: state.round,
        kind: ware.kind,
        id: ware.id,
        price: ware.price,
        gain,
        same: runs.every((run, k) => run.score === base[k]),
        ...(follow ? { drawn: runs.filter((run) => run.drawn).length, scored: runs.filter((run) => run.scored).length } : {}),
      });
    }
    state = leaveShop(shopNaively(state, 6, { most: 4, reserve: 3 }).state);
  }
  return { task, wares };
}

if (!isMainThread && workerData === 'engagement') {
  parentPort!.on('message', (task: Task) => parentPort!.postMessage(task.kind === 'impact' ? runImpact(task) : runAttempt(task)));
}

/* ───────────── the report ───────────── */

const pct = (value: number) => (Number.isFinite(value) ? `${(value * 100).toFixed(1)}%` : '–');
const num = (value: number, digits = 2) => (Number.isFinite(value) ? value.toFixed(digits) : '–');
const mean = (values: number[]) => (values.length ? values.reduce((sum, v) => sum + v, 0) / values.length : NaN);
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX'];

function md(head: string[], rows: (string | number)[][]): string {
  return [`| ${head.join(' | ')} |`, `|${head.map(() => '---').join('|')}|`, ...rows.map((row) => `| ${row.join(' | ')} |`)].join('\n');
}

function report(attempts: AttemptLog[], impacts: ImpactLog[], seconds: number, label: string): string {
  const out: string[] = [`# Engagement: ${label}`, '', `${seconds}s.`, ''];
  const groups = new Map<string, AttemptLog[]>();
  for (const log of attempts) {
    const key = `${log.task.play}/${log.task.shop}`;
    groups.set(key, [...(groups.get(key) ?? []), log]);
  }
  if (groups.size) {
    out.push('## Measures kept, of Attempts that reached each', '');
    out.push(md(['practitioner', 'n', 'won', ...ROMAN], [...groups.entries()].map(([key, logs]) => [
      key,
      logs.length,
      pct(logs.filter((log) => log.won).length / logs.length),
      ...ROMAN.map((_, index) => {
        const at = logs.flatMap((log) => log.measures.filter((m) => m.round === index + 1));
        return at.length ? pct(at.filter((m) => m.kept).length / at.length) : '–';
      }),
    ])), '');
    out.push('## Cleared at least Measure k (share of all Attempts)', '');
    out.push(md(['practitioner', ...ROMAN], [...groups.entries()].map(([key, logs]) => [
      key,
      ...ROMAN.map((_, index) => pct(logs.filter((log) => log.measures.some((m) => m.round === index + 1 && m.kept)).length / logs.length)),
    ])), '');
    out.push('## How Measures are played (per Measure played)', '');
    const formations = ['simple', 'linked', 'restoration', 'double', 'exchange', 'bridge', 'spectrum', 'equilibrium', 'perfect-ring'];
    out.push(md(
      ['practitioner', 'places', 'slides', 'discards', 'scoring acts', 'simultaneous', 'restorations', 'exchange+bridge', 'board achievements', 'formation share', 'relic acts', 'engraving acts', 'inscription acts', 'marks paid', 'actions left on keeping'],
      [...groups.entries()].map(([key, logs]) => {
        const ms = logs.flatMap((log) => log.measures);
        const f = (id: string) => mean(ms.map((m) => m.formations[id] ?? 0));
        return [
          key,
          num(mean(ms.map((m) => m.places))),
          num(mean(ms.map((m) => m.moves))),
          num(mean(ms.map((m) => m.discards))),
          num(mean(ms.map((m) => m.scoring))),
          num(mean(ms.map((m) => m.simultaneous))),
          num(f('restoration')),
          num(f('exchange') + f('bridge')),
          num(f('spectrum') + f('equilibrium') + f('perfect-ring')),
          pct(mean(ms.map((m) => m.formationShare))),
          num(mean(ms.map((m) => m.relicActs))),
          num(mean(ms.map((m) => m.engravingActs))),
          num(mean(ms.map((m) => m.inscriptionActs))),
          num(mean(ms.map((m) => m.boons))),
          num(mean(ms.filter((m) => m.kept).map((m) => m.left))),
        ];
      }),
    ), '');
    out.push(`Formations named per Measure: ${formations.join(', ')}.`, '');
    out.push(md(['practitioner', ...formations], [...groups.entries()].map(([key, logs]) => {
      const ms = logs.flatMap((log) => log.measures);
      return [key, ...formations.map((id) => num(mean(ms.map((m) => m.formations[id] ?? 0))))];
    })), '');
    const matcher = [...groups.entries()].filter(([key]) => key.startsWith('matcher'));
    for (const [key, logs] of matcher) {
      const first = logs.map((log) => log.measures[0]).filter(Boolean);
      const decisions = first.reduce((sum, m) => sum + m.decisions, 0);
      const ties = first.reduce((sum, m) => sum + m.ties, 0);
      out.push(`**${key}**: ${pct(ties / Math.max(1, decisions))} of first-Measure decisions had two or more equally valued choices (${decisions} decisions).`, '');
    }
    out.push('## The first Workshop', '');
    out.push(md(['practitioner', 'reached', 'mean purse', 'median purse', 'stone + cheapest relic affordable'], [...groups.entries()].map(([key, logs]) => {
      const reached = logs.filter((log) => log.firstPurse != null);
      const purses = reached.map((log) => log.firstPurse as number).sort((a, b) => a - b);
      return [key, reached.length, num(mean(purses), 1), purses.length ? purses[Math.floor(purses.length / 2)] : '–', pct(reached.filter((log) => log.bothAffordable).length / Math.max(1, reached.length))];
    })), '');
    out.push('## Score against target, kept Measures (median ratio)', '');
    out.push(md(['practitioner', ...ROMAN], [...groups.entries()].map(([key, logs]) => [key, ...ROMAN.map((_, index) => {
      const ratios = logs.flatMap((log) => log.measures.filter((m) => m.round === index + 1).map((m) => m.score / Math.max(1, m.target))).sort((a, b) => a - b);
      return ratios.length ? num(ratios[Math.floor(ratios.length / 2)]) : '–';
    })])), '');
  }
  if (impacts.length) {
    const wares = impacts.flatMap((log) => log.wares);
    out.push('## Purchase impact: the next Measure, every action, one-action player, same shuffles', '');
    const kinds = [...new Set(wares.map((ware) => ware.kind))];
    out.push(md(['kind', 'offers rated', 'no difference', 'median gain', 'mean gain', 'mean gain per $'], kinds.map((kind) => {
      const of = wares.filter((ware) => ware.kind === kind);
      const gains = of.map((ware) => ware.gain).sort((a, b) => a - b);
      return [kind, of.length, pct(of.filter((ware) => ware.same).length / of.length), num(gains[Math.floor(gains.length / 2)], 1), num(mean(gains), 1), num(mean(of.map((ware) => ware.gain / Math.max(1, ware.price))), 1)];
    })), '');
    const stones = wares.filter((ware) => ware.drawn != null);
    if (stones.length) {
      const drawn = stones.reduce((sum, ware) => sum + (ware.drawn ?? 0), 0);
      const scored = stones.reduce((sum, ware) => sum + (ware.scored ?? 0), 0);
      const runs = stones.length * ROLLOUTS;
      out.push(`New stones (bought, carved or replicated): drawn in ${pct(drawn / runs)} of the next Measure's rollouts, in a scoring mill in ${pct(scored / runs)}.`, '');
    }
    out.push('### By ware (offers rated ≥ 4)', '');
    const ids = [...new Set(wares.map((ware) => `${ware.kind}:${ware.id}`))];
    const rows = ids.map((key) => {
      const of = wares.filter((ware) => `${ware.kind}:${ware.id}` === key);
      return { key, n: of.length, same: of.filter((ware) => ware.same).length / of.length, gain: mean(of.map((ware) => ware.gain)) };
    }).filter((row) => row.n >= 4).sort((a, b) => b.same - a.same || a.gain - b.gain);
    out.push(md(['ware', 'n', 'no difference', 'mean gain'], rows.map((row) => [row.key, row.n, pct(row.same), num(row.gain, 1)])), '');
  }
  return out.join('\n');
}

export function parse(argv: string[]) {
  const options = {
    seeds: 200,
    firstSeed: 1,
    boards: ['classic'] as BoardId[],
    instruments: ['astrolabe'] as InstrumentId[],
    players: ['matcher/none', 'greedy/none', 'greedy/naive'] as string[],
    impact: 0,
    workers: availableParallelism(),
    json: '',
    label: 'current build',
  };
  for (let i = 0; i < argv.length; i++) {
    const flag = argv[i];
    const value = () => argv[++i];
    if (flag === '--seeds') options.seeds = Number(value());
    else if (flag === '--first-seed') options.firstSeed = Number(value());
    else if (flag === '--boards') {
      const boards = value();
      options.boards = boards === 'all' ? ALL_BOARDS : boards.split(',') as BoardId[];
    } else if (flag === '--instruments') {
      const instruments = value();
      options.instruments = instruments === 'all' ? ALL_INSTRUMENTS : instruments.split(',') as InstrumentId[];
    } else if (flag === '--players') options.players = value().split(',');
    else if (flag === '--impact') options.impact = Number(value());
    else if (flag === '--workers') options.workers = Number(value());
    else if (flag === '--json') options.json = value();
    else if (flag === '--label') options.label = value();
    else throw new Error(`Unknown option ${flag}`);
  }
  return options;
}

async function main() {
  const options = parse(process.argv.slice(2));
  const tasks: Task[] = [];
  const slot = (k: number) => ({
    seed: options.firstSeed + k,
    board: options.boards[k % options.boards.length],
    instrument: options.instruments[Math.floor(k / options.boards.length) % options.instruments.length],
  });
  for (const player of options.players) {
    const [play, shop = 'none'] = player.split('/') as [Play, ShopMode];
    for (let k = 0; k < options.seeds; k++) tasks.push({ id: tasks.length, kind: 'attempt', play, shop, ...slot(k) });
  }
  for (let k = 0; k < options.impact; k++) tasks.push({ id: tasks.length, kind: 'impact', play: 'greedy', shop: 'naive', ...slot(k) });
  const queue = [...tasks].sort((a, b) => Number(b.kind === 'impact' || b.play === 'beam' || b.play === 'planner') - Number(a.kind === 'impact' || a.play === 'beam' || a.play === 'planner'));
  const attempts: AttemptLog[] = [];
  const impacts: ImpactLog[] = [];
  const started = Date.now();
  await new Promise<void>((resolve, reject) => {
    const count = Math.min(options.workers, queue.length);
    let active = count;
    if (!count) resolve();
    for (let w = 0; w < count; w++) {
      const worker = new Worker(process.argv[1], { workerData: 'engagement' });
      const feed = () => {
        const task = queue.shift();
        if (task) worker.postMessage(task);
        else {
          void worker.terminate();
          if (--active === 0) resolve();
        }
      };
      worker.on('message', (log: AttemptLog | ImpactLog) => {
        if ('wares' in log) impacts.push(log);
        else attempts.push(log);
        const done = attempts.length + impacts.length;
        if (done % 25 === 0) process.stderr.write(`\r  ${done}/${tasks.length} · ${Math.round((Date.now() - started) / 1000)}s`);
        feed();
      });
      worker.on('error', reject);
      feed();
    }
  });
  process.stderr.write('\n');
  attempts.sort((a, b) => a.task.id - b.task.id);
  impacts.sort((a, b) => a.task.id - b.task.id);
  if (options.json) writeFileSync(options.json, JSON.stringify({ attempts, impacts }));
  const where = `${options.seeds} seeds from ${options.firstSeed}; boards ${options.boards.join(', ')}; instruments ${options.instruments.join(', ')}`;
  console.log(report(attempts, impacts, Math.round((Date.now() - started) / 1000), `${options.label} (${where})`));
}

// Run only as the program itself (sim/run.mjs runs the bundle), not when a test imports parse.
if (isMainThread && process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.stack : error);
    process.exit(1);
  });
}
