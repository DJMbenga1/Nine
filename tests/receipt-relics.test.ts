import { loadAttempt, saveAttempt } from '../src/attempt';
import { createPlaylog } from '../src/playlog';
import { ALL_DEPTH_IDS, DEPTHS } from '../src/game/depths';
import { boardOf, BOARD_IDS, HIDDEN_BOARD_IDS } from '../src/game/boards';
import { AUSPICE_DEFS, ENGRAVING_DEFS, FORMATION_DEFS, SERVICE_DEFS, STONE_DEFS } from '../src/game/defs';
import { DEGREES } from '../src/game/degrees';
import { INSTRUMENT_DEFS } from '../src/game/instruments';
import { INTRINSIC_DEFS } from '../src/game/intrinsic';
import { OMEN_DEFS } from '../src/game/omens';
import { treasureArt } from '../src/art/treasures';
import { termSeal } from '../src/art/accounts';
import { TERMS, type Term } from '../src/game/propositions';
import { beforeEach, expect, it, vi } from 'vitest';
import { allStones, buyRelic, createRun, discardStone, leaveShop, moveStone, placeStone, previewMove, previewPlace, restartRound, setTarget } from '../src/game/game';
import { HIDDEN_RELICS, RECEIPT_RELICS, RELIC_DEFS } from '../src/game/relics';
import { halfKey, paidKey, pressKey, RECEIPTS, receiptRelics } from '../src/game/receipts';
import { inPool } from '../src/game/unlocks';
import { noteSecrets, resetSecrets, secrets } from '../src/secrets';
import { spokenOf, withHis } from '../src/firstGame';
import { reckon, totalOf } from '../src/reckoning';
import type { GameState, RelicId } from '../src/game/types';
import { asOrdinary } from './helpers';

it('gives every new board, relic, receipt and proposition a distinct name, even without its article',()=>{
  const normalize=(name:string)=>name.toLowerCase().replace(/^(the|a|an)\s+/,'').replace(/[^a-z0-9]/g,'');
  const existing=[
    ...[...BOARD_IDS,...HIDDEN_BOARD_IDS].map(id=>boardOf(id).name),
    ...DEGREES.map(([name])=>name),
    ...[AUSPICE_DEFS,ENGRAVING_DEFS,FORMATION_DEFS,SERVICE_DEFS,STONE_DEFS,INSTRUMENT_DEFS,
      INTRINSIC_DEFS,OMEN_DEFS].flatMap(defs=>Object.values(defs).map(def=>def.name)),
    ...Object.values(RELIC_DEFS).filter(r=>!RECEIPT_RELICS.includes(r.id)).flatMap(r=>[r.name,r.fullName ?? r.name]),
  ];
  const taken=new Set(existing.map(normalize));
  const additions=[
    ...Object.values(DEPTHS).flatMap(d=>[d.name,d.relic]),
    ...RECEIPTS.map(r=>r.title),
    ...Object.values(TERMS).map(t=>t.name),
    ...RECEIPT_RELICS.flatMap(id=>{
      const {name,fullName}=RELIC_DEFS[id];
      return fullName && normalize(fullName)!==normalize(name) ? [name,fullName] : [name];
    }),
  ];
  for (const name of additions) {
    expect(taken.has(normalize(name)),name+' is already in use').toBe(false);
    taken.add(normalize(name));
  }
});

beforeEach(() => {
  const map = new Map<string,string>();
  vi.stubGlobal('localStorage', {
    getItem: (k:string) => map.get(k) ?? null,
    setItem: (k:string,v:string) => map.set(k,v),
    removeItem: (k:string) => map.delete(k),
  });
  resetSecrets();
});

