import { renderStrike, type Material } from './resonators';
import { contact, createInspection } from './workshopAudio';
import { contactTake, hasInstruments, prepareSamples, sampledNote, workshopTake, type Instrument, type Sample, type WorkshopSample } from './samples';
import type { MotionId } from './art/engraved/motions';
import type { WareVoice } from './art/engraved/handling';
import { LADDER_TOP, ladderStep, milestoneIndex } from './crescendo';
import type { Color, IntrinsicId, Rarity } from './game/types';
import type { Tier } from './strain';

// Wood and stone carry actions, brass marks arithmetic, and the strings carry the chain.
// The Workshop keeps its recorded foley and the instrument its mechanical controls.

let context: AudioContext | null = null;
type Mix = 'game' | 'item';
const buses = new Map<GainNode, number>();
let itemBus: BiquadFilterNode | null = null;
/** The effects volume chosen in Settings, 0 to 1. */
let effectsLevel = 1;
let tone: BiquadFilterNode | null = null;

/** Sound is off: nothing new is played, and what was already under way is hushed with it. */
let hushed = false;

/** Set the sound effects volume. Music has its own. */
export function setEffectsVolume(level: number): void {
  effectsLevel = Math.min(1, Math.max(0, level));
  if (!context || hushed) return;
  for (const [bus, gain] of buses) bus.gain.setTargetAtTime(gain * effectsLevel, context.currentTime, 0.02);
}

/**
 * Sound turned off or on. Off, the effects already scheduled (a figure, a cadence, the strings' ringing
 * room) are put away quickly, as the music is, rather than left to play out. On, both channels are back at their
 * levels at once, so the switch's own click is heard.
 */
export function setEffectsMuted(on: boolean): void {
  hushed = on;
  if (!context) return;
  const now = context.currentTime;
  for (const [bus, gain] of buses) {
    bus.gain.cancelScheduledValues(now);
    if (on) {
      bus.gain.setValueAtTime(bus.gain.value, now);
      bus.gain.setTargetAtTime(0, now, 0.03);
    } else bus.gain.setValueAtTime(gain * effectsLevel, now);
  }
}

/** The shared context, for the music to play through. */
export function audioContext(): AudioContext | null {
  return audio();
}

/**
 * Set a stopped context going again. A call or another app stops it on an iPhone, and Safari has a state of its
 * own for that, 'interrupted', which is in no list of the others. A refusal is tried again at the next touch.
 */
function wake(ctx: AudioContext | null): void {
  if (ctx && ctx.state !== 'running' && ctx.state !== 'closed') void ctx.resume().catch(() => {});
}

/**
 * The shared context if a touch of the page has already made it, and null otherwise. The music asks with
 * this, so it never makes a context of its own before the page is touched: a browser would refuse to start it.
 */
export function existingContext(): AudioContext | null {
  wake(context);
  return context;
}

function audio(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!context) {
    const ctx = new Ctx();
    context = ctx;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.ratio.value = 4;
    const channel = (gain: number) => {
      const bus = ctx.createGain();
      bus.gain.value = hushed ? 0 : gain * effectsLevel;
      buses.set(bus, gain);
      bus.connect(comp);
      return bus;
    };
    // The Workshop filters each contact separately. Both channels share
    // the effects control and compressor.
    tone = ctx.createBiquadFilter();
    tone.type = 'highshelf';
    tone.frequency.value = 2200;
    tone.gain.value = -5;
    tone.connect(channel(.62));
    // Keep the slowed cloth and leather recordings free of low rumble.
    itemBus = ctx.createBiquadFilter();
    itemBus.type = 'highpass';
    itemBus.frequency.value = 65;
    itemBus.Q.value = -3;
    itemBus.connect(channel(.9));
    comp.connect(ctx.destination);
  }
  wake(context);
  return context;
}

function out(ctx: AudioContext, mix: Mix = 'game'): AudioNode {
  return (mix === 'item' ? itemBus : tone) ?? ctx.destination;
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
    void prepareSamples(ctx);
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
    if (!hasInstruments() || !strings.game) {
      job();
      idle(next);
    }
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
  instrument?: Instrument;
  /** Pitch bend at the end, in cents. */
  sag?: number;
}

/** Let a string carry pitched details. Keep the little comb for a missing bank. */
function tine(ctx: AudioContext, frequency: number, delay: number, opts: TineOpts = {}): void {
  if (!room(MUSIC_VOICES)) return;
  const t = ctx.currentTime + delay;
  const gain = (opts.gain ?? 0.07) * crowd();
  const decay = opts.decay ?? 0.9;
  if (hasInstruments()) {
    // Fold the old music-box register into the available strings.
    while (frequency > 1550) frequency *= .5;
    pluckString(ctx, frequency, delay, { instrument: opts.instrument ?? 'harp',
      gain: (opts.gain ?? .07) * 1.65, t60: decay, bright: .38 });
    return;
  }
  const amp = ctx.createGain();
  amp.gain.setValueAtTime(0.0001, t);
  amp.gain.exponentialRampToValueAtTime(gain, t + 0.004);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + decay);
  amp.connect(stringBus(ctx));

  const heard = Math.min(frequency, ctx.sampleRate / 2 - 200);
  const body = ctx.createOscillator();
  body.type = 'sine';
  body.frequency.setValueAtTime(heard, t);
  if (opts.sag) body.frequency.exponentialRampToValueAtTime(Math.max(1, Math.min(heard * 2 ** (opts.sag / 1200), ctx.sampleRate / 2 - 200)), t + decay);
  body.connect(amp);

  hold(body);
  body.start(t);
  body.stop(t + decay + 0.05);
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
    for (let i = 0; i < count; i++) {
      const attack = Math.min(1, i / (count * .085));
      data[i] = (Math.random() * 2 - 1) * (1 - i / count) ** 2 * attack;
    }
    bursts.set(key, buffer);
  }
  return buffer;
}

function noise(ctx: AudioContext, delay: number, duration: number, gain: number, type: BiquadFilterType, freq: number, toFreq = freq, q = 1, mix: Mix = 'game'): void {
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
  amp.gain.value = mix === 'item' ? gain : gain * crowd();
  source.connect(filter);
  filter.connect(amp);
  amp.connect(out(ctx, mix));
  hold(source);
  source.start(t);
}

const strikes = new WeakMap<AudioContext, Map<Material, AudioBuffer>>();
function strike(ctx: AudioContext, material: Material, delay: number, rate: number, gain: number, pan = 0) {
  if (!room(ALL_VOICES)) return;
  let bank = strikes.get(ctx);
  if (!bank) strikes.set(ctx, bank = new Map());
  let buffer = bank.get(material);
  if (!buffer) {
    const samples = renderStrike(material, ctx.sampleRate);
    buffer = ctx.createBuffer(1, samples.length, ctx.sampleRate);
    buffer.getChannelData(0).set(samples);
    bank.set(material, buffer);
  }
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.playbackRate.value = rate;
  const amp = ctx.createGain();
  amp.gain.value = gain * crowd();
  source.connect(amp);
  position(ctx, amp, pan, out(ctx));
  hold(source);
  source.start(ctx.currentTime + delay);
}

