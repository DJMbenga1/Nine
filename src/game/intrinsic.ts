import { BALANCE, BASE_VALUE, workshopProgress } from './defs';
import { nextInt, nextRng } from './rng';
import type { Color, IntrinsicId, Rarity, Rng, Stone } from './types';

export interface IntrinsicDef {
  id: IntrinsicId;
  name: string;
  rarity: Rarity;
  ability: string;
}

/** The most charges a Moonstone gathers. One scores its next direct mill ×2, two score it ×4. */
export const MOON_CHARGES = 2;

/** What a Moonstone's charges multiply its next direct mill by. */
export function moonFactor(charges: number): number {
  return charges >= 2 ? 4 : charges === 1 ? 2 : 1;
}

export const MALACHITE_PRICE = 5;
export const PEARL_GROWTH = 10;

export const INTRINSIC_DEFS: Record<IntrinsicId, IntrinsicDef> = {
  stone: {
    id: 'stone',
    name: 'Stone',
    rarity: 'common',
    ability: 'No ability. It scores its base value.',
  },
  gold: {
    id: 'gold',
    name: 'Gold',
    rarity: 'uncommon',
    ability: 'Earn $3 when it is placed from your hand to form a mill, and $1 whenever else it scores. Resonance earns nothing from it.',
  },
  // The code calls it ruby; the practitioner knows it as the Pearl, which grows a layer at a time.
  ruby: {
    id: 'ruby',
    name: 'Pearl',
    rarity: 'uncommon',
    ability: `Permanently gains +${PEARL_GROWTH} base value each time it scores. Growth applies after the action.`,
  },
  ember: {
    id: 'ember',
    name: 'Ember',
    rarity: 'uncommon',
    ability: 'When it scores, it scores three times. Then it burns out: it leaves the board until the Measure ends.',
  },
  trickster: {
    id: 'trickster',
    name: 'Trickster',
    rarity: 'uncommon',
    ability: 'For 1 action, it can swap places with a neighboring stone that is free to move. The swap can form mills with either stone.',
  },
  mirror: {
    id: 'mirror',
    name: 'Mirror',
    rarity: 'rare',
    ability: 'When it scores in a mill, it uses the ability of the stone before it in that mill, or of the stone after it when the one before is missing, a plain Stone or a Mirror. A line reads left to right, top to bottom, and from the outside in, and a crooked line from one end round its corner to the other. It borrows the ability for scoring only: never base value, color or inscriptions, and it never glides, swaps or leaves a ghost.',
  },
  crown: {
    id: 'crown',
    name: 'Crown',
    rarity: 'rare',
    ability: 'A mill formed through a Crown scores ×2 when the Crown is in two standing mills at once.',
  },
  void: {
    id: 'void',
    name: 'Void',
    rarity: 'rare',
    ability: 'Triples its own points when it is the only Void in its mill. It can glide.',
  },
  eternal: {
    id: 'eternal',
    name: 'Eternal',
    rarity: 'legendary',
    ability: 'When it scores in a direct mill, every other stone in that mill scores again, once. Those extra scorings make no stone score again.',
  },
  phantom: {
    id: 'phantom',
    name: 'Phantom',
    rarity: 'legendary',
    ability: 'When it slides, it leaves a ghost on the point it left, with its color and base value, until the end of your next action. The ghost can form mills, cannot move, and has no inscriptions.',
  },
  moonstone: {
    id: 'moonstone',
    name: 'Moonstone',
    rarity: 'rare',
    ability: `Each slide that forms no mill gives every Moonstone on the board a charge, up to ${MOON_CHARGES}. The next direct mill through a Moonstone scores ×2 with one charge or ×4 with two, and uses up all its charges. Charges last until the Measure ends.`,
  },
  malachite: {
    id: 'malachite',
    name: 'Malachite',
    rarity: 'rare',
    ability: `Once each Measure, when this stone scores, you may spend $${MALACHITE_PRICE} to permanently double its base value. The Moneylender’s Stone lowers the price to $3.`,
  },
  eclipse: {
    id: 'eclipse',
    name: 'Eclipse',
    rarity: 'legendary',
    ability: 'When it is placed or slid to form a direct mill, it absorbs the other two stones of that mill and gains three quarters of their combined base value, rounded down. They leave the board until the Measure ends.',
  },
};


export const INTRINSIC_IDS = Object.keys(INTRINSIC_DEFS) as IntrinsicId[];

export const SHOP_RARITY_WEIGHTS: readonly { rarity: Rarity; weight: number; price: number }[] = [
  { rarity: 'common', weight: 45, price: 3 },
  { rarity: 'uncommon', weight: 35, price: 5 },
  { rarity: 'rare', weight: 17, price: 8 },
  { rarity: 'legendary', weight: 3, price: 12 },
];

// As with relics, shift 15 percentage points from common to rare and legendary by IX.
const NINTH_STOCK_WEIGHTS: Record<Rarity, number> = { common: 30, uncommon: 35, rare: 27, legendary: 8 };

export function stockOfferWeights(round: number) {
  const progress = workshopProgress(round);
  return SHOP_RARITY_WEIGHTS.map(row => ({
    ...row,
    weight: row.weight + (NINTH_STOCK_WEIGHTS[row.rarity] - row.weight) * progress,
  }));
}

