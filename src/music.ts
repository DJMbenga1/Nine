import { existingContext } from './audio';
import type { WorkshopTheme } from './themes';
import { ENGRAVED } from './edition';

/**
 * The music: a recorded piece for each place, in public/music, made by scripts/music. The study has a nocturne
 * for piano and cello. The table has a minimal, meditative piece for handpan and light hand drums, and a Measure
 * under an Omen its darker twin in B minor; both keep to the five notes the Crescendo's strings pluck over their
 * bass, so a scoring action never clashes with them. The Workshop is a room more than a piece: candles and the
 * creak of the shop, with a few notes from the market now and then; a lost Attempt the waltz as a lament, on a
 * worn music box and a cello.
 *
 * Each piece is a loop. Its body (loopStart to loopEnd) repeats, and the file goes on past loopEnd with the
 * body's tail: the last notes' ring and the room. Every pass plays to the end of the file, so that tail sounds
 * under the start of the next pass and the seam is never heard. Passes are scheduled on the audio clock a few
 * seconds ahead. In the study a quiet four-bar answer begins under the nocturne’s last chord and rings
 * under its return. Only the lament rests in silence between passes.
 *
 * Pieces never overlap. A piece that is left dies away; once it has, there is a moment of silence, and the next
 * comes in: from the top as written, or, taken up where it was left, rising gently. The table and the Workshop
 * take up their pieces where they were left, so each seems to have gone on while you were elsewhere; an Omen's
 * piece begins from the top each time, after a longer silence, and a lost Attempt cuts the table short. A piece
 * called back while it is still dying away simply returns.
 *
 * The table's two pieces are in layers that play together: everything but the drums, and the drums (under an
 * Omen, the heartbeat). The game says how tense the Measure is, and the drums follow it slowly, from a touch of
 * themselves while it is easy to the whole of themselves as the actions run out short of the target. While an
 * action is reckoned the music draws back a little under it.
 *
 * Nothing plays before the page has been touched (a browser will not start sound before then) or while the
 * prelude runs, and the music is put away when sound is off or its volume is nothing.
 */

export type MusicScene = 'study' | 'table' | 'omen' | 'workshop' | 'school' | 'defeat';

/** One of the files a piece is made of. Layers share one clock, including any delayed entrance. */
export interface Layer {
  src: string;
  /** Optional continuation in the same piece, in seconds from the first layer's downbeat. */
  offset?: number;
  /** Its gain while the Measure is easy, and when it is tense. A layer with the two the same never moves. */
  calm: number;
  tense: number;
}

/** Between passes a piece may rest: the chance at each seam that it does, and for how long, in seconds. */
export interface Rest {
  chance: number;
  min: number;
  max: number;
}

export interface Track {
  layers: Layer[];
  /** The loop's body, in seconds from the start of the file. */
  loopStart: number;
  loopEnd: number;
  /** A trim, so the pieces sit level with one another (each is mastered to -18 LUFS). */
  level: number;
  /** Take up where it was left rather than from the top. */
  resume: boolean;
  /** Seconds it takes to die away when it is left. */
  leave: number;
  /** Seconds of silence before it, once the piece before has died away. */
  gap: number;
  /** Seconds it takes to come in when taken up mid-way. From the top it begins as written. */
  rise: number;
  /** Seconds to wait before it begins even after silence: the defeat lets its own sound be heard first. */
  delay: number;
  /** When it comes, the piece before dies away within this many seconds rather than its own. */
  cut?: number;
  rest: Rest | null;
}

const whole = (src: string): Layer[] => [{ src, calm: 1, tense: 1 }];

