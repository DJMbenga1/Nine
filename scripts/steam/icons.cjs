/*
 * Photographs the achievement icons, 256 pixels square, as Steam asks: one earned and one locked for each.
 *   npm run steam:icons [outDir]
 */
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

(async () => {
  const root = path.resolve(__dirname, '../..');
  const out = path.resolve(process.argv[2] || path.join(root, 'desktop/steam/achievements'));
  const { createServer } = await import('vite');
  const server = await createServer({ root, server: { port: 0, hmr: false }, logLevel: 'error' });
  await server.listen();
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1792, height: 1600 } });
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(`${server.resolvedUrls.local[0]}scripts/steam/icons.html`);
    await page.locator('body[data-ready]').waitFor({ timeout: 60000 }).catch((error) => { throw Error(errors.join('\n') || error.message); });
    if (errors.length) throw Error(errors.join('\n'));
    fs.mkdirSync(out, { recursive: true });
    const icons = await page.locator('.icon').all();
    for (const icon of icons) await icon.screenshot({ path: path.join(out, `${await icon.getAttribute('data-file')}.jpg`), type: 'jpeg', quality: 92, animations: 'disabled' });
    console.log(`${icons.length} icons in ${path.relative(root, out) || out}`);
  } finally {
    await browser.close();
    await server.close();
  }
})().catch((error) => { console.error(error); process.exit(1); });
