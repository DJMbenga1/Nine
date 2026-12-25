// Separate stress tests. Never mix forced continuations with actual wins.
import { BOARD_IDS } from '../../src/game/board';
import { INSTRUMENT_IDS } from '../../src/game/instruments';
import { createRun, grantRelic, leaveShop, setHoldRound, setTarget } from '../../src/game/game';
import { playGreedy, setRecorder, shopNaively } from './bots';
import { emptyStats, tally } from './simulate';
import type { RelicId } from '../../src/game/types';
const arms: Record<string,RelicId[]> = {
  bare:[],glass:['glass-house'],tripod:['the-tripod'],pair:['glass-house','the-tripod'],
  isolation:['isolation'],safe:['isolation','the-tripod'],opening:['glass-house','opening-move'],
  steady:['master-mason','opening-move'],chalk:['chalk'],mason:['master-mason'],low:['low-tide'],
  crossroads:['crossroads'],apprentice:['apprentice']
};
for(let i=0;i<32;i++){
  const seed=(1239861387+Math.imul(i,2654435761))>>>0;
  for (const [arm,ids] of Object.entries(arms)){
    let s=createRun(seed,{keepsakes:false});
    for(const id of ids)s=grantRelic(s,id);
    if(s.relics.length!==ids.length)throw Error(arm);
    for(let r=1;r<=6;r++){
      const stats=emptyStats(),counts={};
      setRecorder(a=>tally(stats,counts,a));
      s=playGreedy(setTarget(setHoldRound(s,true),0),undefined,true);
      setRecorder(null);
      console.log(JSON.stringify({seed,arm,r,score:Number(s.scoreExact||s.score),counts}));
      if(s.phase!=='shop')throw Error(s.phase);
      s=leaveShop(s);
    }
  }
  console.error('pairs',i);
}
for(let i=0;i<8;i++){
  const seed=(1239861387+Math.imul(i,2654435761))>>>0;
  for (const board of BOARD_IDS)for(const instrument of INSTRUMENT_IDS){
    let s=createRun(seed,{board,instrument});
    for(let r=1;r<=9;r++){
      const target=s.target;
      s=playGreedy(setTarget(setHoldRound(s,true),0),undefined,true);
      console.log(JSON.stringify({seed,board,instrument,r,target,score:Number(s.scoreExact||s.score),cash:s.money}));
      if(r<9){
        if(s.phase!=='shop')throw Error(s.phase);
        s=leaveShop(shopNaively(s,6).state);
      }
    }
  }
  console.error('ceilings',i);
}
