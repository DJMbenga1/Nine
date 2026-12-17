// With Vite running, render the actual Web Audio graph and decoded assets in Chromium.
// No sound device needed. NINEFOLD_URL may also point to a built copy of the game.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');

async function check(browser, scene, sampleRate) {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', msg => {
    if (msg.text().includes('A sound could not be made')) errors.push(msg.text());
  });
  await page.addInitScript(({ scene, sampleRate }) => {
    localStorage.setItem('ninefold-settings', JSON.stringify({ music: scene === 'study' ? .6 : 0, effects: 1 }));
    const ctx = new OfflineAudioContext(2, sampleRate * (scene === 'study' ? 114 : 12), sampleRate);
    // The game's gesture handler resumes a suspended real-time context. We
    // advance this one explicitly at the same points as a player's actions.
    window.advance = ctx.resume.bind(ctx);
    ctx.resume = async () => {};
    window.AudioContext = function () { return ctx; };
    window.mix = ctx;
    window.decoded = [];
    const decode = ctx.decodeAudioData.bind(ctx);
    ctx.decodeAudioData = async bytes => {
      const buffer = await decode(bytes);
      window.decoded.push(buffer.duration);
      return buffer;
    };
  }, { scene, sampleRate });
  const url = new URL(process.env.NINEFOLD_URL || 'http://localhost:5173/');
  url.searchParams.set('debug', '1');
  await page.goto(url.href);
  await page.waitForFunction(() => window.__ninefold);
  await page.mouse.click(2, 2);
  await page.waitForFunction(count => window.decoded.length >= count, scene === 'study' ? 5 : 3);
  const result = await page.evaluate(async scene => {
    const { sound, voices, music } = window.__ninefold;
    const events = [];
    let maxVoices = 0;
    const at = (time, play) => events.push(window.mix.suspend(time).then(async () => {
      await play();
      maxVoices = Math.max(maxVoices, voices());
      await window.advance();
    }));
    if (scene === 'study') {
      // Give the normal one-second scheduler a tick inside its lookahead.
      at(105, async () => {
        for (let i = 0; i < 30 && music().passes < 2; i++) await new Promise(r => setTimeout(r, 100));
        if (music().passes < 2) throw Error('The loop was not queued');
      });
    } else {
      at(.12, () => sound.lift());
      at(.42, () => sound.place(1, { ring: 2 }));
      at(.84, () => sound.page());
      at(1.5, () => sound.move(2, { distance: 3, pan: .3 }));
      for (let i = 1; i <= 30; i++) {
        at(2 + i * .157, () => {
          sound.mill({ double: false, count: 1, tier: 4, surge: .85, color: 'blue' });
          sound.pluck(i, 4);
          if ([3, 5, 8, 12, 16, 21].includes(i)) sound.flourish(i);
          sound.stoneNote('red', i, 50, false);
          sound.multiply(4, i % 3, 4);
          sound.land(4);
        });
      }
      at(7, () => sound.resolve(30, 6));
    }
    const mix = await window.mix.startRendering();
    await Promise.all(events);
    const samples = mix.getChannelData(0);
    let peak = 0;
    for (let c = 0; c < 2; c++) for (const value of mix.getChannelData(c)) peak = Math.max(peak, Math.abs(value));
    const rms = (start, duration) => {
      const slice = samples.subarray(start * mix.sampleRate, (start + duration) * mix.sampleRate);
      return Math.sqrt(slice.reduce((sum, x) => sum + x*x, 0) / slice.length);
    };
    const levels = scene === 'study'
      ? Array.from({ length: 52 }, (_, i) => rms(86 + i * .5, .5))
      : [.42, .84, 1.5, 2.2, 4, 6, 7.2].map(t => rms(t, .4));
    // Compare isolated gestures over equal windows, before the next action.
    const touch = scene === 'effects' ? { lift: rms(.12, .12), land: rms(.42, .12) } : undefined;
    return { peak, touch, floor: Math.min(...levels), maxVoices, durations: window.decoded };
  }, scene);
  assert.deepEqual(errors, []);
  assert.ok(result.durations.some(n => Math.abs(n - 93) < .1), 'missing strings');
  assert.ok(result.durations.some(n => Math.abs(n - 24) < .1), 'missing contacts');
  assert.ok(result.maxVoices <= 48);
  if (result.touch) {
    const { lift, land } = result.touch;
    assert.ok(lift > .0003 && lift < land * .45, 'pickup must be present but much softer than placement');
    assert.ok(land < .016, 'the stone contact is too loud');
  }
  assert.ok(result.peak < .95 && result.peak > .04, 'unexpected peak or clipping');
  assert.ok(result.floor > .0005, 'gap in the music or a missing gesture');
  console.log(scene, sampleRate, result);
  await page.close();
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try {
    await check(browser, 'study', 44100);
    await check(browser, 'effects', 48000);
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
