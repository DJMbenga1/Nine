// Run against the Vite development server with Playwright and Chromium.
process.env.NINEFOLD_URL ||= 'http://localhost:5173/';
process.env.NINEFOLD_SCALE ||= '1';
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { open, begin, debug, idle } = require('./press/screens.cjs');

async function check(browser) {
  const page = await open(browser, { tempo: 'immediate' });
  await begin(page, 7, { board: 'classic' });
  await debug(page, false);
  const before = await page.evaluate(() => {
    window.__ninefold.adopt(game => {
      const stone = (id, intrinsic = 'stone') => ({ id, type: 'ordinary', color: 'red', intrinsic, baseValue: 10 });
      const board = game.board.map(() => null);
      board[0] = stone('left', 'malachite');
      board[2] = stone('right');
      const engravings = game.engravings.map(() => []);
      engravings[0] = ['pyre'];
      engravings[1] = ['pyre', 'pyre'];
      return {
        ...game, board, engravings, money: 20, target: 999999, targetExact: '999999',
        relics: [], auspices: [], hand: [stone('played'), stone('offering')],
      };
    });
    return window.__ninefold.game().actions;
  });

  // One held confirmation must never press an autofocus button in a new dialog.
  async function confirmOnce(dialog) {
    await page.keyboard.down('Enter');
    assert.ok(await dialog.isVisible(), 'missing choice ' + dialog);
    await page.keyboard.down('Enter');
    await page.keyboard.up('Enter');
    assert.ok(await dialog.isVisible(), 'held Enter skipped ' + dialog);
  }

  await page.keyboard.press('1');
  assert.equal(await page.evaluate(() => document.activeElement.dataset.pos), '1');
  const pyre = page.locator('dialog.pyre-choice');
  await confirmOnce(pyre);
  assert.match(await pyre.locator('legend').textContent(), /×27/);
  await pyre.locator('fieldset button').focus();
  const malachite = page.locator('dialog.malachite-choice');
  await confirmOnce(malachite);
  await malachite.locator('.invest').click();
  await idle(page);
  const after = await page.evaluate(() => {
    const game = window.__ninefold.game();
    return [game.actions, game.money, game.board[0].baseValue, game.ashes.map(s => s.id)];
  });
  assert.deepEqual(after, [before - 1, 15, 20, ['offering']]);
  assert.deepEqual(page.errors, []);
  console.log('Keyboard placement, stacked Pyres and Malachite investment passed.');
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try { await check(browser); } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
