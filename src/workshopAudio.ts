import type { WareVoice } from './art/engraved/handling';
import { motions, type MotionId } from './art/engraved/motions';

// Offsets into the bank built by scripts/music/workshop_foley.py.
const slots = { coins: 0, leaf: 1, click: 2, block: 3, cloth: 4, latch: 5, leather: 6, pot: 7, creak: 8, step: 9, cover: 10, voices: 11 };
type Sample = keyof typeof slots;
let bank: AudioBuffer | undefined;
let loading = false;

export function prepareFoley(ctx: AudioContext) {
  if (loading || bank) return;
  loading = true;
  fetch('music/workshop-foley.mp3').then(response => {
    if (!response.ok) throw Error('Missing Workshop effects');
    return response.arrayBuffer();
  }).then(bytes => ctx.decodeAudioData(bytes)).then(decoded => { bank = decoded; })
    .catch(() => { /* The synthesized contacts stand alone when offline. */ })
    .finally(() => { loading = false; });
}

export function foley(ctx: AudioContext, output: AudioNode, sample: Sample, delay: number, gain: number, rate = 1) {
  if (!bank) return;
  const source = ctx.createBufferSource();
  source.buffer = bank;
  source.playbackRate.value = rate;
  const volume = ctx.createGain();
  volume.gain.value = gain;
  source.connect(volume);
  volume.connect(output);
  source.start(ctx.currentTime + delay, slots[sample], sample === 'voices' ? 5 : .99);
}

const finishes: Record<WareVoice, Sample> = {
  silver: 'coins', brass: 'click', crystal: 'pot', wood: 'block', bone: 'cover',
  stone: 'step', paper: 'leaf', lamp: 'latch', crowns: 'click',
};
const objects: Partial<Record<MotionId, Sample>> = {
  'relic:satchel': 'leather', 'relic:bellows': 'leather', 'relic:three-pockets': 'cloth',
  'relic:the-worn-sandal': 'step', 'relic:the-silver-purse': 'coins', 'relic:the-ashen-coin': 'coins',
  'relic:the-dividend': 'coins', 'relic:ferryman': 'coins', 'relic:the-black-key': 'latch',
  'relic:vault': 'latch', 'relic:the-unclosed-door': 'creak', 'relic:the-ninth-bell': 'pot',
  'relic:the-inkwell': 'pot', 'relic:the-pendulum': 'click', 'relic:pocket-watch': 'click',
  'relic:the-open-book': 'leaf', 'relic:undertome': 'cover', 'relic:the-rosetta-stone': 'cover',
  'relic:the-empty-seat': 'creak', 'relic:empty-sleeve': 'cloth',
  'service:polish': 'cloth', 'service:carve': 'block', 'service:cull': 'latch',
  'stock:gold': 'coins', 'stock:phantom': 'cloth',
};

// The timing and pitch of a second contact follow the item's own recoil.
export function contact(id: MotionId, voice: WareVoice) {
  const { ms, beats } = motions[id];
  const first = beats[1];
  const impact = beats.slice(2).findIndex(p => p.y >= 0 || p.roll * first.roll < 0);
  const speed = 1.14 - (ms - 480) / 1800 + first.roll / 170 + first.y / 95;
  return {
    sample: objects[id] ?? finishes[voice],
    speed: Math.max(.66, Math.min(1.38, speed)),
    returnAt: impact < 0 ? 0 : (impact + 1) * ms / (beats.length - 1) / 1000,
  };
}
