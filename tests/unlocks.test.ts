import { HIS_RELICS } from '../src/game/relics';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { loadAttempt, saveAttempt } from '../src/attempt';
import { catalog } from '../src/folios';
import { codexMarkup } from '../src/view';
import { firstLesson, lessonOffers } from '../src/lesson';
import { closeBook, emptyBook, readBook, saveBook, syncBook } from '../src/keeperBook';
import { createPlaylog } from '../src/playlog';
import { BOARD_IDS } from '../src/game/boards';
import { ENGRAVING_DEFS, ENGRAVING_IDS, RELIC_DEFS, RELIC_IDS, SPECIAL_TYPES, STONE_DEFS, availableRelic } from '../src/game/defs';
import { INSTRUMENT_IDS } from '../src/game/instruments';
import { INTRINSIC_IDS } from '../src/game/intrinsic';
import { KEEPSAKES, buyRelic, createRun, drawKeepsake, leaveShop, restockShop, setTarget } from '../src/game/game';
import { eligibleRelic, inventoryReport, openInventory } from '../src/game/workshop';
import { DEEDS, FINDS, LADDER, STARTING_POOL, deedsIn, findsIn, openedBy } from '../src/game/unlocks';
import { deedsBefore, loadLadder, loadProfile, markSeen, noteDeeds, noteFinds, opened, saveProfile, syncLadder } from '../src/profile';
import { bestMark, keepNinth, loadDegrees, saveDegrees, syncDegrees } from '../src/degrees';
import { isLocked } from '../src/found';
import { lockedSlot } from '../src/unlockView';
import type { GameState } from '../src/game/types';

const everything = openedBy(new Set(DEEDS), new Set(FINDS.map(find => find.key)));
const sorted = (ids: readonly string[]) => [...ids].sort();

function memory(entries: Record<string, string> = {}) {
  const values = new Map(Object.entries(entries));
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
    removeItem: (key: string) => values.delete(key),
  });
  return values;
}
afterEach(() => vi.unstubAllGlobals());

