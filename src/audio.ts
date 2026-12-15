import { contact, foley, prepareFoley } from './workshopAudio';
import type { MotionId } from './art/engraved/motions';
import type { WareVoice } from './art/engraved/handling';
import { LADDER_TOP, ladderStep, milestoneIndex } from './crescendo';
import type { IntrinsicId, Rarity } from './game/types';
import type { Tier } from './strain';

/**
 * The instrument's voice is a music box: struck steel tines, wooden clacks,
 * the rasp of brass on brass. A calm machine plays a plain triad. A strained
 * one adds fifths, arpeggios, a bass line, runs, and finally warbles like a
 * comb wound far too tight. Engraved Workshop effects also use a recorded layer.
 *
 * Mills that chain together are played on plucked strings instead: each link
 * of the chain one step higher, with more of the band joining in.
 */

let context: AudioContext | null = null;
let bus: GainNode | null = null;
/** The effects volume chosen in Settings, 0 to 1. */
let effectsLevel = 1;
const BUS_GAIN = 0.9;

/** Sound is off: nothing new is played, and what was already under way is hushed with it. */
let hushed = false;

/** Set the sound effects volume. Music has its own. */
export function setEffectsVolume(level: number): void {
  effectsLevel = Math.min(1, Math.max(0, level));
  if (bus && context && !hushed) bus.gain.setTargetAtTime(BUS_GAIN * effectsLevel, context.currentTime, 0.02);
}

/**
 * Sound turned off or on. Off, the effects already scheduled (a figure, a cadence, the strings' ringing
 * room) are put away quickly, as the music is, rather than left to play out. On, the bus is back at its
 * level at once, so the switch's own click is heard.
 */
export function setEffectsMuted(on: boolean): void {
  hushed = on;
  if (!bus || !context) return;
  const now = context.currentTime;
  bus.gain.cancelScheduledValues(now);
  if (on) {
    bus.gain.setValueAtTime(bus.gain.value, now);
    bus.gain.setTargetAtTime(0, now, 0.03);
  } else bus.gain.setValueAtTime(BUS_GAIN * effectsLevel, now);
}

/** The shared context, for the music to play through. */
export function audioContext(): AudioContext | null {
  return audio();
}

/**
 * The shared context if a touch of the page has already made it, and null otherwise. The music asks with
 * this, so it never makes a context of its own before the page is touched: a browser would refuse to start it.
 */
export function existingContext(): AudioContext | null {
  if (context?.state === 'suspended') void context.resume();
  return context;
}

function audio(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!context) {
    context = new Ctx();
    const comp = context.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.ratio.value = 4;
    bus = context.createGain();
    bus.gain.value = hushed ? 0 : BUS_GAIN * effectsLevel;
    bus.connect(comp);
    comp.connect(context.destination);
  }
  if (context.state === 'suspended') void context.resume();
  return context;
}

function out(ctx: AudioContext): AudioNode {
  return bus ?? ctx.destination;
}

/*
 * Voices. A long cascade can ask for more notes than anyone can hear at once, and every one is a
 * set of live nodes. Musical voices (tines, plucks, harmonics) stop being added past MUSIC_VOICES;
 * the short tactile sounds keep a little headroom above that, so a click is never lost to a run.
 * The Crescendo's own note, the lead string of each link, shares that headroom: it is the melody,
 * and the strain's ornaments (scheduled first, a second or more ahead) must never crowd it out.
 * A note that cannot sound is simply not started. Nothing is cut off mid-ring.
 */
const MUSIC_VOICES = 32;
const ALL_VOICES = 48;
let voices = 0;

function room(limit: number): boolean {
  return voices < limit;
}

/**
 * A crowded moment is played softer note by note, so a long cascade grows fuller rather than louder:
 * with twenty voices already sounding, a new one is at about two thirds of its level. The compressor
 * on the bus catches what is left; nothing is clipped and no voice is cut off.
 */
function crowd(): number {
  return 1 / Math.sqrt(1 + voices / 16);
}

function hold(node: AudioScheduledSourceNode): void {
  voices += 1;
  node.addEventListener('ended', () => { voices = Math.max(0, voices - 1); }, { once: true });
}

/** How many voices are sounding or scheduled, for the debug panel and the performance check. */
export function liveVoices(): number {
  return voices;
}

export function unlockAudio(): void {
  const ctx = audio();
  if (ctx && !warmed) {
    warmed = true;
    warm(ctx);
  }
}

let warmed = false;

/**
 * The strings' room (a 2.6 s reverb) and the first notes of the Crescendo are rendered sample by
 * sample. Rendered on demand, they landed on the frame of the first Mill of the session. They are
 * made here instead, a piece at a time while the page is idle, after the first touch, and kept for good.
 */
function warm(ctx: AudioContext): void {
  const jobs: (() => void)[] = [() => { stringBus(ctx); }];
  for (let link = 1; link <= 4; link++) {
    const voice = ladderVoice(link);
    for (let variant = 0; variant < 3; variant++) {
      jobs.push(() => { pluckBuffer(ctx, voice.lead, voice.bright, voice.t60, variant, true); });
      if (link >= 2) jobs.push(() => { pluckBuffer(ctx, midi(voice.chord.bass), 0.32, 3, variant, true); });
    }
  }
  const idle = (fn: () => void) => {
    if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback(fn, { timeout: 4000 });
    else setTimeout(fn, 120);
  };
  const next = () => {
    const job = jobs.shift();
    if (!job) return;
    job();
    idle(next);
  };
  idle(next);
}

/** D major, with a raised fourth for a little mischief. Semitones above D5: one octave, repeated up the comb. */
const SCALE = [0, 2, 4, 6, 7, 9, 11];
const D5 = 587.33;

/** The frequency of a step up the comb from D5, every seventh an octave higher. */
export function pitch(step: number, octave = 0): number {
  const i = ((step % SCALE.length) + SCALE.length) % SCALE.length;
  const extra = Math.floor(step / SCALE.length);
  return D5 * 2 ** ((SCALE[i] + 12 * (octave + extra)) / 12);
}

interface TineOpts {
  gain?: number;
  decay?: number;
  /** Vibrato depth in cents: a comb under strain. */
  warble?: number;
  /** Pitch bend at the end, in cents. */
  sag?: number;
}

/** A struck steel tine: a sine, plus a bright inharmonic ping that dies at once. */
function tine(ctx: AudioContext, frequency: number, delay: number, opts: TineOpts = {}): void {
  if (!room(MUSIC_VOICES)) return;
  const t = ctx.currentTime + delay;
  const gain = (opts.gain ?? 0.07) * crowd();
  const decay = opts.decay ?? 0.9;
  const amp = ctx.createGain();
  amp.gain.setValueAtTime(0.0001, t);
  amp.gain.exponentialRampToValueAtTime(gain, t + 0.004);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + decay);
  amp.connect(out(ctx));

  const heard = Math.min(frequency, ctx.sampleRate / 2 - 200);
  const body = ctx.createOscillator();
  body.type = 'sine';
  body.frequency.setValueAtTime(heard, t);
  if (opts.sag) body.frequency.exponentialRampToValueAtTime(Math.max(1, Math.min(heard * 2 ** (opts.sag / 1200), ctx.sampleRate / 2 - 200)), t + decay);
  body.connect(amp);

  if (opts.warble) {
    const lfo = ctx.createOscillator();
    const depth = ctx.createGain();
    lfo.frequency.value = 5.5 + Math.random() * 2;
    depth.gain.value = heard * (2 ** (opts.warble / 1200) - 1);
    lfo.connect(depth);
    depth.connect(body.frequency);
    lfo.start(t);
    lfo.stop(t + decay + 0.05);
  }

  const ping = ctx.createOscillator();
  const pingAmp = ctx.createGain();
  ping.type = 'sine';
  ping.frequency.value = Math.min(heard * 6.27, ctx.sampleRate / 2 - 200);
  pingAmp.gain.setValueAtTime(gain * 0.35, t);
  pingAmp.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
  ping.connect(pingAmp);
  pingAmp.connect(out(ctx));

  hold(body);
  body.start(t);
  body.stop(t + decay + 0.05);
  ping.start(t);
  ping.stop(t + 0.08);
}

/*
 * A burst of noise that dies away. The bursts come in a handful of lengths, so each length is
 * rendered three times and kept, instead of a fresh buffer on every rustle and tick.
 */
const bursts = new Map<string, AudioBuffer>();
let burstCtx: AudioContext | null = null;

function burst(ctx: AudioContext, count: number): AudioBuffer {
  if (burstCtx !== ctx) {
    bursts.clear();
    burstCtx = ctx;
  }
  const key = `${count}|${Math.floor(Math.random() * 3)}`;
  let buffer = bursts.get(key);
  if (!buffer) {
    if (bursts.size > 96) bursts.clear();
    buffer = ctx.createBuffer(1, count, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < count; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / count) ** 2;
    bursts.set(key, buffer);
  }
  return buffer;
}

function noise(ctx: AudioContext, delay: number, duration: number, gain: number, type: BiquadFilterType, freq: number, toFreq = freq, q = 1): void {
  if (!room(ALL_VOICES)) return;
  const t = ctx.currentTime + delay;
  const count = Math.max(1, Math.floor(ctx.sampleRate * duration));
  const buffer = burst(ctx, count);
  const source = ctx.createBufferSource();
  const filter = ctx.createBiquadFilter();
  const amp = ctx.createGain();
  source.buffer = buffer;
  filter.type = type;
  filter.Q.value = q;
  filter.frequency.setValueAtTime(freq, t);
  if (toFreq !== freq) filter.frequency.exponentialRampToValueAtTime(toFreq, t + duration);
  amp.gain.value = gain;
  source.connect(filter);
  filter.connect(amp);
  amp.connect(out(ctx));
  hold(source);
  source.start(t);
}

function thunk(ctx: AudioContext, delay: number, frequency: number, gain: number): void {
  if (!room(ALL_VOICES)) return;
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(frequency, t);
  osc.frequency.exponentialRampToValueAtTime(frequency * 0.6, t + 0.1);
  amp.gain.setValueAtTime(0.0001, t);
  amp.gain.exponentialRampToValueAtTime(gain, t + 0.006);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
  osc.connect(amp);
  amp.connect(out(ctx));
  hold(osc);
  osc.start(t);
  osc.stop(t + 0.14);
}

/* ───────────── the strings: a plucked guitar for the Resonance chain ───────────── */

/*
 * Karplus–Strong: a burst of filtered noise circulates in a delay line one
 * period long, losing a little treble every lap. The buffer is rendered once
 * per note and replayed at the exact pitch. A small body EQ and a reverb make
 * it sound like wood rather than a wire.
 */

interface StringBus {
  ctx: AudioContext;
  input: AudioNode;
}

let strings: StringBus | null = null;
/*
 * The rendered notes are kept, but not all of them: a long session would hold a hundred megabytes of
 * strings. The notes heard least lately are let go first. A long chain hears more notes than are kept,
 * so the Crescendo's opening links, made ahead by warm(), are never let go: otherwise the next chain
 * would make them again on the frame of its first Mill.
 */
