// Frame timing for Ninefold, either edition, scene by scene (docs/PERFORMANCE.md).
// Usage: npm run dev, then
//   NINEFOLD_URL=http://localhost:5173/engraved.html node scripts/perf/frames.cjs <out.json> [scene ...]
// Each scene records every animation frame for a stretch (requestAnimationFrame timestamps), the long
// animation frames with their scripts (PerformanceObserver 'long-animation-frame'), Chrome's own counters
// (Performance.getMetrics: style, layout, script and task time) and the compositor's account of each frame
// (PipelineReporter: dropped, or presented in part), while the scene idles or plays. THROTTLE=4 slows the
// processor fourfold for the idle and film stretches (THROTTLE_ALL=1: for every stretch); TRACE=<stretch>
// keeps a whole trace of that stretch and its layers, in TRACE_DIR. Compare two sets of runs with
// scripts/perf/compare.cjs.
process.env.NINEFOLD_SCALE ||= '1';
// The kit opens every scene at NINEFOLD_URL, so the edition measured is the one named here.
process.env.NINEFOLD_URL ||= 'http://localhost:5173/engraved.html';
const path = require('path');
const { chromium } = require('playwright');
const fs = require('fs');
const kit = require(process.env.NINEFOLD_KIT || path.join(__dirname, '..', 'press', 'screens.cjs'));
const URL = process.env.NINEFOLD_URL;
const [out, ...only] = process.argv.slice(2);

const THROTTLE = Number(process.env.THROTTLE || 0);
const throttled = (name) => THROTTLE > 1 && (process.env.THROTTLE_ALL || /idle|film/.test(name || ''));
async function startRec(page, name = '') {
  const deep = (process.env.TRACE || '').split(',').includes(name);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Performance.enable');
  if (throttled(name)) await cdp.send('Emulation.setCPUThrottlingRate', { rate: THROTTLE });
  const m0 = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((m) => [m.name, m.value]));
  const events = [];
  const all = deep ? [] : null;
  cdp.on('Tracing.dataCollected', (e) => { for (const x of e.value) { if (all) all.push(x); if (x.name === 'PipelineReporter' && x.ph === 'b') events.push(x); } });
  const cats = deep
    ? (process.env.TRACE_CATS || 'disabled-by-default-devtools.timeline.frame,devtools.timeline,disabled-by-default-devtools.timeline,v8.execute,blink.user_timing,toplevel,cc,disabled-by-default-devtools.timeline.invalidationTracking')
    : 'disabled-by-default-devtools.timeline.frame';
  const layers = deep ? new Map() : null;
  if (deep) {
    await cdp.send('DOM.enable');
    await cdp.send('DOM.getDocument', { depth: -1 });
    cdp.on('LayerTree.layerTreeDidChange', (e) => { for (const l of e.layers || []) { const o = layers.get(l.layerId) || {}; layers.set(l.layerId, { ...o, node: l.backendNodeId ?? o.node, w: l.width, h: l.height, x: l.offsetX, y: l.offsetY, draws: l.drawsContent, parent: l.parentLayerId }); } });
    await cdp.send('LayerTree.enable');
  }
  await cdp.send('Tracing.start', { transferMode: 'ReportEvents', traceConfig: { recordMode: 'recordAsMuchAsPossible', includedCategories: cats.split(',') } });
  await page.evaluate(() => {
    const r = (window.__rec = { t: [], loaf: [], on: true });
    const f = (now) => { r.t.push(now); if (r.on) requestAnimationFrame(f); };
    requestAnimationFrame(f);
    try {
      r.obs = new PerformanceObserver((list) => {
        for (const e of list.getEntries()) {
          r.loaf.push({
            start: e.startTime, dur: e.duration, block: e.blockingDuration, render: e.renderStart ? e.startTime + e.duration - e.renderStart : 0,
            style: e.styleAndLayoutStart ? e.startTime + e.duration - e.styleAndLayoutStart : 0,
            scripts: (e.scripts || []).map((s) => ({ dur: s.duration, inv: s.invoker, fn: s.sourceFunctionName, url: (s.sourceURL || '').split('/').slice(-2).join('/'), pos: s.sourceCharPosition, layout: s.forcedStyleAndLayoutDuration })),
          });
        }
      });
      r.obs.observe({ type: 'long-animation-frame', buffered: false });
    } catch (e) { r.err = String(e); }
  });
  return { cdp, m0, events, all, layers };
}

