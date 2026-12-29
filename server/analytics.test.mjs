import { test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { randomUUID } from 'node:crypto';
import { standings } from './standings.mjs';

async function setup(t, password=randomUUID()) {
  let now=Date.parse('2026-12-29T18:00:00Z');
  const old=process.env.INSIGHTS_PASSWORD;
  process.env.INSIGHTS_PASSWORD=password;
  const server=standings(':memory:',()=>new Date(now));
  if(old===undefined)delete process.env.INSIGHTS_PASSWORD;
  else process.env.INSIGHTS_PASSWORD=old;
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  t.after(()=>server.close());
  const root='http://127.0.0.1:'+server.address().port;
  const get=(path,pass=password)=>fetch(root+'/insights/'+path,{headers:pass?
    {Authorization:'Basic '+Buffer.from('keeper:'+pass).toString('base64')}:{}});
  const post=async data=>(await fetch(root+'/api/analytics',{method:'POST',
    headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})).status;
  return {get,post,advance:ms=>{now+=ms;},report:async(q='')=>(await get('report?'+q)).json()};
}
test('disabled without a strong secret, private assets and report require owner credentials',async t=>{
  const disabled=await setup(t,'');
  assert.equal((await disabled.get('report')).status,404);
  assert.equal(await disabled.post({}),404);
  const {get}=await setup(t);
  for(const path of ['','app.js','app.css','report']){
    assert.equal((await get(path,'')).status,401);
    assert.equal((await get(path,'wrong')).status,401);
    const res=await get(path);
    assert.equal(res.status,200);
    assert.equal(res.headers.get('cache-control'),'no-store');
    assert.equal(res.headers.get('access-control-allow-origin'),null);
  }
});
test('strict summaries, distinct Attempts, matched Omens, restart eligibility and filters',async t=>{
  const {post,report,advance}=await setup(t);
  const relics=['ouroboros','twin-crown'];
  const m={score:'101',kept:false,omens:['short-measure'],build:'simple',relics,formations:{simple:[3,2,1]}};
  const loss={id:randomUUID(),mode:'regular',board:'classic',instrument:'astrolabe',degree:0,
    measures:[m],offered:relics,bought:['ouroboros'],outcome:'defeat'};
  for(const extra of [{seed:9},{board:'unknown'},{measures:[{...m,score:'NaN'}]},{outcome:'victory'}])
    assert.equal(await post({...loss,...extra}),422);
  assert.equal(await post(loss),204);
  assert.equal(await post(loss),204);
  const kept={...m,kept:true,score:'103',omens:['missing-points']};
  assert.equal(await post({...loss,id:randomUUID(),mode:'daily',outcome:'victory',bought:[],
    measures:Array(9).fill(kept)}),204);
  assert.equal(await post({...loss,id:randomUUID(),outcome:'abandon',measures:[]}),204);
  assert.equal(await post({id:loss.id,restarted:true}),204);
  assert.equal((await report()).eligible,0);
  advance(300000);
  const d=await report();
  assert.deepEqual([d.ended,d.wins,d.abandons,d.eligible,d.again],[2,1,1,2,1]);
  assert.ok(!JSON.stringify(d).includes(loss.id));
  assert.deepEqual(d.measures.find(x=>x[0]===1),[1,2,1,50,102,'103']);
  assert.deepEqual(d.pairs[0].slice(1),[2,102,'103',1]);
  assert.deepEqual(d.relics.find(x=>x[0]==='Ouroboros').slice(1),[2,1,1,50]);
  assert.ok(d.omens.some(x=>x[7]===100));
  assert.deepEqual(d.forms.find(x=>x[1]===2).slice(2,8),[6,100,2,2,2,2]);
  assert.equal((await report('mode=daily&degree=0')).ended,1);
  assert.equal((await report('instrument=balance')).ended,0);
  advance(91*86400000);
  assert.equal((await report('days=90')).ended,0);
});