describe('the ladder', () => {
  it('keeps the Geode and the Chimera, with the relics that bring one, for the high Degrees', () => {
    const late = LADDER.filter(rung => rung.nature);
    expect(late.map(rung => rung.nature)).toEqual(['geode', 'chimera']);
    for (const { deed } of late) {
      const degree = Number(deed.replace('degree-', ''));
      expect(degree).toBeGreaterThanOrEqual(9);
      expect(degree).toBeLessThanOrEqual(18);
    }
    // Finding The Assayer's Hammer is not enough: it hands over a Geode, so it waits for one.
    const found = new Set(['relics:the-assayers-hammer', 'relics:the-bestiary']);
    const at = (...deeds: (typeof DEEDS)[number][]) => openedBy(new Set(deeds), found).pool;
    expect(at().natures).toEqual(STARTING_POOL.natures);
    expect(at().relics).toEqual(STARTING_POOL.relics);
    expect(at('degree-12').natures).toContain('geode');
    expect(at('degree-12').natures).not.toContain('chimera');
    expect(at('degree-12').relics.filter(id => !STARTING_POOL.relics.includes(id))).toEqual(['the-assayers-hammer']);
    expect(sorted(at('degree-12', 'degree-15').natures!)).toEqual(sorted(INTRINSIC_IDS));
    expect(at('degree-12', 'degree-15').relics).toContain('the-bestiary');
  });

  it('starts with a hundred relics in the planned mix, seven inscriptions and seven engravings', () => {
    const count = (rarity: string) => STARTING_POOL.relics.filter(id => RELIC_DEFS[id].rarity === rarity).length;
    expect(['common', 'uncommon', 'rare', 'legendary'].map(count)).toEqual([40, 38, 18, 4]);
    expect(STARTING_POOL.relics.every(availableRelic)).toBe(true);
    expect(STARTING_POOL.inscriptions).toHaveLength(7);
    expect(STARTING_POOL.engravings).toHaveLength(7);
    expect(openedBy(new Set())).toMatchObject({ boards: ['classic'], devices: ['astrolabe'], painted: false });
  });

  it('opens every piece exactly once', () => {
    expect(sorted([...everything.pool.relics, ...HIS_RELICS])).toEqual(sorted(RELIC_IDS));
    expect(sorted(everything.pool.inscriptions)).toEqual(sorted(SPECIAL_TYPES));
    expect(sorted(everything.pool.engravings)).toEqual(sorted(ENGRAVING_IDS));
    expect(sorted(everything.pool.natures!)).toEqual(sorted(INTRINSIC_IDS));
    expect(sorted(everything.boards)).toEqual(sorted(BOARD_IDS));
    expect(sorted(everything.devices)).toEqual(sorted(INSTRUMENT_IDS));
    expect(everything.painted).toBe(true);
    expect(new Set(FINDS.map(find => find.key)).size).toBe(FINDS.length);
    expect(LADDER.map(rung => rung.deed).sort()).toEqual([...DEEDS].sort());
  });

  it('names nothing in an open relic that is still locked', () => {
    // Second Life only says that Unstable still destroys a stone. Black Testament waits for it (NEEDS).
    const allowed = new Set(['second-life unstable', 'black-testament unstable']);
    const locked = [
      ...SPECIAL_TYPES.filter(id => !STARTING_POOL.inscriptions.includes(id)).map(id => [id, STONE_DEFS[id].name]),
      ...ENGRAVING_IDS.filter(id => !STARTING_POOL.engravings.includes(id)).map(id => [id, ENGRAVING_DEFS[id].name]),
    ];
    for (const relic of RELIC_IDS) for (const [id, name] of locked) {
      if (allowed.has(`${relic} ${id}`)) continue;
      expect(new RegExp(`\\b${name}\\b`).test(RELIC_DEFS[relic].effect), `${relic} names ${name}`).toBe(false);
    }
    const strong = { ...createRun(1), phase: 'defeat' as const };
const natures = ['ember', 'mirror', 'trickster', 'void', 'moonstone', 'crown', 'phantom', 'eclipse', 'gold'] as const;
    const various = [...strong.bag, ...strong.hand].map((stone, i) => ({ ...stone, intrinsic: natures[i % natures.length] }));
    Object.assign(strong, { bag: various, hand: [] });
    expect(findsIn(strong, new Set(), 99)).not.toContain('relics:black-testament');
    expect(findsIn(strong, new Set(['inscriptions:unstable']), 99)).toContain('relics:black-testament');
  });

  it('keeps every gift of the First Lesson', () => {
    const lesson = { ...firstLesson(), pool: STARTING_POOL };
    const shop = setTarget(lesson, 0);
    expect(lessonOffers(shop)).toHaveLength(3);
    for (const id of ['twin-crown', 'opening-move', 'master-mason', 'ancient-foundation', 'mortar', 'the-unremarkable', 'the-blue-hour', 'first-principles'] as const) {
      expect(STARTING_POOL.relics).toContain(id);
    }
  });
});

