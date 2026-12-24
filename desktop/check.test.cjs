const { test } = require('node:test');
const assert = require('node:assert/strict');
const { mkdtempSync, rmSync, writeFileSync } = require('node:fs');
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
  const script = appBuild({ STEAM_APP_ID: '1000', STEAM_DEPOT_MAC: '1009', STEAM_DESCRIPTION: 'v1 "x"' }, '/in', '/out');
  for (const part of ['"AppID" "1000"', '"1001"', '"1009"', '"SetLive" "playtest"', '"Desc" "v1  x "']) assert.ok(script.includes(part), part);
  for (const env of [{}, { STEAM_APP_ID: 'x' }, { STEAM_APP_ID: '1', STEAM_BRANCH: 'default' }, { STEAM_APP_ID: '1', STEAM_BRANCH: 'a" "b' }]) {
    assert.throws(() => appBuild(env, '/in', '/out'));
  }
});
