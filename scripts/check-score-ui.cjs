// Run with the engraved Vite server. Use the same exact Double Mill for every layout and tempo.
process.env.NINEFOLD_URL ||= 'http://localhost:5173/';
process.env.NINEFOLD_SCALE ||= '1';
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { open, begin, debug, idle } = require('./press/screens.cjs');

async function check(page, width, height, tempo, still, skip) {
  await page.setViewportSize({ width, height });
  await page.emulateMedia({ reducedMotion: still ? 'reduce' : 'no-preference' });
  const expected = await page.evaluate(async tempo => {
    const api = window.__ninefold;
    const { createRun, placeStone, previewPlace } = await import('/src/game/game.ts');
    const { reckon, totalOf } = await import('/src/reckoning.ts');
    const game = createRun(7, { board: 'classic', instrument: 'astrolabe', challenges: false, keepsakes: false });
    const stones = [...game.hand, ...game.bag].map(s => ({
      ...s, color: 'red', intrinsic: 'stone', type: 'ordinary', enhancements: [], baseValue: 10,
    }));
    for (const pos of [0, 2, 9, 17]) game.board[pos] = stones.shift();
    game.hand = stones.splice(0, 4);
    game.bag = stones;
    game.relics = ['empty-throne', 'twin-crown'];
    game.startingRelic = game.relics[0];
    game.auspices = [];
    game.target = 5000;
    game.targetExact = '5000';
    const preview = previewPlace(game, 0, 1);
    const result = placeStone(game, 0, 1);
    const beats = reckon(result);
    window.lines = beats.filter(b => b.kind === 'mill');
    api.tempo(tempo);
    api.adopt(() => game);
    window.issues = new Set();
    window.totals = new Set();
    let previous = 0n;
    function sample() {
      const shown = BigInt(api.shown());
      if (shown < previous || shown > BigInt(result.state.scoreExact)) issues.add('counter ' + previous + ' to ' + shown);
      previous = shown;
      const el = document.querySelector('.mill-seal');
      if (el) {
        const b = el.querySelector('b');
        totals.add(b.textContent);
        for (const text of el.querySelectorAll(':scope > :is(b, span, em)')) {
          if (text.scrollWidth > text.clientWidth + 1) issues.add('overflow ' + text.textContent);
        }
      }
      if (api.busy()) requestAnimationFrame(sample);
    }
    if (!api.act('place', 0, 1) || api.act('place', 0, 1)) throw Error('placement was missed or repeated');
    sample();
    return [preview.exact, totalOf(beats).toString(), result.state.scoreExact];
  }, tempo);
  assert.deepEqual(expected, ['2160','2160','2160']);
  if (skip) {
    await page.locator('.mill-seal').first().waitFor();
    await page.keyboard.press('Space');
  }
  await idle(page);
  const result = await page.evaluate(() => ({
    score: window.__ninefold.game().scoreExact, shown: String(window.__ninefold.shown()),
    debris: document.querySelectorAll('.mill-seal,.score-live,.seal-relic,.piece.hot').length,
    issues: [...issues], totals: [...totals].filter(t => t === '1020' || t === '1140'),
  }));
  console.log(width, height, tempo, { still, skip }, result);
  assert.equal(result.score, expected[0]);
  assert.equal(result.shown, expected[0]);
  assert.equal(result.debris, 0);
  assert.deepEqual(result.issues, []);
  if (!skip) assert.deepEqual(result.totals, ['1020','1140']);
}

// Exercise the real seal between compact endpoints, including the six-digit
// transition and totals well beyond Number.MAX_SAFE_INTEGER.
async function checkRolls(page) {
  const failures = await page.evaluate(async () => {
    const { millSeal } = await import('/src/art/engraved/mill.ts');
    const { formatPoints } = await import('/src/game/points.ts');
    const layer = document.querySelector('.face .floats');
    const failures = [];
    for (const [level, total] of [[2, 999999n], [3, 1000000n], [4, 2000000n], [5, 1000000000n], [6, 10n ** 24n]]) {
      const seal = millSeal(layer, window.lines[0], 1, null, level, []);
      const el = layer.querySelector('.mill-seal');
      const number = el.querySelector('b');
      const windup = level >= 5 ? 480 : 0;
      seal.strike(total, 'Line total', 'finish', '', windup);
      const until = performance.now() + (windup || 200);
      let frameTime;
      do {
        frameTime = await new Promise(requestAnimationFrame);
        if (number.scrollWidth > number.clientWidth + 1) failures.push([level, number.textContent]);
      } while (frameTime < until);
      if (windup) seal.land();
      if (number.textContent !== formatPoints(String(total))) failures.push([level, number.textContent, 'wrong total']);
      seal.remove();
    }
    return failures;
  });
  assert.deepEqual(failures, []);
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try {
    const page = await open(browser);
    await begin(page, 7);
    await debug(page, false);
    // A quiet placement should never start a seal or add points.
    await page.evaluate(() => {
      const api = window.__ninefold;
      if (!api.act('place', 0, 0)) throw Error('Quiet placement refused');
    });
    await idle(page);
    assert.equal(await page.evaluate(() => String(window.__ninefold.shown())), '0');
    assert.equal(await page.locator('.mill-seal, .score-live').count(), 0);
    for (const args of [[390,844,'immediate',false,false], [1280,800,'brisk',false,false],
      [320,568,'measured',true,false], [844,390,'brisk',false,true]]) {
      await check(page, ...args);
      if (args[0] === 390 || args[0] === 1280) await checkRolls(page);
    }
    assert.deepEqual(page.errors, []);
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
