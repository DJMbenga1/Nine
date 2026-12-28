import { describe, expect, it } from 'vitest';
import { completeMillIds } from '../src/game/board';
import {
  allStones, buyEngraving, buyStone, chalcedonyStone, chalcedonyTargets, createRun, editMeasure,
  grantRelic, leaveShop, moveStone, placeStone, playGeometry, previewPlace, relocateEngraving,
  setTarget, wormholeOf,
} from '../src/game/game';
import { hasEnhancement, RELIC_DEFS } from '../src/game/defs';
import type { GameState, RelicId } from '../src/game/types';
import { reckon } from '../src/reckoning';
import { relicTray } from '../src/relictray';
import { engravingPickMarkup } from '../src/view';
import { asOrdinary, stone } from './helpers';

function line(...relics: RelicId[]) {
  const s = setTarget(asOrdinary(createRun(81, { challenges: false, keepsakes: false })), 999999);
  s.auspices = [];
  s.relics = relics;
  s.hand = s.hand.map(({ id }) => stone({ id }));
  s.bag = s.bag.map(({ id }) => stone({ id }));
  s.board[0] = stone({ id: 'a', baseValue: 16 });
  s.board[2] = stone({ id: 'b', baseValue: 12 });
  return s;
}

describe("The Moneylender's Stone", () => {
  it('gives the weakest eligible Stone a nature once, keeping its cuts and identity', () => {
    const s = line();
    s.board[0]!.color = 'prismatic';
    s.board[0]!.baseValue = 1;
    Object.assign(s.board[2]!, { type: 'chalcedony', baseValue: 2 });
    const next = grantRelic(s, 'moneylenders-stone');
    expect(RELIC_DEFS['moneylenders-stone'].fullName).toBe("The Moneylender's Stone");
    expect(allStones(next).filter(x => x.intrinsic === 'malachite')).toEqual([
      { ...s.board[2], intrinsic: 'malachite', rarity: 'rare' },
    ]);
    expect(grantRelic(next, 'moneylenders-stone')).toBe(next);
  });

  it('prices each selection at $3, with normal pricing during The Hollow', () => {
    const s = line('moneylenders-stone');
    s.board[0]!.intrinsic = s.board[2]!.intrinsic = 'malachite';
    s.money = 3;
    const offer = placeStone(s, 0, 1).investment!;
    expect(offer.price).toBe(3);
    expect(offer.invest(['a', 'b'])).toBeNull();
    const single = offer.invest(['a'])!;
    expect(single.state.money).toBe(0);
    expect(single.state.board[0]?.baseValue).toBe(32);
    const both = placeStone({ ...s, money: 6 }, 0, 1).investment!.invest(['a', 'b'])!;
    expect(both.investmentPaid).toMatchObject({ cost: 6, count: 2 });
    expect(both.state.money).toBe(0);
    expect(placeStone(editMeasure(s, m => ({ ...m, omens: ['hollow'] })), 0, 1).investment).toBeUndefined();
  });
});

