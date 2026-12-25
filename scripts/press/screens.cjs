/*
 * The press kit's screenshots, taken from the game itself. Run against `npm run dev` (or set NINEFOLD_URL):
 *   node scripts/press/screens.cjs [outDir=public/press/screens] [scene ...]
 * Each scene opens the game with a fixed seed and plays it to the moment shown, so the same game
 * gives the same pictures. The debug panel is used to set the scene up and is put away before each
 * picture, so nothing in a picture is anything a player could not see.
 */
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const BASE = process.env.NINEFOLD_URL || 'http://localhost:5173/painted.html';
// The game is laid out for a 1440 × 900 window; the pictures are taken at 4/3 of that, 1920 × 1200.
const [W, H] = (process.env.NINEFOLD_SIZE || '1440x900').split('x').map(Number);
const SIZE = { width: W, height: H };
const SCALE = Number(process.env.NINEFOLD_SCALE || 4 / 3);
const [outArg, ...only] = process.argv.slice(2);
const OUT = path.resolve(outArg || 'public/press/screens');

/** The next move: the best scoring one, or else a placement that joins a stone of its color on an open line. */
const CHOOSE = async () => {
  const top = window.__ninefold.best();
  if (top && top.points > 0) return top;
  const { boardOf } = await import('/src/game/board.ts');
  const { placementTargets } = await import('/src/game/game.ts');
  const g = window.__ninefold.game();
  const geo = boardOf(g.boardId);
  let pick = null;
  for (let h = 0; h < g.hand.length; h++) {
    const color = g.hand[h].color;
    for (const pos of placementTargets(g, h)) {
      let worth = 0;
      for (const mill of geo.mills) {
        if (!mill.includes(pos)) continue;
        const stones = mill.filter((q) => q !== pos).map((q) => g.board[q]);
        const same = stones.filter((st) => st && (st.color === color || st.color === 'prismatic')).length;
        const open = stones.filter((st) => !st).length;
        if (same === 1 && open === 1) worth += 2;
        else if (open === 2) worth += 0.3;
      }
      if (!pick || worth > pick.worth) pick = { kind: 'place', a: h, b: pos, points: 0, worth };
    }
  }
  return pick ?? top;
};

async function open(browser, { query = '', tempo = 'brisk', cosmetic = 1, room = process.env.NINEFOLD_ROOM } = {}) {
  const page = await browser.newPage({ viewport: SIZE, deviceScaleFactor: SCALE });
  page.errors = [];
  page.on('pageerror', (error) => page.errors.push(String(error)));
  await page.addInitScript(([t, c, w]) => {
    localStorage.setItem('ninefold-opened', '1');
    localStorage.setItem('ninefold-settings', JSON.stringify({ music: 0, effects: 0, still: false, tempo: t, ...(w ? { workshop: w } : {}) }));
    // A room other than the first is shown only once it has been earned.
    if (w) localStorage.setItem('ninefold-workshops', JSON.stringify(['lab', w]));
    // The game's cosmetic randomness (his lines, the room's small motions) comes from Math.random and
    // never from the seed; it is seeded here too, so a scene is taken the same way each time.
    let a = c >>> 0;
    Math.random = () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let x = Math.imul(a ^ (a >>> 15), 1 | a);
      x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
      return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
    };
  }, [tempo, cosmetic, room]);
  await page.goto(`${BASE}?debug=1${query}`);
  await page.waitForFunction('window.__ninefold');
  await page.evaluate(() => document.fonts.ready);
  // The playtest notes' key is shown only to a playtest or with debugging on.
  await page.addStyleTag({ content: '[data-act="copy-playlog"] { display: none !important; }' });
  return page;
}

/** The debug panel takes a strip of the window; it is shown only while a scene is set up. */
async function debug(page, on) {
  const is = await page.evaluate(() => document.body.classList.contains('debug-on'));
  if (is !== on) {
    await page.evaluate(() => document.activeElement?.blur?.());
    await page.keyboard.press('Backquote');
  }
  await page.waitForTimeout(150);
}

async function click(page, act, extra = '') {
  // A key drawn into a plate is an SVG shape, which has no click() of its own.
  await page.locator(`[data-act="${act}"]${extra}`).first().evaluate((el) => (typeof el.click === 'function' ? el.click() : el.dispatchEvent(new MouseEvent('click', { bubbles: true }))));
}

