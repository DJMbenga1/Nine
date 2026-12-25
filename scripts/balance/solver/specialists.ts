import * as game from '../../../src/game/game';
import { boardOf, type BoardGeometry } from '../../../src/game/board';
import { lineAccepts } from '../../../src/game/challenge';
import { enhancementsOf } from '../../../src/game/defs';
import type { GameState, Stone, RelicId } from '../../../src/game/types';
import { Path, colors, finishMeasure, worth, play, type Random } from './play';
import type { SpecialistPriorities } from './shop';
import { spectrumOpening, spectrumPriority } from './spectrum';
import { pairedOpening, pairedRoles, type PairedRole } from './paired';

export const originalRoles = [
  'general',
  'restoration',
  'linked',
  'exchange',
  'small',
  'relics',
  'monochrome',
  'fallback',
] as const;
export const roles = [...originalRoles, ...pairedRoles, 'spectrum'] as const;
export type Role = (typeof roles)[number];

const multipliers: Partial<Record<RelicId, number>> = {
  'twin-crown': 0,
  'empty-throne': 188,
  isolation: 102,
  ouroboros: 130,
  'ouroboric-echo': 88,
  'the-pendulum': 65,
  'the-second-draft': 36,
  'the-single-cut': 67,
  'the-ninth-bell': 75,
  'the-prodigy': 63,
  'the-menagerie': 84,
  'the-grand-design': 55,
  'the-wild-court': 84,
  'the-changeling': 8,
  'harmonic-crown': 68,
  aftershock: 60,
  perpetuity: 48,
  amplifier: 40,
  'the-winged-sandals': 8,
  'the-hermit': 61,
  'the-junction': 42,
  'the-undertow': 56,
  'first-principles': 43,
  'opening-move': 91,
  'master-mason': 67,
  'glass-house': 88,
  'kings-decree': 49,
  'royal-blood': 15,
  spindle: 67,
  'the-retort': 62,
  'crownless-fortune': 69,
};

