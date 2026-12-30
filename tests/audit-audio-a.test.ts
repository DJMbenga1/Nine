import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Sounds } from '../src/audio';

/*
 * Audit group audio-a (K154-K159): the music box's scale, the milestone flourish, a piece of music that will
 * not load, the rendered strings kept, sound turned off, and a sound that cannot be made.
 *
 * The sounds are played into a fake AudioContext that records what is asked of it. audio.ts keeps its context,
 * bus and rendered strings at module level, so each test loads it afresh.
 */

interface ParamEvent { kind: 'set' | 'linear' | 'exp' | 'target' | 'cancel'; value: number; at: number; tau?: number }

class FakeParam {
  events: ParamEvent[] = [];
  constructor(public value = 0) {}
  setValueAtTime(value: number, at: number) { this.events.push({ kind: 'set', value, at }); return this; }
  linearRampToValueAtTime(value: number, at: number) { this.events.push({ kind: 'linear', value, at }); return this; }
  exponentialRampToValueAtTime(value: number, at: number) { this.events.push({ kind: 'exp', value, at }); return this; }
  setTargetAtTime(value: number, at: number, tau: number) { this.events.push({ kind: 'target', value, at, tau }); return this; }
  cancelScheduledValues(at: number) { this.events.push({ kind: 'cancel', value: Number.NaN, at }); return this; }
}

class FakeNode {
  connections: unknown[] = [];
  constructor(public context: FakeContext) {}
  connect<T>(target: T): T { this.connections.push(target); return target; }
  disconnect() {}
}

class FakeGain extends FakeNode {
  gain = new FakeParam(1);
}

class FakeScheduled extends FakeNode {
  started: number | null = null;
  stopped: number | null = null;
  start(at = 0) { this.started = at; }
  stop(at = 0) { this.stopped = at; }
  addEventListener(type: string, fn: () => void) { if (type === 'ended') this.context.ended.push(fn); }
}

class FakeOscillator extends FakeScheduled {
  type = 'sine';
  frequency = new FakeParam(440);
  detune = new FakeParam(0);
}

class FakeBufferSource extends FakeScheduled {
  offset = 0;
  length?: number;
  override start(at = 0, offset = 0, length?: number) {
    super.start(at);
    this.offset = offset;
    this.length = length;
  }
  buffer: FakeBuffer | null = null;
  playbackRate = new FakeParam(1);
  detune: FakeParam | undefined = new FakeParam(0);
}

class FakeBuffer {
  readonly duration: number;
  private readonly channels: Float32Array[];
  constructor(public numberOfChannels: number, public length: number, public sampleRate: number) {
    this.duration = length / sampleRate;
    this.channels = Array.from({ length: numberOfChannels }, () => new Float32Array(length));
  }
  getChannelData(channel: number) { return this.channels[channel]!; }
}

class FakeContext {
  /** Every context made, newest last: audio.ts makes its own with `new`. */
  static made: FakeContext[] = [];
  sampleRate = 48000;
  currentTime = 0;
  state = 'running';
  destination = new FakeNode(this);
  ended: (() => void)[] = [];
  gains: FakeGain[] = [];
  oscillators: FakeOscillator[] = [];
  sources: FakeBufferSource[] = [];
  compressor: FakeNode | null = null;
  /** Mono buffers made (the strings and the noise bursts). */
  rendered = 0;
  decodes = 0;
  decodeFails = false;
  constructor() { FakeContext.made.push(this); }
  resume() { return Promise.resolve(); }
  createGain() { const node = new FakeGain(this); this.gains.push(node); return node; }
  createOscillator() { const node = new FakeOscillator(this); this.oscillators.push(node); return node; }
  createBufferSource() { const node = new FakeBufferSource(this); this.sources.push(node); return node; }
  createBuffer(channels: number, length: number, rate: number) {
    if (channels === 1) this.rendered += 1;
    return new FakeBuffer(channels, length, rate);
  }
  createBiquadFilter() {
    return Object.assign(new FakeNode(this), { type: 'lowpass', frequency: new FakeParam(350), Q: new FakeParam(1), gain: new FakeParam(0) });
  }
  createDynamicsCompressor() {
    this.compressor = Object.assign(new FakeNode(this), { threshold: new FakeParam(-24), ratio: new FakeParam(12) });
    return this.compressor;
  }
  createConvolver() { return Object.assign(new FakeNode(this), { buffer: null as FakeBuffer | null }); }
  createStereoPanner: (() => FakeNode) | undefined = () => Object.assign(new FakeNode(this), { pan: new FakeParam(0) });
  decodeAudioData() {
    this.decodes += 1;
    return this.decodeFails ? Promise.reject(new Error('undecodable')) : Promise.resolve({ duration: 160 });
  }
  /** Everything scheduled has played out: its voices are free again. */
  finish() {
    const listeners = this.ended;
    this.ended = [];
    for (const fn of listeners) fn();
  }
  /** The effects bus: the gain that feeds the compressor. */
  bus() { return this.gains.find((gain) => gain.connections.includes(this.compressor))!; }
}