async function stopRec(page, { cdp, m0, events, all, layers }, name) {
  const done = new Promise((res) => cdp.once('Tracing.tracingComplete', res));
  await cdp.send('Tracing.end');
  await done;
  if (throttled(name)) await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  if (all) fs.writeFileSync(`${process.env.TRACE_DIR || '.'}/${name}.trace.json`, JSON.stringify(all));
  if (layers) {
    const out = {};
    for (const [id, l] of layers) {
      let what = '';
      if (l.node) { try { const d = await cdp.send('DOM.describeNode', { backendNodeId: l.node }); const a = d.node.attributes || []; const at = {}; for (let i = 0; i < a.length; i += 2) at[a[i]] = a[i + 1]; what = `${d.node.nodeName.toLowerCase()}${at.id ? '#' + at.id : ''}${at.class ? '.' + String(at.class).trim().split(/\s+/).join('.') : ''}`; } catch { what = 'gone'; } }
      out[id] = { ...l, what };
    }
    fs.writeFileSync(`${process.env.TRACE_DIR || '.'}/${name}.layers.json`, JSON.stringify(out, null, 1));
  }
  const states = {};
  let smooth = 0;
  for (const e of events) { const f = e.args && e.args.frame_reporter; if (!f) continue; states[f.state] = (states[f.state] || 0) + 1; if (f.affects_smoothness && f.state !== 'STATE_PRESENTED_ALL') smooth++; }
  const r = await page.evaluate(() => { const r = window.__rec; r.on = false; r.obs && r.obs.disconnect(); return { t: r.t, loaf: r.loaf, err: r.err }; });
  const m1 = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((m) => [m.name, m.value]));
  const d = r.t.slice(1).map((x, i) => x - r.t[i]);
  const span = r.t.length > 1 ? r.t[r.t.length - 1] - r.t[0] : 0;
  const expected = Math.round(span / (1000 / 60));
  const missed = d.reduce((s, x) => s + Math.max(0, Math.round(x / (1000 / 60)) - 1), 0);
  const sorted = [...d].sort((a, b) => a - b);
  const pct = (q) => (sorted.length ? sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * q))] : 0);
  const delta = (k) => +(((m1[k] || 0) - (m0[k] || 0)) * 1000).toFixed(0);
  const res = {
    name, url: URL, seconds: +(span / 1000).toFixed(2), frames: d.length, expected, missed,
    fps: span ? +((d.length / span) * 1000).toFixed(1) : 0,
    p50: +pct(0.5).toFixed(1), p95: +pct(0.95).toFixed(1), p99: +pct(0.99).toFixed(1), max: +(sorted[sorted.length - 1] || 0).toFixed(1),
    over20: d.filter((x) => x > 20).length,
    ms: { script: delta('ScriptDuration'), style: delta('RecalcStyleDuration'), layout: delta('LayoutDuration'), task: delta('TaskDuration') },
    nodes: m1.Nodes, layouts: (m1.LayoutCount || 0) - (m0.LayoutCount || 0), styles: (m1.RecalcStyleCount || 0) - (m0.RecalcStyleCount || 0),
    states, dropped: (states.STATE_DROPPED || 0), partial: (states.STATE_PRESENTED_PARTIAL || 0), smoothHit: smooth,
    loaf: r.loaf.sort((a, b) => b.dur - a.dur).slice(0, 8), loafCount: r.loaf.length, loafErr: r.err,
  };
  await cdp.detach();
  console.log(`${name.padEnd(28)} fps ${String(res.fps).padStart(5)}  missed ${String(res.missed).padStart(4)}/${String(res.expected).padEnd(4)} p95 ${String(res.p95).padStart(6)} max ${String(res.max).padStart(7)}  script ${res.ms.script} style ${res.ms.style} layout ${res.ms.layout} task ${res.ms.task}  loaf ${res.loafCount}  DROPPED ${res.dropped} partial ${res.partial}`);
  return res;
}

async function during(page, name, ms, action) {
  const rec = await startRec(page, name);
  const t0 = Date.now();
  if (action) await action();
  const left = ms - (Date.now() - t0);
  if (left > 0) await page.waitForTimeout(left);
  return stopRec(page, rec, name);
}

