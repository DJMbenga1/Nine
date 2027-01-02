import { describe, expect, it, vi } from 'vitest';
import { loadAttempt, saveAttempt } from '../src/attempt';
import { completeMillIds, boardOf } from '../src/game/board';
import { canOwn, RELIC_DEFS, relicPrice } from '../src/game/defs';
import { tallyOf } from '../src/game/feats';
import {
  allStones, buyRelic, chalkTargets, chooseNature, createRun, drawChalk, forceChallenge, grantRelic, leaveShop, moveStone, placeStone, placeVirtue,
  previewMove, previewPlace, setActions, setTarget, virtueStones, virtueTargets, type VirtuePick,
} from '../src/game/game';
import { geodeNature, ROD_GIFTS, rodNature, WONDERS } from '../src/game/intrinsic';
import { VIRTUE_RELICS } from '../src/game/relics';
import type { ActionResult, GameState, RelicId } from '../src/game/types';
import { FINDS, findsIn, openedBy, STARTING_POOL } from '../src/game/unlocks';
import { createPlaylog } from '../src/playlog';
import { geodeReward, reckon, totalOf } from '../src/reckoning';
import { thirtyMarks } from '../src/relictray';
import { naturePickMarkup } from '../src/view';
import { asOrdinary, stone } from './helpers';

const bridge = [6,7,0,22,23,16];
const exchange = [0,1,2,8,10];
function table(points: number[], ...relics: RelicId[]) {
  const g = asOrdinary(createRun(32, { challenges:false, keepsakes:false }));
  g.relics = relics;
  g.auspices = [];
  g.hand = [0,1,2].map(i=>stone({id:'h'+i}));
  g.bag = [0,1,2].map(i=>stone({id:'r'+i}));
  for (const i of points) g.board[i] = stone({id:'b'+i});
  g.completedMills = completeMillIds(g.board,g.engravings,boardOf('classic'));
  g.scoredLines = g.completedMills.slice();
  return setTarget(g,1_000_000);
}

function check(g: GameState, action: ActionResult) {
  expect(action.ok).toBe(true);
  expect(totalOf(reckon(action))).toBe(BigInt(action.score?.exact ?? 0));
  expect(allStones(action.state).map(s=>s.id).sort()).toEqual(allStones(g).map(s=>s.id).sort());
  return action.state;
}

