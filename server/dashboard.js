const $=s=>document.querySelector(s);
const el=(tag,text)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;return e;};
const fmt=v=>v==null?'—':typeof v==='number'?v.toLocaleString('en-US',{maximumFractionDigits:2}):
  /^\d+$/.test(v)?BigInt(v).toLocaleString('en-US'):v;
const pct=(a,b)=>b?fmt(Math.round(a/b*1000)/10)+'%':'—';
const split=['Attempts','Wins','Win %'];
const views={
  measures:['Measures',['Measure','Reached','Losses','Loss %','Mean score','Best score'],2,
    'Loss rate uses Attempts that reached the Measure. A lost wager after clearing a Measure counts as a run loss only.'],
  boards:['Boards',['Board',...split],1,'Wins through Measure IX, excluding abandoned Attempts.'],
  devices:['Instruments',['Instrument',...split],1,'Compare at the same Degree and board using the filters above.'],
  relics:['Relics',['Relic','Offered','Buyers','Copies bought','Buy %'],3,
    'Offered and buyers count distinct Attempts, including restocks and bonus offers. Sort copies ascending for passed-over relics. Gifts are excluded.'],
  omens:['Omens',['Omen','Measure · leading formation','Exposed','Losses','Loss %','Others','Other loss %','Gap (pp)'],7,
    'Build is the most-used formation on entry. Others faced different Omens at that Measure with the same build. Gap is percentage points. Adaptive draws and small samples can skew it.'],
  forms:['Mastery',['Formation','Runs used','Scored','Used %','Final level','Breakthrough runs',...Array.from({length:9},(_,i)=>'Lvl '+(i+1))],2,
    'Mean owned level at the end of each Measure among Attempts reaching it, including unused formations. Scored counts cumulative formation completions. Scroll for progression.'],
  pairs:['Relic pairs',['Pair','Attempts','Mean best','Peak score','Peak Measure'],3,
    'Each Attempt contributes its best Measure with both relics held on entry. Late Measures score more. These associations do not establish a synergy.'],
  activity:['Activity',['Report date (UTC)',...split],0,'Finished Attempts by date received. Dates with no reports are omitted.']
};
let report,view='measures',sort=2,desc=true,page=0,request=0;
const size=15;
for(let i=0;i<=18;i++)$('#filters').elements.degree.add(new Option(i?'Degree '+i:'Ordinary',i));
for(const [key,[label]] of Object.entries(views)){
  const b=el('button',label);b.dataset.key=key;
  b.onclick=()=>{view=key;sort=views[key][2];desc=true;page=0;$('input').value='';table();};
  $('nav').append(b);
}
function table(){
  if(!report)return;
  document.querySelectorAll('nav button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.key===view)));
  const [name,headers,,note]=views[view];
  $('#analysis h2').textContent=name;$('#explain').textContent=note;
  const tr=el('tr');
  headers.forEach((h,i)=>{
    const th=el('th'),b=el('button',h+(i===sort?(desc?' ↓':' ↑'):''));
    if(i===sort)th.setAttribute('aria-sort',desc?'descending':'ascending');
    b.onclick=()=>{desc=i===sort?!desc:true;sort=i;page=0;table();};
    th.append(b);tr.append(th);
  });
  $('thead').replaceChildren(tr);
  const q=$('input').value.trim().toLowerCase();
  const rows=report[view].filter(r=>r.join(' ').toLowerCase().includes(q));
  rows.sort((a,b)=>{
    const x=a[sort],y=b[sort];
    if(x==null||y==null)return Number(x==null)-Number(y==null);
    return (desc?-1:1)*(typeof x==='number'?x-y:x.localeCompare(y,'en',{numeric:true}));
  });
  $('tbody').replaceChildren();
  for(const row of rows.slice(page*size,(page+1)*size)){
    const r=el('tr');
    row.forEach((value,i)=>{
      const td=el('td',fmt(value)+(value!=null&&headers[i].includes('%')?'%':''));
      if(headers[i]==='Gap (pp)'&&value>0)td.className='up';
      r.append(td);
    });
    $('tbody').append(r);
  }
  $('#range').textContent=rows.length?(page*size+1)+'–'+Math.min(rows.length,(page+1)*size)+' of '+rows.length:'No matching reports yet.';
  $('#prev').disabled=!page;$('#next').disabled=(page+1)*size>=rows.length;
}
function draw(d){
  report=d;page=0;
  for(const [field,labels] of Object.entries(d.filters)){
    const select=$('#filters').elements[field];
    if(select.length===1)for(const [k,v] of Object.entries(labels))select.add(new Option(v,k));
  }
  $('#metrics').replaceChildren();
  for(const [label,v,foot] of [
    ['Finished',fmt(d.ended),'Wins and losses'],['Win rate',pct(d.wins,d.ended),fmt(d.wins)+' victories'],
    ['Restart ≤ 5 min',pct(d.again,d.eligible),d.again+' of '+d.eligible+' eligible'],
    ['Abandoned',fmt(d.abandons),'Excluded from rates'],['Best Measure',d.ended?fmt(d.peak):'—','Single Measure score']
  ]) {
    const a=el('article'),tag=el('span',label);tag.className='tag';a.append(tag,el('b',v),el('small',foot));$('#metrics').append(a);
  }
  const max=Math.max(1,...d.measures.map(x=>x[2]));
  $('#bars').replaceChildren();
  for(let i=1;i<=9;i++){
    const row=d.measures.find(r=>r[0]===i),b=el('div'),bar=el('i');
    bar.style.height=(row?Math.max(1,80*row[2]/max):0)+'px';
    b.append(el('strong',row?fmt(row[2]):'—'),bar,el('span',['I','II','III','IV','V','VI','VII','VIII','IX'][i-1]));
    b.title=row?row[1]+' reached · '+row[3]+'% lost':'No reports';$('#bars').append(b);
  }
  table();
}
async function refresh(){
  const id=++request;
  $('#status').textContent='Reading reports…';
  try{
    const r=await fetch('./report?'+new URLSearchParams(new FormData($('#filters'))),{cache:'no-store'});
    if(!r.ok)throw Error();
    const data=await r.json();if(id!==request)return;
    draw(data);
    $('#status').textContent='Updated '+new Date().toLocaleTimeString()+' · Restarts count the next Attempt on this device. Reports less than five minutes old are excluded from this rate.';
  }catch{if(id===request)$('#status').textContent='Refresh failed. Any visible numbers are from the previous selection.';}
}
$('#prev').onclick=()=>{page--;table();};$('#next').onclick=()=>{page++;table();};
$('input').oninput=()=>{page=0;table();};$('#refresh').onclick=refresh;$('#filters').onchange=refresh;
refresh();
