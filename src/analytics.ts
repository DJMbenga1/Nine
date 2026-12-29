import { storage } from './storage';
import { FORMATION_IDS } from './game/defs';
import type { GameState } from './game/types';
import type { Playlog } from './playlog';

const config=(import.meta as ImportMeta & {env:{VITE_STANDINGS_URL?:string}}).env;
const endpoint=config.VITE_STANDINGS_URL?.replace(/\/standings$/, '/analytics') || '/api/analytics';
const consent='ninefold-analytics-consent', pending='ninefold-analytics-queue', last='ninefold-analytics-last';
const uuid=()=>crypto.randomUUID();
const windowMs=300000;
type Mode='daily'|'regular';
type Measure={
  score:string; kept:boolean; omens:string[]; build:string; relics:string[];
  // Completions, owned Mastery and Breakthrough tier at the close of the Measure.
  formations:Record<string,number[]>;
};
export interface Sample {
  localConsent:string; id:string; mode:Mode; board:string; instrument:string; degree:number;
  measures:Measure[]; offered:string[]; bought:string[]; entry?:{build:string;relics:string[]};
  done?:boolean;
}
type Envelope={time:number; data:object};
let flushing=false;
function read<T>(key:string,fallback:T):T {
  try {return JSON.parse(storage().getItem(key)??'null')??fallback;} catch {return fallback;}
}
function enabled() {try {return storage().getItem(consent);} catch {return null;}}
function enqueue(data:object) {
  const q=read<Envelope[]>(pending,[]);
  storage().setItem(pending,JSON.stringify([...q.slice(-19),{time:Date.now(),data}]));
  void flush();
}
export async function flush() {
  if (flushing || !enabled()) return;
  flushing=true;
  try {
    const permission=enabled();
    while(permission && permission===enabled()) {
      const item=read<Envelope[]>(pending,[])[0];
      if(!item) break;
      if(Date.now()-item.time<86400000) {
        const r=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},
          credentials:'omit',referrerPolicy:'no-referrer',keepalive:true,signal:AbortSignal.timeout(8000),
          body:JSON.stringify(item.data)});
        if(!r.ok && ![400,413,422].includes(r.status)) break;
      }
      if(permission!==enabled()) break;
      const q=read<Envelope[]>(pending,[]);
      if(JSON.stringify(q[0])===JSON.stringify(item)) storage().setItem(pending,JSON.stringify(q.slice(1)));
    }
  } catch { /* Retry locally on the next visit or connection. */ }
  finally {flushing=false;}
}

export function beginSample(log:Playlog,g:GameState,mode:Mode) {
  try {
    const localConsent=enabled();
    if(!localConsent || g.lesson || g.endless) return;
    const previous=read<{id:string;time:number}|null>(last,null);
    storage().removeItem(last);
    if(previous && Date.now()>=previous.time && Date.now()-previous.time<=windowMs)
      enqueue({id:previous.id,restarted:true});
    log.sample={id:uuid(),localConsent,mode,board:g.boardId,instrument:g.instrumentId,
      degree:g.degree??0,measures:[],offered:[],bought:[]};
  } catch { /* Analytics must never prevent play. */ }
}
function buildOf(g:GameState) {
  const top=Math.max(0,...FORMATION_IDS.map(id=>g.formationCounts[id]||0));
  const leaders=FORMATION_IDS.filter(id=>g.formationCounts[id]===top);
  return top && leaders.length===1 ? leaders[0] : 'mixed';
}
export function recordSample(log:Playlog,g:GameState,abandon=false) {
  const s=log.sample;
  if(!s || s.done || g.endless) return;
  if(s.localConsent!==enabled()) {delete log.sample;return;}
  try {
    if(g.phase==='playing' && !s.entry) s.entry={build:buildOf(g),relics:[...new Set(g.relics)]};
    if(g.shop) {
      for(const offer of [...g.shop.relics,...g.shop.bonus??[]])
        if(!offer.sold && !s.offered.includes(offer.id)) s.offered.push(offer.id);
    }
    const row=log.measures[g.round-1];
    if(row && s.entry && s.measures.length===g.round-1 && g.phase!=='playing') {
      const formations:Measure['formations']={};
      for(const id of FORMATION_IDS) {
        const count=g.formationCounts[id]||0, level=g.mastery[id]||1, tier=g.progress?.breakthroughs[id]||0;
        if(count || level>1 || tier) formations[id]=[count,level,tier];
      }
      s.measures.push({...s.entry,score:row.score,kept:row.kept,omens:[...new Set(row.omens??[])],formations});
      delete s.entry;
    }
    if(!abandon && g.phase!=='victory' && g.phase!=='defeat') return;
    s.done=true;
    const {localConsent,entry,done,...summary}=s;
    const outcome=abandon?'abandon':g.phase;
    if(!abandon) storage().setItem(last,JSON.stringify({id:s.id,time:Date.now()}));
    enqueue({...summary,outcome});
  } catch {delete log.sample;}
}

export function analyticsDialog() {
  const d=document.createElement('dialog');
  d.className='observance';
  d.setAttribute('aria-label','Gameplay analytics');
  d.innerHTML=`<h2>Gameplay analytics</h2>
    <p>Help balance Ninefold by sharing summaries of future regular and daily Attempts. This is optional.</p>
    <p>Summaries include board, instrument, Degree, outcome, Measure scores, Omens, formations, Mastery, relics offered and bought, and whether you start again within five minutes.</p>
    <p>Each Attempt gets a random ID. No name, account, seed, device ID or replay is included. Reports are kept for up to 90 days. Unsent reports retry for up to one day.</p>
    <p>Turning this off clears queued reports and stops future collection. Daily leaderboard submissions are separate.</p>
    <p role="status"></p><button class="enter"></button> <button class="dismiss" aria-label="Close">×</button>`;
  const action=d.querySelector<HTMLButtonElement>('.enter')!;
  const status=d.querySelector('p[role]')!;
  function update() {
    action.textContent=enabled()?'Turn off sharing':'Share gameplay summaries';
    status.textContent=enabled()?'Sharing is on':'Sharing is off';
  }
  action.onclick=()=>{
    try {
      if(enabled()) {for(const key of [consent,pending,last]) storage().removeItem(key);}
      else storage().setItem(consent,uuid());
      update();
    } catch {status.textContent='Could not save the preference on this device.';}
  };
  d.querySelector<HTMLButtonElement>('.dismiss')!.onclick=()=>d.close();
  d.onclose=()=>d.remove();
  update();document.body.append(d);d.showModal();
}
