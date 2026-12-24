async function startEngine(){
 const toBytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
 const {instance}=await WebAssembly.instantiate(toBytes("%%wasm%%"),{env:{timer:()=>performance.now()}});
 const api=instance.exports;
 const size=api.setup();
 let book=false;
 try{
   const stream=new Blob([toBytes("%%end%%")]).stream().pipeThrough(new DecompressionStream('gzip')).getReader();
   const table=new Uint8Array(api.memory.buffer,api.db(),size);
   let offset=0;
   for(;;){
     const {value,done}=await stream.read();
     if(done)break;
     table.set(value,offset);
     offset+=value.length;
   }
   if(offset!==size)throw Error("Endings");
   api.ready();book=true;
 }catch(e){console.warn('Using search for all endings',e);}
 function move({state:s,history,force,mode}){
   const who=s.turn,a=s.men[who],b=s.men[1-who],h=s.hand[who],k=s.hand[1-who];
   // All four inequivalent first placements, searched to thirteen plies.
   if(!a&&h===9&&(!b||k===8)&&mode===2&&!force){
     const i=31-Math.clz32(b);
     let p=9;
     if(b){
       const base=i<8||i>=16?(i%2?9:15):(i%2?7:9);
       const row=i>=16?2-(base>>3):base>>3;
       p=8*row+((base+2*((i%8)>>1))%8);
     }
     return {move:24|(p<<5)|(24<<10),opening:true};
   }
   history.forEach((v,i)=>api.prior(i,v.men[v.turn],v.men[1-v.turn]));
   api.constrain(force||0);
   const [ms,depth]=[[190,2],[590,6],[2100,23]][mode];
   const move=api.think(a,b,h,k,s.quiet,history.length,ms,depth);
   return {move,depth:api.depth(),nodes:api.searched(),score:api.score(),book};
 }
 return move;
}
const ready=startEngine();
onmessage=async event=>{
 try{postMessage((await ready)(event.data))}
 catch(e){postMessage({error:String(e)})}
}
