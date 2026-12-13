import { describe, expect, it } from 'vitest';
import type { InstrumentId } from '../src/game/types';
import {
  HEARTH_SONG,
  CHORDS,
  MANNERS,
  SHOPKEEPER_TUNE,
  compose,
  fit,
  motto,
  sceneKey,
  sceneOf,
  type Bar,
  type Scene,
  type Whereabouts,
} from '../src/score';
import type { Tier } from '../src/strain';

const INSTRUMENTS: InstrumentId[] = ['astrolabe', 'carillon', 'balance', 'automaton', 'prism', 'reckoner'];
const TIERS: Tier[] = [0, 1, 2, 3, 4];
/** D major's pitch classes: D E F# G A B C#. */
const D_MAJOR = new Set([2, 4, 6, 7, 9, 11, 1]);

const scene = (over: Partial<Scene>): Scene => ({ kind: 'table', instrument: 'astrolabe', measure: 1, omen: false, beyond: false, tender: false, ...over });

function bars(of: Scene, count: number, tier: Tier = 0, seed = 3, listening = false): Bar[] {
  const composer = compose(of, seed);
  return Array.from({ length: count }, () => composer.next({ tier, listening }));
}

const length = (melody: [number, number][]) => melody.reduce((sum, [, ticks]) => sum + ticks, 0);

describe('the tunes', () => {
  it('the Hearth Song is nine bars of three-four, one to each night, every bar full, in D major, over chords the score knows', () => {
    expect(HEARTH_SONG).toHaveLength(9);
    for (const bar of HEARTH_SONG) {
      expect(length(bar.melody)).toBe(6);
      expect(CHORDS[bar.chord]).toBeDefined();
      for (const [pitch] of bar.melody) expect(D_MAJOR.has(pitch % 12)).toBe(true);
    }
    // It ends at home, on D.
    expect(HEARTH_SONG[8].chord).toBe('D');
    expect(HEARTH_SONG[8].melody.at(-1)![0] % 12).toBe(2);
  });

  it("the Shopkeeper's tune is eight bars of six-eight, ending on D", () => {
    expect(SHOPKEEPER_TUNE).toHaveLength(8);
    for (const bar of SHOPKEEPER_TUNE) {
      expect(length(bar.melody)).toBe(6);
      expect(CHORDS[bar.chord]).toBeDefined();
    }
    expect(SHOPKEEPER_TUNE[7].melody[0][0] % 12).toBe(2);
  });
});

describe('where the music is', () => {
  const where = (over: Partial<Whereabouts>): Whereabouts => ({
    prelude: false, screen: 'play', phase: 'playing', instrument: 'carillon', round: 2, endless: false, omen: false, omenPage: false, record: false, ...over,
  });

  it('follows the practitioner from the study to the table, the Workshop and the closing record', () => {
    expect(sceneOf(where({ prelude: true })).kind).toBe('silent');
    for (const screen of ['title', 'intro', 'select', 'codex', 'settings']) expect(sceneOf(where({ screen, phase: null })).kind).toBe('study');
    expect(sceneOf(where({})).kind).toBe('table');
    expect(sceneOf(where({ omen: true, omenPage: true })).kind).toBe('omen');
    expect(sceneOf(where({ omen: true })).kind).toBe('table');
    expect(sceneOf(where({ phase: 'shop' })).kind).toBe('workshop');
    expect(sceneOf(where({ phase: 'shop', record: true })).kind).toBe('table');
    expect(sceneOf(where({ phase: 'victory' })).kind).toBe('victory');
    expect(sceneOf(where({ screen: 'victory', phase: 'victory' })).kind).toBe('victory');
    expect(sceneOf(where({ screen: 'beyond', phase: 'victory' })).kind).toBe('victory');
    expect(sceneOf(where({ screen: 'defeat', phase: 'defeat' })).kind).toBe('defeat');
  });

  it('knows the Workshop before the Ninth, and the table beyond it', () => {
    expect(sceneOf(where({ phase: 'shop', round: 8 })).tender).toBe(true);
    expect(sceneOf(where({ phase: 'shop', round: 7 })).tender).toBe(false);
    expect(sceneOf(where({ phase: 'shop', round: 8, endless: true })).tender).toBe(false);
    expect(sceneOf(where({ round: 10 })).beyond).toBe(true);
    expect(sceneOf(where({ round: 3, endless: true })).beyond).toBe(true);
  });

  it('starts a new piece for a new place or Measure, and not for anything else', () => {
    expect(sceneKey(scene({ measure: 2 }))).not.toBe(sceneKey(scene({ measure: 3 })));
    expect(sceneKey(scene({}))).not.toBe(sceneKey(scene({ kind: 'workshop' })));
    expect(sceneKey(scene({ kind: 'study', measure: 4 }))).toBe(sceneKey(scene({ kind: 'study', measure: 7, instrument: 'prism' })));
    expect(sceneKey(scene({ kind: 'workshop', measure: 2 }))).toBe(sceneKey(scene({ kind: 'workshop', measure: 5 })));
  });
});

