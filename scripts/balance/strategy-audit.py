"""Run the paired Ninefold audit from the repository root with Python 3.10+."""
import argparse
import csv
import json
import subprocess
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from statistics import median

parser = argparse.ArgumentParser()
parser.add_argument('directory', type=Path)
parser.add_argument('--seeds', type=int, default=144)
parser.add_argument('--reuse', action='store_true', help='rebuild tables from completed logs for the same version and seed count')
args = parser.parse_args()
out = args.directory
out.mkdir(parents=True, exist_ok=True)
bundle = out / 'nine-audit.cjs'
subprocess.run(['node_modules/.bin/esbuild', 'scripts/balance/strategy-audit.ts', '--bundle',
                '--platform=node', f'--outfile={bundle}'], check=True)


def run(shard, mode="strategy"):
    path = out / f"{mode}-{shard}.jsonl"
    if not args.reuse:
        with path.open('w') as stream:
            extra = pairs if mode == 'planner' else ['--slide'] if mode == 'slide' else []
            if mode != 'planner' or extra:
                subprocess.run(['node', bundle, str(shard), str(args.seeds), *extra],
                               stdout=stream, check=True)
    return [json.loads(line) for line in path.read_text().splitlines()]


def group(rows, key):
    groups = defaultdict(list)
    for x in rows:
        groups[key(x)].append(x)
    return sorted(groups.items())


def write(name, data):
    if not data:
        return
    with (out / (name + '.csv')).open('w', newline='') as f:
        writer = csv.DictWriter(f, fieldnames=list(data[0]))
        writer.writeheader()
        writer.writerows(data)


def paired(rows, key='kept'):
    return dict(n=len(rows), live=sum(r[key] for r in rows), plain=sum(r['control'] for r in rows),
                live_only=sum(r[key] and not r['control'] for r in rows),
                plain_only=sum(r['control'] and not r[key] for r in rows))


with ThreadPoolExecutor(4) as pool:
    runs = [x for shard in pool.map(run, range(4)) for x in shard]
by_key = {(x['seed'], x['style']): x for x in runs}
assert len(by_key) == len(runs) == 9 * args.seeds
for seed, batch in group(runs, lambda x: x['seed']):
    assert len(batch) == 9 and 401701 <= seed < 401701 + args.seeds
    assert len({(x['board'], x['instrument'], x['rows'][0]['score']) for x in batch}) == 1
    for x in batch:
        for i, r in enumerate(x['rows'], 1):
            assert r['round'] == i and r['kept'] == (i < len(x['rows']) or x['won'])
            assert (i in [3, 6, 9]) == ('control' in r)
            assert not x['won'] or len(x['rows']) == 9

# Use one history per distinct seed and Omen. Rotate through eligible styles in name order.
pairs = []
for omen in ['broken-serpent', 'fixed-form']:
    eligible = [x for x in runs if len(x['rows']) >= 6 and omen in x['rows'][5]['omens']]
    for seed, batch in group(eligible, lambda x: x['seed']):
        chosen = sorted(batch, key=lambda x: x['style'])[seed % len(batch)]
        pairs.append(str(seed) + '/' + chosen['style'])
print('Planning', len(pairs), 'paired replays', flush=True)
with ThreadPoolExecutor(4) as pool:
    replay = [x for shard in pool.map(lambda i: run(i, 'planner'), range(4)) for x in shard]
    slides = [x for shard in pool.map(lambda i: run(i, 'slide'), range(4)) for x in shard]
assert {x['seed'] for x in slides} == {x['seed'] for x in runs} and len(slides) == args.seeds
assert len(replay) == len(pairs)
for x in replay:
    r = by_key[x['seed'], x['style']]['rows'][5]
    assert all(x[k] == r[k] for k in ['omens', 'score', 'kept'])
    x['greedy_control'] = r['control']
write('planner', replay)
write('planning-summary', [
    dict(omen=o, greedy=sum(r['kept'] for r in batch), greedy_no_omen=sum(r['greedyNoOmen'] for r in batch),
         **paired(batch, 'planned')) for o, batch in group(replay, lambda x: x['omens'][0])])

