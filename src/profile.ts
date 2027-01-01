/**
 * One file for everything a player keeps between Attempts: the deeds and finds that open
 * the ladder (src/game/unlocks.ts), the Degree marks and the Workshop's rooms.
 *
 * Progress only ever grows, so two copies are always merged by keeping the better of each. That covers
 * a second tab, a synced save and the two files this one replaces, which are still read but no longer
 * written.
 */
import { earnedIds, tellSteam } from './achievements';
import { readProfileFile, writeProfileFile } from './profileRecovery';
import { storage } from './storage';
import { BOARD_IDS, HIDDEN_BOARD_IDS } from './game/boards';
import { HIDDEN_INSTRUMENT_IDS, INSTRUMENT_IDS } from './game/instruments';
import { validDegree } from './game/degrees';
import { ASKED, DEEDS, FINDS, FINDS_PER_ATTEMPT, type Asked, type Deed, type FindKey, type Opened, deedsIn, findsIn, openedBy } from './game/unlocks';
import type { BoardId, GameState, InstrumentId } from './game/types';
import type { Book } from './keeperBook';

export type Marks = Partial<Record<`${BoardId}/${InstrumentId}`, number>>;

/** A Workshop room not yet announced. */
export type RoomKey = `room:${string}`;
type Unseen = Deed | FindKey | RoomKey;

export interface Profile {
  deeds: Deed[];
  /** Relics, inscriptions and engravings found. Absent in a file from before they were. */
  finds?: FindKey[];
  /** Deeds, finds and rooms not shown yet. */
  unseen: Unseen[];
  marks: Marks;
  rooms: string[];
  /** What has been found of the smaller secrets (src/secrets.ts). */
  secrets?: string[];
}

const VERSION = 3;
export { KEY } from './profileRecovery';
// Marks are kept for every pairing, the hidden ones included.
const BOARDS = [...BOARD_IDS, ...HIDDEN_BOARD_IDS];
const DEVICES = [...INSTRUMENT_IDS, ...HIDDEN_INSTRUMENT_IDS];
const OLD_DEGREES = 'ninefold-degrees-v1';
const OLD_ROOMS = 'ninefold-workshops';

/** Storage that cannot be read throws. Only the optional legacy files use this tolerant reader. */
function parsed(key: string): unknown {
  const raw = storage().getItem(key);
  try { return JSON.parse(raw ?? 'null'); } catch { return null; }
}

const strings = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((id): id is string => typeof id === 'string') : [];
const findKeys = FINDS.map(find => find.key);
function knownKeys<T extends string>(keys: readonly T[], value: unknown): T[] {
  const saved = new Set(strings(value));
  return keys.filter(key => saved.has(key));
}
const findsOf = (value: unknown) => knownKeys(findKeys, value);
const deedsOf = (value: unknown) => knownKeys(DEEDS, value);
const isRoom = (id: string): id is RoomKey => id.startsWith('room:');
export const roomKey = (room: string): RoomKey => `room:${room}`;
const union = <T>(a: readonly T[], b: readonly T[]): T[] => [...new Set([...a, ...b])];

function mergeMarks(into: Marks, from: unknown): void {
  for (const board of BOARDS) for (const device of DEVICES) {
    const pair = `${board}/${device}` as const;
    const best = (from as Marks | null)?.[pair];
    if (validDegree(best)) into[pair] = Math.max(best, into[pair] ?? 0);
  }
}

type Raw = Partial<Record<keyof Profile, unknown>> & { version?: unknown };

function read(): { profile: Profile; raw: Raw } {
  const saved: Raw = readProfileFile();
  const marks: Marks = {};
  mergeMarks(marks, saved.marks);
  mergeMarks(marks, parsed(OLD_DEGREES));
  return {
    raw: saved,
    profile: {
      deeds: deedsOf(saved.deeds),
      ...(Array.isArray(saved.finds) ? { finds: findsOf(saved.finds) } : {}),
      unseen: [...deedsOf(saved.unseen), ...findsOf(saved.unseen), ...strings(saved.unseen).filter(isRoom)],
      marks,
      rooms: union(strings(saved.rooms), strings(parsed(OLD_ROOMS))),
      ...(strings(saved.secrets).length ? { secrets: strings(saved.secrets) } : {}),
    },
  };
}

export function loadProfile(): Profile {
  try { return read().profile; } catch { return { deeds: [], unseen: [], marks: {}, rooms: [] }; }
}

/**
 * What goes in the file: the progress this version knows, laid over whatever else was there. An app can open
 * an older copy of the game after a newer one (desktop/update.cjs), and must neither drop what the newer one
 * kept nor refuse to save, or the same things would be unlocked again at every visit.
 */
