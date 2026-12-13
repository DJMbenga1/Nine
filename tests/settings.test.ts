import { afterEach, describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, loadSettings, saveSettings } from '../src/settings';

/** A small stand-in for the browser's storage. */
function storage(entries: Record<string, string> = {}): Map<string, string> {
  const map = new Map(Object.entries(entries));
  (globalThis as { localStorage?: unknown }).localStorage = {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => void map.set(key, value),
    removeItem: (key: string) => void map.delete(key),
  };
  return map;
}

afterEach(() => {
  delete (globalThis as { localStorage?: unknown }).localStorage;
});

describe('settings', () => {
  it('starts a new practitioner at Brisk', () => {
    expect(DEFAULT_SETTINGS.tempo).toBe('brisk');
    storage();
    expect(loadSettings().tempo).toBe('brisk');
  });

  it('keeps a tempo that was chosen and saved, Measured included', () => {
    for (const tempo of ['measured', 'brisk', 'immediate'] as const) {
      const map = storage();
      saveSettings({ ...DEFAULT_SETTINGS, tempo });
      expect(map.size).toBe(1);
      expect(loadSettings().tempo).toBe(tempo);
    }
  });

  it('carries the old fast-play flag over, off as well as on', () => {
    storage({ 'ninefold-fast': '1' });
    expect(loadSettings().tempo).toBe('brisk');
    storage({ 'ninefold-fast': '0' });
    expect(loadSettings().tempo).toBe('measured');
  });
});
