import { roman } from './art';
import { INKS, handMark } from './art/copywork';
import { figureArt, tagFront } from './art/bellwork';
import { schoolScene, tabletArt, underSheet } from './art/school';
import { chartArt } from './art/skywork';
import type { StudyToy } from './audio';
import { keepFocus, openPage } from './bellView';
import { bestActions } from './bestActions';
import { paperBoard, plain, plainNumber, playTable, showBest, showBinding, showDisputes, showUnder, stepWords } from './copyistView';
import { showChart } from './constellationView';
import { turnPage } from './doubleTap';
import { HAND, HANDS, copyFinds } from './copyists';
import { showMeasures } from './automatonView';
import { boardOf } from './game/board';
import { decode, goalWords, met, missing, total, type Composition } from './game/composition';
import { FIRES } from './game/fires';
import { playOut, type Play, type Setting, type Step } from './game/disputes';
import {
  INWARD, PINS, TABLET_INKS, allFires, burns, dropCode, firesLit, layTablet, liftTablet, lightFire, morning, noteShows, pinsDrawn, pushPage,
  schoolFinds, setMorning, solveCode, wipePage, writeStrip, type TabletInk,
} from './lastSchool';
import { measureSheets } from './measures';
import { showLetters } from './practitionerView';
import { practitionerFinds } from './practitioner';
import { ashSight, tenthFinds } from './tenthInk';
import { showOmens, sightWords, toggleSight } from './tenthView';
import './school.css';

/**
 * The pages of The Last School: the tablet, and what is written on it; the schoolroom and its nine
 * lamps; and the Archive. The Composition Table is in composeView.ts.
 */

type Sound = (kind: StudyToy, step?: number) => void;

/** Somebody's voice, where it is plain whose. */
const says = (words: string) => `<p class="school-says">“${words}”</p>`;

/* ───────────── the drawer and the tablet ───────────── */

