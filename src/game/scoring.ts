import { MILLS, NEIGHBORS, completeMillIds, winningColor } from './board';
import { MOVEMENT_BONUS, hasRelic } from './defs';
import type {
  ActionScore,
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
}

/**
 * Score every mill that became complete on this action.
 * Both mills of a double use the stone values already on the board.
 * Callers apply ruby upgrades and money after the totals are final.
 * Opening Move is a flat +30 on the action, added after mill multipliers.
 */
export function evaluateTransition(query: ScoreQuery): ActionScore {
  const formed = completeMillIds(query.board);
  const previous = new Set(query.previousCompleted);
  const fresh = formed.filter((id) => !previous.has(id));
  const double = fresh.length >= 2;
  const already = new Set(query.scoredLines);
  const occupied = query.board.reduce((count, stone) => count + (stone ? 1 : 0), 0);
  const relics = new Set<RelicId>();
  const money: MoneyGain[] = [];
  const rubyMap = new Map<string, number>();

  const mills: MillBreakdown[] = fresh.map((millId) => {
    const line = MILLS[millId];
    const stones = line.map((position) => query.board[position]) as Stone[];
    const color = winningColor(stones);
    if (!color) throw new Error(`Mill ${millId} was marked complete without a winning color.`);
    const reformed = already.has(millId);
    const parts = stones.map((stone, index) =>
      stonePart(stone, line[index], query, double, reformed),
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
      if (part.type === 'golden') {
        money.push({ source: 'Golden', amount: 1, stoneId: part.stoneId });
      }
      if (part.type === 'ruby') {
        rubyMap.set(part.stoneId, (rubyMap.get(part.stoneId) ?? 0) + 2);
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

  return {
    mills,
    openingMove,
    points: mills.reduce((sum, mill) => sum + mill.total, 0) + openingMove,
    money,
    rubyGains,
    relics: [...relics],
    double,
  };
}

function stonePart(
  stone: Stone,
  position: number,
  query: ScoreQuery,
  double: boolean,
  reformed: boolean,
): StonePart {
  let amount = stone.baseValue;
  const notes: string[] = [`Base ${stone.baseValue}`];

  if (stone.type === 'mercury' && query.action === 'move' && query.movedStoneId === stone.id) {
    amount += 40;
    notes.push('Moved +40');
  }

  if (stone.type === 'emerald') {
    const vacant = NEIGHBORS[position].filter((neighbor) => query.board[neighbor] == null).length;
    if (vacant > 0) {
      amount += 5 * vacant;
      notes.push(`Open sides +${5 * vacant}`);
    }
  }

  if (stone.type === 'sapphire' && !reformed) {
    amount += 15;
    notes.push('New line +15');
  }

  if (stone.type === 'crown' && double) {
    amount *= 2;
    notes.push('Crown ×2');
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
  if (query.action === 'move') {
    flats.push({ label: 'Movement', amount: MOVEMENT_BONUS });
  }
  if (hasRelic(query.relics, 'master-mason')) {
    flats.push({ label: 'Master Mason', amount: 15, relic: 'master-mason' });
  }
  if (hasRelic(query.relics, 'traveler') && query.action === 'move') {
    flats.push({ label: 'Traveler', amount: 15, relic: 'traveler' });
  }
  if (hasRelic(query.relics, 'alchemists-eye') && stones.some((stone) => stone.type === 'prism')) {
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
  const kinds = new Set(stones.map((stone) => stone.type));
  if (kinds.size === 1 && hasRelic(query.relics, 'brotherhood')) {
    multipliers.push({ label: 'Brotherhood', factor: 2, relic: 'brotherhood' });
  }
  if (kinds.size === 3 && hasRelic(query.relics, 'communion')) {
    multipliers.push({ label: 'Communion', factor: 2, relic: 'communion' });
  }
  if (occupied <= 5 && hasRelic(query.relics, 'empty-throne')) {
    multipliers.push({ label: 'Empty Throne', factor: 3, relic: 'empty-throne' });
  }
  return multipliers;
}
