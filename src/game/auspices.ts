import type { BoardGeometry } from './boards';
import { affectedPoints, closedPoints, lineAccepts, streamOf } from './challenge';
import { ORDINARY_COLORS } from './color';
import { nextInt, nextRng, shuffle } from './rng';
import type { Auspice, AuspiceKind, EngravingId, MeasureChallenge, OrdinaryColor, Rng, Stone } from './types';

/**
 * Where the Auspices fall. Each Measure draws its own from the seed, on a stream of its own, and
 * reads nothing but the Measure's challenge, the engravings on the board and the stones standing
 * there as it opens (The Living Board's). The shuffle never moves them, and a restarted Measure
 * finds them where they were, unless an engraving was cut in it (The Self-Cutting Burin).
 */
export const AUSPICE_STREAM = 0x6a5f1;

/** The everyday Auspices. The Confluence is the rare one, drawn on its own. */
const COMMON: readonly AuspiceKind[] = ['tide', 'lamp', 'purse', 'seed', 'current'];
const COMMON_WEIGHTS: Record<AuspiceKind, number> = { tide: 26, lamp: 26, purse: 18, seed: 16, current: 14, confluence: 0 };

export const AUSPICE_CONFIG = {
  /** Points per Measure, I to IX; Beyond the Ninth uses `endless`. */
  counts: [2, 2, 2, 2, 3, 2, 3, 2, 3],
  endless: 3,
  /** Chance in a thousand that one of a Measure's Auspices is a Confluence, from Measure II on. */
  confluence: 220,
} as const;

export interface AuspiceInput {
  extra?: number;
  degree?: number;
  seed: number;
  round: number;
  geometry: BoardGeometry;
  measure: MeasureChallenge | null | undefined;
  engravings: readonly (readonly EngravingId[])[];
  /** Stones cannot move this Measure (The Fixed Stars): no Current. */
  fixed?: boolean;
  /** Only one line scores in an action (The Narrow Door): no Confluence. */
  division?: boolean;
  /** Points stones stand on as the Measure opens (The Living Board's mill): no Auspice there. */
  occupied?: readonly number[];
}

/**
 * This Measure's Auspices. They fall only on empty points, keep off every point an Affliction
 * touches, and keep off engraved points while anywhere else is free. Each needs a line through it
 * that can still be completed (two of one color for a Confluence, and a stone that can slide in
 * from off the line for a Current), and no two ordinary signs share a line, so a line never answers to two of them
 * at once. The first falls, where it can, on such a line through an engraved point.
 */