/** Safari before 14.1: only the prefixed context, no detune on a buffer and no stereo panner. */
class WebkitContext extends FakeContext {
  override createStereoPanner = undefined;
  override createBufferSource() {
    const node = super.createBufferSource();
    node.detune = undefined;
    return node;
  }
}

/** A context that will not make an oscillator. */
class BrokenContext extends FakeContext {
  override createOscillator(): FakeOscillator { throw new Error('no oscillators here'); }
}

/** A small seeded generator for Math.random, so the variants and wobbles are the same every run. */
function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

async function fresh(Context: typeof FakeContext | null = FakeContext, prefixed = false) {
  vi.resetModules();
  vi.stubGlobal('window', globalThis);
  vi.stubGlobal('AudioContext', prefixed ? undefined : Context ?? undefined);
  vi.stubGlobal('webkitAudioContext', prefixed ? Context : undefined);
  FakeContext.made = [];
  const audio = await import('../src/audio');
  const music = await import('../src/music');
  return { ...audio, ...music, context: () => FakeContext.made.at(-1)! };
}

const midi = (note: number) => 440 * 2 ** ((note - 69) / 12);
/** Whether `at` falls on a beat of a figure that starts at `from` and steps by `step`. */
const onBeat = (at: number, from: number, step: number) => {
  const beat = (at - from) / step;
  return beat > -1e-6 && Math.abs(beat - Math.round(beat)) < 1e-6;
};