function position(ctx: AudioContext, node: AudioNode, pan: number, destination: AudioNode) {
  if (pan && ctx.createStereoPanner) {
    const stereo = ctx.createStereoPanner();
    stereo.pan.value = Math.max(-.65, Math.min(.65, pan));
    node.connect(stereo);
    node = stereo;
  }
  node.connect(destination);
}

/** Return false only when a take is unavailable and the model should play instead. */
function foley(ctx: AudioContext, sample: Sample, delay: number, gain: number, rate = 1, pan = 0): boolean {
  if (!room(ALL_VOICES)) return true;
  const take = contactTake(sample);
  if (!take) return false;
  const source = ctx.createBufferSource();
  source.buffer = take.buffer;
  source.playbackRate.value = rate;
  const amp = ctx.createGain();
  amp.gain.value = gain * .82 * crowd();
  if (sample === 'timber') {
    // The socket damps the sharp edge of the recorded strike.
    const wood = ctx.createBiquadFilter();
    wood.type = 'lowpass';
    wood.frequency.value = 1550;
    wood.Q.value = .5;
    source.connect(wood);
    wood.connect(amp);
  } else source.connect(amp);
  position(ctx, amp, pan, out(ctx));
  hold(source);
  source.start(ctx.currentTime + delay, take.offset, take.length);
  return true;
}

