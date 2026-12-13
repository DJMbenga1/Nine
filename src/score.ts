import type { InstrumentId } from './game/types';
import type { Tier } from './strain';

/**
 * The score: what the music plays, bar by bar. This file has no page and no sound. It only writes the
 * notes; `src/music.ts` plays them in the game's own voices.
 *
 * Everything grows from one tune: the Hearth Song, which the schools say the Magi sang at the fire
 * temple, nine bars long, one to each night of the rite (docs/lore.md). The study hears it whole on the music box. At the table each
 * Measure carries its own bar of it as a motif, worked over the chords and now and then quoted with the
 * phrase around it; the Ninth plays the whole song, and the closing record plays it again in the
 * practitioner's own device. Up the stair the Shopkeeper has a tune of his own, in a lilting six-eight.
 * Beyond the Ninth, where no manuscript goes, the song's bars come back with notes missing, over chords
 * a little out of true. After a defeat it never reaches its last bar: the line that would have finished
 * it is never laid. The song is never named in play.
 *
 * It keeps to D major, the key of the Crescendo's strings, so a scoring action always lands in tune with
 * what is playing. While an action is played out the music only listens: an open fifth on D and A,
 * which nothing on the pentatonic ladder can clash with.
 */

export type Voice = 'guitar' | 'bass' | 'box' | 'bell' | 'glass' | 'organ' | 'reed' | 'chime' | 'tick';

export interface Note {
  voice: Voice;
  midi: number;
  /** When it starts, in ticks (eighth notes) from the start of the bar. */
  at: number;
  /** How long it is held, in ticks. Plucked and struck voices ring on in their own time. */
  dur: number;
  /** 0 to 1, before the voice's own level. */
  gain: number;
  pan: number;
  /** Cents. */
  detune?: number;
  /** How bright: a string picked near the bridge, an organ's stops pulled out. 0 to 1. */
  tone?: number;
  /** Vibrato or tremolo, in cents: a comb wound far too tight. */
  warble?: number;
  /** 0 the bed (pad, bass, melody), 1 the accompaniment, 2 an ornament: in a crowd, ornaments go first. */
  rank: 0 | 1 | 2;
}

export interface Bar {
  /** Seconds per tick. */
  tick: number;
  ticks: number;
  notes: Note[];
  /** Seconds of looseness in the playing. Clockwork has none. */
  humanize: number;
  /** The scene's own loudness, so the Workshop is quieter than the table and the Ninth a little fuller. */
  level: number;
  /** For checks and the debug panel. */
  chord: string;
  section: string;
}

export type SceneKind = 'silent' | 'study' | 'table' | 'omen' | 'workshop' | 'victory' | 'defeat';

export interface Scene {
  kind: SceneKind;
  instrument: InstrumentId;
  /** The Measure in hand (or just kept), 1 to 9 and on past the Ninth. */
  measure: number;
  /** This Measure carries an Omen. */
  omen: boolean;
  /** Past the Ninth. */
  beyond: boolean;
  /** The Workshop before the Ninth: quieter, and tender. */
  tender: boolean;
}

/** What changes from bar to bar without changing the piece. */
export interface Live {
  tier: Tier;
  /** An action is being played out: the music steps back and only listens. */
  listening: boolean;
}

/** Where the practitioner is, as much as the music needs to know. */
export interface Whereabouts {
  /** The opening film is showing: it has its own sound. */
  prelude: boolean;
  screen: string;
  phase: string | null;
  instrument: InstrumentId;
  round: number;
  endless: boolean;
  omen: boolean;
  /** The Omen's page is open over the table. */
  omenPage: boolean;
  /** The record of a Measure just kept lies over its board. */
  record: boolean;
}

export function sceneOf(where: Whereabouts): Scene {
  const beyond = where.endless || where.round > 9;
  const base = { instrument: where.instrument, measure: Math.max(1, where.round), omen: where.omen, beyond, tender: false };
  const scene = (kind: SceneKind, extra: Partial<Scene> = {}): Scene => ({ ...base, kind, ...extra });
  if (where.prelude) return scene('silent');
  if (where.screen === 'victory' || where.screen === 'beyond') return scene('victory');
  if (where.screen === 'defeat') return scene('defeat');
  if (where.screen !== 'play' || !where.phase) return scene('study');
  if (where.phase === 'victory') return scene('victory');
  if (where.phase === 'defeat') return scene('defeat');
  if (where.phase === 'shop') return where.record ? scene('table') : scene('workshop', { tender: where.round === 8 && !beyond });
  return where.omenPage ? scene('omen') : scene('table');
}

