import { strict as assert } from 'node:assert';
import { gzipSync } from 'node:zlib';

function remaining(baseline, engine, read) {
  const archive = (name) => read(new URL('../../../docs/solver/' + name + '.json.gz', import.meta.url));
  const panel = archive('specialists');
  const extra = archive('no-double-deep');
  for (const old of [panel, extra]) assert.deepEqual(old.setup, engine.fixed);
  assert.equal(panel.noDoubles, true);
  assert.equal(panel.budget, 8);
  assert.equal(extra.budget, 64);
  assert.equal(extra.specialist, 'general');
  assert.equal(panel.results.length, baseline.length);
  assert.equal(extra.results.length, 100);
  return baseline
    .filter(({ seed }, i) => {
      const row = panel.results[i];
      const trials = engine.originalRoles.map((k) => row[k]);
      if (i < extra.results.length) trials.push(extra.results[i]);
      for (const prior of trials) {
        assert.equal(prior.seed, seed);
        assert(['win', 'unresolved'].includes(prior.status));
      }
      return trials.every((x) => x.status === 'unresolved');
    })
    .map((row) => row.seed);
}

// An archived pass includes only search effort and, for a win, a sequence
// of decisions. Verification recomputes all scoring independently of search.
export async function extend(args, baseline, engine, read, save, search) {
  const seeds = remaining(baseline, engine, read);
  assert.equal(seeds.length, 455, 'The original comparison cohort has changed');
  const file = args.verify
    ? read(args.verify)
    : {
        version: 1,
        setup: engine.fixed,
        noDoubles: true,
        count: Number(args.count ?? seeds.length),
        passes: (args.passes ?? '64,160,384,1024,2048,4096').split(',').map(Number),
      };
  assert.equal(file.version, 1);
  assert.deepEqual(file.setup, engine.fixed);
  assert.equal(file.noDoubles, true);
  const { passes, count } = file;
  assert(Number.isSafeInteger(count) && count > 0 && count <= seeds.length, 'Invalid number of unresolved seeds');
  assert(
    Array.isArray(passes) && passes.length && passes.every((n) => Number.isSafeInteger(n) && n > 0),
    'Expected positive attempt caps',
  );
  if (!args.verify) file.results = await search(seeds.slice(0, count), passes);
  assert.equal(file.results.length, count);
  const tally = passes.map(() => ({ seeds: 0, wins: 0, attempts: 0 }));
  const csv = ['seed,status,attempts,measures_played,winning_pass,furthest_measure,score_IX,actions_left_IX,omen_IX'];
  let wins = 0,
    traced = false;
  for (const [i, rows] of file.results.entries()) {
    const seed = seeds[i];
    assert(Array.isArray(rows) && rows.length > 0 && rows.length <= passes.length);
    let attempts = 0,
      measures = 0,
      furthest = 0;
    for (const [j, x] of rows.entries()) {
      assert.equal(x.seed, seed);
      assert(Number.isSafeInteger(x.attempts) && x.attempts >= 1 && x.attempts <= passes[j]);
      assert(Number.isSafeInteger(x.measures) && x.measures >= x.attempts && x.measures <= 9 * x.attempts);
      tally[j].seeds++;
      tally[j].attempts += x.attempts;
      attempts += x.attempts;
      measures += x.measures;
      if (x.status === 'win') {
        assert.equal(j, rows.length - 1, 'A win must end the search');
        assert.equal(x.route.seed, seed);
        assert.equal(x.route.board, engine.fixed.board);
        assert.equal(x.route.instrument, engine.fixed.instrument);
        const trace = Number(args.trace) === seed;
        if (trace) {
          traced = true;
          console.log('Seed ' + seed + ' · ' + attempts + ' attempts');
        }
        const log = trace
          ? (s, step, next) => {
              const delta =
                s.phase === 'shop'
                  ? '$' + next.money
                  : '+' + (BigInt(next.scoreExact) - BigInt(s.scoreExact)) + ' points';
              console.log(s.round + '  ' + engine.describeStep(s, step) + '  (' + delta + ')');
            }
          : undefined;
        const report = engine.replay(x.route, log, true);
        assert.deepEqual(report, x.report, 'Diverged on seed ' + seed);
        assert(report.measures.every((m) => m.doubles === 0));
        assert.deepEqual(report.targets, baseline[0].report.targets);
        tally[j].wins++;
        wins++;
        furthest = 9;
      } else {
        assert.equal(x.status, 'unresolved');
        assert.equal(x.attempts, passes[j]);
        assert(Number.isInteger(x.furthest) && x.furthest >= 1 && x.furthest <= 9);
        furthest = Math.max(furthest, x.furthest);
      }
    }
    const last = rows.at(-1);
    if (last.status === 'unresolved') assert.equal(rows.length, passes.length, 'Missing pass');
    const ix = last.report?.measures[8];
    csv.push(
      [
        seed,
        last.status,
        attempts,
        measures,
        ix ? rows.length : '',
        furthest,
        ix?.score,
        ix?.left,
        ix?.omens.join('+'),
      ].join(','),
    );
  }
  if (args.trace != null && !traced) throw new Error('No win in this retry set for seed ' + args.trace);
  if (args.out) save(args.out, gzipSync(Buffer.from(JSON.stringify(file) + '\n'), { level: 9 }));
  if (args.csv) save(args.csv, csv.join('\n') + '\n');
  console.table(tally.map((x, i) => ({ pass: i + 1, cap: passes[i], ...x })));
  console.log('Verified no-double wins ' + wins + ' / ' + count + ' · unresolved ' + (count - wins));
  console.log('Known wins in original sample ' + (baseline.length - seeds.length + wins) + ' / ' + baseline.length);
}
