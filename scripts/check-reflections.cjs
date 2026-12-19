// Against npm run dev, run node scripts/check-reflections.cjs with Playwright installed.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const base = process.env.NINEFOLD_URL || 'http://localhost:5173/';

async function play(formation) {
  const { createRun, allStones, grantEngraving, previewPlace, standingLineColors } = await import('/src/game/game.ts');
  const { asOrdinary, arrange } = await import('/tests/helpers.ts');
  const game = asOrdinary(createRun(17, { challenges: false, keepsakes: false }));
  const pieces = allStones(game);
  const points = { simple: [0, 5], linked: [0, 2, 5, 6], 'perfect-ring': [0, 2, 3, 4, 5, 6] }[formation];
  const to = formation === 'simple' ? 2 : 7;
  for (const stone of pieces) stone.color = 'red';
  // Point 1 reflects point 5. Give it enough value to win The Returning Note.
  pieces[points.indexOf(5)].baseValue = 40;
  if (formation === 'perfect-ring') pieces[points.length].intrinsic = 'eternal';
  const state = grantEngraving(arrange(game, {
    hand: [pieces[points.length].id],
    board: Object.fromEntries(points.map((pos, i) => [pos, pieces[i].id])),
    relics: formation === 'linked' ? ['the-returning-note'] : [],
    target: 999999, firstMillScored: true,
  }), 1, 'looking-glass');
  state.completedMills = standingLineColors(state).map(line => line.millId);
  state.scoredLines = state.completedMills.slice();
  const score = previewPlace(state, 0, to);
  window.__ninefold.adopt(() => state);
  const seen = [];
  let previous;
  const observer = new MutationObserver(() => {
    const hot = document.querySelector('.piece.hot, .reflection.hot');
    if (hot && hot !== previous && getComputedStyle(hot).opacity === '1') seen.push(Number(hot.dataset.pos));
    previous = hot;
  });
  observer.observe(document.querySelector('#world'), { subtree: true, attributes: true, attributeFilter: ['class'] });
  window.finishPlayback = () => {
    observer.disconnect();
    return { seen, stuck: !!document.querySelector('.piece.hot, .reflection.hot'), total: String(window.__ninefold.shown()) };
  };
  window.__ninefold.act('place', 0, to);
  return { formation: score.mills[0].formation, exact: score.exact };
}

async function check(browser, edition) {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(() => {
    localStorage.setItem('ninefold-opened', '1');
    localStorage.setItem('ninefold-settings', JSON.stringify({ effects: 0, music: 0, tempo: 'brisk' }));
  });
  await page.goto(new URL(edition + '.html?debug=1', base).href);
  await page.waitForFunction(() => window.__ninefold);
  await page.evaluate(() => { document.querySelector('#dbg-seed').value = '21'; });
  for (const action of ['debug-seed', 'begin-chosen']) {
    await page.locator('[data-act="' + action + '"]').first().evaluate(el => el.click());
  }
  await page.keyboard.press('Space');
  await page.keyboard.press('Space');
  await page.waitForFunction(() => !document.querySelector('#world').inert && !window.__ninefold.busy());
  for (const [formation, positions] of Object.entries({
    simple: [0, 1, 2],
    linked: [0, 7, 6, 1, 2, 1],
    'perfect-ring': [0, 7, 6, 1, 2, 3, 4, 5],
  })) {
    const preview = await page.evaluate(play, formation);
    assert.equal(preview.formation, formation);
    await page.waitForFunction(() => !window.__ninefold.busy() &&
      String(window.__ninefold.shown()) === String(window.__ninefold.game().scoreExact));
    const result = await page.evaluate(() => window.finishPlayback());
    assert.deepEqual(result, { seen: positions, stuck: false, total: preview.exact }, edition + ' ' + formation);
    console.log(edition, formation, result);
  }
  assert.deepEqual(errors, []);
  await page.close();
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try {
    for (const edition of ['engraved', 'painted']) await check(browser, edition);
  } finally {
    await browser.close();
  }
})();