export const TRACKS: Partial<Record<MusicScene, Track>> = {
  study: {
    layers: [...whole('music/study.mp3'), { src: 'music/study-coda.mp3', offset: 88.8773, calm: 1, tense: 1 }],
    loopStart: 0, loopEnd: 108.8773, level: 1, resume: false,
    leave: 2.4, gap: 1.0, rise: 2, delay: 0, rest: null,
  },
  // The table's two sit lower than the rest: the strings and stones play over them all the time.
  table: {
    layers: [{ src: 'music/table-bed.mp3', calm: 1, tense: 1 }, { src: 'music/table-pulse.mp3', calm: 0.35, tense: 1 }],
    loopStart: 0, loopEnd: 126.3158, level: 0.8, resume: true,
    leave: 2.6, gap: 1.0, rise: 3, delay: 0, rest: null,
  },
  omen: {
    layers: [{ src: 'music/omen-bed.mp3', calm: 1, tense: 1 }, { src: 'music/omen-pulse.mp3', calm: 0.4, tense: 1 }],
    loopStart: 0, loopEnd: 116.3636, level: 0.82, resume: false,
    leave: 2.6, gap: 2.4, rise: 2.5, delay: 0, rest: null,
  },
  // A room more than a piece, made 4 dB quieter than the others; it fades in and out as a room does.
  workshop: {
    layers: whole(ENGRAVED ? 'music/workshop-engraved.mp3' : 'music/workshop.mp3'),
    loopStart: 0, loopEnd: 180, level: ENGRAVED ? 0.8 : 1, resume: true,
    leave: 2.5, gap: 0.5, rise: 3.5, delay: 0, rest: null,
  },
  // The study's last bars by themselves, on the piano, with a good deal of quiet between.
  school: {
    layers: whole('music/study-coda.mp3'),
    loopStart: 0, loopEnd: 24, level: 0.9, resume: false,
    leave: 2.4, gap: 1.2, rise: 2, delay: 0.8, rest: { chance: 1, min: 12, max: 30 },
  },
  defeat: {
    layers: whole('music/defeat.mp3'), loopStart: 0, loopEnd: 63.1754, level: 0.95, resume: false,
    leave: 2.4, gap: 0.6, rise: 1, delay: 1.8, cut: 0.9, rest: { chance: 1, min: 10, max: 20 },
  },
};

/**
 * Where in the file the music is, `elapsed` seconds after it began playing at `from`, if it went straight round
 * at every seam: past the body's end it goes round again from loopStart.
 */
export function positionAfter(track: Pick<Track, 'loopStart' | 'loopEnd'>, from: number, elapsed: number): number {
  const at = from + Math.max(0, elapsed);
  if (at < track.loopEnd) return at;
  const body = track.loopEnd - track.loopStart;
  return track.loopStart + ((at - track.loopEnd) % body);
}

/** A piece's gain as scheduled: a straight ramp, or dying away. Kept so it can be read at any moment. */
export type Envelope =
  | { kind: 'ramp'; at: number; until: number; from: number; to: number }
  | { kind: 'decay'; at: number; from: number; tau: number };

export function envelopeAt(env: Envelope, t: number): number {
  if (t <= env.at) return env.from;
  if (env.kind === 'decay') return env.from * Math.exp(-(t - env.at) / env.tau);
  if (t >= env.until) return env.to;
  return env.from + ((env.to - env.from) * (t - env.at)) / (env.until - env.at);
}

/** At full volume the music sits under the effects: at the default setting, near -27 LUFS. */
const BASE = 0.6;
/** How far ahead of the audio clock the next pass is scheduled, and how often that is checked. */
const AHEAD = 6;
const TICK_MS = 1000;
/** Put away for sound turned off: quick, but not a click. */
const HUSH = 0.25;
/** A piece called back while it dies away returns to its level over this long. */
const RETURN = 0.9;
/** From the top a piece begins as written, with only this much of a rise. */
const OPEN = 0.25;
/** How slowly the layers follow the tension of the Measure: a time constant, in seconds. */
const DRIFT = 2.5;
/** How quickly the music draws back under an action, and comes forward again. */
const DUCK_IN = 0.15;
const DUCK_OUT = 0.7;

interface Pass {
  at: number;
  from: number;
  /** When its file has played to the end. */
  end: number;
  sources: AudioBufferSourceNode[];
}

type PieceState = 'waiting' | 'playing' | 'resting';

