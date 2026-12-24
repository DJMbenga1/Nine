#pragma once
using U=unsigned; using I=signed char; using B=unsigned char;
constexpr U FULL=0xffffff;
inline U bit(int i){return 1u<<i;}
inline int count(U a){return __builtin_popcount(a);}
inline int first(U a){return __builtin_ctz(a);}
inline U low(U a){return a&-a;}
#define EACH(i,a) for (U i=(a);i;i&=i-1)
U adj[24], through[24][2], axis[16], paired[24][2], maskOf[24];
U perm[16][3][256], binom[25][6], remap[2][10626], buckets[2], reps[2][1024];
B transform[2][10626];
U maps[16][24];
I table[36000000]; U offsets[3][3], total;
inline U rot(U a, U t){return perm[t][0][a&255]|perm[t][1][(a>>8)&255]|perm[t][2][a>>16];}
inline U indexOf(U m, U except=0) {
 U v=0; int i=1;
 EACH(r,m){U p=first(r);v+=binom[p-count(except&(bit(p)-1))][i++];}
 return v;
}
// Orbit of the smaller set under all 16 automorphisms. The other set is
// ranked on the empty points. Retain stabiliser duplicates for O(1) probes.
inline U locate(U a,U b){
 int na=count(a)-3, nb=count(b)-3;
 U x=na<=nb?a:b,y=na<=nb?b:a;
 int n=na<=nb?na:nb;
 U rank=indexOf(x), t=transform[n][rank], g=remap[n][rank];
 return offsets[na][nb]+g*binom[21-n][3+(na<nb?nb:na)]+indexOf(rot(y,t),reps[n][g]);
}
inline U nextComb(U a){U b=a+low(a);return b+(((a^b)>>2)>>first(a));}
void init() {
 for(int i=0;i<25;i++)for(int j=0;j<6;j++)binom[i][j]=!j?1:(i?binom[i-1][j-1]+binom[i-1][j]:0);
 for(int r=0;r<3;r++)for(int j=0;j<4;j++){
   int a=r*8+j*2;
   axis[r*4+j]=bit(a)|bit(a+1)|bit(r*8+(j*2+2)%8);
   axis[12+j]=0x10101u<<(2*j+1);
 }
 for(int i=0;i<24;i++){
   int k=0, r=i/8, j=i%8;
   for(int m=0;m<16;m++)if(bit(i)&axis[m]){
     through[i][k]=axis[m]; paired[i][k++]=axis[m]^bit(i);
     maskOf[i]|=bit(m);
   }
   adj[i]=bit(8*r+(j+7)%8)|bit(8*r+(j+1)%8);
   if(j&1){if(r)adj[i]|=bit(i-8);if(r<2)adj[i]|=bit(i+8);}
   for(int t=0;t<16;t++){
     int k=(t&8?2-r:r)*8+((8+(t&4?-j:j)+2*(t&3))%8);
     maps[t][i]=k;
     for(int b=0;b<256;b++)if(b&bit(j))perm[t][r][b]|=bit(k);
   }
 }
 for(int n=0;n<=1;n++){
   for(U x=bit(n+3)-1,i=0;x<=FULL;x=nextComb(x),i++){
     U best=x,t=0;
     for(int j=1;j<16;j++){U z=rot(x,j);if(z<best){best=z;t=j;}}
     if(best==x){remap[n][i]=buckets[n];reps[n][buckets[n]++]=x;}
     else remap[n][i]=remap[n][indexOf(best)];
     transform[n][i]=t;
   }
 }
 // Keep both orientations of a material pairing contiguous.
 const int pairs[8][2]={{0,0},{0,1},{1,0},{0,2},{2,0},{1,1},{1,2},{2,1}};
 for(auto &p:pairs){
   int i=p[0],j=p[1];
   offsets[i][j]=total;total+=buckets[i<j?i:j]*binom[21-(i<j?i:j)][3+(i>j?i:j)];
 }
}
inline bool mill(U a,int p){return !(~a&paired[p][0]) || !(~a&paired[p][1]);}
inline U inMills(U a){
 U x=0;
 for(int j=0;j<16;j++)if(!(~a&axis[j]))x|=axis[j];
 return x;
}
inline U takes(U b){
 U free=b&~inMills(b); return free?free:b;
}
inline U neighbours(U a){
 return ((a&0x7f7f7f)<<1)|((a&0x808080)>>7)|((a&0xfefefe)>>1)|((a&0x010101)<<7)|((a&0x00aaaa)<<8)|((a&0xaaaa00)>>8);
}
inline U sources(U a,int hand){return hand?bit(24):a;}
inline U targets(U a,U b,int hand,int src){return ((hand||count(a)==3)?FULL:adj[src])&~(a|b);}
inline bool stuck(U a,U b){return count(a)>3 && !(neighbours(a)&~(a|b));}
inline U pack(int f,int t,int c=24){return f|(t<<5)|(c<<10);}
inline U play(U a,U m){return (a & ~bit(m&31))|bit((m>>5)&31);}
inline U afterTake(U b,U m){return b&~bit(m>>10);}
template<class Fn> inline void generate(U a,U b,int hand,Fn visit) {
 EACH(s,sources(a,hand)){
   int f=first(s);U x=a&~bit(f);
   EACH(d,targets(a,b,hand,f)){
     int p=first(d);U y=x|bit(p);
     if(b && mill(x,p)){
       EACH(c,takes(b)){int q=first(c);visit(y,b^bit(q),pack(f,p,q));}
     }else visit(y,b,pack(f,p));
   }
 }
}
