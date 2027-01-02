// Run with Vite and Playwright, in the Engraved edition. NINEFOLD_DEGREE=6 exercises The Weaver's
// eight-relic build, 9 tests all three Seals, and 0 plays the original seed.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { begin, debug, idle } = require('./press/screens.cjs');

async function check(browser) {
  const { engine } = await import('./balance/solver/engine.mjs');
  const degree = Number(process.env.NINEFOLD_DEGREE || 0);
  assert.ok([0, 6, 9].includes(degree), 'Supported replay Degrees are 0, 6 and 9');
  // Degree VI needs a route that ends with eight relics, on a two-line action that is also the
  // Attempt's best, where a relic pays on one line only. A balance change can lose it.
  const win = degree === 6 ? engine.solve(21008, 3, { board: 'weaver', instrument: 'carillon', degree })
    : degree === 9 ? engine.solve(6, 16, { ...engine.fixed, degree }) : engine.solve(1, 16);
  assert.equal(win.status, 'win', 'The recorded seed no longer wins at Degree ' + degree + '. Choose another.');
  const { seed, board, instrument, steps } = win.route;
  // The solver assigns nature gifts automatically. The browser prompts for
  // their recipients, so replay the same choices before leaving the Workshop.
  const recipients = new Map();
  // The solver can buy an Hourglass, changing subsequent action allowances.
  const expectedOpenings = [];
  engine.replay(win.route, (before, step, after) => {
    if (before.phase === 'playing' && before.round > expectedOpenings.length) {
      expectedOpenings.push(before.actions);
    }
    if (!['relic', 'bonus'].includes(step.move[0])) return;
    const changed = after.bag.filter(s => before.bag.some(b => b.id === s.id && b.intrinsic !== s.intrinsic));
    if (changed.length) recipients.set(step, changed.map(s => s.id));
  });
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  // Opt into an animated run to check the actual scoring sequence at either tempo.
  const tempo = process.env.NINEFOLD_TEMPO || 'immediate';
  assert.ok(['immediate', 'brisk', 'measured'].includes(tempo));
  await page.addInitScript(({ tempo: t, degree }) => {
    if (degree) localStorage.setItem('ninefold-degrees-v1', JSON.stringify({ 'classic/astrolabe': degree - 1 }));
    localStorage.setItem('ninefold-opened', '1');
    localStorage.setItem('ninefold-settings', JSON.stringify({ music: 0, effects: 0, still: t === 'immediate', tempo: t }));
  }, { tempo, degree });
  await page.goto((process.env.NINEFOLD_URL || 'http://localhost:5173/') + '?debug=1');
  await page.waitForFunction(() => window.__ninefold);
  await begin(page, seed, { board, device: instrument });
  await debug(page, false);

  const click = selector => page.locator(selector + ':visible').click();
  const act = name => click('[data-act="' + name + '"]');
  const press = key => page.keyboard.press(key);
  // The game drops the second half of a double press in the Workshop.
  const settle = () => page.waitForTimeout(450);
  const game = () => page.evaluate(() => window.__ninefold.game());
  assert.equal((await game()).degree, degree);
  let records = 0;
  const openingActions = [];
  async function record(round) {
    const sheet = page.locator('.kept-sheet');
    await sheet.waitFor();
    if (round <= degree && round % 3 === 0) {
      assert.ok((await sheet.locator('.kept-seal').textContent()).endsWith('→ ' + win.report.measures[round - 1].target));
    }
    // Measure the settled receipt, after the payments slide in and
    // the total returns to its printed size.
    await sheet.evaluate(el => Promise.all(el.getAnimations({ subtree: true })
      .filter(a => ['kept-in', 'purse-line', 'purse-total'].includes(a.animationName))
      .map(a => a.finished)));
    for (const [width, height] of [[1024, 600], [1366, 768]]) {
      await page.setViewportSize({ width, height });
      const problem = await sheet.evaluate(el => {
        const body = el.querySelector('.kept-body');
        const box = el.getBoundingClientRect();
        if (body.scrollHeight > body.clientHeight + 1) return 'Payment overflows';
        if (box.top < 0 || box.bottom > innerHeight) return 'Record outside viewport';
        // The hand and the relic rack must never paint over the payment.
        for (const node of el.querySelectorAll('.kept-purse b, .kept-keys button')) {
          const r = node.getBoundingClientRect();
          const top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
          if (!el.contains(top)) return node.textContent + ' covered by ' + top?.className;
        }
        return null;
      });
      assert.equal(problem, null, problem + ' at ' + width + ' in Measure ' + round);
    }
    await act('record-fold');
    const medal = page.locator('#relics .medal[data-relic]').last();
    const id = await medal.getAttribute('data-relic');
    await medal.click();
    assert.equal(await page.locator('.case-entry.indicated').getAttribute('data-specimen'), id);
    await act('close-case');
    await act('record-unfold');
    await act('record-onward');
    records++;
    console.log('Measure', round, 'complete');
  }

  for (const [index, { move: [kind, a, b, color], invest }] of steps.entries()) {
    const before = await game();
    if (before.phase === 'playing') {
      if (await page.locator('#omen-intro').isVisible()) {
        if (before.round <= degree) assert.match(await page.locator('.seal-rule').innerText(), /distinct line/);
        await press('Enter');
        if (before.round <= degree) {
          assert.match(await page.locator('.degree-live').innerText(), /0\/\d lines/);
          // A relic with a key of its own, such as an action for sale, has the lower margin first.
          if (await page.locator('#relic-tray').isHidden()) await page.locator('.table-foot.seal-foot').waitFor();
          assert.ok(await page.locator('#board-omen').isHidden());
        }
      }
      if (openingActions.length < before.round) {
        openingActions.push(before.actions);
        assert.equal(await page.locator('#actions').textContent(), String(before.actions));
        assert.equal(await page.locator('#pegs .peg').count(), before.actions);
      }
      if (kind === 'return') {
        await click('[data-act="relic"][data-arg="chalcedony:' + a + '"]');
        await idle(page);
        continue;
      }
      if (kind === 'move') await click('.piece[data-pos="' + a + '"]');
      else await press(String(a + 1));
      if (kind === 'discard') await press('d');
      else {
        const seat = page.locator('.seat[data-pos="' + b + '"]');
        if (degree === 6 && index === steps.length - 1) {
          await seat.hover();
          const preview = page.locator('.score-preview');
          await preview.locator('.paired-score').waitFor();
          assert.match(await preview.innerText(), /Twin Crown\s+×4\s+×4/);
          assert.match(await preview.innerText(), /Alchemist's Eye\s+—\s+×2/);
          assert.ok(await preview.evaluate(el => el.scrollHeight <= el.clientHeight + 1));
        }
        await seat.click();
      }
      await idle(page);
      // A scored Malachite waits for an answer before its action plays. Give the one on the route.
      const offer = page.locator('dialog.malachite-choice');
      if (await offer.count()) {
        await offer.locator(invest ? '.invest' : '.pass').click();
        await idle(page);
      }
      const after = await game();
      if (after.phase === 'victory') {
        await page.locator('.cutscene .film-skip').waitFor();
        assert.equal(await page.locator('.film-caption text').first().textContent(),
          degree === 0 ? 'Ordinary' : degree === 6 ? 'Degree VI' : 'Degree IX');
        await press('Enter');
        const reveal = page.getByRole('button', { name: 'Reveal all' });
        if (tempo !== 'immediate' && !await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches)) {
          await reveal.click();
        }
        const prizes = page.locator('.finale-prizes');
        await prizes.waitFor();
        assert.equal(await reveal.count(), 0);
        assert.equal(await prizes.locator('.prize-medal').count(), await prizes.locator('li').count());
        assert.match(await prizes.innerText(), /New ledger page/i);
        assert.match(await prizes.innerText(), /New mastery mark/i);
        await act('advance-finale');
        await page.locator('.end-screen').waitFor();
        // The first win at IX lights the nine fires. Any leaf lies over the record until it is put away.
        const leaf = page.locator('dialog.secret-leaf');
        if (degree === 9) {
          await leaf.waitFor();
          assert.equal(await leaf.locator('h2').textContent(), 'The nine fires');
        }
        while (await leaf.count()) await leaf.locator('button').click();
        await act('record-open');
      }
      // Early input during the Workshop transition used to shift the
      // whole board up, leaving the score dial outside the viewport.
      assert.ok(await page.locator('.track > .table').evaluate(el => {
        const rect = el.getBoundingClientRect();
        return Math.abs(rect.top) < 1 && Math.abs(rect.bottom - innerHeight) < 1;
      }), 'Board shifted in Measure ' + before.round);
      if (after.phase !== 'playing') {
        assert.equal(after.lastMeasure.spare, Math.min(after.actions, degree >= 7 ? 2 : 3));
        assert.equal(after.targetExact, win.report.measures[before.round - 1].target);
        assert.equal(after.scoreExact, win.report.measures[before.round - 1].score);
        await record(before.round);
      }
    } else if (kind === 'leave') {
      await act('leave');
      await page.waitForFunction(r => window.__ninefold.game().round !== r, before.round);
    } else if (kind === 'restock') {
      await settle();
      await act('restock');
      await page.waitForFunction(n => window.__ninefold.game().shop.visit.restocks > n, before.shop.visit.restocks);
    } else {
      const ware = ({ study: 'mastery', cut: 'stone', engrave: 'engraving' })[kind] || kind;
      const offer = '[data-kind="' + ware + '"][data-offer="' + a + '"]';
      const card = page.locator('[data-act="pick-ware"]' + offer + ':visible');
      if (await card.count()) await card.click(); // Cull is a tool above the stand.
      if (kind === 'study') {
        assert.ok(await page.locator('.detail-words').evaluate(el => el.scrollHeight <= el.clientHeight + 1));
      }
      const sign = page.locator('.notice-sign:visible');
      if (await sign.count()) {
        const target = await page.locator('.notice-target b').boundingBox();
        assert.ok((await sign.boundingBox()).x > target.x + target.width, 'Omen overlaps the next target');
      }
      await settle();
      await click('[data-act="buy-ware"]' + offer);
      if (recipients.has(steps[index])) {
        for (const id of recipients.get(steps[index])) await click('[data-act="nature-stone"][data-id="' + id + '"]');
        await act('confirm-nature');
      } else if (kind === 'service') {
        await click('[data-act="service-stone"][data-id="' + b + '"]');
        if (color) await click('[data-act="service-color"][data-color="' + color + '"]');
        await act('confirm-service');
      } else if (kind === 'cut') {
        await settle();
        await click('[data-act="choose-stone"][data-id="' + b + '"]');
      } else if (kind === 'engrave') {
        await click('[data-act="engrave-pos"][data-pos="' + b + '"]');
        await act('confirm-engraving');
      }
      await idle(page);
    }
  }
  assert.equal(records, 9);
  assert.equal(expectedOpenings.length, 9);
  assert.deepEqual(openingActions, expectedOpenings);
  await page.locator('.end-screen').waitFor();
  await act('reckoning');
  const review = page.locator('.reckon-sheet');
  await review.waitFor();
  if (degree === 6) {
    assert.equal((await game()).relics.length, 8);
    for (const [width, height] of [[880, 561], [1024, 600], [1366, 768]]) {
      await page.setViewportSize({ width, height });
      const [first, second] = await review.locator('.r-mill').evaluateAll(lines =>
        lines.map(line => line.getBoundingClientRect().toJSON()));
      assert.ok(second.left > first.right && Math.abs(first.top - second.top) < 1);
      assert.ok(Math.max(first.bottom, second.bottom) <= height);
      assert.ok(await review.evaluate(el => el.scrollWidth <= el.clientWidth + 1));
    }
  }
  await press('Escape');
  assert.deepEqual(errors, []);
  console.log('Nine Measures, eight Workshop visits and the closing record passed.');
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try { await check(browser); } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
