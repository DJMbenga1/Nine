import { isBoardAvailable } from './game/boards';
import { MEASURES, PAIR_DEVICES, PARTNERS, PARTNER_IDS, choose, pairScore, targetOf, type PairTable, type PartnerId } from './game/correspondence';
import { boardOf } from './game/board';
import { changedElsewhere, keepStored, storage } from './storage';

/** Correspondence as it is kept: the table being played, and the most Measures completed with each partner. */
const KEY = 'ninefold-correspondence-v1';

interface PairBook { table: PairTable | null; best: Partial<Record<PartnerId, number>> }
let book: PairBook | null = null;

function sound(table: PairTable | null): PairTable | null {
  if (!table || table.v !== 1 || !PARTNER_IDS.includes(table.partner) || !isBoardAvailable(table.state?.boardId, true)) return null;
  if (!['play', 'gifts'].includes(table.phase) || !['you', 'them'].includes(table.turn) || !Number.isInteger(table.round) || table.round < 1 || table.round > MEASURES) return null;
  if (table.state.board.length !== boardOf(table.state.boardId).points.length || !PAIR_DEVICES.includes(table.you.instrumentId) || !PAIR_DEVICES.includes(table.them.instrumentId)) return null;
  // A table the rules cannot read is not worth sitting down at.
  void (pairScore(table) < BigInt(targetOf(table.round)));
  choose(table, 'you');
  choose(table, 'them');
  return table;
}

function read(): PairBook {
  if (!changedElsewhere(KEY) && book) return book;
  book = { table: null, best: {} };
  try {
    const saved = JSON.parse(storage().getItem(KEY) ?? 'null');
    if (saved && typeof saved === 'object') {
      for (const id of PARTNER_IDS) {
        const n = saved.best?.[id];
        if (Number.isInteger(n) && n > 0 && n <= MEASURES) book.best[id] = n;
      }
      try { book.table = sound(saved.table ?? null); } catch { book.table = null; }
    }
  } catch { /* Without storage it lasts while the game is open. */ }
  return book;
}

function write(): void {
  try { keepStored(KEY, JSON.stringify(read())); } catch { /* As above. */ }
}

export const pairTable = (): PairTable | null => read().table;
export const pairBest = (id: PartnerId): number => read().best[id] ?? 0;

/** Keep the table as it stands. Returns anyone who has written because of it. */
export function keepTable(table: PairTable | null): PartnerId[] {
  const before = partnersOpen();
  const now = read();
  if (table) {
    const done = table.phase === 'won' ? MEASURES : table.phase === 'gifts' ? table.round : table.round - 1;
    if (done > pairBest(table.partner)) now.best = { ...now.best, [table.partner]: done };
  }
  now.table = table && (table.phase === 'play' || table.phase === 'gifts') ? table : null;
  write();
  return partnersOpen().filter((id) => !before.includes(id));
}

/** Who will sit down with you. The Shopkeeper comes last, once all nine Measures are done with each of the others. */
export const PARTNER_NEEDS: Record<PartnerId, string> = {
  pencil: '',
  geometer: `Complete three Measures with ${PARTNERS.pencil.name}.`,
  alchemist: `Complete six Measures with ${PARTNERS.pencil.name} or ${PARTNERS.geometer.name}.`,
  keeper: '',
};
export function partnersOpen(): PartnerId[] {
  const { pencil = 0, geometer = 0, alchemist = 0 } = read().best;
  return PARTNER_IDS.filter((id) => id === 'pencil'
    || (id === 'geometer' && pencil >= 3)
    || (id === 'alchemist' && Math.max(pencil, geometer) >= 6)
    || (id === 'keeper' && Math.min(pencil, geometer, alchemist) >= MEASURES));
}

/** For tests: read storage again. */
export function resetPairBook(): void {
  book = null;
}
