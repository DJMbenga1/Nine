// Run against the dev server or production preview with Playwright and Chromium.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { debug } = require('./press/screens.cjs');
const base = process.env.NINEFOLD_URL || 'http://localhost:5173/';

async function check(browser, edition, width, height) {
  const page = await browser.newPage({ viewport: { width, height } });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => localStorage.setItem('ninefold-settings',
    JSON.stringify({ still: true, music: 0, effects: 0, tempo: 'immediate' })));
  const key = name => page.locator('[data-act="' + name + '"]:visible').first();
  const act = async name => {
    // Two presses in one place within half a second count as a double press, whose second half some keys ignore.
    await page.waitForTimeout(600);
    await key(name).click();
  };
  const save = () => page.evaluate(() => {
    const name = Object.keys(localStorage).find(k => k.startsWith('ninefold-attempt-'));
    return name && localStorage.getItem(name);
  });
  const open = async () => {
    await page.goto(new URL(edition + '.html?debug=1&balance=playtest-10', base).href);
    await page.waitForFunction(() => window.__ninefold);
    await debug(page, false);
  };
  const confirm = async (action, accept) => {
    const prompt = page.waitForEvent('dialog');
    const click = act(action);
    const dialog = await prompt;
    assert.match(dialog.message(), /Replace your saved Attempt/);
    await (accept ? dialog.accept() : dialog.dismiss());
    await click;
  };
  const pause = async () => {
    await page.locator('#lesson-note:visible').waitFor();
    await act('pause');
  };
  await open();
  await act('new-run');
  await act('first-lesson');
  await act('begin-run');
  await act('ledger');
  await act('close-ledger');
  await page.locator('.lesson-point').first().waitFor();
  await pause();
  await act('save-quit');
  const original = await save();
  assert.equal(JSON.parse(original).attempt.game.lesson.studied, 'simple');
  // Opening Settings in either edition must keep the same save, without carrying debug switches.
  await act('settings');
  await page.locator('.edition-link').click();
  await key('continue-attempt').waitFor();
  assert.equal(new URL(page.url()).search, '?balance=playtest-10');
  assert.equal(await save(), original);
  await open();
  await key('continue-attempt').waitFor();
  await act('new-run');
  await confirm('first-lesson', false);
  await act('begin-studies');
  await confirm('begin-chosen', false);
  await act('title');
  assert.equal(await save(), original);
  await act('continue-attempt');
  await page.locator('.lesson-point').first().waitFor();
  await pause();
  await act('save-quit');
  await act('new-run');
  await confirm('first-lesson', true);
  await act('begin-run');
  await page.locator('.lesson-key').waitFor();
  assert.deepEqual(JSON.parse(await save()).attempt.game.lesson, {});
  await pause();
  await act('menu-leave');
  await act('menu-leave-confirm');
  await key('new-run').waitFor();
  assert.equal(await save(), undefined);
  await open();
  await act('new-run');
  await key('first-lesson').waitFor();
  await act('begin-studies');
  await act('begin-chosen');
  await act('begin-run');
  assert.equal(JSON.parse(await save()).attempt.game.lesson, undefined);
  await act('pause');
  await act('save-quit');
  await act('new-run');
  await key('begin-chosen').waitFor();
  assert.deepEqual(errors, []);
  await page.close();
  console.log(edition, 'lesson resume, cancellation, restart, abandonment and skip passed');
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try {
    await check(browser, 'engraved', 390, 844);
    await check(browser, 'painted', 1366, 768);
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
