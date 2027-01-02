import { describe, expect, it, vi } from 'vitest';
import { loadAttempt, saveAttempt } from '../src/attempt';
import { createPlaylog } from '../src/playlog';
import { boardOf, completeMillIds } from '../src/game/board';
import { canOwn, RELIC_DEFS, relicPrice } from '../src/game/defs';
import {
  allStones, chooseCopy, createRun, descend, discardStone, exchangeStone, forceChallenge, grantEngraving, grantRelic, leaveShop, moveStone, placeStone,
  placeVirtue, previewPlace, setActions, setTarget, virtueTargets,
} from '../src/game/game';
import { LION_RELICS } from '../src/game/relics';
import { tallyOf } from '../src/game/feats';
import { FINDS, findsIn, openedBy, STARTING_POOL } from '../src/game/unlocks';
import type { ActionResult, GameState, RelicId } from '../src/game/types';
import { marksKey } from '../src/discardview';
import { reckon, totalOf } from '../src/reckoning';
import { thirtyMarks } from '../src/relictray';
import { asOrdinary, stone } from './helpers';

function board(points: number[], ...relics: RelicId[]) {
  const g = asOrdinary(createRun(39, { challenges: false, keepsakes: false }));
  g.relics = relics;
  g.money = 22;
  g.auspices = [];
  g.hand = [0,1,2,3].map(i => stone({ id: 'h'+i }));
  g.bag = [0,1,2,3].map(i => stone({ id: 'r'+i }));
  for (const pos of points) g.board[pos] = stone({ id: 'b'+pos });
  g.completedMills = completeMillIds(g.board, g.engravings, boardOf('classic'));
  g.scoredLines = g.completedMills.slice();
  return setTarget(setActions(g, 20), 1_000_000);
}
function check(a: ActionResult) {
  expect(a.ok, a.reason).toBe(true);
  expect(totalOf(reckon(a))).toBe(BigInt(a.score!.exact!));
  return a.state;
}