/** Weights are relative inside one rarity. */
export const TYPE_WEIGHTS: Record<Rarity, readonly { id: IntrinsicId; weight: number }[]> = {
  common: [
    { id: 'stone', weight: 1 },
  ],
  uncommon: [
    { id: 'gold', weight: 1 },
    { id: 'ruby', weight: 1 },
    { id: 'ember', weight: 1 },
    { id: 'trickster', weight: 1 },
  ],
  rare: [
    { id: 'mirror', weight: 1 },
    { id: 'crown', weight: 1 },
    { id: 'void', weight: 1 },
    { id: 'moonstone', weight: 1 },
    { id: 'malachite', weight: 1 },
  ],
  legendary: [{ id: 'eternal', weight: 1 }, { id: 'phantom', weight: 1 }, { id: 'eclipse', weight: 1 }],
};

/** Shop stones are naturally prismatic this often, out of 100. */
export const SHOP_PRISMATIC_PERCENT = 5;

const ORDINARY: readonly Color[] = ['red', 'blue', 'green'];

export function intrinsicOf(stone: Pick<Stone, 'intrinsic'>): IntrinsicId {
  return stone.intrinsic ?? 'stone';
}

export function rarityOf(id: IntrinsicId): Rarity {
  return INTRINSIC_DEFS[id].rarity;
}

/** A starting stone's nature, rolled at the rarities of the balance in play (out of 1000 in the default). */
export function rollIntrinsic(rng: Rng): { rng: Rng; intrinsic: IntrinsicId; rarity: Rarity } {
  const rarity = weighted(rng, BALANCE.startingNatures);
  const picked = weighted(rarity.rng, TYPE_WEIGHTS[rarity.item.rarity]);
  return { rng: picked.rng, rarity: rarity.item.rarity, intrinsic: picked.item.id };
}

export function rollStockStone(rng: Rng, id: string, round = 1): { rng: Rng; stone: Stone; price: number } {
  const rarity = weighted(rng, stockOfferWeights(round));
  // Advance past the retired affinity roll so the next hand (including the First Lesson) keeps its seed.
  const picked = weighted(nextRng(rarity.rng).rng, TYPE_WEIGHTS[rarity.item.rarity]);
  const color = rollShopColor(picked.rng);
  return {
    rng: color.rng,
    price: rarity.item.price,
    stone: {
      id,
      color: color.color,
      intrinsic: picked.item.id,
      rarity: rarity.item.rarity,
      type: 'ordinary',
      baseValue: BASE_VALUE,
    },
  };
}

function rollShopColor(rng: Rng): { rng: Rng; color: Color } {
  const band = nextInt(rng, 100);
  if (band.value < SHOP_PRISMATIC_PERCENT) return { rng: band.rng, color: 'prismatic' };
  const color = nextInt(band.rng, ORDINARY.length);
  return { rng: color.rng, color: ORDINARY[color.value] };
}

function weighted<T extends { weight: number }>(rng: Rng, rows: readonly T[]): { rng: Rng; item: T } {
  const total = rows.reduce((sum, row) => sum + row.weight, 0);
  const drawn = nextRng(rng);
  let cursor = 0;
  for (const row of rows) {
    cursor += row.weight;
    if (drawn.value * total < cursor) return { rng: drawn.rng, item: row };
  }
  return { rng: drawn.rng, item: rows[rows.length - 1] };
}

/**
 * The order Mirror reads. Horizontal lines run left to right.
 * Vertical lines run top to bottom. Diagonals run from the outside inward.
 * A crooked line runs from one end round its corner to the other.
 */
export function readingOrder(mill: readonly number[], points: readonly { x: number; y: number }[]): number[] {
  const placed = mill.map((pos) => ({ pos, x: points[pos].x, y: points[pos].y }));
  const ys = placed.map((point) => point.y);
  const xs = placed.map((point) => point.x);
  const horizontal = Math.max(...ys) - Math.min(...ys) < 0.5;
  const vertical = Math.max(...xs) - Math.min(...xs) < 0.5;
  if (horizontal) placed.sort((a, b) => a.x - b.x || a.y - b.y);
  else if (vertical) placed.sort((a, b) => a.y - b.y || a.x - b.x);
  else {
    placed.sort((a, b) => {
      const da = (a.x - 50) ** 2 + (a.y - 50) ** 2;
      const db = (b.x - 50) ** 2 + (b.y - 50) ** 2;
      return db - da || a.y - b.y || a.x - b.x;
    });
  }
  const order = placed.map((point) => point.pos);
  // A line's middle point is written second; on a crooked line that is its corner. It stays between
  // the two ends, so the stones read before and after each other are the ones beside each other.
  if (mill.length !== 3 || order[1] === mill[1]) return order;
  const ends = order.filter((pos) => pos !== mill[1]);
  return [ends[0], mill[1], ends[1]];
}

function copyable(stone: Stone | null): IntrinsicId | null {
  if (!stone) return null;
  const innate = intrinsicOf(stone);
  if (innate === 'stone' || innate === 'mirror') return null;
  return innate;
}

/**
 * The innate ability that fires for this stone.
 * A Mirror copies the preceding stone, or the following one when there is nothing before it to copy.
 * It never copies another Mirror or walks further than that one step. (Hall of Mirrors lends it the
 * copied stone's inscriptions too: see `borrowed` in scoring.)
 */
export function innateAbility(
  stone: Stone,
  previous: Stone | null,
  next: Stone | null = null,
  hall = false,
): { ability: IntrinsicId | null; copied: boolean } {
  const own = intrinsicOf(stone);
  if (own !== 'mirror') return { ability: own === 'stone' ? null : own, copied: false };
  // A Mirror copies the stone before it, or the one after it when there is nothing before to copy.
  void hall;
  const ahead = copyable(previous);
  if (ahead) return { ability: ahead, copied: true };
  const behind = copyable(next);
  if (behind) return { ability: behind, copied: true };
  return { ability: null, copied: true };
}
