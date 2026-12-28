import { loadAttempt, resumable, saveAttempt } from '../src/attempt';
import { createPlaylog } from '../src/playlog';
import type { GameState } from '../src/game/types';

import { expect, it, vi } from 'vitest';
import { account, discovery, fitsPress, halfKey, HINTS, paidKey, pocket, pressKey, RECEIPTS, tablesFor, type Half } from '../src/game/receipts';
import { ALL_DEPTH_IDS, DEPTH_IDS, descentEnding, depthBoard, DEPTHS, type DepthId } from '../src/game/depths';
import { createRun, leaveShop, setTarget, descend, finishDescent, answerProposition,
  mirrorBoard, turnPlanet, planetTurns, feedFurnace,
  placeStone, moveStone, placementTargets, moveTargets, discardStone, restockShop, allStones, grantRelic, upgradeStone, suppressionOfState } from '../src/game/game';
import { TERMS, type Term } from '../src/game/propositions';
import { restockCost } from '../src/game/workshop';

function shop(round=3,degree=5, seed=147) {
  let g = createRun(seed,{ degree,keepsakes:false });
  while (g.round < round) g = leaveShop(setTarget(g,0));
  return setTarget(g,0);
}

it('offers wagers only after the two numbered Omens at Degree V and up',()=>{
  for (const degree of [0,1,2,3,4]) for (const n of [3,6]) expect(shop(n,degree).wager).toBeUndefined();
  expect(shop(4).wager).toBeUndefined();
  for (const n of [3,6]) {
    const g = shop(n);
    expect(g.wager?.round).toBe(n);
    const copy = JSON.stringify(g);
    const started = descend(g);
    expect(started.descent?.challenge.measure?.omens).toEqual([]);
    const lost = finishDescent(started,true);
    expect(lost.phase).toBe('defeat');
    expect(lost.wager?.loss?.reason).toBe('conceded');
    expect(lost.shop).toBeNull();
    expect(lost.proposition).toBeUndefined();
    expect(lost.challenge.overcome).toEqual(g.challenge.overcome);
    expect(resumable(lost)).toBe(false);
    expect(descend(lost)).toBe(lost);
    expect(leaveShop(lost)).toBe(lost);
    expect(leaveShop(g).round).toBe(n+1);
    expect(finishDescent(started)).toBe(started);
    expect(JSON.stringify(g)).toBe(copy);
    const win = finishDescent({...started,descent:{...started.descent!,phase:'victory'}});
    expect(win.money).toBe(g.money);
    expect(win.treasures).toEqual([g.wager!.id]);
    expect(leaveShop(win).round).toBe(n+1);
  }
});

it.each(DEPTH_IDS)('plays a complete, independent %s table',id=>{
  const n = DEPTH_IDS.indexOf(id)<6?3:6;
  const g = shop(n);
  const parent = {...g,wager:{round:n,id}};
  const original = JSON.stringify(parent);
  let run = descend(parent).descent!;
  const geo = depthBoard(id);
  expect(geo.points.length).toBe([17,27,32,27,26,21,24,23,32,42,36,25][DEPTH_IDS.indexOf(id)]);
  expect(geo.millsAt.every(lines=>lines.length>0)).toBe(true);
  expect(run.actions).toBe(DEPTHS[id].actions);
  expect(run.target).toBe(DEPTHS[id].target);
  for(let i=0;i<30 && run.phase==='playing';i++){
    const places = placementTargets(run,0);
    const from = run.board.findIndex((s,p)=>s && moveTargets(run,p).length>0);
    const result = places.length ? placeStone(run,0,places[0]) : from>=0 ? moveStone(run,from,moveTargets(run,from)[0]) : discardStone(run,0);
    expect(result.ok).toBe(true);
    run=JSON.parse(JSON.stringify(result.state));
  }
  expect(run.phase).not.toBe('playing');
  expect(JSON.stringify(parent)).toBe(original);
});

