// Run against the Vite server with Chromium. Count scheduled sounds upstream of the silent test volume.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { open, begin, debug, idle } = require('./press/screens.cjs');

async function check(browser) {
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

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try { await check(browser); } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
