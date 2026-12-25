const Morris=(()=>{
 const FULL=16777215, OFF=24, bit=p=>1<<p, lines=[], positions=[], adj=Array(24).fill(0);
 const sides=[[0,0],[1,0],[2,0],[2,1],[2,2],[1,2],[0,2],[0,1]];
 const name=[];
 for(let r=0;r<3;r++){
   for(let i=0;i<8;i++){
     const [x,y]=sides[i].map(t=>r+t*(3-r));
     positions.push([x,y]);
     name.push("ABCDEFG"[x]+(7-y));
     if(i%2===0)lines.push([8*r+i,8*r+i+1,8*r+(i+2)%8]);
   }
 }
 for(let i=1;i<8;i+=2)lines.push([i,i+8,i+16]);
 for(const [p,q,r] of lines){
   adj[p]|=bit(q);adj[q]|=bit(p)|bit(r);adj[r]|=bit(q)
 }
 const all=positions.map((_,i)=>i);
 const points=mask=>all.filter(i=>mask&bit(i));
 const masks=lines.map(line=>line.reduce((m,p)=>m|bit(p),0));
 const count=m=>{let n=0;while(m){m&=m-1;n++}return n};
 const fresh=(first=0)=>({men:[0,0], hand:[9,9],turn:first, quiet:0});
 const phase=(s,p=s.turn)=>s.hand[p]?'placing':count(s.men[p])===3?'flying':'sliding';
 const at=(s,i)=>s.men[0]&bit(i)?0:s.men[1]&bit(i)?1:-1;
 function mills(a,p){return lines.filter((line,j)=>(masks[j]&a)===masks[j]&&(p==null||line.includes(p)))}
 function takeMask(b){
   let safe=0;
   for(const m of masks)if((m&b)===m)safe|=m;
   return (b&~safe)||b;
 }
 function land(s,f,t){
   const men=s.men.slice(),hand=s.hand.slice(),p=s.turn;
   if(f===OFF)hand[p]--;
   men[p]=(men[p]&~bit(f))|bit(t);
   return {...s,men,hand};
 }
 function destinations(s,f){
   const empty=FULL&~(s.men[0]|s.men[1]);
   if(s.hand[s.turn])return f===OFF?empty:0;
   if(!(s.men[s.turn]&bit(f)))return 0;
   return count(s.men[s.turn])===3?empty:adj[f]&empty;
 }
 function encode(f,t,c=OFF){return f|(t<<5)|(c<<10)}
 function decode(m){return [m&31,(m>>5)&31,m>>10]}
 function legal(s){
   const who=s.turn,a=s.men[who],b=s.men[who^1],out=[];
   for(const f of s.hand[who]?[OFF]:points(a)){
     for(const t of points(destinations(s,f))){
       const moved=(a&~bit(f))|bit(t);
       if(b&&masks.some(mask=>(mask&bit(t))&&(moved&mask)===mask)){
         for(const c of points(takeMask(b)))out.push(encode(f,t,c))
       }else out.push(encode(f,t));
     }
   }
   return out;
 }
 function apply(s,m){
   const [f,t,c]=decode(m),next=land(s,f,t);
   next.turn^=1;
   next.men[next.turn]&=~bit(c);
   next.quiet=(c!==OFF||f===OFF)?0:s.quiet+1;
   return next;
 }
 function result(s,hist){
   const p=s.turn,n=count(s.men[p]);
   if(n+s.hand[p]<3)return {winner:p^1,why:'fewer'};
   if(!s.hand[p] && !points(s.men[p]).some(f=>destinations(s,f)))return {winner:p^1,why:'blocked'};
   if(s.quiet>=100)return {winner:-1,why:'limit'};
   if(s.quiet>=4&&hist.slice(-s.quiet).filter(o=>o.turn===p&&o.men[0]===s.men[0]&&o.men[1]===s.men[1]).length>=2)return {winner:-1,why:'repeat'};
   return null;
 }
 function text(m){
   const [f,t,c]=decode(m);
   return (f===OFF?'':name[f]+'–')+name[t]+(c===OFF?'':' × '+name[c]);
 }
 return {FULL,OFF,bit,positions,lines,masks,count,adj,points,name,fresh,phase,at,mills,takeMask,land,destinations,encode,decode,legal,apply,result,text};
})();
if(typeof module!=='undefined')module.exports=Morris;
