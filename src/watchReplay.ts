import { advance, opening, maxSteps, type Decision, type Deal } from './replay';
import { boardOf } from './game/board';
import { RELIC_DEFS, stoneTitle } from './game/defs';
import type { GameState, Stone } from './game/types';

const inks = { red:'#9a3526', blue:'#244d72', green:'#375e3b', prismatic:'#966716' };
const name = (s:Stone) => [s.color, s.intrinsic, stoneTitle(s), '+'+s.baseValue].filter(Boolean).join(' ');
const points = (s:string) => BigInt(s).toLocaleString();
function picture(g:GameState) {
  const { points:p, connections } = boardOf(g.boardId);
  const lines = connections.map(([a,b]) =>
    `<line x1="${p[a].x}" y1="${p[a].y}" x2="${p[b].x}" y2="${p[b].y}"/>`).join('');
  const seats = p.map(({x,y},i) => {
    const stone = g.board[i];
    const mark = stone ? (stone.intrinsic || 'stone')[0].toUpperCase() : '';
    return `<g transform="translate(${x} ${y})"><title>${i+1} · ${stone ? name(stone) : 'Empty'}</title>
      <circle r="${stone?3.6:1}" fill="${stone?inks[stone.color]:'#573920'}"/>
      <text y="1.35" text-anchor="middle" font-size="4" fill="#fff6dd" stroke="none">${mark}</text></g>`;
  }).join('');
  return `<svg viewBox="-5 -5 110 110" stroke="#49351f" stroke-width=".55" role="img" aria-label="Board after this decision">${lines}${seats}</svg>`;
}

// Keep a small, read-only view of the board. Rewinding never touches the live session.
export function watchReplay(day:string, steps:Decision[], deal?:Deal) {
  if (!Array.isArray(steps) || !steps.length || steps.length>maxSteps) throw Error();
  let state = opening(day,deal);
  const frames = [state];
  for (const step of steps) {
    state = advance(state,step);
    frames.push(state);
  }
  const viewer = document.createElement('dialog');
  viewer.className='observance filmstrip';
  viewer.innerHTML=`<button class="dismiss" aria-label="Close replay">×</button>
    <small>${deal?"RANKED":"THE OBSERVANCE"} · ${day}</small><h3></h3><div class="diagram"></div>
    <p class="readout"></p><p class="event"></p>
    <input type="range" min="0" max="${steps.length}" value="0" aria-label="Decision">
    <nav><button aria-label="Previous Measure">«</button><button aria-label="Previous decision">‹</button>
    <button>Play</button><button aria-label="Next decision">›</button><button aria-label="Next Measure">»</button>
    <select aria-label="Speed"><option value="1200">1×</option><option value="600">2×</option><option value="300">4×</option></select></nav>
    <details><summary>Hand and relics</summary><p></p><p></p></details>`;
  const find=(s:string)=>viewer.querySelector<HTMLElement>(s)!;
  const [prev,back,play,next,skip]=viewer.querySelectorAll<HTMLButtonElement>('nav button');
  const seek=viewer.querySelector('input')!;
  const speed=viewer.querySelector('select')!;
  let i=0, timer=0;
  function draw(at:number) {
    i=Math.min(steps.length,Math.max(0,at));
    const frame=frames[i];
    const step=steps[i-1];
    seek.value=String(i);
    find('h3').textContent=`Measure ${frame.round} · ${frame.phase} · ${i}/${steps.length}`;
    find('.diagram').innerHTML=picture(frame);
    find('.readout').textContent=`${points(frame.scoreExact)} / ${points(frame.targetExact)} points · ${frame.actions} actions · $${frame.money}`;
    const gained=frame.relics.filter(r=>!frames[i-1]?.relics.includes(r));
    const delta=BigInt(frame.runExact)-BigInt(frames[i-1]?.runExact??'0');
    find('.event').textContent=step ? [step.op.replace(/[A-Z]/g,c=>' '+c.toLowerCase()),
      ...gained.map(r=>RELIC_DEFS[r].name), delta>0n?'+'+delta.toLocaleString():''].filter(Boolean).join(' · ') : 'Opening deal';
    find('details p').textContent=frame.hand.map(name).join(' · ') || 'Empty hand';
    find('details p:last-child').textContent=frame.relics.map(r=>RELIC_DEFS[r].name).join(' · ') || 'No relics';
    prev.disabled=back.disabled=!i;
    next.disabled=skip.disabled=i===steps.length;
    if (i===steps.length) stop();
  }
  function stop() { clearInterval(timer); timer=0; play.textContent='Play'; }
  function start() {
    stop();
    if (i===steps.length) draw(0);
    play.textContent='Pause';
    timer=window.setInterval(()=>draw(i+1),Number(speed.value));
  }
  play.onclick=()=>timer?stop():start();
  speed.onchange=()=>{ if(timer) start(); };
  seek.oninput=()=>draw(Number(seek.value));
  back.onclick=()=>draw(i-1);
  next.onclick=()=>draw(i+1);
  prev.onclick=()=>draw(frames.findIndex(f=>f.round===Math.max(1,frames[i].round-1)));
  skip.onclick=()=>{const at=frames.findIndex(f=>f.round>frames[i].round);draw(at<0?steps.length:at);};
  find('.dismiss').onclick=()=>viewer.close();
  viewer.onclose=()=>{stop();viewer.remove();};
  draw(0);
  document.body.append(viewer);
  viewer.showModal();
}
