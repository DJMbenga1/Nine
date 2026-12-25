import { beforeEach, describe, expect, it, vi } from 'vitest';
import { completeMillIds, emptyBoard, boardOf } from '../src/game/board';
import { overcomeCount } from '../src/game/challenge';
import { openTable } from '../src/game/correspondence';
import { RELIC_DEFS } from '../src/game/defs';
import { FIRES } from '../src/game/fires';
import { createRun, endRound, forceChallenge, leaveShop, moveStone, placeStone, previewMove, previewPlace, setTarget } from '../src/game/game';
import type { FormationId, GameState, OmenId, RelicId, Stone } from '../src/game/types';
import { reckon } from '../src/reckoning';
import { NO_CHALLENGE } from '../src/omenview';
import { detailFor, recordMarkup, type Model, type RunStats } from '../src/view';
import { asOrdinary, stone } from './helpers';

const kept = new Map<string, string>();
let refuses = false;
vi.stubGlobal('localStorage', {
  getItem: (key: string) => kept.get(key) ?? null,
  setItem: (key: string, value: string) => { if (refuses) throw new Error('full'); kept.set(key, value); },
  removeItem: (key: string) => kept.delete(key),
});

// The main loop is drawn into a page: what it does there is read from the source.
const { readFileSync } = await import('node:fs' as string);
const read = (path: string): string => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

function table(at: Record<number, Partial<Stone>>, relics: RelicId[], patch: Partial<GameState> = {}): GameState {
  const run = asOrdinary(createRun(7, { challenges: false, keepsakes: false }));
  const board = emptyBoard(boardOf('classic'));
  for (const [pos, extra] of Object.entries(at)) board[+pos] = stone({ id: `b${pos}`, ...extra });
  return {
    ...run, board, hand: [0, 1, 2].map((i) => stone({ id: `h${i}` })), relics, auspices: [], scoredLines: [],
    completedMills: completeMillIds(board, run.engravings, boardOf('classic')), target: 1_000_000, targetExact: '1000000', actions: 12, ...patch,
  };
}

/** The stores as one tab holds them: a set of modules of its own, over the storage every tab shares. */
async function openTab() {
  vi.resetModules();
  const [bell, sky, first, school, brass, copies, other, ink, best, sheets, pair, book, secrets, settings] = await Promise.all([
    import('../src/fourthBell'), import('../src/constellation'), import('../src/firstGame'), import('../src/lastSchool'), import('../src/automaton'),
    import('../src/copyists'), import('../src/practitioner'), import('../src/tenthInk'), import('../src/bestActions'), import('../src/measures'),
    import('../src/pairBook'), import('../src/keeperBook'), import('../src/secrets'), import('../src/settings'),
  ]);
  const tab = { bell, sky, first, school, brass, copies, other, ink, best, sheets, pair, book, secrets, settings };
  /** Everything it holds, read as the game reads it. */
  const look = () => ({
    bell: bell.bellFinds(), sky: sky.skyFinds(), first: first.firstGame(), school: school.schoolFinds(), brass: brass.automatonFinds(), copies: copies.copyFinds(),
    other: other.practitionerFinds(), ink: ink.tenthFinds(), best: best.bestActions(), sheets: sheets.measureSheets(), pencil: pair.pairBest('pencil'), geometer: pair.pairBest('geometer'),
    book: book.keptBook(), owed: secrets.owedLeaves(), secrets: secrets.secrets(), settings: settings.loadSettings(),
  });
  return { ...tab, look };
}
type Tab = Awaited<ReturnType<typeof openTab>>;
type Look = ReturnType<Tab['look']>;

const seed = (key: string, value: unknown) => kept.set(`ninefold-${key}`, JSON.stringify(value));

/** A Measure of three red stones and one mill, noted as the game notes it. */
function playMeasure(tab: Tab, id: number): void {
  let state = { ...table({}, []), seed: id, target: 20, targetExact: '20' };
  for (const pos of [0, 2, 1]) {
    const result = placeStone(state, state.hand.findIndex(({ id: held }) => held.startsWith('h')), pos);
    tab.sheets.noteMeasure(state, result);
    state = result.state as typeof state;
  }
}
function scoring(base: number) {
  const result = placeStone(table({ 0: { baseValue: base }, 1: {} }, []), 0, 2);
  const total = result.score!.exact;
  return { beats: reckon(result), board: result.snapshot!.board, before: '0', after: total, total, round: 1, action: 1, motion: result.motion!, mastery: result.state.mastery };
}
const ended = (phase: 'victory' | 'defeat') => ({ phase, round: 9, endless: false }) as GameState;
const FIRST_FIRE = 'h0>0 h0>1 h0>2 h0>4 h0>6 h0>5 h0>3 h0>7'.split(' ').map((word) => ({ place: 0, to: Number(word.split('>')[1]) }));

