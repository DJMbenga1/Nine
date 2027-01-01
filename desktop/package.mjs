import { steamManifest } from './steam-release.mjs';
import { packager } from '@electron/packager';
import { cp, mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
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
  for (const file of ['main.cjs', 'preload.cjs', 'store.cjs', 'assets.cjs', 'steam.cjs', 'update.cjs']) {
    await cp(join(here, file), join(dir, file));
  }
  // Steam's library for this system, and nothing for the others.
  const native = { win32: 'win64', darwin: 'osx', linux: 'linux64' }[platform];
  const steam = 'node_modules/steamworks.js';
  await mkdir(join(dir, steam), { recursive: true });
  for (const file of ['package.json', 'index.js', 'LICENSE', `dist/${native}`]) {
    await cp(join(here, steam, file), join(dir, steam, file), { recursive: true, filter: path => !path.endsWith('.lib') });
  }
  // An app ID in the environment must never turn a public download into a Steam build.
  const candidate = process.env.NINEFOLD_STEAM === 'true' ? steamManifest(process.env) : null;
  if (candidate && platform === 'darwin' && (!process.env.MAC_SIGN_IDENTITY || arch !== 'universal')) {
    throw Error('Steam requires a signed universal Mac app');
  }
  // With a Developer ID in the keychain a Mac build is signed for release, and with an Apple ID notarized.
  const { MAC_SIGN_IDENTITY: identity, APPLE_ID: appleId, APPLE_APP_PASSWORD: appleIdPassword, APPLE_TEAM_ID: teamId } = process.env;
  const release = platform === 'darwin' && !!identity;
  if (release && !(appleId && appleIdPassword && teamId)) throw Error('A signed Mac build also needs APPLE_ID, APPLE_APP_PASSWORD and APPLE_TEAM_ID');
  const manifest = { name: game.name, productName: 'Ninefold', version: game.version, main: 'main.cjs', ...candidate };
  await writeFile(join(dir, 'package.json'), JSON.stringify(manifest));
  const [output] = await packager({
    dir, name: manifest.productName, platform, arch, appBundleId: 'com.djmbenga1.ninefold',
    electronVersion: desktop.devDependencies.electron, download: { checksums },
    out: join(here, 'out'), asar: { unpackDir: `${steam}/dist` }, overwrite: true, prune: false,
    // Both Mac halves carry both of Steam's libraries, so the universal build finds them the same.
    osxUniversal: { x64ArchFiles: '**/steamworks.js/dist/**' },
    ...(release ? {
      osxSign: { identity, optionsForFile: () => ({ hardenedRuntime: true, entitlements: join(here, 'entitlements.plist') }) },
      osxNotarize: { appleId, appleIdPassword, teamId },
    } : {}),
  });
  if (!output) throw Error('Unsupported platform or architecture');
  if (platform === 'darwin' && process.platform === 'darwin' && !release) {
    // Ad hoc, for testing only: enough to open here, not for a download or for Steam.
    execFileSync('codesign', ['--force', '--deep', '--sign', '-', join(output, 'Ninefold.app')]);
  }
  console.log(output);
} finally {
  await rm(dir, { recursive: true, force: true });
}
