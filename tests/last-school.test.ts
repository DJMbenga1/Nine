import { beforeEach, describe, expect, it, vi } from 'vitest';

const kept = new Map<string, string>();
vi.stubGlobal('localStorage', {
  getItem: (key: string) => kept.get(key) ?? null,
  setItem: (key: string, value: string) => kept.set(key, value),
  removeItem: (key: string) => kept.delete(key),
});

const S = await import('../src/lastSchool');
const C = await import('../src/game/composition');
const { FIRES } = await import('../src/game/fires');
const { playOut, playStep, reach, setOut } = await import('../src/game/disputes');
const { resetBell } = await import('../src/fourthBell');
const { resetCopyists } = await import('../src/copyists');
const { resetSky } = await import('../src/constellation');
const { resetAutomaton } = await import('../src/automaton');
const { resetTenthInk } = await import('../src/tenthInk');
const P = await import('../src/practitioner');
const { schoolScene, morningStudy, tabletArt } = await import('../src/art/school');
const { drawerTablet, schoolMarkup } = await import('../src/schoolView');
type Play = import('../src/game/disputes').Play;
type Step = import('../src/game/disputes').Step;

/** `h2>5` places the third stone of the hand on point 5, and `5>6` slides. */
const line = (words: string): Play[] => words.split(' ').map((word) => {
  const [from, to] = word.split('>');
  return from[0] === 'h' ? { place: Number(from.slice(1)), to: Number(to) } : { from: Number(from), to: Number(to) };
});
const ANSWERS = [
  'h0>0 h0>1 h0>2 h0>4 h0>6 h0>5 h0>3 h0>7',
  '18>19 19>20 11>12 13>5 21>13 13>21 21>13',
  'h3>3 h1>16 h1>22 7>9 h0>10 3>2',
  'h0>11 h3>19 h0>10 h0>8 h0>12 11>12 12>11',
  'h6>17 h0>16 h0>18 h0>21 h0>20 h0>22 h0>19 h0>23 17>24',
  'h0>14 0>7 h2>15 h2>4 13>5 h0>6 h0>6',
  'h0>11 20>19 19>27 27>19 h0>15 h0>0',
  'h0>8 h0>15 h0>10 h0>11 5>13 8>9 9>8',
  'h1>3 h1>7 h1>11 h1>13 h1>1 13>5 h0>17 1>9 h0>1',
].map(line);

const KEY = 'ninefold-last-school-v1';
const OPEN = { lifted: true, aligned: true, written: true, open: true };
const save = (finds: unknown) => { kept.set(KEY, typeof finds === 'string' ? finds : JSON.stringify(finds)); S.resetSchool(); };
const forget = () => { resetBell(); resetCopyists(); resetSky(); resetAutomaton(); P.resetPractitioner(); resetTenthInk(); S.resetSchool(); };
const six = () => {
  const { DIFFERENCES, PERCHES, THINGS } = T;
  for (const [key, finds] of Object.entries({
    'fourth-bell': { open: true }, 'three-copyists': { bound: true, name: 'Ada' }, 'missing-constellation': { opened: true }, 'sleeping-automaton': { opened: true },
    'other-practitioner': { open: true, answered: [[{ place: 0, to: 21 }], [{ from: 2, to: 1 }], [{ place: 0, to: 21 }], [{ place: 0, to: 2 }], [{ from: 17, to: 18 }]] },
    'tenth-ink': { beyond: true, marks: PERCHES, proof: true, right: DIFFERENCES, things: THINGS, ink: true },
  })) kept.set(`ninefold-${key}-v1`, JSON.stringify(finds));
  forget();
};
const T = await import('../src/tenthInk');

beforeEach(() => { kept.clear(); forget(); });

