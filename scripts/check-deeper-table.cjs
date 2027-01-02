// The table of a Deeper Measure under a keyboard and under a finger. Run against Vite with Playwright.
// Use NINEFOLD_URL for the painted edition.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { begin, debug, grant } = require('./press/screens.cjs');

const size = { desktop: { viewport: { width: 1440, height: 900 } }, phone: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } };

/** A Deeper Measure, The Hourglass unless another is named, open on the screen with what `give` changes in it. */
async function table(browser, kind, give = {}, id = 'hourglass') {
  const page = await (await browser.newContext(size[kind])).newPage();
  page.errors = [];
  page.on('pageerror', error => page.errors.push(error.message));
  page.setDefaultTimeout(20000);
  await page.addInitScript(() => {
    localStorage.setItem('ninefold-opened', '1');
    localStorage.setItem('ninefold-settings', JSON.stringify({ music: 0, effects: 0, still: true, tempo: 'immediate' }));
  });
  await page.goto((process.env.NINEFOLD_URL || 'http://localhost:5173/') + '?debug=1&found');
  await page.waitForFunction(() => window.__ninefold);
  await begin(page, 21, { board: 'classic', device: 'scribe' });
  await debug(page, false);
  await grant(page, (game, _, [give, id]) => {
    let g = game.createRun(21, { degree: 5, instrument: 'scribe', keepsakes: false });
    while (g.round < 3) g = game.leaveShop(game.setTarget(g, 0));
    g = { ...game.setTarget(g, 0), pendingNatures: [], wager: { round: 3, id } };
    g = { ...g, strip: { marks: [{ pos: 4, color: 'red' }, { pos: 6, color: 'blue' }], chosen: [0, 1] } };
    g = game.descend(g);
    return { ...g, descent: { ...g.descent, ...give } };
  }, [give, id]);
  await page.locator('dialog.dp-table[open]').waitFor();
  return page;
}
const focused = page => page.evaluate(() => document.activeElement?.dataset.deep);
const placed = page => page.evaluate(() => window.__ninefold.game().descent.board.filter(Boolean).length);

(async () => {
  const browser = await chromium.launch();
  try {
    const page = await table(browser, 'desktop');
    const at = name => page.locator(`[data-deep="${name}"]`);
    // The ink to come stands on its points.
    assert.equal(await page.locator('.dp-ink .ink-mark').count(), 2);
    assert.match(await at('seat-4').getAttribute('aria-label'), /red ink returns here with the second placement or slide from now/);
    // Focus stays where the player left it, and goes back to the hand after an action.
    for (const point of [0, 2]) {
      await at('hand-2').press('Enter');
      assert.equal(await focused(page), 'hand-2');
      await at('seat-' + point).press('Enter');
      assert.equal(await focused(page), 'hand-0');
      assert.match(await page.locator('#dp-forecast').textContent(), /^\+\d/);
    }
    assert.ok(await placed(page) >= 2);
    await at('quit').press('Enter');
    assert.equal(await focused(page), 'cancel');
    await page.keyboard.press('Enter');
    assert.equal(await focused(page), 'quit');
    await at('hand-1').press('Enter');
    await at('discard').press('Enter');
    assert.equal(await focused(page), 'hand-0');
    assert.deepEqual(page.errors, []);

    // With a mouse no ring is drawn round the first stone, which would look chosen.
    const mouse = await table(browser, 'desktop');
    await mouse.locator('[data-deep="hand-1"]').click();
    await mouse.locator('[data-deep="seat-0"]').click();
    assert.ok(await placed(mouse) >= 1);
    assert.equal(await mouse.locator('.dp-hand button:focus-visible, .dp-hand .selected').count(), 0);
    // While it rests on the point, the line keeps what the action scored.
    await mouse.waitForTimeout(300);
    assert.match(await mouse.locator('#dp-forecast').textContent(), /^\+\d/);
    await mouse.locator('[data-deep="seat-4"]').hover();
    assert.match(await mouse.locator('#dp-forecast').textContent(), /^Point 5/);

    // The Curator offers two stones for a discard.
    const keys = page => page.locator('.dp-actions button', { hasText: /^(Draw|Discard)/ });
    const curator = await table(browser, 'desktop', { relics: ['the-curator'] }, 'mirror');
    await curator.locator('[data-deep="hand-0"]').click();
    assert.equal(await keys(curator).count(), 3);
    const left = () => curator.evaluate(() => window.__ninefold.game().descent.bag.length);
    const bag = await left();
    await keys(curator).last().click();
    assert.equal(await left(), bag - 1);

    // The keys to discard go with the last action.
    const last = await table(browser, 'desktop', { actions: 0, completedMills: [0], relics: ['the-curator'] }, 'mirror');
    assert.equal(await last.locator('.dp-status').textContent(), '1 standing mill');
    await last.locator('[data-deep="hand-0"]').click();
    assert.equal(await keys(last).count(), 0);

    // The Wake's pull is offered by name after the last action, and can be skipped.
    const stone = (id, color) => ({ id, color, type: 'ordinary', intrinsic: 'stone', baseValue: 10 });
    const board = Array(17).fill(null);
    for (const [at, color] of [[3, 'red'], [5, 'blue'], [8, 'green']]) board[at] = stone('b' + at, color);
    const wake = await table(browser, 'desktop', { relics: ['the-wake'], actions: 1, auspices: [], board });
    await wake.locator('[data-deep="seat-8"]').click();
    await wake.locator('[data-deep="seat-9"]').click();
    assert.equal(await wake.locator('.dp-note').textContent(), 'The Wake · Choose a stone to pull into point 9 for free.');
    assert.equal(await wake.locator('.dp-spot.legal').count(), 1);
    await wake.locator('.dp-actions button', { hasText: 'Skip pull' }).click();
    assert.equal(await wake.evaluate(() => window.__ninefold.game().wager.loss.reason), 'actions');

    // A finger held on a point reads it. A tap plays it.
    const phone = await table(browser, 'phone');
    await phone.locator('[data-deep="hand-0"]').tap();
    const spot = phone.locator('[data-deep="seat-0"]');
    await spot.scrollIntoViewIfNeeded();
    const box = await spot.boundingBox();
    const cdp = await phone.context().newCDPSession(phone);
    const finger = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    const before = await placed(phone);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [finger] });
    await phone.waitForTimeout(800);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await phone.waitForTimeout(300);
    assert.equal(await placed(phone), before, 'a long press placed a stone');
    assert.match(await phone.locator('#dp-forecast').textContent(), /points · .* left/);
    await spot.tap();
    await phone.waitForTimeout(300);
    assert.equal(await phone.locator('.dp-hand button:focus-visible').count(), 0);
    assert.ok(await placed(phone) > before, 'a tap placed nothing');
    assert.deepEqual(phone.errors, []);
    console.log('A Deeper Measure keeps the focus through its turns, and a long press reads a point without playing to it.');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
