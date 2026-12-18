import { nextRng } from '../../../src/game/rng';
import { Path, type Random } from './play';
import { fixed, replay, start, type Route } from './replay';
import { shop } from './shop';
import { boost } from './boost';
import { playSpecialist, priorities, type Role } from './specialists';

const rotations: Role[] = [
  'restoration',
  'exchange',
  'relics',
  'linked',
  'general',
  'small',
  'monochrome',
  'fallback',
];
interface Prefix {
  path: Path;
  quality: number;
  visits: number;
  style: Role;
}

// Keep successful openings at every Workshop. Different bots can finish a route
// begun by another, but the replay must pay for the entire sequence in one game.
export function retry(seed: number, budget: number, stream = 0) {
  if (!Number.isSafeInteger(budget) || budget < 1) throw new Error('Expected a positive retry budget');
  if (!Number.isSafeInteger(stream) || stream < 0) throw new Error('Expected a nonnegative pass index');
  // This stream changes the solver's decisions. Only the original seed goes into start().
  let rng = { state: (seed ^ Math.imul(0x85ebca6b, stream + 1)) >>> 0 };
  const rand: Random = () => {
    const draw = nextRng(rng);
    rng = draw.rng;
    return draw.value;
  };
  const stages: Prefix[][] = [
    [{ path: new Path(start({ seed, ...fixed }), true), quality: 0, visits: 0, style: 'general' }],
  ];
  let furthest = 1,
    closest = 0,
    measures = 0;
  const seen = new Set<string>();
  // Later passes also retain the exact purchases and openings leading up to
  // near misses. Revisiting them is useful when one Omen stalls many builds.
  const near = new Map<number, { line: Prefix[]; score: number }[]>();
  const refine = stream >= 4;
  for (let attempt = 1; attempt <= budget; attempt++) {
    const max = stages.length - 1;
    // Revisit nearby purchases, sometimes branch much earlier to replace a weak build.
    const at =
      stream >= 2 && rand() < 0.38
        ? Math.floor(rand() * Math.max(1, max))
        : rand() < 0.32
          ? Math.floor(rand() * (max + 1))
          : Math.max(0, max - Math.floor(rand() ** 2 * 4));
    const pool = stages[at];
    let parent = pool[Math.floor(rand() ** 1.6 * pool.length)];
    const close = near.get(max + 1);
    if (refine && close?.length && rand() < 0.35) {
      const { line } = close[Math.floor(rand() ** 2 * close.length)];
      parent = line[line.length - 1 - Math.floor(rand() ** 1.3 * Math.min(4, line.length))];
    }
    const line = [parent];
    parent.visits++;
    const focus = rotations[(attempt - 1) % rotations.length];
    const path = new Path(parent.path.state, true);
    path.append(parent.path);
    let style = parent.path.steps.length > 0 && rand() < 0.48 ? parent.style : focus;
    while (path.state.phase === 'playing' || path.state.phase === 'shop') {
      if (path.state.phase === 'shop') {
        const buyer = rand() < 0.46 ? style : rand() < 0.34 ? 'relics' : focus;
        const policy =
          stream === 0 || (stream >= 2 && rand() < 0.22)
            ? priorities(buyer)
            : boost(buyer, 0.55 + rand(), stream >= 5 && rand() < 0.75);
        const thrift = refine && rand() < 0.56;
        const visit = shop(path.state, rand, 0.35 + rand() * (stream >= 2 ? 1.45 : 1.05), policy, thrift);
        path.append(visit);
      }
      let player = rand() < 0.45 ? style : rand() < 0.45 ? focus : rotations[Math.floor(rand() * 5)];
      if (stream > 0) {
        const omen = path.state.challenge.measure?.omens[0];
        if (['fixed-form', 'unchanging', 'broken-serpent'].includes(omen ?? ''))
          player = rand() < 0.75 ? 'linked' : 'general';
        else if (rand() < 0.56) player = rand() < 0.67 ? 'restoration' : 'exchange';
      }
      const turn = playSpecialist(
        path.state,
        player,
        rand,
        rand() < 0.33 ? 0 : 0.35 + rand() * 0.95,
        stream >= 2,
        stream >= 5,
      );
      measures++;
      path.append(turn);
      const s = path.state;
      if (s.phase === 'victory') {
        const route: Route = { seed, ...fixed, steps: path.steps };
        const report = replay(route, undefined, true);
        if (report.score !== s.runExact || report.measures.some((m) => m.doubles))
          throw new Error('Invalid win for ' + seed);
        return { seed, status: 'win' as const, attempts: attempt, measures, route, report };
      }
      if (s.round > furthest) {
        furthest = s.round;
        closest = 0;
      }
      if (s.round === furthest) closest = Math.max(closest, s.score);
      if (s.phase !== 'shop') {
        if (refine && s.score > 0) {
          const best = near.get(s.round) ?? [];
          if (!best.some((item) => item.score === s.score)) {
            best.push({ line, score: s.score });
            best.sort((a, b) => b.score - a.score);
            if (best.length > 12) best.pop();
            near.set(s.round, best);
          }
        }
        break;
      }
      const signature = JSON.stringify(path.steps);
      if (!seen.has(signature)) {
        seen.add(signature);
        const copy = new Path(s, true);
        copy.append(path);
        const quality =
          Math.min(24, s.money) * 0.55 +
          s.actions * 1.65 +
          Math.min(5, s.score / s.target) * 2 +
          s.relics.length * 1.5 +
          rand() * 4;
        const list = (stages[s.round] ??= []);
        const entry = { path: copy, quality, style: player, visits: 0 };
        list.push(entry);
        if (refine) line.push(entry);
        list.sort((a, b) => b.quality - b.visits - (a.quality - a.visits));
        if (list.length > 24) list.pop();
      }
      if (rand() < 0.4) style = player;
    }
  }
  return { seed, status: 'unresolved' as const, attempts: budget, measures, furthest, closest };
}