/** A new Attempt on a seed, through the preparation and the opened bag to the table. */
async function begin(page, seed, { board, device } = {}) {
  await debug(page, true);
  await page.evaluate((s) => { document.querySelector('#dbg-seed').value = String(s); }, seed);
  await click(page, 'debug-seed');
  await page.waitForTimeout(400);
  if (board) await click(page, 'choose-board', `[data-board="${board}"]`);
  if (device) await click(page, 'choose-instrument', `[data-instrument="${device}"]`);
  await page.waitForTimeout(200);
  await click(page, 'begin-chosen');
  await page.waitForTimeout(300);
  await page.keyboard.press('Space');
  await page.keyboard.press('Space');
  await page.waitForFunction("!document.querySelector('#world').inert");
  await page.waitForTimeout(1200);
  await answerTray(page);
}

/** A relic that asks for stones to change as it comes (the Hall of Mirrors, say) is given the first it offers. */
async function answerTray(page) {
  for (let i = 0; i < 12; i++) {
    const confirm = page.locator('[data-act="confirm-nature"]:visible').first();
    if (!(await confirm.count())) return;
    if (await confirm.isEnabled()) {
      await confirm.click();
      await page.waitForTimeout(800);
      continue;
    }
    await page.locator('[data-act="nature-stone"]:visible').nth(i).click();
    await page.waitForTimeout(150);
  }
}

async function idle(page) {
  await page.waitForFunction('!window.__ninefold.busy()', null, { polling: 20, timeout: 30000 });
}

/** Plays one move and waits for it to finish. Returns the move, or null when there is none. */
async function step(page) {
  const move = await page.evaluate(CHOOSE);
  if (!move) return null;
  await page.evaluate((m) => window.__ninefold.act(m.kind, m.a, m.b), move);
  await idle(page);
  return move;
}

async function grant(page, edit, arg) {
  await page.evaluate(async ([source, a]) => {
    const game = await import('/src/game/game.ts');
    const relics = await import('/src/game/relics.ts');
    const fn = new Function('game', 'relics', 'a', `return (${source})(game, relics, a);`);
    const next = fn(game, relics, a);
    window.__ninefold.adopt(() => next);
  }, [edit.toString(), arg]);
  await page.waitForTimeout(300);
  await answerTray(page);
}

async function shoot(page, name) {
  await debug(page, false);
  await page.mouse.move(SIZE.width - 2, SIZE.height - 2);
  await page.waitForTimeout(500);
  const file = path.join(OUT, `${name}.jpg`);
  await page.screenshot({ path: file, type: 'jpeg', quality: 88 });
  console.log(`saved ${path.relative(process.cwd(), file)}`);
}

/** Frames through one scoring action, for choosing the moment it is best seen. */
async function burst(page, name, move, every = 160) {
  await debug(page, false);
  await page.mouse.move(SIZE.width - 2, SIZE.height - 2);
  const dir = path.join(OUT, 'burst', name);
  fs.mkdirSync(dir, { recursive: true });
  await page.evaluate((m) => window.__ninefold.act(m.kind, m.a, m.b), move);
  for (let i = 0; i < 40; i++) {
    await page.waitForTimeout(every);
    await page.screenshot({ path: path.join(dir, `${String(i).padStart(2, '0')}.jpg`), type: 'jpeg', quality: 88 });
    if (!(await page.evaluate(() => window.__ninefold.busy()))) break;
  }
  await idle(page);
  console.log(`burst in ${path.relative(process.cwd(), dir)}`);
}

/** One picture a fixed time into a scoring action, as the first beat is reckoned. */
async function moment(page, name, move, wait) {
  await debug(page, false);
  await page.mouse.move(SIZE.width - 2, SIZE.height - 2);
  await page.evaluate((m) => window.__ninefold.act(m.kind, m.a, m.b), move);
  await page.waitForTimeout(wait);
  const file = path.join(OUT, `${name}.jpg`);
  await page.screenshot({ path: file, type: 'jpeg', quality: 88 });
  console.log(`saved ${path.relative(process.cwd(), file)}`);
  await idle(page);
}

