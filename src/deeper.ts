import { virtueKeys, virtueMenu, type VirtueMode } from './relictray';
import { boardPlate, seatMark } from './art/depthBoards';
import { omenSeal } from './art/omen-night';
import { offerSpool } from './spool';
import { chooseInvestment } from './malachite';
import { chooseOffering } from './pyre';
import { turnPage } from './doubleTap';
import { relicMedallion, stoneSvg } from './art';
import { FINDS } from './game/unlocks';
import { featWords } from './game/feats';
import { treasureArt } from './art/treasures';
import { brokenGlass, rewardSeal, termSeal } from './art/accounts';
import { LION_RELICS, type LionId, VIRTUE_RELICS, type VirtueId, RECEIPT_RELICS, STONEWORK_RELICS as stonework } from './game/relics';
import { inkMarkup, inkWhen } from './ringview';
import { swallowToldPress } from './view';
import { motionStill } from './settings';
import { noteSecrets, secrets } from './secrets';
import { readReceipts, receiptLink, receiptPrize } from './receiptBook';
import { loanOf } from './game/ash';
import { suppressionFor } from './game/challenge';
import { account, discovery, halfKey, pocket, pressKey, tablesFor } from './game/receipts';
import {
  DEPTHS, DEPTH_IDS, ALL_DEPTH_IDS, ALTAR_TARGET, CLASP, STAIR_BONUS, LANTERN_THRESHOLD,
  dark, depthBoard, depthFactor, claspOpen, payments, remainingGoal, type DepthId, type DepthState,
} from './game/depths';
import { ENGRAVING_DEFS, enhancementsOf, RELIC_DEFS, STONE_DEFS } from './game/defs';
import { INTRINSIC_DEFS, intrinsicOf, rarityOf } from './game/intrinsic';
import { inkAhead } from './game/instruments';
import { collectorStone, terms, TERMS, type Term } from './game/propositions';
import { formatPoints } from './game/points';
import * as rules from './game/game';
import type { GameState, Stone, ActionResult } from './game/types';
import './deeper.css';

const number = (v:number) => v.toLocaleString('en-US');
const key = (action:string,label:string,main=false) =>
  `<button type="button" data-deep="${action}" class="${main?'deep-main':''}">${label}</button>`;
const nameOf = (s:Stone) => [s.color, INTRINSIC_DEFS[intrinsicOf(s)].name, ...enhancementsOf(s).map(t => STONE_DEFS[t].name), 'base '+s.baseValue].join(' · ');
const sign: Record<string,string> = { tide:'↻',lamp:'×2',seed:'+15',purse:'$3',current:'➳',confluence:'✦' };
const seats: Partial<Record<DepthId,number[]>> = {
  counter:[CLASP], garden:[13], furnace:[11], hourglass:[8], cathedral:[19], lantern:[10], altars:[4,13,22], mirror:[9,22],
};
const prize = (id:DepthId, note='') => `<div class="dp-prize">${treasureArt(id)}<div><small>Exclusive relic</small><h3>${DEPTHS[id].relic}</h3><p>${DEPTHS[id].power}</p>${note?`<p class="omen-note">${note}</p>`:''}</div></div>`;
const tier = (id:DepthId) => ALL_DEPTH_IDS.indexOf(id)<6 ? 'The Lesser Depths' : 'The Greater Depths';

type Picked = {hand:number} | {point:number} | VirtueMode | null;

function diagram(id:DepthId, g?:GameState, play?:{chosen:Picked; legal:number[]}) {
  const {chosen,legal=[]}=play??{};
  const geo = depthBoard(id);
  const board = g && (id==='mirror' ? rules.mirrorBoard(g) : g.board);
  const thorn = g ? rules.thorns(g).slice(0,2) : [];
  const d = g?.depths;
  const ink = g && rules.activeInstrument(g)==='scribe' ? inkAhead(g.instrument).filter(m=>!board![m.pos] && !d!.closed.includes(m.pos)) : [];
  const size = ({cathedral:8.4, serpent:8.2, flood:9.4, altars:13, lantern:15, chess:15} as Partial<Record<DepthId,number>>)[id] ?? 11;
  const rim = Array.from({length:120},(_,i)=>`<path transform="rotate(${3*i} 50 50)" d="M50 1v${i%10===0?1.6:.5}"/>`).join('');
  const grooves = geo.connections.map(([a,b])=>{
    const [p,q]=[geo.points[a],geo.points[b]];
    const scored=g?.completedMills.some(m=>geo.mills[m]?.includes(a) && geo.mills[m].includes(b));
    const submerged=id==='flood' && d && (d.closed.includes(a)||d.closed.includes(b));
    return `<path class="${scored?'dp-scored':''}" opacity="${submerged?.12:1}" d="M${p.x} ${p.y}L${q.x} ${q.y}"/>`;
  }).join('');
  const points = geo.points.map(({id:i,x,y})=>{
    const stone=board?.[i];
    const auspice=g?.auspices?.find(a=>a.pos===i && !a.spent);
    const mark=seats[id]?.indexOf(i) ?? -1;
    const closed=d?.closed.includes(i);
    const active=chosen && 'point' in chosen && chosen.point===i;
    const status = [active?'selected':'',legal.includes(i)?'legal':'',closed?'closed':'',thorn.includes(i)?'thorn':'',
      mark>=0?'sacred':'',id==='chess' && (d ? !dark(d,i) : i%2)?'pale':'',stone?.reflection?'shade':'',ink.some(m=>m.pos===i)?'inked':''].join(' ');
    const feature = id==='counter' ? (i===CLASP?'brass clasp':(x<50?'left':'right')+' page') :
      mark>=0 ? ({hourglass:'waist',garden:'flower',cathedral:'altar',altars:'offering',furnace:'heart',mirror:'silver divide',lantern:'lamp'} as Partial<Record<DepthId,string>>)[id] : '';
    const label = ['Point '+(i+1),feature,stone && nameOf(stone),closed?'closed':'',auspice?.kind,...(g?.engravings[i]??[]),
      ...ink.filter(m=>m.pos===i).map(m=>m.color+' ink returns here with '+inkWhen(m.in))].filter(Boolean).join(' · ');
    const icon = closed ? '×' : auspice ? sign[auspice.kind] : mark>=0 ? seatMark(id) : thorn.includes(i)?'♧':'';
    const tag = play ? 'button' : 'span';
    return `<${tag} class="dp-spot ${status}" style="left:${x}%;top:${y}%;width:${size}%;--altar:${id==='altars'?['#ed846b','#84bffc','#90d190'][Math.floor(i/9)]:'#f4d48a'}" data-deep="seat-${i}" aria-label="${label}" title="${label}">${stone?stoneSvg(stone):`<i>${icon}</i>`}${stone&&auspice?`<small>${sign[auspice.kind]}</small>`:''}</${tag}>`;
  }).join('');
  return `<div class="dp-board dp-${id}"><svg data-engraved="true" viewBox="0 0 100 100" aria-hidden="true"><g fill="none" stroke="#dcb96d" stroke-width=".22" opacity=".52">${id==='counter'?'':'<circle cx="50" cy="50" r="49.4"/><circle cx="50" cy="50" r="47"/>'+rim}</g><g class="dp-plate" fill="none" stroke="currentColor" stroke-width=".3" stroke-linejoin="round" stroke-linecap="round">${boardPlate(id,d)}</g><g stroke="#cbac71" stroke-width=".55">${grooves}</g></svg>${points}${ink.length?`<div class="dp-ink" style="--spot:${size}%" aria-hidden="true">${inkMarkup(ink,geo.points)}</div>`:''}</div>`;
}

