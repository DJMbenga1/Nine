import { afterEach, expect, it, vi } from 'vitest';
import { tuning } from '../src/samples';

const hz = (note: number) => 440 * 2 ** ((note - 69) / 12);

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it('locates concert pitches in the playable instrument bank and transposes in semitones', () => {
  expect(tuning('guitar', hz(38))).toEqual({ offset: 0, rate: 1 });
  expect(tuning('harp', hz(48))).toEqual({ offset: 27, rate: 1 });
  expect(tuning('piano', hz(49))).toEqual({ offset: 66, rate: 1 });
  expect(tuning('piano', hz(80))).toEqual({ offset: 90, rate: 1 });
  expect(tuning('harp', hz(66)).rate).toBeCloseTo(2 ** (1/12), 9);
  expect(tuning('guitar', hz(56)).rate).toBeCloseTo(2 ** (-1/12), 9);
});

it('loads banks independently, once each, and varies physical contacts without immediate repeats', async () => {
  const { prepareSamples, sampledNote, contactTake } = await import('../src/samples');
  const fetch = vi.fn(async (url: string) => ({
    ok: !url.includes('workshop'), arrayBuffer: async () => new ArrayBuffer(4),
  }));
  vi.stubGlobal('fetch', fetch);
  const ctx = { decodeAudioData: vi.fn(async () => ({})) } as unknown as AudioContext;
  expect(sampledNote('harp', 440)).toBeUndefined();
  expect(contactTake('timber')).toBeUndefined();
  await Promise.all([prepareSamples(ctx), prepareSamples(ctx)]);
  expect(fetch).toHaveBeenCalledTimes(3);
  expect(ctx.decodeAudioData).toHaveBeenCalledTimes(2);
  expect(contactTake('latch')).toBeUndefined();
  expect(sampledNote('harp', 440)?.offset).toBe(45);
  vi.spyOn(Math, 'random').mockReturnValue(0);
  const offsets = (name: 'timber' | 'paper' | 'switch') => Array.from({ length: 6 }, () => contactTake(name)!.offset);
  expect(offsets('timber')).toEqual([0, 1, 2, 3, 4, 0]);
  expect(offsets('paper')).toEqual([5, 6, 7, 5, 6, 7]);
  expect(offsets('switch')).toEqual([8, 9, 8, 9, 8, 9]);
});
