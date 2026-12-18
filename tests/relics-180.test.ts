import { relicTray } from '../src/relictray';
import { reckon } from '../src/reckoning';
import { describe, expect, it } from 'vitest';
import { boardOf, completeMillIds, inversionOf, withCrooked } from '../src/game/board';
import { RELIC_DEFS, RELIC_IDS } from '../src/game/defs';
import {
  actionPrice,
  allStones,
  altarTargets,
  arrangeBag,
  buyAction,
  buyService,
  chooseLiving,
  createRun,
  crucibleTargets,
  editMeasure,
  endRound,
  engraveCopy,
  exchangeStone,
  exchangeTargets,
  grantEngraving,
  invertWorld,
  keyTargets,
  leaveShop,
  moveStone,
  openPages,
  overflow,
  placeStone,
  playGeometry,
  previewAltar,
  previewExchange,
  previewInvert,
  previewMove,
  previewPlace,
  previewProcession,
  previewTransmute,
  processionMove,
  processionSteps,
  relocateEngraving,
  retortStone,
  retortTargets,
  sacrificeStone,
  setTarget,
  transmuteStone,
  unlockAffliction,
} from '../src/game/game';
import type { BoardId, Color, GameState, IntrinsicId, RelicId, Stone } from '../src/game/types';
import { asOrdinary, stone } from './helpers';

/** A plain Attempt on the classic board: no keepsake, no Omens, ordinary stones, a target out of reach. */
function run(...relics: RelicId[]): GameState {
  const state = asOrdinary(createRun(101, { keepsakes: false, challenges: false }));
  // No instrument, so each figure is the relic's own.
  return { ...state, instrumentId: null as unknown as GameState['instrumentId'], relics, relicsAcquired: relics, auspices: [], target: 99999, targetExact: '99999', actions: 20 };
}

/** Lay stones on the board by point, and the hand by color. Every stone keeps its own identity. */
function lay(state: GameState, board: Record<number, Color>, hand: Color[] = []): GameState {
  const next = { ...state, board: state.board.slice(), hand: state.hand.slice() };
  for (const [pos, color] of Object.entries(board)) next.board[Number(pos)] = stone({ id: `b${pos}`, color });
  hand.forEach((color, index) => { next.hand[index] = { ...next.hand[index], color }; });
  return { ...next, completedMills: completeMillIds(next.board, next.engravings, boardOf(next.boardId)) };
}

function ids(state: GameState): string[] {
  return [
    ...state.bag, ...state.hand, ...state.discard, ...state.ashes,
    ...state.board.filter((entry): entry is Stone => !!entry && !entry.spectral),
  ].map((entry) => entry.id);
}

describe('the 180-relic pool', () => {
  it('holds thirty new relics, each with its rarity', () => {
    const fresh: [RelicId, string][] = [
      ['the-tallow-candle', 'common'], ['the-copper-nail', 'common'], ['the-overflowing-chalice', 'common'],
      ['the-ashen-coin', 'common'], ['the-worn-sandal', 'common'], ['the-wax-seal', 'common'],
      ['the-unfinished-work', 'uncommon'], ['the-copper-crucible', 'uncommon'], ['the-cartographer', 'uncommon'],
      ['the-open-book', 'uncommon'], ['the-silver-purse', 'uncommon'], ['the-broken-circle', 'uncommon'],
      ['the-retort', 'uncommon'], ['the-wandering-sigil', 'uncommon'],
      ['the-second-sun', 'rare'], ['the-black-key', 'rare'], ['the-chromatic-testament', 'rare'],
      ['the-self-cutting-burin', 'rare'], ['the-lodestone', 'rare'], ['the-palimpsest', 'rare'],
      ['the-procession', 'rare'], ['the-sacrificial-altar', 'rare'], ['the-unclosed-door', 'rare'],
      ['the-invisible-thread', 'legendary'], ['the-living-board', 'legendary'], ['the-empty-seat', 'legendary'],
      ['the-alchemical-marriage', 'legendary'], ['the-inverted-world', 'legendary'], ['the-crooked-rule', 'legendary'],
      ['the-great-transmutation', 'legendary'],
    ];
    expect(RELIC_IDS).toHaveLength(214);
    for (const [id, rarity] of fresh) {
      expect(RELIC_IDS).toContain(id);
      expect(RELIC_DEFS[id].rarity).toBe(rarity);
    }
  });
});

