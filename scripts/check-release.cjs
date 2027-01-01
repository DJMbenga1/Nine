// Run against Vite or production preview. Isolated browser storage only.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const url = process.env.NINEFOLD_URL || 'http://127.0.0.1:5173/';
const out = process.env.NINEFOLD_SHOTS;

async function check(browser) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, reducedMotion: 'reduce' });
  const errors = [];
  page.on('pageerror', err => { console.error(err); errors.push(err.message); });
  page.setDefaultTimeout(30000);
  await page.addInitScript(() => {
    window.ninefoldDesktop = { dev: false, achieve() {}, isFullscreen: () => false, setFullscreen() {}, quit() {} };
    window.ninefoldStorage = {
      getItem: k => localStorage.getItem(k), setItem: (k, v) => localStorage.setItem(k, v),
      removeItem: k => localStorage.removeItem(k),
    };
    const pad = { connected: true, mapping: 'standard', buttons: Array.from({ length: 17 }, () => ({ pressed: false })), axes: [0,0,0,0] };
    Object.defineProperty(navigator, 'getGamepads', { value: () => [pad] });
    const frames = () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    window.padTest = async button => {
      if (button === 'disconnect') pad.connected = false;
      else if (button === 'connect') {
        pad.connected = true;
        window.dispatchEvent(new Event('gamepadconnected'));
      } else {
        pad.buttons[button].pressed = true;
        await frames();
        pad.buttons[button].pressed = false;
      }
      await frames();
    };
  });
  const press = async button => {
    await page.evaluate(b => window.padTest(b), button);
    console.log(button, await page.evaluate(() => document.activeElement.outerHTML.slice(0, 98)));
  };
  const act = key => page.locator('[data-act="' + key + '"]:visible').first().click();
  const shot = async key => {
    if (!out) return;
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: out + '/' + key + '.jpg', quality: 90 });
  };
  const saved = () => page.evaluate(() => localStorage.getItem('ninefold-attempt-standard'));
  await page.goto(url, { timeout: 120000 });
  await act('settings');
  await act('set-large');
  await shot('settings');
  assert.ok(await page.locator('html.large-text').count());
  await act('title');
  await act('new-run');
  await shot('intro');
  assert.equal(await page.locator('[data-act=first-lesson]:focus').count(), 1);
  await page.locator('summary').first().click();
  await page.locator('.opening-story[open]').waitFor();
  await act('begin-studies');
  await shot('cabinet');
  await act('title');
  await page.evaluate(() => localStorage.removeItem('ninefold-opened'));
  await page.reload();
  await act('new-run');
  await press(0);
  await act('begin-run');
  await page.locator('#lesson-note button').waitFor();
  await shot('lesson');
  assert.equal(await page.locator('#lesson-note button:focus').count(), 1);
  for (const [width,height] of [[1280,720], [1280,800], [1920,1080], [390,844]]) {
    await page.setViewportSize({ width, height });
    await page.evaluate(() => document.fonts.ready);
    const size = await page.locator('#hand .card .base-value').first().evaluate(el => parseFloat(getComputedStyle(el).fontSize));
    console.log(width, height, 'stone value', size);
    if (width >= 1280) assert.ok(size * 720 / height >= 14, 'stone value scaled to 720p');
    else assert.ok(size >= 14);
    assert.equal(await page.locator('.score-gap:visible, .phone-gap:visible').innerText(), '125 to go');
    await shot('hand-' + width + '-' + height);
  }
  await page.setViewportSize({ width: 1280, height: 720 });
  await press(0);
  await page.locator('.lesson-goal').waitFor();
  await press(1);
  await page.locator('#hand .lesson-choice:focus').first().waitFor();
  await press('disconnect');
  await press('connect');
  await press(0);
  await shot('selected');
  assert.equal(await page.locator('.seat[data-pos="0"]:focus').count(), 1);
  // Real closures remain marked. Off-route points in the lesson stay quiet.
  const crosses = await page.locator('.point-cue').evaluateAll(cues =>
    cues.flatMap((cue, i) => cue.dataset.cue === 'no' ? [i] : []));
  const closed = await page.locator('.seat.closed').evaluateAll(nodes => nodes.map(el => Number(el.dataset.pos)));
  assert.deepEqual(crosses, closed);
  assert.ok(closed.includes(8));
  assert.ok(await page.locator('#hand .card').evaluateAll(cards => cards.every(card => {
    const label = card.querySelector('.name').getBoundingClientRect();
    return label.bottom <= card.getBoundingClientRect().bottom + 1;
  })));
  await press(0);
  await page.waitForFunction(() => JSON.parse(localStorage.getItem('ninefold-attempt-standard')).attempt.game.board[0]);
  await page.locator('.lesson-choice').first().waitFor();
  await act('pause');
  await act('save-quit');
  const before = await saved();
  await act('new-run');
  await act('first-lesson');
  const dialog = page.locator('dialog.save-dialog[open]');
  assert.equal(await dialog.locator(':focus').textContent(), 'Cancel');
  await press(1);
  await dialog.waitFor({ state: 'hidden' });
  assert.equal(await saved(), before);
  await act('first-lesson');
  await press(5);
  await press(0);
  await dialog.waitFor({ state: 'hidden' });
  assert.equal(JSON.parse(await saved()).attempt.game.board[0], null);
  const good = await page.evaluate(() => {
    const raw = localStorage.getItem('ninefold-profile');
    localStorage.setItem('ninefold-profile', raw.slice(0, -1));
    return raw;
  });
  await page.reload();
  await dialog.waitFor();
  await shot('recovery');
  assert.equal(await page.evaluate(() => localStorage.getItem('ninefold-profile')), good.slice(0, -1));
  await dialog.getByText('Start fresh…').click();
  await dialog.getByText('Cancel').click();
  await dialog.getByText(/Restore Latest/).click();
  assert.equal(await dialog.locator(':focus').textContent(), 'Cancel');
  await press(1);
  await dialog.getByText(/Restore Latest/).click();
  assert.equal(await page.evaluate(() => localStorage.getItem('ninefold-profile')), good.slice(0, -1));
  await Promise.all([page.waitForEvent('load'), dialog.getByRole('button', { name: 'Restore', exact: true }).click()]);
  await page.waitForFunction(() => !document.querySelector('.save-dialog') && !!document.querySelector('[data-act="new-run"]'));
  assert.equal(await page.evaluate(() => localStorage.getItem('ninefold-profile')), good);
  assert.ok(await page.evaluate(() => Object.keys(localStorage).some(k => k.startsWith('ninefold-recovery-damaged-'))));
  assert.ok(await saved());
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await act('new-run');
  await act('begin-chosen');
  assert.ok(await saved());
  assert.equal(JSON.parse(await saved()).attempt.game.lesson, undefined);
  assert.deepEqual(errors, []);
  console.log('Fresh desktop profile, lesson, pad, large text, safe replacement and recovery passed.');
}
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try { await check(browser); } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
