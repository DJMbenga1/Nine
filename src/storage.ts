// Resolve lazily so private-mode browsers can still use the existing error handling.
type GameStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

declare global {
  interface Window {
    ninefoldStorage?: GameStorage;
  }
}

const samples = new Map<string,string>();
export function storage(): GameStorage {
  if (typeof window !== 'undefined' && (import.meta as ImportMeta & {env:{DEV:boolean}}).env.DEV
    && typeof location !== 'undefined' && new URLSearchParams(location.search).get('showcase')) {
    // A playtester can collect slips across trial links in this tab. The prepared
    // punch and Counter demonstrations and all Attempt data stay ephemeral.
    const trial = new URLSearchParams(location.search).get('showcase');
    const demo = trial === 'press' || trial === 'counter';
    const shared = (key:string) => !demo && key === 'ninefold-profile';
    return {
      getItem:key=>shared(key) ? sessionStorage.getItem('ninefold-trial-profile') : samples.get(key) ?? null,
      setItem:(key,value)=>shared(key) ? sessionStorage.setItem('ninefold-trial-profile',value) : samples.set(key,value),
      removeItem:key=>shared(key) ? sessionStorage.removeItem('ninefold-trial-profile') : samples.delete(key),
    };
  }
  return (typeof window !== 'undefined' && window.ninefoldStorage) || localStorage;
}

// Keep existing browser keys. Desktop's default slot survives changes to the playtest number.
export function balanceSlot(current: string, standard: string): string {
  return typeof window !== 'undefined' && window.ninefoldStorage && current === standard ? 'standard' : current;
}

/** What this window last read or wrote under each key. */
const seen = new Map<string, string | null>();

/**
 * Whether a key no longer holds what this window last saw there, or has not been looked at yet. Another tab can
 * write to the same storage, so a store kept in memory asks this before it uses its copy: written back as it was,
 * an old copy would take away what was found in the other tab. The desktop game has one window, and reads a file.
 */
export function changedElsewhere(key: string): boolean {
  if (seen.has(key) && typeof window !== 'undefined' && window.ninefoldStorage) return false;
  let text: string | null;
  // A failed read is not evidence of deletion. Keep the cached copy and retry next time.
  try { text = storage().getItem(key); } catch { return false; }
  if (seen.has(key) && seen.get(key) === text) return false;
  seen.set(key, text);
  return true;
}

/** Write a store that is also kept in memory, or remove it. Throws when storage refuses, as storage does. */
export function keepStored(key: string, text: string | null): void {
  if (text === null) storage().removeItem(key);
  else storage().setItem(key, text);
  seen.set(key, text);
}
