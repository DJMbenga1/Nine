import { describe, expect, it } from 'vitest';
import { boardOf, emptyBoard, emptyEngravings, inversionOf } from '../src/game/board';
import { ENGRAVING_DEFS, STONE_DEFS, UNSTABLE_FACTOR, inscriptionPrice } from '../src/game/defs';
import {
  allStones,
  buyEngraving,
  buyStone,
  createRun,
  engraveCopy,
  grantEngraving,
  leaveShop,
  moonCharges,
  moveStone,
  moveTargets,
  placeStone,
  previewPull,
  pullStone,
  pullTargets,
  reflectionsOn,
  setTarget,
  wormholeOf,
} from '../src/game/game';
import { INTRINSIC_DEFS, moonFactor, rarityOf } from '../src/game/intrinsic';
import { evaluateTransition } from '../src/game/scoring';
import type { EngravingId, GameState, IntrinsicId, Stone } from '../src/game/types';
import { relicTray } from '../src/relictray';
import { arrange, asOrdinary, colorsBySize, stone } from './helpers';

function score(
  entries: [number, Stone][],
  patch: Partial<Parameters<typeof evaluateTransition>[0]> = {},
  marks: Partial<Record<number, EngravingId[]>> = {},
) {
  const board = emptyBoard();
  for (const [pos, entry] of entries) board[pos] = entry;
  const engravings = emptyEngravings();
  for (const [pos, list] of Object.entries(marks)) engravings[Number(pos)] = list ?? [];
  return evaluateTransition({
    board,
    previousCompleted: [],
    scoredLines: [],
    relics: [],
    millUpgrade: 0,
    firstMillScored: false,
    action: 'place',
    movedStoneId: null,
    engravings,
    ...patch,
  });
}

function natured(id: string, intrinsic: IntrinsicId, baseValue = 10, color: Stone['color'] = 'red'): Stone {
  return stone({ id, color, intrinsic, rarity: rarityOf(intrinsic), baseValue });
}

/** Change one stone of the run, wherever it is. */
function patchStone(state: GameState, id: string, patch: Partial<Stone>): GameState {
  const map = (entry: Stone): Stone => (entry.id === id ? { ...entry, ...patch } : entry);
  return {
    ...state,
    bag: state.bag.map(map),
    hand: state.hand.map(map),
    discard: state.discard.map(map),
    board: state.board.map((entry) => (entry ? map(entry) : null)),
  };
}

/** A run of plain stones with no Omens or Afflictions, its two largest colors named. */
function plainRun(seed: number) {
  const state = asOrdinary(createRun(seed, { challenges: false }));
  const [primary, other] = colorsBySize(state);
  return { state, reds: primary.ids, blues: other.ids, color: primary.color };
}

describe('Moonstone', () => {
  it('scores a direct mill ×2 on one charge and ×4 on two, and spends them', () => {
    const line: [number, Stone][] = [[0, natured('m', 'moonstone')], [1, stone({ id: 'a' })], [2, stone({ id: 'b' })]];
    expect(score(line).points).toBe(30);
    const one = score(line, { moon: { m: 1 } });
    expect(one.mills[0].multipliers).toContainEqual({ label: 'Moonstone ×2', factor: 2 });
    expect(one.points).toBe(60);
    expect(one.aftermath.moonSpent).toEqual(['m']);
    const two = score(line, { moon: { m: 2 } });
    expect(two.points).toBe(120);
    expect(moonFactor(0)).toBe(1);
    expect(moonFactor(3)).toBe(4);
  });

  it('gathers a charge for each slide that forms no mill, two at most, and spends them on its next mill', () => {
    const { state: run, reds, blues } = plainRun(3);
    let state = arrange(run, {
      board: { 9: reds[0], 17: reds[1], 0: reds[2], 12: blues[0] },
      actions: 12,
      target: 100000,
      relics: [],
    });
    state = patchStone(state, reds[0], { intrinsic: 'moonstone', rarity: 'rare' });
    const moon = reds[0];
    for (const [from, to, charges] of [[12, 13, 1], [13, 14, 2], [14, 13, 2]] as const) {
      const moved = moveStone(state, from, to);
      expect(moved.ok).toBe(true);
      expect(moved.score?.mills).toHaveLength(0);
      state = moved.state;
      expect(moonCharges(state, moon)).toBe(charges);
    }
    // Slide the red at 0 into 1: the line 1·9·17 forms through the Moonstone.
    const formed = moveStone(state, 0, 1);
    expect(formed.ok).toBe(true);
    const mill = formed.score?.mills.find((entry) => entry.millId === 12);
    expect(mill?.multipliers).toContainEqual({ label: 'Moonstone ×4', factor: 4 });
    expect(moonCharges(formed.state, moon)).toBe(0);
  });

  it('gathers nothing from a placement', () => {
    const { state: run, reds } = plainRun(5);
    let state = arrange(run, { board: { 9: reds[0] }, hand: [reds[1]], actions: 5, target: 100000, relics: [] });
    state = patchStone(state, reds[0], { intrinsic: 'moonstone', rarity: 'rare' });
    const placed = placeStone(state, 0, 12);
    expect(placed.ok).toBe(true);
    expect(moonCharges(placed.state, reds[0])).toBe(0);
  });
});