function ledger(d:DepthState) {
  const paid=payments(d);
  const stamps=['Left','Right','Left','Right','Sign'].map((label,i)=>{
    const done=i===4 ? d.signed : i<paid;
    const current=!done && i===paid;
    const mark=['I','II','III','IV','✦'][i];
    return `<span class="${done?'settled':current?'pending':''}" ${current?'aria-current="step"':''}>
      <i aria-hidden="true">${done?'✓':mark}</i>${label}</span>`;
  }).join('');
  return `<div class="dp-ledger" role="group" aria-label="${paid} of 4 payments · ${d.signed?'Signed':'Unsigned'}">${stamps}</div>`;
}

function status(g:GameState) {
  const d=g.depths!;
  const n=d.turn;
  switch(d.id) {
    case 'counter':return (d.rightPage?'Right':'Left')+' page ×3 · '+(claspOpen(d)?'New clasp lines ×5':payments(d)+'/4 payments · Clasp ×1');
    case 'altars':return ['Red','Blue','Green'].map((color,i)=>color+' '+number(d.altars[i])+'/'+ALTAR_TARGET+(d.altars[i]>=ALTAR_TARGET?' ✓':'')).join(' · ');
    case 'furnace':return '×'+depthFactor(d)+' heat · '+(d.fed?'Heart fed ✓':'Capped at ×2')+' · '+(3-n%3)+' until burn';
    case 'flood':return '×'+depthFactor(d)+' score · '+(n<12?(4-n%4)+' until the next flood':'Last ring');
    case 'hourglass':return (4-n%4)+' until the glass turns '+(n%8<4?'↓':'↑');
    case 'chess':return (5-n%5)+' until the shades reverse';
    case 'garden':return d.closed.length+' overgrown · ♧ marks the next vines';
    case 'lantern':return (g.board.length-d.closed.length)+' lights · '+(d.illuminated?'Both bonuses ✓':d.kindled?'+250 ✓ · +500 at 21':'+250 at '+LANTERN_THRESHOLD)+' · '+(3-n%3)+' until dusk';
    case 'stair':return '+'+STAIR_BONUS*g.scoredLines.length+' on the next line';
    case 'serpent':return (n%2?'Both rings turn':'Outer ring turns')+' · Best spoke '+Math.max(0,...Object.values(d.spokes).map(s=>s.length))+'/3';
    default:return g.completedMills.length+(g.completedMills.length===1?' standing mill':' standing mills');
  }
}

function progress(g:GameState) {
  const d=g.depths!, goal=remainingGoal(d);
  const done=({chess:'Slide mill',serpent:'Spoke',counter:'Signed',altars:'Three offerings'} as Partial<Record<DepthId,string>>)[d.id];
  const objective=goal ? (g.score>=g.target ? 'Target met · ' : '')+goal : done ? '✓ '+done : '';
  return `<div class="dp-progress" role="status">
    ${objective?`<strong>${objective}</strong>`:''}
    <p class="dp-status">${status(g)}</p>
  </div>`;
}

/** The point a stone on the board can be pulled into for free, or -1. */
const pullPoint=(g:GameState,from:number)=>rules.pullTargets(g).includes(from) ? g.memory.magnet!.to : -1;
function nextMove(g:GameState,selected:Picked,i:number) {
  if (selected && 'point' in selected && i===pullPoint(g,selected.point)) return rules.pullStone(g,selected.point);
  return !selected ? null : 'relic' in selected ? rules.placeVirtue(g,selected,i) : 'hand' in selected ? rules.placeStone(g,selected.hand,i) : rules.moveStone(g,selected.point,i);
}

function powers(g:GameState) {
  const turns=rules.planetTurns(g);
  const fire=rules.hasTreasure(g,'furnace') && !g.power?.fire;
  return (turns.length ? '<p>Turn a ring for free</p>'+turns.map((t,i)=>key('planet-'+i,'Ring '+(t.ring+1)+(t.direction===1?' ↻':' ↺'))).join(''):'')+
    (fire ? '<p>Burn a stone from your hand for ×2 scoring</p>'+g.hand.map((s,i)=>key('fire-'+i,stoneSvg(s)+' Burn '+(i+1))).join(''):'');
}

/** Where the mouse last moved to, on a table or in a window over it. */
let mouse=[-1,-1];
const follow=(e:PointerEvent)=>{if (e.pointerType!=='touch') mouse=[e.clientX,e.clientY];};
const dialog = () => document.querySelector<HTMLDialogElement>('dialog.dp:not(.receipt-book)');
/** A finger held on a point reads its forecast, as at the table, and lifting it plays nothing. */
function holdToRead(host:HTMLElement) {
  const told=swallowToldPress(host);
  let timer=0, x=0, y=0;
  host.addEventListener('pointerdown',e=>{
    clearTimeout(timer);
    if (e.pointerType!=='touch' || !e.isPrimary || !(e.target as Element).closest('.dp-table .dp-spot')) return;
    [x,y]=[e.clientX,e.clientY];
    timer=window.setTimeout(told,420);
  });
  host.addEventListener('pointermove',e=>{if (Math.hypot(e.clientX-x,e.clientY-y)>10) clearTimeout(timer);});
  for (const end of ['pointerup','pointercancel']) host.addEventListener(end,()=>clearTimeout(timer));
}
function open(content:string, kind='', locked=false) {
  let host=dialog();
  if (!host) {
    host=document.createElement('dialog');
    holdToRead(host);
    document.body.append(host);
  }
  host.className='dp '+kind;
  host.setAttribute('aria-label',host.classList.contains('dp-table')?'Deeper Measure':'The Shopkeeper’s ledger');
  host.innerHTML=content+(document.querySelector('.dp-back')?'<a class="dp-trials" href="?showcase=all">← All trials</a>':'');
  const shown=host;
  shown.toggleAttribute('data-locked',locked);
  shown.oncancel=event=>{if(locked) event.preventDefault();};
  // A phone's back gesture, done twice, closes a dialog even when its cancel event is refused.
  // A locked one opens again as it was. Dismissing takes it off the page first.
  shown.onclose=()=>{
    if (!locked) shown.remove();
    else if (shown.isConnected && !shown.open) shown.showModal();
  };
  if (!shown.open) shown.showModal();
  return shown;
}
function dismiss() { const host=dialog(); host?.close(); host?.remove(); }

