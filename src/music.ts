import { effectsRoom, existingContext } from './audio';
import type { InstrumentId } from './game/types';
import { compose, motto as mottoOf, sceneKey, type Bar, type Composer, type Live, type Note, type Scene, type Voice } from './score';

/**
 * The music, played. `src/score.ts` writes the bars; this file gives them voices and keeps time.
 *
 * The voices are the house's own, synthesised like the effects and never sampled: nylon strings (the
 * same Karplus–Strong pluck as the Crescendo), a music box's steel tines, a parlour reed organ, a glass
 * harmonica, small bells and a mechanism's tick. The room is a long, dark reverb.
 *
 * It keeps time a bar at a time, a little over a second ahead of the clock, and plays through the
 * shared audio context, so it never starts before the page has been touched. A new place is a new
 * piece: the old one fades as the new one comes in. While an action is played out it steps back and
 * only listens, and it is put away whenever sound is off or its volume is nothing.
 */

/** Each voice's level, before the music volume. Set by ear, then checked by rendering (scripts/music). */
const LEVEL: Record<Voice, number> = {
  guitar: 0.15,
  bass: 0.185,
  box: 0.08,
  bell: 0.048,
  glass: 0.042,
  organ: 0.0105,
  reed: 0.06,
  chime: 0.024,
  tick: 0.05,
};

/** The whole music bus at full music volume. Kept well under the effects: it is the room, not the table. */
const MASTER = 2;

/** How far ahead bars are written, and how often the clock is looked at. */
const LOOKAHEAD = 1.4;
const INTERVAL_MS = 200;

/** Beyond these many voices sounding, ornaments are dropped first, then the accompaniment; never the bed. */
const CROWD: Record<Note['rank'], number> = { 0: 72, 1: 52, 2: 36 };

/* ───────────── the stage: the bus, the room and the ducking ───────────── */

export interface Stage {
  ctx: BaseAudioContext;
  /** Every piece plays into this. */
  input: GainNode;
  /** Lowered while an action is played out. */
  duck: GainNode;
  /** The music volume. */
  master: GainNode;
  /** Voices sounding or scheduled; null where nobody counts (an offline render). */
  voices: { count: number } | null;
}

function room(ctx: BaseAudioContext, seconds: number): AudioBuffer {
  const length = Math.floor(ctx.sampleRate * seconds);
  const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
  const pre = Math.floor(ctx.sampleRate * 0.02);
  for (let channel = 0; channel < 2; channel++) {
    const data = buffer.getChannelData(channel);
    let smooth = 0;
    for (let i = pre; i < length; i++) {
      const t = (i - pre) / (length - pre);
      // Darker than the strings' room: the noise is smoothed harder, and darker still as it dies.
      smooth += (0.22 - 0.14 * t) * ((Math.random() * 2 - 1) - smooth);
      data[i] = smooth * (1 - t) ** 3;
    }
  }
  return buffer;
}

export function buildStage(ctx: BaseAudioContext, out: AudioNode, counted: boolean): Stage {
  const input = ctx.createGain();
  // Nothing below the lowest bass string, and a little treble taken off: the music sits behind the table.
  const floor = ctx.createBiquadFilter();
  floor.type = 'highpass';
  floor.frequency.value = 48;
  floor.Q.value = 0.54;
  const floor2 = ctx.createBiquadFilter();
  floor2.type = 'highpass';
  floor2.frequency.value = 48;
  floor2.Q.value = 1.3;
  const mud = ctx.createBiquadFilter();
  mud.type = 'peaking';
  mud.frequency.value = 300;
  mud.Q.value = 0.9;
  mud.gain.value = -2;
  const shelf = ctx.createBiquadFilter();
  shelf.type = 'highshelf';
  shelf.frequency.value = 4200;
  shelf.gain.value = -5;
  input.connect(floor);
  floor.connect(floor2);
  floor2.connect(mud);
  mud.connect(shelf);
  const glue = ctx.createDynamicsCompressor();
  glue.threshold.value = -24;
  glue.ratio.value = 2.5;
  glue.attack.value = 0.02;
  glue.release.value = 0.3;
  const dry = ctx.createGain();
  dry.gain.value = 0.72;
  shelf.connect(dry);
  dry.connect(glue);
  // The room hears only the middle: its low end would be mud, and its top hiss.
  const send = ctx.createBiquadFilter();
  send.type = 'bandpass';
  send.frequency.value = 900;
  send.Q.value = 0.35;
  const reverb = ctx.createConvolver();
  reverb.buffer = room(ctx, 3.4);
  const wet = ctx.createGain();
  wet.gain.value = 0.5;
  shelf.connect(send);
  send.connect(reverb);
  reverb.connect(wet);
  wet.connect(glue);
  const duck = ctx.createGain();
  const master = ctx.createGain();
  master.gain.value = MASTER;
  glue.connect(duck);
  duck.connect(master);
  master.connect(out);
  return { ctx, input, duck, master, voices: counted ? { count: 0 } : null };
}

