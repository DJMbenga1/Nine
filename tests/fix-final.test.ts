import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { GameState } from '../src/game/types';

const kept = new Map<string, string>();
let refuses = false;
vi.stubGlobal('localStorage', {
  getItem: (key: string) => kept.get(key) ?? null,
  setItem: (key: string, value: string) => { if (refuses) throw new Error('full'); kept.set(key, value); },
  removeItem: (key: string) => kept.delete(key),
});

const { readFileSync } = await import('node:fs' as string);
const read = (path: string): string => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

/** The stores as one tab holds them: a set of modules of its own, over the storage every tab shares. */
async function openTab() {
  vi.resetModules();
  const [profile, themes, degrees, secrets, copies, book, finale] = await Promise.all([
    import('../src/profile'), import('../src/themes'), import('../src/degrees'), import('../src/secrets'),
    import('../src/copies'), import('../src/keeperBook'), import('../src/finale'),
  ]);
  return { profile, themes, degrees, secrets, copies, book, finale };
}
const file = () => JSON.parse(kept.get('ninefold-profile') ?? 'null');
const greater = { overcome: [3, 6], round: 6, phase: 'shop' };
const ended = (phase: 'victory' | 'defeat') => ({ phase, round: 9, endless: false }) as GameState;

beforeEach(() => { kept.clear(); refuses = false; });

describe('a write that storage refused', () => {
  it('stores a whole set of medals in one write, preserving anything another tab just earned', async () => {
    const { profile } = await openTab();
    const ladder = profile.loadLadder(true, { wins: 0, losses: 0, marks: [] });
    profile.giveFind(ladder, 'relics:sundial');
    profile.giveFind(ladder, 'relics:the-pontifex');
    const other = await openTab();
    other.profile.saveProfile({ rooms: ['orrery'], unseen: ['room:orrery'] });
    const write = vi.spyOn(localStorage, 'setItem');
    try {
      profile.markSeen(ladder, ...ladder.unseen);
      expect(write.mock.calls.filter(([key]) => key === 'ninefold-profile')).toHaveLength(1);
      expect(file().unseen).toEqual(['room:orrery']);
      expect(ladder.unseen.size).toBe(0);
    } finally { write.mockRestore(); }
  });

  it('is made good by the next, whatever it was for', async () => {
    const { profile, themes, degrees, secrets } = await openTab();
    const ladder = profile.loadLadder(true, { wins: 0, losses: 0, marks: [] });
    refuses = true;
    expect(themes.noteRooms(themes.loadEarned(), greater)).toEqual(['orrery']);
    const marks = degrees.loadDegrees(false);
    degrees.keepNinth(marks, 'classic', 'astrolabe', 0);
    expect(degrees.saveDegrees(marks)).toBe(false);
    secrets.noteSecrets('figure');
    profile.giveFind(ladder, 'relics:sundial');
    profile.markSeen(ladder, 'relics:sundial');
    refuses = false;
    profile.giveFind(ladder, 'relics:the-pontifex');
    expect(file()).toMatchObject({
      rooms: ['orrery'], marks: { 'classic/astrolabe': 0 }, secrets: ['figure'], finds: ['relics:sundial', 'relics:the-pontifex'],
    });
    expect([...file().unseen].sort()).toEqual(['relics:the-pontifex', 'room:orrery']);
  });

  it('is not lost to what another tab writes', async () => {
    const [here, there] = [await openTab(), await openTab()];
    refuses = true;
    here.secrets.noteSecrets('figure');
    here.secrets.oweLeaf('figure');
    refuses = false;
    there.secrets.noteSecrets('kept:6');
    here.copies.forget('ninefold-profile');
    expect([...here.secrets.secrets()].sort()).toEqual(['figure', 'kept:6']);
    expect(here.secrets.owedLeaves()).toEqual(['figure']);
    here.copies.forget();
    expect(here.secrets.owedLeaves()).toEqual(['figure']);
  });
});

describe('what storage refused, when no other write is to come', () => {
  it('is tried again as an Attempt ends or begins', async () => {
    const { profile, secrets } = await openTab();
    refuses = true;
    secrets.noteSecrets('figure');
    profile.retryProfile();
    refuses = false;
    expect(file()).toBeNull();
    profile.retryProfile();
    expect(file().secrets).toEqual(['figure']);
    const main = read('src/main.ts');
    expect(main.match(/retryProfile\(\);\s*catchUp\(\);/g)).toHaveLength(2);
  });

  it('keeps a leaf owed though another tab writes that it owes one too', async () => {
    const [here, there] = [await openTab(), await openTab()];
    refuses = true;
    here.secrets.oweLeaf('figure');
    refuses = false;
    there.secrets.oweLeaf('signed');
    expect(here.secrets.owedLeaves()).toEqual(['signed', 'figure']);
    here.secrets.leafShown('figure');
    there.secrets.leafShown('signed');
    expect(here.secrets.owedLeaves()).toEqual([]);
  });
});

