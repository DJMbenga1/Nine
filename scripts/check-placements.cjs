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
  // With nothing selected, only the sealed point keeps its cross.
  assert.equal(await cue(3).getAttribute('data-cue'), 'no');
  assert.ok(await cue(3).locator('.no').isVisible());
  assert.equal(await page.locator('.point-cue:visible').count(), 1);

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
  // A favored point can also carry several cuts. Check the printed result, since the
  // engraved edition converts ordinary SVG colors to ink after the view draws them.
  await page.evaluate(() => window.__ninefold.adopt(game => ({
    ...game,
    auspices: [{ pos: 4, kind: 'lamp' }],
    engravings: game.engravings.map((cuts, pos) => pos === 4 ? ['royal', 'echo'] : cuts),
  })));
  const inlay = page.locator('.auspice[data-pos="4"]');
  const cuts = page.locator('.engrave[data-pos="4"]');
  assert.equal(await cuts.count(), 2);
  assert.ok(await inlay.evaluate(async el => {
    const { ENAMEL } = await import('/src/art/palette.ts');
    const gold = document.createElement('span');
    gold.style.color = ENAMEL.gold;
    el.append(gold);
    const color = getComputedStyle(gold).color;
    gold.remove();
    return [...el.querySelectorAll('path')].some(c => getComputedStyle(c).fill === color);
  }), 'The press removed the gold from the Auspice');
  const face = await page.locator('.face').boundingBox();
  assert.ok((await cuts.first().boundingBox()).width > face.width * .035);

  // Fill both an occupied outer corner with an Auspice and a plain interior point.
  // Check every increment and the maximum size during fresh-cut and scoring pulses.
  const stacks = await page.evaluate(async () => {
    const { ENGRAVING_IDS } = await import('/src/game/defs.ts');
    return ENGRAVING_IDS.map((_, i) => {
      window.__ninefold.adopt(game => ({
        ...game,
        engravings: game.engravings.map((cuts, pos) => pos === 4 || pos === 8 ? ENGRAVING_IDS.slice(0, i + 1) : cuts),
      }));
      return [4, 8].map(pos => Array.from(document.querySelectorAll(
        `.engrave[data-pos="${pos}"], .auspice[data-pos="${pos}"]`
      ), el => {
        const { x, y, width } = el.getBoundingClientRect();
        const pulse = Number(getComputedStyle(el).getPropertyValue('--cut-pulse')) || 1;
        return { x: x + width / 2, y: y + width / 2, width, peak: width * pulse };
      }));
    });
  });
  for (const [i, points] of stacks.entries()) {
    for (const [j, boxes] of points.entries()) {
      assert.equal(boxes.length, i + 1 + (j === 0 ? 1 : 0));
      if (i) assert.ok(boxes[0].width < stacks[i - 1][j][0].width, 'Cuts should shrink as the stack grows');
      for (const [index, a] of boxes.entries()) {
        assert.ok(a.x - a.width / 2 >= face.x - .1 && a.x + a.width / 2 <= face.x + face.width + .1);
        assert.ok(a.y - a.width / 2 >= face.y - .1 && a.y + a.width / 2 <= face.y + face.height + .1);
        for (const b of boxes.slice(index + 1)) {
          const distance = Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
          assert.ok(distance >= (a.peak + b.peak) / 2, `Overlapping marks with ${i + 1} engravings`);
        }
      }
    }
  }
  assert.deepEqual(page.errors, []);
  console.log('Placement cues, layers, keyboard selection, opaque drags and drops passed.');
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try { await check(browser); } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