describe('the score, bar by bar', () => {
  const every: Scene[] = [
    scene({ kind: 'study' }),
    ...INSTRUMENTS.flatMap((instrument) => [1, 3, 6, 7, 9].map((measure) => scene({ instrument, measure, omen: measure % 3 === 0 }))),
    ...INSTRUMENTS.map((instrument) => scene({ instrument, measure: 11, beyond: true })),
    scene({ kind: 'omen', omen: true, measure: 3 }),
    scene({ kind: 'workshop' }),
    scene({ kind: 'workshop', measure: 8, tender: true }),
    scene({ kind: 'workshop', measure: 10, beyond: true }),
    ...INSTRUMENTS.map((instrument) => scene({ kind: 'victory', instrument })),
    scene({ kind: 'defeat' }),
  ];

  it('writes playable bars for every scene at every strain: notes inside the bar, in range and not too many', () => {
    const problems: string[] = [];
    const check = (ok: boolean, what: string) => { if (!ok && problems.length < 20) problems.push(what); };
    for (const of of every) {
      for (const tier of TIERS) {
        for (const bar of bars(of, 30, tier)) {
          const where = `${sceneKey(of)} tier ${tier} ${bar.section} ${bar.chord}`;
          check(bar.ticks === 6 && bar.tick > 0.2 && bar.tick < 0.6 && bar.level > 0, `${where}: timing`);
          check(bar.notes.length <= 48, `${where}: ${bar.notes.length} notes`);
          check(!!CHORDS[bar.chord], `${where}: unknown chord`);
          for (const note of bar.notes) {
            check(note.at >= 0 && note.at < 6 && note.dur > 0, `${where}: ${note.voice} at ${note.at}`);
            check(note.midi >= 36 && note.midi <= 100, `${where}: ${note.voice} pitch ${note.midi}`);
            check(note.gain > 0 && note.gain <= 2 && Math.abs(note.pan) <= 1, `${where}: ${note.voice} level ${note.gain} pan ${note.pan}`);
          }
        }
      }
    }
    expect(problems).toEqual([]);
  });

  it('keeps to D major, the Crescendo key, everywhere but beyond the Ninth and the Shopkeeper’s one G sharp', () => {
    const problems: string[] = [];
    for (const of of every) {
      if (of.beyond) continue;
      for (const tier of TIERS) {
        for (const bar of bars(of, 40, tier)) {
          for (const note of bar.notes) {
            if (note.voice === 'tick') continue;
            const pc = note.midi % 12;
            const mischief = of.kind === 'workshop' && pc === 8 && bar.section === 'tune';
            if (!D_MAJOR.has(pc) && !mischief) problems.push(`${sceneKey(of)} ${bar.section} ${bar.chord} ${note.voice} ${note.midi}`);
          }
        }
      }
    }
    expect(problems.slice(0, 10)).toEqual([]);
  });

  it('only listens while an action is played out: an open fifth on D, which no string of the ladder can clash with', () => {
    for (const of of every.filter((s) => s.kind !== 'omen')) {
      for (const bar of bars(of, 6, 4, 5, true)) {
        expect(bar.section).toBe('listening');
        expect(bar.notes.map((note) => note.midi % 12).sort()).toEqual([2, 9]);
      }
    }
  });

  it('grows fuller as the board stirs', () => {
    const count = (tier: Tier) => bars(scene({ instrument: 'carillon', measure: 4 }), 120, tier, 11).reduce((sum, bar) => sum + bar.notes.length, 0);
    const counts = TIERS.map(count);
    for (let i = 1; i < counts.length; i++) expect(counts[i]).toBeGreaterThan(counts[i - 1]);
  });

  it("gives each Measure its own bar of the song as a motif, in that bar's rhythm", () => {
    for (let measure = 1; measure <= 9; measure++) {
      const rhythm = HEARTH_SONG[measure - 1].melody.map(([, ticks]) => ticks).join(',');
      const motifs = bars(scene({ measure }), 80, 1, measure).filter((bar) => bar.section === 'motif');
      const leads = motifs.map((bar) => bar.notes.filter((note) => note.voice === MANNERS.astrolabe.lead && note.rank === 0));
      const heard = leads.filter((notes) => notes.length === HEARTH_SONG[measure - 1].melody.length).map((notes) => {
        const at = notes.map((note) => note.at);
        return at.map((tick, i) => (at[i + 1] ?? 6) - tick).join(',');
      });
      expect(heard.length, `Measure ${measure}`).toBeGreaterThan(0);
      expect(heard).toContain(rhythm);
    }
  });

  it('plays the whole song at the Ninth, and the study and the closing record play it on through', () => {
    for (const of of [scene({ measure: 9, omen: true }), scene({ kind: 'study' }), scene({ kind: 'victory', instrument: 'prism' })]) {
      const sections = bars(of, 40, 1).map((bar) => bar.section);
      const first = sections.indexOf('song');
      expect(first).toBeGreaterThanOrEqual(0);
      expect(sections.slice(first, first + 9).every((section) => section === 'song')).toBe(true);
    }
  });

  it('never lets the song finish after a defeat, as on the night of the Black Sun', () => {
    const played = bars(scene({ kind: 'defeat' }), 44, 0);
    let run = 0;
    for (const bar of played) {
      run = bar.section === 'song' ? run + 1 : 0;
      expect(run).toBeLessThanOrEqual(8);
    }
    expect(played.some((bar) => bar.section === 'song')).toBe(true);
  });

  it('beyond the Ninth, loses notes and leans on chords a little out of true', () => {
    const beyond = bars(scene({ measure: 12, beyond: true }), 120, 2, 21);
    expect(beyond.some((bar) => bar.chord === 'E/D' || bar.chord === 'C/D')).toBe(true);
    expect(beyond.some((bar) => bar.notes.some((note) => note.detune))).toBe(true);
  });
});

