// Plays to the moments check.cjs opens, and keeps the browser's storage at each:
//   NINEFOLD_URL=http://localhost:5173/ node scripts/resize/saves.cjs saves.json   (with npm run dev up)
process.env.NINEFOLD_URL ||= 'http://localhost:5173/';
const fs = require('node:fs');
const out = process.argv[2] || 'saves.json';
process.argv.length = 2;
const { chromium } = require('playwright');
const kit = require('../press/screens.cjs');

const near = (game) => {
  const g = window.__ninefold.game();
  return game.setTarget(g, Number(g.scoreExact || g.score) + 10);
};
const SAVES = {
  table: (page) => kit.midway(page, { moves: 7 }),
  // One action from the end of the Measure, so the check can play it and read the record.
  nearly: async (page) => {
    await kit.midway(page, { seed: 33, board: 'weaver', device: 'astrolabe', moves: 7 });
    await kit.grant(page, (game) => game.setTarget(window.__ninefold.game(), 99999));
    await page.evaluate(() => window.__ninefold.tempo('immediate'));
    for (let i = 0; i < 6 && !(await page.evaluate(() => window.__ninefold.best()?.points > 0)); i++) await kit.step(page);
    await kit.grant(page, near);
  },
  workshop: async (page) => {
    await kit.midway(page, { seed: 33, board: 'weaver', device: 'astrolabe', moves: 7 });
    await kit.grant(page, near);
    await page.evaluate(() => window.__ninefold.tempo('immediate'));
    for (let i = 0; i < 12 && await page.evaluate(() => window.__ninefold.game()?.phase) === 'playing'; i++) await kit.step(page);
    await page.waitForTimeout(1500);
  },
  omen: async (page) => {
    await kit.midway(page, { seed: 57, board: 'labyrinth', device: 'reckoner', moves: 5, relics: kit.RELICS.slice(0, 6) });
    await kit.grant(page, () => ({ ...window.__ninefold.game(), round: 9 }));
    await kit.debug(page, true);
    await page.selectOption('#dbg-omen', 'black-sun');
    await kit.click(page, 'debug-omen');
    await page.waitForTimeout(1500);
    await page.evaluate(() => document.querySelector('[data-act="omen-begin"]')?.click());
    await page.waitForTimeout(1200);
  },
};

(async () => {
  const browser = await chromium.launch();
  const kept = {};
  for (const [name, play] of Object.entries(SAVES)) {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await kit.open({ newPage: () => context.newPage() }, { tempo: 'immediate' });
    await play(page);
    kept[name] = await page.evaluate(() => ({ ...localStorage }));
    if (!Object.keys(kept[name]).some((key) => key.startsWith('ninefold-attempt'))) throw Error(`No Attempt was saved for ${name}`);
    await context.close();
  }
  await browser.close();
  fs.writeFileSync(out, JSON.stringify(kept));
  console.log(`${Object.keys(kept).join(', ')} kept in ${out}`);
})().catch((error) => { console.error(error); process.exit(1); });
