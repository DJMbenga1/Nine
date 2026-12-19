import { describe, expect, it } from 'vitest';
import { RELIC_DEFS, relicPrice } from '../src/game/defs';
import { relicForecast } from '../src/reliclinks';
import { buyRelic, createRun, editMeasure, placeStone, previewPlace, setTarget } from '../src/game/game';
import type { GameState, Stone } from '../src/game/types';
import { reckon, totalOf } from '../src/reckoning';
import { asOrdinary, stone } from './helpers';

function setup(...stones: Partial<Stone>[]) {
  const g = setTarget(asOrdinary(createRun(31, { keepsakes: false, challenges: false })), 999999);
  g.auspices = [];
  g.relics = ['accord'];
  const piece = (i: number) => stone({ id: 's' + i, type: 'ruby', ...stones[i] });
  g.board[0] = piece(0);
  g.board[1] = piece(1);
  g.hand[0] = piece(2);
  return g;
}
const mill = (g: GameState) => previewPlace(g, 0, 2)!.mills[0];
const accord = (g: GameState) => mill(g).flats.find(f => f.label === 'Accord');

describe('Accord', () => {
  it('is an uncommon $7 Workshop purchase', () => {
    expect(RELIC_DEFS.accord.rarity).toBe('uncommon');
    expect(relicPrice('accord')).toBe(7);
    const g = setTarget(createRun(7, { keepsakes: false, challenges: false }), 0);
    const bought = buyRelic({ ...g, money: 7, shop: { ...g.shop!, relics: [{ id: 'accord', sold: false }] } }, 0);
    expect(bought.ok).toBe(true);
    expect(bought.state.money).toBe(0);
    expect(bought.state.relics).toContain('accord');
  });

  it('only pays and appears in the forecast and reckoning with an active relic', () => {
    const g = setup();
    const plain = { ...g, relics: [] };
    const hollow = editMeasure(g, m => ({ ...m, omens: ['hollow'] }));
    for (const game of [plain, hollow]) {
      const preview = previewPlace(game, 0, 2)!;
      expect(preview.points).toBe(30);
      expect(preview.relics).not.toContain('accord');
      expect(accord(game)).toBeUndefined();
      expect(relicForecast(preview, game)).toEqual([]);
      expect(placeStone(game, 0, 2).score).toEqual(preview);
    }
    const played = placeStone(g, 0, 2);
    expect(played.score!.points).toBe(60);
    expect(played.score!.relics).toContain('accord');
    expect(accord(g)?.relic).toBe('accord');
    expect(relicForecast(played.score!, g)).toEqual(['Accord +30']);
    expect(reckon(played).some(b => b.kind === 'mill' && b.relics.includes('accord'))).toBe(true);
    g.relics.push('accord');
    const stacked = previewPlace(g, 0, 2)!;
    expect(stacked.points).toBe(90);
    expect(relicForecast(stacked, g)).toEqual(['Accord +60']);
  });

  it('rewards raising the lowest score, including active stone bonuses, before line multipliers', () => {
    const g = setup({ baseValue: 50 }, { type: 'golden', baseValue: 35 }, { type: 'sapphire' });
    g.relics.push('opening-move');
    const preview = previewPlace(g, 0, 2)!;
    expect(accord(g)?.amount).toBe(3 * 35);
    expect(preview.mills[0].total).toBe((50 + 35 + 35 + 105) * 3);
    expect(placeStone(g, 0, 2).score).toEqual(preview);
    g.board[0]!.baseValue = 500;
    expect(accord(g)?.amount).toBe(105);
    g.board[1]!.baseValue = 20;
    expect(accord(g)?.amount).toBe(60);
  });

  it('evaluates each arm of a Double Mill independently', () => {
    const g = setup();
    g.board[3] = stone({ id: 'other', type: 'ruby' });
    g.board[4] = stone({ id: 'plain' });
    g.relics.push('twin-crown');
    const score = previewPlace(g, 0, 2)!;
    expect(score.double).toBe(true);
    const [cut, plain] = score.mills;
    expect(cut.flats.some(f => f.label === 'Accord')).toBe(true);
    expect(plain.flats.some(f => f.label === 'Accord')).toBe(false);
    // Compare each arm to itself. The Astrolabe pays extra on the second.
    g.board[0]!.type = 'ordinary';
    const control = previewPlace(g, 0, 2)!.mills;
    expect(cut.total - control[0].total).toBe(30 * 4);
    expect(plain.total).toBe(control[1].total);
  });

  it('uses the shared stone’s original score for both arms without paying it twice', () => {
    const g = setup({}, {}, { baseValue: 5 });
    g.board[3] = stone({ id: 'other', type: 'ruby' });
    g.board[4] = stone({ id: 'end', type: 'ruby' });
    const score = previewPlace(g, 0, 2)!;
    expect(score.mills.map(m => m.flats.find(f => f.relic === 'accord')?.amount)).toEqual([15, 15]);
    expect(score.mills.flatMap(m => m.parts).filter(p => p.position === 2)).toHaveLength(1);
    expect(placeStone(g, 0, 2).score).toEqual(score);
    g.hand[0].type = 'ordinary';
    expect(previewPlace(g, 0, 2)!.mills.flatMap(m => m.flats).some(f => f.relic === 'accord')).toBe(false);
  });

  it('cannot fill a missing cut with a stack, a ghost, or a repeated activation', () => {
    const g = setup({ enhancements: ['golden', 'sapphire'] }, { type: 'ordinary' });
    g.engravings[0] = ['echo'];
    expect(mill(g).parts.length).toBeGreaterThan(3);
    expect(accord(g)).toBeUndefined();
    g.board[1]!.type = 'ruby';
    expect(accord(g)?.amount).toBe(30);
    g.board[1]!.spectral = true;
    expect(accord(g)).toBeUndefined();
  });

  it('requires three active stones, respecting Dormancy, The Unread Marks and Sanctuary', () => {
    const g = setup();
    expect(accord(editMeasure(g, m => ({ ...m, dormant: [1] })))).toBeUndefined();
    const erased = editMeasure(g, m => ({ ...m, omens: ['erasure'] }));
    erased.engravings[0] = ['sanctuary'];
    erased.engravings[1] = ['sanctuary'];
    expect(accord(erased)).toBeUndefined();
    erased.engravings[2] = ['sanctuary'];
    expect(accord(erased)?.amount).toBe(30);
  });

  it('counts the actual turn of a stone even if an Eternal played it earlier', () => {
    const g = setup({ intrinsic: 'eternal', baseValue: 60 }, {}, { baseValue: 50 });
    g.engravings[1] = ['empowered'];
    expect(mill(g).parts.filter(p => p.position === 1).map(p => p.amount)).toEqual([10, 40]);
    expect(accord(g)?.amount).toBe(120);
  });

  it('preserves exact bonuses in the preview, total and reckoning beyond the safe integer range', () => {
    const gem: Partial<Stone> = { type: 'unstable', enhancements: Array(19).fill('unstable') };
    const g = setup(gem, gem, gem);
    const value = 10n * 7n ** 20n;
    expect(accord(g)?.exact).toBe(String(3n * value));
    const result = placeStone(g, 0, 2);
    expect(result.score?.exact).toBe(String(6n * value));
    expect(totalOf(reckon(result))).toBe(6n * value);
  });
});

