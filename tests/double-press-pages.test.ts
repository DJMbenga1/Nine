import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { tinyPage, type Tiny } from './tinyDom';

const kept = new Map<string, string>();
vi.stubGlobal('localStorage', {
  getItem: (key: string) => kept.get(key) ?? null,
  setItem: (key: string, value: string) => kept.set(key, value),
  removeItem: (key: string) => kept.delete(key),
});

const { ignoreDoublePresses } = await import('../src/doubleTap');
const { resetSchool, schoolFinds } = await import('../src/lastSchool');
const { resetBell } = await import('../src/fourthBell');
const { resetCopyists } = await import('../src/copyists');
const { resetSky } = await import('../src/constellation');
const { resetAutomaton } = await import('../src/automaton');
const { resetPractitioner } = await import('../src/practitioner');
const { resetFirstGame } = await import('../src/firstGame');
const { resetTenthInk } = await import('../src/tenthInk');
const { pairTable, resetPairBook } = await import('../src/pairBook');
const { showAutomaton } = await import('../src/automatonView');
const { coldFloorMarkup, liftLastStone, showConcession } = await import('../src/coldFloorView');
const { showCompose } = await import('../src/composeView');
const { showDisc, showSky } = await import('../src/constellationView');
const { showBinding, showDisputes, showQuarrel } = await import('../src/copyistView');
const { showDegrees } = await import('../src/degreeView');
const { showPair } = await import('../src/practitionerView');
const { openCodex } = await import('../src/reader');
const { showArchive, showFires, showSchoolEnding, showTablet } = await import('../src/schoolView');
const { encode } = await import('../src/game/composition');

const quiet = () => {};
const save = (finds: Record<string, unknown>) => {
  for (const [key, one] of Object.entries(finds)) kept.set(`ninefold-${key}-v1`, JSON.stringify(one));
  for (const reset of [resetBell, resetCopyists, resetSky, resetAutomaton, resetPractitioner, resetFirstGame, resetTenthInk, resetPairBook, resetSchool]) reset();
};
const COPYISTS = { matched: true, dipped: true, ink: 'all', laid: [1, 2, 3, 4, 5, 6, 7, 8, 9], settled: true, line: 'Begin with two.', bound: true, name: 'Ada' };
const SKY = { stars: [], solved: true, charted: true, opened: true };
const WON = { played: true, won: 5, streak: 5, secret: true };
const SCHOOL = { lifted: true, aligned: true, written: true, open: true };
/** One way to light each of the nine lamps: a place in the hand, or a point, and where the stone goes. */
const FIRES = [
  'h0>0 h0>1 h0>2 h0>4 h0>6 h0>5 h0>3 h0>7', '18>19 19>20 11>12 13>5 21>13 13>21 21>13', 'h3>3 h1>16 h1>22 7>9 h0>10 3>2',
  'h0>11 h3>19 h0>10 h0>8 h0>12 11>12 12>11', 'h6>17 h0>16 h0>18 h0>21 h0>20 h0>22 h0>19 h0>23 17>24', 'h0>14 0>7 h2>15 h2>4 13>5 h0>6 h0>6',
  'h0>11 20>19 19>27 27>19 h0>15 h0>0', 'h0>8 h0>15 h0>10 h0>11 5>13 8>9 9>8', 'h1>3 h1>7 h1>11 h1>13 h1>1 13>5 h0>17 1>9 h0>1',
].map((way) => way.split(' ').map((word) => {
  const [from, to] = word.split('>');
  return from[0] === 'h' ? { place: Number(from.slice(1)), to: Number(to) } : { from: Number(from), to: Number(to) };
}));
const lit = (n: number) => ({ 'last-school': { ...SCHOOL, fires: FIRES.slice(0, n) } });

let body: Tiny;
let now = 0;
const key = (selector: string): Tiny => {
  const found = body.querySelector(selector);
  if (!found) throw new Error(`no ${selector}`);
  return found;
};
const press = (...all: string[]) => all.forEach((selector) => key(selector).press());
const play = (fire: number) => FIRES[fire].forEach((act) => press('place' in act ? `[data-hand="${act.place}"]` : `[data-point="${act.from}"]`, `[data-point="${act.to}"]`));
/** A press with a finger, and the form it sends. Returns whether the key heard it. */
function tap(selector: string, after: number): boolean {
  const pressed = key(selector);
  let heard = false;
  pressed.addEventListener('click', () => { heard = true; });
  pressed.fire('click', { detail: 1, timeStamp: now + after, clientX: 200, clientY: 400 });
  const form = pressed.closest('form');
  if (heard && form) {
    Object.assign(form, { elements: { namedItem: (name: string) => form.querySelector(`[name="${name}"]`) } });
    form.fire('submit');
  }
  return heard;
}

