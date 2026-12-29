import { expect, it, vi } from 'vitest';
import { opening } from '../src/replay';
import { createPlaylog, observe } from '../src/playlog';
import { beginSample, recordSample } from '../src/analytics';

it('requires consent, emits a single summary and counts only a prompt restart',async()=>{
  const data=new Map<string,string>();
  vi.stubGlobal('localStorage',{getItem:(k:string)=>data.get(k)??null,
    setItem:(k:string,v:string)=>data.set(k,v),removeItem:(k:string)=>data.delete(k)});
  const sent:Record<string,unknown>[]=[];
  vi.stubGlobal('fetch',async (_:string,options:RequestInit)=>{
    sent.push(JSON.parse(String(options.body)));
    return {ok:true};
  });
  const consent='ninefold-analytics-consent';
  try {
    const g=opening('2026-12-29');
    function start(){
      const log=createPlaylog();
      beginSample(log,g,'daily');
      observe(log,g);
      recordSample(log,g);
      return log;
    }
    expect(start().sample).toBeUndefined();
    data.set(consent,'local-only');
    const log=start();
    const end={...g,phase:'defeat' as const};
    observe(log,end);
    recordSample(log,end);
    recordSample(log,end);
    await Promise.resolve();
    expect(sent).toHaveLength(1);
    expect(sent[0]).toMatchObject({outcome:'defeat',mode:'daily',measures:[{kept:false}]});
    expect(sent[0]).not.toHaveProperty('seed');
    expect(sent[0]).not.toHaveProperty('localConsent');
    const next=start();
    await Promise.resolve();
    expect(sent[1]).toEqual({id:sent[0].id,restarted:true});
    data.delete(consent);
    recordSample(next,end,true);
    expect(next.sample).toBeUndefined();
    expect(sent).toHaveLength(2);
    data.set(consent,'new');
    data.set('ninefold-analytics-last',JSON.stringify({id:sent[0].id,time:Date.now()-301000}));
    start();
    expect(sent).toHaveLength(2);
  } finally {vi.unstubAllGlobals();}
});
