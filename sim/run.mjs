// Bundles one simulation with esbuild (it ships with Vite) and runs it with every argument passed on,
// so it can spread its work over worker threads:
//   node sim/run.mjs discard --seeds 200
//   node sim/run.mjs afflictions --seeds 1000
import { build } from 'esbuild';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const [name, ...rest] = process.argv.slice(2);
if (!name) {
  console.error('Usage: node sim/run.mjs <simulation> [options]   e.g. discard, afflictions');
  process.exit(1);
}
const outfile = join(root, '.balance', `${name}.mjs`);

await build({
  entryPoints: [join(root, 'sim', `${name}.ts`)],
  outfile,
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node20',
  logLevel: 'warning',
});

const run = spawnSync(process.execPath, [outfile, ...rest], { stdio: 'inherit' });
process.exit(run.status ?? 1);