describe('a room not yet announced', () => {
  it('is still announced when a save from before the list held it', async () => {
    // As it was then: the room is in the file as earned, and only the Attempt says it has not been announced.
    kept.set('ninefold-profile', JSON.stringify({ version: 3, deeds: [], finds: [], unseen: [], marks: {}, rooms: ['orrery'] }));
    const { profile, themes } = await openTab();
    const ladder = profile.loadLadder(true, { wins: 0, losses: 0, marks: [] });
    profile.oweRooms(ladder, ['orrery']);
    profile.syncLadder(ladder);
    expect(themes.roomsIn(ladder.unseen)).toEqual(['orrery']);
    expect(file().unseen).toEqual(['room:orrery']);
    profile.markSeen(ladder, 'room:orrery');
    expect(file()).toMatchObject({ rooms: ['orrery'], unseen: [] });
  });

  it('waits in the profile, on the ladder or off it, until it is', async () => {
    for (const on of [true, false]) {
      kept.clear();
      const first = await openTab();
      first.themes.noteRooms(first.themes.loadEarned(), greater);
      // The page is closed during the film, or the Attempt is given up.
      const { profile, themes, finale } = await openTab();
      const ladder = profile.loadLadder(on, { wins: 0, losses: 0, marks: [] });
      expect(themes.roomsIn(ladder.unseen)).toEqual(['orrery']);
      expect(finale.ladderFinale([...ladder.unseen], themes.roomsIn(ladder.unseen))!.prizes.map(({ title }) => title)).toEqual(['The Orrery']);
      profile.markSeen(ladder, 'room:orrery');
      expect(file()).toMatchObject({ rooms: ['orrery'], unseen: [] });
      profile.saveProfile({ rooms: ['orrery'], unseen: ['room:orrery'] });
      expect(file().unseen).toEqual([]);
    }
  });

  it('is not announced again in another tab', async () => {
    const [here, there] = [await openTab(), await openTab()];
    here.themes.noteRooms(here.themes.loadEarned(), greater);
    const book = { wins: 0, losses: 0, marks: [] };
    const [one, two] = [here.profile.loadLadder(true, book), there.profile.loadLadder(true, book)];
    there.profile.markSeen(two, 'room:orrery');
    here.profile.syncLadder(one);
    expect(here.themes.roomsIn(one.unseen)).toEqual([]);
  });

  it('is given its medal at the next Attempt, and spoken of only while it waits', () => {
    const main = read('src/main.ts');
    expect(main).toContain('ladderFinale([...ladder.unseen], roomsIn(ladder.unseen)) : undefined');
    expect(main).toMatch(/if \(freshRoom && ladder\.unseen\.has\(roomKey\(freshRoom\)\)\) \{\s*markSeen\(ladder, roomKey\(freshRoom\)\);/);
  });
});

describe('two tabs at the end of an Attempt', () => {
  it('shows a victory’s medals without those another tab has shown', async () => {
    const { finale } = await openTab();
    const game = { boardId: 'classic', instrumentId: 'astrolabe', degree: 0 } as const;
    const won = finale.finaleFor(game, 1, ['orrery'], true, 1, ['ninth', 'relics:sundial']);
    const kinds = (unseen: string[]) => finale.stillUnseen(won, new Set(unseen)).prizes.map(({ kind }) => kind);
    expect(kinds(['room:orrery', 'ninth', 'relics:sundial'])).toEqual(['room', 'found', 'opened', 'page', 'mastery', 'degree']);
    expect(kinds(['relics:sundial'])).toEqual(['found', 'page', 'mastery', 'degree']);
    expect(kinds([])).toEqual(['page', 'mastery', 'degree']);
    const plain = finale.finaleFor(game, 12, ['orrery'], false);
    expect(finale.stillUnseen(plain, new Set()).prizes.map(({ kind }) => kind)).toEqual(['beyond']);
  });

  it('can credit a remaining find Beyond the Ninth once, without counting another result', async () => {
    const { book } = await openTab();
    const original = book.keptBook();
    expect(book.closeBook(original, ended('victory'), 'a')).toBe(true);
    book.saveBook(original);
    const other = await openTab();
    const beyond = { ...ended('defeat'), endless: true, round: 12 };
    const copy = other.book.keptBook();
    expect(other.book.closeBook(copy, beyond, 'a')).toBe(true);
    other.book.saveBook(copy);
    expect(book.closeBook(book.keptBook(), beyond, 'a')).toBe(false);
    expect(book.keptBook()).toMatchObject({ wins: 1, losses: 0, beyond: ['a'] });
  });

  it('enters an Attempt continued in both in the ledger once', async () => {
    const [here, there] = [await openTab(), await openTab()];
    const end = ({ book }: typeof here, phase: 'victory' | 'defeat', attempt?: string) => {
      const ledger = book.keptBook();
      const entered = book.closeBook(ledger, ended(phase), attempt);
      book.saveBook(ledger);
      return entered;
    };
    here.book.keptBook();
    there.book.keptBook();
    expect(end(here, 'victory', 'a')).toBe(true);
    expect(end(there, 'victory', 'a')).toBe(false);
    expect(there.book.keptBook()).toMatchObject({ wins: 1, losses: 0 });
    expect(end(there, 'defeat', 'b')).toBe(true);
    expect(end(here, 'defeat', 'b')).toBe(false);
    expect(here.book.keptBook()).toMatchObject({ wins: 1, losses: 1 });
    // One saved before Attempts were marked still counts.
    expect(end(here, 'defeat')).toBe(true);
    for (let i = 0; i < 20; i++) end(here, 'defeat', `c${i}`);
    expect(here.book.keptBook().entered).toHaveLength(9);
  });
});

describe('the documents', () => {
  it('ask for the Workshop’s rooms what the game asks', () => {
    const style = read('STYLE.md');
    for (const words of ['**The Orrery** (a Greater Omen overcome)', '**The Mechanical Magus** (a Final Omen)', '**The Séance** (a Final Omen at Degree III or higher)', '(Measure XII completed)']) expect(style).toContain(words);
    expect(read('docs/ENGRAVED.md')).not.toContain('is not saved by either edition');
  });
});

describe('the Workshop and the board, where parts lay over each other', () => {
  const plain = (file: string) => read(`src/${file}`).replace(/\/\*[\s\S]*?\*\//g, '');
  const rooms = plain('workshops.css');
  /** One rule's own number of pixels, from its last place in the sheet. */
  const px = (selector: string, property: string) => {
    const body = rooms.slice(rooms.lastIndexOf(`${selector} {`)).split('}')[0];
    return Number(body.match(new RegExp(`[{;]\\s*${property}: (-?[\\d.]+)px`))?.[1]);
  };

  it('Orrery: what is set apart is not under the Measure’s card, the ware’s chart or his words', () => {
    const list = '.den[data-theme="orrery"] .den-bonus';
    const card = '.den[data-theme="orrery"] .omen-notice';
    expect(px(list, 'left')).toBeGreaterThan(px(card, 'left') + px(card, 'width'));
    const speech = '.den[data-theme="orrery"] .speech';
    expect(px(list, 'left')).toBeGreaterThan(px(speech, 'left') + px(speech, 'max-width'));
    expect(px(list, 'left') + px(list, 'width')).toBeLessThan(1440 - 40 - 384);
    // It ends on the rail.
    expect(px(list, 'top') + px(list, 'max-height')).toBeLessThanOrEqual(828);
  });

  it('Grimoire: the purse keeps its place beside the key that buys when there is a key to reserve', () => {
    expect(rooms).toMatch(/\.den\[data-theme="grimoire"\] \.detail-buy \.ware-reserve \{ order: 1; \}/);
  });

  it('Séance: what is set apart ends before the board’s numbers', () => {
    const art = read('src/art/workshops.ts');
    const first = Number(art.match(/<text x="\$\{(\d+) \+ i \* 48\}" y="712"/)?.[1]);
    const rule = Number(art.match(/M(\d+) 728 L\d+ 728/)?.[1]);
    const list = '.den[data-theme="seance"] .den-bonus';
    expect(px(list, 'left') + px(list, 'width')).toBeLessThan(Math.min(first - 10, rule));
  });

  it('Séance on a phone: the notice hides the letters behind it and has no round ends', () => {
    expect(rooms).toMatch(/@media \(max-width: 720\.98px\) \{\s*\.den\[data-theme="seance"\] \.notice-line \{ border-radius: 14px; background-color: var\(--lacquer\); \}/);
  });

  it('narrow rooms: no inner frame across the words, and no round ends on several rows', () => {
    const magus = rooms.match(/@media \(max-width: 1060\.98px\) \{\s*\.den\[data-theme="automaton"\] \.notice-line[\s\S]*?\n {2}\}/)?.[0] ?? '';
    expect(magus).toContain('.ware-detail::after { content: none; }');
    expect(rooms).toMatch(/@media \(max-width: 720\.98px\) \{\s*\.den\[data-theme="orrery"\] \.notice-line \{ border-radius: 14px;/);
  });

  it('small windows: what is set apart comes up clear of the counter', () => {
    expect(plain('style.css')).toMatch(/\.den :is\(\.ware-pick,[^)]*\) \{ scroll-margin-bottom: 84px; \}/);
    expect(plain('engraved/illumination.css')).toMatch(/\.den\.staged:has\(\.den-bonus\) \.trader \{ --trader-h: clamp\(110px,/);
  });

  it('tablet: the folded record hangs under the frame, and two Omens are named on one line', () => {
    expect(plain('engraved/illumination.css')).toMatch(/@media \(min-height: 561px\) \{\s*:root\.edition-engraved \.measure-record\.folded \{ inset: min\(100%,/);
    expect(plain('style.css')).toMatch(/\.board-omen:not\(\[hidden\]\) \{[^}]*max-width: 118%;[^}]*var\(--face\) \* 0\.046/);
  });
});