/** The tines struck, in the order they sound: every oscillator given a pitch, less the knocks. */
function tines(ctx: FakeContext) {
  return ctx.oscillators
    .filter((osc) => osc.frequency.events[0]?.kind === 'set')
    .filter((osc) => {
      const f = osc.frequency.events[0]!.value;
      return !osc.frequency.events.some((event) => event.kind === 'exp' && Math.abs(event.value - f * 0.6) < 1e-9);
    })
    .map((osc) => ({ at: osc.started!, f: osc.frequency.events[0]!.value }))
    .sort((a, b) => a.at - b.at);
}

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('the music box keeps climbing past two octaves (K154)', () => {
  it('goes up an octave every seven steps, as far up the comb as it is asked, and keeps the raised fourth', async () => {
    const { pitch } = await fresh(null);
    const D5 = 587.33;
    // The steps every figure used before keep their pitches exactly.
    [0, 2, 4, 6, 7, 9, 11, 12, 14, 16, 18, 19, 21, 23, 24].forEach((semis, step) => {
      expect(pitch(step)).toBeCloseTo(D5 * 2 ** (semis / 12), 6);
    });
    for (let step = -7; step < 40; step++) expect(pitch(step + 1)).toBeGreaterThan(pitch(step));
    expect(pitch(7)).toBeCloseTo(2 * pitch(0), 6);
    expect(pitch(14)).toBeCloseTo(4 * pitch(0), 6);
    expect(pitch(15)).toBeCloseTo(2 * pitch(8), 6);
    expect(pitch(16)).toBeCloseTo(D5 * 2 ** (28 / 12), 6);
    expect(pitch(3) / pitch(0)).toBeCloseTo(2 ** (6 / 12), 9);
    expect(pitch(0, -1)).toBeCloseTo(D5 / 2, 6);
  });

  it('keeps lifts, returns and refills to one soft sound each', async () => {
    const { createSounds, context } = await fresh();
    const sound = createSounds(() => false);
    sound.lift();
    sound.lift(true);
    sound.lower();
    sound.draw();
    expect(context().sources).toHaveLength(4);
  });

  it('keeps the first relic dry and deepens the catch for successive relics', async () => {
    const { createSounds, context } = await fresh();
    const sound = createSounds(() => false);
    sound.relic('rare');
    expect(context().sources).toHaveLength(1);
    sound.relic('rare', 1);
    sound.relic('rare', 4, .6);
    sound.relic('rare', 8);
    const sources = context().sources;
    expect(sources).toHaveLength(7);
    expect(sources[2].started! - sources[1].started!).toBeCloseTo(.15);
    expect(sources[4].started! - sources[3].started!).toBeCloseTo(.09);
    expect(sources[4].playbackRate.value).toBeLessThan(sources[2].playbackRate.value);
    expect(sources[6].playbackRate.value).toBe(sources[4].playbackRate.value);
  });

  it('varies the walnut, slate and rebound on consecutive placements in one socket', async () => {
    const { createSounds, context } = await fresh();
    const sound = createSounds(() => false);
    vi.spyOn(Math, 'random').mockReturnValue(0);
    let previous = 0;
    for (let i = 0; i < 10; i++) {
      sound.place(1, { ring: 1 });
      const ctx = context();
      const [body, edge, rebound] = ctx.sources;
      expect(ctx.sources).toHaveLength(3);
      expect(body.buffer?.duration).toBeCloseTo(.105, 4);
      expect(edge.buffer?.duration).toBeCloseTo(.09, 4);
      expect(edge.started).toBeCloseTo(.002, 4);
      expect(rebound.buffer).toBe(body.buffer);
      expect(rebound.started).toBeGreaterThanOrEqual(.034);
      expect(rebound.started).toBeLessThanOrEqual(.043);
      expect(body.playbackRate.value).not.toBe(previous);
      previous = body.playbackRate.value;
      ctx.finish();
      ctx.sources = [];
    }
  });

  it('fades the leather contact, varies the falling knock and reserves the return tap for selection', async () => {
    const { createSounds, audioContext, context, setEffectsMuted, setEffectsVolume } = await fresh();
    const { prepareSamples } = await import('../src/samples');
    vi.stubGlobal('fetch', async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(4) }));
    await prepareSamples(audioContext()!);
    const sound = createSounds(() => false);
    vi.spyOn(Math, 'random').mockReturnValue(.5);
    sound.inspectWare('wood', 'relic:satchel', 'hover');
    const ctx = context();
    const lowpass = (source: FakeBufferSource) => source.connections[0] as FakeNode;
    const envelope = (source: FakeBufferSource) => lowpass(source).connections[0] as FakeGain;
    const [brush] = ctx.sources;
    expect(brush).toMatchObject({ offset: 6, length: .23, started: 0 });
    expect(lowpass(brush)).toMatchObject({ type: 'lowpass' });
    const levels = envelope(brush).gain.events;
    expect(levels[0]).toMatchObject({ value: 0, at: 0 });
    expect(levels[1].value).toBeCloseTo(.082 * .19, 9);
    expect(levels.at(-1)).toMatchObject({ kind: 'linear', value: 0, at: .23 / brush.playbackRate.value });
    const [start, end] = ctx.oscillators[0].frequency.events;
    expect(start.value).toBeGreaterThan(170);
    expect(start.value).toBeLessThan(245);
    expect(end).toEqual({ kind: 'exp', value: start.value * .6, at: .1 });
    expect(ctx.oscillators[0].stopped).toBe(.14);
    expect(ctx.sources.filter(source => source.buffer === brush.buffer)).toHaveLength(1);
    ctx.finish();
    ctx.sources = [];
    ctx.currentTime = 1;
    sound.inspectWare('wood', 'relic:satchel', 'select');
    const [touch, tap] = ctx.sources;
    expect(touch.buffer).toBe(brush.buffer);
    expect(touch.offset).toBe(brush.offset);
    expect(touch.playbackRate.value).not.toBe(brush.playbackRate.value);
    expect(envelope(touch).gain.events[1].value).toBeCloseTo(.082 * .45, 9);
    expect(tap).toMatchObject({ offset: 2.05, length: .145, started: 1.162 });
    expect(envelope(tap).gain.events[1].value).toBeCloseTo(.014 * .45, 9);

    const highpass = envelope(brush).connections[0] as FakeNode;
    expect(highpass).toMatchObject({ type: 'highpass' });
    const itemBus = highpass.connections[0] as FakeGain;
    expect(itemBus.connections).toContain(ctx.compressor);
    expect(itemBus.gain.value).toBe(.9);
    setEffectsMuted(true);
    expect(itemBus.gain.events.at(-1)).toMatchObject({ kind: 'target', value: 0 });
    setEffectsVolume(.5);
    setEffectsMuted(false);
    expect(itemBus.gain.events.at(-1)).toMatchObject({ kind: 'set', value: .45 });

    // A crystal relic still rings above an ordinary gemstone with the harp loaded.
    ctx.finish();
    ctx.oscillators = [];
    sound.inspectWare('crystal', 'relic:the-ninth-bell', 'hover');
    expect(ctx.oscillators[0].frequency.value).toBeGreaterThan(900);
    ctx.finish();
    ctx.oscillators = [];
    sound.inspectWare('crystal', 'stock:ruby', 'hover');
    expect(ctx.oscillators).toHaveLength(2);
    expect(ctx.oscillators.every(o => o.frequency.value < 800)).toBe(true);
  });

  it('opens the Workshop with one note, plays one per new ware and closes on two', async () => {
    const { createSounds, context } = await fresh();
    const sound = createSounds(() => false);
    sound.passage(true);
    expect(context().sources).toHaveLength(1);
    sound.wareArrival('common', 0);
    sound.wareArrival('legendary', 1);
    expect(context().sources).toHaveLength(3);
    sound.passage(false);
    expect(context().sources).toHaveLength(5);
  });

  it('sounds both the material and the musical cue across Workshop restocks', async () => {
    const warn = vi.spyOn(console, 'warn');
    const { createSounds, context } = await fresh();
    const sound = createSounds(() => false);
    sound.inspectWare('silver');
    const ctx = context();
    expect(ctx.oscillators.length).toBeGreaterThan(0);
    for (let visit = 0; visit < 4; visit++) {
      ctx.finish();
      ctx.sources = [];
      sound.wareArrival('common', 0, 'silver');
      sound.wareArrival('legendary', 1, 'lamp');
      expect(ctx.sources.length).toBeGreaterThan(1);
    }
    expect(warn).not.toHaveBeenCalled();
  });

  it('keeps the falling star separate from the struck scoring voices', async () => {
    const { createSounds, context } = await fresh();
    const sound = createSounds(() => false);
    sound.toy('star');
    const ctx = context();
    const star = tines(ctx).map((tine) => tine.f);
    expect(star).toHaveLength(3);
    expect(star[1]).toBeLessThan(star[0]!);
    expect(star[2]).toBeLessThan(star[1]!);

    ctx.oscillators = [];
    ctx.sources = [];
    ctx.finish();
    sound.mill({ double: false, tier: 0, surge: .3, count: 1, color: 'red' });
    expect(ctx.sources).toHaveLength(1);
    const red = ctx.sources[0];
    sound.mill({ double: true, tier: 4, surge: 2, count: 2, color: 'blue', reformed: true });
    expect(ctx.sources).toHaveLength(5);
    const [, pickup, first, second] = ctx.sources;
    expect(pickup.buffer).not.toBe(red.buffer);
    expect(first.buffer).toBe(red.buffer);
    expect(first.playbackRate.value).toBeGreaterThan(red.playbackRate.value);
    expect(second.playbackRate.value).toBeLessThan(first.playbackRate.value);
    expect(first.started).toBeCloseTo(.055);
    expect(second.started).toBeCloseTo(.13);
    sound.culminate(6);
    expect(ctx.oscillators).toHaveLength(0);
    expect(ctx.sources.at(-1)!.started).toBeCloseTo(.11);
  });

  it('groups overlapping arrivals and separates a crossing from the ratchet', async () => {
    const { createSounds, context } = await fresh();
    const sound = createSounds(() => false);
    sound.land(2);
    const ctx = context();
    sound.land(2);
    expect(ctx.sources).toHaveLength(1);
    ctx.currentTime += .06;
    sound.land(5);
    expect(ctx.sources).toHaveLength(3);
    sound.cross('narrow');
    expect(ctx.sources[3].buffer).not.toBe(ctx.sources[0].buffer);
  });
});

