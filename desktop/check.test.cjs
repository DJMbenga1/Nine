const { test } = require('node:test');
const assert = require('node:assert/strict');
const { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } = require('node:fs');
const { tmpdir } = require('node:os');
const path = require('node:path');
const { createStore } = require('./store.cjs');
const { gamePage, assetPath } = require('./assets.cjs');
const { connect } = require('./steam.cjs');

test('saves survive restart, interrupted replacement and intentional deletion', t => {
  const dir = mkdtempSync(path.join(tmpdir(), 'ninefold-store-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const key = 'ninefold-attempt-standard';
  const store = createStore(dir);
  assert.equal(store('get', key), null);
  store('set', key, 'first');
  store('set', key, 'second');
  writeFileSync(path.join(dir, key + '.save.tmp'), 'partial');
  const reopened = createStore(dir);
  assert.equal(reopened('get', key), 'second');
  reopened('remove', key);
  assert.equal(store('get', key), null);
  for (const unsafe of ['../secret', 'ninefold-../secret', 'ninefold-a\\b', 'ninefold-x:y', 'settings']) {
    assert.throws(() => store('set', unsafe, 'x'));
  }
});

test('only game pages may navigate and assets cannot escape dist', () => {
  assert.ok(gamePage('ninefold://game/painted.html?debug'));
  assert.ok(!gamePage('ninefold://game/press.html'));
  assert.equal(assetPath('dist', 'ninefold://game/music/study.mp3'), path.join('dist', 'music', 'study.mp3'));
  for (const url of ['file:///a', 'https://game/index.html', 'ninefold://other/a',
    'ninefold://game/..%2Fmain.cjs', 'ninefold://game/C%3A%5Csecret']) {
    assert.equal(assetPath('dist', url), null);
  }
});

const { scheduleUpdates, createUpdates, digest, validManifest, SHELL } = require('./update.cjs');

/** An app that shipped with version 1, and a site that can publish others. */
function setup(t) {
  const dir = mkdtempSync(path.join(tmpdir(), 'ninefold-update-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const root = path.join(dir, 'dist');
  const version = (built, files, shell = SHELL) => ({
    files, manifest: { shell, built, files: Object.fromEntries(Object.entries(files).map(([name, text]) => [name, digest(text)])) },
  });
  const first = version(1, { 'index.html': 'one', 'music/study.mp3': 'song' });
  mkdirSync(path.join(root, 'music'), { recursive: true });
  for (const [name, text] of Object.entries(first.files)) writeFileSync(path.join(root, name), text);
  writeFileSync(path.join(root, 'update.json'), JSON.stringify(first.manifest));
  const site = { live: first, asked: [] };
  const fetch = async url => {
    const name = new URL(url).pathname.slice(1);
    site.asked.push(name);
    const body = name === 'update.json' ? JSON.stringify(site.live.manifest) : site.live.files[name];
    return new Response(body ?? null, { status: body === undefined ? 404 : 200 });
  };
  const directory = path.join(dir, 'updates');
  return { site, version, directory,
    launch: (options = {}) => createUpdates({ root, directory, fetch, site: 'https://test/', ...options }),
    steam: () => createUpdates({ root, directory, fetch, site: 'https://test/', enabled: false }) };
}
const text = (updates, name) => readFileSync(updates.file(name), 'utf8');

test('an update fetches only what changed and opens on the next launch', async t => {
  const { site, version, launch } = setup(t);
  const app = launch();
  assert.equal(app.choose(), null);
  assert.equal(await app.check(), 'current');
  site.live = version(2, { 'index.html': 'two', 'assets/new.js': 'code', 'music/study.mp3': 'song' });
  site.asked = [];
  assert.equal(await app.check(), 'ready');
  assert.deepEqual(site.asked, ['update.json', 'index.html', 'assets/new.js']);
  assert.equal(text(app, 'index.html'), 'one');
  const next = launch();
  assert.equal(next.choose().built, 2);
  next.confirm();
  assert.equal(text(next, 'index.html'), 'two');
  assert.equal(text(next, 'assets/new.js'), 'code');
  assert.match(next.file('assets/new.js'), /\.js$/);
  assert.equal(text(next, 'music/study.mp3'), 'song');
  assert.equal(next.file('gone.js'), null);
  // An older publication never replaces a newer one.
  site.live = version(1, { 'index.html': 'one' });
  assert.equal(await next.check(), 'current');
});

test('a stalled body times out once and the next check can recover', async t => {
  const { launch, version } = setup(t);
  const next = version(2, { 'index.html': 'two' });
  let calls = 0;
  const app = launch({ timeoutMs: 80, fetch: async (url, { signal }) => {
    calls++;
    if (calls === 1) return {
      ok: true,
      arrayBuffer: () => new Promise((_, reject) => signal.addEventListener('abort', () => reject(Error('aborted')))),
    };
    return new Response(url.includes('update.json') ? JSON.stringify(next.manifest) : 'two');
  } });
  const stalled = app.check();
  assert.equal(stalled, app.check());
  await assert.rejects(stalled, /aborted/);
  assert.equal(calls, 1);
  assert.equal(await app.check(), 'ready');
  assert.equal(app.choose().built, 2);
  assert.equal(text(app, 'index.html'), 'two');
});

test('unrelated folders do not spoil an update after verification', async t => {
  const { launch, site, version, directory } = setup(t);
  const keep = path.join(directory, 'files', 'other');
  mkdirSync(keep, { recursive: true });
  writeFileSync(path.join(keep, 'note'), 'keep');
  site.live = version(2, { 'index.html': 'two' });
  assert.equal(await launch().check(), 'ready');
  assert.equal(readFileSync(path.join(keep, 'note'), 'utf8'), 'keep');
  assert.equal(launch().choose().built, 2);
});

test('a stale publication cannot replace a newer staged download', async t => {
  const { site, version, launch } = setup(t);
  const app = launch();
  site.live = version(4, { 'index.html': 'four' });
  assert.equal(await app.check(), 'ready');
  site.live = version(3, { 'index.html': 'three' });
  site.asked = [];
  assert.equal(await app.check(), 'ready');
  assert.deepEqual(site.asked, ['update.json']);
  const next = launch();
  assert.equal(next.choose().built, 4);
  assert.equal(text(next, 'index.html'), 'four');
  assert.equal(await next.check(), 'current');
});

test('a failed status write cannot prevent fallback or close a working update', async t => {
  const { site, version, directory, launch } = setup(t);
  site.live = version(2, { 'index.html': 'two' });
  await launch().check();
  const app = launch();
  assert.equal(app.choose().built, 2);
  mkdirSync(path.join(directory, 'state.json.tmp'));
  const warn = t.mock.method(console, 'warn', () => {});
  app.confirm();
  assert.equal(text(app, 'index.html'), 'two');
  app.reject();
  assert.equal(text(app, 'index.html'), 'one');
  assert.equal(warn.mock.callCount(), 2);
});

test('a mismatched, missing or damaged file is never opened', async t => {
  const { site, version, directory, launch } = setup(t);
  site.live = version(2, { 'index.html': 'two' });
  site.live.files['index.html'] = 'not what the list says';
  await assert.rejects(launch().check(), /does not match/);
  assert.equal(launch().choose(), null);
  delete site.live.files['index.html'];
  await assert.rejects(launch().check(), /404/);
  site.live.files['index.html'] = 'two';
  assert.equal(await launch().check(), 'ready');
  const [file] = readdirSync(path.join(directory, 'files'));
  writeFileSync(path.join(directory, 'files', file), 'damaged');
  const app = launch();
  assert.equal(app.choose(), null);
  assert.equal(text(app, 'index.html'), 'one');
  // The next check repairs it.
  assert.equal(await app.check(), 'ready');
  assert.equal(launch().choose().built, 2);
});

test('an update that does not start is dropped until a newer one', async t => {
  const { site, version, launch } = setup(t);
  site.live = version(2, { 'index.html': 'broken' });
  await launch().check();
  const app = launch();
  assert.equal(app.choose().built, 2);
  app.reject();
  assert.equal(text(app, 'index.html'), 'one');
  assert.equal(await app.check(), 'rejected');
  assert.equal(launch().choose(), null);
  site.live = version(3, { 'index.html': 'mended' });
  assert.equal(await app.check(), 'ready');
  // Two launches that never finish, as when the whole app dies, count as a failure too.
  assert.equal(launch().choose().built, 3);
  assert.equal(launch().choose().built, 3);
  assert.equal(launch().choose(), null);
});

test('Steam keeps its own copy up to date', async t => {
  const { site, version, launch, steam } = setup(t);
  site.live = version(2, { 'index.html': 'two' });
  // Fetched by a copy from elsewhere, which shares this folder.
  assert.equal(await launch().check(), 'ready');
  site.asked = [];
  const app = steam();
  assert.equal(app.choose(), null);
  assert.equal(await app.check(), 'current');
  assert.equal(text(app, 'index.html'), 'one');
  assert.deepEqual(site.asked, []);
});

test('a game that needs a newer app, or an unsafe list, is refused', async t => {
  const { site, version, launch } = setup(t);
  site.live = version(2, { 'index.html': 'two' }, SHELL + 1);
  assert.equal(await launch().check(), 'app');
  assert.equal(launch().choose(), null);
  for (const name of ['../main.cjs', 'a/../../b', 'C:\\x', '/etc/x', '.hidden']) {
    assert.ok(!validManifest(version(2, { 'index.html': 'x', [name]: 'y' }).manifest), name);
  }
  site.live = version(2, { 'index.html': 'two', '../main.cjs': 'bad' });
  await assert.rejects(launch().check(), /Unreadable/);
});

test('Steam is optional, and is told each achievement once', () => {
  const quiet = console.warn;
  console.warn = () => {};
  try {
    assert.equal(connect(undefined, () => assert.fail('No app id, so nothing to load')), null);
    assert.equal(connect(480, () => ({ init() { throw Error('Steam is closed'); } })), null);
    const calls = [];
    const steam = connect(480, () => ({ init: () => ({
      utils: { isSteamRunningOnSteamDeck: () => true },
      achievement: { isActivated: id => id === 'HELD', activate: id => { calls.push(id); return id !== 'OFFLINE'; } },
    }) }));
    assert.equal(steam.onDeck, true);
    for (let i = 0; i < 2; i++) steam.achieve(['NEW', 'HELD', 'OFFLINE', '../x', 7]);
    steam.achieve('NEW');
    assert.deepEqual(calls, ['NEW', 'OFFLINE', 'OFFLINE']);
  } finally { console.warn = quiet; }
});

test('uploads go to a private branch only', async () => {
  const { appBuild } = await import('./steam-build.mjs');
  const script = appBuild({ STEAM_APP_ID: '1000', STEAM_DEPOT_WINDOWS: '1001', STEAM_DEPOT_MAC: '1009', STEAM_DESCRIPTION: 'v1 "x"' }, '/in', '/out');
  for (const part of ['"AppID" "1000"', '"1001"', '"1009"', '"SetLive" "playtest"', '"Desc" "v1  x "']) assert.ok(script.includes(part), part);
  for (const env of [{}, { STEAM_APP_ID: 'x' }, { STEAM_APP_ID: '1', STEAM_BRANCH: 'default' }, { STEAM_APP_ID: '1', STEAM_BRANCH: 'a" "b' }]) {
    assert.throws(() => appBuild({ STEAM_DEPOT_WINDOWS: '1001', STEAM_DEPOT_MAC: '1002', ...env }, '/in', '/out'));
  }
});

test('failed checks back off, cap at half an hour, then return to six hours after success', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  t.mock.method(console, 'warn', () => {});
  const states = [];
  let calls = 0;
  const manager = scheduleUpdates({ availability: 'idle', async check() {
    if (++calls <= 5) throw Error('offline');
    return 'current';
  } }, state => states.push(state));
  await manager.check();
  for (const minutes of [1, 5, 15, 30, 30, 360]) {
    const before = calls;
    t.mock.timers.tick(minutes * 60_000 - 1);
    assert.equal(calls, before);
    t.mock.timers.tick(1);
    await Promise.resolve();
    assert.equal(calls, before + 1);
  }
  assert.equal(manager.status, 'current');
  assert.equal(states.filter(state => state === 'retrying').length, 5);
});

test('manual checks share one download, cancel pending retries and keep a verified update ready', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  t.mock.method(console, 'warn', () => {});
  const { site, version, launch } = setup(t);
  const app = launch();
  site.live = version(2, { 'index.html': 'two' });
  site.live.files['index.html'] = 'partly published';
  const states = [];
  const manager = scheduleUpdates(app, state => states.push(state));
  await Promise.all([manager.check(), manager.check()]);
  assert.equal(site.asked.length, 2);
  assert.equal(manager.status, 'retrying');
  site.live.files['index.html'] = 'two';
  await manager.check();
  assert.deepEqual(states, ['checking', 'retrying', 'checking', 'ready']);
  t.mock.timers.tick(60_000);
  assert.equal(site.asked.length, 4);
  site.live.manifest = null;
  await manager.check();
  assert.equal(manager.status, 'ready');
  assert.equal(launch().choose().built, 2);
});

test('Steam and missing bundled manifests do not claim a successful check or schedule downloads', async t => {
  const { site, steam, launch } = setup(t);
  const manager = scheduleUpdates(steam(), assert.fail);
  await manager.check();
  assert.equal(manager.status, 'steam');
  const missing = scheduleUpdates(launch({ root: 'missing' }), assert.fail);
  await missing.check();
  assert.equal(missing.status, 'unavailable');
  assert.deepEqual(site.asked, []);
});

test('profile recovery copies stay outside the Auto-Cloud save pattern', t => {
  const dir = mkdtempSync(path.join(tmpdir(), 'ninefold-recovery-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const store = createStore(dir);
  store('set', 'ninefold-profile', 'primary');
  for (const suffix of ['latest', 'previous', 'damaged-123']) {
    const key = 'ninefold-recovery-' + suffix;
    store('set', key, suffix);
    assert.equal(store('get', key), suffix);
  }
  assert.deepEqual(readdirSync(dir).filter(name => name.endsWith('.save')), ['ninefold-profile.save']);
});

test('the renderer can start even when the save folder is inaccessible', t => {
  const dir = mkdtempSync(path.join(tmpdir(), 'ninefold-blocked-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const file = path.join(dir, 'file');
  writeFileSync(file, 'original');
  const blocked = createStore(file);
  assert.throws(() => blocked('get', 'ninefold-profile'));
  assert.throws(() => blocked('set', 'ninefold-profile', 'new'));
  assert.equal(readFileSync(file, 'utf8'), 'original');
});

test('a Steam account only sees its own saves and local recovery data', t => {
  const { saveDirectory } = require('./store.cjs');
  const dir = mkdtempSync(path.join(tmpdir(), 'ninefold-accounts-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const login = id => connect(123, () => ({ init: () => ({ localplayer: { getSteamId: () => ({ steamId64: id }) } }) }));
  const user = id => createStore(saveDirectory(dir, 123, login(id)));
  const a = 76561198000000001n, b = a + 1n;
  for (const key of ['ninefold-profile', 'ninefold-attempt-standard', 'ninefold-recovery-latest']) {
    user(a)('set', key, 'A');
    assert.equal(user(b)('get', key), null);
    user(b)('set', key, 'B');
    assert.equal(user(a)('get', key), 'A');
    assert.equal(createStore(saveDirectory(dir))('get', key), null);
  }
  for (const invalid of [null, login(0n), { account: '../saves' }]) {
    assert.throws(() => saveDirectory(dir, 123, invalid));
  }
});

test('Steam preflight requires both depot IDs and rejects stale and mismatched packages', async () => {
  const { steamManifest, verifyRelease } = await import('./steam-release.mjs');
  const env = { STEAM_APP_ID: '1000', STEAM_DEPOT_WINDOWS: '1001', STEAM_DEPOT_MAC: '1002', NINEFOLD_SHA: 'a'.repeat(40) };
  const good = { name: 'ninefold', version: '1.0.0', ...steamManifest(env) };
  verifyRelease(env, good, good);
  for (const change of [{ STEAM_APP_ID: '' }, { STEAM_DEPOT_WINDOWS: undefined }, { STEAM_DEPOT_MAC: '1001' },
    { STEAM_APP_ID: '4294967296' }, { NINEFOLD_SHA: 'abc' }]) {
    assert.throws(() => steamManifest({ ...env, ...change }));
  }
  for (const change of [{ steamAppId: undefined }, { steamAppId: 42 }, { revision: 'b'.repeat(40) }, { steamDepots: {} }]) {
    assert.throws(() => verifyRelease(env, good, { ...good, ...change }));
    assert.throws(() => verifyRelease(env, { ...good, ...change }, good));
  }
  assert.throws(() => verifyRelease(env, good, { ...good, version: '1.0.1' }));
});
