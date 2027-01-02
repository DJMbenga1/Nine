// Run against the Vite dev server with Playwright and Chromium.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');

const base = process.env.NINEFOLD_URL || 'http://localhost:5173/';
const sizes = [
  [320, 600], [360, 740], [390, 844], [660, 820], [700, 900], [720, 900],
  [768, 1024], [800, 600], [844, 390], [1024, 600], [1280, 720], [1440, 900],
];
const strips = [[390, 844], [721, 1000], [744, 1133], [768, 1024], [820, 1180], [879, 620], [880, 620], [912, 1368], [960, 620], [999, 700], [1000, 700], [1024, 768], [1060, 1180]];
const desks = [
  [1061, 620], [1061, 900], [1100, 800], [1120, 1080], [1200, 720], [1259, 900], [1260, 1080], [1280, 660], [1280, 800], [1280, 1080],
  [1366, 720], [1389, 620], [1390, 1120], [1439, 900], [1440, 900], [1536, 800], [1559, 900], [1560, 1280], [1920, 1080],
];

async function check(browser, edition) {
  const page = await browser.newPage({ viewport: { width: 1024, height: 768 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(() => {
    localStorage.setItem('ninefold-opened', '1');
    localStorage.setItem('ninefold-settings', JSON.stringify({ still: true, music: 0, effects: 0, tempo: 'immediate' }));
  });
  await page.goto(new URL(edition + '.html?debug=1', base).href, { waitUntil: 'domcontentloaded', timeout: 90000 });
  await page.waitForFunction(() => window.__ninefold);
  await page.evaluate(() => {
    document.querySelector('#dbg-seed').value = '1';
    for (const act of ['debug-seed', 'begin-chosen', 'begin-run']) {
      document.querySelector('[data-act="' + act + '"]')?.click();
    }
  });
  await page.keyboard.press('Backquote');
  await page.waitForFunction(() => window.__ninefold.game() && !window.__ninefold.busy());
  await page.evaluate(async () => {
    const { leaveShop, setTarget } = await import('/src/game/game.ts');
    window.__ninefold.adopt(game => setTarget({ ...leaveShop(setTarget(game, 0)), money: 7654321 }, 0));
  });
  await page.evaluate(() => document.querySelector('[data-act="record-onward"]')?.click());
  await page.locator('.den .notice-more').waitFor();
  await page.evaluate(() => document.fonts.ready);

  // The rules can cover the selected purchase. Shortcuts must stay on the
  // page being read, including after moving focus with the keyboard.
  const rules = page.locator('.den .notice-more');
  await rules.evaluate(button => button.click());
  assert.equal(await rules.getAttribute('aria-expanded'), 'true');
  const purchase = page.locator('#ware-detail .ware-buy[data-act="buy-ware"]');
  await purchase.evaluate(button => button.addEventListener('click', () => { window.boughtBehindRules = true; }));
  await page.keyboard.press('b');
  assert.equal(await page.evaluate(() => !!window.boughtBehindRules), false);
  assert.equal(await rules.getAttribute('aria-expanded'), 'true');
  await page.keyboard.press('Escape');
  assert.equal(await rules.getAttribute('aria-expanded'), 'false');

  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(250); // allow the responsive Workshop to remount
    const problems = await page.evaluate(async () => {
      function speak() {
        const speech = document.querySelector('#speech');
        speech.textContent = 'This far Beyond the Ninth. Very well: I shall show you the book. You will find it in Settings. Read it twice.';
        speech.hidden = false;
        return speech;
      }
      speak();
      await document.fonts.ready;
      // His own greeting can end during that wait and take the slip with it, so show it again and measure at once.
      const speech = speak();
      const slip = speech.getBoundingClientRect();
      const problems = [];
      if (!slip.width || !slip.height || slip.left < -1 || slip.right > innerWidth + 1) problems.push('speech outside');
      const purse = document.querySelector('.den-purse p').getBoundingClientRect();
      const restock = document.querySelector('.restock-key').getBoundingClientRect();
      if (purse.right > restock.left + 1 && purse.bottom > restock.top + 1 && purse.top < restock.bottom) {
        problems.push('purse ends at ' + purse.right + ', restock starts at ' + restock.left);
      }
      for (const button of document.querySelectorAll('.den button:not([disabled])')) {
        const r = button.getBoundingClientRect();
        if (!r.width || !r.height) continue;
        if (r.left < -1 || r.right > innerWidth + 1) problems.push('outside ' + button.dataset.act);
        if (r.left < slip.right && r.right > slip.left && r.top < slip.bottom && r.bottom > slip.top) {
          problems.push('speech covers ' + button.dataset.act);
        }
      }
      return problems;
    });
    assert.deepEqual(problems, [], edition + ' ' + width + 'x' + height + ' ' + problems.join(', '));
  }

  // The next Measure's strip with four Afflictions to name, and two coming Omens beside them. Measure VIII has the
  // widest numeral before the Ninth. Up to 1060px none may cut the heading or break the list inside a word, and from
  // 880px, where a lying window holds the whole room, it stays one row.
  await page.evaluate(async () => {
    const { leaveShop, setTarget } = await import('/src/game/game.ts');
    const { clearMeasure } = await import('/src/game/challenge.ts');
    window.__ninefold.adopt((game) => {
      while (game.round < 7) game = setTarget(leaveShop(game), 0);
      const { schedule } = game.challenge;
      return { ...game, challenge: {
        ...game.challenge, schedule: [schedule[0], schedule[1], 'unfinished-figure'], second: 'great-forgetting',
        upcoming: {
          ...clearMeasure(8), kind: 'affliction', severity: 'final', afflictions: ['sealed', 'dormant', 'binding', 'insulated'],
          sealed: [1, 2], dormant: [3, 4], bound: [5, 6], insulated: [7, 8],
        },
      } };
    });
  });
  await page.evaluate(() => document.querySelector('[data-act="record-onward"]')?.click());
  await page.locator('.den .notice-later').waitFor();
  for (const [width, height] of strips) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(250);
    for (const room of ['lab', 'orrery', 'automaton', 'seance', 'grimoire']) {
      const problems = await page.evaluate((room) => {
        const den = document.querySelector('.den');
        den.dataset.theme = room;
        den.classList.toggle('staged', room !== 'lab');
        const line = den.querySelector('.notice-line');
        const heading = line.querySelector('.notice-head b');
        const problems = [];
        if (heading.scrollWidth > heading.clientWidth + 1 && getComputedStyle(heading).overflowX !== 'visible') problems.push('heading cut to ' + heading.clientWidth);
        const list = line.querySelector('.notice-head i').firstChild;
        for (const word of list.data.matchAll(/\S+/g)) {
          const range = document.createRange();
          range.setStart(list, word.index);
          range.setEnd(list, word.index + word[0].length);
          if (new Set([...range.getClientRects()].map((r) => Math.round(r.top))).size > 1) problems.push('broken ' + word[0]);
        }
        const tall = Math.round(line.getBoundingClientRect().height);
        if (innerWidth >= 880 && tall > 70) problems.push('strip ' + tall + ' tall');
        return problems;
      }, room);
      assert.deepEqual(problems, [], edition + ' ' + room + ' ' + width + 'x' + height + ' ' + problems.join(', '));
    }
  }

  // From 1061px on each room has a strip of its own. With the longest list of four and the longest names of two Omens
  // every one shows them whole. The lab's stays as low as it is with nothing announced, since its wares fill the window,
  // and the Seance's ends above the numbers of its board. The longest names come with an Omen asked to the Ninth, and
  // which is the wider second depends on the type.
  await page.evaluate((second) => window.__ninefold.adopt((game) => ({ ...game, challenge: {
    ...game.challenge, schedule: [game.challenge.schedule[0], game.challenge.schedule[1], 'unfinished-figure'], second,
    upcoming: {
      ...game.challenge.upcoming, afflictions: ['offering', 'stained'], sealed: [], dormant: [], bound: [], insulated: [], offering: [1, 2, 3, 4],
      stained: ['red', 'blue', 'blue', 'green', 'green'].map((color, index) => ({ pos: index + 5, color })),
    },
  } })), edition === 'painted' ? 'great-forgetting' : 'alchemists-folly');
  for (const [width, height] of desks) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(250);
    for (const room of ['lab', 'orrery', 'automaton', 'seance', 'grimoire']) {
      const problems = await page.evaluate((room) => {
        const den = document.querySelector('.den');
        den.dataset.theme = room;
        den.classList.toggle('staged', room !== 'lab');
        const notice = den.querySelector('.omen-notice');
        const box = notice.getBoundingClientRect();
        const problems = [];
        for (const [name, selector] of [['heading', '.notice-head b'], ['list', '.notice-head i'], ['Omens', '.notice-later b']]) {
          const field = notice.querySelector(selector);
          const own = field.getBoundingClientRect();
          const range = document.createRange();
          range.selectNodeContents(field);
          const lines = [...range.getClientRects()];
          const outside = (r, of) => r.left < of.left - 2 || r.right > of.right + 2 || r.top < of.top - r.height * 0.4 || r.bottom > of.bottom + r.height * 0.4;
          if (!own.width || lines.some((r) => outside(r, own) || outside(r, box))) problems.push(name + ' cut');
        }
        const more = notice.querySelector('.notice-more').getBoundingClientRect();
        if (more.right > box.right + 2) problems.push('Rules key outside');
        if (room === 'lab' && !den.closest('.edition-engraved') && box.height > 62.5) problems.push('strip ' + box.height + ' tall');
        if (room === 'seance' && notice.offsetTop + notice.offsetHeight > 680) problems.push('strip ends at ' + (notice.offsetTop + notice.offsetHeight));
        return problems;
      }, room);
      assert.deepEqual(problems, [], edition + ' ' + room + ' ' + width + 'x' + height + ' ' + problems.join(', '));
    }
  }

  // The lab's shorter lists keep their icons: of two rules at every width, of three from 1440px. Each is the longest of its kind.
  if (edition === 'painted') for (const [rules, colors, from] of [[2, [], 1061], [3, ['blue', 'blue', 'green', 'green'], 1440]]) {
    await page.evaluate((colors) => window.__ninefold.adopt((game) => ({ ...game, challenge: { ...game.challenge, upcoming: {
      ...game.challenge.upcoming, afflictions: ['offering', colors.length ? 'stained' : 'sealed'],
      sealed: colors.length ? [] : [5, 6, 7, 8, 9], stained: colors.map((color, index) => ({ pos: index + 5, color })),
    } } })), colors);
    for (const [width, height] of desks) {
      await page.setViewportSize({ width, height });
      await page.waitForTimeout(250);
      const shown = await page.evaluate(() => {
        const den = document.querySelector('.den');
        den.dataset.theme = 'lab';
        den.classList.remove('staged');
        const list = den.querySelector('.notice-head i');
        return { icons: den.querySelector('.notice-icons').checkVisibility(), whole: list.scrollHeight <= list.clientHeight + 2, tall: den.querySelector('.notice-line').getBoundingClientRect().height };
      });
      assert.deepEqual(shown, { icons: width >= from, whole: true, tall: 62 }, rules + ' rules at ' + width + 'x' + height);
    }
  }
  assert.deepEqual(errors, []);
  await page.close();
  console.log(edition, sizes.length, 'Workshop sizes and', strips.length + desks.length, 'strips passed.');
}

(async () => {
  // Some systems round the width of every letter to whole pixels, so a line can run longer there. Only Chromium can be told to.
  for (const hinting of chromium.name() === 'chromium' ? ['none', 'full'] : ['']) {
    const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: hinting ? ['--font-render-hinting=' + hinting] : [] });
    try {
      for (const edition of ['painted', 'engraved']) await check(browser, edition);
    } finally { await browser.close(); }
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
