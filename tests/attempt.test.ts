import { studyFormation } from '../src/game/lessonSteps';
import { firstLesson, lessonHint } from '../src/lesson';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AttemptSlot, loadAttempt, saveAttempt, type Attempt } from '../src/attempt';
import { chooseCopy, chooseNature, createRun, grantRelic, pendingNature, setTarget, debugLayout, discardStone, endRound, leaveShop, placeStone, restartRound } from '../src/game/game';
import { reckon, totalOf } from '../src/reckoning';
import { createPlaylog, observe } from '../src/playlog';
import { changedElsewhere } from '../src/storage';

function attempt(): Attempt {
  const game = placeStone(createRun(42), 0, 0).state;
  return { game, playlog: createPlaylog(), chain: 1, chainHeld: true, bestChain: 2, actionCount: 1, purchases: 0 };
}

function simpleMill() {
  const result = placeStone(debugLayout(createRun(42, { challenges: false }), 'simple'), 0, 2);
  const record = {
    beats: reckon(result), board: result.snapshot!.board, before: '0', after: result.state.scoreExact,
    total: result.score!.exact, round: 1, action: 1, motion: result.motion!, mastery: result.state.mastery,
  };
  return { result, record };
}

describe('saved Attempt', () => {
  const storage = new Map<string, string>();
  beforeEach(() => {
    storage.clear();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => storage.set(key, value),
      removeItem: (key: string) => storage.delete(key),
    });
  });
  afterEach(() => { vi.unstubAllGlobals(); });

  it('drops a standing line through a closed occupied point when resuming an older game', () => {
    const run = attempt();
    run.game = debugLayout(run.game, 'reflection');
    run.game.scoredLines = [0];
    const measure = run.game.challenge.measure;
    measure.unstable = [1];
    measure.steps = 3;
    expect(run.game.completedMills).toEqual([0]);
    expect(saveAttempt(run)).toBe(true);
    const resumed = loadAttempt()!.game;
    expect(resumed.completedMills).toEqual([]);
    expect(resumed.board[1]).toEqual(run.game.board[1]);
    expect(resumed.scoredLines).toEqual([0]);
  });

  it('checks the Workshop preview, the opening and future Omens before offering Continue', () => {
    const run = attempt();
    run.game = setTarget(run.game, 0);
    const shop = run.game.shop!;
    expect(saveAttempt(run)).toBe(true);
    expect(loadAttempt()).not.toBeNull();
    const { challenge } = run.game;
    for (const field of ['opening', 'upcoming'] as const) {
      const original = challenge[field];
      saveAttempt({ ...run, game: { ...run.game, challenge: { ...challenge, [field]: { ...original, locked: null } } } });
      expect(loadAttempt()).toBeNull();
    }
    shop.visit!.restocks = -1;
    saveAttempt(run);
    expect(loadAttempt()).toBeNull();
    shop.visit!.restocks = 0;
    challenge.schedule[1] = 'unknown' as never;
    saveAttempt(run);
    expect(loadAttempt()).toBeNull();
  });

  it('keeps the game when the previous Measure lost its list of purchases', () => {
    const run = attempt();
    observe(run.playlog, run.game);
    run.game = setTarget(run.game, 0);
    observe(run.playlog, run.game);
    Reflect.deleteProperty(run.playlog.measures[0], 'bought');
    saveAttempt(run);
    expect(loadAttempt()?.playlog.measures[0].bought).toEqual([]);
  });

  it('keeps a cached store through a read failure and recognizes a recovered save', () => {
    const key = 'test-checkpoint';
    storage.set(key, 'before');
    expect(changedElsewhere(key)).toBe(true);
    const slot = new AttemptSlot();
    saveAttempt(attempt());
    const read = vi.spyOn(localStorage, 'getItem');
    read.mockImplementationOnce(() => { throw Error('unavailable'); });
    expect(changedElsewhere(key)).toBe(false);
    read.mockImplementationOnce(() => { throw Error('unavailable'); });
    expect(slot.open()).toBeNull();
    expect(slot.changed()).toBe(true);
    expect(slot.save(null)).toBe(false);
    expect(loadAttempt()).not.toBeNull();
    storage.delete(key);
    expect(changedElsewhere(key)).toBe(true);
  });

  it('remembers Workshop rooms already earned in this Attempt for the victory recap', () => {
    const run = attempt();
    run.playlog.newRooms = ['orrery', 'automaton'];
    expect(saveAttempt(run)).toBe(true);
    expect(loadAttempt()?.playlog.newRooms).toEqual(run.playlog.newRooms);
  });

  it('keeps the seven relics, the borrowed face and the spent Mask use across a reload', () => {
    const run = attempt();
    run.game.relics = ['the-doppelganger', 'the-polymath', 'the-reservoir', 'the-pyre', 'amber-resin', 'the-reversal', 'the-wake'];
    run.game = placeStone(chooseCopy(run.game, 0), 0, 1).state;
    expect(run.game.board[1]?.borrowed).toBeDefined();
    expect(saveAttempt(run)).toBe(true);
    const saved = loadAttempt()!.game;
    expect(saved.relics).toEqual(run.game.relics);
    expect(saved.board[1]).toEqual(run.game.board[1]);
    expect(chooseCopy(saved, 0).memory.copyFrom).toBeUndefined();
  });

  it('loads retired cuts alongside the new inscriptions', () => {
    const run = attempt();
    const original = run.game.bag[0];
    original.type = 'magnetic';
    original.enhancements = ['sapphire', 'amber', 'hematite'];
    expect(saveAttempt(run)).toBe(true);
    expect(loadAttempt()?.game.bag[0]).toEqual(original);
  });

  it('keeps desktop progress separate without changing browser saves', () => {
    const run = attempt();
    saveAttempt(run);
    const browserKey = [...storage.keys()][0];
    const desktop = new Map<string, string>();
    vi.stubGlobal('window', { ninefoldStorage: {
      getItem: (key: string) => desktop.get(key) ?? null,
      setItem: (key: string, value: string) => desktop.set(key, value),
      removeItem: (key: string) => desktop.delete(key),
    } });
    expect(loadAttempt()).toBeNull();
    expect(saveAttempt(run)).toBe(true);
    expect(desktop.get('ninefold-attempt-standard')).toBe(storage.get(browserKey));
    expect(loadAttempt()).toEqual(run);
    saveAttempt(null);
    expect(desktop.size).toBe(0);
    expect(storage.has(browserKey)).toBe(true);
  });

  it('resumes a free nature choice once and rejects a mismatched nature', () => {
    const run = attempt();
    const game = grantRelic({ ...setTarget(run.game, 0), pendingNatures: [] }, 'royal-blood');
    expect(saveAttempt({ ...run, game })).toBe(true);
    const resumed = loadAttempt()!.game;
    expect(pendingNature(resumed)).toEqual({ relic: 'royal-blood', nature: 'ruby', count: 2 });
    const ids = resumed.bag.filter(s => s.intrinsic === 'stone' && s.color !== 'prismatic').slice(0, 2).map(s => s.id);
    const chosen = chooseNature(resumed, ids);
    expect(saveAttempt({ ...run, game: chosen })).toBe(true);
    expect(loadAttempt()!.game.pendingNatures).toEqual([]);
    game.pendingNatures![0].nature = 'ember';
    expect(saveAttempt({ ...run, game })).toBe(true);
    expect(loadAttempt()).toBeNull();
  });

  it('leaves room for Restoration on an older Original lesson without moving the stones', () => {
    const game = placeStone(studyFormation(firstLesson()), 0, 0).state;
    expect(saveAttempt({ ...attempt(), game: { ...game, target: 60, targetExact: '60' } })).toBe(true);
    expect(loadAttempt()!.game).toMatchObject({ target: 100, targetExact: '100', board: game.board, hand: game.hand });
  });

  it('resumes a lesson from the actual board without resetting the hand', () => {
    const game = placeStone(studyFormation(firstLesson()), 0, 0).state;
    expect(saveAttempt({ ...attempt(), game })).toBe(true);
    const resumed = loadAttempt()!.game;
    expect(resumed.hand).toEqual(game.hand);
    expect(lessonHint(resumed)?.points).toEqual([1, 2]);
  });

  it('resumes with the same board, hand and next draw', () => {
    expect(loadAttempt()).toBeNull();
    const run = attempt();
    expect(run.game.board[0]).toBeTruthy();
    expect(saveAttempt(run)).toBe(true);
    const saved = loadAttempt()!;
    expect(saved).toEqual(run);
    expect(placeStone(saved.game, 0, 1)).toEqual(placeStone(run.game, 0, 1));
  });

  it('preserves multiple board formations and clears their history on a restart', () => {
    const run = attempt();
    run.game.reflectionPairs = [0, 4];
    run.game.spectrumMills = [0, 4, 8, 2, 6, 10];
    run.game.reflectionAwarded = run.game.spectrumAwarded = true;
    for (const id of ['spectrum', 'reflection'] as const) {
      run.game.roundFormationCounts[id] = run.game.formationCounts[id] = 2;
    }
    expect(saveAttempt(run)).toBe(true);
    const saved = loadAttempt()!;
    expect(saved).toEqual(run);
    const restarted = restartRound(saved.game);
    expect(restarted.reflectionPairs).toBeUndefined();
    expect(restarted.spectrumMills).toBeUndefined();
    expect(restarted.formationCounts).toMatchObject({ reflection: 0, spectrum: 0 });
  });

  it('carries old formation progress over without confusing the new relic with Reflection', () => {
    const run = attempt();
    run.game.mastery.reflection = 5;
    run.game.progress!.practice.reflection = 2;
    run.game.progress!.breakthroughs.reflection = 2;
    run.game.reflectionAwarded = true;
    saveAttempt(run);
    const [key, raw] = [...storage.entries()][0];
    const old = JSON.parse(raw.replaceAll('reflection', 'equilibrium'));
    old.version = 1;
    storage.set(key, JSON.stringify(old));
    const migrated = loadAttempt()!;
    expect(migrated).toEqual(run);
    migrated.game.relics = ['equilibrium'];
    migrated.game.memory.equilibriumActive = true;
    saveAttempt(migrated);
    expect(loadAttempt()).toEqual(migrated);
  });

  it('keeps earned Linked Mill practice in old saves and their restart snapshots', () => {
    const run = attempt();
    const g = run.game;
    // Six completions on entry, nine now, plus two bought levels throughout.
    g.measureStart!.progress.practised.linked = 1;
    g.measureStart!.progress.practice.linked = 2;
    g.measureStart!.progress.studied.linked = 2;
    g.progress!.practised.linked = 2;
    g.progress!.practice.linked = 1;
    g.progress!.studied.linked = 2;
    g.mastery.linked = 5;
    saveAttempt(run);
    const [key, raw] = [...storage.entries()][0];
    storage.set(key, JSON.stringify({ ...JSON.parse(raw), version: 2 }));
    const resumed = loadAttempt()!;
    expect(resumed.game.mastery.linked).toBe(6);
    expect(resumed.game.progress!.practice.linked).toBe(0);
    expect(resumed.game.progress!.practised.linked).toBe(3);
    expect(resumed.game.progress!.studied.linked).toBe(2);
    const restarted = restartRound(resumed.game);
    expect(restarted.mastery.linked).toBe(5);
    expect(restarted.progress!.practice.linked).toBe(0);
    saveAttempt(resumed);
    expect(loadAttempt()).toEqual(resumed);
  });

  it('keeps Spectrum and Bridge completions when resuming or restarting an older Measure', () => {
    const run = attempt();
    const game = run.game;
    // Two of each on entry, with a Spectrum study and a Bridge level from The Keystone.
    const start = game.measureStart!.progress;
    start.practice.spectrum = 2;
    start.practised.bridge = 1;
    start.studied.spectrum = 1;
    start.granted.bridge = 1;
    // Five Spectrums and four Bridges by the time the game was saved.
    const now = game.progress!;
    now.practised.spectrum = 1;
    now.practice.spectrum = 2;
    now.practised.bridge = 2;
    now.studied.spectrum = 1;
    now.granted.bridge = 1;
    game.mastery.spectrum = 3;
    game.mastery.bridge = 4;
    saveAttempt(run);
    const [key, raw] = [...storage.entries()][0];
    storage.set(key, JSON.stringify({ ...JSON.parse(raw), version: 3 }));

    const resumed = loadAttempt()!;
    expect(resumed.game.mastery).toMatchObject({ spectrum: 4, bridge: 3 });
    expect(resumed.game.progress).toMatchObject({
      practice: { spectrum: 1, bridge: 1 }, practised: { spectrum: 2, bridge: 1 },
      studied: { spectrum: 1 }, granted: { bridge: 1 },
    });
    const restarted = restartRound(resumed.game);
    expect(restarted.mastery).toMatchObject({ spectrum: 3, bridge: 2 });
    expect(restarted.progress?.practice).toMatchObject({ spectrum: 0, bridge: 2 });
    saveAttempt(resumed);
    expect(loadAttempt()).toEqual(resumed);
  });

  it('restores the standard target in a saved Hollow Ninth without restarting it', () => {
    const run = attempt();
    const game = run.game;
    game.round = game.challenge.measure.round = 9;
    game.challenge.measure.omens = ['hollow'];
    game.target = 2050;
    game.targetExact = '2050';
    expect(saveAttempt(run)).toBe(true);
    expect(loadAttempt()?.game).toEqual({ ...game, target: 12500, targetExact: '12500' });
  });

  it('preserves exact scoring beats across a save and reload', () => {
    const run = attempt();
    const { result, record } = simpleMill();
    expect(totalOf(record.beats)).toBeGreaterThan(0n);
    expect(saveAttempt({ ...run, game: result.state, bestActions: [record] })).toBe(true);
    const restored = loadAttempt()!.bestActions![0];
    expect(restored).toEqual(record);
    expect(totalOf(restored.beats)).toBe(BigInt(record.total));
  });

  it('shares the last and best receipt on reload without duplicating its beats', () => {
    const { result, record } = simpleMill();
    saveAttempt({ ...attempt(), game: result.state, lastAction: record, bestActions: [record] });
    expect(JSON.parse([...storage.values()][0]).attempt.lastAction).toBe('best');
    const saved = loadAttempt()!;
    expect(saved.lastAction).toEqual(record);
    expect(saved.lastAction).toBe(saved.bestActions![0]);
  });

  it('preserves a zero-point discard and drops a stale or damaged receipt without losing the game', () => {
    const run = attempt();
    const result = discardStone({ ...run.game, relics: ['the-pelican'] }, 0);
    const record = {
      beats: reckon(result), board: result.snapshot!.board, before: run.game.scoreExact, after: result.state.scoreExact,
      total: '0', round: 1, action: 2, motion: result.motion!, mastery: result.state.mastery,
    };
    const game = { ...run, game: result.state, actionCount: 2 };
    expect(record.beats.length).toBeGreaterThan(0);
    saveAttempt({ ...game, lastAction: record });
    expect(loadAttempt()?.lastAction).toEqual(record);
    for (const patch of [{ total: '1' }, { round: 2 }, { after: '1' }, { action: 3 }]) {
      saveAttempt({ ...game, lastAction: { ...record, ...patch } });
      expect(loadAttempt()).toEqual(game);
    }
  });

  it('saves the run if only the extra receipt exceeds the storage limit', () => {
    const run = attempt();
    const { result, record: lastAction } = simpleMill();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => {
        if (JSON.parse(value).attempt.lastAction) throw new Error('Quota exceeded');
        storage.set(key, value);
      },
    });
    const game = { ...run, game: result.state };
    expect(saveAttempt({ ...game, lastAction })).toBe(true);
    expect(loadAttempt()).toEqual(game);
  });

  it('keeps Workshop offers and the next Measure', () => {
    const run = attempt();
    const game = endRound({ ...run.game, score: run.game.target, scoreExact: run.game.targetExact });
    expect(game.phase).toBe('shop');
    saveAttempt({ ...run, game });
    const saved = loadAttempt()!;
    expect(saved.game.shop).toEqual(game.shop);
    expect(leaveShop(saved.game)).toEqual(leaveShop(game));
  });

  it('rejects damaged game data before Continue and leaves the original save intact', () => {
    const run = attempt();
    saveAttempt(run);
    const [key, raw] = [...storage.entries()][0];
    for (const change of [
      { relics: ['missing-relic'] }, { scoreExact: 1 }, { hand: [null] },
      { hand: [{ ...run.game.hand[0], enhancements: ['unknown'] }] },
      { bag: [...run.game.bag, run.game.hand[0]] },
      { engravings: run.game.engravings.map((marks, i) => i ? marks : ['unknown']) },
      { phase: 'shop', shop: { stock: [] } },
    ]) {
      const data = JSON.parse(raw);
      Object.assign(data.attempt.game, change);
      const corrupted = JSON.stringify(data);
      storage.set(key, corrupted);
      expect(loadAttempt()).toBeNull();
      expect(storage.get(key)).toBe(corrupted);
    }
  });

  it('recovers the run and intact records when an optional score receipt is damaged', () => {
    const run = attempt();
    const { record } = simpleMill();
    saveAttempt({ ...run, bestActions: [record, record] });
    const [key, raw] = [...storage.entries()][0];
    const data = JSON.parse(raw);
    const mill = data.attempt.bestActions[0].beats.find((b: { kind: string }) => b.kind === 'mill');
    for (const points of [{ $points: 'oops' }, 20, { $points: '999' }]) {
      mill.points = points;
      storage.set(key, JSON.stringify(data));
      expect(loadAttempt()).toEqual({ ...run, bestActions: [record] });
    }
  });

  it('keeps the newer tab’s checkpoint on autosave, Abandon and a stale ending', () => {
    const first = new AttemptSlot();
    const other = new AttemptSlot();
    expect(first.open()).toBeNull();
    const run = attempt();
    expect(first.save(run)).toBe(true);
    expect(other.open()).toEqual(run);
    const later = { ...run, game: placeStone(run.game, 0, 1).state, actionCount: 2 };
    expect(other.save(later)).toBe(true);
    expect(loadAttempt()).toEqual(later);
    expect(first.changed()).toBe(true);
    expect(first.save(run)).toBe(false);
    expect(first.save(null)).toBe(false);
    expect(first.abandon()).toBe(true);
    expect(first.save({ ...run, game: { ...run.game, phase: 'defeat' } })).toBe(false);
    expect(loadAttempt()).toEqual(later);
    expect(other.save(null)).toBe(true);
    expect(first.save(run)).toBe(false);
    expect(loadAttempt()).toBeNull();
    expect(first.open()).toBeNull();
    expect(first.save(run)).toBe(true);
  });

  it('can retry a refused write, but never overwrites a save it could not read', () => {
    const tab = new AttemptSlot();
    const run = attempt();
    const actual = localStorage;
    saveAttempt(run);
    vi.stubGlobal('localStorage', undefined);
    expect(tab.open()).toBeNull();
    expect(tab.abandon()).toBe(true);
    vi.stubGlobal('localStorage', actual);
    expect(tab.save(null)).toBe(false);
    expect(tab.open()).toEqual(run);
    vi.stubGlobal('localStorage', undefined);
    expect(tab.save({ ...run, purchases: 1 })).toBe(false);
    expect(tab.abandon()).toBe(false);
    vi.stubGlobal('localStorage', actual);
    expect(tab.save({ ...run, purchases: 1 })).toBe(true);
    expect(loadAttempt()?.purchases).toBe(1);
  });

  it('keeps playing after a record score even if its replay exceeds the quota', () => {
    const tab = new AttemptSlot();
    tab.open();
    const { result, record } = simpleMill();
    const run = { ...attempt(), game: result.state };
    const actual = localStorage;
    vi.stubGlobal('localStorage', { ...actual, setItem(key: string, text: string) {
      if (text.includes('"beats"')) throw Error('quota');
      actual.setItem(key, text);
    } });
    expect(tab.save({ ...run, bestActions: [record], lastAction: record })).toBe(true);
    expect(loadAttempt()).toEqual(run);
    expect(tab.changed()).toBe(false);
    vi.stubGlobal('localStorage', actual);
    expect(tab.save({ ...run, bestActions: [record], lastAction: record })).toBe(true);
    expect(loadAttempt()?.lastAction).toEqual(record);
  });

  it('clears abandoned and finished runs', () => {
    const run = attempt();
    for (const phase of ['victory', 'defeat', null] as const) {
      saveAttempt(run);
      saveAttempt(phase ? { ...run, game: { ...run.game, phase } } : null);
      expect(storage.size).toBe(0);
    }
  });

  it('ignores damaged or incompatible saves and handles blocked storage', () => {
    saveAttempt(attempt());
    const [key] = storage.keys();
    for (const value of ['{', '{"version":1}', JSON.stringify({ version: 5, attempt: attempt() })]) {
      storage.set(key, value);
      expect(loadAttempt()).toBeNull();
    }
    vi.stubGlobal('localStorage', undefined);
    expect(loadAttempt()).toBeNull();
    expect(saveAttempt(attempt())).toBe(false);
  });
});