describe('common relics reward a behavior', () => {
  it('The Tallow Candle gives back the first quiet placement on an Auspice', () => {
    const state = { ...run('the-tallow-candle'), auspices: [{ pos: 5, kind: 'lamp' as const }, { pos: 13, kind: 'lamp' as const }] };
    const first = placeStone(state, 0, 5);
    expect(first.state.actions).toBe(state.actions);
    expect(first.extraActions).toContainEqual({ relic: 'the-tallow-candle', count: 1 });
    // Once a Measure.
    const second = placeStone(first.state, 0, 13);
    expect(second.state.actions).toBe(state.actions - 1);
    // Without the relic, the placement costs its action.
    expect(placeStone({ ...state, relics: [] }, 0, 5).state.actions).toBe(state.actions - 1);
  });

  it('The Copper Nail drives +10 into a stone that scores in its second line of the Measure', () => {
    let state = lay(run('the-copper-nail'), { 0: 'red', 2: 'red', 9: 'red' }, ['red', 'red']);
    const nailId = state.hand[0].id;
    state = placeStone(state, 0, 1).state; // [0,1,2]
    expect(allStones(state).find((s) => s.id === nailId)?.baseValue).toBe(10);
    // The stone at 1 is in [1,9,17] too: its second line.
    const second = placeStone(state, state.hand.findIndex((s) => s.color === 'red'), 17);
    expect(second.score?.mills.map((m) => m.millId)).toEqual([12]);
    expect(allStones(second.state).find((s) => s.id === nailId)?.baseValue).toBe(20);
    expect(second.score?.relics).toContain('the-copper-nail');
    // Only once a Measure for each stone, and only for the stone in both lines.
    expect(allStones(second.state).find((s) => s.id === 'b9')?.baseValue).toBe(10);
    // Two lines at once count as two.
    const both = placeStone(lay(run('the-copper-nail'), { 0: 'red', 2: 'red', 9: 'red', 17: 'red' }, ['red']), 0, 1);
    expect(allStones(both.state).find((s) => s.id === both.motion?.stoneId)?.baseValue).toBe(20);
  });

  it('The Brimming Cup pays $1 for each 25% past the target, up to $4', () => {
    const state = run('the-overflowing-chalice');
    expect(overflow({ ...state, target: 100, targetExact: '100', score: 149, scoreExact: '149' })).toBe(1);
    expect(overflow({ ...state, target: 100, targetExact: '100', score: 150, scoreExact: '150' })).toBe(2);
    expect(overflow({ ...state, target: 100, targetExact: '100', score: 900, scoreExact: '900' })).toBe(4);
    expect(overflow({ ...state, target: 100, targetExact: '100', score: 99, scoreExact: '99' })).toBe(0);
    const kept = placeStone(lay({ ...state, target: 10, targetExact: '10' }, { 0: 'red', 1: 'red' }, ['red']), 0, 2);
    expect(kept.state.phase).toBe('shop');
    expect(kept.state.lastMeasure?.chalice).toBe(4);
  });

  it('The Ashen Coin doubles the first mill of the Measure through an afflicted point', () => {
    const base = lay(run('the-ashen-coin'), { 0: 'red', 1: 'red', 4: 'red', 5: 'red' }, ['red', 'red']);
    const state = editMeasure(base, (m) => ({ ...m, locked: [{ pos: 2, color: 'red' }, { pos: 6, color: 'red' }] }));
    const first = placeStone(state, 0, 2);
    expect(first.score?.points).toBe(60);
    const second = placeStone(first.state, first.state.hand.findIndex((s) => s.color === 'red'), 6);
    expect(second.score?.mills[0].total).toBe(30);
    expect(second.score?.points).toBe(30 + 300); // The two opposite lines also earn Reflection.
    // A mill through no afflicted point is untouched.
    expect(previewPlace(editMeasure(base, (m) => ({ ...m, locked: [] })), 0, 2)?.points).toBe(30);
  });

  it('The Worn Sandal lends +80 to a stone for each quiet slide, spent on its next mill', () => {
    let state = lay(run('the-worn-sandal'), { 0: 'red', 1: 'red', 4: 'red' });
    state = moveStone(state, 4, 3).state; // quiet
    expect(state.memory.sandal?.b4).toBe(80);
    const scored = moveStone(state, 3, 2);
    expect(scored.score?.points).toBe(110);
    expect(scored.state.memory.sandal?.b4).toBeUndefined();
    // Capped at +240.
    let pacing = lay(run('the-worn-sandal'), { 4: 'red' });
    for (const [from, to] of [[4, 3], [3, 4], [4, 3], [3, 4]]) pacing = moveStone(pacing, from, to).state;
    expect(pacing.memory.sandal?.b4).toBe(240);
  });

  it('The Letter Opener no longer refunds actions for opening Seals', () => {
    const base = lay(run('the-wax-seal'), { 0: 'red', 1: 'red', 4: 'red', 5: 'red' }, ['red', 'red']);
    const state = editMeasure(base, (m) => ({ ...m, seals: [{ pos: 20, kind: 'crimson', open: false }, { pos: 21, kind: 'crimson', open: false }] }));
    const result = placeStone(state, 0, 2);
    expect(result.opened?.length).toBe(2);
    expect(result.state.actions).toBe(state.actions - 1);
  });
});

