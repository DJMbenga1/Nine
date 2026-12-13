/*
 * The music in the running game. Run against `npm run dev` (or set NINEFOLD_URL):
 *   node scripts/music/check-live.cjs
 * Follows an Attempt from the study to the table, through a kept Measure to the Workshop and down to
 * the next Measure, and checks that the music follows: the right piece in each place, the table
 * listening while an action plays out, voices kept within bounds, every new effect playable, and no
 * errors. It cannot judge whether the music is good; scripts/music/make.sh renders it to listen to.
 */
const { chromium } = require('playwright');

const BASE = process.env.NINEFOLD_URL || 'http://localhost:5173/';

(async () => {
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on('pageerror', (error) => errors.push(String(error)));
  page.on('console', (msg) => { if (msg.type() === 'error' && !/Failed to load resource/.test(msg.text())) errors.push(msg.text()); });
  await page.addInitScript(() => {
    localStorage.setItem('ninefold-opened', '1');
    localStorage.setItem('ninefold-settings', JSON.stringify({ music: 0.6, effects: 0.8, still: false, tempo: 'brisk' }));
  });
  const failures = [];
  const expect = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) failures.push(what); };
  const music = () => page.evaluate(() => window.__ninefold.music());
  let peak = 0;
  const watch = setInterval(async () => {
    try { peak = Math.max(peak, (await music()).voices); } catch { /* page busy */ }
  }, 150);

  await page.goto(`${BASE}?debug=1`);
  await page.waitForFunction('window.__ninefold');
  await page.mouse.click(5, 5);
  await page.waitForTimeout(1500);
  let now = await music();
  expect(now.playing && now.scene === 'study', `the study plays its own piece (${now.scene}, ${now.section})`);

  await page.locator('[data-act="new-run"]').first().evaluate((el) => el.click());
  await page.waitForTimeout(300);
  await page.locator('[data-act="choose-instrument"][data-instrument="carillon"]').first().evaluate((el) => el.click());
  await page.waitForTimeout(300);
  now = await music();
  expect(now.scene === 'study', `the preparation keeps the study's piece (${now.scene})`);
  await page.locator('[data-act="begin-chosen"]').first().evaluate((el) => el.click());
  await page.keyboard.press('Space');
  await page.keyboard.press('Space');
  await page.waitForFunction("!document.querySelector('#world').inert");
  await page.waitForTimeout(2500);
  now = await music();
  expect(now.scene === 'table:carillon:1:false:false', `the table plays the first Measure (${now.scene}, ${now.section} on ${now.chord})`);

  // Every new effect can be played without a fault.
  await page.evaluate(() => {
    const s = window.__ninefold.sound;
    s.lift(); s.lift(true); s.lower(); s.refuse(); s.short(); s.board(2); s.stair(true); s.stair(false);
    s.depart(); s.restock(); s.beyond(); s.flick(); s.setDown(); s.deal(5);
  });
  await page.waitForTimeout(800);

  // A target of one and actions to spare: the first scoring action keeps the Measure. A mill needs
  // three stones of one color, so each turn the hand is dealt again as copies of one stone:
  // placed point by point, a board of one color must close a mill, however the bag was shuffled.
  await page.evaluate(() => window.__ninefold.adopt((g) => ({ ...g, target: 1, targetExact: '1', actions: 40 })));
  let listened = false;
  for (let i = 0; i < 30; i++) {
    const phase = await page.evaluate(() => window.__ninefold.game().phase);
    if (phase !== 'playing') break;
    await page.evaluate((turn) => window.__ninefold.adopt((g) => {
      const like = g.board.find(Boolean) ?? g.hand[0];
      return like ? { ...g, hand: [0, 1, 2, 3].map((k) => ({ ...like, id: `check-${turn}-${k}` })) } : g;
    }), i);
    const move = await page.evaluate(() => window.__ninefold.best());
    if (!move) break;
    await page.evaluate((m) => window.__ninefold.act(m.kind, m.a, m.b), move);
    for (let k = 0; k < 40; k++) {
      const busy = await page.evaluate(() => window.__ninefold.busy());
      if ((await music()).section === 'listening') listened = true;
      if (!busy) break;
      await page.waitForTimeout(60);
    }
    await page.waitForTimeout(1600);
    if ((await music()).section === 'listening') listened = true;
  }
  expect(listened, 'the music listens while a scoring action plays out');
  now = await music();
  expect(now.scene.startsWith('table:carillon:1'), `the record of a kept Measure still lies over the table's music (${now.scene})`);

  await page.waitForTimeout(800);
  await page.evaluate(() => document.querySelector('[data-act="record-onward"]')?.click());
  await page.waitForTimeout(2500);
  now = await music();
  expect(now.scene === 'workshop:false:false', `the Workshop plays the Shopkeeper's piece (${now.scene}, ${now.section} on ${now.chord})`);

  await page.evaluate(() => document.querySelector('[data-act="leave"]')?.click());
  await page.waitForTimeout(2500);
  await page.evaluate(() => document.querySelector('[data-act="omen-begin"]')?.click());
  await page.waitForTimeout(1500);
  now = await music();
  expect(now.scene === 'table:carillon:2:false:false', `down again, the second Measure has its own piece (${now.scene})`);

  // Sound off puts the music away; on again, it comes back.
  await page.evaluate(() => document.querySelector('[data-act="mute"]')?.click());
  await page.waitForTimeout(600);
  expect(!(await music()).playing, 'sound off puts the music away');
  await page.evaluate(() => document.querySelector('[data-act="mute"]')?.click());
  await page.waitForTimeout(600);
  expect((await music()).playing, 'sound on brings it back');

  clearInterval(watch);
  expect(peak > 0 && peak <= 80, `voices stay within bounds (peak ${peak})`);
  expect(errors.length === 0, `no errors${errors.length ? `: ${errors.slice(0, 3).join(' | ')}` : ''}`);
  await browser.close();
  process.exit(failures.length ? 1 : 0);
})();