describe('the millwright', () => {
  it('pays for two different junctions and reads the growing axle even several lines away', () => {
    const g = board([0,1,2,3,11,9], 'brass-hinge','millwrights-axle');
    g.board[2]!.intrinsic = 'ruby';
    const forecast = previewPlace(g, 0, 4)!;
    const a = placeStone(g, 0, 4);
    expect(a.score!.exact).toBe(forecast.exact);
    const linked = check(a);
    expect(linked.actions).toBe(g.actions);
    expect(linked.memory.axle).toEqual({ pos:2, id:'b2' });
    expect(a.score!.mills[0].flats).toContainEqual(expect.objectContaining({relic:'millwrights-axle',amount:30}));
    const b = placeStone(linked, 0, 19);
    const next = check(b);
    expect(next.actions).toBe(g.actions);
    expect(b.score!.mills[0].flats).toContainEqual(expect.objectContaining({relic:'millwrights-axle',amount:60}));
    expect(tallyOf(next).junctions).toBe(2);
    const last = check(placeStone(next,0,17));
    expect(last.actions).toBe(g.actions-1);
    expect(tallyOf(last).network).toBe(1);
    expect(findsIn(last,new Set(),999)).toEqual(expect.arrayContaining(['relics:brass-hinge','relics:millwrights-axle','relics:ariadnes-spool']));
  });

  it('draws the medal marks again when only their figures change', () => {
    const axle = board([0,1,2,3,11,9], 'millwrights-axle');
    axle.board[2]!.intrinsic = 'ruby';
    const first = placeStone(axle, 0, 4).state;
    const grown = placeStone(first, 0, 19).state;
    expect([first, grown].map(g => thirtyMarks(g)['millwrights-axle']?.figure)).toEqual(['+60', '+90']);
    expect(marksKey(thirtyMarks(grown))).not.toBe(marksKey(thirtyMarks(first)));

    const hinge = board([0,1,2,3,11,9], 'brass-hinge');
    const once = placeStone(hinge, 0, 4).state;
    const twice = placeStone(once, 0, 19).state;
    const marks = [hinge, once, twice].map(g => thirtyMarks(g));
    expect(marks.map(mark => mark['brass-hinge']?.figure)).toEqual(['2', '1', '0']);
    expect(marks.map(mark => mark['brass-hinge']?.note.slice(0, 1))).toEqual(['2', '1', 'B']);
    expect(new Set(marks.map(marksKey)).size).toBe(3);
  });

  it('keeps a Looking Glass reflection as the axle until it fades', () => {
    const g = board([2,7,11], 'millwrights-axle');
    g.engravings = g.engravings.map((marks, i) => i === 3 ? ['looking-glass'] : marks);
    const linked = check(placeStone(check(placeStone(g, 0, 4)), 0, 19));
    expect(linked.memory).toMatchObject({ junctions: [3], axle: { pos: 3, id: 'glass-3' } });
    expect(thirtyMarks(linked)['millwrights-axle']?.figure).toBe('+30');
    const again = placeStone(check(placeStone(linked, 0, 5)), 0, 6);
    expect(again.score!.mills[0].flats).toContainEqual(expect.objectContaining({ relic: 'millwrights-axle', amount: 30 }));
    const gone = check(moveStone(check(again), 7, 0));
    expect(gone.memory.axle).toBeUndefined();
    expect(thirtyMarks(gone)['millwrights-axle']?.note).toBe('The axle has left its point for this Measure.');
    // Another stone on the opposite point shows another reflection, under the same id.
    const heavy = { ...linked, relics: [...linked.relics, 'the-lodestone' as const], hand: [stone({ id: 'heavy', baseValue: 50 })] };
    const swapped = check(exchangeStone(heavy, 0, 7));
    expect(swapped.board[7]?.id).toBe('heavy');
    expect(swapped.memory.axle).toBeUndefined();
    expect(thirtyMarks(swapped)['millwrights-axle']?.figure).toBe('–');
  });

  it('keeps a reflection in The Silver Divide as the axle, as it keeps the stone itself', () => {
    const played = (...points: number[]) => {
      const shop = { ...createRun(39, { keepsakes: false }), round: 3, phase: 'shop' as const, wager: { round: 3, id: 'mirror' as const } };
      let g: GameState = { ...setTarget(descend(shop).descent!, 1_000_000), actions: 20, relics: ['millwrights-axle'], auspices: [],
        hand: points.map(i => stone({ id: 's'+i })), bag: [] };
      const axles = points.map(pos => {
        const a = placeStone(g, 0, pos);
        g = check(a);
        return a.score!.mills.map(mill => mill.flats.find(flat => flat.relic === 'millwrights-axle')?.amount);
      });
      return { g, axles };
    };
    // The same lines twice: with the stones on the left of the axis, then on the right. The axle is on the left.
    const real = played(2, 8, 15, 21, 9, 22, 1, 0);
    const shown = played(3, 10, 16, 23, 9, 22, 4, 5);
    expect(real.axles.slice(5)).toEqual([[30], [], [30, 30]]);
    expect(shown.axles).toEqual(real.axles);
    expect(real.g.memory.axle).toEqual({ pos: 21, id: 's21' });
    expect(shown.g.memory.axle).toEqual({ pos: 21, id: 'depth-21', reflects: 's23' });
    expect(thirtyMarks(shown.g)).toEqual(thirtyMarks(real.g));
    const gone = check(moveStone(shown.g, 23, 24));
    expect(gone.memory.axle).toBeUndefined();
  });

  it('promises one trigger of the Hinge under The Closed Eye', () => {
    const open = board([0,1,2,3,11,9], 'brass-hinge');
    const g = { ...open, challenge: forceChallenge(open, { omens: ['closed-eye'] }).challenge };
    expect(thirtyMarks(g)['brass-hinge']).toEqual({ figure: '1', note: 'The Omen lets it trigger on one action this Measure, for Linked Mills through a new shared point.' });
    const once = check(placeStone(g, 0, 4));
    const twice = check(placeStone(once, 0, 19));
    expect([once.actions, twice.actions]).toEqual([g.actions, g.actions - 1]);
    expect(thirtyMarks(once)['brass-hinge']).toBeUndefined();
  });

  it('chooses the whole group, skips isolated lines and never grants practice on replays', () => {
    const g = board([0,1,2,3,12,13,14], 'ariadnes-spool');
    const step = placeStone(g,0,4);
    expect(step.spool?.size).toBe(2);
    const saved = check(step);
    const replay = step.spool!.unwind();
    const taken = check(replay);
    expect(replay.score!.spool).toHaveLength(2);
    expect(taken.totalMills).toBe(saved.totalMills);
    expect(taken.progress).toEqual(saved.progress);
    expect(taken.score).toBeGreaterThan(saved.score);
    expect(replay.spool).toBeUndefined();
    expect(placeStone(placeStone(taken,0,11).state,0,19).spool).toBeUndefined();
    expect(placeStone(placeStone(saved,0,11).state,0,19).spool?.size).toBe(3);
    const four = board([0,1,2,3,4,11,19,9], 'ariadnes-spool');
    const twice = placeStone(four,0,17).spool!.unwind();
    expect(twice.score!.spool).toHaveLength(8);
    check(twice);
  });
});

