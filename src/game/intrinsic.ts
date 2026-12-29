import { limitInventory } from './inventory';
import { BALANCE, BASE_VALUE, workshopProgress } from './defs';
import { drawOpen, nextInt, nextRng, shuffle } from './rng';
import type { Color, IntrinsicId, Rarity, RelicId, Rng, Stone } from './types';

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

/** Scoring actions a sealed Geode needs before it opens, and the base value it gains then. */
export const GEODE = { cracks: 3, growth: 20, hammered: { cracks: 1, growth: 40 } } as const;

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
    ability: 'Ember scores three times, then leaves the board until the Measure ends. An Eternal repeat adds one score.',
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
    ability: 'Copies a neighbor’s scoring ability and borrows its base value if higher. Looks along its own line, trying the previous stone first. Never copies another Mirror.',
  },
  crown: {
    id: 'crown',
    name: 'Crown',
    rarity: 'rare',
    ability: 'Each mill formed through this Crown scores ×2 if another mill also passes through it. In a Linked Mill, the Crown must be the shared stone.',
  },
  void: {
    id: 'void',
    name: 'Void',
    rarity: 'rare',
    ability: 'Triples its own points if it is the only Void on its line, even in a larger formation. It can glide.',
  },
  eternal: {
    id: 'eternal',
    name: 'Eternal',
    rarity: 'legendary',
    ability: 'Every other stone in any formation this Eternal completes or supports scores again once. Count shared stones once. These repeats cannot start another repeat.',
  },
  phantom: {
    id: 'phantom',
    name: 'Phantom',
    rarity: 'legendary',
    ability: 'When Phantom slides, it leaves a stationary ghost with its color, base value and all its inscriptions. The ghost can form mills and fades at the end of your next action.',
  },
  moonstone: {
    id: 'moonstone',
    name: 'Moonstone',
    rarity: 'rare',
    ability: `Each slide that forms no mill gives every Moonstone on the board a charge, up to ${MOON_CHARGES}. The next mill formed through this Moonstone scores ×2 with one charge or ×4 with two, and uses up all its charges. Older lines spend no charges. Unused charges expire at the end of the Measure.`,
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
    ability: 'When placed or slid to form a mill, Eclipse absorbs its partners in each mill it forms and permanently gains 100% of their combined base value. They leave the board and return to the bag at full value when the Measure ends.',
  },
  geode: {
    id: 'geode',
    name: 'Geode',
    rarity: 'rare',
    ability: `Its nature is hidden. After the action in which it scores in a direct mill for the third time, it opens: it permanently gains +${GEODE.growth} base value and becomes another rare or legendary nature.`,
  },
  chimera: {
    id: 'chimera',
    name: 'Chimera',
    rarity: 'rare',
    ability: 'Each Measure it takes a different nature, with that nature’s ability, until the Measure ends. You learn which when the Measure begins.',
  },
};


export const INTRINSIC_IDS = Object.keys(INTRINSIC_DEFS) as IntrinsicId[];

/** Nature-granting relics accept ordinary colors. Only the Undertome can pass a nature to a prism. */
export function canGainNature(stone: Stone, inherited = false): boolean {
  return intrinsicOf(stone) === 'stone' && (inherited || stone.color !== 'prismatic');
}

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
    { id: 'geode', weight: 1 },
    { id: 'chimera', weight: 1 },
  ],
  legendary: [{ id: 'eternal', weight: 1 }, { id: 'phantom', weight: 1 }, { id: 'eclipse', weight: 1 }],
};

/** Shop stones are naturally prismatic this often, out of 100. */
export const SHOP_PRISMATIC_PERCENT = 5;

/** The natures a Geode can open into, and those a Chimera can take: never one of these two, never a plain Stone. */
export const WONDERS = INTRINSIC_IDS.filter((id) => !['stone', 'geode', 'chimera'].includes(id));
const RARE_WONDERS = WONDERS.filter((id) => ['rare', 'legendary'].includes(INTRINSIC_DEFS[id].rarity));

/** The seed and the stone decide what lies inside, so it is the same however and whenever it is opened. */
export function geodeNature(seed: number, stoneId: string): IntrinsicId {
  return RARE_WONDERS[nextInt(mysteryRng(seed, stoneId, 0x6e0de), RARE_WONDERS.length).value];
}

// The Rod's opening pair belongs to the deal. Choosing a different recipient
// must never change the nature or the matching relic shown before purchase.
export const rodNature = (seed: number) => geodeNature(seed, 'divining-rod');
export const ROD_GIFTS: Partial<Record<IntrinsicId, RelicId>> = {
  crown: 'kings-decree', moonstone: 'the-moon-almanac', mirror: 'looking-glass', void: 'torricellis-tube',
  malachite: 'moneylenders-stone', phantom: 'spirit-lantern', eclipse: 'the-black-drop', eternal: 'the-last-word',
};

