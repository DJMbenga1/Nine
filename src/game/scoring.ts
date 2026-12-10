import { MILLS, NEIGHBORS, completeMillIds, winningColor } from './board';
import { hasEnhancement, hasRelic, stoneSignature } from './defs';
import type {
  ActionScore,
  EngravingHit,
  EngravingId,
  FlatBonus,
  MillBreakdown,
  MoneyGain,
  Multiplier,
  RelicId,
  RubyGain,
  Stone,
  StonePart,
} from './types';

export interface ScoreQuery {
  board: readonly (Stone | null)[];
  previousCompleted: readonly number[];
  scoredLines: readonly number[];
  relics: readonly RelicId[];
  millUpgrade: number;
  firstMillScored: boolean;
  action: 'place' | 'move';
  movedStoneId: string | null;
  placedStoneId?: string | null;
  engravings?: readonly (readonly EngravingId[])[];
}

/**
 * Score every mill that became complete on this action.
 * Both mills of a double use the stone values already on the board.
 * Callers apply ruby upgrades and money after the totals are final.
 * Opening Move is a flat +30 on the action, added after mill multipliers.
 */
export function evaluateTransition(query: ScoreQuery): ActionScore {
  const formed = completeMillIds(query.board, query.engravings);
  const previous = new Set(query.previousCompleted);
  const fresh = formed.filter((id) => !previous.has(id));
  const double = fresh.length >= 2;
  const already = new Set(query.scoredLines);
  const occupied = query.board.reduce((count, stone) => count + (stone ? 1 : 0), 0);
  const relics = new Set<RelicId>();
  const money: MoneyGain[] = [];
  const rubyMap = new Map<string, number>();
  const infusionMap = new Map<string, number>();

  const mills: MillBreakdown[] = fresh.map((millId) => {
    const line = MILLS[millId];
    const stones = line.map((position) => query.board[position]) as Stone[];
    const wilds = line.map((position) => marksAt(query, position).includes('prismatic'));
    const color = winningColor(stones, wilds);
    if (!color) throw new Error(`Mill ${millId} was marked complete without a winning color.`);
    const reformed = already.has(millId);
    const hits: EngravingHit[] = [];
    const parts = stones.map((stone, index) =>
      stonePart(stone, line[index], query, double, reformed, hits),
    );
    const flats = flatBonuses(query, stones);
    const multipliers = multiplierList(query, stones, occupied, double, reformed);
    for (const flat of flats) {
      if (flat.relic) relics.add(flat.relic);
    }
    for (const mult of multipliers) relics.add(mult.relic);

    const stoneSum = parts.reduce((sum, part) => sum + part.amount, 0);
    const flatSum = flats.reduce((sum, flat) => sum + flat.amount, 0);
    const factor = multipliers.reduce((product, mult) => product * mult.factor, 1);
    const raw = stoneSum + flatSum;
    const total = Math.floor(raw * factor);

    for (const part of parts) {
      const stone = stones.find((entry) => entry.id === part.stoneId);
      if (stone && hasEnhancement(stone, 'golden')) {
        money.push({ source: 'Golden', amount: 1, stoneId: part.stoneId, position: part.position });
      }
      if (stone && hasEnhancement(stone, 'ruby')) {
        rubyMap.set(part.stoneId, (rubyMap.get(part.stoneId) ?? 0) + 2);
      }
      if (marksAt(query, part.position).includes('gilded')) {
        money.push({ source: 'Gilded', amount: 1, stoneId: part.stoneId, position: part.position });
      }
      if (marksAt(query, part.position).includes('infusion')) {
        infusionMap.set(part.stoneId, (infusionMap.get(part.stoneId) ?? 0) + 2);
      }
    }
    if (hasRelic(query.relics, 'merchants-coin') && !reformed) {
      relics.add('merchants-coin');
      money.push({ source: "Merchant's Coin", amount: 1, relic: 'merchants-coin' });
    }

    return {
      millId,
      color,
      parts,
      flats,
      multipliers,
      factor,
      hits,
      raw,
      total,
      reformed,
    };
  });

  let openingMove = 0;
  if (mills.length > 0 && !query.firstMillScored && hasRelic(query.relics, 'opening-move')) {
    openingMove = 30;
    relics.add('opening-move');
  }

  const rubyGains: RubyGain[] = [...rubyMap.entries()].map(([stoneId, amount]) => ({
    stoneId,
    amount,
  }));
  const infusionGains: RubyGain[] = [...infusionMap.entries()].map(([stoneId, amount]) => ({
    stoneId,
    amount,
  }));

  return {
    mills,
    openingMove,
    points: mills.reduce((sum, mill) => sum + mill.total, 0) + openingMove,
    money,
    rubyGains,
    infusionGains,
    relics: [...relics],
    double,
  };
}