function proposal(g:GameState) {
  const p=g.proposition!, {name,cost,icon,duration,label}=terms(p);
  const receipt=!!p.accepted;
  const cash=icon==='money';
  const stone=!receipt && p.kind==='collector' ? collectorStone(rules.allStones(g)) : undefined;
  const price=p.accepted ? p.accepted.replaceAll('&','&amp;').replaceAll('<','&lt;')
    : stone ? stone.color+' '+INTRINSIC_DEFS[intrinsicOf(stone)].name : cost;
  const includesExclusive=!!g.treasures?.length && ['blind','everything'].includes(p.kind);
  const costNote=stone ? ['Base '+stone.baseValue,...enhancementsOf(stone).map(t=>STONE_DEFS[t].name)].join(' · ')
    : !receipt && includesExclusive ? 'Includes exclusive relics' : '';
  const rewardNote=p.polished ? 'Base '+p.polished.from+' → '+p.polished.to
    : icon==='base' ? 'On that same stone' : icon==='auspices' ? 'If space permits' : '';
  const available=receipt || rules.answerProposition(g,true)!==g;
  const side=(heading:string,seal:string,value:string,when:string,note:string)=>
    `<div><small>${heading}</small>${seal}<strong>${value}</strong>${when?`<span>${when}</span>`:''}${note?`<em>${note}</em>`:''}</div>`;
  return `<section class="dp-sheet dp-slip">
    ${receipt || !available?'':'<button class="dp-later" data-deep="close" aria-label="Decide later" title="Decide later">×</button>'}
    <header><h2>${receipt?'Trade accepted':name}</h2>${cash?'':'<p>'+duration+'</p>'}</header>
    <div class="dp-trade">
      ${side('You give up',stone?stoneSvg(stone):termSeal(p.kind),price,cash?duration:'',costNote)}
      <svg class="dp-arrow" viewBox="0 0 40 18" aria-hidden="true" data-engraved="true"><path d="M1 9H38M28 2L38 9L28 16" stroke="currentColor" fill="none" stroke-width="2"/></svg>
      ${side('You get',rewardSeal(icon),label,cash?'Now':'',rewardNote)}
    </div>
    ${available?'':'<p>Offer no longer available</p>'}
    <footer>${receipt || !available ? key('close','Back to the Workshop',true) : key('refuse','Decline')+key('accept','Accept trade',true)}</footer>
  </section>`;
}

export function wagerMarkup(g:GameState) {
  const id=g.wager!.id, t=DEPTHS[id], known=secrets();
  // Preview the same opening the player would get, including modifiers to the action count.
  const opening=rules.descend(g).descent!;
  const goal=remainingGoal(opening.depths!);
  const omen=g.challenge.measure?.omens[0];
  const choices=tablesFor(g,known).filter(other=>other!==id);
  const notes=[
    {id:'rules', label:'Rules', text:`<p>${t.rule}</p>
      <p>Win to keep your Omen reward and take the relic to the Workshop. Other changes stay on this board.</p>`},
    {id:'clue', label:known.has(halfKey(id))?'Receipt':'Pencil mark', text:receiptLink(id,false,'Open Ledger')},
  ];
  if (choices.length) notes.push({id:'tables', label:'Boards', text:choices.map(other=>
    key('choose-'+other, DEPTHS[other].name+(known.has(halfKey(other))?' ✓':''))).join('')});

  return `<section class="dp-sheet dp-wager">
    <h2 id="dp-wager-name" tabindex="-1" autofocus>${t.name}</h2>
    ${diagram(id,opening)}
    <div class="dp-counts">
      <div><small>Target</small><b>${number(opening.target)}</b></div>
      <div><small>Actions</small><b>${opening.actions}</b></div>
      ${omen?omenSeal(omen):''}
    </div>
    ${goal?`<p class="dp-required"><b>Also required</b> · ${goal}</p>`:''}
    <div class="dp-stakes">
      <div class="dp-loss">${brokenGlass}<div><small>Risk</small><p>Losing or conceding ends your Attempt.</p></div></div>
      <div class="dp-win">${treasureArt(id)}<div><small>Reward · Exclusive relic</small>
        <h3>${t.relic}</h3><p>${t.power}</p></div></div>
    </div>
    <div class="dp-more">${notes.map(n=>`<button type="button" data-deep="note" aria-expanded="false" aria-controls="dp-${n.id}">${n.label}</button>`).join('')}</div>
    ${notes.map(n=>`<div class="dp-insert ${n.id}" id="dp-${n.id}" hidden>${n.text}</div>`).join('')}
    <footer>${key('close','Go back')}${key('descend','Accept wager',true)}</footer>
  </section>`;
}

