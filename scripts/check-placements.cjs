/*
 * Run against npm run dev with Playwright available:
 *   node scripts/check-placements.cjs
 * NINEFOLD_URL and NINEFOLD_SIZE select another edition or viewport, as in the press kit.
 */
process.env.NINEFOLD_URL ||= 'http://localhost:5173/';
process.env.NINEFOLD_SCALE ||= '1';
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { open, begin, debug, idle } = require('./press/screens.cjs');

async function check(browser) {
  const page = await open(browser);
  await begin(page, 7, { board: 'labyrinth' });
  await debug(page, false);
  await page.evaluate(async () => {
    const { clearMeasure } = await import('/src/game/challenge.ts');
    const { grantRelic } = await import('/src/game/game.ts');
    window.__ninefold.adopt(game => {
      const stone = { type: 'ordinary', intrinsic: 'stone', color: 'red', baseValue: 10 };
      const board = game.board.map(() => null);
      board[4] = { ...stone, id: 'reflection-source' };
      const engravings = game.engravings.map(() => []);
      engravings[0] = ['looking-glass'];
      const measure = {
        ...clearMeasure(1, game.boardId), kind: 'affliction', severity: 'moderate',
        afflictions: ['stained', 'locked', 'unstable', 'sealed'], unstable: [2],
        stained: [{ pos: 0, color: 'red' }, { pos: 24, color: 'blue' }],
        locked: [{ pos: 1, color: 'blue' }], sealed: [3],
      };
      return {
        ...grantRelic(game, 'the-lodestone'), board, engravings, challenge: { ...game.challenge, measure },
        hand: [{ ...stone, id: 'red' }, { ...stone, id: 'blue', color: 'blue' }],
      };
    });
  });
  const card = page.locator('#hand .card').first();
  const point = pos => page.locator(`.seat[data-pos="${pos}"]`);
  const cue = pos => page.locator('.point-cue').nth(pos);
  async function drag(source, path) {
    const ghost = page.locator('.drag-ghost');
    await source.hover();
    await page.mouse.down();
    for (const pos of path) {
      const box = await point(pos).boundingBox();
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 4 });
      assert.ok(await ghost.isVisible());
      assert.deepEqual(await ghost.evaluate(el => [el, el.querySelector('svg.stone-art')].map(
        node => getComputedStyle(node).opacity)), ['1', '1']);
    }
    await page.mouse.up();
    assert.ok(await ghost.isHidden());
  }
  await card.click();
  await point(0).hover();
  assert.equal(await page.locator('.reflection[data-pos="0"]').count(), 1);
  assert.equal(await page.locator('.challenge-layer .aff.stained').count(), 2);
  assert.equal(await page.locator('.preview-stone').isVisible(), true);
  for (const [pos, expected] of [[0, 'yes'], [1, 'no'], [2, 'yes'], [3, 'no'], [4, ''], [24, 'yes']]) {
    const mark = cue(pos);
    assert.equal(await mark.getAttribute('data-cue'), expected);
    assert.equal(await mark.isVisible(), !!expected);
    if (!expected) continue;
    assert.ok(await mark.locator('.' + expected).isVisible());
    assert.equal(await mark.evaluate(el => getComputedStyle(el).pointerEvents), 'none');
  }

  // Probe the actual paint order. Normally none of these layers participates in hit testing.
  const probe = await page.addStyleTag({ content: `
    .face :is(.challenge-layer, .reflections, .marks, .auspices, .relic-lines, .preview-stone, .point-cue) {
      pointer-events: all !important;
    }` });
  for (const pos of [0, 1, 24]) {
    await point(pos).scrollIntoViewIfNeeded();
    assert.ok(await point(pos).evaluate(el => {
      const r = el.getBoundingClientRect();
      return !!document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)?.closest('.point-cue');
    }), `Artwork covers the answer at point ${pos + 1}`);
  }
  await probe.evaluate(style => style.remove());

  await page.keyboard.press('2');
  assert.equal(await cue(1).getAttribute('data-cue'), 'yes');
  assert.ok(await page.locator('.point-cursor').isVisible());
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('.point-cue:visible').count(), 0);

  // A refused drag explains itself without spending an action. A valid drop still reaches the seat.
  const actions = () => page.evaluate(() => window.__ninefold.game().actions);
  const before = await actions();
  await drag(card, [2, 1]);
  assert.equal(await actions(), before);
  assert.ok(await page.locator('#entry-note').isVisible());
  assert.match(await page.locator('#entry-note').textContent(), /Color Lock/);

  // An exchange is a stone target. Clicking an empty point must agree with the cross.
  await card.click();
  const exchange = page.locator('[data-act="relic"][data-relic="the-lodestone"]');
  await exchange.click();
  assert.equal(await cue(0).getAttribute('data-cue'), 'no');
  assert.equal(await cue(4).getAttribute('data-cue'), 'yes');
  await point(0).click();
  assert.equal(await actions(), before);
  assert.equal(await page.evaluate(() => window.__ninefold.game().board[0]), null);
  await exchange.click();
  assert.equal(await cue(0).getAttribute('data-cue'), 'yes');
  await drag(card, [1, 0]);
  await idle(page);
  assert.equal(await actions(), before - 1);
  assert.equal(await page.evaluate(() => window.__ninefold.game().board[0]?.id), 'red');
  await drag(page.locator('[data-drag="board:0"]'), [3, 7]);
  await idle(page);
  assert.equal(await page.evaluate(() => window.__ninefold.game().board[7]?.id), 'red');
  assert.deepEqual(page.errors, []);
  console.log('Placement cues, layers, keyboard selection, opaque drags and drops passed.');
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try { await check(browser); } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
