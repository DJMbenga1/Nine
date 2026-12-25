// Static sequence from the Classic benchmark. Score all pairs and their single-item controls.
import { RELIC_IDS, relicPrice } from '../../src/game/defs';
import { emptyBoard } from '../../src/game/board';
import { evaluateTransition } from '../../src/game/scoring';
import type { RelicId, Stone } from '../../src/game/types';
const steps = [[0,1,2],[8,9,10],[16,17,18]];
// Keep the same fourteen stones in the collection on all three actions.
const collection: Stone[] = [...steps.flat(),3,4,5,6,7].map((p,i)=>({
  id:'s'+p,baseValue:10,color:i>=11?'green':i>=9||p>=8&&p<=10?'blue':'red',type:'ordinary',
}));
const score=(relics:RelicId[])=>steps.map((line,i)=>{
  const board=emptyBoard();
  for(const p of steps.slice(0,i+1).flat())board[p]=collection.find(s=>s.id==='s'+p)!;
  const previousCompleted=[0,4].slice(0,i);
  return evaluateTransition({board,collection,relics,previousCompleted,scoredLines:previousCompleted,
    action:'place',placedStoneId:'s'+line[2],movedStoneId:null,millUpgrade:0,firstMillScored:i>0,
    mastery:{simple:3},breakthroughs:{simple:1}}).points;
});
const sum=(a:number[])=>a.reduce((x,y)=>x+y,0);
const base=sum(score([])), single=RELIC_IDS.map(id=>sum(score([id])));
console.log('a,b,price,base,aloneA,aloneB,first,second,third,total,interaction');
RELIC_IDS.forEach((a,i)=>RELIC_IDS.slice(i+1).forEach((b,j)=>{
  const pair=score([a,b]), k=i+j+1;
  console.log([a,b,relicPrice(a)+relicPrice(b),base,single[i],single[k],...pair,sum(pair),sum(pair)-single[i]-single[k]+base].join(','));
}));