describe('Eclipse, burnout and shattering', () => {
  it('preserves both partners and their values once, then resumes normal absorption', () => {
    const s = line('the-penumbra', 'funeral-urn');
    s.hand[0].intrinsic = 'eclipse';
    const preview = previewPlace(s, 0, 1);
    const first = placeStone(s, 0, 1);
    expect(first.score).toEqual(preview);
    expect(first.score?.removed).toEqual([]);
    expect(first.score?.absorbed).toBeUndefined();
    expect(first.state.board.slice(0, 3).map(x => x?.baseValue)).toEqual([16, 38, 12]);
    expect(first.state.memory.penumbraUsed).toBe(true);
    expect(first.state.memory.funeralUrn).toBeUndefined();
    const second = moveStone(moveStone(first.state, 1, 9).state, 9, 1);
    expect(second.score?.absorbed).toEqual(['a', 'b']);
    expect(second.state.board[1]?.baseValue).toBe(66);
    expect(second.state.memory.funeralUrn).toBe(120);
    expect(leaveShop(setTarget(second.state, 0)).memory.penumbraUsed).toBeUndefined();
  });

  it('copies the full bases after the Red King equalizes partners protected by The Penumbra', () => {
    const s = line('the-penumbra', 'the-red-king');
    s.hand[0].intrinsic = 'eclipse';
    const result = placeStone(s, 0, 1);
    expect(result.score).toEqual(previewPlace(s, 0, 1));
    expect(result.state.board.slice(0, 3).map(stone => stone?.baseValue)).toEqual([16, 48, 16]);
    expect(result.score?.removed).toEqual([]);
  });

  it('protects the entire first Eclipse play without preventing separate shattering or burnout', () => {
    const s = line('the-penumbra', 'funeral-urn', 'black-testament');
    for (const pos of [9, 17]) s.board[pos] = stone({ id: 'p' + pos });
    s.board[0]!.type = 'unstable';
    s.board[2]!.intrinsic = 'ember';
    s.hand[0].intrinsic = 'eclipse';
    const result = placeStone(s, 0, 1);
    expect(result.score?.absorbed).toBeUndefined();
    expect(result.score?.shattered).toEqual(['a']);
    expect(result.state.ashes.map(x => x.id).sort()).toEqual(['a', 'b']);
    expect(result.state.board[1]?.baseValue).toBe(58);
    expect(result.state.board[9]?.baseValue).toBe(10);
    expect(result.state.board[17]?.baseValue).toBe(10);
    expect(result.state.memory.funeralUrn).toBe(120);
  });

  it('banks one real loss, waits through quiet play, pays only the first direct line and stays empty', () => {
    const s = line('funeral-urn');
    s.board[0]!.intrinsic = 'ember';
    s.board[0]!.baseValue = 85;
    s.board[2]!.intrinsic = 'ember';
    const first = placeStone(s, 0, 1);
    expect(first.score?.urnBanked).toBe(170);
    expect(first.score?.relics).not.toContain('funeral-urn');
    const quiet = placeStone(first.state, 0, 9).state;
    expect(quiet.memory.funeralUrn).toBe(170);
    for (const pos of [16, 18]) quiet.board[pos] = stone({ id: 'c' + pos });
    quiet.hand[0].intrinsic = 'ember';
    const next = placeStone(quiet, 0, 17);
    expect(next.score?.mills).toHaveLength(2);
    expect(next.score?.mills.flatMap(m => m.flats).filter(f => f.relic === 'funeral-urn').map(f => f.amount)).toEqual([170]);
    expect(next.state.memory.funeralUrn).toBe(0);
    expect(placeStone(next.state, 0, 17).score?.relics).not.toContain('funeral-urn');
  });

  it('ignores burns prevented by Sanctuary or The Rekindling', () => {
    const s = line('funeral-urn', 'second-life');
    s.engravings[0] = ['sanctuary'];
    s.board[0]!.intrinsic = s.board[2]!.intrinsic = 'ember';
    const first = placeStone(s, 0, 1);
    expect(first.score?.spared).toEqual(['a']);
    expect(first.score?.returned).toEqual(['b']);
    expect(first.state.memory.funeralUrn).toBeUndefined();
  });

  it('returns the same Unstable stone next Measure with growth, nature and all cuts', () => {
    const s = line('black-testament', 'funeral-urn');
    Object.assign(s.board[0]!, { intrinsic: 'ruby', type: 'unstable', enhancements: ['chalcedony', 'crown'] });
    const first = placeStone(s, 0, 1);
    expect(first.score?.shattered).toEqual(['a']);
    expect(first.state.board[0]).toBeNull();
    expect(first.state.ashes.map(x => x.id)).toEqual(['a']);
    expect(first.state.memory.funeralUrn).toBeUndefined();
    expect(chalcedonyTargets(first.state)).toEqual([]);
    expect(reckon(first).find(b => b.kind === 'fate')?.relics).toContain('black-testament');
    const next = leaveShop(setTarget(first.state, 0));
    expect([...next.bag, ...next.hand].filter(x => x.id === 'a')).toEqual([{ ...s.board[0], baseValue: 26 }]);
    expect(allStones(placeStone({ ...s, relics: [] }, 0, 1).state).some(x => x.id === 'a')).toBe(false);
  });
});