export function drawAuspices(input: AuspiceInput): Auspice[] {
  const { geometry, measure, round } = input;
  let rng: Rng = streamOf(input.seed >>> 0, AUSPICE_STREAM, round);
  const empty: (Stone | null)[] = geometry.points.map(() => null);
  const closed = closedPoints(measure, empty);
  const affected = new Set(measure ? affectedPoints(measure) : []);
  const severed = new Set((measure?.severed ?? []).map(([a, b]) => edge(a, b)));
  const bound = new Set(measure?.bound ?? []);
  const occupied = new Set(input.occupied ?? []);
  const accepts = (id: number, color: OrdinaryColor) => !measure || lineAccepts(geometry, id, color, measure);
  // Favor a reward on a route that asks the player to navigate a mark. Keep at least one
  // ordinary-color solution to the line, even when Discord or two locks share it.
  const openLines = geometry.mills.map((line, id) => line.every(pos => !closed.has(pos))
    && ORDINARY_COLORS.some(color => accepts(id, color)));
  const usableLines = (pos: number) => geometry.millsAt[pos].filter(id => openLines[id]).length;
  const nearMark = (pos: number) => geometry.millsAt[pos].some(id =>
    openLines[id] && geometry.mills[id].some(point => affected.has(point)));
  // Lines that share a stone share its color: a Confluence needs two open lines through its point
  // that one ordinary color can complete.
  const crossing = (pos: number) => ORDINARY_COLORS.some(color =>
    geometry.millsAt[pos].filter(id => openLines[id] && accepts(id, color)).length >= 2);
  // A slide along a line empties one of its own points, so a Current needs a stone that can come in
  // from off an open line through it: a neighbor that is open, not Bound, not severed from it, and
  // not locked to a color the line refuses.
  const slideIn = (pos: number) => geometry.millsAt[pos].some(id => openLines[id] && (geometry.neighbors[pos] ?? []).some(n =>
    !geometry.mills[id].includes(n) && !closed.has(n) && !bound.has(n) && !severed.has(edge(pos, n))
    && !measure?.ratchet?.some(([a, b]) => a === pos && b === n)
    && ORDINARY_COLORS.some(color => accepts(id, color) && !measure?.locked?.some(lock => lock.pos === n && lock.color !== color))));
  const quiet = (pos: number) => !affected.has(pos) && !closed.has(pos) && !occupied.has(pos);
  const plain = (pos: number) => (input.engravings[pos]?.length ?? 0) === 0;

  const count = (input.degree ?? 0) >= 5 && (round === 5 || round === 7) ? 2
    : round > 9 ? AUSPICE_CONFIG.endless : AUSPICE_CONFIG.counts[Math.max(0, round - 1)] ?? 2;
  // The kinds: two at most in a Measure. The first Measure always shows a Lamp, to teach the idea.
  const kinds: AuspiceKind[] = [];
  if (round === 1) kinds.push('lamp');
  while (kinds.length < 2) {
    const pool = COMMON.filter((kind) => !kinds.includes(kind) && !(kind === 'current' && (input.fixed || round === 1)));
    const pick = weighted(rng, pool.map((kind) => COMMON_WEIGHTS[kind]));
    rng = pick.rng;
    kinds.push(pool[pick.index]);
  }
  const roll = nextRng(rng);
  rng = roll.rng;
  // Under The Narrow Door no action scores two lines, so the roll is spent but no Confluence comes.
  const rare = !input.division && round >= 2 && Math.floor(roll.value * 1000) < AUSPICE_CONFIG.confluence;
  const plan: AuspiceKind[] = Array.from({ length: count }, (_, index) => kinds[index % kinds.length]);
  if (rare) plan[plan.length - 1] = 'confluence';

  const order = shuffle(rng, geometry.points.map((_, pos) => pos));
  rng = order.rng;
  // Engraved points are used only when the board leaves nowhere else.
  const candidates = [...order.items.filter((pos) => quiet(pos) && plain(pos)), ...order.items.filter((pos) => quiet(pos) && !plain(pos))];
  // What a point can hold, whatever else is chosen: read once, as the search asks again and again.
  const holds = new Map<string, boolean>();
  const fits = (pos: number, kind: AuspiceKind, chosen: readonly Auspice[]) => {
    const key = `${kind}${pos}`;
    let can = holds.get(key);
    if (can === undefined) {
      can = (kind === 'confluence' ? crossing(pos) : usableLines(pos) >= 1) && (kind !== 'current' || slideIn(pos));
      holds.set(key, can);
    }
    return can && !(geometry.millsAt[pos] ?? []).some((id) => geometry.mills[id].some((p) => chosen.some((auspice) => auspice.pos === p)));
  };
  // The rare one first, so it finds a crossing before the plain ones fill the board.
  const sequence = plan.map((kind, index) => ({ kind, index })).sort((a, b) => Number(b.kind === 'confluence') - Number(a.kind === 'confluence'));
  // The first answers the practitioner's work: it falls, when it can, on an open line through an
  // engraved point (never on the point itself), so completing that line wakes both.
  const engraved = new Set(input.engravings.flatMap((ids, pos) => (ids.length > 0 ? [pos] : [])));
  const nearWork = (pos: number) => !engraved.has(pos) && (geometry.millsAt[pos] ?? []).some((id) => openLines[id] && geometry.mills[id].some((p) => engraved.has(p)));
  const pools = sequence.map((_, step) => [...new Set(step === 0 && engraved.size > 0 ? [...candidates.filter(nearWork), ...candidates]
    : step === (engraved.size ? 1 : 0) && affected.size
      ? [...candidates.filter(pos => plain(pos) && nearMark(pos)), ...candidates]
      : candidates)]);
  // A Confluence that finds no crossing, or a Current no slide in, becomes a Lamp; an engraved point
  // takes a sign. Each only when no arrangement without it lets every planned sign fall, so an earlier
  // sign never turns a later one or pushes it onto an engraved point.
  let lenient = false;
  let unplain = false;
  const tries = (kind: AuspiceKind): AuspiceKind[] => (lenient && (kind === 'confluence' || kind === 'current') ? [kind, 'lamp'] : [kind]);
  // Each sign takes the first point in its order that still lets every later one fall; an early
  // choice gives way rather than crowd out the rest. Only when the board cannot hold them all does
  // the Measure show fewer, as many as it can.
  let best: Auspice[] = [];
  const search = (step: number, chosen: Auspice[]): void => {
    if (chosen.length > best.length) best = chosen;
    if (step === sequence.length || chosen.length + sequence.length - step <= best.length) return;
    for (const kind of tries(sequence[step].kind)) {
      for (const pos of pools[step]) {
        if (!unplain && !plain(pos)) continue;
        if (!fits(pos, kind, chosen)) continue;
        search(step + 1, [...chosen, { pos, kind }]);
        if (best.length === sequence.length) return;
      }
    }
    search(step + 1, chosen);
  };
  // Every planned kind on plain points, then on any point, then with the Lamps in their place. A
  // pass that could change nothing (no engraved point to add, no sign to turn) is skipped.
  const engravedFree = candidates.some((pos) => !plain(pos));
  const turnable = sequence.some(({ kind }) => kind === 'confluence' || kind === 'current');
  for (const [turn, anywhere] of [[false, false], [false, true], [true, false], [true, true]] as const) {
    if ((turn && !turnable) || (anywhere && !engravedFree)) continue;
    lenient = turn;
    unplain = anywhere;
    best = [];
    search(0, []);
    if (best.length === sequence.length) break;
  }
  // Additional lights use open points left by the ordinary deal. Avoid a combinatorial
  // search for six disjoint signs on a small or heavily marked board.
  for (let i = 0; i < (input.extra ?? 0); i++) {
    const pos = candidates.find(p => !best.some(a => a.pos === p) && usableLines(p) > 0);
    if (pos == null) break;
    const kind = kinds[i%kinds.length];
    best.push({ pos, kind: kind === 'current' && !slideIn(pos) ? 'lamp' : kind });
  }
  return [...best].sort((a, b) => a.pos - b.pos);
}

