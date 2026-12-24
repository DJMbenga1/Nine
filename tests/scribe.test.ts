import { describe, expect, it } from 'vitest';
import { circlePlacement, createRun, discardStone, moveStone, placeStone, previewMove, previewPlace } from '../src/game/game';
import { HIDDEN_INSTRUMENT_IDS, INSTRUMENT_IDS, inkAhead, inkDue, isInstrumentAvailable } from '../src/game/instruments';
import type { Color, GameState, InkMark } from '../src/game/types';
import { arrange, asOrdinary, stone } from './helpers';

const run = (seed = 7) => asOrdinary(createRun(seed, { board: 'classic', instrument: 'scribe', challenges: false }));

function table(ink: InkMark[], strokes: number, hand: Color[], board: Record<number, Color> = {}): GameState {
  const state = arrange(run(), { auspices: [], target: 1e9 });
  state.targetExact = '1000000000';
  return {
    ...state,
    instrument: { ...state.instrument, ink, strokes, written: [] },
    hand: hand.map((color, i) => stone({ id: `h${i}`, color })),
    board: state.board.map((_, pos) => (board[pos] ? stone({ id: `b${pos}`, color: board[pos] }) : null)),
    completedMills: [],
  };
}

describe('The Scribe', () => {
  it('is kept out of the ordinary devices until it is found', () => {
    expect(INSTRUMENT_IDS).toHaveLength(6);
    expect(HIDDEN_INSTRUMENT_IDS).toEqual(['scribe']);
    expect(isInstrumentAvailable('scribe')).toBe(false);
    expect(isInstrumentAvailable('scribe', true)).toBe(true);
  });

  it('opens Measure I with a strip decided by the seed, one mark of each color', () => {
    const ink = run().instrument.ink!;
    expect(ink.map((mark) => mark.color).sort()).toEqual(['blue', 'green', 'red']);
    expect(new Set(ink.map((mark) => mark.pos)).size).toBe(3);
    expect(run().instrument.ink).toEqual(ink);
  });

  it('answers the second, fourth and sixth placement or slide, and no other', () => {
    const ink: InkMark[] = [{ pos: 1, color: 'red' }, { pos: 2, color: 'blue' }, { pos: 3, color: 'green' }];
    const due = [0, 1, 2, 3, 4, 5, 6].map((strokes) => inkDue(table(ink, strokes, []).instrument)?.pos ?? null);
    expect(due).toEqual([null, 1, null, 2, null, 3, null]);
    expect(inkAhead(table(ink, 2, []).instrument).map((mark) => [mark.pos, mark.in])).toEqual([[2, 2], [3, 4]]);
  });

  it('draws an ink stone that completes a mill with the action, then fades', () => {
    const state = table([{ pos: 1, color: 'red' }], 1, ['red'], { 0: 'red' });
    const preview = previewPlace(state, 0, 2)!;
    const result = placeStone(state, 0, 2);
    expect(result.score?.mills).toHaveLength(1);
    expect(preview.exact).toBe(result.score?.exact);
    expect(result.motion?.ink).toEqual({ pos: 1, color: 'red' });
    expect(result.snapshot?.board[1]?.ink).toBe(true);
    expect(result.state.board[1]).toBeNull();
    expect(result.state.completedMills).toHaveLength(0);
  });

  it('answers a slide as it answers a placement', () => {
    const state = table([{ pos: 1, color: 'red' }], 1, [], { 0: 'red', 3: 'red' });
    const preview = previewMove(state, 3, 2)!;
    const result = moveStone(state, 3, 2);
    expect(result.ok).toBe(true);
    expect(result.score?.mills).toHaveLength(1);
    expect(preview.exact).toBe(result.score?.exact);
  });

  it('draws nothing on an occupied point, and does not wait for it to clear', () => {
    const state = table([{ pos: 1, color: 'red' }], 1, ['red'], { 0: 'red', 1: 'blue' });
    const result = placeStone(state, 0, 2);
    expect(result.motion?.ink).toBeUndefined();
    expect(result.state.instrument.strokes).toBe(2);
    expect(inkAhead(result.state.instrument)).toHaveLength(0);
  });

  it('does not count a discard, and gives nothing for actions left over', () => {
    const state = table([{ pos: 1, color: 'red' }], 1, ['red', 'blue']);
    const result = discardStone(state, 0);
    expect(result.ok).toBe(true);
    expect(result.state.instrument.strokes).toBe(1);
  });

  it('writes down each placement by its point and color, but not a slide', () => {
    const placed = placeStone(table([], 0, ['red', 'blue']), 0, 5).state;
    const slid = moveStone(placed, 5, 6);
    expect(slid.ok).toBe(true);
    expect(slid.state.instrument.written).toEqual([{ pos: 5, color: 'red' }]);
  });

  it('gives the strip to the Workshop, circles three at most, and redraws them in the order circled', () => {
    const state = { ...table([], 0, ['red', 'red', 'red'], { 0: 'red', 1: 'red' }), target: 1, targetExact: '1' };
    const written = [{ pos: 9, color: 'blue' }, { pos: 10, color: 'green' }, { pos: 11, color: 'red' }] as InkMark[];
    const won = placeStone({ ...state, instrument: { ...state.instrument, written } }, 0, 2).state;
    expect(won.phase).toBe('shop');
    expect(won.strip?.marks).toEqual([...written, { pos: 2, color: 'red' }]);
    expect(won.strip?.chosen).toEqual([0, 1, 2]);
    expect(circlePlacement(won, 3)).toEqual(won);
    const chosen = circlePlacement(circlePlacement(won, 0), 3);
    expect(chosen.strip?.chosen).toEqual([1, 2, 3]);
  });

  it('neither draws nor writes under The Tarnish', () => {
    const base = table([{ pos: 1, color: 'red' }], 1, ['red'], { 0: 'red' });
    const measure = base.challenge.measure!;
    const state: GameState = { ...base, challenge: { ...base.challenge, measure: { ...measure, kind: 'omen', omens: ['dimmed-instrument'] } } };
    const result = placeStone(state, 0, 2);
    expect(result.motion?.ink).toBeUndefined();
    expect(result.score?.mills ?? []).toHaveLength(0);
    expect(result.state.instrument.written).toEqual([]);
  });
});
