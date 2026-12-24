const { app, BrowserWindow, ipcMain, Menu, net, protocol, session } = require('electron');
const { mkdtempSync, readFileSync, writeFileSync } = require('node:fs');
const { tmpdir } = require('node:os');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { assetPath, gamePage } = require('./assets.cjs');
const { createStore } = require('./store.cjs');
const { connect } = require('./steam.cjs');

const smoke = process.argv.includes('--ninefold-smoke');
const root = path.join(__dirname, app.isPackaged ? 'dist' : '../dist');
app.setName('Ninefold');
app.setPath('userData', smoke ? mkdtempSync(path.join(tmpdir(), 'ninefold-test-'))
  : path.join(app.getPath('appData'), 'Ninefold'));
// The packaged build carries its Steam app id; from the repository STEAM_APP_ID can lend one.
const appId = Number(app.isPackaged ? require('./package.json').steamAppId : process.env.STEAM_APP_ID);
// The testing switches stay out of every packaged build, and out of the smoke test that checks for that.
const dev = !app.isPackaged && !smoke;
const first = app.requestSingleInstanceLock();
const steam = first && !smoke ? connect(appId) : null;
steam?.overlay();

const windowFile = path.join(app.getPath('userData'), 'window.json');
function wantsFullscreen() {
  if (smoke) return false;
  try { return JSON.parse(readFileSync(windowFile, 'utf8')).fullscreen === true; }
  // Never chosen: a Deck, or Steam's Big Picture, has no desktop to show a window on.
  catch { return !!steam?.onDeck || process.env.SteamDeck === '1' || process.env.SteamTenfoot === '1'; }
}
function setFullscreen(on) {
  win.setFullScreen(on);
  try { writeFileSync(windowFile, JSON.stringify({ fullscreen: on })); } catch (error) { console.error(error); }
}

protocol.registerSchemesAsPrivileged([{
  scheme: 'ninefold',
  privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true },
}]);

let win;
async function openGame() {
  win = new BrowserWindow({
    width: 1440, height: 900, minWidth: 800, minHeight: 560,
    title: 'Ninefold', backgroundColor: '#17120d', autoHideMenuBar: true,
    show: !smoke, fullscreen: wantsFullscreen(),
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      sandbox: true, contextIsolation: true, nodeIntegration: false, spellcheck: false,
      devTools: dev, additionalArguments: dev ? ['--ninefold-dev'] : [],
    },
  });
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (event, url) => {
    if (!gamePage(url)) event.preventDefault();
  });
  win.on('closed', () => { win = null; });
  await win.loadURL('ninefold://game/index.html' + (smoke ? '?debug&found' : ''));
  if (smoke) {
    // The native library has to be in the package and load, even with no Steam to talk to.
    if (typeof require('steamworks.js').init !== 'function') throw Error('No Steam library');
    await win.webContents.executeJavaScript(`(async () => {
      // Leave the opening film as a player would.
      const screen = document.querySelector('#app');
      for (let i = 0; screen.inert && i < 100; i++) {
        await new Promise(done => setTimeout(done, 100));
        dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
      }
      dispatchEvent(new KeyboardEvent('keydown', { key: '\`', code: 'Backquote' }));
      if (window.__ninefold || !document.querySelector('#debug').hidden) throw Error('Testing switches are on');
      ninefoldDesktop.achieve(['MEASURE_VI']);
      if (ninefoldDesktop.isFullscreen()) throw Error('Unexpected fullscreen');
      if (!(await (await fetch('music/CREDITS.txt')).text()).includes('Attribution 3.0')) throw Error('No music credits');
      if (!document.querySelector('#screen button')) throw Error('Game did not render');
      if (!(await fetch('music/study.mp3', {method: 'HEAD'})).ok) throw Error('No music');
      if (!(await fetch('prelude-engraved.webm', {headers:{Range:'bytes=0-31'}})).ok) throw Error('No film');
      document.querySelector('[data-act=new-run]').click();
      document.querySelector('[data-act=first-lesson]').click();
      if (!ninefoldStorage.getItem('ninefold-attempt-standard')) throw Error('Lesson save failed');
    })()`);
    await win.loadURL('ninefold://game/painted.html');
    if (!await win.webContents.executeJavaScript(
      "!!document.querySelector('[data-act=continue-attempt]')"
    )) throw Error('Painted edition or shared save failed');
    console.log('Ninefold desktop smoke test passed');
    app.exit(0);
  }
}

async function start() {
  if (smoke) setTimeout(() => app.exit(1), 60000);
  const store = createStore(path.join(app.getPath('userData'), 'saves'));
  const answer = (channel, act) => ipcMain.on(channel, (event, ...args) => {
    try {
      if (event.sender !== win?.webContents || event.senderFrame !== event.sender.mainFrame ||
          !gamePage(event.senderFrame.url)) throw Error('Unexpected request');
      event.returnValue = { ok: true, data: act(...args) };
    } catch (error) {
      console.error(error);
      event.returnValue = { ok: false };
    }
  });
  answer('ninefold:storage', store);
  answer('ninefold:desktop', (what, value) => {
    switch (what) {
      case 'achieve': steam?.achieve(value); return null;
      case 'isFullscreen': return win.isFullScreen();
      case 'setFullscreen': setFullscreen(value === true); return null;
      // Answered first: the page is still waiting on this.
      case 'quit': setImmediate(() => app.quit()); return null;
      default: throw Error('Unknown request');
    }
  });
  session.defaultSession.setPermissionRequestHandler((_contents, _permission, reply) => reply(false));
  protocol.handle('ninefold', request => {
    const file = assetPath(root, request.url);
    if (!file || !['GET', 'HEAD'].includes(request.method)) return new Response(null, { status: 403 });
    // Preserve media byte ranges and music availability checks without an HTTP server.
    return net.fetch(pathToFileURL(file).href, { method: request.method, headers: request.headers });
  });
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    ...(process.platform === 'darwin' ? [{ role: 'appMenu' }] : []),
    { label: 'Game', submenu: [
      { label: 'Full Screen', accelerator: process.platform === 'darwin' ? 'Ctrl+Cmd+F' : 'F11',
        click: () => { if (win) setFullscreen(!win.isFullScreen()); } },
      { role: 'quit' },
    ] },
    { role: 'editMenu' },
  ]));
  await openGame();
  app.on('activate', () => { if (!win) openGame().catch(fail); });
}

function fail(error) {
  console.error(error);
  app.exit(1);
}

if (!first) app.quit();
else {
  app.on('second-instance', () => {
    if (win?.isMinimized()) win.restore();
    win?.focus();
  });
  app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
  app.whenReady().then(start).catch(fail);
}
