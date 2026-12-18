import { describe, expect, it } from 'vitest';
import { BOARD_IDS, boardOf, emptyBoard, isCrooked, withCrooked } from '../src/game/board';
import { RELIC_DEFS } from '../src/game/defs';
import { createRun, editMeasure, placeStone, previewPlace } from '../src/game/game';
import { readingOrder } from '../src/game/intrinsic';
import { suppressionOf } from '../src/game/omens';
import { evaluateTransition, type ScoreQuery } from '../src/game/scoring';
import type { GameState, IntrinsicId, OmenId, RelicId, Stone } from '../src/game/types';
import { asOrdinary, stone } from './helpers';

const DEE = "Dee's Black Mirror";

/** Score a board laid by point, every line on it new, under the Omens given. */
function score(entries: [number, Stone][], patch: Partial<ScoreQuery> = {}, omens: OmenId[] = [], pale: IntrinsicId | null = null) {
  const board = emptyBoard(patch.geometry);
  for (const [pos, entry] of entries) board[pos] = entry;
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
    challenge: { suppression: suppressionOf(omens, pale) },
  });
}

const gold = () => stone({ id: 'g', intrinsic: 'gold', rarity: 'uncommon', type: 'sapphire', baseValue: 40 });
const mirror = (patch: Partial<Stone> = {}) => stone({ id: 'm', intrinsic: 'mirror', rarity: 'rare', ...patch });
const plain = (id: string, patch: Partial<Stone> = {}) => stone({ id, intrinsic: 'stone', rarity: 'common', ...patch });

/** A Sapphire Gold of base 40, a Mirror and a plain Stone along the top of the board. */
const goldLine = (): [number, Stone][] => [[0, gold()], [1, mirror()], [2, plain('c')]];
const partOf = (result: ReturnType<typeof score>, id: string) => result.mills[0]?.parts.find((part) => part.stoneId === id);

describe('Mirror base values', () => {
  it('borrows from the same neighbor as the ability, leaving the other stone and its inscriptions alone', () => {
    const next = plain('c', { intrinsic: 'ruby', baseValue: 100 });
    const result = score([[0, gold()], [1, mirror()], [2, next]]);
    expect(partOf(result, 'm')).toMatchObject({ amount: 40, notes: ['Base 40 (Mirror)', 'Mirrors Gold'] });
    expect(partOf(result, 'g')?.amount).toBe(65);

    const fallback = score([[0, plain('a', { baseValue: 150 })], [1, mirror()], [2, next]]);
    expect(partOf(fallback, 'm')).toMatchObject({ amount: 100, notes: ['Base 100 (Mirror)', 'Mirrors Pearl'] });
  });

  it('can borrow from plain stones, but never another Mirror or a stone across the mill', () => {
    const high = plain('a', { baseValue: 100 });
    const low = plain('b', { baseValue: 20 });
    const center = score([[0, low], [1, mirror()], [2, high]]);
    expect(partOf(center, 'm')?.amount).toBe(100);
    const end = score([[0, high], [1, low], [2, mirror()]]);
    expect(partOf(end, 'm')?.amount).toBe(20);
    const pair = score([[0, high], [1, mirror({ id: 'other', baseValue: 80 })], [2, mirror()]], { relics: ['looking-glass'] });
    expect(partOf(pair, 'm')?.amount).toBe(10);
  });

  it('doubles the borrowed base per Dee before adding inscriptions, without affecting the lender', () => {
    const result = score(goldLine(), { relics: ['looking-glass', 'looking-glass', 'hall-of-mirrors'] });
    expect(partOf(result, 'm')?.amount).toBe(40 * 4 + 25);
    expect(partOf(result, 'g')?.amount).toBe(40 + 25);
    expect(result.relics).toContain('looking-glass');
    const shadow = score(goldLine(), { relics: ['looking-glass'] }, ['eclipse']);
    expect(partOf(shadow, 'm')?.amount).toBe(40);
    expect(shadow.relics).not.toContain('looking-glass');
  });

  it('keeps its own equal or higher base and still copies the ability without triggering Dee', () => {
    for (const baseValue of [40, 50]) {
      const result = score([[0, gold()], [1, mirror({ baseValue })], [2, plain('c')]], { relics: ['looking-glass'] });
      expect(partOf(result, 'm')).toMatchObject({ amount: baseValue, notes: [`Base ${baseValue}`, 'Mirrors Gold'] });
      expect(result.relics).not.toContain('looking-glass');
    }
  });
});

