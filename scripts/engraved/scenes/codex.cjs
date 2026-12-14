/*
 * The Codex read through, for the engraved edition's plate VIII: every part, the longest ones at their
 * middle and their end, the Omens met and not yet met, the find with something and with nothing to show,
 * and a line of the contents under the hand and under the focus. Loaded by ../tour.cjs:
 *   node scripts/engraved/tour.cjs <outDir> codexPages codexFind codexMet
 */
const path = require('path');

const PARTS = ['opening', 'lineage', 'practice', 'terms', 'traditions', 'stones', 'inscriptions', 'relics', 'boards', 'formations', 'omens'];

/** Opens the Codex from the study. */
async function openCodex(browser, kit, met) {
  const page = await kit.open(browser);
  if (met) await page.evaluate((ids) => localStorage.setItem('ninefold-omens-met', JSON.stringify(ids)), met);
  await kit.debug(page, false);
  await kit.click(page, 'codex');
  await page.waitForTimeout(1200);
  return page;
}

/** Turns to a part by its line in the contents, as a reader would, and waits for the page to come to rest. */
async function turnTo(page, kit, id) {
  await kit.click(page, 'codex-go', `[data-page="${id}"]`);
  // A long way through the book takes the frame a second and a half to scroll.
  await page.waitForTimeout(2000);
}

/** Reads on down a part: `at` is how far through it, 0 its head and 1 its foot. */
async function readOn(page, id, at) {
  await page.evaluate(([part, t]) => {
    const article = document.querySelector(`#codex-${part}`);
    const frame = article?.closest('.codex-reading') ?? document.scrollingElement;
    if (!article || !frame) return;
    const top = article.offsetTop + (article.offsetHeight - frame.clientHeight) * t;
    frame.scrollTo({ top: Math.max(article.offsetTop, top), behavior: 'instant' });
  }, [id, at]);
  await page.waitForTimeout(500);
}

async function picture(page, kit, name) {
  const file = path.join(kit.OUT, `${name}.jpg`);
  await page.screenshot({ path: file, type: 'jpeg', quality: 88 });
  console.log(`saved ${path.relative(process.cwd(), file)}`);
}

module.exports = {
  async codexPages(browser, kit) {
    const page = await openCodex(browser, kit);
    for (const [i, id] of PARTS.entries()) {
      await turnTo(page, kit, id);
      await kit.shoot(page, `30-codex-${String(i + 1).padStart(2, '0')}-${id}`);
    }
    for (const [id, at] of [['lineage', 0.5], ['terms', 0.5], ['inscriptions', 0.5], ['relics', 0.5], ['relics', 1], ['omens', 0.55], ['omens', 1]]) {
      await readOn(page, id, at);
      await kit.shoot(page, `31-codex-${id}-${Math.round(at * 100)}`);
    }
    // The very end of the book.
    await page.evaluate(() => { const f = document.querySelector('.codex-reading'); f?.scrollTo({ top: f.scrollHeight, behavior: 'instant' }); });
    await page.waitForTimeout(400);
    await kit.shoot(page, '31-codex-end');
    return page;
  },
  async codexMet(browser, kit) {
    const { OMEN_IDS } = await (async () => {
      const probe = await kit.open(browser);
      const ids = await probe.evaluate(async () => (await import('/src/game/omens.ts')).OMEN_IDS);
      await probe.close();
      return { OMEN_IDS: ids };
    })();
    const page = await openCodex(browser, kit, OMEN_IDS.filter((_, i) => i % 3 !== 1));
    await turnTo(page, kit, 'omens');
    await readOn(page, 'omens', 0.62);
    await kit.shoot(page, '32-codex-omens-met');
    await readOn(page, 'omens', 1);
    await kit.shoot(page, '32-codex-omens-met-end');
    return page;
  },
  async codexFind(browser, kit) {
    const page = await openCodex(browser, kit);
    await page.locator('#codex-find').fill('pearl');
    await page.waitForTimeout(600);
    await kit.shoot(page, '33-codex-find-pearl');
    await page.locator('#codex-find').fill('the');
    await page.waitForTimeout(600);
    await kit.shoot(page, '33-codex-find-the');
    await page.locator('#codex-find').fill('a word nobody wrote');
    await page.waitForTimeout(600);
    await kit.shoot(page, '33-codex-find-nothing');
    await page.locator('#codex-find').fill('');
    await page.waitForTimeout(400);
    // A line of the contents under the hand, while the frame shows another part.
    await turnTo(page, kit, 'boards');
    await page.locator('[data-act="codex-go"][data-page="relics"]').hover();
    await page.waitForTimeout(400);
    await picture(page, kit, '34-codex-hover');
    // The focus walked by the keyboard, into the frame, and the frame read on with the keys.
    await page.mouse.move(2, 2);
    await page.locator('#codex-find').focus();
    await page.keyboard.press('Tab');
    await page.waitForTimeout(300);
    await picture(page, kit, '34-codex-focus-frame');
    for (let i = 0; i < 3; i++) await page.keyboard.press('PageDown');
    await page.waitForTimeout(800);
    await picture(page, kit, '34-codex-keys');
    await page.keyboard.press('Tab');
    await page.waitForTimeout(300);
    await picture(page, kit, '34-codex-focus-key');
    await page.locator('[data-act="codex-go"][data-page="formations"]').focus();
    await page.waitForTimeout(300);
    await picture(page, kit, '34-codex-focus-contents');
    // Whether the window itself can be scrolled: it must not, on the sheet.
    const scroll = await page.evaluate(() => ({ doc: document.scrollingElement.scrollHeight, win: window.innerHeight, x: document.scrollingElement.scrollWidth, w: window.innerWidth }));
    console.log('window', JSON.stringify(scroll));
    return page;
  },
};