describe('The Nine Fires', () => {
  it('can each be lit, in order, and by the kept answer', () => {
    save(OPEN);
    expect(FIRES).toHaveLength(9);
    ANSWERS.forEach((answer, i) => {
      if (i + 1 < 9) expect(S.lightFire(i + 1, ANSWERS[i + 1])).toBe(false);
      expect(S.burns(i, answer).good, FIRES[i].name).toBe(true);
      expect(S.lightFire(i, answer)).toBe(true);
      expect(S.firesLit()).toBe(i + 1);
    });
    expect(S.allFires()).toBe(true);
    expect(S.morning()).toBe(true);
    S.resetSchool();
    expect(S.firesLit()).toBe(9);
    S.setMorning(false);
    S.resetSchool();
    expect(S.morning()).toBe(false);
  });

  it('cannot be lit by always taking the action that scores most', () => {
    for (const [i, fire] of FIRES.entries()) {
      const line: Play[] = [];
      let state = setOut(fire.set);
      for (;;) {
        const plays: Play[] = [
          ...state.hand.flatMap((_, place) => reach(state, { hand: place }).map((to) => ({ place, to }))),
          ...state.board.flatMap((stone, from) => (stone ? reach(state, { at: from }).map((to) => ({ from, to })) : [])),
        ];
        const steps = plays.flatMap((play) => playStep(state, play) ?? []);
        if (!steps.length) break;
        const best = steps.reduce((a: Step, b: Step) => (b.points > a.points ? b : a));
        line.push(best.play);
        state = best.result.state;
      }
      expect(S.burns(i, line).good, fire.name).toBe(false);
    }
  });

  it('asks for all nine formations in the last, and between them for every board but one', () => {
    expect(new Set(FIRES[8].goal.names).size).toBe(9);
    expect(new Set(FIRES.map(({ set }) => set.board)).size).toBe(7);
  });

  it('leaves the last move of the eighth to somebody else', () => {
    const { reply } = S.burns(7, ANSWERS[7]);
    expect(reply?.names).toContain('perfect-ring');
    // All that was asked, but nowhere for them to go.
    const short = ANSWERS[7].filter((_, i) => i !== 0);
    expect(S.burns(7, short).good).toBe(false);
  });
});

describe('the tablet', () => {
  it('is held by a pin for every mystery that is not finished', () => {
    expect(S.pinsDrawn()).toEqual([]);
    expect(S.liftTablet()).toBe(false);
    expect(drawerTablet()).not.toContain('data-tablet');
    kept.set('ninefold-fourth-bell-v1', JSON.stringify({ open: true }));
    forget();
    expect(S.pinsDrawn()).toEqual(['bell']);
    expect(drawerTablet()).toContain('One has worked loose');
    six();
    expect(S.pinsDrawn()).toEqual([...S.PINS]);
    expect(drawerTablet()).toContain('Lift out the tablet');
  });

  it('opens on the first lesson, and on nothing else', () => {
    six();
    expect(S.pushPage(S.INWARD)).toBe(false);
    expect(S.layTablet(S.TABLET_TURN)).toBe(false);
    expect(S.liftTablet()).toBe(true);
    for (const turn of [0, 1, 2]) expect(S.layTablet(turn)).toBe(false);
    expect(S.writeStrip([0, 1, 2], 'ash')).toBe('nothing');
    expect(S.layTablet(-1)).toBe(true);
    for (const ink of ['red', 'blue', 'green'] as const) expect(S.writeStrip([0, 1, 2], ink)).toBe('faded');
    expect(S.writeStrip([2, 3, 4], 'ash')).toBe('nothing');
    expect(S.writeStrip([0, 1], 'ash')).toBe('nothing');
    expect(S.writeStrip([2, 0, 1], 'ash')).toBe('written');
    for (const at of [1, 8, 10]) expect(S.pushPage(at)).toBe(false);
    expect(S.noteShows()).toBe(false);
    for (let i = 0; i < S.NOTICE; i++) S.wipePage();
    expect(S.noteShows()).toBe(true);
    S.resetSchool();
    expect(S.noteShows()).toBe(true);
    expect(S.pushPage(S.INWARD)).toBe(true);
    expect(S.noteShows()).toBe(false);
    S.resetSchool();
    expect(S.schoolFinds().open).toBe(true);
  });

  it('says what the engine says: the stone slid home is a Restoration', () => {
    const played = playOut({ at: { 0: 'blue', 1: 'blue', 2: 'blue' }, actions: 3, scored: [[0, 1, 2]] }, line('1>9 9>1'))!;
    expect(played.steps[1].names).toEqual(['restoration']);
  });

  it('does not take a damaged save for a finished one', () => {
    for (const bad of ['nonsense', '7', 'null', '[]', '{"open":true}', '{"fires":[[{"place":0,"to":0}]]}']) {
      save(bad);
      expect(S.schoolFinds().open).toBe(false);
      expect(S.firesLit()).toBe(0);
    }
    save({ ...OPEN, fires: [ANSWERS[0], ANSWERS[0], ANSWERS[2]], morning: true, made: ['x', 5], received: 'no', solved: ['x'], tries: 9999 });
    expect(S.firesLit()).toBe(1);
    expect(S.schoolFinds()).toMatchObject({ morning: false, made: [], received: [], solved: [], tries: 0 });
  });
});

