import { packager } from '@electron/packager';
import { cp, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import game from '../package.json' with { type: 'json' };
import desktop from './package.json' with { type: 'json' };
import checksums from 'electron/checksums.json' with { type: 'json' };

const [platform = process.platform, arch = process.arch] = process.argv.slice(2);
const here = import.meta.dirname;
const dir = await mkdtemp(join(tmpdir(), 'ninefold-stage-'));
try {
  // Only the web build and the runtime files belong in the app.
  await cp(join(here, '../dist'), join(dir, 'dist'), { recursive: true });
  for (const file of ['main.cjs', 'preload.cjs', 'store.cjs', 'assets.cjs', 'update.cjs']) {
    await cp(join(here, file), join(dir, file));
  }
  const manifest = { name: game.name, productName: 'Ninefold', version: game.version, main: 'main.cjs' };
  await writeFile(join(dir, 'package.json'), JSON.stringify(manifest));
  const [output] = await packager({
    dir, name: manifest.productName, platform, arch, appBundleId: 'com.djmbenga1.ninefold',
    electronVersion: desktop.devDependencies.electron, download: { checksums },
    out: join(here, 'out'), asar: true, overwrite: true, prune: false,
  });
  if (!output) throw Error('Unsupported platform or architecture');
  if (platform === 'darwin' && process.platform === 'darwin') {
    // Ad hoc signing for local testing only. Developer ID and notarization come later.
    execFileSync('codesign', ['--force', '--deep', '--sign', '-', join(output, 'Ninefold.app')]);
  }
  console.log(output);
} finally {
  await rm(dir, { recursive: true, force: true });
}
