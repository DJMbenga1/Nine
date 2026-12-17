// Run against the Vite server with Chromium. Count scheduled sounds upstream of the silent test volume.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { open, begin, debug, idle, click } = require('./press/screens.cjs');

async function table(browser) {
  const page = await open(browser, { tempo: 'measured' });
  await begin(page, 7, { board: 'classic' });
  await debug(page, false);
  await page.evaluate(() => {
    window.starts = 0;
    for (const node of [AudioBufferSourceNode, OscillatorNode]) {
      const start = node.prototype.start;
      node.prototype.start = function (...args) {
        window.starts++;
        return start.apply(this, args);
      };
    }
  });
  return page;
}

async function checkSkip(browser) {
  const page = await table(browser);
  for (const input of ['pointer', 'Space', 'Enter']) {
    const audible = await page.evaluate(() => {
      const api = window.__ninefold;
      api.adopt(game => {
        const board = game.board.map(() => null);
        const stones = [...game.bag, ...game.hand, ...game.board.filter(Boolean)].map(s => ({
          ...s, intrinsic: 'gold', type: 'golden', color: 'red', baseValue: 10,
        }));
        board[0] = stones.shift();
        board[1] = stones.shift();
        return { ...game, board, hand: stones.slice(0, 3), bag: stones.slice(3),
          target: 999999, targetExact: '999999', completedMills: [], auspices: [],
          relics: ['brotherhood', 'brotherhood'], engravings: board.map(() => ['gilded']) };
      });
      window.starts = 0;
      if (!api.act('place', 0, 2)) throw Error('Placement refused');
      return window.starts;
    });
    assert.ok(audible > 0, 'The placement should sound, including after a skip');
    // Skip once during scoring and once while the replacement draw is still pending.
    if (input !== 'Space') await page.waitForTimeout(550);
    await page.evaluate(key => {
      if (!window.__ninefold.busy()) throw Error('Expected a count in progress');
      window.starts = 0;
      if (key === 'pointer') {
        document.querySelector('.track > .table').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, isPrimary: true }));
      } else {
        window.dispatchEvent(new KeyboardEvent('keydown', { key: key === 'Space' ? ' ' : key, bubbles: true }));
      }
    }, input);
    await idle(page);
    await page.waitForTimeout(220);
    const [started, shown, score] = await page.evaluate(() => [window.starts, window.__ninefold.shown(), window.__ninefold.game().scoreExact]);
    assert.equal(shown, score);
    assert.equal(started, 0, input + ' scheduled new sounds after skipping');
    console.log(input, 'skipped quietly at', shown);
  }
  assert.deepEqual(page.errors, []);
  await page.close();
}

async function checkWorkshop(browser) {
  const page = await table(browser);
  // One guitar note at the door and one per ware. No footsteps or extra taps.
  await page.evaluate(() => { document.querySelector('#dbg-target').value = '0'; });
  await click(page, 'debug-target');
  await page.waitForFunction(() => window.__ninefold.game().phase === 'shop');
  await page.waitForSelector('.den:not([inert]) .ware');
  const count = await page.locator('#den-wares .ware:not(.sold)').count();
  assert.ok(count > 0);
  await page.waitForFunction(count => window.starts >= count + 1, count, { timeout: 12000 });
  await page.waitForFunction(() => !document.querySelector('.den .ware.dealing'));
  assert.equal(await page.evaluate(() => window.starts), count + 1, 'unexpected extra arrival sounds');

  // Engraved plays a brush immediately on a new ware, at most once every
  // 210 ms. Painted has no inspection sounds in the original Workshop.
  const engraved = await page.evaluate(() => document.documentElement.dataset.edition === 'engraved');
  await page.evaluate(() => {
    const { sound } = window.__ninefold;
    const inspect = sound.inspectWare;
    window.touches = [];
    sound.inspectWare = (voice, id, action) => {
      window.touches.push([id, action]);
      inspect(voice, id, action);
    };
  });
  const cards = page.locator('#den-wares .ware:not(.sold)');
  const ids = await cards.evaluateAll(items => items.map(item => item.dataset.motionId));
  if (engraved) assert.ok(ids.every(Boolean));
  for (let i = 0; i < ids.length; i++) {
    await cards.nth(i).hover();
    await page.waitForTimeout(240);
  }
  await cards.last().locator('.ware-pick').click();
  await page.keyboard.press('1');
  assert.deepEqual(await page.evaluate(() => window.touches), engraved ? [
    ...ids.map(id => [id, 'hover']), [ids.at(-1), 'select'], [ids[0], 'select'], [ids[0], 'hover'],
  ] : []);

  await page.waitForTimeout(240);
  const quick = await cards.evaluateAll(items => {
    window.touches = [];
    for (const card of [items.at(-1), items[0]]) {
      card.dispatchEvent(new PointerEvent('pointerover', { bubbles: true, pointerType: 'mouse' }));
    }
    items[0].querySelector('.ware-pick').click();
    return window.touches;
  });
  assert.deepEqual(quick, engraved ? [[ids.at(-1), 'hover'], [ids[0], 'select']] : []);

  await page.evaluate(() => { window.starts = 0; });
  await click(page, 'restock');
  assert.ok(await page.evaluate(() => window.starts > 0), 'restocking should still sound');
  await page.waitForFunction(() => window.__ninefold.game().shop.visit.restocks === 1);
  // Reset at the click itself so a restock sound before the click is allowed.
  await page.evaluate(() => {
    window.starts = 0;
    document.querySelector('[data-act="leave"]').click();
  });
  await page.waitForFunction(() => window.__ninefold.game().phase === 'playing');
  await page.waitForTimeout(1500);
  assert.equal(await page.evaluate(() => window.starts), 2, 'only the two closing notes should sound on exit');
  console.log('Workshop entry,', count, 'wares, hover and selection, restock and two closing notes');
  assert.deepEqual(page.errors, []);
  await page.close();
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try {
    await checkSkip(browser);
    await checkWorkshop(browser);
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
