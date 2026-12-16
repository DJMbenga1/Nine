"""Run in the directory containing the JSONL logs from review.ts and ceilings.ts."""
import json, csv, itertools, math
from statistics import mean,median
from collections import Counter,defaultdict

def load(name):
    with open(name) as f:return list(map(json.loads,f))
def export(name,cols,rows):
    with open(name+'.csv','w') as f:
        w=csv.writer(f);w.writerow(cols.split());w.writerows(rows)
def pct(k,n):return round(100*k/n,2) if n else ''
def avg(v):return round(mean(v),2) if v else ''
def quant(v,p):return sorted(v)[math.ceil(p*len(v))-1] if v else ''
def by(a,*keys):
    d=defaultdict(list)
    for x in a:d[tuple(x[k] for k in keys)].append(x)
    return d
def through(a,r):return sum(x['r']==r and x['win'] for x in a)
def wins(a):return through(a,9)
def runs(a):return sum(x['r']==1 for x in a)
def visits(a):return [x for x in a if x['r']<9 and x['win']]
def offers(x):return x['shelves'][0]
def tier(x,t):return any(k.endswith(':'+str(t)) for k in offers(x))
def has(x,t):return any(k.endswith(':'+str(t)) for k in x['eligible'])
def buy(x,t):return any('breakthrough:'+str(4+4*t)==k.split(':',2)[-1] for k in x['bought'])
def rounds(a):return [x for x in a if x['r']<=9]
def count(a,id):return sum(x['forms'].get(id,{}).get('count',0) for x in a)
def key(x):return x['seed'],x['board'],x['instrument']
def unique(a):return len(set(map(key,a)))
grid=load('grid'); focus=load('focus'); controls=load('control'); stress=load('ceilings')
g=rounds(grid);v=visits(grid)
arms=[x for x in stress if 'arm' in x]; c=[x for x in stress if 'board'in x]
for a in [grid,focus,controls]:
    for rows in by(a,'policy','seed','board','instrument').values():
        assert [x['r'] for x in rows]==list(range(1,len(rows)+1))
        assert all(x['win'] for x in rows[:-1])
        assert not rows[-1]['win'] or len(rows)==14
assert runs(g)==64*36 and runs(focus)==192*5 and runs(controls)==16*2*36
assert len(arms)==32*13*6 and len(c)==8*36*9
assert len(list(csv.DictReader(open('pairs.csv'))))==16110
assert [x for x in grid if x['board']=='classic' and x['instrument']=='astrolabe']==[x for x in focus if x['policy']=='mix' and x['seed'] in {z['seed'] for z in grid}]
print('grid',runs(g),len(g),wins(g),'visits',len(v))
forms=[]
for id in g[0]['mastery']:
    active=[x for x in g if id in x['forms']]
    studies=[x for x in v if any(k.startswith('study:'+id+':') and 'breakthrough' not in k for k in x['bought'])]
    later=[count([z for z in index if z['r']>x['r']],id) for index in by(g,'seed','board','instrument').values() for x in index if x in studies]
    forms.append([id,count(g,id),len(active),pct(len(active),len(g)),unique(active),sum(x['forms'][id]['points'] for x in active),len(studies),sum(n==0 for n in later),avg(later)])
export('formations','formation events measures frequencyPct attempts lineOrAwardPoints studies noLaterUse avgFutureEvents',forms)
access=[]
for t in [1,2,3]:
    eligible=[x for x in v if has(x,t)]
    offered=[x for x in v if tier(x,t)]
    paid=[x for x in v if buy(x,t)]
    assert all(has(x,t) for x in offered)
    access.append([t,len(eligible),unique(eligible),len(offered),unique(offered),sum(x['cash']>=4+4*t for x in offered),len(paid),unique(paid),avg([x['r'] for x in paid])])