it('opens just the joined pair’s ware on the next Attempt, then the punch and the signed page', () => {
  const run = createRun(62,{pool:withHis()});
  for (const id of HIDDEN_RELICS) expect(inPool(run,'relics',id)).toBe(false);
  const earned: RelicId[] = [];
  for (const i of [2,4,5,0,1,3,6,7]) {
    const pair = RECEIPTS[i];
    const id = RECEIPT_RELICS[i];
    if (pair) noteSecrets(halfKey(pair.right));
    expect(spokenOf(id)).toBe(false);
    noteSecrets(pair ? halfKey(pair.left) : i === 6 ? pressKey : paidKey);
    resetSecrets();
    earned.push(id);
    expect(spokenOf(id)).toBe(true);
    expect(receiptRelics(secrets()).sort()).toEqual(earned.slice().sort());
    expect(withHis({relics:[],inscriptions:[],engravings:[]})!.relics.slice().sort()).toEqual(earned.slice().sort());
    expect(inPool(run,'relics',id)).toBe(false);
    expect(inPool(createRun(62,{pool:withHis(),degree:0}),'relics',id)).toBe(true);
  }
});

function plain(...relics:RelicId[]):GameState {
  const g = asOrdinary(createRun(24,{keepsakes:false,challenges:false}));
  const stones = allStones(g).map(s => ({...s,color:'red' as const,type:'ordinary' as const,baseValue:20}));
  return {...g,hand:stones.slice(0,4),bag:stones.slice(4),actions:24,auspices:[],relics,target:999999,targetExact:'999999'};
}
function play(g:GameState,...positions:number[]) {
  for (const pos of positions) {
    const result = placeStone(g,0,pos);
    expect(result.ok).toBe(true);
    expect(result.score).toEqual(previewPlace(g,0,pos));
    g=result.state;
  }
  return g;
}

it('refunds the first slide only when it scores, including on the last action',()=>{
  const g = play(plain('borrowed-minute'),0,1,3);
  const hit = moveStone({...g,actions:1},3,2);
  expect(hit.state.actions).toBe(1);
  expect(hit.state.phase).toBe('playing');
  expect(hit.extraActions).toEqual([{ relic:'borrowed-minute', count:1 }]);
  const miss = moveStone(g,3,4);
  expect(miss.state.actions).toBe(g.actions-1);
  const back = moveStone(miss.state,4,3);
  expect(moveStone(back.state,3,2).state.actions).toBe(g.actions-3);
});

it('presses the first discarded stone itself, before a Pelican can return it',()=>{
  const g = plain('pressed-flower','pressed-flower');
  const a = discardStone(g,0).state;
  expect(a.discard[0]).toMatchObject({id:g.hand[0].id,baseValue:50});
  expect(a.hand[0].baseValue).toBe(20);
  expect(discardStone(a,1).state.discard[1].baseValue).toBe(20);
  expect(g.hand[0].baseValue).toBe(20);
  const b = discardStone(plain('the-pelican','pressed-flower'),0).state;
  expect(b.hand.at(-1)?.baseValue).toBe(70);
});

it('records only the growth that fits before the Pelican returns a capped stone',()=>{
  const g=plain('pressed-flower','the-pelican');
  g.hand[0].baseValue=Number.MAX_SAFE_INTEGER-4;
  const result=discardStone(g,0);
  expect(result.discard?.growth).toMatchObject([{stoneId:g.hand[0].id,amount:4}]);
  expect(result.state.hand.at(-1)?.baseValue).toBe(Number.MAX_SAFE_INTEGER);
  expect(result.state.discard).toHaveLength(0);
});

it('counts the current move on the Silvered Edge and books Restorations for later Measures',()=>{
  const a=play(plain('silvered-edge','unfinished-sum'),0,1,2);
  const b=moveStone(a,2,3).state;
  const forecast=previewMove(b,3,2);
  const hit=moveStone(b,3,2);
  expect(hit.score).toEqual(forecast);
  expect(hit.score?.mills[0].multipliers).toContainEqual(expect.objectContaining({relic:'silvered-edge',factor:2}));
  expect(hit.state.lineSums).toBeUndefined();
  const line=hit.score!.mills[0].millId;
  expect(hit.state.memory.sumGains?.[line]).toBe(10);
  const next=leaveShop(setTarget(hit.state,0));
  expect(next.memory.silverMoves).toBeUndefined();
  expect(next.lineSums?.[line]).toBe(10);
  const end=play({...next,auspices:[],target:999999,targetExact:'999999'},0,1);
  expect(previewPlace(end,0,2)?.mills[0].flats).toContainEqual(expect.objectContaining({relic:'unfinished-sum',amount:10}));
});