/** What two tabs can each do to a store, and what both have to see once both are done, whichever went first. */
const STORES: { name: string; before?: () => void; one: (tab: Tab) => void; two: (tab: Tab) => void; both: (look: Look) => void }[] = [
  {
    name: 'The First Game',
    one: ({ first }) => { for (let i = 0; i < 5; i++) first.countGame(0); first.takeLamp(); },
    two: ({ first }) => { first.keepTable('{"moves":[]}'); first.countGame(1); },
    both: ({ first }) => expect(first).toMatchObject({ won: 5, lost: 1, secret: true, told: true, table: '{"moves":[]}' }),
  }, {
    name: 'The Fourth Bell', before: () => seed('fourth-bell-v1', { rung: true }),
    one: ({ bell }) => { bell.tryDoor(bell.DOOR.flatMap(({ color, points }) => points.map((point) => [point, color] as const))); bell.goDown(); },
    two: ({ bell }) => { bell.turnTag(); bell.goDown(); },
    both: ({ bell }) => expect(bell).toEqual({ turned: true, rung: true, open: true, visits: 2 }),
  }, {
    name: 'The Missing Constellation',
    one: ({ sky }) => { sky.noteStars(['double', 'linked']); },
    two: ({ sky }) => { sky.noteStars(['simple']); },
    both: ({ sky }) => expect([...sky.stars].sort()).toEqual(['double', 'linked', 'simple'] satisfies FormationId[]),
  }, {
    name: 'The Last School', before: () => seed('last-school-v1', { lifted: true, aligned: true, written: true, open: true, received: [CODE] }),
    one: ({ school }) => { school.lightFire(0, FIRST_FIRE); },
    two: ({ school }) => { school.solveCode(CODE, SOLVED); },
    both: ({ school }) => { expect(school.fires).toEqual([FIRST_FIRE]); expect(school.solved).toEqual([CODE]); },
  }, {
    name: 'The Sleeping Automaton', before: () => seed('sleeping-automaton-v1', { looks: 1, slip: true }),
    one: ({ brass }) => { brass.turnBlackKey(); },
    two: ({ brass }) => { brass.closeMeasure('classic', [0, 1, 2].map((pos) => ({ pos, color: 'red' }))); },
    both: ({ brass }) => { expect(brass).toMatchObject({ looks: 2, slip: true, turned: true }); expect(brass.last?.marks).toHaveLength(3); },
  }, {
    name: 'The Three Copyists', before: () => seed('three-copyists-v1', { bound: true, name: 'Ada' }),
    one: ({ copies }) => { copies.writeNote('marks/One', 'first'); },
    two: ({ copies }) => { copies.writeNote('marks/Two', 'second'); },
    both: ({ copies }) => expect(copies.notes).toEqual({ 'marks/One': 'first', 'marks/Two': 'second' }),
  }, {
    name: 'The Other Practitioner',
    one: ({ other }) => { other.turnRecord('nexus', [0, 1, 2]); other.sendPage([{ place: 0, to: 21 }], 0); other.takeReply(1); },
    two: ({ other }) => { other.turnRecord('classic', [0, 1, 2]); },
    both: ({ other }) => { expect(other.answered).toEqual([[{ place: 0, to: 21 }]]); expect(other.record).not.toBeNull(); },
  }, {
    name: 'The Tenth Ink',
    one: ({ ink }) => { ink.noteBeyond(); },
    two: ({ ink }) => { ink.disturbMoth(); },
    both: ({ ink }) => expect(ink).toMatchObject({ beyond: true, moth: 1 }),
  }, {
    name: 'the best actions',
    one: ({ best }) => { best.noteAction(scoring(10), 'classic'); },
    two: ({ best }) => { best.noteAction(scoring(500), 'classic'); },
    both: ({ best }) => expect(best.map(({ total }) => total)).toEqual([scoring(500).total, scoring(10).total]),
  }, {
    name: 'the Measures on paper', before: () => seed('sleeping-automaton-v1', { opened: true }),
    one: (tab) => { playMeasure(tab, 1); tab.sheets.keepSheet(0); },
    two: (tab) => playMeasure(tab, 2),
    both: ({ sheets }) => expect(sheets.map((sheet) => [sheet.seed, sheet.kept, sheet.steps.length]).sort()).toEqual([[1, true, 3], [2, false, 3]]),
  }, {
    name: 'Correspondence',
    one: ({ pair }) => { pair.keepTable({ ...openTable(5, 'pencil', 'classic', 'astrolabe'), phase: 'won' }); },
    two: ({ pair }) => { pair.keepTable({ ...openTable(6, 'geometer', 'classic', 'astrolabe'), round: 4 }); },
    both: ({ pencil, geometer }) => expect([pencil, geometer]).toEqual([9, 3]),
  }, {
    name: 'the ledger',
    one: ({ book }) => { const kept = book.keptBook(); book.closeBook(kept, ended('victory')); book.saveBook(kept); },
    two: ({ book }) => { const kept = book.keptBook(); kept.ledgerSigned = true; book.closeBook(kept, ended('defeat')); book.saveBook(kept); },
    both: ({ book }) => expect(book).toMatchObject({ wins: 1, ledgerSigned: true }),
  }, {
    name: 'the leaves owed', before: () => seed('owed-leaves-v1', ['black-sun']),
    one: ({ secrets }) => { secrets.oweLeaf('signed'); secrets.leafShown('black-sun'); },
    two: ({ secrets }) => { secrets.oweLeaf('figure'); },
    both: ({ owed }) => expect([...owed].sort()).toEqual(['figure', 'signed']),
  }, {
    name: 'the smaller secrets',
    one: ({ secrets }) => { secrets.noteSecrets('omen:hollow'); },
    two: ({ secrets }) => { secrets.noteSecrets('omen:eclipse'); },
    both: ({ secrets }) => expect([...secrets].sort()).toEqual(['omen:eclipse', 'omen:hollow']),
  }, {
    name: 'Settings',
    one: ({ settings }) => settings.saveSettings({ music: 0.1 }),
    two: ({ settings }) => settings.saveSettings({ tempo: 'measured' }),
    both: ({ settings }) => expect(settings).toMatchObject({ music: 0.1, tempo: 'measured' }),
  },
];
const { encode } = await import('../src/game/composition');
const { playOut } = await import('../src/game/disputes');
const CODE = encode({ name: 'One', by: '', note: '', set: FIRES[0].set, goal: FIRES[0].goal, proof: FIRST_FIRE });
const SOLVED = playOut(FIRES[0].set, FIRST_FIRE)!.steps;

