"""Reads what stake.ts wrote: python3 stake.py <folder>. See docs/decision-audit.md."""
import json,glob,statistics as st,math,sys
r=[x for f in glob.glob(f'{sys.argv[1]}/stake[0-3].json') for x in json.load(open(f))]
print('seeds',len(r)); base=[x['never']['kept'] for x in r]
for p in ('never','always','rule','judge'):
    k=[x[p]['kept'] for x in r]; d=[a-b for a,b in zip(k,base)]; s=sum(x[p]['staked'] for x in r); w=sum(x[p]['won'] for x in r)
    print(p,'mean kept %.2f'%st.mean(k),'won %.3f'%(sum(a==9 for a in k)/len(k)),'kept VI %.3f'%(sum(a>=6 for a in k)/len(k)),'diff %.3f ±%.3f'%(st.mean(d),1.96*st.pstdev(d)/math.sqrt(len(d))),'stakes/attempt %.2f success %.2f'%(s/len(r),w/max(1,s)))
j=[x['judge']['kept']-x['always']['kept'] for x in r]; print('judge-always %.3f ±%.3f'%(st.mean(j),1.96*st.pstdev(j)/math.sqrt(len(j))))
for name, at in (('kept VI', 6), ('won', 9)):
    d = [int(x['judge']['kept'] >= at) - int(x['never']['kept'] >= at) for x in r]
    print(name, 'judge-never %.4f ±%.4f' % (st.mean(d), 1.96 * st.pstdev(d) / math.sqrt(len(d))), 'only judge', d.count(1), 'only never', d.count(-1))