describe('a milestone’s flourish runs on up the neck (K155)', () => {
  it('climbs through every note of the longer runs, and the shorter ones are as they were', async () => {
    const { flourishRun } = await fresh(null);
    expect(flourishRun(3)).toEqual([50, 52, 54]);
    expect(flourishRun(5)).toEqual([50, 52, 54, 57, 59]);
    expect(flourishRun(8)).toEqual([52, 54, 57, 59, 62, 64, 66]);
    expect(flourishRun(12)).toEqual([62, 64, 66, 69, 71, 74, 76, 78, 81]);
    expect(flourishRun(16)).toEqual([71, 74, 76, 78, 81, 83, 86, 88, 90, 93]);
    expect(flourishRun(21)).toEqual([71, 74, 76, 78, 81, 83, 86, 88, 90, 93, 95, 98]);
    [3, 5, 8, 12, 16, 21].forEach((chain, index) => {
      const run = flourishRun(chain);
      expect(run).toHaveLength([3, 5, 7, 9, 10, 12][index]!);
      for (let i = 1; i < run.length; i++) expect(run[i]).toBeGreaterThan(run[i - 1]!);
    });
  });

  it('plays the grand run an octave down, keeping the top at D6', async () => {
    const { createSounds, flourishRun, context } = await fresh();
    createSounds(() => false).flourish(21);
    const ctx = context();
    const spacing = 0.036;
    const run = ctx.sources
      .filter((source) => source.started != null && source.started < 0.6 && onBeat(source.started, 0.18, spacing))
      .sort((a, b) => a.started! - b.started!);
    const notes = flourishRun(21);
    expect(run).toHaveLength(notes.length);
    run.forEach((source, i) => {
      // The string is rendered at a whole period and played back at the exact pitch.
      const f = midi(notes[i]! - 12);
      const period = Math.max(2, Math.round(ctx.sampleRate / f - 0.5));
      expect(source.playbackRate.value).toBeCloseTo(f / (ctx.sampleRate / (period + 0.5)), 9);
    });
  });
});