// Keep the old Double Mill player's shop preferences for the control. All
// specialists can use supporting purchases and formations outside their focus.
export function priorities(role: Role): SpecialistPriorities {
  if (role === 'spectrum') return spectrumPriority;
  const paired = role === 'reflection' || role === 'bridge';
  return (s, m, base) => {
    const shop = s.shop!;
    if (role === 'fallback') return m[0] === 'study' && shop.mastery[m[1]].id !== 'double' ? 0 : base;
    switch (m[0]) {
      case 'relic':
      case 'bonus': {
        const id = (m[0] === 'relic' ? shop.relics : shop.bonus!)[m[1]].id;
        if (paired) {
          if (id === 'the-keystone') return role === 'bridge' ? 285 : 106;
          if (role === 'bridge') {
            if (id === 'the-abutments') return 158;
            if (id === 'harmonic-crown' || id === 'the-junction') return 171;
          }
          if (id === 'the-tripod') return role === 'reflection' ? 265 : 172;
          if (id === 'the-dichroscope') return role === 'reflection' ? 164 : base;
          if (id === 'the-silver-diptych') return role === 'reflection' ? 165 : 90;
          if (id === 'the-memory-glass') return (role === 'reflection' ? 170 : 98) - s.round * 10;
          if (id === 'the-rosetta-stone') return 168;
          if (id === 'chalk' || id === 'colorblind' || id === 'hourglass') return 113;
          if (id === 'monochrome' || id === 'the-colorless-crown') return 82;
        }
        let v = multipliers[id] ?? base;
        if (
          role === 'small' &&
          ['devils-contract', 'small-fortune', 'ransom', 'offering', 'the-winged-sandals'].includes(id)
        )
          v *= 2.8;
        if (
          role === 'monochrome' &&
          ['monochrome', 'the-red-king', 'the-merchant-king', 'the-blue-hour'].includes(id)
        )
          v *= 2.6;
        if (
          role === 'linked' &&
          ['harmonic-crown', 'amplifier', 'aftershock', 'perpetuity', 'ouroboric-echo', 'kings-decree'].includes(id)
        )
          v *= 2.7;
        if (
          role === 'restoration' &&
          ['ouroboros', 'the-retort', 'isolation', 'master-mason', 'the-second-draft'].includes(id)
        )
          v *= 2;
        if (role === 'exchange' && id === 'the-turnstile') return 110;
        if (role === 'exchange' && ['the-changeling', 'traveler', 'the-undertow'].includes(id)) v = 192;
        return role === 'relics' ? v * (v >= 65 ? 2.7 : 1.25) : v;
      }
      case 'study': {
        const id = shop.mastery[m[1]].id;
        if (id === role) return base * (paired ? 2.8 : 2.2);
        if (paired && (id === 'bridge' || id === 'reflection')) return base * 1.35;
        return base * (id === 'restoration' ? 1.02 : id === 'simple' ? 0.69 : id === 'linked' ? 0.82 : 0);
      }
      case 'service': {
        const id = shop.services[m[1]].id;
        if (paired && id === 'dye') return Math.max(87, base);
        if (paired && id === 'replicate') return base * 1.35;
        if (role === 'small') return id === 'cull' ? 165 : id === 'replicate' ? 0 : base;
        if (role === 'monochrome') return id === 'dye' ? 166 : id === 'replicate' ? base * 1.8 : base;
        if (id === 'cull' && s.bag.length <= 7 && base < 70) return 0;
        return base;
      }
      case 'engrave': {
        const id = shop.engravings[m[1]].id;
        if (paired && id === 'looking-glass') return 97;
        if (paired && id === 'prismatic') return 80;
        return base;
      }
      case 'stock': {
        if (role === 'small') return 0;
        const piece = shop.stock[m[1]].stone;
        if (paired && (piece.color === dominant(s.bag) || piece.color === 'prismatic')) return base + 38;
        if (role === 'monochrome' && piece.color === dominant(s.bag)) return base + 42;
        return piece.intrinsic === 'crown' && role === 'restoration' ? base * 0.23 : base;
      }
      case 'cut': {
        const id = shop.stones[m[1]].type;
        if (id === 'crown') return 0; // Sovereign only benefits Double Mills
        if (paired && id === 'prism') return 100;
        if (paired && id === 'quartz') return role === 'bridge' ? 115 : 72;
        if (id === 'onyx') return role === 'restoration' ? 184 : 91;
        if (id === 'lapis') return role === 'linked' ? 190 : 65;
        if (id === 'obsidian') return role === 'restoration' ? 190 : 105;
        if (id === 'chalcedony') return role === 'restoration' ? 88 : 47;
        if (id === 'quartz' && role !== 'linked' && role !== 'exchange') return 13;
        return base;
      }
      default:
        return base;
    }
  };
}

function dominant(stones: Stone[]) {
  return colors
    .slice()
    .sort((a, b) => stones.filter((x) => x.color === b).length - stones.filter((x) => x.color === a).length)[0];
}

type Kind = 'linked' | 'restoration' | 'exchange';
interface Pattern {
  kind: Kind;
  lines: number[];
  // In placement order of preference. The strongest stone goes on the first point.
  points: number[];
  to?: number;
}
const cache = new Map<BoardGeometry, Pattern[]>();
function patterns(geo: BoardGeometry) {
  const known = cache.get(geo);
  if (known) return known;
  const out: Pattern[] = [];
  geo.mills.forEach((a, i) => {
    out.push({ kind: 'restoration', lines: [i], points: [a[1], a[0], a[2]] });
    geo.mills.forEach((b, j) => {
      if (i === j) return;
      const shared = a.filter((p) => b.includes(p));
      const extra = b.filter((p) => !a.includes(p));
      if (shared.length === 2) {
        // Finish one line, then the other. Never fill a common point last.
        const first = a.filter((p) => !shared.includes(p));
        out.push({ kind: 'linked', lines: [i, j], points: [...shared, ...first, ...extra] });
      }
      for (const from of a)
        for (const to of extra) {
          if (b.includes(from) || !geo.neighbors[from].includes(to)) continue;
          // Complete A with the high-value stone, then slide it from A into B.
          out.push({
            kind: 'exchange',
            lines: [i, j],
            points: [from, ...a.filter((p) => p !== from), ...extra.filter((p) => p !== to)],
            to,
          });
        }
    });
  });
  cache.set(geo, out);
  return out;
}

