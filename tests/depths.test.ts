import { loadAttempt, resumable, saveAttempt } from '../src/attempt';
import { createPlaylog } from '../src/playlog';
import { omenSeal } from '../src/art/omen-night';
import { deeperControls, powersMarkup, wagerMarkup } from '../src/deeper';
import { catalog } from '../src/folios';
import { loanOf } from '../src/game/ash';
import { measuresKept, tallyOf } from '../src/game/feats';
import type { ActionResult, AuspiceKind, Color, GameState, IntrinsicId, RelicId, StoneType } from '../src/game/types';
import { caseMarkup, recordMarkup, tipHtml, type Model, type RunStats } from '../src/view';
import { NO_CHALLENGE } from '../src/omenview';
import main from '../src/main.ts?raw';
import { tinyPage } from './tinyDom';

import { describe, expect, it, vi } from 'vitest';
import { account, discovery, fitsPress, halfKey, HINTS, paidKey, pocket, pressKey, RECEIPTS, tablesFor, type Half } from '../src/game/receipts';
import { ALL_DEPTH_IDS, DEPTH_IDS, descentEnding, depthBoard, DEPTHS, cathedral, depthFactor, remainingGoal, type DepthId } from '../src/game/depths';
import { chooseCopy, copySources, createRun, leaveShop, setTarget, descend, finishDescent, answerProposition,
  mirrorBoard, turnPlanet, planetTurns, feedFurnace, handSize, restartRound,
  placeStone, moveStone, placementTargets, moveTargets, discardStone, restockShop, allStones, grantRelic, upgradeStone, suppressionOfState,
  drawChalk, editMeasure, hasLegalAction, pullStone, returnRelic, returnTreasure, pullTargets, springStone, springTargets, transmuteStone } from '../src/game/game';
import { eligibleTerms, TERMS, type Term } from '../src/game/propositions';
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