function keeping(raw: Raw, next: Profile): Raw {
  const list = (key: 'deeds' | 'finds' | 'rooms' | 'secrets') => {
    const all = union(strings(raw[key]), next[key] ?? []);
    return raw[key] || next[key] ? { [key]: all } : {};
  };
  const known = new Set<string>([...DEEDS, ...FINDS.map(find => find.key)]);
  return {
    ...raw,
    version: Math.max(VERSION, typeof raw.version === 'number' ? raw.version : 0),
    ...list('deeds'), ...list('finds'), ...list('rooms'), ...list('secrets'),
    unseen: union(strings(raw.unseen).filter(id => !known.has(id) && !isRoom(id)), next.unseen),
    marks: { ...(raw.marks as Marks | undefined), ...next.marks },
  };
}

/** Everything a file holds that is announced, by the ids `unseen` uses. */
const held = (profile: Profile) => new Set<string>([...profile.deeds, ...(profile.finds ?? []), ...profile.rooms.map(roomKey)]);

/** What storage has refused since it last took a write. The next write takes it along. */
let refused: { add: Partial<Profile>; seen: readonly Unseen[] } | null = null;

function together(a: Partial<Profile>, b: Partial<Profile>): Partial<Profile> {
  const marks: Marks = {};
  mergeMarks(marks, a.marks);
  mergeMarks(marks, b.marks);
  const list = (key: 'deeds' | 'finds' | 'unseen' | 'rooms' | 'secrets') =>
    a[key] || b[key] ? { [key]: union<string>(a[key] ?? [], b[key] ?? []) } : {};
  return { marks, ...list('deeds'), ...list('finds'), ...list('unseen'), ...list('rooms'), ...list('secrets') };
}

/**
 * Merge progress into the file. `seen` clears the unlocks already shown, and anything the file already holds
 * is not new, whoever says so.
 */
export function saveProfile(add: Partial<Profile>, seen: readonly Unseen[] = []): boolean {
  if (refused) {
    add = together(refused.add, add);
    seen = union(refused.seen, seen);
  }
  try {
    const { profile, raw } = read();
    mergeMarks(profile.marks, add.marks);
    const had = held(profile);
    const next: Profile = {
      deeds: union(profile.deeds, add.deeds ?? []),
      ...(profile.finds || add.finds ? { finds: union(profile.finds ?? [], add.finds ?? []) } : {}),
      unseen: union(profile.unseen, (add.unseen ?? []).filter(id => !had.has(id))).filter(id => !seen.includes(id)),
      marks: profile.marks,
      rooms: union(profile.rooms, add.rooms ?? []),
      ...(profile.secrets || add.secrets ? { secrets: union(profile.secrets ?? [], add.secrets ?? []) } : {}),
    };
    writeProfileFile(keeping(raw, next));
    refused = null;
    tellSteam(earnedIds(next));
    return true;
  } catch {
    refused = { add, seen };
    return false;
  }
}

/**
 * Try again what storage refused, which may be all there is to say, with no other write to come. Not in answer to
 * another tab's write: that tab may be about to write once more, over a file it has not seen change.
 */
export function retryProfile(): void {
  if (refused) saveProfile({});
}

/** What the Degree marks prove. A win at a Degree covers the ones below it. */
function deedsFromMarks(marks: Marks): Deed[] {
  const won = Object.entries(marks) as [keyof Marks, number][];
  const best = Math.max(-1, ...won.map(([, degree]) => degree));
  const devices = (least: number) => new Set(won.filter(([, degree]) => degree >= least).map(([pair]) => pair.split('/')[1])).size;
  return DEEDS.filter(id => {
    const asked: Partial<Record<Deed, Asked>> = ASKED;
    const { degree, devices: count } = asked[id] ?? {};
    if (count) return devices(degree ?? 0) >= count;
    if (degree !== undefined) return best >= degree;
    return best >= 0 && (id === 'measure-6' || id === 'ninth');
  });
}

/** Credit for what a player had already done before the ladder existed. */
export function deedsBefore(profile: Pick<Profile, 'marks' | 'rooms'>, book: Pick<Book, 'wins' | 'marks'>): Deed[] {
  const has = (room: string) => profile.rooms.includes(room);
  const won = book.wins > 0 || has('seance') || has('grimoire');
  return union<Deed>(deedsFromMarks(profile.marks), [
    ...(won || has('automaton') || book.marks.some(mark => mark.round > ASKED['measure-6'].measure) ? ['measure-6' as const] : []),
    ...(won ? ['ninth' as const] : []),
  ]);
}

/** A player's place on the ladder. It holds for the visit even if storage refuses it. */
export interface Ladder {
  /** Off in the complete edition: progress is still recorded, but nothing is locked. */
  on: boolean;
  deeds: Set<Deed>;
  finds: Set<FindKey>;
  /** What has not been shown yet. Rooms wait here off the ladder too. */
  unseen: Set<Unseen>;
}