it.each(Object.keys(TERMS) as Term[])('pays just once for %s and keeps the slip on restock',kind=>{
  let g=grantRelic(shop(1),'hourglass');
  g=upgradeStone(g,g.bag[0].id,'ruby');
  g={...g,proposition:kind==='named'?{kind,wanted:'hourglass'}:{kind}};
  const offered=restockShop(g).state;
  expect(offered.proposition).toEqual(g.proposition);
  const paid = answerProposition(offered,true);
  expect(paid.money).toBe(offered.money+TERMS[kind][1]);
  expect(answerProposition(paid,true)).toBe(paid);
  const before=leaveShop(offered), after=leaveShop(paid);
  if (kind==='time') expect(after.actions).toBe(before.actions-3);
  if (kind==='loan') expect(after.actions).toBe(before.actions-1);
  if (kind==='hand') expect(after.hand.length).toBe(before.hand.length-1);
  if (kind==='research') expect(suppressionOfState(after).instrument).toBe('closed');
  if (kind==='quiet') expect(suppressionOfState(after).resonance).toBe(true);
  if (kind==='collector') expect(allStones(after).length).toBe(11);
  if (kind==='apprentice') expect(allStones(after).some(s=>s.type==='ruby')).toBe(false);
  if (['blind','named','everything'].includes(kind)) expect(after.relics.length).toBe(0);
  const next=setTarget(after,0);
  if (kind==='shelf') expect(restockCost(next.shop)).toBe(2);
  expect(leaveShop(next).challenge.measure?.bargain).toBeUndefined();
});

function plain(g:GameState): GameState {
  const stones = allStones(g).map(s=>({id:s.id,type:'ordinary' as const,baseValue:20,color:'red' as const}));
  return {...g,hand:stones.slice(0,4),bag:stones.slice(4),auspices:[],target:999999,targetExact:'999999'};
}
function table(id:DepthId) {
  const round=ALL_DEPTH_IDS.indexOf(id)<6?3:6;
  return plain(descend({...shop(round),wager:{round,id}}).descent!);
}
function play(g:GameState,...positions:number[]) {
  for (const pos of positions) {
    const result=placeStone(g,0,pos);
    expect(result.ok).toBe(true);
    g=result.state;
  }
  return g;
}

it('reflects both ways across fractional coordinates and pays the silver line',()=>{
  const a=play(table('mirror'),8);
  expect(mirrorBoard(a)[10]?.color).toBe('red');
  expect(placementTargets(a,0)).not.toContain(10);
  expect(play(a,9).score).toBeGreaterThanOrEqual(180);
  expect(mirrorBoard(play(table('mirror'),10))[8]).toBeTruthy();
});
it('requires all three altars and pays disconnected Cathedral lines once linked',()=>{
  const g=play(table('altars'),0,1,2);
  expect(g.depths?.altars[0]).toBeGreaterThan(0);
  expect(setTarget(g,1).phase).toBe('playing');
  const c=play(table('cathedral'),15,16,17);
  expect(c.score).toBe(0);
  expect(play(c,18,19).completedMills).toEqual(expect.arrayContaining([depthBoard('cathedral').mills.findIndex(m=>m.join()==='15,16,17')]));
});
it('shifts, shrinks, burns and collapses on the correct steps',()=>{
  const s=play(table('stair'),0,1,2);
  expect(s.discard).toHaveLength(3);
  expect(s.depths?.closed).toHaveLength(3);
  expect(play(table('furnace'),11,3,4).depths?.consumed).toBe(2);
  expect(play(table('flood'),0,1,2,3).depths?.closed).toHaveLength(8);
  expect(play(table('serpent'),0).board[1]).toBeTruthy();
  expect(play(table('observatory'),0,1,2).board[3]).toBeTruthy();
  expect(play(table('hourglass'),0,1,2,3).board[0]).toBeNull();
  expect(play(table('garden'),13).depths?.closed).toHaveLength(2);
  expect(table('lantern').depths?.closed).toHaveLength(12);
  expect(placementTargets(play(table('chess'),0,2,4,6,8),0)).toContain(1);
});

