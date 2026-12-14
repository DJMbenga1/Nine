/*
 * Settings, plate VII: from the study in each of its states, and from the pause over the table.
 *   settingsplate  the page as a practitioner first finds it, with the music's scale
 *   settingsstates every room earned but the last, Immediate chosen, motion stilled, sound off; then a
 *                  slip pointed at, a scale and a room with the focus
 *   settingsquiet  a copy with no music supplied
 *   pausesettings  the pause over the table, and Settings opened from it
 */
const path = require('path');

/** The page photographed whole, past the window's foot, to see what a long page does. */
async function whole(page, kit, name) {
  const file = path.join(kit.OUT, `${name}.jpg`);
  await page.screenshot({ path: file, type: 'jpeg', quality: 88, fullPage: true });
  console.log(`saved ${path.relative(process.cwd(), file)}`);
}

async function study(browser, kit, options) {
  const page = await kit.open(browser, options);
  await kit.debug(page, false);
  await kit.click(page, 'settings');
  // The music is looked for a moment after the page opens; its scale is drawn once it is found.
  await page.waitForTimeout(2200);
  return page;
}

module.exports = {
  async settingsplate(browser, kit) {
    const page = await study(browser, kit);
    await kit.shoot(page, '30-settings');
    await whole(page, kit, '30-settings-whole');
    return page;
  },
  async settingsstates(browser, kit) {
    const page = await kit.open(browser, { room: 'automaton' });
    // Every room earned but the last; this runs after the kit's own setting of the rooms, on every load.
    await page.addInitScript(() => localStorage.setItem('ninefold-workshops', JSON.stringify(['lab', 'orrery', 'automaton', 'seance'])));
    await page.reload();
    await page.waitForFunction('window.__ninefold');
    await page.evaluate(() => document.fonts.ready);
    await kit.debug(page, false);
    await kit.click(page, 'settings');
    await page.waitForTimeout(2200);
    await kit.click(page, 'set-tempo', '[data-tempo="immediate"]');
    await page.waitForTimeout(200);
    await kit.click(page, 'set-still');
    await page.waitForTimeout(200);
    await kit.click(page, 'set-mute');
    await page.waitForTimeout(400);
    await kit.shoot(page, '31-settings-states');
    await whole(page, kit, '31-settings-states-whole');
    // A slip under the hand.
    const slip = page.locator('[data-act="set-tempo"][data-tempo="measured"]').first();
    await slip.hover();
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(kit.OUT, '32-settings-hover.jpg'), type: 'jpeg', quality: 88 });
    // The focus, by the keyboard: on the effects' scale, moved along it, then on a room and on the edition.
    await page.mouse.move(2, 2);
    await page.locator('#set-effects').focus();
    for (let i = 0; i < 13; i++) await page.keyboard.press('ArrowRight');
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(kit.OUT, '33-settings-focus-scale.jpg'), type: 'jpeg', quality: 88 });
    await page.locator('[data-act="set-workshop"][data-workshop="orrery"]').focus();
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(kit.OUT, '34-settings-focus-room.jpg'), type: 'jpeg', quality: 88 });
    await page.locator('.edition-link').focus();
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(kit.OUT, '35-settings-focus-edition.jpg'), type: 'jpeg', quality: 88 });
    return page;
  },
  async settingsquiet(browser, kit) {
    const page = await kit.open(browser);
    await page.route('**/music/**', (route) => route.fulfill({ status: 404, body: '' }));
    await page.reload();
    await page.waitForFunction('window.__ninefold');
    await page.evaluate(() => document.fonts.ready);
    await kit.debug(page, false);
    await kit.click(page, 'settings');
    await page.waitForTimeout(2200);
    await kit.shoot(page, '36-settings-quiet');
    return page;
  },
  async pausesettings(browser, kit) {
    const page = await kit.open(browser, { tempo: 'measured' });
    await kit.midway(page);
    await kit.debug(page, false);
    await page.mouse.move(2, 2);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(900);
    await kit.shoot(page, '37-pause');
    await kit.click(page, 'menu-settings');
    await page.waitForTimeout(900);
    await kit.shoot(page, '38-pause-settings');
    await whole(page, kit, '38-pause-settings-whole');
    await page.locator('#set-music').focus();
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(kit.OUT, '39-pause-settings-focus.jpg'), type: 'jpeg', quality: 88 });
    return page;
  },
};
