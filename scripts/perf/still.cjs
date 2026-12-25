// Preloaded into the tour, to see that a change leaves the look as it was (docs/PERFORMANCE.md):
//   NINEFOLD_URL=<page> NINEFOLD_SIZE=1440x900 node -r ./scripts/perf/still.cjs scripts/engraved/tour.cjs <dir>
// Before each shot every animation and transition on the page is stopped at a fixed moment (a looping one
// at its start, any other at its end), and the window is drawn again whole, so two shots of the same state
// differ only where the look does: not where a flicker was, nor where the browser had redrawn a part of
// the window in another order. After the shot each animation is put back where it was and runs on.
const pw = require('playwright');
const hold = async (page) => page.evaluate(() => {
  const saved = [];
  for (const a of document.getAnimations()) {
    // One driven by a scroll is where its scroll puts it already.
    if (a.timeline && !(a.timeline instanceof DocumentTimeline)) continue;
    try {
      const timing = a.effect?.getComputedTiming?.() || {};
      saved.push([a, a.currentTime, a.playState]);
      a.pause();
      a.currentTime = timing.iterations === Infinity || !isFinite(timing.endTime) ? 0 : timing.endTime;
    } catch {}
  }
  const svgs = [...document.querySelectorAll('svg')].filter((s) => s.querySelector('animate, animateTransform, animateMotion, set'));
  const smil = svgs.map((s) => [s, s.getCurrentTime()]);
  for (const s of svgs) { s.pauseAnimations(); s.setCurrentTime(0); }
  window.__held = { saved, smil };
});
const release = async (page) => page.evaluate(() => {
  const { saved, smil } = window.__held || { saved: [], smil: [] };
  for (const [a, t, state] of saved) { try { a.currentTime = t; if (state === 'running') a.play(); } catch {} }
  for (const [s, t] of smil) { s.setCurrentTime(t); s.unpauseAnimations(); }
  window.__held = null;
}).catch(() => {});
const wrap = (page) => {
  const shot = page.screenshot.bind(page);
  page.screenshot = async (opts) => { await hold(page); await new Promise((r) => setTimeout(r, 120)); await fresh(page); try { return await shot(opts); } finally { await release(page); } };
  return page;
};
const wrapCtx = (ctx) => { const np = ctx.newPage.bind(ctx); ctx.newPage = async (...a) => wrap(await np(...a)); return ctx; };
const launch = pw.chromium.launch.bind(pw.chromium);
pw.chromium.launch = async (...args) => {
  const browser = await launch(...args);
  const np = browser.newPage.bind(browser);
  browser.newPage = async (...a) => wrap(await np(...a));
  const nc = browser.newContext.bind(browser);
  browser.newContext = async (...a) => wrapCtx(await nc(...a));
  return browser;
};
// Every layer drawn again from nothing before the shot: what the browser kept from earlier frames is
// drawn in pieces, in whatever order the page changed, and its edges fall a shade apart from one drawn whole.
async function fresh(page) {
  await page.evaluate(() => document.documentElement.style.setProperty('zoom', '1.0001'));
  await new Promise((r) => setTimeout(r, 350));
  await page.evaluate(() => document.documentElement.style.removeProperty('zoom'));
  await new Promise((r) => setTimeout(r, 500));
}