beforeEach(() => {
  now += 10_000;
  kept.clear();
  save({});
  body = tinyPage('<div id="screen"></div>');
  // A phone, where the Codex has one leaf, with the motion kept still.
  vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener() {}, removeEventListener() {} }));
  ignoreDoublePresses();
});
afterEach(() => { vi.useRealTimers(); });

const codex = () => { openCodex(key('#screen') as unknown as HTMLElement, [], quiet); };
const floor = (...then: string[]) => {
  save({ 'first-game': { ...WON, told: true } });
  key('#screen').innerHTML = coldFloorMarkup();
  key('[data-act="last-stone"]').addEventListener('click', () => liftLastStone(key('#screen') as unknown as HTMLElement, quiet, () => true));
  press(...then);
};
const head = (finds: object) => { save({ 'sleeping-automaton': { looks: 3, asleep: true, ...finds } }); showAutomaton(quiet, { blackKey: true, workshop: true }); };
const tablet = (finds: object) => { save({ 'last-school': finds, 'missing-constellation': SKY }); showTablet(quiet, quiet); };
const compose = (...then: string[]) => {
  save({ 'last-school': SCHOOL, 'three-copyists': COPYISTS });
  showCompose(quiet);
  press('[data-tab="set"]', '[data-do="blank"]', ...then);
};
const composed = () => {
  compose('[data-point="0"]', '[data-point="1"]', '[data-do="hand"]');
  const points = key('[data-field="points"]');
  points.value = '30';
  points.fire('change');
  press('[data-tab="solve"]', '[data-hand="0"]');
};

/** What is open, the key that is pressed twice, and what the first press puts in its place. */
const CHANGES: [string, () => void, string, string][] = [
  ['the Degrees after Mastery', () => showDegrees({ book: { unlocked: 5, marks: {} }, level: 5, lines: 0 }, quiet, true), '[data-page="rules"]', '[data-degree="1"]'],
  ['the contents of the Codex', () => { codex(); press('[data-item="0"]'); }, 'footer [data-contents]', '[data-act="title"]'],
  ['the chapter an entry is in', () => { codex(); press('[data-item="0"]'); }, '[data-book-back]', '[data-contents]'],
  ['the gifts after the lamp', () => { save({ 'first-game': WON }); showConcession(quiet, quiet, quiet); press('[data-on]', '[data-on]', '[data-on]'); }, '[data-on]', '[data-down]'],
  ['the last stone, lifted', () => floor(), '[data-act="last-stone"]', '[data-act="downstairs"]'],
  ['the last stone, laid', () => floor('[data-act="last-stone"]'), '[data-lay]', '[data-back]'],
  ['the last stone, lifted again', () => floor('[data-act="last-stone"]', '[data-lay]'), '[data-back]', '[data-give]'],
  ['the nine fires, burning', () => floor('[data-act="last-stone"]'), '[data-give]', '[data-act="first-game"]'],
  ['the last page’s next leaf', () => { save(lit(9)); showSchoolEnding(quiet); press('[data-on]'); }, '[data-on]', '[data-on]'],
  ['the next desk', () => { save(lit(0)); showFires(quiet, 0, quiet); play(0); }, '[data-next]', '[data-point="18"]'],
  ['the lamp that one place lights', () => { save(lit(7)); showFires(quiet, 7, quiet); play(7); }, '[data-leave]', '[data-next]'],
  ['the page pushed across the table', () => tablet({ lifted: true, aligned: true, written: true, open: false }), '[data-do="push"]', '[data-point="1"]'],
  ['the door in the tablet', () => {
    tablet({ lifted: true, aligned: true, written: true });
    press('[data-point="1"]', '[data-point="9"]', '[data-do="push"]');
    vi.advanceTimersByTime(1600);
    press('[data-do="book"]');
  }, '[data-do="opened"]', '[data-do="enter"]'],
  ['the question of the Automaton', () => head({ slip: true }), '[data-turn]', '[data-read]'],
  ['the head of the Automaton, open', () => head({ turned: true, heard: true, key: true }), '[data-fit]', '[data-measures]'],
  ['the seventh board', () => { save({ 'missing-constellation': { ...SKY, opened: false } }); showDisc(quiet, quiet); press('[data-turn]', '[data-turn]', '[data-turn]'); }, '[data-press]', '[data-done]'],
  ['the sky let in', () => { save({ 'missing-constellation': SKY }); showSky(quiet); }, '[data-hang]', '[data-chart]'],
  ['the line written under the quarrel', () => { save({ 'three-copyists': { ...COPYISTS, line: '', bound: false } }); showQuarrel(quiet); }, '[data-line] button', '[data-bind]'],
  ['the pages, bound', () => { save({ 'three-copyists': { ...COPYISTS, bound: false } }); showBinding(quiet); }, '[data-name] button', '[data-go="best"]'],
  ['another dispute', () => { save({ 'three-copyists': COPYISTS }); showDisputes(quiet); }, '[data-dispute="b1"]', '[data-dispute="c1"]'],
  ['the next stone in the row', () => compose('[data-do="hand"]', '[data-do="hand"]'), '[data-out="0"]', '[data-out="0"]'],
  ['the way to seal a composition', composed, '[data-point="2"]', '.fire-end [data-tab="seal"]'],
  ['the third step of a composition', () => { composed(); press('[data-point="2"]'); }, '.fire-end [data-tab="seal"]', '[data-seal] button'],
  ['the code of a composition', () => { composed(); press('[data-point="2"]', '.fire-end [data-tab="seal"]'); }, '[data-seal] button', '[data-do="copy"]'],
];

