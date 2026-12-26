"""Reads what choice.ts wrote: python3 choice.py <folder> <trial>. See docs/decision-audit.md.

Half the shuffles choose, the other half judge. "Fixed" always takes the option that did better for every
other build. "Read" takes the one that did better for this build. Only their gap is a decision.
"""
import glob, itertools, json, math, statistics as st, sys
rows = [r for f in glob.glob(f'{sys.argv[1]}/{sys.argv[2]}[0-3].json') for r in json.load(open(f))]
mean = st.mean
cap = lambda v: math.log(max(.02, v))
ci = lambda v: 1.96 * st.pstdev(v) / math.sqrt(len(v))
for at in sorted({r['at'] for r in rows}):
    g = [r['res'] for r in rows if r['at'] == at]
    # An option's worth, relative to the others this build could have met.
    look = [{i: mean(cap(x) for x in v[::2]) for i, v in r.items()} for r in g]
    rel = [{i: v - mean(l.values()) for i, v in l.items()} for l in look]
    total, count = {}, {}
    for l in rel:
        for i, v in l.items(): total[i] = total.get(i, 0) + v; count[i] = count.get(i, 0) + 1
    out = {k: [] for k in ('blind', 'fixed', 'read')}; differ = []
    for r, l, own in zip(g, look, rel):
        rank = lambda i: (total[i] - own[i]) / max(1, count[i] - 1)
        judge = lambda i: mean(x >= 1 for x in r[i][1::2]) if at > 1 else math.exp(mean(cap(x) for x in r[i][1::2]))
        # Two Omens are shown at a time, and three keepsakes.
        sets = list(itertools.combinations(r, 2)) if at > 1 else [tuple(r)]
        out['blind'].append(mean(mean(judge(i) for i in s) for s in sets))
        out['fixed'].append(mean(judge(max(s, key=rank)) for s in sets))
        out['read'].append(mean(judge(max(s, key=l.get)) for s in sets))
        differ.append(mean(max(s, key=rank) != max(s, key=l.get) for s in sets))
    gap = [a - b for a, b in zip(out['read'], out['fixed'])]
    print(at, 'builds', len(g), {k: round(mean(v), 3) for k, v in out.items()}, 'read-fixed %.3f ±%.3f' % (mean(gap), ci(gap)), 'differ %.2f' % mean(differ))
    if at > 1:
        for i in sorted(total, key=lambda i: total[i] / count[i]):
            print('   ', i, 'kept %.2f' % mean(mean(x >= 1 for x in r[i]) for r in g if i in r))
        # The same, offering only two Omens that are about as hard as each other on average.
        kept = {i: mean(mean(x >= 1 for x in r[i]) for r in g if i in r) for i in total}
        out = {k: [] for k in ('blind', 'fixed', 'read')}
        for r, l, own in zip(g, look, rel):
            rank = lambda i: (total[i] - own[i]) / max(1, count[i] - 1)
            judge = lambda i: mean(x >= 1 for x in r[i][1::2])
            close = [s for s in itertools.combinations(r, 2) if abs(kept[s[0]] - kept[s[1]]) < .08]
            if not close: continue
            out['blind'].append(mean(mean(judge(i) for i in s) for s in close))
            out['fixed'].append(mean(judge(max(s, key=rank)) for s in close))
            out['read'].append(mean(judge(max(s, key=l.get)) for s in close))
        gap = [a - b for a, b in zip(out['read'], out['fixed'])]
        print('    even pairs only', {k: round(mean(v), 3) for k, v in out.items()}, 'read-fixed %.3f ±%.3f' % (mean(gap), ci(gap)))
