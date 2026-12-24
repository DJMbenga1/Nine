#include <vector>
#include <cstdio>
#include <cassert>
#include <algorithm>
#include <cstring>
#include "rules.h"
using namespace std;
U expand(U y,U x){EACH(i,x){U z=low(i)-1;y=(y&z)|((y&~z)<<1);}return y;}
void solve(int small,int large,U begin,U end){
 vector<U> start(end-begin+1),edges;
 edges.reserve((end-begin)*(small==3?32:10));
 for(int rev=0;rev<=(small!=large);rev++)for(U g=0;g<buckets[small-3];g++){
   U a=reps[small-3][g];
   for(U y=bit(large)-1;y<bit(24-small);y=nextComb(y)){
     U b=expand(y,a),x=rev?b:a,z=rev?a:b,idx=locate(x,z);
     assert(idx>=begin&&idx<end);
     start[idx-begin]=edges.size();
     generate(x,z,0,[&](U aa,U bb,U m){
       auto child=count(bb)<3?total:locate(bb,aa);
       assert(child==total || child<end);
       edges.push_back(child);
     });
   }
 }
 start.back()=edges.size();
 vector<U> todo;
 for(U id=begin;id<end;id++){assert(start[id-begin]<=start[id-begin+1]);todo.push_back(id);}
 printf("%dv%d %u positions %zd moves\n",small,large,end-begin,edges.size());fflush(stdout);
 auto evaluate=[&](U id){
   int win=999,loss=0; bool draw=false;
   for(U z=start[id-begin];z<start[id-begin+1];z++){
     int v=table[edges[z]];
     if(v<0){if(v==-1)return 2;win=min(win,-v+1);}
     else if(!v)draw=true;
     else loss=max(loss,v);
   }
   return win<999?win:draw?0:-loss-1;
 };
 for(int depth=1;depth<=125;depth++){
   unsigned k=0;
   for(U id:todo){int v=evaluate(id); if(v && abs(v)<=depth)table[id]=v;else todo[k++]=id;}
   unsigned resolved=todo.size()-k;todo.resize(k);
   if(!resolved && depth>70)break;
   if(!k)break;
 }
 int w=0,l=0,d=0,highest=0;
 for(U i=begin;i<end;i++){
   assert(table[i]==evaluate(i));
   if(table[i]>0)w++;else if(table[i]<0)l++;else d++;
   highest=max(highest,abs((int)table[i])-1);
 }
 printf("Verified W %d, D %d, L %d, longest win %d\n",w,d,l,highest);fflush(stdout);
}
int main(){
 init();printf("buckets %u, %u, total %u\n",buckets[0],buckets[1],total);
 assert(total<sizeof(table)); table[total]=-1;
 solve(3,3,0,offsets[0][1]);
 solve(3,4,offsets[0][1],offsets[0][2]);
 // The v5 sections are interleaved with 4v4 by order, switch layout explicitly.
 solve(4,4,offsets[1][1],offsets[1][2]);
 solve(3,5,offsets[0][2],offsets[1][1]);
 solve(4,5,offsets[1][2],total);
 auto file=fopen("end.bin","wb");fwrite(table,1,total,file);fclose(file);
}