describe('an Attempt’s pool', () => {
  it('deals only open wares, from the starting relic to the Omen’s rewards', () => {
    const { relics, inscriptions, engravings } = STARTING_POOL;
    const natures = STARTING_POOL.natures!;
    for (let seed = 1; seed <= 60; seed++) {
      let state = createRun(seed, { pool: STARTING_POOL });
      expect(relics).toContain(state.startingRelic);
      for (const stone of [...state.bag, ...state.hand]) expect(natures).toContain(stone.intrinsic);
      for (let round = 1; round < 9; round++) {
        state = setTarget({ ...state, money: 90, relics: ['smuggler', 'cabinet', ...state.relics.filter(id => id !== 'smuggler' && id !== 'cabinet')], challenge: { ...state.challenge, extraRelics: 2 } }, 0);
        for (let visit = 0; visit < 3; visit++) {
          const shop = state.shop!;
          for (const offer of [...shop.relics, ...(shop.bonus ?? [])]) expect(relics).toContain(offer.id);
          for (const offer of shop.stock) expect(natures).toContain(offer.stone.intrinsic);
          for (const offer of shop.stones) expect(inscriptions).toContain(offer.type);
          for (const offer of shop.engravings) expect(engravings).toContain(offer.id);
          if (shop.relics.length) state = buyRelic(state, 0).state;
          state = restockShop(state).state;
        }
        for (const id of state.relics) if (id !== 'smuggler' && id !== 'cabinet') expect(relics).toContain(id);
        state = leaveShop({ ...state, pendingNatures: undefined });
      }
    }
  });

  it('deals a Geode and a Chimera once they are open, and to an Attempt from before they were locked', () => {
    const { natures: _, ...before } = STARTING_POOL;
    for (const pool of [everything.pool, before]) {
      const dealt = new Set<string | undefined>();
      for (let seed = 1; seed <= 400; seed++) {
        const run = createRun(seed, { pool, keepsakes: false });
        for (const stone of [...run.bag, ...run.hand]) dealt.add(stone.intrinsic);
        for (const offer of openInventory(setTarget(run, 0)).shop!.stock) dealt.add(offer.stone.intrinsic);
      }
      expect(dealt).toContain('geode');
      expect(dealt).toContain('chimera');
    }
  });

  it('leaves the complete edition’s seeds alone', () => {
    const full = { relics: RELIC_IDS.filter(id => !HIS_RELICS.includes(id)), inscriptions: SPECIAL_TYPES, engravings: ENGRAVING_IDS, natures: INTRINSIC_IDS };
    for (let seed = 1; seed <= 25; seed++) {
      expect(createRun(seed, { pool: full }).bag).toEqual(createRun(seed).bag);
      expect(drawKeepsake(seed, full)).toBe(drawKeepsake(seed));
      const plain = setTarget(createRun(seed), 0);
      expect(plain.pool).toBeUndefined();
      expect(openInventory({ ...plain, pool: full }).shop).toEqual(openInventory(plain).shop);
    }
  });

  it('can always draw a starting relic', () => {
    for (const rarity of ['uncommon', 'rare', 'legendary']) {
      expect(KEEPSAKES.filter(id => STARTING_POOL.relics.includes(id) && RELIC_DEFS[id].rarity === rarity).length).toBeGreaterThan(0);
    }
    for (let seed = 0; seed < 500; seed++) expect(STARTING_POOL.relics).toContain(drawKeepsake(seed, STARTING_POOL));
  });

  it('is saved with the Attempt and replays the same way after an unlock', () => {
    memory();
    const game = { ...createRun(77, { pool: STARTING_POOL }), pendingNatures: [] };
    const saved = { game, playlog: createPlaylog(), chain: 0, chainHeld: false, bestChain: 0, actionCount: 0, purchases: 0 };
    expect(saveAttempt(saved)).toBe(true);
    const loaded = loadAttempt()!.game;
    expect(loaded.pool).toEqual(STARTING_POOL);
    expect(setTarget(loaded, 0).shop).toEqual(setTarget(game, 0).shop);
    expect(createRun(77, { pool: loaded.pool }).startingRelic).toBe(game.startingRelic);
    expect(eligibleRelic(loaded, 'perpetuity')).toBe(false);
    expect(eligibleRelic({ ...loaded, pool: undefined }, 'perpetuity')).toBe(true);
    expect(inventoryReport(setTarget(loaded, 0)).pools.engraving.map(ware => ware.id)).not.toContain('echo');
    expect(saveAttempt({ ...saved, game: { ...game, pool: { ...STARTING_POOL, relics: ['no-such-relic'] } } as unknown as GameState })).toBe(true);
    expect(loadAttempt()).toBeNull();
    expect(saveAttempt({ ...saved, game: { ...game, pool: { ...STARTING_POOL, natures: ['no-such-nature'] } } as unknown as GameState })).toBe(true);
    expect(loadAttempt()).toBeNull();
    // An Attempt from before natures were locked still opens, and is dealt them all.
    const { natures: _, ...before } = STARTING_POOL;
    expect(saveAttempt({ ...saved, game: { ...game, pool: before } })).toBe(true);
    expect(loadAttempt()!.game.pool).toEqual(before);
  });
});