type Update = (next:GameState, effect?:ActionResult)=>void;
function chamber(parent:GameState, update:Update, selected:Picked=null, last='', fresh=false) {
  const g=parent.descent!, d=g.depths!, id=d.id, t=DEPTHS[id];
  const finished=g.phase!=='playing', won=g.phase==='victory';
  const caseCount=g.relics.length+(g.treasures?.length??0);
  const legal = !selected ? [] : 'relic' in selected ? rules.virtueTargets(g,selected) : 'hand' in selected ? rules.placementTargets(g,selected.hand) : [...rules.moveTargets(g,selected.point),pullPoint(g,selected.point)];
  const hand = g.hand.map((s,i)=>`<button data-deep="hand-${i}" aria-label="${nameOf(s)}" title="${nameOf(s)}" class="${selected && 'hand' in selected && selected.hand===i?'selected':''}">${stoneSvg(s)}<small>${s.baseValue}</small></button>`).join('');
  const slot=selected && 'hand' in selected ? selected.hand : -1;
  const from=selected && 'point' in selected ? selected.point : -1;
  const stone=g.hand[slot] ?? g.board[from];
  const chalk=rules.chalkTargets(g);
  // With an empty hand and no slide, Chalk may be all that is left to play.
  const chalkLeft=chalk.length>0 && !g.hand.length && !g.board.some((s,i)=>s && rules.moveTargets(g,i).length);
  let note=stone ? nameOf(stone) : g.hand.length ? 'Choose a stone from your hand or the board.' :
    chalkLeft ? 'Chalk can still be drawn for free.' : 'Choose a stone on the board to slide.';
  const modes: (VirtueMode|null)[]=[];
  const choose=(label:string,mode:VirtueMode|null)=>key('virtue-'+(modes.push(mode)-1),label);
  const placements:string[]=[];
  if (selected && 'relic' in selected) {
    const {prompt,options,pages}=virtueMenu(g,selected);
    note=prompt;
    if(selected.page>0) placements.push(choose('Previous',{...selected,page:selected.page-1}));
    for(const option of options) placements.push(choose([option.label,option.note].filter(Boolean).join(' · '),option.next));
    if(selected.page+1<pages) placements.push(choose('Next',{...selected,page:selected.page+1}));
    placements.push(choose('Cancel',null));
  } else if(!finished) {
    for(const relic of virtueKeys) if(rules.virtueStones(g,relic).length) {
      placements.push(choose(RELIC_DEFS[relic].name,{kind:'virtue',relic,page:0}));
    }
  }
  const extras:string[]=[];
  const other:string[]=[];
  const choices: (()=>ActionResult)[]=[];
  const add=(title:string,fn:()=>ActionResult)=>extras.push(key('use-'+(choices.push(fn)-1),title));
  const option=(title:string,fn:()=>ActionResult)=>other.push(key('use-'+(choices.push(fn)-1),title));
  const width = !d.exchanged && !d.turn ? account(secrets()).pocket : 0;
  if (slot>=0 && width) g.bag.slice(0,width).forEach((s,i)=>{
    add('Exchange for '+nameOf(s),()=>({ok:true,state:pocket(g,slot,i,secrets())}));
  });
  const cost=rules.actionPrice(g);
  if (cost!=null && g.money>=cost) add('Buy action $'+cost,()=>rules.buyAction(g));
  if (rules.retortTargets(g).includes(from)) add('Retort',()=>rules.retortStone(g,from));
  if (rules.springTargets(g).includes(from)) add('Spring',()=>rules.springStone(g,from));
  if (rules.chalcedonyTargets(g).includes(from)) add('Chalcedony',()=>rules.chalcedonyStone(g,from));
  const magnet=g.memory.magnet, pulls=rules.pullTargets(g);
  if (magnet && pulls.length) {
    const puller=magnet.wake ? RELIC_DEFS['the-wake'] : magnet.whirlpool ? ENGRAVING_DEFS.whirlpool : STONE_DEFS.magnetic;
    if (!selected) note=puller.name+' · Choose a stone to pull into point '+(magnet.to+1)+' for free.';
    if (pulls.includes(from)) {
      note+=' · Free to pull into point '+(magnet.to+1);
      add('Pull',()=>rules.pullStone(g,from));
    }
    // The offer alone may hold the Measure open, and the same slide may be worth an action.
    add('Skip pull',()=>({ok:true,state:rules.declineWhirlpool(g)}));
  }
  if (rules.previewInvert(g).score) add('Invert',()=>rules.invertWorld(g));
  if (slot>=0) {
    for (const i of rules.altarTargets(g,slot)) add('Altar · line '+(i+1),()=>rules.sacrificeStone(g,slot,i));
    for (const i of rules.exchangeTargets(g,slot)) add('Exchange · '+(i+1),()=>rules.exchangeStone(g,slot,i));
  }
  for (const turn of rules.wheelTurns(g)) add('Ring '+(turn.ring+1)+(turn.direction===1?' ↻':' ↺'),()=>rules.turnWheel(g,turn));
  if (!finished) {
    if (rules.copySources(g).includes(from)) add('Copy this face',()=>({ok:true,state:rules.chooseCopy(g,from)}));
    for (const i of chalk) option('Chalk · '+(i+1),()=>rules.drawChalk(g,i));
    for (const line of rules.burinLines(g)) for (const a of line.from) for (const b of line.to) {
      for (const cut of g.engravings[a]) {
        const step=rules.engraveCopy(g,a,b,cut);
        if (step.ok) option('Copy '+cut+' · '+(a+1)+' → '+(b+1),()=>step);
      }
    }
    for (const step of rules.processionSteps(g)) if (step.lead===from) {
      add('Procession → '+(step.to+1),()=>rules.processionMove(g,step));
    }
    for (const step of rules.reversalSteps(g)) if (step.from===from) add('Reverse → '+(step.to+1),()=>rules.reverseStones(g,from,step.to));
    g.memory.transmute?.forEach((t,j)=>{
      if (t.targets.includes(from)) add('Turn '+t.color,()=>rules.transmuteStone(g,j,from));
    });
    if (rules.relicReady(g,'needle')) {
      for (const s of [...g.bag].sort((a,b)=>a.id.localeCompare(b.id))) option('Needle · '+nameOf(s),()=>rules.pointNeedle(g,s.id));
    }
    const pages=rules.openPages(g);
    if (pages.length && rules.relicReady(g,'the-open-book')) {
      const orders=pages.length===3?[[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]]:pages.length===2?[[0,1],[1,0]]:[[0]];
      for(const order of orders) option('Order · '+order.map(i=>pages[i].color+' '+pages[i].baseValue).join(' / '),()=>rules.arrangeBag(g,order));
    }
    if (slot>=0) rules.peekReplacements(g).forEach((s,pick)=>add('Draw '+nameOf(s),()=>rules.discardStone(g,slot,{pick:pick as 0|1})));
    if (rules.pocketsReady(g)) {
      for(let a=0;a<g.hand.length;a++) for(let b=a+1;b<g.hand.length;b++) for(let c=b+1;c<g.hand.length;c++) {
        const step=rules.discardPockets(g,[a,b,c]);
        if(step.ok) option('Discard '+[a+1,b+1,c+1].join(', '),()=>step);
      }
    }
  }
  const lit=selected ? legal : pulls;
  const told=[last,d.message].filter(Boolean).join(' · ') || (selected || !pulls.length ? 'Light marks your legal destinations.' : 'Light marks the stones you can pull.');
  const controls=finished?`<h3>${won?'The table is yours':'Your Attempt is over'}</h3>${won?prize(id):''}${key('return',won?'To the Workshop':'View record',true)}`:
    `<div class="dp-hand">${hand}</div>
     <p class="dp-note">${note}</p>
     <p id="dp-forecast" aria-live="polite">${told}</p>
     <div class="dp-actions">${placements.join('')}${slot>=0 && g.bag.length && g.actions>0?key('discard','Discard'):''}${extras.join('')}</div>
     ${other.length?`<details${chalkLeft?' open':''}><summary>Use a relic</summary>`+other.join('')+'</details>':''}
     <details><summary>${g.bag.length} in bag · ${caseCount} ${caseCount===1?'relic':'relics'} · $${g.money}</summary>
      ${g.relics.map(r=>'<p><strong>'+RELIC_DEFS[r].name+'</strong> '+RELIC_DEFS[r].effect+'</p>').join('')}
      ${(g.treasures??[]).map(id=>prize(id)).join('')}${powers(g)}
      <p>${g.bag.map(nameOf).sort().join('<br>')}</p></details>
     <footer>${key('quit','Concede…')}<span>For ${t.relic}</span></footer>`;
  const pressed=dialog()?.contains(document.activeElement) ? (document.activeElement as HTMLElement).dataset.deep : undefined;
  const host=open(`<section class="dp-offer"><div>${diagram(id,g,{chosen:selected,legal:lit})}${id==='counter'?ledger(d):''}</div><article>
    <small>${tier(id)} · ${g.instrumentId}</small><h2>${t.name}</h2>
    <div class="dp-figures"><span><b>${formatPoints(g.scoreExact)}</b> of ${number(g.target)}</span><span><b>${g.actions}</b> ${g.actions===1?'action':'actions'} left</span></div>
    ${finished?'':progress(g)}
    <p>${t.rule}</p>${receiptLink(id,fresh)}
    ${width && !finished?'<small>Spare pocket · Choose a hand stone for one free exchange.</small>':''}
    ${controls}</article></section>`,'dp-table dp-night',true);
  // The redraw has replaced the key that had the focus. This comes before the points answer a focus with a forecast.
  if (pressed) for (const next of [`[data-deep="${pressed==='cancel'?'quit':pressed}"]`,`[data-deep^="${pressed.split('-')[0]}-"]`,'[data-deep="return"]','.dp-hand button','.dp-spot']) {
    const target=host.querySelector<HTMLElement>(next);
    target?.focus({preventScroll:true});
    if (target) break;
  }
  const forecast=(e:Event)=>{
    const point=(e.target as Element).closest<HTMLElement>('[data-deep^="seat-"]');
    if (!point || finished) return;
    host.querySelectorAll('.dp-ghost').forEach(s=>s.remove());
    const i=Number(point.dataset.deep!.split('-')[1]);
    const hint=host.querySelector<HTMLElement>('#dp-forecast')!;
    if (!legal.includes(i)) {hint.textContent=point.title;return;}
    const preview=nextMove(g,selected,i);
    if (!preview?.ok) return;
    const amount=preview.state.score-g.score;
    const next=preview.state;
    const goal=next.depths && remainingGoal(next.depths);
    const result=next.phase==='victory'?'Wins the wager':next.phase==='defeat'?'Ends the Attempt':next.actions+(next.actions===1?' action left':' actions left');
    hint.textContent='+'+number(amount)+' points · '+result+(next.score>=next.target && goal?' · '+goal:'');
    const previewBoard=host.querySelector<HTMLElement>('.dp-board')!;
    previewBoard.querySelectorAll('.dp-ghost').forEach(s=>s.remove());
    if (['hourglass','observatory','serpent'].includes(id)) {
      preview.state.board.forEach((s,pos)=>{
        if (!s || g.board[pos]?.id===s.id) return;
        previewBoard.querySelector('[data-deep="seat-'+pos+'"]')?.insertAdjacentHTML('beforeend','<span class="dp-ghost">'+stoneSvg(s)+'</span>');
      });
    }
  };
  const clear=()=>{
    host.querySelectorAll('.dp-ghost').forEach(s=>s.remove());
    const note=host.querySelector<HTMLElement>('#dp-forecast');
    if (note) note.textContent=told;
  };
  document.addEventListener('pointermove',follow,true);
  // What a finger has read stays until it touches something else.
  host.onpointerover=e=>{
    if (e.pointerType==='touch' && !(e.target as Element).closest('.dp-spot')) clear();
    forecast(e);
  };
  host.onpointerout=e=>{
    const p=(e.target as Element).closest('.dp-spot');
    if (p && !p.contains(e.relatedTarget as Node|null) && e.pointerType!=='touch') clear();
  };
  host.querySelectorAll('.dp-spot').forEach(el=>el.addEventListener('focus',forecast));
  host.onpointerleave=e=>{if (e.pointerType!=='touch') host.querySelectorAll('.dp-ghost').forEach(s=>s.remove());};
  function take(result:ActionResult|null) {
    if (!result?.ok) return;
    const invest=(step:ActionResult)=>{
      if (step.investment) chooseInvestment(step.investment,step,commit);
      else commit(step);
    };
    const replay = (step:ActionResult) => offerSpool(step, invest);
    if (result.pyre) chooseOffering(g,result,replay);
    else replay(result);
  }
  function commit(result:ActionResult) {
    const discoveryId=discovery(g,result);
    const fresh=discoveryId && noteSecrets(discoveryId);
    const next={...parent,descent:result.state};
    // The keys are drawn anew, and another may come up where the one that was pressed stood.
    turnPage();
    if (result.state.phase === 'defeat') {
      dismiss();
      update(rules.finishDescent(next));
      return;
    }
    update(next);
    // The next turn begins at the hand.
    if (host.contains(document.activeElement)) host.querySelector<HTMLElement>('.dp-hand button')?.focus({preventScroll:true});
    chamber(next,update,null,'+'+number(result.state.score-g.score)+' points',!!fresh);
    // A mouse at rest is told of the point drawn anew under it. What the action scored stays until it goes to another.
    const read=host.onpointerover!;
    host.onpointerover=e=>{if (e.pointerType==='touch' || e.clientX!==mouse[0] || e.clientY!==mouse[1]) read.call(host,e);};
    animateTurn(g,result.state);
  }
  host.onclick=e=>{
    const action=(e.target as Element).closest<HTMLElement>('[data-deep]')?.dataset.deep;
    if (!action) return;
    if (action==='receipts') { readReceipts(); return; }
    if (action==='return' || action==='confirm') { dismiss();update(rules.finishDescent(parent,action==='confirm'));return; }
    if (finished) return;
    const [cmd,n]=action.split('-'), i=Number(n);
    // Stones and points are pressed in quick succession. Any other key gives way to new ones.
    if (cmd!=='hand' && cmd!=='seat') turnPage();
    if (action==='quit') {
      host.querySelector('footer')!.innerHTML=key('cancel','Keep playing')+key('confirm','Concede and end Attempt');
      host.querySelector<HTMLElement>('[data-deep="cancel"]')!.focus({preventScroll:true});
    } else if(action==='cancel') chamber(parent,update,selected,last);
    else if(cmd==='virtue') chamber(parent,update,modes[i],last);
    else if(cmd==='hand') chamber(parent,update,slot===i?null:{hand:i},last);
    else if(cmd==='seat' && legal.includes(i)) take(nextMove(g,selected,i));
    else if(cmd==='seat') chamber(parent,update,g.board[i] && from!==i?{point:i}:null,last);
    else if(cmd==='discard') take(rules.discardStone(g,slot));
    else if(cmd==='use') take(choices[i]());
    else if(cmd==='fire') take({ok:true,state:rules.feedFurnace(g,i)});
    else if(cmd==='planet') take(rules.turnPlanet(g,rules.planetTurns(g)[i]));
  };
}

