import { describe, expect, it } from 'vitest';
import { boardOf, completeMillIds, emptyBoard } from '../src/game/board';
import { createRun, editMeasure, invertWorld, moveStone, placeStone, previewInvert, previewPlace } from '../src/game/game';
import { suppressionOf } from '../src/game/omens';
import { evaluateTransition, scoringGeometry, type ScoreQuery } from '../src/game/scoring';
import type { EngravingId, GameState, OmenId, RelicId, Stone } from '../src/game/types';
import { asOrdinary, stone } from './helpers';

const piece = (id: string, patch: Partial<Stone> = {}): Stone => ({ ...stone({ id }), intrinsic: 'stone', rarity: 'common', ...patch });
const ember = (id: string, baseValue = 40): Stone => piece(id, { baseValue, intrinsic: 'ember', rarity: 'uncommon' });

/** Score a board laid by point under the Omens given. */
function play(entries: Record<number, Stone>, patch: Partial<ScoreQuery> = {}, omens: OmenId[] = []) {
  const board = emptyBoard(patch.geometry);
  for (const [pos, entry] of Object.entries(entries)) board[Number(pos)] = entry;
  return evaluateTransition({
    board,
    previousCompleted: [],
    scoredLines: [],
    relics: [],
    millUpgrade: 0,
    firstMillScored: true,
    action: 'place',
    movedStoneId: null,
    ...patch,
    challenge: { suppression: suppressionOf(omens, null) },
  });
}

function engraved(marks: Record<number, EngravingId>): EngravingId[][] {
  const out: EngravingId[][] = Array.from({ length: 24 }, () => []);
  for (const [pos, id] of Object.entries(marks)) out[Number(pos)] = [id];
  return out;
}

/** A plain Attempt on the classic board, its stones `k<point>` laid and held as given, under the Omens given. */
function table(relics: RelicId[], board: Record<number, Stone>, hand: Stone[], omens: OmenId[] = []): GameState {
  let state = asOrdinary(createRun(7, { challenges: false, keepsakes: false }));
  const laid = state.board.map(() => null as Stone | null);
  for (const [pos, entry] of Object.entries(board)) laid[Number(pos)] = entry;
  state = {
    ...state, board: laid, hand, discard: [], ashes: [], relics, relicsAcquired: relics, target: 999999, targetExact: '999999',
    actions: 20, scoredLines: [], instrumentId: null as unknown as GameState['instrumentId'], auspices: [],
  };
  state = { ...state, completedMills: completeMillIds(state.board, state.engravings, boardOf(state.boardId)) };
  return omens.length ? editMeasure(state, (measure) => ({ ...measure, omens })) : state;
}

const k = (pos: number, patch: Partial<Stone> = {}) => piece(`k${pos}`, patch);
const hold = (state: GameState, id: string) => state.hand.findIndex((entry) => entry.id === id);

