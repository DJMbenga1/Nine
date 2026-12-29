import { readFileSync } from 'node:fs';
import { createHash, timingSafeEqual } from 'node:crypto';
import { catalog as c } from '../.balance/catalog.mjs';

const day=86400000;
const own=(o,k)=>typeof k==='string' && Object.hasOwn(o,k);
const shape=(o,keys)=>o && typeof o==='object' && !Array.isArray(o) && Object.keys(o).length===keys.length && keys.every(k=>own(o,k));
const num=(v,max)=>Number.isSafeInteger(v)&&v>=0&&v<=max;
const ids=(list,dict,max=256)=>Array.isArray(list)&&list.length<=max&&list.every(k=>own(dict,k));
const unique=list=>new Set(list).size===list.length;
function valid(r) {
  if (!r || typeof r.id!=='string'||!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(r.id)) return false;
  if (r.restarted===true) return shape(r,['id','restarted']);
  if(!shape(r,['id','mode','board','instrument','degree','measures','offered','bought','outcome']) ||
    !['regular','daily'].includes(r.mode)||!own(c.board,r.board)||!own(c.instrument,r.instrument)||!num(r.degree,18)||
    !ids(r.offered,c.relic,512)||!unique(r.offered)||!ids(r.bought,c.relic)||!['victory','defeat','abandon'].includes(r.outcome)) return false;
  const m=r.measures;
  if(!Array.isArray(m)||m.length>9||(r.outcome==='victory'&&m.length!==9)||(r.outcome==='defeat'&&!m.length))return false;
  return m.every((x,i)=>shape(x,['score','kept','omens','build','relics','formations'])&&
    typeof x.score==='string'&&/^(0|[1-9][0-9]{0,127})$/.test(x.score)&&typeof x.kept==='boolean'&&
    (x.kept || (r.outcome==='defeat' && i===m.length-1))&&ids(x.omens,c.omen,4)&&unique(x.omens)&&
    (x.build==='mixed'||own(c.formation,x.build))&&ids(x.relics,c.relic,96)&&unique(x.relics)&&
    x.formations&&typeof x.formations==='object'&&!Array.isArray(x.formations)&&
    Object.entries(x.formations).every(([k,t])=>own(c.formation,k)&&Array.isArray(t)&&t.length===3&&
      num(t[0],1000000)&&num(t[1],1000000)&&t[1]>0&&num(t[2],3)));
}
const get=(m,key,init)=>{if(!m.has(key))m.set(key,init);return m.get(key);};
const mean=(sum,n)=>n?Number(sum)/n:null;
const rate=(a,b)=>b?Math.round(1000*a/b)/10:null;
function report(rows,now,params) {
  const boards=new Map(), devices=new Map(), measures=new Map(), builds=new Map(), omens=new Map(),
    relics=new Map(), forms=new Map(), pairs=new Map(), activity=new Map();
  let wins=0,ended=0,abandons=0,eligible=0,again=0,peak=0n;
  const group=(map,key,win)=>{const t=get(map,key,{n:0,w:0});t.n++;t.w+=win;};
  const ware=k=>get(relics,k,{seen:0,buyers:0,copies:0});
  for(const row of rows) {
    const r=JSON.parse(row.data);
    if(['mode','degree','board','instrument'].some(k=>params.get(k)&&params.get(k)!==String(r[k])))continue;
    if(r.outcome==='abandon'){abandons++;continue;}
    const win=Number(r.outcome==='victory');
    ended++;wins+=win;
    if(now-row.created>=300000){eligible++;again+=row.again;}
    group(boards,c.board[r.board],win);group(devices,c.instrument[r.instrument],win);
    group(activity,new Date(row.created).toISOString().slice(0,10),win);
    for(const k of new Set([...r.offered,...r.bought]))ware(k).seen++;
    for(const k of new Set(r.bought))ware(k).buyers++;
    for(const k of r.bought)ware(k).copies++;
    const bestPairs=new Map();
    for(const [i,m] of r.measures.entries()){
      const score=BigInt(m.score), round=i+1, loss=Number(!m.kept);
      if(score>peak)peak=score;
      const t=get(measures,round,{n:0,l:0,sum:0n,max:0n});
      t.n++;t.l+=loss;t.sum+=score;if(score>t.max)t.max=score;
      if(m.omens.length) {
        const key=round+' · '+(c.formation[m.build]||'Mixed / tied');
        group(builds,key,loss);
        for(const o of m.omens){
          const x=get(omens,key+'|'+o,{key,o,n:0,l:0}); x.n++;x.l+=loss;
        }
      }
      for(const k of Object.keys(c.formation)){
        const [count,level,tier]=m.formations[k]||[0,1,0];
        const f=get(forms,k,{n:0,used:0,count:0,level:0,tier:0,curve:Array(9).fill(0)});
        f.curve[i]+=level;
        if(i===r.measures.length-1){f.n++;f.used+=Number(count>0);f.count+=count;f.level+=level;f.tier+=Number(tier>0);}
      }
      const held=m.relics.slice().sort();
      for(let j=0;j<held.length;j++)for(let h=0;h<j;h++){
        const key=held[h]+'|'+held[j];
        if(!bestPairs.has(key)||score>bestPairs.get(key).score)bestPairs.set(key,{score,round});
      }
    }
    for(const [key,{score,round}] of bestPairs){
      const pair=get(pairs,key,{n:0,sum:0n,max:-1n,round});
      pair.n++;pair.sum+=score;if(score>pair.max){pair.max=score;pair.round=round;}
    }
  }
  const split=m=>[...m].map(([name,t])=>[name,t.n,t.w,rate(t.w,t.n)]);
  return {ended,wins,abandons,eligible,again,peak:String(peak),boards:split(boards),devices:split(devices),
    activity:split(activity).sort((a,b)=>a[0].localeCompare(b[0])),
    measures:[...measures].map(([k,t])=>[k,t.n,t.l,rate(t.l,t.n),mean(t.sum,t.n),String(t.max)]),
    omens:[...omens.values()].map(({key,o,n,l})=>{
      const all=builds.get(key),other=rate(all.w-l,all.n-n),observed=rate(l,n);
      return [c.omen[o],key,n,l,observed,all.n-n,other,other===null?null:Math.round((observed-other)*10)/10];
    }),
    relics:[...relics].map(([k,t])=>[c.relic[k],t.seen,t.buyers,t.copies,rate(t.buyers,t.seen)]),
    forms:[...forms].map(([k,t])=>[c.formation[k],t.used,t.count,rate(t.used,t.n),t.level/t.n,t.tier,
      ...t.curve.map((v,i)=>v/(measures.get(i+1)?.n||1)||null)]),
    pairs:[...pairs].map(([key,t])=>[key.split('|').map(k=>c.relic[k]).join(' + '),t.n,mean(t.sum,t.n),String(t.max),t.round]),
    filters:{board:c.board,instrument:c.instrument}};
}

