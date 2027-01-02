// Run against Vite. NINEFOLD_URL can also point at painted.html.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { begin, debug, idle } = require('./press/screens.cjs');

async function check(browser) {
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 }, hasTouch: true });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(() => {
    localStorage.setItem('ninefold-opened', '1');
    localStorage.setItem('ninefold-settings', JSON.stringify({ music: 0, effects: 0, tempo: 'immediate' }));
  });
  await page.goto((process.env.NINEFOLD_URL || 'http://localhost:5173/') + '?debug=1');
  await page.waitForFunction(() => window.__ninefold);
  await begin(page, 7, { board: 'classic' });
  await debug(page, false);
  const tip = page.locator('#tip');
  const dial = page.locator('#measure-disc');
  const engraved = await page.locator('html.edition-engraved').count() > 0;
  const marks = dial.locator('.m-socket');
  const numbers = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX'];
  const centre = async el => {
    const b = await el.boundingBox();
    return [b.x + b.width / 2, b.y + b.height / 2];
  };
  async function read(n) {
    assert.ok(await tip.isVisible(), 'No tip for ' + n);
    assert.match(await tip.textContent(), new RegExp('Measure ' + numbers[n - 1] + '\\b'));
    const box = await tip.boundingBox();
    const { width, height } = page.viewportSize();
    assert.ok(box.x >= 0 && box.y >= 0 && box.x + box.width <= width && box.y + box.height <= height);
    if (engraved && width >= 1024) {
      assert.ok(box.x + box.width < (await page.locator('.stage .frame').boundingBox()).x, 'Tip covers the board');
    }
  }
  for (const [width, height] of [[1366, 768], [1024, 600], [390, 844], [844, 390]]) {
    await page.setViewportSize({ width, height });
    await page.evaluate(() => document.fonts.ready);
    // One move is enough after a new window size, because the game knows where the mouse was.
    await page.mouse.move(...await centre(dial));
    await read(1);
    for (let i = 0; i < 9; ++i) {
      // Use the actual engraving, not the invisible hit area, and cross the rim in both directions.
      const [x, y] = await centre(marks.nth(i));
      for (const d of [-2, 2]) {
        await page.mouse.move(x + d, y - d);
        await read(i + 1);
      }
    }
    await page.mouse.move(0, 0);
    assert.ok(await tip.isHidden());
    if (width === 390) {
      await page.touchscreen.tap(...await centre(marks.nth(2)));
      await read(3);
      assert.match(await tip.textContent(), /not yet revealed/);
      await page.touchscreen.tap(...await centre(marks.nth(3)));
      await read(4);
      await page.touchscreen.tap(1, 1);
      assert.ok(await tip.isHidden());
      // A tap makes the game forget where the mouse was, so show it again before the next size.
      await page.mouse.move(1, 1);
    }
  }
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.keyboard.press('Tab');
  await dial.locator('.disc-port').first().focus();
  for (let n = 2; n <= 9; ++n) {
    await page.keyboard.press('ArrowRight');
    await read(n);
  }
  await page.keyboard.press('ArrowRight');
  await read(1);
  assert.equal(await dial.locator('[tabindex="0"]').count(), 1);
  await page.keyboard.press('Escape');
  assert.ok(await tip.isHidden());

  // Play a blue mill, then track the whole body while his hands and face move.
  await page.evaluate(() => window.__ninefold.adopt(game => ({
    ...game, money: 30, target: 1, targetExact: '1', auspices: [],
    hand: game.hand.map(s => ({ ...s, color: 'blue' })),
    bag: game.bag.map(s => ({ ...s, color: 'blue' })),
  })));
  for (let i = 0; i < 3; ++i) {
    await page.evaluate(pos => window.__ninefold.act('place', 0, pos), i);
    await idle(page);
  }
  await page.locator('[data-act="record-fold"]').waitFor();
  if (engraved) {
    await page.mouse.move(...await centre(marks.first()));
    assert.ok(await tip.isHidden(), 'The dimmed table raised a tip over the record');
  }
  await page.locator('[data-act="record-fold"]').click();
  await page.mouse.move(...await centre(marks.first()));
  await read(1);
  assert.match(await tip.textContent(), /complete/);
  await page.locator('[data-act="record-onward"]').click();
  const restock = page.locator('[data-act="restock"]');
  await restock.waitFor();
  await page.waitForFunction(() => document.querySelector('#world').dataset.at === 'den' && document.querySelector('#veil').hidden);
  await page.waitForFunction(() => !document.querySelector('.trader').getAnimations().length && !document.querySelector('.ware.dealing'));
  await restock.focus();
  const range = await page.evaluate(async () => {
    const trader = document.querySelector('.trader');
    const top = () => trader.getBoundingClientRect().top;
    const positions = [top()];
    const start = performance.now();
    document.querySelector('[data-act="restock"]').click();
    do {
      await new Promise(requestAnimationFrame);
      positions.push(top());
    } while (performance.now() - start < 950);
    return Math.max(...positions) - Math.min(...positions);
  });
  assert.ok(range < 1, 'Shopkeeper moved ' + range + 'px on restock');
  assert.equal(await page.evaluate(() => window.__ninefold.game().shop.visit.restocks), 1);
  assert.ok(await restock.evaluate(el => el === document.activeElement));
  assert.deepEqual(errors, []);
  console.log('Measure wheel, touch, keyboard and restock passed.');
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try { await check(browser); } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
