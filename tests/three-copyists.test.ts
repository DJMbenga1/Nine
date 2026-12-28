import { beforeEach, describe, expect, it, vi } from 'vitest';
import { HANDS, MARKS, PAGES, PROPOSITIONS, QUARREL, agree, allSettled, bindPages, canLay, copyFinds, dipQuill, halfTurn, layPages, pressMark, readHand, resetCopyists, settleDispute, settleQuarrel, wordsEarned, writeLast, writeLine, writeNote } from '../src/copyists';
import { DISPUTES } from '../src/game/disputeList';
import { playOut, playStep, reach, setOut, type Play } from '../src/game/disputes';
import { answerWords, handPages, momentsOf, plain } from '../src/copyistView';
import { quillDrop } from '../src/art/copywork';
import { pieces, quillButton, studyHands } from '../src/bellView';
import { BEST_KEPT, bestActions, noteAction, resetBest } from '../src/bestActions';
import { catalog, entryKey } from '../src/folios';
import { FORMATION_IDS } from '../src/game/defs';
import { createRun, placeStone } from '../src/game/game';
import { openedBy } from '../src/game/unlocks';
import { reckon, type Reckoned } from '../src/reckoning';
import { stone } from './helpers';

const store = new Map<string, string>();
beforeEach(() => {
  store.clear();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => { store.set(key, value); },
    removeItem: (key: string) => { store.delete(key); },
  });
  resetCopyists();
  resetBest();
});

/** `h0@2` places the first stone of the hand; `1>9` slides. */
const line = (words: string): Play[] => words.split(' ').map((word) => {
  const [, hand, to, from, over] = word.match(/^(?:h(\d)@(\d+)|(\d+)>(\d+))$/)!;
  return hand !== undefined ? { place: +hand, to: +to } : { from: +from, to: +over };
});

/** One answer to each problem, found by trying every line of play. */
const ANSWERS: Record<string, string> = {
  a1: 'h0@10 1>9', a2: 'h0@18 h0@9', a3: '8>15 16>8 8>0', a4: '17>9 1>0 9>1', a5: '15>14 5>6 14>13 13>5', a6: '3>2 4>3 h0@4',
  a7: '1>9 9>1 2>3 3>2', a8: '17>24 9>17 11>19', a9: '8>9 5>6 15>7',
  b1: 'h0@2 16>17', b2: '4>5 5>4 3>2', b3: '10>9 9>8', b4: '17>9 9>1', b5: 'h0@2 2>3 3>4', b6: 'h1@1 1>2 h0@1', b7: 'h0@6 h0@2', b8: 'h0@7 h0@10 5>6', b9: 'h0@1 h0@2 h0@17',
  c1: 'h0@2 1>9 9>1', c2: 'h0@2 2>3 h0@2 1>9 9>1', c3: 'h0@2 1>9 9>1 h0@9', c4: '1>9 9>1 h0@2 1>9', c5: 'h0@2 h0@17 2>3 3>2 0>7', c6: 'h0@1 0>7 7>0', c7: '9>1 11>10', c8: '1>9 0>7 9>1 7>0',
  c9: '1>9 9>1 1>9 9>1 5>13 1>9',
};

function throughQuarrel() {
  pressMark(MARKS.a[0]);
  pressMark(MARKS.a[1]);
  HANDS.forEach((hand) => { dipQuill(); readHand(hand); });
  layPages({ a: 6, b: 6, c: 6, turned: false });
  settleQuarrel(playOut(QUARREL, line('h0@2 1>9 9>1 1>9'))!.steps);
}

