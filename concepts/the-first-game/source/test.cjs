const M=require('./game'), fs=require('fs'),assert=require('assert').strict;
const api=new WebAssembly.Instance(new WebAssembly.Module(fs.readFileSync('engine.wasm')),{env:{timer:()=>performance.now()}}).exports;
const raw=require('node:zlib').gunzipSync(fs.readFileSync('end9.gz'));
assert.equal(api.setup(),raw.length);
new Uint8Array(api.memory.buffer,api.db(),raw.length).set(raw);api.ready();
let seed=9759214;function rand(n){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(seed/4294967296*n)}
const mask=pts=>pts.reduce((a,i)=>a|1<<i,0);
const state=(a,b,x=0,y=0)=>({men:[mask(a),mask(b)],hand:[x,y],turn:0,quiet:0});
function choose(s,ms,d,hist=[],forced=0){
 let p=s.turn,q=p^1,prior=hist.slice(hist.length-s.quiet);
 prior.forEach((z,i)=>api.prior(i,z.men[z.turn],z.men[z.turn^1]));
 api.constrain(forced)
 const m=api.think(s.men[p],s.men[q],s.hand[p],s.hand[q],s.quiet,prior.length,ms,d);
 assert(M.legal(s).includes(m),'Illegal move '+m+' from '+JSON.stringify(s));return m;
}
assert.equal(M.legal(M.fresh()).length,24);
assert.equal(new Set(M.masks).size,16);
assert.deepEqual(M.adj.map(M.count).sort(),[...Array(12).fill(2),...Array(8).fill(3),...Array(4).fill(4)]);
assert.deepEqual(M.points(M.takeMask(mask([0,1,2,8]))),[8]);
assert.deepEqual(M.points(M.takeMask(mask([0,1,2]))),[0,1,2]);
let two=state([1,2,6,7],[9,3,5,16],5,5);
assert.equal(M.mills(M.land(two,24,0).men[0],0).length,2);
assert(M.legal(two).filter(m=>M.decode(m)[1]===0).every(m=>M.count(M.apply(two,m).men[1])===3));
assert.equal(M.count(M.destinations(state([1,2,4],[8,9,16]),1)),18);
assert.equal(M.result(state([0,2,4,6],[1,3,5,7]),[]).why,'blocked');
const loop=state([0,2,4,6],[8,10,12,14]);
assert.equal(M.result({...loop,quiet:8},[loop,two,two,two,loop,two,two,two]).why,'repeat');
assert.equal(M.result({...loop,quiet:100},[]).why,'limit');
const finish=state([1,2,11],[8,9,10]);
assert.equal(M.result(M.apply(finish,choose(finish,30,5)),[]).winner,0);
for(let [a,b,h,k,t] of [[[9,8],[1,15],7,7,10],[[7,10],[4,5],7,7,6],[[1,7],[9,15],7,7,0],[[8,1,10,0],[6,2,13],0,0,9]]){
 const z=state(a,b,h,k),m=choose(z,2500,9);
 console.log('tactic',a,b,M.text(m),'depth',api.depth(),api.score());
 assert.equal(M.decode(m)[1],t);
}
for(let j=0;j<1000;j++){
 let deck=Array.from(Array(24).keys()),pull=k=>Array.from({length:k},()=>deck.splice(rand(deck.length),1)[0]);
 let x=3+rand(3),y=3+rand(x===5?2:3);
 let s=state(pull(x),pull(y));if(M.result(s,[]))continue;
 let m=choose(s,50,10),score=api.score(),c=M.apply(s,m);
 if(M.result(c,[s]))assert(score>29000);
 else{choose(c,50,10);let other=api.score();assert.equal(Math.abs(score+other),score===0?0:1);}
}
console.log('1000 sampled endgames legal and distance-consistent');
let wins=0,loss=0,draw=0;
for(let g=0;g<(process.argv[2]==='short'?0:14);g++){
 let s=M.fresh(g%2),history=[],end;
 while(!end && history.length<180){
   let list=M.legal(s);
   let m=s.turn===0?choose(s,110,15,history):
      history.length<2?list[rand(list.length)]:choose(s,150,2,history);
   history.push(s);s=M.apply(s,m);end=M.result(s,history);
 }
 if(end?.winner===0)wins++;else if(end?.winner===1)loss++;else draw++;
 console.log(g+1,history.length,end,'vs depth 2',wins,loss,draw)
}
