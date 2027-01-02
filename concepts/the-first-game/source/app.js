(()=>{
'use strict';
const M=Morris, $=s=>document.querySelector(s), action=a=>$('[data-action="'+a+'"]');
const board=$('#board'), sheet=$('#sheet'), portrait=$('#portrait'), OFF=M.OFF;
const xy=M.positions.map(pt=>pt.map(x=>89+x*77));
// In Ninefold the game is set in a frame, and the room around it lends its saves, its sound and the way out.
const host=(()=>{try{return window.parent!==window?window.parent.ninefoldFirstGame:null}catch{return null}})()||null;
const still=()=>host?host.still():matchMedia('(prefers-reduced-motion:reduce)').matches;
const storage='ninefold.firstgame.v1', colors=['#9f2b1c','#25495c'];
let first=0,s=M.fresh(),hist=[],moves=[],end=null,pending=null,sel=null,hint=null;
let level=2,sound=true,job='',clock,engine,press,ac,err='',epoch=0,told=false,note='';
const showText=(id,t)=>{$('#'+id).textContent=t};
function save(){
 const text=JSON.stringify({moves,first,level,sound,told,pending:s.turn?null:pending});
 try{if(host)host.save(text);else localStorage.setItem(storage,text)}catch{}
}
function replay(f,list){
 let state=M.fresh(f),past=[],over=null;
 for(const m of list){
  if(over||!M.legal(state).includes(m))throw Error("Invalid save");
  past.push(state);state=M.apply(state,m);over=M.result(state,past);
 }
 first=f;s=state;hist=past;moves=list;end=over;
}
try{
 const v=JSON.parse(host?host.saved:localStorage.getItem(storage));
 if(v&&Array.isArray(v.moves)&&[0,1].includes(v.first)){
  replay(v.first,v.moves);
  if([0,1,2].includes(v.level))level=v.level;
  sound=v.sound!==false;told=!!end||v.told===true;
  if(!end&&!s.turn&&v.pending&&M.legal(s).some(m=>(m&1023)===v.pending&&(m>>10)!==OFF))pending=v.pending;
 }
}catch{}
const loud=()=>host?host.volume():sound?1:0;
function wake(){
 if(!loud())return;
 try{ac??=new AudioContext();if(ac.state!=='running')ac.resume().catch(()=>{})}catch{}
}
for(const e of ['pointerdown','keydown'])document.addEventListener(e,wake,true);
function clack(side,take=false){
 const volume=loud();
 if(!ac||!volume)return;
 const t=ac.currentTime;
 for(const [factor,gain,decay] of [[1,.13,.095],[2.62,.07,.045],[5.8,.045,.019]]){
  const o=ac.createOscillator(),g=ac.createGain(),f=factor*(take?317:side?405:510);
  o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f*.72,t+decay);
  g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(Math.max(.0002,gain*volume),t+.002);g.gain.exponentialRampToValueAtTime(.0001,t+decay);
  o.connect(g);g.connect(ac.destination);o.start(t);o.stop(t+decay+.01);
 }
}
function say(t){showText('line','“'+t+'”')}
function speak(){
 if(end&&note){say(note);return}
 if(end){say(end.winner===0?'You’ll have to show me that one again.':end.winner===1?'One more before I close?':'Shall we call it even?');return}
 if(pending){say(s.turn?'I’ll have this one.':'Go on. Take one of mine.');return}
 const last=moves.at(-1);
 if(last!==undefined&&M.decode(last)[2]!==OFF){say(s.turn?'I was rather fond of that one.':'Nothing personal.');return}
 if(!moves.length){say(first?'Very well. I’ll open.':'I wondered when you were going to ask.');return}
 if(!s.hand[0]&&!s.hand[1]){
  say(M.count(s.men[0])===3?'Spread your wings.':M.count(s.men[1])===3?'Three will do.':'Now we see who has room to move.');return
 }
 say(moves.length<6?'No coin on the table. Just you and me.':moves.length<12?'I’ve had some practice.':'Mind the corners.');
}
function rack(v,p){
 const placed=!v.hand[0]&&!v.hand[1],live=M.count(v.men[p]),shown=placed?live:v.hand[p];
 const labels=$('#hand'+p).previousElementSibling;
 labels.innerHTML=placed?`<span>On board <b id="live${p}">${live}</b></span><span>Lost <b>${9-live}</b></span>`:`<span>In hand <b id="left${p}">${shown}</b></span><span>On board <b id="live${p}">${live}</b></span>`;
 $('#hand'+p).innerHTML=Array.from({length:9},(_,i)=>`<svg viewBox="-32 -32 64 68" aria-hidden="true">${i<shown?`<use href="#man${p}"/>`:'<circle r="23" fill="#c3a376" fill-opacity=".32" stroke="#715336" stroke-width="2.5"/><circle r="18" fill="none" stroke="#a58860" stroke-width="1.8"/>'}</svg>`).join('');
}
function logTable(all=false){
 if(!moves.length)return all?'<p>No moves yet.</p>':$('#emptyNotes').innerHTML;
 const rows=Math.ceil(moves.length/2),name=['You','Keeper'];let body='';
 for(let i=all?0:Math.max(0,rows-4);i<rows;i++){
  body+=`<tr><td>${i+1}.</td><td>${M.text(moves[i*2])}</td><td>${moves[i*2+1]!=null?M.text(moves[i*2+1]):'·'}</td></tr>`;
 }
 return `<table class="moves ${first?'reversed':''}"><thead><tr><th></th><th>${name[first]}</th><th>${name[first^1]}</th></tr></thead><tbody>${body}</tbody></table>`;
}
const stone=p=>`<use href="#man${p}"/>`;
const circle=(r,c,w=2,cls='',dash='')=>`<circle r="${r}" fill="none" stroke="${c}" stroke-width="${w}" class="${cls}" stroke-dasharray="${dash||'none'}"/>`;
const hole='<circle r="13" fill="#f8dfab" stroke="#281a13" stroke-width="2.8"/><circle r="9.1" fill="#291b14"/><path d="M-6 -2Q-4 -7 2 -6" stroke="#987349" fill="none" stroke-width="1.9"/>';
function draw(v,animate){
 const can=!s.turn&&!end,from=s.hand[0]?OFF:sel;
 const valid=can&&!pending&&from!=null?M.destinations(s,from):0;
 const takes=can&&pending?M.takeMask(v.men[1]):0;
 const [f,t,c]=M.decode(pending||moves.at(-1)||M.encode(OFF,OFF));
 const [a,b,d]=M.decode(hint||M.encode(OFF,OFF));
 const side=pending?s.turn:s.turn^1;
 let routes='';
 if(t!==OFF)for(const row of M.mills(v.men[side],t)){
  routes+=`<polyline points="${row.map(i=>xy[i].join(',')).join(' ')}" stroke="${colors[side]}" stroke-width="9" fill="none"/>`;
 }
 if(hint&&!pending&&a!==OFF){
  routes+=`<path d="M${xy[a]}L${xy[b]}" stroke="#981d0b" stroke-width="5" stroke-dasharray="9 6" fill="none"/>`;
 }
 $('#routes').innerHTML=routes;
 const focus=document.activeElement?.dataset?.i;
 const legal=[],sites=xy.map(([x,y],i)=>{
  const p=M.at(v,i),who=p===-1?'open':p?'blue':'red';
  const movable=can&&!pending&&!s.hand[0]&&p===0&&M.destinations(s,i);
  const target=valid&M.bit(i),take=takes&M.bit(i),active=!!(movable||target||take);
  if(active)legal.push(i);
  const suggested=hint&&(pending?d===i:a===i||b===i);
  let g=hole;
  if(p===-1&&i===f)g+=circle(23,colors[side],2.6,'','5 5');
  if(target){
   if(from!==OFF)g+='<circle r="18" fill="#ac4026" stroke="#fff0c3" stroke-width="2.2"/><circle r="7" fill="#f8dfac"/>';
   g+='<g class="over">'+stone(0)+'</g>';
  }
  if(p!==-1){
   g+=`<g class="piece${animate&&t===i&&f===OFF?' popped':''}">${stone(p)}</g>`;
   if(t===i&&i!==sel)g+=circle(33,colors[p],5)+circle(33,'#f9e5ab',2)+circle(36,colors[p],1.6);
  }
  if(movable)g+=circle(34,colors[0],3,'target');
  if(sel===i)g+=circle(34,'#fff1ad',5)+circle(36,'#941e13',3);
  if(take)g+=circle(35,'#9e2315',4,'capture','7 5')+'<g class="target"><path d="M-11 -11L11 11M-11 11L11 -11" stroke="#fff1d2" stroke-width="7"/></g>';
  if(c===i&&!pending&&p===-1&&!target)g+='<path d="M-17 -17L17 17M-17 17L17 -17" stroke="#9d351f" stroke-width="4.3"/>';
  if(suggested)g+=`<g class="hint">${circle(34,'#5b2411',9)+circle(34,'#ffce51',6)}${p===-1?'<circle r="21" fill="#a1331a"/><path d="M0 -12L9 0L0 12L-9 0Z" fill="#fff0c3"/>':''}</g>`;
  return `<g class="site${active?' legal':''}${movable?' movable':''}${i===sel?' selected':''}" transform="translate(${x} ${y})" data-i="${i}" tabindex="-1" role="button" aria-disabled="${!active}" aria-label="${M.name[i]}, ${who}${take?', take':i===sel?', selected':movable?', movable':target?', available':''}${suggested?', suggested':''}">${g}${circle(38,'none',3,'keyfocus')}<circle r="38.5" class="hit"/></g>`;
 });
 $('#dots').innerHTML=sites.join('');
 const tab=focus??legal[0]??0,site=$('#dots').children[tab];
 site.setAttribute('tabindex','0');
 if(animate&&t!==OFF&&f!==OFF&&!still()){
  const p=$('#dots').children[t].querySelector('.piece');
  if(p){
   $('#dots').append(p.parentNode);
   p.animate([{transform:`translate(${xy[f][0]-xy[t][0]}px,${xy[f][1]-xy[t][1]}px)`},{transform:'translate(0,0)'}],{duration:235,easing:'ease-out'});
  }
 }
 // Last, since a stone that is brought to the front loses the focus.
 if(focus!=null)site.focus({preventScroll:true});
}
function render(animate=false){
 const v=pending?M.land(s,...M.decode(pending)):s,phase=M.phase(s);
 const title=end?['Draw','Victory','Defeat'][end.winner+1]:pending?s.turn?'His mill':'Your mill':s.turn?'His turn':'Your turn';
 let msg=end?reason():pending?s.turn?'He takes a red stone.':'Take a blue stone.':s.turn?'The Shopkeeper is thinking…':phase==='placing'?'Place a stone on an open point.':sel!=null?phase==='flying'?'Fly to any empty point.':'Choose a marked point.':phase==='flying'?'Choose a red stone to fly.':'Choose a red stone to slide.';
 if(job==='hint')msg='Considering your options…';
 if(hint){
  const [a,b,c]=M.decode(hint);
  msg=pending?'Take '+M.name[c]+'.':a===OFF?'Place on '+M.name[b]+'.':`Move ${M.name[a]} to ${M.name[b]}.`;
 }
 $('#yourBanner').className='ribbon '+((end?end.winner===1:s.turn)?'blue':'red');showText('turn',title);showText('prompt',err||msg);
 $('#phase').innerHTML=end?'Game over':({placing:'<span>Phase I</span>Placing',sliding:'<span>Phase II</span>Sliding',flying:'<span>Phase III</span>Flying'})[phase];
 portrait.dataset.face=end?['smirk','o','grin'][end.winner+1]:pending?(s.turn?'grin':'o'):s.turn?'flat':moves.length?'smirk':'grin';
 speak();rack(v,1);rack(v,0);draw(v,animate);
 $('#notes').innerHTML=logTable();
 action('undo').disabled=!((pending&&!s.turn)||moves.length>first);
 action('hint').disabled=!!(s.turn||end||job);
 $('#level').value=String(level);
}
function reason(){
 return ({blocked:end.winner?'You have no legal move.':'He has no legal move.',fewer:end.winner?'You have two stones left.':'He has two stones left.',repeat:'The position has repeated three times.',limit:'Fifty moves without a capture.'})[end.why];
}


const source=URL.createObjectURL(new Blob([$('#worker-code').textContent],{type:'text/javascript'}));
function stop(){
 epoch++;clearTimeout(clock);
 if(job){engine?.terminate();engine=null}
 job='';hint=null;err='';
}
function commit(m,animate=true){
 job='';sel=null;pending=null;hint=null;err='';
 hist.push(s);moves.push(m);s=M.apply(s,m);end=M.result(s,hist);
 // A game finished again after it was taken back is not counted twice, and he says so.
 if(end){note=told?host?'I have that one in the ledger already.':'':host?.over(end.winner)||'';told=true}
 clack(s.turn^1,!animate);render(animate);save();
 if(end){clock=setTimeout(()=>{if(!sheet.open)finish()},530)}
 else if(s.turn)think('reply');
}
function think(kind){
 if(job||end)return;
 const token=++epoch,start=performance.now();
 job=kind;
 if(kind==='hint'){hint=null;render()}
 const fail=()=>{
  if(token!==epoch)return;
  stop();err='Couldn’t load the engine. Try reloading.';render();
 };
 try{
  engine??=new Worker(source);
  engine.onerror=fail;
  engine.onmessage=({data})=>{
   if(token!==epoch)return;
   const m=data.move;
   if(!M.legal(s).includes(m)||(pending&&pending!==(m&1023))){fail();return}
   const [f,t,c]=M.decode(m);
   if(kind==='hint'){
    job='';hint=m;if(!pending)sel=f===OFF?null:f;render();return
   }
   clock=setTimeout(()=>{
    if(token!==epoch)return;
    if(c===OFF){commit(m);return}
    pending=m&1023;
    clack(1);render(true);
    clock=setTimeout(()=>{if(token===epoch)commit(m,false)},840);
   },Math.max(0,780-(performance.now()-start)));
  };
  engine.postMessage({state:s,history:hist.slice(hist.length-s.quiet),mode:kind==='hint'?2:level,force:pending||0});
 }catch(e){fail()}
}
function choose(i){
 if(end||s.turn||i==null)return;
 if(pending){
  if(!(M.takeMask(s.men[1])&M.bit(i)))return;
  const m=pending|(i<<10);
  if(job)stop();commit(m,false);return;
 }
 if(s.men[0]&M.bit(i)){
  if(!s.hand[0]&&M.destinations(s,i)){
   if(job)stop();
   sel=sel===i&&!hint?null:i;hint=null;render()
  }
  return;
 }
 const f=s.hand[0]?OFF:sel;
 if(f==null||!(M.destinations(s,f)&M.bit(i)))return;
 if(job)stop();
 const m=M.encode(f,i),v=M.land(s,f,i);
 if(v.men[1]&&M.mills(v.men[0],i).length){
  pending=m&1023;sel=null;
  if(hint&&(hint&1023)!==pending)hint=null;
  clack(0);render(true);save();return;
 }
 commit(m);
}
function undo(){
 if(action('undo').disabled)return;
 const cancel=pending&&!s.turn;
 stop();pending=sel=null;note='';
 if(!cancel){
  const n=moves.length-(s.turn?1:2);
  replay(first,moves.slice(0,n));
 }
 sheet.close();save();render();
}
function start(f){
 stop();sel=pending=null;told=false;note='';replay(f,[]);
 sheet.close();save();render();
 if(s.turn)think('reply')
}
function dialog(title,body){
 showText('caption',title);$('#body').innerHTML=body;
 if(!sheet.open)sheet.showModal();
 sheet.scrollTop=0;
}
function finish(){
 dialog(['A draw','You win','The Shopkeeper wins'][end.winner+1],`<blockquote>${$('#line').textContent}</blockquote><p>${reason()}</p><div class="choices"><button class="primary" data-action="rematch">Play again</button><button class="secondary" data-action="back">View board</button></div>`);
 // Enter plays another; the page still opens at its title.
 action('rematch').focus({preventScroll:true});
}
function volume(){
 const btn=action('sound');
 const on=host?!host.muted():sound;
 $('#volume').setAttribute('href',on?'#bell':'#silent');
 btn.title=on?'Mute sound':'Enable sound';btn.setAttribute('aria-label',btn.title);
}
const actions={
 back:()=>sheet.close(),
 rules:()=>dialog('How to play',$('#instructions').innerHTML),
 leave:()=>{if(host){stop();host.leave()}},
 sound:()=>{if(host)host.toggleSound();else sound=!sound;volume();wake();clack(0);save()},
 log:()=>dialog('Move record',logTable(true)+(moves.length?'<p>× marks a capture.</p>':'')+'<button class="primary" data-action="back">Return to the table</button>'),
 new:()=>dialog('New game',`<p>${end||!moves.length?'Who makes the first move?':'Replace this game and choose who starts.'}</p><div class="choices"><button class="primary" data-action="first">I’ll go first</button><button class="secondary" data-action="second">Shopkeeper first</button></div>`),
 first:()=>start(0),second:()=>start(1),rematch:()=>start(first^1),
 hint:()=>{if(!action('hint').disabled)think('hint')},undo
};
// The words of a sheet can be selected, but the second press of a double click must not mark one on the sheet the first one opened.
let pressed=null;
document.addEventListener('mousedown',e=>{
 if(e.detail>1&&e.target!==pressed&&!e.target.closest('button,select'))e.preventDefault();
 else pressed=e.target;
});
document.addEventListener('click',e=>{
 const btn=e.target.closest('[data-action]');
 if(btn&&!btn.disabled)actions[btn.dataset.action]();
 if(e.target===sheet){
  const r=sheet.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)sheet.close()
 }
});
$('#level').onchange=e=>{
 level=Number(e.target.value);save();
 if(s.turn&&!end&&!pending){stop();render();think('reply')}
};
const point=e=>e.target.closest('.site')?.dataset.i;
const locationOnBoard=e=>new DOMPoint(e.clientX,e.clientY).matrixTransform(board.getScreenCTM().inverse());
board.addEventListener('pointerdown',e=>{
 if(e.button||!e.isPrimary||s.turn||end||point(e)==null)return;
 e.preventDefault();
 // That keeps the focus where it was, and the list of opponents would go on taking every key.
 $('#level').blur();
 const i=Number(point(e));
 press={i,id:e.pointerId,pt:locationOnBoard(e),canDrag:!pending&&!s.hand[0]&&M.at(s,i)===0&&M.destinations(s,i)};
 board.setPointerCapture(e.pointerId);
});
board.addEventListener('pointermove',e=>{
 if(!press||press.id!==e.pointerId||!press.canDrag)return;
 const pt=locationOnBoard(e);
 if(!press.drag&&Math.hypot(pt.x-press.pt.x,pt.y-press.pt.y)>7){
  if(job)stop();
  sel=press.i;hint=null;press.drag=true;render();
  $('#table').classList.add('dragging');$('#floating').innerHTML=stone(0);
 }
 if(press.drag)$('#floating').setAttribute('transform',`translate(${pt.x} ${pt.y})`)
});
function release(e){
 if(!press||press.id!==e.pointerId)return;
 const old=press;press=null;
 $('#table').classList.remove('dragging');$('#floating').innerHTML='';
 if(e.type!=='pointerup')return;
 const pt=locationOnBoard(e),i=xy.findIndex(([x,y])=>Math.hypot(pt.x-x,pt.y-y)<38.6);
 if(i>=0&&(old.drag||old.i===i))choose(i);
}
for(const ev of ['pointercancel','pointerup','lostpointercapture'])board.addEventListener(ev,release);
board.addEventListener('click',e=>{if(!e.detail&&point(e)!=null)choose(+point(e))});
document.addEventListener('keydown',e=>{
 // The list of opponents has its own use for the keys, but not for a controller's (src/pad.ts): B must always lead out.
 if(sheet.open||e.altKey||e.metaKey||e.ctrlKey||e.target.tagName==='SELECT'&&e.isTrusted)return;
 if(e.key==='Escape'&&!s.turn&&!end&&(sel!=null||hint||job)){stop();sel=null;render();return}
 if(e.key==='Escape'&&host&&!e.repeat){actions.leave();return}
 if(!e.repeat&&e.key.toLowerCase()==='u'){undo();return}
 if(!e.repeat&&e.key.toLowerCase()==='h'){actions.hint();return}
 if(point(e)==null)return;
 const i=+point(e);
 if(['Enter',' '].includes(e.key)){e.preventDefault();if(!e.repeat)choose(i);return}
 const dir={ArrowRight:1,ArrowLeft:-1,ArrowDown:2,ArrowUp:-2}[e.key];
 if(!dir)return;
 const axis=Math.abs(dir)-1;
 const choices=xy.map((pt,j)=>({j,dist:Math.sign(dir)*(pt[axis]-xy[i][axis]),off:Math.abs(pt[1-axis]-xy[i][1-axis])})).filter(o=>o.dist>0).sort((a,b)=>a.dist+2*a.off-b.dist-2*b.off);
 // At the edge of the board a controller goes on to the buttons.
 if(choices.length||e.isTrusted)e.preventDefault();
 if(!choices.length)return;
 const site=$('[data-i="'+choices[0].j+'"]');
 e.target.setAttribute('tabindex','-1');site.setAttribute('tabindex','0');site.focus({preventScroll:true});
});
document.addEventListener('pointermove',e=>{
 const r=portrait.getBoundingClientRect();
 if(!r.width)return;
 const x=Math.tanh((e.clientX-r.x-r.width/2)/250),y=Math.tanh((e.clientY-r.y-r.height*.5)/240);
 portrait.querySelectorAll('.pupil').forEach(p=>p.style.transform=`translate(${x*4}px,${y*4}px)`);
},{passive:true});
if(host){
 const leave=action('leave'),below=host.below();
 leave.querySelector('span').textContent=below?'Floor':'Study';
 leave.title='Return to '+(below?'the Cold Floor':'the study');leave.setAttribute('aria-label',leave.title);
 leave.hidden=false;
 document.documentElement.classList.toggle('still',host.still());
 document.documentElement.classList.add('hosted');
}
volume();render();if(s.turn&&!end)think('reply');
})();