describe('Chalcedony', () => {
  it('costs $3 and is cut into an existing stone', () => {
    const s = setTarget(line(), 0);
    s.money = 3;
    s.shop!.stones = [{ type: 'chalcedony', sold: false }];
    const cut = buyStone(s, 0, s.bag[0].id);
    expect(cut.state.money).toBe(0);
    expect(hasEnhancement(cut.state.bag[0], 'chalcedony')).toBe(true);
  });

  it('offers one free choice per identity even on a Double, retaining growth and the score', () => {
    const s = line();
    for (const pos of [9, 17]) s.board[pos] = stone({ id: 'p' + pos });
    s.hand[0].type = s.board[0]!.type = 'chalcedony';
    s.hand[0].intrinsic = 'ruby';
    const first = placeStone(s, 0, 1).state;
    expect(chalcedonyTargets(first)).toEqual([0, 1]);
    expect(relicTray(first, null, null)?.choices.map(x => x.arg)).toEqual(['chalcedony:0', 'chalcedony:1']);
    expect(chalcedonyStone(first, 2).ok).toBe(false);
    const back = chalcedonyStone(first, 1).state;
    expect(back.actions).toBe(first.actions);
    expect(back.score).toBe(first.score);
    expect(back.hand.at(-1)).toMatchObject({ id: s.hand[0].id, baseValue: 20 });
    expect(back.completedMills).toEqual([]);
    expect(chalcedonyTargets(back)).toEqual([0]);
    const again = placeStone(back, back.hand.length - 1, 1);
    expect(again.ok).toBe(true);
    expect(chalcedonyTargets(again.state)).toEqual([]);
    expect(leaveShop(setTarget(again.state, 0)).memory.chalcedonySeen).toBeUndefined();
  });

  it('scores a placed stone under The Fixed Stars without offering a return to hand', () => {
    const s = editMeasure(line(), m => ({ ...m, omens: ['fixed-form'] }));
    s.hand[0].type = 'chalcedony';
    const play = placeStone(s, 0, 1);
    expect(play.score!.mills).toHaveLength(1);
    expect(play.state.phase).toBe('playing');
    expect(chalcedonyTargets(play.state)).toEqual([]);
    expect(relicTray(play.state, null, null)).toBeNull();
    expect(chalcedonyStone(play.state, 1).ok).toBe(false);
  });

  it('respects The Unread Marks, including the Sanctuary exception', () => {
    const s = editMeasure(line(), m => ({ ...m, omens: ['erasure'] }));
    s.board[0]!.type = 'chalcedony';
    expect(chalcedonyTargets(placeStone(s, 0, 1).state)).toEqual([]);
    s.engravings[0] = ['sanctuary'];
    expect(chalcedonyTargets(placeStone(s, 0, 1).state)).toEqual([0]);
  });

  it('allows passing and respects dormant points', () => {
    const s = line();
    s.board[0]!.type = 'chalcedony';
    const play = placeStone(s, 0, 1).state;
    expect(chalcedonyTargets(play)).toEqual([0]);
    expect(chalcedonyTargets(placeStone(play, 0, 4).state)).toEqual([]);
    expect(chalcedonyTargets(placeStone(editMeasure(s, m => ({ ...m, dormant: [0] })), 0, 1).state)).toEqual([]);
  });
});

function connect(s: GameState, a: number, b: number) {
  s.aqueducts = [[a, b]];
  s.engravings[a] = ['aqueduct'];
  s.engravings[b] = ['aqueduct'];
}
function standing(s: GameState) {
  s.completedMills = completeMillIds(s.board, s.engravings, playGeometry(s));
  return s;
}

describe('resonance playback on mixed formations', () => {
  it('credits only the source relics of each winning pulse', () => {
    const s = line('ouroboric-echo', 'harmonic-crown', 'chromatic-bridge', 'the-long-road', 'aftershock');
    s.board.fill(null);
    for (const pos of [1, 2, 4, 5, 6, 7, 9, 17]) s.board[pos] = stone({ id: 'p' + pos });
    // The blue side and file meet the red pair at wild stones.
    s.hand[0].color = s.board[6]!.color = s.board[1]!.color = 'prismatic';
    s.board[7]!.color = s.board[9]!.color = s.board[17]!.color = 'blue';
    s.board[1]!.baseValue = 85;
    // At 110% retention each line wins the pulse two steps away.
    s.board[7]!.baseValue = 230;
    standing(s);
    s.scoredLines = [0, ...s.completedMills];
    const result = placeStone(s, 0, 0);
    expect(result.score?.mills.map(m => m.formation)).toEqual(['reflection', 'reflection']);
    const beats = reckon(result);
    const pulses = beats.filter(b => b.kind === 'resonance');
    expect(pulses.map(b => [b.sourceId, b.relics])).toEqual([
      [0, ['chromatic-bridge', 'ouroboric-echo', 'the-long-road']],
      [3, ['chromatic-bridge', 'the-long-road']],
    ]);
    expect(beats.filter(b => b.kind === 'mill').flatMap(b => b.relics)).toEqual([]);
    expect(beats.find(b => b.kind === 'aftershock')).toMatchObject({ millId: 2, color: 'red' });
  });
});

