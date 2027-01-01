// A finger at the table: double taps, turning the phone, and scrolling. Run against Vite with Playwright.
// Use NINEFOLD_URL for the painted edition.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { begin, debug, idle, step } = require('./press/screens.cjs');

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try {
    const context = await browser.newContext({ viewport: { width: 360, height: 640 }, hasTouch: true, isMobile: true });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.setDefaultTimeout(15000);
    await page.addInitScript(() => {
      localStorage.setItem('ninefold-opened', '1');
      localStorage.setItem('ninefold-settings', JSON.stringify({ music: 0, effects: 0, still: true, tempo: 'immediate' }));
    });
    await page.goto((process.env.NINEFOLD_URL || 'http://localhost:5173/') + '?debug=1&found');
    await page.waitForFunction(() => window.__ninefold);
    await begin(page, 21, { board: 'classic', device: 'carillon' });
    await debug(page, false);

    const input = await context.newCDPSession(page);
    const touch = (type, x, y) => input.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
    const tap = async (x, y) => {
      await touch('touchStart', x, y);
      await page.waitForTimeout(40);
      await touch('touchEnd');
    };
    const drag = async (x, from, to) => {
      await touch('touchStart', x, from);
      for (let i = 1; i <= 10; i++) {
        await touch('touchMove', x, from + (to - from) * i / 10);
        await page.waitForTimeout(16);
      }
      await touch('touchEnd');
      await page.waitForTimeout(400);
    };
    const key = act => page.locator('[data-act="' + act + '"]:visible').first();
    const centre = async locator => {
      await locator.evaluate(el => el.scrollIntoView({ block: 'center' }));
      await page.waitForTimeout(200);
      const box = await locator.boundingBox();
      return [box.x + box.width / 2, box.y + box.height / 2];
    };
    const press = async act => { await tap(...await centre(key(act))); await page.waitForTimeout(700); };
    const scrolled = () => page.evaluate(() => Math.round(scrollY));
    const busy = () => page.evaluate(() => window.__ninefold.busy());
    const tempo = name => page.evaluate(t => window.__ninefold.tempo(t), name);

    // A placement that scores.
    await page.evaluate(() => window.__ninefold.adopt(game => ({ ...game, target: 9e6, targetExact: '9000000', actions: 40 })));
    let best;
    for (let i = 0; i < 25; i++) {
      best = await page.evaluate(() => window.__ninefold.best());
      if (best?.kind === 'place' && best.points > 0) break;
      await step(page);
      await idle(page);
    }
    assert.ok(best?.points > 0, 'no placement scores');

    // Holding a point shows its forecast. Turning the phone puts both away.
    await tap(...await centre(page.locator('#hand .card').nth(best.a)));
    const seat = page.locator('.face .seat[data-pos="' + best.b + '"]');
    const point = await centre(seat);
    await touch('touchStart', ...point);
    await page.waitForTimeout(700);
    await touch('touchEnd');
    const forecast = page.locator('.forecast:visible, .score-preview:visible').first();
    assert.ok(await forecast.isVisible(), 'holding a point shows no forecast');
    await page.setViewportSize({ width: 640, height: 360 });
    await page.waitForTimeout(300);
    await page.setViewportSize({ width: 360, height: 640 });
    await page.waitForTimeout(300);
    assert.equal(await page.locator('#tip').isVisible(), false);
    assert.equal(await forecast.count(), 0, 'the forecast stays after the phone is turned');

    // Scrolling the page leaves the scoring alone. A tap finishes it.
    await tempo('measured');
    const play = async () => {
      await tap(...await centre(seat));
      await page.waitForFunction(() => window.__ninefold.busy());
    };
    await play();
    await page.evaluate(() => scrollTo(0, 0));
    await touch('touchStart', 100, 420);
    for (let i = 1; i <= 10; i++) await touch('touchMove', 100, 420 - 15 * i);
    await touch('touchEnd');
    assert.ok(await scrolled() > 50, 'the page did not scroll');
    assert.ok(await busy(), 'a scroll finished the scoring');
    await tap(100, 300);
    await page.waitForFunction(() => !window.__ninefold.busy(), null, { timeout: 700 });
    await tempo('immediate');

    // A drag beside a sheet, or past the end of one, does not move the table under it.
    for (const [open, close] of [['bag', 'close-bag'], ['reckoning', 'close-reckoning'], ['pause', 'menu-resume']]) {
      await press(open);
      const before = await scrolled();
      for (const x of [3, 180]) {
        for (const [from, to] of [[480, 150], [150, 480]]) {
          await drag(x, from, to);
          await drag(x, from, to);
          assert.equal(await scrolled(), before, 'the page moved under ' + open);
        }
      }
      await press(close);
    }

    // The key that ends the Attempt comes up under the finger that asked for it.
    const saved = () => page.evaluate(() => Object.keys(localStorage).some(name => name.startsWith('ninefold-attempt-')));
    for (const size of [[360, 640], [390, 844]]) {
      await page.setViewportSize({ width: size[0], height: size[1] });
      await press('pause');
      const at = await centre(key('menu-leave'));
      await tap(...at);
      await page.waitForTimeout(120);
      await tap(...at);
      await page.waitForTimeout(700);
      assert.ok(await key('menu-leave-confirm').isVisible(), 'a double tap left the question at ' + size);
      assert.ok(await saved(), 'a double tap ended the Attempt at ' + size);
      await press('menu-main');
      await press('menu-resume');
    }
    await press('pause');
    await press('menu-leave');
    await press('menu-leave-confirm');
    await key('new-run').waitFor();
    assert.equal(await saved(), false);
    assert.deepEqual(errors, []);
    console.log('Double taps, turning the phone and scrolling passed.');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