describe('a piece of music that will not load is not asked for on every touch (K156)', () => {
  const flush = async () => {
    for (let i = 0; i < 12; i++) await Promise.resolve();
  };
  beforeEach(() => {
    vi.useFakeTimers();
  });

  it('fetches a missing piece once a visit, and again on the next visit', async () => {
    const { createMusic, audioContext } = await fresh();
    const fetches = vi.fn(async () => ({ ok: false, status: 404, arrayBuffer: async () => new ArrayBuffer(8) }));
    vi.stubGlobal('fetch', fetches);
    audioContext();
    const music = createMusic(() => false, () => 0.99);
    music.scene('table');
    await flush();
    expect(fetches).toHaveBeenCalledTimes(2);
    for (let i = 0; i < 10; i++) {
      music.sync();
      await flush();
    }
    expect(fetches).toHaveBeenCalledTimes(2);
    music.scene('study');
    await flush();
    expect(fetches).toHaveBeenCalledTimes(4); // Nocturne and coda.
    music.scene('table');
    await flush();
    expect(fetches).toHaveBeenCalledTimes(6);
    expect(music.describe()).toMatchObject({ wanted: 'table', scene: null, loading: null });
  });

  it('decodes an undecodable piece once a visit, and still plays one that loads', async () => {
    const { createMusic, audioContext, context } = await fresh();
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(8) })));
    audioContext();
    const ctx = context();
    ctx.decodeFails = true;
    const music = createMusic(() => false, () => 0.99);
    music.scene('study');
    await flush();
    for (let i = 0; i < 10; i++) {
      music.sync();
      await flush();
    }
    expect(ctx.decodes).toBe(2); // Nocturne and coda, once each.
    // Moving on and back tries again; this time it decodes, and plays.
    ctx.decodeFails = false;
    music.scene('workshop');
    await flush();
    music.scene('study');
    await flush();
    expect(ctx.decodes).toBe(5);
    expect(music.describe().scene).toBe('study');
  });
});

