import { beforeEach, describe, expect, it, vi } from 'vitest';
import app from '../concepts/the-first-game/source/app.js?raw';
import style from '../concepts/the-first-game/source/style.css?raw';
import page from '../concepts/the-first-game/index.html?raw';

const kept = new Map<string, string>();
vi.stubGlobal('localStorage', {
  getItem: (key: string) => kept.get(key) ?? null,
  setItem: (key: string, value: string) => kept.set(key, value),
  removeItem: (key: string) => kept.delete(key),
});

const F = await import('../src/firstGame');
const { finaleFor, prizeInterval } = await import('../src/finale');
const { rewardsMarkup } = await import('../src/finaleView');
const { studyHands } = await import('../src/bellView');
const { studyLayout, hisStone, moveStudyStone, resetStudy } = await import('../src/study-toys');

const KEY = 'ninefold-first-game-v1';
const save = (value: unknown) => { kept.set(KEY, JSON.stringify(value)); F.resetFirstGame(); };
const at = (round: number, phase = 'playing', endless = false) => ({ round, phase, endless });
const win = (times: number) => Array.from({ length: times }, () => F.countAttempt(true));

beforeEach(() => { kept.clear(); F.resetFirstGame(); });

describe('five in a row', () => {
  it('brings the offer at the fifth win, once, and for good', () => {
    expect(win(4)).toEqual([false, false, false, false]);
    F.resetFirstGame();
    expect(F.isOffered()).toBe(false);
    expect(F.sitDown()).toBe(false);
    expect(win(2)).toEqual([true, false]);
    F.countAttempt(false);
    F.resetFirstGame();
    expect(F.isOffered()).toBe(true);
    expect(win(6)).not.toContain(true);
  });

  it('begins again after a loss', () => {
    win(4);
    F.countAttempt(false);
    expect(win(4)).not.toContain(true);
    expect(win(1)).toEqual([true]);
  });

  it('is broken by giving up an Attempt whose first Measure was won, and by no other', () => {
    win(3);
    for (const free of [null, at(1), at(9, 'victory'), at(12, 'playing', true)]) {
      expect(F.rowWarning(free)).toBe('');
      F.giveUp(free);
      expect(F.firstGame().row).toBe(3);
    }
    expect(F.rowWarning(at(2))).toContain('three wins in a row');
    F.giveUp(at(2, 'shop'));
    expect(F.firstGame().row).toBe(0);
    win(5);
    expect(F.rowWarning(at(5))).toBe('');
  });

  it('is said aloud from the third win, and never again after the offer', () => {
    const lines = Array.from({ length: 7 }, () => { F.countAttempt(true); return F.rowLine(); });
    expect(lines.map(Boolean)).toEqual([false, false, true, true, true, false, false]);
    expect(lines[4]).toContain('green stone');
    F.countAttempt(false);
    win(3);
    expect(F.rowLine()).toBe('');
  });

  it('is shown among the rewards', () => {
    const game = { boardId: 'classic', instrumentId: 'astrolabe', degree: 0 } as const;
    const finale = finaleFor(game, 12, [], false, undefined, [], { says: 'words', offer: true });
    expect(finale.prizes.map(({ kind }) => kind)).toEqual(['offer']);
    expect(prizeInterval(finale.prizes[0])).toBeGreaterThan(2000);
    const page = rewardsMarkup(finale, 'astrolabe', '');
    expect(page).toContain('The First Game');
    expect(page).toContain('words');
    expect(page).not.toMatch(/NaN|undefined/);
  });
});

describe('the green stone', () => {
  it('answers, and has a key, only once he has offered', () => {
    expect(studyLayout().filter(([, color]) => color === 'green').length).toBeGreaterThan(0);
    expect(studyHands(studyLayout())).not.toContain('first-game');
    win(5);
    expect(studyHands(studyLayout())).toContain('data-act="first-game"');
    expect(F.firstGameNews()).toContain('green stone');
    expect(F.sitDown()).toBe(true);
    F.resetFirstGame();
    expect(F.firstGameNews()).toBe('');
    expect(F.isOffered()).toBe(true);
  });
});

describe('which stone is his', () => {
  it('is one green stone, wherever it is moved', () => {
    resetStudy();
    expect(new Map(studyLayout()).get(hisStone())).toBe('green');
    moveStudyStone(hisStone(), 23);
    expect(hisStone()).toBe(23);
    moveStudyStone(0, 3);
    expect(hisStone()).toBe(23);
    resetStudy();
    expect(hisStone()).toBe(14);
  });
});

describe('what is kept', () => {
  it('holds the table and the tally', () => {
    win(5);
    expect(F.tally()).toBe('');
    F.keepTable('{"moves":[]}');
    for (const winner of [0, 1, 1, -1]) F.countGame(winner);
    F.resetFirstGame();
    expect(F.firstGame()).toMatchObject({ won: 1, lost: 2, drawn: 1, table: '{"moves":[]}' });
    expect(F.tally()).toBe('You 1, the Shopkeeper 2, drawn 1.');
  });

  it('survives a damaged save', () => {
    for (const bad of [7, null, [], 'x', { row: -1, won: 'a', played: true, table: 5 }]) {
      save(bad);
      expect(F.firstGame()).toEqual({ row: 0, offered: false, played: false, won: 0, lost: 0, drawn: 0, table: null });
    }
  });
});

describe('the page it is played on', () => {
  it('is built from its source, and asks the room for its saves', () => {
    // Run npm run build in concepts/the-first-game when this fails.
    for (const source of [app, style]) expect(page.includes(source)).toBe(true);
    for (const part of ['host.save(', 'host.leave(', 'host?.over(', 'host.volume(', 'host.toggleSound(', 'host.still(']) expect(app).toContain(part);
  });
});