const hash=v=>createHash('sha256').update(v).digest();
export function analytics(db,clock,password=process.env.INSIGHTS_PASSWORD) {
  db.exec(`CREATE TABLE IF NOT EXISTS samples (id TEXT PRIMARY KEY, created INTEGER, data TEXT, again INTEGER DEFAULT 0);
    CREATE INDEX IF NOT EXISTS by_date ON samples(created);`);
  const add=db.prepare('INSERT OR IGNORE INTO samples(id,created,data) VALUES(?,?,?)');
  const repeat=db.prepare('UPDATE samples SET again=1 WHERE id=?');
  const read=db.prepare('SELECT created,data,again FROM samples WHERE created>=?');
  const prune=db.prepare('DELETE FROM samples WHERE created<?');
  const clean=()=>prune.run(+clock()-90*day);
  clean();
  const timer=setInterval(clean,3600000).unref();
  const files={'/insights/':['dashboard.html','text/html'],'/insights/app.js':['dashboard.js','text/javascript'],
    '/insights/app.css':['dashboard.css','text/css']};
  let minute=0,count=0;
  const expected=password?.length>=24?hash('Basic '+Buffer.from('keeper:'+password).toString('base64')):null;
  async function handle(req,res,url) {
    const now=+clock();
    const reply=(code,body='',type='text/plain')=>{
      res.writeHead(code,{'Content-Type':type+'; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff',
        'Content-Security-Policy':"default-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'; object-src 'none'",
        'Referrer-Policy':'no-referrer','X-Robots-Tag':'noindex'});res.end(body);
    };
    if(!expected)return reply(404);
    if(url.pathname==='/api/analytics'){
      res.setHeader('Access-Control-Allow-Origin','*');
      res.setHeader('Access-Control-Allow-Headers','Content-Type');
      res.setHeader('Access-Control-Allow-Methods','POST, OPTIONS');
      if(req.method==='OPTIONS')return reply(204);
      if(req.method!=='POST')return reply(405);
      if(Math.floor(now/60000)!==minute){minute=Math.floor(now/60000);count=0;}
      if(++count>600)return reply(429);
      if(!req.headers['content-type']?.startsWith('application/json'))return reply(415);
      let body='';
      for await (const chunk of req){body+=chunk;if(body.length>49152)return reply(413);}
      let r;
      try {r=JSON.parse(body);if(!valid(r))return reply(422);}catch{return reply(400);}
      if(r.restarted)repeat.run(r.id);
      else add.run(r.id,now,JSON.stringify(r));
      return reply(204);
    }
    if(url.pathname==='/insights'){res.setHeader('Location','/insights/');return reply(302);}
    if(!timingSafeEqual(expected,hash(req.headers.authorization||''))){
      res.setHeader('WWW-Authenticate','Basic realm="Ninefold private analytics"');return reply(401);
    }
    if(req.method!=='GET')return reply(405);
    if(url.pathname==='/insights/report'){
      const days=Number(url.searchParams.get('days'));
      const since=now-([1,7,30,90].includes(days)?days:30)*day;
      return reply(200,JSON.stringify(report(read.iterate(since),now,url.searchParams)),'application/json');
    }
    if(!own(files,url.pathname))return reply(404);
    const [file,type]=files[url.pathname];
    return reply(200,readFileSync(new URL(file,import.meta.url)),type);
  }
  return {handle,close:()=>clearInterval(timer)};
}
