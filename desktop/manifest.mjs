// Lists the web build for the desktop apps, which update themselves from it. Runs after vite build.
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import updates from './update.cjs';
import game from '../package.json' with { type: 'json' };

const dist = join(import.meta.dirname, '../dist');
// Keep the font authors' copyright and license notices with every distributed build.
const notices = Object.keys(game.dependencies).filter(name => name.startsWith('@fontsource/')).sort()
  .map(name => name + '\n' + readFileSync(join(dist, '../node_modules', name, 'LICENSE'), 'utf8'));
writeFileSync(join(dist, 'font-licenses.txt'), notices.join('\n\n'));
// Pages the apps never open.
const skipped = /^(press\/|press\.html$|bible\.html$|update\.json$)/;
const names = readdirSync(dist, { recursive: true, withFileTypes: true })
  .filter(entry => entry.isFile())
  .map(entry => join(entry.parentPath, entry.name).slice(dist.length + 1).replaceAll('\\', '/'))
  .filter(name => !skipped.test(name)).sort();

// The commit's time orders versions, so every build of one commit agrees and none replaces a newer one.
let built;
try {
  built = Number(execFileSync('git', ['show', '-s', '--format=%ct', 'HEAD'], { cwd: dist, encoding: 'utf8' }));
} catch {
  built = Math.floor(Date.now() / 1000);
}
// Stamp the running game itself before hashing. Even older apps can show its build in Settings.
for (const name of ['index.html', 'engraved.html', 'painted.html']) {
  const file = join(dist, name);
  const html = readFileSync(file, 'utf8').replace(/<meta name="ninefold-build" content="\d+">/, '');
  writeFileSync(file, html.replace('</head>', `<meta name="ninefold-build" content="${built}"></head>`));
}
const manifest = {
  shell: updates.SHELL, built,
  files: Object.fromEntries(names.map(name => [name, updates.digest(readFileSync(join(dist, name)))])),
};
if (!updates.validManifest(manifest)) throw Error('The desktop apps could not read this build: check its file names');
writeFileSync(join(dist, updates.MANIFEST), JSON.stringify(manifest));
