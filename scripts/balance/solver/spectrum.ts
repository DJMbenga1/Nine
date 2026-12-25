import { boardOf, oppositeMill, type BoardGeometry } from '../../../src/game/board';
import { lineAccepts } from '../../../src/game/challenge';
import { isWildStone } from '../../../src/game/color';
import { activeRelics, chalkTargets, closedNow, suppressionOfState, temporaryWilds } from '../../../src/game/game';
import type { GameState, OrdinaryColor, RelicId } from '../../../src/game/types';
import { assemble, colors, Path, worth, type Random } from './play';
import type { SpecialistPriorities } from './shop';

interface Layout {
  lines: number[];
  // Each line needs a private point for a stone of its own color.
  single: number[][];
  shared: number[];
  opposite: boolean;
}

const cache = new WeakMap<BoardGeometry, Layout[]>();

function layouts(g: BoardGeometry) {
  const cached = cache.get(g);
  if (cached) return cached;
  const out: Layout[] = [];
  for (let a = 0; a < g.mills.length; a++)
    for (let b = a + 1; b < g.mills.length; b++)
      for (let c = b + 1; c < g.mills.length; c++) {
        const lines = [a, b, c];
        const shared = new Set<number>();
        const single = lines.map((i) =>
          g.mills[i].filter((p) => {
            if (!lines.some((j) => i !== j && g.mills[j].includes(p))) return true;
            shared.add(p);
            return false;
          }),
        );
        if (single.some((pts) => !pts.length)) continue;
        const opposite = lines.some((i) => lines.includes(oppositeMill(g, i) ?? -1));
        out.push({ lines, single, shared: [...shared], opposite });
      }
  cache.set(g, out);
  return out;
}

const orders = colors.flatMap((a) =>
  colors.filter((b) => a !== b).map((b) => [a, b, colors.find((c) => c !== a && c !== b)!]),
);

interface Plan {
  value: number;
  pieces: { id: string; point: number }[];
  chalk?: number;
}

// A shared point must be wild before the second color can score. Reserve those
// stones first, then one actual anchor of each color, then fill the other gaps.
function plans(s: GameState, rand: Random, noise: number) {
  const rules = suppressionOfState(s);
  const g = boardOf(s.boardId);
  const overlay = s.challenge.measure;
  const closed = closedNow(s);
  const chalk = new Set(chalkTargets(s));
  const wilds = temporaryWilds(s);
  const relics = activeRelics(s);
  const deadline = s.actions + (relics.includes('threefold-pact') ? 1 : 0) + (relics.includes('the-abutments') ? 2 : 0);
  const deck = [...s.hand, ...s.bag]
    .slice(0, s.hand.length + deadline - 1)
    .map((stone, i) => ({
      stone,
      wild: isWildStone(stone, false, wilds.includes(stone.id), !rules.inscriptions),
      rank: Math.min(550, worth(stone)) - i * 16 + noise * rand() * 65,
    }))
    .sort((a, b) => b.rank - a.rank);
  const wild = deck.filter((x) => x.wild);
  const count = (color: OrdinaryColor) => deck.filter((x) => !x.wild && x.stone.color === color).length;
  const supply = { red: count('red'), green: count('green'), blue: count('blue') };
  const prism = s.engravings.map(
    (ms, p) => !rules.engravings && !overlay.dormant.includes(p) && ms.includes('prismatic'),
  );
  const stained = new Set(overlay.stained.map((x) => x.pos));
  const flex = g.points.map((_, p) => prism[p] || stained.has(p));
  const extra = chalk.size ? 1 : 0;
  if (!stained.size && colors.some((c) => !supply[c])) return [];
  // Even with ideal intersections a wild cannot cover more than one gap per color.
  const short = colors.reduce((v, c) => v + Math.max(0, 3 - supply[c]), 0);
  const coverage = g.millsAt.some((ids) => ids.length >= 3) ? 3 : 2;
  if (short > coverage * (wild.length + prism.filter(Boolean).length) + stained.size + extra) return [];
  const sites = s.engravings.map((ms, p) => {
    const boon = s.auspices?.find((x) => x.pos === p)?.kind;
    return (
      (rules.engravings ? 0 : ms.length * 42) +
      (boon === 'lamp' ? 112 : boon === 'tide' ? 95 : boon === 'seed' ? 50 : boon === 'purse' ? 40 : 0)
    );
  });
  const available = g.mills.map((line, i) =>
    line.some((p) => closed.has(p)) ? [] : colors.filter((c) => lineAccepts(g, i, c, overlay)),
  );
  const weights = g.mills.map((l) => l.reduce((n, p) => n + sites[p], 0));
  const preferOpposite = relics.includes('the-opposition') || relics.includes('the-dichroscope');
  const picks: Plan[] = [];
  const start = noise ? Math.floor(rand() * orders.length) : 0;
  const candidates = layouts(g);
  for (const layout of candidates) {
    const { lines, shared, single } = layout;
    if (shared.length > wild.length && !shared.some((p) => prism[p])) continue;
    if (lines.some((l) => !available[l].length)) continue;
    const size = shared.length + single[0].length + single[1].length + single[2].length;
    if (size > Math.min(deadline, deck.length) + extra) continue;
    const value =
      weights[lines[0]] +
      weights[lines[1]] +
      weights[lines[2]] +
      (9 - size) * 130 +
      (layout.opposite && preferOpposite ? 180 : 0) +
      noise * rand() * 185;
    if (picks.length === 3 && value <= picks[2].value) continue;
    const need = shared.filter((p) => !prism[p]).length;
    if (need > wild.length) continue;
    const needs = single.map((pts) => pts.filter((p) => !flex[p]).length);
    for (let turn = 0; turn < orders.length; turn++) {
      const order = orders[(start + turn) % orders.length];
      let missing = need;
      for (let i = 0; i < 3; i++) missing += Math.max(0, needs[i] - supply[order[i]]);
      if (missing > wild.length + extra || !lines.every((l, i) => available[l].includes(order[i]))) continue;
      const pieces: Plan['pieces'] = [];
      const used = new Set<string>();
      const take = (point: number, chosen: (typeof deck)[number] | undefined) => {
        if (!chosen) return false;
        pieces.push({ point, id: chosen.stone.id });
        used.add(chosen.stone.id);
        return true;
      };
      if (
        !shared.every(
          (p) =>
            prism[p] ||
            take(
              p,
              wild.find((x) => !used.has(x.stone.id)),
            ),
        )
      )
        continue;
      const free = single.map((pts) => pts.slice());
      const availableStone = () => deck.find((x) => !used.has(x.stone.id));
      const suited = (c: OrdinaryColor) => deck.find((x) => !used.has(x.stone.id) && !x.wild && x.stone.color === c);
      let legal = true;
      for (let i = 0; i < 3; i++) {
        const pts = free[i];
        const stone = suited(order[i]);
        const anchor = (stone ? pts.find((p) => !flex[p]) : undefined) ?? pts.find((p) => stained.has(p) && !prism[p]);
        if (anchor == null || !take(anchor, stone ?? deck.find((x) => !x.wild && !used.has(x.stone.id)))) {
          legal = false;
          break;
        }
        pts.splice(pts.indexOf(anchor), 1);
      }
      if (!legal) continue;
      const flexible = shared.filter((p) => prism[p]);
      const gaps: number[] = [];
      free.forEach((pts, i) => {
        for (const p of pts) {
          if (flex[p]) flexible.push(p);
          else if (!take(p, suited(order[i]))) gaps.push(p);
        }
      });
      let draw: number | undefined;
      // Chalk disappears on scoring, so only use it as the final unshared point.
      for (const p of gaps) {
        if (draw == null && chalk.has(p)) {
          draw = p;
          continue;
        }
        if (
          !take(
            p,
            wild.find((x) => !used.has(x.stone.id)),
          )
        )
          legal = false;
      }
      if (!legal || !flexible.every((p) => take(p, availableStone()))) continue;
      // A free Chalk close can also save an action even with a complete natural draw.
      if (chalk.size && draw == null) {
        const i = pieces.findIndex((item) => chalk.has(item.point) && free.some((pts) => pts.includes(item.point)));
        if (i >= 0) draw = pieces.splice(i, 1)[0].point;
      }
      if (pieces.length > deadline) continue;
      pieces.sort((x, y) => Number(shared.includes(y.point)) - Number(shared.includes(x.point)));
      picks.push({ value, pieces, chalk: draw });
      picks.sort((a, b) => b.value - a.value);
      if (picks.length > 3) picks.pop();
      break;
    }
  }
  return picks;
}

