import { expect, it } from 'vitest';
import { ENGRAVING_DEFS, ENGRAVING_IDS } from '../src/game/defs';
import {
  allStones, buyEngraving, grantRelic, transmuteStone, chooseCopy, createRun, editMeasure, grantEngraving, leaveShop, moveStone,
  moveTargets, placeStone, placementTargets, previewMove, previewPlace, reverseStones,
  reversalSteps, setTarget, springStone, springTargets,
} from '../src/game/game';
import { inventoryReport } from '../src/game/workshop';
import type { EngravingId, GameState } from '../src/game/types';
import { reckon } from '../src/reckoning';
import { relicTray } from '../src/relictray';
import { asOrdinary, stone } from './helpers';

function setup(id: EngravingId, occupied: number[] = [0, 2], pos = 1): GameState {
  const state = grantEngraving(setTarget(asOrdinary(createRun(14, { challenges: false, keepsakes: false })), 99999), pos, id);
  state.auspices = [];
  state.hand = state.hand.map(s => stone({ id: s.id }));
  for (const at of occupied) state.board[at] = stone({ id: 'p' + at });
  return state;
}

function values(state: GameState, positions = [0, 1, 2]) {
  return positions.map(p => state.board[p]?.baseValue);
}

it('previews the actual Forge transfers and scores the old values, including on a Double with Echo', () => {
  const state = grantEngraving(setup('forge', [0,2,9,17]), 1, 'echo');
  const preview = previewPlace(state, 0, 1)!;
  const result = placeStone(state, 0, 1);
  expect(result.score).toEqual(preview);
  expect(preview.mills).toHaveLength(2);
  expect(preview.forge?.map(g => g.amount).sort((a,b) => a-b)).toEqual([-9,-9,-9,-9,36]);
  expect(values(result.state, [0,1,2,9,17])).toEqual([1,46,1,1,1]);
  expect(values(state)).toEqual([10,undefined,10]);
  expect(result.snapshot?.board[1]?.baseValue).toBe(10);
});

it('shares an odd donation across Forges and never drains either anvil', () => {
  const state = grantEngraving(setup('forge'), 0, 'forge');
  expect(values(placeStone(state,0,1).state)).toEqual([15,14,1]);
});

it('uses depleted donors for Eclipse and Furnace, without duplicating their old bases', () => {
  const state = setup('forge');
  state.hand[0].intrinsic = 'eclipse';
  const eclipse = placeStone(state,0,1);
  expect(eclipse.state.board[1]?.baseValue).toBe(30);
  expect(eclipse.state.ashes.map(s => s.baseValue)).toEqual([1,1]);
  const fire = setup('forge');
  fire.relics = ['furnace'];
  fire.board[0]!.intrinsic = 'ember';
  const result = placeStone(fire,0,1);
  expect(result.score!.rubyGains.reduce((n,g) => n + g.amount,0)).toBe(1);
});

it('rings once for each disconnected standing mill, even on a reformed line', () => {
  const state = setup('bell',[0,2,4,5,6,8,9,10]);
  state.completedMills = [2,4];
  state.reflectionAwarded = true;
  state.scoredLines = [0,2,4];
  const score = previewPlace(state,0,1)!;
  expect(score.resonance.map(a => [a.millId,a.points,a.bell])).toEqual([[2,score.mills[0].total,true],[4,score.mills[0].total,true]]);
  expect(score.points).toBe(3*score.mills[0].total);
});

it('credits retention only on the connected mill when a Bell also reaches a distant mill', () => {
  const state = setup('bell', [0, 2, 6, 7, 8, 9, 10]);
  state.completedMills = [3, 4];
  state.relics = ['perpetuity'];
  const played = placeStone(state, 0, 1);
  const pulses = reckon(played).filter(beat => beat.kind === 'resonance');
  expect(pulses.map(beat => [beat.millId, beat.relics])).toEqual([[3, ['perpetuity']], [4, []]]);
});

it('retains only the strongest pulse at a connected mill', () => {
  const state = setup('bell',[0,2,6,7]);
  state.completedMills = [3];
  state.relics = ['perpetuity'];
  const score = previewPlace(state,0,1)!;
  expect(score.resonance).toHaveLength(1);
  expect(score.resonance[0].points).toBeGreaterThan(score.mills[0].total);
});

