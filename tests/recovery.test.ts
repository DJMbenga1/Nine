import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { KEY, loadLadder, loadProfile, oweRooms, retryProfile, saveProfile } from '../src/profile';
import { profileRecovery } from '../src/profileRecovery';

const files = new Map<string, string>();
const keeper = { wins: 0, losses: 0, marks: [] };
beforeEach(() => {
  files.clear();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => files.get(key) ?? null,
    setItem: (key: string, text: string) => files.set(key, text),
  });
  retryProfile();
  files.clear();
});
afterEach(() => { vi.unstubAllGlobals(); });

it.each(['{', 'null', '[]', '{}', '{"marks":[]}', '{"marks":{"classic/prism":"bad"}}',
  '{"rooms":[true]}', '{"version":3,"finds":null}', '{"deeds":[],"version":0}'])('keeps malformed data intact on all write paths (%s)', text => {
  files.set(KEY, text);
  const ladder = loadLadder(true, keeper);
  loadLadder(true, keeper);
  expect(profileRecovery()?.reason).toBe('damaged');
  expect(saveProfile({ deeds: ['ninth'] })).toBe(false);
  oweRooms(ladder, ['orrery']);
  retryProfile();
  expect(files.get(KEY)).toBe(text);
});

it('archives damage and restores the latest good progress, including unknown fields', () => {
  files.set(KEY, '{"version":4,"marks":{"classic/prism":4},"extra":42}');
  saveProfile({ rooms: ['orrery'], deeds: ['ninth'], finds: ['relics:honest-work'] });
  const good = files.get(KEY)!;
  files.set(KEY, good.slice(0, -1));
  const issue = profileRecovery()!;
  expect(issue.copies).toHaveLength(2);
  issue.copies[0].restore();
  expect(files.get(KEY)).toBe(good);
  expect([...files.values()]).toContain(good.slice(0, -1));
  expect(loadProfile().rooms).toEqual(['orrery']);
  expect(profileRecovery()).toBeNull();
});

it('can use the older backup if the last copy and primary are damaged', () => {
  saveProfile({ rooms: ['orrery'] });
  saveProfile({ rooms: ['seance'] });
  files.set('ninefold-recovery-latest', '{');
  files.delete(KEY);
  loadLadder(true, keeper);
  expect(files.has(KEY)).toBe(false);
  const issue = profileRecovery()!;
  expect(issue.reason).toBe('missing');
  expect(issue.copies).toHaveLength(1);
  issue.copies[0].restore();
  expect(loadProfile().rooms).toEqual(['orrery']);
});

it('does not replace a newer save or start over without an archive', () => {
  files.set(KEY, '{bad');
  const issue = profileRecovery()!;
  files.set(KEY, '{"deeds":["ninth"]}');
  expect(issue.fresh).toThrow();
  expect(loadProfile().deeds).toEqual(['ninth']);
  files.set(KEY, '{bad');
  const set = vi.spyOn(localStorage, 'setItem').mockImplementationOnce(() => { throw Error('full'); });
  expect(issue.fresh).toThrow();
  expect(files.get(KEY)).toBe('{bad');
  set.mockRestore();
  issue.fresh!();
  expect(profileRecovery()).toBeNull();
  expect([...files.values()]).toContain('{bad');
});

it('offers no reset on read error, and retries a refused save without claiming a backup as primary', () => {
  vi.spyOn(localStorage, 'getItem').mockImplementationOnce(() => { throw Error('disk'); });
  expect(profileRecovery()).toEqual({ reason: 'unavailable', copies: [] });
  saveProfile({ rooms: ['orrery'] });
  vi.spyOn(localStorage, 'setItem').mockImplementationOnce(() => { throw Error('full'); });
  expect(saveProfile({ rooms: ['seance'] })).toBe(false);
  expect(loadProfile().rooms).toEqual(['orrery']);
  retryProfile();
  expect(loadProfile().rooms).toEqual(['orrery', 'seance']);
});
