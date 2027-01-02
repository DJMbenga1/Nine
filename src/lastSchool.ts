import { tellMystery } from './achievements';
import { automatonFinds } from './automaton';
import { skyFinds } from './constellation';
import { copyFinds } from './copyists';
import { bellFinds } from './fourthBell';
import { FIRES } from './game/fires';
import { decode, encode, met, type Composition } from './game/composition';
import { playOut, playStep, reach, type Play, type Step } from './game/disputes';
import type { Color, GameState } from './game/types';
import { practitionerFinds } from './practitioner';
import { changedElsewhere, keepStored, storage } from './storage';
import { tenthFinds } from './tenthInk';

/**
 * The Last School, the seventh and last of the Great Mysteries. The tablet at the bottom of the locked
 * drawer is held by six pins. Each of the six mysteries draws one. The door cut into it opens on what a
 * student wrote in blue pencil in the first lesson of all: try moving the middle stone back.
 */

const KEY = 'ninefold-last-school-v1';

/** The six pins, in the order they hold the tablet. */
export const PINS = ['bell', 'copyists', 'constellation', 'automaton', 'practitioner', 'ink'] as const;
export type Pin = typeof PINS[number];

export function pinsDrawn(): Pin[] {
  const drawn: Record<Pin, boolean> = {
    bell: bellFinds().open, copyists: copyFinds().bound, constellation: skyFinds().solved && skyFinds().opened,
    automaton: automatonFinds().opened, practitioner: practitionerFinds().open, ink: tenthFinds().ink,
  };
  return PINS.filter((pin) => drawn[pin]);
}

/** How the chart has to lie under the tablet, in quarter turns of the tablet, for the empty side to meet the door. */
export const TABLET_TURN = 3;
/** The first three stones of The First Lesson: a whole side, its middle stone free to come in. */
export const FIRST_LINE = [0, 1, 2] as const;
export const INWARD = 9;
export const TABLET_INKS = ['red', 'blue', 'green', 'ash'] as const;
export type TabletInk = typeof TABLET_INKS[number];
/** The page is wiped this many times before the pencil note stands out. */
export const NOTICE = 3;

export interface SchoolFinds {
  lifted: boolean;
  aligned: boolean;
  written: boolean;
  /** How many times the middle stone has been put back, and the page has come back empty. */
  tries: number;
  open: boolean;
  /** The answers to the Fires that are lit, in order. */
  fires: Play[][];
  /** The morning study is on. */
  morning: boolean;
  /** Codes of the compositions made here, and of those that came from other people. */
  made: string[];
  received: string[];
  /** Received ones that have been solved. */
  solved: string[];
}

export const KEPT = 27;
const fresh = (): SchoolFinds => ({ lifted: false, aligned: false, written: false, tries: 0, open: false, fires: [], morning: false, made: [], received: [], solved: [] });
let finds: SchoolFinds | null = null;

const whole = (value: unknown): value is number => Number.isInteger(value) && (value as number) >= 0 && (value as number) < 64;
function plays(value: unknown): Play[] | null {
  if (!Array.isArray(value) || value.length > 12) return null;
  const out: Play[] = [];
  for (const play of value) {
    if (!play || !whole(play.to)) return null;
    if (whole(play.place)) out.push({ place: play.place, to: play.to });
    else if (whole(play.from)) out.push({ from: play.from, to: play.to });
    else return null;
  }
  return out;
}
const strings = (value: unknown): string[] => (Array.isArray(value) ? [...new Set(value.filter((code): code is string => typeof code === 'string'))] : []);
/** The codes that can be read, each written as it reads now: its goal may have been lowered since it was kept. */
const codes = (value: unknown): string[] => [...new Set(strings(value).flatMap((code) => decode(code) || []).map(encode))].slice(-KEPT);
/** Kept codes whose proof no longer holds, because a rule has changed since. They are not shown, but they stay in the store. */
const unread = (value: unknown): string[] => strings(value).filter((code) => !decode(code));
let aside: Pick<SchoolFinds, 'made' | 'received' | 'solved'> = { made: [], received: [], solved: [] };

export function schoolFinds(): Readonly<SchoolFinds> {
  if (!changedElsewhere(KEY) && finds) return finds;
  finds = fresh();
  aside = { made: [], received: [], solved: [] };
  try {
    const saved = JSON.parse(storage().getItem(KEY) ?? 'null');
    if (saved && typeof saved === 'object') {
      const lifted = saved.lifted === true;
      const aligned = lifted && saved.aligned === true;
      const written = aligned && saved.written === true;
      const open = written && saved.open === true;
      const fires: Play[][] = [];
      for (const [i, line] of (open && Array.isArray(saved.fires) ? saved.fires.slice(0, FIRES.length) : []).entries()) {
        const kept = plays(line);
        // A lit lamp stays lit when the rules come to call its lines something else. What is kept has only to be a line of play.
        if (!kept || !playOut(FIRES[i].set, kept)?.steps.length) break;
        fires.push(kept);
      }
      const all = fires.length === FIRES.length;
      const made = open ? codes(saved.made) : [];
      // A name cut after a space once let a player's own composition in here too.
      const received = open ? codes(saved.received).filter((code) => !made.includes(code)) : [];
      const solved = codes(saved.solved);
      aside = { made: unread(saved.made), received: unread(saved.received), solved: unread(saved.solved) };
      finds = {
        lifted, aligned, written, open, fires,
        tries: written && whole(saved.tries) ? saved.tries : 0,
        morning: all && saved.morning === true,
        made,
        received,
        solved: received.filter((code) => solved.includes(code)),
      };
    }
  } catch { /* Without storage it lasts while the game is open. */ }
  return finds;
}