describe('placements on the rings and spokes', () => {
  it('saves one free placement per ring, usable at zero actions and only on that ring', () => {
    const g = setActions(table([0,1], 'carpenters-square'),1);
    const a = placeStone(g,0,2).state;
    expect(a.actions).toBe(0);
    expect(a.phase).toBe('playing');
    expect(placeStone(a,0,8).ok).toBe(false);
    const b = placeStone(a,0,3);
    expect(b.ok).toBe(true);
    expect(b.state.actions).toBe(0);
    expect(b.state.memory.squareFree).toEqual([]);
    const two = placeStone(table([0,1,3,8,9],'carpenters-square'),0,2).state;
    const next = placeStone(two,0,10).state;
    expect(next.memory.squareFree).toEqual([0,1]);
    const corner = placeStone(next,0,4).state;
    expect(corner.memory.squareFree).toEqual([1]);
    expect(tallyOf(corner).corner).toBe(1);
    expect(corner.actions).toBe(next.actions);
  });

  it('leaves the free placement to Chalk when the hand and the bag are empty', () => {
    const last = (...relics: RelicId[]) => {
      const g = { ...setActions(table([0,1,3],'carpenters-square',...relics),1), bag: [] };
      return { ...g, hand: g.hand.slice(0,1) };
    };
    expect(placeStone(last(),0,2)).toMatchObject({ outcome:'lose', state:{ phase:'defeat' } });
    const open = placeStone(last('chalk'),0,2).state;
    expect(open).toMatchObject({ phase:'playing', actions:0, hand:[] });
    expect(chalkTargets(open)).toEqual([4,5,6,7]);
    // Chalk is its only action, and the Measure ends with it.
    expect(drawChalk(open,6)).toMatchObject({ outcome:'lose', state:{ phase:'defeat' } });
    const near = placeStone(setTarget(last('chalk'),open.score+1),0,2).state;
    expect(drawChalk(near,4)).toMatchObject({ outcome:'win', state:{ phase:'shop' } });
    // On a ring without a free placement there is nothing left to draw on.
    const away = last('chalk');
    away.board[0] = null;
    expect(placeStone(away,0,2)).toMatchObject({ outcome:'lose', state:{ phase:'defeat' } });
  });

  it('recognizes a seven-stone ring before the Tessera is owned, then restores its color at banking', () => {
    const start = table([0,1,2,3,4,5]);
    const g = placeStone(start,0,6).state;
    expect(tallyOf(g).seven).toBe(1);
    const pick = { relic:'last-tessera',stoneId:'h1' } as const;
    g.hand[1].color='blue';
    expect(virtueTargets(g,pick)).toEqual([]);
    g.relics.push('last-tessera');
    expect(virtueTargets(g,pick)).toEqual([7]);
    expect(placeVirtue(g,pick,8).ok).toBe(false);
    const action = placeVirtue(g,pick,7);
    const next = check(g,action);
    expect(action.score?.achievements.some(a=>a.id==='perfect-ring')).toBe(true);
    expect(next.board[7]?.color).toBe('red');
    expect(virtueStones(next,pick.relic)).toEqual([]);
    expect(setTarget(next,0).bag.find(s=>s.id==='h1')?.color).toBe('blue');
  });

  it('takes only the chosen bag stone for a Bridge, keeping the hand and paying one action', () => {
    const g = table(bridge, 'trestle');
    g.bag[1].color='green';
    const pick = {relic:'trestle',stoneId:'r2'} as const;
    expect(virtueTargets(g,pick)).toEqual([15]);
    expect(virtueTargets(g,{...pick,stoneId:'r1'})).toEqual([]);
    expect(placeVirtue(g,{...pick,stoneId:'h0'},15).ok).toBe(false);
    const action=placeVirtue(g,pick,15);
    const next=check(g,action);
    expect(action.score?.mills[0].formation).toBe('bridge');
    expect(next.hand).toEqual(g.hand);
    expect(next.bag).toEqual(g.bag.slice(0,2));
    expect(next.actions).toBe(g.actions-1);
    expect(virtueStones(next,pick.relic)).toEqual([]);
  });
});

