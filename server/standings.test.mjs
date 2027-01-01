import { test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { standings } from './standings.mjs';
import { challenge } from '../src/daily.ts';
import { solveDay } from './solver-check.mjs';

test('register, replay, publish once, seal other players until rollover', async t => {
  let day = '2026-12-31';
  const server = standings(':memory:', () => new Date(day));
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => server.close());
  const call = (player, body, query='') =>
    fetch('http://127.0.0.1:' + server.address().port + '/api/standings?' + query, {
      method: body ? 'POST' : 'GET', body: JSON.stringify(body),
      headers: { Authorization: 'Bearer ' + player.repeat(64) },
    });
  const setup = challenge(day);
  const register = async player => (await (await call(player,setup,'start=1')).json()).ticket;
  const ticket = await register('a');
  assert.ok(ticket);
  assert.equal(await register('a'),ticket);
  const route = solveDay(day);
  assert.ok(route);
  const win = {...setup,...route,ticket};
  const deal={...setup,degree:0};
  const more=[{op:'continueEndless',args:[]},{op:'leaveShop',args:[]}];
  const next=more.reduce(advance,route.steps.reduce(advance,opening(day,deal)));
  const extended=[...route.steps,...more,...playOut(next)];
  assert.throws(()=>inspectRun(day,extended));
  const normal=inspectRun(day,route.steps,deal);
  const endless=inspectRun(day,extended,deal);
  assert.equal(endless.stats.endless,10);
  assert.deepEqual(endless.scores,normal.scores);
  assert.ok(normal.stats.actions>0 && normal.stats.purchases.length && Object.keys(normal.stats.forms).length);
  const db=new DatabaseSync(':memory:');
  try{
    const ledger=career(db),seeded=ledger.start(day,'a',deal);
    const find=()=>ledger.find(seeded.ticket,'a');
    assert.ok(ledger.publish(find(),day,normal,JSON.stringify(route.steps)));
    assert.ok(!ledger.publish(find(),day,endless,JSON.stringify(extended.slice(1))));
    assert.ok(ledger.publish(find(),day,endless,JSON.stringify(extended)));
    ledger.query(new URLSearchParams('boardType=endless'),'a',day,(code,d)=>{
      assert.equal(code,200);assert.equal(d.rows[0].value,10);
    });
  }finally{db.close();}
  const forged = {...win,scores:Array(9).fill('90071992547409920000')};
  assert.equal((await call('a',forged)).status,422);
  assert.equal((await call('b',win)).status,403);
  for (const steps of [[], win.steps.slice(0,-1), [...win.steps,win.steps[0]],
    [{op:'grantMoney',args:[100]}], [{op:'placeStone',args:[{},1]}],
    [{op:'__proto__',args:[]}], [{op:'buyAction',args:[]}], [{op:'placeStone',args:[0,-1]}]]) {
    assert.equal((await call('a',{...win,steps})).status,422);
  }
  const [one,two] = await Promise.all([call('a',win),call('a',win)]);
  assert.equal(one.status,200);
  assert.equal(two.status,200);
  const { rows } = await one.json();
  assert.equal(rows.length,1);
  assert.equal(rows[0].kept,9);
  assert.equal(rows[0].mine,1);
  assert.equal((await call('a',{...win,steps:win.steps.slice(1)})).status,409);
  const query = 'replay='+rows[0].id;
  assert.equal((await call('b',undefined,query)).status,404);
  assert.deepEqual((await (await call('a',undefined,query)).json()).steps,win.steps);
  const b = await register('b');
  assert.equal((await call('b',{...win,ticket:b})).status,200);
  day = '2027-01-01';
  assert.equal((await call('b',win)).status,422);
  assert.deepEqual((await (await call('b')).json()).rows,[]);
  for (const scope of ['yesterday','all']) {
    const list = (await (await call('b',undefined,'scope='+scope)).json()).rows;
    assert.deepEqual(list.map(r=>r.mine),[0,1]);
  }
  assert.deepEqual((await (await call('b',undefined,query)).json()).steps,win.steps);
});

import { advance, opening, inspectRun } from '../.balance/verifier.mjs';
import { DatabaseSync } from 'node:sqlite';
import { career } from './career.mjs';
import { rules } from '../src/daily.ts';

