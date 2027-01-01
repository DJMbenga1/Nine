const { app, BrowserWindow, dialog, ipcMain, Menu, net, protocol, screen, session, shell } = require('electron');
const { mkdtempSync, readFileSync, writeFileSync } = require('node:fs');
const { tmpdir } = require('node:os');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { assetName, gamePage } = require('./assets.cjs');
const { createStore, saveDirectory } = require('./store.cjs');
const { createUpdates, scheduleUpdates } = require('./update.cjs');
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

const updates = createUpdates({
  root, directory: path.join(app.getPath('userData'), 'updates'), fetch: (...args) => net.fetch(...args),
  // Steam replaces its own copy. It names the app in the environment of every game it opens.
  enabled: (smoke || !appId) && !steam && !process.env.SteamAppId,
  // Only the test of a build may look for updates anywhere else.
  ...(smoke && process.env.NINEFOLD_UPDATE_SITE ? { site: process.env.NINEFOLD_UPDATE_SITE } : {}),
});
const DOWNLOADS = 'https://github.com/DJMbenga1/Nine/releases/tag/downloads';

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
  const address = 'ninefold://game/index.html' + (smoke ? '?debug&found' : '');
  if (updates.choose()) {
    const good = await window.loadURL(address).then(() => started(window.webContents), () => false);
    // Closing the window before it has drawn anything is no fault of the update.
    if (good || window.isDestroyed()) return updates.confirm();
    updates.reject();
  }
  await window.loadURL(address);
}

let told = false;
const updater = scheduleUpdates(updates, status => {
  if (win && !win.isDestroyed()) win.webContents.send('ninefold:update', status);
  if (status === 'ready') setMenu(true);
  if (status === 'app' && !told) {
    told = true;
    offerDownload().catch(console.error);
  }
});

async function offerDownload() {
  const { response } = await dialog.showMessageBox({
    message: 'A newer Ninefold needs a new download',
    detail: 'This app cannot update itself any further. Your game and saves still work here, and a new copy of the app will find the same saves.',
    buttons: ['Open Downloads', 'Later'], defaultId: 0, cancelId: 1,
  });
  if (response === 0) await shell.openExternal(DOWNLOADS);
}

function restartToUpdate() {
  if (updater.status !== 'ready') return;
  app.relaunch();
  app.quit();
}

function setMenu(ready = false) {
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    ...(process.platform === 'darwin' ? [{ role: 'appMenu' }] : []),
    { label: 'Game', submenu: [
      ...(ready ? [{ label: 'Restart to Update', click: restartToUpdate }, { type: 'separator' }] : []),
      { label: 'Full Screen', accelerator: process.platform === 'darwin' ? 'Ctrl+Cmd+F' : 'F11',
        click: () => { if (win) setFullscreen(!win.isFullScreen()); } },
      { role: 'quit' },
    ] },
    { role: 'editMenu' },
  ]));
}

/** The smallest window, never larger than its screen has room for: 1080p at 200% is only 960 by 540. */
function smallest(display) {
  const { width, height } = display.workAreaSize;
  return [Math.min(800, width), Math.min(560, height)];
}
function fitMinimum() {
  if (win && !win.isDestroyed()) win.setMinimumSize(...smallest(screen.getDisplayMatching(win.getBounds())));
}

async function openGame() {
  const [minWidth, minHeight] = smallest(screen.getPrimaryDisplay());
  win = new BrowserWindow({
    width: 1440, height: 900, minWidth, minHeight,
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
  win.on('moved', fitMinimum);
  await loadGame();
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
      if (!(await (await fetch('font-licenses.txt')).text()).includes('@fontsource/')) throw Error('No font licenses');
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
    await win.webContents.executeJavaScript(`(async () => {
      for (let i = 0; document.querySelector('#app').inert && i < 100; i++) {
        dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
        await new Promise(done => setTimeout(done, 100));
      }
      const save = ninefoldStorage.getItem('ninefold-attempt-standard');
      document.querySelector('[data-act=new-run]').click();
      if (!document.querySelector('[data-act=first-lesson]') || !document.querySelector('[data-act=begin-studies]'))
        throw Error('New Attempt did not offer the saved lesson again');
      if (save !== ninefoldStorage.getItem('ninefold-attempt-standard')) throw Error('New Attempt changed the lesson save');
      dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    })()`);
    if (process.env.NINEFOLD_UPDATE_SITE) {
      const before = await win.webContents.executeJavaScript(`(async () => {
        document.querySelector('[data-act=settings]').click();
        const build = document.querySelector('meta[name=ninefold-build]').content;
        const panel = () => document.querySelector('.game-updates');
        for (let i = 0; !panel() && i < 50; i++) await new Promise(done => setTimeout(done, 100));
        if (!panel()?.textContent.includes(build)) throw Error('Missing build in Settings');
        panel().querySelector('button').click();
        for (let i = 0; i < 100 && !document.querySelector('.update-notice'); i++) {
          await new Promise(done => setTimeout(done, 100));
        }
        document.querySelector('.update-notice button:last-child').click();
        if (document.querySelector('.update-notice') || !panel().textContent.includes('Restart to Update')
            || !panel().textContent.includes(build)) throw Error('Update not staged');
        return Number(build);
      })()`);
      await loadGame();
      const after = await win.webContents.executeJavaScript("Number(document.querySelector('meta[name=ninefold-build]').content)");
      if (after !== before + 1 || after !== updates.active?.built) throw Error('The update did not open');
      console.log('Ninefold update test passed');
    }
    console.log('Ninefold desktop smoke test passed');
    app.exit(0);
  }
}

async function start() {
  if (smoke) setTimeout(() => app.exit(1), 60000);
  // In Steam Offline Mode the client can still identify the player. A direct
  // launch without Steam must not load a shared profile or report its achievements.
  if (!smoke && appId && !steam?.account) {
    const { response } = await dialog.showMessageBox({
      type: 'warning', message: 'Open Ninefold through Steam',
      detail: 'Steam could not identify your account. Start the Steam client online or in Offline Mode, then try again. Your saves are unchanged.',
      buttons: ['Try again', 'Quit'], defaultId: 0, cancelId: 1,
    });
    if (response === 0) app.relaunch();
    app.quit();
    return;
  }
  const store = createStore(saveDirectory(app.getPath('userData'), smoke ? undefined : appId, steam));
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
      case 'updateStatus': return updater.status;
      case 'checkForUpdates': setImmediate(updater.check); return null;
      case 'restartToUpdate': setImmediate(restartToUpdate); return null;
      case 'quit': setImmediate(() => app.quit()); return null;
      default: throw Error('Unknown request');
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
  screen.on('display-metrics-changed', fitMinimum);
  await openGame();
  if (!smoke) updater.check();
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
