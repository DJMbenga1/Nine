// node scripts/perf/compare.cjs <edition> <tagA> <tagB>: per scene, the median over runs of frames missed,
// frames the compositor dropped, the longest frame and the style time, for runs saved by frames.cjs as
// <tag>-<edition>-<n>.json in RUNS (default: the current folder).
const fs = require('fs');
const [ed, A, B] = process.argv.slice(2);
const load = (tag) => fs.readdirSync(process.env.RUNS || '.').filter((f) => f.startsWith(`${tag}-${ed}-`) && f.endsWith('.json')).map((f) => JSON.parse(fs.readFileSync((process.env.RUNS || '.') + '/' + f)));
const a = load(A), b = load(B);
const med = (xs) => { const s = xs.filter((x) => x !== undefined && !Number.isNaN(x)).sort((p, q) => p - q); return s.length ? s[Math.floor((s.length - 1) / 2)] : '-'; };
const names = [...new Set([...a, ...b].flatMap((r) => r.map((x) => x.name)))];
const row = (runs, n) => { const xs = runs.map((r) => r.find((x) => x.name === n)).filter((x) => x && !x.failed); return { missed: med(xs.map((x) => x.missed)), all: xs.map((x) => x.missed).join(','), dropped: med(xs.map((x) => x.dropped)), max: med(xs.map((x) => x.max)), style: med(xs.map((x) => x.ms && x.ms.style)), task: med(xs.map((x) => x.ms && x.ms.task)) }; };
console.log(`${ed}: ${A} (${a.length} runs) vs ${B} (${b.length} runs)   missed [runs] / dropped / longest ms / style ms`);
for (const n of names) {
  const x = row(a, n), y = row(b, n);
  console.log(`${n.padEnd(28)} ${String(x.missed).padStart(4)} [${x.all}] ${String(x.dropped).padStart(3)} ${String(x.max).padStart(6)} ${String(x.style).padStart(5)}   ->  ${String(y.missed).padStart(4)} [${y.all}] ${String(y.dropped).padStart(3)} ${String(y.max).padStart(6)} ${String(y.style).padStart(5)}`);
}
