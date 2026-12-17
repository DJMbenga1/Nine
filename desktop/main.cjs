const { app, BrowserWindow, ipcMain, Menu, net, protocol, session } = require('electron');
const { mkdtempSync } = require('node:fs');
const { tmpdir } = require('node:os');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { assetPath, gamePage } = require('./assets.cjs');
const { createStore } = require('./store.cjs');

const smoke = process.argv.includes('--ninefold-smoke');
const root = path.join(__dirname, app.isPackaged ? 'dist' : '../dist');
app.setName('Ninefold');
app.setPath('userData', smoke ? mkdtempSync(path.join(tmpdir(), 'ninefold-test-'))
  : path.join(app.getPath('appData'), 'Ninefold'));
protocol.registerSchemesAsPrivileged([{
  scheme: 'ninefold',
  privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true },
}]);

let win;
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
  await win.loadURL('ninefold://game/index.html' + (smoke ? '?debug' : ''));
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
    const file = assetPath(root, request.url);
    if (!file || !['GET', 'HEAD'].includes(request.method)) return new Response(null, { status: 403 });
    // Preserve media byte ranges and music availability checks without an HTTP server.
    return net.fetch(pathToFileURL(file).href, { method: request.method, headers: request.headers });
  });
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    ...(process.platform === 'darwin' ? [{ role: 'appMenu' }] : []),
    { label: 'Game', submenu: [{ role: 'togglefullscreen' }, { role: 'quit' }] },
    { role: 'editMenu' },
  ]));
  await openGame();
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
