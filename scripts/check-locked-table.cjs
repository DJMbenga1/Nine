// A Deeper Measure cannot be closed with Escape, however often it is pressed. Run against Vite with Playwright.
// Use NINEFOLD_URL for the painted edition.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { begin, debug, grant } = require('./press/screens.cjs');

(async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.setDefaultTimeout(15000);
    await page.addInitScript(() => {
      localStorage.setItem('ninefold-opened', '1');
      localStorage.setItem('ninefold-settings', JSON.stringify({ music: 0, effects: 0, still: true, tempo: 'brisk' }));
    });
    await page.goto((process.env.NINEFOLD_URL || 'http://localhost:5173/') + '?debug=1&found');
    await page.waitForFunction(() => window.__ninefold);
    await begin(page, 21, { board: 'classic', device: 'carillon' });
    await debug(page, false);
    await grant(page, game => {
      for (let seed = 300; seed < 400; seed++) {
        let g = game.createRun(seed, { degree: 5, instrument: 'carillon' });
        while (g.round < 3) g = game.leaveShop(game.setTarget(g, 0));
        g = game.setTarget(g, 0);
        if (g.phase === 'shop' && g.wager) return { ...g, pendingNatures: [] };
      }
    });
    // Continue the saved Attempt from the study, which opens the record of Measure III.
    await page.waitForTimeout(900);
    await page.reload();
    await page.waitForFunction(() => window.__ninefold);
    await page.locator('[data-act="continue-attempt"]').press('Enter');
    await page.locator('#dp-wager').click();
    await page.locator('[data-deep="descend"]').click();
    const table = page.locator('dialog.dp-table[open]');
    await table.waitFor();
    await page.locator('[data-deep="hand-0"]').click();
    for (let i = 0; i < 12; i++) {
      await page.keyboard.press('Escape');
      await page.waitForTimeout(i % 4 * 40);
      assert.ok(await table.isVisible(), 'the table closed at Escape ' + (i + 1));
    }
    await page.waitForTimeout(300);
    assert.ok(await page.locator('#pause').isHidden(), 'Escape raised the menu behind the table');
    const wager = () => page.evaluate(() => {
      const { phase, wager, descent } = window.__ninefold.game();
      return [phase, wager?.outcome, descent?.phase];
    });
    assert.deepEqual(await wager(), ['shop', undefined, 'playing']);
    // The second half of a double click lands on "Keep playing" and is no answer: the question stays.
    await page.locator('[data-deep="quit"]').dblclick();
    await page.waitForTimeout(300);
    assert.ok(await page.locator('[data-deep="confirm"]').isVisible(), 'a double click answered the question');
    assert.deepEqual(await wager(), ['shop', undefined, 'playing']);
    await page.locator('[data-deep="confirm"]').click();
    await table.waitFor({ state: 'detached' });
    assert.deepEqual(await wager(), ['defeat', 'lost', undefined]);
    assert.deepEqual(errors, []);
    console.log('The Deeper Measure stayed open through 12 presses of Escape and could still be conceded.');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