function keep(change: Partial<SchoolFinds>): void {
  finds = { ...schoolFinds(), ...change };
  const { made, received, solved } = finds;
  const all: SchoolFinds = { ...finds, made: [...aside.made, ...made], received: [...aside.received, ...received], solved: [...aside.solved, ...solved] };
  try { keepStored(KEY, JSON.stringify(all)); } catch { /* As above. */ }
}

/* ───────────── the tablet ───────────── */

export function liftTablet(): boolean {
  if (schoolFinds().lifted) return true;
  if (pinsDrawn().length < PINS.length) return false;
  keep({ lifted: true });
  return true;
}

export function layTablet(quarters: number): boolean {
  const { lifted, aligned } = schoolFinds();
  if (aligned) return true;
  if (!lifted || ((quarters % 4) + 4) % 4 !== TABLET_TURN) return false;
  keep({ aligned: true });
  return true;
}

/** The three stones that were circled, and the ink they were circled in. */
export function writeStrip(points: readonly number[], ink: TabletInk): 'faded' | 'nothing' | 'written' {
  if (ink !== 'ash') return 'faded';
  const right = schoolFinds().aligned && points.length === FIRST_LINE.length
    && FIRST_LINE.every((point) => points.includes(point));
  if (!right) return 'nothing';
  keep({ written: true });
  return 'written';
}

/** The middle stone has been put back by the hand that moved it. The page wipes itself. */
export function wipePage(): number {
  if (schoolFinds().written && !schoolFinds().open) keep({ tries: Math.min(NOTICE, schoolFinds().tries + 1) });
  return schoolFinds().tries;
}

export const noteShows = (): boolean => schoolFinds().written && !schoolFinds().open && schoolFinds().tries >= NOTICE;

/** Push the page across with the middle stone where it is. Only one position has an answer. */
export function pushPage(middle: number): boolean {
  if (!schoolFinds().written || middle !== INWARD) return false;
  keep({ open: true });
  tellMystery('LAST_SCHOOL');
  return true;
}

/* ───────────── the Nine Fires ───────────── */

/** What a line of play does for a Fire, and the last move of the eighth, which somebody else makes. */
export function burns(index: number, line: readonly Play[]): { steps: Step[]; reply: Step | null; good: boolean } {
  const fire = FIRES[index];
  const steps = playOut(fire.set, line)?.steps ?? [];
  const done = met(fire.goal, steps);
  if (!fire.reply) return { steps, reply: null, good: done };
  const reply = steps.length ? answer(steps[steps.length - 1].result.state, index) : null;
  return { steps, reply, good: done && !!reply?.names.includes(fire.reply.name) };
}

function answer(end: GameState, index: number): Step | null {
  const { stone, name } = FIRES[index].reply!;
  const state: GameState = { ...end, phase: 'playing', actions: 1, hand: [{ id: 'theirs', color: stone as Color, type: 'ordinary', intrinsic: 'stone', baseValue: 10 }] };
  const tries = reach(state, { hand: 0 }).flatMap((to) => playStep(state, { place: 0, to }) ?? []);
  return tries.find((step) => step.names.includes(name)) ?? tries.sort((a, b) => Number(b.points - a.points))[0] ?? null;
}

export const firesLit = (): number => schoolFinds().fires.length;
export const allFires = (): boolean => firesLit() === FIRES.length;

export function lightFire(index: number, line: readonly Play[]): boolean {
  const { open, fires } = schoolFinds();
  if (!open || index > fires.length || !burns(index, line).good) return false;
  if (index === fires.length) {
    keep({ fires: [...fires, [...line]], ...(index === FIRES.length - 1 ? { morning: true } : {}) });
    if (allFires()) tellMystery('LAST_LAMP');
  }
  return true;
}

export const morning = (): boolean => schoolFinds().morning;
export function setMorning(on: boolean): void {
  if (allFires()) keep({ morning: on });
}

/* ───────────── compositions ───────────── */

export function keepMade(composition: Composition): string | null {
  const code = encode(composition);
  if (!schoolFinds().open || !decode(code)) return null;
  const { made } = schoolFinds();
  if (!made.includes(code)) {
    if (made.length >= KEPT) return null;
    keep({ made: [...made, code] });
  }
  return code;
}

/** A code from somebody else. */
export function receive(code: string): 'bad' | 'own' | 'have' | 'full' | 'new' {
  const read = decode(code);
  if (!read) return 'bad';
  const same = encode(read);
  const { made, received } = schoolFinds();
  if (made.includes(same)) return 'own';
  if (received.includes(same)) return 'have';
  if (received.length >= KEPT) return 'full';
  keep({ received: [...received, same] });
  return 'new';
}

export function dropCode(code: string): void {
  const { made, received, solved } = schoolFinds();
  const but = (list: readonly string[]) => list.filter((one) => one !== code);
  keep({ made: but(made), received: but(received), solved: but(solved) });
}

export function solveCode(code: string, steps: readonly Step[]): boolean {
  const read = decode(code);
  if (!read || !met(read.goal, steps)) return false;
  const { received, solved } = schoolFinds();
  if (received.includes(code) && !solved.includes(code)) keep({ solved: [...solved, code] });
  return true;
}

export function tellSchool(): void {
  tellMystery('LAST_SCHOOL', schoolFinds().open);
  tellMystery('LAST_LAMP', allFires());
}

/** For tests, and for a game that is begun again. */
export function resetSchool(erase = false): void {
  finds = null;
  if (erase) try { storage().removeItem(KEY); } catch { /* Nothing was kept. */ }
}