// The debugging panel the scripts drive the game with is closed before anything is measured: no player
// sees it, and it lays the screen out differently.
async function toWorkshop(browser, room) {
  const page = await kit.open(browser, { tempo: 'brisk', room });
  await kit.midway(page, { seed: 33, board: 'weaver', device: 'astrolabe', moves: 9 });
  await kit.debug(page, false);
  await kit.grant(page, (game) => { const g = window.__ninefold.game(); return game.setTarget(g, Number(g.scoreExact || g.score) + 10); });
  await page.evaluate(() => window.__ninefold.tempo('immediate'));
  for (let i = 0; i < 8; i++) { const ph = await page.evaluate(() => window.__ninefold.game()?.phase); if (ph !== 'playing') break; await kit.step(page); }
  await page.waitForTimeout(2200);
  await page.evaluate(() => window.__ninefold.tempo('brisk'));
  for (let tries = 0; tries < 10; tries++) {
    const onward = await page.evaluate(() => { const el = document.querySelector('[data-act="record-onward"]'); el?.click(); return Boolean(el); });
    if (!onward) break;
    await page.waitForTimeout(600);
  }
  await page.waitForTimeout(3000);
  return page;
}

const SCEN = {
  // The Workshop in each of its earned rooms, idle.
  async rooms(browser, R) {
    for (const room of (process.env.ROOMS || 'orrery,automaton,seance,grimoire').split(',')) {
      const page = await toWorkshop(browser, room);
      const ok = await page.evaluate(() => Boolean(document.querySelector('[data-act="leave"]')));
      R.push({ ...(await during(page, `workshop-idle-${room}`, 4000)), ok });
      await page.close();
    }
  },
  // Overlays over the table, idle: the pause page, the case, the bag.
  async overlays(browser, R) {
    const page = await kit.open(browser, { tempo: 'measured' });
    await kit.midway(page);
    await kit.debug(page, false);
    await page.waitForTimeout(800);
    await page.keyboard.press('Escape'); await page.waitForTimeout(1200);
    R.push(await during(page, 'pause-idle', 3000));
    await page.keyboard.press('Escape'); await page.waitForTimeout(1000);
    for (const act of ['case', 'bag']) {
      const el = page.locator(`[data-act="${act}"]`).first();
      if (!(await el.count())) continue;
      await el.evaluate((b) => b.click()); await page.waitForTimeout(1200);
      R.push(await during(page, `${act}-idle`, 3000));
      await page.keyboard.press('Escape'); await page.waitForTimeout(1000);
    }
    await page.close();
  },
  // The film, as a player opens the game (no debug), then the study it fades into.
  async prelude(browser, R) {
    const page = await browser.newPage({ viewport: kit.SIZE });
    await page.addInitScript(() => localStorage.setItem('ninefold-opened', '1'));
    await page.goto(URL);
    await page.waitForTimeout(800);
    await page.mouse.click(10, 10).catch(() => {});
    R.push(await during(page, 'prelude-film', 6000));
    await page.keyboard.press('Escape').catch(() => {});
    await page.waitForTimeout(1500);
    R.push(await during(page, 'study-after-film', 4000));
    await page.close();
  },
  async study(browser, R) {
    const page = await kit.open(browser);
    await kit.debug(page, false);
    await page.waitForTimeout(1500);
    R.push(await during(page, 'study-idle', 5000));
    R.push(await during(page, 'study-hover-keys', 3000, async () => {
      for (const sel of ['[data-act="new-run"]', '[data-act="codex"]', '[data-act="settings"]']) {
        const b = await page.locator(sel).first().boundingBox().catch(() => null);
        if (b) { await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 12 }); await page.waitForTimeout(300); }
      }
    }));
    R.push(await during(page, 'study-to-preparation', 2500, async () => { await kit.click(page, 'new-run'); }));
    R.push(await during(page, 'preparation-idle', 3000));
    R.push(await during(page, 'preparation-choose', 2500, async () => {
      await page.locator('[data-act="choose-board"]').nth(1).click().catch(() => {});
      await page.waitForTimeout(500);
      await page.locator('[data-act="choose-instrument"]').nth(2).click().catch(() => {});
    }));
    R.push(await during(page, 'reveal-pour', 5000, async () => { await kit.click(page, 'begin-chosen'); }));
    R.push(await during(page, 'reveal-to-table', 3500, async () => { await page.keyboard.press('Space'); await page.keyboard.press('Space'); }));
    await page.close();
  },
  async table(browser, R) {
    const page = await kit.open(browser, { tempo: 'measured' });
    await kit.midway(page);
    await kit.debug(page, false);
    await page.waitForTimeout(1000);
    R.push(await during(page, 'table-idle', 5000));
    R.push(await during(page, 'table-hover-board', 3000, async () => {
      await page.mouse.move(400, 300, { steps: 10 }); await page.mouse.move(1000, 600, { steps: 25 }); await page.mouse.move(700, 450, { steps: 15 });
    }));
    // Measured tempo: every scoring action played out in full.
    R.push(await during(page, 'table-play-measured', 12000, async () => {
      for (let i = 0; i < 4; i++) { const m = await page.evaluate(kit.CHOOSE); if (!m) break; await page.evaluate((x) => window.__ninefold.act(x.kind, x.a, x.b), m); await kit.idle(page); }
    }));
    R.push(await during(page, 'table-pick-stone', 2500, async () => {
      const card = page.locator('.hand .card[data-act="hand"]').first();
      if (await card.count()) { await card.click().catch(() => {}); await page.waitForTimeout(800); await page.keyboard.press('Escape'); }
    }));
    R.push(await during(page, 'pause-open-close', 3000, async () => {
      await page.keyboard.press('Escape'); await page.waitForTimeout(1000); await page.keyboard.press('Escape');
    }));
    R.push(await during(page, 'ledger-open', 2500, async () => { await kit.click(page, 'ledger').catch(() => {}); }));
    R.push(await during(page, 'ledger-idle', 2500));
    await page.keyboard.press('Escape'); await page.waitForTimeout(800);
    R.push(await during(page, 'case-open', 2500, async () => { await page.locator('[data-act="relics"], .relic-rack [data-act]').first().click().catch(() => {}); }));
    await page.keyboard.press('Escape'); await page.waitForTimeout(800);
    await page.close();
  },
  async workshop(browser, R) {
    const page = await kit.open(browser, { tempo: 'brisk' });
    await kit.midway(page, { seed: 33, board: 'weaver', device: 'astrolabe', moves: 9 });
    await kit.grant(page, (game) => { const g = window.__ninefold.game(); return game.setTarget(g, Number(g.scoreExact || g.score) + 10); });
    await page.evaluate(() => window.__ninefold.tempo('brisk'));
    await kit.debug(page, false);
    await page.waitForTimeout(800);
    R.push(await during(page, 'measure-won-to-record', 9000, async () => {
      for (let i = 0; i < 8; i++) { const ph = await page.evaluate(() => window.__ninefold.game()?.phase); if (ph !== 'playing') break; await kit.step(page); }
    }));
    R.push(await during(page, 'record-to-workshop', 6000, async () => {
      const on = page.locator('[data-act="record-onward"]');
      if (await on.count()) await on.first().click().catch(() => {});
    }));
    await page.waitForTimeout(1500);
    R.push(await during(page, 'workshop-idle', 5000));
    R.push(await during(page, 'workshop-pick-buy', 4000, async () => {
      // A key that never stands still (the engraved edition's) is pressed without waiting for it to.
      const press = async (loc) => { await loc.click({ timeout: 2000 }).catch(() => loc.evaluate((el) => el.click()).catch(() => {})); };
      const w = page.locator('[data-act="pick-ware"]');
      if (await w.count()) { await press(w.first()); await page.waitForTimeout(700); }
      const b = page.locator('#ware-detail [data-act="buy-ware"]:not([disabled])');
      if (await b.count()) await press(b.first());
    }));
    R.push(await during(page, 'workshop-leave', 6000, async () => { const l = page.locator('[data-act="leave"]').first(); await l.click({ timeout: 2000 }).catch(() => l.evaluate((el) => el.click()).catch(() => {})); }));
    R.push(await during(page, 'next-measure-or-omen', 4000));
    await page.close();
  },
  async omen(browser, R) {
    const page = await kit.open(browser, { tempo: 'brisk' });
    await kit.midway(page, { seed: 57, board: 'labyrinth', device: 'reckoner', moves: 5, relics: kit.RELICS.slice(0, 6) });
    await kit.grant(page, () => ({ ...window.__ninefold.game(), round: 9 }));
    await kit.debug(page, true);
    await page.selectOption('#dbg-omen', 'black-sun');
    await kit.debug(page, false);
    await page.waitForTimeout(800);
    R.push(await during(page, 'omen-announce', 4000, async () => { await kit.click(page, 'debug-omen'); }));
    R.push(await during(page, 'omen-spread-idle', 4000));
    R.push(await during(page, 'omen-begin', 4000, async () => { await page.evaluate(() => document.querySelector('[data-act="omen-begin"]')?.click()); }));
    R.push(await during(page, 'table-under-omen-idle', 4000));
    await page.close();
  },
  async codex(browser, R) {
    const page = await kit.open(browser);
    await kit.debug(page, false);
    await page.waitForTimeout(800);
    // The Codex is a book of turned pages (src/reader.ts): its contents on the left, a chapter on the right.
    const tap = async (sel) => { const el = page.locator(sel).first(); if (await el.count()) await el.click().catch(() => {}); };
    R.push(await during(page, 'codex-open', 3000, async () => { await tap('.study-menu [data-act="codex"]'); }));
    R.push(await during(page, 'codex-idle', 2500));
    R.push(await during(page, 'codex-turn-pages', 5000, async () => {
      for (let i = 0; i < 8; i++) { await tap('[data-turn="1"]:not([disabled])'); await page.waitForTimeout(350); }
    }));
    R.push(await during(page, 'codex-jump-contents', 4000, async () => {
      const links = page.locator('.f-groups [data-page]');
      const n = await links.count();
      for (const i of [Math.min(n - 1, 8), Math.min(n - 1, 3)]) { if (n) { await links.nth(i).click().catch(() => {}); await page.waitForTimeout(900); } }
    }));
    R.push(await during(page, 'codex-open-entry', 3000, async () => { await tap('[data-item]'); await page.waitForTimeout(900); await tap('[data-book-back]'); }));
    R.push(await during(page, 'codex-find-typing', 4000, async () => {
      const f = page.locator('#book-query').first();
      if (await f.count()) { await f.click().catch(() => {}); await page.keyboard.type('pearl', { delay: 150 }); await page.waitForTimeout(600); await page.keyboard.press('Control+A'); await page.keyboard.press('Backspace'); }
    }));
    await page.close();
  },
  // The rooms below the study, from a save that has found the way down, his lamp and the school's door.
  async below(browser, R) {
    const page = await kit.open(browser);
    await page.addInitScript(() => {
      localStorage.setItem('ninefold-fourth-bell-v1', JSON.stringify({ turned: true, rung: true, open: true, visits: 1 }));
      localStorage.setItem('ninefold-first-game-v1', JSON.stringify({ played: true, won: 5, streak: 5, secret: true, told: true }));
      localStorage.setItem('ninefold-last-school-v1', JSON.stringify({ lifted: true, aligned: true, written: true, open: true }));
    });
    await page.reload();
    await page.waitForFunction('window.__ninefold');
    await kit.debug(page, false);
    await page.waitForTimeout(1500);
    // Each room is asked for as its key would ask, wherever the key is drawn on the screen.
    const go = (act) => page.evaluate((a) => {
      const key = document.createElement('button');
      key.dataset.act = a;
      key.hidden = true;
      document.querySelector('#screen').append(key);
      key.click();
    }, act);
    // Which screen is up, so a room that did not open is not measured as if it had.
    const up = () => page.evaluate(() => document.querySelector('#screen > *')?.className ?? '');
    for (const [room, from] of [['downstairs', null], ['cold-floor', null], ['school', 'downstairs']]) {
      if (from) { await go(from); await page.waitForTimeout(1200); }
      R.push(await during(page, `${room}-open`, 2500, () => go(room)));
      R.push(await during(page, `${room}-idle`, 3000));
      console.log(`  ${room}: the screen up is "${await up()}"`);
    }
    await page.close();
  },
  async settings(browser, R) {
    const page = await kit.open(browser);
    await kit.debug(page, false);
    await page.waitForTimeout(800);
    R.push(await during(page, 'settings-open', 2500, async () => { await kit.click(page, 'settings'); }));
    R.push(await during(page, 'settings-idle', 3000));
    R.push(await during(page, 'settings-drag-volume', 3000, async () => {
      const r = page.locator('input[type="range"]').first();
      const b = await r.boundingBox().catch(() => null);
      if (b) { await page.mouse.move(b.x + 4, b.y + b.height / 2); await page.mouse.down(); await page.mouse.move(b.x + b.width - 4, b.y + b.height / 2, { steps: 40 }); await page.mouse.up(); }
    }));
    await page.close();
  },
};

(async () => {
  const browser = await chromium.launch();
  const R = [];
  for (const [name, fn] of Object.entries(SCEN)) {
    if (only.length && !only.includes(name)) continue;
    try { await fn(browser, R); } catch (e) { console.log(`${name}: FAILED ${String(e).split('\n')[0]}`); R.push({ name, failed: String(e) }); }
  }
  await browser.close();
  if (out) fs.writeFileSync(out, JSON.stringify(R, null, 1));
})();
