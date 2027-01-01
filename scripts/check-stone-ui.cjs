// Run with Vite serving the game. Set NINEFOLD_URL to check another build or edition.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { begin, debug, idle } = require('./press/screens.cjs');

async function prism(page) {
  // Form a real mill and follow the grant through the draw and a discard.
  await page.evaluate(() => {
    const api = window.__ninefold;
    api.adopt(g => {
      const stones = [...g.hand, ...g.bag, ...g.board.filter(Boolean)].map(s => ({
        ...s, color: 'red', intrinsic: 'stone', type: 'ordinary', enhancements: [], baseValue: 10,
      }));
      const board = g.board.map(() => null);
      board[0] = stones.shift();
      board[1] = stones.shift();
      return { ...g, board, hand: stones.splice(0, 4), bag: stones, completedMills: [], auspices: [],
        relics: [], target: 1000000, targetExact: '1000000' };
    });
    if (!api.act('place', 0, 2)) throw Error('Placement refused');
  });
  await idle(page);
  const index = await page.evaluate(() => {
    const game = window.__ninefold.game();
    return game.hand.findIndex(s => game.instrument.wilds.includes(s.id));
  });
  assert.ok(index >= 0, 'The Prism should have made a hand stone wild');
  const marked = page.locator('#hand .wild[data-wild="prism"]');
  assert.equal(await marked.count(), 1);
  assert.equal(await marked.getAttribute('data-index'), String(index));
  assert.match(await marked.getAttribute('aria-label'), /Wild from the Prism/);
  assert.ok(await marked.locator('.wild-flag').isVisible());
  assert.equal(await page.locator('.fitting-status').innerText(), 'Slot ' + (index + 1) + ' is wild');
  await marked.hover();
  assert.match(await page.locator('#tip').innerText(), /Wild from the Prism/i);
  await page.locator('#bag-btn').click();
  const inBag = page.locator('#overlay .pick[data-wild="prism"]');
  await inBag.waitFor({ timeout: 3000 });
  assert.match(await inBag.getAttribute('aria-label'), /Wild from the Prism/);
  await page.keyboard.press('Escape');
  await marked.click();
  await page.locator('#discard').click();
  await idle(page);
  assert.equal(await marked.count(), 0);
  assert.equal(await page.evaluate(() => window.__ninefold.game().instrument.wilds.length), 0);
  console.log('Prism grant and discard passed in slot', index + 1);
}

async function stress(page, count) {
  await page.evaluate(count => window.__ninefold.adopt(g => {
    const cuts = ['amber', 'amber', 'amber', 'golden', 'obsidian', 'unstable', 'topaz', 'sapphire', 'onyx',
      'opal', 'magnetic', 'jasper', 'emerald', 'quartz', 'amethyst', 'crown', 'mercury', 'ruby', 'chalcedony', 'hematite', 'lapis'];
    const pool = [...g.hand, ...g.bag, ...g.board.filter(Boolean), ...g.discard];
    const hand = pool.splice(0, count).map((s, i) => {
      const list = [[], cuts.slice(0, 6), ['prism', 'topaz'], cuts, ['prism'], ['chalcedony'], ['sapphire', 'sapphire']][i] || cuts;
      return { ...s, type: list[0] || 'ordinary', enhancements: list.slice(1), color: i === 4 ? 'prismatic' : 'red',
        intrinsic: ['stone', 'moonstone', 'malachite', 'stone', 'crown', 'stone', 'trickster'][i] || 'stone',
        baseValue: [10, 122, 73, 10450][i] || 38 };
    });
    return { ...g, hand, bag: pool, board: g.board.map(() => null), discard: [], tithes: { [hand[1].id]: 25 },
      instrument: { ...g.instrument, wilds: [hand[1].id] }, memory: { ...g.memory, moon: { [hand[1].id]: 2 } } };
  }), count);
  await page.waitForFunction(n => document.querySelectorAll('#hand .card').length === n, count);
  await page.evaluate(() => document.fonts.ready);
  const issues = await page.locator('#hand .card').evaluateAll(cards => {
    const issues = [];
    for (const card of cards) {
      const name = card.querySelector('.name');
      if (name.scrollWidth > name.clientWidth + 1 || name.scrollHeight > name.clientHeight + 1)
        issues.push([card.dataset.index, name.innerText, name.scrollWidth, name.clientWidth]);
      const box = card.getBoundingClientRect();
      const rects = [];
      for (const el of card.querySelectorAll('.name,.base-value,.slot-number,.wild-flag,.moon-charge,.tithe-coin')) {
        const r = el.getBoundingClientRect();
        if (!r.width) continue;
        if (r.left < box.left - 1 || r.right > box.right + 1 || r.bottom > box.bottom + 1 || r.top < box.top - 1)
          issues.push([card.dataset.index, el.className, 'outside']);
        for (const [other, b] of rects)
          if (Math.min(r.right, b.right) - Math.max(r.left, b.left) > 1 && Math.min(r.bottom, b.bottom) - Math.max(r.top, b.top) > 1)
            issues.push([card.dataset.index, el.className, other, 'overlap']);
        rects.push([el.className, r]);
      }
    }
    return issues;
  });
  assert.deepEqual(issues, [], JSON.stringify({ count, ...page.viewportSize(), issues }));
  assert.equal(await page.locator('#hand .wild-flag:visible').count(), count > 4 ? 3 : 2);
}

