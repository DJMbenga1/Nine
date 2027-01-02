// Run against Vite with Playwright available. Use NINEFOLD_URL for the painted edition.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { debug, idle } = require('./press/screens.cjs');

async function check(browser, gift) {
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
  page.setDefaultNavigationTimeout(120000);
  const errors = [];
  const state = () => page.evaluate(() => {
    const g = window.__ninefold.game();
    return [g.round, g.actions, g.board.filter(Boolean).length];
  });
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(() => localStorage.setItem('ninefold-settings',
    JSON.stringify({ music: 0, effects: 0, still: true, tempo: 'brisk' })));
  await page.goto((process.env.NINEFOLD_URL || 'http://localhost:5173/') + '?debug=1');
  await page.waitForFunction(() => window.__ninefold);
  await debug(page, false);
  const act = async name => {
    // Two presses in one place within half a second count as a double press, whose second half some keys ignore.
    await page.waitForTimeout(600);
    await page.locator('[data-act="' + name + '"]:visible').first().click();
  };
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
  assert.match(await page.locator('#lesson-note').innerText(), /Simple Mill/);
  const start = await state();
  await page.keyboard.press('1');
  await seat(0).click();
  assert.deepEqual(await state(), start);
  assert.equal(await rings.count(), 0);
  await act('ledger');
  assert.equal(await page.locator('.lesson-goal .entry-name').innerText(), 'Simple Mill');
  await act('close-ledger');
  assert.equal(await rings.count(), 3);
  await page.keyboard.press('4');
  await seat(0).click();
  assert.deepEqual(await state(), start);
  await page.keyboard.press('1');
  assert.ok(await page.locator('#discard').isDisabled());
  await page.keyboard.press('d');
  assert.equal(await rings.count(), 3);
  // Reselecting a stone brings the keyboard cursor back to a ring.
  const focusedPoint = () => page.locator('.seat:focus').getAttribute('data-pos');
  assert.equal(await focusedPoint(), '0');
  await page.keyboard.press('ArrowDown');
  assert.notEqual(await focusedPoint(), '0');
  await page.keyboard.press('Enter');
  assert.deepEqual(await state(), start);
  await page.keyboard.press('1');
  assert.equal(await focusedPoint(), '0');
  await resize(844, 390);
  const tag = await box('.selected .base-value');
  assert.ok(tag.y >= (await box('#hand')).y);
  await resize(768, 1024);
  const note = await box('#lesson-note');
  const frame = await box('.frame');
  // Painted lays the board beside everything else at this width, the note included.
  assert.ok(engraved ? note.y + note.height <= frame.y : note.x >= frame.x + frame.width);
  assert.ok(note.y >= 0 && note.x + note.width <= 768);
  if (engraved) {
    await resize(900, 1100);
    const hand = await box('#hand');
    assert.ok(hand.y + hand.height <= 1100);
  }
  await resize(1366, 768);
  await seat(7).click();
  assert.deepEqual(await state(), start);
  for (const pos of [0, 1, 2]) {
    if (pos) await page.locator('.lesson-choice').first().click();
    await seat(pos).click();
    await idle(page);
  }
  if (!engraved) {
    // After scoring, the longer score and the Intensity dial share the same row.
    for (const [width, height] of [[667, 375], [768, 375], [1024, 600], [768, 1024]]) {
      await resize(width, height);
      const target = await box('#target');
      const dial = await box('.composure-dial');
      assert.ok(target.x + target.width <= dial.x || target.y + target.height <= dial.y ||
        dial.y + dial.height <= target.y, 'Intensity covers the target at ' + width + 'x' + height);
      for (const selector of ['.stage .frame', '#hand']) {
        const r = await box(selector);
        assert.ok(r.x >= 0 && r.y >= 0 && r.x + r.width <= width && r.y + r.height <= height,
          selector + ' outside ' + width + 'x' + height);
      }
    }
    await resize(1366, 768);
  }
  for (const [from, to] of [[1, 9], [9, 1]]) {
    await page.locator('[data-drag="board:' + from + '"]').click();
    assert.equal(await rings.count(), 1);
    await seat(to).click();
    await idle(page);
  }
  await page.locator('.kept-sheet').waitFor();
  if (!engraved) {
    for (const [width, height] of [[667, 375], [768, 375], [1024, 600], [768, 1024]]) {
      await resize(width, height);
      const totals = await box('.kept-totals');
      const keys = await box('.kept-keys');
      assert.ok(totals.y >= 0 && totals.y + totals.height <= keys.y && keys.y + keys.height <= height,
        'Payment or keys out of reach at ' + width + 'x' + height);
      assert.equal(await page.locator('.kept-totals b').count(), 2);
    }
  }
  for (const [width, height] of [[320, 568], [390, 844], [600, 760]]) {
    await resize(width, height);
    const keys = await box('.kept-keys');
    assert.ok(keys.y + keys.height <= (await box('#hand')).y, 'Record overlaps hand at ' + width);
    await act('record-fold');
    await act('record-unfold');
  }
  await resize(390, 844);
  await act('record-onward');
  const guide = page.locator('.lesson-workshop');
  const confirm = guide.locator('.gift-back');
  const purse = () => page.evaluate(() => window.__ninefold.game().money);
  await guide.locator('.sample-stone').first().waitFor();
  const coins = await purse();
  await resize(320, 568);
  const checkSheet = async () => {
    assert.ok(await guide.evaluate(el => el.scrollWidth <= el.clientWidth + 1));
    const key = await confirm.boundingBox();
    assert.ok(key.y >= 0 && key.y + key.height <= 568);
  };
  await checkSheet();
  assert.ok(await confirm.isDisabled());
  await page.keyboard.press('Escape');
  assert.ok(await guide.isVisible());
  await guide.locator('.sample-stone').first().click();
  assert.equal(await guide.locator('[aria-pressed="true"]').count(), 1);
  assert.ok(await confirm.isDisabled());
  await guide.getByText('Growth', { exact: true }).click();
  // Browsers close a dialog on repeated Escape. Only the key may make the cut, and no Escape may reach the
  // Workshop behind the sheet and raise the menu there.
  for (let i = 0; i < 12; i++) {
    await page.keyboard.press('Escape');
    await page.waitForTimeout(i % 4 * 30);
  }
  await page.waitForTimeout(300);
  assert.ok(await page.locator('#pause').isHidden());
  assert.ok(await guide.isVisible());
  assert.ok(await confirm.isEnabled());
  assert.equal(await guide.locator('[aria-pressed="true"]').count(), 1);
  assert.equal(await page.evaluate(() => window.__ninefold.game().lesson.workshop), undefined);
  await confirm.click();
  const board = guide.locator('.sample-board');
  await board.waitFor();
  assert.equal(await board.locator('button').count(), 5);
  await checkSheet();
  assert.ok(await confirm.isDisabled());
  const markedId = await page.evaluate(() => {
    const g = window.__ninefold.game();
    return g.bag.find(s => s.type === 'ruby').id;
  });
  await guide.getByText('Coffer', { exact: true }).click();
  assert.ok(await confirm.isDisabled());
  await board.locator('[value="2"]').click();
  await board.locator('[value="0"]').press('Enter');
  assert.equal(await board.locator('[aria-pressed="true"]').getAttribute('value'), '0');
  // The second click of a double click lands on the next page's key, and must not close it unread.
  await confirm.dblclick();
  await guide.getByText('Browse the Workshop').waitFor();
  await page.waitForTimeout(600);
  assert.deepEqual(await guide.locator('strong').allTextContents(), ['Growth · Inscription', 'Coffer · Engraving', 'Relic']);
  assert.match(await guide.innerText(), /top left/);
  await checkSheet();
  assert.equal(await purse(), coins);
  await confirm.click();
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
  assert.equal(await guide.count(), 0);
  await act('leave');
  await page.locator('.gift-ware').filter({ hasText: gift }).click();
  await page.locator('.lesson-key').waitFor();
  assert.match(await page.locator('#lesson-note').innerText(), /Double Mill/);
  assert.equal(await rings.count(), 0);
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
  assert.deepEqual(await page.evaluate(() => {
    const g = window.__ninefold.game();
    return [g.hand[0].id, g.hand[0].type, g.engravings[0], g.engravings[2]];
  }), [markedId, 'ruby', ['gilded'], []]);
  await resize(390, 844);
  await page.locator('#lesson-note button').click();
  assert.equal(await page.locator('.lesson-goal .entry-name').innerText(), 'Double Mill');
  const goal = await box('.lesson-goal');
  assert.ok(goal.y >= 0 && goal.y + goal.height <= 844);
  await page.keyboard.press('Escape');
  assert.equal(await rings.count(), 4);
  assert.match(await page.locator('#lesson-note').innerText(), /Growth/);
  assert.equal(await page.locator('.lesson-choice').count(), 1);
  assert.equal(await page.locator('.lesson-growth').getAttribute('data-index'), '0');
  await resize(1366, 768);
  const second = await state();
  await page.keyboard.press('2');
  await seat(0).click();
  assert.deepEqual(await state(), second);
  await page.locator('.lesson-choice').first().dragTo(seat(2));
  assert.deepEqual(await state(), second);
  for (const pos of [1, 0, 3, 4, 2]) {
    await page.locator('.lesson-choice').first().click();
    await seat(pos).click();
    await idle(page);
    if (pos === 1) assert.equal(await page.evaluate(() => window.__ninefold.game().board[1].id), markedId);
  }
  assert.equal(await page.evaluate(() => window.__ninefold.game().roundDoubles), 1);
  const effects = page.locator('.lesson-effects');
  await effects.waitFor();
  assert.equal(await page.locator('.kept-sheet:visible').count(), 0);
  if (engraved) {
    // Leaving mid-explanation keeps the gift, both marks and the following record.
    await page.reload();
    await page.waitForFunction(() => window.__ninefold);
    await debug(page, false);
    await act('continue-attempt');
    await effects.waitFor();
  }
  assert.match(await effects.innerText(), /Growth · \+10 base value/);
  const recap = effects.locator('.lesson-relic');
  const mason = gift === "The Mason's Mark";
  assert.ok((await recap.innerText()).includes(gift));
  const tally = await recap.locator('.lesson-tally > span').allTextContents();
  if (mason) {
    assert.deepEqual(tally, ['top middle +5 (now 35)', 'middle right +5 (now 15)']);
  } else {
    const crown = gift === 'Twin Crown';
    assert.match(await recap.innerText(), crown ? /\+1,620 points/ : /\+1,080 points/);
    assert.deepEqual(tally, crown ? ['Top 255 × 4 = 1,020', 'Right 285 × 4 = 1,140']
      : ['Top 255 × 3 = 765', 'Right 285 × 3 = 855']);
  }
  assert.match(await effects.innerText(), mason ? /top middle grew from 10 to 35/ : /top middle grew from 10 to 30/);
  assert.match(await effects.innerText(), /Pearl/);
  assert.match(await effects.innerText(), /Coffer · \+\$2/);
  assert.match(await effects.innerText(), /top left point/);
  for (const [width, height] of [[320, 568], [390, 844], [844, 390], [1366, 768]]) {
    await resize(width, height);
    const key = await box('.lesson-effects button');
    assert.ok(key.y >= 0 && key.y + key.height <= height);
    assert.ok(await effects.evaluate(el => el.scrollWidth <= el.clientWidth + 1));
  }
  await effects.getByRole('button', { name: 'Continue' }).click();
  await effects.waitFor({ state: 'detached' });
  await act('record-onward');
  assert.equal(await guide.count(), 0);
  assert.equal(await effects.count(), 0);
  await act('leave');
  await act('omen-begin');
  // Use the last action on an empty board to lose the third Measure.
  await page.evaluate(() => window.__ninefold.adopt(game => ({ ...game, actions: 1 })));
  await page.locator('#hand .card').first().click();
  await seat(0).click();
  await idle(page);
  await page.locator('.cutscene, .end-screen, .rewards').first().waitFor();
  for (let i = 0; i < 3 && await page.locator('[data-act="advance-finale"]').count(); i++) {
    await act('advance-finale');
  }
  await page.getByRole('button', { name: /play lesson again/i }).click();
  await act('begin-run');
  await page.locator('.lesson-key').waitFor();
  assert.deepEqual(await state(), start);
  assert.match(await page.locator('#lesson-note').innerText(), /Simple Mill/);
  assert.deepEqual(errors, []);
  await page.close();
  console.log('Formation gates, guided moves, Workshop, ' + gift + ' and lesson retry passed.');
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try {
    for (const gift of ['Twin Crown', 'The First Ember', "The Mason's Mark"]) await check(browser, gift);
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
