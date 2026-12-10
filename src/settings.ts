/**
 * The practitioner's preferences, kept in this browser. None of them touch the rules or the seed.
 * Mute and tempo predate this file and keep their own flags.
 */
export interface Settings {
  /** Music volume, 0 to 1. */
  music: number;
  /** Sound effects volume, 0 to 1: stones, strings, the bag, coins. */
  effects: number;
  /** Still the room's ornamental motion, whatever the system asks. */
  still: boolean;
}

const KEY = 'ninefold-settings';

export const DEFAULT_SETTINGS: Settings = { music: 0.6, effects: 0.8, still: false };

const unit = (value: unknown, fallback: number) => (typeof value === 'number' && Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : fallback);

export function loadSettings(): Settings {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Settings>;
    return {
      music: unit(raw.music, DEFAULT_SETTINGS.music),
      effects: unit(raw.effects, DEFAULT_SETTINGS.effects),
      still: raw.still === true,
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings: Settings): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(settings));
  } catch {
    // Private windows may refuse storage; the choice still holds for this visit.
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