function thunk(ctx: AudioContext, delay: number, frequency: number, gain: number): void {
  const rate = Math.max(.56, Math.min(1.6, Math.sqrt(frequency / 215)));
  strike(ctx, frequency < 180 ? 'felt' : 'walnut', delay, rate * vary(.035), gain * 1.4);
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

const strings: Partial<Record<Mix, StringBus>> = {};
let roomImpulse: AudioBuffer | undefined;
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

function stringBus(ctx: AudioContext, mix: Mix = 'game'): AudioNode {
  const cached = strings[mix];
  if (cached?.ctx === ctx) return cached.input;
  const item = mix === 'item';
  const input = ctx.createGain();
  const body = ctx.createBiquadFilter();
  body.type = 'peaking';
  body.frequency.value = 110;
  body.Q.value = 1.1;
  body.gain.value = item ? 4 : 1.5;
  const presence = ctx.createBiquadFilter();
  presence.type = 'peaking';
  presence.frequency.value = 2400;
  presence.Q.value = 0.9;
  presence.gain.value = item ? -3 : -1.5;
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
  dry.connect(out(ctx, mix));
  const room = ctx.createConvolver();
  roomImpulse ??= impulse(ctx, 2.6);
  room.buffer = roomImpulse;
  const wet = ctx.createGain();
  wet.gain.value = item ? .17 : .24;
  air.connect(room);
  room.connect(wet);
  wet.connect(out(ctx, mix));
  strings[mix] = { ctx, input };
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
  instrument?: Instrument;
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

function modelledNote(ctx: AudioContext, frequency: number, bright: number, t60: number) {
  const { buffer, actual } = pluckBuffer(ctx, frequency, bright, t60);
  return { buffer, rate: frequency / actual };
}

function pluckString(ctx: AudioContext, frequency: number, delay: number, opts: PluckOpts = {}): void {
  if (!room(opts.lead ? ALL_VOICES : MUSIC_VOICES)) return;
  const t = ctx.currentTime + delay;
  const t60 = opts.t60 ?? 2.4;
  const take = sampledNote(opts.instrument ?? (frequency > 610 ? 'harp' : 'guitar'), frequency);
  const voice = take ?? modelledNote(ctx, frequency, opts.bright ?? .6, t60);
  const { buffer, rate } = voice;
  const source = ctx.createBufferSource();
  source.buffer = buffer;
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
  // The close-miked takes have less energy than the model. Keep the
  // upper melody in front of the handpan, even when many strings ring.
  const trim = take ? (opts.lead ? 1.62 : 1.38) : 1;
  amp.gain.value = (opts.gain ?? .3) * trim * (opts.lead ? Math.max(.8, crowd()) : crowd());
  let node: AudioNode = source;
  if (opts.mute || take) {
    const palm = ctx.createBiquadFilter();
    palm.type = 'lowpass';
    palm.frequency.value = opts.mute ? 1050 : 1650 + 4000 * (opts.bright ?? .6);
    node.connect(palm);
    node = palm;
  }
  node.connect(amp);
  position(ctx, amp, opts.pan ?? 0, stringBus(ctx));
  hold(source);
  if (take) {
    // Duration is in the buffer's clock. Shape the release in wall time, leaving
    // the recorded pick intact, and never let a bent string reach the next slot.
    const duration = Math.min(2.95 / rate, t60);
    const level = amp.gain.value;
    amp.gain.setValueAtTime(level, t);
    amp.gain.setValueAtTime(level, t + Math.min(.075, duration * .12));
    amp.gain.exponentialRampToValueAtTime(Math.max(.00001, level * .23), t + duration * .42);
    amp.gain.linearRampToValueAtTime(0, t + duration);
    source.start(t, take.offset, 2.96);
    source.stop(t + duration + .01);
    return;
  }
  source.start(t);
  // A string tuned or bent down plays its buffer slower, so it is stopped no sooner than the buffer's end
  // at the slowest rate it is played at: a slackened string still reaches its fade. The source ends by
  // itself when its buffer runs out, so a later stop holds no voice. The cents count the same whether the
  // engine bends the buffer's detune or, without one, its rate.
  const slowest = rate * 2 ** (Math.min(detune, detune + (opts.bend ?? 0)) / 1200);
  source.stop(t + buffer.duration / slowest + 0.05);
}

/** A natural harmonic: a finger barely touching the string over the fret. A pure chime. */
function harmonic(ctx: AudioContext, frequency: number, delay: number, gain: number, decay = 1.8, mix: Mix = 'game'): void {
  if (!room(MUSIC_VOICES)) return;
  if (mix === 'game' && hasInstruments()) {
    while (frequency > 1480) frequency *= .5;
    pluckString(ctx, frequency, delay, { instrument: 'harp', gain: gain * 2.3, bright: .32, t60: decay });
    return;
  }
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.value = frequency;
  amp.gain.setValueAtTime(0.0001, t);
  amp.gain.exponentialRampToValueAtTime(gain, t + 0.006);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + decay);
  osc.connect(amp);
  amp.connect(stringBus(ctx, mix));
  hold(osc);
  osc.start(t);
  osc.stop(t + decay + 0.05);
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
    bright: Math.min(.69, .42 + step * .018),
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
  color?: 'blue' | 'red' | 'green' | 'trinity';
  reformed?: boolean;
}

/** What a stone is, as the hand and ear feel it: its nature, its rarity, and whether it lands on brass. */
export interface Feel {
  pan?: number;
  ring?: number;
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
  | 'bell' | 'below' | 'stair'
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
  /** The engraved die seats on the table as the last figure settles. */
  sealImpact(level: number): void;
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
  relic(rarity: Rarity, index?: number, tempoScale?: number): void;
  /** Permanent growth: a rising interval, distinct from points. */
  grow(): void;
  /** A forecast of something exceptional: barely there. */
  sparkle(): void;
  /** Coins counted into the purse, one by one. */
  coins(count: number): void;
  /** A relic or stone bought in the Workshop, by its rarity. */
  acquire(rarity: Rarity): void;
  /** The opening and closing guitar gestures at the Workshop. */
  passage(entering: boolean): void;
  /** One note per ware. Inspections and Engraved restocks also have a material sound. */
  wareArrival(rank: Rarity, index: number, voice?: WareVoice, id?: MotionId): void;
  inspectWare(voice: WareVoice, id?: MotionId, action?: 'hover' | 'select'): void;
  /** A Workshop service done to a stone or a study learned. */
  service(kind: ServiceSound): void;
  mill(opts: MillSound): void;
  /** One link of the Crescendo (1-based), a step higher than the last. */
  pluck(chain: number, tier?: Tier): void;
  /** A run up the strings when the chain reaches a milestone. */
  flourish(chain: number): void;
  /** The chain breaks: the hand damps the bass strings. */
  slack(chain: number): void;
  rattle(intensity: number): void;
  /** The instrument wakes: a low swell under the strings. Rising when something grows. */
  pulse(step: number, rising: boolean): void;
  /** A small mechanical clack, for counting. */
  clack(step: number): void;
  stoneNote(color: Color, step: number, x: number, quiet: boolean): void;
  /** One stone tumbling out of the bag onto the cloth. Rarer stones ring a little, never a fanfare. */
  reveal(rarity: 'common' | 'uncommon' | 'rare' | 'legendary', step: number): void;
  /** A rising glass note for each newly earned medal. */
  prize(index: number, degree: boolean): void;
  /** The bag's cloth: the cord loosened, or the stones poured back in. */
  cloth(closing?: boolean): void;
  /** A burin biting into a point of the board. */
  engrave(): void;
  /** Coins set down on the counter. */
  buy(engraved?: boolean): void;
  /** The Ninth Bell in a scoring action. */
  bell(): void;
  /** A leaf of paper turned or unfolded. */
  page(): void;
  /** The ratchet on the settings control. */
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
  /** A ring of The Firmament turning one step: 0 the outer, heaviest and lowest, to 2 the inner. */
  ring(index: number): void;
  /** A device set down at the preparation: its case on the table, the catch, and one note from inside. */
  device(index: number): void;
  /** One action left in the Measure: the last peg, and two low notes settling home. Heard once, never an alarm. */
  lastAction(): void;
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
   * Reflection: two matching strings answer from opposite sides.
   */
  figure(kind: 'exchange' | 'bridge' | 'reflection'): void;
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

/** The chime's figures by step, each higher than the last. All of them keep to D E F# A B, since a star can light over the table's music. */
export const CHIMES = [[69, 74, 78], [71, 76, 81], [74, 78, 83], [78, 81, 86]] as const;

const vary = (spread: number) => 1 + (Math.random() * 2 - 1) * spread;

// Fade both edges of the excerpt, accounting for the change in playback speed.
function itemContact(ctx: AudioContext, sample: WorkshopSample, delay: number, gain: number, rate: number, cutoff: number) {
  if (!room(ALL_VOICES)) return;
  const take = workshopTake(sample);
  if (!take) return;
  const source = ctx.createBufferSource();
  source.buffer = take.buffer;
  source.playbackRate.value = rate;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = cutoff;
  filter.Q.value = -3;
  const volume = ctx.createGain();
  const t = ctx.currentTime + delay;
  const duration = take.length / rate;
  volume.gain.setValueAtTime(0, t);
  volume.gain.linearRampToValueAtTime(gain * take.gain, t + .008);
  volume.gain.setValueAtTime(gain * take.gain, t + duration * .64);
  volume.gain.linearRampToValueAtTime(0, t + duration);
  source.connect(filter);
  filter.connect(volume);
  volume.connect(out(ctx, 'item'));
  hold(source);
  source.start(t, take.offset, take.length);
}

function itemKnock(ctx: AudioContext, delay: number, frequency: number, gain: number): void {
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
  amp.connect(out(ctx, 'item'));
  hold(osc);
  osc.start(t);
  osc.stop(t + 0.14);
}

// Inspections and restocks excite the same material with different damping.
function soundMaterial(ctx: AudioContext, voice: WareVoice, gain: number, touch?: { tuning: number; decay: number }) {
  const mix = touch ? 'item' : 'game';
  const tuning = touch?.tuning ?? vary(.003);
  gain *= vary(.09);
  // A light strike needs a little more body once the metal attack is softened.
  if (touch && (voice === 'brass' || voice === 'silver')) gain *= 1.45;
  const ring = (hz: number, offset: number, strength: number, decay: number) =>
    harmonic(ctx, hz * tuning, offset, strength * gain, decay * vary(.06) * (touch?.decay ?? 1), mix);
  switch (voice) {
    case 'silver':
      ring(1760, 0, .026, .47);
      ring(3572, .008, .012, .28);
      ring(1751, .079, .011, .31);
      break;
    case 'lamp':
      if (touch) noise(ctx, 0, .18, .014 * gain, 'bandpass', 1600 * tuning, 800 * tuning, 1, mix);
      else noise(ctx, 0, .34, .023 * gain, 'highpass', 2800, 5400);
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
      if (touch) noise(ctx, 0, .16, .19 * gain, 'bandpass', 920 * tuning, 2200 * tuning, 1.4, mix);
      else noise(ctx, 0, .14, .027 * gain, 'bandpass', 920, 3200);
      break;
    default:
      const hz = voice === 'wood' ? 245 : voice === 'bone' ? 530 : 172;
      if (touch) itemKnock(ctx, 0, hz * tuning, .05 * gain);
      else thunk(ctx, 0, hz, .05 * gain);
      noise(ctx, 0, .064, .026 * gain, 'bandpass', touch ? 1150 * tuning : 1950, 780, 1, mix);
  }
}

export function createSounds(muted: () => boolean): Sounds {
  /** Whether a sound has already failed: said once in the console, not on every press. */
  let faulted = false;
  const inspect = createInspection();
  // Vary the little D-major figure between displays of the wares.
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

  // The original walnut/slate contact, with a different touch on successive drops.
  const knocks = [1, .94, 1.06, .97, 1.03];
  let knock = 0;
  let lastCatch = -Infinity;
  // Fingers release the pressure on the felt. Reserve the wooden impact for landing.
  function lift(ctx: AudioContext, fromBoard = false) {
    strike(ctx, 'felt', 0, (fromBoard ? .95 : 1.1) * vary(.04), fromBoard ? .023 : .019);
  }
  function lower(ctx: AudioContext) {
    strike(ctx, 'felt', 0, .92 * vary(.04), .04);
  }
  /** Each take already has the edge of the stone and the weight of the board in it. */
  function seat(ctx: AudioContext, at: number, size: number, weight: number, pan = 0) {
    if (!foley(ctx, 'timber', at, .162 * weight, .85 * size, pan)) {
      strike(ctx, 'walnut', at, .82 * size, .106 * weight, pan);
    }
  }
  /**
   * The stone's own voice over the knock of wood: each nature sounds like what it is made of. Rarer
   * stones sit heavier. Restrained: a plain stone is a plain knock.
   */
  const natureVoice = (ctx: AudioContext, at: number, feel: Feel) => {
    const heavy = feel.rarity === 'legendary' ? 1.35 : feel.rarity === 'rare' ? 1.18 : 1;
    switch (feel.nature) {
      case 'gold':
        foley(ctx, 'metal', at + .006, .031 * heavy, 1.19, feel.pan);
        break;
      case 'ruby':
        foley(ctx, 'glass', at + .003, .024 * heavy, 1.14, feel.pan);
        break;
      case 'ember':
        noise(ctx, at + 0.02, 0.012, 0.02, 'highpass', 4200);
        noise(ctx, at + 0.06, 0.009, 0.014, 'highpass', 5200);
        break;
      case 'mirror':
        foley(ctx, 'glass', at + .006, .026 * heavy, .83, feel.pan);
        harmonic(ctx, midi(81), at + .042, .009, .57);
        break;
      case 'crown':
        strike(ctx, 'felt', at, .61, .046 * heavy, feel.pan);
        foley(ctx, 'keys', at + .02, .02, .72, feel.pan);
        break;
      case 'void':
        thunk(ctx, at + 0.01, 82, 0.027);
        break;
      case 'eternal':
        tine(ctx, pitch(0, -1), at + 0.02, { gain: 0.009 * heavy, decay: 1.4 });
        break;
      case 'trickster':
        noise(ctx, at + 0.05, 0.012, 0.033, 'bandpass', 1900, 1700, 3);
        break;
      case 'phantom':
        noise(ctx, at, 0.22, 0.012, 'bandpass', 2600, 4200, 0.8);
        harmonic(ctx, midi(D3 + 31), at + 0.04, 0.006, 1.2);
        break;
      default:
        if (heavy > 1) thunk(ctx, at + 0.004, 130, 0.016 * heavy);
    }
    // A stone set on an engraved point meets brass as well as wood.
    if (feel.engraved) strike(ctx, 'brass', at + .008, .75, .019, feel.pan);
  };
  return {
    place(tier = 0, feel: Feel = {}) {
      play((ctx) => {
        // Skip the last pitch even on the same socket. Keep the grain of the
        // slate and the strength of the rebound independent of the pitch.
        knock = (knock + 1 + Math.floor(Math.random() * (knocks.length - 1))) % knocks.length;
        const rate = knocks[knock] * vary(.012);
        const weight = feel.nature === 'void' ? .7 : feel.rarity === 'legendary' ? 1.3 : feel.rarity === 'rare' ? 1.15 : 1;
        const size = (.86 + (feel.ring ?? 1) * .12) * rate / Math.sqrt(weight);
        // Keep the original balance between wood and slate in the quieter mix.
        const level = .6;
        strike(ctx, 'walnut', 0, size, .22 * weight * level, feel.pan);
        strike(ctx, 'slate', .002, rate, (feel.nature === 'void' ? .035 : .125) * vary(.07) * level, feel.pan);
        strike(ctx, 'walnut', .034 + Math.random() * .009, size * 1.11, .046 * vary(.12) * level, feel.pan);
        natureVoice(ctx, 0, feel);
        if (tier >= 3) noise(ctx, .05, .02, .06 * level, 'highpass', 3000);
      });
    },
    move(tier = 0, feel: Feel = {}) {
      play((ctx) => {
        const span = Math.min(4, Math.max(1, feel.distance ?? 1));
        const slide = 0.12 + span * 0.06;
        const pan = feel.pan ?? 0;
        noise(ctx, 0, slide, .019, 'bandpass', 830, 530, .8);
        if (feel.swap) strike(ctx, 'felt', slide - .055, .85, .039, -pan);
        seat(ctx, slide - .01, (.84 + (feel.ring ?? 1) * .12) * vary(.033), .73 + tier * .023, pan);
        if (feel.ghost) {
          // The Phantom leaves its ghost behind: breath, and a harmonic where it stood.
          noise(ctx, 0, 0.3, 0.011, 'bandpass', 3000, 1800, 0.7);
          harmonic(ctx, midi(D3 + 26), 0.02, 0.008, 1.6);
        } else natureVoice(ctx, slide - 0.02, feel);
      });
    },
    draw(rarity = 'common') {
      play((ctx) => {
        // Just the cloth for a refill. A second knock would echo the placement.
        noise(ctx, 0, .1, .019, 'bandpass', 850, 1200, .7);
        if (rarity === 'rare') tine(ctx, pitch(9, -1), 0.09, { gain: 0.016, decay: 0.7 });
        else if (rarity === 'legendary') {
          tine(ctx, pitch(11, -1), 0.09, { gain: 0.02, decay: 1 });
          tine(ctx, pitch(14, -1), 0.16, { gain: 0.014, decay: 1.1 });
        }
      });
    },
    prepare(lines) {
      play((ctx) => {
        // Two muted strings leave the phrase open. A fork answers from the other side.
        pluckString(ctx, midi(D3 + 12), .015, { gain: .059, mute: true, bright: .34, pan: -.15 });
        if (lines > 1) pluckString(ctx, midi(D3 + 19), .083, { gain: .061, mute: true, pan: .15 });
      });
    },
    multiply(factor, index, level) {
      play((ctx) => {
        const size = Math.min(1, Math.log2(Math.max(1, factor)) / 4);
        const rate = 2 ** ([0, 2, 4, 7, 9, 12][Math.min(5, Math.max(0, index))] / 12);
        strike(ctx, 'brass', 0, rate, .085 + size * .08, index % 2 ? .18 : -.18);
        if (factor >= 4) strike(ctx, 'walnut', .012, .74, .095 + level * .01);
      });
    },
    sealImpact(level) {
      play(ctx => {
        const peak = level === 6;
        // A short contact, the body of the table, then the collar ringing free.
        strike(ctx, 'slate', 0, .78, .11);
        strike(ctx, 'walnut', .006, peak ? .49 : .61, peak ? .43 : .34);
        strike(ctx, 'brass', .043, peak ? .50 : .75, peak ? .16 : .11);
      });
    },
    land(level) {
      play(ctx => {
        // The counter catches. A rapid cascade shares one ratchet tooth per 55 ms.
        if (ctx.currentTime - lastCatch < .055) return;
        lastCatch = ctx.currentTime;
        strike(ctx, 'walnut', 0, 1.34 - level * .1, .055 + level * .017, -.25);
        if (level >= 4) strike(ctx, 'slate', .026, .74, .065, -.25);
      });
    },
    cross(kind) {
      play(ctx => {
        strike(ctx, 'brass', 0, .5, .19);
        if (kind !== 'narrow') pluckString(ctx, midi(D3), .025, { gain: .23, bright: .37, t60: 2 });
        if (kind === 'overwhelming') strike(ctx, 'brass', .115, .75, .105);
      });
    },
    resolve(chain, level) {
      play((ctx) => {
        // A short chain leaves an open fifth. At eight the inner voices
        // join, then a ninth hangs over the tonic as the strings settle.
        const full = chain >= 8 || level >= 5;
        const long = chain >= 12 || level >= 6;
        const at = milestoneIndex(chain) >= 0 ? .27 : .09;
        const gain = .083 + Math.min(12, chain) * .003;
        pluckString(ctx, midi(38), at, { gain: .154, bright: .24, t60: 2.6, pan: -.13 });
        strum(ctx, full ? [57, 62, 66, 69] : [57, 62], at + .04, gain, true, .047);
        if (long) {
          pluckString(ctx, midi(76), at + .27, { instrument: 'harp', gain: .103, pan: .25, t60: 2.5 });
          pluckString(ctx, midi(74), at + .52, { instrument: 'harp', gain: .15, pan: -.1, t60: 3 });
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
        strike(ctx, 'walnut', 0, .55, .22);
        pluckString(ctx, midi(D3 - 12), .012, { gain: .28, bright: .3, t60: 2.2 });
        if (level >= 6) strike(ctx, 'brass', .11, .5, .115);
      });
    },
    relic(rarity, index = 0, tempoScale = 1) {
      play((ctx) => {
        const rate = { common: .72, uncommon: .88, rare: 1, legendary: 1.23 }[rarity];
        // Keep the rarity cue, with a heavier wooden catch as different relics join.
        const depth = Math.min(4, index);
        strike(ctx, 'slate', 0, rate, .09 + .018 * depth);
        // Separate the latch from the click without delaying the next scoring step.
        if (depth) strike(ctx, 'walnut', .15 * tempoScale, 1.12 - .13 * depth, .08 + .045 * depth);
        if (rarity === 'legendary') strike(ctx, 'brass', .045, .75, .07);
      });
    },
    grow() {
      play(ctx => {
        strike(ctx, 'walnut', 0, .86, .095);
        strike(ctx, 'walnut', .065, 1.29, .14);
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
        foley(ctx, 'paper', 0, .09, 1.24);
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
        // The study shares the nocturne's C sharp minor. Keep the little
        // instruments close to the desk, with the same room as the board.
        const piano = (note: number, at: number, gain: number, decay: number) =>
          tine(ctx, midi(note), at, { instrument: 'piano', gain, decay });
        switch (kind) {
          case 'star':
            [80, 75, 73].forEach((n, i) => piano(n, i * .123, .022 - i * .003, 1.68));
            break;
          case 'bell':
            // The weights 12, 8 and 6: a fifth and an octave over the heaviest bell.
            harmonic(ctx, midi(61 + step), 0, .05, 3.2);
            piano(73 + step, .004, .026, 1.9);
            strike(ctx, 'brass', 0, .9 + step * .03, .045);
            break;
          case 'below':
            // The fourth weight, 9, heard through the floor.
            harmonic(ctx, midi(61 + step), 0, .085, 5.4);
            harmonic(ctx, midi(61 + step), .9, .04, 4.6);
            thunk(ctx, 1.05, 130, .06);
            break;
          case 'stair':
            if (!foley(ctx, 'creak', 0, .1, .7)) noise(ctx, 0, .5, .034, 'bandpass', 240, 420, 5);
            thunk(ctx, .62, 96, .11);
            for (let i = 0; i < 4; i++) thunk(ctx, .95 + i * .19, 150 - i * 14, .05 - i * .009);
            break;
          case 'breath':
          case 'gutter':
            // A soft brush past the wick and one small catch as it flares again.
            noise(ctx, 0, .47, .081, 'lowpass', 670, 1720, .54);
            noise(ctx, .15, .28, .043, 'bandpass', 1280, 780, .8);
            if (kind === 'gutter') {
              noise(ctx, .18, .52, .017, 'bandpass', 3900, 2200, .7);
              strike(ctx, 'felt', .48, 1.35, .057);
            }
            break;
          case 'lift':
            lift(ctx);
            break;
          case 'set':
            seat(ctx, 0, vary(.04), .76);
            break;
          case 'return':
            lower(ctx);
            break;
          case 'refuse':
            thunk(ctx, 0, 150, .072);
            strike(ctx, 'walnut', .075, .78, .051);
            break;
          case 'mill':
            [61, 64, 68].forEach((n, i) => piano(n, [.035, .15, .314][i], .038 + .004*i, 1.8 + i*.25));
            break;
          case 'letter':
            // A soft escapement beneath each key. The last letter comes home.
            piano([56, 61, 64, 68, 71, 73, 75, 80, 73][Math.min(step, 8)], .006, .023, 1.15);
            strike(ctx, 'felt', 0, 1.28 * vary(.06), .032);
            break;
          case 'unlit':
            if (!foley(ctx, 'switch', 0, .114, .83)) strike(ctx, 'slate', 0, .8, .07);
            piano(56, .023, .031, 1);
            break;
          case 'book':
            if (!foley(ctx, 'leather', 0, .073, vary(.08))) noise(ctx, 0, .12, .042, 'bandpass', 900, 1500);
            break;
          case 'shelve':
          case 'lean':
            foley(ctx, 'book', 0, .078, .88 * vary(.07));
            strike(ctx, 'felt', .023, .8, .074);
            if (kind === 'lean') strike(ctx, 'walnut', .116, .86, .063);
            break;
          case 'hourglass':
            strike(ctx, 'walnut', 0, 1.1, .068);
            foley(ctx, 'glass', .38, .056, .68);
            thunk(ctx, .42, 180, .066);
            noise(ctx, .46, 1.07, .023, 'bandpass', 4600, 2900, .7);
            break;
          case 'armillary': {
            let at = 0;
            for (let i = 0; i < 5; i++) {
              strike(ctx, 'slate', at, 1.12 * vary(.064), .04 * (1 - i/10));
              at += .074 * 1.26 ** i;
            }
            break;
          }
          case 'jar':
            foley(ctx, 'glass', 0, .046, .76);
            for (let i = 0; i < 3; i++) strike(ctx, 'felt', i * .064 * vary(.15), vary(.21), .043 * vary(.28));
            break;
          case 'slosh':
          case 'squelch':
            if (!foley(ctx, 'water', 0, .092, kind === 'slosh' ? .91 : .59)) {
              noise(ctx, 0, .23, .037, 'bandpass', 520, 1250, 2);
              noise(ctx, .18, .27, .03, 'bandpass', 1100, 480, 2);
            }
            foley(ctx, 'glass', .3, .043, .69);
            break;
          case 'bubble':
            for (const at of [0, .126, .324, .39, .64]) {
              if (!foley(ctx, 'drop', at, .078 * vary(.22), vary(.27))) strike(ctx, 'felt', at, 2*vary(.21), .064);
            }
            break;
          case 'glass':
            foley(ctx, 'glass', .36, .086, .79);
            thunk(ctx, .365, 260, .05);
            break;
          case 'puff':
            noise(ctx, 0, .32, .052, 'lowpass', 1400, 260, .7);
            foley(ctx, 'brush', .08, .057, 1.23);
            break;
          case 'chatter':
            for (const at of [0, .052, .135, .21, .318]) strike(ctx, 'slate', at, 1.14*vary(.12), .08*vary(.16));
            break;
          case 'creak':
            if (!foley(ctx, 'creak', 0, .083, vary(.14))) noise(ctx, 0, .36, .027, 'bandpass', 320, 470, 5);
            foley(ctx, 'creak', .78, .039, .82);
            break;
          case 'clink':
            foley(ctx, 'keys', 0, .109, .85);
            strike(ctx, 'brass', .08, .79, .043);
            break;
          case 'tick': {
            let at = 0;
            for (let i = 0; i < 10; i++) {
              strike(ctx, 'walnut', at, i % 2 ? 1.75 : 1.57, .061);
              at += .045 + i * .008;
            }
            strike(ctx, 'brass', at, .75, .095);
            break;
          }
          case 'shriek':
            // A tiny creak as the mandrake tugs against its pot.
            if (!foley(ctx, 'creak', 0, .103, 1.89)) noise(ctx, 0, .15, .041, 'bandpass', 1300, 980);
            strike(ctx, 'felt', .34, .94, .087);
            break;
          case 'hum':
            pluckString(ctx, midi(50), 0, { gain: .108, t60: 2.5, mute: true });
            harmonic(ctx, midi(57), .12, .032, 2);
            break;
          case 'chime':
            foley(ctx, 'glass', 0, .038, .93);
            (CHIMES[step] ?? CHIMES[0]).forEach((n, i) => harmonic(ctx, midi(n), i*.104, .036 - i*.005, 1.55));
            break;
          case 'drawer':
            foley(ctx, 'creak', 0, .072, 1.12);
            foley(ctx, 'leather', .46, .1, .78);
            thunk(ctx, .68, 150, .072);
            break;
          case 'grind':
            for (const at of [0, .24, .49]) foley(ctx, 'brush', at, .077, 1.33*vary(.14));
            thunk(ctx, .68, 200, .048);
            break;
          case 'leaf':
          case 'paper':
          case 'rustle':
            if (!foley(ctx, 'paper', 0, kind === 'leaf' ? .118 : .078, kind === 'rustle' ? 1.56 : vary(.1))) {
              noise(ctx, 0, .24, .046, 'bandpass', 1600, 3800);
            }
            break;
          case 'squeak':
            for (const at of [0, .22]) {
              if (!foley(ctx, 'leather', at, .072, 1.34*vary(.04))) noise(ctx, at, .09, .026, 'bandpass', 1300, 900);
            }
            break;
        }
      });
    },
    sparkle() {
      play(ctx => pluckString(ctx, midi(D3 + 19), 0, { gain: .075, bright: .4, mute: true }));
    },
    coins(count) {
      play(ctx => {
        const n = Math.min(6, Math.max(1, count));
        if (!foley(ctx, n > 2 ? 'coins' : 'silver', 0, .11, vary(.064))) strike(ctx, 'brass', 0, 1, .077);
        for (let i = 0; i < n; i++) strike(ctx, 'slate', i * .068, 1.12 * vary(.12), .035 / Math.sqrt(i+1));
        strike(ctx, 'felt', n * .072, .9, .098);
      });
    },
    inspectWare(voice, id, action = 'select') {
      // A brush just sounds the material. Selection also lets the item rock back.
      play(ctx => {
        const touch = inspect(voice, id, action, ctx.currentTime);
        const { hit, gain, rate, cutoff } = touch;
        if (hit) {
          itemContact(ctx, hit.sample, 0, .082 * gain, rate, cutoff);
          if (touch.select && hit.returnAt) itemContact(ctx, 'click', hit.returnAt, .014 * gain, rate * .85, cutoff * .8);
        }
        soundMaterial(ctx, voice, hit ? gain * .78 : gain, touch);
      });
    },
    passage(entering) {
      // A low D opens the room. The fifth falls back to D as the table returns.
      play(ctx => {
        if (!entering) pluckString(ctx, midi(D3 + 7), 0, { gain: .048, bright: .16, t60: .85 });
        pluckString(ctx, midi(D3), entering ? 0 : .115, { gain: .095, bright: .22, t60: 1.65 });
      });
    },
    wareArrival(rank, index, voice, id) {
      play((ctx) => {
        if (voice) {
          if (id) {
            const { sample, speed } = contact(id, voice);
            foley(ctx, sample, 0, .082 * .3, speed * vary(.018));
          }
          soundMaterial(ctx, voice, id ? .3 * .78 : .3);
        }
        if (index === 0 || figure < 0) figure = (figure + 1) % figures.length;
        const line = figures[figure];
        const step = line[index % line.length];
        const decay = { common: .92, uncommon: 1.08, rare: 1.35, legendary: 1.8 }[rank];
        pluckString(ctx, pitch(step, -1), 0, {
          instrument: 'guitar', gain: (voice ? .053 : .064) * vary(.06), bright: .22,
          t60: decay, pan: Math.min(.24, index * .16 - .24),
        });
      });
    },
    acquire(rarity) {
      play(ctx => {
        strike(ctx, 'felt', .05, .86, .135);
        if (rarity !== 'common') strike(ctx, 'slate', .12, 1.13, .09);
        if (rarity === 'rare' || rarity === 'legendary') strike(ctx, 'brass', .16, .75, .11);
        if (rarity === 'legendary') strum(ctx, CHORDS[0].notes, .25, .065, true, .03);
      });
    },
    service(kind) {
      play((ctx) => {
        switch (kind) {
          case 'inscribe':
          case 'carve':
            // A punch struck into the stone, then the burin cleaning the cut.
            thunk(ctx, 0, 260, 0.07);
            foley(ctx, 'metal', .002, .081, .83);
            noise(ctx, 0.06, 0.18, 0.05, 'bandpass', 2600, 3800, 4);
            tine(ctx, 1760, 0.22, { gain: 0.018, decay: 0.4 });
            break;
          case 'dye':
            // A brush dipped, and the colour taken up.
            foley(ctx, 'drop', 0, .098, .74);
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
            for (const at of [0, .174]) foley(ctx, 'brush', at, .108, 1.4 * vary(.08));
            tine(ctx, pitch(11), 0.3, { gain: 0.02, decay: 0.6 });
            break;
          case 'study':
            // A page turned, and a note understood.
            foley(ctx, 'paper', 0, .134, 1.08);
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
        foley(ctx, 'brush', 0, .114, 1.14);
        thunk(ctx, 0.01, 110, 0.06);
      });
    },
    mill({ double, tier, surge, count, color, reformed }) {
      play(ctx => {
        // One struck key per line. A Restoration answers in reverse order.
        const root = { red: 0, blue: 7, green: 4, trinity: 12 }[color ?? 'red'];
        const gain = .094 + Math.min(1, surge) * .046;
        const lines = Math.min(3, Math.max(double ? 2 : 1, count));
        if (reformed) strike(ctx, 'slate', 0, 1.27, .08, .16);
        for (let i = 0; i < lines; i++) {
          const step = root + 5 * (reformed ? -i : i);
          strike(ctx, 'walnut', (reformed ? .055 : 0) + i * .075,
            2 ** (step / 12), gain / Math.sqrt(i + 1), (i - (lines - 1) / 2) * .32);
        }
        if (tier >= 3) strike(ctx, 'felt', .01, .7, .145);
        // The first mill already has a musical answer, even at Immediate
        // tempo. The next links come from connect(), in the scorer's order.
        if (hasInstruments()) {
          const answer = { red: 69, blue: 74, green: 78, trinity: 81 }[color ?? 'red'];
          pluckString(ctx, midi(answer), .082, { instrument: 'harp', gain: .086, bright: .29, t60: 1.86, pan: .18 });
          if (lines > 1) pluckString(ctx, midi(reformed ? 62 : 74), .172,
            { instrument: 'harp', gain: .072, bright: .29, t60: 2.24, pan: -.2 });
        }
      });
    },
    pluck(chain, tier = 0) {
      play((ctx) => {
        const link = Math.max(1, chain);
        const { step, lead, chord, bright, t60 } = ladderVoice(link);
        const beyond = Math.max(0, link - 1 - LADDER_TOP);
        const pan = -0.35 + (step / LADDER_TOP) * 0.7;
        // First the player alone. The harp takes the upper register from
        // the guitar. Keep even a very developed instrument close to concert pitch.
        const detune = (Math.random() - .5) * tier;
        const solo = link < 6 ? 'guitar' : 'harp';
        pluckString(ctx, lead, 0, { instrument: solo, gain: .34 * vary(.038), bright, t60, pan, detune, lead: true });
        if (link >= 2) pluckString(ctx, midi(chord.bass), .012, { gain: .16, bright: .32, t60: 3, pan: -.2 });
        if (link >= 3) harmonic(ctx, link < 11 ? lead * 2 : lead / 2, .044, .039, 1.65);

        // Leave space for each milestone's run and the notes of the stones.
        // Between milestones, open the voicing instead of repeating the whole chord.
        if (milestoneIndex(link) >= 0 || !room(24)) return;
        if (link >= 5) {
          const pair = link % 2 ? [chord.notes[1], chord.notes.at(-1)!] : [chord.notes[0], chord.notes[2]];
          strum(ctx, pair, .067, .099, link % 2 === 1, .058);
        }
        if (link >= 8) {
          // A quiet answer on the opposite side. Above the top D, a moving
          // inner line keeps climbing through the octave below the held note.
          const reply = beyond ? 11 + ((beyond - 1) % 5) : link - 2;
          pluckString(ctx, midi(D3 + ladderStep(reply)), .164,
            { instrument: 'harp', gain: .108, bright: .49, t60: 1.48, pan: -pan });
          if (link >= 12) pluckString(ctx, midi(D3 + ladderStep(reply + 1)), .254,
            { instrument: 'harp', gain: .096, bright: .54, t60: 1.84, pan: pan * .65 });
        }
      });
    },
    flourish(chain) {
      play((ctx) => {
        const index = Math.max(0, milestoneIndex(chain));
        const run = flourishRun(chain);
        const spacing = [.07, .06, .05, .042, .04, .036][index];
        // Shape one sweep. Play the last two, very high runs an octave
        // lower on the harp. Their wider span, bass and lingering piano
        // answer carry the arrival without a shrill D7.
        run.forEach((note, i) => {
          const phase = i / (run.length - 1);
          // A very rapid cascade can fill the ornament budget. Reserve
          // space for the arrival instead of dropping the end of the phrase.
          if (!room(28) && i % 2 && phase < 1) return;
          const gain = .084 + .043 * Math.sin(phase * Math.PI) + (phase === 1 ? .048 : 0);
          pluckString(ctx, midi(index >= 4 ? note - 12 : note), .18 + i * spacing,
            { instrument: 'harp', gain, lead: phase === 1, bright: .46, t60: phase === 1 ? 2.1 : .94, pan: -.38 + phase * .76 });
        });
        const end = .18 + run.length * spacing;
        if (index >= 2) harmonic(ctx, midi(81), end, .038, 2.1);
        if (index >= 3) pluckString(ctx, midi(38), .16, { gain: .177, bright: .3, t60: 3.2, pan: -.2 });
        if (index >= 4) {
          for (const [i, note] of [62, 69, 74].entries()) {
            pluckString(ctx, midi(note), end + .06 * i, { instrument: 'piano', gain: .117, bright: .28, t60: 2.7 });
          }
        }
        if (index === 5) harmonic(ctx, midi(78), end + .26, .05, 2.7);
      });
    },
    slack(chain) {
      play((ctx) => {
        // A hand damps two strings and releases a little tension.
        const depth = -22 - Math.min(36, chain * 2);
        pluckString(ctx, midi(D3 - 12), 0, { gain: 0.16, bright: 0.3, t60: .8, bend: depth, mute: true, pan: -0.1 });
        if (chain >= 5) pluckString(ctx, midi(D3 - 5), 0.05, { gain: 0.1, bright: 0.25, t60: .72, bend: depth * 0.8, mute: true, pan: 0.15 });
        noise(ctx, 0, 0.05, 0.05, 'bandpass', 900, 500, 2);
      });
    },
    rattle(intensity) {
      play((ctx) => {
        const n = intensity > .7 ? 3 : 2;
        for (let i = 0; i < n; i++) {
          strike(ctx, 'slate', .045 + i * .042, vary(.18), (.055 + intensity * .036) / (i+1), (i-1) * .22);
        }
        foley(ctx, 'keys', .048, .039 * intensity, .76);
      });
    },
    pulse(step, rising) {
      play((ctx) => {
        const root = midi(D3 + ladderStep(1 + Math.min(step, 5)));
        pluckString(ctx, root, .018, { gain: rising ? .136 : .09, t60: 1.37, bright: .24 });
        pluckString(ctx, root * 2, .1, { instrument: 'harp', gain: .081, t60: 1.64 });
        strike(ctx, 'felt', 0, .68, .11);
      });
    },
    stoneNote(color, step, x, quiet) {
      // Three inversions of D major, matching the F sharp in both table scores.
      const offset = { red: 0, green: 1, blue: 2, prismatic: 3 }[color];
      const pitch = [0, 4, 7, 12, 16, 19, 24, 28, 31][offset + step % 3 + (step >= 3 ? 3 : 0)];
      play(ctx => {
        pluckString(ctx, midi(D3 + pitch), 0, {
          instrument: 'harp', gain: (quiet ? .042 : .115) / Math.sqrt(1 + step * .13),
          bright: quiet ? .18 : .4 + offset * .064, mute: quiet,
          pan: (x - 50) / 85, t60: quiet ? .23 : .88,
        });
      });
    },
    clack(step) {
      play(ctx => {
        const rate = .86 + (step % 6) * .06;
        strike(ctx, 'walnut', 0, rate, .068);
      });
    },
    reveal(rarity, step) {
      play((ctx) => {
        // Stones settle on the cloth: a soft knock, muffled. A rarer stone hums one quiet note.
        strike(ctx, 'felt', 0, (.94 + (step % 4) * .072) * vary(.048), .117);
        if (rarity === 'uncommon') tine(ctx, pitch(4 + (step % 3), -1), 0.01, { gain: 0.018, decay: 0.6 });
        else if (rarity === 'rare') tine(ctx, pitch(7 + (step % 3), -1), 0.01, { gain: 0.024, decay: 0.9 });
        else if (rarity === 'legendary') pluckString(ctx, midi(50), 0.02, { gain: 0.16, bright: 0.35, t60: 2.2 });
      });
    },
    prize(index, degree) {
      play(ctx => {
        // Each note starts with its own reveal. Skipping cannot queue the rest of the scale.
        const key = degree ? 74 : [62, 66, 69, 71, 73, 74][index] ?? 74;
        const bell = (note: number, delay: number, volume: number) => {
          const hz = midi(note);
          harmonic(ctx, hz, delay, .14 * volume, 2.5, 'item');
          harmonic(ctx, hz * .5, delay + .01, .095 * volume, 1.9, 'item');
          harmonic(ctx, hz * 2.007, delay, .054 * volume, 1.4, 'item');
          harmonic(ctx, hz * 3.008, delay, .019 * volume, .96, 'item');
        };
        noise(ctx, 0, .27, .04, 'bandpass', 680, 2580, .67);
        strike(ctx, 'felt', .04, .9, .15);
        bell(key, .09, 1);
        bell(key + 12, .26, .22);
        if (degree) {
          bell(78, .21, .56);
          bell(81, .36, .48);
          bell(86, .5, .28);
        }
      });
    },
    cloth(closing = false) {
      play(ctx => {
        if (!foley(ctx, closing ? 'leather' : 'brush', 0, .072, closing ? .81 : .86)) {
          noise(ctx, 0, .34, .066, 'lowpass', closing ? 1400 : 700, closing ? 500 : 1300, .7);
        }
        if (closing) strike(ctx, 'slate', .24, .82, .077);
      });
    },
    engrave() {
      play(ctx => {
        foley(ctx, 'metal', 0, .085, .95);
        strike(ctx, 'slate', .005, 1.14, .118);
        noise(ctx, .04, .24, .055, 'bandpass', 2400, 3400, 3);
        strike(ctx, 'brass', .27, .75, .06);
      });
    },
    buy(engraved) {
      play(ctx => {
        if (!foley(ctx, 'coins', .02, .092, vary(.06))) strike(ctx, 'brass', .044, .75, .109);
        strike(ctx, 'walnut', 0, .91, .109);
        if (engraved) {
          foley(ctx, 'cover', .448, .086, .84);
          strike(ctx, 'felt', .46, .81, .122);
        }
      });
    },
    bell() {
      play(ctx => {
        if (!foley(ctx, 'bell', 0, .087, .56)) strike(ctx, 'brass', 0, .75, .118);
      });
    },
    page() {
      play(ctx => {
        if (!foley(ctx, 'paper', 0, .072, vary(.09))) {
          noise(ctx, 0, .21, .068, 'bandpass', 1150, 2800, .75);
          noise(ctx, .125, .142, .039, 'bandpass', 2600, 850, .8);
        }
        strike(ctx, 'felt', .29, 1.06, .068);
      });
    },
    ratchet() {
      play(ctx => {
        strike(ctx, 'slate', 0, 1.31, .082);
        strike(ctx, 'walnut', .054, 1.09, .092);
      });
    },
    lift(fromBoard = false) {
      play(ctx => lift(ctx, fromBoard));
    },
    lower() {
      play(lower);
    },
    refuse() {
      play((ctx) => {
        // The stone meets the rim of the point, rocks once, and stays in the fingers. Wood only, no bell.
        strike(ctx, 'walnut', 0, .82, .135);
        noise(ctx, 0, 0.02, 0.07, 'bandpass', 760, 620, 2);
        strike(ctx, 'walnut', .075, .67, .088);
        noise(ctx, 0.075, 0.015, 0.04, 'bandpass', 620, 520, 2);
      });
    },
    short() {
      play(ctx => {
        foley(ctx, 'leather', 0, .104, .81);
        foley(ctx, 'silver', .084, .061, .75);
        strike(ctx, 'felt', .143, .83, .106);
      });
    },
    board(index) {
      play((ctx) => {
        // A board of merels laid down: the slab meets the table, and the stones in their tray shift.
        const weight = [1, 0.92, 1.08, 0.96, 1.04, 0.9][((index % 6) + 6) % 6];
        thunk(ctx, 0, 92 * weight, 0.13);
        foley(ctx, 'book', 0, .144, weight * .74);
        for (const at of [.056, .09, .152]) strike(ctx, 'slate', at, vary(.14), .054);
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
    ring(index) {
      play(ctx => {
        // Brass teeth going by under the rim, then the ring dropping into its rest.
        for (let i = 0; i < 5; i++) strike(ctx, 'slate', .03 + i * .075, vary(.05), .03 + i * .004);
        foley(ctx, 'latch', .41, .085, .78 + index * .13);
        tine(ctx, midi([50, 57, 62][index] ?? 57), .43, { instrument: 'piano', gain: .038, decay: 1.7 });
      });
    },
    device(index) {
      play(ctx => {
        const key = [61, 68, 64, 71, 63, 66][((index % 6) + 6) % 6];
        thunk(ctx, 0, 150, .081);
        foley(ctx, 'latch', .072, .091, .92);
        tine(ctx, midi(key), .153, { instrument: 'piano', gain: .045, decay: 1.45 });
      });
    },
    restock(engraved) {
      play(ctx => {
        foley(ctx, engraved ? 'leaf' : 'leather', 0, .104, .91);
        thunk(ctx, .3, 130, .103);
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
      play(ctx => {
        if (!foley(ctx, 'switch', 0, .065, vary(.08))) strike(ctx, 'slate', 0, 1.16, .067);
        strike(ctx, 'walnut', .009, 1.19, .055);
      });
    },
    setDown() {
      play(ctx => {
        if (!foley(ctx, 'cover', 0, .059, .88 * vary(.05))) noise(ctx, 0, .12, .044, 'lowpass', 1100, 400, .8);
        strike(ctx, 'felt', .032, .89, .052);
      });
    },
    deal(count) {
      play((ctx) => {
        const n = Math.min(6, Math.max(1, count));
        foley(ctx, 'brush', 0, .05, .96);
        for (let i = 0; i < n; i++) {
          const at = i * .085 + Math.random() * .016;
          strike(ctx, 'felt', at + .042, 1.09 * vary(.13), .073);
        }
      });
    },
    win(tier = 0) {
      play(ctx => {
        // The counter already announced the crossing. Close the book on two strings.
        pluckString(ctx, midi(D3 + 7), 0, { gain: .18, bright: .4, t60: 1.2 });
        pluckString(ctx, midi(D3 + 12), .115, { gain: .24, bright: .45 + tier * .06, t60: 2 });
      });
    },
    lose() {
      play(ctx => {
        foley(ctx, 'book', .132, .102, .73);
        strike(ctx, 'walnut', .18, .62, .19);
        strike(ctx, 'felt', .25, .78, .11);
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
          for (const pan of [-0.65, 0.65]) {
            pluckString(ctx, midi(D3 + 12), pan < 0 ? 0.04 : 0.21, { gain: 0.23, bright: 0.55, t60: 2.8, pan });
          }
          harmonic(ctx, midi(D3 + 31), 0.3, 0.03, 2.6);
        }
      });
    },
  };
}