it('allows one free Spring return, blocks immediate replay and respects hand overflow', () => {
  const result = placeStone(setup('spring'),0,1);
  expect(springTargets(result.state)).toEqual([0,1,2]);
  expect(relicTray(result.state,null,null)?.choices).toHaveLength(3);
  const next = springStone(result.state,0).state;
  expect(next.actions).toBe(result.state.actions);
  expect(next.completedMills).toEqual([]);
  expect(springStone(next,2).ok).toBe(false);
  expect(placementTargets(next,4)).not.toContain(0);
  expect(previewPlace(next,4,0)).toBeNull();
  expect(placeStone(next,4,0).ok).toBe(false);
  const played = placeStone(next,0,5).state;
  expect(played.hand).toHaveLength(4);
  expect(placementTargets(played,3)).toContain(0);
});

it('moves through Crossroads in both directions and honors closed and dormant points', () => {
  const state = setup('crossroads',[20]);
  expect(moveTargets(state,20)).toContain(1);
  const arrived = moveStone(state,20,1);
  expect(arrived.score).toEqual(previewMove(state,20,1));
  expect(moveStone(arrived.state,1,23).ok).toBe(true);
  for (const patch of [{dormant:[1]},{sealed:[1]},{bound:[20]}]) {
    const quiet = editMeasure(state,m => ({...m,...patch}));
    expect(moveTargets(quiet,20)).not.toContain(1);
    expect(moveStone(quiet,20,1).ok).toBe(false);
  }
});

it('swaps at a distance for free, scores and waits for an ordinary action', () => {
  const state = setup('reversal',[0,1,2,20]);
  state.board[1]!.color = 'blue';
  const tray = relicTray(state,{kind:'reverse',from:1},null);
  expect(tray?.choices.find(c => c.arg === 'swap:1:20')?.note).toBe('+30');
  const result = reverseStones(state,1,20);
  expect(result.score?.points).toBe(30);
  expect(result.state.actions).toBe(state.actions);
  expect(result.state.board[20]?.color).toBe('blue');
  expect(reversalSteps(result.state)).toEqual([]);
  expect(reverseStones(result.state,1,20).ok).toBe(false);
  expect(reversalSteps(placeStone(result.state,0,10).state).length).toBeGreaterThan(0);
});

it('copies before scoring, never transfers a borrowed value and restores the original on exit', () => {
  const state = grantEngraving(setup('doppelganger',[0,2,20]),0,'forge');
  state.board[20] = stone({id:'model',baseValue:82,intrinsic:'stone',type:'sapphire'});
  state.hand[0].color = 'blue';
  const ready = chooseCopy(state,20);
  const copied = placeStone(ready,0,1);
  expect(copied.score).toEqual(previewPlace(ready,0,1));
  expect(copied.state.board[1]).toMatchObject({id:state.hand[0].id,color:'red',type:'sapphire',baseValue:82});
  expect(values(copied.state)).toEqual([19,82,1]);
  expect(moveStone(copied.state,1,9).state.board[9]).toEqual(state.hand[0]);
  const bank = setTarget(copied.state,0);
  expect(allStones(bank).find(s => s.id === state.hand[0].id)).toEqual(state.hand[0]);
});

it('suppresses active cuts and transfers under The Unwritten', () => {
  for (const id of ['crossroads','reversal','spring','forge','doppelganger'] as const) {
    const state = editMeasure(setup(id,[0,2,20]), m => ({...m,omens:['unwritten']}));
    const result = placeStone(state,0,1);
    expect(result.score?.forge).toBeUndefined();
    expect(springTargets(result.state)).toEqual([]);
    expect(reversalSteps(result.state)).toEqual([]);
    expect(moveTargets(result.state,1)).not.toContain(23);
    expect(chooseCopy(state,20)).toBe(state);
  }
});

it('Anchor reserves its stone for the next hand', () => {
  const state = setup('anchor',[1]);
  const shop = setTarget(state,0);
  expect(leaveShop(shop).hand.some(s => s.id === 'p1')).toBe(true);
});

