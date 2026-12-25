import { isWildStone } from '../../../src/game/color';
import { enhancementsOf } from '../../../src/game/defs';
import type { GameState, Stone, RelicId, EngravingId, StoneType } from '../../../src/game/types';
import { colors, home, Path, worth, type Random } from './play';
import type { PairedRole } from './paired';
import type { Move } from './replay';

// Heuristic priorities for building around shared points. These only rank candidate
// purchases. Prices, prerequisites, effects and all scoring come from the game.
// prettier-ignore
const relics: Partial<Record<RelicId, number>> = {
  'the-turnstile': 22, 'the-abutments': 39, 'the-memory-glass': 32, 'the-silver-diptych': 34,
  'twin-crown': 210, 'empty-throne': 158, 'devils-contract': 170, 'small-fortune': 90,
  'the-rosetta-stone': 94, 'the-menagerie': 99, 'the-ninth-bell': 74, gambler: 80,
  'master-mason': 45, 'opening-move': 88, 'glass-house': 102, 'kings-decree': 92,
  'the-second-draft': 20, 'the-tripod': 24, 'the-undertow': 32, 'the-blue-hour': 78,
  'the-merchant-king': 49, 'alchemists-eye': 44, 'the-wild-court': 68, 'the-colorless-crown': 49,
  'royal-blood': 43, 'last-rites': 44, 'the-last-word': 41, 'crownless-fortune': 40,
  'first-figure': 33, 'master-engraver': 36, 'the-accompanist': 54, 'the-bargain': 45,
  'shopkeepers-favor': 34, satchel: 36, 'the-wax-seal': 35, 'the-retort': 42, 'pocket-watch': 29,
  'the-silver-purse': 42, 'common-man': 40, 'the-wastebasket': 21, 'rain-check': 35,
  'the-dividend': 54, 'the-junction': 26, 'the-pendulum': 28, 'the-prodigy': 42, 'redoubled': 35,
  'the-lapidary': 23, 'blue-moon': 28, 'philosophers-cabinet': 100, 'the-pelican': 58,
  'the-red-king': 22, 'the-golden-bough': 26, 'the-collector': 20, 'merchants-coin': 20,
  'monochrome': 38, colorblind: 46, 'the-limners-brush': 41, 'the-inverted-world': 30,
  ouroboros: 109, offering: 55, hourglass: 64, perpetuity: 22, 'architect': 40, smuggler: 32,
  'communion': 36, 'multiplication': 39, 'chalk': 21, 'ransom': 35, 'the-hermit': 32, 'the-unremarkable':28,
  'crossroads':45, 'mortar': 25, 'low-tide': 39, 'the-unplayed':28, 'spindle':48,
  'the-tallow-candle':22, 'the-overflowing-chalice':26, 'the-unadorned':28, 'the-copper-nail':24,
  'the-worn-sandal':15,'unwound-watch':24,'night-shift':24, 'tollbook':20, 'courier':19,
};
// prettier-ignore
const engravings: Partial<Record<EngravingId,number>> = {
  palimpsest: 96, momentum: 80, empowered: 54, reservoir: 56, infusion: 70, royal: 74, echo: 44,
  prismatic: 49, anchor: 47, pyre: 49, gilded: 45, orchard: 28, reversal: 23,
};
// prettier-ignore
const cuts: Partial<Record<StoneType,number>> = {
  lapis: 50, obsidian: 80, crown: 98, prism: 58, amber: 45, ruby: 50, quartz: 63, chalcedony: 34,
  unstable: 18, jasper: 30, golden: 28, emerald: 27, opal: 23, mercury: 27,
};

