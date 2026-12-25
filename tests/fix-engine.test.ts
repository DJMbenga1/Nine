import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { grantFound, loadAttempt, saveAttempt, type Attempt } from '../src/attempt';
import { figureLines, figureOf } from '../src/game/ash';
import { boardOf, completeMillIds, emptyBoard } from '../src/game/board';
import { lineAccepts } from '../src/game/challenge';
import { ORDINARY_COLORS } from '../src/game/color';
import { choose, openTable, ownerOf, stonesOf, takeAct, takeGift, type PairTable } from '../src/game/correspondence';
import { tallyOf } from '../src/game/feats';
import {
  allStones, buyStock, challengeFor, createRun, discardStone, drawChalk, editMeasure, endRound, grantEngraving, leaveShop,
  placeStone, placementTargets, previewPlace, restartRound, returnRelic, setTarget, unlockAffliction,
} from '../src/game/game';
import { chimeraNature } from '../src/game/intrinsic';
import { lockOmen } from '../src/game/omen-draw';
import type { ActionResult, Color, GameState, IntrinsicId, OmenId, RelicId, Stone } from '../src/game/types';
import { eligibleRelic } from '../src/game/workshop';
import { firstLesson } from '../src/lesson';
import { createPlaylog } from '../src/playlog';
import { reckon, totalOf } from '../src/reckoning';
import { handCard, positionTip, tipHtml, type Model } from '../src/view';
import { asOrdinary, stone } from './helpers';

const paint = { r: 'red', b: 'blue', g: 'green' } as const;
interface Setup { relics?: RelicId[]; board?: Record<number, Partial<Stone>>; hand?: Partial<Stone>[]; patch?: Partial<GameState> }

/** A quiet Classic board. `layout` reads "r0 r1 b4": a color and a point for each stone. */
function table(layout: string, { relics = [], board = {}, hand = [{}, {}, {}], patch = {} }: Setup = {}): GameState {
  const run = asOrdinary(createRun(7, { challenges: false, keepsakes: false }));
  const cells = emptyBoard(boardOf('classic'));
  for (const word of layout.split(' ').filter(Boolean)) {
    const pos = Number(word.slice(1));
    cells[pos] = stone({ id: `b${pos}`, color: paint[word[0] as keyof typeof paint], ...board[pos] });
  }
  return {
    ...run, board: cells, hand: hand.map((extra, i) => stone({ id: `h${i}`, ...extra })), relics,
    completedMills: completeMillIds(cells, run.engravings, boardOf('classic')), auspices: [],
    target: 1_000_000, targetExact: '1000000', actions: 12, ...patch,
  };
}

/** Play it, and check on the way that the preview, the result and the receipt all agree. */
function place(state: GameState, pos: number, index = 0): ActionResult {
  const preview = previewPlace(state, index, pos);
  const result = placeStone(state, index, pos);
  expect(result.ok).toBe(true);
  expect(result.score ?? null).toEqual(preview ?? null);
  expect(totalOf(reckon(result))).toBe(BigInt(result.score?.exact ?? 0));
  return result;
}
const flat = (result: ActionResult, relic: RelicId) => result.score!.mills[0].flats.find((entry) => entry.relic === relic)?.amount;
const under = (state: GameState, ...omens: OmenId[]): GameState => editMeasure(state, (measure) => ({ ...measure, kind: 'omen', omens }));

describe('Correspondence', () => {
  /** What each side's Chimera s01 is in every Measure, played out by the partner's own choices. */
  function natures(seed: number, measures: number): Record<'you' | 'them', (IntrinsicId | undefined)[]> {
    const seen: Record<'you' | 'them', (IntrinsicId | undefined)[]> = { you: [], them: [] };
    let pair: PairTable = openTable(seed, 'geometer', 'classic', 'astrolabe');
    while (pair.round <= measures && pair.phase === 'play') {
      if (seen.you.length < pair.round) for (const who of ['you', 'them'] as const) {
        const chimera = stonesOf(pair, who).find((entry) => entry.chimera && entry.id.endsWith('s01'))!;
        expect(ownerOf(chimera)).toBe(who);
        seen[who].push(chimera.intrinsic);
      }
      // Any score keeps the Measure.
      pair = { ...pair, state: { ...pair.state, scoreExact: '99999' } };
      pair = takeAct(pair, choose(pair, pair.turn)!)!.table;
      while (pair.phase === 'gifts') pair = takeGift(pair, 0)!;
    }
    return seen;
  }

  it('gives a Chimera its next nature each Measure, and the partner’s copy the same one', () => {
    const { you, them } = natures(1, 4);
    expect(you).toEqual([1, 2, 3, 4].map((round) => chimeraNature(1, 's01', round)));
    expect(new Set(you).size).toBe(4);
    expect(them).toEqual(you);
  });
});