describe('a save from before the rule for a Reflection changed', () => {
  // Good on 27 December. The last slide was a Reflection then, and is a Linked Mill now.
  const OLD_EIGHTH = line('h0>8 h0>15 8>9 h0>8 h0>10 5>13');
  // Sealed by the game of that day, both asking for a Reflection: the first can still be read.
  const TWO_SIDES = 'NINE-AdrcPUIGAAAABgEBAQEBAQAAAAEHBoAAgAGAAoAEgAWABglUd28gc2lkZXMDQWRhAKM7';
  const HIT = 'NINE-AdrcPUIFBQABAQECAQMBBAEAAAIBAQAAAAEHAoAGgAUDSGl0A0FkYQDmWA';
  const stored = () => JSON.parse(kept.get(KEY)!);
  const fires = ANSWERS.map((answer, i) => (i === 7 ? OLD_EIGHTH : answer));

  it('keeps its lamps and its morning', () => {
    save({ ...OPEN, fires, morning: true });
    expect(S.burns(7, OLD_EIGHTH).good).toBe(false);
    expect(S.firesLit()).toBe(9);
    expect(S.morning()).toBe(true);
    S.setMorning(false);
    expect(stored().fires).toEqual(fires);
  });

  it('cannot light a lamp with such an answer now, or with no answer', () => {
    save({ ...OPEN, fires: fires.slice(0, 7) });
    expect(S.lightFire(7, OLD_EIGHTH)).toBe(false);
    expect(S.firesLit()).toBe(7);
    save({ ...OPEN, fires: [...fires.slice(0, 7), []] });
    expect(S.firesLit()).toBe(7);
  });

  it('keeps the compositions that can no longer be read, and does not show them', () => {
    expect(C.decode(HIT)).toBeNull();
    save({ ...OPEN, made: [HIT, TWO_SIDES], received: [HIT], solved: [HIT] });
    expect(S.schoolFinds()).toMatchObject({ made: [TWO_SIDES], received: [], solved: [] });
    S.lightFire(0, ANSWERS[0]);
    S.dropCode(TWO_SIDES);
    expect(stored()).toMatchObject({ fires: [ANSWERS[0]], made: [HIT], received: [HIT], solved: [HIT] });
    S.resetSchool();
    expect(S.schoolFinds().made).toEqual([]);
  });
});

describe('the paper table', () => {
  it('has no ink on it but the ink a setting asks for', () => {
    expect(setOut({ at: {}, actions: 6 }).instrument.ink).toEqual([]);
    expect(setOut(FIRES[6].set).instrument.ink).toHaveLength(3);
    const quiet = playOut({ at: { 8: 'blue' }, hand: ['blue', 'blue', 'blue', 'blue', 'blue', 'blue'], actions: 6 }, line('h0>16 h0>18 h0>20 h0>22 h0>4 h0>6'))!;
    expect(quiet.steps[5].result.state.board.filter(Boolean)).toHaveLength(7);
  });
});

