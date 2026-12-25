import { describe, expect, it } from 'vitest';
import { RELIC_IDS } from '../src/game/defs';
import {
  allStones, createRun, grantRelic, invertWorld, moveStone, placeStone, previewAltar,
  previewInvert, previewMove, previewPlace, previewWheel, sacrificeStone, turnWheel,
} from '../src/game/game';
import type { RelicId, StoneType } from '../src/game/types';
import { reckon, totalOf } from '../src/reckoning';
import { arrange, asOrdinary, stone } from './helpers';

const base = asOrdinary(createRun(17, { keepsakes: false, challenges: false }));
const ghost = 'ghost-p-1';

function setup(relics: RelicId[], type: StoneType, ...enhancements: StoneType[]) {
  const state = arrange(base, { hand: base.hand.slice(0, 3).map(s => s.id), target: 1000000, relics });
  state.board[0] = stone({ id: 'a', type: 'golden' });
  state.board[1] = stone({ id: 'p', intrinsic: 'phantom', rarity: 'legendary', type, enhancements, baseValue: 30 });
  state.hand[0] = stone({ id: state.hand[0].id, type: 'sapphire' });
  return state;
}

describe('Phantom with each relic equipped separately', () => {
  it.each(RELIC_IDS)('%s handles a scoring slide and a wild Unstable ghost', id => {
    const state = setup([id], 'golden', 'ruby', 'amber');
    const slide = moveStone(state, 1, 2);
    expect(slide.score).toEqual(previewMove(state, 1, 2));
    const hits = slide.score!.mills.flatMap(m => m.parts).filter(p => p.stoneId === ghost);
    const plays = id === 'the-collectors-eye' ? 3 : 1;
    expect(hits.map(p => p.amount)).toEqual(Array(plays).fill(id === 'sympathetic-cut' ? 105 : 30));
    expect(slide.score!.money.filter(g => g.stoneId === ghost).reduce((n, g) => n + g.amount, 0)).toBe(plays);
    expect(slide.state.board[1]).toMatchObject({
      spectral: true, baseValue: 32 + 10 * plays, ghostActions: id === 'haunted-ground' ? 3 : 1,
    });
    // Acquisition effects such as Second Creation must never copy a ghost into the collection.
    const gained = grantRelic({ ...slide.state, relics: [] }, id);
    expect(allStones(gained).some(s => s.spectral)).toBe(false);

    const away = setup([id], 'unstable', 'prism', 'golden');
    away.board[1]!.color = 'blue';
    const departure = moveStone(away, 1, 9);
    expect(departure.score).toEqual(previewMove(away, 1, 9));
    // With The Crooked Rule, 0–1–9 scores immediately and shatters both wild scorers.
    const crooked = id === 'the-crooked-rule';
    const strike = crooked ? departure : placeStone(departure.state, 0, 2);
    if (!crooked) expect(strike.score).toEqual(previewPlace(departure.state, 0, 2));
    expect(strike.score!.fadedGhosts).toEqual([ghost]);
    expect(strike.score!.removed).not.toContain(ghost);
    expect(strike.state.board[1]).toBeNull();
    if (crooked) expect(strike.score!.shattered).toEqual(['p']);
    else expect(strike.state.board[9]?.id).toBe('p');
    expect(strike.state.ashes).toEqual([]);
    for (const result of [slide, strike]) {
      expect(totalOf(reckon(result))).toBe(BigInt(result.score!.exact));
      expect(allStones(result.state).some(s => s.spectral)).toBe(false);
    }
  });
});