it('keeps retired marks out of shops and offers protection against Omens or removal', () => {
  const state = setup('royal');
  const offers = () => inventoryReport(state).pools.engraving.map(o => o.id);
  expect(offers()).not.toContain('sanctuary');
  expect(inventoryReport({ ...state, challenge: { ...state.challenge, enabled: true } }).pools.engraving.map(o => o.id)).toContain('sanctuary');
  state.hand[0].intrinsic = 'ember';
  expect(offers()).toContain('sanctuary');
  expect(offers().sort()).toEqual([...ENGRAVING_IDS].sort());
  for (const id of ['lens','crucible','foundation','conductor','convergence','chromatic-seal']) expect(ENGRAVING_IDS).not.toContain(id);
});

it('respects the Waning Moon and Insulation when ringing a Bell', () => {
  const state = setup('bell',[0,2,4,5,6]);
  state.completedMills = [2];
  const waning = editMeasure(state,m => ({...m,omens:['waning']}));
  const score = previewPlace(waning,0,1)!;
  expect(score.resonance[0]).toMatchObject({retention:50,points:Math.floor(score.mills[0].total / 2)});
  expect(previewPlace(editMeasure(state,m => ({...m,insulated:[1]})),0,1)?.resonance).toEqual([]);
});

it('Infusion grows all three partners on a Restoration and Discovery pays only on new lines', () => {
  const state = grantEngraving(setup('infusion'),1,'discovery');
  state.firstMillScored = true;
  const fresh = previewPlace(state,0,1)!;
  expect(fresh.money).toContainEqual(expect.objectContaining({source:'Discovery', amount:2}));
  state.scoredLines = [0];
  const repeat = placeStone(state,0,1);
  expect(repeat.score?.money).toEqual([]);
  expect(values(repeat.state)).toEqual([17,17,17]);
});

it('Empowered rewards a Double and Royal triples a forged stone at 60', () => {
  const state = setup('empowered',[0,2,9,17]);
  expect(previewPlace(state,0,1)?.mills.map(m => m.parts.find(p => p.position === 1)?.amount)).toEqual([100, undefined]);
  const royal = setup('royal');
  royal.hand[0].baseValue = 60;
  expect(previewPlace(royal,0,1)?.points).toBe(200);
});

it('a copy can tie The Prodigy on entry and releases that tie on exit', () => {
  const state = setup('doppelganger',[0,2]);
  state.board[0]!.baseValue = 60;
  state.relics = ['the-prodigy'];
  const preview = previewPlace(chooseCopy(state,0),0,1)!;
  expect(preview.mills[0].parts.map(p => p.amount)).toEqual([60,60,10]);
  expect(preview.relics).not.toContain('the-prodigy');
});

it('keeps the Workshop reservation ahead of the Anchor and respects the Living Board', () => {
  const state = setup('anchor',[0,1,2]);
  state.completedMills = [0];
  state.relics = ['the-living-board'];
  const shop = setTarget(state,0);
  const next = leaveShop({...shop, reserved:[shop.bag[0].id]});
  expect(next.hand[0].id).toBe(shop.bag[0].id);
  expect(next.board[1]?.id).toBe('p1');
  expect(allStones(next).filter(s => s.id === 'p1')).toHaveLength(1);
});

it('treats a free Reversal as a swap without inventing a Trickster trigger', () => {
  const state = setup('reversal',[0,1,2,20]);
  state.board[1]!.color = 'blue';
  state.relics = ['sleight-of-hand','understudy'];
  const result = reverseStones(state,1,20);
  expect(result.score?.points).toBe(30);
  expect(result.state.actions).toBe(state.actions);
  expect(result.state.memory.tenure[1]).toBe(1);
  expect(result.state.memory.tenure[20]).toBe(1);
});

it('never offers to carry a mill that only a borrowed color kept standing', () => {
  const state = setup('doppelganger',[0,2]);
  state.hand[0].color = 'blue';
  state.relics = ['the-living-board'];
  const result = placeStone(chooseCopy(state,0),0,1);
  expect(result.state.completedMills).toContain(0);
  expect(setTarget(result.state,0).living?.options ?? []).toEqual([]);
});

