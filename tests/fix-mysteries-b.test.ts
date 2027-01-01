import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { focused, tinyPage, type Tiny } from './tinyDom';
import type { ActionResult, GameState } from '../src/game/types';

const kept = new Map<string, string>();
vi.stubGlobal('localStorage', {
  getItem: (key: string) => kept.get(key) ?? null,
  setItem: (key: string, value: string) => kept.set(key, value),
  removeItem: (key: string) => kept.delete(key),
});

const T = await import('../src/tenthInk');
const S = await import('../src/lastSchool');
const { DOOR, PEAL, bellFinds, resetBell } = await import('../src/fourthBell');
const { resetCopyists } = await import('../src/copyists');
const { resetSky } = await import('../src/constellation');
const { resetAutomaton } = await import('../src/automaton');
const { resetPractitioner } = await import('../src/practitioner');
const { resetFirstGame } = await import('../src/firstGame');
const { resetMeasures, measureSheets, noteMeasure } = await import('../src/measures');
const { askAboutChair, downstairsMarkup, firstLie, studyHands } = await import('../src/bellView');
const { room, showMark, showStill, tenthButton } = await import('../src/tenthView');
const { schoolButton, schoolMarkup, showArchive, showComposition, showFires, showSchoolEnding, showTablet } = await import('../src/schoolView');
const { concessionButton } = await import('../src/coldFloorView');
const { showCompose } = await import('../src/composeView');
const { automatonDen, showAutomaton, showMeasures } = await import('../src/automatonView');
const { momentsOf, paperBoard } = await import('../src/copyistView');
const { moveStudyStone, resetStudy, studyLayout, wireStudy } = await import('../src/study-toys');
const { studyScene } = await import('../src/art/study');
const { reckon } = await import('../src/reckoning');
const { FIRES } = await import('../src/game/fires');
const { decode, encode } = await import('../src/game/composition');
const { createRun, placeStone } = await import('../src/game/game');
const { arrange, asOrdinary, stone } = await import('./helpers');

const { readFileSync } = await import('node:fs' as string);
const css = (name: string): string => readFileSync(new URL(`../src/${name}`, import.meta.url), 'utf8');
const forget = () => { resetBell(); resetCopyists(); resetSky(); resetAutomaton(); resetPractitioner(); T.resetTenthInk(); S.resetSchool(); resetFirstGame(); resetMeasures(); };
const save = (finds: Record<string, unknown>) => {
  for (const [key, one] of Object.entries(finds)) kept.set(`ninefold-${key}-v1`, JSON.stringify(one));
  forget();
};
const INK = { beyond: true, marks: T.PERCHES, proof: true, right: T.DIFFERENCES, things: T.THINGS, ink: true };
const SCHOOL = { lifted: true, aligned: true, written: true, open: true };
const six = (more: Record<string, unknown> = {}) => save({
  'fourth-bell': { turned: true, rung: true, open: true, visits: 1 }, 'three-copyists': { matched: true, dipped: true, ink: 'all', bound: true, name: 'Ada' }, 'missing-constellation': { opened: true },
  'sleeping-automaton': { opened: true, looks: 3 },
  'other-practitioner': { open: true, answered: [[{ place: 0, to: 21 }], [{ from: 2, to: 1 }], [{ place: 0, to: 21 }], [{ place: 0, to: 2 }], [{ from: 17, to: 18 }]] },
  'tenth-ink': INK, ...more,
});
const quiet = () => {};
const settle = (ms = 50) => vi.advanceTimersByTime(ms);
const dialog = (): Tiny => { const all = document.querySelectorAll('dialog'); return all[all.length - 1] as unknown as Tiny; };
const key = (selector: string): Tiny => { const found = dialog().querySelector(selector); if (!found) throw new Error(`no ${selector}`); return found; };
const type = (field: Tiny, words: string, event: string) => { field.focus(); field.value = words; field.fire(event); };
/** `h2>5` places the third stone of the hand on point 5, and `5>6` slides. */
const solve = (words: string) => words.split(' ').forEach((word) => {
  const [from, to] = word.split('>');
  key(from[0] === 'h' ? `[data-hand="${from.slice(1)}"]` : `[data-point="${from}"]`).press();
  key(`[data-point="${to}"]`).press();
});
const ANSWERS = [
  'h0>0 h0>1 h0>2 h0>4 h0>6 h0>5 h0>3 h0>7',
  '18>19 19>20 11>12 13>5 21>13 13>21 21>13',
  'h3>3 h1>16 h1>22 7>9 h0>10 3>2',
  'h0>11 h3>19 h0>10 h0>8 h0>12 11>12 12>11',
  'h6>17 h0>16 h0>18 h0>21 h0>20 h0>22 h0>19 h0>23 17>24',
  'h0>14 0>7 h2>15 h2>4 13>5 h0>6 h0>6',
  'h0>11 20>19 19>27 27>19 h0>15 h0>0',
  'h0>8 h0>15 h0>10 h0>11 5>13 8>9 9>8',
  'h1>3 h1>7 h1>11 h1>13 h1>1 13>5 h0>17 1>9 h0>1',
];

