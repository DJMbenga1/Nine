// Plays the film frame by frame in Chromium and saves each frame.
// Usage: node capture.cjs <film.html> <outDir> [fps=30] [scale=1.5] [times...]
// With times (in seconds), saves only those instants as stills, for checking a beat.
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

(async () => {
  const [html, outDir, fpsArg, scaleArg, ...times] = process.argv.slice(2);
  const fps = Number(fpsArg || 30);
  fs.mkdirSync(outDir, { recursive: true });
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: Number(scaleArg || 1.5) });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  // Serve only the bundled stage and its fonts inside Playwright. No server
  // or permission to navigate to local files is needed.
  const origin = 'http://prelude.localhost';
  await page.route('**/*', route => {
    const { pathname, origin: host } = new URL(route.request().url());
    if (host !== origin) return route.abort();
    if (pathname === '/film.html') return route.fulfill({ path: html });
    if (pathname === '/film.js') return route.fulfill({ path: path.join(path.dirname(html), 'film.js') });
    if (pathname.startsWith('/@fontsource/')) {
      return route.fulfill({ path: path.join(__dirname, '../../node_modules', pathname) });
    }
    return route.fulfill({ status: 204 });
  });
  await page.goto(origin + '/film.html');
  await page.evaluate(() => window.ready);
  const duration = await page.evaluate(() => window.DURATION);
  const list = times.length ? times.map(Number) : Array.from({ length: Math.round(duration * fps) }, (_, i) => i / fps);
  let i = 0;
  for (const t of list) {
    await page.evaluate((tt) => window.render(tt), t);
    const name = times.length ? `t${t.toFixed(2)}.png` : `f${String(i).padStart(4, '0')}.png`;
    await page.screenshot({ path: path.join(outDir, name) });
    i++;
  }
  await browser.close();
  if (errors.length) {
    console.error('page errors:', errors);
    process.exit(1);
  }
  console.log(`captured ${i} frame(s) to ${outDir}`);
})();