describe('specialized relics', () => {
  it('uses the effective formation mastery for The Unadorned and only for uninscribed stones', () => {
    const g = setup({ type: 'ordinary' });
    g.mastery.simple = 4;
    g.relics = ['the-unadorned'];
    expect(mill(g).parts.map(p => p.amount)).toEqual([40, 10, 10]);
    for (const omen of ['false-geometry', 'great-forgetting'] as const) {
      const reduced = editMeasure(g, m => ({ ...m, omens: [omen] }));
      expect(mill(reduced).parts[0].amount).toBe(22);
    }
  });

  it('pays The Natal Chart for distinct prior lines, before adding the current line', () => {
    const g = setup();
    g.relics = ['architects-seal'];
    g.scoredLines = [2, 4];
    expect(mill(g).flats.find(f => f.relic === 'architects-seal')?.amount).toBe(90);
    const scored = placeStone(g, 0, 2);
    expect(scored.state.scoredLines).toEqual([0, 2, 4]);
  });

  it('scales The Midnight Oil on the last two actions only', () => {
    const g = setup();
    g.relics = ['night-shift'];
    const oil = (actions: number) => mill({ ...g, actions }).flats.find(f => f.relic === 'night-shift')?.amount;
    expect([oil(3), oil(2), oil(1)]).toEqual([undefined, 120, 250]);
  });
});