it('restores the true color after transmuting a borrowed face', () => {
  const state = setup('doppelganger');
  state.hand[0].color = 'blue';
  const copied = placeStone(chooseCopy(state,0),0,1).state;
  copied.relics = ['the-great-transmutation'];
  copied.memory.transmute = [{ millId:4, color:'green', targets:[1] }];
  const turned = transmuteStone(copied,0,1);
  expect(turned.state.board[1]?.color).toBe('green');
  expect(allStones(setTarget(turned.state,0)).find(s => s.id === state.hand[0].id)?.color).toBe('blue');
});

it('awards permanent prismatic color to the original under a borrowed face', () => {
  const state = setup('doppelganger');
  state.hand[0].baseValue = 1;
  const copied = placeStone(chooseCopy(state,0),0,1).state;
  const crowned = grantRelic(copied,'the-colorless-crown');
  expect(crowned.board[1]?.color).toBe('red');
  expect(allStones(setTarget(crowned,0)).find(s => s.id === state.hand[0].id)?.color).toBe('prismatic');
});

it('offers a Spring return when transmutation completes the mill', () => {
  const state = setup('spring',[0,1,2]);
  state.board[1]!.color = 'blue';
  state.relics = ['the-great-transmutation'];
  state.memory.transmute = [{ millId:4, color:'red', targets:[1] }];
  expect(springTargets(transmuteStone(state,0,1).state)).toEqual([0,1,2]);
});

it('divides the shared donor of two intersecting Forges exactly once', () => {
  const state = grantEngraving(setup('forge',[0,2,9,17],0),9,'forge');
  const result = placeStone(state,0,1);
  expect(values(result.state,[0,1,2,9,17])).toEqual([24,1,1,23,1]);
  expect(result.score?.forge?.reduce((sum,g) => sum + g.amount,0)).toBe(0);
});

it('shares a single free swap across all Reversals and keeps a Spring block through it', () => {
  const state = grantEngraving(grantEngraving(setup('spring',[0,2,20]),1,'reversal'),20,'reversal');
  const returned = springStone(placeStone(state,0,1).state,0).state;
  const swapped = reverseStones(returned,1,20);
  expect(swapped.ok).toBe(true);
  expect(reversalSteps(swapped.state)).toEqual([]);
  expect(placementTargets(swapped.state,4)).not.toContain(0);
  expect(swapped.state.hand).toHaveLength(5);
});

it('does not spend Painted Span when Bell beats its only pulse', () => {
  const state = setup('bell',[0,2,6,7]);
  state.completedMills = [3];
  state.relics = ['chromatic-bridge'];
  const score = previewPlace(state,0,1)!;
  expect(score.resonance[0].bell).toBe(true);
  expect(score.relics).not.toContain('chromatic-bridge');
});

it('protects only the Sanctuary occupant from stone Omens, including its Prism', () => {
  const state = setup('sanctuary');
  state.hand[0] = stone({id:'protected', color:'blue', baseValue:40, intrinsic:'void', type:'prism', enhancements:['onyx']});
  state.board[0] = stone({id:'other', baseValue:60, type:'onyx'});
  const live = editMeasure(state,m => ({...m,omens:['black-sun','alchemists-folly','eclipse']}));
  const score = previewPlace(live,0,1)!;
  expect(score.mills[0].parts.map(p => p.amount)).toEqual([10,360,10]);
  expect(placeStone(live,0,1).score).toEqual(score);
  for (const off of [
    editMeasure(live,m => ({...m,omens:[...m.omens,'unwritten']})),
    editMeasure(live,m => ({...m,dormant:[1]})),
  ]) expect(previewPlace(off,0,1)?.mills).toHaveLength(0);
});

it('lets a protected Trickster swap under Black Sun and loses that protection on departure', () => {
  const state = setup('sanctuary',[0,1]);
  state.board[1]!.intrinsic = 'trickster';
  const live = editMeasure(state,m => ({...m,omens:['black-sun']}));
  expect(moveTargets(live,1)).toContain(0);
  expect(moveTargets(moveStone(live,1,0).state,0)).not.toContain(1);
});

