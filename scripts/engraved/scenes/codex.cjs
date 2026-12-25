/*
 * Review the illustrated pages, rarity tabs, hidden Omens, search and keyboard navigation.
 *   node scripts/engraved/tour.cjs <outDir> codexPages codexFind codexMet
 */
const path = require('path');

/** Opens the Codex from the study. */
async function openCodex(browser, kit, met) {
  const page = await kit.open(browser);
  if (met) await page.evaluate((ids) => localStorage.setItem('ninefold-omens-met', JSON.stringify(ids)), met);
  await kit.debug(page, false);
  await page.locator('.study-menu [data-act="codex"]').click();
  await page.waitForTimeout(1200);
  return page;
}

async function turnTo(page, id) {
  const contents = page.locator('.f-toolbar [data-contents]');
  if (await contents.isVisible()) await contents.click();
  await page.locator(`.f-groups [data-page="${id}"]`).click();
}

async function picture(page, kit, name) {
  const file = path.join(kit.OUT, `${name}.jpg`);
  await page.screenshot({ path: file, type: 'jpeg', quality: 88 });
  console.log(`saved ${path.relative(process.cwd(), file)}`);
}

module.exports = {
  async codexPages(browser, kit) {
    const page = await openCodex(browser, kit);
    const parts = await page.locator('.f-groups [data-page]').evaluateAll(links => links.map(link => link.dataset.page));
    for (const [i, id] of parts.entries()) {
      await turnTo(page, id);
      await kit.shoot(page, `30-codex-${String(i + 1).padStart(2, '0')}-${id}`);
    }
    await turnTo(page, 'relics');
    for (const tier of ['common', 'uncommon', 'rare', 'legendary']) {
      await page.locator(`[data-tier="${tier}"]`).click();
      await kit.shoot(page, `31-codex-${tier}`);
    }
    await page.locator('[data-turn="1"]').click();
    await page.locator('[data-item="0"]').click();
    await kit.shoot(page, '31-codex-entry');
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
    await turnTo(page, 'omens');
    for (const tier of ['lesser', 'greater', 'final']) {
      await page.locator(`[data-tier="${tier}"]`).click();
      await kit.shoot(page, `32-codex-omens-${tier}`);
    }
    return page;
  },
  async codexFind(browser, kit) {
    const page = await openCodex(browser, kit);
    await turnTo(page, 'relics');
    const contents = page.locator('.f-toolbar [data-contents]');
    if (await contents.isVisible()) await contents.click();
    const field = page.locator('#book-query');
    for (const [query, label] of [['pearl', 'pearl'], ['the', 'the'], ['a word nobody wrote', 'nothing']]) {
      await field.fill(query);
      await kit.shoot(page, `33-codex-find-${label}`);
    }
    await field.fill('');
    await page.locator('.f-groups [data-page="boards"]').hover();
    await picture(page, kit, '34-codex-hover');
    await page.mouse.move(2, 2);
    await field.focus();
    await page.keyboard.press('Tab');
    await picture(page, kit, '34-codex-focus-contents');
    await turnTo(page, 'relics');
    await page.keyboard.press('ArrowRight');
    await picture(page, kit, '34-codex-keys');
    // Whether the window itself can be scrolled: it must not, on the sheet.
    const scroll = await page.evaluate(() => ({ doc: document.scrollingElement.scrollHeight, win: window.innerHeight, x: document.scrollingElement.scrollWidth, w: window.innerWidth }));
    console.log('window', JSON.stringify(scroll));
    return page;
  },
};