describe('compositions', () => {
  const simple = { name: 'One more', by: 'Ada', note: 'It’s short. ⟡', set: { board: 'classic', device: 'scribe', actions: 2, at: { 0: 'blue', 1: 'blue' }, hand: ['blue'], strip: [], relics: [], engravings: {} }, goal: { names: ['simple'] }, proof: line('h0>2') } satisfies import('../src/game/composition').Composition;

  it('come back from their codes as they went in', () => {
    expect(C.decode(C.encode(simple))).toEqual(simple);
    FIRES.forEach((fire, i) => {
      const read = C.decode(C.encode({ name: fire.name, by: '', note: '', set: fire.set, goal: fire.goal, proof: ANSWERS[i] }));
      expect(read, fire.name).not.toBeNull();
      expect(C.met(read!.goal, playOut(read!.set, read!.proof)!.steps)).toBe(true);
    });
  });

  it('can carry everything the table offers', () => {
    const all = [...C.BOARDS_ALL, ...C.DEVICES, ...C.ENGRAVINGS, ...C.NATURES, ...C.INSCRIPTIONS, ...C.TABLE_RELICS];
    expect(new Set(all).size).toBe(all.length);
    for (const board of C.BOARDS_ALL) {
      const code = C.encode({ ...simple, goal: { points: 1 }, set: { ...simple.set, board, at: { 0: 'blue', 1: 'blue' } } });
      if (board !== 'firmament') expect(C.decode(code)?.set.board, board).toBe(board);
    }
    for (const device of C.DEVICES) expect(C.decode(C.encode({ ...simple, set: { ...simple.set, device } }))?.set.device).toBe(device);
    for (const id of C.TABLE_RELICS) expect(C.decode(C.encode({ ...simple, set: { ...simple.set, relics: [id] } }))?.set.relics, id).toEqual([id]);
    for (const id of C.ENGRAVINGS) expect(C.decode(C.encode({ ...simple, set: { ...simple.set, engravings: { 20: id } } }))?.set.engravings, id).toEqual({ 20: id });
    for (const nature of C.NATURES) for (const cut of C.INSCRIPTIONS) {
      const stone = C.writeStone({ color: 'red', nature, cut, base: 25 });
      expect(C.readStone(stone)).toEqual({ color: 'red', nature, cut, base: 25 });
      expect(C.decode(C.encode({ ...simple, set: { ...simple.set, at: { ...simple.set.at, 20: stone } } }))?.set.at[20]).toBe(stone);
    }
    for (const mark of ['dormant', 'bound', 'insulated', 'red', 'blue', 'green', 'sealed'] as const) expect(C.decode(C.encode({ ...simple, set: { ...simple.set, marks: { 20: mark } } }))?.set.marks).toEqual({ 20: mark });
  });

  it('cannot be read when they are damaged, or have not been solved', () => {
    const code = C.encode(simple);
    for (const bad of ['', 'NINE-', 'hello', code.slice(0, -1), `${code}A`, code.replace('NINE-', '')]) expect(C.decode(bad)).toBeNull();
    for (let i = 5; i < code.length; i++) {
      const other = code.slice(0, i) + (code[i] === 'A' ? 'B' : 'A') + code.slice(i + 1);
      const read = C.decode(other);
      if (read) expect(C.proved(read)).toBe(true);
    }
    expect(C.decode(C.encode({ ...simple, proof: line('h0>3') }))).toBeNull();
    expect(C.decode(C.encode({ ...simple, proof: [] }))).toBeNull();
    expect(C.decode(C.encode({ ...simple, goal: {} }))).toBeNull();
    // Copied out of a letter, with the line broken.
    expect(C.decode(` ${code.slice(0, 20)}\n${code.slice(20)} `)).toEqual(simple);
  });

  // Sealed when The Midnight Oil, Empowered and The Balance still paid on replays, each for all that its solution scored.
  it.each([
    ['The First Stone and The Midnight Oil', 840, 'NINE-AdrcPUIBAgAAAQAAAAEAAAI_iOSvyAYAAYACGkZpcnN0IFN0b25lICsgTWlkbmlnaHQgT2lsAm1lAFcH'],
    ['The First Stone and Empowered', 180, 'NINE-AdrcPUIDAgAAAQABAb1yAAEAAAE_iLQBAAGAAhdGaXJzdCBTdG9uZSArIEVtcG93ZXJlZAJtZQDlZg'],
    ['The Balance and The Opposition', 90, 'NINE-AdrcsmADBgAAAQAEAQUBBgEIAgAAAQAAATAmWgABgAIUQmFsYW5jZSArIE9wcG9zaXRpb24CbWUAVGY'],
  ])('ask for what they pay now when a code is older than the scoring: %s', (_, sealed, old) => {
    const read = C.decode(old)!;
    const pays = Number(C.total(playOut(read.set, read.proof)!.steps));
    expect(pays).toBeLessThan(sealed);
    expect(read.goal).toEqual({ points: pays });
    // Only the points give way.
    expect(C.decode(C.encode({ ...read, goal: { points: pays, names: ['double'] } }))).toBeNull();

    save({ ...OPEN, made: [old] });
    const now = C.encode(read);
    expect(S.schoolFinds().made).toEqual([now]);
    expect(S.receive(old)).toBe('own');
    save({ ...OPEN, received: [old], solved: [old] });
    expect(S.schoolFinds()).toMatchObject({ received: [now], solved: [now] });
    expect(S.receive(old)).toBe('have');
  });

  it('can be sealed by a proof with more plays than actions, where a device gives some back', () => {
    const long = { ...simple, set: { ...simple.set, device: 'automaton', actions: 12, at: {}, hand: Array<string>(9).fill('blue') }, proof: line('h0>0 h0>1 h0>3 h0>5 h0>7 h0>8 h0>10 h0>12 12>13 13>12 12>13 13>12 h0>2') } satisfies import('../src/game/composition').Composition;
    expect(C.proved(long)).toBe(true);
    save(OPEN);
    const code = S.keepMade(long);
    expect(code).toBe(C.encode(long));
    S.resetSchool();
    expect(S.schoolFinds().made).toEqual([code]);
    expect(C.decode(code!)).toEqual(long);
  });

  it('are kept, received once, and solved', () => {
    const code = C.encode(simple);
    expect(S.keepMade(simple)).toBeNull();
    save(OPEN);
    expect(S.receive('nothing')).toBe('bad');
    expect(S.receive(code)).toBe('new');
    expect(S.receive(code)).toBe('have');
    expect(S.solveCode(code, [])).toBe(false);
    expect(S.solveCode(code, playOut(simple.set, simple.proof)!.steps)).toBe(true);
    S.resetSchool();
    expect(S.schoolFinds().solved).toEqual([code]);
    S.dropCode(code);
    expect(S.schoolFinds()).toMatchObject({ received: [], solved: [] });
    expect(S.keepMade(simple)).toBe(code);
    expect(S.receive(code)).toBe('own');
  });

  it('are known as one’s own when the name is cut after a space', () => {
    const by = 'Bartholomew Montgomery-Smiths Jr';
    expect(by[C.LIMITS.by - 1]).toBe(' ');
    save(OPEN);
    const code = S.keepMade({ ...simple, by: C.tidy(by, C.LIMITS.by) })!;
    expect(S.receive(code)).toBe('own');
    // Sealed before, such a code kept the space, and the same composition could lie on both shelves.
    save({ ...OPEN, made: [C.encode({ ...simple, by: by.slice(0, C.LIMITS.by) })], received: [code], solved: [code] });
    expect(S.schoolFinds()).toMatchObject({ made: [code], received: [], solved: [] });
    S.dropCode(code);
    expect(S.schoolFinds().made).toEqual([]);
  });
});

describe('the schoolroom', () => {
  it('is drawn with as many flames as there are lamps lit', () => {
    for (const lit of [0, 4, 9]) expect(schoolScene(lit, lit === 9).match(/below-flame/g)?.length ?? 0).toBe(lit);
    for (const art of [schoolScene(9, true), schoolScene(0, false), morningStudy().front, morningStudy().him, tabletArt({ sight: true, label: 'x' })]) expect(art).not.toMatch(/NaN|undefined/);
  });

  it('shows the last page and the morning only at the end', () => {
    save(OPEN);
    expect(schoolMarkup(1)).not.toContain('school-ending');
    save({ ...OPEN, fires: ANSWERS });
    expect(schoolMarkup(1)).toContain('school-ending');
    expect(schoolMarkup(1)).toContain('school-morning');
  });
});
