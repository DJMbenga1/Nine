// Resolve lazily so private-mode browsers can still use the existing error handling.
type GameStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

declare global {
  interface Window {
    ninefoldStorage?: GameStorage;
  }
}

export function storage(): GameStorage {
  return (typeof window !== 'undefined' && window.ninefoldStorage) || localStorage;
}

// Keep existing browser keys. Desktop's default slot survives changes to the playtest number.
export function balanceSlot(current: string, standard: string): string {
  return typeof window !== 'undefined' && window.ninefoldStorage && current === standard ? 'standard' : current;
}
