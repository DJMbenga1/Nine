import { storage } from './storage';
import { WORKSHOP_THEMES, type WorkshopTheme } from './themes';

/**
 * The practitioner's preferences, kept in this browser. None of them touch the rules or the seed.
 * Mute predates this file and keeps its own flag.
 */

/**
 * How a scoring action is played out. Measured gives every beat its pause; Brisk shortens them;
 * Immediate resolves the action at once, with one summary per line. The result is the same.
 */
export type Tempo = 'measured' | 'brisk' | 'immediate';

export const TEMPOS: readonly Tempo[] = ['measured', 'brisk', 'immediate'];

export interface Settings {
  /** Music volume, 0 to 1. */
  music: number;
  /** Sound effects volume, 0 to 1: stones, strings, the bag, coins. */
  effects: number;
  /** Still the room's ornamental motion, whatever the system asks. */
  still: boolean;
  /** Skip familiar opening ceremonies and shorten the passage to and from the Workshop. */
  quickAttempts: boolean;
  largeText: boolean;
  tempo: Tempo;
  /** The room the Workshop is set out in, once earned (themes.ts). */
  workshop: WorkshopTheme;
}

const KEY = 'ninefold-settings';

/** A practitioner who has never chosen a tempo plays Brisk. A saved choice is always kept. */
export const DEFAULT_SETTINGS: Settings = { music: 0.6, effects: 0.8, still: false, quickAttempts: false, largeText: false, tempo: 'brisk', workshop: 'lab' };

/**
 * Tempo was once a single on/off flag for Brisk; an old choice carries over, off as well as on. With
 * no flag at all, nothing was ever chosen, and the default applies.
 */
function oldTempo(): Tempo {
  try {
    const flag = storage().getItem('ninefold-fast');
    if (flag == null) return DEFAULT_SETTINGS.tempo;
    return flag === '1' ? 'brisk' : 'measured';
  } catch { return DEFAULT_SETTINGS.tempo; }
}

const unit = (value: unknown, fallback: number) => (typeof value === 'number' && Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : fallback);

function decodeSettings(text: string | null): Settings {
  try {
    const raw = JSON.parse(text ?? '{}') as Partial<Settings>;
    return {
      music: unit(raw.music, DEFAULT_SETTINGS.music),
      effects: unit(raw.effects, DEFAULT_SETTINGS.effects),
      still: raw.still === true,
      quickAttempts: raw.quickAttempts === true,
      largeText: raw.largeText === true,
      tempo: TEMPOS.includes(raw.tempo as Tempo) ? (raw.tempo as Tempo) : oldTempo(),
      workshop: WORKSHOP_THEMES.includes(raw.workshop as WorkshopTheme) ? (raw.workshop as WorkshopTheme) : DEFAULT_SETTINGS.workshop,
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function loadSettings(): Settings {
  try { return decodeSettings(storage().getItem(KEY)); }
  catch { return { ...DEFAULT_SETTINGS }; }
}

/** Only merge a change after reading the current preferences successfully.
 * A failed read must never turn unrelated preferences back to defaults. */
export function saveSettings(change: Partial<Settings>): boolean {
  try {
    const store = storage();
    const current = decodeSettings(store.getItem(KEY));
    store.setItem(KEY, JSON.stringify({ ...current, ...change }));
    return true;
  } catch {
    // Private windows may refuse storage. The choice still holds for this visit.
    return false;
  }
}

/** Mark the document so the stylesheet stills everything ornamental. */
export function applyMotion(still: boolean): void {
  if (typeof document === 'undefined') return;
  document.documentElement.dataset.motion = still ? 'still' : 'free';
}

/** Should motion be reduced: the practitioner chose it, or the system asks for it. */
export function motionStill(): boolean {
  if (typeof document !== 'undefined' && document.documentElement.dataset.motion === 'still') return true;
  return typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}