describe('scoring audit fixes, third group', () => {
  // Line 0 (0, 1, 2) stood before; placing at 4 forms line 1 (2, 3, 4), which resonates into line 0.
  const returning = (host: Stone, patch: Partial<ScoreQuery> = {}) => play(
    { 0: host, 1: piece('b', { baseValue: 12 }), 2: piece('c'), 3: piece('d'), 4: piece('e') },
    { previousCompleted: [0], scoredLines: [0], ...patch, relics: ['the-returning-note', ...(patch.relics ?? [])] },
  );

  it('K78: The Returning Note plays an Ember three times, and the Ember burns out', () => {
    const scored = returning(ember('ember'), { engravings: engraved({ 0: 'crucible' }) });
    expect(scored.returning?.stoneId).toBe('ember');
    expect(scored.returning?.amount).toBe(120);
    expect(scored.returning?.notes.filter((note) => note === 'Ember again')).toHaveLength(2);
    expect(scored.bonuses.map((bonus) => [bonus.label, bonus.amount])).toEqual([['The Returning Note', 5 * 40 * 3]]);
    expect(scored.removed).toEqual(['ember']);
    expect(scored.burnt).toEqual(['ember']);
    // Two extra Ember plays from Linked Mill and three from the Note.
    expect(scored.aftermath.crucible.find((gain) => gain.stoneId === 'ember')?.amount).toBe(40);

    // It burns out as any Ember does: The Rekindling sends it back, and The Furnace shares it with its line.
    expect(returning(ember('ember'), { relics: ['second-life'] }).returned).toEqual(['ember']);
    const furnace = returning(ember('ember'), { relics: ['furnace'] });
    expect(furnace.rubyGains.filter((gain) => gain.label === 'The Furnace').map((gain) => [gain.stoneId, gain.amount])).toEqual([['b', 20], ['c', 20]]);

    // A stone that is no Ember plays once and stays.
    const pearl = returning(piece('a', { baseValue: 40, intrinsic: 'ruby', rarity: 'rare' }));
    expect(pearl.returning?.amount).toBe(40);
    expect(pearl.removed).toEqual([]);
  });

  it('K78: an Ember The Narrow Door left in an unscored line burns out when The Returning Note plays it', () => {
    const heavy = { baseValue: 100 };
    const state = table(['the-returning-note'], { 0: k(0, { intrinsic: 'ember', rarity: 'uncommon', baseValue: 40 }), 1: k(1), 3: k(3, heavy), 4: k(4, heavy), 9: k(9) }, [k(2), k(17)], ['division']);
    // Placing at 2 forms lines 0 and 1; only line 1 scores, and the Ember stays in standing line 0.
    const first = placeStone(state, hold(state, 'k2'), 2);
    expect(first.ok).toBe(true);
    expect(first.score?.mills.map((mill) => mill.millId)).toEqual([1]);
    expect(first.state.board[0]?.id).toBe('k0');
    // Placing at 17 forms line 12 (1, 9, 17), which resonates into line 0: the Ember plays three times and leaves.
    const preview = previewPlace(first.state, hold(first.state, 'k17'), 17);
    const second = placeStone(first.state, hold(first.state, 'k17'), 17);
    expect(second.ok).toBe(true);
    expect(second.score).toEqual(preview);
    expect(second.score?.returning?.stoneId).toBe('k0');
    expect(second.score?.returning?.amount).toBe(120);
    expect(second.score?.removed).toEqual(['k0']);
    expect(second.state.board[0]).toBeNull();
    expect(second.state.ashes.map((entry) => entry.id)).toContain('k0');
  });

  it('K79: The Returning Note reads whether its line has already scored this Measure', () => {
    // Line 0 has scored: no Sapphire +25, and the Obsidian triples.
    const sapphire = returning(piece('a', { baseValue: 40, type: 'sapphire' }));
    expect(sapphire.returning?.notes).not.toContain('New line +25');
    expect(sapphire.bonuses.map((bonus) => bonus.amount)).toEqual([5 * 40]);
    const obsidian = returning(piece('a', { baseValue: 40, type: 'obsidian' }));
    expect(obsidian.returning?.notes).toContain('Obsidian ×3');
    expect(obsidian.bonuses.map((bonus) => bonus.amount)).toEqual([5 * 120]);
    // Line 0 stood but has not scored (The Narrow Door held it back): the Sapphire gains, the Obsidian does not.
    const fresh = returning(piece('a', { baseValue: 40, type: 'sapphire' }), { scoredLines: [] });
    expect(fresh.returning?.notes).toContain('New line +25');
    expect(fresh.bonuses.map((bonus) => bonus.amount)).toEqual([5 * 65]);
    const dull = returning(piece('a', { baseValue: 40, type: 'obsidian' }), { scoredLines: [] });
    expect(dull.returning?.notes).not.toContain('Obsidian ×3');
    expect(dull.bonuses.map((bonus) => bonus.amount)).toEqual([5 * 40]);
    // An Ember carrying Obsidian triples each of its three plays on a line that has scored.
    const burning = returning({ ...ember('ember'), type: 'obsidian' });
    expect(burning.returning?.notes.filter((note) => note === 'Obsidian ×3')).toHaveLength(3);
    expect(burning.bonuses.map((bonus) => bonus.amount)).toEqual([5 * 120 * 3]);
  });

  it('K80: The Smaragdine Tablet scores each standing line once, never directly and by resonance too', () => {
    let state = table(['the-inverted-world'], { 0: k(0), 1: k(1), 3: k(3), 5: k(5) }, [k(2), k(4), k(6)]);
    for (const pos of [2, 4, 6]) {
      const placed = placeStone(state, hold(state, `k${pos}`), pos);
      expect(placed.ok).toBe(true);
      state = placed.state;
    }
    expect(state.scoredLines).toEqual([0, 1, 2]);
    // Turned half a circle, the stones stand in lines 0, 2 and 3. Lines 0 and 2 score directly, so line 3
    // sends them nothing.
    const preview = previewInvert(state).score!;
    expect(preview.mills.map((mill) => mill.millId)).toEqual([0, 2, 3]);
    expect(preview.resonance).toEqual([]);
    expect(preview.points).toBe(preview.mills.reduce((sum, mill) => sum + mill.total, 0));
    const turned = invertWorld(state);
    expect(turned.ok).toBe(true);
    expect(turned.score).toEqual(preview);
    expect(Number(turned.state.score) - Number(state.score)).toBe(preview.points);

    // Under The Broken Serpent the lines that have scored do not score again, and they still receive resonance.
    const board: Record<number, Stone> = {};
    for (const [from, to] of [[0, 4], [1, 5], [2, 6], [3, 7], [4, 0], [5, 1], [6, 2]]) board[to] = k(from);
    const serpent = play(board, { action: 'event', forced: [0, 2, 3], previousCompleted: [0, 1, 2], scoredLines: [0, 1, 2] }, ['broken-serpent']);
    expect(serpent.mills.map((mill) => mill.millId)).toEqual([3]);
    expect(serpent.resonance.map((award) => [award.millId, award.sourceId])).toEqual([[0, 3], [2, 3]]);
  });

  it('K81: The Second Draft gives nothing to an empty seat holding only stones from the last time', () => {
    const relics: RelicId[] = ['the-second-draft', 'the-empty-seat'];
    const cast = ['a,b,c', ...Array(15).fill('')];
    const draft = (entries: Record<number, Stone>) => play(entries, { relics, scoredLines: [0], cast, action: 'move', movedStoneId: 'a', movedFrom: 7 })
      .mills[0].multipliers.filter((mult) => mult.relic === 'the-second-draft').map((mult) => mult.factor);
    expect(draft({ 0: piece('a'), 2: piece('c') })).toEqual([]);
    expect(draft({ 0: piece('a'), 2: piece('d') })).toEqual([3]);

    // In play: the line scores, its middle stone slides out, and its first stone slides out and back.
    let state = table(relics, { 0: k(0), 1: k(1) }, [k(2)]);
    let result = placeStone(state, 0, 2);
    expect(result.score?.mills.map((mill) => mill.millId)).toEqual([0]);
    for (const [from, to] of [[1, 9], [0, 7], [7, 0]]) {
      state = result.state;
      result = moveStone(state, from, to);
      expect(result.ok).toBe(true);
    }
    const seat = result.score!.mills[0];
    expect([seat.millId, seat.reformed, seat.seat]).toEqual([0, true, 1]);
    expect(seat.multipliers.some((mult) => mult.relic === 'the-second-draft')).toBe(false);
  });

  it('K82: under The Long Shadow a borrowed multiplier\'s note reads ×1 as well', () => {
    const line = { 0: piece('g', { intrinsic: 'gold', type: 'onyx', rarity: 'uncommon' }), 1: piece('p', { intrinsic: 'ruby', rarity: 'uncommon' }), 2: piece('s') };
    const shadow = play(line, { relics: ['the-alchemical-marriage'] }, ['eclipse']);
    const parts = shadow.mills[0].parts;
    expect(parts.every((part) => part.notes.every((note) => !note.includes('×3')))).toBe(true);
    expect(parts.find((part) => part.stoneId === 'g')?.notes).toContain('Onyx ×1 (The Long Shadow)');
    expect(parts.find((part) => part.stoneId === 'p')?.notes).toContain('Onyx ×1 (The Chymical Wedding) (The Long Shadow)');
    expect(parts.map((part) => part.amount)).toEqual([10, 10, 10]);
    // Without the Omen the wedded Onyx triples, and says so.
    const plain = play(line, { relics: ['the-alchemical-marriage'] });
    expect(plain.mills[0].parts.find((part) => part.stoneId === 'p')?.notes).toContain('Onyx ×3 (The Chymical Wedding)');
  });

  it('K83: where two crooked lines share two points, the pulse crosses at the better one, whichever line sends', () => {
    const relics: RelicId[] = ['the-crooked-rule'];
    const geometry = scoringGeometry({ relics });
    const crooked = (points: number[]) => geometry.mills.findIndex((mill) => mill.join() === points.join());
    // Crooked line (1, 2, 3) forms beside line 0 (0, 1, 2), which has scored: they share points 1 and 2.
    const bend = crooked([1, 2, 3]);
    const pulse = (patch: Partial<ScoreQuery>, at: Record<number, Partial<Stone>> = {}) => play(
      { 0: piece('a', at[0]), 1: piece('b', at[1]), 2: piece('c', at[2]), 3: piece('s3', at[3]) },
      { relics, previousCompleted: [0], scoredLines: [0], placedStoneId: 's3', ...patch },
    ).resonance.map((award) => [award.millId, award.sourceId, award.points, award.retention, award.conductor, award.seal, award.amethyst]);
    const plain = pulse({});
    expect(plain.map((award) => award.slice(0, 2))).toEqual([[0, bend]]);
    const conducted = pulse({ engravings: engraved({ 1: 'conductor' }) });
    expect(conducted[0][4]).toBe(true);
    expect(pulse({ engravings: engraved({ 2: 'conductor' }) })).toEqual(conducted);
    const swelled = pulse({ engravings: engraved({ 1: 'amplifying-seal' }) });
    expect(swelled[0][5]).toBe(true);
    expect(pulse({ engravings: engraved({ 2: 'amplifying-seal' }) })).toEqual(swelled);
    const amethyst = pulse({}, { 1: { type: 'amethyst' } });
    expect(amethyst[0][6]).toBe(true);
    expect(pulse({}, { 2: { type: 'amethyst' } })).toEqual(amethyst);
    // Two junctions, a Conductor on one and a Swell on the other: the pulse crosses at the one that carries more.
    const both = pulse({ engravings: engraved({ 1: 'conductor', 2: 'amplifying-seal' }) });
    expect(both[0][2]).toBe(Math.max(conducted[0][2] as number, swelled[0][2] as number));

    // Line 0 and crooked line (1, 0, 7) list their shared points in opposite orders. A Conductor on either
    // point counts, whether the straight line sends to the crooked one or the crooked one to the straight.
    const hook = crooked([1, 0, 7]);
    for (const at of [0, 1]) {
      const marks = engraved({ [at]: 'conductor' });
      const toStraight = play({ 0: piece('a'), 1: piece('b'), 2: piece('c'), 7: piece('n') }, { relics, previousCompleted: [0], scoredLines: [0], placedStoneId: 'n', engravings: marks });
      expect(toStraight.resonance.map((award) => [award.millId, award.sourceId, award.position, award.conductor])).toEqual([[0, hook, at, true]]);
      const toCrooked = play({ 0: piece('a'), 1: piece('b'), 2: piece('n'), 7: piece('c') }, { relics, previousCompleted: [hook], scoredLines: [hook], placedStoneId: 'n', engravings: marks });
      expect(toCrooked.resonance.map((award) => [award.millId, award.sourceId, award.position, award.conductor])).toEqual([[hook, 0, at, true]]);
    }
  });

  it('K65: The Temple Step\'s note names the relic, not the Foundation engraving', () => {
    const tenure = Array(24).fill(0);
    tenure[0] = 3;
    tenure[1] = 2;
    const scored = play({ 0: piece('a'), 1: piece('b'), 2: piece('c') }, { relics: ['ancient-foundation'], engravings: engraved({ 2: 'foundation' }), tenure, placedStoneId: 'c' });
    const notes = (id: string) => scored.mills[0].parts.find((part) => part.stoneId === id)!.notes;
    expect(notes('a')).toContain('The Temple Step +18');
    expect(notes('b')).toContain('The Temple Step +12');
    expect(notes('a').some((note) => note.startsWith('Foundation'))).toBe(false);
    // The engraving keeps its own name.
    expect(notes('c')).toContain('Foundation +50');
  });
});
