import { describe, expect, it } from 'vitest';
import { BOARD_IDS } from '../src/game/boards';
import { RELIC_DEFS, relicPrice } from '../src/game/defs';
import {
  allStones, buyStock, createRun, discardPockets, discardStone, editMeasure, grantEngraving, leaveShop, placeStone,
  previewPlace, previewWheel, restartRound, setTarget, turnWheel, wheelTurns,
} from '../src/game/game';
import type { GameState, RelicId } from '../src/game/types';
import { discardSlip, historyMarkup } from '../src/discardview';
import { reckon } from '../src/reckoning';
import { relicTray } from '../src/relictray';
import { handCard } from '../src/view';
import { asOrdinary, stone } from './helpers';

function run(...relics: RelicId[]): GameState {
  const state = asOrdinary(createRun(81, { challenges: false, keepsakes: false }));
  return { ...state, relics, relicsAcquired: relics, auspices: [], money: 40, target: 999999, targetExact: '999999' };
}

it('retains Foundling as a common and prices all three rare effects at $10', () => {
  expect(RELIC_DEFS.foundling.rarity).toBe('common');
  for (const id of ['the-pelican', 'tax-rebate', 'revolving-door'] as const) {
    expect(RELIC_DEFS[id].rarity).toBe('rare');
    expect(relicPrice(id)).toBe(10);
  }
});

describe('The Pelican', () => {
  it('returns the original once while Foundling grows the draw and The Censer banks the original base plus 60', () => {
    const s = run('the-pelican', 'foundling', 'the-censer', 'the-inkwell');
    const original = s.hand[1] = stone({ id: 'gem', baseValue: 38, intrinsic: 'malachite', type: 'golden' });
    const ids = allStones(s).map(x => x.id).sort();
    expect(discardSlip(s, 1)?.lines.find(l => l.relic === 'the-pelican')?.text).toContain('76');
    const result = discardStone(s, 1);
    const after = result.state;
    expect(after.hand[1]).toEqual({ ...s.bag[0], baseValue: s.bag[0].baseValue + 17 });
    expect(after.hand[s.hand.length]).toEqual({ ...original, baseValue: 76 });
    expect(after.memory.censer).toBe(98);
    expect(after.discard).toHaveLength(0);
    expect(allStones(after).map(x => x.id).sort()).toEqual(ids);
    expect(reckon(result).some(beat => beat.kind === 'growth' && beat.stones.some(x => x.after === 76))).toBe(true);
    const played = placeStone(after, s.hand.length, 0).state;
    expect(played.bag).toEqual(after.bag);
    expect(played.hand).toHaveLength(s.hand.length);
    const twice = discardStone(after, s.hand.length).state;
    expect(twice.discard[0]).toMatchObject({ id: 'gem', baseValue: 76 });
    expect(twice.memory.censer).toBe(234);
    const history = historyMarkup(twice.memory.discards!, twice.discard, {});
    expect(history).toContain('returned to your hand by The Pelican');
    expect(history.match(/class="in-pile"/g)).toHaveLength(1);
    expect(original.baseValue).toBe(38);
  });

  it.each([2, 3])('shows the full gain from %i Pelicans, including a Three Pockets return', count => {
    const s = run('three-pockets', 'the-censer', ...Array(count).fill('the-pelican'));
    s.hand[0] = stone({ id: 'discarded', color: 'green', baseValue: 17 });
    s.hand[1].color = 'blue';
    s.hand[2].color = 'red';
    const after = 17 * 2 ** count;
    expect(discardSlip(s, 0)?.lines.find(line => line.relic === 'the-pelican')?.text).toContain(String(after));
    for (const result of [discardStone(s, 0), discardPockets(s, [0, 1, 2])]) {
      const gains = reckon(result).flatMap(beat => beat.kind === 'growth' ? beat.stones : []);
      expect(gains.filter(g => g.stoneId === 'discarded')).toEqual([{
        stoneId: 'discarded', slot: s.hand.length, position: null, before: 17, after,
        sources: [{ label: 'The Pelican', amount: after - 17 }],
      }]);
      expect(result.state.hand[s.hand.length].baseValue).toBe(after);
    }
  });

  it('cannot duplicate the returned stone through The Phoenix and preserves growth next Measure', () => {
    const s = run('the-pelican', 'the-phoenix');
    s.bag = s.bag.slice(0, 1);
    const result = discardStone(s, 0);
    expect(result.phoenix).toBeUndefined();
    const next = leaveShop(setTarget(result.state, 0));
    expect(allStones(next).filter(x => x.id === s.hand[0].id)).toEqual([{ ...s.hand[0], baseValue: 2 * s.hand[0].baseValue }]);
    expect(discardStone(next, 0).discard?.relics).toContain('the-pelican');
  });
});

