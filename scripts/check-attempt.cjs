// Run with Vite and Playwright. Replay seed 1 or Degree IX (NINEFOLD_DEGREE=9) through the
// engraved controls, including the Workshop and all nine Measure records.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { begin, debug, idle } = require('./press/screens.cjs');

async function check(browser) {
  const { engine } = await import('./balance/solver/engine.mjs');
  const degree = Number(process.env.NINEFOLD_DEGREE || 0);
  assert.ok([0, 9].includes(degree), 'Supported replay Degrees are 0 and 9');
  const win = degree === 9 ? engine.solve(3, 16, { ...engine.fixed, degree }) : engine.solve(1, 16);
  assert.equal(win.status, 'win');
  const { seed, board, instrument, steps } = win.route;
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  // Opt into an animated run to check the actual scoring sequence at either tempo.
  const tempo = process.env.NINEFOLD_TEMPO || 'immediate';
  assert.ok(['immediate', 'brisk', 'measured'].includes(tempo));
  await page.addInitScript(({ tempo: t, degree }) => {
    if (degree) localStorage.setItem('ninefold-degrees-v1', JSON.stringify({ 'classic/astrolabe': degree - 1 }));
    localStorage.setItem('ninefold-opened', '1');
    localStorage.setItem('ninefold-settings', JSON.stringify({ music: 0, effects: 0, still: t === 'immediate', tempo: t }));
  }, { tempo, degree });
  await page.goto((process.env.NINEFOLD_URL || 'http://localhost:5173/') + '?debug=1');
  await page.waitForFunction(() => window.__ninefold);
  await begin(page, seed, { board, device: instrument });
  await debug(page, false);

  const click = selector => page.locator(selector + ':visible').click();
  const act = name => click('[data-act="' + name + '"]');
  const press = key => page.keyboard.press(key);
  const game = () => page.evaluate(() => window.__ninefold.game());
  assert.equal((await game()).degree, degree);
  let records = 0;
  async function record(round) {
    const sheet = page.locator('.kept-sheet');
    await sheet.waitFor();
    if (degree && round % 3 === 0) {
      assert.ok((await sheet.locator('.kept-seal').textContent()).endsWith('→ ' + win.report.measures[round - 1].target));
    }
    // Measure the settled receipt, after the payments slide in and
    // the total returns to its printed size.
    await sheet.evaluate(el => Promise.all(el.getAnimations({ subtree: true })
      .filter(a => ['kept-in', 'purse-line', 'purse-total'].includes(a.animationName))
      .map(a => a.finished)));
    for (const [width, height] of [[1024, 600], [1366, 768]]) {
      await page.setViewportSize({ width, height });
      const problem = await sheet.evaluate(el => {
        const body = el.querySelector('.kept-body');
        const box = el.getBoundingClientRect();
        if (body.scrollHeight > body.clientHeight + 1) return 'Payment overflows';
        if (box.top < 0 || box.bottom > innerHeight) return 'Record outside viewport';
        // The hand and the relic rack must never paint over the payment.
        for (const node of el.querySelectorAll('.kept-purse b, .kept-keys button')) {
          const r = node.getBoundingClientRect();
          const top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
          if (!el.contains(top)) return node.textContent + ' covered by ' + top?.className;
        }
        return null;
      });
      assert.equal(problem, null, problem + ' at ' + width + ' in Measure ' + round);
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
      if (await page.locator('#omen-intro').isVisible()) {
        if (degree) assert.match(await page.locator('.seal-rule').innerText(), /distinct line/);
        await press('Enter');
        if (degree) {
          await page.locator('.table-foot.seal-foot').waitFor();
          assert.ok(await page.locator('#board-omen').isHidden());
        }
      }
      if (kind === 'move') await click('.piece[data-pos="' + a + '"]');
      else await press(String(a + 1));
      if (kind === 'discard') await press('d');
      else await click('.seat[data-pos="' + b + '"]');
      await idle(page);
      // Early input during the Workshop transition used to shift the
      // whole board up, leaving the score dial outside the viewport.
      assert.ok(await page.locator('.track > .table').evaluate(el => {
        const rect = el.getBoundingClientRect();
        return Math.abs(rect.top) < 1 && Math.abs(rect.bottom - innerHeight) < 1;
      }), 'Board shifted in Measure ' + before.round);
      const after = await game();
      if (after.phase !== 'playing') {
        assert.equal(after.targetExact, win.report.measures[before.round - 1].target);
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
