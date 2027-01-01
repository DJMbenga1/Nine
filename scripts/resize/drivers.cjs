// What check.cjs drives. Each driver offers: sizes, load(edition, storage), run(fn, arg) in the page,
// resize(size), shot(file), errors() and close().
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const wait = (ms) => new Promise((done) => setTimeout(done, ms));

const DESKTOP = [[1440, 900], [1920, 1080], [1366, 768], [1280, 720], [1061, 700], [1060, 700], [1024, 600], [900, 900], [800, 560], [1440, 900]];
const PHONES = [[390, 844], [844, 390], [320, 568], [568, 320], [430, 932], [768, 1024], [1024, 768], [820, 1180], [390, 844]];

/** Storage for a page opened with still pictures and no sound, so two layouts can be compared. */
const settings = (room) => ({
  'ninefold-opened': '1',
  'ninefold-settings': JSON.stringify({ music: 0, effects: 0, still: true, tempo: 'immediate', ...(room ? { workshop: room } : {}) }),
  'ninefold-workshops': JSON.stringify(['lab', 'orrery', 'automaton', 'seance', 'grimoire']),
});
const file = (edition) => (edition === 'painted' ? 'painted.html' : 'index.html') + '?debug=1&found';
const store = (values) => {
  const kept = window.ninefoldStorage || localStorage;
  for (const key of JSON.parse(kept.getItem('ninefold-resize-keys') || '[]')) kept.removeItem(key);
  // The desktop app keeps its Attempt under a name of its own (balanceSlot in src/storage.ts).
  const place = (key) => (window.ninefoldStorage ? key.replace(/^ninefold-attempt-.*/, 'ninefold-attempt-standard') : key);
  for (const [key, value] of Object.entries(values)) kept.setItem(place(key), value);
  kept.setItem('ninefold-resize-keys', JSON.stringify(Object.keys(values).map(place)));
};
const ready = "!!window.__ninefold && !document.querySelector('#app').inert";

/** A browser of Playwright's: chromium, webkit, or Edge as Windows has it. */
async function playwright({ browser = 'chromium', url, touch }) {
  const pw = require('playwright');
  const engine = browser === 'edge' ? pw.chromium : pw[browser];
  const app = await engine.launch({
    ...(browser === 'edge' ? { channel: 'msedge' } : {}),
    // Their room is taken in a desktop window; Playwright hides them.
    ...(browser !== 'webkit' && !touch ? { ignoreDefaultArgs: ['--hide-scrollbars'] } : {}),
  });
  const sizes = touch ? PHONES : DESKTOP;
  const at = ([width, height]) => ({ width, height });
  const context = await app.newContext({ viewport: at(sizes[0]), ...(touch ? { hasTouch: true, isMobile: true, deviceScaleFactor: 2 } : {}) });
  const page = await context.newPage();
  let errors = [];
  page.on('pageerror', (error) => errors.push(String(error)));
  return {
    name: browser + (touch ? '-touch' : ''), sizes,
    async load(edition, storage) {
      errors = [];
      await page.setViewportSize(at(sizes[0]));
      await page.goto(new URL(file(edition), url).href);
      await page.evaluate(store, storage);
      await page.reload();
      await page.waitForFunction(ready);
    },
    run: (fn, arg) => page.evaluate(fn, arg),
    async resize(size) { await page.setViewportSize(at(size)); await wait(350); },
    shot: (to) => page.screenshot({ path: to, type: 'jpeg', quality: 70, scale: 'css' }),
    errors: () => errors,
    close: () => app.close(),
  };
}

/** The desktop app in a window of its own, resized as a window. `SCALE` stands for the display's scaling. */
async function electron({ scale = '1' }) {
  const { _electron } = require('playwright');
  const folder = path.join(__dirname, '../../desktop');
  const app = await _electron.launch({
    executablePath: require(path.join(folder, 'node_modules/electron')), cwd: folder,
    args: [...(process.platform === 'linux' ? ['--no-sandbox'] : []), ...(scale === '1' ? [] : [`--force-device-scale-factor=${scale}`]), 'main.cjs'],
  });
  const page = await app.firstWindow();
  let errors = [];
  page.on('pageerror', (error) => errors.push(String(error)));
  await page.waitForSelector('#screen button');
  // The app gives up if anything else is opened before its own first page has loaded.
  const loading = () => app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0]?.webContents.isLoading() ?? true);
  for (let i = 0; i < 120 && await loading(); i++) await wait(250);
  const act = (what, size) => app.evaluate(({ BrowserWindow, screen }, [name, to]) => {
    const win = BrowserWindow.getAllWindows()[0];
    if (name === 'size') {
      if (win.isFullScreen()) win.setFullScreen(false);
      if (win.isMaximized()) win.unmaximize();
      win.setContentSize(...to);
    } else if (name === 'max') win.maximize();
    else if (name === 'full') win.setFullScreen(true);
    else if (name === 'window') win.setFullScreen(false);
    return { bounds: win.getBounds(), content: win.getContentBounds(), smallest: win.getMinimumSize(), room: screen.getPrimaryDisplay().workArea };
  }, [what, size]);
  console.log('window', JSON.stringify(await act('')));
  return {
    name: `electron-${process.platform}${scale === '1' ? '' : '-' + scale}`,
    sizes: [[1440, 900], 'max', [1061, 700], [1060, 700], [800, 560], 'full', 'window', [1440, 900]],
    async load(edition, storage) {
      errors = [];
      await act('size', [1440, 900]);
      await page.evaluate(store, storage);
      await page.goto('ninefold://game/' + file(edition));
      await page.waitForFunction(ready);
    },
    run: (fn, arg) => page.evaluate(fn, arg),
    async resize(size) {
      await act(typeof size === 'string' ? size : 'size', size);
      // A Mac slides into and out of full screen.
      await wait(/full|window/.test(size) && process.platform === 'darwin' ? 2500 : 700);
    },
    shot: (to) => page.screenshot({ path: to, type: 'jpeg', quality: 70, scale: 'css' }),
    errors: () => errors,
    close: () => app.close(),
  };
}

