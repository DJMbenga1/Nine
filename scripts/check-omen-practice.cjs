// Local playtest only. --practice opens two independent copies of the same
// pre-VI Workshop in turn. Close the first window to try a different purchase.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { begin, debug } = require('./press/screens.cjs');
const practice = process.argv.includes('--practice');

async function workshop(browser, round) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, reducedMotion: 'reduce' });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => {
    localStorage.setItem('ninefold-opened', '1');
    localStorage.setItem('ninefold-settings', JSON.stringify({ music: 0, effects: 0, still: true, tempo: 'immediate', largeText: true }));
  });
  await page.goto(new URL('?debug=1', process.env.NINEFOLD_URL || 'http://127.0.0.1:5173/').href, { timeout: 90000 });
  await page.waitForFunction(() => window.__ninefold);
  await begin(page, 2, { board: 'classic', device: 'astrolabe' });
  await debug(page, false);
  // Skip the earlier rounds. Fix the draw, starting pool, Omen and purse.
  await page.evaluate(async round => {
    const { createRun, leaveShop, setSchedule, setTarget } = await import('/src/game/game.ts');
    const { openedBy } = await import('/src/game/unlocks.ts');
    window.__ninefold.adopt(() => {
      const start = createRun(2, { pool: openedBy(new Set()).pool });
      let g = setSchedule(start, ['short-measure', 'false-geometry', 'hollow']);
      for (let i = 1; i < round - 1; i++) g = leaveShop(setTarget(g, 0));
      return { ...setTarget(g, 0), money: 10 };
    });
  }, round);
  await page.evaluate(() => document.querySelector('[data-act="record-onward"]')?.click());
  assert.equal(await page.evaluate(() => window.__ninefold.game().round), round - 1);
  const cue = page.locator('.den .notice-head i').first();
  await cue.waitFor();
  assert.equal(await cue.innerText(), round === 3 ? '3 fewer actions' : 'Mastery I · no breakthroughs');
  if (practice) {
    console.log('Practice Measure VI. Close this window when done.');
    await page.waitForEvent('close', { timeout: 0 });
  } else {
    if (round === 6) {
      await page.locator('[data-act="pick-ware"][data-kind="mastery"]').first().click();
      assert.match(await page.locator('.ware-warning').innerText(), /Measure VI · All formations use Mastery I/);
      await page.locator('[data-act="pick-ware"][data-kind="relic"]').first().click();
      assert.equal(await page.locator('.ware-warning').count(), 0);
    }
    await page.close();
  }
  assert.deepEqual(errors, []);
  console.log('Workshop before Measure ' + round + ' passed.');
}

(async () => {
  for (const round of practice ? [6, 6] : [3, 6]) {
    const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, headless: !practice });
    try { await workshop(browser, round); } finally { await browser.close(); }
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
