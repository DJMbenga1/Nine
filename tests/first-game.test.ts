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
const S = await import('../src/lastSchool');
const { studyHands } = await import('../src/bellView');
const { studyLayout, hisStone, moveStudyStone, resetStudy } = await import('../src/study-toys');
const { STUDY_STONES, standingMills } = await import('../src/art/study');

const KEY = 'ninefold-first-game-v1';
const LINES = ['h0>0 h0>1 h0>2 h0>4 h0>6 h0>5 h0>3 h0>7', '18>19 19>20 11>12 13>5 21>13 13>21 21>13', 'h3>3 h1>16 h1>22 7>9 h0>10 3>2',
  'h0>11 h3>19 h0>10 h0>8 h0>12 11>12 12>11', 'h6>17 h0>16 h0>18 h0>21 h0>20 h0>22 h0>19 h0>23 17>24', 'h0>14 0>7 h2>15 h2>4 13>5 h0>6 h0>6',
  'h0>11 20>19 19>27 27>19 h0>15 h0>0', 'h0>8 h0>15 h0>10 h0>11 5>13 8>9 9>8', 'h1>3 h1>7 h1>11 h1>13 h1>1 13>5 h0>17 1>9 h0>1']
  .map((words) => words.split(' ').map((word) => {
    const [from, to] = word.split('>');
    return from[0] === 'h' ? { place: Number(from.slice(1)), to: Number(to) } : { from: Number(from), to: Number(to) };
  }));
const lamps = (lit: number) => {
  kept.set('ninefold-last-school-v1', JSON.stringify({ lifted: true, aligned: true, written: true, open: true, fires: LINES.slice(0, lit) }));
  S.resetSchool();
};

beforeEach(() => { kept.clear(); F.resetFirstGame(); S.resetSchool(); resetStudy(); });

describe('his green stone', () => {
  it('is not on the board until the last lamp is lit', () => {
    for (const lit of [0, 8]) {
      if (lit) lamps(lit);
      expect(studyLayout()).toEqual([...STUDY_STONES]);
      expect(hisStone()).toBeNull();
      expect(studyHands(studyLayout())).not.toContain('first-game');
      expect(F.firstGameNews()).toBe('');
      expect(F.sitDown()).toBe(false);
    }
    lamps(9);
    const stones = studyLayout();
    expect(stones).toHaveLength(STUDY_STONES.length + 1);
    expect(new Map(stones).get(hisStone()!)).toBe('green');
    expect(new Map(STUDY_STONES).has(hisStone()!)).toBe(false);
    expect(standingMills(stones)).toEqual(standingMills(STUDY_STONES));
    expect(studyHands(stones)).toContain('data-act="first-game"');
    expect(F.firstGameNews()).toContain('green stone');
    expect(F.sitDown()).toBe(true);
    F.resetFirstGame();
    expect(F.firstGameNews()).toBe('');
    expect(studyLayout()).toHaveLength(stones.length);
  });

  it('is the same stone wherever it is moved', () => {
    lamps(9);
    studyLayout();
    moveStudyStone(hisStone()!, 23);
    expect(hisStone()).toBe(23);
    moveStudyStone(0, 3);
    expect(hisStone()).toBe(23);
  });
});

describe('five wins in a row', () => {
  const win = (times: number) => Array.from({ length: times }, () => F.countGame(0));

  it('unlock the final secret, for good', () => {
    expect(win(4).map(Boolean)).toEqual([false, false, true, true]);
    F.resetFirstGame();
    expect(F.secretUnlocked()).toBe(false);
    expect(win(1)[0]).toContain('Five in a row');
    expect(F.secretUnlocked()).toBe(true);
    F.countGame(1);
    F.resetFirstGame();
    expect(F.secretUnlocked()).toBe(true);
    expect(win(5).join('')).toBe('');
  });

  it('are begun again by a loss, and not by a draw', () => {
    win(4);
    F.countGame(1);
    win(4);
    expect(F.secretUnlocked()).toBe(false);
    F.countGame(-1);
    expect(F.secretUnlocked()).toBe(false);
    win(1);
    expect(F.secretUnlocked()).toBe(true);
  });
});

describe('what is kept', () => {
  it('holds the table and the tally', () => {
    expect(F.tally()).toBe('');
    F.keepTable('{"moves":[]}');
    for (const winner of [1, -1, 0, 0]) F.countGame(winner);
    F.resetFirstGame();
    expect(F.firstGame()).toMatchObject({ won: 2, lost: 1, drawn: 1, streak: 2, table: '{"moves":[]}' });
    expect(F.tally()).toBe('You 2, the Shopkeeper 1, drawn 1. You have won 2 in a row.');
  });

  it('survives a damaged save, and one from when Attempts were counted', () => {
    for (const bad of [7, null, [], 'x', { won: 'a', streak: 5, table: 5 }, { row: 5, offered: true }]) {
      kept.set(KEY, JSON.stringify(bad));
      F.resetFirstGame();
      expect(F.firstGame()).toEqual({ played: false, won: 0, lost: 0, drawn: 0, streak: 0, secret: false, told: false, laid: false, table: null });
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
