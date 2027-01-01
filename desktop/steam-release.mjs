// Kept separate from the packager so the upload job can inspect both staged
// apps on Linux, including the actual manifests inside the Electron archives.
import { join } from 'node:path';

function id(value, key) {
  if (!/^[1-9]\d{0,9}$/.test(String(value)) || Number(value) > 0xffffffff) {
    throw Error(`${key} must be a positive Steam ID`);
  }
  return Number(value);
}

export function steamIds(env) {
  const app = id(env.STEAM_APP_ID, 'STEAM_APP_ID');
  const windows = id(env.STEAM_DEPOT_WINDOWS, 'STEAM_DEPOT_WINDOWS');
  const mac = id(env.STEAM_DEPOT_MAC, 'STEAM_DEPOT_MAC');
  if (windows === mac) throw Error('Windows and Mac must have distinct depot IDs');
  return { app, windows, mac };
}

export function steamManifest(env) {
  const { app, windows, mac } = steamIds(env);
  const sha = env.NINEFOLD_SHA;
  if (!/^[a-f0-9]{40}$/.test(sha ?? '')) throw Error('A full NINEFOLD_SHA is required');
  return { steamAppId: app, steamDepots: { windows, mac }, revision: sha };
}

export function verifyRelease(env, windows, mac) {
  const expected = steamManifest(env);
  for (const [name, packaged] of [['Windows', windows], ['Mac', mac]]) {
    if (!packaged || packaged.steamAppId !== expected.steamAppId ||
        packaged.steamDepots?.windows !== expected.steamDepots.windows ||
        packaged.steamDepots?.mac !== expected.steamDepots.mac ||
        packaged.revision !== expected.revision || packaged.name !== 'ninefold' ||
        !packaged.version || packaged.version !== windows.version) {
      throw Error(`${name} package does not match the requested Steam release. Rebuild both depots.`);
    }
  }
}

export async function verifyArchives(env, root) {
  const { extractFile } = await import('@electron/asar');
  const read = dir => JSON.parse(extractFile(join(root, dir, 'app.asar'), 'package.json').toString('utf8'));
  verifyRelease(env, read('windows/resources'), read('mac/Ninefold.app/Contents/Resources'));
}

if (process.argv[1] === import.meta.filename) {
  if (process.argv[2] === '--preflight') steamManifest(process.env);
  else await verifyArchives(process.env, process.argv[2]);
}