export('access','tier eligibleVisits eligibleRuns shown shownRuns affordable bought boughtRuns meanPurchaseAfter',access)
print('any eligible',unique([x for x in v if x['eligible']]),sum(bool(x['eligible']) for x in v),'first shelf studies',sum(any(k.split(':')[0] in g[0]['mastery'] for k in offers(x)) for x in v))
print('natural',[(id,unique([x for x in g if id in x['relics']])) for id in ['glass-house','the-tripod']],unique([x for x in g if {'glass-house','the-tripod'}<=set(x['relics'])]))
print('cash',avg([x['cash'] for x in v]),median(x['cash'] for x in v),avg([x['remaining'] for x in v]),[pct(sum(x['cash']>=n for x in v),len(v)) for n in [8,12,15,16]],Counter(p.split(':')[0] for x in v for p in x['bought']))
print('offers',Counter(p.split(':')[0] if len(p.split(':')[0])==1 else 'study' for x in v for p in offers(x)))
def outcomes(a):
    b=rounds(a);s=visits(b)
    return [runs(b),through(b,3),through(b,5),through(b,6),wins(b),pct(wins(b),runs(b)),round(len(b)/runs(b),2),len(s),avg([x['cash'] for x in s]),avg([x['remaining'] for x in s]),sum(len(x['shelves'])-1 for x in s),sum(int(k.split(':')[1]) for x in s for k in x['bought'] if k.startswith('roll:')),sum('breakthrough' in k for x in s for k in x['bought'])]
cols='runs clearIII clearV clearVI clearIX winPct meanReached visits meanPurse meanLeft rerolls fees breakthroughs'
matched=set(x['seed'] for x in controls)
export('policies','sample policy '+cols,[[sample,k,*outcomes(a)] for sample,z in [('grid16',controls+[x for x in g if x['seed'] in matched]),('classic192',focus)] for (k,),a in by(z,'policy').items()])
def finish(a):return {x['seed']:x['r']+int(x['win']) for x in rounds(a)}
base=finish([x for x in focus if x['policy']=='mix'])
for (k,),a in by(focus,'policy').items():
    print(k,'vs mix',Counter((z>base[i])-(z<base[i]) for i,z in finish(a).items()))
def split(keys):
    d=by(c,*keys)
    for k,a in by(g,*keys).items():
        last=[x['score'] for x in d[k] if x['r']==9]
        yield [*k,*outcomes(a),len(last),median(last),quant(last,.9),max(last),pct(sum(x['score']>=x['target'] for x in d[k] if x['r']==9),len(last))]
for keys in [('board','instrument'),('board',),('instrument',)]:
    export('-'.join(keys),' '.join(keys)+' '+cols+' stressN IXmedian IXp90 IXmax IXclearPct',split(keys))
def gates(a):
    for (r,),z in by(a,'r').items():
        lost=[x for x in z if not x['win']]
        yield [r,len(z),len(lost),pct(len(lost),len(z)),median(x['target'] for x in z),median(x['score'] for x in z),quant([x['score'] for x in z],.9),sum(x['score']>=.9*x['target'] for x in lost),sum(x['left']>0 for x in lost)]
export('difficulty','round reached lost failPct medianTarget medianScore p90 within10pct leftOnLoss',gates(grid))
export('omens','omen round reached lost failPct medianTarget medianScore p90 within10pct leftOnLoss',[[id,*row] for id in sorted(set(k for x in g for k in x['omens'])) for row in gates([x for x in g if id in x['omens']])])
print('stress',[(r,pct(sum(x['score']>=x['target'] for x in z),len(z))) for (r,),z in by(c,'r').items()])
totals={k:sum(x['score'] for x in a) for k,a in by(arms,'arm','seed').items()}
data=[]
for (k,),a in by(arms,'arm').items():
    sums=[totals[k,i] for (i,) in by(a,'seed')]
    delta=[totals[k,i]-totals['bare',i] for (i,) in by(a,'seed')]
    data.append([k,median(sums),avg(sums),quant(sums,.9),median(delta),sum(t>0 for t in delta),sum(x['counts'].get('equilibrium',0) for x in a),sum(x['counts'].get('simple',0) for x in a)])
export('builds','arm median mean p90 medianDeltaVsBare beatBare equilibrium simple',data)
for alt in ['opening','safe','glass','steady','tripod']:
    diff=[totals['pair',i]-totals[alt,i] for k,i in totals if k=='pair']
    print('pair vs',alt,median(diff),sum(j>0 for j in diff),sum(j==0 for j in diff))
print('stress paired individual',median(totals['pair',i]-totals['glass',i]-totals['tripod',i]+totals['bare',i] for k,i in totals if k=='pair'))