function playOut(state){
  const steps=[];
  for(let turn=0;turn<100&&state.phase==='playing';turn++){
    const choices=[{op:'discardStone',args:[0]},...state.board.map((_,i)=>({op:'placeStone',args:[0,i]}))];
    for(const step of choices){
      try{state=advance(state,step);}catch{continue;}
      steps.push(step);
      break;
    }
  }
  assert.equal(state.phase,'defeat');
  return steps;
}

test('ranked registration binds the deal, replay and profile to one publisher',async t=>{
  const server=standings(':memory:');
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  t.after(()=>server.close());
  const call=(query,data,who='a')=>fetch('http://127.0.0.1:'+server.address().port+'/api/standings?'+query,{
    method:data?'POST':'GET',headers:{Authorization:'Bearer '+who.repeat(64)},body:JSON.stringify(data)});
  const setup={rules,board:'classic',instrument:'astrolabe',degree:18};
  const start='ranked=1&start=1';
  assert.equal((await call(start,{...setup,degree:19})).status,422);
  assert.equal((await call(start,{...setup,board:'other'})).status,422);
  const {day,ticket,deal}=await (await call(start,setup)).json();
  assert.equal(deal.degree,18);
  const steps=playOut(opening(day,deal));
  const data={rules,ticket,steps,stats:{best:'9999999'},victory:true};
  const submit='ranked=1';
  assert.equal((await call(submit,data,'b')).status,403);
  assert.equal((await call(submit,{...data,steps:steps.slice(1)})).status,422);
  const {id}=await (await call(submit,data)).json();
  assert.ok(id<0);
  assert.equal((await (await call(submit,data)).json()).id,id);
  const {profile}=await (await call('profile=me')).json();
  assert.equal(profile.attempts,1);
  assert.equal(profile.daily,0);
  assert.equal(profile.wins,0);
  assert.notEqual(profile.records.action.value,'9999999');
  const pub=await (await call('profile='+profile.name,undefined,'b')).text();
  assert.ok(!pub.includes(ticket));
  assert.equal(JSON.parse(pub).profile.name,profile.name);
  const film=await (await call('replay='+id,undefined,'b')).json();
  assert.deepEqual(film.deal,deal);
  assert.deepEqual(film.steps,steps);
  assert.equal((await call('boardType=formation&filter=bogus')).status,400);
});

test('calendar cutoffs, exact totals, streak breaks, current day seal and one place per player',()=>{
  const db=new DatabaseSync(':memory:');
  try{
    const ledger=career(db),me='a'.repeat(64),other='b'.repeat(64);
    const day='2027-01-05'; // Tuesday
    const query=(q,date=day)=>ledger.query(new URLSearchParams(q),me,date,(code,result)=>{
      assert.equal(code,200);return result;
    });
    const win={victory:true,scores:Array(9).fill('9007199254740993'),
      stats:{best:'23',actions:68,forms:{simple:'22'},purchases:['ouroboros'],build:['ouroboros'],endless:0}};
    ledger.daily('2026-12-31',me,1,win);
    ledger.daily('2027-01-01',me,2,win);
    ledger.daily('2027-01-04',me,3,win);
    ledger.daily(day,me,4,{...win,victory:false,scores:['10']});
    ledger.daily(day,other,5,win);
    const week=query('boardType=week').rows;
    assert.equal(week[0].value,String(9007199254740993n*9n+10n));
    assert.deepEqual([week[0].starts,week[0].wins,week[0].average],[2,1,1.5]);
    assert.equal(query('boardType=month').rows[0].starts,3);
    assert.equal(query('boardType=streak').rows[0].value,2);
    const {profile}=query('profile=me');
    assert.deepEqual(profile.victory,{current:0,longest:2});
    assert.deepEqual(profile.participation,{current:2,longest:2});
    assert.equal(profile.builds.length,3);
    assert.equal(profile.relics[0][1],3);
    assert.equal(profile.history.at(-1).rank,2);
    assert.equal(query('profile=me','2027-01-06').profile.builds.length,4);
    for(const key of ['degree','all','efficiency','measure','action','formation&filter=simple']){
      const rows=query('boardType='+key).rows;
      assert.deepEqual(rows.map(x=>x.percentile),[100,0]);
    }
    const deal=challenge(day);
    for(const kind of ['board','instrument'])assert.equal(query('boardType='+kind+'&filter='+deal[kind]).rows.length,2);
  }finally{db.close();}
});