describe('the profile', () => {
  it('reads deeds from an Attempt', () => {
    const at = (phase: GameState['phase'], round: number, endless = false) => deedsIn({ phase, round, endless, board: [] });
    expect(at('shop', 6)).toEqual([]);
    expect(at('playing', 7)).toEqual([]);
    expect(at('shop', 7)).toEqual(['measure-6']);
    expect(at('defeat', 7)).toEqual([]);
    expect(at('victory', 9)).toEqual(['measure-6', 'ninth']);
    expect(at('playing', 10, true)).toEqual(['measure-6', 'ninth']);
  });

  it('finds the hardest three feats of an Attempt, once each', () => {
    const base = createRun(3);
    expect(findsIn({ ...base, phase: 'defeat' }, new Set())).toEqual([]);
    const lost = { ...base, phase: 'defeat', round: 5, totalMills: 31, formationCounts: { ...base.formationCounts, linked: 8 } } as GameState;
    const all = findsIn(lost, new Set(), 99);
    expect(all.length).toBeGreaterThan(5);
    const first = findsIn(lost, new Set());
    expect(first).toEqual(all.slice(-3));
    expect(first).toContain('relics:the-reservoir');
    const next = findsIn(lost, new Set(first));
    expect(next).toHaveLength(3);
    expect(next.some(key => first.includes(key))).toBe(false);
  });

  it('gives an Attempt one share of finds, however far it goes on', () => {
    memory();
    const ladder = loadLadder(true, emptyBook());
    const won = { ...createRun(3), phase: 'victory', round: 9, totalMills: 26 } as GameState;
    expect(noteFinds(ladder, { ...won, phase: 'playing' })).toBe(0);
    expect(noteFinds(ladder, won)).toBe(3);
    expect(noteFinds(ladder, won, 3)).toBe(0);
    expect(ladder.unseen.size).toBe(3);
    const again = loadLadder(true, { ...emptyBook(), wins: 1 });
    expect([...again.finds].sort()).toEqual([...ladder.finds].sort());
    expect(opened(again)!.pool.relics.length + opened(again)!.pool.inscriptions.length + opened(again)!.pool.engravings.length).toBe(117);
  });

  it('takes up the old Degree and room files, and keeps the better of two copies', () => {
    const values = memory({
      'ninefold-degrees-v1': '{"classic/astrolabe":2,"nexus/ghost":4,"weaver/prism":99}',
      'ninefold-workshops': '["orrery"]',
    });
    expect(loadProfile()).toEqual({ deeds: [], unseen: [], marks: { 'classic/astrolabe': 2 }, rooms: ['orrery'] });
    expect(loadDegrees(false).unlocked).toBe(3);
    saveProfile({ marks: { 'classic/astrolabe': 1, 'weaver/prism': 0 }, rooms: ['seance'] });
    expect(JSON.parse(values.get('ninefold-profile')!)).toEqual({
      version: 3, deeds: [], unseen: [], marks: { 'classic/astrolabe': 2, 'weaver/prism': 0 }, rooms: ['orrery', 'seance'],
    });
  });

  it('credits earlier wins and Attempts without announcing them as new', () => {
    memory({ 'ninefold-degrees-v1': '{"classic/astrolabe":4,"classic/prism":0}' });
    const ladder = loadLadder(true, { ...emptyBook(), wins: 2, losses: 3 });
    expect(sorted([...ladder.deeds])).toEqual(sorted(['measure-6', 'ninth', 'degree-2', 'degree-3']));
    expect(ladder.finds.size).toBe(15);
    expect(ladder.unseen.size).toBe(0);
    // Once only: later Attempts have to find their own.
    expect(loadLadder(true, { ...emptyBook(), wins: 9, losses: 9 }).finds.size).toBe(15);
    for (const [degree, natures] of [[12, []], [13, ['geode']], [18, ['geode', 'chimera']]] as const) {
      memory({ 'ninefold-degrees-v1': JSON.stringify({ 'classic/astrolabe': degree }) });
      const high = loadLadder(true, emptyBook());
      expect(opened(high)!.pool.natures!.filter(id => !STARTING_POOL.natures!.includes(id))).toEqual(natures);
      expect(high.unseen.size).toBe(0);
    }
    const none = { marks: {}, rooms: [] };
    expect(deedsBefore(none, emptyBook())).toEqual([]);
    expect(deedsBefore({ marks: {}, rooms: ['automaton'] }, emptyBook())).toEqual(['measure-6']);
  });

  it('announces a new deed once, across visits', () => {
    memory();
    const ladder = loadLadder(true, emptyBook());
    const won = { ...createRun(1), phase: 'victory', round: 9 } as GameState;
    expect(noteDeeds(ladder, won, {})).toBe(true);
    expect(noteDeeds(ladder, won, {})).toBe(false);
    expect(opened(ladder)).toMatchObject({ boards: ['classic', 'weaver'], devices: ['astrolabe', 'carillon'] });
    const later = loadLadder(true, emptyBook());
    expect([...later.unseen]).toEqual(['measure-6', 'ninth']);
    markSeen(later, 'measure-6');
    expect([...loadLadder(true, emptyBook()).unseen]).toEqual(['ninth']);
    markSeen(later, 'ninth');
    expect(loadLadder(true, emptyBook()).unseen.size).toBe(0);
  });

  it('locks nothing in the complete edition, but still records progress', () => {
    memory();
    const ladder = loadLadder(false, emptyBook());
    const won = { ...createRun(1), phase: 'victory', round: 9 } as GameState;
    noteDeeds(ladder, won, {});
    noteFinds(ladder, won);
    expect(opened(ladder)).toBeUndefined();
    expect(ladder.unseen.size).toBe(0);
    expect(loadProfile()).toMatchObject({ deeds: ['measure-6', 'ninth'], unseen: [] });
    expect(loadProfile().finds!.length).toBeGreaterThan(0);
  });

  it('survives a damaged file, a refused read and a file from a later version', () => {
    const values = memory({ 'ninefold-profile': '{oops' });
    expect(loadProfile().deeds).toEqual([]);
    // An older copy of the game can be opened after a newer one. It saves, and keeps what it does not know.
    values.set('ninefold-profile', JSON.stringify({
      version: 4, deeds: ['ninth', 'something-new'], finds: ['relics:not-yet'], unseen: ['relics:not-yet', 'ninth'], marks: { 'attic/lamp': 3 }, rooms: ['cellar'], extra: { kept: true },
    }));
    expect(loadProfile().deeds).toEqual(['ninth']);
    expect(saveProfile({ deeds: ['measure-6'], marks: { 'classic/astrolabe': 1 } }, ['ninth'])).toBe(true);
    expect(JSON.parse(values.get('ninefold-profile')!)).toEqual({
      version: 4, deeds: ['ninth', 'something-new', 'measure-6'], finds: ['relics:not-yet'], unseen: ['relics:not-yet'],
      marks: { 'attic/lamp': 3, 'classic/astrolabe': 1 }, rooms: ['cellar'], extra: { kept: true },
    });
    const setItem = vi.fn();
    vi.stubGlobal('localStorage', { getItem: () => { throw Error('disk'); }, setItem });
    expect(loadProfile().deeds).toEqual([]);
    expect(saveProfile({ deeds: ['measure-6'] })).toBe(false);
    expect(setItem).not.toHaveBeenCalled();
  });
});

