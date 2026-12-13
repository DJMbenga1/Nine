import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/** A context the test can move the clock of, recording what the music asks of it. */
class FakeParam {
  value = 1;
  ramps: { to: number; at: number }[] = [];
  setValueAtTime(v: number) { this.value = v; }
  linearRampToValueAtTime(to: number, at: number) { this.ramps.push({ to, at }); }
  setTargetAtTime(to: number) { this.value = to; }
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
  stoppedAt: number | null = null;
  start(at: number, offset: number) { this.started = { at, offset }; this.context.sources.push(this); }
  stop(at: number) { this.stoppedAt = at; }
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
  decodeAudioData() { return Promise.resolve({ duration: 160 }); }
}

const audio = vi.hoisted(() => ({ context: null as unknown }));
vi.mock('../src/audio', () => ({ existingContext: () => audio.context }));

const { createMusic, positionAfter, TRACKS } = await import('../src/music');

const flush = async () => {
  for (let i = 0; i < 12; i++) await Promise.resolve();
};

describe('the music', () => {
  let muted = false;
  let ctx: FakeContext;

  beforeEach(() => {
    vi.useFakeTimers();
    (globalThis as unknown as { window: unknown }).window = globalThis;
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(8) })));
    ctx = new FakeContext();
    audio.context = null;
    muted = false;
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  const playingFrom = () => ctx.sources.filter((s) => s.stoppedAt === null).map((s) => s.started);

  it('knows where it is as it goes round its loop', () => {
    const track = { loopStart: 2, loopEnd: 12 };
    expect(positionAfter(track, 0, 5)).toBe(5);
    expect(positionAfter(track, 0, 12)).toBe(2);
    expect(positionAfter(track, 0, 15)).toBe(5);
    expect(positionAfter(track, 6, 26)).toBeCloseTo(2);
    expect(positionAfter(track, 3, -4)).toBe(3);
  });

  it('waits for the first touch, then plays the study from the top', async () => {
    const music = createMusic(() => muted);
    music.scene('study');
    await flush();
    expect(ctx.sources).toHaveLength(0);
    audio.context = ctx;
    music.sync();
    await flush();
    expect(playingFrom()).toEqual([{ at: 0.05, offset: 0 }]);
    expect(music.describe().scene).toBe('study');
  });

  it('schedules each pass ahead, exactly at the loop, over the last one’s tail', async () => {
    audio.context = ctx;
    const music = createMusic(() => muted);
    music.scene('study');
    await flush();
    const loop = TRACKS.study!.loopEnd;
    ctx.currentTime = loop - 3;
    vi.advanceTimersByTime(1000);
    const starts = ctx.sources.map((s) => s.started);
    expect(starts).toHaveLength(2);
    expect(starts[1]!.at).toBeCloseTo(0.05 + loop, 6);
    expect(starts[1]!.offset).toBe(TRACKS.study!.loopStart);
    // The first pass is left to ring out its tail: nothing stops it.
    expect(ctx.sources[0]!.stoppedAt).toBeNull();
  });

  it('fades a piece out when the practitioner moves somewhere it does not belong', async () => {
    audio.context = ctx;
    const music = createMusic(() => muted);
    music.scene('study');
    await flush();
    ctx.currentTime = 20;
    music.scene(null);
    await flush();
    const first = ctx.sources[0]!;
    expect(first.stoppedAt).toBeGreaterThan(20);
    // The piece's own gain (the first made); the second is the music's master.
    expect(ctx.gains[0]!.gain.ramps.at(-1)).toEqual({ to: 0, at: expect.closeTo(21.8, 3) });
    expect(music.describe().scene).toBeNull();
  });

  it('takes the table and the Workshop up where they were left, and the study and an Omen from the top', async () => {
    audio.context = ctx;
    const music = createMusic(() => muted);
    music.scene('workshop');
    await flush();
    ctx.currentTime = 50.05;
    music.scene('omen');
    await flush();
    // The Omen's piece begins as the Workshop's fades.
    expect(ctx.sources.at(-1)!.started).toEqual({ at: expect.closeTo(50.1, 3), offset: 0 });
    expect(music.describe().scene).toBe('omen');
    ctx.currentTime = 120;
    music.scene('workshop');
    await flush();
    expect(ctx.sources.at(-1)!.started!.offset).toBeCloseTo(50, 3);

    music.scene('table');
    await flush();
    ctx.currentTime = 150.05;
    music.scene('omen');
    await flush();
    expect(ctx.sources.at(-1)!.started!.offset).toBe(0);
    ctx.currentTime = 160;
    music.scene('table');
    await flush();
    expect(ctx.sources.at(-1)!.started!.offset).toBeCloseTo(30, 3);

    music.scene('study');
    await flush();
    ctx.currentTime = 170;
    music.scene(null);
    music.scene('study');
    await flush();
    expect(ctx.sources.at(-1)!.started!.offset).toBe(0);
  });

  it('is put away when sound goes off, and takes up where it was when it comes back', async () => {
    audio.context = ctx;
    const music = createMusic(() => muted);
    music.scene('study');
    await flush();
    ctx.currentTime = 30.05;
    muted = true;
    music.sync();
    expect(ctx.sources[0]!.stoppedAt).toBeLessThan(30.5);
    ctx.currentTime = 40;
    muted = false;
    music.sync();
    await flush();
    expect(ctx.sources.at(-1)!.started!.offset).toBeCloseTo(30, 3);
  });

  it('lets the defeat’s own sound be heard before the lament begins', async () => {
    audio.context = ctx;
    const music = createMusic(() => muted);
    music.scene('defeat');
    await flush();
    expect(ctx.sources[0]!.started!.at).toBeCloseTo(0.05 + TRACKS.defeat!.delay, 6);
  });

  it('plays nothing at a volume of nothing', async () => {
    audio.context = ctx;
    const music = createMusic(() => muted);
    music.volume(0);
    music.scene('study');
    await flush();
    expect(ctx.sources).toHaveLength(0);
    music.volume(0.5);
    await flush();
    expect(ctx.sources).toHaveLength(1);
  });
});