beforeEach(() => { kept.clear(); refuses = false; });

describe('two tabs on one save', () => {
  for (const { name, before, one, two, both } of STORES) {
    it(`keeps what each found in ${name}, whichever wrote first`, async () => {
      for (const turnabout of [false, true]) {
        kept.clear();
        before?.();
        const [older, newer] = [await openTab(), await openTab()];
        older.look();
        newer.look();
        if (turnabout) { two(older); one(newer); } else { one(newer); two(older); }
        both(older.look());
        both(newer.look());
        both((await openTab()).look());
      }
    });
  }

  it('forgets in every tab what one has erased', async () => {
    const [here, there] = [await openTab(), await openTab()];
    here.sky.noteStars(['simple']);
    here.ink.noteBeyond();
    expect(there.look().sky.stars).toEqual(['simple']);
    expect(there.look().ink.beyond).toBe(true);
    here.sky.resetSky(true);
    here.ink.resetTenthInk(true);
    there.ink.disturbMoth();
    for (const tab of [here, there]) {
      expect(tab.look().sky.stars).toEqual([]);
      expect(tab.look().ink).toMatchObject({ beyond: false, moth: 1 });
    }
  });

  it('holds everything for the visit where storage refuses it', async () => {
    refuses = true;
    const tab = await openTab();
    for (const { name, one, both, two } of STORES.filter(({ before }) => !before)) {
      if (name === 'Settings') continue;
      one(tab);
      two(tab);
      both(tab.look());
    }
    expect(kept.size).toBe(0);
  });

  it('reads a store’s file once on the desktop, which has one window', async () => {
    const files = new Map<string, string>();
    const reads: string[] = [];
    const ninefoldStorage = { getItem: (key: string) => { reads.push(key); return files.get(key) ?? null; }, setItem: (key: string, value: string) => { files.set(key, value); }, removeItem: (key: string) => { files.delete(key); } };
    vi.stubGlobal('window', { ninefoldStorage });
    try {
      const { bell } = await openTab();
      bell.turnTag();
      const once = reads.length;
      expect(bell.goDown()).toBe(1);
      expect(bell.bellFinds()).toMatchObject({ turned: true, visits: 1 });
      expect(reads.length).toBe(once);
      expect(JSON.parse(files.get('ninefold-fourth-bell-v1')!)).toMatchObject({ turned: true, visits: 1 });
    } finally { vi.stubGlobal('window', undefined); }
  });
});

