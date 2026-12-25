// A winning Double Mill with a full Satchel, chained multipliers and a mastery rise.
// Run with scripts/engraved/tour.cjs <outDir> double.
const assert = require('node:assert/strict');

module.exports = {
  async double(browser, kit) {
    const page = await kit.open(browser, { tempo: 'brisk' });
    await kit.begin(page, 33, { board: 'classic', device: 'astrolabe' });
    await kit.debug(page, false);
    await page.evaluate(async () => {
      const game = await import('/src/game/game.ts');
      const { progressOf, practiceNeeded } = await import('/src/game/mastery.ts');
      window.__ninefold.adopt((state) => {
        for (const id of ['satchel', 'opening-move', 'spirit-lantern', 'twin-crown', 'monochrome', 'the-mint']) {
          state = game.grantRelic(state, id);
        }
        const layout = game.debugLayout(state, 'double');
        const progress = progressOf(layout);
        progress.practice.double = practiceNeeded('double') - 1;
        return { ...game.setTarget(layout, 2000), progress };
      });
    });
    await page.waitForTimeout(950);
    await kit.answerTray(page);
    const cards = page.locator('#hand .card');
    assert.equal(await cards.count(), 5);
    assert.ok(await cards.evaluateAll((items) => {
      const tray = items[0].closest('.trough').getBoundingClientRect();
      return items.every((item) => {
        const box = item.getBoundingClientRect();
        return box.top >= tray.top && box.bottom <= tray.bottom && box.left >= tray.left && box.right <= tray.right;
      });
    }), 'Satchel stones must fit the tray');
    const move = await page.evaluate(() => window.__ninefold.best());
    assert.equal(move.kind, 'place');
    assert.ok(move.points >= 2000);
    await page.evaluate(() => {
      const log = [];
      const observer = new MutationObserver(() => {
        const active = document.querySelectorAll('.banner:not([hidden]), .mill-seal, .floats .float, .floats .hit, .quip:not([hidden]), [data-act="record-onward"]');
        const text = [...active].filter(el => el.getClientRects().length).map(el =>
          el.matches('.mill-seal') ? el.querySelector('span').innerText + ' ' + el.querySelector('em').innerText : el.innerText,
        );
        if (text.length && text.join() !== log.at(-1)?.join()) log.push(text);
      });
      observer.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['hidden'] });
      window.readScoreLog = () => { observer.disconnect(); return log; };
    });
    await cards.nth(move.a).click();
    await page.mouse.move(2, 2);
    await page.waitForTimeout(650);
    await page.locator(`.seat[data-pos="${move.b}"]`).click();
    await page.mouse.move(2, 2);
    await kit.idle(page);
    await page.waitForSelector('[data-act="record-onward"]');
    const log = await page.evaluate(() => window.readScoreLog());
    console.log(log);
    assert.ok(log.every(entry => entry.length === 1), 'Scoring notices must never overlap');
    assert.match(log.flat().join(' '), /DOUBLE MILL.*Twin Crown.*DOUBLE MILL.*Twin Crown.*Mastery increased.*Target reached.*4080.*Workshop/is);
    await kit.shoot(page, 'double-record');
    return page;
  },
};