const RELICS = ['the-ninth-bell', 'hall-of-mirrors', 'the-phoenix', 'twin-crown', 'the-keystone', 'spirit-lantern', 'the-kaleidoscope', 'the-mint'];

/** An Attempt some way in: relics on the rack, a full purse and stones standing on the board. */
async function midway(page, { seed = 21, board = 'classic', device = 'carillon', moves = 12, relics = RELICS } = {}) {
  await begin(page, seed, { board, device });
  await page.evaluate(() => window.__ninefold.tempo('immediate'));
  for (const id of relics) await grant(page, (game, _r, a) => game.grantRelic(window.__ninefold.game(), a), id);
  await grant(page, (game) => game.grantMoney(window.__ninefold.game(), 46));
  await grant(page, (game) => game.setTarget(window.__ninefold.game(), 99999));
  await grant(page, (game) => game.setActions(window.__ninefold.game(), 30));
  for (let i = 0; i < moves; i++) if (!(await step(page))) break;
  // A target the score is well on its way to, and the actions a Measure might have left at this point.
  await grant(page, (game) => {
    const g = window.__ninefold.game();
    const score = Number(g.scoreExact || g.score);
    return game.setActions(game.setTarget(g, Math.max(100, Math.round((score * 1.7) / 50) * 50)), 9);
  });
  await page.evaluate(() => window.__ninefold.tempo('measured'));
  await page.waitForTimeout(800);
}