/** Safari itself, over WebDriver: on a Mac by safaridriver, on a simulated iPhone or iPad by Appium. */
async function safari({ url, server = 'http://127.0.0.1:4444', device, udid }) {
  const ask = async (method, where, body) => {
    // Not fetch, which gives up after five minutes: the first session on a phone builds its driver, and takes longer.
    const [status, text] = await new Promise((done, fail) => {
      const call = http.request(server + where, { method, headers: { 'content-type': 'application/json' } }, (reply) => {
        const parts = [];
        reply.on('data', (part) => parts.push(part)).on('end', () => done([reply.statusCode, Buffer.concat(parts).toString()])).on('error', fail);
      });
      call.on('error', fail);
      call.end(body ? JSON.stringify(body) : undefined);
    });
    const { value } = JSON.parse(text);
    if (status >= 400) throw Error(`${method} ${where}: ${value?.error} ${value?.message}`.slice(0, 500));
    return value;
  };
  const wanted = device ? {
    platformName: 'iOS', browserName: 'Safari', 'appium:automationName': 'XCUITest', 'appium:deviceName': device,
    ...(udid ? { 'appium:udid': udid } : {}), 'appium:showXcodeLog': true,
    'appium:wdaLaunchTimeout': 900000, 'appium:wdaConnectionTimeout': 900000, 'appium:simulatorStartupTimeout': 600000,
    'appium:newCommandTimeout': 600, 'appium:webviewConnectTimeout': 60000,
  } : { browserName: 'safari' };
  const { sessionId } = await ask('POST', '/session', { capabilities: { alwaysMatch: wanted } });
  const at = '/session/' + sessionId;
  const run = async (fn, arg) => {
    const source = typeof fn === 'string' ? `return (${fn});` : `return JSON.stringify((${fn})(arguments[0]) ?? null);`;
    const value = await ask('POST', at + '/execute/sync', { script: source, args: [arg ?? null] });
    return typeof fn === 'string' ? value : JSON.parse(value);
  };
  const until = async (test) => {
    for (let i = 0; i < 120; i++) { if (await run(test).catch(() => false)) return; await wait(500); }
    throw Error('The game did not open in Safari');
  };
  const note = () => { window.__errors = []; addEventListener('error', (event) => window.__errors.push(String(event.message))); };
  // A new Safari explains its own buttons in a bubble, which stands over the page until it is closed.
  let bubble = device ? 6 : 0;
  const closeBubble = async () => {
    if (!bubble) return;
    bubble--;
    const page = await ask('GET', at + '/context');
    try {
      await ask('POST', at + '/context', { name: 'NATIVE_APP' });
      const keys = await ask('POST', at + '/elements', { using: '-ios predicate string', value: "type == 'XCUIElementTypeButton' AND (label ==[c] 'close' OR label ==[c] 'dismiss' OR name CONTAINS[c] 'tip')" });
      for (const key of keys) await ask('POST', `${at}/element/${Object.values(key)[0]}/click`, {});
      console.log(`Safari's own bubbles closed: ${keys.length}`);
      if (keys.length) bubble = 0;
    } catch (error) { console.log('Safari\'s bubble stays:', String(error.message).slice(0, 160)); }
    await ask('POST', at + '/context', { name: page });
  };
  return {
    name: 'safari-' + (device ? device.replace(/\W+/g, '-').toLowerCase() : 'mac'),
    sizes: device ? ['PORTRAIT', 'LANDSCAPE', 'PORTRAIT'] : [[1440, 900], [1200, 800], [1061, 760], [1060, 760], [900, 1000], [800, 640], [600, 900], [1440, 900]],
    async load(edition, storage) {
      if (device) await ask('POST', at + '/orientation', { orientation: 'PORTRAIT' });
      const page = new URL(file(edition), url).href;
      await ask('POST', at + '/url', { url: page });
      await until('!!window.__ninefold');
      await run(store, storage);
      await ask('POST', at + '/url', { url: page + '&again=' + Date.now() });
      await until(ready);
      await run(note);
    },
    run,
    async resize(size) {
      if (device) { await ask('POST', at + '/orientation', { orientation: size }); await wait(1200); await closeBubble(); }
      else await ask('POST', at + '/window/rect', { x: 0, y: 0, width: size[0], height: size[1] });
      await wait(device ? 1800 : 700);
    },
    async shot(to) {
      const png = to.replace(/\.jpg$/, '.png');
      fs.writeFileSync(png, Buffer.from(await ask('GET', at + '/screenshot'), 'base64'));
      require('node:child_process').execFileSync('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', '60', '-Z', '1100', png, '--out', to], { stdio: 'ignore' });
      fs.rmSync(png);
    },
    errors: () => run(() => window.__errors),
    close: () => ask('DELETE', at),
  };
}

module.exports = { playwright, electron, safari, settings };
