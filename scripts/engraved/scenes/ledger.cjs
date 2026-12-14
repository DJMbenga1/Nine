/*
 * The formation ledger and the relic case, in each state they can be opened in: as an Attempt midway
 * leaves them, every formation far along, under an Omen that silences mastery or the relics, a level
 * ring under the hand and under the keyboard, a case of one relic, of none, and of more than its frame
 * shows at once.
 */
const path = require('path');

async function shot(page, kit, name) {
  await page.waitForTimeout(500);
  const file = path.join(kit.OUT, `${name}.jpg`);
  await page.screenshot({ path: file, type: 'jpeg', quality: 88 });
  console.log(`saved ${path.relative(process.cwd(), file)}`);
}

async function openLedger(page, kit) {
  await kit.debug(page, false);
  await page.mouse.move(2, 2);
  await kit.click(page, 'ledger');
  await page.waitForTimeout(700);
}

async function close(page) {
  await page.keyboard.press('Escape');
  await page.waitForTimeout(400);
}

/** Every formation far along: high levels, all three breakthroughs on some, practice part earned, many completions. */
const FAR = (game) => {
  const g = window.__ninefold.game();
  const ids = ['simple', 'linked', 'restoration', 'double', 'exchange', 'bridge', 'spectrum', 'equilibrium', 'perfect-ring'];
  const mastery = { ...g.mastery };
  const counts = { ...g.formationCounts };
  const progress = { ...g.progress, practice: { ...g.progress.practice }, breakthroughs: { ...g.progress.breakthroughs } };
  ids.forEach((id, i) => {
    mastery[id] = 8 + (i % 5);
    counts[id] = 40 + i * 13;
    progress.practice[id] = i % 3;
    progress.breakthroughs[id] = i % 4;
  });
  mastery.bridge = 18;
  progress.breakthroughs.bridge = 3;
  return { ...g, mastery, formationCounts: counts, progress };
};

const MANY = ['the-pendulum', 'the-ninth-bell', 'hall-of-mirrors', 'the-phoenix', 'twin-crown', 'the-keystone', 'spirit-lantern', 'the-kaleidoscope', 'the-mint',
  'threefold-pact', 'last-rites', 'looking-glass', 'harmonic-crown', 'the-accompanist', 'the-last-word', 'the-rosetta-stone', 'the-self-cutting-burin', 'the-inverted-world',
  'whetstone', 'the-inheritance', 'devils-contract'];

