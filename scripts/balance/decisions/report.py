"""Reads what probe.ts wrote: python3 report.py <folder>. See docs/decision-audit.md."""
import json,glob,statistics as st,sys
from collections import Counter,defaultdict
S=sys.argv[1]
def load(m): return [r for f in glob.glob(f'{S}/{m}[0-3].json') for r in json.load(open(f))]
med=lambda v: st.median(v) if v else float('nan')
k=load('keep')
if k:
    d=[]
    for r in k:
        v={i:st.mean(x) for i,x in r['res'].items()}; m=st.mean(v.values()); d.append((max(v.values())/m,min(v.values())/m,max(v.values())/min(v.values())))
    print('KEEP n',len(k),'best/avg',med([x[0] for x in d]),'worst/avg',med([x[1] for x in d]),'best/worst',med([x[2] for x in d]))
o=load('omen')
for R in (3,6,9):
    g=[r for r in o if r['round']==R]
    if not g: continue
    per=defaultdict(list); drawn=[];avg=[];b2=[];w=[];best=Counter();rk=[]
    for r in g:
        s={i:st.median(v) for i,v in r['res'].items()}; c={i:sum(x>=1 for x in v)/len(v) for i,v in r['res'].items()}
        for i in c: per[i].append((c[i],s[i]))
        avg.append(st.mean(c.values())); ids=list(c)
        if r['drawn'] in c: drawn.append(c[r['drawn']])
        # choose on shuffle 0-1, judge on shuffle 2, over every pair
        t=[];u=[]
        for a in range(len(ids)):
            for b in range(a):
                A,B=r['res'][ids[a]],r['res'][ids[b]]
                p=A if A[0]+A[1]>=B[0]+B[1] else B
                t.append(p[2]>=1);u.append((A[2]>=1)+(B[2]>=1))
        b2.append(st.mean(t));rk.append(st.mean(u)/2)
        best[max(s,key=s.get)]+=1; w.append(max(s.values())/max(.01,min(s.values())))
    print('OMEN',R,'n',len(g),'random clear %.2f drawn %.2f | choose1of2 %.2f vs random %.2f | best/worst score %.2f'%(st.mean(avg),st.mean(drawn),st.mean(b2),st.mean(rk),med(w)),'distinct best',len(best),best.most_common(4))
    for i,v in sorted(per.items(),key=lambda x:st.mean(a for a,_ in x[1])): print('   ',i,'clear %.2f score/target %.2f n%d'%(st.mean(a for a,_ in v),med([b for _,b in v]),len(v)))
d=load('decision')
if d:
    print('DECISIONS',len(d),'legal median',med([r['n'] for r in d]))
    def ev(rs,l):
        out=Counter();n=0;reg=[];sp=[];rnd=[]
        for r in rs:
            c=r['c']; b=max(c,key=lambda e:e['pickv']); mn=next(e for e in c if 'most-now' in e['tags'])
            if r['scoring']==0 and l=='score': continue
            n+=1; out['best is '+b['t']]+=1
            out['greedy pick is best']+= mn is b
            g=(b['v']-mn['v'])/r['target']; reg.append(g)
            out['cost>5% of target']+= g>.05
            q=[e['v'] for e in c if 'random' in e['tags']]
            rnd.append((b['v']-st.mean(q))/r['target'])
            close=[e for e in c if e['v']>=.97*b['v']]; sp.append(len(close)/len(c))
            ds=[e for e in c if e['t']=='discard']
            if ds: out['a discard beats best non-discard']+= max(ds,key=lambda e:e['pickv'])['v']>max((e for e in c if e['t']!='discard'),key=lambda e:e['pickv'])['v']
            mv=[e for e in c if e['t']=='move']
        print(l,'n',n,{k:round(v/n,2) for k,v in out.items()},'mean regret of most-now %.3f'%st.mean(reg),'random regret %.3f'%st.mean(rnd),'share within 3%% of best %.2f'%st.mean(sp))
    ev(d,'all');ev(d,'score')
    for lo,hi in ((1,3),(4,6),(7,9)): 
        x=[r for r in d if lo<=r['round']<=hi]
        if x: ev(x,f'R{lo}-{hi}')
