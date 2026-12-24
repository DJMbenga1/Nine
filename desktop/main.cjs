const { app, BrowserWindow, dialog, ipcMain, Menu, net, protocol, session } = require('electron');
const { mkdtempSync } = require('node:fs');
const { tmpdir } = require('node:os');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { assetName, gamePage } = require('./assets.cjs');
const { createStore } = require('./store.cjs');
const { createUpdates } = require('./update.cjs');

const smoke = process.argv.includes('--ninefold-smoke');
const root = path.join(__dirname, app.isPackaged ? 'dist' : '../dist');
app.setName('Ninefold');
app.setPath('userData', smoke ? mkdtempSync(path.join(tmpdir(), 'ninefold-test-'))
  : path.join(app.getPath('appData'), 'Ninefold'));
protocol.registerSchemesAsPrivileged([{
  scheme: 'ninefold',
  privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true },
}]);

const updates = createUpdates({
  root, directory: path.join(app.getPath('userData'), 'updates'), fetch: (...args) => net.fetch(...args),
  // Only the test of a build may look for updates anywhere else.
  ...(smoke && process.env.NINEFOLD_UPDATE_SITE ? { site: process.env.NINEFOLD_UPDATE_SITE } : {}),
});
const CHECK_EVERY = 6 * 60 * 60 * 1000;

let win;
const drawn = "!!document.querySelector('#screen button')";

/** Wait for the page to draw its first screen. */
async function started(contents) {
  for (let i = 0; i < 80; i++) {
    if (contents.isDestroyed() || contents.isCrashed()) return false;
    if (await contents.executeJavaScript(drawn).catch(() => false)) return true;
    await new Promise(done => setTimeout(done, 250));
  }
  return false;
}

/** Open the newest version that starts. An update that does not is dropped, and the app's own game opens. */
async function loadGame() {
  const window = win;
  const address = 'ninefold://game/index.html' + (smoke ? '?debug' : '');
  if (updates.choose()) {
    const good = await window.loadURL(address).then(() => started(window.webContents), () => false);
    // Closing the window before it has drawn anything is no fault of the update.
    if (good || window.isDestroyed()) return updates.confirm();
    updates.reject();
  }
  await window.loadURL(address);
}

let told = false;
async function checkForUpdate() {
  try {
    const found = await updates.check();
    if (found === 'ready') setMenu(true);
    if (found === 'app' && !told) {
      told = true;
      dialog.showMessageBox({
        message: 'A newer Ninefold needs a new download',
        detail: 'This app cannot update itself any further. Your game and saves still work here, and a new copy of the app will find the same saves.',
      });
    }
  } catch (error) {
    // Offline, or the site is publishing. The next check tries again.
    console.warn('No update check:', error.message);
  }
}

function setMenu(ready = false) {
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    ...(process.platform === 'darwin' ? [{ role: 'appMenu' }] : []),
    { label: 'Game', submenu: [
      ...(ready ? [{ label: 'Restart to Update', click: () => { app.relaunch(); app.quit(); } }, { type: 'separator' }] : []),
      { role: 'togglefullscreen' }, { role: 'quit' },
    ] },
    { role: 'editMenu' },
  ]));
}

async function openGame() {
  win = new BrowserWindow({
    width: 1440, height: 900, minWidth: 800, minHeight: 560,
    title: 'Ninefold', backgroundColor: '#17120d', show: !smoke,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      sandbox: true, contextIsolation: true, nodeIntegration: false,
    },
  });
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (event, url) => {
    if (!gamePage(url)) event.preventDefault();
  });
  win.on('closed', () => { win = null; });
  await loadGame();
  if (smoke) {
    await win.webContents.executeJavaScript(`(async () => {
      if (!document.querySelector('#screen button')) throw Error('Game did not render');
      if (!(await fetch('music/study.mp3', {method: 'HEAD'})).ok) throw Error('No music');
      if (!(await fetch('prelude-engraved.webm', {headers:{Range:'bytes=0-31'}})).ok) throw Error('No film');
      document.querySelector('[data-act=new-run]').click();
      document.querySelector('[data-act=first-lesson]').click();
      if (!ninefoldStorage.getItem('ninefold-attempt-standard')) throw Error('Lesson save failed');
    })()`);
    await win.loadURL('ninefold://game/painted.html?debug');
    if (!await win.webContents.executeJavaScript(
      "!!document.querySelector('[data-act=continue-attempt]')"
    )) throw Error('Painted edition or shared save failed');
    if (process.env.NINEFOLD_UPDATE_SITE) {
      if (await updates.check() !== 'ready') throw Error('The update was not found');
      await loadGame();
      if (!updates.active) throw Error('The update did not open');
      console.log('Ninefold update test passed');
    }
    console.log('Ninefold desktop smoke test passed');
    app.exit(0);
  }
}

async function start() {
  if (smoke) setTimeout(() => app.exit(1), 60000);
  const store = createStore(path.join(app.getPath('userData'), 'saves'));
  ipcMain.on('ninefold:storage', (event, ...args) => {
    try {
      if (event.sender !== win?.webContents || event.senderFrame !== event.sender.mainFrame ||
          !gamePage(event.senderFrame.url)) throw Error('Unexpected save request');
      event.returnValue = { ok: true, data: store(...args) };
    } catch (error) {
      console.error(error);
      event.returnValue = { ok: false };
    }
  });
  session.defaultSession.setPermissionRequestHandler((_contents, _permission, reply) => reply(false));
  protocol.handle('ninefold', request => {
    const name = assetName(request.url);
    if (!name || !['GET', 'HEAD'].includes(request.method)) return new Response(null, { status: 403 });
    const file = updates.file(name);
    if (!file) return new Response(null, { status: 404 });
    // Preserve media byte ranges and music availability checks without an HTTP server.
    return net.fetch(pathToFileURL(file).href, { method: request.method, headers: request.headers });
  });
  setMenu();
  await openGame();
  if (!smoke) {
    checkForUpdate();
    setInterval(checkForUpdate, CHECK_EVERY);
  }
  app.on('activate', () => { if (!win) openGame().catch(fail); });
}

function fail(error) {
  console.error(error);
  app.exit(1);
}

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => {
    if (win?.isMinimized()) win.restore();
    win?.focus();
  });
  app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
  app.whenReady().then(start).catch(fail);
}
