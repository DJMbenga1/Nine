import { existingContext } from './audio';

/**
 * The music: a recorded piece for each place, in public/music, made by scripts/music. The study has a nocturne
 * for piano and cello. The table has a minimal, meditative piece for handpan and light hand drums, and a Measure
 * under an Omen its darker twin in B minor; both keep to the five notes the Crescendo's strings pluck, so a
 * scoring action never clashes with them. The Workshop is a room more than a piece:
 * candles and the creak of the shop, with a few notes from the market now and then; a lost Attempt the waltz as a lament, on a worn music box and a cello.
 *
 * Each piece is a loop. Its body (loopStart to loopEnd) repeats, and the file goes on past loopEnd with the
 * body's tail: the last notes' ring and the room. Every pass plays to the end of the file, so that tail sounds
 * under the start of the next pass and the seam is never heard. Passes are scheduled on the audio clock a few
 * seconds ahead, so a busy frame cannot make one late. A change of place crossfades; the table and the Workshop
 * take up their pieces where they were left, so each seems to have gone on while you were elsewhere, and an
 * Omen's piece begins from the top each time.
 *
 * Nothing plays before the page has been touched (a browser will not start sound before then) or while the
 * prelude runs, and the music is put away when sound is off or its volume is nothing.
 */

export type MusicScene = 'study' | 'table' | 'omen' | 'workshop' | 'defeat';

export interface Track {
  /** Served beside the page. */
  src: string;
  /** The loop's body, in seconds from the start of the file. */
  loopStart: number;
  loopEnd: number;
  /** A trim, so the pieces sit level with one another (each is mastered to -18 LUFS). */
  level: number;
  /** Take up where it was left rather than from the top. */
  resume: boolean;
  /** Seconds to wait before it begins: the defeat lets its own sound be heard first. */
  delay: number;
}

export const TRACKS: Partial<Record<MusicScene, Track>> = {
  study: { src: 'music/study.mp3', loopStart: 0, loopEnd: 88.8773, level: 1, resume: false, delay: 0 },
  // The table's two sit lower than the rest: the strings and stones play over them all the time.
  table: { src: 'music/table.mp3', loopStart: 0, loopEnd: 126.3158, level: 0.8, resume: true, delay: 0 },
  omen: { src: 'music/omen.mp3', loopStart: 0, loopEnd: 116.3636, level: 0.82, resume: false, delay: 0 },
  // A room more than a piece, made 4 dB quieter than the others.
  workshop: { src: 'music/workshop.mp3', loopStart: 0, loopEnd: 180, level: 1, resume: true, delay: 0 },
  defeat: { src: 'music/defeat.mp3', loopStart: 0, loopEnd: 63.1754, level: 0.95, resume: false, delay: 1.8 },
};

/**
 * Where in the file the music is, `elapsed` seconds after it began playing at `from`. Past the body's end it
 * goes round again from loopStart, as the passes do.
 */
export function positionAfter(track: Pick<Track, 'loopStart' | 'loopEnd'>, from: number, elapsed: number): number {
  const at = from + Math.max(0, elapsed);
  if (at < track.loopEnd) return at;
  const body = track.loopEnd - track.loopStart;
  return track.loopStart + ((at - track.loopEnd) % body);
}

/** At full volume the music sits under the effects: at the default setting, near -27 LUFS. */
const BASE = 0.6;
const FADE_OUT = 1.8;
/** How far ahead of the audio clock the next pass is scheduled, and how often that is checked. */
const AHEAD = 6;
const TICK_MS = 1000;

interface Playing {
  scene: MusicScene;
  track: Track;
  buffer: AudioBuffer;
  gain: GainNode;
  sources: Set<AudioBufferSourceNode>;
  /** The audio-clock time playing began, and where in the file: every later position follows from these. */
  began: number;
  from: number;
  /** When the next pass must begin. */
  next: number;
}

