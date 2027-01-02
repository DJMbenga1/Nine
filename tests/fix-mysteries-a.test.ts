import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CHIMES } from '../src/audio';
import { resetAutomaton } from '../src/automaton';
import { openPage, showExamination, studyHands } from '../src/bellView';
import { noteStars, resetSky, seeStars } from '../src/constellation';
import { HANDS, MARKS, QUARREL, bindPages, copyFinds, dipQuill, layPages, pressMark, readHand, resetCopyists, settleQuarrel, wordsEarned, writeLine } from '../src/copyists';
import { playTable, pointName, showQuarrel } from '../src/copyistView';
import { showCredits } from '../src/creditsView';
import { resetBell } from '../src/fourthBell';
import { boardOf } from '../src/game/board';
import { BOARDS_ALL } from '../src/game/composition';
import { DISPUTES } from '../src/game/disputeList';
import { FORMATION_IDS } from '../src/game/defs';
import { playOut, type Play, type Step } from '../src/game/disputes';
import { oweLeaf, owedLeaves, resetSecrets } from '../src/secrets';
import { showLeaves } from '../src/secretView';
import { resetTenthInk } from '../src/tenthInk';

// The sources as written: Vitest hands a stylesheet import over empty, and the project carries no Node types.
const { readFileSync } = await import('node:fs' as string);
const source = (path: string): string => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

/*
 * The pages are drawn into a document, and the suite runs without one. This stands in for as much of it as they
 * ask for: a host keeps its markup, finds the buttons in it, and answers any other selector with a host of its own.
 */
type Heard = (event: Record<string, unknown>) => void;
interface Key { dataset: Record<string, string>; focus(): void }
let active: unknown = null;