describe('The Aqueduct and The Resonant Wire', () => {
  it('installs a persistent link for $6, moves with the Sigil and grants no slide', () => {
    const s = setTarget(line('the-wandering-sigil'), 0);
    s.shop!.engravings = [{ id: 'aqueduct', sold: false }];
    s.money = 6;
    s.engravings[1] = ['empowered'];
    expect(buyEngraving(s, 0, 1).ok).toBe(false);
    expect(buyEngraving(s, 0, 1, 1).ok).toBe(false);
    expect(buyEngraving(s, 0, 20, 1).ok).toBe(false);
    const markup = engravingPickMarkup({
      boardId: 'classic', picking: { kind: 'engraving', offer: 0, pos: 1, pair: 20 },
      shop: s.shop!, engravings: s.engravings, challenge: { upcoming: null },
    });
    expect(markup).toContain('class="aqueduct-link"');
    const cut = buyEngraving(s, 0, 1, 20).state;
    expect(cut.money).toBe(0);
    expect(cut.aqueducts).toEqual([[1, 20]]);
    expect(cut.engravings[1]).toEqual(['empowered', 'aqueduct']);
    expect(cut.engravings[20]).toEqual(['aqueduct']);
    const moved = leaveShop(relocateEngraving(cut, 20, 18, 'aqueduct').state);
    expect(moved.aqueducts).toEqual([[1, 18]]);
    expect(wormholeOf(moved, 1)).toBeNull();
    expect(moveStone(placeStone(moved, 0, 1).state, 1, 18).ok).toBe(false);
  });

  it('shows how many separate mill pairs the chosen points can connect before charging', () => {
    const hint = (boardId: 'ascetic' | 'classic', pos: number, pair: number) => engravingPickMarkup({
      boardId, picking: { kind: 'engraving', offer: 0, pos, pair },
      shop: { engravings: [{ id: 'aqueduct', sold: false }] },
      engravings: line().engravings, challenge: { upcoming: null },
    });
    expect(hint('classic', 0, 8)).toContain('Can connect 4 pairs of separate mills.');
    expect(hint('ascetic', 1, 3)).toContain('All these lines already touch.');
  });

  it('crosses colors in either direction, continues onward and creates no Linked Mill', () => {
    const s = line('resonant-wire');
    for (const pos of [8, 9, 10, 11, 12]) s.board[pos] = stone({ id: 'b' + pos, color: 'blue' });
    s.board[8]!.type = 'chalcedony';
    standing(s);
    const bare = previewPlace(s, 0, 1)!;
    expect(bare.resonance).toEqual([]);
    for (const [a, b] of [[0, 8], [8, 0]]) {
      connect(s, a, b);
      const play = placeStone(s, 0, 1);
      expect(play.score?.mills[0].formation).toEqual(bare.mills[0].formation);
      const r = play.score!.resonance;
      expect(r).toHaveLength(2);
      expect(r[0]).toMatchObject({ aqueduct: true, distance: 1, position: 8 });
      expect(r[1]).toMatchObject({ distance: 2 });
      expect(r[1].points).toBe(Math.floor(r[0].points * r[1].retention / 100));
      expect(chalcedonyTargets(play.state)).toEqual([]);
      expect(r[0].retention - previewPlace({ ...s, relics: [] }, 0, 1)!.resonance[0].retention).toBe(30);
    }
    for (const challenge of [
      editMeasure(s, m => ({ ...m, insulated: [0] })),
      editMeasure(s, m => ({ ...m, dormant: [8] })),
      editMeasure(s, m => ({ ...m, omens: ['unwritten'] })),
      editMeasure(s, m => ({ ...m, omens: ['great-silence'] })),
    ]) expect(previewPlace(challenge, 0, 1)!.resonance).toEqual([]);
  });

  it('adds 15 retention points per Wire when two mills stand', () => {
    const s = line();
    for (const pos of [8, 9, 10]) s.board[pos] = stone({ id: 'b' + pos, color: 'blue' });
    connect(s, 0, 8);
    standing(s);
    for (const retention of [50, 65, 80]) {
      expect(previewPlace(s, 0, 1)!.resonance[0].retention).toBe(retention);
      s.relics.push('resonant-wire');
    }
  });

  it('sends a 100-point mill over two hops at 50% or 80%, with no feedback', () => {
    const s = line();
    s.board[0]!.baseValue = 78;
    for (const pos of [8, 9, 10, 11, 12]) s.board[pos] = stone({ id: 'b' + pos, color: 'blue' });
    connect(s, 0, 8);
    standing(s);
    const normal = previewPlace(s, 0, 1)!;
    expect(normal.mills[0].total).toBe(100);
    expect(normal.resonance.map(a => a.points)).toEqual([50, 25]);
    s.relics = ['resonant-wire'];
    const boosted = previewPlace(s, 0, 1)!;
    expect(boosted.resonance.map(a => a.points)).toEqual([80, 64]);
    expect(boosted.relics).toContain('resonant-wire');
  });

  it('caps the bonus at thirty and never pays two routes to a mill', () => {
    const s = line('resonant-wire', 'the-invisible-thread');
    for (const pos of [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18]) s.board[pos] = stone({ id: 'b' + pos });
    connect(s, 0, 8);
    standing(s);
    const awards = previewPlace(s, 0, 1)!.resonance;
    const bare = previewPlace({ ...s, relics: ['the-invisible-thread'] }, 0, 1)!.resonance;
    expect(awards.length).toBeGreaterThanOrEqual(5);
    expect(new Set(awards.map(x => x.millId)).size).toBe(awards.length);
    for (const award of awards) expect(award.retention - bare.find(b => b.millId === award.millId)!.retention).toBe(30);
  });
});
