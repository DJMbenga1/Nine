import { storage } from './storage';

export const KEY = 'ninefold-profile';
const latest = 'ninefold-recovery-latest';
const previous = 'ninefold-recovery-previous';

type FileData = Record<string, unknown>;

/** Accept partial older profiles and retain unknown fields from newer builds.
 * Never turn broken JSON or a field of the wrong type into a missing profile. */
function decode(text: string): FileData | null {
  let data: FileData;
  try { data = JSON.parse(text); } catch { return null; }
  if (!data || typeof data !== 'object' || Array.isArray(data)) return null;
  if ('version' in data && (!Number.isSafeInteger(data.version) || Number(data.version) < 1)) return null;
  const lists = ['deeds', 'finds', 'rooms', 'unseen', 'secrets'];
  if (!('marks' in data) && !lists.some(k => k in data)) return null;
  for (const key of lists) {
    const list = data[key];
    if (key in data && (!Array.isArray(list) || !list.every(id => typeof id === 'string'))) return null;
  }
  if ('marks' in data) {
    const marks = data.marks;
    if (!marks || typeof marks !== 'object' || Array.isArray(marks) ||
        !Object.values(marks).every(n => Number.isSafeInteger(n) && n >= 0)) return null;
  }
  return data;
}

export function readProfileFile(): FileData {
  const store = storage();
  const text = store.getItem(KEY);
  if (text === null && store.getItem(latest) === null && store.getItem(previous) === null) return {};
  const data = text === null ? null : decode(text);
  if (!data) throw Error('Profile needs recovery');
  return data;
}

/** The primary is authoritative. A quota error on a secondary copy must not
 * make a successful save look like a failed one, or prevent future writes. */
function remember(text: string): void {
  try {
    const store = storage();
    const last = store.getItem(latest);
    if (last === text) return;
    if (last !== null && decode(last)) store.setItem(previous, last);
    store.setItem(latest, text);
  } catch { /* Leave the last working copy in place. */ }
}

export function writeProfileFile(data: FileData): void {
  const store = storage();
  const text = JSON.stringify(data);
  const current = store.getItem(KEY);
  if (!decode(text)) throw Error('Invalid profile update');
  if (current === null && (store.getItem(latest) !== null || store.getItem(previous) !== null)) {
    throw Error('Profile needs recovery');
  }
  if (current !== null) {
    if (!decode(current)) throw Error('Profile needs recovery');
    remember(current);
  }
  store.setItem(KEY, text);
  remember(text);
}

export interface Recovery {
  reason: 'damaged' | 'missing' | 'unavailable';
  copies: { label: string; restore: () => void }[];
  fresh?: () => void;
}

/** The decision applies to the exact bytes seen when the prompt opened. */
export function profileRecovery(): Recovery | null {
  try {
    const store = storage();
    const original = store.getItem(KEY);
    if (original !== null && decode(original)) {
      remember(original);
      return null;
    }
    const copies = [store.getItem(latest), store.getItem(previous)];
    if (original === null && copies.every(copy => copy === null)) return null;
    const replace = (text: string) => {
      if (store.getItem(KEY) !== original || store.getItem(latest) !== copies[0] || store.getItem(previous) !== copies[1]) {
        throw Error('Profile changed');
      }
      if (original !== null) {
        const archive = 'ninefold-recovery-damaged-' + Date.now();
        if (store.getItem(archive) !== null) throw Error('Archive exists');
        store.setItem(archive, original);
        if (store.getItem(archive) !== original) throw Error('Copy failed');
      }
      store.setItem(KEY, text);
      remember(text);
    };
    return {
      reason: original === null ? 'missing' : 'damaged',
      copies: copies.flatMap((text, i) => {
        const data = text && decode(text);
        if (!text || !data || copies.indexOf(text) !== i) return [];
        const count = Array.isArray(data.finds) ? data.finds.length : 0;
        return [{ label: (i ? 'Previous' : 'Latest') + ' · ' + count + (count === 1 ? ' find' : ' finds'), restore: () => replace(text) }];
      }),
      fresh: () => replace(JSON.stringify({ version: 3, deeds: [], finds: [], unseen: [], rooms: [], marks: {} })),
    };
  } catch {
    // A temporarily inaccessible folder must never offer a destructive reset.
    return { reason: 'unavailable', copies: [] };
  }
}