/** The stone under a face a Doppelgänger copied, with the growth it earned while it wore it. */
export function unmask(stone: Stone): Stone {
  if (!stone.borrowed) return stone;
  const { original, base } = stone.borrowed;
  return { ...original, baseValue: limitInventory(original.baseValue + (stone.baseValue - base)) };
}

/**
 * What a Chimera is this Measure. It walks a shuffled list of natures, so it never repeats one until it
 * has been them all. The Bestiary leaves only the rare and legendary ones in the list.
 */
export function chimeraNature(seed: number, stoneId: string, round: number, bestiary = false): IntrinsicId {
  const pool = bestiary ? RARE_WONDERS : WONDERS;
  const lap = Math.floor((round - 1) / pool.length);
  const order = (n: number): IntrinsicId[] => {
    const items = shuffle(mysteryRng(seed, stoneId, 0xc417 + n), pool).items;
    // The first of a new lap must not repeat the last of the old one.
    if (n > 0 && items[0] === order(n - 1).at(-1)) items.push(items.shift()!);
    return items;
  };
  return order(lap)[(round - 1) % pool.length];
}

function mysteryRng(seed: number, stoneId: string, salt: number): Rng {
  let hash = seed ^ salt;
  for (const char of stoneId) hash = Math.imul(hash ^ char.charCodeAt(0), 0x01000193);
  // Neighboring ids and seeds differ in a few bits. Step past the first roll before reading one.
  return nextRng({ state: hash >>> 0 }).rng;
}

const ORDINARY: readonly Color[] = ['red', 'blue', 'green'];

export function intrinsicOf(stone: Pick<Stone, 'intrinsic'>): IntrinsicId {
  return stone.intrinsic ?? 'stone';
}

/** A stone's nature by name. A Chimera is named with the nature it has taken for the Measure. */
export function natureName(stone: Pick<Stone, 'intrinsic' | 'chimera'>): string {
  const name = INTRINSIC_DEFS[intrinsicOf(stone)].name;
  return stone.chimera ? `${INTRINSIC_DEFS.chimera.name} (${name})` : name;
}

export function rarityOf(id: IntrinsicId): Rarity {
  return INTRINSIC_DEFS[id].rarity;
}

/** The natures of one rarity that can be dealt: all of them, or those `open` on the ladder. */
export function openNatures(rarity: Rarity, open?: readonly IntrinsicId[]): readonly { id: IntrinsicId; weight: number }[] {
  return open ? TYPE_WEIGHTS[rarity].filter(({ id }) => open.includes(id)) : TYPE_WEIGHTS[rarity];
}

/** Every nature of one rarity, those still locked shut to the draw. */
function natureRows(rarity: Rarity, open?: readonly IntrinsicId[]) {
  return TYPE_WEIGHTS[rarity].map((row) => ({ ...row, open: !open || open.includes(row.id) ? row.weight : 0 }));
}

// Older or restricted pools may have no stone of the rolled rarity. Reuse
// the same roll among open tiers, keeping the color and subsequent draws fixed.
function natureTier<T extends { rarity: Rarity; weight: number }>(rng: Rng, rows: readonly T[], open?: readonly IntrinsicId[]) {
  const first = drawOpen(rng, rows);
  if (!open || openNatures(first.item.rarity, open).length) return first;
  return drawOpen(rng, rows.map(row => ({
    ...row, open: openNatures(row.rarity, open).length ? row.weight : 0,
  })));
}

/** A starting stone's nature, rolled at the rarities of the balance in play (out of 1000 in the default). */
export function rollIntrinsic(rng: Rng, open?: readonly IntrinsicId[]): { rng: Rng; intrinsic: IntrinsicId; rarity: Rarity } {
  if (open?.length === 0) open = ['stone'];
  const rarity = natureTier(rng, BALANCE.startingNatures, open);
  const picked = drawOpen(rarity.rng, natureRows(rarity.item.rarity, open));
  return { rng: picked.rng, rarity: rarity.item.rarity, intrinsic: picked.item.id };
}

export function rollStockStone(rng: Rng, id: string, round = 1, open?: readonly IntrinsicId[]): { rng: Rng; stone: Stone; price: number } {
  if (open?.length === 0) open = ['stone'];
  const rarity = natureTier(rng, stockOfferWeights(round), open);
  const picked = drawOpen(rarity.rng, natureRows(rarity.item.rarity, open));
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

/**
 * The innate ability that fires for this stone.
 * A Mirror copies the preceding stone, or the following one when there is nothing before it to copy.
 * Keep the source so Mirror borrows from the same stone even if both neighbors have abilities.
 */
export function innateAbility(
  stone: Stone,
  previous: Stone | null,
  next: Stone | null = null,
): { ability: IntrinsicId | null; copied: boolean; source?: Stone } {
  const own = intrinsicOf(stone);
  if (own !== 'mirror') return { ability: own === 'stone' ? null : own, copied: false };
  for (const source of [previous, next]) {
    if (!source) continue;
    const ability = intrinsicOf(source);
    if (ability !== 'stone' && ability !== 'mirror') return { ability, copied: true, source };
  }
  return { ability: null, copied: true };
}