describe('the rendered strings are kept within bounds (K157)', () => {
  it('lets the notes heard least lately go, and keeps the ones heard again', async () => {
    // The variants and wobbles follow a seeded roll; the opening note, heard between, always takes the same variant.
    const roll = seeded(154);
    let opening = false;
    vi.spyOn(Math, 'random').mockImplementation(() => (opening ? 0.5 : roll()));
    const { createSounds, keptPlucks, context } = await fresh();
    const sound = createSounds(() => false);
    sound.flick();
    const ctx = context();
    /** The Crescendo's first link again: how many strings had to be rendered for it. */
    const first = () => {
      opening = true;
      const before = ctx.rendered;
      sound.pluck(1);
      opening = false;
      ctx.finish();
      return ctx.rendered - before;
    };
    expect(first()).toBe(1);
    let most = 0;
    const play = (fn: () => void) => {
      for (let i = 0; i < 6; i++) {
        fn();
        ctx.finish();
        most = Math.max(most, keptPlucks());
        // Heard again since, it is still kept: played from the same rendering, not made again.
        expect(first()).toBe(0);
      }
    };
    for (let tier = 0; tier <= 4; tier++) {
      for (let chain = 1; chain <= 30; chain++) play(() => sound.pluck(chain, tier as 0 | 1 | 2 | 3 | 4));
    }
    for (const chain of [3, 5, 8, 12, 16, 21]) play(() => sound.flourish(chain));
    for (let chain = 3; chain <= 12; chain++) play(() => sound.resolve(chain, chain % 7));
    for (let chain = 2; chain <= 12; chain++) {
      play(() => sound.hold(chain));
      play(() => sound.slack(chain));
    }
    play(() => sound.multiply(8, 3, 5));
    play(() => sound.cross('overwhelming'));
    play(() => sound.breakthrough(3));
    play(() => sound.reveal('legendary', 2));
    play(() => sound.prize(5, true));
    for (const kind of ['exchange', 'bridge', 'reflection'] as const) play(() => sound.figure(kind));
    // Far more strings were heard than are kept.
    expect(ctx.rendered).toBeGreaterThan(200);
    expect(most).toBeGreaterThan(48);
    expect(most).toBeLessThanOrEqual(96);
  });

  it('never lets go of the opening links made ahead, however long the chains heard since', async () => {
    vi.useFakeTimers();
    const roll = seeded(157);
    let forced: number | null = null;
    vi.spyOn(Math, 'random').mockImplementation(() => forced ?? roll());
    const { createSounds, keptPlucks, unlockAudio, context } = await fresh();
    const sound = createSounds(() => false);
    // The first touch: the opening links are made while the page is idle.
    unlockAudio();
    vi.runAllTimers();
    const ctx = context();
    expect(keptPlucks()).toBe(4 * 3 + 3 * 3);
    // Long chains, one after another, and never the first link heard between.
    let most = 0;
    for (let round = 0; round < 3; round++) {
      for (let tier = 0; tier <= 4; tier++) {
        for (let chain = 5; chain <= 30; chain++) {
          sound.pluck(chain, tier as 0 | 1 | 2 | 3 | 4);
          ctx.finish();
          most = Math.max(most, keptPlucks());
        }
        for (const chain of [8, 12, 16, 21]) sound.flourish(chain);
        sound.resolve(30, 6);
        ctx.finish();
      }
    }
    expect(most).toBeLessThanOrEqual(96);
    // The next chain begins: every variant of its first four links is played from what was made ahead.
    for (const variant of [0.1, 0.5, 0.9]) {
      forced = variant;
      for (let link = 1; link <= 4; link++) {
        const before = ctx.rendered;
        sound.pluck(link);
        ctx.finish();
        expect(ctx.rendered - before, `link ${link}, variant ${Math.floor(variant * 3)}`).toBe(0);
      }
    }
  });
});

describe('sound off hushes what is already sounding (K158)', () => {
  it('takes the effects bus down at once, holds it there, and brings it back for the switch', async () => {
    const { createSounds, setEffectsMuted, setEffectsVolume, context } = await fresh();
    let muted = false;
    const sound = createSounds(() => muted);
    sound.mill({ double: true, tier: 4, surge: 2, count: 2 });
    sound.resolve(12, 6);
    const ctx = context();
    const bus = ctx.bus().gain;
    const level = bus.value;
    expect(level).toBeCloseTo(0.62, 9);

    ctx.currentTime = 0.25;
    muted = true;
    setEffectsMuted(true);
    const hush = bus.events.at(-1)!;
    expect(hush).toMatchObject({ kind: 'target', value: 0, at: 0.25 });
    expect(hush.tau).toBeLessThanOrEqual(0.1);
    // The effects slider, moved while sound is off, does not bring them back.
    setEffectsVolume(0.7);
    expect(bus.events.at(-1)).toBe(hush);

    ctx.currentTime = 3;
    muted = false;
    setEffectsMuted(false);
    expect(bus.events.at(-1)).toEqual({ kind: 'set', value: level * 0.7, at: 3 });
    setEffectsVolume(0.5);
    expect(bus.events.at(-1)).toMatchObject({ kind: 'target', value: level * 0.5 });
  });

  it('makes the bus silent if sound is off when it is first made', async () => {
    const { setEffectsMuted, audioContext, context } = await fresh();
    setEffectsMuted(true);
    audioContext();
    expect(context().bus().gain.value).toBe(0);
  });
});

