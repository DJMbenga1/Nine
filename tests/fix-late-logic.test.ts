import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { tinyPage, type Tiny } from './tinyDom';
import { asOrdinary, stone } from './helpers';
import type { Attempt } from '../src/attempt';
import type { Color, GameState, MeasureChallenge } from '../src/game/types';

const kept = new Map<string, string>();
vi.stubGlobal('localStorage', {
  getItem: (key: string) => kept.get(key) ?? null,
  setItem: (key: string, value: string) => kept.set(key, value),
  removeItem: (key: string) => kept.delete(key),
});

const { egSettingsPlate } = await import('../src/art/engraved/plates/settings');
const { loadAttempt, saveAttempt } = await import('../src/attempt');
const { bestActions, noteAction, resetBest } = await import('../src/bestActions');
const { showConcession } = await import('../src/coldFloorView');
const { laidWords, momentsOf, paperBoard } = await import('../src/copyistView');
const F = await import('../src/firstGame');
const { boardOf, completeMillIds, pointAt } = await import('../src/game/board');
const { FIRES } = await import('../src/game/fires');
const { playStep, setOut } = await import('../src/game/disputes');
const { createRun, closedNow, invertWorld, measureOf, placeStone, placementTargets, previewInvert } = await import('../src/game/game');
const { inkDue } = await import('../src/game/instruments');
const { INTRINSIC_IDS } = await import('../src/game/intrinsic');
const { createPlaylog } = await import('../src/playlog');
const { reckon } = await import('../src/reckoning');
const { swallowToldPress } = await import('../src/view');

// The main loop and the Codex are drawn into a page: what they do there is read from the source.
const { readFileSync } = await import('node:fs' as string);
const read = (path: string): string => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
/** From one line to the next one that begins as `end` does. */
const between = (text: string, head: string, end: string): string => {
  const start = text.indexOf(head);
  expect(start, head).toBeGreaterThanOrEqual(0);
  return text.slice(start, text.indexOf(end, start));
};

beforeEach(() => { kept.clear(); F.resetFirstGame(); resetBest(); });

describe('the Codex’s margin', () => {
  it('closes a note being written when another page is chosen, as the arrows do', () => {
    const chosen = between(read('src/reader.ts'), "root.addEventListener('change'", '\n  });');
    for (const reset of ["marked = '';", 'writing = false;']) {
      expect(chosen).toContain(reset);
      expect(chosen.indexOf(reset)).toBeLessThan(chosen.indexOf("render('select')"));
    }
  });
});

describe('the leaf under Settings', () => {
  it('rules off the edition’s corner only when there is an edition to choose, whichever was drawn first', () => {
    for (const music of [true, false]) {
      const without = egSettingsPlate(music, false);
      const withIt = egSettingsPlate(music, true);
      expect(withIt).not.toBe(without);
      expect(withIt.length).toBeGreaterThan(without.length);
      expect(egSettingsPlate(music, false)).toBe(without);
    }
    expect(read('src/view.ts')).toContain('egSettingsPlate(model.musicSupplied, choosesEdition(model))');
  });
});

describe('the words that are kept in files', () => {
  it('leaves the credits’ paragraphs to wrap at the width they are shown in', () => {
    const lines = read('public/music/CREDITS.txt').split('\n').filter(Boolean);
    // Shown with their breaks, so a line of prose may only end where its paragraph does.
    for (const line of lines) if (!line.startsWith('https://')) expect(line).toMatch(/^[A-Z0-9]/);
    for (const [open, close] of [['The chamber instruments', 'Attribution 3.0.'], ['Recordings were', 'for this game.'], ['The recorded pieces', '(MIT License).']]) {
      expect(lines.filter((line) => line.startsWith(open) && line.endsWith(close)), open).toHaveLength(1);
    }
  });

  it('counts the natures the same in the press release as in the figures', () => {
    const natures = INTRINSIC_IDS.filter((id) => id !== 'stone').length;
    expect(natures).toBe(14);
    expect(read('docs/marketing.md')).toContain('fourteen natures of stone');
    for (const page of ['docs/marketing.md', 'press.html']) expect(read(page)).not.toMatch(/(twelve|thirteen|fifteen|sixteen) natures|187 relics|25 engravings|17 inscriptions/);
  });
});

describe('the nine positions', () => {
  it('are counted in words, and as all nine once they are', () => {
    expect([0, 1, 5, 9].map(laidWords)).toEqual([
      'None of the nine positions put back together', 'One of the nine positions put back together',
      'Five of the nine positions put back together', 'All nine positions put back together',
    ]);
    expect(read('src/copyistView.ts')).not.toContain('${laid.length} of nine');
  });
});