describe('Eclipse', () => {
  it('absorbs the other stones in a mill it forms and gains 100% of their combined base value', () => {
    const scored = score(
      [[0, stone({ id: 'a', baseValue: 10 })], [1, natured('e', 'eclipse')], [2, stone({ id: 'b', baseValue: 21 })]],
      { placedStoneId: 'e' },
    );
    expect(scored.absorbed).toEqual(['a', 'b']);
    expect(scored.removed).toEqual(expect.arrayContaining(['a', 'b']));
    expect(scored.removed).not.toContain('e');
    expect(scored.rubyGains).toContainEqual({ stoneId: 'e', amount: 31, label: INTRINSIC_DEFS.eclipse.name });
  });

  it('absorbs nothing when another stone forms the mill', () => {
    const scored = score(
      [[0, stone({ id: 'a' })], [1, natured('e', 'eclipse')], [2, stone({ id: 'b' })]],
      { placedStoneId: 'b' },
    );
    expect(scored.absorbed ?? []).toEqual([]);
    expect(scored.removed).toEqual([]);
  });

  it('sends the absorbed stones out of play until the Measure ends', () => {
    const { state: run, reds } = plainRun(7);
    let state = arrange(run, { board: { 0: reds[0], 2: reds[1] }, hand: [reds[2]], actions: 5, target: 100000, relics: [] });
    state = patchStone(state, reds[2], { intrinsic: 'eclipse', rarity: 'legendary', baseValue: 10 });
    state = patchStone(state, reds[0], { baseValue: 12 });
    state = patchStone(state, reds[1], { baseValue: 20 });
    const placed = placeStone(state, 0, 1);
    expect(placed.ok).toBe(true);
    expect(placed.state.board[0]).toBeNull();
    expect(placed.state.board[2]).toBeNull();
    expect(placed.state.ashes.map((entry) => entry.id).sort()).toEqual([reds[0], reds[1]].sort());
    expect(placed.state.board[1]?.baseValue).toBe(42);
    expect(placed.state.ashes.map(stone => stone.baseValue).sort((a, b) => a - b)).toEqual([12, 20]);
    expect(allStones(placed.state)).toHaveLength(allStones(state).length);
    const next = leaveShop(setTarget(placed.state, 0));
    expect(next.round).toBe(state.round + 1);
    const bases = new Map([...next.bag, ...next.hand].map(stone => [stone.id, stone.baseValue]));
    expect(reds.slice(0, 3).map(id => bases.get(id))).toEqual([12, 20, 42]);
  });
});