const plucks = new Map<string, { buffer: AudioBuffer; actual: number }>();
const PLUCKS_KEPT = 96;
/** The notes made ahead by warm(): kept for good, within PLUCKS_KEPT. */
const pinned = new Set<string>();

/** How many rendered notes are kept, for the checks. */
export function keptPlucks(): number {
  return plucks.size;
}

function impulse(ctx: AudioContext, seconds: number): AudioBuffer {
  const length = Math.floor(ctx.sampleRate * seconds);
  const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
  const pre = Math.floor(ctx.sampleRate * 0.012);
  for (let channel = 0; channel < 2; channel++) {
    const data = buffer.getChannelData(channel);
    let smooth = 0;
    for (let i = pre; i < length; i++) {
      const t = (i - pre) / (length - pre);
      smooth += 0.35 * ((Math.random() * 2 - 1) - smooth);
      data[i] = smooth * (1 - t) ** 3.4;
    }
  }
  return buffer;
}

function stringBus(ctx: AudioContext): AudioNode {
  if (strings?.ctx === ctx) return strings.input;
  const input = ctx.createGain();
  const body = ctx.createBiquadFilter();
  body.type = 'peaking';
  body.frequency.value = 110;
  body.Q.value = 1.1;
  body.gain.value = 4;
  const presence = ctx.createBiquadFilter();
  presence.type = 'peaking';
  presence.frequency.value = 2400;
  presence.Q.value = 0.9;
  presence.gain.value = 2.5;
  const air = ctx.createBiquadFilter();
  air.type = 'highshelf';
  air.frequency.value = 6500;
  air.gain.value = -7;
  input.connect(body);
  body.connect(presence);
  presence.connect(air);
  const dry = ctx.createGain();
  dry.gain.value = 0.85;
  air.connect(dry);
  dry.connect(out(ctx));
  const room = ctx.createConvolver();
  room.buffer = impulse(ctx, 2.6);
  const wet = ctx.createGain();
  wet.gain.value = 0.3;
  air.connect(room);
  room.connect(wet);
  wet.connect(out(ctx));
  strings = { ctx, input };
  return input;
}

/** One plucked string, rendered: `bright` is how hard and near the bridge it was picked. `keep`: never let go. */
function pluckBuffer(ctx: AudioContext, frequency: number, bright: number, t60: number, variant = Math.floor(Math.random() * 3), keep = false): { buffer: AudioBuffer; actual: number } {
  const fs = ctx.sampleRate;
  const period = Math.max(2, Math.round(fs / frequency - 0.5));
  const actual = fs / (period + 0.5);
  const key = `${period}|${bright.toFixed(2)}|${t60.toFixed(2)}|${variant}`;
  if (keep) pinned.add(key);
  const cached = plucks.get(key);
  if (cached) {
    // Heard again: it goes to the back of the queue to be let go.
    plucks.delete(key);
    plucks.set(key, cached);
    return cached;
  }

  const seconds = Math.min(4.5, t60 + 0.25);
  const length = Math.ceil(fs * seconds);
  const buffer = ctx.createBuffer(1, length, fs);
  const y = buffer.getChannelData(0);
  // The pick: noise, softened by a one-pole filter. A softer pick is darker.
  const a = 0.12 + 0.8 * bright;
  let lp = 0;
  for (let i = 0; i < period; i++) {
    lp += a * ((Math.random() * 2 - 1) - lp);
    y[i] = lp;
  }
  // Where on the string it was picked: a comb that removes some harmonics.
  const pick = Math.max(1, Math.round(period * (0.11 + (1 - bright) * 0.08)));
  for (let i = period - 1; i >= pick; i--) y[i] -= y[i - pick];
  let mean = 0;
  for (let i = 0; i < period; i++) mean += y[i];
  mean /= period;
  let peak = 0;
  for (let i = 0; i < period; i++) {
    y[i] -= mean;
    peak = Math.max(peak, Math.abs(y[i]));
  }
  for (let i = 0; i < period; i++) y[i] /= peak || 1;
  // The string itself: each lap averages neighbours (treble dies first) and loses a little.
  const loss = 0.001 ** (1 / (t60 * actual));
  y[period] = loss * y[0];
  for (let n = period + 1; n < length; n++) y[n] = loss * 0.5 * (y[n - period] + y[n - period - 1]);
  const fade = Math.floor(fs * 0.08);
  for (let i = 0; i < fade; i++) y[length - 1 - i] *= i / fade;

  const made = { buffer, actual };
  plucks.set(key, made);
  for (const old of plucks.keys()) {
    if (plucks.size <= PLUCKS_KEPT) break;
    if (!pinned.has(old)) plucks.delete(old);
  }
  return made;
}

interface PluckOpts {
  gain?: number;
  bright?: number;
  /** Seconds for the note to fall by 60 dB. */
  t60?: number;
  pan?: number;
  /** Cents. */
  detune?: number;
  /** Cents to bend by over the first 0.7 s. */
  bend?: number;
  /** A palm on the strings: only the low end gets through. */
  mute?: boolean;
  /** The Crescendo's melody: it may use the headroom above the ornaments. */
  lead?: boolean;
}

function pluckString(ctx: AudioContext, frequency: number, delay: number, opts: PluckOpts = {}): void {
  if (!room(opts.lead ? ALL_VOICES : MUSIC_VOICES)) return;
  const t = ctx.currentTime + delay;
  const { buffer, actual } = pluckBuffer(ctx, frequency, opts.bright ?? 0.6, opts.t60 ?? 2.4);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const rate = frequency / actual;
  source.playbackRate.value = rate;
  const detune = opts.detune ?? 0;
  if (source.detune) {
    source.detune.setValueAtTime(detune, t);
    if (opts.bend) source.detune.linearRampToValueAtTime(detune + opts.bend, t + 0.7);
  } else if (detune || opts.bend) {
    // An older engine (webkitAudioContext) has no detune on a buffer: the cents go into its rate instead.
    source.playbackRate.setValueAtTime(rate * 2 ** (detune / 1200), t);
    if (opts.bend) source.playbackRate.linearRampToValueAtTime(rate * 2 ** ((detune + opts.bend) / 1200), t + 0.7);
  }
  const amp = ctx.createGain();
  amp.gain.value = (opts.gain ?? 0.3) * (opts.lead ? Math.max(0.8, crowd()) : crowd());
  let node: AudioNode = source;
  if (opts.mute) {
    const palm = ctx.createBiquadFilter();
    palm.type = 'lowpass';
    palm.frequency.value = 800;
    node.connect(palm);
    node = palm;
  }
  node.connect(amp);
  node = amp;
  if (opts.pan && ctx.createStereoPanner) {
    const panner = ctx.createStereoPanner();
    panner.pan.value = Math.max(-1, Math.min(1, opts.pan));
    node.connect(panner);
    node = panner;
  }
  node.connect(stringBus(ctx));
  hold(source);
  source.start(t);
  // A string tuned or bent down plays its buffer slower, so it is stopped no sooner than the buffer's end
  // at the slowest rate it is played at: a slackened string still reaches its fade. The source ends by
  // itself when its buffer runs out, so a later stop holds no voice. The cents count the same whether the
  // engine bends the buffer's detune or, without one, its rate.
  const slowest = rate * 2 ** (Math.min(detune, detune + (opts.bend ?? 0)) / 1200);
  source.stop(t + buffer.duration / slowest + 0.05);
}

/** A natural harmonic: a finger barely touching the string over the fret. A pure chime. */
function harmonic(ctx: AudioContext, frequency: number, delay: number, gain: number, decay = 1.8): void {
  if (!room(MUSIC_VOICES)) return;
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.value = frequency;
  amp.gain.setValueAtTime(0.0001, t);
  amp.gain.exponentialRampToValueAtTime(gain, t + 0.006);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + decay);
  osc.connect(amp);
  amp.connect(stringBus(ctx));
  hold(osc);
  osc.start(t);
  osc.stop(t + decay + 0.05);
}

/** The amp, too close to the string: a slow swell that sings on. */
function feedback(ctx: AudioContext, frequency: number, delay: number, gain: number): void {
  if (!room(MUSIC_VOICES)) return;
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  const lfo = ctx.createOscillator();
  const depth = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.value = frequency;
  lfo.frequency.value = 5.6;
  depth.gain.value = frequency * (2 ** (12 / 1200) - 1);
  lfo.connect(depth);
  depth.connect(osc.frequency);
  amp.gain.setValueAtTime(0.0001, t);
  amp.gain.exponentialRampToValueAtTime(gain, t + 0.4);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + 1.6);
  osc.connect(amp);
  amp.connect(stringBus(ctx));
  hold(osc);
  osc.start(t);
  lfo.start(t);
  osc.stop(t + 1.65);
  lfo.stop(t + 1.65);
}

function midi(note: number): number {
  return 440 * 2 ** ((note - 69) / 12);
}

/**
 * The chord under each step of the pentatonic ladder: D, A, Bm, D, G. Over its bass each keeps to the
 * ladder's five notes, D E F# A B, as the table's music voices the same chords: the A without its third,
 * the G a Gmaj9 with no G above its root. So a strum never clashes with the music.
 */
export const CHORDS: { bass: number; notes: number[] }[] = [
  { bass: 38, notes: [50, 57, 62, 66] },
  { bass: 45, notes: [45, 52, 57, 59, 64] },
  { bass: 47, notes: [47, 54, 59, 62, 66] },
  { bass: 38, notes: [50, 57, 62, 66] },
  { bass: 43, notes: [43, 50, 54, 57, 59, 66] },
];

const D3 = 50;

/** The lead note of one link of the Crescendo, how hard it is picked, how long it rings, and its chord. */
function ladderVoice(link: number) {
  const step = Math.min(link - 1, LADDER_TOP);
  return {
    step,
    lead: midi(D3 + ladderStep(link)),
    chord: CHORDS[step % 5],
    bright: Math.min(0.95, 0.55 + step * 0.026),
    t60: Math.max(1.3, 2.9 - step * 0.09),
  };
}

/**
 * The notes (MIDI) of a milestone's run up the neck: In tune three, Ringing five, and so on to twelve for
 * Never yet recorded. The run climbs the ladder and, past its top, carries on up the pentatonic an octave on.
 */
export function flourishRun(chain: number): number[] {
  const index = Math.max(0, milestoneIndex(chain));
  const length = [3, 5, 7, 9, 10, 12][index] ?? 7;
  const from = Math.max(1, Math.min(chain, LADDER_TOP + 1) - Math.min(length - 1, 6));
  return Array.from({ length }, (_, i) => {
    const octaves = Math.max(0, Math.ceil((from + i - LADDER_TOP - 1) / 5));
    return D3 + ladderStep(from + i - 5 * octaves) + 12 * octaves;
  });
}

function strum(ctx: AudioContext, notes: number[], delay: number, gain: number, down: boolean, spread = 0.016): void {
  const order = down ? notes : notes.slice().reverse();
  order.forEach((note, i) => pluckString(ctx, midi(note), delay + i * spread, {
    gain: gain * (down ? 1 - i * 0.06 : 0.8 + i * 0.04),
    bright: 0.42,
    t60: 2.2,
    pan: -0.3 + (i / Math.max(1, order.length - 1)) * 0.6,
  }));
}

