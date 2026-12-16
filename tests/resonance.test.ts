import { describe, expect, it } from 'vitest';
import { emptyBoard } from '../src/game/board';
import { createRun, placeStone, previewPlace } from '../src/game/game';
import { evaluateTransition } from '../src/game/scoring';
import type { Stone } from '../src/game/types';
import { arrange, asOrdinary, colorsBySize, stone } from './helpers';

function line(entries: [number, Stone][], patch: Partial<Parameters<typeof evaluateTransition>[0]> = {}) {
  const board = emptyBoard();
  for (const [pos, entry] of entries) board[pos] = entry;
  return evaluateTransition({
    board,
    previousCompleted: [],
    scoredLines: [],
    relics: [],
    millUpgrade: 0,
    firstMillScored: false,
    action: 'place',
    movedStoneId: null,
    ...patch,
  });
}

const red = (id: string, base = 10): Stone => stone({ id, color: 'red', baseValue: base });

function chain(patch: Partial<Parameters<typeof evaluateTransition>[0]> = {}) {
  return line(
    [
      [0, red('a', 22)],
      [1, red('b', 20)],
      [2, red('c', 20)],
      [9, red('d')],
      [17, red('e')],
      [8, red('f')],
      [10, red('g')],
      [11, red('h')],
      [12, red('i')],
    ],
    { previousCompleted: [12, 4, 5], ...patch },
  );
}