describe('uncommon relics encourage a strategy', () => {
  it('The Unfinished Work pays two actions when a break is followed by a different mill', () => {
    let state = lay(run('the-unfinished-work'), { 0: 'red', 1: 'red', 2: 'red', 4: 'blue', 5: 'blue' }, ['blue']);
    state = moveStone(state, 2, 3).state; // breaks [0,1,2], scores nothing
    expect(state.memory.unfinished).toEqual([0]);
    const before = state.actions;
    const result = placeStone(state, state.hand.findIndex((s) => s.color === 'blue'), 6);
    expect(result.score?.mills.map((m) => m.millId)).toEqual([2]);
    expect(result.state.actions).toBe(before - 1 + 2);
    // Re-forming the same mill would not have paid.
    const same = moveStone(state, 3, 2);
    expect(same.extraActions ?? []).not.toContainEqual({ relic: 'the-unfinished-work', count: 2 });
  });

  it('The Copper Alembic saves an inscription from a culled stone', () => {
    const base = run('the-copper-crucible');
    const shop = setTarget(base, 0);
    const victim = shop.bag[0];
    const heir = shop.bag[1];
    const marked = { ...shop, bag: shop.bag.map((s) => (s.id === victim.id ? { ...s, type: 'crown' as const } : s)) };
    expect(crucibleTargets(marked, victim.id, 'crown')).toContain(heir.id);
    const index = marked.shop!.services.findIndex((s) => s.id === 'cull');
    if (index < 0) return;
    const cut = buyService({ ...marked, money: 99 }, index, victim.id, null, { inscription: 'crown', to: heir.id });
    expect(cut.ok).toBe(true);
    expect(allStones(cut.state).some((s) => s.id === victim.id)).toBe(false);
    expect(allStones(cut.state).find((s) => s.id === heir.id)?.type).toBe('crown');
  });

  it('The Cartographer gives an action for a mill on uncharted ends, twice a Measure', () => {
    let state = lay(run('the-cartographer'), { 0: 'red', 1: 'red', 4: 'blue', 5: 'blue', 8: 'green', 9: 'green', 12: 'red', 13: 'red' }, ['red', 'blue', 'green', 'red']);
    const first = placeStone(state, 0, 2);
    expect(first.state.actions).toBe(state.actions);
    state = first.state;
    // [2,3,4] has an end at 2, already charted: no action.
    const second = placeStone(state, state.hand.findIndex((s) => s.color === 'blue'), 6);
    expect(second.state.actions).toBe(state.actions);
    state = second.state;
    const third = placeStone(state, state.hand.findIndex((s) => s.color === 'green'), 10);
    expect(third.state.actions).toBe(state.actions - 1);
  });

  it('The Cipher Manuscript shows three stones and lets them be reordered once, drawing nothing', () => {
    const state = run('the-open-book');
    const pages = openPages(state);
    expect(pages.map((s) => s.id)).toEqual(state.bag.slice(0, 3).map((s) => s.id));
    const turned = arrangeBag(state, [2, 0, 1]);
    expect(turned.ok).toBe(true);
    expect(turned.state.bag.slice(0, 3).map((s) => s.id)).toEqual([pages[2].id, pages[0].id, pages[1].id]);
    expect(turned.state.rng).toEqual(state.rng);
    expect(turned.state.bag.length).toBe(state.bag.length);
    expect(arrangeBag(turned.state, [0, 1, 2]).ok).toBe(false);
    expect(openPages(run())).toEqual([]);
  });

  it('The Silver Purse sells an action for $3, then $6, and no more', () => {
    let state = { ...run('the-silver-purse'), money: 20 };
    expect(actionPrice(state)).toBe(3);
    state = buyAction(state).state;
    expect(state.money).toBe(17);
    expect(actionPrice(state)).toBe(6);
    state = buyAction(state).state;
    expect(state.money).toBe(11);
    expect(state.actions).toBe(22);
    expect(actionPrice(state)).toBeNull();
    expect(buyAction(state).ok).toBe(false);
    expect(buyAction({ ...run('the-silver-purse'), money: 2 }).ok).toBe(false);
  });

  it('The Broken Circle pays half a mill\'s last score when a slide first breaks it', () => {
    let state = lay(run('the-broken-circle'), { 0: 'red', 1: 'red' }, ['red']);
    state = placeStone(state, 0, 2).state; // 30
    const broken = moveStone(state, 2, 3);
    expect(broken.score?.points).toBe(15);
    expect(broken.score?.bonuses).toContainEqual(expect.objectContaining({ label: 'The Broken Circle', amount: 15 }));
    expect(broken.state.score).toBe(45);
    // Once for each mill in a Measure.
    const again = moveStone(moveStone(broken.state, 3, 2).state, 2, 3);
    expect(again.score?.points ?? 0).toBe(0);
  });

  it('The Retort takes a stone back to the hand, for no action, once a Measure', () => {
    const state = lay(run('the-retort', 'the-unfinished-work'), { 0: 'red', 1: 'red', 2: 'red' });
    expect(retortTargets(state)).toEqual([0, 1, 2]);
    const result = retortStone(state, 2);
    expect(result.ok).toBe(true);
    expect(result.state.actions).toBe(state.actions);
    expect(result.state.board[2]).toBeNull();
    expect(result.state.hand).toHaveLength(state.hand.length + 1);
    expect(result.state.completedMills).not.toContain(0);
    expect(result.state.memory.unfinished).toEqual([0]);
    expect(new Set(ids(result.state)).size).toBe(ids(result.state).length);
    expect(retortStone(result.state, 1).ok).toBe(false);
    // Played down without drawing until the hand is back to its size.
    const played = placeStone(result.state, result.state.hand.length - 1, 7);
    expect(played.state.hand).toHaveLength(state.hand.length);
    expect(played.state.bag).toHaveLength(state.bag.length);
  });

  it('The Wandering Sigil moves one engraving to a bare point, once a visit', () => {
    const engraved = grantEngraving(run('the-wandering-sigil'), 3, 'gilded');
    const shop = setTarget(engraved, 0);
    const moved = relocateEngraving(shop, 3, 7);
    expect(moved.ok).toBe(true);
    expect(moved.state.engravings[3]).toEqual([]);
    expect(moved.state.engravings[7]).toEqual(['gilded']);
    expect(relocateEngraving(moved.state, 7, 9).ok).toBe(false);
    expect(relocateEngraving(setTarget(grantEngraving(run(), 3, 'gilded'), 0), 3, 7).ok).toBe(false);
  });
});

