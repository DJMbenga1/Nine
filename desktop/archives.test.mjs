import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createPackage } from '@electron/asar';
import { steamManifest, verifyArchives } from './steam-release.mjs';

test('the uploader reads both staged app.asar files and refuses a stale revision', async t => {
  const env = { STEAM_APP_ID: '1000', STEAM_DEPOT_WINDOWS: '1001', STEAM_DEPOT_MAC: '1002', NINEFOLD_SHA: 'b'.repeat(40) };
  const root = await mkdtemp(join(tmpdir(), 'ninefold-depots-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const source = join(root, 'app');
  await mkdir(source);
  const manifest = { name: 'ninefold', version: '1.0.0', ...steamManifest(env) };
  await writeFile(join(source, 'package.json'), JSON.stringify(manifest));
  for (const destination of ['windows/resources', 'mac/Ninefold.app/Contents/Resources']) {
    const dir = join(root, destination);
    await mkdir(dir, { recursive: true });
    await createPackage(source, join(dir, 'app.asar'));
  }
  await verifyArchives(env, root);
  await assert.rejects(verifyArchives({ ...env, NINEFOLD_SHA: 'c'.repeat(40) }, root), /does not match/);
});
