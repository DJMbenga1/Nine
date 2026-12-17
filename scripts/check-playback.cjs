/*
 * Playback checks in a real browser. Run against `npm run dev` (or set NINEFOLD_URL):
 *   node scripts/check-playback.cjs
 * With the same seed and the same moves, an Attempt played in full, hurried at every action, with
 * reduced motion, or with the Crescendo's earlier rule (`?crescendo=strict`) must reach the same game,
 * and the counter must end on the exact score each time. A second press while an action plays must
 * not act twice. Nothing here judges whether the game feels better; it checks that presentation never
 * changes an outcome.
 */
const { chromium } = require('playwright');

const BASE = process.env.NINEFOLD_URL || 'http://localhost:5173/';
const SEED = Number(process.env.NINEFOLD_SEED || 21);
const ACTIONS = Number(process.env.NINEFOLD_ACTIONS || 60);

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
        const same = stones.filter((st) => st && st.color === color).length;
        const open = stones.filter((st) => !st).length;
        if (same === 1 && open === 1) worth += 2;
        else if (open === 2) worth += 0.3;
      }
      if (!pick || worth > pick.worth) pick = { kind: 'place', a: h, b: pos, points: 0, worth };
    }
  }
  return pick ?? top;
};

async function attempt(browser, { query = '', still = false, hurry = false, tempo = 'brisk' }) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on('pageerror', (error) => errors.push(String(error)));
  page.on('console', (msg) => { if (msg.type() === 'error' && !/Failed to load resource/.test(msg.text())) errors.push(msg.text()); });
  await page.addInitScript((s) => {
    localStorage.setItem('ninefold-opened', '1');
    localStorage.setItem('ninefold-settings', JSON.stringify({ music: 0, effects: 0, still: s, tempo: 'brisk' }));
  }, still);
  await page.goto(`${BASE}?debug=1${query}`);
  await page.waitForFunction('window.__ninefold');
  await page.evaluate((seed) => { document.querySelector('#dbg-seed').value = String(seed); }, SEED);
  await page.locator('[data-act="debug-seed"]').first().evaluate((el) => el.click());
  await page.locator('[data-act="begin-chosen"]').first().evaluate((el) => el.click());
  await page.keyboard.press('Space');
  await page.keyboard.press('Space');
  await page.waitForFunction("!document.querySelector('#world').inert");
  // A settled screenshot misses flashes while entering an Omen and scoring the last mill.
  // The table is visible until the Workshop actually takes its place, even in the shop phase.
  await page.evaluate(() => {
    function checkTable() {
      const world = document.querySelector('#world');
      if (!world) return;
      if (world.dataset.at === 'table') {
        const measure = window.__ninefold.game().challenge.measure;
        const omen = measure?.kind === 'omen' ? measure : null;
        const table = world.querySelector('.track > .table');
        if (table.dataset.omen !== (omen ? omen.tier ?? 'final' : undefined) ||
            table.dataset.omens !== omen?.omens.join(' ')) {
          throw new Error(`Wrong board lighting during Measure ${measure?.round}`);
        }
      }
      requestAnimationFrame(checkTable);
    }
    checkTable();
  });
  await page.evaluate((t) => window.__ninefold.tempo(t), tempo);
  await page.waitForTimeout(2000);
  let doubled = 0;
  let inexact = 0;
  let played = 0;
  for (let i = 0; i < ACTIONS; i++) {
    let state = await page.evaluate(() => ({ phase: window.__ninefold.game()?.phase, round: window.__ninefold.game()?.round }));
    if (state.phase === 'shop' && state.round < 4) {
      // On through the record and the Workshop to the next Measure, buying nothing. Each control is
      // waited for, and pressed again until the game moves on.
      for (let tries = 0; tries < 20 && state.phase === 'shop'; tries++) {
        await page.evaluate(() => {
          const onward = document.querySelector('[data-act="record-onward"]');
          if (onward) onward.click();
          else document.querySelector('[data-act="leave"]')?.click();
        });
        await page.waitForTimeout(500);
        state = await page.evaluate(() => ({ phase: window.__ninefold.game()?.phase, round: window.__ninefold.game()?.round }));
      }
      await page.waitForFunction('!window.__ninefold.busy()', null, { polling: 20, timeout: 10000 });
      await page.waitForTimeout(1200);
    }
    // An Omen's page is read before its Measure begins.
    await page.evaluate(() => document.querySelector('[data-act="omen-begin"]')?.click());
    await page.waitForTimeout(100);
    if (state.phase !== 'playing') break;
    const move = await page.evaluate(CHOOSE);
    if (!move) break;
    const before = await page.evaluate(() => window.__ninefold.game().actions);
    // Two presses in the same moment: only the first may act.
    const second = await page.evaluate((m) => {
      if (!window.__ninefold.act(m.kind, m.a, m.b)) throw new Error('the move was refused');
      return window.__ninefold.act(m.kind, m.a, m.b);
    }, move);
    if (second) doubled += 1;
    if (hurry) {
      await page.waitForTimeout(40);
      await page.keyboard.press('Space');
    }
    await page.waitForFunction('!window.__ninefold.busy()', null, { polling: 10, timeout: 30000 });
    const spent = await page.evaluate((b) => b - window.__ninefold.game().actions, before);
    if (spent > 1) doubled += 1;
    try {
      await page.waitForFunction(() => {
        const g = window.__ninefold.game();
        return g.phase !== 'playing' || String(window.__ninefold.shown()) === String(g.scoreExact || g.score);
      }, null, { polling: 10, timeout: 3000 });
    } catch {
      inexact += 1;
    }
    played += 1;
  }
  const final = await page.evaluate(() => {
    const g = window.__ninefold.game();
    return JSON.stringify({ phase: g.phase, round: g.round, score: g.scoreExact || String(g.score), money: g.money, board: g.board.map((s) => s && s.id), hand: g.hand.map((s) => s.id), bag: g.bag.length });
  });
  await page.close();
  return { played, doubled, inexact, errors, final };
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  const runs = {
    full: await attempt(browser, {}),
    hurried: await attempt(browser, { hurry: true }),
    measured: await attempt(browser, { tempo: 'measured' }),
    immediate: await attempt(browser, { tempo: 'immediate' }),
    still: await attempt(browser, { still: true }),
    strict: await attempt(browser, { query: '&crescendo=strict' }),
  };
  await browser.close();
  let failed = false;
  for (const [name, run] of Object.entries(runs)) {
    const same = run.final === runs.full.final;
    const ok = same && run.doubled === 0 && run.inexact === 0 && run.errors.length === 0;
    if (!ok) failed = true;
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${name.padEnd(9)} ${run.played} actions, same game: ${same}, doubled: ${run.doubled}, inexact counter: ${run.inexact}, errors: ${run.errors.length}`);
    for (const error of run.errors.slice(0, 5)) console.log(`       ${error}`);
  }
  console.log(`final: ${runs.full.final}`);
  process.exit(failed ? 1 : 0);
})().catch((error) => { console.error(error); process.exit(1); });
