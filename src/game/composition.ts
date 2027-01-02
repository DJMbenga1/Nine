import { boardOf } from './board';
import { BOARD_IDS, HIDDEN_BOARD_IDS } from './boards';
import { FORMATION_DEFS, FORMATION_IDS, STONE_DEFS } from './defs';
import { POINT_MARKS, playOut, type Play, type PointMark, type Setting, type Step } from './disputes';
import { INSTRUMENT_DEFS } from './instruments';
import { INTRINSIC_DEFS } from './intrinsic';
import type { BoardId, EngravingId, FormationId, InstrumentId, IntrinsicId, RelicId, StoneType } from './types';

/**
 * A composition: a position set out by a practitioner, with something to do in it and a proof that it can be
 * done. The Nine Fires are kept in the same form. One is written as a short code, which holds the proof as
 * well, so that a problem nobody can solve is never put on anybody's desk.
 */

/** What has to happen before the actions run out. */
export interface Goal {
  points?: number;
  /** Each has to be scored; the same name twice asks for two actions that score it. */
  names?: readonly FormationId[];
}

export interface Composition {
  name: string;
  by: string;
  note: string;
  set: Setting;
  goal: Goal;
  proof: Play[];
}

export const total = (steps: readonly Step[]): bigint => steps.reduce((sum, step) => sum + step.points, 0n);

/** The names asked for that have not been scored yet. */
export function missing(goal: Goal, steps: readonly Step[]): FormationId[] {
  const left = [...goal.names ?? []];
  for (const step of steps) for (const name of step.names) {
    const at = left.indexOf(name);
    if (at >= 0) left.splice(at, 1);
  }
  return left;
}

export const met = (goal: Goal, steps: readonly Step[]): boolean =>
  steps.length > 0 && !missing(goal, steps).length && total(steps) >= BigInt(goal.points ?? 0);