it('restores a wager mid-board, pays one relic and retains the original collection',()=>{
  let saved='';
  vi.stubGlobal('localStorage',{getItem:()=>saved,setItem:(_:string,v:string)=>saved=v});
  try {
    const original=shop(3);
    const g=descend({...original,wager:{round:3,id:'mirror'}});
    g.descent=play(plain(g.descent!),8);
    expect(saveAttempt({game:g,playlog:createPlaylog(),actionCount:4,chain:0,chainHeld:false,bestChain:0,purchases:0})).toBe(true);
    const loaded=loadAttempt()!.game;
    expect(loaded.descent!.depths?.turn).toBe(1);
    loaded.descent=play(setTarget(loaded.descent!,100),9);
    const won=finishDescent(loaded);
    expect(won.treasures).toEqual(['mirror']);
    expect(won.bag).toEqual(original.bag);
    expect(finishDescent(won)).toBe(won);
  } finally { vi.unstubAllGlobals(); }
});
it('grants passive and active powers in the main Attempt',()=>{
  const g=plain(createRun(100,{keepsakes:false,challenges:false}));
  const relic=(...treasures:DepthId[])=>({...g,treasures});
  expect(play(relic('garden'),0,1,2).board[0]?.baseValue).toBe(28);
  expect(play(relic('mirror'),0).board.filter(Boolean)).toHaveLength(2);
  expect(play(relic('hourglass'),0,1,2,3).actions).toBe(g.actions-3);
  const f=feedFurnace(relic('furnace'),0);
  expect(feedFurnace(f,0)).toBe(f);
  expect(play(f,0,1,2).score).toBe(2*play(g,0,1,2).score);
  const p=play(relic('observatory'),0);
  const turned=turnPlanet(p,planetTurns(p)[0]).state;
  expect(turned.actions).toBe(p.actions);
  expect(planetTurns(turned)).toHaveLength(0);
  const next=shop(1);
  expect(leaveShop({...next,treasures:['lantern']}).auspices?.length).toBe(leaveShop(next).auspices!.length+3);
});

it('lets a player decline a proposition after winning the wager',()=>{
  const g:GameState={...shop(6),proposition:{kind:'time'}};
  const risked=descend(g);
  expect(answerProposition(risked,true)).toBe(risked);
  const returned=finishDescent({...risked,descent:{...risked.descent!,phase:'victory'}});
  expect(returned.proposition).toEqual(g.proposition);
  const declined=answerProposition(returned,false);
  expect(declined.money).toBe(returned.money);
  expect(answerProposition(declined,true)).toBe(declined);
  expect(leaveShop(declined).proposition).toBeUndefined();
});

it('accounts for exclusive relics in blind purchases and full sales',()=>{
  const buyer:GameState={...shop(3),treasures:['mirror'],proposition:{kind:'blind'}};
  const sold = answerProposition(buyer,true);
  expect(sold.treasures).toEqual([]);
  expect(sold.proposition?.accepted).toContain(DEPTHS.mirror.relic);
  const both = answerProposition({...grantRelic(buyer,'hourglass'),proposition:{kind:'everything'}},true);
  expect(both.treasures).toEqual([]);
  expect(both.relics).toEqual([]);
});

it('applies bonuses for moves, low actions, earlier lines and restorations',()=>{
  const g=plain(createRun(100,{keepsakes:false,challenges:false}));
  const line=play(g,0,1,2);
  expect(play({...g,treasures:['flood'],actions:5},0,1,2).score).toBe(3*line.score);
  const near=play(g,0,1,3);
  expect(moveStone({...near,treasures:['chess']},3,2).state.score).toBe(3*moveStone(near,3,2).state.score);
  const again=(s:GameState)=>moveStone(moveStone(s,2,3).state,3,2).state;
  expect(again({...line,treasures:['stair']}).score).toBeGreaterThan(again(line).score);
  const echo=again(play({...g,treasures:['serpent']},0,1,2));
  expect(echo.score).toBe(again(line).score+3*line.score);
  expect(again(echo).score-echo.score).toBe(again(again(line)).score-again(line).score);
});