interface Piece {
  scene: MusicScene;
  /** In the Workshop, the file of the room it was begun in. */
  part: string | null;
  track: Track;
  buffers: AudioBuffer[];
  gain: GainNode;
  layers: GainNode[];
  passes: Pass[];
  /** When the first pass begins. */
  first: number;
  /** When the next pass begins, and whether a rest comes before it (after a rest it begins from the top). */
  next: number;
  resting: boolean;
  /** The last pass scheduled, to carry on from if the clock runs past a seam. */
  last: { at: number; from: number };
  env: Envelope;
  /** While it dies away: when it will be silent, and the timer that puts it away then. */
  quiet: number;
  stopper: number;
}

export function createMusic(muted: () => boolean, random: () => number = Math.random,
  room: () => WorkshopTheme = () => 'lab') {
  /** The music volume chosen in Settings, 0 to 1. */
  let level = 1;
  let wanted: MusicScene | null = null;
  let current: Piece | null = null;
  /** Pieces left and dying away. */
  const leaving: Piece[] = [];
  let loading: Pick<Piece, 'scene' | 'part'> | null = null;
  /** A piece that could not be loaded (missing or undecodable): not tried again until it is next wanted. */
  let failed: MusicScene | null = null;
  let master: GainNode | null = null;
  let dip: GainNode | null = null;
  let timer = 0;
  /** When the last piece fell (or will fall) silent: the next waits for its gap after that. */
  let hush = -Infinity;
  /** How tense the Measure is, 0 to 1, and how far the music is drawn back (1 not at all). */
  let tension = 0;
  let ducked = 1;
  /** Where each piece was left. */
  const leftAt = new Map<MusicScene, number>();
  /** A piece put away because sound went off: it takes up where it was when sound comes back. */
  let paused: MusicScene | null = null;
  const bytes = new Map<string, Promise<ArrayBuffer>>();
  const decoded = new Map<string, AudioBuffer>();

  const audible = () => !muted() && level > 0;
  /** The accompaniment the room now chosen adds to the Workshop. */
  const partOf = (scene: MusicScene) => (ENGRAVED && scene === 'workshop' ? `music/workshop-${room()}.mp3` : null);
  const clockOf = (p: Piece) => p.gain.context as AudioContext;

  function loadLayer(ctx: AudioContext, src: string): Promise<AudioBuffer> {
    const have = decoded.get(src);
    if (have) return Promise.resolve(have);
    let data = bytes.get(src);
    if (!data) {
      data = fetch(src).then((response) => {
        if (!response.ok) throw new Error(`${src}: ${response.status}`);
        return response.arrayBuffer();
      });
      bytes.set(src, data);
      // A failed fetch may be tried again on the next visit.
      data.catch(() => bytes.delete(src));
    }
    // decodeAudioData takes its argument: decode a copy, so the fetched bytes can be decoded again later.
    return data
      .then((raw) => ctx.decodeAudioData(raw.slice(0)))
      .then((buffer) => {
        // Asked for again while it was being decoded, a file comes twice: the first is kept.
        const have = decoded.get(src);
        if (have) return have;
        decoded.set(src, buffer);
        return buffer;
      });
  }

  async function load(ctx: AudioContext, track: Track) {
    // A missing coda leaves the original seamless loop intact. Never delay the return into a hole.
    const buffers = await Promise.all(track.layers.map(layer => loadLayer(ctx, layer.src).catch(() => null)));
    const missing = buffers.indexOf(null);
    if (missing === -1) return { track, buffers: buffers as AudioBuffer[] };
    const end = track.layers[missing].offset;
    if (!end || !buffers[0]) return null;
    return { track: { ...track, layers: [track.layers[0]], loopEnd: end }, buffers: [buffers[0]] };
  }

  function output(ctx: AudioContext): GainNode {
    if (!master || master.context !== ctx) {
      master = ctx.createGain();
      master.gain.value = BASE * level;
      dip = ctx.createGain();
      dip.gain.value = ducked;
      master.connect(dip);
      dip.connect(ctx.destination);
    }
    return master;
  }

  const mixOf = (layer: Layer) => layer.calm + (layer.tense - layer.calm) * tension;

  function stateOf(p: Piece, now: number): PieceState {
    if (now < p.first) return 'waiting';
    return p.passes.some((pass) => pass.at <= now && now < pass.end) ? 'playing' : 'resting';
  }

  /** Where in the file the piece is now: in the latest pass begun. Null while it waits or rests. */
  function positionOf(p: Piece, now: number): number | null {
    const state = stateOf(p, now);
    if (state === 'waiting') return p.passes[0]?.from ?? p.track.loopStart;
    if (state === 'resting') return null;
    let latest: Pass | null = null;
    for (const pass of p.passes) if (pass.at <= now && (!latest || pass.at > latest.at)) latest = pass;
    return latest ? latest.from + (now - latest.at) : null;
  }

  /** Where to take the piece up again: where it is, or from the top if it is ringing out or resting. */
  function takeUpAt(p: Piece, now: number): number {
    const position = positionOf(p, now);
    return position == null || position >= p.track.loopEnd ? p.track.loopStart : position;
  }

  function schedule(ctx: AudioContext, p: Piece, at: number, from: number) {
    const pass: Pass = { at, from, end: at, sources: [] };
    p.buffers.forEach((buffer, i) => {
      const offset = p.track.layers[i].offset ?? 0;
      // Resuming in the coda may also catch the piano's tail, or be past it altogether.
      if (from >= offset + buffer.duration) return;
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(p.layers[i]);
      source.addEventListener('ended', () => source.disconnect(), { once: true });
      source.start(at + Math.max(0, offset - from), Math.max(0, from - offset));
      pass.sources.push(source);
      pass.end = Math.max(pass.end, at + offset + buffer.duration - from);
    });
    p.passes.push(pass);
    p.last = { at, from };
    // The next seam: straight round under this pass's tail, or now and then a rest once the tail has rung out.
    const rest = p.track.rest;
    p.resting = !!rest && random() < rest.chance;
    p.next = p.resting && rest ? pass.end + rest.min + random() * (rest.max - rest.min) : at + (p.track.loopEnd - from);
  }

  function tick() {
    const p = current;
    if (!p) {
      window.clearInterval(timer);
      timer = 0;
      return;
    }
    const ctx = clockOf(p);
    const now = ctx.currentTime;
    // Passes long finished are forgotten.
    p.passes = p.passes.filter((pass) => pass.end > now - 1);
    if (p.next < now + 0.05) {
      // The clock ran past a seam unscheduled (a page long asleep): carry on from where the music should be.
      const at = now + 0.1;
      schedule(ctx, p, at, p.resting ? p.track.loopStart : positionAfter(p.track, p.last.from, at - p.last.at));
    }
    while (p.next - now < AHEAD) schedule(ctx, p, p.next, p.track.loopStart);
  }

  function keepTime() {
    tick();
    if (!timer) timer = window.setInterval(tick, TICK_MS);
  }

  function begin(ctx: AudioContext, scene: MusicScene, part: string | null, track: Track, buffers: AudioBuffer[], from: number, at: number): Piece {
    const gain = ctx.createGain();
    gain.connect(output(ctx));
    const now = ctx.currentTime;
    const layers = track.layers.map((layer) => {
      const node = ctx.createGain();
      node.gain.setValueAtTime(mixOf(layer), now);
      node.connect(gain);
      return node;
    });
    // From the top the piece opens as written; taken up mid-phrase it rises.
    const rise = from > track.loopStart ? track.rise : OPEN;
    gain.gain.setValueAtTime(0, now);
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(track.level, at + rise);
    const p: Piece = {
      scene, part, track, buffers, gain, layers, passes: [], first: at, next: at, resting: false, last: { at, from },
      env: { kind: 'ramp', at, until: at + rise, from: 0, to: track.level }, quiet: 0, stopper: 0,
    };
    schedule(ctx, p, at, from);
    return p;
  }

  /** Only pieces still sounding keep their decoded sound; the bytes stay, so coming back is quick. */
  function release(layers: Layer[]) {
    const inUse = new Set([current, ...leaving].flatMap((p) => (p ? p.track.layers.map((layer) => layer.src) : [])));
    for (const { src } of layers) if (!inUse.has(src)) decoded.delete(src);
  }

  /** Stop a piece outright and let its sound go. */
  function putAway(p: Piece) {
    window.clearTimeout(p.stopper);
    const index = leaving.indexOf(p);
    if (index >= 0) leaving.splice(index, 1);
    for (const pass of p.passes) {
      for (const source of pass.sources) {
        try {
          source.stop();
        } catch {
          // Already stopped.
        }
        source.disconnect();
      }
    }
    p.passes = [];
    for (const node of p.layers) node.disconnect();
    p.gain.disconnect();
    release(p.track.layers);
  }

  /** Let a piece die away over `fade` seconds, from wherever its gain is now. Returns when it will be silent. */
  function fadeOut(p: Piece, fade: number): number {
    const now = clockOf(p).currentTime;
    window.clearTimeout(p.stopper);
    const from = envelopeAt(p.env, now);
    // Dying away evenly in decibels, about 35 dB down by the end.
    const tau = Math.max(0.02, fade / 4);
    p.gain.gain.cancelScheduledValues(now);
    p.gain.gain.setValueAtTime(from, now);
    p.gain.gain.setTargetAtTime(0, now, tau);
    p.env = { kind: 'decay', at: now, from, tau };
    p.quiet = now + fade;
    p.stopper = window.setTimeout(() => putAway(p), (fade + 0.15) * 1000);
    return p.quiet;
  }

  /** Leave the piece playing now: remember where it was, and let it die away (if it is sounding at all). */
  function leave(p: Piece, fade: number) {
    const now = clockOf(p).currentTime;
    leftAt.set(p.scene, takeUpAt(p, now));
    if (current === p) current = null;
    const state = stateOf(p, now);
    if (state === 'playing') {
      leaving.push(p);
      hush = Math.max(hush, fadeOut(p, fade));
      return;
    }
    // Resting, its silence has already begun; still waiting, it never sounded.
    if (state === 'resting') hush = Math.max(hush, ...p.passes.filter((pass) => pass.end <= now).map((pass) => pass.end));
    putAway(p);
  }

  /** A piece called back while it dies away returns from where it is, as if it had never been left. */
  function revive(p: Piece) {
    const index = leaving.indexOf(p);
    if (index >= 0) leaving.splice(index, 1);
    window.clearTimeout(p.stopper);
    const now = clockOf(p).currentTime;
    const from = envelopeAt(p.env, now);
    p.gain.gain.cancelScheduledValues(now);
    p.gain.gain.setValueAtTime(from, now);
    p.gain.gain.linearRampToValueAtTime(p.track.level, now + RETURN);
    p.env = { kind: 'ramp', at: now, until: now + RETURN, from, to: p.track.level };
    p.quiet = 0;
    current = p;
    hush = -Infinity;
    keepTime();
  }

  function sync() {
    const ctx = existingContext();
    if (!ctx) return;
    const track = wanted ? TRACKS[wanted] : undefined;
    if (!audible() || !wanted || !track) {
      if (current) {
        if (!audible()) paused = current.scene;
        leave(current, audible() ? current.track.leave : HUSH);
      }
      // Sound turned off: whatever is still dying away goes quickly too.
      if (!audible()) for (const p of [...leaving]) fadeOut(p, Math.min(HUSH, Math.max(0, p.quiet - ctx.currentTime)));
      return;
    }
    const scene = wanted;
    const part = partOf(scene);
    const isWanted = (p: Pick<Piece, 'scene' | 'part'> | null) => p?.scene === scene && p.part === part;
    if (isWanted(current)) return;
    const back = leaving.find((p) => isWanted(p) && p.quiet > ctx.currentTime + 0.05);
    if (back) {
      if (current) leave(current, current.track.leave);
      loading = null;
      revive(back);
      return;
    }
    if (current) leave(current, Math.min(current.track.leave, track.cut ?? Infinity));
    // A piece that cuts in does not wait for anything still dying away.
    if (track.cut != null) {
      const by = ctx.currentTime + track.cut;
      for (const p of [...leaving]) if (p.quiet > by) fadeOut(p, track.cut);
      hush = Math.min(hush, by);
    }
    // Every touch of the page asks again: a piece that failed is not fetched and decoded on each one.
    if (isWanted(loading) || failed === scene) return;
    const asked = loading = { scene, part };
    // Share the same transport, including the resume offset and tail. If the
    // optional answer fails to decode, the original accompaniment still plays.
    void Promise.all([load(ctx, track), part ? loadLayer(ctx, part).catch(() => null) : null]).then(([loaded, answer]) => {
      if (loading === asked) loading = null;
      if (!loaded && wanted === scene) failed = scene;
      if (!loaded || wanted !== scene || part !== partOf(scene) || !audible() || isWanted(current)) {
        // Left before it could begin, or begun already.
        release([...track.layers, ...(part ? whole(part) : [])]);
        return;
      }
      if (current) leave(current, Math.min(current.track.leave, track.cut ?? Infinity));
      const { track: piece, buffers } = loaded;
      const saved = piece.resume || paused === scene ? leftAt.get(scene) : undefined;
      const from = saved != null && saved < piece.loopEnd ? saved : piece.loopStart;
      paused = null;
      const now = ctx.currentTime;
      // Once the piece before has died away, a moment of silence; the first piece of all begins at once.
      const at = Math.max(now + 0.05 + track.delay, hush + track.gap);
      const arrangement = part && answer ? { ...piece, layers: [...piece.layers, ...whole(part)] } : piece;
      current = begin(ctx, scene, part, arrangement, answer ? [...buffers, answer] : buffers, from, at);
      keepTime();
    });
  }

  return {
    /** Where the practitioner is now; null for silence. */
    scene(next: MusicScene | null) {
      if (next === wanted) return;
      // Leaving a piece by moving on (not by turning sound off) forgets that it was paused.
      if (paused && paused !== next) paused = null;
      // A piece that failed to load is tried again on the next visit.
      failed = null;
      wanted = next;
      sync();
    },
    volume(value: number) {
      level = Math.min(1, Math.max(0, value));
      if (master) master.gain.setTargetAtTime(BASE * level, master.context.currentTime, 0.05);
      sync();
    },
    /** How tense the Measure is, 0 (easy) to 1: the layers that follow it move towards it slowly. */
    intensity(value: number) {
      const next = Math.min(1, Math.max(0, value));
      if (Math.abs(next - tension) < 0.01) return;
      tension = next;
      for (const p of [current, ...leaving]) {
        if (!p) continue;
        const now = clockOf(p).currentTime;
        p.track.layers.forEach((layer, i) => {
          if (layer.calm !== layer.tense) p.layers[i].gain.setTargetAtTime(mixOf(layer), now, DRIFT);
        });
      }
    },
    // Keep this swell local to the Workshop. The scoring bus has its own envelope.
    reveal() {
      if (current?.scene !== 'workshop') return;
      for (const layer of current.layers) {
        const now = layer.context.currentTime;
        layer.gain.cancelScheduledValues(now);
        layer.gain.setTargetAtTime(.18, now, .105);
        layer.gain.setTargetAtTime(1, now + 1.16, .36);
      }
    },
    /** Draw the music back under an action: 1 for not at all, less for further. */
    duck(to: number) {
      const next = Math.min(1, Math.max(0, to));
      if (next === ducked) return;
      const deeper = next < ducked;
      ducked = next;
      if (dip) dip.gain.setTargetAtTime(next, dip.context.currentTime, deeper ? DUCK_IN : DUCK_OUT);
    },
    /** Sound turned on or off, or the page touched for the first time. */
    sync,
    /** Whether the music is in this copy at all: Settings offers its volume only if so. */
    probe(): Promise<boolean> {
      const first = TRACKS.study;
      if (!first) return Promise.resolve(false);
      return fetch(first.layers[0].src, { method: 'HEAD' }).then((response) => response.ok, () => false);
    },
    /** For the debug handle and the checks: what is playing, and where. */
    describe() {
      const p = current;
      const now = p ? clockOf(p).currentTime : 0;
      return {
        wanted,
        scene: p?.scene ?? null,
        /** Waiting for its moment, playing, or resting between passes. */
        state: p ? stateOf(p, now) : null,
        position: p ? positionOf(p, now) : null,
        passes: p?.passes.length ?? 0,
        loading: loading?.scene ?? null,
        leaving: leaving.map((other) => other.scene),
        intensity: tension,
        duck: ducked,
      };
    },
  };
}

export type Music = ReturnType<typeof createMusic>;
