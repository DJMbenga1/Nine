import page from '../docs/steam.md?raw';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ACHIEVEMENTS, MYSTERIES, earnedIds } from '../src/achievements';
import { isRelease, switches } from '../src/desktop';
import { cabinetIds, classicOnly } from '../src/found';
import { FINDS, openedBy } from '../src/game/unlocks';
import { heading, repeats } from '../src/pad';
import { saveProfile } from '../src/profile';

const all = [...ACHIEVEMENTS, ...MYSTERIES];
const shell = (dev: boolean) => {
  const achieve = vi.fn();
  const store = new Map<string, string>();
  vi.stubGlobal('location', { search: '?found&debug' });
  vi.stubGlobal('window', {
    ninefoldDesktop: { dev, achieve },
    ninefoldStorage: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v); }, removeItem: (k: string) => { store.delete(k); } },
  });
  return achieve;
};
afterEach(() => { vi.unstubAllGlobals(); });

describe('a release', () => {
  it('keeps preparation for hidden setups, new unlocks and Degrees', () => {
    const only = openedBy(new Set());
    shell(false);
    expect(classicOnly(only)).toBe(true);
    expect(classicOnly(undefined)).toBe(false);
    expect(classicOnly(only, 1)).toBe(false);
    expect(classicOnly({ ...only, devices: ['astrolabe', 'carillon'] })).toBe(false);
    shell(true);
    expect(classicOnly(only)).toBe(false);
  });

  it('has no testing switches, and the web and the repository keep theirs', () => {
    vi.stubGlobal('location', { search: '?found' });
    expect(isRelease()).toBe(false);
    const found = cabinetIds().boards.length;
    shell(true);
    expect(switches()).toBe('?found&debug');
    shell(false);
    expect(switches()).toBe('');
    expect(cabinetIds().boards.length).toBeLessThan(found);
  });
});

describe('achievements', () => {
  it('begin with none and end with all of them', () => {
    const none = { deeds: [], unseen: [], marks: {}, rooms: [] };
    expect(earnedIds(none)).toEqual([]);
    expect(earnedIds({
      ...none, deeds: ['measure-6', 'ninth', 'black-sun'], finds: FINDS.map(({ key }) => key), rooms: ['orrery', 'automaton', 'seance', 'grimoire'],
      marks: { 'classic/astrolabe': 18, 'weaver/prism': 0, 'nexus/carillon': 0, 'labyrinth/carillon': 0, 'ascetic/carillon': 0 },
      secrets: ['named', 'figure', 'signed', ...Array.from({ length: 10 }, (_, i) => `omen:${i}`)],
    })).toEqual(ACHIEVEMENTS.map(({ id }) => id));
  });

  it('are told to Steam as the profile is saved, and Steam cannot spoil the save', () => {
    const achieve = shell(false);
    achieve.mockImplementation(() => { throw Error('Steam'); });
    expect(saveProfile({ marks: { 'classic/astrolabe': 3 } })).toBe(true);
    expect(achieve).toHaveBeenLastCalledWith(['DEGREE_III']);
  });

  it('each have an earned and a locked icon', () => {
    // @ts-expect-error As above, this is Vite's own.
    const icons = Object.keys(import.meta.glob('../desktop/steam/achievements/*.jpg')).map((path) => path.replace(/^.*\/|\.jpg$/g, ''));
    expect(icons.sort()).toEqual(all.flatMap(({ id }) => [id, `${id}_locked`]).sort());
  });

  it('have ids Steam accepts, and are all in the list to enter there', () => {
    expect(new Set(all.map(({ id }) => id)).size).toBe(all.length);
    for (const { id, name, words, ...rest } of all) {
      expect(id).toMatch(/^[A-Z0-9_]{1,40}$/);
      expect(page).toContain(`| \`${id}\` | ${name} | ${words} | ${'hidden' in rest ? 'Yes' : ''} |`);
    }
  });
});

describe('a controller', () => {
  const pad = (axes: number[], pressed?: number) => ({ axes, buttons: Array.from({ length: 16 }, (_, i) => ({ pressed: i === pressed }) as GamepadButton) });
  it('reads the D-pad before the stick, and ignores a stick at rest', () => {
    expect(heading(pad([0.3, -0.4]))).toBeNull();
    expect(heading(pad([0.9, 0.6]))).toBe('right');
    expect(heading(pad([0.1, -0.8]))).toBe('up');
    expect(heading(pad([0.9, 0], 13))).toBe('down');
  });
  it('acts once on a tap and steadily when held', () => {
    expect(repeats(0, 0)).toBe(true);
    expect(repeats(200, 1)).toBe(false);
    expect(repeats(400, 1)).toBe(true);
    expect(repeats(450, 2)).toBe(false);
    expect(repeats(510, 2)).toBe(true);
  });
});
