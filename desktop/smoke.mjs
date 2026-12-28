// Launches a packaged app and checks the game, its saves and an update from a site on this machine:
// node desktop/smoke.mjs <executable> [arguments]
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { join } from 'node:path';
import updates from './update.cjs';

const [app, ...args] = process.argv.slice(2);
const dist = join(import.meta.dirname, '../dist');
// The same game a second newer, with one page changed.
const manifest = JSON.parse(readFileSync(join(dist, updates.MANIFEST), 'utf8'));
const page = readFileSync(join(dist, 'index.html'), 'utf8')
  .replace(`name="ninefold-build" content="${manifest.built}"`, `name="ninefold-build" content="${manifest.built + 1}"`);
manifest.built += 1;
manifest.files['index.html'] = updates.digest(page);
const published = { '/index.html': page, ['/' + updates.MANIFEST]: JSON.stringify(manifest) };

const server = createServer((request, response) => {
  const body = published[new URL(request.url, 'http://site').pathname];
  // Anything else is unchanged, so the app must not ask for it.
  response.writeHead(body === undefined ? 404 : 200).end(body);
}).listen(0, '127.0.0.1', () => {
  const site = `http://127.0.0.1:${server.address().port}/`;
  spawn(app, [...args, '--ninefold-smoke'], { stdio: 'inherit', env: { ...process.env, NINEFOLD_UPDATE_SITE: site } })
    .on('error', error => { console.error(error); process.exit(1); })
    .on('exit', code => process.exit(code ?? 1));
});