describe('a saved Attempt', () => {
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
  const attempt = (game: GameState): Attempt => ({ game, playlog: createPlaylog(), chain: 0, chainHeld: false, bestChain: 0, actionCount: 1, purchases: 0 });
  const resumed = (game: GameState): GameState => { expect(saveAttempt(attempt(game))).toBe(true); return loadAttempt()!.game; };

  it('keeps a target The Unfinished Figure has lowered under The Hollow, and still mends an old one', () => {
    const ninth = (...omens: OmenId[]) => under({ ...createRun(41, { degree: 18 }), round: 9, target: 10000, targetExact: '10000' }, ...omens);
    expect(resumed(ninth('unfinished-figure', 'hollow'))).toMatchObject({ target: 10000, targetExact: '10000' });
    expect(resumed(ninth('hollow'))).toMatchObject({ target: 12500, targetExact: '12500' });
  });

  it('holds the figure a Measure was laid with, and loads one from before it was written down', () => {
    const game = invited(6);
    expect(resumed(game).challenge.measure.figure).toEqual(game.challenge.measure.figure);
    const { figure: _, ...older } = game.challenge.measure;
    const old = resumed({ ...game, challenge: { ...game.challenge, measure: older } });
    expect(figureOf(old, [])!.lines).toEqual(figureLines('classic', 6 + 9));
  });

  it('never gives an Attempt begun as The First Lesson what it would not have had played straight through', () => {
    const found = { bell: true, lamp: true };
    const run = (lesson: boolean, game: GameState): Attempt => {
      const saved = attempt({ ...game, pool: { relics: ['the-ninth-lamp'], inscriptions: [], engravings: [] } });
      saved.playlog.lesson = lesson;
      grantFound(saved, found);
      return saved;
    };
    const lesson = firstLesson();
    expect(run(true, lesson).game).not.toHaveProperty('lamplight');
    expect(run(true, lesson).game).not.toHaveProperty('reservation');
    // The lesson's own flag goes after the third Measure.
    const { lesson: _, ...later } = lesson;
    expect(run(true, { ...later, round: 4 }).game).not.toHaveProperty('lamplight');
    expect(run(true, { ...later, round: 4 }).game).not.toHaveProperty('reservation');
    expect(run(false, createRun(3)).game).toMatchObject({ lamplight: { used: false }, reservation: { used: false } });
  });
});

describe('The Borrowed Shelf', () => {
  it.each([
    ['trinity', 'r0 b1', { color: 'green' as Color }, 2, 0],
    ['the-empty-seat', 'r0', {}, 2, 0],
    ['the-crooked-rule', 'r0 r1', {}, 7, 16],
  ] as const)('pays nothing elsewhere for a line %s lets stand when it comes back', (relic, layout, last, pos, line) => {
    let state = under(table(`${layout} r16 r17`, { relics: [relic], hand: [last, {}, { color: 'blue' }] }), 'borrowed-shelf');
    const bare = place(state, pos);
    expect(bare.score?.mills ?? []).toEqual([]);
    const mill = place(bare.state, 18, bare.state.hand.findIndex((entry) => entry.id === 'h1'));
    expect(mill.score!.mills).toHaveLength(1);
    state = returnRelic(mill.state, relic)!;
    // The line stands, and has not scored.
    expect(state.completedMills).toHaveLength(2);
    const elsewhere = place(state, 12, state.hand.findIndex((entry) => entry.id === 'h2'));
    expect(elsewhere.score?.mills ?? []).toEqual([]);
    // Broken and formed again, it scores.
    const broken = { ...state, board: state.board.map((entry, at) => (at === pos ? null : entry)), completedMills: state.completedMills.filter((id) => id !== line), hand: [stone({ id: 'again', ...last })] };
    expect(place(broken, pos).score!.mills.map((entry) => entry.millId)).toEqual([line]);
  });
});

