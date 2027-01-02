import { DEFAULT_BALANCE, useBalance } from '../src/game/defs';
import { studyFormation } from '../src/game/lessonSteps';
import { describe, expect, it } from 'vitest';
import { buyRelic, buyService, buyStone, createRun, discardStone, grantRelic, leaveShop, moveStone, moveTargets, openingReserved, placeStone, placementTargets, previewDiscard, previewMove, previewPlace, restartRound } from '../src/game/game';
import { firstLesson, lessonEffects, lessonHint, lessonOffers, acceptGift, workshopStep, inscribeLessonStone, engraveLessonPoint } from '../src/lesson';
import { renderStrike } from '../src/resonators';
import { reckon } from '../src/reckoning';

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
  it('teaches Restoration on Original, including after a restart, without changing normal Attempts', () => {
    useBalance('original');
    try {
      expect(createRun(1189122).target).toBe(60);
      expect(restartRound(firstLesson()).targetExact).toBe('100');
      let game = studyFormation(firstLesson());
      for (const pos of [0, 1, 2]) game = placeStone(game, game.hand.findIndex(s => s.color === 'blue'), pos).state;
      expect(game).toMatchObject({ phase: 'playing', score: 60, roundMills: 1 });
      expect(moveTargets(game, 1)).toEqual([9]);
      game = moveStone(game, 1, 9).state;
      expect(moveTargets(game, 9)).toEqual([1]);
      expect(moveStone(game, 9, 1).state).toMatchObject({ phase: 'shop', roundMills: 2 });
    } finally {
      useBalance(DEFAULT_BALANCE);
    }
  });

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

  it('saves each free cut once and leaves the purse and Workshop stock alone', () => {
    const shop = firstShop();
    expect(workshopStep(shop)).toBe('stone');
    expect(workshopStep({ ...shop, lesson: undefined })).toBeNull();
    expect(workshopStep({ ...shop, lesson: { workshopSeen: true } })).toBeNull();
    expect(inscribeLessonStone(shop, shop.bag.find(s => s.color !== 'blue')!.id)).toBe(shop);
    expect(engraveLessonPoint(shop, 0)).toBe(shop);
    const blue = shop.bag.find(s => s.color === 'blue')!;
    const cut = inscribeLessonStone(shop, blue.id);
    expect(cut.bag.find(s => s.id === blue.id)?.type).toBe('ruby');
    expect(blue.type).toBe('ordinary');
    const resumed = JSON.parse(JSON.stringify(cut)) as typeof cut;
    expect(workshopStep(resumed)).toBe('point');
    expect(inscribeLessonStone(resumed, blue.id)).toBe(resumed);
    expect(engraveLessonPoint(resumed, 5)).toBe(resumed);
    const marked = engraveLessonPoint(resumed, 0);
    expect(workshopStep(marked)).toBe('recap');
    expect(engraveLessonPoint(marked, 1)).toBe(marked);
    expect(marked.engravings[0]).toEqual(['gilded']);
    expect(shop.engravings[0]).toEqual([]);
    expect(marked.money).toBe(shop.money);
    expect(marked.shop).toEqual(shop.shop);
    expect(marked.lesson?.studied).toBe('simple');
  });

  it('protects the exact inscribed stone even if a second Growth is bought', () => {
    const shop = engraveLessonPoint(inscribeLessonStone(firstShop(), 's09'), 2);
    const cull = shop.shop!.services.findIndex(s => s.id === 'cull');
    expect(buyService(shop, cull, 's09', null).ok).toBe(false);
    expect(buyService(shop, cull, 's06', null).ok).toBe(true);
    const other = buyStone(shop, shop.shop!.stones.findIndex(s => s.type === 'ruby'), 's06');
    expect(other.ok).toBe(true);
    expect(openingReserved(other.state).map(s => s.id)).toEqual(['s09', 's06']);
    const game = studyFormation(leaveShop(acceptGift(other.state, 'twin-crown')));
    const marked = game.hand.findIndex(s => s.id === 's09');
    const wrong = game.hand.findIndex(s => s.id === 's06');
    expect(marked).toBeGreaterThanOrEqual(0);
    expect(wrong).toBeGreaterThanOrEqual(0);
    expect(lessonHint(game, wrong)?.growthIndex).toBe(marked);
    expect(previewPlace(game, wrong, 1)).toBeNull();
    expect(placementTargets(game, wrong)).toEqual([]);
    expect(placeStone(game, wrong, 1).state).toBe(game);
    expect(discardStone(game, marked).ok).toBe(false);
    expect(placementTargets(game, marked)).toEqual([0, 1, 3, 4]);
    const placed = placeStone(game, marked, 4).state;
    expect(placed.board[4]?.id).toBe('s09');
    expect(placementTargets(placed, wrong)).toEqual([0, 1, 3]);
  });

  it('reports the gift and both Workshop marks across every combination of stone and point', () => {
    const shop = firstShop();
    for (const stone of shop.bag.filter(s => s.color === 'blue')) {
      for (const point of [0, 1, 2, 3, 4]) {
        const marked = engraveLessonPoint(inscribeLessonStone(shop, stone.id), point);
        let game = studyFormation(leaveShop(acceptGift(marked, 'twin-crown')));
        for (const pos of [0, 1, 3, 4, 2]) {
          const result = placeStone(game, game.hand.findIndex(s => s.color === 'blue'), pos);
          expect(result.ok).toBe(true);
          const beats = reckon(result);
          const effects = lessonEffects(game, result, beats);
          if (pos === 2) {
            const pearl = stone.intrinsic === 'ruby' ? 10 : 0;
            expect(effects).toEqual({
              relic: { id: 'twin-crown', lines: result.score!.mills.map(m => ({
                millId: m.millId, before: m.total / 4, factor: 4, after: m.total,
              })) },
              growth: { point: 0, before: 10, after: 20 + pearl, amount: 10, other: pearl ? [{ label: 'Pearl', amount: pearl }] : [] },
              coffer: { point, amount: 2 },
            });
            expect(lessonEffects({ ...game, roundMills: 2 }, result, beats)).toBeUndefined();
            expect(lessonEffects({ ...game, lesson: undefined }, result, beats)).toBeUndefined();
          } else expect(effects).toBeUndefined();
          game = result.state;
        }
      }
    }
  });

  it.each([
    ['twin-crown', 4], ['opening-move', 3],
  ] as const)('isolates %s from the other ×3 on the two lines and saves the result', (gift, factor) => {
    const shop = engraveLessonPoint(inscribeLessonStone(firstShop(), 's09'), 0);
    let game = studyFormation(leaveShop(acceptGift(shop, gift)));
    for (const pos of [1, 0, 3, 4]) {
      game = placeStone(game, game.hand.findIndex(s => s.color === 'blue'), pos).state;
    }
    const result = placeStone(game, game.hand.findIndex(s => s.color === 'blue'), 2);
    const beats = reckon(result);
    const effects = lessonEffects(game, result, beats);
    expect(JSON.parse(JSON.stringify(effects)).relic).toEqual({ id: gift, lines: [
      { millId: 0, before: 255, factor, after: 255 * factor },
      { millId: 1, before: 285, factor, after: 285 * factor },
    ] });
    // A gift in a save is not evidence that it fired.
    const other = { ...game, lesson: { ...game.lesson, gift: 'master-mason' as const } };
    expect(lessonEffects(other, result, beats)?.relic).toBeUndefined();
    expect(lessonEffects(other, result, beats)?.coffer).toEqual({ point: 0, amount: 2 });
  });

  it.each([
    ['ancient-foundation', 60], ['mortar', 80], ['the-unremarkable', 40],
  ] as const)('counts only %s when it replaces a gift already owned', (gift, amount) => {
    let shop = engraveLessonPoint(inscribeLessonStone(firstShop(), 's09'), 0);
    for (const id of lessonOffers(shop)) shop = grantRelic(shop, id);
    let game = studyFormation(leaveShop(acceptGift(shop, gift)));
    for (const pos of [1, 0, 3, 4]) {
      game = placeStone(game, game.hand.findIndex(s => s.color === 'blue'), pos).state;
    }
    const result = placeStone(game, game.hand.findIndex(s => s.color === 'blue'), 2);
    expect(lessonEffects(game, result, reckon(result))?.relic).toEqual({ id: gift, amount });
  });

  it('separates Growth from a Pearl and the Mason when the Double Mill leaves the board in play', () => {
    const shop = engraveLessonPoint(inscribeLessonStone(firstShop(), 's09'), 2);
    let game = studyFormation(leaveShop(acceptGift(shop, 'master-mason')));
    for (const pos of [1, 0, 3, 4]) {
      game = placeStone(game, game.hand.findIndex(s => s.color === 'blue'), pos).state;
    }
    const result = placeStone(game, game.hand.findIndex(s => s.color === 'blue'), 2);
    expect(result.state.phase).toBe('playing');
    expect(lessonEffects(game, result, reckon(result))).toEqual({
      relic: { id: 'master-mason', stones: [
        { point: 1, amount: 5, after: 35 }, { point: 3, amount: 5, after: 15 },
      ] },
      growth: { point: 1, before: 10, after: 35, amount: 10, other: [
        { label: 'Pearl', amount: 10 }, { label: "The Mason's Mark", amount: 5 },
      ] },
      coffer: { point: 2, amount: 2 },
    });
    expect(moveTargets(result.state, 1)).toContain(9);
  });

  it.each([
    ['ruby', 'gilded'], ['ruby', 'infusion'], ['golden', 'gilded'], ['golden', 'infusion'],
  ] as const)('recaps %s and %s after resuming the lesson', (inscription, engraving) => {
    const cut = inscribeLessonStone(firstShop(), 's05', inscription);
    const shop = engraveLessonPoint(JSON.parse(JSON.stringify(cut)), 0, engraving);
    expect(shop.engravings[0]).toEqual([engraving]);
    let game = studyFormation(leaveShop(acceptGift(shop, 'twin-crown')));
    expect(game.hand[0].type).toBe(inscription);
    expect(lessonHint(game)?.text).toContain(inscription === 'ruby' ? 'Growth' : 'Gilded');
    for (const pos of [0, 1, 3, 4]) {
      game = placeStone(game, game.hand.findIndex(s => s.color === 'blue'), pos).state;
      if (!pos) expect(lessonHint(game)?.text).toContain(engraving === 'gilded' ? 'Coffer' : 'Infusion');
    }
    const result = placeStone(game, game.hand.findIndex(s => s.color === 'blue'), 2);
    const effects = lessonEffects(game, result, reckon(result));
    expect(effects).toMatchObject({
      ...(inscription === 'ruby' ? { growth: { point: 0, amount: 10 } } : { gilded: { point: 0, amount: 1 } }),
      ...(engraving === 'gilded' ? { coffer: { point: 0, amount: 2 } } : { infusion: { point: 0, amount: 7 } }),
    });
  });

  it('lets Growth and Coffer score on different stones in the guided Double Mill', () => {
    const shop = firstShop();
    const blue = shop.bag.find(s => s.id === 's05')!;
    const cut = engraveLessonPoint(inscribeLessonStone(shop, blue.id), 1);
    const ready = { ...cut, lesson: { ...cut.lesson, workshopSeen: true } };
    expect(workshopStep(ready)).toBeNull();
    let game = studyFormation(leaveShop(acceptGift(ready, 'twin-crown')));
    expect(game.hand[0].id).toBe(blue.id);
    expect(lessonHint(game)?.text).toContain('Growth');
    for (const pos of [0, 1, 3, 4, 2]) {
      if (pos === 1) expect(lessonHint(game)?.text).toContain('top middle');
      const result = placeStone(game, game.hand.findIndex(s => s.color === 'blue'), pos);
      expect(result.ok).toBe(true);
      if (pos === 2) {
        expect(result.score?.double).toBe(true);
        expect(result.score?.rubyGains).toContainEqual(expect.objectContaining({ stoneId: blue.id, amount: 10 }));
        expect(result.score?.money).toContainEqual(expect.objectContaining({
          source: 'Coffer', position: 1, amount: 2, stoneId: game.board[1]!.id,
        }));
        expect(game.board[1]!.id).not.toBe(blue.id);
      }
      game = result.state;
    }
    expect(game.engravings[1]).toEqual(['gilded']);
    expect(game.bag.find(s => s.id === blue.id)?.baseValue).toBe(blue.baseValue + 10);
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