async function inspect(page) {
  const card = page.locator('#hand .card').nth(3);
  await card.focus();
  await page.keyboard.press('i');
  const tip = page.locator('#tip');
  await tip.waitFor({ state: 'visible', timeout: 2000 });
  assert.equal(await tip.locator('.cut-list p').count(), 19);
  assert.match(await tip.innerText(), /Amber ×3/);
  assert.match(await tip.innerText(), /Hematite/);
  assert.match(await tip.innerText(), /Lapis/);
  const r = await tip.boundingBox();
  const { width, height } = page.viewportSize();
  assert.ok(r.x >= 0 && r.y >= 0 && r.x + r.width <= width && r.y + r.height <= height, JSON.stringify(r));
  if (await tip.evaluate(t => t.scrollHeight > t.clientHeight)) {
    await page.keyboard.press('PageDown');
    assert.ok(await tip.evaluate(t => t.scrollTop > 0));
    await page.keyboard.press('PageUp');
    await page.mouse.wheel(0, 180);
    await page.waitForFunction(() => document.querySelector('#tip').scrollTop > 0, null, { timeout: 2000 });
  }
  await page.keyboard.press('i');
  await card.evaluate(el => el.blur());
}

async function touchInspect(page) {
  // Hold without selecting the card, then swipe up through the complete list.
  const card = page.locator('#hand .card').nth(3);
  await card.scrollIntoViewIfNeeded();
  const c = await card.boundingBox();
  const input = await page.context().newCDPSession(page);
  const touch = (type, x, y) => input.send('Input.dispatchTouchEvent', {
    type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }],
  });
  await touch('touchStart', c.x + c.width / 2, c.y + c.height / 2);
  const tip = page.locator('#tip.touch-tip.scrollable');
  await tip.waitFor({ timeout: 2500 });
  await touch('touchEnd');
  const t = await tip.boundingBox();
  const x = t.x + t.width / 2;
  await touch('touchStart', x, t.y + t.height - 32);
  for (let i = 1; i <= 8; i++) await touch('touchMove', x, t.y + t.height - 32 - i * 24);
  await touch('touchEnd');
  await page.waitForFunction(() => document.querySelector('#tip').scrollTop > 0, null, { timeout: 2000 });
  assert.equal(await card.getAttribute('aria-pressed'), 'false');
  await page.touchscreen.tap(2, 2);
  assert.ok(await tip.isHidden());
  await input.detach();
  console.log('Long press and swipe passed');
}

async function run() {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce', hasTouch: true });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(largeText => {
      localStorage.setItem('ninefold-opened', '1');
      localStorage.setItem('ninefold-settings', JSON.stringify({ largeText, music: 0, effects: 0, still: true, tempo: 'brisk' }));
    }, process.env.NINEFOLD_LARGE === '1');
    await page.goto((process.env.NINEFOLD_URL || 'http://localhost:5173/index.html') + '?debug=1');
    await page.waitForFunction(() => window.__ninefold);
    await begin(page, 7, { board: 'classic', device: 'prism' });
    await debug(page, false);
    await prism(page);
    await page.mouse.move(1, 1);
    for (const [width, height, count] of [[1440, 900, 4], [1440, 900, 5], [1280, 720, 7], [1024, 768, 9],
      [390, 844, 4], [360, 720, 5], [844, 390, 5], [844, 390, 7], [667, 375, 7], [880, 570, 8]]) {
      await page.setViewportSize({ width, height });
      await stress(page, count);
      await inspect(page);
      if (width === 390) await touchInspect(page);
      if (count >= 7) {
        // A grant may move to another slot without a redraw, including a slot out of view.
        const visible = await page.evaluate(() => {
          const tray = document.querySelector('#hand');
          const last = tray.lastElementChild;
          window.__ninefold.adopt(g => ({ ...g, instrument: { ...g.instrument, wilds: [g.hand.at(-1).id] } }));
          const rect = last.getBoundingClientRect();
          const box = tray.getBoundingClientRect();
          return last.isConnected && last.dataset.wild === 'prism' && !tray.children[1].dataset.wild
            && rect.bottom <= box.bottom + 1 && rect.right <= box.right + 1;
        });
        assert.ok(visible, 'The newly wild card should come into view');
      }
      console.log('Hand and inspection passed', width, height, count);
    }
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
}
run().catch(e => { console.error(e); process.exitCode = 1; });