describe('Exchange, Moonstone and Crown', () => {
  it('replays a consecutive Exchange through quiet turns without teaching the formation twice', () => {
    const g=table([...exchange,16,18],'weavers-shuttle');
    const first=moveStone(g,1,9);
    expect(first.score?.shuttle).toBeUndefined();
    expect(first.score?.mills[0].flats).toContainEqual(expect.objectContaining({relic:'weavers-shuttle',amount:60}));
    const quiet=placeStone(first.state,0,5).state;
    expect(quiet.memory.lastExchange).toBe(true);
    const again=moveStone(quiet,9,17);
    expect(again.score).toEqual(previewMove(quiet,9,17));
    const next=check(quiet,again);
    expect(again.score?.shuttle).toHaveLength(1);
    const repeat = again.score!.shuttle![0];
    expect(repeat.formation).toBe('exchange');
    expect(repeat.flats).toContainEqual(expect.objectContaining({relic:'weavers-shuttle',amount:60}));
    expect(next.roundFormationCounts.exchange).toBe(2);
    expect(tallyOf(next).exchangeChain).toBe(2);
    expect(leaveShop(setTarget(next,0)).memory.lastExchange).toBeFalsy();
  });

  it('respects the two Omen replay bans and clears the streak on a different scoring action', () => {
    const g=table(exchange,'weavers-shuttle');
    g.memory.lastExchange=true;
    for (const omen of ['broken-serpent','extinguished'] as const) {
      const challenged={...g,challenge:forceChallenge(g,{omens:[omen]}).challenge};
      const action=moveStone(challenged,1,9);
      expect(action.score?.mills[0].formation).toBe('exchange');
      expect(action.score?.shuttle).toBeUndefined();
    }
    const other=table([0,1],'weavers-shuttle');
    other.memory.lastExchange=true;
    expect(placeStone(other,0,2).state.memory.lastExchange).toBe(false);
  });

  it('says on the Shuttle’s medal when an Omen stops the replay', () => {
    const g=table(exchange,'weavers-shuttle');
    const note=(s:GameState)=>thirtyMarks(s)['weavers-shuttle'];
    expect(note(g)).toEqual({note:'Score an Exchange to begin.'});
    expect(note(moveStone(g,1,9).state)?.state).toBe('ready');
    for (const omen of ['broken-serpent','extinguished','dissonance'] as const) {
      const challenged={...g,challenge:forceChallenge(g,{omens:[omen]}).challenge};
      expect(note(moveStone(challenged,1,9).state)).toEqual({state:'spent',note:'The Omen stops the replay. Each Exchange still gains +60.'});
    }
    const still={...g,challenge:forceChallenge(g,{omens:['unchanging']}).challenge};
    expect(note(still)).toEqual({state:'spent',note:'The Omen prevents movement this Measure.'});
  });

  it('restores a full tide on an Exchange, one charge otherwise and nothing for half a tide', () => {
    for (const [slide,charge,want] of [[true,2,2],[false,2,1],[false,1,0]] as const) {
      const g=table(slide?exchange:[0,1],'tide-clock');
      g.board[1]!.intrinsic='moonstone';
      g.memory.moon={ b1:charge };
      const result=slide?moveStone(g,1,9):placeStone(g,0,2);
      const next=check(g,result);
      expect(next.memory.moon?.b1 ?? 0).toBe(want);
      expect(tallyOf(next).tides).toBe(Number(charge===2));
    }
  });

  it('grows all seven on a Bridge once, even with two Crowns, and only the shared Crown on a Linked Mill', () => {
    for (const full of [true,false]) {
      const g=table(full?bridge:[0,1,2,3],'regents-seal');
      const shared = full?7:2;
      g.board[shared]!.intrinsic='crown';
      if (full) g.board[23]!.intrinsic='crown';
      const pos=full?15:4;
      const result=placeStone(g,0,pos);
      expect(result.score).toEqual(previewPlace(g,0,pos));
      const next=check(g,result);
      expect(tallyOf(next).crowns).toBe(1);
      next.board.forEach((stone,i)=>{ if (stone) expect(stone.baseValue).toBe(full||i===shared?20:10); });
    }
    const g=table([0,1],'regents-seal');
    g.board[0]!.intrinsic='crown';
    expect(placeStone(g,0,2).state.board[0]?.baseValue).toBe(10);
  });
});

