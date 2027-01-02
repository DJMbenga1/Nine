import page from '../docs/steam.md?raw';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ACHIEVEMENTS, MYSTERIES, earnedIds } from '../src/achievements';
import { isRelease, switches } from '../src/desktop';
import { cabinetIds } from '../src/found';
import { FINDS } from '../src/game/unlocks';
import { controlAhead, heading, repeats } from '../src/pad';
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

describe('the update notice', () => {
  it('stays away after Later when the other edition opens', async () => {
    const kept = new Map<string, string>();
    vi.stubGlobal('sessionStorage', { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => { kept.set(k, v); } });
    vi.stubGlobal('window', { ninefoldDesktop: { updates: { status: () => 'ready', listen() {} } } });
    /** Opens a page, as a change of edition does, and returns the keys of its notice. */
    const open = async () => {
      const keys: { onclick?(): void }[] = [];
      vi.stubGlobal('document', {
        querySelectorAll: () => [], querySelector: () => null, body: { append() {} },
        createElement: () => ({ remove() {}, querySelectorAll: () => { keys.push({}, {}); return keys; } }),
      });
      vi.resetModules();
      (await import('../src/updates')).watchUpdates();
      return keys;
    };
    expect(await open()).toHaveLength(2);
    const [, later] = await open();
    later.onclick!();
    expect(await open()).toHaveLength(0);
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
  it('goes to a key that lies straight ahead, however far to the side its middle is', () => {
    const box = (left: number, top: number, width: number, height: number) => ({ left, top, right: left + width, bottom: top + height });
    // New Attempt, the Codex, Settings and the large bell, in the painted study at 1280 by 800.
    const study = [box(437, 198, 407, 79), box(437, 290, 197, 63), box(646, 290, 197, 63), box(553, 827, 174, 40), box(534, 1000, 253, 40)];
    expect(controlAhead(study, 0, 'down')).toBe(1);
    expect(controlAhead(study, 1, 'up')).toBe(0);
    expect(controlAhead(study, 2, 'up')).toBe(0);
    expect(controlAhead(study, 1, 'right')).toBe(2);
    expect(controlAhead(study, 1, 'down')).toBe(3);
    expect(controlAhead(study, 2, 'down')).toBe(3);
    expect(controlAhead(study, 3, 'up')).toBe(1);
    expect(controlAhead(study, 3, 'down')).toBe(4);
    expect(controlAhead(study, 4, 'down')).toBeNull();
    // The two keys of the record, and the point of the board that looks out under its foot between them, at 1920 by 1080.
    const record = [box(752, 792, 148, 37), box(1002, 790, 169, 37), box(934, 812, 52, 52)];
    expect(controlAhead(record, 0, 'right')).toBe(1);
    expect(controlAhead(record, 1, 'left')).toBe(0);
    // The painted settings at 1280 by 800: a tempo, the last Workshop, the key to the other edition, and the one back to the
    // study, which meets the two above it by no more than a corner and has the middle of the tempo half a pixel within its edge.
    const settings = [box(511, 571, 109, 35), box(511, 1013, 228, 96), box(511, 1158, 242, 35), box(306, 1252, 260, 41)];
    expect(controlAhead(settings, 3, 'up')).toBe(2);
    expect(controlAhead(settings, 2, 'up')).toBe(1);
    expect(controlAhead(settings, 1, 'up')).toBe(0);
    expect(controlAhead(settings, 0, 'down')).toBe(1);
    expect(controlAhead(settings, 2, 'down')).toBe(3);
    // New Attempt, the Codex and Settings touch on the engraved one. Firefox lets them overlap by a hair.
    const touching = [box(453.33, 229.33, 373.34, 36.01), box(453.33, 265.33, 373.34, 29.35), box(453.33, 294.67, 373.34, 28)];
    expect(controlAhead(touching, 0, 'down')).toBe(1);
    expect(controlAhead(touching, 1, 'down')).toBe(2);
    expect(controlAhead(touching, 2, 'up')).toBe(1);
    expect(controlAhead(touching, 1, 'up')).toBe(0);
    // A page that scrolls takes the focus too. The keys it holds are not before or behind it.
    const sheet = [box(300, 100, 600, 500), box(320, 120, 150, 40), box(320, 180, 150, 40), box(320, 240, 150, 40)];
    expect(controlAhead(sheet, 1, 'down')).toBe(2);
    expect(controlAhead(sheet, 2, 'down')).toBe(3);
    expect(controlAhead(sheet, 2, 'up')).toBe(1);
  });
});