/** Auspices still waiting this Measure. */
export function awake(auspices: readonly Auspice[] | undefined, secondSun = false): Auspice[] {
  // The Second Sun: a spent Auspice may wake once more, so it is still listed until it has.
  return (auspices ?? []).filter((auspice) => !auspice.spent || (secondSun && !auspice.again));
}

/**
 * Marks the Auspices an action woke as spent, with the lines that woke them. One woken again by The
 * Second Sun is marked as done for good. Positions alone, from older callers, record no lines.
 */
export function spend(
  auspices: readonly Auspice[] | undefined,
  woke: readonly (number | { pos: number; mills: readonly number[] })[],
): Auspice[] {
  const boons = woke.map((entry) => (typeof entry === 'number' ? { pos: entry, mills: null } : entry));
  return (auspices ?? []).map((auspice) => {
    const boon = boons.find((entry) => entry.pos === auspice.pos);
    if (!boon) return auspice;
    if (!auspice.spent) return boon.mills ? { ...auspice, spent: true, woken: [...boon.mills] } : { ...auspice, spent: true };
    if (!boon.mills) return auspice;
    if (auspice.again) return auspice;
    return { ...auspice, again: true, woken: [...(auspice.woken ?? []), ...boon.mills] };
  });
}

function weighted(rng: Rng, weights: readonly number[]): { rng: Rng; index: number } {
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  const roll = nextInt(rng, Math.max(1, total));
  let left = roll.value;
  for (let index = 0; index < weights.length; index++) {
    if (left < weights[index]) return { rng: roll.rng, index };
    left -= weights[index];
  }
  return { rng: roll.rng, index: weights.length - 1 };
}

function edge(a: number, b: number): string {
  return a < b ? `${a}-${b}` : `${b}-${a}`;
}
