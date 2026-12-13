import type { BoardGeometry } from './boards';
import { affectedPoints, closedPoints, lineAccepts, streamOf } from './challenge';
import { ORDINARY_COLORS } from './color';
import { nextInt, nextRng, shuffle } from './rng';
import type { Auspice, AuspiceKind, EngravingId, MeasureChallenge, Rng, Stone } from './types';

/**
 * Where the Auspices fall. Each Measure draws its own from the seed alone, on a stream of its own,
 * so the Omens, the shuffle and the Workshop never move them, and a restarted Measure finds them
 * where they were.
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
  seed: number;
  round: number;
  geometry: BoardGeometry;
  measure: MeasureChallenge | null | undefined;
  engravings: readonly (readonly EngravingId[])[];
  /** Stones cannot move this Measure (The Fixed Stars): no Current. */
  fixed?: boolean;
}

/**
 * This Measure's Auspices. They keep off every point an Affliction touches and off engraved points,
 * each needs a line through it that can still be completed (two for a Confluence, an open slide in
 * for a Current), and no two share a line, so a line never answers to two of them at once. The
 * first falls, where it can, on a line through an engraved point.
 */
export function drawAuspices(input: AuspiceInput): Auspice[] {
  const { geometry, measure, round } = input;
  let rng: Rng = streamOf(input.seed >>> 0, AUSPICE_STREAM, round);
  const empty: (Stone | null)[] = geometry.points.map(() => null);
  const closed = closedPoints(measure, empty);
  const affected = new Set(measure ? affectedPoints(measure) : []);
  const severed = new Set((measure?.severed ?? []).map(([a, b]) => edge(a, b)));
  // Favor a reward on a route that asks the player to navigate a mark. Keep at least one
  // ordinary-color solution to the line, even when Discord or two locks share it.
  const openLines = geometry.mills.map((line, id) => line.every(pos => !closed.has(pos))
    && (!measure || ORDINARY_COLORS.some(color => lineAccepts(geometry, id, color, measure))));
  const usableLines = (pos: number) => geometry.millsAt[pos].filter(id => openLines[id]).length;
  const nearMark = (pos: number) => geometry.millsAt[pos].some(id =>
    openLines[id] && geometry.mills[id].some(point => affected.has(point)));
  const slideIn = (pos: number) => (geometry.neighbors[pos] ?? []).some((n) => !closed.has(n) && !severed.has(edge(pos, n)));
  const quiet = (pos: number) => !affected.has(pos) && !closed.has(pos);
  const plain = (pos: number) => (input.engravings[pos]?.length ?? 0) === 0;

  const count = round > 9 ? AUSPICE_CONFIG.endless : AUSPICE_CONFIG.counts[Math.max(0, round - 1)] ?? 2;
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
  const rare = round >= 2 && Math.floor(roll.value * 1000) < AUSPICE_CONFIG.confluence;
  const plan: AuspiceKind[] = Array.from({ length: count }, (_, index) => kinds[index % kinds.length]);
  if (rare) plan[plan.length - 1] = 'confluence';

  const order = shuffle(rng, geometry.points.map((_, pos) => pos));
  rng = order.rng;
  // Engraved points are used only when the board leaves nowhere else.
  const candidates = [...order.items.filter((pos) => quiet(pos) && plain(pos)), ...order.items.filter((pos) => quiet(pos) && !plain(pos))];
  const chosen: Auspice[] = [];
  const taken = new Set<number>();
  const fits = (pos: number, kind: AuspiceKind) => {
    const lines = usableLines(pos);
    if (kind === 'confluence' ? lines < 2 : lines < 1) return false;
    if (kind === 'current' && !slideIn(pos)) return false;
    for (const id of geometry.millsAt[pos] ?? []) if (geometry.mills[id].some((p) => taken.has(p))) return false;
    return true;
  };
  // The rare one first, so it finds a crossing before the plain ones fill the board.
  const sequence = plan.map((kind, index) => ({ kind, index })).sort((a, b) => Number(b.kind === 'confluence') - Number(a.kind === 'confluence'));
  // The first answers the practitioner's work: it falls, when it can, on a line through an engraved
  // point (never on the point itself), so completing that line wakes both.
  const engraved = new Set(input.engravings.flatMap((ids, pos) => (ids.length > 0 ? [pos] : [])));
  const nearWork = (pos: number) => !engraved.has(pos) && (geometry.millsAt[pos] ?? []).some((id) => geometry.mills[id].some((p) => engraved.has(p)));
  for (const [step, { kind }] of sequence.entries()) {
    const pool = step === 0 && engraved.size > 0 ? [...candidates.filter(nearWork), ...candidates]
      : step === (engraved.size ? 1 : 0) && affected.size
        ? [...candidates.filter(pos => plain(pos) && nearMark(pos)), ...candidates]
        : candidates;
    let pos = pool.find((candidate) => !taken.has(candidate) && fits(candidate, kind));
    // A Confluence that finds no crossing becomes a Lamp.
    let placed: AuspiceKind = kind;
    if (pos == null && kind === 'confluence') {
      placed = 'lamp';
      pos = candidates.find((candidate) => !taken.has(candidate) && fits(candidate, 'lamp'));
    }
    if (pos == null) continue;
    taken.add(pos);
    chosen.push({ pos, kind: placed });
  }
  return chosen.sort((a, b) => a.pos - b.pos);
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
