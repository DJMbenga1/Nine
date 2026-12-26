"""Reads what hint.ts wrote: python3 hint.py <folder>. See docs/decision-audit.md."""
import glob, json, math, statistics as st, sys
files = [json.load(open(f)) for f in glob.glob(f'{sys.argv[1]}/hint[0-3].json')]
rows = [r for f in files for r in f['rows']]
print('seeds', len(rows), 'replays that match the real score %.3f' % (sum(f['faithful'] for f in files) / max(1, sum(f['played'] for f in files))))
for kind in sorted({k for f in files for k in f['shown']}):
    seen, blank = (sum(f['shown'].get(kind, [0, 0])[n] for f in files) for n in (0, 1))
    print('  ', kind, seen, 'nothing to show %.2f' % (blank / seen))
for p in rows[0]:
    k = [r[p] for r in rows]; d = [r[p] - r['order'] for r in rows]
    print(p, 'kept %.2f' % st.mean(k), 'reached IX %d' % sum(a >= 8 for a in k), 'won %d' % sum(a == 9 for a in k), 'kept VI %.3f' % (sum(a >= 6 for a in k) / len(k)),
          'against order %+.3f ±%.3f' % (st.mean(d), 1.96 * st.pstdev(d) / math.sqrt(len(d))))