describe('The Smaragdine Tablet', () => {
  /** Red stones at the points given, and one Affliction edited in. */
  const table = (at: number[], edit: Partial<MeasureChallenge>): GameState => {
    const base = asOrdinary(createRun(101, { keepsakes: false }));
    const measure = { ...measureOf(base)!, sealed: [], severed: [], dormant: [], bound: [], insulated: [], fracture: [], cracked: [], seals: [], unstable: [], stained: [], locked: [], discord: [], alternating: [], vanished: [], omens: [], ...edit };
    const board = base.board.map((_, pos) => (at.includes(pos) ? stone({ id: `b${pos}` }) : null));
    return { ...base, relics: ['the-inverted-world'], auspices: [], actions: 9, target: 99999, targetExact: '99999', board, completedMills: completeMillIds(board),
      challenge: { ...base.challenge, measure: measure as MeasureChallenge } };
  };

  it('sets no stone down on an empty point that Instability has shut', () => {
    const shut = table([0, 9], { unstable: [4], steps: 3 });
    expect([...closedNow(shut)]).toEqual([4]);
    expect(placementTargets(shut, 0)).not.toContain(4);
    expect(previewInvert(shut)).toMatchObject({ reason: 'closed', illegal: [4], score: null });
    expect(invertWorld(shut).ok).toBe(false);
    // Open again three actions later, it takes the stone.
    expect(previewInvert(table([0, 9], { unstable: [4], steps: 6 })).reason).toBeNull();
  });

  it('sets none down on a cracked point left empty', () => {
    const cracked = table([0, 9], { fracture: [4], cracked: [4] });
    expect(previewInvert(cracked)).toMatchObject({ reason: 'closed', illegal: [4] });
    expect(invertWorld(cracked).ok).toBe(false);
  });

  it.each([[0, 4], [4]])('cannot turn a stone off a closed occupied point (%i)', (...points) => {
    const held = table(points, { unstable: [4], steps: 3 });
    expect(closedNow(held).has(4)).toBe(true);
    expect(previewInvert(held)).toMatchObject({ reason: 'closed', illegal: [4] });
    expect(invertWorld(held).ok).toBe(false);
  });
});

describe('a press that has said its piece', () => {
  it('does not swallow the click a number key makes, and still swallows its own', () => {
    const root = new EventTarget();
    const told = swallowToldPress(root);
    let acted = 0;
    root.addEventListener('click', () => (acted += 1));
    const click = (detail: number) => root.dispatchEvent(Object.assign(new Event('click', { cancelable: true }), { detail }));
    // A stone dragged to the board: its release ends on another element, and no click comes.
    told();
    click(0);
    expect(acted).toBe(1);
    // The release that does bring one is still told, and not acted on.
    click(1);
    expect(acted).toBe(1);
    click(1);
    expect(acted).toBe(2);
  });
});

describe('an Attempt put away', () => {
  it('keeps what he has yet to mention of a room or a leaf, with the Attempt that found it', () => {
    const run: Attempt = { game: placeStone(createRun(42), 0, 0).state, playlog: createPlaylog(), chain: 0, chainHeld: false, bestChain: 0, actionCount: 1, purchases: 0 };
    run.playlog.freshLeaf = 'figure';
    run.playlog.freshRoom = 'orrery';
    expect(saveAttempt(run)).toBe(true);
    expect(loadAttempt()?.playlog).toMatchObject({ freshLeaf: 'figure', freshRoom: 'orrery' });
  });

  it('hands nothing to the next: no news of his and no ending waits outside the Attempt', () => {
    const main = read('src/main.ts');
    for (const held of ['pendingEndings', 'let freshLeaf', 'let freshRoom']) expect(main).not.toContain(held);
    // The endings are read off the victory whose record is on show.
    const closing = between(main, 'function advanceFinale()', '\n}');
    expect(closing).toMatch(/screen === 'defeat'\) showLeaves\(owedLeaves\(\)\);/);
    expect(closing).toMatch(/screen === 'victory'\) showLeaves\(\[\.\.\.owedLeaves\(\), \.\.\.endingsFor\(session\.game\?\.degree \?\? 0\)\]\);/);
    // A leaf read already, at a victory gone Beyond, is not told of as news.
    expect(between(main, 'function arrive(', '\n}')).toContain('owedLeaves().includes(freshLeaf)');
  });
});

describe('what he told you', () => {
  const read9 = (saved: object) => {
    kept.set('ninefold-first-game-v1', JSON.stringify({ won: 5, streak: 5, secret: true, ...saved }));
    F.resetFirstGame();
    tinyPage();
    let down = 0;
    showConcession(() => {}, () => { down += 1; }, () => {});
    const dialog = () => document.querySelectorAll('dialog')[0] as unknown as Tiny;
    for (let i = 0; i < 4; i++) dialog().querySelector('[data-on]')!.press();
    return { keys: () => dialog().querySelectorAll('.bell-keys button').map((key) => key.textContent), dialog, down: () => down };
  };
  afterEach(() => { vi.useRealTimers(); });

  it('ends with the way down the first time, and only closes when read again on the Cold Floor', () => {
    const first = read9({ told: false });
    expect(first.keys()).toEqual(['Go down with him', 'Not yet']);
    first.dialog().querySelector('[data-down]')!.press();
    expect(first.down()).toBe(1);
    const again = read9({ told: true, laid: true });
    expect(again.keys()).toEqual(['Close']);
    expect((document.activeElement as unknown as Tiny).textContent).toBe('Close');
  });
});