describe('fitting a motif to a chord', () => {
  it('moves it within the key until it starts on a chord tone, and eases every beat onto one', () => {
    for (const bar of HEARTH_SONG) {
      for (const chord of ['D', 'Bm', 'G', 'A', 'Em7', 'F#m', 'Gmaj7', 'A/C#']) {
        const fitted = fit(bar.melody, chord);
        const tones = new Set([CHORDS[chord].root, CHORDS[chord].bass, ...CHORDS[chord].tones].map((m) => m % 12));
        expect(fitted.map(([, ticks]) => ticks)).toEqual(bar.melody.map(([, ticks]) => ticks));
        let tick = 0;
        for (const [pitch, ticks] of fitted) {
          if (tick % 2 === 0) expect(tones.has(pitch % 12), `${chord} ${pitch}`).toBe(true);
          tick += ticks;
        }
      }
    }
  });

  it('bends a G to the G sharp of the ash chord E over D', () => {
    const fitted = fit([[67, 2], [69, 2], [71, 2]], 'E/D');
    expect(fitted.some(([pitch]) => pitch % 12 === 7)).toBe(false);
  });
});

describe('the mottos', () => {
  it('play each device in its own lead voice', () => {
    for (const instrument of INSTRUMENTS) {
      const played = motto(instrument);
      expect(played).toHaveLength(2);
      expect(played.flatMap((bar) => bar.notes).some((note) => note.voice === MANNERS[instrument].lead)).toBe(true);
    }
  });
});