describe('rare relics enable a build', () => {
  it('The Second Sun wakes an Auspice once more, through a different line', () => {
    const tide = [{ pos: 1, kind: 'tide' as const }];
    const state = { ...lay(run('the-second-sun'), { 0: 'red', 2: 'red', 9: 'red', 17: 'blue' }, ['red', 'red']), auspices: tide };
    const first = placeStone(state, 0, 1);
    expect(first.score?.boons).toHaveLength(1);
    expect(first.state.auspices?.[0]).toMatchObject({ spent: true, woken: [0] });
    let next = { ...first.state, board: first.state.board.map((entry, pos) => (pos === 17 ? stone({ id: 'swap', color: 'blue' }) : entry)) };
    next = { ...next, completedMills: completeMillIds(next.board, next.engravings, boardOf('classic')) };
    // A red stone slid into 17 completes [1,9,17]: a different line through the Auspice.
    next = { ...next, board: next.board.map((entry, pos) => (pos === 17 ? null : pos === 16 ? stone({ id: 'r16', color: 'red' }) : entry)) };
    const second = moveStone(next, 16, 17);
    expect(second.score?.boons).toHaveLength(1);
    expect(second.score?.boons[0].again).toBe(true);
    expect(second.state.auspices?.[0].again).toBe(true);
    // Without The Second Sun, a spent Auspice stays quiet.
    const plain = moveStone({ ...next, relics: [] }, 16, 17);
    expect(plain.score?.boons ?? []).toHaveLength(0);
  });

  it('The Black Key lifts one Affliction, for no action, and never an Omen\'s marks', () => {
    const base = lay(run('the-black-key'), { 0: 'red', 1: 'red' }, ['red']);
    const state = editMeasure(base, (m) => ({ ...m, kind: 'affliction', afflictions: ['sealed', 'severance'], sealed: [2, 6], severed: [[3, 4]] }));
    const targets = keyTargets(state);
    expect(targets).toContainEqual({ affliction: 'sealed', pos: 2 });
    expect(targets).toContainEqual({ affliction: 'severance', edge: [3, 4] });
    const lifted = unlockAffliction(state, { affliction: 'sealed', pos: 2 });
    expect(lifted.ok).toBe(true);
    expect(lifted.state.actions).toBe(state.actions);
    expect(lifted.state.challenge.measure.sealed).toEqual([6]);
    expect(placeStone(lifted.state, 0, 2).ok).toBe(true);
    expect(keyTargets(lifted.state)).toEqual([]);
    expect(unlockAffliction(lifted.state, { affliction: 'sealed', pos: 6 }).ok).toBe(false);
    // The Black Key cannot lift an Omen's own marks.
    const omen = editMeasure(base, (m) => ({ ...m, kind: 'omen', omens: ['missing-points'], sealed: [2] }));
    expect(keyTargets(omen)).toEqual([]);
  });

  it('The Three Accounts triples the direct mills of the third color', () => {
    const board = { 0: 'red', 1: 'red', 4: 'blue', 5: 'blue', 8: 'green', 9: 'green' } as const;
    const play = (relics: RelicId[]) => {
      let state = lay(run(...relics), board, ['red', 'blue', 'green']);
      state = placeStone(state, 0, 2).state;
      state = placeStone(state, state.hand.findIndex((s) => s.color === 'blue'), 6).state;
      return placeStone(state, state.hand.findIndex((s) => s.color === 'green'), 10);
    };
    const plain = play([]);
    const testament = play(['the-chromatic-testament']);
    // The third color also earns Spectrum and Reflection: compare the line itself.
    expect(plain.score?.mills[0].total).toBe(30);
    expect(testament.score?.mills[0].total).toBe(90);
    expect(testament.score!.points - plain.score!.points).toBe(60);
    expect(testament.score?.testament).toBe(true);
    expect(testament.state.memory.testament).toEqual([]);
  });

  it('The Self-Cutting Burin copies an engraving across the mill that holds it, once a Measure', () => {
    let state = grantEngraving(lay(run('the-self-cutting-burin'), { 0: 'red', 1: 'red' }, ['red']), 0, 'gilded');
    state = placeStone(state, 0, 2).state;
    expect(state.memory.burin).toMatchObject({ millId: 0, from: [0], to: [1, 2] });
    const cut = engraveCopy(state, 0, 2);
    expect(cut.ok).toBe(true);
    expect(cut.state.engravings[2]).toEqual(['gilded']);
    expect(cut.state.engravings[0]).toEqual(['gilded']);
    expect(engraveCopy(cut.state, 0, 1).ok).toBe(false);
  });

  it('The Lodestone trades a hand stone for a board stone, scored as a placement', () => {
    const state = lay(run('the-lodestone'), { 0: 'red', 1: 'red', 2: 'blue' }, ['red']);
    expect(exchangeTargets(state, 0)).toContain(2);
    const preview = previewExchange(state, 0, 2);
    const result = exchangeStone(state, 0, 2);
    expect(result.score).toEqual(preview);
    expect(result.score?.points).toBe(30);
    expect(result.state.hand[0].id).toBe('b2');
    expect(result.state.bag.length).toBe(state.bag.length);
    expect(result.state.actions).toBe(state.actions - 1);
    expect(new Set(ids(result.state)).size).toBe(ids(result.state).length);
    expect(exchangeTargets(result.state, 0)).toEqual([]);
    // The incoming stone must be allowed on the point.
    const locked = editMeasure(state, (m) => ({ ...m, locked: [{ pos: 2, color: 'blue' }] }));
    expect(exchangeTargets(locked, 0)).not.toContain(2);
  });

  it('The Scraped Leaf multiplies a line by the colors it remembers', () => {
    let state = lay(run('the-palimpsest'), { 0: 'red', 1: 'red' }, ['red']);
    state = placeStone(state, 0, 2).state;
    expect(state.lineColors?.[0]).toEqual(['red']);
    // Clear the line and fill it with blue.
    const blue = { ...state, board: state.board.map((entry, pos) => (pos <= 2 ? (pos < 2 ? stone({ id: `u${pos}`, color: 'blue' }) : null) : entry)) };
    const ready = { ...blue, completedMills: completeMillIds(blue.board, blue.engravings, boardOf('classic')) };
    const hand = ready.hand.map((s, i) => (i === 0 ? { ...s, color: 'blue' as const } : s));
    const second = placeStone({ ...ready, hand }, 0, 2);
    // (30 + Restoration 15) × 2: the line remembers red and blue.
    expect(second.score?.points).toBe(90);
    expect(second.state.lineColors?.[0]).toEqual(['red', 'blue']);
    expect(second.score?.mills[0].multipliers).toContainEqual(expect.objectContaining({ relic: 'the-palimpsest', factor: 2 }));
  });

  it('The Procession slides two stones together and reads the lines once both have moved', () => {
    const state = lay(run('the-procession'), { 0: 'red', 7: 'red', 5: 'red', 4: 'red' });
    const step = { lead: 5, follow: 4, to: 6 };
    expect(processionSteps(state)).toContainEqual(step);
    const preview = previewProcession(state, step);
    const result = processionMove(state, step);
    expect(result.ok).toBe(true);
    expect(result.score).toEqual(preview);
    expect(result.state.board[6]?.id).toBe('b5');
    expect(result.state.board[5]?.id).toBe('b4');
    expect(result.state.board[4]).toBeNull();
    expect(result.score?.mills.map((m) => m.millId)).toEqual([3]);
    expect(result.state.actions).toBe(state.actions - 1);
    expect(processionSteps(result.state)).toEqual([]);
    // Only along a straight line: never around a corner.
    expect(processionSteps(lay(run('the-procession'), { 6: 'red', 5: 'red' }))).not.toContainEqual({ lead: 6, follow: 5, to: 7 });
    // Both moves obey the color rules.
    const locked = editMeasure(state, (m) => ({ ...m, locked: [{ pos: 5, color: 'blue' }] }));
    expect(processionSteps(locked)).not.toContainEqual(step);
  });

  it('The Sacrificial Altar gives up a stone of a standing mill\'s color to score that mill again', () => {
    const state = lay(run('the-sacrificial-altar'), { 0: 'red', 1: 'red', 2: 'red' }, ['red', 'blue']);
    expect(altarTargets(state, 0)).toEqual([0]);
    expect(altarTargets(state, 1)).toEqual([]);
    const preview = previewAltar(state, 0, 0);
    const offered = state.hand[0].id;
    const result = sacrificeStone(state, 0, 0);
    expect(result.ok).toBe(true);
    expect(result.score).toEqual(preview);
    expect(result.score?.points).toBe(30);
    expect(result.state.actions).toBe(state.actions);
    expect(result.state.discard.map((s) => s.id)).toContain(offered);
    expect(new Set(ids(result.state)).size).toBe(ids(result.state).length);
    expect(altarTargets(result.state, 0)).toEqual([]);
  });

  it('The Unclosed Door keeps the Measure open past its target', () => {
    const state = { ...lay(run('the-unclosed-door'), { 0: 'red', 1: 'red' }, ['red']), target: 10, targetExact: '10' };
    const reached = placeStone(state, 0, 2);
    expect(reached.state.phase).toBe('playing');
    const shut = endRound(reached.state);
    expect(shut.phase).toBe('shop');
    expect(shut.lastMeasure?.actionsLeft).toBe(reached.state.actions);
  });
});

