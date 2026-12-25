// Run against Vite with Playwright available. Use NINEFOLD_URL for the painted edition.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { debug, idle } = require('./press/screens.cjs');

async function check(browser) {
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(() => localStorage.setItem('ninefold-settings',
    JSON.stringify({ music: 0, effects: 0, still: true, tempo: 'brisk' })));
  await page.goto((process.env.NINEFOLD_URL || 'http://localhost:5173/') + '?debug=1');
  await page.waitForFunction(() => window.__ninefold);
  await debug(page, false);
  const act = name => page.locator('[data-act="' + name + '"]:visible').first().click();
  const box = selector => page.locator(selector).first().boundingBox();
  const resize = async (width, height) => {
    await page.setViewportSize({ width, height });
    await page.mouse.move(0, 0);
    await page.evaluate(() => document.fonts.ready);
  };
  const seat = pos => page.locator('.seat[data-pos="' + pos + '"]');
  const rings = page.locator('.lesson-point');
  const engraved = await page.locator('html.edition-engraved').count();
  if (engraved) {
    await resize(390, 844);
    assert.ok((await box('.study-menu .plate')).height >= 40);
    await resize(1366, 768);
  }
  await act('new-run');
  await act('first-lesson');
  await act('begin-run');
  await page.locator('#reveal').waitFor({ state: 'hidden' });
  assert.equal(await rings.count(), 3);
  await page.keyboard.press('4');
  assert.equal(await rings.count(), 0);
  await page.keyboard.press('1');
  assert.equal(await rings.count(), 3);
  // Reselecting the lesson stone returns to a marked point, even when
  // the cursor is already over another legal destination.
  const focusedPoint = () => page.locator('.seat:focus').getAttribute('data-pos');
  assert.equal(await focusedPoint(), '0');
  await page.keyboard.press('ArrowDown');
  assert.notEqual(await focusedPoint(), '0');
  await page.keyboard.press('1');
  assert.equal(await focusedPoint(), '0');
  await resize(844, 390);
  const tag = await box('.selected .base-value');
  assert.ok(tag.y >= (await box('#hand')).y);
  await resize(768, 1024);
  const note = await box('#lesson-note');
  assert.ok(note.y + note.height <= (await box('.frame')).y);
  if (engraved) {
    await resize(900, 1100);
    const hand = await box('#hand');
    assert.ok(hand.y + hand.height <= 1100);
  }
  await resize(1366, 768);
  for (const pos of [0, 1, 2]) {
    if (pos) await page.locator('.lesson-choice').first().click();
    await seat(pos).click();
    await idle(page);
  }
  for (const [from, to] of [[1, 9], [9, 1]]) {
    await page.locator('[data-drag="board:' + from + '"]').click();
    assert.equal(await rings.count(), 1);
    await seat(to).click();
    await idle(page);
  }
  await page.locator('.kept-sheet').waitFor();
  for (const [width, height] of [[320, 568], [390, 844], [600, 760]]) {
    await resize(width, height);
    const keys = await box('.kept-keys');
    assert.ok(keys.y + keys.height <= (await box('#hand')).y, 'Record overlaps hand at ' + width);
    await act('record-fold');
    await act('record-unfold');
  }
  await resize(390, 844);
  await act('record-onward');
  await page.locator('.ware-gain b:visible').first().waitFor();
  for (const [width, height] of [[320, 568], [768, 1024], [844, 390]]) {
    await resize(width, height);
    assert.ok(await page.locator('.ware-gain b:visible').first().evaluate(el => {
      const rect = el.getBoundingClientRect();
      return rect.right <= innerWidth && el.scrollWidth <= el.clientWidth + 1;
    }), 'Study comparison overflows at ' + width);
  }
  await act('record-open');
  await act('record-onward');
  await act('leave');
  await page.locator('.gift-ware').first().click();
  await page.waitForFunction(() => document.querySelectorAll('.lesson-point').length === 4);
  assert.equal(await page.evaluate(() => window.__ninefold.game().round), 2);
  if (engraved) {
    await resize(320, 568);
    await page.reload();
    await page.waitForFunction(() => window.__ninefold);
    await debug(page, false);
    await page.locator('.study-menu [data-act="continue-attempt"]').waitFor();
    const entries = await page.locator('.study-menu .plate').evaluateAll(keys =>
      keys.map(key => key.clientHeight >= 40 && key.scrollWidth <= key.clientWidth + 1));
    assert.deepEqual(entries, [true, true, true, true]);
    await act('continue-attempt');
    await page.waitForFunction(() => window.__ninefold.game()?.round === 2);
  }
  assert.deepEqual(errors, []);
  console.log('Lesson, record, Workshop and gift passed.');
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try { await check(browser); } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