describe('The Returned Tithe', () => {
  it.each([3, 5, 8, 12])('refunds $%i once across a Double, previews and replays', price => {
    const opened = setTarget(run('tax-rebate'), 0);
    const offer = { stone: stone({ id: 'stock' }), price, sold: false };
    const purchase = buyStock({ ...opened, shop: { ...opened.shop!, stock: [offer] } }, 0);
    expect(purchase.ok).toBe(true);
    const id = purchase.state.reserved![0];
    const s = setTarget(leaveShop(purchase.state), 999999);
    s.auspices = [];
    const index = s.hand.findIndex(x => x.id === id);
    expect(index).toBeGreaterThanOrEqual(0);
    expect(s.money).toBe(opened.money - price);
    expect(handCard({ phase: 'playing', animating: false, moon: {}, tithes: s.tithes }, s.hand[index], index)).toContain('tithe-coin');
    for (const pos of [0, 2, 9, 17]) s.board[pos] = stone({ id: 'p' + pos });
    expect(previewPlace(s, index, 5)?.money).toEqual([]);
    const preview = previewPlace(s, index, 1);
    expect(preview?.mills).toHaveLength(2);
    expect(s.tithes?.[id]).toBe(price);
    const result = placeStone(s, index, 1);
    expect(result.score).toEqual(preview);
    expect(result.score?.money.filter(x => x.relic === 'tax-rebate')).toHaveLength(1);
    expect(result.state.money).toBe(opened.money);
    expect(result.state.tithes?.[id]).toBeUndefined();
    expect(restartRound(result.state).tithes?.[id]).toBeUndefined();
  });

  it('leaves receipts outstanding when The Hollow silences relics', () => {
    const s = editMeasure(run('tax-rebate'), m => ({ ...m, omens: ['hollow'] }));
    s.board[0] = stone({ id: 'first' });
    s.board[2] = stone({ id: 'second' });
    s.hand[0] = stone({ id: 'third' });
    s.tithes = { first: 8 };
    const after = placeStone(s, 0, 1);
    expect(after.score?.mills.length).toBe(1);
    expect(after.state.money).toBe(s.money);
    expect(after.state.tithes).toEqual({ first: 8 });
  });

  it('pays multiple receipts at once and carries unused ones across Measures', () => {
    const s = run('tax-rebate');
    s.board[0] = stone({ id: 'a' });
    s.board[1] = stone({ id: 'b' });
    s.hand[0] = stone({ id: 'c' });
    s.tithes = { a: 3, b: 12, [s.bag[0].id]: 8 };
    const after = placeStone(s, 0, 2).state;
    expect(after.money).toBe(s.money + 15);
    expect(leaveShop(setTarget(after, 0)).tithes).toEqual({ [s.bag[0].id]: 8 });
  });
});

describe('Llull’s Wheels', () => {
  const clockwise = { ring: 0, direction: 1 } as const;
  it.each(BOARD_IDS)('turns both ways on %s, leaving engravings and all other rings still', board => {
    const s = grantEngraving(createRun(11, { board, challenges: false, keepsakes: false }), 0, 'gilded');
    s.relics = ['revolving-door'];
    s.board[0] = stone({ id: 'start' });
    s.board[7] = stone({ id: 'end' });
    s.board[8] = stone({ id: 'next' });
    if (board === 'nexus') s.board[24] = stone({ id: 'hub' });
    expect(wheelTurns(s)).toHaveLength(4);
    for (const direction of [1, -1] as const) {
      const turn = { ring: 0, direction };
      const preview = previewWheel(s, turn)!;
      const result = turnWheel(s, turn);
      expect(result.score).toEqual(preview.score);
      expect(result.state.board).toEqual(preview.board);
      expect(result.state.board[direction === 1 ? 1 : 7]?.id).toBe('start');
      expect(result.state.board[direction === 1 ? 0 : 6]?.id).toBe('end');
      expect(result.state.board.slice(8)).toEqual(s.board.slice(8));
      expect(result.state.engravings).toEqual(s.engravings);
      expect(result.state.actions).toBe(s.actions - 1);
      expect(turnWheel(result.state, turn).ok).toBe(false);
    }
  });

  it('scores simultaneous radial mills and shows the turn in the tray before spending it', () => {
    const s = run('revolving-door');
    for (const pos of [0, 2, 9, 11, 17, 19]) s.board[pos] = stone({ id: 'p' + pos });
    const preview = previewWheel(s, clockwise)!;
    expect(preview.score.mills).toHaveLength(2);
    expect(relicTray(s, null, null)?.keys.some(k => k.relic === 'revolving-door')).toBe(true);
    const tray = relicTray(s, { kind: 'wheel', turn: clockwise }, null)!;
    expect(tray.choices.map(c => c.arg)).toEqual(['next', 'reverse', 'go', 'cancel']);
    const result = turnWheel(s, clockwise);
    expect(result.score).toEqual(preview.score);
    expect(result.state.memory.tenure[1]).toBe(1);
    expect(wheelTurns(result.state)).toEqual([]);
  });

  it('leaves a ghost on its point and advances its clock exactly once', () => {
    const s = run('revolving-door');
    s.board[0] = stone({ id: 'real' });
    s.board[5] = stone({ id: 'ghost', spectral: true, ghostActions: 2 });
    const after = turnWheel(s, clockwise).state;
    expect(after.board[5]?.ghostActions).toBe(1);
    expect(after.board[6]).toBeNull();
  });

  it('rejects empty rings, sealed destinations, fixed stones, exhausted actions and invalid turns', () => {
    const s = run('revolving-door');
    expect(turnWheel(s, clockwise).ok).toBe(false);
    s.board[0] = stone({ id: 'start' });
    expect(turnWheel(s, { ring: -1, direction: 1 }).ok).toBe(false);
    expect(turnWheel(s, { ...clockwise, direction: 0 as 1 }).ok).toBe(false);
    expect(turnWheel({ ...s, actions: 0 }, clockwise).ok).toBe(false);
    const sealed = editMeasure(s, m => ({ ...m, sealed: [1] }));
    expect(wheelTurns(sealed)).toEqual([{ ring: 0, direction: -1 }]);
    const fixed = editMeasure(s, m => ({ ...m, omens: ['fixed-form'] }));
    expect(wheelTurns(fixed)).toEqual([]);
  });
});
