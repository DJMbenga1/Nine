import { AttemptSlot } from './attempt';
import { rules } from './daily';
import { storage } from './storage';
import type { Deal, Recording } from './replay';
import { watchReplay } from './watchReplay';
import { cabinetIds } from './found';
import { boardOf } from './game/board';
import { INSTRUMENT_DEFS } from './game/instruments';
import { FORMATION_DEFS, FORMATION_IDS, RELIC_DEFS } from './game/defs';
import { DEGREES } from './game/degrees';
import type { RelicId } from './game/types';

export type Ranked={deal:Deal;day:string;ticket:string};
export const rankedSlot=()=>new AttemptSlot('ninefold-ranked-'+rules);
const pending='ninefold-unpublished-'+rules;
type Slip=Ranked & {steps:Recording['steps']; round:number; won:boolean};
function slips():Slip[]{
  try{return JSON.parse(storage().getItem(pending)||'[]');}catch{return [];}
}
function saveSlips(list:Slip[]){
  try{storage().setItem(pending,JSON.stringify(list));}
  catch{window.alert('This device could not store the ranked result.');}
}
export function finishRanked(run:Ranked,log:Recording|undefined,round:number,won:boolean){
  if(!log?.steps.length){window.alert('This Attempt has no complete recording for verification.');return;}
  saveSlips([{...run,steps:log.steps,round,won},...slips().filter(x=>x.ticket!==run.ticket)].slice(0,10));
}

type Score={name:string;rank:number;players:number;percentile:number;id:number;day:string;daily:boolean;
  value:string|number;total:string;kept:number;degree:number;starts:number;wins:number;average:number;current:number};
type Build=Deal & Score & {build:RelicId[]};
type Streak={longest:number;current:number};
type Profile={name:string;formations:Record<string,Score>;attempts:number;wins:number;winRate:number;daily:number;participation:Streak;victory:Streak;
  boards:[Deal['board'],number][];instruments:[Deal['instrument'],number][];relics:[RelicId,number][];
  builds:Build[];records:Record<string,Score>;history:Score[]};
const titles:Record<string,string>={week:'This week',month:'This month',all:'Highest total',streak:'Winning streak',
  instrument:'Instrument',board:'Board',degree:'Degree',measure:'Best Measure',action:'Best action',
  formation:'Formation',efficiency:'Fewest actions',endless:'Endless'};