class Host {
  innerHTML = '';
  textContent = '';
  className = '';
  hidden = false;
  scrollTop = 0;
  open = false;
  style: Record<string, string> = {};
  dataset: Record<string, string> = {};
  attributes = new Map<string, string>();
  heard = new Map<string, Heard[]>();
  parts = new Map<string, Host>();
  onclick: Heard | null = null;
  addEventListener(type: string, fn: Heard) { this.heard.set(type, [...(this.heard.get(type) ?? []), fn]); }
  tell(type: string, event: Record<string, unknown>) { for (const fn of this.heard.get(type) ?? []) fn(event); }
  setAttribute(name: string, value: string) { this.attributes.set(name, value); }
  getAttribute(name: string) { return this.attributes.get(name) ?? null; }
  getBoundingClientRect() { return { left: 100, right: 500, top: 100, bottom: 400, width: 400, height: 300 }; }
  contains(el: unknown) { return !!el && el === active; }
  closest(selector: string) { return selector === '[data-piece]' && this.dataset.piece ? this : null; }
  append() {}
  remove() {}
  focus() { active = this; }
  close() { this.open = false; }
  /** As a browser does: the key with the focus is brought into view, and here it is at the foot of a tall page. */
  showModal() { this.open = true; this.scrollTop = 145; }
  querySelector(selector: string): unknown {
    if (/^\[data-(point|hand|table)|\.paper-hand button/.test(selector)) return this.key(selector);
    if (!this.parts.has(selector)) this.parts.set(selector, new Host());
    return this.parts.get(selector)!;
  }
  /** The first button in the markup that any part of the selector fits. */
  key(selector: string): Key | null {
    const wanted = selector.split(',').map((part) => ({ able: part.includes(':not(:disabled)'), name: /\[data-(\w+)/.exec(part)?.[1] ?? 'hand', value: /="([^"]*)"/.exec(part)?.[1] }));
    for (const [, tag] of this.innerHTML.matchAll(/<button([^>]*)>/g)) {
      const dataset = Object.fromEntries([...tag.matchAll(/data-(\w+)="([^"]*)"/g)].map(([, name, value]) => [name, value]));
      if (wanted.some(({ able, name, value }) => name in dataset && (value === undefined || dataset[name] === value) && !(able && / disabled/.test(tag)))) {
        const key: Key = { dataset, focus() { active = key; } };
        return key;
      }
    }
    return null;
  }
  /** Focus a key and press it. */
  press(selector: string) {
    const key = this.key(selector);
    expect(key, selector).toBeTruthy();
    key!.focus();
    this.onclick!({ target: { closest: () => key } });
  }
}

const store = new Map<string, string>();
let dialog: Host;
beforeEach(() => {
  store.clear();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => { store.set(key, value); },
    removeItem: (key: string) => { store.delete(key); },
  });
  vi.stubGlobal('document', {
    createElement: () => (dialog = new Host()), body: { append() {} }, querySelector: () => null, documentElement: { dataset: {}, classList: { contains: () => false } },
    get activeElement() { return active; },
  });
  active = null;
  resetCopyists();
  resetSky(true);
  resetSecrets();
});
const quiet = () => {};
/** `h0@2` places the first stone of the hand; `1>9` slides. */
const line = (words: string): Play[] => words.split(' ').map((word) => {
  const [, hand, to, from, over] = word.match(/^(?:h(\d)@(\d+)|(\d+)>(\d+))$/)!;
  return hand !== undefined ? { place: +hand, to: +to } : { from: +from, to: +over };
});
const play = (table: Host, words: string) => {
  for (const step of line(words)) {
    table.press('place' in step ? `[data-hand="${step.place}"]` : `[data-point="${step.from}"]`);
    table.press(`[data-point="${step.to}"]`);
  }
};
const news = (table: Host) => /<p class="paper-news" role="status">([\s\S]*?)<\/p>/.exec(table.innerHTML)![1];

function atTheQuarrel() {
  pressMark(MARKS.a[0]);
  pressMark(MARKS.a[1]);
  HANDS.forEach((hand) => { dipQuill(); readHand(hand); });
  layPages({ a: 6, b: 6, c: 6, turned: false });
}

describe('the quarrel over Prop. VI', () => {
  it('is settled by the two words ticked on the page, though each was earned in a line of its own', () => {
    atTheQuarrel();
    showQuarrel(quiet);
    const table = dialog.querySelector('.paper-table') as Host;
    const ticks = () => (dialog.querySelector('.copy-ticks') as Host).innerHTML.split('class="copy-tick"').length - 1;
    play(table, 'h0@2 1>9');
    expect([ticks(), copyFinds().settled]).toEqual([1, false]);
    table.press('[data-table="reset"]');
    expect(ticks()).toBe(1);
    play(table, '1>9 9>1 h0@2 1>9');
    expect([ticks(), copyFinds().settled]).toEqual([2, true]);
    expect((dialog.querySelector('.copy-under') as Host).innerHTML).toContain('copy-line');
    expect(news(table)).toContain('both words are ticked, in both inks');
  });

  it('still waits for both words, and for the slip', () => {
    const steps = playOut(QUARREL, line('h0@2 1>9'))!.steps;
    const both = { exchange: true, restoration: true };
    expect(settleQuarrel(steps, both)).toBe(false);
    atTheQuarrel();
    expect(wordsEarned(steps)).toEqual({ exchange: true, restoration: false });
    expect(settleQuarrel(steps)).toBe(false);
    expect(settleQuarrel(steps, both)).toBe(true);
  });
});

describe('the paper table', () => {
  it.each(BOARDS_ALL)('gives every point of %s a name of its own', (board) => {
    const names = boardOf(board).points.map((_, i) => pointName(board, i));
    expect(new Set(names).size).toBe(names.length);
    for (const name of names) expect(name).toMatch(/^(the center|(outer|middle|inner|innermost) square, [a-z]+)$/);
    expect(names.includes('the center')).toBe(board === 'nexus');
  });

  const setting = (id: string) => DISPUTES.find((dispute) => dispute.id === id)!.set;

  it('keeps the focus on the hand stone that was pressed', () => {
    const table = new Host();
    playTable(table as unknown as HTMLElement, setting('b6'), quiet, () => {});
    table.press('[data-hand="1"]');
    expect((active as Key).dataset.hand).toBe('1');
  });

  it('answers an action played or taken back, and not a stone only touched', () => {
    const table = new Host();
    const told: number[] = [];
    const after = (steps: Step[]) => { told.push(steps.length); return steps.length === 2 ? 'Settled.' : ''; };
    playTable(table as unknown as HTMLElement, setting('a1'), quiet, after);
    play(table, 'h0@10 1>9');
    expect(told).toEqual([0, 1, 2]);
    expect(news(table)).toContain('Settled.');
    table.press('[data-point="9"]');
    expect(told).toEqual([0, 1, 2]);
    expect(news(table)).toContain('Settled.');
    expect(news(table)).toContain('There are no actions left.');
    table.press('[data-table="undo"]');
    table.press('[data-table="reset"]');
    expect(told).toEqual([0, 1, 2, 1, 0]);
    expect(news(table)).not.toContain('Settled.');
  });
});

describe('a mystery’s page', () => {
  const open = () => { openPage('', 'A page', '<p>Paper</p>'); return dialog; };
  const at = (x: number, y: number, target: unknown = dialog) => ({ clientX: x, clientY: y, target });
  const elsewhere = { closest: () => null };

  it('stays open for a press on its own blank paper, or for a drag that ends on it or off it', () => {
    const page = open();
    page.tell('pointerdown', at(300, 200));
    page.tell('click', at(300, 200));
    expect(page.open).toBe(true);
    page.tell('pointerdown', at(300, 200, elsewhere));
    page.tell('click', at(104, 200));
    expect(page.open).toBe(true);
    page.tell('pointerdown', at(300, 200, elsewhere));
    page.tell('click', at(40, 200));
    expect(page.open).toBe(true);
    page.tell('pointerdown', at(40, 200));
    page.tell('click', at(300, 200));
    expect(page.open).toBe(true);
  });

  it('closes for a press outside it, and for its own key by the keyboard', () => {
    const page = open();
    page.tell('pointerdown', at(40, 200));
    page.tell('click', at(41, 201));
    expect(page.open).toBe(false);
    const again = open();
    again.tell('click', at(0, 0, { closest: (selector: string) => (selector === '[data-close]' ? {} : null) }));
    expect(again.open).toBe(false);
  });
});

describe('the examination table, by keyboard', () => {
  it('keeps the chosen paper while the focus passes over the others, and moves the paper the focus is on', () => {
    atTheQuarrel();
    settleQuarrel([], { exchange: true, restoration: true });
    writeLine('Both.');
    bindPages('');
    showExamination(quiet);
    const cloth = dialog.querySelector('.exam-cloth') as Host;
    const paper = (id: string) => { const el = cloth.querySelector(`[data-piece="${id}"]`) as Host; el.dataset.piece = id; return el; };
    const chosen = () => ['tag', 'figure', 'tenth', 'copyists'].filter((id) => paper(id).getAttribute('aria-pressed') === 'true');
    const keys = dialog.querySelector('.bell-keys[role=group]') as Host;
    const flip = () => keys.tell('click', { target: { closest: () => ({ dataset: { do: 'flip' } }) } });
    cloth.tell('click', { target: paper('figure') });
    expect(chosen()).toEqual(['figure']);
    for (const id of ['tenth', 'copyists']) cloth.tell('focusin', { target: paper(id) });
    expect(chosen()).toEqual(['figure']);
    flip();
    expect(paper('figure').getAttribute('aria-label')).toContain('back');
    expect(paper('copyists').getAttribute('aria-label')).toContain('front');
    const [was, still] = [paper('tenth').style.left, paper('figure').style.left];
    cloth.tell('keydown', { key: 'ArrowRight', preventDefault: quiet, target: paper('tenth') });
    expect(chosen()).toEqual(['tenth']);
    expect(paper('tenth').style.left).not.toBe(was);
    expect(paper('figure').style.left).toBe(still);
  });
});

describe('the leaves', () => {
  it('open at the top, though the focus is on the key at the foot', async () => {
    for (const id of ['ending-9', 'ending-18', 'figure'] as const) {
      showLeaves([id]);
      expect([dialog.open, dialog.scrollTop], id).toEqual([true, 0]);
    }
    vi.stubGlobal('fetch', () => Promise.resolve({ ok: false }));
    await showCredits();
    expect([dialog.open, dialog.scrollTop]).toEqual([true, 0]);
  });

  it('are owed until they are shown, through a reload and whatever becomes of the Attempt', () => {
    oweLeaf('figure');
    oweLeaf('figure');
    oweLeaf('black-sun');
    resetSecrets();
    expect(owedLeaves()).toEqual(['black-sun', 'figure']);
    showLeaves(owedLeaves());
    expect(dialog.innerHTML).toContain('The dark page');
    // Closed on the first: the one behind it has not been seen.
    resetSecrets();
    expect(owedLeaves()).toEqual(['figure']);
    showLeaves(owedLeaves());
    expect(dialog.innerHTML).toContain('The empty figure');
    expect(owedLeaves()).toEqual([]);
    resetSecrets();
    expect(owedLeaves()).toEqual([]);
  });

  it('are not made up from a file that makes no sense, and are held in memory when none can be kept', () => {
    for (const saved of ['{', '7', '{"figure":true}', '["ending-9","names",3]']) {
      store.set('ninefold-owed-leaves-v1', saved);
      resetSecrets();
      expect(owedLeaves(), saved).toEqual([]);
    }
    vi.stubGlobal('localStorage', { getItem() { throw new Error('refused'); }, setItem() { throw new Error('refused'); }, removeItem() { throw new Error('refused'); } });
    resetSecrets();
    oweLeaf('signed');
    expect(owedLeaves()).toEqual(['signed']);
    showLeaves(['signed']);
    expect(owedLeaves()).toEqual([]);
  });

  it('are written down by the game wherever something is found', () => {
    const main = source('src/main.ts');
    for (const id of ["playlog.freshLeaf = 'signed'", "'black-sun'", "playlog.freshLeaf = 'figure'"]) expect(main).toContain(`oweLeaf(${id})`);
    expect(main).toContain('showLeaves([...owedLeaves(), ');
  });
});

describe('the study’s strip and its keys', () => {
  it('counts a new star as seen only once the strip has said so', () => {
    const toys = source('src/study-toys.ts');
    expect(toys).toContain('if (news?.textContent === skyNews()) seeStars();');
    expect(toys.match(/seeStars\(\)/g)).toHaveLength(1);
  });

  it('is out of the way of the keys, and lets the board under it be touched', () => {
    const css = source('src/bell.css');
    expect(/\n\.study-news \{[^}]*pointer-events: none;/.test(css)).toBe(true);
    expect(css).toMatch(/\.screen\.study \.study-hands:focus-within ~ \.study-foot \.study-news \{ position: fixed; [^}]*bottom: auto; top: 14px; z-index: 7; \}/);
    const title = source('src/view.ts');
    expect(title.indexOf('${studyHands(studyLayout())}')).toBeLessThan(title.indexOf('<p class="study-news'));
  });

  it('finds every key of the bar again after it is drawn afresh', () => {
    store.set('ninefold-fourth-bell-v1', JSON.stringify({ turned: true, rung: true, open: true, visits: 2 }));
    store.set('ninefold-sleeping-automaton-v1', JSON.stringify({ looks: 2 }));
    store.set('ninefold-tenth-ink-v1', JSON.stringify({ beyond: true, marks: ['codex', 'window', 'portrait'], proof: true }));
    resetBell();
    resetAutomaton();
    resetTenthInk();
    noteStars(FORMATION_IDS);
    seeStars();
    pressMark(MARKS.a[0]);
    pressMark(MARKS.a[1]);
    const known = /const key = inside \? \[([^\]]+)\]/.exec(source('src/study-toys.ts'))![1].match(/[\w-]+/g)!;
    const keys = [...studyHands([[0, 'red']]).matchAll(/<(?:button|select)[^>]*?(data-[\w-]+)/g)].map(([, name]) => name);
    expect(keys).toEqual(expect.arrayContaining(['data-hand-bell', 'data-hand-quill', 'data-hand-portrait', 'data-act', 'data-reach-for']));
    expect(keys.filter((name) => !known.includes(name))).toEqual([]);
    // The panel's key gives way to the stair's when the door opens.
    expect(source('src/study-toys.ts')).toContain("(same || screen.querySelector<HTMLElement>('.study-hands button'))?.focus({ preventScroll: true });");
  });
});

