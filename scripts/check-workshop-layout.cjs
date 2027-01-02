// Run against the Vite dev server with Playwright and Chromium.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');

const base = process.env.NINEFOLD_URL || 'http://localhost:5173/';
const sizes = [
  [320, 600], [360, 740], [390, 844], [660, 820], [700, 900], [720, 900],
  [768, 1024], [800, 600], [844, 390], [1024, 600], [1280, 720], [1440, 900],
];

async function check(browser, edition) {
  const page = await browser.newPage({ viewport: { width: 1024, height: 768 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(() => {
    localStorage.setItem('ninefold-opened', '1');
    localStorage.setItem('ninefold-settings', JSON.stringify({ still: true, music: 0, effects: 0, tempo: 'immediate' }));
  });
  await page.goto(new URL(edition + '.html?debug=1', base).href, { waitUntil: 'domcontentloaded', timeout: 90000 });
  await page.waitForFunction(() => window.__ninefold);
  await page.evaluate(() => {
    document.querySelector('#dbg-seed').value = '1';
    for (const act of ['debug-seed', 'begin-chosen', 'begin-run']) {
      document.querySelector('[data-act="' + act + '"]')?.click();
    }
  });
  await page.keyboard.press('Backquote');
  await page.waitForFunction(() => window.__ninefold.game() && !window.__ninefold.busy());
  await page.evaluate(async () => {
    const { leaveShop, setTarget } = await import('/src/game/game.ts');
    window.__ninefold.adopt(game => setTarget({ ...leaveShop(setTarget(game, 0)), money: 7654321 }, 0));
  });
  await page.evaluate(() => document.querySelector('[data-act="record-onward"]')?.click());
  await page.locator('.den .notice-more').waitFor();
  await page.evaluate(() => document.fonts.ready);

  // The rules can cover the selected purchase. Shortcuts must stay on the
  // page being read, including after moving focus with the keyboard.
  const rules = page.locator('.den .notice-more');
  await rules.evaluate(button => button.click());
  assert.equal(await rules.getAttribute('aria-expanded'), 'true');
  const purchase = page.locator('#ware-detail .ware-buy[data-act="buy-ware"]');
  await purchase.evaluate(button => button.addEventListener('click', () => { window.boughtBehindRules = true; }));
  await page.keyboard.press('b');
  assert.equal(await page.evaluate(() => !!window.boughtBehindRules), false);
  assert.equal(await rules.getAttribute('aria-expanded'), 'true');
  await page.keyboard.press('Escape');
  assert.equal(await rules.getAttribute('aria-expanded'), 'false');

  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(250); // allow the responsive Workshop to remount
    const problems = await page.evaluate(async () => {
      function speak() {
        const speech = document.querySelector('#speech');
        speech.textContent = 'This far Beyond the Ninth. Very well: I shall show you the book. You will find it in Settings. Read it twice.';
        speech.hidden = false;
        return speech;
      }
      speak();
      await document.fonts.ready;
      // His own greeting can end during that wait and take the slip with it, so show it again and measure at once.
      const speech = speak();
      const slip = speech.getBoundingClientRect();
      const problems = [];
      if (!slip.width || !slip.height || slip.left < -1 || slip.right > innerWidth + 1) problems.push('speech outside');
      const purse = document.querySelector('.den-purse p').getBoundingClientRect();
      const restock = document.querySelector('.restock-key').getBoundingClientRect();
      if (purse.right > restock.left + 1 && purse.bottom > restock.top + 1 && purse.top < restock.bottom) {
        problems.push('purse ends at ' + purse.right + ', restock starts at ' + restock.left);
      }
      for (const button of document.querySelectorAll('.den button:not([disabled])')) {
        const r = button.getBoundingClientRect();
        if (!r.width || !r.height) continue;
        if (r.left < -1 || r.right > innerWidth + 1) problems.push('outside ' + button.dataset.act);
        if (r.left < slip.right && r.right > slip.left && r.top < slip.bottom && r.bottom > slip.top) {
          problems.push('speech covers ' + button.dataset.act);
        }
      }
      return problems;
    });
    assert.deepEqual(problems, [], edition + ' ' + width + 'x' + height + ' ' + problems.join(', '));
  }
  assert.deepEqual(errors, []);
  await page.close();
  console.log(edition, sizes.length, 'Workshop sizes passed.');
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try {
    for (const edition of ['painted', 'engraved']) await check(browser, edition);
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