function choices():Record<string,string[][]>{
  const {boards,devices}=cabinetIds();
  return {
  board:boards.map(k=>[k,boardOf(k).name]),
  instrument:devices.map(k=>[k,INSTRUMENT_DEFS[k].name]),
  formation:FORMATION_IDS.map(k=>[k,FORMATION_DEFS[k].name]),
  degree:DEGREES.map(([name],i)=>[String(i),i?'Degree '+i+' · '+name:name])
};
}
const number=(n:number|string)=>BigInt(n).toLocaleString();
function el<K extends keyof HTMLElementTagNameMap>(tag:K,text?:string){
  const e=document.createElement(tag);
  if(text!=null)e.textContent=text;
  return e;
}
function button(text:string,run:()=>void){
  const b=el('button',text);b.onclick=run;return b;
}
function selector(type:string){
  const s=el('select');s.setAttribute('aria-label',titles[type]);
  for(const [key,name] of choices()[type])s.add(new Option(name,key));
  return s;
}
function table(root:HTMLElement,head:string[]){
  const t=el('table'),header=t.createTHead().insertRow(),body=t.createTBody();
  for(const label of head)header.append(el('th',label));
  const box=el('div');box.className='scroll-table';box.append(t);root.append(box);
  return (...cells:(string|number|HTMLElement)[])=>{
    const row=body.insertRow();
    for(const value of cells)row.insertCell().append(typeof value==='number'?String(value):value);
    return row;
  };
}
export function careerBook(endpoint:string,identity:()=>string,begin?: (r:Ranked)=>void,initial='all',person='me'){
  const d=el('dialog');d.className='observance career';
  d.setAttribute('aria-label','World standings and practitioner profiles');
  const close=button('×',()=>d.close());close.className='dismiss';close.setAttribute('aria-label','Close');
  const nav=el('nav'),panel=el('section'),status=el('p');status.setAttribute('role','status');
  d.append(close,el('small','NINEFOLD  ·  THE PUBLIC REGISTER'),el('h2','World standings'),nav,status,panel);
  let serial=0,today='',last='all',filter='';
  async function api(query:string,data?:object){
    const res=await fetch(endpoint+'?'+query,{method:data?'POST':'GET',signal:AbortSignal.timeout(12000),
      headers:{Authorization:'Bearer '+identity(),'Content-Type':'application/json'},body:JSON.stringify(data)});
    if(!res.ok)throw Error(res.status===404?'No published records yet.':res.status===422?'The register could not verify this Attempt.':
      res.status===409?'A different ending has already been published.':'Register unavailable. Please try again.');
    const value=await res.json();
    if(value.rules!==rules)throw Error('Update Ninefold to match the register.');
    return value;
  }
  function watch(r:Score){
    if(r.daily&&r.day>=today&&r.name!==mine)return 'Sealed';
    return button('Watch',async()=>{
      try{
        const film=await api('replay='+r.id);
        if(d.open&&/^\d{4}-\d\d-\d\d$/.test(film.day))watchReplay(film.day,film.steps,film.deal);
      }catch{status.textContent='Replay unavailable.';}
    });
  }
  let mine='';
  function ranked(){
    panel.append(el('h3','Ranked Attempt'),el('p','Choose a setup. The server deals a fresh seed. This save is independent of daily and regular play. Ranked play grants no local unlocks. After victory, continue into Endless or conclude.'));
    if(begin){
      const slot=rankedSlot();
      const saved=slot.open()?.playlog.ranked;
      const board=selector('board'),instrument=selector('instrument'),degree=selector('degree');
      const line=el('nav');line.append(board,instrument,degree);panel.append(line);
      if(saved)panel.append(button('Resume ranked Attempt',()=>{d.close();begin(saved);}));
      const start=button('Begin ranked Attempt',async()=>{
        if(slot.changed()){status.textContent='The ranked save changed. Reopen Ranked play.';return;}
        if(slot.hasCheckpoint()&&!confirm('Replace your unfinished ranked Attempt?'))return;
        start.disabled=true;
        const id=serial;
        try{
          const run=await api('ranked=1&start=1',{rules,board:board.value,instrument:instrument.value,degree:Number(degree.value)});
          if(slot.changed())throw Error('The ranked save changed. Reopen Ranked play.');
          if(d.open&&id===serial){d.close();begin(run);}
        }catch(e){status.textContent=(e as Error).message;}
        finally{start.disabled=false;}
      });
      start.className='enter';panel.append(start);
    }
    panel.append(el('h3','Awaiting publication'),el('p','Publishing adds the verified result, build and immediately watchable replay to your public profile. Only the latest ten unpublished ranked results stay on this device. A completed Endless run replaces its original victory.'));
    if(!slips().length)panel.append(el('p','No pending scores.'));
    for(const r of slips()){
      const row=el('p',r.day+' · '+boardOf(r.deal.board).name+' · '+INSTRUMENT_DEFS[r.deal.instrument].name+' · Degree '+r.deal.degree+' · '+(r.won?'Victory':'Measure '+r.round)+' ');
      const send=button('Publish',async()=>{
        const id=serial;
        send.disabled=true;status.textContent='Verifying moves…';
        try{
          await api('ranked=1',{rules,ticket:r.ticket,steps:r.steps});
          saveSlips(slips().filter(s=>s.ticket!==r.ticket||s.steps.length!==r.steps.length));
          if(d.open&&id===serial)void open('profile');
        }catch(e){if(id===serial)status.textContent=(e as Error).message;send.disabled=false;}
      });
      row.append(send);panel.append(row);
    }
  }
  function profile(p:Profile){
    panel.append(button('← Back to standings',()=>void open(last,'me',filter)),
      el('h2',(p.name===mine?'You · ':'Practitioner · ')+p.name.slice(0,8)));
    const base=/^https?:$/.test(location.protocol)?location.origin+location.pathname:
      /^https:\/\//.test(endpoint)?new URL(endpoint).origin+'/':'';
    if(base)panel.append(button('Copy public profile link',async()=>{
      const link=base+'#practitioner='+p.name;
      try{await navigator.clipboard.writeText(link);status.textContent='Profile link copied.';}
      catch{window.prompt('Copy public profile link',link);}
    }));
    const cards=el('div');cards.className='career-cards';
    for(const [label,value] of [['Published',p.attempts],['Victories',p.wins],['Win rate',p.winRate+'%'],
        ['Global rank','#'+p.records.all.rank+' / '+p.records.all.players],['Percentile',p.records.all.percentile+'%'],['Dailies',p.daily]]){
      const card=el('div');card.append(el('small',String(label)),el('strong',String(value)));cards.append(card);
    }
    panel.append(cards,el('p','Global rank follows each player’s highest nine-Measure total. Rates include published results only.'),el('p','Daily streak · '+p.participation.current+' now, '+p.participation.longest+' best. Winning streak · '+p.victory.current+' now, '+p.victory.longest+' best.'),
      el('h3','Most played'),el('p',p.boards.map(([id,n])=>boardOf(id).name+' ×'+n).join(' · ')),
      el('p',p.instruments.map(([id,n])=>INSTRUMENT_DEFS[id].name+' ×'+n).join(' · ')),
      el('h3','Personal records'));
    const record=table(panel,['Record','Best','Global rank','Date (UTC)','Replay']);
    for(const [key,r] of Object.entries(p.records))record(titles[key],number(r.value),'#'+r.rank,r.day,watch(r));
    if(Object.keys(p.formations).length){
      panel.append(el('h3','Formation records'));
      const row=table(panel,['Formation','Action score','Date','Replay']);
      for(const key of FORMATION_IDS){
        const r=p.formations[key];
        if(r)row(FORMATION_DEFS[key].name,number(r.value),r.day,watch(r));
      }
    }
    panel.append(el('h3','Most purchased relics'),el('p',p.relics.map(([id,n])=>RELIC_DEFS[id].name+' ×'+n).join(' · ')||'No disclosed purchases yet.'),
      el('h3','Highest-scoring builds'),el('p','Today’s daily builds and purchases stay sealed until midnight UTC.'));
    for(const r of p.builds){
      const line=el('p',number(r.total)+' · '+boardOf(r.board).name+' · '+INSTRUMENT_DEFS[r.instrument].name+' · Degree '+r.degree+' ');
      line.append(watch(r),el('br'),el('small',r.build.map(id=>RELIC_DEFS[id].name).join(' · ')||'No relics'));
      panel.append(line);
    }
    panel.append(el('h3','Daily rank history'));
    if(!p.history.length){panel.append(el('p','No daily results yet.'));return;}
    const chart=el('div');chart.className='rank-chart';
    const worst=Math.max(2,...p.history.map(h=>h.rank));
    for(const h of p.history){
      const bar=el('span');bar.title=h.day+' · #'+h.rank+' of '+h.players;
      bar.style.height=(6+94*(worst-h.rank)/(worst-1))+'%';chart.append(bar);
    }
    panel.append(el('p','Last 90 published dailies, oldest first. Taller bars are better. Highest rank is #1.'),chart);
    const history=table(panel,['Daily','Place','Percentile','Points','Replay']);
    for(const r of p.history.slice().reverse())history(r.day,'#'+r.rank+' / '+r.players,r.percentile+'%',number(r.total),watch({...r,name:p.name}));
  }
  async function open(kind:string,name='me',selection=''){
    const id=++serial;
    d.scrollTop=0;panel.replaceChildren();status.textContent='';
    nav.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(kind===b.dataset.kind)));
    if(kind==='ranked')return ranked();
    const personal=kind==='profile';
    if(!personal){
      last=kind;filter='';
      if(['board','instrument','formation'].includes(kind)){
        const choose=selector(kind);if(selection)choose.value=selection;
        filter=choose.value;choose.onchange=()=>void open(kind,'me',choose.value);panel.append(choose);
      }
    }
    try{
      status.textContent='Opening the register…';
      const data=await api(personal?'profile='+encodeURIComponent(name):'boardType='+kind+'&filter='+encodeURIComponent(filter));
      if(id!==serial||!d.open)return;
      status.textContent='';today=data.today;mine=data.mine;
      if(personal)return profile(data.profile);
      const period=kind==='week'||kind==='month',streak=kind==='streak';
      const notes:Record<string,string>={degree:'Highest Degree won, including Ordinary (0).',endless:'Furthest Measure reached after IX in a finished Endless run.',
        efficiency:'Fewest gameplay steps through a victory at IX. Shop decisions are excluded.',
        formation:'Highest single action score that completed the selected formation.',
        streak:'Consecutive UTC daily victories. Missing a day breaks the streak.'};
      panel.append(el('p',period?'Daily points from '+data[kind]+' through today (UTC). Average place includes entered days only.':
        notes[kind]||'Best verified score per practitioner through Measure IX. Daily and ranked results count.'));
      const rows:Score[]=data.rows;
      if(!rows.length){status.textContent='No qualifying results yet.';return;}
      const own=rows.find(r=>r.name===mine);
      status.textContent=own?'Your place · #'+own.rank+' of '+own.players+' · '+own.percentile+' percentile':rows[0].players+' ranked';
      const row=table(panel,['Rank','Practitioner',period?'Points':titles[kind]+(kind==='board'||kind==='instrument'?' points':''),'Percentile',
        ...(period?['Days','Wins','Avg. place']:streak?['Current']:['Date','Replay'])]);
      for(const r of rows){
        const who=button((r.name===mine?'You · ':'')+r.name.slice(0,8),()=>void open('profile',r.name));
        const tr=row(r.rank,who,number(r.value),r.percentile+'%',...period?[r.starts,r.wins,r.average]:streak?[r.current]:[r.day,watch(r)]);
        if(r.name===mine)tr.className='mine';
      }
    }catch(e){if(id===serial)status.textContent=(e as Error).message;}
  }
  for(const [kind,title] of Object.entries({ranked:'Ranked play',profile:'My profile',...titles})){
    const tab=button(title,()=>void open(kind));tab.dataset.kind=kind;nav.append(tab);
  }
  d.onclose=()=>{serial++;d.remove();};
  document.body.append(d);d.showModal();void open(initial,person);
}
