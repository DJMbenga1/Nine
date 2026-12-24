import { Path, play } from './play';
import { replay, start, type Route, type Setup } from './replay';
import { shop } from './shop';
import { nextRng } from '../../../src/game/rng';

/**
 * A wider search for the hardest Degrees. It climbs one Measure at a time with many builds at once,
 * so a failed Ninth is tried again from the Workshops before it, not from Measure I. Each level
 * plays up to `width` * 4 candidates and keeps `width` of those that reached the target.
 * A win is still a list of decisions, replayed from a fresh game.
 */
export function climb(seed: number, setup: Setup, width: number, salt = 0) {
  let rng = { state: (seed ^ Math.imul(salt + 1, 0x9e3779b9)) >>> 0 };
  const rand = () => {
    const draw = nextRng(rng);
    rng = draw.rng;
    return draw.value;
  };
  let level = [new Path(start({ seed, ...setup }))];
  let attempts = 0;
  for (let round = 1; round <= 9; round++) {
    const kept: { path: Path; value: number }[] = [];
    // Try harder where few builds get through.
    for (let i = 0; i < width * 16 && (i < width * 4 || kept.length < width / 4); i++) {
      const parent = level[i < level.length ? i : Math.floor(rand() * level.length)];
      const path = new Path(parent.state);
      path.append(parent);
      const noise = i % 4 ? 0.95 : 0.3;
      if (path.state.phase === 'shop') path.append(shop(path.state, rand, noise));
      path.append(play(path.state, rand, noise));
      attempts++;
      const s = path.state;
      if (s.phase === 'victory') {
        const route: Route = { seed, ...setup, steps: path.steps };
        const report = replay(route);
        if (report.score !== s.runExact) throw new Error('Replay diverged for seed ' + seed);
        return { seed, status: 'win' as const, attempts, firstStop: 0, route, report };
      }
      if (s.phase !== 'shop') continue;
      // Points past the target, spare actions and money favor a build only a little. Chance does the
      // rest: keeping just the strongest early builds loses the slower ones that carry VI and IX.
      const m = s.lastMeasure!;
      const power = Math.min(3, Number(m.score) / Number(m.target)) + m.actionsLeft * 0.25;
      kept.push({ path, value: power + s.money * 0.1 + rand() * 6 });
    }
    if (!kept.length) return { seed, status: 'unresolved' as const, attempts, firstStop: round, furthest: round, closest: 0 };
    level = kept.sort((a, b) => b.value - a.value).slice(0, width).map(entry => entry.path);
  }
  throw new Error('Unreachable');
}

/** Climb again with fresh chances, and wider every other time, until a route wins or `tries` run out. */
export function climbs(seed: number, setup: Setup, tries: number, width = 40) {
  let attempts = 0;
  let furthest = 0;
  for (let i = 0; i < tries; i++) {
    const result = climb(seed, setup, width * (1 + (i >> 1)), i);
    attempts += result.attempts;
    if (result.status === 'win') return { ...result, attempts };
    furthest = Math.max(furthest, result.furthest);
  }
  return { seed, status: 'unresolved' as const, attempts, firstStop: 0, furthest, closest: 0 };
}
