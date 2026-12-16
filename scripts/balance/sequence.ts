// Same inventory, draw order, final position and nine actions. Only the placement order varies.
import { createRun, placeStone, setHoldRound } from '../../src/game/game';
import type { RelicId, Stone } from '../../src/game/types';
const arms:Record<string,RelicId[]>={bare:[],glass:['glass-house'],tripod:['the-tripod'],pair:['glass-house','the-tripod'],opening:['glass-house','opening-move'],safe:['isolation','the-tripod']};
console.log('colors,arm,plan,first,second,third,total');
for(const colors of ['rbr','rbg']){
  const draw=colors==='rbr'?'rrbrrbrrbggg':'rrbgbrggbrrg';
  const stones=Array.from(draw,(ch,i):Stone=>({id:'s'+i,baseValue:10,type:'ordinary',color:ch==='r'?'red':ch==='b'?'blue':'green'}));
  for(const [arm,relics] of Object.entries(arms))for(const [plan,positions] of Object.entries({
    quick:[0,1,2,8,9,10,16,17,18],prepared:[0,1,8,9,16,17,2,10,18],
  })){
    const fresh=createRun(1239861387,{keepsakes:false,challenges:false});
    let s=setHoldRound({...fresh,hand:stones.slice(0,4),bag:stones.slice(4),relics,
      mastery:{...fresh.mastery,simple:3},progress:{...fresh.progress!,breakthroughs:{...fresh.progress!.breakthroughs,simple:1}}},true);
    const scores:number[]=[];
    for(const p of positions){
      const color=colors[Math.floor(p/8)];
      const i=s.hand.findIndex(st=>st.color[0]===color);
      if(i<0)throw Error([colors,plan,p,s.hand.map(st=>st.color)].join());
      const result=placeStone(s,i,p);
      if(!result.ok)throw Error('illegal');
      if(result.score?.points)scores.push(result.score.points);
      s=result.state;
    }
    if(scores.length!==3)throw Error('wrong sequence');
    console.log([colors,arm,plan,...scores,s.score].join());
  }
}
