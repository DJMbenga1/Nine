let context: AudioContext | null = null;

function audio(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!context) context = new Ctx();
  if (context.state === 'suspended') void context.resume();
  return context;
}

export function unlockAudio(): void {
  audio();
}

function tone(
  ctx: AudioContext,
  frequency: number,
  duration: number,
  type: OscillatorType,
  gain: number,
  delay = 0,
  endFrequency = frequency,
): void {
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(frequency, ctx.currentTime + delay);
  if (endFrequency !== frequency) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFrequency), ctx.currentTime + delay + duration);
  }
  amp.gain.setValueAtTime(0.0001, ctx.currentTime + delay);
  amp.gain.exponentialRampToValueAtTime(gain, ctx.currentTime + delay + 0.012);
  amp.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + delay + duration);
  osc.connect(amp);
  amp.connect(ctx.destination);
  osc.start(ctx.currentTime + delay);
  osc.stop(ctx.currentTime + delay + duration + 0.02);
}

function click(ctx: AudioContext, gain: number): void {
  const count = Math.floor(ctx.sampleRate * 0.035);
  const buffer = ctx.createBuffer(1, count, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < count; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / count);
  const source = ctx.createBufferSource();
  const filter = ctx.createBiquadFilter();
  const amp = ctx.createGain();
  source.buffer = buffer;
  filter.type = 'bandpass';
  filter.frequency.value = 1400;
  amp.gain.value = gain;
  source.connect(filter);
  filter.connect(amp);
  amp.connect(ctx.destination);
  source.start();
}

export interface Sounds {
  place(): void;
  move(): void;
  discard(): void;
  mill(double: boolean): void;
  pulse(step: number, rising: boolean): void;
  retrigger(): void;
  clack(step: number): void;
  reveal(rarity: 'common' | 'uncommon' | 'rare' | 'legendary', step: number): void;
  buy(): void;
  win(): void;
  lose(): void;
}

export function createSounds(muted: () => boolean): Sounds {
  const play = (fn: (ctx: AudioContext) => void) => {
    if (muted()) return;
    const ctx = audio();
    if (!ctx) return;
    fn(ctx);
  };
  return {
    place() {
      play((ctx) => {
        click(ctx, 0.22);
        tone(ctx, 210, 0.09, 'sine', 0.06, 0, 140);
      });
    },
    move() {
      play((ctx) => {
        tone(ctx, 320, 0.14, 'triangle', 0.045, 0, 180);
      });
    },
    discard() {
      play((ctx) => {
        click(ctx, 0.08);
        tone(ctx, 160, 0.08, 'sine', 0.03);
      });
    },
    mill(double) {
      play((ctx) => {
        tone(ctx, 392, 0.28, 'triangle', 0.06, 0);
        tone(ctx, 494, 0.3, 'triangle', 0.05, 0.06);
        tone(ctx, 587, 0.36, 'sine', 0.05, 0.12);
        if (double) {
          tone(ctx, 196, 0.4, 'sine', 0.05, 0);
          tone(ctx, 784, 0.42, 'triangle', 0.04, 0.16);
        }
      });
    },
    retrigger() {
      play((ctx) => {
        tone(ctx, 659, 0.12, 'triangle', 0.035, 0, 494);
      });
    },
    pulse(step, rising) {
      play((ctx) => {
        const frequency = 392 * 1.122 ** Math.min(step, 7);
        tone(ctx, frequency, rising ? 0.22 : 0.14, 'sine', rising ? 0.07 : 0.04, 0, frequency * (rising ? 1.2 : 0.92));
      });
    },
    clack(step) {
      play((ctx) => {
        click(ctx, 0.14);
        const frequency = 480 + (step % 6) * 90;
        tone(ctx, frequency, 0.045, 'triangle', 0.045, 0, frequency * 0.55);
      });
    },
    reveal(rarity, step) {
      play((ctx) => {
        click(ctx, rarity === 'legendary' ? 0.1 : 0.12);
        const frequency = 392 + (step % 5) * 40;
        if (rarity === 'common') {
          tone(ctx, frequency, 0.05, 'triangle', 0.04, 0, frequency * 0.6);
        } else if (rarity === 'uncommon') {
          tone(ctx, frequency, 0.12, 'sine', 0.045);
        } else if (rarity === 'rare') {
          tone(ctx, frequency * 2, 0.22, 'sine', 0.035);
          tone(ctx, frequency * 3, 0.28, 'triangle', 0.02, 0.04);
        } else {
          [523, 659, 784].forEach((note, index) => tone(ctx, note, 0.28, 'triangle', 0.04, index * 0.08));
        }
      });
    },
    buy() {
      play((ctx) => {
        tone(ctx, 880, 0.08, 'triangle', 0.05);
        tone(ctx, 1320, 0.12, 'sine', 0.04, 0.06);
      });
    },
    win() {
      play((ctx) => {
        [523, 659, 784, 1046].forEach((frequency, index) => {
          tone(ctx, frequency, 0.34, 'triangle', 0.05, index * 0.09);
        });
      });
    },
    lose() {
      play((ctx) => {
        tone(ctx, 311, 0.28, 'sine', 0.06, 0, 220);
        tone(ctx, 196, 0.4, 'triangle', 0.05, 0.12, 130);
      });
    },
  };
}