describe('The Automaton', () => {
  it('does not count a Chalk stone, which it does not write down either', () => {
    let state = table('', { relics: ['chalk'], patch: { instrumentId: 'automaton', actions: 10 } });
    state = place(place(state, 0).state, 4).state;
    expect(state.actions).toBe(8);
    const chalk = drawChalk(state, 18);
    expect(chalk.ok).toBe(true);
    expect(chalk.refunded).toBeFalsy();
    expect(chalk.state.actions).toBe(8);
    expect(chalk.state.instrument.placements).toBe(2);
    // The third placement still gains one.
    expect(place(chalk.state, 13).state.actions).toBe(8);
  });
});

describe('Last Rites', () => {
  /** Measure II, opened after buying a stone, with another held over by an Anchor. */
  function prepared(seed: number): { state: GameState; bought: string; anchored: string } {
    let state = createRun(seed, { keepsakes: false });
    const pos = placementTargets(state, 0)[0];
    const anchored = state.hand[0].id;
    state = placeStone(grantEngraving(state, pos, 'anchor'), 0, pos).state;
    state = { ...endRound(setTarget(state, 0)), money: 99 };
    state = buyStock(state, 0).state;
    const bought = state.reserved![0];
    return { state: { ...leaveShop(state), relics: ['last-rites'] }, bought, anchored };
  }
  const opens = (state: GameState, ...ids: string[]) => ids.every((id) => state.hand.some((entry) => entry.id === id));

  it('opens the hand again with the stone bought in the Workshop and the one an Anchor held', () => {
    for (let seed = 1; seed <= 12; seed++) {
      const { state, bought, anchored } = prepared(seed);
      expect(opens(state, bought, anchored)).toBe(true);
      // The last action spent, below the target.
      const failed = discardStone({ ...state, actions: 1, target: 999999, targetExact: '999999' }, 0);
      expect(failed.replayed).toBe(true);
      expect(opens(failed.state, bought, anchored)).toBe(true);
      // And again with a second copy.
      expect(opens(restartRound(failed.state), bought, anchored)).toBe(true);
    }
  });

  it('opens Measure I with the stone the starting relic chose', () => {
    let chosen = 0;
    for (let seed = 1; seed <= 40; seed++) {
      const state = createRun(seed);
      const ids = state.memory.reserved ?? [];
      if (!ids.length) continue;
      chosen++;
      expect(opens(state, ...ids)).toBe(true);
      expect(opens(restartRound(state), ...ids)).toBe(true);
    }
    expect(chosen).toBeGreaterThan(5);
  });

  it('restarts a Measure saved before the two lists were kept', () => {
    const { state } = prepared(3);
    const { reserved: _, anchored: __, ...memory } = state.memory;
    expect(restartRound({ ...state, memory }).hand).toHaveLength(state.hand.length);
  });
});

/** An Attempt with The Unfinished Figure invited, at the Ninth. */
function invited(seed: number, degree = 0, board: GameState['boardId'] = 'classic'): GameState {
  let state = createRun(seed, { degree, board, invited: 'unfinished-figure', keepsakes: false });
  for (const round of [3, 6, 9]) state = lockOmen(state, round);
  return { ...state, round: 9, challenge: { ...state.challenge, measure: challengeFor(state, 9) } };
}