describe('Wormhole', () => {
  function shopWith(id: EngravingId) {
    const state = setTarget(createRun(4, { challenges: false }), 0);
    return { ...state, money: 20, shop: { ...state.shop!, engravings: [{ id, sold: false }] } };
  }

  it('is cut at two points, the second one with no engraving', () => {
    const state = grantEngraving(shopWith('wormhole'), 5, 'royal');
    expect(buyEngraving(state, 0, 1).reason).toBe('bad-pos');
    expect(buyEngraving(state, 0, 1, 5).reason).toBe('bad-pos');
    expect(buyEngraving(state, 0, 1, 1).reason).toBe('bad-pos');
    const cut = buyEngraving(state, 0, 1, 20);
    expect(cut.ok).toBe(true);
    expect(cut.state.engravings[1]).toEqual(['wormhole']);
    expect(cut.state.engravings[20]).toEqual(['wormhole']);
    expect(cut.state.wormholes).toEqual([[1, 20]]);
    expect(cut.state.money).toBe(20 - ENGRAVING_DEFS.wormhole.price);
    expect(wormholeOf(cut.state, 20)).toBe(1);
    expect(wormholeOf(cut.state, 2)).toBeNull();
  });

  it('lets a stone slide from either end to the other, however far apart', () => {
    const { state: run, reds } = plainRun(2);
    let state = arrange(run, { board: { 0: reds[0], 20: reds[1] }, actions: 5, target: 100000, relics: [] });
    state = { ...grantEngraving(grantEngraving(state, 0, 'wormhole'), 12, 'wormhole'), wormholes: [[0, 12]] };
    expect(moveTargets(state, 0)).toContain(12);
    expect(moveTargets(state, 20)).not.toContain(12);
    const moved = moveStone(state, 0, 12);
    expect(moved.ok).toBe(true);
    expect(moved.state.board[12]?.id).toBe(reds[0]);
    expect(moveTargets(moved.state, 12)).toContain(0);
    // An end with a stone on it takes no other.
    const blocked = { ...state, board: state.board.map((entry, pos) => (pos === 12 ? state.board[20] : pos === 20 ? null : entry)) };
    expect(moveTargets(blocked, 0)).not.toContain(12);
  });

  it('is never copied to a third point', () => {
    const state = { ...grantEngraving(grantEngraving(createRun(1), 0, 'wormhole'), 12, 'wormhole'), wormholes: [[0, 12]] as [number, number][] };
    expect(engraveCopy(state, 0, 1, 'wormhole').ok).toBe(false);
  });
});

describe('Looking Glass', () => {
  const opposite = inversionOf(boardOf('classic'));

  it('reflects the stone opposite it, which forms a mill and scores', () => {
    const { state: run, reds } = plainRun(6);
    expect(opposite[1]).toBe(5);
    let state = arrange(run, { board: { 0: reds[0], 5: reds[1] }, hand: [reds[2]], actions: 5, target: 100000, relics: [] });
    state = grantEngraving(state, 1, 'looking-glass');
    state = patchStone(state, reds[1], { baseValue: 25 });
    const shown = reflectionsOn(state, state.board);
    expect(shown).toHaveLength(1);
    expect(shown[0]).toMatchObject({ pos: 1, from: 5 });
    expect(shown[0].stone).toMatchObject({ spectral: true, reflection: true, baseValue: 25 });
    const placed = placeStone(state, 0, 2);
    expect(placed.ok).toBe(true);
    expect(placed.score?.mills.map((mill) => mill.millId)).toContain(0);
    expect(placed.state.board[1]).toBeNull();
    expect(placed.state.completedMills).toContain(0);
  });

  it('fades as soon as the stone it reflects leaves its point, and shows nothing on a filled glass', () => {
    const { state: run, reds } = plainRun(6);
    let state = arrange(run, { board: { 5: reds[1] }, hand: [reds[0]], actions: 5, target: 100000, relics: [] });
    state = grantEngraving(state, 1, 'looking-glass');
    expect(reflectionsOn(state, state.board)).toHaveLength(1);
    const moved = moveStone(state, 5, 4);
    expect(moved.ok).toBe(true);
    expect(reflectionsOn(moved.state, moved.state.board)).toHaveLength(0);
    const filled = placeStone(state, 0, 1);
    expect(reflectionsOn(filled.state, filled.state.board)).toHaveLength(0);
  });
});

