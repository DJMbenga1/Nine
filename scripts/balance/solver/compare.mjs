// One matched panel of real Ordinary Attempts with Double Mills prohibited.
// The archived fixed runs supply the seed list and the earlier comparison, never the moves.
import { strict as assert } from 'node:assert';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { parseArgs } from 'node:util';
import { gzipSync, gunzipSync } from 'node:zlib';
import { Worker, isMainThread, workerData, parentPort } from 'node:worker_threads';
import { availableParallelism } from 'node:os';

const read = (file) => JSON.parse(gunzipSync(readFileSync(file)));
function save(file, data) {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, data);
}
function positive(value, cap) {
  const n = Number(value);
  assert(Number.isSafeInteger(n) && n > 0 && n <= cap, 'Expected an integer from 1 through ' + cap);
  return n;
}

if (isMainThread) await main();
else {
  const { solve, fixed, retry } = await import(workerData.url);
  for (const { index, seed } of workerData.jobs) {
    const { budget, passes, roles } = workerData.plan;
    let row;
    if (passes) {
      row = [];
      for (const [stream, limit] of passes.entries()) {
        const result = retry(seed, limit, stream);
        row.push(result);
        if (result.status === 'win') break;
      }
    } else {
      row = Object.fromEntries(roles.map((role) => [role, solve(seed, budget, fixed, role, workerData.plan.isolate)]));
    }
    parentPort.postMessage({ index, row });
  }
}

async function search(seeds, plan, workers, url) {
  const results = new Array(seeds.length);
  let done = 0;
  const queues = Array.from({ length: Math.min(workers, seeds.length) }, () => []);
  seeds.forEach((seed, index) => queues[index % queues.length].push({ index, seed }));
  await Promise.all(
    queues.map(
      (jobs) =>
        new Promise((resolve, reject) => {
          const child = new Worker(new URL(import.meta.url), { workerData: { jobs, plan, url } });
          child.on('message', ({ index, row }) => {
            results[index] = row;
            if (++done % 25 === 0) console.error('Searched ' + done + ' / ' + seeds.length);
          });
          child.on('error', reject);
          child.on('exit', (code) => (code ? reject(new Error('Search worker exited with ' + code)) : resolve()));
        }),
    ),
  );
  assert.equal(done, seeds.length);
  return results;
}

// Collect behavior from the actual decisions, including the bag entering IX.
// A specialist may use other formations when its preferred play is blocked.
function observe(profile, s, step, next) {
  if (step.move[0] === 'relic' || step.move[0] === 'bonus') profile.purchases++;
  if (step.move[0] === 'leave' && s.round === 8) {
    profile.bag += s.bag.length;
    const most = Math.max(...['red', 'blue', 'green'].map((c) => s.bag.filter((x) => x.color === c).length));
    profile.color += most;
  }
  if (next.phase === 'victory') {
    for (const id of ['restoration', 'linked', 'exchange', 'reflection', 'bridge', 'spectrum'])
      profile[id] += next.formationCounts[id];
    assert.equal(next.totalDoubles, 0);
  }
}

function isPaired(role) {
  return role === 'reflection' || role === 'bridge';
}

// Each seed contributes one route per specialist. Count the first scoring
// action of each Measure once, even when another Bridge follows it.
function diagnostics(role, x, includeSpectrum) {
  let end;
  const hits = new Map();
  const triggers = new Set();
  return {
    record(before, after, result) {
      end = after;
      if (before.phase !== 'playing') return;
      if (result.replayed || (after.ritesSpentUses ?? 0) > (before.ritesSpentUses ?? 0)) hits.delete(before.round);
      else if (after.roundFormationCounts[role] > before.roundFormationCounts[role] && !hits.has(before.round))
        hits.set(before.round, after.actions);
      for (const item of [...(result.extraActions ?? []), ...(result.relicGrowth ?? [])]) triggers.add(item.relic);
      for (const mill of result.score?.mills ?? [])
        for (const effect of mill.multipliers) if (effect.relic) triggers.add(effect.relic);
    },
    row() {
      const totalLeft = [...hits.values()].reduce((a, b) => a + b, 0);
      return {
        seed: x.seed,
        role,
        status: x.status,
        attempts: x.attempts,
        last_measure: end.round,
        score: end.scoreExact,
        target: end.targetExact,
        reflection: end.formationCounts.reflection,
        bridge: end.formationCounts.bridge,
        ...(includeSpectrum && {
          spectrum: end.formationCounts.spectrum,
          threefold_pact: Number(end.relics.includes('threefold-pact')),
          three_principles: Number(end.relics.includes('three-principles')),
          rainbow: Number(end.relics.includes('rainbow')),
        }),
        focus_measures: hits.size,
        actions_left_sum: totalLeft,
        last_focus_count: end.roundFormationCounts[role],
        last_focus_actions_left: hits.get(end.round) ?? '',
        mastery: end.mastery[role],
        breakthrough: end.progress.breakthroughs[role],
        tripod: Number(triggers.has('the-tripod')),
        memory_glass: Number(triggers.has('the-memory-glass')),
        keystone: Number(triggers.has('the-keystone')),
        abutments: Number(triggers.has('the-abutments')),
      };
    },
  };
}

