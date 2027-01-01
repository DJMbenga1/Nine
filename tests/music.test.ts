import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const { readFileSync } = await import('node:fs' as string);

/** A context the test can move the clock of, recording what the music asks of it. */
class FakeParam {
  value = 1;
  sets: { value: number; at: number }[] = [];
  ramps: { to: number; at: number }[] = [];
  targets: { to: number; at: number; tau: number }[] = [];
  setValueAtTime(value: number, at: number) { this.value = value; this.sets.push({ value, at }); }
  linearRampToValueAtTime(to: number, at: number) { this.ramps.push({ to, at }); }
  setTargetAtTime(to: number, at: number, tau: number) { this.targets.push({ to, at, tau }); }
  cancelScheduledValues() {}
}
class FakeNode {
  constructor(public context: FakeContext) {}
  connect() {}
  disconnect() {}
}
class FakeGain extends FakeNode {
  gain = new FakeParam();
}
class FakeSource extends FakeNode {
  buffer: { duration: number } | null = null;
  started: { at: number; offset: number } | null = null;
  stopped = false;
  start(at: number, offset: number) { this.started = { at, offset }; this.context.sources.push(this); }
  stop() { this.stopped = true; }
  addEventListener() {}
}
class FakeContext {
  currentTime = 0;
  state = 'running';
  destination = {};
  sources: FakeSource[] = [];
  gains: FakeGain[] = [];
  createGain() { const g = new FakeGain(this); this.gains.push(g); return g; }
  createBufferSource() { return new FakeSource(this); }
  decodeAudioData(raw: ArrayBuffer) {
    return Promise.resolve({ duration: new Float64Array(raw)[0] || 160 });
  }
}

const audio = vi.hoisted(() => ({ context: null as unknown }));
vi.mock('../src/audio', () => ({ existingContext: () => audio.context }));

const { createMusic, envelopeAt, positionAfter, TRACKS } = await import('../src/music');

const flush = async () => {
  for (let i = 0; i < 12; i++) await Promise.resolve();
};
/** Never rests: every roll is above every chance but the defeat's. */
const steady = () => 0.99;