export interface MillSound {
  double: boolean;
  tier: Tier;
  /** Points of the action over the round target. */
  surge: number;
  count: number;
  /** The strings carry the melody; the music box only adds its strain. */
  strings?: boolean;
}

/** What a stone is, as the hand and ear feel it: its nature, its rarity, and whether it lands on brass. */
export interface Feel {
  nature?: IntrinsicId;
  rarity?: Rarity;
  /** The point carries an engraving: the stone meets brass, not only wood. */
  engraved?: boolean;
  /** A slide over more than one groove (a Void's glide): the number of points crossed. */
  distance?: number;
  /** A Trickster's swap: two stones pass each other. */
  swap?: boolean;
  /** A Phantom slid and left its ghost behind. */
  ghost?: boolean;
}

export type ServiceSound = 'inscribe' | 'carve' | 'dye' | 'replicate' | 'polish' | 'study' | 'stone';

/**
 * The study's small things, pressed behind the main menu: a star falling past the window, a breath on
 * the candle (three quick ones nearly put it out), a stone lifted from the old board, set on a point,
 * set back, or knocked against a point already taken, a mill made there, a letter of the sign lit and
 * the sign put out, a book drawn up and let back, the leaning book stood up or let fall, the hourglass
 * turned, the armillary set spinning, and the jar of stones shaken.
 *
 * And the laboratory's, pressed behind the Shopkeeper: a tincture slopping in its jar, a flask
 * bubbling, the eye in its jar turning, a bell jar lifted and set down, a puff of powder, a skull's
 * teeth, a cord or a chain creaking under what swings on it, a clock's hands run round, a mandrake's
 * small scream, the idol's hum, crystals ringing, a drawer drawn out and pushed home, the pestle
 * ground, a page turned, a note fluttering on its pin, dry herbs rustling, and the bat.
 */
export type StudyToy =
  | 'star' | 'breath' | 'gutter'
  | 'lift' | 'set' | 'return' | 'refuse' | 'mill'
  | 'letter' | 'unlit'
  | 'book' | 'shelve' | 'lean'
  | 'hourglass' | 'armillary' | 'jar'
  | 'slosh' | 'bubble' | 'squelch' | 'glass' | 'puff' | 'chatter' | 'creak' | 'clink' | 'tick'
  | 'shriek' | 'hum' | 'chime' | 'drawer' | 'grind' | 'leaf' | 'paper' | 'rustle' | 'squeak';

export interface Sounds {
  place(tier?: Tier, feel?: Feel): void;
  move(tier?: Tier, feel?: Feel): void;
  discard(): void;
  /** A stone drawn from the bag into the hand. A rarer stone rings, faintly. */
  draw(rarity?: Rarity): void;
  /** Two compatible stones now stand on a line with its third point open: a quiet harmonic. */
  prepare(lines: number): void;
  /** A multiplier lands: brass struck, higher with each one in the line, heavier with its size. */
  multiply(factor: number, index: number, level: number): void;
  /** Points arrive at the counter: a tick for little, a knock for much, a bell for the extraordinary. */
  land(level: number): void;
  /** The target is crossed. */
  cross(kind: 'narrow' | 'clear' | 'overwhelming'): void;
  /** The Crescendo's last link resolves: a cadence home, fuller for a longer chain and a larger action. */
  resolve(chain: number, level: number): void;
  /** The Crescendo is held through an action that scored nothing: the strings damped, still sounding. */
  hold(chain: number): void;
  /** A held Crescendo is taken up again. */
  resume(chain: number): void;
  /** The whole apparatus answers an extraordinary action: a low swell and a chord in the brass. */
  culminate(level: number): void;
  /** Something of the practitioner's own made this happen: a relic or a growth, felt in the brass. */
  relic(rarity: Rarity): void;
  /** Permanent growth: a rising interval, distinct from points. */
  grow(): void;
  /** A forecast of something exceptional: barely there. */
  sparkle(): void;
  /** Coins counted into the purse, one by one. */
  coins(count: number): void;
  /** A relic or stone bought in the Workshop, by its rarity. */
  acquire(rarity: Rarity): void;
  /** One short note per arrival on the Engraved stand. */
  wareArrival(rank: Rarity, index: number, voice?: WareVoice, id?: MotionId): void;
  inspectWare(voice: WareVoice, brush?: boolean, id?: MotionId): void;
  /** A Workshop service done to a stone or a study learned. */
  service(kind: ServiceSound): void;
  mill(opts: MillSound): void;
  /** One link of the Crescendo (1-based), a step higher than the last. */
  pluck(chain: number, tier?: Tier): void;
  /** A run up the strings when the chain reaches a milestone. */
  flourish(chain: number): void;
  /** The chain breaks: a string let down, out of tune. */
  slack(chain: number): void;
  rattle(intensity: number): void;
  /** The instrument wakes: a low swell under the strings. Rising when something grows. */
  pulse(step: number, rising: boolean): void;
  /** A small mechanical clack, for counting. */
  clack(step: number): void;
  /** One stone tumbling out of the bag onto the cloth. Rarer stones ring a little, never a fanfare. */
  reveal(rarity: 'common' | 'uncommon' | 'rare' | 'legendary', step: number): void;
  /** The bag's cloth: the cord loosened, or the stones poured back in. */
  cloth(closing?: boolean): void;
  /** A burin biting into a point of the board. */
  engrave(): void;
  /** Coins set down on the counter. */
  buy(engraved?: boolean): void;
  /** The small bell over the Workshop door. */
  bell(): void;
  /** A leaf of paper turned or unfolded. */
  page(): void;
  /** The Measure dial's ratchet, one tooth. */
  ratchet(): void;
  /** A stone lifted from its place, in the hand or on the board, to be played. */
  lift(fromBoard?: boolean): void;
  /** A lifted stone set back where it was. */
  lower(): void;
  /** A point refuses the stone: it knocks against the rim and will not seat. */
  refuse(): void;
  /** A price the purse cannot meet: the purse, shaken, is too light. */
  short(): void;
  /** A board laid on the table at the preparation, each with its own weight. */
  board(index: number): void;
  /** A device set down at the preparation: its case on the table, the catch, and one note from inside. */
  device(index: number): void;
  /** One action left in the Measure: the last peg, and two low notes settling home. Heard once, never an alarm. */
  lastAction(): void;
  /** Steps on the stair between the study and the Workshop. */
  stair(up: boolean): void;
  /** Leaving the Workshop: the latch, and the bell over the door swinging behind. */
  depart(): void;
  /** The case taken down and set back on the counter, filled. */
  restock(engraved?: boolean): void;
  /** On past the Ninth: one low bell, and the room holding its breath. */
  beyond(): void;
  /** A small brass switch: a setting changed. */
  flick(): void;
  /** A sheet or a tray laid down again. */
  setDown(): void;
  /** A new hand drawn from the bag, stone by stone. */
  deal(count: number): void;
  win(tier?: Tier): void;
  lose(): void;
  /**
   * A formation's own figure on the strings, under the mill. Exchange: a note lifted and set down a
   * step higher, sliding as it lands. Bridge: two strings far apart, then the harmonic that joins them.
   * Equilibrium: three strings, left, centre and right, struck evenly and let ring.
   */
  figure(kind: 'exchange' | 'bridge' | 'equilibrium'): void;
  /** Practice earned toward a formation's next level: a pencil tick in the margin, barely there. */
  practice(): void;
  /** A formation's mastery rose: a page, then a rising figure, a step longer for each level. */
  mastery(levels: number): void;
  /**
   * A breakthrough: a seal pressed into wax and the brass opening, fuller with each tier. `scoring`
   * is its beat on a line, quieter than the purchase.
   */
  breakthrough(tier: number, scoring?: boolean): void;
  /** One of the study's small things, answering a press. `step` counts the sign's letters as they light. */
  toy(kind: StudyToy, step?: number): void;
}

const vary = (spread: number) => 1 + (Math.random() * 2 - 1) * spread;

/** A short physical contact sound shared by landing and inspection. */
function touchWare(ctx: AudioContext, voice: WareVoice, at: number, gain: number, id?: MotionId) {
  if (id) {
    const { sample, speed, returnAt } = contact(id, voice);
    foley(ctx, out(ctx), sample, at, .082 * gain, speed * vary(.018));
    if (returnAt && gain > .3) foley(ctx, out(ctx), 'click', at + returnAt, .018 * gain, speed * .85);
    gain *= .78;
  }
  // The same strike excites every partial, with a little variation in damping.
  const tuning = vary(.003);
  gain *= vary(.09);
  const ring = (hz: number, offset: number, strength: number, decay: number) =>
    harmonic(ctx, hz * tuning, at + offset, strength * gain, decay * vary(.06));
  switch (voice) {
    case 'silver':
      ring(1760, 0, .026, .47);
      ring(3572, .008, .012, .28);
      ring(1751, .079, .011, .31);
      break;
    case 'lamp':
      noise(ctx, at, .34, .023 * gain, 'highpass', 2800, 5400);
      ring(1175, .02, .022, .74);
      ring(2342, .126, .011, .52);
      break;
    case 'crowns':
      ring(880, 0, .025, .52);
      ring(1320, .115, .026, .62);
      break;
    case 'brass':
      ring(740, 0, .022, .42);
      ring(1488, .014, .011, .27);
      break;
    case 'crystal':
      ring(1568, 0, .024, .88);
      ring(3139, .014, .012, .71);
      break;
    case 'paper':
      noise(ctx, at, .14, .027 * gain, 'bandpass', 920, 3200);
      break;
    default:
      thunk(ctx, at, voice === 'wood' ? 245 : voice === 'bone' ? 530 : 172, .05 * gain);
      noise(ctx, at, .064, .026 * gain, 'bandpass', 1950, 780);
  }
}

// Use the effects bus so mute, volume and the limiter apply to room sounds too.
export function workshopSound(kind: 'prepare' | 'floor' | 'voices' | 'bell') {
  const ctx = existingContext();
  if (!ctx || hushed || !effectsLevel) return;
  prepareFoley(ctx);
  if (kind === 'floor') {
    foley(ctx, out(ctx), 'step', 0, .028, .77);
    foley(ctx, out(ctx), 'creak', .12, .024, .67);
  } else if (kind === 'voices') {
    foley(ctx, out(ctx), 'voices', 0, .035, vary(.05));
  } else if (kind === 'bell') {
    for (const at of [0, 1.43]) {
      harmonic(ctx, 293.66, at, .012, 3.5);
      harmonic(ctx, 587.9, at, .009, 2.6);
      harmonic(ctx, 876, at, .004, 1.9);
    }
  }
}

