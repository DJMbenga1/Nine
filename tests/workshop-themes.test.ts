import { afterEach, describe, expect, it } from 'vitest';
import { crankArt, leverArt, planchetteArt, stageBack, standDress, workshopRoom } from '../src/art/workshops';
import { DEFAULT_SETTINGS, loadSettings, saveSettings } from '../src/settings';
import { THEME_INFO, WORKSHOP_THEMES, askedTheme, earnedBy, loadEarned, noteRooms, saveEarned, themeShown, type WorkshopTheme } from '../src/themes';

/** The whole of the group that opens with this tag, its own groups and all. */
function group(svg: string, open: string): string {
  const start = svg.indexOf(open);
  if (start < 0) return '';
  let depth = 0;
  for (const m of svg.slice(start).matchAll(/<g[\s>]|<\/g>/g)) {
    depth += m[0] === '</g>' ? -1 : 1;
    if (depth === 0) return svg.slice(start, start + m.index! + 4);
  }
  return '';
}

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

const ROOMS = WORKSHOP_THEMES.filter((id): id is Exclude<WorkshopTheme, 'lab'> => id !== 'lab');

describe('the Workshop’s other rooms', () => {
  it('are earned by the later Omens overcome, a Degree and a Measure kept well Beyond the Ninth', () => {
    expect(earnedBy({ overcome: [3], round: 3, phase: 'shop' })).toEqual([]);
    expect(earnedBy({ overcome: [3, 6], round: 6, phase: 'shop' })).toEqual(['orrery']);
    expect(earnedBy({ overcome: [6], round: 7, phase: 'playing' })).toEqual(['orrery']);
    // An Omen survived but not overcome earns nothing.
    expect(earnedBy({ overcome: [], round: 9, phase: 'victory', degree: 9 })).toEqual([]);
    expect(earnedBy({ overcome: [9], round: 9, phase: 'victory' })).toEqual(['automaton']);
    expect(earnedBy({ overcome: [9], round: 9, phase: 'victory', degree: 2 })).toEqual(['automaton']);
    expect(earnedBy({ overcome: [9], round: 9, phase: 'victory', degree: 3 })).toEqual(['automaton', 'seance']);
    // The grimoire waits for the twelfth Measure to be kept, not merely begun. The Final Omen there counts as one.
    expect(earnedBy({ overcome: [], round: 11, phase: 'shop' })).toEqual([]);
    expect(earnedBy({ overcome: [], round: 12, phase: 'playing' })).toEqual([]);
    expect(earnedBy({ overcome: [12], round: 12, phase: 'shop', degree: 3 })).toEqual(['automaton', 'seance', 'grimoire']);
  });

  it('are new once, whichever tab earned them, and are never taken back', () => {
    storage({ 'ninefold-profile': '{"version":3,"rooms":["seance"]}' });
    const here = loadEarned();
    const there = loadEarned();
    // Earned when it asked less, and still held.
    expect(here.has('seance')).toBe(true);
    const progress = { overcome: [3, 6], round: 6, phase: 'shop' };
    expect(noteRooms(there, progress)).toEqual(['orrery']);
    expect(noteRooms(there, progress)).toEqual([]);
    expect(noteRooms(here, progress)).toEqual([]);
    expect(here).toEqual(new Set(['lab', 'seance', 'orrery']));
    expect(loadEarned()).toEqual(here);
  });

  it('stay earned in the browser, and the laboratory is always open', () => {
    const map = storage();
    expect([...loadEarned()]).toEqual(['lab']);
    saveEarned(new Set<WorkshopTheme>(['lab', 'seance', 'orrery']));
    expect(JSON.parse(map.get('ninefold-profile') ?? '').rooms).toEqual(['orrery', 'seance']);
    expect(loadEarned()).toEqual(new Set(['lab', 'orrery', 'seance']));
    storage({ 'ninefold-workshops': '["orrery","ballroom",4]' });
    expect(loadEarned()).toEqual(new Set(['lab', 'orrery']));
    storage({ 'ninefold-workshops': 'not json' });
    expect(loadEarned()).toEqual(new Set(['lab']));
  });

  it('show the room chosen only once it is earned, or when the address asks for one', () => {
    const earned = new Set<WorkshopTheme>(['lab', 'orrery']);
    expect(themeShown('orrery', earned)).toBe('orrery');
    expect(themeShown('grimoire', earned)).toBe('lab');
    expect(askedTheme('?debug=1&workshop=grimoire')).toBe('grimoire');
    expect(askedTheme('?workshop=attic')).toBeNull();
    expect(themeShown('lab', earned, 'seance')).toBe('seance');
  });

  it('are chosen in Settings, the laboratory by default, and a room not known falls back to it', () => {
    expect(DEFAULT_SETTINGS.workshop).toBe('lab');
    storage();
    expect(loadSettings().workshop).toBe('lab');
    saveSettings({ ...DEFAULT_SETTINGS, workshop: 'seance' });
    expect(loadSettings().workshop).toBe('seance');
    storage({ 'ninefold-settings': JSON.stringify({ ...DEFAULT_SETTINGS, workshop: 'attic' }) });
    expect(loadSettings().workshop).toBe('lab');
  });

  it('each have a name, a place, what earns them and what he says when they are earned', () => {
    for (const id of ROOMS) {
      const info = THEME_INFO[id];
      expect(info.name.length, id).toBeGreaterThan(3);
      expect(info.place.length, id).toBeGreaterThan(20);
      expect(info.earn, id).toMatch(/\.$/);
      expect(info.line, id).toMatch(/Settings/);
    }
  });

  it('draw a backdrop and the room behind him in the laboratory’s units, whole', () => {
    for (const id of ROOMS) {
      const svg = workshopRoom(id);
      expect(svg, id).toContain('class="theme-back"');
      expect(svg, id).toContain('class="den-scene theme-keep"');
      expect(svg.match(/viewBox="0 0 1600 900"/g), id).toHaveLength(2);
      expect(svg, id).not.toMatch(/NaN|undefined|Infinity/);
    }
    // The ash is kept back for what cannot be accounted for; no room is drawn in it.
    for (const id of ROOMS) expect(workshopRoom(id), id).not.toContain('#74677f');
  });

  it('each draw their own picture for a wide window, 1440 by 900, whole and with no ash', () => {
    expect(stageBack('lab')).toBe('');
    for (const id of ROOMS) {
      const svg = stageBack(id);
      expect(svg, id).toContain('class="stage-back"');
      expect(svg, id).toContain(`data-room="${id}"`);
      expect(svg.match(/viewBox="0 0 1440 900"/g), id).toHaveLength(1);
      expect(svg, id).toContain('aria-hidden="true"');
      expect(svg, id).not.toMatch(/NaN|undefined|Infinity/);
      expect(svg, id).not.toContain('#74677f');
    }
    // The pictures share a page in the art bible, so no two rooms name a part alike.
    const ids = ROOMS.flatMap((id) => [...(workshopRoom(id) + stageBack(id)).matchAll(/id="([^"]+)"/g)].map((m) => m[1]));
    expect(new Set(ids).size).toBe(ids.length);
    // What the rooms add to their keys and board: the Magus's crank and lever, the séance's planchette.
    for (const art of [crankArt(), leverArt(), planchetteArt()]) {
      expect(art).toContain('aria-hidden="true"');
      expect(art).not.toMatch(/NaN|undefined|Infinity|#74677f/);
    }
    expect(crankArt()).toContain('crank-wheel');
    expect(leverArt()).toContain('lever-arm');
  });

  it('each keep one thing they do not explain, drawn in the nine inks and never in a gradient', () => {
    const PALETTE = ['#17120d', '#3b2a1d', '#e8dbbd', '#c9b48a', '#b38a3e', '#ecd08a', '#8e2c22', '#24466f', '#2f6b57'];
    const expected: Record<string, RegExp> = {
      orrery: />12<\/text>/, // the hat, by numbers, to the twelfth star
      automaton: /rotate\(/, // the boots, set on the rope's slope
      seance: /stroke="#e8dbbd" stroke-width="1\.2"/, // the thread anyone can see
      grimoire: /M-11 -11H11V11H-11Z/, // the board struck on the hare's coin
    };
    for (const id of ROOMS) {
      const odd = group(stageBack(id), '<g class="stage-odd">');
      expect(stageBack(id).match(/class="stage-odd"/g), id).toHaveLength(1);
      expect(odd, id).toMatch(expected[id]);
      expect(odd, id).not.toMatch(/Gradient|url\(#/);
      for (const ink of odd.match(/#[0-9a-f]{6}/gi) ?? []) expect(PALETTE, `${id} ${ink}`).toContain(ink.toLowerCase());
    }
  });

  it('dress the stand only for the séance, with the whole alphabet, yes and no, and good bye', () => {
    for (const id of WORKSHOP_THEMES) if (id !== 'seance') expect(standDress(id), id).toBe('');
    const board = standDress('seance');
    expect(board).toContain('aria-hidden="true"');
    for (const ch of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ') expect(board).toContain(`>${ch}</text>`);
    for (const word of ['Yes', 'No', 'Good bye']) expect(board).toContain(`>${word}</text>`);
    expect(board).not.toMatch(/NaN|undefined/);
  });
});