it.each(ALL_DEPTH_IDS)('previews the actual opening and every win condition for %s without committing',id=>{
  const round=ALL_DEPTH_IDS.indexOf(id)<6?3:6;
  const g={...grantRelic(shop(round),'borrowed-time'),wager:{id,round}};
  const original=structuredClone(g);
  const slip=wagerMarkup(g);
  expect(g).toEqual(original);
  expect(slip).toContain(omenSeal(g.challenge.measure!.omens[0]));
  const opening=descend(g).descent!;
  const goal=remainingGoal(opening.depths!);
  expect(opening.actions).not.toBe(DEPTHS[id].actions);
  expect(slip).toContain(`<small>Actions</small><b>${opening.actions}</b>`);
  expect(slip).toContain(`<small>Target</small><b>${opening.target.toLocaleString('en-US')}</b>`);
  expect(slip.match(/class="dp-spot /g)).toHaveLength(opening.board.length);
  expect(slip).not.toContain('<button class="dp-spot');
  expect(slip).toContain(DEPTHS[id].relic);
  expect(slip).toContain(DEPTHS[id].power);
  expect(slip).toContain('Losing or conceding ends your Attempt');
  expect(slip.includes('Also required')).toBe(!!goal);
  if (goal) expect(slip).toContain(goal);
});

it('offers the agreed base action counts and targets in each tier',()=>{
  expect(ALL_DEPTH_IDS.map(id=>[id,DEPTHS[id].actions,DEPTHS[id].target])).toEqual([
    ['hourglass',10,2600],['garden',12,2600],['mirror',9,2800],['altars',15,1200],
    ['stair',13,850],['lantern',13,1900],['observatory',14,7500],['furnace',13,10500],
    ['flood',15,8500],['cathedral',12,14500],['serpent',10,10500],['chess',10,13500],
    ['counter',13,19000],
  ]);
});

it.each(ALL_DEPTH_IDS)('plays a complete, independent %s table',id=>{
  const n = ALL_DEPTH_IDS.indexOf(id)<6?3:6;
  const g = shop(n);
  const parent = {...g,wager:{round:n,id}};
  const original = JSON.stringify(parent);
  let run = descend(parent).descent!;
  const geo = depthBoard(id);
  expect(geo.points.length).toBe([17,27,32,27,26,21,24,23,32,42,36,25,31][ALL_DEPTH_IDS.indexOf(id)]);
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
  const cash:Partial<Record<Term,number>>={time:6,blind:9,collector:8,shelf:3,loan:12,everything:20,named:14};
  expect(paid.money).toBe(offered.money+(cash[kind] ?? 0));
  expect(paid.proposition?.accepted).toBeTruthy();
  expect(answerProposition(paid,true)).toBe(paid);
  const before=leaveShop(offered), after=leaveShop(paid);
  if (kind==='time') expect(after.actions).toBe(before.actions-3);
  if (kind==='loan') expect(after.actions).toBe(before.actions-1);
  if (kind==='hand') {
    expect(after.hand.length).toBe(before.hand.length-1);
    expect(after.actions).toBe(before.actions+3);
    expect(after.openingActions).toBe(before.openingActions+3);
  }
  if (kind==='research') {
    expect(suppressionOfState(after).instrument).toBe('closed');
    expect(handSize(after)).toBe(handSize(before)+2);
    expect(after.hand.length).toBe(before.hand.length+2);
    expect(placeStone(after,0,placementTargets(after,0)[0]).state.hand.length).toBe(after.hand.length);
  }
  if (kind==='quiet') {
    expect(suppressionOfState(after).resonance).toBe(true);
    expect(after.auspices).toHaveLength(before.auspices!.length+3);
    expect(after.auspices).toEqual(expect.arrayContaining(before.auspices!));
  }
  if (kind==='collector') expect(allStones(after).length).toBe(11);
  if (kind==='apprentice') {
    const stone=allStones(before).find(s=>s.type==='ruby')!;
    expect(allStones(after).find(s=>s.id===stone.id)).toMatchObject({type:'ordinary',baseValue:stone.baseValue+15});
    expect(paid.proposition?.polished).toEqual({from:stone.baseValue,to:stone.baseValue+15});
  }
  if (['blind','named','everything'].includes(kind)) expect(after.relics.length).toBe(0);
  const next=setTarget(after,0);
  if (kind==='shelf') expect(restockCost(next.shop)).toBe(2);
  expect(leaveShop(next).challenge.measure?.bargain).toBeUndefined();
});

it.each(['hand','research','quiet','apprentice'] as const)('keeps the %s trade through a save and restart without paying twice',kind=>{
  let saved='';
  vi.stubGlobal('localStorage',{getItem:()=>saved,setItem:(_:string,v:string)=>saved=v});
  try {
    const visit=shop(1);
    const game:GameState={...upgradeStone(visit,visit.bag[0].id,'ruby'),proposition:{kind}};
    const baseline=leaveShop(game);
    const declined=answerProposition(game,false);
    expect(answerProposition(declined,true)).toBe(declined);
    expect(leaveShop(declined)).toEqual(baseline);
    const paid=answerProposition(game,true);
    const restocked=restockShop(paid).state;
    expect(restocked.proposition).toEqual(paid.proposition);
    expect(saveAttempt({game:restocked,playlog:createPlaylog(),actionCount:0,chain:0,chainHeld:false,bestChain:0,purchases:0})).toBe(true);
    const resume=loadAttempt()!.game;
    expect(answerProposition(resume,true)).toBe(resume);
    const first=leaveShop(resume);
    const replay=restartRound(first);
    expect(replay.actions).toBe(first.actions);
    expect(replay.hand.length).toBe(first.hand.length);
    expect(replay.auspices).toEqual(first.auspices);
    expect(replay.actions).toBe(baseline.actions+(kind==='hand'?3:0));
    expect(handSize(replay)).toBe(handSize(baseline)+(kind==='hand'?-1:kind==='research'?2:0));
    expect(replay.auspices).toHaveLength(baseline.auspices!.length+(kind==='quiet'?3:0));
    const onward=leaveShop(setTarget(replay,0));
    const ordinary=leaveShop(setTarget(baseline,0));
    expect(onward.actions).toBe(ordinary.actions);
    expect(handSize(onward)).toBe(handSize(ordinary));
    expect(onward.auspices).toEqual(ordinary.auspices);
    expect(suppressionOfState(onward)).toEqual(suppressionOfState(ordinary));
    const stone=visit.bag[0];
    expect(allStones(onward).find(s=>s.id===stone.id)?.baseValue).toBe(stone.baseValue+(kind==='apprentice'?15:0));
  } finally {vi.unstubAllGlobals();}
});

it('stacks the extra signs with The Undying Light and avoids trading away a silenced ability',()=>{
  const g:GameState={...shop(1),treasures:['lantern'],proposition:{kind:'quiet'}};
  const signs=leaveShop(answerProposition(g,true)).auspices!;
  expect(signs.length).toBe(leaveShop(g).auspices!.length+3);
  expect(new Set(signs.map(s=>s.pos)).size).toBe(signs.length);
  const closed:GameState={...g,challenge:{...g.challenge,upcoming:{...g.challenge.upcoming!,omens:['dissonance']}}};
  expect(eligibleTerms(closed,allStones(closed))).not.toContain('research');
  expect(answerProposition(closed,true)).toBe(closed);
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
  expect(play(a,9).score).toBe(120);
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
it('gives back a wager that was marked as passed while its table was still in play',()=>{
  let saved='';
  vi.stubGlobal('localStorage',{getItem:()=>saved,setItem:(_:string,v:string)=>saved=v});
  try {
    const g=descend({...shop(3),wager:{round:3,id:'mirror'}});
    const stuck={...g,wager:{...g.wager!,outcome:'passed' as const}};
    expect(saveAttempt({game:stuck,playlog:createPlaylog(),actionCount:4,chain:0,chainHeld:false,bestChain:0,purchases:0})).toBe(true);
    const loaded=loadAttempt()!.game;
    expect(loaded.wager).toEqual({round:3,id:'mirror'});
    expect(loaded.descent).toEqual(g.descent);
    expect(finishDescent(loaded,true).wager?.outcome).toBe('lost');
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

it.each(ALL_DEPTH_IDS)('ends the Attempt immediately when %s runs out of actions',id=>{
  const round=ALL_DEPTH_IDS.indexOf(id)<6?3:6;
  const parent=descend({...shop(round),wager:{round,id}});
  const board={...parent.descent!,actions:1};
  const step=placeStone(board,0,placementTargets(board,0)[0]);
  expect(step.ok).toBe(true);
  expect(step.state.phase).toBe('defeat');
  const lost=finishDescent({...parent,descent:step.state});
  expect(lost.phase).toBe('defeat');
  expect(lost.wager?.loss).toEqual({reason:'actions',score:step.state.scoreExact,target:board.targetExact,
    missing:remainingGoal(step.state.depths!)});
  if (['altars','serpent','chess','counter'].includes(id)) expect(descentEnding(lost.wager)).toContain('Unfinished');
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
  expect(right.depths?.paid).toBeUndefined();
  const early=play(g,14,15,16);
  expect(early.score).toBe(right.score);
  expect(early.depths?.signed).toBeFalsy();
  expect(early.depths?.paid).toBeUndefined();
  const parent=descend({...shop(6),wager:{round:6,id:'counter'}});
  const before=play(setTarget(g,10),12,13,14,16,17,18,0,6,5,11);
  expect(before.phase).toBe('playing');
  expect(before.depths).toMatchObject({paid:4,rightPage:false});
  expect(before.depths?.signed).toBeFalsy();
  const won=placeStone({...before,actions:1},0,15);
  expect(won.state.phase).toBe('victory');
  expect(won.state.depths?.signed).toBe(true);
  expect(won.score!.mills.every(m=>m.multipliers.some(p=>p.label===DEPTHS.counter.name && p.factor===5))).toBe(true);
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
  const g=table('counter');
  const first=play({...g,depths:{...g.depths!,paid:4}},14,15,16);
  expect(first.depths?.signed).toBe(true);
  expect(first.phase).toBe('playing');
  expect(setTarget(first,first.score).phase).toBe('victory');
  const restored=moveStone(moveStone(first,14,8).state,8,14);
  expect(restored.ok).toBe(true);
  expect(restored.score!.mills[0].multipliers.some(p=>p.label===DEPTHS.counter.name)).toBe(false);
  const next=placeStone(restored.state,0,13);
  expect(next.score!.mills.some(m=>m.multipliers.some(p=>p.factor===5 && p.label===DEPTHS.counter.name))).toBe(true);
});

it('needs both the overall score and 200 at each altar',()=>{
  const g=table('altars');
  const offer=(last:number)=>({...g,depths:{...g.depths!,altars:[800,200,last]},score:1200,scoreExact:'1200'});
  expect(setTarget(offer(199),1200).phase).toBe('playing');
  expect(setTarget(offer(200),1200).phase).toBe('victory');
  expect(setTarget(offer(200),1201).phase).toBe('playing');
});

it('awards 150 per earlier collapse, including simultaneous lines',()=>{
  const g=play(table('stair'),0,1,2,3,4);
  const next=placeStone(g,0,5);
  expect(next.state.score-g.score).toBe(next.score!.points+150);
  const double=placeStone(play(table('stair'),0,1,5,9),0,2);
  expect(double.score!.mills).toHaveLength(2);
  expect(double.state.score).toBe(double.score!.points+150);
});

it('credits both light thresholds before dusk, only once even when relit',()=>{
  const g=play(table('lantern'),4,5);
  // The top line of the inner square lights the three points directly above it.
  const dawn=(closed:number[])=>placeStone({...g,depths:{...g.depths!,closed}},0,6);
  const first=dawn([0,1,2,8,12,18,19,20]);
  expect(first.state.score).toBe(first.score!.points+250);
  expect(first.state.depths?.kindled).toBe(true);
  expect(first.state.depths?.illuminated).toBeFalsy();
  expect(first.state.depths?.closed.length).toBeGreaterThan(5);
  const full=dawn([0,1,2]);
  expect(full.state.score).toBe(full.score!.points+750);
  expect(full.state.depths?.illuminated).toBe(true);
  const repeat=placeStone({...g,depths:{...full.state.depths!,closed:[0,1,2]}},0,6);
  expect(repeat.state.score).toBe(repeat.score!.points);
});

it('caps automatic heat until the player feeds the center',()=>{
  const auto=play(table('furnace'),0,1,2,3,4,5,6,7,8);
  expect(auto.depths?.consumed).toBe(3);
  expect(depthFactor(auto.depths!)).toBe(2);
  const fed=play(auto,11);
  expect(depthFactor(fed.depths!)).toBe(4);
  expect(depthFactor(play(fed,11).depths!)).toBe(5);
  expect(depthFactor({...fed.depths!,consumed:1})).toBe(1.5);
});

it('caps even the most distant connected Cathedral lines at ×3',()=>{
  const geo=depthBoard('cathedral');
  const levels=cathedral(geo,geo.mills.map((_,i)=>i));
  expect(levels.size).toBe(geo.mills.length);
  expect(Math.max(...levels.values())).toBe(3);
});

it('requires a spoke even above target and counts direct and automatic spokes',()=>{
  const g=setTarget(table('serpent'),1);
  expect(play(g,12,13,14).phase).toBe('playing');
  const direct=play(g,0,14,26);
  expect(direct.phase).toBe('victory');
  expect(direct.depths?.spokes[2]).toEqual(['red']);
  const ready=play(g,0,15);
  const auto=placeStone({...ready,actions:1},0,27);
  expect(auto.score!.mills).toHaveLength(0);
  expect(auto.state.phase).toBe('victory');
  expect(auto.state.depths?.spokes[3]).toEqual(['red']);
  const third=play({...ready,depths:{...ready.depths!,spokes:{3:['blue','green']}}},27);
  expect(third.score-auto.state.score).toBe(2000);
  expect(ready.depths?.spokes).toEqual({});
});

it('requires a scoring slide and only triples a new line on the Chessboard',()=>{
  const g=table('chess');
  expect(play(setTarget(g,1),0,6,12).phase).toBe('playing');
  const first=moveStone(play(g,0,2,6),6,1);
  expect(first.state.depths?.slideMill).toBe(true);
  expect(setTarget(first.state,1).phase).toBe('victory');
  const restored=moveStone(moveStone(first.state,1,6).state,6,1);
  expect(first.score!.mills[0].multipliers).toContainEqual({label:DEPTHS.chess.name,factor:3});
  expect(restored.score!.mills[0].multipliers.some(p=>p.label===DEPTHS.chess.name)).toBe(false);
});

it('counts one payment per action and never signs on payment four',()=>{
  const g=table('counter');
  const double=play(g,0,1,8,14,2);
  expect(double.roundMills).toBe(2);
  expect(double.depths).toMatchObject({paid:1,rightPage:true});
  const near=play(g,12,13,14,3,4,5,0,6,15,9);
  expect(near.depths?.paid).toBe(3);
  const fourth=placeStone(near,0,16);
  expect(fourth.score!.mills.length).toBeGreaterThan(1);
  expect(fourth.state.depths?.paid).toBe(4);
  expect(fourth.state.depths?.signed).toBeFalsy();
  expect(fourth.score!.mills.flatMap(m=>m.multipliers).some(p=>p.label===DEPTHS.counter.name && p.factor===5)).toBe(false);
});

it('resumes the fourth payment and needs the signature before issuing the last receipt',()=>{
  let saved='';
  vi.stubGlobal('localStorage',{getItem:()=>saved,setItem:(_:string,v:string)=>saved=v});
  try {
    const original=descend({...shop(6),wager:{round:6,id:'counter'}});
    const run=play(setTarget(plain(original.descent!),1),12,13,14,16,17,18,0,6,5,11);
    const game={...original,descent:run};
    expect(saveAttempt({game,playlog:createPlaylog(),actionCount:10,chain:0,chainHeld:false,bestChain:0,purchases:0})).toBe(true);
    const loaded=loadAttempt()!.game.descent!;
    expect(loaded.depths?.paid).toBe(4);
    const miss=placeStone({...loaded,actions:1},0,1);
    expect(miss.state.phase).toBe('defeat');
    expect(discovery(loaded,miss)).toBeUndefined();
    expect(discovery(loaded,placeStone(loaded,0,15))).toBe(paidKey);
  } finally {vi.unstubAllGlobals();}
});

const plainText = (html:string) => html.replace(/<svg[\s\S]*?<\/svg>/g,'').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ');

it('lists on the closing record what is still in the case, copies and exclusive relics included',()=>{
  const stats=main.slice(main.indexOf('function statsOf('),main.indexOf('function sortStones('));
  for (const from of ['relics: game.relics,','treasures: game.treasures,']) expect(stats).toContain(from);
  const owned=(game:GameState)=>[...recordMarkup({boardId:'classic',instrumentId:'astrolabe',challenge:NO_CHALLENGE} as unknown as Model,{
    round:4,endless:false,runScore:'9',highest:'9',mills:1,doubles:0,relics:game.relics,treasures:game.treasures,money:0,seed:1,victory:false,chain:0,omens:1,
    finalOmen:false,lastScore:'9',lastTarget:'99',ending:'actions',stones:1,bestStone:null,inscriptions:0,engravings:0,
  } satisfies RunStats).matchAll(/class="medal"[^>]*aria-label="([^"]+)"/g)].map(([,label])=>label);
  let g:GameState={...shop(1),relics:['the-pendulum','hourglass','the-pendulum'],relicsAcquired:['the-pendulum','hourglass'],treasures:['lantern']};
  expect(owned(g)).toEqual(['The Pendulum ×2, uncommon',"Flamel's Hourglass, rare",`${DEPTHS.lantern.relic}, exclusive`]);
  g=answerProposition({...g,proposition:{kind:'named',wanted:'hourglass'}},true);
  expect(g.relicsAcquired).toContain('hourglass');
  expect(owned(g)).toEqual(['The Pendulum ×2, uncommon',`${DEPTHS.lantern.relic}, exclusive`]);
  g=answerProposition({...g,proposition:{kind:'everything'}},true);
  expect(owned(g)).toEqual([]);
  const host=(dataset:Record<string,string>)=>({dataset,closest:()=>null}) as unknown as HTMLElement;
  expect(tipHtml(host({tip:'relic',relic:'the-pendulum',copies:'2'}),null)).toContain('<b>The Pendulum ×2</b>');
  expect(tipHtml(host({tip:'treasure',depth:'lantern'}),null)).toContain(DEPTHS.lantern.power);
});

it('puts an exclusive relic last in the case, and in its tally',()=>{
  const words=(relics:string[],treasures?:DepthId[])=>plainText(caseMarkup({phase:'shop',relics,treasures,stones:[],challenge:NO_CHALLENGE} as unknown as Model));
  const both=words(['hourglass'],['lantern']);
  expect(both).toContain('2 relics, in the order they came, exclusive ones last');
  expect(both).toContain('1 rare · 1 exclusive');
  expect(both.indexOf('Hourglass')).toBeLessThan(both.indexOf(DEPTHS.lantern.relic));
  expect(words(['hourglass'])).toContain('one relic, in the order they came ');
  expect(words([],['lantern'])).toContain('one relic, in the order they came ');
});

// Lay stones straight onto the board, each with its color and whatever else is given.
function laid(g:GameState, at:Record<number,Partial<{color:Color;intrinsic:IntrinsicId;type:StoneType}>>): GameState {
  return {...g,board:g.board.map((s,i)=>at[i] ? {id:'x'+i,type:'ordinary',color:'red',baseValue:20,...at[i]} : s)};
}
const red={}, blue={color:'blue' as const};

it('pays the relics for a mill the turning board scores, once',()=>{
  const near=laid(table('observatory'),{0:red,10:red,16:red,17:{intrinsic:'malachite'}});
  const turn=(g:GameState)=>{
    const step=placeStone(g,0,18);
    expect(step.score!.mills).toHaveLength(1);
    expect(step.state.roundMills).toBe(2);
    return step.state;
  };
  expect(turn(near).actions).toBe(near.actions-1);
  const hinge=turn({...near,relics:['brass-hinge','millwrights-axle']});
  expect(hinge.actions).toBe(near.actions);
  expect(hinge.memory.junctions).toEqual([17]);
  expect(hinge.memory.axle).toEqual({pos:17,id:'x17'});
  const note=turn({...near,relics:['promissory-note'],memory:{...near.memory,invested:['x17']}});
  expect(note.money).toBe(near.money+5);
  expect(note.actions).toBe(near.actions);
  expect(note.memory.used).toEqual(['promissory-note']);
});

// Each step forms one mill, and the turn it starts forms another through the shared point.
const turning=[
  {id:'observatory' as const,stones:[0,10,16,17],to:18,shared:17,turned:9,lines:1},
  {id:'serpent' as const,stones:[11,12,14,24],to:13,shared:12,turned:0,lines:1},
  {id:'hourglass' as const,stones:[11,12,14,16],to:13,shared:14,turned:15,lines:2},
];
it.each(turning)('uses up an Auspice that a turn of $id wakes, and pays it once',({id,stones,to,shared,turned,lines})=>{
  const start=laid(table(id),Object.fromEntries(stones.map(pos=>[pos,red])));
  const turn=id==='hourglass' ? 3 : 0;
  const step=(change:Partial<GameState>)=>placeStone({...start,depths:{...start.depths!,turn},...change},0,to);
  const quiet=step({});
  const own=quiet.score!.points, after=quiet.state.score-own;
  expect(quiet.score!.mills).toHaveLength(1);
  expect(quiet.state.roundMills).toBe(1+lines);
  const gain=(kind:AuspiceKind,pos:number,relics:RelicId[]=[])=>{
    const {state}=step({auspices:[{pos,kind}],relics});
    return {
      actions:state.actions-quiet.state.actions, money:state.money-quiet.state.money, turn:Math.round((state.score-own)/after),
      growth:state.board[pos]!.baseValue-20, used:!!state.auspices![0].spent,
    };
  };
  const none={actions:0,money:0,turn:1,growth:0,used:true};
  expect(gain('tide',turned)).toEqual({...none,actions:1});
  expect(gain('purse',turned)).toEqual({...none,money:3});
  expect(gain('seed',turned)).toEqual({...none,growth:15});
  expect(gain('lamp',turned)).toEqual({...none,turn:2});
  expect(gain('current',turned)).toEqual({...none,used:false});
  expect(gain('confluence',turned)).toEqual(lines>1 ? {...none,turn:3} : {...none,used:false});
  // The step's own mill comes first and uses the Auspice up.
  expect(gain('tide',shared)).toEqual({...none,actions:1});
  expect(gain('purse',shared)).toEqual({...none,money:3});
  expect(step({auspices:[{pos:shared,kind:'lamp'}]}).state.score).toBe(2*own+after);
  // The Second Sun lets it act once more, for the other line.
  expect(gain('tide',shared,['the-second-sun'])).toEqual({...none,actions:2});
  const twice=step({auspices:[{pos:shared,kind:'purse'}],relics:['the-second-sun']}).state;
  expect(twice.money).toBe(quiet.state.money+6);
  expect(twice.auspices![0]).toMatchObject({spent:true,again:true});
  expect(twice.auspices![0].woken).toHaveLength(1+lines);
});

it('counts the mills of an action and of the turn after it together',()=>{
  const ring=laid(table('observatory'),{7:blue,0:blue,1:blue,10:blue,17:blue,20:blue,21:blue});
  const g={...ring,hand:ring.hand.map(s=>({...s,color:'blue' as const}))};
  expect(placeStone({...g,relics:['blue-moon']},0,22).state.actions).toBe(g.actions);
  expect(placeStone({...g,relics:['the-twin-cupels']},0,22).state.actions).toBe(g.actions+1);
});

it('starts a new stay for every stone the board moves',()=>{
  const g=play(table('observatory'),16,0,1,2);
  expect(g.board.flatMap((s,i)=>s?[i]:[])).toEqual([1,2,3,16]);
  expect(g.memory.tenure).toEqual(g.board.map((s,i)=>!s?0:i===16?4:1));
  const ready={...play(g,9,10),relics:['ancient-foundation' as const]};
  const parts=placeStone(ready,0,0).score!.mills[0].parts;
  // Both have stood here since the fourth action: three earlier actions, at 6 points each.
  expect(parts.map(p=>p.exact ?? String(p.amount))).toEqual(['20','38','38']);
  const glass=play(table('hourglass'),0,1,2,3);
  expect(glass.memory.tenure.filter(Boolean)).toEqual([1,1,1,1]);
  const coil=play(table('serpent'),0,12,24);
  expect(coil.memory.tenure).toEqual(coil.board.map((s,i)=>!s?0:i===12?2:1));
});

it('carries every offer with the stones the board has moved',()=>{
  const plainBoard=table('observatory');
  const spring=play({...plainBoard,engravings:plainBoard.engravings.map((cuts,i)=>i===1?['spring' as const]:cuts)},3,0,1,2);
  expect(spring.board.flatMap((s,i)=>s?[i]:[])).toEqual([1,2,3,4]);
  expect(springTargets(spring)).toEqual([1,2,3]);
  expect(springStone(spring,3).ok).toBe(true);

  const work=placeStone({...laid(plainBoard,{16:red,17:red,9:blue,10:blue,19:blue}),relics:['the-great-transmutation']},0,18).state;
  expect(work.memory.transmute).toEqual([expect.objectContaining({color:'red',targets:[19]})]);
  expect(transmuteStone(work,0,19).ok).toBe(true);

  const slid=moveStone(laid(table('serpent'),{0:{type:'magnetic'},1:red}),0,12).state;
  expect(slid.board[2]?.id).toBe('x1');
  expect(pullTargets(slid)).toEqual([2]);
  expect(pullStone(slid,2).state.board[1]?.id).toBe('x1');
});

it('keeps the Mask on the stone chosen for it when the board moves that stone',()=>{
  const crown={color:'blue' as const,intrinsic:'crown' as const};
  const choose=(g:GameState,pos:number)=>chooseCopy({...g,relics:['the-doppelganger']},pos);
  const copies=(g:GameState,pos:number)=>{
    expect(g.board[g.memory.copyFrom!]?.id).toBe('x0');
    const placed=placeStone(g,0,pos).state;
    expect(placed.board[pos]).toMatchObject(crown);
    expect(placed.memory.copyFrom).toBeUndefined();
  };
  // The outer turn carries the Crown from 0 to 1 and a plain red stone to 0.
  const coil=discardStone(choose(laid(table('serpent'),{0:crown,11:red}),0),0).state;
  expect(coil.board[0]?.id).toBe('x11');
  expect(coil.memory.copyFrom).toBe(1);
  copies(coil,20);
  const rings=moveStone(choose(laid(table('observatory'),{0:crown,7:red,16:red,17:red,19:red}),0),19,18).state;
  expect(rings.board[0]?.id).toBe('x7');
  copies(rings,20);
  const full=laid(table('hourglass'),{0:crown});
  const glass=discardStone(choose({...full,depths:{...full.depths!,turn:3}},0),0).state;
  expect(glass.board[0]).toBeNull();
  copies(glass,0);
});

it('lets go of a model chosen for a Doppelgänger engraving only when the board has moved it',()=>{
  const g=laid(table('serpent'),{0:blue,11:red,12:blue});
  const cut={...g,engravings:g.engravings.map((cuts,i)=>i===20?['doppelganger' as const]:cuts)};
  expect(discardStone(chooseCopy(cut,0),0).state.memory.copyFrom).toBeUndefined();
  expect(discardStone(chooseCopy(cut,12),0).state.memory.copyFrom).toBe(12);
});

it('drops the model chosen for a copy when the board takes its stone',()=>{
  const crown={intrinsic:'crown' as const};
  const third=(at:number)=>{
    const g=laid(table('furnace'),{0:crown,20:blue});
    const old={...g,relics:['the-doppelganger' as const],depths:{...g.depths!,turn:2},memory:{...g.memory,tenure:g.board.map((s,i)=>!s?0:i?1:9)}};
    return discardStone(chooseCopy(old,at),0).state;
  };
  const burnt=third(0);
  expect(burnt.board[0]).toBeNull();
  expect(burnt.memory.copyFrom).toBeUndefined();
  // The next stone stands on the old point as itself, and the Mask waits for another choice.
  const played=play(burnt,0,5);
  expect(played.board[5]).not.toHaveProperty('borrowed');
  expect(copySources(played)).toContain(20);
  expect(third(20).memory.copyFrom).toBe(20);
});

it('points to Chalk when nothing else is left to play',()=>{
  const g=laid(table('flood'),{8:red,9:red});
  const last:GameState={...g,hand:g.hand.slice(0,1),bag:[],actions:1,relics:['chalk','carpenters-square']};
  const placed=play(last,10);
  expect(placed).toMatchObject({phase:'playing',actions:0,hand:[]});
  const shown=(descent:GameState)=>{
    const page=tinyPage();
    deeperControls({...shop(),descent},false,()=>{});
    const fold=page.querySelectorAll('details').find(el=>el.textContent.includes('Use a relic'))!;
    return [page.querySelector('.dp-note')!.textContent,fold.hasAttribute('open')];
  };
  try {
    expect(shown(placed)).toEqual(['Chalk can still be drawn for free.',true]);
    expect(shown({...placed,memory:{...placed.memory,freeSlides:1}})).toEqual(['Choose a stone on the board to slide.',false]);
    expect(shown(last)).toEqual(['Choose a stone from your hand or the board.',false]);
  } finally {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  }
});

it('accepts any stone left on a pale point for the Chessboard slip, in an older save too',()=>{
  let g=table('chess');
  for (const [from,to] of [[-1,0],[0,1],[-1,24],[24,23]]) g=(from<0?placeStone(g,0,to):moveStone(g,from,to)).state;
  expect(discovery(g,moveStone(g,23,18))).toBe(halfKey('chess'));
  const last=g.board[23]!.id;
  expect(discovery({...g,depths:{...g.depths!,pale:last}},placeStone({...g,depths:{...g.depths!,pale:last}},0,8))).toBe(halfKey('chess'));
  const first=g.board[1]!.id;
  const away={...g,depths:{...g.depths!,pale:[first]}};
  expect(discovery(away,moveStone(away,1,2))).toBeUndefined();
});

it('casts the copy of The Other Hand from the first stone placed, not from Chalk',()=>{
  const g:GameState={...plain(createRun(100,{keepsakes:false,challenges:false})),relics:['chalk'],treasures:['mirror']};
  const drawn=drawChalk(g,5).state;
  expect(drawn.board.filter(Boolean)).toHaveLength(1);
  const placed=play(drawn,0);
  expect(placed.board[4]?.id).toBe('depth-shadow');
  expect(play(placed,1).board.filter(Boolean)).toHaveLength(4);
});

it('takes the circled ink down to a smaller board, and only what fits there',()=>{
  const marks=[21,4,23,10,12,6].map(pos=>({pos,color:'red' as const}));
  const ink=(chosen:number[])=>{
    const g:GameState={...shop(3),instrumentId:'scribe',strip:{marks,chosen},wager:{round:3,id:'hourglass'}};
    return descend(g).descent!.instrument.ink!.map(mark=>mark.pos);
  };
  expect(ink([3,5])).toEqual([10,6]);
  expect(ink([5,3])).toEqual([6,10]);
  expect(ink([0,1,2])).toEqual([4]);
});

it('shows the ink to come on the board of a Deeper Measure',()=>{
  const strip={marks:[{pos:4,color:'red' as const},{pos:6,color:'blue' as const}],chosen:[0,1]};
  const g:GameState={...shop(3),instrumentId:'scribe',strip,wager:{round:3,id:'hourglass'}};
  const sheet=wagerMarkup(g);
  expect(sheet.match(/class="ink-mark/g)).toHaveLength(2);
  expect(sheet).toContain('aria-label="Point 5 · red ink returns here with the second placement or slide from now"');
  expect(wagerMarkup({...g,instrumentId:'prism'})).not.toContain('ink-mark');
});

it('opens the table of a Deeper Measure an earlier version saved with empty marks in its ink',()=>{
  let saved='';
  const page=tinyPage();
  vi.stubGlobal('localStorage',{getItem:()=>saved,setItem:(_:string,v:string)=>saved=v});
  try {
    const g=descend({...shop(3),instrumentId:'scribe',strip:{marks:[],chosen:[]},wager:{round:3,id:'hourglass'}});
    // Of placements at 9, 17 and 1, the second lies off The Hourglass. The save wrote null for it.
    const ink=[{pos:9,color:'red' as const},undefined!,{pos:1,color:'blue' as const}];
    for (const strokes of [0,3]) {
      const instrument={...g.descent!.instrument,ink,strokes};
      expect(saveAttempt({game:{...g,descent:{...g.descent!,instrument}},playlog:createPlaylog(),actionCount:4,chain:0,chainHeld:false,bestChain:0,purchases:0})).toBe(true);
      expect(saved).toContain('null,{"pos":1,"color":"blue"}');
      deeperControls(loadAttempt()!.game,true,()=>{});
      const table=page.querySelector('dialog.dp-table')!;
      expect(table.querySelectorAll('.ink-mark').map(mark=>[mark.dataset.pos,mark.textContent.trim()])).toEqual(strokes ? [['1','3']] : [['9','2'],['1','6']]);
      table.remove();
    }
  } finally { vi.unstubAllGlobals();vi.useRealTimers(); }
});

it('keeps its key under the Escape menu, and waits for the menu to open the table',()=>{
  const page=tinyPage('<div class="kept-keys"></div>');
  const record=shop();
  const key=()=>page.querySelectorAll('#dp-wager');
  try {
    deeperControls(record,true,()=>{});
    const [descend]=key();
    deeperControls(record,true,()=>{},true);
    expect(key()).toEqual([descend]);
    deeperControls(null,true,()=>{});
    expect(key()).toEqual([]);
    const below={...record,descent:table('hourglass')};
    deeperControls(below,false,()=>{},true);
    expect(page.querySelector('dialog')).toBeNull();
    deeperControls(below,false,()=>{});
    expect(page.querySelector('dialog.dp-table')).not.toBeNull();
  } finally { vi.useRealTimers();vi.unstubAllGlobals(); }
  expect(main).toMatch(/const visible = (?![^;]*session\.menu)[^;]+;\s+deeperControls\(visible \? session\.game : null, !!session\.record, updateDepth, !!session\.menu\);/);
});

it('keeps a full board open while the free turn of The Ninth Planet is unused',()=>{
  const g=plain(createRun(100,{keepsakes:false,challenges:false}));
  const full:GameState={...laid(g,Object.fromEntries(g.board.map((_,i)=>[i,i%2?blue:red]))),hand:[],bag:[],actions:2};
  expect(hasLegalAction(full)).toBe(false);
  expect(hasLegalAction({...full,treasures:['observatory']})).toBe(true);
  expect(hasLegalAction({...full,treasures:['observatory'],power:{turn:true}})).toBe(false);
  expect(hasLegalAction({...full,treasures:['observatory'],actions:0})).toBe(false);
});

it('counts the Measure completed before a lost wager',()=>{
  for (const n of [3,6]) {
    const g=shop(n);
    const lost=finishDescent(descend(g),true);
    expect([measuresKept(g),measuresKept(lost)]).toEqual([n,n]);
    expect(tallyOf(lost).kept).toBe(n);
    expect(measuresKept({phase:'defeat',round:n+1,wager:undefined})).toBe(n);
  }
});

it('prints targets in the Codex with separators',()=>{
  expect(catalog([]).depths.entries.map(entry=>entry.mark)).toContain('After III · 10 actions · 2,600 points');
});

describe('relics from the Deeper Measures under Omens',()=>{
  const under=(omen:'closed-eye'|'borrowed-shelf'|null,...treasures:DepthId[]):GameState=>{
    const g=plain(createRun(100,{keepsakes:false,challenges:false}));
    return editMeasure({...laid(g,{0:red,2:red}),treasures},m=>({...m,omens:omen ? [omen] : []}));
  };
  // Three actions score the same line: placed, left, and closed again by a slide.
  const scores=(g:GameState)=>{
    const out:ActionResult[]=[];
    for (let n=0;n<3;n++) {
      const step=n ? moveStone(g,9,1) : placeStone(g,0,1);
      expect(step.score!.mills).toHaveLength(1);
      out.push(step);
      g=moveStone(step.state,1,9).state;
    }
    return out;
  };
  const labels=(step:ActionResult)=>[...step.score!.mills.flatMap(m=>[...m.flats,...m.multipliers]),...step.score!.bonuses].map(part=>part.label);

  it('lets each of them trigger on one action under The Closed Eye',()=>{
    const named:[DepthId,(step:ActionResult)=>boolean,number[]][]=[
      ['chess',step=>labels(step).includes(DEPTHS.chess.relic),[1,2]],
      ['stair',step=>labels(step).includes(DEPTHS.stair.relic),[1,2]],
    ];
    for (const [id,fired,open] of named) {
      expect(scores(under(null,id)).flatMap((step,i)=>fired(step)?[i]:[])).toEqual(open);
      const closed=scores(under('closed-eye',id));
      expect(closed.flatMap((step,i)=>fired(step)?[i]:[])).toEqual([1]);
      expect(closed[0].state.memory.treasuresSpent).toBeUndefined();
      expect(closed[1].state.memory.treasuresSpent).toEqual([id]);
    }
    const base=(step:ActionResult)=>step.state.board[0]!.baseValue;
    expect(scores(under(null,'garden')).map(base)).toEqual([28,36,44]);
    expect(scores(under('closed-eye','garden')).map(base)).toEqual([28,28,28]);
    const tide=(omen:'closed-eye'|null)=>scores({...under(omen,'flood'),actions:5}).map(step=>labels(step).includes(DEPTHS.flood.relic));
    expect(tide(null)).toEqual([false,true,true]);
    expect(tide('closed-eye')).toEqual([false,true,false]);
    expect(play(under('closed-eye','hourglass'),8,10,12,14,16,18,20,22).actions).toBe(under(null,'hourglass').actions-7);
    expect(play(under(null,'hourglass'),8,10,12,14,16,18,20,22).actions).toBe(under(null,'hourglass').actions-6);
  });

  it('keeps what is passive, and what answers only once anyway, under The Closed Eye',()=>{
    const g=under('closed-eye','cathedral','furnace','chess');
    const last=scores({...g,power:{fire:true}}).at(-1)!;
    expect(labels(last)).toContain(DEPTHS.furnace.relic);
    expect(last.state.memory.treasuresSpent).toEqual(['chess']);
  });

  it('lends them under The Borrowed Shelf with the rest of the rack',()=>{
    const start={...under('borrowed-shelf','chess','garden'),relics:['hourglass' as const]};
    expect(returnTreasure(start,'chess')).toBeNull();
    const scored=placeStone(start,0,1).state;
    expect(scored.board[0]!.baseValue).toBe(20);
    expect(loanOf(scored)!.owed).toBe(1);
    const away=moveStone(scored,1,9).state;
    // An ordinary relic that comes back brings no other with it.
    const ordinary=returnRelic(away,'hourglass')!;
    expect(returnTreasure(ordinary,'chess')).toBeNull();
    expect(labels(moveStone(ordinary,9,1))).not.toContain(DEPTHS.chess.relic);
    const back=returnTreasure(away,'chess')!;
    expect(loanOf(JSON.parse(JSON.stringify(back)))).toEqual({back:[],treasures:['chess'],owed:0});
    expect(returnRelic(back,'hourglass')).toBeNull();
    const step=moveStone(back,9,1);
    expect(labels(step)).toContain(DEPTHS.chess.relic);
    expect(step.state.board[0]!.baseValue).toBe(20);
  });

  it('says in the window of these relics which are spent, lent or silent',()=>{
    const notes=(g:GameState)=>powersMarkup(g).match(/Out on loan\.|Trigger spent for this Measure\.|Relics are silent this Measure\./g) ?? [];
    expect(notes(under(null,'garden'))).toEqual([]);
    expect(notes(editMeasure(under(null,'garden'),m=>({...m,omens:['hollow']})))).toEqual(['Relics are silent this Measure.']);
    expect(notes(under('closed-eye','garden'))).toEqual([]);
    expect(notes(placeStone(under('closed-eye','garden'),0,1).state)).toEqual(['Trigger spent for this Measure.']);
    const lent=placeStone(under('borrowed-shelf','garden','chess'),0,1).state;
    expect(notes(lent)).toEqual(['Out on loan.','Out on loan.']);
    expect(notes(returnTreasure(lent,'garden')!)).toEqual(['Out on loan.']);
  });

  it('keeps what a relic on loan will need when it comes back',()=>{
    const first=placeStone(under('borrowed-shelf','serpent','mirror','chess'),0,1);
    const score=first.score!.mills[0].total;
    const coil=returnTreasure(first.state,'serpent')!;
    const again=moveStone(moveStone(coil,1,9).state,9,1);
    expect(again.score!.mills[0].formation).toBe('restoration');
    expect(again.score!.bonuses).toContainEqual(expect.objectContaining({label:DEPTHS.serpent.relic,amount:3*score}));
    expect(play(returnTreasure(first.state,'mirror')!,3).board.filter(s=>s?.id==='depth-shadow')).toHaveLength(1);
  });

  it('can bring one back when there is no other relic',()=>{
    const scored=placeStone(under('borrowed-shelf','chess'),0,1).state;
    expect(loanOf(scored)!.owed).toBe(1);
    const back=returnTreasure(scored,'chess')!;
    expect(returnTreasure(back,'chess')).toBeNull();
    expect(labels(moveStone(moveStone(back,1,9).state,9,1))).toContain(DEPTHS.chess.relic);
  });
});