describe('relic interactions with copied inscriptions', () => {
  it.each(['revolving-door', 'the-inverted-world'] as const)('%s keeps Jasper inactive when a real stone displaces a ghost', id => {
    const state = setup([id, 'haunted-ground'], 'jasper');
    state.board[5] = stone({ id: 'opposite' });
    const moved = moveStone(state, 1, 2).state;
    expect(moved.memory.jasper).not.toContain(ghost + ':simple');
    const turn = { ring: 0, direction: 1 as const };
    const tablet = id === 'the-inverted-world';
    const preview = tablet ? previewInvert(moved) : previewWheel(moved, turn);
    const result = tablet ? invertWorld(moved) : turnWheel(moved, turn);
    expect(result.ok).toBe(true);
    expect(result.score).toEqual(preview?.score);
    expect(result.state.board[1]?.id).toBe(tablet ? 'opposite' : 'a');
    expect(result.state.memory.jasper).not.toContain(ghost + ':simple');
    expect(result.state.memory.jasper).not.toContain('p:simple');
  });

  it('lets the Sacrificial Altar replay ghost inscriptions without aging the ghost', () => {
    const start = setup(['the-sacrificial-altar'], 'golden', 'ruby', 'amber');
    const moved = moveStone(start, 1, 2).state;
    const result = sacrificeStone(moved, 0, 0);
    expect(result.score).toEqual(previewAltar(moved, 0, 0));
    expect(result.score!.money).toContainEqual(expect.objectContaining({ stoneId: ghost, amount: 1 }));
    expect(result.state.board[1]).toMatchObject({ baseValue: 52, ghostActions: 1 });
  });

  it('applies The Single Cut and Spirit Lantern to a ghost without counting it as a third real stone', () => {
    const state = setup(['the-single-cut', 'spirit-lantern', 'accord', 'brotherhood'], 'golden');
    const score = moveStone(state, 1, 2).score!;
    expect(score.mills[0].parts.find(p => p.stoneId === ghost)?.amount).toBe(90);
    expect(score.mills[0].flats).toContainEqual(expect.objectContaining({ relic: 'spirit-lantern', amount: 80 }));
    expect(score.relics).not.toContain('accord');
    expect(score.relics).not.toContain('brotherhood');
  });
});

describe('inscription effects under relic replays', () => {
  it('pays Topaz once and Gilded on the Linked Mill and both Returning Notes', () => {
    const state = setup(['the-returning-note', 'the-returning-note', 'haunted-ground'], 'golden', 'topaz', 'ruby');
    state.board[4] = stone({ id: 'corner' });
    const moved = moveStone(state, 1, 2).state;
    const result = placeStone(moved, 0, 3);
    expect(result.score).toEqual(previewPlace(moved, 0, 3));
    expect(result.score!.returning?.stoneId).toBe(ghost);
    expect(result.score!.money.filter(g => g.stoneId === ghost).map(g => g.amount).sort()).toEqual([1, 1, 1, 2]);
    expect(result.state.board[1]?.baseValue).toBe(70);
    expect(result.state.board[2]?.baseValue).toBe(50);
    expect(totalOf(reckon(result))).toBe(BigInt(result.score!.exact));
  });

  it('stacks Collector’s Eye and The Last Word additively before a single shatter', () => {
    const state = setup(['the-collectors-eye', 'the-last-word', 'black-testament'], 'unstable', 'golden');
    state.board[0]!.intrinsic = 'eternal';
    const result = moveStone(state, 1, 2);
    expect(result.score).toEqual(previewMove(state, 1, 2));
    const parts = result.score!.mills[0].parts.filter(p => p.stoneId === ghost);
    expect(parts.map(p => p.amount)).toEqual([210, 210, 210, 210]);
    expect(result.score!.money.filter(g => g.stoneId === ghost)).toHaveLength(4);
    expect(result.score!.fadedGhosts).toEqual([ghost]);
    expect(result.state.ashes.map(s => s.id)).toEqual(['p']);
  });

  it('Hall of Mirrors borrows stacked scoring cuts without permanently inscribing the Mirror', () => {
    const state = setup(['hall-of-mirrors'], 'golden', 'golden', 'sapphire');
    state.board[0] = stone({ id: 'm', intrinsic: 'mirror' });
    const moved = moveStone(state, 1, 9).state;
    moved.hand[0].type = 'ordinary';
    const result = placeStone(moved, 0, 2);
    expect(result.score!.money.filter(g => g.stoneId === 'm').reduce((n, g) => n + g.amount, 0)).toBe(2);
    expect(result.score!.mills[0].parts.find(p => p.stoneId === 'm')?.amount).toBe(55);
    expect(result.state.board[0]?.type).toBe('ordinary');
    expect(result.state.board[0]?.enhancements).toBeUndefined();
  });

  it('counts both Tourmalines for wild bonuses without treating them as naturally prismatic', () => {
    const state = setup(['the-wild-court', 'alchemists-eye', 'the-colorless-crown'], 'prism');
    const result = moveStone(state, 1, 2);
    expect(result.score!.mills[0].factor).toBe(8);
    expect(result.score!.relics).not.toContain('the-colorless-crown');
  });
});
