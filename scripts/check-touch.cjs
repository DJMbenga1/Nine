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
    // Two taps with their times written on them, so that a busy machine does not pull them apart.
    const twice = async ([x, y], gap) => {
      const first = Date.now() / 1000;
      for (const at of [first, first + gap / 1000]) {
        await page.waitForTimeout(Math.max(0, at * 1000 - Date.now()));
        await input.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }], timestamp: at });
        await input.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [], timestamp: at + 0.04 });
      }
      await page.waitForTimeout(700);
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

    const state = () => page.evaluate(() => {
      const { phase, money, actions, board, hand, bag, ashes, shop } = window.__ninefold.game();
      return { phase, money, actions, board: board.filter(Boolean).length, stones: hand.length + bag.length, ashes: ashes.length, restocks: shop?.visit?.restocks ?? 0 };
    });
    /** What a finger would press there now. */
    const under = ([x, y]) => page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.closest('button, [data-act]')?.dataset.act ?? '', [x, y]);
    /** A point of the key that the page over it leaves to `cover`. */
    const gap = async (act, cover) => {
      const box = await key(act).boundingBox();
      for (let y = box.y + box.height - 4; y > box.y; y -= 6) for (let x = box.x + box.width - 4; x > box.x; x -= 8) {
        if (await under([x, y]) === cover) return [x, y];
      }
      assert.fail(cover + ' lies nowhere over ' + act);
    };
    const size = async (width, height) => {
      await page.setViewportSize({ width, height });
      await page.waitForTimeout(400);
    };

    // A stone chosen and its point, pressed as fast as a finger can, both answer.
    await size(390, 844);
    let before = await state();
    const open = await page.evaluate(async () => (await import('/src/game/game.ts')).placementTargets(window.__ninefold.game(), 0)[0]);
    const card = await centre(page.locator('#hand .card').first());
    const free = await page.locator('.face .seat[data-pos="' + open + '"]').boundingBox();
    if (!await page.locator('#hand .card').first().evaluate(el => el.matches('.selected, [aria-pressed="true"]'))) await tap(...card);
    await tap(free.x + free.width / 2, free.y + free.height / 2);
    await idle(page);
    assert.equal((await state()).actions, before.actions - 1, 'a quick placement was lost');

    // The Silver Purse: a double tap buys one action, two taps more than half a second apart buy two.
    await page.evaluate(async () => {
      const { grantRelic } = await import('/src/game/game.ts');
      window.__ninefold.adopt(game => ({ ...grantRelic(game, 'the-silver-purse'), money: 30 }));
    });
    await page.waitForTimeout(400);
    const purse = page.locator('[data-relic="the-silver-purse"][data-arg="buy"]').first();
    before = await state();
    await twice(await centre(purse), 150);
    let after = await state();
    assert.deepEqual([after.money, after.actions], [before.money - 3, before.actions + 1], 'a double tap on The Silver Purse');
    await page.evaluate(() => window.__ninefold.adopt(game => ({ ...game, money: 30, memory: { ...game.memory, bought: 0 } })));
    await page.waitForTimeout(400);
    before = await state();
    await twice(await centre(purse), 600);
    after = await state();
    assert.equal(after.actions, before.actions + 2, 'two taps on The Silver Purse');

    // The Pyre asks under the finger that completed the mill.
    let asked = 0;
    for (const pos of [12, 15, 17]) {
      await page.evaluate(async pos => {
        const { boardOf } = await import('/src/game/board.ts');
        window.__ninefold.adopt(game => {
          const red = id => ({ id, type: 'ordinary', color: 'red', intrinsic: 'stone', baseValue: 10 });
          const line = boardOf(game.boardId).mills.find(mill => mill.includes(pos));
          const board = game.board.map((_, at) => at !== pos && line.includes(at) ? red('board' + at) : null);
          const engravings = game.engravings.map((_, at) => at === pos ? ['pyre'] : []);
          return { ...game, board, engravings, completedMills: [], scoredLines: [], ashes: [], hand: game.hand.map((_, i) => red('hand' + i)) };
        });
      }, pos);
      await page.waitForTimeout(400);
      if (!await page.locator('#hand .selected, #hand [aria-pressed="true"]').count()) await tap(...await centre(page.locator('#hand .card').first()));
      await page.evaluate(() => scrollTo(0, 0));
      await page.waitForTimeout(200);
      const last = await page.locator('.face .seat[data-pos="' + pos + '"]').boundingBox();
      const point = [last.x + last.width / 2, last.y + last.height / 2];
      await twice(point, 150);
      assert.ok(await page.locator('dialog.pyre-choice').isVisible(), 'a double tap answered The Pyre');
      assert.equal((await state()).ashes, 0);
      if (await page.evaluate(([x, y]) => !!document.elementFromPoint(x, y)?.closest('dialog button'), point)) asked++;
      await page.keyboard.press('Escape');
      await idle(page);
    }
    assert.ok(asked, 'no key of The Pyre comes up under a point');

    // The key that ends the Attempt comes up under the finger that asked for it.
    const saved = () => page.evaluate(() => Object.keys(localStorage).some(name => name.startsWith('ninefold-attempt-')));
    for (const [width, height, gap] of [[360, 640, 120], [390, 844, 450]]) {
      await size(width, height);
      await press('pause');
      const at = await centre(key('menu-leave'));
      await twice(at, gap);
      assert.ok(await key('menu-leave-confirm').isVisible(), 'a double tap left the question at ' + width + 'x' + height);
      assert.ok(await saved(), 'a double tap ended the Attempt at ' + width + 'x' + height);
      await press('menu-main');
      await press('menu-resume');
    }

    // "To the Workshop" stands where "Start Measure" does.
    await size(360, 640);
    await page.evaluate(async () => {
      const { setTarget } = await import('/src/game/game.ts');
      window.__ninefold.adopt(game => ({ ...setTarget(game, Number(game.scoreExact || game.score) + 10), engravings: game.engravings.map(() => []) }));
    });
    for (let i = 0; i < 9 && (await state()).phase === 'playing'; i++) await step(page);
    await key('record-onward').waitFor();
    await page.waitForFunction(() => !document.querySelector('[data-act="record-onward"]').hasAttribute('aria-disabled'));
    const [onward] = await centre(key('record-onward'));
    const foot = await key('record-onward').boundingBox();
    await twice([onward, foot.y + foot.height - 5], 200);
    await key('leave').waitFor();
    assert.equal((await state()).phase, 'shop', 'a double tap passed the Workshop by');

    // So it does under the dim of a sheet and of the Escape menu, and Restock too.
    await size(390, 844);
    for (const [open, cover] of [['bag', 'backdrop'], ['pause', 'pause-backdrop']]) {
      await press(open);
      await twice(await gap('leave', cover), 150);
      assert.equal(await page.locator('.overlay:visible').count(), 0, open + ' stays open');
      assert.equal((await state()).phase, 'shop', 'a double tap that closed ' + open + ' ended the visit');
    }
    await page.evaluate(() => window.__ninefold.adopt(game => ({ ...game, money: 60 })));
    await press('pause');
    const stand = await gap('restock', 'pause-backdrop');
    await twice(stand, 150);
    assert.equal((await state()).restocks, 0, 'a double tap that closed the Escape menu restocked');
    await twice(stand, 150);
    assert.equal((await state()).restocks, 1, 'a double tap on Restock');
    await twice(await centre(key('restock')), 600);
    assert.equal((await state()).restocks, 3, 'two taps on Restock');

    // The question about a stone to remove comes up where the stones lay.
    await size(360, 640);
    await page.evaluate(() => window.__ninefold.adopt(game => ({
      ...game, bag: Array.from({ length: 12 }, (_, i) => ({ id: 'bag' + i, type: 'ordinary', color: 'blue', intrinsic: 'stone', baseValue: 10 })),
    })));
    await page.waitForTimeout(400);
    before = await state();
    await tap(...await centre(page.locator('.cull-tool')));
    await page.waitForTimeout(700);
    const chips = await page.locator('#overlay [data-act="service-stone"]').evaluateAll(all => all.map(el => el.getBoundingClientRect().toJSON()));
    await page.locator('#overlay [data-act="service-stone"]').first().evaluate(el => el.click());
    const ask = await key('confirm-service').boundingBox();
    await page.locator('#overlay [data-act="service-back"]').evaluate(el => el.click());
    await page.waitForTimeout(300);
    const [x, y] = [ask.x + 40, ask.y + ask.height / 2];
    assert.ok(chips.some(box => x > box.left && x < box.right && y > box.top && y < box.bottom), 'no stone lies under the question');
    await twice([x, y], 150);
    assert.ok(await key('confirm-service').isVisible(), 'a double tap on a stone closed the question');
    assert.equal((await state()).stones, before.stones, 'a double tap on a stone removed it');
    await press('cancel-pick');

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