describe('a best action on The Firmament', () => {
  /** A red stone set on the outer ring turns it one place, and closes the north meridian as it settles. */
  const meridian = () => {
    const base = asOrdinary(createRun(7, { board: 'firmament', challenges: false, keepsakes: false }));
    const paint = (color: Color, id: string) => stone({ id, color });
    const state = { ...base, auspices: [], target: 999999, targetExact: '999999', board: base.board.slice(), hand: base.hand.slice() };
    state.board[9] = paint('red', 'mid');
    state.board[17] = paint('red', 'in');
    state.hand[0] = { ...state.hand[0], color: 'red' };
    const result = placeStone(state, 0, 0);
    const record = { beats: reckon(result), board: result.snapshot!.board, turns: result.snapshot!.turns, before: '0', after: result.score!.exact, total: result.score!.exact,
      round: 1, action: 1, motion: result.motion!, mastery: result.state.mastery };
    return { result, record };
  };

  it('is drawn with the rings as they stood when it scored', () => {
    const { result, record } = meridian();
    expect(result.score!.mills.map(({ millId }) => millId)).toEqual([12]);
    expect(record.turns).toEqual([1, 0, 0]);
    expect(noteAction(record, 'firmament')).toBe(true);
    resetBest();
    const [saved] = bestActions();
    expect(saved.turns).toEqual([1, 0, 0]);
    const [moment] = momentsOf(saved);
    expect(moment.lines).toEqual([12]);
    // The stone's own point, not the one that stands there at rest.
    expect([...moment.lit].sort((a, b) => a - b)).toEqual([pointAt(0, 1, [1, 0, 0]), 9, 17]);
    expect(boardOf('firmament').mills[12]).toContain(1);
    const drawn = paperBoard('firmament', saved.board, { lit: moment.lit, lines: moment.lines, turns: saved.turns });
    expect(drawn.match(/paper-point lit/g)).toHaveLength(3);
    const sheet = read('src/copyistView.ts');
    expect(sheet).toMatch(/lines: moment\?\.lines \?\? \[\], turns: record\.turns/);
    expect(between(read('src/main.ts'), 'session.reckoning = {', '};')).toContain('turns: result.snapshot.turns');
  });

  it('is still read from an older record, and not from rings that make no sense', () => {
    const { record } = meridian();
    noteAction(record, 'firmament');
    const saved = JSON.parse(kept.get('ninefold-best-actions-v1')!);
    const count = (turns: unknown, boardId = 'firmament') => {
      kept.set('ninefold-best-actions-v1', JSON.stringify([{ ...saved[0], turns, boardId }]));
      resetBest();
      return bestActions().length;
    };
    expect(count(undefined)).toBe(1);
    expect(count([7, 0, 3])).toBe(1);
    for (const bad of [[1, 0], [1, 0, 9], 'round', null]) expect(count(bad), JSON.stringify(bad)).toBe(0);
    expect(count([1, 0, 0], 'classic')).toBe(0);
  });
});

describe('the sounds after a call', () => {
  it('wake from Safari’s interrupted state as from a suspended one, and never from a closed one', async () => {
    vi.resetModules();
    const node = (): unknown => new Proxy(() => {}, { get: (_, key) => (key === 'then' ? undefined : node()), set: () => true, apply: () => node() });
    let resumed = 0;
    const ctx = { state: 'running', destination: {}, currentTime: 0, createDynamicsCompressor: node, createGain: node, createBiquadFilter: node,
      resume: () => { resumed += 1; return Promise.reject(new Error('not yet')); } };
    vi.stubGlobal('window', { AudioContext: function AudioContext() { return ctx; } });
    const { audioContext, existingContext } = await import('../src/audio');
    audioContext();
    expect(resumed).toBe(0);
    for (const [state, wakes] of [['suspended', 1], ['interrupted', 1], ['closed', 0], ['running', 0]] as const) {
      ctx.state = state;
      resumed = 0;
      existingContext();
      expect(resumed, state).toBe(wakes);
      audioContext();
      expect(resumed, state).toBe(wakes * 2);
    }
  });
});

describe('the fire of Memory', () => {
  it('draws its ink with the second, fourth and sixth actions, for every action there is a placement or a slide', () => {
    const fire = FIRES.find(({ id }) => id === 'memory')!;
    let state = setOut(fire.set);
    const drawn: number[] = [];
    for (let action = 1; action <= fire.set.actions; action++) {
      if (inkDue(state.instrument)) drawn.push(action);
      const step = [...state.hand.map((_, place) => ({ place })), ...state.board.flatMap((one, from) => (one ? [{ from }] : []))]
        .flatMap((from) => boardOf('labyrinth').points.map(({ id: to }) => playStep(state, { ...from, to } as Parameters<typeof playStep>[1])))
        .find((played) => played && played.result.state.instrument.strokes === action);
      expect(step, `action ${action}`).toBeTruthy();
      expect(step!.result.state.actions).toBe(fire.set.actions - action);
      state = step!.result.state;
    }
    expect(drawn).toEqual([2, 4, 6]);
  });
});
