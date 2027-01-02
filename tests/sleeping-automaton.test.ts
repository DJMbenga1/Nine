import { beforeEach, describe, expect, it, vi } from 'vitest';

const kept = new Map<string, string>();
vi.stubGlobal('localStorage', {
  getItem: (key: string) => kept.get(key) ?? null,
  setItem: (key: string, value: string) => kept.set(key, value),
  removeItem: (key: string) => kept.delete(key),
});

const {
  FIRST_THREE, answerStrip, automatonFinds, closeMeasure, fitBrassKey, portraitState, readBack, resetAutomaton, stripAhead, threeOf,
  touchPortrait, turnBlackKey, watchAction,
} = await import('../src/automaton');
const { automatonDen, memoKey, memoWords, writtenWords } = await import('../src/automatonView');
const { headArt, stripArt } = await import('../src/art/headwork');
const { memoMarkup } = await import('../src/ringview');
const { KEPT, LATEST, keepSheet, measureSheets, noteMeasure, resetMeasures } = await import('../src/measures');
const { cabinetIds, foundDevices } = await import('../src/found');
const { catalog } = await import('../src/folios');
const { bestMark } = await import('../src/degrees');
const { emptyBook, greeting } = await import('../src/keeperBook');
const { boardOf } = await import('../src/game/board');
const { INK_STROKES } = await import('../src/game/instruments');
const { buyAction, createRun, debugLayout, discardStone, leaveShop, moveStone, placeStone, setTarget } = await import('../src/game/game');
const { arrange, asOrdinary, stone } = await import('./helpers');
import type { ActionResult, Color, GameState, InkMark } from '../src/game/types';

const KEY = 'ninefold-sleeping-automaton-v1';
const marks: InkMark[] = [{ pos: 3, color: 'red' }, { pos: 9, color: 'blue' }, { pos: 20, color: 'green' }];

beforeEach(() => {
  kept.clear();
  resetAutomaton(true);
  resetMeasures();
});

const table = (hand: Color[], instrument: GameState['instrumentId'] = 'automaton', target = 1e9): GameState => {
  const state = arrange(asOrdinary(createRun(7, { board: 'classic', instrument, challenges: false })), { auspices: [], target });
  state.targetExact = String(target);
  state.hand = hand.map((color, i) => stone({ id: `h${i}`, color }));
  state.bag = Array.from({ length: 12 }, (_, i) => stone({ id: `b${i}`, color: (['red', 'blue', 'green'] as const)[i % 3] }));
  state.actions = state.openingActions = 12;
  return state;
};
const strip = () => {
  closeMeasure('classic', marks);
  touchPortrait();
  closeMeasure('classic', marks);
};
const solve = () => {
  strip();
  marks.forEach(({ pos, color }, i) => answerStrip('classic', INK_STROKES[i], pos, color));
  turnBlackKey();
  readBack();
  touchPortrait();
  fitBrassKey();
};

describe('what it writes down', () => {
  it('is placements in the order they were made, never slides or discards', () => {
    let state = table(['red', 'blue', 'green']);
    const go = (result: ActionResult) => { expect(result.ok).toBe(true); state = result.state; };
    go(placeStone(state, 0, 3));
    go(moveStone(state, 3, 4));
    go(discardStone(state, 0));
    go(placeStone(state, 0, 20));
    expect(state.instrument.written!.map(({ pos }) => pos)).toEqual([3, 20]);
    expect(state.instrument.strokes).toBe(3);
  });

  it('changes nothing about how the Automaton plays', () => {
    let state = table(['red', 'blue', 'green']);
    const before = state.actions;
    for (const pos of [3, 12, 20]) state = placeStone(state, 0, pos).state;
    expect(state.actions).toBe(before - 2);
  });

  it('takes the first three on different points, or nothing', () => {
    expect(threeOf(marks.slice(0, 2))).toBeNull();
    expect(threeOf([marks[0], { pos: 3, color: 'green' }, ...marks.slice(1)])).toEqual(marks);
    expect(closeMeasure('classic', marks.slice(0, 2))).toBeNull();
    expect(automatonFinds().looks).toBe(0);
  });
});

