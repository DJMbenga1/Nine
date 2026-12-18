import { inversionOf, millsSharePosition, oppositeMill, type BoardGeometry } from '../../../src/game/board';
import { lineAccepts } from '../../../src/game/challenge';
import { isWildStone } from '../../../src/game/color';
import {
  activeRelics,
  chalkTargets,
  closedNow,
  playGeometry,
  suppressionOfState,
  temporaryWilds,
} from '../../../src/game/game';
import type { GameState, OrdinaryColor } from '../../../src/game/types';
import { colors, Path, worth, type Random } from './play';

export const pairedRoles = ['reflection', 'bridge'] as const;
export type PairedRole = (typeof pairedRoles)[number];

export function otherFormation(role?: string): PairedRole {
  if (role === 'bridge') return 'reflection';
  if (role === 'reflection') return 'bridge';
  throw new Error('Isolation requires a Bridge or Reflection specialist');
}

interface Pattern {
  a: number;
  b: number;
  opposite: boolean;
  span?: { line: number; left: number; right: number; last: number };
}

const cache = new WeakMap<BoardGeometry, Record<PairedRole, Pattern[]>>();

// Plan from the actual board. For a Bridge, leave exactly one point empty
// on a fresh third line until both of its supports are standing.
export function pairPatterns(geo: BoardGeometry, role: PairedRole) {
  const known = cache.get(geo);
  if (known) return known[role];
  const plans: Record<PairedRole, Pattern[]> = { reflection: [], bridge: [] };
  geo.mills.forEach((first, a) => {
    const mirror = oppositeMill(geo, a);
    geo.mills.forEach((second, b) => {
      if (a >= b || millsSharePosition(a, b, geo)) return;
      const opposite = mirror === b;
      if (opposite) plans.reflection.push({ a, b, opposite });
      const supports = [...first, ...second];
      // Exclude layouts which would already connect the supports on the sixth placement.
      if (geo.mills.some((m, i) => i !== a && i !== b && m.every((p) => supports.includes(p)))) return;
      geo.mills.forEach((middle, line) => {
        const left = middle.find((p) => first.includes(p));
        const right = middle.find((p) => second.includes(p));
        const last = middle.find((p) => !supports.includes(p));
        if (left == null || right == null || last == null) return;
        // Another completed line at the gap would make a Double Mill.
        if (geo.millsAt[last].some((i) => i !== line && geo.mills[i].every((p) => p === last || supports.includes(p))))
          return;
        plans.bridge.push({ a, b, opposite, span: { line, left, right, last } });
      });
    });
  });
  cache.set(geo, plans);
  return plans[role];
}

interface Plan {
  value: number;
  pieces: { id: string; point: number }[];
  last?: number;
  mirrored: boolean;
  chalk?: number;
}

/**
 * Reserve the scarce stones before filling ordinary points. A wild at a
 * junction lets one support have a different color from the connecting mill.
 * Stained Glass, Prismatic and Looking Glass can reduce the matching draw.
 */
