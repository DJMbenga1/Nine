/*
 * The opening, the page after the Ninth and the question before leaving.
 *   opening  the frontispiece and title page a new practitioner reads before the first Attempt; the key
 *            pointed at and given the focus; Escape back to the study; then the key taken to the preparation
 *   beyond   plate IX, said once after the Ninth; the key pointed at and given the focus; then the key taken
 *            to the Workshop
 *   leave    the pause over the table, the question before leaving laid over it, its keys pointed at and
 *            given the focus, Back to the pause, and the Attempt ended to the study
 */
const path = require('path');

async function snap(page, kit, name) {
  const file = path.join(kit.OUT, `${name}.jpg`);
  await page.screenshot({ path: file, type: 'jpeg', quality: 88 });
  console.log(`saved ${path.relative(process.cwd(), file)}`);
}

/** The page photographed whole, past the window's foot, to see whether anything runs off the sheet. */
async function whole(page, kit, name) {
  const file = path.join(kit.OUT, `${name}.jpg`);
  await page.screenshot({ path: file, type: 'jpeg', quality: 88, fullPage: true });
  console.log(`saved ${path.relative(process.cwd(), file)}`);
}

async function scrolls(page, name) {
  const over = await page.evaluate(() => ({
    window: document.documentElement.scrollHeight - innerHeight,
    wide: document.documentElement.scrollWidth - innerWidth,
  }));
  console.log(`${name}: page runs ${over.window}px past the window's foot, ${over.wide}px past its side`);
}

async function screenIs(page, test) {
  return page.evaluate((t) => !!document.querySelector(t), test);
}

/** The first Attempt as a new practitioner meets it: the opening, before the preparation. */
async function opening(browser, kit) {
  const page = await kit.open(browser);
  await kit.debug(page, false);
  await page.evaluate(() => localStorage.removeItem('ninefold-opened'));
  await kit.click(page, 'new-run');
  await page.waitForSelector('.opening');
  await page.waitForTimeout(900);
  return page;
}

module.exports = {
  async opening(browser, kit) {
    let page = await opening(browser, kit);
    await kit.shoot(page, '50-opening');
    await whole(page, kit, '50-opening-whole');
    await scrolls(page, 'opening');
    const key = page.locator('[data-act="begin-studies"]').first();
    await key.hover();
    await page.waitForTimeout(300);
    await snap(page, kit, '51-opening-hover');
    await page.mouse.move(2, 2);
    await key.focus();
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Tab');
    await page.waitForTimeout(300);
    await snap(page, kit, '52-opening-focus');
    // Escape puts the book back on the study's desk.
    await page.keyboard.press('Escape');
    await page.waitForTimeout(600);
    console.log(`opening: Escape returns to the study: ${await screenIs(page, '.study-menu')}`);
    await page.close();
    page = await opening(browser, kit);
    await kit.click(page, 'begin-studies');
    await page.waitForTimeout(900);
    console.log(`opening: the key opens the preparation: ${await screenIs(page, '[data-act="begin-chosen"]')}`);
    return page;
  },
  async beyond(browser, kit) {
    const page = await kit.SCENES.victory(browser);
    await kit.click(page, 'beyond');
    await page.waitForSelector('.beyond-page');
    await page.waitForTimeout(900);
    await kit.shoot(page, '53-beyond');
    await whole(page, kit, '53-beyond-whole');
    await scrolls(page, 'beyond');
    const key = page.locator('[data-act="endless"]').first();
    await key.hover();
    await page.waitForTimeout(300);
    await snap(page, kit, '54-beyond-hover');
    await page.mouse.move(2, 2);
    await key.focus();
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Tab');
    await page.waitForTimeout(300);
    await snap(page, kit, '55-beyond-focus');
    await kit.click(page, 'endless');
    await page.waitForTimeout(1500);
    console.log(`beyond: the key climbs to the Workshop: ${await page.evaluate(() => window.__ninefold.game().phase)}`);
    return page;
  },
  async leave(browser, kit) {
    const page = await kit.open(browser, { tempo: 'measured' });
    await kit.midway(page);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(700);
    await kit.click(page, 'menu-leave');
    await page.waitForTimeout(700);
    await kit.shoot(page, '56-leave');
    await scrolls(page, 'leave');
    await page.locator('[data-act="menu-leave-confirm"]').first().hover();
    await page.waitForTimeout(300);
    await snap(page, kit, '57-leave-hover');
    await page.mouse.move(2, 2);
    await page.locator('[data-act="menu-main"]').first().focus();
    await page.keyboard.press('Tab');
    await page.waitForTimeout(300);
    await snap(page, kit, '58-leave-focus');
    // Back steps out to the pause, Escape too; the question asked again and answered ends the Attempt.
    await kit.click(page, 'menu-main');
    await page.waitForTimeout(500);
    console.log(`leave: Back returns to the pause: ${await screenIs(page, '.pause-main')}`);
    await kit.click(page, 'menu-leave');
    await page.waitForTimeout(500);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(500);
    console.log(`leave: Escape returns to the pause: ${await screenIs(page, '.pause-main')}`);
    await kit.click(page, 'menu-leave');
    await page.waitForTimeout(500);
    await kit.click(page, 'menu-leave-confirm');
    await page.waitForTimeout(1200);
    console.log(`leave: the Attempt ends in the study: ${await screenIs(page, '.study-menu')}`);
    return page;
  },
};