it('pays the Third Wick once per three distinct lines, never for a repeat',()=>{
  const a=play(plain('third-wick'),0,1);
  const hit=placeStone({...a,scoredLines:[3,4]},0,2);
  expect(hit.extraActions).toEqual([{relic:'third-wick',count:1}]);
  const b=moveStone(hit.state,2,3).state;
  expect(moveStone(b,3,2).extraActions).toBeUndefined();
});

it('waits through quiet turns, doubles the entire next score once and matches the reckoning',()=>{
  const g=play(discardStone(plain('cold-ember'),0).state,0,1);
  const cold=placeStone(g,0,2);
  const plainScore=placeStone({...g,relics:[]},0,2);
  expect(cold.score).toEqual(previewPlace(g,0,2));
  expect(BigInt(cold.score!.exact!)).toBe(2n*BigInt(plainScore.score!.exact!));
  expect(totalOf(reckon(cold))).toBe(BigInt(cold.score!.exact!));
  expect(cold.state.memory.emberReady).toBe(false);
  expect(discardStone(cold.state,0).state.memory.emberReady).toBe(false);
});

it('punches only a new line after six different lines have scored',()=>{
  const g=play(plain('brass-punch'),0,1);
  for(const [scoredLines,active] of [[[1,2,3,4,5],false],[[1,2,3,4,5,6],true],[[0,1,2,3,4,5,6],false]] as const) {
    const score=previewPlace({...g,scoredLines:[...scoredLines]},0,2);
    expect(score!.relics.includes('brass-punch')).toBe(active);
  }
});

it('teaches one weakest stone half the highest base, rounded down, once even across a restart',()=>{
  const g=setTarget(plain('next-pupil'),0);
  g.bag[0].baseValue=7;
  g.bag[1].baseValue=57;
  const next=leaveShop(g);
  const read=(s:GameState)=>allStones(s).find(v=>v.id===g.bag[0].id)!.baseValue;
  expect(read(g)).toBe(7);
  expect(read(next)).toBe(35);
  expect(allStones(restartRound(next)).map(s=>s.baseValue).sort()).toEqual(allStones(next).map(s=>s.baseValue).sort());
});

it.each(RECEIPT_RELICS)('can deal, buy and resume %s in an ordinary Workshop', id=>{
  const small={relics:[id],inscriptions:[],engravings:[]};
  let g = setTarget(createRun(1,{keepsakes:false,pool:small}),0);
  for (let seed=2; !g.shop?.relics.length && seed<=20; seed++) {
    g=setTarget(createRun(seed,{keepsakes:false,pool:small}),0);
  }
  expect(g.degree).toBe(0);
  expect(g.shop?.relics[0].id).toBe(id);
  const bought=buyRelic({...g,money:100},0);
  expect(bought.ok).toBe(true);
  const game=leaveShop(bought.state);
  expect(saveAttempt({game,playlog:createPlaylog(),actionCount:0,chain:0,chainHeld:false,bestChain:0,purchases:1})).toBe(true);
  const loaded=loadAttempt()!.game;
  expect(loaded.relics).toContain(id);
  expect(loaded.pool).toEqual(small);
});

it('draws one unique, pinned illustration for each prize and a seal for each set of terms',()=>{
  const pictures = ALL_DEPTH_IDS.map(treasureArt);
  expect(new Set(pictures).size).toBe(13);
  for (const svg of pictures) {
    expect(svg).not.toMatch(/undefined|NaN|data-odd=/);
    expect(svg.match(/class="relic-pin"/g)).toHaveLength(1);
    expect(svg.match(/class="odd"/g)).toHaveLength(1);
  }
  expect(new Set((Object.keys(TERMS) as Term[]).map(termSeal)).size).toBe(11);
});