export function goalWords({ points, names = [] }: Goal): string {
  const counts = FORMATION_IDS.flatMap((id) => {
    const n = names.filter((name) => name === id).length;
    return n ? [`${n > 1 ? `${['', '', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'][n] ?? n} ${FORMATION_DEFS[id].name}s` : `${/^[AEIOU]/.test(FORMATION_DEFS[id].name) ? 'an' : 'a'} ${FORMATION_DEFS[id].name}`}`] : [];
  });
  const all = [...counts, ...(points ? [`at least ${points.toLocaleString('en-US')} points`] : [])];
  if (names.length === FORMATION_IDS.length && counts.length === FORMATION_IDS.length) return `Score every one of the nine formations${points ? `, and at least ${points.toLocaleString('en-US')} points` : ''}.`;
  return `Score ${all.length > 1 ? `${all.slice(0, -1).join(', ')} and ${all[all.length - 1]}` : all[0] ?? 'nothing yet'}.`;
}

/* ───────────── what may be set out ───────────── */

/** Relics that work by themselves on a table with no purse, no discards and no keys. */
export const TABLE_RELICS = ([
  'ouroboros', 'twin-crown', 'architects-seal', 'opening-move', 'traveler', 'brotherhood', 'empty-throne', 'alchemists-eye', 'amplifier', 'isolation',
  'the-hermit', 'first-principles', 'the-grand-design', 'the-rosetta-stone', 'the-second-draft', 'the-conjunction', 'the-philosophers-stone',
  'the-opposition', 'three-principles', 'the-changeling', 'the-keystone', 'the-tripod', 'the-menagerie', 'the-prodigy', 'ancient-foundation',
  'the-junction', 'the-long-road', 'harmonic-crown', 'trinity', 'the-wild-court', 'the-pendulum', 'outer-watch', 'spindle', 'night-shift', 'steady-hand',
  'low-tide', 'backstage', 'architect', 'the-ashen-coin', 'the-worn-sandal', 'the-invisible-thread', 'the-empty-seat', 'the-crooked-rule',
  'the-turnstile', 'the-silver-diptych', 'the-dichroscope', 'the-peacocks-tail', 'solomons-circle', 'the-golden-chain', 'the-plumb-line',
  'the-twin-cupels', 'the-plain-habit', 'funeral-urn',
  'the-riverbed', 'the-journeyman', 'the-masons-oath', 'the-first-stone',
] as const) satisfies readonly RelicId[];

export const BOARDS_ALL: readonly BoardId[] = [...BOARD_IDS, ...HIDDEN_BOARD_IDS];
/** The Prism is left out: nobody can see which stone it will take. */
export const DEVICES = (Object.keys(INSTRUMENT_DEFS) as InstrumentId[]).filter((id) => id !== 'prism');
/** Engravings that ask for nothing: no second point to choose, no money and no hand to refill. */
export const ENGRAVINGS = ([
  'empowered', 'royal', 'prismatic', 'infusion', 'momentum', 'foundation', 'discovery', 'conductor', 'amplifying-seal', 'echo', 'convergence',
  'reservoir', 'lens', 'chromatic-seal', 'keystone', 'palimpsest', 'crucible', 'crossroads', 'bell', 'looking-glass', 'orchard',
] as const) satisfies readonly EngravingId[];
export const NATURES = (['stone', 'ember', 'trickster', 'mirror', 'crown', 'void', 'eternal', 'phantom', 'moonstone', 'eclipse'] as const) satisfies readonly IntrinsicId[];
export const INSCRIPTIONS = (['ordinary', 'mercury', 'prism', 'amethyst', 'quartz', 'opal', 'hematite', 'unstable', 'lapis'] as const) satisfies readonly StoneType[];
export const COLORS = ['red', 'blue', 'green', 'prismatic'] as const;
/** More plays than actions, because The Automaton and some relics give actions back. */
export const LIMITS = { hand: 9, actions: 12, plays: 40, relics: 5, base: 99, points: 9_999_999, name: 40, by: 30, note: 160, names: 12, strip: 3 } as const;

export interface StoneParts { color: typeof COLORS[number]; nature: typeof NATURES[number]; cut: typeof INSCRIPTIONS[number]; base: number }

const natureWord = (id: IntrinsicId) => INTRINSIC_DEFS[id].name.toLowerCase();
const cutWord = (id: StoneType) => STONE_DEFS[id].name.toLowerCase();

/** A stone as a setting writes it. */
export const writeStone = ({ color, nature, cut, base }: StoneParts): string =>
  [color, ...(nature === 'stone' ? [] : [natureWord(nature)]), ...(cut === 'ordinary' ? [] : [cutWord(cut)]), ...(base === 10 ? [] : [String(base)])].join(' ');

export function readStone(words: string): StoneParts {
  const all = words.split(' ');
  return {
    color: COLORS.find((id) => all.includes(id)) ?? 'blue',
    nature: NATURES.find((id) => id !== 'stone' && all.includes(natureWord(id))) ?? 'stone',
    cut: INSCRIPTIONS.find((id) => id !== 'ordinary' && all.includes(cutWord(id))) ?? 'ordinary',
    base: Number(all.find((word) => /^\d+$/.test(word)) ?? 10),
  };
}

/** The composition can be done, by its own proof. */
export function proved({ set, goal, proof }: Pick<Composition, 'set' | 'goal' | 'proof'>): boolean {
  if (!goal.points && !goal.names?.length) return false;
  try {
    const line = playOut(set, proof);
    return !!line && met(goal, line.steps);
  } catch { return false; }
}

/* ───────────── as a code ───────────── */

/**
 * A code is `NINE-` and a run of letters: a version, the setting, the goal, the proof, the words, and a
 * check. Things are written by a short mark made from their name, so a code is still good after lists grow.
 */
const HEAD = 'NINE-';
const VERSION = 1;

function mark(id: string): number {
  let h = 0x811c;
  for (const c of id) h = Math.imul(h ^ c.charCodeAt(0), 0x0193) & 0xffff;
  return h;
}

function check(bytes: readonly number[]): number {
  let a = 1;
  let b = 0;
  for (const byte of bytes) { a = (a + byte) % 65521; b = (b + a) % 65521; }
  return (a ^ (b << 1)) & 0xffff;
}

export function encode({ name, by, note, set, goal, proof }: Composition): string {
  const out: number[] = [VERSION];
  const id = (value: string) => { const m = mark(value); out.push(m >> 8, m & 255); };
  const whole = (value: number) => { let n = value; while (n > 127) { out.push((n & 127) | 128); n = Math.floor(n / 128); } out.push(n); };
  const text = (value: string) => { const bytes = [...new TextEncoder().encode(value)]; whole(bytes.length); out.push(...bytes); };
  const stone = (words: string) => {
    const { color, nature, cut, base } = readStone(words);
    out.push(COLORS.indexOf(color) | (nature === 'stone' ? 0 : 4) | (cut === 'ordinary' ? 0 : 8) | (base === 10 ? 0 : 16));
    if (nature !== 'stone') id(nature);
    if (cut !== 'ordinary') id(cut);
    if (base !== 10) out.push(base);
  };
  const points = <T>(record: Readonly<Record<number, T>> | undefined, write: (value: T) => void) => {
    const all = Object.entries(record ?? {});
    out.push(all.length);
    for (const [at, value] of all) { out.push(Number(at)); write(value as T); }
  };
  id(set.board ?? 'classic');
  id(set.device ?? 'scribe');
  out.push(set.actions);
  points(set.at, stone);
  points(set.engravings, id);
  points(set.marks, (value) => out.push(POINT_MARKS.indexOf(value)));
  out.push(set.hand?.length ?? 0);
  set.hand?.forEach(stone);
  out.push(set.strip?.length ?? 0);
  set.strip?.forEach((words) => { const [at, color] = words.split(' '); out.push(Number(at), COLORS.indexOf(color as typeof COLORS[number])); });
  out.push(set.relics?.length ?? 0);
  set.relics?.forEach(id);
  whole(goal.points ?? 0);
  out.push(goal.names?.length ?? 0);
  goal.names?.forEach((value) => out.push(FORMATION_IDS.indexOf(value)));
  out.push(proof.length);
  for (const play of proof) out.push('place' in play ? 128 | play.place : play.from, play.to);
  text(name); text(by); text(note);
  const sum = check(out);
  out.push(sum >> 8, sum & 255);
  return HEAD + btoa(String.fromCharCode(...out)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export const tidy = (words: string, limit: number): string => [...words.replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]+/g, ' ').replace(/\s+/g, ' ').trim()].slice(0, limit).join('').trim();

/**
 * Read a code. Null unless every part of it is allowed and its own proof does what it asks. Scoring has been
 * mended since some codes were sealed, so points that the proof no longer reaches are lowered to what it pays.
 */
export function decode(code: string): Composition | null {
  const body = code.replace(/\s+/g, '').match(/^NINE-([\w-]{12,4000})$/i)?.[1];
  if (!body) return null;
  try {
    const bytes = [...atob(body.replace(/-/g, '+').replace(/_/g, '/'))].map((c) => c.charCodeAt(0));
    const sum = bytes.splice(-2);
    if (check(bytes) !== (sum[0] << 8 | sum[1])) return null;
    let i = 0;
    const byte = (limit = 255) => { const value = bytes[i++]; if (value === undefined || value > limit) throw new Error('short'); return value; };
    const id = <T extends string>(all: readonly T[]): T => { const m = byte() << 8 | byte(); const found = all.find((one) => mark(one) === m); if (!found) throw new Error('unknown'); return found; };
    const whole = () => { let n = 0; for (let k = 0; k < 5; k++) { const b = byte(); n += (b & 127) * 128 ** k; if (b < 128) return n; } throw new Error('long'); };
    const text = (limit: number) => { const n = whole(); const part = bytes.slice(i, i += n); if (part.length !== n) throw new Error('short'); return tidy(new TextDecoder().decode(new Uint8Array(part)), limit); };
    const pick = <T>(all: readonly T[]) => all[byte(all.length - 1)];
    const many = <T>(limit: number, read: () => T) => Array.from({ length: byte(limit) }, read);
    const stone = () => {
      const bits = byte(31);
      return writeStone({ color: COLORS[bits & 3], nature: bits & 4 ? id(NATURES) : 'stone', cut: bits & 8 ? id(INSCRIPTIONS) : 'ordinary', base: bits & 16 ? Math.max(1, byte(LIMITS.base)) : 10 });
    };
    if (byte() !== VERSION) return null;
    const board = id(BOARDS_ALL);
    const last = boardOf(board).points.length - 1;
    const points = <T>(read: () => T): Record<number, T> => Object.fromEntries(many(last + 1, () => [byte(last), read()]));
    const device = id(DEVICES);
    const actions = byte(LIMITS.actions);
    const at = points(stone);
    const engravings = points(() => id(ENGRAVINGS));
    const marks = points(() => pick(POINT_MARKS) as PointMark);
    const hand = many(LIMITS.hand, stone);
    const strip = many(LIMITS.strip, () => `${byte(last)} ${pick(COLORS)}`);
    const relics = [...new Set(many(LIMITS.relics, () => id(TABLE_RELICS)))];
    const worth = whole();
    const names = many(LIMITS.names, () => pick(FORMATION_IDS));
    const proof = many(LIMITS.plays, (): Play => { const from = byte(); const to = byte(last); return from & 128 ? { place: from & 127, to } : { from, to }; });
    const words = { name: tidy(text(LIMITS.name), LIMITS.name) || 'Untitled', by: text(LIMITS.by), note: text(LIMITS.note) };
    if (i !== bytes.length || actions < 1 || worth > LIMITS.points) return null;
    const composition: Composition = {
      ...words,
      set: { board, device, actions, at, hand, strip, relics, engravings, ...(Object.keys(marks).length ? { marks } : {}) },
      goal: { ...(worth ? { points: worth } : {}), ...(names.length ? { names } : {}) },
      proof,
    };
    if (proved(composition)) return composition;
    const pays = Number(total(playOut(composition.set, proof)?.steps ?? []));
    const lowered: Composition = { ...composition, goal: { ...composition.goal, points: Math.min(worth, pays) } };
    return proved(lowered) ? lowered : null;
  } catch { return null; }
}