describe('The Unfinished Figure', () => {
  it('draws only lines that can be formed among the marks of its Measure', () => {
    let moved = 0;
    for (const board of ['classic', 'nexus', 'fractured'] as const) for (const degree of [0, 18]) for (let seed = 1; seed <= 60; seed++) {
      const state = invited(seed, degree, board);
      const { measure } = state.challenge;
      const geometry = boardOf(board);
      const { lines } = figureOf(state, [])!;
      expect(new Set(lines).size).toBe(4);
      for (const id of lines) {
        expect(geometry.mills[id].some((pos) => measure.sealed.includes(pos))).toBe(false);
        expect(ORDINARY_COLORS.some((color) => lineAccepts(geometry, id, color, measure))).toBe(true);
      }
      if (String(lines) !== String(figureLines(board, seed + 9))) moved++;
    }
    expect(moved).toBeGreaterThan(20);
  });

  it('stays where it was drawn when The Black Key lifts a Seal', () => {
    const state: GameState = { ...invited(6), relics: ['the-black-key'] };
    const { lines } = figureOf(state, [])!;
    const pos = state.challenge.measure.sealed[0];
    const lifted = unlockAffliction(state, { affliction: 'sealed', pos });
    expect(lifted.ok).toBe(true);
    expect(lifted.state.challenge.measure.sealed).not.toContain(pos);
    expect(figureOf(lifted.state, [])!.lines).toEqual(lines);
  });
});

describe('relics', () => {
  it('a copy of The Shopkeeper’s Lamp does not multiply the ninth mill again', () => {
    const relics: RelicId[] = ['the-ninth-lamp', 'philosophers-cabinet', 'the-ninth-lamp'];
    const ninth = place(table('r0 r1', { relics, patch: { lampMills: 8 } }), 2);
    expect(ninth.score!.mills[0].multipliers.filter((entry) => entry.relic === 'the-ninth-lamp')).toHaveLength(1);
    expect(ninth.score!.points).toBe(270);
  });

  it('The Black Drop counts only the partners an Eclipse took in', () => {
    const eclipse: Partial<Stone> = { intrinsic: 'eclipse', rarity: 'legendary' };
    const grown = (state: GameState) => {
      const result = place(state, 2);
      return [result.state.relicGrowth?.['the-black-drop'] ?? 0, result.score!.absorbed ?? []];
    };
    const plain = (relics: RelicId[] = [], board: Setup['board'] = {}) => table('r0 r1', { relics: ['the-black-drop', ...relics], board, hand: [eclipse] });
    expect(grown(plain())).toEqual([40, ['b0', 'b1']]);
    expect(grown(grantEngraving(plain(), 0, 'sanctuary'))).toEqual([20, ['b1']]);
    // An Ember that The Rekindling returns to the hand was never taken in.
    expect(grown(plain(['second-life'], { 0: { intrinsic: 'ember' } }))).toEqual([20, ['b1']]);
  });

  it('The Unplayed counts a stone of its color that is wild as well', () => {
    const waiting = (extra: Partial<Stone>, patch: Partial<GameState> = {}) => flat(place(table('r0 r1', { relics: ['the-unplayed'], hand: [{}, extra], patch }), 2), 'the-unplayed');
    expect(waiting({})).toBe(30);
    expect(waiting({ type: 'prism' })).toBe(30);
    expect(waiting({ color: 'prismatic' })).toBe(30);
    expect(waiting({ color: 'blue', type: 'prism' })).toBeUndefined();
    const run = table('');
    expect(waiting({}, { instrumentId: 'prism', instrument: { ...run.instrument, wilds: ['h1'] } })).toBe(30);
  });

  it('holds back Fossil Resin and The Black Testament once they can do nothing before the Ninth is won', () => {
    const shop = (round: number, endless = false) => ({ ...table(''), phase: 'shop', round, endless }) as GameState;
    for (const id of ['amber-resin', 'black-testament'] as const) {
      expect(eligibleRelic(shop(7), id)).toBe(true);
      expect(eligibleRelic(shop(8), id)).toBe(false);
      expect(eligibleRelic(shop(8, true), id)).toBe(true);
    }
  });
});

