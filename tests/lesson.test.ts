import { describe, expect, it } from 'vitest';
import { createRun, leaveShop, moveStone, placeStone } from '../src/game/game';
import { firstLesson, lessonHint, lessonOffers, acceptGift } from '../src/lesson';
import { renderStrike } from '../src/resonators';

function firstShop() {
  let game = firstLesson();
  for (let i = 0; i < 3; i++) {
    expect(lessonHint(game)?.points).toContain(i);
    game = placeStone(game, i, i).state;
  }
  expect(game.roundMills).toBe(1);
  expect(lessonHint(game)?.points).toEqual([1, 9]);
  for (let i = 0; i < 2; i++) {
    game = moveStone(game, 1, 9).state;
    expect(lessonHint(game)?.points).toEqual([9, 1]);
    game = moveStone(game, 9, 1).state;
  }
  expect(game.phase).toBe('shop');
  return game;
}

describe('The First Lesson', () => {
  it('allows detours and keeps ordinary attempts separate even on the same seed', () => {
    const game = firstLesson();
    expect(lessonHint(createRun(game.seed))).toBeNull();
    const other = placeStone(game, 3, 0);
    expect(other.ok).toBe(true);
    expect(lessonHint(other.state)?.points).toBeUndefined();
  });

  it('offers one free choice and preserves it through the Omen and into normal play', () => {
    const shop = firstShop();
    expect(lessonOffers(shop)).toHaveLength(3);
    for (const gift of lessonOffers(shop)) {
      const chosen = acceptGift(shop, gift);
      expect(chosen.money).toBe(shop.money);
      expect(lessonOffers(chosen)).toEqual([]);
      expect(acceptGift(chosen, 'traveler')).toBe(chosen);
      let game = leaveShop(chosen);
      for (const round of [2, 3]) {
        expect(game.round).toBe(round);
        if (round === 3) expect(game.challenge.measure.omens).toEqual(['empty-hand']);
        for (const p of [0, 1, 3, 4, 2]) {
          if (round === 2 && p !== 0) expect(lessonHint(game)?.points).toContain(p);
          const result = placeStone(game, game.hand.findIndex(s => s.color === 'blue'), p);
          expect(result.ok).toBe(true);
          if (p === 2) expect(result.score?.double).toBe(true);
          game = result.state;
        }
        for (let i = 0; i < 6 && game.phase === 'playing'; i++)
          game = moveStone(game, i % 2 ? 9 : 1, i % 2 ? 1 : 9).state;
        expect(game.phase).toBe('shop');
        game = leaveShop(game);
      }
      expect(game.round).toBe(4);
      expect(game.lesson).toBeUndefined();
      expect(game.relics).toContain(gift);
      expect(game.phase).toBe('playing');
    }
  });
});

it('renders finite, bounded strikes with quiet tails at common device rates', () => {
  for (const rate of [44100, 48000]) {
    for (const material of ['walnut', 'slate', 'brass', 'felt'] as const) {
      const wave = renderStrike(material, rate);
      expect(wave[0]).toBe(0);
      expect(wave.every(x => Math.abs(x) <= 1)).toBe(true);
      expect(wave.some(x => Math.abs(x) > .5)).toBe(true);
      expect(Math.abs(wave[wave.length - 1])).toBeLessThan(.002);
    }
  }
});
