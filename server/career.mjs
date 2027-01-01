// Public, replay-verified results only. No reads from analytics or local saves.
import { challenge, rules, utcDay } from '../src/daily.ts';
import { catalog } from '../.balance/catalog.mjs';
import { randomInt, randomUUID } from 'node:crypto';

const datePlus=(day,n)=>utcDay(new Date(Date.parse(day)+n*86400000));
const sum=values=>String(values.reduce((s,x)=>s+BigInt(x),0n));
const high=values=>values.reduce((s,x)=>BigInt(x)>BigInt(s)?x:s,'0');
const descending=(a,b)=>BigInt(a)>BigInt(b)?-1:BigInt(a)<BigInt(b)?1:0;
const round=x=>Math.round(x*10)/10;
function groups(rows,key){
  const map=new Map();
  for(const row of rows){
    const k=key(row);
    if(!map.has(k))map.set(k,[]);
    map.get(k).push(row);
  }
  return map;
}
function streak(days,today){
  let previous,run=0,longest=0;
  for(const day of days){
    run=previous && datePlus(previous,1)===day?run+1:1;
    longest=Math.max(longest,run);
    previous=day;
  }
  return {longest,current:previous>=datePlus(today,-1)?run:0};
}
function popular(values){
  return [...groups(values,x=>x)].map(([id,list])=>[id,list.length])
    .sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));
}
function place(rows){
  return rows.map((r,i)=>({...r,rank:i+1,players:rows.length,
    percentile:rows.length===1?100:round(100*(rows.length-i-1)/(rows.length-1))}));
}
function index(rows,today){
  const daily=rows.filter(r=>r.daily);
  const players=groups(rows,r=>r.name);
  const history=new Map();
  for(const [,list] of groups(daily,r=>r.day)){
    const ordered=list.sort((a,b)=>b.kept-a.kept||descending(a.total,b.total)||a.id-b.id);
    for(const r of place(ordered))history.set(r.id,r);
  }
  const week=datePlus(today,-((new Date(today).getUTCDay()+6)%7));
  const month=today.slice(0,7)+'-01';
  const cache=new Map();
  const sequence=new Map(rows.map((r,i)=>[r.id,i]));
  function board(kind,filter){
    if(['instrument','board','formation'].includes(kind)){
      if(!Object.hasOwn(catalog[kind],filter))return null;
    }else if(!['week','month','all','streak','degree','measure','action','efficiency','endless'].includes(kind))return null;
    else filter='';
    const key=kind+':'+filter;
    if(cache.has(key))return cache.get(key);
    const scores=[];
    const order=(a,b)=>(kind==='efficiency'?-1:1)*descending(a.value,b.value)||sequence.get(a.id)-sequence.get(b.id);
    for(const [name,list] of players){
      const days=list.filter(r=>r.daily);
      if(kind==='week'||kind==='month'){
        const period=days.filter(r=>r.day>=(kind==='week'?week:month));
        if(period.length)scores.push({name,id:period.at(-1).id,value:sum(period.map(r=>r.total)),
          starts:period.length,wins:period.filter(r=>r.won).length,
          average:round(period.reduce((s,r)=>s+history.get(r.id).rank,0)/period.length)});
        continue;
      }
      if(kind==='streak'){
        const wins=days.filter(r=>r.won);
        const s=streak(wins.map(r=>r.day),today);
        if(s.longest)scores.push({name,id:wins.at(-1).id,value:s.longest,current:days.at(-1)?.day===today&&!days.at(-1).won?0:s.current});
        continue;
      }
      let best;
      for(const r of list){
        if((kind==='instrument'||kind==='board')&&r[kind]!==filter)continue;
        if((kind==='efficiency'||kind==='degree')&&!r.won)continue;
        if(kind==='endless'&&!r.endless)continue;
        const value=kind==='formation'?r.forms[filter]:kind==='measure'?r.peak:kind==='action'?r.best:
          kind==='degree'?r.degree:kind==='efficiency'?r.actions:kind==='endless'?r.endless:r.total;
        if(value==null)continue;
        const item={name,value,id:r.id,day:r.day,daily:r.daily,kept:r.kept,total:r.total,degree:r.degree};
        if(!best||order(item,best)<0)best=item;
      }
      if(best)scores.push(best);
    }
    const result=place(scores.sort(order));
    cache.set(key,result);
    return result;
  }
  function profile(name){
    const list=players.get(name);
    if(!list)return null;
    const days=list.filter(r=>r.daily);
    const wins=list.filter(r=>r.won).length;
    const visible=list.filter(r=>!r.daily||r.day<today);
    const victory=streak(days.filter(r=>r.won).map(r=>r.day),today);
    if(days.at(-1)?.day===today&&!days.at(-1).won)victory.current=0;
    const records={};
    for(const kind of ['all','measure','action','degree','efficiency','endless']){
      const record=board(kind).find(r=>r.name===name);
      if(record)records[kind]=record;
    }
    const formations={};
    for(const key of Object.keys(catalog.formation)){
      const value=high(list.map(r=>r.forms[key]??'0'));
      if(value==='0')continue;
      const r=list.find(r=>r.forms[key]===value);
      formations[key]={name,value,id:r.id,day:r.day,daily:r.daily};
    }
    return {name,formations,attempts:list.length,wins,winRate:round(100*wins/list.length),records,
      daily:days.length,participation:streak(days.map(r=>r.day),today),victory,
      boards:popular(list.map(r=>r.board)),instruments:popular(list.map(r=>r.instrument)),
      relics:popular(visible.flatMap(r=>r.purchases)).slice(0,8),
      builds:visible.sort((a,b)=>descending(a.total,b.total)).slice(0,5)
        .map(({id,day,board,instrument,degree,build,total,daily})=>({id,day,board,instrument,degree,build,total,daily})),
      history:days.slice(-90).map(r=>{
        const {rank,players,percentile}=history.get(r.id);
        return {rank,players,percentile,id:r.id,day:r.day,total:r.total,daily:true};
      })};
  }
  return {board,profile,week,month};
}