/** Two scenes with the same key are the same piece, played on: only a new key starts a new one. */
export function sceneKey(scene: Scene): string {
  switch (scene.kind) {
    case 'table': return `table:${scene.instrument}:${scene.measure}:${scene.omen}:${scene.beyond}`;
    case 'workshop': return `workshop:${scene.tender}:${scene.beyond}`;
    case 'victory': return `victory:${scene.instrument}`;
    case 'omen': return `omen:${scene.measure}`;
    default: return scene.kind;
  }
}

/* ───────────── the key, the chords and the tunes ───────────── */

/** D major, in semitones above D. */
const SCALE = [0, 2, 4, 5, 7, 9, 11];
const D3 = 50;

/** The diatonic step of a pitch, counted from D3, or null if it is not in the key. */
export function degreeOf(midi: number): number | null {
  const rel = midi - D3;
  const octave = Math.floor(rel / 12);
  const index = SCALE.indexOf(((rel % 12) + 12) % 12);
  return index < 0 ? null : octave * 7 + index;
}

export function pitchOf(degree: number): number {
  const octave = Math.floor(degree / 7);
  return D3 + octave * 12 + SCALE[((degree % 7) + 7) % 7];
}

interface Chord {
  root: number;
  bass: number;
  /** A guitar's voicing, low to high. */
  tones: number[];
}

/** Every chord the score uses. The last three are the ash chords, heard only beyond the Ninth. */
export const CHORDS: Record<string, Chord> = {
  D: { root: 38, bass: 38, tones: [50, 57, 62, 66] },
  'D/F#': { root: 38, bass: 42, tones: [50, 57, 62, 66] },
  'D/A': { root: 38, bass: 45, tones: [50, 57, 62, 66] },
  Bm: { root: 47, bass: 47, tones: [54, 59, 62, 66] },
  Bm7: { root: 47, bass: 47, tones: [54, 57, 62, 66] },
  G: { root: 43, bass: 43, tones: [50, 55, 59, 62] },
  Gmaj7: { root: 43, bass: 43, tones: [50, 55, 59, 66] },
  A: { root: 45, bass: 45, tones: [52, 57, 61, 64] },
  Asus: { root: 45, bass: 45, tones: [52, 57, 62, 64] },
  A7: { root: 45, bass: 45, tones: [52, 55, 61, 64] },
  'A/C#': { root: 45, bass: 49, tones: [52, 57, 61, 64] },
  Em: { root: 40, bass: 40, tones: [52, 55, 59, 64] },
  Em7: { root: 40, bass: 40, tones: [50, 55, 59, 64] },
  'F#m': { root: 42, bass: 42, tones: [54, 57, 61, 66] },
  D5: { root: 38, bass: 38, tones: [50, 57, 62, 69] },
  'E/D': { root: 40, bass: 38, tones: [52, 56, 59, 64] },
  'C/D': { root: 36, bass: 38, tones: [48, 55, 60, 64] },
};

/** Pitch classes outside the key, by the in-key note a melody bends to meet them. */
const ALTERED: Record<string, [from: number, to: number][]> = {
  'E/D': [[7, 8]],
  'C/D': [[1, 0]],
};

/** [pitch, ticks]; a pitch of 0 is a rest. */
export type Phrase = [number, number][];

interface SongBar {
  chord: string;
  melody: Phrase;
}

/**
 * The Hearth Song: a slow song in three-four, nine bars long, one to each night of the rite. An asking
 * phrase of four bars and an answer of five; the answer starts as the asking phrase a third higher and
 * climbs to the E before it settles home.
 */
export const HEARTH_SONG: SongBar[] = [
  { chord: 'D', melody: [[69, 3], [71, 1], [69, 2]] },
  { chord: 'Bm', melody: [[66, 4], [62, 2]] },
  { chord: 'G', melody: [[64, 2], [66, 2], [67, 2]] },
  { chord: 'A', melody: [[69, 2], [66, 1], [64, 3]] },
  { chord: 'F#m', melody: [[73, 3], [74, 1], [73, 2]] },
  { chord: 'G', melody: [[71, 4], [67, 2]] },
  { chord: 'Em7', melody: [[69, 2], [71, 2], [74, 2]] },
  { chord: 'A', melody: [[76, 3], [74, 1], [73, 2]] },
  { chord: 'D', melody: [[74, 2], [69, 1], [66, 1], [62, 2]] },
];

/** The Shopkeeper's tune, in a lilting six-eight: he hums it while he dusts. */
export const SHOPKEEPER_TUNE: SongBar[] = [
  { chord: 'G', melody: [[74, 2], [71, 1], [67, 2], [71, 1]] },
  { chord: 'D/F#', melody: [[69, 3], [66, 2], [69, 1]] },
  { chord: 'Em', melody: [[67, 2], [64, 1], [67, 2], [71, 1]] },
  { chord: 'A', melody: [[69, 5], [0, 1]] },
  { chord: 'G', melody: [[74, 2], [76, 1], [74, 2], [71, 1]] },
  { chord: 'D', melody: [[69, 2], [71, 1], [69, 2], [66, 1]] },
  { chord: 'A7', melody: [[67, 2], [66, 1], [64, 2], [61, 1]] },
  { chord: 'D', melody: [[62, 3], [0, 3]] },
];

