/*
 * A tour of the engraved edition: every screen and every overlay, photographed from the game itself, to
 * look at while drawing it. Run against `npm run dev`:
 *   node scripts/engraved/tour.cjs <outDir> [scene ...]
 * NINEFOLD_URL picks the page (default http://localhost:5173/; give .../painted.html to see
 * the painted edition the same way), NINEFOLD_SIZE the window (1440x900) and NINEFOLD_SCALE the pixel
 * ratio (1). The press kit's scenes (scripts/press/screens.cjs) come first; then the ones below; then any
 * in scripts/engraved/scenes/*.cjs, each of which exports an object of scenes, `name: async (browser, kit) => page`.
 */
process.env.NINEFOLD_URL ||= 'http://localhost:5173/';
process.env.NINEFOLD_SCALE ||= '1';
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');
const kit = require('../press/screens.cjs');

const { open, debug, click, midway, shoot, SCENES, OUT } = kit;

/** Opens what `act` opens over the table, photographs it, and puts it away. */
async function overlay(page, act, name, extra = '') {
  const el = page.locator(`[data-act="${act}"]${extra}`).first();
  if (!(await el.count())) { console.log(`no ${act}`); return; }
  await el.evaluate((b) => b.click());
  await page.waitForTimeout(900);
  await shoot(page, name);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(500);
}

const TOUR = {
  ...SCENES,
  async settings(browser) {
    const page = await open(browser);
    await debug(page, false);
    await click(page, 'settings');
    await page.waitForTimeout(900);
    await shoot(page, '12-settings');
    return page;
  },
  async contents(browser) {
    const page = await open(browser);
    await debug(page, false);
    await page.locator('.study-menu [data-act="codex"]').click();
    await page.waitForTimeout(900);
    await shoot(page, '13-codex-contents');
    return page;
  },
  async overlays(browser) {
    const page = await open(browser, { tempo: 'measured' });
    await midway(page);
    await overlay(page, 'bag', '14-bag');
    await overlay(page, 'ledger', '15-ledger');
    await overlay(page, 'case', '16-relic-case');
    await overlay(page, 'pile', '17-discard');
    // A stone's tip, under the hand.
    const box = await page.evaluate(() => {
      const el = document.querySelector('.pieces > *');
      const r = el?.getBoundingClientRect();
      return r ? { x: r.x + r.width / 2, y: r.y + r.height / 2 } : null;
    });
    if (box) {
      await page.mouse.move(box.x, box.y);
      await page.waitForTimeout(900);
      const file = path.join(OUT, '18-tip.jpg');
      await page.screenshot({ path: file, type: 'jpeg', quality: 88 });
      console.log(`saved ${path.relative(process.cwd(), file)}`);
    }
    await page.mouse.move(2, 2);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(900);
    const file = path.join(OUT, '19-pause.jpg');
    await page.screenshot({ path: file, type: 'jpeg', quality: 88 });
    console.log(`saved ${path.relative(process.cwd(), file)}`);
    return page;
  },
  /** The Workshop in each of its rooms. */
  async rooms(browser) {
    let last = null;
    for (const room of ['lab', 'orrery', 'automaton', 'seance', 'grimoire']) {
      process.env.NINEFOLD_ROOM = room;
      if (last) await last.close();
      last = await SCENES.workshop(browser);
      for (const [from, to] of [['06-workshop', `20-room-${room}`], ['05-record', null]]) {
        const src = path.join(OUT, `${from}.jpg`);
        if (!fs.existsSync(src)) continue;
        if (to) fs.renameSync(src, path.join(OUT, `${to}.jpg`));
        else fs.rmSync(src);
      }
    }
    delete process.env.NINEFOLD_ROOM;
    return last;
  },
};

for (const file of fs.existsSync(path.join(__dirname, 'scenes')) ? fs.readdirSync(path.join(__dirname, 'scenes')) : []) {
  if (file.endsWith('.cjs')) Object.assign(TOUR, require(path.join(__dirname, 'scenes', file)));
}

(async () => {
  const only = process.argv.slice(3);
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  let failed = false;
  for (const [name, scene] of Object.entries(TOUR)) {
    if (only.length && !only.includes(name)) continue;
    try {
      const page = await scene(browser, kit);
      if (page?.errors?.length) {
        failed = true;
        console.error(`${name}: page errors`, page.errors.slice(0, 5));
      }
      await page?.close();
    } catch (error) {
      failed = true;
      console.error(`${name}: ${error.message}`);
    }
  }
  await browser.close();
  process.exit(failed ? 1 : 0);
})();
