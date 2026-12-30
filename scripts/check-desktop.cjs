// Run against the engraved edition with npm run dev and Playwright available.
process.env.NINEFOLD_URL ||= 'http://localhost:5173/';
process.env.NINEFOLD_SCALE ||= '1';
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { open, begin, debug, idle } = require('./press/screens.cjs');

async function check(browser) {
  const page = await open(browser);
  await begin(page, 7);
  await debug(page, false);
  const foot = page.locator('.table-foot');
  const pause = page.locator('.table-pause');
  const press = key => page.keyboard.press(key);
  if (await page.locator('#hand .selected').count()) await press('Escape');
  assert.match(await foot.innerText(), /125 points to go/);

  // Form a line one placement short of a mill.
  await page.evaluate(() => window.__ninefold.adopt(game => {
    const board = game.board.map(() => null);
    const [first, second, ...bag] = game.bag;
    board[0] = { ...first, color: game.hand[0].color };
    board[1] = { ...second, color: game.hand[0].color };
    return { ...game, board, bag };
  }));
  await page.locator('#hand .card').first().click();
  assert.match(await foot.innerText(), /1 scoring move/);
  assert.ok(await foot.locator('.point-key').isHidden());
  await press('1');
  assert.ok(await foot.locator('.point-key').isVisible());
  for (const [width, height] of [[880, 561], [1024, 600], [1366, 768], [1920, 1080]]) {
    await page.setViewportSize({ width, height });
    // Resizing may put the pointer over a different point. Explicitly
    // return to the scoring move before inspecting it.
    await page.locator('.seat.scores').hover();
    assert.ok(await page.locator('.seat.scores').evaluate(el => el === document.activeElement), 'Focus follows the preview');
    await press('i');
    const tip = await page.locator('#tip').boundingBox();
    const frame = await page.locator('.frame').boundingBox();
    assert.ok(tip && tip.x + tip.width < frame.x && tip.y >= frame.y - 1, 'Inspect leaves board and score clear');
    if (height >= 600) {
      const preview = page.locator('.score-preview');
      const box = await preview.boundingBox();
      assert.ok(box && box.x + box.width < frame.x, 'Preview leaves the board clear');
      assert.ok(tip.y >= box.y + box.height - 1, 'Inspect leaves the preview clear');
      assert.match(await preview.innerText(), /Stones/);
      assert.ok(await page.locator('.forecast').isHidden());
    }
    await press('i');
    const bounds = await foot.boundingBox();
    assert.ok(bounds && bounds.y > frame.y + frame.height && bounds.y + bounds.height <= height);
    assert.ok(await foot.evaluate(el => el.scrollWidth <= el.clientWidth + 1));
    await pause.click();
    const resume = page.locator('[data-act="menu-resume"]');
    assert.ok((await resume.boundingBox()).height >= 40);
    assert.ok(await foot.isHidden());
    await resume.click();
    await press('1');
  }
  await press('Enter');
  const strike = await page.locator('.mill-seal').evaluate(seal => {
    const face = document.querySelector('.face').getBoundingClientRect();
    const wheel = seal.getBoundingClientRect();
    const notes = document.querySelector('.score-live').getBoundingClientRect();
    return {
      dx: wheel.x + wheel.width / 2 - face.x - face.width / 2,
      dy: wheel.y + wheel.height / 2 - face.y - face.height / 2,
      clear: notes.right < face.left && notes.height > 0,
    };
  });
  assert.ok(Math.hypot(strike.dx, strike.dy) < 1, 'The scoring seal strikes at board center');
  assert.ok(strike.clear, 'The breakdown stays beside the board');
  await idle(page);
  assert.equal(await page.locator('.mill-seal').count(), 0);
  assert.ok(await page.evaluate(() => window.__ninefold.game().score > 0));
  assert.equal(await page.locator('.score-live').count(), 0);
  assert.ok(await page.locator('.score-preview').isHidden());
  const slip = page.locator('#reckon-slip');
  const points = await page.evaluate(() => window.__ninefold.game().scoreExact);
  assert.equal((await slip.innerText()).replace(/\s+/g, ' '), 'Last score +' + points);
  assert.ok(await page.locator('.degree-live').isHidden());

  // Higher Degrees used to sit directly on top of the last score. Both
  // controls must be independently readable and clickable around the title.
  await page.evaluate(() => window.__ninefold.adopt(game => ({ ...game, degree: 8 })));
  const degree = page.locator('.degree-live');
  assert.match(await degree.innerText(), /Degree VIII/);
  for (const [width, height] of [[1920, 1080], [1366, 768], [1024, 600], [880, 561]]) {
    await page.setViewportSize({ width, height });
    assert.ok(await page.evaluate(() => {
      const box = selector => document.querySelector(selector).getBoundingClientRect();
      const left = box('#reckon-slip'), right = box('.degree-live');
      const plate = box('.instrument');
      const u = plate.width / 480;
      return box('#score').right < left.left && left.right < plate.left + 190 * u &&
        right.left > plate.left + 290 * u && right.right < box('.composure-dial').left;
    }), 'Score and Degree must flank the title at ' + width);
  }
  await page.evaluate(() => window.__ninefold.adopt(game => ({ ...game, degree: 9, round: 9 })));
  assert.equal(await degree.locator('small').innerText(), '1/5 lines');
  assert.equal(await slip.locator('b').innerText(), '+' + points);
  await degree.click();
  await page.locator('.degree-book [data-close]').click();
  await slip.click();
  assert.ok(await page.locator('.reckon-lines .r-mill').isVisible());
  await press('Escape');
  // Off the sheet there is no foot to name the keys, and on a phone no Escape: the Pause key stays.
  for (const [width, height] of [[768, 1024], [390, 844], [844, 390]]) {
    await page.setViewportSize({ width, height });
    assert.ok(await foot.isHidden());
    await pause.click();
    await page.locator('[data-act="menu-resume"]').click();
  }
  assert.deepEqual(page.errors, []);
  console.log('Engraved desktop hints, point inspection, pause, resume and scoring passed.');
}

