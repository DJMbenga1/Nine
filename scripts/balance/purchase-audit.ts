// Offline paired purchase screen. Run with vite-node or bundle for Node with esbuild.
import { createRun, buyEngraving, buyService, buyStock, buyStone, buyRelic, leaveShop, setHoldRound, setTarget } from '../../src/game/game';
import { RELIC_IDS, RELIC_DEFS, SPECIAL_TYPES, STONE_DEFS, ENGRAVING_IDS, ENGRAVING_DEFS } from '../../src/game/defs';
import { INTRINSIC_IDS, INTRINSIC_DEFS, SHOP_RARITY_WEIGHTS } from '../../src/game/intrinsic';
import type { GameState } from '../../src/game/types';
import { playGreedy, setRecorder } from './bots';

function full(s:GameState) {
  const end = playGreedy(setTarget(setHoldRound(s,true),0),undefined,true);
  if (end.phase !== 'shop') throw Error(end.phase);
  return end;
}
for(let i=0;i<12;i++){
  const seed=(1239861387+Math.imul(i,2654435761))>>>0;
  const base=full(createRun(seed,{challenges:false,keepsakes:false}));
  const shop=base.shop!;
  const target=base.bag.slice().sort((a,b)=>base.bag.filter(s=>s.color===b.color).length-base.bag.filter(s=>s.color===a.color).length).find(s=>s.color!=="prismatic" && (!s.intrinsic || s.intrinsic==="stone"))!;
  const stock=INTRINSIC_IDS.map(intrinsic=>{
    const {rarity}=INTRINSIC_DEFS[intrinsic];
    return {sold:false,price:SHOP_RARITY_WEIGHTS.find(row=>row.rarity===rarity)!.price,
      stone:{intrinsic,rarity,baseValue:10,color:target.color,id:'audit',type:'ordinary' as const}};
  });
  function* cases(s:GameState){
    yield ['Control','Skip',s] as const;
    for(const [index,id] of RELIC_IDS.entries())yield ['Relic',RELIC_DEFS[id].name,buyRelic(s,index).state] as const;
    for(const [index,id] of ENGRAVING_IDS.entries())yield ['Engraving',ENGRAVING_DEFS[id].name,buyEngraving(s,index,9,21).state] as const;
    for(const [index,id] of SPECIAL_TYPES.entries())yield ['Inscription',STONE_DEFS[id].name,buyStone(s,index,target.id).state] as const;
    for(const [index,id] of INTRINSIC_IDS.entries())yield ['Nature',INTRINSIC_DEFS[id].name,buyStock(s,index).state] as const;
    yield ['Service','Polish',buyService(s,0,target.id,null).state] as const;
  }
  const start:GameState={...base,money:16,shop:{...shop,stock,
    relics:RELIC_IDS.map(id=>({id,sold:false})),engravings:ENGRAVING_IDS.map(id=>({id,sold:false})),
    stones:SPECIAL_TYPES.map(type=>({type,sold:false})), services:[{id:'polish',sold:false}]}};
  for(const [source,item,bought] of cases(start)){
    if(source!=='Control' && bought.money===16) throw Error(item);
    let current=bought;
    for(let r=2;r<=3;r++){
      let scoring=0,marked=0,cuts=0;
      setRecorder(({score})=>{
        if(!score?.mills.length)return;
        scoring++;
        if(score.relics.some(id=>RELIC_DEFS[id].name===item))marked++;
        cuts+=score.mills.flatMap(m=>m.parts).filter(p=>p.stoneId===target.id).length;
      });
      current=full(leaveShop(current));
      setRecorder(null);
      console.log(JSON.stringify({seed,source,item,price:16-bought.money,r,points:Number(current.scoreExact||current.score),
        cash:current.money,scoring,marked,cuts}));
    }
  }
  console.error(i,Date.now());
}