/* ───────────── the voices ───────────── */

function hz(midi: number): number {
  return 440 * 2 ** ((midi - 69) / 12);
}

/*
 * The strings are rendered at a lower rate than the page plays (they are rolled off above 4 kHz anyway),
 * one buffer for every second semitone, the rest reached by playing it a little faster. That keeps a
 * whole piece's strings to a few megabytes.
 */
const STRING_RATE = 22050;
const strings = new WeakMap<BaseAudioContext, Map<string, { buffer: AudioBuffer; actual: number }>>();

function stringBuffer(ctx: BaseAudioContext, frequency: number, bright: number, t60: number): { buffer: AudioBuffer; actual: number } {
  let cache = strings.get(ctx);
  if (!cache) {
    cache = new Map();
    strings.set(ctx, cache);
  }
  const fs = STRING_RATE;
  const period = Math.max(2, Math.round(fs / frequency - 0.5));
  const actual = fs / (period + 0.5);
  const key = `${period}|${bright}|${t60}`;
  const cached = cache.get(key);
  if (cached) return cached;
  const length = Math.ceil(fs * (t60 + 0.2));
  const buffer = ctx.createBuffer(1, length, fs);
  const y = buffer.getChannelData(0);
  const a = 0.12 + 0.8 * bright;
  let lp = 0;
  for (let i = 0; i < period; i++) {
    lp += a * ((Math.random() * 2 - 1) - lp);
    y[i] = lp;
  }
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
  const loss = 0.001 ** (1 / (t60 * actual));
  y[period] = loss * y[0];
  for (let n = period + 1; n < length; n++) y[n] = loss * 0.5 * (y[n - period] + y[n - period - 1]);
  const fade = Math.floor(fs * 0.08);
  for (let i = 0; i < fade; i++) y[length - 1 - i] *= i / fade;
  const made = { buffer, actual };
  if (cache.size >= 72) cache.delete(cache.keys().next().value!);
  cache.set(key, made);
  return made;
}

function noiseBuffer(ctx: BaseAudioContext): AudioBuffer {
  const length = Math.floor(ctx.sampleRate * 0.02);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length) ** 3;
  return buffer;
}
const ticks = new WeakMap<BaseAudioContext, AudioBuffer>();

interface Strike {
  ctx: BaseAudioContext;
  out: AudioNode;
  note: Note;
  /** When it starts, and how long it is held, in seconds. */
  t: number;
  held: number;
  gain: number;
  /** Mark a node as a voice until it ends. */
  hold: (node: AudioScheduledSourceNode) => void;
}

function panned(ctx: BaseAudioContext, node: AudioNode, pan: number): AudioNode {
  if (!pan || !('createStereoPanner' in ctx)) return node;
  const panner = ctx.createStereoPanner();
  panner.pan.value = Math.max(-1, Math.min(1, pan));
  node.connect(panner);
  return panner;
}