describe('the portrait and the strip', () => {
  it('is only a picture until the Automaton has been seen looking', () => {
    expect(touchPortrait()).toBeNull();
    expect(portraitState()).toBe('');
    expect(closeMeasure('classic', marks)).toBe('looked');
    expect(automatonFinds().strip).toBeNull();
    expect(touchPortrait()).toBe('asleep');
    expect(portraitState()).toBe('asleep');
    expect(closeMeasure('classic', marks)).toBe('wrote');
    expect(automatonFinds().strip).toEqual({ board: 'classic', marks, ticks: [false, false, false] });
  });

  it('wants each color on its point with the second, fourth and sixth placement or slide', () => {
    strip();
    expect(stripAhead('classic', 0).map(({ in: left }) => left)).toEqual([2, 4, 6]);
    expect(answerStrip('classic', 1, 3, 'red')).toBeNull();
    expect(answerStrip('classic', 2, 3, 'blue')).toBeNull();
    expect(answerStrip('classic', 2, 4, 'red')).toBeNull();
    expect(answerStrip('classic', 2, 3, 'red')).toBe(0);
    expect(answerStrip('classic', 4, 9, 'prismatic')).toBe(1);
    expect(automatonFinds().slip).toBe(false);
    // The ticks stay, over a new Measure and a new session.
    closeMeasure('classic', FIRST_THREE);
    resetAutomaton();
    expect(automatonFinds().strip!.ticks).toEqual([true, true, false]);
    expect(answerStrip('classic', 6, 20, 'green')).toBe(2);
    expect(automatonFinds().slip).toBe(true);
    expect(stripAhead('classic', 0)).toEqual([]);
  });

  it('takes any color where a wild stone was written down', () => {
    closeMeasure('classic', marks);
    touchPortrait();
    closeMeasure('classic', [{ pos: 1, color: 'prismatic' }, ...marks]);
    expect(answerStrip('classic', 2, 1, 'green')).toBe(0);
  });

  it('writes a new strip for another board, where the old one could not be answered', () => {
    strip();
    expect(stripAhead('ascetic')).toEqual([]);
    expect(answerStrip('ascetic', 2, 3, 'red')).toBeNull();
    expect(closeMeasure('ascetic', FIRST_THREE)).toBe('wrote');
    expect(automatonFinds().strip!.board).toBe('ascetic');
  });

  it('hears the actions themselves, slides among them', () => {
    strip();
    let state = table(['red', 'blue', 'green']);
    const go = (result: ActionResult) => {
      expect(result.ok).toBe(true);
      const ticked = watchAction(state, result);
      state = result.state;
      return ticked;
    };
    expect(go(placeStone(state, 0, 2))).toBe(false);
    expect(go(discardStone(state, 0))).toBe(false);
    expect(go(moveStone(state, 2, 3))).toBe(true);
    expect(automatonFinds().strip!.ticks).toEqual([true, false, false]);
  });

  it('pays no attention to another device, or to the First Lesson', () => {
    strip();
    for (const change of [{ instrumentId: 'prism' as const }, { lesson: {} }]) {
      const first = { ...placeStone(table(['red', 'red']), 0, 2).state, ...change };
      expect(watchAction(first, placeStone(first, 0, 3))).toBe(false);
    }
  });

  it('shows what is left of the strip on the board, and says it', () => {
    strip();
    answerStrip('classic', 2, 3, 'red');
    const shown = memoKey('classic', 3);
    expect(shown.map(({ ticked, in: left }) => [!!ticked, left])).toEqual([[true, null], [false, 1], [false, 3]]);
    const html = memoMarkup(shown, boardOf('classic').points, ['II', 'IV', 'VI']);
    expect(html).toContain('ticked" data-pos="3"');
    expect(html).toContain('due" data-pos="9"');
    expect(memoWords(shown[0])).toContain('II is ticked');
    expect(memoWords(shown[1])).toContain('your next placement or slide');
    expect(memoWords(memoKey('classic', 5).at(1)!)).toContain('has passed');
    expect(stripArt('x')).toContain('>IV<');
  });
});

describe('the two keys', () => {
  it('work only in order', () => {
    expect([turnBlackKey(), readBack(), fitBrassKey()]).toEqual([false, false, false]);
    strip();
    marks.forEach(({ pos, color }, i) => answerStrip('classic', INK_STROKES[i], pos, color));
    expect(readBack()).toBe(false);
    expect(turnBlackKey()).toBe(true);
    expect(fitBrassKey()).toBe(false);
    expect(readBack()).toBe(true);
    expect(portraitState()).toContain('key');
    expect(touchPortrait()).toBe('key');
    expect(portraitState()).not.toContain('key');
    expect(cabinetIds('').devices).toHaveLength(6);
    expect(fitBrassKey()).toBe(true);
    expect(cabinetIds('').devices.at(-1)).toBe('scribe');
    resetAutomaton();
    expect(foundDevices()).toEqual(['scribe']);
    expect(automatonDen()).toBe('');
  });

  it('read back the first mill of the First Lesson', () => {
    expect(boardOf('classic').mills.some((mill) => [...mill].sort().join() === FIRST_THREE.map(({ pos }) => pos).sort().join())).toBe(true);
    expect(FIRST_THREE.at(-1)!.pos).toBe(boardOf('classic').mills.find((mill) => mill.includes(0) && mill.includes(2))![1]);
  });

  it('put The Scribe in the Codex and the Degrees, and give the Shopkeeper his hour back', () => {
    const names = () => catalog([]).devices.entries.map(({ name }) => name);
    const said = () => greeting(emptyBook(), { ...table([]), degree: 8 }, null, []);
    expect(names()).not.toContain('The Scribe');
    expect(said()).toContain('missing an hour');
    solve();
    expect(names()).toContain('The Scribe');
    expect(bestMark({ marks: { 'classic/scribe': 3 }, unlocked: 5 })).toBe(3);
    expect(said()).toContain('my hour back');
    expect(headArt('x')).toContain('head-art');
  });

  it('survive a damaged save', () => {
    for (const bad of ['{', '[]', '{"strip":{"board":"toString","marks":[1,2,3]}}', '{"last":{"board":"ascetic","marks":[{"pos":22,"color":"red"},{"pos":1,"color":"red"},{"pos":2,"color":"red"}]}}', '{"slip":true}']) {
      kept.set(KEY, bad);
      resetAutomaton();
      expect(() => [automatonFinds(), automatonDen(), stripArt('x'), headArt('x')]).not.toThrow();
      expect(automatonFinds().strip).toBeNull();
      expect(automatonFinds().last).toBeNull();
    }
  });
});