async function main() {
  const options = {
    isolate: { type: 'boolean' },
    help: { type: 'boolean' },
    retry: { type: 'boolean' },
    passes: { type: 'string' },
  };
  for (const name of ['roles', 'details', 'budget', 'count', 'workers', 'out', 'csv', 'verify', 'trace', 'role'])
    options[name] = { type: 'string' };
  const { values: args } = parseArgs({ options });
  if (args.help) {
    console.log(`npm run specialists -- [--isolate] [--roles reflection,bridge] [--count 1100] [--budget 8] [--workers 4] [--out routes.json.gz] [--csv results.csv]
npm run specialists -- --verify routes.json.gz [--csv results.csv] [--trace 1 --role exchange]
  [--details focus.csv]  Replay totals for Reflection, Bridge and Spectrum, including their best misses.
npm run specialists -- --retry [--passes 64,160,384,1024,2048,4096] [--count 455] [--out more.json.gz]
npm run specialists -- --retry --verify more.json.gz [--csv results.csv] [--trace 5]

Ordinary, Labyrinth + Reckoner. All bots must avoid Double Mills.
Use --roles with comma-separated bot names, or omit it for all eleven.
--isolate runs Bridge without Reflection and Reflection without Bridge. Use --roles to select just one.
Count takes the first N seeds from the pilot followed by the 1,000 spread seeds.
The budget is per bot per seed. Retry shares earlier moves among the bots, runs
only on the original unresolved seeds, and stops on the first win per seed.
A miss is unresolved. Trace indices start at 1.`);
    return;
  }
  const { engine, url } = await import('./engine.mjs');
  const { replay, describeStep, originalRoles, fixed } = engine;
  const baseline = ['pilot', 'spread'].flatMap((name) => {
    const data = read(new URL('../../../docs/solver/' + name + '-fixed.json.gz', import.meta.url));
    assert.deepEqual(data.setup, fixed);
    return data.results;
  });
  assert.equal(new Set(baseline.map((row) => row.seed)).size, baseline.length);
  if (args.verify)
    assert(
      !args.isolate && !args.roles && !args.count && !args.budget && !args.workers && !args.out && !args.passes,
      'Verification uses the stored sample',
    );
  if (args.details) assert(args.verify && !args.retry, '--details requires a specialist panel and --verify');
  if (args.retry) {
    assert(!args.isolate && !args.roles && !args.role && !args.budget, 'Use --passes for the shared retry search');
    const { extend } = await import('./extend.mjs');
    const workers = positive(args.workers ?? Math.min(4, availableParallelism()), 32);
    return extend(args, baseline, engine, read, save, (seeds, passes) => search(seeds, { passes }, workers, url));
  }
  assert(args.passes == null, '--passes requires --retry');
  assert((args.trace == null) === (args.role == null), 'Specify --trace and --role together');
  const file = args.verify
    ? read(args.verify)
    : {
        version: args.isolate ? 3 : 2,
        roles: args.roles?.split(',') ?? (args.isolate ? engine.pairedRoles : engine.roles),
        ...(args.isolate && { isolate: true }),
        setup: fixed,
        noDoubles: true,
        count: positive(args.count ?? baseline.length, baseline.length),
        budget: positive(args.budget ?? 8, 0xffffffff),
      };
  assert([1, 2, 3].includes(file.version));
  const isolate = file.version === 3;
  assert.equal(file.isolate, isolate ? true : undefined);
  const roles = file.version === 1 ? originalRoles : file.roles;
  assert(Array.isArray(roles) && roles.length && roles.length === new Set(roles).size, 'Expected distinct bots');
  assert(
    roles.every((role) => engine.roles.includes(role)),
    'Select bots from ' + engine.roles.join(', '),
  );
  if (isolate) assert(roles.every(isPaired), '--isolate requires reflection or bridge');
  if (args.role) assert(roles.includes(args.role), 'Select one of ' + roles.join(', '));
  assert.equal(file.noDoubles, true);
  assert.deepEqual(file.setup, fixed);
  const count = positive(file.count, baseline.length);
  const budget = positive(file.budget, 0xffffffff);
  const sample = baseline.slice(0, count);
  if (!args.verify) {
    const workers = positive(args.workers ?? Math.min(4, availableParallelism()), 32);
    file.results = await search(
      sample.map((x) => x.seed),
      { budget, roles, isolate },
      workers,
      url,
    );
  }
  assert.equal(file.results.length, count);
  const details = [];
  const tracked = (role) => isPaired(role) || role === 'spectrum';
  if (args.details) assert(roles.some(tracked), 'Include reflection, bridge or spectrum for --details');
  const wins = Object.fromEntries(roles.map((role) => [role, 0]));
  const first = { ...wins };
  const unique = { ...wins };
  const profiles = Object.fromEntries(
    roles.map((role) => [
      role,
      {
        restoration: 0,
        linked: 0,
        exchange: 0,
        reflection: 0,
        bridge: 0,
        spectrum: 0,
        bag: 0,
        color: 0,
        purchases: 0,
      },
    ]),
  );
  const csv = [['seed', ...roles, 'one_each', 'any_win', 'previous_doubles_allowed'].join(',')];
  let any = 0,
    oneEach = 0,
    previous = 0,
    traced = false;
  for (const [i, row] of file.results.entries()) {
    const { seed } = sample[i];
    assert.deepEqual(Object.keys(row).sort(), [...roles].sort());
    const winners = [];
    const cells = [seed];
    for (const role of roles) {
      const x = row[role];
      assert.equal(x.seed, seed);
      positive(x.attempts, budget);
      const win = x.status === 'win';
      const route = win ? x.route : x.nearMiss;
      if (win || tracked(role)) {
        assert.equal(route.banned, isolate ? engine.otherFormation(role) : undefined);
        assert.equal(route.seed, seed);
        assert.equal(route.board, fixed.board);
        assert.equal(route.instrument, fixed.instrument);
        const trace = args.role === role && Number(args.trace) === seed;
        if (trace) {
          traced = true;
          console.log('Seed ' + seed + ' · ' + role + ' · ' + x.status);
        }
        if (args.verify || trace) {
          const focus = args.details && tracked(role) ? diagnostics(role, x, roles.includes('spectrum')) : null;
          const log = (s, step, next, result) => {
            if (win) observe(profiles[role], s, step, next);
            focus?.record(s, next, result);
            if (trace) {
              const change =
                s.phase === 'shop'
                  ? '$' + next.money
                  : '+' + (BigInt(next.scoreExact) - BigInt(s.scoreExact)) + ' points';
              console.log(s.round + '  ' + describeStep(s, step) + '  (' + change + ')');
            }
          };
          if (win) assert.deepEqual(replay(route, log, true), x.report, 'Diverged on ' + seed + ' / ' + role);
          else engine.replayMiss(route, x.furthest, x.closest, log);
          if (focus) details.push(focus.row());
        }
      }
      if (win) {
        assert(x.report.measures.every((m) => m.doubles === 0));
        wins[role]++;
        if (x.attempts === 1) first[role]++;
        cells.push(x.attempts);
        winners.push(role);
      } else {
        assert.equal(x.status, 'unresolved');
        assert.equal(x.attempts, budget);
        cells.push('');
      }
    }
    // Taking the first route tests one candidate per selected bot.
    const mixed = winners.some((role) => row[role].attempts === 1);
    if (mixed) oneEach++;
    if (winners.length) any++;
    if (winners.length === 1) unique[winners[0]]++;
    const old = sample[i].attempts <= budget;
    if (old) previous++;
    csv.push([...cells, Number(mixed), Number(winners.length > 0), Number(old)].join(','));
  }
  if (args.details) {
    const columns = Object.keys(details[0]);
    save(
      args.details,
      [columns.join(','), ...details.map((row) => columns.map((k) => row[k]).join(','))].join('\n') + '\n',
    );
  }
  if (args.out) save(args.out, gzipSync(Buffer.from(JSON.stringify(file) + '\n'), { level: 9 }));
  if (args.csv) save(args.csv, csv.join('\n') + '\n');
  if (isolate) console.log(roles.map((role) => role + ' without ' + engine.otherFormation(role)).join(' · '));
  console.log(count + ' matched seeds · up to ' + budget + ' candidates per bot · zero Double Mills');
  console.table(
    roles.map((role) => ({
      role,
      first: first[role],
      wins: wins[role],
      unique: unique[role],
      unresolved: count - wins[role],
      rate: ((100 * wins[role]) / count).toFixed(1) + '%',
    })),
  );
  console.log('One candidate per bot won on ' + oneEach + ' seeds. All candidates together won on ' + any + '.');
  console.log('The archived bot won on ' + previous + ' seeds with doubles allowed at the same per-bot cap.');
  if (args.verify) {
    if (args.details)
      console.log('Replayed ' + details.length + ' winning and unresolved routes for the selected specialists.');
    console.log('Averages per verified win. Bag size and largest color count are measured before IX.');
    console.table(
      roles
        .filter((role) => wins[role])
        .map((role) => ({
          role,
          ...Object.fromEntries(
            Object.entries(profiles[role]).map(([key, value]) => [key, (value / wins[role]).toFixed(1)]),
          ),
        })),
    );
  }
  if (args.trace != null && !traced) throw new Error('No recorded route for that role and seed');
}
