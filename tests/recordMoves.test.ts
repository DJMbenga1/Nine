import { expect, it } from 'vitest';
import { advance, opening, verify, type Recording } from '../src/replay';
import { track, recordingOf, discardStone, placeStone, placementTargets } from '../src/recordMoves';
import { AttemptSlot } from '../src/attempt';
import { createPlaylog, observe } from '../src/playlog';
import { vi } from 'vitest';

it('records only committed branches and survives serialization mid-Measure', () => {
  const day = '2026-12-29';
  const start = opening(day);
  track(start,{ticket:'test',steps:[]});
  const preview=placeStone(start,0,placementTargets(start,0)[0]);
  expect(preview.ok).toBe(true);
  expect(recordingOf(start)?.steps).toEqual([]);
  const game=discardStone(start,0).state;
  expect(recordingOf(game)?.steps).toEqual([{op:'discardStone',args:[0]}]);
  const data=new Map<string,string>();
  vi.stubGlobal('localStorage',{getItem:(k:string)=>data.get(k)??null,setItem:(k:string,v:string)=>data.set(k,v)});
  try {
    const playlog=createPlaylog();
    observe(playlog,game);
    playlog.recording=recordingOf(game);
    const slot=new AttemptSlot('ninefold-test');
    expect(slot.save({game,playlog,actionCount:1,purchases:0,chain:0,chainHeld:false,bestChain:0})).toBe(true);
    const resumed=slot.open()!;
    track(resumed.game,resumed.playlog.recording!);
    const next=discardStone(resumed.game,0).state;
    const log=recordingOf(next)!;
    expect(log.ticket).toBe('test');
    expect(log.steps.length).toBe(2);
    expect(log.steps.reduce(advance,opening(day)).hand).toEqual(next.hand);
  } finally { vi.unstubAllGlobals(); }
});

it('can replay a complete loss with no submitted score or final state',()=>{
  const day='2026-12-29';
  let g=opening(day);
  track(g,{steps:[]});
  while(g.phase==='playing' && g.bag.length) g=discardStone(g,0).state;
  while(g.phase==='playing' && g.hand.length) {
    const action=placeStone(g,0,placementTargets(g,0)[0]);
    expect(action.ok).toBe(true);
    g=action.state;
  }
  const {steps}:Recording=JSON.parse(JSON.stringify(recordingOf(g)));
  expect(verify(day,steps)).toEqual({victory:false,scores:[g.scoreExact]});
  expect(()=>verify(day,steps.slice(1))).toThrow();
});
