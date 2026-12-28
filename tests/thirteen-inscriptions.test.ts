import { clearMeasure } from '../src/game/challenge';
import { omenRule, pointNotes, ruleContext } from '../src/omens';
import { expect, it } from 'vitest';
import { emptyFormationLevels, SPECIAL_TYPES, inscriptionPrice, repeatCut } from '../src/game/defs';
import { createRun, editMeasure, leaveShop, moveStone, moveTargets, openingReserved, previewMove, setTarget } from '../src/game/game';
import { emptyBoard } from '../src/game/board';
import { evaluateTransition } from '../src/game/scoring';
import { suppressionOf } from '../src/game/omens';
import { stone } from './helpers';

it('offers exactly the thirteen cuts at $3, with no duplicate utility cuts', () => {
  expect([...SPECIAL_TYPES].sort()).toEqual([
    'amethyst', 'chalcedony', 'emerald', 'golden', 'hematite', 'jasper', 'lapis',
    'mercury', 'opal', 'prism', 'quartz', 'ruby', 'unstable',
  ]);
  expect(SPECIAL_TYPES.every(type => inscriptionPrice(type) === 3)).toBe(true);
  expect(SPECIAL_TYPES.filter(type => !repeatCut(type)).sort()).toEqual(
    ['chalcedony', 'emerald', 'hematite', 'jasper', 'prism', 'quartz']);
});

it('pivots around an Emerald for one action and leaves the pivot in place', () => {
  const state = createRun(7, { keepsakes: false, challenges: false });
  state.board[0] = stone({ id: 'e', type: 'emerald' });
  state.board[1] = stone({ id: 'm', type: 'mercury' });
  state.board[6] = stone({ id: 'b' });
  expect(moveTargets(state, 1)).toContain(7);
  const result = moveStone(state, 1, 7);
  expect(result.ok).toBe(true);
  expect(result.score).toEqual(previewMove(state, 1, 7));
  expect(result.state.actions).toBe(state.actions - 1);
  expect(result.state.board[0]?.id).toBe('e');
  expect(result.score?.mills[0].parts.find(p => p.position === 7)?.amount).toBe(60);
  const sleeping = editMeasure(state, m => ({ ...m, dormant: [0] }));
  expect(moveTargets(sleeping, 1)).not.toContain(7);
  sleeping.board[0]!.enhancements = ['hematite'];
  expect(moveTargets(sleeping, 1)).toContain(7);
  const closed = editMeasure(sleeping, m => ({ ...m, unstable: [0], steps: 3 }));
  expect(moveTargets(closed, 1)).not.toContain(7);
  expect(moveTargets(editMeasure(sleeping, m => ({ ...m, bound: [1] })), 1)).toEqual([]);
});

it('deals Jasper each Measure after reservations, without duplicating a stone', () => {
  const shop = setTarget(createRun(17, { keepsakes: false, challenges: false }), 0);
  const j = shop.bag.at(-1)!;
  j.type = 'jasper';
  shop.reserved = [shop.bag[0].id];
  expect(openingReserved(shop).map(s => s.id)).toEqual([shop.bag[0].id, j.id]);
  const next = leaveShop(shop);
  expect(next.hand.filter(s => s.id === j.id)).toHaveLength(1);
  expect(next.bag.some(s => s.id === j.id)).toBe(false);
  expect(leaveShop(setTarget(next, 0)).hand.some(s => s.id === j.id)).toBe(true);
});

it('protects only the Hematite bearer under Dormancy, suppressed natures, base, cuts and multipliers', () => {
  const board = emptyBoard();
  board[0] = stone({id:'h', intrinsic:'void', type:'hematite', enhancements:['lapis'], baseValue:40});
  board[1] = stone({id:'b', type:'lapis', baseValue:40});
  board[2] = stone({id:'c'});
  const result = evaluateTransition({ board, action:'place', movedStoneId:null, previousCompleted:[],
    scoredLines:[], firstMillScored:true, millUpgrade:0, relics:[],
    challenge:{ dormant:[0,2], suppression:suppressionOf(['black-sun','alchemists-folly','eclipse']) } });
  expect(result.mills[0].parts.map(p => p.amount)).toEqual([240,10,0]);
});

it('lends Quartz before Opal multiplies without changing either partner permanently', () => {
  const board = emptyBoard();
  board[0] = stone({id:'q', type:'quartz', baseValue:50});
  board[1] = stone({id:'o', type:'opal'});
  board[2] = stone({id:'g', type:'golden', enhancements:['ruby','jasper'], baseValue:60});
  const result = evaluateTransition({ board, action:'place', movedStoneId:null, previousCompleted:[],
    scoredLines:[], firstMillScored:true, millUpgrade:0, relics:[] });
  expect(result.mills[0].parts.map(p => p.amount)).toEqual([50,400,60]);
  expect(board[1].baseValue).toBe(10);
});

it('keeps the Dormancy and Omen descriptions consistent with Hematite', () => {
  const protectedStone = stone({ id: 'h', type: 'ruby', enhancements: ['hematite'] });
  const ordinary = stone({ id: 'o', type: 'ruby' });
  const measure = { ...clearMeasure(2), dormant: [0, 1] };
  const board = [protectedStone, ordinary];
  expect(pointNotes(measure, 0, board)[0].text).toContain('This stone bears Hematite and stays active');
  expect(pointNotes(measure, 1, board)[0].text).toContain('adds nothing');
  const context = ruleContext(board, [], [], emptyFormationLevels(1), 'astrolabe');
  expect(omenRule('erasure', null, context)).toContain('Only stones bearing Hematite');
  expect(omenRule('alchemists-folly', null, context)).toContain('without Hematite');
});

it('blocks either severed Emerald groove and respects a destination color lock', () => {
  const state = createRun(7, { keepsakes: false });
  state.board[0] = stone({ id: 'p', type: 'emerald', enhancements: ['hematite'] });
  state.board[1] = stone({ id: 'm' });
  for (const edge of [[1, 0], [0, 7]] as [number, number][]) {
    const blocked = editMeasure(state, m => ({ ...m, severed: [edge] }));
    expect(moveTargets(blocked, 1)).not.toContain(7);
    expect(moveStone(blocked, 1, 7).ok).toBe(false);
  }
  const locked = editMeasure(state, m => ({ ...m, locked: [{ pos: 7, color: 'blue' }] }));
  expect(moveTargets(locked, 1)).not.toContain(7);
  expect(moveStone(locked, 1, 7).ok).toBe(false);
});

it('previews the same Jasper reservations that fit in a crowded opening hand', () => {
  const shop = setTarget(createRun(17, { keepsakes: false, challenges: false }), 0);
  const [recent, anchored, ...others] = shop.bag;
  shop.reserved = [recent.id];
  shop.anchored = [anchored.id];
  for (const s of others) s.type = 'jasper';
  const next = leaveShop(shop);
  expect(next.hand.slice(0, 2).map(s => s.id)).toEqual([recent.id, anchored.id]);
  expect(next.hand.map(s => s.id)).toEqual(openingReserved(shop).map(s => s.id));
  expect(new Set([...next.hand, ...next.bag].map(s => s.id)).size).toBe(shop.bag.length);
});