it.each(DEPTH_IDS)('ends the Attempt immediately when %s runs out of actions',id=>{
  const round=ALL_DEPTH_IDS.indexOf(id)<6?3:6;
  const parent=descend({...shop(round),wager:{round,id}});
  const board={...parent.descent!,actions:1};
  const step=placeStone(board,0,placementTargets(board,0)[0]);
  expect(step.ok).toBe(true);
  expect(step.state.phase).toBe('defeat');
  const lost=finishDescent({...parent,descent:step.state});
  expect(lost.phase).toBe('defeat');
  expect(lost.wager?.loss).toEqual({reason:'actions',score:step.state.scoreExact,target:board.targetExact});
  expect(descentEnding(lost.wager)).toContain(DEPTHS[id].name);
  expect(lost.descent).toBeUndefined();
  expect(lost.treasures).toEqual(parent.treasures);
  expect(finishDescent(lost)).toBe(lost);
  expect(leaveShop(lost)).toBe(lost);
});

it('clears a saved descent on defeat and records a blocked board separately from the cleared Omen',()=>{
  let saved:string|null=null;
  vi.stubGlobal('localStorage',{getItem:()=>saved,setItem:(_:string,v:string)=>saved=v,removeItem:()=>saved=null});
  try {
    const game=descend(shop(6));
    const attempt={game,playlog:createPlaylog(),actionCount:4,chain:0,chainHeld:false,bestChain:0,purchases:0};
    expect(saveAttempt(attempt)).toBe(true);
    const loaded=loadAttempt()!.game;
    const lost=finishDescent({...loaded,descent:{...loaded.descent!,phase:'defeat',actions:3}});
    expect(descentEnding(lost.wager)).toContain('No move remained');
    expect(lost.lastMeasure).toEqual(loaded.lastMeasure);
    expect(saveAttempt({...attempt,game:lost})).toBe(true);
    expect(loadAttempt()).toBeNull();
  } finally { vi.unstubAllGlobals(); }
});

// Actual moves, including the board's automatic step. Each route can be played
// without a relic, a specific stone color, or a particular Omen on the surface.
const clues: Record<Half, (number | [number,number])[]> = {
  hourglass:[8,0,1,16], garden:[13,0], mirror:[9,[9,8]], altars:[4,13,22],
  stair:[22,[22,23]], lantern:[4,6,14,16], observatory:[0,8,16],
  furnace:[0,4,11], flood:[0,8,16,24], cathedral:[28,[28,19]], serpent:[0,12,24],
  chess:[0,[0,1],2,4,6],
};
it.each(DEPTH_IDS)('can earn the %s half without a lucky deal',id=>{
  expect(HINTS[id]).toBeTruthy();
  let g=table(id);
  for (const [i,step] of clues[id].entries()) {
    const move=Array.isArray(step)?moveStone(g,...step):placeStone(g,0,step===0 && id==='garden'?placementTargets(g,0)[0]:step);
    expect(move.ok).toBe(true);
    expect(discovery(g,move)).toBe(i===clues[id].length-1?halfKey(id):undefined);
    g=move.state;
  }
});

it('keeps a half even when the last action loses and leaves all secrets optional',()=>{
  const g=play(table('mirror'),9);
  const last={...g,actions:1};
  const step=moveStone(last,9,8);
  expect(step.state.phase).toBe('defeat');
  expect(discovery(last,step)).toBe(halfKey('mirror'));
  expect(discovery(last,{...step,ok:false})).toBeUndefined();
  const known=new Set<string>();
  const offered=shop(6);
  expect(tablesFor(offered,known)).toEqual([offered.wager!.id]);
  known.add(halfKey('mirror'));
  expect(tablesFor(offered,known)).toHaveLength(6);
  expect(tablesFor(offered,known)).not.toContain('counter');
  expect(tablesFor(descend(offered),known)).toEqual([]);
  known.add(pressKey);
  expect(tablesFor(shop(3),known)).not.toContain('counter');
  expect(tablesFor(offered,known)).toContain('counter');
});

