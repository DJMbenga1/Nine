// Bundle the same game rules for both headless commands, outside the playable build.
import { build } from 'esbuild';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { join } from 'node:path';

const root = fileURLToPath(new URL('../../../', import.meta.url));
const outfile = join(root, '.balance', 'solver.mjs');
await build({
  entryPoints: [join(root, 'scripts/balance/solver/search.ts')],
  outfile,
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node20',
});
export const url = pathToFileURL(outfile).href;
export const engine = await import(url);