beforeEach(() => { kept.clear(); forget(); });
afterEach(() => { vi.useRealTimers(); delete room.settle; });

describe('the ash sight key in the study', () => {
  const study = (way: string) => {
    vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} });
    const body = tinyPage(`<div id="screen"><div class="screen study">${studyScene('astrolabe', 7)}<nav class="study-menu"><button type="button">New Attempt</button></nav>${studyHands([])}${tenthButton()}${way}<p class="study-news"></p></div></div>`);
    wireStudy(body.querySelector('#screen') as unknown as HTMLElement, quiet);
    settle();
    return body.querySelector('#screen')!;
  };
  const acts = (screen: Tiny) => screen.querySelectorAll('.tenth-key').map((one) => one.dataset.act);

  it('is the only key that toggling it draws again, beside the school and beside the concession', () => {
    six({ 'last-school': SCHOOL });
    const school = study(schoolButton());
    expect(acts(school)).toEqual(['tenth-sight', 'school']);
    for (const pressed of ['true', 'false']) {
      const own = school.querySelector('[data-act="tenth-sight"]')!;
      own.focus();
      T.setSight(!T.ashSight());
      room.settle!();
      expect(acts(school)).toEqual(['tenth-sight', 'school']);
      expect(school.querySelector('[data-act="tenth-sight"]')!.getAttribute('aria-pressed')).toBe(pressed);
      expect(focused().dataset.act).toBe('tenth-sight');
    }
    six({ 'last-school': SCHOOL, 'first-game': { played: true, won: 5, streak: 5, secret: true } });
    const his = study(concessionButton());
    for (let i = 0; i < 2; i++) { room.settle!(); expect(acts(his)).toEqual(['tenth-sight', 'concession']); }
  });
});

describe('the low door in the study', () => {
  const study = () => {
    vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} });
    const body = tinyPage(`<div id="screen"><div class="screen study">${studyScene('astrolabe', 7)}<nav class="study-menu"></nav>${studyHands(studyLayout())}<p class="study-news"></p></div></div>`);
    wireStudy(body.querySelector('#screen') as unknown as HTMLElement, quiet);
    return body;
  };
  const peal = (body: Tiny) => PEAL.forEach((weight) => body.querySelector(`[data-hand-bell="${weight}"]`)!.press());
  /** The figure on the board before anybody has asked for it. */
  const lay = () => {
    resetStudy();
    const wanted = DOOR.flatMap(({ points }) => points);
    for (const { color, points } of DOOR) for (const to of points) {
      const there = studyLayout().find(([at]) => at === to);
      if (there?.[1] === color) continue;
      const on = studyLayout().map(([at]) => at);
      if (there) moveStudyStone(to, [...Array(24).keys()].find((at) => !on.includes(at) && !wanted.includes(at))!);
      moveStudyStone(studyLayout().find(([at, ink]) => ink === color && !wanted.includes(at))![0], to);
    }
  };
  afterEach(() => resetStudy());

  it('opens on coming back, when the study was left just after the peal', () => {
    lay();
    peal(study());
    settle(300);
    expect(bellFinds()).toMatchObject({ rung: true, open: false });
    const body = study();
    settle(700);
    expect(bellFinds().open).toBe(true);
    expect(body.querySelector('.study-news')!.textContent).toContain('The low door behind the desk swings open.');
  });

  it('opens to a later peal too', () => {
    const body = study();
    settle(700);
    save({ 'fourth-bell': { rung: true } });
    lay();
    peal(body);
    settle(1300);
    expect(bellFinds().open).toBe(true);
  });
});

