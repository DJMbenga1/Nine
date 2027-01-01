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

it('recovers from damaged settings and keeps usable fields from partial saves', () => {
  const map = storage();
  for (const bad of ['null', 'broken JSON', '[]']) {
    map.set('ninefold-settings', bad);
    expect(loadSettings()).toEqual(DEFAULT_SETTINGS);
  }
  map.set('ninefold-settings', JSON.stringify({ tempo: 'immediate', music: 4, effects: -2, still: 'yes', workshop: 'unknown' }));
  expect(loadSettings()).toEqual({ ...DEFAULT_SETTINGS, tempo: 'immediate', music: 1, effects: 0 });
});

it('keeps playing when browser storage denies reads and writes', () => {
  const denied = () => { throw Error('Access denied'); };
  Object.assign(globalThis, { localStorage: { getItem: denied, setItem: denied } });
  expect(loadSettings()).toEqual(DEFAULT_SETTINGS);
  expect(() => saveSettings(DEFAULT_SETTINGS)).not.toThrow();
});

it('only enables Quick attempts by explicit choice and remembers it', () => {
  storage({ 'ninefold-settings': '{"tempo":"immediate"}' });
  expect(loadSettings().quickAttempts).toBe(false);
  storage({ 'ninefold-settings': '{"quickAttempts":"false"}' });
  expect(loadSettings().quickAttempts).toBe(false);
  saveSettings({ ...DEFAULT_SETTINGS, quickAttempts: true });
  expect(loadSettings().quickAttempts).toBe(true);
});

it('keeps large text opt-in and persists it separately from motion', () => {
  storage({ 'ninefold-settings': '{"largeText":"false","still":true}' });
  expect(loadSettings().largeText).toBe(false);
  saveSettings({ largeText: true });
  saveSettings({ tempo: 'brisk' });
  expect(loadSettings()).toMatchObject({ largeText: true, still: true });
});
