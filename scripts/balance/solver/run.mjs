// Same build path as the balance lab. No Node dependencies in the game or solver core.
import { parseArgs } from 'node:util';
import { strict as assert } from 'node:assert';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { gunzipSync, gzipSync } from 'node:zlib';
import { dirname } from 'node:path';

const options = { help: { type: 'boolean' } };
for (const option of [
  'start',
  'count',
  'stride',
  'budget',
  'board',
  'device',
  'out',
  'verify',
  'trace',
  'specialist',
  'degree',
  'climb',
])
  options[option] = { type: 'string' };
const { values: args } = parseArgs({ options });
if (args.help) {
  console.log(`npm run solve -- [--start 1] [--count 1] [--stride 1] [--budget 256]
                 [--board labyrinth --device reckoner] [--specialist general] [--degree 0] [--climb 10] [--out routes.json.gz] [--trace 1]
npm run solve -- --verify routes.json.gz [--trace 1]

Current default rules, on Ordinary unless --degree names one of I to XVIII (1 to 18). Omit both setup flags for free preparation.
Use --specialist to ban Double Mills and choose general, restoration, linked, exchange,
reflection, bridge, spectrum, small, relics, monochrome or fallback. Without this option the original solver applies.
Use --climb (Labyrinth and Reckoner unless set) to search the hardest Degrees one Measure at a time, that many times over.
Budget counts candidate routes per seed. A search miss is unresolved. Board points and
hand slots in a trace start at 1. Seed arithmetic wraps at 2^32. Use an odd stride.
An output ending in .gz is compressed. Other paths get plain JSON.`);
  process.exit(0);
}

const { solve, fixed, climbs, replay, replayMiss, describeStep, roles } = (await import('./engine.mjs')).engine;
function integer(arg, fallback, min = 1, max = 0xffffffff) {
  const value = arg == null ? fallback : Number(arg);
  assert(Number.isSafeInteger(value) && value >= min && value <= max && arg !== '', 'Invalid integer ' + arg);
  return value;
}
const trace = args.trace == null ? null : integer(args.trace, 0, 0);
const log = (state, step, next) => {
  const change =
    state.phase === 'shop'
      ? '$' + next.money
      : '+' + (BigInt(next.scoreExact) - BigInt(state.scoreExact)) + ' points';
  console.log('  ' + state.round + '  ' + describeStep(state, step) + '  (' + change + ')');
};

let file;
if (args.verify) {
  assert(
    Object.keys(args).every((k) => ['verify', 'trace'].includes(k)),
    'Verification accepts only --verify and --trace',
  );
  const bytes = readFileSync(args.verify);
  file = JSON.parse((args.verify.endsWith('.gz') ? gunzipSync(bytes) : bytes).toString());
} else {
  assert((args.board == null) === (args.device == null), 'Set --board and --device together');
  file = {
    version: 1,
    start: integer(args.start, 1, 0),
    stride: integer(args.stride, 1),
    count: integer(args.count, 1),
    budget: integer(args.budget, 256),
    specialist: args.specialist,
    degree: integer(args.degree, 0, 0, 18) || undefined,
    setup: args.board == null ? null : { board: args.board, instrument: args.device },
    climb: args.climb == null ? undefined : integer(args.climb, 0, 1, 100),
    results: [],
  };
}
assert.equal(file.version, 1);
assert(!(file.climb && file.specialist), 'Use --climb without --specialist');
if (file.specialist !== undefined) {
  assert(roles.includes(file.specialist), 'Select one of ' + roles.join(', '));
  console.log('Specialist ' + file.specialist + ' · Double Mills banned');
}
assert(integer(file.stride) % 2 === 1, 'Use an odd stride to avoid duplicate seeds');
integer(file.start, 0, 0);
integer(file.count);
integer(file.budget);
if (args.verify) assert.equal(file.results.length, file.count, 'Incomplete sample');
const wins = [];
let traced = false;
for (let i = 0; i < file.count; i++) {
  const seed = (file.start + Math.imul(i, file.stride)) >>> 0;
  if (!args.verify)
    file.results.push(
      file.climb
        ? climbs(seed, { ...(file.setup ?? fixed), degree: file.degree }, file.climb)
        : solve(seed, file.budget, file.setup, file.specialist, false, file.degree),
    );
  const row = file.results[i];
  assert.equal(row.seed, seed);
  assert(row.attempts > 0 && (file.climb || row.attempts <= file.budget));
  if (row.status === 'win') {
    assert.equal(row.route.seed, seed);
    assert.equal(row.route.degree ?? 0, file.degree ?? 0);
    if (file.setup) {
      assert.equal(row.route.board, file.setup.board);
      assert.equal(row.route.instrument, file.setup.instrument);
    }
    if (trace === seed) {
      traced = true;
      console.log('Seed ' + seed + ' · ' + row.route.board + ' / ' + row.route.instrument);
    }
    if (args.verify || trace === seed) {
      const replayed = replay(row.route, trace === seed ? log : undefined, !!file.specialist);
      assert.deepEqual(replayed, row.report, 'Replay mismatch on seed ' + seed);
    }
    wins.push(row);
  } else {
    assert.equal(row.status, 'unresolved');
    if (!file.climb) assert.equal(row.attempts, file.budget);
    if ((args.verify || trace === seed) && row.nearMiss) {
      assert.equal(row.nearMiss.seed, seed);
      if (file.setup) {
        assert.equal(row.nearMiss.board, file.setup.board);
        assert.equal(row.nearMiss.instrument, file.setup.instrument);
      }
      if (trace === seed) {
        traced = true;
        console.log('Seed ' + seed + ' · unresolved attempt');
      }
      replayMiss(row.nearMiss, row.furthest, row.closest, trace === seed ? log : undefined);
    }
    console.log('Unresolved seed ' + seed + ', reached Measure ' + row.furthest);
  }
  if (!args.verify && (i + 1) % 50 === 0) console.error('Checked ' + (i + 1) + ' / ' + file.count);
}
if (args.out) {
  const bytes = Buffer.from(JSON.stringify(file) + '\n');
  mkdirSync(dirname(args.out), { recursive: true });
  writeFileSync(args.out, args.out.endsWith('.gz') ? gzipSync(bytes, { level: 9 }) : bytes);
}
console.log('Verified wins ' + wins.length + ' / ' + file.count + ' · unresolved ' + (file.count - wins.length));
if (wins.length) {
  const attempts = wins.map((r) => r.attempts).sort((a, b) => a - b);
  console.log(
    'Winning routes found on first try ' +
      wins.filter((r) => r.attempts === 1).length +
      ' · median search ' +
      attempts[Math.ceil(attempts.length / 2) - 1] +
      ' · maximum ' +
      attempts.at(-1),
  );
  console.log((file.degree ? 'Ordinary targets ' : 'Targets ') + wins[0].report.targets.join(' / '));
}
if (trace != null && !traced) throw new Error('No winning route in this sample for seed ' + trace);