describe('the study news on a narrow screen', () => {
  // The sheets that draw a small key on the study: each had a place of its own for it, over the last.
  const SHEETS = ['bell.css', 'copyists.css', 'constellation.css', 'tenth.css', 'automaton.css', 'school.css', 'firstGame.css'];
  const SMALL = '@media (max-width: 760.98px), (max-aspect-ratio: 1/1)';
  /** The text of every block of this query in a sheet. */
  const small = (file: string) => css(file).split(SMALL).slice(1).map((rest) => {
    let depth = 0;
    for (let at = rest.indexOf('{'); at < rest.length; at += 1) {
      depth += rest[at] === '{' ? 1 : rest[at] === '}' ? -1 : 0;
      if (depth === 0) return rest.slice(0, at);
    }
    return rest;
  }).join('\n');

  it('stands over the small keys in one row with them, however many there are', () => {
    expect(small('bell.css')).toMatch(/\.study-foot \{[^}]*display: flex; flex-wrap: wrap;/);
    expect(small('bell.css')).toMatch(/\.study \.study-foot > \.study-news \{ position: static; order: -2;/);
    // The news and every key are drawn in the one foot.
    const title = css('view.ts').slice(css('view.ts').indexOf('<div class="study-foot">'));
    const foot = title.slice(0, title.indexOf('</div>'));
    for (const part of ['study-news', 'quillButton', 'skyButton', 'portraitButton', 'tenthButton', 'schoolKey']) expect(foot).toContain(part);
  });

  it('is given no place of its own by any sheet, which would lay it over the keys', () => {
    for (const file of SHEETS) expect(css(file).match(/~ [^{},]*\.study-news \{[^}]*bottom: \d/g) ?? []).toEqual([]);
  });
});

describe('a crooked mill on paper', () => {
  const crooked = (): { state: GameState; result: ActionResult } => {
    const state = arrange(asOrdinary(createRun(7, { board: 'classic', instrument: 'astrolabe', challenges: false })), { auspices: [], relics: ['the-crooked-rule'], target: 5 });
    state.targetExact = '5';
    state.board = state.board.map((_, i) => (i < 2 ? stone({ id: `b${i}`, color: 'blue' }) : null));
    state.hand = [stone({ id: 'h', color: 'blue' })];
    return { state, result: placeStone(state, 0, 9) };
  };

  it('is still there after a reload, and is drawn round its corner', () => {
    six();
    const { state, result } = crooked();
    expect(result.score!.mills.map(({ formation }) => formation)).toEqual(['simple']);
    noteMeasure(state, result);
    expect(measureSheets()).toHaveLength(1);
    const [line] = measureSheets()[0].steps[0].lines;
    expect(line).toBeGreaterThanOrEqual(16);
    resetMeasures();
    expect(measureSheets()).toHaveLength(1);
    tinyPage();
    showMeasures(quiet);
    expect(dialog().querySelectorAll('.paper-lit').map((path) => path.getAttribute('d'))).toEqual(['M8 8L50 8L50 22']);
    expect(dialog().querySelectorAll('.paper-point.lit')).toHaveLength(3);
  });

  it('is drawn among the best actions, and never for a line that did not score', () => {
    const { result } = crooked();
    const board = result.snapshot!.board;
    const [moment] = momentsOf({ boardId: 'classic', beats: reckon(result), board, before: '0', after: '15', total: result.score!.exact, round: 1, action: 1, motion: result.motion!, mastery: {} as never });
    expect(moment.lines).toEqual(result.score!.mills.map(({ millId }) => millId));
    expect([...moment.lit].sort()).toEqual([0, 1, 9]);
    expect(paperBoard('classic', board, { lit: [0, 1, 9] })).not.toContain('paper-lit');
    expect(paperBoard('classic', board, { lit: [0, 1, 2] })).toContain('M8 8L50 8L92 8');
  });
});

describe('the Composition Table', () => {
  beforeEach(() => { six({ 'last-school': SCHOOL }); tinyPage(); showCompose(quiet); key('[data-do="blank"]').press(); });

  it('does not take away the key being pressed when a number is left', () => {
    const hand = key('[data-do="hand"]');
    type(key('[data-stone="base"]'), '250', 'change');
    expect(key('[data-stone="base"]').value).toBe('99');
    expect(key('[data-do="hand"]')).toBe(hand);
    hand.press();
    expect(key('[data-out]').getAttribute('aria-label')).toContain('base value 99');
    const solveTab = key('[data-tab="solve"]');
    type(key('[data-field="points"]'), '30', 'change');
    type(key('[data-field="actions"]'), '0', 'change');
    expect(key('[data-field="actions"]').value).toBe('1');
    expect(key('[data-tab="solve"]')).toBe(solveTab);
    solveTab.press();
    expect(key('.fire-ask').textContent).toContain('30 points');
  });

  const solved = () => {
    for (const at of [0, 1]) key(`[data-point="${at}"]`).press();
    key('[data-do="hand"]').press();
    type(key('[data-field="points"]'), '30', 'change');
    key('[data-tab="solve"]').press();
    solve('h0>2');
  };

  it('shows the way on, keeps what is typed on the third step, and asks for a changed problem to be solved again', () => {
    solved();
    settle();
    expect(key('.fire-end').shown).toBe(1);
    key('.fire-end [data-tab="seal"]').press();
    type(key('[name="name"]'), 'My <b>problem', 'input');
    type(key('[name="note"]'), 'hello', 'input');
    type(key('[name="code"]'), 'NINE-1', 'input');
    key('[data-tab="set"]').press();
    key('[data-tab="seal"]').press();
    expect([key('[name="name"]').value, key('[name="note"]').value]).toEqual(['My <b>problem', 'hello']);
    key('[data-tab="set"]').press();
    type(key('[data-field="points"]'), '31', 'change');
    expect(key('[data-tab="seal"]').disabled).toBe(true);
  });

  it('says the shelf is full only when it is', () => {
    const seal = () => {
      const form = key('[data-seal]');
      Object.assign(form, { elements: { namedItem: (name: string) => form.querySelector(`[name="${name}"]`) } });
      form.fire('submit');
      return key('.compose-code').textContent;
    };
    solved();
    key('.fire-end [data-tab="seal"]').press();
    expect(seal()).toContain('Sealed.');
    const [code] = S.schoolFinds().made;
    const shelf = Array.from({ length: S.KEPT }, (_, i) => encode({ ...decode(code)!, name: `No. ${i}` }));
    six({ 'last-school': { ...SCHOOL, made: shelf } });
    expect(seal()).toBe('It could not be sealed. There is no room on the shelf. Throw one away in the Archive first.');
  });

  it('keeps the focus on the page when the hand is full', () => {
    while (!key('[data-do="hand"]').disabled) key('[data-do="hand"]').press();
    expect(focused().dataset.tab).toBe('set');
  });
});

describe('The Nine Fires', () => {
  const school = () => {
    const body = tinyPage(`<div id="screen">${schoolMarkup(1)}</div>`);
    const screen = body.querySelector('#screen')!;
    // The room as the game draws it again once a lamp has been lit (redrawRoom in view.ts).
    const again = () => { screen.innerHTML = schoolMarkup(); screen.querySelector('nav [data-act="school-fire"]')!.focus(); };
    return { screen, again };
  };

  it('bring what is under the board into view once, when it appears', () => {
    six({ 'last-school': SCHOOL });
    school();
    showFires(quiet, 0, quiet);
    solve(ANSWERS[0]);
    settle();
    expect(key('.fire-lit').textContent).toContain('The lamp is lit.');
    expect(key('.fire-end').shown).toBe(1);
    // Touching the board again does not pull the page down again.
    key('[data-point="0"]').press();
    settle();
    expect(key('.fire-end').shown).toBe(1);
  });

  it('do the same for a composition from somebody else', () => {
    six({ 'last-school': SCHOOL });
    tinyPage();
    const code = encode({ name: 'One', by: '', note: '', set: { board: 'classic', at: { 0: 'blue', 1: 'blue' }, hand: ['blue'], actions: 2 }, goal: { points: 30 }, proof: [{ place: 0, to: 2 }] });
    showComposition(quiet, code);
    solve('h0>2');
    settle();
    expect(key('.fire-end').textContent).toContain('Solved.');
    expect(key('.fire-end').shown).toBe(1);
  });

  it('go on to the last page, which gives the focus to its own new key', () => {
    const played = ANSWERS.map((answer) => answer.split(' ').map((word) => {
      const [from, to] = word.split('>');
      return from[0] === 'h' ? { place: Number(from.slice(1)), to: Number(to) } : { from: Number(from), to: Number(to) };
    }));
    six({ 'last-school': { ...SCHOOL, fires: played.slice(0, 8) } });
    expect(S.firesLit()).toBe(8);
    const { screen, again } = school();
    screen.querySelector('nav [data-act="school-fire"]')!.focus();
    // The desk that is left for them, once more, and then the last one.
    const theirs = FIRES.findIndex(({ reply }) => reply);
    showFires(quiet, theirs, again);
    solve(ANSWERS[theirs]);
    key('[data-leave]').press();
    expect(focused().dataset.next).toBe('');
    key('[data-fire="8"]').press();
    solve(ANSWERS[8]);
    expect(S.allFires()).toBe(true);
    key('[data-last]').press();
    settle();
    for (let i = 0; i < 3; i++) key('[data-on]').press();
    settle();
    expect(document.querySelectorAll('dialog')).toHaveLength(0);
    expect(focused().dataset.act).toBe('school-ending');
    showSchoolEnding(quiet);
    dialog().close();
    settle();
    expect(focused().dataset.act).toBe('school-ending');
  });
});

describe('the focus, when what was pressed is gone', () => {
  const inside = () => dialog().contains(focused());

  it('stays in the page through the Automaton’s recital', () => {
    save({ 'sleeping-automaton': { looks: 3, asleep: true, turned: true } });
    tinyPage();
    showAutomaton(quiet, { blackKey: true, workshop: true });
    key('[data-read]').press();
    for (let i = 0; i < 4; i++) { expect(inside()).toBe(true); settle(1500); }
  });

  it('goes back to the Automaton in the Workshop, or to the bar over the wares once its head is open', () => {
    const last = { board: 'classic', marks: [{ pos: 3, color: 'red' }, { pos: 9, color: 'blue' }, { pos: 20, color: 'green' }] };
    const visit = () => {
      const body = tinyPage(`<nav class="den-bar"><button type="button" data-act="bag">Bag</button></nav>${automatonDen()}`);
      body.querySelector('.den-head button')!.focus();
      showAutomaton(quiet, { blackKey: false, workshop: true });
    };
    save({ 'sleeping-automaton': { looks: 2, last } });
    visit();
    dialog().close();
    settle();
    expect(focused().dataset.act).toBe('automaton');
    save({ 'sleeping-automaton': { looks: 3, last, asleep: true, turned: true, heard: true, key: true } });
    visit();
    key('[data-fit]').press();
    key('[data-measures]').press();
    settle();
    expect(key('h2').textContent).toBe('Measures on paper');
    dialog().close();
    settle();
    expect(focused().dataset.act).toBe('bag');
  });

  it('goes to the next composition when one is thrown away, and to the shelves after the last', () => {
    const code = (name: string) => encode({ name, by: '', note: '', set: { board: 'classic', at: { 0: 'blue', 1: 'blue' }, hand: ['blue'], actions: 2 }, goal: { points: 30 }, proof: [{ place: 0, to: 2 }] });
    const all = [code('One'), code('Two'), code('Three')];
    six({ 'last-school': { ...SCHOOL, made: all } });
    tinyPage();
    showArchive(quiet, quiet);
    const drop = (name: string) => { const one = key(`[data-drop="${code(name)}"]`); one.press(); one.press(); };
    const names = () => dialog().querySelectorAll('[data-drop]').map((one) => one.getAttribute('aria-label'));
    expect(names()).toHaveLength(3);
    const [, second, third] = names();
    drop(second!.slice(11));
    expect(focused().getAttribute('aria-label')).toBe(third);
    drop(third!.slice(11));
    expect(focused().getAttribute('aria-label')).toBe(names()[0]);
    drop(names()[0]!.slice(11));
    expect(focused().dataset.shelf).toBe('0');
  });

  it('stays in the page while the tablet’s page goes across the table', () => {
    six({ 'last-school': { lifted: true, aligned: true, written: true } });
    tinyPage();
    showTablet(quiet, quiet);
    for (const at of [1, 9]) key(`[data-point="${at}"]`).press();
    key('[data-do="push"]').press();
    expect(key('.tablet-said').textContent).toContain('goes across the table');
    expect(inside()).toBe(true);
    settle(1600);
    expect(focused().dataset.do).toBe('book');
  });

  it('goes to another moth, or to the first bell when the last mark is found', () => {
    const find = (marks: string[]) => {
      six({ 'tenth-ink': { beyond: true, marks } });
      const body = tinyPage(`<div id="screen">${studyHands([])}</div>`);
      room.settle = () => { body.querySelector('.study-hands')!.outerHTML = studyHands([]); };
      while (marks.includes(T.perch())) T.disturbMoth();
      body.querySelector('.study-hands [data-act="tenth-moth"]')!.focus();
      showMark(quiet);
      for (const step of 'UUULLLUUUUURRRRRRDDDDD') key('.mark-leaf').fire('keydown', { key: { U: 'ArrowUp', L: 'ArrowLeft', R: 'ArrowRight', D: 'ArrowDown' }[step] });
      expect(key('.mark-said').textContent).toContain('You take it down');
      dialog().close();
      settle();
      return focused();
    };
    expect(find([]).dataset.act).toBe('tenth-moth');
    expect(find(T.PERCHES.slice(1)).dataset.handBell).toBe('12');
  });
});

describe('the still', () => {
  it('takes nothing until all three things are held', () => {
    six({ 'tenth-ink': { ...INK, ink: false, things: ['ash'] } });
    tinyPage();
    showStill(quiet);
    expect(dialog().querySelectorAll('[data-thing]').map((one) => one.disabled)).toEqual([true, true]);
    expect(key('.still-said').textContent).toContain('The pot wants one more thing.');
    expect(focused().dataset.close).toBe('');
  });

  it('keeps the focus when the ink is made, and is cleared away as its page closes', () => {
    six({ 'tenth-ink': { ...INK, ink: false } });
    const body = tinyPage('<button type="button" id="still">The still</button><h2 id="below-title" tabindex="-1">Downstairs</h2>');
    body.querySelector('#still')!.focus();
    const done = vi.fn(() => { body.querySelector('#still')!.remove(); body.querySelector('#below-title')!.focus(); });
    showStill(quiet, done);
    for (const order of ['ash feather water', 'ash water feather', 'feather ash water', 'feather water ash', 'water feather ash', 'water ash feather']) {
      if (dialog().querySelector('[data-thing]')) for (const thing of order.split(' ')) key(`[data-thing="${thing}"]`).press();
    }
    expect(T.tenthFinds().ink).toBe(true);
    expect(focused().dataset.close).toBe('');
    expect(done).not.toHaveBeenCalled();
    dialog().close();
    settle();
    expect(done).toHaveBeenCalledOnce();
    expect(focused().getAttribute('id')).toBe('below-title');
  });
});

describe('the rooms below', () => {
  it('scroll their page inside a short window, and with the window on a narrow one', () => {
    const [wide, narrow] = [...css('bell.css').matchAll(/\n\s*\.below-page \{([^}]*)\}/g)].map(([, body]) => body);
    expect(wide).toMatch(/max-height: calc\(100dvh - 2 \* clamp\(12px, 2vw, 30px\)\); overflow-y: auto;/);
    expect(narrow).toMatch(/max-height: none; overflow: visible;/);
  });

  it('are drawn again with the focus on a key that is still there', () => {
    const view = css('view.ts');
    // Every redraw of a room that is already open goes through the one way that keeps its place.
    expect(view.match(/screen\.innerHTML = (?:schoolMarkup|downstairsMarkup)\(/g)).toHaveLength(2);
    expect(view.match(/redrawRoom\(\w+Markup\(/g)).toHaveLength(4);
    // In a short window the page may be scrolled past what the focus goes to.
    expect(view).toMatch(/function redrawRoom\([^}]*to\?\.focus\([^}]*\}\);\s*to\?\.scrollIntoView\(\{ block: 'nearest' \}\)/);
  });

  it('bring what he says about the other counter into view', () => {
    six();
    const body = tinyPage(`<div id="screen">${downstairsMarkup(3)}</div>`);
    askAboutChair(body.querySelector('#screen') as unknown as HTMLElement);
    expect(body.querySelector('.below-line')!.shown).toBe(1);
  });
});

describe('the examination table', () => {
  it('lays all ten papers where they can be seen, each in a place of its own', () => {
    const places = Array.from({ length: 10 }, (_, i) => firstLie(i));
    for (const { x, y } of places) { expect(y).toBeLessThanOrEqual(76); expect(x).toBeLessThanOrEqual(76); }
    expect(new Set(places.map(({ x, y }) => `${x} ${y}`)).size).toBe(10);
    // The tenth lies on top, so it is as whole as the first row.
    expect(places[9].y).toBeLessThanOrEqual(21);
  });
});
