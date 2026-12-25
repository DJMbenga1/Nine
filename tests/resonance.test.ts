import { describe, expect, it } from 'vitest';
import { reckon, totalOf } from '../src/reckoning';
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
      [0, red('a', 20)],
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
  it('pays Topaz for every hop on each receiving line', () => {
    const scored = line([0, 1, 2, 9, 17, 8, 10, 11, 12].map(pos => [
      pos, { ...red(String(pos)), type: pos === 10 ? 'topaz' : 'ordinary' },
    ]), { previousCompleted: [12, 4, 5] });
    expect(scored.money.map(gain => [gain.source, gain.amount])).toEqual([['Topaz', 4], ['Topaz', 6]]);
  });

  it('sends half the new mill through each shared stone and rounds down', () => {
    const scored = chain();
    expect(scored.mills[0]?.total).toBe(120);
    expect(scored.resonance.map((award) => [award.millId, award.distance, award.points])).toEqual([
      [12, 1, 60],
      [4, 2, 30],
      [5, 3, 15],
    ]);
    expect(scored.points).toBe(225);
    expect(scored.money).toEqual([]);
    expect(scored.rubyGains).toEqual([]);
  });

  it('pays The Compasses on an isolated Restoration using Simple mastery only', () => {
    const patch = { scoredLines: [0], relics: ['first-principles'] as const, mastery: { simple: 3, restoration: 2 } };
    const isolated = line([[0, red('a')], [1, red('b')], [2, red('c')]], patch);
    expect(isolated.mills[0].flats.find(f => f.relic === 'first-principles')?.amount).toBe(90);
    expect(chain(patch).relics).not.toContain('first-principles');
  });

  it('caps the percentage on The Long Road at three hops and keeps it out of the pulse and Harmonica', () => {
    const scored = line([0, 1, 2, 9, 17, 8, 10, 11, 12, 3, 19].map(p => [p, red(String(p))]), {
      previousCompleted: [12, 4, 5, 13], reflectionAwarded: true, millUpgrade: 15910,
      relics: ['the-long-road', 'the-long-road', 'aftershock'],
    });
    expect(scored.resonance.map(a => [a.points, a.road])).toEqual([
      [8000, 4800], [4000, 4800], [2000, 3600], [1000, 1800],
    ]);
    expect(scored.aftershock).toBe(2000);
    expect(scored.points).toBe(48000);
  });

  it('uses the winning Bell share for The Long Road and preserves exact points in the reckoning', () => {
    const scored = chain({
      engravings: [['bell']], relics: ['the-long-road', ...Array(50).fill('opening-move')],
    });
    const pulse = 120n * 3n ** 50n;
    const road = pulse * 3n / 10n;
    expect(scored.resonance).toHaveLength(3);
    for (const award of scored.resonance) {
      expect(award).toMatchObject({ bell: true, distance: 1, roadExact: String(road) });
    }
    const expected = pulse + 3n * (pulse + road);
    expect(scored.exact).toBe(String(expected));
    expect(totalOf(reckon({ ok: true, state: createRun(1), score: scored }))).toBe(expected);
  });

  it('rounds each Swell copy down on the retained share before passing the pulse on', () => {
    const scored = chain({ millUpgrade: 19, engravings: [[], ['amplifying-seal', 'amplifying-seal']] });
    // 69 retained, then two copies each add 120 + 6.
    expect(scored.resonance.map(a => a.points)).toEqual([321, 160, 80]);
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
    // Half of the 90-point pulse.
    expect(echoed.resonance).toEqual([
      expect.objectContaining({ millId: 12, sourceId: 0, points: 45, distance: 1 }),
    ]);
    expect(echoed.points).toBe(90);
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
    // The second arm sends 75, halved to 37 and 18.
    expect(scored.resonance[0]?.points).toBe(18);
    expect(scored.resonance.some((award) => award.millId === 0)).toBe(false);
  });

  it('chooses the strongest shortest path and breaks ties by mill id', () => {
    const outer: [number, Stone][] = [0, 1, 2, 3, 4, 5, 6, 7].map((pos) => [pos, red(`p${pos}`)]);
    const plain = line(outer, { previousCompleted: [0, 1, 2] });
    const far = plain.resonance.find((award) => award.millId === 1);
    expect(far?.path).toEqual([3, 0, 1]);
    expect(far?.points).toBe(20);

    const conducted = line(outer, {
      previousCompleted: [0, 1, 2],
      engravings: Array.from({ length: 24 }, (_, pos) => (pos === 2 ? ['conductor' as const] : [])),
    });
    const better = conducted.resonance.find((award) => award.millId === 1);
    expect(better?.path).toEqual([3, 0, 1]);
    // The Conductor retains 80% of 40.
    expect(better?.points).toBe(32);
    expect(better?.conductor).toBe(true);
    expect(better?.retention).toBe(80);
  });

  it('applies a seal after retention and lets mastery, Rosenkreutz\'s Lamp, and Kircher\'s Trumpet stack', () => {
    const sealed = chain({
      engravings: Array.from({ length: 24 }, (_, pos) => (pos === 1 ? ['conductor' as const, 'amplifying-seal' as const] : [])),
    });
    // Retain 96 of 120, then add 9 + 120 for Swell.
    expect(sealed.resonance[0]).toEqual(expect.objectContaining({
      millId: 12,
      points: 225,
      retention: 80,
      conductor: true,
      seal: true,
    }));

    const grown = chain({ relics: ['perpetuity', 'amplifier'] });
    expect(grown.resonance.map((award) => award.points)).toEqual([198, 326, 537]);
    expect(grown.resonance[0]?.retention).toBe(165);
    const mastered = chain({ mastery: { linked: 11 } });
    expect(mastered.resonance[0]?.retention).toBe(100);
    // 80 in stone values plus 40 for Linked and ten levels at 55.
    expect(mastered.mills[0]?.total).toBe(670);

    const amplified = chain({ relics: ['amplifier'] });
    expect(amplified.resonance[0]?.retention).toBe(90);
  });

  it('pays aftershock twice more for the farthest recipient and ignores a pulse that fades to nothing', () => {
    const shocked = chain({ relics: ['aftershock'] });
    expect(shocked.aftershock).toBe(30);
    expect(shocked.points).toBe(255);

    // A 15-point Restoration sends 30. At half retention the fourth line receives 1.
    // Reflection is already earned so only resonance and the aftershock are added.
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
      { previousCompleted: [12, 4, 5, 13], scoredLines: [0], relics: ['ouroboric-echo', 'aftershock'], reflectionAwarded: true },
    );
    expect(faint.mills[0]?.total).toBe(15);
    expect(faint.resonance.map((award) => [award.millId, award.distance, award.points])).toEqual([
      [12, 1, 15],
      [4, 2, 7],
      [5, 3, 3],
      [13, 4, 1],
    ]);
    expect(faint.aftershock).toBe(2);
    expect(faint.points).toBe(43);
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
    expect(linked.points).toBe(135);
  });

  it('scores Spectrum stones and their cuts once while keeping the award out of the pulse', () => {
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
    expect(scored.achievements).toEqual([{ id: 'spectrum', mills: [0, 12, 6], points: 375 }]);
    expect(scored.mills[0]?.total).toBe(80);
    expect(scored.resonance.map((award) => award.points)).toEqual([40]);
    expect(scored.points).toBe(495);
    expect(scored.money).toEqual([{ source: 'Gilded', amount: 1, position: 9, stoneId: 'c' }]);
    expect(scored.rubyGains).toEqual([{ stoneId: 'd', amount: 10 }]);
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
    expect(preview?.points).toBe(135);
    expect(preview?.resonance[0]?.points).toBe(45);
    expect(placed.score?.points).toBe(preview?.points);
    expect(placed.outcome).toBe('win');
    expect(placed.state.phase).toBe('shop');
    expect(placed.state.score).toBe(135);
  });
});
