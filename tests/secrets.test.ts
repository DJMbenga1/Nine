import { account, halfKey, paidKey, pressKey } from '../src/game/receipts';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { nineLamp } from '../src/art/secretArt';
import { catalog } from '../src/folios';
import { createRun, debugLayout, forceChallenge, placeStone, setTarget } from '../src/game/game';
import { OMEN_IDS } from '../src/game/omens';
import { FINDS, deedsIn } from '../src/game/unlocks';
import { emptyBook } from '../src/keeperBook';
import { giveFind, loadLadder, loadProfile, opened, saveProfile } from '../src/profile';
import { SLIPS, answerTo, bareMill, endingsFor, heard, nextSlip, noteOmens, noteProgress, noteSecrets, resetSecrets, secrets } from '../src/secrets';
import { earnedIds } from '../src/achievements';
import { forget } from '../src/copies';
import { bellFinds, goDown } from '../src/fourthBell';
import type { GameState } from '../src/game/types';

const store = new Map<string, string>();
beforeEach(() => {
  store.clear();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => { store.set(key, value); },
    removeItem: (key: string) => { store.delete(key); },
  });
  resetSecrets();
});
const leaf = (name: string) => catalog([]).leaves.entries.find((entry) => entry.name === name)!;

describe('the names', () => {
  it('come one at a time, and only his own is the answer', () => {
    for (const slip of SLIPS) {
      expect(answerTo('ninth')).toBe(false);
      expect(nextSlip()).toBe(slip);
      noteSecrets(`name:${slip.id}`);
    }
    expect(nextSlip()).toBeUndefined();
    resetSecrets();
    expect(heard()).toHaveLength(SLIPS.length);
    for (const { id } of SLIPS) expect(answerTo(id)).toBe(id === 'ninth');
    expect(secrets().has('named')).toBe(true);
  });

  it('give The Shopkeeper’s Ledger, which nothing else does', () => {
    const ladder = loadLadder(true, { ...emptyBook(), wins: 99, losses: 99 });
    expect(ladder.finds.size).toBe(FINDS.length - 1);
    expect(opened(ladder)!.pool.relics).not.toContain('shopkeepers-ledger');
    giveFind(ladder, 'relics:shopkeepers-ledger');
    giveFind(ladder, 'relics:shopkeepers-ledger');
    expect(opened(ladder)!.pool.relics).toContain('shopkeepers-ledger');
    expect([...loadLadder(true, emptyBook()).unseen]).toEqual(['relics:shopkeepers-ledger']);
  });
});

describe('the ninth night', () => {
  it('wants a loss at IX with nine stones standing', () => {
    const { bag, hand } = createRun(1);
    const stones = [...bag, ...hand];
    const at = (count: number, change: Partial<GameState> = {}) => deedsIn({
      phase: 'defeat', round: 9, endless: false, board: Array.from({ length: 24 }, (_, i) => (i < count ? stones[i] : null)), ...change,
    });
    expect(at(9)).toContain('black-sun');
    for (const other of [at(8), at(10), at(9, { round: 8 }), at(9, { phase: 'victory' }), at(9, { endless: true })]) expect(other).not.toContain('black-sun');
    const ghost = Array.from({ length: 24 }, (_, i) => (i < 10 ? { ...stones[i], spectral: i === 9 } : null));
    expect(at(9, { board: ghost })).toContain('black-sun');
    expect(leaf('The dark page').rule).toContain('inked');
    saveProfile({ deeds: ['black-sun'] });
    expect(leaf('The dark page').rule).toContain('cracked');
  });
});

describe('a secret', () => {
  it('is new once, whichever tab found it', () => {
    expect(secrets().size).toBe(0);
    saveProfile({ secrets: ['figure'] });
    expect(noteSecrets('figure')).toBe(false);
    expect(noteSecrets('figure', 'signed')).toBe(true);
    expect(loadProfile().secrets).toEqual(['figure', 'signed']);
  });

  it('is read again when another tab has written its file', () => {
    expect(bellFinds().open).toBe(false);
    store.set('ninefold-fourth-bell-v1', '{"turned":true,"rung":true,"open":true,"visits":2}');
    forget('ninefold-fourth-bell-v1');
    goDown();
    expect(JSON.parse(store.get('ninefold-fourth-bell-v1')!)).toMatchObject({ open: true, visits: 3 });
  });
});