function marksAt(query: ScoreQuery, position: number): readonly EngravingId[] {
  return query.engravings?.[position] ?? [];
}

function stonePart(
  stone: Stone,
  position: number,
  query: ScoreQuery,
  double: boolean,
  reformed: boolean,
  hits: EngravingHit[],
): StonePart {
  let amount = stone.baseValue;
  const notes: string[] = [`Base ${stone.baseValue}`];
  const marks = marksAt(query, position);
  const movedHere = query.action === 'move' && query.movedStoneId === stone.id;
  const placedHere = query.action === 'place' && query.placedStoneId === stone.id;

  if (hasEnhancement(stone, 'mercury') && movedHere) {
    amount += 30;
    notes.push('Moved +30');
  }

  if (hasEnhancement(stone, 'emerald')) {
    const vacant = NEIGHBORS[position].filter((neighbor) => query.board[neighbor] == null).length;
    if (vacant > 0) {
      amount += 5 * vacant;
      notes.push(`Open sides +${5 * vacant}`);
    }
  }

  if (hasEnhancement(stone, 'sapphire') && !reformed) {
    amount += 15;
    notes.push('New line +15');
  }

  if (marks.includes('empowered')) {
    amount += 20;
    notes.push('Empowered +20');
    hits.push({ position, id: 'empowered' });
  }
  if (marks.includes('momentum') && movedHere) {
    amount += 30;
    notes.push('Momentum +30');
    hits.push({ position, id: 'momentum' });
  }
  if (marks.includes('foundation') && placedHere) {
    amount += 40;
    notes.push('Foundation +40');
    hits.push({ position, id: 'foundation' });
  }
  if (marks.includes('discovery') && !reformed) {
    amount += 30;
    notes.push('Discovery +30');
    hits.push({ position, id: 'discovery' });
  }
  if (marks.includes('gilded')) hits.push({ position, id: 'gilded' });
  if (marks.includes('infusion')) hits.push({ position, id: 'infusion' });
  if (marks.includes('prismatic') && !hasEnhancement(stone, 'prism')) {
    hits.push({ position, id: 'prismatic' });
  }

  if (hasEnhancement(stone, 'crown') && double) {
    amount *= 2;
    notes.push('Crown ×2');
  }
  if (marks.includes('royal')) {
    amount *= 2;
    notes.push('Royal ×2');
    hits.push({ position, id: 'royal' });
  }

  return {
    stoneId: stone.id,
    position,
    type: stone.type,
    color: stone.color,
    amount,
    notes,
  };
}

function flatBonuses(query: ScoreQuery, stones: Stone[]): FlatBonus[] {
  const flats: FlatBonus[] = [];
  if (query.millUpgrade > 0) {
    flats.push({ label: 'Mill cut', amount: query.millUpgrade });
  }
  if (hasRelic(query.relics, 'master-mason')) {
    flats.push({ label: 'Master Mason', amount: 15, relic: 'master-mason' });
  }
  if (hasRelic(query.relics, 'traveler') && query.action === 'move') {
    flats.push({ label: 'Traveler', amount: 15, relic: 'traveler' });
  }
  if (hasRelic(query.relics, 'alchemists-eye') && stones.some((stone) => hasEnhancement(stone, 'prism'))) {
    flats.push({ label: "Alchemist's Eye", amount: 20, relic: 'alchemists-eye' });
  }
  if (hasRelic(query.relics, 'architects-seal') && query.scoredLines.length > 0) {
    flats.push({
      label: "Architect's Seal",
      amount: 10 * query.scoredLines.length,
      relic: 'architects-seal',
    });
  }
  return flats;
}

function multiplierList(
  query: ScoreQuery,
  stones: Stone[],
  occupied: number,
  double: boolean,
  reformed: boolean,
): Multiplier[] {
  const multipliers: Multiplier[] = [];
  if (reformed && hasRelic(query.relics, 'ouroboros')) {
    multipliers.push({ label: 'Ouroboros', factor: 2, relic: 'ouroboros' });
  }
  if (double && hasRelic(query.relics, 'twin-crown')) {
    multipliers.push({ label: 'Twin Crown', factor: 3, relic: 'twin-crown' });
  }
  const kinds = new Set(stones.map((stone) => stoneSignature(stone)));
  if (kinds.size === 1 && hasRelic(query.relics, 'brotherhood')) {
    multipliers.push({ label: 'Brotherhood', factor: 2, relic: 'brotherhood' });
  }
  if (kinds.size === 3 && hasRelic(query.relics, 'communion')) {
    multipliers.push({ label: 'Communion', factor: 2, relic: 'communion' });
  }
  if (occupied <= 5 && hasRelic(query.relics, 'empty-throne')) {
    multipliers.push({ label: 'Empty Throne', factor: 2, relic: 'empty-throne' });
  }
  return multipliers;
}
