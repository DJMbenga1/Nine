// A controller and the Tab key: they pass over what an open page covers, and everything answers again once it is put away.
// Run against Vite with Playwright. NINEFOLD_URL can also point at painted.html.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { begin, debug, grant, step } = require('./press/screens.cjs');

const BUTTON = { A: 0, B: 1, X: 2, LB: 4, RB: 5, up: 12, down: 13, left: 14, right: 15 };
const TABLE = '#relics .medal, .face .seat, .face .piece';
const STAND = '.stand button';

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try {
    for (const [width, height] of [[1280, 800], [820, 1180], [390, 844]]) {
      const size = width + 'x' + height;
      const page = await browser.newPage({ viewport: { width, height } });
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      page.setDefaultTimeout(15000);
      await page.addInitScript(() => {
        localStorage.setItem('ninefold-opened', '1');
        localStorage.setItem('ninefold-workshops', JSON.stringify(['lab', 'grimoire']));
        localStorage.setItem('ninefold-settings', JSON.stringify({ music: 0, effects: 0, still: true, tempo: 'immediate', workshop: sessionStorage.getItem('room') ?? 'lab' }));
        const buttons = Array.from({ length: 17 }, () => ({ pressed: false }));
        window.pad = { connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons };
        navigator.getGamepads = () => [window.pad];
      });
      const load = async () => {
        await page.goto((process.env.NINEFOLD_URL || 'http://localhost:5173/') + '?debug=1');
        await page.waitForFunction(() => window.__ninefold);
        await page.evaluate(() => document.fonts.ready);
        await debug(page, false);
      };
      const press = async (button, wait = 60) => {
        // Let go in the frame that saw it, or a slow machine would hold the button long enough to repeat it.
        await page.evaluate(i => new Promise(done => {
          const key = window.pad.buttons[i];
          key.pressed = true;
          requestAnimationFrame(() => { key.pressed = false; requestAnimationFrame(done); });
        }), BUTTON[button]);
        await page.waitForTimeout(wait);
      };
      const focus = () => page.evaluate(() => document.activeElement.dataset?.act ?? document.activeElement.localName);
      const enter = async (act, wait) => { await page.locator(`[data-act="${act}"]`).first().press('Enter'); await page.waitForTimeout(wait); };
      /** How many are kept from the keys, how many of them could be seen all the same, and how many of the rest lie wholly under the page. */
      const kept = (keys, cover) => page.evaluate(([all, sheet]) => {
        const over = document.querySelector(sheet)?.getBoundingClientRect();
        const shown = [...document.querySelectorAll(all)].filter(el => !el.closest(sheet));
        const under = el => {
          const box = el.getBoundingClientRect();
          return !!over && box.left >= over.left && box.right <= over.right && box.top >= over.top && box.bottom <= over.bottom;
        };
        const bare = el => {
          const box = el.getBoundingClientRect();
          el.inert = false;
          const top = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
          el.inert = true;
          return el.contains(top);
        };
        const inert = shown.filter(el => el.inert);
        return { inert: inert.length, seen: inert.filter(bare).length, hidden: shown.filter(el => !el.inert && under(el)).length };
      }, [keys, cover]);
      const covered = async (keys, cover, what) => {
        const { inert, seen, hidden } = await kept(keys, cover);
        assert.equal(seen, 0, `${what}: a key that can be seen is out of reach at ${size}`);
        assert.equal(hidden, 0, `${what}: a key under the page can still be reached at ${size}`);
        return inert;
      };
      const free = async (keys, cover, what) => assert.equal((await kept(keys, cover)).inert, 0, `${what}: something stays out of reach at ${size}`);
      const sheet = '#measure-record:not(.folded) .kept-sheet', rules = '#notice-rules:not([hidden])';

      await load();
      for (const way of ['down', 'down', 'up']) await press(way);
      assert.equal(await focus(), 'new-run', 'Up does not lead back to New Attempt at ' + size);
      // Up the settings from their foot, the Workshops and the key above them are not passed over.
      await page.locator('button[data-act="settings"]').first().press('Enter');
      await page.waitForTimeout(900);
      await page.locator('.settings [data-act="title"]').focus();
      const passed = new Set();
      for (let i = 0; i < 16; i++) { await press('up'); passed.add(await focus()); }
      for (const act of ['set-workshop', 'set-still']) assert.ok(passed.has(act), `Up the settings passes over ${act} at ${size}`);

      await begin(page, 21, { board: 'classic', device: 'carillon' });
      await debug(page, false);
      for (let i = 0; i < 9; i++) await step(page);
      await grant(page, game => {
        let g = window.__ninefold.game();
        for (const id of ['twin-crown', 'the-keystone', 'the-phoenix']) g = game.grantRelic(g, id);
        return game.setTarget({ ...g, money: 40 }, Number(g.score) + 1);
      });
      for (let i = 0; i < 12 && await page.evaluate(() => window.__ninefold.game().phase === 'playing'); i++) await step(page);
      await page.locator(sheet).waitFor();
      await page.waitForTimeout(900);

      const record = async what => assert.ok(await covered(TABLE, sheet, what) > 0, `${what}: the record covers nothing at ${size}`);
      await record('the record');
      await page.keyboard.press('Shift+Tab');
      assert.equal(await focus(), 'record-fold');
      await press('right');
      assert.equal(await focus(), 'record-onward', 'Right does not lead to the Workshop key at ' + size);
      await press('left');
      assert.equal(await focus(), 'record-fold', 'Left leads under the record at ' + size);
      await press('A', 700);
      await free(TABLE, sheet, 'folded with the controller');
      await press('A', 700);
      await record('unfolded');
      await page.setViewportSize({ width: 1100, height: 700 });
      await page.waitForTimeout(500);
      await record('a new window size');
      await page.setViewportSize({ width, height });
      await page.waitForTimeout(500);
      await record('the old window size');
      await enter('record-onward', 1500);

      // The focus comes back to the stand whatever is left to buy on it.
      for (const [what, edit] of [['a full purse', game => game], ['a sold ware', null], ['a purse too light', game => ({ ...game, money: 0 })]]) {
        if (edit) await page.evaluate(source => window.__ninefold.adopt(new Function('return ' + source)()), edit.toString());
        else await page.keyboard.press('b');
        await page.waitForTimeout(700);
        if (await page.locator('#overlay').isVisible()) await page.keyboard.press('Escape');
        await enter('record-open', 900);
        await record('back at the record');
        await enter('record-onward', 900);
        assert.ok(['buy-ware', 'pick-ware', 'restock', 'leave'].includes(await focus()), `${what}: the focus is on ${await focus()} at ${size}`);
      }

      const open = async () => {
        await enter('den-rules', 300);
        // On a narrow window they open above the wares and cover none.
        assert.equal(await covered(STAND, rules, 'the rules') > 0, width > 1060);
      };
      const ways = {
        'the rules folded with their key': () => enter('den-rules', 0),
        'the rules folded with Escape': () => page.keyboard.press('Escape'),
        'the rules folded with the controller': () => press('B'),
        'the rules folded with a click': () => page.mouse.click(3, 300),
      };
      for (const [what, close] of Object.entries(ways)) {
        await open();
        await close();
        await page.waitForTimeout(300);
        assert.equal(await page.locator(rules).count(), 0, what);
        await free(STAND, rules, what);
      }
      // A key in the rules gives the focus back to the one that opened them.
      for (const close of [() => page.keyboard.press('Escape'), () => press('B')]) {
        await open();
        await page.locator('#notice-rules .notice-key').focus();
        await close();
        await page.waitForTimeout(300);
        assert.equal(await focus(), 'den-rules', 'the focus is lost as the rules fold at ' + size);
      }
      // The board they show is put away in three ways, and each leads back to them.
      await open();
      const inspect = page.locator('#notice-rules .notice-key');
      for (const close of [() => page.keyboard.press('Escape'), () => press('B'), () => page.locator('#overlay .close, #overlay [aria-label*="lose"]').first().press('Enter')]) {
        await inspect.press('Enter');
        await page.waitForTimeout(500);
        await close();
        await page.waitForTimeout(500);
        assert.ok(await page.locator(rules).isVisible(), 'the rules fold with the board they show at ' + size);
        assert.ok(await inspect.evaluate(el => el === document.activeElement), 'the focus does not come back to the rules at ' + size);
      }

      // The game opened again in the grimoire room, where the rules cover the Buy key too. The pointer picks out
      // another ware beside them (in Engraved), and the key for that one is covered as well.
      await page.evaluate(() => sessionStorage.setItem('room', 'grimoire'));
      await load();
      await enter('continue-attempt', 1500);
      await free(STAND, rules, 'the Attempt continued');
      await open();
      for (const ware of await page.locator('#den-wares .ware:not(.picked)').all()) {
        const { x, y } = await ware.boundingBox();
        await page.mouse.move(x + 20, y + 20);
        await page.mouse.move(x + 24, y + 24);
        await page.waitForTimeout(300);
        await covered(STAND, rules, 'the rules beside a ware pointed at');
      }
      await page.keyboard.press('Escape');

      // The next Measure.
      await enter('leave', 2500);
      if (await page.locator('#omen-intro').isVisible()) await page.keyboard.press('Enter');
      await free(TABLE, sheet, 'the next Measure');
      await press('up');
      await press('up');
      assert.match(await focus(), /^(seat|piece)$/, 'the controller does not reach the board at ' + size);

      // The record that offers a Deeper Measure is taller by the key that leads there.
      await grant(page, game => {
        let g = game.createRun('147', { degree: 5, instrument: 'carillon' });
        while (g.round < 3) g = game.leaveShop(game.setTarget(g, 0));
        return { ...game.setTarget(g, 5), pendingNatures: [] };
      });
      await page.waitForTimeout(900);
      if (await page.locator('#omen-intro').isVisible()) await page.keyboard.press('Enter');
      await page.waitForTimeout(900);
      for (let i = 0; i < 16 && await page.evaluate(() => window.__ninefold.game().phase === 'playing'); i++) await step(page);
      await page.locator('#dp-wager').waitFor();
      await page.waitForTimeout(900);
      for (const what of ['the record with a Deeper Measure', 'the same, unfolded']) {
        const inert = await covered(TABLE, sheet, what);
        // A resize measures it again, and must find nothing new.
        await page.evaluate(() => window.dispatchEvent(new Event('resize')));
        assert.equal(await covered(TABLE, sheet, what), inert, `${what}: the key that leads down was not reckoned with at ${size}`);
        await enter('record-fold', 700);
        await enter('record-unfold', 700);
      }
      assert.deepEqual(errors, []);
      await page.close();
      console.log(size + ': the controller and the Tab key reach what can be seen, and all of it again afterwards.');
    }
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