describe('Geodes', () => {
  it('names the actual pair before payment and grants just one stone gift', () => {
    const shop=setTarget(table([]),0);
    shop.pendingNatures=[];
    shop.money=50;
    shop.shop!.relics[0]={id:'divining-rod',sold:false};
    const chosen=shop.bag[0];
    const nature=rodNature(shop.seed);
    const gift=ROD_GIFTS[nature]!;
    const html=naturePickMarkup({seed:shop.seed,eligible:[chosen],relics:[],
      picking:{kind:'nature',nature:'geode',count:1,relic:'divining-rod',selected:[chosen.id],purchase:{offer:0,bonus:false}}});
    expect(html).toContain(RELIC_DEFS[gift].name);
    expect(html).toContain('+20 base');
    const next=chooseNature(buyRelic(shop,0).state,[chosen.id]);
    expect(next.bag[0]).toMatchObject({intrinsic:nature,baseValue:chosen.baseValue+20});
    expect(next.bag.slice(1)).toEqual(shop.bag.slice(1));
    expect(next.money).toBe(50-relicPrice('divining-rod'));
    expect(next.relics).toEqual(['divining-rod',gift]);
    expect(next.pendingNatures).toEqual([]);
    expect(tallyOf(next).openedGeodes).toBe(1);
  });

  it('matches every natural opening, including the Hammer, without an extra transformation', () => {
    const seen = new Set<string>();
    for (let seed=0;seed<250 && seen.size<8;seed++) {
      const nature=geodeNature(seed,'b0');
      if (seen.has(nature)) continue;
      seen.add(nature);
      const gift=ROD_GIFTS[nature]!;
      expect(RELIC_DEFS[gift].natureGift).toBe(nature);
      const g=table([0,1],'divining-rod');
      g.seed=seed;
      g.board[0]!.intrinsic='geode';
      if(seed%2) g.relics.push('the-assayers-hammer');
      else g.board[0]!.cracks=2;
      const result=placeStone(g,0,2);
      const next=check(g,result);
      expect(result.geodes?.[0]).toMatchObject({gift,nature});
      expect(next.board[0]?.baseValue).toBe(seed%2?50:30);
      expect(next.relics).toEqual([...g.relics,gift]);
      expect(next.board[1]?.intrinsic).toBeUndefined();
      expect(tallyOf(next).openedGeodes).toBe(1);
      if (!canOwn([gift],gift)) {
        const duplicate=placeStone({...g,relics:[...g.relics,gift]},0,2);
        expect(geodeReward(duplicate.geodes![0])).toContain('$'+relicPrice(gift));
        const twice=duplicate.state;
        expect(twice.relics).toEqual(next.relics);
        expect(twice.money).toBe(next.money+relicPrice(gift));
      }
    }
    expect(seen.size).toBe(8);
  });
});

