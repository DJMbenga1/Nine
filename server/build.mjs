import { build } from 'esbuild';
await build({entryPoints:['src/replay.ts'], bundle:true, platform:'node', format:'esm',
  target:'node24', outfile:'.balance/verifier.mjs'});
await build({entryPoints:['server/catalog.ts'], bundle:true, platform:'node', format:'esm',
  target:'node24', outfile:'.balance/catalog.mjs'});