export function createMusic(muted: () => boolean) {
  /** The music volume chosen in Settings, 0 to 1. */
  let level = 1;
  let wanted: MusicScene | null = null;
  let playing: Playing | null = null;
  let loading: MusicScene | null = null;
  let master: GainNode | null = null;
  let timer = 0;
  /** Where each piece was left. */
  const leftAt = new Map<MusicScene, number>();
  /** A piece put away because sound went off: it takes up where it was when sound comes back. */
  let paused: MusicScene | null = null;
  const bytes = new Map<string, Promise<ArrayBuffer>>();
  const decoded = new Map<string, AudioBuffer>();

  const audible = () => !muted() && level > 0;

  function load(ctx: AudioContext, track: Track): Promise<AudioBuffer | null> {
    const have = decoded.get(track.src);
    if (have) return Promise.resolve(have);
    let data = bytes.get(track.src);
    if (!data) {
      data = fetch(track.src).then((response) => {
        if (!response.ok) throw new Error(`${track.src}: ${response.status}`);
        return response.arrayBuffer();
      });
      bytes.set(track.src, data);
      // A failed fetch may be tried again on the next visit.
      data.catch(() => bytes.delete(track.src));
    }
    // decodeAudioData takes its argument: decode a copy, so the fetched bytes can be decoded again later.
    return data
      .then((raw) => ctx.decodeAudioData(raw.slice(0)))
      .then((buffer) => {
        decoded.set(track.src, buffer);
        return buffer;
      })
      .catch(() => null);
  }

  function output(ctx: AudioContext): GainNode {
    if (!master || master.context !== ctx) {
      master = ctx.createGain();
      master.gain.value = BASE * level;
      master.connect(ctx.destination);
    }
    return master;
  }

  function pass(ctx: AudioContext, p: Playing, at: number, from: number) {
    const source = ctx.createBufferSource();
    source.buffer = p.buffer;
    source.connect(p.gain);
    source.start(at, from);
    p.sources.add(source);
    source.addEventListener('ended', () => {
      p.sources.delete(source);
      source.disconnect();
    }, { once: true });
    p.next = at + (p.track.loopEnd - from);
  }

  function tick() {
    const p = playing;
    if (!p) {
      window.clearInterval(timer);
      timer = 0;
      return;
    }
    const ctx = p.gain.context as AudioContext;
    const now = ctx.currentTime;
    if (p.next < now + 0.05) {
      // The clock ran past a seam unscheduled (a page long asleep): carry on from where the music should be.
      const at = now + 0.1;
      const from = positionAfter(p.track, p.from, at - p.began);
      p.began = at;
      p.from = from;
      pass(ctx, p, at, from);
    }
    while (p.next - now < AHEAD) pass(ctx, p, p.next, p.track.loopStart);
  }

  function begin(ctx: AudioContext, scene: MusicScene, track: Track, buffer: AudioBuffer, from: number) {
    const gain = ctx.createGain();
    gain.connect(output(ctx));
    const now = ctx.currentTime;
    const at = now + 0.05 + track.delay;
    // From the top the piece opens almost at once; taken up mid-phrase it fades in.
    const rise = from > 0 ? 1.6 : 0.4;
    gain.gain.setValueAtTime(0, now);
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(track.level, at + rise);
    playing = { scene, track, buffer, gain, sources: new Set(), began: at, from, next: at };
    pass(ctx, playing, at, from);
    tick();
    if (!timer) timer = window.setInterval(tick, TICK_MS);
  }

  function release(fade: number) {
    const p = playing;
    if (!p) return;
    playing = null;
    const ctx = p.gain.context as AudioContext;
    const now = ctx.currentTime;
    leftAt.set(p.scene, positionAfter(p.track, p.from, now - p.began));
    p.gain.gain.cancelScheduledValues(now);
    p.gain.gain.setValueAtTime(p.gain.gain.value, now);
    p.gain.gain.linearRampToValueAtTime(0, now + fade);
    for (const source of p.sources) {
      try {
        source.stop(now + fade + 0.05);
      } catch {
        // Already stopped.
      }
    }
    window.setTimeout(() => {
      p.gain.disconnect();
      // Only the piece playing keeps its decoded sound; the bytes stay, so coming back is quick.
      if (playing?.track.src !== p.track.src) decoded.delete(p.track.src);
    }, (fade + 0.4) * 1000);
  }

  function sync() {
    const ctx = existingContext();
    if (!ctx) return;
    const track = wanted ? TRACKS[wanted] : undefined;
    if (!audible() || !wanted || !track) {
      if (playing) {
        if (!audible()) paused = playing.scene;
        release(audible() ? FADE_OUT : 0.25);
      }
      return;
    }
    if (playing?.scene === wanted) return;
    if (playing) release(FADE_OUT);
    if (loading === wanted) return;
    const scene = wanted;
    loading = scene;
    void load(ctx, track).then((buffer) => {
      if (loading === scene) loading = null;
      if (!buffer || wanted !== scene || !audible() || playing?.scene === scene) return;
      if (playing) release(FADE_OUT);
      const from = track.resume || paused === scene ? leftAt.get(scene) ?? track.loopStart : track.loopStart;
      paused = null;
      begin(ctx, scene, track, buffer, from);
    });
  }

  return {
    /** Where the practitioner is now; null for silence. */
    scene(next: MusicScene | null) {
      if (next === wanted) return;
      // Leaving a piece by moving on (not by turning sound off) forgets that it was paused.
      if (paused && paused !== next) paused = null;
      wanted = next;
      sync();
    },
    volume(value: number) {
      level = Math.min(1, Math.max(0, value));
      if (master) master.gain.setTargetAtTime(BASE * level, master.context.currentTime, 0.05);
      sync();
    },
    /** Sound turned on or off, or the page touched for the first time. */
    sync,
    /** Whether the music is in this copy at all: Settings offers its volume only if so. */
    probe(): Promise<boolean> {
      const first = TRACKS.study;
      if (!first) return Promise.resolve(false);
      return fetch(first.src, { method: 'HEAD' }).then((response) => response.ok, () => false);
    },
    /** For the debug handle and the checks: what is playing, and where. */
    describe() {
      const p = playing;
      const now = p ? (p.gain.context as AudioContext).currentTime : 0;
      return {
        wanted,
        scene: p?.scene ?? null,
        position: p ? positionAfter(p.track, p.from, now - p.began) : null,
        passes: p?.sources.size ?? 0,
        loading,
      };
    },
  };
}

export type Music = ReturnType<typeof createMusic>;