export function spectrumOpening(s: GameState, rand: Random, noise: number) {
  if (s.board.some(Boolean) || suppressionOfState(s).spectrum) return;
  let best: Path | undefined;
  let value = -Infinity;
  for (const plan of plans(s, rand, noise)) {
    const path = assemble(s, plan);
    const end = path.state;
    const hit = end.roundFormationCounts.spectrum > s.roundFormationCounts.spectrum;
    const clear = end.phase === 'shop' || end.phase === 'victory';
    if (!hit && !clear) continue;
    // Protect a clear and favor Spectrum practice. Score and remaining actions
    // decide between partial lines of play when the award alone falls short.
    const score = clear
      ? 1e9 + (hit ? 1e6 : 0) + end.actions * 1000 + end.money
      : end.score + end.actions * (50 + s.round * 35);
    if (score > value) {
      value = score;
      best = path;
    }
    if (clear && hit) break;
  }
  return best;
}

const support: Partial<Record<RelicId, number>> = {
  'threefold-pact': 280,
  'three-principles': 255,
  'the-rosetta-stone': 200,
  'the-chromatic-testament': 206,
  'the-opposition': 169,
  'the-dichroscope': 195,
  'chromatic-bridge': 171,
  'the-conjunction': 161,
  'the-mint': 136,
  'the-abutments': 147,
  'the-palimpsest': 120,
  'the-colorless-crown': 115,
  chalk: 153,
  hourglass: 148,
  colorblind: 0,
  monochrome: 0,
  'twin-crown': 0,
  'alchemists-eye': 172,
  'harmonic-crown': 196,
  'the-keystone': 190,
  'the-junction': 146,
  'the-ninth-bell': 145,
  'the-returning-note': 138,
  'the-grand-census': 149,
  'the-hoarder': 119,
  'the-wild-court': 126,
  'small-fortune': 0,
  'devils-contract': 0,
};
export const spectrumPriority: SpecialistPriorities = (s, m, base) => {
  const shop = s.shop!;
  switch (m[0]) {
    case 'relic':
    case 'bonus': {
      const id = (m[0] === 'relic' ? shop.relics : shop.bonus!)[m[1]].id;
      if (id === 'rainbow') return s.bag.some((x) => isWildStone(x)) ? 0 : 115;
      return support[id] ?? base;
    }
    case 'study': {
      const id = shop.mastery[m[1]].id;
      return id === 'spectrum' ? base * 3.5 : id === 'simple' || id === 'linked' ? base * 0.8 : 0;
    }
    case 'engrave':
      return shop.engravings[m[1]].id === 'prismatic' ? 133 : base;
    case 'cut': {
      const id = shop.stones[m[1]].type;
      if (id === 'crown') return 0;
      if (id === 'prism') return 155;
      if (id === 'lapis' || id === 'obsidian') return 102;
      return base;
    }
  }
  return base;
};
spectrumPriority.balanceColors = true;