const NUMBERS = ['None', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight'];

/** Under the ninth page in the locked drawer. */
export function drawerTablet(): string {
  const { lifted, open } = schoolFinds();
  const drawn = pinsDrawn().length;
  const left = lifted ? 0 : PINS.length - drawn;
  const words = open ? 'There is lamplight round the edges of the tenth square.' : lifted ? 'The tablet is on the examination table downstairs.'
    : left ? `The tablet lies at the bottom of the drawer. Six small brass pins hold it down. ${NUMBERS[drawn]} ${drawn === 1 ? 'has' : 'have'} worked loose.` : 'All six pins have worked loose.';
  return `<div class="drawer-tablet">${tabletArt({ pins: left, label: left ? `A clay tablet, held by ${left} of six pins` : 'A clay tablet with four squares cut in it, one inside another' })}
    <p>${words}</p>${left ? '' : `<button type="button" class="key gilt" data-tablet><span>${lifted ? 'Look at the tablet' : 'Lift out the tablet'}</span></button>`}</div>`;
}

const UNDER: Record<string, { name: string; art: () => string }> = {
  none: { name: 'nothing', art: () => '' },
  tag: { name: 'the bell’s tag', art: () => underSheet(`<g transform="translate(-105 -50) scale(.62)">${tagFront().replace(/<svg /, '<svg width="340" height="170" ')}</g>`) },
  figure: { name: 'the rubbing of the panel', art: () => underSheet(figureArt().replace(/<svg /, '<svg x="-112" y="-112" width="224" height="224" ')) },
  chart: { name: 'the star chart', art: () => chartArt().replace(/<svg /, '<svg x="-126" y="-126" width="252" height="252" ') },
};
const FACING = ['west', 'north', 'east', 'south'];

const PAGE: Setting = { at: { 0: 'blue', 1: 'blue', 2: 'blue' }, actions: 99, scored: [[0, 1, 2]] };
const INK_WORDS: Record<TabletInk, string> = { red: 'Red ink', blue: 'Blue ink', green: 'Green ink', ash: 'Ash' };

/** `enter` goes through the door, once there is one. */
export function showTablet(play: Sound, enter: () => void): void {
  if (!liftTablet()) return;
  play(schoolFinds().open ? 'paper' : 'grind');
  openPage('school-page tablet-page', 'The clay tablet', '<div class="tablet-body"></div>', (dialog) => {
    const body = dialog.querySelector<HTMLElement>('.tablet-body')!;
    let back = false;
    let under = schoolFinds().aligned ? 'chart' : 'none';
    let quarters = schoolFinds().aligned ? 3 : 0;
    let circled: number[] = [];
    let ink: TabletInk = 'blue';
    let faded = false;
    let middle = 1;
    let moved: { from: number; to: number } | null = null;
    let picked = -1;
    let stones: Record<number, string> = { ...PAGE.at };
    let said = '';

    const focus = (where: string) => (body.querySelector<HTMLElement>(`${where}:not(:disabled)`) ?? body.querySelector<HTMLElement>('button:not(:disabled)'))?.focus({ preventScroll: true });

    const drawTablet = () => {
      const { aligned } = schoolFinds();
      const art = tabletArt({
        sight: ashSight(), back, quarters, under: UNDER[under].art(),
        label: `${back ? 'The back of the tablet. Three blue stones are pressed in along the top edge of a square, and an arrow points from the middle one inward'
          : `The tablet. Three squares, one inside another, joined by four lines, with a fourth square scratched round them${ashSight() ? `. In ash, there is a door in the ${FACING[quarters]} side, with a bell for a handle, and three stars on each of the other lines` : ''}`}${under === 'none' ? '' : `. Under it is ${UNDER[under].name}`}`,
      });
      body.innerHTML = `<div class="tablet-face${aligned ? ' settled' : ''}">${art}</div><p class="tablet-said" role="status">${said || (back ? 'Three stones have been pressed into the back while it was wet.' : ashSight() ? 'Somebody has drawn a door here, in ash. Its handle is a small bell.' : 'Three squares and four lines, and a tenth square scratched round them.')}</p>
        ${aligned ? '<div class="bell-keys"><button type="button" data-do="strip">See what the Scribe is doing</button></div>' : `<p class="tablet-under"><label>Lay it over <select data-under>${Object.entries(UNDER).map(([id, { name }]) => `<option value="${id}"${id === under ? ' selected' : ''}>${name}</option>`).join('')}</select></label></p>
        <div class="bell-keys"><button type="button" data-do="turn">Turn it a quarter</button><button type="button" data-do="flip">${back ? 'Turn it face up' : 'Turn it over'}</button><button type="button" data-do="sight">${sightWords()}</button><button type="button" data-do="press">Press it down</button></div>`}`;
      said = '';
    };

    const drawStrip = () => {
      const tags = new Map(circled.map((point, i) => [point, String(i + 1)]));
      const rings = circled.map((point) => { const { x, y } = boardOf('classic').points[point]; return `<circle cx="${x}" cy="${y}" r="6" class="ink-${ink}${faded ? ' fades' : ''}"/>`; }).join('');
      body.innerHTML = `<p>The Scribe has come up to the table with its quill. It has ruled a board on a strip of paper, and it is waiting for you to circle three placements for it to draw.</p>
        <div class="paper-table tablet-strip">${paperBoard('classic', [], { keys: true, notes: new Map([...tags].map(([point, mark]) => [point, { mark, words: 'circled' }])), over: `<svg class="tablet-rings" data-engraved="true" viewBox="0 0 100 100" aria-hidden="true">${rings}</svg>` })}
        <div class="paper-side"><p class="tablet-said" role="status">${said || (circled.length < 3 ? `${3 - circled.length} still to circle.` : 'Three are circled.')}</p>
          <fieldset class="tablet-inks"><legend>Ink</legend>${TABLET_INKS.map((id) => `<button type="button" data-ink="${id}" aria-pressed="${id === ink}">${INK_WORDS[id]}</button>`).join('')}</fieldset>
          <div class="bell-keys paper-keys"><button type="button" data-do="write" ${circled.length === 3 ? '' : 'disabled'}>Turn the handle</button><button type="button" data-do="tablet">Back to the tablet</button></div></div></div>`;
      said = '';
    };

    const drawPage = () => {
      const board = Array.from({ length: 24 }, (_, i) => (stones[i] ? { id: `s${i}`, color: 'blue' as const, type: 'ordinary' as const, baseValue: 10 } : null));
      const open = picked < 0 ? [] : boardOf('classic').neighbors[picked].filter((point) => !stones[point]);
      body.innerHTML = `<p>“Three stones,” says the Shopkeeper. “That is how everybody begins.” They are standing in a row. Nothing scores.</p>
        <div class="paper-table">${paperBoard('classic', board, { keys: true, picked, open })}
        <div class="paper-side"><p class="tablet-said" role="status">${said || 'You can move them.'}</p>
          ${noteShows() ? `<p class="pencil-note">${handMark('c', HAND.c.name)} Try moving the middle stone back.</p>` : schoolFinds().tries ? `<p class="pencil-note faint" aria-hidden="true">${handMark('c')} Try m</p>` : ''}
          <div class="bell-keys paper-keys"><button type="button" data-do="push">Push the page across the table</button>${moved ? '<button type="button" data-do="again">Set them out again</button>' : ''}</div></div></div>`;
      said = '';
    };

    let place: 'tablet' | 'strip' | 'page' = schoolFinds().open ? 'tablet' : schoolFinds().written ? 'page' : schoolFinds().aligned ? 'strip' : 'tablet';
    const draw = (where = '') => {
      if (schoolFinds().open) return drawOpen();
      if (place === 'tablet') drawTablet(); else if (place === 'strip') drawStrip(); else drawPage();
      if (where) focus(where);
    };
    const drawOpen = () => {
      body.innerHTML = `<div class="tablet-face settled lit">${tabletArt({ sight: true, quarters: 3, under: UNDER.chart.art(), label: 'The tablet over the star chart. The door in the tenth square is standing open, and there is lamplight behind it' })}</div>
        <p role="status">The door is open.</p><div class="bell-keys"><button type="button" data-do="enter">Go through</button></div>`;
    };
    const wipe = (words: string) => { stones = { ...PAGE.at }; middle = 1; moved = null; picked = -1; said = words; };

    /** From the other side of the table: the page turned round, and one stone that you did not move. */
    const answer = () => {
      const seen = Array.from({ length: 24 }, (_, i) => (stones[i] ? { id: `s${i}`, color: 'blue' as const, type: 'ordinary' as const, baseValue: 10 } : null));
      body.innerHTML = `<div class="tablet-far">${paperBoard('classic', seen)}</div><p class="tablet-said" role="status">The page goes across the table and stops. Somebody has put a hand on it.</p>`;
      keepFocus(dialog);
      const later = (ms: number, then: () => void) => setTimeout(() => { if (dialog.open) then(); }, ms);
      later(1500, () => {
        play('mill');
        const back = seen.map((stone, i) => (i === INWARD ? null : i === 1 ? seen[INWARD] : stone));
        body.innerHTML = `<div class="tablet-far">${paperBoard('classic', back, { lit: [0, 1, 2] })}</div><p class="tablet-restored" role="status">RESTORATION</p>${says('There. That was my first lesson, too.')}<div class="bell-keys"><button type="button" data-do="book">Look up</button></div>`;
        focus('[data-do]');
      });
    };
    const drawBook = () => {
      const { name } = copyFinds();
      body.innerHTML = `<p>The manuscript on the desk has opened by itself. It has opened at the first page, which was always stuck to the cover.</p>
        <ul class="school-names">${HANDS.map((hand) => `<li class="copy-${hand}" style="color:${INKS[hand]}">${HAND[hand].name}</li>`).join('')}<li>${name ? plain(name) : '<span class="copy-blank" aria-label="A blank line, where you left it"></span>'}</li><li class="writing"><span aria-label="A fifth name is being written, and is not finished">L</span></li></ul>
        ${says('We each wrote our names in it on the first day. I have been meaning to put mine in for some time.')}
        <div class="bell-keys"><button type="button" data-do="opened">Look at the tablet</button></div>`;
      focus('[data-do]');
    };

    body.addEventListener('change', (event) => {
      const select = (event.target as Element).closest<HTMLSelectElement>('[data-under]');
      if (!select) return;
      under = select.value;
      play('paper');
      draw('[data-under]');
    });
    body.addEventListener('click', (event) => {
      const key = (event.target as Element).closest<HTMLElement>('button');
      if (!key) return;
      if (key.dataset.ink) {
        ink = key.dataset.ink as TabletInk;
        faded = false;
        play('slosh');
        return draw(`[data-ink="${ink}"]`);
      }
      if (key.dataset.point !== undefined) {
        const point = Number(key.dataset.point);
        if (place === 'strip') {
          faded = false;
          if (circled.includes(point)) circled = circled.filter((one) => one !== point);
          else if (circled.length < 3) circled = [...circled, point];
          else said = 'It only has room for three.';
          play('leaf');
        } else if (stones[point]) {
          picked = picked === point ? -1 : point;
        } else if (picked >= 0 && boardOf('classic').neighbors[picked].includes(point)) {
          const from = picked;
          stones = { ...stones };
          delete stones[from];
          stones[point] = 'blue';
          if (from === middle) middle = point;
          picked = -1;
          moved = { from, to: point };
          const home = Object.keys(PAGE.at).every((at) => stones[Number(at)]);
          if (home) {
            const tries = wipePage();
            play('leaf');
            wipe(tries >= 3 ? 'The line closes under your own hand, and the page is empty again. The three stones come back. There is something written underneath them.' : 'The line closes. Nothing is scored. The stones sink into the paper, and then come up again where they were.');
          } else if (from === 1 && point === INWARD) {
            play('bell', 5);
            said = 'Somewhere below you, the fourth bell rings once.';
          } else { play('set'); said = 'The stone moves. Nothing else does.'; }
        }
        return draw(`[data-point="${point}"]`);
      }
      const what = key.dataset.do;
      // The tablet is turned in quick succession. Any other key gives way to new ones.
      if (what !== 'turn') turnPage();
      if (what === 'turn') { quarters = (quarters + 1) % 4; play('paper'); }
      else if (what === 'flip') { back = !back; play('grind'); }
      else if (what === 'sight') toggleSight(play);
      else if (what === 'press') {
        if (back || under !== 'chart') { play('refuse'); said = back ? 'It lies flat on its face. Nothing meets.' : under === 'none' ? 'It is only a tablet on a table.' : 'The marks do not meet anywhere.'; }
        else if (layTablet(quarters)) { play('stair'); said = 'Nine stars come up through the clay, three to a side, and the door stands over the side that was never filled. Behind you, a quill is being dipped.'; }
        else { play('refuse'); said = 'The circles meet, and one side is empty, but it is not the side with the door.'; }
        if (schoolFinds().aligned) return draw('[data-do="strip"]');
      } else if (what === 'strip') { place = 'strip'; play('paper'); return draw('[data-point="0"]'); }
      else if (what === 'tablet') { place = 'tablet'; play('paper'); }
      else if (what === 'write') {
        const wrote = writeStrip(circled, ink);
        faded = wrote === 'faded';
        if (wrote === 'written') { place = 'page'; play('chime'); said = 'The handle goes round nine times. Three blue stones come up out of the ash.'; return draw('[data-point="1"]'); }
        play(faded ? 'leaf' : 'refuse');
        said = faded ? 'The ink dries, and fades while you are looking at it. This paper will not hold a color.' : 'The ash stays, but nothing comes up through it. It is waiting for another three.';
      } else if (what === 'push') {
        if (Object.keys(PAGE.at).filter((at) => at !== '1').every((at) => stones[Number(at)]) && pushPage(middle)) return answer();
        play('paper');
        wipe(moved ? 'The page goes across the table, and comes back. There was nothing there for anybody to do.' : 'The page goes across the table, and comes back unanswered. Perhaps they are waiting for you to begin.');
      } else if (what === 'again') { play('paper'); wipe(''); }
      else if (what === 'book') { play('leaf'); return drawBook(); }
      else if (what === 'opened') { play('stair'); drawOpen(); return focus('[data-do]'); }
      else if (what === 'enter') { dialog.close(); return enter(); }
      else return;
      draw(`[data-do="${what}"]`);
    });
    draw();
  });
}

/* ───────────── the schoolroom ───────────── */

const TEACHER = [
  'You found it. I was never sure that I had left the door where I remembered it.',
  'Sit anywhere you like. They always did.',
  'I sweep it on Sundays. I have never touched the lamps.',
  'The window looks at the study. I used to wonder who lived there.',
];
const FIRST = 'Nine of us, and nine lamps. There was a fire, and I carried out the one that was nearest. I have told people that it was the ninth. It was only the nearest.';

export function schoolMarkup(visit = 0): string {
  const lit = firesLit();
  const all = allFires();
  const words = lit === 0 && visit <= 1 ? FIRST : all ? 'It is morning. I had forgotten that it did that.' : lit ? FIRES[lit - 1].lit : TEACHER[visit % TEACHER.length];
  return `<div class="screen below school" data-lit="${lit}">
    <div class="below-stage">${schoolScene(lit, all)}</div>
    <section class="below-page" aria-labelledby="below-title">
      <h2 id="below-title" tabindex="-1">The Last School</h2>
      <p class="below-line" role="status">${words}</p>
      <p class="below-news">${all ? 'All nine lamps are lit.' : `${lit ? `${NUMBERS[lit]} of the nine lamps ${lit === 1 ? 'is' : 'are'} lit.` : 'Eight lamps are cold.'}${lit < 8 ? ' On the ninth desk there is the shape of a lamp, in the dust.' : ' He has put his own lamp back on the ninth desk.'}`}</p>
      <nav aria-label="The Last School">
        <button type="button" data-act="school-fire" data-n="${Math.min(lit, 8)}">The Nine Fires${all ? '' : `, ${roman(lit + 1)}`}</button>
        <button type="button" data-act="school-compose">The Composition Table</button>
        <button type="button" data-act="school-archive">The Archive</button>
        ${all ? `<button type="button" data-act="school-ending">The last page</button><button type="button" data-act="school-morning" aria-pressed="${morning()}">${morning() ? 'Let it be night in the study' : 'Let it be morning in the study'}</button>` : ''}
        <button type="button" data-act="title">Return to the study</button>
      </nav>
    </section>
  </div>`;
}

export function toggleMorning(play: Sound): void {
  setMorning(!morning());
  play(morning() ? 'chime' : 'unlit');
}

/** The way in from the study, once there is one. */
export const schoolButton = (): string => (schoolFinds().open ? '<button type="button" class="tenth-key school-key" data-act="school">The Last School</button>' : '');

export const schoolNews = (): string => (pinsDrawn().length === PINS.length && !schoolFinds().lifted ? 'Something in the Shopkeeper’s locked drawer has come loose.'
  : morning() ? 'He is asleep in his chair. It seems a pity to wake him.' : '');

/* ───────────── the Nine Fires ───────────── */

/** `after` runs when a lamp has been lit, to show it in the room. */
export function showFires(play: Sound, from: number, after: () => void): void {
  if (!schoolFinds().open) return;
  play('paper');
  let at = Math.max(0, Math.min(from, firesLit(), FIRES.length - 1));
  let changed = false;
  const page = openPage('copy-page paper-page fires-page', 'The Nine Fires', '<div class="dispute-index fire-index" role="group" aria-label="The nine lamps"></div><div class="fire"></div>', (dialog) => {
    const index = dialog.querySelector<HTMLElement>('.fire-index')!;
    const sheet = dialog.querySelector<HTMLElement>('.fire')!;
    const draw = () => {
      const fire = FIRES[at];
      const lit = firesLit();
      const set: Setting = { ...fire.set };
      index.innerHTML = `<div>${FIRES.map(({ name }, i) => `<button type="button" data-fire="${i}" class="${i < lit ? 'settled' : ''}" aria-current="${i === at}" ${i > lit ? 'disabled' : ''} aria-label="${roman(i + 1)}, ${i > lit ? 'not yet' : name}${i < lit ? ', lit' : ''}">${roman(i + 1)}</button>`).join('')}</div>`;
      sheet.innerHTML = `<h3>${roman(at + 1)}. ${fire.name}</h3>${says(fire.given)}<p class="fire-ask"><b>${goalWords(fire.goal)}</b>${fire.reply ? ' Then leave a place where one blue stone would finish a Perfect Ring.' : ''}</p>
        <div class="paper-table"></div><div class="fire-end" role="status"></div>`;
      const end = sheet.querySelector<HTMLElement>('.fire-end')!;
      let line: Play[] = [];
      const won = (steps: readonly Step[]) => {
        const news = at === firesLit();
        if (!lightFire(at, steps.map(({ play: one }) => one))) return;
        if (news) {
          changed = true;
          play('chime');
          for (const key of index.querySelectorAll<HTMLButtonElement>('[data-fire]')) {
            const i = Number(key.dataset.fire);
            key.disabled = i > firesLit();
            key.classList.toggle('settled', i < firesLit());
          }
        }
        end.innerHTML = `<div class="fire-lit"><p><b>${news ? 'The lamp is lit.' : 'It is still lit.'}</b></p>${says(fire.lit)}<p class="bell-keys">${at < FIRES.length - 1 ? '<button type="button" data-next>The next desk</button>' : '<button type="button" data-last>Look round</button>'}</p></div>`;
      };
      playTable(sheet.querySelector<HTMLElement>('.paper-table')!, set, play, (steps) => {
        line = steps.map(({ play: one }) => one);
        const fresh = !end.firstChild;
        end.innerHTML = '';
        if (!steps.length) return '';
        const left = steps[steps.length - 1].result.state.actions;
        if (met(fire.goal, steps)) {
          if (fresh) showUnder(end);
          if (!fire.reply) { won(steps); return 'That is everything it asked for.'; }
          end.innerHTML = '<p class="bell-keys"><button type="button" data-leave>Leave it there for them</button></p>';
          return 'That is your part of it.';
        }
        const todo = missing(fire.goal, steps);
        const short = (fire.goal.points ?? 0) - Number(total(steps));
        const still = [todo.length ? goalWords({ names: todo }).replace(/^Score |\.$/g, '').replace(/^every one of.*/, 'all nine') : '', short > 0 ? `${plainNumber(BigInt(short))} more points` : ''].filter(Boolean).join(' and ');
        return left ? `Still wanted: ${still}.` : `That was the last action, and it still wants ${still}. Take some of it back, or set it out again.`;
      });
      sheet.onclick = (event) => {
        const key = (event.target as Element).closest<HTMLElement>('button');
        if (key?.dataset.next !== undefined) { turnPage(); at += 1; play('paper'); draw(); dialog.scrollTop = 0; index.querySelector<HTMLElement>(`[data-fire="${at}"]`)?.focus(); }
        else if (key?.dataset.last !== undefined) { dialog.close(); showSchoolEnding(play); }
        else if (key?.dataset.leave !== undefined) {
          turnPage();
          const { steps, reply, good } = burns(at, line);
          const last = reply ?? steps[steps.length - 1];
          play(reply?.names.length ? 'mill' : 'set');
          const now = last.result.state;
          const shown = `<div class="fire-reply">${paperBoard(now.boardId, now.board, { lit: reply?.lines.flatMap((mill) => [...boardOf(now.boardId).mills[mill]]) ?? [], theirs: reply && 'to' in reply.play ? [reply.play.to] : [] })}<p class="pencil-note">${reply ? stepWords(reply, now.boardId) : ''}</p></div>`;
          if (good) { won(steps); end.insertAdjacentHTML('afterbegin', shown); }
          else end.innerHTML = `${shown}<p>A blue stone comes down on the board. It does what it can there. It is not a Perfect Ring. Take some of it back, and leave them somewhere better.</p>`;
          end.querySelector<HTMLElement>('button')?.focus({ preventScroll: true });
          end.scrollIntoView({ block: 'nearest' });
        }
      };
    };
    index.addEventListener('click', (event) => {
      const key = (event.target as Element).closest<HTMLElement>('[data-fire]');
      if (!key) return;
      at = Number(key.dataset.fire);
      play('paper');
      draw();
      index.querySelector<HTMLElement>(`[data-fire="${at}"]`)?.focus();
    });
    draw();
  });
  page.addEventListener('close', () => { if (changed) after(); }, { once: true });
}

/* ───────────── the last page ───────────── */

const ENDING = [
  { art: () => schoolScene(9, false), label: 'The schoolroom, with nine lamps burning', words: ['Nine lamps are burning. He goes round the room and looks at each one, and does not say anything until he has looked at all of them.', '“They would have left by now, you know,” he says. “On an ordinary evening. Somebody would be holding the door.”'] },
  { art: () => schoolScene(9, false), label: 'The schoolroom, with nine lamps burning', words: ['Eight chairs are pushed in, one after another. Nobody hurries. At the last desk a blue pencil is put down where he will find it.', '“Good night,” says the Shopkeeper. “Mind the step. Good night. Good night.”'] },
  { art: () => schoolScene(9, true), label: 'The schoolroom in the morning', words: ['When he turns round, there is a line of light along the bottom of the window, and then there is a good deal more of it.', '“Oh,” he says. “It does still do that.”', 'He sits down in the nearest chair to watch it come up. He says that he will be along in a minute, and that you should put the kettle on. By the time you look back he is asleep.'] },
];

export function showSchoolEnding(play: Sound): void {
  if (!allFires()) return;
  play('leaf');
  let at = 0;
  const page = openPage('school-page school-ending', 'The last page', '<div class="ending-leaf"></div>', (dialog) => {
    const leaf = dialog.querySelector<HTMLElement>('.ending-leaf')!;
    const draw = () => {
      const { art, label, words } = ENDING[at];
      const last = at === ENDING.length - 1;
      leaf.innerHTML = `<div class="ending-art" role="img" aria-label="${label}">${art()}</div>${words.map((text) => `<p>${text}</p>`).join('')}
        ${last ? `<p>It is morning in the study now. You can change that from the schoolroom whenever you like.</p>` : ''}<p class="bell-keys"><button type="button" data-on>${last ? 'Put the kettle on' : 'Go on'}</button></p>`;
      leaf.querySelector<HTMLElement>('[data-on]')!.focus({ preventScroll: true });
      dialog.scrollTop = 0;
    };
    leaf.addEventListener('click', (event) => {
      if (!(event.target as Element).closest('[data-on]')) return;
      turnPage();
      at += 1;
      play(at === 1 ? 'creak' : 'chime');
      if (at < ENDING.length) draw(); else dialog.close();
    });
    // From the ninth desk the room is drawn again behind this page, and the key for it is new.
    dialog.addEventListener('close', () => document.querySelector<HTMLElement>('nav [data-act="school-ending"]')?.focus({ preventScroll: true }), { once: true });
    draw();
  });
  // Nothing in a page can be focused before it is shown.
  page.querySelector<HTMLElement>('[data-on]')?.focus({ preventScroll: true });
}

/* ───────────── the Archive ───────────── */

const count = (n: number, one: string) => (n ? `${n} ${n === 1 ? one : `${one}s`}` : 'none yet');

export function showArchive(play: Sound, openCode: (code: string) => void): void {
  play('paper');
  const shelves: { name: string; words: string; go?: () => void }[] = [
    { name: 'Best actions', words: count(bestActions().length, 'action'), go: () => showBest(play) },
    { name: 'Measures on paper', words: count(measureSheets().length, 'Measure'), go: () => showMeasures(play) },
    { name: 'The Book of Disputes', words: `${Object.keys(copyFinds().disputes).length} settled`, go: () => showDisputes(play) },
    { name: 'The Three Copyists', words: 'bound', go: () => showBinding(play) },
    { name: 'Letters', words: count(practitionerFinds().answered.length, 'letter'), go: () => showLetters(play) },
    { name: 'The star chart', words: 'nine stars', go: () => showChart(play) },
    { name: 'The plates that were never bound', words: count(tenthFinds().backs.length, 'plate'), ...(tenthFinds().backs.length ? { go: () => showOmens(play) } : {}) },
  ];
  openPage('copy-page paper-page archive-page', 'The Archive', '<div class="archive-body"></div>', (dialog) => {
    const body = dialog.querySelector<HTMLElement>('.archive-body')!;
    const draw = () => {
      const { made, received, solved, fires } = schoolFinds();
      const list = (codes: readonly string[]) => `<ul class="archive-codes">${codes.map((code) => {
        const { name, by, set } = decode(code)!;
        return `<li><button type="button" data-code="${code}"><b>${plain(name)}</b> <span>${by ? `${plain(by)}, ` : ''}${boardOf(set.board ?? 'classic').name}${received.includes(code) ? solved.includes(code) ? ', solved' : ', not solved yet' : ''}</span></button><button type="button" data-drop="${code}" aria-label="Throw away ${plain(name)}">Throw away</button></li>`;
      }).join('')}</ul>`;
      body.innerHTML = `<p>Everything that has been written down is on these shelves.</p>
        <div class="archive-shelf">${shelves.map(({ name, words, go }, i) => `<button type="button" data-shelf="${i}" ${go ? '' : 'disabled'}><b>${name}</b><span>${words}</span></button>`).join('')}</div>
        <h3>The Nine Fires</h3>${fires.length ? fires.map((line, i) => `<details><summary>${roman(i + 1)}. ${FIRES[i].name}</summary><ol>${burns(i, line).steps.map((step) => `<li>${stepWords(step, FIRES[i].set.board ?? 'classic')}</li>`).join('')}</ol></details>`).join('') : '<p>None of the lamps is lit yet. How you light each one will be kept here.</p>'}
        <h3>Compositions of yours</h3>${made.length ? list(made) : '<p>None yet. The Composition Table is by the window.</p>'}
        <h3>Compositions from other people</h3>${received.length ? list(received) : '<p>None yet. If somebody sends you a code, open it at the Composition Table.</p>'}`;
    };
    body.addEventListener('click', (event) => {
      const key = (event.target as Element).closest<HTMLElement>('button');
      if (key?.dataset.shelf) { dialog.close(); shelves[Number(key.dataset.shelf)].go?.(); }
      else if (key?.dataset.code) { dialog.close(); openCode(key.dataset.code); }
      else if (key?.dataset.drop) {
        turnPage();
        if (key.dataset.sure === undefined) { key.dataset.sure = ''; key.textContent = 'Throw it away?'; return; }
        const place = [...body.querySelectorAll('[data-drop]')].indexOf(key);
        dropCode(key.dataset.drop);
        play('paper');
        draw();
        const left = body.querySelectorAll<HTMLElement>('[data-drop]');
        (left[Math.min(place, left.length - 1)] ?? body.querySelector<HTMLElement>('[data-shelf]:not(:disabled)'))?.focus({ preventScroll: true });
      }
    });
    draw();
  });
}

/* ───────────── a composition from a code ───────────── */

export function showComposition(play: Sound, code: string): void {
  const read = decode(code);
  if (!read) return;
  play('letter');
  const { name, by, note, set, goal, proof }: Composition = read;
  openPage('copy-page paper-page', plain(name), `${by ? `<p class="composition-by">Set by ${plain(by)}</p>` : ''}${note ? `<p class="school-says">${plain(note)}</p>` : ''}
    <p class="fire-ask"><b>${goalWords(goal)}</b> You have ${set.actions} ${set.actions === 1 ? 'action' : 'actions'}.</p><div class="paper-table"></div><div class="fire-end" role="status"></div>
    <details class="composition-proof"><summary>How ${by ? plain(by) : 'they'} did it</summary><ol>${(playOut(set, proof)?.steps ?? []).map((step) => `<li>${stepWords(step, set.board ?? 'classic')}</li>`).join('')}</ol></details>`, (dialog) => {
    const end = dialog.querySelector<HTMLElement>('.fire-end')!;
    let had = false;
    playTable(dialog.querySelector<HTMLElement>('.paper-table')!, set, play, (steps) => {
      if (!met(goal, steps)) {
        end.innerHTML = '';
        return steps.length && !steps[steps.length - 1].result.state.actions ? 'That was the last action. Take some of it back, or set it out again.' : steps.length && goal.points ? `${plainNumber(total(steps))} points so far.` : '';
      }
      if (!had) { had = true; play('chime'); }
      solveCode(code, steps);
      if (!end.firstChild) showUnder(end);
      end.innerHTML = '<p><b>Solved.</b> It has been put on the shelf with your name on it.</p>';
      return 'That is what it asked for.';
    });
  });
}