export function career(db){
  db.exec(`CREATE TABLE IF NOT EXISTS honours(
    seq INTEGER PRIMARY KEY, rules TEXT, day TEXT, player TEXT, dailyId INTEGER UNIQUE,
    ticket TEXT UNIQUE, deal TEXT, stats TEXT, moves TEXT);
    CREATE INDEX IF NOT EXISTS honours_version ON honours(rules,seq);`);
  const saveDaily=db.prepare('INSERT INTO honours(rules,day,player,dailyId,stats) VALUES(?,?,?,?,?)');
  const issue=db.prepare('INSERT INTO honours(rules,player,ticket,deal,day) VALUES(?,?,?,?,?)');
  const lookup=db.prepare('SELECT * FROM honours WHERE ticket=? AND player=? AND rules=?');
  const update=db.prepare('UPDATE honours SET day=?,stats=?,moves=? WHERE seq=?');
  const replay=db.prepare('SELECT day,deal,moves FROM honours WHERE seq=? AND rules=? AND moves IS NOT NULL');
  const read=db.prepare('SELECT seq,day,player,dailyId,deal,stats FROM honours WHERE rules=? AND stats IS NOT NULL ORDER BY day,seq');
  const prune=db.prepare('DELETE FROM honours WHERE stats IS NULL AND day<?');
  let snapshot,asOf;
  function get(today){
    if(!snapshot||today!==asOf){
      const rows=read.all(rules).map(r=>{
        const deal=r.dailyId?challenge(r.day):JSON.parse(r.deal);
        const {scores,victory,stats}=JSON.parse(r.stats);
        return {...stats,name:r.player.slice(0,20),day:r.day,id:r.dailyId??-r.seq,daily:!!r.dailyId,
          board:deal.board,instrument:deal.instrument,degree:deal.degree??0,won:victory,
          kept:victory?9:scores.length-1,total:sum(scores),peak:high(scores)};
      });
      snapshot=index(rows,today);
      asOf=today;
    }
    return snapshot;
  }
  return {
    daily(day,player,id,result){
      saveDaily.run(rules,day,player,id,JSON.stringify(result));
      snapshot=null;
    },
    start(day,player,{board,instrument,degree}){
      prune.run(datePlus(day,-30));
      const ticket=randomUUID(),deal={board,instrument,degree,seed:randomInt(4294967296)};
      issue.run(rules,player,ticket,JSON.stringify(deal),day);
      return {ticket,deal,day,rules};
    },
    find:(ticket,player)=>lookup.get(ticket,player,rules),
    publish(row,day,outcome,moves){
      // Only a strict continuation of the already published win can extend it.
      if(row.moves){
        if(row.moves===moves)return true;
        const prior=JSON.parse(row.moves),next=JSON.parse(moves);
        if(!outcome.stats.endless||next[prior.length]?.op!=='continueEndless'||
           JSON.stringify(next.slice(0,prior.length))!==row.moves)return false;
        day=row.day;
      }
      update.run(day,JSON.stringify(outcome),moves,row.seq);
      snapshot=null;
      return true;
    },
    film(id){
      const row=replay.get(-id,rules);
      return row&&{rules,day:row.day,steps:JSON.parse(row.moves),deal:JSON.parse(row.deal)};
    },
    query(params,player,today,send){
      const data=get(today),mine=player.slice(0,20);
      const profile=params.get('profile');
      if(profile!==null){
        const result=data.profile(profile==='me'?mine:profile);
        return result?send(200,{today,rules,profile:result,mine}):send(404,{});
      }
      const rows=data.board(params.get('boardType'),params.get('filter'));
      if(!rows)return send(400,{});
      return send(200,{today,rules,mine,week:data.week,month:data.month,
        rows:rows.filter(r=>r.rank<=100||r.name===mine)});
    }
  };
}