function plans(s: GameState, role: PairedRole, rand: Random, noise: number, banned?: PairedRole) {
  const rules = suppressionOfState(s);
  if (role === 'reflection' && rules.spectrum) return [];
  const geo = playGeometry(s);
  const overlay = s.challenge.measure;
  const closed = closedNow(s);
  const wilds = temporaryWilds(s);
  const chalk = chalkTargets(s);
  const relics = activeRelics(s);
  const bonusActions = role === 'bridge' && relics.includes('the-abutments') ? 2 : 0;
  const marks = s.engravings.map((list, p) => (rules.engravings || overlay.dormant.includes(p) ? [] : list));
  const stain = new Map(overlay.stained.map(({ pos, color }) => [pos, color]));
  const flexible = marks.map((m, p) => m.includes('prismatic') || stain.has(p));
  const glass = marks.flatMap((m, p) => (m.includes('looking-glass') ? [p] : []));
  const opposite = glass.length ? inversionOf(geo) : [];
  const deadline = s.actions + bonusActions;
  const pool = [...s.hand, ...s.bag]
    .slice(0, s.hand.length + deadline - 1)
    .map((stone, i) => {
      const wild = isWildStone(stone, false, wilds.includes(stone.id), !rules.inscriptions);
      const power = Math.min(600, worth(stone)) + noise * rand() * 60;
      const cost = Math.max(0, i + 2 - s.hand.length);
      return { stone, wild, power, cost, priority: power - cost * 21 };
    })
    .sort((x, y) => y.priority - x.priority);
  const counts = colors.map((color) => ({
    color,
    n: pool.filter((x) => x.wild || x.stone.color === color).length,
  }));
  const mixed = role === 'bridge' && (pool.some((x) => x.wild) || marks.some((m) => m.includes('prismatic')));
  // When two reflected supports could take a seventh stone, leave open
  // a useful continuation. Take the Reflection before deciding how to spend it.
  const across = new Set<number>();
  if (role === 'reflection') {
    for (const shape of pairPatterns(geo, 'bridge')) {
      if (shape.opposite && !closed.has(shape.span!.last)) across.add(shape.a);
    }
  }
  const results: Plan[] = [];
  for (const { a, b, span, opposite: mirrored } of pairPatterns(geo, role)) {
    const points = [...geo.mills[a], ...geo.mills[b]];
    if (span) points.push(span.last);
    if (points.some((p) => closed.has(p))) continue;
    const skip = mirrored ? glass.find((p) => points.includes(p) && p !== span?.last) : undefined;
    const draw = span
      ? chalk.find((p) => p === span.last)
      : chalk.find((p) => points.includes(p) && p !== skip && (skip == null || p !== opposite[skip]));
    const slots = points.filter((p) => p !== skip && p !== draw);
    const need = slots.filter((p) => !flexible[p]).length;
    if (slots.length > deadline || slots.length > pool.length) continue;
    let base = mirrored && span && !rules.spectrum ? 400 : 0;
    if (skip != null) base += 65;
    if (draw != null) base += 60;
    const weight = (p: number) => (span && [span.left, span.right, span.last].includes(p) ? 2 : 1);
    const support = (p: number) => marks[p].length * 32 + (marks[p].includes('royal') ? 70 : 0);
    for (const p of points) {
      const boon = s.auspices?.find((x) => x.pos === p)?.kind;
      const effect = boon === 'lamp' ? 110 : boon === 'tide' ? 76 : boon === 'seed' ? 40 : boon === 'purse' ? 28 : 0;
      base += weight(p) * (support(p) + effect);
    }
    // Both supports use the connector color, or one uses another color and
    // a wild on its shared point. Try both orientations of the mixed pair.
    for (const { color, n } of counts) {
      if (n < need - (mixed ? 2 : 0) || (span && !lineAccepts(geo, span.line, color, overlay))) continue;
      const tryColors = (ca: OrdinaryColor, cb: OrdinaryColor, junction?: number) => {
        // Rank legal alternatives before spending the layout previews. A mixed
        // pair or The Unison can still allow opposite supports without an award.
        if (banned === 'reflection' && mirrored && ca === cb && !rules.spectrum) return;
        if (!lineAccepts(geo, a, ca, overlay) || !lineAccepts(geo, b, cb, overlay)) return;
        const order = slots
          .slice()
          .sort(
            (p, q) =>
              Number(q === junction) - Number(p === junction) ||
              Number(flexible[p]) - Number(flexible[q]) ||
              weight(q) - weight(p) ||
              support(q) - support(p),
          );
        const pieces: Plan['pieces'] = [];
        const used = new Set<string>();
        let cost = slots.length;
        let value = base;
        if (across.has(a) && n > need && slots.length < s.actions) value += 90;
        for (const point of order) {
          const wanted = point === span?.last ? color : geo.mills[a].includes(point) ? ca : cb;
          const pick = pool.find(
            (x) =>
              !used.has(x.stone.id) &&
              (x.wild ||
                marks[point].includes('prismatic') ||
                (point !== junction && (stain.get(point) ?? x.stone.color) === wanted)),
          );
          if (!pick) return;
          used.add(pick.stone.id);
          cost = Math.max(cost, pick.cost);
          value += pick.power * (weight(point) === 2 ? 0.72 : 0.19);
          pieces.push({ id: pick.stone.id, point });
        }
        if (skip != null)
          pieces.sort((x, y) => Number(y.point === opposite[skip]) - Number(x.point === opposite[skip]));
        results.push({
          pieces,
          mirrored,
          last: span?.last,
          chalk: draw,
          value: value - 65 * cost + noise * rand() * 165,
        });
      };
      if (n >= need) tryColors(color, color);
      if (span && mixed)
        for (const other of colors) {
          if (other === color) continue;
          tryColors(other, color, span.left);
          tryColors(color, other, span.right);
        }
    }
  }
  return results.sort((a, b) => b.value - a.value);
}

// Draw order is known, but discards still cost an action. A move must be
// accepted by the real engine and by the Double Mill guard before it is kept.
function assemble(s: GameState, plan: Plan, banned?: PairedRole) {
  const path = new Path(s, true, banned);
  const pending = plan.pieces.slice();
  while (pending.length && path.state.phase === 'playing') {
    const hand = path.state.hand;
    const played = pending.findIndex(({ id, point }) => {
      if (point === plan.last && pending.length !== 1) return false;
      const h = hand.findIndex((x) => x.id === id);
      return h >= 0 && path.take(['place', h, point]);
    });
    if (played >= 0) {
      pending.splice(played, 1);
      continue;
    }
    const discard = hand.findIndex((x) => !pending.some((item) => item.id === x.id));
    if (discard < 0 || !path.take(['discard', discard])) break;
  }
  if (!pending.length && plan.chalk != null && path.state.phase === 'playing') path.take(['chalk', plan.chalk]);
  return path;
}

export function pairedOpening(s: GameState, role: PairedRole, rand: Random, noise: number, banned?: PairedRole) {
  if (s.board.some(Boolean)) return;
  // Check a few alternatives for dynamic restrictions, wild-only lines and
  // stones which disappear on scoring. Never infer an award from geometry.
  const ranked = plans(s, role, rand, noise, banned);
  const candidates = ranked.slice(0, 3);
  let cleared: Path | undefined;
  for (const plan of candidates) {
    const path = assemble(s, plan, banned);
    if (path.state.roundFormationCounts[role] > s.roundFormationCounts[role]) return path;
    if (path.state.phase !== 'shop' && path.state.phase !== 'victory') continue;
    cleared ??= path;
    // A Reflection can end an early Measure before the connecting stone
    // can be played. Keep the win, but also try an offset pair for practice.
    if (role === 'bridge' && plan.mirrored && candidates.every((x) => x.mirrored)) {
      const offset = ranked.find((x) => !x.mirrored);
      if (offset) candidates.push(offset);
    }
  }
  return cleared;
}
