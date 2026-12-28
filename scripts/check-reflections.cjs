// Against npm run dev, run node scripts/check-reflections.cjs with Playwright installed.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const base = process.env.NINEFOLD_URL || 'http://localhost:5173/';

// An action that closes two lines scores one formation, the highest it completes. Both lines take its name,
// and what it passes over (a Double Mill, or a Reflection beneath a Spectrum) is neither named nor drawn.
// For these actions each group names the lit lines through the direct strikes, followed by each relic
// replay in playback order.
const pulseRelics = ['chromatic-bridge', 'the-long-road'];
// The Monochord triples a Double or Linked Mill's pulse. Neither line is one here, so it has to stay dark.
const table = ['harmonic-crown', ...pulseRelics];
const cases = [
  { formation: 'reflection', passed: 'double', points: [1, 2, 4, 5, 6, 7], to: 0,
    eternal: 0, emberAt: 7, relics: ['the-silver-diptych', ...table, 'aftershock'],
    paths: [[0, 2, 3]], harmonica: 2, groups: [[0, 2], [3], [2]] },
  // The whole Spectrum scores on line 8, so its pulse is the strong one, and crosses line 9 to reach line 4.
  { formation: 'spectrum', passed: 'double', points: [0, 1, 2, 8, 9, 10, 16, 17, 19, 20], to: 18,
    eternal: 18, emberAt: 19, relics: ['three-principles', ...table, 'aftershock'],
    channels: [[16, 0], [20, 8]], paths: [[0, 8], [4, 8, 9]], harmonica: 4, groups: [[0, 4, 8], [9], [0], [4], [8]] },
  // Equal distances. The Harmonica repeats line 0, though line 4 plays last.
  { formation: 'spectrum', passed: 'double', points: [0, 1, 2, 8, 9, 10, 16, 17, 19, 20], to: 18,
    eternal: 18, emberAt: 19, relics: ['three-principles', ...table, 'aftershock'],
    channels: [[19, 0], [20, 8]], paths: [[0, 8, 9], [4, 8, 9]], harmonica: 0, groups: [[0, 4, 8], [9], [0], [4], [8]] },
  // Line 2 stands opposite line 0, but the Reflection between them gives way, so points 4 and 5 stay quiet.
  { formation: 'spectrum', passed: 'reflection', points: [1, 2, 4, 5, 6, 7, 8, 9, 10, 16, 17, 18], to: 0,
    eternal: 7, emberAt: 1, scoring: [0, 1, 2, 6, 7, 8, 9, 10, 16, 17, 18], groups: [[0, 4, 8], [3]] },
  { formation: 'simple', points: [0, 1], to: 2 },
  { formation: 'simple', points: [1, 2], to: 0, ember: true, mastery: 2 },
  { formation: 'restoration', points: [0, 1], to: 2 },
  { formation: 'exchange', points: [0, 2, 8, 9, 10], from: 9, to: 1, scoring: [0, 1, 2] },
  { formation: 'double', points: [0, 2, 9, 17], to: 1 },
  { formation: 'linked', points: [0, 1, 2, 3], to: 4 },
  { formation: 'reflection', points: [0, 1, 2, 4, 6], to: 5 },
  // A lone red neighbor on either side is fine. Finish the inward mill and the last placement matters.
  { formation: 'reflection', points: [0, 1, 2, 4, 5, 13], to: 6, scoring: [0, 1, 2, 4, 5, 6] },
  { formation: 'reflection', points: [0, 1, 2, 4, 5, 9], to: 6, scoring: [0, 1, 2, 4, 5, 6] },
  { formation: 'linked', points: [0, 1, 2, 4, 5, 13, 21], to: 6, scoring: [4, 5, 6, 13, 21] },
  { formation: 'double', points: [0, 1, 2, 4, 6, 13, 21], to: 5, scoring: [4, 5, 6, 13, 21] },
  { formation: 'bridge', points: [6, 7, 0, 22, 23, 16], to: 15 },
  { formation: 'spectrum', points: [0, 1, 2, 8, 9, 10, 16, 17], to: 18 },
  { formation: 'perfect-ring', points: [1, 2, 3, 4, 5, 6, 7], to: 0 },
  { formation: 'perfect-ring', points: [0, 2, 3, 4, 5, 6, 7], to: 1, mastery: 3, breakthrough: true, relics: ['crown-of-rings'] },
  { formation: 'simple', points: [0, 5], to: 2, glass: true, scoring: [0, 1, 2] },
  { formation: 'linked', points: [0, 2, 5, 6], to: 7, glass: true, scoring: [0, 1, 2, 6, 7] },
  { formation: 'perfect-ring', points: [0, 2, 3, 4, 5, 6], to: 7, glass: true, scoring: [0, 1, 2, 3, 4, 5, 6, 7] },
];

