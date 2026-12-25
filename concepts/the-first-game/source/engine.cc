#include "rules.h"
extern "C" __attribute__((import_module("env"), import_name("timer"))) double timer();
extern "C" void* memset(void* dst,int v,__SIZE_TYPE__ n){auto p=(volatile B*)dst;for(__SIZE_TYPE__ i=0;i<n;i++)p[i]=(B)v;return dst;}
constexpr int WIN=30000, MATE=28000, INF=32000;
constexpr int cap=1<<20;
struct Cache { U a,b,best; short score; B depth,flag; };
Cache tt[cap];
U killer[80][2];int freq[2][1024]; U prevA[192],prevB[192];
int histN,tableOn,forced;
int nodes,completed,value,aborted;
double until;
U answer,plyBest;
int valAt[24];
extern "C" {
 U setup(){init();for(int i=0;i<24;i++)valAt[i]=count(adj[i])==4?84:(i&1)?41:4;return total;}
 I* db(){return table;}
 void ready(){tableOn=1;}
 void constrain(int move){forced=move;}
 void prior(int i,U a,U b){prevA[i]=a;prevB[i]=b;}
 int searched(){return nodes;}
 int depth(){return completed;}
 int score(){return value;}
}
inline U hash(U a,U b){
 U h=(a*0x9e3779b1u)^((b<<14)|(b>>18))*0x85ebca6bu;
 h^=h>>16;h*=0x7feb352du;return (h^(h>>16))&(cap-1);
}
inline bool known(U a,U b){return tableOn && count(a)<=5 && count(b)<=5 && count(a)+count(b)<=9;}
inline int lookup(U a,U b,int ply,int quiet){
 int v=table[locate(a,b)];
 if(!v)return 0;
 int dist=(v>0?v:-v)-1;
 if(quiet+dist>100 && count(a)==3 && count(b)==3)return 0;
 return v>0?WIN-ply-dist:-WIN+ply+dist;
}
// A point completes either of its two incident lines. The third stone must
// actually be able to arrive there without breaking that same line.
inline U potential(U a,U b,int hand){
 U targets=0;
 bool fly=hand||count(a)==3;
 for(U line:axis){
   U hole=line&~a;
   if(hole && !(hole&(hole-1)) && !(hole&b) && (fly || (adj[first(hole)]&a&~line)))targets|=hole;
 }
 return targets;
}
int features(U a,U b,int h,int oppH,bool turn){
 U empty=FULL&~(a|b),safe=0,threat=0,stems=0,wings=0;
 bool fly=!h&&count(a)==3;
 int points=0, action=0;
 for(U line:axis){
   U x=a&line;
   if(x==line){safe|=line; points+=h?175:122; continue;}
   if(!x||!(x&(x-1)))continue;
   U gap=line^x;
   if(gap&b){points-=h?10:5; continue;}
   points+=h?66:46;
   U from=adj[first(gap)]&a&~x;
   if(h||fly||from){
     threat|=gap;stems|=x;wings|=from;
     action++;
   }
 }
 U moves=0;
 EACH(s,a){
   U d=adj[first(s)]&empty;
   int n=count(d);
   points+=(valAt[first(s)]*(h?5:2))/4;
   if(!(fly||n))points-=h?26:94;
   points+=n*(h?6:16);
   moves|=d;
 }
 if(!h&&!fly){
   points+=count(moves)*15;
   if(count(moves)<=1)points-=295;
   if(safe&wings)points+=turn?540:324;
 }
 int threats=count(threat);
 if(threats){
   points+=turn?514:218;
   if(threats>1)points+=(h?438:281)+(threats-2)*116;
   if(action>threats)points+=58;
   points+=count(stems)*12;
 }
 if(fly)points+=oppH?110:462;
 return points;
}
int evaluate(U a,U b,int h,int k){
 int material=(count(a)+h-count(b)-k)*1300;
 return material+features(a,b,h,k,true)-features(b,a,k,h,false)+12;
}
inline int quality(U a,U b,int t,int f,int c,U danger){
 U x=a&~bit(f);
 int q=valAt[t]-(f==24?0:valAt[f]);
 if(c!=24){
   q+=7500+valAt[c]*2;
   for(U line:paired[c]){if(line&b)q+=136;if(line&a)q-=43;}
 }
 if(bit(t)&danger)q+=3400;
 for(U z:paired[t]){
   if((x&z)&&!(z&b))q+=143;
   if(!(z&x)&&(b&z))q+=74;
 }
 return q;
}
inline bool repetition(int id,U a,U b,int quiet){
 int matches=0;
 for(int i=id-2;i>=0 && i>=id-quiet;i-=2)
   if(prevA[i]==a&&prevB[i]==b&&++matches==2)return true;
 return false;
}
struct Choice {U m;int key;};
int search(U a,U b,int h,int k,int d,int alpha,int beta,int ply,int quiet){
 if((++nodes&2047)==0 && timer()>=until){aborted=1;return 0;}
 if(!h){
   if(count(a)<3 || (!k&&stuck(a,b)))return -WIN+ply;
   if(!k){
     if(quiet>=100 || (quiet>=4&&repetition(histN+ply,a,b,quiet)))return 0;
     if(ply&&known(a,b))return lookup(a,b,ply,quiet);
     prevA[histN+ply]=a;prevB[histN+ply]=b;
   }
 }
 if(alpha>=WIN-ply-1)return alpha;
 if(beta<=-WIN+ply)return beta;
 bool qsearch=d<=0;
 if(ply>=70||d<=-5)return evaluate(a,b,h,k);
 U A=a|(h<<24),Bkey=b|(k<<24);
 Cache& ce=tt[hash(A,Bkey)];
 U previous=0;
 if(ce.a==A&&ce.b==Bkey){
   previous=ce.best;
   if(ply && !qsearch && ce.depth>=d && quiet+d<97){
     int v=ce.score;
     if(v>MATE)v-=ply;else if(v<-MATE)v+=ply;
     if(ce.flag==1 || (ce.flag==2?v>=beta:v<=alpha))return v;
   }
 }
 int begin=alpha,best=-INF;
 if(qsearch){
   best=evaluate(a,b,h,k);
   if(best>=beta)return best;
   if(best>alpha)alpha=best;
   if(!potential(a,b,h))return best;
 }
 Choice list[384];int n=0;
 U danger=qsearch?0:potential(b,a,k);
 generate(a,b,h,[&](U x,U y,U m){
   if(!ply && forced && (m&1023)!=forced)return;
   int c=m>>10,t=(m>>5)&31,f=m&31;
   if(qsearch && c==24)return;
   int key=quality(a,b,t,f,c,danger);
   if(m==previous)key+=50000;
   else if(m==killer[ply][0])key+=2048;
   else if(m==killer[ply][1])key+=1024;
   key+=freq[ply&1][m&1023];
   list[n++]={m,key};
 });
 U bestMove=0;
 for(int i=0;i<n;i++){
   int next=i;
   for(int j=i+1;j<n;j++)if(list[j].key>list[next].key)next=j;
   Choice tmp=list[i];list[i]=list[next];list[next]=tmp;
   U m=list[i].m,x=play(a,m),y=afterTake(b,m);
   int dead=h||y!=b?0:quiet+1;
   auto child=[&](int depth,int lo,int hi){return -search(y,x,k,h-(h!=0),depth,-hi,-lo,ply+1,dead);};
   int v;
   if(!i)v=child(d-1,alpha,beta);
   else{
     bool reduce=d>=4&&ply>0&&i>=5&&y==b&&!danger&&!(bit((m>>5)&31)&danger);
     v=child(d-1-(int)reduce,alpha,alpha+1);
     if(reduce&&v>alpha)v=child(d-1,alpha,alpha+1);
     if(v>alpha&&v<beta)v=child(d-1,alpha,beta);
   }
   if(aborted)return 0;
   if(v>best){best=v;bestMove=m;if(!ply)plyBest=m;}
   if(v>alpha)alpha=v;
   if(alpha>=beta){
     if(!qsearch&&y==b){
       if(killer[ply][0]!=m){killer[ply][1]=killer[ply][0];killer[ply][0]=m;}
       int& score=freq[ply&1][m&1023];
       score+=d*d-(score*d*d)/845;
     }
     break;
   }
 }
 if(!qsearch && (ce.depth<=d+2 || ce.a==A || !ply)){
   int v=best>MATE?best+ply:best<-MATE?best-ply:best;
   ce={A,Bkey,bestMove,(short)v,(B)d,(B)(best>=beta?2:best<=begin?3:1)};
 }
 return best;
}
// Among drawing moves, count replies that would give the opponent a loss.
// Use this only to break ties. Never give up a win or risk a draw for a trap.
int practical(U a,U b) {
 if(count(a)<3)return 0;
 int traps=0,replies=0;
 generate(a,b,0,[&](U x,U y,U){
   replies++;if(count(y)>2&&table[locate(y,x)]>0)traps++;
 });
 return 500*traps/(1+replies)-replies;
}
extern "C" U think(U a,U b,int h,int k,int quiet,int history,int millis,int maxDepth){
 nodes=completed=value=aborted=0;plyBest=answer=0;histN=history;
 until=timer()+millis;
 if(h==9&&k==9&&!(a|b))return pack(24,9);
 if(!h&&!k && known(a,b)){
   int highest=-INF,tie=-INF;prevA[histN]=a;prevB[histN]=b;
   generate(a,b,0,[&](U x,U y,U m){
     if(forced && (m&1023)!=forced)return;
     nodes++;int q=b==y?quiet+1:0;
     int v=count(y)<3||stuck(y,x)?WIN-1:
        q>=100||repetition(histN+1,y,x,q)?0:-lookup(y,x,1,q);
     int p=v?0:practical(y,x)+(b==y?0:7)-(repetition(histN+1,y,x,q)?1600:0);
     if(v>highest || (v==highest&&p>tie)){highest=v;answer=m;tie=p;}
   });
   completed=-1;value=highest;return answer;
 }
 memset(tt,0,sizeof tt);memset(freq,0,sizeof freq);memset(killer,0,sizeof killer);
 for(int i=1;i<=maxDepth;i++){
   int val=search(a,b,h,k,i,-INF,INF,0,quiet);
   if(aborted)break;
   completed=i;value=val;answer=plyBest;
   if(val>MATE||val<-MATE||timer()+5>=until)break;
 }
 return answer;
}