describe('a free step', () => {
  it('gives The Full Lamp every action left, and The Midnight Oil still nothing', () => {
    const at = { 0: {}, 1: {}, 3: {} };
    const score = (relics: RelicId[], freeSlides: number, actions = 12) => {
      const start = table(at, relics, { actions });
      const state = { ...start, memory: { ...start.memory, freeSlides } };
      const result = moveStone(state, 3, 2);
      expect(result.score?.exact).toBe(previewMove(state, 3, 2)?.exact);
      return { points: result.score!.points, spent: state.actions - result.state.actions };
    };
    const paid = score(['the-full-lamp', 'the-undertow'], 0);
    const free = score(['the-full-lamp', 'the-undertow'], 1);
    expect(paid).toEqual({ points: 30 + 8 * 12, spent: 1 });
    expect(free).toEqual({ points: 30 + 8 * 12, spent: 0 });
    expect(score(['night-shift', 'the-undertow'], 1, 1).points).toBe(30);
  });
});

describe('The Unclosed Ring', () => {
  const around = (points: number[]) => Object.fromEntries(points.map((point) => [point, {}]));
  const close = (omens: OmenId[], to: number) => {
    const others = [0, 1, 2, 3, 4, 5, 6, 7].filter((point) => point !== to);
    const state = forceChallenge(table({}, []), { omens });
    const laid = { ...state, board: table(around(others), []).board, hand: [stone({ id: 'last' })], completedMills: table(around(others), []).completedMills };
    return placeStone(laid, 0, to).score!.achievements.map(({ id }) => id);
  };

  it('keeps the ring from scoring, and its own sides from scoring as a Reflection', () => {
    for (const to of [3, 6, 7]) {
      expect(close([], to)).toEqual(['perfect-ring']);
      expect(close(['broken-circle'], to)).toEqual([]);
    }
  });

  it('leaves a Reflection made before the ring is closed', () => {
    const laid = around([0, 1, 2, 4, 5]);
    const state = { ...forceChallenge(table({}, []), { omens: ['broken-circle' as const] }), board: table(laid, []).board, hand: [stone({ id: 'last' })], completedMills: table(laid, []).completedMills };
    expect(previewPlace(state, 0, 6)?.achievements.map(({ id }) => id)).toEqual(['reflection']);
  });
});

describe('The Sacrificial Altar', () => {
  it('does not call what it does a discard, since no discard relic answers it', () => {
    const { effect } = RELIC_DEFS['the-sacrificial-altar'];
    expect(effect).toContain('give up a stone');
    expect(effect).toContain('does not count as a discard');
    expect(read('src/main.ts')).toContain("'The Sacrificial Altar · Gave up a stone to score the mill again'");
    expect(read('docs/relics-180.md')).toContain(effect.replace('’', "'"));
  });
});

describe('the closing record at a Degree with two Omens on the Ninth', () => {
  const words = (omens: OmenId[], overcome: number) => {
    const stats = {
      round: 9, endless: false, runScore: '9', highest: '9', mills: 1, doubles: 0, relics: [], money: 0, seed: 1, victory: true, chain: 0, omens: overcome,
      finalOmen: true, lastScore: '9', lastTarget: '9', ending: null, stones: 0, bestStone: null, inscriptions: 0, engravings: 0,
    } satisfies RunStats;
    const model = { boardId: 'classic', instrumentId: 'astrolabe', challenge: { ...NO_CHALLENGE, ended: { round: 9, kind: 'omen', tier: 'final', omens } } } as unknown as Model;
    return recordMarkup(model, stats).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  };

  it('names the last Omens in the plural, and one still in the singular', () => {
    const two = words(['hollow', 'division'], 4);
    for (const part of ['The last Omens The Hollow and The Narrow Door Final Omens', 'The Final Omens Overcome', 'Omens overcome 4']) expect(two).toContain(part);
    const one = words(['hollow'], 3);
    for (const part of ['The last Omen The Hollow Final Omen ', 'The Final Omen Overcome']) expect(one).toContain(part);
  });

  it('counts the Omens and not the Measures they fell on', () => {
    let state = createRun(3, { degree: 18 });
    for (let round = 1; round <= 9; round++) {
      state = setTarget(state, 0);
      if (state.phase === 'playing') state = endRound(state);
      if (round < 9) state = leaveShop(state);
    }
    expect(state.phase).toBe('victory');
    expect(state.challenge.overcome).toEqual([3, 6, 9]);
    expect(overcomeCount(state.challenge, state.seed)).toBe(4);
    expect(overcomeCount({ ...state.challenge, second: undefined }, state.seed)).toBe(3);
    expect(read('src/main.ts')).toContain('omens: game.challenge ? overcomeCount(game.challenge, game.seed) : 0');
  });
});

