import type { Tier } from './strain';

/**
 * The instrument's voice is a music box: struck steel tines, wooden clacks,
 * the rasp of brass on brass. A calm machine plays a plain triad. A strained
 * one adds fifths, arpeggios, a bass line, runs, and finally warbles like a
 * comb wound far too tight. Everything is synthesised; nothing is sampled.
 */

let context: AudioContext | null = null;
let bus: GainNode | null = null;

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
    bus.gain.value = 0.9;
    bus.connect(comp);
    comp.connect(context.destination);
  }
  if (context.state === 'suspended') void context.resume();
  return context;
}

function out(ctx: AudioContext): AudioNode {
  return bus ?? ctx.destination;
}

export function unlockAudio(): void {
  audio();
}

/** D major, with a raised fourth for a little mischief. Semitones above D5. */
const SCALE = [0, 2, 4, 6, 7, 9, 11, 12, 14, 16, 18, 19, 21, 23, 24];
const D5 = 587.33;

function pitch(step: number, octave = 0): number {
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
  const t = ctx.currentTime + delay;
  const gain = opts.gain ?? 0.07;
  const decay = opts.decay ?? 0.9;
  const amp = ctx.createGain();
  amp.gain.setValueAtTime(0.0001, t);
  amp.gain.exponentialRampToValueAtTime(gain, t + 0.004);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + decay);
  amp.connect(out(ctx));

  const body = ctx.createOscillator();
  body.type = 'sine';
  body.frequency.setValueAtTime(frequency, t);
  if (opts.sag) body.frequency.exponentialRampToValueAtTime(frequency * 2 ** (opts.sag / 1200), t + decay);
  body.connect(amp);

  if (opts.warble) {
    const lfo = ctx.createOscillator();
    const depth = ctx.createGain();
    lfo.frequency.value = 5.5 + Math.random() * 2;
    depth.gain.value = frequency * (2 ** (opts.warble / 1200) - 1);
    lfo.connect(depth);
    depth.connect(body.frequency);
    lfo.start(t);
    lfo.stop(t + decay + 0.05);
  }

  const ping = ctx.createOscillator();
  const pingAmp = ctx.createGain();
  ping.type = 'sine';
  ping.frequency.value = frequency * 6.27;
  pingAmp.gain.setValueAtTime(gain * 0.35, t);
  pingAmp.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
  ping.connect(pingAmp);
  pingAmp.connect(out(ctx));

  body.start(t);
  body.stop(t + decay + 0.05);
  ping.start(t);
  ping.stop(t + 0.08);
}

function noise(ctx: AudioContext, delay: number, duration: number, gain: number, type: BiquadFilterType, freq: number, toFreq = freq, q = 1): void {
  const t = ctx.currentTime + delay;
  const count = Math.max(1, Math.floor(ctx.sampleRate * duration));
  const buffer = ctx.createBuffer(1, count, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < count; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / count) ** 2;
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
  source.start(t);
}

function thunk(ctx: AudioContext, delay: number, frequency: number, gain: number): void {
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
  osc.start(t);
  osc.stop(t + 0.14);
}

export interface MillSound {
  double: boolean;
  tier: Tier;
  /** Points of the action over the round target. */
  surge: number;
  count: number;
}

export interface Sounds {
  place(tier?: Tier): void;
  move(tier?: Tier): void;
  discard(): void;
  mill(opts: MillSound): void;
  rattle(intensity: number): void;
  buy(): void;
  win(tier?: Tier): void;
  lose(): void;
}

export function createSounds(muted: () => boolean): Sounds {
  const play = (fn: (ctx: AudioContext) => void) => {
    if (muted()) return;
    const ctx = audio();
    if (!ctx) return;
    fn(ctx);
  };
  let phrase = 0;
  return {
    place(tier = 0) {
      play((ctx) => {
        noise(ctx, 0, 0.03, 0.3, 'bandpass', 1100, 900, 1.4);
        thunk(ctx, 0, 170, 0.12);
        if (tier >= 3) noise(ctx, 0.05, 0.02, 0.08, 'highpass', 3000);
      });
    },
    move(tier = 0) {
      play((ctx) => {
        noise(ctx, 0, 0.16, 0.12, 'bandpass', 500, 1700, 2);
        thunk(ctx, 0.14, 150, 0.07);
        if (tier >= 2) noise(ctx, 0.17, 0.02, 0.05, 'highpass', 2600);
      });
    },
    discard() {
      play((ctx) => {
        noise(ctx, 0, 0.05, 0.12, 'lowpass', 700);
        thunk(ctx, 0.01, 110, 0.06);
      });
    },
    mill({ double, tier, surge, count }) {
      play((ctx) => {
        const root = (phrase++ % 3) * 2;
        const strained = tier >= 4 ? 28 : tier >= 3 ? 9 : 0;
        const tineOpts = (gain: number, decay = 0.9): TineOpts => ({ gain, decay, warble: strained, sag: tier >= 4 ? -18 : 0 });
        // Tier 0: a plain triad, picked out quickly.
        [0, 2, 4].forEach((step, i) => tine(ctx, pitch(root + step), i * 0.055, tineOpts(0.07)));
        if (double || count > 1) tine(ctx, pitch(root + 7), 0.2, tineOpts(0.06, 1.1));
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
    rattle(intensity) {
      play((ctx) => {
        const clicks = Math.round(4 + intensity * 10);
        for (let i = 0; i < clicks; i++) {
          noise(ctx, 0.04 + i * (0.025 + Math.random() * 0.03), 0.012, 0.05 + intensity * 0.06, 'bandpass', 2200 + Math.random() * 1800, 2200, 3);
        }
      });
    },
    buy() {
      play((ctx) => {
        tine(ctx, 2093, 0, { gain: 0.04, decay: 0.5 });
        tine(ctx, 2637, 0.05, { gain: 0.035, decay: 0.6 });
        noise(ctx, 0, 0.02, 0.1, 'highpass', 4000);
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
  };
}