/** Now and then his sixth bar slips through a G sharp, as the music box's comb does: a little mischief. */
const SHOPKEEPER_MISCHIEF: Phrase = [[69, 2], [68, 1], [69, 2], [66, 1]];

/* ───────────── accompaniment ───────────── */

type Part = number | 'b' | 'b5' | 'b8';
type Pattern = [tick: number, parts: Part[], gain: number][];

/** How the guitar picks a bar: 'b' the bass, 'b5' and 'b8' its fifth and octave, numbers the voicing. */
const PATTERNS = {
  /** Bass, then two quarter notes. */
  rock: [[0, ['b'], 1], [2, [1], 0.7], [4, [2], 0.7]],
  /** A lullaby's rock: bass, then two soft dyads. */
  waltz: [[0, ['b'], 1], [2, [1, 2], 0.55], [4, [1, 2], 0.5]],
  /** Eighths up the chord and back. */
  up: [[0, ['b'], 1], [1, [0], 0.55], [2, [1], 0.62], [3, [2], 0.58], [4, [3], 0.64], [5, [2], 0.52]],
  wave: [[0, ['b'], 1], [1, [1], 0.55], [2, [2], 0.6], [3, [3], 0.64], [4, [2], 0.56], [5, [1], 0.5]],
  /** Thumb and fingers crossing. */
  travis: [[0, ['b'], 1], [1, [2], 0.52], [2, [0], 0.66], [3, [3], 0.55], [4, [1], 0.62], [5, [2], 0.48]],
  /** Open fifths and octaves: a wide sky. */
  fifths: [[0, ['b'], 1], [2, ['b5'], 0.6], [3, [3], 0.48], [4, ['b8'], 0.58]],
  /** Six-eight: oom, pah, pah, and the fifth. */
  lilt: [[0, ['b'], 1], [1, [1, 2], 0.42], [2, [1, 2], 0.34], [3, ['b5'], 0.8], [4, [1, 2], 0.42], [5, [1, 2], 0.34]],
  /** Six-eight, gentler. */
  sway: [[0, ['b'], 0.9], [2, [1, 2, 3], 0.42], [3, ['b5'], 0.6], [5, [1, 2], 0.36]],
  /** A breath: the bass alone. */
  sparse: [[0, ['b'], 0.85]],
  /** One strum. */
  strum: [[0, ['b', 0, 1, 2, 3], 0.55]],
} satisfies Record<string, Pattern>;

type PatternName = keyof typeof PATTERNS;

/** Each device plays the song in its own voice, with its own habits. */
interface Manner {
  lead: Voice;
  /** Semitones above the song's own register. */
  octave: number;
  pattern: PatternName;
  /** The pattern once the board hums. */
  busy: PatternName;
  /** The Balance: every note answered a third below, from the other side. */
  mirror?: boolean;
  /** The Prism: every note split in two, slightly apart. */
  chorus?: boolean;
  /** The Carillon: every third note wakes the whole peal. Its bells are tuned to Pythagoras's ratios. */
  peal?: boolean;
  /** The Astrolabe: long notes ring a harmonic far above. */
  sparkle?: boolean;
  /** The Automaton: the mechanism ticks, and nothing is loose. */
  clockwork?: boolean;
  /** The Reckoner: the bass counts every beat, as the Magi counted the nights on it. */
  counting?: boolean;
}

export const MANNERS: Record<InstrumentId, Manner> = {
  astrolabe: { lead: 'glass', octave: 0, pattern: 'fifths', busy: 'wave', sparkle: true },
  carillon: { lead: 'bell', octave: 12, pattern: 'waltz', busy: 'up', peal: true },
  balance: { lead: 'guitar', octave: 12, pattern: 'rock', busy: 'wave', mirror: true },
  automaton: { lead: 'box', octave: 12, pattern: 'up', busy: 'up', clockwork: true },
  prism: { lead: 'guitar', octave: 12, pattern: 'travis', busy: 'travis', chorus: true },
  reckoner: { lead: 'reed', octave: 0, pattern: 'rock', busy: 'up', counting: true },
};

const PLAIN: Manner = { lead: 'box', octave: 12, pattern: 'waltz', busy: 'up' };

/* ───────────── the moods of the table ───────────── */

type Mood = 'warm' | 'watchful' | 'tender' | 'final' | 'ash';