// Close two lines at once, with a different base on the second arm. The shared corner scores once, on the
// first: 30 + 55 for the first arm, and 20 + 55 + 20 from the Astrolabe for the second, each ×4 by Twin Crown.
// The two awards and their relic multipliers should be legible at center.
async function checkDoubleMill(browser) {
  const page = await open(browser, { tempo: 'measured' });
  await page.setViewportSize({ width: 1024, height: 600 });
  await begin(page, 7, { board: 'classic', device: 'astrolabe' });
  await debug(page, false);
  await page.evaluate(async () => {
    const { createRun } = await import('/src/game/game.ts');
    const game = createRun(7, { board: 'classic', instrument: 'astrolabe', challenges: false, keepsakes: false });
    const stones = [...game.hand, ...game.bag].map(stone => ({
      ...stone, color: 'red', intrinsic: 'stone', type: 'ordinary', enhancements: [], baseValue: 10,
    }));
    const board = game.board.map(() => null);
    for (const pos of [0, 2, 9, 17]) board[pos] = stones.shift();
    const relics = ['empty-throne', 'twin-crown', 'the-keystone'];
    window.__ninefold.adopt(() => ({ ...game, board, hand: stones.splice(0, 4), bag: stones, startingRelic: relics[0],
      relics, auspices: [], target: 500, targetExact: '500' }));
  });
  await page.keyboard.press('1');
  await page.locator('.seat[data-pos="1"]').click();
  for (const [base, award] of [[340, 1020], [380, 1140]]) {
    // The second arm reaches the inner ring. Check before bonuses start.
    const offset = await page.locator('.mill-seal:not(.struck)').evaluate(seal => {
      const face = document.querySelector('.face').getBoundingClientRect();
      const wheel = seal.getBoundingClientRect();
      return Math.hypot(wheel.left + wheel.right - face.left - face.right,
        wheel.top + wheel.bottom - face.top - face.bottom) / 2;
    });
    assert.ok(offset < 1, 'The seal stays centered during stone scoring');
    await page.waitForFunction(([base, award]) => {
      const seal = document.querySelector('.mill-seal.struck');
      if (seal?.querySelector('b').textContent !== String(award)) return false;
      const box = seal.getBoundingClientRect();
      const board = document.querySelector('.face').getBoundingClientRect();
      return Math.abs(box.left + box.right - board.left - board.right) < 2 &&
        Math.abs(box.top + box.bottom - board.top - board.bottom) < 2 &&
        seal.querySelector('.sun-points') && seal.querySelector('.seal-relic') &&
        seal.querySelector('em').textContent === 'Empty Throne ×3' &&
        document.querySelector('.score-entry.current span').textContent === 'Empty Throne' &&
        document.querySelector('.score-math').textContent === base + ' ×3 = ' + award;
    }, [base, award]);
  }
  await page.locator('.celebrating .victory-title').waitFor();
  assert.equal(await page.locator('.celebrating .banner-note').textContent(), '+2160');
  await idle(page);
  assert.equal(await page.evaluate(() => window.__ninefold.game().scoreExact), '2160');
  assert.equal(await page.locator('.mill-seal, .score-live, .sun-work, .seal-relic').count(), 0);
  assert.deepEqual(page.errors, []);
  console.log('Both Double Mill scores, relic breakdown and Measure victory passed.');
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try {
    await check(browser);
    await checkDoubleMill(browser);
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