function vibrato(ctx: BaseAudioContext, target: AudioParam, frequency: number, cents: number, t: number, end: number, rate = 5): void {
  const lfo = ctx.createOscillator();
  const depth = ctx.createGain();
  lfo.frequency.value = rate + Math.random() * 0.8;
  depth.gain.value = frequency * (2 ** (cents / 1200) - 1);
  lfo.connect(depth);
  depth.connect(target);
  lfo.start(t);
  lfo.stop(end);
}

/** A nylon string, plucked; the bass a little darker and a little longer. */
function pluck({ ctx, out, note, t, gain, hold }: Strike): void {
  const bass = note.voice === 'bass';
  const midi = note.midi;
  const base = midi - (((midi % 2) + 2) % 2);
  const bright = Math.round(Math.min(0.9, Math.max(0.1, note.tone ?? (bass ? 0.3 : 0.45))) * 5) / 5;
  const t60 = bass ? 2.6 : midi >= 72 ? 1.6 : 2.2;
  const { buffer, actual } = stringBuffer(ctx, hz(base), bright, t60);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const rate = hz(midi) / actual;
  source.playbackRate.value = rate;
  if (note.detune) source.detune.value = note.detune;
  const amp = ctx.createGain();
  amp.gain.value = gain;
  let node: AudioNode = source;
  if (bass) {
    const body = ctx.createBiquadFilter();
    body.type = 'lowpass';
    body.frequency.value = 900;
    node.connect(body);
    node = body;
  }
  node.connect(amp);
  panned(ctx, amp, note.pan).connect(out);
  hold(source);
  source.start(t);
  source.stop(t + buffer.duration / rate + 0.05);
}

/** A steel tine of a music box: a sine, and a bright inharmonic ping that dies at once. */
function tine({ ctx, out, note, t, gain, hold }: Strike): void {
  const f = hz(note.midi);
  const decay = Math.max(0.6, Math.min(1.8, 1.8 - (note.midi - 72) * 0.04));
  const amp = ctx.createGain();
  amp.gain.setValueAtTime(0.0001, t);
  amp.gain.exponentialRampToValueAtTime(gain, t + 0.004);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + decay);
  const body = ctx.createOscillator();
  body.type = 'sine';
  body.frequency.value = f;
  if (note.detune) body.detune.value = note.detune;
  if (note.warble) vibrato(ctx, body.frequency, f, note.warble, t, t + decay + 0.05, 6);
  body.connect(amp);
  const ping = ctx.createOscillator();
  const pingAmp = ctx.createGain();
  ping.frequency.value = Math.min(f * 6.27, ctx.sampleRate / 2 - 200);
  pingAmp.gain.setValueAtTime(gain * 0.3, t);
  pingAmp.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
  ping.connect(pingAmp);
  pingAmp.connect(amp);
  panned(ctx, amp, note.pan).connect(out);
  hold(body);
  body.start(t);
  body.stop(t + decay + 0.05);
  ping.start(t);
  ping.stop(t + 0.07);
}

/** A small bell: a hum an octave down, the strike tone, its minor third and fifth, and the nominal. */
function bell({ ctx, out, note, t, gain, hold }: Strike): void {
  const f = hz(note.midi);
  const amp = ctx.createGain();
  amp.gain.value = gain;
  panned(ctx, amp, note.pan).connect(out);
  const partials: [number, number, number][] = [[0.5, 0.5, 3.4], [1, 1, 2.6], [1.19, 0.35, 1.7], [1.5, 0.22, 1.3], [2, 0.3, 1.1]];
  let longest: OscillatorNode | null = null;
  for (const [ratio, level, decay] of partials) {
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.frequency.value = Math.min(f * ratio, ctx.sampleRate / 2 - 200);
    env.gain.setValueAtTime(0.0001, t);
    env.gain.exponentialRampToValueAtTime(level, t + 0.003);
    env.gain.exponentialRampToValueAtTime(0.0001, t + decay);
    osc.connect(env);
    env.connect(amp);
    osc.start(t);
    osc.stop(t + decay + 0.05);
    longest ??= osc;
  }
  if (longest) hold(longest);
}

