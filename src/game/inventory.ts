import type { ActionScore, MoneyGain, Stone } from './types';

// Inventory values are stored as whole JSON numbers. Scores use separate exact arithmetic.
export const INVENTORY_LIMIT = Number.MAX_SAFE_INTEGER;

export function limitInventory(value: number): number {
  return Math.min(value, INVENTORY_LIMIT);
}

// Even a unit value fills the inventory after 53 doublings. Bound the
// exponent so a large Treasury stack cannot produce Infinity (or 0 × Infinity).
export function inventoryPower(factor: 2 | 3, copies: number): number {
  return factor ** Math.min(53, copies);
}

// Record only the income that fits, in payment order, so the preview, receipt and
// income-based relics all read the same amount. Only change newly created entries.
export function limitIncome(balance: number, gains: MoneyGain[]): void {
  let room = Math.max(0, INVENTORY_LIMIT - balance);
  for (const gain of gains) {
    gain.amount = Math.min(room, gain.amount);
    room -= gain.amount;
  }
}

export function limitGrowth(score: ActionScore, stones: readonly Stone[]): void {
  const { rubyGains, infusionGains, orchardGains, forge, aftermath } = score;
  const groups = [forge, rubyGains, orchardGains, infusionGains, aftermath.amber, aftermath.jasper, aftermath.crucible];
  if (!groups.some(group => group?.length)) return;
  const room = new Map(stones.map(stone => [stone.id, Math.max(0, INVENTORY_LIMIT - stone.baseValue)]));
  // A Forge donor makes room for growth on this same action.
  for (const group of groups) {
    if (!group) continue;
    for (const gain of group) {
      const left = room.get(gain.stoneId) ?? INVENTORY_LIMIT;
      gain.amount = Math.min(left, gain.amount);
      room.set(gain.stoneId, left - gain.amount);
    }
  }
}