module.exports = {
  async ledger(browser, kit) {
    const page = await kit.open(browser, { tempo: 'measured' });
    await kit.midway(page);
    await openLedger(page, kit);
    await shot(page, kit, 'L1-ledger');
    // A level ring under the hand: its tip.
    const ring = page.locator('.level-mark').nth(4);
    const box = await ring.boundingBox();
    if (box) {
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await page.waitForTimeout(700);
      await shot(page, kit, 'L2-ledger-tip');
      await page.mouse.move(2, 2);
    }
    // The keyboard: Tab into the Ledger, onto its first level ring.
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await page.waitForTimeout(500);
    await shot(page, kit, 'L3-ledger-focus');
    // The key under the hand.
    const key = page.locator('[data-act="close-ledger"]');
    const kb = await key.boundingBox();
    if (kb) {
      await page.mouse.move(kb.x + kb.width / 2, kb.y + kb.height / 2);
      await page.waitForTimeout(400);
      await shot(page, kit, 'L4-ledger-key-hover');
      await page.mouse.move(2, 2);
    }
    await close(page);
    // Every formation far along.
    await kit.grant(page, FAR);
    await openLedger(page, kit);
    await shot(page, kit, 'L5-ledger-far');
    await close(page);
    // The same, under an Omen that silences mastery.
    await kit.grant(page, () => ({ ...window.__ninefold.game(), round: 9 }));
    await kit.debug(page, true);
    await page.selectOption('#dbg-omen', 'great-forgetting');
    await kit.click(page, 'debug-omen');
    await page.waitForTimeout(1200);
    await page.evaluate(() => document.querySelector('[data-act="omen-begin"]')?.click());
    await page.waitForTimeout(1200);
    await kit.grant(page, FAR);
    await openLedger(page, kit);
    await shot(page, kit, 'L6-ledger-forgetting');
    await close(page);
    await kit.debug(page, true);
    await page.selectOption('#dbg-omen', 'false-geometry');
    await kit.click(page, 'debug-omen');
    await page.waitForTimeout(1200);
    await page.evaluate(() => document.querySelector('[data-act="omen-begin"]')?.click());
    await page.waitForTimeout(1200);
    await kit.grant(page, FAR);
    await openLedger(page, kit);
    await shot(page, kit, 'L7-ledger-false-geometry');
    // Closed by its key.
    await page.locator('[data-act="close-ledger"]').click();
    await page.waitForTimeout(500);
    const open = await page.evaluate(() => !!document.querySelector('.gatefold'));
    console.log(`ledger closed by its key: ${!open}`);
    return page;
  },
  async relics(browser, kit) {
    const page = await kit.open(browser, { tempo: 'measured' });
    await kit.midway(page);
    const openCase = async (name) => {
      await kit.debug(page, false);
      await page.mouse.move(2, 2);
      await kit.click(page, 'case');
      await page.waitForTimeout(700);
      await shot(page, kit, name);
    };
    await openCase('R1-case');
    const key = page.locator('[data-act="close-case"]');
    const kb = await key.boundingBox();
    if (kb) {
      await page.mouse.move(kb.x + kb.width / 2, kb.y + kb.height / 2);
      await page.waitForTimeout(400);
      await shot(page, kit, 'R2-case-key-hover');
      await page.mouse.move(2, 2);
    }
    await close(page);
    // More than the frame shows: a case of thirty and more.
    const ids = await page.evaluate(async () => (await import('/src/game/defs.ts')).RELIC_IDS);
    for (const id of ids.slice(0, 34)) await kit.grant(page, (game, _r, a) => game.grantRelic(window.__ninefold.game(), a), id);
    for (const id of MANY) await kit.grant(page, (game, _r, a) => game.grantRelic(window.__ninefold.game(), a), id);
    await openCase('R3-case-many');
    const scrolled = await page.evaluate(() => {
      const list = document.querySelector('.case-list');
      const before = document.scrollingElement.scrollTop;
      list.scrollTop = list.scrollHeight;
      return { list: list.scrollHeight > list.clientHeight, window: document.scrollingElement.scrollHeight > window.innerHeight, before };
    });
    console.log(`case scrolls inside: ${scrolled.list}; window scrolls: ${scrolled.window}`);
    await shot(page, kit, 'R4-case-many-end');
    // The keyboard: Tab onto the list, and down it.
    await page.evaluate(() => { document.querySelector('.case-list').scrollTop = 0; });
    await page.keyboard.press('Tab');
    await page.waitForTimeout(200);
    for (let i = 0; i < 4; i++) await page.keyboard.press('PageDown');
    await shot(page, kit, 'R5-case-keyboard');
    await close(page);
    // Under the Hollow: every relic inactive.
    await kit.grant(page, () => ({ ...window.__ninefold.game(), round: 9 }));
    await kit.debug(page, true);
    await page.selectOption('#dbg-omen', 'hollow');
    await kit.click(page, 'debug-omen');
    await page.waitForTimeout(1200);
    await page.evaluate(() => document.querySelector('[data-act="omen-begin"]')?.click());
    await page.waitForTimeout(1200);
    await openCase('R6-case-hollow');
    await close(page);
    // One relic, and none.
    await kit.grant(page, () => ({ ...window.__ninefold.game(), relics: ['the-pendulum'], startingRelic: 'the-pendulum' }));
    await openCase('R7-case-one');
    await close(page);
    await kit.grant(page, () => ({ ...window.__ninefold.game(), relics: [], startingRelic: undefined }));
    await openCase('R8-case-empty');
    await page.locator('[data-act="close-case"]').click();
    await page.waitForTimeout(500);
    const open = await page.evaluate(() => !!document.querySelector('.case-sheet'));
    console.log(`case closed by its key: ${!open}`);
    return page;
  },
};
