// Opens each screen of both editions once, then changes the window's size under it, and reports what
// breaks: words or keys cut off, covered or out of reach, a page wider than its window, a screen that
// does not come back to the layout it had. A report is a lead: look at its picture.
//   node scripts/resize/check.cjs <driver> saves.json <out folder> [--states a,b] [--editions painted]
// Drivers: chromium, webkit, edge (add --touch for a phone), electron, safari, or phone with
// --device "iPhone 17". NINEFOLD_URL is the game's address. saves.json comes from saves.cjs.
const fs = require('node:fs');
const path = require('node:path');
const drivers = require('./drivers.cjs');
const { auditInPage, layoutInPage, moved } = require('./audit.cjs');

const option = (name) => { const i = process.argv.indexOf('--' + name); return i < 0 ? undefined : process.argv[i + 1]; };
const [driver, savesFile, out] = process.argv.slice(2);
const saves = JSON.parse(fs.readFileSync(savesFile, 'utf8'));
const secrets = {
  'ninefold-fourth-bell-v1': JSON.stringify({ turned: true, rung: true, open: true, visits: 1 }),
  'ninefold-first-game-v1': JSON.stringify({ played: true, won: 5, streak: 5, secret: true, told: true }),
  'ninefold-last-school-v1': JSON.stringify({ lifted: true, aligned: true, written: true, open: true }),
};
const table = (see, ...acts) => ({ see, storage: saves.table, acts: ['continue-attempt', ...acts] });
const workshop = (room, ...acts) => ({ see: `#world[data-at="den"] .den[data-theme="${room}"]`, storage: saves.workshop, room, acts: ['continue-attempt', ...acts] });
// `see` is there once the screen has opened. Without it, a save that did not load would pass as a clean study.
const STATES = {
  study: { see: '.screen.study', acts: [] },
  settings: { see: '.screen.desk', acts: ['settings'] },
  preparation: { see: '.screen.cabinet-screen', acts: ['new-run'] },
  codex: { see: '.folio-desk', acts: ['codex'] },
  table: table('#world[data-at="table"] #hand .card'),
  hand: table('#world[data-at="table"] #hand .card.selected', 'hand'),
  bag: table('#overlay [aria-modal="true"]', 'bag'),
  ledger: table('#overlay *', 'ledger'),
  case: table('#overlay .case-sheet', 'case'),
  pause: table('#pause .pause-page', 'pause'),
  omen: { see: '#world .table[data-omen]', storage: saves.omen, acts: ['continue-attempt'] },
  record: { see: '#measure-record .kept-sheet', storage: saves.nearly, acts: ['continue-attempt', 'play'] },
  // Opened again from the Workshop, its key has a longer name.
  review: { ...workshop('lab', 'record-open'), see: '#measure-record .kept-sheet' },
  workshop: workshop('lab'),
  ware: workshop('lab', 'pick-ware'),
  orrery: workshop('orrery'),
  automaton: workshop('automaton'),
  seance: workshop('seance'),
  grimoire: workshop('grimoire'),
  downstairs: { see: '.screen.below:not(.cold-floor, .school)', storage: secrets, acts: ['downstairs'] },
  'cold-floor': { see: '.screen.cold-floor', storage: secrets, acts: ['cold-floor'] },
  school: { see: '.screen.school', storage: secrets, acts: ['downstairs', 'school'] },
  'first-game': { see: '.screen.first-game', storage: secrets, acts: ['first-game'] },
};

/** Runs in the page: presses a key, or asks as its key would where the key is not on the screen. */
function press(act) {
  if (act === 'play') {
    const move = window.__ninefold.best();
    return move && window.__ninefold.act(move.kind, move.a, move.b);
  }
  let key = document.querySelector(`[data-act="${act}"]:not([disabled])`);
  if (!key) {
    key = document.createElement('button');
    key.dataset.act = act;
    key.hidden = true;
    document.querySelector('#screen').append(key);
  }
  key.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  return true;
}
/** Runs in the page: puts the testing panel away. No player sees it, and it covers the game. */
function play() {
  if (document.body.classList.contains('debug-on')) dispatchEvent(new KeyboardEvent('keydown', { key: '`', code: 'Backquote', bubbles: true }));
  return !document.body.classList.contains('debug-on');
}
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
const label = (size) => (typeof size === 'string' ? size.toLowerCase() : size.join('x'));

(async () => {
  const url = process.env.NINEFOLD_URL || 'http://localhost:5173/';
  const d = await ({
    electron: () => drivers.electron({ scale: option('scale') }),
    safari: () => drivers.safari({ url }),
    phone: () => drivers.safari({ url, server: 'http://127.0.0.1:4723', device: option('device'), udid: option('udid') }),
  }[driver] ?? (() => drivers.playwright({ browser: driver, url, touch: process.argv.includes('--touch') })))();
  fs.mkdirSync(out, { recursive: true });
  const report = {};
  const names = option('states')?.split(',') ?? Object.keys(STATES);
  for (const edition of option('editions')?.split(',') ?? ['engraved', 'painted']) {
    for (const name of names) {
      const { see, storage = {}, acts, room } = STATES[name];
      const tag = `${d.name}-${edition}-${name}`;
      const found = report[tag] = { sizes: [] };
      try {
        await d.load(edition, { ...storage, ...drivers.settings(room) });
        if (!await d.run(play)) throw Error('The testing panel stayed open');
        for (const act of acts) { await d.run(press, act); await wait(act === 'play' ? 3500 : /continue|first-game/.test(act) ? 2200 : 1000); }
        for (let i = 0; !await d.run((what) => !!document.querySelector(what), see); i++) {
          if (i === 20) throw Error(`It did not open: no ${see}`);
          await wait(500);
        }
        let first;
        for (const [i, size] of d.sizes.entries()) {
          // The first size is how the screen was opened: it is read before anything changes.
          if (i) await d.resize(size);
          const page = await d.run(() => [innerWidth, innerHeight, document.documentElement.clientWidth, Math.round(visualViewport.height), devicePixelRatio]);
          const shot = path.join(out, `${tag}-${i}-${label(size)}.jpg`);
          await d.shot(shot);
          const row = { size: label(size), page, shot, flags: await d.run(auditInPage) };
          const layout = await d.run(layoutInPage);
          if (!i) first = layout;
          else if (i === d.sizes.length - 1) row.moved = moved(first, layout);
          found.sizes.push(row);
        }
        found.errors = await d.errors();
      } catch (error) { found.failed = String(error.message || error).slice(0, 400); }
      // Written as it goes: a run that is stopped part way still has its pictures.
      fs.writeFileSync(path.join(out, `${d.name}.json`), JSON.stringify(report, null, 1));
      const kinds = {};
      for (const row of found.sizes) for (const flag of row.flags) kinds[flag.kind] = (kinds[flag.kind] ?? 0) + 1;
      const back = found.sizes.at(-1)?.moved?.length;
      console.log(tag, found.failed ? 'FAILED ' + found.failed : '', Object.entries(kinds).map(([k, n]) => `${k}:${n}`).join(' ') || 'clean', back ? `moved:${back}` : '', found.errors?.length ? `errors:${found.errors[0]}` : '');
    }
  }
  await d.close().catch(() => {});
  // What breaks is for a reader to judge, but a screen that was never looked at is a failure.
  const missed = Object.keys(report).filter((tag) => report[tag].failed);
  if (missed.length) { console.error(`Not checked: ${missed.join(', ')}`); process.exitCode = 1; }
})().catch((error) => { console.error(error); process.exit(1); });