describe('resonance', () => {
  it('sends half the new mill through each shared stone and rounds down', () => {
    const scored = chain();
    expect(scored.mills[0]?.total).toBe(100);
    expect(scored.resonance.map((award) => [award.millId, award.distance, award.points])).toEqual([
      [12, 1, 50],
      [4, 2, 25],
      [5, 3, 12],
    ]);
    expect(scored.points).toBe(187);
    expect(scored.money).toEqual([]);
    expect(scored.rubyGains).toEqual([]);
  });

  it('does not let a restoration start a pulse unless The Second Serpent is owned', () => {
    const board: [number, Stone][] = [
      [0, red('a')],
      [1, red('b')],
      [2, red('c')],
      [9, red('d')],
      [17, red('e')],
    ];
    const quiet = line(board, { previousCompleted: [12], scoredLines: [0] });
    expect(quiet.mills[0]?.formation).toBe('restoration');
    expect(quiet.resonance).toEqual([]);
    // 30 + the level-1 Restoration 15.
    expect(quiet.points).toBe(45);

    const echoed = line(board, { previousCompleted: [12], scoredLines: [0], relics: ['ouroboric-echo'] });
    // Half of 45, rounded down.
    expect(echoed.resonance).toEqual([
      expect.objectContaining({ millId: 12, sourceId: 0, points: 22, distance: 1 }),
    ]);
    expect(echoed.points).toBe(67);
  });

  it('keeps a previously scored line inside a double mill from starting resonance', () => {
    const scored = line(
      [
        [0, red('shared')],
        [1, red('a')],
        [2, red('b')],
        [6, red('c')],
        [7, red('d')],
        [9, red('e')],
        [17, red('f')],
      ],
      { previousCompleted: [12], scoredLines: [0] },
    );
    expect(scored.mills.find((mill) => mill.millId === 0)?.reformed).toBe(true);
    expect(scored.resonance.map((award) => award.millId)).toEqual([12]);
    expect(scored.resonance[0]?.sourceId).toBe(3);
    expect(scored.resonance[0]?.distance).toBe(2);
    // Double gives 98, then the pulse halves to 49 and 24.
    expect(scored.resonance[0]?.points).toBe(24);
    expect(scored.resonance.some((award) => award.millId === 0)).toBe(false);
  });

  it('chooses the strongest shortest path and breaks ties by mill id', () => {
    const outer: [number, Stone][] = [0, 1, 2, 3, 4, 5, 6, 7].map((pos) => [pos, red(`p${pos}`)]);
    const plain = line(outer, { previousCompleted: [0, 1, 2] });
    const far = plain.resonance.find((award) => award.millId === 1);
    expect(far?.path).toEqual([3, 0, 1]);
    expect(far?.points).toBe(17);

    const conducted = line(outer, {
      previousCompleted: [0, 1, 2],
      engravings: Array.from({ length: 24 }, (_, pos) => (pos === 2 ? ['conductor' as const] : [])),
    });
    const better = conducted.resonance.find((award) => award.millId === 1);
    expect(better?.path).toEqual([3, 0, 1]);
    // 34 arrives on line 0; the Conductor keeps 50 + 30 = 80% of it.
    expect(better?.points).toBe(27);
    expect(better?.conductor).toBe(true);
    expect(better?.retention).toBe(80);
  });

  it('applies a seal after retention and lets mastery, Rosenkreutz\'s Lamp, and Kircher\'s Trumpet stack', () => {
    const sealed = chain({
      engravings: Array.from({ length: 24 }, (_, pos) => (pos === 1 ? ['conductor' as const, 'amplifying-seal' as const] : [])),
    });
    // 100 × (50 + 30)% = 80, then Swell adds 120 with at least three standing mills.
    expect(sealed.resonance[0]).toEqual(expect.objectContaining({
      millId: 12,
      points: 200,
      retention: 80,
      conductor: true,
      seal: true,
    }));

    const grown = chain({ relics: ['perpetuity', 'amplifier'] });
    expect(grown.resonance.map((award) => award.points)).toEqual([165, 272, 448]);
    expect(grown.resonance[0]?.retention).toBe(165);
    const mastered = chain({ mastery: { linked: 11 } });
    expect(mastered.resonance[0]?.retention).toBe(100);
    // 62 in stone values plus 38 for Linked and ten levels at 56.
    expect(mastered.mills[0]?.total).toBe(660);

    const amplified = chain({ relics: ['amplifier'] });
    expect(amplified.resonance[0]?.retention).toBe(90);
  });

  it('pays aftershock twice more for the farthest recipient and ignores a pulse that fades to nothing', () => {
    const shocked = chain({ relics: ['aftershock'] });
    expect(shocked.aftershock).toBe(24);
    expect(shocked.points).toBe(211);

    // A Restoration of three stones worth nothing scores only its level-1 bonus, 15. Halved at each
    // line it crosses, the pulse reaches line 12 with 7, line 4 with 3 and line 5 with 1, and fades
    // to nothing before line 13, four lines away: that line gets no award, and Mesmer's Harmonica pays
    // on line 5 (1 × 2) as the farthest line actually reached. Lines 0, 4 and 13 share no stone, so
    // Equilibrium is marked as already earned to keep it out of the total.
    const faint = line(
      [
        [0, red('a', 0)],
        [1, red('b', 0)],
        [2, red('c', 0)],
        [9, red('d')],
        [17, red('e')],
        [8, red('f')],
        [10, red('g')],
        [11, red('h')],
        [12, red('i')],
        [3, red('j')],
        [19, red('k')],
      ],
      { previousCompleted: [12, 4, 5, 13], scoredLines: [0], relics: ['ouroboric-echo', 'aftershock'], equilibriumAwarded: true },
    );
    expect(faint.mills[0]?.total).toBe(15);
    expect(faint.resonance.map((award) => [award.millId, award.distance, award.points])).toEqual([
      [12, 1, 7],
      [4, 2, 3],
      [5, 3, 1],
    ]);
    expect(faint.resonance.some((award) => award.millId === 13)).toBe(false);
    expect(faint.aftershock).toBe(2);
    expect(faint.points).toBe(28);
  });

  it('doubles an isolated mill and pays the hermit without sending resonance', () => {
    const alone = line(
      [
        [0, red('a')],
        [1, red('b')],
        [2, red('c')],
      ],
      { relics: ['isolation', 'the-hermit'] },
    );
    expect(alone.mills[0]?.multipliers.map((mult) => mult.label)).toEqual(['The Anchorite\'s Cell']);
    // The Hermit pays 2 for each of the 21 empty points: (30 + 42) × 2.
    expect(alone.mills[0]?.total).toBe(144);
    expect(alone.resonance).toEqual([]);

    const linked = line(
      [
        [0, red('a')],
        [1, red('b')],
        [2, red('c')],
        [6, red('d')],
        [7, red('e')],
      ],
      { previousCompleted: [0], relics: ['isolation'] },
    );
    expect(linked.mills[0]?.multipliers).toEqual([]);
    expect(linked.points).toBe(102);
  });

  it('keeps spectrum and a golden stone on the receiving mill out of the pulse', () => {
    const scored = line(
      [
        [0, stone({ id: 'a', color: 'red' })],
        [1, stone({ id: 'wild', type: 'prism', color: 'blue' })],
        [2, stone({ id: 'b', color: 'red' })],
        [9, stone({ id: 'c', color: 'blue', type: 'golden' })],
        [17, stone({ id: 'd', color: 'blue', type: 'ruby' })],
        [12, stone({ id: 'e', color: 'green' })],
        [13, stone({ id: 'f', color: 'green' })],
        [14, stone({ id: 'g', color: 'green' })],
      ],
      { previousCompleted: [12, 6] },
    );
    expect(scored.achievements).toEqual([{ id: 'spectrum', points: 375 }]);
    expect(scored.mills[0]?.total).toBe(68);
    expect(scored.resonance.map((award) => award.points)).toEqual([34]);
    expect(scored.points).toBe(477);
    expect(scored.money).toEqual([]);
    expect(scored.rubyGains).toEqual([]);
  });

  it('matches the preview and counts resonance before the round can end', () => {
    const opened = asOrdinary(createRun(6, { keepsakes: false }));
    const [primary, other] = colorsBySize(opened);
    const reds = primary.ids;
    const blues = other.ids;
    const state = arrange(opened, {
      hand: [reds[4], blues[0], blues[1], blues[2]],
      board: { 0: reds[0], 1: reds[1], 2: reds[2], 6: reds[3] },
      target: 70,
    });
    const index = state.hand.findIndex((entry) => entry.id === reds[4]);
    const preview = previewPlace(state, index, 7);
    const placed = placeStone(state, index, 7);
    expect(preview?.points).toBe(102);
    expect(preview?.resonance[0]?.points).toBe(34);
    expect(placed.score?.points).toBe(preview?.points);
    expect(placed.outcome).toBe('win');
    expect(placed.state.phase).toBe('shop');
    expect(placed.state.score).toBe(102);
  });
});