const MOODS: Record<Mood, { tick: number; pools: string[][] }> = {
  warm: { tick: 0.34, pools: [['D', 'Bm', 'G', 'A'], ['D', 'G', 'D/F#', 'A'], ['G', 'D/F#', 'Em7', 'A'], ['D', 'A/C#', 'Bm', 'G']] },
  watchful: { tick: 0.36, pools: [['Bm', 'G', 'D', 'A'], ['Bm', 'Em7', 'G', 'F#m'], ['Em', 'Bm', 'G', 'Asus'], ['Bm', 'F#m', 'G', 'A']] },
  tender: { tick: 0.37, pools: [['G', 'A', 'F#m', 'Bm'], ['Gmaj7', 'A', 'D', 'Bm7'], ['Em7', 'A', 'D/F#', 'G'], ['G', 'D/F#', 'Em7', 'Asus']] },
  final: { tick: 0.4, pools: [['Bm', 'G', 'D', 'A'], ['G', 'A', 'Bm', 'Bm'], ['Em7', 'A', 'D', 'D']] },
  ash: { tick: 0.42, pools: [['D5', 'E/D', 'D5', 'C/D'], ['D5', 'C/D', 'G', 'D5'], ['Bm', 'E/D', 'Bm', 'D5']] },
};

/** Early Measures are warm; from the third the table is watchful; the last before the Ninth tender. */
export function moodOf(scene: Scene): Mood {
  if (scene.beyond) return 'ash';
  const m = scene.measure;
  if (m >= 9) return 'final';
  if (m >= 7) return 'tender';
  if (m === 3 || m === 6) return 'watchful';
  return 'warm';
}

/* ───────────── planning: which bars come next ───────────── */

type Section = 'intro' | 'bed' | 'motif' | 'song' | 'breath' | 'tune' | 'drone' | 'swell' | 'motto';

interface Plan {
  chord: string;
  section: Section;
  melody?: Phrase;
  lead?: Voice;
  octave?: number;
  pattern?: PatternName;
}

export type Random = () => number;

