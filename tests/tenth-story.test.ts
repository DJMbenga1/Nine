import { beforeEach, describe, expect, it, vi } from 'vitest';

const kept = new Map<string, string>();
vi.stubGlobal('localStorage', {
  getItem: (key: string) => kept.get(key) ?? null,
  setItem: (key: string, value: string) => kept.set(key, value),
  removeItem: (key: string) => kept.delete(key),
});

const T = await import('../src/tenthInk');
const { resetBell } = await import('../src/fourthBell');
const { ASH_NOTES } = await import('../src/ashNotes');
const { catalog } = await import('../src/folios');
const { OMEN_IDS } = await import('../src/game/omens');
const { downstairsMarkup, pieces } = await import('../src/bellView');

const KEY = 'ninefold-tenth-ink-v1';
const BELL = 'ninefold-fourth-bell-v1';
const save = (finds: object) => { kept.set(KEY, JSON.stringify(finds)); T.resetTenthInk(); };
const openBelow = () => { kept.set(BELL, JSON.stringify({ turned: true, rung: true, open: true, visits: 1 })); resetBell(); };
const marks = [...T.PERCHES];
const eight = T.DIFFERENCES.filter((id) => id !== 'bottle');

beforeEach(() => { kept.clear(); resetBell(); T.resetTenthInk(true); });

describe('The Tenth Ink', () => {
  it('waits for both Beyond the Ninth and the room downstairs', () => {
    expect(T.tenthStage()).toBe('asleep');
    T.noteBeyond();
    expect(T.tenthStage()).toBe('asleep');
    openBelow();
    expect(T.tenthStage()).toBe('moth');
  });

  it('goes from the moth to the ink, and is still there after a reload', () => {
    openBelow();
    T.noteBeyond();
    expect(T.layPlates(T.SUN_TURN)).toBe(false);
    for (let i = 0; i < 3; i++) { expect(T.seeMark(T.perch())).toBe(true); expect(T.seeMark(T.perch())).toBe(false); T.disturbMoth(); }
    expect(T.tenthStage()).toBe('plates');
    for (let turn = 0; turn < 7; turn++) expect(T.layPlates(turn)).toBe(false);
    expect(T.layPlates(-1)).toBe(true);
    expect(T.putRight('bottle')).toBe(false);
    for (const id of eight) expect(T.putRight(id)).toBe(true);
    expect(T.takeThing('ash')).toBe(false);
    expect(T.putRight('bottle')).toBe(true);
    expect(T.tenthStage()).toBe('bottle');
    expect(T.distill(['ash', 'water', 'feather'])).toBe(false);
    for (const id of ['feather', 'ash', 'water'] as const) expect(T.takeThing(id)).toBe(true);
    expect(T.distill(['water', 'ash', 'feather'])).toBe(false);
    expect(T.distill(['ash', 'water', 'feather'])).toBe(true);
    T.resetTenthInk();
    expect(T.tenthStage()).toBe('ink');
    expect(T.ashSight()).toBe(true);
  });

  it('asks only for an Omen whose plate has been turned over in ash sight', () => {
    save({ beyond: true, marks, proof: true, right: T.DIFFERENCES, things: T.THINGS, ink: true, sight: false });
    expect(T.seeBack('black-sun')).toBe(false);
    T.setSight(true);
    T.invite('afterimage');
    expect(T.tenthFinds().invited).toBeNull();
    expect(T.seeBack('black-sun')).toBe(true);
    T.invite('afterimage');
    T.resetTenthInk();
    expect(T.tenthFinds().invited).toBe('afterimage');
    T.invite(null);
    expect(T.tenthFinds().invited).toBeNull();
  });

  it('keeps no later step a damaged save has not earned', () => {
    save({ beyond: true, marks: ['codex'], proof: true, right: T.DIFFERENCES, things: T.THINGS, ink: true, sight: true, backs: ['afterimage'], invited: 'afterimage' });
    expect(T.tenthFinds()).toMatchObject({ proof: false, right: [], things: [], ink: false, sight: false, backs: [], invited: null });
    save({ marks, proof: true, right: ['bottle', 'glass'], moth: -4 });
    expect(T.tenthFinds()).toMatchObject({ right: ['glass'], moth: 0 });
    kept.set(KEY, '{not json');
    T.resetTenthInk();
    expect(T.tenthStage()).toBe('asleep');
  });

  it('wants the three blue stones where the picture has them', () => {
    const line = T.PICTURE_LINE.map((point) => [point, 'blue'] as [number, string]);
    expect(T.stonesRight(new Map(line))).toBe(true);
    expect(T.stonesRight(new Map(line.slice(1)))).toBe(false);
    expect(T.stonesRight(new Map([...line.slice(1), [T.PICTURE_LINE[0], 'red']]))).toBe(false);
  });

  it('writes every ash note under an entry that is in the Codex', () => {
    const names = new Set(Object.values(catalog(OMEN_IDS)).flatMap((chapter) => chapter.entries.map((entry) => entry.name)));
    const locked = ['The Firmament', 'The Scribe'];
    expect(Object.keys(ASH_NOTES).filter((name) => !names.has(name) && !locked.includes(name))).toEqual([]);
  });

  it('puts the plates on the examination table, and the eight behind him only in ash sight', () => {
    openBelow();
    const before = pieces().length;
    save({ beyond: true, marks });
    expect(pieces()).toHaveLength(before + 3);
    const ink = { beyond: true, marks, proof: true, right: T.DIFFERENCES, things: T.THINGS, ink: true };
    save({ ...ink, sight: false });
    expect(downstairsMarkup(1)).not.toContain('below-company');
    save({ ...ink, sight: true });
    expect(downstairsMarkup(1)).toContain('below-company');
  });
});