/** A glass harmonica: a wet finger on a turning bowl. It swells in, sings and fades. */
function glass({ ctx, out, note, t, held, gain, hold }: Strike): void {
  const f = hz(note.midi);
  const end = t + held + 1.4;
  const amp = ctx.createGain();
  amp.gain.setValueAtTime(0.0001, t);
  amp.gain.exponentialRampToValueAtTime(gain, t + 0.14);
  amp.gain.setTargetAtTime(gain * 0.7, t + 0.14, held * 0.5 + 0.1);
  amp.gain.setTargetAtTime(0.0001, t + held, 0.4);
  const body = ctx.createOscillator();
  body.frequency.value = f;
  if (note.detune) body.detune.value = note.detune;
  vibrato(ctx, body.frequency, f, note.warble || 4, t, end, 4.6);
  const second = ctx.createOscillator();
  const secondAmp = ctx.createGain();
  second.frequency.value = Math.min(f * 2, ctx.sampleRate / 2 - 200);
  secondAmp.gain.value = 0.12;
  second.connect(secondAmp);
  secondAmp.connect(amp);
  body.connect(amp);
  panned(ctx, amp, note.pan).connect(out);
  hold(body);
  body.start(t);
  second.start(t);
  body.stop(end);
  second.stop(end);
}

/** A parlour reed organ, pumped gently: two reeds a little apart, through the case. */
function organ({ ctx, out, note, t, held, gain, hold }: Strike): void {
  const f = hz(note.midi);
  const end = t + held + 1.1;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 320 + (note.tone ?? 0.45) * 1500;
  filter.Q.value = 0.6;
  const amp = ctx.createGain();
  amp.gain.setValueAtTime(0.0001, t);
  amp.gain.linearRampToValueAtTime(gain, t + 0.45);
  amp.gain.setValueAtTime(gain, t + held);
  amp.gain.setTargetAtTime(0.0001, t + held, 0.32);
  const reedA = ctx.createOscillator();
  const reedB = ctx.createOscillator();
  reedA.type = 'sawtooth';
  reedB.type = 'triangle';
  reedA.frequency.value = f;
  reedB.frequency.value = f;
  reedB.detune.value = 6 + (note.detune ?? 0);
  if (note.detune) reedA.detune.value = note.detune;
  reedA.connect(filter);
  reedB.connect(filter);
  filter.connect(amp);
  let node: AudioNode = amp;
  if (note.warble) {
    // Tremolo: the bellows shaken.
    const shake = ctx.createGain();
    shake.gain.value = 1;
    const lfo = ctx.createOscillator();
    const depth = ctx.createGain();
    lfo.frequency.value = 6.2;
    depth.gain.value = Math.min(0.5, note.warble / 40);
    lfo.connect(depth);
    depth.connect(shake.gain);
    amp.connect(shake);
    lfo.start(t);
    lfo.stop(end);
    node = shake;
  }
  panned(ctx, node, note.pan).connect(out);
  hold(reedA);
  reedA.start(t);
  reedB.start(t);
  reedA.stop(end);
  reedB.stop(end);
}

/** One reed alone, for a melody: the Reckoner's voice, and the Shopkeeper humming. */
function reed({ ctx, out, note, t, held, gain, hold }: Strike): void {
  const f = hz(note.midi);
  const end = t + held + 0.4;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = Math.max(700, f * 2.2);
  filter.Q.value = 0.7;
  const amp = ctx.createGain();
  amp.gain.setValueAtTime(0.0001, t);
  amp.gain.linearRampToValueAtTime(gain, t + 0.06);
  amp.gain.setValueAtTime(gain * 0.85, t + Math.max(0.07, held - 0.05));
  amp.gain.setTargetAtTime(0.0001, t + held, 0.09);
  const osc = ctx.createOscillator();
  osc.type = 'sawtooth';
  osc.frequency.value = f;
  if (note.detune) osc.detune.value = note.detune;
  vibrato(ctx, osc.frequency, f, note.warble || 5, t + 0.15, end, 5.2);
  osc.connect(filter);
  filter.connect(amp);
  panned(ctx, amp, note.pan).connect(out);
  hold(osc);
  osc.start(t);
  osc.stop(end);
}

