import * as g from '../../../src/game/game';
import { boardOf, type BoardGeometry } from '../../../src/game/board';
import { lineAccepts } from '../../../src/game/challenge';
import { enhancementsOf } from '../../../src/game/defs';
import type { GameState, Stone, OrdinaryColor } from '../../../src/game/types';
import type { PairedRole } from './paired';
import { apply, usedDouble, usedFormation, type Move, type Step } from './replay';

export type Random = () => number;
type Preference = 'linked' | 'restoration' | 'exchange' | 'reflection' | 'bridge' | 'spectrum';
export const colors: OrdinaryColor[] = ['red', 'blue', 'green'];

export function worth(stone: Stone) {
  const cuts = enhancementsOf(stone);
  const base = stone.baseValue + 15;
  const scale = cuts.reduce((v, c) => v * (c === 'crown' ? 3 : c === 'obsidian' ? 2 : c === 'unstable' ? 2 : 1), 1);
  return (
    base * scale +
    cuts.length * 16 +
    {
      crown: 220,
      moonstone: 140,
      ruby: 40,
      eternal: 65,
      gold: 19,
      void: 30,
      malachite: 16,
      ember: -48,
      eclipse: -64,
      mirror: 28,
      phantom: -5,
      trickster: 0,
      stone: 0,
      geode: 60,
      chimera: 20,
    }[stone.intrinsic ?? 'stone']
  );
}

/** Short-lived simulation with a decision log. No edited state is carried into replay. */
export class Path {
  steps: Step[] = [];
  constructor(
    public state: GameState,
    readonly noDoubles = false,
    readonly banned?: PairedRole,
  ) {}
  private blocked(result: ReturnType<typeof apply>) {
    return (
      (this.noDoubles && usedDouble(this.state, result)) ||
      (this.banned && usedFormation(this.state, result, this.banned))
    );
  }
  take(move: Move) {
    const step: Step = { move };
    let result = apply(this.state, step);
    if (!result.ok || this.blocked(result)) return false;
    while (result.pyre?.lines.length && result.pyre.stones.length) {
      const line = result.pyre.lines[0].millId;
      const stone = result.pyre.stones.slice().sort((a, b) => worth(a) - worth(b))[0];
      const burn = result.pyre.sacrifice(line, stone.id);
      if (!burn.ok) break;
      (step.offerings ??= []).push([line, stone.id]);
      result = burn;
    }
    if (result.investment && this.state.round <= 6) {
      const offer = result.investment;
      const ids = offer.stones
        .slice()
        .sort((a, b) => worth(b.stone) - worth(a.stone))
        .slice(0, Math.min(1, Math.floor(offer.money / offer.price)))
        .map((x) => x.stone.id);
      const paid = ids.length ? offer.invest(ids) : null;
      if (paid?.ok) {
        step.invest = ids;
        result = paid;
      }
    }
    if (this.blocked(result)) return false;
    this.state = result.state;
    this.steps.push(step);
    return true;
  }
  append(other: Path) {
    if (this.noDoubles && !other.noDoubles) throw new Error('Unchecked path in no-double search');
    if (this.banned && this.banned !== other.banned) throw new Error('Unchecked path in isolated search');
    this.state = other.state;
    this.steps.push(...other.steps);
  }
}