describe('legendary relics rewrite a rule', () => {
  it('The Invisible Thread carries resonance between same-colored mills that share no stone', () => {
    const board = { 0: 'red', 1: 'red', 2: 'red', 4: 'red', 5: 'red' } as const;
    const plain = placeStone(lay(run(), board, ['red']), 0, 6);
    expect(plain.score?.resonance.some((award) => award.millId === 0)).toBe(false);
    const thread = placeStone(lay(run('the-invisible-thread'), { 0: 'red', 1: 'red', 2: 'red', 12: 'red', 13: 'red' }, ['red']), 0, 14);
    const award = thread.score?.resonance.find((entry) => entry.millId === 0);
    expect(award?.thread).toBe(true);
    expect(thread.score?.relics).toContain('the-invisible-thread');
    expect(reckon(thread).find(beat => beat.kind === 'resonance')?.relics).toContain('the-invisible-thread');
    // A blue mill does not answer a red one.
    const blue = placeStone(lay(run('the-invisible-thread'), { 0: 'blue', 1: 'blue', 2: 'blue', 12: 'red', 13: 'red' }, ['red']), 0, 14);
    expect(blue.score?.resonance ?? []).toHaveLength(0);
    // Insulation cuts the thread.
    const insulated = editMeasure(lay(run('the-invisible-thread'), { 0: 'red', 1: 'red', 2: 'red', 12: 'red', 13: 'red' }, ['red']), (m) => ({ ...m, insulated: [1] }));
    expect(placeStone(insulated, 0, 14).score?.resonance ?? []).toHaveLength(0);
  });

  it('The Living Board keeps one standing mill on the board into the next Measure', () => {
    let state = { ...lay(run('the-living-board'), { 0: 'red', 1: 'red', 4: 'blue', 5: 'blue', 6: 'blue' }, ['red']), target: 10, targetExact: '10' };
    state = placeStone(state, 0, 2).state;
    expect(state.phase).toBe('shop');
    expect(state.living?.options.map((option) => option.millId)).toEqual([0, 2]);
    const chosen = chooseLiving(state, 0);
    const next = leaveShop(chosen);
    expect(next.board[0]?.id).toBe('b0');
    expect(next.board[1]).toBeTruthy();
    expect(next.board[2]).toBeTruthy();
    expect(next.completedMills).toContain(0);
    expect(next.score).toBe(0);
    const all = ids(next);
    expect(new Set(all).size).toBe(all.length);
    expect(all.length).toBe(ids(chosen).length);
    for (const pos of [0, 1, 2]) expect(next.bag.concat(next.hand).some((s) => s.id === next.board[pos]?.id)).toBe(false);
    // Choosing none leaves the board empty.
    expect(leaveShop(chooseLiving(state, null)).board.every((entry) => entry == null)).toBe(true);
  });

  it('The Empty Seat forms a mill from two matching ends around an open point', () => {
    const state = lay(run('the-empty-seat'), { 0: 'red' }, ['red']);
    const result = placeStone(state, 0, 2);
    expect(result.score?.mills).toHaveLength(1);
    expect(result.score?.mills[0]).toMatchObject({ millId: 0, seat: 1, penalties: ['The Empty Seat ×½'] });
    // Two stones of 10, and the seat's half.
    expect(result.score?.points).toBe(10);
    expect(result.state.completedMills).toContain(0);
    // A closed middle is no seat.
    const sealed = editMeasure(state, (m) => ({ ...m, sealed: [1] }));
    expect(previewPlace(sealed, 0, 2)?.mills ?? []).toHaveLength(0);
    // Filling the seat with a matching stone completes the mill for real: it stood already, so it does not score again.
    const filled = placeStone({ ...result.state, hand: result.state.hand.map((s, i) => (i === 0 ? { ...s, color: 'red' } : s)) }, 0, 1);
    expect(filled.score?.mills.some((m) => m.millId === 0) ?? false).toBe(false);
    // Without the relic, nothing.
    expect(previewPlace(lay(run(), { 0: 'red' }, ['red']), 0, 2)?.mills ?? []).toHaveLength(0);
  });

  it('The Empty Seat: an empty point is no stone, for rings, corners and touching lines', () => {
    // Four red corners stand four seat lines round the outer ring, but no Perfect Ring.
    const corners = placeStone(lay(run('the-empty-seat'), { 0: 'red', 2: 'red', 4: 'red' }, ['red']), 0, 6);
    expect(corners.score?.mills.map((m) => m.millId)).toEqual([0, 1, 2, 3]);
    expect(corners.score?.achievements.some((award) => award.id === 'perfect-ring') ?? false).toBe(false);
    // Filling the seats one by one completes the ring for real.
    let ring = lay(run('the-empty-seat'), { 0: 'red', 1: 'red', 2: 'red', 3: 'red', 4: 'red', 5: 'red', 6: 'red' }, ['red']);
    const filled = placeStone(ring, 0, 7);
    expect(filled.score?.achievements.some((award) => award.id === 'perfect-ring')).toBe(true);
    // A crooked line's corner is no seat, and the two rules together still read each line once.
    ring = lay(run('the-empty-seat', 'the-crooked-rule'), { 1: 'red' }, ['red']);
    const bent = previewPlace(ring, 0, 3);
    expect(bent?.mills ?? []).toHaveLength(0);
    const straight = previewPlace(lay(run('the-empty-seat', 'the-crooked-rule'), { 0: 'red' }, ['red']), 0, 2);
    expect(straight?.mills.map((m) => m.millId)).toEqual([0]);
  });

  it('The Chymical Wedding shares a line\'s inscriptions among three different natures', () => {
    const natures: IntrinsicId[] = ['stone', 'gold', 'trickster'];
    const build = (relics: RelicId[]) => {
      const state = lay(run(...relics), { 0: 'red', 1: 'red' }, ['red']);
      state.board[0] = { ...state.board[0]!, intrinsic: natures[0], type: 'sapphire' };
      state.board[1] = { ...state.board[1]!, intrinsic: natures[1] };
      state.hand[0] = { ...state.hand[0], intrinsic: natures[2] };
      return state;
    };
    const plain = previewPlace(build([]), 0, 2);
    const wed = previewPlace(build(['the-alchemical-marriage']), 0, 2);
    expect(wed?.mills[0].married).toBeTruthy();
    // Sapphire's +25 on all three stones, not one.
    expect(wed!.points - plain!.points).toBe(50);
    // Two natures alike: no marriage.
    const alike = build(['the-alchemical-marriage']);
    alike.hand[0] = { ...alike.hand[0], intrinsic: natures[0] };
    expect(previewPlace(alike, 0, 2)?.points).toBe(plain!.points);
    // Not permanent: nothing is cut into the other stones.
    const after = placeStone(build(['the-alchemical-marriage']), 0, 2).state;
    expect(after.board[1]?.type).toBe('ordinary');
  });

  it('The Smaragdine Tablet turns every stone about the center and scores each standing line once', () => {
    const state = lay(run('the-inverted-world'), { 0: 'red', 1: 'red', 2: 'red', 9: 'blue' });
    const preview = previewInvert(state);
    expect(preview.reason).toBeNull();
    expect(preview.board[4]?.id).toBe('b0');
    expect(preview.board[13]?.id).toBe('b9');
    const result = invertWorld(state);
    expect(result.ok).toBe(true);
    expect(result.score).toEqual(preview.score);
    expect(result.score?.mills.map((m) => m.millId)).toEqual([2]);
    expect(result.state.actions).toBe(state.actions);
    expect(result.state.rng).toEqual(state.rng);
    expect(result.state.engravings).toEqual(state.engravings);
    expect(previewInvert(result.state).reason).toBe('spent');
    // A bound stone forbids the turn; previews change nothing.
    const bound = editMeasure(state, (m) => ({ ...m, bound: [0] }));
    const refused = previewInvert(bound);
    expect(refused.reason).toBe('bound');
    expect(refused.illegal).toEqual([0]);
    expect(invertWorld(bound).ok).toBe(false);
    const closed = editMeasure(state, (m) => ({ ...m, sealed: [4] }));
    expect(previewInvert(closed).reason).toBe('closed');
  });

  it('turns every board onto itself, lines onto lines', () => {
    const boards: BoardId[] = ['classic', 'weaver', 'nexus', 'labyrinth', 'ascetic', 'fractured'];
    for (const id of boards) {
      const geometry = boardOf(id);
      const map = inversionOf(geometry);
      expect(new Set(map).size).toBe(map.length);
      for (let pos = 0; pos < map.length; pos++) expect(map[map[pos]]).toBe(pos);
      const lines = new Set(geometry.mills.map((line) => [...line].sort((a, b) => a - b).join(',')));
      for (const line of geometry.mills) expect(lines.has(line.map((pos) => map[pos]).sort((a, b) => a - b).join(','))).toBe(true);
    }
  });

  it('The Crooked Rule forms mills around a corner, one directly an action, each once', () => {
    const state = lay(run('the-crooked-rule'), { 1: 'red', 7: 'red' }, ['red']);
    const result = placeStone(state, 0, 0);
    const geometry = playGeometry(state);
    const crooked = result.score?.mills.filter((m) => m.crooked) ?? [];
    expect(crooked).toHaveLength(1);
    expect([...geometry.mills[crooked[0].millId]].sort((a, b) => a - b)).toEqual([0, 1, 7]);
    // A bent line scores half: the same three stones in a straight line score twice as much.
    expect(crooked[0].penalties).toEqual(['The Crooked Rule ×½']);
    const straight = placeStone(lay(run('the-crooked-rule'), { 0: 'red', 1: 'red' }, ['red']), 0, 2);
    const line = straight.score?.mills.find((m) => m.millId === 0);
    expect(line?.penalties).toBeUndefined();
    expect(BigInt(crooked[0].exact ?? crooked[0].total) * 2n).toBe(BigInt(line?.exact ?? line?.total ?? 0));
    // Each angle appears once, never in reverse.
    for (const id of ['classic', 'weaver', 'nexus', 'labyrinth', 'ascetic', 'fractured'] as BoardId[]) {
      const lines = withCrooked(boardOf(id)).mills.map((line) => `${Math.min(line[0], line[2])}-${line[1]}-${Math.max(line[0], line[2])}`);
      expect(new Set(lines).size).toBe(lines.length);
    }
    // Two crooked lines completed together: only the strongest scores directly; the other stands.
    const pair = lay(run('the-crooked-rule'), { 1: 'red', 7: 'red', 9: 'red' }, ['red']);
    const both = placeStone(pair, 0, 0);
    expect(both.score?.mills.filter((m) => m.crooked)).toHaveLength(1);
    expect(both.score?.held?.length).toBeGreaterThan(0);
    // Without the relic, no corner is a mill.
    expect(previewPlace(lay(run(), { 1: 'red', 7: 'red' }, ['red']), 0, 0)?.mills ?? []).toHaveLength(0);
  });

  it('The Crooked Rule: a crooked mill is never part of a Double Mill and earns no practice', () => {
    const base = run('the-crooked-rule');
    const geometry = playGeometry(base);
    const straight = boardOf(base.boardId).mills.length;
    // A point where a straight line and a crooked one meet and nothing else: both form at once.
    let checked = 0;
    for (let s = 0; s < straight && checked < 3; s++) {
      for (let k = straight; k < geometry.mills.length && checked < 3; k++) {
        const shared = geometry.mills[s].filter((pos) => geometry.mills[k].includes(pos));
        if (shared.length !== 1) continue;
        const at = shared[0];
        const board: Record<number, Color> = {};
        for (const pos of [...geometry.mills[s], ...geometry.mills[k]]) if (pos !== at) board[pos] = 'red';
        const laid = lay(base, board, ['red']);
        // Standing lines as The Crooked Rule reads the board, bent ones included.
        const state = { ...laid, completedMills: completeMillIds(laid.board, laid.engravings, geometry) };
        if (state.completedMills.length) continue;
        const result = placeStone(state, 0, at);
        const mills = result.score?.mills ?? [];
        if (!mills.some((mill) => mill.millId === s) || !mills.some((mill) => mill.crooked)) continue;
        checked += 1;
        expect(mills.every((mill) => mill.formation !== 'double')).toBe(true);
        expect(result.score?.double).toBe(false);
        expect(mills.flatMap((mill) => mill.flats).some((flat) => /Double Mill|Triple Mill/.test(flat.label))).toBe(false);
      }
    }
    expect(checked).toBeGreaterThan(0);
    // A crooked mill alone teaches nothing; a straight one still earns its practice.
    const bent = placeStone(lay(base, { 1: 'red', 7: 'red' }, ['red']), 0, 0);
    expect(bent.score?.mills.some((mill) => mill.crooked)).toBe(true);
    expect(bent.practice ?? []).toEqual([]);
    const plain = placeStone(lay(base, { 0: 'red', 1: 'red' }, ['red']), 0, 2);
    expect((plain.practice ?? []).map((gain) => gain.id)).toContain('simple');
  });

  it('The Crooked Rule and The Empty Seat: a bent or gapped mill scores half of its resonance too', () => {
    const base = run('the-crooked-rule');
    const geometry = playGeometry(base);
    const straight = boardOf(base.boardId).mills.length;
    let found = false;
    for (let s = 0; s < straight && !found; s++) {
      for (let k = straight; k < geometry.mills.length && !found; k++) {
        const shared = geometry.mills[s].filter((pos) => geometry.mills[k].includes(pos));
        if (shared.length !== 1) continue;
        const at = geometry.mills[s].find((pos) => !geometry.mills[k].includes(pos))!;
        const board: Record<number, Color> = {};
        for (const pos of [...geometry.mills[s], ...geometry.mills[k]]) if (pos !== at) board[pos] = 'red';
        const laid = lay(base, board, ['red']);
        const state = { ...laid, completedMills: completeMillIds(laid.board, laid.engravings, geometry) };
        if (!state.completedMills.includes(k)) continue;
        const result = placeStone(state, 0, at);
        const source = result.score?.mills.find((mill) => mill.millId === s);
        const award = result.score?.resonance.find((entry) => entry.millId === k && entry.sourceId === s && entry.distance === 1);
        if (!source || !award || award.conductor || award.amethyst || award.seal) continue;
        found = true;
        expect(award.half).toBe('the-crooked-rule');
        const pulse = BigInt(source.exact ?? source.total);
        const full = (pulse * BigInt(award.retention)) / 100n;
        expect(BigInt(award.exact ?? award.points)).toBe(full / 2n);
        // A straight mill that receives is paid in full.
        for (const other of result.score?.resonance ?? []) {
          if (other.millId < straight) expect(other.half).toBeUndefined();
        }
      }
    }
    expect(found).toBe(true);
  });

  it('hides The Great Work when only a free slide remains', () => {
    const state = placeStone(lay(run('the-great-transmutation'), { 0: 'red', 1: 'red', 3: 'blue' }, ['red']), 0, 2).state;
    const offered = () => relicTray(state, null, null)?.choices.some(key => key.relic === 'the-great-transmutation');
    expect(offered()).toBe(true);
    state.actions = 0;
    state.memory.freeSlides = 1;
    expect(transmuteStone(state, 0, 3).ok).toBe(false);
    expect(previewTransmute(state, 0, 3)).toBeNull();
    expect(offered()).toBeFalsy();
  });

  it('The Great Work turns a neighbor to the mill\'s color; what that forms scores, once', () => {
    let state = lay(run('the-great-transmutation'), { 0: 'red', 1: 'red', 3: 'blue', 4: 'red', 9: 'green' }, ['red']);
    state = placeStone(state, 0, 2).state;
    const offers = state.memory.transmute ?? [];
    expect(offers).toHaveLength(1);
    expect(offers[0]).toMatchObject({ millId: 0, color: 'red' });
    expect(offers[0].targets).toEqual(expect.arrayContaining([3, 9]));
    const preview = previewTransmute(state, 0, 3);
    const turned = transmuteStone(state, 0, 3);
    expect(turned.ok).toBe(true);
    expect(turned.score).toEqual(preview);
    expect(turned.state.board[3]?.color).toBe('red');
    expect(turned.score?.mills.map((m) => m.millId)).toEqual([1]);
    expect(turned.state.actions).toBe(state.actions);
    // The mill the turn formed offers no second transmutation.
    expect(turned.state.memory.transmute ?? []).toEqual([]);
    // The stone keeps the color for the Measure and has its own back after it.
    const kept = endRound({ ...turned.state, target: 1, targetExact: '1' });
    const back = allStones(kept).find((s) => s.id === 'b3');
    expect(back?.color).toBe('blue');
  });
});