const SCENES = {
  async study(browser) {
    const page = await open(browser);
    await debug(page, false);
    await page.waitForTimeout(1500);
    await shoot(page, '01-study');
    return page;
  },
  async preparation(browser) {
    const page = await open(browser);
    await debug(page, true);
    await page.evaluate(() => { document.querySelector('#dbg-seed').value = '9'; });
    await click(page, 'debug-seed');
    await page.waitForTimeout(600);
    await debug(page, false);
    await page.locator('[data-act="choose-board"][data-board="nexus"]').first().click();
    await page.locator('[data-act="choose-instrument"][data-instrument="prism"]').first().click();
    await page.waitForTimeout(400);
    await shoot(page, '02-preparation');
    return page;
  },
  async table(browser) {
    const page = await open(browser, { query: '&strain=3', tempo: 'measured' });
    await midway(page);
    await shoot(page, '03-table');
    // The next scoring action, played out at the measured tempo.
    await page.evaluate(() => window.__ninefold.tempo('measured'));
    let move = await page.evaluate(() => window.__ninefold.best());
    for (let i = 0; i < 6 && (!move || move.points <= 0); i++) {
      await page.evaluate(() => window.__ninefold.tempo('immediate'));
      await step(page);
      await page.evaluate(() => window.__ninefold.tempo('measured'));
      move = await page.evaluate(() => window.__ninefold.best());
    }
    if (move && move.points > 0) {
      if (process.env.NINEFOLD_BURST) await burst(page, 'scoring', move);
      else await moment(page, '04-scoring', move, 320);
    }
    return page;
  },
  async workshop(browser) {
    const page = await open(browser, { tempo: 'brisk' });
    await midway(page, { seed: 33, board: 'weaver', device: 'astrolabe', moves: 9 });
    // The next scoring action completes the Measure.
    await grant(page, (game) => {
      const g = window.__ninefold.game();
      return game.setTarget(g, Number(g.scoreExact || g.score) + 10);
    });
    await page.evaluate(() => window.__ninefold.tempo('immediate'));
    for (let i = 0; i < 8; i++) {
      const phase = await page.evaluate(() => window.__ninefold.game().phase);
      if (phase !== 'playing') break;
      await step(page);
    }
    await page.waitForTimeout(2200);
    await page.evaluate(() => window.__ninefold.tempo('measured'));
    await shoot(page, '05-record');
    for (let tries = 0; tries < 10; tries++) {
      const onward = await page.evaluate(() => {
        const el = document.querySelector('[data-act="record-onward"]');
        el?.click();
        return Boolean(el);
      });
      if (!onward) break;
      await page.waitForTimeout(600);
    }
    // He greets you as you come up; the picture is taken while he is still speaking.
    await page.waitForFunction(() => document.querySelector('#speech')?.hidden === false, null, { timeout: 10000 }).catch(() => {});
    await page.waitForTimeout(1400);
    const relic = page.locator('[data-act="pick-ware"][data-kind="relic"]').first();
    if (await relic.count()) await relic.click();
    else await page.locator('[data-act="pick-ware"]').nth(1).click();
    await page.waitForTimeout(200);
    await shoot(page, '06-workshop');
    return page;
  },
  async omen(browser) {
    const page = await open(browser, { tempo: 'brisk' });
    await midway(page, { seed: 57, board: 'labyrinth', device: 'reckoner', moves: 5, relics: RELICS.slice(0, 6) });
    // The Black Sun is a Final Omen, so it is shown on the Ninth.
    await grant(page, () => ({ ...window.__ninefold.game(), round: 9 }));
    await debug(page, true);
    await page.selectOption('#dbg-omen', 'black-sun');
    await click(page, 'debug-omen');
    await page.waitForTimeout(1500);
    await shoot(page, '07-omen');
    await page.evaluate(() => document.querySelector('[data-act="omen-begin"]')?.click());
    await page.waitForTimeout(1200);
    await grant(page, (game) => game.setTarget(window.__ninefold.game(), 99999));
    await page.evaluate(() => window.__ninefold.tempo('immediate'));
    for (let i = 0; i < 6; i++) if (!(await step(page))) break;
    await grant(page, (game) => {
      const g = window.__ninefold.game();
      const score = Number(g.scoreExact || g.score);
      return game.setTarget(g, Math.max(100, Math.round((score * 1.8) / 50) * 50));
    });
    await page.evaluate(() => window.__ninefold.tempo('measured'));
    await page.waitForTimeout(1500);
    await shoot(page, '08-under-omen');
    return page;
  },
  async codex(browser) {
    const page = await open(browser);
    await debug(page, false);
    await page.locator('.study-menu [data-act="codex"]').click();
    await page.waitForTimeout(800);
    await page.locator('.f-groups [data-page="stones"]').click();
    await page.waitForTimeout(900);
    await shoot(page, '09-codex');
    return page;
  },
  async closing(browser) {
    const page = await open(browser, { tempo: 'brisk' });
    await midway(page, { seed: 21, moves: 10 });
    await grant(page, (game) => game.setActions(window.__ninefold.game(), 1));
    await page.evaluate(() => window.__ninefold.tempo('immediate'));
    await step(page);
    await page.waitForTimeout(3000);
    for (let tries = 0; tries < 6; tries++) {
      const screen = await page.evaluate(() => document.querySelector('.screen')?.className ?? '');
      if (/victory|defeat|closing|ending/.test(screen)) break;
      await page.evaluate(() => document.querySelector('[data-act="record-onward"]')?.click());
      await page.waitForTimeout(1200);
    }
    await page.waitForTimeout(1500);
    await shoot(page, '10-closing');
    return page;
  },
  /** The record of an Attempt that completed the Ninth: the last Measure of nine, won with its last action. */
  async victory(browser) {
    const page = await open(browser, { tempo: 'brisk' });
    await midway(page, { seed: 21, moves: 10 });
    await grant(page, () => ({ ...window.__ninefold.game(), round: 9, target: 10, targetExact: '10', actions: 1 }));
    await page.evaluate(() => window.__ninefold.tempo('immediate'));
    await step(page);
    await page.waitForTimeout(3000);
    for (let tries = 0; tries < 6; tries++) {
      if (await page.evaluate(() => !!document.querySelector('.certificate'))) break;
      await page.evaluate(() => document.querySelector('[data-act="record-onward"]')?.click());
      await page.waitForTimeout(1200);
    }
    await page.waitForTimeout(1500);
    await shoot(page, '11-victory');
    return page;
  },
};

module.exports = { SIZE, SCALE, OUT, CHOOSE, RELICS, SCENES, open, debug, click, begin, idle, step, grant, answerTray, shoot, burst, moment, midway };

if (require.main === module) (async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  let failed = false;
  for (const [name, scene] of Object.entries(SCENES)) {
    if (only.length && !only.includes(name)) continue;
    const page = await scene(browser);
    if (page.errors.length) {
      failed = true;
      console.error(`${name}: page errors`, page.errors.slice(0, 5));
    }
    await page.close();
  }
  await browser.close();
  process.exit(failed ? 1 : 0);
})();