rows = [dict(seed=x['seed'], style=x['style'], **r) for x in runs for r in x['rows']]
write('measures', [
    dict(measure=i, target=median(r['target'] for r in batch), reached=len(batch),
         cleared=sum(r['kept'] for r in batch), seeds=len(set(r['seed'] for r in batch)),
         median_score=median(r['score'] for r in batch),
         median_actions=median(r['actions'] for r in batch if r['kept']) if any(r['kept'] for r in batch) else '',
         top_action=max(r['peak'] for r in batch))
    for i, batch in group(rows, lambda r: r['round'])])
controls = [r for r in rows if 'control' in r]
write('omens', [
    dict(measure=i, omen=o, **paired(batch), seeds=len(set(r['seed'] for r in batch)),
         same_hand=sum(r['sameHand'] for r in batch), median_score=median(r['score'] for r in batch),
         median_plain=median(r['controlScore'] for r in batch))
    for i, tier in group(controls, lambda r: r['round'])
    for o, batch in [('ALL', tier), *group(tier, lambda r: '+'.join(r['omens']))]])

builds, shops, detail, mechanics = [], [], [], []
for style, batch in group(runs + [dict(x, style='slide') for x in slides], lambda x: x['style']):
    post = [r for x in batch for r in x['rows'][1:]]
    events = {k: sum(r['events'].get(k, 0) for r in post) for k in
              ['mills', 'red', 'blue', 'green', 'movement', 'wild', 'inscription', 'repeat', 'discard']}
    studies = sum('/study/' in b for x in batch for r in x['rows'] for b in r['bought'])
    mechanics.append(dict(style=style, measures=len(post), **events, studies=studies,
                          entered_VI=sum(len(x['rows']) >= 6 for x in batch),
                          cleared_VI=sum(len(x['rows']) > 6 for x in batch), wins=sum(x['won'] for x in batch)))
write('mechanics', mechanics)
for style, batch in group(runs, lambda x: x['style']):
    plays = [r for x in batch for r in x['rows']]
    visits = [r for r in plays if 'open' in r]
    early = [x['rows'][:3] for x in batch if len(x['rows']) >= 4]
    def n(i):
        return sum(len(x['rows']) >= i for x in batch)
    def bought(r, level):
        return any(int(b[0]) >= level for b in r['bought'])
    def hit(r, level):
        return max(r['open']['affordable'], r['roll']['affordable']) >= level
    def active(x):
        return any(bought(r, 2) for r in x['rows'])
    builds.append(dict(style=style, attempts=len(batch), entered_III=n(3), entered_IV=n(4), entered_VI=n(6),
                       cleared_VI=n(7), entered_IX=n(9), wins=sum(x['won'] for x in batch),
                       bought_core=sum(map(active, batch)), won_with_core=sum(x['won'] and active(x) for x in batch),
                       median_peak=median(max(r['peak'] for r in x['rows']) for x in batch),
                       top_action=max(r['peak'] for r in plays)))
    for x in batch:
        detail.append(dict(seed=x['seed'], style=style, board=x['board'], device=x['instrument'],
                           last_measure=len(x['rows']), won=int(x['won']), peak=max(r['peak'] for r in x['rows']),
                           shopping=' | '.join(','.join(r['bought']) for r in x['rows'] if r['kept'])))
    if style == 'flex':
        continue
    for level in [2, 1]:
        shops.append(dict(style=style, scope='core' if level == 2 else 'support_or_core', visits=len(visits),
                          opening=sum(r['open']['affordable'] >= level for r in visits),
                          with_free=sum(hit(r, level) for r in visits),
                          any_price=sum(max(r['open']['offered'],r['roll']['offered']) >= level for r in visits),
                          bought_visits=sum(bought(r, level) for r in visits),
                          three_visits=len(early), three_misses=sum(not any(hit(r,level) for r in seq) for seq in early),
                          bought_by_IV=sum(any(bought(r,level) for r in seq) for seq in early)))
write('builds', builds)
write('workshop', shops)
write('attempts', detail)
print(len(slides), 'slide checks,', len(runs), 'Attempts,', len(rows), 'Measures,', len(controls), 'controls,', len(replay), 'planner pairs.')