describe('the rewritten rules meet the others', () => {
  it('The Great Work obeys a Color Lock on the stone it would turn', () => {
    const state = placeStone(lay(run('the-great-transmutation'), { 0: 'red', 1: 'red', 3: 'blue', 9: 'green' }, ['red']), 0, 2).state;
    expect(state.memory.transmute?.[0].targets).toEqual(expect.arrayContaining([3, 9]));
    const locked = placeStone(editMeasure(lay(run('the-great-transmutation'), { 0: 'red', 1: 'red', 3: 'blue', 9: 'green' }, ['red']),
      (m) => ({ ...m, kind: 'affliction', afflictions: ['locked'], locked: [{ pos: 3, color: 'blue' }] })), 0, 2).state;
    const targets = locked.memory.transmute?.[0].targets ?? [];
    expect(targets).not.toContain(3);
    expect(targets).toContain(9);
  });

  it('The Smaragdine Tablet is refused while an Omen holds the stones where they are', () => {
    const state = lay(run('the-inverted-world'), { 0: 'red', 1: 'red', 2: 'red' });
    const fixed = editMeasure(state, (m) => ({ ...m, kind: 'omen', omens: ['fixed-form'] }));
    expect(previewInvert(fixed).reason).toBe('fixed');
    expect(invertWorld(fixed).ok).toBe(false);
    // Nothing to turn, nothing to score.
    expect(previewInvert(run('the-inverted-world')).reason).toBe('empty');
  });

  it('A crooked mill broken and formed again is a Restoration', () => {
    let state = placeStone(lay(run('the-crooked-rule'), { 1: 'red', 7: 'red' }, ['red']), 0, 0).state;
    state = moveStone(state, 7, 6).state;
    const back = moveStone(state, 6, 7);
    const crooked = back.score?.mills.find((m) => m.crooked);
    expect(crooked?.reformed).toBe(true);
    expect(crooked?.formation).toBe('restoration');
  });
});

describe('previews of the thirty draw nothing and change nothing', () => {
  it('reads the same state before and after every preview', () => {
    const state = lay(run(...RELIC_IDS.slice(150)), { 0: 'red', 1: 'red', 2: 'red', 4: 'blue', 5: 'blue' }, ['red', 'blue']);
    const frozen = JSON.stringify(state);
    previewInvert(state);
    previewAltar(state, 0, 0);
    previewExchange(state, 0, 4);
    previewProcession(state, { lead: 5, follow: 4, to: 6 });
    previewPlace(state, 1, 6);
    previewMove(state, 2, 3);
    expect(JSON.stringify(state)).toBe(frozen);
  });
});