export function powersMarkup(g:GameState) {
  const loan=loanOf(g);
  const held=(g.treasures??[]).map(id=>prize(id,loan && !loan.treasures?.includes(id) ? 'Out on loan.' : g.memory.treasuresSpent?.includes(id) ? 'Trigger spent for this Measure.' : ''));
  return `<section class="dp-power"><small>The Deeper Measures</small><h2>Relics from below</h2>${held.join('')}${suppressionFor(rules.measureOf(g)).relics?'<p>Relics are silent this Measure.</p>':powers(g)}<footer>${key('close','Close')}</footer></section>`;
}

function ask(g:GameState, kind:'wager'|'deal'|'powers', update:Update) {
  const content = kind==='wager' ? wagerMarkup(g) : kind==='deal' ? proposal(g) : powersMarkup(g);
  const host=open(content,kind==='deal'?'dp-paper':kind==='wager'?'dp-night':'');
  if (kind==='wager') host.setAttribute('aria-labelledby','dp-wager-name');
  host.onclick=event=>{
    const button=(event.target as Element).closest<HTMLElement>('[data-deep]');
    const action=button?.dataset.deep;
    if (!action || action.startsWith('seat-')) return;
    if (action==='note') {
      for (const toggle of host.querySelectorAll<HTMLButtonElement>('.dp-more button')) {
        const note=host.querySelector<HTMLElement>('#'+toggle.getAttribute('aria-controls'))!;
        note.hidden=toggle!==button || !note.hidden;
        toggle.setAttribute('aria-expanded',String(!note.hidden));
      }
      host.querySelector('.dp-insert:not([hidden])')?.scrollIntoView({block:'nearest'});
      return;
    }
    if (kind==='wager' && action==='receipts') {
      readReceipts(()=>ask(g,kind,update));
      return;
    }
    if (kind==='wager' && action.startsWith('choose-')) {
      const id=tablesFor(g,secrets()).find(id=>action==='choose-'+id);
      turnPage();
      if (id && g.wager) ask({...g,wager:{ ...g.wager,id }},kind,update);
      host.scrollTop=0;
      return;
    }
    dismiss();
    if (action==='accept' || action==='refuse') {
      const next=rules.answerProposition(g,action==='accept');
      update(next);
      if (next.proposition?.accepted) ask(next,'deal',update);
    } else if (action==='descend') {
      const next=rules.descend(g);
      update(next);
    } else if (action.startsWith('planet-')) {
      const result=rules.turnPlanet(g,rules.planetTurns(g)[Number(action.slice(7))]);
      update(result.state,result);
    } else if (action.startsWith('fire-')) update(rules.feedFurnace(g,Number(action.slice(5))));
  };
}

