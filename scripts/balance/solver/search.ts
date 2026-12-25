import { BOARD_IDS } from '../../../src/game/board';
import { INSTRUMENT_IDS } from '../../../src/game/instruments';
import { nextRng } from '../../../src/game/rng';
import { otherFormation, type PairedRole } from './paired';
import { Path, play } from './play';
import { fixed, replay, start, type Route, type Setup } from './replay';
import { shop } from './shop';
import { playSpecialist, priorities, type Role } from './specialists';
export { otherFormation, pairedRoles } from './paired';
export { originalRoles, roles } from './specialists';
export { fixed, replay, replayMiss, describeStep } from './replay';
export { retry } from './retry';
export { climb, climbs } from './climb';

export const standard: Setup = { board: 'classic', instrument: 'astrolabe' };
export const setups: Setup[] = [fixed, { board: 'labyrinth', instrument: 'prism' }, standard];
for (const board of ['labyrinth', ...BOARD_IDS] as const)
  for (const instrument of INSTRUMENT_IDS) {
    if (!setups.some((x) => x.board === board && x.instrument === instrument)) setups.push({ board, instrument });
  }

interface Prefix {
  path: Path;
  quality: number;
}

/** A search stream independent of the game's own RNG. A larger budget extends the same search. */
function stream(seed: number, trial: number) {
  let r = { state: (seed + Math.imul(trial, 0x9e3779b9)) >>> 0 };
  return () => {
    const draw = nextRng(r);
    r = draw.rng;
    return draw.value;
  };
}

/** Search a full Attempt. Branches may revisit an earlier Workshop, never during a replay. */
class Tree {
  readonly root: Path;
  readonly archive: Prefix[] = [];
  attempts = 0;
  constructor(
    readonly seed: number,
    readonly setup: Setup,
    readonly role?: Role,
    readonly banned?: PairedRole,
  ) {
    this.root = new Path(start({ seed, ...setup }), !!role, banned);
  }

  tryRoute() {
    const branch = ++this.attempts % 5 === 0;
    const trial = branch ? -this.attempts : this.attempts - 1 - Math.floor(this.attempts / 5);
    const rand = stream(this.seed, trial);
    const noise = trial === 0 ? 0 : 0.95;
    const parent =
      branch && this.archive.length ? this.archive[Math.floor(rand() ** 2 * this.archive.length)].path : this.root;
    const path = new Path(parent.state, !!this.role, this.banned);
    path.append(parent);
    const checkpoints: Path[] = [];
    while (path.state.phase === 'playing' || path.state.phase === 'shop') {
      if (path.state.phase === 'shop') {
        const saved = new Path(path.state, !!this.role, this.banned);
        saved.append(path);
        checkpoints.push(saved);
        path.append(shop(path.state, rand, noise, this.role && priorities(this.role), false, this.banned));
      }
      path.append(
        this.role
          ? playSpecialist(path.state, this.role, rand, noise, false, false, this.banned)
          : play(path.state, rand, noise),
      );
      if (path.state.phase !== 'shop') break;
    }
    const end = path.state;
    if (end.phase !== 'victory' && checkpoints.length) {
      // Credit earlier purchases that got close. Vary the last few visits, not only the final move.
      const back = Math.min(checkpoints.length, 1 + Math.floor(rand() * 3));
      const prefix = checkpoints[checkpoints.length - back];
      const quality = end.round + Math.min(0.99, end.score / end.target);
      this.archive.push({ path: prefix, quality });
      this.archive.sort((a, b) => b.quality - a.quality);
      if (this.archive.length > 12) this.archive.pop();
    }
    return path;
  }
}

// Start with a common baseline. Then spend half the budget on that pair, a quarter on
// the Prism and a quarter cycling through all setups. Each pair has its own search tree.
function preparation(i: number) {
  if (i < 12) return fixed;
  if (i % 4 === 0) return setups[1];
  if (i % 4 === 1) return setups[Math.floor((i - 12) / 4) % setups.length];
  return fixed;
}

/** The reward is binary. A single replayable victory attains its exact upper bound. */
export function solve(
  seed: number,
  budget: number,
  setup?: Setup | null,
  role?: Role,
  isolate = false,
  degree = setup?.degree,
) {
  const banned = isolate ? otherFormation(role) : undefined;
  if (!Number.isSafeInteger(budget) || budget < 1) throw new Error('Expected a positive search budget');
  const trees = new Map<Setup, Tree>();
  // For the setup-heavy strategies, retain one representative miss for
  // diagnosis. Prefer the furthest Measure and then the highest score there.
  let nearMiss: Route | undefined;
  let furthest = 0;
  let closest = 0;
  let firstStop = 0;
  for (let i = 0; i < budget; i++) {
    const choice = setup ?? preparation(i);
    let tree = trees.get(choice);
    if (!tree) {
      tree = new Tree(seed, degree ? { ...choice, degree } : choice, role, banned);
      trees.set(choice, tree);
    }
    const path = tree.tryRoute();
    const s = path.state;
    if (s.phase === 'victory') {
      const route: Route = { seed, ...tree.setup, steps: path.steps, ...(banned && { banned }) };
      const report = replay(route, undefined, !!role);
      if (report.score !== s.runExact) throw new Error('Replay diverged for seed ' + seed);
      return { seed, status: 'win' as const, attempts: i + 1, firstStop, route, report };
    }
    if (!i) firstStop = s.round;
    if (
      (role === 'reflection' || role === 'bridge' || role === 'spectrum') &&
      (s.round > furthest || (s.round === furthest && s.score > closest))
    ) {
      nearMiss = { seed, ...tree.setup, steps: path.steps, ...(banned && { banned }) };
    }
    if (s.round > furthest) {
      furthest = s.round;
      closest = 0;
    }
    if (s.round === furthest) closest = Math.max(closest, s.score);
  }
  return {
    seed,
    status: 'unresolved' as const,
    attempts: budget,
    firstStop,
    furthest,
    closest,
    ...(nearMiss && { nearMiss }),
  };
}
