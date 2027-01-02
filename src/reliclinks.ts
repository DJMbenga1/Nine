import { activeBoard, oppositeMill, reflectionBlocked, type BoardGeometry } from './game/board';
import { isOrdinaryColor } from './game/color';
import { formatPoints, toBig } from './game/points';
import { RELIC_DEFS } from './game/defs';
import { DEPTHS } from './game/depths';
import { reflectionPaid } from './game/scoring';
import { activeRelics, closedNow, standingThreads, suppressionOfState, withReflections } from './game/game';
import type { ActionScore, GameState, MillColor } from './game/types';

export interface RelicLink {
  kind: 'thread' | 'opposition' | 'tripod' | 'silver-diptych' | 'dichroscope';
  from: readonly number[];
  to: readonly number[];
  color: MillColor;
  // Inspection shows a geometric relationship. Only a resolved award lights it.
  active?: boolean;
}

type Line = { millId: number; color: MillColor };

export function inspectionLinks(game: GameState, board: BoardGeometry, standing: Line[]): RelicLink[] {
  const relics = activeRelics(game);
  const links: RelicLink[] = [];
  const colors = new Map(standing.map(line => [line.millId, line.color]));
  if (standing.length > 1 && relics.includes('the-invisible-thread')) {
    for (const [a, b] of standingThreads(game, [...colors.keys()])) {
      links.push({ kind: 'thread', from: board.mills[a], to: board.mills[b], color: colors.get(a)! });
    }
  }
  const rules = suppressionOfState(game);
  const opposition = relics.includes('the-opposition') && !rules.retriggers && !rules.once;
  const tripod = relics.includes('the-tripod');
  const diptych = relics.includes('the-silver-diptych')
    && !rules.spectrum && !rules.retriggers && !rules.once;
  const mixed = relics.includes('the-dichroscope');
  if (!opposition && !tripod && !diptych && !mixed) return links;
  const stones = activeBoard(withReflections(game, game.board), [...closedNow(game)]);
  for (const { millId, color } of standing) {
    if (!isOrdinaryColor(color)) continue;
    const other = oppositeMill(board, millId);
    if (other == null) continue;
    const far = colors.get(other);
    if (far && (!isOrdinaryColor(far) || other < millId)) continue;
    const pair = { from: board.mills[millId], to: board.mills[other], color };
    if (opposition && far !== color) links.push({ ...pair, kind: 'opposition' });
    if (reflectionBlocked(board, stones, colors, millId, other)) continue;
    const available = !rules.spectrum && !reflectionPaid(game, millId, other);
    if (mixed && (tripod || available) && far !== color) links.push({ ...pair, kind: 'dichroscope' });
    if (!far || far === color || mixed) {
      if (tripod) links.push({ ...pair, kind: 'tripod' });
      if (diptych && available) links.push({ ...pair, kind: 'silver-diptych' });
    }
  }
  return links;
}

export function awardLinks(score: ActionScore, board: BoardGeometry): RelicLink[] {
  const links: RelicLink[] = [];
  for (const [kind, replays] of [['opposition', score.opposition], ['silver-diptych', score.diptych]] as const) {
    for (const replay of replays ?? []) {
      const source = oppositeMill(board, replay.millId);
      if (source == null || links.some(link => link.kind === kind && link.to === board.mills[replay.millId])) continue;
      const color = score.mills.find(m => m.millId === source)?.color ?? replay.color;
      links.push({ kind, from: board.mills[source], to: board.mills[replay.millId], color, active: true });
    }
  }
  for (const pulse of score.resonance) {
    if (!pulse.thread) continue;
    const source = pulse.path.at(-2);
    if (source == null) continue;
    links.push({ kind: 'thread', from: board.mills[source], to: board.mills[pulse.millId], color: pulse.color, active: true });
  }
  return links;
}

// Keep whole-line multipliers separate from permanent gains and replay awards.
export function relicForecast(score: ActionScore, game: GameState): string[] {
  const notes: string[] = [];
  if (score.ledger) {
    const bonus = score.bonuses.filter(b => b.relic === 'shopkeepers-ledger').reduce((sum, b) => sum + toBig(b.exact), 0n);
    notes.push(bonus ? `Shopkeeper’s Ledger ×9 · +${formatPoints(String(bonus))}` : `Shopkeeper’s Ledger · ${score.ledger.page.length}/9`);
  }
  if (score.firstFigure) notes.push(`The First Figure · +${score.firstFigure.extra} practice`);
  if (score.relics.includes('accord')) {
    // Combine copies on each line, keeping both arms of a Double Mill distinct.
    const amounts = score.mills.map(m => m.flats.reduce((sum, f) =>
      f.relic === 'accord' ? sum + toBig(f.exact ?? f.amount) : sum, 0n)).filter(n => n > 0n);
    if (amounts.length) notes.push(`${RELIC_DEFS.accord.name} ${amounts.map(n => '+' + formatPoints(String(n))).join(' and ')}`);
  }
  for (const id of ['twin-crown', 'the-tripod'] as const) {
    const products = score.mills.map(m => m.multipliers.reduce((n, f) => f.relic === id ? n * BigInt(f.factor) : n, 1n));
    if (products[0] > 1n && products.every(n => n === products[0])) {
      notes.push(`${RELIC_DEFS[id].name} ×${products[0]}${products.length > 1 ? ' per line' : ''}`);
    } else if (id === 'twin-crown' && products.some(n => n > 1n)) {
      const boosted = products.filter(n => n > 1n);
      notes.push(`Twin Crown ×${boosted[0]} on ${boosted.length} Double Mill ${boosted.length === 1 ? 'line' : 'lines'}`);
    }
  }
  if (!game.memory.colorsScored?.red && score.mills.some(m => m.color === 'red') && activeRelics(game).includes('the-red-king')) {
    const name = RELIC_DEFS['the-red-king'].name;
    const gains = score.rubyGains.filter(g => g.label === name);
    if (!gains.length) notes.push(`${name} · used with no gain`);
    else if (gains.length > 1 && gains.every(g => g.amount === gains[0].amount)) {
      notes.push(`${name} · +${gains[0].amount} base value each on ${gains.length} stones`);
    } else notes.push(`${name} · ${gains.map(g => '+' + g.amount).join(' and ')} base value`);
  }
  // These pay on the whole action and have no medal in the rack to be ringed.
  const below: string[] = [DEPTHS.serpent.relic, DEPTHS.flood.relic, DEPTHS.furnace.relic];
  for (const bonus of score.bonuses) if (below.includes(bonus.label)) notes.push(`${bonus.label} · +${formatPoints(bonus.exact ?? bonus.amount)}`);
  return notes;
}
