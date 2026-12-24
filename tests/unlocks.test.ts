import { afterEach, describe, expect, it, vi } from 'vitest';
import { loadAttempt, saveAttempt } from '../src/attempt';
import { catalog } from '../src/folios';
import { firstLesson, lessonOffers } from '../src/lesson';
import { emptyBook } from '../src/keeperBook';
import { createPlaylog } from '../src/playlog';
import { LINEAGE } from '../src/lore';
import { BOARD_IDS } from '../src/game/boards';
import { ENGRAVING_DEFS, ENGRAVING_IDS, RELIC_DEFS, RELIC_IDS, SPECIAL_TYPES, STONE_DEFS, availableRelic } from '../src/game/defs';
import { INSTRUMENT_IDS } from '../src/game/instruments';
import { KEEPSAKES, buyRelic, createRun, drawKeepsake, leaveShop, restockShop, setTarget } from '../src/game/game';
import { eligibleRelic, inventoryReport, openInventory } from '../src/game/workshop';
import { DEEDS, LADDER, STARTING_POOL, deedsIn, openedBy, type Deed } from '../src/game/unlocks';
import { deedsBefore, loadLadder, loadProfile, markSeen, noteDeeds, opened, saveProfile } from '../src/profile';
import { loadDegrees } from '../src/degrees';
import { isLocked } from '../src/found';
import type { GameState } from '../src/game/types';