it('the camera uses a matching bag stone opposite a mill, even without actions', () => {
  const g = board([0,1,2,4,5], 'camera-obscura');
  g.bag[1].color = 'blue';
  const pick = {relic:'camera-obscura',stoneId:'r0'} as const;
  expect(virtueTargets(g,pick)).toEqual([6]);
  expect(virtueTargets(g,{...pick,stoneId:'r1'})).toEqual([]);
  const next = check(placeVirtue({...g, actions:0},pick,6));
  expect(next.hand).toEqual(g.hand);
  expect(next.bag).toHaveLength(3);
  expect(next.actions).toBe(0);
  expect(next.formationCounts.reflection).toBe(1);
  expect(virtueTargets(next,{...pick,stoneId:'r2'})).toEqual([]);
});

describe('the two investments', () => {
  it('triples only once, preserves the discount, and pays the Note on a later action only', () => {
    const g = board([0,1,3,11], 'green-lion','green-lion','moneylenders-stone','promissory-note');
    g.hand[0].intrinsic='malachite';
    g.hand[0].baseValue=30;
    const step = placeStone(g,0,2);
    expect(step.investment).toMatchObject({factor:3,price:3});
    expect(check(step).board[2]?.baseValue).toBe(30);
    const paid = step.investment!.invest(['h0'])!;
    const next = check(paid);
    expect(next.board[2]?.baseValue).toBe(90);
    expect(next.money).toBe(19);
    expect(tallyOf(next).malachiteBase).toBe(90);
    expect(paid.score?.rubyGains).toContainEqual(expect.objectContaining({stoneId:'h0',amount:60}));
    const repeat = placeStone(next,0,4);
    const again = check(repeat);
    expect(repeat.investment).toBeUndefined();
    expect(again.actions).toBe(next.actions);
    expect(again.money).toBe(24);
    expect(check(placeStone(again,0,19)).money).toBe(24);
    expect(relicPrice('green-lion')).toBe(10);
    expect(canOwn(['green-lion'],'green-lion')).toBe(false);
  });

  it('earns the unlocks with ordinary investments across Measures', () => {
    const g = board([0,1]);
    g.hand[0].intrinsic='malachite';
    g.hand[0].baseValue=20;
    const first = placeStone(g,0,2).investment!.invest(['h0'])!.state;
    const next = leaveShop(setTarget(first,0));
    expect(next.memory.invested?.length ?? 0).toBe(0);
    const table = board([0,1]);
    table.virtues = next.virtues;
    table.hand[0] = first.board[2]!;
    const restart = placeStone(table,0,2).investment!.invest(['h0'])!.state;
    expect(tallyOf(restart).investments).toBe(1);
    table.round = next.round;
    const second = placeStone(table,0,2).investment!.invest(['h0'])!.state;
    expect(tallyOf(second)).toMatchObject({investments:2,malachiteBase:80});
    expect(findsIn(second,new Set(),999)).toEqual(expect.arrayContaining(['relics:green-lion','relics:promissory-note']));
  });
});