describe('a sound that cannot be made is lost, not the action (K159)', () => {
  it('plays the strings on an engine without detune, bending by the rate instead', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.9);
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { createSounds, context } = await fresh(WebkitContext, true);
    const sound = createSounds(() => false);
    expect(() => sound.pluck(5, 4)).not.toThrow();
    const ctx = context();
    expect(ctx).toBeInstanceOf(WebkitContext);
    // The lead's small tuning variation is (0.9 - 0.5) * 4 cents, applied to playback rate.
    const lead = ctx.sources[0]!;
    const rate = lead.playbackRate.value;
    expect(lead.playbackRate.events).toEqual([{ kind: 'set', value: expect.closeTo(rate * 2 ** (1.6 / 1200), 12), at: 0 }]);

    ctx.sources = [];
    sound.figure('exchange');
    // The second string slides up into tune: two hundred cents under, then home.
    const slide = ctx.sources.find((source) => source.started === 0.2)!;
    const base = slide.playbackRate.value;
    expect(slide.playbackRate.events).toEqual([
      { kind: 'set', value: expect.closeTo(base * 2 ** (-200 / 1200), 12), at: 0.2 },
      { kind: 'linear', value: expect.closeTo(base, 12), at: expect.closeTo(0.9, 9) },
    ]);
    // A plain pluck is left at its rate.
    expect(ctx.sources.find((source) => source.started === 0.04)!.playbackRate.events).toEqual([]);

    for (const fn of [() => sound.flourish(8), () => sound.slack(6), () => sound.hold(3), () => sound.resolve(8, 5), () => sound.reveal('legendary', 1)]) {
      expect(fn).not.toThrow();
    }
    expect(warn).not.toHaveBeenCalled();
  });

  it('keeps every sound’s fault to itself, says so once, and leaks no voice', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { createSounds, liveVoices, context } = await fresh(BrokenContext);
    const sound = createSounds(() => false);
    const calls: { [K in keyof Sounds]: Parameters<Sounds[K]> } = {
      place: [4, { nature: 'gold', rarity: 'legendary', engraved: true }],
      move: [3, { nature: 'phantom', ghost: true }],
      discard: [],
      draw: ['legendary'],
      prepare: [2],
      multiply: [8, 2, 5],
      land: [5],
      sealImpact: [6],
      cross: ['overwhelming'],
      resolve: [12, 6],
      hold: [6],
      resume: [6],
      culminate: [6],
      relic: ['rare'],
      grow: [],
      sparkle: [],
      coins: [4],
      acquire: ['legendary'],
      passage: [true],
      wareArrival: ['legendary', 3, 'lamp'],
      inspectWare: ['silver'],
      service: ['inscribe'],
      mill: [{ double: true, tier: 4, surge: 2, count: 2 }],
      pluck: [12, 4],
      flourish: [21],
      slack: [9],
      rattle: [0.8],
      pulse: [3, true],
      clack: [2],
      stoneNote: ['prismatic', 4, 75, false],
      reveal: ['rare', 2],
      prize: [5, true],
      cloth: [true],
      engrave: [],
      buy: [],
      bell: [],
      page: [],
      ratchet: [],
      lift: [true],
      lower: [],
      refuse: [],
      short: [],
      board: [2],
      ring: [1],
      device: [3],
      lastAction: [],
      restock: [],
      beyond: [],
      flick: [],
      setDown: [],
      deal: [5],
      win: [4],
      lose: [],
      figure: ['bridge'],
      practice: [],
      mastery: [2],
      breakthrough: [3],
      toy: ['star'],
    };
    for (const [name, args] of Object.entries(calls)) {
      expect(() => (sound[name as keyof Sounds] as (...a: unknown[]) => void)(...args), name).not.toThrow();
    }
    expect(warn).toHaveBeenCalledTimes(1);
    context().finish();
    expect(liveVoices()).toBe(0);
  });
});
