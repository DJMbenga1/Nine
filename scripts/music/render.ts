// Renders the score offline, in the browser's own audio engine, for listening and for checking levels.
// Bundled by make.sh; driven by render.cjs.
import { buildStage, playBar } from '../../src/music';
import { compose, type Live, type Scene } from '../../src/score';

interface Job {
  scene: Scene;
  seconds: number;
  /** The strain over the render: [from second, tier]. */
  tiers?: [number, Live['tier']][];
  /** Stretches when an action is played out: [from, to] seconds. */
  listening?: [number, number][];
  /** The music volume, 0 to 1. */
  level?: number;
  seed?: number;
  /** Only these voices, to weigh one part against another. */
  only?: string[];
}

const RATE = 44100;

function pcm(buffer: AudioBuffer): string {
  const frames = buffer.length;
  const out = new Int16Array(frames * 2);
  const l = buffer.getChannelData(0);
  const r = buffer.getChannelData(1);
  for (let i = 0; i < frames; i++) {
    out[i * 2] = Math.max(-32768, Math.min(32767, Math.round(l[i] * 32767)));
    out[i * 2 + 1] = Math.max(-32768, Math.min(32767, Math.round(r[i] * 32767)));
  }
  let text = '';
  const bytes = new Uint8Array(out.buffer);
  for (let i = 0; i < bytes.length; i += 0x8000) text += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(text);
}

async function renderMusic(job: Job): Promise<{ pcm: string; peak: number; bars: string[] }> {
  const ctx = new OfflineAudioContext(2, Math.ceil(RATE * job.seconds), RATE);
  const stage = buildStage(ctx, ctx.destination, false);
  stage.master.gain.value *= job.level ?? 1;
  const composer = compose(job.scene, job.seed ?? 7);
  const bars: string[] = [];
  let t = 0.1;
  while (t < job.seconds - 0.5) {
    const tier = [...(job.tiers ?? [[0, 0]])].reverse().find(([from]) => t >= from)?.[1] ?? 0;
    const listening = (job.listening ?? []).some(([a, b]) => t >= a && t < b);
    const full = composer.next({ tier, listening });
    const bar = job.only ? { ...full, notes: full.notes.filter((note) => job.only!.includes(note.voice)) } : full;
    bars.push(`${t.toFixed(1)} ${bar.section} ${bar.chord} (${bar.notes.length})`);
    t += playBar(stage, bar, t, stage.input);
  }
  const buffer = await ctx.startRendering();
  let peak = 0;
  for (let c = 0; c < 2; c++) for (const v of buffer.getChannelData(c)) peak = Math.max(peak, Math.abs(v));
  return { pcm: pcm(buffer), peak, bars };
}

declare global {
  interface Window { renderMusic: typeof renderMusic }
}
window.renderMusic = renderMusic;