// Every specialist uses the same Double Mill ban, including during simulated purchases.
export interface SpecialistPriorities {
  (state: GameState, move: Move, base: number): number;
  balanceColors?: boolean;
}
function buys(s: GameState, rand: Random, noise: number, rate?: SpecialistPriorities) {
  const shop = s.shop!;
  const bag = s.bag;
  const candidates: { move: Move; utility: number }[] = [];
  function add(move: Move, utility: number) {
    if (rate) utility = rate(s, move, utility);
    if (utility > 0) candidates.push({ move, utility: utility * (1 + noise * (rand() - 0.5)) });
  }
  const affinity = (x: Stone) => worth(x) + (enhancementsOf(x).includes('prism') ? 24 : 0);
  const rating = (color: string) =>
    bag.filter((x) => x.color === color).reduce((a, x) => a + 65 + Math.min(300, affinity(x)), 0);
  // Spectrum needs three ordinary anchors. Offer dyes and wild cuts on a
  // surplus color, never the last stone that can give a line its color.
  const count = (c: string) => bag.filter((x) => x.color === c && !isWildStone(x)).length;
  const byCount = rate?.balanceColors ? colors.slice().sort((a, b) => count(a) - count(b)) : undefined;
  const color = byCount?.[0] ?? colors.slice().sort((a, b) => rating(b) - rating(a))[0];
  const match = (x: Stone) => x.color === color || x.color === 'prismatic' || enhancementsOf(x).includes('prism');
  const suited = bag.filter(match).sort((a, b) => affinity(b) - affinity(a));
  const excess = bag
    .filter((x) => (byCount ? x.color === byCount[2] && !isWildStone(x) && count(x.color) > 1 : !match(x)))
    .sort((a, b) => affinity(a) - affinity(b));
  const star = suited[0] ?? bag[0];
  const late = s.round === 8;
  const omen = s.challenge.upcoming?.omens[0];
  const site = home(s);
  for (const kind of ['relic', 'bonus'] as const) {
    (kind === 'relic' ? shop.relics : (shop.bonus ?? [])).forEach(({ sold, id }, i) => {
      if (sold || (late && omen === 'hollow')) return;
      let u = relics[id] ?? 0;
      if (id === 'small-fortune' && bag.length > 10 + 9 - s.round) u = 0;
      if (id === 'devils-contract' && bag.length > 9 + 9 - s.round) u = 0;
      if (id === 'the-wild-court' || id === 'alchemists-eye') {
        if (
          !s.relics.includes('colorblind') &&
          !suited.some((x) => x.color === 'prismatic' || enhancementsOf(x).includes('prism'))
        )
          u *= 0.25;
      }
      if (id === 'architect' && site.points.filter((p) => s.engravings[p].length).length >= 2) u = 130;
      if (id === 'monochrome' && suited.length >= 8) u = 95;
      add([kind, i], u);
    });
  }
  shop.mastery.forEach(({ sold, id, type }, i) => {
    if (!sold && (rate || id === 'double'))
      add(['study', i], type === 'breakthrough' ? 122 : type === 'advanced' ? 105 : 51);
  });
  shop.engravings.forEach(({ sold, id }, i) => {
    if (sold || (late && omen === 'unwritten')) return;
    const p =
      id === 'momentum'
        ? site.pivot
        : site.shared.slice().sort((a, b) => s.engravings[a].length - s.engravings[b].length)[0];
    add(['engrave', i, p], engravings[id] ?? 0);
  });
  shop.stock.forEach(({ sold, stone }, i) => {
    if (sold) return;
    const u = {
      crown: 108,
      moonstone: 64,
      gold: 13,
      ruby: 33,
      mirror: 22,
      eternal: 43,
      stone: 5,
      ember: 0,
      malachite: 7,
      phantom: 3,
      void: 16,
      trickster: 3,
      eclipse: 0,
      geode: 30,
      chimera: 20,
    }[stone.intrinsic ?? 'stone'];
    if (byCount) {
      if (isWildStone(stone)) add(['stock', i], 135);
      else if (count(stone.color) < 3) add(['stock', i], u + 70 * (3 - count(stone.color)));
      else if (u >= 64) add(['stock', i], u * 0.5);
    } else if (match(stone)) add(['stock', i], u + (suited.length < 5 ? 17 : 0));
    else if (u >= 64) add(['stock', i], u * 0.32);
  });
  shop.stones.forEach(({ sold, type }, i) => {
    if (sold || (late && omen === 'alchemists-folly')) return;
    if (byCount && type === 'prism' && !excess.length) return;
    const target = type === 'prism' && excess.length ? excess.at(-1)! : star;
    add(['cut', i, target.id], type === 'unstable' && late ? 120 : (cuts[type] ?? 0));
  });
  shop.services.forEach(({ sold, id }, i) => {
    if (sold) return;
    const x = excess[0];
    if (byCount) {
      if (id === 'dye' && x && count(x.color) > count(color) + 1)
        add(['service', i, x.id, color], count(color) === 0 ? 220 : 110);
      if (id === 'replicate' && suited.length && count(color) < 3) add(['service', i, star.id, null], 90);
      if (id === 'cull' && x && count(x.color) > 3 && bag.length > 10) add(['service', i, x.id, null], 43);
      if (id === 'polish') add(['service', i, star.id, null], late ? 42 : 17);
      return;
    }
    if (id === 'cull' && x)
      add(
        ['service', i, x.id, null],
        s.relics.includes('devils-contract') || s.relics.includes('offering') || s.relics.includes('ransom')
          ? 110
          : s.relics.includes('small-fortune') && bag.length > 10
            ? 77
            : x.intrinsic === 'ember'
              ? 28
              : 22,
      );
    if (id === 'replicate') add(['service', i, star.id, null], Math.min(125, 18 + worth(star) * 0.32));
    if (id === 'polish') add(['service', i, star.id, null], late ? 42 : 17);
    if (id === 'dye' && x)
      add(['service', i, excess.at(-1)!.id, color], Math.min(134, 28 + worth(excess.at(-1)!) * 0.44));
  });
  return candidates;
}

/** Peek down the real seeded restock sequence, including every fee. Re-evaluate after a purchase. */
export function shop(
  s: GameState,
  rand: Random,
  noise: number,
  rate?: SpecialistPriorities,
  thrift = false,
  banned?: PairedRole,
) {
  const path = new Path(s, !!rate, banned);
  if (!thrift && noise && rand() < 0.32) {
    const n = Math.floor(rand() * 3) + 1;
    for (let j = 0; j < n; j++) if (!path.take(['restock'])) break;
  }
  for (let i = 0; i < 10; i++) {
    let best: Path | undefined;
    let rating = 0;
    const look = new Path(path.state, !!rate, banned);
    const threshold = s.round === 8 ? 0 : 11 + rand() * noise * 28;
    const restockPenalty = (thrift ? 14 : 4.8) + noise * (rand() - 0.5) * 9;
    for (let j = 0; j <= 4; j++) {
      for (const candidate of buys(look.state, rand, noise, rate)) {
        const cost = path.state.money - look.state.money;
        const net = candidate.utility - cost * restockPenalty - threshold;
        if (net <= rating) continue;
        const pick = new Path(look.state, !!rate, banned);
        if (!pick.take(candidate.move)) continue;
        rating = net;
        best = new Path(path.state, !!rate, banned);
        best.append(look);
        best.append(pick);
      }
      if (!look.take(['restock'])) break;
    }
    if (!best) break;
    path.append(best);
  }
  if (!thrift && rand() < noise * 0.7) path.take(['restock']);
  path.take(['leave']);
  return path;
}