it('rewards developing Quartz in a Double and growing a multi-inscribed stone', () => {
  const state = setup('spring',[0,2,9,17]);
  state.hand[0] = stone({id:'gem',baseValue:30,type:'quartz',enhancements:['ruby'],intrinsic:'ruby'});
  const result = placeStone(state,0,1);
  expect(result.score?.mills.map(m => m.parts.find(p => p.position === 1)?.amount)).toEqual([90, undefined]);
  expect(result.state.board[1]?.baseValue).toBe(50);
});

it('doubles Opal only with two distinct partner inscriptions', () => {
  const state = setup('spring');
  state.hand[0].type = 'opal';
  state.board[0]!.type = state.board[2]!.type = 'golden';
  const amount = () => previewPlace(state,0,1)?.mills[0].parts.find(p => p.position === 1)?.amount;
  expect(amount()).toBe(40);
  state.board[2]!.type = 'sapphire';
  expect(amount()).toBe(120);
});

it('offers only the thirteen selected cuts at $3 each', () => {
  expect([...ENGRAVING_IDS].sort()).toEqual([
    'bell', 'crossroads', 'echo', 'forge', 'looking-glass', 'orchard', 'palimpsest',
    'prismatic', 'pyre', 'sanctuary', 'spring', 'whirlpool', 'wormhole',
  ]);
  for (const id of ENGRAVING_IDS) expect(ENGRAVING_DEFS[id].price).toBe(3);
});

it('does not let Sanctuary override an Omen that stops movement everywhere', () => {
  const state = setup('sanctuary',[0,1]);
  state.board[1]!.intrinsic = 'trickster';
  const live = editMeasure(state,m => ({...m,omens:['fixed-form']}));
  expect(moveTargets(live,1)).toEqual([]);
});

it('allows a stacked Royal Double to beat 100,000 before Unstable shatters', () => {
  const state = setup('royal',[0,2,9,17]);
  state.relics = ['twin-crown','empty-throne'];
  state.hand[0] = stone({id:'royal-crown',baseValue:60,intrinsic:'crown',type:'crown',enhancements:['unstable']});
  const preview = previewPlace(state,0,1)!;
  // Royal ×3, Sovereign ×4 and Unstable ×7 multiply the center stone.
  // Crown ×2, Twin Crown ×4 and Empty Throne ×3 multiply both lines.
  const line = (60 * 3 * 4 * 7 + 20 + 55) * 2 * 4 * 3;
  // Astrolabe adds 20 before the second line’s whole-mill multipliers.
  const second = (20 + 55 + 20) * 2 * 4 * 3;
  expect(preview.mills.map(m => m.total)).toEqual([line, second]);
  expect(preview.points).toBe(line + second);
  const played = placeStone(state,0,1);
  expect(played.score).toEqual(preview);
  expect(played.score?.shattered).toContain('royal-crown');
});


it('charges exactly $3 for every active engraving, including both ends of Wormhole', () => {
  const shop = setTarget(createRun(78), 0);
  for (const id of ENGRAVING_IDS) {
    const state = { ...shop, money: 3, shop: { ...shop.shop!, engravings: [{ id, sold: false }] } };
    const pair = id === 'wormhole' ? 4 : undefined;
    expect(buyEngraving({ ...state, money: 2 }, 0, 0, pair).ok).toBe(false);
    const bought = buyEngraving(state, 0, 0, pair);
    expect(bought.ok).toBe(true);
    expect(bought.state.money).toBe(0);
    expect(bought.state.engravings[0]).toEqual([id]);
    if (pair != null) expect(bought.state.engravings[pair]).toEqual([id]);
  }
});

it('triples the wild stone on all three plays with The Prism Cut and The Echo', () => {
  const state = grantEngraving(setup('prismatic'), 1, 'echo');
  state.hand[0].color = 'blue';
  const result = placeStone(state, 0, 1);
  expect(result.score).toEqual(previewPlace(state, 0, 1));
  expect(result.score?.mills[0].parts.map(p => p.amount)).toEqual([10, 30, 30, 30, 10]);
  expect(result.state.board[1]?.color).toBe('blue');
});