/** Steam and desktop builds are on the ladder. The web version is complete, unless asked (`?ladder`). */
export function ladderOn(search: string): boolean {
  return (typeof window !== 'undefined' && !!window.ninefoldStorage) || new URLSearchParams(search).has('ladder');
}

export function loadLadder(on: boolean, book: Pick<Book, 'wins' | 'losses' | 'marks'>): Ladder {
  let profile: Profile;
  try { profile = read().profile; } catch {
    // Never enqueue an empty migration when storage is unavailable.
    return { on, deeds: new Set(), finds: new Set(), unseen: new Set() };
  }
  const deeds = union(profile.deeds, deedsBefore(profile, book));
  // Attempts from before there was anything to find are credited with a full share each, the easiest first.
  const finds = profile.finds ?? FINDS.filter(find => find.feat !== 'name').slice(0, FINDS_PER_ATTEMPT * (book.wins + book.losses)).map(find => find.key);
  if (deeds.length > profile.deeds.length || !profile.finds) saveProfile({ deeds, finds });
  return { on, deeds: new Set(deeds), finds: new Set(finds), unseen: new Set(on ? profile.unseen : profile.unseen.filter(isRoom)) };
}

/**
 * Take up what the file has gained since it was read, from another tab or window. What was shown there is not
 * shown again here.
 */
export function syncLadder(ladder: Ladder): void {
  let saved: Profile;
  // Unreadable for now: what is held in memory still stands.
  try { saved = read().profile; } catch { return; }
  for (const id of saved.deeds) ladder.deeds.add(id);
  for (const id of saved.finds ?? []) ladder.finds.add(id);
  const had = held(saved);
  for (const id of [...ladder.unseen]) if (had.has(id) && !saved.unseen.includes(id)) ladder.unseen.delete(id);
}

/** Write the whole ladder, so that a write that failed is made good by the next. */
function keepLadder(ladder: Ladder, seen: readonly Unseen[] = []): void {
  saveProfile({ deeds: [...ladder.deeds], finds: [...ladder.finds], unseen: [...ladder.unseen] }, seen);
}

/** Record the deeds an Attempt has just done. Returns true if any of them is new. */
export function noteDeeds(ladder: Ladder, game: GameState, marks: Marks): boolean {
  const done = union(deedsIn(game), deedsFromMarks(marks));
  const news = () => done.filter(id => !ladder.deeds.has(id));
  if (!news().length) return false;
  syncLadder(ladder);
  const fresh = news();
  if (!fresh.length) return false;
  for (const id of fresh) ladder.deeds.add(id);
  if (ladder.on) for (const id of fresh) ladder.unseen.add(id);
  keepLadder(ladder);
  return true;
}

/** Record what an Attempt that has ended finds, less the `already` it has had. Returns how many are new. */
export function noteFinds(ladder: Ladder, game: GameState, already = 0): number {
  if (game.phase !== 'victory' && game.phase !== 'defeat') return 0;
  const news = () => findsIn(game, ladder.finds, FINDS_PER_ATTEMPT - already);
  if (!news().length) return 0;
  syncLadder(ladder);
  const fresh = news();
  if (!fresh.length) return 0;
  for (const id of fresh) ladder.finds.add(id);
  if (ladder.on) for (const id of fresh) ladder.unseen.add(id);
  keepLadder(ladder);
  return fresh.length;
}

/** Open one ware for a secret found outside an Attempt. */
export function giveFind(ladder: Ladder, id: FindKey): void {
  if (!ladder.finds.has(id)) syncLadder(ladder);
  if (ladder.finds.has(id)) return;
  ladder.finds.add(id);
  if (ladder.on) ladder.unseen.add(id);
  keepLadder(ladder);
}

/** Put the rooms an Attempt from before this list had still to announce on it. The file has them as earned already. */
export function oweRooms(ladder: Ladder, rooms: readonly string[]): void {
  for (const room of rooms) ladder.unseen.add(roomKey(room));
  try {
    const { profile, raw } = read();
    const unseen = union(profile.unseen, rooms.map(roomKey));
    writeProfileFile(keeping(raw, { ...profile, unseen }));
  } catch { /* They stay with this window. */ }
}

/** All the medals laid out together take one write, including the mark that they were seen. */
export function markSeen(ladder: Ladder, ...ids: Unseen[]): void {
  const shown = ids.filter(id => ladder.unseen.delete(id));
  if (shown.length) keepLadder(ladder, shown);
}

/** What is open, or undefined when everything is. */
export function opened(ladder: Ladder): Opened | undefined {
  return ladder.on ? openedBy(ladder.deeds, ladder.finds) : undefined;
}
