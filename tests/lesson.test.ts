import { describe, expect, it } from 'vitest';
import { buyRelic, createRun, discardStone, leaveShop, moveStone, placeStone } from '../src/game/game';
import { firstLesson, lessonHint, lessonOffers, acceptGift } from '../src/lesson';
import { renderStrike } from '../src/resonators';

function firstShop() {
  let game = firstLesson();
  for (let i = 0; i < 3; i++) {
    expect(lessonHint(game)?.points).toContain(i);
    const result = placeStone(game, i, i);
    if (i === 2) {
      expect(result.score?.relics).toContain('first-principles');
      expect(result.score?.points).toBe(50);
    }
    game = result.state;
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
    expect(lessonOffers(shop)).toEqual(['twin-crown', 'opening-move', 'master-mason']);
    for (const gift of lessonOffers(shop)) {
      const chosen = acceptGift(shop, gift);
      expect(chosen.money).toBe(shop.money);
      expect(lessonOffers(chosen)).toEqual([]);
      expect(acceptGift(chosen, 'traveler')).toBe(chosen);
      let game = leaveShop(chosen);
      for (const round of [2, 3]) {
        expect(game.round).toBe(round);
        if (round === 2) {
          expect(lessonHint(game)?.points).toEqual([0, 1, 3, 4]);
          const detour = placeStone(game, 0, 2);
          expect(detour.ok).toBe(true);
          expect(lessonHint(detour.state)?.points).toBeUndefined();
        } else {
          expect(game.challenge.measure.omens).toEqual(['empty-hand']);
          expect(lessonHint(game)?.text).toContain('Discard');
          const discard = discardStone(game, 0);
          expect(discard.ok).toBe(true);
          expect(discard.state.actions).toBe(game.actions - 1);
          expect(lessonHint(discard.state)).toBeNull();
        }
        for (const p of [0, 1, 3, 4, 2]) {
          if (round === 2) expect(lessonHint(game)?.points).toContain(p);
          const result = placeStone(game, game.hand.findIndex(s => s.color === 'blue'), p);
          expect(result.ok).toBe(true);
          if (p === 2) expect(result.score?.double).toBe(true);
          if (p === 2 && round === 2) expect(result.score?.relics).toContain(gift);
          game = result.state;
        }
        const remaining = game.actions;
        for (let i = 0; i < remaining && game.phase === 'playing'; i++) {
          const slide = moveStone(game, i % 2 ? 9 : 1, i % 2 ? 1 : 9);
          expect(slide.ok).toBe(true);
          game = slide.state;
        }
        expect(game.phase).toBe('shop');
        // The Mason's Mark needs more Restorations for III. This visit sells a refill for the blue Double.
        if (round === 2 && gift === 'master-mason') {
          const offer = game.shop!.relics.findIndex(item => item.id === 'the-blue-hour');
          const purchase = buyRelic(game, offer);
          expect(purchase.ok).toBe(true);
          game = purchase.state;
        }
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
