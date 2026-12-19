// Against npm run dev, run node scripts/check-reflections.cjs with Playwright installed.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const base = process.env.NINEFOLD_URL || 'http://localhost:5173/';

const cases = [
  { formation: 'simple', points: [0, 1], to: 2 },
  { formation: 'simple', points: [1, 2], to: 0, ember: true },
  { formation: 'restoration', points: [0, 1], to: 2 },
  { formation: 'exchange', points: [0, 2, 8, 9, 10], from: 9, to: 1, scoring: [0, 1, 2] },
  { formation: 'double', points: [0, 2, 9, 17], to: 1 },
  { formation: 'linked', points: [0, 1, 2, 3], to: 4 },
  { formation: 'reflection', points: [0, 1, 2, 4, 6], to: 5 },
  { formation: 'bridge', points: [6, 7, 0, 22, 23, 16], to: 15 },
  { formation: 'spectrum', points: [0, 1, 2, 8, 9, 10, 16, 17], to: 18 },
  { formation: 'perfect-ring', points: [1, 2, 3, 4, 5, 6, 7], to: 0 },
  { formation: 'simple', points: [0, 5], to: 2, glass: true, scoring: [0, 1, 2] },
  { formation: 'linked', points: [0, 2, 5, 6], to: 7, glass: true, scoring: [0, 1, 2, 6, 7] },
  { formation: 'perfect-ring', points: [0, 2, 3, 4, 5, 6], to: 7, glass: true, scoring: [0, 1, 2, 3, 4, 5, 6, 7] },
];

async function play({ formation, points, from, to, glass, ember }) {
  const { createRun, allStones, grantEngraving, previewPlace, previewMove, standingLineColors } = await import('/src/game/game.ts');
  const { asOrdinary, arrange } = await import('/tests/helpers.ts');
  const game = asOrdinary(createRun(17, { challenges: false, keepsakes: false }));
  const pieces = allStones(game);
  for (const [i, stone] of pieces.entries()) {
    stone.color = formation === 'spectrum' ? ['red', 'blue', 'green'][Math.floor(i / 3)] ?? 'red' : 'red';
  }
  if (ember) pieces[points.length].intrinsic = 'ember';
  if (glass) {
    // Point 1 reflects point 5. Give it enough value to win The Returning Note.
    pieces[points.indexOf(5)].baseValue = 40;
    if (formation === 'perfect-ring') pieces[points.length].intrinsic = 'eternal';
  }
  let state = arrange(game, {
    hand: [pieces[points.length].id],
    board: Object.fromEntries(points.map((pos, i) => [pos, pieces[i].id])),
    relics: glass && formation === 'linked' ? ['the-returning-note', 'the-returning-note'] : [],
    target: 999999, firstMillScored: true,
  });
  if (glass) state = grantEngraving(state, 1, 'looking-glass');
  state.completedMills = standingLineColors(state).map(line => line.millId);
  state.scoredLines = formation === 'restoration' ? [0] : state.completedMills.slice();
  const score = from == null ? previewPlace(state, 0, to) : previewMove(state, from, to);
  window.__ninefold.adopt(() => state);
  const seen = [];
  let previous;
  const observer = new MutationObserver(() => {
    const hot = document.querySelector('.piece.hot, .reflection.hot');
    if (hot && hot !== previous) {
      const style = getComputedStyle(hot);
      // A placement animation or a slow transition can mask the scoring lift.
      if (style.opacity === '1' && Math.abs(new DOMMatrix(style.transform).a) > 1) seen.push(Number(hot.dataset.pos));
    }
    previous = hot;
  });
  observer.observe(document.querySelector('#world'), { subtree: true, attributes: true, attributeFilter: ['class'] });
  window.finishPlayback = () => {
    observer.disconnect();
    return { seen, stuck: !!document.querySelector('.piece.hot, .reflection.hot'), total: String(window.__ninefold.shown()) };
  };
  window.__ninefold.act(from == null ? 'place' : 'move', from ?? 0, to);
  // Brisk playback groups long runs of repeats into one strike per stone.
  const order = score.mills.flatMap(mill => {
    const positions = mill.parts.map(part => part.position);
    return positions.length > 6 ? [...new Set(positions)] : positions;
  });
  for (const bonus of score.bonuses) {
    if (bonus.relic === 'the-returning-note') order.push(score.returning.position);
  }
  return { formations: score.mills.map(m => m.formation), order, exact: score.exact };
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
  for (const test of cases) {
    const preview = await page.evaluate(play, test);
    assert.ok(preview.formations.length && preview.formations.every(id => id === test.formation));
    const expected = test.scoring ?? [...test.points, test.to];
    assert.deepEqual(new Set(preview.order), new Set(expected));
    if (test.ember) assert.deepEqual(preview.order, [0, 0, 0, 1, 2]);
    if (test.glass && test.formation === 'linked') assert.deepEqual(preview.order, [0, 7, 6, 1, 2, 1, 1]);
    await page.waitForFunction(() => !window.__ninefold.busy() &&
      String(window.__ninefold.shown()) === String(window.__ninefold.game().scoreExact), null, { timeout: 60000 });
    const result = await page.evaluate(() => window.finishPlayback());
    assert.deepEqual(result, { seen: preview.order, stuck: false, total: preview.exact }, edition + ' ' + test.formation);
    console.log(edition, test.formation, JSON.stringify(result));
  }
  assert.deepEqual(errors, []);
  await page.close();
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try {
    await Promise.all(['engraved', 'painted'].map(edition => check(browser, edition)));
  } finally {
    await browser.close();
  }
})();