async function play({ formation, passed, points, from, to, glass, ember, emberAt, eternal, relics, channels, paths, mastery = 1, breakthrough }) {
  const { createRun, allStones, grantEngraving, previewPlace, previewMove, standingLineColors } = await import('/src/game/game.ts');
  const { FORMATION_DEFS } = await import('/src/game/defs.ts');
  const { asOrdinary, arrange } = await import('/tests/helpers.ts');
  const game = asOrdinary(createRun(17, { challenges: false, keepsakes: false }));
  game.mastery[formation] = mastery;
  if (breakthrough) game.progress.breakthroughs[formation] = 1;
  // A later Measure can have a larger collection than the starting bag.
  while (allStones(game).length <= points.length) game.bag.push({ ...game.hand[0], id: 'extra' + game.bag.length });
  const pieces = allStones(game);
  for (const [i, pos] of [...points, to].entries()) {
    const stone = pieces[i];
    stone.color = passed || formation === 'spectrum' ? ['red', 'blue', 'green'][Math.floor(pos / 8)] : 'red';
    // Wild corners let the blue side meet the two red mills.
    if ((formation === 'reflection' && passed) || passed === 'reflection') {
      if (pos === 0 || pos === 6) stone.color = 'prismatic';
      if (pos === 7) stone.color = 'blue';
    }
    if (pos === (ember ? to : emberAt)) stone.intrinsic = 'ember';
    if (pos === eternal) stone.intrinsic = 'eternal';
  }
  if (glass) {
    // Point 1 reflects point 5. Give it enough value to win The Returning Note.
    pieces[points.indexOf(5)].baseValue = 40;
    if (formation === 'perfect-ring') pieces[points.length].intrinsic = 'eternal';
  }
  let state = arrange(game, {
    hand: [pieces[points.length].id],
    board: Object.fromEntries(points.map((pos, i) => [pos, pieces[i].id])),
    relics: relics ?? (glass && formation === 'linked' ? ['the-returning-note', 'the-returning-note'] : []),
    target: 999999, firstMillScored: true,
  });
  if (glass) state = grantEngraving(state, 1, 'looking-glass');
  state.completedMills = standingLineColors(state).map(line => line.millId);
  state.scoredLines = formation === 'restoration' ? [0] : state.completedMills.slice();
  if (passed === 'reflection') {
    // Line 2 has already contributed to a Spectrum, so line 0 closes the next set.
    state.spectrumAwarded = true;
    state.spectrumMills = [6, 10, 2];
  }
  if (channels) {
    state.aqueducts = channels;
    for (const pos of channels.flat()) state = grantEngraving(state, pos, 'aqueduct');
  }
  const score = from == null ? previewPlace(state, 0, to) : previewMove(state, from, to);
  window.__ninefold.adopt(() => state);
  const seen = [];
  const lights = [];
  const pulses = [];
  const glowingLines = () => [...document.querySelectorAll('.mill.glow')].map(el => {
    const id = Number(el.id.slice(5));
    const color = score.highlight.find(line => line.millId === id)?.color;
    return el.classList.contains(color) ? id : el.getAttribute('class');
  });
  const seals = [];
  let previous;
  let priorSeal, priorValue;
  const observer = new MutationObserver(() => {
    if (paths) {
      const title = document.querySelector('.shout')?.textContent + ' ' + document.querySelector('.banner-note')?.textContent;
      const name = title.match(/Resonance · The Aqueduct|Resonance|Mesmer's Harmonica/i)?.[0].toLowerCase();
      if (name) {
        const medals = [...document.querySelectorAll('.medal.flash')].map(el => el.dataset.relic).sort();
        const frame = { name, glow: glowingLines(), medals };
        if (JSON.stringify(frame) !== JSON.stringify(pulses.at(-1))) pulses.push(frame);
      }
    }
    const seal = document.querySelector('.mill-seal[data-formation]');
    const value = seal?.querySelector('b').textContent;
    if (seal && (seal !== priorSeal || value !== priorValue)) {
      seals.push([seal.dataset.formation, seal.querySelector('span').textContent, value,
        !!seal.querySelector('.formation-crest') && !!seal.querySelector('.sun-work')]);
      priorSeal = seal;
      priorValue = value;
    }
    const hot = document.querySelector('.piece.hot, .reflection.hot');
    if (hot && hot !== previous) {
      if (passed) {
        const glow = glowingLines();
        const flashes = [...document.querySelectorAll('.mill.fig-double')].map(el => Number(el.id.slice(5)));
        const detail = document.querySelector('.score-live header') ?? document.querySelector('.banner-note');
        lights.push({ glow, flashes, detail: detail?.textContent ?? '' });
      }
      const style = getComputedStyle(hot);
      // A placement animation or a slow transition can mask the scoring lift.
      if (style.opacity === '1' && Math.abs(new DOMMatrix(style.transform).a) > 1) seen.push(Number(hot.dataset.pos));
    }
    previous = hot;
  });
  observer.observe(document.querySelector('#world'), { subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'data-formation'] });
  window.finishPlayback = () => {
    observer.disconnect();
    return { seen, lights, pulses, seals, stuck: !!document.querySelector('.piece.hot, .reflection.hot, .mill-seal, .score-live'), total: String(window.__ninefold.shown()) };
  };
  window.__ninefold.act(from == null ? 'place' : 'move', from ?? 0, to);
  // Brisk playback groups long runs of repeats into one strike per stone.
  const mills = [...score.mills, ...(score.principles ?? []), ...(score.diptych ?? [])];
  const strikes = mills.map(mill => {
    const positions = mill.parts.map(part => part.position);
    return positions.length > 6 ? [...new Set(positions)] : positions;
  });
  const order = strikes.flat();
  for (const bonus of score.bonuses) {
    if (bonus.relic === 'the-returning-note') order.push(score.returning.position);
  }
  // Check direct additions and board awards independently against the real preview.
  const expected = [];
  const stamp = (id, value) => expected.push([id, FORMATION_DEFS[id].shout, value, true]);
  const lineBonus = mill => {
    const flat = mill.flats.find(f => f.label === FORMATION_DEFS[mill.formation].name);
    if (flat) stamp(mill.formation, '+' + flat.amount);
  };
  score.mills.forEach(lineBonus);
  for (const award of score.achievements) {
    if (award.breakthrough > 1) stamp(award.id, String(award.base));
    stamp(award.id, '+' + award.points);
  }
  mills.slice(score.mills.length).forEach(lineBonus);
  return { strikes, formations: score.mills.map(m => m.formation), order, exact: score.exact, expected };
}