describe('the second half of a double press never answers', () => {
  it.each(CHANGES)('%s', (_, open, pressed, under) => {
    open();
    expect(tap(pressed, 0)).toBe(true);
    expect(tap(under, 150)).toBe(false);
    expect(tap(under, 700)).toBe(true);
  });

  it('whether to throw a composition away, nor takes the next one with it', () => {
    const codes = ['One', 'Two', 'Three'].map((name) => encode({ name, by: '', note: '', set: { board: 'classic', at: { 0: 'blue', 1: 'blue' }, hand: ['blue'], actions: 2 }, goal: { points: 30 }, proof: [{ place: 0, to: 2 }] }));
    save({ 'last-school': { ...SCHOOL, made: codes } });
    showArchive(quiet, quiet);
    const left = () => schoolFinds().made.length;
    tap('[data-drop]', 0);
    tap('[data-drop]', 150);
    expect([left(), key('[data-drop]').textContent]).toEqual([3, 'Throw it away?']);
    tap('[data-drop]', 700);
    tap('[data-drop]', 850);
    expect([left(), key('[data-drop]').textContent]).toEqual([2, 'Throw away']);
  });

  it('whether to give up a table', () => {
    save({ 'other-practitioner': { open: true, answered: [[{ place: 0, to: 21 }], [{ from: 2, to: 1 }], [{ place: 0, to: 21 }], [{ place: 0, to: 2 }], [{ from: 17, to: 18 }]] } });
    showPair(quiet, undefined);
    press('[data-begin]');
    tap('[data-leave]', 0);
    tap('[data-leave]', 150);
    expect(key('[data-leave]').textContent).toBe('Give up this table?');
    expect(pairTable()).toBeTruthy();
    tap('[data-leave]', 700);
    expect(pairTable()).toBeNull();
  });
});

describe('two quick presses are both answered', () => {
  const QUICK: [string, () => void, string][] = [
    ['by the pages of the Codex', codex, '[data-turn="1"]'],
    ['by Take back', () => { save(lit(0)); showFires(quiet, 0, quiet); play(0); }, '[data-table="undo"]'],
    ['by the tablet, a quarter at a time', () => tablet({ lifted: true }), '[data-do="turn"]'],
    ['by the chart over the disc', () => { save({ 'missing-constellation': { ...SKY, opened: false } }); showDisc(quiet, quiet); }, '[data-turn]'],
    ['by a stone put into a hand', () => compose(), '[data-do="hand"]'],
  ];
  it.each(QUICK)('%s', (_, open, pressed) => {
    open();
    expect([tap(pressed, 0), tap(pressed, 120), tap(pressed, 240)]).toEqual([true, true, true]);
  });
});