// Draw order is known, but discards still cost an action. A move must be
// accepted by the real engine and by the Double Mill guard before it is kept.
export function assemble(
  s: GameState,
  plan: { pieces: { id: string; point: number }[]; last?: number; chalk?: number },
  banned?: PairedRole,
) {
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

interface Shape {
  ids: number[];
  points: number[];
  shared: number[];
  pivot: number;
  exits: number[];
}
const cache = new Map<BoardGeometry, Shape[]>();
/** Pair intersecting lines, including the four-point double on the Labyrinth. Fill the pivot last. */
function shapes(board: BoardGeometry) {
  if (cache.has(board)) return cache.get(board)!;
  const result: Shape[] = [];
  board.millsAt.forEach((lines, pivot) => {
    for (const i of lines)
      for (const j of lines) {
        if (j <= i) continue;
        const points = [...new Set([...board.mills[i], ...board.mills[j]])];
        const shared = board.mills[i].filter((p) => board.mills[j].includes(p));
        const exits = board.neighbors[pivot].filter((p) => !points.includes(p));
        result.push({ ids: [i, j], points, pivot, shared, exits });
      }
  });
  board.mills.forEach((line, id) => {
    for (const pivot of line)
      result.push({
        ids: [id],
        points: [...line],
        pivot,
        shared: [pivot],
        exits: board.neighbors[pivot].filter((p) => !line.includes(p)),
      });
  });
  cache.set(board, result);
  return result;
}

export function home(state: GameState) {
  const geo = boardOf(state.boardId);
  const rated = shapes(geo)
    .filter((x) => x.ids.length > 1)
    .map((shape) => {
      const v = shape.points.reduce((n, p) => n + state.engravings[p].length * (shape.shared.includes(p) ? 2 : 1), 0);
      return { shape, value: v + (5 - shape.points.length) * 10 + (shape.exits.length ? 1 : 0) };
    });
  return rated.sort((a, b) => b.value - a.value)[0].shape;
}

function plans(state: GameState, rand: Random, noise: number, noDoubles: boolean) {
  const geo = boardOf(state.boardId);
  const shut = g.closedNow(state);
  const measure = state.challenge.measure;
  const wilds = new Set(g.temporaryWilds(state));
  const pool = [...state.hand, ...state.bag];
  const options = [];
  const rules = g.suppressionOfState(state);
  // The Narrow Door only scores one line. Permit single-line plans there and
  // occasionally explore them elsewhere on later attempts.
  const singles = rules.division || noise * rand() > 0.815;
  const tempo = noise * rand();
  const concentration = 0.3 + noise * rand() * 1.4;
  const samePower = (stone: Stone) => Math.min(440, worth(stone));

  const rank = pool.map((stone) => worth(stone) + noise * rand() * 70);
  for (const color of colors) {
    const same = pool
      .map((s, i) => ({ s, i }))
      .filter(
        ({ s }) =>
          s.color === color || s.color === 'prismatic' || wilds.has(s.id) || enhancementsOf(s).includes('prism'),
      );
    for (const shape of shapes(geo)) {
      if (noDoubles && shape.ids.length > 1) continue;
      const { points, shared, pivot, exits } = shape;
      if (points.some((p) => shut.has(p)) || shape.ids.some((id) => !lineAccepts(geo, id, color, measure))) continue;
      const marks = state.engravings;
      const need = points.length;
      let usable = same.slice(0, need);
      if (tempo > 0.31 || rules.division) {
        const limit = Math.min(pool.length, state.hand.length + state.actions - 1);
        const boost = (x: (typeof same)[number]) =>
          samePower(x.s) - Math.max(0, x.i - state.hand.length + 1) * (tempo > 0.7 ? 6 : 19);
        usable = same
          .filter((x) => x.i < limit)
          .sort((a, b) => boost(b) - boost(a))
          .slice(0, need);
      }
      if (usable.length < need) continue;
      const last = Math.max(...usable.map((x) => x.i));
      const cost = Math.max(need, last + 2 - state.hand.length);
      if (cost > state.actions) continue;
      const order = usable.slice().sort((a, b) => rank[b.i] - rank[a.i]);
      let value = -cost * 50 + (state.actions - cost < 2 ? -45 : 0) + noise * rand() * 145;
      const canRepeat = exits.some((p) => !shut.has(p)) && !g.moveBlock(state, pivot);
      if (canRepeat && !rules.once) value += 85;
      if (shared.length === 2) value += 36;
      if (shape.ids.length === 1 && !singles) value -= 330;
      if (shape.ids.length === 2 && rules.division) value -= 156;
      if (shape.ids.length === 1 && rules.division && order.some((x) => x.s.intrinsic === 'moonstone')) value += 55;
      value += order.reduce(
        (v, entry, i) => v + Math.min(400, rank[entry.i]) * concentration * (i < shared.length ? 0.69 : 0.24),
        0,
      );
      for (const p of points) {
        for (const mark of marks[p]) {
          const bonus =
            mark === 'momentum' ? (p === pivot ? 82 : 0) : mark === 'palimpsest' || mark === 'royal' ? 62 : 32;
          value += bonus * (shared.includes(p) ? 1.7 : 0.65);
        }
        const boon = state.auspices?.find((a) => a.pos === p);
        if (boon)
          value += {
            tide: 47,
            purse: state.round < 6 ? 36 : 6,
            seed: 20,
            lamp: 38,
            current: p === pivot ? 55 : 0,
            confluence: shared.includes(p) ? 110 : 0,
          }[boon.kind];
      }
      options.push({ shape, color, value, order });
    }
  }
  return options.sort((a, b) => b.value - a.value);
}

type Plan = ReturnType<typeof plans>[number];
/** Work from the actual bag, spending actions on real discards when needed to reach a stone. */
function open(path: Path, plan: Plan, rand: Random, noise: number) {
  const { pivot, shared, points } = plan.shape;
  const pending = plan.order.map((item) => item.s.id);
  const closing = pending[0];
  const open = points.filter((p) => p !== pivot);
  const g0 = path.state;
  const priority = (p: number) =>
    (shared.includes(p) ? 5 : 0) +
    g0.engravings[p].length * 2 +
    (g0.auspices?.some((a) => a.pos === p && a.kind === 'seed') ? 1 : 0) +
    noise * rand();
  const order = open
    .map((p) => ({ p, priority: priority(p) }))
    .sort((a, b) => b.priority - a.priority)
    .map((item) => item.p);
  const destinations = new Map(pending.map((id, i) => [id, [pivot, ...order][i]]));
  for (let n = 0; n < 20 && pending.length && path.state.phase === 'playing'; n++) {
    const s = path.state;
    const hand = s.hand;
    const avail = hand.map((x, i) => ({ id: x.id, i })).filter((x) => pending.includes(x.id));
    const candidates = avail.filter((x) => x.id !== closing || pending.length === 1 || avail.length === hand.length);
    let played = false;
    if (candidates.length) {
      const at = Math.floor(rand() * candidates.length);
      for (let j = 0; j < candidates.length; j++) {
        const { id, i } = candidates[(at + j) % candidates.length];
        const dest = destinations.get(id)!;
        if (path.take(['place', i, dest])) {
          pending.splice(pending.indexOf(id), 1);
          played = true;
          break;
        }
      }
    }
    if (played) continue;
    const discard = hand.findIndex((stone) => !pending.includes(stone.id));
    if (discard < 0 || !path.take(['discard', discard])) break;
  }
}

function scoringMoves(s: GameState) {
  const geo = g.playGeometry(s);
  const near = new Set<number>();
  for (const line of geo.mills) {
    const empty = line.filter((p) => !s.board[p]);
    if (empty.length === 1) near.add(empty[0]);
  }
  const choices: Move[] = [];
  for (let h = 0; h < s.hand.length; h++) for (const pos of near) choices.push(['place', h, pos]);
  for (let from = 0; from < s.board.length; from++) {
    if (!s.board[from]) continue;
    for (const to of g.moveTargets(s, from)) if (near.has(to) || s.board[to]) choices.push(['move', from, to]);
  }
  for (const { from, to } of g.reversalSteps(s)) choices.push(['swap', from, to]);
  for (const p of g.chalkTargets(s)) if (near.has(p)) choices.push(['chalk', p]);
  for (const p of g.pullTargets(s)) choices.push(['pull', p]);
  if (g.relicReady(s, 'the-inverted-world')) choices.push(['invert']);
  return choices;
}

/** Look ahead through a quiet move or free return before comparing its yield with a fresh mill. */
function follow(
  s: GameState,
  pivot: number | undefined,
  rand: Random,
  noise: number,
  noDoubles = false,
  prefer?: Preference,
  banned?: PairedRole,
) {
  let best: Path | undefined;
  let top = 0;
  const consider = (p: Path) => {
    const next = p.state;
    if (next.phase === 'defeat') return;
    const delta = next.score - s.score;
    const win = next.phase === 'shop' || next.phase === 'victory';
    const cost = Math.max(0.45, s.actions - next.actions);
    const bias = prefer && next.roundFormationCounts[prefer] > s.roundFormationCounts[prefer] ? 2.4 : 1;
    const rating = win ? 1e9 + next.actions * 1000 + next.money : (delta * bias * (1 + noise * 0.35 * rand())) / cost;
    if (rating > top) {
      best = p;
      top = rating;
    }
  };
  for (const move of scoringMoves(s)) {
    const p = new Path(s, noDoubles, banned);
    if (p.take(move)) consider(p);
  }
  const geo = g.playGeometry(s);
  const used = new Set<number>();
  const retort = g.retortTargets(s),
    returns = g.chalcedonyTargets(s);
  for (const line of s.completedMills)
    for (const from of geo.mills[line]) {
      if (used.has(from)) continue;
      used.add(from);
      if (retort.includes(from) || returns.includes(from)) {
        const p = new Path(s, noDoubles, banned);
        if (
          p.take([returns.includes(from) ? 'return' : 'retort', from]) &&
          p.take(['place', p.state.hand.length - 1, from])
        )
          consider(p);
      }
      if (s.actions < 2 && !s.memory.freeSlides) continue;
      if (s.actions >= 4 && s.board.some((x) => x?.intrinsic === 'moonstone') && top < s.target - s.score) {
        for (const to of g.moveTargets(s, from)) {
          if (s.board[to]) continue;
          const p = new Path(s, noDoubles, banned);
          if (!p.take(['move', from, to])) continue;
          const away = g.moveTargets(p.state, to).find((x) => x !== from && !p.state.board[x]);
          if (away != null && p.take(['move', to, away]) && p.take(['move', away, to]) && p.take(['move', to, from]))
            consider(p);
          break;
        }
      }
      if (
        from !== pivot &&
        pivot != null &&
        top > 0 &&
        s.completedMills.length >= 2 &&
        s.board[pivot] &&
        s.round <= 3
      )
        continue;
      for (const to of g.moveTargets(s, from)) {
        if (s.board[to]) continue;
        const p = new Path(s, noDoubles, banned);
        if (!p.take(['move', from, to])) continue;
        if (p.state.phase !== 'playing' || p.state.score > s.score) {
          consider(p);
          continue;
        }
        if (!p.take(['move', to, from])) continue;
        consider(p);
        break;
      }
    }
  return best;
}

function setupMove(s: GameState, rand: Random): Move | undefined {
  const geo = boardOf(s.boardId);
  const wilds = g.temporaryWilds(s);
  let best: Move | undefined;
  let top = 0;
  for (let h = 0; h < s.hand.length; h++) {
    const stone = s.hand[h];
    const wild = wilds.includes(stone.id) || stone.color === 'prismatic' || enhancementsOf(stone).includes('prism');
    for (const p of g.placementTargets(s, h)) {
      let value = rand() + Math.max(0, Math.min(3, worth(stone) / 90));
      for (const id of geo.millsAt[p]) {
        const partners = geo.mills[id].map((q) => s.board[q]).filter((x) => x !== null);
        if (
          partners.length > 1 ||
          partners.some(
            (x) =>
              !wild && x.color !== stone.color && x.color !== 'prismatic' && !enhancementsOf(x).includes('prism'),
          )
        )
          continue;
        const color = partners[0]?.color ?? stone.color;
        const count = [...s.hand, ...s.bag.slice(0, 2)].filter(
          (x) => x.id !== stone.id && (x.color === color || wilds.includes(x.id)),
        ).length;
        if (partners.length) value += count ? 30 : 3;
        else value += count >= 2 ? 4 : count ? 1 : 0;
      }
      if (value > top) {
        top = value;
        best = ['place', h, p];
      }
    }
  }
  return best;
}

export function play(s: GameState, rand: Random, noise: number, noDoubles = false) {
  const p = new Path(s, noDoubles);
  const options = plans(s, rand, noise, noDoubles);
  const plan = options[0];
  if (plan && !s.board.some(Boolean)) open(p, plan, rand, noise);
  return finishMeasure(p, rand, noise, plan?.shape.pivot);
}

/** Continue an opening with the same legality constraints, whichever planner proposed it. */
export function finishMeasure(
  p: Path,
  rand: Random,
  noise: number,
  pivot?: number,
  prefer?: Preference,
) {
  for (let n = 0; n < 36 && p.state.phase === 'playing'; n++) {
    const state = p.state;
    if (g.targetReached(state)) {
      p.take(['end']);
      break;
    }
    if (state.actions <= 2 && g.actionPrice(state) != null && p.take(['action'])) continue;
    const next = follow(state, pivot, rand, noise, p.noDoubles, prefer, p.banned);
    if (next) {
      p.append(next);
      continue;
    }
    const m = setupMove(state, rand);
    if (!m || !p.take(m)) break;
  }
  return p;
}
