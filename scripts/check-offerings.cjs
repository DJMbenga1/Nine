// Run against the Vite development server with Playwright and Chromium.
process.env.NINEFOLD_URL ||= 'http://localhost:5173/';
process.env.NINEFOLD_SCALE ||= '1';
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { open, begin, debug, idle } = require('./press/screens.cjs');

async function check(browser, choice) {
  const page = await open(browser, { tempo: choice === 'invest' ? 'brisk' : 'immediate' });
  await begin(page, 7, { board: 'classic' });
  await debug(page, false);
  const before = await page.evaluate(() => {
    window.__ninefold.adopt(game => {
      const stone = (id, intrinsic = 'stone') => ({ id, type: 'ordinary', color: 'red', intrinsic, baseValue: 10 });
      const board = game.board.map(() => null);
      board[0] = stone('left', 'malachite');
      board[2] = stone('right', 'gold');
      const engravings = game.engravings.map(() => []);
      engravings[0] = ['pyre'];
      engravings[1] = ['pyre', 'pyre'];
      return {
        ...game, board, engravings, money: 4, target: 999999, targetExact: '999999',
        relics: ['gilded-lineage'], auspices: [], hand: [stone('played'), stone('offering')],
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
  // Gold and The Chrysopoeia each earned $1 before the offer.
  assert.equal(await page.locator('#money').textContent(), '$6');
  assert.equal(await malachite.locator('.investment-income').textContent(), 'Purse $4 + $2 from Gold and The Chrysopoeia = $6');
  assert.equal(await malachite.locator('.investment-purse').textContent(), 'After investment $1');
  assert.equal(await page.evaluate(() => window.__ninefold.game().money), 4);
  if (choice === 'escape') await page.keyboard.press('Escape');
  else await malachite.locator('.' + choice).click();
  if (choice === 'invest') await page.locator('.piece[data-pos="2"] > .income-glow').waitFor({ state: 'attached' });
  await idle(page);
  const after = await page.evaluate(() => {
    const game = window.__ninefold.game();
    return [game.actions, game.money, game.board[0].baseValue, game.ashes.map(s => s.id)];
  });
  const paid = choice === 'invest';
  assert.deepEqual(after, [before - 1, paid ? 1 : 6, paid ? 20 : 10, ['offering']]);
  assert.equal(await page.locator('#money').textContent(), paid ? '$1' : '$6');
  assert.deepEqual(page.errors, []);
  await page.close();
  console.log('Keyboard placement, stacked Pyres and Malachite ' + choice + ' passed.');
}

async function checkBurin(browser) {
  const page = await open(browser, { tempo: 'immediate' });
  await begin(page, 7, { board: 'classic' });
  await debug(page, false);
  await page.evaluate(async () => {
    // The vertical mill needs point 9, which the opening deal can seal.
    // Exercise Burin choices on both lines of a valid Double Mill.
    const { clearMeasure } = await import('/src/game/challenge.ts');
    window.__ninefold.adopt(game => {
      const board = game.board.map(() => null);
      const engravings = game.engravings.map(() => []);
      const stones = [...game.hand, ...game.bag].map(s => ({ ...s, color: 'red' }));
      for (const pos of [0, 2, 9, 17]) board[pos] = stones.shift();
      engravings[0] = ['royal', 'royal'];
      engravings[9] = ['gilded', 'gilded'];
      return {
        ...game, board, engravings, target: 999999, targetExact: '999999',
        challenge: { ...game.challenge, measure: clearMeasure(game.round, game.boardId) },
        relics: ['the-self-cutting-burin'], auspices: [], hand: stones.slice(0, 4), bag: stones.slice(4),
      };
    });
    if (!window.__ninefold.act('place', 0, 1)) throw Error('Double placement failed');
  });
  await idle(page);
  const keys = page.locator('button[data-relic="the-self-cutting-burin"][data-arg]');
  const choices = () => keys.evaluateAll(buttons => buttons.map(b => b.dataset.arg).sort());
  const expected = ['0:1:royal', '0:2:royal', '9:17:gilded', '9:1:gilded'];
  assert.deepEqual(await choices(), expected);
  await page.reload();
  await page.waitForFunction('window.__ninefold');
  await page.locator('[data-act="continue-attempt"]').first().evaluate(el => el.click());
  await debug(page, false);
  assert.deepEqual(await choices(), expected);
  await page.locator('button[data-arg="9:17:gilded"]').click();
  await idle(page);
  assert.deepEqual(await choices(), []);
  assert.deepEqual(await page.evaluate(() => window.__ninefold.game().engravings[17]), ['gilded']);
  assert.deepEqual(page.errors, []);
  await page.close();
  console.log('Double Mill Burin offers survived a reload and copied once.');
}

async function checkFinalDiscard(browser) {
  const page = await open(browser, { tempo: 'immediate' });
  await begin(page, 7, { board: 'classic' });
  await debug(page, false);
  const ids = await page.evaluate(() => {
    window.__ninefold.adopt(game => ({
      ...game, actions: 1, target: 60, targetExact: '60', auspices: [],
      relics: ['sundial', 'survivor', 'survivor', 'the-pelican', 'the-pelican', 'the-inkwell'],
      hand: game.hand.map((s, i) => i ? s : { ...s, baseValue: 17 }),
      bag: game.bag.map((s, i) => i ? s : { ...s, baseValue: 10 }),
      memory: { ...game.memory, actionNumber: 3, sundial: { start: 1, exact: '60' } },
    }));
    const game = window.__ninefold.game();
    return [game.hand[0].id, game.bag[0].id];
  });
  await page.keyboard.press('1');
  await page.keyboard.press('d');
  await idle(page);
  const progress = () => page.evaluate(ids => {
    const game = window.__ninefold.game();
    return [game.phase, game.scoreExact, game.relicGrowth?.survivor,
      ...ids.map(id => game.bag.filter(s => s.id === id).map(s => s.baseValue))];
  }, ids);
  const expected = ['shop', '60', 100, [68], [15]];
  assert.deepEqual(await progress(), expected);
  await page.reload();
  await page.waitForFunction('window.__ninefold');
  await page.locator('[data-act="continue-attempt"]').first().evaluate(el => el.click());
  assert.deepEqual(await progress(), expected);
  assert.deepEqual(page.errors, []);
  await page.close();
  console.log('Final Sundial discard, stacked Survivor and Pelican gains survived a reload.');
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try {
    for (const choice of ['invest', 'pass', 'escape']) await check(browser, choice);
    await checkBurin(browser);
    await checkFinalDiscard(browser);
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