describe('Eurydice', () => {
  it('replays each mill through a fading ghost after direct scoring', () => {
    const g = board([0,1,2,9], 'eurydices-farewell');
    g.board[1] = stone({id:'ghost',spectral:true,ghostActions:1});
    const a = placeStone(g,0,17);
    const after = check(a);
    expect(a.score?.farewell).toHaveLength(2);
    expect(after.board[1]).toBeNull();
    expect(after.totalMills).toBe(1);
    expect(tallyOf(after).ghostMills).toBe(1);
  });
  it('waits for expiry, even on quiet steps and discards', () => {
    const g = board([0,1,2], 'eurydices-farewell','haunted-ground');
    g.board[1]!.intrinsic='phantom';
    const slide=moveStone(g,1,9);
    const early=placeStone(check(slide),0,14);
    expect(early.score?.farewell).toBeUndefined();
    const ready=check(placeStone(check(early),0,16));
    ready.relics.push('equilibrium');
    ready.memory.equilibriumActive = true;
    for (const a of [discardStone(ready,0),placeStone(ready,0,20)]) {
      expect(a.score?.farewell).toHaveLength(1);
      expect(check(a).board[1]).toBeNull();
    }
  });
});

it('values Gold on each activation at the opening balance, including Eternal repeats', () => {
  const g = board([0,1], 'croesus-stater');
  g.board[1]!.intrinsic='eternal';
  g.hand[0].intrinsic='gold';
  for (const money of [3,25]) {
    const step=placeStone({...g,money},0,2);
    const after=check(step);
    expect(step.score?.mills[0].parts.filter(p=>p.gold).map(p=>p.amount)).toEqual(money===3 ? [40,40] : [210,210]);
    expect(tallyOf(after).richGold).toBe(Number(money===25));
    expect(after.money).toBe(money+4);
  }
});

it('The Still Point swaps from hand or bag without scoring, then supports a five-stone formation', () => {
  for (const source of ['hand','bag'] as const) {
    const g=board([0,1,2,3], 'still-point');
    const s=g[source][0];
    s.intrinsic='eternal';
    s.color='blue';
    const pick={relic:'still-point',stoneId:s.id} as const;
    expect(virtueTargets(g,pick)).toEqual([0,1,2]);
    const after=check(placeVirtue(g,pick,2));
    expect(after.board[2]).toMatchObject({color:'red',intrinsic:'eternal'});
    expect(after.hand.some(c=>c.id==='b2')).toBe(true);
    expect(after.score).toBe(0);
    expect(after.actions).toBe(g.actions);
    expect(allStones(after).length).toBe(allStones(g).length);
    expect(virtueTargets(after,pick)).toEqual([]);
    const linked=check(placeStone(after,0,4));
    expect(linked.hand).toHaveLength(g.hand.length);
    expect(tallyOf(linked).largeEternal).toBe(1);
    expect(allStones(setTarget(linked,0)).find(c=>c.id===s.id)?.color).toBe('blue');
  }
});

it('The Still Point ends the choice for a copy with the stone it replaces, or once it has copied', () => {
  const swap = (g: GameState, pos: number) => {
    g.hand[0].intrinsic = 'eternal';
    return check(placeVirtue(g, { relic:'still-point',stoneId:'h0' }, pos));
  };
  const mask = board([0,1,2,20], 'still-point','the-doppelganger');
  const gone = swap(chooseCopy(mask,2), 2);
  expect(gone.memory.copyFrom).toBeUndefined();
  expect(placeStone(gone,0,10).state.board[10]).not.toHaveProperty('borrowed');
  // A model elsewhere still waits for the next stone placed.
  const waits = swap(chooseCopy(mask,20), 2);
  expect(waits.memory.copyFrom).toBe(20);
  expect(placeStone(waits,0,10).state.board[10]).toHaveProperty('borrowed');
  const cut = grantEngraving(board([0,1,2,20], 'still-point'), 2, 'doppelganger');
  cut.board[20]!.baseValue = 70;
  const copied = swap(chooseCopy(cut,20), 2);
  expect(copied.board[2]?.baseValue).toBe(70);
  expect(copied.memory.copyFrom).toBeUndefined();
});