describe('the music', () => {
  let muted = false;
  let ctx: FakeContext;

  beforeEach(() => {
    vi.useFakeTimers();
    (globalThis as unknown as { window: unknown }).window = globalThis;
    vi.stubGlobal('fetch', vi.fn(async (src: string) => ({
      ok: true, arrayBuffer: async () => new Float64Array([
        src === 'music/study.mp3' ? 95.8773 : src === 'music/study-coda.mp3' ? 24 : 160,
      ]).buffer,
    })));
    ctx = new FakeContext();
    audio.context = null;
    muted = false;
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  const sounding = () => ctx.sources.filter((s) => !s.stopped).map((s) => s.started);
  const fetched = () => (fetch as unknown as { mock: { calls: unknown[][] } }).mock.calls.map((call) => call[0]);

  it('starts each engraved room in sync and restores both layers after a reveal', async () => {
    vi.resetModules();
    vi.doMock('../src/edition', () => ({ ENGRAVED: true }));
    try {
      const engraved = await import('../src/music');
      for (const room of ['lab', 'orrery', 'automaton', 'seance', 'grimoire'] as const) {
        audio.context = ctx = new FakeContext();
        const music = engraved.createMusic(() => false, steady, () => room);
        music.scene('workshop');
        await flush();
        expect(fetched().slice(-2)).toEqual(['music/workshop-engraved.mp3', `music/workshop-${room}.mp3`]);
        expect(sounding()).toHaveLength(2);
        expect(sounding()[0]).toEqual(sounding()[1]);
        music.reveal();
        const envelopes = ctx.gains.filter(g => g.gain.targets.length);
        expect(envelopes).toHaveLength(2);
        for (const layer of envelopes) expect(layer.gain.targets.map(t => t.to)).toEqual([.18, 1]);
        music.scene(null);
      }
    } finally {
      vi.doUnmock('../src/edition');
      vi.resetModules();
    }
  });

  it('changes the Workshop’s part with its room, in the same place', async () => {
    vi.resetModules();
    vi.doMock('../src/edition', () => ({ ENGRAVED: true }));
    try {
      const engraved = await import('../src/music');
      audio.context = ctx;
      let room: 'lab' | 'orrery' | 'seance' = 'lab';
      const music = engraved.createMusic(() => false, steady, () => room);
      music.scene('workshop');
      await flush();
      ctx.currentTime = 40.05;
      room = 'orrery';
      music.sync();
      await flush();
      expect(fetched()).toEqual(['music/workshop-engraved.mp3', 'music/workshop-lab.mp3', 'music/workshop-orrery.mp3']);
      const at = 40.05 + TRACKS.workshop!.leave + TRACKS.workshop!.gap;
      const begun = { at: expect.closeTo(at, 6), offset: expect.closeTo(40, 6) };
      expect(ctx.sources.slice(2).map((s) => s.started)).toEqual([begun, begun]);
      // Asked again, as every touch of the page does, it plays on.
      music.sync();
      await flush();
      expect(ctx.sources).toHaveLength(4);
      // The laboratory's piece dies away and is not the one called back.
      vi.advanceTimersByTime(3000);
      expect(ctx.sources.map((s) => s.stopped)).toEqual([true, true, false, false]);
      expect(music.describe()).toMatchObject({ scene: 'workshop', leaving: [] });
      // Changed again while the other room's part is still on its way, it is the last one chosen that plays.
      ctx.currentTime = 60;
      room = 'lab';
      music.sync();
      room = 'seance';
      music.sync();
      await flush();
      expect(fetched().at(-1)).toBe('music/workshop-seance.mp3');
      expect(music.describe()).toMatchObject({ scene: 'workshop', loading: null });
      expect(ctx.sources.slice(4)).toHaveLength(2);
    } finally {
      vi.doUnmock('../src/edition');
      vi.resetModules();
    }
  });

  it('is asked to look again when Settings changes the room', () => {
    const main: string = readFileSync(new URL('../src/main.ts', import.meta.url), 'utf8');
    expect(main.match(/\n  setWorkshop\(theme\) \{([\s\S]*?)\n  \},/)![1]).toMatch(/prefer\(\{ workshop: theme \}\);[\s\S]*music\.sync\(\);/);
  });

  it('lets go of a piece that was left before it had loaded', async () => {
    audio.context = ctx;
    const decode = vi.spyOn(ctx, 'decodeAudioData');
    const nocturnes = () => decode.mock.calls.filter(([raw]) => new Float64Array(raw)[0] === 95.8773).length;
    const music = createMusic(() => muted, steady);
    music.scene('study');
    music.scene('table');
    await flush();
    expect(music.describe()).toMatchObject({ scene: 'table', loading: null });
    expect(nocturnes()).toBe(1);
    // Nothing of it was kept: it is decoded again when it is wanted, from the bytes already fetched.
    music.scene('study');
    await flush();
    expect(nocturnes()).toBe(2);
    expect(fetched().filter((src) => src === 'music/study.mp3')).toHaveLength(1);
  });

  it('keeps one copy of a piece left and come back to while it loaded', async () => {
    audio.context = ctx;
    const music = createMusic(() => muted, steady);
    music.scene('study');
    music.scene('table');
    music.scene('study');
    await flush();
    ctx.currentTime = 100;
    // The school plays the study's last bars, from the same file.
    music.scene('school');
    await flush();
    const codas = ctx.sources.map((s) => s.buffer).filter((buffer) => buffer?.duration === 24);
    expect(codas).toHaveLength(2);
    expect(codas[0]).toBe(codas[1]);
  });

  it('knows where it is as it goes round its loop', () => {
    const track = { loopStart: 2, loopEnd: 12 };
    expect(positionAfter(track, 0, 5)).toBe(5);
    expect(positionAfter(track, 0, 12)).toBe(2);
    expect(positionAfter(track, 0, 15)).toBe(5);
    expect(positionAfter(track, 6, 26)).toBeCloseTo(2);
    expect(positionAfter(track, 3, -4)).toBe(3);
  });

  it('reads a gain as scheduled: a ramp, or dying away evenly', () => {
    const ramp = { kind: 'ramp', at: 10, until: 12, from: 0, to: 0.8 } as const;
    expect(envelopeAt(ramp, 9)).toBe(0);
    expect(envelopeAt(ramp, 11)).toBeCloseTo(0.4);
    expect(envelopeAt(ramp, 20)).toBe(0.8);
    const decay = { kind: 'decay', at: 5, from: 1, tau: 0.5 } as const;
    expect(envelopeAt(decay, 5)).toBe(1);
    expect(envelopeAt(decay, 5.5)).toBeCloseTo(Math.exp(-1));
    expect(envelopeAt(decay, 7)).toBeLessThan(0.02);
  });

  it('waits for the first touch, then plays the study from the top at once', async () => {
    const music = createMusic(() => muted, steady);
    music.scene('study');
    await flush();
    expect(ctx.sources).toHaveLength(0);
    audio.context = ctx;
    music.sync();
    await flush();
    expect(sounding()).toEqual([{ at: 0.05, offset: 0 }, { at: expect.closeTo(88.9273, 5), offset: 0 }]);
    expect(music.describe().scene).toBe('study');
  });

  it('schedules each pass ahead, exactly at the loop, over the last one’s tail', async () => {
    audio.context = ctx;
    const music = createMusic(() => muted, steady);
    music.scene('study');
    await flush();
    const loop = TRACKS.study!.loopEnd;
    ctx.currentTime = loop - 3;
    vi.advanceTimersByTime(1000);
    const starts = ctx.sources.map((s) => s.started);
    expect(starts).toHaveLength(4);
    expect(starts[1]!.at).toBeCloseTo(0.05 + 88.8773, 6);
    expect(starts[3]!.at).toBeCloseTo(0.05 + loop + 88.8773, 6);
    expect(starts[2]!.at).toBeCloseTo(0.05 + loop, 6);
    expect(starts[2]!.offset).toBe(TRACKS.study!.loopStart);
    // The first pass is left to ring out its tail: nothing stops it.
    expect(ctx.sources[0]!.stopped).toBe(false);
  });

  it('continues through the old rest and resumes inside the coda after a mute', async () => {
    audio.context = ctx;
    const music = createMusic(() => muted, () => 0);
    music.scene('study');
    await flush();
    ctx.currentTime = 99.05;
    vi.advanceTimersByTime(1000);
    expect(music.describe()).toMatchObject({ state: 'playing', position: expect.closeTo(99, 4) });
    muted = true;
    music.sync();
    vi.advanceTimersByTime(500);
    expect(sounding()).toHaveLength(0);
    ctx.currentTime = 104;
    muted = false;
    music.sync();
    await flush();
    expect(sounding()).toEqual([{ at: 104.05, offset: expect.closeTo(99 - 88.8773, 5) }]);
    ctx.currentTime = 110;
    vi.advanceTimersByTime(1000);
    expect(sounding()[1]!.at).toBeCloseTo(104.05 + TRACKS.study!.loopEnd - 99, 6);
  });

  it('returns directly to the nocturne if its continuation is missing', async () => {
    audio.context = ctx;
    vi.stubGlobal('fetch', vi.fn(async (src: string) => ({
      ok: !src.includes('coda'), arrayBuffer: async () => new Float64Array([95.8773]).buffer,
    })));
    const music = createMusic(() => false, () => 0);
    music.scene('study');
    await flush();
    ctx.currentTime = 85;
    vi.advanceTimersByTime(1000);
    expect(sounding()).toEqual([{ at: .05, offset: 0 }, { at: expect.closeTo(88.9273, 5), offset: 0 }]);
  });

  it.each(['table', 'omen'] as const)('keeps both %s layers playing without a random gap', async scene => {
    audio.context = ctx;
    const music = createMusic(() => false, () => 0);
    music.scene(scene);
    await flush();
    ctx.currentTime = TRACKS[scene]!.loopEnd - 3;
    vi.advanceTimersByTime(1000);
    expect(sounding()).toHaveLength(4);
    for (const source of sounding().slice(2)) expect(source?.at).toBeCloseTo(.05 + TRACKS[scene]!.loopEnd, 5);
  });

  it('rests the lament between passes after its tail rings out', async () => {
    audio.context = ctx;
    const rolls = [0, 0.5];
    const music = createMusic(() => muted, () => rolls.shift() ?? 0.99);
    music.scene('defeat');
    await flush();
    const rest = TRACKS.defeat!.rest!;
    // The fake file is 160 seconds long; its tail rings out, then the rest.
    const back = 0.05 + TRACKS.defeat!.delay + 160 + rest.min + 0.5 * (rest.max - rest.min);
    ctx.currentTime = 158;
    vi.advanceTimersByTime(1000);
    expect(ctx.sources).toHaveLength(1);
    expect(music.describe().state).toBe('playing');
    ctx.currentTime = 162;
    vi.advanceTimersByTime(1000);
    expect(music.describe()).toMatchObject({ state: 'resting', position: null });
    ctx.currentTime = back - 4;
    vi.advanceTimersByTime(1000);
    expect(ctx.sources.at(-1)!.started).toEqual({ at: expect.closeTo(back, 6), offset: 0 });
  });

  it('lets one piece die away, keeps a moment of silence, then brings in the next', async () => {
    audio.context = ctx;
    const music = createMusic(() => muted, steady);
    music.scene('study');
    await flush();
    const study = ctx.gains[0]!;
    ctx.currentTime = 20;
    music.scene('table');
    await flush();
    // The study dies away, evenly in decibels, over its own time.
    const leave = TRACKS.study!.leave;
    expect(study.gain.targets.at(-1)).toEqual({ to: 0, at: 20, tau: leave / 4 });
    // Both of the table's layers begin together, once the study is silent and a gap has passed.
    const at = 20 + leave + TRACKS.table!.gap;
    expect(ctx.sources.slice(2).map((s) => s.started)).toEqual([{ at, offset: 0 }, { at, offset: 0 }]);
    expect(music.describe()).toMatchObject({ scene: 'table', state: 'waiting', leaving: ['study'] });
    vi.advanceTimersByTime((leave + 0.2) * 1000);
    expect(ctx.sources[0]!.stopped).toBe(true);
    expect(music.describe().leaving).toEqual([]);
    ctx.currentTime = at + 1;
    expect(music.describe()).toMatchObject({ scene: 'table', state: 'playing', position: expect.closeTo(1, 6) });
  });

  it('brings back a piece called back while it is still dying away, as if it had never been left', async () => {
    audio.context = ctx;
    const music = createMusic(() => muted, steady);
    music.scene('study');
    await flush();
    const study = ctx.gains[0]!;
    ctx.currentTime = 20;
    music.scene('table');
    await flush();
    ctx.currentTime = 21;
    music.scene('study');
    await flush();
    // The table had not begun: it never will. The study returns from where it is, and is not begun again.
    expect(ctx.sources.slice(2).every((s) => s.stopped)).toBe(true);
    expect(study.gain.ramps.at(-1)).toEqual({ to: TRACKS.study!.level, at: expect.closeTo(21.9, 6) });
    vi.advanceTimersByTime(5000);
    expect(ctx.sources[0]!.stopped).toBe(false);
    expect(ctx.sources).toHaveLength(4);
    expect(ctx.sources[1]!.stopped).toBe(false);
    expect(music.describe()).toMatchObject({ scene: 'study', state: 'playing', leaving: [] });
  });

  it('takes the table and the Workshop up where they were left, and the study and an Omen from the top', async () => {
    audio.context = ctx;
    const music = createMusic(() => muted, steady);
    music.scene('workshop');
    await flush();
    ctx.currentTime = 50.05;
    music.scene('omen');
    await flush();
    // An Omen's piece waits longer: the Workshop dies away, then a held breath.
    const omenAt = 50.05 + TRACKS.workshop!.leave + TRACKS.omen!.gap;
    expect(ctx.sources.at(-1)!.started).toEqual({ at: expect.closeTo(omenAt, 6), offset: 0 });
    expect(music.describe().scene).toBe('omen');
    ctx.currentTime = 120;
    music.scene('workshop');
    await flush();
    expect(ctx.sources.at(-1)!.started!.offset).toBeCloseTo(50, 3);
    ctx.currentTime = 130;
    music.scene('table');
    await flush();
    ctx.currentTime = 150;
    music.scene('omen');
    await flush();
    expect(ctx.sources.at(-1)!.started!.offset).toBe(0);
    ctx.currentTime = 160;
    music.scene('table');
    await flush();
    // The table began at 130 + the Workshop's leave + its gap, and was left at 150.
    const tableAt = 130 + TRACKS.workshop!.leave + TRACKS.table!.gap;
    expect(ctx.sources.at(-1)!.started!.offset).toBeCloseTo(150 - tableAt, 3);

    ctx.currentTime = 200;
    music.scene('study');
    await flush();
    ctx.currentTime = 230;
    music.scene(null);
    music.scene('study');
    await flush();
    expect(ctx.sources.at(-1)!.started!.offset).toBe(0);
  });

  it('is put away quickly when sound goes off, and takes up where it was when it comes back', async () => {
    audio.context = ctx;
    const music = createMusic(() => muted, steady);
    music.scene('study');
    await flush();
    ctx.currentTime = 30.05;
    muted = true;
    music.sync();
    expect(ctx.gains[0]!.gain.targets.at(-1)!.tau).toBeLessThan(0.1);
    vi.advanceTimersByTime(500);
    expect(ctx.sources[0]!.stopped).toBe(true);
    ctx.currentTime = 40;
    muted = false;
    music.sync();
    await flush();
    expect(sounding()).toEqual([
      { at: expect.closeTo(40.05, 6), offset: expect.closeTo(30, 3) },
      { at: expect.closeTo(40.05 + 88.8773 - 30, 6), offset: 0 },
    ]);
  });

  it('cuts the table short on a lost Attempt, and lets the defeat’s own sound be heard before the lament', async () => {
    audio.context = ctx;
    const music = createMusic(() => muted, steady);
    music.scene('defeat');
    await flush();
    expect(ctx.sources[0]!.started!.at).toBeCloseTo(0.05 + TRACKS.defeat!.delay, 6);

    const again = new FakeContext();
    audio.context = again;
    const next = createMusic(() => muted, steady);
    next.scene('table');
    await flush();
    again.currentTime = 10;
    next.scene('defeat');
    await flush();
    expect(again.gains[0]!.gain.targets.at(-1)).toEqual({ to: 0, at: 10, tau: TRACKS.defeat!.cut! / 4 });
    expect(again.sources.at(-1)!.started!.at).toBeCloseTo(10.05 + TRACKS.defeat!.delay, 6);
  });

  it('plays the table in layers, and the drums follow the tension of the Measure slowly', async () => {
    audio.context = ctx;
    const music = createMusic(() => muted, steady);
    music.scene('table');
    await flush();
    expect(fetched()).toEqual(['music/table-bed.mp3', 'music/table-pulse.mp3']);
    const [bed, pulse] = TRACKS.table!.layers;
    const layerGains = ctx.gains.filter((g) => g.gain.sets.length === 1 && g.gain.sets[0]!.at === 0);
    const pulseGain = layerGains.find((g) => g.gain.value === pulse!.calm)!;
    const bedGain = layerGains.find((g) => g.gain.value === bed!.calm)!;
    expect(pulseGain).toBeDefined();
    ctx.currentTime = 40;
    music.intensity(1);
    expect(pulseGain.gain.targets).toEqual([{ to: pulse!.tense, at: 40, tau: expect.any(Number) }]);
    expect(pulseGain.gain.targets[0]!.tau).toBeGreaterThan(1);
    expect(bedGain.gain.targets).toEqual([]);
    music.intensity(1.004);
    expect(pulseGain.gain.targets).toHaveLength(1);
    expect(music.describe().intensity).toBe(1);
  });

  it('draws back under an action quickly and comes forward again slowly', async () => {
    audio.context = ctx;
    const music = createMusic(() => muted, steady);
    music.scene('study');
    await flush();
    // The piece, the master, and the gain that draws the music back.
    const dip = ctx.gains[2]!;
    ctx.currentTime = 12;
    music.duck(0.7);
    music.duck(0.7);
    ctx.currentTime = 15;
    music.duck(1);
    expect(dip.gain.targets).toHaveLength(2);
    expect(dip.gain.targets[0]).toMatchObject({ to: 0.7, at: 12 });
    expect(dip.gain.targets[1]).toMatchObject({ to: 1, at: 15 });
    expect(dip.gain.targets[0]!.tau).toBeLessThan(dip.gain.targets[1]!.tau);
  });

  it('plays nothing at a volume of nothing', async () => {
    audio.context = ctx;
    const music = createMusic(() => muted, steady);
    music.volume(0);
    music.scene('study');
    await flush();
    expect(ctx.sources).toHaveLength(0);
    music.volume(0.5);
    await flush();
    expect(ctx.sources).toHaveLength(2);
  });
});