/** The keys stay under the Escape menu, which gives the focus back to them. */
export function deeperControls(g:GameState|null,record:boolean,update:Update,menu=false) {
  const attach=(kind:'wager'|'deal'|'powers',selector:string,label:string,enabled:boolean)=>{
    const parent=enabled?document.querySelector(selector):null;
    let button=document.querySelector<HTMLButtonElement>('#dp-'+kind);
    if (button && button.parentElement!==parent) { button.remove();button=null; }
    if (!g || !parent) return;
    if (!button) {
      button=document.createElement('button');
      button.id='dp-'+kind;
      button.type='button';
      button.className='dp-button';
      button.setAttribute('aria-haspopup','dialog');
      parent.append(button);
    }
    button.textContent=label;
    button.onclick=e=>{ e.stopPropagation();ask(g,kind,update); };
  };
  const p=g?.proposition;
  attach('wager','.kept-keys','Descend ↓',!!g?.wager && !g.wager.outcome && record);
  const declined=p?.declined && document.activeElement?.id==='dp-deal';
  attach('deal','#den-purse',p ? (p.accepted?'Receipt · ':'Proposition ')+terms(p).label : '',
    !!p && !p.declined && !record && g?.phase==='shop');
  // The key of a declined offer is gone. The stand takes the focus it had.
  if (declined) document.querySelector<HTMLElement>('.den:not([inert]) :is(.ware-buy:not([aria-disabled]), .restock-key, .lever):not(:disabled, [inert])')?.focus({preventScroll:true});
  attach('powers','.relic-rack','✧ Depths · '+(g?.treasures?.length??0),!!g?.treasures?.length && g.phase==='playing');
  if (g?.descent && !menu && !dialog()) chamber(g,update);
}

export function previewIndex() {
  const boards=(ids:DepthId[])=>ids.map(id=>`<a href="?showcase=${id}">${diagram(id)}<strong>${DEPTHS[id].name}</strong><small>${number(DEPTHS[id].target)} · ${DEPTHS[id].actions} actions</small></a>`).join('');
  const deals=(Object.keys(TERMS) as Term[]).map(kind=>{
    const { name, label }=terms({kind});
    return `<a href="?showcase=${kind}">${name} <b>${label}</b></a>`;
  }).join('');
  open(`<section class="dp-index"><small>Ninefold · Private playtest</small><h2>The Deeper Measures</h2>
    <p>Propositions begin at Degree I. The Deeper Measures open at Degree V. These trials keep their own save in this tab.</p>
    <a class="try-press" href="?showcase=lion">The Green Lion · Nine new relics</a>
    <a class="try-press" href="?showcase=virtues">The Hidden Virtues · Nine new relics</a>
    <a class="try-press" href="?showcase=stonework">The Mason’s Tools · Five relics</a>
    <a class="try-press" href="?showcase=relics">The Deeper Measures · All 21 relics</a>
    <a class="try-press" href="?showcase=press">The Thirteenth Receipt · Try the puzzle with all six slips</a>
    <h3>After III · Lesser Depths</h3><nav>${boards(DEPTH_IDS.slice(0,6))}</nav>
    <h3>After VI · Greater Depths</h3><nav>${boards(DEPTH_IDS.slice(6))}</nav>
    <a class="try-press" href="?showcase=counter">Spoiler · Try the thirteenth board</a>
    <h3>The Shopkeeper’s propositions</h3><nav class="dp-offers">${deals}</nav>
    <a class="dp-exit" href="./">Open the regular game →</a></section>`,'dp-gallery',true);
}

function relicIndex() {
  const drawers = (ids:DepthId[])=>ids.map(id=>`<a href="?showcase=${id}">${prize(id)}</a>`).join('');
  open(`<section class="dp-index dp-drawer"><small>Ninefold · Illustrated catalogue</small>
    <h2>The Shopkeeper’s Cabinet</h2><a class="try-press" href="?showcase=all">← All trials</a>
    <h3>Permanent additions to the Workshop</h3>
    <p>Join the six receipts, solve the punch and win at the Counter. Choose a relic below to try it.</p>
    <div class="dp-plates">${RECEIPT_RELICS.map((id,i)=>`<a href="?showcase=${id}">${receiptPrize(i)}</a>`).join('')}</div>
    <h3>Exclusive to this Attempt · After III</h3>
    <div class="dp-plates">${drawers(DEPTH_IDS.slice(0,6))}</div>
    <h3>Exclusive to this Attempt · After VI</h3>
    <div class="dp-plates">${drawers(ALL_DEPTH_IDS.slice(6))}</div>
    <a class="try-press" href="?showcase=all">← All trials</a></section>`,'dp-gallery',true);
}

// Development gallery and a repeatable hand for comparing the same mill with different relics.
function stoneworkIndex() {
  const cards = stonework.map(id => {
    const { name, rarity, effect } = RELIC_DEFS[id];
    const { feat, n } = FINDS.find(find => find.kind === 'relics' && find.id === id)!;
    return `<a href="?showcase=${id}"><span class="sw-object">${relicMedallion(id)}</span>
      <small>${rarity}</small><strong>${name}</strong><p>${effect}</p>
      <div><small>Unlock</small>${featWords(feat,n).replace(/^scoring /, 'Score ')}${feat === 'simple' ? ' in one Attempt' : ''}.</div></a>`;
  }).join('');
  open(`<section class="dp-index sw-index">
    <small>Ninefold · Private playtest</small><h2>The Mason’s Tools</h2>
    <nav>${cards}</nav>
    <a class="dp-button" href="?showcase=stonework-all">Play with all five</a>
    <p>Choose a relic to try it alone. Start with three red Stones. Trial play leaves your regular save untouched.</p>
  </section>`, 'sw-gallery', true);
}

const trialHints:Record<VirtueId | LionId,string> = {
  'brass-hinge':'Complete the right edge, then the right spoke. Each new junction refunds an action.',
  'millwrights-axle':'Finish the right edge. Its top corner is a Pearl worth 40. Then finish the right spoke.',
  'ariadnes-spool':'Finish the right spoke for three mills. Save the spool and finish the top spoke for eight replays.',
  'camera-obscura':'Choose the Camera and a red stone from the bag. Fill the gap on the bottom edge for free.',
  'promissory-note':'Place Malachite at top right. Invest, then complete the right edge to recoup $5 and an action.',
  'green-lion':'Place the green-banded Malachite at top right. Invest $5 to turn 40 into 120, then finish the right edge.',
  'eurydices-farewell':'Slide the top Phantom inward one step. Place red at the top of the inner ring to replay both mills.',
  'croesus-stater':'Place Gold at top right. The Eternal beside it makes the Gold score again.',
  'still-point':'Use The Still Point to put the blue Eternal in the top right corner, then complete the right edge.',
  'carpenters-square':'Finish the red side at top right. Place again on that ring for free.',
  'last-tessera':'Choose the Tessera, then a blue stone for the last gap.',
  trestle:'Choose the Trestle and a red stone for the middle of the left spoke.',
  'weavers-shuttle':'The last score was an Exchange. Slide the top middle stone inward.',
  'tide-clock':'Slide the charged Moonstone inward. It will keep both charges.',
  'regents-seal':'Place red in the middle of the left spoke. Check all seven bases.',
  'divining-rod':'Inspect the Rod in the Workshop. Choose a stone to see the pair before buying.',
  'picos-chameleon':'Use Pico twice with The Bestiary. Choose red to complete either side.',
  'ovids-metamorphoses':'Three natures already scored. Complete the two sides with different Chimeras.',
};

