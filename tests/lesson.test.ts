import { studyFormation } from '../src/game/lessonSteps';
import { describe, expect, it } from 'vitest';
import { buyRelic, buyService, createRun, discardStone, leaveShop, moveStone, moveTargets, placeStone, placementTargets, previewDiscard, previewMove, previewPlace } from '../src/game/game';
import { firstLesson, lessonHint, lessonOffers, acceptGift } from '../src/lesson';
import { renderStrike } from '../src/resonators';

function firstShop() {
  let game = studyFormation(firstLesson());
  for (let i = 0; i < 3; i++) {
    expect(lessonHint(game)?.points).toContain(i);
    const result = placeStone(game, i, i);
    if (i === 2) {
      expect(result.score?.relics).toContain('first-principles');
      expect(result.score?.points).toBe(60);
    }
    game = result.state;
  }
  expect(game.roundMills).toBe(1);
  expect(lessonHint(game)?.points).toEqual([1, 9]);
  expect(placementTargets(game)).toEqual([]);
  expect(placeStone(game, 0, 9).ok).toBe(false);
  expect(moveTargets(game, 0)).toEqual([]);
  expect(moveStone(game, 0, 7).ok).toBe(false);
  expect(previewMove(game, 0, 7)).toBeNull();
  expect(moveTargets(game, 1)).toEqual([9]);
  game = moveStone(game, 1, 9).state;
  expect(lessonHint(game)?.points).toEqual([9, 1]);
  expect(moveTargets(game, 9)).toEqual([1]);
  expect(moveStone(game, 9, 8).ok).toBe(false);
  game = moveStone(game, 9, 1).state;
  expect(game.phase).toBe('shop');
  return game;
}

describe('The First Lesson', () => {
  it('requires the Ledger, then accepts only blue stones on the rings', () => {
    const start = firstLesson();
    expect(lessonHint(start)?.text).toContain('Simple Mill');
    expect(placementTargets(start)).toEqual([]);
    expect(placeStone(start, 0, 0).ok).toBe(false);
    const game = studyFormation(start);
    expect(studyFormation(game)).toBe(game);
    expect(placementTargets(game, 0)).toEqual([0, 1, 2]);
    expect(placementTargets(game, 3)).toEqual([]);
    expect(previewDiscard(game, 0)).toBeNull();
    expect(previewPlace(game, 3, 0)).toBeNull();
    expect(previewPlace(game, 0, 3)).toBeNull();
    for (const refused of [placeStone(game, 3, 0), placeStone(game, 0, 3), discardStone(game, 0)]) {
      expect(refused.ok).toBe(false);
      expect(refused.state).toBe(game);
    }
    const right = placeStone(game, 0, 2).state;
    expect(lessonHint(right)?.points).toEqual([0, 1]);
    expect(moveStone(right, 2, 3).ok).toBe(false);
    const normal = createRun(game.seed);
    expect(lessonHint(normal)).toBeNull();
    expect(placeStone(normal, 3, 3).ok).toBe(true);
    expect(discardStone(normal, 0).ok).toBe(true);
  });

  it('keeps the corner last even when a cull puts the fifth blue stone deeper in the bag', () => {
    const shop = firstShop();
    const culled = buyService(shop, shop.shop!.services.findIndex(s => s.id === 'cull'), 's06', null);
    expect(culled.ok).toBe(true);
    let game = studyFormation(leaveShop(acceptGift(culled.state, 'twin-crown')));
    for (const point of [4, 0, 3, 1]) {
      expect(placeStone(game, 0, 2).ok).toBe(false);
      game = placeStone(game, game.hand.findIndex(s => s.color === 'blue'), point).state;
    }
    expect(lessonHint(game)?.text).toContain('Discard');
    expect(placementTargets(game)).toEqual([]);
    expect(moveTargets(game, 1)).toEqual([]);
    for (let i = 0; i < 4 && !game.hand.some(s => s.color === 'blue'); i++) {
      game = discardStone(game, 0).state;
    }
    const hand = game.hand.findIndex(s => s.color === 'blue');
    expect(placementTargets(game, hand)).toEqual([2]);
    expect(discardStone(game, hand).ok).toBe(false);
    expect(placeStone(game, hand, 2).score?.double).toBe(true);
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
          expect(lessonHint(game)?.text).toContain('Double Mill');
          expect(placeStone(game, 0, 0).ok).toBe(false);
          game = studyFormation(game);
          expect(lessonHint(game)?.points).toEqual([0, 1, 3, 4]);
          expect(placeStone(game, 0, 2).ok).toBe(false);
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