describe('Measures on paper', () => {
  const whole = (seed: number) => {
    let state = { ...table(['red', 'red', 'red'], 'prism', 20), seed };
    for (const pos of [0, 2, 1]) {
      const result = placeStone(state, state.hand.findIndex(({ id }) => id.startsWith('h')), pos);
      expect(result.ok).toBe(true);
      noteMeasure(state, result);
      state = result.state as typeof state;
    }
    return state;
  };

  it('are not kept until The Scribe is out', () => {
    whole(1);
    expect(measureSheets()).toEqual([]);
  });

  it('keep every action of the Measure, whatever the device, and outlast the session', () => {
    solve();
    const end = whole(1);
    expect(end.phase).toBe('shop');
    resetMeasures();
    const [sheet] = measureSheets();
    expect(sheet).toMatchObject({ seed: 1, round: 1, device: 'prism', board: 'classic', score: end.scoreExact, kept: false });
    expect(sheet.steps).toHaveLength(3);
    expect(sheet.steps[2].names).toContain('simple');
    expect(writtenWords(sheet.steps[2], 'classic')).toMatch(/^Red .*placed on outer square, north\.$/);
    expect(sheet.steps[2].board.filter(Boolean)).toHaveLength(3);
  });

  it('begin again with a Measure that is begun again', () => {
    solve();
    const state = table(['red', 'red']);
    noteMeasure(state, placeStone(state, 0, 0));
    whole(state.seed);
    expect(measureSheets()[0].steps).toHaveLength(3);
  });

  it('keep what was written before The Silver Purse bought an action at no points', () => {
    solve();
    let state: GameState = { ...table(['blue', 'green', 'red', 'red', 'red'], 'prism', 20), relics: ['the-silver-purse'], money: 9 };
    const place = (id: string, pos: number) => {
      const result = placeStone(state, state.hand.findIndex((held) => held.id === id), pos);
      noteMeasure(state, result);
      state = result.state;
    };
    place('h0', 10);
    place('h1', 20);
    state = buyAction(state).state;
    expect(state).toMatchObject({ actions: 11, scoreExact: '0' });
    place('h2', 0);
    place('h3', 1);
    place('h4', 2);
    expect(state.phase).toBe('shop');
    expect(measureSheets()[0].steps).toHaveLength(5);
  });

  it('measure a win by the target it met, when the winning action also broke a Seal', () => {
    solve();
    let state = createRun(7, { board: 'classic', degree: 3, challenges: false, keepsakes: false });
    while (state.round < 3) state = leaveShop(setTarget(state, 0));
    const ready = { ...debugLayout(state, 'simple'), score: 1137, scoreExact: '1137' };
    expect(ready.targetExact).toBe('1366');
    const result = placeStone(ready, 0, boardOf('classic').mills[0][2]);
    expect(result.state).toMatchObject({ phase: 'shop', targetExact: '1138' });
    noteMeasure(ready, result);
    expect(measureSheets()[0]).toMatchObject({ round: 3, target: '1138' });
  });

  it('hold the latest nine, and nine more that are asked for', () => {
    solve();
    for (let i = 1; i <= 25; i++) {
      whole(i);
      if (i <= 10) expect(keepSheet(0)).toBe(i <= KEPT);
    }
    const sheets = measureSheets();
    expect(sheets.filter((sheet) => sheet.kept).map(({ seed }) => seed)).toEqual([9, 8, 7, 6, 5, 4, 3, 2, 1]);
    expect(sheets.filter((sheet) => !sheet.kept).map(({ seed }) => seed)).toEqual([25, 24, 23, 22, 21, 20, 19, 18, 17]);
    expect(sheets.filter((sheet) => !sheet.kept)).toHaveLength(LATEST);
  });
});