function virtueIndex(lion = false) {
  const cards = (lion ? LION_RELICS : VIRTUE_RELICS).map(id => {
    const { name, rarity, effect } = RELIC_DEFS[id];
    const { feat, n } = FINDS.find(find => find.kind === 'relics' && find.id === id)!;
    const unlock = featWords(feat,n) + (['bridge','linked','reflection'].includes(feat) ? ' in one Attempt' : '');
    return `<a href="?showcase=${id}" title="${trialHints[id]}">
      <span class="sw-object">${relicMedallion(id)}</span>
      <div><small>${rarity}</small><strong>${name}</strong></div>
      <p>${effect.replace(/ When you gain this relic, .+$/, '')}</p>
      <footer><b>Unlock by</b> ${unlock}.</footer></a>`;
  }).join('');
  open(`<section class="dp-index hv-index">
    <small>Ninefold · Private playtest</small><h2 tabindex="-1" autofocus>${lion ? 'The Green Lion' : 'The Hidden Virtues'}</h2>
    <nav>${cards}</nav>
    <p>Choose a relic to play a prepared Measure. Your regular save stays untouched.</p>
  </section>`, 'sw-gallery hv-gallery', true).setAttribute('aria-label','Nine playable relics');
}

function virtueTrial(id: VirtueId): GameState {
  const g = rules.createRun(183, { keepsakes:false, challenges:false });
  g.pendingNatures = [];
  g.auspices = [];
  if (id === 'divining-rod') {
    const shop = rules.setTarget(g,0);
    shop.shop!.relics[0] = { id, sold:false };
    shop.money = 50;
    return shop;
  }
  g.relics = [id];
  const pool: Stone[] = [...g.hand,...g.bag].map(s => ({...s, intrinsic:'stone', rarity:'common'}));
  const red = (): Stone => ({...pool.shift()!,color:'red'});
  const bridge = id === 'trestle' || id === 'regents-seal';
  const slide = id === 'weavers-shuttle' || id === 'tide-clock';
  const beasts = id === 'ovids-metamorphoses' || id === 'picos-chameleon';
  const points = bridge ? [6,7,0,22,23,16] : slide ? [0,1,2,8,10] : beasts ? [0,1,4,5] :
    id === 'last-tessera' ? [0,1,2,3,4,5,6] : [0,1];
  for (const i of points) g.board[i]=red();
  g.hand = pool.splice(0,g.hand.length);
  g.bag = pool;
  g.hand[0].color = id === 'last-tessera' ? 'blue' : 'red';
  if (id === 'trestle') {
    g.bag[0].color = 'red';
    for (const s of g.hand) s.color='blue';
  }
  if (id === 'regents-seal') Object.assign(g.board[7]!,{intrinsic:'crown',rarity:rarityOf('crown')});
  if (id === 'tide-clock') {
    const stone = g.board[1]!;
    Object.assign(stone,{intrinsic:'moonstone',rarity:rarityOf('moonstone')});
    g.memory.moon = { [stone.id]:2 };
  }
  if (id === 'weavers-shuttle') g.memory.lastExchange = true;
  if (beasts) {
    if (id === 'picos-chameleon') g.relics.push('the-bestiary','ovids-metamorphoses');
    const first = g.hand[0], second = id === 'picos-chameleon' ? g.bag[0] : g.hand[1];
    Object.assign(first,{color:'red',intrinsic:'crown',chimera:true,rarity:rarityOf('chimera')});
    Object.assign(second,{color:'red',intrinsic:'mirror',chimera:true,rarity:rarityOf('chimera')});
    g.virtues = { faces:{ [first.id]:['gold','ruby','void'] } };
    g.relicGrowth = { 'ovids-metamorphoses':75 };
  }
  g.completedMills=rules.standingLineColors(g).map(l=>l.millId);
  g.scoredLines=g.completedMills.slice();
  return rules.setTarget(rules.setActions(g,24),99_999);
}

function lionTrial(id: LionId): GameState {
  const g = rules.createRun(897, { keepsakes: false, challenges: false });
  g.relics = [id];
  g.pendingNatures = [];
  g.auspices = [];
  g.money = 20;
  let serial = 0;
  const stone = (intrinsic: Stone['intrinsic'] = 'stone', baseValue = 10): Stone => ({
    id: 'trial-' + ++serial, color: 'red', type: 'ordinary', intrinsic, rarity: rarityOf(intrinsic), baseValue,
  });
  const points: Record<LionId, number[]> = {
    'brass-hinge': [0,1,2,3,11], 'millwrights-axle': [0,1,2,3,11],
    'ariadnes-spool': [0,1,2,3,4,11,9], 'camera-obscura': [0,1,2,4,6],
    'promissory-note': [0,1,3], 'green-lion': [0,1,3], 'eurydices-farewell': [0,1,2],
    'croesus-stater': [0,1], 'still-point': [0,1,2,3],
  };
  for (const pos of points[id]) g.board[pos] = stone();
  g.hand = [stone(), stone(), stone(), stone()];
  g.bag = [stone(), ...(['blue','green','blue','green'] as const).map(color => ({...stone(), color}))];
  if (id === 'millwrights-axle') g.board[2] = stone('ruby', 40);
  if (id === 'promissory-note' || id === 'green-lion') g.hand[0] = stone('malachite', 40);
  if (id === 'eurydices-farewell') g.board[1] = stone('phantom');
  if (id === 'croesus-stater') {
    g.board[1] = stone('eternal');
    g.hand[0] = stone('gold');
  }
  if (id === 'still-point') g.bag[0] = { ...stone('eternal'), color: 'blue' };
  g.completedMills = rules.standingLineColors(g).map(l => l.millId);
  g.scoredLines = g.completedMills.slice();
  return rules.setTarget(rules.setActions(g, 16), 99_999);
}

