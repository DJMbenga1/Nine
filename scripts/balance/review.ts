// Offline audit of the default balance. Bundle using the command in docs/eight-audits.md.
import { BOARD_IDS } from '../../src/game/board';
import { INSTRUMENT_IDS } from '../../src/game/instruments';
import { FORMATION_IDS, nextBreakthrough, DEFAULT_BALANCE } from '../../src/game/defs';
import { createRun, endRound, holdsMeasure, leaveShop, measureOf, restockShop, continueEndless } from '../../src/game/game';
import { playGreedy, purchases, setRecorder, shopRandomly } from './bots';
import { tally, emptyStats } from './simulate';

const [mode='grid', n='1', offset='0'] = process.argv.slice(2);
console.error(DEFAULT_BALANCE, BOARD_IDS, INSTRUMENT_IDS);
for(let i=+offset;i<+offset + +n;i++){
  const seed=i===0?1239861387:(1239861387+Math.imul(i,2654435761))>>>0;
  for(const board of BOARD_IDS) for(const instrument of INSTRUMENT_IDS){
    if(mode==='focus' && (board!=='classic'||instrument!=='astrolabe'))continue;
    for(const policy of mode==='grid'?['mix']:mode==='focus'?['mix','study','relic','reroll','trigger']:['none','random']){
      let s=createRun(seed,{board,instrument});
      for(let r=1;r<=14;r++){
        const {target,actions,relics,mastery}=s;
        const omens=measureOf(s)?.omens;
        const stats=emptyStats();
        const counts={};
        setRecorder(a=>tally(stats,counts,a));
        s=playGreedy(s,undefined,true);
        setRecorder(null);
        if(s.phase==='playing'&&!s.holdRound&&holdsMeasure(s))s=endRound(s);
        const win=s.phase==='victory'||s.phase==='shop';
        const score=Number(s.scoreExact||s.score), left=s.actions;
        if(s.phase==='victory')s=continueEndless(s);
        const cash=s.money, tiers=s.progress!.breakthroughs;
        const eligible=FORMATION_IDS.filter(id=>s.mastery[id]>=(nextBreakthrough(tiers[id])?.level??Infinity)).map(id=>id+':'+(tiers[id]+1));
        const shelves:string[][]=[], bought:string[]=[];
        if(win && r<14){
          for(let j=0;j<9;j++){
            const options=purchases(s);
            const shop=s.shop!;
            if(j===0||bought.at(-1)?.startsWith('roll:'))shelves.push([
              ...shop.mastery.map(o=>o.id+':'+(o.type==='breakthrough'?tiers[o.id]+1:o.type??'study')),
              ...shop.relics.map(o=>'R:'+o.id),...(shop.bonus ?? []).map(o=>'B:'+o.id),
              ...shop.stones.map(o=>'I:'+o.type),...shop.stock.map(o=>'S:'+o.stone.intrinsic),
              ...shop.engravings.map(o=>'E:'+o.id),...shop.services.map(o=>'V:'+o.id)]);
            if(policy==='none')break;
            if(policy==='random'){
              const res=shopRandomly(s,6);
              s=res.state;
              for(const p of res.log.bought)bought.push(p.kind+':'+p.id+':'+p.price);
              break;
            }
            const priority=(p:typeof options[number])=>{
              const [id,k]=p.id.split(':');
              if(policy==='relic'&&p.kind==='relic')return 100;
              if(p.kind==='study'){
                if(k==='breakthrough')return policy==='study'||id==='simple'?90:40;
                if(policy==='study')return 80;
                if(id==='simple')return 70;
                return k==='advanced'?35:10;
              }
              if(p.kind==='relic')return 50;
              if(p.kind==='inscription')return 30;
              if(p.kind==='engraving')return 25;
              return p.kind==='stone'?5:15;
            };
            const pick=options.sort((a,b)=>priority(b)-priority(a)).find(p=>p.buy(s).ok);
            if(shelves.length===1 && j===0 && (policy==='reroll'||(policy==='trigger'&&(!pick||priority(pick)<50)))){
              const roll=restockShop(s);
              if(roll.ok){bought.push('roll:'+(s.money-roll.state.money));s=roll.state;continue}
            }
            if(!pick)break;
            bought.push(pick.kind+':'+pick.id+':'+pick.price);
            s=pick.buy(s).state;
          }
        }
        console.log(JSON.stringify({seed,board,instrument,policy,r,target,actions,left,omens,win,score,cash,remaining:s.money,eligible,shelves,bought,relics,mastery,tiers,forms:stats.formations}));
        if(!win)break;
        s=leaveShop(s);
      }
    }
  }
  console.error('seed',i,Date.now());
}