/** A harmonic: a pure chime, far above. */
function chime({ ctx, out, note, t, held, gain, hold }: Strike): void {
  const decay = Math.max(1.2, held + 1.2);
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.frequency.value = Math.min(hz(note.midi), ctx.sampleRate / 2 - 200);
  amp.gain.setValueAtTime(0.0001, t);
  amp.gain.exponentialRampToValueAtTime(gain, t + 0.01);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + decay);
  osc.connect(amp);
  panned(ctx, amp, note.pan).connect(out);
  hold(osc);
  osc.start(t);
  osc.stop(t + decay + 0.05);
}

/** The mechanism's escapement: a tick, barely there. */
function tick({ ctx, out, note, t, gain, hold }: Strike): void {
  let buffer = ticks.get(ctx);
  if (!buffer) {
    buffer = noiseBuffer(ctx);
    ticks.set(ctx, buffer);
  }
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = hz(note.midi);
  filter.Q.value = 5;
  const amp = ctx.createGain();
  amp.gain.value = gain;
  source.connect(filter);
  filter.connect(amp);
  panned(ctx, amp, note.pan).connect(out);
  hold(source);
  source.start(t);
}

const VOICES: Record<Voice, (strike: Strike) => void> = {
  guitar: pluck,
  bass: pluck,
  box: tine,
  bell,
  glass,
  organ,
  reed,
  chime,
  tick,
};

/** Play one bar from `start` into `out`. Returns the bar's length in seconds. */
export function playBar(stage: Stage, bar: Bar, start: number, out: AudioNode, level = 1): number {
  const { ctx, voices } = stage;
  const hold = (node: AudioScheduledSourceNode) => {
    if (!voices) return;
    voices.count += 1;
    node.addEventListener('ended', () => { voices.count = Math.max(0, voices.count - 1); }, { once: true });
  };
  for (const note of bar.notes) {
    if (voices && voices.count >= CROWD[note.rank]) continue;
    const loose = bar.humanize ? (Math.random() * 2 - 1) * bar.humanize : 0;
    const t = Math.max(start, start + note.at * bar.tick + loose);
    VOICES[note.voice]({ ctx, out, note, t, held: note.dur * bar.tick, gain: note.gain * LEVEL[note.voice] * bar.level * level, hold });
  }
  return bar.tick * bar.ticks;
}

/* ───────────── keeping time in the page ───────────── */

interface Piece {
  key: string;
  scene: Scene;
  composer: Composer;
  /** Its own fader, so it can be faded out under the next while its last notes ring. */
  fade: GainNode;
  /** When its next bar starts, in context time. */
  next: number;
  last: Bar | null;
}

const SILENT: Scene = { kind: 'silent', instrument: 'astrolabe', measure: 1, omen: false, beyond: false, tender: false };

export interface Music {
  /** Where the practitioner is: a new place is a new piece. */
  scene(next: Scene): void;
  /** The board's strain, and whether an action is being played out. */
  live(next: Partial<Live>): void;
  /** The music volume chosen in Settings, 0 to 1. */
  volume(level: number): void;
  /** Sound was turned on or off. */
  sync(): void;
  stop(): void;
  /** An instrument's motto, at the effects volume: chosen at the preparation, it plays itself. */
  motto(id: InstrumentId): void;
  /** What is playing, for the debug panel and automated checks. */
  describe(): { scene: string; section: string; chord: string; voices: number; playing: boolean };
}