describe('smaller things', () => {
  it('draws the cabinet again when the chosen board has no slot in it, before anything is taken as unchanged', () => {
    const view = source('src/view.ts');
    const update = view.slice(view.indexOf('function updateCabinet('), view.indexOf('/** The bag is tipped out'));
    expect(update).toContain('if (!screen.querySelector(slot) && cabinetIds().boards.includes(next.choice.board)) {');
    expect(update.indexOf('cabinetMarkup(next)')).toBeGreaterThan(0);
    expect(update.indexOf('cabinetMarkup(next)')).toBeLessThan(update.indexOf('if (key === cabinetKey) return;'));
    expect(update).toContain('screen.querySelector<HTMLElement>(slot)?.focus({ preventScroll: true });');
    expect(source('src/style.css')).toContain('.cabinet.steady { animation: none; }');
  });

  it('puts the focus back on the mark in the margin, and not on a stone’s drawing', () => {
    const reader = source('src/reader.ts');
    expect(reader).toContain("render('button.f-mark')");
    expect(reader).not.toContain("render('[data-mark]')");
  });

  it('gives each line of the sky its own figure, inside the five notes the table’s music leaves free', () => {
    expect(CHIMES[0]).toEqual([69, 74, 78]);
    expect(new Set(CHIMES.map(String)).size).toBe(4);
    // D E F# A B.
    for (const note of CHIMES.flat()) expect([2, 4, 6, 9, 11]).toContain(note % 12);
    expect(source('src/audio.ts')).toContain('(CHIMES[step] ?? CHIMES[0]).forEach(');
  });

  it('plays the study’s piece in the room under it', () => {
    const main = source('src/main.ts');
    const scene = main.slice(main.indexOf('function musicScene()'));
    expect(scene.slice(0, scene.indexOf("return 'study';"))).toContain("case 'downstairs':");
  });
});
