// The relic keys hang in their place as soon as an Attempt is continued, clear of the Crescendo plate and the Omen's sign.
// Run against Vite with Playwright. NINEFOLD_URL can also point at painted.html.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { begin, debug, grant, idle } = require('./press/screens.cjs');

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try {
    const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.setDefaultTimeout(15000);
    await page.addInitScript(() => {
      localStorage.setItem('ninefold-opened', '1');
      localStorage.setItem('ninefold-settings', JSON.stringify({ music: 0, effects: 0, still: true, tempo: 'immediate' }));
    });
    const url = process.env.NINEFOLD_URL || 'http://localhost:5173/';
    await page.goto(url + '?debug=1');
    await page.waitForFunction(() => window.__ninefold);
    await begin(page, 7, { board: 'classic' });
    await debug(page, false);
    await grant(page, game => {
      const g = game.grantRelic(game.createRun(7), 'the-silver-purse');
      const blue = s => ({ ...s, color: 'blue' });
      return { ...g, money: 30, target: 1e6, targetExact: '1000000', hand: g.hand.map(blue), bag: g.bag.map(blue) };
    });
    // The fifth stone closes two mills, and the sixth holds the Crescendo, which writes the widest note across the plate.
    for (const point of [0, 1, 3, 4, 2, 8]) {
      await page.evaluate(pos => window.__ninefold.act('place', 0, pos), point);
      await idle(page);
    }
    await page.evaluate(() => window.__ninefold.adopt(game => ({
      ...game, challenge: { ...game.challenge, measure: { ...game.challenge.measure, kind: 'omen', omens: ['alchemists-folly'] } },
    })));
    const engraved = await page.locator('html.edition-engraved').count() > 0;
    const box = selector => page.locator(selector).evaluate(el => {
      const { left, top, right, bottom } = el.getBoundingClientRect();
      return el.checkVisibility({ visibilityProperty: true }) ? { left, top, right, bottom } : null;
    });
    for (const [width, height] of [[1366, 768], [1440, 900], [844, 390], [390, 844]]) {
      const size = width + 'x' + height;
      await page.setViewportSize({ width, height });
      await page.waitForTimeout(900);
      await page.goto(url);
      await page.locator('[data-act="continue-attempt"]').press('Enter');
      await page.waitForTimeout(900);
      if (await page.locator('#omen-intro').isVisible()) await page.keyboard.press('Enter');
      await page.locator('#relic-tray .key').waitFor();
      await page.waitForTimeout(700);
      const key = await box('#relic-tray .key');
      const plate = await box('.bridge-plate');
      assert.ok(plate, 'No Crescendo at ' + size);
      // On a phone the page can scroll to it.
      const foot = await page.evaluate(() => document.documentElement.scrollHeight);
      assert.ok(key.top >= 0 && key.bottom <= foot, 'The relic key leaves the page at ' + size);
      for (const [name, other] of [['relic tray', await box('#relic-tray')], ['Omen\'s sign', await box('#board-omen')]]) {
        // The tray may touch the plate's lower rim.
        const over = other && plate.left < other.right && other.left < plate.right && Math.min(plate.bottom - other.top, other.bottom - plate.top);
        assert.ok(!over || over < 8, `The ${name} covers ${over}px of the Crescendo plate at ${size}`);
      }
      await page.evaluate(() => window.dispatchEvent(new Event('resize')));
      assert.deepEqual(await box('#relic-tray .key'), key, 'The relic key was out of its place at ' + size);
      if (engraved) assert.equal(await page.locator('.tray-lifted').count(), 0);
    }
    assert.deepEqual(errors, []);
    console.log('The relic tray, the Crescendo plate and the Omen\'s sign passed.');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