export function createSounds(muted: () => boolean): Sounds {
  /** Whether a sound has already failed: said once in the console, not on every press. */
  let faulted = false;
  // Alternate the direction of the little D-major figure between restocks.
  const figures = [[0, 4, 2, 7, 4, 9], [4, 2, 0, 4, 7, 2], [-3, 0, 4, 2, 7, 4]];
  let figure = -1;
  const play = (fn: (ctx: AudioContext) => void) => {
    if (muted()) return;
    // Sound is presentation only: a sound this browser cannot make is lost, never the action it goes with.
    try {
      const ctx = audio();
      if (!ctx) return;
      fn(ctx);
    } catch (error) {
      if (!faulted) console.warn('A sound could not be made:', error);
      faulted = true;
    }
  };
  let phrase = 0;
  /** The last few placements, so the same knock is never heard twice running. */
  let knock = 0;
  /**
   * The stone's own voice over the knock of wood: each nature sounds like what it is made of. Rarer
   * stones sit heavier. Restrained: a plain stone is a plain knock.
   */
  const natureVoice = (ctx: AudioContext, at: number, feel: Feel) => {
    const heavy = feel.rarity === 'legendary' ? 1.35 : feel.rarity === 'rare' ? 1.18 : 1;
    switch (feel.nature) {
      case 'gold':
        tine(ctx, 2637 * vary(0.02), at + 0.004, { gain: 0.022 * heavy, decay: 0.32 });
        tine(ctx, 3951 * vary(0.02), at + 0.006, { gain: 0.01, decay: 0.18 });
        break;
      case 'ruby':
        tine(ctx, 3322 * vary(0.03), at + 0.003, { gain: 0.016 * heavy, decay: 0.14 });
        break;
      case 'ember':
        noise(ctx, at + 0.02, 0.012, 0.05, 'highpass', 4200);
        noise(ctx, at + 0.06, 0.009, 0.035, 'highpass', 5200);
        break;
      case 'mirror':
        tine(ctx, 3136, at + 0.004, { gain: 0.012 * heavy, decay: 0.3 });
        tine(ctx, 3136 * 1.006, at + 0.012, { gain: 0.01, decay: 0.3 });
        break;
      case 'crown':
        thunk(ctx, at, 120, 0.09 * heavy);
        tine(ctx, 1568 * vary(0.01), at + 0.02, { gain: 0.016 * heavy, decay: 0.7 });
        break;
      case 'void':
        thunk(ctx, at + 0.01, 82, 0.08);
        break;
      case 'eternal':
        tine(ctx, pitch(0, -1), at + 0.02, { gain: 0.02 * heavy, decay: 1.4 });
        break;
      case 'trickster':
        noise(ctx, at + 0.05, 0.012, 0.09, 'bandpass', 1900, 1700, 3);
        break;
      case 'phantom':
        noise(ctx, at, 0.22, 0.025, 'bandpass', 2600, 4200, 0.8);
        harmonic(ctx, midi(D3 + 31), at + 0.04, 0.012, 1.2);
        break;
      default:
        if (heavy > 1) thunk(ctx, at + 0.004, 130, 0.04 * heavy);
    }
    // A stone set on an engraved point meets brass as well as wood.
    if (feel.engraved) tine(ctx, 2093 * vary(0.03), at + 0.008, { gain: 0.012, decay: 0.2 });
  };
  return {
    place(tier = 0, feel: Feel = {}) {
      play((ctx) => {
        // Never the same knock twice running: a little pitch, weight and grain each time.
        knock = (knock + 1 + Math.floor(Math.random() * 2)) % 5;
        const pitchK = [1, 0.94, 1.06, 0.97, 1.03][knock] * vary(0.02);
        const weight = feel.nature === 'void' ? 0.7 : feel.rarity === 'legendary' ? 1.3 : feel.rarity === 'rare' ? 1.15 : 1;
        noise(ctx, 0, 0.03, 0.28 * vary(0.12) * (feel.nature === 'void' ? 0.45 : 1), 'bandpass', 1100 * pitchK, 900 * pitchK, 1.4);
        thunk(ctx, 0, (170 * pitchK) / Math.sqrt(weight), 0.12 * weight);
        // It settles: a second, smaller knock as the stone finds the socket.
        thunk(ctx, 0.045 + Math.random() * 0.01, 210 * pitchK, 0.03 * weight);
        natureVoice(ctx, 0, feel);
        if (tier >= 3) noise(ctx, 0.05, 0.02, 0.06, 'highpass', 3000);
      });
    },
    move(tier = 0, feel: Feel = {}) {
      play((ctx) => {
        const span = Math.min(4, Math.max(1, feel.distance ?? 1));
        const slide = 0.12 + span * 0.06;
        if (feel.swap) {
          // Two stones pass each other in the groove: two scrapes crossing, then both settle.
          noise(ctx, 0, 0.14, 0.09, 'bandpass', 600, 1500, 2);
          noise(ctx, 0.02, 0.14, 0.07, 'bandpass', 1500, 600, 2);
          thunk(ctx, 0.13, 160, 0.06);
          thunk(ctx, 0.17, 185, 0.05);
        } else {
          noise(ctx, 0, slide, 0.11 * vary(0.1), 'bandpass', feel.nature === 'void' ? 300 : 500, feel.nature === 'void' ? 900 : 1700, 2);
          thunk(ctx, slide - 0.02, 150 * vary(0.03), 0.07);
        }
        if (feel.ghost) {
          // The Phantom leaves its ghost behind: breath, and a harmonic where it stood.
          noise(ctx, 0, 0.3, 0.022, 'bandpass', 3000, 1800, 0.7);
          harmonic(ctx, midi(D3 + 26), 0.02, 0.016, 1.6);
        } else if (feel.nature && feel.nature !== 'stone') natureVoice(ctx, slide - 0.02, { nature: feel.nature, rarity: feel.rarity });
        if (tier >= 2) noise(ctx, slide + 0.03, 0.02, 0.04, 'highpass', 2600);
      });
    },
    draw(rarity = 'common') {
      play((ctx) => {
        // A stone drawn from the bag: cloth, then a light knock in the drawer.
        noise(ctx, 0, 0.09, 0.025, 'bandpass', 1300, 2100, 0.9);
        thunk(ctx, 0.07, 230 * vary(0.04), 0.035);
        if (rarity === 'rare') tine(ctx, pitch(9, -1), 0.09, { gain: 0.016, decay: 0.7 });
        else if (rarity === 'legendary') {
          tine(ctx, pitch(11, -1), 0.09, { gain: 0.02, decay: 1 });
          tine(ctx, pitch(14, -1), 0.16, { gain: 0.014, decay: 1.1 });
        }
      });
    },
    prepare(lines) {
      play((ctx) => {
        // A fifth, barely touched: the line is waiting for its third stone.
        const root = midi(D3 + 12 + (lines > 1 ? 7 : 0));
        harmonic(ctx, root * 2, 0.02, 0.014, 1.1);
        harmonic(ctx, root * 3, 0.07, 0.008, 0.9);
      });
    },
    multiply(factor, index, level) {
      play((ctx) => {
        // Brass struck once: a low knock and a bell, each multiplier of a line a step higher.
        const size = Math.min(1, Math.log2(Math.max(2, factor)) / 4);
        const step = Math.min(6, index);
        const base = midi(D3 + 12 + [0, 4, 7, 12, 16, 19, 24][step]);
        thunk(ctx, 0, 96 - size * 20, 0.08 + size * 0.06);
        const partials = level >= 5 ? [1, 2.32, 4.25, 5.41] : [1, 2.32, 4.25];
        partials.forEach((ratio, k) => tine(ctx, base * ratio, 0.006, { gain: (0.03 + size * 0.025) / (k + 1), decay: 0.9 + size * 0.8 - k * 0.15 }));
        if (factor >= 4) pluckString(ctx, base / 2, 0.01, { gain: 0.14 + size * 0.08, bright: 0.5, t60: 1.6 });
      });
    },
    land(level) {
      play((ctx) => {
        if (level <= 2) {
          noise(ctx, 0, 0.012, 0.05, 'bandpass', 2400, 2200, 3);
          return;
        }
        thunk(ctx, 0, 140, 0.05 + level * 0.012);
        noise(ctx, 0, 0.016, 0.06, 'bandpass', 2600, 2400, 3);
        if (level >= 4) tine(ctx, pitch(7), 0.01, { gain: 0.025, decay: 0.6 });
        if (level >= 5) tine(ctx, pitch(14), 0.04, { gain: 0.02, decay: 1.2 });
      });
    },
    cross(kind) {
      play((ctx) => {
        // The target met: the music box finds the tonic. A narrow keep is two notes; an overwhelming one
        // rings the whole chord over the bass.
        const notes = kind === 'narrow' ? [4, 7] : kind === 'clear' ? [0, 4, 7] : [0, 4, 7, 11, 14];
        notes.forEach((step, i) => tine(ctx, pitch(step), i * 0.06, { gain: 0.045, decay: 1.2 }));
        if (kind !== 'narrow') tine(ctx, pitch(0, -1), 0, { gain: 0.05, decay: 1.6 });
        if (kind === 'overwhelming') {
          strum(ctx, CHORDS[0].notes.map((note) => note + 12), 0.24, 0.07, true, 0.022);
          harmonic(ctx, midi(D3 + 36), 0.4, 0.03, 2.4);
        }
      });
    },
    resolve(chain, level) {
      play((ctx) => {
        // A cadence home to D: for a short chain the tonic chord alone; a longer one comes through
        // the dominant first, and the longest let a harmonic ring over the end.
        const gain = 0.06 + Math.min(0.05, chain * 0.003) + Math.min(0.03, Math.max(0, level - 3) * 0.01);
        let at = 0.05;
        if (chain >= 8 || level >= 5) {
          strum(ctx, CHORDS[1].notes, at, gain * 0.8, false, 0.02);
          at += 0.2;
        }
        strum(ctx, CHORDS[0].notes, at, gain, true, 0.024);
        pluckString(ctx, midi(CHORDS[0].bass), at, { gain: 0.2, bright: 0.3, t60: 3.4, pan: -0.15 });
        if (chain >= 12 || level >= 6) {
          harmonic(ctx, midi(D3 + 36), at + 0.12, 0.03, 2.8);
          harmonic(ctx, midi(D3 + 31), at + 0.2, 0.02, 2.4);
        }
      });
    },
    hold(chain) {
      play((ctx) => {
        // A palm laid lightly on the strings: they stop ringing out, but the note is still there.
        pluckString(ctx, midi(D3 + ladderStep(Math.max(1, Math.min(chain, LADDER_TOP + 1)))), 0, { gain: 0.12, bright: 0.25, t60: 1.2, mute: true, pan: 0.1 });
        noise(ctx, 0, 0.06, 0.025, 'lowpass', 600);
      });
    },
    resume(chain) {
      play((ctx) => {
        // The palm lifts: the held note sounds again, a little brighter.
        harmonic(ctx, midi(D3 + ladderStep(Math.max(1, Math.min(chain, LADDER_TOP + 1)))) * 2, 0, 0.026, 1.2);
      });
    },
    culminate(level) {
      play((ctx) => {
        // The apparatus itself answers: a low swell under everything, the brass ringing in sympathy.
        thunk(ctx, 0, 62, 0.1 + (level - 5) * 0.04);
        feedback(ctx, midi(D3 - 12), 0.02, 0.018 + (level - 5) * 0.01);
        [1, 2.32, 4.25].forEach((ratio, k) => tine(ctx, 392 * ratio, 0.12 + k * 0.05, { gain: 0.03 / (k + 1), decay: 1.8, warble: level >= 6 ? 14 : 0 }));
        if (level >= 6) {
          for (let i = 0; i < 6; i++) tine(ctx, pitch(14 + i), 0.5 + i * 0.05, { gain: 0.016, decay: 0.8 });
        }
      });
    },
    relic(rarity) {
      play((ctx) => {
        const f = rarity === 'legendary' ? 1975 : rarity === 'rare' ? 1760 : rarity === 'uncommon' ? 1568 : 1397;
        tine(ctx, f, 0, { gain: 0.018, decay: 0.4 });
        if (rarity === 'rare' || rarity === 'legendary') tine(ctx, f * 1.5, 0.05, { gain: 0.012, decay: 0.5 });
      });
    },
    grow() {
      play((ctx) => {
        // A fourth rising on the music box, and a pin pushed into card.
        tine(ctx, pitch(4, -1), 0, { gain: 0.03, decay: 0.7 });
        tine(ctx, pitch(7, -1), 0.09, { gain: 0.032, decay: 1 });
        noise(ctx, 0.16, 0.01, 0.04, 'bandpass', 2800, 2600, 3);
      });
    },
    practice() {
      play((ctx) => {
        noise(ctx, 0, 0.012, 0.022, 'bandpass', 3200, 2800, 3);
        tine(ctx, pitch(11, -1), 0.02, { gain: 0.011, decay: 0.35 });
      });
    },
    mastery(levels) {
      play((ctx) => {
        noise(ctx, 0, 0.14, 0.032, 'bandpass', 1800, 4200, 0.9);
        const steps = [0, 4, 7, 11, 14];
        const n = Math.min(steps.length, 2 + Math.max(1, levels));
        for (let i = 0; i < n; i++) tine(ctx, pitch(steps[i], -1), 0.1 + i * 0.09, { gain: 0.03, decay: 0.9 + i * 0.12 });
      });
    },
    breakthrough(tier, scoring = false) {
      play((ctx) => {
        const t = Math.min(3, Math.max(1, Math.floor(tier)));
        const soft = scoring ? 0.6 : 1;
        thunk(ctx, 0, 120, 0.07 * soft);
        noise(ctx, 0.02, 0.2, 0.045 * soft, 'lowpass', 700, 500, 0.8);
        const chord = [[0, 4, 7], [0, 4, 7, 11], [0, 4, 7, 11, 14]][t - 1];
        chord.forEach((step, i) => tine(ctx, pitch(step), 0.2 + i * 0.07, { gain: 0.034 * soft, decay: 1.2 + t * 0.15 }));
        if (!scoring) strum(ctx, CHORDS[0].notes, 0.46, 0.026 + t * 0.004, true, 0.06);
        harmonic(ctx, midi(D3 + 24 + t * 7), 0.55, 0.022 * soft, 2 + t * 0.3);
      });
    },
    toy(kind, step = 0) {
      play((ctx) => {
        switch (kind) {
          case 'star':
            // Barely there: three high tines falling, and a breath of air across the glass.
            [16, 14, 11].forEach((n, i) => tine(ctx, pitch(n), i * 0.06, { gain: 0.007 - i * 0.0015, decay: 0.45 }));
            noise(ctx, 0, 0.36, 0.008, 'highpass', 6400, 3200, 0.7);
            break;
          case 'breath':
          case 'gutter':
            // A breath across the wick, and the flame fluttering in it; nearly out, it hisses.
            noise(ctx, 0, kind === 'gutter' ? 0.5 : 0.36, kind === 'gutter' ? 0.06 : 0.042, 'lowpass', 700, 2200, 0.6);
            for (let i = 0; i < 4; i++) noise(ctx, 0.1 + i * 0.07, 0.03, 0.018, 'lowpass', 320, 220, 1);
            if (kind === 'gutter') noise(ctx, 0.16, 0.5, 0.012, 'highpass', 5200, 7400, 0.8);
            break;
          case 'lift':
            noise(ctx, 0, 0.016, 0.06, 'bandpass', 1500 * vary(0.05), 2400, 2.5);
            thunk(ctx, 0, 250 * vary(0.04), 0.022);
            break;
          case 'set':
            // Into a brass seat: the knock of the stone and the faint ring of the seat under it.
            noise(ctx, 0, 0.014, 0.06, 'bandpass', 1200 * vary(0.05), 1000, 2.5);
            thunk(ctx, 0, 210 * vary(0.04), 0.04);
            tine(ctx, 2637 * vary(0.02), 0.004, { gain: 0.008, decay: 0.2 });
            break;
          case 'return':
            noise(ctx, 0, 0.012, 0.04, 'bandpass', 1300 * vary(0.05), 1100, 2.5);
            thunk(ctx, 0, 200 * vary(0.04), 0.024);
            break;
          case 'refuse':
            thunk(ctx, 0, 150, 0.06);
            noise(ctx, 0, 0.02, 0.06, 'bandpass', 760, 620, 2);
            thunk(ctx, 0.075, 118, 0.04);
            break;
          case 'mill':
            // Three stones in a line on the old board: the triad, rising, on the music box.
            [0, 2, 4].forEach((n, i) => tine(ctx, pitch(n, -1), 0.05 + i * 0.09, { gain: 0.024, decay: 1 + i * 0.2 }));
            break;
          case 'letter':
            // The sign lights letter by letter: a tick of the switch and a note up the scale for each.
            noise(ctx, 0, 0.008, 0.035, 'bandpass', 3000, 2800, 4);
            tine(ctx, pitch(Math.min(step, 9), -1), 0.004, { gain: 0.012, decay: 0.5 });
            break;
          case 'unlit':
            noise(ctx, 0, 0.008, 0.06, 'bandpass', 3000, 2800, 4);
            thunk(ctx, 0, 420, 0.02);
            tine(ctx, pitch(4, -1), 0.02, { gain: 0.01, decay: 0.4 });
            tine(ctx, pitch(0, -1), 0.1, { gain: 0.01, decay: 0.6 });
            break;
          case 'book':
            // Leather against leather as a book is drawn up from its row.
            noise(ctx, 0, 0.12, 0.03, 'bandpass', 900, 1500, 1);
            thunk(ctx, 0, 190 * vary(0.05), 0.018);
            break;
          case 'shelve':
            thunk(ctx, 0, 150 * vary(0.05), 0.05);
            noise(ctx, 0, 0.05, 0.03, 'lowpass', 900, 500, 0.8);
            break;
          case 'lean':
            thunk(ctx, 0, 140, 0.05);
            noise(ctx, 0, 0.02, 0.05, 'bandpass', 700, 560, 2);
            thunk(ctx, 0.09, 120, 0.025);
            break;
          case 'hourglass':
            // Turned over and set down, and the sand beginning to run.
            thunk(ctx, 0, 220, 0.025);
            thunk(ctx, 0.42, 180, 0.04);
            noise(ctx, 0.42, 0.02, 0.03, 'bandpass', 1800, 1600, 2);
            for (let i = 0; i < 10; i++) noise(ctx, 0.5 + i * 0.07, 0.04, 0.006, 'highpass', 5000 + Math.random() * 2000, 4000, 0.8);
            break;
          case 'armillary': {
            // Brass rings spinning down on their pivot: ticks spreading apart, and one faint ring.
            let at = 0;
            for (let i = 0; i < 9; i++) {
              noise(ctx, at, 0.008, 0.05 * (1 - i / 11), 'bandpass', 3000 * vary(0.05), 2800, 4);
              at += 0.07 * 1.24 ** i;
            }
            tine(ctx, pitch(14, -1), 0, { gain: 0.008, decay: 1.2 });
            break;
          }
          case 'jar':
            // Stones knocking in glass.
            for (let i = 0; i < 7; i++) noise(ctx, 0.02 + i * (0.03 + Math.random() * 0.03), 0.012, 0.06, 'bandpass', 2200 + Math.random() * 1800, 2200, 3);
            tine(ctx, 2349 * vary(0.03), 0.02, { gain: 0.008, decay: 0.3 });
            tine(ctx, 3136 * vary(0.03), 0.1, { gain: 0.006, decay: 0.25 });
            break;
          case 'slosh':
            // Something thick tipping one way in its glass and back, and the glass knocking its shelf.
            noise(ctx, 0, 0.2, 0.034, 'bandpass', 520 * vary(0.08), 1250, 2.2);
            noise(ctx, 0.17, 0.22, 0.026, 'bandpass', 1100 * vary(0.08), 480, 2.2);
            thunk(ctx, 0.02, 230 * vary(0.05), 0.016);
            tine(ctx, 2637 * vary(0.03), 0.03, { gain: 0.005, decay: 0.22 });
            break;
          case 'bubble':
            // Bubbles rising through it and breaking at the top, each a small rising bloop.
            for (let i = 0; i < 6; i++) tine(ctx, (360 + Math.random() * 380) * (1 + i * 0.05), 0.04 + i * (0.06 + Math.random() * 0.07), { gain: 0.011, decay: 0.09, sag: 900 });
            noise(ctx, 0.5, 0.05, 0.01, 'highpass', 3800, 3800, 0.8);
            break;
          case 'squelch':
            // Wet, and close to the glass.
            noise(ctx, 0, 0.14, 0.05, 'lowpass', 260, 900, 3);
            thunk(ctx, 0.02, 92, 0.04);
            noise(ctx, 0.18, 0.08, 0.02, 'lowpass', 700, 300, 3);
            break;
          case 'glass':
            // The dome lifted, and set down ringing on its base.
            noise(ctx, 0, 0.06, 0.012, 'bandpass', 2400, 2600, 2);
            thunk(ctx, 0.36, 260, 0.03);
            tine(ctx, 1760 * vary(0.01), 0.36, { gain: 0.012, decay: 1.4 });
            tine(ctx, 2637 * vary(0.01), 0.37, { gain: 0.007, decay: 1.1 });
            break;
          case 'puff':
            noise(ctx, 0, 0.32, 0.04, 'lowpass', 1400, 260, 0.7);
            thunk(ctx, 0, 180, 0.014);
            break;
          case 'chatter':
            // Bone on bone, quick.
            for (let i = 0; i < 6; i++) noise(ctx, i * (0.055 + Math.random() * 0.02), 0.012, 0.05, 'bandpass', 1700 * vary(0.08), 1500, 4);
            break;
          case 'creak':
            // A cord taking the weight as it swings out, and again as it swings back.
            noise(ctx, 0, 0.42, 0.03, 'bandpass', 320, 470, 9);
            noise(ctx, 0.75, 0.36, 0.022, 'bandpass', 440, 300, 9);
            noise(ctx, 1.4, 0.26, 0.012, 'bandpass', 330, 420, 9);
            break;
          case 'clink':
            // Brass links shifting on their hook, and the oil moving in the font.
            for (let i = 0; i < 4; i++) tine(ctx, (2900 + Math.random() * 900), 0.02 + i * (0.05 + Math.random() * 0.05), { gain: 0.006, decay: 0.16 });
            noise(ctx, 0.08, 0.3, 0.018, 'bandpass', 420, 360, 7);
            noise(ctx, 0.1, 0.2, 0.012, 'lowpass', 700, 300, 1);
            break;
          case 'tick': {
            // The hands run round, the escapement chattering, and the hour struck once, wrongly.
            let at = 0;
            for (let i = 0; i < 12; i++) {
              noise(ctx, at, 0.006, 0.04, 'highpass', i % 2 ? 4600 : 3900, i % 2 ? 4600 : 3900, 1);
              at += 0.045 + i * 0.008;
            }
            tine(ctx, pitch(4, -1), at + 0.05, { gain: 0.014, decay: 1.2 });
            tine(ctx, pitch(4, -1) * 2.76, at + 0.05, { gain: 0.004, decay: 0.5 });
            break;
          }
          case 'shriek':
            // A very small scream, from the pot.
            tine(ctx, 1900 * vary(0.05), 0, { gain: 0.011, decay: 0.42, warble: 90, sag: 320 });
            tine(ctx, 2520 * vary(0.05), 0.03, { gain: 0.006, decay: 0.36, warble: 120, sag: 260 });
            noise(ctx, 0, 0.3, 0.012, 'bandpass', 2600, 3200, 3);
            break;
          case 'hum':
            // The idol, or the orb: a low note that should not be there, and a fifth over it.
            tine(ctx, pitch(0, -2), 0, { gain: 0.016, decay: 1.6, warble: 14 });
            tine(ctx, pitch(4, -2), 0.12, { gain: 0.009, decay: 1.4, warble: 18 });
            break;
          case 'chime':
            // Crystal, struck.
            [9, 12, 14].forEach((n, i) => tine(ctx, pitch(n) * vary(0.004), i * 0.07, { gain: 0.009 - i * 0.002, decay: 1.3 }));
            break;
          case 'drawer':
            // Out on its runners, a moment, and home with a knock.
            noise(ctx, 0, 0.2, 0.03, 'bandpass', 520, 760, 1.6);
            noise(ctx, 0.52, 0.16, 0.026, 'bandpass', 760, 520, 1.6);
            thunk(ctx, 0.68, 150 * vary(0.05), 0.05);
            break;
          case 'grind':
            // The pestle round the bowl.
            for (let i = 0; i < 5; i++) noise(ctx, i * 0.12 + Math.random() * 0.03, 0.09, 0.03, 'bandpass', 900 + Math.random() * 600, 1300, 1.4);
            thunk(ctx, 0.62, 200, 0.02);
            break;
          case 'leaf':
            // A page lifted, turned over and laid down.
            noise(ctx, 0, 0.26, 0.02, 'highpass', 2200, 5200, 0.7);
            noise(ctx, 0.3, 0.07, 0.016, 'bandpass', 1800, 1400, 1);
            break;
          case 'paper':
            for (let i = 0; i < 3; i++) noise(ctx, i * 0.09, 0.06, 0.016 - i * 0.004, 'bandpass', 3200 * vary(0.1), 2600, 1.2);
            break;
          case 'rustle':
            for (let i = 0; i < 7; i++) noise(ctx, i * (0.04 + Math.random() * 0.04), 0.05, 0.012, 'highpass', 3600 + Math.random() * 2000, 3000, 0.8);
            break;
          case 'squeak':
            // Dry leather wings, opened and shut: they were never going to fly.
            noise(ctx, 0, 0.09, 0.022, 'bandpass', 1300, 900, 1.5);
            noise(ctx, 0.2, 0.09, 0.016, 'bandpass', 1200, 800, 1.5);
            tine(ctx, 3400 * vary(0.04), 0.1, { gain: 0.004, decay: 0.08, sag: 400 });
            break;
        }
      });
    },
    sparkle() {
      play((ctx) => {
        tine(ctx, pitch(14), 0, { gain: 0.008, decay: 0.5 });
        tine(ctx, pitch(16), 0.07, { gain: 0.006, decay: 0.5 });
      });
    },
    coins(count) {
      play((ctx) => {
        const n = Math.min(6, Math.max(1, count));
        for (let i = 0; i < n; i++) {
          const at = i * (0.07 + Math.random() * 0.03);
          tine(ctx, 3520 * (0.96 + Math.random() * 0.08), at, { gain: 0.018, decay: 0.2 });
          noise(ctx, at, 0.01, 0.04, 'highpass', 5200);
        }
        thunk(ctx, n * 0.08, 190, 0.04);
      });
    },
    inspectWare(voice, brush, id) {
      play(ctx => touchWare(ctx, voice, 0, brush ? .21 : .76, id));
    },
    wareArrival(rank, index, voice, id) {
      play((ctx) => {
        if (voice) touchWare(ctx, voice, rank === 'legendary' ? .95 : rank === 'rare' ? .29 : .15, .86, id);
        if (index === 0 || figure < 0) figure = (figure + 1) % figures.length;
        const line = figures[figure];
        const step = line[index % line.length];
        // Keep contact times fixed. Vary the player's touch, not the beat.
        const touch = vary(0.075);
        const pan = Math.min(0.24, index * 0.16 - 0.24);
        const string = (delay: number, gain: number, t60: number) =>
          pluckString(ctx, pitch(step, -1), delay, {
            gain: gain * touch, bright: 0.44, t60, pan, detune: (Math.random() - 0.5) * 5,
          });
        noise(ctx, 0, 0.14, 0.018 * touch, 'bandpass', 1800, 920, 1.2);
        switch (rank) {
          case 'common':
            // Short slide, low wooden stop.
            noise(ctx, 0.069, 0.115, 0.022, 'bandpass', 1050, 520);
            thunk(ctx, 0.15, 248 * vary(0.03), 0.041 * touch);
            string(0.157, 0.042, 0.58);
            break;
          case 'uncommon':
            // The other edge touches down as the piece rocks back.
            thunk(ctx, 0.15, 320, 0.033 * touch);
            string(0.16, 0.052, 0.94);
            thunk(ctx, 0.306, 416, 0.016 * touch);
            tine(ctx, pitch(step), 0.31, { gain: 0.016, decay: 0.48, sag: -4 });
            break;
          case 'rare':
            noise(ctx, 0.085, 0.32, 0.028, 'bandpass', 960, 4200, 1.7);
            string(0.135, 0.054, 1.25);
            pluckString(ctx, pitch(0, -2), 0.29, { gain: 0.068, bright: 0.32, t60: 1.1 });
            tine(ctx, pitch(4), 0.204, { gain: 0.027 * touch, decay: 0.68 });
            tine(ctx, pitch(7), 0.296, { gain: 0.021, decay: 0.73 });
            harmonic(ctx, pitch(9), 0.455, 0.017, 0.9);
            break;
          case 'legendary':
            // A low string swells under the opening eye. Leave the top of
            // the chord clear until the reflection crosses the object.
            pluckString(ctx, pitch(0, -2), 0.025, { gain: 0.062, bright: 0.26, t60: 1.2 });
            feedback(ctx, pitch(4, -2), 0.03, 0.042);
            foley(ctx, out(ctx), 'latch', .655, .067, .93);
            // Brass partials gather toward the pitch of the latch.
            noise(ctx, .17, .42, .016, 'bandpass', 640, 2350, 8);
            harmonic(ctx, 864, .24, .007, .31);
            harmonic(ctx, 877, .34, .012, .23);
            harmonic(ctx, 1760, .426, .017, .18);
            // Let the swell die back for a beat before the latch catches.
            thunk(ctx, 0.66, 670, 0.036);
            noise(ctx, 0.675, 0.054, 0.055, 'bandpass', 3200, 1450, 2);
            noise(ctx, 0.752, 0.29, 0.046, 'bandpass', 820, 2300, 1.7);
            thunk(ctx, 0.875, 132, 0.109 * touch);
            pluckString(ctx, midi(CHORDS[0].bass), 0.88, { gain: 0.12, bright: 0.34, t60: 2.1 });
            strum(ctx, CHORDS[0].notes, 0.89, 0.088 * touch, true, 0.019);
            tine(ctx, pitch(4), 0.97, { gain: 0.035, decay: 1.31 });
            harmonic(ctx, pitch(7), 1.06, 0.029, 1.35);
            tine(ctx, pitch(11), 1.33, { gain: 0.023, decay: 1.18, sag: -4 });
            pluckString(ctx, pitch(0, -1), 1.49, { gain: .047, bright: .31, t60: 1.48 });
            break;
        }
      });
    },
    acquire(rarity) {
      play((ctx) => {
        // Bought: a common ware is coins and nothing more; a rarer one rings as it is taken down.
        if (rarity === 'uncommon') tine(ctx, pitch(4), 0.24, { gain: 0.03, decay: 0.8 });
        if (rarity === 'rare') [4, 7].forEach((step, i) => tine(ctx, pitch(step), 0.22 + i * 0.08, { gain: 0.034, decay: 1 }));
        if (rarity === 'legendary') {
          [0, 4, 7, 11].forEach((step, i) => tine(ctx, pitch(step), 0.2 + i * 0.07, { gain: 0.036, decay: 1.3 }));
          strum(ctx, CHORDS[0].notes, 0.5, 0.07, true, 0.03);
          harmonic(ctx, midi(D3 + 36), 0.7, 0.026, 2.4);
        }
      });
    },
    service(kind) {
      play((ctx) => {
        switch (kind) {
          case 'inscribe':
          case 'carve':
            // A punch struck into the stone, then the burin cleaning the cut.
            thunk(ctx, 0, 260, 0.07);
            noise(ctx, 0, 0.01, 0.16, 'bandpass', 3400, 3000, 3);
            noise(ctx, 0.06, 0.18, 0.05, 'bandpass', 2600, 3800, 4);
            tine(ctx, 1760, 0.22, { gain: 0.018, decay: 0.4 });
            break;
          case 'dye':
            // A brush dipped, and the colour taken up.
            noise(ctx, 0, 0.12, 0.04, 'lowpass', 900, 500, 0.8);
            tine(ctx, 880, 0.1, { gain: 0.014, decay: 0.3, sag: -80 });
            tine(ctx, 1320, 0.2, { gain: 0.012, decay: 0.4 });
            break;
          case 'replicate':
            // Two stones, alike, set down one after the other.
            thunk(ctx, 0, 180, 0.06);
            thunk(ctx, 0.12, 182, 0.06);
            tine(ctx, pitch(7), 0.14, { gain: 0.02, decay: 0.5 });
            break;
          case 'polish':
            // Cloth worked over the surface until it shines.
            for (let i = 0; i < 3; i++) noise(ctx, i * 0.09, 0.08, 0.03, 'bandpass', 2000 + i * 400, 3200, 0.9);
            tine(ctx, pitch(11), 0.3, { gain: 0.02, decay: 0.6 });
            break;
          case 'study':
            // A page turned, and a note understood.
            noise(ctx, 0, 0.16, 0.04, 'bandpass', 1800, 4200, 0.9);
            tine(ctx, pitch(4, -1), 0.18, { gain: 0.03, decay: 0.8 });
            tine(ctx, pitch(9, -1), 0.28, { gain: 0.03, decay: 1 });
            break;
          default:
            // A stone dropped into the bag.
            noise(ctx, 0, 0.18, 0.04, 'lowpass', 900, 600, 0.7);
            thunk(ctx, 0.12, 160, 0.05);
        }
      });
    },
    discard() {
      play((ctx) => {
        noise(ctx, 0, 0.05, 0.12, 'lowpass', 700);
        thunk(ctx, 0.01, 110, 0.06);
      });
    },
    mill({ double, tier, surge, count, strings: withStrings = false }) {
      play((ctx) => {
        const root = (phrase++ % 3) * 2;
        const strained = tier >= 4 ? 28 : tier >= 3 ? 9 : 0;
        const level = withStrings ? 0.6 : 1;
        const tineOpts = (gain: number, decay = 0.9): TineOpts => ({ gain: gain * level, decay, warble: strained, sag: tier >= 4 ? -18 : 0 });
        if (!withStrings) {
          // Tier 0: a plain triad, picked out quickly.
          [0, 2, 4].forEach((step, i) => tine(ctx, pitch(root + step), i * 0.055, tineOpts(0.07)));
          if (double || count > 1) tine(ctx, pitch(root + 7), 0.2, tineOpts(0.06, 1.1));
        }
        // Tier 1: a fifth above, held.
        if (tier >= 1) tine(ctx, pitch(root + 4, 1), 0.17, tineOpts(0.045, 1.2));
        // Tier 2: the arpeggio climbs and comes back.
        if (tier >= 2) [5, 7, 9, 7].forEach((step, i) => tine(ctx, pitch(root + step), 0.24 + i * 0.07, tineOpts(0.04)));
        // Tier 3: a bass tine underneath, and a little answer.
        if (tier >= 3) {
          tine(ctx, pitch(root, -2), 0, { gain: 0.09, decay: 1.6, warble: strained / 2 });
          [11, 9].forEach((step, i) => tine(ctx, pitch(root + step), 0.55 + i * 0.12, tineOpts(0.035, 1.2)));
        }
        // Big actions and the worst strain: a run up the comb, and a trill at the top.
        const run = Math.min(12, Math.floor(surge * 6) + (tier >= 4 ? 6 : 0));
        for (let i = 0; i < run; i++) tine(ctx, pitch(root + 2 + i), 0.3 + i * 0.035, tineOpts(0.03, 0.5));
        if (tier >= 4) {
          for (let i = 0; i < 8; i++) tine(ctx, pitch(root + 14 + (i % 2)), 0.75 + i * 0.045, { gain: 0.025, decay: 0.3, warble: 40 });
          tine(ctx, pitch(root + 7, -1), 1.15, { gain: 0.05, decay: 1.4, sag: -120 });
        }
      });
    },
    pluck(chain, tier = 0) {
      play((ctx) => {
        const link = Math.max(1, chain);
        const { step, lead, chord, bright, t60 } = ladderVoice(link);
        const beyond = Math.max(0, link - 1 - LADDER_TOP);
        const pan = -0.35 + (step / LADDER_TOP) * 0.7;
        // A strained instrument cannot hold its tuning.
        const wobble = tier >= 4 ? (Math.random() - 0.5) * 26 : tier >= 3 ? (Math.random() - 0.5) * 8 : 0;
        pluckString(ctx, lead, 0, { gain: 0.42, bright, t60, pan, detune: wobble, lead: true });
        // Two links: the bass answers.
        if (link >= 2) pluckString(ctx, midi(chord.bass), 0.012, { gain: 0.24, bright: 0.32, t60: 3, pan: -0.2 });
        // Three: a harmonic rings over it.
        if (link >= 3) harmonic(ctx, lead * 2, 0.02, 0.035 + Math.min(0.02, link * 0.002));
        // Five: the chord is strummed, down and up by turns.
        if (link >= 5) strum(ctx, chord.notes, 0.035, 0.085 + Math.min(0.05, (link - 5) * 0.007), link % 2 === 1);
        // Eight: a grace note above the melody.
        if (link >= 8) pluckString(ctx, midi(D3 + ladderStep(Math.min(link + 2, LADDER_TOP + 1))), 0.11, { gain: 0.2, bright, t60: 1.5, pan: pan + 0.15 });
        // Twelve: tremolo picking, and the amp begins to howl.
        if (link >= 12) {
          for (let i = 1; i <= 3; i++) pluckString(ctx, lead, 0.15 + i * 0.065, { gain: 0.17 / i, bright, t60: 0.9, pan });
          feedback(ctx, lead * 2, 0.25, 0.022 + Math.min(0.02, (link - 12) * 0.003));
        }
        // Past the top of the ladder: the strings sparkle instead of climbing.
        if (beyond > 0) {
          for (let i = 0; i < Math.min(5, beyond + 1); i++) {
            pluckString(ctx, midi(D3 + ladderStep(11 + ((beyond + i) % 5))), 0.05 + i * 0.045, { gain: 0.1, bright: 0.92, t60: 1, pan: 0.4 - i * 0.15 });
          }
        }
      });
    },
    flourish(chain) {
      play((ctx) => {
        // Each milestone has its own figure, and each is larger than the last: In tune is three notes
        // up the neck; Ringing five; Sympathetic strings adds the octave harmonic; Cascade runs two
        // octaves over the bass; The room is listening swells under the run; Never yet recorded is all
        // of it, with the strings left singing.
        const index = Math.max(0, milestoneIndex(chain));
        const run = flourishRun(chain);
        const length = run.length;
        const spacing = [0.07, 0.06, 0.05, 0.042, 0.04, 0.036][index] ?? 0.05;
        run.forEach((note, i) => {
          pluckString(ctx, midi(note), 0.18 + i * spacing, { gain: 0.15, bright: 0.85, t60: 1.3, pan: -0.4 + (i / Math.max(1, length - 1)) * 0.8 });
        });
        const end = 0.18 + length * spacing;
        if (index >= 2) harmonic(ctx, midi(D3 + 36), end, 0.04, 2.4);
        if (index >= 3) pluckString(ctx, midi(CHORDS[0].bass), 0.16, { gain: 0.22, bright: 0.3, t60: 3.2, pan: -0.2 });
        if (index >= 4) strum(ctx, CHORDS[0].notes.map((note) => note + 12), end + 0.04, 0.07, true, 0.02);
        if (index >= 5) {
          feedback(ctx, midi(D3 + 24), end, 0.02);
          harmonic(ctx, midi(D3 + 43), end + 0.2, 0.024, 2.8);
        }
      });
    },
    slack(chain) {
      play((ctx) => {
        // The tuning peg slips: the string sags a fifth and goes dull.
        const depth = -500 - Math.min(700, chain * 40);
        pluckString(ctx, midi(D3 - 12), 0, { gain: 0.34, bright: 0.3, t60: 1.6, bend: depth, mute: true, pan: -0.1 });
        if (chain >= 5) pluckString(ctx, midi(D3 - 5), 0.05, { gain: 0.16, bright: 0.25, t60: 1.2, bend: depth * 0.8, mute: true, pan: 0.15 });
        noise(ctx, 0, 0.05, 0.05, 'bandpass', 900, 500, 2);
      });
    },
    rattle(intensity) {
      play((ctx) => {
        const clicks = Math.round(4 + intensity * 10);
        for (let i = 0; i < clicks; i++) {
          noise(ctx, 0.04 + i * (0.025 + Math.random() * 0.03), 0.012, 0.05 + intensity * 0.06, 'bandpass', 2200 + Math.random() * 1800, 2200, 3);
        }
      });
    },
    pulse(step, rising) {
      play((ctx) => {
        const root = pitch(Math.min(step, 7), -2);
        tine(ctx, root, 0, { gain: rising ? 0.07 : 0.05, decay: rising ? 1.4 : 1, warble: rising ? 12 : 0, sag: rising ? 60 : 0 });
        tine(ctx, root * 1.5, 0.03, { gain: 0.025, decay: 0.8 });
        thunk(ctx, 0, 110, rising ? 0.08 : 0.05);
      });
    },
    clack(step) {
      play((ctx) => {
        noise(ctx, 0, 0.018, 0.14, 'bandpass', 1500 + (step % 6) * 160, 1500, 3);
        thunk(ctx, 0, 300 + (step % 6) * 40, 0.05);
      });
    },
    reveal(rarity, step) {
      play((ctx) => {
        // Stones settle on the cloth: a soft knock, muffled. A rarer stone hums one quiet note.
        noise(ctx, 0, 0.014, 0.07, 'bandpass', 900 + (step % 5) * 120, 700, 1.8);
        thunk(ctx, 0, 170 + (step % 4) * 18, 0.05);
        if (rarity === 'uncommon') tine(ctx, pitch(4 + (step % 3), -1), 0.01, { gain: 0.018, decay: 0.6 });
        else if (rarity === 'rare') tine(ctx, pitch(7 + (step % 3), -1), 0.01, { gain: 0.024, decay: 0.9 });
        else if (rarity === 'legendary') pluckString(ctx, midi(50), 0.02, { gain: 0.16, bright: 0.35, t60: 2.2 });
      });
    },
    cloth(closing = false) {
      play((ctx) => {
        // Heavy cloth: two soft brushes of low noise, the cord running through its eyelets.
        noise(ctx, 0, 0.32, 0.05, 'lowpass', closing ? 1400 : 700, closing ? 500 : 1300, 0.7);
        noise(ctx, 0.12, 0.22, 0.035, 'bandpass', 2200, 1600, 1.2);
        if (closing) for (let i = 0; i < 5; i++) noise(ctx, 0.08 + i * 0.05, 0.012, 0.03, 'bandpass', 1100 + i * 90, 900, 2);
      });
    },
    engrave() {
      play((ctx) => {
        // The burin bites, scrapes along the cut, and a curl of brass falls.
        noise(ctx, 0, 0.012, 0.18, 'bandpass', 3200, 2600, 3);
        noise(ctx, 0.02, 0.24, 0.07, 'bandpass', 2400, 4200, 4);
        thunk(ctx, 0, 240, 0.06);
        tine(ctx, 1568, 0.27, { gain: 0.02, decay: 0.35 });
      });
    },
    buy(engraved) {
      play((ctx) => {
        if (engraved) {
          foley(ctx, out(ctx), 'coins', .02, .084, vary(.06));
          foley(ctx, out(ctx), 'cover', .448, .052, .84);
          // The seal hits the paper, then the piece meets its tray.
          noise(ctx, .447, .078, .033, 'bandpass', 1450, 490);
          thunk(ctx, .46, 142, .073);
          thunk(ctx, .636, 328, .038);
          harmonic(ctx, 880 * vary(.003), .655, .014, .36);
        }
        // Two or three coins set down on wood: a dull knock, then small inharmonic clinks that settle.
        thunk(ctx, 0, 190, 0.05);
        const clinks = [[3520, 4870], [3150, 4410], [3790, 5230]];
        clinks.forEach(([a, b], i) => {
          const at = 0.018 + i * (0.045 + Math.random() * 0.03);
          tine(ctx, a * (0.98 + Math.random() * 0.04), at, { gain: 0.022 - i * 0.004, decay: 0.22 + i * 0.05 });
          tine(ctx, b, at + 0.002, { gain: 0.012, decay: 0.14 });
          noise(ctx, at, 0.012, 0.05, 'highpass', 5200);
        });
      });
    },
    bell() {
      play((ctx) => {
        // A small brass bell on a spring above the door: struck once, swaying twice more, quieter each time.
        const partials = [1, 2.32, 4.25, 5.41];
        [0, 0.21, 0.47].forEach((at, i) => {
          const level = [1, 0.45, 0.2][i];
          partials.forEach((ratio, k) => tine(ctx, 1318 * ratio, at, { gain: 0.03 * level / (k + 1), decay: 1.6 - k * 0.3 }));
        });
      });
    },
    page() {
      play((ctx) => {
        // Dry paper: a soft lift, then the leaf settling.
        noise(ctx, 0, 0.16, 0.04, 'bandpass', 1800, 4200, 0.9);
        noise(ctx, 0.13, 0.09, 0.03, 'bandpass', 3600, 1500, 1.1);
        noise(ctx, 0.2, 0.02, 0.025, 'lowpass', 700);
      });
    },
    ratchet() {
      play((ctx) => {
        // A pawl dropping into a brass tooth.
        noise(ctx, 0, 0.01, 0.12, 'bandpass', 2600, 2600, 4);
        noise(ctx, 0.055, 0.008, 0.07, 'bandpass', 3100, 3100, 4);
        thunk(ctx, 0.055, 260, 0.04);
      });
    },
    lift(fromBoard = false) {
      play((ctx) => {
        // Fingers close on the stone and it leaves the felt (or the socket's wood): a small dry tick, and air.
        noise(ctx, 0, 0.016, fromBoard ? 0.07 : 0.05, 'bandpass', (fromBoard ? 1500 : 2100) * vary(0.05), fromBoard ? 2400 : 2700, 2.5);
        thunk(ctx, 0, (fromBoard ? 250 : 320) * vary(0.04), 0.022);
        noise(ctx, 0.012, 0.07, 0.012, 'bandpass', 2400, 3800, 1);
      });
    },
    lower() {
      play((ctx) => {
        noise(ctx, 0, 0.012, 0.04, 'bandpass', 1300 * vary(0.05), 1100, 2.5);
        thunk(ctx, 0, 200 * vary(0.04), 0.024);
      });
    },
    refuse() {
      play((ctx) => {
        // The stone meets the rim of the point, rocks once, and stays in the fingers. Wood only, no bell.
        thunk(ctx, 0, 150, 0.07);
        noise(ctx, 0, 0.02, 0.07, 'bandpass', 760, 620, 2);
        thunk(ctx, 0.075, 118, 0.045);
        noise(ctx, 0.075, 0.015, 0.04, 'bandpass', 620, 520, 2);
      });
    },
    short() {
      play((ctx) => {
        // Leather, and the two coins left in it, muffled.
        noise(ctx, 0, 0.11, 0.045, 'lowpass', 700, 420, 0.8);
        [0.03, 0.085].forEach((at, i) => {
          tine(ctx, (2900 + i * 340) * vary(0.03), at, { gain: 0.007, decay: 0.09 });
          noise(ctx, at, 0.01, 0.025, 'bandpass', 2600, 2200, 3);
        });
        thunk(ctx, 0.12, 140, 0.03);
      });
    },
    board(index) {
      play((ctx) => {
        // A board of merels laid down: the slab meets the table, and the stones in their tray shift.
        const weight = [1, 0.92, 1.08, 0.96, 1.04, 0.9][((index % 6) + 6) % 6];
        thunk(ctx, 0, 92 * weight, 0.13);
        noise(ctx, 0, 0.07, 0.09, 'lowpass', 520 * weight, 300, 0.8);
        for (let i = 0; i < 3; i++) noise(ctx, 0.05 + i * (0.035 + Math.random() * 0.02), 0.01, 0.035, 'bandpass', 1700 + i * 260, 1500, 3);
      });
    },
    lastAction() {
      play((ctx) => {
        // The last peg drops into its hole, softer and heavier than the rest; then two low tines, a fifth
        // apart, fall to the home note and are let die. A close, not a warning bell: quiet enough to pass
        // under the table's own sounds, and played only once as the last action comes round.
        thunk(ctx, 0, 165 * vary(0.02), 0.05);
        noise(ctx, 0, 0.03, 0.035, 'bandpass', 900 * vary(0.04), 650, 2);
        tine(ctx, pitch(4, -1), 0.1, { gain: 0.028, decay: 0.9 });
        tine(ctx, pitch(0, -1), 0.36, { gain: 0.032, decay: 1.7, sag: -6 });
      });
    },
    device(index) {
      play((ctx) => {
        // A brass case set on the table, its catch snapping shut, and the mechanism inside answering
        // with a single note: each device its own, lower and softer than any scoring figure.
        const step = [0, 4, 2, 5, 1, 3][((index % 6) + 6) % 6];
        thunk(ctx, 0, 150 * vary(0.03), 0.05);
        noise(ctx, 0, 0.05, 0.05, 'lowpass', 900, 500, 0.8);
        noise(ctx, 0.07, 0.01, 0.07, 'bandpass', 3200 * vary(0.04), 2800, 4);
        noise(ctx, 0.085, 0.008, 0.04, 'bandpass', 4200 * vary(0.04), 3600, 4);
        tine(ctx, pitch(step, -1), 0.12, { gain: 0.04, decay: 1.1 });
      });
    },
    stair(up) {
      play((ctx) => {
        // Three treads of an old stair, one of them with a creak in it.
        for (let i = 0; i < 3; i++) {
          const at = i * 0.17 + Math.random() * 0.02;
          const f = (up ? 96 + i * 6 : 112 - i * 6) * vary(0.03);
          thunk(ctx, at, f, 0.06 - i * 0.008);
          noise(ctx, at, 0.035, 0.03, 'lowpass', 420, 300, 0.8);
        }
        noise(ctx, 0.2, 0.14, 0.014, 'bandpass', 640, 920, 9);
      });
    },
    depart() {
      play((ctx) => {
        // The latch lifts; the door closes; the bell above it sways, more softly than when you came in.
        noise(ctx, 0, 0.012, 0.09, 'bandpass', 2300, 2000, 3);
        thunk(ctx, 0, 240, 0.03);
        const partials = [1, 2.32, 4.25];
        [0.08, 0.31].forEach((at, i) => {
          const level = [0.6, 0.25][i];
          partials.forEach((ratio, k) => tine(ctx, 1318 * ratio, at, { gain: (0.03 * level) / (k + 1), decay: 1.4 - k * 0.3 }));
        });
        thunk(ctx, 0.42, 120, 0.05);
      });
    },
    restock(engraved) {
      play((ctx) => {
        if (engraved) {
          foley(ctx, out(ctx), 'leaf', 0, .085, .91);
          foley(ctx, out(ctx), 'block', .29, .067, .83);
        }
        // The case slides off the counter, the glass trays rattle, and it is set down again, full.
        noise(ctx, 0, 0.24, 0.045, 'bandpass', 520, 900, 1.2);
        for (let i = 0; i < 4; i++) tine(ctx, (4200 + i * 230) * vary(0.04), 0.06 + i * 0.05, { gain: 0.006, decay: 0.09 });
        thunk(ctx, 0.3, 130, 0.07);
        noise(ctx, 0.3, 0.05, 0.05, 'lowpass', 600, 400, 0.8);
      });
    },
    beyond() {
      play((ctx) => {
        // A single bell, very low and very far off, and a breath held under it.
        const f = midi(D3 - 12);
        [[1, 0.07, 4.2], [2.0, 0.03, 3], [2.4, 0.02, 2.4], [3, 0.014, 1.8]].forEach(([ratio, gain, decay]) => tine(ctx, f * ratio, 0, { gain, decay, sag: -8 }));
        thunk(ctx, 0, 58, 0.1);
        noise(ctx, 0.1, 1.6, 0.02, 'lowpass', 300, 160, 0.7);
        harmonic(ctx, midi(D3 + 31), 1.1, 0.016, 2.6);
      });
    },
    flick() {
      play((ctx) => {
        noise(ctx, 0, 0.008, 0.08, 'bandpass', 3000, 2800, 4);
        thunk(ctx, 0, 420, 0.02);
      });
    },
    setDown() {
      play((ctx) => {
        // A sheet laid flat: a soft fall of air under it, nothing more.
        noise(ctx, 0, 0.08, 0.022, 'lowpass', 1100, 400, 0.8);
        noise(ctx, 0.05, 0.02, 0.012, 'bandpass', 1800, 1500, 1.2);
      });
    },
    deal(count) {
      play((ctx) => {
        const n = Math.min(6, Math.max(1, count));
        for (let i = 0; i < n; i++) {
          const at = i * (0.075 + Math.random() * 0.02);
          noise(ctx, at, 0.05, 0.016, 'bandpass', 1300, 2100, 0.9);
          thunk(ctx, at + 0.04, 230 * vary(0.05), 0.026);
        }
      });
    },
    win(tier = 0) {
      play((ctx) => {
        const tune = [0, 2, 4, 7, 4, 7, 9, 11, 12, 14];
        tune.forEach((step, i) => tine(ctx, pitch(step), i * 0.1, { gain: 0.06, decay: 1, warble: tier >= 4 ? 20 : 0 }));
        tine(ctx, pitch(0, -1), 0, { gain: 0.07, decay: 1.8 });
        tine(ctx, pitch(7, -1), 0.5, { gain: 0.05, decay: 1.6 });
      });
    },
    lose() {
      play((ctx) => {
        // A music box running down: slower, flatter, then nothing.
        const steps = [7, 5, 4, 2, 1, 0];
        let t = 0;
        steps.forEach((step, i) => {
          tine(ctx, pitch(step) * 2 ** (-i * 12 / 1200), t, { gain: 0.06, decay: 0.9, sag: -30 - i * 10 });
          t += 0.14 + i * 0.06;
        });
        noise(ctx, t, 0.08, 0.06, 'lowpass', 500);
      });
    },
    figure(kind) {
      play((ctx) => {
        if (kind === 'exchange') {
          // The stone leaves one line (A) and lands in another (B), the second note sliding up into tune.
          pluckString(ctx, midi(D3 + 7), 0.04, { gain: 0.2, bright: 0.5, t60: 1.2, pan: -0.35 });
          pluckString(ctx, midi(D3 + 12), 0.2, { gain: 0.24, bright: 0.62, t60: 2.2, pan: 0.35, detune: -200, bend: 200 });
        } else if (kind === 'bridge') {
          // Two strings far apart, D and the A above, and the harmonic between them that joins them.
          pluckString(ctx, midi(D3), 0.03, { gain: 0.22, bright: 0.48, t60: 2.6, pan: -0.55 });
          pluckString(ctx, midi(D3 + 19), 0.1, { gain: 0.18, bright: 0.6, t60: 2.2, pan: 0.55 });
          harmonic(ctx, midi(D3 + 24), 0.24, 0.04, 2.2);
        } else {
          // Three open strings, evenly spaced and evenly struck: D, A, E, left, centre, right.
          [D3, D3 + 7, D3 + 14].forEach((note, i) => pluckString(ctx, midi(note), 0.06 + i * 0.05, { gain: 0.2, bright: 0.55, t60: 2.8, pan: -0.5 + i * 0.5 }));
          harmonic(ctx, midi(D3 + 31), 0.3, 0.03, 2.6);
        }
      });
    },
  };
}