describe('an unlock', () => {
  const won = { ...createRun(3), phase: 'victory', round: 9, totalMills: 31 } as GameState;

  it('is given once, though the game is open twice', () => {
    memory();
    const [here, there] = [loadLadder(true, emptyBook()), loadLadder(true, emptyBook())];
    expect(noteDeeds(there, won, { 'classic/astrolabe': 0 })).toBe(true);
    expect(noteFinds(there, won)).toBe(3);
    const first = [...there.unseen];
    for (const id of first) markSeen(there, id);
    expect(noteDeeds(here, won, { 'classic/astrolabe': 0 })).toBe(false);
    noteFinds(here, won);
    expect([...here.unseen].filter(id => first.includes(id))).toEqual([]);
    for (const id of first) expect(here.deeds.has(id as 'ninth') || here.finds.has(id as 'relics:rainbow')).toBe(true);
  });

  it('is shown once, though two copies were waiting to show it', () => {
    memory();
    noteDeeds(loadLadder(true, emptyBook()), won, {});
    const [here, there] = [loadLadder(true, emptyBook()), loadLadder(true, emptyBook())];
    expect(here.unseen.size).toBe(2);
    for (const id of [...there.unseen]) markSeen(there, id);
    syncLadder(here);
    expect(here.unseen.size).toBe(0);
    // Nor can anything mark as new what the file already holds.
    saveProfile({ deeds: ['ninth'], unseen: ['ninth'] });
    expect(loadProfile().unseen).toEqual([]);
  });

  it('survives a write that failed, once a later one succeeds', () => {
    memory();
    const ladder = loadLadder(true, emptyBook());
    const { setItem } = localStorage;
    localStorage.setItem = () => { throw Error('full'); };
    expect(noteFinds(ladder, won)).toBe(3);
    localStorage.setItem = setItem;
    expect(loadProfile().finds).toEqual([]);
    for (const id of [...ladder.unseen]) markSeen(ladder, id);
    expect(loadProfile().finds).toHaveLength(3);
    expect(loadProfile().unseen).toEqual([]);
  });

  it('is not closed again by a deed that now asks more', () => {
    // Opened when Degree II and Measure VI were enough.
    memory({ 'ninefold-profile': JSON.stringify({ version: 3, deeds: ['measure-6', 'ninth', 'degree-2'], finds: ['relics:the-pontifex'], unseen: [], marks: { 'classic/astrolabe': 2 }, rooms: [] }) });
    const ladder = loadLadder(true, emptyBook());
    expect(opened(ladder)).toMatchObject({ boards: ['classic', 'weaver', 'nexus'], devices: ['astrolabe', 'carillon'] });
    expect(opened(ladder)!.pool.relics).toContain('the-pontifex');
    expect(noteDeeds(ladder, won, { 'classic/astrolabe': 3 })).toBe(false);
    expect(ladder.unseen.size).toBe(0);
  });

  it('gives each Degree and each page of the drawer once', () => {
    memory();
    const [here, there] = [loadDegrees(false), loadDegrees(false)];
    expect(keepNinth(there, 'classic', 'astrolabe', 0)).toBe(true);
    expect(saveDegrees(there)).toBe(true);
    syncDegrees(here);
    expect(bestMark(here, 'classic', 'astrolabe')).toBe(0);
    expect(keepNinth(here, 'classic', 'astrolabe', 0)).toBe(false);
    const [mine, theirs] = [readBook(), readBook()];
    closeBook(theirs, won);
    saveBook(theirs);
    syncBook(mine);
    closeBook(mine, won);
    saveBook(mine);
    expect(readBook().wins).toBe(2);
    // A copy that is behind cannot put the count back.
    saveBook(theirs);
    expect(readBook().wins).toBe(2);
  });

  it('asks a little more of each deed than its name does, and more devices only of Degrees that are open', () => {
    const with2 = (degree: number) => { memory(); const ladder = loadLadder(true, emptyBook()); noteDeeds(ladder, won, { 'classic/astrolabe': degree, 'classic/carillon': degree }); return [...ladder.deeds]; };
    expect(with2(0)).not.toContain('devices-2');
    expect(with2(1)).toContain('devices-2');
    expect(with2(2)).not.toContain('degree-2');
    expect(with2(3)).toContain('degree-2');
  });
});

