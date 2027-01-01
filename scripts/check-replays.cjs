// Run against the Vite development server with Playwright and Chromium.
process.env.NINEFOLD_SCALE ||= '1';
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { open, begin, debug, idle } = require('./press/screens.cjs');

async function check(browser, spectrum, sealed = false) {
  const page = await open(browser, { tempo: 'immediate' });
  await begin(page, 7, { board: 'classic' });
  await debug(page, false);
  await page.evaluate(async ({ spectrum, sealed }) => {
    const { clearMeasure } = await import('/src/game/challenge.ts');
    window.__ninefold.adopt(game => {
      // Build the same spectrum with and without a seal on its blue line.
      if (spectrum) {
        const measure = clearMeasure(game.round, game.boardId);
        if (sealed) Object.assign(measure, { kind: 'affliction', afflictions: ['sealed'], sealed: [9] });
        game = { ...game, challenge: { ...game.challenge, measure } };
      }
      const board = game.board.map(() => null);
      const engravings = game.engravings.map(() => []);
      const stones = [...game.hand, ...game.bag].map(s => ({
        ...s, type: 'ordinary', enhancements: [], color: 'red', baseValue: 10, intrinsic: 'stone',
      }));
      const completedMills = spectrum ? [0, 4] : [0];
      const relics = spectrum ? ['three-principles', 'three-principles', 'compound-interest']
        : ['the-returning-note', 'the-returning-note'];
      for (const pos of [0, 1, 2]) board[pos] = stones.shift();
      if (spectrum) {
        for (const pos of [8, 9, 10]) board[pos] = { ...stones.shift(), color: 'blue' };
        for (const pos of [16, 17]) board[pos] = { ...stones.shift(), color: 'green' };
        Object.assign(stones[0], { color: 'green', intrinsic: 'gold', type: 'sapphire', enhancements: ['sapphire'] });
        engravings[18] = ['discovery', 'discovery'];
      } else {
        board[3] = stones.shift();
        board[7] = { ...stones.shift(), color: 'blue' };
        Object.assign(board[0], { baseValue: 40, type: 'unstable', enhancements: ['unstable'] });
        engravings[0] = ['crucible'];
      }
      return {
        // Red can be carried by The Living Board. Its first score is a replay, not a direct completion.
        ...game, board, engravings, completedMills, scoredLines: spectrum ? [4] : completedMills, firstMillScored: true,
        // Exercise both storage paths. Only the Returning Note is a new personal best.
        ...(spectrum ? { highestAction: 75000, highestExact: '75000' } : {}),
        target: 999999, targetExact: '999999', auspices: [], relics, money: 10, interestRemainder: 0,
        hand: stones.slice(0, 3), bag: stones.slice(3),
      };
    });
    if (!window.__ninefold.act('place', 0, spectrum ? 18 : 4)) throw Error('Placement failed');
  }, { spectrum, sealed });
  await idle(page);
  const summary = () => page.evaluate(() => {
    const g = window.__ninefold.game();
    return [g.money, g.interestRemainder, g.ashes.map(s => s.baseValue).sort((a, b) => a - b), g.completedMills,
      g.scoredLines, g.memory.replayedLines ?? []];
  });
  const expected = sealed ? [17, 7, [], [0, 8], [4, 8], []] : spectrum
    ? [19, 9, [], [0, 4, 8], [4, 8], [0, 4, 8]]
    : [10, 0, [], [1], [0, 1], []];
  assert.deepEqual(await summary(), expected);
  await page.reload();
  await page.waitForFunction('window.__ninefold');
  await page.locator('[data-act="continue-attempt"]').first().evaluate(el => el.click());
  assert.deepEqual(await summary(), expected);
  await page.locator('[data-act="reckoning"]').first().evaluate(el => el.click());
  const sheet = page.locator('.reckon-sheet');
  await sheet.waitFor({ state: 'visible', timeout: 5000 });
  if (spectrum) {
    const purse = await sheet.locator('.reckon-purse').innerText();
    assert.equal(purse.match(/Discovery/g)?.length, 1);
    assert.ok(purse.includes(sealed ? '+$7' : '+$9'));
  } else {
    assert.equal((await sheet.innerText()).match(/shattered and is gone for the rest of this Attempt/g)?.length, 1);
  }
  assert.deepEqual(page.errors, []);
  await page.close();
  console.log((spectrum ? 'Three Principles' : 'Returning Note') + ' state and reckoning survived reload.');
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try {
    await check(browser, false);
    await check(browser, true);
    await check(browser, true, true);
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