export function previewGame(choice:string) {
  if (choice === 'lion') { virtueIndex(true); return; }
  const lion = LION_RELICS.find(id => id === choice);
  if (lion) return lionTrial(lion);
  if (choice === 'virtues') { virtueIndex(); return; }
  const virtue = VIRTUE_RELICS.find(id => id === choice);
  if (virtue) return virtueTrial(virtue);
  if (choice === 'stonework') { stoneworkIndex(); return; }
  const sample = stonework.find(id => id === choice);
  if (sample || choice === 'stonework-all') {
    let g = rules.createRun(183, { keepsakes:false, challenges:false });
    for (const id of sample ? [sample] : stonework) g = rules.grantRelic(g,id);
    const colors = ['red','blue','green','red','blue','green'] as const;
    const stones: Stone[] = colors.flatMap((color,i) => [1,2,3].map(n => ({
      id: 'trial-'+i+'-'+n, intrinsic: 'stone', type: 'ordinary', color, baseValue: 10,
    })));
    const count = g.hand.length;
    return rules.setTarget(rules.setActions({ ...g, hand:stones.slice(0,count), bag:stones.slice(count), auspices:[] },24),sample ? 400 : 1800);
  }
  if (choice==='relics') { relicIndex();return; }
  const ware=RECEIPT_RELICS.find(id=>id===choice);
  if (ware) {
    const visit=rules.setTarget(rules.createRun(183,{keepsakes:false,challenges:false}),0);
    const start=rules.leaveShop(rules.grantRelic(visit,ware));
    return rules.setTarget(rules.setActions(start,24),1200);
  }
  if (choice==='press' || choice==='counter') noteSecrets(...DEPTH_IDS.map(halfKey));
  if (choice==='counter') noteSecrets(pressKey);
  const id=choice==='press'?'observatory':ALL_DEPTH_IDS.find(id=>id===choice);
  const term=(Object.keys(TERMS) as Term[]).find(k=>k===choice);
  if (!id && !term) { previewIndex();return; }
  const round=id && ALL_DEPTH_IDS.indexOf(id)>=6?6:3;
  // Each prepared deal has a winning route under the wager's actual rules.
  const seeds:Record<DepthId,number>={
    hourglass:184, garden:184, mirror:183, altars:183, stair:183, lantern:188,
    observatory:198, furnace:184, flood:183, cathedral:187, serpent:187, chess:188, counter:193,
  };
  const seed=choice==='press'?seeds.counter:id?seeds[id]:183;
  let g=rules.createRun(seed,{degree:id ? 5 : 1,keepsakes:false});
  for (let i=1;i<=round;i++) {
    if (i>1) g=rules.leaveShop(g);
    g=rules.setTarget({...g,score:g.target,scoreExact:g.targetExact},g.target);
  }
  g=rules.grantRelic(g,'twin-crown');
  if (term) g=rules.grantRelic(g,'hourglass');
  g=rules.upgradeStone(g,g.bag[0].id,'ruby');
  g.bag=g.bag.map((s,i)=>({...s,baseValue:s.baseValue+(round===6?65:16)+(i===0?30:0)}));
  for (const f of Object.keys(g.mastery) as (keyof typeof g.mastery)[]) g.mastery[f]=round===6?6:2;
  g.money=12;
  g.wager=id ? {round,id}:undefined;
  g.proposition=term ? {kind:term, wanted:term==='named'?'hourglass':undefined}:undefined;
  return g;
}

export function showTrial(g:GameState,update:Update) {
  const back=document.createElement('a');
  back.className='dp-back';back.href='?showcase=all';back.textContent='← All trials';
  document.body.append(back);
  const lion = LION_RELICS.find(id => id === g.relics[0]);
  const sample = lion ?? VIRTUE_RELICS.find(id => id === g.relics[0] || id === g.shop?.relics[0]?.id && id === 'divining-rod');
  if (sample) {
    back.href=lion ? '?showcase=lion' : '?showcase=virtues';
    back.textContent='← Nine relics';
    const hint=document.createElement('span');
    hint.className='hv-hint';
    hint.textContent=trialHints[sample];
    back.after(hint);
    return;
  }
  if (g.phase==='playing') {
    if (stonework.some(id => id === g.relics[0])) {
      back.href='?showcase=stonework';
      back.textContent='← Five relics';
      return;
    }
    const i=RECEIPT_RELICS.indexOf(g.relics[0]);
    back.href='?showcase=relics';
    back.textContent='← All relics';
    const host=open(`<section class="dp-power"><small>Private playtest · Classic</small>
      ${receiptPrize(i)}
      <p>Try this relic with 24 actions and a target of 1,200. This practice Attempt leaves your save untouched.</p>
      ${key('play','Play the Measure',true)}</section>`);
    host.querySelector<HTMLButtonElement>('[data-deep="play"]')!.onclick=dismiss;
    return;
  }
  ask(g,g.wager?'wager':'deal',update);
  if (new URLSearchParams(location.search).get('showcase')==='press') {
    readReceipts(()=>ask(g,'wager',update));
  }
}

// Animate the committed positions. A forecast, a redraw or a reload never starts a turn.
function animateTurn(before:GameState, after:GameState) {
  const root=dialog()?.querySelector<HTMLElement>('.dp-board');
  const d=after.depths;
  if (!root || !d || !before.depths || motionStill()) return;
  const geo = depthBoard(d.id);
  const old = d.id==='mirror' ? rules.mirrorBoard(before) : before.board;
  const board = d.id==='mirror' ? rules.mirrorBoard(after) : after.board;
  const seat = (i:number)=>root.querySelector<HTMLElement>(`[data-deep="seat-${i}"]`);
  board.forEach((s,i)=>{
    if (!s || old[i]?.id===s.id) return;
    const to=geo.points[i];
    const from=geo.points[old.findIndex(t=>t?.id===s.id)];
    const stone=seat(i)?.querySelector('svg');
    if (!stone) return;
    if (from) {
      const dx=(from.x-to.x)*root.clientWidth/100;
      const dy=(from.y-to.y)*root.clientHeight/100;
      stone.animate([{translate:dx+'px '+dy+'px'},{translate:'0px 0px'}],{duration:380,easing:'cubic-bezier(.2,.65,.24,1)'});
    } else stone.animate([{opacity:0,scale:'.6'},{opacity:1,scale:'1.08',offset:.75},{scale:'1'}],{duration:250});
  });
  const closed=new Set(before.depths.closed);
  for (const i of d.closed) if (!closed.has(i)) {
    const point=seat(i);
    if (d.id==='flood') {
      point?.animate([{outline:'1px solid currentColor',scale:'.4',opacity:1},{outline:'1px solid transparent',scale:'1.9',opacity:0}],{duration:570,delay:i%8*32});
    } else point?.animate([{opacity:1,rotate:d.id==='garden'?'-50deg':'0deg',scale:'1.3'},{opacity:.33,rotate:'0deg',scale:'1'}],{duration:440});
  }
  for (const i of closed) if (!d.closed.includes(i)) {
    seat(i)?.animate([{opacity:.25,scale:'.25'},{opacity:1,scale:'1'}],{duration:400});
  }
  if (d.id==='chess' && d.turn!==before.depths.turn && d.turn%5===0) {
    root.querySelectorAll('.dp-spot i').forEach(el=>el.animate([{transform:'scaleX(0)'},{transform:'scaleX(1)'}],260));
  }
  if (d.id==='counter') {
    if (d.rightPage!==before.depths.rightPage) root.querySelector('.paid-page')?.animate([{opacity:0},{opacity:1}],450);
    if (payments(d)>payments(before.depths) || (d.signed && !before.depths.signed)) {
      const stamp=dialog()?.querySelectorAll('.dp-ledger .settled i');
      stamp?.item(stamp.length-1)?.animate([
        {opacity:0,scale:'2',rotate:'-18deg'},{opacity:1,scale:'.9',offset:.7},{scale:'1'},
      ],320);
    }
    if (claspOpen(d) && !claspOpen(before.depths)) {
      for (const side of root.querySelectorAll('.dp-clasp')) {
        side.animate([{translate:'0px 0px'},{translate:'var(--part) 0px'}],480);
      }
    }
    if (d.signed && !before.depths.signed) {
      root.querySelector('.dp-signature')?.animate([{strokeDashoffset:1},{strokeDashoffset:0}],650);
    }
  }
}