async function check(browser, edition) {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(() => {
    localStorage.setItem('ninefold-opened', '1');
    localStorage.setItem('ninefold-settings', JSON.stringify({ effects: 0, music: 0, tempo: 'brisk' }));
  });
  await page.goto(new URL(edition + '.html?debug=1', base).href);
  await page.waitForFunction(() => window.__ninefold);
  await page.evaluate(() => { document.querySelector('#dbg-seed').value = '21'; });
  for (const action of ['debug-seed', 'begin-chosen']) {
    await page.locator('[data-act="' + action + '"]').first().evaluate(el => el.click());
  }
  await page.keyboard.press('Space');
  await page.keyboard.press('Space');
  await page.waitForFunction(() => !document.querySelector('#world').inert && !window.__ninefold.busy());
  // The printed bonus changes in place even when it overtakes Perfect Ring.
  const ledger = async () => {
    await page.locator('[data-act="ledger"]').first().evaluate(el => el.click());
    await page.locator('.gatefold .entry').first().waitFor();
    const entries = await page.locator('.gatefold .entry').evaluateAll(nodes => nodes.map(node => ({
      name: node.querySelector('.entry-name').textContent,
      bonus: node.querySelector('.bonus').textContent,
      sketch: node.querySelector('.sketch use')?.getAttribute('href'),
    })));
    await page.locator('[data-act="close-ledger"]').first().evaluate(el => el.click());
    return entries;
  };
  const start = await ledger();
  await page.evaluate(() => window.__ninefold.adopt(game => ({ ...game, mastery: { ...game.mastery, simple: 50 } })));
  const upgraded = await ledger();
  assert.equal(start.length, 9);
  assert.equal(start[0].name, 'Simple Mill');
  assert.notEqual(upgraded[0].bonus, start[0].bonus);
  assert.deepEqual(upgraded, [{ ...start[0], bonus: upgraded[0].bonus }, ...start.slice(1)]);
  for (const test of cases) {
    const preview = await page.evaluate(play, test);
    if (test.passed) assert.deepEqual(preview.formations, [test.formation, test.formation]);
    else assert.ok(preview.formations.length && preview.formations.every(id => id === test.formation));
    const expected = test.scoring ?? [...test.points, test.to];
    assert.deepEqual(new Set(preview.order), new Set(expected));
    if (test.ember) assert.deepEqual(preview.order, [0, 0, 0, 1, 2]);
    if (test.glass && test.formation === 'linked') assert.deepEqual(preview.order, [0, 7, 6, 1, 2, 1, 1]);
    await page.waitForFunction(() => !window.__ninefold.busy() &&
      String(window.__ninefold.shown()) === String(window.__ninefold.game().scoreExact), null, { timeout: 60000 });
    const { lights, pulses, ...result } = await page.evaluate(() => window.finishPlayback());
    if (test.paths) {
      const name = test.channels ? 'resonance · the aqueduct' : 'resonance';
      assert.deepEqual(pulses, [
        ...test.paths.map(glow => ({ name, glow, medals: [...pulseRelics].sort() })),
        { name: "mesmer's harmonica", glow: [test.harmonica], medals: ['aftershock'] },
      ]);
    }
    if (test.passed) {
      assert.equal(preview.strikes.length, test.groups.length);
      const expectedLights = preview.strikes.flatMap((strikes, i) => strikes.map(() => test.groups[i]));
      assert.deepEqual(lights.map(light => light.glow), expectedLights);
      const [first, second] = [lights[0], lights[preview.strikes[0].length]];
      for (const line of [first, second]) {
        assert.match(line.detail, new RegExp(test.formation, 'i'));
        assert.doesNotMatch(line.detail, new RegExp(test.passed + '|a line', 'i'));
        assert.deepEqual(line.flashes, []);
      }
    }
    const seals = edition === 'engraved' ? preview.expected : [];
    assert.deepEqual(result, { seen: preview.order, seals, stuck: false, total: preview.exact }, edition + ' ' + test.formation);
    console.log(edition, test.formation, JSON.stringify(result));
  }
  assert.deepEqual(errors, []);
  await page.close();
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try {
    await Promise.all(['engraved', 'painted'].map(edition => check(browser, edition)));
  } finally {
    await browser.close();
  }
})();