function opening(s: GameState, role: Role, rand: Random, noise: number, tactical: boolean, protect: boolean) {
  const geo = boardOf(s.boardId);
  const rules = game.suppressionOfState(s);
  const pool = [...s.hand, ...s.bag];
  const main = dominant(pool);
  const wild = game.temporaryWilds(s);
  const shut = game.closedNow(s);
  const marked =
    tactical && s.relics.includes('the-ashen-coin') && s.challenge.measure
      ? game.markedBy(s.challenge.measure).points
      : [];
  const shield = protect && (rules.inscriptions || rules.base != null || rules.eclipse);
  const blend = noise * rand();
  const linkedBonus = role === 'linked' ? 540 : role === 'restoration' ? -200 : 105 + noise * (rand() - 0.5) * 220;
  let best: { shape: Pattern; stones: Stone[]; value: number } | undefined;
  for (const color of colors) {
    const suited = pool
      .map((stone, i) => ({ stone, i }))
      .filter(
        ({ stone, i }) =>
          i < s.hand.length + s.actions - 1 &&
          (stone.color === color ||
            stone.color === 'prismatic' ||
            wild.includes(stone.id) ||
            enhancementsOf(stone).includes('prism')),
      );
    if (suited.length < 3) continue;
    const ranked = suited
      .map((x) => {
        const cuts = enhancementsOf(x.stone);
        const focus = cuts.includes('onyx') || cuts.includes('obsidian') || (role === 'linked' && cuts.includes('lapis')) ? 94 : 0;
        let power = Math.min(550, worth(x.stone) + focus + noise * rand() * 60);
        if (tactical) {
          if (cuts.includes('unstable')) power += 350;
          if (cuts.includes('quartz')) power += 85;
          if (x.stone.intrinsic === 'moonstone' && !rules.fixed && !rules.once) power += 130;
          if (x.stone.intrinsic === 'gold' && s.round < 6) power += 55;
          if (x.stone.intrinsic === 'void') power += 125;
        }
        return { ...x, power, priority: power - Math.max(0, x.i - s.hand.length + 1) * (blend > 0.6 ? 9 : 27) };
      })
      .sort((a, b) => b.priority - a.priority);
    for (const shape of patterns(geo)) {
      const { kind, points, to } = shape;
      if (kind === 'exchange' && (rules.fixed || (role !== 'exchange' && blend < 0.78))) continue;
      if (suited.length < points.length || points.some((p) => shut.has(p)) || (to != null && shut.has(to))) continue;
      if (shape.lines.some((id) => !lineAccepts(geo, id, color, s.challenge.measure))) continue;
      const use = ranked.slice(0, points.length).sort((a, b) => b.power - a.power);
      const cost = Math.max(points.length, Math.max(...use.map((x) => x.i)) + 2 - s.hand.length) + Number(to != null);
      if (cost > s.actions) continue;
      let value = use.slice(0, 3).reduce((v, x) => v + x.power * 0.49, 0) - cost * 43 + noise * rand() * 93;
      if (role === 'monochrome' && color === main) value += 305;
      if (kind === 'linked')
        value += linkedBonus + (rules.once || rules.fixed ? 185 : 0) + (use[0].stone.intrinsic === 'crown' ? 112 : 0);
      if (kind === 'restoration' && (s.relics.includes('isolation') || enhancementsOf(use[0].stone).includes('onyx')))
        value += 153;
      if (kind === 'exchange') value += role === 'exchange' ? 770 : 123;
      if (tactical) {
        if (points.some((p) => marked.includes(p))) value += 155;
        if (s.relics.includes('the-merchant-king') && color === 'green') value += 250;
        if (kind === 'linked' && s.relics.includes('harmonic-crown')) value += 165;
        if (kind === 'restoration' && (rules.fixed || rules.once)) value -= 130;
      }
      for (const [i, p] of points.entries()) {
        value += s.engravings[p].length * (i === 0 ? 84 : 45);
        const boon = s.auspices?.find((a) => a.pos === p);
        if (tactical) {
          if (boon?.kind === 'lamp') value += s.round >= 5 ? 180 : 45;
          if (boon?.kind === 'purse' && s.round <= 5) value += 70;
          if ((s.engravings[p].includes('royal') || s.engravings[p].includes('lens')) && i === 0) value += 155;
          if (s.engravings[p].includes('palimpsest') && !rules.once && !rules.fixed) value += 154;
          if (s.engravings[p].includes('pyre') && color === 'red') value += 165;
        }
        if (boon) value += { tide: 54, purse: 35, lamp: 55, seed: 46, current: 7, confluence: 0 }[boon.kind];
      }
      // Keep the best stone on Sanctuary when its usual bonuses would be suppressed.
      // A linked opening needs it on one of the two common points.
      const stones = use.map((x) => x.stone);
      if (shield && kind !== 'exchange') {
        const site = points.findIndex((p) => s.engravings[p].includes('sanctuary'));
        if (site >= 0 && (kind === 'restoration' || site < 2)) {
          value += 650;
          [stones[0], stones[site]] = [stones[site], stones[0]];
        }
      }
      if (!best || value > best.value) best = { shape, stones, value };
    }
  }
  return best;
}

