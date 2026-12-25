/**
 * Writes the SteamPipe script for one upload:
 *   node desktop/steam-build.mjs <content folder> <output folder>
 * STEAM_APP_ID names the app, STEAM_DEPOT_WINDOWS and STEAM_DEPOT_MAC its depots (by default the app id
 * plus one and plus two), and STEAM_BRANCH the private branch that gets the build.
 */
import { mkdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';

const id = (value, name) => {
  if (!/^[1-9]\d{0,9}$/.test(String(value))) throw Error(`${name} must be a Steam id`);
  return String(value);
};

export function appBuild(env, content, output) {
  const app = id(env.STEAM_APP_ID, 'STEAM_APP_ID');
  const windows = id(env.STEAM_DEPOT_WINDOWS || Number(app) + 1, 'STEAM_DEPOT_WINDOWS');
  const mac = id(env.STEAM_DEPOT_MAC || Number(app) + 2, 'STEAM_DEPOT_MAC');
  const branch = env.STEAM_BRANCH || 'playtest';
  // The public branch is set live by hand in Steamworks, never from here.
  if (!/^[a-z0-9_-]{1,40}$/.test(branch) || ['default', 'public'].includes(branch)) throw Error('Choose a private Steam branch');
  const description = (env.STEAM_DESCRIPTION || 'Ninefold').replace(/[^\w .-]/g, ' ').slice(0, 120);
  const depot = (number, folder) => `    "${number}"
    {
      "FileMapping" { "LocalPath" "${folder}/*" "DepotPath" "." "recursive" "1" }
    }`;
  return `"AppBuild"
{
  "AppID" "${app}"
  "Desc" "${description}"
  "SetLive" "${branch}"
  "ContentRoot" "${content}"
  "BuildOutput" "${output}"
  "Depots"
  {
${depot(windows, 'windows')}
${depot(mac, 'mac')}
  }
}
`;
}

if (process.argv[1] === import.meta.filename) {
  const [content, output] = process.argv.slice(2).map(path => resolve(path));
  if (!output) throw Error('Give a content folder and an output folder');
  await mkdir(output, { recursive: true });
  await writeFile(join(output, 'app_build.vdf'), appBuild(process.env, content, output));
  console.log(join(output, 'app_build.vdf'));
}