describe('Geode and Chimera', () => {
  it('a lost Attempt counts a Chimera as itself, not as what it wore', () => {
    const chimera: Partial<Stone> = { chimera: true, intrinsic: 'eclipse', rarity: 'legendary' };
    const lost = tallyOf({ ...table('', { hand: [chimera, { ...chimera, intrinsic: 'void' }] }), bag: [], phase: 'defeat' });
    expect(lost['own-chimera']).toBe(2);
    expect(lost['own-eclipse']).toBeUndefined();
    expect(lost.natures).toBe(1);
  });

  it('a lost Attempt counts a stone under a copied face as itself', () => {
    const eclipse = stone({ id: 'e', intrinsic: 'eclipse', rarity: 'legendary', baseValue: 90, enhancements: ['ruby'], type: 'ruby' });
    const plain = stone({ id: 'p' });
    // One wears an Eclipse and the other a Chimera that is an Eclipse now. The first grew by 5 under it.
    const lost = tallyOf({
      ...table('', { hand: [{ ...eclipse, id: 'p', baseValue: 95, borrowed: { original: plain, base: 90, mask: true } }, { ...eclipse, id: 'q', chimera: true, borrowed: { original: plain, base: 90 } }] }),
      bag: [], phase: 'defeat',
    });
    expect(lost['own-eclipse']).toBeUndefined();
    expect(lost['own-chimera']).toBeUndefined();
    expect(lost).toMatchObject({ natures: 0, base: 15, cuts: 0 });
  });

  it('a Geode that shatters for good does not open, unless The Black Testament brings it back', () => {
    const line = (...relics: RelicId[]) => place(table('r0 r1', { relics: ['the-assayers-hammer', ...relics], board: { 0: { intrinsic: 'geode', type: 'unstable' } } }), 2);
    const gone = line();
    expect(gone.score!.shattered).toEqual(['b0']);
    expect(gone.geodes ?? []).toEqual([]);
    expect(reckon(gone).some((beat) => beat.kind === 'geodes')).toBe(false);
    const back = line('black-testament');
    expect(back.geodes).toMatchObject([{ stoneId: 'b0', amount: 40 }]);
    expect(allStones(back.state).find((entry) => entry.id === 'b0')).toMatchObject({ baseValue: 50 });
  });

  it('says what The Assayer’s Hammer does to a sealed Geode while it answers', () => {
    const geode = stone({ id: 'a', intrinsic: 'geode', cracks: 2 });
    const sealed = stone({ id: 'b', intrinsic: 'geode' });
    const model = (relics: RelicId[], omens: OmenId[] = [], extra: Partial<Model> = {}): Model => ({
      phase: 'playing', boardId: 'classic', relicMarks: {}, hand: [geode, sealed], board: [geode], moon: {}, relics, engravings: [], swaps: [], ink: [], memo: [], strokes: [], reflections: [], auspices: [], legal: [], blocked: [],
      challenge: { measure: omens.length ? { kind: 'omen', omens, dormant: [] } : null, closed: [] }, ...extra,
    } as unknown as Model);
    const tip = (state: Model, index: number) => {
      const card = handCard(state, state.hand[index], index);
      const dataset = Object.fromEntries(Array.from(card.slice(0, card.indexOf('>')).matchAll(/data-(\w+)="([^"]*)"/g), (m) => [m[1], m[2]]));
      return tipHtml({ dataset, closest: () => null } as unknown as HTMLElement, state)!;
    };
    const opens = 'The Assayer’s Hammer opens it the next time it scores, for +40 base value.'.replace('’', "'");
    const plain = model([]);
    expect(handCard(plain, geode, 0)).toContain('2/3');
    expect(tip(plain, 0)).toContain('It has scored 2 of 3 times.');
    const held = model(['the-assayers-hammer']);
    expect(handCard(held, geode, 0)).not.toContain('2/3');
    for (const text of [tip(held, 0), tip(held, 1), positionTip(held, 0)]) {
      expect(text.replace('’', "'")).toContain(opens);
      expect(text).not.toContain('of 3 times');
    }
    // Silenced, or still out on loan, it changes nothing.
    for (const quiet of [model(['the-assayers-hammer'], ['hollow']), model(['the-assayers-hammer'], ['borrowed-shelf'], { loan: { back: [], owed: 1 } })]) {
      expect(handCard(quiet, geode, 0)).toContain('2/3');
      expect(tip(quiet, 0)).toContain('It has scored 2 of 3 times.');
    }
  });
});