describe('Magnetic', () => {
  it('after a quiet slide, pulls a neighboring stone into the point it left, for no action', () => {
    const { state: run, reds, blues } = plainRun(8);
    // The Magnetic stone at 9 slides to 10; the blue at 17, beside 9, may be pulled into 9.
    let state = arrange(run, { board: { 9: reds[0], 17: blues[0] }, actions: 5, target: 100000, relics: [] });
    state = patchStone(state, reds[0], { type: 'magnetic' });
    const slid = moveStone(state, 9, 10);
    expect(slid.ok).toBe(true);
    expect(slid.state.memory.magnet).toMatchObject({ stoneId: reds[0], to: 9 });
    expect(pullTargets(slid.state)).toEqual([17]);
    const actions = slid.state.actions;
    expect(previewPull(slid.state, 17)?.mills).toHaveLength(0);
    const pulled = pullStone(slid.state, 17);
    expect(pulled.ok).toBe(true);
    expect(pulled.state.board[9]?.id).toBe(blues[0]);
    expect(pulled.state.board[17]).toBeNull();
    expect(pulled.state.actions).toBe(actions);
    expect(pulled.state.memory.magnet ?? null).toBeNull();
    expect(pullStone(pulled.state, 17).ok).toBe(false);
  });

  it('scores the mill a pulled stone forms, and the offer ends with the next action', () => {
    const { state: run, reds, blues } = plainRun(8);
    // The Magnetic stone slides from 1 to 0; the red at 2, pulled into 1, forms 1·9·17 with the reds there.
    let state = arrange(run, { board: { 1: blues[0], 2: reds[0], 9: reds[1], 17: reds[2], 12: blues[1] }, actions: 5, target: 100000, relics: [] });
    state = patchStone(state, blues[0], { type: 'magnetic' });
    const slid = moveStone(state, 1, 0);
    expect(slid.score?.mills).toHaveLength(0);
    expect(pullTargets(slid.state)).toContain(2);
    const pulled = pullStone(slid.state, 2);
    expect(pulled.ok).toBe(true);
    expect(pulled.score?.mills.map((mill) => mill.millId)).toContain(12);

    const ignored = moveStone(slid.state, 12, 13);
    expect(ignored.state.memory.magnet ?? null).toBeNull();
  });

  it('offers its pulls beneath the board until the next action', () => {
    const { state: run, reds, blues } = plainRun(8);
    let state = arrange(run, { board: { 9: reds[0], 17: blues[0] }, actions: 5, target: 100000, relics: [] });
    state = patchStone(state, reds[0], { type: 'magnetic' });
    const slid = moveStone(state, 9, 10).state;
    const tray = relicTray(slid, null, null);
    expect(tray?.choices).toEqual([expect.objectContaining({ relic: 'magnetic', arg: '17' })]);
    expect(tray?.prompt).toMatch(/pull a neighboring stone into point 10/);
  });

  it('costs $3 to cut', () => {
    expect(inscriptionPrice('magnetic')).toBe(3);
    expect(inscriptionPrice('unstable')).toBe(3);
    const state = setTarget(createRun(4), 0);
    const shop = { ...state, money: 20, shop: { ...state.shop!, stones: [{ type: 'magnetic' as const, sold: false }] } };
    const target = allStones(shop)[0].id;
    expect(buyStone(shop, 0, target).state.money).toBe(17);
  });
});

describe('Unstable', () => {
  it(`scores ×${UNSTABLE_FACTOR} its own points, then shatters only itself`, () => {
    const scored = score(
      [[0, stone({ id: 'a' })], [1, stone({ id: 'u', type: 'unstable' })], [2, stone({ id: 'b' })], [9, stone({ id: 'x', color: 'blue' })], [3, stone({ id: 'far' })]],
      { placedStoneId: 'b' },
    );
    expect(scored.mills[0].parts.find((part) => part.stoneId === 'u')?.amount).toBe(70);
    expect(scored.points).toBe(90);
    expect(scored.shattered).toEqual(['u']);
    expect(scored.removed).toEqual(['u']);
    expect(scored.removed).not.toContain('far');
  });

  it('spares partners from both lines of a Double Mill', () => {
    const scored = score([
      [0, stone({ id: 'u', type: 'unstable' })],
      [1, stone({ id: 'a' })], [2, stone({ id: 'b' })],
      [6, stone({ id: 'c' })], [7, stone({ id: 'd' })],
    ], { placedStoneId: 'u' });
    expect(scored.double).toBe(true);
    expect(scored.shattered).toEqual(['u']);
  });
});

describe('the Pearl and the Mirror', () => {
  it('names the growing nature for what it does, and says plainly what a Mirror borrows', () => {
    expect(INTRINSIC_DEFS.ruby.name).toBe('Pearl');
    expect(INTRINSIC_DEFS.mirror.ability).toContain('scoring ability and borrows its base value if higher');
    expect(INTRINSIC_DEFS.mirror.ability).toContain('previous stone first');
    expect(INTRINSIC_DEFS.mirror.ability).toContain('Never copies another Mirror');
    expect(STONE_DEFS.magnetic.name).toBe('Magnetic');
    expect(ENGRAVING_DEFS['looking-glass'].name).toBe('Looking Glass');
  });
});