const everything = openedBy(new Set(DEEDS));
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
  it('starts with a hundred relics in the planned mix, seven inscriptions and seven engravings', () => {
    const count = (rarity: string) => STARTING_POOL.relics.filter(id => RELIC_DEFS[id].rarity === rarity).length;
    expect(['common', 'uncommon', 'rare', 'legendary'].map(count)).toEqual([40, 38, 18, 4]);
    expect(STARTING_POOL.relics.every(availableRelic)).toBe(true);
    expect(STARTING_POOL.inscriptions).toHaveLength(7);
    expect(STARTING_POOL.engravings).toHaveLength(7);
    expect(openedBy(new Set())).toMatchObject({ boards: ['classic'], devices: ['astrolabe'], painted: false });
  });

  it('opens every piece exactly once', () => {
    expect(sorted(everything.pool.relics)).toEqual(sorted(RELIC_IDS));
    expect(sorted(everything.pool.inscriptions)).toEqual(sorted(SPECIAL_TYPES));
    expect(sorted(everything.pool.engravings)).toEqual(sorted(ENGRAVING_IDS));
    expect(sorted(everything.boards)).toEqual(sorted(BOARD_IDS));
    expect(sorted(everything.devices)).toEqual(sorted(INSTRUMENT_IDS));
    expect(everything.painted).toBe(true);
    const schools = LADDER.flatMap(rung => rung.drawers ?? []).map(drawer => drawer.school);
    expect(new Set(schools).size).toBe(schools.length);
    for (const school of schools) expect(LINEAGE.map(entry => entry.name)).toContain(school);
  });

  it('names nothing in an open relic that is still locked', () => {
    // Second Life only says that Unstable still destroys a stone.
    const allowed = new Set(['second-life unstable']);
    const deeds = new Set<Deed>();
    for (const deed of [null, ...DEEDS]) {
      if (deed) deeds.add(deed);
      const { pool } = openedBy(deeds);
      const locked = [
        ...SPECIAL_TYPES.filter(id => !pool.inscriptions.includes(id)).map(id => [id, STONE_DEFS[id].name]),
        ...ENGRAVING_IDS.filter(id => !pool.engravings.includes(id)).map(id => [id, ENGRAVING_DEFS[id].name]),
      ];
      for (const relic of pool.relics) for (const [id, name] of locked) {
        if (allowed.has(`${relic} ${id}`)) continue;
        expect(new RegExp(`\\b${name}\\b`).test(RELIC_DEFS[relic].effect), `${relic} names ${name}`).toBe(false);
      }
    }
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
    for (let seed = 1; seed <= 60; seed++) {
      let state = createRun(seed, { pool: STARTING_POOL });
      expect(relics).toContain(state.startingRelic);
      for (let round = 1; round < 9; round++) {
        state = setTarget({ ...state, money: 90, relics: ['smuggler', 'cabinet', ...state.relics.filter(id => id !== 'smuggler' && id !== 'cabinet')], challenge: { ...state.challenge, extraRelics: 2 } }, 0);
        for (let visit = 0; visit < 3; visit++) {
          const shop = state.shop!;
          for (const offer of [...shop.relics, ...(shop.bonus ?? [])]) expect(relics).toContain(offer.id);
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

  it('leaves the complete edition’s seeds alone', () => {
    const full = { relics: RELIC_IDS, inscriptions: SPECIAL_TYPES, engravings: ENGRAVING_IDS };
    for (let seed = 1; seed <= 25; seed++) {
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
  });
});

describe('the profile', () => {
  it('reads deeds from an Attempt', () => {
    const at = (phase: GameState['phase'], round: number, endless = false) => deedsIn({ phase, round, endless });
    expect(at('playing', 3)).toEqual([]);
    expect(at('shop', 3)).toEqual(['measure-3']);
    expect(at('defeat', 1)).toEqual(['attempt']);
    expect(at('defeat', 7)).toEqual(['attempt', 'measure-3', 'measure-6']);
    expect(at('victory', 9)).toEqual(['attempt', 'measure-3', 'measure-6', 'ninth']);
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
      version: 1, deeds: [], unseen: [], marks: { 'classic/astrolabe': 2, 'weaver/prism': 0 }, rooms: ['orrery', 'seance'],
    });
  });

  it('credits earlier wins without announcing them as new', () => {
    memory({ 'ninefold-degrees-v1': '{"classic/astrolabe":4,"classic/prism":0}' });
    const ladder = loadLadder(true, emptyBook());
    expect(sorted([...ladder.deeds])).toEqual(sorted(['attempt', 'measure-3', 'measure-6', 'ninth', 'ninth-other', 'degree-2', 'degree-4']));
    expect(ladder.unseen.size).toBe(0);
    expect(loadProfile().deeds).toHaveLength(7);
    const none = { marks: {}, rooms: [] };
    expect(deedsBefore(none, emptyBook())).toEqual([]);
    expect(deedsBefore(none, { ...emptyBook(), losses: 1 })).toEqual(['attempt']);
    expect(deedsBefore({ marks: {}, rooms: ['automaton'] }, emptyBook())).toEqual(['measure-3', 'measure-6']);
  });

  it('announces a new deed once, across visits', () => {
    memory();
    const ladder = loadLadder(true, emptyBook());
    const lost = { ...createRun(1), phase: 'defeat', round: 4 } as GameState;
    expect(noteDeeds(ladder, lost, {})).toBe(true);
    expect(noteDeeds(ladder, lost, {})).toBe(false);
    expect(opened(ladder)).toMatchObject({ boards: ['classic', 'weaver'], devices: ['astrolabe', 'carillon'] });
    const later = loadLadder(true, emptyBook());
    expect([...later.unseen]).toEqual(['attempt', 'measure-3']);
    markSeen(later, 'attempt');
    expect([...loadLadder(true, emptyBook()).unseen]).toEqual(['measure-3']);
    markSeen(later, 'measure-3');
    expect(loadLadder(true, emptyBook()).unseen.size).toBe(0);
  });

  it('locks nothing in the complete edition, but still records deeds', () => {
    memory();
    const ladder = loadLadder(false, emptyBook());
    noteDeeds(ladder, { ...createRun(1), phase: 'defeat' } as GameState, {});
    expect(opened(ladder)).toBeUndefined();
    expect(ladder.unseen.size).toBe(0);
    expect(loadProfile()).toMatchObject({ deeds: ['attempt'], unseen: [] });
  });

  it('survives a damaged file, a refused read and a file from a later version', () => {
    const values = memory({ 'ninefold-profile': '{oops' });
    expect(loadProfile().deeds).toEqual([]);
    const later = '{"version":2,"deeds":["ninth","something-new"]}';
    values.set('ninefold-profile', later);
    expect(loadProfile().deeds).toEqual(['ninth']);
    expect(saveProfile({ deeds: ['attempt'] })).toBe(false);
    expect(values.get('ninefold-profile')).toBe(later);
    const setItem = vi.fn();
    vi.stubGlobal('localStorage', { getItem: () => { throw Error('disk'); }, setItem });
    expect(loadProfile().deeds).toEqual([]);
    expect(saveProfile({ deeds: ['attempt'] })).toBe(false);
    expect(setItem).not.toHaveBeenCalled();
  });
});

describe('the Codex on the ladder', () => {
  const book = catalog([], openedBy(new Set()));
  it('shows locked pieces as hints, with nothing that is not to be listed', () => {
    // The bell by the board is listed with the devices, but it is not one and is never locked.
    const named = (key: string) => book[key].entries.filter(entry => !entry.secret && !entry.act).length;
    expect([named('relics'), named('inscriptions'), named('engravings'), named('boards'), named('devices')]).toEqual([100, 7, 7, 1, 1]);
    for (const key of ['relics', 'inscriptions', 'engravings', 'boards', 'devices']) {
      for (const entry of book[key].entries.filter(e => e.secret)) {
        expect(entry.name + entry.rule).toBe('');
        expect(entry.hint).toBeTruthy();
      }
    }
    expect(book.boards.entries).toHaveLength(5);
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