export function createMusic(muted: () => boolean): Music {
  let scene: Scene = SILENT;
  let live: Live = { tier: 0, listening: false };
  let level = 1;
  let stage: Stage | null = null;
  let piece: Piece | null = null;

  const ready = (): Stage | null => {
    const ctx = existingContext();
    if (!ctx || ctx.state !== 'running') return null;
    if (stage?.ctx !== ctx) stage = buildStage(ctx, ctx.destination, true);
    return stage;
  };

  const retire = (old: Piece, ctx: BaseAudioContext, seconds = 1.8) => {
    const now = ctx.currentTime;
    old.fade.gain.cancelScheduledValues(now);
    old.fade.gain.setValueAtTime(Math.max(0.0001, old.fade.gain.value), now);
    old.fade.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
    window.setTimeout(() => old.fade.disconnect(), (seconds + LOOKAHEAD + 4) * 1000);
  };

  const pump = () => {
    const ready_ = ready();
    if (!ready_) return;
    const { ctx } = ready_;
    const wanted = !muted() && level > 0 && scene.kind !== 'silent';
    if (!wanted) {
      if (piece) retire(piece, ctx, 0.6);
      piece = null;
      return;
    }
    const key = sceneKey(scene);
    if (!piece || piece.key !== key) {
      const coming = piece;
      if (coming) retire(coming, ctx);
      const fade = ctx.createGain();
      const now = ctx.currentTime;
      // The Omen's swell comes in at once; anything else is let in gently, over the last one's tail.
      const into = scene.kind === 'omen' ? 0.3 : coming ? 1.6 : 2.4;
      fade.gain.setValueAtTime(0.0001, now);
      fade.gain.exponentialRampToValueAtTime(1, now + into);
      fade.connect(ready_.input);
      piece = { key, scene, composer: compose(scene), fade, next: now + 0.12, last: null };
    }
    // Fallen behind (a sleeping tab, a suspended context): start again from now rather than catch up.
    if (piece.next < ctx.currentTime) piece.next = ctx.currentTime + 0.05;
    while (piece.next < ctx.currentTime + LOOKAHEAD) {
      const bar = piece.composer.next(live);
      piece.last = bar;
      piece.next += playBar(ready_, bar, piece.next, piece.fade);
    }
  };

  if (typeof window !== 'undefined') window.setInterval(pump, INTERVAL_MS);

  return {
    scene(next) {
      scene = next;
      if (sceneKey(next) !== piece?.key) pump();
    },
    live(next) {
      const was = live.listening;
      live = { ...live, ...next };
      const ctx = stage?.ctx;
      if (!stage || !ctx || was === live.listening) return;
      // Ducked quickly as an action begins; let back up slowly once it is done.
      stage.duck.gain.cancelScheduledValues(ctx.currentTime);
      stage.duck.gain.setTargetAtTime(live.listening ? 0.42 : 1, ctx.currentTime, live.listening ? 0.08 : 0.9);
    },
    volume(value) {
      level = Math.min(1, Math.max(0, value));
      if (stage) stage.master.gain.setTargetAtTime(MASTER * level, stage.ctx.currentTime, 0.05);
      pump();
    },
    sync() {
      pump();
    },
    stop() {
      scene = SILENT;
      pump();
    },
    motto(id) {
      const ctx = existingContext();
      if (!ctx || ctx.state !== 'running' || muted()) return;
      const into = effectsRoom(ctx);
      const sound = ready();
      const bars = mottoOf(id);
      let at = ctx.currentTime + 0.03;
      // The music makes room for it for a moment.
      if (sound) {
        const length = bars.reduce((sum, bar) => sum + bar.tick * bar.ticks, 0);
        sound.duck.gain.cancelScheduledValues(at);
        sound.duck.gain.setTargetAtTime(0.35, at, 0.05);
        sound.duck.gain.setTargetAtTime(live.listening ? 0.42 : 1, at + length + 0.4, 0.7);
      }
      const solo: Stage = sound ?? { ctx, input: ctx.createGain(), duck: ctx.createGain(), master: ctx.createGain(), voices: null };
      for (const bar of bars) at += playBar(solo, bar, at, into, 1.6);
    },
    describe() {
      return {
        scene: piece?.key ?? sceneKey(scene),
        section: piece?.last?.section ?? '',
        chord: piece?.last?.chord ?? '',
        voices: stage?.voices?.count ?? 0,
        playing: !!piece,
      };
    },
  };
}