describe('Steam’s first achievements', () => {
  it('still ask what they say, now that the rooms and the ladder ask more', () => {
    const at = (round: number, phase: GameState['phase'], overcome: number[]) => {
      noteProgress({ round, phase, challenge: { overcome } });
      return earnedIds(loadProfile());
    };
    expect(at(3, 'shop', [3])).toEqual(['LESSER_OMEN']);
    expect(at(6, 'shop', [3, 6])).toEqual(['MEASURE_VI', 'LESSER_OMEN', 'GREATER_OMEN']);
    expect(at(10, 'playing', [])).not.toContain('BEYOND');
    expect(at(10, 'shop', [])).toContain('BEYOND');
  });
});

describe('the empty figure', () => {
  it('sits only for bare stones on bare points', () => {
    const ready = debugLayout(createRun(3, { challenges: false, keepsakes: false }), 'simple');
    const result = placeStone(ready, 0, 2);
    const { board } = result.snapshot!;
    const { engravings } = result.state;
    expect(result.score!.mills.length).toBeGreaterThan(0);
    const cut = engravings.map((marks, i) => (i === 2 ? ['royal' as const] : marks));
    const inscribed = board.map((stone, i) => (stone && i === 2 ? { ...stone, type: 'ruby' as const, enhancements: ['ruby' as const] } : stone));
    const bare = board.map((stone) => stone && { ...stone, type: 'ordinary' as const, enhancements: [] });
    const clear = engravings.map(() => []);
    expect(bareMill(result.score, bare, clear)).toBe(true);
    expect(bareMill(result.score, bare, cut)).toBe(false);
    expect(bareMill(result.score, inscribed, clear)).toBe(false);
    expect(bareMill(undefined, bare, clear)).toBe(false);
  });
});

describe('the unsigned page', () => {
  it('counts an Omen once it is overcome, and is signed at the last', () => {
    for (const [i, id] of OMEN_IDS.entries()) {
      const playing = forceChallenge({ ...createRun(5), round: 3 }, { omens: [id] });
      expect(noteOmens(playing)).toBe(false);
      const kept = setTarget(playing, 0);
      expect(kept.phase).toBe('shop');
      expect(noteOmens(kept)).toBe(i === OMEN_IDS.length - 1);
      expect(noteOmens(kept)).toBe(false);
      if (i === 0) expect(leaf('The unsigned page').rule).toContain(`1 of ${OMEN_IDS.length}`);
    }
    expect(loadProfile().secrets).toContain('signed');
    expect(leaf('The unsigned page').rule).toContain('yours');
  });
});

describe('the nine fires', () => {
  it('light by Degree, with an ending at IX and at XVIII, each once', () => {
    const lit = (degree: number) => nineLamp(degree).split('wick-flame').length - 1;
    expect([0, 4, 9, 18].map(lit)).toEqual([0, 4, 9, 9]);
    expect(endingsFor(8)).toEqual([]);
    expect(endingsFor(9)).toEqual(['ending-9']);
    noteSecrets('ending-9');
    expect(endingsFor(12)).toEqual([]);
    expect(endingsFor(18)).toEqual(['ending-18']);
    expect(endingsFor(18, true)).toHaveLength(2);
    expect(leaf('The lamp on the counter').act).toBeUndefined();
    saveProfile({ marks: { 'classic/prism': 12 } });
    expect(leaf('The lamp on the counter')).toMatchObject({ act: { act: 'ending-9' } });
  });
});

it('keeps torn receipts across Attempts and prints the hidden board only after the punch opens', () => {
  const pages = () => catalog([]).depths.entries.map(entry => entry.name);
  expect(pages()).not.toContain('The Counter');
  expect(noteSecrets(halfKey('garden'))).toBe(true);
  expect(noteSecrets(halfKey('garden'))).toBe(false);
  resetSecrets();
  expect(account(secrets())).toMatchObject({ halves:1, pairs:0 });
  noteSecrets(halfKey('flood'));
  resetSecrets();
  expect(account(secrets())).toMatchObject({ pairs:1, pocket:1 });
  expect(pages()).not.toContain('The Counter');
  noteSecrets(pressKey,paidKey);
  resetSecrets();
  expect(pages()).toContain('The Counter');
  expect(account(secrets())).toMatchObject({ paid:true, pressed:true, halves:2 });
});