describe('the marks', () => {
  it('leaves nine of each on pages that can always be read', () => {
    const all = HANDS.flatMap((hand) => MARKS[hand]);
    expect(all).toHaveLength(27);
    expect(new Set(all).size).toBe(27);
    for (const book of [catalog([]), catalog([], openedBy(new Set()))]) for (const at of all) {
      const [chapter, name] = [at.slice(0, at.indexOf('/')), at.slice(at.indexOf('/') + 1)];
      const entry = book[chapter].entries.find((one) => one.name === name);
      expect(entry, at).toBeTruthy();
      expect(entry!.secret, at).toBeFalsy();
    }
  });

  it('asks for two different marks of one hand, in any order and after any mistakes', () => {
    expect(dipQuill()).toBeNull();
    expect(pressMark(MARKS.a[0])).toBe('first');
    expect(pressMark(MARKS.a[0])).toBe('same');
    expect(pressMark(MARKS.b[0])).toBe('other');
    expect(copyFinds().matched).toBe(false);
    expect(pressMark(MARKS.b[4])).toBe('match');
    expect([dipQuill(), dipQuill(), dipQuill(), dipQuill(), dipQuill()]).toEqual(['a', 'b', 'c', 'all', 'a']);
  });

  it('gives each ink a shape beside its color, and a key for the keyboard', () => {
    expect(studyHands([])).not.toContain('data-hand-quill');
    expect(quillDrop('all', false)).not.toContain('path');
    const drops = HANDS.map((hand) => quillDrop(hand, false));
    expect(new Set(drops.map((drop) => drop.replace(/#\w+|<title>.*?<\/title>/g, ''))).size).toBe(3);
    pressMark(MARKS.c[0]);
    pressMark(MARKS.c[1]);
    expect(studyHands([])).toContain('Touch the dripping quill');
    expect(quillButton()).toContain('Quill: dripping');
    dipQuill();
    expect(quillButton()).toContain('Quill: brown');
  });
});

describe('the three pages', () => {
  it('keeps every formation, and only the nine', () => {
    expect(PROPOSITIONS.map(({ n }) => n)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(new Set([...PROPOSITIONS.map(({ name }) => name), 'restoration'])).toEqual(new Set(FORMATION_IDS));
    for (const hand of HANDS) expect([...PAGES[hand]].sort()).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
  });

  it('agrees for nine triples out of 729, turning only the page that was drawn upside down', () => {
    const found: string[] = [];
    for (const turned of [false, true]) for (const a of PAGES.a) for (const b of PAGES.b) for (const c of PAGES.c) {
      if (agree({ a, b, c, turned })) found.push(`${a}${b}${c}${turned ? ' turned' : ''}`);
    }
    // A full ring is the same either way up.
    expect(found).toEqual(['111', '222', '444', '555', '666', '777', '888', '999', '333 turned', '999 turned'].sort((x, y) => Number(x.includes('t')) - Number(y.includes('t')) || x.localeCompare(y)));
    expect(halfTurn(halfTurn(13))).toBe(13);
  });

  it('names each position as the game would', () => {
    for (const { n, stones, from, to, name } of PROPOSITIONS) {
      const board = Object.fromEntries(Object.entries(stones).filter(([i]) => +i !== to));
      const set = from === null ? { at: board, hand: [stones[to]], actions: 1 } : { at: { ...board, [from]: stones[to] }, actions: 1 };
      // A stone that left a standing mill is shown where it stands now.
      const step = playStep(setOut(set), from === null ? { place: 0, to } : { from, to });
      expect(step?.names, `Prop. ${n}`).toContain(name);
    }
  });

  it('opens only when every hand has been read', () => {
    expect(layPages({ a: 1, b: 1, c: 1, turned: false })).toBeNull();
    HANDS.forEach(readHand);
    expect(canLay()).toBe(true);
    expect(layPages({ a: 1, b: 1, c: 2, turned: false })).toBeNull();
    expect(layPages({ a: 1, b: 1, c: 1, turned: false })?.name).toBe('simple');
    expect(copyFinds().laid).toEqual([1]);
  });

  it('describes every page in words', () => {
    for (const hand of HANDS) expect(handPages(hand).match(/aria-label="[^"]{20,}"/g)).toHaveLength(9);
  });
});

describe('Prop. VI', () => {
  it('earns both words from one picture, and needs both', () => {
    const steps = playOut(QUARREL, line('h0@2 1>9 9>1 1>9'))!.steps;
    expect(wordsEarned(steps.slice(0, 2))).toEqual({ exchange: true, restoration: false });
    expect(wordsEarned(steps)).toEqual({ exchange: true, restoration: true });
    expect(settleQuarrel(steps)).toBe(false);
    throughQuarrel();
    expect(copyFinds().settled).toBe(true);
  });

  it('preserves old Looking Glass notes when Reflection becomes a separate formation term', () => {
    throughQuarrel();
    writeLine('Notes');
    writeNote('terms/Reflection', 'Leave the glass empty.');
    resetCopyists();

    const book = catalog([]);
    const key = (chapter: string, name: string) =>
      entryKey(chapter, book[chapter].entries.find(entry => entry.name === name)!);
    const addresses = book.terms.entries.map(entry => entryKey('terms', entry));
    expect(new Set(addresses).size).toBe(addresses.length);
    const glass = key('terms', 'Looking Glass reflection');
    const term = key('terms', 'Reflection');
    const formation = key('formations', 'Reflection');
    expect(copyFinds().notes[glass]).toBe('Leave the glass empty.');
    expect(copyFinds().notes[term]).toBeUndefined();
    writeNote(term, 'Opposite mills.');
    writeNote(formation, 'One award per pair.');
    resetCopyists();
    expect(copyFinds().notes[glass]).toBe('Leave the glass empty.');
    expect(copyFinds().notes[term]).toBe('Opposite mills.');
    expect(copyFinds().notes[formation]).toBe('One award per pair.');
  });

  it('keeps the line, the cover, the name and the notes, and forgets nothing on reading them back', () => {
    writeLine('too soon');
    expect(copyFinds().line).toBe('');
    throughQuarrel();
    writeLine('  ');
    expect(copyFinds().line).toMatch(/both right/);
    writeLine('It depends <b>when</b> you look.');
    expect(pieces().some(({ id }) => id === 'copyists')).toBe(false);
    bindPages('  A.   Reader ');
    expect(pieces().some(({ id }) => id === 'copyists')).toBe(true);
    writeNote('terms/Mill', 'Three make a statement.');
    writeNote('terms/Line', 'x');
    writeNote('terms/Line', '');
    const before = copyFinds();
    resetCopyists();
    expect(copyFinds()).toEqual(before);
    expect(before).toMatchObject({ bound: true, name: 'A. Reader', ink: 'all', notes: { 'terms/Mill': 'Three make a statement.' } });
    expect(plain(before.line)).not.toContain('<');
  });

  it('survives a damaged record', () => {
    store.set('ninefold-three-copyists-v1', '{"matched":true,"ink":"green","read":7,"laid":"x","notes":[3],"bound":1}');
    expect(copyFinds()).toMatchObject({ matched: true, ink: 'all', read: [], laid: [], bound: false, notes: {} });
    resetCopyists();
    store.set('ninefold-three-copyists-v1', '{{');
    expect(copyFinds().matched).toBe(false);
  });
});

describe('The Book of Disputes', () => {
  it('has twenty-seven problems, nine to a hand, and an answer for each in no more actions than it gives', () => {
    expect(DISPUTES).toHaveLength(27);
    expect(new Set(DISPUTES.map(({ id }) => id)).size).toBe(27);
    expect(new Set(DISPUTES.map(({ name }) => name)).size).toBe(27);
    for (const hand of HANDS) expect(DISPUTES.filter(({ author }) => author === hand)).toHaveLength(9);
    throughQuarrel();
    writeLine('');
    bindPages('');
    for (const dispute of DISPUTES) {
      const plays = line(ANSWERS[dispute.id]);
      expect(settleDispute(dispute, plays), dispute.id).toBe(true);
      expect(plays, dispute.id).toHaveLength(dispute.set.actions);
      // Not settled until its last action.
      for (let i = 1; i < plays.length; i++) expect(settleDispute(dispute, plays.slice(0, i)), `${dispute.id} after ${i}`).toBe(false);
      expect(answerWords(dispute, plays).match(/<li>/g)).toHaveLength(plays.length);
    }
    expect(allSettled()).toBe(true);
    writeLast('One of my own.\n\nBegin with three.');
    const before = copyFinds();
    resetCopyists();
    expect(copyFinds()).toEqual(before);
  });

  it('drops an answer the rules no longer agree with', () => {
    store.set('ninefold-three-copyists-v1', JSON.stringify({ bound: true, disputes: { a1: line('h0@10 1>9'), a2: line('h0@3 h0@4'), a3: [null], a4: 'x', a5: [{ from: 'q', to: {} }] } }));
    expect(Object.keys(copyFinds().disputes)).toEqual(['a1']);
  });

  // The longer problems were searched the same way by hand; these are quick enough to search again here.
  it.each(DISPUTES.filter(({ set }) => set.actions <= 3).map((dispute) => [dispute.name, dispute] as const))('%s cannot be settled an action early', (_, dispute) => {
    const start = setOut(dispute.set);
    let early = 0;
    const search = (steps: NonNullable<ReturnType<typeof playStep>>[], depth: number) => {
      const state = steps.length ? steps[steps.length - 1].result.state : start;
      const plays: Play[] = [
        ...state.hand.flatMap((_, hand) => reach(state, { hand }).map((to) => ({ place: hand, to }))),
        ...state.board.flatMap((stone, from) => (stone ? reach(state, { at: from }).map((to) => ({ from, to })) : [])),
      ];
      for (const play of plays) {
        const step = playStep(state, play);
        if (!step) continue;
        if (dispute.done([...steps, step], start)) early++;
        else if (depth > 1) search([...steps, step], depth - 1);
      }
    };
    if (dispute.set.actions > 1) search([], dispute.set.actions - 1);
    expect(early).toBe(0);
  }, 20_000);

  it('plays in plain words', () => {
    for (const { ask, note, name } of DISPUTES) expect(`${ask} ${note} ${name}`).not.toMatch(/—|\b(activat|held|kept|set aside|complete mill)/i);
  });
});

describe('the best actions', () => {
  function action(base: number): Reckoned {
    const state = createRun(3, { keepsakes: false, challenges: false });
    const hand = stone({ id: 'h', baseValue: base });
    const stones = [0, 1].map((i) => stone({ id: `s${i}`, baseValue: base }));
    const result = placeStone({ ...state, hand: [hand], board: state.board.map((_, i) => stones[i] ?? null) }, 0, 2);
    return { beats: reckon(result), board: result.snapshot!.board, before: '0', after: result.score!.exact, total: result.score!.exact, round: 1, action: 1, motion: result.motion!, mastery: { ...result.state.mastery } };
  }

  it('keeps the nine best of every Attempt, best first, and reads them back exactly', () => {
    for (let i = 1; i <= 12; i++) noteAction(action(i * 10), 'classic');
    expect(bestActions()).toHaveLength(BEST_KEPT);
    expect(noteAction(action(10), 'classic')).toBe(false);
    const totals = bestActions().map(({ total }) => Number(total));
    expect(totals).toEqual([...totals].sort((a, b) => b - a));
    const before = bestActions();
    resetBest();
    expect(bestActions()).toEqual(before);
  });

  it('steps through beats that add up to the action', () => {
    noteAction(action(20), 'classic');
    const [record] = bestActions();
    const moments = momentsOf(record);
    expect(moments.reduce((sum, { points }) => sum + points, 0n)).toBe(BigInt(record.total));
    expect(moments[0].lit).toEqual([0, 1, 2]);
    // A Perfect Ring lights its whole square.
    const { result } = playOut(DISPUTES.find(({ id }) => id === 'a4')!.set, line(ANSWERS.a4))!.steps[2];
    noteAction({ ...record, beats: reckon(result), board: result.snapshot!.board, total: result.score!.exact }, 'classic');
    expect([...momentsOf(bestActions()[0]).find(({ title }) => title === 'Perfect Ring award')!.lit].sort()).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
  });

  it('drops a damaged record and keeps the rest', () => {
    noteAction(action(20), 'classic');
    const saved = JSON.parse(store.get('ninefold-best-actions-v1')!);
    store.set('ninefold-best-actions-v1', JSON.stringify([{ total: '9' }, null, { ...saved[0], boardId: 'nowhere' }, ...saved]));
    resetBest();
    expect(bestActions()).toHaveLength(1);
  });
});