describe('Reservation after Measure VIII', () => {
  const detail = (round: number, beyond: boolean, reserved: boolean) => {
    const reached = setTarget(createRun(7, { reservation: true }), 0);
    const { shop } = reached.phase === 'playing' ? endRound(reached) : reached;
    const stand = reserved ? { ...shop!, relics: shop!.relics.map((offer) => ({ ...offer, sold: true, reserved: true })) } : shop!;
    const model = { ...tableModel, round, beyond, shop: stand, reservation: { used: reserved } } as unknown as Model;
    return detailFor(model, { kind: 'relic', offer: 0 }).replace(/\s+/g, ' ');
  };
  const tableModel = { phase: 'shop', money: 99, relics: [], relicMarks: {}, stones: [], bag: [], hand: [], board: [], discard: [], ashes: [], engravings: [], challenge: NO_CHALLENGE, boardId: 'classic', instrumentId: 'astrolabe', mastery: {} };

  it('says what is kept is kept for Beyond, before and after it is done', () => {
    expect(detail(8, false, false)).toMatch(/for the first Workshop Beyond the Ninth\. Once an Attempt\.">Reserve <span>for Beyond the Ninth</);
    expect(detail(8, false, true)).toContain('It will be kept for you if you go Beyond the Ninth.');
    for (const [round, beyond] of [[7, false], [9, true], [10, true]] as const) {
      expect(detail(round, beyond, false)).toContain('for the next Workshop. Once an Attempt.">Reserve <span>once an Attempt<');
      expect(detail(round, beyond, true)).toContain('It will be in the next Workshop, at this price.');
    }
  });

  it('says so on the key in a small window too, where its small print is otherwise left out', () => {
    expect(detail(8, false, false)).toContain('class="ware-reserve last"');
    expect(detail(7, false, false)).toContain('class="ware-reserve"');
    expect(read('src/bell.css')).toContain('.ware-reserve:not(.last) span { display: none; }');
    // On a phone it takes a row of its own, so the key that buys keeps its price.
    expect(read('src/compact.css')).toMatch(/\.detail-buy \.ware-reserve\.last \{[^}]*flex: 1 0 100%;/);
  });

  it('keeps the Reserved stamp on its label where the wares lie on their sides', () => {
    expect(read('src/compact.css')).toMatch(/\.ware \.ware-sold\.reserved \{ max-width: 100%;/);
  });
});

describe('the late fixes, looked at again', () => {
  it('keeps a found room or leaf until the Shopkeeper has said so', () => {
    const arrive = read('src/main.ts').split('function arrive(')[1].split('\n}\n')[0];
    const found = arrive.slice(arrive.indexOf('const found = '), arrive.indexOf('// Once an Attempt he takes you'));
    // Forgotten as he says it, and nowhere else: a nearer thing to say leaves it for the next visit.
    for (const held of ['delete playlog.freshRoom;', 'delete playlog.freshLeaf;']) {
      expect(found.split(held)).toHaveLength(2);
      expect(arrive.split(held)).toHaveLength(2);
    }
    expect(found.indexOf('return THEME_INFO')).toBeLessThan(found.indexOf('delete playlog.freshLeaf;'));
  });

  it('wakes The First Game’s sound however it was stopped, in its source and in the page made from it', () => {
    for (const page of ['source/app.js', 'index.html']) expect(read(`concepts/the-first-game/${page}`)).toContain("if(ac.state!=='running')ac.resume().catch(()=>{})");
  });

  it('shortens the Credits’ list before the key under it goes out of view', () => {
    const css = read('src/pad.css');
    expect(css).toMatch(/\.credits\[open\] \{ display: flex; flex-direction: column/);
    expect(css).toMatch(/\.credits > :not\(\.credits-text\) \{ flex: none; \}/);
    expect(css).toMatch(/\.credits-text \{[^}]*min-height: 0;/);
  });
});