function buildLine(path: Path, plan: NonNullable<ReturnType<typeof opening>>) {
  const { shape, stones } = plan;
  const pending = stones.map((stone, i) => ({ id: stone.id, point: shape.points[i], i }));
  while (path.state.phase === 'playing' && pending.length) {
    const hand = path.state.hand;
    const available = pending.filter((x) => hand.some((h) => h.id === x.id));
    let placed = false;
    for (const x of available) {
      if (shape.kind === 'linked' && x.i === 3 && pending.length !== 1) continue;
      if (path.take(['place', hand.findIndex((h) => h.id === x.id), x.point])) {
        pending.splice(pending.indexOf(x), 1);
        placed = true;
        break;
      }
    }
    if (placed) continue;
    const discard = hand.findIndex((h) => !pending.some((x) => x.id === h.id));
    if (discard < 0 || !path.take(['discard', discard])) break;
  }
  if (shape.to != null && !pending.length && path.state.phase === 'playing')
    path.take(['move', shape.points[0], shape.to]);
}

export function playSpecialist(
  s: GameState,
  role: Role,
  rand: Random,
  noise: number,
  tactical = false,
  protect = false,
  banned?: PairedRole,
) {
  if (role === 'fallback') return play(s, rand, noise, true);
  if (role === 'spectrum') {
    const start = spectrumOpening(s, rand, noise);
    if (start) return finishMeasure(start, rand, noise, undefined, role);
  }
  if (role === 'reflection' || role === 'bridge') {
    const start = pairedOpening(s, role, rand, noise, banned);
    if (start) return finishMeasure(start, rand, noise, undefined, role);
  }
  const path = new Path(s, true, banned);
  const plan = opening(s, role, rand, noise, tactical, protect);
  if (plan && !s.board.some(Boolean)) buildLine(path, plan);
  const prefer =
    role === 'linked' ||
    role === 'exchange' ||
    role === 'restoration' ||
    role === 'reflection' ||
    role === 'bridge' ||
    role === 'spectrum'
      ? role
      : undefined;
  return finishMeasure(path, rand, noise, undefined, prefer);
}
