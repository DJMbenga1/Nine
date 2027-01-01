// Run against Vite with Playwright and Chromium. Both editions share one browser profile.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');

const base = process.env.NINEFOLD_URL || 'http://localhost:5173/';
const act = (page, name) => page.locator(`[data-act="${name}"]:visible`).first().evaluate(el => el.click());
const saved = page => page.evaluate(() => {
  const key = Object.keys(localStorage).find(name => name.startsWith('ninefold-attempt-'));
  return key && JSON.parse(localStorage.getItem(key)).attempt;
});

async function check(browser) {
  const context = await browser.newContext();
  const errors = [];
  const dialogs = [];
  const prompt = page => page.locator('dialog.save-dialog[open]');
  async function open(edition) {
    const page = await context.newPage();
    page.on('pageerror', error => errors.push(error.message));
    page.on('dialog', async dialog => {
      dialogs.push(dialog.message());
      await dialog.dismiss();
    });
    await page.addInitScript(() => {
      localStorage.setItem('ninefold-opened', '1');
      localStorage.setItem('ninefold-settings', JSON.stringify({ still: true, music: 0, effects: 0, tempo: 'immediate' }));
    });
    await page.goto(new URL(edition + '.html?debug=1', base).href);
    await page.waitForFunction(() => window.__ninefold);
    return page;
  }

  const first = await open('engraved');
  await act(first, 'new-run');
  await act(first, 'begin-chosen');
  await act(first, 'begin-run');
  const second = await open('painted');
  await act(second, 'continue-attempt');
  const edit = (page, amount) => page.evaluate(money => {
    window.__ninefold.adopt(game => ({ ...game, money }));
  }, amount);
  await edit(first, 123);
  await edit(second, 456);
  assert.equal((await saved(second)).game.money, 123);
  assert.equal(dialogs.length, 1);
  assert.match(dialogs[0], /autosave/);
  await second.keyboard.press('Escape');
  await act(second, 'save-quit');
  assert.match(await prompt(second).innerText(), /Replace/);
  await second.keyboard.press('Escape');
  await prompt(second).waitFor({ state: 'hidden' });
  assert.equal((await saved(second)).game.money, 123);
  await act(second, 'save-quit');
  await prompt(second).getByRole('button', { name: 'Replace' }).click();
  assert.equal((await saved(first)).game.money, 456);
  await first.keyboard.press('Escape');
  await act(first, 'menu-leave');
  await act(first, 'menu-leave-confirm');
  assert.equal((await saved(first)).game.money, 456);
  await act(first, 'continue-attempt');
  assert.equal(await first.evaluate(() => window.__ninefold.game().money), 456);
  // An older tab may be unable to decode a save from a newer release.
  // Choosing New Run and then cancelling must preserve the entire file.
  await first.keyboard.press('Escape');
  await act(first, 'save-quit');
  const future = await first.evaluate(() => {
    const key = Object.keys(localStorage).find(name => name.startsWith('ninefold-attempt-'));
    const text = JSON.stringify({ version: 999, attempt: { future: true } });
    localStorage.setItem(key, text);
    return { key, text };
  });
  await act(first, 'new-run');
  await act(first, 'begin-chosen');
  assert.match(await prompt(first).innerText(), /cannot be read/);
  await prompt(first).getByRole('button', { name: 'Cancel' }).click();
  assert.equal(await first.locator('[data-act="begin-chosen"]:visible').count(), 1);
  assert.equal(await first.evaluate(key => localStorage.getItem(key), future.key), future.text);
  assert.deepEqual(errors, []);
  await context.close();
  console.log('Both editions protected newer saves, confirmed replacement and resumed the chosen game.');
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try { await check(browser); } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