it('fits all six pairs to the punch and rejects missing, misplaced or extra holes',()=>{
  const known=new Set(DEPTH_IDS.map(halfKey));
  const holes=new Set([1,2,3,5,6,7]);
  expect(account(known)).toMatchObject({pairs:6,halves:12});
  expect(fitsPress(known,holes)).toBe(true);
  expect(fitsPress(known,new Set([1,2,3,4,5,6]))).toBe(false);
  expect(fitsPress(known,new Set([...holes,4]))).toBe(false);
  for (const key of known) expect(fitsPress(new Set([...known].filter(k=>k!==key)),holes)).toBe(false);
});

it('opens the spare pocket in two steps and only once at the opening',()=>{
  const g=table('lantern');
  const known=new Set<string>();
  expect(pocket(g,0,0,known)).toBe(g);
  for (const r of RECEIPTS.slice(0,3)) {
    known.add(halfKey(r.left)); known.add(halfKey(r.right));
    if (account(known).pairs<3) {
      expect(pocket(g,0,0,known)).not.toBe(g);
      expect(pocket(g,0,1,known)).toBe(g);
    }
  }
  const next=pocket(g,1,2,known);
  expect(next.hand[1]).toBe(g.bag[2]);
  expect(next.bag[2]).toBe(g.hand[1]);
  expect(next.actions).toBe(g.actions);
  expect(pocket(next,1,2,known)).toBe(next);
  const later=play(g,4);
  expect(pocket(later,0,0,known)).toBe(later);
});

it('alternates the paying page, prizes the clasp and pays the new relic only on a win',()=>{
  const g=table('counter');
  expect(g.board).toHaveLength(31);
  const left=play(g,0,1,2);
  const right=play(g,3,4,5);
  expect(left.score).toBe(3*right.score);
  expect(left.depths?.rightPage).toBe(true);
  expect(play(left,3,4,5).depths?.rightPage).toBe(false);
  expect(play(g,14,15,16).score).toBe(5*right.score);
  const parent=descend({...shop(6),wager:{round:6,id:'counter'}});
  const before=play(setTarget(g,10),0,1);
  const won=placeStone(before,0,2);
  expect(discovery(before,won)).toBe(paidKey);
  expect(finishDescent({...parent,descent:won.state}).treasures).toEqual(['counter']);
  expect(finishDescent(parent,true).phase).toBe('defeat');
  const regular=plain(createRun(100,{keepsakes:false,challenges:false}));
  const boosted=play({...regular,treasures:['counter']},0,1,2);
  const ordinary=play(regular,0,1,2);
  expect(boosted.score).toBe(4*ordinary.score);
  expect(play(boosted,3,4).score-boosted.score).toBe(play(ordinary,3,4).score-ordinary.score);
});

it('starts propositions at Degree I independently of the Degree V wager',()=>{
  const seeds = Array.from({length:25},(_,i)=>i+1);
  for (const seed of seeds) expect(shop(1,0,seed).proposition).toBeUndefined();
  for (const degree of [1,4,5,9]) {
    const offers = seeds.map(seed=>shop(1,degree,seed).proposition);
    expect(offers.some(Boolean)).toBe(true);
    expect(offers.every(Boolean)).toBe(false);
  }
  for (const round of [3,6]) expect(shop(round,9).wager?.round).toBe(round);
});

it('pays ×5 for each new clasp line and the ordinary rate for restoring an old one',()=>{
  const first=play(table('counter'),14,15,16);
  const restored=moveStone(moveStone(first,14,8).state,8,14);
  expect(restored.ok).toBe(true);
  expect(restored.score!.mills[0].multipliers.some(p=>p.label===DEPTHS.counter.name)).toBe(false);
  const next=placeStone(restored.state,0,13);
  expect(next.score!.mills.some(m=>m.multipliers.some(p=>p.factor===5 && p.label===DEPTHS.counter.name))).toBe(true);
});
