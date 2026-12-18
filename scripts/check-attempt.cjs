// Run with Vite and Playwright. Replay the solver's seed 1 win through the
// engraved controls, including the Workshop and all nine Measure records.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { begin, debug, idle } = require('./press/screens.cjs');

async function check(browser) {
  const { engine } = await import('./balance/solver/engine.mjs');
  const win = engine.solve(1, 16);
  assert.equal(win.status, 'win');
  const { seed, board, instrument, steps } = win.route;
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(() => {
    localStorage.setItem('ninefold-opened', '1');
    localStorage.setItem('ninefold-settings', JSON.stringify({ music: 0, effects: 0, still: true, tempo: 'immediate' }));
  });
  await page.goto((process.env.NINEFOLD_URL || 'http://localhost:5173/') + '?debug=1');
  await page.waitForFunction(() => window.__ninefold);
  await begin(page, seed, { board, device: instrument });
  await debug(page, false);

  const click = selector => page.locator(selector + ':visible').click();
  const act = name => click('[data-act="' + name + '"]');
  const press = key => page.keyboard.press(key);
  const game = () => page.evaluate(() => window.__ninefold.game());
  let records = 0;
  async function record(round) {
    const sheet = page.locator('.kept-sheet');
    await sheet.waitFor();
    for (const [width, height] of [[1024, 600], [1366, 768]]) {
      await page.setViewportSize({ width, height });
      assert.ok(await sheet.evaluate(el => {
        const body = el.querySelector('.kept-body');
        const box = el.getBoundingClientRect();
        if (body.scrollHeight > body.clientHeight + 1 || box.top < 0 || box.bottom > innerHeight) return false;
        // The hand and the relic rack must never paint over the payment.
        return [...el.querySelectorAll('.kept-purse b, .kept-keys button')].every(node => {
          const r = node.getBoundingClientRect();
          return el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
        });
      }), 'Record obscured at ' + width + ' in Measure ' + round);
    }
    await act('record-fold');
    const medal = page.locator('#relics .medal[data-relic]').last();
    const id = await medal.getAttribute('data-relic');
    await medal.click();
    assert.equal(await page.locator('.case-entry.indicated').getAttribute('data-specimen'), id);
    await act('close-case');
    await act('record-unfold');
    await act('record-onward');
    records++;
    console.log('Measure', round, 'complete');
  }

  for (const { move: [kind, a, b] } of steps) {
    const before = await game();
    if (before.phase === 'playing') {
      if (await page.locator('#omen-intro').isVisible()) await press('Enter');
      if (kind === 'move') await click('.piece[data-pos="' + a + '"]');
      else await press(String(a + 1));
      if (kind === 'discard') await press('d');
      else await click('.seat[data-pos="' + b + '"]');
      await idle(page);
      const after = await game();
      if (after.phase !== 'playing') {
        assert.equal(after.scoreExact, win.report.measures[before.round - 1].score);
        await record(before.round);
      }
    } else if (kind === 'leave') {
      await act('leave');
      await page.waitForFunction(r => window.__ninefold.game().round !== r, before.round);
    } else if (kind === 'restock') {
      await act('restock');
      await page.waitForFunction(n => window.__ninefold.game().shop.visit.restocks > n, before.shop.visit.restocks);
    } else {
      const ware = ({ study: 'mastery', cut: 'stone', engrave: 'engraving' })[kind] || kind;
      const offer = '[data-kind="' + ware + '"][data-offer="' + a + '"]';
      const card = page.locator('[data-act="pick-ware"]' + offer + ':visible');
      if (await card.count()) await card.click(); // Cull is a tool above the stand.
      if (kind === 'study') {
        assert.ok(await page.locator('.detail-words').evaluate(el => el.scrollHeight <= el.clientHeight + 1));
      }
      const sign = page.locator('.notice-sign:visible');
      if (await sign.count()) {
        const target = await page.locator('.notice-target b').boundingBox();
        assert.ok((await sign.boundingBox()).x > target.x + target.width, 'Omen overlaps the next target');
      }
      await click('[data-act="buy-ware"]' + offer);
      if (kind === 'service') {
        await click('[data-act="service-stone"][data-id="' + b + '"]');
        await act('confirm-service');
      } else if (kind === 'cut') await click('[data-act="choose-stone"][data-id="' + b + '"]');
      else if (kind === 'engrave') {
        await click('[data-act="engrave-pos"][data-pos="' + b + '"]');
        await act('confirm-engraving');
      }
      await idle(page);
    }
  }
  assert.equal(records, 9);
  await page.locator('.end-screen').waitFor();
  await act('reckoning');
  await page.locator('.reckon-sheet').waitFor();
  await press('Escape');
  assert.deepEqual(errors, []);
  console.log('Nine Measures, eight Workshop visits and the closing record passed.');
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try { await check(browser); } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