it('ends a lost Measure at once although The Still Point is unused', () => {
  const last = (...relics: RelicId[]) => {
    const g = board([0,1,2], 'still-point', ...relics);
    g.bag[0].intrinsic = 'eternal';
    g.actions = 1;
    return g;
  };
  expect(placeStone(last(),0,20)).toMatchObject({outcome:'lose',state:{phase:'defeat'}});
  const rites = placeStone(last('last-rites'),0,20);
  expect(rites.replayed).toBe(true);
  expect(rites.state.phase).toBe('playing');
  // A swap still helps when the stone it returns can be placed for free.
  const square = last();
  square.memory.squareFree = [2];
  square.hand = [square.hand[0]];
  square.bag = [stone({id:'e',intrinsic:'eternal'})];
  expect(placeStone(square,0,8).state.phase).toBe('playing');
  const pico = last('picos-chameleon');
  pico.board[0]!.intrinsic = 'chimera';
  expect(placeStone(pico,0,20).state.phase).toBe('playing');
  // The swap returns only a stone of a standing mill. A Chimera elsewhere stays on the board.
  pico.board[0]!.intrinsic = 'stone';
  pico.hand[0].intrinsic = 'chimera';
  expect(placeStone(pico,0,20)).toMatchObject({outcome:'lose',state:{phase:'defeat'}});
});

it('retires the axle when its stone returns to the hand', () => {
  const g = board([0,1,2,3], 'millwrights-axle','still-point');
  g.bag[1].intrinsic = 'eternal';
  const linked = check(placeStone(g,0,4));
  expect(linked.memory.axle?.id).toBe('b2');
  const swap = check(placeVirtue(linked,{relic:'still-point',stoneId:'r1'},2));
  expect(swap.memory.axle).toBeUndefined();
  expect(swap.memory.junctions).toEqual([2]);
});

it('resumes a paid axle and rejects duplicate investment Measures', () => {
  const saved = new Map<string,string>();
  vi.stubGlobal('localStorage', {
    getItem: (k:string) => saved.get(k) ?? null, setItem: (k:string,v:string) => saved.set(k,v),
    removeItem: (k:string) => saved.delete(k),
  });
  try {
    const g = board([0,1,2,3], 'green-lion','millwrights-axle');
    g.board[2]!.intrinsic = 'malachite';
    const game = placeStone(g,0,4).investment!.invest(['b2'])!.state;
    const save = () => saveAttempt({game,playlog:createPlaylog(),actionCount:1,chain:0,chainHeld:false,bestChain:0,purchases:1});
    expect(save()).toBe(true);
    expect(loadAttempt()?.game).toMatchObject({
      virtues:{investments:{b2:[1]}}, memory:{axle:{id:'b2',pos:2},junctions:[2],invested:['b2']},
    });
    game.memory.axle = { pos:3, id:'glass-3', reflects:'p7' };
    expect(save()).toBe(true);
    expect(loadAttempt()?.game.memory.axle).toEqual(game.memory.axle);
    game.virtues!.investments!.b2.push(1);
    save();
    expect(loadAttempt()).toBeNull();
  } finally { vi.unstubAllGlobals(); }
});

it('offers nine distinct finds and the five nature gifts', () => {
  const names = Object.values(RELIC_DEFS).map(r=>r.name);
  for (const id of LION_RELICS) {
    expect(names.filter(n=>n===RELIC_DEFS[id].name)).toHaveLength(1);
    expect(STARTING_POOL.relics).not.toContain(id);
    expect(FINDS.filter(f=>f.id===id)).toHaveLength(1);
    expect(openedBy(new Set(),new Set(['relics:'+id])).pool.relics).toContain(id);
    const gift=RELIC_DEFS[id].natureGift;
    if (gift) expect(allStones(grantRelic(board([]),id)).some(s=>s.intrinsic===gift)).toBe(true);
  }
});