/** A small seeded generator, so a test can hear the same bars twice. Cosmetic: never the game's seed. */
export function seeded(seed: number): Random {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function chordTones(name: string): Set<number> {
  const chord = CHORDS[name];
  return new Set([chord.root, chord.bass, ...chord.tones].map((m) => m % 12));
}

/**
 * A motif moved, step by step within the key, until its first note sits in the chord; then each note
 * on a beat that still rubs is eased to the nearest chord tone, and the ash chords bend what they must.
 */
export function fit(melody: Phrase, chord: string, strong: (tick: number) => boolean = (tick) => tick % 2 === 0): Phrase {
  const tones = chordTones(chord);
  const first = melody.find(([m]) => m > 0);
  const d0 = first ? degreeOf(first[0]) : null;
  let shift = 0;
  if (d0 != null) {
    for (const k of [0, -1, 1, -2, 2, -3, 3]) {
      if (tones.has(pitchOf(d0 + k) % 12)) {
        shift = k;
        break;
      }
    }
  }
  let tick = 0;
  return melody.map(([m, len]) => {
    const at = tick;
    tick += len;
    if (m <= 0) return [m, len];
    const d = degreeOf(m);
    if (d == null) return [m, len];
    let pitch = pitchOf(d + shift);
    if (strong(at) && !tones.has(pitch % 12)) {
      const near = [pitchOf(d + shift - 1), pitchOf(d + shift + 1)].find((p) => tones.has(p % 12));
      if (near != null) pitch = near;
    }
    for (const [from, to] of ALTERED[chord] ?? []) {
      if (pitch % 12 === from) pitch += to - from;
    }
    return [pitch, len];
  });
}

/** The same notes, the other way round, keeping the rhythm. */
function retrograde(melody: Phrase): Phrase {
  const pitches = melody.map(([m]) => m).reverse();
  return melody.map(([, len], i) => [pitches[i], len]);
}

/** The motif's last note, held. */
function echo(melody: Phrase): Phrase {
  const last = [...melody].reverse().find(([m]) => m > 0);
  return last ? [[0, 2], [last[0], 4]] : [];
}

function planTable(scene: Scene, cycle: number, random: Random): Plan[] {
  const mood = moodOf(scene);
  const { pools } = MOODS[mood];
  const pick = <T>(list: readonly T[]): T => list[Math.floor(random() * list.length)];
  const manner = MANNERS[scene.instrument];
  const lead = { lead: manner.lead, octave: manner.octave };
  const index = scene.beyond ? Math.floor(random() * 9) : Math.min(9, Math.max(1, scene.measure)) - 1;
  const motif = HEARTH_SONG[index].melody;
  const bars = (chords: string[], section: Section): Plan[] => chords.map((chord) => ({ chord, section }));

  if (cycle === 0) return bars(mood === 'ash' ? ['D5', 'D5'] : [HEARTH_SONG[index].chord, pick(pools)[1]], 'intro');

  const motifSection = (): Plan[] => {
    const chords = pick(pools);
    const turn = random();
    const second = turn < 0.3 ? retrograde(motif) : motif;
    return [
      { chord: chords[0], section: 'motif', melody: fit(motif, chords[0]), ...lead },
      { chord: chords[1], section: 'motif', melody: random() < 0.5 ? echo(fit(motif, chords[0])) : undefined, ...lead },
      { chord: chords[2], section: 'motif', melody: fit(second, chords[2]), ...lead },
      { chord: chords[3], section: 'motif', melody: random() < 0.4 ? echo(fit(second, chords[3])) : undefined, ...lead },
    ];
  };
  // The song is quoted a whole phrase at a time, the one that holds this Measure's bar: the asking
  // phrase ends open on A, and the breath after it comes home; the answer ends at home itself.
  const songSection = (): Plan[] => {
    const from = mood === 'final' || index < 4 ? 0 : 4;
    const to = mood === 'final' || index >= 4 ? 9 : 4;
    return HEARTH_SONG.slice(from, to).map((bar) => ({ chord: bar.chord, section: 'song' as const, melody: bar.melody, ...lead }));
  };
  const breath = (): Plan[] => bars(pick(pools).slice(0, 2), 'breath');
  const bed = (): Plan[] => bars(pick(pools), 'bed');

  if (mood === 'final') return [...songSection(), ...bed(), ...motifSection(), ...breath()];
  if (mood === 'ash') return [...motifSection(), ...bed(), ...breath(), ...(random() < 0.5 ? breath() : [])];
  // The song itself comes round more often as the Attempt goes on.
  const quote = random() < 0.18 + scene.measure * 0.06;
  return [...motifSection(), ...bed(), ...(quote ? songSection() : motifSection()), ...breath()];
}

function planWorkshop(scene: Scene, cycle: number, random: Random): Plan[] {
  if (cycle === 0) return [{ chord: 'G', section: 'intro' }, { chord: 'D/F#', section: 'intro' }];
  const pick = <T>(list: readonly T[]): T => list[Math.floor(random() * list.length)];
  // Every other time round he hums it himself, an octave down, on the reed.
  const humming = !scene.tender && cycle % 2 === 0;
  const tune = SHOPKEEPER_TUNE.map((bar, i): Plan => ({
    chord: bar.chord,
    section: 'tune',
    melody: i === 5 && random() < 0.4 ? SHOPKEEPER_MISCHIEF : bar.melody,
    lead: humming ? 'reed' : 'box',
    octave: humming ? 0 : 12,
  }));
  const pools = [['G', 'D/F#', 'Em', 'A'], ['G', 'A', 'D', 'Bm'], ['Em7', 'A', 'D', 'G'], ['D', 'G', 'A', 'D']];
  const bed = pick(pools).map((chord): Plan => ({ chord, section: 'bed' }));
  const breath = pick(pools).slice(0, scene.tender ? 3 : 2).map((chord): Plan => ({ chord, section: 'breath' }));
  return [...tune, ...bed, ...breath];
}

function planStudy(_scene: Scene, cycle: number, random: Random): Plan[] {
  if (cycle === 0) return [{ chord: 'D', section: 'intro' }, { chord: 'G', section: 'intro' }];
  const leads: [Voice, number][] = [['box', 12], ['guitar', 12], ['glass', 0]];
  const [lead, octave] = leads[(cycle - 1) % leads.length];
  const song = HEARTH_SONG.map((bar): Plan => ({ chord: bar.chord, section: 'song', melody: bar.melody, lead, octave }));
  const pools = MOODS.warm.pools;
  const chords = pools[Math.floor(random() * pools.length)];
  const fragment = HEARTH_SONG[Math.floor(random() * 9)].melody;
  const interlude = chords.map((chord, i): Plan => ({
    chord,
    section: 'bed',
    ...(i === 1 ? { melody: fit(fragment, chord), lead: 'guitar' as const, octave: 0 } : {}),
  }));
  return [...song, ...interlude, { chord: 'G', section: 'breath' }, { chord: 'A', section: 'breath' }];
}

function planVictory(scene: Scene, cycle: number, random: Random): Plan[] {
  const manner = MANNERS[scene.instrument];
  const [lead, octave]: [Voice, number] = cycle % 2 === 0 ? [manner.lead, manner.octave] : ['box', 12];
  const song = HEARTH_SONG.map((bar): Plan => ({ chord: bar.chord, section: 'song', melody: bar.melody, lead, octave }));
  const chords = MOODS.warm.pools[Math.floor(random() * MOODS.warm.pools.length)];
  return [...song, ...chords.map((chord): Plan => ({ chord, section: 'bed' })), { chord: 'D', section: 'breath' }];
}

function planDefeat(): Plan[] {
  // The song, and the last bar never comes, as on the night of the Black Sun: it falls to B minor and waits.
  const song = HEARTH_SONG.slice(0, 8).map((bar): Plan => ({ chord: bar.chord, section: 'song', melody: bar.melody, lead: 'guitar', octave: 0, pattern: 'sparse' }));
  return [...song, ...['Bm', 'G', 'Bm'].map((chord): Plan => ({ chord, section: 'breath' }))];
}

function planOmen(cycle: number): Plan[] {
  // The fires gutter: a long low swell, then the drone it leaves behind.
  if (cycle === 0) return [{ chord: 'D5', section: 'swell' }];
  return [{ chord: 'D5', section: 'drone' }, { chord: 'D5', section: 'drone' }];
}

function plan(scene: Scene, cycle: number, random: Random): Plan[] {
  switch (scene.kind) {
    case 'table': return planTable(scene, cycle, random);
    case 'workshop': return planWorkshop(scene, cycle, random);
    case 'victory': return planVictory(scene, cycle, random);
    case 'defeat': return planDefeat();
    case 'omen': return planOmen(cycle);
    default: return planStudy(scene, cycle, random);
  }
}

/* ───────────── rendering a planned bar into notes ───────────── */

interface Style {
  tick: number;
  level: number;
  manner: Manner;
  /** The tier the arrangement is played at: the table follows the board, elsewhere it is fixed. */
  tier: Tier;
  /** Six-eight rather than three-four. */
  compound: boolean;
  /** The Omen's manner over the table: a low drone and glass in the pad. */
  dark: boolean;
  ash: boolean;
}

function styleOf(scene: Scene, live: Live): Style {
  const ash = scene.beyond && scene.kind !== 'study' && scene.kind !== 'victory' && scene.kind !== 'defeat';
  switch (scene.kind) {
    case 'table': {
      const dark = scene.omen && !scene.beyond;
      const mood = moodOf(scene);
      return { tick: MOODS[mood].tick * (dark ? 1.08 : 1), level: mood === 'final' ? 0.82 : dark ? 0.88 : 1, manner: MANNERS[scene.instrument], tier: live.tier, compound: false, dark, ash };
    }
    case 'workshop':
      return { tick: scene.tender ? 0.3 : 0.25, level: scene.tender ? 0.58 : 0.74, manner: { ...PLAIN, pattern: scene.tender ? 'sway' : 'lilt', busy: scene.tender ? 'sway' : 'lilt' }, tier: scene.tender ? 0 : 1, compound: true, dark: false, ash };
    case 'victory':
      return { tick: 0.38, level: 1, manner: MANNERS[scene.instrument], tier: 3, compound: false, dark: false, ash: false };
    case 'defeat':
      return { tick: 0.48, level: 1, manner: { ...PLAIN, pattern: 'sparse', busy: 'sparse' }, tier: 0, compound: false, dark: false, ash: false };
    case 'omen':
      return { tick: 0.5, level: 1, manner: PLAIN, tier: 0, compound: false, dark: true, ash: false };
    default:
      return { tick: 0.4, level: 1.1, manner: PLAIN, tier: 1, compound: false, dark: false, ash: false };
  }
}

function render(scene: Scene, plan: Plan, live: Live, index: number, random: Random): Bar {
  const style = styleOf(scene, live);
  const { manner, tier, ash } = style;
  const chord = CHORDS[plan.chord];
  const notes: Note[] = [];
  const bar = (section: string, humanize = manner.clockwork ? 0 : 0.007): Bar => ({ tick: style.tick, ticks: 6, notes, humanize, level: style.level, chord: plan.chord, section });
  const jitter = (cents: number) => (random() * 2 - 1) * cents;
  const lost = () => ash && random() < 0.22;

  // While an action is played out, the music listens: an open fifth on D, held.
  if (live.listening && scene.kind !== 'omen') {
    notes.push({ voice: 'organ', midi: D3, at: 0, dur: 6, gain: 0.5, pan: -0.15, tone: 0.3, rank: 0 });
    notes.push({ voice: 'organ', midi: D3 + 7, at: 0, dur: 6, gain: 0.42, pan: 0.15, tone: 0.3, rank: 0 });
    return bar('listening');
  }

  if (plan.section === 'swell' || plan.section === 'drone') {
    const swell = plan.section === 'swell';
    notes.push({ voice: 'organ', midi: 38, at: 0, dur: 6, gain: swell ? 1.9 : 1.5, pan: -0.1, tone: 0.18, rank: 0 });
    notes.push({ voice: 'organ', midi: 45, at: 0, dur: 6, gain: swell ? 1.6 : 1.2, pan: 0.1, tone: 0.18, rank: 0 });
    if (swell || index % 2 === 1) notes.push({ voice: 'bell', midi: swell ? 50 : 57, at: swell ? 1 : 0, dur: 6, gain: 0.8, pan: 0.2, rank: 1 });
    if (!swell && random() < 0.6) notes.push({ voice: 'glass', midi: random() < 0.5 ? 69 : 74, at: 2 + Math.floor(random() * 2), dur: 4, gain: 0.6, pan: -0.25, rank: 2 });
    return bar(plan.section, 0.02);
  }

  const breath = plan.section === 'breath';
  const motto = plan.section === 'motto';

  // The pad: a reed organ, with glass over an Omen.
  if (!motto) {
    const pad = breath ? chord.tones.slice(0, 3) : chord.tones;
    pad.forEach((midi, i) => notes.push({
      voice: style.dark && i >= 2 ? 'glass' : 'organ',
      midi,
      at: 0,
      dur: 6,
      gain: (breath ? 0.5 : 0.7) + tier * 0.05,
      pan: -0.3 + (i / Math.max(1, pad.length - 1)) * 0.6,
      tone: style.dark ? 0.25 : 0.45 + tier * 0.05,
      warble: tier >= 4 ? 18 : 0,
      rank: 0,
    }));
    if (style.dark) notes.push({ voice: 'organ', midi: 38, at: 0, dur: 6, gain: 0.55, pan: 0, tone: 0.12, rank: 0 });
    // Once the board stirs, a low reed holds the bass under the strings.
    if (tier >= 1 && !breath) notes.push({ voice: 'organ', midi: chord.bass, at: 0, dur: 6, gain: 0.5, pan: 0, tone: 0.2, rank: 1 });
  }

  // The guitar.
  const patternName: PatternName = plan.pattern ?? (motto || breath ? 'sparse' : tier >= 2 ? manner.busy : manner.pattern);
  const counting = manner.counting && tier >= 1 && !breath && !motto;
  for (const [tick, parts, gain] of PATTERNS[patternName] as Pattern) {
    parts.forEach((part, k) => {
      if (lost()) return;
      const low = typeof part === 'string';
      const fifth = chord.root + 7 < chord.bass ? chord.root + 19 : chord.root + 7;
      const midi = part === 'b' ? chord.bass : part === 'b5' ? fifth : part === 'b8' ? chord.root + 12 : chord.tones[part];
      notes.push({
        voice: low ? 'bass' : 'guitar',
        midi,
        at: tick + k * 0.045,
        dur: 2,
        gain: gain * (breath ? 0.7 : 1),
        pan: low ? -0.12 : -0.35 + ((part as number) / 3) * 0.7,
        tone: 0.38 + tier * 0.06,
        detune: tier >= 4 ? jitter(9) : ash ? jitter(10) : 0,
        rank: low ? 0 : 1,
      });
    });
  }
  // The Reckoner counts: the bass walks every beat, root, fifth and octave.
  if (counting) {
    notes.push({ voice: 'bass', midi: chord.root + 7 < chord.bass ? chord.root + 19 : chord.root + 7, at: 2, dur: 2, gain: 0.6, pan: -0.12, tone: 0.3, rank: 1 });
    notes.push({ voice: 'bass', midi: chord.root + 12, at: 4, dur: 2, gain: 0.55, pan: -0.12, tone: 0.3, rank: 1 });
  }
  if (manner.clockwork && !breath && !motto) {
    for (const tick of [0, 2, 4]) notes.push({ voice: 'tick', midi: tick === 0 ? 96 : 91, at: tick, dur: 1, gain: tick === 0 ? 0.6 : 0.4, pan: 0.3, rank: 2 });
  }

  // The melody, in the voice the plan gave it.
  if (plan.melody && plan.lead) {
    const strong = (tick: number) => (style.compound ? tick % 3 === 0 : tick % 2 === 0);
    let tick = 0;
    let sounded = 0;
    for (const [pitch, len] of plan.melody) {
      const at = tick;
      tick += len;
      if (pitch <= 0 || lost()) continue;
      sounded += 1;
      const midi = pitch + (plan.octave ?? 0);
      const gain = strong(at) ? 0.95 : 0.78;
      const warble = tier >= 4 ? 12 : plan.lead === 'glass' || plan.lead === 'reed' ? 5 : 0;
      const detune = ash ? jitter(12) : 0;
      const onStage = scene.kind === 'table' || scene.kind === 'victory' || motto;
      if (onStage && manner.chorus && plan.lead === manner.lead) {
        notes.push({ voice: plan.lead, midi, at, dur: len, gain: gain * 0.7, pan: -0.4, detune: detune - 7, tone: 0.6, warble, rank: 0 });
        notes.push({ voice: plan.lead, midi, at: at + 0.03, dur: len, gain: gain * 0.7, pan: 0.4, detune: detune + 7, tone: 0.6, warble, rank: 0 });
      } else {
        notes.push({ voice: plan.lead, midi, at, dur: len, gain, pan: manner.mirror && onStage ? 0.3 : 0.12, detune, tone: 0.6, warble, rank: 0 });
      }
      if (onStage && manner.mirror && plan.lead === manner.lead) {
        const d = degreeOf(pitch);
        if (d != null) notes.push({ voice: plan.lead, midi: pitchOf(d - 2) + (plan.octave ?? 0), at: at + 0.02, dur: len, gain: gain * 0.6, pan: -0.3, detune, tone: 0.5, rank: 1 });
      }
      if (onStage && manner.peal && plan.lead === manner.lead && sounded % 3 === 0) {
        chord.tones.slice(1).forEach((tone, k) => notes.push({ voice: 'bell', midi: tone + 12, at: at + k * 0.08, dur: 4, gain: 0.3, pan: -0.3 + k * 0.3, rank: 2 }));
      }
      if (onStage && manner.sparkle && plan.lead === manner.lead && len >= 2) {
        // The third harmonic, an octave and a fifth up; where that fifth is not in the key, two octaves.
        const fifth = degreeOf(midi + 19) != null;
        notes.push({ voice: 'chime', midi: midi + (fifth ? 19 : 24), at: at + 0.05, dur: len, gain: 0.28, pan: 0.35, rank: 2 });
      }
    }
  } else if (tier >= 1 && plan.section === 'bed' && random() < 0.6) {
    // A bed with nothing to say: a note or two on the music box, from the chord.
    const count = 1 + (tier >= 2 && random() < 0.5 ? 1 : 0);
    for (let i = 0; i < count; i++) {
      if (lost()) continue;
      const tone = chord.tones[1 + Math.floor(random() * 3)] + 24;
      notes.push({ voice: 'box', midi: tone, at: 3 + i * 2, dur: 2, gain: 0.45, pan: 0.25, rank: 2 });
    }
  }

  // The board resounding: a high voice holds a chord tone over every other bar, and the box glints.
  if (tier >= 3 && !breath && !motto) {
    if (index % 2 === 0) notes.push({ voice: manner.lead === 'glass' ? 'glass' : 'chime', midi: chord.tones[3] + 12, at: 0, dur: 6, gain: 0.42, pan: -0.2, rank: 1 });
    notes.push({ voice: 'box', midi: chord.tones[1 + (index % 3)] + 24, at: 5, dur: 1, gain: 0.3, pan: 0.35, rank: 2 });
  }
  // Inexplicable: a run up the comb, warbling.
  if (tier >= 4 && !breath && !motto) {
    const from = degreeOf(chord.tones[1] + 24) ?? 14;
    for (let i = 0; i < 4; i++) notes.push({ voice: 'box', midi: pitchOf(from + i), at: 3.5 + i * 0.5, dur: 1, gain: 0.3, pan: 0.4 - i * 0.1, warble: 16, rank: 2 });
  }

  return bar(plan.section, scene.kind === 'omen' ? 0.02 : undefined);
}

/* ───────────── the composer ───────────── */

export interface Composer {
  next(live: Live): Bar;
}

export function compose(scene: Scene, seed = Math.floor(Math.random() * 2 ** 32)): Composer {
  const random = seeded(seed);
  const queue: Plan[] = [];
  let cycle = 0;
  let index = 0;
  return {
    next(live) {
      while (!queue.length) queue.push(...plan(scene, cycle++, random));
      return render(scene, queue.shift()!, live, index++, random);
    },
  };
}

/**
 * A device's motto: the first and last bars of the song, played quickly in its own voice over one
 * strum, so choosing a device lets you hear it.
 */
export function motto(instrument: InstrumentId): Bar[] {
  const manner = MANNERS[instrument];
  const scene: Scene = { kind: 'victory', instrument, measure: 1, omen: false, beyond: false, tender: false };
  const random = seeded(9);
  const live: Live = { tier: 1, listening: false };
  return [HEARTH_SONG[0], HEARTH_SONG[8]].map((song, i) => ({
    ...render(scene, { chord: song.chord, section: 'motto', melody: song.melody, lead: manner.lead, octave: manner.octave, pattern: i === 0 ? 'strum' : undefined }, live, i, random),
    tick: 0.17,
  }));
}