describe('the natural histories', () => {
  it('lets Pico place from either zone at zero actions, once each with The Bestiary', () => {
    const g=table([0,1,4,5],'picos-chameleon','the-bestiary','ovids-metamorphoses');
    Object.assign(g.bag[1],{intrinsic:'crown',chimera:true,color:'green',baseValue:25,type:'sapphire'});
    Object.assign(g.hand[0],{intrinsic:'chimera',color:'blue'});
    const pick: VirtuePick={relic:'picos-chameleon',stoneId:'r1',nature:'ruby',color:'red'};
    expect(WONDERS).toHaveLength(12);
    for (const nature of WONDERS) expect(virtueTargets(g,{...pick,nature})).toContain(2);
    expect(virtueTargets(g,{...pick,nature:'geode'})).toEqual([]);
    const zero=setActions(g,0);
    expect(zero.phase).toBe('playing');
    const first=placeVirtue(zero,pick,2);
    const next=check(zero,first);
    expect(next.actions).toBe(0);
    expect(next.phase).toBe('playing');
    expect(next.hand).toEqual(g.hand);
    expect(next.board[2]).toMatchObject({color:'red',intrinsic:'ruby',type:'sapphire',chimera:true});
    expect(next.board[2]!.baseValue).toBeGreaterThanOrEqual(25);
    expect(next.relicGrowth?.['ovids-metamorphoses']).toBe(25);
    expect(placeVirtue(next,pick,6).ok).toBe(false);
    const second=placeVirtue(next,{...pick,stoneId:'h0',nature:'gold'},6);
    expect(second.ok).toBe(true);
    expect(second.score?.mills[0].flats).toContainEqual(expect.objectContaining({relic:'ovids-metamorphoses',amount:25}));
    expect(second.state.relicGrowth?.['ovids-metamorphoses']).toBe(50);
    expect(virtueStones(second.state,pick.relic)).toEqual([]);
    const bank=setTarget({...next,actions:2},0);
    expect(bank.bag.find(s=>s.id==='r1')).toMatchObject({intrinsic:'chimera',color:'green',type:'sapphire'});
  });

  it('records distinct scoring natures before buying Ovid, counting each only once across identities', () => {
    const g=table([0,1],'the-first-stone');
    Object.assign(g.board[0]!,{intrinsic:'gold',chimera:true});
    Object.assign(g.board[1]!,{intrinsic:'gold',chimera:true});
    g.virtues={faces:{b0:['ruby','moonstone']}};
    const first=placeStone(g,0,2).state;
    expect(tallyOf(first)).toMatchObject({faces:3,oneChimera:3});
    const held=grantRelic(setTarget(first,0),'ovids-metamorphoses');
    expect(held.relicGrowth?.['ovids-metamorphoses']).toBe(75);
    const later=table([0,1],'the-first-stone','ovids-metamorphoses');
    later.relicGrowth=held.relicGrowth;
    later.virtues=held.virtues;
    const result=placeStone(later,0,2);
    check(later,result);
    for (const mill of [...result.score!.mills,...result.score!.firstStone!]) {
      expect(mill.flats).toContainEqual(expect.objectContaining({relic:'ovids-metamorphoses',amount:75}));
    }
  });

  it('limits a single Pico to one use even with another Chimera waiting, and caps each Ovid at twelve faces', () => {
    const g=table([0,1],'picos-chameleon');
    g.hand[0].intrinsic=g.hand[1].intrinsic='chimera';
    const next=placeVirtue(g,{relic:'picos-chameleon',stoneId:'h0',color:'red',nature:'gold'},2).state;
    expect(next.memory.picoUsed).toEqual(['h0']);
    expect(virtueStones(next,'picos-chameleon')).toEqual([]);
    const shop=setTarget(next,0);
    shop.virtues={faces:{h0:WONDERS,h1:WONDERS}};
    const held=grantRelic(shop,'ovids-metamorphoses');
    expect(held.relicGrowth?.['ovids-metamorphoses']).toBe(300);
    expect(grantRelic(held,'ovids-metamorphoses').relicGrowth?.['ovids-metamorphoses']).toBe(600);
  });

  it('keeps new memories through a saved game and validates the forms on resume', () => {
    const saved = new Map<string,string>();
    vi.stubGlobal('localStorage',{getItem:(k:string)=>saved.get(k)??null,setItem:(k:string,v:string)=>saved.set(k,v),removeItem:(k:string)=>saved.delete(k)});
    try {
      const g = table([0,1],'carpenters-square','picos-chameleon');
      Object.assign(g.hand[0],{intrinsic:'chimera'});
      const game = placeVirtue(g,{relic:'picos-chameleon',stoneId:'h0',nature:'gold',color:'red'},2).state;
      const save = () => saveAttempt({ game, playlog:createPlaylog(),actionCount:1,chain:0,chainHeld:false,bestChain:0,purchases:1 });
      expect(save()).toBe(true);
      expect(loadAttempt()?.game).toMatchObject({virtues:{faces:{h0:['gold']}},memory:{squareFree:[0],picoUsed:['h0']}});
      game.virtues!.faces!.h0 = ['stone'];
      save();
      expect(loadAttempt()).toBeNull();
    } finally { vi.unstubAllGlobals(); }
  });

  it('places each of the nine behind a distinct, achievable deed', () => {
    expect(VIRTUE_RELICS).toHaveLength(9);
    for (const id of VIRTUE_RELICS) {
      expect(STARTING_POOL.relics).not.toContain(id);
      const {feat,n}=FINDS.find(f=>f.id===id)!;
      function earned(k:number) {
        const g=table([]);
        g.formationCounts.bridge=k;
        const forms=WONDERS.slice(0,k);
        g.virtues={corner:k>0,seven:k>0,tides:k,exchanges:k,crowns:k,geodes:k,faces:{a:forms}};
        return findsIn(g,new Set(),Infinity);
      }
      expect(earned(n-1),feat).not.toContain('relics:'+id);
      expect(earned(n),feat).toContain('relics:'+id);
      const deeds = new Set(earned(n));
      if (['divining-rod','picos-chameleon','ovids-metamorphoses'].includes(id)) {
        expect(openedBy(new Set(),deeds).pool.relics).not.toContain(id);
      }
      expect(openedBy(new Set(['degree-12','degree-15']),deeds).pool.relics).toContain(id);
    }
  });
});