describe('the Codex on the ladder', () => {
  const book = catalog([], openedBy(new Set()));
  it('shows locked pieces as ???, and never says how to open them', () => {
    // The bell by the board is listed with the devices, but it is not one and is never locked.
    const named = (key: string) => book[key].entries.filter(entry => !entry.secret && entry.act?.act !== 'bell-tag').length;
    expect([named('relics'), named('stones'), named('inscriptions'), named('engravings'), named('boards'), named('devices')]).toEqual([100, 13, 7, 7, 1, 1]);
    expect(JSON.stringify([book, codexMarkup([], openedBy(new Set()))])).not.toMatch(/Geode|Chimera/);
    for (const key of ['relics', 'stones', 'inscriptions', 'engravings', 'boards', 'devices']) {
      for (const entry of book[key].entries.filter(e => e.secret)) {
        expect(entry).toMatchObject({ name: '???', rule: '', locked: true });
        expect(entry.note ?? entry.margin ?? entry.mark).toBeUndefined();
      }
    }
    expect(book.boards.entries).toHaveLength(5);
    expect(lockedSlot({ board: 'nexus' }, 0)).toContain('<b>???</b>');
    expect(lockedSlot({ board: 'nexus' }, 0)).not.toMatch(/Nexus|Degree|title=/);
    expect(lockedSlot({ board: 'fractured' }, 0)).toBe('');
  });
});

describe('the hidden pair beside the ladder', () => {
  it('keeps its marks, and is never drawn as locked', () => {
    memory({ 'ninefold-degrees-v1': JSON.stringify({ 'firmament/scribe': 2 }) });
    expect(loadProfile().marks['firmament/scribe']).toBe(2);
    expect(isLocked(['classic'], 'firmament')).toBe(false);
    expect(isLocked(['classic'], 'nexus')).toBe(true);
    expect(isLocked(undefined, 'nexus')).toBe(false);
  });
});