r=load('run'); m=[x for x in r if x['m']=='measure']; sh=[x for x in r if x['m']=='shop']
if m:
    print('MEASURES',len(m),'attempts',len({x['seed'] for x in m}))
    for R in range(1,10):
        g=[x for x in m if x['round']==R]; kp=[x for x in g if x['kept']]
        on=[t for x in kp for t in x.get('on',[]) if t]
        c=[ (t[-1]/x['target']) for x in kp for t in x.get('on',[]) if t]
        q=[x for x in sh if x['round']==R]
        print('R',R,'reach',len(g),'kept %.2f'%(len(kp)/max(1,len(g))),'left',med([x['left'] for x in kp]),'score/target',round(med([x['score']/x['target'] for x in kp]),2),'if played on',round(med(c),2),'>=1.5x %.2f >=2x %.2f'%(sum(z>=1.5 for z in c)/max(1,len(c)),sum(z>=2 for z in c)/max(1,len(c))),
         '| shop $',med([x['money'] for x in q]),'case total',med([sum(x['prices']) for x in q]),'can buy all %.2f'%(sum(sum(x['prices'])<=x['money'] for x in q)/max(1,len(q))),'left',med([x['left'] for x in q]))
    kp=[x for x in m if x['kept']]
    print('one action >=50%% of target among kept %.2f'%(sum(max(a['p'] for a in x['log'])>=.5*x['target'] for x in kp)/len(kp)))
    print('kept with >=3 left %.2f'%(sum(x['left']>=3 for x in kp)/len(kp)),'left beyond paid 3: total share of actions unused %.2f'%(sum(x['left'] for x in kp)/sum(x['open'] for x in kp)))
    lost=[x for x in m if not x['kept']]; print('lost, score/target',round(med([x['score']/x['target'] for x in lost]),2),'within 10%%: %.2f'%(sum(x['score']>=.9*x['target'] for x in lost)/len(lost)))
    A=[a for x in m for a in x['log']]; print(Counter(a['k'] for a in A),'scoring',round(sum(a['p']>0 for a in A)/len(A),2))
    F=Counter(f for a in A for f in set(a['f'])); print(F)
    seen=[4+sum(a['k']=='place' for a in x['log']) for x in m]; print('bag seen share',round(st.mean(min(1,s/x['bag']) for s,x in zip(seen,m)),2),'bag size',med([x['bag'] for x in m]))

# Is the choice between two Omens read from the build, or always the softer one?
o=load('omen')
for R in (3,6,9):
    g=[r for r in o if r['round']==R]
    if not g: continue
    ids=sorted(set.intersection(*[set(r['res']) for r in g]))
    tot=lambda r:{i:min(3,st.mean(r['res'][i][:2])) for i in ids}
    A=[tot(r) for r in g]; T=[{i:r['res'][i][2]>=1 for i in ids} for r in g]; TS=[{i:min(3,r['res'][i][2]) for i in ids} for r in g]
    own=[];glob_=[];rnd=[];os=[];gs=[];rs=[];dis=[]
    for k in range(len(g)):
        G={i:st.mean(A[j][i] for j in range(len(g)) if j!=k) if len(g)>1 else 0 for i in ids}
        for a in range(len(ids)):
            for b in range(a):
                x,y=ids[a],ids[b]
                p=x if A[k][x]>=A[k][y] else y; q=x if G[x]>=G[y] else y
                own.append(T[k][p]);glob_.append(T[k][q]);rnd.append((T[k][x]+T[k][y])/2)
                os.append(TS[k][p]);gs.append(TS[k][q]);rs.append((TS[k][x]+TS[k][y])/2);dis.append(p!=q)
    f=st.mean
    print(R,'n',len(g),'clear: random %.3f, always-the-softer-Omen %.3f, read-own-build %.3f | score/target %.2f %.2f %.2f | build reading disagrees with fixed ranking %.2f'%(f(rnd),f(glob_),f(own),f(rs),f(gs),f(os),f(dis)))
reg=[];reg2=[]
for r in d:
    b=max(r['c'],key=lambda e:e['pickv']); mn=next(e for e in r['c'] if 'most-now' in e['tags'])
    if r['scoring']: reg.append((b['v']-mn['v'])/r['target']); reg2.append(b['pts']<=0)
if reg: print('scoring available: n',len(reg),'median regret %.3f'%st.median(reg),'best action was a set-up that scored nothing %.2f'%st.mean(reg2))