describe('Mirror audit fixes', () => {
  it('The Pale Stone on a neighbor leaves its base value and inscriptions for the Mirror relics (K57)', () => {
    // Hall of Mirrors: the Mirror still scores with the silenced Gold's Sapphire, but copies no Gold.
    const hall = score(goldLine(), { relics: ['hall-of-mirrors'] }, ['pale-stone'], 'gold');
    const lent = partOf(hall, 'm');
    expect(lent?.notes).toContain('New line +25');
    expect(lent?.notes.some((note) => note.startsWith('Mirrors'))).toBe(false);
    expect(lent?.amount).toBe(65);
    expect(hall.money).toEqual([]);
    expect(hall.relics).toContain('hall-of-mirrors');
    // Dee's Black Mirror: the Gold's base value of 40 is still the highest beside the Mirror.
    const glass = score(goldLine(), { relics: ['looking-glass'] }, ['pale-stone'], 'gold');
    expect(partOf(glass, 'm')).toMatchObject({ amount: 80, notes: [`Base 80 (${DEE})`] });
    expect(glass.money).toEqual([]);
    // With no Omen nothing changes: the Mirror copies the Gold as well.
    const free = score(goldLine(), { relics: ['hall-of-mirrors'] });
    expect(partOf(free, 'm')?.notes).toEqual(['Base 40 (Mirror)', 'Mirrors Gold', 'New line +25']);
  });

  it('Hall of Mirrors lends no inscription from another Mirror, as its rule says (K57)', () => {
    expect(RELIC_DEFS['hall-of-mirrors'].effect).toContain('non-Mirror stones beside it');
    const twin = score([[0, mirror({ id: 'm0', type: 'sapphire' })], [1, mirror()], [2, plain('c')]], { relics: ['hall-of-mirrors'] });
    expect(partOf(twin, 'm')?.notes).toEqual(['Base 10']);
  });

  it('The Black Sun and The Pale Stone on Mirror prevent borrowing while Hall still lends inscriptions (K63)', () => {
    for (const [omens, pale] of [[['black-sun'], null], [['pale-stone'], 'mirror']] as [OmenId[], IntrinsicId | null][]) {
      const glass = score(goldLine(), { relics: ['looking-glass'] }, omens, pale);
      const part = partOf(glass, 'm');
      expect(part?.amount).toBe(10);
      expect(part?.notes[0]).toBe('Base 10');
      expect(part?.notes.some((note) => note.startsWith('Mirrors'))).toBe(false);
      expect(part?.notes.some((note) => note.startsWith('Nature inactive'))).toBe(true);
      expect(glass.relics).not.toContain('looking-glass');
      expect(glass.money.some((gain) => gain.stoneId === 'm')).toBe(false);

      const hall = score(goldLine(), { relics: ['hall-of-mirrors'] }, omens, pale);
      expect(partOf(hall, 'm')?.notes).toContain('New line +25');
      expect(partOf(hall, 'm')?.amount).toBe(35);
      expect(hall.relics).toContain('hall-of-mirrors');
    }
    // The Hollow is the Omen that silences relics.
    const hollow = score(goldLine(), { relics: ['looking-glass', 'hall-of-mirrors'] }, ['hollow']);
    expect(partOf(hollow, 'm')?.notes).toEqual(['Base 40 (Mirror)', 'Mirrors Gold']);
  });

  it('The Returning Note uses the Mirror’s own base under The Black Sun (K63)', () => {
    const scored = score([
      [0, mirror({ baseValue: 40 })],
      [1, plain('b', { baseValue: 12 })],
      [2, plain('c')],
      [3, plain('d')],
      [4, plain('e')],
    ], { previousCompleted: [0], relics: ['the-returning-note', 'looking-glass'] }, ['black-sun']);
    expect(scored.returning?.stoneId).toBe('m');
    expect(scored.returning?.amount).toBe(40);
    expect(scored.returning?.notes[0]).toBe('Base 40');
  });

  it('agrees between the forecast and the placement under The Black Sun (K63)', () => {
    const base = asOrdinary(createRun(101, { keepsakes: false, challenges: false }));
    let state: GameState = { ...base, relics: ['looking-glass'] as RelicId[], auspices: [], target: 99999, targetExact: '99999' };
    state.board[0] = stone({ id: 'p0', baseValue: 40 });
    state.board[1] = stone({ id: 'p1', intrinsic: 'mirror' });
    state.hand[0] = { ...state.hand[0], color: 'red' };
    const active = placeStone(state, 0, 2);
    expect(active.score).toEqual(previewPlace(state, 0, 2));
    expect(active.score?.mills[0].parts.find(p => p.stoneId === 'p1')?.amount).toBe(80);
    expect(active.state.board[1]?.baseValue).toBe(10);
    state = editMeasure(state, (m) => ({ ...m, omens: ['black-sun'] }));
    const result = placeStone(state, 0, 2);
    expect(result.score).toEqual(previewPlace(state, 0, 2));
    expect(result.score?.mills[0].parts.find((part) => part.stoneId === 'p1')?.amount).toBe(10);
  });

  it('names Dee\'s Black Mirror where it gives a Mirror its base value (K66)', () => {
    const beside = score([[0, plain('a', { baseValue: 40 })], [1, mirror()], [2, plain('c')]], { relics: ['looking-glass'] });
    expect(partOf(beside, 'm')).toMatchObject({ amount: 80, notes: [`Base 80 (${DEE})`] });
    const lone = score([[0, plain('a')], [1, mirror()], [2, plain('c')]], { relics: ['looking-glass'] });
    expect(partOf(lone, 'm')).toMatchObject({ amount: 10, notes: ['Base 10'] });
    // The Mirror alone borrows the base. The Alchemist's Folly overrides it.
    const bare = score([[0, plain('a', { baseValue: 40 })], [1, mirror()], [2, plain('c')]]);
    expect(partOf(bare, 'm')?.notes).toEqual(['Base 40 (Mirror)']);
    const folly = score([[0, plain('a', { baseValue: 40 })], [1, mirror()], [2, plain('c')]], { relics: ['looking-glass'] }, ['alchemists-folly']);
    expect(partOf(folly, 'm')?.notes[0]).not.toContain(DEE);
    // A plain stone beside it with the same base is never credited to the relic.
    expect(partOf(beside, 'a')?.notes).toEqual(['Base 40']);
  });

  it('reads a crooked line from one end round its corner to the other (K84)', () => {
    for (const id of BOARD_IDS) {
      const base = boardOf(id);
      const bent = withCrooked(base);
      bent.mills.forEach((line, millId) => {
        const order = readingOrder(line, bent.points);
        expect([...order].sort((a, b) => a - b), `${id} line ${millId}`).toEqual([...line].sort((a, b) => a - b));
        // The middle point of a straight line, and the corner of a crooked one, reads second.
        expect(order[1], `${id} line ${millId} [${line}] read [${order}]`).toBe(line[1]);
        if (isCrooked(bent, millId)) return;
        // A straight line still reads left to right, top to bottom, or from the outside in (then top, then left).
        expect(line).toEqual(base.mills[millId]);
        const [first, , last] = order.map((pos) => bent.points[pos]);
        const reach = (p: { x: number; y: number }) => (p.x - 50) ** 2 + (p.y - 50) ** 2;
        const where = `${id} line ${millId} [${line}] read [${order}]`;
        if (Math.abs(first.y - last.y) < 0.5) expect(first.x, where).toBeLessThan(last.x);
        else if (Math.abs(first.x - last.x) < 0.5) expect(first.y, where).toBeLessThan(last.y);
        else {
          const outer = reach(first) - reach(last) || last.y - first.y || last.x - first.x;
          expect(outer, where).toBeGreaterThan(0);
        }
      });
    }
    const classic = withCrooked(boardOf('classic'));
    expect(readingOrder([1, 0, 7], classic.points)).toEqual([1, 0, 7]);
    expect(readingOrder([5, 6, 7], classic.points)).toEqual([7, 6, 5]);
  });

  it('lets a Mirror at the end of a crooked line copy the corner stone beside it (K84)', () => {
    const geometry = withCrooked(boardOf('classic'));
    // 1, 0 and 7 bend round corner 0: the Gold on the corner is beside the Mirror at 7.
    const scored = score([[0, gold()], [1, plain('p')], [7, mirror()]], { relics: ['the-crooked-rule'] });
    expect(geometry.mills[scored.mills[0].millId]).toEqual([1, 0, 7]);
    const part = scored.mills[0].parts.find((entry) => entry.stoneId === 'm');
    expect(part?.notes).toContain('Mirrors Gold');
    expect(scored.money.filter((gain) => gain.source === 'Gold').map((gain) => gain.stoneId).sort()).toEqual(['g', 'm']);
    // Dee's Black Mirror and Hall of Mirrors read the Gold beside it too, not the far end.
    const relics: RelicId[] = ['the-crooked-rule', 'hall-of-mirrors', 'looking-glass'];
    const lent = score([[0, gold()], [1, plain('p')], [7, mirror()]], { relics });
    expect(lent.mills[0].parts.find((entry) => entry.stoneId === 'm')?.notes).toEqual([`Base 80 (${DEE})`, 'Mirrors Gold', 'New line +25']);
  });
});
